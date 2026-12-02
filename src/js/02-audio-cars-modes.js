/* ---------- audio ---------- */
let ac = null, muted = false, engOsc = null, engGain = null, sqGain = null, crowdGain = null, crowdHype = 0, sfxBus = null;
function audio() {
  if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { ac = null; } }
  return ac;
}
function startEngine() {
  const a = audio(); if (!a || engOsc) return;
  try {
    engOsc = a.createOscillator(); engOsc.type = 'sawtooth'; engOsc.frequency.value = 55;
    const f = a.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 420;
    engGain = a.createGain(); engGain.gain.value = 0;
    engOsc.connect(f); f.connect(engGain); engGain.connect(a.destination); engOsc.start();
    const n = a.sampleRate * 2, buf = a.createBuffer(1, n, a.sampleRate), d = buf.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    const src = a.createBufferSource(); src.buffer = buf; src.loop = true; const bp = a.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1900; bp.Q.value = 6;
    sqGain = a.createGain(); sqGain.gain.value = 0; src.connect(bp); bp.connect(sqGain); sqGain.connect(a.destination); src.start();
    // crowd murmur: two band-passed noise beds with slow random swell, always looping under the action
    const cb = a.createBuffer(2, a.sampleRate * 4, a.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d2 = cb.getChannelData(ch); let lfo = 0, tgt = 0; for (let i = 0; i < d2.length; i++) { if (i % 2400 === 0) tgt = Math.random(); lfo += (tgt - lfo) * .0006; d2[i] = (Math.random() * 2 - 1) * (.55 + .45 * lfo); } }
    const cs = a.createBufferSource(); cs.buffer = cb; cs.loop = true;
    const c1 = a.createBiquadFilter(); c1.type = 'bandpass'; c1.frequency.value = 520; c1.Q.value = .9;
    const c2 = a.createBiquadFilter(); c2.type = 'peaking'; c2.frequency.value = 1300; c2.gain.value = 5; c2.Q.value = 1.2;
    crowdGain = a.createGain(); crowdGain.gain.value = 0; cs.connect(c1); c1.connect(c2); c2.connect(crowdGain); crowdGain.connect(a.destination); cs.start();
  } catch (e) { engOsc = null; }
}
function noise(dur, type, freq, vol, curve) {
  if (muted) return; const a = audio(); if (!a) return;
  try {
    const n = Math.floor(a.sampleRate * dur), buf = a.createBuffer(1, n, a.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(curve ? Math.sin(Math.PI * i / n) : 1 - i / n, 2);
    const s = a.createBufferSource(); s.buffer = buf;
    const f = a.createBiquadFilter(); f.type = type; f.frequency.value = freq;
    const g = a.createGain(); g.gain.value = vol;
    s.connect(f); f.connect(g); g.connect(a.destination); s.start();
  } catch (e) {}
}
const crunch = v => noise(.28, 'lowpass', 2200, clamp(v, .1, .7));
// --- crowd + arena SFX (all synthesized, no files) ---
function tone(type, f0, f1, dur, vol, delay = 0, filt) {
  if (muted) return; const a = audio(); if (!a) return;
  try {
    const t = a.currentTime + delay, o = a.createOscillator(), g = a.createGain(); o.type = type;
    o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + Math.min(.03, dur * .2)); g.gain.exponentialRampToValueAtTime(.0005, t + dur);
    let n = o; if (filt) { const f = a.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = filt; o.connect(f); n = f; }
    n.connect(g); g.connect(a.destination); o.start(t); o.stop(t + dur + .05);
  } catch (e) {}
}
function swell(dur, f0, f1, vol, q = 1.1, delay = 0) { // crowd roar: noise through a moving band-pass with fast "many voices" flutter
  if (muted) return; const a = audio(); if (!a) return;
  try {
    const t = a.currentTime + delay, n = Math.floor(a.sampleRate * dur), buf = a.createBuffer(1, n, a.sampleRate), d = buf.getChannelData(0);
    let fl = 0; for (let i = 0; i < n; i++) { if (i % 400 === 0) fl = .6 + Math.random() * .4; const e = i / n; d[i] = (Math.random() * 2 - 1) * fl * Math.min(1, e * 6) * Math.pow(1 - e, 1.4); }
    const s = a.createBufferSource(); s.buffer = buf; const f = a.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = q;
    f.frequency.setValueAtTime(f0, t); f.frequency.linearRampToValueAtTime(f1, t + dur);
    const g = a.createGain(); g.gain.value = vol; s.connect(f); f.connect(g); g.connect(a.destination); s.start(t);
  } catch (e) {}
}
const SFX = {
  cheer(k = 1) { swell(1.1 + k * .5, 700, 1300, .22 * k, 1.1); swell(1 + k * .4, 1500, 2400, .08 * k, 2, .05); crowdHype = Math.min(1, crowdHype + .35 * k); },
  ooh() { swell(.9, 900, 420, .2, 3); crowdHype = Math.min(1, crowdHype + .2); },
  gasp() { swell(.45, 1100, 1700, .18, 2.5); },
  horn() { for (const [f, dl] of [[233, 0], [294, 0], [349, 0], [233, .38], [294, .38], [349, .38]]) tone('sawtooth', f, f * .985, .32, .05, dl, 1800); },
  glass() { noise(.22, 'highpass', 4200, .22); for (let i = 0; i < 5; i++) tone('sine', 2600 + Math.random() * 3200, 2400 + Math.random() * 2000, .12 + Math.random() * .12, .03, Math.random() * .12); },
  clang(v = .5) { tone('triangle', 420, 380, .35, .08 * v); tone('square', 1210, 1150, .18, .025 * v, 0, 3000); },
  scrap() { tone('triangle', 1600 + Math.random() * 500, 1500, .07, .035); },
  pickup() { tone('sine', 660, 660, .08, .1); tone('sine', 990, 990, .14, .1, .07); tone('sine', 1320, 1320, .18, .06, .14); },
  combo(n) { tone('square', 400 + n * 80, 400 + n * 80, .08, .04, 0, 2400); tone('square', 600 + n * 120, 600 + n * 120, .12, .04, .07, 2400); },
  wreck() { swell(1.2, 400, 160, .25, .8); tone('sawtooth', 180, 60, .9, .07, 0, 600); },
  win() { [523, 659, 784, 1047].forEach((f, i) => tone('triangle', f, f, .3, .09, i * .12)); SFX.cheer(1.6); setTimeout(() => SFX.horn(), 250); }
};
const whoosh = () => noise(.5, 'bandpass', 900, .25, true);
const boomSnd = () => { noise(.9, 'lowpass', 600, .8); thud(.8, 70); };
function thud(v, f0 = 110) {
  if (muted) return; const a = audio(); if (!a) return;
  try {
    const o = a.createOscillator(), g = a.createGain(), t = a.currentTime;
    o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(35, t + .22);
    g.gain.setValueAtTime(clamp(v, .05, .8), t); g.gain.exponentialRampToValueAtTime(.001, t + .25);
    o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + .26);
  } catch (e) {}
}
function beep(freq, dur = .12, vol = .15) {
  if (muted) return; const a = audio(); if (!a) return;
  try {
    const o = a.createOscillator(), g = a.createGain(), t = a.currentTime;
    o.type = 'square'; o.frequency.value = freq; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur);
    o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + dur + .02);
  } catch (e) {}
}

/* ---------- cars ---------- */
const PARTS = ['hood', 'bumper', 'trunk', 'doorL', 'doorR'];
const PNAME = { hood: 'Hood', bumper: 'Bumper', trunk: 'Trunk', doorL: 'Left door', doorR: 'Right door' };
const PD = { hood: { x: 13, y: 0, w: 18, h: 23 }, bumper: { x: 24, y: 0, w: 4, h: 24 }, trunk: { x: -18, y: 0, w: 16, h: 23 },
             doorL: { x: -3, y: -9.3, w: 14, h: 7 }, doorR: { x: -3, y: 9.3, w: 14, h: 7 } };
const PLAYER_COL = ['#e63946', '#a6212c', '#ff7b84'];
const ENEMY_COLS = [['#3a86ff', '#2459b5', '#7fb0ff'], ['#2ec27e', '#1b8556', '#6ee6aa'], ['#ffbe0b', '#b88a00', '#ffe07a'],
  ['#9b5de5', '#6b36a8', '#c6a0f5'], ['#fb8500', '#b25f00', '#ffb454'], ['#00bbf9', '#007fa8', '#7fdcff'], ['#f15bb5', '#a83a80', '#f8a0d6']];

/* enemy types: introduced one per wave (2: flanker, 3: rammer, 4: bomber, 5: tank) */
const TYPES = {
  grunt:   { name: 'Grunt', mass: 1, str: 0, spd: 1, turn: 1, prefer: .55, styles: ['cruiser', 'dart', 'bruiser', 'drifter', 'hauler', 'phantom', 'taxi', 'van', 'delivery', 'police', 'ambulance'] },
  flanker: { name: 'Flanker', desc: 'circles round to hit your doors', mass: .9, str: -5, spd: 1.06, turn: 1.18, prefer: .4, tag: 'F', tagCol: '#ffd23f', styles: ['rocket', 'phantom', 'dart', 'drifter', 'police'] },
  rammer:  { name: 'Rammer', desc: 'stops, revs, then charges in a straight line', mass: 1.2, str: 8, spd: .95, turn: .95, prefer: .35, tag: 'R', tagCol: '#ff4d5a', styles: ['bruiser', 'hauler', 'van', 'delivery'] },
  bomber:  { name: 'Bomber', desc: 'explodes when wrecked - keep clear, or wreck it next to others', mass: 1, str: -10, spd: 1, turn: 1, prefer: .3, tag: 'B', tagCol: '#ff9f1c', styles: ['cruiser', 'dart', 'drifter'] },
  tank:    { name: 'Tank', desc: 'heavy armor, hard to dent, shoves hard', mass: 1.75, str: 35, spd: .82, turn: .9, prefer: .6, tag: 'T', tagCol: '#b8c0cc', styles: ['garbage', 'firetruck', 'fortress'], col: ['#5b6470', '#3a414b', '#8a94a3'] },
  crane:   { name: 'The Crane', desc: 'swings a wrecking ball around itself - time your run in', mass: 5, str: 70, spd: .5, turn: .5, prefer: .05, tag: '!', tagCol: '#ff5a4e', styles: ['crane'], col: ['#e8572a', '#a33a17', '#ff8a5c'], boss: 1 },
  twin:    { name: 'The Twins', desc: 'two at once - wreck one and the other goes into a rage', mass: 1.9, str: 30, spd: 1.1, turn: 1.12, prefer: .2, tag: '!', tagCol: '#ff5a4e', styles: ['cruiser'], col: ['#c1121f', '#7a0b14', '#ff5a5f'], boss: 1 },
  boss:    { name: 'The Dozer', desc: 'armored blade up front - hit its sides and rear. Plates crack, then fall off', mass: 4.5, str: 70, spd: .64, turn: .55, prefer: .05, tag: '!', tagCol: '#ff5a4e', styles: ['dozer'], col: ['#f0b428', '#b88a00', '#ffd75e'], boss: 1 }
};
const TYPE_INTRO = { 2: 'flanker', 3: 'rammer', 4: 'bomber', 6: 'tank' };
/* online multiplayer state (see ONLINE MULTIPLAYER below) */
const MAXP = 6, COOP_MAX = 2;
// ---- team versus: blue vs red, 3:00 match, kill = 5, boss = 25, respawn after 3 s ----
const TEAM_COL = ['#3a86ff', '#ff4d5a'], TEAM_NAME = ['BLUE', 'RED'], VS_LEN = 180, VS_BOSS_AT = 120, VS_RESPAWN = 3, VS_KILL = 5, VS_BOSS_PTS = 25;
const VS = { matchT: VS_LEN, score: [0, 0], boss: 'none', bossState: 0, warned: false, kind: 'derby' };
let BLAST = false; // true while a barrel blast is dealing damage (team-mates can hurt each other that way)
const NET = { vs: { slots: ['', '', '', '', '', ''], votes: {}, kind: 'derby' }, clubs: {}, mods: {}, cranks: {}, avs: {}, role: null, inHist: [], buf: [], evq: [], off: null, jit: 0, interp: .1, rtt: .12, inT: {}, ws: null, room: '', lobby: null, mode: 'coop', inputs: {}, emoSeen: {}, snapT: 0, sendT: 0, ev: [], metaSent: new Set(), metaT: 0, byId: new Map(), started: false, overArmed: false, vsArena: 0, lastIn: '', emo: 0, forceSend: false, myLost: null, players: [], away: {}, acc: 0, jpk: 0, lastSnapAt: 0 };
let RTC_ICE = [{ urls: ['stun:stun.cloudflare.com:3478', 'stun:stun.l.google.com:19302'] }];
const RTC = { peers: new Map(), me: null, lastRx: 0, rpT: 0 };
const rtcOk = p => !!(p && p.u && p.u.readyState === 'open' && p.r && p.r.readyState === 'open');
const rtcDirect = () => NET.role === 'guest' && rtcOk(RTC.me) && performance.now() - RTC.lastRx < 400;
const mpOn = () => !!NET.role && NET.started;
const isHost = () => NET.role === 'host' && NET.started;
const isGuest = () => NET.role === 'guest' && NET.started;
const versusOn = () => mpOn() && NET.mode === 'versus' && VS.kind !== 'hide';
const BOMB_PLANT = 5, BOMB_R = 34, BOMB_IDLE = 45, BOMB_PICK = 30, BOMB_ST = ['off', 'wait', 'fall', 'ground', 'carried', 'boom', 'air', 'end'], BOMB_WIN = 3, BOMB_RT = 75, BOMB_MAXR = 7, BOMB_HOW = ['', 'plant', 'wipe', 'time'];
const BOMB = { st: 'off', x: W / 2, y: H / 2, t: 0, fall: 0, carrier: 0, plant: 0, cool: 0, round: 0, resetT: 0, sites: [[[250, H / 2]], [[W - 250, H / 2]]], site: -1, air: null, lift: 0, noPick: 0, noPickT: 0, lastTeam: -1 };
let LOCAL_TEAM = false; const SPB = { diff: 1, car: 'cruiser' };
const teamOn = () => versusOn() || (LOCAL_TEAM && !NET.role);
const teamHost = () => (versusOn() && NET.role === 'host') || (LOCAL_TEAM && !NET.role);
const bombOn = () => teamOn() && VS.kind === 'bomb';
window.__localPlayer = () => player;
function nev(...a) { if (NET.role === 'host' && NET.started) NET.ev.push(a); }
const TWIN_COLS = [['#c1121f', '#7a0b14', '#ff5a5f'], ['#1b1d22', '#0b0c0f', '#4a4f5a']];
const bossKind = w => gameMode === 'daily' ? 'dozer' : ['twin', 'dozer', 'crane'][Math.round(w / 5) % 3];
const BOSS_INFO = { dozer: { name: 'THE DOZER', hint: 'armored blade up front - hit its sides and rear. Watch for the ground slam', bar: 'hit the sides and rear' }, crane: { name: 'THE CRANE', hint: 'dodge the swinging wrecking ball - slip in between swings', bar: 'dodge the ball, hit the truck' }, twin: { name: 'THE TWINS', hint: 'two at once - wreck one and the other goes into a RAGE', bar: 'wreck one, then survive the rage' } };
const isBossWave = w => (gameMode === 'daily' && daily && daily.mod.id === 'bossrush') ? (w === 3 || w === 5) : w % 5 === 0;

/* ---------- game modes: classic waves + daily challenge (same seed, car and modifier for everyone each day) ---------- */
let gameMode = 'waves', daily = null, srand = Math.random, runT0 = 0, kills = 0, dailyPractice = false;
const srange = (a, b) => a + srand() * (b - a);
const DAILY_WAVES = 5;
const MODS = [
  { id: 'oil', name: 'Oil Slick', icon: '🛢️', desc: 'Twice the oil on the ground' },
  { id: 'glass', name: 'Glass Cannon', icon: '💥', desc: 'Every hit knocks off 2 parts - yours too' },
  { id: 'nitro', name: 'Nitro Rush', icon: '⚡', desc: 'Nitro refills twice as fast' },
  { id: 'heavy', name: 'Heavyweights', icon: '🦏', desc: 'Only Tanks and Rammers show up' },
  { id: 'barrels', name: 'Barrel Party', icon: '🧨', desc: 'Extra explosive barrels everywhere' },
  { id: 'bossrush', name: 'Boss Rush', icon: '👹', desc: 'The Dozer on waves 3 and 5' },
  { id: 'nogarage', name: 'No Pit Stop', icon: '🚫', desc: 'No upgrades today - pure skill' },
  { id: 'scrap', name: 'Scrap Frenzy', icon: '🔩', desc: 'Double scrap, but double prices' }
];
const mod = id => gameMode === 'daily' && !!daily && daily.mod.id === id;
const nitroK = () => mod('nitro') ? 2 : 1;
const API = new URLSearchParams(location.search).get('api') || (location.origin === 'https://scrap-arena.3dp.workers.dev' ? '' : 'https://scrap-arena.3dp.workers.dev');
function torontoDay(t = Date.now()) { try { return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Toronto', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(t)); } catch (e) { return new Date(t).toISOString().slice(0, 10); } }
function msToReset() { const now = Date.now(), d = torontoDay(now); let lo = now, hi = now + 26 * 3600e3; while (hi - lo > 1000) { const m = (lo + hi) / 2; if (torontoDay(m) === d) lo = m; else hi = m; } return hi - now; }
function hashStr(str) { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
function makeDaily(day) { const h = hashStr('scrap-arena-' + day), R2 = rng(h); R2(); R2(); return { day, seed: h, car: CARS[(R2() * CARS.length) | 0].id, mod: MODS[(R2() * MODS.length) | 0], arena: (R2() * 3) | 0 }; }
const lsGet = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } };
const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
let PID = lsGet('scrapArenaPid', '');
if (!/^[a-z0-9]{12,}$/.test(PID)) { PID = Array.from({ length: 16 }, () => '0123456789abcdefghijklmnopqrstuvwxyz'[(Math.random() * 36) | 0]).join(''); lsSet('scrapArenaPid', PID); }
// streak + cosmetic paint rewards
const PAINTS = [
  { id: 'stock', name: 'Stock', need: 0 },
  { id: 'gold', name: 'Gold', need: 3, col: ['#e8b923', '#9c7a08', '#ffe27a'] },
  { id: 'teal', name: 'Pearl teal', need: 7, col: ['#19b5a5', '#0d7a6f', '#7fe6da'] },
  { id: 'flame', name: 'Hot pink', need: 14, col: ['#ff3d8b', '#b0215c', '#ff9cc4'] },
  { id: 'club', name: 'Club colours', need: 0, club: true, get col() { const c = CLUB_BY[myClubId()]; return c ? [c.c1, c.c2, c.c3 || c.c1] : null; } }
];
let streak = lsGet('scrapArenaStreak', { last: '', n: 0, best: 0 }), paintId = lsGet('scrapArenaPaint', 'stock');
const streakNow = () => { const t = torontoDay(), y = torontoDay(Date.now() - 864e5); return streak.last === t || streak.last === y ? streak.n : 0; };
const paintOk = p => p.club ? myClubRank() >= 1 : Math.max(streakNow(), streak.best || 0) >= p.need;
function bumpStreak() {
  const t = torontoDay(), y = torontoDay(Date.now() - 864e5);
  if (streak.last === t) return null;
  const before = Math.max(streakNow(), streak.best || 0);
  streak.n = streak.last === y ? streak.n + 1 : 1; streak.last = t; streak.best = Math.max(streak.best || 0, streak.n); lsSet('scrapArenaStreak', streak);
  const got = PAINTS.find(p => p.need > before && p.need <= streak.best); return got || null;
}
let dailyMeta = null; // from server: { day, yesterday }
async function api(path, body) {
  const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), 6000);
  try { const r = await fetch(API + path, body ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), signal: ctl.signal } : { signal: ctl.signal }); return await r.json(); }
  catch (e) { return null; } finally { clearTimeout(to); }
}
