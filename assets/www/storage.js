// ======================= OPENING REPS v34 — STORAGE, PROFILES & PREFS =======================
// ======================= OPENING REPS v34 — STATS, PERSISTENCE & RETRY QUEUE =======================
const THEMES = [
  {name:'Classic Wood', lt:'#efdab7', dk:'#b4875f', llt:'#f2e38c', ldk:'#d0b04c', crd:'#4a3826'},
  {name:'Tournament Green', lt:'#eeeed2', dk:'#769656', llt:'#f6f669', ldk:'#baca2b', crd:'#2d3d1e'},
  {name:'Dark Slate', lt:'#9aa7b8', dk:'#566575', llt:'#c7db7b', ldk:'#8ea84b', crd:'#1e242b'},
  {name:'Walnut Dusk', lt:'#dfd0b8', dk:'#8c6a4a', llt:'#eed87c', ldk:'#ba9643', crd:'#3d2b1c'}
];
function applyTheme(idx){
  const t = THEMES[(idx||0) % THEMES.length];
  const r = document.documentElement.style;
  r.setProperty('--lt', t.lt); r.setProperty('--dk', t.dk);
  r.setProperty('--llt', t.llt); r.setProperty('--ldk', t.ldk);
  r.setProperty('--crd', t.crd);
}

// ======================= SOUND SYNTH (ZERO-DEPENDENCY) =======================
let audioCtx = null;
function beep(type){
  if(S.muted) return;
  try{
    if(!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    if(audioCtx.state === 'suspended') audioCtx.resume();
    const now = audioCtx.currentTime;
    const playTone = (freq, dur, vol, wave, delay=0) => {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = wave;
      osc.frequency.setValueAtTime(freq, now + delay);
      gain.gain.setValueAtTime(vol, now + delay);
      gain.gain.exponentialRampToValueAtTime(0.001, now + delay + dur);
      osc.connect(gain); gain.connect(audioCtx.destination);
      osc.start(now + delay); osc.stop(now + delay + dur);
    };
    if(type === 'move') playTone(260, 0.055, 0.09, 'triangle');
    else if(type === 'bad') playTone(145, 0.14, 0.12, 'sawtooth');
    else if(type === 'ok'){
      playTone(523.25, 0.11, 0.08, 'sine', 0);
      playTone(659.25, 0.11, 0.08, 'sine', 0.07);
      playTone(783.99, 0.18, 0.09, 'sine', 0.14);
    }
  }catch(e){}
}

// ======================= PROFILES & STORAGE (v15) =======================
const PROFILES_KEY = 'reps.profiles.v1';
const PROFILE_PRESETS = {
  nara:  ['sc','dr','qg','si','fr','sd','pi','nc','ak','ow','pe','ph','ot','cw'],
  yatta: ['it','dr','qg','si','sd','fr','cw']
};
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

let PROFILES = JSON.parse(JSON.stringify(DEFAULT_PROFILES));
let PROFILE_ID = 'nara';
let SHOW_FIRST_LAUNCH = false;
function pKey(name){ return 'reps.p.' + PROFILE_ID + '.' + name; }
function currentProfile(){ return PROFILES.list.find(p => p.id === PROFILE_ID) || PROFILES.list[0]; }
var dirtyFlushTimer = 0, atomicMirrorTimer = 0;
const DIRTY_STORE = new Set();
let dirtyRetryCount = 0;
let dirtyFlushIsRetry = false;
const DIRTY_RETRY_DELAYS = [500, 1500, 3000, 6000, 12000];
function saveProfiles(){
  try{
    localStorage.setItem(PROFILES_KEY, JSON.stringify(PROFILES));
    DIRTY_STORE.delete('profiles');
    if(!DIRTY_STORE.size){
      if(dirtyFlushTimer){ clearTimeout(dirtyFlushTimer); dirtyFlushTimer = 0; }
      dirtyRetryCount = 0;
      dirtyFlushIsRetry = false;
    }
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
  saveProfiles();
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
      if(rawDump && rawDump.length > 2){
        const dump = JSON.parse(rawDump);
        Object.keys(dump).forEach(k => {
          if(dump[k] != null && localStorage.getItem(k) === null){
            localStorage.setItem(k, String(dump[k]));
          }
        });
      }
      localStorage.setItem('__v29_origin_migrated', '1');
    }
    const hasAnyProfileData = !!localStorage.getItem(PROFILES_KEY) ||
      Object.keys(localStorage).some(k => k.startsWith('reps.p.') && k.endsWith('.st'));
    if(!hasAnyProfileData && typeof window.AndroidBridge.readAtomicSnapshot === 'function'){
      const rawSnap = window.AndroidBridge.readAtomicSnapshot();
      if(rawSnap && rawSnap.length > 2){
        const snap = JSON.parse(rawSnap);
        if(snap && snap.kv && typeof snap.kv === 'object'){
          Object.keys(snap.kv).forEach(k => {
            if(snap.kv[k] != null) localStorage.setItem(k, String(snap.kv[k]));
          });
        }
      }
    }
  }catch(e){}
})();
initProfiles();

let ST={}, NOTES={}, BLITZ_REC={bestScore:0,bestStreak:0};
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
let GAME_CACHE={user:'', games:[], newestTs:0};
let PROFILE_TIERS={};
let REVLOG=[];
const ANKI_DEFAULTS={learnSteps:[10], relearnSteps:[10], gradIvl:1, easyIvl:4, lapseMult:0.5, maxIvl:180, leechAt:8, fsrsRet:0.90, hesitationNudge:true};
const GM_FILTER_DEFAULTS={speeds:['blitz','rapid','classical'], ratedOnly:false, pauseSkipOnHes:false, spotIncludeHes:false};
const VALID_GM_SPEEDS=['bullet','blitz','rapid','classical'];
function allGroups(){ return DATA.concat(PATCHES.groups||[]); }
let DISK_MODE=false, diskTimer=null;

const VALID_ST_STATES = ['new', 'learning', 'review', 'relearning'];
const ST_NUM_FIELDS = ['reps', 'lapses', 'ivl', 'due', 'lastRev', 'S', 'D', 'ease', 's', 'modTs', 'learnTs', 'partialTs'];
const UNSAFE_MAP_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

function isValidStRec(v){
  if(!v || typeof v !== 'object' || Array.isArray(v)) return false;
  if(v.state !== undefined && (typeof v.state !== 'string' || !VALID_ST_STATES.includes(v.state))) return false;
  if(typeof v.state === 'string' && VALID_ST_STATES.includes(v.state)) return true;
  for(let i = 0; i < ST_NUM_FIELDS.length; i++){
    const val = v[ST_NUM_FIELDS[i]];
    if(typeof val === 'number' && Number.isFinite(val)) return true;
  }
  return false;
}
function recTs(r){
  if(!r || typeof r !== 'object' || Array.isArray(r)) return 0;
  const posNum = x => (typeof x === 'number' && Number.isFinite(x) && x > 0) ? x : 0;
  const mt = posNum(r.modTs);
  if(mt > 0) return mt;
  const due = posNum(r.due), ivl = posNum(r.ivl);
  const inf = (due > 0 && (r.state==='learning'||r.state==='relearning') && ivl > 0 && ivl < 1)
    ? Math.max(0, due - ivl * DAY) : 0;
  return Math.max(posNum(r.lastRev), posNum(r.learnTs), posNum(r.partialTs), inf);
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
  if(!src || typeof src !== 'object' || Array.isArray(src)) return out;
  Object.keys(src).forEach(k => {
    if(UNSAFE_MAP_KEYS.has(k)) return;
    out[k] = src[k];
  });
  return out;
}
function cloneStRec(r){
  const copy = clonePlainObj(r);
  if(Object.prototype.hasOwnProperty.call(copy, 'pm')){
    if(copy.pm && typeof copy.pm === 'object' && !Array.isArray(copy.pm)){
      copy.pm = clonePlainObj(copy.pm);
    } else {
      delete copy.pm;
    }
  }
  return copy;
}
function migrateMap(rawObj){
  const out={};
  if(!rawObj || typeof rawObj !== 'object' || Array.isArray(rawObj)) return out;
  Object.keys(rawObj).forEach(k=>{
    if(UNSAFE_MAP_KEYS.has(k)) return;
    const perm = (window.LEGACY_MAP && Object.prototype.hasOwnProperty.call(window.LEGACY_MAP, k)) ? window.LEGACY_MAP[k] : k;
    if(UNSAFE_MAP_KEYS.has(perm)) return;
    const val = rawObj[k];
    if(isValidStRec(val)){
      if(!Object.prototype.hasOwnProperty.call(out, perm) || isNewerRec(val, out[perm])) out[perm] = cloneStRec(val);
    }
  });
  return out;
}
function mergeMaps(base, inc){
  const out={};
  if(base && typeof base === 'object' && !Array.isArray(base)){
    Object.keys(base).forEach(k=>{
      if(UNSAFE_MAP_KEYS.has(k)) return;
      out[k] = base[k];
    });
  }
  if(!inc || typeof inc !== 'object' || Array.isArray(inc)) return out;
  Object.keys(inc).forEach(k=>{
    if(UNSAFE_MAP_KEYS.has(k)) return;
    const v=inc[k];
    if(!isValidStRec(v)) return;
    const cur=Object.prototype.hasOwnProperty.call(out, k) ? out[k] : undefined;
    if(!cur || !isValidStRec(cur)){ out[k]=cloneStRec(v); return; }
    if(isNewerRec(v, cur)){
      const merged = cloneStRec(v);
      const hasPm = Object.prototype.hasOwnProperty.call(v, 'pm');
      if(!hasPm && cur.pm && typeof cur.pm === 'object' && !Array.isArray(cur.pm)){
        const clonedPm = clonePlainObj(cur.pm);
        if(Object.keys(clonedPm).length) merged.pm = clonedPm;
      }
      const hasState = typeof v.state === 'string' && VALID_ST_STATES.includes(v.state);
      const hasModTs = typeof v.modTs === 'number' && Number.isFinite(v.modTs) && v.modTs > 0;
      const isPartialOrLegacy = !hasState || !hasModTs;
      if(isPartialOrLegacy){
        if(!Object.prototype.hasOwnProperty.call(v, 'extPending') && cur.extPending){
          merged.extPending = cur.extPending;
        }
        if(!Object.prototype.hasOwnProperty.call(v, 'extFromPly') && typeof cur.extFromPly === 'number' && Number.isFinite(cur.extFromPly) && cur.extFromPly > 0){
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
  const before=patchCount();
  const baseById={};
  DATA.forEach(g=>g.lines.forEach(l=>{ baseById[l.id]={g,l}; }));
  const remSet = new Set(PATCHES.removed||[]);
  const nextAdded = [];
  (PATCHES.added||[]).forEach(a=>{
    const ex=baseById[a.id];
    if(!ex){ nextAdded.push(a); return; }
    const same = ex.g.id===a.gid && ex.l.m===a.m && ex.l.n===a.n &&
      (ex.l.i||'')===(a.i||'') && (ex.l.k||'')===(a.k||'') &&
      (ex.l.t||'')===(a.t||'') &&
      JSON.stringify(ex.l.p||{})===JSON.stringify(a.p||{}) &&
      JSON.stringify(ex.l.c||{})===JSON.stringify(a.c||{});
    if(same && !remSet.has(a.id)) return;
    if(ex.g.id===a.gid && !remSet.has(a.id)){
      const diff={};
      if(a.m!==ex.l.m) diff.m=a.m;
      if(a.n!==ex.l.n) diff.n=a.n;
      if((a.i||'')!==(ex.l.i||'')) diff.i=a.i||'';
      if((a.k||'')!==(ex.l.k||'')) diff.k=a.k||'';
      if((a.t||'')!==(ex.l.t||'')) diff.t=a.t||'';
      if(JSON.stringify(a.p||{})!==JSON.stringify(ex.l.p||{})) diff.p=a.p;
      if(JSON.stringify(a.c||{})!==JSON.stringify(ex.l.c||{})) diff.c=a.c;
      PATCHES.updated=PATCHES.updated||{};
      PATCHES.updated[a.id]=Object.assign({}, PATCHES.updated[a.id]||{}, diff);
      return;
    }
    nextAdded.push(a);
  });
  PATCHES.added = nextAdded;
  Object.keys(PATCHES.updated||{}).forEach(id=>{
    const ex=baseById[id], u=PATCHES.updated[id];
    if(!ex){ delete PATCHES.updated[id]; return; }
    const same = (!u.m || u.m===ex.l.m) && (!u.n || u.n===ex.l.n) && (!u.i || u.i===ex.l.i) &&
      (u.k===undefined || u.k===(ex.l.k||'')) && (u.t===undefined || u.t===(ex.l.t||'')) &&
      (!u.p || JSON.stringify(u.p)===JSON.stringify(ex.l.p)) &&
      (!u.c || JSON.stringify(u.c)===JSON.stringify(ex.l.c));
    if(same) delete PATCHES.updated[id];
  });
  PATCHES.removed = (PATCHES.removed||[]).filter(id=>!!baseById[id]);
  const baseGids = new Set(DATA.map(g=>g.id));
  PATCHES.groups = (PATCHES.groups||[]).filter(g=>g && g.id && !baseGids.has(g.id));
  if(patchCount()!==before) savePatches();
}

function loadPrefsForProfile(){
  const prof = currentProfile();
  const defActive = (prof && PROFILE_PRESETS[prof.preset || prof.id]) ? PROFILE_PRESETS[prof.preset || prof.id].slice() : PROFILE_PRESETS.nara.slice();
  const isNaraProf = !!(prof && (prof.id === 'nara' || prof.preset === 'nara'));
  S.filt = 'core'; S.showArrows = true; S.recallMode = false; S.muted = false;
  S.startMode = 'smart'; S.theme = 0; S.hideName = true; S.autoNext = true;
  S.showPlans = false; S.budgetMin = 25; S.maxRevDay = 0; S.showAllTabs = false; S.sparDiff = 'club'; S.advTools = (PROFILE_ID === 'nara'); S.pgnFmt = 'tree';
  S.anki = Object.assign({}, ANKI_DEFAULTS);
  S.activeGids = defActive;
  S.focusGids = isNaraProf ? ['sc','dr'] : [];
  S.gmFilter = { speeds: GM_FILTER_DEFAULTS.speeds.slice(), ratedOnly: false, pauseSkipOnHes: false, spotIncludeHes: false };
  S.newRot = { lastSide: '', focusStreak: { w: 0, b: 0 }, recentNewGids: [], lastLineId: '' };
  let v20Migrated = false;
  let pr = {};
  try{
    pr = JSON.parse(localStorage.getItem(pKey('prefs'))||'{}') || {};
    if(['all','core','extra','trap','hard'].includes(pr.filt)) S.filt = pr.filt;
    if(typeof pr.showArrows==='boolean') S.showArrows = pr.showArrows;
    if(typeof pr.recallMode==='boolean') S.recallMode = pr.recallMode;
    if(typeof pr.muted==='boolean') S.muted = pr.muted;
    if(typeof pr.theme==='number') S.theme = pr.theme;
    if(['smart','full','branch'].includes(pr.startMode)) S.startMode = pr.startMode;
    else if(pr.branchJump) S.startMode = 'branch';
    else if(pr.autoSkip === false) S.startMode = 'full';
    if(typeof pr.hideName==='boolean') S.hideName = pr.hideName;
    if(typeof pr.autoNext==='boolean') S.autoNext = pr.autoNext;
    if(typeof pr.showPlans==='boolean') S.showPlans = pr.showPlans;
    if(typeof pr.showAllTabs==='boolean') S.showAllTabs = pr.showAllTabs;
    if(typeof pr.advTools==='boolean') S.advTools = pr.advTools;
    if(pr.anki && typeof pr.anki==='object'){
      S.anki = Object.assign({}, ANKI_DEFAULTS, pr.anki);
      if(!Array.isArray(S.anki.learnSteps) || !S.anki.learnSteps.length) S.anki.learnSteps = ANKI_DEFAULTS.learnSteps.slice();
      if(!Array.isArray(S.anki.relearnSteps) || !S.anki.relearnSteps.length) S.anki.relearnSteps = ANKI_DEFAULTS.relearnSteps.slice();
      if(![0.85, 0.90, 0.93].includes(+S.anki.fsrsRet)) S.anki.fsrsRet = ANKI_DEFAULTS.fsrsRet;
      else S.anki.fsrsRet = +S.anki.fsrsRet;
      if(typeof S.anki.hesitationNudge !== 'boolean') S.anki.hesitationNudge = true;
    }
    if(['beginner','casual','club','strong','master'].includes(pr.sparDiff)) S.sparDiff = pr.sparDiff;
    if(typeof pr.budgetMin==='number' && pr.budgetMin>=5) S.budgetMin = pr.budgetMin;
    if([0,15,20,25,35,50].includes(+pr.maxRevDay)) S.maxRevDay = +pr.maxRevDay;
    if(pr.pgnFmt === 'tree' || pr.pgnFmt === 'flat') S.pgnFmt = pr.pgnFmt;
    if(Array.isArray(pr.activeGids) && pr.activeGids.length) S.activeGids = pr.activeGids.slice();
    if(Array.isArray(pr.focusGids)) S.focusGids = [...new Set(pr.focusGids.filter(x => typeof x === 'string' && x))];
    if(pr.gmFilter && typeof pr.gmFilter==='object'){
      if(Array.isArray(pr.gmFilter.speeds)){
        const sp = [...new Set(pr.gmFilter.speeds.filter(x => VALID_GM_SPEEDS.includes(x)))];
        S.gmFilter.speeds = sp;
      }
      if(typeof pr.gmFilter.ratedOnly==='boolean') S.gmFilter.ratedOnly = pr.gmFilter.ratedOnly;
      if(typeof pr.gmFilter.pauseSkipOnHes==='boolean') S.gmFilter.pauseSkipOnHes = pr.gmFilter.pauseSkipOnHes;
      if(typeof pr.gmFilter.spotIncludeHes==='boolean') S.gmFilter.spotIncludeHes = pr.gmFilter.spotIncludeHes;
    }
    if(pr.newRot && typeof pr.newRot==='object'){
      const nr = pr.newRot;
      const clampStreak = v => {
        const n = Math.floor(Number(v));
        return Number.isFinite(n) ? Math.max(0, Math.min(2, n)) : 0;
      };
      const fs = (nr.focusStreak && typeof nr.focusStreak==='object') ? nr.focusStreak : {};
      S.newRot = {
        lastSide: (nr.lastSide==='w' || nr.lastSide==='b' || nr.lastSide==='') ? nr.lastSide : '',
        focusStreak: { w: clampStreak(fs.w), b: clampStreak(fs.b) },
        recentNewGids: Array.isArray(nr.recentNewGids)
          ? [...new Set(nr.recentNewGids.filter(x => typeof x === 'string' && x))].slice(0, 32)
          : [],
        lastLineId: typeof nr.lastLineId==='string' ? nr.lastLineId : ''
      };
    }
  }catch(e){}
  if(isNaraProf && !pr.v20){
    if(S.activeGids.includes('ck') && !S.activeGids.includes('dr')){
      S.activeGids = S.activeGids.map(g => g === 'ck' ? 'dr' : g);
      v20Migrated = true;
    }
    S._clearSnapOnLoad = v20Migrated;
    savePrefs();
  }
}

function loadStorage(){
  const keepProfilesDirty = DIRTY_STORE.has('profiles');
  DIRTY_STORE.clear();
  if(keepProfilesDirty){
    DIRTY_STORE.add('profiles');
  } else {
    if(dirtyFlushTimer){ clearTimeout(dirtyFlushTimer); dirtyFlushTimer = 0; }
    dirtyRetryCount = 0;
    dirtyFlushIsRetry = false;
  }
  NOTES={}; BLITZ_REC={bestScore:0,bestStreak:0}; STUDY_TIME={totalSec:0,days:{}};
  PATCHES={added:[], updated:{}, removed:[], groups:[]};
  POS_ERR={}; POS_M={}; ST={};
  DAILY_STAT={day:'',streak:0,lastGoalDay:'',bypassDay:'',bonusDay:'',bonusNew:0,snap:null,avgSec:50};
  GAP_SKIP=new Set();
  GAME_CACHE={user:'', games:[], newestTs:0};
  PROFILE_TIERS={};
  REVLOG=[];
  try{ NOTES=JSON.parse(localStorage.getItem(pKey('notes'))||'{}')||{}; }catch(e){}
  try{ BLITZ_REC=Object.assign({bestScore:0,bestStreak:0}, JSON.parse(localStorage.getItem(pKey('blitz'))||'{}')||{}); }catch(e){}
  try{ const td=JSON.parse(localStorage.getItem(pKey('time'))||'{}')||{}; STUDY_TIME={totalSec:Math.max(0,+td.totalSec||0),days:(td.days&&typeof td.days==='object')?td.days:{}}; }catch(e){}
  try{ POS_ERR=JSON.parse(localStorage.getItem(pKey('posErr'))||'{}')||{}; }catch(e){}
  try{ POS_M=JSON.parse(localStorage.getItem(pKey('posM'))||'{}')||{}; }catch(e){}
  try{ const ds=JSON.parse(localStorage.getItem(pKey('daily'))||'{}'); if(ds&&typeof ds==='object') DAILY_STAT=Object.assign(DAILY_STAT,ds); }catch(e){}
  if(DAILY_STAT.avgSec && DAILY_STAT.avgSec < 30) DAILY_STAT.avgSec = 50;
  if(DAILY_STAT.snap && DAILY_STAT.snap.v !== 6) DAILY_STAT.snap = null;
  if(S._clearSnapOnLoad){ DAILY_STAT.snap = null; saveDailyStat(); S._clearSnapOnLoad = false; }
  try{ const gs=JSON.parse(localStorage.getItem(pKey('gapSkip'))||'[]'); if(Array.isArray(gs)) GAP_SKIP=new Set(gs); }catch(e){}
  try{
    const gc=JSON.parse(localStorage.getItem(pKey('gameCache'))||'null');
    if(gc && typeof gc==='object'){
      const games=Array.isArray(gc.games) ? gc.games.filter(g=>g && typeof g==='object' && g.id && Array.isArray(g.sans)).slice(0,150) : [];
      let maxTs=0;
      games.forEach(g=>{ if((+g.ts||0) > maxTs) maxTs = +g.ts; });
      GAME_CACHE={user:typeof gc.user==='string'?gc.user.trim():'', games, newestTs:maxTs};
    }
  }catch(e){ GAME_CACHE={user:'', games:[], newestTs:0}; }
  try{ const pt=JSON.parse(localStorage.getItem(pKey('tiers'))||'{}'); if(pt&&typeof pt==='object') PROFILE_TIERS=pt; }catch(e){}
  try{ const rl=JSON.parse(localStorage.getItem(pKey('revlog'))||'[]'); if(Array.isArray(rl)) REVLOG=rl.slice(-2000); }catch(e){ REVLOG=[]; }
  try{
    const pRaw=localStorage.getItem(pKey('patches'));
    if(pRaw) PATCHES=Object.assign({added:[],updated:{},removed:[],groups:[]}, JSON.parse(pRaw)||{});
    if(!Array.isArray(PATCHES.groups)) PATCHES.groups=[];
    if(PROFILE_ID==='nara'){
      const cRaw=localStorage.getItem(LEGACY_KEYS.cust);
      if(cRaw){
        const oldCust=JSON.parse(cRaw)||[];
        oldCust.forEach(cl=>{ if(!PATCHES.added.some(x=>x.id===cl.id)) PATCHES.added.push(cl); });
        if(oldCust.length){ savePatches(); localStorage.removeItem(LEGACY_KEYS.cust); }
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
        const old=JSON.parse(v1)||{}, now=Date.now(), tmp={};
        Object.keys(old).forEach(id=>{
          const s=old[id].s||0, ivl=s>=3?7:s===2?3:s===1?1:0;
          tmp[id]={reps:s,ivl,ease:2.5,due:ivl?now+ivl*DAY:0,lapses:0,s};
        });
        ST=migrateMap(tmp); save();
      }
    }
  }catch(e){ ST={}; }
  if(typeof migrateSt15 === 'function') migrateSt15();
  if(typeof migrateSt16 === 'function') migrateSt16();
  if(typeof migrateSt17 === 'function') migrateSt17();
  if(typeof migrateSt18 === 'function') migrateSt18();
  if(typeof migrateSt23 === 'function') migrateSt23();
}

function scheduleDiskSave(){
  if(!DISK_MODE) return;
  clearTimeout(diskTimer);
  diskTimer=setTimeout(async()=>{
    try{
      await fetch('/api/progress', {
        method:'POST',
        headers:{'Content-Type':'application/json'},
        body:JSON.stringify({v:4, profile:currentProfile(), ts:Date.now(), st:ST, notes:NOTES, blitz:BLITZ_REC})
      });
    }catch(e){}
  }, 250);
}

async function persistRepertoireToDisk(){
  if(!DISK_MODE) return false;
  try{
    const eff=getEffectiveData();
    const res=await fetch('/api/repertoire', {
      method:'POST',
      headers:{'Content-Type':'application/json'},
      body:JSON.stringify(eff)
    });
    const j=await res.json();
    if(j && j.ok){
      window.DATA = eff;
      PATCHES = {added:[], updated:{}, removed:[], groups:[]};
      savePatches();
      rebuildRepertoire();
      return true;
    }
  }catch(e){}
  return false;
}

async function initDiskSync(){
  if(location.protocol==='file:' || location.hostname==='appassets.androidplatform.net' || location.hostname==='appassets.local') return;
  try{
    const ping=await fetch('/api/ping', {cache:'no-store'});
    if(!ping.ok) return;
    const pj=await ping.json();
    if(!pj || !pj.ok) return;
    DISK_MODE=true;
    const badge=$('diskBadge');
    if(badge){ badge.style.display='inline-flex'; badge.classList.add('on'); badge.textContent='💾 Disk Sync'; }
    const res=await fetch('/api/progress', {cache:'no-store'});
    if(res.ok){
      const disk=await res.json();
      if(disk && disk.st && Object.keys(disk.st).length){
        ST=mergeMaps(ST, migrateMap(disk.st));
        migrateSt15(); migrateSt16(); migrateSt17(); migrateSt18(); migrateSt23();
        DAILY_STAT.snap=null; saveDailyStat();
        if(disk.notes) NOTES=Object.assign({}, NOTES, disk.notes);
        if(disk.blitz){
          BLITZ_REC.bestScore=Math.max(BLITZ_REC.bestScore, disk.blitz.bestScore||0);
          BLITZ_REC.bestStreak=Math.max(BLITZ_REC.bestStreak, disk.blitz.bestStreak||0);
        }
        save(); saveNotes(); saveBlitz();
        buildTabs(); buildStructSel(); buildSel(); render();
      } else if(Object.keys(ST).length || Object.keys(NOTES).length){
        scheduleDiskSave();
      }
    }
    if(patchCount()>0){
      const ok=await persistRepertoireToDisk();
      if(ok){ buildTabs(); buildStructSel(); buildSel(); render(); }
    }
  }catch(e){}
}

function buildNativeSnapshotPayload(){
  const kv = {};
  for(let i = 0; i < localStorage.length; i++){
    const k = localStorage.key(i);
    if(k && (k === PROFILES_KEY || k.startsWith('reps.p.'))){
      kv[k] = localStorage.getItem(k);
    }
  }
  return JSON.stringify({v:29, ts:Date.now(), kv});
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
  if(!DIRTY_STORE.size){ dirtyRetryCount = 0; return; }
  const writers = {
    profiles:  () => [PROFILES_KEY, JSON.stringify(PROFILES)],
    st:        () => [pKey('st'), JSON.stringify(ST)],
    notes:     () => [pKey('notes'), JSON.stringify(NOTES)],
    patches:   () => [pKey('patches'), JSON.stringify(PATCHES)],
    blitz:     () => [pKey('blitz'), JSON.stringify(BLITZ_REC)],
    time:      () => [pKey('time'), JSON.stringify(STUDY_TIME)],
    posErr:    () => [pKey('posErr'), JSON.stringify(POS_ERR)],
    posM:      () => [pKey('posM'), JSON.stringify(POS_M)],
    daily:     () => [pKey('daily'), JSON.stringify(DAILY_STAT)],
    gapSkip:   () => [pKey('gapSkip'), JSON.stringify([...GAP_SKIP])],
    gameCache: () => [pKey('gameCache'), JSON.stringify(GAME_CACHE)],
    tiers:     () => [pKey('tiers'), JSON.stringify(PROFILE_TIERS)],
    revlog:    () => {
      if(REVLOG.length > 2000) REVLOG = REVLOG.slice(-2000);
      return [pKey('revlog'), JSON.stringify(REVLOG)];
    }
  };
  let diskDirty = false, wroteAny = false, failed = false;
  const pending = [...DIRTY_STORE];
  pending.forEach(kind => {
    const fn = Object.prototype.hasOwnProperty.call(writers, kind) ? writers[kind] : null;
    if(!fn){ DIRTY_STORE.delete(kind); return; }
    DIRTY_STORE.delete(kind);
    try{
      const [k, v] = fn();
      localStorage.setItem(k, v);
      wroteAny = true;
      if(kind === 'st' || kind === 'notes' || kind === 'blitz') diskDirty = true;
    }catch(e){
      DIRTY_STORE.add(kind);
      failed = true;
    }
  });
  if(!DIRTY_STORE.size){
    dirtyRetryCount = 0;
  } else if(failed && dirtyRetryCount < DIRTY_RETRY_DELAYS.length){
    if(dirtyFlushTimer){ clearTimeout(dirtyFlushTimer); dirtyFlushTimer = 0; }
    const delay = DIRTY_RETRY_DELAYS[dirtyRetryCount++];
    dirtyFlushIsRetry = true;
    dirtyFlushTimer = setTimeout(flushDirtyStorageNow, delay);
  } else if(!failed && !dirtyFlushTimer){
    dirtyFlushTimer = setTimeout(flushDirtyStorageNow, 150);
  }
  if(diskDirty) scheduleDiskSave();
  if(wroteAny) scheduleNativeMirror();
}

function markStoreDirty(kind){
  DIRTY_STORE.add(kind);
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
const saveStudyTime = () => markStoreDirty('time');
function savePosErr(){ markStoreDirty('posErr'); }
function savePosM(){ markStoreDirty('posM'); }
function saveDailyStat(){ markStoreDirty('daily'); }
function saveGapSkip(){ markStoreDirty('gapSkip'); }
function saveGameCache(){ markStoreDirty('gameCache'); }
function clearGameCache(){
  GAME_CACHE = { user: '', games: [], newestTs: 0 };
  GAME_SCAN = null;
  saveGameCache();
}
function mergeGamesIntoCache(newGames, user){
  const cleanUser = String(user || '').trim();
  const prevUser = (GAME_CACHE && typeof GAME_CACHE.user === 'string') ? GAME_CACHE.user.trim() : '';
  const userChanged = !!(cleanUser && prevUser && cleanUser.toLowerCase() !== prevUser.toLowerCase());
  const baseGames = (!userChanged && GAME_CACHE && Array.isArray(GAME_CACHE.games)) ? GAME_CACHE.games : [];
  const prevIds = new Set();
  const byId = new Map();
  baseGames.forEach(g => {
    if(g && typeof g === 'object' && g.id && Array.isArray(g.sans)){
      prevIds.add(g.id);
      byId.set(g.id, g);
    }
  });
  const incoming = Array.isArray(newGames) ? newGames : [];
  incoming.forEach(g => {
    if(!g || typeof g !== 'object' || !g.id || !Array.isArray(g.sans)) return;
    const ex = byId.get(g.id);
    if(!ex || (!ex.clk && g.clk)) byId.set(g.id, g);
  });
  const merged = [...byId.values()].sort((a, b) => ((+b.ts || 0) - (+a.ts || 0)) || String(b.id).localeCompare(String(a.id)));
  const capped = merged.slice(0, 150);
  let newestTs = 0, added = 0;
  capped.forEach(g => {
    if((+g.ts || 0) > newestTs) newestTs = +g.ts;
    if(!prevIds.has(g.id)) added++;
  });
  GAME_CACHE = { user: cleanUser, games: capped, newestTs };
  saveGameCache();
  return { added, total: capped.length };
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
  const d = new Date(ms || Date.now());
  if(d.getHours() < 4) d.setDate(d.getDate() - 1);
  d.setHours(4, 0, 0, 0);
  return d.getTime();
}
function nextStudyDayStart(ms){
  const d = new Date(studyDayStart(ms));
  d.setDate(d.getDate() + 1);
  d.setHours(4, 0, 0, 0);
  return d.getTime();
}
function snapToStudyDay(now, days){
  const addDays = Math.max(1, Math.round(Math.max(1, days)));
  const d = new Date(studyDayStart(now));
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

function fmtRelDate(ts){
  if(!ts) return 'old';
  const d = (Date.now() - ts) / DAY;
  if(d < 1) return 'today';
  if(d < 7) return Math.floor(d) + 'd ago';
  if(d < 30) return Math.floor(d / 7) + 'w ago';
  return new Date(ts).toLocaleDateString('en-US', {month:'short', day:'numeric'});
}

function localDayKey(d){
  const dt = new Date(studyDayStart(d ? d.getTime() : Date.now()));
  return dt.getFullYear() + '-' + String(dt.getMonth()+1).padStart(2,'0') + '-' + String(dt.getDate()).padStart(2,'0');
}
function prevStudyDayKey(ms){
  const dt = new Date(studyDayStart(ms || Date.now()));
  dt.setDate(dt.getDate() - 1);
  return dt.getFullYear() + '-' + String(dt.getMonth()+1).padStart(2,'0') + '-' + String(dt.getDate()).padStart(2,'0');
}

function getDailyNewCap(){ try{ const v=+localStorage.getItem(pKey('newCap')); return (v>0)?v:5; }catch(e){ return 5; } }
function setDailyNewCap(v){ try{ localStorage.setItem(pKey('newCap'), String(v)); }catch(e){} scheduleNativeMirror(); }
function getNewToday(){ try{ const o=JSON.parse(localStorage.getItem(pKey('newDay'))||'{}'); return o.date===localDayKey()?(o.count||0):0; }catch(e){ return 0; } }
function bumpNewToday(lineId){
  try{
    const lineObj = (typeof ALL !== 'undefined' && Array.isArray(ALL) && lineId) ? ALL.find(x => x.id === lineId) : null;
    if(lineObj && typeof isQueueLine === 'function' && !isQueueLine(lineObj)) return;
    const isQ = !!(lineObj && typeof isQueueLine === 'function' && isQueueLine(lineObj));
    const sn = (isQ && typeof ensureDailySnap === 'function') ? ensureDailySnap() : null;
    const d=localDayKey(), c=getNewToday()+1;
    localStorage.setItem(pKey('newDay'), JSON.stringify({date:d,count:c}));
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
  }catch(e){}
  scheduleNativeMirror();
}
function getTodayNewBonus(){ return (DAILY_STAT && DAILY_STAT.bonusDay === localDayKey()) ? Math.max(0, +DAILY_STAT.bonusNew || 0) : 0; }
function addTodayNewBonus(n=3){
  const dk = localDayKey();
  if(DAILY_STAT.bonusDay !== dk){ DAILY_STAT.bonusDay = dk; DAILY_STAT.bonusNew = 0; }
  DAILY_STAT.bonusNew = Math.min(30, (DAILY_STAT.bonusNew || 0) + n);
  DAILY_STAT.bypassDay = dk;
  refreshDailySnap();
}

// ======================= APP STATE =======================
const TAG={g:'⚡ ',p:'🪤 '};
const KIND={'':'🛡️ Sound',g:'⚡ Gambit / risky',p:'🪤 Trap / Blunder'};
const tag=l=>TAG[l.k]||'';

let S={
  tab:0, sel:'random', mode:'drill', filt:'core', struct:'all',
  line:null, ply:0, pos:startPos(), selSq:-1, mistakes:0, hint:0, usedHint:false,
  last:null, done:false, graded:false, flash:-1, lastId:null, token:0, msg:'', msgCls:'', plyMissed:new Set(), plyHinted:new Set(), plyFailCnt:{}, plyHintLevel:{},
  showArrows:true, recallMode:false, planRevealed:false, muted:false,
  startMode:'smart', startReason:'', forceFullOnce:false, showAllTabs:false, sparDiff:'club', advTools:true, pgnFmt:'tree',
  hideName:true, autoNext:true, autoNextTimer:0, budgetMin:25, maxRevDay:0, showPlans:false,
  retryPly:{}, retryLeft:{}, autoTo:0, intro:false, extIntro:false, spot:false, spotOnly:new Set(), isFromRetry:false,
  spotDrill:false, spotQueue:[], spotCur:null, spotCleared:0, spotTotal:0, spotAvail:0, spotScopeLabel:'', spotEndPly:0,
  runUndo:null, lastWrong:null, firstWrong:null, learnFocusNote:'',
  treePath:[], treeSide:'all', treePreviewPos:null, treePreviewLast:null, treePreviewSide:null, subtreeFilter:null,
  planOpen:false, planCollapsed:false, lineT0:0, linePausedMs:0, lineHiddenAt:0, moveT0:0, movePausedMs:0, moveHiddenAt:0, moveTimes:[], plyTimeRecorded:new Set(), lineHighlights:[], lineNewAuto:0, lastFinish:null,
  runPreLive:[], runPreAllAuto:false, runNewAutoPks:new Set(), todayDay:'', todayBeforeS:new Map(), todayNewAutoPks:new Set(),
  sessionStats:{done:0, lockedIn:0, goalToasted:false}, anki:Object.assign({}, ANKI_DEFAULTS),
  activeGids:PROFILE_PRESETS.nara.slice(), focusGids:['sc','dr'],
  gmFilter:{speeds:GM_FILTER_DEFAULTS.speeds.slice(), ratedOnly:false, pauseSkipOnHes:false, spotIncludeHes:false},
  newRot:{lastSide:'', focusStreak:{w:0, b:0}, recentNewGids:[], lastLineId:''},
  theme:0,
  retryQ:[], runsSinceRetry:0, recentGids:[],
  sandbox:false, sbSpar:false, sbBasePos:null, sbBasePly:0, sbHist:[], sbPly:0, sbSelSq:-1, sbEngineOn:true, flipped:false, altBranch:null,
  blitz:{active:false, over:false, lives:3, score:0, streak:0, maxStreak:0, timeLeft:180, dur:180, pool:'learned', timerId:null, missed:[], usedIds:new Set(), lineMistake:false}
};

loadPrefsForProfile();
function savePrefs(){
  try{localStorage.setItem(pKey('prefs'),JSON.stringify({
    filt:S.filt, showArrows:S.showArrows, recallMode:S.recallMode, muted:S.muted,
    startMode:S.startMode, hideName:S.hideName, autoNext:S.autoNext, activeGids:S.activeGids,
    focusGids:S.focusGids, gmFilter:S.gmFilter, newRot:S.newRot,
    theme:S.theme, budgetMin:S.budgetMin, maxRevDay:S.maxRevDay, showPlans:S.showPlans, showAllTabs:S.showAllTabs,
    sparDiff:S.sparDiff, advTools:S.advTools, pgnFmt:S.pgnFmt, anki:S.anki, v19:1, v20:1, v21:1, v22:1, v23:1, v24:1, v25:1, v26:1, v27:1, v28:1, v29:1, v30:1, v31:1, v32:1, v33:1, v34:1
  }));}catch(e){}
  scheduleNativeMirror();
}

function isActiveLine(l){ return !S.activeGids || !S.activeGids.length || S.activeGids.includes(l.gid); }
const tierOf=l=>(PROFILE_TIERS&&PROFILE_TIERS[l.id])||l.t||(l.k==='p'?'trap':'core');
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
  const payload={v:4, profile:currentProfile(), ts:Date.now(), st:ST, notes:NOTES, patches:PATCHES, blitz:BLITZ_REC, time:STUDY_TIME, posErr:POS_ERR, posM:POS_M, tiers:PROFILE_TIERS, revlog:REVLOG};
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
  if(!obj||typeof obj.st!=='object') throw new Error('Invalid progress format');
  const incoming=migrateMap(obj.st);
  const existingCnt=Object.keys(ST).length;
  const incCnt=Object.keys(incoming).length;
  const tsStr=obj.ts ? new Date(obj.ts).toLocaleString() : 'unknown date';
  let replacing = false;
  if(existingCnt>0){
    const doMerge=confirm('Import '+incCnt+' saved lines (from '+tsStr+').\n\nOK = MERGE (keep higher progress / newer reviews)\nCancel = REPLACE all current progress?');
    if(doMerge) ST=mergeMaps(ST,incoming);
    else if(confirm('Confirm REPLACE: overwrite all '+existingCnt+' current records?')){ ST=incoming; replacing=true; }
    else return false;
  } else {
    ST=incoming;
  }
  migrateSt15(); migrateSt16(); migrateSt17(); migrateSt18(); migrateSt23();
  if(replacing){
    POS_M = (obj.posM && typeof obj.posM==='object') ? JSON.parse(JSON.stringify(obj.posM)) : {};
    savePosM();
  } else if(obj.posM && typeof obj.posM==='object'){
    mergePosM(obj.posM);
  }
  if(replacing){
    REVLOG = Array.isArray(obj.revlog) ? obj.revlog.filter(e=>e&&typeof e==='object'&&e.id&&e.ts).sort((a,b)=>(a.ts||0)-(b.ts||0)).slice(-2000) : [];
    saveRevlog();
  } else if(Array.isArray(obj.revlog)){
    const seenRl = new Set(REVLOG.map(e=>e.ts+'|'+e.id));
    obj.revlog.forEach(e=>{
      if(!e || typeof e!=='object' || !e.id || !e.ts) return;
      const key = e.ts+'|'+e.id;
      if(!seenRl.has(key)){ seenRl.add(key); REVLOG.push(e); }
    });
    REVLOG.sort((a,b)=>(a.ts||0)-(b.ts||0));
    if(REVLOG.length > 2000) REVLOG = REVLOG.slice(-2000);
    saveRevlog();
  }
  if(replacing){
    PROFILE_TIERS = (obj.tiers && typeof obj.tiers==='object') ? Object.assign({}, obj.tiers) : {};
    saveProfileTiers();
    NOTES = (obj.notes && typeof obj.notes==='object') ? Object.assign({}, obj.notes) : {};
    saveNotes();
  } else {
    if(obj.tiers && typeof obj.tiers==='object'){ PROFILE_TIERS=Object.assign({}, PROFILE_TIERS, obj.tiers); saveProfileTiers(); }
    if(obj.notes && typeof obj.notes==='object'){ NOTES=Object.assign({}, NOTES, obj.notes); saveNotes(); }
  }
  if(replacing){
    STUDY_TIME = (obj.time && typeof obj.time==='object') ? {totalSec:Math.max(0,+obj.time.totalSec||0), days:(obj.time.days&&typeof obj.time.days==='object')?Object.assign({},obj.time.days):{}} : {totalSec:0, days:{}};
    saveStudyTime(); renderStudyTime();
  } else if(obj.time && typeof obj.time==='object'){
    STUDY_TIME.totalSec=Math.max(STUDY_TIME.totalSec, +obj.time.totalSec||0);
    if(obj.time.days && typeof obj.time.days==='object'){
      Object.keys(obj.time.days).forEach(d=>{ STUDY_TIME.days[d]=Math.max(STUDY_TIME.days[d]||0, +obj.time.days[d]||0); });
    }
    saveStudyTime(); renderStudyTime();
  }
  if(replacing){
    POS_ERR = (obj.posErr && typeof obj.posErr==='object') ? JSON.parse(JSON.stringify(obj.posErr)) : {_migrated:1};
    savePosErr();
  } else if(obj.posErr && typeof obj.posErr==='object'){
    Object.keys(obj.posErr).forEach(pk=>{
      if(pk==='_migrated') return;
      const inc = obj.posErr[pk];
      if(!inc || typeof inc!=='object' || !inc.moves) return;
      const cur = POS_ERR[pk] || (POS_ERR[pk] = {streak:0, lastOk:0, moves:{}});
      if((inc.lastOk||0) > (cur.lastOk||0)){ cur.streak = inc.streak||0; cur.lastOk = inc.lastOk; }
      else if((inc.lastOk||0) === (cur.lastOk||0)){ cur.streak = Math.max(cur.streak||0, inc.streak||0); }
      let latestErr = 0;
      Object.keys(inc.moves).forEach(san=>{
        const im = inc.moves[san];
        const cm = cur.moves[san] || (cur.moves[san] = {cnt:0, last:0, first:0});
        cm.cnt = Math.max(cm.cnt||0, im.cnt||0);
        cm.last = Math.max(cm.last||0, im.last||0);
        cm.first = cm.first && im.first ? Math.min(cm.first, im.first) : (cm.first || im.first || 0);
      });
      Object.values(cur.moves).forEach(mv=>{ if((mv.last||0) > latestErr) latestErr = mv.last; });
      if(latestErr > (cur.lastOk||0)) cur.streak = 0;
    });
    savePosErr();
  }
  if(replacing){
    BLITZ_REC = (obj.blitz && typeof obj.blitz==='object') ? {bestScore:+obj.blitz.bestScore||0, bestStreak:+obj.blitz.bestStreak||0} : {bestScore:0, bestStreak:0};
    saveBlitz();
  } else if(obj.blitz && typeof obj.blitz==='object'){
    BLITZ_REC.bestScore=Math.max(BLITZ_REC.bestScore, obj.blitz.bestScore||0);
    BLITZ_REC.bestStreak=Math.max(BLITZ_REC.bestStreak, obj.blitz.bestStreak||0);
    saveBlitz();
  }
  if(replacing){
    PATCHES = (obj.patches && typeof obj.patches==='object')
      ? {groups:Array.isArray(obj.patches.groups)?obj.patches.groups.slice():[], added:Array.isArray(obj.patches.added)?obj.patches.added.slice():[], updated:Object.assign({},obj.patches.updated||{}), removed:Array.isArray(obj.patches.removed)?obj.patches.removed.slice():[]}
      : {groups:[], added:[], updated:{}, removed:[]};
    reconcilePatchesAgainstData(); savePatches(); rebuildRepertoire();
    const validIds = new Set(allGroups().map(g=>g.id));
    S.activeGids = S.activeGids.filter(id=>validIds.has(id));
    if(!S.activeGids.length) S.activeGids = [allGroups()[0].id];
    savePrefs();
    await persistRepertoireToDisk();
  } else if(obj.patches && typeof obj.patches==='object'){
    PATCHES.groups = PATCHES.groups || [];
    (obj.patches.groups||[]).forEach(g=>{
      if(g&&g.id&&!PATCHES.groups.some(x=>x.id===g.id)){
        PATCHES.groups.push(g);
        if(!S.activeGids.includes(g.id)) S.activeGids.push(g.id);
      }
    });
    const incAdded = Array.isArray(obj.patches.added) ? obj.patches.added : [];
    const incRem = new Set(Array.isArray(obj.patches.removed) ? obj.patches.removed : []);
    incAdded.forEach(a=>{
      if(!a || !a.id) return;
      PATCHES.removed = PATCHES.removed.filter(id=>id!==a.id);
      const exIdx = PATCHES.added.findIndex(x=>x.id===a.id);
      if(exIdx>=0) PATCHES.added[exIdx] = a;
      else PATCHES.added.push(a);
    });
    if(obj.patches.updated && typeof obj.patches.updated==='object'){
      Object.keys(obj.patches.updated).forEach(id=>{
        const u = obj.patches.updated[id];
        if(u && typeof u==='object'){
          PATCHES.updated[id] = Object.assign({}, PATCHES.updated[id]||{}, u);
        }
      });
    }
    incRem.forEach(id=>{
      if(incAdded.some(a=>a && a.id===id)) return;
      PATCHES.added = PATCHES.added.filter(x=>x.id!==id);
      delete PATCHES.updated[id];
      if(!PATCHES.removed.includes(id)) PATCHES.removed.push(id);
    });
    savePrefs();
    reconcilePatchesAgainstData(); savePatches(); rebuildRepertoire();
    await persistRepertoireToDisk();
  }
  DAILY_STAT.snap = null; saveDailyStat();
  S.todayDay = ''; if(S.todayBeforeS) S.todayBeforeS.clear(); if(S.todayNewAutoPks) S.todayNewAutoPks.clear();
  migratePosKeysForLegalEp();
  seedPosM();
  if(typeof refreshPgnGrp==='function') refreshPgnGrp();
  renderActiveMixChips();
  save(); buildTabs(); buildStructSel(); buildSel(); startLine(true); flushDirtyStorageNow();
  return true;
}


