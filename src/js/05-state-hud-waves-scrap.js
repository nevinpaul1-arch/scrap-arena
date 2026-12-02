/* ---------- obstacles ---------- */
function obstacleCollide(c) {
  if (FDM && arena === FDM) fdCollide(c);
  for (const o of OBST_C) {
    const [lx, ly] = toLocal(c, o.x, o.y);
    const cx = clamp(lx, -(c.cL || L) / 2, (c.cL || L) / 2), cy = clamp(ly, -(c.cW || WD) / 2, (c.cW || WD) / 2);
    let dx = lx - cx, dy = ly - cy, d = Math.hypot(dx, dy);
    if (d >= o.r) continue;
    let nl, ml;
    if (d < 1e-6) { nl = lx || 1; ml = ly; const m = Math.hypot(nl, ml) || 1; nl /= m; ml /= m; d = 0; }
    else { nl = dx / d; ml = dy / d; }
    const fx = Math.cos(c.a), fy = Math.sin(c.a);
    const nx = nl * fx - ml * fy, ny = nl * fy + ml * fx; // world normal, car -> obstacle
    const pen = o.r - d;
    c.x -= nx * pen; c.y -= ny * pen;
    const vn = c.vx * nx + c.vy * ny;
    if (vn > 0) {
      c.vx -= 1.3 * vn * nx; c.vy -= 1.3 * vn * ny;
      const px = o.x - nx * o.r - c.x, py = o.y - ny * o.r - c.y;
      c.spin = clamp(c.spin - (px * ny - py * nx) * vn * .0025, -6, 6);
      if (vn > 120) { spark(o.x - nx * o.r, o.y - ny * o.r, 6, 170, '#ddd'); thud(clamp(vn / 800, .06, .35), 95); shake = Math.min(12, shake + vn * .012); }
      if (o.barrel && vn > 90) triggerBarrel(o.barrel, c.isPlayer ? c : null);
    }
  }
}
/* ---------- game state ---------- */
let state = 'menu', paused = false;
let cars = [], player = null, debris = [], parts = [], texts = [], rings = [], pickups = [], booms = [];
let wave = 0, score = 0, best = 0, introT = 0, waveMode = 'fight', clearT = 0, shake = 0, gameOverT = 0;
let hitStop = 0, slowT = 0, flashA = 0, hurtA = 0, pickT = 0, seenTypes = new Set();
/* ---- haptics: Android buzzes with navigator.vibrate; iPhone (Safari 18+) only has a short system tap, played through a hidden switch ---- */
const HAP = { on: lsGet('scrapArenaHaptics', 1) !== 0, last: 0, ps: 0, ph: 0, dead: false, lbl: null,
  ios: !navigator.vibrate && (/iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) };
const HAP_P = { bump: [35], hit: [70, 40, 110], big: [130, 40, 100, 40, 70, 40, 45], wreck: [220, 60, 160, 60, 110], beat: [26, 110, 16], alert: [45, 60, 45, 60, 45], cc: [20, 40, 20] };
function hapTap() {
  if (!HAP.lbl) { const l = document.createElement('label'), i = document.createElement('input'); i.type = 'checkbox'; i.setAttribute('switch', ''); i.tabIndex = -1;
    l.style.cssText = 'position:fixed;left:-200px;top:0;width:1px;height:1px;opacity:0;overflow:hidden;pointer-events:none'; l.setAttribute('aria-hidden', 'true'); l.appendChild(i); document.body.appendChild(l); HAP.lbl = l; }
  HAP.lbl.click();
}
function hap(kind) {
  if (!HAP.on || document.hidden) return;
  const now = performance.now(), pat = HAP_P[kind] || HAP_P.bump, big = kind === 'big' || kind === 'wreck';
  if (now - HAP.last < (big ? 60 : 140)) return; HAP.last = now;
  try {
    if (navigator.vibrate) { navigator.vibrate(pat); return; }
    if (!HAP.ios) return;
    let t = 0; for (let i = 0; i < pat.length && i < 6; i += 2) { if (t === 0) hapTap(); else setTimeout(hapTap, t); t += pat[i] + (pat[i + 1] || 0); }
  } catch (e) {}
}
function hapTick() { // impacts: read the screen shake and the hurt flash the game already sets
  if (state !== 'play' || !player) { HAP.ps = shake; HAP.ph = hurtA; HAP.dead = false; return; }
  const ds = shake - HAP.ps, dh = hurtA - HAP.ph;
  if (player.dead && !HAP.dead) hap('wreck');
  else if (dh > .3) hap(ds > 12 ? 'big' : 'hit');
  else if (ds > 14) hap('big'); else if (ds > 5) hap('bump');
  HAP.ps = shake; HAP.ph = hurtA; HAP.dead = !!player.dead;
}
const combo = { n: 0, t: 0 };
let maxWave = 1, scores = [], pname = 'Player', bossKills = 0;
try { best = parseInt(localStorage.getItem('scrapArenaBest') || '0', 10) || 0; } catch (e) {}
try { maxWave = parseInt(localStorage.getItem('scrapArenaMaxWave') || '1', 10) || 1; } catch (e) {}
try { scores = (JSON.parse(localStorage.getItem('scrapArenaScores') || '[]') || []).filter(r => r && typeof r.score === 'number'); } catch (e) { scores = []; }
function cleanName(v) { // undo the extra quotes Bomb Run / Hide & Run / Delivery used to add when saving the name
  v = String(v == null ? '' : v); for (let i = 0; i < 8 && /^".*"$/.test(v); i++) { try { const u = JSON.parse(v); if (typeof u !== 'string') break; v = u; } catch (e) { v = v.slice(1, -1); } }
  return v.replace(/\\"/g, '"').replace(/^"+|"+$/g, '').trim().slice(0, 14);
}
function saveName(n) { try { localStorage.setItem('scrapArenaName', n); } catch (e) {} }
try { pname = cleanName(localStorage.getItem('scrapArenaName')) || 'Player'; if (pname !== localStorage.getItem('scrapArenaName') && localStorage.getItem('scrapArenaName') != null) saveName(pname); } catch (e) {}
{ const bestBy = {}; for (const r of scores) { const k = String(r.name || 'Player').toLowerCase(); if (!bestBy[k] || r.score > bestBy[k].score) bestBy[k] = r; } scores = Object.values(bestBy).sort((x, y) => y.score - x.score).slice(0, 10); }
if (scores.length) best = Math.max(best, scores[0].score);

const keys = {}, touch = { left: false, right: false, gas: false, brake: false, hand: false, nos: false };
const joy = { active: false, id: null, cx: 0, cy: 0, dx: 0, dy: 0, mag: 0, rev: false };

function banner(text, sub, ms) {
  nev('b', text, sub, ms);
  const b = $('banner'); b.innerHTML = text + (sub ? '<small>' + sub + '</small>' : ''); b.classList.add('show');
  clearTimeout(banner.t); banner.t = setTimeout(() => b.classList.remove('show'), ms || 1400);
}
function addText(x, y, text, color, big) { nev('t', x | 0, y | 0, text, color || '#fff', big ? 1 : 0); texts.push({ x, y, text, color: color || '#fff', t: 0, big: !!big }); }
function spark(x, y, n, sp, color) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * 6.283, s = rand(.3, 1) * sp;
    parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: rand(.2, .5), max: .5, size: rand(1.2, 2.6), color: color || '#ffd166', type: 'spark', k: 3 });
  }
}
function smoke(x, y, dark, fire) {
  parts.push({ x, y, vx: rand(-14, 14), vy: rand(-30, -8), life: rand(.7, 1.3), max: 1.3, size: rand(4, 8),
    sp: fire ? (Math.random() < .5 ? 'fire' : 'fire2') : (dark ? 'dark' : 'smoke'), type: fire ? 'fire' : 'smoke', k: 1 });
}
function shards(x, y, n) {
  for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, s = rand(40, 160); parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: rand(.6, 1.2), max: 1.2, size: rand(.8, 1.8), color: Math.random() < .5 ? '#cfe6f5' : '#8fb4d0', type: 'shard', k: 4, rot: Math.random() * 3 }); }
}
function ring(x, y, r1, color, dur, w) { rings.push({ x, y, r1, color, t: 0, max: dur || .45, w: w || 6 }); }
function scorch(x, y, r) {
  const gr = mctx.createRadialGradient(x, y, 0, x, y, r);
  gr.addColorStop(0, 'rgba(0,0,0,.6)'); gr.addColorStop(.55, 'rgba(12,8,4,.3)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
  mctx.fillStyle = gr; mctx.beginPath(); mctx.arc(x, y, r, 0, 6.283); mctx.fill();
}

/* ---------- HUD ---------- */
let hudNos = -1, hudCombo = '', hudFull = null;
function updateHud() {
  $('hw').textContent = wave; $('hs').textContent = teamOn() && player ? (player.score || 0) : score; $('hb').textContent = Math.max(best, score);
  if (!player || !ATLAS[player.styleId]) return;
  if (player.carName) $('hc').textContent = player.carName;
  $('armorTag').classList.toggle('on', !!player.armor);
  const cn = $('hudCar'), g = cn.getContext('2d');
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cn.width, cn.height);
  const img = getCarImage(player), s = cn.width / img.width * 1.08, dw = img.width * s, dh = img.height * s, ox = (cn.width - dw) / 2, oy = (cn.height - dh) / 2;
  g.drawImage(img, ox, oy, dw, dh);
  g.setLineDash([5, 4]); g.lineWidth = 2.5; g.strokeStyle = '#ff4d5a';
  const k = dw / SD(player.styleId).fw;
  for (const p of PARTS) if (!player.parts[p]) { const b = SPR.cars[player.styleId].boxes[p]; if (b) g.strokeRect(ox + b[0] * k, oy + b[1] * k, (b[2] - b[0]) * k, (b[3] - b[1]) * k); }
  g.setLineDash([]);
  if (player.armor) { g.strokeStyle = '#4cc9f0'; g.lineWidth = 3; g.beginPath(); g.ellipse(cn.width / 2, cn.height / 2, dw * .45, dh * .42, 0, 0, 6.283); g.stroke(); }
}
function frameHud() {
  if (!player) return;
  if (isGuest() && player.lost !== NET.myLost) { if (NET.myLost != null && player.lost > NET.myLost) hurtA = .55; NET.myLost = player.lost; updateHud(); }
  const n = Math.round(player.nitro * 100);
  if (n !== hudNos) { hudNos = n; $('nos').firstElementChild.style.width = n + '%'; }
  const full = player.nitro >= .999; if (full !== hudFull) { hudFull = full; $('nos').classList.toggle('full', full); }
  const show = combo.n >= 2 && combo.t > 0 && state === 'play';
  const txt = show ? 'COMBO x' + comboMult() : '';
  const el = $('combo');
  if (txt !== hudCombo) { hudCombo = txt; if (txt) el.innerHTML = txt + '<i></i>'; el.classList.toggle('on', !!txt); }
  if (show && el.firstElementChild) el.firstElementChild.style.transform = 'scaleX(' + clamp(combo.t / 2.2, 0, 1).toFixed(3) + ')';
}
const comboMult = () => teamOn() ? 1 : Math.min(4, 1 + Math.floor(combo.n / 2));

/* ---------- waves ---------- */
function rosterFor(w, n) {
  if (isBossWave(w)) { const k = bossKind(w); if (k === 'twin') return ['twin', 'twin', 'flanker', 'grunt']; return [k === 'crane' ? 'crane' : 'boss'].concat(w >= 10 ? ['rammer', 'bomber', 'flanker', 'grunt'] : ['grunt', 'grunt']); }
  const out = [], intro = TYPE_INTRO[w];
  if (intro) out.push(intro);
  const pool = [['grunt', Math.max(3, 12 - w)]];
  if (w >= 2) pool.push(['flanker', 2 + w * .6]);
  if (w >= 3) pool.push(['rammer', 1 + w * .6]);
  if (w >= 4) pool.push(['bomber', 1.5 + w * .3]);
  if (w >= 6) pool.push(['tank', (w - 4) * .8]);
  const cap = { tank: w >= 8 ? 3 : 2, bomber: 2 };
  while (out.length < n) {
    const tot = pool.reduce((s, p) => s + p[1], 0); let r = srand() * tot, pick = 'grunt';
    for (const [t, wt] of pool) { if ((r -= wt) <= 0) { pick = t; break; } }
    if (cap[pick] && out.filter(t => t === pick).length >= cap[pick]) pick = 'grunt';
    out.push(pick);
  }
  if (mod('heavy')) return out.map((t, i) => i % 3 === 2 ? 'tank' : 'rammer');
  return out;
}
function spawnEnemy(i, type) {
  let x, y, tries = 0;
  do { x = srange(M + 70, W - M - 70); y = srange(M + 70, H - M - 70); tries++; }
  while (tries < 80 && (Math.hypot(x - player.x, y - player.y) < 360 || cars.some(c => Math.hypot(c.x - x, c.y - y) < 130) || OBST_C.some(o => Math.hypot(o.x - x, o.y - y) < o.r + 60)));
  const T = TYPES[type];
  const pool = ENEMY_COLS.filter(k => k[0] !== player.col[0]);
  const c = makeCar(x, y, Math.atan2(H / 2 - y, W / 2 - x), T.col || pool[i % pool.length], false, wave);
  c.type = type; c.mass = T.mass; c.str = T.str; c.maxSpeed *= T.spd; c.accel *= T.spd; c.turnRate *= T.turn;
  c.styleId = T.styles ? T.styles[(srand() * T.styles.length) | 0] : CARS[(srand() * CARS.length) | 0].id;
  c.nitro = 0;
  if (T.boss) {
    const hp = 2 + Math.floor(wave / 10); c.boss = true; c.bossKind = type === 'boss' ? 'dozer' : type; c.maxLost = 4; c.ai.smart = true; c.a = Math.PI / 2; c.y = 110;
    if (type === 'twin') {
      const k = cars.filter(o => o.type === 'twin').length, th = 2; c.twinIdx = k; c.col = TWIN_COLS[k % 2]; c.x = k ? W - 170 : 170;
      c.php = { hood: th, trunk: th, doorL: th, doorR: th }; c.phpMax = th * 4;
      const o = cars.find(q => q.type === 'twin'); if (o) { o.partner = c; c.partner = o; }
    } else {
      c.cL = type === 'crane' ? 96 : 92; c.cW = type === 'crane' ? 40 : 46; c.x = W / 2;
      c.php = { hood: hp, trunk: hp, doorL: hp, doorR: hp }; c.phpMax = hp * 4;
      if (type === 'crane') c.arm = { ang: Math.PI / 2, w: (srand() < .5 ? -1 : 1) * 1.15, len: 150, r: 19, cd: new Map() };
      else c.slamT = 6;
    }
  }
  if (devRun && DEV.foemods && !c.boss) { const am = CMODS.filter(m => m.type === 'active'); c.mod = am[(Math.random() * am.length) | 0].id; }
  cars.push(c); return c;
}
function resetPlayerPos() {
  if (mpOn() || teamOn()) { const hs = cars.filter(c => c.isPlayer); hs.forEach((h, i) => { const sp = teamOn() ? vsSpawnPos(h) : netSpawn(i, hs.length); h.x = sp[0]; h.y = sp[1]; h.a = sp[2]; h.vx = h.vy = h.spin = 0; h.wp = null; h.grip = 14; }); snapCamera(); return; }
  player.x = W / 2; player.y = H / 2 + 150; player.a = -Math.PI / 2; player.vx = player.vy = player.spin = 0; player.wp = null; player.grip = 14; snapCamera();
}
function startWave() {
  wave++; waveMode = 'fight'; introT = 1.7; pickups = []; booms = []; pickT = rand(4, 6);
  if (gameMode === 'daily') srand = rng(daily.seed + wave * 7919);
  if (devRun && DEV.god && player) player.inv = 1e9;
  emotes = [];
  if (wave === 1 && isTouch && !shakeHintShown && player) { shakeHintShown = true; lsSet('scrapArenaShakeHint', true); setTimeout(() => player && addText(player.x, player.y - 50, 'Shake your phone to react!', '#ffd166'), 2200); }
  if (gameMode === 'waves' && !devRun && wave > maxWave) { maxWave = wave; try { localStorage.setItem('scrapArenaMaxWave', String(maxWave)); } catch (e) {} }
  cars = cars.filter(c => c.isPlayer);
  const ai = gameMode === 'daily' && !devRun ? daily.arena : Math.floor((wave - 1) / 2) % ARENAS.length;
  let sub = '';
  if (teamOn()) { if (wave === 1) { setArena(NET.vsArena); debris = []; resetPlayerPos(); } }
  else if (ai !== arenaIdx) { setArena(ai); debris = []; resetPlayerPos(); }
  if (ai !== arenaIdx || wave % 2 === 1) sub = ARENAS[ai].name + '  /  ';
  if (gameMode === 'daily') sub = 'DAILY ' + wave + '/' + DAILY_WAVES + '  /  ' + (wave === 1 ? daily.mod.icon + ' ' + daily.mod.name.toUpperCase() + '  /  ' : '');
  const nh = mpOn() ? cars.filter(c => c.isPlayer).length : 1, n0 = Math.min(2 + wave + (nh - 1), 9 + Math.max(0, nh - 4)), roster = teamOn() ? [] : rosterFor(wave, n0), n = roster.length;
  resetHazards();
  roster.forEach((t, i) => spawnEnemy(i + wave, t));
  let fresh = null;
  for (const t of roster) if (t !== 'grunt' && !seenTypes.has(t)) { seenTypes.add(t); fresh = t; }
  if (fresh) introT = 2.4;
  const hz = (ai !== arenaIdxPrev) ? HAZ_TXT[arena.id] : '';
  arenaIdxPrev = ai;
  if (teamOn() && VS.kind === 'bomb') { introT = 2.6; banner('💣 BOMB RUN · ROUND 1', 'One life per round  /  plant the bomb or wreck their team  /  first to ' + BOMB_WIN, 3000); beep(440, .1); updateHud(); return; }
  if (teamOn()) { introT = 2.6; banner('TEAM DERBY', 'Most points in 3:00 wins  /  kill +' + VS_KILL + (VS.boss !== 'none' ? '  /  boss +' + VS_BOSS_PTS : '') + '  /  ' + arena.name, 2800); beep(440, .1); updateHud(); return; }
  if (isBossWave(wave)) { const bi = BOSS_INFO[bossKind(wave)]; introT = 2.8; banner('BOSS WAVE', bi.name + '<br>' + bi.hint + (hz ? '<br>' + hz : ''), 3200); }
  else banner(gameMode === 'daily' ? 'DAILY ' + wave : 'WAVE ' + wave, sub + n + ' cars' + (fresh ? '<br>NEW: ' + TYPES[fresh].name.toUpperCase() + ' - ' + TYPES[fresh].desc : '') + (hz ? '<br>' + hz : ''), fresh || hz ? 2800 : 1600);
  beep(440, .1); setTimeout(() => beep(660, .16), 150);
  updateHud();
}
// ---- checkpoints: beating a boss in a Waves run saves a point you can continue from ----
const CK_KEY = 'scrapArenaCheckpoint';
let resumeCk = null;
function getCheckpoint() { try { const c = JSON.parse(localStorage.getItem(CK_KEY) || 'null'); return c && c.v === 1 && c.wave > 0 ? c : null; } catch (e) { return null; } }
function saveCheckpoint() {
  if (gameMode !== 'waves' || devRun || mpOn() || !isBossWave(wave)) return false;
  lsSet(CK_KEY, { v: 1, wave, score, scrap, up: { armor: UP.armor, nitro: UP.nitro, ram: UP.ram }, kills, ms: Math.round(performance.now() - runT0), seen: [...seenTypes], car: selId, at: Date.now() });
  renderContinue(); return true;
}
function renderContinue() {
  const ck = getCheckpoint(), b = $('goCont'); if (!b) return;
  b.classList.toggle('hidden', !ck);
  if (ck) b.innerHTML = 'CONTINUE<small>From wave ' + (ck.wave + 1) + ' · score ' + ck.score + ' · checkpoint</small>';
}
function continueRun() {
  const ck = getCheckpoint(); if (!ck) return;
  resumeCk = ck; selId = CAR_BY_ID[ck.car] ? ck.car : selId;
  begin('waves', ck.wave + 1);
}
function newGame() {
  cars = []; debris = []; parts = []; texts = []; rings = []; pickups = []; booms = [];
  wave = 0; score = 0; shake = 0; gameOverT = 0; paused = false; hitStop = 0; slowT = 0; flashA = 0; hurtA = 0; combo.n = 0; combo.t = 0;
  seenTypes = new Set(); scrap = 0; scrapItems = []; UP.armor = UP.nitro = UP.ram = 0; arenaIdxPrev = -1;
  kills = 0; bossKills = 0; runT0 = performance.now(); srand = Math.random;
  if (gameMode === 'daily' && !devRun) { selId = daily.car; dailyPractice = !!dailyDone(); }
  if (devRun) { dailyPractice = true; if (DEV.scrap) scrap = 500; }
  mctx.clearRect(0, 0, W, H); clearSkids();
  const ck = resumeCk; resumeCk = null;
  if (ck && gameMode === 'waves' && !devRun) { // pick up from the checkpoint: same wave, score, scrap and upgrades
    wave = ck.wave; score = ck.score; scrap = ck.scrap || 0; Object.assign(UP, ck.up || {}); kills = ck.kills || 0;
    runT0 = performance.now() - (ck.ms || 0); seenTypes = new Set(ck.seen || []);
  }
  player = makeCar(W / 2, H / 2 + 150, -Math.PI / 2, PLAYER_COL, true, 1);
  applyCar(player, CAR_BY_ID[selId]); applyUpgrades(player); player.club = myClubId(); player.crank = myClubRank(); player.av = myAv(); player.mod = devRun ? DEV.cmod : (modsAllowed() ? GAR.equip : ''); SPIKES = [];
  cars.push(player);
  state = 'play'; $('overlay').classList.add('hidden');
  snapCamera();
  if (devRun) { wave = DEV.wave - 1; for (const [w, t] of Object.entries(TYPE_INTRO)) if (+w < DEV.wave) seenTypes.add(t); }
  startWave();
}


/* ---------- scrap economy ---------- */
let scrap = 0, scrapItems = [], hudScrap = -1;
const UP = { armor: 0, nitro: 0, ram: 0 };
const UPG = [
  { id: 'armor', name: 'Armor plating', desc: '+5% strength per level: harder to dent, shoves harder', max: 4, cost: l => 40 + l * 30 },
  { id: 'nitro', name: 'Bigger nitro tank', desc: 'Boost lasts 30% longer and refills faster per level', max: 3, cost: l => 35 + l * 25 },
  { id: 'ram', name: 'Reinforced ram', desc: 'Your hits count more and shove harder per level', max: 3, cost: l => 45 + l * 30 },
  { id: 'repair', name: 'Repair 1 part', desc: 'Fix one missing part right now', cost: () => 25 },
  { id: 'shield', name: 'Armor shield', desc: 'Start the next wave with a shield that blocks one hit', cost: () => 40 }
];
function carPerk(c, k) { // signature perks of the unlockable cars (driving parts also run on guests for prediction)
  c.perk = k || ''; c.boostK = k === 'burn' ? 1.5 : 1; c.driftK = k === 'drift' ? 2.5 : 1; c.perkEff = k === 'burn' ? 1.5 : 1;
  if (k === 'plate') { c.armor = 1; c.plateT = 0; }
}
function applyUpgrades(c) { c.str += UP.armor * 5; c.mass = 1 + c.str * 3 / 100; c.nitroEff = (1 + UP.nitro * .3) * (c.perkEff || 1); c.ram = UP.ram; }
function dropScrap(x, y, n) { if (mod('scrap')) n *= 2; for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, s = rand(40, 170); scrapItems.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, t: 0, life: 14, rot: Math.random() * 6 }); } if (scrapItems.length > 160) scrapItems.splice(0, scrapItems.length - 160); }
let scrapTick = 0;
function updateScrap(dt) {
  scrapTick -= dt;
  const vac = waveMode === 'clear' || waveMode === 'select';
  for (const it of scrapItems) {
    it.t += dt; it.rot += dt * .7;
    const f = Math.exp(-3.2 * dt); it.vx *= f; it.vy *= f;
    if (player && !player.dead) {
      const dx = player.x - it.x, dy = player.y - it.y, d = Math.hypot(dx, dy);
      if (vac || d < 95) { const pull = vac ? 1600 : 1100; it.vx += dx / (d || 1) * pull * dt; it.vy += dy / (d || 1) * pull * dt; }
      if (d < 24) { it.t = 99; scrap++; if (scrapTick <= 0) { beep(1250 + Math.random() * 200, .03, .05); scrapTick = .05; } }
    }
    it.x += it.vx * dt; it.y += it.vy * dt;
    it.x = clamp(it.x, 8, W - 8); it.y = clamp(it.y, 8, H - 8);
  }
  scrapItems = scrapItems.filter(it => it.t < it.life);
  if (scrap !== hudScrap) { hudScrap = scrap; const el = $('hsc'); if (el) el.textContent = scrap; }
}
function drawScrap() {
  const now = performance.now() / 1000;
  for (const it of scrapItems) {
    if (it.life - it.t < 3 && Math.floor(now * 8) % 2) continue;
    const y = it.y - 3 - Math.abs(Math.sin(now * 5 + it.rot)) * 3;
    ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.beginPath(); ctx.ellipse(it.x + 2, it.y + 2, 6, 4, 0, 0, 6.283); ctx.fill();
    ctx.save(); ctx.translate(it.x, y); ctx.rotate(it.rot);
    if (!it.sv) it.sv = 1 + (Math.random() * 3 | 0); const sim = elOk('scrap_' + it.sv);
    if (sim) { ctx.drawImage(sim, -8, -8, 16, 16); ctx.restore(); continue; }
    ctx.fillStyle = '#d7dbe2'; ctx.beginPath(); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; ctx[i ? 'lineTo' : 'moveTo'](Math.cos(a) * 6, Math.sin(a) * 6); } ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#8a919c'; ctx.beginPath(); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; ctx[i ? 'lineTo' : 'moveTo'](Math.cos(a) * 6, Math.sin(a) * 6 + 1.2); } ctx.closePath(); ctx.globalCompositeOperation = 'destination-over'; ctx.fill(); ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = '#4a505a'; ctx.beginPath(); ctx.arc(0, 0, 2.4, 0, 6.283); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.fillRect(-4, -4.5, 3, 1.2);
    ctx.restore();
  }
}
function renderGarage() {
  const g = $('garage');
  if (pendingFresh || !player) { g.classList.remove('on'); g.innerHTML = ''; return; }
  g.classList.add('on');
  if (mod('nogarage')) { g.innerHTML = '<h3>PIT STOP <span>SCRAP ' + scrap + '</span></h3><div class="msg" style="color:#8791a1;font-size:13px;padding:4px 0 2px">🚫 No pit stop today - pure skill.</div>'; return; }
  g.innerHTML = '<h3>PIT STOP <span>SCRAP ' + scrap + '</span></h3><div class="ups"></div>';
  const box = g.querySelector('.ups');
  for (const u of UPG) {
    const lvl = UP[u.id] || 0, maxed = u.max && lvl >= u.max, cost = u.cost(lvl) * (mod('scrap') ? 2 : 1);
    const blocked = (u.id === 'repair' && player.lost === 0) || (u.id === 'shield' && player.armor);
    const el = document.createElement('div'); el.className = 'up';
    el.innerHTML = '<div class="t"></div><div class="d"></div><div class="lv">' + (u.max ? Array.from({ length: u.max }, (_, i) => '<i class="' + (i < lvl ? 'on' : '') + '"></i>').join('') : '') + '</div><button></button>';
    el.querySelector('.t').textContent = u.name; el.querySelector('.d').textContent = u.desc;
    const b = el.querySelector('button');
    b.textContent = maxed ? 'MAXED' : blocked ? (u.id === 'repair' ? 'NOTHING TO FIX' : 'ALREADY ON') : 'BUY  ' + cost + ' SCRAP';
    b.disabled = maxed || blocked || scrap < cost;
    b.addEventListener('click', () => buyUpgrade(u));
    box.appendChild(el);
  }
}
function buyUpgrade(u) {
  const lvl = UP[u.id] || 0, cost = u.cost(lvl) * (mod('scrap') ? 2 : 1);
  if (mod('nogarage')) return;
  if (scrap < cost || (u.max && lvl >= u.max)) return;
  if (u.id === 'repair') { const lost = PARTS.filter(q => !player.parts[q]); if (!lost.length) return; const q = lost[(Math.random() * lost.length) | 0]; player.parts[q] = true; player.lost--; }
  else if (u.id === 'shield') { if (player.armor) return; player.armor = 1; }
  else { UP[u.id] = lvl + 1; const keep = { parts: player.parts, lost: player.lost, armor: player.armor, nitro: player.nitro }; applyCar(player, CAR_BY_ID[player.styleId]); Object.assign(player, keep); applyUpgrades(player); }
  scrap -= cost; beep(880, .06, .1); setTimeout(() => beep(1320, .1, .1), 60);
  renderGarage(); updateHud(); hudScrap = -1;
}

