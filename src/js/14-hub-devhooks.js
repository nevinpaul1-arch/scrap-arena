/* ---------- main menu hub ---------- */
const HUB = { car: lsGet('scrapArenaHubCar', 'cruiser') };
const carLocked = d => d.unlock > Math.max(maxWave, 1);
function hubSetCar(id) {
  HUB.car = id; lsSet('scrapArenaHubCar', id); const d = CAR_BY_ID[id];
  if (!carLocked(d)) { selId = id; mpCar = id; lsSet('scrapArenaMpCar', id); SPB.car = id; lsSet('scrapArenaBombCar', id); }
  renderHubCar(true);
}
function renderHubCar(anim) {
  const d = CAR_BY_ID[HUB.car] || CARS[0], lk = carLocked(d), seq = HUB.seq = (HUB.seq || 0) + 1;
  const put = () => { // a brand-new <img> each time: some phone browsers keep painting an old filter on a reused one
    if (seq !== HUB.seq) return;
    const old = $('hubCar'), img = document.createElement('img'); img.id = 'hubCar'; img.alt = d.name; img.src = showUrl(d.id); if (lk) img.className = 'lockedCar';
    old.replaceWith(img);
    $('hubLock').classList.toggle('hidden', !lk); $('hubLockTxt').textContent = lk ? 'WAVE ' + d.unlock : '';
  };
  if (anim) { $('hubCar').classList.add('swap'); $('hubLock').classList.add('hidden'); setTimeout(put, 160); } else put();
  $('hubCarName').textContent = d.name.toUpperCase(); $('hubCarRole').textContent = d.role;
  const bar = (n, v) => '<div>' + n + '<i><b style="width:' + clamp((v + 12) / 34 * 100, 4, 100).toFixed(0) + '%"></b></i></div>';
  $('hubStats').outerHTML = carStatsHtml(d).replace('<div class="pstats"', '<div class="pstats" id="hubStats"');
  const pk = $('hubPerk'); pk.classList.toggle('lock', lk);
  pk.innerHTML = lk ? '🔒 Reach wave ' + d.unlock + ' in Waves to unlock' + (d.perk ? ' · ' + PERKS[d.perk].icon + ' ' + PERKS[d.perk].name : '') : d.perk ? '<b>' + PERKS[d.perk].icon + ' ' + PERKS[d.perk].name + '</b> · ' + PERKS[d.perk].desc : 'Base model · balanced and honest';
  $('hubDots').innerHTML = CARS.map(c => '<i class="' + (c.id === d.id ? 'on' : carLocked(c) ? 'lk' : '') + '"></i>').join('');
  const cl = myClubId(), st = $('hubBadge'); st.src = cl && !lk ? badgeFor(cl, true) : '';
  $('hubStage').style.setProperty('--cc', cl ? CLUB_BY[cl].c1 : '#e63946');
}
function renderHubProfile() {
  const cl = myClubId(), b = $('hubPBadge'); if (!b) return;
  const pic = lsGet('scrapArenaAvatarPic', '');
  b.style.backgroundImage = pic ? 'url("' + pic + '")' : cl ? 'url("' + badgeFor(cl) + '")' : ''; b.textContent = pic || cl ? '' : '＋'; b.classList.toggle('pic', !!pic);
  b.innerHTML = pic && cl ? '<img class="pbClub" src="' + badgeFor(cl) + '" alt="">' : (pic || cl ? '' : '＋');
  const bestTxt = (best ? 'Best ' + best.toLocaleString() : 'No runs yet') + (maxWave > 1 ? ' · wave ' + maxWave : '');
  $('hubRank').innerHTML = cl ? '<b style="--cc:' + CLUB_BY[cl].c1 + ';color:' + CLUB_BY[cl].c1 + '">' + clubRank(myClubPts()).name.toUpperCase() + '</b> · ' + CLUB_BY[cl].name + ' · ' + bestTxt : 'No club yet · ' + bestTxt;
}
function renderHubClub() {
  const el = $('hubClub'); if (!el) return;
  const cl = myClubId(), ev = clubEvent();
  if (!cl) {
    el.style.setProperty('--cc', '#ffbe0b'); el.style.setProperty('--cg', 'rgba(255,190,11,.18)');
    el.innerHTML = '<div class="cc1"><div><small>NEW</small><h3>MOTOR CLUBS</h3><em>Pick a crew. Wear the badge.</em></div></div><div class="ccJoin">' + CLUBS.map(c => '<img src="' + badgeFor(c.id) + '" alt="">').join('') + '</div><div class="ccNo"><p>Every game you play earns points for your club. Six clubs, a new event every week, gold for the winners.</p></div>' +
      '<div class="ccList">' + CLUBS.map(c => '<button data-join-peek="' + c.id + '" style="--k:' + c.c1 + '"><img src="' + badgeFor(c.id) + '" alt=""><span><b>' + c.name + '</b><small>' + c.motto + '</small></span></button>').join('') + '</div>' +
      '<div class="ccEv"><span class="ei">' + ev.icon + '</span><div><small>THIS WEEK · ' + fmtLeft(weekEndsIn()) + ' LEFT</small><b>' + ev.name + '</b></div></div><button class="ccGo" id="hubClubGo">JOIN A CLUB</button>';
  } else {
    const c = CLUB_BY[cl], p = myClubPts(), rk = clubRank(p), st = clubStandings(), top = Math.max(1, ...st.map(x => x.pts));
    el.style.setProperty('--cc', c.c1); el.style.setProperty('--cg', c.c1 + '33');
    el.innerHTML = '<div class="cc1"><img src="' + badgeFor(cl, true) + '" alt=""><div><small>YOUR CLUB</small><h3>' + c.name + '</h3><em>' + rk.name + ' · ' + p.toLocaleString() + ' pts</em></div></div>' +
      '<div class="ccRank"><b>' + rk.name + '</b><span>' + (rk.next ? (rk.need - p).toLocaleString() + ' to ' + rk.next : 'top rank') + '</span></div><div class="ccBar"><b style="width:' + (rk.k * 100).toFixed(1) + '%"></b></div>' +
      '<div class="ccEv"><span class="ei">' + ev.icon + '</span><div><small>CLUB EVENT · ' + fmtLeft(weekEndsIn()) + ' LEFT</small><b>' + ev.name + '</b></div></div>' +
      '<div class="ccStand">' + st.map((x, i) => '<div class="' + (x.id === cl ? 'me' : '') + '"><span>' + (i + 1) + '</span><img src="' + badgeFor(x.id) + '" alt=""><i><b style="width:' + Math.max(3, x.pts / top * 100) + '%;background:' + CLUB_BY[x.id].c1 + '"></b></i><span>' + (x.pts >= 1000 ? (x.pts / 1000).toFixed(1) + 'k' : x.pts) + '</span></div>').join('') + '</div>' +
      '<button class="ccGo" id="hubClubGo">CLUB HQ</button>';
  }
}
// slide the mode list in again whenever the menu comes back into view (mode sheets open on top of it, so nothing restarts on its own)
function hubSlide() { document.querySelectorAll('.modes .tile').forEach(t => { t.style.animation = 'none'; void t.offsetWidth; t.style.animation = ''; }); }
{ const mo = new MutationObserver(ms => { for (const m of ms) if (m.target.classList.contains('hidden') && !(m.oldValue || '').includes('hidden') && document.body.classList.contains('atHub')) { hubSlide(); break; } });
  document.querySelectorAll('.bigSheet, #mpPanel, #garageSheet, #clubSheet').forEach(el => mo.observe(el, { attributes: true, attributeFilter: ['class'], attributeOldValue: true })); }
function renderHubTiles() {
  const ck = getCheckpoint(), t = $('tCont'); t.textContent = ck ? '▶ W' + (ck.wave + 1) : ''; t.style.cursor = 'pointer';
  $('tWavesSub').textContent = maxWave > 1 ? 'Best wave ' + maxWave : 'Endless waves';
  const D = todayDaily(), done = dailyDone(), sk = streakNow();
  $('tDailyIco').innerHTML = ico('daily', D.mod); $('tDailySub').textContent = done ? 'Done · ' + done.score + ' pts' : D.mod.name + ' · ' + CAR_BY_ID[D.car].name;
  $('tStreak').textContent = sk ? '🔥 ' + sk : '';
  $('hubInstall').classList.toggle('hidden', $('installBtn').classList.contains('hidden'));
}
function renderHubTicker() {
  const ev = clubEvent(), D = todayDaily(), cl = myClubId(), yt = dailyMeta && dailyMeta.yesterday, i = '<i>◆</i>';
  const bits = ['<b>NEW</b> 📦 Delivery Run is a <b>time trial</b>: beat the Dart\'s time for stars, before the customers give up', '💣 Bomb Run is now played in <b>rounds</b>: one life each, plant or wreck their team, first to 3', '🏁 Club event: <b>' + ev.icon + ' ' + ev.name + '</b> · ' + ev.desc.toLowerCase() + ' · ends in ' + fmtLeft(weekEndsIn()),
    '📅 Today: <b>' + ico('daily', D.mod) + ' ' + D.mod.name + '</b> in the ' + CAR_BY_ID[D.car].name, '🚗 Unlocked cars now come with <b>signature perks</b>',
    cl ? CLUB_BY[cl].name + ': <b>' + weekPts().toLocaleString() + '</b> pts from you this week' : 'Join a <b>motor club</b>: tap the ＋ badge up top',
    yt && yt.name ? 'Yesterday\'s daily winner: <b>' + esc(yt.name) + '</b> (' + yt.score + ')' : '', best ? 'Your best: <b>' + best.toLocaleString() + '</b>' : ''].filter(Boolean);
  const h = bits.join(i) + i; if ($('hubTicker')._h !== h) { $('hubTicker')._h = h; $('hubTicker').innerHTML = h; }
}
function renderHub() { if (!$('hub')) return; try { renderHubCar(false); renderHubProfile(); renderHubClub(); renderHubTiles(); renderHubTicker(); renderHubGarage(); } catch (e) { console.error(e); } }
let hubSyncing = false;
function syncHub() {
  if (hubSyncing) return; hubSyncing = true;
  try { syncHub2(); } finally { hubSyncing = false; }
}
function syncHub2() {
  const at = !$('overlay').classList.contains('hidden') && !$('card').classList.contains('over');
  if (!$('card').classList.contains('over') && $('card').classList.contains('noBoard')) $('card').classList.remove('noBoard'); // Delivery / Hide & Run results hide the Waves board; nothing else does
  const was = document.body.classList.contains('atHub'); document.body.classList.toggle('atHub', at);
  if (at && ($('card').classList.contains('teamRes') || $('card').classList.contains('spBomb'))) $('card').classList.remove('teamRes', 'spBomb'); // only touch the class when needed: this runs from a class observer
  if (at && !was) { if ($('pname').parentNode !== $('pnameSlot')) $('pnameSlot').appendChild($('pname')); renderHub(); clubLoad(); }
  if ($('boardSheet').classList.contains('hidden') && $('board').parentNode === $('boardBody')) BOARD_HOME[0].insertBefore($('board'), BOARD_HOME[1]);
}
const BOARD_HOME = [$('board').parentNode, $('board').nextSibling];
new MutationObserver(syncHub).observe($('overlay'), { attributes: true, attributeFilter: ['class'] });
new MutationObserver(syncHub).observe($('card'), { attributes: true, attributeFilter: ['class'] });
new MutationObserver(syncHub).observe($('boardSheet'), { attributes: true, attributeFilter: ['class'] });
$('tWaves').addEventListener('click', e => { if (e.target.closest('#tCont') && getCheckpoint()) { continueRun(); return; } begin('waves'); });
$('tBomb').addEventListener('click', openBomb);
$('tHide').addEventListener('click', openHide);
$('tDeliver').addEventListener('click', openDelivery);
$('dsGo').addEventListener('click', () => startDelivery());
$('hsGo').addEventListener('click', startHideSP);
$('tDaily').addEventListener('click', () => begin('daily'));
$('tOnline').addEventListener('click', () => mpOpen());
$('bsGo').addEventListener('click', startBombSP);
$('hubPrev').addEventListener('click', () => { const i = CARS.findIndex(c => c.id === HUB.car); hubSetCar(CARS[(i + CARS.length - 1) % CARS.length].id); });
$('hubNext').addEventListener('click', () => { const i = CARS.findIndex(c => c.id === HUB.car); hubSetCar(CARS[(i + 1) % CARS.length].id); });
{ let sx = null; $('hubStage').addEventListener('touchstart', e => { sx = e.touches[0].clientX; }, { passive: true }); $('hubStage').addEventListener('touchend', e => { if (sx == null) return; const dx = e.changedTouches[0].clientX - sx; sx = null; if (Math.abs(dx) > 40) $(dx < 0 ? 'hubNext' : 'hubPrev').click(); }); }
$('hubBadge').addEventListener('click', openClub); $('hubPBadge').addEventListener('click', openClub);
document.addEventListener('click', e => { if (e.target.closest('#hubClubGo') || e.target.closest('[data-join-peek]')) openClub(); const sh = e.target.classList && e.target.classList.contains('bigSheet') ? e.target : null; if (sh) sh.classList.add('hidden'); });
$('hubGarage').addEventListener('click', () => openGarage());
$('hubPlayers').addEventListener('click', () => openPlayers());
$('hubMod').addEventListener('click', () => openGarage('mods'));
$('hubStage').addEventListener('click', e => { if (e.target.closest('#hubCar, .lockOv')) openGarage('cars'); });
$('hubBoard').addEventListener('click', () => { $('boardBody').appendChild($('board')); $('boardSheet').classList.remove('hidden'); loadBoard(); });
$('hubHow').addEventListener('click', () => $('howBtn').click());
$('hubInstall').addEventListener('click', () => $('installBtn').click());
$('hubFs').addEventListener('click', () => $('fsMenu').click());
if (DEV_BUILD) $('hubDev').addEventListener('click', openDev); else { $('hubDev').remove(); $('devPanel').remove(); $('devTag').remove(); }
document.addEventListener('keydown', e => { if (!document.body.classList.contains('atHub') || e.target.tagName === 'INPUT') return; if (e.code === 'ArrowLeft') $('hubPrev').click(); if (e.code === 'ArrowRight') $('hubNext').click(); });
setInterval(() => { if (document.body.classList.contains('atHub')) { renderHubClub(); renderHubTicker(); } }, 30000);
if (!CARS.some(c => c.id === HUB.car)) HUB.car = 'cruiser';
syncHub(); renderHub(); setTimeout(() => { achCheckStatic(); clubClaim(); renderHubGarage(); }, 1200);

window.__sa = { get state() { return state; }, get wave() { return wave; }, get score() { return score; }, get cars() { return cars; }, get player() { return player; },
  get pickups() { return pickups; }, get arena() { return arena.id; }, combo, killAll() { for (const c of cars) if (!c.isPlayer && !c.dead) { if (c.boss) { killCar(c, player); continue; } c.lost = 4; c.inv = 0; c.armor = 0; hitCar(c, [c.x + 26 * Math.cos(c.a), c.y + 26 * Math.sin(c.a)], player, 300, Math.cos(c.a), Math.sin(c.a)); } },
  spawnPickup() { spawnPickup(); }, get scrap() { return scrap; }, hitRegion(c, r, a) { const hl = (c.cL || L) / 2, hw = (c.cW || WD) / 2, lp = { front: [hl, 0], rear: [-hl, 0], left: [0, -hw], right: [0, hw] }[r], cp = toWorld(c, lp[0], lp[1]); c.inv = 0; c.armor = 0; return hitCar(c, cp, a === undefined ? player : a, 300, Math.cos(c.a), Math.sin(c.a)); }, get introT() { return introT; }, get joy() { return joy; }, setScrap(n) { scrap = n; }, get UP() { return UP; }, get barrels() { return barrels; }, get crusher() { return crusher; },
  perkHit(c, r, a) { const hl = (c.cL || L) / 2, hw = (c.cW || WD) / 2, lp = { front: [hl, 0], rear: [-hl, 0], left: [0, -hw], right: [0, hw] }[r], cp = toWorld(c, lp[0], lp[1]); c.inv = 0; return hitCar(c, cp, a, 300, Math.cos(c.a), Math.sin(c.a)); }, hubSetCar,
  get world() { return [W, H, CB, arena.id, OBST_C.length]; }, cloudSync, fetchPlayers, get cloud() { return CLOUD; }, get gar() { return GAR; }, openGarage, buyMod, equipMod, modUse, wantMod, get spikes() { return SPIKES; }, get goo() { return GOO; }, get obst() { return OBST_C.map(o => [o.x, o.y, o.r]); }, get smokes() { return SMOKES; }, achGive, CMODS,
  get mode() { return gameMode; }, get bomb() { return BOMB; }, hid(c) { return hiddenFrom(c); }, fade(c) { return carFade(c); }, get haz() { return { barrels, oil: oilCv, puddles: LAY && LAY.puddles, crusher, scrap: scrapItems }; }, bombKit() { bombKit(); }, get pickups() { return pickups; }, spec() { const w = specTarget(); return w ? w.pname : null; }, get lastPod() { return lastPod; }, set lastPod(v) { lastPod = v; podBtn(); }, get VS() { return VS; }, get cars() { return cars; }, teamOn, bombOn, startBombSP, openBomb, openClub, joinClub, get club() { return CLUB; }, clubWeek, clubEvent, renderHub, get hubCar() { return HUB.car; }, get player() { return player; }, bombState, setWaveNow(n) { wave = n; }, killAll() { for (const c of cars) if (!c.isPlayer && !c.dead) { c.dead = true; c.deadT = 0; } }, get checkpoint() { return getCheckpoint(); }, get wave() { return wave; }, get net() { return NET }, get netView() { return { role: NET.role, started: NET.started, room: NET.room, lobby: NET.lobby, mode: NET.mode, ping: NET.ping }; }, get carsInfo() { return cars.map(c => ({ id: c.id, p: c.isPlayer, pid: c.pid, name: c.pname, x: Math.round(c.x), y: Math.round(c.y), dead: c.dead, lost: c.lost, score: c.score || 0 })); }, get me() { return player ? { pid: player.pid, x: player.x, y: player.y, dead: player.dead } : null; }, get emotes() { return emotes.map(e => [e.c.isPlayer ? 'P' : e.c.type, e.face, e.cuss || '']); }, emote() { playerEmote(); }, set lastHit(v) { lastPlayerHitT = v; }, get lay() { return LAY; }, get wetMarks() { return wetMarks.length; }, get skids() { const n = performance.now(); return SKID.slices.filter(x => x.used && n - x.t0 < SKID.LIFE).length; }, skidAlpha() { const n = performance.now(); return SKID.slices.filter(x => x.used).map(x => +clamp((SKID.LIFE - (n - x.t0)) / SKID.FADE, 0, 1).toFixed(2)); }, setArenaNow(i) { setArena(i); }, get dev() { return devRun; }, get DEV() { return DEV; }, bossUpdateCount() { return cars.filter(c => c.boss && !c.dead).map(c => ({ k: c.bossKind, slam: !!c.slam, arm: c.arm ? +c.arm.ang.toFixed(2) : null, rage: !!c.rage, lost: c.lost })); }, get daily() { return daily; }, get kills() { return kills; }, get vs() { return { matchT: VS.matchT, score: VS.score.slice(), boss: VS.boss, bossState: VS.bossState, slots: NET.vs.slots.slice(), votes: Object.assign({}, NET.vs.votes) }; }, setVsTime(t) { VS.matchT = t; }, get teams() { return cars.filter(c => c.isPlayer).map(c => ({ pid: c.pid, team: c.team, k: c.kos || 0, d: c.deaths || 0, dmg: c.dmg || 0, dead: c.dead })); }, setMode(m) { gameMode = m; if (m === 'daily') todayDaily(); }, forceDaily(id) { daily = makeDaily(daily ? daily.day : torontoDay()); daily.mod = MODS.find(m => m.id === id); }, get oil() { return oilCv; }, endGame(w) { endGame(w); }, set score(v) { score = v; }, kill(type) { const c = cars.find(o => o.type === type && !o.dead); if (!c) return false; c.lost = 4; c.inv = 0; c.armor = 0; hitCar(c, [c.x, c.y - 13], player, 300, 0, 1); return true; }, god(on) { if (player) player.inv = on ? 1e9 : 0; }, setNitro(v) { player.nitro = v; } };
})();
