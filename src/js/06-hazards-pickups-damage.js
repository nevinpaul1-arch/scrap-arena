/* ---------- arena hazards: oil slicks, explosive barrels, junkyard crusher ---------- */
const HAZ = {
  town: { oil: [[460, 565, 46], [770, 175, 40], [990, 335, 38]], barrels: [[200, 320], [1010, 585], [700, 618], [455, 112]] },
  junk: { oil: [[520, 568, 44], [1050, 240, 40]], barrels: [[180, 180], [770, 625], [1090, 405], [470, 330]], crusher: { x: 760, y: 420, w: 124, h: 84 } },
  docks: { oil: [[480, 172, 44], [820, 612, 42], [1050, 300, 38]], barrels: [[150, 622], [560, 565], [1080, 150], [860, 330]] }
};
const HAZ_TXT = { town: 'HAZARDS: oil slicks + explosive barrels', junk: 'HAZARDS: oil, barrels + the CAR CRUSHER - stay off its pad when it flashes', docks: 'HAZARDS: oil slicks + explosive barrels' };
let barrels = [], oilCv = [], crusher = null, staticC = [], arenaIdxPrev = -1;
let SPIKES = [], spikeId = 1, GOO = [], SMOKES = [], smokeN = 1; // car-mod spike strips, goo puddles, smoke clouds
function rebuildObst() { OBST_C = staticC.concat(barrels.filter(b => b.alive).map(b => ({ x: b.x, y: b.y, r: b.r, barrel: b }))); }
function makeOil(r, seed) {
  const R2 = rng(seed), c = mkCanvas(Math.ceil(r * 7), Math.ceil(r * 7)), g = c.getContext('2d'), k = 2, cx = c.width / 2, cy = c.height / 2;
  g.beginPath(); const n = 14;
  for (let i = 0; i <= n; i++) { const a = i / n * 6.283, rr2 = r * k * (.75 + R2() * .35); g[i ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * rr2, cy + Math.sin(a) * rr2 * .85); }
  g.closePath(); g.fillStyle = 'rgba(14,11,10,.86)'; g.fill();
  for (let i = 0; i < 5; i++) { const a = R2() * 6.283, d = r * k * (.9 + R2() * .3); g.beginPath(); g.arc(cx + Math.cos(a) * d, cy + Math.sin(a) * d * .85, r * k * (.1 + R2() * .12), 0, 6.283); g.fill(); }
  const gr = g.createLinearGradient(cx - r * k, cy - r * k, cx + r * k, cy + r * k);
  gr.addColorStop(0, 'rgba(120,60,200,.0)'); gr.addColorStop(.35, 'rgba(70,140,220,.22)'); gr.addColorStop(.5, 'rgba(90,220,140,.2)'); gr.addColorStop(.65, 'rgba(230,200,80,.2)'); gr.addColorStop(1, 'rgba(220,80,120,0)');
  g.globalCompositeOperation = 'source-atop'; g.fillStyle = gr; g.fillRect(0, 0, c.width, c.height);
  g.fillStyle = 'rgba(255,255,255,.18)'; g.beginPath(); g.ellipse(cx - r * k * .25, cy - r * k * .3, r * k * .35, r * k * .12, -.4, 0, 6.283); g.fill();
  return c;
}
const OBJ_IMG = {};
const EL = {}; // clay map-element sprites, 4 px per game unit
function elOk(k) { const im = EL[k]; return im && im.naturalWidth ? im : null; }
function elDraw(k, x, y, w, h) { const im = elOk(k); if (!im) return false; ctx.drawImage(im, x, y, w === undefined ? im.naturalWidth / 4 : w, h === undefined ? im.naturalHeight / 4 : h); return true; }

function drawObjs() {
  const ky = 1 / (AR.BPU * TK);
  if (arena === DEPOT && OBJ_IMG.junk) { // the Depot's tyre stacks, drums and crushed piles are sprites over its background
    for (const w of DEPOT.walls) { if (w.k === 'cont' || w.k === 'jer') continue; const im = OBJ_IMG.junk[w.k], m = ASSET.objm.junk[w.k]; if (im && im.naturalWidth && m) ctx.drawImage(im, w.x - m.ax / AR.BPU, w.y - m.ay * ky, m.w / AR.BPU, m.h * ky); }
  }
  const imgs = OBJ_IMG[arena.id]; if (!imgs) return;
  for (const g of LAY.groups) { const im = imgs[g.k], m = ASSET.objm[arena.id][g.k]; if (!im || !im.naturalWidth) continue;
    ctx.drawImage(im, g.x - m.ax / AR.BPU, g.y - m.ay * ky, m.w / AR.BPU, m.h * ky); }
  if (window.__obst) { ctx.strokeStyle = 'rgba(255,0,0,.9)'; ctx.lineWidth = 1.5; for (const o of OBST_C) { ctx.beginPath(); ctx.arc(o.x, o.y, o.r, 0, 6.283); ctx.stroke(); } }
}
let wetMarks = [];
function updatePuddles(dt) {
  const now = performance.now();
  for (const p of LAY.puddles) {
    // water sloshes: a damped spring pulls the surface back after a car pushes it
    p.vx += (-38 * p.dx - 5.5 * p.vx) * dt; p.vy += (-38 * p.dy - 5.5 * p.vy) * dt; p.dx += p.vx * dt; p.dy += p.vy * dt;
    const dm = Math.hypot(p.dx, p.dy); if (dm > 9) { p.dx *= 9 / dm; p.dy *= 9 / dm; }
    for (const r of p.rip) r.t += dt; p.rip = p.rip.filter(r => r.t < 1.1);
    const ca = Math.cos(-p.rot), sa = Math.sin(-p.rot);
    for (const c of cars) {
      if (c.dead) continue;
      const lx = (c.x - p.x) * ca - (c.y - p.y) * sa, ly = (c.x - p.x) * sa + (c.y - p.y) * ca, inside = (lx * lx) / (p.rx * p.rx) + (ly * ly) / (p.ry * p.ry) < 1.05;
      const sp = Math.hypot(c.vx, c.vy);
      if (inside) {
        c.wetD = 0; c.wet = 1;
        if (sp > 25) {
          p.vx += c.vx * .9 * dt; p.vy += c.vy * .9 * dt;
          c.ripT = (c.ripT || 0) - dt;
          if (c.ripT <= 0) { c.ripT = .09; p.rip.push({ x: lx, y: ly, t: 0 }); if (p.rip.length > 14) p.rip.shift(); }
          if (Math.random() < Math.min(.9, sp / 300) * dt * 20) { const [sx, sy] = toWorld(c, rand(-20, 20), (Math.random() < .5 ? -1 : 1) * (c.cW || WD) * .55); spark(sx, sy, 3, 60 + sp * .35, '#cdeeff'); }
          if (!c.splashSnd || now - c.splashSnd > 380) { c.splashSnd = now; if (sp > 80) noise(.18, 'bandpass', 1400, Math.min(.18, sp / 1400)); }
        }
      } else if (c.wet > 0) {
        // wet tyres leave streaks for ~2 m (6-7 ft) after leaving the water; streaks fade out over ~4.5 s
        const d = sp * dt; c.wetD = (c.wetD || 0) + d; c.wet = Math.max(0, 1 - c.wetD / 24);
        if (d > .2 && c.wet > 0) {
          const rx = -(c.cL || L) * .32, wz = (c.cW || WD) * .38;
          for (const s2 of [-1, 1]) { const [x2, y2] = toWorld(c, rx, s2 * wz), key = s2 < 0 ? 'wl' : 'wr', prev = c[key]; if (prev && Math.hypot(prev[0] - x2, prev[1] - y2) < 30) wetMarks.push({ x1: prev[0], y1: prev[1], x2, y2, a: c.wet, t: now }); c[key] = [x2, y2]; }
        }
        if (c.wet <= 0) c.wl = c.wr = null;
      }
    }
  }
  if (wetMarks.length > 900) wetMarks.splice(0, wetMarks.length - 900);
  wetMarks = wetMarks.filter(m => now - m.t < 4600);
}
function drawPuddles() {
  const now = performance.now();
  for (const p of LAY.puddles) {
    ctx.save(); ctx.translate(p.x + p.dx * .5, p.y + p.dy * .5); ctx.rotate(p.rot);
    const st = 1 + Math.min(.12, Math.hypot(p.vx, p.vy) / 260);
    // damp rim around the water
    if (!elOk('puddle_1')) { ctx.fillStyle = 'rgba(30,24,18,.28)'; ctx.beginPath(); ctx.ellipse(0, 0, p.rx * 1.12, p.ry * 1.18, 0, 0, 6.283); ctx.fill(); }
    ctx.save(); ctx.translate(p.dx * .5, p.dy * .5); ctx.scale(st, 1 / st);
    const pim = elOk('puddle_' + (1 + (p.seed >>> 0) % 3));
    if (pim) { ctx.globalAlpha = .9; ctx.drawImage(pim, -p.rx * 1.12, -p.ry * 1.18, p.rx * 2.24, p.ry * 2.36); ctx.globalAlpha = 1; ctx.beginPath(); ctx.ellipse(0, 0, p.rx, p.ry, 0, 0, 6.283); ctx.save(); ctx.clip(); }
    else { ctx.beginPath(); const R2 = rng(p.seed); for (let i = 0; i <= 18; i++) { const a = i / 18 * 6.283, w2 = .9 + R2() * .16; ctx[i ? 'lineTo' : 'moveTo'](Math.cos(a) * p.rx * w2, Math.sin(a) * p.ry * w2); } ctx.closePath();
    const gr = ctx.createLinearGradient(-p.rx, -p.ry, p.rx, p.ry); gr.addColorStop(0, 'rgba(120,175,200,.82)'); gr.addColorStop(1, 'rgba(60,110,140,.82)');
    ctx.fillStyle = gr; ctx.fill(); ctx.save(); ctx.clip();
    ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.ellipse(-p.rx * .25 + Math.sin(now / 900 + p.seed) * 2, -p.ry * .35, p.rx * .45, p.ry * .22, 0, 3.4, 5.4); ctx.stroke(); }
    for (const r of p.rip) { const k = r.t / 1.1; ctx.strokeStyle = 'rgba(235,248,255,' + (.7 * (1 - k)) + ')'; ctx.lineWidth = 2 * (1 - k) + .4; ctx.beginPath(); ctx.ellipse(r.x, r.y, 4 + k * 46, (4 + k * 46) * .62, 0, 0, 6.283); ctx.stroke(); }
    ctx.restore(); ctx.restore(); ctx.restore();
  }
  const now2 = performance.now();
  ctx.lineCap = 'round';
  for (const m of wetMarks) { const f = 1 - (now2 - m.t) / 4600; if (f <= 0) continue; ctx.strokeStyle = 'rgba(28,40,52,' + (.42 * m.a * f) + ')'; ctx.lineWidth = 3.2; ctx.beginPath(); ctx.moveTo(m.x1, m.y1); ctx.lineTo(m.x2, m.y2); ctx.stroke(); }
}
function resetHazards() {
  const hz = HAZ[arena.id] || {};
  staticC = []; for (const o of LAY.fixed.concat(LAY.groups)) for (const [dx, dy, r] of o.c) staticC.push({ x: o.x + dx, y: o.y + dy, r });
  barrels = LAY.barrels.map(([x, y]) => ({ x, y, r: 13, alive: true }));
  oilCv = LAY.oil.map(([x, y, r], i) => ({ x, y, r, cv: makeOil(r, i * 13 + arenaIdx * 7 + 3) }));
  crusher = hz.crusher ? Object.assign({ phase: 'idle', t: 4.5, e: 1, bt: 0 }, hz.crusher) : null;
  if (mod('oil') || mod('barrels')) {
    const R2 = rng(daily.seed + arenaIdx * 31), free = (x, y, rr) => !staticC.some(o => Math.hypot(o.x - x, o.y - y) < o.r + rr) && Math.hypot(x - W / 2, y - (H / 2 + 150)) > 140 && !(crusher && Math.abs(x - crusher.x) < crusher.w && Math.abs(y - crusher.y) < crusher.h) && !barrels.some(b => Math.hypot(b.x - x, b.y - y) < 60) && !oilCv.some(o => Math.hypot(o.x - x, o.y - y) < o.r * 2.4 + rr);
    const n = mod('oil') ? oilCv.length : 5;
    for (let i = 0, tries = 0; i < n && tries < 300; tries++) {
      const x = 90 + R2() * (W - 180), y = 90 + R2() * (H - 180);
      if (mod('oil')) { const r = 36 + R2() * 10; if (free(x, y, r * 2)) { oilCv.push({ x, y, r, cv: makeOil(r, (R2() * 1e6) | 0) }); i++; } }
      else if (free(x, y, 40)) { barrels.push({ x, y, r: 13, alive: true }); i++; }
    }
  }
  rebuildObst();
}
function triggerBarrel(b, by) { if (!b.alive) return; b.alive = false; rebuildObst(); booms.push({ x: b.x, y: b.y, t: .06, by, barrel: true }); }
function updateHazards(dt) {
  for (const c of cars) {
    if (c.dead) continue;
    if (c.oilT > 0) c.oilT -= dt;
    for (const o of oilCv) if (Math.hypot(c.x - o.x, c.y - o.y) < o.r * .85) {
      if (!(c.oilT > 0) && Math.hypot(c.vx, c.vy) > 110) { c.spin = clamp(c.spin + (Math.random() < .5 ? -1 : 1) * rand(2, 3.5), -7, 7); if (c.isPlayer) addText(c.x, c.y - 40, 'OIL!', '#cfd6e2'); }
      c.oilT = .45;
    }
  }
  if (!crusher || state !== 'play' || waveMode !== 'fight' || introT > 0) return;
  const cr = crusher; cr.t -= dt;
  if (cr.phase === 'idle') { cr.e = 1; if (cr.t <= 0) { cr.phase = 'warn'; cr.t = 1.6; cr.bt = 0; } }
  else if (cr.phase === 'warn') { cr.bt -= dt; if (cr.bt <= 0) { beep(cr.t < .6 ? 1100 : 760, .08, .07); cr.bt = cr.t < .6 ? .12 : .25; } if (cr.t <= 0) { cr.phase = 'slam'; cr.t = .16; } }
  else if (cr.phase === 'slam') { cr.e = Math.max(0, cr.t / .16); if (cr.t <= 0) { cr.e = 0; crushImpact(); cr.phase = 'up'; cr.t = 1.3; } }
  else if (cr.phase === 'up') { cr.e = 1 - Math.max(0, cr.t / 1.3); if (cr.t <= 0) { cr.phase = 'idle'; cr.t = rand(4.5, 7); } }
}
function crushImpact() {
  const cr = crusher; nev('cr'); shake = 26; boomSnd(); flashA = Math.max(flashA, .15);
  ring(cr.x, cr.y, 120, '#d8c8a8', .5, 9);
  for (let i = 0; i < 26; i++) parts.push({ x: cr.x + rand(-cr.w / 2, cr.w / 2), y: cr.y + (Math.random() < .5 ? -1 : 1) * cr.h / 2, vx: rand(-60, 60), vy: rand(-60, 60), life: rand(.7, 1.3), max: 1.3, size: rand(6, 11), sp: 'dust', type: 'smoke', k: 1.4 });
  for (const c of cars) {
    if (c.dead || Math.abs(c.x - cr.x) > cr.w / 2 + 4 || Math.abs(c.y - cr.y) > cr.h / 2 + 4) continue;
    const by = c.isPlayer ? null : player;
    for (let k = 0; k < 2 && !c.dead; k++) { c.inv = 0; hitCar(c, [c.x, c.y - 10], by, 420, 0, 1, true); }
    c.vx *= .2; c.vy *= .2;
    if (!c.isPlayer) { if (c.dead) { score += 150; addText(c.x, c.y - 70, 'CRUSHED!  +150', '#ffd23f', true); } else addText(c.x, c.y - 70, 'CRUSHED!', '#ffd23f'); }
    else addText(c.x, c.y - 70, 'CRUSHED!', '#ff6b75', true);
  }
}
function drawOil() {
  for (const o of oilCv) {
    const im = elOk('oil_' + (1 + ((o.x * 7 + o.y * 3) | 0) % 3));
    if (!im) { ctx.drawImage(o.cv, o.x - o.cv.width / 4, o.y - o.cv.height / 4, o.cv.width / 2, o.cv.height / 2); continue; }
    const D = o.r * 2 / .85; ctx.save(); ctx.translate(o.x, o.y); ctx.rotate(((o.x * 13 + o.y * 5) | 0) % 628 / 100); ctx.drawImage(im, -D / 2, -D / 2, D, D); ctx.restore();
  }
}
function stripes(x, y, w, h, s, c1, c2) { ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip(); ctx.fillStyle = c1; ctx.fillRect(x, y, w, h); ctx.strokeStyle = c2; ctx.lineWidth = s * .5; for (let k = -h; k < w + h; k += s) { ctx.beginPath(); ctx.moveTo(x + k, y + h); ctx.lineTo(x + k + h, y); ctx.stroke(); } ctx.restore(); }
function drawCrusherBase() {
  if (!crusher) return;
  const cr = crusher, x0 = cr.x - cr.w / 2, y0 = cr.y - cr.h / 2, warn = cr.phase === 'warn' && Math.floor(performance.now() / 130) % 2;
  if (elDraw(warn ? 'crusher_base_warn' : 'crusher_base', x0 - 7, y0 - 7, cr.w + 14, cr.h + 14)) { ctx.fillStyle = `rgba(0,0,0,${.12 + (1 - cr.e) * .45})`; ctx.fillRect(x0 + 4 + cr.e * 10, y0 + 4 + cr.e * 6, cr.w - 8, cr.h - 8); return; }
  stripes(x0 - 7, y0 - 7, cr.w + 14, cr.h + 14, 12, warn ? '#ff3b30' : '#f2c230', '#1a1a1a');
  const gr = ctx.createLinearGradient(x0, y0, x0 + cr.w, y0 + cr.h); gr.addColorStop(0, '#7d838c'); gr.addColorStop(1, '#5a6068');
  ctx.fillStyle = gr; ctx.fillRect(x0, y0, cr.w, cr.h);
  ctx.strokeStyle = 'rgba(0,0,0,.25)'; ctx.lineWidth = 1.2; for (let x = x0 + 10; x < x0 + cr.w; x += 12) { ctx.beginPath(); ctx.moveTo(x, y0 + 4); ctx.lineTo(x + 6, y0 + cr.h - 4); ctx.stroke(); }
  ctx.fillStyle = `rgba(0,0,0,${.12 + (1 - cr.e) * .45})`; ctx.fillRect(x0 + 4 + cr.e * 10, y0 + 4 + cr.e * 6, cr.w - 8, cr.h - 8);
}
function drawCrusherHead() {
  if (!crusher) return;
  const cr = crusher, lift = cr.e * 46 * Math.sin(AR.TILT * Math.PI / 180) / TK, x0 = cr.x - cr.w / 2, y0 = cr.y - cr.h / 2 - lift;
  const pil = elOk('crusher_pillar'), hd = elOk('crusher_head');
  for (const px of [x0 - 16, x0 + cr.w + 4]) { if (pil) ctx.drawImage(pil, px, cr.y - cr.h / 2 - 30, 12, cr.h + 30); else { ctx.fillStyle = '#3a3f46'; ctx.fillRect(px, cr.y - cr.h / 2 - 30, 12, cr.h + 30); ctx.fillStyle = '#5a6068'; ctx.fillRect(px + 2, cr.y - cr.h / 2 - 30, 4, cr.h + 30); } const on = cr.phase === 'warn' && Math.floor(performance.now() / 130) % 2; ctx.fillStyle = on ? '#ff3b30' : '#5a1810'; ctx.beginPath(); ctx.arc(px + 6, cr.y - cr.h / 2 - 32, 5, 0, 6.283); ctx.fill(); if (on) { ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(PUFF.red, px - 14, cr.y - cr.h / 2 - 52, 40, 40); ctx.globalCompositeOperation = 'source-over'; } }
  ctx.fillStyle = '#2c3036'; ctx.fillRect(x0 - 2, y0 + cr.h - 2, cr.w + 4, 10);
  if (hd) { ctx.drawImage(hd, x0, y0, cr.w, cr.h); return; }
  const gr = ctx.createLinearGradient(0, y0, 0, y0 + cr.h); gr.addColorStop(0, '#a8aeb6'); gr.addColorStop(1, '#6c727b');
  ctx.fillStyle = gr; ctx.fillRect(x0, y0, cr.w, cr.h);
  ctx.fillStyle = 'rgba(0,0,0,.22)'; for (let x = x0 + 14; x < x0 + cr.w - 6; x += 20) ctx.fillRect(x, y0 + 6, 5, cr.h - 12);
  stripes(x0, y0, cr.w, 9, 10, '#f2c230', '#1a1a1a');
  ctx.fillStyle = '#d6dae0'; for (const [rx, ry] of [[6, 14], [cr.w - 6, 14], [6, cr.h - 6], [cr.w - 6, cr.h - 6]]) { ctx.beginPath(); ctx.arc(x0 + rx, y0 + ry, 2.2, 0, 6.283); ctx.fill(); }
}
function drawBarrels() {
  const lift = 14 * Math.sin(AR.TILT * Math.PI / 180) / TK, now = performance.now();
  const bim = elOk('barrel');
  for (const b of barrels) {
    if (!b.alive) continue;
    if (bim) { const k = b.r / 13; ctx.fillStyle = 'rgba(0,0,0,.26)'; ctx.beginPath(); ctx.ellipse(b.x + 9 * k, b.y + 1 * k, 15 * k, 8 * k, -.15, 0, 6.283); ctx.fill(); ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.ellipse(b.x + 1 * k, b.y + 1 * k, 13 * k, 6.5 * k, 0, 0, 6.283); ctx.fill(); }
    else { ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.beginPath(); ctx.ellipse(b.x + 6, b.y + 3, b.r, b.r * .8, 0, 0, 6.283); ctx.fill(); }
    if (bim) { const k = b.r / 13; ctx.drawImage(bim, b.x - 16 * k, b.y - 34 * k, 32 * k, 40 * k); continue; }
    const gs = ctx.createLinearGradient(b.x - b.r, 0, b.x + b.r, 0); gs.addColorStop(0, '#8a1a12'); gs.addColorStop(.4, '#d8382a'); gs.addColorStop(1, '#7a140e');
    ctx.fillStyle = gs; ctx.fillRect(b.x - b.r, b.y - lift, b.r * 2, lift); ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, Math.PI); ctx.fill();
    ctx.fillStyle = '#f2c230'; ctx.fillRect(b.x - b.r, b.y - lift * .55, b.r * 2, lift * .25);
    const gt = ctx.createRadialGradient(b.x - 4, b.y - lift - 4, 1, b.x, b.y - lift, b.r); gt.addColorStop(0, '#ff6a50'); gt.addColorStop(1, '#b82418');
    ctx.fillStyle = gt; ctx.beginPath(); ctx.arc(b.x, b.y - lift, b.r, 0, 6.283); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,.35)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(b.x, b.y - lift, b.r - 2, 0, 6.283); ctx.stroke();
    ctx.fillStyle = '#ffd23f'; ctx.beginPath(); ctx.moveTo(b.x, b.y - lift - 7); ctx.lineTo(b.x + 6, b.y - lift + 4); ctx.lineTo(b.x - 6, b.y - lift + 4); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#1a1a1a'; ctx.fillRect(b.x - .8, b.y - lift - 3, 1.6, 4); ctx.fillRect(b.x - .8, b.y - lift + 2, 1.6, 1.4);
  }
}
function drawBossBar() {
  const bs = cars.filter(c => c.boss && (!c.dead || c.partner)); const b = bs.find(c => !c.dead); if (!b) return;
  const rem = bs.filter(q => !q.dead).reduce((t, q) => t + PARTS.filter(p => p !== 'bumper' && q.parts[p]).reduce((s, p) => s + q.php[p], 0), 0), w = Math.min(420, innerWidth * .5), x = (innerWidth - w) / 2, y = 64;
  const bi = BOSS_INFO[b.bossKind] || BOSS_INFO.dozer, rage = bs.some(q => q.rage && !q.dead);
  ctx.fillStyle = 'rgba(10,11,14,.78)'; ctx.fillRect(x - 10, y - 22, w + 20, 40);
  ctx.fillStyle = rage ? '#ff5a4e' : '#ffd23f'; ctx.font = '900 13px system-ui,sans-serif'; ctx.textAlign = 'left'; ctx.fillText(bi.name + (rage ? ' - RAGE' : ''), x, y - 6);
  ctx.fillStyle = '#9aa3b2'; ctx.font = '700 11px system-ui,sans-serif'; ctx.textAlign = 'right'; ctx.fillText(bi.bar, x + w, y - 6);
  const n = bs.reduce((t, q) => t + q.phpMax, 0), sw = (w - (n - 1) * 3) / n;
  for (let i = 0; i < n; i++) { ctx.fillStyle = i < rem ? '#ff5a4e' : 'rgba(255,255,255,.12)'; ctx.fillRect(x + i * (sw + 3), y + 2, sw, 8); }
  ctx.textAlign = 'center';
}

/* ---------- pickups ---------- */
const PK = { wrench: { col: '#3ddc84', label: 'REPAIR' }, armor: { col: '#4cc9f0', label: 'ARMOR' }, nitro: { col: '#ff9f1c', label: 'NITRO' } };
function spawnPickup() {
  const ws = [['wrench', player.lost ? 1 + player.lost * 1.2 : .3], ['armor', player.armor ? 0 : 1], ['nitro', player.nitro > .8 ? .3 : 1]];
  const tot = ws.reduce((s, w) => s + w[1], 0); let r = srand() * tot, k = 'wrench';
  for (const [t, w] of ws) { if ((r -= w) <= 0) { k = t; break; } }
  let x, y, tries = 0;
  do { x = srange(M + 60, W - M - 60); y = srange(M + 60, H - M - 60); tries++; }
  while (tries < 60 && (Math.hypot(x - player.x, y - player.y) < 140 || OBST_C.some(o => Math.hypot(o.x - x, o.y - y) < o.r + 30) || pickups.some(p => Math.hypot(p.x - x, p.y - y) < 120)));
  pickups.push({ k, x, y, t: 0, life: 12 });
}
function collectPickup(p, who) {
  const P = PK[p.k], player = who || window.__localPlayer();
  if (p.k === 'wrench') {
    const lost = PARTS.filter(q => !player.parts[q]);
    if (lost.length) { const q = lost[(Math.random() * lost.length) | 0]; player.parts[q] = true; player.lost--; addText(p.x, p.y - 20, PNAME[q].toUpperCase() + ' FIXED', P.col); }
    else { score += 50; addText(p.x, p.y - 20, 'REPAIR +50', P.col); }
  } else if (p.k === 'armor') { player.armor = 1; addText(p.x, p.y - 20, 'ARMOR ON', P.col); }
  else { player.nitro = 1; addText(p.x, p.y - 20, 'NITRO FULL', P.col); }
  ring(p.x, p.y, 46, P.col, .4, 4); spark(p.x, p.y, 14, 180, P.col);
  SFX.pickup();
  updateHud();
}
function drawPickups() {
  const now = performance.now() / 1000;
  for (const p of pickups) {
    const rem = p.life - p.t; if (rem < 3 && Math.floor(now * 8) % 2) continue;
    const bob = Math.sin(now * 4 + p.x) * 2, col = PK[p.k].col, x = p.x, y = p.y + bob;
    ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.beginPath(); ctx.ellipse(p.x + 3, p.y + 6, 13, 7, 0, 0, 6.283); ctx.fill();
    ctx.globalAlpha = .35 + .2 * Math.sin(now * 6); ctx.drawImage(PUFF[p.k === 'armor' ? 'blue' : p.k === 'nitro' ? 'fire' : 'warm'], x - 30, y - 30, 60, 60); ctx.globalAlpha = 1;
    if (elDraw(p.k === 'armor' ? 'pickup_armor' : p.k === 'nitro' ? 'pickup_nitro' : 'pickup_repair', x - 16, y - 16, 32, 32)) continue;
    ctx.fillStyle = '#15181d'; ctx.beginPath(); ctx.arc(x, y, 14, 0, 6.283); ctx.fill();
    ctx.strokeStyle = col; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(x, y, 13, 0, 6.283); ctx.stroke();
    ctx.save(); ctx.translate(x, y); ctx.fillStyle = col; ctx.strokeStyle = col;
    if (p.k === 'wrench') {
      ctx.rotate(-.8); ctx.fillRect(-1.6, -2, 3.2, 10);
      ctx.beginPath(); ctx.arc(0, -4, 4.2, 0, 6.283); ctx.fill();
      ctx.fillStyle = '#15181d'; ctx.fillRect(-1.3, -9, 2.6, 5);
    } else if (p.k === 'armor') {
      ctx.beginPath(); ctx.moveTo(0, -8); ctx.lineTo(7, -5); ctx.quadraticCurveTo(6.5, 4, 0, 8.5); ctx.quadraticCurveTo(-6.5, 4, -7, -5); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#15181d'; ctx.fillRect(-.8, -5, 1.6, 10);
    } else {
      ctx.beginPath(); ctx.moveTo(2, -9); ctx.lineTo(-5, 1); ctx.lineTo(-.5, 1); ctx.lineTo(-2, 9); ctx.lineTo(5, -1.5); ctx.lineTo(.5, -1.5); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  }
}

/* ---------- damage ---------- */
function regionOf(v, cp) {
  const [lx, ly] = toLocal(v, cp[0], cp[1]);
  if (Math.abs(lx) / ((v.cL || L) / 2) > Math.abs(ly) / ((v.cW || WD) / 2)) return lx > 0 ? 'front' : 'rear';
  return ly < 0 ? 'left' : 'right';
}
const REGION_PREFS = { front: ['hood', 'bumper'], rear: ['trunk', 'bumper'], left: ['doorL'], right: ['doorR'] };
function losePart(v, region, nx, ny, closing, force) {
  let pick = force || REGION_PREFS[region].find(p => v.parts[p]);
  if (!pick) { const rem = PARTS.filter(p => v.parts[p]); pick = rem[(Math.random() * rem.length) | 0]; }
  v.parts[pick] = false; v.lost++;
  if (!v.isPlayer && !mpOn()) dropScrap(v.x, v.y, v.boss ? 5 : 2);
  partFx(v, pick, nx, ny, closing); nev('p', v.id, pick, +nx.toFixed(2), +ny.toFixed(2), closing | 0);
  return pick;
}
function partFx(v, pick, nx, ny, closing) {
  const D = SD(v.styleId), bx = (SPR.cars[v.styleId] && SPR.cars[v.styleId].boxes[pick]) || [D.fw / 2 - 30, D.fh / 2 - 30, D.fw / 2 + 30, D.fh / 2 + 30];
  const [wx, wy] = toWorld(v, ((bx[0] + bx[2]) / 2 - D.fw / 2) / D.spu, ((bx[1] + bx[3]) / 2 - D.fh / 2) / D.spu), sp = Math.min(closing, 600) * .5 + 70;
  const dir = Math.atan2(ny, nx) + rand(-.5, .5);
  debris.push({ x: wx, y: wy, z: 2, vz: rand(160, 300), a: v.a, vx: Math.cos(dir) * sp + v.vx * .5, vy: Math.sin(dir) * sp + v.vy * .5, spin: rand(-12, 12),
    kind: pick, sid: v.styleId, col: v.col[0], bx, t: 0 });
  if (debris.length > 70) debris.shift();
  if (pick === 'doorL' || pick === 'doorR' || pick === 'hood') { shards(wx, wy, 8); SFX.glass.raw ? SFX.glass.raw() : SFX.glass(); } else (SFX.clang.raw || SFX.clang)(.8);
}
function hitCar(v, cp, atk, closing, nx, ny, noKb) {
  if (v.inv > 0 || v.dead) return false;
  if (v.traffic) { spark(cp[0], cp[1], 8, 180, '#ddd'); thud(.22, 120); return false; } // Delivery Run traffic dents but never breaks
  if (v.isPlayer && atk && atk.isPlayer && atk !== v && (mpOn() || teamOn()) && (!teamOn() || (v.team === atk.team && !BLAST))) return false; // no friendly fire (co-op, or team-mates in versus unless it's a blast)
  if (v.armor) {
    v.armor = 0; v.inv = .6;
    spark(cp[0], cp[1], 18, 240, '#8fe3ff'); ring(v.x, v.y, 44, '#4cc9f0', .35, 4); thud(.35, 220);
    addText(v.x, v.y - 36, 'ARMOR BLOCKED', '#8fe3ff');
    if (v.isPlayer) hitStop = Math.max(hitStop, .05);
    updateHud(); return false;
  }
  const region = regionOf(v, cp);
  if (v.perk === 'bull' && region === 'front' && !(v.bullT > 0)) { // bull bar soaks the hit
    v.bullT = 3; v.inv = .35; spark(cp[0], cp[1], 16, 240, '#e6ebf2'); thud(.4, 180); addText(v.x, v.y - 36, 'BULL BAR!', '#cfd6e2');
    if (atk && !noKb) { atk.vx -= nx * 120; atk.vy -= ny * 120; } return false;
  }
  if (v.mod === 'plow' && region === 'front' && closing < 430 && !v.boss) { // plow: the hit glances off sideways
    const sx = -Math.sin(v.a), sy = Math.cos(v.a), sg = atk && ((atk.x - v.x) * sx + (atk.y - v.y) * sy) > 0 ? 1 : -1;
    if (atk && !noKb) { atk.vx += sx * sg * 260; atk.vy += sy * sg * 260; atk.spin += sg * 2.5; } v.inv = .3; spark(cp[0], cp[1], 12, 220, '#ffbe0b'); addText(v.x, v.y - 36, 'PLOWED ASIDE', '#ffd166'); return false;
  }
  if (v.perk === 'ghost' && Math.random() < 1 / 3) { v.inv = .4; spark(cp[0], cp[1], 10, 200, '#b9c3ff'); addText(v.x, v.y - 36, 'GLANCED OFF', '#b9c3ff'); return false; }
  let force;
  if (v.boss) {
    if (region === 'front' && v.bossKind === 'dozer') {
      spark(cp[0], cp[1], 16, 240, '#e6ebf2'); thud(.35, 190); v.inv = .25;
      addText(v.x, v.y - 60, 'BLOCKED!', '#cfd6e2');
      if (atk && !noKb) { atk.vx -= nx * 140; atk.vy -= ny * 140; }
      return false;
    }
    force = ({ front: ['hood', 'trunk'], rear: ['trunk', 'hood'], left: ['doorL', 'hood'], right: ['doorR', 'hood'] }[region]).find(p => v.parts[p]) || ['hood', 'trunk', 'doorL', 'doorR'].find(p => v.parts[p]);
    if (!force) return false;
    if (--v.php[force] > 0) {
      v.inv = .45; spark(cp[0], cp[1], 22, 300, '#ffd166'); crunch(.5); thud(.5, 90); shake = Math.min(18, shake + 7);
      dropScrap(cp[0], cp[1], 2);
      if (atk && atk.isPlayer && teamOn()) { v.lastTeam = atk.team; atk.dmg = (atk.dmg || 0) + 15; atk.bossDmg = (atk.bossDmg || 0) + 15; atk.score = (atk.score || 0) + 15; addText(v.x, v.y - 60, 'CRACKED!', '#ffd166'); }
      else if (atk && atk.isPlayer) { combo.n = combo.t > 0 ? combo.n + 1 : 1; combo.t = 2.2; const pts = 15 * comboMult(); score += pts; addText(v.x, v.y - 60, 'CRACKED!  +' + pts, '#ffd166'); hitStop = Math.max(hitStop, .07); SFX.clang(1); SFX.gasp(); }
      addDent(v, cp, 1.4);
      updateHud(); return true;
    }
  }
  const pick = losePart(v, region, nx, ny, closing, force);
  addDent(v, cp, 1);
  if (atk && atk.perk === 'drift' && atk.slip > 110 && !noKb && !v.boss && v.lost < (v.maxLost || 5)) losePart(v, region, nx, ny, closing); // Drift King: drift hits rip off 2
  if (mod('glass') && !v.boss && v.lost < (v.maxLost || 5)) losePart(v, region, nx, ny, closing);
  v.inv = v.perk === 'ghost' ? 1.1 : .7;
  // knockback: heavier attackers shove harder; side hits spin the victim
  if (!noKb) {
    const kb = Math.min(atk && atk.perk === 'bull' ? 300 : 230, 70 * (atk ? atk.mass : 1) / v.mass * (1 + .15 * (atk && atk.ram || 0)) * (atk && atk.perk === 'bull' && regionOf(atk, cp) === 'front' ? 1.6 : 1));
    v.vx += nx * kb; v.vy += ny * kb;
    const rx = cp[0] - v.x, ry = cp[1] - v.y;
    v.spin = clamp(v.spin + clamp((rx * ny - ry * nx) * .09, -3, 3) * (region === 'left' || region === 'right' ? 1.4 : .6), -7, 7);
  }
  hitFx(cp[0], cp[1], closing); nev('h', cp[0] | 0, cp[1] | 0, closing | 0);
  let txt = PNAME[pick].toUpperCase() + ' GONE!', col = v.isPlayer ? '#ff6b75' : '#ffd166';
  if (atk && atk.isPlayer && atk !== v && teamOn() && v.boss) v.lastTeam = atk.team;
  if (atk && atk.isPlayer && atk !== v && (!v.isPlayer || teamOn()) && !(teamOn() && v.isPlayer && v.team === atk.team)) {
    const mineHit = !teamOn() || atk === player; // bots don't drive the local combo / hit-stop
    if (mineHit) { combo.n = combo.t > 0 ? combo.n + 1 : 1; combo.t = 2.2; }
    const mult = comboMult();
    let pts = 10 * mult, bonus = [];
    if (atk.slip > 110 && !noKb) { pts += 25; bonus.push('DRIFT HIT +25'); }
    // pinned against a wall or obstacle -> double damage
    const px = v.x + nx * 34, py = v.y + ny * 34;
    const pinned = !noKb && (px < M || px > W - M || py < M || py > H - M || OBST_C.some(o => Math.hypot(o.x - px, o.y - py) < o.r + 6));
    if (pinned && !v.boss && v.lost < 5) { losePart(v, region, nx, ny, closing); pts += 30; bonus.push('PINNED! +30'); }
    if (teamOn()) { atk.score = (atk.score || 0) + pts; atk.dmg = (atk.dmg || 0) + pts; if (v.boss) atk.bossDmg = (atk.bossDmg || 0) + pts; } else score += pts; atk.nitro = Math.min(1, atk.nitro + .2 * (atk.nitroEff || 1) * nitroK());
    if (mineHit) { if (combo.n >= 3) SFX.combo(Math.min(combo.n, 8)); if (pinned || combo.n === 4) SFX.cheer(.6); }
    txt += '  +' + pts;
    bonus.forEach((b, i) => addText(v.x, v.y - 54 - i * 16, b, '#7dffb0'));
    if (mineHit || v === player) hitStop = Math.max(hitStop, .05 + Math.min(closing, 500) / 10000);
  }
  if (v.isPlayer) { v.lastHitT = performance.now() / 1000; if (v === player) { hitStop = Math.max(hitStop, .07); hurtA = .55; lastPlayerHitT = v.lastHitT; } if (!teamOn()) { combo.n = 0; combo.t = 0; } if (v.lost >= 3) SFX.ooh(); if (atk && !atk.isPlayer) { if (atk.ai) atk.ai.landed = true; enemyEmote(atk, 'taunt', .55); } }
  else if (atk && atk.isPlayer && v.ai && !v.boss) enemyEmote(v, 'dizzy', .18);
  addText(v.x, v.y - 36, txt, col);
  if (v.lost >= (v.maxLost || 5)) killCar(v, atk);
  updateHud();
  return true;
}
function hitFx(x, y, closing) { spark(x, y, 18, 280, '#ffd166'); spark(x, y, 7, 170, '#fff'); shake = Math.min(16, shake + 4 + Math.min(closing, 500) * .03); crunch(.25 + closing / 700); thud(.3 + closing / 900); }
function killFx(c) { for (let i = 0; i < 40; i++) smoke(c.x + rand(-10, 10), c.y + rand(-10, 10), false, true); spark(c.x, c.y, 40, 380, '#ff9f1c'); shake = 22; thud(.7, 80); crunch(.7); ring(c.x, c.y, 70, '#ffb454', .45, 7); flashA = Math.max(flashA, .18); scorch(c.x, c.y, 48); }
function bossDownFx(c) { ring(c.x, c.y, 160, '#ffd23f', .7, 12); ring(c.x, c.y, 100, '#fff', .4, 6); flashA = .55; shake = 32; boomSnd(); for (let i = 0; i < 70; i++) smoke(c.x + rand(-40, 40), c.y + rand(-25, 25), Math.random() < .5, Math.random() < .6); scorch(c.x, c.y, 110); }
function killCar(c, atk) {
  c.dead = true; c.deadT = 0; c.throttle = 0; c.steer = 0; c.boost = false; c._key = '';
  killFx(c); nev('k', c.id);
  if (c.isPlayer) {
    if (!mpOn() && !teamOn()) { gameOverT = 1.8; slowT = .9; }
    c._hadBomb = !!c.bomb; if (c.bomb && teamHost()) bombLoose(c);
    addText(c.x, c.y - 40, mpOn() || teamOn() ? (c.pname || 'PLAYER').toUpperCase() + ' WRECKED!' : 'WRECKED!', '#ff6b75', true); SFX.wreck();
    if (teamOn()) {
      c.deaths = (c.deaths || 0) + 1; c.respawnT = VS_RESPAWN; c._deadAt = performance.now();
      if (atk && atk.isPlayer && atk !== c && atk.team !== c.team) {
        atk.kos = (atk.kos || 0) + 1;
        if (VS.kind === 'bomb') { atk.score = (atk.score || 0) + (c._hadBomb ? 150 : 50); if (c._hadBomb) { atk.stops = (atk.stops || 0) + 1; addText(atk.x, atk.y - 50, 'CARRIER STOPPED!', TEAM_COL[atk.team], true); } }
        else { atk.score = (atk.score || 0) + 100; VS.score[atk.team] += VS_KILL; addText(atk.x, atk.y - 50, TEAM_NAME[atk.team] + ' +' + VS_KILL, TEAM_COL[atk.team], true); }
      }
    }
  }
  else {
    dropScrap(c.x, c.y, c.boss ? 30 : 5);
    if (c.boss && c.partner && !c.partner.dead) {
      const o = c.partner; o.rage = true; o.maxSpeed *= 1.35; o.accel *= 1.45; o.turnRate *= 1.2; o.mass *= 1.2; o.ai.cool = 0;
      const pts = teamOn() ? 0 : 300 * Math.max(1, wave / 5); score += pts; SFX.cheer(1.2); SFX.gasp();
      ring(c.x, c.y, 120, '#ff5a4e', .5, 8); shake = 24; scorch(c.x, c.y, 60); addText(c.x, c.y - 60, teamOn() ? 'TWIN DOWN!' : 'TWIN DOWN!  +' + pts, '#ffd23f', true);
      banner('RAGE!', 'the other twin is out for revenge', 1800);
    } else if (c.boss && teamOn()) {
      SFX.cheer(1.8); SFX.horn(); bossDownFx(c); nev('bd', c.id); VS.bossState = 2;
      const tm = atk && atk.isPlayer ? atk.team : c.lastTeam;
      if (tm === 0 || tm === 1) { VS.score[tm] += VS_BOSS_PTS; if (atk && atk.isPlayer) atk.score = (atk.score || 0) + 250; addText(c.x, c.y - 60, 'BOSS DOWN!  ' + TEAM_NAME[tm] + ' +' + VS_BOSS_PTS, TEAM_COL[tm], true); banner('BOSS DOWN!', TEAM_NAME[tm] + ' TEAM +' + VS_BOSS_PTS + ' points', 2200); }
      else banner('BOSS DOWN!', 'nobody gets the points', 1800);
    } else if (c.boss) { bossKills++; SFX.cheer(1.8); SFX.horn(); const pts = 500 * Math.max(1, wave / 5); score += pts; bossDownFx(c); nev('bd', c.id); addText(c.x, c.y - 60, 'BOSS DOWN!  +' + pts, '#ffd23f', true); banner('BOSS DOWN!', '+' + pts + ' points  /  +30 scrap', 2000); }
    else if (atk && atk.isPlayer) {
      const mult = comboMult(), pts = 100 * mult;
      score += pts; kills++; lastKOT = performance.now() / 1000; atk.nitro = Math.min(1, atk.nitro + .35 * (atk.nitroEff || 1) * nitroK()); hitStop = Math.max(hitStop, .1);
      addText(c.x, c.y - 44, 'KO  +' + pts, '#7dffb0', true); SFX.cheer(mult >= 3 ? 1.1 : .7);
    } else addText(c.x, c.y - 44, 'WRECKED', '#cfd6e2');
    if (state === 'play' && waveMode === 'fight' && cars.every(o => o.isPlayer || o.dead) && !(player && player.dead)) { slowT = 1.1; flashA = .3; }
  }
  if (c.type === 'bomber') booms.push({ x: c.x, y: c.y, t: .22, by: atk && atk.isPlayer ? atk : null });
  updateHud();
}
function boomFx(x, y, R) {
  ring(x, y, R * 1.1, '#ffd23f', .55, 10); ring(x, y, R * .7, '#fff', .3, 5);
  flashA = Math.max(flashA, .45); shake = 28; boomSnd(); scorch(x, y, 85);
  for (let i = 0; i < 60; i++) { const a = Math.random() * 6.283, s = rand(20, 160); parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: rand(.5, 1.1), max: 1.1, size: rand(6, 12), sp: Math.random() < .5 ? 'fire' : 'fire2', type: 'fire', k: 2 }); }
  for (let i = 0; i < 18; i++) smoke(x + rand(-30, 30), y + rand(-30, 30), true, false);
  spark(x, y, 50, 520, '#ffd166');
}
function explode(b) {
  const R = b.barrel ? 108 : 125;
  boomFx(b.x, b.y, R); nev('x', b.x | 0, b.y | 0, R);
  for (const o of cars) {
    if (o.dead) continue;
    const dx = o.x - b.x, dy = o.y - b.y, d = Math.hypot(dx, dy); if (d > R) continue;
    const k = 1 - d / R, nx = dx / (d || 1), ny = dy / (d || 1);
    o.vx += nx * 460 * k / o.mass; o.vy += ny * 460 * k / o.mass; o.spin = clamp(o.spin + rand(-5, 5) * k, -8, 8);
    if (d < R * .8) { BLAST = true; try { hitCar(o, [o.x - nx * 20, o.y - ny * 20], b.by, 320, nx, ny, true); } finally { BLAST = false; } }
  }
  for (const ob of barrels) if (ob.alive && Math.hypot(ob.x - b.x, ob.y - b.y) < R * .95) triggerBarrel(ob, b.by);
}

function collide(a, b) {
  if (FDM && arena === FDM && Math.abs(fdH(a) - fdH(b)) > .3) return; // one on the bridge, one underneath
  const lim = ((a.cL || L) + (b.cL || L)) / 2 + 4; if (Math.abs(a.x - b.x) > lim || Math.abs(a.y - b.y) > lim) return;
  const s = sat(a, b); if (!s) return;
  const [nx, ny] = s.n;
  const pts = [];
  for (const p of s.ca) if (inside(b, p[0], p[1])) pts.push(p);
  for (const p of s.cb) if (inside(a, p[0], p[1])) pts.push(p);
  let cp = [(a.x + b.x) / 2, (a.y + b.y) / 2];
  if (pts.length) cp = [pts.reduce((q, p) => q + p[0], 0) / pts.length, pts.reduce((q, p) => q + p[1], 0) / pts.length];
  const ia = 1 / a.mass, ib = 1 / b.mass;
  a.x -= nx * s.depth * ia / (ia + ib); a.y -= ny * s.depth * ia / (ia + ib); b.x += nx * s.depth * ib / (ia + ib); b.y += ny * s.depth * ib / (ia + ib);
  const van = a.vx * nx + a.vy * ny, vbn = b.vx * nx + b.vy * ny, closing = van - vbn;
  if (closing <= 0) return;
  const atkA = Math.max(0, van), atkB = Math.max(0, -vbn);
  const j = (1 + .55) * closing / (ia + ib);
  a.vx -= nx * j * ia; a.vy -= ny * j * ia; b.vx += nx * j * ib; b.vy += ny * j * ib;
  const rax = cp[0] - a.x, ray = cp[1] - a.y, rbx = cp[0] - b.x, rby = cp[1] - b.y;
  a.spin = clamp(a.spin - (rax * ny - ray * nx) * j * ia * .0035, -6, 6);
  b.spin = clamp(b.spin + (rbx * ny - rby * nx) * j * ib * .0035, -6, 6);
  if (hideOn()) { if (closing > 40) { spark(cp[0], cp[1], 3, 90, '#bbb'); thud(.12, 140); } return; } // Hide & Run: no damage
  if (drOn() && (a.traffic || b.traffic) && closing > 45) drBump(a, b, closing, atkA, atkB);
  if (closing > 110) {
    if (atkB * (1 + .1 * (b.ram || 0)) > 90 * (1 + a.str / 100)) hitCar(a, cp, b, closing, -nx, -ny);
    if (atkA * (1 + .1 * (a.ram || 0)) > 90 * (1 + b.str / 100)) hitCar(b, cp, a, closing, nx, ny);
  } else if (closing > 40) { spark(cp[0], cp[1], 3, 90, '#bbb'); thud(.12, 140); }
}

function wallCollide(c) {
  const cs = corners(c);
  let minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9;
  for (const p of cs) { minX = Math.min(minX, p[0]); maxX = Math.max(maxX, p[0]); minY = Math.min(minY, p[1]); maxY = Math.max(maxY, p[1]); }
  let hit = 0;
  if (minX < M) { c.x += M - minX; if (c.vx < 0) { hit = Math.max(hit, -c.vx); c.vx = -c.vx * .4; } }
  if (maxX > W - M) { c.x -= maxX - (W - M); if (c.vx > 0) { hit = Math.max(hit, c.vx); c.vx = -c.vx * .4; } }
  if (minY < M) { c.y += M - minY; if (c.vy < 0) { hit = Math.max(hit, -c.vy); c.vy = -c.vy * .4; } }
  if (maxY > H - M) { c.y -= maxY - (H - M); if (c.vy > 0) { hit = Math.max(hit, c.vy); c.vy = -c.vy * .4; } }
  if (hit > 60) {
    c.spin = clamp(c.spin + rand(-1, 1) * hit * .004, -6, 6);
    if (hit > 120) { spark(c.x, c.y, 5, 140, '#ddd'); thud(clamp(hit / 900, .05, .3), 90); shake = Math.min(12, shake + hit * .01); }
  }
}

