// ======================= OPENING REPS v39 — STORAGE, PROFILES & PREFS =======================
// ======================= OPENING REPS v39 — STATS, PERSISTENCE & RETRY QUEUE =======================
const THEMES = [
  {name:'Classic Wood', lt:'#efdab7', dk:'#b4875f', llt:'#f2e38c', ldk:'#d0b04c', crd:'#4a3826'},
  {name:'Tournament Green', lt:'#eeeed2', dk:'#769656', llt:'#f6f669', ldk:'#baca2b', crd:'#2d3d1e'},
  {name:'Dark Slate', lt:'#9aa7b8', dk:'#566575', llt:'#c7db7b', ldk:'#8ea84b', crd:'#1e242b'},
  {name:'Walnut Dusk', lt:'#dfd0b8', dk:'#8c6a4a', llt:'#eed87c', ldk:'#ba9643', crd:'#3d2b1c'}
];
function applyTheme(idx){
  const n = Math.floor((typeof idx === 'number' && Number.isFinite(idx)) ? idx : 0);
  const t = THEMES[((n % THEMES.length) + THEMES.length) % THEMES.length];
  const r = document.documentElement.style;
  r.setProperty('--lt', t.lt); r.setProperty('--dk', t.dk);
  r.setProperty('--llt', t.llt); r.setProperty('--ldk', t.ldk);
  r.setProperty('--crd', t.crd);
}

// ======================= SOUND SYNTH (ZERO-DEPENDENCY) =======================
const COMBO_PENTATONIC_HZ = [523.25, 587.33, 659.25, 783.99, 880.00, 1046.50, 1174.66, 1318.51];
let audioCtx = null;
function beep(type){
  if(S.muted || (typeof document !== 'undefined' && document.visibilityState === 'hidden')) return;
  try{
    if(!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    if(audioCtx.state === 'suspended'){
      const pr = audioCtx.resume();
      if(pr && typeof pr.catch === 'function') pr.catch(()=>{});
    }
    const now = audioCtx.currentTime;
    const playTone = (freq, dur, vol, wave, delay=0, endFreq=0) => {
      const t0 = now + delay;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = wave;
      osc.frequency.setValueAtTime(freq, t0);
      if(endFreq > 0){
        if(typeof osc.frequency.linearRampToValueAtTime === 'function') osc.frequency.linearRampToValueAtTime(endFreq, t0 + Math.max(0.02, dur - 0.02));
        else osc.frequency.setValueAtTime(endFreq, t0 + Math.max(0.02, dur - 0.02));
      }
      gain.gain.setValueAtTime(0.0001, t0);
      if(typeof gain.gain.linearRampToValueAtTime === 'function') gain.gain.linearRampToValueAtTime(vol, t0 + 0.005);
      else gain.gain.setValueAtTime(vol, t0 + 0.005);
      gain.gain.exponentialRampToValueAtTime(0.0008, t0 + Math.max(0.02, dur));
      osc.connect(gain); gain.connect(audioCtx.destination);
      osc.start(t0); osc.stop(t0 + Math.max(0.03, dur + 0.01));
    };
    if(type === 'move') playTone(260, 0.055, 0.09, 'triangle');
    else if(type === 'slip') playTone(155, 0.18, 0.13, 'sawtooth', 0, 115);
    else if(type === 'bad') playTone(145, 0.14, 0.12, 'sawtooth');
    else if(type === 'ok'){
      playTone(523.25, 0.11, 0.08, 'sine', 0);
      playTone(659.25, 0.11, 0.08, 'sine', 0.07);
      playTone(783.99, 0.18, 0.09, 'sine', 0.14);
    } else if(type === 'tick') playTone(880, 0.035, 0.045, 'triangle');
  }catch(e){}
}
function beepCombo(streak){
  if(S.muted || (typeof document !== 'undefined' && document.visibilityState === 'hidden')) return;
  try{
    if(!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    if(audioCtx.state === 'suspended'){
      const pr = audioCtx.resume();
      if(pr && typeof pr.catch === 'function') pr.catch(()=>{});
    }
    const now = audioCtx.currentTime;
    const idx = Math.min(Math.max(1, Math.floor(streak || 1)) - 1, COMBO_PENTATONIC_HZ.length - 1);
    const freq = COMBO_PENTATONIC_HZ[idx];
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    if(typeof gain.gain.linearRampToValueAtTime === 'function') gain.gain.linearRampToValueAtTime(0.12, now + 0.005);
    else gain.gain.setValueAtTime(0.12, now + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.115);
    osc.connect(gain); gain.connect(audioCtx.destination);
    osc.start(now); osc.stop(now + 0.125);
  }catch(e){}
}
function unlockAudioCtx(){
  try{
    if(typeof window === 'undefined') return;
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if(!Ctx) return;
    if(!audioCtx) audioCtx = new Ctx();
    if(audioCtx && audioCtx.state === 'suspended' && typeof audioCtx.resume === 'function'){
      const p = audioCtx.resume();
      if(p && typeof p.catch === 'function') p.catch(()=>{});
    }
  }catch(e){}
}

// ======================= PROFILES & STORAGE (v15) =======================
const PROFILES_KEY = 'reps.profiles.v1';
const PROFILE_PRESETS = {
  nara:  ['sc','dr','qg','si','fr','sd','pi','nc','ak','ow','pe','ph','ot','cw'],
  yatta: ['it','dr','qg','si','sd','fr','cw']
};
const ROUND_YATTA_GIDS = ['pe','ph','ot','ret'];
function buildYattaStarterTiers(){
  const dr = allGroups().find(g => g.id === 'dr');
  if(!dr || !Array.isArray(dr.lines)) return {};
  const core = dr.lines.filter(l => (l.t || (l.k === 'p' ? 'trap' : 'core')) === 'core');
  const kept = new Set();
  const bySig = new Map();
  for(const l of core){
    const t = String(l.m || '').trim().split(/\s+/).map(x => x.replace(/^\d+\.(\.\.)?/, '')).filter(Boolean);
    const len = (Array.isArray(l.moves) && l.moves.length) ? l.moves.length : t.length;
    if(len <= 20) kept.add(l.id);
    const isOpen = t[0]==='e4' && t[1]==='c5' && t[2]==='Nf3' && t[3]==='d6' && t[4]==='d4' && t[5]==='cxd4' && t[6]==='Nxd4';
    const sig = (isOpen && t[10]==='Be3') ? t.slice(0, Math.min(17, t.length)).join(' ') : (isOpen ? t.slice(0, Math.min(11, t.length)).join(' ') : t.slice(0, Math.min(5, t.length)).join(' '));
    if(!bySig.has(sig)) bySig.set(sig, []);
    bySig.get(sig).push({ id: l.id, len });
  }
  bySig.forEach(arr => {
    if(!arr.some(x => kept.has(x.id))){
      arr.sort((a, b) => a.len - b.len);
      kept.add(arr[0].id);
    }
  });
  const tiers = {};
  for(const l of core){
    if(!kept.has(l.id)) tiers[l.id] = 'extra';
  }
  return tiers;
}
const PROFILE_PRESET_META = {
  nara:  { label: '♞ Nara (Scotch+Dragon)', shortLabel: '♞ Nara', desc: 'Scotch + Sicilian Dragon + active mix', activeGids: PROFILE_PRESETS.nara, focusGids: ['sc','dr'], defaultAdvTools: true },
  yatta: { label: '🐉 Yatta (7-opening mix)', shortLabel: '🐉 Yatta', desc: 'Italian + Dragon + QGD + Alapin + Scandi/French/vs Caro', activeGids: PROFILE_PRESETS.yatta, focusGids: [], defaultAdvTools: false },
  yatta_starter: { label: '🐉 Yatta Starter', shortLabel: '🐉 Starter', desc: 'Yatta 7-opening mix with 52 deep Dragon sub-branches moved to Sidelines (148 Core)', activeGids: PROFILE_PRESETS.yatta, focusGids: ['it','dr'], defaultAdvTools: false, buildTiers: buildYattaStarterTiers }
};
function getProfilePresetMeta(keyOrProf){
  const key = (keyOrProf && typeof keyOrProf === 'object') ? (keyOrProf.preset || keyOrProf.id) : keyOrProf;
  return (typeof key === 'string' && hasOwn(PROFILE_PRESET_META, key)) ? PROFILE_PRESET_META[key] : PROFILE_PRESET_META.nara;
}
function applyProfilePreset(key, opts){
  const o = isPlainObj(opts) ? opts : {};
  const meta = getProfilePresetMeta(key);
  const grps = allGroups();
  const validSet = (o.validGids && typeof o.validGids.has === 'function')
    ? o.validGids
    : new Set(grps.map(g => g.id));
  const resetTiers = o.resetTiers || 'keep';
  const hasTierOverrides = Object.keys(PROFILE_TIERS || {}).length > 0;
  const customPresetTiers = (typeof meta.buildTiers === 'function') ? meta.buildTiers() : null;
  if(resetTiers === 'ask'){
    if(hasTierOverrides && typeof confirm === 'function'){
      if(confirm('Reset custom Core/Sideline line overrides for this preset?')){
        PROFILE_TIERS = customPresetTiers || {};
        saveProfileTiers();
      }
    } else if(!hasTierOverrides && customPresetTiers){
      PROFILE_TIERS = customPresetTiers;
      saveProfileTiers();
    }
  } else if(resetTiers === 'preset'){
    if(o.confirmOnTiers && hasTierOverrides && typeof confirm === 'function' && !confirm('Reset custom Core/Sideline line overrides for this preset?')){
      return false;
    }
    if(customPresetTiers){
      PROFILE_TIERS = customPresetTiers;
      saveProfileTiers();
    } else if(hasTierOverrides){
      PROFILE_TIERS = {};
      saveProfileTiers();
    }
  }
  let nextActive = Array.isArray(meta.activeGids) ? meta.activeGids.filter(id => validSet.has(id)) : [];
  if(!nextActive.length && grps.length && grps[0] && grps[0].id) nextActive = [grps[0].id];
  S.activeGids = nextActive;
  S.focusGids = Array.isArray(meta.focusGids) ? meta.focusGids.slice() : [];
  savePrefs();
  return true;
}
function applyRoundOutOpenings(validGidsOpt){
  const grps = allGroups();
  const validSet = (validGidsOpt && typeof validGidsOpt.has === 'function')
    ? validGidsOpt
    : new Set(grps.map(g => g.id));
  const curActive = Array.isArray(S.activeGids) ? S.activeGids.slice() : [];
  const added = [];
  const addedPos = { w: new Map(), b: new Map() };
  for(const gid of ROUND_YATTA_GIDS){
    if(!validSet.has(gid) || curActive.includes(gid)) continue;
    const g = grps.find(x => x.id === gid);
    if(!g) continue;
    const compiled = (typeof ALL !== 'undefined' && Array.isArray(ALL))
      ? ALL.filter(l => l.gid === gid)
      : [];
    const lines = compiled.length ? compiled : (Array.isArray(g.lines) ? g.lines : []);
    let conflict = false;
    const groupPos = [];
    for(const l of lines){
      const t = (typeof tierOf === 'function') ? tierOf(l) : (l.t || (l.k === 'p' ? 'trap' : 'core'));
      if(t !== 'core' || l.k === 'p') continue;
      if(!l.keys || !l.moves) continue;
      const side = l.side || g.side;
      if(typeof findCoreConflictRaw === 'function' && findCoreConflictRaw(side, l.keys, l.moves, l.id)){
        conflict = true;
        break;
      }
      const seenSide = addedPos[side];
      if(seenSide){
        for(let ply = (side === 'w' ? 0 : 1); ply < l.moves.length; ply += 2){
          const pk = l.keys[ply];
          const mv = l.moves[ply];
          const mk = mv.from + '-' + mv.to + (mv.promo || '');
          const prev = seenSide.get(pk);
          if(prev && prev !== mk){ conflict = true; break; }
          groupPos.push([side, pk, mk]);
        }
        if(conflict) break;
      }
    }
    if(conflict) continue;
    for(const [side, pk, mk] of groupPos){
      if(!addedPos[side].has(pk)) addedPos[side].set(pk, mk);
    }
    curActive.push(gid);
    added.push(gid);
  }
  if(added.length){
    S.activeGids = curActive;
    savePrefs();
  }
  return added;
}
const DEFAULT_PROFILES = {
  active: 'nara',
  list: [
    { id: 'nara',  name: 'Nara',  icon: '♞',  preset: 'nara' },
    { id: 'yatta', name: 'Yatta', icon: '🐉', preset: 'yatta' }
  ]
};
const LEGACY_KEYS = {
  v3:'naraReps.v3', v2:'naraReps.v2', v1:'naraReps.v1',
  cust:'naraReps.custom.v1', patch:'naraReps.patches.v1',
  notes:'naraReps.notes.v1', blitz:'naraReps.blitz.v1',
  time:'naraReps.time.v1', prefs:'naraReps.prefs',
  posErr:'nara_reps_v12_pos_err', posM:'naraReps.posm.v1',
  daily:'naraReps.daily.v1', newDay:'naraReps.newDay.v1',
  newCap:'naraReps.newCap.v1', lastBak:'nara_last_bak_v1'
};
const DAY = 86400000, MIN = 60000;
function escHtml(s){ return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
const UNSAFE_MAP_KEYS = new Set(['__proto__', 'constructor', 'prototype', 'toString', 'toLocaleString', 'valueOf', 'hasOwnProperty', 'isPrototypeOf', 'propertyIsEnumerable', '__defineGetter__', '__defineSetter__', '__lookupGetter__', '__lookupSetter__']);
const VALID_TIERS = new Set(['core', 'extra', 'trap', 'alt', 'off']);
function isPlainObj(x){ return !!(x && typeof x === 'object' && !Array.isArray(x)); }
function isSafeMapKey(k){ return typeof k === 'string' && k.length > 0 && !UNSAFE_MAP_KEYS.has(k); }
function hasOwn(o, k){ return Object.prototype.hasOwnProperty.call(o, k); }
function finiteNonNeg(v){ return (typeof v === 'number' && Number.isFinite(v) && v >= 0) ? v : null; }
function finitePos(v){ return (typeof v === 'number' && Number.isFinite(v) && v > 0) ? v : null; }
function canonicalJson(v){
  if(v === null || typeof v !== 'object') return JSON.stringify(v);
  if(Array.isArray(v)) return '[' + v.map(x => x === undefined ? 'null' : canonicalJson(x)).join(',') + ']';
  const ks = Object.keys(v).filter(k => v[k] !== undefined).sort();
  return '{' + ks.map(k => JSON.stringify(k) + ':' + canonicalJson(v[k])).join(',') + '}';
}
function isValidDayKey(s){
  if(typeof s !== 'string') return false;
  const m = s.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if(!m) return false;
  const y = +m[1], mo = +m[2], d = +m[3];
  if(mo < 1 || mo > 12 || d < 1 || d > 31) return false;
  const dt = new Date(Date.UTC(y, mo - 1, d));
  return dt.getUTCFullYear() === y && (dt.getUTCMonth() + 1) === mo && dt.getUTCDate() === d;
}
function sanitizeStepArr(arr, fallback){
  const fb = (Array.isArray(fallback) && fallback.length) ? fallback.slice() : [10];
  if(!Array.isArray(arr) || !arr.length) return fb;
  const out = [];
  for(let i = 0; i < arr.length; i++){
    const x = arr[i];
    if(typeof x === 'number' && Number.isFinite(x) && x > 0){
      out.push(Math.max(1, Math.min(1440, x)));
    }
  }
  return out.length ? out : fb;
}
function sanitizePosMEntry(a){
  if(!isPlainObj(a)) return null;
  const ok = hasOwn(a, 'ok') && a.ok !== undefined ? finiteNonNeg(a.ok) : 0;
  const last = hasOwn(a, 'last') && a.last !== undefined ? finiteNonNeg(a.last) : 0;
  const bad = hasOwn(a, 'bad') && a.bad !== undefined ? finiteNonNeg(a.bad) : 0;
  if(ok === null || last === null || bad === null || last > 8.64e15 || bad > 8.64e15) return null;
  let Sval = null;
  if(hasOwn(a, 'S') && a.S !== undefined){
    Sval = finiteNonNeg(a.S);
    if(Sval === null) return null;
    if(Sval > 36500) Sval = 36500;
  }
  const hasMv = hasOwn(a, 'mv') && a.mv !== undefined && a.mv !== null;
  let mv = '';
  if(hasMv && typeof a.mv === 'string'){
    const cand = a.mv.trim();
    const mm = cand.match(/^(0|[1-9]\d?)-(0|[1-9]\d?)[QRBN]?$/);
    if(mm){
      const f = +mm[1], t = +mm[2];
      if(f >= 0 && f <= 63 && t >= 0 && t <= 63 && f !== t) mv = cand;
    }
  }
  const fallbackS = (typeof posStability === 'function')
    ? posStability({ ok })
    : (ok >= 5 ? 25 : ok >= 4 ? 12 : ok >= 3 ? 6 : ok >= 2 ? 2.5 : ok >= 1 ? 1 : 0);
  const out = { ok, last, bad, S: (Sval !== null && Sval > 0) ? Sval : (Sval === 0 && ok === 0 ? 0 : (Sval !== null ? Sval : fallbackS)) };
  if(mv) out.mv = mv;
  return out;
}
function sanitizePosMMap(raw){
  const out = {};
  if(!isPlainObj(raw)) return out;
  Object.keys(raw).forEach(pk => {
    if(!isSafeMapKey(pk)) return;
    if(pk === '_m33ScReconciled'){ if(raw[pk]) out._m33ScReconciled = 1; return; }
    if(pk === '_m33DrReconciled'){ if(raw[pk]) out._m33DrReconciled = 1; return; }
    if(pk === '_m38CoreReconciled'){ if(raw[pk]) out._m38CoreReconciled = 1; return; }
    const entry = sanitizePosMEntry(raw[pk]);
    if(entry) out[pk] = entry;
  });
  return out;
}
function sanitizePosErrMoves(rawMoves){
  const out = {};
  if(!isPlainObj(rawMoves)) return out;
  Object.keys(rawMoves).forEach(san => {
    if(!isSafeMapKey(san)) return;
    const im = rawMoves[san];
    if(!isPlainObj(im)) return;
    const cnt = hasOwn(im, 'cnt') && im.cnt !== undefined ? finiteNonNeg(im.cnt) : 0;
    const last = hasOwn(im, 'last') && im.last !== undefined ? finiteNonNeg(im.last) : 0;
    const first = hasOwn(im, 'first') && im.first !== undefined ? finiteNonNeg(im.first) : 0;
    if(cnt === null || last === null || first === null) return;
    out[san] = { cnt, last, first };
  });
  return out;
}
function sanitizePosErrMap(raw, forceMigrated){
  const out = {};
  if(forceMigrated) out._migrated = 1;
  if(!isPlainObj(raw)) return out;
  if(raw._migrated) out._migrated = 1;
  Object.keys(raw).forEach(pk => {
    if(pk === '_migrated' || !isSafeMapKey(pk)) return;
    const entry = raw[pk];
    if(!isPlainObj(entry)) return;
    const streak = hasOwn(entry, 'streak') && entry.streak !== undefined ? finiteNonNeg(entry.streak) : 0;
    const lastOk = hasOwn(entry, 'lastOk') && entry.lastOk !== undefined ? finiteNonNeg(entry.lastOk) : 0;
    if(streak === null || lastOk === null) return;
    const moves = sanitizePosErrMoves(entry.moves);
    out[pk] = { streak, lastOk, moves };
  });
  return out;
}
function sanitizeStringMap(raw){
  const out = {};
  if(!isPlainObj(raw)) return out;
  Object.keys(raw).forEach(k => {
    if(!isSafeMapKey(k)) return;
    if(typeof raw[k] === 'string') out[k] = raw[k];
  });
  return out;
}
function sanitizeTiersMap(raw){
  const out = {};
  if(!isPlainObj(raw)) return out;
  Object.keys(raw).forEach(k => {
    if(!isSafeMapKey(k)) return;
    if(typeof raw[k] === 'string' && VALID_TIERS.has(raw[k])) out[k] = raw[k];
  });
  return out;
}
function sanitizeStudyTime(raw){
  const out = { totalSec: 0, days: {} };
  if(!isPlainObj(raw)) return out;
  const ts = finiteNonNeg(raw.totalSec);
  if(ts !== null) out.totalSec = ts;
  if(isPlainObj(raw.days)){
    Object.keys(raw.days).forEach(d => {
      if(!isSafeMapKey(d)) return;
      const v = finiteNonNeg(raw.days[d]);
      if(v !== null) out.days[d] = v;
    });
  }
  return out;
}
function sanitizeBlitzRec(raw){
  const out = { bestScore: 0, bestStreak: 0 };
  if(!isPlainObj(raw)) return out;
  const bs = finiteNonNeg(raw.bestScore);
  const bst = finiteNonNeg(raw.bestStreak);
  if(bs !== null) out.bestScore = bs;
  if(bst !== null) out.bestStreak = bst;
  return out;
}
const WORKOUT_REC_DEFAULTS = {
  v: 1,
  lastDay: '', totalRuns: 0, totalCleared: 0,
  // Phase 1 (M2): pressure, cram, gauntlet
  prBulletBest: 0, prBlitzBest: 0, prRapidBest: 0, prStreakBest: 0, prFastMs: 0,
  crRuns: 0, crClearedBest: 0, crCleanPctBest: 0,
  gaRuns: 0, gaCleanBest: 0, gaHubsCleared: 0,
  // Phase 2 (M3 - reserved now, zero migration)
  trRuns: 0, trStreakBest: 0, trColdBest: 0,
  pqRuns: 0, pqPctBest: 0, pqStreakBest: 0,
  shRuns: 0, sh2Best: 0, sh4Best: 0, shBlindBest: 0,
  // Phase 3 (M4 - reserved now, zero migration)
  cbRuns: 0, cbHeldBest: 0, cbBestCp: 0,
  wuRuns: 0, wuBestSec: 0, wuStreak: 0, wuLastDay: ''
};
function defaultWorkoutRec(){
  return Object.assign({}, WORKOUT_REC_DEFAULTS);
}
function sanitizeWorkoutRec(raw){
  const out = defaultWorkoutRec();
  if(!isPlainObj(raw)) return out;
  const keys = Object.keys(WORKOUT_REC_DEFAULTS);
  for(let i = 0; i < keys.length; i++){
    const k = keys[i];
    if(k === 'v'){ out.v = 1; continue; }
    if(!hasOwn(raw, k)) continue;
    const val = raw[k];
    if(k === 'lastDay' || k === 'wuLastDay'){
      out[k] = isValidDayKey(val) ? val : '';
    } else if(k === 'crCleanPctBest' || k === 'pqPctBest'){
      out[k] = (typeof val === 'number' && Number.isFinite(val))
        ? (Math.max(0, Math.min(100, Math.floor(val))) || 0)
        : 0;
    } else if(k === 'cbBestCp'){
      out[k] = (typeof val === 'number' && Number.isFinite(val))
        ? (Math.max(-9999, Math.min(9999, Math.floor(val))) || 0)
        : 0;
    } else {
      out[k] = (typeof val === 'number' && Number.isFinite(val))
        ? (Math.max(0, Math.min(99999999, Math.floor(val))) || 0)
        : 0;
    }
  }
  return out;
}
function hasCurveballCpPb(rec){
  if(!isPlainObj(rec)) return false;
  const runs = (typeof rec.cbRuns === 'number' && Number.isFinite(rec.cbRuns)) ? rec.cbRuns : 0;
  const held = (typeof rec.cbHeldBest === 'number' && Number.isFinite(rec.cbHeldBest)) ? rec.cbHeldBest : 0;
  const cp = rec.cbBestCp;
  return runs > 0 && typeof cp === 'number' && Number.isFinite(cp) && cp > -9999 && !(held === 0 && cp === 0);
}
function defaultCcSync(){
  return { user: '', bounties: [], kills: [], lastSyncTs: 0, processedIds: [], resolvedIds: [] };
}
function sanitizeCcSync(raw){
  const out = defaultCcSync();
  if(!isPlainObj(raw)) return out;
  out.user = (typeof raw.user === 'string') ? raw.user.trim().slice(0, 64) : '';
  out.lastSyncTs = (typeof raw.lastSyncTs === 'number' && Number.isFinite(raw.lastSyncTs) && raw.lastSyncTs > 0) ? Math.floor(raw.lastSyncTs) : 0;
  if(Array.isArray(raw.processedIds)){
    out.processedIds = raw.processedIds.filter(x => typeof x === 'string' && x && x.length <= 100).slice(-600);
  }
  if(Array.isArray(raw.resolvedIds)){
    out.resolvedIds = raw.resolvedIds.filter(x => typeof x === 'string' && x && x.length <= 160).slice(-200);
  }
  if(Array.isArray(raw.bounties)){
    out.bounties = raw.bounties.filter(b => isPlainObj(b) && typeof b.anchorLineId === 'string' && isSafeMapKey(b.anchorLineId)).slice(0, 5).map(b => ({
      type: 'BOOK_LAPSE',
      id: typeof b.id === 'string' ? b.id.slice(0, 160) : '',
      gameUuid: typeof b.gameUuid === 'string' ? b.gameUuid.slice(0, 100) : '',
      endTimeSec: (typeof b.endTimeSec === 'number' && Number.isFinite(b.endTimeSec) && b.endTimeSec > 0) ? Math.floor(b.endTimeSec) : 0,
      side: b.side === 'b' ? 'b' : 'w',
      src: (b.src === 'li' || b.src === 'cc' || b.src === 'raw') ? b.src : 'cc',
      ply: (typeof b.ply === 'number' && Number.isFinite(b.ply) && b.ply >= 0) ? Math.floor(b.ply) : 0,
      gamePly: (typeof b.gamePly === 'number' && Number.isFinite(b.gamePly) && b.gamePly >= 0) ? Math.floor(b.gamePly) : ((typeof b.ply === 'number' && Number.isFinite(b.ply) && b.ply >= 0) ? Math.floor(b.ply) : 0),
      moveNumber: (typeof b.moveNumber === 'number' && Number.isFinite(b.moveNumber) && b.moveNumber > 0) ? Math.floor(b.moveNumber) : 1,
      playedSan: typeof b.playedSan === 'string' ? b.playedSan.slice(0, 16) : '',
      expectedSan: typeof b.expectedSan === 'string' ? b.expectedSan.slice(0, 16) : '',
      anchorLineId: b.anchorLineId,
      pk: typeof b.pk === 'string' ? b.pk.slice(0, 120) : '',
      opponentName: typeof b.opponentName === 'string' ? b.opponentName.slice(0, 48) : 'Opponent',
      opponentRating: (typeof b.opponentRating === 'number' && Number.isFinite(b.opponentRating) && b.opponentRating > 0) ? Math.floor(b.opponentRating) : 0,
      isLossOrDraw: !!b.isLossOrDraw,
      score: (typeof b.score === 'number' && Number.isFinite(b.score)) ? b.score : 0,
      egoCopy: typeof b.egoCopy === 'string' ? b.egoCopy.slice(0, 180) : '',
      resolvedAt: (typeof b.resolvedAt === 'number' && Number.isFinite(b.resolvedAt) && b.resolvedAt > 0) ? Math.floor(b.resolvedAt) : 0
    }));
  }
  if(Array.isArray(raw.kills)){
    out.kills = raw.kills.filter(k => isPlainObj(k) && (k.anchorLineId === '' || k.anchorLineId === undefined || (typeof k.anchorLineId === 'string' && isSafeMapKey(k.anchorLineId)))).slice(0, 20).map(k => ({
      type: 'BOOK_KILL',
      id: typeof k.id === 'string' ? k.id.slice(0, 100) : '',
      gameUuid: typeof k.gameUuid === 'string' ? k.gameUuid.slice(0, 100) : '',
      endTimeSec: (typeof k.endTimeSec === 'number' && Number.isFinite(k.endTimeSec) && k.endTimeSec > 0) ? Math.floor(k.endTimeSec) : 0,
      side: k.side === 'b' ? 'b' : 'w',
      src: (k.src === 'li' || k.src === 'cc' || k.src === 'raw') ? k.src : 'cc',
      cleanUserBookMoves: (typeof k.cleanUserBookMoves === 'number' && Number.isFinite(k.cleanUserBookMoves) && k.cleanUserBookMoves >= 0) ? Math.floor(k.cleanUserBookMoves) : 0,
      hitTrapNode: !!k.hitTrapNode,
      anchorLineId: (typeof k.anchorLineId === 'string' && isSafeMapKey(k.anchorLineId)) ? k.anchorLineId : '',
      opponentName: typeof k.opponentName === 'string' ? k.opponentName.slice(0, 48) : 'Opponent',
      opponentRating: (typeof k.opponentRating === 'number' && Number.isFinite(k.opponentRating) && k.opponentRating > 0) ? Math.floor(k.opponentRating) : 0,
      stampCopy: typeof k.stampCopy === 'string' ? k.stampCopy.slice(0, 180) : ''
    }));
  }
  return out;
}
function sanitizeRehearsalLog(raw){
  if(!Array.isArray(raw)) return [];
  const out = [];
  for(let i = 0; i < raw.length; i++){
    const e = raw[i];
    if(!isPlainObj(e) || typeof e.id !== 'string' || !e.id) continue;
    out.push({
      id: e.id.slice(0, 80),
      slipPly: (typeof e.slipPly === 'number' && Number.isFinite(e.slipPly) && e.slipPly >= 0) ? Math.floor(e.slipPly) : 0,
      clean: !!e.clean,
      ts: (typeof e.ts === 'number' && Number.isFinite(e.ts) && e.ts > 0) ? Math.floor(e.ts) : 0
    });
  }
  return out.slice(-100);
}
function sanitizeRevlog(arr){
  if(!Array.isArray(arr)) return [];
  const out = [];
  for(let i = 0; i < arr.length; i++){
    const e = arr[i];
    if(!isPlainObj(e)) continue;
    if(!isSafeMapKey(e.id)) continue;
    if(finitePos(e.ts) === null || e.ts > 8.64e15) continue;
    const c = clonePlainObj(e);
    if(hasOwn(c, 'sec') && (typeof c.sec !== 'number' || !Number.isFinite(c.sec) || c.sec < 0 || c.sec > 86400)) delete c.sec;
    if(hasOwn(c, 'maxSec') && (typeof c.maxSec !== 'number' || !Number.isFinite(c.maxSec) || c.maxSec < 0 || c.maxSec > 86400)) delete c.maxSec;
    if(hasOwn(c, 'ivl') && (typeof c.ivl !== 'number' || !Number.isFinite(c.ivl) || c.ivl < 0 || c.ivl > 36500)) delete c.ivl;
    if(hasOwn(c, 'S') && (typeof c.S !== 'number' || !Number.isFinite(c.S) || c.S < 0 || c.S > 36500)) delete c.S;
    if(hasOwn(c, 'D') && (typeof c.D !== 'number' || !Number.isFinite(c.D) || c.D < 0 || c.D > 10)) delete c.D;
    ['mp', 'gf', 'sk'].forEach(f => {
      if(!hasOwn(c, f)) return;
      if(typeof c[f] !== 'number' || !Number.isFinite(c[f]) || c[f] < 0) delete c[f];
      else c[f] = Math.min(999, Math.floor(c[f]));
    });
    out.push(c);
  }
  return out;
}
function sanitizePatchesObj(raw){
  const out = { added: [], updated: {}, removed: [], groups: [] };
  if(!isPlainObj(raw)) return out;
  const cleanTier = obj => {
    if(hasOwn(obj, 't') && (typeof obj.t !== 'string' || !VALID_TIERS.has(obj.t))) delete obj.t;
  };
  if(Array.isArray(raw.groups)){
    raw.groups.forEach(g => {
      if(isPlainObj(g) && isSafeMapKey(g.id) && (g.side === 'w' || g.side === 'b') && Array.isArray(g.lines)){
        const cg = clonePlainObj(g);
        delete cg.ok;
        delete cg.peers;
        cg.lines = g.lines.filter(l => isPlainObj(l) && isSafeMapKey(l.id)).map(l => {
          const cl = clonePlainObj(l);
          delete cl.ok;
          delete cl.peers;
          cleanTier(cl);
          return cl;
        });
        out.groups.push(cg);
      }
    });
  }
  if(Array.isArray(raw.added)){
    raw.added.forEach(a => {
      if(isPlainObj(a) && typeof a.id === 'string' && a.id && !UNSAFE_MAP_KEYS.has(a.id)){
        const ca = clonePlainObj(a);
        cleanTier(ca);
        out.added.push(ca);
      }
    });
  }
  if(Array.isArray(raw.removed)){
    const seen = new Set();
    raw.removed.forEach(id => {
      if(typeof id === 'string' && id && !UNSAFE_MAP_KEYS.has(id) && !seen.has(id)){
        seen.add(id);
        out.removed.push(id);
      }
    });
  }
  if(isPlainObj(raw.updated)){
    Object.keys(raw.updated).forEach(id => {
      if(!isSafeMapKey(id)) return;
      const u = raw.updated[id];
      if(isPlainObj(u)){
        const cu = clonePlainObj(u);
        cleanTier(cu);
        out.updated[id] = cu;
      }
    });
  }
  return out;
}

let PROFILES = JSON.parse(JSON.stringify(DEFAULT_PROFILES));
let PROFILE_ID = 'nara';
let SHOW_FIRST_LAUNCH = false;
function pKey(name){ return 'reps.p.' + PROFILE_ID + '.' + name; }
function currentProfile(){ return PROFILES.list.find(p => p.id === PROFILE_ID) || PROFILES.list[0]; }
var dirtyFlushTimer = 0, atomicMirrorTimer = 0;
const DIRTY_STORE = new Set();
const DIRTY_PENDING_BY_PROFILE = new Map();
const pendingNewCapByProfile = new Map();
const pendingNewDayByProfile = new Map();
const pendingLastBakByProfile = new Map();
let dirtyRetryCount = 0;
let dirtyFlushIsRetry = false;
const DIRTY_RETRY_DELAYS = [500, 1500, 3000, 6000, 12000];
function snapshotPendingStore(pid, kind, key, val){
  if(!pid || !kind || kind === 'profiles' || !key) return;
  let m = DIRTY_PENDING_BY_PROFILE.get(pid);
  if(!m){ m = new Map(); DIRTY_PENDING_BY_PROFILE.set(pid, m); }
  m.set(kind, { key, val });
}
function clearPendingStore(pid, kind){
  const m = DIRTY_PENDING_BY_PROFILE.get(pid);
  if(!m) return;
  m.delete(kind);
  if(!m.size) DIRTY_PENDING_BY_PROFILE.delete(pid);
}
function hasAnyDirtyPending(){
  for(const m of DIRTY_PENDING_BY_PROFILE.values()){
    if(m && m.size) return true;
  }
  return false;
}
function hasAnyDirtyState(){
  return DIRTY_STORE.size > 0 || hasAnyDirtyPending();
}
function hasDirtyProfileStores(){
  for(const k of DIRTY_STORE){
    if(k !== 'profiles' && k !== 'gameCache') return true;
  }
  for(const m of DIRTY_PENDING_BY_PROFILE.values()){
    if(!m) continue;
    for(const kind of m.keys()){
      if(kind !== 'gameCache') return true;
    }
  }
  return false;
}
function getStorageStatusEl(){
  try{
    if(typeof $ === 'function') return $('status');
    if(typeof document !== 'undefined' && document.getElementById) return document.getElementById('status');
  }catch(e){}
  return null;
}
function notifyStoragePersistError(msg){
  try{
    if(typeof showToast === 'function' && msg) showToast(msg);
  }catch(e){}
  try{
    const el = getStorageStatusEl();
    if(el){
      el.textContent = msg;
      el.className = 'err';
      if(el.dataset) el.dataset.storageErr = '1';
    }
  }catch(e){}
}
function clearStoragePersistError(){
  try{
    const el = getStorageStatusEl();
    if(el && el.dataset && el.dataset.storageErr === '1'){
      el.textContent = '';
      el.className = '';
      delete el.dataset.storageErr;
    }
  }catch(e){}
}
function clearDirtyTimerIfIdle(){
  if(!hasAnyDirtyState()){
    if(dirtyFlushTimer){ clearTimeout(dirtyFlushTimer); dirtyFlushTimer = 0; }
    dirtyRetryCount = 0;
    dirtyFlushIsRetry = false;
    clearStoragePersistError();
  }
}
function saveProfiles(){
  try{
    localStorage.setItem(PROFILES_KEY, JSON.stringify(PROFILES));
    DIRTY_STORE.delete('profiles');
    clearDirtyTimerIfIdle();
    scheduleNativeMirror();
  }catch(e){
    markStoreDirty('profiles');
  }
}

function initProfiles(){
  try{
    const raw = localStorage.getItem(PROFILES_KEY);
    if(raw){
      const parsed = JSON.parse(raw);
      if(parsed && Array.isArray(parsed.list) && parsed.list.length){
        PROFILES = parsed;
        if(!PROFILES.list.some(p => p.id === PROFILES.active)) PROFILES.active = PROFILES.list[0].id;
        PROFILE_ID = PROFILES.active;
        return;
      }
    }
  }catch(e){}
  // First v15 boot: check for legacy Nara data to migrate losslessly
  let hasLegacy = false;
  try{
    hasLegacy = !!(localStorage.getItem(LEGACY_KEYS.v3) || localStorage.getItem(LEGACY_KEYS.v2) ||
      localStorage.getItem(LEGACY_KEYS.v1) || localStorage.getItem(LEGACY_KEYS.prefs) ||
      localStorage.getItem(LEGACY_KEYS.posErr) || localStorage.getItem(LEGACY_KEYS.time));
  }catch(e){}
  PROFILES = JSON.parse(JSON.stringify(DEFAULT_PROFILES));
  PROFILE_ID = 'nara';
  if(hasLegacy){
    const copy = (oldK, newName) => {
      try{
        const v = localStorage.getItem(oldK);
        if(v !== null && localStorage.getItem('reps.p.nara.' + newName) === null){
          localStorage.setItem('reps.p.nara.' + newName, v);
        }
      }catch(e){}
    };
    copy(LEGACY_KEYS.v3, 'st');
    if(!localStorage.getItem('reps.p.nara.st')){
      if(localStorage.getItem(LEGACY_KEYS.v2)) copy(LEGACY_KEYS.v2, 'st');
      else if(localStorage.getItem(LEGACY_KEYS.v1)) copy(LEGACY_KEYS.v1, 'st_v1');
    }
    copy(LEGACY_KEYS.notes, 'notes');
    copy(LEGACY_KEYS.blitz, 'blitz');
    copy(LEGACY_KEYS.time, 'time');
    copy(LEGACY_KEYS.patch, 'patches');
    copy(LEGACY_KEYS.posErr, 'posErr');
    copy(LEGACY_KEYS.posM, 'posM');
    copy(LEGACY_KEYS.daily, 'daily');
    copy(LEGACY_KEYS.newDay, 'newDay');
    copy(LEGACY_KEYS.newCap, 'newCap');
    copy(LEGACY_KEYS.prefs, 'prefs');
    copy(LEGACY_KEYS.lastBak, 'lastBak');
    SHOW_FIRST_LAUNCH = false;
  } else {
    SHOW_FIRST_LAUNCH = true;
  }
  if(!SHOW_FIRST_LAUNCH) saveProfiles();
}
(function hydrateAndroidOriginAndSnapshot(){
  if(!window.AndroidBridge || location.protocol === 'file:') return;
  const nativeSaveCbs = new Map();
  let nativeSaveSeq = 0;
  window.__onNativeSaveResult = function(cbId, ok){
    const fn = nativeSaveCbs.get(cbId);
    if(!fn) return;
    nativeSaveCbs.delete(cbId);
    fn(!!ok);
  };
  if(typeof window.AndroidBridge.saveFileWithCallback === 'function'){
    window.downloadFile = function(fn, content, mime){
      return new Promise(resolve => {
        const cbId = 's' + (++nativeSaveSeq) + '_' + Date.now();
        nativeSaveCbs.set(cbId, resolve);
        try{
          window.AndroidBridge.saveFileWithCallback(String(fn || 'export.txt'), String(content || ''), String(mime || 'text/plain'), cbId);
        }catch(e){
          nativeSaveCbs.delete(cbId);
          resolve(false);
        }
      });
    };
  } else if(typeof window.AndroidBridge.saveFile === 'function'){
    window.downloadFile = async function(fn, content, mime){
      window.AndroidBridge.saveFile(String(fn || 'export.txt'), String(content || ''), String(mime || 'text/plain'));
      return true;
    };
  }
  try{
    if(localStorage.getItem('__v29_origin_migrated') !== '1' &&
       typeof window.AndroidBridge.readLegacyOriginDump === 'function'){
      const rawDump = window.AndroidBridge.readLegacyOriginDump();
      let anyCopyFailed = false;
      if(rawDump && rawDump.length > 2){
        const dump = JSON.parse(rawDump);
        if(isPlainObj(dump)){
          Object.keys(dump).forEach(k => {
            if(!isSafeMapKey(k) || k.endsWith('.gameCache')) return;
            if(!(k === PROFILES_KEY || k.startsWith('reps.p.'))) return;
            if(dump[k] != null && localStorage.getItem(k) === null){
              try{ localStorage.setItem(k, String(dump[k])); }catch(e){ anyCopyFailed = true; }
            }
          });
        }
      }
      if(!anyCopyFailed){
        try{ localStorage.setItem('__v29_origin_migrated', '1'); }catch(e){}
      }
    }
  }catch(e){}
  try{
    const lsKeys = [];
    for(let i = 0; i < localStorage.length; i++){
      const k = localStorage.key(i);
      if(k !== null) lsKeys.push(k);
    }
    const isStrictStKey = k => k.startsWith('reps.p.') && k.endsWith('.st') && k.length > 10 && k.slice(7, -3).indexOf('.') === -1;
    const isNonEmptyJsonObjStr = v => {
      if(v == null) return false;
      try{
        const p = JSON.parse(String(v));
        return isPlainObj(p) && Object.keys(p).length > 0;
      }catch(e){ return false; }
    };
    const lsKeySet = new Set(lsKeys);
    const hasProfilesKey = !!localStorage.getItem(PROFILES_KEY);
    const hasAnyStKey = lsKeys.some(isStrictStKey);
    let missingProfileSt = false;
    if(hasProfilesKey){
      try{
        const profParsed = JSON.parse(localStorage.getItem(PROFILES_KEY) || 'null');
        if(isPlainObj(profParsed) && Array.isArray(profParsed.list) && profParsed.list.length){
          missingProfileSt = profParsed.list.some(p => p && typeof p.id === 'string' && p.id && !lsKeySet.has('reps.p.' + p.id + '.st'));
        } else {
          missingProfileSt = !hasAnyStKey;
        }
      }catch(e){
        missingProfileSt = !hasAnyStKey;
      }
    }
    if((!hasProfilesKey || !hasAnyStKey || missingProfileSt) && typeof window.AndroidBridge.readAtomicSnapshot === 'function'){
      const rawSnap = window.AndroidBridge.readAtomicSnapshot();
      if(rawSnap && rawSnap.length > 2){
        const snap = JSON.parse(rawSnap);
        if(isPlainObj(snap) && isPlainObj(snap.kv)){
          const snapKeys = Object.keys(snap.kv).filter(k => isSafeMapKey(k) && !k.endsWith('.gameCache') && !k.endsWith('.ccSync') && !k.endsWith('.rehearsal') && !k.endsWith('.rivalRec') && (k === PROFILES_KEY || k.startsWith('reps.p.')));
          const snapHasNonEmptySt = snapKeys.some(k => isStrictStKey(k) && isNonEmptyJsonObjStr(snap.kv[k]));
          const missingNonEmptyStKeys = snapKeys.filter(k => isStrictStKey(k) && !lsKeySet.has(k) && isNonEmptyJsonObjStr(snap.kv[k]));
          const shouldRestore = !hasProfilesKey || (!hasAnyStKey && snapHasNonEmptySt) || (missingProfileSt && missingNonEmptyStKeys.length > 0);
          if(shouldRestore){
            let allowedKeys = snapKeys;
            if(hasProfilesKey && hasAnyStKey && missingProfileSt){
              const missingPids = new Set(missingNonEmptyStKeys.map(k => k.slice(7, -3)));
              allowedKeys = snapKeys.filter(k => {
                if(k === PROFILES_KEY) return true;
                if(!k.startsWith('reps.p.')) return false;
                const rest = k.slice(7);
                const dot = rest.indexOf('.');
                return dot > 0 && missingPids.has(rest.slice(0, dot));
              });
            }
            const priorityKeys = allowedKeys.filter(k => k === PROFILES_KEY || isStrictStKey(k));
            const restKeys = allowedKeys.filter(k => k !== PROFILES_KEY && !isStrictStKey(k));
            priorityKeys.concat(restKeys).forEach(k => {
              if(snap.kv[k] != null && localStorage.getItem(k) === null){
                try{ localStorage.setItem(k, String(snap.kv[k])); }catch(e){}
              }
            });
          }
        }
      }
    }
  }catch(e){}
})();
initProfiles();

const RIVAL_REC_DEFAULTS = {
  v: 1,
  duelW: 0, duelL: 0, duelD: 0, duelStreak: 0, duelBestStreak: 0,
  seedBest: 0, seedStreak: 0, seedLastYmd: '', seedLastScore: 0,
  seedW: 0, seedL: 0, seedD: 0,
  clashW: 0, clashL: 0, clashD: 0,
  lastRivalTs: 0
};
function defaultRivalRec(){
  return Object.assign({}, RIVAL_REC_DEFAULTS);
}
function sanitizeRivalRec(raw){
  const out = defaultRivalRec();
  if(!isPlainObj(raw)) return out;
  const keys = Object.keys(RIVAL_REC_DEFAULTS);
  for(let i = 0; i < keys.length; i++){
    const k = keys[i];
    if(k === 'v'){ out.v = 1; continue; }
    if(!hasOwn(raw, k)) continue;
    const val = raw[k];
    if(k === 'seedLastYmd'){
      out[k] = isValidDayKey(val) ? val : '';
    } else if(k === 'lastRivalTs'){
      out[k] = (typeof val === 'number' && Number.isFinite(val) && val >= 0 && val <= 8.64e15) ? (Math.floor(val) || 0) : 0;
    } else {
      out[k] = (typeof val === 'number' && Number.isFinite(val) && val >= 0) ? (Math.min(99999999, Math.floor(val)) || 0) : 0;
    }
  }
  try{
    if(JSON.stringify(out).length > 512) return defaultRivalRec();
  }catch(e){
    return defaultRivalRec();
  }
  return out;
}
function defaultGameCache(){
  return { user: '', users: { li: '', cc: '' }, games: [], newestTs: 0, newestTsBySrc: { li: 0, cc: 0 } };
}
let ST={}, NOTES={}, BLITZ_REC={bestScore:0,bestStreak:0};
let WORKOUT_REC = defaultWorkoutRec();
let RIVAL_REC = defaultRivalRec();
let CC_SYNC = defaultCcSync();
let REHEARSAL_LOG = [];
let STUDY_TIME={totalSec:0,days:{}}, sessionSec=0;
let sessionLastActiveAt=Date.now(), sessionDayKey='';
function maybeResetSession(now){
  const t = now || Date.now();
  const dk = localDayKey(new Date(t));
  if(!sessionDayKey){ sessionDayKey = dk; sessionLastActiveAt = t; return; }
  if(dk !== sessionDayKey){
    sessionSec = 0;
    if(typeof S !== 'undefined' && S) S.sessionStats = {done:0, lockedIn:0, goalToasted:false};
    sessionDayKey = dk;
    sessionLastActiveAt = t;
    if(typeof renderStudyTime === 'function') renderStudyTime();
  } else if(t - sessionLastActiveAt >= 30 * MIN){
    sessionSec = 0;
    if(typeof S !== 'undefined' && S) S.sessionStats = {done:0, lockedIn:0, goalToasted:!!(S.sessionStats && S.sessionStats.goalToasted)};
    sessionLastActiveAt = t;
    if(typeof renderStudyTime === 'function') renderStudyTime();
  }
}
let PATCHES={added:[], updated:{}, removed:[], groups:[]};
let POS_ERR={}, POS_M={};
let DAILY_STAT={day:'',streak:0,lastGoalDay:'',bypassDay:'',bonusDay:'',bonusNew:0,snap:null,avgSec:50};
let GAME_SCAN=null, GAP_SKIP=new Set();
let GAME_CACHE=defaultGameCache();
let PROFILE_TIERS={};
let REVLOG=[];
const ANKI_DEFAULTS={learnSteps:[10], relearnSteps:[10], gradIvl:1, easyIvl:4, lapseMult:0.5, maxIvl:180, leechAt:8, fsrsRet:0.90, hesitationNudge:true, loadBalance:false};
const VALID_GM_PLATFORMS=['all','li','cc'];
const GM_FILTER_DEFAULTS={speeds:['blitz','rapid','classical'], ratedOnly:false, pauseSkipOnHes:false, spotIncludeHes:false, platform:'all'};
const VALID_GM_SPEEDS=['bullet','blitz','rapid','classical'];
let RUNTIME_GROUPS = [];
function cloneGroupWrapper(g){
  return {
    id: g.id,
    name: g.name,
    side: (g.side === 'b' ? 'b' : 'w'),
    k: g.k || '',
    lines: Array.isArray(g.lines) ? g.lines : [],
    ok: []
  };
}
function allGroups(){
  const src = DATA.concat(Array.isArray(PATCHES.groups) ? PATCHES.groups : []);
  if(RUNTIME_GROUPS.length === src.length && RUNTIME_GROUPS.every((rg, i) => {
    const g = src[i];
    return !!(rg && g && rg.id === g.id && rg.name === g.name && rg.side === (g.side === 'b' ? 'b' : 'w') && rg.k === (g.k || '') && Array.isArray(g.lines) && rg.lines === g.lines);
  })){
    return RUNTIME_GROUPS;
  }
  return src.map(cloneGroupWrapper);
}
let DISK_MODE=false, diskTimer=null;

const VALID_ST_STATES = ['new', 'learning', 'review', 'relearning'];
const ST_NUM_FIELDS = ['reps', 'lapses', 'ivl', 'due', 'lastRev', 'S', 'D', 'ease', 's', 'modTs', 'learnTs', 'peekTs', 'stageIntroTs', 'partialTs'];
const ST_NONNEG_FIELDS = ['reps', 'lapses', 'ivl', 'due', 'lastRev', 'S', 's', 'modTs', 'learnTs', 'peekTs', 'stageIntroTs', 'partialTs', 'prevIvl', 'postRelearnS', 'pendingS', 'step', 'extFromPly', 'hardRun', 'partialRun', 'dDayBump', 'ease', 'm38', 'partialConfirmRetry', 'depthPly', 'stageIntroFromPly'];

function isValidStRec(v){
  if(!isPlainObj(v)) return false;
  if(v.state !== undefined && (typeof v.state !== 'string' || !VALID_ST_STATES.includes(v.state))) return false;
  for(let i = 0; i < ST_NONNEG_FIELDS.length; i++){
    const f = ST_NONNEG_FIELDS[i];
    if(hasOwn(v, f) && v[f] !== undefined){
      if(typeof v[f] !== 'number' || !Number.isFinite(v[f]) || v[f] < 0) return false;
      if((f==='due'||f==='lastRev'||f==='modTs'||f==='learnTs'||f==='peekTs'||f==='stageIntroTs'||f==='partialTs') && v[f] > 8.64e15) return false;
    }
  }
  if(hasOwn(v, 'D') && v.D !== undefined){
    if(typeof v.D !== 'number' || !Number.isFinite(v.D) || v.D < 0 || v.D > 10) return false;
  }
  if(hasOwn(v, 'prePartialD') && v.prePartialD !== undefined){
    if(typeof v.prePartialD !== 'number' || !Number.isFinite(v.prePartialD) || v.prePartialD < 0 || v.prePartialD > 10) return false;
  }
  if(typeof v.state === 'string' && VALID_ST_STATES.includes(v.state)) return true;
  for(let i = 0; i < ST_NUM_FIELDS.length; i++){
    const val = v[ST_NUM_FIELDS[i]];
    if(typeof val === 'number' && Number.isFinite(val)) return true;
  }
  return false;
}
function recTs(r){
  if(!isPlainObj(r)) return 0;
  const posNum = x => (typeof x === 'number' && Number.isFinite(x) && x > 0) ? x : 0;
  const mt = posNum(r.modTs);
  const due = posNum(r.due), ivl = posNum(r.ivl);
  const inf = (mt === 0 && due > 0 && (r.state==='learning'||r.state==='relearning') && ivl > 0 && ivl < 1)
    ? Math.max(0, due - ivl * DAY) : 0;
  return Math.max(mt, posNum(r.lastRev), posNum(r.learnTs), posNum(r.peekTs), posNum(r.stageIntroTs), posNum(r.partialTs), mt > 0 ? 0 : inf);
}
function isNewerRec(v, cur){
  if(!isValidStRec(v)) return false;
  if(!isValidStRec(cur)) return true;
  const vt = recTs(v), ct = recTs(cur);
  if(vt !== ct) return vt > ct;
  const num = x => (typeof x === 'number' && Number.isFinite(x)) ? x : 0;
  const va = num(v.reps) + num(v.lapses), ca = num(cur.reps) + num(cur.lapses);
  if(va !== ca) return va > ca;
  return num(v.due) > num(cur.due);
}
function clonePlainObj(src){
  const out = {};
  if(!isPlainObj(src)) return out;
  Object.keys(src).forEach(k => {
    if(!isSafeMapKey(k)) return;
    out[k] = src[k];
  });
  return out;
}
function cloneStRec(r){
  const copy = clonePlainObj(r);
  if(hasOwn(copy, 'pm')){
    if(isPlainObj(copy.pm)){
      copy.pm = clonePlainObj(copy.pm);
    } else {
      delete copy.pm;
    }
  }
  return copy;
}
function migrateMap(rawObj){
  const out={};
  if(!isPlainObj(rawObj)) return out;
  Object.keys(rawObj).forEach(k=>{
    if(!isSafeMapKey(k)) return;
    const perm = (window.LEGACY_MAP && hasOwn(window.LEGACY_MAP, k)) ? window.LEGACY_MAP[k] : k;
    if(!isSafeMapKey(perm)) return;
    const val = rawObj[k];
    if(isValidStRec(val)){
      if(!hasOwn(out, perm) || isNewerRec(val, out[perm])) out[perm] = cloneStRec(val);
    }
  });
  return out;
}
function mergeMaps(base, inc){
  const out={};
  if(isPlainObj(base)){
    Object.keys(base).forEach(k=>{
      if(!isSafeMapKey(k)) return;
      out[k] = base[k];
    });
  }
  if(!isPlainObj(inc)) return out;
  Object.keys(inc).forEach(k=>{
    if(!isSafeMapKey(k)) return;
    const v=inc[k];
    if(!isValidStRec(v)) return;
    const cur=hasOwn(out, k) ? out[k] : undefined;
    if(!cur || !isValidStRec(cur)){ out[k]=cloneStRec(v); return; }
    if(isNewerRec(v, cur)){
      const merged = cloneStRec(v);
      const hasPm = hasOwn(v, 'pm');
      if(!hasPm && isPlainObj(cur.pm)){
        const clonedPm = clonePlainObj(cur.pm);
        if(Object.keys(clonedPm).length) merged.pm = clonedPm;
      }
      const hasState = typeof v.state === 'string' && VALID_ST_STATES.includes(v.state);
      const hasModTs = typeof v.modTs === 'number' && Number.isFinite(v.modTs) && v.modTs > 0;
      const isPartial = !hasState;
      const isPartialOrLegacy = !hasState || !hasModTs;
      if(isPartial){
        const hasIncIvl = hasOwn(v, 'ivl');
        const ivlStateMismatch = hasIncIvl && (v.ivl >= 1) !== (cur.state === 'review');
        const stateCarrySet = new Set(['state','step','m16']);
        const transientSet = new Set(['partialTs','prePartialD','pendingS','partialConfirmRetry','peekTs','stageIntroTs','stageIntroFromPly','depthPly','warmupPending','partialRun','hardRun','dDay','dDayBump']);
        const carryFields = ['state','step','s','D','ivl','lapses','ease','seen','leech','prevIvl','postRelearnS','partialTs','prePartialD','pendingS','partialRun','hardRun','dDay','dDayBump','warmupPending','learnTs','peekTs','stageIntroTs','m13','m15','m16','m18','m23','m38','partialConfirmRetry','depthPly','stageIntroFromPly'];
        for(let i = 0; i < carryFields.length; i++){
          const f = carryFields[i];
          if(ivlStateMismatch && stateCarrySet.has(f)) continue;
          if(hasIncIvl && transientSet.has(f)) continue;
          if(!hasOwn(v, f) && cur[f] !== undefined) merged[f] = cur[f];
        }
        if(!hasOwn(v, 'S') && !hasOwn(v, 'ivl') && cur.S !== undefined){
          merged.S = cur.S;
        }
        if(!hasOwn(v, 'm17') && cur.m17 !== undefined && (hasOwn(v, 'S') || !hasOwn(v, 'ivl'))){
          merged.m17 = cur.m17;
        }
      }
      if(isPartialOrLegacy && merged.state === 'review'){
        if(!hasOwn(v, 'extPending') && cur.extPending){
          merged.extPending = cur.extPending;
        }
        if(!hasOwn(v, 'extFromPly') && typeof cur.extFromPly === 'number' && Number.isFinite(cur.extFromPly) && cur.extFromPly > 0){
          merged.extFromPly = cur.extFromPly;
        }
      }
      out[k] = merged;
    }
  });
  return out;
}
function patchCount(){
  return (PATCHES.added||[]).length + Object.keys(PATCHES.updated||{}).length + (PATCHES.removed||[]).length + (PATCHES.groups||[]).length;
}
function reconcilePatchesAgainstData(){
  let changed = false;
  const baseById={};
  DATA.forEach(g=>(g.lines||[]).forEach(l=>{ baseById[l.id]={g,l}; }));
  const origAdded = Array.isArray(PATCHES.added) ? PATCHES.added : [];
  if(PATCHES.added !== undefined && !Array.isArray(PATCHES.added)) changed = true;
  const remSet = new Set(Array.isArray(PATCHES.removed) ? PATCHES.removed : []);
  const nextAdded = [];
  origAdded.forEach(a=>{
    if(!isPlainObj(a) || typeof a.id !== 'string' || !isSafeMapKey(a.id)){ changed = true; return; }
    const ex=hasOwn(baseById, a.id) ? baseById[a.id] : null;
    if(!ex){ nextAdded.push(a); return; }
    const same = ex.g.id===a.gid && ex.l.m===a.m && ex.l.n===a.n &&
      (ex.l.i||'')===(a.i||'') && (ex.l.k||'')===(a.k||'') &&
      (ex.l.t||'')===(a.t||'') &&
      canonicalJson(ex.l.p||{})===canonicalJson(a.p||{}) &&
      canonicalJson(ex.l.c||{})===canonicalJson(a.c||{});
    if(same && !remSet.has(a.id)){ changed = true; return; }
    if(ex.g.id===a.gid && !remSet.has(a.id)){
      const diff={};
      if(a.m!==ex.l.m) diff.m=a.m;
      if(a.n!==ex.l.n) diff.n=a.n;
      if(a.i!==undefined && (a.i||'')!==(ex.l.i||'')) diff.i=a.i||'';
      if(a.k!==undefined && (a.k||'')!==(ex.l.k||'')) diff.k=a.k||'';
      if(a.t!==undefined && (a.t||'')!==(ex.l.t||'')) diff.t=a.t||'';
      if(a.p!==undefined && canonicalJson(a.p||{})!==canonicalJson(ex.l.p||{})) diff.p=a.p;
      if(a.c!==undefined && canonicalJson(a.c||{})!==canonicalJson(ex.l.c||{})) diff.c=a.c;
      PATCHES.updated=isPlainObj(PATCHES.updated)?PATCHES.updated:{};
      const prevU = hasOwn(PATCHES.updated, a.id) && isPlainObj(PATCHES.updated[a.id]) ? clonePlainObj(PATCHES.updated[a.id]) : {};
      if(Object.keys(diff).length > 0){
        if(a.m===ex.l.m) delete prevU.m;
        if(a.n===ex.l.n) delete prevU.n;
        if(a.i!==undefined && (a.i||'')===(ex.l.i||'')) delete prevU.i;
        if(a.k!==undefined && (a.k||'')===(ex.l.k||'')) delete prevU.k;
        if(a.t!==undefined && (a.t||'')===(ex.l.t||'')) delete prevU.t;
        if(a.p!==undefined && canonicalJson(a.p||{})===canonicalJson(ex.l.p||{})) delete prevU.p;
        if(a.c!==undefined && canonicalJson(a.c||{})===canonicalJson(ex.l.c||{})) delete prevU.c;
      }
      const nextU = Object.assign(prevU, diff);
      if(Object.keys(nextU).length) PATCHES.updated[a.id] = nextU;
      else delete PATCHES.updated[a.id];
      changed = true;
      return;
    }
    nextAdded.push(a);
  });
  PATCHES.added = nextAdded;
  if(!isPlainObj(PATCHES.updated)){ PATCHES.updated = {}; changed = true; }
  Object.keys(PATCHES.updated).forEach(id=>{
    if(!isSafeMapKey(id) || !hasOwn(baseById, id) || !isPlainObj(PATCHES.updated[id])){ delete PATCHES.updated[id]; changed = true; return; }
    const ex=baseById[id], u=PATCHES.updated[id];
    const same = (u.m===undefined || u.m===ex.l.m) && (u.n===undefined || u.n===ex.l.n) && (u.i===undefined || u.i===(ex.l.i||'')) &&
      (u.k===undefined || u.k===(ex.l.k||'')) && (u.t===undefined || u.t===(ex.l.t||'')) &&
      (u.p===undefined || canonicalJson(u.p||{})===canonicalJson(ex.l.p||{})) &&
      (u.c===undefined || canonicalJson(u.c||{})===canonicalJson(ex.l.c||{}));
    if(same){ delete PATCHES.updated[id]; changed = true; }
  });
  const origRem = Array.isArray(PATCHES.removed) ? PATCHES.removed : [];
  const nextRem = origRem.filter(id=>typeof id==='string' && hasOwn(baseById, id));
  if(nextRem.length !== origRem.length || !Array.isArray(PATCHES.removed)) changed = true;
  PATCHES.removed = nextRem;
  const baseGids = new Set(DATA.map(g=>g.id));
  const origGrp = Array.isArray(PATCHES.groups) ? PATCHES.groups : [];
  const nextGrp = [];
  origGrp.forEach(g => {
    if(!isPlainObj(g) || !isSafeMapKey(g.id) || (g.side !== 'w' && g.side !== 'b') || !Array.isArray(g.lines) || baseGids.has(g.id)){
      changed = true;
      return;
    }
    if(hasOwn(g, 'ok') || hasOwn(g, 'peers')){
      const cg = clonePlainObj(g);
      delete cg.ok;
      delete cg.peers;
      nextGrp.push(cg);
      changed = true;
    } else {
      nextGrp.push(g);
    }
  });
  if(nextGrp.length !== origGrp.length || !Array.isArray(PATCHES.groups)) changed = true;
  PATCHES.groups = nextGrp;
  if(changed) savePatches();
}

function sanitizeDailyStat(raw){
  const out = {day:'',streak:0,lastGoalDay:'',bypassDay:'',bonusDay:'',bonusNew:0,snap:null,avgSec:50};
  if(!isPlainObj(raw)) return out;
  const c = clonePlainObj(raw);
  ['day', 'lastGoalDay', 'bypassDay', 'bonusDay'].forEach(f => {
    if(c[f] !== undefined && c[f] !== '' && !isValidDayKey(c[f])) delete c[f];
  });
  if(c.streak !== undefined && finiteNonNeg(c.streak) === null) delete c.streak;
  if(c.bonusNew !== undefined && finiteNonNeg(c.bonusNew) === null) delete c.bonusNew;
  if(c.avgSec !== undefined && finiteNonNeg(c.avgSec) === null) delete c.avgSec;
  if(c.snap !== null && c.snap !== undefined){
    const s = c.snap;
    const okSnap = isPlainObj(s) && s.v === 6 && Array.isArray(s.ids) &&
      (s.revIds === undefined || Array.isArray(s.revIds)) &&
      (s.newIds === undefined || Array.isArray(s.newIds));
    if(!okSnap){
      delete c.snap;
    } else {
      const cleanIdList = arr => {
        if(!Array.isArray(arr)) return [];
        const seen = new Set(), outIds = [];
        for(let i = 0; i < arr.length; i++){
          const id = arr[i];
          if(isSafeMapKey(id) && !seen.has(id)){ seen.add(id); outIds.push(id); }
        }
        return outIds;
      };
      const ids = cleanIdList(s.ids);
      const idSet = new Set(ids);
      const revIds = cleanIdList(s.revIds);
      const newIds = cleanIdList(s.newIds).filter(id => !idSet.has(id));
      const na = finiteNonNeg(s.newAllow), ro = finiteNonNeg(s.rolled), rr = finiteNonNeg(s.rolledRev), rl = finiteNonNeg(s.rolledLearn);
      c.snap = {
        v: 6,
        ids,
        revIds,
        newIds,
        newAllow: na !== null ? na : 0,
        rolled: ro !== null ? ro : 0,
        rolledRev: rr !== null ? rr : 0,
        rolledLearn: rl !== null ? rl : 0
      };
    }
  }
  Object.assign(out, c);
  if(out.avgSec < 30) out.avgSec = 50;
  else if(out.avgSec > 120) out.avgSec = 120;
  return out;
}
function parsePrefsObj(pr){
  const out = {};
  if(!isPlainObj(pr)) return out;
  if(['all','core','extra','trap','hard'].includes(pr.filt)) out.filt = pr.filt;
  if(typeof pr.showArrows==='boolean') out.showArrows = pr.showArrows;
  if(typeof pr.recallMode==='boolean') out.recallMode = pr.recallMode;
  if(typeof pr.muted==='boolean') out.muted = pr.muted;
  if(typeof pr.haptics==='boolean') out.haptics = pr.haptics;
  if(typeof pr.theme==='number' && Number.isInteger(pr.theme) && pr.theme>=0 && pr.theme<THEMES.length) out.theme = pr.theme;
  if(['smart','full','branch'].includes(pr.startMode)) out.startMode = pr.startMode;
  else if(pr.branchJump) out.startMode = 'branch';
  else if(pr.autoSkip === false) out.startMode = 'full';
  if(typeof pr.hideName==='boolean') out.hideName = pr.hideName;
  if(typeof pr.autoNext==='boolean') out.autoNext = pr.autoNext;
  if(typeof pr.showPlans==='boolean') out.showPlans = pr.showPlans;
  if(typeof pr.showAllTabs==='boolean') out.showAllTabs = pr.showAllTabs;
  if(typeof pr.advTools==='boolean') out.advTools = pr.advTools;
  if(isPlainObj(pr.anki)){
    const anki = Object.assign({}, ANKI_DEFAULTS, clonePlainObj(pr.anki));
    anki.learnSteps = sanitizeStepArr(anki.learnSteps, ANKI_DEFAULTS.learnSteps);
    anki.relearnSteps = sanitizeStepArr(anki.relearnSteps, ANKI_DEFAULTS.relearnSteps);
    if(typeof anki.fsrsRet !== 'number' || !Number.isFinite(anki.fsrsRet) || ![0.85, 0.90, 0.93].includes(anki.fsrsRet)) anki.fsrsRet = ANKI_DEFAULTS.fsrsRet;
    if(typeof anki.hesitationNudge !== 'boolean') anki.hesitationNudge = true;
    if(typeof anki.loadBalance !== 'boolean') anki.loadBalance = false;
    out.anki = anki;
  }
  if(['beginner','casual','club','strong','master'].includes(pr.sparDiff)) out.sparDiff = pr.sparDiff;
  if(typeof pr.budgetMin==='number' && Number.isFinite(pr.budgetMin) && pr.budgetMin>=5) out.budgetMin = pr.budgetMin;
  if(typeof pr.maxRevDay==='number' && Number.isFinite(pr.maxRevDay) && [0,15,20,25,35,50].includes(pr.maxRevDay)) out.maxRevDay = pr.maxRevDay;
  if(pr.pgnFmt === 'tree' || pr.pgnFmt === 'flat') out.pgnFmt = pr.pgnFmt;
  if(Array.isArray(pr.activeGids)){
    const ag = pr.activeGids.filter(x => typeof x === 'string' && x);
    if(ag.length) out.activeGids = ag.slice();
  }
  if(Array.isArray(pr.focusGids)) out.focusGids = [...new Set(pr.focusGids.filter(x => typeof x === 'string' && x))];
  if(isPlainObj(pr.gmFilter)){
    const gmf = {};
    if(Array.isArray(pr.gmFilter.speeds)){
      gmf.speeds = [...new Set(pr.gmFilter.speeds.filter(x => VALID_GM_SPEEDS.includes(x)))];
    }
    if(typeof pr.gmFilter.ratedOnly==='boolean') gmf.ratedOnly = pr.gmFilter.ratedOnly;
    if(typeof pr.gmFilter.pauseSkipOnHes==='boolean') gmf.pauseSkipOnHes = pr.gmFilter.pauseSkipOnHes;
    if(typeof pr.gmFilter.spotIncludeHes==='boolean') gmf.spotIncludeHes = pr.gmFilter.spotIncludeHes;
    if(VALID_GM_PLATFORMS.includes(pr.gmFilter.platform)) gmf.platform = pr.gmFilter.platform;
    out.gmFilter = gmf;
  }
  if(isPlainObj(pr.newRot)){
    const nr = pr.newRot;
    const clampStreak = v => {
      const n = Math.floor(Number(v));
      return Number.isFinite(n) ? Math.max(0, Math.min(2, n)) : 0;
    };
    const fs = isPlainObj(nr.focusStreak) ? nr.focusStreak : {};
    out.newRot = {
      lastSide: (nr.lastSide==='w' || nr.lastSide==='b' || nr.lastSide==='') ? nr.lastSide : '',
      focusStreak: { w: clampStreak(fs.w), b: clampStreak(fs.b) },
      recentNewGids: Array.isArray(nr.recentNewGids)
        ? [...new Set(nr.recentNewGids.filter(x => typeof x === 'string' && x))].slice(0, 32)
        : [],
      lastLineId: typeof nr.lastLineId==='string' ? nr.lastLineId : ''
    };
  }
  return out;
}
function applyParsedPrefs(parsed){
  if(!isPlainObj(parsed)) return;
  const scalarKeys = ['filt','showArrows','recallMode','muted','haptics','theme','startMode','hideName','autoNext','showPlans','showAllTabs','advTools','sparDiff','budgetMin','maxRevDay','pgnFmt'];
  scalarKeys.forEach(k => { if(hasOwn(parsed, k)) S[k] = parsed[k]; });
  if(hasOwn(parsed, 'anki')) S.anki = Object.assign({}, ANKI_DEFAULTS, parsed.anki);
  if(hasOwn(parsed, 'activeGids')) S.activeGids = parsed.activeGids.slice();
  if(hasOwn(parsed, 'focusGids')) S.focusGids = parsed.focusGids.slice();
  if(hasOwn(parsed, 'gmFilter')) S.gmFilter = Object.assign({}, S.gmFilter, parsed.gmFilter);
  if(hasOwn(parsed, 'newRot')) S.newRot = {
    lastSide: parsed.newRot.lastSide,
    focusStreak: Object.assign({}, parsed.newRot.focusStreak),
    recentNewGids: parsed.newRot.recentNewGids.slice(),
    lastLineId: parsed.newRot.lastLineId
  };
}
function loadPrefsForProfile(){
  const prof = currentProfile();
  const defActive = (prof && PROFILE_PRESETS[prof.preset || prof.id]) ? PROFILE_PRESETS[prof.preset || prof.id].slice() : PROFILE_PRESETS.nara.slice();
  const isNaraProf = !!(prof && (prof.id === 'nara' || prof.preset === 'nara'));
  S.filt = 'core'; S.showArrows = true; S.recallMode = false; S.muted = false; S.haptics = true;
  S.startMode = 'smart'; S.theme = 0; S.hideName = true; S.autoNext = true;
  S.showPlans = false; S.budgetMin = 25; S.maxRevDay = 0; S.showAllTabs = false; S.sparDiff = 'club'; S.advTools = (PROFILE_ID === 'nara'); S.pgnFmt = 'tree';
  S.anki = Object.assign({}, ANKI_DEFAULTS);
  S.activeGids = defActive;
  S.focusGids = isNaraProf ? ['sc','dr'] : [];
  S.gmFilter = { speeds: GM_FILTER_DEFAULTS.speeds.slice(), ratedOnly: false, pauseSkipOnHes: false, spotIncludeHes: false, platform: 'all' };
  S.newRot = { lastSide: '', focusStreak: { w: 0, b: 0 }, recentNewGids: [], lastLineId: '' };
  let v20Migrated = false;
  let pr = {};
  try{
    pr = JSON.parse(localStorage.getItem(pKey('prefs'))||'{}') || {};
    applyParsedPrefs(parsePrefsObj(pr));
  }catch(e){}
  if(isNaraProf && !pr.v20){
    if(S.activeGids.includes('ck') && !S.activeGids.includes('dr')){
      S.activeGids = S.activeGids.map(g => g === 'ck' ? 'dr' : g);
      v20Migrated = true;
    }
    S._clearSnapOnLoad = v20Migrated;
    if(!SHOW_FIRST_LAUNCH) savePrefs();
  }
}

function loadStorage(){
  const keepProfilesDirty = DIRTY_STORE.has('profiles');
  const droppedDirty = [];
  DIRTY_STORE.forEach(k => { if(k !== 'profiles') droppedDirty.push(k); });
  const activePending = DIRTY_PENDING_BY_PROFILE.get(PROFILE_ID);
  if(activePending){
    activePending.forEach((_, k) => { if(!droppedDirty.includes(k)) droppedDirty.push(k); });
    DIRTY_PENDING_BY_PROFILE.delete(PROFILE_ID);
  }
  DIRTY_STORE.clear();
  pendingNewCapByProfile.delete(PROFILE_ID);
  pendingNewDayByProfile.delete(PROFILE_ID);
  pendingLastBakByProfile.delete(PROFILE_ID);
  if(keepProfilesDirty){
    DIRTY_STORE.add('profiles');
  } else if(!hasAnyDirtyPending()){
    if(dirtyFlushTimer){ clearTimeout(dirtyFlushTimer); dirtyFlushTimer = 0; }
    dirtyRetryCount = 0;
    dirtyFlushIsRetry = false;
    clearStoragePersistError();
  }
  if(droppedDirty.length){
    window.__lastDroppedDirtyStores = droppedDirty.slice();
    const warnMsg = 'Warning: reloaded profile with unsaved changes (' + droppedDirty.join(', ') + ')';
    if(typeof console !== 'undefined' && console.warn) console.warn(warnMsg);
    notifyStoragePersistError(warnMsg);
  }
  NOTES={}; BLITZ_REC={bestScore:0,bestStreak:0}; WORKOUT_REC=defaultWorkoutRec(); RIVAL_REC=defaultRivalRec(); CC_SYNC=defaultCcSync(); REHEARSAL_LOG=[]; STUDY_TIME={totalSec:0,days:{}};
  PATCHES={added:[], updated:{}, removed:[], groups:[]};
  POS_ERR={}; POS_M={}; ST={};
  DAILY_STAT={day:'',streak:0,lastGoalDay:'',bypassDay:'',bonusDay:'',bonusNew:0,snap:null,avgSec:50};
  GAP_SKIP=new Set();
  GAME_CACHE=defaultGameCache();
  PROFILE_TIERS={};
  REVLOG=[];
  try{ NOTES=sanitizeStringMap(JSON.parse(localStorage.getItem(pKey('notes'))||'{}')); }catch(e){ NOTES={}; }
  try{ BLITZ_REC=sanitizeBlitzRec(JSON.parse(localStorage.getItem(pKey('blitz'))||'{}')); }catch(e){ BLITZ_REC={bestScore:0,bestStreak:0}; }
  try{ WORKOUT_REC=sanitizeWorkoutRec(JSON.parse(localStorage.getItem(pKey('workoutRec'))||'{}')); }catch(e){ WORKOUT_REC=defaultWorkoutRec(); }
  try{ RIVAL_REC=sanitizeRivalRec(JSON.parse(localStorage.getItem(pKey('rivalRec'))||'{}')); }catch(e){ RIVAL_REC=defaultRivalRec(); }
  try{ CC_SYNC=sanitizeCcSync(JSON.parse(localStorage.getItem(pKey('ccSync'))||'{}')); }catch(e){ CC_SYNC=defaultCcSync(); }
  try{ REHEARSAL_LOG=sanitizeRehearsalLog(JSON.parse(localStorage.getItem(pKey('rehearsal'))||'[]')); }catch(e){ REHEARSAL_LOG=[]; }
  try{ STUDY_TIME=sanitizeStudyTime(JSON.parse(localStorage.getItem(pKey('time'))||'{}')); }catch(e){ STUDY_TIME={totalSec:0,days:{}}; }
  try{ POS_ERR=sanitizePosErrMap(JSON.parse(localStorage.getItem(pKey('posErr'))||'{}')); }catch(e){ POS_ERR={}; }
  try{ POS_M=sanitizePosMMap(JSON.parse(localStorage.getItem(pKey('posM'))||'{}')); }catch(e){ POS_M={}; }
  try{
    DAILY_STAT = sanitizeDailyStat(JSON.parse(localStorage.getItem(pKey('daily'))||'{}'));
  }catch(e){}
  if(S._clearSnapOnLoad){ DAILY_STAT.snap = null; saveDailyStat(); S._clearSnapOnLoad = false; }
  try{ const gs=JSON.parse(localStorage.getItem(pKey('gapSkip'))||'[]'); if(Array.isArray(gs)) GAP_SKIP=new Set(gs.filter(x=>typeof x==='string')); }catch(e){}
  try{
    const gc=JSON.parse(localStorage.getItem(pKey('gameCache'))||'null');
    if(isPlainObj(gc)){
      const validSrcs = ['li', 'cc', 'raw'];
      const cmpGame = (a, b) => ((+b.ts || 0) - (+a.ts || 0)) || String(b.id).localeCompare(String(a.id));
      const liList = [], ccList = [], rawList = [];
      if(Array.isArray(gc.games)){
        for(let i = 0; i < gc.games.length; i++){
          const g = gc.games[i];
          if(!isPlainObj(g) || !g.id || !Array.isArray(g.sans)) continue;
          const sg = clonePlainObj(g);
          sg.src = validSrcs.includes(g.src) ? g.src : 'li';
          if(hasOwn(sg, 'oppName')){
            sg.oppName = (typeof g.oppName === 'string') ? g.oppName.slice(0, 48) : '';
          }
          if(hasOwn(sg, 'uuid')){
            sg.uuid = (typeof g.uuid === 'string') ? g.uuid.slice(0, 100) : '';
          }
          if(hasOwn(sg, 'endTimeSec')){
            sg.endTimeSec = (typeof g.endTimeSec === 'number' && Number.isFinite(g.endTimeSec) && g.endTimeSec > 0) ? Math.floor(g.endTimeSec) : 0;
          }
          if(hasOwn(sg, 'isWin')){
            sg.isWin = !!g.isWin;
          }
          if(sg.src === 'cc') ccList.push(sg);
          else if(sg.src === 'raw') rawList.push(sg);
          else liList.push(sg);
        }
      }
      liList.sort(cmpGame);
      ccList.sort(cmpGame);
      rawList.sort(cmpGame);
      const games = liList.slice(0, 150).concat(ccList.slice(0, 150), rawList.slice(0, 150)).sort(cmpGame);
      let maxTs = 0, maxLi = 0, maxCc = 0;
      games.forEach(g => {
        const ts = (typeof g.ts === 'number' && Number.isFinite(g.ts) && g.ts > 0) ? g.ts : 0;
        if(ts > maxTs) maxTs = ts;
        if(g.src === 'cc'){ if(ts > maxCc) maxCc = ts; }
        else if(g.src === 'li'){ if(ts > maxLi) maxLi = ts; }
      });
      const legacyUser = typeof gc.user === 'string' ? gc.user.trim().slice(0, 64) : '';
      const rawUsers = isPlainObj(gc.users) ? gc.users : {};
      const hasLi = games.some(g => g.src === 'li');
      const hasCc = games.some(g => g.src === 'cc');
      const users = {
        li: typeof rawUsers.li === 'string' ? rawUsers.li.trim().slice(0, 64) : '',
        cc: typeof rawUsers.cc === 'string' ? rawUsers.cc.trim().slice(0, 64) : ''
      };
      if(!users.li && legacyUser && (hasLi || !hasCc)) users.li = legacyUser;
      if(!users.cc && legacyUser && hasCc && !hasLi) users.cc = legacyUser;
      GAME_CACHE = {
        user: legacyUser || users.li || users.cc || '',
        users,
        games,
        newestTs: maxTs,
        newestTsBySrc: { li: maxLi, cc: maxCc }
      };
    }
  }catch(e){ GAME_CACHE=defaultGameCache(); }
  try{ PROFILE_TIERS=sanitizeTiersMap(JSON.parse(localStorage.getItem(pKey('tiers'))||'{}')); }catch(e){ PROFILE_TIERS={}; }
  try{ const rl=JSON.parse(localStorage.getItem(pKey('revlog'))||'[]'); if(Array.isArray(rl)) REVLOG=sanitizeRevlog(rl).slice(-2000); }catch(e){ REVLOG=[]; }
  try{
    const pRaw=localStorage.getItem(pKey('patches'));
    if(pRaw) PATCHES=sanitizePatchesObj(JSON.parse(pRaw));
    if(PROFILE_ID==='nara'){
      const cRaw=localStorage.getItem(LEGACY_KEYS.cust);
      if(cRaw){
        const oldCust=JSON.parse(cRaw);
        if(Array.isArray(oldCust)){
          let migratedCust = false;
          oldCust.forEach(cl=>{
            if(isPlainObj(cl) && typeof cl.id==='string' && cl.id && !UNSAFE_MAP_KEYS.has(cl.id) && !PATCHES.added.some(x=>x.id===cl.id)){
              PATCHES.added.push(clonePlainObj(cl));
              migratedCust = true;
            }
          });
          if(migratedCust){ savePatches(); localStorage.removeItem(LEGACY_KEYS.cust); }
        }
      }
    }
  }catch(e){ PATCHES={added:[],updated:{},removed:[],groups:[]}; }
  reconcilePatchesAgainstData();
  try{
    const raw=localStorage.getItem(pKey('st'));
    if(raw){ ST=migrateMap(JSON.parse(raw)||{}); }
    else if(PROFILE_ID==='nara'){
      const v1=localStorage.getItem('reps.p.nara.st_v1');
      if(v1){
        const old=JSON.parse(v1), now=Date.now(), tmp={};
        if(isPlainObj(old)){
          Object.keys(old).forEach(id=>{
            if(!isSafeMapKey(id) || !isPlainObj(old[id])) return;
            const s=finiteNonNeg(old[id].s)||0, ivl=s>=3?7:s===2?3:s===1?1:0;
            tmp[id]={reps:s,ivl,ease:2.5,due:ivl?now+ivl*DAY:0,lapses:0,s};
          });
          ST=migrateMap(tmp); save();
        }
      }
    }
  }catch(e){ ST={}; }
  if(typeof migrateSt15 === 'function') migrateSt15();
  if(typeof migrateSt16 === 'function') migrateSt16();
  if(typeof migrateSt17 === 'function') migrateSt17();
  if(typeof migrateSt18 === 'function') migrateSt18();
  if(typeof migrateSt23 === 'function') migrateSt23();
  if(typeof migrateSt38 === 'function') migrateSt38();
}

function cancelDiskSaveTimer(){
  if(diskTimer){ clearTimeout(diskTimer); diskTimer = null; }
}

function scheduleDiskSave(){
  if(!DISK_MODE) return;
  cancelDiskSaveTimer();
  const reqPid = PROFILE_ID;
  const reqProfile = currentProfile();
  const bodyStr = JSON.stringify({v:4, profile:reqProfile, ts:Date.now(), st:ST, notes:NOTES, blitz:BLITZ_REC});
  diskTimer=setTimeout(async()=>{
    diskTimer = null;
    if(!DISK_MODE) return;
    try{
      await fetch('/api/progress?profile=' + encodeURIComponent(reqPid), {
        method:'POST',
        headers:{'Content-Type':'application/json'},
        body:bodyStr
      });
    }catch(e){}
  }, 250);
}

async function persistRepertoireToDisk(){
  if(!DISK_MODE) return false;
  const reqPid = PROFILE_ID;
  const multiProf = !!(typeof PROFILES !== 'undefined' && PROFILES && Array.isArray(PROFILES.list) && PROFILES.list.length > 1);
  const keepGroups = (multiProf && Array.isArray(PATCHES.groups) && PATCHES.groups.length) ? PATCHES.groups.slice() : [];
  try{
    const effAll = getEffectiveData();
    const keepGidSet = new Set(keepGroups.map(g => g.id));
    const eff = keepGidSet.size ? effAll.filter(g => !keepGidSet.has(g.id)) : effAll;
    const res=await fetch('/api/repertoire?profile=' + encodeURIComponent(reqPid), {
      method:'POST',
      headers:{'Content-Type':'application/json'},
      body:JSON.stringify(eff)
    });
    if(PROFILE_ID !== reqPid) return false;
    const j=await res.json();
    if(PROFILE_ID !== reqPid) return false;
    if(j && j.ok){
      window.DATA = eff;
      PATCHES = {added:[], updated:{}, removed:[], groups:keepGroups};
      savePatches();
      rebuildRepertoire();
      return true;
    }
  }catch(e){}
  return false;
}

async function initDiskSync(){
  if(location.protocol==='file:' || location.hostname==='appassets.androidplatform.net' || location.hostname==='appassets.local') return;
  const reqPid = PROFILE_ID;
  try{
    const ping=await fetch('/api/ping', {cache:'no-store'});
    if(PROFILE_ID !== reqPid || !ping.ok) return;
    const pj=await ping.json();
    if(PROFILE_ID !== reqPid || !pj || !pj.ok) return;
    DISK_MODE=true;
    const badge=$('diskBadge');
    if(badge){ badge.style.display='inline-flex'; badge.classList.add('on'); badge.textContent='💾 Disk Sync'; }
    const res=await fetch('/api/progress?profile=' + encodeURIComponent(reqPid), {cache:'no-store'});
    if(PROFILE_ID !== reqPid) return;
    if(res.ok){
      const disk=await res.json();
      if(PROFILE_ID !== reqPid) return;
      if(isPlainObj(disk) && isPlainObj(disk.profile) && typeof disk.profile.id === 'string' && disk.profile.id && disk.profile.id !== PROFILE_ID) return;
      if(isPlainObj(disk) && isPlainObj(disk.st) && Object.keys(disk.st).length){
        ST=mergeMaps(ST, migrateMap(disk.st));
        migrateSt15(); migrateSt16(); migrateSt17(); migrateSt18(); migrateSt23(); migrateSt38();
        DAILY_STAT.snap=null; saveDailyStat();
        if(isPlainObj(disk.notes)) NOTES=Object.assign(sanitizeStringMap(NOTES), sanitizeStringMap(disk.notes));
        if(isPlainObj(disk.blitz)){
          const db = sanitizeBlitzRec(disk.blitz);
          BLITZ_REC.bestScore=Math.max(BLITZ_REC.bestScore||0, db.bestScore);
          BLITZ_REC.bestStreak=Math.max(BLITZ_REC.bestStreak||0, db.bestStreak);
        }
        save(); saveNotes(); saveBlitz();
        buildTabs(); buildStructSel(); buildSel(); render();
      } else if(Object.keys(ST).length || Object.keys(NOTES).length){
        scheduleDiskSave();
      }
    }
    if(patchCount()>0){
      const ok=await persistRepertoireToDisk();
      if(PROFILE_ID !== reqPid) return;
      if(ok){ buildTabs(); buildStructSel(); buildSel(); render(); }
    }
  }catch(e){}
}

function buildNativeSnapshotPayload(){
  const kv = {};
  for(let i = 0; i < localStorage.length; i++){
    const k = localStorage.key(i);
    if(k && !k.endsWith('.gameCache') && !k.endsWith('.ccSync') && !k.endsWith('.rehearsal') && !k.endsWith('.rivalRec') && (k === PROFILES_KEY || k.startsWith('reps.p.'))){
      kv[k] = localStorage.getItem(k);
    }
  }
  return JSON.stringify({v:29, ts:Date.now(), kv});
}

function flushNativeMirrorNow(force){
  if(atomicMirrorTimer){ clearTimeout(atomicMirrorTimer); atomicMirrorTimer = 0; }
  if(location.protocol === 'file:' || !window.AndroidBridge) return;
  try{
    const payload = buildNativeSnapshotPayload();
    if(force === true && typeof window.AndroidBridge.writeAtomicSnapshotForce === 'function'){
      window.AndroidBridge.writeAtomicSnapshotForce(payload);
    } else if(typeof window.AndroidBridge.writeAtomicSnapshot === 'function'){
      window.AndroidBridge.writeAtomicSnapshot(payload);
    }
  }catch(e){}
}

function scheduleNativeMirror(){
  if(location.protocol === 'file:' || !window.AndroidBridge || typeof window.AndroidBridge.writeAtomicSnapshot !== 'function') return;
  if(atomicMirrorTimer) clearTimeout(atomicMirrorTimer);
  atomicMirrorTimer = setTimeout(()=>{
    atomicMirrorTimer = 0;
    try{ window.AndroidBridge.writeAtomicSnapshot(buildNativeSnapshotPayload()); }catch(e){}
  }, 650);
}

function flushDirtyStorageNow(){
  if(dirtyFlushTimer){ clearTimeout(dirtyFlushTimer); dirtyFlushTimer = 0; }
  dirtyFlushIsRetry = false;
  if(!hasAnyDirtyState()){ dirtyRetryCount = 0; clearStoragePersistError(); return; }
  const quotaSkipLabels = { gameCache: 'game cache', ccSync: 'Chess.com sync cache', rehearsal: 'rehearsal log', rivalRec: 'rivalry record' };
  const writers = {
    profiles:  () => [PROFILES_KEY, JSON.stringify(PROFILES)],
    st:        () => [pKey('st'), JSON.stringify(ST)],
    notes:     () => [pKey('notes'), JSON.stringify(NOTES)],
    patches:   () => [pKey('patches'), JSON.stringify(PATCHES)],
    blitz:     () => [pKey('blitz'), JSON.stringify(BLITZ_REC)],
    workoutRec:() => [pKey('workoutRec'), JSON.stringify(WORKOUT_REC)],
    rivalRec:  () => [pKey('rivalRec'), JSON.stringify(sanitizeRivalRec(RIVAL_REC))],
    ccSync:    () => { CC_SYNC = sanitizeCcSync(CC_SYNC); return [pKey('ccSync'), JSON.stringify(CC_SYNC)]; },
    rehearsal: () => { if(REHEARSAL_LOG.length > 100) REHEARSAL_LOG = REHEARSAL_LOG.slice(-100); return [pKey('rehearsal'), JSON.stringify(REHEARSAL_LOG)]; },
    time:      () => [pKey('time'), JSON.stringify(STUDY_TIME)],
    posErr:    () => [pKey('posErr'), JSON.stringify(POS_ERR)],
    posM:      () => [pKey('posM'), JSON.stringify(POS_M)],
    daily:     () => [pKey('daily'), JSON.stringify(DAILY_STAT)],
    gapSkip:   () => [pKey('gapSkip'), JSON.stringify([...GAP_SKIP])],
    gameCache: () => [pKey('gameCache'), JSON.stringify(GAME_CACHE)],
    tiers:     () => [pKey('tiers'), JSON.stringify(PROFILE_TIERS)],
    prefs:     () => [pKey('prefs'), serializePrefs()],
    newDay:    () => { const nd = pendingNewDayByProfile.get(PROFILE_ID); return nd ? [pKey('newDay'), JSON.stringify(nd)] : null; },
    newCap:    () => { const nc = pendingNewCapByProfile.get(PROFILE_ID); return nc !== undefined ? [pKey('newCap'), String(nc)] : null; },
    lastBak:   () => { const lb = pendingLastBakByProfile.get(PROFILE_ID); return lb !== undefined ? [pKey('lastBak'), String(lb)] : null; },
    revlog:    () => {
      if(REVLOG.length > 2000) REVLOG = REVLOG.slice(-2000);
      return [pKey('revlog'), JSON.stringify(REVLOG)];
    }
  };
  let diskDirty = false, wroteAny = false, failed = false;
  const snapItems = [];
  DIRTY_PENDING_BY_PROFILE.forEach((m, pid) => {
    m.forEach((entry, kind) => {
      if(pid === PROFILE_ID && DIRTY_STORE.has(kind)) return;
      snapItems.push({ pid, kind, key: entry.key, val: entry.val });
    });
  });
  snapItems.forEach(item => {
    try{
      localStorage.setItem(item.key, item.val);
      clearPendingStore(item.pid, item.kind);
      if(item.kind === 'newDay') pendingNewDayByProfile.delete(item.pid);
      if(item.kind === 'newCap') pendingNewCapByProfile.delete(item.pid);
      if(item.kind === 'lastBak') pendingLastBakByProfile.delete(item.pid);
      wroteAny = true;
      if(item.pid === PROFILE_ID && (item.kind === 'st' || item.kind === 'notes' || item.kind === 'blitz')) diskDirty = true;
    }catch(e){
      if(hasOwn(quotaSkipLabels, item.kind)){
        clearPendingStore(item.pid, item.kind);
        const gcMsg = 'Warning: ' + quotaSkipLabels[item.kind] + ' could not be saved (storage full); skipped.';
        if(typeof console !== 'undefined' && console.warn) console.warn(gcMsg);
        if(typeof showToast === 'function') showToast(gcMsg);
      } else {
        failed = true;
      }
    }
  });
  const pending = [...DIRTY_STORE];
  pending.forEach(kind => {
    const fn = hasOwn(writers, kind) ? writers[kind] : null;
    if(!fn){ DIRTY_STORE.delete(kind); return; }
    DIRTY_STORE.delete(kind);
    let pair = null;
    try{
      pair = fn();
      if(!pair){
        if(kind !== 'profiles') clearPendingStore(PROFILE_ID, kind);
        return;
      }
      const [k, v] = pair;
      localStorage.setItem(k, v);
      wroteAny = true;
      if(kind !== 'profiles') clearPendingStore(PROFILE_ID, kind);
      if(kind === 'newDay') pendingNewDayByProfile.delete(PROFILE_ID);
      if(kind === 'newCap') pendingNewCapByProfile.delete(PROFILE_ID);
      if(kind === 'lastBak') pendingLastBakByProfile.delete(PROFILE_ID);
      if(kind === 'st' || kind === 'notes' || kind === 'blitz') diskDirty = true;
    }catch(e){
      if(hasOwn(quotaSkipLabels, kind)){
        clearPendingStore(PROFILE_ID, kind);
        const gcMsg = 'Warning: ' + quotaSkipLabels[kind] + ' could not be saved (storage full); skipped.';
        if(typeof console !== 'undefined' && console.warn) console.warn(gcMsg);
        if(typeof showToast === 'function') showToast(gcMsg);
        return;
      }
      if(pair && kind !== 'profiles'){
        snapshotPendingStore(PROFILE_ID, kind, pair[0], pair[1]);
      }
      DIRTY_STORE.add(kind);
      failed = true;
    }
  });
  if(!hasAnyDirtyState()){
    dirtyRetryCount = 0;
    clearStoragePersistError();
  } else if(failed && dirtyRetryCount < DIRTY_RETRY_DELAYS.length){
    if(dirtyFlushTimer){ clearTimeout(dirtyFlushTimer); dirtyFlushTimer = 0; }
    const delay = DIRTY_RETRY_DELAYS[dirtyRetryCount++];
    dirtyFlushIsRetry = true;
    dirtyFlushTimer = setTimeout(flushDirtyStorageNow, delay);
  } else if(failed){
    notifyStoragePersistError('Storage full or blocked — unsaved changes! Export a backup or free space.');
  } else if(!failed && !dirtyFlushTimer){
    dirtyFlushTimer = setTimeout(flushDirtyStorageNow, 150);
  }
  if(diskDirty) scheduleDiskSave();
  if(wroteAny) scheduleNativeMirror();
}

function markStoreDirty(kind){
  const wasEmpty = !hasAnyDirtyState();
  DIRTY_STORE.add(kind);
  if(!wasEmpty && dirtyFlushTimer && dirtyFlushIsRetry) return;
  dirtyRetryCount = 0;
  if(dirtyFlushTimer && dirtyFlushIsRetry){
    clearTimeout(dirtyFlushTimer);
    dirtyFlushTimer = 0;
    dirtyFlushIsRetry = false;
  }
  if(!dirtyFlushTimer) dirtyFlushTimer = setTimeout(flushDirtyStorageNow, 150);
}

window.__flushStorageNow = function(){
  if(typeof window.__flushStudyTime === 'function') window.__flushStudyTime();
  flushDirtyStorageNow();
  if(atomicMirrorTimer){
    clearTimeout(atomicMirrorTimer);
    atomicMirrorTimer = 0;
    if(location.protocol !== 'file:' && window.AndroidBridge && typeof window.AndroidBridge.writeAtomicSnapshot === 'function'){
      try{ window.AndroidBridge.writeAtomicSnapshot(buildNativeSnapshotPayload()); }catch(e){}
    }
  }
};

window.addEventListener('pagehide', ()=>{ if(window.__flushStorageNow) window.__flushStorageNow(); });
window.addEventListener('beforeunload', ()=>{ if(window.__flushStorageNow) window.__flushStorageNow(); });

const save = () => markStoreDirty('st');
const saveNotes = () => markStoreDirty('notes');
const savePatches = () => markStoreDirty('patches');
const saveBlitz = () => markStoreDirty('blitz');
const saveWorkoutRec = () => markStoreDirty('workoutRec');
const saveRivalRec = () => markStoreDirty('rivalRec');
const saveCcSync = () => markStoreDirty('ccSync');
const saveRehearsal = () => markStoreDirty('rehearsal');
function logRehearsalRun(lineId, slipPly, cleanRewind){
  if(!lineId) return;
  if(!Array.isArray(REHEARSAL_LOG)) REHEARSAL_LOG = [];
  REHEARSAL_LOG.push({ id: String(lineId).slice(0, 80), slipPly: Math.max(0, Math.floor(+slipPly || 0)), clean: !!cleanRewind, ts: Date.now() });
  if(REHEARSAL_LOG.length > 100) REHEARSAL_LOG = REHEARSAL_LOG.slice(-100);
  saveRehearsal();
}
const saveStudyTime = () => markStoreDirty('time');
function savePosErr(){ markStoreDirty('posErr'); }
function savePosM(){ markStoreDirty('posM'); }
function saveDailyStat(){ markStoreDirty('daily'); }
function saveGapSkip(){ markStoreDirty('gapSkip'); }
function saveGameCache(){ markStoreDirty('gameCache'); }
function clearGameCache(){
  GAME_CACHE = defaultGameCache();
  GAME_SCAN = null;
  CC_SYNC = defaultCcSync();
  if(typeof GAME_REPLAY_CACHE !== 'undefined' && GAME_REPLAY_CACHE && typeof GAME_REPLAY_CACHE.clear === 'function') GAME_REPLAY_CACHE.clear();
  DIRTY_STORE.delete('gameCache');
  DIRTY_STORE.delete('ccSync');
  clearPendingStore(PROFILE_ID, 'gameCache');
  clearPendingStore(PROFILE_ID, 'ccSync');
  try{ localStorage.removeItem(pKey('gameCache')); }catch(e){}
  try{ localStorage.removeItem(pKey('ccSync')); }catch(e){}
  try{
    const ccKeys = [];
    for(let i = 0; i < localStorage.length; i++){
      const k = localStorage.key(i);
      if(k && k.startsWith('reps.cc.')) ccKeys.push(k);
    }
    for(let i = 0; i < ccKeys.length; i++){
      localStorage.removeItem(ccKeys[i]);
    }
  }catch(e){}
  clearDirtyTimerIfIdle();
}
function mergeGamesIntoCache(newGames, user, opts){
  const incoming = Array.isArray(newGames) ? newGames : [];
  const src = (opts && (opts.src === 'li' || opts.src === 'cc'))
    ? opts.src
    : ((incoming[0] && incoming[0].src === 'cc') ? 'cc' : 'li');
  const cleanUser = String(user || '').trim().slice(0, 64);
  const prevUser = (GAME_CACHE && typeof GAME_CACHE.user === 'string') ? GAME_CACHE.user.trim() : '';
  const prevUsers = (GAME_CACHE && isPlainObj(GAME_CACHE.users))
    ? {
        li: typeof GAME_CACHE.users.li === 'string' ? GAME_CACHE.users.li.trim() : '',
        cc: typeof GAME_CACHE.users.cc === 'string' ? GAME_CACHE.users.cc.trim() : ''
      }
    : { li: '', cc: '' };
  const prevSrcUser = prevUsers[src] || (src === 'li' ? prevUser : '') || '';
  const userChanged = !!(cleanUser && prevSrcUser && cleanUser.toLowerCase() !== prevSrcUser.toLowerCase());
  const rawBase = (GAME_CACHE && Array.isArray(GAME_CACHE.games)) ? GAME_CACHE.games : [];
  const baseGames = userChanged ? rawBase.filter(g => g && (g.src || 'li') !== src) : rawBase;
  const prevIds = new Set();
  const byId = new Map();
  baseGames.forEach(g => {
    if(g && typeof g === 'object' && g.id && Array.isArray(g.sans)){
      const normSrc = (g.src === 'li' || g.src === 'cc' || g.src === 'raw') ? g.src : 'li';
      const cg = (g.src === normSrc) ? g : Object.assign({}, g, { src: normSrc });
      prevIds.add(cg.id);
      byId.set(cg.id, cg);
    }
  });
  incoming.forEach(g => {
    if(!g || typeof g !== 'object' || !g.id || !Array.isArray(g.sans)) return;
    const gSrc = (g.src === 'li' || g.src === 'cc') ? g.src : src;
    const cg = Object.assign({}, g, { src: gSrc });
    const ex = byId.get(cg.id);
    if(!ex || (!ex.clk && cg.clk)) byId.set(cg.id, cg);
  });
  const cmpGame = (a, b) => ((+b.ts || 0) - (+a.ts || 0)) || String(b.id).localeCompare(String(a.id));
  const liList = [], ccList = [], rawList = [];
  byId.forEach(g => {
    const gs = g.src || 'li';
    if(gs === 'cc') ccList.push(g);
    else if(gs === 'raw') rawList.push(g);
    else liList.push(g);
  });
  liList.sort(cmpGame);
  ccList.sort(cmpGame);
  rawList.sort(cmpGame);
  const liCapped = liList.slice(0, 150);
  const ccCapped = ccList.slice(0, 150);
  const rawCapped = rawList.slice(0, 150);
  const capped = liCapped.concat(ccCapped, rawCapped).sort(cmpGame);
  let newestTs = 0, maxLi = 0, maxCc = 0, added = 0;
  capped.forEach(g => {
    const ts = (+g.ts || 0);
    if(ts > newestTs) newestTs = ts;
    if(g.src === 'cc'){ if(ts > maxCc) maxCc = ts; }
    else if((g.src || 'li') === 'li'){ if(ts > maxLi) maxLi = ts; }
    if(!prevIds.has(g.id)) added++;
  });
  const users = { li: prevUsers.li, cc: prevUsers.cc };
  users[src] = cleanUser;
  GAME_CACHE = {
    user: cleanUser || prevUser,
    users,
    games: capped,
    newestTs,
    newestTsBySrc: { li: maxLi, cc: maxCc }
  };
  saveGameCache();
  return { added, total: capped.length, srcTotal: src === 'cc' ? ccCapped.length : liCapped.length };
}
function saveProfileTiers(){ markStoreDirty('tiers'); }
function saveRevlog(){ markStoreDirty('revlog'); }
function pushRevlog(entry){
  REVLOG.push(entry);
  if(REVLOG.length > 2000) REVLOG = REVLOG.slice(-2000);
  saveRevlog();
  return REVLOG.length - 1;
}

function studyDayStart(ms){
  const raw = (ms === undefined || ms === null) ? Date.now() : ms;
  if(typeof raw !== 'number' || !Number.isFinite(raw) || Math.abs(raw) > 8.64e15) return NaN;
  const d = new Date(raw);
  if(!Number.isFinite(d.getTime())) return NaN;
  if(d.getHours() < 4) d.setDate(d.getDate() - 1);
  d.setHours(4, 0, 0, 0);
  return d.getTime();
}
function nextStudyDayStart(ms){
  const s = studyDayStart(ms);
  if(!Number.isFinite(s)) return NaN;
  const d = new Date(s);
  d.setDate(d.getDate() + 1);
  d.setHours(4, 0, 0, 0);
  return d.getTime();
}
function snapToStudyDay(now, days){
  const safeDays = (typeof days === 'number' && Number.isFinite(days)) ? Math.min(36500, days) : 1;
  const addDays = Math.max(1, Math.round(Math.max(1, safeDays)));
  const base = studyDayStart(now);
  if(!Number.isFinite(base)) return NaN;
  const d = new Date(base);
  d.setDate(d.getDate() + addDays);
  d.setHours(4, 0, 0, 0);
  if(d.getTime() - now < 3 * 3600000){
    d.setDate(d.getDate() + 1);
    d.setHours(4, 0, 0, 0);
  }
  return d.getTime();
}
function activeStreak(nowOpt){
  const t = nowOpt || Date.now();
  const dk = localDayKey(new Date(t));
  const yk = prevStudyDayKey(t);
  return (DAILY_STAT && (DAILY_STAT.lastGoalDay === dk || DAILY_STAT.lastGoalDay === yk)) ? (DAILY_STAT.streak || 0) : 0;
}
function syncNativeStreakWidget(nowOpt){
  if(SHOW_FIRST_LAUNCH) return;
  try{
    if(typeof window !== 'undefined' && window.AndroidBridge){
      const t = nowOpt || Date.now();
      const st = activeStreak(t);
      const ymd = (DAILY_STAT && typeof DAILY_STAT.lastGoalDay === 'string') ? DAILY_STAT.lastGoalDay : '';
      const profName = (currentProfile() && currentProfile().name) || PROFILE_ID || '';
      if(typeof window.AndroidBridge.onStreakLockedInForProfile === 'function'){
        window.AndroidBridge.onStreakLockedInForProfile(st, ymd, profName);
      } else if(typeof window.AndroidBridge.onStreakLockedIn === 'function'){
        window.AndroidBridge.onStreakLockedIn(st, ymd);
      }
    }
  }catch(e){}
}
function recordDailyStreakLockIn(nowOpt){
  const t = nowOpt || Date.now();
  const dk = localDayKey(new Date(t));
  const yk = prevStudyDayKey(t);
  if(DAILY_STAT.lastGoalDay !== dk){
    DAILY_STAT.streak = (DAILY_STAT.lastGoalDay === yk) ? ((DAILY_STAT.streak || 0) + 1) : 1;
    DAILY_STAT.lastGoalDay = dk;
    saveDailyStat();
  }
  syncNativeStreakWidget(t);
  return { streak: DAILY_STAT.streak || 0, lastGoalDay: dk };
}

function fmtRelDate(ts){
  if(!ts) return 'old';
  const d = (Date.now() - ts) / DAY;
  if(d < 1) return 'today';
  if(d < 7) return Math.floor(d) + 'd ago';
  if(d < 30) return Math.floor(d / 7) + 'w ago';
  return new Date(ts).toLocaleDateString('en-US', {month:'short', day:'numeric'});
}

function localDayKey(d){
  const ts = (d === undefined || d === null) ? Date.now() : (d instanceof Date ? d.getTime() : NaN);
  const s = studyDayStart(ts);
  if(!Number.isFinite(s)) return '';
  const dt = new Date(s);
  return dt.getFullYear() + '-' + String(dt.getMonth()+1).padStart(2,'0') + '-' + String(dt.getDate()).padStart(2,'0');
}
function prevStudyDayKey(ms){
  const s = studyDayStart((ms === undefined || ms === null) ? Date.now() : ms);
  if(!Number.isFinite(s)) return '';
  const dt = new Date(s);
  dt.setDate(dt.getDate() - 1);
  return dt.getFullYear() + '-' + String(dt.getMonth()+1).padStart(2,'0') + '-' + String(dt.getDate()).padStart(2,'0');
}

function getDailyNewCap(){
  const pCap = pendingNewCapByProfile.get(PROFILE_ID);
  if(pCap !== undefined && pCap > 0) return pCap;
  try{ const v=+localStorage.getItem(pKey('newCap')); return (v>0)?v:5; }catch(e){ return 5; }
}
function setDailyNewCap(v){
  const n = (typeof v === 'number' && Number.isFinite(v) && v > 0) ? Math.floor(v) : 5;
  const k = pKey('newCap'), val = String(n), pid = PROFILE_ID;
  try{
    localStorage.setItem(k, val);
    pendingNewCapByProfile.delete(pid);
    clearPendingStore(pid, 'newCap');
    DIRTY_STORE.delete('newCap');
    clearDirtyTimerIfIdle();
    scheduleNativeMirror();
  }catch(e){
    pendingNewCapByProfile.set(pid, n);
    snapshotPendingStore(pid, 'newCap', k, val);
    markStoreDirty('newCap');
  }
}
function getNewToday(nowOpt){
  const now = (typeof nowOpt === 'number' && Number.isFinite(nowOpt)) ? nowOpt : Date.now();
  const dk = localDayKey(new Date(now));
  const pDay = pendingNewDayByProfile.get(PROFILE_ID);
  if(pDay && pDay.date === dk) return pDay.count || 0;
  try{ const o=JSON.parse(localStorage.getItem(pKey('newDay'))||'{}'); return (isPlainObj(o) && o.date===dk)?(finiteNonNeg(o.count)||0):0; }catch(e){ return 0; }
}
function getRawNewDayObj(nowOpt){
  const now = (typeof nowOpt === 'number' && Number.isFinite(nowOpt)) ? nowOpt : Date.now();
  const dk = localDayKey(new Date(now));
  const pDay = pendingNewDayByProfile.get(PROFILE_ID);
  if(pDay && isPlainObj(pDay) && pDay.date === dk){
    return { date: dk, count: Math.max(0, Math.floor(finiteNonNeg(pDay.count) || 0)) };
  }
  try{
    const o = JSON.parse(localStorage.getItem(pKey('newDay')) || '{}');
    if(isPlainObj(o) && o.date === dk){
      return { date: dk, count: Math.max(0, Math.floor(finiteNonNeg(o.count) || 0)) };
    }
  }catch(e){}
  return { date: dk, count: 0 };
}
function setNewDayCount(dk, count){
  if(typeof dk !== 'string' || !isValidDayKey(dk)) return;
  const c = Math.max(0, Math.floor(finiteNonNeg(count) || 0));
  const nextDay = { date: dk, count: c };
  const k = pKey('newDay'), val = JSON.stringify(nextDay), pid = PROFILE_ID;
  try{
    localStorage.setItem(k, val);
    pendingNewDayByProfile.delete(pid);
    clearPendingStore(pid, 'newDay');
    DIRTY_STORE.delete('newDay');
    clearDirtyTimerIfIdle();
    scheduleNativeMirror();
  }catch(e){
    pendingNewDayByProfile.set(pid, nextDay);
    snapshotPendingStore(pid, 'newDay', k, val);
    markStoreDirty('newDay');
  }
}
function bumpNewToday(lineId, nowOpt){
  const now = (typeof nowOpt === 'number' && Number.isFinite(nowOpt)) ? nowOpt : Date.now();
  const lineObj = (typeof ALL !== 'undefined' && Array.isArray(ALL) && lineId) ? ALL.find(x => x.id === lineId) : null;
  if(lineObj && typeof isQueueLine === 'function' && !isQueueLine(lineObj)) return;
  const isQ = !!(lineObj && typeof isQueueLine === 'function' && isQueueLine(lineObj));
  const sn = (isQ && typeof ensureDailySnap === 'function') ? ensureDailySnap(now) : null;
  const d = localDayKey(new Date(now)), c = getNewToday(now) + 1;
  const nextDay = { date: d, count: c };
  const k = pKey('newDay'), val = JSON.stringify(nextDay), pid = PROFILE_ID;
  try{
    localStorage.setItem(k, val);
    pendingNewDayByProfile.delete(pid);
    clearPendingStore(pid, 'newDay');
    DIRTY_STORE.delete('newDay');
    clearDirtyTimerIfIdle();
    scheduleNativeMirror();
  }catch(e){
    pendingNewDayByProfile.set(pid, nextDay);
    snapshotPendingStore(pid, 'newDay', k, val);
    markStoreDirty('newDay');
  }
  if(isQ){
    if(typeof S !== 'undefined' && S && S.sel === 'random' && typeof noteNewLineRotation === 'function' && lineId !== (S.newRot && S.newRot.lastLineId)){
      noteNewLineRotation(lineObj);
    }
    if(sn){
      if(!Array.isArray(sn.newIds)) sn.newIds = [];
      if(!(sn.ids||[]).includes(lineId) && !sn.newIds.includes(lineId)){
        sn.newIds.push(lineId);
        saveDailyStat();
      }
    }
  }
}
function saveLastBackupTs(ts){
  const val = (typeof ts === 'number' && Number.isFinite(ts) && ts > 0) ? Math.floor(ts) : Date.now();
  const k = pKey('lastBak'), sVal = String(val), pid = PROFILE_ID;
  try{
    localStorage.setItem(k, sVal);
    pendingLastBakByProfile.delete(pid);
    clearPendingStore(pid, 'lastBak');
    DIRTY_STORE.delete('lastBak');
    clearDirtyTimerIfIdle();
    scheduleNativeMirror();
    return true;
  }catch(e){
    pendingLastBakByProfile.set(pid, val);
    snapshotPendingStore(pid, 'lastBak', k, sVal);
    markStoreDirty('lastBak');
    return false;
  }
}
function getTodayNewBonus(nowOpt){
  const now = (typeof nowOpt === 'number' && Number.isFinite(nowOpt)) ? nowOpt : Date.now();
  return (DAILY_STAT && DAILY_STAT.bonusDay === localDayKey(new Date(now))) ? Math.max(0, +DAILY_STAT.bonusNew || 0) : 0;
}
function addTodayNewBonus(n=3){
  const now = Date.now(), dk = localDayKey(new Date(now));
  if(DAILY_STAT.bonusDay !== dk){ DAILY_STAT.bonusDay = dk; DAILY_STAT.bonusNew = 0; }
  const curEff = (typeof effectiveNewCap === 'function') ? effectiveNewCap(now) : getDailyNewCap();
  const curAuto = Math.max(0, curEff - (DAILY_STAT.bonusNew || 0));
  const targetEff = Math.max(curEff, getNewToday(now)) + n;
  DAILY_STAT.bonusNew = Math.min(30, Math.max(0, targetEff - curAuto));
  refreshDailySnap(now);
}

// ======================= APP STATE =======================
const TAG={g:'⚡ ',p:'🪤 '};
const KIND={'':'🛡️ Sound',g:'⚡ Gambit / risky',p:'🪤 Trap / Blunder'};
const tag=l=>TAG[l.k]||'';

let S={
  tab:0, sel:'random', mode:'drill', filt:'core', struct:'all',
  line:null, ply:0, pos:startPos(), selSq:-1, mistakes:0, hint:0, usedHint:false,
  last:null, done:false, graded:false, flash:-1, lastId:null, token:0, msg:'', msgCls:'', plyMissed:new Set(), plyHinted:new Set(), plyFailCnt:{}, plyHintLevel:{},
  showArrows:true, recallMode:false, planRevealed:false, muted:false, haptics:true,
  startMode:'smart', startReason:'', forceFullOnce:false, showAllTabs:false, sparDiff:'club', advTools:true, pgnFmt:'tree',
  hideName:true, autoNext:true, autoNextTimer:0, budgetMin:25, maxRevDay:0, showPlans:false,
  retryPly:{}, retryLeft:{}, autoTo:0, intro:false, extIntro:false, stageIntro:false, stageIntroEndPly:0, stageFullOverride:false, spot:false, spotOnly:new Set(), isFromRetry:false,
  spotDrill:false, spotQueue:[], spotCur:null, spotCleared:0, spotTotal:0, spotAvail:0, spotScopeLabel:'', spotEndPly:0,
  runUndo:null, lastWrong:null, firstWrong:null, tacDiff:'', learnFocusNote:'',
  treePath:[], treeSide:'all', treePreviewPos:null, treePreviewLast:null, treePreviewSide:null, treePreviewArrows:null, treeView:'tree', treeContrast:null, lesson:null, subtreeFilter:null,
  planOpen:false, planCollapsed:false, lineT0:0, linePausedMs:0, lineHiddenAt:0, moveT0:0, movePausedMs:0, moveHiddenAt:0, uiPauseOverride:false, moveTimes:[], plyTimeRecorded:new Set(), lineHighlights:[], lineNewAuto:0, lastFinish:null,
  runPreLive:[], runPreAllAuto:false, runNewAutoPks:new Set(), todayDay:'', todayBeforeS:new Map(), todayNewAutoPks:new Set(),
  sessionStats:{done:0, lockedIn:0, goalToasted:false}, anki:Object.assign({}, ANKI_DEFAULTS),
  activeGids:PROFILE_PRESETS.nara.slice(), focusGids:['sc','dr'],
  gmFilter:{speeds:GM_FILTER_DEFAULTS.speeds.slice(), ratedOnly:false, pauseSkipOnHes:false, spotIncludeHes:false, platform:'all'},
  newRot:{lastSide:'', focusStreak:{w:0, b:0}, recentNewGids:[], lastLineId:''},
  theme:0,
  retryQ:[], retryQueuedAt:{}, runSeq:0, runsSinceRetry:0, learnStreak:0, lastNewByGid:{}, recentGids:[],
  sandbox:false, sbSpar:false, sbBasePos:null, sbBasePly:0, sbHist:[], sbPly:0, sbSelSq:-1, sbEngineOn:true, flipped:false, altBranch:null,
  blitz:{active:false, over:false, lives:3, score:0, streak:0, maxStreak:0, timeLeft:180, dur:180, pool:'learned', timerId:null, missed:[], usedIds:new Set(), lineMistake:false, isDailySeed:false, dailyYmd:'', broScore:null, seedDeck:null, seedIdx:0, cardResults:[]},
  workout:null,
  comboStreak:0, boardFlashTimer:0,
  sub:null,
  inRewindPhase:false, rewindTimer:0, rewindSlipPly:-1, rewindEndPly:0, rewindClean:true, rewindGuided:false, rewindSavedFinish:null,
  lockIn:null, ghostDuel:null, revengeBounty:null, lastOwnSharedCode:''
};

function serializePrefs(){
  return JSON.stringify({
    filt:S.filt, showArrows:S.showArrows, recallMode:S.recallMode, muted:S.muted, haptics:S.haptics,
    startMode:S.startMode, hideName:S.hideName, autoNext:S.autoNext, activeGids:S.activeGids,
    focusGids:S.focusGids, gmFilter:S.gmFilter, newRot:S.newRot,
    theme:S.theme, budgetMin:S.budgetMin, maxRevDay:S.maxRevDay, showPlans:S.showPlans, showAllTabs:S.showAllTabs,
    sparDiff:S.sparDiff, advTools:S.advTools, pgnFmt:S.pgnFmt, anki:S.anki, v19:1, v20:1, v21:1, v22:1, v23:1, v24:1, v25:1, v26:1, v27:1, v28:1, v29:1, v30:1, v31:1, v32:1, v33:1, v34:1, v35:1, v36:1, v37:1, v38:1, v39:1
  });
}
loadPrefsForProfile();
function savePrefs(){
  const k = pKey('prefs'), val = serializePrefs(), pid = PROFILE_ID;
  try{
    localStorage.setItem(k, val);
    clearPendingStore(pid, 'prefs');
    DIRTY_STORE.delete('prefs');
    clearDirtyTimerIfIdle();
    scheduleNativeMirror();
  }catch(e){
    snapshotPendingStore(pid, 'prefs', k, val);
    markStoreDirty('prefs');
  }
}

function isActiveLine(l){ return !S.activeGids || !S.activeGids.length || S.activeGids.includes(l.gid); }
const tierOf=l=>{
  if(!l) return 'core';
  if(PROFILE_TIERS && isSafeMapKey(l.id) && hasOwn(PROFILE_TIERS, l.id) && typeof PROFILE_TIERS[l.id]==='string' && VALID_TIERS.has(PROFILE_TIERS[l.id])) return PROFILE_TIERS[l.id];
  if(typeof l.t==='string' && VALID_TIERS.has(l.t)) return l.t;
  return l.k==='p'?'trap':'core';
};
function isQueueLine(l){ return isActiveLine(l) && tierOf(l)==='core'; }
const TIER_LBL={core:'Core',extra:'Sideline',trap:'Trap',alt:'Alt line',off:'Skipped'};


// ======================= DOWNLOAD / SHARE HELPER =======================
async function downloadFile(filename, content, mime){
  const blob=new Blob([content], {type:mime});
  const file=new File([blob], filename, {type:mime});
  const isIOS=/iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform==='MacIntel' && navigator.maxTouchPoints>1);
  if(isIOS && navigator.canShare && navigator.canShare({files:[file]})){
    try{ await navigator.share({files:[file], title:filename}); return true; }catch(e){ if(e && e.name==='AbortError') return false; }
  }
  const url=URL.createObjectURL(blob);
  const a=document.createElement('a');
  a.href=url; a.download=filename;
  document.body.appendChild(a); a.click();
  setTimeout(()=>{ URL.revokeObjectURL(url); a.remove(); }, 1500);
  return true;
}

// ======================= PROGRESS BACKUP (v3 + v2 COMPAT) =======================
function encodeSave(){
  const gapSkipArr = (GAP_SKIP && typeof GAP_SKIP.forEach === 'function')
    ? [...GAP_SKIP].filter(x => typeof x === 'string' && x)
    : [];
  const payload={v:4, profile:currentProfile(), ts:Date.now(), st:ST, notes:NOTES, patches:PATCHES, blitz:BLITZ_REC, time:STUDY_TIME, posErr:POS_ERR, posM:POS_M, tiers:PROFILE_TIERS, revlog:REVLOG, gapSkip:gapSkipArr, daily:sanitizeDailyStat(DAILY_STAT), newCap:getDailyNewCap(), newDay:getRawNewDayObj(), prefs:JSON.parse(serializePrefs())};
  return 'REPS_V4:'+btoa(unescape(encodeURIComponent(JSON.stringify(payload))));
}
async function applySavePayload(raw){
  const str=raw.trim();
  let obj;
  if(str.startsWith('REPS_V4:')) obj=JSON.parse(decodeURIComponent(escape(atob(str.slice('REPS_V4:'.length)))));
  else if(str.startsWith('NARA_REPS_V3:')) obj=JSON.parse(decodeURIComponent(escape(atob(str.slice('NARA_REPS_V3:'.length)))));
  else if(str.startsWith('NARA_REPS_V2:')) obj=JSON.parse(decodeURIComponent(escape(atob(str.slice('NARA_REPS_V2:'.length)))));
  else obj=JSON.parse(str);
  if(obj && obj.type==='nara-repertoire-pack') return importRepertoirePack(str);
  if(!isPlainObj(obj) || !isPlainObj(obj.st)) throw new Error('Invalid progress format');
  const incPid = (isPlainObj(obj.profile) && typeof obj.profile.id === 'string') ? obj.profile.id : '';
  const incName = (isPlainObj(obj.profile) && typeof obj.profile.name === 'string' && obj.profile.name.trim()) ? obj.profile.name.trim() : incPid;
  const isCrossProfile = !!(incPid && incPid !== PROFILE_ID);
  if(isCrossProfile){
    const curProf = currentProfile();
    const curName = (curProf && curProf.name) ? curProf.name : PROFILE_ID;
    if(!confirm('This backup is from profile "' + incName + '" (' + incPid + '), but active profile is "' + curName + '" (' + PROFILE_ID + '). Import anyway? (Your active openings, tiers, and profile preferences will be kept.)')){
      return false;
    }
  }
  const incoming=migrateMap(obj.st);
  const existingCnt=Object.keys(ST).length;
  const incCnt=Object.keys(incoming).length;
  const tsStr=obj.ts ? new Date(obj.ts).toLocaleString() : 'unknown date';
  let replacing = false;
  let nextST = incoming;
  if(existingCnt>0){
    const doMerge=confirm('Import '+incCnt+' saved lines (from '+tsStr+').\n\nOK = MERGE (keep higher progress / newer reviews)\nCancel = REPLACE all current progress?');
    if(doMerge) nextST=mergeMaps(ST,incoming);
    else if(confirm('Confirm REPLACE: overwrite all '+existingCnt+' current records?')){ nextST=incoming; replacing=true; }
    else return false;
  }

  // Stage and sanitize ALL incoming collections locally before mutating any global or saving
  let updatePosM = false, nextPosM = POS_M;
  if(replacing){
    nextPosM = isPlainObj(obj.posM) ? sanitizePosMMap(obj.posM) : {};
    updatePosM = true;
  } else if(isPlainObj(obj.posM)){
    nextPosM = (typeof mergePosMInto === 'function') ? mergePosMInto(POS_M, obj.posM) : sanitizePosMMap(obj.posM);
    updatePosM = true;
  }

  let updateRevlog = false, nextRevlog = REVLOG;
  if(replacing){
    nextRevlog = Array.isArray(obj.revlog) ? sanitizeRevlog(obj.revlog).sort((a,b)=>(a.ts||0)-(b.ts||0)).slice(-2000) : [];
    updateRevlog = true;
  } else if(Array.isArray(obj.revlog)){
    const baseRl = sanitizeRevlog(REVLOG);
    const seenRl = new Set(baseRl.map(e=>e.ts+'|'+e.id));
    sanitizeRevlog(obj.revlog).forEach(e=>{
      const key = e.ts+'|'+e.id;
      if(!seenRl.has(key)){ seenRl.add(key); baseRl.push(e); }
    });
    baseRl.sort((a,b)=>(a.ts||0)-(b.ts||0));
    nextRevlog = baseRl.length > 2000 ? baseRl.slice(-2000) : baseRl;
    updateRevlog = true;
  }

  let updateTiers = false, nextTiers = PROFILE_TIERS;
  let updateNotes = false, nextNotes = NOTES;
  if(replacing){
    if(!isCrossProfile){
      nextTiers = isPlainObj(obj.tiers) ? sanitizeTiersMap(obj.tiers) : {};
      updateTiers = true;
    }
    nextNotes = isPlainObj(obj.notes) ? sanitizeStringMap(obj.notes) : {};
    updateNotes = true;
  } else {
    if(!isCrossProfile && isPlainObj(obj.tiers)){
      nextTiers = Object.assign(sanitizeTiersMap(PROFILE_TIERS), sanitizeTiersMap(obj.tiers));
      updateTiers = true;
    }
    if(isPlainObj(obj.notes)){
      nextNotes = Object.assign(sanitizeStringMap(NOTES), sanitizeStringMap(obj.notes));
      updateNotes = true;
    }
  }

  let updateTime = false, nextTime = STUDY_TIME;
  if(replacing){
    nextTime = isPlainObj(obj.time) ? sanitizeStudyTime(obj.time) : {totalSec:0, days:{}};
    updateTime = true;
  } else if(isPlainObj(obj.time)){
    const curTime = sanitizeStudyTime(STUDY_TIME);
    const incTime = sanitizeStudyTime(obj.time);
    curTime.totalSec = Math.max(curTime.totalSec, incTime.totalSec);
    Object.keys(incTime.days).forEach(d=>{
      curTime.days[d] = Math.max(hasOwn(curTime.days, d) ? curTime.days[d] : 0, incTime.days[d]);
    });
    nextTime = curTime;
    updateTime = true;
  }

  let updatePosErr = false, nextPosErr = POS_ERR;
  if(replacing){
    nextPosErr = isPlainObj(obj.posErr) ? sanitizePosErrMap(obj.posErr, true) : {_migrated:1};
    updatePosErr = true;
  } else if(isPlainObj(obj.posErr)){
    const baseErr = sanitizePosErrMap(POS_ERR);
    if(obj.posErr._migrated) baseErr._migrated = 1;
    Object.keys(obj.posErr).forEach(pk=>{
      if(pk==='_migrated' || !isSafeMapKey(pk)) return;
      const inc = obj.posErr[pk];
      if(!isPlainObj(inc) || !isPlainObj(inc.moves)) return;
      const incLastOk = hasOwn(inc, 'lastOk') && inc.lastOk !== undefined ? finiteNonNeg(inc.lastOk) : 0;
      const incStreak = hasOwn(inc, 'streak') && inc.streak !== undefined ? finiteNonNeg(inc.streak) : 0;
      if(incLastOk === null || incStreak === null) return;
      const cur = (hasOwn(baseErr, pk) && isPlainObj(baseErr[pk])) ? baseErr[pk] : (baseErr[pk] = {streak:0, lastOk:0, moves:{}});
      if(!isPlainObj(cur.moves)) cur.moves = {};
      if(incLastOk > (cur.lastOk||0)){ cur.streak = incStreak; cur.lastOk = incLastOk; }
      else if(incLastOk === (cur.lastOk||0)){ cur.streak = Math.max(cur.streak||0, incStreak); }
      let latestErr = 0;
      Object.keys(inc.moves).forEach(san=>{
        if(!isSafeMapKey(san)) return;
        const im = inc.moves[san];
        if(!isPlainObj(im)) return;
        const imCnt = hasOwn(im, 'cnt') && im.cnt !== undefined ? finiteNonNeg(im.cnt) : 0;
        const imLast = hasOwn(im, 'last') && im.last !== undefined ? finiteNonNeg(im.last) : 0;
        const imFirst = hasOwn(im, 'first') && im.first !== undefined ? finiteNonNeg(im.first) : 0;
        if(imCnt === null || imLast === null || imFirst === null) return;
        const cm = (hasOwn(cur.moves, san) && isPlainObj(cur.moves[san])) ? cur.moves[san] : (cur.moves[san] = {cnt:0, last:0, first:0});
        cm.cnt = Math.max(cm.cnt||0, imCnt);
        cm.last = Math.max(cm.last||0, imLast);
        cm.first = cm.first && imFirst ? Math.min(cm.first, imFirst) : (cm.first || imFirst || 0);
      });
      Object.keys(cur.moves).forEach(san=>{
        if(!isSafeMapKey(san)) return;
        const mv = cur.moves[san];
        if(isPlainObj(mv) && (mv.last||0) > latestErr) latestErr = mv.last;
      });
      if(latestErr > (cur.lastOk||0)) cur.streak = 0;
    });
    nextPosErr = baseErr;
    updatePosErr = true;
  }

  let updateBlitz = false, nextBlitz = BLITZ_REC;
  if(replacing){
    nextBlitz = isPlainObj(obj.blitz) ? sanitizeBlitzRec(obj.blitz) : {bestScore:0, bestStreak:0};
    updateBlitz = true;
  } else if(isPlainObj(obj.blitz)){
    const curB = sanitizeBlitzRec(BLITZ_REC);
    const incB = sanitizeBlitzRec(obj.blitz);
    nextBlitz = {
      bestScore: Math.max(curB.bestScore, incB.bestScore),
      bestStreak: Math.max(curB.bestStreak, incB.bestStreak)
    };
    updateBlitz = true;
  }

  let updateGapSkip = false, gapSkipChanged = false, nextGapSkip = GAP_SKIP;
  if(Array.isArray(obj.gapSkip)){
    const cleanGs = obj.gapSkip.filter(x => typeof x === 'string' && x);
    nextGapSkip = replacing ? new Set(cleanGs) : new Set([...GAP_SKIP, ...cleanGs]);
    updateGapSkip = true;
    gapSkipChanged = nextGapSkip.size !== GAP_SKIP.size || [...nextGapSkip].some(x => !GAP_SKIP.has(x));
  } else if(replacing){
    nextGapSkip = new Set();
    updateGapSkip = true;
    gapSkipChanged = GAP_SKIP.size > 0;
  }

  const dkToday = localDayKey();
  const curHasTodaySnap = !!(DAILY_STAT && DAILY_STAT.day === dkToday && DAILY_STAT.snap && DAILY_STAT.snap.v === 6);
  const unionTodaySnaps = (sA, sB) => {
    const a = (sA && sA.v === 6) ? sA : null;
    const b = (sB && sB.v === 6) ? sB : null;
    if(!a && !b) return null;
    const uniq = (x, y) => [...new Set([...(Array.isArray(x) ? x : []), ...(Array.isArray(y) ? y : [])])];
    return sanitizeDailyStat({
      day: dkToday,
      snap: {
        v: 6,
        ids: uniq(a && a.ids, b && b.ids),
        revIds: uniq(a && a.revIds, b && b.revIds),
        newIds: uniq(a && a.newIds, b && b.newIds),
        newAllow: Math.max((a && a.newAllow) || 0, (b && b.newAllow) || 0),
        rolled: Math.max((a && a.rolled) || 0, (b && b.rolled) || 0),
        rolledRev: Math.max((a && a.rolledRev) || 0, (b && b.rolledRev) || 0),
        rolledLearn: Math.max((a && a.rolledLearn) || 0, (b && b.rolledLearn) || 0)
      }
    }).snap || null;
  };
  let updateDaily = false, nextDaily = DAILY_STAT;
  if(isPlainObj(obj.daily)){
    const incD = sanitizeDailyStat(obj.daily);
    const incHasTodaySnap = !!(incD.day === dkToday && incD.snap && incD.snap.v === 6);
    if(replacing){
      nextDaily = incD;
      if(!incHasTodaySnap) nextDaily.snap = null;
    } else {
      const curD = sanitizeDailyStat(DAILY_STAT);
      const mergedD = Object.assign({}, curD);
      if(incD.lastGoalDay > curD.lastGoalDay){
        mergedD.lastGoalDay = incD.lastGoalDay;
        mergedD.streak = incD.streak;
      } else if(incD.lastGoalDay === curD.lastGoalDay){
        mergedD.streak = Math.max(curD.streak || 0, incD.streak || 0);
      }
      if(incD.bypassDay > curD.bypassDay) mergedD.bypassDay = incD.bypassDay;
      if(incD.bonusDay > curD.bonusDay){
        mergedD.bonusDay = incD.bonusDay;
        mergedD.bonusNew = incD.bonusNew;
      } else if(incD.bonusDay === curD.bonusDay){
        mergedD.bonusNew = Math.max(curD.bonusNew || 0, incD.bonusNew || 0);
      }
      const curAvg = (curD.avgSec >= 30 && curD.avgSec <= 120) ? curD.avgSec : 50;
      const incAvg = (incD.avgSec >= 30 && incD.avgSec <= 120) ? incD.avgSec : 50;
      if(existingCnt === 0 || !curD.day || incD.day > curD.day){
        if(incAvg !== 50 || curAvg === 50) mergedD.avgSec = incAvg;
      } else if(incD.day < curD.day){
        if(curAvg === 50 && incAvg !== 50) mergedD.avgSec = incAvg;
      } else if(curAvg === 50 && incAvg !== 50){
        mergedD.avgSec = incAvg;
      } else if(curAvg !== 50 && incAvg !== 50 && incAvg !== curAvg){
        const avgActFor = (dayStr, timeObj, rlArr) => {
          const daySec = (isPlainObj(timeObj) && isPlainObj(timeObj.days) && isSafeMapKey(dayStr) && hasOwn(timeObj.days, dayStr))
            ? (finiteNonNeg(timeObj.days[dayStr]) || 0)
            : 0;
          let latestTs = 0;
          if(Array.isArray(rlArr)){
            for(let i = 0; i < rlArr.length; i++){
              const e = rlArr[i];
              if(!e || typeof e.ts !== 'number' || !Number.isFinite(e.ts) || e.ts <= 0) continue;
              if(localDayKey(new Date(e.ts)) === dayStr && e.ts > latestTs) latestTs = e.ts;
            }
          }
          return { daySec, latestTs };
        };
        const cAct = avgActFor(curD.day, STUDY_TIME, REVLOG);
        const iAct = avgActFor(incD.day, obj.time, obj.revlog);
        if(iAct.daySec > cAct.daySec) mergedD.avgSec = incAvg;
        else if(iAct.daySec < cAct.daySec) mergedD.avgSec = curAvg;
        else if(iAct.latestTs > cAct.latestTs) mergedD.avgSec = incAvg;
        else if(iAct.latestTs < cAct.latestTs) mergedD.avgSec = curAvg;
        else mergedD.avgSec = Math.max(curAvg, incAvg);
      }
      if(!mergedD.day || (incD.day && incD.day > mergedD.day)) mergedD.day = incD.day;
      if(curHasTodaySnap || incHasTodaySnap){
        mergedD.day = dkToday;
        mergedD.snap = unionTodaySnaps(curHasTodaySnap ? curD.snap : null, incHasTodaySnap ? incD.snap : null);
      } else {
        mergedD.snap = null;
      }
      nextDaily = mergedD;
    }
    updateDaily = true;
  } else if(replacing){
    nextDaily = sanitizeDailyStat({});
    nextDaily.snap = null;
    updateDaily = true;
  }

  let updatePrefs = false, nextPrefs = null;
  if(!isCrossProfile && isPlainObj(obj.prefs)){
    nextPrefs = parsePrefsObj(obj.prefs);
    updatePrefs = Object.keys(nextPrefs).length > 0;
  }
  const prevActiveGidsStr = JSON.stringify(Array.isArray(S.activeGids) ? S.activeGids : []);
  let updatePatches = false, nextPatches = PATCHES;
  let nextActiveGids = (!isCrossProfile && updatePrefs && hasOwn(nextPrefs, 'activeGids'))
    ? nextPrefs.activeGids.slice()
    : (Array.isArray(S.activeGids) ? S.activeGids.slice() : []);
  if(!isCrossProfile){
    if(replacing){
      nextPatches = isPlainObj(obj.patches)
        ? sanitizePatchesObj(obj.patches)
        : {groups:[], added:[], updated:{}, removed:[]};
      if(!(updatePrefs && hasOwn(nextPrefs, 'activeGids')) && nextPatches.groups.length){
        nextPatches.groups.forEach(g => {
          if(!nextActiveGids.includes(g.id)) nextActiveGids.push(g.id);
        });
      }
      updatePatches = true;
    } else if(isPlainObj(obj.patches)){
      const baseP = sanitizePatchesObj(PATCHES);
      const incP = sanitizePatchesObj(obj.patches);
      incP.groups.forEach(g=>{
        if(!baseP.groups.some(x=>x.id===g.id)){
          baseP.groups.push(g);
          if(!nextActiveGids.includes(g.id)) nextActiveGids.push(g.id);
        }
      });
      const incAddedIds = new Set(incP.added.map(a=>a.id));
      incP.added.forEach(a=>{
        baseP.removed = baseP.removed.filter(id=>id!==a.id);
        const exIdx = baseP.added.findIndex(x=>x.id===a.id);
        if(exIdx>=0) baseP.added[exIdx] = a;
        else baseP.added.push(a);
      });
      Object.keys(incP.updated).forEach(id=>{
        const u = incP.updated[id];
        const prevU = hasOwn(baseP.updated, id) && isPlainObj(baseP.updated[id]) ? clonePlainObj(baseP.updated[id]) : {};
        baseP.updated[id] = Object.assign(prevU, u);
      });
      incP.removed.forEach(id=>{
        if(incAddedIds.has(id)) return;
        baseP.added = baseP.added.filter(x=>x.id!==id);
        delete baseP.updated[id];
        if(!baseP.removed.includes(id)) baseP.removed.push(id);
      });
      nextPatches = baseP;
      updatePatches = true;
    }
  }

  // Commit staged state
  const reqPid = PROFILE_ID;
  ST = nextST;
  migrateSt15(); migrateSt16(); migrateSt17(); migrateSt18(); migrateSt23();
  if(updatePosM){ POS_M = nextPosM; savePosM(); }
  if(updateRevlog){ REVLOG = nextRevlog; saveRevlog(); }
  if(updateTiers){ PROFILE_TIERS = nextTiers; saveProfileTiers(); }
  if(updateNotes){ NOTES = nextNotes; saveNotes(); }
  if(updateTime){ STUDY_TIME = nextTime; saveStudyTime(); renderStudyTime(); }
  if(updatePosErr){ POS_ERR = nextPosErr; savePosErr(); }
  if(updateBlitz){ BLITZ_REC = nextBlitz; saveBlitz(); }
  if(updateGapSkip){ GAP_SKIP = nextGapSkip; saveGapSkip(); }
  if(updateDaily){ DAILY_STAT = nextDaily; if(typeof syncNativeStreakWidget === 'function') syncNativeStreakWidget(); }
  if(!isCrossProfile){
    if(typeof obj.newCap === 'number' && Number.isFinite(obj.newCap) && obj.newCap > 0 && (replacing || existingCnt === 0 || getDailyNewCap() === 5)){
      setDailyNewCap(Math.min(50, Math.floor(obj.newCap)));
    }
  }
  if(isPlainObj(obj.newDay) && isValidDayKey(obj.newDay.date) && obj.newDay.date === localDayKey()){
    const incN = finiteNonNeg(obj.newDay.count);
    if(incN !== null){
      setNewDayCount(obj.newDay.date, replacing ? incN : Math.max(getNewToday(), incN));
    } else if(replacing || existingCnt === 0){
      if(typeof DIRTY_STORE !== 'undefined' && DIRTY_STORE.delete) DIRTY_STORE.delete('newDay');
      if(typeof clearPendingStore === 'function') clearPendingStore(PROFILE_ID, 'newDay');
      if(typeof pendingNewDayByProfile !== 'undefined' && pendingNewDayByProfile.delete) pendingNewDayByProfile.delete(PROFILE_ID);
      try{ localStorage.removeItem(pKey('newDay')); }catch(e){}
    }
  } else if(replacing || existingCnt === 0){
    if(typeof DIRTY_STORE !== 'undefined' && DIRTY_STORE.delete) DIRTY_STORE.delete('newDay');
    if(typeof clearPendingStore === 'function') clearPendingStore(PROFILE_ID, 'newDay');
    if(typeof pendingNewDayByProfile !== 'undefined' && pendingNewDayByProfile.delete) pendingNewDayByProfile.delete(PROFILE_ID);
    try{ localStorage.removeItem(pKey('newDay')); }catch(e){}
  }
  if(updatePrefs){
    applyParsedPrefs(nextPrefs);
    if(typeof applyTheme === 'function') applyTheme(S.theme);
    if(typeof applyAdvToolsUI === 'function') applyAdvToolsUI();
  }
  const fallbackActiveForProfile = (validIds) => {
    const meta = getProfilePresetMeta(currentProfile());
    const presetActive = Array.isArray(meta.activeGids) ? meta.activeGids.filter(id => validIds.has(id)) : [];
    if(presetActive.length) return presetActive;
    const grps = allGroups();
    return grps.length ? [grps[0].id] : [];
  };
  const pruneFocus = (validIds) => {
    S.focusGids = (Array.isArray(S.focusGids) ? S.focusGids : []).filter(id => validIds.has(id));
  };
  if(replacing){
    if(typeof exitActiveSubRunner === 'function') exitActiveSubRunner(true);
    else if(typeof exitRivalryAndLockInModes === 'function') exitRivalryAndLockInModes();
    REHEARSAL_LOG = [];
    saveRehearsal();
    const keepCcUser = (GAME_CACHE && Array.isArray(GAME_CACHE.games) && GAME_CACHE.games.length > 0)
      ? ((CC_SYNC && CC_SYNC.user) || (GAME_CACHE.users && GAME_CACHE.users.cc) || '')
      : '';
    CC_SYNC = defaultCcSync();
    if(keepCcUser) CC_SYNC.user = keepCcUser;
    saveCcSync();
    S.retryQ = [];
    S.retryQueuedAt = {};
    S.runSeq = 0;
    S.runsSinceRetry = 0;
    S.learnStreak = 0;
    S.lastNewByGid = {};
    S.retryPly = {};
    S.retryLeft = {};
    if(S.spotOnly && typeof S.spotOnly.clear === 'function') S.spotOnly.clear();
    else S.spotOnly = new Set();
    S.spotDrill = false;
    S.spotQueue = [];
    S.spotCur = null;
    S.lastFinish = null;
    S.runUndo = null;
    S.treePath = [];
    S.subtreeFilter = null;
    S.treeView = 'tree';
    S.treeContrast = null;
    S.lesson = null;
    if(typeof clearMisclickUndo === 'function') clearMisclickUndo(true);
    if(typeof disarmRestartConfirm === 'function') disarmRestartConfirm(true);
  }
  let didRebuild = false;
  if(updatePatches){
    PATCHES = nextPatches;
    if(replacing){
      reconcilePatchesAgainstData(); savePatches();
      const validIds = new Set(allGroups().map(g=>g.id));
      const cleanActive = nextActiveGids.filter(id=>validIds.has(id));
      S.activeGids = cleanActive.length ? cleanActive : fallbackActiveForProfile(validIds);
      pruneFocus(validIds);
      savePrefs();
      rebuildRepertoire();
      didRebuild = true;
    } else {
      const validIds = new Set(allGroups().map(g=>g.id));
      const cleanActive = nextActiveGids.filter(id=>validIds.has(id));
      S.activeGids = cleanActive.length ? cleanActive : fallbackActiveForProfile(validIds);
      pruneFocus(validIds);
      savePrefs();
      reconcilePatchesAgainstData(); savePatches(); rebuildRepertoire();
      didRebuild = true;
    }
    const savedTodaySnap1 = (updateDaily && DAILY_STAT && DAILY_STAT.day === localDayKey() && DAILY_STAT.snap && DAILY_STAT.snap.v === 6) ? DAILY_STAT.snap : null;
    DAILY_STAT.snap = null;
    saveDailyStat();
    S.todayDay = ''; if(S.todayBeforeS) S.todayBeforeS.clear(); if(S.todayNewAutoPks) S.todayNewAutoPks.clear();
    migratePosKeysForLegalEp();
    seedPosM();
    if(typeof migrateSt38 === 'function') migrateSt38();
    save();
    if(savedTodaySnap1){
      DAILY_STAT.snap = savedTodaySnap1;
      if(typeof refreshDailySnap === 'function') refreshDailySnap();
      saveDailyStat();
    }
    flushDirtyStorageNow();
    await persistRepertoireToDisk();
    if(PROFILE_ID !== reqPid) return false;
  } else {
    if(updatePrefs || replacing || updateTiers){
      if(updatePrefs || replacing){
        const validIds = new Set(allGroups().map(g=>g.id));
        const cleanActive = nextActiveGids.filter(id=>validIds.has(id));
        S.activeGids = cleanActive.length ? cleanActive : fallbackActiveForProfile(validIds);
        pruneFocus(validIds);
        savePrefs();
      }
      if(updateTiers || JSON.stringify(S.activeGids) !== prevActiveGidsStr){
        rebuildRepertoire();
        didRebuild = true;
      }
    }
    const savedTodaySnap2 = ((updateDaily || !replacing) && DAILY_STAT && DAILY_STAT.day === localDayKey() && DAILY_STAT.snap && DAILY_STAT.snap.v === 6) ? DAILY_STAT.snap : null;
    DAILY_STAT.snap = null;
    saveDailyStat();
    S.todayDay = ''; if(S.todayBeforeS) S.todayBeforeS.clear(); if(S.todayNewAutoPks) S.todayNewAutoPks.clear();
    migratePosKeysForLegalEp();
    seedPosM();
    if(typeof migrateSt38 === 'function') migrateSt38();
    if(savedTodaySnap2){
      DAILY_STAT.snap = savedTodaySnap2;
      if(typeof refreshDailySnap === 'function') refreshDailySnap();
      saveDailyStat();
    }
  }
  if(!didRebuild){
    if(typeof recomputeGameScan === 'function' && (gapSkipChanged || (typeof GAME_CACHE !== 'undefined' && GAME_CACHE && Array.isArray(GAME_CACHE.games) && GAME_CACHE.games.length > 0))){
      recomputeGameScan();
    } else if(typeof refreshLiveScanResolution === 'function' && typeof GAME_SCAN !== 'undefined' && GAME_SCAN){
      refreshLiveScanResolution(GAME_SCAN);
    }
  }
  if(replacing){
    if(typeof recomputeCcBountiesFromCache === 'function') recomputeCcBountiesFromCache();
    saveCcSync();
  }
  if(typeof refreshPgnGrp==='function') refreshPgnGrp();
  renderActiveMixChips();
  save(); buildTabs(); buildStructSel(); buildSel(); startLine(true); flushDirtyStorageNow();
  if(replacing && typeof renderTreePanel === 'function'){
    const tp = (typeof $ === 'function') ? $('treePanel') : null;
    if(tp && tp.style && tp.style.display && tp.style.display !== 'none') renderTreePanel();
  }
  return true;
}


