/* ---------- AI ---------- */
function ai(c, dt) {
  const a = c.ai, T = TYPES[c.type] || TYPES.grunt;
  c.boost = false;
  if (introT > 0) { c.throttle = 0; c.steer = 0; c.handbrake = true; return; }
  c.handbrake = false;
  if (c.mod) { c.modThink = (c.modThink || 0) - dt; if (c.modThink <= 0) { c.modThink = .3; botMod(c); } }
  a.retarget -= dt;
  if (a.retarget <= 0 || !a.target || a.target.dead) {
    a.retarget = .5 + Math.random() * .6; let best = null, bd = 1e9;
    for (const o of cars) {
      if (o === c || o.dead) continue;
      const d = Math.hypot(o.x - c.x, o.y - c.y) * (o.isPlayer ? T.prefer : 1) * (.8 + a.fickle * .4) * (o.scrT > 0 ? 6 : 1);
      if (d < bd) { bd = d; best = o; }
    }
    if (a.mode !== 'charge') a.target = best;
  }
  let t = a.target; if (!t) { c.throttle = 0; c.steer = 0; return; }
  if (t.scrT > 0 && t.smokeX != null) { // lost in the smoke: hunt around where it was popped
    if (a.sFor !== t.smokeN || Math.hypot(a.sx - c.x, a.sy - c.y) < 55) { a.sFor = t.smokeN; const k = Math.random() * 6.283, r = rand(30, 190); a.sx = clamp(t.smokeX + Math.cos(k) * r, 60, W - 60); a.sy = clamp(t.smokeY + Math.sin(k) * r * .8, 60, H - 60); }
    t = { x: a.sx, y: a.sy, vx: 0, vy: 0, a: t.a };
  }
  const speed = Math.hypot(c.vx, c.vy);
  if (a.reverseT > 0) { a.reverseT -= dt; c.throttle = -1; c.steer = a.rsteer; return; }
  if (a.mode !== 'windup') { if (speed < 35) a.stuck += dt; else a.stuck = 0; }
  if (a.stuck > .7) { a.stuck = 0; a.reverseT = .7; a.rsteer = Math.random() < .5 ? -1 : 1; a.mode = 'chase'; return; }
  const d = Math.hypot(t.x - c.x, t.y - c.y), lead = Math.min(.45, d / 500);
  let tx = t.x + t.vx * lead, ty = t.y + t.vy * lead;
  if (c.type === 'rammer' || c.boss) {
    a.cool -= dt;
    if (a.mode === 'windup') {
      a.modeT -= dt;
      const diff = wrap(Math.atan2(t.y - c.y, t.x - c.x) - c.a);
      c.throttle = speed > 110 ? -.7 : .55; c.steer = clamp(diff * 3, -1, 1);
      if (a.modeT <= 0) { a.landed = false; a.mode = 'charge'; a.modeT = 1.1; a.lockA = Math.atan2(t.y + t.vy * .3 - c.y, t.x + t.vx * .3 - c.x); }
      return;
    }
    if (a.mode === 'charge') {
      a.modeT -= dt; c.boost = true; c.throttle = 1;
      c.steer = clamp(wrap(a.lockA - c.a) * 1.6, -.6, .6);
      if (a.modeT <= 0) { a.mode = 'chase'; a.cool = c.boss ? rand(2.4, 3.6) : rand(2, 3.2); if (!a.landed && player && Math.hypot(player.x - c.x, player.y - c.y) < 260) enemyEmote(c, 'miss', .6); a.landed = false; }
      return;
    }
    if (a.cool <= 0 && d < (c.boss ? 480 : 380) && d > 130) { a.mode = 'windup'; a.modeT = c.boss ? .9 : .65; return; }
  }
  if (c.slam) { c.throttle = 0; c.steer = 0; c.handbrake = true; return; }
  if (c.type === 'twin' && d > 120 && !c.rage) {
    const rx = -Math.sin(t.a), ry = Math.cos(t.a), side = c.twinIdx ? 1 : -1;
    tx += rx * side * 110; ty += ry * side * 110;
  }
  if (c.type === 'flanker' && d > 130) {
    const rx = -Math.sin(t.a), ry = Math.cos(t.a), side = ((c.x - t.x) * rx + (c.y - t.y) * ry) >= 0 ? 1 : -1;
    tx += rx * side * 90; ty += ry * side * 90;
  }
  let des = Math.atan2(ty - c.y, tx - c.x);
  const ahx = c.x + Math.cos(c.a) * 60, ahy = c.y + Math.sin(c.a) * 60;
  if ((ahx < M + 20 || ahx > W - M - 20 || ahy < M + 20 || ahy > H - M - 20) && speed > 150) des = Math.atan2(H / 2 - c.y, W / 2 - c.x);
  if (a.smart) {
    for (const o of OBST_C) {
      const ox = o.x - c.x, oy = o.y - c.y, dd = Math.hypot(ox, oy);
      if (dd < o.r + 75 && (ox * Math.cos(c.a) + oy * Math.sin(c.a)) / dd > .3) { des = c.a - (Math.cos(c.a) * oy - Math.sin(c.a) * ox >= 0 ? 1 : -1) * 1.0; break; }
    }
  }
  const diff = wrap(des - c.a);
  if (Math.abs(diff) > 2.2 && d < 280 && speed < 200) { c.throttle = -1; c.steer = -clamp(diff * 2, -1, 1); }
  else { c.throttle = Math.abs(diff) > 1.3 ? .5 : 1; c.steer = clamp(diff * 2.4, -1, 1); }
}

/* ---------- boss moves: dozer ground slam, crane wrecking ball ---------- */
function bossUpdate(c, dt) {
  if (c.bossKind === 'dozer') {
    if (c.slam) {
      c.slam.t -= dt;
      if (c.slam.t <= 0) {
        c.slam = null; c.slamT = rand(6.5, 9);
        ring(c.x, c.y, 160, '#ffb454', .5, 10); ring(c.x, c.y, 100, '#fff', .3, 5); shake = Math.max(shake, 20); boomSnd(); scorch(c.x, c.y, 70);
        for (let i = 0; i < 24; i++) smoke(c.x + rand(-60, 60), c.y + rand(-40, 40), Math.random() < .4, false);
        for (const o of cars) {
          if (o === c || o.dead) continue;
          const dx = o.x - c.x, dy = o.y - c.y, d = Math.hypot(dx, dy) || 1;
          if (d > 160) continue;
          const f = (1 - d / 160) * 460; o.vx += dx / d * f; o.vy += dy / d * f; o.spin += rand(-3, 3);
          if (d < 95) { if (o.inv < 100) o.inv = 0; hitCar(o, [o.x - dx / d * 14, o.y - dy / d * 14], c, 380, dx / d, dy / d, true); }
        }
        for (const b of barrels) if (b.alive && Math.hypot(b.x - c.x, b.y - c.y) < 150) triggerBarrel(b, c);
      }
    } else if (c.ai.mode === 'chase' && player && !player.dead) {
      c.slamT -= dt;
      if (c.slamT <= 0 && Math.hypot(player.x - c.x, player.y - c.y) < 190) { c.slam = { t: .85, max: .85 }; thud(.4, 60); addText(c.x, c.y - 70, 'SLAM!', '#ffb454'); }
    }
  }
  if (c.arm) {
    const A = c.arm, sp = A.w * (1 + c.lost * .18);
    A.ang += sp * dt;
    const [px, py] = toWorld(c, -17.7, 0), bx = px + Math.cos(A.ang) * A.len, by = py + Math.sin(A.ang) * A.len;
    A.px = px; A.py = py; A.bx = bx; A.by = by;
    const tvx = -Math.sin(A.ang) * Math.sign(sp), tvy = Math.cos(A.ang) * Math.sign(sp);
    for (const [k, t] of A.cd) { if (t - dt <= 0) A.cd.delete(k); else A.cd.set(k, t - dt); }
    for (const o of cars) {
      if (o === c || o.dead || A.cd.has(o)) continue;
      if (Math.hypot(o.x - bx, o.y - by) < A.r + 15) {
        A.cd.set(o, .9); if (o.inv < 100) o.inv = 0;
        hitCar(o, [bx, by], c, 600, tvx, tvy, true);
        o.vx += tvx * 420; o.vy += tvy * 420; o.spin += Math.sign(sp) * 4;
        spark(bx, by, 26, 320, '#ffd166'); shake = Math.max(shake, 14); thud(.8, 70); SFX.clang(1.2);
        if (o.isPlayer) SFX.ooh();
      }
    }
    for (const b of barrels) if (b.alive && Math.hypot(b.x - bx, b.y - by) < A.r + b.r) triggerBarrel(b, c);
    if (bx < A.r || bx > W - A.r || by < A.r || by > H - A.r) { if (!A.wallT) { spark(clamp(bx, 0, W), clamp(by, 0, H), 10, 200, '#ffd166'); thud(.3, 120); } A.wallT = .25; }
    if (A.wallT) A.wallT = Math.max(0, A.wallT - dt);
  }
}
function drawBossFx() {
  const now = performance.now();
  for (const c of cars) {
    if (c.dead || !c.boss) continue;
    if (c.slam) { // ground warning ring before the slam
      const k = 1 - c.slam.t / c.slam.max;
      ctx.save(); ctx.strokeStyle = 'rgba(255,90,78,' + (.35 + .5 * (Math.floor(now / 90) % 2)) + ')'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(c.x, c.y, 160, 0, 6.283); ctx.stroke();
      ctx.fillStyle = 'rgba(255,90,78,.14)'; ctx.beginPath(); ctx.arc(c.x, c.y, 160 * k, 0, 6.283); ctx.fill(); ctx.restore();
    }
    if (c.arm && c.arm.bx !== undefined) {
      const A = c.arm;
      // swing path hint + ball shadow on the ground
      ctx.save(); ctx.strokeStyle = 'rgba(255,90,78,.12)'; ctx.lineWidth = 2; ctx.setLineDash([8, 10]); ctx.beginPath(); ctx.arc(A.px, A.py, A.len, 0, 6.283); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.beginPath(); ctx.ellipse(A.bx + 6, A.by + 4, A.r * 1.05, A.r * .9, 0, 0, 6.283); ctx.fill();
      // boom arm from the turret, then the chain, then the ball (lifted a little)
      const lift = 10, mx = A.px + (A.bx - A.px) * .78, my = A.py + (A.by - A.py) * .78;
      ctx.strokeStyle = '#a33a17'; ctx.lineWidth = 9; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(A.px, A.py); ctx.lineTo(mx, my - lift * .8); ctx.stroke();
      ctx.strokeStyle = '#f2c230'; ctx.lineWidth = 3; ctx.setLineDash([6, 6]); ctx.beginPath(); ctx.moveTo(A.px, A.py); ctx.lineTo(mx, my - lift * .8); ctx.stroke(); ctx.setLineDash([]);
      ctx.strokeStyle = '#2a2d33'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(mx, my - lift * .8); ctx.lineTo(A.bx, A.by - lift); ctx.stroke();
      const gr = ctx.createRadialGradient(A.bx - A.r * .35, A.by - lift - A.r * .35, 2, A.bx, A.by - lift, A.r);
      gr.addColorStop(0, '#8a9099'); gr.addColorStop(.5, '#3a3e45'); gr.addColorStop(1, '#141519');
      ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(A.bx, A.by - lift, A.r, 0, 6.283); ctx.fill();
      ctx.fillStyle = '#5a1a0c'; ctx.beginPath(); ctx.arc(A.px, A.py, 7, 0, 6.283); ctx.fill();
      ctx.restore();
    }
  }
}

/* ---------- step ---------- */
let wasBoost = false;
function step(dt) {
  if (state === 'play' && drOn() && (DR.phase === 'preview' || DR.phase === 'load')) { drTick(dt); return; } // the reveal holds the player and traffic
  if (isGuest()) return guestStep(dt);
  if (introT > 0) introT -= dt;
  if (combo.t > 0) { combo.t -= dt; if (combo.t <= 0) combo.n = 0; }
  // player input
  if (player && !player.dead) {
    const l = keys.ArrowLeft || touch.left, r = keys.ArrowRight || touch.right;
    const g = keys.ArrowUp || touch.gas, b = keys.ArrowDown || touch.brake;
    player.steer = (r ? 1 : 0) - (l ? 1 : 0);
    player.throttle = g ? 1 : (b ? -1 : 0);
    player.handbrake = !!(keys.Space || touch.hand);
    const want = !!(keys.ShiftLeft || keys.ShiftRight || touch.nos) && state === 'play' && introT <= 0; player.wantNos = want;
    if (joy.active && joy.mag > .15) {
      // stick in front of the car = drive that way; stick behind the car = brake, then reverse with the rear steering toward the stick
      const tgt = Math.atan2(joy.dy / TK, joy.dx), diff = wrap(tgt - player.a), m = clamp((joy.mag - .15) / .65, .3, 1);
      if (!joy.rev && Math.abs(diff) > 2.2) joy.rev = true; else if (joy.rev && Math.abs(diff) < 1.4) joy.rev = false;
      if (joy.rev) {
        const vf = player.vx * Math.cos(player.a) + player.vy * Math.sin(player.a), db = wrap(tgt - player.a - Math.PI);
        player.throttle = -m; player.steer = vf > 25 ? 0 : clamp(-db * 2.6, -1, 1);
      } else { player.steer = clamp(diff * 2.6, -1, 1); player.throttle = m; }
    } else joy.rev = false;
    { const tgt = joy.active && joy.mag > .15 ? Math.atan2(joy.dy / TK, joy.dx) : null; jTurnInput(player, tgt, joy.active && joy.rev, joy.mag, !!keys.ArrowLeft, !!keys.ArrowRight); }
    { const sp0 = Math.hypot(player.vx, player.vy); player.dBrake = drOn() && ((player.handbrake && sp0 < 150) || (DR.inZone && !player.throttle && sp0 < 110)); if (player.dBrake) { player.throttle = 0; player.handbrake = false; player.steer *= .4; } } // Delivery: brake at low speed stops the car dead
    if (drOn() && typeof drCtl === 'function') drCtl(player, dt);
    player.boost = want && player.nitro > 0 && !b;
    if (player.boost) { player.nitro = Math.max(0, player.nitro - .85 * dt / (player.nitroEff || 1)); if (!wasBoost) whoosh(); }
    wasBoost = player.boost;
    const sp = Math.hypot(player.vx, player.vy);
    if (player.slip > 110 && sp > 140 && introT <= 0) player.nitro = Math.min(1, player.nitro + .2 * dt * (player.nitroEff || 1) * (player.driftK || 1) * nitroK());
  } else if (player) player.boost = false;
  if (isHost()) for (const c of cars) if (c.isPlayer && c !== player && !c.dead && !c.bot) netDriveRemote(c, dt);
  if (hideOn()) for (const c of cars) if (c.isPlayer && !c.bot && c.testGoal == null && (HR.phase === 'intro' || HR.phase === 'final' || (c.hr === 'seeker' && HR.phase === 'head'))) { c.throttle = 0; c.steer = 0; c.handbrake = true; c.boost = false; c.wantNos = false; }
  for (const c of cars) {
    if (!c.isPlayer && !c.dead) ai(c, dt); else if (c.bot && !c.dead) { if (hideOn()) hrBotAI(c, dt); else if (c.traffic) drTrafficAI(c, dt); else botAI(c, dt); }
    if (!c.dead && c.boss && introT <= 0 && state === 'play') bossUpdate(c, dt);
    if (c === cars[0]) { updatePuddles(dt); updateEmotes(dt); }
    // damage effects: light smoke at 2 lost parts, dark smoke at 3, fire + sparks at 4
    const dmg = c.boss ? c.lost + 1 : c.lost;
    if (!c.dead && dmg >= 2 && !hiddenFrom(c)) {
      c.smT = (c.smT || 0) - dt;
      if (c.smT <= 0) {
        c.smT = dmg >= 4 ? .05 : dmg >= 3 ? .09 : .16;
        const ex = (c.cL || L) * .28, [sx, sy] = toWorld(c, ex + rand(-3, 3), rand(-4, 4));
        const fire = dmg >= 4 && Math.random() < .45;
        parts.push({ x: sx, y: sy, vx: c.vx * .2 + rand(-10, 10), vy: c.vy * .2 + rand(-34, -14), life: rand(1.1, 1.8), max: 1.8, size: rand(8, 13) * (fire ? .8 : 1), sp: fire ? (Math.random() < .5 ? 'fire' : 'fire2') : (dmg >= 3 ? 'dark' : 'smoke'), type: fire ? 'fire' : 'smoke', k: 1 });
        if (dmg >= 3 && Math.random() < .25) spark(sx, sy, 2, 90, '#ffb454');
      }
    }
  }
  modTimers(dt); modTick(dt);
  for (const c of cars) {
    if (c.inv > 0) c.inv -= dt;
    if (c.bullT > 0) c.bullT -= dt;
    if (c.perk === 'plate' && !c.dead && !c.armor) { c.plateT = (c.plateT || 0) + dt; if (c.plateT >= 15) { c.plateT = 0; c.armor = 1; ring(c.x, c.y, 44, '#4cc9f0', .4, 4); addText(c.x, c.y - 36, 'PLATING BACK', '#8fe3ff'); } }
    if (!c.dead) {
      driveCar(c, dt);
      if (c.boost && Math.random() < .9 && !hiddenFrom(c)) {
        const [ex, ey] = toWorld(c, -L / 2 - 2, rand(-4, 4)), fx = Math.cos(c.a), fy = Math.sin(c.a);
        parts.push({ x: ex, y: ey, vx: -fx * rand(120, 220) + c.vx * .6, vy: -fy * rand(120, 220) + c.vy * .6, life: rand(.1, .2), max: .2, size: rand(3, 5.5), sp: Math.random() < .4 ? 'blue' : 'fire2', type: 'fire', k: 4 });
      }
    } else {
      c.deadT += dt;
      c.vx *= Math.exp(-2.6 * dt); c.vy *= Math.exp(-2.6 * dt); c.a += c.spin * dt; c.spin *= Math.exp(-2.5 * dt);
      c.x += c.vx * dt; c.y += c.vy * dt; c.slip = 0;
      if (c.deadT < 4 && Math.random() < .5) smoke(c.x + rand(-8, 8), c.y + rand(-6, 6), c.deadT > 2, c.deadT < 2.2);
    }
    wallCollide(c); obstacleCollide(c);
    // skid marks
    if (!c.dead && c.slip > 60 && !hiddenFrom(c) && !(c.lay && c.lay !== 'g')) {
      const fx = Math.cos(c.a), fy = Math.sin(c.a), rx = -fy, ry = fx, junk = arena.id === 'junk';
      const W4 = [[-17, -10], [-17, 10], [16, -10], [16, 10]].map(([lx, ly]) => [c.x + fx * lx + rx * ly, c.y + fy * lx + ry * ly]);
      const a = clamp((c.slip - 60) / 160, .14, .5);
      const sk = skidCtx(); sk.lineCap = 'round';
      if (c.wp) for (let i = 0; i < 4; i++) {
        if (i > 1 && c.slip < 150) continue;
        sk.strokeStyle = junk ? `rgba(70,44,22,${(i > 1 ? .5 : 1) * a})` : `rgba(10,10,12,${(i > 1 ? .5 : 1) * a})`; sk.lineWidth = i > 1 ? 3.2 : 4.4;
        sk.beginPath(); sk.moveTo(c.wp[i][0], c.wp[i][1]); sk.lineTo(W4[i][0], W4[i][1]); sk.stroke();
      }
      c.wp = W4;
      const sp = Math.hypot(c.vx, c.vy);
      if (c.slip > 110 && sp > 90 && Math.random() < (c.isPlayer ? .7 : .35)) { const w = W4[Math.random() < .5 ? 0 : 1]; parts.push({ x: w[0], y: w[1], vx: rand(-20, 20) + c.vx * .15, vy: rand(-20, 20) + c.vy * .15, life: rand(.6, 1.1), max: 1.1, size: rand(4, 8), sp: junk ? 'dust' : 'smoke', type: 'smoke', k: 1.6 }); }
    } else c.wp = null;
    // damage smoke
    if (!c.dead && c.lost >= 3) {
      c.smokeT -= dt;
      if (c.smokeT <= 0) { c.smokeT = c.lost >= 4 ? .05 : .12; const [sx, sy] = toWorld(c, 14, 0); smoke(sx, sy, c.lost >= 4, c.lost >= 4 && Math.random() < .3); }
    }
  }
  if (hideOn() && hrHost()) hrTagCheck();
  for (let i = 0; i < cars.length; i++) for (let j = i + 1; j < cars.length; j++) {
    if (cars[i].dead || cars[j].dead) continue;
    collide(cars[i], cars[j]);
  }
  updateHazards(dt);
  updateScrap(dt);
  // bomber explosions (short fuse after the wreck)
  for (const b of booms) { b.t -= dt; if (b.t <= 0) explode(b); }
  booms = booms.filter(b => b.t > 0);
  // remove old wrecks (not player)
  cars = cars.filter(c => c.isPlayer || !c.dead || c.deadT < 3.2);
  // pickups
  if (state === 'play' && waveMode === 'fight' && introT <= 0 && cars.some(h => h.isPlayer && !h.dead)) {
    pickT -= dt;
    if (pickT <= 0) { if (bombOn()) { if (!pickups.length && BOMB.st !== 'boom' && BOMB.st !== 'end') bombKit(); pickT = rand(16, 24); } else { if (pickups.length < 2) spawnPickup(); pickT = rand(6, 10); } }
    for (const p of pickups) { p.t += dt; const h = cars.find(h => h.isPlayer && !h.dead && Math.hypot(p.x - h.x, p.y - h.y) < 28 && !(bombOn() && p.k === 'wrench' && !h.lost)); if (h && p.t < 90) { p.t = 99; collectPickup(p, h); } }
    pickups = pickups.filter(p => p.t < p.life);
  }
  // debris with a little height so parts tumble and bounce
  for (const d of debris) {
    d.t += dt; d.x += d.vx * dt; d.y += d.vy * dt; d.a += d.spin * dt;
    d.vz -= 900 * dt; d.z += d.vz * dt;
    if (d.z <= 0) { d.z = 0; if (d.vz < -90) { d.vz = -d.vz * .38; d.spin *= .6; spark(d.x, d.y, 2, 80, '#ccc'); } else d.vz = 0; }
    const f = Math.exp(-(d.z > 0 ? .4 : 2.8) * dt); d.vx *= f; d.vy *= f; if (d.z === 0) d.spin *= Math.exp(-3 * dt);
    if (d.x < M + 6) { d.x = M + 6; d.vx = Math.abs(d.vx) * .5; } if (d.x > W - M - 6) { d.x = W - M - 6; d.vx = -Math.abs(d.vx) * .5; }
    if (d.y < M + 6) { d.y = M + 6; d.vy = Math.abs(d.vy) * .5; } if (d.y > H - M - 6) { d.y = H - M - 6; d.vy = -Math.abs(d.vy) * .5; }
  }
  debris = debris.filter(d => d.t < 17);
  for (const p of parts) { p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; const f = Math.exp(-p.k * dt); p.vx *= f; p.vy *= f; }
  parts = parts.filter(p => p.life > 0);
  if (parts.length > 800) parts.splice(0, parts.length - 800);
  for (const t of texts) { t.t += dt; t.y -= 26 * dt; }
  texts = texts.filter(t => t.t < 1.4);
  for (const r of rings) r.t += dt;
  rings = rings.filter(r => r.t < r.max);
  hapTick(); shake *= Math.exp(-6 * dt); flashA *= Math.exp(-7 * dt); hurtA *= Math.exp(-3 * dt); HAP.ps = shake; HAP.ph = hurtA;

  // wave logic
  if (state === 'play' && drOn()) drTick(dt);
  else if (state === 'play' && hideOn()) { hrTick(dt); if (mpOn() && NET.overArmed) { gameOverT -= dt; if (gameOverT <= 0) endGame(); } }
  else if (state === 'play') {
    if (teamHost()) vsTick(dt);
    const over = LOCAL_TEAM && !NET.role ? vsMatchOver() : mpOn() ? netRoundOver() : player.dead && !CARTEST;
    if (over) {
      if ((mpOn() || teamOn()) && !NET.overArmed) { NET.overArmed = true; gameOverT = teamOn() ? 2.6 : 2.2; }
      gameOverT -= dt;
      if (gameOverT <= 0) endGame();
    } else if (!teamOn() && !CARTEST && waveMode === 'fight' && introT <= 0 && !booms.length && cars.filter(c => !c.isPlayer && !c.dead).length === 0) {
      waveMode = 'clear'; clearT = 2.6; pickups = [];
      let fixed = 0;
      for (const h of cars.filter(c => c.isPlayer)) {
        if (h.dead && mpOn()) { h.dead = false; h.deadT = 0; for (const p of PARTS) h.parts[p] = true; h.lost = 0; losePartQuiet(h, 2); h.inv = 2.5; h._key = ''; h.spin = 0; addText(h.x, h.y - 40, (h.pname || '').toUpperCase() + ' IS BACK!', '#7dffb0', true); continue; }
        const lost = PARTS.filter(p => !h.parts[p]); let f = 0;
        while (lost.length && f < 2) { const k = (Math.random() * lost.length) | 0; h.parts[lost[k]] = true; lost.splice(k, 1); f++; h.lost--; } h._key = '';
        if (h === player) fixed = f;
        h.inv = 1; h.nitro = Math.min(1, h.nitro + .3);
      }
      score += 50 * wave;
      const ckSaved = saveCheckpoint();
      if (gameMode === 'daily' && !devRun && wave >= DAILY_WAVES) { score += 1000; SFX.win(); banner('DAILY COMPLETE!', '+' + (50 * wave + 1000) + ' finish bonus', 2400); }
      else if (ckSaved) banner('BOSS BEATEN', '+' + (50 * wave) + '  /  ✅ checkpoint saved: you can continue from wave ' + (wave + 1), 2600);
      else banner('WAVE CLEARED', '+' + (50 * wave) + (fixed ? '  /  ' + fixed + ' parts repaired' : '') + (gameMode === 'daily' ? '' : wave % 2 === 0 ? '  /  new car + new arena next' : ''), 2200);
      beep(523, .1); setTimeout(() => beep(784, .2), 130); if (!(gameMode === 'daily' && wave >= DAILY_WAVES)) SFX.cheer(1);
      updateHud();
    } else if (waveMode === 'clear') {
      clearT -= dt;
      if (clearT <= 0) { if (gameMode === 'daily' && !devRun && wave >= DAILY_WAVES) endGame(true); else if (wave % 2 === 0 && !mod('nogarage') && !mpOn()) { waveMode = 'select'; showSelect(wave + 1, false); } else startWave(); }
    }
  }
}
function saveScores() { try { localStorage.setItem('scrapArenaScores', JSON.stringify(scores)); } catch (e) {} }
let boardTab = 'week', boardCache = {}, lastLocalHi = -1;
const esc = t => String(t).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
function renderBoard(hi) {
  if (hi !== undefined) lastLocalHi = hi;
  const el = $('board'); if (!el) return;
  const tabs = [['week', 'This week'], ['all', 'All time'], ['daily', 'Today\'s daily'], ['local', 'This device']];
  el.innerHTML = '<h3>LEADERBOARD</h3><div class="tabs">' + tabs.map(([k, n]) => '<button data-k="' + k + '" class="' + (k === boardTab ? 'on' : '') + '">' + n + '</button>').join('') + '</div><div class="rows"></div>';
  el.querySelectorAll('.tabs button').forEach(b => b.addEventListener('click', () => { boardTab = b.dataset.k; renderBoard(); loadBoard(); }));
  const box = el.querySelector('.rows');
  const row = (i, name, car, w, sc, me) => '<div class="row' + (me ? ' me' : '') + '"><span>' + (i + 1) + '</span><span class="n">' + esc(name) + (car ? ' · ' + esc(car) : '') + '</span><span>W' + (w | 0) + '</span><span class="s">' + (sc | 0) + '</span></div>';
  if (boardTab === 'local') {
    box.innerHTML = scores.length ? scores.slice(0, 10).map((r, i) => row(i, String(r.name || 'Player').slice(0, 14), r.car, r.wave, r.score, i === lastLocalHi)).join('') : '<div class="msg">No scored Waves runs on this device yet.</div>';
    return;
  }
  const d = boardCache[boardTab];
  if (!d) { box.innerHTML = '<div class="msg">Loading...</div>'; return; }
  if (d.offline) { box.innerHTML = '<div class="msg">Online leaderboard unavailable right now - check your connection.</div>'; return; }
  if (!d.rows.length) { box.innerHTML = '<div class="msg">No scores yet' + (boardTab === 'daily' ? ' today. Be the first!' : boardTab === 'week' ? ' this week. Be the first!' : '.') + '</div>'; return; }
  box.innerHTML = d.rows.slice(0, 10).map((r, i) => row(i, r.name, CAR_BY_ID[r.car] ? CAR_BY_ID[r.car].name : '', r.wave, r.score, r.me)).join('') +
    (d.mine && !d.rows.slice(0, 10).some(r => r.me) ? '<div class="mine">You: #' + d.mine.rank + ' of ' + d.total + ' · ' + d.mine.score + '</div>' : '<div class="msg">' + d.total + ' driver' + (d.total === 1 ? '' : 's') + '</div>');
}
async function loadBoard() {
  const k = boardTab; if (k === 'local') return;
  const q = k === 'daily' ? '?mode=daily&day=' + todayDaily().day : '?mode=waves&period=' + k;
  const r = await api('/api/top' + q + '&pid=' + PID);
  boardCache[k] = r && r.rows ? r : { offline: true };
  if (boardTab === k) renderBoard();
}
async function submitScore(mode) {
  const body = { mode, name: pname, pid: PID, score, wave, car: player ? player.styleId : '', ms: Math.round(performance.now() - runT0), kills };
  if (mode === 'daily') body.day = daily.day;
  const r = await api('/api/score', body);
  const k = mode === 'daily' ? 'daily' : 'all';
  if (r && r.rows) { boardCache[k] = r; if (mode === 'waves') { delete boardCache.week; } if (mode === 'daily' && r.mine) achDailyRank(r.mine.rank); }
  else if (r && r.error) { $('final').textContent += '  •  Online score not accepted (' + (r.error === 'implausible' ? 'run looked too fast' : r.error) + ')'; loadBoard(); return r; }
  else boardCache[k] = boardCache[k] || { offline: true };
  if (boardTab === k) renderBoard(); else if (mode === 'waves' && boardTab === 'week') loadBoard();
  return r;
}
function fmtDur(ms) { const m = Math.max(0, Math.round(ms / 60000)), h = Math.floor(m / 60); return h ? h + 'h ' + (m % 60) + 'm' : m + 'm'; }
function renderDailyBox() {
  const el = $('dailyBox'); if (!el) return;
  const D = todayDaily(), done = dailyDone(), st = streakNow();
  const yt = dailyMeta && dailyMeta.yesterday;
  $('dailySub').textContent = done ? 'Played today (' + done.score + ') - practice' : D.mod.icon + ' ' + D.mod.name + ' · ' + CAR_BY_ID[D.car].name;
  el.innerHTML = '<div class="ic">' + ico('daily', D.mod) + '</div><div>Today: <b>' + D.mod.name + '</b> - ' + D.mod.desc + '</div>' +
    '<div>Car: <b>' + CAR_BY_ID[D.car].name + '</b> · Arena: <b>' + ARENAS[D.arena].name.charAt(0) + ARENAS[D.arena].name.slice(1).toLowerCase() + '</b> · 5 waves' + (done ? ' · <b style="color:#7dffb0">Done: ' + done.score + '</b>' : '') + '</div>' +
    '<div class="mt"><span class="streak">' + (st ? '🔥 ' + st + '-day streak' : 'Start a streak: play daily') + '</span><span id="dailyCd">New daily in ' + fmtDur(msToReset()) + '</span>' + (yt && yt.name ? '<span>Yesterday\'s winner: ' + esc(yt.name) + ' (' + yt.score + ')</span>' : '') + '</div>';
}
setInterval(() => { const c = $('dailyCd'); if (c && state !== 'play') { if (todayDaily().day !== torontoDay() && !dailyMeta) daily = null; c.textContent = 'New daily in ' + fmtDur(msToReset()); } }, 30000);
function endGame(won, quit) { try { endGameInner(won, quit); } catch (e) { resultsFailSafe(e); } }
function endGameInner(won, quit) {
  if (gameMode === 'hide' && !NET.role) { hrOver(quit); return; }
  if (gameMode === 'delivery') { if (DR.phase !== 'over') drSettle('quit'); if (quit && DR.res && state === 'play') drOver(); return; }
  if (NET.role && NET.started) { netShowResults({ hostLeft: false }); return; }
  if (LOCAL_TEAM && !NET.role) { bombSpOver(quit); return; }
  state = 'over'; paused = false; $('pauseMenu').classList.add('hidden');
  const isD = gameMode === 'daily', wasDev = devRun;
  let idx = -1, kept = null, msg;
  if (devRun) {
    msg = 'Dev run ended on wave ' + wave + '  •  Score ' + score + '  •  not saved';
    devRun = false; document.body.classList.remove('dev'); gameMode = 'waves'; daily = null; todayDaily();
  } else if (isD) {
    msg = (won ? 'Daily complete!  •  ' : (quit ? 'Left on daily wave ' : 'Wrecked on daily wave ') + wave + '  •  ') + 'Score ' + score;
    if (!dailyPractice) {
      lsSet('scrapArenaDaily', { day: daily.day, score, wave });
      const got = bumpStreak();
      msg += '  •  🔥 ' + streak.n + '-day streak' + (got ? '  •  ' + got.name + ' paint unlocked!' : '');
      submitScore('daily');
    } else msg += '  •  Practice run (only your first run today counts)';
    boardTab = 'daily';
  } else {
    if (score > 0) {
      const key = pname.toLowerCase(), prev = scores.find(r => String(r.name).toLowerCase() === key);
      let entry = null;
      if (!prev) { entry = { name: pname, score, wave, car: player.carName || '', t: Date.now() }; scores.push(entry); }
      else if (score > prev.score) { Object.assign(prev, { name: pname, score, wave, car: player.carName || '', t: Date.now() }); entry = prev; }
      else kept = prev.score;
      scores.sort((x, y) => y.score - x.score);
      scores = scores.slice(0, 10);
      idx = entry ? scores.indexOf(entry) : -1;
      saveScores();
      submitScore('waves');
    }
    msg = (quit ? 'Run ended on wave ' : 'Wrecked on wave ') + wave + '  •  Score ' + score + (idx === 0 ? '  •  New high score!' : kept !== null ? '  •  Your best is still ' + kept : idx > 0 ? '  •  New personal best!' : '');
    boardTab = 'all';
  }
  best = Math.max(best, scores.length ? scores[0].score : 0);
  updateHud();
  { const ck = !isD && !quit ? getCheckpoint() : null; $('final').textContent = msg + (ck ? '  •  Checkpoint saved at wave ' + (ck.wave + 1) + ': tap CONTINUE' : '');
    const cp = !quit || score > 0 ? clubAwardRun(isD ? 'daily' : 'waves', score, kills, bossKills) : null; $('clubAwardBox').innerHTML = cp || !myClubId() ? clubAwardHtml(cp) : ''; if (!wasDev) achRun(isD && !quit, score, kills, bossKills); }
  renderBoard(idx); if (boardTab !== 'local' && !boardCache[boardTab]) loadBoard(); renderDailyBox(); renderContinue(); // no score sent (0 points, practice) = nothing else fetches this tab
  $('card').classList.remove('teamRes', 'spBomb', 'noBoard'); $('goBomb').innerHTML = 'BOMB RUN<small>3v3 vs bots · The Depot</small>';
  $('card').classList.add('over'); $('banner').classList.remove('show');
  { const ag = isD ? 'goDaily' : (getCheckpoint() && !quit && !$('goCont').classList.contains('hidden') ? 'goCont' : 'go'); for (const id of ['go', 'goCont', 'goDaily', 'goBomb', 'goOnline']) $(id).classList.toggle('again', id === ag); }
  $('overlay').querySelector('#card h1').innerHTML = won ? 'DAILY <span>DONE</span>' : quit ? 'RUN <span>ENDED</span>' : 'YOU’RE <span>SCRAP</span>';
  if (!wasDev) showAgain(isD ? 'daily' : 'waves', isD ? 'Today’s daily again' : 'Waves from wave 1 · ' + ((CAR_BY_ID[selId] || {}).name || 'same car')); else showAgain('');
  $('overlay').classList.remove('hidden');
}

