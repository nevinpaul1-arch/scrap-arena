/* ---------- car roster & selection ---------- */
// Modifiers are in % and each car nets to zero, so no car is strictly better.
const PBASE = { accel: 560, maxSpeed: 360, turnRate: 2.7 };
const LOCK_SVG = '<svg viewBox="0 0 64 72" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="lkg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd76a"/><stop offset=".55" stop-color="#e2a51d"/><stop offset="1" stop-color="#a86f06"/></linearGradient></defs><path d="M16 32 V22 C16 8 48 8 48 22 V32" fill="none" stroke="#cfd6e2" stroke-width="8" stroke-linecap="round"/><path d="M16 32 V22 C16 8 48 8 48 22 V32" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="2.5" stroke-linecap="round"/><rect x="6" y="30" width="52" height="38" rx="9" fill="url(#lkg)" stroke="#5a3b02" stroke-width="2.5"/><rect x="10" y="33" width="44" height="7" rx="3.5" fill="#fff" opacity=".28"/><circle cx="32" cy="47" r="5.5" fill="#3a2601"/><path d="M29.5 50 H34.5 L33.5 60 H30.5 Z" fill="#3a2601"/></svg>';
const CARS = [
  { id: 'cruiser', name: 'Cruiser', role: 'Muscle sedan', unlock: 1, spd: 0, hnd: 0, str: 0, col: ['#e63946', '#a6212c', '#ff7b84'] },
  { id: 'dart', name: 'Dart', role: 'Hot hatch', unlock: 1, spd: 6, hnd: 0, str: -6, col: ['#2f6fed', '#1e47a3', '#7fa8ff'] },
  { id: 'bruiser', name: 'Bruiser', role: 'Pickup truck', unlock: 1, spd: -6, hnd: 0, str: 6, col: ['#4a4f5a', '#2c3038', '#7a8190'] },
  // unlocked cars are genuinely better: a bigger stat budget plus a signature perk
  { id: 'drifter', name: 'Drifter', role: 'Drift coupe', unlock: 3, spd: 4, hnd: 15, str: 0, col: ['#f2f4f7', '#b7bcc6', '#ffffff'], perk: 'drift' },
  { id: 'hauler', name: 'Hauler', role: 'Off-roader', unlock: 3, spd: -2, hnd: 4, str: 16, col: ['#7a8b3a', '#55632a', '#a6b868'], perk: 'bull' },
  { id: 'rocket', name: 'Rocket', role: 'Supercar', unlock: 5, spd: 16, hnd: 3, str: -2, col: ['#e8b50c', '#9c7a08', '#ffd75e'], perk: 'burn' },
  { id: 'fortress', name: 'Fortress', role: 'Armored SUV', unlock: 5, spd: 2, hnd: -2, str: 20, col: ['#1d3557', '#12213a', '#4a6fa5'], perk: 'plate' },
  { id: 'phantom', name: 'Phantom', role: 'Sports coupe', unlock: 7, spd: 10, hnd: 10, str: 4, col: ['#15171c', '#0a0b0e', '#3b3e46'], perk: 'ghost' }
];
const PERKS = {
  drift: { icon: '🌀', name: 'Drift King', desc: 'Drifting fills nitro 2.5× faster and drift hits rip off 2 parts' },
  bull: { icon: '🐂', name: 'Bull Bar', desc: 'The front shrugs off a hit every 3 s, and its rams shove 60% harder' },
  burn: { icon: '🔥', name: 'Afterburner', desc: 'Nitro is 50% stronger and lasts 50% longer' },
  plate: { icon: '🛡', name: 'Plated', desc: 'Starts armored, and the armor grows back 15 s after it breaks' },
  ghost: { icon: '👻', name: 'Ghost', desc: '1 in 3 hits glance off, and longer recovery after a hit' }
};
const CAR_BY_ID = {}; CARS.forEach(c => { CAR_BY_ID[c.id] = c; });
let selId = 'cruiser', pendingFresh = true, selWave = 1;
const fmtPct = v => (v > 0 ? '+' : '') + v + '%';
// one stat display for every screen (home, garage, car select): same fill and same numbers everywhere
const statPct = v => clamp(50 + v * 2.2, 8, 100), statTxt = v => v > 0 ? '+' + v + '%' : v < 0 ? '−' + Math.abs(v) + '%' : 'base';
function carStatsHtml(d, rows) { return '<div class="pstats' + (rows ? ' rows' : '') + '">' + [['SPEED', d.spd], ['HANDLING', d.hnd], ['STRENGTH', d.str]].map(([n, v]) => '<div class="' + (v > 0 ? 'sUp' : v < 0 ? 'sDn' : '') + '"><span><b class="lf">' + n + '</b><b class="ls">' + ({ SPEED: 'SPD', HANDLING: 'HDL', STRENGTH: 'STR' })[n] + '</b></span><em>' + statTxt(v) + '</em><i><b style="width:' + statPct(v).toFixed(0) + '%"></b></i></div>').join('') + '</div>'; }
function applyCar(c, d) {
  c.col = d.col; c.carName = d.name; c.styleId = d.id;
  if (c.isPlayer && !c.bot && (!c.pid || c.pid === PID)) { const p = PAINTS.find(q => q.id === paintId); if (p && p.col && paintOk(p)) c.col = p.col; }
  c.maxSpeed = PBASE.maxSpeed * (1 + d.spd / 100); c.accel = PBASE.accel * (1 + d.spd / 200);
  c.turnRate = PBASE.turnRate * (1 + d.hnd / 100);
  c.str = d.str; c.mass = 1 + d.str * 3 / 100; // strength also makes the car heavier (more shove)
  carPerk(c, d.perk); c._key = '';
}

/* body shapes: nose/mid/tail = width fractions, hs = hood start x, te = trunk end x (cabin lies between) */
/* ---------- car sprites: 3D-rendered layers (one per removable part), body paint recoloured per car ---------- */
const LAYERS = SPR.layers, FW = SPR.fw, FH = SPR.fh, SPU = (FW / SPR.mw) / AR.U, FWU = FW / SPU, FHU = FH / SPU, SS = .6;
const ATLAS = {}, TINT = new Map(), SDC = {};
function SD(id) { if (SDC[id]) return SDC[id]; const m = SPR.cars[id] || {}, fw = m.fw || SPR.fw, fh = m.fh || SPR.fh, mw = m.mw || SPR.mw, spu = (fw / mw) / AR.U; return SDC[id] = { fw, fh, spu, fwu: fw / spu, fhu: fh / spu }; }
const frameXY = i => [(i % 4) * FW, ((i / 4) | 0) * FH];
const _hx = document.createElement('canvas').getContext('2d');
function hexRgb(c) { _hx.fillStyle = '#000'; _hx.fillStyle = c; const v = _hx.fillStyle; if (v[0] === '#') return [1, 3, 5].map(i => parseInt(v.slice(i, i + 2), 16)); const m = v.match(/\d+/g) || [0, 0, 0]; return m.slice(0, 3).map(Number); }
function tinted(id, color) {
  const key = id + color; if (TINT.has(key)) return TINT.get(key);
  const img = ATLAS[id], D = SD(id), FW = D.fw, FH = D.fh, w = Math.round(FW * SS), h = Math.round(FH * SS), out = {};
  const frameXY = i => [(i % 4) * FW, ((i / 4) | 0) * FH];
  const tmp = mkCanvas(w, h), tg = tmp.getContext('2d');
  if (SPR.cars[id] && SPR.cars[id].art) { // painted art cars: stock paint = the art as drawn; other paints keep its shading and highlights
    const stock = CAR_BY_ID[id] && String(CAR_BY_ID[id].col[0]).toLowerCase() === String(color).toLowerCase(), rgb = hexRgb(color), tg2 = tmp.getContext('2d', { willReadFrequently: true });
    LAYERS.forEach((ly, i) => {
      const c = mkCanvas(w, h), g = c.getContext('2d'), [dx, dy] = frameXY(2 * i), [px, py] = frameXY(2 * i + 1);
      g.drawImage(img, dx, dy, FW, FH, 0, 0, w, h);
      if (!stock) {
        tg2.clearRect(0, 0, w, h); tg2.drawImage(img, px, py, FW, FH, 0, 0, w, h);
        const d = tg2.getImageData(0, 0, w, h), q = d.data;
        for (let j = 0; j < q.length; j += 4) { if (!q[j + 3]) continue; const r = q[j] / 255, e = q[j + 1] / 255;
          q[j] = rgb[0] * r + (255 - rgb[0]) * e; q[j + 1] = rgb[1] * r + (255 - rgb[1]) * e; q[j + 2] = rgb[2] * r + (255 - rgb[2]) * e; }
        tg2.putImageData(d, 0, 0); g.drawImage(tmp, 0, 0);
      }
      out[ly] = c;
    });
    for (const [name, idx] of [['wreck', 14], ['shadow', 15]]) { const c = mkCanvas(w, h), [x, y] = frameXY(idx); c.getContext('2d').drawImage(img, x, y, FW, FH, 0, 0, w, h); out[name] = c; }
    TINT.set(key, out); return out;
  }
  LAYERS.forEach((ly, i) => {
    const c = mkCanvas(w, h), g = c.getContext('2d'), [dx, dy] = frameXY(2 * i), [px, py] = frameXY(2 * i + 1);
    g.drawImage(img, dx, dy, FW, FH, 0, 0, w, h);
    tg.globalCompositeOperation = 'source-over'; tg.clearRect(0, 0, w, h); tg.drawImage(img, px, py, FW, FH, 0, 0, w, h);
    tg.globalCompositeOperation = 'multiply'; tg.fillStyle = color; tg.fillRect(0, 0, w, h);
    tg.globalCompositeOperation = 'destination-in'; tg.drawImage(img, px, py, FW, FH, 0, 0, w, h);
    g.drawImage(tmp, 0, 0); out[ly] = c;
  });
  for (const [name, idx] of [['wreck', 14], ['shadow', 15]]) { const c = mkCanvas(w, h), [x, y] = frameXY(idx); c.getContext('2d').drawImage(img, x, y, FW, FH, 0, 0, w, h); out[name] = c; }
  TINT.set(key, out); return out;
}
function carKey(c) { return c.styleId + '|' + c.col[0] + '|' + PARTS.map(p => c.parts[p] ? 1 : 0).join('') + '|' + (c.dead ? 1 : 0) + '|' + (c.lost | 0) + '|' + (c.dents ? c.dents.length : 0); }
function addDent(v, cp, k = 1) {
  if (!v.dents) v.dents = [];
  const [lx, ly] = toLocal(v, cp[0], cp[1]), hl = (v.cL || L) / 2 - 3, hw = (v.cW || WD) / 2 - 2;
  v.dents.push({ x: clamp(lx * .8, -hl, hl), y: clamp(ly * .8, -hw, hw), r: (5.5 + Math.random() * 3) * k, s: (Math.random() * 1e6) | 0 });
  if (v.dents.length > 12) v.dents.shift();
}
function paintDents(g, c, w, h, D) {
  const k = w / D.fwu; g.save(); g.globalCompositeOperation = 'source-atop';
  for (const d of c.dents) {
    const R2 = rng(d.s), x = w / 2 + d.x * k, y = h / 2 + d.y * k, r = d.r * k;
    const gr = g.createRadialGradient(x - r * .25, y - r * .25, r * .1, x, y, r * 1.2);
    gr.addColorStop(0, 'rgba(12,8,6,.8)'); gr.addColorStop(.55, 'rgba(30,22,16,.45)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.beginPath(); g.ellipse(x, y, r * 1.25, r * .9, R2() * 3, 0, 6.283); g.fill();
    g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = Math.max(1, k * .35); g.beginPath(); g.arc(x + r * .2, y + r * .2, r * .8, 3.6, 5.2); g.stroke();
    g.strokeStyle = 'rgba(225,228,232,.8)'; g.lineWidth = Math.max(1, k * .28);
    for (let i = 0; i < 3; i++) { const a = R2() * 6.283, l = r * (1 + R2() * 1.6), ox = (R2() - .5) * r, oy = (R2() - .5) * r; g.beginPath(); g.moveTo(x + ox, y + oy); g.lineTo(x + ox + Math.cos(a) * l, y + oy + Math.sin(a) * l); g.stroke(); }
  }
  g.restore();
}
function getCarImage(c) {
  const k = carKey(c);
  if (c._img && c._key === k) return c._img;
  const T = tinted(c.styleId, c.col[0]), D = SD(c.styleId), w = Math.round(D.fw * SS), h = Math.round(D.fh * SS);
  const cn = c._img || mkCanvas(w, h); cn.width = w; cn.height = h;
  const g = cn.getContext('2d');
  if (c.dead) g.drawImage(T.wreck, 0, 0);
  else {
    for (const ly of LAYERS) if (ly === 'lower' || ly === 'upper' || c.parts[ly]) g.drawImage(T[ly], 0, 0);
    if (c.lost > 0) { g.globalCompositeOperation = 'source-atop'; g.fillStyle = `rgba(40,28,18,${Math.min(.32, c.lost * .065)})`; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'source-over'; }
    if (c.dents && c.dents.length) paintDents(g, c, w, h, SD(c.styleId));
  }
  c._img = cn; c._key = k; return cn;
}
function previewCar(cn, d, locked) {
  const g = cn.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0);
  const gr = g.createLinearGradient(0, 0, 0, cn.height); gr.addColorStop(0, '#5d626d'); gr.addColorStop(1, '#4a4e58');
  g.fillStyle = gr; g.fillRect(0, 0, cn.width, cn.height);
  g.fillStyle = 'rgba(242,194,48,.5)'; for (let x = 6; x < cn.width; x += 26) g.fillRect(x, cn.height / 2 - 1, 13, 2);
  if (!ATLAS[d.id]) return;
  const T = tinted(d.id, locked ? '#80848c' : d.col[0]), iw = T.lower.width, ih = T.lower.height, s = cn.width / iw * .98;
  g.save(); g.translate(cn.width / 2, cn.height / 2); g.scale(s, s); g.rotate(-.06);
  g.drawImage(T.shadow, -iw / 2 + 5, -ih / 2 + 3);
  for (const ly of LAYERS) g.drawImage(T[ly], -iw / 2, -ih / 2);
  g.restore();
}
function renderPaints() {
  const el = $('paints'); el.innerHTML = '<span>PAINT</span>';
  if (!PAINTS.some(p => (p.need || p.club) && paintOk(p))) { el.innerHTML += '<span>Play the daily 3 days in a row to unlock gold paint' + (streakNow() ? ' (streak: ' + streakNow() + ')' : '') + '</span>'; return; }
  for (const p of PAINTS) {
    const b = document.createElement('button'), ok = paintOk(p), col = p.col ? p.col[0] : CAR_BY_ID[selId].col[0];
    if (p.club && !myClubId()) continue;
    b.innerHTML = '<i style="background:' + col + '"></i>' + p.name + (ok ? '' : p.club ? ' 🔒 Member' : ' 🔒' + p.need + 'd');
    b.disabled = !ok; b.className = paintId === p.id ? 'on' : '';
    b.title = ok ? '' : p.club ? 'Reach Member in your club' : 'Unlock with a ' + p.need + '-day daily streak';
    b.addEventListener('click', () => { paintId = p.id; lsSet('scrapArenaPaint', paintId); renderPaints(); });
    el.appendChild(b);
  }
}
function updateGo() {
  try { renderSelInfo(); } catch (e) {} $('selGo').textContent = 'DRIVE ' + CAR_BY_ID[selId].name.toUpperCase();
  const ck = gameMode === 'waves' && !devRun && pendingFresh && selWave <= 1 && !resumeCk ? getCheckpoint() : null, b = $('selCont');
  b.classList.toggle('hidden', !ck); if (ck) b.innerHTML = '▶ CONTINUE<span>wave ' + (ck.wave + 1) + ' · ' + ((CAR_BY_ID[ck.car] || {}).name || '') + '</span>';
}
function buildSelect() {
  const forWave = selWave, lim = devRun ? 999 : Math.max(selWave, maxWave), grid = $('selGrid'); grid.innerHTML = '';
  const isD = gameMode === 'daily' && !devRun;
  if (isD) selId = daily.car;
  const nextArena = ARENAS[Math.floor((forWave - 1) / 2) % ARENAS.length].name;
  $('selTitle').textContent = isD ? 'DAILY CHALLENGE · ' + daily.day : forWave === 1 ? 'CHOOSE YOUR CAR' : 'PICK YOUR RIDE';
  $('selSub').textContent = (forWave === 1 ? (maxWave > 1 ? 'Best run: wave ' + maxWave + '. Cars you have unlocked stay unlocked (saved in this browser).' : 'Three base models to start. The differences are small, so every car is fair.') : 'Wave ' + (forWave - 1) + ' cleared. Choose your car for wave ' + forWave + '.') + '  Next arena: ' + nextArena + '.';
  if (isD) $('selSub').textContent = daily.mod.icon + ' ' + daily.mod.name + ': ' + daily.mod.desc + '.  Today everyone drives the ' + CAR_BY_ID[daily.car].name + ' in the ' + ARENAS[daily.arena].name.charAt(0) + ARENAS[daily.arena].name.slice(1).toLowerCase() + ', 5 waves.' + (dailyPractice ? '  Practice run - only your first run today counts.' : '  Only your first run today counts!');
  renderGarage(); renderRoad(forWave); renderPaints();
  if (!isD && CAR_BY_ID[selId].unlock > lim) selId = 'cruiser';
  for (const d of (isD ? [CAR_BY_ID[daily.car], ...CARS.filter(c => c.id !== daily.car)] : CARS)) {
    const locked = isD ? d.id !== daily.car : d.unlock > lim, isNew = !isD && !locked && forWave > 1 && d.unlock === forWave && maxWave <= forWave;
    const card = document.createElement('div');
    card.className = 'car' + (locked ? ' locked' : '') + (d.id === selId ? ' sel' : '') + (isD && !locked ? ' daily' : ''); card.dataset.id = d.id;
    const top = document.createElement('div'); top.className = 'top';
    top.innerHTML = '<span class="nm">' + d.name + '</span><span class="role">' + d.role + '</span>';
    const ci = document.createElement('img'); ci.className = 'shot'; ci.alt = d.name; ci.src = ASSET.show[d.id];
    const cn = document.createElement('div'); cn.className = 'shotW'; cn.appendChild(ci); if (locked) { const lk = document.createElement('span'); lk.className = 'tlock'; cn.appendChild(lk); }
    const stats = document.createElement('div'); stats.className = 'stats';
    stats.innerHTML = carStatsHtml(d, true);
    const note = document.createElement('div');
    note.className = 'note' + (locked ? ' lock' : isNew ? ' new' : '');
    note.textContent = isD ? (locked ? 'Not in today\'s daily' : 'TODAY\'S DAILY CAR') : locked ? 'Locked - unlocks at wave ' + d.unlock : isNew ? 'NEW - just unlocked' : '';
    if (d.perk) { const pk = document.createElement('div'); pk.className = 'perk'; pk.innerHTML = '<b>' + PERKS[d.perk].icon + ' ' + PERKS[d.perk].name + '</b> ' + PERKS[d.perk].desc; stats.appendChild(pk); }
    card.appendChild(top); card.appendChild(cn); card.appendChild(stats); card.appendChild(note);
    card.addEventListener('click', () => { if (locked) return; selId = d.id; for (const k of grid.children) k.classList.toggle('sel', k.dataset.id === selId); updateGo(); });
    grid.appendChild(card);
  }
  updateGo();
}
function showSelect(forWave, fresh) {
  state = 'select'; selWave = forWave; pendingFresh = fresh;
  $('overlay').classList.add('hidden'); $('banner').classList.remove('show');
  openSheet(null); buildSelect(); $('select').classList.remove('hidden'); $('select').scrollTop = 0;
}
function moveSel(dir) {
  const ids = CARS.filter(c => c.unlock <= Math.max(selWave, maxWave)).map(c => c.id);
  selId = ids[(ids.indexOf(selId) + dir + ids.length) % ids.length];
  for (const k of $('selGrid').children) k.classList.toggle('sel', k.dataset.id === selId);
  updateGo();
}
function confirmSel() {
  if (state !== 'select') return;
  openSheet(null);
  $('select').classList.add('hidden');
  if (pendingFresh) newGame();
  else { applyCar(player, CAR_BY_ID[selId]); applyUpgrades(player); state = 'play'; startWave(); updateHud(); }
}
$('selGo').addEventListener('click', confirmSel);
$('selCont').addEventListener('click', () => { const ck = getCheckpoint(); if (!ck) return; resumeCk = ck; selId = CAR_BY_ID[ck.car] ? ck.car : selId; selWave = ck.wave + 1; confirmSel(); });


/* ---------- wave roadmap on the car-pick screen ---------- */
const ROAD_LEN = 15;
function waveNote(w) {
  if (gameMode === 'daily') {
    const n = [];
    if (isBossWave(w)) n.push('The Dozer: blade + slam');
    if (w === 1) n.push(daily.mod.icon + ' ' + daily.mod.name);
    if (mod('heavy') && !isBossWave(w)) n.push('Tanks + Rammers');
    else if (TYPE_INTRO[w] && !isBossWave(w)) n.push('New: ' + TYPES[TYPE_INTRO[w]].name);
    if (w === DAILY_WAVES) n.push('Finish: +1000');
    if (!isBossWave(w)) n.push(Math.min(2 + w, 7) + ' cars');
    return n.slice(0, 3).join(' · ');
  }
  const notes = [], ai = Math.floor((w - 1) / 2) % ARENAS.length, arenaStart = w % 2 === 1;
  if (isBossWave(w)) { const k = bossKind(w); notes.push(k === 'dozer' ? 'The Dozer: blade + ground slam' : k === 'crane' ? 'The Crane: wrecking ball' : 'The Twins: wreck one, the other rages'); }
  if (arenaStart) notes.push(ARENAS[ai].name.charAt(0) + ARENAS[ai].name.slice(1).toLowerCase() + (ARENAS[ai].id === 'junk' ? ' + crusher' : ''));
  const t = TYPE_INTRO[w]; if (t) notes.push('New: ' + TYPES[t].name);
  for (const c of CARS) if (c.unlock === w && w > 1) notes.push('Unlocks ' + c.name);
  if (w === 3) notes.push('Pit stop opens');
  if (!notes.length) notes.push(Math.min(2 + w, 7) + ' cars');
  else if (!isBossWave(w) && notes.length < 2) notes.push(Math.min(2 + w, 7) + ' cars');
  return notes.slice(0, 3).join(' · ');
}
const BTH = {};
function bossThumb(k) {
  const sid = k === 'crane' ? 'crane' : k === 'twin' ? 'cruiser' : 'dozer'; if (!ATLAS[sid]) return null;
  if (!BTH[k]) {
    const draw = (id, col) => { const T = tinted(id, col), c = mkCanvas(T.lower.width, T.lower.height), g = c.getContext('2d'); for (const ly of LAYERS) g.drawImage(T[ly], 0, 0); return c; };
    const c = mkCanvas(100, 50), g = c.getContext('2d');
    if (k === 'twin') { g.drawImage(draw('cruiser', TWIN_COLS[0][0]), 2, 0, 50, 25); g.drawImage(draw('cruiser', TWIN_COLS[1][0]), 48, 25, 50, 25); }
    else g.drawImage(draw(sid, TYPES[k === 'crane' ? 'crane' : 'boss'].col[0]), 0, 0, 100, 50);
    BTH[k] = c;
  }
  const cv = mkCanvas(100, 50); cv.getContext('2d').drawImage(BTH[k], 0, 0); return cv;
}
function renderRoad(next) {
  const isD = gameMode === 'daily' && !devRun, el = $('road'), len = isD ? DAILY_WAVES : Math.max(ROAD_LEN, Math.ceil(next / 5) * 5);
  el.innerHTML = '<h3>' + (isD ? 'TODAY\'S DAILY <small>5 waves · finish for +1000' : 'THE ROAD AHEAD <small>' + len + ' waves, then endless' + (maxWave > 1 ? ' · your best: wave ' + maxWave : '')) + '</small></h3><div class="track"></div>';
  const tr = el.querySelector('.track');
  for (let w = 1; w <= len + (isD ? 0 : 1); w++) {
    const d = document.createElement('div'), endless = w > len, boss = !endless && isBossWave(w);
    d.className = 'wv' + (w < next ? ' done' : w === next ? ' next' : '') + (boss ? ' boss' : '') + (endless ? ' endless' : '');
    d.innerHTML = '<div class="dot"></div><div class="tg"></div><div class="nt"></div>';
    const dot = d.querySelector('.dot');
    if (endless) { dot.textContent = '∞'; d.querySelector('.tg').textContent = 'ENDLESS'; d.querySelector('.nt').textContent = 'Bosses every 5 waves. How far can you go?'; }
    else {
      if (boss) {
        const bk = bossKind(w), art = ASSET.boss && ASSET.boss[bk === 'crane' ? 'crane' : bk === 'twin' ? 'twin' : 'dozer'];
        if (art) { const im = document.createElement('img'); im.src = bossPic(bk === 'crane' ? 'crane' : bk === 'twin' ? 'twin' : 'dozer'); im.alt = ''; dot.appendChild(im); } else { const cv = bossThumb(bk); if (cv) dot.appendChild(cv); }
        const n = document.createElement('div'); n.textContent = 'WAVE ' + w; dot.appendChild(n);
      } else dot.textContent = w < next ? '✓' : w;
      d.querySelector('.tg').textContent = boss ? 'BOSS' : w === next ? 'NEXT' : w < next ? 'CLEARED' : 'WAVE ' + w;
      d.querySelector('.nt').textContent = waveNote(w);
    }
    tr.appendChild(d);
  }
  requestAnimationFrame(() => { const n = tr.querySelector('.next'); if (n) tr.scrollLeft = Math.max(0, n.offsetLeft - tr.clientWidth / 2 + 48); });
}

