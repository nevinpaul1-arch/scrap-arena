/* ---------- traffic: follows the roads; most just honk, a few bite back ---------- */
const DR_ROAD = { adj: null, sig: null };
function drRoadGraph() { // road-only graph for traffic, rebuilt when the level's closures change
  if (!DR_ROAD.ok) { const onRoad = n => n[2] === 'g' && FDM.roads.some(r => inRect(n[0], n[1], [r[0] + 18, r[1] + 18, r[2] - 18, r[3] - 18])); DR_ROAD.ok = FDM.nodes.map(onRoad); }
  const obst = DRG.obst || [], sig = JSON.stringify(obst); if (DR_ROAD.adj && DR_ROAD.sig === sig) return; DR_ROAD.sig = sig;
  const N = FDM.nodes, cut = (a, b) => obst.some(o => segBox(N[a][0], N[a][1], N[b][0], N[b][1], [o[0] - 30, o[1] - 30, o[2] + 30, o[3] + 30]));
  DR_ROAD.adj = FDM.nodes.map(() => []);
  for (const [a, b] of FDM.edges) if (DR_ROAD.ok[a] && DR_ROAD.ok[b] && !cut(a, b)) { const d = Math.hypot(N[a][0] - N[b][0], N[a][1] - N[b][1]); DR_ROAD.adj[a].push([b, d]); DR_ROAD.adj[b].push([a, d]); }
  DR_ROAD.list = FDM.nodes.map((n, i) => i).filter(i => DR_ROAD.ok[i] && DR_ROAD.adj[i].length && !obst.some(o => drBoxHits(o, [N[i][0], N[i][1], N[i][0], N[i][1]], 120)));
}
function drRoadPath(a, b) { const keep = FDNAV.adj; FDNAV.adj = DR_ROAD.adj; try { return fdPath(a, b); } finally { FDNAV.adj = keep; } }
const DR_TRAFFIC = ['cruiser', 'hauler', 'dart', 'bruiser', 'drifter', 'hauler', 'cruiser'];
const DR_CIVIC = [['taxi', ['#f4c20d', '#b88e00', '#ffe066']], ['van', ['#e9ecef', '#aab1ba', '#ffffff']], ['delivery', ['#a0522d', '#6e3a1f', '#c97a4e']], ['van', ['#4a6fa5', '#2f4a73', '#7c9ccc']]];
function drSpawnTraffic(L) { // tops traffic up to the level's count (never removes cars mid-run)
  drRoadGraph();
  const lv = drLevel(L || 1), have = cars.filter(c => c.traffic), n = lv.traffic, used = cars.filter(c => !c.dead).map(c => [c.x, c.y]);
  let nRet = have.filter(c => c.retal).length; const wantRet = Math.round(n * lv.retal);
  for (let i = have.length; i < n; i++) {
    let node = -1;
    for (let k = 0; k < 40; k++) { const c = DR_ROAD.list[(Math.random() * DR_ROAD.list.length) | 0], p = FDM.nodes[c]; if (Math.hypot(p[0] - DR_DEPOT.spawn[0], p[1] - DR_DEPOT.spawn[1]) < 450 || (typeof drNearJam === 'function' && drNearJam(p[0], p[1])) || used.some(u => Math.hypot(u[0] - p[0], u[1] - p[1]) < 220)) continue; node = c; break; }
    if (node < 0) continue; const p = FDM.nodes[node]; used.push(p);
    const retal = nRet < wantRet, police = false; if (retal) nRet++;
    const type = retal ? (i % 3 ? 'fortress' : 'rocket') : DR_TRAFFIC[i % DR_TRAFFIC.length];
    const c = makeCar(p[0], p[1], Math.random() * 6.28, PLAYER_COL, true, 1); applyCar(c, CAR_BY_ID[type] || CAR_BY_ID.cruiser);
    if (!retal && Math.random() < .45) { const v = DR_CIVIC[(Math.random() * DR_CIVIC.length) | 0]; c.styleId = v[0]; c.col = v[1]; c._key = ''; }   // taxis, vans and delivery trucks
    Object.assign(c, { bot: true, traffic: true, retal, police, pid: 'tr' + i, pname: '', accel: 380, maxSpeed: 230, turnRate: 2.5, cruise: 150 + Math.random() * 50, lay: 'g', tb: { path: null, pi: 0, goal: -1, stuck: 0, rev: 0, rs: 1, wait: 0 }, mad: 0, honkT: 0 });
    cars.push(c);
  }
}
function drTrafficAI(c, dt) {
  c.handbrake = false; c.boost = false;
  if (DR.phase === 'preview' || DR.phase === 'load' || state !== 'play' || c.jam) { c.throttle = 0; c.steer = 0; c.handbrake = !!c.jam; return; }
  if (c.cop && drCopAI(c, dt)) return;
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
  if (!blocked && typeof drPedAhead === 'function' && drPedAhead(c, 120, 30)) blocked = true;
  b.cruise = c.cruise; hrBotSteer(c, b, tx, ty, dt);
  if (blocked) { c.throttle = Math.hypot(c.vx, c.vy) > 40 ? -.6 : 0; b.stuck = 0; b.wait += dt; if (b.wait > 4) { b.wait = 0; b.rev = .6; b.rs = Math.random() < .5 ? 1 : -1; } } else b.wait = 0;
}
function drBump(a, b, closing, atkA, atkB) { // traffic got hit: honk, glare, and maybe fight back
  const t = a.traffic ? a : b, o = t === a ? b : a, atk = t === a ? atkB : atkA;
  if (o !== player) return;
  if (t.honkT <= 0) { t.honkT = 1.2; beep(330, .12); setTimeout(() => beep(300, .12), 140); emote(t, 'rage'); }
  if (t.cop) { if (t.cool <= 0 && !(t.chase > 0) && DR.phase === 'drive') { t.chase = 7; addText(t.x, t.y - 40, '🚨 PULL OVER!', '#9ad1ff', true); hap('alert'); } return; }
  if (t.retal && atk > 95 && !(t.mad > 0)) { t.mad = 11; addText(t.x, t.y - 40, t.police ? '🚨 PULL OVER!' : 'YOU WANT SOME?', t.police ? '#9ad1ff' : '#ff9f9f'); }
}

/* ---------- drawing: curb zones + rooftop signs (always on, all addresses), kits, preview pins, HUD ---------- */
function drDrawWorld() {
  if (!drOn() || !FDI.ready) return;
  const live = new Map(DR.pk.filter(p => !p.done).map(p => [p.a, p])), t = performance.now() / 1000;
  ctx.save();
  if (typeof drHazDrawGround === 'function') drHazDrawGround();
  for (const a of DR_ADDR) { // painted curb bay; the ones with a package for them glow in the package's colour
    const [x0, y0, x1, y1] = a.zone, lift = a.lay === 'u' ? FD_LIFT : 0, p = live.get(a);
    if (p && DR.phase !== 'load') { ctx.globalAlpha = .16 + .08 * Math.sin(t * 4); ctx.fillStyle = p.col; ctx.fillRect(x0, y0 - lift, x1 - x0, y1 - y0); ctx.globalAlpha = 1; }
    ctx.strokeStyle = p && DR.phase !== 'load' ? p.col : 'rgba(255,255,255,.35)'; ctx.lineWidth = p ? 4 : 3; ctx.setLineDash([12, 8]); ctx.strokeRect(x0, y0 - lift, x1 - x0, y1 - y0); ctx.setLineDash([]);
    if (a.tag) { ctx.save(); ctx.translate((x0 + x1) / 2, (y0 + y1) / 2 - lift); ctx.scale(1, 1 / TK); ctx.font = '900 26px system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = p ? p.col : 'rgba(255,255,255,.5)'; ctx.globalAlpha = p ? .75 : .45; ctx.fillText(a.tag, 0, 0); ctx.restore(); }
    if (DR.stopAt === a && DR.stopT > 0 && !DR.latched) { ctx.fillStyle = 'rgba(255,209,102,.22)'; ctx.fillRect(x0, y0 - lift, x1 - x0, y1 - y0); }
  }
  // depot
  { const [x0, y0, x1, y1] = DR_DEPOT.zone; ctx.strokeStyle = 'rgba(122,229,130,.45)'; ctx.lineWidth = 5; ctx.setLineDash([18, 10]); ctx.strokeRect(x0, y0, x1 - x0, y1 - y0); ctx.setLineDash([]); }
  for (const k of DR.kitsOn) { const s = 1 + Math.sin(k.t * 5) * .08; ctx.save(); ctx.translate(k.x, k.y); ctx.scale(s, s / TK); ctx.fillStyle = 'rgba(20,24,30,.85)'; ctx.beginPath(); ctx.arc(0, 0, 17, 0, 6.283); ctx.fill(); ctx.strokeStyle = '#7ae582'; ctx.lineWidth = 3; ctx.stroke(); ctx.font = '18px system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('🔧', 0, 1); ctx.restore(); }
  ctx.restore();
}
function drDrawSigns() { // over the buildings
  if (!drOn() || !FDI.ready) return;
  const big = DR.phase === 'preview' ? 1 / Math.max(.3, VIEW_K) : 1;
  ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  for (const a of DR_ADDR) { const [x, y] = a.sign; ctx.save(); ctx.translate(x, y - (a.lay === 'u' ? FD_LIFT : 0)); ctx.scale(big * .9, big * .9 / TK); ctx.fillStyle = 'rgba(16,18,24,.82)'; drRR(-22, -14, 44, 28, 8); ctx.fill(); ctx.font = '18px system-ui'; ctx.fillText(a.icon, 0, 1); ctx.restore(); }
  { const [x, y] = zc(DR_DEPOT.zone); ctx.save(); ctx.translate(x, y); ctx.scale(big, big / TK); ctx.fillStyle = 'rgba(16,40,24,.85)'; drRR(-48, -16, 96, 32, 9); ctx.fill(); ctx.fillStyle = '#7ae582'; ctx.font = '900 16px system-ui'; ctx.fillText('📦 DEPOT', 0, 1); ctx.restore(); }
  if (DR.phase === 'drive' || DR.phase === 'done') for (const p of DR.pk) { if (p.done) continue; // a bobbing pin over every stop still to do
    const [x, y] = zc(p.a.zone), bob = Math.sin(performance.now() / 260 + DR.pk.indexOf(p)) * 5; ctx.save(); if (p.a.tag && player && (p.a.lay === 'u') !== ((player.lay || 'g') === 'u')) ctx.globalAlpha = .45; /* the other level of the deck: faded */ ctx.translate(x, y - (p.a.lay === 'u' ? FD_LIFT : 0) - 54 + bob); ctx.scale(1, 1 / TK);
    ctx.fillStyle = 'rgba(12,14,18,.9)'; ctx.beginPath(); ctx.moveTo(0, 30); ctx.lineTo(-11, 14); ctx.lineTo(11, 14); ctx.closePath(); ctx.fill(); drRR(-22, -18, 44, 34, 10); ctx.fill();
    ctx.strokeStyle = p.col; ctx.lineWidth = 3; drRR(-22, -18, 44, 34, 10); ctx.stroke(); ctx.fillStyle = p.col; ctx.font = '900 20px system-ui'; ctx.fillText(p.sym + (DR.pk.indexOf(p) + 1), 0, 0);
    if (p.a.tag) drTag(p.a.tag, p.col, -36); ctx.restore(); }
  if (DR.phase === 'preview') for (const p of DR.pk) { // the reveal: symbol + landmark on each address
    const [x, y] = zc(p.a.zone); ctx.save(); ctx.translate(x, y - (p.a.lay === 'u' ? FD_LIFT : 0)); ctx.scale(big, big / TK);
    ctx.strokeStyle = p.col; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(0, 0, 30, 0, 6.283); ctx.stroke();
    ctx.fillStyle = 'rgba(12,14,18,.92)'; drRR(-26, -86, 52, 44, 10); ctx.fill(); ctx.strokeStyle = p.col; ctx.lineWidth = 3; drRR(-26, -86, 52, 44, 10); ctx.stroke();
    ctx.fillStyle = p.col; ctx.font = '900 26px system-ui'; ctx.fillText(p.sym + (DR.pk.indexOf(p) + 1), 0, -63);
    ctx.font = '800 15px system-ui'; const w = ctx.measureText(p.a.name).width + 16; ctx.fillStyle = 'rgba(12,14,18,.88)'; drRR(-w / 2, -38, w, 24, 7); ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillText(p.a.name, 0, -25);
    ctx.restore();
  }
  ctx.restore();
}
function drTag(t, col, y) { ctx.font = '900 13px system-ui'; const w = ctx.measureText(t).width + 12; ctx.fillStyle = col; drRR(-w / 2, y - 9, w, 18, 6); ctx.fill(); ctx.fillStyle = '#111'; ctx.fillText(t, 0, y + 1); }
function drRR(x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
function drDrawTraffic() { // police lights + a stop ring around the player
  if (!drOn()) return;
  const t = performance.now() / 1000;
  if (typeof drHazDrawTop === 'function') drHazDrawTop(t);
  if (player && DR.stopT > 0 && !DR.latched) { const k = Math.min(1, DR.stopT / DRC.stop); ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(player.x, player.y - FD_LIFT * fdH(player), 40, -Math.PI / 2, -Math.PI / 2 + k * 6.283); ctx.stroke(); }
}
let drMiniT = 0;
function drHud(dt) {
  if (!drOn() || state !== 'play') { if (!$('drHud').classList.contains('hidden')) $('drHud').classList.add('hidden'); return; }
  $('drHud').classList.remove('hidden');
  const ph = DR.phase, me = player, sp = DR.spec;
  $('drWave').textContent = 'LEVEL ' + Math.max(1, DR.wave);
  const t = ph === 'done' || ph === 'over' ? DR.final || DR.clock : DR.clock, st = sp ? drStarsFor(t, sp.best) : 3;
  $('drTime').textContent = ph === 'preview' ? 'GET SET ' + Math.ceil(DR.t) : ph === 'load' ? 'LOADING' : drFmt(t);
  $('drTime').className = ph === 'drive' || ph === 'done' ? 's' + st : '';
  const pace = $('drPace'); if (pace) { const nx = st === 3 ? sp.best + DRC.star3 : st === 2 ? sp.best + DRC.star2 : 0; const h = sp ? '<b class="s' + st + '">' + '★'.repeat(st) + '<i>' + '★'.repeat(3 - st) + '</i></b>' + (nx && ph !== 'preview' && ph !== 'load' ? '<small>' + Math.max(0, nx - t).toFixed(0) + ' s</small>' : '') : ''; if (pace._h !== h) { pace._h = h; pace.innerHTML = h; } }
  $('drCash').textContent = '🔩 ' + DR.earn;
  { const live = ph === 'drive' || ph === 'done' || ph === 'over', key = ph === 'load' ? '' : DR.pk.map((p, i) => { const m = p.cancelled ? 4 : p.done ? 'd' + p.doneMood : live ? drMood(i, t) : 0; return m + (m === 3 ? Math.ceil(DR.pat.cancel - t) : ''); }).join('|');
    const el = $('drPk'); if (el._k !== key) { el._k = key; el.innerHTML = ph === 'load' ? '' : DR.pk.map((p, i) => drCustHtml(p, i, live, t)).join(''); } }
  if (me) { $('drParts').innerHTML = PARTS.map(q => '<i class="' + (me.parts[q] ? 'ok' : '') + '"></i>').join(''); $('drNos').firstChild.style.width = Math.round((me.nitro || 0) * 100) + '%'; }
  const bar = $('drPrev'); bar.classList.toggle('hidden', ph !== 'preview'); if (ph === 'preview') bar.firstChild.style.width = (DR.t / (DR.prevT || 4) * 100) + '%';
  $('drArrow').classList.add('hidden');
}
// customers waiting for their parcels: head and shoulders in the stop's colour, the face shows their mood
const DR_SKIN = ['#f2c79b', '#d9a066', '#a8703f', '#f5d3b0', '#7c4a2a'];
function drCustHtml(p, i, live, t) {
  const done = p.done, m = p.cancelled ? 4 : done ? Math.min(1, p.doneMood | 0) : live ? drMood(i, t) : 0, n = p.sym + (i + 1);
  const grey = m === 4, body = grey ? '#7d838c' : p.col, skin = grey ? '#a5abb3' : m === 3 ? '#ef7d6b' : DR_SKIN[(i * 3 + DR.wave) % DR_SKIN.length], ink = '#26201c';
  const eyes = m === 0 ? '<path d="M13.6 15.2q2-2.2 4 0M22.4 15.2q2-2.2 4 0" stroke="' + ink + '" stroke-width="1.6" fill="none" stroke-linecap="round"/>' : '<circle cx="15.8" cy="15.4" r="1.4" fill="' + ink + '"/><circle cx="24.2" cy="15.4" r="1.4" fill="' + ink + '"/>';
  const brows = m >= 2 && m < 4 ? '<path d="' + (m === 3 ? 'M12.6 10.6l5.6 2.6M27.4 10.6l-5.6 2.6' : 'M13 11.8l4.8 1.2M27 11.8l-4.8 1.2') + '" stroke="' + ink + '" stroke-width="' + (m === 3 ? 2 : 1.5) + '" stroke-linecap="round"/>' : '';
  const mouth = m === 0 ? '<path d="M15 19.2q5 5.2 10 0z" fill="' + ink + '"/>' : m === 1 ? '<path d="M16 20.6h8" stroke="' + ink + '" stroke-width="1.6" stroke-linecap="round"/>' : m === 2 ? '<path d="M15.6 22q4.4-3.2 8.8 0" stroke="' + ink + '" stroke-width="1.6" fill="none" stroke-linecap="round"/>' : m === 3 ? '<path d="M14.6 23.2q5.4-5.4 10.8 0z" fill="#3a1010"/>' : '<path d="M16 21.4h8" stroke="' + ink + '" stroke-width="1.4"/>';
  const steam = m === 3 ? '<circle cx="7" cy="6" r="2.6" fill="#fff" opacity=".8"/><circle cx="4.6" cy="2.8" r="1.7" fill="#fff" opacity=".6"/><circle cx="33" cy="6" r="2.6" fill="#fff" opacity=".8"/><circle cx="35.4" cy="2.8" r="1.7" fill="#fff" opacity=".6"/>' : '';
  const svg = '<svg viewBox="0 0 40 40" aria-hidden="true">' + steam + '<path d="M3 40c0-9 7-13.5 17-13.5S37 31 37 40z" fill="' + body + '"/><path d="M15.5 27.2q4.5 3 9 0" stroke="rgba(0,0,0,.25)" stroke-width="1.4" fill="none"/>' +
    '<circle cx="20" cy="15.5" r="10" fill="' + skin + '"/><path d="M10 15a10 10 0 0 1 20 0c-2.6-3.6-6.2-5-10-5s-7.4 1.4-10 5z" fill="' + (grey ? '#6b7079' : '#3b2a1e') + '"/>' + brows + eyes + mouth +
    (m === 4 ? '<path d="M8 8l24 24M32 8L8 32" stroke="#e63946" stroke-width="3.4" stroke-linecap="round"/>' : '') + '</svg>';
  const left = m === 3 ? '<small>' + Math.max(0, Math.ceil(DR.pat.cancel - t)) + '</small>' : '';
  return '<span class="cust m' + m + (done ? ' done' : '') + '" style="--c:' + p.col + '">' + svg + '<b>' + n + '</b>' + left + '</span>';
}
function drRampEnd(up) { // the park ramp: bottom end on the ground, top end on the roof
  const r = (FDM.ramps.find(q => q.deck === 'park') || {}).r; if (!r) return null;
  return up ? [(r[0] + r[2]) / 2, r[3] + 10, 0] : [(r[0] + r[2]) / 2, r[1] - 10, FD_LIFT];
}
function drDrawArrows() { // screen space: an arrow in each stop's colour, on a ring round your car
  if (!drOn() || !player || player.dead || (DR.phase !== 'drive' && DR.phase !== 'done')) return;
  const [px, py] = w2s(player.x, player.y - FD_LIFT * fdH(player)), R = clamp(Math.min(innerWidth, innerHeight) * .17, 58, 92), ps = clamp(R / 70, .85, 1.25);
  ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const list = [];
  for (const p of DR.pk) { if (p.done) continue;
    const roof = p.a.lay === 'u', onRoof = (player.lay || 'g') === 'u', via = roof !== onRoof ? drRampEnd(roof) : null;
    let [x, y] = zc(p.a.zone), lift = roof ? FD_LIFT : 0; if (via) { [x, y, lift] = via; }
    const [sx, sy] = w2s(x, y - lift), d = Math.hypot(sx - px, sy - py);
    if (via && !roof) { if (!list.some(q => q.down)) list.push({ p: { col: '#ffffff', sym: '⬇', down: 1 }, down: 1, d, a: Math.atan2(sy - py, sx - px), via: ' RAMP' }); continue; }   // on the roof: one arrow down for every ground stop
    if (d >= R * 1.35 || via) list.push({ p, d, a: Math.atan2(sy - py, sx - px), via: via ? ' ⬆ramp' : (p.a.tag ? (roof ? ' ROOF' : ' GND') : '') });   // close enough and the pin does the job
  }
  // fan out arrows that point the same way, so each label stays readable
  const sep = .34; list.sort((u, v) => u.a - v.a);
  for (let it = 0; it < 4; it++) for (let i = 0; i + 1 < list.length; i++) { const g = list[i + 1].a - list[i].a; if (g < sep) { list[i].a -= (sep - g) / 2; list[i + 1].a += (sep - g) / 2; } }
  for (const { p, d, a, via } of list) {
    const ax = px + Math.cos(a) * R, ay = py + Math.sin(a) * R, near = clamp(1 - (d - R) / 900, 0, 1);
    ctx.save(); ctx.translate(ax, ay); ctx.rotate(a); ctx.scale(ps * (.9 + near * .25), ps * (.9 + near * .25));
    ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.beginPath(); ctx.moveTo(19, 1.5); ctx.lineTo(-9, -12.5); ctx.lineTo(-3, 1.5); ctx.lineTo(-9, 15.5); ctx.closePath(); ctx.fill();
    ctx.fillStyle = p.col; ctx.strokeStyle = 'rgba(10,12,16,.9)'; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.moveTo(18, 0); ctx.lineTo(-10, -14); ctx.lineTo(-4, 0); ctx.lineTo(-10, 14); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.restore();
    const lx = px + Math.cos(a) * (R + 22 * ps), ly = py + Math.sin(a) * (R + 22 * ps);
    ctx.font = '900 ' + Math.round(13 * ps) + 'px system-ui'; ctx.lineWidth = 3.5; ctx.strokeStyle = 'rgba(0,0,0,.8)'; const tx = p.down ? '⬇ RAMP' : p.sym + (DR.pk.indexOf(p) + 1) + via; ctx.strokeText(tx, lx, ly); ctx.fillStyle = p.col; ctx.fillText(tx, lx, ly);
  }
  ctx.restore();
}

if (typeof DEV_BUILD !== 'undefined' && DEV_BUILD) window.__dr = { get DRH() { return DRH; }, previewBoxes() { const pb = Math.min(innerWidth / VIEW_W, innerHeight / VIEW_H) * VIEW_K / Math.max(.3, VIEW_K); return DR.pk.map(p => { const [x, y] = zc(p.a.zone), [sx, sy] = w2s(x, y - (p.a.lay === 'u' ? FD_LIFT : 0)); return [Math.round(sx - 105 * pb), Math.round(sy - 92 * pb), Math.round(sx + 105 * pb), Math.round(sy + 34 * pb), p.a.id]; }); }, DR, DRC, DR_ADDR, DR_DEPOT, DRG, startDelivery, drLevel, renderDrSheet, drSpec, drBench, drLine, drProfile, drOrder, drTuneFor, drSettle, drStarsFor, get player() { return player; }, get cars() { return cars; }, get state() { return state; } };

if (typeof DEV_BUILD !== 'undefined' && DEV_BUILD) window.__hr = { HR, HRC, HRX, FDM, FDI, get cars() { return cars; }, get player() { return player; }, get state() { return state; }, fdSees, fdH, fdCover, fdLayer, startHideSP, hrEnd, hrStandings, get arena() { return arena.id; }, get W() { return W; }, setPos(c, x, y, a, lay) { Object.assign(c, { x, y, a, vx: 0, vy: 0, lay: lay || 'g', ramp: null }); }, near(x, y, l) { return fdNearest(x, y, l || 'g'); }, hrClue, hrTick, sat, collide, fdCollide, rampT, fdRampAt, fdClear, fdNearest, fdDriveLos, fdPath };
