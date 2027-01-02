// ======================= OPENING REPS v39 — FSRS-5, SRS, QUEUE & GRADING =======================
function posErrStatus(entry, now){
  if(!entry || typeof entry !== 'object' || Array.isArray(entry)) return null;
  if(!entry.moves || typeof entry.moves !== 'object' || Array.isArray(entry.moves)) return null;
  const vals = Object.values(entry.moves);
  if(!vals.length) return null;
  let cnt = 0, latest = 0;
  vals.forEach(v=>{
    if(!v || typeof v !== 'object') return;
    const c = (typeof v.cnt === 'number' && Number.isFinite(v.cnt) && v.cnt > 0) ? v.cnt : 0;
    const ls = (typeof v.last === 'number' && Number.isFinite(v.last) && v.last > 0) ? v.last : 0;
    cnt += c;
    if(ls > latest) latest = ls;
  });
  if(!cnt) return null;
  const t = (typeof now === 'number' && Number.isFinite(now)) ? now : Date.now();
  const streak = (typeof entry.streak === 'number' && Number.isFinite(entry.streak) && entry.streak > 0) ? entry.streak : 0;
  const lastOk = (typeof entry.lastOk === 'number' && Number.isFinite(entry.lastOk) && entry.lastOk > 0) ? entry.lastOk : 0;
  if(streak >= 3 && (!latest || latest <= lastOk)) return { tier:'fixed', cnt, latest, streak, weight:0, label:'✓ Fixed' };
  if(!latest) return { tier:'old', cnt, latest:0, streak, weight:0.25 * cnt, label:'old' };
  const ageDays = Math.max(0, (t - latest) / DAY);
  const decay = Math.pow(0.5, ageDays / 10);
  if(ageDays < 4) return { tier:'fresh', cnt, latest, streak, weight:cnt * decay, label:fmtRelDate(latest) };
  if(ageDays < 14) return { tier:'cooling', cnt, latest, streak, weight:cnt * decay, label:fmtRelDate(latest) };
  return { tier:'old', cnt, latest, streak, weight:cnt * Math.max(0.15, decay), label:fmtRelDate(latest) + ' · old' };
}
function migrateLineWmToPosErr(){
  let changed = false;
  if(!POS_ERR._migrated){
    ALL.forEach(l=>{
      const r = ST[l.id];
      if(!r || !r.wm || !l.keys) return;
      Object.keys(r.wm).forEach(pk=>{
        const ply = +pk;
        const posK = l.keys[ply];
        if(!posK || !isSafeMapKey(posK)) return;
        const cur = hasOwn(POS_ERR, posK) ? POS_ERR[posK] : (POS_ERR[posK] = {streak:0, lastOk:0, moves:{}});
        Object.keys(r.wm[pk]||{}).forEach(san=>{
          if(!isSafeMapKey(san)) return;
          const c = r.wm[pk][san] || 0;
          if(c > 0 && !hasOwn(cur.moves, san)){
            cur.moves[san] = { cnt: c, last: 0, first: 0 };
            changed = true;
          }
        });
      });
    });
    POS_ERR._migrated = 1; changed = true;
  }
  if(changed && !(typeof SHOW_FIRST_LAUNCH !== 'undefined' && SHOW_FIRST_LAUNCH)) savePosErr();
}


function fuzzIvl(days, maxIvl){ if(!Number.isFinite(days)) return 0; if(days<3) return days; const j=0.9+Math.random()*0.2; const f=Math.max(3, Math.round(days*j*10)/10); return (maxIvl > 0) ? Math.min(maxIvl, f) : f; }
function loadBalancedFuzzIvl(days, maxIvl, now, excludeLineId, opts){
  if(!Number.isFinite(days) || days <= 0) return 0;
  const o = (opts && typeof opts === 'object') ? opts : null;
  const allowShortSpill = !!(o && o.allowShortSpill && days >= 2 && days < 3 && (o.curS || 0) > 1.8 && (!maxIvl || maxIvl >= 3));
  if(days < 3 && !allowShortSpill) return (maxIvl > 0) ? Math.min(maxIvl, days) : days;
  if(maxIvl > 0 && maxIvl < 3) return maxIvl;
  const t = (typeof now === 'number' && Number.isFinite(now)) ? now : Date.now();
  let hi, lo;
  if(allowShortSpill){
    lo = 2;
    hi = 3;
  } else {
    hi = Math.ceil(days * 1.1);
    if(maxIvl > 0) hi = Math.min(maxIvl, hi);
    lo = Math.min(hi, Math.max(3, Math.floor(days * 0.9)));
    if(lo >= hi) return (maxIvl > 0) ? Math.min(maxIvl, lo) : lo;
    if(!Number.isFinite(lo) || !Number.isFinite(hi) || !(lo + 1 > lo) || (hi - lo) > 3660){
      return (maxIvl > 0) ? Math.min(maxIvl, Math.max(1, days)) : Math.max(0, days);
    }
  }
  const load = Object.create(null);
  const hasSisFn = (typeof isSisterLine === 'function');
  let exclLine = null;
  if(excludeLineId && hasSisFn && typeof ALL !== 'undefined' && Array.isArray(ALL)){
    exclLine = ALL.find(l => l && l.id === excludeLineId) || null;
  }
  if(typeof ST !== 'undefined' && ST && typeof ST === 'object' && !Array.isArray(ST)){
    const useActive = (typeof ALL !== 'undefined' && Array.isArray(ALL) && ALL.length > 0 && typeof isQueueLine === 'function');
    const byId = (useActive && exclLine) ? new Map(ALL.map(l => [l && l.id, l])) : null;
    const ids = useActive ? ALL.filter(isQueueLine).map(l => l && l.id).filter(Boolean) : Object.keys(ST);
    const seenIds = useActive ? new Set() : null;
    for(let i = 0; i < ids.length; i++){
      const id = ids[i];
      if(id === excludeLineId) continue;
      if(seenIds){
        if(seenIds.has(id)) continue;
        seenIds.add(id);
      }
      const r = ST[id];
      if(!r || typeof r !== 'object' || Array.isArray(r)) continue;
      if(!(r.reps > 0) && !(r.lapses > 0) && !r.seen) continue;
      if(r.state === 'new' && !(r.ivl >= 1)) continue;
      if(typeof r.due === 'boolean') continue;
      const due = Number(r.due);
      if(!Number.isFinite(due) || due <= 0 || due > 8.64e15) continue;
      const dk = localDayKey(new Date(due));
      if(!dk) continue;
      const otherL = byId ? byId.get(id) : null;
      const wt = (exclLine && otherL && isSisterLine(exclLine, otherL)) ? 2.5 : 1;
      load[dk] = (load[dk] || 0) + wt;
    }
  }
  if(allowShortSpill){
    const dk2 = localDayKey(new Date(snapToStudyDay(t, 2)));
    const dk3 = localDayKey(new Date(snapToStudyDay(t, 3)));
    const rawCeil = (o && typeof o.ceiling === 'number' && Number.isFinite(o.ceiling) && o.ceiling > 0)
      ? o.ceiling
      : (typeof effectiveReviewCap === 'function' ? effectiveReviewCap(t) : 25);
    const load2 = load[dk2] || 0;
    const load3 = load[dk3] || 0;
    if(load2 >= Math.ceil(rawCeil * 1.15) && load3 < load2){
      return 3;
    }
    return (maxIvl > 0) ? Math.min(maxIvl, days) : days;
  }
  let bestDay = lo;
  let bestLoad = Infinity;
  let bestDist = Infinity;
  for(let k = lo; k <= hi; k++){
    const dk = localDayKey(new Date(snapToStudyDay(t, k)));
    const cnt = load[dk] || 0;
    const dist = Math.abs(k - days);
    if(cnt < bestLoad || (cnt === bestLoad && dist < bestDist - 1e-9)){
      bestLoad = cnt;
      bestDist = dist;
      bestDay = k;
    }
  }
  return (maxIvl > 0) ? Math.min(maxIvl, bestDay) : bestDay;
}

const recOf=l=>ST[l.id]||{reps:0,ivl:0,ease:2.5,due:0,lapses:0,s:0};
const isNew=l=>{const r=recOf(l); return r.reps===0 && !(r.lapses>0) && !r.seen;};
const isLearning=r=>r.state ? (r.state==='learning'||r.state==='relearning') : (((r.reps||0)>0||(r.lapses||0)>0||!!r.seen) && (r.reps||0)<2 && (r.ivl||0)<1);
const isNewLearning=r=>r.state ? (r.state==='learning') : (((r.reps||0)>0||(r.lapses||0)>0||!!r.seen) && (r.reps||0)<2 && (r.ivl||0)<1);
function ankiCfg(){
  const c = (S && S.anki) ? S.anki : ANKI_DEFAULTS;
  const ret = +c.fsrsRet;
  const cleanSteps = (arr) => (typeof sanitizeStepArr === 'function')
    ? sanitizeStepArr(arr, [10])
    : ((Array.isArray(arr) && arr.length) ? arr.filter(x => typeof x === 'number' && Number.isFinite(x) && x > 0).map(x => Math.max(1, Math.min(1440, x))) : [10]);
  const posNumClamped = (v, fb, lo, hi) => {
    const n = +v;
    return (Number.isFinite(n) && n > 0) ? Math.max(lo, Math.min(hi, n)) : fb;
  };
  const ls = cleanSteps(c.learnSteps);
  const rls = cleanSteps(c.relearnSteps);
  return {
    learnSteps: ls.length ? ls : [10],
    relearnSteps: rls.length ? rls : [10],
    gradIvl: posNumClamped(c.gradIvl, 1, 1, 30),
    easyIvl: posNumClamped(c.easyIvl, 4, 2, 180),
    lapseMult: posNumClamped(c.lapseMult, 0.5, 0.2, 0.9),
    maxIvl: posNumClamped(c.maxIvl, 180, 30, 3650),
    leechAt: posNumClamped(c.leechAt, 8, 4, 50),
    fsrsRet: [0.85, 0.90, 0.93].includes(ret) ? ret : 0.90,
    hesitationNudge: c.hesitationNudge !== false,
    loadBalance: c.loadBalance === true
  };
}
function migrateSt15(){
  const now = Date.now();
  let ch = false;
  Object.keys(ST).forEach(id=>{
    const r = ST[id];
    if(!r || typeof r !== 'object') return;
    if(!r.m13){
      if((r.reps||0)<=1 && (r.ease||2.5)<2.5) r.ease=2.5;
      if((r.lapses||0)>0 || (r.reps||0)>0) r.seen=1;
      r.m13=1; ch=true;
    }
    if(!r.m15){
      if((r.ivl||0) > 0 && r.ivl < 0.005){ r.ivl = 0; r.due = Math.min(r.due||now, now); }
      if((r.reps||0) === 1 && (r.s||0) >= 2){ r.reps = 2; r.ivl = 1; r.due = now + DAY; }
      if((r.lapses||0) > 4){ r.lapses = 4; }
      r.m15 = 1; ch = true;
    }
  });
  if(ch) save();
}
function migrateSt16(){
  const cfg = ankiCfg();
  let ch = false;
  Object.keys(ST).forEach(id=>{
    const r = ST[id];
    if(!r || typeof r !== 'object' || r.m16) return;
    if((r.ivl||0) >= 1){ r.state = 'review'; r.step = 0; }
    else if((r.reps||0) > 0 || (r.lapses||0) > 0 || r.seen){ r.state = 'learning'; r.step = 0; }
    else { r.state = 'new'; r.step = 0; }
    r.leech = (r.lapses||0) >= cfg.leechAt ? 1 : 0;
    r.m16 = 1; ch = true;
  });
  if(ch) save();
}
// v17: FSRS-5 math primitives (default FSRS-5 weights)
const FSRS_W = [0.40255, 1.18385, 3.173, 15.69105, 7.1949, 0.5345, 1.4604, 0.0046, 1.54575, 0.1192, 1.01925, 1.9395, 0.11, 0.29605, 2.2698, 0.2315, 2.9898, 0.51655, 0.6621];
const FSRS_FACTOR = 19 / 81;
function fsrsClamp(x, lo, hi){ return Math.max(lo, Math.min(hi, x)); }
function fsrsR(elapsedDays, S){
  if(!Number.isFinite(elapsedDays) || !Number.isFinite(S) || S <= 0) return 0;
  if(elapsedDays <= 0) return 1;
  return Math.pow(1 + FSRS_FACTOR * elapsedDays / S, -0.5);
}
function fsrsIvl(S, ret, maxIvl){
  const safeS = (typeof S === 'number' && Number.isFinite(S) && S > 0) ? S : 1;
  const r = fsrsClamp((typeof ret === 'number' && Number.isFinite(ret)) ? ret : 0.90, 0.75, 0.97);
  const raw = (Math.max(0.5, safeS) / FSRS_FACTOR) * (Math.pow(r, -2) - 1);
  return fsrsClamp(Math.round(raw * 10) / 10, 1, maxIvl || 180);
}
function fsrsInitD(g){ return Math.round(fsrsClamp(FSRS_W[4] - Math.exp(FSRS_W[5] * (g - 1)) + 1, 1, 10) * 100) / 100; }
function fsrsNextD(D, g){
  const d0 = fsrsInitD(4);
  const delta = -FSRS_W[6] * (g - 3);
  const span = delta < 0 ? (D - 1) / 9 : (10 - D) / 9;
  const dPrime = D + delta * span;
  return Math.round(fsrsClamp(FSRS_W[7] * d0 + (1 - FSRS_W[7]) * dPrime, 1, 10) * 100) / 100;
}
function fsrsSameDayS(S, g){
  return Math.max(0.5, Math.round(Math.max(0.5, S) * Math.exp(FSRS_W[17] * (g - 3 + FSRS_W[18])) * 100) / 100);
}
function fsrsNextRecallS(D, S, R, g, isSameStudyDay, ebOverride){
  if(isSameStudyDay === true) return fsrsSameDayS(S, g);
  const hp = (g === 2) ? FSRS_W[15] : 1;
  const eb = (g === 4) ? ((typeof ebOverride === 'number' && ebOverride > 0) ? ebOverride : FSRS_W[16]) : 1;
  const next = S * (1 + Math.exp(FSRS_W[8]) * (11 - D) * Math.pow(Math.max(0.1, S), -FSRS_W[9]) * (Math.exp(FSRS_W[10] * (1 - R)) - 1) * hp * eb);
  return Math.max(S + 0.1, Math.round(next * 100) / 100);
}
function fsrsNextForgetS(D, S, R){
  const next = FSRS_W[11] * Math.pow(D, -FSRS_W[12]) * (Math.pow(Math.max(0.1, S) + 1, FSRS_W[13]) - 1) * Math.exp(FSRS_W[14] * (1 - R));
  return Math.max(0.5, Math.min(S, Math.round(next * 100) / 100));
}
function mirrorEaseFromD(D){
  return Math.round(fsrsClamp(3.0 - (fsrsClamp(D || 5, 1, 10) - 1) * 0.19, 1.3, 3.0) * 100) / 100;
}
function migrateSt17(){
  let ch = false;
  Object.keys(ST).forEach(id=>{
    const r = ST[id];
    if(!r || typeof r !== 'object' || r.m17) return;
    if(!r.state){
      if((r.ivl||0) >= 1){ r.state = 'review'; r.step = 0; }
      else if((r.reps||0) === 1 || r.seen){ r.state = 'learning'; r.step = 0; }
      else { r.state = 'new'; r.step = 0; }
    }
    if(!(r.S > 0)){
      r.S = (r.ivl||0) >= 1 ? Math.max(1, Math.round((r.ivl||1) * 100) / 100) : 0;
    }
    if(!(r.D >= 1 && r.D <= 10)){
      const baseD = 5.0 + (2.5 - (r.ease || 2.5)) * 3.0 + Math.min(4, r.lapses || 0) * 0.45;
      r.D = Math.round(fsrsClamp(baseD, 1.5, 9.5) * 100) / 100;
    }
    if(!r.lastRev && r.state === 'review' && r.due > 0){
      r.lastRev = Math.max(0, r.due - Math.max(1, r.ivl || 1) * DAY);
    }
    r.m17 = 1; ch = true;
  });
  if(ch) save();
}
// v18: Heal legacy v14 learning cards stuck at reps===0 and soften retry-inflated D on learning cards
function migrateSt18(){
  let ch = false;
  Object.keys(ST).forEach(id=>{
    const r = ST[id];
    if(!r || typeof r !== 'object' || r.m18) return;
    if(r.state === 'learning' && r.seen && (r.reps || 0) === 0){
      r.reps = 1;
    }
    if(r.state === 'learning' && (r.lapses || 0) <= 2 && (r.D || 5) > 6.5){
      r.D = 6.0;
      r.ease = mirrorEaseFromD(r.D);
    }
    r.m18 = 1; ch = true;
  });
  if(ch) save();
}
// v23: Heal learning cards whose D spiraled >6.5 from repeated same-day 10m retries
function migrateSt23(){
  let ch = false;
  Object.keys(ST).forEach(id=>{
    const r = ST[id];
    if(!r || typeof r !== 'object' || r.m23) return;
    if(r.state === 'learning' && (r.D || 5) > 6.5){
      r.D = (r.lapses || 0) <= 2 ? 6.0 : 6.5;
      r.ease = mirrorEaseFromD(r.D);
    } else if(r.state === 'review' && (r.reps || 0) <= 2 && (r.lapses || 0) <= 2 && (r.D || 5) > 7.5){
      r.D = 6.5;
      r.ease = mirrorEaseFromD(r.D);
    }
    r.m23 = 1; ch = true;
  });
  if(ch) save();
}
// v38: Non-destructive D-Hell heal (never deletes ST entries) and live Auto snap reconciliation
function reconcileAutoSnapCap(nowOpt){
  const now = (typeof nowOpt === 'number' && Number.isFinite(nowOpt)) ? nowOpt : Date.now();
  if(typeof DAILY_STAT === 'undefined' || !DAILY_STAT || !DAILY_STAT.snap || DAILY_STAT.snap.v !== 6) return false;
  const dk = localDayKey(new Date(now));
  if(DAILY_STAT.day !== dk || DAILY_STAT.bypassDay === dk) return false;
  if(typeof S !== 'undefined' && S && S.maxRevDay > 0) return false;
  if(typeof ALL === 'undefined' || !Array.isArray(ALL) || !ALL.length) return false;
  if(typeof effectiveReviewCap !== 'function' || typeof refreshDailySnap !== 'function') return false;
  const sn = DAILY_STAT.snap;
  const rollover = (typeof nextStudyDayStart === 'function') ? nextStudyDayStart(now) : (now + DAY);
  const byId = new Map(ALL.map(l => [l.id, l]));
  const allDue = queueDueReviews(now);
  const dueIds = new Set(allDue.map(l => l.id));
  const dueLearnCnt = allDue.filter(l => isNewLearning(recOf(l))).length;
  const dueRelearnCnt = allDue.filter(l => recOf(l).state === 'relearning').length;
  let pendLearnCnt = 0, pendRelearnCnt = 0;
  (sn.ids || []).forEach(id => {
    if(dueIds.has(id)) return;
    const l = byId.get(id);
    if(!l || !isQueueLine(l) || isNew(l)) return;
    const r = recOf(l);
    if(r.due > now && r.due < rollover){
      if(isNewLearning(r)) pendLearnCnt++;
      else if(r.state === 'relearning') pendRelearnCnt++;
    }
  });
  const cap = effectiveReviewCap(now, dueLearnCnt + pendLearnCnt, dueRelearnCnt + pendRelearnCnt);
  if((sn.revIds || []).length > cap){
    refreshDailySnap(now);
    return true;
  }
  return false;
}
function migrateSt38(nowOpt){
  const now = (typeof nowOpt === 'number' && Number.isFinite(nowOpt)) ? nowOpt : Date.now();
  let ch = false;
  Object.keys(ST).forEach(id=>{
    const r = ST[id];
    if(!r || typeof r !== 'object') return;
    if(r.m38){
      if((r.m38 || 0) < 2){
        if((r.state === 'review' || r.state === 'relearning') && typeof r.prePartialD === 'number' && Number.isFinite(r.prePartialD)){
          const laps = r.lapses || 0;
          const stk = r.s || 0;
          const ceilD = laps === 0 ? 6.2 : fsrsClamp(6.05 + 0.45 * Math.min(5, laps) - 0.15 * Math.min(3, stk), 4.8, 8.2);
          const roundedCeil = Math.round(ceilD * 100) / 100;
          if(r.prePartialD > roundedCeil){
            r.prePartialD = roundedCeil;
          }
        }
        r.m38 = 2;
        ch = true;
      }
      return;
    }
    if(r.state === 'learning'){
      if((r.D || 5) > 6.0){
        r.D = 6.0;
        r.ease = mirrorEaseFromD(r.D);
      }
    } else if(r.state === 'review' || r.state === 'relearning'){
      const laps = r.lapses || 0;
      const stk = r.s || 0;
      const ceilD = laps === 0 ? 6.2 : fsrsClamp(6.05 + 0.45 * Math.min(5, laps) - 0.15 * Math.min(3, stk), 4.8, 8.2);
      const roundedCeil = Math.round(ceilD * 100) / 100;
      if((r.D || 5) > roundedCeil){
        r.D = roundedCeil;
        r.ease = mirrorEaseFromD(r.D);
      }
      if(typeof r.prePartialD === 'number' && Number.isFinite(r.prePartialD) && r.prePartialD > roundedCeil){
        r.prePartialD = roundedCeil;
      }
    }
    r.m38 = 2;
    ch = true;
  });
  if(ch){
    save();
    reconcileAutoSnapCap(now);
  }
}
// v19: Extension-aware SRS sync (pure tail extend -> guided mini-intro keeping S/D; mid-edit -> soft relearn without lapse)
function parseMoveTokens(mStr){
  return String(mStr||'').replace(/\d+\.(\.\.)?/g,'').trim().split(/\s+/).filter(Boolean).map(s=>s.replace(/[+#!?]/g,''));
}
function moveKeyOf(mv){
  if(!mv) return '';
  if(typeof mv === 'string') return mv.trim();
  if(typeof mv !== 'object' || Array.isArray(mv)) return '';
  const okSq = v => (typeof v === 'number' && Number.isInteger(v) && v >= 0 && v <= 63) || (typeof v === 'string' && v.trim().length > 0);
  if(!okSq(mv.from) || !okSq(mv.to)) return '';
  const f = typeof mv.from === 'string' ? mv.from.trim() : mv.from;
  const t = typeof mv.to === 'string' ? mv.to.trim() : mv.to;
  const p = typeof mv.promo === 'string' ? mv.promo.trim().toUpperCase() : '';
  return f + '-' + t + p;
}
function invalidateDivergingPosOnMoveChange(oldM, newM, forceReset){
  if(!oldM || !newM || typeof compile !== 'function') return;
  const oldC = compile({ id:'_old', n:'_old', m:oldM });
  const newC = compile({ id:'_new', n:'_new', m:newM });
  if(oldC.err || newC.err) return;
  let chM = false, chE = false;
  const lim = Math.min(oldC.moves.length, newC.moves.length);
  for(let k = 0; k < lim; k++){
    const samePk = oldC.keys[k] === newC.keys[k];
    const diffMv = moveKeyOf(oldC.moves[k]) !== moveKeyOf(newC.moves[k]);
    if((samePk && diffMv) || (forceReset && diffMv)){
      const pk = oldC.keys[k];
      if(POS_M[pk]){ delete POS_M[pk]; chM = true; }
      if(POS_ERR[pk] && (POS_ERR[pk].streak || 0) > 0){
        POS_ERR[pk].streak = 0;
        chE = true;
      }
      const newSan = newC.sans[k];
      if(POS_ERR[pk] && POS_ERR[pk].moves && newSan && POS_ERR[pk].moves[newSan]){
        delete POS_ERR[pk].moves[newSan];
        chE = true;
      }
    }
  }
  if(chM) savePosM();
  if(chE) savePosErr();
}
function syncSrsOnLineMoveChange(id, oldM, newM, forceReset){
  const r = ST[id];
  if(!r || (r.reps===0 && !(r.lapses>0) && !r.seen)){
    if(forceReset || (oldM && newM && oldM !== newM)) invalidateDivergingPosOnMoveChange(oldM, newM, !!forceReset);
    return 'new';
  }
  if(forceReset){
    invalidateDivergingPosOnMoveChange(oldM, newM, true);
    delete ST[id];
    if(typeof S !== 'undefined' && S){
      if(Array.isArray(S.retryQ)) S.retryQ = S.retryQ.filter(x => x !== id);
      if(S.retryQueuedAt && typeof S.retryQueuedAt === 'object') delete S.retryQueuedAt[id];
      if(S.retryPly && typeof S.retryPly === 'object') delete S.retryPly[id];
      if(S.retryLeft && typeof S.retryLeft === 'object') delete S.retryLeft[id];
      if(S.spotOnly && typeof S.spotOnly.delete === 'function') S.spotOnly.delete(id);
    }
    refreshDailySnap(); save(); return 'reset';
  }
  const oldT = parseMoveTokens(oldM), newT = parseMoveTokens(newM);
  if(oldT.length === newT.length && oldT.every((t,i)=>t===newT[i])) return 'same';
  const isPureExtend = oldT.length > 0 && newT.length > oldT.length && oldT.every((t,i)=>t===newT[i]);
  const now = Date.now();
  if(isPureExtend){
    if(r.depthPly > 0 && r.depthPly < oldT.length){
      if(r.stageIntroFromPly >= newT.length) delete r.stageIntroFromPly;
      r.modTs = now;
      save();
      return 'extended';
    }
    const baseFrom = (r.stageIntroFromPly > 0 && r.stageIntroFromPly < oldT.length) ? Math.min(oldT.length, r.stageIntroFromPly) : oldT.length;
    r.extFromPly = ((r.extPending || r.extFromPly > 0) && r.extFromPly > 0) ? Math.min(r.extFromPly, baseFrom) : baseFrom;
    delete r.stageIntroFromPly;
    delete r.stageIntroTs;
    if(r.state === 'review'){
      r.extPending = 1;
    } else if(r.state === 'learning' || r.state === 'relearning'){
      delete r.extPending;
      r.step = 0;
    }
    r.due = Math.min(r.due || now, now);
    r.modTs = now;
    refreshDailySnap(); save();
    return 'extended';
  }
  invalidateDivergingPosOnMoveChange(oldM, newM, false);
  r.pm = {};
  delete r.extFromPly; delete r.extPending; delete r.depthPly; delete r.stageIntroFromPly; delete r.stageIntroTs; delete r.peekTs; delete r.partialConfirmRetry;
  r.partialRun = 0; delete r.hardRun; delete r.partialTs; delete r.prePartialD; delete r.pendingS; delete r.warmupPending; r.s = 0;
  if(r.state === 'review'){
    r.prevIvl = Math.max(1, r.ivl || 1);
    r.postRelearnS = Math.max(1, Math.round((r.S || r.ivl || 1) * 0.7 * 100) / 100);
    r.S = r.postRelearnS;
    r.state = 'relearning'; r.step = 0; r.reps = Math.max(1, r.reps||1);
    r.ivl = ankiCfg().relearnSteps[0] / 1440;
  } else if(r.state === 'learning' || r.state === 'relearning'){
    r.step = 0;
    r.ivl = (r.state === 'relearning' ? ankiCfg().relearnSteps[0] : ankiCfg().learnSteps[0]) / 1440;
  }
  r.due = now; r.modTs = now;
  refreshDailySnap(); save();
  return 'edited';
}
function isStagedRecord(l, r){
  const full = (l && Array.isArray(l.moves)) ? l.moves.length : 0;
  if(!r) return false;
  if(!(full > 0)) return !!(r.depthPly > 0 || r.stageIntroFromPly > 0);
  return (r.depthPly > 0 && r.depthPly < full) || (r.stageIntroFromPly > 0 && r.stageIntroFromPly < full);
}
const isDue=(l,now=Date.now())=>{const r=recOf(l); return isNew(l) || r.due<=now;};
const isHard=l=>{const r=recOf(l); return (r.D||5)>=6.8 || ((r.lapses||0)>0 && (r.s||0)<3);};
const isMastered=l=>{const r=recOf(l); return !isLearning(r) && !isStagedRecord(l, r) && ((r.ivl||0)>=3 || (r.S||0)>=3);};

// v26: Authoritative FSRS-5 state machine with 4 outcomes (good/hard/partial/again), 4 AM study-day check, one-time warmupPending
// v38 Phase 2: Progressive depth scaffolding (isolated strictly to graded Drill)
function computeInitialDepthPly(line, now){
  if(!line || !Array.isArray(line.moves) || !line.moves.length) return 0;
  const full = line.moves.length;
  if(typeof isActiveLine === 'function' && !isActiveLine(line)) return full;
  if(line.k === 'p' || (typeof tierOf === 'function' && tierOf(line) !== 'core')) return full;
  const uPlies = (typeof getUserTurnPlies === 'function') ? getUserTurnPlies(line) : [];
  if(uPlies.length < 9) return full;
  const t = (typeof now === 'number' && Number.isFinite(now)) ? now : Date.now();
  const firstNovelIdx = uPlies.findIndex(p => !(typeof isAutoPos === 'function' && line.keys && isAutoPos(line.keys[p], t, line.moves[p])));
  if(firstNovelIdx < 0) return full;
  const bp = (typeof line.bp === 'number' && line.bp > 0) ? line.bp : 0;
  let bpIdx = bp > 0 ? uPlies.findIndex(p => p >= bp) : 0;
  if(bpIdx < 0) bpIdx = 0;
  const targetCount = Math.max(bpIdx + 2, firstNovelIdx + 6);
  if(targetCount >= uPlies.length || (uPlies.length - targetCount) <= 3) return full;
  return uPlies[targetCount - 1] + 1;
}
function computeNextStageDepthPly(line, prevDepthPly){
  if(!line || !Array.isArray(line.moves) || !line.moves.length) return 0;
  const full = line.moves.length;
  const uPlies = (typeof getUserTurnPlies === 'function') ? getUserTurnPlies(line) : [];
  if(!uPlies.length || !(prevDepthPly > 0) || prevDepthPly >= full) return full;
  const curCount = uPlies.filter(p => p < prevDepthPly).length;
  const nextCount = curCount + 6;
  if(nextCount >= uPlies.length || (uPlies.length - nextCount) <= 3) return full;
  return uPlies[nextCount - 1] + 1;
}
function stageMetaForLine(line, endPly){
  if(!line || !Array.isArray(line.moves) || !line.moves.length){
    return { isStaged: false, stageNum: 1, totalStages: 1, endPly: 0, fullPlies: 0 };
  }
  const fullPlies = line.moves.length;
  const eff = (typeof endPly === 'number' && endPly > 0 && endPly < fullPlies) ? endPly : fullPlies;
  const isStaged = eff > 0 && eff < fullPlies;
  const uPlies = (typeof getUserTurnPlies === 'function') ? getUserTurnPlies(line) : [];
  if(!isStaged || uPlies.length < 9){
    return { isStaged, stageNum: 1, totalStages: 1, endPly: eff, fullPlies };
  }
  const bp = (typeof line.bp === 'number' && line.bp > 0) ? line.bp : 0;
  let bpIdx = bp > 0 ? uPlies.findIndex(p => p >= bp) : 0;
  if(bpIdx < 0) bpIdx = 0;
  const baseCount = Math.min(uPlies.length, Math.max(bpIdx + 2, 6));
  const cur0 = (baseCount >= uPlies.length || (uPlies.length - baseCount) <= 3) ? fullPlies : (uPlies[baseCount - 1] + 1);
  const initNow = computeInitialDepthPly(line);
  const isFirstStage = (eff <= cur0) || (initNow < fullPlies && eff === initNow) || (cur0 < fullPlies && eff < computeNextStageDepthPly(line, cur0));
  let cur = isFirstStage ? eff : cur0;
  let stageNum = 1;
  let totalStages = 1;
  let found = isFirstStage || cur >= eff;
  let guard = 0;
  while(cur < fullPlies && guard < 12){
    const nxt = computeNextStageDepthPly(line, cur);
    if(nxt <= cur) break;
    totalStages++;
    if(!found){
      stageNum = totalStages;
      if(nxt >= eff) found = true;
    }
    cur = nxt;
    guard++;
  }
  if(!found) stageNum = Math.max(1, totalStages);
  return { isStaged, stageNum, totalStages, endPly: eff, fullPlies };
}
function effectiveEndPly(line, rec){
  if(!line || !Array.isArray(line.moves)) return 0;
  const full = line.moves.length;
  const sameLine = !!(typeof S !== 'undefined' && S && S.line && S.line.id === line.id);
  const inSubRunner = typeof isSingleLineSubRunnerActive === 'function' && isSingleLineSubRunnerActive();
  const isGradedSub = !!(typeof S !== 'undefined' && S && S.sub && S.sub.graded);
  const inGradedDrill = typeof S !== 'undefined' && S && S.mode === 'drill' && !S.sandbox && !S.spotDrill && !S.workout &&
    !(inSubRunner && !isGradedSub) &&
    !S.ungradedReplay && !(sameLine && S.stageFullOverride);
  if(!inGradedDrill) return full;
  if(sameLine && S.intro && S.stageIntroEndPly > 0 && S.stageIntroEndPly < full) return S.stageIntroEndPly;
  if(rec && rec.state === 'review' && rec.stageIntroFromPly > 0 && rec.stageIntroFromPly < full && !(sameLine && S.stageIntro)){
    const siSeen = !!(((rec.stageIntroTs || 0) > 0 && (rec.stageIntroTs || 0) >= (rec.lastRev || 0)) || ((rec.learnTs || 0) > (rec.lastRev || 0) && !(rec.peekTs > 0 && rec.peekTs === rec.learnTs)));
    if(rec.due > Date.now() && !siSeen) return rec.stageIntroFromPly;
  }
  if(rec && rec.depthPly > 0 && rec.depthPly < full) return rec.depthPly;
  return full;
}
function computeReviewElapsedDays(r, now){
  const prevS = Math.max(1, r.S || r.ivl || 1);
  const prevD = fsrsClamp(r.D || 5.0, 1, 10);
  const prevDue = r.due || 0;
  const revAnchor = r.lastRev || 0;
  const sameDayAnchor = Math.max(revAnchor, r.partialTs || 0);
  const refIvl = (r.ivl && r.ivl >= 1) ? r.ivl : prevS;
  const rawElapsedDays = revAnchor
    ? Math.max(0, (now - revAnchor) / DAY)
    : (prevDue ? Math.max(0, (now - (prevDue - refIvl * DAY)) / DAY) : refIvl);
  const dk = localDayKey(new Date(now));
  const isSameStudyDay = !!(sameDayAnchor && sameDayAnchor <= 8.64e15 && (sameDayAnchor > now || localDayKey(new Date(sameDayAnchor)) === dk));
  const wasDue = !prevDue || prevDue <= now;
  const studyDaysElapsed = (revAnchor > 0 && !isSameStudyDay && wasDue) ? safeDayDiff(now, revAnchor) : NaN;
  const elapsedDays = (Number.isFinite(studyDaysElapsed) && studyDaysElapsed >= 1)
    ? Math.max(rawElapsedDays, 0.80 * studyDaysElapsed)
    : rawElapsedDays;
  return { prevS, prevD, prevDue, revAnchor, sameDayAnchor, isSameStudyDay, wasDue, rawElapsedDays, elapsedDays };
}
function computePostRelearnS(prevS, rawForgetS, opts){
  const o = opts || {};
  if(prevS >= 3.0 && (o.totalUser || 0) >= 10 && typeof o.acc === 'number' && o.acc >= 0.78){
    const blend = Math.min(0.60, Math.max(0, (o.acc - 0.75) * 2.2));
    return Math.max(1.0, Math.round((rawForgetS * (1 - blend) + (prevS * 0.50) * blend) * 100) / 100);
  }
  return Math.max(1, rawForgetS);
}
function getReviewPeekAnchor(r){
  if(!r) return 0;
  const legacyPeek = (r.learnTs && !(r.stageIntroFromPly > 0) && !r.extPending && !(r.stageIntroTs > 0 && r.stageIntroTs === r.learnTs)) ? r.learnTs : 0;
  return Math.max(r.peekTs || 0, legacyPeek);
}
function gradeAnki(l, quality, opts){
  opts = opts || {};
  const now = opts.now || Date.now();
  const cfg = ankiCfg();
  const wasNew = isNew(l);
  const zone = opts.zone || '';
  const q = (quality==='easy') ? 'easy'
    : ((quality===true||quality==='clean'||quality==='good') ? 'good'
      : (quality==='partial' ? 'partial'
        : ((quality===false||quality==='fail'||quality==='again') ? 'again' : 'hard')));
  const r = ST[l.id] || (ST[l.id] = {reps:0, ivl:0, S:0, D:5.0, ease:2.5, due:0, lastRev:0, lapses:0, s:0, state:'new', step:0, leech:0});
  if(!r.state){
    r.state = (r.ivl>=1) ? 'review' : ((r.reps>=1||r.seen) ? 'learning' : 'new');
  }
  if(!(r.D >= 1 && r.D <= 10)) r.D = 5.0;
  const before = {
    state: r.state, ivl: r.ivl||0, S: r.S||0, D: r.D||5.0, ease: r.ease||2.5,
    lastRev: r.lastRev||0, reps: r.reps||0, lapses: r.lapses||0, prevIvl: r.prevIvl||0,
    postRelearnS: r.postRelearnS||0, step: r.step||0, due: r.due||0, s: r.s||0, leech: r.leech||0, seen: r.seen?1:0,
    hardRun: r.hardRun||0, partialRun: r.partialRun||0, dDay: r.dDay||'', dDayBump: r.dDayBump||0,
    warmupPending: r.warmupPending?1:0, learnTs: r.learnTs||0, peekTs: r.peekTs||0, stageIntroTs: r.stageIntroTs||0, partialTs: r.partialTs||0, prePartialD: r.prePartialD||0, pendingS: r.pendingS||0,
    extPending: r.extPending?1:0, extFromPly: r.extFromPly||0, modTs: r.modTs||0,
    partialConfirmRetry: r.partialConfirmRetry?1:0, depthPly: r.depthPly||0, stageIntroFromPly: r.stageIntroFromPly||0
  };
  if(wasNew) bumpNewToday(l.id, now);
  r.seen = 1; r.m13 = 1; r.m15 = 1; r.m16 = 1; r.m17 = 1; r.m18 = 1; r.m23 = 1; r.m38 = 2;
  const dk = localDayKey(new Date(now));
  const acc = typeof opts.acc === 'number' ? opts.acc : (zone === 'tail' ? 1 : 0);
  const isHighAcc = acc >= 0.85;
  const bumpLearningD = (g, mild, ctx) => {
    const c = ctx || {};
    if(c.isWarm || c.fromRetry || c.isEarly || c.abandoned || r.state === 'relearning') return;
    const curD = r.D || fsrsInitD(g);
    const MAX_LEARN_D = 6.2;
    const capD = curD > MAX_LEARN_D ? curD : MAX_LEARN_D;
    if(r.dDay !== dk){
      const rawStep = g === 1 ? 0.35 : (mild ? 0.10 : 0.15);
      r.D = Math.round(fsrsClamp(Math.min(capD, curD + rawStep), 1, 10) * 100) / 100;
      r.dDay = dk; r.dDayBump = 0;
    } else {
      const MAX_SD_BUMP = 0.15;
      const used = r.dDayBump || 0;
      const rawDlt = g === 1 ? 0.08 : (mild ? 0.02 : 0.04);
      const dlt = Math.max(0, Math.min(rawDlt, MAX_SD_BUMP - used));
      if(dlt > 0){
        r.D = Math.round(fsrsClamp(Math.min(capD, curD + dlt), 1, 10) * 100) / 100;
        r.dDayBump = Math.round((used + dlt) * 100) / 100;
      }
    }
  };
  let warmup = false, retryCleared = false, early = false, sameDayRepeat = false, partialConfirm = false, peekConfirm = false, leechHit = false, tailGrad = false, provGrad = false, stageUnlocked = false, stageNextPly = 0, stageIntroRetry = false, stageRestaged = false, R = 1;

  if(r.state === 'new' || r.state === 'learning'){
    const steps = cfg.learnSteps;
    const curStep = Math.min(r.step||0, steps.length - 1);
    const earlyTol = Math.min(5 * MIN, steps[curStep] * MIN * 0.5);
    const rawIsWarm = !!(r.warmupPending && (opts.fromRetry || (r.learnTs && now >= r.learnTs && (now - r.learnTs) < earlyTol)));
    const isWarm = (opts.inRunSandboxPeek && (q === 'partial' || q === 'again')) ? false : rawIsWarm;
    delete r.warmupPending;
    const isEarly = r.due > now && (r.due - now) > earlyTol;
    const dCtx = { isWarm, fromRetry: !!opts.fromRetry, isEarly, abandoned: !!opts.abandoned };
    if(q === 'easy' && r.state === 'new'){
      r.state = 'review'; r.step = 0; r.reps = 2;
      r.S = opts.autoEasy ? 1.8 : Math.max(4, cfg.easyIvl);
      r.D = fsrsInitD(4);
      delete r.partialRun; delete r.hardRun; delete r.dDay; delete r.dDayBump; delete r.partialTs; delete r.prePartialD; delete r.partialConfirmRetry; delete r.extPending; delete r.extFromPly; delete r.peekTs;
      r.ivl = Math.max(opts.autoEasy ? 2 : cfg.easyIvl, fsrsIvl(r.S, cfg.fsrsRet, cfg.maxIvl));
      r.due = snapToStudyDay(now, r.ivl);
      r.lastRev = now; r.s = 1;
    } else if(q === 'easy' && r.state === 'learning' && !isWarm && !opts.fromRetry && !isEarly){
      r.state = 'review'; r.step = 0; r.reps = Math.max(2, (r.reps||1) + 1);
      r.S = opts.autoEasy ? 1.8 : Math.max(4, cfg.easyIvl);
      r.D = fsrsInitD(4);
      delete r.partialRun; delete r.hardRun; delete r.dDay; delete r.dDayBump; delete r.partialTs; delete r.prePartialD; delete r.partialConfirmRetry; delete r.extPending; delete r.extFromPly; delete r.peekTs;
      r.ivl = Math.max(opts.autoEasy ? 2 : cfg.easyIvl, fsrsIvl(r.S, cfg.fsrsRet, cfg.maxIvl));
      r.due = snapToStudyDay(now, r.ivl);
      r.lastRev = now; r.s = (r.s||0) + 1;
    } else if(q === 'good' || q === 'easy'){
      r.partialRun = 0; delete r.hardRun;
      if(r.state === 'new'){
        r.state = 'learning'; r.step = 0; r.reps = 1;
        r.D = fsrsInitD(3); r.partialRun = 0; delete r.hardRun; r.dDay = dk; r.dDayBump = 0;
        r.ivl = steps[0] / 1440; r.due = now + steps[0] * MIN;
        r.s = (r.s||0) + 1;
      } else {
        if(isWarm){
          r.due = now + steps[curStep] * MIN; warmup = true;
        } else if(opts.fromRetry){
          r.due = now + steps[curStep] * MIN; retryCleared = true;
        } else if(isEarly){
          early = true;
        } else {
          const nextStep = (r.step||0) + 1;
          if(nextStep < steps.length){
            r.state = 'learning'; r.step = nextStep;
            r.ivl = steps[nextStep] / 1440; r.due = now + steps[nextStep] * MIN;
            r.s = (r.s||0) + 1;
          } else {
            r.state = 'review'; r.step = 0; r.reps = Math.max(2, (r.reps||1) + 1);
            r.S = Math.max(1.0, Math.min(FSRS_W[2], cfg.gradIvl * 1.2));
            r.D = r.D > 0 ? fsrsNextD(r.D, 3) : fsrsInitD(3);
            delete r.partialRun; delete r.hardRun; delete r.dDay; delete r.dDayBump; delete r.partialTs; delete r.prePartialD; delete r.partialConfirmRetry; delete r.warmupPending; delete r.extPending; delete r.extFromPly; delete r.peekTs;
            r.ivl = r.S <= 1.5 ? 1 : fsrsIvl(r.S, cfg.fsrsRet, cfg.maxIvl);
            r.due = snapToStudyDay(now, r.ivl);
            r.lastRev = now; r.s = (r.s||0) + 1;
          }
        }
      }
    } else if(isEarly && !opts.fromRetry && !isWarm && !opts.abandoned){
      early = true;
    } else if(q === 'partial' || q === 'hard'){
      const isRealPartial = q === 'partial' && !isWarm && !opts.fromRetry && !isEarly;
      const mild = (zone === 'tail') || isHighAcc;
      const nextPartialRun = isRealPartial ? ((r.partialRun || r.hardRun || 0) + 1) : (r.partialRun || r.hardRun || 0);
      const canTailGrad = !opts.abandoned && (r.state === 'learning') && (zone === 'tail') && isRealPartial && ((r.step || 0) + 1 >= steps.length);
      const canProvGrad = !opts.abandoned && (r.state === 'learning') && isRealPartial && nextPartialRun >= 2;
      if(canTailGrad || canProvGrad){
        r.state = 'review'; r.step = 0; r.reps = Math.max(2, (r.reps||1) + 1);
        r.S = 1.0; r.ivl = 1; r.due = snapToStudyDay(now, 1); r.lastRev = now; r.s = 0;
        bumpLearningD(2, mild, dCtx);
        delete r.partialRun; delete r.hardRun; delete r.dDay; delete r.dDayBump; delete r.partialTs; delete r.prePartialD; delete r.partialConfirmRetry; delete r.extPending; delete r.extFromPly; delete r.peekTs;
        if(canTailGrad) tailGrad = true;
        else provGrad = true;
      } else {
        r.s = 0; r.state = 'learning'; r.step = curStep;
        r.reps = Math.max(1, r.reps || 0);
        if(isRealPartial){ r.partialRun = nextPartialRun; delete r.hardRun; }
        bumpLearningD(2, mild, dCtx);
        r.ivl = steps[curStep] / 1440;
        r.due = now + steps[curStep] * MIN;
        if(isWarm) warmup = true;
      }
    } else {
      r.s = 0; r.state = 'learning'; r.step = 0;
      r.reps = Math.max(1, r.reps || 0);
      r.partialRun = 0; delete r.hardRun;
      bumpLearningD(1, false, dCtx);
      r.ivl = steps[0] / 1440; r.due = now + steps[0] * MIN;
      if(isWarm) warmup = true;
    }
  } else if(r.state === 'relearning'){
    const rSteps = cfg.relearnSteps;
    const curStep = Math.min(r.step||0, rSteps.length - 1);
    const earlyTol = Math.min(5 * MIN, rSteps[curStep] * MIN * 0.5);
    const rawIsWarm = !!(r.warmupPending && (opts.fromRetry || (r.learnTs && now >= r.learnTs && (now - r.learnTs) < earlyTol)));
    const isWarm = (opts.inRunSandboxPeek && (q === 'partial' || q === 'again')) ? false : rawIsWarm;
    delete r.warmupPending;
    const isEarly = r.due > now && (r.due - now) > earlyTol;
    if(q === 'easy' && !isWarm && !opts.fromRetry && !isEarly){
      const baseS = Math.max(1, r.postRelearnS || r.S || Math.max(1, (r.prevIvl || 1) * cfg.lapseMult));
      const baseD = fsrsClamp(r.D || 5.0, 1, 10);
      r.state = 'review'; r.step = 0;
      r.S = Math.min(cfg.maxIvl * 2, Math.max(baseS, fsrsSameDayS(baseS, 4)));
      r.D = fsrsNextD(baseD, 4);
      r.ivl = Math.max(cfg.easyIvl, fsrsIvl(r.S, cfg.fsrsRet, cfg.maxIvl));
      r.due = snapToStudyDay(now, r.ivl);
      r.lastRev = now; r.s = (r.s||0) + 1;
      delete r.postRelearnS; delete r.partialRun; delete r.hardRun; delete r.dDay; delete r.dDayBump; delete r.partialTs; delete r.prePartialD; delete r.partialConfirmRetry; delete r.extPending; delete r.extFromPly; delete r.stageIntroFromPly; delete r.stageIntroTs; delete r.peekTs;
    } else if(q === 'good' || q === 'easy'){
      r.partialRun = 0; delete r.hardRun;
      if(isWarm){
        r.due = now + rSteps[curStep] * MIN; warmup = true;
      } else if(opts.fromRetry){
        r.due = now + rSteps[curStep] * MIN; retryCleared = true;
      } else if(isEarly){
        early = true;
      } else {
        const nextStep = (r.step||0) + 1;
        if(nextStep < rSteps.length){
          r.state = 'relearning'; r.step = nextStep;
          r.ivl = rSteps[nextStep] / 1440; r.due = now + rSteps[nextStep] * MIN;
          r.s = (r.s||0) + 1;
        } else {
          r.state = 'review'; r.step = 0;
          r.S = Math.min(cfg.maxIvl * 2, Math.max(1.0, r.postRelearnS || Math.max(1, Math.round((r.prevIvl || 1) * cfg.lapseMult * 100) / 100)));
          r.ivl = r.S <= 1.5 ? 1 : fsrsIvl(r.S, cfg.fsrsRet, cfg.maxIvl);
          if(r.ivl >= 3 || (cfg.loadBalance && r.ivl >= 2 && r.S > 1.8)){
            r.ivl = cfg.loadBalance
              ? loadBalancedFuzzIvl(r.ivl, cfg.maxIvl, now, l.id, { allowShortSpill: r.S > 1.8, curS: r.S })
              : fuzzIvl(r.ivl, cfg.maxIvl);
          }
          r.due = snapToStudyDay(now, r.ivl);
          r.lastRev = now; r.s = (r.s||0) + 1;
          delete r.postRelearnS; delete r.partialRun; delete r.hardRun; delete r.dDay; delete r.dDayBump; delete r.partialTs; delete r.prePartialD; delete r.partialConfirmRetry; delete r.extPending; delete r.extFromPly; delete r.stageIntroFromPly; delete r.stageIntroTs; delete r.peekTs;
        }
      }
    } else if(isEarly && !opts.fromRetry && !isWarm && !opts.abandoned){
      early = true;
    } else if(q === 'partial' || q === 'hard'){
      const isRealPartial = q === 'partial' && !isWarm && !opts.fromRetry && !isEarly;
      const nextPartialRun = isRealPartial ? ((r.partialRun || r.hardRun || 0) + 1) : (r.partialRun || r.hardRun || 0);
      const onLastStep = (r.step || 0) + 1 >= rSteps.length;
      const canTailGrad = !opts.abandoned && (zone === 'tail') && isRealPartial && onLastStep;
      const canProvGrad = !opts.abandoned && isRealPartial && nextPartialRun >= 2 && onLastStep;
      if(canTailGrad || canProvGrad){
        r.state = 'review'; r.step = 0;
        r.S = Math.min(cfg.maxIvl * 2, Math.max(1.0, Math.round((r.postRelearnS || Math.max(1, (r.prevIvl || 1) * cfg.lapseMult)) * 0.85 * 100) / 100));
        r.ivl = r.S <= 1.5 ? 1 : Math.max(1, Math.min(3, fsrsIvl(r.S, cfg.fsrsRet, cfg.maxIvl)));
        r.due = snapToStudyDay(now, r.ivl); r.lastRev = now; r.s = 0;
        delete r.partialRun; delete r.hardRun; delete r.dDay; delete r.dDayBump; delete r.postRelearnS; delete r.partialTs; delete r.prePartialD; delete r.partialConfirmRetry; delete r.extPending; delete r.extFromPly; delete r.stageIntroFromPly; delete r.stageIntroTs; delete r.peekTs;
        if(canTailGrad) tailGrad = true;
        else provGrad = true;
      } else {
        r.s = 0; r.step = curStep;
        if(isRealPartial){ r.partialRun = nextPartialRun; delete r.hardRun; }
        r.ivl = rSteps[curStep] / 1440; r.due = now + rSteps[curStep] * MIN;
        if(isWarm) warmup = true;
      }
    } else {
      r.s = 0; r.step = 0; r.partialRun = 0; delete r.hardRun;
      r.ivl = rSteps[0] / 1440; r.due = now + rSteps[0] * MIN;
      if(isWarm) warmup = true;
    }
  } else {
    // state === 'review' — Two-Phase Pending-Hard FSRS-5
    const { prevS, prevD, prevDue, revAnchor, isSameStudyDay, wasDue, elapsedDays } = computeReviewElapsedDays(r, now);
    R = fsrsR(elapsedDays, prevS);
    const extTol = Math.min(5 * MIN, cfg.learnSteps[0] * MIN * 0.5);
    const isExtWarm = !!(r.warmupPending && (opts.fromRetry || (r.learnTs && now >= r.learnTs && (now - r.learnTs) < extTol)));
    const stageAnchor = Math.max(r.stageIntroTs || 0, (r.learnTs && !(r.peekTs > 0 && r.peekTs === r.learnTs)) ? r.learnTs : 0);
    const isStageIntroPending = !!(r.stageIntroFromPly > 0 && (((r.stageIntroTs || 0) > 0 && (r.stageIntroTs || 0) >= revAnchor) || stageAnchor > revAnchor));
    const stageTol = Math.min(5 * MIN, cfg.learnSteps[0] * MIN * 0.5);
    const isStageWarm = !!(isStageIntroPending && r.warmupPending && (opts.fromRetry || (stageAnchor && now >= stageAnchor && (now - stageAnchor) < stageTol)));
    const isStageEarly = !!(isStageIntroPending && prevDue > now && (prevDue - now) > Math.min(2 * MIN, stageTol));
    const isWarmDef = !!(prevDue > now && !isStageIntroPending && typeof isWarmDeferredReview === 'function' && isWarmDeferredReview(r, now));
    const recentNonStageLearn = isStageIntroPending
      ? !!(r.peekTs && now >= r.peekTs && (now - r.peekTs) < 5 * MIN)
      : !!(r.learnTs && now >= r.learnTs && (now - r.learnTs) < 5 * MIN);
    const rawIsReviewWarm = !!(recentNonStageLearn || isWarmDef);
    const isReviewWarm = (opts.inRunSandboxPeek && (q === 'partial' || q === 'again')) ? false : rawIsReviewWarm;
    const peekAnchor = getReviewPeekAnchor(r);
    const effPeekAnchor = (r.stageIntroFromPly > 0)
      ? (((r.peekTs || 0) > Math.max(revAnchor, r.stageIntroTs || 0)) ? r.peekTs : 0)
      : peekAnchor;
    const hasRecentLearnPeek = !!(!isSameStudyDay && !r.extPending && effPeekAnchor > revAnchor && now >= effPeekAnchor && (now - effPeekAnchor) >= 5 * MIN && (now - effPeekAnchor) < 18 * 60 * MIN);
    const isExtEarly = !!(r.extPending && prevDue > now && (prevDue - now) > extTol);
    delete r.warmupPending;
    const awaitingPartialConfirm = !!(r.partialTs && !isSameStudyDay && now >= r.partialTs && wasDue);

    if(r.stageIntroFromPly > 0 && opts.stageIntroMissOnly && (q === 'partial' || q === 'again') && (
      (!r.partialTs && (wasDue || isStageIntroPending)) ||
      (isStageIntroPending && awaitingPartialConfirm)
    )){
      r.due = now + cfg.learnSteps[0] * MIN;
      r.learnTs = now;
      r.stageIntroTs = now;
      stageIntroRetry = true;
    } else if(q === 'good' || q === 'easy'){
      const isEasy = (q === 'easy');
      const gNum = isEasy ? 4 : 3;
      const ebOv = (isEasy && opts.autoEasy) ? 1.35 : 0;
      if(r.extPending && isExtWarm){
        r.due = now + cfg.learnSteps[0] * MIN; warmup = true;
      } else if(r.extPending && opts.fromRetry){
        r.due = now + cfg.learnSteps[0] * MIN; retryCleared = true;
      } else if(r.extPending && isExtEarly){
        early = true;
      } else if(r.extPending && isReviewWarm){
        warmup = true;
        if(wasDue || isWarmDef){ r.due = Math.max(prevDue || 0, now + 5 * MIN); r.learnTs = now; }
      } else if(r.extPending){
        delete r.extPending; delete r.extFromPly;
        r.S = Math.min(cfg.maxIvl * 2, Math.max(1, prevS));
        r.ivl = Math.min(cfg.maxIvl, Math.max(1, r.ivl || fsrsIvl(r.S, cfg.fsrsRet, cfg.maxIvl)));
        if(r.partialTs){
          const pConfirmDue = snapToStudyDay(r.partialTs, 1);
          if(!isSameStudyDay && now >= r.partialTs && now >= pConfirmDue){
            const elapsedSincePartial = Math.max(0, (now - r.partialTs) / DAY);
            const delayedS = fsrsNextRecallS(prevD, prevS, fsrsR(elapsedSincePartial, prevS), gNum, false, ebOv);
            const baseTarget = (r.pendingS && r.pendingS > 0)
              ? r.pendingS
              : Math.max(prevS, Math.min(cfg.maxIvl * 2, fsrsNextRecallS(prevD, prevS, R, gNum, false, ebOv)));
            const targetS = Math.max(baseTarget, Math.min(prevS * 1.85, delayedS));
            r.S = Math.max(1, Math.min(cfg.maxIvl * 2, targetS));
            let nextIvl = (!isEasy && r.S <= 1.5) ? 1 : fsrsIvl(r.S, cfg.fsrsRet, cfg.maxIvl);
            if(nextIvl >= 3 || (!isEasy && cfg.loadBalance && nextIvl >= 2 && r.S > 1.8)){
              nextIvl = cfg.loadBalance
                ? loadBalancedFuzzIvl(nextIvl, cfg.maxIvl, now, l.id, { allowShortSpill: !isEasy && r.S > 1.8, curS: r.S })
                : fuzzIvl(nextIvl, cfg.maxIvl);
            }
            r.ivl = nextIvl;
            r.due = snapToStudyDay(now, nextIvl);
            r.lastRev = now; delete r.partialTs; delete r.prePartialD; delete r.pendingS; delete r.partialConfirmRetry; delete r.stageIntroFromPly; delete r.stageIntroTs;
            r.reps = Math.max((r.reps||2) + 1, 3); r.s = (r.s||0) + 1;
          } else {
            r.due = Math.max(pConfirmDue, snapToStudyDay(now, 1));
          }
        } else {
          r.due = snapToStudyDay(now, r.ivl);
          r.lastRev = now; delete r.partialTs; delete r.prePartialD; delete r.pendingS; delete r.partialConfirmRetry; delete r.stageIntroFromPly; delete r.stageIntroTs; r.s = (r.s||0) + 1;
        }
      } else if(isStageIntroPending && isStageWarm){
        r.due = now + cfg.learnSteps[0] * MIN; r.learnTs = now; r.stageIntroTs = now; warmup = true;
      } else if(isStageIntroPending && opts.fromRetry){
        r.due = now + cfg.learnSteps[0] * MIN; r.learnTs = now; r.stageIntroTs = now; retryCleared = true;
      } else if(isStageIntroPending && isStageEarly){
        early = true;
      } else if(isReviewWarm){
        warmup = true;
        if(wasDue || isWarmDef){ r.due = Math.max(prevDue || 0, now + 5 * MIN); r.learnTs = now; }
      } else if(isSameStudyDay || (r.partialTs && !wasDue)){
        sameDayRepeat = true; early = true;
      } else if(hasRecentLearnPeek){
        r.S = prevS;
        r.D = prevD;
        r.ivl = Math.min(cfg.maxIvl, Math.max(1, r.ivl || fsrsIvl(prevS, cfg.fsrsRet, cfg.maxIvl)));
        const minConfirmDue = snapToStudyDay(now, 1);
        const okPrevDue = prevDue > 0 && prevDue <= 8.64e15;
        r.due = (!wasDue && okPrevDue && prevDue > minConfirmDue) ? prevDue : minConfirmDue;
        r.lastRev = now;
        if(isStageIntroPending) r.stageIntroTs = now;
        delete r.peekTs;
        if(!(r.stageIntroFromPly > 0)) delete r.learnTs;
        delete r.partialTs; delete r.prePartialD; delete r.pendingS; delete r.partialConfirmRetry;
        peekConfirm = true;
        if(!wasDue) early = true;
      } else if(awaitingPartialConfirm){
        const elapsedSincePartial = Math.max(0, (now - r.partialTs) / DAY);
        const delayedS = fsrsNextRecallS(prevD, prevS, fsrsR(elapsedSincePartial, prevS), gNum, false, ebOv);
        const baseTarget = (r.pendingS && r.pendingS > 0)
          ? r.pendingS
          : Math.max(prevS, Math.min(cfg.maxIvl * 2, fsrsNextRecallS(prevD, prevS, R, gNum, false, ebOv)));
        const targetS = Math.max(baseTarget, Math.min(prevS * 1.85, delayedS));
        r.S = Math.max(1, Math.min(cfg.maxIvl * 2, targetS));
        if(isEasy) r.D = fsrsNextD(prevD, 4);
        let nextIvl = (!isEasy && r.S <= 1.5) ? 1 : fsrsIvl(r.S, cfg.fsrsRet, cfg.maxIvl);
        if(nextIvl >= 3 || (!isEasy && cfg.loadBalance && nextIvl >= 2 && r.S > 1.8)){
          nextIvl = cfg.loadBalance
            ? loadBalancedFuzzIvl(nextIvl, cfg.maxIvl, now, l.id, { allowShortSpill: !isEasy && r.S > 1.8, curS: r.S })
            : fuzzIvl(nextIvl, cfg.maxIvl);
        }
        r.ivl = nextIvl;
        r.due = snapToStudyDay(now, nextIvl);
        r.lastRev = now; delete r.partialTs; delete r.prePartialD; delete r.pendingS; delete r.partialConfirmRetry; delete r.stageIntroFromPly; delete r.stageIntroTs; delete r.peekTs;
        r.reps = Math.max((r.reps||2) + 1, 3); r.s = (r.s||0) + 1;
      } else {
        r.S = Math.min(cfg.maxIvl * 2, fsrsNextRecallS(prevD, prevS, R, gNum, false, ebOv));
        r.D = fsrsNextD(prevD, gNum);
        const nextStreak = (r.s || 0) + 1;
        if(!isEasy && wasDue && !isSameStudyDay && r.D > 5.0 && nextStreak >= 2){
          const dRecover = Math.min(0.35, 0.10 + 0.08 * Math.min(4, nextStreak - 1));
          r.D = Math.max(4.5, Math.round((r.D - dRecover) * 100) / 100);
        }
        let nextIvl = (!isEasy && r.S <= 1.5) ? 1 : fsrsIvl(r.S, cfg.fsrsRet, cfg.maxIvl);
        if(nextIvl >= 3 || (!isEasy && cfg.loadBalance && nextIvl >= 2 && r.S > 1.8)){
          nextIvl = cfg.loadBalance
            ? loadBalancedFuzzIvl(nextIvl, cfg.maxIvl, now, l.id, { allowShortSpill: !isEasy && r.S > 1.8, curS: r.S })
            : fuzzIvl(nextIvl, cfg.maxIvl);
        }
        const calcDue = snapToStudyDay(now, nextIvl);
        const okPrevDue = prevDue > 0 && prevDue <= 8.64e15;
        if(!wasDue && okPrevDue && prevDue > calcDue){
          r.due = prevDue;
          const dd = safeDayDiff(prevDue, now);
          r.ivl = Number.isFinite(dd) ? Math.max(nextIvl, Math.max(1, dd)) : nextIvl;
        } else {
          r.due = calcDue;
          r.ivl = nextIvl;
        }
        r.lastRev = now; delete r.partialTs; delete r.prePartialD; delete r.pendingS; delete r.partialConfirmRetry; delete r.peekTs;
        if(wasDue || isStageIntroPending){ delete r.stageIntroFromPly; delete r.stageIntroTs; }
        r.reps = Math.max((r.reps||2) + 1, 3); r.s = nextStreak;
        if(!wasDue) early = true;
        if(r.s >= 3 && (r.lapses||0) > 0){
          r.lapses--;
          if(r.lapses < cfg.leechAt) r.leech = 0;
        }
        if(wasDue && !isSameStudyDay && !awaitingPartialConfirm && !r.extPending && !before.stageIntroFromPly && r.depthPly > 0 && Array.isArray(l.moves) && r.depthPly < l.moves.length && (r.S >= 2.5 || r.s >= 2)){
          const prevDepth = r.depthPly;
          const nextPly = computeNextStageDepthPly(l, prevDepth);
          r.stageIntroFromPly = prevDepth;
          if(nextPly >= l.moves.length) delete r.depthPly;
          else r.depthPly = nextPly;
          stageUnlocked = true;
          stageNextPly = nextPly;
        }
      }
    } else if(q === 'hard'){
      if(r.extPending && isExtWarm){
        r.due = now + cfg.learnSteps[0] * MIN; warmup = true;
      } else if(r.extPending && opts.fromRetry){
        r.due = now + cfg.learnSteps[0] * MIN; retryCleared = true;
      } else if(r.extPending && isExtEarly){
        early = true;
      } else if(r.extPending && isReviewWarm){
        warmup = true;
        if(wasDue || isWarmDef){ r.due = Math.max(prevDue || 0, now + 5 * MIN); r.learnTs = now; }
      } else if(r.extPending){
        delete r.extPending; delete r.extFromPly;
        r.S = Math.min(cfg.maxIvl * 2, Math.max(1, prevS));
        r.ivl = Math.min(cfg.maxIvl, Math.max(1, r.ivl || fsrsIvl(r.S, cfg.fsrsRet, cfg.maxIvl)));
        if(r.partialTs){
          const pConfirmDue = snapToStudyDay(r.partialTs, 1);
          if(!isSameStudyDay && now >= r.partialTs && now >= pConfirmDue){
            const baseD = (typeof r.prePartialD === 'number' && Number.isFinite(r.prePartialD) && r.prePartialD >= 1 && r.prePartialD <= 10) ? Math.min(r.prePartialD, prevD) : prevD;
            const elapsedSincePartial = Math.max(0, (now - r.partialTs) / DAY);
            const delayedS = fsrsNextRecallS(prevD, prevS, fsrsR(elapsedSincePartial, prevS), 2, false);
            const basePending = Math.max((r.pendingS && r.pendingS > 0) ? r.pendingS : prevS, delayedS);
            r.D = fsrsNextD(baseD, 2);
            r.S = Math.max(1, Math.min(cfg.maxIvl * 2, Math.round(basePending * 0.92 * 100) / 100));
            let nextIvl = r.S <= 1.5 ? 1 : fsrsIvl(r.S, cfg.fsrsRet, cfg.maxIvl);
            if(nextIvl >= 3) nextIvl = cfg.loadBalance ? loadBalancedFuzzIvl(nextIvl, cfg.maxIvl, now, l.id) : fuzzIvl(nextIvl, cfg.maxIvl);
            r.ivl = nextIvl;
            r.due = snapToStudyDay(now, nextIvl);
            r.lastRev = now; delete r.partialTs; delete r.prePartialD; delete r.pendingS; delete r.partialConfirmRetry; delete r.stageIntroFromPly; delete r.stageIntroTs; delete r.peekTs;
            r.reps = Math.max((r.reps||2) + 1, 3); r.s = (r.s||0) + 1;
          } else {
            r.due = Math.max(pConfirmDue, snapToStudyDay(now, 1));
          }
        } else {
          r.due = snapToStudyDay(now, r.ivl);
          r.lastRev = now; delete r.partialTs; delete r.prePartialD; delete r.pendingS; delete r.partialConfirmRetry; delete r.stageIntroFromPly; delete r.stageIntroTs; delete r.peekTs; r.s = (r.s||0) + 1;
        }
      } else if(isStageIntroPending && isStageWarm){
        r.due = now + cfg.learnSteps[0] * MIN; r.learnTs = now; r.stageIntroTs = now; warmup = true;
      } else if(isStageIntroPending && opts.fromRetry){
        r.due = now + cfg.learnSteps[0] * MIN; r.learnTs = now; r.stageIntroTs = now; retryCleared = true;
      } else if(isStageIntroPending && isStageEarly){
        early = true;
      } else if(isReviewWarm){
        warmup = true;
        if(wasDue || isWarmDef){ r.due = Math.max(prevDue || 0, now + 5 * MIN); r.learnTs = now; }
      } else if(isSameStudyDay || (r.partialTs && !wasDue)){
        sameDayRepeat = true; early = true;
      } else if(hasRecentLearnPeek){
        r.S = prevS;
        r.D = prevD;
        r.ivl = Math.min(cfg.maxIvl, Math.max(1, r.ivl || fsrsIvl(prevS, cfg.fsrsRet, cfg.maxIvl)));
        const minConfirmDue = snapToStudyDay(now, 1);
        const okPrevDue = prevDue > 0 && prevDue <= 8.64e15;
        r.due = (!wasDue && okPrevDue && prevDue > minConfirmDue) ? prevDue : minConfirmDue;
        r.lastRev = now;
        if(isStageIntroPending) r.stageIntroTs = now;
        delete r.peekTs;
        if(!(r.stageIntroFromPly > 0)) delete r.learnTs;
        delete r.partialTs; delete r.prePartialD; delete r.pendingS; delete r.partialConfirmRetry;
        peekConfirm = true;
        if(!wasDue) early = true;
      } else if(awaitingPartialConfirm){
        const baseD = (typeof r.prePartialD === 'number' && Number.isFinite(r.prePartialD) && r.prePartialD >= 1 && r.prePartialD <= 10) ? Math.min(r.prePartialD, prevD) : prevD;
        const elapsedSincePartial = Math.max(0, (now - r.partialTs) / DAY);
        const delayedS = fsrsNextRecallS(prevD, prevS, fsrsR(elapsedSincePartial, prevS), 2, false);
        const basePending = Math.max((r.pendingS && r.pendingS > 0) ? r.pendingS : prevS, delayedS);
        r.D = fsrsNextD(baseD, 2);
        r.S = Math.max(1, Math.min(cfg.maxIvl * 2, Math.round(basePending * 0.92 * 100) / 100));
        let nextIvl = r.S <= 1.5 ? 1 : fsrsIvl(r.S, cfg.fsrsRet, cfg.maxIvl);
        if(nextIvl >= 3) nextIvl = cfg.loadBalance ? loadBalancedFuzzIvl(nextIvl, cfg.maxIvl, now, l.id) : fuzzIvl(nextIvl, cfg.maxIvl);
        r.ivl = nextIvl;
        r.due = snapToStudyDay(now, nextIvl);
        r.lastRev = now; delete r.partialTs; delete r.prePartialD; delete r.pendingS; delete r.partialConfirmRetry; delete r.stageIntroFromPly; delete r.stageIntroTs; delete r.peekTs;
        r.reps = Math.max((r.reps||2) + 1, 3); r.s = (r.s||0) + 1;
      } else {
        r.D = fsrsNextD(prevD, 2);
        r.S = Math.max(1, Math.min(cfg.maxIvl * 2, fsrsNextRecallS(prevD, prevS, R, 2, false)));
        let nextIvl = r.S <= 1.5 ? 1 : fsrsIvl(r.S, cfg.fsrsRet, cfg.maxIvl);
        if(nextIvl >= 3) nextIvl = cfg.loadBalance ? loadBalancedFuzzIvl(nextIvl, cfg.maxIvl, now, l.id) : fuzzIvl(nextIvl, cfg.maxIvl);
        const calcDue = snapToStudyDay(now, nextIvl);
        const okPrevDue = prevDue > 0 && prevDue <= 8.64e15;
        if(!wasDue && okPrevDue && prevDue > calcDue){
          r.due = prevDue;
          const dd = safeDayDiff(prevDue, now);
          r.ivl = Number.isFinite(dd) ? Math.max(nextIvl, Math.max(1, dd)) : nextIvl;
        } else {
          r.due = calcDue;
          r.ivl = nextIvl;
        }
        r.lastRev = now; delete r.partialTs; delete r.prePartialD; delete r.pendingS; delete r.partialConfirmRetry; delete r.peekTs;
        if(wasDue || isStageIntroPending){ delete r.stageIntroFromPly; delete r.stageIntroTs; }
        r.reps = Math.max((r.reps||2) + 1, 3); r.s = (r.s||0) + 1;
        if(!wasDue) early = true;
      }
    } else if(q === 'partial'){
      if(r.extPending){
        r.s = 0; r.due = now + cfg.learnSteps[0] * MIN;
      } else if(isStageIntroPending && (isStageWarm || opts.fromRetry || isStageEarly)){
        warmup = true; r.due = Math.max(prevDue || 0, now + 5 * MIN); r.learnTs = now; r.stageIntroTs = now;
      } else if(isReviewWarm){
        warmup = true;
        if(wasDue || isWarmDef){ r.due = Math.max(prevDue || 0, now + 5 * MIN); r.learnTs = now; }
      } else if(r.partialTs && !wasDue && isSameStudyDay && opts.stageIntroMissOnly){
        sameDayRepeat = true; early = true;
      } else if(awaitingPartialConfirm){
        if(zone === 'tail' && (opts.maxFail || 1) <= 1 && !r.partialConfirmRetry && !opts.abandoned){
          r.partialConfirmRetry = 1;
          r.partialTs = now;
          r.due = snapToStudyDay(now, 1);
          r.s = 0;
          partialConfirm = true;
        } else {
          const forgetBaseD = (typeof r.prePartialD === 'number' && Number.isFinite(r.prePartialD) && r.prePartialD >= 1 && r.prePartialD <= 10) ? Math.min(r.prePartialD, prevD) : prevD;
          const forgetR = fsrsR(Math.max(0, (now - r.partialTs) / DAY), prevS);
          if(!isStageIntroPending && r.stageIntroFromPly > 0 && Array.isArray(l.moves) && r.stageIntroFromPly < l.moves.length){
            r.depthPly = r.stageIntroFromPly;
          }
          delete r.extPending; delete r.extFromPly; delete r.partialTs; delete r.prePartialD; delete r.pendingS; delete r.partialConfirmRetry; delete r.partialRun; delete r.hardRun; delete r.stageIntroFromPly; delete r.stageIntroTs; delete r.peekTs;
          r.s = 0; r.prevIvl = Math.max(1, r.ivl || 1);
          const rawForgetS = fsrsNextForgetS(forgetBaseD, prevS, forgetR);
          r.postRelearnS = computePostRelearnS(prevS, rawForgetS, opts);
          r.D = opts.abandoned ? forgetBaseD : fsrsNextD(forgetBaseD, 1);
          r.dDay = dk; r.dDayBump = 0;
          r.S = r.postRelearnS;
          r.state = 'relearning'; r.step = 0;
          r.lapses = (r.lapses||0) + 1;
          r.ivl = cfg.relearnSteps[0] / 1440;
          r.due = now + cfg.relearnSteps[0] * MIN; r.lastRev = now;
          if(r.lapses >= cfg.leechAt){ r.leech = 1; leechHit = true; }
        }
      } else if(wasDue){
        r.prePartialD = prevD;
        if(!opts.abandoned) r.D = fsrsNextD(prevD, 2);
        r.pendingS = opts.abandoned
          ? prevS
          : Math.max(prevS, Math.min(cfg.maxIvl * 2, fsrsNextRecallS(prevD, prevS, R, 2, false)));
        r.partialTs = now;
        r.due = snapToStudyDay(now, 1);
        r.s = 0; partialConfirm = true;
      } else {
        early = true;
      }
    } else if(isStageIntroPending && (isStageWarm || opts.fromRetry || isStageEarly)){
      warmup = true; r.due = Math.max(prevDue || 0, now + 5 * MIN); r.learnTs = now; r.stageIntroTs = now;
    } else if(isReviewWarm){
      warmup = true;
      if(wasDue || isWarmDef){ r.due = Math.max(prevDue || 0, now + 5 * MIN); r.learnTs = now; }
    } else if(r.partialTs && !wasDue && isSameStudyDay && opts.stageIntroMissOnly){
      sameDayRepeat = true; early = true;
    } else {
      const forgetBaseD = (r.partialTs && typeof r.prePartialD === 'number' && Number.isFinite(r.prePartialD) && r.prePartialD >= 1 && r.prePartialD <= 10) ? Math.min(r.prePartialD, prevD) : prevD;
      const forgetR = r.partialTs ? fsrsR(Math.max(0, (now - r.partialTs) / DAY), prevS) : R;
      if(!isStageIntroPending && r.stageIntroFromPly > 0 && Array.isArray(l.moves) && r.stageIntroFromPly < l.moves.length){
        r.depthPly = r.stageIntroFromPly;
      }
      delete r.extPending; delete r.extFromPly; delete r.partialTs; delete r.prePartialD; delete r.pendingS; delete r.partialConfirmRetry; delete r.partialRun; delete r.hardRun; delete r.stageIntroFromPly; delete r.stageIntroTs; delete r.peekTs;
      r.s = 0; r.prevIvl = Math.max(1, r.ivl || 1);
      const rawForgetS = fsrsNextForgetS(forgetBaseD, prevS, forgetR);
      r.postRelearnS = computePostRelearnS(prevS, rawForgetS, opts);
      r.D = opts.abandoned ? forgetBaseD : fsrsNextD(forgetBaseD, 1);
      r.dDay = dk; r.dDayBump = 0;
      r.S = r.postRelearnS;
      r.state = 'relearning'; r.step = 0;
      r.lapses = (r.lapses||0) + 1;
      r.ivl = cfg.relearnSteps[0] / 1440;
      r.due = now + cfg.relearnSteps[0] * MIN; r.lastRev = now;
      if(r.lapses >= cfg.leechAt){ r.leech = 1; leechHit = true; }
    }
  }
  if(opts.isCollapse && !opts.abandoned && !warmup && !retryCleared && !early && !sameDayRepeat && !stageIntroRetry &&
     (r.state === 'learning' || r.state === 'relearning') && !r.depthPly && !r.extPending && !(before.stageIntroFromPly > 0) &&
     l && Array.isArray(l.moves) && l.k !== 'p' &&
     (typeof isActiveLine !== 'function' || isActiveLine(l)) &&
     (typeof tierOf !== 'function' || tierOf(l) === 'core')){
    const uPliesR = (typeof getUserTurnPlies === 'function') ? getUserTurnPlies(l) : [];
    if(uPliesR.length >= 9 && (before.state === 'new' || before.state === 'learning' || (r.lapses || 0) >= 3 || !!opts.repeatCollapseToday)){
      const bpR = (typeof l.bp === 'number' && l.bp > 0) ? l.bp : 0;
      let bpIdxR = bpR > 0 ? uPliesR.findIndex(p => p >= bpR) : 0;
      if(bpIdxR < 0) bpIdxR = 0;
      const baseCountR = Math.min(uPliesR.length, Math.max(bpIdxR + 2, 6));
      const cur0R = (baseCountR >= uPliesR.length || (uPliesR.length - baseCountR) <= 3) ? l.moves.length : (uPliesR[baseCountR - 1] + 1);
      if(cur0R > 0 && cur0R < l.moves.length){
        let lastStageLtFull = cur0R, walkR = cur0R, guardR = 0;
        while(walkR < l.moves.length && guardR++ < 12){
          const nxtR = computeNextStageDepthPly(l, walkR);
          if(nxtR <= walkR || nxtR >= l.moves.length) break;
          lastStageLtFull = nxtR;
          walkR = nxtR;
        }
        const slipPlyR = (typeof opts.earliestSlipPly === 'number' && opts.earliestSlipPly >= 0)
          ? opts.earliestSlipPly
          : ((typeof opts.firstSlipPly === 'number' && opts.firstSlipPly >= 0) ? opts.firstSlipPly : 0);
        r.depthPly = (slipPlyR < cur0R) ? cur0R : lastStageLtFull;
        stageRestaged = true;
      }
    }
  }
  r.modTs = now;
  r.ease = mirrorEaseFromD(r.D);
  save();
  return { ...r, before, grade: q, R, warmup, retryCleared, early, sameDayRepeat, partialConfirm, peekConfirm, leechHit, tailGrad, provGrad, hardGrad: provGrad, stageUnlocked, stageNextPly, stageIntroRetry, stageRestaged, isHesitation: !!opts.isHesitation, autoEasy: !!opts.autoEasy };
}
function gradeSRS(l, quality, opts){ return gradeAnki(l, quality, opts); }

function safeDayDiff(dueMs, nowMs){
  if(typeof dueMs !== 'number' || !Number.isFinite(dueMs) || dueMs <= 0 || dueMs > 8.64e15) return NaN;
  const d1 = studyDayStart(dueMs), d0 = studyDayStart(nowMs);
  if(!Number.isFinite(d1) || !Number.isFinite(d0)) return NaN;
  return Math.round((d1 - d0) / DAY);
}

function easyPreviewIvl(before, now, cfg){
  const b = before || {};
  const t = now || Date.now();
  const c = cfg || ankiCfg();
  if(b.state === 'review' && ((b.S||0) >= 1 || (b.ivl||0) >= 1)){
    const { prevS, prevD, prevDue, isSameStudyDay, wasDue, elapsedDays } = computeReviewElapsedDays(b, t);
    let easyS;
    if(b.partialTs && !isSameStudyDay && wasDue){
      const elapsedSincePartial = Math.max(0, (t - b.partialTs) / DAY);
      const delayedS = fsrsNextRecallS(prevD, prevS, fsrsR(elapsedSincePartial, prevS), 4, false);
      const baseTarget = (b.pendingS && b.pendingS > 0)
        ? b.pendingS
        : Math.max(prevS, Math.min(c.maxIvl * 2, fsrsNextRecallS(prevD, prevS, fsrsR(elapsedDays, prevS), 4, false)));
      easyS = Math.max(1, Math.min(c.maxIvl * 2, Math.max(baseTarget, Math.min(prevS * 1.85, delayedS))));
    } else {
      easyS = Math.min(c.maxIvl * 2, fsrsNextRecallS(prevD, prevS, fsrsR(elapsedDays, prevS), 4, isSameStudyDay));
    }
    const easyD = fsrsNextD(prevD, 4);
    const rawIvl = Math.max(c.easyIvl, fsrsIvl(easyS, c.fsrsRet, c.maxIvl));
    const calcDue = snapToStudyDay(t, rawIvl);
    const bDue = (typeof prevDue === 'number' && Number.isFinite(prevDue) && prevDue > 0 && prevDue <= 8.64e15) ? prevDue : 0;
    const dd = bDue > calcDue ? safeDayDiff(bDue, t) : NaN;
    const ivl = (bDue > calcDue && Number.isFinite(dd)) ? Math.max(rawIvl, Math.max(1, dd)) : rawIvl;
    return { S: easyS, D: easyD, ivl };
  }
  if(b.state === 'relearning'){
    const baseS = Math.max(1, b.postRelearnS || b.S || Math.max(1, (b.prevIvl || 1) * c.lapseMult));
    const baseD = fsrsClamp(b.D || 5.0, 1, 10);
    const easyS = Math.min(c.maxIvl * 2, Math.max(baseS, fsrsSameDayS(baseS, 4)));
    const easyD = fsrsNextD(baseD, 4);
    return { S: easyS, D: easyD, ivl: Math.max(c.easyIvl, fsrsIvl(easyS, c.fsrsRet, c.maxIvl)) };
  }
  const S0 = Math.max(4, c.easyIvl);
  const D0 = fsrsInitD(4);
  return { S: S0, D: D0, ivl: Math.max(c.easyIvl, fsrsIvl(S0, c.fsrsRet, c.maxIvl)) };
}

function isEasyOverrideBlocked(lf, now){
  if(!lf || !lf.before) return true;
  const b = lf.before;
  const t = now || Date.now();
  const r = lf.res || null;
  if(b.extPending || b.stageIntroFromPly > 0) return true;
  if(r && (r.warmup || r.retryCleared || r.stageIntroRetry || r.peekConfirm)) return true;
  if(b.state === 'review'){
    if(b.partialTs && (!b.due || b.due > t)) return true;
    const bIsWarm = !!(b.learnTs && t >= b.learnTs && (t - b.learnTs) < 5 * MIN);
    if(bIsWarm) return true;
    const pAnchor = getReviewPeekAnchor(b);
    if(pAnchor > (b.lastRev || 0) && t >= pAnchor && (t - pAnchor) < 18 * 60 * MIN) return true;
  }
  return false;
}

function overrideLastGrade(mode, opts){
  cancelAutoNext();
  if(S.inRewindPhase && typeof cancelRewindToFinish === 'function') cancelRewindToFinish();
  if(S.workout || (typeof isUngradedRun === 'function' && isUngradedRun())) return;
  const lf = S.lastFinish;
  if(!lf || lf.mode !== 'drill' || !lf.line || !lf.before) return;
  if(mode !== 'easy' && mode !== 'shaky') return;
  if(mode === 'shaky' && (lf.q === 'again' || (lf.res && lf.res.grade === 'again'))) return;
  const now = (opts && opts.now) || Date.now(), cfg = ankiCfg();
  if(mode === 'easy' && isEasyOverrideBlocked(lf, now)){
    lf.stageUnlocked = false;
    lf.stageNextPly = 0;
    return;
  }
  if(typeof clearRewindState === 'function') clearRewindState();
  if(S.lockIn && S.lockIn.timerId){
    clearTimeout(S.lockIn.timerId);
    S.lockIn.timerId = 0;
    if(typeof syncSubRunnerState === 'function') syncSubRunnerState();
  }
  const b = lf.before;
  const r = ST[lf.line.id] || (ST[lf.line.id] = {});
  Object.assign(r, {
    state: b.state, ivl: b.ivl, S: b.S, D: b.D, ease: b.ease, lastRev: b.lastRev,
    reps: b.reps, lapses: b.lapses, prevIvl: b.prevIvl, step: b.step, due: b.due, s: b.s, leech: b.leech
  });
  if(b.postRelearnS) r.postRelearnS = b.postRelearnS; else delete r.postRelearnS;
  if(b.hardRun) r.hardRun = b.hardRun; else delete r.hardRun;
  if(b.partialRun) r.partialRun = b.partialRun; else delete r.partialRun;
  if(b.dDay) r.dDay = b.dDay; else delete r.dDay;
  if(b.dDayBump) r.dDayBump = b.dDayBump; else delete r.dDayBump;
  if(b.warmupPending) r.warmupPending = 1; else delete r.warmupPending;
  if(b.learnTs) r.learnTs = b.learnTs; else delete r.learnTs;
  if(b.peekTs) r.peekTs = b.peekTs; else delete r.peekTs;
  if(b.stageIntroTs) r.stageIntroTs = b.stageIntroTs; else delete r.stageIntroTs;
  if(b.partialTs) r.partialTs = b.partialTs; else delete r.partialTs;
  if(b.prePartialD) r.prePartialD = b.prePartialD; else delete r.prePartialD;
  if(b.pendingS) r.pendingS = b.pendingS; else delete r.pendingS;
  if(b.extPending) r.extPending = 1; else delete r.extPending;
  if(b.extFromPly) r.extFromPly = b.extFromPly; else delete r.extFromPly;
  if(b.modTs) r.modTs = b.modTs; else delete r.modTs;
  if(b.partialConfirmRetry) r.partialConfirmRetry = 1; else delete r.partialConfirmRetry;
  if(b.depthPly) r.depthPly = b.depthPly; else delete r.depthPly;
  if(b.stageIntroFromPly) r.stageIntroFromPly = b.stageIntroFromPly; else delete r.stageIntroFromPly;
  if(b.seen) r.seen = 1; else delete r.seen;
  if(mode === 'easy'){
    const ep = easyPreviewIvl(b, now, cfg);
    r.state = 'review'; r.step = 0;
    r.reps = (b.state === 'review' || b.state === 'relearning') ? Math.max(2, (b.reps||0) + 1) : Math.max(2, b.reps||0);
    r.S = ep.S; r.D = ep.D; r.ivl = ep.ivl;
    r.ease = mirrorEaseFromD(r.D);
    const calcDue = snapToStudyDay(now, r.ivl);
    const bDue = (typeof b.due === 'number' && Number.isFinite(b.due) && b.due > 0 && b.due <= 8.64e15) ? b.due : 0;
    if(b.state === 'review' && bDue > calcDue){
      r.due = bDue;
      const dd = safeDayDiff(bDue, now);
      r.ivl = Number.isFinite(dd) ? Math.max(ep.ivl, Math.max(1, dd)) : ep.ivl;
    } else {
      r.due = calcDue;
    }
    r.lastRev = now; r.modTs = now;
    r.s = Math.max(1, (b.s||0) + 1);
    const bAnchor = Math.max(b.lastRev || 0, b.partialTs || 0);
    const bSameDay = !!(bAnchor && bAnchor <= 8.64e15 && (bAnchor > now || localDayKey(new Date(bAnchor)) === localDayKey(new Date(now))));
    const bWasDue = !b.due || b.due <= now;
    const canAdvanceReview = b.state === 'review' && bWasDue && !bSameDay && !b.extPending && !b.partialTs && !b.stageIntroFromPly;
    if(canAdvanceReview && r.s >= 3 && (r.lapses || 0) > 0){
      r.lapses--;
      if(r.lapses < cfg.leechAt) r.leech = 0;
    }
    delete r.postRelearnS; delete r.hardRun; delete r.partialRun; delete r.dDay; delete r.dDayBump; delete r.warmupPending; delete r.partialTs; delete r.prePartialD; delete r.pendingS; delete r.partialConfirmRetry; delete r.extPending; delete r.extFromPly; delete r.stageIntroFromPly; delete r.stageIntroTs; delete r.peekTs;
    let ovrStageUnlocked = false, ovrStageNextPly = 0;
    if(canAdvanceReview && r.depthPly > 0 && Array.isArray(lf.line.moves) && r.depthPly < lf.line.moves.length && (r.S >= 2.5 || r.s >= 2)){
      const prevDepth = r.depthPly;
      const nextPly = computeNextStageDepthPly(lf.line, prevDepth);
      r.stageIntroFromPly = prevDepth;
      if(nextPly >= lf.line.moves.length) delete r.depthPly;
      else r.depthPly = nextPly;
      ovrStageUnlocked = true;
      ovrStageNextPly = nextPly;
    }
    r.seen = 1; r.m13 = 1; r.m15 = 1; r.m16 = 1; r.m17 = 1; r.m18 = 1; r.m23 = 1; r.m38 = 2;
    S.retryQ = S.retryQ.filter(id => id !== lf.line.id);
    if(S.retryQueuedAt && typeof S.retryQueuedAt === 'object') delete S.retryQueuedAt[lf.line.id];
    delete S.retryPly[lf.line.id];
    delete S.retryLeft[lf.line.id];
    S.spotOnly.delete(lf.line.id);
    S.planCollapsed = true;
    lf.overridden = 'easy';
    lf.stageUnlocked = ovrStageUnlocked;
    lf.stageNextPly = ovrStageNextPly;
    lf.stageRestaged = false;
    lf.res = { ...r, before: b, grade: 'easy', warmup:false, retryCleared:false, early:false, sameDayRepeat:false, partialConfirm:false, peekConfirm:false, stageUnlocked:ovrStageUnlocked, stageNextPly:ovrStageNextPly, stageIntroRetry:false, stageRestaged:false, isHesitation:false, autoEasy:false };
    if(typeof lf.revlogIdx === 'number' && REVLOG[lf.revlogIdx]){
      Object.assign(REVLOG[lf.revlogIdx], { q:'easy', ovr:'easy', S:r.S, D:r.D, ivl:r.ivl });
      delete REVLOG[lf.revlogIdx].flag;
      saveRevlog();
    }
    showToast('Adjusted: ' + lf.line.n + ' → ' + fmtInterval(r.ivl));
  } else if(mode === 'shaky'){
    let waitMin = cfg.learnSteps[0];
    if(b.state === 'review' && b.extPending){
      r.state = 'review'; r.extPending = 1; r.S = b.S; r.ivl = b.ivl;
      waitMin = cfg.learnSteps[0];
      r.due = now + waitMin * MIN;
    } else if(b.state === 'relearning'){
      r.state = 'relearning';
      r.prevIvl = Math.max(1, b.prevIvl || 1);
      r.postRelearnS = Math.max(1, b.postRelearnS || b.S || 1);
      r.S = r.postRelearnS;
      waitMin = cfg.relearnSteps[0];
      r.ivl = waitMin / 1440; r.due = now + waitMin * MIN;
    } else if(b.state === 'review' || (b.ivl||0) >= 1){
      r.state = 'relearning';
      r.prevIvl = Math.max(1, b.ivl || 1);
      r.postRelearnS = Math.max(1, Math.round((b.S || b.ivl || 1) * 0.5 * 100) / 100);
      r.S = r.postRelearnS;
      const bSafeD = fsrsClamp(b.D || 5.0, 1, 10);
      const baseD = fsrsClamp((b.partialTs && b.prePartialD > 0) ? Math.min(b.prePartialD, bSafeD) : bSafeD, 1, 10);
      r.D = fsrsNextD(baseD, 2);
      waitMin = cfg.relearnSteps[0];
      r.ivl = waitMin / 1440; r.due = now + waitMin * MIN;
    } else {
      r.state = 'learning';
      r.reps = Math.max(1, r.reps || 0);
      if(b.state === 'new'){
        r.D = fsrsInitD(2);
      } else {
        const curLearnD = b.D || 5.0;
        const capLearnD = curLearnD > 6.2 ? curLearnD : 6.2;
        r.D = Math.min(capLearnD, Math.max(curLearnD, fsrsNextD(curLearnD, 2)));
      }
      waitMin = cfg.learnSteps[0];
      r.ivl = waitMin / 1440; r.due = now + waitMin * MIN;
    }
    r.step = 0; r.s = 0; r.partialRun = 0; delete r.hardRun; delete r.warmupPending;
    if(!(b.state === 'review' && b.extPending)){
      const bSiAnchor = Math.max(b.stageIntroTs || 0, (b.learnTs && !(b.peekTs > 0 && b.peekTs === b.learnTs)) ? b.learnTs : 0);
      const bSiPending = !!(b.stageIntroFromPly > 0 && (((b.stageIntroTs || 0) > 0 && (b.stageIntroTs || 0) >= (b.lastRev || 0)) || bSiAnchor > (b.lastRev || 0)));
      if(!bSiPending && b.stageIntroFromPly > 0 && Array.isArray(lf.line.moves) && b.stageIntroFromPly < lf.line.moves.length){
        r.depthPly = b.stageIntroFromPly;
      }
      delete r.partialTs; delete r.prePartialD; delete r.pendingS; delete r.partialConfirmRetry;
      delete r.extFromPly; delete r.stageIntroFromPly; delete r.stageIntroTs; delete r.peekTs;
      r.dDay = localDayKey(new Date(now)); r.dDayBump = 0;
    }
    r.modTs = now;
    r.seen = 1; r.m13 = 1; r.m15 = 1; r.m16 = 1; r.m17 = 1; r.m18 = 1; r.m23 = 1; r.m38 = 2;
    r.ease = mirrorEaseFromD(r.D);
    S.retryQ = S.retryQ.filter(id => id !== lf.line.id);
    if(S.retryQueuedAt && typeof S.retryQueuedAt === 'object') delete S.retryQueuedAt[lf.line.id];
    delete S.retryPly[lf.line.id];
    delete S.retryLeft[lf.line.id];
    S.spotOnly.delete(lf.line.id);
    S.planCollapsed = false;
    lf.overridden = 'shaky';
    lf.stageUnlocked = false;
    lf.stageNextPly = 0;
    lf.stageRestaged = false;
    lf.res = { ...r, before: b, grade: 'shaky', warmup:false, retryCleared:false, early:false, sameDayRepeat:false, partialConfirm:false, peekConfirm:false, stageUnlocked:false, stageNextPly:0, stageIntroRetry:false, stageRestaged:false, isHesitation:false, autoEasy:false };
    if(typeof lf.revlogIdx === 'number' && REVLOG[lf.revlogIdx]){
      Object.assign(REVLOG[lf.revlogIdx], { q:'shaky', ovr:'shaky', S:r.S||0, D:r.D||5, ivl:r.ivl });
      delete REVLOG[lf.revlogIdx].flag;
      saveRevlog();
    }
    showToast('Adjusted: ' + lf.line.n + ' → ' + waitMin + 'm check');
  }
  if(S.lockIn && S.lockIn.active && Array.isArray(S.lockIn.results) && S.lockIn.results[S.lockIn.idx]){
    const li = S.lockIn;
    const curRes = li.results[li.idx];
    const nextOk = (mode === 'easy');
    if(curRes.ok !== nextOk){
      curRes.ok = nextOk;
      const qLen = Array.isArray(li.queue) ? li.queue.length : li.results.length;
      li.completed = Math.max(0, Math.min(qLen, li.results.filter(x => x && x.ok).length));
    }
    if(typeof renderDailyBar === 'function') renderDailyBar();
  }
  refreshDailySnap(now);
  if(typeof refreshLiveScanResolution === 'function' && typeof GAME_SCAN !== 'undefined' && GAME_SCAN) refreshLiveScanResolution(GAME_SCAN);
  save(); buildTabs(); buildSel(); render();
}
function fmtStateLabel(state, ivl){
  const st = state || (ivl >= 1 ? 'review' : 'new');
  if(st === 'review') return 'Review · ' + fmtInterval(ivl || 1);
  if(st === 'relearning') return 'Relearn · ' + fmtInterval(Math.max(ivl || (10/1440), 1/1440));
  if(st === 'learning') return 'Learning · ' + fmtInterval(Math.max(ivl || (10/1440), 1/1440));
  return 'New';
}
function fmtInterval(days){
  if(days<=0) return 'now';
  const mins=Math.round(days*1440);
  if(mins<60) return mins+'m';
  const hrs=Math.round(days*24);
  if(hrs<24) return hrs+'h';
  return Math.round(days)+'d';
}
function fmtDueOffset(due,now=Date.now(),state=''){
  if(!due || due<=now) return 'now';
  const remMs = due - now;
  if(state==='review' && remMs > 2*60*MIN){
    const dDays = Math.round((studyDayStart(due) - studyDayStart(now)) / DAY);
    if(dDays === 1) return 'tomorrow';
    if(dDays >= 2) return dDays + 'd';
  }
  return fmtInterval(remMs / DAY);
}
function fmtDue(l,now=Date.now()){
  const r=recOf(l);
  if(isNew(l)) return '🔴 New';
  if(r.due<=now) return '🔴 Due';
  return (r.ivl>=3?'🟢 ':'🟡 ')+fmtDueOffset(r.due, now, r.state);
}


function posStability(e){
  if(!e || typeof e !== 'object' || Array.isArray(e)) return 0;
  if(typeof e.S === 'number' && Number.isFinite(e.S) && e.S > 0) return e.S;
  const ok = (typeof e.ok === 'number' && Number.isFinite(e.ok)) ? e.ok : 0;
  return ok >= 5 ? 25 : ok >= 4 ? 12 : ok >= 3 ? 6 : ok >= 2 ? 2.5 : ok >= 1 ? 1 : 0;
}
function posR(e, now){
  if(!e || typeof e !== 'object' || Array.isArray(e) || typeof e.last !== 'number' || !Number.isFinite(e.last) || e.last <= 0) return 0;
  const s = posStability(e);
  if(s <= 0) return 0;
  const t = (typeof now === 'number' && Number.isFinite(now)) ? now : Date.now();
  const dt = Math.max(0, (t - e.last) / DAY);
  return fsrsR(dt, s);
}
const LEGACY_SC_DIVERGED_KEYS = [
  'r1bq1rk1/ppp2ppp/1bnp1n2/8/4P3/1NN1B3/PPP1QPPP/R3KB1R w KQ',
  'r1bqkb1r/ppp2ppp/3p1n2/8/3QP3/2N5/PPP2PPP/R1B1KB1R w KQkq',
  'r3kbnr/pp3ppp/2pP2q1/5b2/3QN3/8/PPP2PPP/R1B1KB1R w KQkq',
  'r2q1k1r/p1p1bppp/2Q2n2/4p3/8/2N5/PPP2PPP/R1B1K2R w KQ',
  'r2q1rk1/p1p2ppp/1nQb4/1N2p3/8/4B3/PPP2PPP/2KR3R w -',
  '1r1qr1k1/p1p2ppp/2p2n2/8/4p1b1/P1BB4/1PP2PPP/R1Q1R1K1 w -'
];
const LEGACY_DR_DIVERGED_KEYS = [
  '2rq1rk1/pp1bppbp/2np1np1/8/3NP3/1BN1BP2/PPPQ2PP/2KR3R b -',
  'r2q1rk1/pp1bppbp/2np1np1/8/2BNP2P/2N1BP2/PPPQ2P1/R3K2R b KQ',
  'r1bq1rk1/p3pp1p/2p2npQ/3p4/4P3/2N2P2/PPP3PP/2KR1B1R b -',
  'r1bq1rk1/pp2ppbp/2n2np1/3p4/3NP3/2N1BP2/PPPQ2PP/1K1R1B1R b -',
  'r1bq1rk1/p4pbp/2p2np1/3Pp3/8/2N1BP2/PPP3PP/2KRQB1R b -',
  'r2q1rk1/pp2ppbp/2npbnp1/8/4PP2/1NN1B3/PPP1B1PP/R2Q1RK1 b -',
  'r1bq1rk1/p3bp1p/2p2np1/3p4/5P1P/2N1B3/PPPQB1P1/2KR3R b -',
  'rnbqkb1r/pp2pp1p/3p1np1/8/3NP3/2N3P1/PPP2P1P/R1BQKB1R b KQkq',
  'r1bq1rk1/pp2ppbp/2np1np1/8/4P3/2N3P1/PPP1NPBP/R1BQ1RK1 b -',
  'rnbqk2r/pp2ppbp/3p1np1/6B1/3NP3/2N5/PPPQ1PPP/R3KB1R b KQkq',
  'rnbqkbnr/pp2pppp/3p4/8/3QP3/5N2/PPP2PPP/RNB1KB1R b KQkq'
];
function isAutoPos(pk, now, expMove){
  if(typeof pk !== 'string' || !pk) return false;
  const e = (typeof POS_M !== 'undefined' && POS_M && typeof POS_M === 'object' && !Array.isArray(POS_M) && Object.prototype.hasOwnProperty.call(POS_M, pk)) ? POS_M[pk] : null;
  if(!e || typeof e !== 'object' || Array.isArray(e) || typeof e.ok !== 'number' || !Number.isFinite(e.ok) || e.ok < 3) return false;
  if(typeof e.last !== 'number' || !Number.isFinite(e.last) || e.last <= 0) return false;
  if(e.S !== undefined && (typeof e.S !== 'number' || !Number.isFinite(e.S) || e.S < 0)) return false;
  if(expMove && e.mv && e.mv !== moveKeyOf(expMove)) return false;
  const t = (typeof now === 'number' && Number.isFinite(now)) ? now : Date.now();
  if(e.bad !== undefined && (typeof e.bad !== 'number' || !Number.isFinite(e.bad) || e.bad < 0 || (e.bad > 0 && e.bad >= e.last))) return false;
  const pe = (typeof POS_ERR !== 'undefined' && POS_ERR && typeof POS_ERR === 'object' && !Array.isArray(POS_ERR) && Object.prototype.hasOwnProperty.call(POS_ERR, pk)) ? POS_ERR[pk] : null;
  if(pe){
    const st = posErrStatus(pe, t);
    if(st && st.tier !== 'fixed' && st.weight >= 1.5) return false;
  }
  const thresh = (e.ok >= 5) ? 0.88 : 0.93;
  return posR(e, t) >= thresh;
}
function seedPosM(){
  let ch = false;
  const now = Date.now();
  const preTodayTs = Math.max(1, studyDayStart(now) - DAY);
  const stKeysSeed = Object.keys(ST || {});
  const hasSc = stKeysSeed.some(id => id.startsWith('sc_'));
  const hasDr = stKeysSeed.some(id => id.startsWith('dr_'));
  const divergedSkip = new Set([
    ...(hasSc ? LEGACY_SC_DIVERGED_KEYS : []),
    ...(hasDr ? LEGACY_DR_DIVERGED_KEYS : [])
  ]);
  if(!POS_M._m38CoreReconciled){
    Object.keys(POS_ERR).forEach(pk=>{
      if(pk === '_migrated' || !isSafeMapKey(pk) || divergedSkip.has(pk)) return;
      const e = POS_ERR[pk];
      if(isPlainObj(e) && (e.streak||0) >= 3 && !hasOwn(POS_M, pk)){
        const s0 = e.streak >= 5 ? 25 : e.streak >= 4 ? 12 : 6;
        POS_M[pk] = { ok:e.streak, last:e.lastOk || preTodayTs, bad:0, S:s0 };
        ch = true;
      }
    });
  }
  Object.keys(POS_M).forEach(pk=>{
    if(pk === '_m33ScReconciled' || pk === '_m33DrReconciled' || pk === '_m38CoreReconciled' || !isSafeMapKey(pk)) return;
    const e = POS_M[pk];
    if(!isPlainObj(e)) return;
    if(!(e.S > 0) && (e.ok||0) > 0){ e.S = posStability(e); ch = true; }
    if(!e.last && (e.ok||0) >= 3){ e.last = preTodayTs; ch = true; }
  });
  if(hasSc){
    LEGACY_SC_DIVERGED_KEYS.forEach(pk=>{
      const e = POS_M[pk];
      if(e && typeof e === 'object' && !e.mv && (e.ok || 0) > 0){
        delete POS_M[pk];
        ch = true;
      }
    });
  }
  if(!POS_M._m33ScReconciled){
    POS_M._m33ScReconciled = 1;
    ch = true;
  }
  if(hasDr){
    LEGACY_DR_DIVERGED_KEYS.forEach(pk=>{
      const e = POS_M[pk];
      if(e && typeof e === 'object' && !e.mv && (e.ok || 0) > 0){
        delete POS_M[pk];
        ch = true;
      }
    });
  }
  if(!POS_M._m33DrReconciled){
    POS_M._m33DrReconciled = 1;
    ch = true;
  }
  if(typeof CORE_PK_MV !== 'undefined' && CORE_PK_MV && CORE_PK_MV.size > 0){
    Object.keys(POS_M).forEach(pk=>{
      if(pk.startsWith('_') || !isSafeMapKey(pk)) return;
      const e = POS_M[pk];
      if(!e || typeof e !== 'object' || !e.mv) return;
      const wMv = CORE_PK_MV.get('w|' + pk);
      const bMv = CORE_PK_MV.get('b|' + pk);
      if((wMv || bMv) && e.mv !== wMv && e.mv !== bMv){
        delete POS_M[pk];
        ch = true;
      }
    });
    if(!POS_M._m38CoreReconciled){
      POS_M._m38CoreReconciled = 1;
      ch = true;
    }
  }
  if(ch) savePosM();
}
function mergePosMEntryPair(p, q){
  const pLast = p.last || 0, pBad = p.bad || 0, pOk = p.ok || 0, pS = p.S || 0;
  const qLast = q.last || 0, qBad = q.bad || 0, qOk = q.ok || 0, qS = q.S || 0;
  const pFailed = !!(pBad && pBad >= pLast);
  const qFailed = !!(qBad && qBad >= qLast);
  const maxBad = Math.max(pBad, qBad);
  let ok = 0, S = 0, last = Math.max(pLast, qLast), mv = '';
  if(pLast !== qLast){
    const older = pLast < qLast ? p : q;
    const newer = pLast < qLast ? q : p;
    const oLast = older.last || 0, oBad = older.bad || 0, oOk = older.ok || 0, oS = older.S || 0;
    const nLast = newer.last || 0, nBad = newer.bad || 0, nOk = newer.ok || 0, nS = newer.S || 0;
    const oFailed = !!(oBad && oBad >= oLast);
    const nFailed = !!(nBad && nBad >= nLast);
    if(oBad > nLast || (oBad === nLast && oBad > 0 && oFailed && !nFailed)){
      ok = 0; S = 0; mv = '';
      last = Math.max(oLast, nLast, oBad);
    } else if(nFailed){
      ok = 0;
      S = (nBad > nLast || nOk > 0) ? 0 : nS;
      mv = '';
      last = Math.max(nLast, nBad);
    } else {
      const moveChanged = !!(newer.mv && older.mv && newer.mv !== older.mv);
      const nSeff = nS > 0 ? nS : posStability(newer);
      const oSeff = oS > 0 ? oS : posStability(older);
      ok = nOk;
      S = (!moveChanged && nOk >= oOk && !oFailed) ? Math.max(nSeff, oSeff) : nSeff;
      last = nLast;
      mv = newer.mv || '';
    }
  } else {
    if((pFailed && !qFailed) || (!pFailed && qFailed)){
      ok = 0; S = 0; mv = '';
    } else if(pFailed && qFailed){
      ok = 0;
      const identicalPure = (pOk === 0 && qOk === 0 && pBad === qBad && pS === qS && !p.mv && !q.mv);
      const bothPureFail = (pOk === 0 && qOk === 0 && pBad === pLast && qBad === qLast);
      S = (identicalPure || bothPureFail) ? Math.max(pS, qS) : Math.min(0.5, Math.max(pS, qS));
      mv = '';
    } else {
      const pSeff = pS > 0 ? pS : posStability(p);
      const qSeff = qS > 0 ? qS : posStability(q);
      ok = Math.max(pOk, qOk);
      S = Math.max(pSeff, qSeff);
      if(pOk !== qOk) mv = (pOk > qOk ? p.mv : q.mv) || p.mv || q.mv || '';
      else if(pSeff !== qSeff) mv = (pSeff > qSeff ? p.mv : q.mv) || p.mv || q.mv || '';
      else if(p.mv && q.mv) mv = p.mv < q.mv ? p.mv : q.mv;
      else mv = p.mv || q.mv || '';
    }
  }
  const out = { ok, last, bad: maxBad, S };
  if(mv) out.mv = mv;
  return out;
}
function mergePosMInto(base, inc){
  const out = sanitizePosMMap(base);
  if(!isPlainObj(inc)) return out;
  Object.keys(inc).forEach(pk=>{
    if(!isSafeMapKey(pk)) return;
    if(pk === '_m33ScReconciled'){ if(inc[pk]) out._m33ScReconciled = 1; return; }
    if(pk === '_m33DrReconciled'){ if(inc[pk]) out._m33DrReconciled = 1; return; }
    if(pk === '_m38CoreReconciled'){ if(inc[pk]) out._m38CoreReconciled = 1; return; }
    const a = sanitizePosMEntry(inc[pk]);
    if(!a) return;
    const aFailedLatest = !!(a.bad && a.bad >= (a.last || 0));
    const c = hasOwn(out, pk) && isPlainObj(out[pk]) ? out[pk] : null;
    if(!c){
      if(aFailedLatest) delete a.mv;
      out[pk] = a;
      return;
    }
    out[pk] = mergePosMEntryPair(c, a);
  });
  return out;
}
function mergePosM(inc){
  POS_M = mergePosMInto(POS_M, inc);
  savePosM();
}
function migratePosKeysForLegalEp(){
  let chM = false, chE = false;
  ALL.forEach(l => {
    if(!l.keys) return;
    l.keys.forEach(fullK => {
      const parts = fullK.split(' ');
      if(parts.length === 4){
        const legacy3 = parts.slice(0, 3).join(' ');
        if(POS_M[legacy3] && !POS_M[fullK]){ POS_M[fullK] = POS_M[legacy3]; delete POS_M[legacy3]; chM = true; }
        if(POS_ERR[legacy3] && !POS_ERR[fullK]){ POS_ERR[fullK] = POS_ERR[legacy3]; delete POS_ERR[legacy3]; chE = true; }
      }
    });
  });
  if(chM) savePosM();
  if(chE) savePosErr();
}

function queueDueReviews(now){ return ALL.filter(l=>isQueueLine(l)&&!isNew(l)&&isDue(l,now)); }
function effectiveNewCap(nowOpt){
  const now=(typeof nowOpt === 'number' && Number.isFinite(nowOpt)) ? nowOpt : Date.now(), base=getDailyNewCap();
  const dueArr=queueDueReviews(now), dueIds=new Set(dueArr.map(l=>l.id));
  const dayStart = studyDayStart(now);
  let workedRev=0;
  const hasSnap = !!(DAILY_STAT && DAILY_STAT.day===localDayKey(new Date(now)) && DAILY_STAT.snap && DAILY_STAT.snap.v===6);
  const sn = hasSnap ? DAILY_STAT.snap : null;
  const newSet = new Set(sn && sn.newIds ? sn.newIds : []);
  const seen = new Set();
  if(sn){
    const byId=new Map(ALL.map(l=>[l.id,l]));
    (sn.ids||[]).forEach(id=>{
      if(seen.has(id) || newSet.has(id) || dueIds.has(id)) return;
      seen.add(id);
      const l=byId.get(id);
      if(l && isQueueLine(l) && !isNew(l)) workedRev++;
    });
  }
  ALL.forEach(l=>{
    if(!l || seen.has(l.id) || newSet.has(l.id) || dueIds.has(l.id) || !isQueueLine(l) || isNew(l)) return;
    const r=recOf(l);
    if(r.lastRev >= dayStart && r.lastRev <= now){
      seen.add(l.id);
      workedRev++;
    }
  });
  const dueRev=dueArr.length + workedRev;
  const learnCutoff = now - 7 * DAY;
  const globalLearning = ALL.filter(l => {
    if(!isQueueLine(l) || isNew(l)) return false;
    const r = recOf(l);
    if(!isNewLearning(r)) return false;
    const recTs = Math.max(r.lastRev || 0, r.due || 0, r.learnTs || 0);
    return recTs >= learnCutoff;
  }).length;
  const auto = (dueRev > 30 || globalLearning >= 6) ? 0 : (dueRev > 15 ? Math.ceil(base/2) : base);
  return auto + getTodayNewBonus(now);
}
function budgetSec(){ return (S.budgetMin||25)*60; }
function todaySec(){ return (STUDY_TIME.days && STUDY_TIME.days[localDayKey()]) || 0; }
function isBudgetHit(){ return todaySec() >= budgetSec(); }
function overBudget(){ return isBudgetHit() && DAILY_STAT.bypassDay !== localDayKey(); }
function isLiveSkipBlocked(pk){
  if(!pk || !GAME_SCAN) return false;
  if(GAME_SCAN.lapsePks && GAME_SCAN.lapsePks.has(pk)) return true;
  if(S && S.gmFilter && S.gmFilter.pauseSkipOnHes && GAME_SCAN.hesPks && GAME_SCAN.hesPks.has(pk)) return true;
  return false;
}
function reviewPriority(l, now){
  const t = now || Date.now(), r = recOf(l);
  if(r.state === 'relearning' && r.due <= t){
    const prog = ((r.step || 0) > 0 || (r.partialRun || 0) > 0) ? 8 : 0;
    const dBoost = Math.min(5, Math.max(0, (r.D || 5) - 5)) * 0.5;
    const ageBoost = Math.min(5, Math.max(0, (t - r.due) / DAY));
    return 115 + prog + dBoost + ageBoost;
  }
  if(isNewLearning(r) && r.due <= t){
    const prog = ((r.step || 0) > 0 || (r.partialRun || 0) > 0) ? 10 : 0;
    const dBoost = Math.max(0, 10 - (r.D || 5)) * 0.5;
    const lBoost = Math.max(0, 4 - (r.lapses || 0)) * 0.3;
    const ageBoost = Math.min(5, Math.max(0, (t - r.due) / DAY));
    return 100 + prog + dBoost + lBoost + ageBoost;
  }
  if(r.partialTs && r.due <= t){
    return 95 + Math.min(4, Math.max(0, (t - r.due) / DAY));
  }
  const curS = Math.max(0.5, r.S || r.ivl || 1);
  const anchorTs = r.lastRev || 0;
  const refIvl = (r.ivl && r.ivl >= 1) ? r.ivl : curS;
  const elapsed = anchorTs
    ? Math.max(0, (t - anchorTs) / DAY)
    : (r.due ? Math.max(0, (t - (r.due - refIvl * DAY)) / DAY) : refIvl);
  const R = fsrsR(elapsed, curS);
  let lapseBoost = 0;
  let gapBoost = 0;
  if(GAME_SCAN){
    const keyLim = l.keys ? (Array.isArray(l.moves) ? Math.min(l.keys.length, l.moves.length) : Math.max(0, l.keys.length - 1)) : 0;
    const lapseHit = GAME_SCAN.lapseByLineId && GAME_SCAN.lapseByLineId.get(l.id);
    let hasLapsePk = false;
    if(!lapseHit && l.keys && GAME_SCAN.lapsePks && GAME_SCAN.lapsePks.size){
      if(l.side === 'w' || l.side === 'b'){
        const wtL = l.side === 'w' ? 0 : 1;
        for(let k = wtL; k < keyLim; k += 2){
          if(GAME_SCAN.lapsePks.has(l.keys[k])){ hasLapsePk = true; break; }
        }
      } else {
        for(let k = 0; k < keyLim; k++){
          if(GAME_SCAN.lapsePks.has(l.keys[k])){ hasLapsePk = true; break; }
        }
      }
    }
    if(lapseHit || hasLapsePk){
      const cnt = (lapseHit && lapseHit.count) ? lapseHit.count : 1;
      lapseBoost = Math.min(4.0, 2.5 + cnt * 0.5);
    }
    let bestHubBoost = 0;
    if(l.keys && GAME_SCAN.hubGapPks && GAME_SCAN.hubGapPks.size){
      const hasRealGaps = !!(GAME_SCAN.gaps && GAME_SCAN.gaps.size);
      const activeGapPain = hasRealGaps ? new Map() : null;
      if(activeGapPain){
        for(const gp of GAME_SCAN.gaps.values()){
          if(!gp || GAP_SKIP.has(gp.key)) continue;
          const gpk = gp.hubPk || (typeof gp.key === 'string' ? gp.key.replace(/^[wb]\|/, '') : '');
          if(!gpk) continue;
          const pVal = (typeof gp.pain === 'number' && Number.isFinite(gp.pain)) ? Math.max(0, gp.pain) : Math.max(0, +GAME_SCAN.hubGapPks.get(gpk) || 0);
          const prev = activeGapPain.get(gpk);
          if(prev === undefined || pVal > prev) activeGapPain.set(gpk, pVal);
        }
      }
      const evalPly = k => {
        const pk = l.keys[k];
        if(!GAME_SCAN.hubGapPks.has(pk)) return;
        if(activeGapPain && !activeGapPain.has(pk)) return;
        if(!activeGapPain && l.side && typeof GAP_SKIP !== 'undefined' && GAP_SKIP && GAP_SKIP.has(l.side + '|' + pk)) return;
        const pain = activeGapPain ? activeGapPain.get(pk) : Math.max(0, +GAME_SCAN.hubGapPks.get(pk) || 0);
        const raw = Math.min(1.8, 0.9 + Math.min(0.9, pain * 0.3));
        const fan = hasRealGaps ? Math.max(1, hubFanout(l, k)) : 1;
        const scale = fan <= 3 ? 1 : Math.sqrt(3 / fan);
        const scaled = Math.max(0.4, Math.round(raw * scale * 1000) / 1000);
        if(scaled > bestHubBoost) bestHubBoost = scaled;
      };
      if(l.side === 'w' || l.side === 'b'){
        for(let k = (l.side === 'w' ? 1 : 0); k < keyLim; k += 2) evalPly(k);
      }
      if(bestHubBoost === 0 && !hasRealGaps){
        for(let k = 0; k < keyLim; k++) evalPly(k);
      }
    }
    if(bestHubBoost > 0){
      gapBoost = bestHubBoost;
    } else if(GAME_SCAN.gaps && GAME_SCAN.gaps.size){
      for(const gp of GAME_SCAN.gaps.values()){
        if(!gp || gp.gid !== l.gid || GAP_SKIP.has(gp.key)) continue;
        gapBoost = 0.4;
        break;
      }
    }
  }
  const gameBoost = lapseBoost + gapBoost;
  let errBoost = 0;
  if(l.keys && l.moves){
    const wt = l.side === 'w' ? 0 : 1;
    for(let k = wt; k < l.moves.length; k += 2){
      const st = posErrStatus(POS_ERR[l.keys[k]], t);
      if(st && st.tier !== 'fixed') errBoost += (st.tier === 'fresh' ? 0.6 : 0.25);
    }
    errBoost = Math.min(1.2, errBoost);
  }
  return (1 - R) * 10 + Math.min(4, r.lapses || 0) * 0.6 + ((r.D || 5) - 5) * 0.25 + gameBoost + errBoost;
}
function effLineSec(){
  const rawAvg = (typeof DAILY_STAT !== 'undefined' && DAILY_STAT && typeof DAILY_STAT.avgSec === 'number' && Number.isFinite(DAILY_STAT.avgSec) && DAILY_STAT.avgSec > 0) ? DAILY_STAT.avgSec : 50;
  const base = Math.max(30, Math.min(120, rawAvg));
  return Math.max(55, Math.round(base * 1.45));
}

function snapLineCostSec(l, eff){
  const r = recOf(l);
  return isLearning(r) ? Math.round(eff * 2.5) : eff;
}
function isWarmDeferredReview(r, now){
  if(!r || isLearning(r) || r.extPending || r.due <= now) return false;
  if(r.learnTs && r.due >= r.learnTs && (r.due - r.learnTs) <= 6 * MIN) return true;
  const stAnchor = Math.max(r.stageIntroTs || 0, (r.learnTs && !(r.peekTs > 0 && r.peekTs === r.learnTs)) ? r.learnTs : 0);
  if(!stAnchor || r.due < stAnchor) return false;
  const stepMaxMs = Math.max(6 * MIN, ((ankiCfg().learnSteps && ankiCfg().learnSteps[0]) || 10) * MIN + MIN);
  return !!(r.stageIntroFromPly > 0 && stAnchor > (r.lastRev || 0) && (r.due - stAnchor) <= stepMaxMs);
}
function effectiveReviewCap(nowOpt, dueLearnCntOpt, dueRelearnCntOpt){
  if(typeof S !== 'undefined' && S && typeof S.maxRevDay === 'number' && Number.isFinite(S.maxRevDay) && S.maxRevDay > 0) return Math.max(1, Math.round(S.maxRevDay));
  const now = (typeof nowOpt === 'number' && Number.isFinite(nowOpt)) ? nowOpt : Date.now();
  const eff = effLineSec();
  let learnCnt = (typeof dueLearnCntOpt === 'number' && Number.isFinite(dueLearnCntOpt)) ? dueLearnCntOpt : 0;
  let relCnt = (typeof dueRelearnCntOpt === 'number' && Number.isFinite(dueRelearnCntOpt)) ? dueRelearnCntOpt : 0;
  if(dueLearnCntOpt === undefined && dueRelearnCntOpt === undefined && typeof ALL !== 'undefined' && Array.isArray(ALL)){
    const allDue = queueDueReviews(now);
    learnCnt = allDue.filter(l => isNewLearning(recOf(l))).length;
    relCnt = allDue.filter(l => recOf(l).state === 'relearning').length;
  }
  const learnReserveSec = (Math.min(6, Math.max(0, learnCnt)) + Math.max(0, relCnt)) * Math.round(eff * 2.5);
  let rev7Cnt = 0, again7Cnt = 0;
  const rlCut = now - 7 * DAY;
  if(typeof REVLOG !== 'undefined' && Array.isArray(REVLOG)){
    for(let i = 0; i < REVLOG.length; i++){
      const e = REVLOG[i];
      if(!e || typeof e !== 'object' || e.flag || e.abandoned || e.st !== 'review') continue;
      if(typeof e.ts === 'number' && Number.isFinite(e.ts) && e.ts >= rlCut && e.ts <= now){
        rev7Cnt++;
        if(e.q === 'again') again7Cnt++;
      }
    }
  }
  const recent7dLapseRate = rev7Cnt >= 5 ? (again7Cnt / rev7Cnt) : 0.25;
  const revCostSec = eff * (1 + 1.1 * recent7dLapseRate);
  let cap = fsrsClamp(Math.floor(Math.max(0, budgetSec() - learnReserveSec) / revCostSec), 12, 35);
  const daysMap = (typeof STUDY_TIME !== 'undefined' && STUDY_TIME && STUDY_TIME.days && typeof STUDY_TIME.days === 'object') ? STUDY_TIME.days : null;
  if(daysMap && Object.keys(daysMap).length >= 2 && typeof prevStudyDayKey === 'function'){
    const yk1 = prevStudyDayKey(now);
    const yk2 = prevStudyDayKey(studyDayStart(now) - 1000);
    const s1 = (yk1 && Number.isFinite(Number(daysMap[yk1]))) ? Math.max(0, Number(daysMap[yk1])) : 0;
    const s2 = (yk2 && Number.isFinite(Number(daysMap[yk2]))) ? Math.max(0, Number(daysMap[yk2])) : 0;
    const avgPrev2 = (s1 + s2) / 2;
    if(avgPrev2 < Math.min(300, budgetSec() * 0.30)){
      cap = Math.min(cap, 20);
    }
  }
  return cap;
}
function pickBacklogReviews(dueRevList, cap, now){
  if(!Array.isArray(dueRevList) || dueRevList.length <= cap) return Array.isArray(dueRevList) ? dueRevList.slice() : [];
  if(cap <= 0) return [];
  const t = (typeof now === 'number' && Number.isFinite(now)) ? now : Date.now();
  const rescue = [], drain = [];
  for(let i = 0; i < dueRevList.length; i++){
    const l = dueRevList[i];
    const r = recOf(l);
    const curS = Math.max(0.5, r.S || r.ivl || 1);
    const anchorTs = r.lastRev || 0;
    const refIvl = (r.ivl && r.ivl >= 1) ? r.ivl : curS;
    const elapsed = anchorTs
      ? Math.max(0, (t - anchorTs) / DAY)
      : (r.due ? Math.max(0, (t - (r.due - refIvl * DAY)) / DAY) : refIvl);
    const R = fsrsR(elapsed, curS);
    if(!(r.partialTs || r.extPending) && R < 0.65) drain.push({ l, r, curS, R });
    else rescue.push({ l, r, curS, R });
  }
  rescue.sort((a, b) => {
    const pa = reviewPriority(a.l, t) + (a.curS >= 2.5 ? 1.5 : 0);
    const pb = reviewPriority(b.l, t) + (b.curS >= 2.5 ? 1.5 : 0);
    return pb - pa;
  });
  drain.sort((a, b) => {
    const fanA = (a.l.keys && a.l.keys.length > 4) ? Math.min(8, hubFanout(a.l, Math.min(4, a.l.keys.length - 1))) : 0;
    const fanB = (b.l.keys && b.l.keys.length > 4) ? Math.min(8, hubFanout(b.l, Math.min(4, b.l.keys.length - 1))) : 0;
    const otbA = (typeof GAME_SCAN !== 'undefined' && GAME_SCAN && GAME_SCAN.lapseByLineId && GAME_SCAN.lapseByLineId.has(a.l.id)) ? 10 : 0;
    const otbB = (typeof GAME_SCAN !== 'undefined' && GAME_SCAN && GAME_SCAN.lapseByLineId && GAME_SCAN.lapseByLineId.has(b.l.id)) ? 10 : 0;
    const sa = otbA + fanA * 0.5 + Math.min(10, a.curS) * 0.2 - ((a.r.D || 5) - 5) * 0.3;
    const sb = otbB + fanB * 0.5 + Math.min(10, b.curS) * 0.2 - ((b.r.D || 5) - 5) * 0.3;
    return sb - sa;
  });
  const drainTarget = Math.min(drain.length, cap, cap >= 4 ? Math.max(3, Math.floor(cap * 0.20)) : Math.floor(cap * 0.20));
  const rescueTarget = Math.min(rescue.length, Math.max(0, cap - drainTarget));
  const picked = [];
  const pickedIds = new Set();
  for(let i = 0; i < rescueTarget; i++){ picked.push(rescue[i].l); pickedIds.add(rescue[i].l.id); }
  for(let i = 0; i < drainTarget; i++){ if(!pickedIds.has(drain[i].l.id)){ picked.push(drain[i].l); pickedIds.add(drain[i].l.id); } }
  for(let i = rescueTarget; i < rescue.length && picked.length < cap; i++){ if(!pickedIds.has(rescue[i].l.id)){ picked.push(rescue[i].l); pickedIds.add(rescue[i].l.id); } }
  for(let i = drainTarget; i < drain.length && picked.length < cap; i++){ if(!pickedIds.has(drain[i].l.id)){ picked.push(drain[i].l); pickedIds.add(drain[i].l.id); } }
  return picked;
}
function ensureDailySnap(nowOpt){
  const now=(typeof nowOpt === 'number' && Number.isFinite(nowOpt)) ? nowOpt : Date.now();
  const dk=localDayKey(new Date(now));
  if(DAILY_STAT.day===dk && DAILY_STAT.snap && DAILY_STAT.snap.v===6) return DAILY_STAT.snap;
  if(!ALL.length) return null;
  const newAllow=Math.min(effectiveNewCap(now), getNewToday(now) + ALL.filter(l=>isQueueLine(l)&&isNew(l)).length);
  const allDue=queueDueReviews(now);
  const dueRelearn=allDue.filter(l=>recOf(l).state==='relearning').sort((a,b)=>reviewPriority(b,now)-reviewPriority(a,now));
  const dueRev=allDue.filter(l=>!isLearning(recOf(l))).sort((a,b)=>reviewPriority(b,now)-reviewPriority(a,now));
  const dueLearn=allDue.filter(l=>isNewLearning(recOf(l)));
  const hardMax=(S.maxRevDay > 0) ? S.maxRevDay : effectiveReviewCap(now, dueLearn.length, dueRelearn.length);
  const pickedRev=pickBacklogReviews(dueRev, hardMax, now);
  const ws=learningWorkingSet(allDue, now, 6);
  const pickedLearn=dueLearn.filter(l=>ws.wsIds.has(l.id));
  const picked=dueRelearn.concat(pickedRev, pickedLearn);
  const revIds=[...new Set(pickedRev.map(l=>l.id))];
  const rolledRev=Math.max(0, dueRev.length - pickedRev.length);
  const rolledLearn=Math.max(0, dueLearn.length - pickedLearn.length);
  DAILY_STAT.day=dk;
  DAILY_STAT.snap={v:6, ids:[...new Set(picked.map(l=>l.id))], revIds, newIds:[], newAllow, rolled:rolledRev+rolledLearn, rolledRev, rolledLearn};
  if(typeof SHOW_FIRST_LAUNCH === 'undefined' || !SHOW_FIRST_LAUNCH) saveDailyStat();
  return DAILY_STAT.snap;
}
function refreshDailySnap(nowOpt){
  const now=(typeof nowOpt === 'number' && Number.isFinite(nowOpt)) ? nowOpt : Date.now();
  const dk=localDayKey(new Date(now)), rollover=nextStudyDayStart(now);
  if(!DAILY_STAT.snap || DAILY_STAT.day!==dk || DAILY_STAT.snap.v!==6 || !ALL.length){
    DAILY_STAT.snap=null; saveDailyStat(); return;
  }
  const byId=new Map(ALL.map(l=>[l.id,l]));
  const oldNewIds=[...new Set(DAILY_STAT.snap.newIds||[])].filter(id=>{
    const l=byId.get(id);
    return l && isQueueLine(l);
  });
  const oldNewSet=new Set(oldNewIds);
  const oldIds=[...new Set((DAILY_STAT.snap.ids||[]).filter(id=>!oldNewSet.has(id)))];
  const oldIdSet=new Set(oldIds);
  const oldRevSet=new Set(DAILY_STAT.snap.revIds||[]);
  const doneIds=oldIds.filter(id=>{
    const l=byId.get(id); if(!l || !isQueueLine(l)) return false;
    const r=recOf(l);
    return !isNew(l) && !isLearning(r) && !r.extPending && r.due >= rollover && !isWarmDeferredReview(r, now);
  });
  const pendingIds=[...new Set(oldIds.concat(ALL.filter(l=>isQueueLine(l) && recOf(l).extPending).map(l=>l.id)))].filter(id=>{
    if(oldNewSet.has(id)) return false;
    const l=byId.get(id); if(!l || !isQueueLine(l) || doneIds.includes(id)) return false;
    const r=recOf(l);
    return !isNew(l) && r.due > now && (r.due < rollover || ((!!r.extPending || isWarmDeferredReview(r, now)) && oldIdSet.has(id)));
  });
  const doneRevCount=doneIds.filter(id=>oldRevSet.has(id)).length;
  const pendingRevIds=pendingIds.filter(id=>oldRevSet.has(id) || !!recOf(byId.get(id)).extPending);
  const newAllow=Math.min(effectiveNewCap(now), getNewToday(now) + ALL.filter(l=>isQueueLine(l)&&isNew(l)).length);
  const allDue=queueDueReviews(now).filter(l=>!oldNewSet.has(l.id));
  const dueRelearn=allDue.filter(l=>recOf(l).state==='relearning').sort((a,b)=>reviewPriority(b,now)-reviewPriority(a,now));
  const dueRev=allDue.filter(l=>!isLearning(recOf(l))).sort((a,b)=>reviewPriority(b,now)-reviewPriority(a,now));
  const dueLearn=allDue.filter(l=>isNewLearning(recOf(l)));
  const pendingLearnCount=pendingIds.filter(id=>isNewLearning(recOf(byId.get(id)))).length;
  const pendingRelearnCount=pendingIds.filter(id=>recOf(byId.get(id)).state==='relearning').length;
  const hardMax=(S.maxRevDay > 0) ? S.maxRevDay : effectiveReviewCap(now, dueLearn.length + pendingLearnCount, dueRelearn.length + pendingRelearnCount);
  const dueRelearnRevIds=dueRelearn.filter(l=>oldRevSet.has(l.id)).map(l=>l.id);
  const remRevCap=Math.max(0, hardMax - doneRevCount - pendingRevIds.length - dueRelearnRevIds.length);
  const availDueRev=dueRev.filter(l=>!pendingRevIds.includes(l.id));
  const pickedRev=pickBacklogReviews(availDueRev, remRevCap, now);
  const learnCap=Math.max(0, 6 - pendingLearnCount);
  const ws=learnCap > 0 ? learningWorkingSet(allDue, now, learnCap) : { wsIds: new Set(), totalDueLearn: dueLearn.length, wsDueLearn: [] };
  const pickedLearn=dueLearn.filter(l=>ws.wsIds.has(l.id));
  const ids=[...new Set([...doneIds, ...pendingIds, ...dueRelearn.map(l=>l.id), ...pickedRev.map(l=>l.id), ...pickedLearn.map(l=>l.id)])];
  const revIds=[...new Set([...doneIds.filter(id=>oldRevSet.has(id)), ...pendingRevIds, ...dueRelearnRevIds, ...pickedRev.map(l=>l.id)])];
  const newIds=oldNewIds;
  const rolledRev=Math.max(0, availDueRev.length - pickedRev.length);
  const rolledLearn=Math.max(0, dueLearn.length - pickedLearn.length);
  DAILY_STAT.snap={v:6, ids, revIds, newIds, newAllow, rolled:rolledRev+rolledLearn, rolledRev, rolledLearn};
  saveDailyStat();
}
function dailyProgress(nowOpt){
  const now=(typeof nowOpt === 'number' && Number.isFinite(nowOpt)) ? nowOpt : Date.now();
  const sn=ensureDailySnap(now); if(!sn) return {done:0,target:0,left:0,rolled:0,estSec:0};
  const eff=effLineSec(), rollover=nextStudyDayStart(now), byId=new Map(ALL.map(l=>[l.id,l]));
  const idSet=new Set();
  let done=0, tgt=0, estSec=0;
  (sn.ids||[]).forEach(id=>{
    const l=byId.get(id); if(!l || !isQueueLine(l) || idSet.has(id)) return;
    idSet.add(id);
    tgt++;
    const r=recOf(l);
    if(!isNew(l) && !isLearning(r) && !r.extPending && r.due >= rollover && !isWarmDeferredReview(r, now)) done++;
    else estSec += snapLineCostSec(l, eff);
  });
  const trackedNew=(sn.newIds||[]).filter(id=>{ const l=byId.get(id); return l && isQueueLine(l) && !idSet.has(id); });
  let newDone=0;
  trackedNew.forEach(id=>{
    const l=byId.get(id), r=recOf(l);
    if(!isNew(l) && !isLearning(r) && !r.extPending && r.due >= rollover && !isWarmDeferredReview(r, now)) newDone++;
    else estSec += snapLineCostSec(l, eff);
  });
  const newTarget=Math.max(sn.newAllow||0, trackedNew.length);
  const untrackedStarted=Math.max(0, Math.min(getNewToday(now), sn.newAllow||0) - trackedNew.length);
  const totalNewDone=Math.min(newTarget, newDone + untrackedStarted);
  estSec += Math.max(0, newTarget - trackedNew.length - untrackedStarted) * eff * 2;
  const totalDone=done + totalNewDone;
  const totalTgt=tgt + newTarget;
  return {done:totalDone, target:totalTgt, left:Math.max(0, totalTgt - totalDone), rolled:sn.rolled||0, rolledRev:sn.rolledRev||0, rolledLearn:sn.rolledLearn||0, estSec};
}
function noteLineTime(sec){
  const s=Math.max(15, Math.min(180, sec||0));
  const cur=Math.max(30, Math.min(120, DAILY_STAT.avgSec || 50));
  DAILY_STAT.avgSec=Math.max(30, Math.min(120, Math.round((cur*0.8 + s*0.2)*10)/10));
}
function checkDailyGoal(){
  const now=Date.now(), dk=localDayKey(new Date(now)), p=dailyProgress(now);
  let newlyHit=false;
  if(((p.target>0 && p.left===0) || isBudgetHit()) && DAILY_STAT.lastGoalDay!==dk){
    const yk=(typeof prevStudyDayKey==='function') ? prevStudyDayKey(now) : localDayKey(new Date(now-DAY));
    DAILY_STAT.streak=(DAILY_STAT.lastGoalDay===yk)?((DAILY_STAT.streak||0)+1):1;
    DAILY_STAT.lastGoalDay=dk;
    newlyHit=true;
  }
  saveDailyStat();
  if(typeof syncNativeStreakWidget === 'function') syncNativeStreakWidget(now);
  return newlyHit;
}

function fmtPlySan(line, ply){
  if(!line || !line.sans || ply < 0 || ply >= line.sans.length) return '';
  return (Math.floor(ply/2)+1) + (ply%2 ? '...' : '.') + line.sans[ply];
}
function hubFanout(line, ply){
  if(!line || !line.keys || ply < 0 || ply >= line.keys.length) return 0;
  const idx = ACTIVE_POS_INDEX && ACTIVE_POS_INDEX[line.side];
  if(!idx) return 0;
  const arr = idx.get(line.keys[ply]);
  if(!arr) return 0;
  const ids = new Set();
  arr.forEach(e=>(e.lines||[]).forEach(x=>{ if(x.l && isActiveLine(x.l) && tierOf(x.l)==='core') ids.add(x.l.id); }));
  return ids.size;
}
function classifyErrorZone(line, ply, userPlies){
  const tier = tierOf(line);
  const lastUserPly = userPlies.length ? userPlies[userPlies.length - 1] : ply;
  const uIdx = userPlies.indexOf(ply);
  const totalUser = userPlies.length;
  if((line.k === 'p' || tier === 'trap') && ply >= lastUserPly - 2){
    return { zone:'trap_punchline', label:'Trap punchline', weight:2.5, forceAgain:true };
  }
  const fan = hubFanout(line, ply);
  if(ply < 6 || (ply < 10 && fan >= 4)){
    return { zone:'trunk', label:(fan >= 4 ? 'Shared hub ('+fan+' lines)' : 'Opening trunk'), weight:1.50, forceAgain:true };
  }
  const isLateTail = totalUser >= 9 && uIdx >= 0 && (uIdx / totalUser) >= 0.72 && line.k !== 'p' && tier !== 'trap';
  if(line.bp > 0 && line.bp < 18 && !isLateTail && ply >= line.bp && ply <= line.bp + 2){
    return { zone:'branch', label:'Branch point', weight:1.40, forceAgain:true };
  }
  if(isLateTail){
    return { zone:'tail', label:'Late tail', weight:0.65, forceAgain:false };
  }
  return { zone:'mid', label:'Mid-line', weight:1.00, forceAgain:false };
}
function evaluateDrillGrade(line, missedSet, hintedSet, slowestMove, recBefore, cfg, opts){
  const c = cfg || ankiCfg();
  const o = opts || {};
  const rb = recBefore || recOf(line);
  const nowEval = (typeof o.now === 'number' && Number.isFinite(o.now)) ? o.now : Date.now();
  const fullLen = (line && Array.isArray(line.moves)) ? line.moves.length : 0;
  const effEnd = (typeof o.endPly === 'number' && Number.isFinite(o.endPly) && o.endPly > 0)
    ? o.endPly
    : ((typeof effectiveEndPly === 'function') ? effectiveEndPly(line, rb) : fullLen);
  const userPlies = getUserTurnPlies(line).filter(p => !effEnd || p < effEnd);
  const totalUser = userPlies.length || 1;
  const tier = tierOf(line);
  let lineMult = 1.00, lineTag = 'core';
  if(line.k === 'p' || tier === 'trap'){ lineMult = 1.30; lineTag = 'trap'; }
  else if(line.k === 'g'){ lineMult = 1.25; lineTag = 'gambit'; }
  else if(tier === 'extra' || tier === 'alt'){ lineMult = 0.85; lineTag = 'sideline'; }

  const mSet = missedSet || new Set();
  const hSet = hintedSet || new Set();
  const touched = new Set([...mSet, ...hSet]);
  if(touched.size === 0){
    const canNudge = c.hesitationNudge && rb.state === 'review' && ((rb.S||0) >= 3 || (rb.ivl||0) >= 3);
    const hesLimit = slowestMove ? (slowestMove.ply <= 6 ? 10 : (slowestMove.ply <= 13 ? 13 : 16)) : 12;
    if(canNudge && slowestMove && !slowestMove.afk && slowestMove.sec >= hesLimit){
      return {
        q:'good', isHesitation:true, autoEasy:false, zone:'hesitation',
        reason:'Slow recall at '+fmtPlySan(line, slowestMove.ply)+' ('+slowestMove.sec.toFixed(1)+'s)',
        score:0, ratio:0, primaryPly:slowestMove.ply, lineTag
      };
    }
    const testedMoves = (typeof o.testedUserMoves === 'number' && Number.isFinite(o.testedUserMoves)) ? o.testedUserMoves : 0;
    const isWarmPeek = !!(rb.learnTs && nowEval >= rb.learnTs && (nowEval - rb.learnTs) < 5 * MIN);
    const pAnchor = getReviewPeekAnchor(rb);
    const hasRecentPeek = !!(pAnchor > (rb.lastRev || 0) && nowEval >= pAnchor && (nowEval - pAnchor) < 18 * 60 * MIN);
    const isDueRev = rb.state === 'review' && !rb.partialTs && !rb.extPending && !rb.stageIntroFromPly && !isWarmPeek && !hasRecentPeek && (!rb.due || rb.due <= nowEval);
    const cleanEligible = !o.usedHint && !o.misclickUsed && !o.fromRetry && (rb.s || 0) >= 2;
    const lenEligible = testedMoves >= 5 || (totalUser < 5 && (o.autoTo || 0) === 0 && testedMoves > 0);
    const timingEligible = o.validTiming === true &&
      typeof o.minPlayedSec === 'number' && o.minPlayedSec >= 0.35 &&
      typeof o.elapsedSec === 'number' && o.elapsedSec >= testedMoves * 0.45 &&
      typeof o.slowestPlayedSec === 'number' && o.slowestPlayedSec <= 4.5 &&
      typeof o.avgPlayedSec === 'number' && o.avgPlayedSec <= 2.2;
    if(isDueRev && cleanEligible && lenEligible && timingEligible){
      return {
        q:'easy', isHesitation:false, autoEasy:true, zone:'clean',
        reason:'Fluent recall - Auto-Easy',
        score:0, ratio:0, primaryPly:-1, lineTag
      };
    }
    return { q:'good', isHesitation:false, autoEasy:false, zone:'clean', reason:'', score:0, ratio:0, primaryPly:-1, lineTag };
  }

  let score = 0, forceAgain = false, maxFail = 0;
  const items = [];
  touched.forEach(ply=>{
    const isHintOnly = !mSet.has(ply);
    const z = classifyErrorZone(line, ply, userPlies);
    let w = z.weight;
    let repeat = false;
    const pk = line.keys && line.keys[ply];
    const pe = pk && POS_ERR[pk];
    if(pe && pe.moves){
      const st = posErrStatus(pe, nowEval);
      if(st && st.tier !== 'fixed' && st.cnt >= (isHintOnly ? 2 : 3)){
        w += 0.35; repeat = true;
      }
    }
    const failCnt = (o.plyFailCnt && o.plyFailCnt[ply]) || (mSet.has(ply) ? 1 : 0);
    const hintLvl = (o.plyHintLevel && o.plyHintLevel[ply]) || (isHintOnly ? 1 : 0);
    if(failCnt > maxFail) maxFail = failCnt;
    let blanked = false;
    if(failCnt >= 3){
      forceAgain = true; blanked = true;
      w += 0.60;
    } else if(failCnt === 2){
      w += 0.20;
      if(hintLvl >= 2){ forceAgain = true; blanked = true; }
    } else if(hintLvl >= 2){
      forceAgain = true; blanked = true;
    }
    if(isHintOnly) w *= 0.85;
    w *= lineMult;
    score += w;
    if(z.forceAgain) forceAgain = true;
    items.push({ ply, zone:z.zone, label:z.label, baseWeight:z.weight, w, repeat, isHintOnly, forceAgain:z.forceAgain, failCnt, hintLvl, blanked });
  });
  items.sort((a,b)=>(b.forceAgain-a.forceAgain) || (b.blanked-a.blanked) || (b.w-a.w) || (a.ply-b.ply));
  const primary = items[0];
  const ratio = (o.attemptedCount > 0) ? (score / o.attemptedCount) : (score / Math.max(4, totalUser));
  const isLongRev = rb.state === 'review' && totalUser >= 10 && lineTag !== 'trap';
  const testedUserMoves = (typeof o.testedUserMoves === 'number' && Number.isFinite(o.testedUserMoves)) ? o.testedUserMoves : 0;
  const twoTryBase = (primary.baseWeight + (primary.repeat ? 0.35 : 0) + 0.20) * (primary.isHintOnly ? 0.85 : 1) * lineMult;
  const twoTryRatio = (o.attemptedCount > 0) ? (twoTryBase / o.attemptedCount) : (twoTryBase / Math.max(4, totalUser));
  const twoTryPasses = !primary.forceAgain && twoTryBase <= 1.85 && twoTryRatio <= 0.22;
  const isSingleLongBlank = isLongRev && touched.size === 1 && primary.blanked && primary.ply >= 6 && primary.zone !== 'trunk' && primary.zone !== 'branch' && primary.zone !== 'trap_punchline' && twoTryPasses;
  const isSingleLongOrderSlip = isLongRev && touched.size === 1 && (primary.zone === 'trunk' || primary.zone === 'branch') && primary.failCnt === 1 && primary.hintLvl === 0;
  const isLongTwoSlipPartial = isLongRev && touched.size === 2 && !forceAgain && testedUserMoves >= 9 && maxFail === 1 && items.every(it => it.hintLvl <= 1) && ((testedUserMoves - 2) / testedUserMoves) >= 0.77;
  const q = (isSingleLongBlank || isSingleLongOrderSlip || isLongTwoSlipPartial || (!forceAgain && touched.size === 1 && score <= 1.85 && ratio <= 0.22)) ? 'partial' : 'again';
  const mv = fmtPlySan(line, primary.ply);
  const extra = items.length > 1 ? (' (+'+(items.length-1)+' more)') : '';
  const triesNote = primary.failCnt >= 2 ? (' ('+primary.failCnt+' tries)') : '';
  let reason = '';
  if(primary.zone === 'trap_punchline'){
    reason = 'Trap punchline missed at ' + mv + triesNote;
  } else if(primary.blanked && primary.failCnt >= 3){
    reason = 'Blanked at ' + mv + ' (' + primary.failCnt + ' tries)' + (isSingleLongBlank ? ' (1d confirm)' : '') + extra;
  } else if(primary.blanked && primary.hintLvl >= 2){
    const mNote = primary.failCnt >= 1 ? (' (' + primary.failCnt + (primary.failCnt === 1 ? ' miss' : ' tries') + ')') : '';
    reason = 'Move revealed at ' + mv + mNote + (isSingleLongBlank ? ' (1d confirm)' : '') + extra;
  } else if(lineTag === 'gambit'){
    reason = primary.label + (q==='partial'?' slip':' miss') + ' at ' + mv + ' (gambit)' + triesNote + extra;
  } else if(primary.repeat){
    reason = 'Repeat ' + primary.label.toLowerCase() + (q==='partial'?' slip':' miss') + ' at ' + mv + triesNote + extra;
  } else {
    const noun = primary.isHintOnly ? 'hint' : (q==='partial' ? 'slip' : 'miss');
    reason = primary.label + ' ' + noun + ' at ' + mv + triesNote + extra;
  }
  return {
    q, isHesitation:false, autoEasy:false, zone:primary.zone, reason,
    score:Math.round(score*100)/100, ratio:Math.round(ratio*1000)/1000,
    primaryPly:primary.ply, lineTag, maxFail
  };
}

function ensureTodayTracker(now){
  const t = now || Date.now();
  const dk = localDayKey(new Date(t));
  if(S.todayDay !== dk){
    S.todayDay = dk;
    if(S.todayBeforeS && typeof S.todayBeforeS.clear === 'function') S.todayBeforeS.clear();
    else S.todayBeforeS = new Map();
    if(S.todayNewAutoPks && typeof S.todayNewAutoPks.clear === 'function') S.todayNewAutoPks.clear();
    else S.todayNewAutoPks = new Set();
  }
  return dk;
}

function pickBreakthroughCue(lf){
  if(!lf || lf.mode !== 'drill' || !lf.res || !lf.before) return null;
  const r = lf.res, b = lf.before;
  const effQ = lf.overridden ? (lf.overridden === 'easy' ? 'good' : 'again') : lf.q;
  const isCleanEff = effQ === 'good' || effQ === 'easy';
  const isShaky = lf.overridden === 'shaky';

  // Priority 1: Live lapse proven (unresolved GAME_SCAN lapse > hesitation now resolved)
  if(!isShaky && effQ !== 'again' && Array.isArray(lf.runPreLive) && lf.runPreLive.length && typeof GAME_SCAN !== 'undefined' && GAME_SCAN){
    for(const item of lf.runPreLive){
      if(item && item.kind === 'lapse'){
        const e = GAME_SCAN.lapses && GAME_SCAN.lapses.get(item.key);
        if(e && e.resolved) return { tier: 1, kind: 'live', text: item.san ? ('Live lapse proven · ' + item.san) : 'Live lapse proven' };
      }
    }
    for(const item of lf.runPreLive){
      if(item && item.kind === 'hes'){
        const h = GAME_SCAN.hesitations && GAME_SCAN.hesitations.get(item.key);
        if(h && h.resolved) return { tier: 1, kind: 'live', text: item.san ? ('Live pause proven · ' + item.san) : 'Live pause proven' };
      }
    }
  }

  // Priority 2: Leech cleared 3 clean (POS_ERR 3/3 fixed on this run OR line-level leech cleared)
  if(!isShaky){
    const fixedHi = (lf.highlights || []).find(h => h && h.type === 'fixed');
    if(fixedHi){
      const mv = fixedHi.mv || '';
      return { tier: 2, kind: 'leech', text: mv ? ('Weak spot cleared 3/3 · ' + mv) : 'Weak spot cleared 3/3' };
    }
    if(b.leech === 1 && !r.leech && isCleanEff){
      return { tier: 2, kind: 'leech', text: 'Leech cleared · 3 clean' };
    }
  }

  // Priority 3: Entered Firm 7d+ / Deep 30d+ / 60d+
  const isStagedCue = isStagedRecord(lf.line, r);
  if(!isStagedCue && isCleanEff && r.state === 'review' && !r.warmup && !r.retryCleared && !r.sameDayRepeat && !r.partialConfirm && !r.peekConfirm){
    const prevS = (b.state === 'review')
      ? (b.S || b.ivl || 0)
      : (b.state === 'relearning' ? Math.max(b.S || 0, b.postRelearnS || 0, b.prevIvl || 0) : 0);
    const curS = r.S || r.ivl || 0;
    if(curS >= 60 && prevS < 60) return { tier: 3, kind: 'deep', text: 'Entered Deep 60d+' };
    if(curS >= 30 && prevS < 30) return { tier: 3, kind: 'deep', text: 'Entered Deep 30d+' };
    if(curS >= 7 && prevS < 7) return { tier: 3, kind: 'firm', text: 'Entered Firm 7d+' };
  }

  // Priority 4: Whole line automatic
  if(!isShaky && effQ !== 'again' && lf.newlyAllAuto){
    return { tier: 4, kind: 'auto', text: 'Whole line automatic' };
  }

  // Priority 5: Fastest clean pass over >=2 prior clean REVLOG runs
  if(isCleanEff && !lf.usedHint && lf.q !== 'again' && lf.q !== 'partial' &&
     !r.warmup && !r.retryCleared && !r.sameDayRepeat && !r.peekConfirm &&
     lf.cleanCnt === lf.totalUser && (lf.priorCleanCnt || 0) >= 2 &&
     (lf.priorCleanBestSec || 0) > 0 && (lf.elapsedSec || 0) > 0 &&
     lf.elapsedSec < lf.priorCleanBestSec){
    return { tier: 5, kind: 'speed', text: 'Fastest clean pass · ' + lf.elapsedSec + 's (prev ' + lf.priorCleanBestSec + 's)' };
  }

  return null;
}

function computeDailyReceipt(nowOpt, dpOpt){
  const now = nowOpt || Date.now();
  const dayStart = studyDayStart(now);
  const dayEnd = nextStudyDayStart(now);
  const dk = localDayKey(new Date(now));
  const p = dpOpt || (typeof dailyProgress === 'function' ? dailyProgress(now) : { done: 0, target: 0, left: 0 });
  const allRl = Array.isArray(REVLOG) ? REVLOG : [];
  const todayRl = allRl.filter(e => e && e.ts >= dayStart && e.ts < dayEnd && !e.abandoned);
  const linesDone = Math.max(0, p.done || 0);
  const drilled = new Set(todayRl.map(e => e.id)).size;

  const firstTodayById = new Map();
  const promoIds = new Set();
  for(const e of todayRl){
    if(!e.id) continue;
    if(!firstTodayById.has(e.id)) firstTodayById.set(e.id, e);
    if((!e.flag || e.ovr === 'easy') && e.ovr !== 'shaky' && e.q !== 'again' && e.q !== 'shaky'){
      promoIds.add(e.id);
    }
  }

  const lineById = new Map();
  if(typeof ALL !== 'undefined' && Array.isArray(ALL)){
    for(let i = 0; i < ALL.length; i++){
      const al = ALL[i];
      if(al && al.id) lineById.set(al.id, al);
    }
  }
  let firmPromos = 0, deepPromos = 0;
  promoIds.forEach(id => {
    const r = ST && ST[id];
    if(!r || isLearning(r) || r.state !== 'review') return;
    const ln = lineById.get(id);
    if(isStagedRecord(ln, r)) return;
    const curS = r.S || r.ivl || 0;
    let prevS = null;
    if(S.todayDay === dk && S.todayBeforeS && S.todayBeforeS.has(id)){
      prevS = S.todayBeforeS.get(id);
    } else {
      let bestTs = -Infinity;
      let bestPe = null;
      for(let i = 0; i < allRl.length; i++){
        const pe = allRl[i];
        if(!pe || pe.id !== id) continue;
        if(typeof pe.ts !== 'number' || !Number.isFinite(pe.ts) || pe.ts >= dayStart) continue;
        if(pe.ts >= bestTs){
          bestTs = pe.ts;
          bestPe = pe;
        }
      }
      if(bestPe){
        prevS = bestPe.S || bestPe.ivl || 0;
      }
      const first = firstTodayById.get(id);
      if(first && first.st === 'relearning'){
        const bestIsRecovery = !!(bestPe && bestPe.st === 'relearning' && (bestPe.q === 'good' || bestPe.q === 'hard' || bestPe.q === 'easy') && prevS >= 1);
        if(!bestIsRecovery) prevS = Math.max(prevS || 0, r.prevIvl || 0);
      } else if(prevS === null && first && (first.st === 'new' || first.st === 'learning')){
        prevS = 0;
      }
    }
    if(prevS !== null){
      if(curS >= 30 && prevS < 30) deepPromos++;
      else if(curS >= 7 && curS < 30 && prevS < 7) firmPromos++;
    }
  });

  const activeMoves = new Map();
  if(typeof ALL !== 'undefined' && Array.isArray(ALL)){
    for(const l of ALL){
      if(!l || !l.keys || !l.moves) continue;
      if(typeof isActiveLine === 'function' && !isActiveLine(l)) continue;
      if(typeof tierOf === 'function' && tierOf(l) === 'off') continue;
      const want = l.side === 'w' ? 0 : 1;
      for(let ply = want; ply < l.moves.length; ply += 2){
        const pk = l.keys[ply], mv = l.moves[ply];
        if(!pk || !mv) continue;
        const mk = moveKeyOf(mv);
        let mMap = activeMoves.get(pk);
        if(!mMap){ mMap = new Map(); activeMoves.set(pk, mMap); }
        if(!mMap.has(mk)) mMap.set(mk, mv);
      }
    }
  }
  const isActiveAutoPos = pk => {
    const mMap = activeMoves.get(pk);
    if(!mMap || !mMap.size) return false;
    for(const m of mMap.values()){
      if(isAutoPos(pk, now, m)) return true;
    }
    return false;
  };

  const autoSet = new Set();
  if(typeof POS_M !== 'undefined' && POS_M){
    Object.keys(POS_M).forEach(pk => {
      if(pk.startsWith('_')) return;
      const e = POS_M[pk];
      if(e && typeof e === 'object' && (e.last || 0) >= dayStart && (e.last || 0) < dayEnd && (e.ok || 0) === 3 && isActiveAutoPos(pk)){
        autoSet.add(pk);
      }
    });
  }
  if(S.todayDay === dk && S.todayNewAutoPks && typeof S.todayNewAutoPks.forEach === 'function'){
    S.todayNewAutoPks.forEach(pk => {
      if(pk && isActiveAutoPos(pk)) autoSet.add(pk);
    });
  }
  const newAutoCnt = autoSet.size;

  const timed = todayRl.filter(e => typeof e.sec === 'number' && Number.isFinite(e.sec) && e.sec > 0 && e.sec <= 86400);
  const rawAvgSec = timed.length ? (timed.reduce((s, e) => s + e.sec, 0) / timed.length) : 0;
  const avgSec = Number.isFinite(rawAvgSec) ? Math.round(rawAvgSec) : 0;

  const doneCnt = linesDone > 0 ? linesDone : drilled;
  let text = '✓ Today\'s lines done!';
  if(doneCnt > 0 || firmPromos > 0 || deepPromos > 0 || newAutoCnt > 0 || avgSec > 0){
    const parts = [];
    if(doneCnt > 0) parts.push(doneCnt + ' done');
    if(firmPromos > 0 && deepPromos > 0) parts.push(firmPromos + ' Firm, ' + deepPromos + ' Deep');
    else if(deepPromos > 0) parts.push(deepPromos + ' Deep');
    else if(firmPromos > 0) parts.push(firmPromos + ' Firm');
    if(newAutoCnt > 0) parts.push('+' + newAutoCnt + ' auto');
    if(avgSec > 0) parts.push(avgSec + 's avg');
    if(parts.length) text = '✓ ' + parts.join(' · ');
  }

  return { linesDone: doneCnt, firmPromos, deepPromos, newAutoCnt, avgSec, text };
}

function computeStabilityLadder(coreLines, now){
  const lines = Array.isArray(coreLines) ? coreLines : ALL.filter(isQueueLine);
  const t = (typeof now === 'number' && Number.isFinite(now)) ? now : Date.now();
  const stMap = (typeof ST !== 'undefined' && ST && typeof ST === 'object' && !Array.isArray(ST)) ? ST : null;
  let bNew = 0, bLearn = 0, bYoung = 0, bFirm = 0, bDeep = 0;
  let rSum = 0, reviewCnt = 0;
  for(let i = 0; i < lines.length; i++){
    const l = lines[i];
    if(!l || typeof l !== 'object' || Array.isArray(l)) continue;
    const raw = (stMap && typeof l.id === 'string' && l.id.length > 0 && hasOwn(stMap, l.id)) ? stMap[l.id] : null;
    if(!raw || typeof raw !== 'object' || Array.isArray(raw)){
      bNew++;
      continue;
    }
    const r = raw;
    if(isNew(l) || (!(r.reps > 0) && !(r.lapses > 0) && !r.seen)){
      bNew++;
    } else if(isLearning(r) || (r.state === 'new' && !(r.ivl >= 1))){
      bLearn++;
    } else {
      const rawS = (typeof r.S === 'number' && Number.isFinite(r.S) && r.S > 0) ? r.S : 0;
      const rawIvl = (typeof r.ivl === 'number' && Number.isFinite(r.ivl) && r.ivl > 0) ? r.ivl : 0;
      const stab = rawS > 0 ? rawS : rawIvl;
      const isStagedRev = isStagedRecord(l, r);
      if(isStagedRev) bYoung++;
      else if(stab >= 30) bDeep++;
      else if(stab >= 7) bFirm++;
      else bYoung++;
      const curS = Math.max(0.5, stab > 0 ? stab : 1);
      const anchorTs = (typeof r.lastRev === 'number' && Number.isFinite(r.lastRev) && r.lastRev > 0) ? r.lastRev : 0;
      const dueTs = (typeof r.due === 'number' && Number.isFinite(r.due) && r.due > 0) ? r.due : 0;
      const refIvl = rawIvl >= 1 ? rawIvl : curS;
      const elapsed = anchorTs
        ? Math.max(0, (t - anchorTs) / DAY)
        : (dueTs ? Math.max(0, (t - (dueTs - refIvl * DAY)) / DAY) : refIvl);
      const R = fsrsR(elapsed, curS);
      if(Number.isFinite(R)){
        rSum += R;
        reviewCnt++;
      }
    }
  }
  const total = bNew + bLearn + bYoung + bFirm + bDeep;
  const avgR = reviewCnt > 0 ? Math.round((rSum / reviewCnt) * 100) : null;
  return {
    total,
    buckets: { new: bNew, learn: bLearn, young: bYoung, firm: bFirm, deep: bDeep },
    avgR,
    reviewCnt
  };
}

function computeDueForecast7d(coreLines, now){
  const lines = Array.isArray(coreLines) ? coreLines : ALL.filter(isQueueLine);
  const t = (typeof now === 'number' && Number.isFinite(now)) ? now : Date.now();
  const stMap = (typeof ST !== 'undefined' && ST && typeof ST === 'object' && !Array.isArray(ST)) ? ST : null;
  const base = new Date(studyDayStart(t));
  const y = base.getFullYear(), m = base.getMonth(), d0 = base.getDate();
  const dayStarts = [];
  for(let i = 0; i <= 7; i++){
    dayStarts.push(new Date(y, m, d0 + i, 4, 0, 0, 0).getTime());
  }
  const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const days = [];
  for(let i = 0; i < 7; i++){
    days.push({
      label: i === 0 ? 'Td' : DOW[new Date(dayStarts[i]).getDay()],
      count: 0,
      dayStart: dayStarts[i]
    });
  }
  for(let j = 0; j < lines.length; j++){
    const l = lines[j];
    if(!l || typeof l !== 'object' || Array.isArray(l)) continue;
    const raw = (stMap && typeof l.id === 'string' && l.id.length > 0 && hasOwn(stMap, l.id)) ? stMap[l.id] : null;
    if(!raw || typeof raw !== 'object' || Array.isArray(raw)) continue;
    const r = raw;
    if(isNew(l) || (!(r.reps > 0) && !(r.lapses > 0) && !r.seen)) continue;
    const rawDue = (r.due === undefined || r.due === null || typeof r.due === 'boolean') ? 0 : Number(r.due);
    if(!Number.isFinite(rawDue) || rawDue > 8.64e15) continue;
    const due = rawDue > 0 ? rawDue : 0;
    if(!due || due < dayStarts[1]){
      days[0].count++;
    } else if(due < dayStarts[7]){
      for(let i = 1; i < 7; i++){
        if(due >= dayStarts[i] && due < dayStarts[i + 1]){
          days[i].count++;
          break;
        }
      }
    }
  }
  const rawCap = (typeof S !== 'undefined' && S && typeof S.maxRevDay !== 'boolean') ? Number(S.maxRevDay) : 0;
  const hasCap = Number.isFinite(rawCap) && rawCap > 0;
  const badAvg = typeof DAILY_STAT !== 'undefined' && DAILY_STAT && DAILY_STAT.avgSec !== undefined && DAILY_STAT.avgSec !== null &&
    (typeof DAILY_STAT.avgSec === 'boolean' || !Number.isFinite(Number(DAILY_STAT.avgSec)));
  const badBud = typeof S !== 'undefined' && S && S.budgetMin !== undefined && S.budgetMin !== null &&
    (typeof S.budgetMin === 'boolean' || !Number.isFinite(Number(S.budgetMin)) || Number(S.budgetMin) <= 0);
  const bSec = budgetSec(), lSec = effLineSec();
  const rawBud = (badAvg || badBud)
    ? 20
    : ((typeof effectiveReviewCap === 'function')
      ? effectiveReviewCap(t)
      : ((Number.isFinite(bSec) && bSec > 0 && Number.isFinite(lSec) && lSec > 0) ? Math.floor(bSec / lSec) : 20));
  const ceiling = hasCap ? Math.max(1, Math.round(rawCap)) : Math.max(1, rawBud);
  const ceilingMode = hasCap ? 'cap' : 'budget';
  let maxCount = 0;
  for(let i = 0; i < 7; i++){
    if(days[i].count > maxCount) maxCount = days[i].count;
  }
  let lightest = { label: days[1].label, count: days[1].count, idx: 1 };
  for(let i = 2; i < 7; i++){
    if(days[i].count < lightest.count){
      lightest = { label: days[i].label, count: days[i].count, idx: i };
    }
  }
  return { days, ceiling, ceilingMode, maxCount, lightest };
}

function computeRhythm30d(now){
  const t = (typeof now === 'number' && Number.isFinite(now)) ? now : Date.now();
  const base = new Date(studyDayStart(t));
  const y = base.getFullYear(), m = base.getMonth(), d0 = base.getDate();
  const daysMap = (typeof STUDY_TIME !== 'undefined' && STUDY_TIME && STUDY_TIME.days && typeof STUDY_TIME.days === 'object') ? STUDY_TIME.days : {};
  const out = [];
  for(let i = 29; i >= 0; i--){
    const dt = new Date(y, m, d0 - i, 4, 0, 0, 0);
    const dk = localDayKey(dt);
    const rawVal = daysMap ? daysMap[dk] : 0;
    const num = (typeof rawVal === 'boolean') ? 0 : Number(rawVal);
    const sec = (Number.isFinite(num) && num > 0) ? num : 0;
    let level = 0;
    if(sec >= 1500) level = 3;
    else if(sec >= 600) level = 2;
    else if(sec > 0) level = 1;
    out.push({ dk, sec, level });
  }
  return out;
}

function round1(v){
  if(typeof v !== 'number' || !Number.isFinite(v)) return null;
  const r = Math.abs(v) >= 1e15 ? v : (Math.round(v * 10) / 10);
  return r === 0 ? 0 : r;
}

function calcMedian(arr){
  if(!Array.isArray(arr) || !arr.length) return null;
  const s = arr.slice().sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  const val = (s.length % 2 === 1) ? s[mid] : ((s[mid - 1] / 2) + (s[mid] / 2));
  return round1(val);
}

function collectActiveScopeSets(){
  if(typeof ALL === 'undefined' || !Array.isArray(ALL)) return { activePkSet: null, activeLineIdSet: null };
  const activePkSet = new Set();
  const activeLineIdSet = new Set();
  for(let i = 0; i < ALL.length; i++){
    const l = ALL[i];
    if(!l) continue;
    if(typeof isActiveLine === 'function' && !isActiveLine(l)) continue;
    if(typeof tierOf === 'function' && tierOf(l) === 'off') continue;
    if(l.id) activeLineIdSet.add(l.id);
    if(!Array.isArray(l.keys)) continue;
    const wt = l.side === 'w' ? 0 : 1;
    const lim = Array.isArray(l.moves) ? l.moves.length : Math.max(0, l.keys.length - 1);
    for(let j = wt; j < lim; j += 2){
      if(l.keys[j]) activePkSet.add(l.keys[j]);
    }
  }
  return { activePkSet, activeLineIdSet };
}

function computeConquestStats(now, opts){
  const t = (typeof now === 'number' && Number.isFinite(now)) ? now : Date.now();
  const activeOnly = !!(opts && opts.activeOnly);
  const { activePkSet, activeLineIdSet } = activeOnly ? collectActiveScopeSets() : { activePkSet: null, activeLineIdSet: null };
  let fixed = 0, total = 0, fresh = 0, cooling = 0;
  const fixDaysArr = [];
  const peMap = (typeof POS_ERR !== 'undefined' && POS_ERR && typeof POS_ERR === 'object' && !Array.isArray(POS_ERR)) ? POS_ERR : {};
  const peKeys = Object.keys(peMap);
  for(let i = 0; i < peKeys.length; i++){
    const pk = peKeys[i];
    if(pk === '_migrated' || pk.startsWith('_')) continue;
    if(activePkSet && !activePkSet.has(pk)) continue;
    const pe = peMap[pk];
    if(!pe || typeof pe !== 'object' || Array.isArray(pe)) continue;
    const st = posErrStatus(pe, t);
    if(!st) continue;
    total++;
    if(st.tier === 'fixed'){
      fixed++;
      if(pe.moves && typeof pe.moves === 'object' && !Array.isArray(pe.moves)){
        let minFirst = Infinity;
        const mVals = Object.values(pe.moves);
        for(let j = 0; j < mVals.length; j++){
          const mv = mVals[j];
          if(!mv || typeof mv !== 'object') continue;
          const f = mv.first;
          if(typeof f === 'number' && Number.isFinite(f) && f > 0 && f < minFirst){
            minFirst = f;
          }
        }
        const lastOk = pe.lastOk;
        if(minFirst < Infinity && typeof lastOk === 'number' && Number.isFinite(lastOk) && lastOk >= minFirst){
          fixDaysArr.push((lastOk - minFirst) / DAY);
        }
      }
    } else if(st.tier === 'fresh'){
      fresh++;
    } else {
      // Fold 'old' into cooling so fresh + cooling + fixed === total always holds
      cooling++;
    }
  }
  const medianFixDays = calcMedian(fixDaysArr);

  let otbProven = 0, otbTotal = 0;
  const gs = (typeof GAME_SCAN !== 'undefined' && GAME_SCAN && typeof GAME_SCAN === 'object') ? GAME_SCAN : null;
  if(gs){
    if(gs.lapses instanceof Map){
      gs.lapses.forEach((e, mapKey) => {
        if(!e || typeof e !== 'object') return;
        if(activePkSet){
          const pk = (typeof e.pk === 'string' && e.pk) ? e.pk : (typeof mapKey === 'string' ? mapKey.replace(/^[wb]\|/, '') : '');
          if(!pk || !activePkSet.has(pk)) return;
        }
        otbTotal++;
        if(e.resolved) otbProven++;
      });
    }
    if(gs.hesitations instanceof Map){
      gs.hesitations.forEach((h, mapKey) => {
        if(!h || typeof h !== 'object') return;
        if(activePkSet){
          const pk = (typeof h.pk === 'string' && h.pk) ? h.pk : (typeof mapKey === 'string' ? mapKey.replace(/^[wb]\|/, '') : '');
          if(!pk || !activePkSet.has(pk)) return;
        }
        otbTotal++;
        if(h.resolved) otbProven++;
      });
    }
  }

  const zones = { trunk: 0, branch: 0, mid: 0, tail: 0 };
  let blankedCnt = 0;
  const rlCutoff = t - 30 * DAY;
  const rlArr = (typeof REVLOG !== 'undefined' && Array.isArray(REVLOG)) ? REVLOG : [];
  for(let i = 0; i < rlArr.length; i++){
    const e = rlArr[i];
    if(!e || typeof e !== 'object') continue;
    if(activeLineIdSet && (typeof e.id !== 'string' || !activeLineIdSet.has(e.id))) continue;
    if(typeof e.ts !== 'number' || !Number.isFinite(e.ts) || e.ts < rlCutoff) continue;
    if(e.flag || e.ovr === 'easy') continue;
    const z = e.zone;
    if(z === 'clean' || z === 'hesitation' || ((e.q === 'good' || e.q === 'easy') && !e.ovr)) continue;
    if(z === 'trunk') zones.trunk++;
    else if(z === 'branch') zones.branch++;
    else if(z === 'mid' || z === 'trap_punchline') zones.mid++;
    else if(z === 'tail') zones.tail++;
    if(typeof e.gf === 'number' && Number.isFinite(e.gf) && e.gf >= 2){
      blankedCnt++;
    }
  }
  const zoneTotal = zones.trunk + zones.branch + zones.mid + zones.tail;

  let depthDelta = null;
  const gc = (typeof GAME_CACHE !== 'undefined' && GAME_CACHE && typeof GAME_CACHE === 'object') ? GAME_CACHE : null;
  if(gc && Array.isArray(gc.games) && gc.games.length >= 10 && gs && Array.isArray(gs.gameDepths)){
    const valid = [];
    for(let i = 0; i < gs.gameDepths.length; i++){
      const d = gs.gameDepths[i];
      if(!d || typeof d !== 'object') continue;
      const ts = d.ts, dp = d.depthPly;
      if(typeof ts === 'number' && Number.isFinite(ts) && ts > 0 &&
         typeof dp === 'number' && Number.isFinite(dp) && dp >= 0){
        valid.push({ ts, depthPly: dp, idx: i });
      }
    }
    if(valid.length >= 10){
      valid.sort((a, b) => (a.ts - b.ts) || (a.idx - b.idx));
      const mid = Math.floor(valid.length / 2);
      let olderSum = 0, newerSum = 0;
      for(let i = 0; i < mid; i++) olderSum += valid[i].depthPly;
      for(let i = mid; i < valid.length; i++) newerSum += valid[i].depthPly;
      const olderMeanPly = Number.isFinite(olderSum)
        ? (olderSum / mid)
        : valid.slice(0, mid).reduce((acc, x) => acc + x.depthPly / mid, 0);
      const newerCnt = valid.length - mid;
      const newerMeanPly = Number.isFinite(newerSum)
        ? (newerSum / newerCnt)
        : valid.slice(mid).reduce((acc, x) => acc + x.depthPly / newerCnt, 0);
      const olderAvg = round1(olderMeanPly / 2);
      const newerAvg = round1(newerMeanPly / 2);
      const delta = (olderAvg !== null && newerAvg !== null) ? round1(newerAvg - olderAvg) : null;
      if(olderAvg !== null && newerAvg !== null && delta !== null){
        depthDelta = {
          olderAvg,
          newerAvg,
          delta,
          sampleCnt: valid.length
        };
      }
    }
  }

  return { fixed, total, fresh, cooling, medianFixDays, otbProven, otbTotal, zones, zoneTotal, blankedCnt, depthDelta };
}

function computeReflexStats(now, opts){
  const activeOnly = !!(opts && opts.activeOnly);
  const { activePkSet, activeLineIdSet } = activeOnly ? collectActiveScopeSets() : { activePkSet: null, activeLineIdSet: null };
  const rlArr = (typeof REVLOG !== 'undefined' && Array.isArray(REVLOG)) ? REVLOG : [];
  const clean = [];
  for(let i = 0; i < rlArr.length; i++){
    const e = rlArr[i];
    if(!e || typeof e !== 'object') continue;
    if(activeLineIdSet && !(e.id && activeLineIdSet.has(e.id))) continue;
    if(e.st !== 'review' || (e.q !== 'good' && e.q !== 'easy') || e.flag || e.ovr || e.abandoned) continue;
    if(typeof e.maxSec !== 'number' || !Number.isFinite(e.maxSec) || e.maxSec <= 0) continue;
    if(typeof e.sec === 'number' && Number.isFinite(e.sec) && e.sec <= 1 && e.maxSec <= 0.15) continue;
    const ts = (typeof e.ts === 'number' && Number.isFinite(e.ts)) ? e.ts : 0;
    clean.push({ ts, raw: e.maxSec, idx: i });
  }
  clean.sort((a, b) => (a.ts - b.ts) || (a.idx - b.idx));

  const allPts = [];
  let instCnt = 0;
  for(let i = 0; i < clean.length; i++){
    if(clean[i].raw < 5) instCnt++;
    const start = Math.max(0, i - 4);
    const win = [];
    for(let j = start; j <= i; j++) win.push(clean[j].raw);
    const med = calcMedian(win);
    allPts.push({ ts: clean[i].ts, raw: round1(clean[i].raw), med });
  }
  const points = allPts.length > 60 ? allPts.slice(-60) : allPts;
  const sampleCnt = clean.length;
  const firstMed = points.length ? points[0].med : null;
  const lastMed = points.length ? points[points.length - 1].med : null;
  const delta = (points.length >= 2 && firstMed !== null && lastMed !== null) ? round1(lastMed - firstMed) : null;
  const instPct = sampleCnt > 0 ? Math.round((instCnt / sampleCnt) * 100) : null;

  let pausesFixed = 0, pausesTotal = 0;
  const gs = (typeof GAME_SCAN !== 'undefined' && GAME_SCAN && typeof GAME_SCAN === 'object') ? GAME_SCAN : null;
  if(gs && gs.hesitations instanceof Map){
    gs.hesitations.forEach(h => {
      if(!h || typeof h !== 'object') return;
      if(activePkSet && !(isSafeMapKey(h.pk) && activePkSet.has(h.pk))) return;
      pausesTotal++;
      if(h.resolved) pausesFixed++;
    });
  }

  return { points, firstMed, lastMed, delta, instPct, pausesFixed, pausesTotal, sampleCnt };
}

function computeStructureStats(lines, now){
  const arr = Array.isArray(lines) ? lines : [];
  const t = (typeof now === 'number' && Number.isFinite(now)) ? now : Date.now();
  void t;
  const stMap = (typeof ST !== 'undefined' && ST && typeof ST === 'object' && !Array.isArray(ST)) ? ST : null;
  const byTag = Object.create(null);
  const lineIdSet = new Set();
  let otherTotal = 0, otherMastered = 0;
  let otherHasUntagged = false, otherHasOtherPlans = false;

  for(let i = 0; i < arr.length; i++){
    const l = arr[i];
    if(!l || typeof l !== 'object' || Array.isArray(l)) continue;
    const rawTag = (l.p && typeof l.p === 'object' && typeof l.p.st === 'string') ? l.p.st.trim() : '';
    const hasId = typeof l.id === 'string' && l.id.length > 0;
    if(hasId) lineIdSet.add(l.id);
    const rawRec = (hasId && stMap && Object.prototype.hasOwnProperty.call(stMap, l.id)) ? stMap[l.id] : null;
    const mast = (rawRec && typeof rawRec === 'object' && !Array.isArray(rawRec) && isMastered(l)) ? 1 : 0;
    if(!rawTag || rawTag === 'Other Plans'){
      if(!rawTag) otherHasUntagged = true;
      else otherHasOtherPlans = true;
      otherTotal++;
      otherMastered += mast;
    } else {
      let rec = byTag[rawTag];
      if(!rec){
        rec = { tag: rawTag, total: 0, mastered: 0, scoreSum: 0, scoreN: 0 };
        byTag[rawTag] = rec;
      }
      rec.total++;
      rec.mastered += mast;
    }
  }

  const namedMap = Object.create(null);
  const foldedMap = Object.create(null);
  const namedList = [];
  const tags = Object.keys(byTag);
  for(let i = 0; i < tags.length; i++){
    const tag = tags[i];
    const rec = byTag[tag];
    if(rec.total >= 3){
      namedMap[tag] = rec;
      namedList.push(rec);
    } else {
      foldedMap[tag] = true;
      otherTotal += rec.total;
      otherMastered += rec.mastered;
    }
  }

  let otherScoreSum = 0, otherScoreN = 0;
  const gs = (typeof GAME_SCAN !== 'undefined' && GAME_SCAN && typeof GAME_SCAN === 'object' && !Array.isArray(GAME_SCAN)) ? GAME_SCAN : null;
  if(gs){
    try {
      const hSrc = gs.horizons;
      let hIter = null;
      if(hSrc && typeof hSrc === 'object'){
        const hTag = Object.prototype.toString.call(hSrc);
        if(hSrc instanceof Map || hTag === '[object Map]' || (typeof hSrc.values === 'function' && typeof hSrc.get === 'function')){
          hIter = hSrc.values();
        } else if(Array.isArray(hSrc) || hSrc instanceof Set || hTag === '[object Set]'){
          hIter = hSrc;
        } else if(typeof hSrc[Symbol.iterator] === 'function'){
          hIter = hSrc;
        }
      }

      if(hIter && typeof hIter[Symbol.iterator] === 'function'){
        for(const h of hIter){
          if(!h || typeof h !== 'object' || Array.isArray(h)) continue;
          if(typeof h.lineId !== 'string' || !h.lineId || !lineIdSet.has(h.lineId)) continue;
          if(typeof h.scoreN !== 'number' || !Number.isInteger(h.scoreN) || h.scoreN <= 0) continue;
          if(typeof h.scored !== 'number' || !Number.isFinite(h.scored) || h.scored < 0) continue;
          if(typeof h.struct !== 'string') continue;
          const sn = h.scoreN;
          const sc = Math.min(h.scored, sn);
          const hStruct = h.struct.trim();
          if(hStruct && namedMap[hStruct]){
            const rec = namedMap[hStruct];
            if(Number.isFinite(rec.scoreSum + sc) && Number.isFinite(rec.scoreN + sn)){
              rec.scoreSum += sc;
              rec.scoreN += sn;
            }
          } else if((hStruct === '' && otherHasUntagged) || (hStruct === 'Other Plans' && otherHasOtherPlans) || (hStruct && foldedMap[hStruct])){
            if(Number.isFinite(otherScoreSum + sc) && Number.isFinite(otherScoreN + sn)){
              otherScoreSum += sc;
              otherScoreN += sn;
            }
          }
        }
      }
    } catch(e) {}
  }

  namedList.sort((a, b) => (b.total - a.total) || (a.tag < b.tag ? -1 : (a.tag > b.tag ? 1 : 0)));

  const out = namedList.map(rec => {
    const pct = rec.total > 0 ? Math.round((rec.mastered / rec.total) * 100) : 0;
    const otbPct = (rec.scoreN >= 2 && Number.isFinite(rec.scoreSum) && Number.isFinite(rec.scoreN))
      ? Math.max(0, Math.min(100, Math.round((rec.scoreSum / rec.scoreN) * 100) || 0))
      : null;
    return {
      tag: rec.tag,
      isOther: false,
      total: rec.total,
      mastered: rec.mastered,
      pct,
      scoreSum: rec.scoreSum,
      scoreN: rec.scoreN,
      otbPct
    };
  });

  if(otherTotal > 0){
    const oPct = Math.round((otherMastered / otherTotal) * 100);
    const oOtbPct = (otherScoreN >= 2 && Number.isFinite(otherScoreSum) && Number.isFinite(otherScoreN))
      ? Math.max(0, Math.min(100, Math.round((otherScoreSum / otherScoreN) * 100) || 0))
      : null;
    out.push({
      tag: 'Other Plans',
      isOther: true,
      total: otherTotal,
      mastered: otherMastered,
      pct: oPct,
      scoreSum: otherScoreSum,
      scoreN: otherScoreN,
      otbPct: oOtbPct
    });
  }

  return out;
}

function computeOpeningHorizon(group, now){
  const t = (typeof now === 'number' && Number.isFinite(now)) ? now : Date.now();
  const validGroup = !!(group && typeof group === 'object' && !Array.isArray(group));
  const side = (validGroup && group.side === 'b') ? 'b' : 'w';
  const rawOk = (validGroup && Array.isArray(group.ok)) ? group.ok : [];
  const ptMap = (typeof PROFILE_TIERS !== 'undefined' && PROFILE_TIERS && typeof PROFILE_TIERS === 'object' && !Array.isArray(PROFILE_TIERS)) ? PROFILE_TIERS : null;
  const isCoreLine = l => {
    if(!l || typeof l !== 'object' || Array.isArray(l)) return false;
    if(isSafeMapKey(l.id) && ptMap && Object.prototype.hasOwnProperty.call(ptMap, l.id) && ptMap[l.id]){
      return ptMap[l.id] === 'core';
    }
    const effTier = l.t || (l.k === 'p' ? 'trap' : 'core');
    return effTier === 'core';
  };
  const coreLines = rawOk.filter(isCoreLine);
  const pmMap = (typeof POS_M !== 'undefined' && POS_M && typeof POS_M === 'object' && !Array.isArray(POS_M)) ? POS_M : null;
  const peMap = (typeof POS_ERR !== 'undefined' && POS_ERR && typeof POS_ERR === 'object' && !Array.isArray(POS_ERR)) ? POS_ERR : null;

  const segments = [];
  for(let m = 1; m <= 12; m++){
    const k = (side === 'w') ? ((m - 1) * 2) : ((m - 1) * 2 + 1);
    const seen = Object.create(null);
    for(let i = 0; i < coreLines.length; i++){
      const l = coreLines[i];
      if(!Array.isArray(l.keys) || !Array.isArray(l.moves)) continue;
      if(k >= l.keys.length || k >= l.moves.length) continue;
      const pk = l.keys[k];
      const mv = l.moves[k];
      if(typeof pk !== 'string' || !pk) continue;
      const mk = moveKeyOf(mv);
      if(!mk) continue;
      if(!seen[pk]) seen[pk] = [];
      if(!seen[pk].some(x => moveKeyOf(x) === mk)) seen[pk].push(mv);
    }

    const pks = Object.keys(seen);
    let total = 0, autoCnt = 0, practicedCnt = 0, hasErr = false;
    for(let i = 0; i < pks.length; i++){
      const pk = pks[i];
      total++;
      const expMoves = seen[pk];
      if(pmMap && Object.prototype.hasOwnProperty.call(pmMap, pk) && expMoves.some(mv => isAutoPos(pk, t, mv))){
        autoCnt++;
      }
      const pm = (pmMap && Object.prototype.hasOwnProperty.call(pmMap, pk)) ? pmMap[pk] : null;
      if(pm && typeof pm === 'object' && !Array.isArray(pm) &&
         (!pm.mv || expMoves.some(mv => pm.mv === moveKeyOf(mv))) &&
         ((typeof pm.ok === 'number' && Number.isFinite(pm.ok) && pm.ok > 0) ||
          (typeof pm.bad === 'number' && Number.isFinite(pm.bad) && pm.bad > 0))){
        practicedCnt++;
      }
      const pe = (peMap && pk !== '_migrated' && Object.prototype.hasOwnProperty.call(peMap, pk)) ? peMap[pk] : null;
      const st = pe ? posErrStatus(pe, t) : null;
      if(st && st.tier !== 'fixed') hasErr = true;
    }

    let cls = 'empty', pct = null;
    if(total > 0){
      const autoRatio = autoCnt / total;
      pct = Math.round(autoRatio * 100);
      if(autoRatio >= 0.80) cls = 'green';
      else if(autoRatio >= 0.40) cls = 'amber';
      else if(practicedCnt > 0 || autoCnt > 0) cls = 'slate';
      else cls = 'dark';
    }
    segments.push({ m, total, autoCnt, practicedCnt, hasErr, pct, cls });
  }

  let safeTo = 0;
  for(let i = 0; i < segments.length; i++){
    const seg = segments[i];
    if(seg.total > 0 && (seg.autoCnt / seg.total) >= 0.80 && !seg.hasErr) safeTo = seg.m;
    else break;
  }

  let avgExitMove = null;
  const gs = (typeof GAME_SCAN !== 'undefined' && GAME_SCAN && typeof GAME_SCAN === 'object' && !Array.isArray(GAME_SCAN)) ? GAME_SCAN : null;
  const gid = (validGroup && typeof group.id === 'string' && group.id) ? group.id : '';
  const gd = gs && gs.gidDepths;
  if(gid && gd && typeof gd === 'object' && typeof gd.get === 'function'){
    let d = null;
    try { d = gd.get(gid); } catch(e) { d = null; }
    if(d && typeof d === 'object' && !Array.isArray(d) &&
       typeof d.count === 'number' && Number.isFinite(d.count) && d.count > 0 &&
       typeof d.sumPly === 'number' && Number.isFinite(d.sumPly) && d.sumPly >= 0){
      const rawAvg = (d.sumPly / d.count) / 2;
      if(Number.isFinite(rawAvg)){
        const rounded = Math.abs(rawAvg) >= 1e15 ? rawAvg : (Math.round(rawAvg * 10) / 10);
        avgExitMove = rounded === 0 ? 0 : rounded;
      }
    }
  }

  return { segments, safeTo, avgExitMove };
}

function computeColorReadiness(nowOpt){
  const t = (typeof nowOpt === 'number' && Number.isFinite(nowOpt)) ? nowOpt : Date.now();
  const stMap = (typeof ST !== 'undefined' && ST && typeof ST === 'object' && !Array.isArray(ST)) ? ST : null;
  const pmMap = (typeof POS_M !== 'undefined' && POS_M && typeof POS_M === 'object' && !Array.isArray(POS_M)) ? POS_M : null;
  const peMap = (typeof POS_ERR !== 'undefined' && POS_ERR && typeof POS_ERR === 'object' && !Array.isArray(POS_ERR)) ? POS_ERR : null;
  const gs = (typeof GAME_SCAN !== 'undefined' && GAME_SCAN && typeof GAME_SCAN === 'object' && !Array.isArray(GAME_SCAN)) ? GAME_SCAN : null;
  const cc = (typeof CC_SYNC !== 'undefined' && CC_SYNC && typeof CC_SYNC === 'object' && !Array.isArray(CC_SYNC)) ? CC_SYNC : null;
  const allLines = (typeof ALL !== 'undefined' && Array.isArray(ALL)) ? ALL : [];
  const actGids = (typeof S !== 'undefined' && S && Array.isArray(S.activeGids)) ? S.activeGids : [];
  const grpList = (typeof allGroups === 'function') ? allGroups() : [];
  const hasBountyFn = (typeof isBountyResolved === 'function');
  const hasSpotResFn = (typeof isLiveSpotResolvedAfter === 'function');

  const countSideBounties = side => {
    const seenIds = new Set();
    let cnt = 0;
    const scanArr = arr => {
      if(!Array.isArray(arr)) return;
      for(let i = 0; i < arr.length; i++){
        const b = arr[i];
        if(!b || b.side !== side) continue;
        const rk = b.id || ((b.gameUuid && b.pk) ? (b.gameUuid + '|' + b.pk) : ('__' + i));
        if(seenIds.has(rk)) continue;
        seenIds.add(rk);
        const resolved = hasBountyFn ? isBountyResolved(b) : (b.resolvedAt > 0);
        if(!resolved) cnt++;
      }
    };
    if(gs) scanArr(gs.bounties);
    if(cc) scanArr(cc.bounties);
    return cnt;
  };

  const countSideLapses = side => {
    if(!gs || !gs.lapses || typeof gs.lapses.forEach !== 'function') return 0;
    let cnt = 0;
    gs.lapses.forEach(e => {
      if(!e || e.side !== side) return;
      const resolved = hasSpotResFn
        ? isLiveSpotResolvedAfter(e.pk, e.lastTs, e.lines, { allowStFallback: false })
        : !!e.resolved;
      if(!resolved) cnt++;
    });
    return cnt;
  };

  const buildSide = side => {
    const coreLines = allLines.filter(l => l && l.side === side && typeof isQueueLine === 'function' && isQueueLine(l));
    const totalCore = coreLines.length;
    const lad = computeStabilityLadder(coreLines, t);
    const bNew = (lad.buckets && lad.buckets.new) || 0;
    const bLearn = (lad.buckets && lad.buckets.learn) || 0;
    const bYoung = (lad.buckets && lad.buckets.young) || 0;
    const bFirm = (lad.buckets && lad.buckets.firm) || 0;
    const bDeep = (lad.buckets && lad.buckets.deep) || 0;
    const seen = Math.max(0, (lad.total || 0) - bNew);
    const reviewCnt = lad.reviewCnt || 0;
    const avgR = (lad.avgR !== null && typeof lad.avgR === 'number' && Number.isFinite(lad.avgR)) ? lad.avgR : null;

    let relearnCnt = 0;
    let dueCnt = 0;
    const pkMoves = Object.create(null);
    const wantParity = side === 'b' ? 1 : 0;
    for(let i = 0; i < coreLines.length; i++){
      const l = coreLines[i];
      const r = (stMap && typeof l.id === 'string' && hasOwn(stMap, l.id)) ? stMap[l.id] : null;
      if(r && r.state === 'relearning') relearnCnt++;
      if(!isNew(l) && isDue(l, t)) dueCnt++;
      if(!Array.isArray(l.keys) || !Array.isArray(l.moves)) continue;
      for(let p = wantParity; p < l.keys.length && p < l.moves.length; p += 2){
        const pk = l.keys[p];
        const mv = l.moves[p];
        if(typeof pk !== 'string' || !pk) continue;
        const mk = moveKeyOf(mv);
        if(!mk) continue;
        if(!pkMoves[pk]) pkMoves[pk] = [];
        if(!pkMoves[pk].some(x => moveKeyOf(x) === mk)) pkMoves[pk].push(mv);
      }
    }

    const pks = Object.keys(pkMoves);
    let practicedPks = 0;
    let autoPks = 0;
    let freshErrPks = 0;
    for(let i = 0; i < pks.length; i++){
      const pk = pks[i];
      const expMoves = pkMoves[pk];
      const pm = (pmMap && hasOwn(pmMap, pk)) ? pmMap[pk] : null;
      if(pm && typeof pm === 'object' && !Array.isArray(pm) &&
         (!pm.mv || expMoves.some(mv => pm.mv === moveKeyOf(mv))) &&
         ((typeof pm.ok === 'number' && Number.isFinite(pm.ok) && pm.ok > 0) ||
          (typeof pm.bad === 'number' && Number.isFinite(pm.bad) && pm.bad > 0))){
        practicedPks++;
      }
      if(pm && expMoves.some(mv => isAutoPos(pk, t, mv))){
        autoPks++;
      }
      const pe = (peMap && pk !== '_migrated' && hasOwn(peMap, pk)) ? peMap[pk] : null;
      if(pe){
        const st = posErrStatus(pe, t);
        if(st && st.tier === 'fresh') freshErrPks++;
      }
    }

    let worstGid = '';
    let worstName = '';
    let minSafeTo = null;
    let worstCoreCnt = -1;
    const activeSideGroups = grpList.filter(g => g && g.side === side && actGids.includes(g.id));
    for(let i = 0; i < activeSideGroups.length; i++){
      const g = activeSideGroups[i];
      const gCoreCnt = coreLines.filter(l => l.gid === g.id).length;
      if(gCoreCnt <= 0) continue;
      const hz = computeOpeningHorizon(g, t);
      const sTo = (hz && typeof hz.safeTo === 'number' && Number.isFinite(hz.safeTo)) ? hz.safeTo : 0;
      if(minSafeTo === null || sTo < minSafeTo || (sTo === minSafeTo && gCoreCnt > worstCoreCnt)){
        minSafeTo = sTo;
        worstGid = g.id || '';
        worstName = g.name || g.id || '';
        worstCoreCnt = gCoreCnt;
      }
    }
    const safeMin = minSafeTo === null ? 0 : minSafeTo;

    const unresBounties = countSideBounties(side);
    const unresLapses = countSideLapses(side);
    const autoPct = practicedPks > 0 ? Math.round((autoPks / practicedPks) * 100) : 0;

    const retentionPts = avgR !== null
      ? (avgR / 100) * (reviewCnt / Math.max(1, seen)) * 35
      : (practicedPks > 0 ? 10 : 0);
    const autoPts = (autoPks / Math.max(1, practicedPks)) * 30;
    const maturityPts = Math.min(15, ((bFirm + bDeep * 1.5 + bYoung * 0.5) / Math.max(1, seen)) * 15);
    const cleanPts = Math.max(
      0,
      20 - Math.min(10, relearnCnt * 2) - Math.min(6, unresBounties * 3 + unresLapses * 1.5) - Math.min(4, Math.floor(freshErrPks / 5))
    );
    const rawScore = retentionPts + autoPts + maturityPts + cleanPts;
    const score = totalCore === 0 ? 0 : (Number.isFinite(rawScore) ? Math.max(0, Math.min(100, Math.round(rawScore))) : 0);
    const tier = (totalCore === 0 || seen === 0) ? 'unstarted' : (score >= 75 ? 'ready' : (score >= 45 ? 'rusty' : 'leaking'));

    let topLeak = '';
    if(totalCore === 0){
      topLeak = 'No active Core';
    } else if(seen === 0 && unresBounties === 0 && unresLapses === 0){
      topLeak = 'Unstarted';
    } else {
      const parts = [];
      if(relearnCnt > 0) parts.push(relearnCnt + '/' + Math.max(1, seen) + ' relearning');
      if(unresBounties > 0) parts.push(unresBounties + ' bount' + (unresBounties === 1 ? 'y' : 'ies'));
      if(unresLapses > 0) parts.push(unresLapses + ' OTB lapse' + (unresLapses === 1 ? '' : 's'));
      if(worstName && safeMin < 4) parts.push(worstName + ' safe m' + safeMin);
      if(freshErrPks > 0) parts.push(freshErrPks + ' fresh spot' + (freshErrPks === 1 ? '' : 's'));
      topLeak = parts.length ? parts.slice(0, 2).join(' · ') : (dueCnt > 0 ? (dueCnt + ' due') : 'Solid');
    }

    return {
      side,
      totalCore,
      seen,
      reviewCnt,
      relearnCnt,
      dueCnt,
      avgR,
      practicedPks,
      autoPks,
      autoPct,
      freshErrPks,
      unresBounties,
      unresLapses,
      buckets: { new: bNew, learn: bLearn, young: bYoung, firm: bFirm, deep: bDeep },
      worstGid,
      worstName,
      minSafeTo: safeMin,
      score,
      tier,
      topLeak
    };
  };

  const w = buildSide('w');
  const b = buildSide('b');
  let recommendedSide = '';
  if(w.totalCore > 0 && b.totalCore > 0) recommendedSide = b.score < w.score ? 'b' : 'w';
  else if(w.totalCore > 0) recommendedSide = 'w';
  else if(b.totalCore > 0) recommendedSide = 'b';
  const topLeak = recommendedSide === 'w' ? w.topLeak : (recommendedSide === 'b' ? b.topLeak : '');

  return { w, b, recommendedSide, topLeak };
}
