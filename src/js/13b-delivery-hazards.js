/* ---------- Delivery hazards: road works, pedestrians, cops, traffic jams ---------- */
var DRH = { boxes: [], peds: [], siren: 0 };
// the painted zebras (found in the ground art): [x0, y0, x1, y1, stripes run across x (1) or y (0)]
const DR_ZEBRA = [[194,650,237,776,1],[194,1420,237,1546,1],[984,650,1027,776,1],[984,1420,1027,1546,1],[1040,194,1165,237,0],[1040,594,1165,637,0],[1040,793,1165,836,0],[1040,1363,1165,1407,0],[1040,1564,1165,1607,0],[1040,1964,1165,2007,0],[1184,650,1227,776,1],[1184,1420,1226,1546,1],[2074,650,2117,776,1],[2074,1420,2117,1546,1],[2130,194,2256,237,0],[2130,594,2256,637,0],[2130,793,2255,836,0],[2130,1363,2256,1407,0],[2130,1564,2256,1607,0],[2158,1964,2256,2007,0],[2274,650,2317,776,1],[2274,1420,2317,1546,1],[3064,650,3107,776,1],[3064,1420,3107,1546,1]];
const drOnRoute = (x, y, line, m) => { for (let i = 0; i + 1 < line.length; i++) { const a = line[i], b = line[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy || 1, t = clamp(((x - a[0]) * dx + (y - a[1]) * dy) / l2, 0, 1); if (Math.hypot(a[0] + dx * t - x, a[1] + dy * t - y) < m) return true; } return false; };
function drHazSpec(spec, rnd, segs) { // jams and pedestrian crossings, chosen once per level (seeded)
  const lv = spec.lv, [dx, dy] = zc(DR_DEPOT.zone), stops = spec.stops;
  // a rough route through the stops (before jams) so hazards land where you'll drive
  const o = drOrder(stops), line = drLine(o.order);
  const used = spec.blocks.map(b => b.seg), free = s => !used.includes(s) && !DR_ADDR.some(a => drBoxHits(s.h ? [s.a, s.c0, s.b, s.c1] : [s.c0, s.a, s.c1, s.b], a.zone, 60));
  // jams: a queue of stopped cars in one lane of a road the route uses
  const cand = drShuffle(segs.filter(free), rnd).sort((a, b) => { const on = s => { const m = (s.a + s.b) / 2, mc = (s.c0 + s.c1) / 2; return drOnRoute(s.h ? m : mc, s.h ? mc : m, line, 120) ? 0 : 1; }; return on(a) - on(b); });
  for (const s of cand) {
    if (spec.jams.length >= lv.jams) break;
    const mid = (s.a + s.b) / 2, mc = (s.c0 + s.c1) / 2; if (Math.hypot((s.h ? mid : mc) - dx, (s.h ? mc : mid) - dy) < 450) continue;
    const dir = rnd() < .5 ? 1 : -1, n = 4 + ((rnd() * 3) | 0), lane = mc + (s.h ? dir : -dir) * 36, head = dir > 0 ? s.b - 70 : s.a + 70, cs = [];
    for (let i = 0; i < n; i++) { const p = head - dir * i * 64; if (p < s.a + 40 || p > s.b - 40) break; cs.push(s.h ? [p, lane, dir > 0 ? 0 : Math.PI] : [lane, p, dir > 0 ? Math.PI / 2 : -Math.PI / 2]); }
    if (cs.length < 3) continue;
    const ps = cs.map(c => s.h ? c[0] : c[1]), lo = Math.min(...ps) - 30, hi = Math.max(...ps) + 30, l0 = Math.min(lane, mc) - (lane < mc ? 36 : -6), l1 = Math.max(lane, mc) + (lane > mc ? 36 : -6);
    const box = s.h ? [lo, Math.min(l0, l1), hi, Math.max(l0, l1)] : [Math.min(l0, l1), lo, Math.max(l0, l1), hi];
    spec.jams.push({ seg: s, cars: cs, box }); used.push(s);
  }
  // crossings: people walk across the painted zebras
  const cws = DR_ZEBRA.map(([x0, y0, x1, y1, o]) => o ? { x0: (x0 + x1) / 2, y0: y0 - 12, x1: (x0 + x1) / 2, y1: y1 + 12 } : { x0: x0 - 12, y0: (y0 + y1) / 2, x1: x1 + 12, y1: (y0 + y1) / 2 });
  const nearR = cws.filter(c => drOnRoute((c.x0 + c.x1) / 2, (c.y0 + c.y1) / 2, line, 140)), farR = cws.filter(c => !nearR.includes(c));
  const pick = drShuffle(nearR, rnd).concat(drShuffle(farR, rnd)).filter(c => Math.hypot((c.x0 + c.x1) / 2 - dx, (c.y0 + c.y1) / 2 - dy) > 300 && !spec.blocks.some(b => drBoxHits(b, [Math.min(c.x0, c.x1), Math.min(c.y0, c.y1), Math.max(c.x0, c.x1), Math.max(c.y0, c.y1)], 30)));
  spec.peds = pick.slice(0, lv.peds).map(c => ({ cw: c, t: rnd(), dir: rnd() < .5 ? 1 : -1, spd: 34 + rnd() * 16, col: ['#e63946', '#2a9d8f', '#f4a261', '#4da3ff', '#c77dff', '#ffd166', '#7ae582', '#f78fb3'][(rnd() * 8) | 0], skin: ['#f1c27d', '#c68642', '#8d5524', '#e0ac69', '#ffdbac'][(rnd() * 5) | 0] }));
}
// ---- closures live in the world as solid boxes while the level runs ----
function drHazStop() {
  if (!DRH) return;
  if (!FDM || !DRH.boxes.length) { DRH.boxes = []; return; }
  for (const b of DRH.boxes) { const i = FDM.boxes.indexOf(b); if (i >= 0) FDM.boxes.splice(i, 1); for (const cell of FDG.grid) { const k = cell.indexOf(b); if (k >= 0) cell.splice(k, 1); } }
  DRH.boxes = []; DRH.peds = [];
}
function drHazStart(spec) {
  drHazStop(); drGraph(spec.obst);
  const ny = FDG.grid.length / FDG.nx;
  for (const s of spec.blocks) { const b = [s[0], s[1], s[2], s[3], 1, 0]; b.closure = true; FDM.boxes.push(b); DRH.boxes.push(b);
    for (let gy = Math.max(0, Math.floor((b[1] - 30) / FDG.cell)); gy <= Math.min(ny - 1, Math.floor((b[3] + 30) / FDG.cell)); gy++) for (let gx = Math.max(0, Math.floor((b[0] - 30) / FDG.cell)); gx <= Math.min(FDG.nx - 1, Math.floor((b[2] + 30) / FDG.cell)); gx++) FDG.grid[gy * FDG.nx + gx].push(b); }
  DR_ROAD.sig = null; drRoadGraph();
}
const drNearJam = (x, y) => DR.spec && DR.spec.jams.some(j => drBoxHits(j.box, [x, y, x, y], 140));
function drHazSpawn(spec) {
  const pool = ['cruiser', 'hauler', 'bruiser', 'drifter', 'dart', 'cruiser'];
  spec.jams.forEach((j, ji) => j.cars.forEach(([x, y, a], i) => {
    const c = makeCar(x, y, a, PLAYER_COL, true, 1); applyCar(c, CAR_BY_ID[i === 0 ? 'hauler' : pool[(i + ji) % pool.length]]); if (i === 0) { c.styleId = 'garbage'; c.col = ['#2a9d8f', '#1d6f65', '#5ec4b8']; c._key = ''; } else if (i % 3 === 2) { const v = DR_CIVIC[(i + ji) % DR_CIVIC.length]; c.styleId = v[0]; c.col = v[1]; c._key = ''; }
    Object.assign(c, { bot: true, traffic: true, jam: true, head: i === 0, pid: 'jm' + ji + '_' + i, pname: '', lay: 'g', mass: c.mass * 2.2, accel: 300, maxSpeed: 200, turnRate: 2.4, tb: { path: null, pi: 0, goal: -1, stuck: 0, rev: 0, rs: 1, wait: 0 }, mad: 0, honkT: 1 + Math.random() * 4 });
    cars.push(c);
  }));
  // cops: patrol the roads away from the depot, chase when you come close
  drRoadGraph(); const used = cars.map(c => [c.x, c.y]), tune = player ? { accel: player.accel * 1.15, maxSpeed: player.maxSpeed * .97, turnRate: player.turnRate * 1.08 } : {};
  for (let i = 0; i < spec.cops; i++) {
    let node = -1;
    for (let k = 0; k < 60; k++) { const n = DR_ROAD.list[(Math.random() * DR_ROAD.list.length) | 0], p = FDM.nodes[n]; if (Math.hypot(p[0] - DR_DEPOT.spawn[0], p[1] - DR_DEPOT.spawn[1]) < 700 || used.some(u => Math.hypot(u[0] - p[0], u[1] - p[1]) < 300)) continue; node = n; break; }
    if (node < 0) continue; const p = FDM.nodes[node]; used.push(p);
    const c = makeCar(p[0], p[1], Math.random() * 6.28, PLAYER_COL, true, 1); applyCar(c, CAR_BY_ID.dart); c.styleId = 'police'; c.col = ['#f2f4f7', '#c9ced6', '#ffffff']; c._key = '';
    Object.assign(c, { bot: true, traffic: true, cop: true, police: true, pid: 'cop' + i, pname: '', lay: 'g', accel: 380, maxSpeed: 230, turnRate: 2.6, cruise: 160, chaseTune: tune, chase: 0, cool: 6, spot: 0, hold: 0, tb: { path: null, pi: 0, goal: -1, stuck: 0, rev: 0, rs: 1, wait: 0 }, mad: 0, honkT: 0 });
    cars.push(c);
  }
  DRH.peds = spec.peds.map(p => Object.assign({}, p, { st: 'walk', wait: 0, ph: Math.random() * 6, hitT: 0, vx: 0, vy: 0, dx: 0, dy: 0, downT: 0 }));
}
// ---- pedestrians ----
const pedPos = p => { const c = p.cw; return [c.x0 + (c.x1 - c.x0) * p.t + p.dx, c.y0 + (c.y1 - c.y0) * p.t + p.dy]; };
function drPedAhead(c, dist, lat) { // traffic: someone on the crossing in front of me?
  const fx = Math.cos(c.a), fy = Math.sin(c.a);
  for (const p of DRH.peds) { if (p.st === 'wait' && (p.t <= 0 || p.t >= 1)) continue; const [x, y] = pedPos(p), rx = x - c.x, ry = y - c.y, ah = rx * fx + ry * fy; if (ah > 0 && ah < dist && Math.abs(-rx * fy + ry * fx) < lat) return true; }
  return false;
}
function drPedTick(dt) {
  const me = player, sp = me ? Math.hypot(me.vx, me.vy) : 0;
  for (const p of DRH.peds) {
    p.hitT = Math.max(0, p.hitT - dt);
    const len = Math.hypot(p.cw.x1 - p.cw.x0, p.cw.y1 - p.cw.y0) || 1, [x, y] = pedPos(p);
    if (p.st === 'down') { p.dx += p.vx * dt; p.dy += p.vy * dt; const k = Math.exp(-5 * dt); p.vx *= k; p.vy *= k; p.downT -= dt; if (p.downT <= 0) { p.st = 'walk'; addText(x, y - 26, 'HEY!', '#ffd166'); } continue; }
    // ease back onto the crossing after a tumble
    p.dx *= Math.exp(-1.5 * dt); p.dy *= Math.exp(-1.5 * dt);
    let k = 1; p.alert = false;
    if (me && !me.dead && sp > 90 && p.t > 0 && p.t < 1) { const rx = x - me.x, ry = y - me.y, d = Math.hypot(rx, ry); if (d < 170 && (rx * me.vx + ry * me.vy) > 0) { k = 2.3; p.alert = true; } }
    if (p.st === 'wait') { p.wait -= dt; if (p.wait <= 0) { p.st = 'walk'; p.dir = p.t >= 1 ? -1 : 1; } }
    else { p.t += p.dir * p.spd * k / len * dt; p.ph += dt * p.spd * k * .22; if (p.t <= 0 || p.t >= 1) { p.t = clamp(p.t, 0, 1); p.st = 'wait'; p.wait = 1.2 + Math.random() * 3.5; } }
    // clipped by the player: a comic tumble, a few seconds on the clock
    if (me && !me.dead && p.hitT <= 0 && sp > 45 && fdH(me) < .3) { const [lx, ly] = toLocal(me, x, y); if (Math.abs(lx) < L / 2 + 9 && Math.abs(ly) < WD / 2 + 10) {
      const side = ly >= 0 ? 1 : -1, rxv = -Math.sin(me.a) * side, ryv = Math.cos(me.a) * side;
      p.st = 'down'; p.downT = 2.2; p.hitT = 4; p.vx = rxv * 220 + me.vx * .25; p.vy = ryv * 220 + me.vy * .25; p.spin = side;
      DR.peds = (DR.peds | 0) + 1; drFine(DRC.pedFine, x, y, '🚶 WATCH IT!'); ring(x, y, 30, '#ffd166', .35, 4); beep(520, .07); setTimeout(() => beep(420, .09), 90); hap('hit');
      me.vx *= .82; me.vy *= .82;
    } }
  }
}
// ---- cops ----
function drCopAI(c, dt) { // true = handled here; false = patrol the roads like traffic
  const me = player; c.cool = Math.max(0, c.cool - dt);
  if (c.hold > 0) { c.hold -= dt; c.throttle = 0; c.steer = 0; c.handbrake = true; if (c.hold <= 0) { c.cool = 9; c.chase = 0; c.tb.path = null; emote(c, 'cool'); } return true; }
  if (!me || me.dead || DR.phase !== 'drive') { c.chase = 0; return false; }
  const d = Math.hypot(me.x - c.x, me.y - c.y), sees = d < 360 && fdH(me) < .3 && fdLosAll(c.x, c.y, me.x, me.y), sp = Math.hypot(me.vx, me.vy);
  if (c.chase <= 0 && c.cool <= 0 && sees && sp > 140 && !(me.bustT > 0)) { c.chase = 7; addText(c.x, c.y - 40, '🚨 PULL OVER!', '#9ad1ff', true); hap('alert'); beep(880, .1); }
  if (c.chase <= 0) return false;
  c.chase -= dt; if (sees || d < 260) c.chase = Math.max(c.chase, 2.5);
  if (c.chase <= 0 || me.bustT > 0) { c.chase = 0; c.tb.path = null; return false; }
  Object.assign(c, c.chaseTune || {});
  const lead = clamp(d / 600, .1, .5), tx = me.x + me.vx * lead, ty = me.y + me.vy * lead;
  c.tb.cruise = 0; hrBotSteer(c, c.tb, tx, ty, dt); c.throttle = Math.max(c.throttle, .9);
  return true;
}
function drCopTick(dt) {
  const me = player; if (!me || me.dead) return;
  let near = 1e9;
  for (const c of cars) { if (!c.cop || c.dead) continue;
    if (c.chase <= 0 && !c.hold) { c.accel = 380; c.maxSpeed = 230; c.turnRate = 2.6; }
    if (c.chase > 0) near = Math.min(near, Math.hypot(me.x - c.x, me.y - c.y));
    if (c.chase > 0 && !(me.bustT > 0) && Math.hypot(me.x - c.x, me.y - c.y) < 70 && sat(c, me)) { // caught
      me.bustT = DRC.bustHold; c.hold = DRC.bustHold + .6; c.chase = 0; DR.busts = (DR.busts | 0) + 1; DR.fines += DRC.bustHold;
      banner('🚔 PULLED OVER', 'Held for ' + DRC.bustHold + ' s', 1400); hap('big'); thud(.25, 90);
    }
  }
  DRH.siren -= dt; if (near < 900 && DRH.siren <= 0) { DRH.siren = .32; DRH.hi = !DRH.hi; beep(DRH.hi ? 760 : 590, .1, .06 * clamp(1 - near / 900, .2, 1)); }
}
function drHazTick(dt) { if (!(DEV_BUILD && window.__drPedsOff)) drPedTick(dt); drCopTick(dt); }
// ---- the player's car: held while pulled over; a dev-only autopilot that drives the ideal line ----
function drCtl(c, dt) {
  if (c.bustT > 0) { c.bustT -= dt; c.throttle = 0; c.steer = 0; c.boost = false; c.wantNos = false; c.handbrake = false; c.dBrake = true; return; }
  if (DEV_BUILD && window.__drAuto && DR.phase === 'drive') drAuto(c, dt);
}
function drAuto(c, dt) {
  const A = DRH.auto && DRH.auto.spec === DR.spec ? DRH.auto : (DRH.auto = { spec: DR.spec, pr: drProfile(DR.spec.line, { accel: c.accel, maxSpeed: c.maxSpeed, turnRate: c.turnRate }), i: 0, stuck: 0, rev: 0 });
  const P = A.pr.P, V = A.pr.v, sp = Math.hypot(c.vx, c.vy);
  let bi = A.i, bd = 1e9; for (let i = A.i; i < Math.min(P.length, A.i + 40); i++) { const d = Math.hypot(P[i][0] - c.x, P[i][1] - c.y); if (d < bd) { bd = d; bi = i; } }
  // never skip a stop: don't run past a v=0 point until it's been dropped
  if (!A.z) A.z = V.map((v, i) => i > 0 && v === 0 ? i : -1).filter(i => i > 0);
  const stopIdx = A.z[DR.done] ?? -1; A.i = stopIdx >= 0 ? Math.min(bi, stopIdx) : bi;
  if (DR.inZone && sp < 110) { c.throttle = 0; c.dBrake = true; return; }
  const look = Math.min(P.length - 1, bi + Math.round((45 + sp * .3) / 8)), ti = stopIdx >= 0 ? Math.min(look, stopIdx) : look;
  const vt = Math.min(...V.slice(bi, Math.min(V.length, bi + Math.round((25 + sp * .35) / 8)) + 1));
  A.tb = A.tb || { path: null, pi: 0, goal: -1, stuck: 0, rev: 0, rs: 1, wait: 0 }; A.tb.cruise = Math.max(45, vt);
  c.throttle = A.thr || 0; hrBotSteer(c, A.tb, P[ti][0], P[ti][1], dt); c.handbrake = false; A.thr = c.throttle;
}
// ---- drawing ----
function drHazDrawGround() {
  const t = performance.now() / 1000;
  for (const b of DRH.boxes) { // ROAD CLOSED: striped boards, lamps, cones on both approaches
    const hz = b[2] - b[0] < b[3] - b[1], cx = (b[0] + b[2]) / 2, cy = (b[1] + b[3]) / 2, len = hz ? b[3] - b[1] : b[2] - b[0];
    ctx.save(); ctx.translate(cx, cy); if (!hz) ctx.rotate(Math.PI / 2);
    ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillRect(-9, -len / 2 + 4, 22, len);
    ctx.fillStyle = '#5b3a1e'; ctx.fillRect(-12, -len / 2, 24, len);                                             // dug-up strip
    for (let y = -len / 2; y < len / 2; y += 14) { ctx.fillStyle = ((y / 14) | 0) % 2 ? '#fff' : '#e63946'; ctx.fillRect(-4, y, 8, Math.min(14, len / 2 - y)); }
    ctx.strokeStyle = '#222'; ctx.lineWidth = 1.5; ctx.strokeRect(-4, -len / 2, 8, len);
    for (let y = -len / 2 + 14; y < len / 2 - 6; y += 34) { const on = ((t * 3 + y * .05) | 0) % 2; ctx.fillStyle = on ? '#ffb703' : '#7a5600'; ctx.beginPath(); ctx.arc(0, y, 3.4, 0, 6.283); ctx.fill(); if (on) { ctx.globalAlpha = .35; ctx.beginPath(); ctx.arc(0, y, 9, 0, 6.283); ctx.fill(); ctx.globalAlpha = 1; } }
    for (const sx of [-26, 26]) for (let y = -len / 2 + 18; y < len / 2 - 8; y += 32) { ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.arc(sx + 2, y + 2, 6.5, 0, 6.283); ctx.fill(); ctx.fillStyle = '#ff7b00'; ctx.beginPath(); ctx.arc(sx, y, 6.5, 0, 6.283); ctx.fill(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(sx, y, 3.6, 0, 6.283); ctx.fill(); ctx.fillStyle = '#ff7b00'; ctx.beginPath(); ctx.arc(sx, y, 1.8, 0, 6.283); ctx.fill(); }
    ctx.restore();
    ctx.save(); ctx.translate(cx, cy); ctx.scale(1, 1 / TK); ctx.font = '900 13px system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const w = ctx.measureText('ROAD CLOSED').width + 14; ctx.fillStyle = '#ffd166'; drRR(-w / 2, -11, w, 22, 5); ctx.fill(); ctx.strokeStyle = '#1a1a1a'; ctx.lineWidth = 2; ctx.stroke(); ctx.fillStyle = '#1a1a1a'; ctx.fillText('ROAD CLOSED', 0, 1); ctx.restore();
  }
  for (const p of DRH.peds) drDrawPed(p, t);
}
function drDrawPed(p, t) {
  const [x, y] = pedPos(p), c = p.cw, walkA = Math.atan2((c.y1 - c.y0) * p.dir, (c.x1 - c.x0) * p.dir);
  ctx.save(); ctx.translate(x, y); ctx.scale(1.75, 1.75 / TK);
  ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.ellipse(2, 3, 8, 6, 0, 0, 6.283); ctx.fill();
  if (p.st === 'down') { // sat on the road, seeing stars
    ctx.rotate(walkA + (p.spin || 1) * 1.2); ctx.fillStyle = '#2b2d33'; ctx.fillRect(-2, -6, 11, 4); ctx.fillRect(-2, 2, 11, 4);
    ctx.fillStyle = p.col; ctx.beginPath(); ctx.ellipse(-2, 0, 5, 7, 0, 0, 6.283); ctx.fill(); ctx.fillStyle = p.skin; ctx.beginPath(); ctx.arc(-8, 0, 4.2, 0, 6.283); ctx.fill();
    ctx.rotate(-(walkA + (p.spin || 1) * 1.2)); ctx.font = '13px system-ui'; ctx.textAlign = 'center'; ctx.fillText('💫', 0, -16 + Math.sin(t * 6) * 2);
    ctx.restore(); return;
  }
  ctx.rotate(walkA); const sw = p.st === 'walk' ? Math.sin(p.ph) * 4 : 0;
  ctx.fillStyle = '#2b2d33'; ctx.fillRect(-2 + sw, -4.5, 6, 3.2); ctx.fillRect(-2 - sw, 1.3, 6, 3.2);           // feet
  ctx.fillStyle = p.col; ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.ellipse(0, 0, 4.4, 7.5, 0, 0, 6.283); ctx.fill(); ctx.stroke();   // shoulders
  ctx.fillStyle = p.skin; ctx.beginPath(); ctx.arc(1 - sw * .5, -8.2, 2.2, 0, 6.283); ctx.arc(1 + sw * .5, 8.2, 2.2, 0, 6.283); ctx.fill();   // hands
  ctx.beginPath(); ctx.arc(.5, 0, 3.9, 0, 6.283); ctx.fill(); ctx.fillStyle = 'rgba(40,24,10,.75)'; ctx.beginPath(); ctx.arc(-.6, 0, 3.4, 1.6, 4.7); ctx.fill();   // head + hair
  ctx.rotate(-walkA);
  if (p.alert) { ctx.font = '900 14px system-ui'; ctx.textAlign = 'center'; ctx.lineWidth = 3; ctx.strokeStyle = '#000'; ctx.strokeText('!', 0, -15); ctx.fillStyle = '#ffd166'; ctx.fillText('!', 0, -15); }
  ctx.restore();
}
function drHazDrawTop(t) { // cop light bars, hazard blinkers on the broken-down truck, brake lights in the queue
  const on = (t * 4 | 0) % 2;
  for (const c of cars) { if (c.dead) continue;
    if (c.cop) { const h = FD_LIFT * fdH(c), fx = Math.cos(c.a), fy = Math.sin(c.a), rx = -fy, ry = fx, lit = c.chase > 0 || c.hold > 0, r = lit ? 6 : 3.5;
      for (const s of [-1, 1]) { const blue = (s > 0) === !!on; ctx.fillStyle = lit ? (blue ? 'rgba(70,130,255,.95)' : 'rgba(255,60,60,.95)') : (s > 0 ? 'rgba(70,130,255,.6)' : 'rgba(255,60,60,.6)'); ctx.beginPath(); ctx.arc(c.x - fx * 2 + rx * s * 6, c.y - h - fy * 2 + ry * s * 6, r, 0, 6.283); ctx.fill();
        if (lit && blue) { ctx.globalAlpha = .25; ctx.beginPath(); ctx.arc(c.x + rx * s * 6, c.y - h + ry * s * 6, 22, 0, 6.283); ctx.fill(); ctx.globalAlpha = 1; } } }
    else if (c.jam) { const fx = Math.cos(c.a), fy = Math.sin(c.a), rx = -fy, ry = fx, hl = (c.cL || L) / 2 - 3, hw = (c.cW || WD) / 2 - 3;
      if (c.head) { if (on) { ctx.fillStyle = 'rgba(255,183,3,.95)'; for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { ctx.beginPath(); ctx.arc(c.x + fx * hl * a + rx * hw * b, c.y + fy * hl * a + ry * hw * b, 4, 0, 6.283); ctx.fill(); } } }
      else { ctx.fillStyle = 'rgba(255,40,40,.85)'; for (const b of [1, -1]) { ctx.beginPath(); ctx.arc(c.x - fx * hl + rx * hw * b, c.y - fy * hl + ry * hw * b, 3, 0, 6.283); ctx.fill(); } } }
  }
}
