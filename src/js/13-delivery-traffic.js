/* ---------- traffic: follows the roads; most just honk, a few bite back ---------- */
const DR_ROAD = { adj: null };
function drRoadGraph() {
  if (DR_ROAD.adj) return;
  const onRoad = n => n[2] === 'g' && FDM.roads.some(r => inRect(n[0], n[1], [r[0] + 18, r[1] + 18, r[2] - 18, r[3] - 18]));
  DR_ROAD.ok = FDM.nodes.map(onRoad); DR_ROAD.adj = FDM.nodes.map(() => []);
  for (const [a, b] of FDM.edges) if (DR_ROAD.ok[a] && DR_ROAD.ok[b]) { const d = Math.hypot(FDM.nodes[a][0] - FDM.nodes[b][0], FDM.nodes[a][1] - FDM.nodes[b][1]); DR_ROAD.adj[a].push([b, d]); DR_ROAD.adj[b].push([a, d]); }
  DR_ROAD.list = FDM.nodes.map((n, i) => i).filter(i => DR_ROAD.ok[i] && DR_ROAD.adj[i].length);
}
function drRoadPath(a, b) { const keep = FDNAV.adj; FDNAV.adj = DR_ROAD.adj; try { return fdPath(a, b); } finally { FDNAV.adj = keep; } }
const DR_TRAFFIC = ['cruiser', 'hauler', 'dart', 'bruiser', 'drifter', 'hauler', 'cruiser'];
function drSpawnTraffic(L) { // tops traffic up to the level's count (never removes cars mid-run)
  drRoadGraph();
  const lv = drLevel(L || 1), have = cars.filter(c => c.traffic), n = lv.traffic, used = cars.filter(c => !c.dead).map(c => [c.x, c.y]);
  let nRet = have.filter(c => c.retal).length; const wantRet = Math.round(n * lv.retal);
  for (let i = have.length; i < n; i++) {
    let node = -1;
    for (let k = 0; k < 40; k++) { const c = DR_ROAD.list[(Math.random() * DR_ROAD.list.length) | 0], p = FDM.nodes[c]; if (Math.hypot(p[0] - DR_DEPOT.spawn[0], p[1] - DR_DEPOT.spawn[1]) < 450 || used.some(u => Math.hypot(u[0] - p[0], u[1] - p[1]) < 220)) continue; node = c; break; }
    if (node < 0) continue; const p = FDM.nodes[node]; used.push(p);
    const retal = nRet < wantRet, police = retal && nRet % 2 === 0; if (retal) nRet++;
    const type = police ? 'dart' : retal ? (i % 3 ? 'fortress' : 'rocket') : DR_TRAFFIC[i % DR_TRAFFIC.length];
    const c = makeCar(p[0], p[1], Math.random() * 6.28, PLAYER_COL, true, 1); applyCar(c, CAR_BY_ID[type] || CAR_BY_ID.cruiser);
    Object.assign(c, { bot: true, traffic: true, retal, police, pid: 'tr' + i, pname: '', accel: 380, maxSpeed: 230, turnRate: 2.5, cruise: 150 + Math.random() * 50, lay: 'g', tb: { path: null, pi: 0, goal: -1, stuck: 0, rev: 0, rs: 1, wait: 0 }, mad: 0, honkT: 0 });
    cars.push(c);
  }
}
function drTrafficAI(c, dt) {
  c.handbrake = false; c.boost = false;
  if (DR.phase === 'preview' || DR.phase === 'load' || state !== 'play') { c.throttle = 0; c.steer = 0; return; }
  const b = c.tb; c.honkT = Math.max(0, c.honkT - dt);
  if (c.mad > 0 && player && !player.dead) { // provoked: go after the player for a while
    c.mad -= dt; const lead = .35, tx = player.x + player.vx * lead, ty = player.y + player.vy * lead;
    hrBotSteer(c, b, tx, ty, dt); c.throttle = Math.max(c.throttle, .85); c.boost = c.nitro > .2 && Math.hypot(player.x - c.x, player.y - c.y) > 160;
    if (c.boost) c.nitro = Math.max(0, c.nitro - .6 * dt); if (c.mad <= 0) { b.path = null; emote(c, 'cool'); }
    return;
  }
  if (!b.path || b.pi >= b.path.length) {
    const start = fdNearest(c.x, c.y, 'g'), s2 = DR_ROAD.ok[start] ? start : DR_ROAD.list.reduce((m, i) => Math.hypot(FDM.nodes[i][0] - c.x, FDM.nodes[i][1] - c.y) < Math.hypot(FDM.nodes[m][0] - c.x, FDM.nodes[m][1] - c.y) ? i : m, DR_ROAD.list[0]);
    let goal = DR_ROAD.list[(Math.random() * DR_ROAD.list.length) | 0]; b.path = drRoadPath(s2, goal); b.pi = 0; if (!b.path) { b.path = null; c.throttle = 0; return; }
  }
  // follow the road, keeping to the right-hand side
  const P2 = b.path; let best = b.pi, bd = 1e9;
  for (let i = b.pi; i < Math.min(P2.length, b.pi + 6); i++) { const n = FDM.nodes[P2[i]], d = Math.hypot(n[0] - c.x, n[1] - c.y); if (d < bd) { bd = d; best = i; } }
  b.pi = bd < 70 ? best + 1 : best; if (b.pi >= P2.length) return;
  const k = Math.min(P2.length - 1, b.pi + 1), n0 = FDM.nodes[P2[b.pi]], n1 = FDM.nodes[P2[k]];
  let dx = n1[0] - n0[0], dy = n1[1] - n0[1]; const dl = Math.hypot(dx, dy) || 1; dx /= dl; dy /= dl;
  const tx = n0[0] - dy * 30, ty = n0[1] + dx * 30;
  // brake for anything close ahead
  const fx = Math.cos(c.a), fy = Math.sin(c.a); let blocked = false;
  for (const o of cars) { if (o === c || o.dead || Math.abs(fdH(o) - fdH(c)) > .3) continue; const rx = o.x - c.x, ry = o.y - c.y, ah = rx * fx + ry * fy, lat = Math.abs(-rx * fy + ry * fx); if (ah > 0 && ah < 105 && lat < 34) { blocked = true; break; } }
  b.cruise = c.cruise; hrBotSteer(c, b, tx, ty, dt);
  if (blocked) { c.throttle = Math.hypot(c.vx, c.vy) > 40 ? -.6 : 0; b.stuck = 0; b.wait += dt; if (b.wait > 4) { b.wait = 0; b.rev = .6; b.rs = Math.random() < .5 ? 1 : -1; } } else b.wait = 0;
}
function drBump(a, b, closing, atkA, atkB) { // traffic got hit: honk, glare, and maybe fight back
  const t = a.traffic ? a : b, o = t === a ? b : a, atk = t === a ? atkB : atkA;
  if (o !== player) return;
  if (t.honkT <= 0) { t.honkT = 1.2; beep(330, .12); setTimeout(() => beep(300, .12), 140); emote(t, 'rage'); }
  if (t.retal && atk > 95 && !(t.mad > 0)) { t.mad = 11; addText(t.x, t.y - 40, t.police ? '🚨 PULL OVER!' : 'YOU WANT SOME?', t.police ? '#9ad1ff' : '#ff9f9f'); }
}

/* ---------- drawing: curb zones + rooftop signs (always on, all addresses), kits, preview pins, HUD ---------- */
function drDrawWorld() {
  if (!drOn() || !FDI.ready) return;
  const pv = DR.phase === 'preview', active = new Set(DR.pk.filter(p => !p.done).map(p => p.a));
  ctx.save();
  for (const a of DR_ADDR) { // painted curb bay: same for every address, so it never gives the answer away
    const [x0, y0, x1, y1] = a.zone, lift = a.lay === 'u' ? FD_LIFT : 0;
    ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = 3; ctx.setLineDash([12, 8]); ctx.strokeRect(x0, y0 - lift, x1 - x0, y1 - y0); ctx.setLineDash([]);
    if (DR.stopAt === a && DR.stopT > 0 && !DR.latched) { ctx.fillStyle = 'rgba(255,209,102,.18)'; ctx.fillRect(x0, y0 - lift, x1 - x0, y1 - y0); }
  }
  // depot
  { const [x0, y0, x1, y1] = DR_DEPOT.zone; ctx.strokeStyle = DR.phase === 'return' ? 'rgba(122,229,130,.9)' : 'rgba(122,229,130,.45)'; ctx.lineWidth = 5; ctx.setLineDash([18, 10]); ctx.strokeRect(x0, y0, x1 - x0, y1 - y0); ctx.setLineDash([]); }
  for (const k of DR.kitsOn) { const s = 1 + Math.sin(k.t * 5) * .08; ctx.save(); ctx.translate(k.x, k.y); ctx.scale(s, s / TK); ctx.fillStyle = 'rgba(20,24,30,.85)'; ctx.beginPath(); ctx.arc(0, 0, 17, 0, 6.283); ctx.fill(); ctx.strokeStyle = '#7ae582'; ctx.lineWidth = 3; ctx.stroke(); ctx.font = '18px system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('🔧', 0, 1); ctx.restore(); }
  ctx.restore();
}
function drDrawSigns() { // over the buildings
  if (!drOn() || !FDI.ready) return;
  const big = DR.phase === 'preview' ? 1 / Math.max(.3, VIEW_K) : 1;
  ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  for (const a of DR_ADDR) { const [x, y] = a.sign; ctx.save(); ctx.translate(x, y - (a.lay === 'u' ? FD_LIFT : 0)); ctx.scale(big * .9, big * .9 / TK); ctx.fillStyle = 'rgba(16,18,24,.82)'; drRR(-22, -14, 44, 28, 8); ctx.fill(); ctx.font = '18px system-ui'; ctx.fillText(a.icon, 0, 1); ctx.restore(); }
  { const [x, y] = zc(DR_DEPOT.zone); ctx.save(); ctx.translate(x, y); ctx.scale(big, big / TK); ctx.fillStyle = 'rgba(16,40,24,.85)'; drRR(-48, -16, 96, 32, 9); ctx.fill(); ctx.fillStyle = '#7ae582'; ctx.font = '900 16px system-ui'; ctx.fillText('📦 DEPOT', 0, 1); ctx.restore(); }
  if (DR.phase === 'preview') for (const p of DR.pk) { // the one-time reveal: symbol + landmark on each address
    const [x, y] = zc(p.a.zone); ctx.save(); ctx.translate(x, y - (p.a.lay === 'u' ? FD_LIFT : 0)); ctx.scale(big, big / TK);
    ctx.strokeStyle = p.col; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(0, 0, 30, 0, 6.283); ctx.stroke();
    ctx.fillStyle = 'rgba(12,14,18,.92)'; drRR(-26, -86, 52, 44, 10); ctx.fill(); ctx.strokeStyle = p.col; ctx.lineWidth = 3; drRR(-26, -86, 52, 44, 10); ctx.stroke();
    ctx.fillStyle = p.col; ctx.font = '900 26px system-ui'; ctx.fillText(p.sym + (DR.pk.indexOf(p) + 1), 0, -63);
    ctx.font = '800 15px system-ui'; const w = ctx.measureText(p.a.name).width + 16; ctx.fillStyle = 'rgba(12,14,18,.88)'; drRR(-w / 2, -38, w, 24, 7); ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillText(p.a.name, 0, -25);
    ctx.restore();
  }
  ctx.restore();
}
function drRR(x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
function drDrawTraffic() { // police lights + a stop ring around the player
  if (!drOn()) return;
  const t = performance.now() / 1000;
  for (const c of cars) if (c.police && !c.dead) { const on = (t * 4 | 0) % 2; ctx.fillStyle = on ? 'rgba(80,140,255,.95)' : 'rgba(255,70,70,.95)'; ctx.beginPath(); ctx.arc(c.x, c.y, c.mad > 0 ? 7 : 4.5, 0, 6.283); ctx.fill(); }
  if (player && DR.stopT > 0 && !DR.latched) { const k = Math.min(1, DR.stopT / DRC.stop); ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(player.x, player.y - FD_LIFT * fdH(player), 40, -Math.PI / 2, -Math.PI / 2 + k * 6.283); ctx.stroke(); }
}
let drMiniT = 0;
function drHud(dt) {
  if (!drOn() || state !== 'play') { if (!$('drHud').classList.contains('hidden')) $('drHud').classList.add('hidden'); return; }
  $('drHud').classList.remove('hidden');
  const ph = DR.phase, me = player;
  $('drWave').textContent = 'LEVEL ' + Math.max(1, DR.wave);
  $('drTime').textContent = ph === 'preview' ? 'REMEMBER ' + Math.ceil(DR.t) : ph === 'load' ? 'LOADING' : ph === 'return' ? 'BACK TO DEPOT' : DR.timeLeft.toFixed(1) + ' s';
  $('drTime').className = ph === 'drive' && DR.timeLeft < 10 ? 'low' : '';
  $('drCash').textContent = '🔩 ' + DR.earn;
  $('drPk').innerHTML = DR.pk.filter(p => !p.done).map((p, i) => '<span style="--c:' + p.col + '">' + p.sym + (DR.pk.indexOf(p) + 1) + '</span>').join('') || (ph === 'return' ? '<i>empty</i>' : '');
  if (me) { $('drParts').innerHTML = PARTS.map(q => '<i class="' + (me.parts[q] ? 'ok' : '') + '"></i>').join(''); $('drNos').firstChild.style.width = Math.round((me.nitro || 0) * 100) + '%'; }
  const bar = $('drPrev'); bar.classList.toggle('hidden', ph !== 'preview'); if (ph === 'preview') bar.firstChild.style.width = (DR.t / (DR.prevT || DRC.preview) * 100) + '%';
  // a depot arrow only on the way back (no pins for addresses)
  const ar = $('drArrow'); ar.classList.toggle('hidden', ph !== 'return' || !me);
  if (ph === 'return' && me) { const [dx, dy] = zc(DR_DEPOT.zone), a = Math.atan2((dy - me.y) * TK, dx - me.x); ar.style.transform = 'translate(-50%,-50%) rotate(' + a + 'rad)'; }
}

if (typeof DEV_BUILD !== 'undefined' && DEV_BUILD) window.__dr = { DR, DRC, DR_ADDR, DR_DEPOT, startDelivery, drLevel, renderDrSheet, drRouteTime, drBatch, drSettle, get player() { return player; }, get cars() { return cars; }, get state() { return state; } };

if (typeof DEV_BUILD !== 'undefined' && DEV_BUILD) window.__hr = { HR, HRC, HRX, FDM, FDI, get cars() { return cars; }, get player() { return player; }, get state() { return state; }, fdSees, fdH, fdCover, fdLayer, startHideSP, hrEnd, hrStandings, get arena() { return arena.id; }, get W() { return W; }, setPos(c, x, y, a, lay) { Object.assign(c, { x, y, a, vx: 0, vy: 0, lay: lay || 'g', ramp: null }); }, near(x, y, l) { return fdNearest(x, y, l || 'g'); }, hrClue, hrTick, sat, collide, fdCollide, rampT, fdRampAt, fdClear, fdNearest, fdDriveLos, fdPath };
