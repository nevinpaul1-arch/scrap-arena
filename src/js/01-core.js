(() => {
'use strict';
const AR = /*__ARENAS__*/null, SPR = /*__SPRITES__*/null, ASSET = /*__ASSETS__*/null, FDMAP = /*__FDMAP__*/null, FDASSETS = /*__FDASSETS__*/null, THREE_URL = /*__THREE_URL__*/null;   // filled in by tools/build.py
let W = AR.PW, H = AR.PH; const M = 0, L = 52, WD = 26, TK = Math.cos(AR.TILT * Math.PI / 180);
let CB = { x0: AR.BX0, y0: AR.BY0, x1: AR.BX1, y1: AR.BY1 }; // what the background image covers (camera limits)
const $ = id => document.getElementById(id);
const cv = $('c'); let ctx = cv.getContext('2d');
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const wrap = a => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };
const rand = (a, b) => a + Math.random() * (b - a);
function rng(seed) { let s = (seed >>> 0) || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
const mkCanvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

/* ---------- layout + camera (world units; the view is tilted, so screen y = world y * TK) ---------- */
let dpr = 1, ppu = 1, camX = W / 2, camY = H / 2, shX = 0, shY = 0;
const VIEW_W = 700, VIEW_H = 420; let VIEW_K = 1;
function resize() {
  dpr = Math.min(2, window.devicePixelRatio || 1);
  cv.width = Math.floor(innerWidth * dpr); cv.height = Math.floor(innerHeight * dpr);
  ppu = Math.min(innerWidth / VIEW_W, innerHeight / VIEW_H) * VIEW_K;
}
addEventListener('resize', resize); resize();
const w2s = (x, y) => [innerWidth / 2 + (x - camX) * ppu + shX, innerHeight / 2 + (y - camY) * ppu * TK + shY];
function worldTf() { ctx.setTransform(dpr * ppu, 0, 0, dpr * ppu * TK, dpr * (innerWidth / 2 - camX * ppu + shX), dpr * (innerHeight / 2 - camY * ppu * TK + shY)); }
function updateCamera(dt) {
  let tx, ty;
  const fc = specTarget() || player;
  if (drOn() && DR.phase === 'preview' && DR.cam) { tx = DR.cam[0]; ty = DR.cam[1]; }
  else if (DEV_BUILD && window.__camLock) { tx = window.__camLock[0]; ty = window.__camLock[1]; }
  else if (fc && (state === 'play' || state === 'over')) { tx = fc.x + fc.vx * .28; ty = fc.y + fc.vy * .28; }
  else { const t = performance.now() / 1000; tx = W / 2 + Math.sin(t * .12) * 300; ty = H / 2 + Math.sin(t * .09) * 140; }
  const hw = innerWidth / (2 * ppu), hh = innerHeight / (2 * ppu * TK);
  const x0 = CB.x0 + hw, x1 = CB.x1 - hw, y0 = CB.y0 + hh, y1 = CB.y1 - hh;
  if (!(drOn() && DR.phase === 'preview' && DR.cam)) { tx = x0 > x1 ? (CB.x0 + CB.x1) / 2 : clamp(tx, x0, x1); ty = y0 > y1 ? (CB.y0 + CB.y1) / 2 : clamp(ty, y0, y1); }
  const k = 1 - Math.exp(-(state === 'play' ? 5 : 1.2) * dt); camX += (tx - camX) * k; camY += (ty - camY) * k;
}
function specTarget() { // who the camera watches while you're wrecked: a team-mate first
  if (!player || !player.dead || !(mpOn() || (bombOn() && performance.now() - (player._deadAt || 0) > 1400))) return null;
  return (teamOn() && cars.find(c => c.isPlayer && !c.dead && !c.gone && c.team === player.team)) || cars.find(c => c.isPlayer && !c.dead && !c.gone) || null;
}
function snapCamera() { if (player) { camX = player.x; camY = player.y; } updateCamera(1); }

/* ---------- soft sprites for smoke / fire / glows ---------- */
function puffSprite(r, g, b) {
  const c = mkCanvas(64, 64), x = c.getContext('2d'), gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, `rgba(${r},${g},${b},1)`); gr.addColorStop(.45, `rgba(${r},${g},${b},.55)`); gr.addColorStop(1, `rgba(${r},${g},${b},0)`);
  x.fillStyle = gr; x.fillRect(0, 0, 64, 64); return c;
}
const PUFF = { smoke: puffSprite(140, 140, 140), dark: puffSprite(28, 28, 30), fire: puffSprite(255, 130, 25), fire2: puffSprite(255, 215, 90),
  blue: puffSprite(110, 190, 255), red: puffSprite(255, 40, 40), white: puffSprite(255, 250, 235), warm: puffSprite(255, 225, 160), dust: puffSprite(150, 120, 85) };

/* ---------- arenas (pre-rendered 3D backgrounds; collision circles come from the same data) ---------- */
let marks = mkCanvas(W * 2, H * 2), mctx = marks.getContext('2d'); mctx.scale(2, 2);
// skid marks fade away: each 3 s of marks goes on its own layer, which fades out between 11 and 15 s old
const SKID = { slices: [], cur: null, SPAN: 3000, LIFE: 15000, FADE: 4000 };
function skidCtx() {
  const now = performance.now();
  if (!SKID.cur || now - SKID.cur.t0 > SKID.SPAN) {
    let s2 = SKID.slices.find(x => now - x.t0 > SKID.LIFE);
    if (!s2) { const sk = W > 3000 ? .5 : 1, cv = mkCanvas(Math.round(W * sk), Math.round(H * sk)); s2 = { cv, g: cv.getContext('2d') }; s2.g.scale(sk, sk); SKID.slices.push(s2); }
    s2.g.clearRect(0, 0, W, H); s2.t0 = now; s2.used = false; SKID.cur = s2;
  }
  SKID.cur.used = true; return SKID.cur.g;
}
function drawSkids() {
  const now = performance.now();
  for (const s2 of SKID.slices) { if (!s2.used) continue; const age = now - s2.t0, al = clamp((SKID.LIFE - age) / SKID.FADE, 0, 1); if (al <= 0) continue; ctx.globalAlpha = al; ctx.drawImage(s2.cv, 0, 0, W, H); }
  ctx.globalAlpha = 1;
}
function clearSkids() { for (const s2 of SKID.slices) { s2.g.clearRect(0, 0, W, H); s2.used = false; s2.t0 = -1e9; } SKID.cur = null; }
const BG_IMG = {}, SHADOW_OFF = { town: [6.5, 2.4], junk: [6.5, 2.4], docks: [14.6, 2.6], depot: [6.5, 2.4] };
const ARENAS = AR.arenas, DEPOT = AR.depot, ARENA_ALL = ARENAS.concat(DEPOT ? [DEPOT] : []), DEPOT_IDX = ARENAS.length; // The Depot is Bomb Run only
const FDM = FDMAP; // Foundry District (Hide & Run): its engine lives further down
function setWorld(a) { // the playfield size can differ per arena (The Depot is bigger)
  const w = a.pw || AR.PW, h = a.ph || AR.PH;
  CB = a.bx0 != null ? { x0: a.bx0, y0: a.by0, x1: a.bx1, y1: a.by1 } : { x0: AR.BX0, y0: AR.BY0, x1: AR.BX1, y1: AR.BY1 };
  if (w === W && h === H) return;
  W = w; H = h; const sc = W > 3000 ? .6 : W > 1500 ? 1.5 : 2;
  marks = mkCanvas(Math.round(W * sc), Math.round(H * sc)); mctx = marks.getContext('2d'); mctx.scale(sc, sc);
  SKID.slices.length = 0; SKID.cur = null;
}
function depotLayout(barrelList) { // The Depot: hand-built walls (drawn into its background), fixed barrels
  const c = [], M2 = (ASSET.objm.junk || {});
  for (const w of DEPOT.walls) {
    if (w.k === 'cont') for (let o = -28; o <= 28; o += 14) c.push(w.a ? [w.x, w.y + o, 15] : [w.x + o, w.y, 15]);
    else if (w.k === 'jer') for (const o of [-7, 7]) c.push(w.a ? [w.x, w.y + o, 8] : [w.x + o, w.y, 8]);
    else { const m = M2[w.k] || (ASSET.objm.town || {})[w.k]; if (m) for (const [dx, dy, r] of m.c) c.push([w.x + dx, w.y + dy, r]); }
  }
  return { fixed: [{ k: '_walls', x: 0, y: 0, c: c.map(([x, y, r]) => [x, y, r]) }], groups: [], barrels: (barrelList || DEPOT.barrels).map(b => b.slice()), oil: [], puddles: [] };
}
let arenaIdx = -1, arena = ARENAS[0], OBST_C = [];
/* ---------- randomized arena layouts: obstacle groups, barrels, oil and puddles move every arena visit (seeded in the daily) ---------- */
const FIXED_OBST = k => k === 'pole';
let LAY = { groups: [], barrels: [], oil: [], puddles: [] };
function genLayout(id, R2) {
  const hz = HAZ[id] || {}, M = ASSET.objm && ASSET.objm[id] ? ASSET.objm[id] : {}, pool = Object.keys(M);
  const fixed = ARENAS.find(a => a.id === id).obst.filter(o => FIXED_OBST(o.k));
  const taken = fixed.map(o => ({ x: o.x, y: o.y, r: 60 }));
  taken.push({ x: W / 2, y: H / 2 + 150, r: 150 });
  if (hz.crusher) taken.push({ x: hz.crusher.x, y: hz.crusher.y, r: 130 });
  const place = (r, margin) => { for (let t = 0; t < 400; t++) { const x = margin + R2() * (W - 2 * margin), y = margin + R2() * (H - 2 * margin); if (taken.every(o => Math.hypot(o.x - x, o.y - y) > o.r + r)) { taken.push({ x, y, r }); return [x, y]; } } return null; };
  const shuffled = pool.slice().sort(() => R2() - .5), groups = [];
  for (const k of shuffled.slice(0, 4)) { const p = place(70, 110); if (p) groups.push({ k, x: p[0], y: p[1], c: M[k].c }); }
  const oil = []; for (const [, , r] of (hz.oil || [])) { const p = place(r * 1.4, 90); if (p) oil.push([p[0], p[1], r]); }
  const barrels = []; for (let i = 0; i < (hz.barrels || []).length; i++) { const p = place(28, 70); if (p) barrels.push(p); }
  const puddles = []; for (let i = 0; i < ({ town: 2, junk: 3, docks: 2 }[id] || 2); i++) { const rx = 34 + R2() * 18, p = place(rx * 1.2, 100); if (p) puddles.push({ x: p[0], y: p[1], rx, ry: rx * (.42 + R2() * .12), rot: (R2() - .5) * .5, dx: 0, dy: 0, vx: 0, vy: 0, rip: [], seed: (R2() * 1e6) | 0 }); }
  return { groups, fixed, barrels, oil, puddles };
}
function setArena(i) {
  if (typeof drHazStop === 'function') drHazStop();
  arenaIdx = i; arena = ARENA_ALL[i] || ARENAS[0]; OBST_C = []; setWorld(arena); SPIKES = []; GOO = []; SMOKES = [];
  const R2 = gameMode === 'daily' && daily && !devRun ? rng(daily.seed + i * 101 + 7) : Math.random;
  LAY = arena === DEPOT ? depotLayout() : arena === FDM ? fdLayout() : genLayout(arena.id, R2); wetMarks = [];
  if (NET.role === 'host' && NET.started) setTimeout(() => nev(...netLayoutMsg()), 0);
  for (const o of LAY.fixed.concat(LAY.groups)) for (const [dx, dy, r] of o.c) OBST_C.push({ x: o.x + dx, y: o.y + dy, r });
  mctx.clearRect(0, 0, W, H); clearSkids();
  if (typeof resetHazards === 'function') resetHazards();
}

