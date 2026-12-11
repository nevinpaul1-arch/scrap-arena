/* ---------- CMODS: one per car, bought with Garage Points from achievements, equipped in the Garage ---------- */
const CMODS = [
  { id: 'flipper', icon: '🔼', name: 'Flipper', type: 'active', where: 'Front', cd: 9, price: 600, desc: 'Launches the car right in front of you: it hops, spins out, is stunned for a second and loses a part.' },
  { id: 'plow', icon: '🚜', name: 'Plow', type: 'passive', where: 'Front', price: 300, desc: 'Head-on hits glance off sideways and rarely cost you a part.' },
  { id: 'spikes', icon: '📌', name: 'Spike Drop', type: 'active', where: 'Rear', cd: 10, price: 300, desc: 'Drops a spike strip behind you. Anyone who drives over it loses 1 part and slows right down.' },
  { id: 'doors', icon: '🚪', name: 'Door Slam', type: 'active', where: 'Sides', cd: 7, price: 400, desc: 'Slams a door into the car beside you (either side): a big sideways shove and 1 part of damage.' },
  { id: 'goo', icon: '🟢', name: 'Sticky Goo', type: 'active', where: 'Rear', cd: 12, price: 350, desc: 'Drops a puddle of sticky goo behind you. Anyone who drives through it is slowed by 30% for 3–5 s.' },
  { id: 'smoke', icon: '💨', name: 'Smoke Screen', type: 'active', where: 'Rear', cd: 14, price: 450, desc: 'Pops a smoke cloud and you vanish for 4 s: opponents (bots and real players) only see the smoke, not you or your bomb. You still see yourself.' },
  { id: 'harpoon', icon: '🧲', name: 'Harpoon', type: 'active', where: 'Roof', cd: 12, price: 700, desc: 'Fires a cable at the nearest car ahead and yanks it towards you. Perfect set-up for a ram.' },
  { id: 'repair', icon: '🔧', name: 'Field Repair', type: 'passive', where: 'Roof', price: 500, desc: 'Regrows one lost part every 25 s.' }
];
const CMOD_BY = Object.fromEntries(CMODS.map(m => [m.id, m]));
const modsAllowed = () => gameMode !== 'daily'; // the Daily stays identical for everyone
const foeOf = (a, b) => a !== b && !b.dead && (teamOn() ? !(a.isPlayer && b.isPlayer && a.team === b.team) : mpOn() ? !(a.isPlayer && b.isPlayer) : a.isPlayer !== b.isPlayer);
function localOf(c, o) { const dx = o.x - c.x, dy = o.y - c.y, ca = Math.cos(c.a), sa = Math.sin(c.a); return [dx * ca + dy * sa, -dx * sa + dy * ca]; } // [forward, side]
function modTarget(c, kind) {
  let best = null, bd = 1e9;
  for (const o of cars) {
    if (!foeOf(c, o)) continue;
    const [f, s] = localOf(c, o), d = Math.hypot(f, s), reach = ((c.cL || L) + (o.cL || L)) / 2;
    if (kind === 'front' && f > 6 && f < reach + 34 && Math.abs(s) < 30 && d < bd) { bd = d; best = o; }
    if (kind === 'side' && Math.abs(f) < 38 && Math.abs(s) > 6 && Math.abs(s) < ((c.cW || WD) + (o.cW || WD)) / 2 + 30 && d < bd) { bd = d; best = o; }
    if (kind === 'cone' && f > 50 && d < 420 && Math.abs(Math.atan2(s, f)) < .55 && d < bd) { bd = d; best = o; }
    if (kind === 'behind' && f < -20 && d < 190 && d < bd) { bd = d; best = o; }
  }
  return best;
}
function modHit(v, atk, region) { // 1 part of mod damage (armor soaks it)
  if (v.dead || v.inv > 0) return;
  if (v.boss) { addText(v.x, v.y - 60, 'TOO HEAVY!', '#cfd6e2'); return; } // bosses shrug mod damage off
  if (v.armor) { v.armor = 0; addText(v.x, v.y - 36, 'ARMOR!', '#8fe3ff'); v.inv = .3; return; }
  losePart(v, region, 0, 0, 220); v._key = ''; v.inv = .4;
  if (atk && atk.isPlayer && atk !== v && foeOf(atk, v)) { if (teamOn()) { atk.score = (atk.score || 0) + 10; atk.dmg = (atk.dmg || 0) + 10; if (v.isPlayer) v.lastTeam = atk.team; } else score += 10; }
  if (v === player) hurtA = .55;
  if (v.lost >= (v.maxLost || 5)) killCar(v, atk);
  updateHud();
}
function modUse(c) { // host / single player
  const m = CMOD_BY[c.mod]; if (!m || m.type !== 'active' || c.dead || c.modCd > 0 || introT > 0 || state !== 'play') return false;
  const ca = Math.cos(c.a), sa = Math.sin(c.a), back = (c.cL || L) * .62;
  let used = true;
  if (m.id === 'flipper') {
    const t = modTarget(c, 'front');
    if (!t) used = false;
    else if (t.boss) { t.vx += ca * 120; t.vy += sa * 120; addText(t.x, t.y - 50, 'TOO HEAVY!', '#cfd6e2'); }
    else { t.hopT = .7; t.stunT = 1; t.spin = (Math.random() < .5 ? -1 : 1) * 8; t.vx += ca * 300; t.vy += sa * 300; modHit(t, c, 'rear'); nev('md', 'flip', t.id); modFx('flip', t); addText(t.x, t.y - 50, 'FLIPPED!', '#ffd166', true); }
    c.modT = .35; nev('md', 'plate', c.id);
  } else if (m.id === 'spikes') {
    const s = { id: spikeId++, x: c.x - ca * back, y: c.y - sa * back, a: c.a + Math.PI / 2, t: 12, owner: c.id, hits: 0, got: [] };
    SPIKES.push(s); nev('sp', s.id, s.x | 0, s.y | 0, +s.a.toFixed(2)); thud(.3, 300);
  } else if (m.id === 'doors') {
    const t = modTarget(c, 'side');
    if (!t) { used = false; c.doorT = .3; c.doorS = 1; }
    else { const [, s] = localOf(c, t), sg = s > 0 ? 1 : -1, px = -sa * sg, py = ca * sg; t.vx += px * 430 / (t.mass || 1); t.vy += py * 430 / (t.mass || 1); t.spin += sg * 2; modHit(t, c, localOf(t, c)[1] > 0 ? 'right' : 'left'); c.doorT = .35; c.doorS = sg; nev('md', 'door', c.id, sg); modFx('door', t); addText(t.x, t.y - 46, 'DOOR SLAM!', '#ffd166', true); }
  } else if (m.id === 'goo') {
    const g = { id: spikeId++, x: c.x - ca * (back + 16), y: c.y - sa * (back + 16), r: 44, t: 10, owner: c.id, seed: (Math.random() * 1e6) | 0 };
    GOO.push(g); nev('go', g.id, g.x | 0, g.y | 0, g.seed); thud(.25, 160);
  } else if (m.id === 'smoke') {
    smokeOn(c, c.x, c.y, smokeN++); nev('md', 'smoke', c.id, c.x | 0, c.y | 0, c.smokeN);
  } else if (m.id === 'harpoon') {
    const t = modTarget(c, 'cone');
    if (!t) used = false;
    else { const dx = c.x - t.x, dy = c.y - t.y, d = Math.hypot(dx, dy) || 1, k = t.boss ? 120 : 520 / (t.mass || 1); t.vx += dx / d * k; t.vy += dy / d * k; c.vx -= dx / d * 120; c.vy -= dy / d * 120; c.hookT = .55; c.hookId = t.id; nev('md', 'hook', c.id, t.id); addText(t.x, t.y - 46, 'HOOKED!', '#ffd166', true); beep(300, .12); }
  }
  c.modCd = used ? m.cd : 2.5; if (!used) addText(c.x, c.y - 44, 'MISSED', '#8d97a8');
  if (c === player && DEV.nocd && (devRun || DEV.bombRun)) c.modCd = .35;
  return used;
}
function modOil(x, y, seed) { oilCv.push({ x, y, r: 40, cv: makeOil(40, seed), life: 11 }); }
// smoke screen: a cloud stays where you popped it and you vanish from opponents' screens for 4 s
function smokeOn(c, x, y, n) { c.scrT = 4; c.smokeX = x; c.smokeY = y; c.smokeN = n; SMOKES.push({ x, y, t: 4.6, n }); for (let i = 0; i < 26; i++) smoke(x + rand(-50, 50), y + rand(-40, 40), false, false); }
const hiddenFrom = c => (c.scrT > 0 && !c.dead && !!player && c !== player && foeOf(player, c)) || (hideOn() && !!player && c !== player && c.vis != null && c.vis < .03);
function gooPuddle(g) { if (g.cv) return g.cv; const cv = document.createElement('canvas'), R = rng(g.seed || 1), S = 128; cv.width = cv.height = S; const x = cv.getContext('2d');
  x.fillStyle = 'rgba(120,230,60,.85)'; x.beginPath(); for (let i = 0; i <= 18; i++) { const a = i / 18 * 6.283, r = S * (.36 + R() * .1); x[i ? 'lineTo' : 'moveTo'](S / 2 + Math.cos(a) * r, S / 2 + Math.sin(a) * r); } x.fill();
  for (let i = 0; i < 6; i++) { x.beginPath(); x.arc(S / 2 + (R() - .5) * S * .9, S / 2 + (R() - .5) * S * .9, S * (.04 + R() * .05), 0, 6.283); x.fill(); }
  x.globalCompositeOperation = 'source-atop'; const gr = x.createRadialGradient(S * .4, S * .38, 4, S / 2, S / 2, S * .5); gr.addColorStop(0, 'rgba(220,255,170,.9)'); gr.addColorStop(.5, 'rgba(110,210,50,.5)'); gr.addColorStop(1, 'rgba(40,110,20,.8)'); x.fillStyle = gr; x.fillRect(0, 0, S, S);
  for (let i = 0; i < 9; i++) { x.fillStyle = 'rgba(240,255,210,.55)'; x.beginPath(); x.arc(S * (.25 + R() * .5), S * (.25 + R() * .5), 1.5 + R() * 3, 0, 6.283); x.fill(); }
  return (g.cv = cv); }
function drawGoo() { for (const g of GOO) { ctx.globalAlpha = Math.min(1, g.t * 1.5) * .92; const gi = elOk('goo'); if (gi) { ctx.save(); ctx.translate(g.x, g.y); ctx.rotate((g.seed || 1) % 628 / 100); ctx.drawImage(gi, -g.r * 1.15, -g.r * 1.15, g.r * 2.3, g.r * 2.3); ctx.restore(); continue; } const cv = gooPuddle(g); ctx.drawImage(cv, g.x - g.r * 1.15, g.y - g.r * 1.15, g.r * 2.3, g.r * 2.3); } ctx.globalAlpha = 1; }
function drawSmokes() { // stationary clouds, drawn under the cars
  const sm = elOk('smoke');
  for (const k of SMOKES) { const a = Math.min(1, k.t / .7, (4.6 - k.t) / .25 + .1), r = 118;
    if (sm) { ctx.globalAlpha = .97 * a; ctx.drawImage(sm, k.x - r * 1.12, k.y - r * 1.12, r * 2.24, r * 2.24); ctx.globalAlpha = .7 * a;
      for (let i = 0; i < 7; i++) { const an = i * .9 + k.n, rr = 48 + (i % 3) * 14, px = k.x + Math.cos(an + k.t * .2) * rr, py = k.y + Math.sin(an + k.t * .2) * rr * .8; ctx.drawImage(sm, px - 46, py - 46, 92, 92); }
      ctx.globalAlpha = 1; continue; }
    const g = ctx.createRadialGradient(k.x, k.y, 10, k.x, k.y, r);
    g.addColorStop(0, 'rgba(200,205,214,' + (.95 * a) + ')'); g.addColorStop(.65, 'rgba(176,182,194,' + (.85 * a) + ')'); g.addColorStop(1, 'rgba(160,166,178,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(k.x, k.y, r, 0, 6.283); ctx.fill();
    ctx.fillStyle = 'rgba(214,218,226,' + (.55 * a) + ')'; for (let i = 0; i < 7; i++) { const an = i * .9 + k.n, rr = 48 + (i % 3) * 14; ctx.beginPath(); ctx.arc(k.x + Math.cos(an + k.t * .2) * rr, k.y + Math.sin(an + k.t * .2) * rr * .8, 34, 0, 6.283); ctx.fill(); } }
}
function modFx(k, t) {
  if (k === 'flip') { spark(t.x, t.y, 20, 260, '#ffd166'); thud(.7, 90); shake = Math.max(shake, 8); }
  if (k === 'door') { spark(t.x, t.y, 14, 220, '#e6ebf2'); (SFX.clang.raw || SFX.clang)(1); shake = Math.max(shake, 5); }
}
function wantMod() { // local player pressed MOD
  if (!player || player.dead || !player.mod || state !== 'play' || (paused && !mpOn())) return;
  const m = CMOD_BY[player.mod]; if (!m || m.type !== 'active' || player.modCd > 0) return;
  if (isGuest()) { NET.modSeq = (NET.modSeq | 0) + 1; NET.forceSend = true; player.modCd = m.cd; } else modUse(player);
}
function modTimers(dt) { // runs on host, single player and guests (visual timers)
  for (const c of cars) {
    if (c.modCd > 0) c.modCd -= dt; if (c.modT > 0) c.modT -= dt; if (c.doorT > 0) c.doorT -= dt; if (c.hookT > 0) c.hookT -= dt; if (c.hopT > 0) c.hopT -= dt;
    if (c.scrT > 0) c.scrT -= dt; if (c.gooT > 0) { c.gooT -= dt; if (Math.random() < dt * 6 && !hiddenFrom(c)) spark(c.x + rand(-10, 10), c.y + rand(-8, 8), 1, 40, '#8de04a'); }
  }
  for (const o of oilCv) if (o.life != null) o.life -= dt;
  if (oilCv.some(o => o.life != null && o.life <= 0)) oilCv = oilCv.filter(o => o.life == null || o.life > 0);
  for (const s of SPIKES) s.t -= dt;
  for (const g of GOO) g.t -= dt; if (GOO.some(g => g.t <= 0)) GOO = GOO.filter(g => g.t > 0);
  for (const k of SMOKES) { k.t -= dt; if (Math.random() < dt * 14) smoke(k.x + rand(-70, 70), k.y + rand(-55, 55), false, false); } if (SMOKES.some(k => k.t <= 0)) SMOKES = SMOKES.filter(k => k.t > 0);
  if (SPIKES.some(s => s.t <= 0)) SPIKES = SPIKES.filter(s => s.t > 0);
}
function modTick(dt) { // host / single player: passives and spike hits
  for (const c of cars) {
    if (c.dead) continue;
    if (c.mod === 'repair' && c.lost > 0) { c.repT = (c.repT || 0) + dt; if (c.repT >= 25) { c.repT = 0; const lost = PARTS.filter(q => !c.parts[q]); if (lost.length) { const q = lost[(Math.random() * lost.length) | 0]; c.parts[q] = true; c.lost--; c._key = ''; addText(c.x, c.y - 40, '🔧 ' + PNAME[q].toUpperCase() + ' FIXED', '#7dffb0'); ring(c.x, c.y, 40, '#7dffb0', .4, 3); } } }
    else c.repT = 0;
  }
  for (const g of GOO) {
    const owner = cars.find(o => o.id === g.owner);
    for (const c of cars) {
      if (c.dead || c.boss || (c.id === g.owner) || (owner && !foeOf(owner, c)) || Math.hypot(c.x - g.x, c.y - g.y) > g.r * .9) continue;
      if (!(c.gooT > 0)) { c.gooT = rand(3, 5); nev('gs', c.id, +c.gooT.toFixed(1)); if (!hiddenFrom(c)) addText(c.x, c.y - 40, 'GOOED! −30%', '#a8f070'); } else c.gooT = Math.max(c.gooT, 3);
    }
  }
  for (const s of SPIKES) {
    const ca = Math.cos(s.a), sa = Math.sin(s.a), owner = cars.find(o => o.id === s.owner);
    for (const c of cars) {
      if (c.dead || s.got.includes(c.id) || (c.id === s.owner && s.t > 11)) continue;
      if (owner && owner !== c && !foeOf(owner, c)) continue;
      const dx = c.x - s.x, dy = c.y - s.y, along = dx * ca + dy * sa, across = -dx * sa + dy * ca;
      if (Math.abs(along) < 34 && Math.abs(across) < 16) {
        s.got.push(c.id); s.hits++; c.vx *= .5; c.vy *= .5; spark(c.x, c.y, 14, 180, '#cfd6e2'); for (let i = 0; i < 6; i++) smoke(c.x + rand(-10, 10), c.y + rand(-8, 8), false, false);
        addText(c.x, c.y - 40, 'SPIKED!', '#ff8a8f'); modHit(c, owner, 'rear');
        if (s.hits >= 3) s.t = 0;
      }
    }
  }
  if (SPIKES.some(s => s.t <= 0)) { for (const s of SPIKES) if (s.t <= 0) nev('sx', s.id); SPIKES = SPIKES.filter(s => s.t > 0); }
}
function drawSpikes() {
  for (const s of SPIKES) {
    ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(s.a); ctx.globalAlpha = Math.min(1, s.t * 2);
    ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillRect(-35, -6, 70, 14);
    if (elDraw('spikes', -36, -8, 72, 16)) { ctx.restore(); continue; }
    ctx.fillStyle = '#2b2f36'; ctx.fillRect(-34, -5, 68, 10); ctx.strokeStyle = '#ffbe0b'; ctx.lineWidth = 1.5; ctx.strokeRect(-34, -5, 68, 10);
    ctx.fillStyle = '#d8dde6'; for (let x = -30; x <= 30; x += 6) { ctx.beginPath(); ctx.moveTo(x - 2.4, 0); ctx.lineTo(x, -7); ctx.lineTo(x + 2.4, 0); ctx.fill(); }
    ctx.restore();
  }
  ctx.globalAlpha = 1;
}
function drawModGear(c) { // the fitted mod, drawn on the car (car-local space)
  const hl = (c.cL || L) / 2, hw = (c.cW || WD) / 2;
  if (c.gooT > 0 && !c.dead) { ctx.fillStyle = 'rgba(140,230,70,.5)'; ctx.beginPath(); ctx.ellipse(0, 0, hl * .9, hw * .95, 0, 0, 6.283); ctx.fill(); }
  if (!c.mod || c.dead || c.boss) return;
  if (c.mod === 'plow') { ctx.fillStyle = '#5d646f'; ctx.beginPath(); ctx.moveTo(hl + 1, -hw - 3); ctx.lineTo(hl + 9, 0); ctx.lineTo(hl + 1, hw + 3); ctx.lineTo(hl - 2, hw + 2); ctx.lineTo(hl + 5, 0); ctx.lineTo(hl - 2, -hw - 2); ctx.closePath(); ctx.fill(); ctx.strokeStyle = '#ffbe0b'; ctx.lineWidth = 1.2; ctx.stroke(); }
  if (c.mod === 'flipper') { const up = c.modT > 0 ? Math.sin((1 - c.modT / .35) * Math.PI) : 0; ctx.fillStyle = up ? '#ffd166' : '#6b727d'; ctx.fillRect(hl - 1, -hw * .7, 5 + up * 8, hw * 1.4); ctx.fillStyle = '#2b2f36'; ctx.fillRect(hl + 1, -2, 2, 4); }
  if (c.mod === 'spikes' || c.mod === 'goo' || c.mod === 'smoke') { ctx.fillStyle = c.mod === 'goo' ? '#5aa82a' : c.mod === 'smoke' ? '#8d97a8' : '#3a3f47'; ctx.fillRect(-hl - 5, -6, 6, 12); ctx.fillStyle = '#ffbe0b'; ctx.fillRect(-hl - 5, -6, 1.5, 12); }
  if (c.mod === 'harpoon') { ctx.fillStyle = '#2b2f36'; ctx.fillRect(-2, -3, 12, 6); ctx.fillStyle = '#c9ced6'; ctx.fillRect(9, -1.2, 6, 2.4); }
  if (c.mod === 'repair') { ctx.fillStyle = 'rgba(125,255,176,.9)'; ctx.beginPath(); ctx.arc(-8, 0, 2.6, 0, 6.283); ctx.fill(); }
  if (c.doorT > 0) { const k = Math.sin((1 - c.doorT / .35) * Math.PI), sg = c.doorS || 1; ctx.save(); ctx.translate(4, sg * hw); ctx.rotate(sg * k * .9); ctx.fillStyle = c.col ? c.col[0] : '#ccc'; ctx.fillRect(-14, sg > 0 ? 0 : -3, 16, 3); ctx.restore(); }
}
function drawHooks() {

  for (const c of cars) if (c.hookT > 0) { const t = cars.find(o => o.id === c.hookId); if (!t) continue; ctx.save(); ctx.globalAlpha = Math.min(1, c.hookT * 3); ctx.strokeStyle = '#c9ced6'; ctx.lineWidth = 2; ctx.setLineDash([5, 3]); ctx.beginPath(); ctx.moveTo(c.x, c.y); ctx.lineTo(t.x, t.y); ctx.stroke(); ctx.setLineDash([]); ctx.restore(); }
}
function modHud() {
  const b = $('bMod'), chip = $('modHud'); if (!b || !chip) return;
  const m = player && !player.dead && state === 'play' ? CMOD_BY[player.mod] : null, act = m && m.type === 'active';
  document.body.classList.toggle('hasMod', !!act);
  if (!m) { chip.style.display = 'none'; return; }
  const k = act && player.modCd > 0 ? clamp(player.modCd / m.cd, 0, 1) : 0, deg = (k * 360).toFixed(0);
  if (b._i !== m.id) { b._i = m.id; b.innerHTML = '<i>' + ico('mod', m) + '</i><small>' + m.name.split(' ')[0].toUpperCase() + '</small>'; }
  b.style.setProperty('--cd', deg + 'deg'); b.classList.toggle('cool', k > 0);
  chip.style.display = 'flex'; const t = m.name + (act ? (k > 0 ? ' · ' + Math.ceil(player.modCd) + 's' : ' · ready (C)') : ' · passive');
  if (chip._t !== t) { chip._t = t; chip.innerHTML = ico('mod', m) + '<span></span>'; chip.lastChild.textContent = t; } chip.classList.toggle('ready', act && !k);
}
// bots in Bomb Run use their mods with simple rules
function botMod(c) {
  const m = CMOD_BY[c.mod]; if (!m || m.type !== 'active' || c.modCd > 0) return;
  let go = false;
  if (m.id === 'flipper') go = !!modTarget(c, 'front');
  else if (m.id === 'doors') go = !!modTarget(c, 'side');
  else if (m.id === 'spikes' || m.id === 'goo') go = !!modTarget(c, 'behind');
  else if (m.id === 'smoke') go = c.bomb && cars.some(o => foeOf(c, o) && Math.hypot(o.x - c.x, o.y - c.y) < 230);
  else if (m.id === 'harpoon') { const t = modTarget(c, 'cone'); go = !!t && (t.bomb || Math.random() < .3); }
  if (go && Math.random() < .7) modUse(c);
}
/* ---------- single-player Bomb Run: you + 2 bots vs 3 bots ---------- */
function renderBombSheet() {
  const lim = Math.max(maxWave, 1), cars0 = CARS.filter(d => d.unlock <= lim);
  if (!cars0.some(d => d.id === SPB.car)) SPB.car = cars0[0].id;
  $('bsCars').innerHTML = CARS.map(d => { const lk = d.unlock > lim; return '<button class="bsCar' + (d.id === SPB.car ? ' on' : '') + (lk ? ' lk' : '') + '" data-bcar="' + d.id + '"' + (lk ? ' disabled' : '') + '><span class="bsPic"><img src="' + tileUrl(d.id) + '" alt="">' + (lk ? '<span class="tlock"></span>' : '') + '</span><b>' + d.name + '</b><small>' + (lk ? '🔒 wave ' + d.unlock : d.perk ? PERKS[d.perk].icon + ' ' + PERKS[d.perk].name : d.role) + '</small></button>'; }).join('');
  document.querySelectorAll('#bsDiff button').forEach(b => b.classList.toggle('on', +b.dataset.d === SPB.diff));
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-bcar]'); if (b && !b.disabled) { SPB.car = b.dataset.bcar; lsSet('scrapArenaBombCar', SPB.car); renderBombSheet(); }
  const d = e.target.closest('#bsDiff [data-d]'); if (d) { SPB.diff = +d.dataset.d; lsSet('scrapArenaBombDiff', SPB.diff); renderBombSheet(); }
});
SPB.car = lsGet('scrapArenaBombCar', 'cruiser'); SPB.diff = lsGet('scrapArenaBombDiff', 1);
function openBomb() { $('bombSheet').classList.remove('hidden'); renderBombSheet(); }
function startBombSP(dev) {
  hrLeave(); drLeave(); podClear();
  DEV.bombRun = dev === true; // dev-panel test run: nothing is saved or awarded
  if (NET.role) netLeave(true);
  if (devRun) { devRun = false; document.body.classList.remove('dev'); }
  $('bombSheet').classList.add('hidden');
  gameMode = 'bomb'; LOCAL_TEAM = true; daily = null; $('card').classList.remove('over'); $('clubAwardBox').innerHTML = '';
  pname = cleanName($('pname').value) || 'Player'; saveName(pname);
  const a = audio(); if (a && a.resume) a.resume(); startEngine();
  if (isTouch && fsOK && !fsEl()) setFullscreen(true);
  Object.assign(VS, { kind: 'bomb', matchT: VS_LEN, score: [0, 0], boss: 'none', bossState: 0, warned: false });
  BOMB.round = 0; BOMB.st = 'off';
  cars = []; debris = []; parts = []; texts = []; rings = []; pickups = []; booms = []; emotes = [];
  wave = 0; score = 0; shake = 0; gameOverT = 0; paused = false; hitStop = 0; slowT = 0; flashA = 0; hurtA = 0; combo.n = 0; combo.t = 0;
  seenTypes = new Set(); scrap = 0; scrapItems = []; UP.armor = UP.nitro = UP.ram = 0; arenaIdxPrev = -1; arenaIdx = -1; kills = 0; runT0 = performance.now(); srand = Math.random;
  NET.overArmed = false; NET.vsArena = DEPOT ? DEPOT_IDX : (Math.random() * 3) | 0;
  mctx.clearRect(0, 0, W, H); clearSkids();
  player = makeCar(W / 2, H / 2, 0, PLAYER_COL, true, 1); player.pid = PID; player.pname = pname;
  applyCar(player, CAR_BY_ID[SPB.car] || CAR_BY_ID.cruiser);
  Object.assign(player, { team: 0, slot: 0, score: 0, kos: 0, deaths: 0, dmg: 0, bossDmg: 0, plants: 0, stops: 0, carries: 0, picks: 0, club: myClubId(), crank: myClubRank(), av: myAv(), mod: DEV.bombRun ? DEV.cmod : GAR.equip }); SPIKES = [];
  cars.push(player);
  let bi = (Math.random() * 12) | 0;
  for (const [t, s] of [[0, 1], [0, 2], [1, 0], [1, 1], [1, 2]]) cars.push(makeBot(t, s, bi++));
  bombSlow();
  state = 'play'; $('overlay').classList.add('hidden'); document.body.classList.add('vs');
  startWave(); bombBases(); bombRound(true); snapCamera(); updateHud();
}
function bombSpOver(quit) { try { bombSpOverInner(quit); } catch (e) { resultsFailSafe(e); } }
function bombSpOverInner(quit) {
  state = 'over'; paused = false; $('pauseMenu').classList.add('hidden'); document.body.classList.remove('vs'); document.body.classList.add('modeDone');
  const r = teamPayload('versus'), w = r.vs.winner, me = r.players.find(p => p[5] === PID), myT = me ? me[6] : 0;
  const h1 = $('overlay').querySelector('#card h1');
  h1.innerHTML = quit ? 'MATCH <span>ABANDONED</span>' : w < 0 ? "IT'S A <span>DRAW</span>" : w === myT ? 'YOUR TEAM <span style="color:' + TEAM_COL[w] + '">WINS!</span>' : '<span style="color:' + TEAM_COL[w] + '">' + TEAM_NAME[w] + '</span> TEAM WINS';
  const award = quit ? null : clubAward(r, true);
  $('final').innerHTML = bombResultsHtml(r); $('clubAwardBox').innerHTML = quit ? '' : clubAwardHtml(award); if (!quit) achTeam(r, true);
  lastPod = null; podBtn(); if (!quit && r.pod) setTimeout(() => showPodium(r.pod), 400);
  if (!quit && w === myT) { SFX.win && SFX.win(); }
  $('card').classList.add('over', 'teamRes', 'spBomb'); showAgain('bomb', '💣 Bomb Run · same car and bots'); $('banner').classList.remove('show'); netResUi(false);
  $('overlay').classList.remove('hidden'); renderHub();
}
function vsTick(dt) { // host / single player: match clock, boss arrival, respawns
  if (bombOn()) bombTick(dt);
  if (introT > 0) return;
  if (!(bombOn() && (BOMB.st === 'boom' || BOMB.st === 'end'))) VS.matchT = Math.max(0, VS.matchT - dt);
  if (VS.boss !== 'none' && VS.bossState === 0) {
    if (!VS.warned && VS.matchT <= VS_BOSS_AT + 5) { VS.warned = true; banner('BOSS IN 5', BOSS_INFO[VS.boss].name + ' is coming', 1600); }
    if (VS.matchT <= VS_BOSS_AT) spawnVsBoss();
  }
  if (!bombOn()) for (const c of cars) if (c.isPlayer && c.dead && !c.gone && VS.matchT > 0) { c.respawnT = (c.respawnT ?? VS_RESPAWN) - dt; if (c.respawnT <= 0) vsRespawn(c); }
}
function netRoundOver() {
  const hs = cars.filter(c => c.isPlayer), alive = hs.filter(c => !c.dead);
  if (versusOn()) return vsMatchOver();
  return alive.length === 0;
}
function netDriveRemote(c, dt) {
  let inp = NET.inputs[c.pid] || [0, 0, 0, 0, 0];
  { const rp = RTC.peers.get(c.pid), now = performance.now(), it = NET.inT[c.pid]; // reconnecting, or nothing heard for 1.5 s: let go of the controls
    if ((NET.away[c.pid] && !(rp && now - (rp.lastRx || 0) < 1500)) || (it && now - it[1] > 1500)) inp = [0, 0, 0, 0, inp[4], 0, 0, inp[7]]; }
  c.steer = clamp(+inp[0] || 0, -1, 1); c.throttle = clamp(+inp[1] || 0, -1, 1); c.handbrake = !!inp[2];
  if ((inp[6] | 0) > (c.jseq | 0)) { c.jdir = inp[7] < 0 ? -1 : 1; c.jseq = inp[6] | 0; }
  if ((inp[8] | 0) > (c.passSeq | 0)) { c.passSeq = inp[8] | 0; if (bombOn()) bombPass(c); }
  if ((inp[9] | 0) > (c.modSeq | 0)) { c.modSeq = inp[9] | 0; modUse(c); }
  const want = !!inp[3] && introT <= 0;
  c.boost = want && c.nitro > 0 && c.throttle >= 0;
  if (c.boost) c.nitro = Math.max(0, c.nitro - .85 * dt / (c.nitroEff || 1));
  const sp = Math.hypot(c.vx, c.vy);
  if (c.slip > 110 && sp > 140 && introT <= 0) c.nitro = Math.min(1, c.nitro + .2 * dt * (c.nitroEff || 1) * (c.driftK || 1) * nitroK());
  if ((inp[4] | 0) !== (NET.emoSeen[c.pid] | 0)) { NET.emoSeen[c.pid] = inp[4] | 0; emote(c, playerEmotion(c)); }
}

// ---- WebRTC: direct phone-to-phone game data. The room server only introduces the players; if a direct
// link can't be made (strict networks), that player simply stays on the server relay as before.
function rtcClose() {
  for (const p of RTC.peers.values()) { try { p.pc.close(); } catch (e) {} }
  RTC.peers.clear(); if (RTC.me) { try { RTC.me.pc.close(); } catch (e) {} } RTC.me = null;
}
function rtcAddIce(p, c) { if (p.ready) p.pc.addIceCandidate(c).catch(() => {}); else (p.pend || (p.pend = [])).push(c); }
function rtcReady(p) { p.ready = true; for (const c of p.pend || []) p.pc.addIceCandidate(c).catch(() => {}); p.pend = null; }
function rtcGuestKick() { // (re)start my direct link once the server list is in
  if (RTC.pending) return; RTC.pending = true;
  (NET.iceP || Promise.resolve()).then(() => { RTC.pending = false; if (NET.role === 'guest') rtcGuestStart(); });
}
function netIce() {
  const base = API || location.origin;
  NET.iceP = Promise.race([fetch(base + '/api/ice').then(r => r.json()).then(d => { if (d && Array.isArray(d.iceServers) && d.iceServers.length) RTC_ICE = d.iceServers; }).catch(() => {}), new Promise(r => setTimeout(r, 2500))]);
}
function rtcGuestStart() {
  rtcClose(); if (!window.RTCPeerConnection) return; RTC.at = performance.now(); RTC.tries = (RTC.tries || 0) + 1;
  let pc; try { pc = new RTCPeerConnection({ iceServers: RTC_ICE }); } catch (e) { return; }
  const p = { pc };
  p.u = pc.createDataChannel('u', { ordered: false, maxRetransmits: 0 }); // snapshots + controls: newest wins, never wait for a lost one
  p.r = pc.createDataChannel('r', { ordered: true });                      // events (hits, parts, results): must arrive
  for (const ch of [p.u, p.r]) ch.onmessage = e => rtcGuestRx(e.data);
  pc.onicecandidate = e => { if (e.candidate) netSend({ rtc: { ic: e.candidate.toJSON() } }); };
  RTC.me = p;
  pc.createOffer().then(o => pc.setLocalDescription(o)).then(() => netSend({ rtc: { sdp: pc.localDescription.toJSON() } })).catch(() => {});
}
function rtcGuestSignal(sg) {
  const p = RTC.me; if (!p) return;
  if (sg.sdp) p.pc.setRemoteDescription(sg.sdp).then(() => rtcReady(p)).catch(() => {});
  else if (sg.ic) rtcAddIce(p, sg.ic);
}
function rtcHostSignal(pid, sg) {
  if (sg.sdp) {
    const old = RTC.peers.get(pid); if (old) { try { old.pc.close(); } catch (e) {} }
    let pc; try { pc = new RTCPeerConnection({ iceServers: RTC_ICE }); } catch (e) { return; }
    const p = { pc, pid }; RTC.peers.set(pid, p);
    pc.ondatachannel = e => { p[e.channel.label] = e.channel; e.channel.onmessage = ev => rtcHostRx(pid, p, ev.data); };
    pc.onicecandidate = e => { if (e.candidate) netSend({ rtcTo: pid, rtc: { ic: e.candidate.toJSON() } }); };
    pc.setRemoteDescription(sg.sdp).then(() => { rtcReady(p); return pc.createAnswer(); }).then(a => pc.setLocalDescription(a))
      .then(() => netSend({ rtcTo: pid, rtc: { sdp: pc.localDescription.toJSON() } })).catch(() => {});
  } else if (sg.ic) { const p = RTC.peers.get(pid); if (p) rtcAddIce(p, sg.ic); }
}
function rtcHostRx(pid, p, raw) {
  let m; try { m = JSON.parse(raw); } catch (e) { return; }
  p.lastRx = performance.now();
  if (m.c === 'rp') { try { p.u.send('{"c":"rpo","t":' + (+m.t || 0) + '}'); } catch (e) {} return; }
  netHostFrom(pid, m);
}
function rtcGuestRx(raw) {
  let m; try { m = JSON.parse(raw); } catch (e) { return; }
  RTC.lastRx = performance.now();
  if (m.c === 'rpo') { const r = performance.now() - m.t; NET.ping = Math.round(r); NET.rtt += (r / 1000 - NET.rtt) * .3; return; }
  netGuestData(m);
}
// host: send this tick's snapshot/events to every guest, directly where possible, through the server only if needed
function netBroadcast(snap, ev) {
  let needWs = false, sj = null, ej = null;
  const guests = ((NET.lobby && NET.lobby.players) || []).filter(p => p.pid !== PID);
  for (const g of guests) {
    const p = RTC.peers.get(g.pid);
    if (!rtcOk(p) || performance.now() - (p.lastRx || 0) > 1200) { needWs = true; if (!rtcOk(p)) continue; } // link gone quiet: also send through the server
    try {
      if (snap.m && snap.m.length) p.r.send(sj || (sj = JSON.stringify({ s: snap }))); // new cars must arrive
      else if (p.u.bufferedAmount < 65536) p.u.send(sj || (sj = JSON.stringify({ s: snap })));
      if (ev.length) p.r.send(ej || (ej = JSON.stringify({ e: ev, t: snap.t })));
    } catch (e) { needWs = true; }
  }
  if (needWs || !guests.length) netSend({ s: snap, e: ev });
}
function netSend(o) { try { if (NET.ws && NET.ws.readyState === 1) NET.ws.send(typeof o === 'string' ? o : JSON.stringify(o)); } catch (e) {} }
const FLAG = { dead: 1, braking: 2, reversing: 4, boost: 8, rage: 16, slam: 32, windup: 64, armor: 128, hb: 256 };
const P4 = ['hood', 'trunk', 'doorL', 'doorR'];
function carMeta(c) { return [c.id, c.type, c.styleId, c.col, c.isPlayer ? 1 : 0, c.pid || '', c.pname || '', c.boss ? 1 : 0, c.bossKind || '', c.cL || 0, c.cW || 0, c.phpMax || 0, c.twinIdx || 0, c.maxLost || 5, c.carName || '', Math.round(c.accel || 0), Math.round(c.maxSpeed || 0), +(c.turnRate || 0).toFixed(3), +(c.nitroEff || 1).toFixed(2), c.team == null ? -1 : c.team, c.bot ? 1 : 0, c.club || '', c.mod || '', c.crank | 0]; }
function netSnapshot() {
  NET.metaT -= 1; if (NET.metaT <= 0) { NET.metaT = 30; NET.metaSent.clear(); }
  const metas = [], cs = [];
  for (const c of cars) {
    if (!NET.metaSent.has(c.id)) { metas.push(carMeta(c)); NET.metaSent.add(c.id); }
    let f = 0; if (c.dead) f |= 1; if (c.braking) f |= 2; if (c.reversing) f |= 4; if (c.boost) f |= 8; if (c.rage) f |= 16; if (c.slam) f |= 32; if (c.ai && c.ai.mode === 'windup' && !c.isPlayer) f |= 64; if (c.armor) f |= 128; if (c.handbrake) f |= 256; if (c.lay === 'u') f |= 512; else if (c.lay === 'r') f |= 1024;
    let pm = 0; PARTS.forEach((p, i) => { if (c.parts[p]) pm |= 1 << i; });
    cs.push([c.id, Math.round(c.x), Math.round(c.y), +c.a.toFixed(3), Math.round(c.vx), Math.round(c.vy), f, pm, c.lost, Math.round(c.nitro * 100), Math.round(c.slip), c.php ? P4.map(p => c.php[p]) : 0, c.arm ? +c.arm.ang.toFixed(3) : 0, c.score || 0, c.kos || 0, c.isPlayer && NET.inT[c.pid] ? [NET.inT[c.pid][0], Math.round(performance.now() - NET.inT[c.pid][1])] : 0]);
  }
  netBroadcast({ t: Math.round(performance.now()), w: wave, wm: waveMode, it: +Math.max(0, introT).toFixed(2), sc: score, cb: [combo.n, +Math.max(0, combo.t).toFixed(2)], ar: arenaIdx, st: state, cars: cs, m: metas,
    pk: pickups.map(p => [p.x | 0, p.y | 0, p.k, +(p.life - p.t).toFixed(1)]), br: barrels.map(b => b.alive ? 1 : 0), cr: crusher ? [crusher.phase, +crusher.e.toFixed(2)] : 0, vs: versusOn() ? [+VS.matchT.toFixed(1), VS.score[0], VS.score[1], VS.bossState, VS.kind === 'bomb' ? bombState() : 0] : hideOn() ? [0, 0, 0, 0, 0, hrPack()] : 0 }, NET.ev);
  NET.ev = [];
}
function netLayoutMsg() { return ['ar', arenaIdx, { g: LAY.groups.map(g => [g.k, g.x | 0, g.y | 0]), b: LAY.barrels.map(b => [b[0] | 0, b[1] | 0]), o: LAY.oil.map(o => [o[0] | 0, o[1] | 0, o[2]]), p: LAY.puddles.map(p => [p.x | 0, p.y | 0, p.rx | 0, p.ry | 0, +p.rot.toFixed(2), p.seed]) }]; }
// guests: build the same arena layout the host rolled
function netApplyLayout(ai, L2) {
  arenaIdx = ai; arena = ARENA_ALL[ai] || ARENAS[0]; setWorld(arena);
  const M = ASSET.objm[arena.id] || {};
  LAY = arena === DEPOT ? depotLayout(L2.b) : arena === FDM ? fdLayout() : { fixed: arena.obst.filter(o => FIXED_OBST(o.k)), groups: L2.g.map(([k, x, y]) => ({ k, x, y, c: (M[k] || {}).c || [] })), barrels: L2.b, oil: L2.o,
    puddles: L2.p.map(([x, y, rx, ry, rot, seed]) => ({ x, y, rx, ry, rot, seed, dx: 0, dy: 0, vx: 0, vy: 0, rip: [] })) };
  wetMarks = []; mctx.clearRect(0, 0, W, H); clearSkids(); debris = [];
  OBST_C = []; for (const o of LAY.fixed.concat(LAY.groups)) for (const [dx, dy, r] of o.c) OBST_C.push({ x: o.x + dx, y: o.y + dy, r });
  barrels = LAY.barrels.map(([x, y]) => ({ x, y, r: 13, alive: true }));
  oilCv = LAY.oil.map(([x, y, r], i) => ({ x, y, r, cv: makeOil(r, i * 13 + ai * 7 + 3) }));
  const hz = HAZ[arena.id] || {}; crusher = hz.crusher ? Object.assign({ phase: 'idle', t: 4.5, e: 1, bt: 0 }, hz.crusher) : null;
}
function netGuestCar(m) {
  const [id, type, styleId, col, isP, pid, pname, boss, bossKind, cL, cW, phpMax, twinIdx, maxLost, carName, acc, ms, tr, ne, tm, bot, club, mod, crank] = m;
  let c = NET.byId.get(id);
  if (!c) { c = makeCar(0, 0, 0, col, !!isP, 1); c.id = id; c.init = false; NET.byId.set(id, c); }
  Object.assign(c, { type, styleId, col, isPlayer: !!isP, pid, pname, boss: !!boss, bossKind, cL: cL || undefined, cW: cW || undefined, phpMax, twinIdx, maxLost, carName });
  if (boss && !c.php) c.php = { hood: 2, trunk: 2, doorL: 2, doorR: 2 };
  if (bossKind === 'crane' && !c.arm) c.arm = { ang: 0, w: 1, len: 150, r: 19, cd: new Map() };
  if (acc) { c.accel = acc; c.maxSpeed = ms; c.turnRate = tr; c.nitroEff = ne; }
  if (isP) { const d = CAR_BY_ID[styleId]; c.perk = (d && d.perk) || ''; c.boostK = c.perk === 'burn' ? 1.5 : 1; c.driftK = c.perk === 'drift' ? 2.5 : 1; }
  c.team = tm >= 0 ? tm : undefined; c.bot = !!bot; c.club = club || ''; c.mod = mod || ''; c.crank = crank | 0;
  if (isP && pid === PID) player = c;
  return c;
}
// a car row from a snapshot -> car state (everything except position, which is interpolated)
function netRowState(c, d) {
  const f = d[6], wasDead = c.dead;
  { const lay = f & 512 ? 'u' : f & 1024 ? 'r' : 'g'; if (c === player && c.pred) { if (lay !== c.lay) { c._layMis = (c._layMis || 0) + 1; if (c._layMis > 15) { c.lay = lay; c.ramp = lay === 'r' && FDM ? fdRampAt(d[1], d[2]) : null; c._layMis = 0; } } else c._layMis = 0; } else { c.lay = lay; c.ramp = lay === 'r' && FDM ? fdRampAt(d[1], d[2]) || c.ramp : null; } }
  c.dead = !!(f & 1); c.braking = !!(f & 2); c.reversing = !!(f & 4); c.boost = !!(f & 8); c.rage = !!(f & 16); c.slam = (f & 32) ? (c.slam || { t: .85, max: .85 }) : null; c.armor = (f & 128) ? 1 : 0; c.handbrake = !!(f & 256);
  if (c.ai) c.ai.mode = (f & 64) ? 'windup' : 'chase';
  if (c.dead && !wasDead) { c.deadT = 0; c._deadAt = performance.now(); }
  let changed = false; PARTS.forEach((p, i) => { const on = !!(d[7] & (1 << i)); if (c.parts[p] !== on) { c.parts[p] = on; changed = true; } });
  if (changed || c.lost !== d[8] || wasDead !== c.dead) c._key = '';
  c.lost = d[8]; c.nitro = d[9] / 100; c.slip = d[10];
  if (d[11] && c.php) P4.forEach((p, i) => { c.php[p] = d[11][i]; });
  if (c.arm) c.arm.tang = d[12];
  c.score = d[13]; c.kos = d[14];
  return wasDead;
}
function netApplySnap(s) {
  for (const m of s.m || []) netGuestCar(m);
  if (s.t && NET.lastT && s.t <= NET.lastT) return; // an older snapshot arriving late over the direct link: skip it
  NET.lastT = s.t;
  const now = performance.now(), ht = s.t || now;
  // clock offset (local - host). Track the fastest delivery; let it drift up slowly so a route change can't freeze us.
  const o = now - ht;
  if (NET.off == null || o < NET.off) NET.off = o; else NET.off += Math.min(o - NET.off, 2);
  const late = o - NET.off; NET.jit += (late - NET.jit) * .1; NET.jpk = Math.max(late, (NET.jpk || 0) * .996); NET.lastSnapAt = now;
  // buffer: about 1.5 snapshots (30/s) plus enough to ride out the recent worst delay spikes (they decay over ~5 s)
  NET.interp = clamp((45 + Math.max(NET.jit * 2.2, NET.jpk * .85)) / 1000, .05, .35);
  const list = [];
  for (const d of s.cars) {
    const c = NET.byId.get(d[0]); if (!c) continue; list.push(c);
    (c.hist || (c.hist = [])).push([ht, d]);
    while (c.hist.length > 2 && c.hist[1][0] < ht - 1000) c.hist.shift();
    if (!c.init) { c.x = d[1]; c.y = d[2]; c.a = d[3]; c.vx = d[4]; c.vy = d[5]; c.init = true; netRowState(c, d); }
    if (c === player) netOwnAuth(c, d);
  }
  NET.list = list;
  wave = s.w; waveMode = s.wm; introT = s.it; score = s.sc; combo.n = s.cb[0]; combo.t = s.cb[1];
  pickups = s.pk.map(([x, y, k, rem]) => ({ x, y, k, t: 0, life: rem }));
  s.br.forEach((a, i) => { if (barrels[i]) barrels[i].alive = !!a; });
  if (crusher && s.cr) { crusher.phase = s.cr[0]; crusher.e = s.cr[1]; }
  if (s.vs) { if (s.vs[5]) { VS.kind = 'hide'; hrApply(s.vs[5]); } else { VS.matchT = s.vs[0]; VS.score = [s.vs[1], s.vs[2]]; VS.bossState = s.vs[3]; VS.kind = s.vs[4] ? 'bomb' : 'derby'; if (s.vs[4]) bombApply(s.vs[4]); } }
  if ($('hw').textContent != wave || NET.hudT-- <= 0) { NET.hudT = 8; updateHud(); }
}
// my own car: predicted locally, nudged toward what the host says
function netOwnAuth(c, d) {
  const wasDead = netRowState(c, d);
  if (c.dead) { c.pred = false; return; }
  // the host's copy of my car is about one round trip behind. Replay my own recent controls on top of it
  // (same physics as the host) to work out where it is "now", then ease toward that.
  // d[15] = [my send time of the last controls the host used, how long the host has been using them] -> exactly which of my
  // controls the host has already played, without guessing from ping
  const now = performance.now(), from = d[15] && d[15][0] ? clamp(d[15][0] + d[15][1], now - 1000, now) : now - clamp(NET.rtt, .03, .9) * 1000;
  const sim = Object.assign({}, c, { x: d[1], y: d[2], a: d[3], vx: d[4], vy: d[5], jtT: 0 });
  { let js = c.jseen | 0; for (const h of NET.inHist) { if (h[0] > from) break; js = h[5] | 0; } sim.jseen = js; sim.jseq = js; }
  let tPrev = from;
  for (const h of NET.inHist) { if (h[0] <= from) continue; const dt = Math.min(.05, (h[0] - tPrev) / 1000); tPrev = h[0]; if (dt <= 0) continue;
    sim.steer = h[1]; sim.throttle = h[2]; sim.handbrake = !!h[3]; sim.boost = !!h[4]; sim.jseq = h[5] | 0; sim.jdir = h[6] || 1; driveCar(sim, dt); netQuietCollide(sim, false); }
  const ex = sim.x - c.x, ey = sim.y - c.y, err = Math.hypot(ex, ey), dv = Math.hypot(sim.vx - c.vx, sim.vy - c.vy);
  if (!c.pred || wasDead || err > 110) { // first frame, respawn, teleport or a big knock: snap
    c.x = sim.x; c.y = sim.y; c.a = sim.a; c.vx = sim.vx; c.vy = sim.vy; c.cx = c.cy = c.ca = 0; c.pred = true; return;
  }
  c.cx = ex; c.cy = ey; c.ca = wrap(sim.a - c.a); // spread the fix over the next few frames
  const vk = dv > 140 ? .85 : .3; // a sudden velocity change means the host saw a collision: take it
  c.vx += (sim.vx - c.vx) * vk; c.vy += (sim.vy - c.vy) * vk;
}
// pure physics collisions for my predicted car (no sounds, sparks or barrel triggers; the host does those)
function netQuietCollide(c, withCars = true) {
  if (FDM && arena === FDM) fdCollide(c, true);
  const cs = corners(c); let minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9;
  for (const p of cs) { minX = Math.min(minX, p[0]); maxX = Math.max(maxX, p[0]); minY = Math.min(minY, p[1]); maxY = Math.max(maxY, p[1]); }
  if (minX < M) { c.x += M - minX; if (c.vx < 0) c.vx = -c.vx * .4; }
  if (maxX > W - M) { c.x -= maxX - (W - M); if (c.vx > 0) c.vx = -c.vx * .4; }
  if (minY < M) { c.y += M - minY; if (c.vy < 0) c.vy = -c.vy * .4; }
  if (maxY > H - M) { c.y -= maxY - (H - M); if (c.vy > 0) c.vy = -c.vy * .4; }
  for (const o of OBST_C) {
    const [lx, ly] = toLocal(c, o.x, o.y);
    const qx = clamp(lx, -(c.cL || L) / 2, (c.cL || L) / 2), qy = clamp(ly, -(c.cW || WD) / 2, (c.cW || WD) / 2);
    const dx = lx - qx, dy = ly - qy, dd = Math.hypot(dx, dy); if (dd >= o.r || dd < 1e-6) continue;
    const nl = dx / dd, ml = dy / dd, fx = Math.cos(c.a), fy = Math.sin(c.a), nx = nl * fx - ml * fy, ny = nl * fy + ml * fx, pen = o.r - dd;
    c.x -= nx * pen; c.y -= ny * pen; const vn = c.vx * nx + c.vy * ny; if (vn > 0) { c.vx -= 1.3 * vn * nx; c.vy -= 1.3 * vn * ny; }
  }
  // don't drive through other cars while waiting for the host to resolve the hit
  if (withCars) for (const o of cars) {
    if (o === c || o.dead) continue; if (Math.abs(o.x - c.x) > 90 || Math.abs(o.y - c.y) > 90) continue;
    const h = sat(c, o); if (!h) continue;
    c.x -= h.n[0] * h.depth * .6; c.y -= h.n[1] * h.depth * .6;
    const vn = (c.vx - o.vx) * h.n[0] + (c.vy - o.vy) * h.n[1];
    if (vn > 0) { // bounce now; the host confirms damage a moment later
      c.vx -= h.n[0] * vn * .9; c.vy -= h.n[1] * vn * .9;
      const now = performance.now();
      if (vn > 70 && !(NET.localHit && now - NET.localHit.t < 250)) { const hx = (c.x + o.x) / 2, hy = (c.y + o.y) / 2; NET.localHit = { t: now, x: hx, y: hy }; hitFx(hx, hy, vn); }
    }
  }
  c.oilT = 0; if (withCars) for (const o of oilCv) if (Math.hypot(c.x - o.x, c.y - o.y) < o.r * .85) c.oilT = .45;
}
// other cars: drawn a little in the past, smoothly between two real snapshots
function netInterpCar(c, rt) {
  const h = c.hist; if (!h || !h.length) return;
  let i = h.length - 1; while (i > 0 && h[i][0] > rt) i--;
  const A = h[i], B = h[i + 1], da = A[1];
  if (c._row !== da && c !== player) { c._row = da; netRowState(c, da); }
  if (!B) { // ran past the newest snapshot: coast on velocity for a moment
    const e = clamp((rt - A[0]) / 1000, 0, .3);
    c.x = da[1] + da[4] * e; c.y = da[2] + da[5] * e; c.a = da[3]; c.vx = da[4]; c.vy = da[5]; return;
  }
  const db = B[1], T = (B[0] - A[0]) / 1000, u = clamp((rt - A[0]) / (B[0] - A[0] || 1), 0, 1);
  if (T > 0 && T < .4 && Math.hypot(db[1] - da[1], db[2] - da[2]) < 200) { // cubic Hermite using both velocities: follows curves instead of cutting corners
    const u2 = u * u, u3 = u2 * u, h00 = 2 * u3 - 3 * u2 + 1, h10 = u3 - 2 * u2 + u, h01 = -2 * u3 + 3 * u2, h11 = u3 - u2;
    c.x = h00 * da[1] + h10 * T * da[4] + h01 * db[1] + h11 * T * db[4];
    c.y = h00 * da[2] + h10 * T * da[5] + h01 * db[2] + h11 * T * db[5];
  } else { c.x = da[1] + (db[1] - da[1]) * u; c.y = da[2] + (db[2] - da[2]) * u; }
  c.a = da[3] + wrap(db[3] - da[3]) * u;
  c.vx = da[4] + (db[4] - da[4]) * u; c.vy = da[5] + (db[5] - da[5]) * u;
}
function netMine(e) {
  if (!player) return false;
  if ((e[0] === 'p' || e[0] === 'k' || e[0] === 'e') && e[1] === player.id) return true;
  return e[0] === 'h' && Math.hypot(e[1] - player.x, e[2] - player.y) < 70;
}
function netEvents(evs) {
  for (const e of evs) {
    const k = e[0], c = typeof e[1] === 'number' ? NET.byId.get(e[1]) : null;
    if (k === 'p' && c) { c.parts[e[2]] = false; c._key = ''; partFx(c, e[2], e[3], e[4], e[5]); }
    else if (k === 'h') { const lh = NET.localHit; if (!(lh && performance.now() - lh.t < 650 && Math.hypot(e[1] - lh.x, e[2] - lh.y) < 90)) hitFx(e[1], e[2], e[3]); }
    else if (k === 'k' && c) { c.dead = true; c.deadT = 0; c._key = ''; killFx(c); }
    else if (k === 'bd' && c) bossDownFx(c);
    else if (k === 'md') { const a2 = cars.find(o => o.id === e[2]); if (a2) { if (e[1] === 'flip') { a2.hopT = .7; modFx('flip', a2); } else if (e[1] === 'plate') a2.modT = .35; else if (e[1] === 'door') { a2.doorT = .35; a2.doorS = e[3]; const t2 = null; } else if (e[1] === 'smoke') smokeOn(a2, e[3], e[4], e[5]); else if (e[1] === 'hook') { a2.hookT = .55; a2.hookId = e[3]; } } }
    else if (k === 'sp') SPIKES.push({ id: e[1], x: e[2], y: e[3], a: e[4], t: 12, owner: 0, hits: 0, got: [] });
    else if (k === 'sx') SPIKES = SPIKES.filter(q => q.id !== e[1]);
    else if (k === 'ol') modOil(e[1], e[2], e[3]);
    else if (k === 'go') GOO.push({ id: e[1], x: e[2], y: e[3], r: 44, t: 10, seed: e[4] });
    else if (k === 'gs') { const a2 = cars.find(o => o.id === e[1]); if (a2) { a2.gooT = e[2]; if (!hiddenFrom(a2)) addText(a2.x, a2.y - 40, 'GOOED! −30%', '#a8f070'); } }
    else if (k === 'bf') bombFx(e[1], e[2], e[3], e[4] < 0 ? null : e[4], e[5]);
    else if (k === 'x') boomFx(e[1], e[2], e[3]);
    else if (k === 't') texts.push({ x: e[1], y: e[2], text: e[3], color: e[4], t: 0, big: !!e[5] });
    else if (k === 'b') banner(e[1], e[2], e[3]);
    else if (k === 's' && SFX[e[1]] && SFX[e[1]].raw) SFX[e[1]].raw(...e.slice(2));
    else if (k === 'e' && c) emote(c, null, [e[2], e[3] || undefined]);
    else if (k === 'cr' && crusher) { shake = 26; boomSnd(); ring(crusher.x, crusher.y, 120, '#d8c8a8', .5, 9); }
    else if (k === 'ar') netApplyLayout(e[1], e[2]);
    else if (k === 'over') netShowResults(e[1]);
  }
}
// guests: smooth toward the host's positions, run only visual effects locally
function guestStep(dt) {
  modTimers(dt);
  if (player && !player.dead) {
    const l = keys.ArrowLeft || touch.left, r = keys.ArrowRight || touch.right, g = keys.ArrowUp || touch.gas, b = keys.ArrowDown || touch.brake;
    let st = (r ? 1 : 0) - (l ? 1 : 0), th = g ? 1 : (b ? -1 : 0);
    if (joy.active && joy.mag > .15) {
      const tgt = Math.atan2(joy.dy / TK, joy.dx), diff = wrap(tgt - player.a), m = clamp((joy.mag - .15) / .65, .3, 1);
      if (!joy.rev && Math.abs(diff) > 2.2) joy.rev = true; else if (joy.rev && Math.abs(diff) < 1.4) joy.rev = false;
      if (joy.rev) { const vf = player.vx * Math.cos(player.a) + player.vy * Math.sin(player.a), db = wrap(tgt - player.a - Math.PI); th = -m; st = vf > 25 ? 0 : clamp(-db * 2.6, -1, 1); }
      else { st = clamp(diff * 2.6, -1, 1); th = m; }
    } else joy.rev = false;
    if (hideOn() && (HR.phase === 'intro' || HR.phase === 'final' || (player.hr === 'seeker' && HR.phase === 'head'))) { st = 0; th = 0; }
    const nos = !!(keys.ShiftLeft || keys.ShiftRight || touch.nos) ? 1 : 0, hb = (keys.Space || touch.hand) ? 1 : 0;
    if (player.pred) { player.throttle = th; const tgt = joy.active && joy.mag > .15 ? Math.atan2(joy.dy / TK, joy.dx) : null; jTurnInput(player, tgt, joy.active && joy.rev, joy.mag, !!keys.ArrowLeft, !!keys.ArrowRight); }
    NET.myIn = [+st.toFixed(2), +th.toFixed(2), hb, nos, NET.emo, player.jseq | 0, player.jdir || 1, NET.passSeq | 0, NET.modSeq | 0];
    if (player.pred) { // run my car's physics right away so steering feels instant
      player.steer = st; player.throttle = th; player.handbrake = !!hb; player.boost = !!nos && player.nitro > 0 && th >= 0 && introT <= 0;
      const tn = performance.now(); NET.inHist.push([tn, st, th, hb, player.boost ? 1 : 0, player.jseq | 0, player.jdir || 1]); while (NET.inHist.length && NET.inHist[0][0] < tn - 1200) NET.inHist.shift();
      driveCar(player, dt);
      const k = Math.min(1, dt * 6); player.x += player.cx * k; player.y += player.cy * k; player.cx *= 1 - k; player.cy *= 1 - k;
      if (player.ca) { player.a += player.ca * k; player.ca *= 1 - k; }
      netQuietCollide(player);
    }
  } else NET.myIn = [0, 0, 0, 0, NET.emo];
  const tgt = performance.now() - (NET.off || 0) - NET.interp * 1000;
  if (NET.rt == null || Math.abs(tgt - NET.rt) > 600) NET.rt = tgt; else { NET.rt += dt * 1000; NET.rt += (tgt - NET.rt) * Math.min(1, dt * 2.5); } // drift gently toward the target instead of jumping
  const rt = NET.rt;
  while (NET.evq.length && NET.evq[0][0] <= rt) netEvents(NET.evq.shift()[1]);
  if (NET.evq.length > 60) netEvents(NET.evq.shift()[1]);
  if (NET.list) cars = NET.list;
  for (const c of cars) {
    if (!c.init) continue;
    if (!(c === player && c.pred)) netInterpCar(c, rt);
    if (c.arm && c.arm.tang != null) { c.arm.ang += wrap(c.arm.tang - c.arm.ang) * Math.min(1, dt * 14); const [px, py] = toWorld(c, -17.7, 0); c.arm.px = px; c.arm.py = py; c.arm.bx = px + Math.cos(c.arm.ang) * c.arm.len; c.arm.by = py + Math.sin(c.arm.ang) * c.arm.len; }
    if (c.slam) c.slam.t = Math.max(.05, c.slam.t - dt);
    if (c.dead) { c.deadT += dt; if (c.deadT < 4 && Math.random() < .5) smoke(c.x + rand(-8, 8), c.y + rand(-6, 6), c.deadT > 2, c.deadT < 2.2); continue; }
    const dmg = c.boss ? c.lost + 1 : c.lost;
    if (hiddenFrom(c)) { c.wp = null; continue; }
    if (dmg >= 2) { c.smT = (c.smT || 0) - dt; if (c.smT <= 0) { c.smT = dmg >= 4 ? .05 : dmg >= 3 ? .09 : .16; const [sx, sy] = toWorld(c, (c.cL || L) * .28, rand(-4, 4)); smoke(sx, sy, dmg >= 3, dmg >= 4 && Math.random() < .45); } }
    if (c.boost && Math.random() < .9) { const [ex, ey] = toWorld(c, -L / 2 - 2, rand(-4, 4)), fx = Math.cos(c.a), fy = Math.sin(c.a); parts.push({ x: ex, y: ey, vx: -fx * rand(120, 220) + c.vx * .6, vy: -fy * rand(120, 220) + c.vy * .6, life: rand(.1, .2), max: .2, size: rand(3, 5.5), sp: Math.random() < .4 ? 'blue' : 'fire2', type: 'fire', k: 4 }); }
    if (c.slip > 60) {
      const fx = Math.cos(c.a), fy = Math.sin(c.a), rx = -fy, ry = fx, junk = arena.id === 'junk', a = clamp((c.slip - 60) / 160, .14, .5);
      const W4 = [[-17, -10], [-17, 10], [16, -10], [16, 10]].map(([lx, ly]) => [c.x + fx * lx + rx * ly, c.y + fy * lx + ry * ly]);
      if (c.wp) { const sk = skidCtx(); for (let i = 0; i < 2; i++) { sk.strokeStyle = junk ? 'rgba(70,44,22,' + a + ')' : 'rgba(10,10,12,' + a + ')'; sk.lineWidth = 4.4; sk.lineCap = 'round'; sk.beginPath(); sk.moveTo(c.wp[i][0], c.wp[i][1]); sk.lineTo(W4[i][0], W4[i][1]); sk.stroke(); } }
      c.wp = W4;
    } else c.wp = null;
  }
  if (cars.length) { updatePuddles(dt); updateEmotes(dt); }
  for (const d of debris) { d.t += dt; d.x += d.vx * dt; d.y += d.vy * dt; d.a += d.spin * dt; d.vz -= 900 * dt; d.z += d.vz * dt; if (d.z <= 0) { d.z = 0; if (d.vz < -90) { d.vz = -d.vz * .38; d.spin *= .6; } else d.vz = 0; } const f = Math.exp(-(d.z > 0 ? .4 : 2.8) * dt); d.vx *= f; d.vy *= f; }
  debris = debris.filter(d => d.t < 17);
  for (const p of parts) { p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; const f = Math.exp(-p.k * dt); p.vx *= f; p.vy *= f; }
  parts = parts.filter(p => p.life > 0); if (parts.length > 800) parts.splice(0, parts.length - 800);
  for (const t of texts) { t.t += dt; t.y -= 26 * dt; } texts = texts.filter(t => t.t < 1.4);
  for (const r of rings) r.t += dt; rings = rings.filter(r => r.t < r.max);
  for (const p of pickups) p.life -= dt;
  hapTick(); shake *= Math.exp(-6 * dt); flashA *= Math.exp(-7 * dt); hurtA *= Math.exp(-3 * dt); HAP.ps = shake; HAP.ph = hurtA;
}
function netTick(rdt, raw) {
  netStatusTick();
  const ni = $('netInfo'), showNi = !!(NET.role && NET.started && state === 'play');
  if (ni.style.display !== (showNi ? '' : 'none')) ni.style.display = showNi ? '' : 'none';
  if (showNi && (NET.niT = (NET.niT || 0) - rdt) <= 0) { NET.niT = .5; const p = NET.ping || 0, col = p < 90 ? '#3ddc84' : p < 170 ? '#ffd166' : '#ff5a5a';
    ni.innerHTML = (NET.role === 'host' ? 'HOST · ' : '') + 'ping <b style="color:' + col + '">' + (p ? p + ' ms' : '...') + '</b>' + (NET.role === 'guest' ? ' · ' + (rtcDirect() ? 'direct' : 'relay') + ' · buffer ' + Math.round(NET.interp * 1000) + ' ms' : ' · direct ' + [...RTC.peers.values()].filter(rtcOk).length + '/' + Math.max(0, ((NET.lobby && NET.lobby.players) || []).length - 1)); }
  if (!NET.role || !NET.started) return;
  if (NET.role === 'host') {
    NET.snapT -= raw || rdt;
    if (NET.snapT <= 0) { NET.snapT = Math.max(-.034, NET.snapT) + 1 / 30; netSnapshot(); }
  } else if (state === 'play') {
    NET.sendT -= rdt;
    const cur = JSON.stringify(NET.myIn || [0, 0, 0, 0, 0]);
    const direct = rtcOk(RTC.me);
    if (NET.sendT <= 0 && (direct || cur !== NET.lastIn || NET.sendT < -.5 || NET.forceSend)) {
      const mi = NET.myIn || [0, 0, 0, 0, 0, 0, 1], msg = JSON.stringify({ i: mi.slice(0, 5).concat(Math.round(performance.now()), mi[5] | 0, mi[6] || 1, mi[7] | 0, mi[8] | 0) });
      let sent = false; if (direct) { try { RTC.me.u.send(msg); sent = true; } catch (e) {} }
      if (!sent) netSend(msg);
      NET.lastIn = cur; NET.sendT = 1 / 30; NET.forceSend = false;
    }
    { const nowR = performance.now(), wait = (RTC.tries || 0) < 4 ? 10000 : 30000; // direct link down for a while: try again (the relay carries on meanwhile)
      if (!NET.recon && !RTC.pending && (!rtcOk(RTC.me) || nowR - RTC.lastRx > 3000) && nowR - (RTC.at || 0) > wait) rtcGuestKick(); }
    if (rtcOk(RTC.me) && (RTC.rpT -= rdt) <= 0) { RTC.rpT = 1; try { RTC.me.u.send('{"c":"rp","t":' + performance.now() + '}'); } catch (e) {} }
  }
}
function netOnMessage(raw) {
  let m; try { m = JSON.parse(raw); } catch (e) { return; }
  if (m.c === 'lobby') { if (CH.room !== NET.room) { CH.room = NET.room; CH.msgs.r = []; CH.unread.r = 0; } lobChatPreview(); NET.lobby = m; NET.mode = m.mode; NET.joined = true; if (NET.role === 'guest' && NET.clubSent !== myClubId() + NET.room) { NET.clubSent = myClubId() + NET.room; netSend({ club: myClubId(), crank: myClubRank() }); netSend({ mod: GAR.equip }); netSend({ av: myAv() }); } if (NET.recon) { NET.recon = null; NET.hostAway = false; if (NET.role === 'guest' && !rtcOk(RTC.me)) rtcGuestKick(); } if (NET.role === 'host') vsSync(); renderMpLobby(); if (NET.role === 'guest' && !RTC.me) rtcGuestKick(); if (NET.role === 'host') for (const pid of [...RTC.peers.keys()]) if (!m.players.some(p => p.pid === pid)) { try { RTC.peers.get(pid).pc.close(); } catch (e) {} RTC.peers.delete(pid); } if (m.go && !NET.started) netStartGame(); return; }
  if (m.c === 'denied' && NET.recon) { netGiveUp(m.why === 'started' || m.why === 'gone' ? 'Lost connection to the room.' : null); return; }
  if (m.c === 'denied') { setTimeout(fetchPlayers, 300); mpMsg({ 'no-room': 'No room with that code. Check it and try again.', taken: 'That code is in use. Try again.', full: 'That room is full.', started: 'That match already started.' }[m.why] || 'Could not join.'); netLeave(true); return; }
  if (m.c === 'hostleft') { netLeave(true); if (state === 'play' || state === 'over') netShowResults({ hostLeft: true }); else mpMsg('The host left the room.'); return; }
  if (m.c === 'left') { delete NET.away[m.pid]; const c = cars.find(o => o.pid === m.pid && o.isPlayer); if (c) c.gone = true; if (c && !c.dead && NET.started) { killCar(c, null); addText(c.x, c.y - 60, (c.pname || 'PLAYER').toUpperCase() + ' LEFT', '#cfd6e2'); } delete NET.inputs[m.pid]; return; }
  if (m.c === 'away') { NET.away[m.pid] = 1; const c = cars.find(o => o.pid === m.pid && o.isPlayer); if (c && NET.started) addText(c.x, c.y - 60, (c.pname || 'PLAYER').toUpperCase() + ' RECONNECTING...', '#ffd166'); return; }
  if (m.c === 'back') { delete NET.away[m.pid]; const c = cars.find(o => o.pid === m.pid && o.isPlayer); if (c) { c.gone = false; if (NET.started) addText(c.x, c.y - 60, (c.pname || 'PLAYER').toUpperCase() + ' IS BACK', '#3ddc84'); } NET.metaSent.clear(); return; }
  if (m.c === 'chat') { chatRoomIn(m); return; }
  if (m.c === 'hostaway') { NET.hostAway = true; return; }
  if (m.c === 'hostback') { NET.hostAway = false; return; }
  if (m.c === 'pong') { if (rtcDirect()) return; const r = performance.now() - m.t; NET.ping = Math.round(r); NET.rtt += (r / 1000 - NET.rtt) * (NET.rtt > .5 ? 1 : .3); return; }
  if (NET.role === 'host' && m.f) { if (m.d) { if (m.d.rtc) rtcHostSignal(m.f, m.d.rtc); else netHostFrom(m.f, m.d); } return; }
  if (m.vs) { if (NET.role === 'guest') { NET.vs = m.vs; NET.clubs = m.vs.clubs || {}; renderMpLobby(); } return; }
  if (m.rtcTo) { if (m.rtcTo === PID && NET.role === 'guest') rtcGuestSignal(m.rtc); return; }
  if (m.c === 'hostleft') return;
  if (NET.role === 'guest' && !rtcDirect()) netGuestData(m); // when the direct link is flowing, ignore the relay copy
}
function netHostFrom(pid, d) { if (d.vq) { vsRequest(pid, d.vq); return; } if (d.club != null) { NET.clubs[pid] = CLUB_BY[d.club] ? d.club : ''; NET.cranks[pid] = clamp(d.crank | 0, 0, 5); vsSync(); return; } if (d.mod != null) { NET.mods[pid] = CMOD_BY[d.mod] ? d.mod : ''; return; } if (d.av != null) { NET.avs[pid] = String(d.av).replace(/[^a-z0-9.]/gi, '').slice(0, 90); return; } if (d.i) { NET.inputs[pid] = d.i; NET.inT[pid] = [+d.i[5] || 0, performance.now()]; } }
function netGuestData(m) {
  if (m.s && NET.started) netApplySnap(m.s);
  const t = (m.s && m.s.t) || m.t;
  if (m.e && m.e.length) { if (t && NET.started) { const mine = m.e.filter(netMine), rest = m.e.filter(e => !netMine(e)); if (mine.length) netEvents(mine); if (rest.length) { NET.evq.push([t, rest]); NET.evq.sort((a, b) => a[0] - b[0]); } } else netEvents(m.e); }
}
function netConnect(code, create, mode, resume) {
  if (!resume) LOCAL_TEAM = false;
  if (!resume) {
    netLeave(true);
    pname = ($('pname').value || '').trim().slice(0, 12) || 'Player'; try { localStorage.setItem('scrapArenaName', pname); } catch (e) {}
    NET.conn = { code, create, mode: mode || 'coop' }; NET.joined = false; NET.recon = null; NET.hostAway = false; NET.away = {}; RTC.tries = 0; netIce();
  } else { const o = NET.ws; NET.ws = null; if (o) { try { o.onclose = o.onmessage = null; o.close(); } catch (e) {} } }
  clearInterval(NET.pingI);
  const base = (API || location.origin).replace(/^http/, 'ws');
  const q = new URLSearchParams({ pid: PID, name: pname, car: mpCar, create: create ? '1' : '0', mode: (NET.conn && NET.conn.mode) || 'coop', max: '6', cmax: '2' });
  if (resume) q.set('re', '1');
  let ws; try { ws = new WebSocket(base + '/api/room/' + code + '/ws?' + q); } catch (e) { if (resume) netLost(); else mpMsg('Could not connect.'); return; }
  NET.ws = ws; NET.wsAt = NET.lastWsRx = performance.now();
  if (!resume) { NET.room = code; NET.role = create ? 'host' : 'guest'; NET.started = false; mpMsg('Connecting...'); }
  ws.onopen = () => { if (!resume) mpMsg(''); NET.lastWsRx = performance.now(); netSend({ c: 'ping', t: performance.now() }); clearInterval(NET.pingI); NET.pingI = setInterval(() => netSend({ c: 'ping', t: performance.now() }), 2000); };
  ws.onmessage = e => { NET.lastWsRx = performance.now(); netOnMessage(e.data); };
  ws.onclose = () => { if (NET.ws === ws) netLost(); };
}
// connection dropped (phone switched apps, changed network, lost signal...): keep the match going and reconnect quietly
const RECON_MS = 28000;
function netLost() {
  if (!NET.role || !NET.conn) return;
  if (!NET.joined) { const w = NET.ws; NET.ws = null; netLeave(true); if (!$('mpPanel').classList.contains('hidden')) mpMsg('Could not connect. Check your connection and try again.'); return; }
  const now = performance.now();
  if (!NET.recon) NET.recon = { until: now + RECON_MS, n: 0 };
  if (now > NET.recon.until) { netGiveUp(); return; }
  if (NET.ws) { const o = NET.ws; NET.ws = null; try { o.onclose = o.onmessage = null; o.close(); } catch (e) {} }
  clearTimeout(NET.reconT);
  NET.reconT = setTimeout(netRetry, Math.min(2500, 250 + 400 * NET.recon.n));
}
function netRetry() { clearTimeout(NET.reconT); if (!NET.role || !NET.recon || !NET.conn) return; NET.recon.n++; netConnect(NET.conn.code, NET.conn.create, NET.conn.mode, true); }
function netGiveUp(why) {
  const was = NET.started && state === 'play'; NET.recon = null; clearTimeout(NET.reconT); netLeave(true);
  if (was) netShowResults({ hostLeft: true, lost: true }); else { renderMpLobby(); mpMsg(why || 'Lost connection to the room.'); }
}
// watchdog: a socket can die without telling us (mobile networks). No message for 6 s = treat it as dropped.
setInterval(() => {
  if (!NET.role || !NET.conn) return;
  const now = performance.now();
  if (NET.recon) { if (now > NET.recon.until) netGiveUp(); else if (NET.ws && NET.ws.readyState === 0 && now - NET.wsAt > 5000) netLost(); return; }
  if (NET.ws && now - NET.lastWsRx > 6000) netLost();
}, 1000);
function netWake() { // back in the app / back online: check the link straight away
  if (!NET.role || !NET.conn || !NET.joined) return;
  if (NET.recon) { NET.recon.until = Math.max(NET.recon.until, performance.now() + 8000); netRetry(); return; }
  if (!NET.ws || NET.ws.readyState !== 1 || performance.now() - NET.lastWsRx > 2500) netLost();
}
addEventListener('visibilitychange', () => { if (!document.hidden) netWake(); });
addEventListener('online', netWake);
addEventListener('pageshow', netWake);
function netStatusTick() {
  const el = $('netStatus'); let t = '';
  if (NET.role && NET.joined) {
    if (NET.recon) t = 'Connection lost · reconnecting...';
    else if (NET.role === 'guest' && NET.hostAway) t = 'Host lost connection · waiting for them...';
    else if (NET.role === 'guest' && NET.started && state === 'play' && NET.lastSnapAt && performance.now() - NET.lastSnapAt > 1500) t = 'Waiting for the host...';
  }
  if (el.textContent !== t) { el.textContent = t; el.style.display = t ? '' : 'none'; }
}
function netLeave(quiet) {
  const ws = NET.ws; NET.ws = null; clearInterval(NET.pingI); clearTimeout(NET.reconT); NET.recon = null; NET.conn = null; NET.joined = false; NET.hostAway = false; NET.away = {}; rtcClose();
  if (ws) { try { if (ws.readyState === 1) ws.send('{"c":"bye"}'); ws.onclose = ws.onmessage = null; ws.close(); } catch (e) {} }
  NET.role = null; NET.started = false; NET.lobby = null; NET.byId.clear(); NET.inputs = {}; NET.ev = []; NET.overArmed = false;
  document.body.classList.remove('mp');
  if (!quiet) renderMpLobby();
}
function netStartGame() {
  HRX.cc = 0; HRX.round = 0; podClear(); NET.started = true; NET.overArmed = false; NET.emo = 0; NET.emoSeen = {}; NET.myLost = null; NET.evq = []; NET.inHist = []; NET.inT = {}; NET.off = null; NET.rt = null; NET.localHit = null; NET.lastT = 0; NET.jit = 0; NET.jpk = 0; NET.acc = 0; NET.lastSnapAt = 0; NET.list = null;
  $('mpPanel').classList.add('hidden'); $('overlay').classList.add('hidden'); $('card').classList.remove('over');
  document.body.classList.add('mp'); document.body.classList.toggle('vs', NET.lobby.mode === 'versus');
  LOCAL_TEAM = false; BOMB.round = 0; BOMB.st = 'off'; $('clubAwardBox').innerHTML = '';
  if (NET.lobby.mode === 'versus') Object.assign(VS, { matchT: VS_LEN, score: [0, 0], bossState: 0, kind: NET.vs.kind === 'bomb' ? 'bomb' : NET.vs.kind === 'hide' ? 'hide' : 'derby' });
  if (VS.kind === 'hide' && NET.lobby.mode === 'versus') fdLoadArt();
  gameMode = 'waves'; devRun = false; daily = null;
  const a = audio(); if (a && a.resume) a.resume(); startEngine();
  if (isTouch && fsOK && !fsEl()) setFullscreen(true);
  if (NET.role === 'host') {
    NET.mode = NET.lobby.mode; NET.vsArena = NET.mode === 'versus' && NET.vs.kind === 'bomb' && DEPOT ? DEPOT_IDX : (Math.random() * 3) | 0;
    if (NET.mode === 'versus') { vsSync(true); const bk = NET.vs.kind === 'bomb', hk = NET.vs.kind === 'hide'; Object.assign(VS, { matchT: VS_LEN, score: [0, 0], boss: bk || hk ? 'none' : vsVoteResult(), bossState: 0, warned: false, kind: bk ? 'bomb' : hk ? 'hide' : 'derby' }); }
    cars = []; debris = []; parts = []; texts = []; rings = []; pickups = []; booms = []; emotes = [];
    wave = 0; score = 0; shake = 0; gameOverT = 0; paused = false; hitStop = 0; slowT = 0; flashA = 0; hurtA = 0; combo.n = 0; combo.t = 0;
    seenTypes = new Set(); scrap = 0; scrapItems = []; UP.armor = UP.nitro = UP.ram = 0; arenaIdxPrev = -1; arenaIdx = -1; kills = 0; runT0 = performance.now(); srand = Math.random;
    mctx.clearRect(0, 0, W, H); clearSkids();
    const ps = NET.lobby.players.slice().sort((a2, b2) => (b2.host ? 1 : 0) - (a2.host ? 1 : 0));
    ps.forEach((p, i) => {
      const c = makeCar(W / 2, H / 2, 0, PLAYER_COL, true, 1); c.pid = p.pid; c.pname = p.name;
      applyCar(c, CAR_BY_ID[p.car] || CAR_BY_ID.cruiser); c.score = 0; c.kos = 0; c.deaths = 0; c.dmg = 0; c.bossDmg = 0; c.plants = 0; c.stops = 0; c.carries = 0; c.picks = 0; c.club = p.pid === PID ? myClubId() : (NET.clubs[p.pid] || ''); c.crank = p.pid === PID ? myClubRank() : (NET.cranks[p.pid] | 0); c.av = p.pid === PID ? myAv() : (NET.avs[p.pid] || ''); c.mod = p.pid === PID ? GAR.equip : (NET.mods[p.pid] || ''); SPIKES = [];
      if (NET.lobby.mode === 'versus') { const si = NET.vs.slots.indexOf(p.pid); c.slot = si < 0 ? 0 : si % 3; c.team = si >= 3 ? 1 : 0; }
      cars.push(c);
      if (p.pid === PID) player = c;
    });
    if (NET.mode === 'versus' && VS.kind === 'bomb') { let bi = (Math.random() * 12) | 0; for (let i = 0; i < 6; i++) if (!NET.vs.slots[i] || !ps.some(p => p.pid === NET.vs.slots[i])) cars.push(makeBot(i >= 3 ? 1 : 0, i % 3, bi++, 1)); bombSlow(); }
    state = 'play'; NET.metaSent.clear(); NET.metaT = 0;
    const realSet = setArena; // broadcast the arena layout whenever it changes
    if (VS.kind === 'hide' && NET.mode === 'versus') { hrNetStart(); nev(...netLayoutMsg()); netSnapshot(); }
    else { startWave(); if (VS.kind === 'bomb' && NET.mode === 'versus') { bombBases(); bombRound(true); } nev(...netLayoutMsg()); resetPlayerPos(); netSnapshot(); }
  } else {
    cars = []; player = null; debris = []; parts = []; texts = []; rings = []; pickups = []; emotes = []; NET.byId.clear();
    wave = 0; score = 0; shake = 0; paused = false; hurtA = 0; flashA = 0;
    mctx.clearRect(0, 0, W, H); clearSkids(); state = 'play';
  }
  updateHud();
}
function teamPayload(mode) {
  const hs = cars.filter(c => c.isPlayer);
  const r = { mode, wave, score, players: hs.map(c => [c.pname, c.carName, c.score || 0, c.kos || 0, c.dead ? 1 : 0, c.pid, c.team | 0, c.deaths || 0, Math.round(c.dmg || 0), Math.round(c.bossDmg || 0), c.plants || 0, c.stops || 0, c.bot ? 1 : 0, c.club || '', c.picks || 0]) };
  r.pod = podPayload(hs);
  if (mode === 'versus') r.vs = { score: VS.score.slice(), winner: VS.score[0] > VS.score[1] ? 0 : VS.score[1] > VS.score[0] ? 1 : -1, boss: VS.boss, bossState: VS.bossState, kind: VS.kind };
  return r;
}
function vsResultsHtml(r) {
  if (r.vs && r.vs.kind === 'bomb') return bombResultsHtml(r);
  const P = r.players.map(p => ({ name: p[0], car: p[1], pts: p[2], k: p[3], pid: p[5], team: p[6], d: p[7], dmg: p[8], boss: p[9] }));
  const tot = P.reduce((a2, p) => a2 + p.dmg, 0) || 1, mvp = P.slice().sort((a2, b2) => b2.pts - a2.pts)[0];
  const row = p => '<tr class="' + (p.pid === PID ? 'me' : '') + '"><td><i style="background:' + TEAM_COL[p.team] + '"></i>' + esc(p.name) + (mvp && p === mvp ? ' ⭐' : '') + '<small>' + esc(p.car) + '</small></td><td>' + p.k + '</td><td>' + p.d + '</td><td>' + (p.k / Math.max(1, p.d)).toFixed(1) + '</td><td>' + Math.round(p.dmg / tot * 100) + '%</td><td>' + (p.boss || '-') + '</td><td>' + p.pts + '</td></tr>';
  const body = [0, 1].map(t => P.filter(p => p.team === t).sort((a2, b2) => b2.pts - a2.pts).map(row).join('')).join('');
  const bossTxt = r.vs.boss === 'none' ? 'No boss' : BOSS_INFO[r.vs.boss].name + (r.vs.bossState === 2 ? ' wrecked' : ' survived');
  return '<div class="vsRes"><div class="sc"><b style="color:' + TEAM_COL[0] + '">BLUE ' + r.vs.score[0] + '</b><span>–</span><b style="color:' + TEAM_COL[1] + '">' + r.vs.score[1] + ' RED</b></div><div class="sub">3:00 Team Derby · kill +' + VS_KILL + ' · ' + bossTxt + '</div>' +
    '<table><tr><th>Player</th><th>K</th><th>D</th><th>K/D</th><th>DMG</th><th>Boss</th><th>Pts</th></tr>' + body + '</table></div>';
}
function bombResultsHtml(r) {
  const P = r.players.map(p => ({ name: p[0], car: p[1], pts: p[2], k: p[3], pid: p[5], team: p[6], d: p[7], plants: p[10] || 0, stops: p[11] || 0, bot: p[12], club: p[13] }));
  const mvp = P.slice().sort((a2, b2) => b2.pts - a2.pts)[0];
  const row = p => '<tr class="' + (p.pid === PID ? 'me' : '') + '"><td><i style="background:' + TEAM_COL[p.team] + '"></i>' + (p.club && CLUB_BY[p.club] ? '<img class="cb" src="' + clubBadgeUrl(p.club) + '" alt="">' : '') + esc(p.name) + (p.bot ? ' <em class="bot">BOT</em>' : '') + (mvp && p === mvp ? ' ⭐' : '') + '<small>' + esc(p.car) + '</small></td><td>' + p.plants + '</td><td>' + p.stops + '</td><td>' + p.k + '</td><td>' + p.d + '</td><td>' + p.pts + '</td></tr>';
  const body = [0, 1].map(t => P.filter(p => p.team === t).sort((a2, b2) => b2.pts - a2.pts).map(row).join('')).join('');
  return '<div class="vsRes"><div class="sc"><b style="color:' + TEAM_COL[0] + '">BLUE ' + r.vs.score[0] + '</b><span>–</span><b style="color:' + TEAM_COL[1] + '">' + r.vs.score[1] + ' RED</b></div><div class="sub">💣 Bomb Run · rounds won · first to ' + BOMB_WIN + '</div>' +
    '<table><tr><th>Player</th><th>💣</th><th>🛑</th><th>K</th><th>D</th><th>Pts</th></tr>' + body + '</table><div class="sub" style="margin-top:4px">💣 bases blown up · 🛑 bomb carriers stopped</div></div>';
}
function netShowResults(r) { try { netShowResultsInner(r); } catch (e) { resultsFailSafe(e); } }
function netShowResultsInner(r) {
  showAgain('');
  if (NET.role === 'host' && NET.started && !r.hostLeft) {
    const hs = cars.filter(c => c.isPlayer);
    if (VS.kind === 'hide') for (const c of cars) c.score = HR.res[c.pid] ? Math.round(HR.res[c.pid].t * 10) : 0;
    r = teamPayload(NET.mode); if (VS.kind === 'hide') r.hr = hrPack();
    nev('over', r); netSnapshot(); NET.started = false; netSend({ c: 'reset' });
  } else if (NET.role === 'guest') NET.started = false;
  state = 'over'; paused = false; $('pauseMenu').classList.add('hidden'); document.body.classList.remove('mp', 'vs');
  const h1 = $('overlay').querySelector('#card h1');
  $('card').classList.remove('teamRes', 'spBomb'); $('clubAwardBox').innerHTML = ''; lastPod = null; podBtn(); if (!r.hostLeft && r.pod) setTimeout(() => showPodium(r.pod), 400);
  if (!r.hostLeft && r.hr && hrNetResults(r)) return;
  if (r.hostLeft) { h1.innerHTML = 'MATCH <span>ENDED</span>'; $('final').textContent = r.lost ? 'Lost connection to the room.' : 'The host left the room.'; }
  else {
    if (r.mode === 'versus' && r.vs) {
      const w = r.vs.winner; h1.innerHTML = w < 0 ? "IT'S A <span>DRAW</span>" : '<span style="color:' + TEAM_COL[w] + '">' + TEAM_NAME[w] + '</span> TEAM WINS!';
      $('final').innerHTML = vsResultsHtml(r); $('clubAwardBox').innerHTML = clubAwardHtml(clubAward(r)); try { achTeam(r, false); } catch (e) {}
      $('card').classList.add('over', 'teamRes'); $('card').classList.remove('spBomb'); $('overlay').classList.remove('hidden');
      netResUi(!!NET.ws);
      return;
    }
    const win = r.winner && r.players.find(p => p[5] === r.winner);
    h1.innerHTML = r.mode === 'versus' ? (win ? esc(win[0]).toUpperCase() + ' <span>WINS!</span>' : 'NO <span>WINNER</span>') : 'TEAM <span>WRECKED</span>';
    const rows = r.players.slice().sort((a2, b2) => r.mode === 'versus' ? (a2[4] - b2[4]) || (b2[2] - a2[2]) : 0)
      .map(p => esc(p[0]) + ' (' + esc(p[1]) + ')' + (r.mode === 'versus' ? ' - ' + p[2] + ' pts, ' + p[3] + ' KO' : '') + (p[4] ? '' : ' ✓')).join('  •  ');
    $('final').textContent = (r.mode === 'versus' ? 'Versus Derby  •  ' : 'Co-op  •  reached wave ' + r.wave + '  •  team score ' + r.score + '  •  ') + rows;
    try { $('clubAwardBox').innerHTML = clubAwardHtml(clubAward(r)); achTeam(r, false); } catch (e) {}
  }
  $('card').classList.add('over'); $('overlay').classList.remove('hidden'); for (const id of ['go', 'goCont', 'goDaily', 'goBomb', 'goOnline']) $(id).classList.remove('again');
  netResUi(!!NET.ws);
}
// ---- team versus lobby: the host keeps the slot list and the boss votes and shares them ----
function vsSync(quiet) {
  const V = NET.vs, ps = (NET.lobby && NET.lobby.players) || [], ids = new Set(ps.map(p => p.pid));
  V.slots = V.slots.map(p => ids.has(p) ? p : '');
  for (const k of Object.keys(V.votes)) if (!ids.has(k)) delete V.votes[k];
  for (const p of ps) if (!V.slots.includes(p.pid)) {
    const nb = V.slots.slice(0, 3).filter(Boolean).length, nr = V.slots.slice(3).filter(Boolean).length;
    const order = nb <= nr ? [0, 1, 2, 3, 4, 5] : [3, 4, 5, 0, 1, 2], i = order.find(j => !V.slots[j]); if (i != null) V.slots[i] = p.pid;
  }
  NET.clubs[PID] = myClubId(); V.clubs = NET.clubs; netSend({ vs: V }); if (!quiet) renderMpLobby();
}
function vsRequest(pid, q) {
  const V = NET.vs; if (NET.started) return;
  if (q.slot != null && q.slot >= 0 && q.slot < 6 && !V.slots[q.slot]) { V.slots = V.slots.map(p => p === pid ? '' : p); V.slots[q.slot] = pid; }
  if (q.vote && ['dozer', 'crane', 'twin', 'none'].includes(q.vote)) V.votes[pid] = q.vote;
  if (q.kind && pid === PID && ['derby', 'bomb', 'hide'].includes(q.kind)) V.kind = q.kind;
  vsSync();
}
function vsAct(q) { if (NET.role === 'host') vsRequest(PID, q); else netSend({ vq: q }); }
function vsVoteResult() {
  const n = { dozer: 0, crane: 0, twin: 0, none: 0 }; for (const v of Object.values(NET.vs.votes)) n[v]++;
  const top = Math.max(...Object.values(n)); if (!top) return 'none';
  const tied = Object.keys(n).filter(k => n[k] === top); return tied[(Math.random() * tied.length) | 0];
}
const BTHURL = {}, BLOBURL = {};
// lobby re-renders often: point <img> at short blob: URLs instead of pasting 100 KB data: URIs into the HTML each time
function blobUrl(d) { if (!d || !d.startsWith('data:')) return d || ''; if (BLOBURL[d.length + d.slice(-40)]) return BLOBURL[d.length + d.slice(-40)];
  const [h, b64] = d.split(','), mime = h.slice(5).split(';')[0], bin = atob(b64), u8 = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
  return (BLOBURL[d.length + d.slice(-40)] = URL.createObjectURL(new Blob([u8], { type: mime }))); }
const showUrl = id => blobUrl(ASSET.show[id]), tileUrl = id => blobUrl((ASSET.tile && ASSET.tile[id]) || ASSET.show[id]);
function bossPic(k) { if (BTHURL[k] == null) { if (ASSET.boss && ASSET.boss[k]) BTHURL[k] = blobUrl(ASSET.boss[k]); else { const cv = bossThumb(k); BTHURL[k] = cv ? blobUrl(cv.toDataURL()) : ''; } } return BTHURL[k]; }
function vsLobbyHtml(L2) {
  const V = NET.vs, byPid = Object.fromEntries(L2.players.map(p => [p.pid, p]));
  const box = i => { const pid = V.slots[i], p = pid && byPid[pid];
    if (!p) return '<button class="vsBox empty" data-slot="' + i + '"><span>＋ Join</span>' + (V.kind === 'bomb' ? '<small class="botSeat">🤖 bot drives here</small>' : '') + '</button>';
    const cl = pid === PID ? myClubId() : (NET.clubs[pid] || '');
    return '<div class="vsBox' + (pid === PID ? ' me' : '') + '"><img src="' + tileUrl(p.car) + '" alt="">' + (cl && CLUB_BY[cl] ? '<img class="cb" src="' + clubBadgeUrl(cl) + '" alt="">' : '') + '<div class="cap"><span>' + esc(p.name) + (pid === PID ? ' (you)' : '') + '</span><small>' + (p.away ? 'RECONNECTING · ' : p.host ? 'HOST · ' : '') + esc((CAR_BY_ID[p.car] || {}).name || '') + '</small></div></div>'; };
  const row = t => '<div class="vsRow t' + t + '"><b>' + TEAM_NAME[t] + '</b>' + [0, 1, 2].map(j => box(t * 3 + j)).join('') + '</div>';
  const n = { dozer: 0, crane: 0, twin: 0, none: 0 }; for (const v of Object.values(V.votes)) n[v]++;
  const mine = V.votes[PID];
  const opt = (k, label) => '<button class="vsVote' + (mine === k ? ' on' : '') + '" data-vote="' + k + '">' + (k !== 'none' && bossPic(k) ? '<img src="' + bossPic(k) + '" alt="">' : '<i>🚫</i>') + '<div class="cap"><span>' + label + '</span><em>' + n[k] + ' vote' + (n[k] === 1 ? '' : 's') + '</em></div></button>';
  const kinds = '<div class="vsKinds">' + [['derby', '💥 TEAM DERBY', 'Most points in 3:00'], ['bomb', '💣 BOMB RUN', 'Rounds · one life each · bots fill seats'], ['hide', '👀 HIDE & RUN', 'Everyone hides once · 2–6']].map(([k, t, d]) => '<button class="vsKind' + ((V.kind || 'derby') === k ? ' on' : '') + '" data-kind="' + k + '"' + (NET.role === 'host' ? '' : ' disabled') + '><b>' + t + '</b><small>' + d + '</small></button>').join('') + '</div>';
  if (V.kind === 'hide') { fdLoadArt(); return kinds + '<div class="hrLobby"><div class="hrLobbyPl">' + L2.players.map(p => '<div class="pl"><img src="' + tileUrl(p.car) + '"><span>' + esc(p.name) + (p.pid === PID ? ' (you)' : '') + '</span><small>' + (p.host ? 'HOST' : 'READY') + '</small></div>').join('') + '</div><div class="vsBossCol"><h4>👀 HIDE &amp; RUN <small>Foundry District</small></h4><ol><li>Each round one driver hides with an <b>8 s head start</b>; everyone else seeks.</li><li>One touch from a seeker ends the round. <b>90 s</b> = escaped.</li><li>Seekers get clues. Everyone hides once; the <b>longest survival</b> wins.</li></ol></div></div>'; }
  if (V.kind === 'bomb') return kinds + '<div class="vsTeams">' + row(0) + row(1) + '</div><div class="vsBossCol bombCol"><h4>💣 BOMB RUN <small>3v3 · first to 3 rounds</small></h4><ol><li><b>One life per round</b>: wrecked cars sit out until the next one.</li><li>Plant the bomb (<b style="color:#ffb020">amber ring</b>) in one of their sites for <b>5 s</b>, or wreck their whole team.</li><li>75 s clock: more cars left wins the round. Pass with F / PASS.</li><li>🔧 Repair kits turn up now and then.</li></ol><p>Empty seats are filled with bots 🤖</p></div>';
  return kinds + '<div class="vsTeams">' + row(0) + row(1) + '</div><div class="vsBossCol"><h4>BOSS VOTE <small>arrives at 1:00 · +' + VS_BOSS_PTS + '</small></h4><div class="vsVotes">' + opt('dozer', 'The Dozer') + opt('crane', 'The Crane') + opt('twin', 'The Twins') + opt('none', 'No boss') + '</div></div>';
}
document.addEventListener('click', e => { const t = e.target.closest('#mpPlayers [data-slot], #mpPlayers [data-vote], #mpPlayers [data-kind]'); if (!t) return; if (t.dataset.slot != null) vsAct({ slot: +t.dataset.slot }); else if (t.dataset.kind) vsAct({ kind: t.dataset.kind }); else vsAct({ vote: t.dataset.vote }); });
// ---- lobby UI ----
let mpCar = lsGet('scrapArenaMpCar', 'cruiser');
function mpMsg(t) { const a = $('mpMsg'), b = $('mpMsg2'); if (a) a.textContent = t; if (b) b.textContent = t; }
function mpCarChips(el) {
  el.innerHTML = '';
  if (carLocked(CAR_BY_ID[mpCar] || CARS[0])) { mpCar = 'cruiser'; lsSet('scrapArenaMpCar', mpCar); }
  for (const d of CARS) { const b = document.createElement('button'), lk = carLocked(d); b.textContent = (lk ? '🔒 ' : '') + d.name; b.className = (mpCar === d.id ? 'on' : '') + (lk ? ' lk' : ''); b.disabled = lk; if (lk) b.title = 'Reach wave ' + d.unlock + ' in Waves to unlock'; b.onclick = () => { if (lk) return; mpCar = d.id; lsSet('scrapArenaMpCar', mpCar); netSend({ c: 'car', car: mpCar }); renderMpLobby(); }; el.appendChild(b); }
}
function renderMpLobby() {
  const inRoom = !!NET.ws && !!NET.lobby;
  $('mpHome').classList.toggle('hidden', inRoom); $('mpLobby').classList.toggle('hidden', !inRoom);
  mpCarChips($('mpCars')); mpCarChips($('mpCars2'));
  if (!inRoom) return;
  const L2 = NET.lobby, amHost = NET.role === 'host';
  $('mpRoom').textContent = NET.room;
  $('mpModeTxt').innerHTML = L2.mode === 'versus' ? (NET.vs.kind === 'hide' ? '<b>👀 HIDE &amp; RUN</b> - everyone hides once, the rest seek. Longest survival wins.' : NET.vs.kind === 'bomb' ? '<b>💣 BOMB RUN</b> - 3v3 rounds, one life each: plant the bomb or wreck their team. First to 3. Bots fill empty seats. Tap a box to switch team.' : '<b>TEAM DERBY</b> - blue vs red, 3:00, kill +' + VS_KILL + ', boss +' + VS_BOSS_PTS + '. Tap an empty box to switch team.') : '<b>CO-OP WAVES</b> - team up against the waves and bosses';
  $('mpModeSw').style.display = amHost ? '' : 'none'; $('mpModeSw').textContent = L2.mode === 'versus' ? (L2.players.length > COOP_MAX ? 'Co-op is 2 players max' : 'Switch to Co-op') : 'Switch to Versus'; $('mpModeSw').disabled = L2.mode === 'versus' && L2.players.length > COOP_MAX;
  const ps = L2.players.slice().sort((a2, b2) => (b2.host ? 1 : 0) - (a2.host ? 1 : 0));
  $('mpPlayers').classList.toggle('vsMode', L2.mode === 'versus');
  const html = L2.mode === 'versus' ? vsLobbyHtml(L2) : ps.map(p => '<div class="pl"><img src="' + tileUrl(p.car) + '"><span>' + esc(p.name) + (p.pid === PID ? ' (you)' : '') + '</span><small>' + (p.away ? 'RECONNECTING · ' : p.host ? 'HOST · ' : '') + esc((CAR_BY_ID[p.car] || {}).name || '') + '</small></div>').join('') +
    (L2.mode === 'versus' ? '' : Array.from({ length: Math.max(0, COOP_MAX - ps.length) }, () => '<div class="pl empty"><span>Waiting for a friend...</span></div>').join(''));
  if ($('mpPlayers')._h !== html) { $('mpPlayers').innerHTML = html; $('mpPlayers')._h = html; }
  const nb = NET.vs.slots.slice(0, 3).filter(Boolean).length, nr = NET.vs.slots.slice(3).filter(Boolean).length;
  const bombK = L2.mode === 'versus' && NET.vs.kind === 'bomb', hideK = L2.mode === 'versus' && NET.vs.kind === 'hide', ok = L2.mode === 'versus' ? (bombK ? ps.length >= 1 : hideK ? ps.length >= 2 : nb > 0 && nr > 0) : ps.length >= 1;
  $('mpStart').style.display = amHost ? '' : 'none'; $('mpStart').disabled = !ok;
  $('mpStart').textContent = ok ? (bombK ? 'START BOMB RUN' : hideK ? 'START HIDE & RUN' : 'START MATCH') : hideK ? 'NEED 2 PLAYERS' : 'NEED 1 PLAYER PER TEAM';
  $('mpWait').style.display = amHost ? 'none' : ''; 
}
function mpOpen(code) {
  $('mpPanel').classList.remove('hidden'); renderMpLobby();
  if (code) $('mpCode').value = code;
}
const randCode = () => Array.from({ length: 4 }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ'[(Math.random() * 23) | 0]).join('');
$('goOnline').addEventListener('click', () => mpOpen());
function hubRestore() { // back to the main menu without touching the online room
  state = 'menu'; paused = false; $('select').classList.add('hidden'); $('pauseMenu').classList.add('hidden'); document.body.classList.remove('playing', 'mp', 'vs', 'hr', 'hrHider', 'dr');
  $('card').classList.remove('over', 'net', 'again', 'teamRes', 'spBomb'); $('overlay').querySelector('#card h1').innerHTML = 'SCRAP <span>ARENA</span>'; $('final').textContent = '';
  $('mpBack').style.display = 'none'; renderDailyBox(); loadBoard(); $('overlay').classList.remove('hidden');
}
$('mpClose').addEventListener('click', () => { $('mpPanel').classList.add('hidden'); if (state !== 'play' && $('overlay').classList.contains('hidden')) hubRestore(); });
{ let stuck = 0; setInterval(() => { // safety net: a menu state with nothing on screen (only the arena behind) goes back to the menu
  const nothing = state === 'menu' && $('overlay').classList.contains('hidden') && $('mpPanel').classList.contains('hidden') && $('select').classList.contains('hidden') && !document.querySelector('.bigSheet:not(.hidden)') && !document.querySelector('#podium:not(.hidden)');
  stuck = nothing ? stuck + 1 : 0; if (stuck >= 3) { stuck = 0; hubRestore(); }
}, 250); }
const MP_TAB = { coop: 'Team up with 1 friend (2 players) against the waves and bosses. No friendly fire; a wrecked partner comes back when the wave is cleared.', versus: 'Up to 6 players, blue vs red. Pick 💥 Team Derby (most points in 3:00) or 💣 Bomb Run (3v3 rounds, one life each, bots fill empty seats) in the lobby.' };
function mpTab(m) { document.querySelectorAll('#mpPanel .mpTabs button').forEach(b => b.classList.toggle('on', b.dataset.m === m)); $('mpTabSub').textContent = MP_TAB[m]; $('mpCreateCoop').classList.toggle('hidden', m !== 'coop'); $('mpCreateVs').classList.toggle('hidden', m !== 'versus'); }
document.querySelectorAll('#mpPanel .mpTabs button').forEach(b => b.addEventListener('click', () => mpTab(b.dataset.m))); mpTab('coop');
$('mpCreateCoop').addEventListener('click', () => netConnect(randCode(), true, 'coop'));
$('mpCreateVs').addEventListener('click', () => netConnect(randCode(), true, 'versus'));
$('mpJoin').addEventListener('click', () => { const c = ($('mpCode').value || '').toUpperCase().replace(/[^A-Z]/g, ''); if (c.length !== 4) { mpMsg('Room codes are 4 letters.'); return; } netConnect(c, false); });
$('mpCode').addEventListener('keydown', e => { if (e.code === 'Enter') $('mpJoin').click(); });
$('mpLeave').addEventListener('click', () => { netLeave(); mpMsg(''); });
$('mpStart').addEventListener('click', () => netSend({ c: 'start' }));
$('mpModeSw').addEventListener('click', () => netSend({ c: 'mode', mode: NET.lobby && NET.lobby.mode === 'versus' ? 'coop' : 'versus' }));
$('mpShare').addEventListener('click', async () => {
  const url = location.origin + location.pathname + '?room=' + NET.room;
  try { if (navigator.share && isTouch) { await navigator.share({ title: 'Scrap Arena', text: 'Join my Scrap Arena room ' + NET.room, url }); return; } } catch (e) {}
  try { await navigator.clipboard.writeText(url); mpMsg('Invite link copied!'); } catch (e) { mpMsg(url); }
});
function netResUi(on) { $('mpBack').style.display = on ? '' : 'none'; $('card').classList.toggle('net', !!on); } // online results: lobby + home only, like the solo end screens
$('mpBack').addEventListener('click', () => { netResUi(false); $('overlay').classList.add('hidden'); state = 'menu'; mpOpen(); });
{ const rq = new URLSearchParams(location.search).get('room'); if (rq && /^[A-Za-z]{4}$/.test(rq)) setTimeout(() => mpOpen(rq.toUpperCase()), 300); }

// ---- phone layout: menus sized to one screen ----
const setPhone = () => document.body.classList.toggle('phone', matchMedia('(pointer:coarse)').matches && Math.min(innerWidth, innerHeight) <= 560);
setPhone(); addEventListener('resize', setPhone); addEventListener('orientationchange', () => setTimeout(setPhone, 200));
function renderSelInfo() {
  const card = [...$('selGrid').children].find(k => k.dataset.id === selId); if (!card) return;
  const q = sel => card.querySelector(sel);
  $('selInfo').innerHTML = '<img src="' + ASSET.show[selId] + '" alt="">' + q('.top').outerHTML + q('.stats').outerHTML + (q('.note').textContent ? q('.note').outerHTML : '');
}
function openSheet(k) { document.body.classList.remove('sh-garage', 'sh-road'); if (k) document.body.classList.add('sh-' + k); $('sheetBg').classList.toggle('hidden', !k); }
$('openGarage').addEventListener('click', () => openSheet('garage'));
$('openRoad').addEventListener('click', () => { openSheet('road'); const n = $('road').querySelector('.wv.next'); if (n) n.scrollIntoView({ inline: 'center', block: 'nearest' }); });
$('sheetBg').addEventListener('click', () => openSheet(null)); $('sheetX').addEventListener('click', () => openSheet(null));
$('howBtn').addEventListener('click', () => $('howSheet').classList.remove('hidden'));
// ---- installable app: fullscreen from the home screen, offline single-player ----
const isStandalone = () => matchMedia('(display-mode: fullscreen)').matches || matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const isIOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
let installEvt = null;
function updateInstallBtn() {
  document.body.classList.toggle('standalone', isStandalone());
  const show = !isStandalone() && window.isSecureContext && location.protocol !== 'file:' && matchMedia('(pointer:coarse)').matches;
  $('installBtn').classList.toggle('hidden', !show);
}
addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvt = e; updateInstallBtn(); });
addEventListener('appinstalled', () => { installEvt = null; updateInstallBtn(); });
$('installBtn').addEventListener('click', async () => {
  if (installEvt) { installEvt.prompt(); try { await installEvt.userChoice; } catch (e) {} installEvt = null; updateInstallBtn(); return; }
  const safari = isIOS && /Safari/.test(navigator.userAgent) && !/CriOS|FxiOS|EdgiOS/.test(navigator.userAgent);
  $('installSteps').innerHTML = isIOS ? (safari
      ? '<ol><li>Tap the <span class="k">Share</span> button (square with an arrow) in Safari\'s toolbar.</li><li>Scroll down and tap <span class="k">Add to Home Screen</span>.</li><li>Tap <span class="k">Add</span>, then open Scrap Arena from your home screen.</li></ol>'
      : '<ol><li>Tap the <span class="k">Share</span> button in your browser (in Chrome it\'s at the top right).</li><li>Tap <span class="k">Add to Home Screen</span>. If you don\'t see it, open this page in Safari and do it there.</li><li>Open Scrap Arena from your home screen.</li></ol>')
    : '<ol><li>Open your browser\'s menu <span class="k">⋮</span>.</li><li>Tap <span class="k">Install app</span> or <span class="k">Add to Home screen</span>.</li><li>Open Scrap Arena from your home screen.</li></ol>';
  $('installSheet').classList.remove('hidden');
});
$('installSheet').addEventListener('click', e => { if (e.target.id === 'installSheet') $('installSheet').classList.add('hidden'); });
updateInstallBtn(); matchMedia('(display-mode: standalone)').addEventListener?.('change', updateInstallBtn);
if ('serviceWorker' in navigator && window.isSecureContext && location.protocol !== 'file:') addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
document.addEventListener('click', e => { const c = e.target.closest('[data-close]'); if (c) { $(c.dataset.close).classList.add('hidden'); if (c.dataset.close === 'garageSheet') drvDispose(); } });
$('howSheet').addEventListener('click', e => { if (e.target.id === 'howSheet') $('howSheet').classList.add('hidden'); });

// ---- block browser zoom (double-tap, pinch, ctrl+wheel) and undo any zoom that already happened ----
{ let lastTap = 0;
  document.addEventListener('touchend', e => { const now = Date.now(), t = e.target; if (t.closest('button,input,a,select,#touch')) { lastTap = 0; return; } if (now - lastTap < 320) e.preventDefault(); lastTap = now; }, { passive: false }); // buttons use touch-action:manipulation, so they never zoom
  document.addEventListener('dblclick', e => e.preventDefault(), { passive: false });
  for (const ev of ['gesturestart', 'gesturechange', 'gestureend']) document.addEventListener(ev, e => e.preventDefault(), { passive: false });
  document.addEventListener('touchmove', e => { if (e.touches.length > 1) e.preventDefault(); }, { passive: false });
  addEventListener('wheel', e => { if (e.ctrlKey) e.preventDefault(); }, { passive: false });
  const vp = document.querySelector('meta[name=viewport]'), resetZoom = () => { if (!vp) return; vp.content = 'width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover'; };
  addEventListener('orientationchange', () => setTimeout(resetZoom, 200)); resetZoom();
  if (window.visualViewport) visualViewport.addEventListener('resize', () => { if (visualViewport.scale > 1.01) resetZoom(); });
}

// ---- emote bubbles: shake the phone (or press E) to react; enemies react sometimes in 1-on-1 moments ----
let emotes = [], lastPlayerHitT = -99, lastKOT = -99, enemyEmoteCD = 0, shakeHintShown = lsGet('scrapArenaShakeHint', false);
const EMO = {
  panic: [['😱'], ['😭']], cry: [['😭'], ['😢']], rage: [['🤬', '#@%&*!'], ['😡'], ['🤬', '$%#!']], cool: [['😎'], ['😂'], ['🤩']],
  boss: [['😤'], ['😬']], crazy: [['🤪'], ['😜']], happy: [['😄'], ['😜'], ['😏']],
  taunt: [['😈'], ['😆'], ['🤭']], miss: [['🤬', '#%*!'], ['😤'], ['😠']], dizzy: [['😵'], ['😖']]
};
const pickEmo = k => EMO[k][(Math.random() * EMO[k].length) | 0];
function emote(c, kind, forced) {
  if (!c || c.dead) return;
  emotes = emotes.filter(e => e.c !== c);
  const [face, cuss] = forced || pickEmo(kind); emotes.push({ c, face, cuss, t: 0, max: 4 }); nev('e', c.id, face, cuss || '');
}
function playerEmotion(p = player) {
  const now = performance.now() / 1000, bossOn = cars.some(c => c.boss && !c.dead);
  if (p.lost >= 4) return 'panic';
  if (now - (p === player ? lastPlayerHitT : p.lastHitT || -99) < 2.5) return 'rage';
  if (p.lost >= 3) return 'cry';
  if (combo.n >= 2 || now - lastKOT < 3) return 'cool';
  if (bossOn) return 'boss';
  if (p.boost) return 'crazy';
  return 'happy';
}
function playerEmote() { if (state !== 'play' || (paused && !mpOn()) || !player || player.dead) return; if (isGuest()) { NET.emo = (NET.emo || 0) + 1; NET.forceSend = true; return; } emote(player, playerEmotion()); }
function enemyEmote(c, kind, chance = 1) {
  if (isGuest()) return;
  if (enemyEmoteCD > 0 || Math.random() > chance || emotes.some(e => !e.c.isPlayer)) return; // one enemy bubble at a time, with a cooldown
  enemyEmote.last = performance.now(); emote(c, kind); enemyEmoteCD = 5;
}
function updateEmotes(dt) {
  enemyEmoteCD = Math.max(0, enemyEmoteCD - dt);
  for (const e of emotes) e.t += dt; emotes = emotes.filter(e => e.t < e.max && !e.c.dead);
  // 1-on-1 chase: an enemy stuck on your tail that you shake off gets frustrated
  if (!player || player.dead) return;
  for (const c of cars) {
    if (c.isPlayer || c.dead || !c.ai) continue;
    const d = Math.hypot(c.x - player.x, c.y - player.y);
    if (d < 170) c.ai.tailT = (c.ai.tailT || 0) + dt;
    else if (d > 320 && (c.ai.tailT || 0) > 2.2) { c.ai.tailT = 0; enemyEmote(c, 'miss', .7); }
    else if (d > 320) c.ai.tailT = 0;
  }
}
function drawEmotes() {
  for (const e of emotes) {
    if (hiddenFrom(e.c)) continue;
    const [sx, sy] = w2s(e.c.x, e.c.y), k = e.t < .22 ? (e.t / .22) * 1.15 : e.t < .32 ? 1.15 - (e.t - .22) * 1.5 : 1, fade = Math.min(1, (e.max - e.t) / .4);
    const bob = Math.sin(e.t * 5) * 2, y = sy - (30 + 22 * ppu) + bob, big = e.c.isPlayer ? 1 : .85;
    ctx.save(); ctx.globalAlpha = fade; ctx.translate(sx, y); ctx.scale(k * big, k * big);
    ctx.font = '26px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif'; const fw = 30;
    let tw = 0; if (e.cuss) { ctx.font = '900 15px system-ui,sans-serif'; tw = ctx.measureText(e.cuss).width + 6; }
    const w = fw + tw + 16, h = 38;
    ctx.fillStyle = e.cuss ? '#fff4f2' : '#ffffff'; ctx.strokeStyle = e.c.isPlayer ? 'rgba(0,0,0,.35)' : 'rgba(180,30,30,.6)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(-w / 2, -h, w, h, 12); ctx.moveTo(-6, 0); ctx.lineTo(0, 9); ctx.lineTo(6, 0); ctx.fill();
    ctx.beginPath(); ctx.roundRect(-w / 2, -h, w, h, 12); ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(-6, -1); ctx.lineTo(0, 9); ctx.lineTo(6, -1); ctx.fill();
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.font = '26px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif'; ctx.fillText(e.face, -w / 2 + 8, -h / 2 + 1);
    if (e.cuss) { ctx.font = '900 15px system-ui,sans-serif'; ctx.fillStyle = '#d62828'; ctx.fillText(e.cuss, -w / 2 + 8 + fw + 2, -h / 2 + 1); }
    ctx.restore();
  }
}
// shake detection: three sharp jolts within ~0.7 s
{ let prev = null, peaks = [], cool = 0;
  addEventListener('devicemotion', ev => {
    const a = ev.accelerationIncludingGravity || ev.acceleration; if (!a || a.x == null) return;
    const now = performance.now();
    if (prev) { const j = Math.hypot(a.x - prev.x, a.y - prev.y, (a.z || 0) - (prev.z || 0)); if (j > 17) { peaks.push(now); peaks = peaks.filter(t => now - t < 700); if (peaks.length >= 3 && now > cool) { cool = now + 1200; peaks = []; playerEmote(); } } }
    prev = { x: a.x, y: a.y, z: a.z };
  });
  const askMotion = () => { try { if (window.DeviceMotionEvent && typeof DeviceMotionEvent.requestPermission === 'function') DeviceMotionEvent.requestPermission().catch(() => {}); } catch (e) {} };
  ['go', 'goDaily', 'devGo', 'selGo'].forEach(id => $(id) && $(id).addEventListener('click', askMotion));
}

// ---- fullscreen + landscape lock (Android/desktop support the Fullscreen API; iPhone Safari doesn't) ----
const fsEl = () => document.fullscreenElement || document.webkitFullscreenElement;
const fsOK = !!(document.fullscreenEnabled || document.webkitFullscreenEnabled);
const isTouch = matchMedia('(pointer:coarse)').matches;
if (!fsOK) document.body.classList.add('nofs');
async function setFullscreen(on) {
  try {
    if (on && !fsEl()) { const el = document.documentElement; await (el.requestFullscreen ? el.requestFullscreen({ navigationUI: 'hide' }) : el.webkitRequestFullscreen()); }
    else if (!on && fsEl()) await (document.exitFullscreen ? document.exitFullscreen() : document.webkitExitFullscreen());
  } catch (e) {}
  try { if (fsEl() && isTouch && screen.orientation && screen.orientation.lock) await screen.orientation.lock('landscape'); } catch (e) {}
  updateFsBtns();
}
function updateFsBtns() { for (const id of ['fsMenu', 'fsGame']) { const b = $(id); b.textContent = fsEl() ? '🗗' : '⛶'; b.title = fsEl() ? 'Exit fullscreen' : 'Fullscreen'; } }
['fullscreenchange', 'webkitfullscreenchange'].forEach(ev => document.addEventListener(ev, () => { updateFsBtns(); setTimeout(resize, 60); }));
$('fsMenu').addEventListener('click', () => setFullscreen(!fsEl()));
$('fsGame').addEventListener('click', () => setFullscreen(!fsEl()));
// on phones, starting a run goes fullscreen + landscape automatically (one tap back out with the button)
['go', 'goDaily', 'devGo'].forEach(id => $(id).addEventListener('click', () => { if (isTouch && fsOK && !fsEl()) setFullscreen(true); }));
const portraitMQ = matchMedia('(orientation: portrait)');
const onOrient = () => { if (isTouch && portraitMQ.matches && state === 'play' && !paused) setPause(true); };
portraitMQ.addEventListener ? portraitMQ.addEventListener('change', onOrient) : portraitMQ.addListener(onOrient);
setInterval(() => document.body.classList.toggle('inselect', state === 'select'), 300);

// ---- pause menu + back to main menu ----
const runActive = () => !!player && (LOCAL_TEAM && !NET.role ? state === 'play' : !player.dead && (state === 'play' || (state === 'select' && !pendingFresh)));
function setPause(on) {
  if (state !== 'play') on = false;
  paused = on; $('pauseMenu').classList.toggle('hidden', !on);
  if (on && mpOn()) { $('pmNote').textContent = 'Online match: the game keeps running while this menu is open. Main menu leaves the room.'; return; }
  if (on) $('pmNote').textContent = gameMode === 'daily' && !dailyPractice ? 'Leaving now ends today\'s counted daily run with your current score.' : gameMode === 'bomb' || gameMode === 'hide' || gameMode === 'delivery' ? 'Leaving now ends this run.' : 'Leaving now ends this run. Your score is still saved.'; // only Waves runs keep a score
}
function goMenu() {
  hrLeave(); drLeave(); showAgain(''); podClear(); netResUi(false);
  setPause(false); openSheet(null);
  if (NET.role) { netLeave(); if (state === 'play' || state === 'over') { state = 'menu'; } }
  if (!runActive() && devRun) { devRun = false; document.body.classList.remove('dev'); gameMode = 'waves'; daily = null; todayDaily(); } $('pauseMenu').classList.add('hidden');
  if ((gameMode === 'hide' || (gameMode === 'delivery' && state !== 'play')) && !NET.role) { state = 'menu'; gameMode = 'waves'; cars = []; player = null; }
  if (runActive()) { $('select').classList.add('hidden'); endGame(false, true); return; }
  state = 'menu'; $('select').classList.add('hidden'); document.body.classList.remove('playing');
  $('card').classList.remove('over'); $('overlay').querySelector('#card h1').innerHTML = 'SCRAP <span>ARENA</span>'; $('final').textContent = '';
  renderDailyBox(); loadBoard(); $('overlay').classList.remove('hidden');
}
$('selBack').addEventListener('click', goMenu);
$('pauseBtn').addEventListener('click', () => setPause(true));
$('pmResume').addEventListener('click', () => setPause(false));
$('pmMenu').addEventListener('click', goMenu);
function pmHapUi() { $('pmHap').textContent = '📳 VIBRATION: ' + (HAP.on ? 'ON' : 'OFF'); $('pmHap').classList.toggle('off', !HAP.on); }
$('pmHap').addEventListener('click', () => { HAP.on = !HAP.on; lsSet('scrapArenaHaptics', HAP.on ? 1 : 0); pmHapUi(); if (HAP.on) { HAP.last = 0; hap('hit'); } });
pmHapUi();
setInterval(() => { document.body.classList.toggle('playing', state === 'play'); if (state === 'play') document.body.classList.remove('modeDone'); }, 250); // modeDone hides the Waves HUD behind another mode's results
addEventListener('visibilitychange', () => { if (document.hidden && state === 'play' && !paused) setPause(true); });
// if building a results screen ever throws, still land on a usable screen instead of a frozen game
function resultsFailSafe(e) {
  console.error(e); state = 'over'; paused = false; document.body.classList.remove('vs', 'mp', 'playing');
  try { $('pauseMenu').classList.add('hidden'); $('card').classList.add('over'); $('overlay').classList.remove('hidden'); if (!$('final').textContent) $('final').textContent = 'Game over'; } catch (e2) {}
}
function begin(mode, fromWave) {
  hrLeave(); drLeave(); podClear();
  closePodium(); if (NET.role) netLeave(true); // a single-player game never runs while still sitting in an online room
  $('clubAwardBox').innerHTML = ''; LOCAL_TEAM = false; document.body.classList.remove('vs');
  if (devRun) { devRun = false; document.body.classList.remove('dev'); daily = null; }
  if (mode) gameMode = mode;
  if (gameMode === 'daily') { todayDaily(); dailyPractice = !!dailyDone(); }
  $('card').classList.remove('over');
  pname = ($('pname').value || '').trim().slice(0, 14) || 'Player'; try { localStorage.setItem('scrapArenaName', pname); } catch (e) {}
  const a = audio(); if (a && a.resume) a.resume(); startEngine();
  $('overlay').querySelector('#card h1').innerHTML = 'SCRAP <span>ARENA</span>';
  $('final').textContent = '';
  if (!fromWave) resumeCk = null;
  showSelect(fromWave || 1, true);
}
$('go').addEventListener('click', () => begin('waves'));
$('goCont').addEventListener('click', continueRun); renderContinue();
$('goDaily').addEventListener('click', () => begin('daily'));
$('goBomb').addEventListener('click', () => startBombSP());
// one tap to replay whatever just finished, same car and settings
function showAgain(kind, sub) {
  const b = $('goAgain'); b.dataset.kind = kind || ''; b.title = sub || ''; b.textContent = kind === 'delivery' && DR.sel > 1 ? '↻ Retry level ' + DR.sel : '↻ Restart'; b.classList.toggle('hidden', !kind); $('card').classList.toggle('again', !!kind);
  const ck = kind === 'waves' ? getCheckpoint() : null, c = $('againCont'), nx = kind === 'delivery' && DR.res && DR.res.done && DR.res.stars ? DR.res.level + 1 : 0;
  c.dataset.dr = nx || ''; c.classList.toggle('hidden', !ck && !nx); if (ck) c.textContent = '▶ Continue · wave ' + (ck.wave + 1); else if (nx) c.textContent = '▶ Level ' + nx;
  if (kind === 'delivery' && DR.res) b.textContent = '↻ Retry level ' + DR.res.level;
}
$('againCont').addEventListener('click', () => { const nx = +$('againCont').dataset.dr; showAgain(''); if (nx) { startDelivery(nx); return; } continueRun(); if (state === 'select') confirmSel(); });
$('goAgain').addEventListener('click', () => { const k = $('goAgain').dataset.kind; showAgain(''); if (k === 'bomb') startBombSP(); else if (k === 'hide') startHideSP(); else if (k === 'delivery') startDelivery(); else { begin(k === 'daily' ? 'daily' : 'waves'); if (state === 'select') confirmSel(); } });
$('goHome').addEventListener('click', () => goMenu());
if (matchMedia('(pointer:coarse)').matches) { $('touch').classList.add('on'); document.body.classList.add('touch'); $('mute').style.display = 'none'; }
document.querySelectorAll('#touch button').forEach(b => {
  const k = b.dataset.k;
  if (!k) { b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); if (b.id === 'bPass') wantPass(); if (b.id === 'bMod') wantMod(); }); return; }
  const on = e => { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch (err) {} touch[k] = true; b.classList.add('hold'); };
  const off = e => { e.preventDefault(); touch[k] = false; b.classList.remove('hold'); };
  b.addEventListener('pointerdown', on); b.addEventListener('pointerup', off); b.addEventListener('pointercancel', off);
  b.addEventListener('contextmenu', e => e.preventDefault());
});
// floating joystick: rests bottom-left; if you touch elsewhere in the left half it jumps under your thumb
{
  const jEl = $('joy'), kEl = $('joyKnob'), zone = $('joyZone');
  const move = e => {
    if (!joy.active || e.pointerId !== joy.id) return;
    const R = jEl.offsetWidth / 2; let dx = e.clientX - joy.cx, dy = e.clientY - joy.cy; const d = Math.hypot(dx, dy);
    if (d > R) { dx = dx / d * R; dy = dy / d * R; }
    joy.dx = dx; joy.dy = dy; joy.mag = Math.min(1, d / R);
    kEl.style.transform = 'translate(' + dx + 'px,' + dy + 'px)';
  };
  const end = e => {
    if (e.pointerId !== joy.id) return;
    joy.active = false; joy.id = null; joy.mag = 0; joy.dx = joy.dy = 0;
    kEl.style.transform = ''; jEl.classList.remove('act'); jEl.style.left = jEl.style.top = jEl.style.bottom = '';
  };
  zone.addEventListener('pointerdown', e => {
    e.preventDefault(); if (joy.active) return;
    try { zone.setPointerCapture(e.pointerId); } catch (err) {}
    const R = jEl.offsetWidth / 2, rc = jEl.getBoundingClientRect(), hx = rc.left + R, hy = rc.top + R;
    let cx = e.clientX, cy = e.clientY;
    if (Math.hypot(cx - hx, cy - hy) < R * 1.25) { cx = hx; cy = hy; }
    cx = clamp(cx, R + 10, innerWidth / 2 - R); cy = clamp(cy, R + 10, innerHeight - R - 10);
    Object.assign(joy, { active: true, id: e.pointerId, cx, cy });
    jEl.style.left = (cx - R) + 'px'; jEl.style.top = (cy - R) + 'px'; jEl.style.bottom = 'auto'; jEl.classList.add('act');
    move(e);
  });
  zone.addEventListener('pointermove', move); zone.addEventListener('pointerup', end); zone.addEventListener('pointercancel', end);
}
$('pname').value = pname === 'Player' ? '' : pname;
renderBoard(-1); renderDailyBox(); loadBoard();
api('/api/daily').then(r => { if (r && r.day) { dailyMeta = r; daily = null; todayDaily(); renderDailyBox(); if (boardTab === 'daily') loadBoard(); } });
updateHud();
// test hook (harmless in normal play)
