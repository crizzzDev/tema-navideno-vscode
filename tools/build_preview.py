import os
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
src = open(os.path.join(ROOT, 'media', 'snow.js'), encoding='utf8').read()
a = "var reduce = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);"
assert a in src and "!e.altKey" in src and "  boot();\n})();" in src
src = src.replace(a, "window.__nieveCfg = cfg; var reduce = false;")
src = src.replace("!e.altKey", "!(e.altKey || window.__NOALT)")
src = src.replace("  boot();\n})();", "  window.__nieveShake = function () { startSweep(); };\n  boot();\n})();")

html = '''<!DOCTYPE html>
<html lang="es"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>Nieve Nocturna: preview v0.2</title>
<style>
:root{box-sizing:border-box}*,*::before,*::after{box-sizing:border-box}
.vscode-dark{--bg:#0e1420;--side:#0a0f19;--fg:#d6e2f0;--mut:#5b6b82;--acc:#7dd3fc;--sb:#1e3a5f;--sbf:#dff1ff;--line:#16253b;--kw:#c4b5fd;--str:#a7f3d0;--num:#fcd34d;--fn:#7dd3fc;--ty:#f9a8d4}
html,body{height:100%;margin:0;background:var(--side);color:var(--fg);font:13px/1.5 system-ui,-apple-system,"Segoe UI",sans-serif;overflow:hidden}
#wb{height:100%;display:flex;flex-direction:column;padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px);background:var(--bg)}
.title{height:30px;flex:none;background:var(--side);display:flex;align-items:center;padding:0 12px;color:var(--mut);font-size:12px}
.title b{margin:0 auto;font-weight:400}.win{letter-spacing:14px;padding-right:0;white-space:nowrap}
.mid{flex:1;display:flex;min-height:0}
.act{width:46px;flex:none;background:var(--side);display:flex;flex-direction:column;align-items:center;gap:14px;padding-top:14px}
.act i{width:20px;height:20px;border:2px solid var(--mut);border-radius:5px;opacity:.7}.act i:first-child{border-color:var(--acc);opacity:1}
.side{width:230px;flex:none;background:var(--side);padding:10px 12px;overflow:auto;color:var(--mut)}
.side h4{margin:0 0 8px;font-size:11px;letter-spacing:.08em}
.side label{display:flex;justify-content:space-between;align-items:center;gap:8px;margin:7px 0;color:var(--fg)}
.side input[type=range]{width:100px}.side select,.side button{font:inherit;background:var(--bg);color:var(--fg);border:1px solid var(--line);border-radius:5px;padding:3px 8px}
.side button{cursor:pointer;margin:4px 4px 0 0}.side ul{margin:10px 0 0;padding-left:16px;font-size:12px;line-height:1.45}
.ed{flex:1;display:flex;flex-direction:column;min-width:0}
.tabs{height:34px;flex:none;display:flex;background:var(--side)}.tabs span{padding:0 16px;display:flex;align-items:center;color:var(--mut)}
.tabs .a{background:var(--bg);color:var(--fg);border-top:2px solid var(--acc)}
pre{margin:0;padding:12px 0;font:13px/1.65 ui-monospace,Menlo,Consolas,monospace;overflow:hidden;color:#f8f8f0}
.n{display:inline-block;width:42px;padding-right:16px;text-align:right;color:var(--mut);opacity:.6}
.c{color:#7d8390;font-style:italic}.k{color:#67cde1;font-style:italic}.r{color:#e75156}.f{color:#a1f54e}.b{color:#4d9ddd}.y{color:#f7d862}.v{color:#d179c8}
.statusbar{height:24px;flex:none;background:var(--sb);color:var(--sbf);display:flex;align-items:center;gap:16px;padding:0 12px;font-size:11px}
@media (max-width:640px){.act{display:none}.side{width:170px}}
</style></head>
<body class="vscode-dark">
<div id="wb" class="monaco-workbench">
 <div class="title"><span>●  ●  ●</span><b>nieve.js — tercer-canal — Visual Studio Code</b><span class="win">–  ▢  ✕</span></div>
 <div class="mid">
  <div class="act"><i></i><i></i><i></i><i></i></div>
  <div class="side">
   <h4>NIEVE NOCTURNA · PREVIEW</h4>
   <label>Cantidad <input id="n" type="range" min="20" max="400" value="100"></label>
   <label>Viento <input id="w" type="range" min="-10" max="10" value="2"></label>
   <label>Luces <select id="l"><option value="siempre">siempre</option><option value="diciembre">diciembre</option><option value="apagadas">apagadas</option></select></label>
   <label>Acumular <input id="acc" type="checkbox" checked></label>
   <label>Muñecos y pino <input id="men" type="checkbox" checked></label>
   <label>Lanzar bolas con clic <input id="thr" type="checkbox" checked></label>
   <label>Exigir Alt <input id="alt" type="checkbox"></label>
   <button id="shake">Sacudir nieve</button>
   <ul>
    <li>Mantén el clic sobre la nieve de abajo: crece una bola.</li>
    <li>Suelta una bola sobre otra: muñeco.</li>
    <li>Clic en cualquier otra parte: lanza una bolita.</li>
    <li>Doble clic en la nieve vacía: brote de pino. Doble clic en el brote: crece.</li>
    <li>4 o 5 clics sobre el pino: se deshace.</li>
    <li>Un clic sobre un muñeco: se menea. Otro clic: se deshace.</li>
   </ul>
  </div>
  <div class="ed">
   <div class="tabs"><span class="a">nieve.js</span><span>bloque.json</span><span>README.md</span></div>
<pre><span class="n">1</span><span class="c">// Nieve con profundidad</span>
<span class="n">2</span><span class="k">const</span> copos <span class="r">=</span> <span class="v">120</span>;
<span class="n">3</span><span class="k">const</span> estilo <span class="r">=</span> <span class="y">"nocturno"</span>;
<span class="n">4</span>
<span class="n">5</span><span class="k">function</span> <span class="f">caer</span>(copo) {
<span class="n">6</span>  <span class="b">copo</span>.y <span class="r">+=</span> <span class="b">copo</span>.velocidad;
<span class="n">7</span>  <span class="r">if</span> (<span class="b">copo</span>.y <span class="r">&gt;</span> altura) {
<span class="n">8</span>    <span class="r">return</span> <span class="y">"reiniciar"</span>;
<span class="n">9</span>  }
<span class="n">10</span>  <span class="r">return</span> <span class="y">"cayendo"</span>;
<span class="n">11</span>}
<span class="n">12</span>
<span class="n">13</span><span class="b">console</span>.<span class="f">log</span>(<span class="y">`Llegó la nieve: </span><span class="r">${</span>copos<span class="r">}</span><span class="y">`</span>);</pre>
  </div>
 </div>
 <div class="part statusbar"><span>⎇ main</span><span>JavaScript</span><span>UTF-8</span><span style="margin-left:auto">Ln 13, Col 41</span></div>
</div>
<script>
/*SNOW*/
</script>
<script>
(function(){
  var c=window.__nieveCfg,$=function(i){return document.getElementById(i);};
  window.__NOALT=true;
  $('n').oninput=function(){c.n=+this.value;};
  $('w').oninput=function(){c.wind=+this.value;};
  $('l').onchange=function(){c.lights=this.value;};
  $('acc').onchange=function(){c.acc=this.checked;};
  $('men').onchange=function(){c.men=this.checked;};
  $('thr').onchange=function(){c.thr=this.checked;};
  $('alt').onchange=function(){window.__NOALT=!this.checked;};
  $('shake').onclick=function(){window.__nieveShake();};
})();
</script>
</body></html>
'''
html = html.replace('/*SNOW*/', src)
os.makedirs(os.path.join(ROOT, 'dist'), exist_ok=True)
out = os.path.join(ROOT, 'dist', 'nieve-nocturna-preview.html')
open(out, 'w', encoding='utf8').write(html)
print('preview escrita en', out)
