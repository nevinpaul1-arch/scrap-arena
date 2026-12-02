/* ---------- motor clubs: original badges drawn as SVG (used in menus, lobby and painted on the cars) ---------- */
const CLUBS = [
  { id: 'reapers', name: 'Rust Reapers', motto: 'Nothing leaves in one piece', c1: '#e5383b', c2: '#1b0b0d', c3: '#ffd6cc', shape: 'shield', icon: 'skull', vibe: 'Pure wreckers. If it moves, it loses a door.' },
  { id: 'vipers', name: 'Neon Vipers', motto: 'Strike first, strike twice', c1: '#2ef28c', c2: '#071a12', c3: '#ff4fd8', shape: 'hex', icon: 'snake', vibe: 'Quick, slippery and always going sideways.' },
  { id: 'bulls', name: 'Iron Bulls', motto: 'Head down, foot down', c1: '#ff8c1a', c2: '#191b20', c3: '#d8dde6', shape: 'gear', icon: 'bull', vibe: 'Heavy metal. They ram first and ask later.' },
  { id: 'owls', name: 'Night Owls', motto: 'We own the dark', c1: '#9d6bff', c2: '#120b26', c3: '#f1e6ff', shape: 'diamond', icon: 'owl', vibe: 'Patient hunters. Never seen until the hit lands.' },
  { id: 'kings', name: 'Desert Kings', motto: 'Sand in the gears, gold in the trunk', c1: '#f5c242', c2: '#2a1c06', c3: '#fff3cf', shape: 'sun', icon: 'crown', vibe: 'Showboats with the trophies to back it up.' },
  { id: 'wolves', name: 'Frost Wolves', motto: 'Hunt as a pack', c1: '#5cc8ff', c2: '#06182a', c3: '#ffffff', shape: 'shield2', icon: 'wolf', vibe: 'Team players. Bomb Run is their kind of night.' }
];
const CLUB_BY = Object.fromEntries(CLUBS.map(c => [c.id, c]));
function clubShape(k) {
  const pts = (n, r1, r2, off) => Array.from({ length: n * 2 }, (_, i) => { const a = i / (n * 2) * 6.283 + (off || 0), r = i % 2 ? r2 : r1; return (50 + Math.cos(a) * r).toFixed(1) + ' ' + (50 + Math.sin(a) * r).toFixed(1); }).join(' L');
  if (k === 'shield') return 'M50 4 L91 17 V48 C91 73 72 89 50 97 C28 89 9 73 9 48 V17 Z';
  if (k === 'shield2') return 'M50 3 L88 12 L92 50 C90 74 70 90 50 98 C30 90 10 74 8 50 L12 12 Z';
  if (k === 'hex') return 'M50 3 L91 26 V74 L50 97 L9 74 V26 Z';
  if (k === 'diamond') return 'M50 2 Q56 2 60 6 L94 40 Q98 46 94 52 L60 94 Q50 102 40 94 L6 52 Q2 46 6 40 L40 6 Q44 2 50 2 Z';
  if (k === 'gear') { let d = ''; for (let i = 0; i < 12; i++) { const a0 = i / 12 * 6.283, a1 = a0 + .18, a2 = a0 + .34, a3 = a0 + .52; const p = (a, r) => (50 + Math.cos(a) * r).toFixed(1) + ' ' + (50 + Math.sin(a) * r).toFixed(1); d += (i ? 'L' : 'M') + p(a0, 41) + ' L' + p(a1, 48) + ' L' + p(a2, 48) + ' L' + p(a3, 41) + ' '; } return d + 'Z'; }
  if (k === 'sun') return 'M' + pts(16, 48, 39, -Math.PI / 2) + ' Z';
  return 'M50 4 A46 46 0 1 1 49.9 4 Z';
}
function clubIcon(k, c1, c2, c3) {
  if (k === 'skull') return '<g stroke="' + c3 + '" stroke-width="5" stroke-linecap="round"><path d="M24 74 L76 30"/><path d="M24 30 L76 74"/></g><circle cx="22" cy="76" r="5" fill="' + c3 + '"/><circle cx="78" cy="28" r="5" fill="' + c3 + '"/><circle cx="22" cy="28" r="5" fill="' + c3 + '"/><circle cx="78" cy="76" r="5" fill="' + c3 + '"/>' +
    '<path d="M50 22 C66 22 74 33 74 45 C74 54 69 59 64 61 V69 Q64 73 60 73 H40 Q36 73 36 69 V61 C31 59 26 54 26 45 C26 33 34 22 50 22 Z" fill="' + c1 + '" stroke="' + c2 + '" stroke-width="2.5"/>' +
    '<ellipse cx="40.5" cy="46" rx="7" ry="7.5" fill="' + c2 + '"/><ellipse cx="59.5" cy="46" rx="7" ry="7.5" fill="' + c2 + '"/><path d="M50 52 L46 59 H54 Z" fill="' + c2 + '"/><path d="M43 64 V72 M50 64 V72 M57 64 V72" stroke="' + c2 + '" stroke-width="2.4"/>';
  if (k === 'snake') return '<path d="M30 78 C26 60 70 64 70 46 C70 32 54 26 44 32" fill="none" stroke="' + c2 + '" stroke-width="15" stroke-linecap="round"/><path d="M30 78 C26 60 70 64 70 46 C70 32 54 26 44 32" fill="none" stroke="' + c1 + '" stroke-width="10" stroke-linecap="round"/>' +
    '<path d="M30 78 C26 60 70 64 70 46 C70 32 54 26 44 32" fill="none" stroke="' + c3 + '" stroke-width="2" stroke-dasharray="3 7" stroke-linecap="round"/>' +
    '<path d="M46 22 C34 20 26 28 28 36 C30 43 40 44 48 38 C54 33 54 24 46 22 Z" fill="' + c1 + '" stroke="' + c2 + '" stroke-width="2.5"/><circle cx="36" cy="31" r="2.6" fill="' + c2 + '"/><path d="M27 35 L18 38 M18 38 L14 35 M18 38 L15 42" stroke="' + c3 + '" stroke-width="2.2" stroke-linecap="round"/>';
  if (k === 'bull') return '<path d="M30 40 C18 38 12 28 12 18 C20 28 28 30 38 30 Z" fill="' + c3 + '" stroke="' + c2 + '" stroke-width="2.5"/><path d="M70 40 C82 38 88 28 88 18 C80 28 72 30 62 30 Z" fill="' + c3 + '" stroke="' + c2 + '" stroke-width="2.5"/>' +
    '<path d="M32 30 H68 Q74 30 72 38 L64 70 Q60 82 50 82 Q40 82 36 70 L28 38 Q26 30 32 30 Z" fill="' + c1 + '" stroke="' + c2 + '" stroke-width="2.5"/><path d="M36 44 L45 48 M64 44 L55 48" stroke="' + c2 + '" stroke-width="4" stroke-linecap="round"/>' +
    '<ellipse cx="50" cy="70" rx="11" ry="7" fill="' + c2 + '" opacity=".55"/><circle cx="45" cy="69" r="2" fill="' + c3 + '"/><circle cx="55" cy="69" r="2" fill="' + c3 + '"/><circle cx="50" cy="79" r="5.5" fill="none" stroke="' + c3 + '" stroke-width="2.4"/>';
  if (k === 'owl') return '<path d="M26 30 L32 14 L42 28 Z M74 30 L68 14 L58 28 Z" fill="' + c1 + '" stroke="' + c2 + '" stroke-width="2.5" stroke-linejoin="round"/><path d="M50 24 C70 24 78 38 78 54 C78 72 64 84 50 84 C36 84 22 72 22 54 C22 38 30 24 50 24 Z" fill="' + c1 + '" stroke="' + c2 + '" stroke-width="2.5"/>' +
    '<circle cx="38" cy="48" r="11" fill="' + c3 + '" stroke="' + c2 + '" stroke-width="2.5"/><circle cx="62" cy="48" r="11" fill="' + c3 + '" stroke="' + c2 + '" stroke-width="2.5"/><circle cx="39" cy="49" r="5" fill="' + c2 + '"/><circle cx="61" cy="49" r="5" fill="' + c2 + '"/><circle cx="41" cy="47" r="1.6" fill="' + c3 + '"/><circle cx="63" cy="47" r="1.6" fill="' + c3 + '"/>' +
    '<path d="M28 36 L48 42 M72 36 L52 42" stroke="' + c2 + '" stroke-width="3.5" stroke-linecap="round"/><path d="M50 56 L45 64 L50 70 L55 64 Z" fill="' + c3 + '" stroke="' + c2 + '" stroke-width="2"/><path d="M36 74 Q50 80 64 74" stroke="' + c2 + '" stroke-width="2" fill="none" opacity=".6"/>';
  if (k === 'crown') return '<path d="M22 70 L17 34 L35 49 L50 24 L65 49 L83 34 L78 70 Z" fill="' + c1 + '" stroke="' + c2 + '" stroke-width="3" stroke-linejoin="round"/><rect x="21" y="68" width="58" height="11" rx="3" fill="' + c1 + '" stroke="' + c2 + '" stroke-width="3"/>' +
    '<circle cx="17" cy="32" r="4" fill="' + c3 + '" stroke="' + c2 + '" stroke-width="2"/><circle cx="50" cy="21" r="4.5" fill="' + c3 + '" stroke="' + c2 + '" stroke-width="2"/><circle cx="83" cy="32" r="4" fill="' + c3 + '" stroke="' + c2 + '" stroke-width="2"/>' +
    '<circle cx="35" cy="73.5" r="2.6" fill="' + c2 + '"/><circle cx="50" cy="73.5" r="3" fill="#e5383b"/><circle cx="65" cy="73.5" r="2.6" fill="' + c2 + '"/><path d="M33 60 L50 40 L67 60" fill="none" stroke="' + c3 + '" stroke-width="2.5" opacity=".7"/>';
  if (k === 'wolf') return '<path d="M50 86 L33 66 L24 22 L41 38 L50 34 L59 38 L76 22 L67 66 Z" fill="' + c1 + '" stroke="' + c2 + '" stroke-width="3" stroke-linejoin="round"/><path d="M29 30 L38 40 L31 44 Z M71 30 L62 40 L69 44 Z" fill="' + c2 + '" opacity=".5"/>' +
    '<path d="M35 52 L46 55 L37 58 Z M65 52 L54 55 L63 58 Z" fill="' + c3 + '" stroke="' + c2 + '" stroke-width="1.5"/><path d="M42 64 L50 84 L58 64 Q50 60 42 64 Z" fill="' + c3 + '" stroke="' + c2 + '" stroke-width="2"/><path d="M46 71 L50 76 L54 71 Z" fill="' + c2 + '"/>' +
    '<path d="M44 42 L50 50 L56 42" fill="none" stroke="' + c2 + '" stroke-width="2" opacity=".7"/>';
  return '';
}
function clubBadgeSvg(id, opt) {
  const c = CLUB_BY[id]; if (!c) return '';
  const o = opt || {}, gold = o.champ ? '#ffd23f' : null, d = clubShape(c.shape);
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="-6 -6 112 112">' +
    '<defs><linearGradient id="g' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + c.c2 + '"/><stop offset="1" stop-color="#000"/></linearGradient>' +
    '<linearGradient id="s' + id + '" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".35"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>' +
    (gold ? '<path d="' + d + '" transform="translate(50 50) scale(1.1) translate(-50 -50)" fill="none" stroke="' + gold + '" stroke-width="5"/>' : '') +
    '<path d="' + d + '" fill="url(#g' + id + ')" stroke="' + (o.chrome ? '#e8edf3' : c.c1) + '" stroke-width="6" stroke-linejoin="round"/>' +
    '<path d="' + d + '" transform="translate(50 50) scale(.84) translate(-50 -50)" fill="none" stroke="' + c.c1 + '" stroke-opacity=".45" stroke-width="2"/>' +
    '<g transform="translate(50 50) scale(.88) translate(-50 -50)">' + clubIcon(c.icon, c.c1, c.c2, c.c3) + '</g>' +
    '<path d="' + d + '" fill="url(#s' + id + ')"/></svg>';
}
const CLUB_URL = {}, CLUB_IMG = {};
// mod and daily-modifier artwork as <img>, emoji as fallback
function ico(kind, m, cls) { const u = m && ASSET && ASSET.icon && ASSET.icon[kind] && ASSET.icon[kind][m.id]; return u ? '<img class="aIco' + (cls ? ' ' + cls : '') + '" src="' + u + '" alt="">' : (m ? m.icon : ''); }
function clubBadgeUrl(id, opt) { const art = ASSET && ASSET.icon && ASSET.icon.club && ASSET.icon.club[id]; if (art) return art[(opt && opt.champ ? 'C' : '') + (opt && opt.chrome ? 'R' : '')] || art['']; const k = id + (opt && opt.champ ? 'C' : '') + (opt && opt.chrome ? 'R' : ''); if (!CLUB_URL[k]) CLUB_URL[k] = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(clubBadgeSvg(id, opt)); return CLUB_URL[k]; }
function clubImg(id, rk) { // canvas copy for painting onto cars (Enforcer+ chrome, President champion)
  if (!CLUB_BY[id]) return null; const v = rk >= 5 ? 'CR' : rk >= 3 ? 'R' : '', key = id + v; if (CLUB_IMG[key]) return CLUB_IMG[key].ok ? CLUB_IMG[key].cv : null;
  const im = new Image(), rec = CLUB_IMG[key] = { ok: false, cv: null };
  im.onload = () => { const cv = document.createElement('canvas'); cv.width = cv.height = 64; cv.getContext('2d').drawImage(im, 0, 0, 64, 64); rec.cv = cv; rec.ok = true; };
  im.src = clubBadgeUrl(id, { champ: v === 'CR', chrome: !!v }); return null;
}
/* club membership, ranks, weekly events and points (saved in this browser; standings shared through the server when it has them) */
const CLUB_KEY = 'scrapArenaClub';
const CLUB_RANKS = [['Prospect', 0], ['Member', 300], ['Road Captain', 1500], ['Enforcer', 5000], ['Vice President', 12000], ['President', 25000]];
// what each club level gives you: a one-time Garage Points reward plus perks that stay while you're in that club
const CLUB_LV = [
  { icon: '🔰', gp: 0, perks: ['Club badge on your roof and hood', 'Club name on your profile and in Players'], gear: '' },
  { icon: '🎖️', gp: 150, perks: ['Club colours paint job for your car'], gear: 'Club bandana' },
  { icon: '🛣️', gp: 300, perks: ['+5% club points from every game'], gear: '' },
  { icon: '🛡️', gp: 500, perks: ['Chrome club badge on your car (everyone sees it)', '+5% club points'], gear: 'Club helmet' },
  { icon: '⭐', gp: 800, perks: ['★ Gold star on your name in online matches', '+10% club points'], gear: '' },
  { icon: '👑', gp: 1500, perks: ['Champion club badge on your car', '+15% club points'], gear: 'Club jacket' }
];
const CLUB_BONUS = [0, 0, .05, .05, .10, .15];
const CLUB_EVENTS = [
  { id: 'bomb', icon: '💣', name: 'Bomb Squad', desc: 'Bases you blow up earn 3× club points', mult: { plants: 3 } },
  { id: 'wreck', icon: '💥', name: 'Wrecking Week', desc: 'Every KO earns 2× club points', mult: { kos: 2 } },
  { id: 'haul', icon: '🛣️', name: 'Long Haul', desc: 'Waves and Daily scores earn 2× club points', mult: { run: 2 } },
  { id: 'clash', icon: '⚔️', name: 'Club Clash', desc: 'Team wins earn 3× club points', mult: { win: 3 } },
  { id: 'boss', icon: '👑', name: 'Boss Hunt', desc: 'Each boss you wreck earns +150 club points', mult: { boss: 1 } }
];
const CLUB_GOAL = 25000; // weekly club target: hit it and every member's badge goes chrome for the week
const WEEK0 = Date.UTC(2024, 0, 1, 5); // a Monday, midnight Toronto
const clubWeek = (t = Date.now()) => Math.floor((t - WEEK0) / (7 * 864e5));
const weekEndsIn = () => WEEK0 + (clubWeek() + 1) * 7 * 864e5 - Date.now();
const clubEvent = (w = clubWeek()) => CLUB_EVENTS[((w % CLUB_EVENTS.length) + CLUB_EVENTS.length) % CLUB_EVENTS.length];
let CLUB = lsGet(CLUB_KEY, null) || { id: '', since: 0, life: {}, week: { w: 0, pts: 0 }, pend: 0, hist: [] };
if (!CLUB.life) CLUB.life = {}; if (!CLUB.week) CLUB.week = { w: 0, pts: 0 }; if (!CLUB.hist) CLUB.hist = [];
const myClubId = () => (CLUB_BY[CLUB.id] ? CLUB.id : '');
const myClubPts = () => CLUB.life[CLUB.id] || 0;
function clubRank(p) { let r = 0; for (let i = 0; i < CLUB_RANKS.length; i++) if (p >= CLUB_RANKS[i][1]) r = i; const nx = CLUB_RANKS[r + 1]; return { i: r, name: CLUB_RANKS[r][0], next: nx ? nx[0] : null, need: nx ? nx[1] : null, from: CLUB_RANKS[r][1], k: nx ? (p - CLUB_RANKS[r][1]) / (nx[1] - CLUB_RANKS[r][1]) : 1 }; }
function clubSave() { lsSet(CLUB_KEY, CLUB); }
function weekPts() { return CLUB.week.w === clubWeek() ? CLUB.week.pts : 0; }
function joinClub(id) {
  if (!CLUB_BY[id] || id === CLUB.id) return;
  CLUB.id = id; CLUB.since = Date.now(); if (CLUB.week.w !== clubWeek() || CLUB.week.club !== id) CLUB.week = { w: clubWeek(), pts: 0, club: id };
  clubSave(); SFX.cheer && SFX.cheer(.8); clubPush(0); renderClubAll();
  if (NET.role === 'guest') netSend({ club: id, crank: myClubRank() }); else if (NET.role === 'host') vsSync();
  for (const c of cars) if (c === player) { c.club = id; c._key = ''; }
}
// points for a finished game. kind: waves | daily | bomb | versus | coop
function clubPoints(kind, st) {
  const ev = clubEvent(), m = ev.mult, br = {};
  if (st.run) br.run = Math.round(st.run * (m.run || 1));
  if (st.kos) br.kos = Math.round(st.kos * (kind === 'bomb' ? 8 : 10) * (m.kos || 1));
  if (st.plants) br.plants = Math.round(st.plants * (kind === 'bomb' ? 60 : 80) * (m.plants || 1));
  if (st.stops) br.stops = st.stops * 25;
  if (st.win) br.win = Math.round((kind === 'bomb' ? 80 : 120) * (m.win || 1));
  if (st.boss && m.boss) br.boss = st.boss * 150;
  const pts = Math.min(3000, Object.values(br).reduce((a2, b2) => a2 + b2, 0));
  return { pts, br, ev };
}
function clubAddPts(pts) {
  if (!myClubId() || !(pts > 0)) return 0;
  pts = Math.round(pts * (1 + CLUB_BONUS[clubRank(myClubPts()).i])); // rank perk
  CLUB.life[CLUB.id] = (CLUB.life[CLUB.id] || 0) + pts;
  if (CLUB.week.w !== clubWeek() || CLUB.week.club !== CLUB.id) CLUB.week = { w: clubWeek(), pts: 0, club: CLUB.id };
  CLUB.week.pts += pts; CLUB.pend = (CLUB.pend || 0) + pts;
  clubSave(); clubPush(); setTimeout(clubClaim, 50); if (player) player.crank = myClubRank();
  return pts;
}
const myClubRank = () => myClubId() ? clubRank(myClubPts()).i : -1;
function clubClaim() { // one-time Garage Points for every level reached (also credits levels reached before this existed)
  if (typeof gpGive !== 'function' || devRun) return; CLUB.claim = CLUB.claim || {}; let hit = false;
  for (const id in CLUB.life) { if (!CLUB_BY[id]) continue; const r = clubRank(CLUB.life[id]).i; for (let i = (CLUB.claim[id] | 0) + 1; i <= r; i++) { if (CLUB_LV[i].gp) gpGive(CLUB_LV[i].gp, CLUB_RANKS[i][0] + ' · ' + CLUB_BY[id].name, CLUB_LV[i].icon); CLUB.claim[id] = i; hit = true; } }
  if (hit) clubSave();
}
// award from a team results payload (online versus / co-op / single-player Bomb Run)
function clubAward(r, sp) {
  if (!myClubId() || devRun || DEV.bombRun) return null;
  const me = r.players.find(p => p[5] === PID); if (!me) return null;
  let st;
  if (r.mode === 'versus' && r.vs) st = { kos: me[3], plants: me[10] || 0, stops: me[11] || 0, win: r.vs.winner === me[6] ? 1 : 0 };
  else st = { run: Math.floor((r.score || 0) / 15), kos: me[3] };
  const res = clubPoints(r.vs && r.vs.kind === 'bomb' ? 'bomb' : r.mode, st);
  if (sp && r.vs && r.vs.kind === 'bomb') res.pts = Math.round(res.pts * .6); // bots are easier than people
  const before = myClubPts(); res.pts = clubAddPts(res.pts); res.rankUp = clubRank(myClubPts()).i > clubRank(before).i ? clubRank(myClubPts()).name : null;
  return res;
}
function clubAwardRun(kind, sc, kos, boss) { // single-player Waves / Daily
  if (!myClubId() || devRun) return null;
  const res = clubPoints(kind, { run: Math.floor(sc / 20), kos: 0, boss: boss || 0 });
  const before = myClubPts(); res.pts = clubAddPts(res.pts); res.rankUp = clubRank(myClubPts()).i > clubRank(before).i ? clubRank(myClubPts()).name : null;
  return res;
}
function clubAwardHtml(res) {
  if (!myClubId()) return '<button type="button" class="clubAward none" onclick="window.__openClub && window.__openClub()"><span style="font-size:20px">🏁</span><div><b>Join a motor club</b><br><small>earn club points from every game ›</small></div></button>';
  if (!res || !res.pts) return '';
  const c = CLUB_BY[CLUB.id];
  return '<div class="clubAward" style="--cc:' + c.c1 + '"><img src="' + clubBadgeUrl(c.id) + '" alt=""><div><b>+' + res.pts + ' club points</b> for ' + esc(c.name) + (res.ev && Object.keys(res.br).some(k => res.ev.mult[k]) ? ' <em>' + res.ev.icon + ' ' + res.ev.name + ' bonus</em>' : '') + (res.rankUp ? '<br><span class="up">⬆ Promoted to ' + res.rankUp + '!</span>' : '') + '</div></div>';
}
// ---- server: weekly standings (falls back to this browser's own numbers when offline) ----
let CLUB_BOARD = null, clubBoardAt = 0;
async function clubPush(extra) {
  if (!myClubId() || !CLUB.pend) return;
  const pts = CLUB.pend; CLUB.pend = 0; clubSave();
  try {
    const r = await fetch((API || location.origin) + '/api/club/add', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ pid: PID, club: CLUB.id, pts, name: pname, week: clubWeek() }) });
    if (!r.ok) throw 0; const d = await r.json(); if (d && d.clubs) { CLUB_BOARD = d; clubBoardAt = Date.now(); renderClubAll(); }
  } catch (e) { CLUB.pend = (CLUB.pend || 0) + pts; clubSave(); }
}
async function clubLoad(force) {
  if (!force && Date.now() - clubBoardAt < 60000) return;
  clubBoardAt = Date.now();
  try {
    const r = await fetch((API || location.origin) + '/api/club/board?week=' + clubWeek() + '&pid=' + PID + '&club=' + (CLUB.id || ''));
    if (!r.ok) throw 0; const d = await r.json(); if (d && d.clubs) { CLUB_BOARD = d; if (CLUB.pend) clubPush(); renderClubAll(); }
  } catch (e) { CLUB_BOARD = null; renderClubAll(); }
}
function clubStandings() { // [{id, pts, members}] sorted
  const base = CLUBS.map(c => ({ id: c.id, pts: 0, members: 0 }));
  if (CLUB_BOARD && CLUB_BOARD.clubs) for (const r of CLUB_BOARD.clubs) { const b = base.find(x => x.id === r.club); if (b) { b.pts = r.pts | 0; b.members = r.members | 0; } }
  else { const me = base.find(x => x.id === CLUB.id); if (me) { me.pts = weekPts(); me.members = 1; } }
  return base.sort((a2, b2) => b2.pts - a2.pts);
}
const champClub = () => (CLUB_BOARD && CLUB_BOARD.last) || '';
function badgeFor(id, big) { return clubBadgeUrl(id, { champ: champClub() === id, chrome: big && clubStandings().find(x => x.id === id)?.pts >= CLUB_GOAL }); }
// ---- the club sheet ----
let clubView = '', clubTab = 'club';
function fmtLeft(ms) { const h = Math.floor(ms / 36e5), d = Math.floor(h / 24); return d ? d + 'd ' + (h % 24) + 'h' : h + 'h ' + Math.floor(ms / 6e4) % 60 + 'm'; }
function renderClubSheet() {
  const el = $('clubBody'); if (!el) return;
  const id = myClubId(), ev = clubEvent(), st = clubStandings(), online = !!(CLUB_BOARD && CLUB_BOARD.clubs);
  const top = Math.max(1, ...st.map(x => x.pts));
  const evCard = '<div class="clEvent"><span class="ei">' + ev.icon + '</span><div><small>THIS WEEK\'S CLUB EVENT · ends in ' + fmtLeft(weekEndsIn()) + '</small><b>' + ev.name + '</b><p>' + ev.desc + '. Top club at the end of the week gets the 🏆 gold ring on its badge; any club that reaches ' + CLUB_GOAL.toLocaleString() + ' points goes chrome.</p></div></div>';
  const stand = '<div class="clStand"><h4>WEEKLY STANDINGS ' + (online ? '' : '<small>· offline: only your points shown</small>') + '</h4>' + st.map((x, i) => { const c = CLUB_BY[x.id]; return '<div class="clRow' + (x.id === id ? ' mine' : '') + '"><span class="pos">' + (i + 1) + '</span><img src="' + badgeFor(x.id) + '" alt=""><span class="nm">' + c.name + (champClub() === x.id ? ' 🏆' : '') + '</span><div class="bar"><b style="width:' + Math.max(2, x.pts / top * 100) + '%;background:' + c.c1 + '"></b></div><span class="pt">' + x.pts.toLocaleString() + (x.members ? '<small>' + x.members + ' 👤</small>' : '') + '</span></div>'; }).join('') + '</div>';
  const soon = '<div class="clSoon"><span class="si">🔒</span><div><small>COMING SOON</small><b>CLUB CHALLENGES</b><p>Weekly club-vs-club challenges with club-only rewards. Your club points will count towards them, so keep earning.</p></div></div>';
  const h2 = $('clubSheet').querySelector('h2'); if (h2) h2.style.display = (!id || clubView === 'pick') ? '' : 'none';
  if (!id || clubView === 'pick') {
    el.innerHTML = '<p class="clIntro">' + (id ? 'Switching moves you to a new club. Your rank starts again there; points you already earned stay with ' + CLUB_BY[id].name + '.' : 'Pick a motor club. Its badge goes on your roof and hood, and every game you play earns points for your club. Clubs race each other in a new event every week.') + '</p>' +
      '<div class="clPick">' + CLUBS.map(c => '<button class="clCard' + (c.id === id ? ' on' : '') + '" data-join="' + c.id + '" style="--cc:' + c.c1 + '"><img src="' + badgeFor(c.id, true) + '" alt=""><b>' + c.name + '</b><em>"' + c.motto + '"</em><small>' + c.vibe + '</small><span class="go">' + (c.id === id ? 'YOUR CLUB' : (CLUB.life[c.id] ? 'REJOIN · ' + clubRank(CLUB.life[c.id]).name : 'JOIN')) + '</span></button>').join('') + '</div>' + (id ? '<button class="clBack" data-cv="">← Back to ' + CLUB_BY[id].name + '</button>' : '') + evCard;
    return;
  }
  const c = CLUB_BY[id], p = myClubPts(), rk = clubRank(p), mine = st.find(x => x.id === id) || { pts: 0 };
  if (clubTab !== 'crew') clubTab = 'club';
  const keep = $('cqChatIn') ? { v: $('cqChatIn').value, f: document.activeElement === $('cqChatIn') } : null;
  const head = '<div class="cqTop" style="--cc:' + c.c1 + '"><img src="' + badgeFor(id, true) + '" alt=""><div class="t"><h3>' + c.name + '</h3>' +
    '<div class="rk"><b>' + CLUB_LV[rk.i].icon + ' ' + rk.name + '</b><span>' + (rk.next ? (rk.need - p).toLocaleString() + ' to ' + rk.next : 'top level') + '</span></div><div class="rbar"><b style="width:' + (rk.k * 100).toFixed(1) + '%"></b></div></div>' +
    '<div class="nums"><span><b>' + p.toLocaleString() + '</b>my pts</span><span><b>' + weekPts().toLocaleString() + '</b>my week</span></div>' +
    '<div id="cqTabs"><button data-cq="club" class="' + (clubTab === 'club' ? 'on' : '') + '">🏁 CLUB</button><button data-cq="crew" class="' + (clubTab === 'crew' ? 'on' : '') + '">💬 CREW' + (CH.unread.c && clubTab !== 'crew' ? ' <em>' + CH.unread.c + '</em>' : '') + '</button></div></div>';
  let body = '';
  if (clubTab === 'club') {
    const sel = clubLvSel == null ? Math.min(CLUB_RANKS.length - 1, rk.i + 1) : clubLvSel, L = CLUB_LV[sel], need = CLUB_RANKS[sel][1];
    const pips = '<div class="cqPips">' + CLUB_RANKS.map(([n], i) => '<button data-cqlv="' + i + '" class="' + (rk.i >= i ? 'done ' : '') + (i === sel ? 'sel' : '') + '"><i>' + (rk.i >= i ? CLUB_LV[i].icon : '🔒') + '</i><small>' + n + '</small></button>').join('') + '</div>' +
      '<div class="cqPipInfo"><b>' + CLUB_RANKS[sel][0] + '</b> <small>' + (rk.i >= sel ? '✓ unlocked' : need.toLocaleString() + ' pts') + '</small> ' + (L.gp ? '<span class="gpR">🔩 +' + L.gp + '</span>' : '') + L.perks.map(t => '<span>' + t + '</span>').join('') + (L.gear ? '<span>🧢 ' + L.gear + '</span>' : '') + '</div>';
    body = '<div class="cqGrid"><div class="cqL">' +
      '<div class="cqGoal"><small>CLUB GOAL · chrome badges</small><div class="gbar"><b style="width:' + Math.min(100, mine.pts / CLUB_GOAL * 100).toFixed(1) + '%;background:' + c.c1 + '"></b><span>' + mine.pts.toLocaleString() + ' / ' + CLUB_GOAL.toLocaleString() + (mine.pts >= CLUB_GOAL ? ' ✨' : '') + '</span></div></div>' +
      '<div class="cqEv"><span>' + ev.icon + '</span><div><b>' + ev.name + '</b><small>' + ev.desc + ' · ends ' + fmtLeft(weekEndsIn()) + '</small></div></div>' +
      '<h4 class="cqH">LEVELS</h4>' + pips +
      '<p class="cqEarn">Earn: 💣 base 60–80 · 💥 KO 8–10 · 🛑 stop carrier 25 · 🏆 win 80–120 · 🛣️ 1 per 20 score' + (CLUB_BONUS[rk.i] ? ' · <b>+' + Math.round(CLUB_BONUS[rk.i] * 100) + '% level bonus</b>' : '') + '</p>' +
      '</div><div class="cqR"><h4 class="cqH">THIS WEEK ' + (online ? '' : '<small>offline</small>') + '</h4>' +
      st.map((x, i) => { const cc = CLUB_BY[x.id]; return '<div class="cqS' + (x.id === id ? ' mine' : '') + '"><span class="pos">' + (i + 1) + '</span><img src="' + badgeFor(x.id) + '" alt=""><span class="nm">' + cc.name + (champClub() === x.id ? ' 🏆' : '') + '</span><span class="pt">' + x.pts.toLocaleString() + '</span><i style="width:' + Math.max(2, x.pts / top * 100) + '%;background:' + cc.c1 + '"></i></div>'; }).join('') +
      '<button class="clSwitch" data-cv="pick">Switch club</button></div></div>';
  } else {
    const mem = (PL.players || []).filter(q => q.club === id).sort((x, y) => (y.on - x.on) || y.cpts - x.cpts), topM = (CLUB_BOARD && CLUB_BOARD.top) || [];
    body = '<div class="cqGrid crew"><div class="cqL"><h4 class="cqH">MEMBERS · ' + mem.filter(q => q.on).length + ' ONLINE</h4>' +
      (mem.length ? '<div class="plList">' + mem.map(plRow).join('') + '</div>' : '<p class="gNote">' + (PL.at ? 'No other members seen this week. Invite friends to ' + esc(c.name) + '.' : 'Loading members…') + '</p>') +
      (topM.length ? '<h4 class="cqH">TOP THIS WEEK</h4><div class="cqTopM">' + topM.slice(0, 8).map((m2, i) => '<div class="tm' + (m2.me ? ' me' : '') + '"><span>' + (i + 1) + '. ' + esc(m2.name) + '</span><b>' + (m2.pts | 0).toLocaleString() + '</b></div>').join('') + '</div>' : '') +
      '</div><div class="cqR">' + cqChatHtml() + '</div></div>';
    if ((!PL.at || Date.now() - PL.at > 15000) && Date.now() - (clubPlTry || 0) > 10000) { clubPlTry = Date.now(); fetchPlayers().then(() => { if (clubTab === 'crew' && !$('clubSheet').classList.contains('hidden')) renderClubSheet(); }); }
  }
  el.innerHTML = head + '<div class="cqBody">' + body + '</div>';
  if (clubTab === 'crew') { cqChatScroll(true); if (keep) { $('cqChatIn').value = keep.v; if (keep.f) $('cqChatIn').focus(); } }
}
let clubLvSel = null, clubPlTry = 0;
function renderClubAll() { try { renderClubSheet(); renderHubClub(); renderHubProfile(); } catch (e) {} }
document.addEventListener('click', e => {
  const j = e.target.closest('[data-join]'); if (j) { joinClub(j.dataset.join); clubView = ''; renderClubAll(); return; }
  const v = e.target.closest('[data-cv]'); if (v) { clubView = v.dataset.cv; renderClubSheet(); }
  const q = e.target.closest('[data-cq]'); if (q) { clubTab = q.dataset.cq; renderClubSheet(); if (clubTab === 'crew') chatPull('c'); return; }
  const lv = e.target.closest('[data-cqlv]'); if (lv) { clubLvSel = +lv.dataset.cqlv; renderClubSheet(); }
});
function openClub(tab) { $('clubSheet').classList.remove('hidden'); clubView = myClubId() ? '' : 'pick'; clubTab = tab === 'crew' || tab === 'members' ? 'crew' : 'club'; clubLvSel = null; renderClubSheet(); clubLoad();
  if (myClubId()) chatPull('c'); clearInterval(clubChatT); clubChatT = setInterval(() => { if ($('clubSheet').classList.contains('hidden')) { clearInterval(clubChatT); return; } if (clubTab === 'crew' && myClubId()) chatPull('c'); }, 3000); }
let clubChatT = 0;
window.__openClub = openClub;
function todayDaily() { const day = (dailyMeta && dailyMeta.day) || torontoDay(); if (!daily || daily.day !== day) daily = makeDaily(day); return daily; }
const dailyDone = () => { const r = lsGet('scrapArenaDaily', null); return r && r.day === todayDaily().day ? r : null; };

let carIdSeq = 0;
function makeCar(x, y, a, col, isPlayer, wave) {
  const w = wave || 1;
  return {
    id: ++carIdSeq, x, y, a, vx: 0, vy: 0, spin: 0, col, isPlayer, parts: { hood: true, bumper: true, trunk: true, doorL: true, doorR: true },
    mass: 1, str: 0, carName: '', styleId: 'cruiser', type: isPlayer ? 'player' : 'grunt', lost: 0, inv: 0, throttle: 0, steer: 0, handbrake: false,
    dead: false, deadT: 0, slip: 0, lw: null, rw: null, smokeT: 0, nitro: .5, boost: false, armor: 0, braking: false, seed: (Math.random() * 1e9) | 0,
    accel: isPlayer ? 560 : 380 + w * 12, maxSpeed: isPlayer ? 360 : Math.min(335, 250 + w * 9), turnRate: isPlayer ? 2.7 : Math.min(2.7, 2.2 + w * .05),
    ai: { target: null, retarget: 0, stuck: 0, reverseT: 0, rsteer: 1, fickle: Math.random(), smart: Math.random() < Math.min(.9, .5 + w * .05), mode: 'chase', modeT: 0, cool: rand(1, 2.5), lockA: 0 }
  };
}

// J-turn (only when the player asks for it): while reversing with the stick pointed behind the car, flick the stick a
// quarter turn to one side and straight back. Keyboard: hold ↓ and double-tap ← or →. The car whips round 180° that way.
const JT_DUR = .42;
function jTurnFire(c, dir) {
  const now = performance.now(), vf = c.vx * Math.cos(c.a) + c.vy * Math.sin(c.a);
  if (c.jtT > 0 || vf > 40 || (c.jCool || 0) > now) return false;
  c.jdir = dir >= 0 ? 1 : -1; c.jseq = (c.jseq | 0) + 1; c.jCool = now + 700;
  addText(c.x, c.y - 40, 'J-TURN!', '#8fe3ff'); c.nitro = Math.min(1, c.nitro + .08);
  return true;
}
function jTurnInput(c, tgt, stickBack, mag, l, r) {
  const now = performance.now();
  // stick: out a quarter turn and back again within one second
  if (stickBack && tgt != null && mag > .45) {
    const H2 = c.jHist || (c.jHist = []); H2.push([now, tgt]); while (H2.length && H2[0][0] < now - 1000) H2.shift();
    const a0 = H2[0][1];
    if (now - H2[0][0] > 160 && Math.abs(wrap(tgt - a0)) < .45) {
      let dev = 0; for (const h of H2) { const d = wrap(h[1] - a0); if (Math.abs(d) > Math.abs(dev)) dev = d; }
      if (Math.abs(dev) > .95 && jTurnFire(c, -Math.sign(dev))) c.jHist = [];
    }
  } else c.jHist = [];
  // keyboard: double-tap left/right while reversing
  const rE = r && !c.kr, lE = l && !c.kl; c.kr = !!r; c.kl = !!l;
  if (rE || lE) { const k = rE ? 1 : -1; if (c.jTap && c.jTap.k === k && now - c.jTap.t < 320 && c.throttle < 0) { jTurnFire(c, k); c.jTap = null; } else c.jTap = { k, t: now }; }
}
function driveCar(c, dt) {
  if (c.stunT > 0) { c.stunT -= dt; c.throttle = 0; c.steer = 0; c.boost = false; c.handbrake = false; } // flipped: no control for a moment
  if ((c.jseq | 0) !== (c.jseen | 0)) { c.jseen = c.jseq | 0; if (!(c.jtT > 0)) { c.jtT = JT_DUR; c.jtDir = c.jdir || 1; } }
  if (c.jtT > 0) {
    const k = Math.min(dt, c.jtT); c.a += c.jtDir * Math.PI / JT_DUR * k; c.jtT -= dt;
    const dm = Math.exp(-2.2 * dt); c.vx *= dm; c.vy *= dm; c.slip = 180; c.braking = false; c.reversing = false; c.spin = 0;
    if (c.jtT <= 0) { c.jtT = 0; const sp = Math.max(170, Math.hypot(c.vx, c.vy) * .6); c.vx = Math.cos(c.a) * sp; c.vy = Math.sin(c.a) * sp; }
    c.x += c.vx * dt; c.y += c.vy * dt; return;
  }
  const fx = Math.cos(c.a), fy = Math.sin(c.a), rx = -fy, ry = fx;
  let vf = c.vx * fx + c.vy * fy, vl = c.vx * rx + c.vy * ry;
  const bf = c.boost ? 1 : 0, thr = c.boost ? 1 : c.throttle;
  const gk = c.gooT > 0 ? .7 : 1, bk = c.boostK || 1, acc = c.accel * (1 + 1.4 * bf * bk) * gk, ms = c.maxSpeed * (1 + .38 * bf * bk) * (c.bombK || 1) * gk;
  if (thr > 0) vf += thr * acc * dt * (1 - clamp(vf / (Math.max(1, ms) * 1.12), 0, 1));
  else if (thr < 0) { vf += thr * (vf > 0 ? c.accel * 1.5 : c.accel * .6) * dt; vf = Math.max(vf, -c.maxSpeed * .45); }
  if (gk < 1 && vf > ms) vf = Math.max(ms, vf - 600 * dt); // goo drags you down to the slower top speed
  if (c.dBrake) { vf = Math.sign(vf) * Math.max(0, Math.abs(vf) - 520 * dt); vl *= Math.exp(-10 * dt); if (Math.abs(vf) < 8) vf = 0; } // held still for the drop-off
  c.braking = (thr < 0 && vf > 20) || (c.handbrake && Math.abs(vf) > 20) || (c.dBrake && Math.abs(vf) > 4);
  c.reversing = thr < 0 && vf <= 20;
  vf *= Math.exp(-.5 * dt);
  // grip: handbrake = loose slide; the player can also power-oversteer at high speed with full lock
  let gripT = c.handbrake ? .6 : 14;
  if (c.isPlayer && !c.handbrake) gripT -= 8 * clamp((Math.abs(vf) - 200) / 130, 0, 1) * Math.abs(c.steer) * (thr > 0 ? 1 : .6);
  if (c.oilT > 0) gripT = Math.min(gripT, .3);
  if (c.grip === undefined) c.grip = 14;
  c.grip += (gripT - c.grip) * Math.min(1, dt * (gripT < c.grip ? 10 : 3));
  vl *= Math.exp(-c.grip * dt);
  if (c.handbrake) { vf *= Math.exp(-.35 * dt); if (!c.hbWas && Math.abs(vf) > 140 && c.steer) c.spin += c.steer * 1.6; }
  c.hbWas = c.handbrake;
  const sf = Math.min(1, Math.abs(vf) / 120);
  const turn = c.steer * c.turnRate * sf * (vf >= 0 ? 1 : -1) * (c.handbrake ? 1.9 : 1 + (14 - c.grip) * .03);
  // momentum stays in the old heading; the car rotates under it and grip pulls the velocity back in line
  c.vx = fx * vf + rx * vl; c.vy = fy * vf + ry * vl;
  c.a += (turn + c.spin) * dt;
  c.spin *= Math.exp(-3 * dt);
  c.x += c.vx * dt; c.y += c.vy * dt;
  c.slip = Math.abs(vl);
}

function corners(c) {
  const fx = Math.cos(c.a), fy = Math.sin(c.a), rx = -fy, ry = fx, hl = (c.cL || L) / 2, hw = (c.cW || WD) / 2;
  return [[c.x + fx * hl + rx * hw, c.y + fy * hl + ry * hw], [c.x + fx * hl - rx * hw, c.y + fy * hl - ry * hw],
          [c.x - fx * hl - rx * hw, c.y - fy * hl - ry * hw], [c.x - fx * hl + rx * hw, c.y - fy * hl + ry * hw]];
}
function toLocal(c, px, py) {
  const dx = px - c.x, dy = py - c.y, fx = Math.cos(c.a), fy = Math.sin(c.a);
  return [dx * fx + dy * fy, -dx * fy + dy * fx];
}
function inside(c, px, py) { const [lx, ly] = toLocal(c, px, py); return Math.abs(lx) <= (c.cL || L) / 2 && Math.abs(ly) <= (c.cW || WD) / 2; }
function toWorld(c, lx, ly) {
  const fx = Math.cos(c.a), fy = Math.sin(c.a);
  return [c.x + lx * fx - ly * fy, c.y + lx * fy + ly * fx];
}

function sat(a, b) {
  const axes = [[Math.cos(a.a), Math.sin(a.a)], [-Math.sin(a.a), Math.cos(a.a)], [Math.cos(b.a), Math.sin(b.a)], [-Math.sin(b.a), Math.cos(b.a)]];
  const ca = corners(a), cb = corners(b);
  let minO = 1e9, best = null;
  for (const ax of axes) {
    let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9;
    for (const p of ca) { const d = p[0] * ax[0] + p[1] * ax[1]; if (d < a0) a0 = d; if (d > a1) a1 = d; }
    for (const p of cb) { const d = p[0] * ax[0] + p[1] * ax[1]; if (d < b0) b0 = d; if (d > b1) b1 = d; }
    const o = Math.min(a1, b1) - Math.max(a0, b0);
    if (o <= 0) return null;
    if (o < minO) { minO = o; best = ax; }
  }
  let n = best;
  if (n[0] * (b.x - a.x) + n[1] * (b.y - a.y) < 0) n = [-n[0], -n[1]];
  return { n, depth: minO, ca, cb };
}

