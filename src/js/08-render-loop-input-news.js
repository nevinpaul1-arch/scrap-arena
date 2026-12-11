/* ---------- rendering ---------- */
function rr(x, y, w, h, r) { ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(x, y, w, h, r); else ctx.rect(x, y, w, h); ctx.fill(); }
const carFade = c => (drawCar.ghost ? .42 : 1) * (c.dead ? clamp(1 - Math.max(0, c.deadT - 2.4) / .8, 0, 1) : hiddenFrom(c) ? 0 : (c.scrT > 0 ? .62 : 1) * (hideOn() && c !== player && c.vis != null ? c.vis : 1));
function drawCarShadow(c) {
  if (hiddenFrom(c)) return;
  // The sprites are shot from straight above, so a long offset shadow makes the car look like it hovers.
  // Anchor it with a tight contact shadow right under the body, plus a short, soft sun shadow in the arena's light direction.
  const T = tinted(c.styleId, c.col[0]), so = SHADOW_OFF[arena.id] || [6.5, 2.4], D = SD(c.styleId), f = carFade(c);
  const sun = Math.min(1, 4.2 / Math.hypot(so[0], so[1]));
  ctx.save(); ctx.translate(c.x + so[0] * sun, c.y + so[1] * sun); ctx.rotate(c.a); ctx.globalAlpha = f * .5;
  ctx.drawImage(T.shadow, -D.fwu * .53, -D.fhu * .53, D.fwu * 1.06, D.fhu * 1.06); ctx.restore();
  ctx.save(); ctx.translate(c.x + .8, c.y + .9); ctx.rotate(c.a); ctx.globalAlpha = f * .85;
  ctx.drawImage(T.shadow, -D.fwu * .47, -D.fhu * .45, D.fwu * .94, D.fhu * .9); ctx.restore();
}
// soft headlight beams ahead of every car: the quickest way to tell which way a car points
const BEAM = (() => { const cv = document.createElement('canvas'); cv.width = 128; cv.height = 64; const g = cv.getContext('2d');
  g.beginPath(); g.moveTo(0, 26); g.lineTo(128, 0); g.lineTo(128, 64); g.lineTo(0, 38); g.closePath(); g.clip();
  const gr = g.createLinearGradient(0, 0, 128, 0); gr.addColorStop(0, 'rgba(255,240,190,.95)'); gr.addColorStop(.35, 'rgba(255,236,180,.45)'); gr.addColorStop(1, 'rgba(255,236,180,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 64); return cv; })();
function drawCar(c) {
  if (hiddenFrom(c) || (c === player && c.scrT > 0 && !c.dead && !drawCar.top)) return; // your own smoked car is drawn above the cloud
  const fade = carFade(c), now = performance.now();
  ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(c.a);
  if (c.hopT > 0) { const hs = 1 + .38 * Math.sin((1 - c.hopT / .7) * Math.PI); ctx.scale(hs, hs); }
  if (teamOn() && c.isPlayer && c.team != null && !c.dead) { ctx.globalAlpha = fade * .85; ctx.strokeStyle = TEAM_COL[c.team]; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(0, 0, (c.cL || L) * .62, (c.cW || WD) * .85, 0, 0, 6.283); ctx.stroke(); ctx.globalAlpha = 1; }
  if (!c.dead && !c.boss) { // beams under the body + a steady red glow at the rear
    const fx = (c.cL || L) / 2 - 3, lz = (c.cW || WD) / 2 * .6, rx = -(c.cL || L) / 2;
    ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = fade * .32;
    for (const s of [-1, 1]) ctx.drawImage(BEAM, fx, s * lz - 11, 46, 22);
    if (!(c.braking || c.reversing)) { ctx.globalAlpha = fade * .55; for (const s of [-1, 1]) ctx.drawImage(PUFF.red, rx - 7, s * lz - 6, 12, 12); }
    ctx.globalCompositeOperation = 'source-over';
  }
  let a = fade; if (!c.dead && c.inv > .25 && c.lost > 0 && Math.floor(now / 70) % 2) a *= .55;
  ctx.globalAlpha = a;
  const D = SD(c.styleId); ctx.drawImage(getCarImage(c), -D.fwu / 2, -D.fhu / 2, D.fwu, D.fhu);
  ctx.globalAlpha = fade;
  if (c.club && !c.boss) { const bi = clubImg(c.club, c.crank | 0); if (bi) { ctx.save(); ctx.globalAlpha = fade * (c.dead ? .5 : .95); ctx.rotate(Math.PI / 2); ctx.drawImage(bi, -6, -3, 12, 12); if (c.parts.hood !== false) { ctx.globalAlpha = fade * .8; ctx.drawImage(bi, -4.5, -(c.cL || L) * .33 - 4.5, 9, 9); } ctx.restore(); } }
  drawModGear(c);
  if (!c.dead) {
    if (c.type === 'rammer' && c.parts.bumper) { ctx.fillStyle = '#3a3e45'; ctx.fillRect(25, -13, 4, 26); ctx.fillStyle = '#d0d5dc'; for (const y of [-9, -3, 3, 9]) { ctx.beginPath(); ctx.moveTo(29, y - 2.2); ctx.lineTo(34, y); ctx.lineTo(29, y + 2.2); ctx.fill(); } }
    if (c.type === 'bomber') { const near = player && Math.hypot(player.x - c.x, player.y - c.y) < 160, on = Math.floor(now / (near ? 90 : 260)) % 2; ctx.fillStyle = '#f2c31b'; ctx.beginPath(); ctx.arc(-4, 0, 5.5, 0, 6.283); ctx.fill(); ctx.fillStyle = '#151515'; ctx.beginPath(); ctx.arc(-4, 0, 3.6, 0, 6.283); ctx.fill(); ctx.fillStyle = on ? '#ff2b2b' : '#5a1010'; ctx.beginPath(); ctx.arc(-4, 0, 2.2, 0, 6.283); ctx.fill(); if (on) { ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(PUFF.red, -16, -12, 24, 24); ctx.globalCompositeOperation = 'source-over'; } }
    if ((c.braking || c.reversing) && !c.boss) { // tail lights: red when braking, white when reversing
      const rx = -(c.cL || L) / 2 - .5, lz = (c.cW || WD) / 2 * .62;
      ctx.globalCompositeOperation = 'lighter';
      if (c.braking && !c.reversing) {
        ctx.globalAlpha = .95; for (const s of [-1, 1]) ctx.drawImage(PUFF.red, rx - 11, s * lz - 9, 18, 18);
        ctx.globalAlpha = 1; ctx.fillStyle = '#ff3b30'; for (const s of [-1, 1]) ctx.fillRect(rx - 1, s * lz - 2.6, 2.4, 5.2);
      } else {
        ctx.globalAlpha = .22; ctx.drawImage(PUFF.white, rx - 30, -16, 30, 32);
        ctx.globalAlpha = .95; for (const s of [-1, 1]) ctx.drawImage(PUFF.white, rx - 9, s * lz - 8, 16, 16);
        ctx.globalAlpha = 1; ctx.fillStyle = '#ffffff'; for (const s of [-1, 1]) ctx.fillRect(rx - 1, s * lz - 2.6, 2.4, 5.2);
      }
      ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = fade;
    }
    if (c.rage) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = .45 + .35 * Math.sin(now / 90); ctx.drawImage(PUFF.red, -40, -28, 80, 56); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = fade; }
    if (c.boss && c.ai && c.ai.mode === 'windup' && Math.floor(now / 80) % 2) { ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(PUFF.red, (c.cL || L) * .3, -34, 60, 68); ctx.globalCompositeOperation = 'source-over'; }
    if (c.type === 'rammer' && c.ai && c.ai.mode === 'windup' && Math.floor(now / 80) % 2) { ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(PUFF.red, 14, -22, 34, 44); ctx.globalCompositeOperation = 'source-over'; }
    if (c.armor) { ctx.strokeStyle = 'rgba(76,201,240,' + (.6 + .3 * Math.sin(now / 120)) + ')'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(0, 0, 38, 24, 0, 0, 6.283); ctx.stroke(); }
  }
  ctx.restore();
}
function drawDebris(d) {
  const T = tinted(d.sid, d.col), img = T[d.kind], b = d.bx; if (!img) return;
  const SPU = SD(d.sid).spu, sw = b[2] - b[0], sh = b[3] - b[1], wu = sw / SPU, hu = sh / SPU, fade = clamp(1 - (d.t - 14) / 3, 0, 1), sc = 1 + d.z / 140;
  ctx.save(); ctx.globalAlpha = fade * (.28 - Math.min(.15, d.z / 600)); ctx.translate(d.x + 2 + d.z * .12, d.y + 2 + d.z * .1); ctx.rotate(d.a);
  ctx.fillStyle = '#000'; rr(-wu / 2, -hu / 2, wu, hu, 2); ctx.restore();
  ctx.save(); ctx.globalAlpha = fade; ctx.translate(d.x, d.y - d.z * .45); ctx.rotate(d.a); ctx.scale(sc, sc);
  ctx.drawImage(img, b[0] * SS, b[1] * SS, sw * SS, sh * SS, -wu / 2, -hu / 2, wu, hu);
  ctx.restore();
}
function drawParticles(additive) {
  for (const p of parts) {
    const isAdd = p.type === 'fire' || p.type === 'spark';
    if (isAdd !== additive) continue;
    const k = clamp(p.life / p.max, 0, 1);
    if (p.type === 'spark') {
      ctx.globalAlpha = k; ctx.strokeStyle = p.color; ctx.lineWidth = p.size * .8;
      ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.vx * .035, p.y - p.vy * .035); ctx.stroke();
    } else if (p.type === 'shard') {
      ctx.globalAlpha = k; ctx.fillStyle = p.color; ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot + p.life * 8); ctx.fillRect(-p.size, -p.size * .5, p.size * 2, p.size); ctx.restore();
    } else {
      const s = p.type === 'fire' ? p.size * (k + .4) * 2.2 : p.size * (2.6 - k) * 2;
      ctx.globalAlpha = p.type === 'fire' ? k * .9 : k * .6;
      ctx.drawImage(PUFF[p.sp] || PUFF.smoke, p.x - s / 2, p.y - s / 2, s, s);
    }
  }
  ctx.globalAlpha = 1;
}
function drawArrows() {
  const m = 30, cx = innerWidth / 2, cy = innerHeight / 2;
  for (const c of cars) {
    if (c.dead || hiddenFrom(c) || (c.isPlayer && !(teamOn() && player && c.team !== player.team))) continue;
    const [sx, sy] = w2s(c.x, c.y);
    if (sx > -12 && sx < innerWidth + 12 && sy > -12 && sy < innerHeight + 12) continue;
    const ang = Math.atan2(sy - cy, sx - cx), ca = Math.cos(ang), sa = Math.sin(ang);
    const t = Math.min((innerWidth / 2 - m) / Math.max(.001, Math.abs(ca)), (innerHeight / 2 - m) / Math.max(.001, Math.abs(sa)));
    const ex = cx + ca * t, ey = cy + sa * t, T = TYPES[c.type], col = c.isPlayer ? TEAM_COL[c.team | 0] : (T && T.tagCol) || '#ff5a4e';
    ctx.save(); ctx.translate(ex, ey); ctx.rotate(ang);
    ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.beginPath(); ctx.moveTo(14, 0); ctx.lineTo(-9, -11); ctx.lineTo(-9, 11); ctx.closePath(); ctx.fill();
    ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(11, 0); ctx.lineTo(-6, -8); ctx.lineTo(-6, 8); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
}
function vsHud() {
  bombHud();
  if (!teamOn() || state !== 'play') { if ($('respawnMsg').style.display !== 'none') $('respawnMsg').style.display = 'none'; return; }
  const t = Math.ceil(VS.matchT), txt = Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0'), bar = $('vsBar');
  if (bar._t !== txt) { bar._t = txt; bar.querySelector('.t').textContent = txt; bar.querySelector('.t').classList.toggle('low', t <= 30); }
  if (bar._s !== VS.score.join()) { bar._s = VS.score.join(); bar.querySelector('b.b').textContent = VS.score[0]; bar.querySelector('b.r').textContent = VS.score[1]; }
  if (bombOn()) { const pip = t => cars.filter(c => c.isPlayer && (c.team | 0) === t).map(c => '<i class="' + (c.dead ? 'x' : '') + '"></i>').join(''), pk = pip(0) + '|' + pip(1);
    if (bar._p !== pk) { bar._p = pk; bar.querySelector('.ap.pb').innerHTML = pip(0); bar.querySelector('.ap.pr').innerHTML = pip(1); } }
  else if (bar._p) { bar._p = ''; bar.querySelectorAll('.ap').forEach(e => e.innerHTML = ''); }
  const rm = $('respawnMsg'), dead = player && player.dead && (VS.matchT > 0 || bombOn()) && !(bombOn() && BOMB.st === 'end');
  if (dead && bombOn()) { const w = specTarget(); rm.innerHTML = 'WRECKED<small>out until the next round' + (w ? ' · watching ' + esc(w.pname || '') : '') + '</small>'; }
  else if (dead) { const left = Math.max(0, VS_RESPAWN - (performance.now() - (player._deadAt || performance.now())) / 1000); rm.innerHTML = 'WRECKED<small>back in ' + Math.ceil(left) + '...</small>'; }
  rm.style.display = dead ? 'block' : 'none';
}
function render() {
  try { vsHud(); modHud(); } catch (e) {}
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = '#14161a'; ctx.fillRect(0, 0, innerWidth, innerHeight);
  shX = shake > .2 ? (Math.random() - .5) * shake * ppu * .6 : 0; shY = shake > .2 ? (Math.random() - .5) * shake * ppu * .6 : 0;
  worldTf();
  const bg = BG_IMG[arena.id];
  if (FDM && arena === FDM) fdDrawBg(); else if (bg && bg.complete && bg.naturalWidth) ctx.drawImage(bg, CB.x0, CB.y0, CB.x1 - CB.x0, CB.y1 - CB.y0);
  ctx.drawImage(marks, 0, 0, W, H); drawSkids();
  drawPuddles(); drawOil(); drawGoo(); drawSpikes(); drawCrusherBase(); drawBombGround(); drawObjs();
  for (const d of debris) if (d.z < 6) drawDebris(d);
  drawScrap(); drawPickups(); drawBarrels(); drawSmokes(); // smoke sits under the cars: only the car that popped it vanishes, everyone else stays visible
  const sorted = cars.slice().sort((a, b) => (b.dead ? 1 : 0) - (a.dead ? 1 : 0));
  if (FDM && arena === FDM) drDrawWorld();
  if (Object.keys(ATLAS).length) { if (FDM && arena === FDM) fdRenderWorld(sorted); else { for (const c of sorted) drawCarShadow(c); for (const c of sorted) drawCar(c); } }
  drawCrusherHead(); drawBombTop(); drawHooks();
  if (player && player.scrT > 0 && !player.dead && Object.keys(ATLAS).length) { drawCar.top = true; try { drawCar(player); } finally { drawCar.top = false; } }
  drawBossFx();
  for (const d of debris) if (d.z >= 6) drawDebris(d);
  drawParticles(false);
  ctx.globalCompositeOperation = 'lighter'; drawParticles(true); ctx.globalCompositeOperation = 'source-over';
  for (const r of rings) {
    const k = r.t / r.max, e = 1 - Math.pow(1 - k, 3);
    ctx.globalAlpha = 1 - k; ctx.strokeStyle = r.color; ctx.lineWidth = r.w * (1 - k) + .5;
    ctx.beginPath(); ctx.arc(r.x, r.y, 6 + (r.r1 - 6) * e, 0, 6.283); ctx.stroke();
  }
  ctx.globalAlpha = 1;
  // ---- screen space: health pips, type tags, floating text, arrows, flashes ----
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const ps = clamp(ppu / 2.2, .7, 1.35);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  if ((state === 'play' || state === 'over') && !hideOn() && !drOn()) for (const c of cars) {
    if (c.dead || c.boss || hiddenFrom(c)) continue;
    const [sx, sy0] = w2s(c.x, c.y), sy = sy0 - 30 * ppu * TK - 6 * ps;
    const rem = 5 - c.lost, col = rem >= 4 ? '#3ddc84' : rem >= 3 ? '#ffd23f' : rem >= 2 ? '#ff9f1c' : '#ff4d5a';
    const pw = 9 * ps, gap = 2 * ps, tw = 5 * pw + 4 * gap;
    ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(sx - tw / 2 - 2, sy - 3.5 * ps, tw + 4, 7 * ps);
    for (let i = 0; i < 5; i++) { ctx.fillStyle = i < rem ? col : 'rgba(255,255,255,.12)'; ctx.fillRect(sx - tw / 2 + i * (pw + gap), sy - 2 * ps, pw, 4 * ps); }
    const T = TYPES[c.type];
    if (T && T.tag) { ctx.fillStyle = '#111'; ctx.beginPath(); ctx.arc(sx - tw / 2 - 10 * ps, sy, 7 * ps, 0, 6.283); ctx.fill(); ctx.fillStyle = T.tagCol; ctx.font = `900 ${Math.round(9 * ps)}px system-ui,sans-serif`; ctx.fillText(T.tag, sx - tw / 2 - 10 * ps, sy + .5); }
    if (c.isPlayer) { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(sx - 6 * ps, sy - 14 * ps); ctx.lineTo(sx + 6 * ps, sy - 14 * ps); ctx.lineTo(sx, sy - 6 * ps); ctx.fill(); }
  }
  ctx.textBaseline = 'alphabetic';
  for (const t of texts) {
    const [sx, sy] = w2s(t.x, t.y);
    ctx.font = (t.big ? '900 ' + Math.round(20 * ps) : '800 ' + Math.round(15 * ps)) + 'px system-ui,sans-serif';
    ctx.globalAlpha = clamp(1.4 - t.t, 0, 1); ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(0,0,0,.75)';
    ctx.strokeText(t.text, sx, sy); ctx.fillStyle = t.color; ctx.fillText(t.text, sx, sy);
  }
  ctx.globalAlpha = 1;
  if (state === 'play') { drawArrows(); bombArrows(); drawBossBar(); drDrawArrows(); }
  if (state === 'play' || state === 'over') drawEmotes();
  if (mpOn() || teamOn() || hideOn()) for (const c of cars) if (c.isPlayer && !c.dead && c.pname && !hiddenFrom(c) && !(c.scrT > 0 && player && c !== player && foeOf(player, c))) { const [sx, sy] = w2s(c.x, c.y - (FDM && arena === FDM ? FD_LIFT * fdH(c) : 0)); ctx.font = '800 12px system-ui,sans-serif'; ctx.textAlign = 'center'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,.7)'; const ny = sy + (16 + 14 * ppu); const nm = (c.crank >= 4 ? '★ ' : '') + c.pname; ctx.strokeText(nm, sx, ny); ctx.fillStyle = teamOn() && c.team != null ? (c === player ? '#ffd166' : TEAM_COL[c.team]) : c === player ? '#ffd166' : '#8fe3ff'; ctx.fillText(nm, sx, ny); }
  bombMarkers();
  if (flashA > .01) { ctx.fillStyle = 'rgba(255,240,220,' + flashA.toFixed(3) + ')'; ctx.fillRect(0, 0, innerWidth, innerHeight); }
  if (hurtA > .02) {
    const R = Math.max(innerWidth, innerHeight), g = ctx.createRadialGradient(innerWidth / 2, innerHeight / 2, R * .3, innerWidth / 2, innerHeight / 2, R * .75);
    g.addColorStop(0, 'rgba(255,0,0,0)'); g.addColorStop(1, 'rgba(255,20,30,' + (hurtA * .55).toFixed(3) + ')');
    ctx.fillStyle = g; ctx.fillRect(0, 0, innerWidth, innerHeight);
  }
}

/* ---------- loop ---------- */
let last = 0;
function frame(t) {
  requestAnimationFrame(frame);
  const raw = Math.min(.1, (t - last) / 1000 || .016), rdt = Math.min(.033, raw); last = t;
  if (mpOn()) { hitStop = 0; slowT = 0; }
  if ((state === 'play' || state === 'over') && (!paused || mpOn())) {
    if (mpOn() && NET.role === 'host') { // fixed 120 Hz steps: the match runs at the same speed however the host's phone is coping
      NET.acc = Math.min(.1, (NET.acc || 0) + raw); let n = 0; while (NET.acc >= 1 / 120 && n++ < 12) { step(1 / 120); NET.acc -= 1 / 120; }
    } else if (hitStop > 0) hitStop -= rdt;
    else { let dt = rdt; if (slowT > 0) { slowT -= rdt; dt *= .35; } const simK = (DEV_BUILD && window.__simK) || 1; for (let i = 0; i < simK; i++) { step(dt / 2); step(dt / 2); } }
  }
  netTick(rdt, raw);
  if (hideOn()) fdVisTick(rdt);
  updateCamera(rdt); render(); frameHud(); hrHud(rdt); drHud(rdt);
  if (engGain && player && !muted) {
    const sp = Math.hypot(player.vx, player.vy);
    engGain.gain.value = state === 'play' && !player.dead ? .03 + Math.abs(player.throttle) * .02 + (player.boost ? .02 : 0) : 0;
    engOsc.frequency.value = 50 + sp * .35 + (player.throttle > 0 ? 14 : 0) + (player.boost ? 30 : 0);
  } else if (engGain) engGain.gain.value = 0;
  if (crowdGain) { crowdHype *= Math.exp(-.6 * (1 / 60)); crowdGain.gain.value = !muted && (state === 'play') ? .035 + crowdHype * .07 + Math.min(combo.n, 6) * .006 : 0; }
  if (sqGain) sqGain.gain.value = !muted && player && !player.dead && state === 'play' ? clamp((player.slip - 100) / 400, 0, .12) : 0;
}
function loadImg(src) { return new Promise(res => { const im = new Image(); im.onload = () => res(im); im.onerror = () => res(im); im.src = src; }); }
$('go').disabled = $('goDaily').disabled = true;
Promise.all([
  ...Object.entries(ASSET.bg).map(([k, v]) => loadImg(v).then(im => { BG_IMG[k] = im; })),
  ...Object.entries(ASSET.obj || {}).flatMap(([a, ks]) => Object.entries(ks).map(([k, v]) => loadImg(v).then(im => { (OBJ_IMG[a] = OBJ_IMG[a] || {})[k] = im; }))),
  ...Object.entries(ASSET.cars).map(([k, v]) => loadImg(v).then(im => { ATLAS[k] = im; })),
  ...Object.entries(ASSET.el || {}).map(([k, v]) => loadImg(v).then(im => { EL[k] = im; }))
]).then(() => { $('go').disabled = $('goDaily').disabled = false; updateHud(); if (CARTEST) setTimeout(startCarTest, 300); else setTimeout(showNews, 900); });
setArena(0);
requestAnimationFrame(frame);

/* ---------- input ---------- */
const block = new Set(['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']);
addEventListener('keydown', e => {
  if (e.target && e.target.id === 'pname') { if (e.code === 'Enter') begin(); return; }
  if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
  if (block.has(e.code)) e.preventDefault();
  keys[e.code] = true;
  if (e.code === 'KeyM') muted = !muted;
  if (e.code === 'KeyE') playerEmote();
  if (e.code === 'KeyF' || e.code === 'KeyQ') wantPass();
  if (e.code === 'KeyC' || e.code === 'KeyX') wantMod();
  if ((e.code === 'KeyP' || e.code === 'Escape') && state === 'play') { setPause(!paused); return; }
  if (e.code === 'Escape' && state === 'select') { goMenu(); return; }
  if (state === 'select') {
    if (e.code === 'ArrowLeft') moveSel(-1); else if (e.code === 'ArrowRight') moveSel(1); else if (e.code === 'Enter') confirmSel();
    return;
  }
  if (e.code === 'KeyR' && (state === 'play' || state === 'over') && !NET.role) { if (gameMode === 'bomb') startBombSP(); else if (gameMode === 'hide') startHideSP(); else if (gameMode === 'delivery') startDelivery(); else begin(); }
  if (e.code === 'Enter' && (state === 'menu' || state === 'over')) begin();
});
addEventListener('keyup', e => { keys[e.code] = false; });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
// ---- developer mode: start any wave with any car ----
// dev tools exist only on the /dev/ preview and local builds, never on the main site
const DEV_BUILD = location.protocol === 'file:' || /^(localhost|127\.0\.0\.1)$/.test(location.hostname) || /^\/dev(\/|$)/.test(location.pathname);

/* ---------- what's new: shown once per update to returning players (bump NEWS.v with each release) ---------- */
const NEWS = { v: '2026-12-10', items: [
  ['📦', 'Delivery is now a time trial', 'Coloured arrows point to every stop. Stars for finishing within 1.5×, 1.75× and 2× the Dart\'s ideal time. Customers wait at each stop: at 2.5× they cancel. Later levels add road works, pedestrians, cops and traffic jams.'],
  ['🏭', 'Foundry District repainted', 'Hide & Run and Delivery Run get the new look: every building redone in the same style as the other maps, sharper shops, a proper pharmacy and hardware store, and cleaner scrap piles.'],
  ['⚡', 'Faster loading', 'The game now downloads in pieces and keeps them, so updates are much smaller and it starts quicker after the first visit.'],
] };
const NEWS_KEY = DEV_BUILD ? 'scrapArenaNewsDev' : 'scrapArenaNews'; // /dev/ shares storage with the main site: separate keys so each card shows once, not every time you switch
function showNews() {
  if (state !== 'menu' || document.getElementById('newsCard') || new URLSearchParams(location.search).get('room')) return;
  const seen = lsGet(NEWS_KEY, ''), returning = maxWave > 1 || !!localStorage.getItem('scrapArenaName') || (GAR.gp | 0) > 0 || Object.keys(GAR.ach || {}).length > 0;
  if (seen === NEWS.v) return;
  lsSet(NEWS_KEY, NEWS.v); if (!returning) return;            // brand-new players start clean; they see the next one
  const ov = document.createElement('div'); ov.id = 'newsCard';
  ov.innerHTML = '<div class="nwBox" role="dialog" aria-label="What’s new"><button class="nwX" aria-label="Close">✕</button><small>UPDATE</small><h3>What’s new</h3><ul>' +
    NEWS.items.map(([i, t, d]) => '<li><span>' + i + '</span><div><b>' + t + '</b><p>' + d + '</p></div></li>').join('') + '</ul></div>';
  const close = () => ov.remove();
  ov.addEventListener('click', e => { if (e.target === ov || e.target.closest('.nwX')) close(); });
  document.body.appendChild(ov);
}
/* ---------- car art sandbox (dev only): ?cartest[=car] drives one car alone with buttons for every panel, a repair kit, paints and zoom ---------- */
const CARTEST = DEV_BUILD && /[?&]cartest/.test(location.search) ? ((location.search.match(/cartest=(\w+)/) || [])[1] || 'cruiser') : null;
function startCarTest() {
  const id = CAR_BY_ID[CARTEST] ? CARTEST : 'cruiser';
  begin('waves'); selId = id; confirmSel(); devRun = true;
  const tidy = () => { cars = cars.filter(c => c.isPlayer); pickT = 1e9; if (player) player.inv = 1e9; };
  tidy(); setTimeout(tidy, 50); setTimeout(tidy, 1900);
  const paints = [['Stock', CAR_BY_ID[id].col], ...PAINTS.filter(p => p.col && p.id !== 'club').map(p => [p.name, p.col]), ['Club blue', ['#3a86ff', '#1d4fae', '#8fb8ff']], ['Locked grey', ['#80848c', '#55585e', '#a9adb4']]];
  let pi = 0, zi = 0; const zooms = [1, 2, 3];
  const box = document.createElement('div'); box.id = 'carTest';
  box.innerHTML = '<b>' + CAR_BY_ID[id].name.toUpperCase() + ' ART TEST</b>' + PARTS.map(p => '<button data-ct="' + p + '">' + PNAME[p] + '</button>').join('') +
    '<button data-ct="kit">🔧 Kit ahead</button><button data-ct="all">Lose all</button><button data-ct="fix">Repair all</button><button data-ct="wreck">Wreck</button><button data-ct="paint">Paint: Stock</button><button data-ct="zoom">Zoom 1×</button>';
  document.body.appendChild(box);
  const sync = () => { if (!player) return; for (const p of PARTS) { const b = box.querySelector('[data-ct="' + p + '"]'); b.classList.toggle('off', !player.parts[p]); } };
  box.addEventListener('click', e => {
    const b = e.target.closest('[data-ct]'); if (!b || !player) return; const k = b.dataset.ct, P = player;
    if (PARTS.includes(k)) { if (P.parts[k]) { if (P.dead) return; const nx = Math.cos(P.a + 1.6), ny = Math.sin(P.a + 1.6); losePart(P, 'front', nx, ny, 300, k); } else { P.parts[k] = true; P.lost--; } }
    else if (k === 'all') { for (const p of PARTS) if (P.parts[p]) losePart(P, 'front', Math.cos(P.a + 2), Math.sin(P.a + 2), 260, p); }
    else if (k === 'fix') { P.dead = false; P.deadT = 0; for (const p of PARTS) P.parts[p] = true; P.lost = 0; P.dents = []; }
    else if (k === 'wreck') { P.dead = !P.dead; }
    else if (k === 'kit') { const d = 140; pickups.push({ k: 'wrench', x: clamp(P.x + Math.cos(P.a) * d, 80, W - 80), y: clamp(P.y + Math.sin(P.a) * d, 80, H - 80), t: 0, life: 40 }); }
    else if (k === 'paint') { pi = (pi + 1) % paints.length; P.col = paints[pi][1]; b.textContent = 'Paint: ' + paints[pi][0]; }
    else if (k === 'zoom') { zi = (zi + 1) % zooms.length; VIEW_K = zooms[zi]; resize(); b.textContent = 'Zoom ' + zooms[zi] + '×'; }
    P._key = ''; P.inv = 1e9; updateHud(); sync();
  });
  setInterval(sync, 300);
  window.__ct = { paints, get P() { return player; } };
}

let devRun = false; const DEV = { wave: 1, car: 'cruiser', god: false, scrap: false, mod: '', cmod: '', nocd: false, foemods: false };
function renderDev() {
  const wv = $('devWaves'); wv.innerHTML = '';
  const prevMode = gameMode; gameMode = 'waves';
  for (let w = 1; w <= 30; w++) { const b = document.createElement('button'); b.textContent = w; const bo = isBossWave(w); b.className = (bo ? 'boss' : '') + (DEV.wave === w ? ' on' : ''); b.title = bo ? BOSS_INFO[bossKind(w)].name : ARENAS[Math.floor((w - 1) / 2) % ARENAS.length].name; b.onclick = () => { DEV.wave = w; renderDev(); }; wv.appendChild(b); }
  gameMode = prevMode;
  const cs = $('devCars'); cs.innerHTML = '';
  for (const d of CARS) { const b = document.createElement('button'); b.textContent = d.name; b.className = DEV.car === d.id ? 'on' : ''; b.onclick = () => { DEV.car = d.id; renderDev(); }; cs.appendChild(b); }
  const op = $('devOpts'); op.innerHTML = '';
  for (const [k, n] of [['god', 'God mode (no damage)'], ['scrap', 'Start with 500 scrap'], ['nocd', 'No mod cooldown'], ['foemods', 'Enemies use mods']]) { const b = document.createElement('button'); b.textContent = n; b.className = DEV[k] ? 'on' : ''; b.onclick = () => { DEV[k] = !DEV[k]; renderDev(); }; op.appendChild(b); }
  const cm = $('devCmods'); cm.innerHTML = '';
  for (const m of [{ id: '', name: 'None', icon: '' }, ...CMODS]) { const b = document.createElement('button'); b.textContent = (m.icon ? m.icon + ' ' : '') + m.name; b.className = DEV.cmod === m.id ? 'on' : ''; b.onclick = () => { DEV.cmod = m.id; renderDev(); }; cm.appendChild(b); }
  const ga = $('devGar'); ga.innerHTML = '';
  for (const [n, f] of [['+1000 GP', () => { GAR.gp += 1000; }], ['Own all mods', () => { GAR.owned = CMODS.map(m => m.id); }], ['Unlock all achievements', () => { for (const a of ACH) GAR.ach[a.id] = GAR.ach[a.id] || Date.now(); }], ['Reset garage', () => { GAR.gp = 0; GAR.owned = []; GAR.equip = ''; GAR.ach = {}; GAR.rep = {}; GAR.st = { kos: 0, bosses: 0, onlineWins: 0 }; }]]) {
    const b = document.createElement('button'); b.textContent = n; b.onclick = () => { f(); garSave(); renderHubGarage(); b.textContent = '✓ ' + n; setTimeout(() => { b.textContent = n; }, 900); }; ga.appendChild(b);
  }
  const ms = $('devMods'); ms.innerHTML = '';
  for (const m of [{ id: '', name: 'None', icon: '' }, ...MODS]) { const b = document.createElement('button'); b.textContent = (m.icon ? m.icon + ' ' : '') + m.name; b.className = DEV.mod === m.id ? 'on' : ''; b.onclick = () => { DEV.mod = m.id; renderDev(); }; ms.appendChild(b); }
  const bk = (() => { gameMode = 'waves'; const r = isBossWave(DEV.wave) ? ' · ' + BOSS_INFO[bossKind(DEV.wave)].name : ''; gameMode = prevMode; return r; })();
  $('devGo').textContent = 'PLAY WAVE ' + DEV.wave + bk;
}
function openDev() { if (!DEV_BUILD) return; try { renderDev(); } catch (e) { console.error(e); } $('devPanel').classList.remove('hidden'); $('devPanel').scrollTop = 0; }
$('devClose').addEventListener('click', () => $('devPanel').classList.add('hidden'));
$('devPanel').addEventListener('click', e => { if (e.target === $('devPanel')) $('devPanel').classList.add('hidden'); });
$('devBomb').addEventListener('click', () => { $('devPanel').classList.add('hidden'); SPB.car = DEV.car; SPB.diff = 2; startBombSP(true); });
$('devGo').addEventListener('click', () => {
  $('devPanel').classList.add('hidden'); if (NET.role) netLeave(true);
  hrLeave(); drLeave(); podClear(); showAgain(''); // leave whatever ran last (Bomb Run, Hide & Run, Delivery) before the dev wave starts
  LOCAL_TEAM = false; DEV.bombRun = false; BOMB.round = 0; BOMB.st = 'off'; document.body.classList.remove('vs'); $('clubAwardBox').innerHTML = ''; $('card').classList.remove('over', 'teamRes', 'spBomb');
  devRun = true; document.body.classList.add('dev'); gameMode = 'waves'; daily = null;
  if (DEV.mod) { gameMode = 'daily'; daily = makeDaily(torontoDay()); daily.mod = MODS.find(m => m.id === DEV.mod); daily.arena = Math.floor((DEV.wave - 1) / 2) % ARENAS.length; }
  pname = ($('pname').value || '').trim().slice(0, 14) || 'Player';
  const a = audio(); if (a && a.resume) a.resume(); startEngine();
  selId = DEV.car; $('overlay').classList.add('hidden'); pendingFresh = true; newGame();
});


