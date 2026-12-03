/* Nieve Nocturna v0.2 · capa de nieve para VS Code. La inyecta la extensión en workbench.html. */
(function () {
  'use strict';
  if (window.__nieveLoaded) return;
  window.__nieveLoaded = true;

  var me = document.currentScript, CTRL = me && me.getAttribute('data-ctrl');
  var cfg = { on: true, n: 100, wind: 2, acc: true, men: true, thr: true, lights: 'siempre' }, seen = -1;
  var reduce = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  var STEP = 2, MAXH = 5, REF = 490000, KEY = 'nieveNocturna.v2';
  var SWAY = [7, 14, 20], WF = [.5, 1, 1.6];
  var cv, ctx, W = 0, H = 0, L = null, flakes = [], men = [], puffs = [], shots = [], sweep = null, hold = null,
      pine = null, sproutAt = 0, hint = 0, hintTxt = '', bulbsBusy = false, blk = false, fullDown = 0, ld = { t: 0, x: 0, y: 0 },
      mx = -1, my = -1, mvx = 0, mvy = 0, lastMove = 0, last = 0,
      FC = '#ffffff', PC = '#f4f9ff', EC = 'rgba(150,195,235,.85)', isLight = false, rgb = '255,255,255', spr = null, sprRgb = '';

  /* ---------- Control desde la extensión ---------- */
  function apply(c) {
    if (!c) return;
    ['on', 'n', 'wind', 'acc', 'men', 'thr', 'lights'].forEach(function (k) { if (c[k] !== undefined) cfg[k] = c[k]; });
    var s = c.cmdSeq || 0;
    if (seen === -1) { seen = s; return; }
    if (s > seen) { seen = s; if (c.cmd === 'shake') startSweep(); }
  }
  function poll() {
    if (!CTRL || document.hidden) return;
    // fetch y no una etiqueta <script>: VS Code exige Trusted Types y bloquea asignar script.src
    fetch(CTRL + '?t=' + Date.now(), { cache: 'no-store' })
      .then(function (r) { return r.json(); }).then(apply)
      .catch(function () { /* archivo a medio escribir: se reintenta en la próxima vuelta */ });
  }

  /* ---------- Geometría: la repisa es el borde superior de la barra de estado ---------- */
  function statusbar() {
    var e = document.querySelector('.part.statusbar');
    if (!e) return null;
    var b = e.getBoundingClientRect();
    return b.height > 0 ? b : null;
  }
  function mkCap(n) {   // altura máxima por columna: montoncitos irregulares, no una línea recta
    var a = new Float32Array(n), p1 = Math.random() * 6.28, p2 = Math.random() * 6.28, p3 = Math.random() * 6.28;
    for (var i = 0; i < n; i++) {
      var v = .5 + .24 * Math.sin(i * .017 + p1) + .16 * Math.sin(i * .049 + p2) + .08 * Math.sin(i * .13 + p3) + (Math.random() - .5) * .1;
      a[i] = MAXH * Math.max(.2, Math.min(1, v));
    }
    return a;
  }
  function measure() {
    W = window.innerWidth; H = window.innerHeight;
    var d = Math.min(window.devicePixelRatio || 1, 1.5);
    cv.width = W * d; cv.height = H * d; ctx.setTransform(d, 0, 0, d, 0, 0);
    var b = statusbar(), x = b ? b.left : 0, w = b ? b.width : W, y = b ? b.top : H - 2;
    var n = Math.ceil(w / STEP) + 1;
    if (!L || L.h.length !== n) {
      var cap = mkCap(n), h = new Float32Array(n);
      for (var i = 0; i < n; i++) h[i] = L ? Math.min(cap[i], L.h[Math.min(L.h.length - 1, Math.floor(i * L.h.length / n))]) : cap[i] * .35;
      L = { h: h, cap: cap };
    }
    L.x = x; L.y = y; L.w = w;
  }
  function ensureSprite() {   // copo suave y desenfocado para los copos cercanos
    if (sprRgb === rgb) return;
    sprRgb = rgb;
    spr = document.createElement('canvas'); spr.width = spr.height = 32;
    var g = spr.getContext('2d'), rg = g.createRadialGradient(16, 16, 0, 16, 16, 16);
    rg.addColorStop(0, 'rgba(' + rgb + ',.95)'); rg.addColorStop(.45, 'rgba(' + rgb + ',.45)'); rg.addColorStop(1, 'rgba(' + rgb + ',0)');
    g.fillStyle = rg; g.fillRect(0, 0, 32, 32);
  }
  function recheck() {
    if (!L) return;
    var b = statusbar(), y = b ? b.top : window.innerHeight - 2;
    if (Math.abs(y - L.y) > .5 || window.innerWidth !== W || window.innerHeight !== H) measure();
    isLight = /vscode-(high-contrast-)?light/.test(document.body.className);
    FC = isLight ? 'rgb(110,150,195)' : '#ffffff'; rgb = isLight ? '110,150,195' : '255,255,255';
    PC = isLight ? '#ffffff' : '#f4f9ff';
    EC = isLight ? 'rgba(120,160,205,.9)' : 'rgba(150,195,235,.85)';
    ensureSprite();
  }

  /* ---------- Copos con profundidad: 0 = lejos, 1 = medio, 2 = cerca (desenfocado) ---------- */
  function mk(top, layer) {
    var z = layer !== undefined ? layer : (function (q) { return q < .35 ? 0 : (q < .85 ? 1 : 2); })(Math.random());
    var f = { x: Math.random() * W, y: top ? -5 : Math.random() * H, z: z, p: Math.random() * 6.28, ign: z !== 1, vx: 0, vy: 0, hit: 0, kick: 0 };
    if (z === 0) { f.r = .35 + Math.random() * .3; f.v = 10 + Math.random() * 14; f.a = .5; }
    else if (z === 1) { f.r = .5 + Math.random() * .9; f.v = 20 + Math.random() * 35; f.a = .8; }
    else { f.r = 1.7 + Math.random() * 1.5; f.v = 60 + Math.random() * 40; f.a = .3 + Math.random() * .25; }
    return f;
  }
  function land(x, r) {
    var c = Math.floor((x - L.x) / STEP), k = 140 / Math.max(20, cfg.n), w = 2 + Math.floor(Math.random() * 3);
    for (var j = -w; j <= w; j++) {
      var q = c + j;
      if (q >= 0 && q < L.h.length) L.h[q] = Math.min(L.cap[q], L.h[q] + r * 4.4 * k * (1 - Math.abs(j) / (w + 1)) * (.6 + Math.random() * .8));
    }
    for (var t = 0; t < 4; t++) {
      for (var i = Math.max(1, c - 12); i < Math.min(L.h.length - 1, c + 12); i++) {
        var m = (L.h[i - 1] + L.h[i + 1]) / 2;
        if (L.h[i] - m > 1.6) { var s = (L.h[i] - m) * .25; L.h[i] -= s * 2; L.h[i - 1] += s; L.h[i + 1] += s; }
      }
    }
  }
  function burst(x, y, r, n, dir) {   // nubecita de copos que se desvanece
    for (var u = 0; u < n; u++)
      puffs.push({ x: x + (Math.random() - .5) * r * 1.6, y: y + (Math.random() - .5) * r * 1.2,
        vx: (dir ? 1 : (Math.random() < .5 ? -1 : 1)) * (40 + Math.random() * 80), vy: -(10 + Math.random() * 50), l: 1, r: .8 + Math.random() * 1.4 });
  }

  /* ---------- Muñecos y pino: se guardan al cerrar VS Code ---------- */
  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify({
        m: men.filter(function (m) { return !m.bd && m.st !== 'grow' && m.st !== 'drag' && !m.dead; })
          .map(function (m) { return { u: (m.x - L.x) / L.w, r: m.r, s: m.sty || 0, h: m.hd ? m.hd.r : 0 }; }),
        p: pine && (pine.st === 'sprout' || pine.st === 'pine' || pine.st === 'grow') ? { u: (pine.x - L.x) / L.w, s: pine.st === 'sprout' ? 0 : 1 } : null
      }));
    } catch (e) { }
  }
  function restore() {
    try {
      var d = JSON.parse(localStorage.getItem(KEY) || '{}');
      (d.m || []).forEach(function (o) {
        var b = { x: L.x + o.u * L.w, y: 0, r: o.r, vy: 0, st: 'rest', sty: o.s };
        men.push(b);
        if (o.h) { b.st = 'man'; var h = { x: b.x, y: 0, r: o.h, st: 'man', bd: b, sty: o.s }; b.hd = h; men.push(h); }
      });
      if (d.p) { pine = newPine(L.x + d.p.u * L.w); if (d.p.s) { pine.st = 'pine'; pine.g = 1; } }
      else sproutAt = 0;
    } catch (e) { }
  }
  function newPine(x) {
    return { x: Math.max(L.x + 30, Math.min(L.x + L.w - 30, x)), st: 'sprout', g: 0, clicks: 0, need: 4 + (Math.random() < .5 ? 1 : 0), rot: 0, vr: 0, dir: 1, wob: 0, t: 0 };
  }
  function spawnSprout(x) { pine = newPine(x); burst(pine.x, L.y - 2, 8, 6, 0); save(); }
  function randomX() {
    for (var t = 0, x; t < 12; t++) {
      x = L.x + 60 + Math.random() * Math.max(10, L.w - 120);
      if (!men.some(function (m) { return Math.abs(m.x - x) < 40; })) return x;
    }
    return x;
  }
  function startSweep() { if (L) sweep = { x: L.x - 40, v: Math.max(240, L.w / 4), hit: false }; }
  function clickMan(m) {   // 1.er clic: se menea un poco. 2.º clic: se sacude y se deshace
    var b = m.bd || m, now = performance.now();
    if (now - (b.clickT || 0) > 8000) b.clicks = 0;
    b.clickT = now; b.clicks = (b.clicks || 0) + 1;
    if (b.clicks >= 2) { if (!(b.dis > 0)) b.dis = .6; } else b.wob = .45;
  }

  /* ---------- Dibujo de muñecos, pino y luces ---------- */
  function dot(x, y, r, c) { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, y, r, 0, 6.283); ctx.fill(); }
  function dress(m, r) {
    var s = m.sty | 0, x = m.x, y = m.y;
    ctx.fillStyle = ['#ef4444', '#22c55e', '#facc15'][s]; ctx.fillRect(x - r * .85, y + r * .7, r * 1.7, Math.max(2, r * .3));
    if (s === 0) {
      ctx.fillStyle = '#111827'; ctx.fillRect(x - r * .95, y - r * .95, r * 1.9, Math.max(2, r * .22)); ctx.fillRect(x - r * .55, y - r * 1.75, r * 1.1, r * .85);
      ctx.fillStyle = '#ef4444'; ctx.fillRect(x - r * .55, y - r * 1.12, r * 1.1, Math.max(1.5, r * .2));
    } else if (s === 1) {
      ctx.fillStyle = '#3b82f6'; ctx.beginPath(); ctx.arc(x, y - r * .62, r * .95, Math.PI, 0); ctx.fill();
      ctx.fillStyle = '#bfdbfe'; ctx.fillRect(x - r * .95, y - r * .7, r * 1.9, Math.max(2, r * .26)); dot(x, y - r * 1.6, Math.max(1.5, r * .24), '#fff');
    } else {
      ctx.fillStyle = '#dc2626'; ctx.beginPath(); ctx.moveTo(x - r * .9, y - r * .6); ctx.lineTo(x + r * .9, y - r * .6); ctx.lineTo(x + r * .35, y - r * 1.7); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#f8fafc'; ctx.fillRect(x - r * .95, y - r * .75, r * 1.9, Math.max(2, r * .26)); dot(x + r * .35, y - r * 1.72, Math.max(1.5, r * .24), '#f8fafc');
      dot(x - r * .5, y + r * .2, Math.max(1, r * .14), 'rgba(251,113,133,.7)'); dot(x + r * .5, y + r * .2, Math.max(1, r * .14), 'rgba(251,113,133,.7)');
    }
  }
  function dressBody(m, r) {
    var s = m.sty | 0, x = m.x, y = m.y, bc = ['#1b2433', '#fb923c', '#ef4444'][s];
    dot(x, y - r * .15, Math.max(1, r * .09), bc); dot(x, y + r * .35, Math.max(1, r * .09), bc);
    if (s > 0) {
      ctx.strokeStyle = '#7c4a1e'; ctx.lineWidth = 1.6; ctx.beginPath();
      if (s === 1) { ctx.moveTo(x - r * .9, y - r * .05); ctx.lineTo(x - r * 1.7, y - r * .7); ctx.moveTo(x + r * .9, y - r * .05); ctx.lineTo(x + r * 1.7, y - r * .65); }
      else { ctx.moveTo(x - r * .9, y); ctx.lineTo(x - r * 1.6, y + r * .3); ctx.moveTo(x + r * .9, y); ctx.lineTo(x + r * 1.6, y + r * .3); }
      ctx.stroke();
    }
  }
  var TIERS = [[-6, -32, 18], [-22, -47, 14], [-38, -60, 10]], ORN = [[-8, -14, '#ff5d5d'], [7, -19, '#ffd24a'], [-4, -31, '#5dd6ff'], [7, -35, '#ff5d5d'], [-1, -49, '#8dff7a']];
  function drawSprout(t, a) {   // brote de pino: tallito con un manojo de agujas
    var p = pine;
    ctx.save(); ctx.globalAlpha = a; ctx.translate(p.x, L.y - 1); ctx.rotate(Math.sin(t / 55) * p.wob * .1); ctx.scale(.8, .8);
    ctx.fillStyle = '#f4f9ff'; ctx.beginPath(); ctx.ellipse(0, 0, 9, 3, 0, Math.PI, 0); ctx.fill();
    ctx.strokeStyle = '#8a6a3a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(1.5, -6, 0, -11); ctx.stroke();
    var N = [[-9, -17], [-6, -21], [-2, -24], [3, -24], [7, -21], [10, -16], [-7, -12], [8, -11]];
    ctx.lineWidth = 1.5; ctx.lineCap = 'round';
    N.forEach(function (n, i) { ctx.strokeStyle = i % 2 ? '#22c55e' : '#16a34a'; ctx.beginPath(); ctx.moveTo(0, -11); ctx.lineTo(n[0], n[1]); ctx.stroke(); });
    ctx.restore();
  }
  function drawPine(t) {
    var p = pine;
    if (p.st === 'sprout') { drawSprout(t, 1); return; }
    var g = p.st === 'grow' ? p.g * p.g * (3 - 2 * p.g) : 1, s = .3 + .7 * g;
    if (p.st === 'grow' && p.g < .25) drawSprout(t, 1 - p.g * 4);
    ctx.save(); if (p.st === 'grow') ctx.globalAlpha = Math.min(1, p.g * 4);
    ctx.translate(p.x, L.y - 1); ctx.rotate(Math.sin(t / 55) * p.wob * .1); ctx.scale(s, s);
    ctx.fillStyle = '#7c4a1e'; ctx.fillRect(-3, -9, 6, 9);
    TIERS.forEach(function (a, i) {
      ctx.fillStyle = i % 2 ? '#16a34a' : '#15803d'; ctx.beginPath(); ctx.moveTo(-a[2], a[0]); ctx.lineTo(a[2], a[0]); ctx.lineTo(0, a[1]); ctx.closePath(); ctx.fill();
      var mid = a[1] + (a[0] - a[1]) * .5;   // nieve sobre cada piso
      ctx.fillStyle = '#f4f9ff'; ctx.beginPath(); ctx.moveTo(-a[2] * .5, mid); ctx.lineTo(0, a[1]); ctx.lineTo(a[2] * .5, mid);
      ctx.lineTo(a[2] * .25, a[1] + (a[0] - a[1]) * .4); ctx.lineTo(0, a[1] + (a[0] - a[1]) * .54); ctx.lineTo(-a[2] * .25, a[1] + (a[0] - a[1]) * .4); ctx.closePath(); ctx.fill();
    });
    if (g > .6) {
      ORN.forEach(function (o, i) { ctx.globalAlpha = .6 + .4 * Math.sin(t / 300 + i * 1.7); dot(o[0], o[1], 1.9, o[2]); });
      ctx.globalAlpha = 1; dot(0, -62, 6, 'rgba(255,210,74,.25)'); dot(0, -62, 3, '#ffd24a');
    }
    ctx.restore();
  }
  function lightsOn() { return cfg.lights === 'siempre' || (cfg.lights === 'diciembre' && new Date().getMonth() === 11); }
  /* Luces tipo "C7": cable trenzado con casquillos oscuros y bombillas en forma de gota que se columpian */
  var BC = ['#1fa34a', '#2f86f0', '#e63a2e', '#1fa34a', '#ffd12e', '#e63a2e', '#1fa34a', '#e63a2e', '#4fc3f0', '#ff7f1f', '#1fa34a'], BS = 1.1;
  var BULBS = BC.map(function () { return { a: 0, v: 0 }; }), BSPR = {};
  function bulbSprite(col) {   // brillo + bombilla en gota, dibujados una sola vez por color
    if (BSPR[col]) return BSPR[col];
    var c = document.createElement('canvas'), S = 3;
    c.width = 40 * S; c.height = 52 * S;
    var g = c.getContext('2d'); g.scale(S, S); g.translate(20, 8);
    var rg = g.createRadialGradient(0, 12, 0, 0, 12, 17);
    rg.addColorStop(0, col + 'aa'); rg.addColorStop(1, col + '00');
    g.fillStyle = rg; g.fillRect(-20, -8, 40, 52);
    g.fillStyle = col; g.beginPath(); g.moveTo(-3.6, 6); g.bezierCurveTo(-5, 13, -1.8, 17, 0, 20); g.bezierCurveTo(1.8, 17, 5, 13, 3.6, 6); g.closePath(); g.fill();
    return (BSPR[col] = c);
  }
  function drawLights(t, dt) {
    if (!lightsOn() || W < 800) return;
    var x0 = W - 260, y0 = 2, x1 = W - 2, y1 = 140, ln = Math.hypot(x1 - x0, y1 - y0), cx = (x0 + x1) / 2 - (y1 - y0) / ln * .29 * ln, cy = (y0 + y1) / 2 + (x1 - x0) / ln * .29 * ln;
    var P = [], cum = [0], i, k;
    for (i = 0; i <= 60; i++) {
      var u = i / 60, q = 1 - u;
      P.push([q * q * x0 + 2 * q * u * cx + u * u * x1, q * q * y0 + 2 * q * u * cy + u * u * y1]);
      if (i) cum.push(cum[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
    }
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.strokeStyle = '#243a2e'; ctx.lineWidth = 2; ctx.beginPath();
    for (i = 0; i <= 60; i++) ctx[i ? 'lineTo' : 'moveTo'](P[i][0], P[i][1]);
    ctx.stroke();
    ['#b03a3a', '#3f9a63'].forEach(function (col, sd) {   // dos hilos trenzados alrededor del cable
      ctx.strokeStyle = col; ctx.lineWidth = .8; ctx.globalAlpha = .85; ctx.beginPath();
      for (var j = 0; j <= 60; j++) {
        var n = P[Math.min(60, j + 1)], o = P[Math.max(0, j - 1)], dx = n[0] - o[0], dy = n[1] - o[1], l = Math.hypot(dx, dy) || 1, w = Math.sin(j * .9 + sd * 3.14) * 1.1;
        ctx[j ? 'lineTo' : 'moveTo'](P[j][0] - dy / l * w, P[j][1] + dx / l * w);
      }
      ctx.stroke();
    });
    ctx.globalAlpha = 1;
    for (var b = 0; b < BULBS.length; b++) {
      var tg = (b + .5) / BULBS.length * cum[60]; k = 1;
      while (k < 60 && cum[k] < tg) k++;
      var f = (tg - cum[k - 1]) / ((cum[k] - cum[k - 1]) || 1), px = P[k - 1][0] + (P[k][0] - P[k - 1][0]) * f, py = P[k - 1][1] + (P[k][1] - P[k - 1][1]) * f, bl = BULBS[b];
      var bx = px - Math.sin(bl.a) * 12 * BS, by = py + Math.cos(bl.a) * 12 * BS;
      if (mx >= 0 && Math.hypot(mx - bx, my - by) < 20) bl.v += (mvx * .0024 + (Math.random() - .5) * .15) * dt * 30;   // el mouse las columpia
      bl.v += (-24 * bl.a - 1.7 * bl.v) * dt; bl.a += bl.v * dt;
      if (Math.abs(bl.a) > .9) { bl.a = bl.a > 0 ? .9 : -.9; bl.v *= -.4; }
      var br = .78 + .22 * Math.sin(t / 380 + b * 1.9);
      ctx.save(); ctx.translate(px, py); ctx.rotate(bl.a); ctx.scale(BS, BS);
      ctx.globalAlpha = .55 + .45 * br; ctx.drawImage(bulbSprite(BC[b]), -20, -8, 40, 52); ctx.globalAlpha = 1;
      ctx.fillStyle = '#1b2a22'; ctx.fillRect(-3, 0, 6, 6); ctx.fillStyle = '#2f4a3a'; ctx.fillRect(-3, 1.5, 6, .9); ctx.fillRect(-3, 3.6, 6, .9);   // casquillo
      ctx.fillStyle = 'rgba(255,255,255,' + (.55 * br) + ')'; ctx.beginPath(); ctx.ellipse(0, 11.5, 1.3, 3.6, 0, 0, 6.283); ctx.fill();   // filamento encendido
      ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.beginPath(); ctx.ellipse(-1.9, 10, .7, 3, 0, 0, 6.283); ctx.fill();   // reflejo del cristal
      ctx.restore();
    }
    bulbsBusy = BULBS.some(function (b) { return Math.abs(b.a) > .01 || Math.abs(b.v) > .05; });
    ctx.lineCap = 'butt'; ctx.shadowBlur = 0; ctx.globalAlpha = 1;
  }

  /* ---------- Bucle principal (30 fps, se detiene si la ventana no se ve) ---------- */
  function frame(t) {
    requestAnimationFrame(frame);
    if (!L) return;
    if (!cfg.on || reduce) { if (cv.style.display !== 'none') cv.style.display = 'none'; return; }
    if (cv.style.display === 'none') cv.style.display = '';
    if (document.hidden) { last = t; return; }
    var busy = shots.length > 0 || !!sweep || !!hold || puffs.length > 0 || bulbsBusy;   // con movimiento rápido sube a 60 fps; en reposo, 30
    if (t - last < (busy ? 14 : 33)) return;
    var dt = Math.min(.05, (t - last) / 1000), k30 = dt * 30; last = t;   // k30 normaliza los efectos que dependían de 30 fps
    ctx.clearRect(0, 0, W, H);
    var dk = Math.pow(.9, k30); mvx *= dk; mvy *= dk; if (hint > 0) hint -= dt;

    var target = Math.min(500, Math.round(cfg.n * W * H / REF));
    while (flakes.length < target) flakes.push(mk(false));
    flakes.length = target;

    var wind = cfg.wind * 6, i, f, py;
    for (i = 0; i < flakes.length; i++) {
      f = flakes[i]; py = f.y;
      f.p += dt * 1.5; f.y += f.v * dt; f.x += (Math.sin(f.p) * SWAY[f.z] + wind * WF[f.z]) * dt;
      if (mx >= 0 && f.z > 0 && !(f.hit > 0)) {
        var dx = f.x - mx, dy = f.y - my, d2 = dx * dx + dy * dy;
        if (d2 < 400) { var d = Math.sqrt(d2) || 1; f.vx = dx / d * 26 + mvx * .18; f.vy = dy / d * 26 + mvy * .18; f.hit = .25; }
      }
      if (f.hit > 0) f.hit -= dt;
      if (f.vx || f.vy) {
        f.x += f.vx * dt; f.y += f.vy * dt; var dm = Math.pow(.03, dt); f.vx *= dm; f.vy *= dm;
        if (Math.abs(f.vx) + Math.abs(f.vy) < 2) { f.vx = 0; f.vy = 0; }
      }
      if (f.kick) { f.y -= f.kick * dt; f.kick *= Math.pow(.93, k30); if (f.kick < 2) f.kick = 0; }
      if (f.x < -5) f.x = W + 5; if (f.x > W + 5) f.x = -5;
      if (cfg.acc && !f.ign && f.x >= L.x && f.x <= L.x + L.w) {
        var c = Math.floor((f.x - L.x) / STEP), top = L.y - (L.h[c] || 0);
        if (py < top && f.y >= top) { if (Math.random() < .9) { land(f.x, f.r); f.y = H + 10; } else f.ign = true; }
      }
      if (f.y > H + 6) flakes[i] = mk(true);
    }

    var anyDead = false;
    men.forEach(function (m) {
      if (m.st === 'grow') {
        if (mx >= 0) m.x = mx; m.r = Math.min(15, m.r + 8 * dt); m.y = L.y - m.r * .9;
        var c0 = Math.floor((m.x - L.x) / STEP);
        for (var k = -10; k <= 10; k++) if (L.h[c0 + k] > .3) L.h[c0 + k] -= .6 * dt;
      } else if (m.st === 'drag') { if (mx >= 0) { if (Math.hypot(mx - m.px, my - m.py) > 5) m.moved = true; if (m.moved) { m.x = mx; m.y = my; } } }
      else if (m.st === 'fall') { m.vy += 620 * dt; m.y += m.vy * dt; var gy = L.y - m.r * .9; if (m.y >= gy) { m.y = gy; m.vy = 0; m.st = 'rest'; save(); } }
      else if (m.st === 'rest') m.y = L.y - m.r * .9;
      else if (m.st === 'man' && m.hd) { m.y = L.y - m.r * .9; m.hd.x = m.x; m.hd.y = m.y - m.r - m.hd.r * .7; }
      if (!m.bd) {
        var o = 0;
        if (m.wob > 0) { m.wob -= dt; o += Math.sin(m.wob * 45) * 1.6 * Math.min(1, m.wob * 3); }
        if (m.dis > 0) {   // se sacude y se deshace
          m.dis -= dt; o += Math.sin(m.dis * 55) * 2.2 * Math.min(1, m.dis * 2.5);
          if (m.dis <= 0) {
            burst(m.x, m.y, m.r, Math.round(m.r * 2.2), 0);
            if (m.hd) { burst(m.hd.x, m.hd.y, m.hd.r, Math.round(m.hd.r * 2.2), 0); m.hd.dead = true; }
            m.dead = true; anyDead = true;
          }
        }
        m.ox = o;
      }
    });
    if (anyDead) { men = men.filter(function (m) { return !m.dead; }); if (hold && hold.dead) hold = null; save(); }

    if (pine) {
      var p = pine;
      p.wob *= Math.pow(.03, dt);
      if (p.st === 'grow') { p.g += dt / 2; if (p.g >= 1) { p.g = 1; p.st = 'pine'; save(); } }
      else if (p.st === 'dis') {   // se sacude y se deshace como la nieve
        p.dis -= dt; p.wob = 1;
        if (p.dis <= 0) { for (var b = 0; b < 4; b++) burst(p.x, L.y - 10 - b * 14, 22 - b * 3, 12, 0); pine = null; sproutAt = performance.now() + 1500; save(); }
      }
    } else if (sproutAt && performance.now() > sproutAt) { sproutAt = 0; spawnSprout(randomX()); }

    if (sweep) {
      sweep.x += sweep.v * dt;
      for (i = 0; i < L.h.length; i++) {
        var x = L.x + i * STEP, dd = x - sweep.x;
        if (dd < -40) L.h[i] *= Math.pow(.9, k30);
        else if (dd < 40 && L.h[i] > .2) {
          L.h[i] *= Math.pow(.93, k30);
          if (L.h[i] > .4 && Math.random() < .1 * k30) puffs.push({ x: x, y: L.y - L.h[i] - 2, vx: 40 + Math.random() * 90, vy: -(20 + Math.random() * 60), l: 1, r: .6 + Math.random() * 1.1 });
        }
      }
      for (var mi = men.length - 1; mi >= 0; mi--) {
        var mm = men[mi];
        if (mm.x < sweep.x + 20) { burst(mm.x, mm.y, mm.r, Math.round(mm.r * 2.2), 1); if (hold === mm) hold = null; men.splice(mi, 1); }
      }
      if (pine && !sweep.hit && pine.x < sweep.x + 20) { sweep.hit = true; pine.wob = 1; }
      if (sweep.x > L.x + L.w + 60) { L.h.fill(0); sweep = null; save(); }
    }
    if (mx >= 0 && Math.abs(my - L.y) < 28) {
      for (i = 0; i < L.h.length; i++) {
        var px = L.x + i * STEP;
        if (Math.abs(px - mx) < 36 && L.h[i] > .2) {
          L.h[i] *= Math.pow(.95, k30);
          if (Math.random() < .06 * k30) { var q = mk(false, 1); q.x = px; q.y = L.y - L.h[i] - 2; q.kick = 30 + Math.random() * 30; q.ign = true; flakes[Math.floor(Math.random() * flakes.length)] = q; }
        }
      }
    }

    for (i = shots.length - 1; i >= 0; i--) {
      var sh = shots[i];
      sh.tr.push([sh.x, sh.y]); if (sh.tr.length > 5) sh.tr.shift();
      sh.vy += 620 * dt; sh.x += sh.vx * dt; sh.y += sh.vy * dt;
      var hh = L.h[Math.max(0, Math.min(L.h.length - 1, Math.floor((sh.x - L.x) / STEP)))] || 0;
      if (sh.vy > 0 && sh.y >= L.y - hh - sh.r) { burst(sh.x, L.y - hh - 3, 8, 14, 0); land(sh.x, 2.5); shots.splice(i, 1); }
      else if (sh.x < -20 || sh.x > W + 20 || sh.y > H + 20) shots.splice(i, 1);
    }

    /* dibujo: lejos y medio, nubes de copos, muñecos, pino, luces, nieve del suelo y, delante de todo, los copos cercanos */
    ctx.fillStyle = FC;
    for (i = 0; i < flakes.length; i++) {
      f = flakes[i]; if (f.z === 2) continue;
      ctx.globalAlpha = f.a; ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, 6.283); ctx.fill();
    }
    ctx.globalAlpha = 1;

    for (i = puffs.length - 1; i >= 0; i--) {
      var pf = puffs[i];
      pf.vy += 170 * dt; pf.vx *= Math.pow(.5, dt); pf.x += (pf.vx + Math.sin(pf.l * 9 + i) * 14) * dt; pf.y += pf.vy * dt; pf.l -= dt * .8;
      if (pf.l <= 0 || pf.y > H + 4) { puffs.splice(i, 1); continue; }
      ctx.globalAlpha = Math.min(1, pf.l * 1.4); ctx.strokeStyle = FC; ctx.lineCap = 'round'; ctx.lineWidth = pf.r * 1.1;
      ctx.beginPath(); ctx.moveTo(pf.x - pf.vx * .035, pf.y - pf.vy * .035); ctx.lineTo(pf.x, pf.y); ctx.stroke(); dot(pf.x, pf.y, pf.r, FC);
    }
    ctx.globalAlpha = 1; ctx.lineCap = 'butt';

    men.filter(function (m) { return !m.bd; }).concat(men.filter(function (m) { return m.bd; })).forEach(function (m) {
      var r = m.r;
      ctx.save(); ctx.translate((m.bd ? m.bd.ox : m.ox) || 0, 0);
      dot(m.x, m.y, r, '#fff'); ctx.strokeStyle = EC; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(m.x, m.y, r, 0, 6.283); ctx.stroke();
      if (m.bd) {
        dot(m.x - r * .35, m.y - r * .2, Math.max(1, r * .1), '#1b2433'); dot(m.x + r * .35, m.y - r * .2, Math.max(1, r * .1), '#1b2433');
        ctx.fillStyle = '#f97316'; ctx.beginPath(); ctx.moveTo(m.x, m.y); ctx.lineTo(m.x + r * .95, m.y + r * .18); ctx.lineTo(m.x, m.y + r * .34); ctx.fill();
        dress(m, r);
      }
      if (m.hd) dressBody(m, r);
      ctx.restore();
    });

    shots.forEach(function (o) {   // bolita con estela, para que el vuelo se vea continuo
      for (var j = 0; j < o.tr.length; j++) { ctx.globalAlpha = (j + 1) / (o.tr.length + 2) * .5; dot(o.tr[j][0], o.tr[j][1], o.r * (.5 + j / (o.tr.length * 2)), '#fff'); }
      ctx.globalAlpha = 1; dot(o.x, o.y, o.r, '#fff'); ctx.strokeStyle = EC; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(o.x, o.y, o.r, 0, 6.283); ctx.stroke();
    });
    if (pine) drawPine(t);
    drawLights(t, dt);

    if (sweep) {
      var gx = sweep.x, gr = ctx.createLinearGradient(gx - 70, 0, gx + 10, 0);
      gr.addColorStop(0, 'rgba(200,225,255,0)'); gr.addColorStop(1, 'rgba(200,225,255,.16)');
      ctx.fillStyle = gr; ctx.fillRect(gx - 70, L.y - 60, 80, 84);
      ctx.strokeStyle = 'rgba(220,238,255,.5)'; ctx.lineWidth = 1.2; ctx.lineCap = 'round';
      for (var k2 = 0; k2 < 3; k2++) {
        var yy = L.y - 12 - k2 * 13, ph = gx * .04 + k2 * 1.3;
        ctx.globalAlpha = .8 - k2 * .2; ctx.beginPath(); ctx.moveTo(gx - 90, yy + Math.sin(ph - 2) * 3);
        ctx.bezierCurveTo(gx - 60, yy - 6 + Math.sin(ph) * 3, gx - 25, yy + 6, gx, yy - 2); ctx.stroke();
      }
      ctx.globalAlpha = 1; ctx.lineCap = 'butt';
    }
    if (hint > 0) {
      ctx.globalAlpha = Math.min(1, hint); ctx.font = '12px system-ui,sans-serif'; ctx.textAlign = 'center';
      ctx.fillStyle = isLight ? '#1f2d3d' : '#e6f2ff'; ctx.fillText(hintTxt, W / 2, L.y - 70); ctx.globalAlpha = 1;
    }

    ctx.fillStyle = PC; ctx.beginPath(); ctx.moveTo(L.x, L.y);
    for (i = 0; i < L.h.length; i++) ctx.lineTo(Math.min(L.x + i * STEP, L.x + L.w), L.y - L.h[i]);
    ctx.lineTo(L.x + L.w, L.y); ctx.closePath(); ctx.fill();
    if (isLight) { ctx.strokeStyle = EC; ctx.lineWidth = 1; ctx.stroke(); }

    for (i = 0; i < flakes.length; i++) {
      f = flakes[i]; if (f.z !== 2) continue;
      var sz = f.r * 2.6; ctx.globalAlpha = f.a; ctx.drawImage(spr, f.x - sz, f.y - sz, sz * 2, sz * 2);
    }
    ctx.globalAlpha = 1;
  }

  /* ---------- Ratón: solo con Alt y sobre la franja de nieve, para no estorbar al editar ---------- */
  function stop(e) { e.preventDefault(); e.stopPropagation(); }
  function inZone(x, y) { return L && x > L.x && x < L.x + L.w && y > L.y - 40 && y < L.y + 22; }
  function hitPine(x, y) {
    if (!pine || pine.st === 'dis') return false;
    var s = pine.st === 'grow' ? .3 + .7 * pine.g : (pine.st === 'sprout' ? .3 : 1);
    return Math.abs(x - pine.x) < Math.max(12, 18 * s) && y < L.y + 6 && y > L.y - Math.max(26, 66 * s);
  }
  function hitMan(x, y) {
    for (var i = men.length - 1; i >= 0; i--) {
      var m = men[i];
      if (m.st === 'grow' || m.st === 'drag') continue;
      if (Math.hypot(x - m.x - ((m.bd ? m.bd.ox : m.ox) || 0), y - m.y) < m.r + 4) return m;
    }
    return null;
  }
  function say(txt) { hint = 2.2; hintTxt = txt; }

  function throwBall(cx, cy, e) {   // Alt + clic fuera de la franja: sale una bolita de la nieve hacia el punto del clic
    var tg = e.target;
    if (!cfg.thr || shots.length >= 6 || (tg && tg.closest && tg.closest('input,select,button,textarea,label'))) return;
    var x0 = Math.max(L.x + 10, Math.min(L.x + L.w - 10, cx + (Math.random() - .5) * 160)), c0 = Math.floor((x0 - L.x) / STEP);
    var y0 = L.y - (L.h[c0] || 0) - 4, T = .8, g = 620;
    for (var k = -8; k <= 8; k++) if (L.h[c0 + k] !== undefined) L.h[c0 + k] *= .6;   // toma un poco de nieve del suelo
    shots.push({ x: x0, y: y0, r: 5, tr: [], vx: (cx - x0) / T, vy: (cy - y0 - .5 * g * T * T) / T });
    burst(x0, y0, 6, 6, 0);   // respuesta inmediata al clic
  }

  function listen() {
    window.addEventListener('pointermove', function (e) {
      var now = performance.now(), s = Math.max(8, now - lastMove) / 1000;
      if (mx >= 0) { mvx = Math.max(-500, Math.min(500, (e.clientX - mx) / s)); mvy = Math.max(-500, Math.min(500, (e.clientY - my) / s)); }
      lastMove = now; mx = e.clientX; my = e.clientY;
    }, true);
    document.documentElement.addEventListener('mouseleave', function () { mx = -1; my = -1; });

    window.addEventListener('pointerdown', function (e) {
      if (!cfg.on || !e.altKey || e.button !== 0 || !L) return;
      var x = e.clientX, y = e.clientY, now = performance.now();
      if (!cfg.men) { if (!inZone(x, y)) throwBall(x, y, e); return; }   // sin muñecos, las bolitas siguen funcionando
      var dbl = now - ld.t < 350 && Math.hypot(x - ld.x, y - ld.y) < 14;
      ld = { t: now, x: x, y: y };

      if (hitPine(x, y)) {   // pino: brote (doble clic crece) o árbol (4-5 clics lo tumban)
        blk = true; stop(e);
        if (pine.st === 'sprout') { if (dbl) { pine.st = 'grow'; pine.g = 0; burst(pine.x, L.y - 4, 10, 8, 0); ld.t = 0; } }
        else if (pine.st === 'pine') {
          pine.clicks++; pine.wob = 1; burst(pine.x, L.y - 30, 14, 4, 0);
          if (pine.clicks >= pine.need) { pine.st = 'dis'; pine.dis = .7; }
        }
        return;
      }
      var m = hitMan(x, y);
      if (m) {   // bola o muñeco: 1.er clic lo menea, 2.º lo deshace; arrastrar mueve las bolas sueltas
        blk = true; stop(e);
        if (m.st === 'rest') { hold = m; m.st = 'drag'; m.px = x; m.py = y; m.moved = false; }
        else clickMan(m);
        return;
      }
      if (inZone(x, y)) {
        blk = true; stop(e);
        if (dbl) { ld.t = 0; if (pine || sproutAt) say('Solo puede haber un pino a la vez'); else spawnSprout(x); return; }
        if (men.length < 6) { hold = { x: x, y: L.y - 3, r: 3, vy: 0, st: 'grow', t0: now }; men.push(hold); } else fullDown = now;
      } else throwBall(x, y, e);
    }, true);

    window.addEventListener('pointerup', function () {
      setTimeout(function () { blk = false; }, 0);
      var now = performance.now();
      if (fullDown) { if (now - fullDown > 250) say('Máximo 3 muñecos: sacude la nieve para hacer más'); fullDown = 0; }
      if (!hold) return;
      var m = hold, tgt = null; hold = null;
      if (m.st === 'grow' && now - m.t0 < 220) { men.splice(men.indexOf(m), 1); return; }   // fue un clic, no una pulsación larga
      if (m.st === 'drag' && !m.moved) { m.st = 'rest'; clickMan(m); return; }              // clic sobre una bola suelta
      if (m.st === 'drag') for (var i = 0; i < men.length; i++) {
        var o = men[i];
        if (o !== m && o.st === 'rest' && Math.abs(m.x - o.x) < Math.max(o.r, m.r) && m.y < o.y + 2) { tgt = o; break; }
      }
      if (tgt) {
        var big = m.r >= tgt.r ? m : tgt, sm = big === m ? tgt : m;
        var used = men.filter(function (q) { return q.hd; }).map(function (q) { return q.sty; }), sy = 0;
        while (used.indexOf(sy) >= 0) sy++;
        big.sty = sm.sty = sy % 3; sm.r = Math.min(sm.r, big.r * .62);
        big.x = tgt.x; sm.x = big.x; sm.st = big.st = 'man'; big.hd = sm; sm.bd = big; save();
      } else { m.st = 'fall'; }
    }, true);

    ['mousedown', 'mouseup', 'click', 'dblclick', 'contextmenu'].forEach(function (ev) {
      window.addEventListener(ev, function (e) { if (blk) stop(e); }, true);
    });
  }

  /* ---------- Arranque: espera a que VS Code termine de pintar ---------- */
  function boot() {
    if (!document.body || !document.querySelector('.monaco-workbench')) return setTimeout(boot, 400);
    cv = document.createElement('canvas');
    cv.style.cssText = 'position:fixed;left:0;top:0;width:100vw;height:100vh;pointer-events:none;z-index:1000';
    document.body.appendChild(cv);
    ctx = cv.getContext('2d');
    measure(); recheck(); restore(); listen();
    window.addEventListener('resize', function () { measure(); });
    setInterval(recheck, 1000);
    setInterval(poll, 1500);
    poll();
    requestAnimationFrame(frame);
  }
  boot();
})();
