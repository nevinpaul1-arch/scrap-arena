/* ---------- driver avatars: 3D, loaded only when needed ---------- */
let AV = null, AVP = null;
// 3D quality: phones that ran slow once start light next time (sharpness and shadows drop, the models stay the same)
const AVQ = { low: lsGet('scrapArenaAvLow', 0) === 1 || (navigator.deviceMemory && navigator.deviceMemory <= 2), onSlow: () => { AVQ.low = true; lsSet('scrapArenaAvLow', 1); } };
const AV_PIC_V = 2; // bump when the models change so saved portraits are redrawn
function loadAV() {
  if (AV) return Promise.resolve(AV);
  if (!AVP) AVP = import(new URL(THREE_URL, document.baseURI).href).then(T => (AV = makeAV(T, AVQ))).catch(e => { AVP = null; throw e; });
  return AVP;
}
if (!GAR.avOwned) GAR.avOwned = [];
// Nov 2026: some gear became free; give back what players paid for it, once
(() => { if (GAR.avRef) return; const OLD = { 'head:curls': 80, 'head:beanie': 100, 'head:bandana': 150, 'face:stache': 80, 'face:goggles': 120, 'top:tank': 100, 'top:hoodie': 150, 'legs:shorts': 100, 'boots:cowboy': 200, 'extra:scarf': 120 };
  const back = GAR.avOwned.reduce((a, k) => a + (OLD[k] || 0), 0); GAR.avRef = 1;
  if (back) { GAR.gp += back; setTimeout(() => { achQ.push({ icon: '🔩', name: 'Gear you bought is free now: GP refunded', gp: back, rep: true }); achToast(); }, 2500); }
  garSave(); })();
const myAv = () => GAR.av || '';
const clubLook = id => { const c = CLUB_BY[id]; return c ? { c1: c.c1, c2: c.c2, badge: clubBadgeUrl(id) } : null; };
const avItemOk = (cat, it) => it.club ? myClubId() && myClubRank() >= it.club : (!it.price || GAR.avOwned.includes(cat + ':' + it.id));
const DRV = { pv: null, cat: 'head', try: null, pic: 0 };
function drvDispose() { if (DRV.pv) { try { DRV.pv.dispose(); } catch (e) {} DRV.pv = null; } }
function renderDriverTab(el) {
  el.innerHTML = '<div class="gDrv"><div class="gDrvView" id="drvView"><div class="drvLoad">Loading driver…</div><small class="drvHint">drag to spin</small></div><div class="gDrvSide"><div class="drvCats" id="drvCats"></div><div class="drvItems" id="drvItems"></div><div class="drvBuy" id="drvBuy"></div></div></div>';
  loadAV().then(() => {
    if (garTab !== 'driver' || !$('drvView')) return;
    DRV.try = AV.dec(myAv() || AV.enc(AV.DEF));
    drvDispose(); const dl = $('drvView').querySelector('.drvLoad'); if (dl) dl.remove();
    try { DRV.pv = AV.preview($('drvView'), DRV.try, clubLook(myClubId())); } catch (e) { DRV.pv = null; drvNo3D(); renderDrvItems(); return; }
    const cv = $('drvView').querySelector('canvas'); if (cv) cv.addEventListener('webglcontextlost', ev => { ev.preventDefault(); if (!cv.isConnected) return; drvDispose(); drvNo3D(true); });
    renderDrvItems();
  }).catch(() => { const l = $('drvView') && $('drvView').querySelector('.drvLoad'); if (l) l.textContent = 'Could not load 3D on this device.'; });
}
function drvNo3D(lost) { const v = $('drvView'); if (!v) return; v.querySelectorAll('canvas').forEach(c => c.remove()); let l = v.querySelector('.drvLoad'); if (!l) { l = document.createElement('div'); l.className = 'drvLoad'; v.prepend(l); }
  l.innerHTML = lost ? '3D paused to save memory. <button class="drvRetry">TAP TO RELOAD</button>' : 'Could not start 3D on this device. Your gear still saves.'; }
document.addEventListener('click', e => { if (e.target.closest('.drvRetry')) renderGarageSheet(); });
function renderDrvItems() {
  if (!AV || !$('drvItems')) return;
  $('drvCats').innerHTML = AV.CATS.map(([k, n]) => '<button data-dcat="' + k + '" class="' + (DRV.cat === k ? 'on' : '') + '">' + n + '</button>').join('');
  const cur = AV.dec(myAv() || AV.enc(AV.DEF)), t = DRV.try, k = DRV.cat;
  let h = '';
  if (k === 'skin' || k === 'col') {
    const list = k === 'skin' ? AV.SKIN : AV.COLS;
    h = '<div class="drvSw">' + list.map((c, i) => '<button data-dsw="' + i + '" class="' + (t[k] === i ? 'on' : '') + '" style="background:' + c + '"></button>').join('') + '</div>';
    if (k === 'skin') h += '<small class="drvSub">HAIR</small><div class="drvSw">' + AV.HAIR.map((c, i) => '<button data-dhair="' + i + '" class="' + (t.hair === i ? 'on' : '') + '" style="background:' + c + '"></button>').join('') + '</div>';
    if (k === 'col') h += '<p class="drvNote">Main colour for suits, tees, helmets and sneakers.</p>';
  } else {
    h = '<div class="drvGrid">' + AV.ITEMS[k].slice().sort((a, b) => (a.club ? 1e6 + a.club : a.price || 0) - (b.club ? 1e6 + b.club : b.price || 0)).map(it => { const ok = avItemOk(k, it), worn = cur[k] === it.id, trying = t[k] === it.id;
      return '<button data-ditem="' + it.id + '" class="' + (worn ? 'worn ' : '') + (trying ? 'on ' : '') + (ok ? '' : 'lk') + '"><span class="di">' + it.icon + '</span><b>' + it.name + '</b><small>' + (worn ? '✓ WEARING' : ok ? (it.club ? 'CLUB GEAR' : it.price ? 'OWNED' : 'FREE') : it.club ? '🔒 ' + CLUB_RANKS[it.club][0] : '🔩 ' + it.price) + '</small></button>'; }).join('') + '</div>';
  }
  $('drvItems').innerHTML = h;
  // buy bar for an item being tried on but not owned
  const bb = $('drvBuy'); bb.innerHTML = '';
  for (const c of ['head', 'face', 'top', 'legs', 'boots', 'extra']) { const it = AV.ITEMS[c].find(i => i.id === t[c]); if (it && !avItemOk(c, it)) {
    bb.innerHTML = it.club ? '<span>🔒 ' + it.name + ': reach <b>' + CLUB_RANKS[it.club][0] + '</b> in a club</span><button data-drevert="1">PUT BACK</button>'
      : '<span>Trying on <b>' + it.name + '</b></span><button data-drevert="1">PUT BACK</button><button class="buy" data-dbuy="' + c + ':' + it.id + '"' + (GAR.gp >= it.price ? '' : ' disabled') + '>' + (GAR.gp >= it.price ? 'BUY · ' + it.price + ' GP' : 'NEED ' + it.price + ' GP') + '</button>'; break; } }
}
function drvApply(equip) { // show DRV.try on the turntable; save it if everything worn is owned
  if (!DRV.pv) return; DRV.pv.set(DRV.try, clubLook(myClubId()));
  const allOk = ['head', 'face', 'top', 'legs', 'boots', 'extra'].every(c => avItemOk(c, AV.ITEMS[c].find(i => i.id === DRV.try[c]) || { price: 0 }));
  if (allOk || equip) { GAR.av = AV.enc(DRV.try); garSave(); clearTimeout(DRV.pic); DRV.pic = setTimeout(drvPortrait, 700); if (NET.role === 'guest') netSend({ av: GAR.av }); }
  renderDrvItems();
}
function drvPortrait() { if (!DRV.pv) return; try { lsSet('scrapArenaAvatarPic', DRV.pv.snapshot(96)); lsSet('scrapArenaAvPicV', AV_PIC_V); renderHubProfile(); } catch (e) {} }
// warm up the 3D quietly at the menu so the garage and podium open instantly; redraw an old or missing portrait
function avRefreshPic() {
  if (!AV || !GAR.av || state === 'play' || (lsGet('scrapArenaAvPicV', 0) === AV_PIC_V && lsGet('scrapArenaAvatarPic', ''))) return;
  const h = document.createElement('div'); h.style.cssText = 'position:fixed;left:-500px;top:0;width:200px;height:200px;pointer-events:none;opacity:0'; document.body.appendChild(h);
  let pv = null; try { pv = AV.preview(h, AV.dec(GAR.av), clubLook(myClubId())); lsSet('scrapArenaAvatarPic', pv.snapshot(96)); lsSet('scrapArenaAvPicV', AV_PIC_V); renderHubProfile(); } catch (e) {}
  try { pv && pv.dispose(); } catch (e) {} h.remove();
}
function avWarm(tries) { if (AV) return; if (state === 'play' || document.visibilityState !== 'visible') { if (tries < 6) setTimeout(() => avWarm(tries + 1), 20000); return; }
  (window.requestIdleCallback || (f => setTimeout(f, 300)))(() => loadAV().then(avRefreshPic).catch(() => {}), { timeout: 5000 }); }
setTimeout(() => avWarm(0), 6000);
if (typeof DEV_BUILD !== 'undefined' && DEV_BUILD) window.__av = { get AV() { return AV; }, AVQ, show: p => showPodium(p), close: () => closePodium(), get POD() { return POD; }, get pv() { return DRV.pv; } };
document.addEventListener('click', e => {
  const c = e.target.closest('[data-dcat]'); if (c) { DRV.cat = c.dataset.dcat; renderDrvItems(); return; }
  const it = e.target.closest('[data-ditem]'); if (it && DRV.try) { DRV.try[DRV.cat] = it.dataset.ditem; drvApply(); DRV.pv && DRV.pv.play(DRV.cat === 'boots' ? 'dance' : 'wave'); return; }
  const sw = e.target.closest('[data-dsw]'); if (sw && DRV.try) { DRV.try[DRV.cat] = +sw.dataset.dsw; drvApply(); return; }
  const hr = e.target.closest('[data-dhair]'); if (hr && DRV.try) { DRV.try.hair = +hr.dataset.dhair; drvApply(); return; }
  if (e.target.closest('[data-drevert]') && DRV.try) { DRV.try = AV.dec(myAv() || AV.enc(AV.DEF)); drvApply(); return; }
  const by = e.target.closest('[data-dbuy]'); if (by && !by.disabled) { const [cat, id] = by.dataset.dbuy.split(':'), item = AV.ITEMS[cat].find(i => i.id === id); if (!item || GAR.gp < item.price) return;
    GAR.gp -= item.price; GAR.avOwned.push(cat + ':' + id); garSave(); SFX.cheer && SFX.cheer(.8); drvApply(true); DRV.pv && DRV.pv.play('cheer'); renderHubGarage(); $('garGp').textContent = GAR.gp.toLocaleString(); }
});
/* ---------- podium after matches ---------- */
const GAG_TXT = ['Champagne shower! 🍾', 'Get off my podium! 🦶', 'Pie in the face! 🥧', 'Trophy thief! 🏆', 'Dance-off! 💃'];
let lastPod = null, POD = null;
function podPayload(hs) { // host side: top 3 by score, with each driver's look, and one gag everybody sees
  const tops = hs.slice().sort((a, b) => (b.score || 0) - (a.score || 0) || (b.kos || 0) - (a.kos || 0)).slice(0, 3)
    .map(c => [c.pname || 'Driver', c.av || (c.bot || !c.pid ? 'r' + ((c.id * 7919) % 100000) : ''), c.club || '', c.score || 0, c.crank | 0]);
  return tops.length >= 2 ? { tops, gag: (Math.random() * 5) | 0 } : null;
}
function showPodium(pod) {
  if (!pod || !pod.tops || pod.tops.length < 2) return; lastPod = pod; podBtn();
  closePodium(); const ov = document.createElement('div'); ov.id = 'podium'; ov.innerHTML = '<div class="podGl"></div><div class="podTitle"><small>MATCH PODIUM</small><b>🏆 ' + esc(pod.tops[0][0]) + '</b></div><div class="podCap"></div><div class="podSkip">tap to skip</div><div class="podLoad">Setting up the podium…</div>';
  document.body.appendChild(ov); ov.addEventListener('click', closePodium);
  loadAV().then(() => {
    if (!document.getElementById('podium')) return; ov.querySelector('.podLoad').remove();
    const tops = pod.tops.map(t => ({ name: t[0], cfg: t[1], club: clubLook(t[2]), score: t[3], rank: t[4] }));
    // club gear needs the wearer's club level, so pass it through build via a wrapped cfg
    try { POD = AV.podium(ov, tops.map(t => ({ cfg: t.cfg, club: t.club })), pod.gag, '', () => setTimeout(() => { if (document.getElementById('podium')) closePodium(); }, 2200)); } catch (e) { closePodium(); return; }
    const pcv = ov.querySelector('canvas'); pcv.classList.add('podCv'); pcv.addEventListener('webglcontextlost', ev => { ev.preventDefault(); if (pcv.isConnected) closePodium(); });
    const labs = tops.map((t, i) => { const d = document.createElement('div'); d.className = 'podLab'; d.innerHTML = '<span class="pm">' + ['🥇', '🥈', '🥉'][i] + '</span>' + (t.club ? '<img src="' + t.club.badge + '" alt="">' : '') + '<b>' + esc(t.name) + '</b><em>' + (t.score | 0).toLocaleString() + '</em>'; ov.appendChild(d); return d; });
    setTimeout(() => { const c = ov.querySelector('.podCap'); if (c) { c.textContent = GAG_TXT[pod.gag % 5]; c.classList.add('show'); } }, 2600);
    (function lab() { if (!POD || !document.getElementById('podium')) return; POD.drivers.forEach((r, i) => { const [x, y] = POD.project(r, .75); labs[i].style.left = (x * 100) + '%'; labs[i].style.top = (y * 100) + '%'; }); requestAnimationFrame(lab); })();
    SFX.cheer && SFX.cheer(1);
  }).catch(closePodium);
}
function podClear() { try { lastPod = null; closePodium(); podBtn(); } catch (e) {} } // the replay button belongs to the match that just ended, nothing after it
function closePodium() { if (POD) { try { POD.dispose(); } catch (e) {} POD = null; } const o = document.getElementById('podium'); if (o) o.remove(); }
function podBtn() { let b = $('podReplay'); if (!b) { b = document.createElement('button'); b.id = 'podReplay'; b.textContent = '🏆 Podium'; b.addEventListener('click', () => showPodium(lastPod)); $('menuLinks').appendChild(b); } b.style.display = lastPod ? '' : 'none'; }
/* ---------- cloud save + who's online ---------- */
let PKEY = lsGet('scrapArenaKey', '');
if (!/^[a-z0-9]{20,}$/.test(PKEY)) { PKEY = Array.from({ length: 24 }, () => '0123456789abcdefghijklmnopqrstuvwxyz'[(Math.random() * 36) | 0]).join(''); lsSet('scrapArenaKey', PKEY); }
const CLOUD = Object.assign({ code: '', at: 0, hash: '', ok: null, last: 0 }, lsGet('scrapArenaCloud', {}));
const cloudKeep = () => { try { localStorage.setItem('scrapArenaCloud', JSON.stringify(CLOUD)); } catch (e) {} };
const CLOUD_SKIP = new Set(['scrapArenaPid', 'scrapArenaKey', 'scrapArenaCloud', 'scrapArenaAvatarPic', 'scrapArenaAvLow', 'scrapArenaAvPicV']);
function cloudData() { const o = {}; try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && k.startsWith('scrapArena') && !CLOUD_SKIP.has(k)) o[k] = localStorage.getItem(k); } } catch (e) {} return o; }
const strHash = s => { let h = 5381; for (let i = 0; i < s.length; i++) h = (h * 33 + s.charCodeAt(i)) | 0; return String(h >>> 0); };
function presMode() {
  if (NET.role) return NET.started ? (versusOn() ? (NET.vs && NET.vs.kind === 'bomb' ? 'bombmp' : 'derby') : 'coop') : 'lobby';
  if (state === 'play' || state === 'select') return LOCAL_TEAM ? 'bomb' : gameMode === 'daily' ? 'daily' : 'waves';
  if (!$('garageSheet').classList.contains('hidden')) return 'garage';
  return 'menu';
}
const clubLife = () => (CLUB.life && CLUB.id && CLUB.life[CLUB.id]) || 0;
const roomInfo = () => { const L = NET.lobby, n = L && L.players ? L.players.length : 1, v = NET.mode === 'versus'; return (v ? 'v' : 'c') + n + '/' + (v ? 6 : 2); };
function presInfo() { const m = presMode(); return { pid: PID, key: PKEY, name: pname, club: myClubId(), cpts: clubLife(), car: HUB.car, wave: maxWave, mode: m, room: m === 'lobby' ? NET.room || '' : '', rinfo: m === 'lobby' ? roomInfo() : '' }; }
let cloudBusy = false;
async function cloudSync(final) { // saves progress when it changed, and tells the server "I'm here"
  if (cloudBusy || devRun) return;
  const js = JSON.stringify(cloudData()), h = strHash(js), body = presInfo();
  if (h !== CLOUD.hash) body.data = js;
  cloudBusy = true;
  try {
    const r = await fetch(API + '/api/profile/sync', { method: 'POST', body: JSON.stringify(body), keepalive: !!final && js.length < 60000 });
    const j = await r.json().catch(() => ({}));
    if (r.status === 403) { CLOUD.ok = false; CLOUD.err = 'key'; }
    else if (j.ok) { CLOUD.code = j.code; CLOUD.ok = true; CLOUD.err = ''; CLOUD.last = Date.now(); if (body.data) { CLOUD.hash = h; CLOUD.at = j.updated; } }
    else CLOUD.ok = false;
  } catch (e) { CLOUD.ok = false; CLOUD.err = 'offline'; }
  cloudBusy = false; cloudKeep(); if (plTab === 'save') renderPlayers();
}
// merge saved progress into this browser: unlocks and points keep the best of both
function cloudMerge(rem, preferRemote) {
  let changed = false; const P = v => { try { return JSON.parse(v); } catch (e) { return v; } };
  const put = (k, v) => { const s = typeof v === 'string' ? v : JSON.stringify(v); if (localStorage.getItem(k) !== s) { localStorage.setItem(k, s); changed = true; } };
  const maxObj = (a, b) => { const o = {}; for (const k of new Set([...Object.keys(a || {}), ...Object.keys(b || {})])) o[k] = Math.max(+(a || {})[k] || 0, +(b || {})[k] || 0); return o; };
  for (const [k, rv] of Object.entries(rem || {})) {
    if (CLOUD_SKIP.has(k) || typeof rv !== 'string' || !k.startsWith('scrapArena')) continue;
    const lv = localStorage.getItem(k); if (lv === rv) continue;
    if (lv == null) { put(k, rv); continue; }
    const L = P(lv), R = P(rv);
    try {
      if (k === 'scrapArenaMaxWave') put(k, String(Math.max(+L || 1, +R || 1)));
      else if (k === GAR_KEY && L && R) { const o = Object.assign({}, preferRemote ? R : L); o.gp = Math.max(L.gp || 0, R.gp || 0); o.owned = [...new Set([...(L.owned || []), ...(R.owned || [])])]; o.ach = Object.assign({}, R.ach, L.ach); o.st = maxObj(L.st, R.st); o.rep = Object.assign({}, L.rep, R.rep); put(k, o); }
      else if (k === CLUB_KEY && L && R) { const o = Object.assign({}, preferRemote ? R : L); o.life = maxObj(L.life, R.life); if (L.week && R.week && L.week.w === R.week.w) o.week = { w: L.week.w, pts: Math.max(L.week.pts || 0, R.week.pts || 0) }; put(k, o); }
      else if (k === 'scrapArenaScores' && Array.isArray(L) && Array.isArray(R)) { const seen = new Set(), all = [...L, ...R].filter(x => { const s = JSON.stringify(x); if (seen.has(s)) return false; seen.add(s); return true; }); put(k, all.sort((a, b) => b.score - a.score).slice(0, 10)); }
      else if (k === 'scrapArenaStreak' && L && R) put(k, (R.last || '') > (L.last || '') ? Object.assign({}, R, { best: Math.max(L.best || 0, R.best || 0) }) : Object.assign({}, L, { best: Math.max(L.best || 0, R.best || 0) }));
      else if (preferRemote) put(k, rv);
    } catch (e) {}
  }
  return changed;
}
async function cloudBoot() { // on start: register, or pick up progress another device saved to the same code
  try {
    const r = await fetch(API + '/api/profile/me', { method: 'POST', body: JSON.stringify({ pid: PID, key: PKEY }) }); const j = await r.json();
    if (r.status === 403) { CLOUD.ok = false; CLOUD.err = 'key'; cloudKeep(); return; }
    if (j.none) { cloudSync(); return; }
    CLOUD.code = j.code; CLOUD.ok = true; cloudKeep();
    if (j.updated > (CLOUD.at || 0) + 1500 && j.data && state === 'menu') {
      const changed = cloudMerge(JSON.parse(j.data), false);
      CLOUD.at = j.updated; CLOUD.hash = ''; cloudKeep();
      if (changed) { lsSet('scrapArenaCloudMsg', 'Progress synced from your other device'); location.reload(); return; }
    }
    cloudSync();
  } catch (e) { CLOUD.ok = false; CLOUD.err = 'offline'; cloudKeep(); }
}
async function cloudRestore(code) {
  const r = await fetch(API + '/api/profile/restore', { method: 'POST', body: JSON.stringify({ code }) }); const j = await r.json().catch(() => ({}));
  if (!r.ok || !j.pid) return j.error === 'not found' ? 'No save found for that code.' : 'Could not restore right now, try again.';
  if (j.pid === PID) return 'That is already this device\'s save code.';
  try { cloudMerge(JSON.parse(j.data || '{}'), true); } catch (e) {}
  lsSet('scrapArenaPid', j.pid); lsSet('scrapArenaKey', j.key);
  Object.assign(CLOUD, { code: j.code, at: j.updated, hash: '', ok: true, err: '' }); cloudKeep();
  lsSet('scrapArenaCloudMsg', 'Progress restored · welcome back!'); location.reload(); return '';
}
let presLast = '';
setInterval(() => { if (document.visibilityState !== 'visible') return; const js = JSON.stringify(cloudData()), m = presMode() + (NET.room || '') + (NET.lobby ? roomInfo() : ''); if (strHash(js) !== CLOUD.hash || m !== presLast || Date.now() - (CLOUD.last || 0) > 30000) { presLast = m; cloudSync(); } }, 4000);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') cloudSync(true); });
setTimeout(cloudBoot, 1200);
{ const m = lsGet('scrapArenaCloudMsg', ''); if (m) { try { localStorage.removeItem('scrapArenaCloudMsg'); } catch (e) {} setTimeout(() => { achQ.push({ icon: '☁️', name: m, gp: 0, rep: true, msg: true }); achToast(); }, 1500); } }
/* ---------- players sheet: online now, clubs, my save ---------- */
let plTab = '', PL = { players: [], clubSizes: {}, at: 0 }, plTimer = 0;
const ACT = { menu: '🏠 In the garage menu', garage: '🔧 In the Garage', waves: '🔥 Playing Waves', daily: '📅 Playing the Daily', bomb: '💣 Bomb Run vs bots', lobby: '🚪 Waiting in a room', coop: '🤝 Online co-op', derby: '⚔️ Online Team Derby', bombmp: '💣 Online Bomb Run' };
const agoTxt = s => s < 90 ? 'just now' : s < 3600 ? Math.round(s / 60) + ' min ago' : s < 86400 ? Math.round(s / 3600) + ' h ago' : Math.round(s / 86400) + ' d ago';
async function fetchPlayers() { try { const r = await fetch(API + '/api/players?pid=' + PID); const j = await r.json(); if (j.players) { PL = Object.assign(j, { at: Date.now() }); renderPlayers(); renderHubOnline(); } } catch (e) {} }
function renderHubOnline() { const n = PL.players.filter(p => p.on && !p.me).length, el = $('hubOnline'); if (el) { el.textContent = n; el.classList.toggle('zero', !n); } }
function openPlayers(tab) { $('playersSheet').classList.remove('hidden'); plTab = tab || plTab || 'online'; renderPlayers(); fetchPlayers(); clearInterval(plTimer); plTimer = setInterval(() => { if ($('playersSheet').classList.contains('hidden')) { clearInterval(plTimer); plTab = ''; return; } fetchPlayers(); }, 6000); }
function plJoinBtn(p) { // room size comes with presence: never offer a full room
  const m = /^([cv])(\d)\/(\d)$/.exec(p.rinfo || ''), full = m && +m[2] >= +m[3], lbl = m ? (m[1] === 'v' ? 'VERSUS ' : 'CO-OP ') + m[2] + '/' + m[3] : '';
  return full ? '<span class="plFull">' + lbl + ' · FULL</span>' : '<button class="plJoin" data-pjoin="' + esc(p.room) + '"><b>JOIN</b>' + (lbl ? '<small>' + lbl + '</small>' : '') + '</button>';
}
function plRow(p) {
  const c = CLUB_BY[p.club], rk = c ? clubRank(p.cpts) : null;
  return '<div class="plR' + (p.on ? ' on' : '') + (p.me ? ' me' : '') + '"><i class="dot"></i>' + (c ? '<img class="cb" src="' + clubBadgeUrl(p.club) + '" alt="">' : '<span class="cb none">🏁</span>') +
    '<div class="pn"><b>' + esc(p.name) + (p.me ? ' <em>you</em>' : '') + '</b><small>' + (c ? esc(c.name) + ' · ' + rk.name : 'No club') + (p.wave > 1 ? ' · best wave ' + p.wave : '') + '</small></div>' +
    '<div class="pa">' + (p.on ? '<small>' + (ACT[p.mode] || ACT.menu) + '</small>' : '<small class="off">' + agoTxt(p.ago) + '</small>') + '</div>' +
    (p.room && !p.me && !NET.role ? plJoinBtn(p) : (CAR_BY_ID[p.car] ? '<img class="pc" src="' + tileUrl(p.car) + '" alt="">' : '')) + '</div>';
}
function renderPlayers() {
  const el = $('plBody'); if (!el || $('playersSheet').classList.contains('hidden')) return;
  document.querySelectorAll('#plTabs button').forEach(b => b.classList.toggle('on', b.dataset.pt === plTab));
  const on = PL.players.filter(p => p.on), off = PL.players.filter(p => !p.on);
  $('plCount').textContent = on.length + ' online';
  if (plTab === 'online') {
    el.innerHTML = (PL.at ? '' : '<p class="gNote">Loading players…</p>') + (on.length ? '<h4 class="gH">ONLINE NOW</h4><div class="plList">' + on.map(plRow).join('') + '</div>' : (PL.at ? '<p class="gNote">Nobody else is online right now. Start a room from <b>Online</b> and share the code.</p>' : '')) +
      (off.length ? '<h4 class="gH">SEEN THIS WEEK</h4><div class="plList">' + off.slice(0, 40).map(plRow).join('') + '</div>' : '');
  } else if (plTab === 'clubs') {
    const by = {}; for (const p of PL.players) if (CLUB_BY[p.club]) (by[p.club] = by[p.club] || []).push(p);
    el.innerHTML = '<p class="gNote">Members seen this week. Rank comes from each player\'s lifetime points for their club.</p>' + CLUBS.slice().sort((a, b) => (PL.clubSizes[b.id] || 0) - (PL.clubSizes[a.id] || 0)).map(c => {
      const m = (by[c.id] || []).sort((a, b) => (b.on - a.on) || b.cpts - a.cpts);
      return '<div class="plClub' + (myClubId() === c.id ? ' mine' : '') + '" style="--cc:' + c.c1 + '"><div class="pcH"><img src="' + badgeFor(c.id, true) + '" alt=""><div><b>' + esc(c.name) + '</b><small>' + (PL.clubSizes[c.id] || 0) + ' members · ' + m.filter(p => p.on).length + ' online</small></div></div>' +
        (m.length ? '<div class="pcM">' + m.map(p => '<span class="' + (p.on ? 'on' : '') + (p.me ? ' me' : '') + '"><i class="dot"></i>' + esc(p.name) + ' <em>' + clubRank(p.cpts).name + '</em></span>').join('') + '</div>' : '<div class="pcM empty">No members seen this week</div>') + '</div>';
    }).join('');
  } else {
    const st = CLOUD.ok ? '✅ Saved to the cloud' + (CLOUD.last ? ' · ' + agoTxt(Math.round((Date.now() - CLOUD.last) / 1000)) : '') : CLOUD.err === 'key' ? '⚠️ This save is linked to another device. Restore your code below.' : '⏳ Not saved yet (offline?). It saves automatically when you\'re online.';
    el.innerHTML = '<div class="svBox"><small>YOUR SAVE CODE</small><div class="svCode">' + (CLOUD.code || '····-····') + '</div><button class="mBtn buy" id="svCopy"' + (CLOUD.code ? '' : ' disabled') + '>COPY CODE</button><p>' + st + '</p></div>' +
      '<p class="gNote">Your progress (unlocked cars, best wave, Garage Points, mods, achievements, club and scores) saves to the cloud by itself. On a new phone, another browser, or after clearing data, enter this code to get it all back. Keep it private: anyone with the code can load your save.</p>' +
      '<div class="svRestore"><input id="svIn" maxlength="9" placeholder="ABCD-1234" autocapitalize="characters" autocomplete="off"><button class="mBtn" id="svGo">RESTORE</button></div><p class="svMsg" id="svMsg"></p>';
  }
}
document.addEventListener('click', async e => {
  const t = e.target.closest('#plTabs [data-pt]'); if (t) { plTab = t.dataset.pt; renderPlayers(); return; }
  const j = e.target.closest('[data-pjoin]'); if (j) { $('playersSheet').classList.add('hidden'); mpOpen(j.dataset.pjoin); $('mpJoin').click(); return; }
  if (e.target.closest('#svCopy')) { try { await navigator.clipboard.writeText(CLOUD.code); e.target.textContent = '✓ COPIED'; } catch (er) { e.target.textContent = CLOUD.code; } return; }
  const g = e.target.closest('#svGo'); if (g) {
    const v = ($('svIn').value || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (v.length !== 8) { $('svMsg').textContent = 'Codes are 8 characters, like ABCD-1234.'; return; }
    if (g.dataset.sure !== '1') { g.dataset.sure = '1'; g.textContent = 'TAP AGAIN TO CONFIRM'; $('svMsg').textContent = 'This loads that save onto this device. Unlocks and points keep the best of both.'; return; }
    g.disabled = true; g.textContent = 'RESTORING…'; const err = await cloudRestore(v); if (err) { $('svMsg').textContent = err; g.disabled = false; g.dataset.sure = ''; g.textContent = 'RESTORE'; }
  }
});
setInterval(() => { if (state === 'menu' && document.visibilityState === 'visible') fetchPlayers(); }, 45000); setTimeout(fetchPlayers, 2500);
/* ---------- chat: global + club (server), room (through the game room) ---------- */
const CH = { tab: 'g', msgs: { g: [], c: [], r: [] }, last: { g: 0, c: 0 }, me: '', seen: Object.assign({ g: 0, c: 0 }, lsGet('scrapArenaChatSeen', {})), unread: { g: 0, c: 0, r: 0 }, muted: lsGet('scrapArenaMuted', []), timer: 0, busy: false, err: '' };
const QUICK = ['GG 🤝', 'Rematch? 🔁', 'Nice hit! 💥', 'Who wants a game?', '😂', '🔥🔥', 'Watch the bomb! 💣', 'Pass it! 🏈'];
const chatOpen = () => !$('chatSheet').classList.contains('hidden');
async function chatPull(ch) {
  try {
    const r = await fetch(API + '/api/chat?ch=' + ch + '&pid=' + PID + '&after=' + (CH.last[ch] || 0)); const j = await r.json();
    if (j.me) CH.me = j.me;
    if (j.msgs && j.msgs.length) { CH.msgs[ch] = CH.msgs[ch].concat(j.msgs).slice(-120); CH.last[ch] = j.msgs[j.msgs.length - 1].id;
      const fresh = j.msgs.filter(m => m.id > (CH.seen[ch] || 0) && m.u !== CH.me && !CH.muted.includes(m.u)).length;
      if (chatOpen() && CH.tab === ch) chatMarkSeen(); else CH.unread[ch] = Math.min(99, fresh + (CH.seen[ch] ? 0 : 0)); }
  } catch (e) {}
  chatBadge(); if (chatOpen() && CH.tab === ch) renderChat(); if (ch === 'c') cqChatRefresh();
}
function chatMarkSeen() { if (CH.tab === 'r') { CH.unread.r = 0; } else { CH.seen[CH.tab] = CH.last[CH.tab] || 0; CH.unread[CH.tab] = 0; lsSet('scrapArenaChatSeen', CH.seen); } chatBadge(); }
function chatBadge() { const n = CH.unread.g + CH.unread.c + CH.unread.r, el = $('hubChatN'); if (el) { el.textContent = n > 9 ? '9+' : n; el.classList.toggle('zero', !n); }
  const rb = $('lobChatN'); if (rb) { rb.textContent = CH.unread.r; rb.classList.toggle('zero', !CH.unread.r); } const mb = $('chatBtnN'); if (mb) { mb.textContent = CH.unread.r; mb.classList.toggle('zero', !CH.unread.r); } }
function openChat(tab) {
  for (const k in keys) keys[k] = false;
  $('chatSheet').classList.remove('hidden'); CH.tab = tab || (NET.role ? 'r' : CH.tab === 'r' ? 'g' : CH.tab); CH.err = '';
  if (CH.tab === 'c' && !myClubId()) CH.tab = 'g';
  renderChat(true); chatMarkSeen(); if (CH.tab !== 'r') chatPull(CH.tab);
  clearInterval(CH.timer); CH.timer = setInterval(() => { if (!chatOpen()) { clearInterval(CH.timer); return; } if (CH.tab !== 'r') chatPull(CH.tab); }, 3000);
}
function chatLine(m) {
  const c = CLUB_BY[m.club], mine = m.u === CH.me, muted = CH.muted.includes(m.u);
  if (muted) return '';
  const txt = esc(m.t).replace(/#([A-Z]{4})\b/g, (a, code) => '<button class="chJoin" data-pjoin="' + code + '">JOIN #' + code + '</button>');
  const ago = Math.max(0, Math.round((Date.now() - m.ts) / 1000));
  return '<div class="chL' + (mine ? ' me' : '') + '">' + (c ? '<img src="' + clubBadgeUrl(m.club) + '" alt="">' : '<span class="nb">🏁</span>') + '<div><b' + (mine ? '' : ' data-cu="' + esc(m.u) + '" data-cn="' + esc(m.name || m.n || '') + '"') + ' style="color:' + (c ? c.c1 : '#cfd6e2') + '">' + esc(m.name || m.n || 'Driver') + '</b><small>' + (ago < 60 ? 'now' : ago < 3600 ? Math.round(ago / 60) + 'm' : Math.round(ago / 3600) + 'h') + '</small><p>' + txt + '</p></div></div>';
}
function renderChat(scroll) {
  const el = $('chatBody'); if (!el || !chatOpen()) return;
  const inRoom = !!NET.role, tabs = [['g', '🌍 GLOBAL'], ['c', '🏁 CLUB'], ...(inRoom ? [['r', '🚪 ROOM']] : [])];
  $('chatTabs').innerHTML = tabs.map(([k, n]) => '<button data-cht="' + k + '" class="' + (CH.tab === k ? 'on' : '') + '">' + n + (CH.unread[k] && CH.tab !== k ? ' <em>' + CH.unread[k] + '</em>' : '') + '</button>').join('');
  const list = CH.msgs[CH.tab] || [], wasBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 40;
  let empty = CH.tab === 'c' && !myClubId() ? 'Join a club to chat with your crew.' : CH.tab === 'r' ? 'Room chat: only players in this room see it.' : 'No messages yet. Say hi!';
  el.innerHTML = list.length ? list.map(chatLine).join('') : '<p class="gNote chEmpty">' + empty + '</p>';
  if (scroll || wasBottom) el.scrollTop = el.scrollHeight;
  const q = QUICK.slice(); if (NET.role && NET.room && !NET.started) q.unshift('Join my room #' + NET.room);
  $('chatQuick').innerHTML = q.map(t => '<button data-chq="' + esc(t) + '">' + esc(t) + '</button>').join('');
  $('chatErr').textContent = CH.err; $('chatMuted').innerHTML = CH.muted.length ? CH.muted.length + ' muted · <button data-chunmute="all">unmute all</button>' : '';
}
async function chatSend(text, chArg) {
  const ch = chArg || CH.tab, mini = !!chArg, inp = mini ? $('cqChatIn') : $('chatIn'), t = String(text || '').trim().slice(0, 140);
  const showErr = msg => { if (mini) { const e = $('cqChatErr'); if (e) e.textContent = msg; } else CH.err = msg; };
  if (!t || CH.busy) return;
  if (ch === 'r') { if (!NET.role) return; netSend({ c: 'chat', t, club: myClubId() }); if (inp) inp.value = ''; return; }
  CH.busy = true; showErr('');
  try {
    const r = await fetch(API + '/api/chat/send', { method: 'POST', body: JSON.stringify({ pid: PID, key: PKEY, ch, t, name: (($('pname') || {}).value || '').trim() || pname }) }); const j = await r.json().catch(() => ({}));
    if (r.ok && j.msg) { if (inp) inp.value = ''; CH.me = j.msg.u; if (j.msg.id > (CH.last[ch] || 0) + 1) await chatPull(ch); else { CH.msgs[ch].push(j.msg); CH.last[ch] = j.msg.id; } if (mini) cqChatRefresh(); else chatMarkSeen(); }
    else showErr(r.status === 429 ? (j.error === 'repeat' ? 'Same message again? Say something new.' : 'Slow down a little' + (j.wait ? ' (' + j.wait + ' s)' : '') + '.') : r.status === 403 ? 'Setting up your profile, try again in a moment.' : j.error === 'no club' ? 'Join a club first.' : 'Could not send. Check your connection.');
    if (r.status === 403) cloudSync();
  } catch (e) { showErr('Could not send. Check your connection.'); }
  CH.busy = false; if (!mini) renderChat(true); else if (inp) inp.focus();
}
function cqChatHtml() {
  return '<div class="cqChat"><div class="cqChatH"><b>💬 CLUB CHAT</b><button data-openchat="c">Full chat ›</button></div><div class="cqChatB" id="cqChatB">' + cqChatLines() + '</div>' +
    '<div class="chatRow"><input id="cqChatIn" maxlength="140" placeholder="Message your club…" autocomplete="off" enterkeyhint="send"><button id="cqChatSend">SEND</button></div><div class="cqChatErr" id="cqChatErr"></div></div>';
}
function cqChatLines() { const l = CH.msgs.c.filter(m => !CH.muted.includes(m.u)).slice(-40); return l.length ? l.map(chatLine).join('') : '<p class="gNote chEmpty">No club messages yet. Say hi to your crew!</p>'; }
function cqChatScroll(force) { const b = $('cqChatB'); if (!b) return; if (force || b.scrollHeight - b.scrollTop - b.clientHeight < 60) b.scrollTop = b.scrollHeight; CH.seen.c = CH.last.c || 0; CH.unread.c = 0; lsSet('scrapArenaChatSeen', CH.seen); chatBadge(); }
function cqChatRefresh() { const b = $('cqChatB'); if (!b) return; const near = b.scrollHeight - b.scrollTop - b.clientHeight < 60; b.innerHTML = cqChatLines(); cqChatScroll(near); }
function chatRoomIn(m) { // a room message arrived (lobby or match)
  CH.msgs.r.push({ u: m.u, n: m.n, name: m.n, club: m.club, t: m.t, ts: m.ts || Date.now() }); CH.msgs.r = CH.msgs.r.slice(-80);
  if (CH.muted.includes(m.u)) return;
  if (chatOpen() && CH.tab === 'r') { renderChat(); } else if (m.u !== CH.me && m.n !== pname) CH.unread.r++;
  chatBadge(); lobChatPreview();
  if (state === 'play' && !chatOpen()) chatFeed(m);
}
function chatFeed(m) { const box = $('chatFeed'); if (!box) return; const d = document.createElement('div'); const c = CLUB_BY[m.club]; d.innerHTML = '<b style="color:' + (c ? c.c1 : '#ffd166') + '">' + esc(m.n) + '</b> ' + esc(m.t); box.appendChild(d); while (box.children.length > 4) box.firstChild.remove(); setTimeout(() => d.classList.add('out'), 5200); setTimeout(() => d.remove(), 6000); }
function lobChatPreview() { const el = $('lobChat'); if (!el) return; const last = CH.msgs.r.filter(m => !CH.muted.includes(m.u)).slice(-2); el.innerHTML = '<button class="lobChatBtn" data-openchat="r">💬<em id="lobChatN" class="' + (CH.unread.r ? '' : 'zero') + '">' + CH.unread.r + '</em></button><div class="lobChatTxt">' + (last.length ? last.map(m => '<span><b>' + esc(m.n) + ':</b> ' + esc(m.t) + '</span>').join('') : '<span class="dim">Room chat: say hi to the room</span>') + '</div>'; }
document.addEventListener('click', e => {
  const o = e.target.closest('[data-openchat]'); if (o) { openChat(o.dataset.openchat); return; }
  const t = e.target.closest('[data-cht]'); if (t) { CH.tab = t.dataset.cht; CH.err = ''; renderChat(true); chatMarkSeen(); if (CH.tab !== 'r') chatPull(CH.tab); return; }
  const q = e.target.closest('[data-chq]'); if (q) { chatSend(q.dataset.chq); return; }
  if (e.target.closest('#chatSend')) { chatSend($('chatIn').value); return; }
  if (e.target.closest('#cqChatSend')) { chatSend($('cqChatIn').value, 'c'); return; }
  const n = e.target.closest('[data-cu]'); if (n) { const u = n.dataset.cu; if (n.dataset.sure === '1') { CH.muted.push(u); lsSet('scrapArenaMuted', CH.muted); renderChat(); cqChatRefresh(); } else { n.dataset.sure = '1'; const old = n.textContent; n.textContent = 'Tap again to mute ' + old; setTimeout(() => { if (n.isConnected) { n.dataset.sure = ''; n.textContent = old; } }, 2500); } return; }
  if (e.target.closest('[data-chunmute]')) { CH.muted = []; lsSet('scrapArenaMuted', CH.muted); renderChat(); return; }
});
document.addEventListener('keydown', e => { if (e.target && e.key === 'Enter' && (e.target.id === 'chatIn' || e.target.id === 'cqChatIn')) { e.preventDefault(); chatSend(e.target.value, e.target.id === 'cqChatIn' ? 'c' : ''); } });
setInterval(() => { if (document.visibilityState !== 'visible' || chatOpen() || state === 'play') return; chatPull('g'); if (myClubId()) chatPull('c'); }, 30000);
setTimeout(() => { chatPull('g'); if (myClubId()) chatPull('c'); }, 4000);
if (typeof DEV_BUILD !== 'undefined' && DEV_BUILD) window.__chat = { CH, pull: chatPull, send: chatSend, room: t => netSend({ c: 'chat', t, club: myClubId() }) };
/* ================= Hide & Run: Foundry District engine (collision layers, cover, sight) + round rules + seeker bots ================= */
// first-playtest values: all together so they are easy to tune
const HRC = { head: 8, cap: 90, cam: 1.10, clues2: [25, 40, 55, 65, 80], clues1: [15, 30, 45, 60, 65, 80], tightAt: 65, tightR: 300, endT: 4.2, introT: 2.2,
  tune: { accel: 500, maxSpeed: 300, turnRate: 2.7, nitro: .5 }, botSee: 470, botNear: 260, botMem: 8, notice: .35 };
const FDA = FDASSETS; // art, inlined at build time (map: FDM, defined with the arenas)
let FOUNDRY_IDX = -1;
if (FDM) { ARENA_ALL.push(FDM); FOUNDRY_IDX = ARENA_ALL.length - 1; }
const FD_LIFT = FDM ? FDM.deckZ * AR.U * Math.tan(AR.TILT * Math.PI / 180) : 0; // how far north a deck-height car is drawn
const inRect = (x, y, r) => x >= r[0] && x <= r[2] && y >= r[1] && y <= r[3];
const isFd = () => FDM && arena === FDM;
function fdLayout() { return { fixed: [], groups: [], barrels: [], oil: [], puddles: [] }; }
// ---- broad-phase grid for the boxes ----
const FDG = { cell: 200, grid: null };
if (FDM) {
  FDM.occAll = FDM.boxes.filter(b => b[5] && (b[4] & 1));                 // original sight blockers (delivery stop picking uses these)
  const low = new Set(FDM.items.filter(it => it.kind === 'scrappile' || it.kind === 'tyres' || it.kind === 'digger').map(it => it.r.join()));
  FDM.occ = FDM.occAll.filter(b => !low.has(b.slice(0, 4).join()));        // you can see over scrap piles, tyre stacks and the digger
  const nx = Math.ceil(FDM.pw / FDG.cell) + 1, ny = Math.ceil(FDM.ph / FDG.cell) + 1; FDG.nx = nx; FDG.grid = Array.from({ length: nx * ny }, () => []);
  for (const b of FDM.boxes) for (let gy = Math.max(0, Math.floor((b[1] - 30) / FDG.cell)); gy <= Math.min(ny - 1, Math.floor((b[3] + 30) / FDG.cell)); gy++) for (let gx = Math.max(0, Math.floor((b[0] - 30) / FDG.cell)); gx <= Math.min(nx - 1, Math.floor((b[2] + 30) / FDG.cell)); gx++) FDG.grid[gy * nx + gx].push(b);
}
const fdNear = (x, y) => FDG.grid[clamp(Math.floor(y / FDG.cell), 0, 1e4) * FDG.nx + clamp(Math.floor(x / FDG.cell), 0, FDG.nx - 1)] || [];
// ---- ramps + decks: which surface a car is on (g ground, r ramp, u upper deck) ----
function rampT(rp, x, y, raw) {
  const [x0, y0, x1, y1] = rp.r; let t = rp.up === 'e' ? (x - x0) / (x1 - x0) : rp.up === 'w' ? (x1 - x) / (x1 - x0) : rp.up === 'n' ? (y1 - y) / (y1 - y0) : (y - y0) / (y1 - y0);
  return raw ? t : clamp(t, 0, 1);
}
const fdRampAt = (x, y) => FDM.ramps.find(rp => inRect(x, y, rp.r));
const fdOnDeck = (x, y) => FDM.decks.some(d => d.rects.some(r => inRect(x, y, r)));
const fdH = c => !isFd() || !c.lay || c.lay === 'g' ? 0 : c.lay === 'u' ? 1 : (c.ramp ? rampT(c.ramp, c.x, c.y) : .5);
function fdLayer(c) {
  if (!c.lay) c.lay = 'g';
  const rp = fdRampAt(c.x, c.y);
  if (c.lay === 'g') { if (rp && rampT(rp, c.x, c.y) < .4) { c.lay = 'r'; c.ramp = rp; } }
  else if (c.lay === 'r') {
    if (!c.ramp) c.ramp = rp;
    if (!c.ramp || !inRect(c.x, c.y, c.ramp.r)) { const t = c.ramp ? rampT(c.ramp, c.x, c.y, true) : 0; c.lay = t >= .5 ? 'u' : 'g'; c.ramp = null; if (c.lay === 'u' && !fdOnDeck(c.x, c.y)) c.lay = 'g'; }
  } else if (c.lay === 'u') { if (rp) { c.lay = 'r'; c.ramp = rp; } else if (!fdOnDeck(c.x, c.y)) c.lay = 'g'; }
}
// ---- car vs boxes: three circles along the car ----
function fdCollide(c, quiet) {
  if (!isFd()) return;
  fdLayer(c);
  const mask = c.lay === 'g' ? 1 : 2, fx = Math.cos(c.a), fy = Math.sin(c.a), r = (c.cW || WD) / 2, hl = (c.cL || L) / 2;
  for (const off of [hl - r, 0, r - hl]) {
    let px = c.x + fx * off, py = c.y + fy * off;
    for (const b of fdNear(px, py)) {
      if (!(b[4] & mask)) continue;
      const qx = clamp(px, b[0], b[2]), qy = clamp(py, b[1], b[3]), dx = px - qx, dy = py - qy, d = Math.hypot(dx, dy);
      if (d >= r) continue;
      let nx, ny, pen;
      if (d < 1e-6) { const l = px - b[0], rr = b[2] - px, t = py - b[1], bb = b[3] - py, mn = Math.min(l, rr, t, bb); [nx, ny] = mn === l ? [-1, 0] : mn === rr ? [1, 0] : mn === t ? [0, -1] : [0, 1]; pen = mn + r; }
      else { nx = dx / d; ny = dy / d; pen = r - d; }
      c.x += nx * pen; c.y += ny * pen; px += nx * pen; py += ny * pen;
      const vn = c.vx * nx + c.vy * ny;
      if (vn < 0) {
        c.vx -= 1.3 * vn * nx; c.vy -= 1.3 * vn * ny;
        if (!quiet) { c.spin = clamp(c.spin - off * vn * .0012 * (fx * ny - fy * nx), -6, 6); if (-vn > 150 && !hiddenFrom(c)) { spark(qx, qy, 5, 150, '#ddd'); thud(clamp(-vn / 900, .05, .3), 95); if (c === player) shake = Math.min(10, shake - vn * .01); } }
      }
    }
  }
}
// ---- cover + line of sight ----
function fdCover(c) { if (!isFd() || (c.lay && c.lay !== 'g')) return null; for (const cv of FDM.covers) if (inRect(c.x, c.y, cv.r)) return cv; return null; }
function segBox(x0, y0, x1, y1, b) { // does the segment cross the box (slab test)
  let t0 = 0, t1 = 1; const dx = x1 - x0, dy = y1 - y0;
  for (const [p, d, lo, hi] of [[x0, dx, b[0], b[2]], [y0, dy, b[1], b[3]]]) {
    if (Math.abs(d) < 1e-9) { if (p < lo || p > hi) return false; continue; }
    let a = (lo - p) / d, c = (hi - p) / d; if (a > c) [a, c] = [c, a]; t0 = Math.max(t0, a); t1 = Math.min(t1, c); if (t0 > t1) return false;
  }
  return true;
}
const fdLos = (x0, y0, x1, y1) => !FDM.occ.some(b => segBox(x0, y0, x1, y1, b));
function fdSees(v, t) {
  if (!v || !t || v === t) return true;
  const ct = fdCover(t), cv = fdCover(v);
  if (ct && ct !== cv) return false;                        // under a roof or a deck: hidden from anyone outside it
  const ht = fdH(t), hv = fdH(v);
  if ((cv && cv.deck && ht > .5) || (ct && ct.deck && hv > .5)) return false;
  if (hv > .5 || ht > .5) return true;                      // up on the bridge or the parking deck: over the low stuff
  // same answer both ways: any clear line between the nose, middle or tail of one car and the other
  const P = c => [[c.x, c.y], [c.x + Math.cos(c.a) * 20, c.y + Math.sin(c.a) * 20], [c.x - Math.cos(c.a) * 20, c.y - Math.sin(c.a) * 20]];
  const A = P(v), B = P(t);
  for (const a of A) for (const b of B) if (fdLos(a[0], a[1], b[0], b[1])) return true;
  return false;
}
// what a seeker driver notices: same sight rules as a person, inside a screen's reach in any direction
function hrPerceive(c, h) {
  if (!c || !h || c.dead || h.dead) return false;
  const d = Math.hypot(h.x - c.x, h.y - c.y);
  return d < HRC.botSee && fdSees(c, h);
}
// ---- art ----
const FDI = { ready: false, bg: [], ov: {}, mini: null };
// Foundry pictures come as AVIF (about half the download) with a WebP twin for phones that can't show AVIF
const AVIF_OK = new Promise(r => { const i = new Image(); i.onload = () => r(i.naturalWidth > 0); i.onerror = () => r(false); i.src = 'data:image/avif;base64,AAAAIGZ0eXBhdmlmAAAAAGF2aWZtaWYxbWlhZk1BMUIAAADrbWV0YQAAAAAAAAAhaGRscgAAAAAAAAAAcGljdAAAAAAAAAAAAAAAAAAAAAAOcGl0bQAAAAAAAQAAAB5pbG9jAAAAAEQAAAEAAQAAAAEAAAETAAAAJQAAAChpaW5mAAAAAAABAAAAGmluZmUCAAAAAAEAAGF2MDFDb2xvcgAAAABqaXBycAAAAEtpcGNvAAAAFGlzcGUAAAAAAAAAAgAAAAIAAAAQcGl4aQAAAAADCAgIAAAADGF2MUOBAAwAAAAAE2NvbHJuY2x4AAEADQAGgAAAABdpcG1hAAAAAAAAAAEAAQQBAoMEAAAALW1kYXQSAAoIGAA2iAhoNCAyFxlHh4Yhh5555oAAAJBAyRjbu51tkhGY'; });
function fdImg(src) {
  if (typeof src === 'string') return loadImg(src);
  return AVIF_OK.then(ok => ok && src.a ? loadImg(src.a).then(im => im.naturalWidth ? im : loadImg(src.w)) : loadImg(src.w));
}
function fdLoadArt() {
  if (FDI.ready || FDI.loading || !FDA) return FDI.loading || Promise.resolve();
  const bs = FDM.bpu * (FDA.s || 1), k = 1 / bs, kt = 1 / (bs * TK), X = px => FDM.bx0 + px * k, Y = py => FDM.by0 + py * kt;   // FDA.s: art drawn denser than the map grid
  const loadImg = fdImg;
  FDI.loading = Promise.all([
    ...FDA.bg.map(([src, x, y, w, h]) => loadImg(src).then(im => FDI.bg.push({ im, x: X(x), y: Y(y), w: w * k, h: h * kt }))),
    ...Object.entries(FDA.ov).map(([id, [src, x, y, w, h, base]]) => loadImg(src).then(im => { FDI.ov[id] = { im, x: X(x), y: Y(y), w: w * k, h: h * kt, base }; })),
    loadImg(FDA.mini).then(im => { FDI.mini = im; })
  ]).then(() => { FDI.ready = true; });
  return FDI.loading;
}
function fdDrawBg() { for (const t of FDI.bg) ctx.drawImage(t.im, t.x, t.y, t.w + .6, t.h + .6); }
function fdDrawOv(id, a) { const o = FDI.ov[id]; if (!o) return; ctx.globalAlpha = a; ctx.drawImage(o.im, o.x, o.y, o.w, o.h); ctx.globalAlpha = 1; }
const viewCar = () => player;
function fdRenderWorld(sorted) {
  const me = viewCar(), myCv = me && !me.dead ? fdCover(me) : null, list = [];
  for (const c of sorted) if (!c.lay || c.lay === 'g') list.push([c.y + 8, 0, c]);
  for (const id in FDI.ov) list.push([FDI.ov[id].base, 1, id]);
  list.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  let ghost = false;
  for (const [by, t, o] of list) {
    if (t === 0) { drawCarShadow(o); drawCar(o); continue; }
    fdDrawOv(o, myCv && myCv.ov === o ? .24 : 1);
    if (me && !ghost && !myCv && by > me.y + 8 && (!me.lay || me.lay === 'g')) { const s = FDI.ov[o]; if (me.x > s.x && me.x < s.x + s.w && me.y > s.y && me.y < s.y + s.h) ghost = true; }
  }
  const up = sorted.filter(c => c.lay && c.lay !== 'g').sort((a, b) => a.y - b.y);
  for (const c of up) { ctx.save(); ctx.translate(0, -FD_LIFT * fdH(c)); drawCarShadow(c); drawCar(c); ctx.restore(); }
  if (ghost && me) { drawCar.ghost = true; try { drawCar(me); } finally { drawCar.ghost = false; } }
  hrDrawClue(); hrDrawAware(); drDrawTraffic(); drDrawSigns();
}
// local fade in/out of other cars as they leave and enter your sight
function fdVisTick(dt) {
  if (!hideOn()) return;
  const me = viewCar(), k = Math.min(1, dt * 9);
  for (const c of cars) {
    if (c === me) { c.vis = 1; continue; }
    const mate = me && c.hr && me.hr === 'seeker' && c.hr === 'seeker', iHide = me && me.hr === 'hider';
    const want = HR.phase === 'end' || HR.phase === 'final' || mate || iHide || fdSees(me, c) ? 1 : 0;
    c.vis = c.vis == null ? want : c.vis + (want - c.vis) * k;
  }
}

/* ================= navigation graph (bots) ================= */
const FDNAV = { adj: null };
if (FDM) { FDNAV.adj = FDM.nodes.map(() => []); for (const [a, b] of FDM.edges) { const A2 = FDM.nodes[a], B2 = FDM.nodes[b], d = Math.hypot(A2[0] - B2[0], A2[1] - B2[1]); FDNAV.adj[a].push([b, d]); FDNAV.adj[b].push([a, d]); } }
// can a car drive in a straight line between two ground points (solid boxes, not sight blockers: you can see over a scrap pile but not drive through it)
const fdDriveLos = (x0, y0, x1, y1) => !FDM.boxes.some(b => (b[4] & 1) && segBox(x0, y0, x1, y1, [b[0] - 16, b[1] - 16, b[2] + 16, b[3] + 16]));
// extra ground nodes inside the lots, so seekers can drive into yards and alleys (bots only: Delivery keeps the base graph)
if (FDM) {
  FDNAV.nBase = FDM.nodes.length;
  const solid = FDM.boxes.filter(b => b[4] & 1), clearAt = (x, y, m) => !solid.some(b => x > b[0] - m && x < b[2] + m && y > b[1] - m && y < b[3] + m);
  const onDeckRamp = (x, y) => FDM.ramps.some(r => inRect(x, y, r.r)) || FDM.decks.some(d => d.rects.some(r => inRect(x, y, [r[0] - 20, r[1] - 20, r[2] + 20, r[3] + 20])));
  for (let x = 50; x < FDM.pw; x += 50) for (let y = 50; y < FDM.ph; y += 50) {
    if (FDM.nodes.some(n => Math.abs(n[0] - x) < 45 && Math.abs(n[1] - y) < 45)) continue;
    if (!clearAt(x, y, 26) || onDeckRamp(x, y) || FDM.roads.some(r => inRect(x, y, r))) continue;   // roads already have nodes
    FDM.nodes.push([x, y, 'g', 0, 1]);
  }
  FDNAV.hr = FDNAV.adj.map(a => a.slice()); while (FDNAV.hr.length < FDM.nodes.length) FDNAV.hr.push([]);
  const N = FDM.nodes, rampOn = (a, b) => { for (let t = .25; t < 1; t += .25) if (FDM.ramps.some(r => inRect(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, r.r))) return true; return false; };
  for (let i = FDNAV.nBase; i < N.length; i++) for (let j = 0; j < N.length; j++) {
    if (j === i || N[j][2] !== 'g' || (j >= FDNAV.nBase && j < i)) continue;
    const d = Math.hypot(N[i][0] - N[j][0], N[i][1] - N[j][1]); if (d > 112) continue;
    if (!fdDriveLos(N[i][0], N[i][1], N[j][0], N[j][1]) || rampOn(N[i], N[j])) continue;
    FDNAV.hr[i].push([j, d]); FDNAV.hr[j].push([i, d]);
  }
}
const layOf = c => c.lay === 'u' ? 'u' : c.lay === 'r' ? 'r' : 'g';
const fdLosAll = (x0, y0, x1, y1) => !FDM.occAll.some(b => segBox(x0, y0, x1, y1, b));
function fdNearest(x, y, lay) { // base graph only (Delivery depends on this staying as it was)
  let best = -1, bd = 1e9;
  for (let i = 0; i < FDNAV.nBase; i++) { const n = FDM.nodes[i]; if (n[2] !== lay && !(lay === 'r')) continue; const d = Math.hypot(n[0] - x, n[1] - y) + (lay === 'g' && !fdLosAll(x, y, n[0], n[1]) ? 400 : 0); if (d < bd) { bd = d; best = i; } }
  return best;
}
function hrNearest(x, y, lay) { // seeker bots: every node, judged by whether a car can actually drive there in a line
  const cand = [];
  FDM.nodes.forEach((n, i) => { if (n[2] !== lay && !(lay === 'r')) return; cand.push([Math.hypot(n[0] - x, n[1] - y), i]); });
  cand.sort((a, b) => a[0] - b[0]);
  let best = -1, bd = 1e9;
  for (let k = 0; k < cand.length && k < 14; k++) { const [d0, i] = cand[k], n = FDM.nodes[i]; const d = d0 + (n[2] === 'g' && !fdDriveLos(x, y, n[0], n[1]) ? 400 : 0); if (d < bd) { bd = d; best = i; } }
  return best;
}
function hrPath(a, b) { const keep = FDNAV.adj; FDNAV.adj = FDNAV.hr; try { return fdPath(a, b); } finally { FDNAV.adj = keep; } }
function fdPath(a, b) { // A* over the node graph
  if (a < 0 || b < 0) return null; if (a === b) return [a];
  const N2 = FDM.nodes, h = i => Math.hypot(N2[i][0] - N2[b][0], N2[i][1] - N2[b][1]);
  const g = new Map([[a, 0]]), from = new Map(), open = [[h(a), a]], done = new Set();
  while (open.length) {
    let bi = 0; for (let i = 1; i < open.length; i++) if (open[i][0] < open[bi][0]) bi = i;
    const [, cur] = open.splice(bi, 1)[0]; if (cur === b) break; if (done.has(cur)) continue; done.add(cur);
    for (const [nb, d] of FDNAV.adj[cur]) { const ng = g.get(cur) + d; if (ng < (g.get(nb) ?? 1e12)) { g.set(nb, ng); from.set(nb, cur); open.push([ng + h(nb), nb]); } }
  }
  if (!from.has(b)) return null;
  const p = [b]; while (p[0] !== a) p.unshift(from.get(p[0])); return p;
}
const fdPt = i => FDM.nodes[i];
function fdClear(c, x, y, skip) { // can this car drive straight there (same surface, nothing solid in between); skip: ignore the last bit (a car parked tight against a crate is still reachable)
  const lay = layOf(c); if (lay === 'r') return false;
  const mask = lay === 'g' ? 1 : 2, dx = x - c.x, dy = y - c.y, len = Math.hypot(dx, dy), n = Math.max(2, len / 18), end = skip ? Math.max(0, 1 - skip / Math.max(1, len)) : 1;
  for (let i = 1; i <= n; i++) { if (i / n > end) break; const px = c.x + dx * i / n, py = c.y + dy * i / n;
    if (lay === 'g' && fdRampAt(px, py)) return false;
    if (lay === 'u' && !fdOnDeck(px, py)) return false;
    for (const b of fdNear(px, py)) if ((b[4] & mask) && px > b[0] - 16 && px < b[2] + 16 && py > b[1] - 16 && py < b[3] + 16) return false; }
  return true;
}

/* ================= rules ================= */
const HR = { on: false, solo: true, phase: 'idle', t: 0, clock: 0, round: 0, order: [], hider: '', res: {}, tags: {}, clue: null, sched: [], si: 0, by: '', bots: 2, car: 'cruiser', best: 0 };
HR.bots = lsGet('scrapArenaHideBots', 2); HR.car = lsGet('scrapArenaHideCar', 'cruiser'); HR.best = lsGet('scrapArenaHideBest', 0);
const hideOn = () => gameMode === 'hide' || (mpOn() && VS.kind === 'hide');
const hrHost = () => (gameMode === 'hide' && !NET.role) || (isHost() && VS.kind === 'hide');
const hrName = pid => { const c = cars.find(o => o.pid === pid); return c ? (c.pname || 'Driver') : 'Driver'; };
const hrDistrict = (x, y) => (FDM.districts.find(d => inRect(x, y, d.r)) || FDM.districts[4]).name;
function hrTuneCar(c) { Object.assign(c, { accel: HRC.tune.accel, maxSpeed: HRC.tune.maxSpeed, turnRate: HRC.tune.turnRate, nitroEff: 1, nitro: HRC.tune.nitro, mod: '', perk: '', boostK: 1, driftK: 1, armor: 0 }); }
function hrPlace() { // every round starts from the same staging lot
  const st = FDM.stage, hider = cars.find(c => c.pid === HR.hider); let si = 0;
  for (const c of cars) {
    const p = c === hider ? st.hider : st.seekers[si++ % st.seekers.length];
    Object.assign(c, { x: p[0], y: p[1], a: p[2], vx: 0, vy: 0, spin: 0, lay: 'g', ramp: null, dead: false, lost: 0, inv: 0, hr: c === hider ? 'hider' : 'seeker', brain: null, hb: null, vis: 1 });
    for (const pt of PARTS) c.parts[pt] = true; c._key = ''; hrTuneCar(c);
  }
}
function hrStartRound() {
  HR.round++; HR.hider = HR.order[HR.round - 1]; HR.phase = 'intro'; HR.t = HRC.introT; HR.clock = 0; HR.clue = null; HR.si = 0; HR.by = '';
  const seekers = cars.length - 1; HR.sched = seekers >= 2 ? HRC.clues2.slice() : HRC.clues1.slice();
  hrPlace(); hrView(); clearSkids(); snapCamera();
  const hn = hrName(HR.hider), mine = HR.hider === PID;
  banner(mine ? 'YOU HIDE' : esc(hn) + ' HIDES', mine ? 'Stay untouched until the timer runs out.' : 'Touch the hider’s car to end the round.', 2200); beep(440, .1);
  hrNev();
}
function hrView() { // hider sees a little more of the world around the car
  const me = player; VIEW_K = me && me.hr === 'hider' ? 1 / HRC.cam : 1; resize();
  document.body.classList.toggle('hrHider', !!(me && me.hr === 'hider'));
}
function hrTick(dt) {
  if (!hrHost()) return;
  HR.t -= dt;
  if (HR.phase === 'intro' && HR.t <= 0) { HR.phase = 'head'; HR.t = HRC.head; hrNev(); }
  else if (HR.phase === 'head' && HR.t <= 0) { HR.phase = 'hunt'; HR.clock = 0; beep(660, .2); hrNev(); if (player && player.hr === 'seeker') banner('GO!', 'Find the hider. One touch ends it.', 1200); }
  else if (HR.phase === 'hunt') {
    HR.clock += dt;
    while (HR.si < HR.sched.length && HR.clock >= HR.sched[HR.si]) { hrClue(HR.sched[HR.si]); HR.si++; }
    if (HR.clock >= HRC.cap) hrEnd('');
  } else if (HR.phase === 'end' && HR.t <= 0) { if (HR.round < HR.order.length) hrStartRound(); else hrFinal(); }
}
function hrClue(at) {
  const h = cars.find(c => c.pid === HR.hider); if (!h) return;
  const name = hrDistrict(h.x, h.y);
  if (at < HRC.tightAt) { const d = FDM.districts.find(q => q.name === name); HR.clue = { k: 'd', r: d.r.slice(), name, at: HR.clock, n: HR.si + 1 }; }
  else { const a = Math.random() * 6.283, o = Math.random() * HRC.tightR * .45; HR.clue = { k: 'c', x: Math.round(h.x + Math.cos(a) * o), y: Math.round(h.y + Math.sin(a) * o), r: HRC.tightR, name, at: HR.clock, n: HR.si + 1 }; }
  if (player && player.hr === 'seeker') { banner('CLUE', 'Last seen near ' + name + (HR.clue.k === 'c' ? ' (tight)' : ''), 1500); beep(880, .08); }
  else if (player && player.hr === 'hider') addText(player.x, player.y - 46, 'Seekers got a clue: ' + name, '#ffd166');
  hrNev();
}
function hrTagCheck() { // before collisions push the cars apart: any overlap on a shared surface is a tag
  if (HR.phase !== 'hunt') return;
  const h = cars.find(c => c.pid === HR.hider); if (!h || h.dead) return;
  const hh = fdH(h);
  const hits = cars.filter(s => s !== h && !s.dead && Math.abs(fdH(s) - hh) <= .3 && Math.abs(s.x - h.x) < 70 && Math.abs(s.y - h.y) < 70 && sat(h, s));
  if (hits.length) { hits.sort((a, b) => a.id - b.id); hrEnd(hits[0].pid); }
}
function hrEnd(byPid) {
  if (HR.phase !== 'hunt') return;
  const t = Math.min(HRC.cap, HR.clock); HR.phase = 'end'; HR.t = HRC.endT; HR.by = byPid;
  HR.res[HR.hider] = { t, caught: !!byPid, by: byPid };
  if (byPid) HR.tags[byPid] = (HR.tags[byPid] || 0) + 1;
  const h = cars.find(c => c.pid === HR.hider);
  if (byPid) { const s = cars.find(c => c.pid === byPid); if (h) { ring(h.x, h.y, 70, '#ffd166', .5, 6); flashA = .25; } SFX.combo && SFX.combo(6); }
  else SFX.win && SFX.win();
  hrResultBanner(); hrNev();
}
function hrResultBanner() {
  const r = HR.res[HR.hider]; if (!r) return;
  const hn = esc(hrName(HR.hider)), t = r.t.toFixed(1) + ' s';
  if (r.caught) banner('CAUGHT', hn + ' survived ' + t + '. Tagged by ' + esc(hrName(r.by)) + '.', 3600);
  else banner('ESCAPED', hn + ' survived the full ' + HRC.cap + ' seconds.', 3600);
}
function hrStandings() { // rank once per player by survival time; equal times share a rank
  const rows = HR.order.map(pid => ({ pid, name: hrName(pid), t: HR.res[pid] ? HR.res[pid].t : 0, r: HR.res[pid], tags: HR.tags[pid] || 0 }));
  rows.sort((a, b) => b.t - a.t);
  rows.forEach((x, i) => { x.rank = i && Math.abs(rows[i - 1].t - x.t) < 1e-9 ? rows[i - 1].rank : i + 1; });
  return rows;
}
function hrFinal() {
  HR.phase = 'final'; hrNev();
  if (HR.solo) { const r = HR.res[PID]; if (r && r.t > HR.best) { HR.best = r.t; lsSet('scrapArenaHideBest', +r.t.toFixed(2)); } }
  if (mpOn()) { NET.overArmed = true; gameOverT = .4; } else setTimeout(() => hrOver(), 600);
}
function hrResultsHtml(rows) {
  const me = rows.find(x => x.pid === PID);
  return '<div class="hrRes"><div class="hrRow hd"><span>#</span><span>Driver</span><span>Survived</span><span>Result</span><span>Tags</span></div>' + rows.map(x => '<div class="hrRow' + (x.pid === PID ? ' me' : '') + '"><span>' + x.rank + '</span><span class="n">' + esc(x.name) + '</span><span class="t">' + x.t.toFixed(1) + ' s</span><span>' + (x.r ? (x.r.caught ? 'tagged by ' + esc(hrName(x.r.by)) : 'escaped') : '-') + '</span><span>' + x.tags + '</span></div>').join('') + '</div>' +
    (HR.solo && me ? '<p class="hrBest">Your best: <b>' + HR.best.toFixed(1) + ' s</b></p>' : '');
}
function hrOver(quit) {
  state = 'over'; paused = false; $('pauseMenu').classList.add('hidden'); document.body.classList.remove('hr', 'hrHider'); document.body.classList.add('modeDone'); VIEW_K = 1; resize();
  const rows = hrStandings(), me = rows.find(x => x.pid === PID), win = me && me.rank === 1 && rows.length > 1;
  const h1 = $('overlay').querySelector('#card h1');
  h1.innerHTML = quit ? 'ROUND <span>ABANDONED</span>' : HR.solo ? (me && me.r && !me.r.caught ? 'YOU <span>ESCAPED</span>' : 'YOU WERE <span>CAUGHT</span>') : win ? 'YOU <span>WIN</span>' : 'HIDE &amp; <span>RUN</span>';
  $('final').innerHTML = quit ? '' : hrResultsHtml(rows) + hrCCLine();
  $('card').classList.add('over', 'noBoard'); $('card').classList.remove('teamRes', 'spBomb'); $('banner').classList.remove('show'); netResUi(false);
  showAgain('hide', '👀 Hide & Run · ' + HR.bots + ' seeker' + (HR.bots > 1 ? 's' : '') + ' · same car');
  $('overlay').classList.remove('hidden'); $('hrHud').classList.add('hidden'); renderHub();
}
// ---- solo: you hide, bots seek ----
function openHide() { $('hideSheet').classList.remove('hidden'); renderHideSheet(); fdLoadArt(); }
function renderHideSheet() {
  const lim = Math.max(maxWave, 1), cars0 = CARS.filter(d => d.unlock <= lim);
  if (!cars0.some(d => d.id === HR.car)) HR.car = cars0[0].id;
  $('hsCars').innerHTML = CARS.map(d => { const lk = d.unlock > lim; return '<button class="bsCar' + (d.id === HR.car ? ' on' : '') + (lk ? ' lk' : '') + '" data-hcar="' + d.id + '"' + (lk ? ' disabled' : '') + '><img src="' + tileUrl(d.id) + '" alt=""><b>' + d.name + '</b><small>' + (lk ? '🔒 wave ' + d.unlock : d.tag || '') + '</small></button>'; }).join('');
  document.querySelectorAll('#hsBots button').forEach(b => b.classList.toggle('on', +b.dataset.n === HR.bots));
  $('hsBest').textContent = HR.best ? 'Best: ' + HR.best.toFixed(1) + ' s' : '';
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-hcar]'); if (b && !b.disabled) { HR.car = b.dataset.hcar; lsSet('scrapArenaHideCar', HR.car); renderHideSheet(); }
  const n = e.target.closest('#hsBots [data-n]'); if (n) { HR.bots = +n.dataset.n; lsSet('scrapArenaHideBots', HR.bots); renderHideSheet(); }
});
const HR_BOTN = ['Rusty', 'Dash', 'Gauge', 'Piston', 'Torque', 'Sparky'];
async function startHideSP() {
  HRX.cc = 0; HRX.round = 0; podClear(); if (NET.role) netLeave(true);
  if (devRun) { devRun = false; document.body.classList.remove('dev'); }
  $('hideSheet').classList.add('hidden');
  await fdLoadArt();
  gameMode = 'hide'; LOCAL_TEAM = false; daily = null; $('card').classList.remove('over');
  pname = cleanName($('pname').value) || 'Player'; saveName(pname);
  const a = audio(); if (a && a.resume) a.resume(); startEngine();
  if (isTouch && fsOK && !fsEl()) setFullscreen(true);
  cars = []; debris = []; parts = []; texts = []; rings = []; pickups = []; booms = []; emotes = []; SPIKES = []; GOO = []; SMOKES = [];
  wave = 1; waveMode = 'hide'; introT = 0; score = 0; shake = 0; gameOverT = 0; paused = false; hitStop = 0; slowT = 0; flashA = 0; hurtA = 0; combo.n = 0; combo.t = 0; kills = 0;
  setArena(FOUNDRY_IDX);
  player = makeCar(0, 0, 0, PLAYER_COL, true, 1); player.pid = PID; player.pname = pname; applyCar(player, CAR_BY_ID[HR.car] || CAR_BY_ID.cruiser); player.club = myClubId();
  cars.push(player);
  for (let i = 0; i < HR.bots; i++) { const d = CARS[(i * 3 + 1) % 3], b = makeCar(0, 0, 0, d.col || PLAYER_COL, true, 1); applyCar(b, d); Object.assign(b, { bot: true, pid: 'bot' + i, pname: HR_BOTN[i], diff: 1 }); cars.push(b); }
  Object.assign(HR, { solo: true, round: 0, order: [PID], res: {}, tags: {}, phase: 'idle' });
  state = 'play'; $('overlay').classList.add('hidden'); document.body.classList.add('hr'); $('hrHud').classList.remove('hidden');
  hrStartRound(); updateHud();
}
function hrLeave() { document.body.classList.remove('hr', 'hrHider', 'modeDone'); VIEW_K = 1; resize(); $('hrHud').classList.add('hidden'); $('hrCover').classList.add('hidden'); HR.phase = 'idle'; }

/* ================= HUD: timer, role, clue, minimap, seeker blackout ================= */
let hrMiniT = 0;
function hrHud(dt) {
  if (!hideOn() || state !== 'play') { if (!$('hrHud').classList.contains('hidden')) { $('hrHud').classList.add('hidden'); $('hrCover').classList.add('hidden'); } return; }
  $('hrHud').classList.remove('hidden');
  const me = player, role = me ? me.hr : '', ph = HR.phase;
  const cover = role === 'seeker' && (ph === 'head' || ph === 'intro');
  $('hrCover').classList.toggle('hidden', !cover);
  if (cover) $('hrCoverN').textContent = Math.max(0, Math.ceil(HR.t + (ph === 'intro' ? HRC.head : 0)));
  if (me) $('hrNos').firstChild.style.width = Math.round((me.nitro || 0) * 100) + '%';
  $('hrRole').textContent = role === 'hider' ? 'HIDER' : 'SEEKER'; $('hrRole').className = role === 'hider' ? 'hider' : 'seeker';
  $('hrClock').textContent = ph === 'head' ? 'HEAD START ' + Math.ceil(HR.t) : ph === 'intro' ? 'GET READY' : (Math.min(HRC.cap, HR.clock)).toFixed(1) + ' s';
  const cl = HR.clue;
  $('hrClue').innerHTML = ph === 'hunt' && cl ? '🔎 Last seen near <b>' + esc(cl.name) + '</b> · ' + Math.max(0, Math.round(HR.clock - cl.at)) + ' s ago' + (cl.k === 'c' ? ' · tight' : '') :
    ph === 'hunt' && role === 'seeker' ? 'First clue at ' + (HR.sched[0] || 0) + ' s' : ph === 'head' && role === 'hider' ? 'Seekers release in ' + Math.ceil(HR.t) : '';
  $('hrSub').textContent = HR.order.length > 1 ? 'Round ' + HR.round + '/' + HR.order.length + ' · ' + hrName(HR.hider) + ' hides' : (HR.best ? 'Best ' + HR.best.toFixed(1) + ' s' : '');
  hrMiniT -= dt; if (hrMiniT <= 0) { hrMiniT = .1; hrMini(); }
  hrThrill(dt);
}
/* hider thrills: a heartbeat that quickens as seekers close in (distance only, never direction), a SEEN / HIDDEN eye,
   and CLOSE CALL! when a seeker passes right by without spotting you. Seekers get nothing extra, so the hunt stays fair. */
const HRX = { cc: 0, round: 0, beat: 0, near: {}, ccCd: 0, seen: false };
function hrThrill(dt) {
  const me = player, dz = $('hrDanger'), seen = $('hrSeen');
  if (HRX.ph === 'hunt' && HR.phase === 'end' && HR.by && me && me.hr === 'hider') hap('wreck'); HRX.ph = HR.phase;
  const on = me && !me.dead && me.hr === 'hider' && HR.phase === 'hunt' && state === 'play';
  if (HR.round < HRX.round) HRX.cc = 0; HRX.round = HR.round;
  if (!on) { dz.style.opacity = 0; seen.style.display = 'none'; HRX.near = {}; return; }
  const sk = cars.filter(c => c.hr === 'seeker' && !c.dead);
  let d = 1e9, spotted = false;
  for (const c of sk) { const dd = Math.hypot(c.x - me.x, c.y - me.y); d = Math.min(d, dd); if (hrPerceive(c, me)) spotted = true;
    const n = HRX.near[c.id] || (HRX.near[c.id] = { close: false });
    if (dd < 160 && !fdSees(c, me)) n.close = true;                                  // brushed past while you were out of sight
    else if (n.close && dd > 280) { n.close = false; if (HRX.ccCd <= 0) { HRX.cc++; HRX.ccCd = 3; addText(me.x, me.y - 46, 'CLOSE CALL!', '#ffd166'); SFX.combo && SFX.combo(4); hap('cc'); } }
    else if (dd < 140) n.close = false;                                               // they could see you: not a close call
  }
  if (HRX.ccCd > 0) HRX.ccCd -= dt;
  const danger = clamp((440 - d) / 320, 0, 1), bpm = 64 + 96 * danger;
  HRX.beat += dt * bpm / 60; let pulse = 0;
  if (HRX.beat >= 1) { HRX.beat -= 1; if (danger > .2) { beep(52 + 30 * danger, .09, .1 + .12 * danger); if (danger > .4) hap('beat'); } }
  pulse = Math.max(0, 1 - HRX.beat * 4);                                              // quick swell right on the beat
  dz.style.opacity = danger > .02 ? (danger * (.35 + .3 * pulse)).toFixed(3) : 0;
  seen.style.display = ''; seen.textContent = spotted ? '👁 SEEN' : '🙈 HIDDEN'; seen.className = spotted ? 'seen' : 'hid';
  if (spotted && !HRX.seen) { beep(330, .07, .08); hap('alert'); } HRX.seen = spotted;
}
function hrCCLine() { return HRX.cc ? '<p class="hrCC">😅 Close calls: <b>' + HRX.cc + '</b> · seekers drove right past you</p>' : ''; }
function hrMini() {
  const cv = $('hrMini'), g = cv.getContext('2d'); if (!FDI.mini) return;
  const w = cv.width, h = cv.height, X = x => (x - FDM.bx0) / (FDM.bx1 - FDM.bx0) * w, Y = y => (y - FDM.by0) / (FDM.by1 - FDM.by0) * h;
  g.clearRect(0, 0, w, h); g.drawImage(FDI.mini, 0, 0, w, h);
  const cl = HR.clue;
  if (cl && HR.phase === 'hunt') { g.strokeStyle = '#ffd166'; g.fillStyle = 'rgba(255,209,102,.22)'; g.lineWidth = 2; g.setLineDash([5, 4]);
    if (cl.k === 'd') { g.fillRect(X(cl.r[0]), Y(cl.r[1]), X(cl.r[2]) - X(cl.r[0]), Y(cl.r[3]) - Y(cl.r[1])); g.strokeRect(X(cl.r[0]), Y(cl.r[1]), X(cl.r[2]) - X(cl.r[0]), Y(cl.r[3]) - Y(cl.r[1])); }
    else { g.beginPath(); g.ellipse(X(cl.x), Y(cl.y), cl.r / (FDM.bx1 - FDM.bx0) * w, cl.r / (FDM.by1 - FDM.by0) * h, 0, 0, 6.283); g.fill(); g.stroke(); }
    g.setLineDash([]); }
  for (const c of cars) {
    const mine = c === player, mate = player && c.hr === 'seeker' && player.hr === 'seeker';
    if (!mine && !(mate) && !(HR.phase === 'end' || HR.phase === 'final')) continue;
    g.fillStyle = mine ? '#fff' : c.hr === 'hider' ? '#ff5d8f' : '#4da3ff'; g.strokeStyle = '#000'; g.lineWidth = 1.5;
    g.beginPath(); g.arc(X(c.x), Y(c.y), mine ? 4.5 : 3.5, 0, 6.283); g.fill(); g.stroke();
  }
}
function hrDrawAware() { // bot seekers show what they know: ? while they are noticing you, ! once they have you
  if (!hideOn() || HR.phase !== 'hunt') return;
  for (const c of cars) {
    const b = c.hb; if (!b || c.hr !== 'seeker' || c.dead || (c.vis != null && c.vis < .5)) continue;
    const got = b.mode === 'chase' && b.last && HR.clock - b.last.t < 1.2, q = !got && (b.spot || 0) > .04;
    if (!got && !q) continue;
    const y = c.y - 40 - (c.lay && c.lay !== 'g' ? FD_LIFT * fdH(c) : 0), pop = got ? 1 + .12 * Math.max(0, Math.sin(HR.clock * 10)) : .75 + .25 * Math.min(1, b.spot / HRC.notice);
    ctx.save(); ctx.translate(c.x, y); ctx.scale(pop, pop / TK);
    ctx.fillStyle = got ? '#ff3b30' : '#ffd166'; ctx.strokeStyle = 'rgba(0,0,0,.65)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, 0, 11, 0, 6.283); ctx.fill(); ctx.stroke();
    ctx.fillStyle = got ? '#fff' : '#3a2a00'; ctx.font = '900 16px system-ui,sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(got ? '!' : '?', 0, 1);
    ctx.restore();
  }
}
function hrDrawClue() { // the clue area on the ground, so seekers can read it at street level too
  const cl = HR.clue; if (!cl || HR.phase !== 'hunt' || !player || player.hr !== 'seeker') return;
  ctx.save(); ctx.strokeStyle = 'rgba(255,209,102,.55)'; ctx.lineWidth = 6; ctx.setLineDash([26, 18]);
  if (cl.k === 'd') ctx.strokeRect(cl.r[0] + 6, cl.r[1] + 6, cl.r[2] - cl.r[0] - 12, cl.r[3] - cl.r[1] - 12); else { ctx.beginPath(); ctx.arc(cl.x, cl.y, cl.r, 0, 6.283); ctx.stroke(); }
  ctx.restore();
}

/* ================= seeker bots ================= */
const HR_WATCH = [[1650, 715], [1105, 1485], [2195, 715], [1105, 715], [2195, 1485], [1650, 1485]];
function hrBotAI(c, dt) {
  const b = c.hb || (c.hb = { path: null, pi: 0, goal: -1, mode: 'patrol', last: null, seen: new Set(), stuck: 0, rev: 0, rs: 1, repath: 0, wi: cars.indexOf(c), clueN: 0 });
  c.handbrake = false; c.boost = false;
  if (c.testGoal != null && state === 'play' && (HR.phase === 'hunt' || (HR.phase === 'head' && c.hr === 'hider'))) { // dev: drive to a node (travel-time checks)
    if (b.goal !== c.testGoal || !b.path) { b.goal = c.testGoal; b.path = hrPath(hrNearest(c.x, c.y, layOf(c) === 'r' ? 'g' : layOf(c)), b.goal); b.pi = 0; }
    if (!b.path || b.pi >= b.path.length) { c.throttle = 0; c.steer = 0; c.handbrake = true; c.testDone = true; return; }
    const p = hrFollow(c, b); if (!p) { c.testDone = true; c.throttle = 0; return; }
    hrBotSteer(c, b, p[0], p[1], dt); return;
  }
  if (state !== 'play' || HR.phase !== 'hunt' || c.hr !== 'seeker') { c.throttle = 0; c.steer = 0; c.handbrake = HR.phase !== 'hunt'; return; }
  const h = cars.find(o => o.pid === HR.hider), now = HR.clock;
  // perception: same rules as a person's view (roofs, walls, decks) inside a screen-sized box
  const inView = hrPerceive(c, h);
  b.spot = inView ? (b.spot || 0) + dt : Math.max(0, (b.spot || 0) - dt * .5);   // a glimpse keeps building for a moment
  const sees = inView && (b.spot > HRC.notice || Math.hypot(h.x - c.x, h.y - c.y) < HRC.botNear || b.mode === 'chase');
  if (sees) b.last = { x: h.x, y: h.y, lay: layOf(h), t: now, vx: h.vx, vy: h.vy };
  if (HR.clue && HR.clue.n !== b.clueN) { b.clueN = HR.clue.n; b.seen.clear(); if (b.mode !== 'chase') { b.mode = 'clue'; b.path = null; } }
  let tx, ty;
  if (sees && layOf(c) === layOf(h) && layOf(c) !== 'r' && fdClear(c, h.x, h.y, 34)) {
    const lead = Math.min(.45, Math.hypot(h.x - c.x, h.y - c.y) / 700); tx = h.x + h.vx * lead; ty = h.y + h.vy * lead; b.mode = 'chase'; b.path = null; b.cfail = 0;
    c.boost = c.nitro > .15 && Math.hypot(h.x - c.x, h.y - c.y) > 220;
  } else {
    if (sees) { b.mode = 'chase'; if (b.repath <= 0) { b.goal = hrNearest(h.x, h.y, layOf(h) === 'r' ? 'g' : layOf(h)); b.path = null; b.repath = .6; } }
    else if (b.mode === 'chase' && b.last && now - b.last.t < HRC.botMem) { if (!b.path) { b.goal = hrNearest(b.last.x + b.last.vx * .8, b.last.y + b.last.vy * .8, b.last.lay === 'r' ? 'g' : b.last.lay); } }
    else if (b.mode === 'chase') { b.mode = HR.clue ? 'clue' : 'patrol'; b.path = null; }
    b.repath -= dt;
    if (!b.path || b.pi >= b.path.length) {
      if (b.path && b.pi >= b.path.length && b.goal >= 0) b.seen.add(b.goal);
      if (b.mode !== 'chase' || b.goal < 0) b.goal = hrBotGoal(c, b);   // a chase keeps the goal it set from the sighting
      const start = hrNearest(c.x, c.y, layOf(c) === 'r' ? 'g' : layOf(c));
      b.path = hrPath(start, b.goal); b.pi = 0; if (!b.path) { b.seen.add(b.goal); b.path = null; c.throttle = .4; return; }
    }
    const p = hrFollow(c, b) || fdPt(b.path[b.path.length - 1]); tx = p[0]; ty = p[1];
    if (b.mode === 'chase' && b.last && b.pi >= b.path.length) { if (sees && (b.cfail = (b.cfail || 0) + 1) < 3) { b.path = null; b.repath = 0; } else { b.mode = 'search'; b.path = null; b.cfail = 0; } }
    c.boost = c.nitro > .4 && b.mode === 'chase';
  }
  b.cruise = b.mode === 'chase' ? 0 : 235; // searching drivers look around instead of flooring it
  hrBotSteer(c, b, tx, ty, dt);
  if (c.boost) c.nitro = Math.max(0, c.nitro - .85 * dt);
  const sp = Math.hypot(c.vx, c.vy); if (c.slip > 110 && sp > 140) c.nitro = Math.min(1, c.nitro + .2 * dt);
}
function hrFollow(c, b) { // progress along the path: snap to the nearest of the next few nodes, then look ahead
  const P2 = b.path; let best = b.pi, bd = 1e9;
  for (let i = b.pi; i < Math.min(P2.length, b.pi + 8); i++) { const n = fdPt(P2[i]), d = Math.hypot(n[0] - c.x, n[1] - c.y); if (d < bd) { bd = d; best = i; } }
  b.pi = best; if (bd < 80) b.pi = best + 1;
  if (b.pi >= P2.length) return null;
  let k = b.pi; while (k + 1 < P2.length && Math.hypot(fdPt(P2[k + 1])[0] - c.x, fdPt(P2[k + 1])[1] - c.y) < 320 && fdClear(c, fdPt(P2[k + 1])[0], fdPt(P2[k + 1])[1])) k++;
  return fdPt(P2[k]);
}
function hrBotGoal(c, b) { // where to look next
  const N2 = FDM.nodes, others = cars.filter(o => o !== c && o.hb && o.hb.goal >= 0).map(o => N2[o.hb.goal]);
  const free = i => !b.seen.has(i) && others.every(p => Math.hypot(p[0] - N2[i][0], p[1] - N2[i][1]) > 260);
  const pick = list => { list = list.filter(e => free(e[0])); if (!list.length) return -1; list.sort((a, z) => a[1] - z[1]); return list[Math.min(list.length - 1, (Math.random() * Math.min(4, list.length)) | 0)][0]; };
  const dist = i => Math.hypot(N2[i][0] - c.x, N2[i][1] - c.y);
  let g = -1;
  if (b.mode === 'search' && b.last) { const L2 = b.last; g = pick(N2.map((n, i) => [i, Math.hypot(n[0] - L2.x, n[1] - L2.y)]).filter(([i, d]) => d < 520 && d > 80).map(([i, d]) => [i, d - (N2[i][3] ? 250 : 0) + Math.random() * 120])); if (g < 0) b.mode = HR.clue ? 'clue' : 'patrol'; }
  if (g < 0 && HR.clue) {
    const cl = HR.clue, inC = n => cl.k === 'd' ? inRect(n[0], n[1], cl.r) : Math.hypot(n[0] - cl.x, n[1] - cl.y) < cl.r;
    g = pick(N2.map((n, i) => [i, n]).filter(([i, n]) => inC(n)).map(([i, n]) => [i, dist(i) - (n[3] ? 260 : 0) - (n[2] === 'u' ? 80 : 0) + Math.random() * 800]));
    if (g < 0) { b.seen.clear(); }
  }
  if (g < 0 && !HR.clue && b.wi >= 0 && !b.watched) { b.watched = true; const w = HR_WATCH[(b.wi - 1 + HR_WATCH.length) % HR_WATCH.length]; g = hrNearest(w[0], w[1], 'g'); }
  if (g < 0) g = pick(N2.map((n, i) => [i, n]).filter(([i, n]) => n[2] !== 'r').map(([i, n]) => [i, Math.abs(dist(i) - 700) + (n[3] ? -300 : 0) + Math.random() * 900]));
  if (g < 0) { b.seen.clear(); g = (Math.random() * N2.length) | 0; }
  return g;
}
function hrBotSteer(c, b, tx, ty, dt) {
  const sp = Math.hypot(c.vx, c.vy), d = Math.hypot(tx - c.x, ty - c.y);
  if (b.rev > 0) { b.rev -= dt; c.throttle = -1; c.steer = b.rs; return; }
  if (sp < 42 && Math.abs(c.throttle) > .2) b.stuck += dt; else b.stuck = Math.max(0, b.stuck - dt);
  if (b.stuck > .7) { b.stuck = 0; b.rev = .75; const side = wrap(Math.atan2(ty - c.y, tx - c.x) - c.a); b.rs = side > 0 ? -1 : 1; b.path = null; return; }
  const diff = wrap(Math.atan2(ty - c.y, tx - c.x) - c.a), ad = Math.abs(diff);
  c.steer = clamp(diff * 2.6, -1, 1);
  if (ad > 2.3 && d < 200 && sp < 120) { c.throttle = -1; c.steer = -c.steer; return; }
  // never orbit a point: the turning circle at this speed must fit inside the distance
  const turnR = sp / (c.turnRate || 2.7), want = ad > .35 ? clamp(d * (c.turnRate || 2.7) * .55 / Math.max(.35, Math.sin(Math.min(ad, 1.5))), 70, 330) : 999;
  const cap = b.cruise ? Math.min(want, b.cruise) : want;
  c.throttle = sp > cap + 20 ? -.7 : sp > cap ? 0 : ad > 1.3 ? .5 : 1;
  c.handbrake = ad > 1.1 && sp > 210 && turnR > d * .6;
}

/* ================= online: host runs the rules, guests mirror them ================= */
const HR_PH = ['idle', 'intro', 'head', 'hunt', 'end', 'final'];
function hrPack() {
  const cl = HR.clue;
  return [HR_PH.indexOf(HR.phase), +HR.t.toFixed(2), +HR.clock.toFixed(2), HR.round, HR.hider, HR.by, cl ? (cl.k === 'd' ? ['d', cl.r, cl.name, +cl.at.toFixed(1), cl.n] : ['c', cl.x, cl.y, cl.r, cl.name, +cl.at.toFixed(1), cl.n]) : 0,
    HR.order, Object.entries(HR.res).map(([p, r]) => [p, +r.t.toFixed(3), r.caught ? 1 : 0, r.by || '']), Object.entries(HR.tags), HR.sched];
}
function hrApply(a) {
  const prev = { ph: HR.phase, round: HR.round, cn: HR.clue ? HR.clue.n : 0, hider: HR.hider };
  HR.phase = HR_PH[a[0]] || 'idle'; HR.t = a[1]; HR.clock = a[2]; HR.round = a[3]; HR.hider = a[4]; HR.by = a[5];
  const c = a[6]; HR.clue = !c ? null : c[0] === 'd' ? { k: 'd', r: c[1], name: c[2], at: c[3], n: c[4] } : { k: 'c', x: c[1], y: c[2], r: c[3], name: c[4], at: c[5], n: c[6] };
  HR.order = a[7]; HR.res = Object.fromEntries(a[8].map(([p, t, cg, by]) => [p, { t, caught: !!cg, by }])); HR.tags = Object.fromEntries(a[9]); HR.sched = a[10] || [];
  HR.solo = false; document.body.classList.add('hr');
  for (const car of cars) car.hr = car.pid === HR.hider ? 'hider' : 'seeker';
  if (prev.hider !== HR.hider || prev.round !== HR.round) { hrView(); snapCamera(); clearSkids(); }
  if (prev.round !== HR.round && HR.phase === 'intro') { const mine = HR.hider === PID, hn = hrName(HR.hider); banner(mine ? 'YOU HIDE' : esc(hn) + ' HIDES', mine ? 'Stay untouched until the timer runs out.' : 'Touch the hider’s car to end the round.', 2200); beep(440, .1); }
  if (prev.ph === 'head' && HR.phase === 'hunt') { beep(660, .2); if (player && player.hr === 'seeker') banner('GO!', 'Find the hider. One touch ends it.', 1200); }
  if (HR.clue && HR.clue.n !== prev.cn && HR.phase === 'hunt') { if (player && player.hr === 'seeker') { banner('CLUE', 'Last seen near ' + HR.clue.name + (HR.clue.k === 'c' ? ' (tight)' : ''), 1500); beep(880, .08); } else if (player) addText(player.x, player.y - 46, 'Seekers got a clue: ' + HR.clue.name, '#ffd166'); }
  if (prev.ph === 'hunt' && HR.phase === 'end') { hrResultBanner(); if (HR.by) SFX.combo && SFX.combo(6); else SFX.win && SFX.win(); }
}
function hrNetStart() { // host: called from netStartGame once the cars exist
  setArena(FOUNDRY_IDX); fdLoadArt();
  const order = cars.filter(c => c.isPlayer && !c.bot).map(c => c.pid);
  for (let i = order.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [order[i], order[j]] = [order[j], order[i]]; }
  Object.assign(HR, { solo: false, round: 0, order, res: {}, tags: {}, phase: 'idle' });
  waveMode = 'hide'; wave = 1; document.body.classList.add('hr');
  hrStartRound();
}
function hrNetResults(r) { // everyone: the final standings from the host
  const h = r.hr; if (!h) return false;
  hrApply(h); const rows = hrStandings(), me = rows.find(x => x.pid === PID);
  $('overlay').querySelector('#card h1').innerHTML = me && me.rank === 1 ? 'YOU <span>WIN</span>' : 'HIDE &amp; <span>RUN</span>';
  $('final').innerHTML = hrResultsHtml(rows) + hrCCLine(); document.body.classList.remove('hr', 'hrHider'); VIEW_K = 1; resize(); $('hrHud').classList.add('hidden');
  $('card').classList.add('over'); $('card').classList.remove('teamRes', 'spBomb'); $('overlay').classList.remove('hidden');
  netResUi(!!NET.ws);
  return true;
}

function hrNev() {}
/* ================= Delivery Run: a time trial across the Foundry District ================= */
// all the tuning in one place
const DRC = { stop: .8, pay: 5, payRepeat: 1, starPay: 5, partCost: 2, loadT: 1.1, retal: .3,
  kitEvery: [18, 30], kitMax: 2, tune: { accel: 500, maxSpeed: 300, turnRate: 2.7, nitro: .5 }, bench: 'dart', stars: [0, 2, 1.75, 1.5], cancelAt: 2.5,   // star targets and the cancel point, as multiples of the Dart's ideal time
  pedFine: 3, bustHold: 2.5,
  benchK: 1, benchAdd: 0, uTurn: 1.6, stopSlack: .5 };   // calibration of the Dart's ideal time (set from autopilot runs)
// fixed addresses: building, curb or bay to stop in (zone), road layer of that zone, rooftop sign
const DR_ADDR = [
  { id: 'bakery', name: 'Red-awning bakery', icon: '🥖', zone: [1222, 2018, 1328, 2078], sign: [1275, 1915] },
  { id: 'diner', name: 'Yellow diner', icon: '🍔', zone: [1592, 2018, 1688, 2078], sign: [1640, 1915] },
  { id: 'books', name: 'Blue bookshop', icon: '📚', zone: [1712, 2018, 1808, 2078], sign: [1760, 1915] },
  { id: 'florist', name: 'Corner florist', icon: '🌷', zone: [2014, 2018, 2086, 2078], sign: [2050, 1915] },
  { id: 'pharmacy', name: 'Market pharmacy', icon: '➕', zone: [1570, 1512, 1720, 1574], sign: [1645, 1655] },
  { id: 'hardware', name: 'Hardware store', icon: '🔨', zone: [1880, 1512, 2060, 1574], sign: [1970, 1655] },
  { id: 'greengar', name: 'Green garage', icon: '🟩', zone: [2340, 566, 2455, 624], sign: [2397, 405] },
  { id: 'bluerep', name: 'Blue repair shop', icon: '🔧', zone: [2540, 566, 2655, 624], sign: [2597, 405] },
  { id: 'redbody', name: 'Red body shop', icon: '🟥', zone: [2740, 566, 2855, 624], sign: [2797, 405] },
  { id: 'tyres', name: 'Grey tyre bay', icon: '🛞', zone: [2940, 566, 3055, 624], sign: [2997, 405] },
  { id: 'bay', name: 'Warehouse loading bay', icon: '📦', zone: [1722, 426, 1828, 486], sign: [1500, 300] },
  { id: 'tanks', name: 'Silver tank farm', icon: '🛢️', zone: [2004, 410, 2100, 472], sign: [2052, 300] },
  { id: 'copper', name: 'Copper tank works', icon: '🏭', zone: [1250, 796, 1520, 838], sign: [1380, 920] },
  { id: 'pump', name: 'Pump house', icon: '💧', zone: [1790, 796, 2050, 838], sign: [1920, 915] },
  { id: 'shed', name: 'Storage shed door', icon: '🚪', zone: [1700, 1252, 1782, 1340], sign: [1930, 1290] },
  { id: 'parkroof', name: 'Parking deck · ROOF', tag: 'ROOF ⬆', icon: '🅿️', zone: [2380, 900, 2600, 1010], lay: 'u', sign: [2490, 955] },
  { id: 'parklow', name: 'Parking deck · GROUND', tag: 'GROUND', icon: '🅿️', zone: [2350, 1190, 2520, 1320], sign: [2435, 1360] },
  { id: 'wash', name: 'Yellow wash bays', icon: '🧽', zone: [2445, 1590, 2905, 1655], sign: [2675, 1780] },
  { id: 'office', name: 'Scrapyard office', icon: '🗜️', zone: [992, 1596, 1074, 1680], sign: [935, 1636] },
  { id: 'gantry', name: 'Yellow gantry crane', icon: '🏗️', zone: [872, 576, 974, 636], sign: [922, 390] },
  { id: 'gate', name: 'Container gate', icon: '🚢', zone: [952, 1082, 1062, 1152], sign: [870, 1030] }
];
const DR_DEPOT = { zone: [1250, 1205, 1500, 1365], spawn: [1375, 1290, Math.PI / 2] };   // facing the gate
const DR_SYM = ['▲', '●', '■', '◆', '★', '✚', '⬟', '⬢', '▼', '✦', '♥', '♣'];
const DR_COL = ['#ff5d5d', '#4da3ff', '#ffd166', '#7ae582', '#c77dff', '#ff9f43', '#5ee7df', '#f78fb3', '#e6e6e6', '#a3be8c', '#ff6b9a', '#9ad1ff'];
// levels: [stops, max distance from the depot, target route seconds]. A slow ramp: two easy drops to start, one more stop every few levels.
const DR_LV = [[2, 900, 18], [2, 1100, 22], [3, 1100, 28], [3, 1400, 32], [3, 1700, 36], [4, 1400, 40], [4, 1800, 46], [4, 1e9, 50], [5, 1800, 54], [5, 1e9, 60], [5, 1e9, 64], [6, 1e9, 68], [6, 1e9, 74], [7, 1e9, 80], [7, 1e9, 86]];
// hazards come in one at a time: road works (3), pedestrians (4), cops (5), jams (7), then more of each
const DR_NEW = { 3: ['🚧', 'ROAD WORKS', 'Some roads are closed. Find a way round.'], 4: ['🚶', 'PEDESTRIANS', 'People cross at the zebras. Clip one and it costs ' + 3 + ' s.'], 5: ['🚔', 'COPS', 'Get too close and they chase. If they catch you, you are held for ' + 2.5 + ' s.'], 7: ['🚗', 'TRAFFIC JAMS', 'A lane is backed up. Squeeze past or go round.'] };
function drLevel(L) { // everything that scales with the level
  const r = DR_LV[L - 1] || [Math.min(9, 7 + Math.floor((L - 15) / 3)), 1e9, 86 + 5 * (L - 15)], n = r[0];
  return { n, reach: r[1], route: r[2],
    preview: Math.round((2.5 + 1.4 * n + ([0, 3, 2.5, 2][L] || 0)) * 2) / 2,  // a look at the batch before GO (first levels get longer)
    traffic: Math.min(12, 5 + Math.ceil(L * .7)), retal: Math.min(.35, .1 + .025 * L),
    blocks: L < 3 ? 0 : L < 6 ? 1 : L < 10 ? 2 : 3,
    peds: L < 4 ? 0 : L < 7 ? 5 : L < 11 ? 7 : 9,
    cops: L < 5 ? 0 : L < 8 ? 1 : L < 12 ? 2 : 3,
    jams: L < 7 ? 0 : L < 11 ? 1 : 2 };
}
const DR = { paid: lsGet('scrapArenaDeliveryPaid', {}), runPaid: {}, phase: 'idle', t: 0, wave: 0, sel: lsGet('scrapArenaDeliveryRetry', 1), top: lsGet('scrapArenaDeliveryTop', 1), pk: [], done: 0, earn: 0, kits: 0, stopT: 0, stopAt: null, latched: null, clock: 0, fines: 0, kitT: 20, kitsOn: [], best: lsGet('scrapArenaDeliveryBest', { w: 0, p: 0 }), stars: lsGet('scrapArenaDeliveryStars', {}), car: lsGet('scrapArenaDeliveryCar', 'cruiser'), log: [], spec: null };
const drOn = () => gameMode === 'delivery';
const zc = z => [(z[0] + z[2]) / 2, (z[1] + z[3]) / 2];
const drFmt = t => { t = Math.max(0, t); const m = Math.floor(t / 60), s = t - m * 60; return m + ':' + (s < 10 ? '0' : '') + s.toFixed(1); };
const drGoal = (best, n) => Math.round(best * (n ? DRC.stars[n] : DRC.cancelAt) * 10) / 10;   // time for n stars (n = 0: customers cancel)
const drStarsFor = (t, best) => t <= drGoal(best, 3) ? 3 : t <= drGoal(best, 2) ? 2 : t <= drGoal(best, 1) ? 1 : 0;
const drStarStr = n => '★'.repeat(n) + '☆'.repeat(3 - n);
function drRng(s) { return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function drShuffle(a, rnd) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = (rnd() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; }

// ---- the level's own road graph: the base graph minus anything closed off ----
const DRG = { adj: null, sig: '', obst: [] };   // obst: closed-road and jam boxes [x0,y0,x1,y1]
function drGraph(obst) {
  const sig = JSON.stringify(obst || []); if (DRG.adj && DRG.sig === sig) return;
  DRG.sig = sig; DRG.obst = obst || []; drDist.clear();
  const N = FDM.nodes, cut = (a, b) => DRG.obst.some(o => segBox(N[a][0], N[a][1], N[b][0], N[b][1], [o[0] - 16, o[1] - 16, o[2] + 16, o[3] + 16]));
  DRG.adj = FDNAV.adj.map((l, a) => l.filter(([b]) => !cut(a, b)));
}
function drPath(a, b) { const keep = FDNAV.adj; FDNAV.adj = DRG.adj || keep; try { return fdPath(a, b); } finally { FDNAV.adj = keep; } }
const drDist = new Map();
function drPathLen(a, b) {
  const k = a < b ? a + '|' + b : b + '|' + a; if (drDist.has(k)) return drDist.get(k);
  const p = drPath(a, b); let d = 1e5;
  if (p) { d = 0; for (let i = 1; i < p.length; i++) d += Math.hypot(FDM.nodes[p[i]][0] - FDM.nodes[p[i - 1]][0], FDM.nodes[p[i]][1] - FDM.nodes[p[i - 1]][1]); }
  drDist.set(k, d); return d;
}
const drNode = z => { const [x, y] = zc(z.zone || z); return fdNearest(x, y, z.lay === 'u' ? 'u' : 'g'); };
function drOrder(stops) { // shortest visiting order from the depot (exact up to 7 stops)
  const dn = drNode(DR_DEPOT), ns = stops.map(drNode); let best = 1e9, bo = null;
  const perm = (left, at, acc, ord) => { if (acc >= best) return; if (!left.length) { best = acc; bo = ord; return; } for (let i = 0; i < left.length; i++) perm(left.filter((_, j) => j !== i), left[i], acc + drPathLen(ns[at] ?? dn, ns[left[i]]), ord.concat(left[i])); };
  if (ns.length <= 7) perm(ns.map((_, i) => i), null, 0, []);
  else { let at = null, left = ns.map((_, i) => i); best = 0; bo = []; while (left.length) { left.sort((a, b) => drPathLen(at == null ? dn : ns[at], ns[a]) - drPathLen(at == null ? dn : ns[at], ns[b])); best += drPathLen(at == null ? dn : ns[at], ns[left[0]]); at = left.shift(); bo.push(at); } }
  return { len: best, order: bo.map(i => stops[i]) };
}

// ---- the Dart's ideal run: shortest line through the stops, then a speed profile with the Dart's real numbers ----
function drBenchTune() { const d = CAR_BY_ID[DRC.bench] || CARS[0]; return drTuneFor(d); }
function drTuneFor(d) { return { accel: DRC.tune.accel * (1 + (d.spd || 0) / 200), maxSpeed: DRC.tune.maxSpeed * (1 + (d.spd || 0) / 100), turnRate: DRC.tune.turnRate * (1 + (d.hnd || 0) / 100) }; }
function drLine(order) { // world polyline [x, y, lay, stopIndex|-1] from the depot through every stop, pulled tight where a car can drive straight
  const N = FDM.nodes, pts = [[DR_DEPOT.spawn[0], DR_DEPOT.spawn[1], 'g', -1]];
  let at = drNode(DR_DEPOT);
  order.forEach((a, si) => {
    const to = drNode(a), p = drPath(at, to) || [at, to];
    for (let i = 1; i < p.length; i++) pts.push([N[p[i]][0], N[p[i]][1], N[p[i]][2], -1]);
    const [x, y] = zc(a.zone); pts.push([x, y, a.lay === 'u' ? 'u' : 'g', si]); at = to;
  });
  const clear = (a, b) => a[2] === 'g' && b[2] === 'g' && fdDriveLos(a[0], a[1], b[0], b[1]) && !DRG.obst.some(o => segBox(a[0], a[1], b[0], b[1], [o[0] - 22, o[1] - 22, o[2] + 22, o[3] + 22]))
    && ![.2, .4, .6, .8].some(t => fdRampAt(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t));
  const out = [pts[0]]; let i = 0;
  while (i < pts.length - 1) { let j = i + 1; for (let k = i + 2; k < pts.length; k++) { if (pts[k - 1][3] >= 0 && k - 1 > i) break; if (clear(pts[i], pts[k])) j = k; } out.push(pts[j]); i = j; }
  return out;
}
function drProfile(line, tune) { // seconds for a clean run along the line: accelerate, carry speed through corners the car can turn, stop dead in each bay
  const T = tune, vTop = T.accel / (T.accel / (T.maxSpeed * 1.12) + .5), dec = T.accel * 1.25, ds = 8;
  const P = [[line[0][0], line[0][1], 0]], lim = [0];
  for (let i = 0; i < line.length - 1; i++) { const a = line[i], b = line[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(l / ds));
    for (let k = 1; k <= n; k++) { P.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n, l / n]); lim.push(vTop); }
    if (b[3] >= 0) lim[lim.length - 1] = 0;                                   // stop dead in the bay
    else if (i + 2 < line.length) { // the corner at b: the tighter the bend and the shorter the legs, the slower
      const c = line[i + 2], th = Math.abs(wrap(Math.atan2(c[1] - b[1], c[0] - b[0]) - Math.atan2(b[1] - a[1], b[0] - a[0])));
      if (th > .12) { const l2 = Math.hypot(c[0] - b[0], c[1] - b[1]), R = Math.max(40, (Math.min(l, l2) / 2 + 45) / Math.tan(th / 2)); lim[lim.length - 1] = Math.min(vTop, T.turnRate * R); } }
  }
  const v = lim.slice(); v[0] = 0;
  for (let i = 1; i < v.length; i++) { const u = Math.max(v[i - 1], 30), a = T.accel * (1 - u / (T.maxSpeed * 1.12)) - .5 * u; v[i] = Math.min(lim[i], Math.sqrt(Math.max(0, v[i - 1] * v[i - 1] + 2 * Math.max(0, a) * P[i][2]))); }
  for (let i = v.length - 2; i >= 0; i--) v[i] = Math.min(v[i], Math.sqrt(v[i + 1] * v[i + 1] + 2 * dec * P[i + 1][2]));
  let t = 0; for (let i = 1; i < v.length; i++) t += P[i][2] / Math.max(12, (v[i] + v[i - 1]) / 2);
  const stops = line.filter(p => p[3] >= 0).length, dir = (a, b) => Math.atan2(b[1] - a[1], b[0] - a[0]);
  // turning round: a car can't reverse on the spot, so a stop that sends you back the way you came costs a turn
  let turn = 0; const uT = (a, b) => DRC.uTurn * clamp((Math.abs(wrap(b - a)) - Math.PI / 2) / (Math.PI / 2), 0, 1);
  if (line.length > 1) turn += uT(DR_DEPOT.spawn[2], dir(line[0], line[1]));
  for (let i = 1; i < line.length - 1; i++) if (line[i][3] >= 0) turn += uT(dir(line[i - 1], line[i]), dir(line[i], line[i + 1]));
  return { t: t + stops * DRC.stop + turn, v, P, vTop, turn };
}
function drBench(order) { // + a little settling time per extra stop (measured with a Dart autopilot on the real physics)
  const line = drLine(order), pr = drProfile(line, drBenchTune()); return { line, raw: pr.t, best: Math.round((pr.t * DRC.benchK + DRC.benchAdd + DRC.stopSlack * Math.max(0, order.length - 2)) * 10) / 10 }; }

// ---- road closures: across a road between two junctions, never on a stop or near the depot ----
function drSegs() {
  const R = FDM.roads, wide = r => r[2] - r[0] > r[3] - r[1], H = R.filter(wide), V = R.filter(r => !wide(r)), out = [];
  for (const h of H) { const xs = V.filter(v => v[1] <= h[3] + 1 && v[3] >= h[1] - 1).map(v => [v[0], v[2]]).sort((a, b) => a[0] - b[0]);
    for (let i = 0; i + 1 < xs.length; i++) out.push({ h: 1, a: xs[i][1], b: xs[i + 1][0], c0: h[1], c1: h[3] }); }
  for (const v of V) { const ys = H.filter(h => h[0] <= v[2] + 1 && h[2] >= v[0] - 1 && h[3] >= v[1] - 1 && h[1] <= v[3] + 1).map(h => [h[1], h[3]]).sort((a, b) => a[0] - b[0]);
    for (let i = 0; i + 1 < ys.length; i++) out.push({ h: 0, a: ys[i][1], b: ys[i + 1][0], c0: v[0], c1: v[2] }); }
  return out.filter(s => s.b - s.a > 280);
}
const drSegBox = (s, p, half) => s.h ? [p - half, s.c0, p + half, s.c1] : [s.c0, p - half, s.c1, p + half];
const drBoxHits = (b, r, m) => b[0] < r[2] + m && b[2] > r[0] - m && b[1] < r[3] + m && b[3] > r[1] - m;
function drReachAll(obst) { // every address still reachable from the depot?
  drGraph(obst); const s = drNode(DR_DEPOT), seen = new Set([s]), q = [s];
  while (q.length) { const a = q.pop(); for (const [b] of DRG.adj[a]) if (!seen.has(b)) { seen.add(b); q.push(b); } }
  return DR_ADDR.every(a => seen.has(drNode(a)));
}
function drSpec(L) { // the whole level, the same every time you play it
  if (DR.specs && DR.specs[L]) return DR.specs[L];
  const rnd = drRng(L * 7919 + 101), lv = drLevel(L), [dx, dy] = zc(DR_DEPOT.zone), segs = drSegs();
  const blocks = [];
  for (const s of drShuffle(segs, rnd)) {
    if (blocks.length >= lv.blocks) break;
    const p = s.a + (s.b - s.a) * (.35 + rnd() * .3), b = drSegBox(s, p, 14);
    if (Math.hypot((b[0] + b[2]) / 2 - dx, (b[1] + b[3]) / 2 - dy) < 420) continue;
    if (DR_ADDR.some(a => drBoxHits(b, a.zone, 70)) || FDM.ramps.some(r => drBoxHits(b, r.r, 40)) || blocks.some(o => Math.hypot(o[0] - b[0], o[1] - b[1]) < 500)) continue;
    if (!drReachAll(blocks.concat([b]))) continue;
    blocks.push(b); blocks[blocks.length - 1].seg = s;
  }
  drGraph(blocks.map(b => b.slice(0, 4)));
  // stops: near the depot early, spread out later; pick the batch whose ideal route is closest to the level's target length
  const pool0 = DR_ADDR.filter(a => { const [x, y] = zc(a.zone); return Math.hypot(x - dx, y - dy) <= lv.reach; });
  const pool = pool0.length >= lv.n + 1 ? pool0 : DR_ADDR, n = Math.min(lv.n, pool.length);
  let pick = null, bd = 1e9;
  for (let s = 0; s < 24; s++) { const p = drShuffle(pool, rnd).slice(0, n), o = drOrder(p), rt = o.len / 233 + n * 2.3, d = Math.abs(rt - lv.route); if (d < bd) { bd = d; pick = p; } }
  const spec = { L, lv, stops: pick, blocks, jams: [], peds: [], cops: lv.cops };
  if (typeof drHazSpec === 'function') drHazSpec(spec, rnd, segs);   // jams + crossings (13b)
  drGraph(blocks.map(b => b.slice(0, 4)).concat(spec.jams.map(j => j.box)));
  const o = drOrder(pick), b = drBench(o.order);
  Object.assign(spec, { order: o.order, line: b.line, raw: b.raw, best: b.best, obst: DRG.obst });
  (DR.specs = DR.specs || {})[L] = spec;
  return spec;
}

// ---- flow ----
function openDelivery() { $('drSheet').classList.remove('hidden'); renderDrSheet(); fdLoadArt(); }
const drStarsOf = L => (DR.stars[L] && DR.stars[L][0]) | 0;
function renderDrSheet() {
  const lim = Math.max(maxWave, 1); if (!CARS.some(d => d.id === DR.car && d.unlock <= lim)) DR.car = CARS[0].id;
  $('dsCars').innerHTML = CARS.map(d => { const lk = d.unlock > lim, sp = d.spd || 0; return '<button class="bsCar' + (d.id === DR.car ? ' on' : '') + (lk ? ' lk' : '') + '" data-dcar="' + d.id + '"' + (lk ? ' disabled' : '') + '><img src="' + tileUrl(d.id) + '" alt=""><b>' + d.name + '</b><small>' + (lk ? '🔒 wave ' + d.unlock : d.id === DRC.bench ? 'sets the times' : (sp > 6 ? 'faster' : sp < 6 ? 'slower' : 'same') + ' than Dart') + '</small></button>'; }).join('');
  DR.top = Math.max(DR.top | 0, (DR.best.w | 0) + 1, 1); DR.sel = clamp(DR.sel | 0 || DR.top, 1, DR.top);
  const tot = Object.keys(DR.stars).reduce((s, k) => s + drStarsOf(k), 0);
  $('dsStats').innerHTML = '<span>🔩 <b>' + GAR.gp.toLocaleString() + ' GP</b></span><span>⭐ <b>' + tot + '</b></span>';
  const N = Math.max(11, DR.top + 2);
  $('dsLv').innerHTML = Array.from({ length: N }, (_, i) => { const L = i + 1, lk = L > DR.top, s = drStarsOf(L); return '<button data-dlv="' + L + '" class="' + (L === DR.sel ? 'on' : '') + (lk ? ' lk' : s ? ' done' : '') + '"' + (lk ? ' disabled' : '') + '>' + (lk ? '🔒' : L + '<i class="dsStar s' + s + '">' + (s ? '★'.repeat(s) : '') + '</i>') + '</button>'; }).join('');
  const r = DR.stars[DR.sel];
  $('dsLvInfo').innerHTML = r ? 'Level ' + DR.sel + ' best <b>' + drFmt(r[1]) + '</b> ' + drStarStr(r[0]) : 'Level ' + DR.sel + ' · not played yet';
  $('dsGo').textContent = 'START LEVEL ' + DR.sel;
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-dcar]'); if (b && !b.disabled) { DR.car = b.dataset.dcar; lsSet('scrapArenaDeliveryCar', DR.car); renderDrSheet(); }
  const l = e.target.closest('[data-dlv]'); if (l && !l.disabled) { DR.sel = +l.dataset.dlv; lsSet('scrapArenaDeliveryRetry', DR.sel); renderDrSheet(); }
});
async function startDelivery(level) {
  if (typeof level === 'number') DR.sel = level; DR.top = Math.max(DR.top | 0, (DR.best.w | 0) + 1, 1); DR.sel = clamp(DR.sel | 0 || 1, 1, DR.top);
  podClear(); if (NET.role) netLeave(true);
  if (devRun) { devRun = false; document.body.classList.remove('dev'); }
  $('drSheet').classList.add('hidden'); hrLeave(); showAgain('');
  await fdLoadArt();
  gameMode = 'delivery'; LOCAL_TEAM = false; daily = null; $('card').classList.remove('over', 'teamRes', 'spBomb');
  pname = cleanName($('pname').value) || 'Player'; saveName(pname);
  const a = audio(); if (a && a.resume) a.resume(); startEngine();
  if (isTouch && fsOK && !fsEl()) setFullscreen(true);
  cars = []; debris = []; parts = []; texts = []; rings = []; pickups = []; booms = []; emotes = []; SPIKES = []; GOO = []; SMOKES = [];
  wave = 1; waveMode = 'delivery'; introT = 0; score = 0; shake = 0; gameOverT = 0; paused = false; hitStop = 0; slowT = 0; flashA = 0; hurtA = 0; combo.n = 0; combo.t = 0; kills = 0;
  setArena(FOUNDRY_IDX);
  const L = DR.sel, spec = drSpec(L);
  if (typeof drHazStart === 'function') drHazStart(spec);   // closures go into the world before anything spawns
  const [sx, sy, sa] = DR_DEPOT.spawn, cd = CAR_BY_ID[DR.car] || CAR_BY_ID.cruiser;
  player = makeCar(sx, sy, sa, PLAYER_COL, true, 1); player.pid = PID; player.pname = pname; applyCar(player, cd); player.club = myClubId();
  Object.assign(player, drTuneFor(cd), { nitro: DRC.tune.nitro, mod: '', perk: '', lay: 'g' }); cars.push(player);
  drSpawnTraffic(L);
  if (typeof drHazSpawn === 'function') drHazSpawn(spec);   // jams, cops, pedestrians
  Object.assign(DR, { runPaid: {}, phase: 'load', t: DRC.loadT, wave: L, start: L, spec, pk: [], done: 0, earn: 0, kits: 0, stopT: 0, latched: null, kitT: 14, kitsOn: [], clock: 0, final: 0, fines: 0, busts: 0, peds: 0, end: '', res: null, pat: null, cancelled: null });
  state = 'play'; $('overlay').classList.add('hidden'); document.body.classList.add('dr'); $('drHud').classList.remove('hidden');
  snapCamera(); clearSkids(); banner('DELIVERY · LEVEL ' + L, '★★★ ' + drFmt(drGoal(spec.best, 3)) + ' · ★★ ' + drFmt(drGoal(spec.best, 2)) + ' · ★ ' + drFmt(drGoal(spec.best, 1)), 1500); updateHud();
}
function drLoad() { // the whole batch at once
  const spec = DR.spec, lv = spec.lv, syms = drShuffle(DR_SYM, drRng(spec.L * 31 + 7));
  DR.pk = spec.stops.map((a, i) => ({ a, sym: syms[i], col: DR_COL[DR_SYM.indexOf(syms[i])], done: false }));
  DR.phase = 'preview'; DR.t = DR.prevT = lv.preview; DR.latched = null; DR.pat = drPatience(spec);
  VIEW_K = drFitZoom(); resize(); camX = DR.cam[0]; camY = DR.cam[1]; beep(520, .08); SFX.pick && SFX.pick();
  const nw = DR_NEW[spec.L]; if (nw) setTimeout(() => { if (DR.phase === 'preview') banner(nw[0] + ' NEW: ' + nw[1], nw[2], Math.min(2600, DR.t * 1000)); }, 300);
}
function drFitZoom() { // zoom and aim so every stop's pin, label and ring sits on screen, below the HUD
  const W = innerWidth, H = innerHeight, base = Math.min(W / VIEW_W, H / VIEW_H), top = 106, bot = 10, side = 8, up = 92, dn = 36, half = 112;
  const pts = [[...zc(DR_DEPOT.zone)], ...DR.pk.map(p => { const [x, y] = zc(p.a.zone); return [x, y - (p.a.lay === 'u' ? FD_LIFT : 0)]; })];
  const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]), rx = Math.max(60, Math.max(...xs) - Math.min(...xs)), ry = Math.max(60, Math.max(...ys) - Math.min(...ys));
  let k = .5, pb = base;
  for (let it = 0; it < 6; it++) { pb = base * k / Math.max(.3, k);       // pins are drawn at a fixed screen size (see drDrawSigns)
    k = clamp(Math.min((W - 2 * side - 2 * half * pb) / (rx * base), (H - top - bot - (up + dn) * pb) / (ry * TK * base)), .14, 1); }
  pb = base * k / Math.max(.3, k); const s = base * k, ch = ry * TK * s + (up + dn) * pb, y0 = top + Math.max(0, (H - top - bot - ch) / 2);
  DR.cam = [(Math.max(...xs) + Math.min(...xs)) / 2, Math.min(...ys) - (y0 + up * pb - H / 2) / (TK * s)];
  return k;
}
function drTick(dt) {
  if (DR.phase === 'load') { DR.t -= dt; if (DR.t <= 0) drLoad(); return; }
  if (DR.phase === 'preview') { DR.t -= dt; if (DR.t <= 0) { DR.phase = 'drive'; DR.clock = 0; VIEW_K = 1; resize(); banner('GO!', DR.pk.length + ' drop-offs · ★★★ under ' + drFmt(drGoal(DR.spec.best, 3)), 1000); beep(660, .15); } return; }
  if (player && player.dead && DR.phase !== 'over' && DR.phase !== 'done') { drSettle('wreck'); return; }
  if (typeof drHazTick === 'function' && DR.phase === 'drive') drHazTick(dt);
  // repair kits: an occasional detour that trades time for a part
  DR.kitT -= dt; if (DR.kitT <= 0) { DR.kitT = DRC.kitEvery[0] + Math.random() * (DRC.kitEvery[1] - DRC.kitEvery[0]); if (DR.kitsOn.length < DRC.kitMax) drSpawnKit(); }
  for (const k of DR.kitsOn) { k.t += dt; if (player && !player.dead && player.lost > 0 && fdH(player) < .3 && Math.hypot(player.x - k.x, player.y - k.y) < 38) { k.got = true; const lost = PARTS.filter(q => !player.parts[q]); const q = lost[(Math.random() * lost.length) | 0]; player.parts[q] = true; player.lost--; player._key = ''; DR.kits++; addText(k.x, k.y - 30, '🔧 +1 PART', '#7ae582'); ring(k.x, k.y, 40, '#7ae582', .35, 4); beep(880, .08); updateHud(); } }
  DR.kitsOn = DR.kitsOn.filter(k => !k.got);
  if (DR.phase === 'drive') { DR.clock += dt; drStops(dt); if (DR.phase === 'drive') drCustTick(); }
}
// customers wait at each stop: happy inside the 3-star time, then fed up, then they cancel and the round is lost
function drPatience(spec) { const b = spec.best; return { t3: drGoal(b, 3), t2: drGoal(b, 2), t1: drGoal(b, 1), cancel: drGoal(b, 0) }; }
function drMood(i, t) { const P = DR.pat; if (!P) return 0; const d = i * .5; return t >= P.cancel ? 4 : t >= P.t1 ? 3 : t >= P.t2 + d ? 2 : t >= P.t3 + d ? 1 : 0; }   // angry = past the last star, counting down to cancel
function drCustTick() {
  DR.pk.forEach((p, i) => { if (p.done || DR.phase !== 'drive') return; const m = drMood(i, DR.clock);
    if (m !== p.mood) { if (m === 3) { beep(300, .14); hap('alert'); } else if (m === 2) beep(420, .08); p.mood = m; }
    if (m === 3) { const left = Math.ceil(DR.pat.cancel - DR.clock); if (left <= 3 && left !== p.tick) { p.tick = left; beep(250, .07); } }
    if (m === 4) { p.cancelled = true; DR.cancelled = p; banner('😡 ORDER CANCELLED', 'Customer ' + p.sym + (i + 1) + ' gave up waiting', 1600); hap('big'); thud(.3, 70); drSettle('cancel'); } });
}
function drFine(s, x, y, why) { DR.clock += s; DR.fines += s; addText(x, y - 50, why + '  +' + s + ' s', '#ff8a8a', true); }
function drStops(dt) {
  const c = player; if (!c || c.dead) return;
  const sp = Math.hypot(c.vx, c.vy), lay = c.lay || 'g';
  const z = DR_ADDR.find(a => inRect(c.x, c.y, a.zone) && ((a.lay || 'g') === 'u' ? lay === 'u' : lay === 'g'));
  const p = z && DR.pk.find(q => !q.done && q.a === z);
  DR.inZone = !!p && DR.latched !== z;                   // let go of the stick in a live box and the car brakes itself
  if (!z) { DR.stopT = 0; DR.latched = null; DR.stopAt = null; return; }
  if (DR.latched === z || !p) return;                   // only boxes with a package in them count
  if (sp < 22) { DR.stopT += dt; DR.stopAt = z; } else { DR.stopT = Math.max(0, DR.stopT - dt * 2); }
  if (DR.stopT < DRC.stop) return;
  DR.latched = z; DR.stopT = 0;
  const L = DR.wave, full = (DR.paid[L] | 0) + (DR.runPaid[L] | 0) < DR.pk.length, gp = full ? DRC.pay : DRC.payRepeat; // full pay once per level, then 1 GP a drop
  if (full) DR.runPaid[L] = (DR.runPaid[L] | 0) + 1;
  p.done = true; p.doneMood = drMood(DR.pk.indexOf(p), DR.clock); DR.done++; DR.earn += gp; score = DR.earn;
  addText(c.x, c.y - 44, p.sym + '  +' + gp + ' GP · ' + drFmt(DR.clock), p.col); ring(c.x, c.y, 50, p.col, .4, 5); SFX.combo && SFX.combo(3); beep(990, .07); hap('bump');
  if (DR.pk.every(q => q.done)) { // last drop-off stops the clock
    DR.phase = 'done'; DR.final = DR.clock; const st = drStarsFor(DR.final, DR.spec.best);
    banner((st ? drStarStr(st) : 'LATE') + '  ' + drFmt(DR.final), st === 3 ? 'Perfect run!' : (st + 1) + ' star' + (st ? 's' : '') + ' at ' + drFmt(drGoal(DR.spec.best, st + 1)), 1800); SFX.win && SFX.win();
    drSettle('done');
  }
}
function drSpawnKit() {
  const roads = FDM.nodes.filter(n => n[2] === 'g' && !n[3] && FDM.roads.some(r => inRect(n[0], n[1], r)) && !DRG.obst.some(o => drBoxHits(o, [n[0], n[1], n[0], n[1]], 50)));
  for (let i = 0; i < 20; i++) { const n = roads[(Math.random() * roads.length) | 0]; if (player && Math.hypot(n[0] - player.x, n[1] - player.y) < 500) continue; if (inRect(n[0], n[1], DR_DEPOT.zone)) continue; DR.kitsOn.push({ x: n[0], y: n[1], t: 0 }); return; }
}
function drSettle(why) { // pay for deliveries and new stars, charge for what's still broken (never more than you have)
  if (DR.phase === 'over' || (DR.res && DR.res.why)) return;
  const done = why === 'done'; if (!done) DR.phase = 'over'; DR.end = why;
  const L = DR.wave, spec = DR.spec, missing = player ? player.lost : 0, prev = DR.stars[L] || [0, 0];
  const stars = done ? drStarsFor(DR.final, spec.best) : 0, newStars = Math.max(0, stars - prev[0]), starGP = newStars * DRC.starPay;
  const earn = DR.earn + starGP, bill = missing * DRC.partCost, avail = GAR.gp + earn, charge = Math.min(bill, avail), old = GAR.gp;
  GAR.gp = avail - charge; garSave(); try { renderHubGarage(); } catch (e) {}                      // one currency: delivery pays into Garage Points
  for (const k in DR.runPaid) DR.paid[k] = (DR.paid[k] | 0) + DR.runPaid[k]; DR.runPaid = {}; lsSet('scrapArenaDeliveryPaid', DR.paid);
  const pb = done && (!prev[1] || DR.final < prev[1]);
  if (done) { DR.stars[L] = [Math.max(prev[0], stars), pb ? Math.round(DR.final * 10) / 10 : prev[1]]; lsSet('scrapArenaDeliveryStars', DR.stars); }
  if (done && stars) {   // at least 1 star clears the level
    if (L > DR.best.w || (L === DR.best.w && DR.done > DR.best.p)) { DR.best = { w: Math.max(L, DR.best.w), p: DR.done }; lsSet('scrapArenaDeliveryBest', DR.best); }
    DR.top = Math.max(DR.top, L + 1); lsSet('scrapArenaDeliveryTop', DR.top); }
  DR.sel = L; lsSet('scrapArenaDeliveryRetry', DR.sel);          // Retry replays this level; Next goes on
  DR.res = { why, level: L, done, time: DR.final, best: spec.best, stars, prevStars: prev[0], newStars, starGP, pb, prevBest: prev[1], pk: DR.done, n: DR.pk.length, cancel: DR.cancelled ? DR.cancelled.sym + (DR.pk.indexOf(DR.cancelled) + 1) : '', earn, missing, bill, charge, old, bank: GAR.gp, kits: DR.kits, fines: DR.fines, busts: DR.busts, peds: DR.peds };
  const res = DR.res; setTimeout(() => { if (DR.res === res && drOn() && state === 'play') drOver(); }, why === 'wreck' ? 1400 : done || why === 'cancel' ? 1900 : 700);   // a newer run cancels it
}
function drOver() {
  if (DR.phase === 'done') DR.phase = 'over';
  state = 'over'; paused = false; $('pauseMenu').classList.add('hidden'); document.body.classList.remove('dr'); document.body.classList.add('modeDone'); VIEW_K = 1; resize(); $('drHud').classList.add('hidden');
  const r = DR.res; if (!r) return;
  $('overlay').querySelector('#card h1').innerHTML = r.why === 'wreck' ? 'CAR <span>WRECKED</span>' : r.why === 'cancel' ? 'ORDER <span>CANCELLED</span>' : r.done ? (r.stars ? 'LEVEL ' + r.level + ' <span>DONE</span>' : 'DELIVERED <span>LATE</span>') : 'SHIFT <span>OVER</span>';
  const row = (k, v, cls) => '<div class="drRow' + (cls ? ' ' + cls : '') + '"><span>' + k + '</span><b>' + v + '</b></div>';
  const head = r.done ? '<div class="drStars">' + [1, 2, 3].map(i => '<i class="' + (i <= r.stars ? 'on' : '') + '" style="animation-delay:' + (i * .18) + 's">★</i>').join('') + '</div>' +
    '<div class="drTimeBig">' + drFmt(r.time) + (r.pb && r.stars ? ' <em>' + (r.prevBest ? 'NEW BEST' : 'FIRST CLEAR') + '</em>' : '') + '</div>' +
    '<div class="drTargets">' + [3, 2, 1].map(n => '<span class="' + (r.stars >= n ? 'got' : '') + '">' + '★'.repeat(n) + ' ' + drFmt(drGoal(r.best, n)) + '</span>').join('') + '<span>Dart ' + drFmt(r.best) + '</span></div>' + (r.stars ? '' : '<div class="drTimeBig dim" style="font-size:13px">Beat ' + drFmt(drGoal(r.best, 1)) + ' for 1 star to unlock level ' + (r.level + 1) + '</div>')
    : '<div class="drTimeBig dim">' + (r.why === 'cancel' ? '😡 Customer ' + r.cancel + ' gave up · ' : '') + r.pk + ' of ' + r.n + ' delivered</div>';
  $('final').innerHTML = head + '<div class="drRes">' +
    (r.fines ? row('Penalties', (r.peds ? r.peds + ' pedestrian' + (r.peds === 1 ? '' : 's') : '') + (r.peds && r.busts ? ' · ' : '') + (r.busts ? r.busts + ' pulled over' : '') + ' · +' + r.fines.toFixed(1) + ' s', 'minus') : '') +
    row('Packages delivered', r.pk + ' · +' + (r.earn - r.starGP) + ' GP', 'plus') + (r.starGP ? row('New stars', '+' + r.newStars + ' ★ · +' + r.starGP + ' GP', 'plus') : '') + (r.kits ? row('Repair kits picked up', r.kits) : '') +
    (r.missing ? row('Repairs at the depot', r.missing + ' part' + (r.missing === 1 ? '' : 's') + ' · −' + r.charge + ' GP' + (r.charge < r.bill ? ' <small>(capped at ' + (r.old + r.earn) + ')</small>' : ''), 'minus') : '') +
    row('🔩 Garage Points', r.old + ' → <b>' + r.bank + '</b>', 'bank') + '</div>';
  $('card').classList.add('over', 'noBoard'); $('card').classList.remove('teamRes', 'spBomb'); $('banner').classList.remove('show'); netResUi(false);
  showAgain('delivery', 'Delivery · level ' + r.level);
  $('overlay').classList.remove('hidden'); renderHub();
}
function drLeave() { document.body.classList.remove('dr', 'modeDone'); $('drHud').classList.add('hidden'); if (typeof drHazStop === 'function') drHazStop(); if (DR.phase !== 'over') DR.phase = 'idle'; if (drOn()) { VIEW_K = 1; resize(); } }

