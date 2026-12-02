/* ---------- ONLINE MULTIPLAYER ----------
   One Durable Object per room relays messages. The host's browser runs the real game; guests send
   their controls ~15x/s and draw what the host sends back (snapshots + effect events). */
// make every crowd/arena sound effect replay on guests
for (const k of Object.keys(SFX)) { const f = SFX[k]; SFX[k] = (...a) => { nev('s', k, ...a); return f(...a); }; SFX[k].raw = f; }
function losePartQuiet(c, n) { for (let i = 0; i < n; i++) { const rem = PARTS.filter(p => c.parts[p] && p !== 'bumper'); if (!rem.length) break; c.parts[rem[(Math.random() * rem.length) | 0]] = false; c.lost++; } }
function netSpawn(i, n) {
  if (versusOn()) return vsSpawnPos(i);
  const off = [[0, 0], [-90, 0], [90, 0], [-45, 80], [45, 80], [0, -80]][i % 6]; return [W / 2 + off[0], H / 2 + 150 + off[1], -Math.PI / 2];
}
function vsSpawnPos(c) { // blue starts on the left, red on the right, spread down their side
  const team = typeof c === 'object' ? c.team | 0 : (c % 2), k = typeof c === 'object' ? (c.slot | 0) % 3 : (c >> 1) % 3;
  const dp = arena === DEPOT, ys = dp ? [H / 2, H / 2 - 110, H / 2 + 110] : [H / 2, H / 2 - 160, H / 2 + 160], ex = dp ? 120 : 150;
  return [team ? W - ex : ex, ys[k], team ? Math.PI : 0];
}
function vsRespawn(c, quiet) {
  const sp = vsSpawnPos(c), y = sp[1] + rand(-40, 40);
  Object.assign(c, { dead: false, deadT: 0, x: sp[0], y, a: sp[2], vx: 0, vy: 0, spin: 0, lost: 0, inv: 2, nitro: Math.max(c.nitro, .5), armor: c.perk === 'plate' ? 1 : 0, plateT: 0, slam: null, _key: '', grip: 14 });
  for (const p of PARTS) c.parts[p] = true;
  if (c.dents) c.dents = [];
  ring(c.x, c.y, 60, TEAM_COL[c.team | 0], .5, 5);
  if (!quiet) addText(c.x, c.y - 44, (c.pname || '').toUpperCase() + ' IS BACK', TEAM_COL[c.team | 0]);
}
function spawnVsBoss() {
  const k = VS.boss, list = k === 'twin' ? ['twin', 'twin'] : [k === 'crane' ? 'crane' : 'boss'];
  const hs = cars.filter(o => o.isPlayer && !o.dead);
  let bx = W / 2, by = H / 2, tries = 0;
  do { bx = rand(M + 140, W - M - 140); by = rand(M + 110, H - M - 110); tries++; } // somewhere random, away from players and obstacles
  while (tries < 120 && (hs.some(o => Math.hypot(o.x - bx, o.y - by) < 280) || OBST_C.some(o => Math.hypot(o.x - bx, o.y - by) < o.r + 90)));
  list.forEach((t, i) => {
    const c = spawnEnemy(i, t);
    c.x = clamp(bx + (list.length > 1 ? (i ? 85 : -85) : 0), M + 60, W - M - 60); c.y = by; c.a = rand(-3.1, 3.1);
    // tougher in versus: more health, faster, nastier specials
    const mult = t === 'twin' ? 2 : 2.5; for (const p of Object.keys(c.php)) c.php[p] = Math.round(c.php[p] * mult); c.phpMax = Object.values(c.php).reduce((a2, b2) => a2 + b2, 0);
    c.maxSpeed *= 1.15; c.accel *= 1.2; c.turnRate *= 1.1; c.inv = 1.2;
    if (c.arm) c.arm.w *= 1.3; if (c.slamT != null) c.slamT = 3.5;
    c.ai.target = null; c.ai.retarget = 0;
    ring(c.x, c.y, 140, '#ffd23f', .6, 10); spark(c.x, c.y, 50, 380, '#ffd23f');
  });
  VS.bossState = 1; shake = 22; flashA = .25; SFX.horn(); boomSnd();
  banner('BOSS INCOMING!', BOSS_INFO[k].name + '<br>wreck it for +' + VS_BOSS_PTS + ' team points', 2600);
}
/* ---------- BOMB RUN: 3v3 on The Depot. Two bomb sites per team, three lanes, and you can pass the bomb. ---------- */
function clearSpot(x0, y0, rad, xr, yr) { // nearest spot to (x0,y0) with no obstacle within rad
  for (let r = 0; r < 320; r += 10) for (let k = 0; k < 18; k++) {
    const a = k / 18 * 6.283 + r * .01, x = x0 + Math.cos(a) * r * (xr || 1), y = y0 + Math.sin(a) * r * (yr || 1);
    if (x < 70 || x > W - 70 || y < 60 || y > H - 60) continue;
    if (!OBST_C.some(o => Math.hypot(o.x - x, o.y - y) < o.r + rad) && !oilCv.some(o => Math.hypot(o.x - x, o.y - y) < o.r + 10)) return [Math.round(x), Math.round(y)];
  }
  return [x0, y0];
}
function bombSlow() { for (const c of cars) if (c.isPlayer && !c._slowed) { c.maxSpeed *= .9; c.accel *= .9; c._slowed = true; } } // Bomb Run plays 10% slower
function bombBases() {
  BOMB.sites = arena && arena.sites ? arena.sites.map(t => t.map(p => p.slice())) : [[clearSpot(255, H / 2, BOMB_R + 24, .5, 1)], [clearSpot(W - 255, H / 2, BOMB_R + 24, .5, 1)]];
  navBuild();
}
const siteName = (t, i) => TEAM_NAME[t] + (BOMB.sites[t].length > 1 ? ' ' + 'AB'[i | 0] : ' BASE');
function nearSite(t, x, y) { let bi = 0, bd = 1e9; BOMB.sites[t].forEach((p, i) => { const d = Math.hypot(p[0] - x, p[1] - y); if (d < bd) { bd = d; bi = i; } }); return [bi, bd]; }
function bombRound(first) {
  const B = BOMB; B.round++; B.st = 'wait'; B.t = first ? rand(2, 6) : rand(2, 7); B.carrier = 0; B.plant = 0; B.cool = 0; B.resetT = 0; B.site = -1; B.air = null; B.lift = 0; B.how = '';
  VS.matchT = BOMB_RT; VS.warned = false; pickups = []; pickT = rand(12, 18); // each round has its own clock; kits come back fresh
  for (const c of cars) if (c.isPlayer) { c.bomb = false; c.bombK = 1; if (c.brain) c.brain.site = null; if (!first && !c.gone) vsRespawn(c, true); }
  if (!first) { introT = 1.4; banner('ROUND ' + B.round, TEAM_NAME[0] + ' ' + VS.score[0] + '  –  ' + VS.score[1] + ' ' + TEAM_NAME[1] + '  /  one life each  /  first to ' + BOMB_WIN, 1800); }
}
function bombDropSpot() {
  const B = BOMB, drops = arena && arena.drops; let p = null;
  for (let i = 0; i < 40 && !p; i++) { const d = drops ? drops[(Math.random() * drops.length) | 0] : [W / 2, H / 2], q = clearSpot(d[0] + rand(-70, 70), d[1] + rand(-40, 40), 46); if (!cars.some(c => !c.dead && Math.hypot(c.x - q[0], c.y - q[1]) < 70)) p = q; }
  p = p || clearSpot(W / 2, H / 2, 46);
  B.x = p[0]; B.y = p[1]; B.st = 'fall'; B.fall = 1.3; bombFx('incoming', B.x, B.y);
}
function bombPick(c, how) {
  const B = BOMB; B.st = 'carried'; B.carrier = c.id; B.plant = 0; B.site = -1; B.air = null; B.lift = 0; c.bomb = true; c.bombK = .92; c.carries = (c.carries || 0) + 1; B.lastTeam = c.team;
  if (how === 'intercept') c.picks = (c.picks || 0) + 1;
  bombFx(how || 'pick', c.x, c.y, c.team, c.id);
  addText(c.x, c.y - 50, how === 'intercept' ? 'INTERCEPTED!' : how === 'catch' ? 'CAUGHT!' : (c.pname || '').toUpperCase() + ' HAS THE BOMB', TEAM_COL[c.team | 0], true);
}
function bombLoose(c) {
  const B = BOMB; if (c) { const p = clearSpot(clamp(c.x, 60, W - 60), clamp(c.y, 60, H - 60), 22); B.x = p[0]; B.y = p[1]; c.bomb = false; c.bombK = 1; }
  B.st = 'ground'; B.carrier = 0; B.plant = 0; B.site = -1; B.cool = .8; bombFx('drop', B.x, B.y);
  addText(B.x, B.y - 40, 'BOMB DROPPED!', '#ffb020', true);
}
function bombBoom(c) {
  const B = BOMB, t = c.team | 0, si = B.site >= 0 ? B.site : nearSite(1 - t, c.x, c.y)[0], base = B.sites[1 - t][si];
  VS.score[t]++; c.plants = (c.plants || 0) + 1; c.score = (c.score || 0) + 300; c.bomb = false; c.bombK = 1;
  B.st = 'boom'; B.resetT = 3.4; B.carrier = 0; B.plant = 0; B.x = base[0]; B.y = base[1]; B.how = 'plant';
  for (const o of cars) if (!o.dead) { const dx = o.x - base[0], dy = o.y - base[1], d = Math.hypot(dx, dy); if (d < 220 && d > 1) { const k = (1 - d / 220) * 520; o.vx += dx / d * k; o.vy += dy / d * k; o.spin += rand(-4, 4); } }
  bombFx('boom', base[0], base[1], t);
  banner(TEAM_NAME[t] + ' SCORES!', esc(c.pname || '') + ' blew up ' + siteName(1 - t, si) + '  /  ' + TEAM_NAME[0] + ' ' + VS.score[0] + ' – ' + VS.score[1] + ' ' + TEAM_NAME[1], 2600);
}
// lob the bomb: to a team-mate roughly where the car is pointing, otherwise straight ahead. It flies over walls.
function bombPass(c, mate) {
  const B = BOMB; if (B.st !== 'carried' || B.carrier !== c.id || introT > 0) return false;
  let tgt = mate || null;
  if (!tgt) { let best = 1e9; for (const o of cars) if (o.isPlayer && !o.dead && o !== c && o.team === c.team) { const dx = o.x - c.x, dy = o.y - c.y, d = Math.hypot(dx, dy); if (d < 60 || d > 540) continue; const da = Math.abs(wrap(Math.atan2(dy, dx) - c.a)); if (da > 1.05) continue; const sc = da * 320 + d * .4; if (sc < best) { best = sc; tgt = o; } } }
  let tx, ty;
  if (tgt) { const d0 = Math.hypot(tgt.x - c.x, tgt.y - c.y), dur0 = .42 + d0 / 900; tx = tgt.x + tgt.vx * dur0 * .85; ty = tgt.y + tgt.vy * dur0 * .85; }
  else { const d = 240 + Math.min(120, Math.hypot(c.vx, c.vy) * .35); tx = c.x + Math.cos(c.a) * d; ty = c.y + Math.sin(c.a) * d; }
  tx = clamp(tx, 50, W - 50); ty = clamp(ty, 50, H - 50);
  const d = Math.hypot(tx - c.x, ty - c.y);
  c.bomb = false; c.bombK = 1; c.passes = (c.passes || 0) + 1;
  B.st = 'air'; B.carrier = 0; B.plant = 0; B.site = -1; B.air = { ax: c.x, ay: c.y, tx, ty, t: 0, dur: .42 + d / 900, h: 40 + d * .22, team: c.team | 0 };
  B.noPick = c.id; B.noPickT = .6; B.x = c.x; B.y = c.y; B.lift = 0;
  bombFx('pass', c.x, c.y, c.team, c.id);
  addText(c.x, c.y - 46, tgt ? 'PASS ▸ ' + (tgt.pname || '').toUpperCase() : 'LOB!', '#ffd166');
  return true;
}
function wantPass() { // local player pressed PASS
  if (!bombOn() || !player || !player.bomb || state !== 'play') return;
  if (teamHost()) bombPass(player); else NET.passSeq = (NET.passSeq | 0) + 1;
}
function bombFx(k, x, y, team, id) { // effects only (host and guests)
  nev('bf', k, x | 0, y | 0, team == null ? -1 : team, id || 0);
  if (k === 'incoming') { beep(1180, .12); setTimeout(() => beep(880, .14), 160); setTimeout(() => beep(620, .2), 340); }
  else if (k === 'land') { thud(.7, 70); shake = Math.max(shake, 9); ring(x, y, 80, '#ffb020', .6, 6); spark(x, y, 24, 240, '#ffb020'); for (let i = 0; i < 8; i++) smoke(x + rand(-14, 14), y + rand(-8, 8), false, false); }
  else if (k === 'pick' || k === 'catch') { ring(x, y, 60, '#ffb020', .45, 5); spark(x, y, 16, 200, '#ffd166'); beep(660, .08); setTimeout(() => beep(990, .12), 90); }
  else if (k === 'intercept') { ring(x, y, 70, team >= 0 ? TEAM_COL[team] : '#ffb020', .5, 6); spark(x, y, 22, 240, '#fff'); beep(990, .08); setTimeout(() => beep(520, .16), 90); SFX.cheer(.7); }
  else if (k === 'pass') { noise(.28, 'bandpass', 900, .16, true); ring(x, y, 40, '#ffd166', .3, 3); }
  else if (k === 'drop') { ring(x, y, 50, '#ffb020', .4, 4); thud(.4, 120); }
  else if (k === 'boom') {
    boomFx(x, y, 170); ring(x, y, 230, team >= 0 ? TEAM_COL[team] : '#ffb020', .8, 14); ring(x, y, 140, '#fff', .45, 7); flashA = Math.max(flashA, .6); shake = 34;
    for (let i = 0; i < 80; i++) smoke(x + rand(-60, 60), y + rand(-40, 40), Math.random() < .5, Math.random() < .7); scorch(x, y, 120); boomSnd(); SFX.cheer(1.8); SFX.horn();
  }
}
function bombTick(dt) { // host / single player
  const B = BOMB;
  if (B.cool > 0) B.cool -= dt; if (B.noPickT > 0) B.noPickT -= dt;
  if (B.st === 'end') return;
  if (B.st === 'boom') { B.resetT -= dt; if (B.resetT <= 0) { if (bombMatchDone()) B.st = 'end'; else bombRound(false); } return; }
  if (introT > 0) return;
  { // one life per round: a team with nobody left loses it; on the clock, more cars standing (then more parts) wins
    const up = t => cars.filter(c => c.isPlayer && !c.dead && !c.gone && (c.team | 0) === t), a0 = up(0), a1 = up(1);
    if (!a0.length || !a1.length) { bombRoundEnd(!a0.length && !a1.length ? -1 : a0.length ? 0 : 1, 'wipe'); return; }
    if (VS.matchT <= 0) { const hp = l => l.reduce((n, c) => n + PARTS.length - (c.lost | 0), 0); bombRoundEnd(a0.length !== a1.length ? (a0.length > a1.length ? 0 : 1) : hp(a0) !== hp(a1) ? (hp(a0) > hp(a1) ? 0 : 1) : -1, 'time'); return; }
    if (!VS.warned && VS.matchT <= 20) { VS.warned = true; banner('20 SECONDS', 'No plant? Most cars standing takes the round', 1600); }
  }
  if (B.st === 'wait') { B.t -= dt; if (B.t <= 0) bombDropSpot(); return; }
  if (B.st === 'fall') { B.fall -= dt; if (B.fall <= 0) { B.st = 'ground'; B.cool = 0; bombFx('land', B.x, B.y); } return; }
  if (B.st === 'air') {
    const A = B.air; A.t += dt; const k = Math.min(1, A.t / A.dur);
    B.x = A.ax + (A.tx - A.ax) * k; B.y = A.ay + (A.ty - A.ay) * k; B.lift = Math.sin(Math.PI * k) * A.h;
    if (k > .55) { // catchable on the way down, by anyone
      let best = null, bd = 36;
      for (const c of cars) if (c.isPlayer && !c.dead && !c.gone && !(c.id === B.noPick && B.noPickT > 0)) { const d = Math.hypot(c.x - B.x, c.y - B.y); if (d < bd) { bd = d; best = c; } }
      if (best) { bombPick(best, best.team !== A.team ? 'intercept' : 'catch'); return; }
    }
    if (k >= 1) { const p = clearSpot(B.x, B.y, 22); B.x = p[0]; B.y = p[1]; B.st = 'ground'; B.air = null; B.lift = 0; B.cool = 0; bombFx('drop', B.x, B.y); }
    return;
  }
  if (B.st === 'ground') {
    if (B.cool > 0) return;
    let best = null, bd = BOMB_PICK;
    for (const c of cars) if (c.isPlayer && !c.dead && !c.gone && !(c.id === B.noPick && B.noPickT > 0)) { const d = Math.hypot(c.x - B.x, c.y - B.y); if (d < bd) { bd = d; best = c; } }
    if (best) bombPick(best);
    return;
  }
  if (B.st === 'carried') {
    const c = cars.find(o => o.id === B.carrier);
    if (!c || c.dead || c.gone) { bombLoose(c); return; }
    B.x = c.x; B.y = c.y;
    const [si, d] = nearSite(1 - (c.team | 0), c.x, c.y), inBase = d < BOMB_R, idle = Math.hypot(c.vx, c.vy) < BOMB_IDLE;
    if (inBase && B.site !== si) { B.site = si; B.plant = 0; }
    if (inBase && idle) {
      const was = Math.floor(B.plant); B.plant += dt;
      if (Math.floor(B.plant) > was) { beep(520 + 160 * Math.floor(B.plant), .09); nev('s', 'tick'); }
      if (B.plant >= BOMB_PLANT) bombBoom(c);
    } else if (inBase) { // shoved around inside the ring: progress drains instead of vanishing
      if (B.plant > .4 && !(B.holdT > 0)) { addText(c.x, c.y - 44, 'HOLD STILL!', '#ffb020'); B.holdT = 1.2; }
      B.plant = Math.max(0, B.plant - dt * .8);
    } else { B.plant = 0; B.site = -1; }
    if (B.holdT > 0) B.holdT -= dt;
  }
}
const bombMatchDone = () => VS.score[0] >= BOMB_WIN || VS.score[1] >= BOMB_WIN || BOMB.round >= BOMB_MAXR;
const vsMatchOver = () => bombOn() ? BOMB.st === 'end' : VS.matchT <= 0;
function bombRoundEnd(t, how) { // wipe or clock (a plant goes through bombBoom)
  const B = BOMB; if (t >= 0) VS.score[t]++;
  const c = B.st === 'carried' && cars.find(o => o.id === B.carrier); if (c) { c.bomb = false; c.bombK = 1; }
  B.st = 'boom'; B.resetT = 3; B.carrier = 0; B.plant = 0; B.site = -1; B.air = null; B.lift = 0; B.how = how;
  const why = how === 'wipe' ? (t < 0 ? 'Both teams wrecked' : TEAM_NAME[1 - t] + ' team wrecked') : t < 0 ? 'Time! Same cars and parts left' : 'Time! More cars still standing';
  banner(t < 0 ? 'DRAW ROUND' : TEAM_NAME[t] + ' TAKES THE ROUND', why + '  /  ' + TEAM_NAME[0] + ' ' + VS.score[0] + ' – ' + VS.score[1] + ' ' + TEAM_NAME[1], 2400);
  if (t >= 0) { SFX.horn(); SFX.cheer(1); }
}
function bombKit() { // a repair kit somewhere in the open, away from cars: fixes one part, only damaged cars can take it
  const drops = arena && arena.drops; let p = null;
  for (let i = 0; i < 30 && !p; i++) { const d = drops && Math.random() < .5 ? drops[(Math.random() * drops.length) | 0] : [rand(W * .22, W * .78), rand(H * .18, H * .82)], q = clearSpot(d[0] + rand(-90, 90), d[1] + rand(-60, 60), 34); if (!cars.some(o => !o.dead && Math.hypot(o.x - q[0], o.y - q[1]) < 120) && !Object.values(B_SITES()).some(s => Math.hypot(s[0] - q[0], s[1] - q[1]) < 90)) p = q; }
  if (!p) return; pickups.push({ k: 'wrench', x: p[0], y: p[1], t: 0, life: 22 });
  addText(p[0], p[1] - 30, '🔧 REPAIR KIT', PK.wrench.col); ring(p[0], p[1], 50, PK.wrench.col, .5, 4); nev('s', 'tick');
}
const B_SITES = () => BOMB.sites[0].concat(BOMB.sites[1]);
function bombState() {
  const B = BOMB, s = [BOMB_ST.indexOf(B.st), B.x | 0, B.y | 0, B.carrier || 0, +B.plant.toFixed(2), +Math.max(0, B.fall).toFixed(2), B.round, +Math.max(0, B.t).toFixed(1), B.site, B.lift | 0, B.air ? B.air.tx | 0 : 0, B.air ? B.air.ty | 0 : 0];
  for (const t of [0, 1]) { s.push(B.sites[t].length); for (const p of B.sites[t]) s.push(p[0], p[1]); }
  s.push(Math.max(0, BOMB_HOW.indexOf(B.how || ''))); return s;
}
function bombApply(a) { // guests
  const B = BOMB; B.st = BOMB_ST[a[0]] || 'off'; B.x = a[1]; B.y = a[2]; B.carrier = a[3]; B.plant = a[4]; B.fall = a[5]; B.round = a[6]; B.t = a[7]; B.site = a[8]; B.lift = a[9];
  B.air = B.st === 'air' ? { tx: a[10], ty: a[11] } : null;
  let i = 12; const sites = []; for (const t of [0, 1]) { const n = a[i++] | 0, l = []; for (let k = 0; k < n; k++) { l.push([a[i], a[i + 1]]); i += 2; } sites.push(l); } if (sites[0].length && sites[1].length) B.sites = sites; B.how = BOMB_HOW[a[i] | 0] || '';
  for (const c of cars) { c.bomb = c.id === B.carrier && B.st === 'carried'; c.bombK = c.bomb ? .92 : 1; }
}
/* bot navigation: a coarse grid with A* so bots drive round the container walls instead of into them */
const NAV = { cw: 40, cols: 0, rows: 0, blk: null };
function navBuild() {
  const cw = NAV.cw, cols = Math.ceil(W / cw), rows = Math.ceil(H / cw), blk = new Uint8Array(cols * rows);
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const x = (i + .5) * cw, y = (j + .5) * cw; let b = x < 28 || y < 28 || x > W - 28 || y > H - 28;
    if (!b) for (const o of staticC) if (Math.hypot(o.x - x, o.y - y) < o.r + 19) { b = true; break; }
    blk[j * cols + i] = b ? 1 : 0;
  }
  Object.assign(NAV, { cols, rows, blk });
}
function losClear(x0, y0, x1, y1, m) {
  const dx = x1 - x0, dy = y1 - y0, L2 = dx * dx + dy * dy || 1;
  for (const o of staticC) { let t = ((o.x - x0) * dx + (o.y - y0) * dy) / L2; t = t < 0 ? 0 : t > 1 ? 1 : t; const px = x0 + dx * t - o.x, py = y0 + dy * t - o.y, rr = o.r + m; if (px * px + py * py < rr * rr) return false; }
  return true;
}
function navPath(x0, y0, x1, y1) {
  const { cw, cols, rows, blk } = NAV; if (!blk) return null;
  const free = (x, y) => { let i = clamp((x / cw) | 0, 0, cols - 1), j = clamp((y / cw) | 0, 0, rows - 1); if (!blk[j * cols + i]) return j * cols + i;
    let best = -1, bd = 1e9; for (let dj = -3; dj <= 3; dj++) for (let di = -3; di <= 3; di++) { const ii = i + di, jj = j + dj; if (ii < 0 || jj < 0 || ii >= cols || jj >= rows || blk[jj * cols + ii]) continue; const d = di * di + dj * dj; if (d < bd) { bd = d; best = jj * cols + ii; } } return best; };
  const s = free(x0, y0), g = free(x1, y1); if (s < 0 || g < 0) return null; if (s === g) return [[x1, y1]];
  const N = cols * rows, gs = new Float32Array(N).fill(1e9), fs = new Float32Array(N).fill(1e9), from = new Int32Array(N).fill(-1), shut = new Uint8Array(N);
  const gx = g % cols, gy = (g / cols) | 0, hh = n => Math.hypot(n % cols - gx, ((n / cols) | 0) - gy), open = [s]; gs[s] = 0; fs[s] = hh(s);
  let it = 0;
  while (open.length && it++ < 3000) {
    let bi = 0; for (let k = 1; k < open.length; k++) if (fs[open[k]] < fs[open[bi]]) bi = k;
    const n = open[bi]; open[bi] = open[open.length - 1]; open.pop();
    if (n === g) break; if (shut[n]) continue; shut[n] = 1;
    const ni = n % cols, nj = (n / cols) | 0;
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
      if (!di && !dj) continue; const ii = ni + di, jj = nj + dj; if (ii < 0 || jj < 0 || ii >= cols || jj >= rows) continue;
      const m2 = jj * cols + ii; if (blk[m2] || shut[m2] || (di && dj && (blk[nj * cols + ii] || blk[jj * cols + ni]))) continue;
      const ng = gs[n] + (di && dj ? 1.414 : 1); if (ng < gs[m2]) { gs[m2] = ng; fs[m2] = ng + hh(m2); from[m2] = n; open.push(m2); }
    }
  }
  if (from[g] < 0) return null;
  const pts = []; for (let n = g; n !== s && n >= 0; n = from[n]) pts.push([(n % cols + .5) * cw, (((n / cols) | 0) + .5) * cw]);
  pts.reverse(); pts[pts.length - 1] = [x1, y1]; return pts;
}
function botWay(c, b, gx, gy) { // where to steer: straight at the goal if the way is clear, else the furthest visible point on an A* path
  if (losClear(c.x, c.y, gx, gy, 17)) { b.path = null; return [gx, gy, true]; }
  const now = performance.now();
  if (!b.path || now - b.pathT > 600 || Math.hypot(b.pgx - gx, b.pgy - gy) > 90) { b.path = navPath(c.x, c.y, gx, gy); b.pathT = now; b.pgx = gx; b.pgy = gy; b.pi = 0; }
  if (!b.path || !b.path.length) return [gx, gy, true];
  let k = Math.min(b.pi || 0, b.path.length - 1); while (k + 1 < b.path.length && losClear(c.x, c.y, b.path[k + 1][0], b.path[k + 1][1], 15)) k++;
  b.pi = k; return [b.path[k][0], b.path[k][1], k === b.path.length - 1];
}
const BOT_NAMES = ['Rusty', 'Bolt', 'Diesel', 'Sprocket', 'Gears', 'Torque', 'Piston', 'Chrome', 'Axle', 'Clutch', 'Nitro', 'Lugnut'];
/* bots: roles that read the bomb state (single player, and empty online seats) */
function makeBot(team, slot, i, diff) {
  const dv = diff == null ? SPB.diff : diff;
  const pool = dv >= 2 ? CARS : CARS.filter(d => d.unlock <= 5), d = pool[(Math.random() * pool.length) | 0];
  const c = makeCar(W / 2, H / 2, 0, PLAYER_COL, true, 1); c.bot = true; c.pid = 'bot' + i + Math.random().toString(36).slice(2, 6); c.pname = BOT_NAMES[i % BOT_NAMES.length];
  applyCar(c, d); c.team = team; c.slot = slot; c.score = 0; c.kos = 0; c.deaths = 0; c.dmg = 0; c.bossDmg = 0; c.plants = 0; c.stops = 0; c.carries = 0;
  const sk = [.9, 1, 1.05][dv | 0] || 1; c.diff = dv; if (dv >= 2 || (dv === 1 && Math.random() < .5)) { const am = CMODS.filter(m => m.type === 'active'); c.mod = am[(Math.random() * am.length) | 0].id; } c.maxSpeed *= sk; c.accel *= sk; c.club = CLUBS[(Math.random() * CLUBS.length) | 0].id;
  return c;
}
function botSteer(c, tx, ty, opt) { // drive at a point; opt.stop = arrive and halt, opt.ram = full send
  const b = c.brain, sp = Math.hypot(c.vx, c.vy), d = Math.hypot(tx - c.x, ty - c.y);
  if (b.rev > 0) { b.rev -= opt.dt; c.throttle = -1; c.steer = b.rs; return; }
  if (sp < 30 && !(opt.stop && d < 50)) b.stuck += opt.dt; else b.stuck = 0;
  if (b.stuck > .8) { b.stuck = 0; b.rev = .7; b.rs = Math.random() < .5 ? -1 : 1; b.path = null; return; }
  let des = Math.atan2(ty - c.y, tx - c.x);
  for (const o of OBST_C) { // nudge round obstacles right in front
    const ox = o.x - c.x, oy = o.y - c.y, dd = Math.hypot(ox, oy);
    if (dd < o.r + 46 && dd < d && (ox * Math.cos(c.a) + oy * Math.sin(c.a)) / dd > .55) { des = c.a - (Math.cos(c.a) * oy - Math.sin(c.a) * ox >= 0 ? 1 : -1) * .9; break; }
  }
  const diff = wrap(des - c.a);
  if (opt.stop && d < 190) { // arrive: bleed off speed early and come to a standstill on the spot
    const vf = c.vx * Math.cos(c.a) + c.vy * Math.sin(c.a);
    if (d < 15 || (d < 24 && sp < 26)) { c.steer = 0; c.throttle = Math.abs(vf) > 6 ? -Math.sign(vf) * clamp(Math.abs(vf) / 45, .25, 1) : 0; return; }
    if (Math.abs(diff) > 1.9 && d < 70) { c.steer = 0; c.throttle = vf > 12 ? -1 : -.45; return; }
    const want = clamp((d - 6) * 1.35, 22, 230);
    c.steer = clamp(diff * 2.4, -1, 1); c.throttle = vf > want ? -1 : vf < want * .75 ? (Math.abs(diff) > 1.2 ? .35 : .7) : 0; return;
  }
  if (Math.abs(diff) > 2.3 && d < 260 && sp < 190) { c.throttle = -1; c.steer = -clamp(diff * 2, -1, 1); return; }
  c.throttle = Math.abs(diff) > 1.3 ? .5 : 1; c.steer = clamp(diff * 2.5, -1, 1);
  if (opt.ram && c.diff > 0 && c.nitro > .3 && Math.abs(diff) < .25 && d > 160 && d < 520) c.boost = true;
}
function botAI(c, dt) {
  const b = c.brain || (c.brain = { t: 0, wt: 0, stuck: 0, rev: 0, rs: 1, gx: c.x, gy: c.y, tgt: null, stop: false, ram: false, site: null, wx: c.x, wy: c.y, last: true });
  c.handbrake = false; c.boost = false;
  const B = BOMB;
  if (introT > 0 || state !== 'play' || B.st === 'boom' || B.st === 'end') { c.throttle = 0; c.steer = 0; c.handbrake = true; return; }
  b.t -= dt; b.wt -= dt;
  if (b.t <= 0) { b.t = [.45, .28, .18][c.diff | 0] + Math.random() * .12; botPlan(c, b); b.wt = 0; if (c.mod) botMod(c); }
  if (b.tgt && !b.tgt.dead) { const lead = Math.min(.5, Math.hypot(b.tgt.x - c.x, b.tgt.y - c.y) / 480) * (c.diff ? 1 : .5); b.gx = b.tgt.x + b.tgt.vx * lead; b.gy = b.tgt.y + b.tgt.vy * lead; }
  if (b.wt <= 0) { b.wt = .15; const w = botWay(c, b, b.gx, b.gy); b.wx = w[0]; b.wy = w[1]; b.last = w[2]; }
  botSteer(c, b.wx, b.wy, { dt, stop: b.stop && b.last, ram: b.ram && b.last });
  if (c.boost) c.nitro = Math.max(0, c.nitro - .85 * dt / (c.nitroEff || 1));
}
function botPlan(c, b) {
  const B = BOMB, t = c.team | 0, mine = B.sites[t], theirs = B.sites[1 - t], now = performance.now();
  const mates = cars.filter(o => o.isPlayer && !o.dead && o.team === t), foes = cars.filter(o => o.isPlayer && !o.dead && o.team !== t);
  const dist = (o, x, y) => Math.hypot(o.x - x, o.y - y), carrier = B.st === 'carried' ? cars.find(o => o.id === B.carrier) : null;
  const siteD = o => Math.min(...theirs.map(p => dist(o, p[0], p[1])));
  b.tgt = null; b.stop = false; b.ram = false;
  const close = foes.find(o => dist(o, c.x, c.y) < 140 && Math.abs(wrap(Math.atan2(o.y - c.y, o.x - c.x) - c.a)) < .5);
  if (carrier === c) {
    // choose a site: the one with fewer defenders near it (bots sometimes change their mind: a fake)
    const cur = b.site != null && theirs[b.site], far = !cur || dist(c, cur[0], cur[1]) > 450;
    if (b.site == null || (far && Math.random() < .05)) { const sc = theirs.map((p, i) => foes.filter(f => dist(f, p[0], p[1]) < 280).length * 400 + dist(c, p[0], p[1]) + Math.random() * 160); b.site = sc.indexOf(Math.min(...sc)); }
    const s = theirs[b.site] || theirs[0]; b.gx = s[0]; b.gy = s[1]; b.stop = dist(c, s[0], s[1]) < 220; b.ram = !b.stop;
    // under pressure with an open team-mate nearer a site: pass
    if (!(c.passCool > now) && foes.some(o => dist(o, c.x, c.y) < 150)) {
      const mate = mates.filter(o => o !== c && dist(o, c.x, c.y) > 90 && dist(o, c.x, c.y) < 480 && !foes.some(f => dist(f, o.x, o.y) < 110)).sort((p, q) => siteD(p) - siteD(q))[0];
      if (mate && siteD(mate) < siteD(c) - 60) { c.passCool = now + 2500; bombPass(c, mate); }
    }
    return;
  }
  const hurt = (c.lost | 0) >= 3, kit = (c.lost | 0) >= 2 && pickups.find(p => p.k === 'wrench' && dist(c, p.x, p.y) < 560);
  if (kit && !(carrier && carrier.team !== t && nearSite(t, carrier.x, carrier.y)[1] < 320)) { b.gx = kit.x; b.gy = kit.y; return; } // patch up first unless our site is about to go
  if (B.st === 'ground' || B.st === 'fall' || B.st === 'air') {
    const bx = B.st === 'air' && B.air ? B.air.tx : B.x, by = B.st === 'air' && B.air ? B.air.ty : B.y;
    const rank = mates.slice().sort((p, q) => dist(p, bx, by) - dist(q, bx, by)).indexOf(c);
    if (rank <= 1) { b.gx = bx; b.gy = by; b.ram = true; return; }
    const near = foes.filter(o => dist(o, bx, by) < 260).sort((p, q) => dist(p, bx, by) - dist(q, bx, by))[0];
    if (near || close) { b.tgt = near || close; b.ram = true; return; }
    const ms = mine[nearSite(t, bx, by)[0]]; b.gx = (bx + ms[0]) / 2; b.gy = (by + ms[1]) / 2; return;
  }
  if (carrier && carrier.team === t) { // escort: hit whoever is closing in, otherwise get open in a lane ahead for a pass
    const thr = foes.filter(o => dist(o, carrier.x, carrier.y) < 380).sort((p, q) => dist(p, carrier.x, carrier.y) - dist(q, carrier.x, carrier.y))[0];
    if (thr || close) { b.tgt = thr || close; b.ram = true; return; }
    const ts = theirs[(carrier.brain && carrier.brain.site) != null ? carrier.brain.site : nearSite(1 - t, carrier.x, carrier.y)[0]] || theirs[0];
    b.gx = carrier.x + (ts[0] - carrier.x) * .5; b.gy = clamp(carrier.y + (ts[1] - carrier.y) * .5 + (c.slot % 2 ? 150 : -150), 80, H - 80); return;
  }
  if (carrier && carrier.scrT > 0 && carrier.team !== t && carrier.smokeX != null) { b.gx = carrier.smokeX + rand(-170, 170); b.gy = carrier.smokeY + rand(-130, 130); return; } // lost in the smoke
  if (carrier) { // they have it: a keeper parks on the site they're heading for, everyone else hunts the carrier
    const [si, sd] = nearSite(t, carrier.x, carrier.y), keeper = mates.slice().sort((p, q) => dist(p, mine[si][0], mine[si][1]) - dist(q, mine[si][0], mine[si][1]))[0];
    if (keeper === c && mates.length > 1 && sd > 220) { const p = mine[si], a = Math.atan2(carrier.y - p[1], carrier.x - p[0]); b.gx = p[0] + Math.cos(a) * 75; b.gy = p[1] + Math.sin(a) * 75; b.stop = true; return; }
    b.tgt = carrier; b.ram = true; return;
  }
  // waiting for the drop: spread over the three lanes near the middle
  const lanes = arena && arena.drops ? arena.drops : [[W / 2, H / 2 - 120], [W / 2, H / 2], [W / 2, H / 2 + 120]], ln = lanes[(c.slot | 0) % lanes.length];
  b.gx = ln[0] + (t ? 170 : -170) * (hurt ? 1.8 : 1); b.gy = ln[1];
  if (close && !hurt) { b.tgt = close; b.ram = true; }
}
/* drawing (world space). Ground: sites + bomb marker under the cars; top: bomb on the carrier, in the air, plant progress */
function drawBombGround() {
  if (!bombOn()) return;
  const B = BOMB, now = performance.now() / 1000, carrier = B.st === 'carried' ? cars.find(o => o.id === B.carrier) : null;
  for (let t = 0; t < 2; t++) B.sites[t].forEach((p, i) => {
    const [x, y] = p, col = TEAM_COL[t], threat = carrier && carrier.team !== t && Math.hypot(carrier.x - x, carrier.y - y) < 260;
    ctx.save(); ctx.translate(x, y);
    const R = BOMB_R + 6;
    ctx.globalAlpha = threat ? .3 + .15 * Math.sin(now * 10) : .18; ctx.fillStyle = col; ctx.beginPath(); ctx.arc(0, 0, R, 0, 6.283); ctx.fill();
    ctx.globalAlpha = .9; ctx.lineWidth = 4; ctx.strokeStyle = col; ctx.beginPath(); ctx.arc(0, 0, R, 0, 6.283); ctx.stroke();
    ctx.globalAlpha = .55; ctx.lineWidth = 2; ctx.setLineDash([7, 6]); ctx.lineDashOffset = -now * 18; ctx.beginPath(); ctx.arc(0, 0, R + 9, 0, 6.283); ctx.stroke(); ctx.setLineDash([]);
    ctx.globalAlpha = .7; ctx.lineWidth = 2.5; for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2; ctx.beginPath(); ctx.moveTo(Math.cos(a) * (R - 12), Math.sin(a) * (R - 12)); ctx.lineTo(Math.cos(a) * (R - 3), Math.sin(a) * (R - 3)); ctx.stroke(); }
    if (B.sites[t].length > 1) { ctx.globalAlpha = .9; ctx.fillStyle = col; ctx.font = '900 20px system-ui,sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.save(); ctx.scale(1, 1 / TK); ctx.fillText('AB'[i], 0, 1); ctx.restore(); }
    else { ctx.beginPath(); ctx.arc(0, 0, 7, 0, 6.283); ctx.stroke(); }
    ctx.globalAlpha = .85; ctx.fillStyle = col; ctx.font = '900 13px system-ui,sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(siteName(t, i), 0, R + 22);
    if (carrier && carrier.team !== t && B.plant > 0 && B.site === i) { ctx.globalAlpha = 1; ctx.strokeStyle = '#ffb020'; ctx.lineWidth = 7; ctx.beginPath(); ctx.arc(0, 0, R + 2, -Math.PI / 2, -Math.PI / 2 + 6.283 * Math.min(1, B.plant / BOMB_PLANT)); ctx.stroke(); }
    ctx.restore();
  });
  if (B.st === 'fall' || B.st === 'ground') { // translucent amber ring where the bomb is
    const R = 40 + 4 * Math.sin(now * 5);
    ctx.save(); ctx.translate(B.x, B.y);
    ctx.globalAlpha = .16; ctx.fillStyle = '#ffb020'; ctx.beginPath(); ctx.arc(0, 0, R, 0, 6.283); ctx.fill();
    ctx.globalAlpha = .75; ctx.strokeStyle = '#ffb020'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 0, R, 0, 6.283); ctx.stroke();
    if (B.st === 'fall') { const k = clamp(1 - B.fall / 1.3, 0, 1); ctx.globalAlpha = .25 + .4 * k; ctx.fillStyle = '#000'; ctx.beginPath(); ctx.arc(0, 0, 5 + 9 * k, 0, 6.283); ctx.fill(); }
    ctx.restore();
    if (B.st === 'ground') drawBombSprite(B.x, B.y, 1, now);
  }
  if (B.st === 'air' && B.air) { // where the pass will land + the bomb's shadow
    ctx.save(); ctx.globalAlpha = .6; ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 2.5; ctx.setLineDash([6, 5]); ctx.beginPath(); ctx.arc(B.air.tx, B.air.ty, 30, 0, 6.283); ctx.stroke(); ctx.setLineDash([]);
    ctx.globalAlpha = .35; ctx.fillStyle = '#000'; ctx.beginPath(); ctx.arc(B.x, B.y, 7 + B.lift * .02, 0, 6.283); ctx.fill(); ctx.restore();
  }
  if (carrier && !carrier.dead) { ctx.save(); ctx.globalAlpha = .35 + .2 * Math.sin(now * 8); ctx.strokeStyle = '#ffb020'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(carrier.x, carrier.y, 36, 0, 6.283); ctx.stroke(); ctx.restore(); }
  ctx.globalAlpha = 1;
}
function drawBombSprite(x, y, s, now, lift) { // an upright bomb: drawn un-squashed against the camera tilt
  ctx.save(); ctx.translate(x, y - (lift || 0)); ctx.scale(s, s / TK);
  const r = 10;
  ctx.globalAlpha = .35; ctx.fillStyle = '#000'; ctx.beginPath(); ctx.ellipse(0, (lift || 0) * TK + 6, r, r * .45, 0, 0, 6.283); ctx.fill(); ctx.globalAlpha = 1;
  const g = ctx.createRadialGradient(-3, -4, 1, 0, 0, r); g.addColorStop(0, '#5b6270'); g.addColorStop(.5, '#22262d'); g.addColorStop(1, '#0b0c0f');
  const on = Math.floor(now * (BOMB.plant > 0 ? 9 : 3)) % 2, bim = elOk('bomb');
  if (bim) { ctx.drawImage(bim, -12, -17, 24, 28); ctx.fillStyle = on ? '#ff3b30' : '#7a1a14'; ctx.beginPath(); ctx.arc(.5, -16, 2.4, 0, 6.283); ctx.fill(); if (on) { ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(PUFF.red, -8.5, -25, 18, 18); ctx.globalCompositeOperation = 'source-over'; } ctx.restore(); return; }
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, r, 0, 6.283); ctx.fill();
  ctx.fillStyle = '#ffb020'; ctx.fillRect(-r, -2, r * 2, 4);
  ctx.fillStyle = '#3b3f47'; ctx.fillRect(-3.5, -r - 4, 7, 5);
  ctx.fillStyle = on ? '#ff3b30' : '#7a1a14'; ctx.beginPath(); ctx.arc(0, -r - 5, 2.6, 0, 6.283); ctx.fill();
  if (on) { ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(PUFF.red, -9, -r - 14, 18, 18); ctx.globalCompositeOperation = 'source-over'; }
  ctx.restore();
}
function drawBombTop() {
  if (!bombOn()) return;
  const B = BOMB, now = performance.now() / 1000;
  if (B.st === 'carried') { const c = cars.find(o => o.id === B.carrier); if (c && !c.dead) drawBombSprite(c.x, c.y, .9, now, 14 + 2 * Math.sin(now * 6)); }
  if (B.st === 'fall') { const k = clamp(B.fall / 1.3, 0, 1); drawBombSprite(B.x, B.y, 1 + k * .5, now, k * k * 420); }
  if (B.st === 'air') drawBombSprite(B.x, B.y, 1.1, now, B.lift);
}
function bombMarkers() { // a big floating bomb pin over the carrier (or the loose bomb) that is never hidden by cars
  if (!bombOn() || (state !== 'play' && state !== 'over')) return;
  const B = BOMB, now = performance.now() / 1000; let x, y, col = '#ffb020', me = false;
  if (B.st === 'carried') { const c = cars.find(o => o.id === B.carrier); if (!c || c.dead) return; if (c.scrT > 0 && player && player.team !== c.team) return; x = c.x; y = c.y; col = TEAM_COL[c.team | 0]; me = c === player; }
  else if (B.st === 'ground' || B.st === 'air') { x = B.x; y = B.y; } else return;
  const [sx, sy1] = w2s(x, y), sy0 = sy1 - (B.st === 'air' ? B.lift * ppu * TK : 0), bob = Math.sin(now * 5) * 3, sy = sy0 - 40 - 12 * ppu + bob, r = 19;
  ctx.save();
  const pulse = .5 + .5 * Math.sin(now * 7);
  ctx.globalAlpha = .35 + .25 * pulse; ctx.fillStyle = '#ffb020'; ctx.beginPath(); ctx.arc(sx, sy, r + 6 + 3 * pulse, 0, 6.283); ctx.fill(); ctx.globalAlpha = 1;
  ctx.fillStyle = 'rgba(12,14,18,.92)'; ctx.beginPath(); ctx.arc(sx, sy, r, 0, 6.283); ctx.fill();
  ctx.lineWidth = 4; ctx.strokeStyle = col; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(sx - 8, sy + r - 1); ctx.lineTo(sx + 8, sy + r - 1); ctx.lineTo(sx, sy + r + 10); ctx.closePath(); ctx.fillStyle = col; ctx.fill();
  const g = ctx.createRadialGradient(sx - 4, sy - 2, 1, sx, sy + 2, 11); g.addColorStop(0, '#6f7682'); g.addColorStop(1, '#0b0c0f');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(sx, sy + 2.5, 10.5, 0, 6.283); ctx.fill(); ctx.fillStyle = '#ffb020'; ctx.fillRect(sx - 10.5, sy + 1, 21, 3);
  ctx.fillStyle = '#3b3f47'; ctx.fillRect(sx - 3, sy - 11, 6, 5);
  ctx.fillStyle = Math.floor(now * (B.plant > 0 ? 9 : 3)) % 2 ? '#ff3b30' : '#ffd166'; ctx.beginPath(); ctx.arc(sx, sy - 12, 3, 0, 6.283); ctx.fill();
  if (B.plant > 0) { ctx.lineWidth = 4; ctx.strokeStyle = '#ffb020'; ctx.beginPath(); ctx.arc(sx, sy, r + 4, -Math.PI / 2, -Math.PI / 2 + 6.283 * Math.min(1, B.plant / BOMB_PLANT)); ctx.stroke(); }
  if (me) { ctx.font = '900 11px system-ui,sans-serif'; ctx.textAlign = 'center'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,.8)'; ctx.strokeText('YOU', sx, sy - r - 6); ctx.fillStyle = '#ffd166'; ctx.fillText('YOU', sx, sy - r - 6); }
  ctx.restore();
}
function bombHud() {
  const el = $('bombMsg'); if (!el) return;
  let t = '', cls = '';
  const carryMe = bombOn() && state === 'play' && player && player.bomb && BOMB.st === 'carried';
  document.body.classList.toggle('carry', !!carryMe);
  if (bombOn() && state === 'play') {
    const B = BOMB, me = player, carrier = B.st === 'carried' ? cars.find(o => o.id === B.carrier) : null, two = B.sites[0].length > 1;
    if (B.st === 'wait') t = '💣 Bomb drops in ' + Math.max(1, Math.ceil(B.t)) + '...';
    else if (B.st === 'fall') t = '💣 Bomb incoming!';
    else if (B.st === 'air') { t = '💣 Bomb in the air - catch it!'; cls = 'hot'; }
    else if (B.st === 'ground') { t = '💣 The bomb is loose - grab it!'; cls = 'hot'; }
    else if (carrier) {
      const tc = carrier.team | 0;
      if (carrier === me) { t = B.plant > 0 ? '💣 PLANTING ' + siteName(1 - tc, B.site).split(' ').pop() + '... ' + Math.max(0, BOMB_PLANT - B.plant).toFixed(1) + 's - hold still!' : '💣 YOU HAVE THE BOMB - park in a ' + TEAM_NAME[1 - tc] + (two ? ' site (A or B)' : ' base') + (isTouch ? '' : ' · F to pass'); cls = 'me'; }
      else if (B.plant > 0) { t = '💣 ' + TEAM_NAME[tc] + ' IS PLANTING AT ' + siteName(1 - tc, B.site) + ' ' + Math.max(0, BOMB_PLANT - B.plant).toFixed(1) + 's'; cls = me && me.team !== tc ? 'alarm' : 'hot'; }
      else { t = '💣 ' + esc(carrier.pname || TEAM_NAME[tc]) + ' (' + TEAM_NAME[tc] + ') has the bomb'; cls = me && me.team !== tc ? 'alarm' : ''; }
      el.style.setProperty('--tc', TEAM_COL[tc]);
    } else if (B.st === 'boom') t = B.how === 'plant' ? '💥 Site destroyed! Next round...' : B.how === 'wipe' ? '💀 Team wrecked! Next round...' : B.how === 'time' ? '⏱ Time! Next round...' : 'Round over...';
  }
  if (el._t !== t) { el._t = t; el.innerHTML = t; el.style.display = t ? 'block' : 'none'; }
  if (el._c !== cls) { el._c = cls; el.className = cls; }
}
function bombArrows() { // off-screen pointers: the bomb (amber); when carrying, the enemy sites; when they carry, our threatened site
  if (!bombOn() || state !== 'play') return;
  const B = BOMB, list = [], mt = player ? player.team | 0 : 0, two = B.sites[0].length > 1;
  if (B.st === 'ground' || B.st === 'fall' || B.st === 'air' || (B.st === 'carried' && B.carrier !== (player && player.id))) list.push([B.x, B.y, '#ffb020', '💣']);
  if (player && player.bomb) B.sites[1 - mt].forEach((p, i) => list.push([p[0], p[1], TEAM_COL[1 - mt], two ? 'AB'[i] : '◎']));
  else if (B.st === 'carried') { const c = cars.find(o => o.id === B.carrier); if (c && c.team !== mt) { const [si] = nearSite(mt, c.x, c.y), p = B.sites[mt][si]; list.push([p[0], p[1], TEAM_COL[mt], two ? 'AB'[si] : '◎']); } }
  const m = 34, cx = innerWidth / 2, cy = innerHeight / 2;
  for (const [x, y, col, ic] of list) {
    const [sx, sy] = w2s(x, y); if (sx > 0 && sx < innerWidth && sy > 0 && sy < innerHeight) continue;
    const ang = Math.atan2(sy - cy, sx - cx), ca = Math.cos(ang), sa = Math.sin(ang);
    const t = Math.min((innerWidth / 2 - m) / Math.max(.001, Math.abs(ca)), (innerHeight / 2 - m) / Math.max(.001, Math.abs(sa)));
    const ex = cx + ca * t, ey = cy + sa * t;
    ctx.save(); ctx.translate(ex, ey);
    ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.beginPath(); ctx.arc(0, 0, 15, 0, 6.283); ctx.fill(); ctx.strokeStyle = col; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.rotate(ang); ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(23, 0); ctx.lineTo(15, -6); ctx.lineTo(15, 6); ctx.closePath(); ctx.fill(); ctx.rotate(-ang);
    ctx.font = '900 14px system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = col; ctx.fillText(ic, 0, 1);
    ctx.restore();
  }
}
