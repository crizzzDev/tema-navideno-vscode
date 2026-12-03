const vscode = require('vscode');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const BEGIN = '<!-- NIEVE-NOCTURNA-BEGIN -->';
const END = '<!-- NIEVE-NOCTURNA-END -->';
let ctx, snowJs, ctrlFile;

/* ---------- Archivos de VS Code que hay que tocar ---------- */
function htmlFiles() {
  const out = [];
  for (const dir of ['electron-sandbox', 'electron-browser']) {
    for (const name of ['workbench.html', 'workbench.esm.html']) {
      const p = path.join(vscode.env.appRoot, 'out', 'vs', 'code', dir, 'workbench', name);
      if (fs.existsSync(p)) out.push(p);
    }
  }
  return out;
}
function vurl(p) {
  return 'vscode-file://vscode-app' + encodeURI(vscode.Uri.file(p).path);
}
function strip(html) {
  let a;
  while ((a = html.indexOf(BEGIN)) >= 0) {
    const b = html.indexOf(END, a);
    if (b < 0) break;
    html = html.slice(0, a) + html.slice(b + END.length);
  }
  return html;
}
function isPatched() {
  return htmlFiles().some((f) => fs.readFileSync(f, 'utf8').includes(BEGIN));
}
/* Evita el aviso de "instalación corrupta" actualizando la suma de control de VS Code */
function fixChecksum(file) {
  try {
    const prod = path.join(vscode.env.appRoot, 'product.json');
    const json = JSON.parse(fs.readFileSync(prod, 'utf8'));
    if (!json.checksums) return;
    const rel = path.relative(path.join(vscode.env.appRoot, 'out'), file).split(path.sep).join('/');
    if (!(rel in json.checksums)) return;
    const bak = prod + '.nieve-bak';
    if (!fs.existsSync(bak)) fs.copyFileSync(prod, bak);
    /* VS Code usó MD5 (22 caracteres) y ahora SHA-256 (43): se deduce de las sumas de los otros archivos */
    const other = Object.keys(json.checksums).find((k) => !k.endsWith('.html'));
    const algo = other && json.checksums[other].length === 22 ? 'md5' : 'sha256';
    json.checksums[rel] = crypto.createHash(algo).update(fs.readFileSync(file)).digest('base64').replace(/=+$/, '');
    fs.writeFileSync(prod, JSON.stringify(json, null, '\t'));
  } catch (e) { /* el aviso de VS Code es solo estético */ }
}
function patch() {
  const files = htmlFiles();
  if (!files.length) throw new Error('No encontré el archivo workbench.html de esta versión de VS Code.');
  const tag = `${BEGIN}<script src="${vurl(snowJs)}" data-ctrl="${vurl(ctrlFile)}"></script>${END}`;
  for (const f of files) {
    const bak = f + '.nieve-bak';
    if (!fs.existsSync(bak)) fs.copyFileSync(f, bak);
    let html = strip(fs.readFileSync(f, 'utf8'));
    const i = html.lastIndexOf('</html>');
    html = i >= 0 ? html.slice(0, i) + tag + html.slice(i) : html + tag;
    fs.writeFileSync(f, html);
    fixChecksum(f);
  }
}
function unpatch() {
  for (const f of htmlFiles()) {
    const html = fs.readFileSync(f, 'utf8');
    if (!html.includes(BEGIN)) continue;
    fs.writeFileSync(f, strip(html));
    fixChecksum(f);
  }
}

/* ---------- Control en vivo: la nieve lee media/control.json cada segundo y medio ---------- */
function writeCtrl(cmd) {
  const c = vscode.workspace.getConfiguration('nieveNocturna');
  const st = ctx.globalState;
  let seq = st.get('seq', 0), last = st.get('cmd', '');
  if (cmd) { seq += 1; last = cmd; st.update('seq', seq); st.update('cmd', last); }
  const data = {
    on: st.get('on', true), n: c.get('cantidad', 100), wind: c.get('viento', 2), acc: c.get('acumular', true),
    men: c.get('munecos', true), thr: c.get('lanzarBolas', true), lights: c.get('luces', 'siempre'), cmd: last, cmdSeq: seq,
  };
  fs.writeFileSync(ctrlFile, JSON.stringify(data));
}

/* ---------- Mensajes ---------- */
function askReload(text) {
  vscode.window.showInformationMessage(text, 'Recargar ventana').then((a) => {
    if (a) vscode.commands.executeCommand('workbench.action.reloadWindow');
  });
}
function explain(e) {
  if (e && (e.code === 'EACCES' || e.code === 'EPERM')) {
    return 'VS Code no me deja modificar su carpeta de instalación. En Windows, abre VS Code una vez como administrador. ' +
      'En Mac, ejecuta en la terminal: sudo chown -R $(whoami) "/Applications/Visual Studio Code.app". Luego repite el comando.';
  }
  return String(e && e.message ? e.message : e);
}
function needsPatch() {
  if (!isPatched()) {
    vscode.window.showWarningMessage('La nieve todavía no está instalada. Ejecuta "Nieve Nocturna: Activar nieve".');
    return true;
  }
  return false;
}

function activate(context) {
  ctx = context;
  snowJs = path.join(context.extensionPath, 'media', 'snow.js');
  ctrlFile = path.join(context.extensionPath, 'media', 'control.json');
  try { writeCtrl(); } catch (e) { /* se reintenta al ejecutar un comando */ }

  const reg = (id, fn) => context.subscriptions.push(vscode.commands.registerCommand(id, fn));

  reg('nieveNocturna.activar', async () => {
    await ctx.globalState.update('on', true);
    await ctx.globalState.update('installed', true);
    try {
      if (isPatched()) { writeCtrl(); vscode.window.showInformationMessage('Nieve activada.'); }
      else { patch(); writeCtrl(); askReload('Nieve instalada. Recarga la ventana para ver la nieve. Para ver los gestos: "Nieve Nocturna: Cómo jugar con la nieve".'); }
    } catch (e) { vscode.window.showErrorMessage(explain(e)); }
  });
  reg('nieveNocturna.desactivar', async () => {
    await ctx.globalState.update('on', false);
    writeCtrl();
    vscode.window.showInformationMessage('Nieve desactivada. Usa "Activar nieve" para traerla de vuelta.');
  });
  reg('nieveNocturna.sacudir', () => { if (!needsPatch()) writeCtrl('shake'); });
  reg('nieveNocturna.ayuda', () => vscode.window.showInformationMessage(
    'Con Alt (Option en Mac) sobre la nieve de abajo: mantén el clic para hacer una bola; arrástrala sobre otra para formar un muñeco; ' +
    'doble clic en la nieve vacía planta un brote de pino y doble clic en el brote lo hace crecer; 4 o 5 clics sobre el pino lo deshacen; ' +
    'un clic sobre un muñeco lo menea y otro clic lo deshace. Alt+clic en otra parte de la ventana lanza una bolita.'));
  reg('nieveNocturna.restaurar', async () => {
    try {
      unpatch();
      await ctx.globalState.update('installed', false);
      askReload('VS Code quedó como estaba. Recarga la ventana para terminar.');
    } catch (e) { vscode.window.showErrorMessage(explain(e)); }
  });

  context.subscriptions.push(vscode.workspace.onDidChangeConfiguration((e) => {
    if (e.affectsConfiguration('nieveNocturna')) { try { writeCtrl(); } catch (err) { /* nada */ } }
  }));

  /* Si VS Code se actualizó y borró la inyección, o esta extensión cambió de carpeta, la reponemos */
  if (ctx.globalState.get('installed', false)) {
    try {
      const html = htmlFiles().map((f) => fs.readFileSync(f, 'utf8'));
      const ok = html.length && html.every((h) => h.includes(vurl(snowJs)));
      if (!ok) { patch(); askReload('Nieve Nocturna se reinstaló tras la actualización de VS Code. Recarga para verla.'); }
    } catch (e) { /* sin permisos: el usuario puede repetir "Activar nieve" */ }
  }
}
function deactivate() { }
module.exports = { activate, deactivate };
