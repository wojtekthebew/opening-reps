// ======================= OPENING REPS v39 — DRILL, LEARN, SPOT, BLITZ & INPUT =======================
function haptic(pat){
  if(S.haptics === false) return;
  if(window.AndroidBridge && typeof window.AndroidBridge.haptic === 'function'){
    window.AndroidBridge.haptic(Array.isArray(pat) ? 2 : 1);
    return;
  }
  if(navigator.vibrate) try{ navigator.vibrate(pat); }catch(e){}
}


let deferredAdvanceFn = null;
let deferredAdvanceToken = -1;
function cancelAutoNext(){
  if(S.autoNextTimer){ clearTimeout(S.autoNextTimer); S.autoNextTimer = 0; }
}
function dismissPromoModal(){
  if(typeof document !== 'undefined' && document.getElementById){
    const pm = document.getElementById('promoModal');
    if(pm){
      if(typeof closeDialogFocus === 'function') closeDialogFocus(pm);
      pm.style.display = 'none'; pm.remove();
    }
  }
}
function clearBoardComboFlash(){
  if(S.boardFlashTimer){ clearTimeout(S.boardFlashTimer); S.boardFlashTimer = 0; }
  if(typeof document !== 'undefined' && document.getElementById){
    const bw = document.getElementById('boardWrap');
    if(bw && bw.classList){
      bw.classList.remove('combo-ok', 'combo-hot', 'combo-bad');
    }
  }
}
function triggerBoardComboFlash(kind){
  clearBoardComboFlash();
  if(typeof document === 'undefined' || !document.getElementById) return;
  const bw = document.getElementById('boardWrap');
  if(!bw || !bw.classList) return;
  const cls = kind === 'bad' ? 'combo-bad' : (kind === 'hot' ? 'combo-hot' : 'combo-ok');
  bw.classList.add(cls);
  const ms = kind === 'bad' ? 300 : 180;
  S.boardFlashTimer = setTimeout(()=>{
    S.boardFlashTimer = 0;
    if(bw && bw.classList) bw.classList.remove('combo-ok', 'combo-hot', 'combo-bad');
  }, ms);
}
function syncSubRunnerState(){
  if(S.lockIn && S.lockIn.active){
    const cur = Array.isArray(S.lockIn.queue) ? (S.lockIn.queue[S.lockIn.idx] || null) : null;
    S.sub = {
      kind: 'lockIn',
      graded: !!(cur && cur.graded),
      hideName: false,
      endPly: S.lockInEndPly || 0,
      timerId: S.lockIn.timerId || 0
    };
  } else if(S.ghostDuel && S.ghostDuel.active){
    S.sub = {
      kind: 'ghostDuel',
      graded: false,
      hideName: true,
      endPly: 0,
      timerId: 0,
      isClash: !!S.ghostDuel.clash
    };
  } else if(S.revengeBounty){
    S.sub = {
      kind: 'revenge',
      graded: false,
      hideName: false,
      endPly: S.revengeEndPly || 0,
      timerId: 0
    };
  } else if(S.inRewindPhase){
    S.sub = {
      kind: 'rewind',
      graded: false,
      hideName: false,
      endPly: S.rewindEndPly || 0,
      timerId: S.rewindTimer || 0
    };
  } else {
    S.sub = null;
  }
  return S.sub;
}
function isSingleLineSubRunnerActive(){
  return !!(
    S.inRewindPhase ||
    (S.lockIn && S.lockIn.active) ||
    (S.ghostDuel && S.ghostDuel.active) ||
    S.revengeBounty ||
    (S.sub && (S.sub.kind === 'rewind' || S.sub.kind === 'lockIn' || S.sub.kind === 'ghostDuel' || S.sub.kind === 'revenge'))
  );
}
function isUngradedRun(){
  const activeLockPip = (S.lockIn && S.lockIn.active && Array.isArray(S.lockIn.queue)) ? (S.lockIn.queue[S.lockIn.idx] || null) : null;
  return !!(
    S.workout ||
    S.ungradedReplay ||
    S.spotDrill ||
    (S.mode === 'blitz' && S.blitz && S.blitz.isDailySeed) ||
    (S.sub && !S.sub.graded) ||
    S.inRewindPhase ||
    (S.ghostDuel && S.ghostDuel.active) ||
    S.revengeBounty ||
    (activeLockPip && !activeLockPip.graded)
  );
}
function clearRewindState(){
  if(S.rewindTimer){ clearTimeout(S.rewindTimer); S.rewindTimer = 0; }
  if(typeof deferredAdvanceFn === 'function'){ deferredAdvanceFn = null; deferredAdvanceToken = -1; }
  S.inRewindPhase = false;
  S.rewindSlipPly = -1;
  S.rewindEndPly = 0;
  S.rewindClean = true;
  S.rewindGuided = false;
  S.rewindSavedFinish = null;
  syncSubRunnerState();
}
function restoreFinishBoardEnd(fin){
  if(!S.line || !Array.isArray(S.line.moves)) return;
  const targetEnd = (fin && fin.stageEndPly > 0) ? Math.min(S.line.moves.length, fin.stageEndPly) : S.line.moves.length;
  let p = startPos(), lm = null, k = 0;
  for(; k < targetEnd && k < S.line.moves.length; k++){
    lm = S.line.moves[k];
    p = makeMove(p, lm);
  }
  S.pos = p; S.last = lm; S.ply = k; S.selSq = -1; S.flash = -1; S.hint = 0;
}
function cancelRewindToFinish(){
  const fin = S.rewindSavedFinish;
  const wasGuided = !!S.rewindGuided;
  const had = !!(S.inRewindPhase || S.rewindTimer);
  clearRewindState();
  if(!had) return false;
  S.token++;
  S.ungradedReplay = false;
  S.done = true;
  S.graded = true;
  restoreFinishBoardEnd(fin);
  if(fin && S.line && fin.line && fin.line.id === S.line.id){
    S.lastFinish = fin;
  }
  setMsg(wasGuided ? 'Walkthrough skipped - finish card restored.' : 'Repair skipped - original finish restored.', 'info');
  if(typeof render === 'function') render();
  return true;
}
function exitActiveSubRunner(silent){
  const hadLock = !!S.lockIn;
  const hadGhost = !!S.ghostDuel;
  const hadRev = !!S.revengeBounty;
  const hadRw = !!(S.inRewindPhase || S.rewindTimer);
  if(hadLock) exitFivePipLockIn(!!silent);
  if(hadGhost) exitGhostDuel(!!silent);
  if(hadRev) exitRevengeBounty(!!silent);
  if(hadRw){
    if(silent) clearRewindState();
    else cancelRewindToFinish();
  }
  if(silent){
    S.sub = null;
    clearBoardComboFlash();
  }
  syncSubRunnerState();
  return hadLock || hadGhost || hadRev || hadRw;
}
function resolveBountyStartPly(line, pk, fallbackPly, lastUser){
  let sp = -1;
  if(pk && line && Array.isArray(line.keys)){
    const want = line.side === 'b' ? 1 : 0;
    for(let i = 0; i < line.keys.length; i++){
      if(line.keys[i] === pk && (i % 2 === want)){ sp = i; break; }
    }
    if(sp < 0) sp = line.keys.indexOf(pk);
  }
  if(sp < 0) sp = +fallbackPly || 0;
  return Math.max(0, Math.min(lastUser, sp));
}
function resolveBountyFromRun(b, nowMs){
  if(!b) return false;
  const ts = (typeof nowMs === 'number' && Number.isFinite(nowMs)) ? nowMs : Date.now();
  b.resolvedAt = ts;
  const rk = b.id || ((b.gameUuid && b.pk) ? (b.gameUuid + '|' + b.pk) : '');
  const sameBounty = x => {
    if(!x) return false;
    if(b.id && x.id && x.id === b.id) return true;
    const xk = x.id || ((x.gameUuid && x.pk) ? (x.gameUuid + '|' + x.pk) : '');
    return !!(rk && xk === rk);
  };
  if(typeof CC_SYNC !== 'undefined' && CC_SYNC){
    if(!Array.isArray(CC_SYNC.resolvedIds)) CC_SYNC.resolvedIds = [];
    if(rk && !CC_SYNC.resolvedIds.includes(rk)) CC_SYNC.resolvedIds.push(rk);
    if(CC_SYNC.resolvedIds.length > 200) CC_SYNC.resolvedIds = CC_SYNC.resolvedIds.slice(-200);
    if(Array.isArray(CC_SYNC.bounties)){
      CC_SYNC.bounties = CC_SYNC.bounties.filter(x => x && !sameBounty(x));
    }
    if(typeof saveCcSync === 'function') saveCcSync();
  }
  if(typeof GAME_SCAN !== 'undefined' && GAME_SCAN && Array.isArray(GAME_SCAN.bounties)){
    GAME_SCAN.bounties = GAME_SCAN.bounties.filter(x => x && !sameBounty(x));
  }
  if(typeof refreshGameScanAfterChange === 'function') refreshGameScanAfterChange();
  else if(typeof renderGameScan === 'function' && typeof GAME_SCAN !== 'undefined' && GAME_SCAN) renderGameScan();
  return true;
}
function recordRivalOutcome(kind, outcome){
  if(typeof RIVAL_REC === 'undefined' || !RIVAL_REC) return;
  const o = outcome || {};
  const now = (typeof o.nowMs === 'number' && Number.isFinite(o.nowMs)) ? o.nowMs : Date.now();
  RIVAL_REC.lastRivalTs = now;
  if(kind === 'duel'){
    if(o.tie){
      RIVAL_REC.duelD = (RIVAL_REC.duelD || 0) + 1;
    } else if(o.won){
      RIVAL_REC.duelW = (RIVAL_REC.duelW || 0) + 1;
      RIVAL_REC.duelStreak = (RIVAL_REC.duelStreak || 0) + 1;
      if(RIVAL_REC.duelStreak > (RIVAL_REC.duelBestStreak || 0)){
        RIVAL_REC.duelBestStreak = RIVAL_REC.duelStreak;
      }
    } else {
      RIVAL_REC.duelL = (RIVAL_REC.duelL || 0) + 1;
      RIVAL_REC.duelStreak = 0;
    }
  } else if(kind === 'seed'){
    const score = Math.max(0, Math.floor(o.score || 0));
    const ymd = o.ymd || localDayKey();
    if(score > (RIVAL_REC.seedBest || 0)) RIVAL_REC.seedBest = score;
    if(RIVAL_REC.seedLastYmd !== ymd){
      const prevYmd = (typeof prevStudyDayKey === 'function') ? prevStudyDayKey(now) : '';
      RIVAL_REC.seedStreak = (prevYmd && RIVAL_REC.seedLastYmd === prevYmd) ? ((RIVAL_REC.seedStreak || 0) + 1) : 1;
      RIVAL_REC.seedLastYmd = ymd;
    }
    RIVAL_REC.seedLastScore = score;
    if(typeof o.broScore === 'number' && Number.isFinite(o.broScore)){
      if(score > o.broScore) RIVAL_REC.seedW = (RIVAL_REC.seedW || 0) + 1;
      else if(score === o.broScore) RIVAL_REC.seedD = (RIVAL_REC.seedD || 0) + 1;
      else RIVAL_REC.seedL = (RIVAL_REC.seedL || 0) + 1;
    }
  } else if(kind === 'clash'){
    if(o.tie) RIVAL_REC.clashD = (RIVAL_REC.clashD || 0) + 1;
    else if(o.won) RIVAL_REC.clashW = (RIVAL_REC.clashW || 0) + 1;
    else RIVAL_REC.clashL = (RIVAL_REC.clashL || 0) + 1;
  }
  if(typeof saveRivalRec === 'function') saveRivalRec();
}

const userTurn=()=>{
  if(S.sandbox) return true;
  if(S.workout){
    if(S.workout.over || S.workout.msgTimerId || S.workout.transposePlaying) return false;
    if(S.workout.kind === 'planquiz'){
      return !!(S.line && !S.done && !S.graded && S.workout.cur && S.workout.cur.pqMode === 'arrow');
    }
    const endP = S.workout.endPly || (S.line ? S.line.moves.length : 0);
    return !!(S.line && !S.done && !S.graded && S.ply < endP && ((S.ply%2===0)?'w':'b')===S.line.side);
  }
  if(S.ply < S.autoTo) return false;
  if(S.mode==='blitz' && (!S.blitz.active || S.blitz.over)) return false;
  const effEnd = (S.line && typeof effectiveEndPly === 'function') ? effectiveEndPly(S.line, recOf(S.line)) : (S.line ? S.line.moves.length : 0);
  return S.line&&!S.done&&!S.graded&&S.ply<effEnd&&((S.ply%2===0)?'w':'b')===S.line.side;
};

function enqueueRetry(id){
  if(!id) return;
  if(!Array.isArray(S.retryQ)) S.retryQ = [];
  if(!S.retryQueuedAt || typeof S.retryQueuedAt !== 'object') S.retryQueuedAt = {};
  if(!S.retryQ.includes(id)) S.retryQ.push(id);
  S.retryQueuedAt[id] = S.runSeq || 0;
}
function dropRetry(id){
  if(Array.isArray(S.retryQ)) S.retryQ = S.retryQ.filter(x => x !== id);
  if(S.retryQueuedAt && typeof S.retryQueuedAt === 'object') delete S.retryQueuedAt[id];
}
function sharedPlies(a, b){
  if(!a || !b || !a.keys || !b.keys) return 0;
  const minLen = Math.min(a.keys.length, b.keys.length);
  let same = 0;
  while(same < minLen && a.keys[same] === b.keys[same]) same++;
  return same;
}
function isSisterLine(a, b){
  if(!a || !b || a.id === b.id || a.gid !== b.gid || !a.keys || !b.keys) return false;
  const minLen = Math.min(a.keys.length, b.keys.length);
  if(minLen < 6) return false;
  const same = sharedPlies(a, b);
  return (same / minLen) >= 0.70 || (a.bp > 0 && a.bp === b.bp && a.keys[a.bp] === b.keys[b.bp]);
}

function penalizeIfDirty(){
  if(isUngradedRun()) return;
  if(S.mode==='drill'&&S.line&&!S.graded&&!S.intro&&!S.extIntro&&!S.stageIntro&&(S.mistakes>0||S.usedHint)){
    if(S.spotOnly.has(S.line.id) && S.isFromRetry){
      S.spotOnly.delete(S.line.id); delete S.retryPly[S.line.id]; delete S.retryLeft[S.line.id];
      S.graded = true;
      return;
    }
    const nowP = Date.now();
    const linePause = (S.linePausedMs || 0) + (S.lineHiddenAt ? Math.max(0, nowP - S.lineHiddenAt) : 0);
    const elapsedSec = Math.max(1, Math.round((nowP - (S.lineT0 || nowP) - linePause) / 1000));
    const slowest = (S.moveTimes||[]).filter(t=>!t.afk && t.ply>=S.autoTo).sort((a,b)=>b.sec-a.sec)[0] || null;
    const effEnd = (typeof effectiveEndPly === 'function') ? effectiveEndPly(S.line, recOf(S.line)) : S.line.moves.length;
    const userPlies = getUserTurnPlies(S.line).filter(p => p < effEnd);
    const touched = new Set([...(S.plyMissed||[]), ...(S.plyHinted||[])]);
    if(!touched.size){ S.mistakes = 0; S.usedHint = false; return; }
    const reachedPlies = userPlies.filter(p => (p >= S.autoTo && p < S.ply) || touched.has(p) || (p < S.autoTo && typeof isAutoPos === 'function' && isAutoPos(S.line.keys && S.line.keys[p], nowP, S.line.moves && S.line.moves[p])));
    const remainingUserPlies = userPlies.filter(p => p >= S.ply && !touched.has(p)).length;
    const reachedCnt = Math.max(1, reachedPlies.length);
    const acc = reachedPlies.filter(p => !touched.has(p)).length / reachedCnt;
    const recBefore = recOf(S.line);
    const gr = evaluateDrillGrade(S.line, S.plyMissed, S.plyHinted, slowest, recBefore, ankiCfg(), {attemptedCount: Math.max(4, reachedPlies.length), endPly: effEnd, plyFailCnt: S.plyFailCnt, plyHintLevel: S.plyHintLevel});
    let effQ = gr.q;
    if(recBefore.state === 'review' && effQ === 'partial' && remainingUserPlies > 1) effQ = 'again';
    const stageIntroMissOnly = !!(recBefore.stageIntroFromPly > 0 && touched.size > 0 && [...touched].every(p => p >= recBefore.stageIntroFromPly));
    const r = gradeSRS(S.line, effQ, {fromRetry: S.isFromRetry, isHesitation: gr.isHesitation, zone: gr.zone, acc, abandoned: true, stageIntroMissOnly, inRunSandboxPeek: !!S.inRunSandboxPeek});
    S.graded = true;
    S.runSeq = (S.runSeq || 0) + 1;
    S.learnStreak = (r.before.state === 'learning' || !!r.before.extPending) ? ((S.learnStreak || 0) + 1) : 0;
    const revFlag = r.stageIntroRetry ? 'si' : (r.warmup ? 'w' : '');
    pushRevlog({ts:Date.now(), id:S.line.id, gid:S.line.gid, q:effQ, zone:gr.zone, st:r.before.state, ivl:r.ivl, S:r.S||0, D:r.D||5, sec:elapsedSec, maxSec:slowest?slowest.sec:0, mp:S.plyMissed?S.plyMissed.size:0, ...(gr.maxFail>=2?{gf:gr.maxFail}:{}), ...(revFlag?{flag:revFlag}:{}), abandoned:1});
    if(!gr.isHesitation){
      const cmP = computeCollapseMeta(S.plyMissed, S.plyHinted, S.plyHintLevel, reachedPlies.filter(p => !touched.has(p)).length, reachedCnt, S.line.id, nowP);
      applyPostMissRetryPolicy(S.line, effQ, r, [...touched], S.plyMissed ? S.plyMissed.size : 0, !!S.usedHint, cmP.isCollapse);
    }
    buildTabs(); buildSel();
  }
}
function computeCollapseMeta(missedSet, hintedSet, plyHintLevel, cleanCnt, totalUser, lineId, nowMs){
  const mp = missedSet ? missedSet.size : 0;
  const touched = new Set([...(missedSet || []), ...(hintedSet || [])]);
  const tCnt = touched.size;
  const acc = totalUser > 0 ? (cleanCnt / totalUser) : 1;
  let fullBlanks = 0;
  for(const p of touched){
    const hasLvl = !!(plyHintLevel && Object.prototype.hasOwnProperty.call(plyHintLevel, p) && plyHintLevel[p] !== undefined);
    if(hasLvl){
      if(plyHintLevel[p] >= 2) fullBlanks++;
    } else if(hintedSet && hintedSet.has(p)){
      fullBlanks++;
    }
  }
  const isCollapse = tCnt >= 4 || (tCnt >= 3 && acc < 0.75) || (totalUser >= 3 && acc <= 0.50) || (fullBlanks >= 2 && tCnt >= 2);
  let priorAgainToday = 0;
  if(isCollapse && lineId && typeof REVLOG !== 'undefined' && Array.isArray(REVLOG)){
    const t = nowMs || Date.now();
    const d0 = studyDayStart(t), d1 = nextStudyDayStart(t);
    for(let i = 0; i < REVLOG.length; i++){
      const e = REVLOG[i];
      if(e && e.id === lineId && e.q === 'again' && !e.abandoned && e.flag !== 'rc' && e.ts >= d0 && e.ts < d1){
        priorAgainToday++;
      }
    }
  }
  return { mp, acc, fullBlanks, isCollapse, repeatCollapseToday: isCollapse && priorAgainToday >= 1 };
}
function applyPostMissRetryPolicy(line, q, r, touchedPlies, mp, usedHint, isCollapse){
  if(!line || !r) return 'none';
  const id = line.id;
  const clearRetryMeta = () => {
    dropRetry(id);
    if(S.retryPly) delete S.retryPly[id];
    if(S.retryLeft) delete S.retryLeft[id];
    if(S.spotOnly && typeof S.spotOnly.delete === 'function') S.spotOnly.delete(id);
  };
  const setRetryAnchor = (L, firstSlip) => {
    if(!(typeof firstSlip === 'number' && firstSlip >= 0) || firstSlip <= 6){
      if(S.retryPly) delete S.retryPly[L.id];
      return;
    }
    const bp = L.bp || 0;
    S.retryPly[L.id] = (bp > 0 && firstSlip >= bp && firstSlip <= bp + 2) ? (bp + 1) : firstSlip;
  };
  const validTouched = Array.isArray(touchedPlies) ? touchedPlies.filter(p => typeof p === 'number' && p >= 0) : [];
  const firstTouch = validTouched.length ? Math.min(...validTouched) : -1;
  const futureKeptSched = !!(r.partialConfirm || r.tailGrad || r.provGrad || (q === 'partial' && r.early));
  const shortKeptSched = !!(r.stageIntroRetry || r.sameDayRepeat || (q === 'again' && r.early) || ((q === 'partial' || q === 'again') && r.warmup));
  if(shortKeptSched){
    clearRetryMeta();
    return 'none';
  }
  if(futureKeptSched){
    if(!S.isFromRetry && mp <= 1 && !usedHint){
      enqueueRetry(id);
      setRetryAnchor(line, firstTouch);
      S.spotOnly.add(id);
      S.retryLeft[id] = 1;
      return 'spot';
    }
    clearRetryMeta();
    return 'none';
  }
  if(!isCollapse && !S.isFromRetry){
    enqueueRetry(id);
    setRetryAnchor(line, firstTouch);
    S.spotOnly.delete(id);
    delete S.retryLeft[id];
    return 'retry';
  }
  clearRetryMeta();
  return 'collapse';
}
function snapshotRunUndo(kind, key){
  if(!S.runUndo || S.graded || S.mode!=='drill' || S.intro || S.extIntro || S.stageIntro || isUngradedRun() || !S.line) return;
  if(kind==='posM'){
    if(!S.runUndo.posM.has(key)) S.runUndo.posM.set(key, POS_M[key] ? JSON.parse(JSON.stringify(POS_M[key])) : null);
  } else if(kind==='posErr'){
    if(!S.runUndo.posErr.has(key)) S.runUndo.posErr.set(key, POS_ERR[key] ? JSON.parse(JSON.stringify(POS_ERR[key])) : null);
  } else if(kind==='pm'){
    const r = ST[S.line.id];
    const pk = String(key);
    if(!S.runUndo.pm.has(pk)){
      const v = (r && r.pm && Object.prototype.hasOwnProperty.call(r.pm, pk)) ? r.pm[pk] : null;
      S.runUndo.pm.set(pk, v);
    }
  }
}
function restoreUndoLinePm(lineId, pmMap, stExisted){
  if(!lineId || !pmMap || !pmMap.size) return false;
  const r = ST[lineId];
  if(!r) return false;
  pmMap.forEach((val, pk) => {
    if(val === null){ if(r.pm) delete r.pm[pk]; }
    else { r.pm = r.pm || {}; r.pm[pk] = val; }
  });
  if(r.pm && !Object.keys(r.pm).length) delete r.pm;
  if(!stExisted && (r.reps||0)===0 && !(r.lapses>0) && !r.seen && (!r.pm || !Object.keys(r.pm).length)){
    delete ST[lineId];
  }
  return true;
}
function rollbackRunUndo(){
  const u = S.runUndo;
  if(!u || S.graded) return;
  u.posM.forEach((val, key) => {
    if(val === null) delete POS_M[key];
    else POS_M[key] = val;
  });
  u.posErr.forEach((val, key) => {
    if(val === null) delete POS_ERR[key];
    else POS_ERR[key] = val;
  });
  const pmRestored = restoreUndoLinePm(u.lineId, u.pm, u.stExisted);
  if(u.addedTodayAuto && u.addedTodayAuto.size && S.todayNewAutoPks){
    u.addedTodayAuto.forEach(pk => S.todayNewAutoPks.delete(pk));
  }
  if(S.runNewAutoPks && typeof S.runNewAutoPks.clear === 'function') S.runNewAutoPks.clear();
  S.lineNewAuto = 0;
  if(u.posM.size) savePosM();
  if(u.posErr.size) savePosErr();
  if(pmRestored) save();
  S.runUndo = null;
}
function clearMisclickUndo(noRender){
  if(S.misclickTimer){ clearTimeout(S.misclickTimer); S.misclickTimer = 0; }
  const had = !!S.misclickSnap;
  S.misclickSnap = null;
  if(had && !noRender) render();
}
function isMisclickUndoActive(){
  return !!(S.misclickSnap && S.line && S.misclickSnap.lineId === S.line.id &&
    S.misclickSnap.ply === S.ply && Date.now() < S.misclickSnap.expiresAt &&
    !S.done && !S.sandbox && !S.workout && S.mode === 'drill');
}
function applyMisclickUndo(){
  if(!isMisclickUndoActive()) return;
  const sn = S.misclickSnap;
  clearMisclickUndo(true);
  disarmRestartConfirm(true);
  S.misclickUsed = true;
  S.mistakes = sn.prevMistakes;
  if(!sn.hadPlyMissed && S.plyMissed) S.plyMissed.delete(sn.ply);
  if(S.plyFailCnt){
    if(sn.prevFailCnt > 0) S.plyFailCnt[sn.ply] = sn.prevFailCnt;
    else delete S.plyFailCnt[sn.ply];
  }
  S.firstWrong = sn.prevFirstWrong;
  S.lastWrong = sn.prevLastWrong;
  S.tacDiff = '';
  S.hint = sn.prevHint;
  S.flash = -1;
  if(typeof sn.prevComboStreak === 'number') S.comboStreak = sn.prevComboStreak;
  clearBoardComboFlash();
  if(!sn.hadPlyTime && S.plyTimeRecorded){
    S.plyTimeRecorded.delete(sn.ply);
    if(Array.isArray(S.moveTimes) && S.moveTimes.length > sn.prevThinkLen){
      S.moveTimes.length = sn.prevThinkLen;
    }
  }
  if(sn.lineId){
    const r = ST[sn.lineId];
    if(r && (r.pm !== undefined || sn.prevPm !== undefined || !sn.prevStExisted)){
      let stChanged = false;
      if(sn.prevPm === undefined){
        if(r.pm && typeof r.pm === 'object' && !Array.isArray(r.pm)){
          if(Object.prototype.hasOwnProperty.call(r.pm, sn.ply)){ delete r.pm[sn.ply]; stChanged = true; }
        } else if(r.pm !== undefined){
          delete r.pm; stChanged = true;
        }
      } else {
        r.pm = (r.pm && typeof r.pm === 'object' && !Array.isArray(r.pm)) ? r.pm : {};
        r.pm[sn.ply] = sn.prevPm;
        stChanged = true;
      }
      if(r.pm && typeof r.pm === 'object' && !Array.isArray(r.pm) && !Object.keys(r.pm).length){
        delete r.pm; stChanged = true;
      }
      if(!sn.prevStExisted && (r.reps||0)===0 && !(r.lapses>0) && !r.seen && !r.pm){
        delete ST[sn.lineId]; stChanged = true;
      }
      if(stChanged) save();
    }
  }
  if(sn.pk){
    if(sn.prevPosErr === undefined) delete POS_ERR[sn.pk];
    else POS_ERR[sn.pk] = sn.prevPosErr;
    savePosErr();
    if(sn.prevPosM === undefined) delete POS_M[sn.pk];
    else POS_M[sn.pk] = sn.prevPosM;
    savePosM();
  }
  haptic(14);
  setMsg('↶ Misclick undone (0 undos left this line) — play your move.', 'info');
  render();
}

function disarmRestartConfirm(noRender){
  if(S.restartArmTimer){ clearTimeout(S.restartArmTimer); S.restartArmTimer = 0; }
  const wasArmed = !!(S.restartArmedUntil && S.restartArmedUntil > 0);
  S.restartArmedUntil = 0;
  S.restartArmedFull = false;
  if(wasArmed && !noRender) render();
}
function resetDrillTransientState(opts){
  dismissPromoModal();
  if(typeof cleanupDrag === 'function') cleanupDrag();
  cancelAutoNext();
  clearMisclickUndo(true);
  disarmRestartConfirm(true);
  clearBoardComboFlash();
  clearRewindState();
  S.altBranch = null;
  S.tacDiff = '';
  S.lastWrong = null;
  S.firstWrong = null;
  S.startReason = '';
  S.selSq = -1;
  S.flash = -1;
  S.hint = 0;
  S.usedHint = false;
  S.inRunSandboxPeek = false;
  S.mistakes = 0;
  S.plyMissed = new Set();
  S.plyHinted = new Set();
  S.plyFailCnt = {};
  S.plyHintLevel = {};
  S.moveTimes = [];
  S.plyTimeRecorded = new Set();
  S.moveT0 = 0;
  S.movePausedMs = 0;
  S.moveHiddenAt = 0;
  S.linePausedMs = 0;
  S.lineHiddenAt = 0;
  S.uiPauseOverride = false;
  S.runUndo = null;
  S.isFromRetry = false;
  S.ungradedReplay = false;
  S.spot = false;
  S.intro = false;
  S.extIntro = false;
  S.stageIntro = false;
  S.stageIntroEndPly = 0;
  S.stageFullOverride = false;
  deferredAdvanceFn = null;
  deferredAdvanceToken = -1;
  if(!(opts && opts.keepLesson)) S.lesson = null;
  if(opts && opts.clearRetries){
    S.retryQ = [];
    S.retryQueuedAt = {};
    S.retryPly = {};
    S.retryLeft = {};
    S.spotOnly = new Set();
  }
}
function firstUserPlyOf(){
  if(!S.line) return 0;
  const a = S.autoTo || 0;
  return ((a % 2 === 0 ? 'w' : 'b') !== S.line.side) ? (a + 1) : a;
}
function needsRestartConfirm(){
  if(S.workout || isSingleLineSubRunnerActive()) return false;
  if(!S.line || S.done || S.sandbox) return false;
  if(S.mode === 'blitz') return false;
  return (S.ply > firstUserPlyOf()) || (S.mistakes > 0) || !!S.usedHint;
}
function requestRestartLine(forceFull){
  if(!S.line || S.sandbox) return;
  if(S.workout){ restartWorkoutCard(); return; }
  if(S.ghostDuel){
    if(S.ghostDuel.clash){
      const cl = S.ghostDuel.clash;
      startHubClash(cl.isFreshCreate ? null : {
        matchedLines: cl.lines,
        allMatched: true,
        items: cl.broItems,
        totalSlips: cl.broTotalSlips,
        totalElapsedMs: cl.broTotalMs
      });
    } else {
      startGhostDuel(S.ghostDuel);
    }
    return;
  }
  if(!S.lockIn && S.lastFinish && S.lastFinish.mode === 'fivePip'){
    const prevTab = (typeof S.lastFinish.prevTab === 'number') ? S.lastFinish.prevTab : null;
    if(!startFivePipLockIn() && prevTab !== null && typeof TABS !== 'undefined' && Array.isArray(TABS) && TABS.length){
      S.tab = Math.max(0, Math.min(TABS.length - 1, prevTab));
      buildTabs(); buildSel(); startLine(true);
    }
    return;
  }
  if(S.lockIn && S.lockIn.active){
    const actLi = Array.isArray(S.lockIn.queue) ? (S.lockIn.queue[S.lockIn.idx] || null) : null;
    if(S.lockIn.timerId){ clearTimeout(S.lockIn.timerId); S.lockIn.timerId = 0; syncSubRunnerState(); }
    if(actLi && !actLi.graded){
      setMsg('', '');
      startLockInPip();
      setMsg('Restarted Lock-In pip.', 'info');
      render();
      return;
    }
    if(S.done){
      if(forceFull) S.forceFullOnce = true;
      S._keepUngradedReplay = true;
      setMsg('', '');
      startLine(false);
      setMsg('Practice replay (pip grade kept).', 'info');
      render();
      return;
    }
  }
  if(S.revengeBounty){ startRevengeBounty(S.revengeBounty); return; }
  if(S.inRewindPhase){ clearRewindState(); S._keepUngradedReplay = true; startLine(false); return; }
  if(S.spotDrill && S.done){ startLine(true); return; }
  const now = Date.now();
  const isArmed = !!(S.restartArmedUntil && now < S.restartArmedUntil);
  if(needsRestartConfirm() && !isArmed){
    S.restartArmedUntil = now + 3200;
    S.restartArmedFull = !!forceFull;
    if(S.restartArmTimer) clearTimeout(S.restartArmTimer);
    S.restartArmTimer = setTimeout(()=>{
      S.restartArmTimer = 0;
      S.restartArmedUntil = 0;
      S.restartArmedFull = false;
      render();
    }, 3200);
    haptic(12);
    const willCommitMiss = S.mode==='drill' && !S.graded && !S.ungradedReplay && !S.spotDrill && !S.intro && !S.extIntro && !S.stageIntro && (S.mistakes > 0 || S.usedHint);
    const willCommitSpotMiss = S.spotDrill && !S.done && (S.mistakes > 0 || S.usedHint);
    setMsg(
      willCommitMiss
        ? '↺ Tap Confirm? again to log this miss & replay from move 1 (ungraded).'
        : (willCommitSpotMiss
          ? '↺ Tap Confirm? again to log this spot miss & re-queue it 3 spots ahead.'
          : '↺ Tap Confirm? again within 3s to restart this line.'),
      'info'
    );
    render();
    return;
  }
  const useFull = !!(forceFull || S.restartArmedFull);
  disarmRestartConfirm(true);
  clearMisclickUndo(true);

  const isDirtySpot = S.spotDrill && !S.done && (S.mistakes > 0 || S.usedHint);
  if(isDirtySpot){
    if(S.spotCur){
      const pkSpot = S.spotCur.key || (S.line && S.line.keys && typeof S.spotCur.ply === 'number' ? S.line.keys[S.spotCur.ply] : '');
      const missedSpotAlready = !!(S.mistakes > 0 && S.plyMissed && S.plyMissed.has(S.spotCur.ply));
      if(S.usedHint && !missedSpotAlready && pkSpot){
        const nowSpot = Date.now();
        const pe = POS_ERR[pkSpot] || (POS_ERR[pkSpot] = {streak:0, lastOk:0, moves:{}});
        pe.streak = 0;
        pe.moves = (pe.moves && typeof pe.moves === 'object' && !Array.isArray(pe.moves)) ? pe.moves : {};
        const hm = pe.moves['(hint)'] || (pe.moves['(hint)'] = {cnt:0, last:0, first:nowSpot});
        hm.cnt = (hm.cnt || 0) + 1;
        hm.last = nowSpot;
        if(!hm.first) hm.first = nowSpot;
        savePosErr();
      }
      S.spotQueue.splice(Math.min(3, S.spotQueue.length), 0, S.spotCur);
    }
    setMsg('', '');
    startLine(true);
    setMsg('Missed — re-queued 3 spots ahead.', 'bad');
    render();
    return;
  }

  const inGradedDrill = S.mode==='drill' && !S.spotDrill && !S.intro && !S.extIntro && !S.stageIntro;
  const isDirtyUnfinished = inGradedDrill && !S.done && !S.graded && !S.ungradedReplay && (S.mistakes > 0 || S.usedHint);
  const isAlreadyGradedOrReplay = inGradedDrill && (S.graded || S.ungradedReplay);

  if(isDirtyUnfinished){
    penalizeIfDirty();
    if(S.graded){
      const actLock = (S.lockIn && S.lockIn.active && Array.isArray(S.lockIn.queue)) ? (S.lockIn.queue[S.lockIn.idx] || null) : null;
      if(actLock && actLock.graded) actLock.penalized = true;
      S.forceFullOnce = true;
      S._keepUngradedReplay = true;
      setMsg('', '');
      startLine(false);
      setMsg('↺ Miss logged to FSRS — replaying from move 1 for practice (ungraded).', 'info');
      render();
      return;
    }
    if(useFull) S.forceFullOnce = true;
    setMsg('', '');
    startLine(false);
    setMsg(useFull ? 'Restarted line from move 1.' : 'Restarted line.', '');
    render();
    return;
  }

  if(isAlreadyGradedOrReplay){
    if(useFull) S.forceFullOnce = true;
    S._keepUngradedReplay = true;
    setMsg('', '');
    startLine(false);
    setMsg('↺ Practice replay (already graded this session).', 'info');
    render();
    return;
  }

  let carriedTimes = null;
  if(inGradedDrill && !S.done && S.ply > firstUserPlyOf()){
    if(typeof recordMoveThinkTime === 'function') recordMoveThinkTime(S.ply);
    carriedTimes = (S.moveTimes || []).map(t => ({...t}));
    rollbackRunUndo();
  }
  if(useFull) S.forceFullOnce = true;
  setMsg('', '');
  startLine(false);
  if(carriedTimes && carriedTimes.length){
    S.moveTimes = carriedTimes;
  }
}

function checkWrongMoveInSandbox(wrong){
  if(!wrong || !S.line) return;
  clearMisclickUndo(true);
  disarmRestartConfirm(true);
  enterSandbox(false, { pos: wrong.pos, ply: wrong.ply, playMove: wrong.move, msg: '🔍 Checking ' + fmtPlySan(S.line, wrong.ply).replace(S.line.sans[wrong.ply], wrong.badSan) + ' vs rep ' + wrong.expectedSan + ' — Undo to compare or ✕ Exit to resume.' });
}
function setMsg(t,c){S.msg=t;S.msgCls=c||'';}


function cancelBlitzRun(){
  dismissPromoModal();
  stopBlitzTimer();
  clearRewindState();
  clearBoardComboFlash();
  S.token++;
  S.isFromRetry = false;
  S.comboStreak = 0;
  S.blitz.active=false;
  S.blitz.over=false;
  S.blitz.isDailySeed=false;
  S.blitz.dailyYmd='';
  S.blitz.broScore=null;
  S.blitz.seedDeck=null;
  S.blitz.seedIdx=0;
  S.blitz.cardResults=[];
  if($('blitzOver')) $('blitzOver').style.display='none';
}

// ======================= BLITZ SURVIVAL =======================
function stopBlitzTimer(){
  if(S.blitz.timerId){ clearInterval(S.blitz.timerId); S.blitz.timerId=null; }
}
function blitzPoolLines(){
  if(S.blitz.isDailySeed && Array.isArray(S.blitz.seedDeck) && S.blitz.seedDeck.length){
    return S.blitz.seedDeck;
  }
  const base = tabLines(S.tab).filter(l=>tierOf(l)!=='off');
  let pool = base;
  if(S.blitz.pool==='learned'){
    const lrn = base.filter(l=>recOf(l).reps>0);
    if(lrn.length>=3) pool=lrn;
  } else if(S.blitz.pool==='active'){
    const act = ALL.filter(isQueueLine);
    if(act.length) pool = act;
  } else if(S.blitz.pool==='traps'){
    const tr = ALL.filter(l=>isActiveLine(l) && (tierOf(l)==='trap'||tierOf(l)==='extra'));
    if(tr.length) pool = tr;
  } else if(S.blitz.pool==='all'){
    const act = ALL.filter(l=>isActiveLine(l) && tierOf(l)!=='off');
    if(act.length) pool = act;
  } else if(S.blitz.pool==='daily_seed' && typeof buildDailySeededBlitzDeck === 'function'){
    const deck = buildDailySeededBlitzDeck(S.blitz.dailyYmd || localDayKey());
    if(deck.length) pool = deck;
  }
  return pool;
}
function pickBlitzLine(){
  if(S.blitz.isDailySeed && Array.isArray(S.blitz.seedDeck) && S.blitz.seedDeck.length){
    const chosen = S.blitz.seedDeck[S.blitz.seedIdx % S.blitz.seedDeck.length];
    S.blitz.seedIdx++;
    return chosen;
  }
  const pool = blitzPoolLines();
  if(!pool.length) return null;
  let fresh = pool.filter(l=>!S.blitz.usedIds.has(l.id) && l.id!==S.lastId);
  if(!fresh.length){ S.blitz.usedIds.clear(); fresh=pool.filter(l=>l.id!==S.lastId); }
  if(!fresh.length) fresh=pool;
  const chosen=fresh[Math.floor(Math.random()*fresh.length)];
  S.blitz.usedIds.add(chosen.id);
  return chosen;
}
function startBlitzRun(dailyOpts){
  const prevLine = S.workout ? S.workout.prevLine : S.line;
  if(S.workout) exitWorkout(true);
  if(S.lockIn) exitFivePipLockIn(true);
  if(S.ghostDuel) exitGhostDuel(true);
  if(S.revengeBounty) exitRevengeBounty(true);
  clearRewindState();
  exitSandbox(true);
  stopBlitzTimer();
  S.isFromRetry = false;
  S.comboStreak = 0;
  const rawPool = (dailyOpts && dailyOpts.dailySeed) ? 'daily_seed' : $('bhPool').value;
  const isDailySeed = rawPool === 'daily_seed';
  const dur = isDailySeed ? 60 : +$('bhDur').value;
  if(isDailySeed && $('bhDur')) $('bhDur').value = '60';
  if(isDailySeed && $('bhPool')) $('bhPool').value = 'daily_seed';
  const dailyYmd = isDailySeed ? ((dailyOpts && dailyOpts.ymd) || localDayKey()) : '';
  const broScore = (isDailySeed && dailyOpts && typeof dailyOpts.broScore === 'number' && Number.isFinite(dailyOpts.broScore)) ? Math.floor(dailyOpts.broScore) : null;
  const seedDeck = (isDailySeed && typeof buildDailySeededBlitzDeck === 'function') ? buildDailySeededBlitzDeck(dailyYmd) : null;
  const base=tabLines(S.tab).filter(l=>tierOf(l)!=='off');
  const lrnCnt=base.filter(l=>recOf(l).reps>0).length;
  Object.assign(S.blitz, {
    active:true, over:false, lives:3, score:0, streak:0, maxStreak:0,
    dur, timeLeft:dur, pool:rawPool, missed:[], usedIds:new Set(), lineMistake:false,
    isDailySeed, dailyYmd, broScore, seedDeck, seedIdx:0, cardResults:[]
  });
  const nextL=pickBlitzLine();
  if(!nextL){
    cancelBlitzRun();
    S.line = prevLine || null;
    setMsg('No lines available for Blitz in this tab/pool.','info');
    render(); return;
  }
  $('blitzOver').style.display='none';
  if(dur>0){
    S.blitz.timerId=setInterval(()=>{
      if(!S.blitz.active || S.blitz.over){ stopBlitzTimer(); return; }
      if((typeof isDrillUiPaused === 'function' && isDrillUiPaused()) || (typeof document !== 'undefined' && document.visibilityState === 'hidden')) return;
      S.blitz.timeLeft--;
      updateBlitzHud();
      if(S.blitz.timeLeft<=0) endBlitzRun('⏱️ Time up!');
    }, 1000);
  }
  const note = isDailySeed
    ? (' Daily Bro Seed ' + dailyYmd + (broScore !== null ? (' (beat ' + broScore + ')') : ''))
    : ((rawPool==='learned' && lrnCnt<3) ? ' (<3 learned in tab, using all lines)' : '');
  setMsg('⚡ Go!'+note,'info');
  S.line=nextL;
  startLine(false);
}
function endBlitzRun(reason){
  dismissPromoModal();
  stopBlitzTimer();
  const wasDailySeed = !!S.blitz.isDailySeed;
  const dailyYmd = S.blitz.dailyYmd || localDayKey();
  const broScore = S.blitz.broScore;
  const cardResults = Array.isArray(S.blitz.cardResults) ? S.blitz.cardResults.slice() : [];
  S.blitz.active=false;
  S.blitz.over=true;
  S.token++;
  S.comboStreak = 0;
  clearBoardComboFlash();
  beep('bad'); haptic([30,25,30]);
  if(!wasDailySeed){
    if(S.blitz.score>BLITZ_REC.bestScore) BLITZ_REC.bestScore=S.blitz.score;
    if(S.blitz.maxStreak>BLITZ_REC.bestStreak) BLITZ_REC.bestStreak=S.blitz.maxStreak;
    saveBlitz();
  } else {
    recordRivalOutcome('seed', { score: S.blitz.score, ymd: dailyYmd, broScore, nowMs: Date.now() });
  }
  setMsg(reason+' Final score: '+S.blitz.score,'bad');
  const box=$('blitzOver');
  box.style.display='block';
  let seedHtml = '';
  if(wasDailySeed && typeof buildDailyBlitzShareReceipt === 'function'){
    const receipt = buildDailyBlitzShareReceipt({
      ymd: dailyYmd,
      score: S.blitz.score,
      maxStreak: S.blitz.maxStreak,
      results: cardResults
    });
    const outcome = broScore !== null
      ? (S.blitz.score > broScore ? ('🏆 Beat Bro (' + S.blitz.score + ' vs ' + broScore + ')!') : (S.blitz.score === broScore ? ('🤝 Tied Bro (' + S.blitz.score + ')') : ('Bro leads (' + S.blitz.score + ' vs ' + broScore + ')')))
      : '';
    const rTag = (typeof RIVAL_REC !== 'undefined' && RIVAL_REC)
      ? ('Seed PB ' + (RIVAL_REC.seedBest || 0) + ' · Streak ' + (RIVAL_REC.seedStreak || 0) + 'd · vs Bro ' + (RIVAL_REC.seedW || 0) + '-' + (RIVAL_REC.seedL || 0) + '-' + (RIVAL_REC.seedD || 0))
      : '';
    seedHtml = (outcome ? ('<div style="font-size:12.5px;color:var(--ok);margin-top:4px;font-weight:700">'+escHtml(outcome)+'</div>') : '') +
      (rTag ? ('<div style="font-size:11px;color:var(--mute);margin-top:2px">'+escHtml(rTag)+'</div>') : '') +
      '<pre class="bh-rcpt" id="bhSeedReceipt">'+escHtml(receipt)+'</pre>' +
      '<div class="drow" style="margin-top:6px"><button id="bhShareSeedBtn" type="button" class="go">📤 Copy Bro Challenge</button><span id="bhShareTip" class="bh-copy-tip" role="status" aria-live="polite"></span></div>';
  }
  let missHtml = S.blitz.missed.length
    ? '<div style="font-size:12px;color:var(--mute);margin-top:6px"><b>Missed lines (tap to review):</b></div><div class="missed-list">' +
      S.blitz.missed.map((l,i)=>`<div class="missed-item"><span>${tag(l)}${escHtml(l.group)} · <b>${escHtml(l.n)}</b></span><button data-mi="${i}">📖 Learn</button></div>`).join('') + '</div>'
    : '<div style="font-size:12.5px;color:var(--ok);margin-top:4px">🔥 Zero mistakes!</div>';
  box.innerHTML = `<div style="font-size:13.5px"><b>${escHtml(reason)}</b> Score: <b>${S.blitz.score}</b> · Best streak: <b>${S.blitz.maxStreak}</b></div>` + seedHtml + missHtml;
  const shareBtn = $('bhShareSeedBtn');
  if(shareBtn){
    let shareTipTimer = 0;
    shareBtn.onclick = async () => {
      const rcEl = $('bhSeedReceipt');
      const txt = rcEl ? rcEl.textContent : '';
      const ok = (typeof shareGhostCodeToClipboard === 'function') ? await shareGhostCodeToClipboard('OR_BLITZ', txt) : false;
      const tip = $('bhShareTip');
      if(shareTipTimer) clearTimeout(shareTipTimer);
      if(tip) tip.textContent = ok ? 'Copied!' : 'Copy failed';
      shareTipTimer = setTimeout(()=>{ if($('bhShareTip')) $('bhShareTip').textContent = ''; }, 1800);
    };
  }
  box.querySelectorAll('button[data-mi]').forEach(btn=>{
    btn.onclick=()=>{
      const l=S.blitz.missed[+btn.dataset.mi];
      if(!l) return;
      openLineInLearn(l, l.moves.length);
    };
  });
  render();
}
function fmtBlitzTime(sec){
  if(sec<60) return sec+'s';
  const m=Math.floor(sec/60), s=sec%60;
  return m+':'+String(s).padStart(2,'0');
}
function updateBlitzHud(){
  if(S.blitz.isDailySeed){
    $('bhLives').textContent = '⚔️ Seed';
    $('bhScore').textContent = S.blitz.broScore !== null
      ? ('Bro: ' + S.blitz.broScore + ' · You: ' + S.blitz.score)
      : ('Daily: ' + S.blitz.score);
  } else {
    $('bhLives').textContent = S.blitz.dur===-1 ? '∞' : ('❤️'.repeat(Math.max(0,S.blitz.lives)) + '🖤'.repeat(Math.max(0,3-S.blitz.lives)));
    $('bhScore').textContent = 'Score: ' + S.blitz.score;
  }
  $('bhStreak').textContent = '🔥 ' + S.blitz.streak;
  const tm=$('bhTime');
  if(S.blitz.dur<=0){ tm.textContent='∞'; tm.className='bh-time'; }
  else { tm.textContent=fmtBlitzTime(S.blitz.timeLeft); tm.className='bh-time'+(S.blitz.timeLeft<=15&&S.blitz.active?' low':''); }
  $('bhStartBtn').textContent = S.blitz.active ? '↺ Restart Run' : '▶ Start Run';
  $('bhBest').textContent = S.blitz.isDailySeed ? (S.blitz.dailyYmd || '') : ('Best: '+BLITZ_REC.bestScore+' (🔥'+BLITZ_REC.bestStreak+')');
}

// ======================= DRILL / LEARN / SPOT DRILL CORE =======================
function weakScore(l){
  const r=recOf(l), now=Date.now();
  let posW=0;
  if(l.keys){
    const wantTurn = l.side==='w' ? 0 : 1;
    for(let k=wantTurn; k<l.sans.length; k+=2){
      const st = posErrStatus(POS_ERR[l.keys[k]], now);
      if(st && st.weight>0) posW += st.weight;
    }
  }
  return Math.min(6, r.lapses||0)*2 + posW*3 + Math.max(0, (r.D||5) - 4)*0.8;
}
function buildSpotQueue(scopeOpt){
  const now = Date.now(), seen = new Set(), items = [];
  if(scopeOpt === 'live' || scopeOpt === 'live+hes'){
    const resolveLiveTarget = (entry) => {
      const pk = entry.pk || (entry.line && entry.line.keys && entry.line.keys[entry.k]) || '';
      const cands = [];
      if(entry.line) cands.push(entry.line);
      if(Array.isArray(entry.lines)) entry.lines.forEach(xl => { if(xl && xl !== entry.line) cands.push(xl); });
      for(let i = 0; i < cands.length; i++){
        const l = cands[i];
        if(!l || !Array.isArray(l.moves)) continue;
        if(Array.isArray(l.keys) && pk){
          if(typeof entry.k === 'number' && entry.k >= 0 && entry.k < l.keys.length && l.keys[entry.k] === pk) return { line: l, ply: entry.k, pk };
          const idx = l.keys.indexOf(pk);
          if(idx >= 0 && idx < l.moves.length) return { line: l, ply: idx, pk };
        }
      }
      if(entry.line && Array.isArray(entry.line.moves) && typeof entry.k === 'number' && entry.k >= 0 && entry.k < entry.line.moves.length){
        return { line: entry.line, ply: entry.k, pk };
      }
      return null;
    };
    if(GAME_SCAN && GAME_SCAN.lapses && GAME_SCAN.lapses.size){
      GAME_SCAN.lapses.forEach(e=>{
        if(!e || e.resolved) return;
        const tgt = resolveLiveTarget(e);
        if(!tgt) return;
        const dk = tgt.pk || (tgt.line.id + ':' + tgt.ply);
        if(seen.has(dk)) return;
        seen.add(dk);
        items.push({ line: tgt.line, ply: tgt.ply, key: tgt.pk, weight: 10 + (e.count || 1) * 2, live: true });
      });
    }
    const incHes = (scopeOpt === 'live+hes') || (scopeOpt === 'live' && S.gmFilter && S.gmFilter.spotIncludeHes);
    if(incHes && GAME_SCAN && GAME_SCAN.hesitations && GAME_SCAN.hesitations.size){
      GAME_SCAN.hesitations.forEach(h=>{
        if(!h || h.resolved) return;
        const tgt = resolveLiveTarget(h);
        if(!tgt) return;
        const dk = tgt.pk || (tgt.line.id + ':' + tgt.ply);
        if(seen.has(dk)) return;
        seen.add(dk);
        items.push({ line: tgt.line, ply: tgt.ply, key: tgt.pk, weight: 5 + (h.count || 1), live: true, hes: true });
      });
    }
    items.sort((a,b)=>b.weight - a.weight);
    return { items: items.slice(0, 10), totalAvail: items.length, scopeLabel: 'Live Mistakes' };
  }
  const tb = TABS[S.tab];
  const useAll = (scopeOpt === 'all') || (!scopeOpt && (!tb || tb.isDueTab || S.tab === TABS.length - 1));
  const rawPool = useAll ? ALL.filter(l=>isActiveLine(l) && tierOf(l)!=='off') : (tb ? tb.lines.filter(l=>tierOf(l)!=='off') : ALL.filter(isActiveLine));
  const pool = rawPool.slice().sort((a,b)=>(tierOf(a)==='core'?0:1)-(tierOf(b)==='core'?0:1));
  pool.forEach(l=>{
    if(!l.keys) return;
    const wt = l.side==='w' ? 0 : 1;
    for(let k=wt; k<l.sans.length; k+=2){
      const pk = l.keys[k];
      if(!pk || seen.has(pk)) continue;
      if(typeof isNonCorePosConflict === 'function' && isNonCorePosConflict(l, pk, l.moves && l.moves[k])) continue;
      const st = posErrStatus(POS_ERR[pk], now);
      if(st && st.tier !== 'fixed'){
        seen.add(pk);
        const fan = (typeof spotPosFanout === 'function') ? spotPosFanout(l.side, pk) : 1;
        const wFan = st.weight * (1 + Math.log2(Math.max(1, fan)));
        items.push({line:l, ply:k, key:pk, weight:wFan});
      }
    }
  });
  items.sort((a,b)=>b.weight - a.weight);
  return { items: items.slice(0, 10), totalAvail: items.length, scopeLabel: useAll ? 'All' : (tb ? tb.name : 'Tab') };
}
function exitSpotDrill(){
  dismissPromoModal();
  if(!S.spotDrill) return;
  S.spotDrill = false; S.spotQueue = []; S.spotCur = null; S.spotAvail = 0; S.spotScopeLabel = '';
}
function toggleSpotDrill(forceOn, scopeOpt){
  const turnOn = (forceOn !== undefined) ? forceOn : !S.spotDrill;
  if(!turnOn){
    S.spotDrill = false; S.spotQueue = []; S.spotCur = null; S.spotAvail = 0; S.spotScopeLabel = '';
    setMsg('Exited Spot Drill.',''); startLine(true); return;
  }
  const res = buildSpotQueue(scopeOpt);
  if(!res.items.length){
    const emptyMsg = (scopeOpt === 'live' || scopeOpt === 'live+hes')
      ? '🎉 No live-game mistakes to spot drill!'
      : ('🎉 No unresolved wrong moves' + (res.scopeLabel === 'All' ? '' : (' in ' + res.scopeLabel)) + '!');
    if(S.workout){
      if(typeof showToast === 'function') showToast(emptyMsg, 2600);
      return;
    }
    setMsg(emptyMsg, 'ok');
    render(); return;
  }
  if(S.workout) exitWorkout(true);
  penalizeIfDirty();
  if(typeof exitActiveSubRunner === 'function') exitActiveSubRunner(true);
  exitSandbox(true); cancelBlitzRun();
  S.mode = 'drill';
  document.querySelectorAll('#modeSeg button').forEach(x=>{ x.classList.toggle('on', x.dataset.mode==='drill'); x.classList.remove('blitz-on'); });
  S.spotDrill = true; S.spotQueue = res.items; S.spotTotal = res.items.length; S.spotAvail = res.totalAvail; S.spotScopeLabel = res.scopeLabel; S.spotCleared = 0; S.spotCur = null;
  startLine(true);
}
function retryScopeLines(t){
  if(TABS[t] && TABS[t].isDueTab){
    const q = ALL.filter(l=>isQueueLine(l) && passStruct(l) && passSubtree(l));
    if(q.length) return q;
    const sub = S.subtreeFilter ? ALL.filter(l=>isActiveLine(l) && tierOf(l)!=='off' && passSubtree(l)) : [];
    return sub.length ? sub : ALL.filter(l=>isActiveLine(l) && tierOf(l)!=='off');
  }
  return tabLines(t);
}
function tabLocalNewCap(tabIdx, now){
  const tb = TABS[tabIdx], t = now || Date.now();
  const isDueTab = !!(tb && tb.isDueTab);
  const baseNewCap = getDailyNewCap();
  const globalCap = (typeof effectiveNewCap === 'function') ? effectiveNewCap(t) : (baseNewCap + getTodayNewBonus(t));
  if(isDueTab) return globalCap;
  const lines = tabLines(tabIdx);
  const tabDueRev = lines.filter(l=>!isNew(l) && isDue(l,t)).length;
  const tabCap = (tabDueRev > 30 ? 0 : (tabDueRev > 15 ? Math.ceil(baseNewCap/2) : baseNewCap)) + getTodayNewBonus(t);
  return Math.min(globalCap, tabCap);
}
function learningWorkingSet(lines, now, limit){
  const lim = limit || 6;
  const activeLearn = lines.filter(l=>!isNew(l) && isNewLearning(recOf(l)));
  const dueLearn = activeLearn.filter(l=>isDue(l, now));
  const bucketOf = r => {
    if((r.step||0) > 0 || (r.partialRun||0) > 0) return 0;
    if((r.learnTs > 0 && (now - r.learnTs) >= 2 * DAY) || (r.due > 0 && (now - r.due) >= 1.5 * DAY)) return 1;
    return 2;
  };
  const ranked = dueLearn.slice().sort((a,b)=>{
    const ra = recOf(a), rb = recOf(b);
    const pa = bucketOf(ra), pb = bucketOf(rb);
    if(pa !== pb) return pa - pb;
    if(pa === 1){
      const ta = ra.learnTs || ra.due || 0, tb = rb.learnTs || rb.due || 0;
      if(ta !== tb) return ta - tb;
    }
    const da = (ra.D || 5), db = (rb.D || 5);
    if(Math.abs(da - db) > 0.001) return da - db;
    const la = (ra.lapses || 0), lb = (rb.lapses || 0);
    if(la !== lb) return la - lb;
    if((ra.due || 0) !== (rb.due || 0)) return (ra.due || 0) - (rb.due || 0);
    return String(a.id).localeCompare(String(b.id));
  });
  let picked;
  if(ranked.length <= lim){
    picked = ranked;
  } else {
    const accepted = [];
    const deferred = [];
    const hasSisFn = (typeof isSisterLine === 'function');
    for(let i = 0; i < ranked.length; i++){
      const cand = ranked[i];
      if(accepted.length < lim && (!hasSisFn || !accepted.some(ex => isSisterLine(cand, ex)))){
        accepted.push(cand);
      } else {
        deferred.push(cand);
      }
    }
    for(let i = 0; i < deferred.length && accepted.length < Math.min(2, lim); i++){
      accepted.push(deferred[i]);
    }
    picked = accepted;
  }
  const wsIds = new Set(picked.map(l=>l.id));
  return { wsIds, totalDueLearn: dueLearn.length, wsDueLearn: picked };
}
function newLinePlyFanout(l, ply){
  if(!l || !l.keys || ply < 0 || ply >= l.keys.length) return 1;
  const pk = l.keys[ply];
  if(!pk) return 1;
  if(typeof POS_LINES !== 'undefined' && POS_LINES && POS_LINES[pk]){
    return POS_LINES[pk].size || 1;
  }
  const active = typeof isActiveLine === 'function' ? isActiveLine(l) : true;
  const idxRoot = active
    ? (typeof ACTIVE_POS_INDEX !== 'undefined' ? ACTIVE_POS_INDEX : null)
    : (typeof ALL_POS_INDEX !== 'undefined' ? ALL_POS_INDEX : null);
  const idx = idxRoot && idxRoot[l.side];
  if(!idx) return (typeof hubFanout === 'function' ? Math.max(1, hubFanout(l, ply)) : 1);
  const arr = idx.get(pk);
  if(!arr) return 1;
  const ids = new Set();
  const isCore = typeof tierOf === 'function' ? tierOf(l) === 'core' : true;
  for(let i = 0; i < arr.length; i++){
    const lines = arr[i].lines || [];
    for(let j = 0; j < lines.length; j++){
      const xl = lines[j].l;
      if(!xl) continue;
      if(active){
        if(isActiveLine(xl) && (!isCore || tierOf(xl) === 'core')) ids.add(xl.id);
      } else {
        if(xl.gid === l.gid && (!isCore || tierOf(xl) === 'core')) ids.add(xl.id);
      }
    }
  }
  return Math.max(1, ids.size);
}
function scoreNewLineInGid(l, now){
  const t = now || Date.now();
  const hit = (typeof GAME_SCAN !== 'undefined' && GAME_SCAN && GAME_SCAN.unseenByLineId)
    ? (GAME_SCAN.unseenByLineId.get(l.id) || null)
    : null;
  const wt = l.side === 'w' ? 0 : 1;
  const len = (l.moves && l.moves.length) || 0;
  let firstUnmasteredPly = len;
  if(l.keys && l.moves){
    for(let k = wt; k < len; k += 2){
      if(!isAutoPos(l.keys[k], t, l.moves[k])){
        firstUnmasteredPly = k;
        break;
      }
    }
  }
  let fanSum = 0;
  const startK = firstUnmasteredPly < len ? firstUnmasteredPly : wt;
  let steps = 0;
  for(let k = startK; k < len && steps < 4; k += 2, steps++){
    fanSum += Math.max(0, newLinePlyFanout(l, k) - 1);
  }
  return {
    hit,
    urgent: !!(hit && hit.urgent),
    hitScore: hit ? (+hit.score || 0) : 0,
    firstUnmasteredPly,
    hubFanout: fanSum,
    len
  };
}
function compareNewLines(a, b, now, scoreCache){
  const sa = (scoreCache && scoreCache.get(a.id)) || scoreNewLineInGid(a, now);
  const sb = (scoreCache && scoreCache.get(b.id)) || scoreNewLineInGid(b, now);
  if(sa.urgent !== sb.urgent) return sa.urgent ? -1 : 1;
  if(sa.urgent && sb.urgent){
    if(Math.abs(sb.hitScore - sa.hitScore) > 1e-6) return sb.hitScore - sa.hitScore;
    if(sa.len !== sb.len) return sa.len - sb.len;
    return String(a.id).localeCompare(String(b.id));
  }
  if(sa.firstUnmasteredPly !== sb.firstUnmasteredPly) return sa.firstUnmasteredPly - sb.firstUnmasteredPly;
  if(sb.hubFanout !== sa.hubFanout) return sb.hubFanout - sa.hubFanout;
  const ha = sa.hit ? 1 : 0, hb = sb.hit ? 1 : 0;
  if(hb !== ha) return hb - ha;
  if(sa.len !== sb.len) return sa.len - sb.len;
  return String(a.id).localeCompare(String(b.id));
}
function ensureNewRot(){
  if(!S.newRot || typeof S.newRot !== 'object'){
    S.newRot = { lastSide: '', focusStreak: { w: 0, b: 0 }, recentNewGids: [], lastLineId: '' };
  }
  if(!S.newRot.focusStreak || typeof S.newRot.focusStreak !== 'object'){
    S.newRot.focusStreak = { w: 0, b: 0 };
  }
  if(!Array.isArray(S.newRot.recentNewGids)){
    S.newRot.recentNewGids = [];
  }
  return S.newRot;
}
function noteNewLineRotation(line){
  if(!line || !line.id) return;
  const nr = ensureNewRot();
  const side = line.side === 'b' ? 'b' : 'w';
  const isFocused = Array.isArray(S.focusGids) && S.focusGids.includes(line.gid);
  const cur = nr.focusStreak[side] || 0;
  nr.lastLineId = line.id;
  nr.lastSide = side;
  nr.focusStreak[side] = isFocused ? Math.min(2, cur + 1) : 0;
  if(line.gid){
    if(!S.lastNewByGid || typeof S.lastNewByGid !== 'object') S.lastNewByGid = {};
    S.lastNewByGid[line.gid] = line.id;
    nr.recentNewGids = [line.gid].concat(nr.recentNewGids.filter(g => g !== line.gid)).slice(0, 32);
  }
  if(typeof savePrefs === 'function') savePrefs();
}
function pickNewLine(newPool, isMixed, now){
  if(!newPool || !newPool.length) return null;
  const t = now || Date.now();
  const scoreCache = new Map();
  for(let i = 0; i < newPool.length; i++){
    const l = newPool[i];
    scoreCache.set(l.id, scoreNewLineInGid(l, t));
  }
  const byGid = new Map();
  for(let i = 0; i < newPool.length; i++){
    const l = newPool[i];
    const gid = l.gid || '';
    if(!byGid.has(gid)) byGid.set(gid, []);
    byGid.get(gid).push(l);
  }
  byGid.forEach(arr => arr.sort((a, b) => compareNewLines(a, b, t, scoreCache)));
  const pickDiverseInGid = (arr, gid) => {
    if(!arr || !arr.length) return null;
    const topSc = scoreCache.get(arr[0].id);
    if(topSc && topSc.urgent) return arr[0];
    let pool = arr;
    if(typeof ALL !== 'undefined' && Array.isArray(ALL) && typeof isSisterLine === 'function' && typeof ST !== 'undefined' && ST){
      const activeLearnInGid = ALL.filter(x => x && x.gid === gid && x.keys && ST[x.id] && (ST[x.id].state === 'learning' || ST[x.id].state === 'relearning'));
      if(activeLearnInGid.length){
        const nonLearnSis = arr.filter(l => !activeLearnInGid.some(al => isSisterLine(l, al)));
        if(nonLearnSis.length) pool = nonLearnSis;
      }
    }
    let prevLine = null;
    const lastIdInGid = (S && S.lastNewByGid && typeof S.lastNewByGid === 'object' && Object.prototype.hasOwnProperty.call(S.lastNewByGid, gid)) ? S.lastNewByGid[gid] : '';
    if(lastIdInGid && typeof ALL !== 'undefined' && Array.isArray(ALL)){
      prevLine = ALL.find(x => x && x.id === lastIdInGid && x.gid === gid && x.keys) || null;
    }
    if(!prevLine && typeof ALL !== 'undefined' && Array.isArray(ALL)){
      let bestTs = 0;
      for(let i = 0; i < ALL.length; i++){
        const xl = ALL[i];
        if(!xl || xl.gid !== gid || !xl.keys) continue;
        const r = (typeof ST !== 'undefined' && ST) ? ST[xl.id] : null;
        const ts = (r && typeof r.learnTs === 'number' && Number.isFinite(r.learnTs)) ? r.learnTs : 0;
        if(ts > bestTs){ bestTs = ts; prevLine = xl; }
      }
    }
    if(prevLine && prevLine.keys){
      const trunkDiff = pool.find(l => !isSisterLine(l, prevLine) && sharedPlies(l, prevLine) < 6);
      if(trunkDiff) return trunkDiff;
      const nonSis = pool.find(l => !isSisterLine(l, prevLine));
      if(nonSis) return nonSis;
    }
    return pool[0];
  };
  if(!isMixed || byGid.size <= 1){
    if(byGid.size === 1){
      const gid = [...byGid.keys()][0];
      return pickDiverseInGid(byGid.get(gid), gid);
    }
    const sorted = newPool.slice().sort((a, b) => compareNewLines(a, b, t, scoreCache));
    return sorted[0] || null;
  }
  const nr = ensureNewRot();
  const wGids = [], bGids = [];
  byGid.forEach((arr, gid) => {
    if(arr[0].side === 'w') wGids.push(gid);
    else bGids.push(gid);
  });
  let color;
  if(wGids.length && bGids.length){
    color = (nr.lastSide === 'w') ? 'b' : 'w';
  } else {
    color = wGids.length ? 'w' : 'b';
  }
  const colorGids = color === 'w' ? wGids : bGids;
  const urgentColorGids = colorGids.filter(g => {
    const sc = scoreCache.get(byGid.get(g)[0].id);
    return !!(sc && sc.urgent);
  });
  let poolGids;
  if(urgentColorGids.length){
    poolGids = urgentColorGids;
  } else {
    const focusSet = new Set(Array.isArray(S.focusGids) ? S.focusGids : []);
    const focused = colorGids.filter(g => focusSet.has(g));
    const other = colorGids.filter(g => !focusSet.has(g));
    if(focused.length && other.length){
      const st = (nr.focusStreak && nr.focusStreak[color]) || 0;
      poolGids = (st < 2) ? focused : other;
    } else {
      poolGids = focused.length ? focused : other;
    }
  }
  const recNew = nr.recentNewGids || [];
  const recAny = S.recentGids || [];
  const orderMap = new Map();
  const grps = typeof allGroups === 'function' ? allGroups() : (typeof DATA !== 'undefined' ? DATA : []);
  for(let i = 0; i < grps.length; i++) orderMap.set(grps[i].id, i);
  const rankedGids = poolGids.slice().sort((ga, gb) => {
    const ua = scoreCache.get(byGid.get(ga)[0].id);
    const ub = scoreCache.get(byGid.get(gb)[0].id);
    if(ua.urgent !== ub.urgent) return ua.urgent ? -1 : 1;
    if(ua.urgent && ub.urgent && Math.abs(ub.hitScore - ua.hitScore) > 1e-6){
      return ub.hitScore - ua.hitScore;
    }
    const ra = recNew.indexOf(ga), rb = recNew.indexOf(gb);
    if(ra !== rb){
      if(ra === -1) return -1;
      if(rb === -1) return 1;
      return rb - ra;
    }
    const sa = recAny.indexOf(ga), sb = recAny.indexOf(gb);
    if(sa !== sb){
      if(sa === -1) return -1;
      if(sb === -1) return 1;
      return sb - sa;
    }
    const oa = orderMap.has(ga) ? orderMap.get(ga) : 9999;
    const ob = orderMap.has(gb) ? orderMap.get(gb) : 9999;
    if(oa !== ob) return oa - ob;
    return String(ga).localeCompare(String(gb));
  });
  const chosenGid = rankedGids[0];
  return pickDiverseInGid(byGid.get(chosenGid), chosenGid);
}
function pickLine(nowOpt){
  S._emptyPickReason = '';
  if(S.mode==='blitz') return pickBlitzLine();
  const lines=tabLines(S.tab), now=nowOpt||Date.now();
  if(S.sel!=='random'){
    S.isFromRetry = false;
    const pool = (TABS[S.tab]&&TABS[S.tab].isDueTab) ? ALL : TABS[S.tab].lines;
    return pool.find(l=>l.id===S.sel)||lines[0]||null;
  }
  if(!lines.length){ S.isFromRetry = false; return null; }
  const rScope = retryScopeLines(S.tab);
  const byId = new Map(rScope.map(l=>[l.id,l]));
  // Purge stale retryQ entries whose real 10m timer is now due (clearing retryPly/spotOnly so graduation starts from move 1)
  if(S.retryQ.length){
    const cfgP = ankiCfg();
    S.retryQ = S.retryQ.filter(id=>{
      const l = byId.get(id) || ALL.find(x=>x.id===id);
      if(!l){ if(S.retryQueuedAt) delete S.retryQueuedAt[id]; delete S.retryPly[id]; S.spotOnly.delete(id); delete S.retryLeft[id]; return false; }
      const r = recOf(l);
      if(!isNew(l) && r.due <= now){
        if(S.retryQueuedAt) delete S.retryQueuedAt[id]; delete S.retryPly[id]; S.spotOnly.delete(id); delete S.retryLeft[id];
        return false;
      }
      if(!isNew(l) && !S.spotOnly.has(id) && !r.warmupPending && isLearning(r) && r.due > now){
        const stArr = r.state === 'relearning' ? cfgP.relearnSteps : cfgP.learnSteps;
        const stepMin = stArr[Math.min(r.step || 0, stArr.length - 1)] || 10;
        const stepMs = stepMin * MIN;
        if(stepMs >= 6 * MIN && (r.due - now) <= Math.min(3 * MIN, stepMs * 0.30)){
          if(S.retryQueuedAt) delete S.retryQueuedAt[id]; delete S.retryPly[id]; S.spotOnly.delete(id); delete S.retryLeft[id];
          return false;
        }
      }
      return true;
    });
  }
  const popRetry = (minGap) => {
    if(!S.retryQ.length) return null;
    const seq = S.runSeq || 0;
    const idx = S.retryQ.findIndex(id=>{
      if(id === S.lastId || !byId.has(id)) return false;
      return (S.retryQueuedAt && Object.prototype.hasOwnProperty.call(S.retryQueuedAt, id))
        ? ((seq - S.retryQueuedAt[id]) >= minGap)
        : ((S.runsSinceRetry || 0) >= minGap);
    });
    if(idx>=0){
      const rid = S.retryQ.splice(idx,1)[0];
      if(S.retryQueuedAt && typeof S.retryQueuedAt === 'object') delete S.retryQueuedAt[rid];
      S.runsSinceRetry = 0;
      S.isFromRetry = true;
      return byId.get(rid);
    }
    return null;
  };
  const rHit = popRetry(2);
  if(rHit) return rHit;
  S.isFromRetry = false;
  let reviewDue=lines.filter(l=>!isNew(l) && isDue(l,now));
  const snap = (TABS[S.tab]&&TABS[S.tab].isDueTab) ? ensureDailySnap(now) : null;
  const dkNow = localDayKey(new Date(now));
  const newIdSet = new Set((snap && snap.newIds) || []);
  const snapSet = (!S.subtreeFilter && S.struct === 'all' && snap && DAILY_STAT.bypassDay !== dkNow) ? new Set([...(snap.ids || []), ...(snap.newIds || [])]) : null;
  if(snapSet){
    const allDueLearn = lines.filter(l => !isNew(l) && isDue(l, now) && isNewLearning(recOf(l)));
    reviewDue = reviewDue.filter(l => snapSet.has(l.id) || recOf(l).state === 'relearning' || !!recOf(l).extPending);
    const scopeAll = (TABS[S.tab] && TABS[S.tab].isDueTab)
      ? ALL.filter(l => isQueueLine(l) && passStruct(l) && passSubtree(l))
      : lines;
    const snapActiveLearnLines = scopeAll.filter(l => snapSet.has(l.id) && !isNew(l) && isNewLearning(recOf(l)));
    const snapHasOpenWork = reviewDue.some(l => snapSet.has(l.id)) || snapActiveLearnLines.length > 0;
    if(snapHasOpenWork){
      const openSlots = Math.max(0, 6 - snapActiveLearnLines.length);
      if(openSlots > 0){
        const rolledDueLearn = allDueLearn.filter(l => !snapSet.has(l.id));
        const nonSisRolled = rolledDueLearn.filter(l => !snapActiveLearnLines.some(a => isSisterLine(l, a)));
        const fillPool = nonSisRolled.length ? nonSisRolled : rolledDueLearn;
        const fill = learningWorkingSet(fillPool, now, openSlots).wsDueLearn;
        const have = new Set(reviewDue.map(l => l.id));
        for(let i = 0; i < fill.length; i++){
          if(!have.has(fill[i].id)){
            reviewDue.push(fill[i]);
            have.add(fill[i].id);
          }
        }
      }
    }
  }
  const wsAll = learningWorkingSet(lines, now, 6);
  const ws = learningWorkingSet(reviewDue.filter(l => !newIdSet.has(l.id)), now, 6);
  if(wsAll.totalDueLearn > 6){
    S.learnFocusNote = 'Learning focus: ' + wsAll.wsDueLearn.length + ' of ' + wsAll.totalDueLearn + ' due';
  } else {
    S.learnFocusNote = '';
  }
  if(ws.totalDueLearn > 6){
    const wsDueIds = new Set(ws.wsDueLearn.map(l=>l.id));
    reviewDue = reviewDue.filter(l => !isNewLearning(recOf(l)) || newIdSet.has(l.id) || wsDueIds.has(l.id));
  }
  if(reviewDue.length>1) reviewDue=reviewDue.filter(l=>l.id!==S.lastId);
  const lastLineObj = S.lastId ? ALL.find(x=>x.id===S.lastId) : null;
  if(reviewDue.length>0){
    const relearnTier = reviewDue.filter(l => recOf(l).state === 'relearning');
    const learnTier = reviewDue.filter(l => recOf(l).state !== 'relearning' && (isNewLearning(recOf(l)) || !!recOf(l).extPending));
    const normalRevTier = reviewDue.filter(l => recOf(l).state !== 'relearning' && !isNewLearning(recOf(l)) && !recOf(l).extPending);
    let activeTier;
    if(relearnTier.length){
      const relearnOnlySister = lastLineObj && !relearnTier.some(l => !isSisterLine(l, lastLineObj)) && normalRevTier.some(l => !isSisterLine(l, lastLineObj));
      activeTier = relearnOnlySister ? normalRevTier : relearnTier;
    } else if(learnTier.length){
      const needRevBreak = normalRevTier.length > 0 && (
        (S.learnStreak || 0) >= 2 ||
        (lastLineObj && !learnTier.some(l => !isSisterLine(l, lastLineObj)) && normalRevTier.some(l => !isSisterLine(l, lastLineObj)))
      );
      activeTier = needRevBreak ? normalRevTier : learnTier;
    } else {
      activeTier = reviewDue;
    }
    const interleave = !!(TABS[S.tab] && TABS[S.tab].isDueTab && activeTier.length > 2);
    const rg = S.recentGids || [];
    const hasAlt = activeTier.some(l => !isSisterLine(l, lastLineObj));
    const scoreOf = l => reviewPriority(l, now)
      - (interleave ? (l.gid===rg[0]?0.9:(l.gid===rg[1]?0.45:0)) : 0)
      - ((hasAlt && isSisterLine(l, lastLineObj)) ? 1.8 : 0);
    activeTier.sort((a,b)=>scoreOf(b)-scoreOf(a));
    const nonSister = hasAlt ? activeTier.filter(l => !isSisterLine(l, lastLineObj)) : activeTier;
    const topPool = nonSister.length ? nonSister : activeTier;
    const sliceN = (activeTier === relearnTier && relearnTier.length) ? Math.min(2, topPool.length) : Math.min(4, topPool.length);
    const top = topPool.slice(0, sliceN);
    return top[Math.floor(Math.random()*top.length)];
  }
  let newPool=lines.filter(l=>isNew(l));
  if(newPool.length>1) newPool=newPool.filter(l=>l.id!==S.lastId);
  const newNonSister = newPool.filter(l => !isSisterLine(l, lastLineObj));
  if(newNonSister.length) newPool = newNonSister;
  const isDueTab = !!(TABS[S.tab] && TABS[S.tab].isDueTab);
  const localEffCap = tabLocalNewCap(S.tab, now);
  const newCap = snapSet ? Math.min(localEffCap, snap.newAllow) : localEffCap;
  const budgetOk = !isDueTab || !overBudget();
  if(newPool.length>0 && getNewToday(now)<newCap && budgetOk){
    const isMixed = !!(TABS[S.tab] && (TABS[S.tab].isDueTab || S.tab === TABS.length - 1));
    return pickNewLine(newPool, isMixed, now);
  }
  const rHitLate = popRetry(1);
  if(rHitLate) return rHitLate;
  const cfgNow = ankiCfg();
  const isLockedLearnCooldown = l => {
    const r = recOf(l);
    if(r.due > now && (r.extPending || (typeof isWarmDeferredReview === 'function' && isWarmDeferredReview(r, now)))) return true;
    if(!isLearning(r) || r.due <= now) return false;
    const stArr = r.state === 'relearning' ? cfgNow.relearnSteps : cfgNow.learnSteps;
    const stepMin = stArr[Math.min(r.step || 0, stArr.length - 1)] || 10;
    const earlyTol = Math.min(5 * MIN, stepMin * MIN * 0.5);
    return (r.due - now) > earlyTol;
  };
  const isRolledOutLearn = l => !!(snapSet && !snapSet.has(l.id) && isNewLearning(recOf(l)));
  const practiceBase = isDueTab ? ALL.filter(l => isQueueLine(l) && passStruct(l) && passSubtree(l)) : lines;
  const learned=practiceBase.filter(l=>!isNew(l));
  const otherLearned=learned.filter(l=>l.id!==S.lastId);
  const unlockedOther=otherLearned.filter(l=>!isLockedLearnCooldown(l) && !isRolledOutLearn(l));
  const unlockedAll=learned.filter(l=>!isLockedLearnCooldown(l) && !isRolledOutLearn(l));
  const allowedOther=otherLearned.filter(l=>!isRolledOutLearn(l));
  const allowedAll=learned.filter(l=>!isRolledOutLearn(l));
  const newCapBlocked = getNewToday(now) >= newCap || !budgetOk;
  const otherAny=practiceBase.filter(l=>l.id!==S.lastId && !isRolledOutLearn(l) && (!newCapBlocked || !isNew(l)));
  const pool=unlockedOther.length ? unlockedOther
    : (unlockedAll.length ? unlockedAll
      : (allowedOther.length ? allowedOther
        : (allowedAll.length ? allowedAll
          : (otherLearned.length ? otherLearned
            : (learned.length ? learned
              : (otherAny.length ? otherAny : (newCapBlocked ? [] : lines)))))));
  if(!pool.length){
    if(lines.length > 0 && newCapBlocked){
      S._emptyPickReason = !budgetOk ? 'budget_cap' : 'new_cap';
    }
    return null;
  }
  const w=pool.map(l=>{
    const r=recOf(l);
    const curS = Math.max(0.5, r.S || r.ivl || 1);
    const daysLeft = Math.max(0, (r.due - now) / DAY);
    return 1 / (1 + (daysLeft / Math.sqrt(curS)));
  });
  let rnd=Math.random()*w.reduce((a,b)=>a+b,0);
  for(let k=0;k<pool.length;k++){ rnd-=w[k]; if(rnd<=0) return pool[k]; }
  return pool[pool.length-1];
}

function isDrillUiPaused(ignoreSandbox){
  if(typeof document !== 'undefined' && document.visibilityState === 'hidden') return true;
  if(!ignoreSandbox && S && S.sandbox) return true;
  const hardIds = ['repModal','helpModal','profileModal','workoutSheet','promoModal','treePanel'];
  for(let i = 0; i < hardIds.length; i++){
    const el = (typeof $ === 'function') ? $(hardIds[i]) : null;
    if(el && el.style && el.style.display && el.style.display !== 'none') return true;
  }
  const hasDrawer = !!(typeof document !== 'undefined' && document.querySelector && document.querySelector('.drawer.open'));
  const softIds = ['statsPanel','filterPanel'];
  let hasSoftPanel = false;
  for(let i = 0; i < softIds.length; i++){
    const el = (typeof $ === 'function') ? $(softIds[i]) : null;
    if(el && el.style && el.style.display && el.style.display !== 'none'){ hasSoftPanel = true; break; }
  }
  if(hasDrawer || hasSoftPanel) return !(S && S.uiPauseOverride);
  return false;
}
function syncDrillPauseState(forcePause){
  if(forcePause === true && S) S.uiPauseOverride = false;
  const paused = (forcePause === true) || isDrillUiPaused();
  const now = Date.now();
  if(paused){
    if(S.moveT0 && !S.moveHiddenAt) S.moveHiddenAt = now;
    if(S.lineT0 && !S.lineHiddenAt) S.lineHiddenAt = now;
    if(S.workout) pauseWorkoutClock();
  } else {
    if(S.moveHiddenAt){ S.movePausedMs = (S.movePausedMs || 0) + Math.max(0, now - S.moveHiddenAt); S.moveHiddenAt = 0; }
    if(S.lineHiddenAt){ S.linePausedMs = (S.linePausedMs || 0) + Math.max(0, now - S.lineHiddenAt); S.lineHiddenAt = 0; }
    if(S.workout){
      resumeWorkoutClock();
      if(S.workout.kind === 'transpose' && !S.workout.coldFlashActive && !S.workout.over && typeof render === 'function') render();
    }
    if(deferredAdvanceFn){
      const fn = deferredAdvanceFn;
      const dtk = deferredAdvanceToken;
      deferredAdvanceFn = null;
      deferredAdvanceToken = -1;
      if(dtk === S.token) fn();
    }
  }
  return paused;
}

function advanceNextLine(){
  if(S.workout){ advanceWorkoutCard(); return; }
  if(S.inRewindPhase || S.rewindTimer){ clearRewindState(); }
  if(S.lockIn && S.lockIn.active){
    const curPip = Array.isArray(S.lockIn.queue) ? (S.lockIn.queue[S.lockIn.idx] || null) : null;
    if(curPip && curPip.allowSkip === false && !S.done){
      setMsg('Complete this required Lock-In pip first (or tap ✕ Exit).', 'info');
      if(typeof render === 'function') render();
      return;
    }
    advanceLockInPip();
    return;
  }
  if(S.ghostDuel){ exitGhostDuel(true); }
  if(S.revengeBounty){ exitRevengeBounty(true); }
  cancelAutoNext();
  penalizeIfDirty();
  if(!S.spotDrill && S.mode === 'drill' && S.intro && !S.done && S.sel === 'random' && S.line && isQueueLine(S.line) && S.line.id !== (S.newRot && S.newRot.lastLineId)){
    noteNewLineRotation(S.line);
  }
  if(S.spotDrill){ setMsg('',''); startLine(true); return; }
  if(S.sel!=='random'){
    const lines=tabLines(S.tab);
    if(lines.length>1){
      const idx=lines.findIndex(l=>l.id===S.sel);
      const next=lines[(idx>=0 ? idx+1 : 0) % lines.length];
      S.sel=next.id;
      buildSel();
    }
  }
  setMsg('','');
  startLine(true);
}

function captureRunPreSnapshots(line, now, minPly, opts){
  const t = now || Date.now();
  const startPly = typeof minPly === 'number' && minPly > 0 ? minPly : 0;
  S.runPreLive = [];
  S.runPreAllAuto = false;
  if(!line || !line.keys) return;
  const uPlies = getUserTurnPlies(line);
  const sharedBeforePly = (opts && opts.preserveSharedPreAuto && typeof opts.sharedBeforePly === 'number') ? opts.sharedBeforePly : 0;
  const sharedTurnedAuto = !!(opts && opts.preserveSharedPreAuto && S.runNewAutoPks && S.runNewAutoPks.size > 0 &&
    uPlies.some(p => p < sharedBeforePly && S.runNewAutoPks.has(line.keys[p])));
  S.runPreAllAuto = !sharedTurnedAuto && uPlies.length > 0 && uPlies.every(p => isAutoPos(line.keys[p], t, line.moves && line.moves[p]));
  if(typeof GAME_SCAN !== 'undefined' && GAME_SCAN){
    for(const p of uPlies){
      if(p < startPly) continue;
      const pk = line.keys[p];
      if(!pk) continue;
      const key = line.side + '|' + pk;
      const lapse = GAME_SCAN.lapses && GAME_SCAN.lapses.get(key);
      if(lapse && !lapse.resolved){
        S.runPreLive.push({ kind: 'lapse', key, pk, ply: p, san: fmtPlySan(line, p) });
      }
      const hes = GAME_SCAN.hesitations && GAME_SCAN.hesitations.get(key);
      if(hes && !hes.resolved){
        S.runPreLive.push({ kind: 'hes', key, pk, ply: p, san: fmtPlySan(line, p) });
      }
    }
  }
}

function startLine(fresh, opts){
  if(S.workout){ exitWorkout(true); }
  dismissPromoModal();
  if(typeof cleanupDrag === 'function') cleanupDrag();
  cancelAutoNext();
  clearMisclickUndo(true);
  disarmRestartConfirm(true);
  clearBoardComboFlash();
  clearRewindState();
  exitSandbox(true);
  if(!(opts && opts.keepLesson)) S.lesson = null;
  S.lockInEndPly = 0;
  S.revengeEndPly = 0;
  const activeLockPip = (S.lockIn && S.lockIn.active && Array.isArray(S.lockIn.queue)) ? (S.lockIn.queue[S.lockIn.idx] || null) : null;
  if(S.ghostDuel && S.ghostDuel.active && S.ghostDuel.matchedLine){
    S.line = S.ghostDuel.matchedLine;
    S.isFromRetry = false;
  } else if(S.revengeBounty && S.revengeBounty.anchorLine){
    S.line = S.revengeBounty.anchorLine;
    S.isFromRetry = false;
  } else if(activeLockPip && activeLockPip.line){
    S.line = activeLockPip.line;
    S.isFromRetry = false;
  } else if(S.spotDrill){
    if((fresh || !S.spotCur) && !S.spotQueue.length){
      const avail = S.spotAvail;
      S.token++;
      S.done=true; S.graded=true;
      S.spotDrill=false; S.spotQueue=[]; S.spotCur=null; S.spotAvail=0; S.spotScopeLabel='';
      S.altBranch=null; S.startReason=''; S.runUndo=null; S.lastWrong=null; S.firstWrong=null; S.lastFinish=null; S.selSq=-1;
      S.isFromRetry=false; S.tacDiff='';
      setMsg('🔥 Spot Sprint complete ('+S.spotCleared+'/'+S.spotTotal+')!'+(avail>S.spotTotal?' Tap ⚡ Spot Drill for the next 10.':''),'ok');
      buildTabs(); buildSel(); render(); return;
    }
    const item = fresh ? S.spotQueue.shift() : (S.spotCur || S.spotQueue.shift());
    S.spotCur = item; S.line = item.line; S.spotEndPly = Math.min(item.line.moves.length, item.ply + 2);
    S.isFromRetry = false;
  } else {
    if(fresh||!S.line) S.line=pickLine();
  }
  if(!S.line){
    S.pos=startPos(); S.ply=0; S.last=null; S.done=true; S.graded=true; S.token++; S.lastFinish=null;
    S.altBranch=null; S.intro=false; S.extIntro=false; S.stageIntro=false; S.stageIntroEndPly=0; S.stageFullOverride=false; S.ungradedReplay=false; S.isFromRetry=false; S.tacDiff='';
    S.plyFailCnt={}; S.plyHintLevel={}; S.runUndo=null; S.startReason=''; S.lastWrong=null; S.firstWrong=null;
    S.runPreLive=[]; S.runPreAllAuto=false; S.runNewAutoPks=new Set();
    if(S.mode==='blitz') cancelBlitzRun();
    const emptyReason = S._emptyPickReason || '';
    S._emptyPickReason = '';
    const emptyMsg = emptyReason === 'budget_cap'
      ? "Today's study time goal is reached and no learned lines exist in this tab yet — tap Keep Going above or browse in Learn mode."
      : (emptyReason === 'new_cap'
        ? 'Daily new-line cap reached for this tab — tap +3 new today above, practice another tab, or browse in Learn mode.'
        : 'No lines in this tab yet — add lines via AI Sync, PGN Study, or Sandbox.');
    setMsg(emptyMsg,'info');
    render(); return;
  }
  S.lastId=S.line.id; S.token++;
  const keepUngraded = !fresh && !!S._keepUngradedReplay;
  S._keepUngradedReplay = false;
  S.ungradedReplay = keepUngraded;
  if(S.mode !== 'drill' || S.ungradedReplay) S.isFromRetry = false;
  S.misclickUsed = false; S.plyFailCnt = {}; S.plyHintLevel = {};
  S.altBranch=null; S.plyMissed=new Set(); S.plyHinted=new Set(); S.moveTimes=[]; S.plyTimeRecorded=new Set(); S.moveT0=0; S.movePausedMs=0; S.moveHiddenAt=0; S.linePausedMs=0; S.lineHiddenAt=0; S.lineHighlights=[]; S.lineNewAuto=0; S.runNewAutoPks=new Set(); S.lastFinish=null;
  S.lastWrong=null; S.firstWrong=null; S.tacDiff='';
  S.runUndo={ lineId:S.line.id, posM:new Map(), posErr:new Map(), pm:new Map(), addedTodayAuto:new Set(), stExisted:!!ST[S.line.id] };
  Object.assign(S,{ply:0,pos:startPos(),selSq:-1,mistakes:0,hint:0,usedHint:false,last:null,done:false,graded:false,flash:-1,planRevealed:false,planOpen:false,planCollapsed:false,autoTo:0,intro:false,extIntro:false,stageIntro:false,stageIntroEndPly:0,stageFullOverride:false,spot:false,startReason:'',lineT0:Date.now()});
  S.uiPauseOverride = false;
  S.lineHiddenAt = isDrillUiPaused() ? S.lineT0 : 0;
  if(S.mode==='blitz') S.blitz.lineMistake=false;

  const L=S.line, want=L.side==='w'?0:1;
  const r=recOf(L);
  let lastUser=L.moves.length-1; if(lastUser%2!==want) lastUser--;
  let jumpPly=0;

  if(S.ghostDuel && S.ghostDuel.active){
    S.ungradedReplay = true;
    jumpPly = 0;
    S.ghostDuel.startMs = Date.now();
    S.ghostDuel.done = false;
    S.startReason = '';
  } else if(S.revengeBounty){
    S.ungradedReplay = true;
    const sp = resolveBountyStartPly(L, S.revengeBounty.pk, S.revengeBounty.ply, lastUser);
    jumpPly = Math.max(0, sp - 1);
    S.revengeEndPly = Math.min(L.moves.length, sp + 3);
    S.startReason = '⚔️ Revenge Bounty vs ' + (S.revengeBounty.opponentName || 'Opponent');
  } else if(activeLockPip){
    if(activeLockPip.graded){
      S.ungradedReplay = keepUngraded;
      S.intro = false;
      S.extIntro = false;
      S.stageIntro = false;
      jumpPly = getLockInSafeSkipPly(L, S.lockIn.playedPrefixes);
      S.startReason = activeLockPip.label || ('Pip ' + (S.lockIn.idx + 1) + '/' + S.lockIn.queue.length + ' · Due');
    } else {
      S.ungradedReplay = true;
      if(activeLockPip.type === 'revenge'){
        const bPk = (activeLockPip.bounty && activeLockPip.bounty.pk) || activeLockPip.pk || '';
        const sp = resolveBountyStartPly(L, bPk, activeLockPip.slipPly, lastUser);
        jumpPly = Math.max(0, sp - 1);
        S.lockInEndPly = Math.min(L.moves.length, sp + 3);
      } else {
        jumpPly = (L.bp > 0) ? Math.min(L.bp, Math.max(0, lastUser - 2)) : 0;
      }
      S.startReason = activeLockPip.label || ('Pip ' + (S.lockIn.idx + 1) + '/' + S.lockIn.queue.length);
    }
  } else if(S.spotDrill && S.spotCur){
    jumpPly = Math.max(0, S.spotCur.ply - 1);
    S.startReason = '⚡ Spot Drill · '+(S.spotQueue.length+1)+' left';
  } else if(S.mode==='drill'){
    const effEndPre = (typeof effectiveEndPly === 'function') ? effectiveEndPly(L, r) : L.moves.length;
    const siAnchor = Math.max(r.stageIntroTs || 0, (r.learnTs && !(r.peekTs > 0 && r.peekTs === r.learnTs)) ? r.learnTs : 0);
    if(isNew(L)){
      S.intro=true; S.isFromRetry=false;
      S.stageIntroEndPly = (typeof computeInitialDepthPly === 'function') ? computeInitialDepthPly(L, Date.now()) : L.moves.length;
    } else if(r.extFromPly > 0 && r.extFromPly < L.moves.length){
      S.extIntro=true; S.isFromRetry=false;
      delete S.retryPly[L.id]; delete S.retryLeft[L.id]; S.spotOnly.delete(L.id);
    } else if(!S.ungradedReplay && !S.isFromRetry && !S.forceFullOnce && r.state === 'review' && r.stageIntroFromPly > 0 && r.stageIntroFromPly < effEndPre && (!r.due || r.due <= Date.now()) && !(((r.stageIntroTs || 0) > 0 && (r.stageIntroTs || 0) >= (r.lastRev || 0)) || siAnchor > (r.lastRev || 0))){
      S.stageIntro = true;
      delete S.retryPly[L.id]; delete S.retryLeft[L.id]; S.spotOnly.delete(L.id);
    }
    const effEndMode = (typeof effectiveEndPly === 'function') ? effectiveEndPly(L, r) : L.moves.length;
    if(effEndMode > 0 && effEndMode < L.moves.length){
      lastUser = effEndMode - 1;
      if(lastUser >= 0 && lastUser % 2 !== want) lastUser--;
    }
    if(S.forceFullOnce){
      jumpPly=0; S.startReason='';
    } else if(S.extIntro){
      jumpPly=Math.max(0, r.extFromPly - 1);
      S.startReason='🆕 New tail moves (from m'+(Math.floor(r.extFromPly/2)+1)+')';
    } else if(S.stageIntro){
      jumpPly=Math.max(0, r.stageIntroFromPly);
      S.startReason='New stage (from m'+(Math.floor(r.stageIntroFromPly/2)+1)+')';
    } else if(S.intro){
      if(S.startMode==='full'){
        jumpPly=0; S.startReason='';
      } else {
        const nowSkip = Date.now();
        let k=want;
        while(k<lastUser && isAutoPos(L.keys[k], nowSkip, L.moves[k]) && !(typeof isLiveSkipBlocked === 'function' && isLiveSkipBlocked(L.keys[k]))) k+=2;
        if(k>want){
          jumpPly=k-1;
          S.startReason='🆕 New from move '+(Math.floor(k/2)+1);
        } else {
          jumpPly=0; S.startReason='';
        }
      }
    } else if(S.startMode==='full'){
      jumpPly=0; S.startReason='';
    } else if(S.isFromRetry){
      const rp=S.retryPly[L.id];
      if(rp!==undefined){
        jumpPly=Math.max(0, rp-2);
        S.startReason = jumpPly>0 ? 'Retry before your slip' : (S.spotOnly.has(L.id) ? 'Slip retry (schedule kept)' : 'Retry check');
      } else {
        jumpPly=0;
        S.startReason = S.spotOnly.has(L.id) ? 'Slip retry (schedule kept)' : (r.warmupPending ? 'Warm-up check' : 'Retry check');
      }
    } else if(S.startMode==='branch'){
      if(L.bp>0){ jumpPly=L.bp; S.startReason='⚡ Branch point (move '+(Math.floor(jumpPly/2)+1)+')'; }
    } else {
      // Clear Smart mode: graduating check (never skip too deep!) -> auto-skip known moves
      if(r.state==='learning' || r.state==='relearning' || r.reps===1){
        const nowSkip = Date.now();
        let firstNonAutoPly = lastUser;
        for(let p = want; p <= lastUser; p += 2){
          if(!L.keys || !L.keys[p] || !isAutoPos(L.keys[p], nowSkip, L.moves[p]) || (typeof isLiveSkipBlocked === 'function' && isLiveSkipBlocked(L.keys[p]))){
            firstNonAutoPly = p;
            break;
          }
        }
        if(r.state === 'relearning'){
          let firstWeakPly = firstNonAutoPly;
          const rpWeak = S.retryPly && S.retryPly[L.id];
          if(typeof rpWeak === 'number' && rpWeak >= want) firstWeakPly = Math.min(firstWeakPly, rpWeak);
          if(L.keys && typeof POS_ERR !== 'undefined' && POS_ERR){
            for(let p = want; p <= lastUser; p += 2){
              const pk = L.keys[p], st = pk && POS_ERR[pk] ? posErrStatus(POS_ERR[pk], nowSkip) : null;
              if(st && st.tier !== 'fixed'){ firstWeakPly = Math.min(firstWeakPly, p); break; }
            }
          }
          jumpPly = Math.max(0, Math.min(firstNonAutoPly > want ? firstNonAutoPly - 1 : 0, firstWeakPly - 4));
        } else {
          const maxSkip = Math.min(firstNonAutoPly > want ? firstNonAutoPly - 1 : 0, Math.max(0, (L.bp || 6) - 1));
          jumpPly = (firstNonAutoPly > want && maxSkip > 0) ? maxSkip : 0;
        }
        S.startReason = jumpPly > 0 ? '⏩ Skipped known trunk' : '';
      } else {
        const nowSkip = Date.now();
        let hasLiveAuto = false;
        if(typeof isLiveSkipBlocked === 'function' && L.keys){
          for(let p=want; p<lastUser; p+=2){
            if(isAutoPos(L.keys[p], nowSkip, L.moves[p]) && isLiveSkipBlocked(L.keys[p])){ hasLiveAuto = true; break; }
          }
        }
        if(!hasLiveAuto && Math.random()<0.15){ S.spot=true; jumpPly=0; }
        else {
          let k=want;
          while(k<lastUser && isAutoPos(L.keys[k], nowSkip, L.moves[k]) && !(typeof isLiveSkipBlocked === 'function' && isLiveSkipBlocked(L.keys[k]))) k+=2;
          const liveStopped = k<lastUser && isAutoPos(L.keys[k], nowSkip, L.moves[k]) && (typeof isLiveSkipBlocked === 'function' && isLiveSkipBlocked(L.keys[k]));
          if(liveStopped){
            jumpPly = k>want ? k-1 : 0;
            S.startReason = (k>want ? '⏩ Skipped to live spot (m' : '🎯 Prove live spot (m') + (Math.floor(k/2)+1) + ')';
          } else if(k>want){
            jumpPly=k-1;
            S.startReason='⏩ Skipped known moves';
          }
        }
      }
      if(S.subtreeFilter && S.subtreeFilter.path && S.subtreeFilter.path.length > 1 && !S.forceFullOnce && !S.isFromRetry && r.state!=='learning' && r.state!=='relearning' && r.reps!==1){
        let subPly = Math.max(0, S.subtreeFilter.path.length - 1);
        let subBlockedPly = -1;
        if(typeof isLiveSkipBlocked === 'function' && L.keys){
          for(let p=want; p<subPly && p<L.keys.length; p+=2){
            if(isLiveSkipBlocked(L.keys[p])){
              subBlockedPly = p;
              subPly = p>want ? p-1 : 0;
              break;
            }
          }
        }
        if(subPly > jumpPly){
          jumpPly = subPly;
          S.spot = false;
          S.startReason = subBlockedPly >= 0
            ? ((subBlockedPly>want ? '⏩ Skipped to live spot (m' : '🎯 Prove live spot (m') + (Math.floor(subBlockedPly/2)+1) + ')')
            : ('From m' + (Math.floor(jumpPly/2)+1));
        } else if(subBlockedPly >= 0 && jumpPly > subPly){
          jumpPly = subPly;
          S.spot = false;
          S.startReason = (subBlockedPly>want ? '⏩ Skipped to live spot (m' : '🎯 Prove live spot (m') + (Math.floor(subBlockedPly/2)+1) + ')';
        } else if(subBlockedPly >= 0 && !S.startReason){
          S.spot = false;
          S.startReason = (subBlockedPly>want ? '⏩ Skipped to live spot (m' : '🎯 Prove live spot (m') + (Math.floor(subBlockedPly/2)+1) + ')';
        }
      }
    }
    S.forceFullOnce=false;
  } else if(S.mode==='blitz' && S.blitz.active && !S.blitz.isDailySeed && S.startMode==='branch' && L.bp>0){
    jumpPly=L.bp;
  }
  S.forceFullOnce=false;
  const effEndFinal = (typeof effectiveEndPly === 'function') ? effectiveEndPly(L, r) : L.moves.length;
  const uPliesForClamp = getUserTurnPlies(L).filter(p => p < effEndFinal);
  const maxAutoSkipPly = uPliesForClamp.length >= 2
    ? uPliesForClamp[uPliesForClamp.length - 2]
    : (uPliesForClamp[0] || 0);
  if(!S.spotDrill && !S.extIntro && !S.stageIntro && !S.revengeBounty && !(activeLockPip && S.lockInEndPly > 0)){
    jumpPly = Math.max(0, Math.min(jumpPly, maxAutoSkipPly));
  } else {
    jumpPly = Math.max(0, Math.min(jumpPly, lastUser));
  }

  if(S.mode==='blitz'){
    for(let k=0;k<jumpPly && k<L.moves.length;k++){
      const m=L.moves[k]; S.pos=makeMove(S.pos,m); S.last=m; S.ply++;
    }
  } else {
    S.autoTo=jumpPly;
  }
  captureRunPreSnapshots(S.line, S.lineT0, S.mode === 'blitz' ? jumpPly : S.autoTo);
  if(S.mode==='blitz' && !S.blitz.active){
    setMsg('Press ▶ Start Run above to begin Blitz Survival!','info');
    render();
    return;
  }
  step();
}

function startRewindPhase(opts){
  const guided = !!(opts && opts.guided);
  if(S.mode !== 'drill' || !S.line || S.sandbox || S.workout || (S.lockIn && S.lockIn.active)) return false;
  const lf = S.lastFinish;
  if(!lf || !lf.line || lf.line.id !== S.line.id || lf.mode !== 'drill') return false;
  if(lf.overridden === 'easy') return false;
  const want = S.line.side === 'w' ? 0 : 1;
  const stageEnd = (lf.stageEndPly > 0) ? Math.min(S.line.moves.length, lf.stageEndPly) : S.line.moves.length;
  const rawSlip = (typeof lf.firstSlipPly === 'number' && lf.firstSlipPly >= 0) ? lf.firstSlipPly : want;
  if(!guided && rawSlip < 4) return false;
  const targetUserPly = Math.max(want, rawSlip - 2);
  const cuePly = Math.max(0, targetUserPly - 1);
  const endPly = guided ? stageEnd : Math.min(stageEnd, rawSlip + 1);
  if(endPly <= cuePly) return false;
  if(guided){
    const r = ST[S.line.id];
    if(r){
      const nowW = Date.now();
      r.learnTs = nowW;
      if(isLearning(r)) r.warmupPending = 1;
      if(r.state === 'review') r.peekTs = nowW;
      save();
    }
  }
  cancelAutoNext();
  clearRewindState();
  S.token++;
  S.rewindSavedFinish = lf;
  S.rewindSlipPly = rawSlip;
  S.rewindClean = true;
  S.rewindGuided = guided;
  S.inRewindPhase = true;
  S.ungradedReplay = true;
  S.done = false;
  S.graded = false;
  S.rewindEndPly = endPly;
  S.autoTo = 0;
  S.hint = guided ? 2 : 0;
  S.selSq = -1;
  S.flash = -1;
  S.lastWrong = null;
  S.tacDiff = '';
  S.pos = startPos();
  S.last = null;
  S.ply = 0;
  for(let k = 0; k < cuePly && k < S.line.moves.length; k++){
    const rm = S.line.moves[k];
    S.pos = makeMove(S.pos, rm);
    S.last = rm;
    S.ply++;
  }
  syncSubRunnerState();
  setMsg(guided ? '📖 Guided Walkthrough (Ungraded)' : '🔒 Lock It In · Last 2 moves (Ungraded)', 'info');
  render();
  step();
  return true;
}

function step(){
  if(S.workout){
    if(S.workout.over) return;
    if(S.workout.transposePlaying) return;
    if(S.workout.kind === 'planquiz'){
      const w = S.workout;
      const card = w.cur;
      w.cardStartMs = Date.now();
      w.cardPausedMs = 0;
      w.cardHiddenAt = isDrillUiPaused() ? w.cardStartMs : 0;
      updateShotClockUi();
      if(S.msgCls !== 'bad' && card){
        if(card.pqMode === 'struct'){
          setMsg('Plan Tap · Identify the defining pawn structure below', 'info');
        } else if(card.pqKind === 'g'){
          setMsg('Plan Tap · Tap/drag a pawn break (from -> to)', 'info');
        } else if(card.pqKind === 'b'){
          setMsg('Plan Tap · Tap/drag a piece route (from -> to)', 'info');
        } else if(card.pqKind === 'r' && card.pqAcceptsArrows && card.pqAcceptsSq){
          setMsg('Plan Tap · Double-tap a target square or drag a red arrow', 'info');
        } else if(card.pqKind === 'r' && card.pqAcceptsArrows){
          setMsg('Plan Tap · Tap/drag a target arrow (from -> to)', 'info');
        } else {
          setMsg('Plan Tap · Tap a key target square', 'info');
        }
      }
      render();
      return;
    }
    const endP = S.workout.endPly || (S.line ? S.line.moves.length : 0);
    if(!S.line || S.ply >= endP){ finish(); return; }
  }
  if(S.inRewindPhase){
    if(S.ply >= S.rewindEndPly){ completeRewindPhase(); return; }
  }
  if(S.revengeBounty && S.revengeEndPly > 0 && S.ply >= S.revengeEndPly){ finish(); return; }
  if(S.lockIn && S.lockIn.active && S.lockInEndPly > 0 && S.ply >= S.lockInEndPly){ finish(); return; }
  if(S.spotDrill && S.spotCur && S.ply >= S.spotEndPly){ finish(); return; }
  const effEndStep = (S.line && typeof effectiveEndPly === 'function') ? effectiveEndPly(S.line, recOf(S.line)) : (S.line ? S.line.moves.length : 0);
  if(S.ply>=effEndStep){
    finish();
    return;
  }
  if(S.ply < S.autoTo){
    if(S.ply===0 && !S.spotDrill && !S.workout) setMsg('⏩ Skipping moves you already know…','info');
    render();
    const tk=S.token;
    setTimeout(()=>{ if(tk!==S.token || S.done || S.graded || !S.line || S.ply>=S.line.moves.length || (S.workout && S.workout.over)) return; play(S.line.moves[S.ply], false); }, S.ply===0?200:75);
    return;
  }
  if(userTurn()){
    if(S.workout){
      const w = S.workout;
      const card = w.cur;
      if(isWorkoutClocked(w)){
        startPressureClock();
      } else if(isWorkoutRunClocked(w)){
        w.cardStartMs = Date.now();
        w.cardPausedMs = 0;
        w.cardHiddenAt = isDrillUiPaused() ? w.cardStartMs : 0;
        if(!w.runStarted) startRunClock(w);
        else resumeRunClock(w);
        updateShotClockUi();
      } else {
        w.cardStartMs = Date.now();
        w.cardPausedMs = 0;
        w.cardHiddenAt = isDrillUiPaused() ? w.cardStartMs : 0;
        updateShotClockUi();
      }
      if(S.msgCls !== 'bad'){
        if(w.kind === 'pressure'){
          const lbl = w.sub === 'bullet' ? 'Bullet' : (w.sub === 'rapid' ? 'Rapid' : 'Blitz');
          setMsg('⏱️ ' + lbl + ' ' + w.tempoSec + 's · Card ' + (w.idx + 1) + '/' + w.queue.length + ' — find your move', 'info');
        } else if(w.kind === 'cram'){
          const lbl = w.sub === 'expiring' ? 'Expiring Auto' : (w.sub === 'horizon' ? 'Horizon Edge' : (w.sub === 'leech' ? 'Leech Rescue' : 'Traps & Slow'));
          const hitTxt = (card && card.needHits > 1) ? (' · hit ' + (card.hits || 0) + '/' + card.needHits) : '';
          setMsg('🎯 Cram · ' + lbl + hitTxt + ' — find your move', 'info');
        } else if(w.kind === 'gauntlet'){
          const oppSan = (S.last && S.ply > 0 && S.line.sans[S.ply - 1]) ? S.line.sans[S.ply - 1] : '';
          setMsg('⚔️ Gauntlet · ' + (w.idx + 1) + '/' + w.queue.length + (oppSan ? (' · reply to ' + oppSan) : '') + ' — find your move', 'info');
        } else if(w.kind === 'transpose'){
          setMsg((w.cfg && w.cfg.cold ? 'Cold Board · ' : 'Transpose · ') + (w.idx + 1) + '/' + w.queue.length + ' — find the book move', 'info');
        } else if(w.kind === 'shadow'){
          setMsg('Shadow ' + w.blindPlies + '-Ply' + (w.fullBlind ? ' (Blind)' : '') + ' · ' + (w.idx + 1) + '/' + w.queue.length + ' — play after the chips', 'info');
        } else if(w.kind === 'warmup'){
          const sLbl = (card && card.stageLabel) ? card.stageLabel : 'Warmup';
          const oppSan = (card && card.stageKind === 'gauntlet' && S.last && S.ply > 0 && S.line.sans[S.ply - 1]) ? S.line.sans[S.ply - 1] : '';
          setMsg('Warmup · ' + sLbl + ' (' + (w.idx + 1) + '/' + w.queue.length + ')' + (oppSan ? (' · reply to ' + oppSan) : '') + ' - find your move', 'info');
        } else if(w.kind === 'colorprep'){
          const sideLbl = w.prepSide === 'b' ? 'Black Prep' : 'White Prep';
          const bLbl = (card && card.prepBucket) ? (' · ' + card.prepBucket.toUpperCase()) : '';
          setMsg(sideLbl + bLbl + ' · Card ' + (w.idx + 1) + '/' + w.queue.length + ' - find your move', 'info');
        }
      }
      render();
      return;
    }
    if(S.mode==='drill' && !S.intro && !S.extIntro && !S.stageIntro && !isUngradedRun() && S.plyTimeRecorded && !S.plyTimeRecorded.has(S.ply) && S.moveT0 === 0){
      S.moveT0 = Date.now(); S.movePausedMs = 0; S.moveHiddenAt = isDrillUiPaused() ? S.moveT0 : 0;
    }
    if(S.inRewindPhase){
      if(S.rewindGuided){
        S.hint = 2;
        setMsg('📖 Walkthrough · play shown move: ' + S.line.sans[S.ply], 'info');
      } else if(S.msgCls !== 'bad'){
        setMsg('🔒 Lock It In · Last 2 moves (Ungraded)', 'info');
      }
    } else if(S.ghostDuel && S.ghostDuel.active){
      if(S.msgCls !== 'bad') setMsg('👻 Beat Bro: ' + (S.ghostDuel.elapsedMs / 1000).toFixed(1) + 's · ' + S.ghostDuel.slips + ' slip' + (S.ghostDuel.slips === 1 ? '' : 's'), 'info');
    } else if(S.revengeBounty){
      if(S.msgCls !== 'bad') setMsg('⚔️ Revenge vs ' + (S.revengeBounty.opponentName || 'Opponent') + ' — play your book move', 'info');
    } else if(S.mode==='learn'){
      S.hint=2; setMsg('Play: '+S.line.sans[S.ply],'');
      if(S.ply>=2 && S.line && !isNew(S.line) && !S.workout && !(S.lesson && S.lesson.readOnly)){
        const r=ST[S.line.id];
        if(r){ const nowL=Date.now(); r.learnTs=nowL; r.warmupPending=1; if(r.state==='review') r.peekTs=nowL; save(); }
      }
    } else if(S.spotDrill && S.spotCur){
      const mvNum = Math.floor(S.ply/2)+1+(S.ply%2?'...':'.');
      setMsg('⚡ Spot check ('+mvNum+' ?): find your rep move','info');
    } else if(S.mode==='drill' && S.intro){
      S.hint=2; setMsg('🆕 New line · play the shown move: '+S.line.sans[S.ply],'info');
    } else if(S.mode==='drill' && S.extIntro){
      S.hint=2; setMsg('🆕 New tail · play shown move: '+S.line.sans[S.ply],'info');
    } else if(S.mode==='drill' && S.stageIntro){
      S.hint=2; setMsg('New stage · play shown move: '+S.line.sans[S.ply],'info');
    } else if(S.mode==='blitz'){
      if(S.msgCls!=='bad') setMsg((S.startMode==='branch'&&!S.blitz.isDailySeed&&S.line.bp>0?'⚡ Branch · ':'')+'Your move ('+(S.line.side==='w'?'White':'Black')+')','');
    } else if(S.msgCls!=='bad'){
      const tLines=tabLines(S.tab);
      const isDueTab=!!(TABS[S.tab]&&TABS[S.tab].isDueTab);
      const dueCnt=tLines.filter(l=>isDue(l)).length;
      const nowStep = Date.now();
      const dueTabDone=isDueTab && (dailyProgress(nowStep).left===0 || !filtLines(S.tab).length);
      const noFilt=TABS[S.tab]&&!isDueTab&&(S.filt!=='all'||S.struct!=='all')&&!filtLines(S.tab).length;
      const localCap = tabLocalNewCap(S.tab);
      const cappedLearned=!isDueTab && !noFilt && S.sel==='random' && !S.isFromRetry && S.line && !isNew(S.line) && !isDue(S.line) && tLines.some(isNew) && getNewToday()>=localCap;
      const bpTag = (S.spot ? '🔎 Full check · ' : '') + ((S.startMode==='branch' && S.line.bp>0) ? '⚡ Branch · ' : '');
      let waitHint = '';
      if(!S.isFromRetry && S.sel==='random' && S.line && !isNew(S.line) && !isDue(S.line, nowStep)){
        const snObj = (isDueTab && DAILY_STAT.snap && DAILY_STAT.day===localDayKey(new Date(nowStep)) && DAILY_STAT.snap.v===6) ? DAILY_STAT.snap : null;
        const snapNow = (snObj && DAILY_STAT.bypassDay !== localDayKey(new Date(nowStep))) ? new Set([...(snObj.ids||[]), ...(snObj.newIds||[])]) : null;
        const waitPool = isDueTab ? ALL.filter(l => isQueueLine(l) && passStruct(l)) : tLines;
        let soonest = Infinity;
        waitPool.forEach(xl=>{
          const xr = recOf(xl);
          if(snapNow && !snapNow.has(xl.id) && xr.state!=='relearning' && !xr.extPending) return;
          if(!isNew(xl) && (isLearning(xr) || xr.extPending || (xr.learnTs && (xr.due - nowStep) <= 6*MIN) || (typeof isWarmDeferredReview === 'function' && isWarmDeferredReview(xr, nowStep))) && xr.due > nowStep && xr.due < soonest) soonest = xr.due;
        });
        if(soonest < Infinity) waitHint = '⏳ Next check in ' + Math.max(1, Math.ceil((soonest - nowStep) / MIN)) + 'm · practicing ahead · ';
      }
      const prefix = waitHint ? waitHint
        : (dueTabDone ? '🎉 All due done! Practicing ahead · '
        : (noFilt ? '(No exact filter match here, showing fallback) · '
        : (cappedLearned ? 'Daily new cap ('+getNewToday()+'/'+localCap+') reached, practicing learned · '
        : (dueCnt===0&&S.sel==='random'?'All due done, practicing ahead · ':''))));
      setMsg(bpTag+prefix+'Your move ('+(S.line.side==='w'?'White':'Black')+')','');
    }
    render();
  } else {
    render();
    const tk=S.token;
    const delay = S.workout ? (S.workout.kind==='gauntlet' ? 260 : 220) : (S.mode==='blitz' ? 220 : (S.ply===0?450:((S.comboStreak||0)>=3?250:320)));
    setTimeout(()=>{ if(tk!==S.token || S.done || S.graded || !S.line || S.ply>=S.line.moves.length || (S.workout && S.workout.over)) return; play(S.line.moves[S.ply], false); }, delay);
  }
}
function play(m, byUser){
  if(S.workout){
    const quietW = !byUser && S.ply < S.autoTo - 1;
    if(S.workout.kind === 'shadow' && S.workout.virtualPos){
      S.workout.shadowRevealed = true;
      S.pos = makeMove(S.workout.virtualPos, m);
    } else {
      S.pos = makeMove(S.pos, m);
    }
    S.last=m; S.ply++; S.selSq=-1; S.hint=0;
    if(byUser){
      S.comboStreak = (S.comboStreak || 0) + 1;
      if(typeof beepCombo === 'function') beepCombo(S.comboStreak);
      else if(!quietW) beep('move');
      haptic(10);
      triggerBoardComboFlash(S.comboStreak >= 3 ? 'hot' : 'ok');
    } else if(!quietW){
      beep('move');
    }
    step();
    return;
  }
  const canTrackPos = !isUngradedRun() || (S.spotDrill && !S.workout && !S.ungradedReplay && !isSingleLineSubRunnerActive() && !(S.mode === 'blitz' && S.blitz && S.blitz.isDailySeed));
  if(byUser && S.lockIn && S.lockIn.active && S.line && Array.isArray(S.line.moves) && typeof moveKeyOf === 'function'){
    if(!S.lockIn.playedPrefixes) S.lockIn.playedPrefixes = new Set();
    const pfx = S.line.moves.slice(0, S.ply + 1).map(mv => moveKeyOf(mv)).join(' ');
    if(pfx) S.lockIn.playedPrefixes.add(pfx);
  }
  if(byUser && (S.mode==='drill' || S.mode==='blitz') && canTrackPos && S.line && S.line.keys && !S.intro && !S.extIntro && !S.stageIntro){
    const pk=S.line.keys[S.ply];
    const nonCoreConflict = (typeof isNonCorePosConflict === 'function' && isNonCorePosConflict(S.line, pk, m));
    if(pk && !nonCoreConflict && !S.plyMissed.has(S.ply) && !(S.plyHinted && S.plyHinted.has(S.ply)) && S.hint===0){
      const now=Date.now();
      snapshotRunUndo('posM', pk);
      const e=POS_M[pk]||(POS_M[pk]={ok:0,last:0,bad:0,S:0});
      const mvK=moveKeyOf(m);
      const prevAuto=isAutoPos(pk, now, m);
      if(e.mv && e.mv !== mvK){
        e.ok=0; e.S=0; e.last=0; e.bad=0;
      }
      const prevOk=e.ok||0;
      const curS=posStability(e);
      const sameStudyDay=!!(e.last && localDayKey(new Date(e.last))===localDayKey(new Date(now)));
      if(prevOk===0 || curS<=0){
        e.S = (curS > 0 ? Math.max(0.5, curS) : 1.2); e.ok=1; e.last=now;
      } else if(!sameStudyDay){
        const dt=Math.max(0.5, (now - e.last)/DAY);
        const rNow=fsrsR(dt, curS);
        e.S=Math.min(90, Math.max(curS + 0.3, fsrsNextRecallS(5.0, curS, rNow, 3, false)));
        e.ok=prevOk+1; e.last=now;
      } else {
        e.last=now;
      }
      e.mv=mvK;
      savePosM();
      if(!prevAuto && isAutoPos(pk, now, m) && S.mode==='drill'){
        S.lineNewAuto++;
        if(S.runNewAutoPks) S.runNewAutoPks.add(pk);
        if(typeof ensureTodayTracker === 'function') ensureTodayTracker(now);
        if(S.todayNewAutoPks){
          const hadToday = S.todayNewAutoPks.has(pk);
          S.todayNewAutoPks.add(pk);
          if(!hadToday && S.runUndo && S.runUndo.addedTodayAuto) S.runUndo.addedTodayAuto.add(pk);
        }
      }
    }
  }
  if(byUser){ S.moveT0=0; S.movePausedMs=0; S.moveHiddenAt=0; }
  const quiet = !byUser && S.ply < S.autoTo - 1;
  if(byUser && (S.mode==='drill' || S.mode==='blitz') && canTrackPos && S.line && S.line.keys && !S.intro && !S.extIntro && !S.stageIntro && !S.plyMissed.has(S.ply) && !(S.plyHinted && S.plyHinted.has(S.ply)) && S.hint===0){
    const pk = S.line.keys[S.ply];
    const nonCoreErrConflict = (typeof isNonCorePosConflict === 'function' && isNonCorePosConflict(S.line, pk, m));
    const pe = pk && !nonCoreErrConflict && POS_ERR[pk];
    if(pe && pe.moves && Object.keys(pe.moves).length){
      const nowOk = Date.now();
      const prevSt = pe.streak || 0;
      const waitConfirm = prevSt === 2 && pe.lastOk && (nowOk - pe.lastOk) < 10 * MIN;
      if(!waitConfirm){
        snapshotRunUndo('posErr', pk);
        pe.streak = prevSt + 1;
        pe.lastOk = nowOk;
        savePosErr();
        if(prevSt < 3 && pe.streak === 3 && (S.mode==='drill'||S.spotDrill)){
          const mvLbl = (Math.floor(S.ply/2)+1)+(S.ply%2?'...':'.')+S.line.sans[S.ply];
          S.lineHighlights.push({type:'fixed', ply:S.ply, mv:mvLbl, text:mvLbl+' weak spot cleared (3/3)'});
          showToast('Weak spot cleared: '+mvLbl);
        }
      }
    }
  }
  S.pos=makeMove(S.pos,m); S.last=m; S.ply++; S.selSq=-1;
  if(S.mode!=='learn') S.hint=0;
  if(byUser){
    S.comboStreak = (S.comboStreak || 0) + 1;
    if(typeof beepCombo === 'function') beepCombo(S.comboStreak);
    else if(!quiet) beep('move');
    haptic(10);
    triggerBoardComboFlash(S.comboStreak >= 3 ? 'hot' : 'ok');
  } else if(!quiet){
    beep('move');
  }
  step();
}
function jumpToPly(targetPly){
  if(S.workout || isSingleLineSubRunnerActive()) return;
  dismissPromoModal();
  exitSandbox(true); S.altBranch=null;
  S.token++;
  targetPly=Math.max(0,Math.min(S.line.moves.length,targetPly));
  S.pos=startPos(); S.last=null; S.ply=0; S.selSq=-1;
  for(let k=0;k<targetPly;k++){
    const m=S.line.moves[k]; S.pos=makeMove(S.pos,m); S.last=m; S.ply++;
  }
  if(S.mode==='learn' && S.ply>=2 && S.line && !isNew(S.line) && !S.workout && !(S.lesson && S.lesson.readOnly)){
    const r=ST[S.line.id];
    if(r){ const nowL=Date.now(); r.learnTs=nowL; r.warmupPending=1; if(r.state==='review') r.peekTs=nowL; save(); }
  }
  S.done=S.ply>=S.line.moves.length;
  S.hint=(S.mode==='learn'&&!S.done)?2:0;
  if(S.done) S.planRevealed=true;
  setMsg(S.done?'End of line — review the middlegame blueprint below.':('Move '+S.ply+'/'+S.line.moves.length+(S.ply<S.line.sans.length?' · Next: '+S.line.sans[S.ply]:'')),'');
  render();
}
function getUserTurnPlies(line){
  if(!line || !line.moves) return [];
  const want = line.side==='w' ? 0 : 1, out = [];
  for(let k=want; k<line.moves.length; k+=2) out.push(k);
  return out;
}
function finish(){
  if(S.workout){ finishWorkoutCard(); return; }
  if(S.inRewindPhase){ completeRewindPhase(); return; }
  if(S.done && S.graded) return;
  S.done=true;
  const nowFinish = Date.now();
  const linePause = (S.linePausedMs || 0) + (S.lineHiddenAt ? Math.max(0, nowFinish - S.lineHiddenAt) : 0);
  const elapsedSec = Math.max(1, Math.round((nowFinish - (S.lineT0 || nowFinish) - linePause) / 1000));
  const effEndFinish = (typeof effectiveEndPly === 'function') ? effectiveEndPly(S.line, recOf(S.line)) : S.line.moves.length;
  const userPlies = getUserTurnPlies(S.line).filter(p => p < effEndFinish);
  const testedPlies = userPlies.filter(p => p >= S.autoTo);
  const autoSkippedCnt = (!S.spotDrill && !S.intro && !S.extIntro && !S.stageIntro)
    ? userPlies.filter(p => p < S.autoTo && isAutoPos(S.line.keys && S.line.keys[p], nowFinish, S.line.moves[p])).length
    : 0;
  const totalUser = (testedPlies.length + autoSkippedCnt) || userPlies.length;
  const missedSet = S.plyMissed || new Set();
  const cleanCnt = Math.max(0, totalUser - [...missedSet].filter(p => p >= S.autoTo).length);
  const refreshLiveScan = () => {
    if(typeof GAME_SCAN !== 'undefined' && GAME_SCAN && GAME_SCAN.source === 'raw'){
      if(typeof refreshLiveScanResolution === 'function') refreshLiveScanResolution(GAME_SCAN);
    } else if(typeof GAME_CACHE !== 'undefined' && GAME_CACHE && GAME_CACHE.games && GAME_CACHE.games.length && typeof recomputeGameScan === 'function') recomputeGameScan();
    else if(typeof refreshLiveScanResolution === 'function') refreshLiveScanResolution();
  };

  if(S.ghostDuel && S.ghostDuel.active){
    S.graded = true;
    const duel = S.ghostDuel;
    const myElapsedMs = Math.max(100, nowFinish - (duel.startMs || S.lineT0 || nowFinish));
    const mySlips = missedSet.size;
    if(duel.clash && Array.isArray(duel.clash.lines)){
      const cl = duel.clash;
      const broIt = (Array.isArray(cl.broItems) && cl.broItems[cl.idx]) ? cl.broItems[cl.idx] : null;
      if(!Array.isArray(cl.results)) cl.results = [];
      cl.results.push({
        line: S.line,
        lineId: S.line.id,
        name: S.line.n,
        plies: S.line.moves.length,
        slips: mySlips,
        elapsedMs: myElapsedMs,
        broSlips: broIt ? (broIt.slips || 0) : 0,
        broElapsedMs: broIt ? (broIt.elapsedMs || 0) : 0
      });
      if(cl.idx + 1 < cl.lines.length){
        cl.idx++;
        const nextIt = (Array.isArray(cl.broItems) && cl.broItems[cl.idx]) ? cl.broItems[cl.idx] : null;
        duel.matchedLine = cl.lines[cl.idx];
        duel.elapsedMs = nextIt ? (nextIt.elapsedMs || 0) : 0;
        duel.slips = nextIt ? (nextIt.slips || 0) : 0;
        duel.done = false;
        beep('ok'); haptic(16);
        showToast('⚔️ Clash ' + cl.idx + '/' + cl.lines.length + ' done!');
        syncSubRunnerState();
        startLine(false);
        return;
      }
      duel.active = false;
      duel.done = true;
      const myTotalSlips = cl.results.reduce((a, x) => a + (x.slips || 0), 0);
      const myTotalMs = cl.results.reduce((a, x) => a + (x.elapsedMs || 0), 0);
      const isFreshCreate = !!cl.isFreshCreate;
      const tie = !isFreshCreate && myTotalSlips === cl.broTotalSlips && Math.abs(myTotalMs - cl.broTotalMs) <= 200;
      const won = isFreshCreate ? true : (!tie && ((myTotalSlips < cl.broTotalSlips) || (myTotalSlips === cl.broTotalSlips && myTotalMs < cl.broTotalMs)));
      duel.won = won;
      duel.tie = tie;
      duel.myElapsedMs = myTotalMs;
      duel.mySlips = myTotalSlips;
      if(!isFreshCreate){
        recordRivalOutcome('clash', { won, tie, nowMs: nowFinish });
      }
      const replyCode = (typeof encodeOr2ClashCode === 'function')
        ? encodeOr2ClashCode({
            items: cl.results.map(x => ({ line: x.line, plies: x.plies, slips: x.slips, elapsedMs: x.elapsedMs })),
            isReply: !isFreshCreate,
            nowMs: nowFinish
          })
        : '';
      duel.replyCode = replyCode;
      syncSubRunnerState();
      S.planRevealed = true;
      S.lastFinish = {
        mode: 'ghostDuel',
        isClash: true,
        isFreshCreate,
        line: S.line,
        duel,
        clash: cl,
        won,
        tie,
        myElapsedMs: myTotalMs,
        mySlips: myTotalSlips,
        broElapsedMs: cl.broTotalMs || 0,
        broSlips: cl.broTotalSlips || 0,
        replyCode,
        elapsedSec,
        cleanCnt,
        totalUser
      };
      if(isFreshCreate){ beep('ok'); haptic(20); setMsg('⚔️ Hub Clash ready - copy OR2 code for Bro!', 'ok'); }
      else if(tie){ beep('ok'); haptic(18); setMsg('🤝 Hub Clash Draw!', 'info'); }
      else if(won){ beep('ok'); haptic(20); setMsg('🏆 Won 3-Line Hub Clash vs Bro!', 'ok'); }
      else { beep('bad'); haptic([30, 25, 30]); setMsg('👻 Bro wins Hub Clash - rematch or reply!', 'info'); }
      render();
      return;
    }
    duel.active = false;
    duel.done = true;
    const tie = mySlips === duel.slips && Math.abs(myElapsedMs - duel.elapsedMs) <= 200;
    const won = !tie && ((mySlips < duel.slips) || (mySlips === duel.slips && myElapsedMs < duel.elapsedMs));
    duel.won = won;
    duel.tie = tie;
    duel.myElapsedMs = myElapsedMs;
    duel.mySlips = mySlips;
    recordRivalOutcome('duel', { won, tie, nowMs: nowFinish });
    const replyCode = (typeof encodeOr1GhostCode === 'function')
      ? encodeOr1GhostCode({ line: S.line, slips: mySlips, elapsedMs: myElapsedMs, isReply: true, nowMs: nowFinish })
      : '';
    duel.replyCode = replyCode;
    syncSubRunnerState();
    S.planRevealed = true;
    S.lastFinish = {
      mode: 'ghostDuel',
      line: S.line,
      duel,
      won,
      tie,
      myElapsedMs,
      mySlips,
      replyCode,
      elapsedSec,
      cleanCnt,
      totalUser
    };
    if(tie){ beep('ok'); haptic(18); setMsg('🤝 Ghost Duel Draw!', 'info'); }
    else if(won){ beep('ok'); haptic(20); setMsg('🏆 Won Ghost Duel vs Bro!', 'ok'); }
    else { beep('bad'); haptic([30, 25, 30]); setMsg('👻 Bro wins this round — rematch or reply!', 'info'); }
    render();
    return;
  }

  if(S.revengeBounty){
    S.graded = true;
    const b = S.revengeBounty;
    const ok = missedSet.size === 0 && !S.usedHint;
    if(ok){
      resolveBountyFromRun(b, nowFinish);
      beep('ok'); haptic(20);
      showToast('⚔️ Revenge claimed vs ' + (b.opponentName || 'Opponent') + '!');
      setMsg('⚔️ Revenge claimed vs ' + (b.opponentName || 'Opponent') + ' (ungraded).', 'ok');
    } else {
      beep('bad'); haptic(18);
      setMsg('Missed the revenge move — tap ↺ Restart to claim it.', 'bad');
    }
    S.lastFinish = { mode: 'practice', ok, line: S.line, elapsedSec, cleanCnt, totalUser, highlights: [], newAuto: 0 };
    S.planRevealed = true;
    render();
    return;
  }

  const finishLockPip = (S.lockIn && S.lockIn.active && Array.isArray(S.lockIn.queue)) ? (S.lockIn.queue[S.lockIn.idx] || null) : null;
  if(finishLockPip && !finishLockPip.graded){
    S.graded = true;
    const ok = missedSet.size === 0 && !S.usedHint;
    if(finishLockPip.type === 'revenge' && finishLockPip.bounty && ok){
      resolveBountyFromRun(finishLockPip.bounty, nowFinish);
    }
    beep(ok ? 'ok' : 'bad'); haptic(18);
    S.lastFinish = { mode: 'practice', ok, line: S.line, elapsedSec, cleanCnt, totalUser, highlights: [], newAuto: 0 };
    S.planRevealed = true;
    if(typeof renderDailyBar === 'function') renderDailyBar();
    render();
    completeCurrentLockInPip(ok);
    return;
  }

  if(S.spotDrill && S.spotCur){
    S.graded=true;
    const ok = missedSet.size===0 && !S.usedHint;
    if(ok){
      S.spotCleared++;
      const pe = POS_ERR[S.spotCur.key];
      const st = posErrStatus(pe, Date.now());
      if(S.spotCur.live) refreshLiveScan();
      beep('ok'); haptic(18);
      if(st && st.tier==='fixed') setMsg('Spot fixed (3/3). Next…','ok');
      else if(pe && pe.streak===2 && pe.lastOk && (Date.now() - pe.lastOk) < 10*MIN) setMsg('Clean · streak 2/3 (confirm in 10m+)','ok');
      else if(S.spotCur.live && !pe) setMsg('Live spot clean! Next…','ok');
      else setMsg('Clean · streak '+(pe?pe.streak:1)+'/3','ok');
    } else {
      S.spotQueue.splice(Math.min(3, S.spotQueue.length), 0, S.spotCur);
      setMsg('Missed — re-queued 3 spots ahead.','bad');
    }
    render();
    if(ok){
      const tk=S.token;
      setTimeout(()=>{
        if(tk!==S.token || !S.spotDrill || !S.done) return;
        const advanceSpot = ()=>{ if(tk===S.token && S.spotDrill && S.done) startLine(true); };
        if((typeof isDrillUiPaused === 'function' && isDrillUiPaused()) || (typeof document !== 'undefined' && document.visibilityState === 'hidden')){
          deferredAdvanceFn = advanceSpot;
          deferredAdvanceToken = tk;
          return;
        }
        advanceSpot();
      }, 650);
    }
    return;
  }
  if(S.mode==='blitz'){
    if(S.blitz.active && !S.blitz.over){
      if(S.blitz.isDailySeed){
        if(!Array.isArray(S.blitz.cardResults)) S.blitz.cardResults = [];
        S.blitz.cardResults.push(!S.blitz.lineMistake ? 'clean' : 'miss');
      }
      if(!S.blitz.lineMistake){
        S.blitz.score++; S.blitz.streak++;
        if(S.blitz.streak>S.blitz.maxStreak) S.blitz.maxStreak=S.blitz.streak;
        const bonus = (!S.blitz.isDailySeed && S.blitz.dur>0) ? (S.blitz.streak>=3 ? 6 : 5) : 0;
        if(bonus) S.blitz.timeLeft+=bonus;
        beep('ok');
        setMsg('+1'+(bonus?' (+'+bonus+'s)':'')+' · Next','ok');
      } else {
        setMsg('Line cleared — next','');
      }
      render();
      const tk=S.token;
      setTimeout(()=>{
        if(tk!==S.token || !S.blitz.active || S.blitz.over) return;
        const advanceBlitz = ()=>{ if(tk===S.token && S.blitz.active && !S.blitz.over){ S.line=pickBlitzLine(); startLine(false); } };
        if((typeof isDrillUiPaused === 'function' && isDrillUiPaused()) || (typeof document !== 'undefined' && document.visibilityState === 'hidden')){
          deferredAdvanceFn = advanceBlitz;
          deferredAdvanceToken = tk;
          return;
        }
        advanceBlitz();
      }, 420);
    }
    return;
  }
  let shouldAutoNext = false;
  S.planRevealed = (S.mode==='learn' || !S.recallMode);
  if(S.mode==='drill' && !S.graded && S.intro){
    S.graded=true; S.runsSinceRetry++; S.runSeq = (S.runSeq || 0) + 1; S.learnStreak = 0;
    const cfg = ankiCfg(), now = Date.now();
    const r=ST[S.line.id]||(ST[S.line.id]={reps:0,ivl:0,S:0,D:5.0,ease:2.5,due:0,lastRev:0,lapses:0,s:0,state:'new',step:0,leech:0});
    bumpNewToday(S.line.id);
    if(S.sel === 'random' && isQueueLine(S.line) && S.line.id !== (S.newRot && S.newRot.lastLineId)) noteNewLineRotation(S.line);
    if(S.stageIntroEndPly > 0 && S.stageIntroEndPly < S.line.moves.length) r.depthPly = S.stageIntroEndPly;
    else delete r.depthPly;
    r.seen=1; r.m13=1; r.m15=1; r.m16=1; r.m17=1; r.m18=1; r.m23=1; r.m38=2; r.state='learning'; r.step=0; r.reps=Math.max(r.reps||0,1); r.D=fsrsInitD(3); r.dDay=localDayKey(new Date(now)); r.dDayBump=0; delete r.hardRun; r.partialRun=0; r.warmupPending=1; r.learnTs=now; r.modTs=now; r.ivl=cfg.learnSteps[0]/1440; r.due=now+cfg.learnSteps[0]*MIN; save();
    enqueueRetry(S.line.id);
    S.recentGids = [S.line.gid].concat((S.recentGids||[]).filter(g=>g!==S.line.gid)).slice(0,2);
    beep('ok'); haptic(20);
    S.planRevealed=true;
    S.lastFinish={mode:'intro', line:S.line, elapsedSec, cleanCnt:totalUser, totalUser, stageEndPly:effEndFinish, highlights:S.lineHighlights.slice(), newAuto:S.lineNewAuto};
    setMsg('Moves seen — warm-up soon, then a '+cfg.learnSteps[0]+'m full lock-in check.','ok');
  } else if(S.mode==='drill' && !S.graded && S.extIntro){
    S.graded=true; S.runsSinceRetry++; S.runSeq = (S.runSeq || 0) + 1; S.learnStreak = 0;
    const cfg = ankiCfg(), now = Date.now();
    const r = ST[S.line.id];
    if(r){
      delete r.extFromPly;
      if(r.state === 'review') r.extPending = 1;
      else delete r.extPending;
      r.warmupPending = 1;
      r.learnTs = now; r.modTs = now;
      r.due = now + cfg.learnSteps[0] * MIN;
      save();
    }
    enqueueRetry(S.line.id);
    delete S.retryPly[S.line.id]; delete S.retryLeft[S.line.id]; S.spotOnly.delete(S.line.id);
    S.recentGids = [S.line.gid].concat((S.recentGids||[]).filter(g=>g!==S.line.gid)).slice(0,2);
    beep('ok'); haptic(20);
    S.planRevealed=true;
    S.lastFinish={mode:'extIntro', line:S.line, elapsedSec, cleanCnt:totalUser, totalUser, highlights:S.lineHighlights.slice(), newAuto:S.lineNewAuto};
    setMsg('New tail moves seen — warm-up soon, then a '+cfg.learnSteps[0]+'m check (FSRS schedule kept).','ok');
  } else if(S.mode==='drill' && !S.graded && S.stageIntro){
    S.graded=true; S.runsSinceRetry++; S.runSeq = (S.runSeq || 0) + 1; S.learnStreak = 0;
    const cfg = ankiCfg(), now = Date.now();
    const r = ST[S.line.id];
    if(r){
      r.warmupPending = 1;
      r.learnTs = now; r.stageIntroTs = now; r.modTs = now;
      r.due = now + cfg.learnSteps[0] * MIN;
      save();
    }
    enqueueRetry(S.line.id);
    delete S.retryPly[S.line.id]; delete S.retryLeft[S.line.id]; S.spotOnly.delete(S.line.id);
    S.recentGids = [S.line.gid].concat((S.recentGids||[]).filter(g=>g!==S.line.gid)).slice(0,2);
    beep('ok'); haptic(20);
    S.planRevealed=true;
    S.lastFinish={mode:'stageIntro', line:S.line, elapsedSec, cleanCnt:totalUser, totalUser, stageEndPly:effEndFinish, highlights:S.lineHighlights.slice(), newAuto:S.lineNewAuto};
    setMsg('New stage moves seen - warm-up soon, then a '+cfg.learnSteps[0]+'m check.','ok');
  } else if(S.mode==='drill' && !S.graded){
    S.graded=true;
    const slowestMove = (S.moveTimes||[]).filter(t=>!t.afk && t.ply>=S.autoTo).sort((a,b)=>b.sec-a.sec)[0] || null;
    let toastMsg = '';
    if(S.ungradedReplay){
      const ok = missedSet.size === 0 && !S.usedHint;
      if(ok){
        beep('ok'); haptic(18);
        S.planCollapsed = true; shouldAutoNext = true;
        setMsg('Practice replay clean — FSRS grade from initial attempt kept.', 'ok');
      } else {
        setMsg('Practice replay finished (' + missedSet.size + ' slip' + (missedSet.size===1?'':'s') + ') — initial FSRS grade kept.', 'info');
      }
      S.lastFinish = {
        mode:'practice', ok, line:S.line, elapsedSec, cleanCnt, totalUser,
        slowestMove, highlights:S.lineHighlights.slice(), newAuto:S.lineNewAuto
      };
    } else {
    S.runsSinceRetry++; S.runSeq = (S.runSeq || 0) + 1;
    S.recentGids = [S.line.gid].concat((S.recentGids||[]).filter(g=>g!==S.line.gid)).slice(0,2);
    if(S.spotOnly.has(S.line.id) && S.isFromRetry){
      S.spotOnly.delete(S.line.id);
      if(missedSet.size===0 && !S.usedHint){
        delete S.retryPly[S.line.id]; delete S.retryLeft[S.line.id];
        beep('ok'); haptic(18);
        S.planCollapsed = true; shouldAutoNext = true;
        setMsg('Slip reinforced — schedule kept.','ok');
        S.lastFinish={mode:'reinforce', ok:true, line:S.line, elapsedSec, cleanCnt, totalUser, slowestMove, highlights:S.lineHighlights.slice(), newAuto:S.lineNewAuto};
      } else {
        const rem = (S.retryLeft[S.line.id] || 0) - 1;
        if(rem > 0){
          const touched=[...new Set([...missedSet, ...(S.plyHinted||[])])];
          if(touched.length) S.retryPly[S.line.id]=Math.min(...touched);
          S.retryLeft[S.line.id]=rem;
          enqueueRetry(S.line.id);
          S.spotOnly.add(S.line.id);
          setMsg('Still shaky — queued one more slip retry.','bad');
        } else {
          delete S.retryPly[S.line.id]; delete S.retryLeft[S.line.id];
          setMsg('Still shaky — will re-check on your next due pass.','bad');
        }
        S.lastFinish={mode:'reinforce', ok:false, line:S.line, elapsedSec, cleanCnt, totalUser, slowestMove, highlights:S.lineHighlights.slice(), newAuto:S.lineNewAuto};
      }
    } else {
      const mp = missedSet.size;
      const cfg = ankiCfg();
      const playedTimes = (S.moveTimes || []).filter(t => t && !t.afk && t.ply >= S.autoTo && typeof t.sec === 'number' && Number.isFinite(t.sec));
      const slowestPlayedSec = playedTimes.length ? Math.max(...playedTimes.map(t => t.sec)) : 0;
      const minPlayedSec = playedTimes.length ? Math.min(...playedTimes.map(t => t.sec)) : 0;
      const avgPlayedSec = playedTimes.length ? (playedTimes.reduce((sum, t) => sum + t.sec, 0) / playedTimes.length) : 0;
      const validTiming = playedTimes.length === testedPlies.length && testedPlies.length > 0 && !(elapsedSec <= 1 && slowestPlayedSec <= 0.15);
      const gr = evaluateDrillGrade(S.line, missedSet, S.plyHinted, slowestMove, recOf(S.line), cfg, {
        attemptedCount: Math.max(4, testedPlies.length + autoSkippedCnt),
        testedUserMoves: testedPlies.length,
        endPly: effEndFinish,
        autoTo: S.autoTo,
        usedHint: !!S.usedHint,
        misclickUsed: !!S.misclickUsed,
        fromRetry: !!S.isFromRetry,
        elapsedSec,
        validTiming,
        minPlayedSec,
        slowestPlayedSec,
        avgPlayedSec,
        plyFailCnt: S.plyFailCnt,
        plyHintLevel: S.plyHintLevel,
        now: nowFinish
      });
      const q = gr.q;
      const fullTouched = new Set([...missedSet, ...(S.plyHinted || [])]);
      const testedDenom = (testedPlies.length + autoSkippedCnt) || userPlies.length || 1;
      const testedClean = Math.max(0, testedDenom - [...fullTouched].filter(p => p >= S.autoTo && userPlies.includes(p)).length);
      const acc = testedClean / testedDenom;
      if(typeof ensureTodayTracker === 'function') ensureTodayTracker(nowFinish);
      if(S.todayBeforeS && !S.todayBeforeS.has(S.line.id)){
        const rbPre = recOf(S.line);
        const preS = (rbPre.state === 'review')
          ? (rbPre.S || rbPre.ivl || 0)
          : (rbPre.state === 'relearning' ? Math.max(rbPre.S || 0, rbPre.postRelearnS || 0, rbPre.prevIvl || 0) : 0);
        S.todayBeforeS.set(S.line.id, preS);
      }
      const curSkip = S.autoTo > 0 ? S.autoTo : 0;
      const priorClean = (REVLOG || []).filter(e =>
        e && e.id === S.line.id && !e.abandoned && !e.flag && e.ovr !== 'shaky' &&
        (e.q === 'good' || e.q === 'easy') && (e.mp || 0) === 0 && (e.sec || 0) > 0 &&
        !(e.sec <= 1 && typeof e.maxSec === 'number' && e.maxSec <= 0.15) &&
        (curSkip > 0 ? e.sk === curSkip : !e.sk)
      );
      const priorCleanCnt = priorClean.length;
      const priorCleanBestSec = priorCleanCnt ? Math.min(...priorClean.map(e => e.sec)) : 0;
      const fullUserPlies = getUserTurnPlies(S.line);
      const nowAllAuto = fullUserPlies.length > 0 && fullUserPlies.every(p => isAutoPos(S.line.keys && S.line.keys[p], nowFinish, S.line.moves && S.line.moves[p]));
      const newlyAllAuto = !S.runPreAllAuto && nowAllAuto;
      const recBeforeStage = recOf(S.line);
      const stageIntroMissOnly = !!(recBeforeStage.stageIntroFromPly > 0 && fullTouched.size > 0 && [...fullTouched].every(p => p >= recBeforeStage.stageIntroFromPly));
      const earliestSlipPly = fullTouched.size ? Math.min(...fullTouched) : -1;
      const firstSlipPly = (gr.primaryPly >= 0 ? gr.primaryPly : (missedSet.size ? Math.min(...missedSet) : -1));
      const cmF = computeCollapseMeta(missedSet, S.plyHinted, S.plyHintLevel, testedClean, testedDenom, S.line.id, nowFinish);
      const r = gradeAnki(S.line, q, {fromRetry: S.isFromRetry, isHesitation: gr.isHesitation, autoEasy: !!gr.autoEasy, zone: gr.zone, acc, totalUser: userPlies.length, maxFail: gr.maxFail || 0, stageIntroMissOnly, isCollapse: cmF.isCollapse, repeatCollapseToday: cmF.repeatCollapseToday, firstSlipPly, earliestSlipPly, inRunSandboxPeek: !!S.inRunSandboxPeek});
      S.learnStreak = (r.before.state === 'learning' || !!r.before.extPending) ? ((S.learnStreak || 0) + 1) : 0;
      const revFlag = r.stageIntroRetry ? 'si' : (r.warmup ? 'w' : (r.retryCleared ? 'rc' : (r.peekConfirm ? 'pk' : (r.sameDayRepeat ? 'sd' : (r.early ? 'e' : '')))));
      const revlogIdx = pushRevlog({
        ts:Date.now(), id:S.line.id, gid:S.line.gid, q, zone:gr.zone,
        st:r.before.state, ivl:r.ivl, S:r.S||0, D:r.D||5,
        sec:elapsedSec, maxSec:slowestMove?slowestMove.sec:0, mp,
        ...(curSkip > 0 ? {sk: curSkip} : {}),
        ...(gr.maxFail >= 2 ? {gf: gr.maxFail} : {}),
        ...(revFlag ? {flag:revFlag} : {})
      });
      const missed=[...missedSet];
      const preservedConfusion = (S.firstWrong && S.firstWrong.confusion && S.firstWrong.confusion.hubPk)
        ? S.firstWrong.confusion
        : ((S.lastWrong && S.lastWrong.confusion && S.lastWrong.confusion.hubPk)
          ? S.lastWrong.confusion
          : ((S.lastWrong && S.lastWrong.confusion) || (S.firstWrong && S.firstWrong.confusion) || null));
      S.lastFinish={
        mode:'drill', line:S.line, before:r.before, res:r, elapsedSec, cleanCnt, totalUser, q, usedHint:!!S.usedHint,
        gradeReason:gr.reason, gradeZone:gr.zone, isHesitation:gr.isHesitation, slowestMove, revlogIdx,
        firstSlipPly:(earliestSlipPly >= 0 ? earliestSlipPly : (gr.primaryPly >= 0 ? gr.primaryPly : (missed.length ? Math.min(...missed) : -1))),
        lastWrong:S.lastWrong||S.firstWrong||null, confusion:preservedConfusion,
        isCollapse:cmF.isCollapse, stageRestaged:!!r.stageRestaged,
        highlights:S.lineHighlights.slice(), newAuto:S.lineNewAuto, overridden:null,
        runPreLive:(S.runPreLive || []).slice(), newlyAllAuto, priorCleanCnt, priorCleanBestSec,
        stageEndPly:effEndFinish, stageUnlocked:!!r.stageUnlocked, stageNextPly:r.stageNextPly||0
      };
      maybeResetSession(Date.now());
      const countsForSession = !r.warmup && !r.stageIntroRetry && !r.retryCleared && !r.sameDayRepeat && !(r.early && r.before && r.before.state !== 'review');
      if(countsForSession) S.sessionStats.done++;
      renderStudyTime();
      const nextWhen = fmtDueOffset(r.due, Date.now(), r.state);
      const nextPhrase = nextWhen === 'tomorrow' ? 'tomorrow' : ('in ' + nextWhen);
      if(q==='good' || q==='easy'){
        beep('ok'); haptic(gr.isHesitation ? 14 : 20);
        dropRetry(S.line.id);
        delete S.retryPly[S.line.id]; delete S.retryLeft[S.line.id]; S.spotOnly.delete(S.line.id);
        const isMatureClean = !r.warmup && !r.retryCleared && !r.peekConfirm && (r.early || (r.state==='review' && (r.reps||0)>=3));
        S.planCollapsed = isMatureClean;
        shouldAutoNext = isMatureClean && !r.leechHit && !gr.isHesitation && !r.stageUnlocked;
        if(r.warmup) setMsg((r.state==='review' && !r.extPending && !(r.stageIntroFromPly > 0)) ? 'Warm-up clean — wait 5m after Learn peek for the real review.' : ('Warm-up clean — wait '+cfg.learnSteps[0]+'m for the real lock-in check.'),'ok');
        else if(r.retryCleared) setMsg('Retry cleared — '+cfg.learnSteps[0]+'m full pass next to graduate.','ok');
        else if(r.peekConfirm) setMsg('Peek confirmed - schedule kept ('+fmtInterval(r.ivl)+'), re-check tomorrow.','ok');
        else if(gr.isHesitation) setMsg(r.sameDayRepeat ? (gr.reason+' (same-day practice — schedule kept)') : (gr.reason+' — next review '+nextPhrase),'info');
        else if(r.sameDayRepeat) setMsg('Clean (same-day practice — schedule kept at '+fmtInterval(r.ivl)+')','ok');
        else if(r.early) setMsg('Clean (early — next review '+nextPhrase+')','ok');
        else if(gr.autoEasy) setMsg('Fluent - next review '+nextPhrase,'ok');
        else setMsg('Clean — next review '+nextPhrase,'ok');
        if(r.before.state !== 'review' && r.state === 'review'){
          S.sessionStats.lockedIn++;
          toastMsg = 'Locked in: '+S.line.n+' → '+nextWhen;
          if(typeof DAILY_STAT !== 'undefined' && DAILY_STAT && DAILY_STAT.snap && DAILY_STAT.snap.newAllow === 0 && typeof effectiveNewCap === 'function' && effectiveNewCap(nowFinish) > 0 && typeof refreshDailySnap === 'function'){
            refreshDailySnap(nowFinish);
          }
        }
      } else {
        const retryKind = applyPostMissRetryPolicy(S.line, q, r, [...fullTouched], mp, !!S.usedHint, cmF.isCollapse);
        const back=fmtInterval(Math.max(0,(r.due-Date.now())/DAY));
        if(r.stageIntroRetry){
          setMsg('New stage still settling - back in '+cfg.learnSteps[0]+'m (schedule kept).','info');
        } else if(r.warmup){
          setMsg((gr.reason || 'Warm-up slip')+' - back in '+back+' (schedule kept).','info');
        } else if(r.tailGrad){
          S.sessionStats.lockedIn++;
          if(typeof DAILY_STAT !== 'undefined' && DAILY_STAT && DAILY_STAT.snap && DAILY_STAT.snap.newAllow === 0 && typeof effectiveNewCap === 'function' && effectiveNewCap(nowFinish) > 0 && typeof refreshDailySnap === 'function'){
            refreshDailySnap(nowFinish);
          }
          toastMsg = 'Provisional check (tail retry): '+S.line.n+' → '+nextWhen;
          setMsg((gr.reason || 'Late tail slip')+' — provisional '+nextWhen+' check'+(retryKind==='spot'?' + tail retry queued':''),'info');
        } else if(r.provGrad){
          S.sessionStats.lockedIn++;
          if(typeof DAILY_STAT !== 'undefined' && DAILY_STAT && DAILY_STAT.snap && DAILY_STAT.snap.newAllow === 0 && typeof effectiveNewCap === 'function' && effectiveNewCap(nowFinish) > 0 && typeof refreshDailySnap === 'function'){
            refreshDailySnap(nowFinish);
          }
          toastMsg = 'Provisional check (slip retry): '+S.line.n+' → '+nextWhen;
          setMsg((gr.reason || '2nd minor slip')+' — provisional '+nextWhen+' check'+(retryKind==='spot'?' + slip retry queued':''),'info');
        } else if(r.partialConfirm){
          setMsg((gr.reason || 'Minor slip')+' — FSRS kept ('+fmtInterval(r.ivl)+'), 1d confirm'+(retryKind==='spot'?' + slip retry queued':''),'info');
        } else if(r.sameDayRepeat){
          setMsg((gr.reason || 'Slip')+' — same-day practice (FSRS kept).','info');
        } else if((q==='partial' || q==='again') && r.early){
          setMsg((gr.reason || 'Minor slip')+' — early practice (FSRS kept)'+(retryKind==='spot'?' + slip retry queued':''),'info');
        } else if(q==='partial'){
          setMsg((gr.reason || (mp?'One slip':'Hint used'))+(retryKind==='retry' ? (' — retry queued (next '+back+')') : (' — back in '+back)),'bad');
        } else {
          setMsg((gr.reason || ('Missed '+mp+' moves'))+(retryKind==='retry' ? (' — retry queued (next '+back+')') : (cmF.isCollapse ? (' — try Walkthrough below (back in '+back+')') : (' — back in '+back))),'bad');
        }
      }
      if(!toastMsg && countsForSession && S.sessionStats.done > 0 && S.sessionStats.done % 5 === 0){
        toastMsg = S.sessionStats.done + ' lines reviewed this session';
      }
      if(!S.spotDrill) noteLineTime(elapsedSec);
    }
    const hitGoal = checkDailyGoal();
    if(hitGoal && !S.sessionStats.goalToasted){
      S.sessionStats.goalToasted = true;
      const dp = dailyProgress();
      toastMsg = 'Daily target complete ('+dp.done+'/'+dp.target+')';
    }
    if(toastMsg) showToast(toastMsg);
    }
  } else if(S.mode==='learn'){
    S.lastFinish={mode:'learn', line:S.line, elapsedSec, totalUser};
    setMsg(isNew(S.line) ? 'Lesson complete — tap ⚡ Drill This Line below to start learning it.' : 'Lesson complete — review the plan or drill it.','ok');
  }
  if(S.mode==='drill') refreshLiveScan();
  const isGradedLockInDone = !!(S.mode==='drill' && S.lockIn && S.lockIn.active);
  if(S.mode==='drill'){
    S.uiPauseOverride = false;
    cancelAutoNext();
    if(S.autoNext && !S.intro && !S.extIntro && !S.stageIntro && !isGradedLockInDone && shouldAutoNext){
      const tk = S.token;
      S.autoNextTimer = setTimeout(()=>{
        S.autoNextTimer = 0;
        if(tk===S.token && !S.sandbox && !S.workout && !S.inRewindPhase && !(typeof isDrillUiPaused==='function' && isDrillUiPaused()) && S.mode==='drill' && S.done && !(S.lastFinish && S.lastFinish.overridden)) advanceNextLine();
      }, 1600);
    }
  }
  buildTabs(); buildSel(); render();
  if(isGradedLockInDone){
    const actLockEnd = (S.lockIn && S.lockIn.active && Array.isArray(S.lockIn.queue)) ? (S.lockIn.queue[S.lockIn.idx] || null) : null;
    const lockPipClean = !(actLockEnd && actLockEnd.penalized) && (!S.plyMissed || S.plyMissed.size === 0) && !S.usedHint;
    completeCurrentLockInPip(lockPipClean);
  }
}

// Transposition-aware move lookup via ACTIVE_POS_INDEX
function altLine(m){
  if(!S.line || !ACTIVE_POS_INDEX || !ACTIVE_POS_INDEX[S.line.side]) return null;
  const pk = posKey(S.pos);
  const arr = ACTIVE_POS_INDEX[S.line.side].get(pk) || [];
  const entry = arr.find(e => e.move.from===m.from && e.move.to===m.to && (e.move.promo||'')===(m.promo||''));
  if(!entry) return null;
  const curTab = TABS[S.tab];
  const isDueTab = !!(curTab && curTab.isDueTab);
  const isMixTab = !!(curTab && S.tab === TABS.length - 1 && !curTab.gid && !curTab.isDueTab);
  const globalMix = isDueTab || isMixTab;
  const cands = entry.lines.filter(x => x.l && x.l.id !== S.line.id && tierOf(x.l)!=='off' && x.nextPly <= x.l.moves.length);
  if(!cands.length) return null;
  let pick = null;
  if(!globalMix){
    pick = cands.find(x => x.l.gid===S.line.gid && passF(x.l) && tierOf(x.l)==='core')
      || cands.find(x => x.l.gid===S.line.gid && passF(x.l))
      || cands.find(x => x.l.gid===S.line.gid);
  } else if(isDueTab){
    pick = cands.find(x => isQueueLine(x.l) && passStruct(x.l))
      || cands.find(x => isActiveLine(x.l) && tierOf(x.l)==='core' && passF(x.l))
      || cands.find(x => isActiveLine(x.l) && tierOf(x.l)==='core')
      || cands.find(x => isActiveLine(x.l));
  } else {
    pick = cands.find(x => isActiveLine(x.l) && passStruct(x.l) && (S.filt !== 'core' || isQueueLine(x.l)))
      || cands.find(x => isActiveLine(x.l) && tierOf(x.l)==='core' && passF(x.l))
      || cands.find(x => isActiveLine(x.l) && tierOf(x.l)==='core')
      || cands.find(x => isActiveLine(x.l));
  }
  if(!pick) return null;
  let samePrefix = (pick.nextPly - 1 === S.ply);
  if(samePrefix && S.line.keys && pick.l.keys){
    for(let p = 0; p < S.ply; p++){
      if(S.line.keys[p] !== pick.l.keys[p]){ samePrefix = false; break; }
    }
  }
  const transposed = !samePrefix;
  return { line: pick.l, nextPly: pick.nextPly, move: pick.l.moves[pick.nextPly - 1], transposed };
}

function recordMoveThinkTime(ply){
  if(S.mode !== 'drill' || S.intro || S.extIntro || S.stageIntro || isUngradedRun()) return;
  if(!S.moveT0 || !S.plyTimeRecorded || S.plyTimeRecorded.has(ply)) return;
  const now = Date.now();
  const extraPaused = S.moveHiddenAt ? Math.max(0, now - S.moveHiddenAt) : 0;
  const rawSec = Math.max(0.1, (now - S.moveT0 - (S.movePausedMs || 0) - extraPaused) / 1000);
  const afk = rawSec > 25;
  const sec = Math.round(Math.min(25, rawSec) * 10) / 10;
  S.moveTimes = S.moveTimes || [];
  const prev = S.moveTimes.find(t => t.ply === ply);
  if(prev){
    if(!afk && (prev.afk || sec > prev.sec)){ prev.sec = sec; prev.afk = false; }
  } else {
    S.moveTimes.push({ ply, san: (S.line && S.line.sans && S.line.sans[ply]) || '', sec, afk });
  }
  S.plyTimeRecorded.add(ply);
}
function promptPromotionChoice(side, onPick){
  dismissPromoModal();
  const tk=S.token;
  const PROMO_NAMES={Q:'Queen',N:'Knight',R:'Rook',B:'Bishop'};
  const wrap=document.createElement('div');
  wrap.id='promoModal';
  wrap.setAttribute('role','dialog');
  wrap.setAttribute('aria-modal','true');
  wrap.setAttribute('aria-label','Choose promotion piece');
  wrap.style.cssText='position:fixed;inset:0;z-index:9999;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center';
  wrap.style.display='flex';
  const box=document.createElement('div');
  box.style.cssText='background:#22262e;border:1px solid #444c56;border-radius:12px;padding:10px 14px;display:flex;gap:10px;box-shadow:0 10px 30px rgba(0,0,0,.5)';
  ['Q','N','R','B'].forEach(code=>{
    const b=document.createElement('button');
    b.type='button';
    b.textContent=GLYPH[code];
    b.setAttribute('aria-label','Promote to '+(PROMO_NAMES[code]||code));
    b.className=side==='w'?'pw':'pb';
    b.style.cssText='font-size:32px;width:52px;height:52px;border-radius:10px;border:1px solid #3a424d;background:#16181c;cursor:pointer';
    b.onclick=()=>{
      if(typeof document !== 'undefined' && document.getElementById && document.getElementById('promoModal') === wrap){
        dismissPromoModal();
        if(typeof syncDrillPauseState==='function') syncDrillPauseState();
      }
      if(tk!==S.token) return;
      onPick(code);
    };
    box.appendChild(b);
  });
  wrap.onclick=e=>{ if(e.target===wrap && typeof document !== 'undefined' && document.getElementById && document.getElementById('promoModal') === wrap){ dismissPromoModal(); if(typeof syncDrillPauseState==='function') syncDrillPauseState(); } };
  wrap.appendChild(box);
  document.body.appendChild(wrap);
  if(typeof openDialogFocus==='function') openDialogFocus(wrap);
  if(typeof syncDrillPauseState==='function') syncDrillPauseState(true);
}

function attemptMove(fromSq, toSq, chosenPromo){
  if(S.sandbox){
    if(isSparEngineTurn()) return;
    const cur=sbCurrentPos();
    if(!chosenPromo && typeof needsPromoChoice==='function' && needsPromoChoice(cur, fromSq, toSq)){
      promptPromotionChoice(cur.turn, pr=>attemptMove(fromSq, toSq, pr));
      return;
    }
    const m=userMove(cur, fromSq, toSq, chosenPromo);
    if(!m){
      S.flash=toSq; S.sbSelSq=-1; beep('bad'); render();
      const tk=S.token; setTimeout(()=>{ if(tk===S.token){S.flash=-1;render();} },260);
      return;
    }
    sbPlayMove(m);
    return;
  }
  if(S.workout){ attemptWorkoutMove(fromSq, toSq, chosenPromo); return; }
  if(!userTurn()) return;
  if(!chosenPromo && typeof needsPromoChoice==='function' && needsPromoChoice(S.pos, fromSq, toSq)){
    if((S.mode==='learn' || S.intro || S.extIntro || S.stageIntro) && S.line && S.line.moves[S.ply] && S.line.moves[S.ply].from===fromSq && S.line.moves[S.ply].to===toSq){
      chosenPromo = S.line.moves[S.ply].promo || 'Q';
    } else {
      promptPromotionChoice(S.pos.turn, pr=>attemptMove(fromSq, toSq, pr));
      return;
    }
  }
  const m=userMove(S.pos, fromSq, toSq, chosenPromo);
  if(!m){
    S.flash=toSq; S.selSq=-1; beep('bad'); render();
    const tk=S.token; setTimeout(()=>{ if(tk===S.token){S.flash=-1;render();} },260);
    return;
  }
  const hadPlyTimeBeforeAttempt = S.plyTimeRecorded ? S.plyTimeRecorded.has(S.ply) : false;
  const prevThinkLenBeforeAttempt = S.moveTimes ? S.moveTimes.length : 0;
  clearMisclickUndo(true);
  disarmRestartConfirm(true);
  if(typeof recordMoveThinkTime==='function') recordMoveThinkTime(S.ply);
  const exp=S.line.moves[S.ply];
  if(m.from===exp.from&&m.to===exp.to&&(m.promo||'Q')===(exp.promo||'Q')){ S.altBranch=null; S.lastWrong=null; S.tacDiff=''; setMsg('✅ '+S.line.sans[S.ply],'ok'); play(exp, true); }
  else {
    if(S.mode==='drill' && (S.intro || S.extIntro || S.stageIntro)){
      S.flash=toSq; S.selSq=-1; beep('bad');
      setMsg('🆕 Play the shown move: '+S.line.sans[S.ply],'info'); render();
      const tk0=S.token; setTimeout(()=>{ if(tk0!==S.token) return; S.flash=-1; render(); },450);
      return;
    }
    const alt = (!S.spotDrill && !isSingleLineSubRunnerActive() && !(S.mode==='blitz' && S.blitz && S.blitz.isDailySeed)) ? altLine(m) : null;
    if(alt){
      const tagTr = alt.transposed ? ' (transposed → "' : ' (branch → "';
      if(S.mode==='drill' && S.hideName && !S.done && !alt.transposed && !S.intro && !S.extIntro && !S.stageIntro){
        S.altBranch=null;
        setMsg('↔ Valid rep move ('+moveToSAN(S.pos, m)+'), now find the alternative in this target line!','info');
        S.selSq=-1; render();
        return;
      }
      const curTabSw = TABS[S.tab];
      const isDueTabSw = !!(curTabSw && curTabSw.isDueTab);
      const isMixTabSw = !!(curTabSw && S.tab === TABS.length - 1 && !curTabSw.gid && !curTabSw.isDueTab);
      const altScopeOk = isDueTabSw
        ? (isQueueLine(alt.line) && passStruct(alt.line))
        : (isMixTabSw
          ? (passStruct(alt.line) && (S.filt !== 'core' || isQueueLine(alt.line)))
          : passF(alt.line));
      const altRec = recOf(alt.line);
      const altNeedsExt = altRec.extFromPly > 0 && altRec.extFromPly < alt.line.moves.length;
      const altNeedsStageIntro = altRec.stageIntroFromPly > 0 && altRec.stageIntroFromPly < alt.line.moves.length;
      const canAutoSwitch = !S.workout && !isSingleLineSubRunnerActive() && !(S.mode==='blitz' && S.blitz && S.blitz.isDailySeed) && ((S.mode==='blitz' && blitzPoolLines().some(x=>x.id===alt.line.id)) ||
        (S.mode==='drill' && !S.intro && !S.extIntro && !S.stageIntro && !S.ungradedReplay && S.sel==='random' && altScopeOk && passSubtree(alt.line) && (!S.hideName || alt.transposed) && (!alt.transposed || (S.mistakes === 0 && !S.usedHint)) && !isNew(alt.line) && !altNeedsExt && !altNeedsStageIntro && isDue(alt.line, Date.now())));
      if(canAutoSwitch){
        S.altBranch=null;
        dismissPromoModal();
        S.token++;
        S.line=alt.line; S.ply=alt.nextPly-1; S.lastId=alt.line.id;
        if(S.mode==='blitz'){ S.blitz.usedIds.add(alt.line.id); if(alt.transposed) S.blitz.lineMistake=false; }
        else if(S.mode==='drill'){
          S.isFromRetry=false;
          S.stageIntro=false; S.stageIntroEndPly=0; S.stageFullOverride=false;
          const targetEffEnd = (typeof effectiveEndPly === 'function') ? effectiveEndPly(S.line, recOf(S.line)) : S.line.moves.length;
          if(S.ply >= targetEffEnd) S.stageFullOverride = true;
          S.autoTo = alt.transposed ? (alt.nextPly - 1) : Math.min(S.autoTo, alt.nextPly-1);
          if(alt.transposed){ S.plyMissed=new Set(); S.plyHinted=new Set(); S.plyFailCnt={}; S.plyHintLevel={}; S.moveTimes=[]; S.plyTimeRecorded=new Set(); S.lineHighlights=[]; S.lineNewAuto=0; S.runNewAutoPks=new Set(); S.misclickUsed=false; S.startReason=''; S.spot=false; }
          else {
            S.spot=false; S.startReason='';
            S.plyMissed=new Set([...S.plyMissed].filter(p=>p<alt.nextPly-1));
            S.plyHinted=new Set([...S.plyHinted].filter(p=>p<alt.nextPly-1));
            const nf = {}, nh = {};
            Object.keys(S.plyFailCnt||{}).forEach(k=>{ if(+k < alt.nextPly-1) nf[k] = S.plyFailCnt[k]; });
            Object.keys(S.plyHintLevel||{}).forEach(k=>{ if(+k < alt.nextPly-1) nh[k] = S.plyHintLevel[k]; });
            S.plyFailCnt = nf; S.plyHintLevel = nh;
            S.moveTimes = (S.moveTimes||[]).filter(t=>t.ply <= alt.nextPly-1).map(t => (t.ply === alt.nextPly-1 ? { ...t, san: (alt.line && alt.line.sans && alt.line.sans[t.ply]) || t.san } : t));
            S.plyTimeRecorded = new Set([...(S.plyTimeRecorded||[])].filter(p=>p <= alt.nextPly-1));
            S.lineHighlights = (S.lineHighlights||[]).filter(h=>h && typeof h.ply === 'number' && h.ply < alt.nextPly-1);
          }
          S.mistakes = S.plyMissed.size; S.usedHint = S.plyHinted.size > 0;
        }
        captureRunPreSnapshots(S.line, Date.now(), alt.transposed ? (alt.nextPly - 1) : S.autoTo, { preserveSharedPreAuto: !alt.transposed, sharedBeforePly: alt.nextPly - 1 });
        if(S.runUndo && S.runUndo.lineId && S.runUndo.pm && S.runUndo.pm.size){
          if(restoreUndoLinePm(S.runUndo.lineId, S.runUndo.pm, S.runUndo.stExisted)) save();
        }
        const prevUndo = S.runUndo;
        S.runUndo={
          lineId:S.line.id,
          posM: prevUndo && prevUndo.posM instanceof Map ? prevUndo.posM : new Map(),
          posErr: prevUndo && prevUndo.posErr instanceof Map ? prevUndo.posErr : new Map(),
          pm: new Map(),
          addedTodayAuto: prevUndo && prevUndo.addedTodayAuto instanceof Set ? prevUndo.addedTodayAuto : new Set(),
          stExisted:!!ST[S.line.id]
        };
        if(!alt.transposed && S.mode === 'drill' && !S.ungradedReplay && S.plyMissed && S.plyMissed.size > 0){
          let pmTransferred = false;
          for(const mp of S.plyMissed){
            if(mp < alt.nextPly - 1){
              snapshotRunUndo('pm', mp);
              const rSw = ST[S.line.id] || (ST[S.line.id] = {reps:0,ivl:0,ease:2.5,due:0,lapses:0,s:0});
              rSw.pm = rSw.pm || {};
              rSw.pm[mp] = (rSw.pm[mp] || 0) + ((S.plyFailCnt && S.plyFailCnt[mp]) || 1);
              pmTransferred = true;
            }
          }
          if(pmTransferred) save();
        }
        S.lastWrong=null; S.tacDiff='';
        if(alt.transposed || (S.firstWrong && S.firstWrong.ply >= alt.nextPly - 1)) S.firstWrong=null;
        setMsg('✅ '+alt.line.sans[S.ply]+tagTr+alt.line.n+'")','ok');
        play(alt.move, true);
      } else {
        S.altBranch=alt;
        setMsg('Also in your rep ("'+alt.line.n+'") — this drill wants '+S.line.sans[S.ply],'info');
        S.selSq=-1; render();
      }
      return;
    }
    const badSan = moveToSAN(S.pos, m);
    if(S.inRewindPhase){
      S.rewindClean = false;
      S.comboStreak = 0;
      S.hint = 2;
      S.flash = toSq;
      S.selSq = -1;
      beep('slip'); haptic([30, 25, 30]); triggerBoardComboFlash('bad');
      setMsg(S.rewindGuided ? ('📖 Play the shown move (' + S.line.sans[S.ply] + ') - walkthrough.') : ('🔒 Play the shown repair move (' + S.line.sans[S.ply] + ') — ungraded.'), 'bad');
      render();
      const tkRwSlip = S.token;
      setTimeout(()=>{ if(tkRwSlip !== S.token) return; S.flash = -1; render(); }, 450);
      return;
    }
    const pkErr = (S.line && S.line.keys && S.line.keys[S.ply]) || posKey(S.pos);
    S.plyFailCnt = S.plyFailCnt || {};
    const prevFailCnt = S.plyFailCnt[S.ply] || 0;
    const curFailCnt = prevFailCnt + 1;
    S.plyFailCnt[S.ply] = curFailCnt;

    const canOfferMisclick = S.mode==='drill' && !S.intro && !S.extIntro && !S.stageIntro && !isUngradedRun() &&
      !S.misclickUsed && prevFailCnt === 0 && S.hint === 0 &&
      !(S.plyHinted && S.plyHinted.has(S.ply)) && !(S.plyMissed && S.plyMissed.has(S.ply));

    if(canOfferMisclick && S.line){
      const curSt = ST[S.line.id];
      S.misclickSnap = {
        lineId: S.line.id,
        ply: S.ply,
        pk: pkErr,
        expiresAt: Date.now() + 4500,
        prevMistakes: S.mistakes,
        hadPlyMissed: !!(S.plyMissed && S.plyMissed.has(S.ply)),
        prevFailCnt,
        prevHint: S.hint,
        prevComboStreak: S.comboStreak || 0,
        prevFirstWrong: S.firstWrong,
        prevLastWrong: S.lastWrong,
        hadPlyTime: hadPlyTimeBeforeAttempt,
        prevThinkLen: prevThinkLenBeforeAttempt,
        prevStExisted: !!curSt,
        prevPm: (curSt && curSt.pm && Object.prototype.hasOwnProperty.call(curSt.pm, S.ply)) ? curSt.pm[S.ply] : undefined,
        prevPosErr: POS_ERR[pkErr] ? JSON.parse(JSON.stringify(POS_ERR[pkErr])) : undefined,
        prevPosM: POS_M[pkErr] ? JSON.parse(JSON.stringify(POS_M[pkErr])) : undefined
      };
      S.misclickTimer = setTimeout(()=>{
        S.misclickTimer = 0;
        S.misclickSnap = null;
        render();
      }, 4500);
    }

    const isDailySeedBlitz = (S.mode==='blitz' && S.blitz && S.blitz.isDailySeed);
    const canTrackWrongPos = !isUngradedRun() || (S.spotDrill && !S.workout && !S.ungradedReplay && !isSingleLineSubRunnerActive() && !isDailySeedBlitz);
    let repeatCnt = 0, prevLast = 0;
    S.mistakes++; S.altBranch=null;
    S.comboStreak = 0;
    if(S.plyMissed) S.plyMissed.add(S.ply);
    if(S.mode==='drill' && !S.intro && !S.extIntro && !S.stageIntro && !(S.ghostDuel && S.ghostDuel.active)){
      const confRes = (typeof diagnoseConfusionSlip === 'function')
        ? diagnoseConfusionSlip(S.line, S.ply, m, badSan)
        : { text: '', confusion: null };
      const wrongObj = { ply:S.ply, pos:clonePos(S.pos), move:m, badSan, expectedSan:S.line.sans[S.ply], confusion:confRes.confusion };
      S.lastWrong = wrongObj;
      const curHasHub = !!(S.firstWrong && S.firstWrong.confusion && S.firstWrong.confusion.hubPk);
      const newHasHub = !!(confRes.confusion && confRes.confusion.hubPk);
      if(!S.firstWrong || (newHasHub && !curHasHub) || (!S.firstWrong.confusion && confRes.confusion)) S.firstWrong = wrongObj;
      S.tacDiff = confRes.text || ((typeof diagnoseTacticalSlip === 'function')
        ? diagnoseTacticalSlip(S.pos, m, exp)
        : '');
    }
    if((S.mode==='drill' || S.mode==='blitz') && canTrackWrongPos && S.line){
      if(S.mode==='drill' || ST[S.line.id]){
        snapshotRunUndo('pm', S.ply);
        const r=ST[S.line.id]||(ST[S.line.id]={reps:0,ivl:0,ease:2.5,due:0,lapses:0,s:0});
        r.pm=r.pm||{}; r.pm[S.ply]=(r.pm[S.ply]||0)+1;
        save();
      }
      if(!(typeof isNonCorePosConflict === 'function' && isNonCorePosConflict(S.line, pkErr, exp))){
        snapshotRunUndo('posErr', pkErr);
        snapshotRunUndo('posM', pkErr);
        const nowErr = Date.now();
        const pe = POS_ERR[pkErr] || (POS_ERR[pkErr] = {streak:0, lastOk:0, moves:{}});
        pe.streak = 0;
        const pmE = POS_M[pkErr] || (POS_M[pkErr] = {ok:0,last:0,bad:0,S:0});
        const prevPmS = posStability(pmE);
        const dtErr = pmE.last > 0 ? Math.max(0, (nowErr - pmE.last) / DAY) : 1;
        pmE.ok = 0;
        pmE.S = prevPmS > 0 ? Math.max(0.5, Math.min(2.0, fsrsNextForgetS(5.0, prevPmS, fsrsR(dtErr, prevPmS)))) : 0.5;
        pmE.bad = nowErr; pmE.last = nowErr; delete pmE.mv; savePosM();
        const mv = pe.moves[badSan] || (pe.moves[badSan] = {cnt:0, last:0, first:nowErr});
        prevLast = mv.last || 0;
        mv.cnt = (mv.cnt || 0) + 1;
        mv.last = nowErr;
        if(!mv.first) mv.first = mv.last;
        repeatCnt = mv.cnt;
        savePosErr();
      }
    }
    S.flash=toSq; S.selSq=-1; beep('slip'); haptic([30,25,30]); triggerBoardComboFlash('bad');
    if(S.mode==='blitz'){
      if(!isDailySeedBlitz && S.blitz.dur!==-1) S.blitz.lives--;
      S.blitz.streak=0; S.blitz.lineMistake=true;
      if(!S.blitz.missed.some(x=>x.id===S.line.id)) S.blitz.missed.push(S.line);
      S.hint=2;
      if(!isDailySeedBlitz && S.blitz.dur!==-1 && S.blitz.lives<=0){ render(); endBlitzRun('💔 Out of lives!'); return; }
      setMsg('❌ '+badSan+' is wrong!'+(isDailySeedBlitz||S.blitz.dur===-1?'':' -1 ❤️')+' (correct: '+S.line.sans[S.ply]+')','bad');
    } else {
      if(S.mode==='drill'){
        if(curFailCnt >= 2 || S.hint > 0){
          S.hint = Math.min(2, Math.max(S.hint + 1, curFailCnt - 1));
          S.plyHintLevel = S.plyHintLevel || {};
          if(S.hint > (S.plyHintLevel[S.ply] || 0)) S.plyHintLevel[S.ply] = S.hint;
        }
      }
      const when = prevLast ? (', last: '+fmtRelDate(prevLast)) : '';
      const repNote = repeatCnt>=2 ? (' ('+repeatCnt+'× here'+when+')') : '';
      const undoNote = canOfferMisclick ? ' (fat-finger? tap ↶ Misclick)' : '';
      setMsg('❌ '+badSan+' is not the rep move'+repNote+'. Try again'+(S.hint===1?' (green square = piece)':S.hint===2?' (move shown)':undoNote),'bad');
    }
    render(); const tk=S.token;
    setTimeout(()=>{ if(tk!==S.token) return; S.flash=-1; render(); },450);
  }
}

const isTreeOpen = () => !!($('treePanel') && $('treePanel').style.display !== 'none' && S.treePreviewPos);
function onTap(i){
  if(isTreeOpen()) return;
  if(S.sandbox){
    if(isSparEngineTurn()) return;
    const cur=sbCurrentPos(), p=cur.b[i], own=p&&colorOf(p)===cur.turn;
    if(S.sbSelSq<0){ if(own){S.sbSelSq=i;render();} return; }
    if(i===S.sbSelSq){ S.sbSelSq=-1; render(); return; }
    if(own){ S.sbSelSq=i; render(); return; }
    attemptMove(S.sbSelSq, i);
    return;
  }
  if(S.workout && S.workout.kind === 'planquiz'){ onPlanQuizTap(i); return; }
  if(!userTurn()) return;
  const shVirtual = !!(S.workout && S.workout.kind === 'shadow' && S.workout.virtualPos && !S.workout.shadowRevealed);
  const shBlind = shVirtual && !!S.workout.fullBlind;
  const activePos = shVirtual ? S.workout.virtualPos : S.pos;
  if(shBlind){
    if(S.selSq < 0){ S.selSq = i; render(); return; }
    if(i === S.selSq){ S.selSq = -1; render(); return; }
    attemptMove(S.selSq, i);
    return;
  }
  const p = activePos.b[i], own = p && colorOf(p) === S.line.side;
  if(S.selSq < 0){ if(own){ S.selSq = i; render(); } return; }
  if(i === S.selSq){ S.selSq = -1; render(); return; }
  if(own){ S.selSq = i; render(); return; }
  attemptMove(S.selSq, i);
}

// ======================= DRAG-AND-DROP (TOUCH + MOUSE) =======================
let DRAG = null;
function squareAtPoint(x, y){
  const rect = $('board').getBoundingClientRect();
  if(x<rect.left || x>rect.right || y<rect.top || y>rect.bottom) return -1;
  const c = Math.max(0, Math.min(7, Math.floor(((x - rect.left) / rect.width) * 8)));
  const rr = Math.max(0, Math.min(7, Math.floor(((y - rect.top) / rect.height) * 8)));
  const flip = (S.line && S.line.side === 'b') !== S.flipped;
  const r = flip ? rr : 7 - rr;
  const f = flip ? 7 - c : c;
  return r * 8 + f;
}
function cleanupDrag(){
  if(!DRAG) return;
  const wasPq = !!(S.workout && S.workout.kind === 'planquiz' && DRAG.dragging);
  if(DRAG.ghost) DRAG.ghost.remove();
  if(DRAG.srcPcEl) DRAG.srcPcEl.classList.remove('dragging');
  if(DRAG.overEl) DRAG.overEl.classList.remove('drop-over');
  DRAG = null;
  if(wasPq && typeof renderPlanArrows === 'function'){
    renderPlanArrows((S.line && S.line.side === 'b') !== S.flipped);
  }
}

// ======================= TRAINING STUDIO WORKOUT ENGINE (PHASE 1) =======================
function shuffleWorkoutArr(arr){
  const out = Array.isArray(arr) ? arr.slice() : [];
  for(let i = out.length - 1; i > 0; i--){
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = out[i]; out[i] = out[j]; out[j] = tmp;
  }
  return out;
}
function isWorkoutClocked(w){
  return !!(w && !w.over && (
    w.kind === 'pressure' ||
    (w.kind === 'cram' && w.cfg && w.cfg.clock === true) ||
    (w.kind === 'warmup' && w.cur && w.cur.clocked === true)
  ));
}
function isWorkoutRunClocked(w){
  return !!(w && !w.over && w.kind === 'colorprep' && w.runDurMs > 0);
}
function getWorkoutRunRemMs(w){
  if(!w || w.kind !== 'colorprep' || !(w.runDurMs > 0)) return 0;
  if(w.over) return 0;
  if(w.runDeadlineAt > 0) return Math.max(0, w.runDeadlineAt - Date.now());
  if(w.runPausedRemMs > 0) return w.runPausedRemMs;
  if(!w.runStarted) return w.runDurMs;
  return 0;
}
function formatWorkoutRunClock(w){
  const remMs = getWorkoutRunRemMs(w);
  const totalSec = Math.max(0, Math.ceil(remMs / 1000));
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return m + ':' + String(s).padStart(2, '0');
}
function runOrDeferWorkoutCb(w, tk, fn){
  if(S.workout !== w || w.over || tk !== S.token) return;
  if((typeof isDrillUiPaused === 'function' && isDrillUiPaused()) || (typeof document !== 'undefined' && document.visibilityState === 'hidden')){
    deferredAdvanceFn = () => { if(S.workout === w && !w.over && tk === S.token) fn(); };
    deferredAdvanceToken = tk;
    return;
  }
  fn();
}
function calcPressureTempoSec(sub, ply){
  const base = sub === 'bullet' ? 2.5 : (sub === 'rapid' ? 10 : 5);
  return base + (ply >= 16 ? 1 : 0);
}
function stopWorkoutIntervalOnly(w){
  if(w && w.timerId){ clearInterval(w.timerId); w.timerId = 0; }
}
function clearWorkoutRunClock(w){
  if(!w) return;
  if(w.runTimerId){ clearInterval(w.runTimerId); w.runTimerId = 0; }
  w.runDeadlineAt = 0;
  w.runPausedRemMs = 0;
  w._dispSec = -1;
}
function clearWorkoutTimer(opts){
  const keepRun = !!(opts && opts.keepRunClock);
  const w = S.workout;
  if(w){
    if(w.timerId){ clearInterval(w.timerId); w.timerId = 0; }
    if(w.msgTimerId){ clearTimeout(w.msgTimerId); w.msgTimerId = 0; }
    if(w.coldTimerId){ clearTimeout(w.coldTimerId); w.coldTimerId = 0; }
    if(w.cbOppTimerId){ clearTimeout(w.cbOppTimerId); w.cbOppTimerId = 0; }
    if(w.flashTimerId){ clearTimeout(w.flashTimerId); w.flashTimerId = 0; }
    w.coldFlashActive = false;
    w.transposePlaying = false;
    w.deadlineAt = 0;
    w.pausedRemMs = 0;
    if(!keepRun) clearWorkoutRunClock(w);
  }
  updateShotClockUi();
}
function updateShotClockUi(remMsOpt){
  if(typeof document === 'undefined' || !document.getElementById) return;
  const track = document.getElementById('shotClockTrack');
  const fill = document.getElementById('shotClockFill');
  if(!track || !fill) return;
  const w = S.workout;
  if(isWorkoutRunClocked(w)){
    const totalMs = Math.max(100, w.runDurMs);
    let remMs;
    if(typeof remMsOpt === 'number' && Number.isFinite(remMsOpt)) remMs = Math.max(0, remMsOpt);
    else if(w.runDeadlineAt > 0) remMs = Math.max(0, w.runDeadlineAt - Date.now());
    else if(w.runPausedRemMs > 0) remMs = w.runPausedRemMs;
    else if(!w.runStarted) remMs = totalMs;
    else remMs = 0;
    const frac = Math.max(0, Math.min(1, remMs / totalMs));
    track.classList.add('on');
    fill.style.opacity = frac > 0 ? '1' : '0';
    fill.style.transform = 'scaleX(' + frac.toFixed(4) + ')';
    fill.classList.toggle('amber', frac <= 0.25 && frac > 0.10);
    fill.classList.toggle('red', frac <= 0.10);
    const dispSec = Math.max(0, Math.ceil(remMs / 1000));
    if(dispSec !== w._dispSec){
      const clkEl = document.getElementById('woRunClock');
      if(clkEl){
        clkEl.textContent = Math.floor(dispSec / 60) + ':' + String(dispSec % 60).padStart(2, '0');
        w._dispSec = dispSec;
      }
    }
    return;
  }
  if(!isWorkoutClocked(w) || !(w.tempoSec > 0)){
    track.classList.remove('on');
    fill.classList.remove('amber', 'red');
    fill.style.transform = 'scaleX(0)';
    fill.style.opacity = '0';
    return;
  }
  const totalMs = Math.max(100, w.tempoSec * 1000);
  let remMs;
  if(typeof remMsOpt === 'number' && Number.isFinite(remMsOpt)) remMs = remMsOpt;
  else if(w.deadlineAt > 0) remMs = w.deadlineAt - Date.now();
  else if(w.pausedRemMs > 0) remMs = w.pausedRemMs;
  else remMs = 0;
  const frac = Math.max(0, Math.min(1, remMs / totalMs));
  track.classList.add('on');
  fill.style.opacity = frac > 0 ? '1' : '0';
  fill.style.transform = 'scaleX(' + frac.toFixed(4) + ')';
  fill.classList.toggle('amber', frac <= 0.40 && frac > 0.20);
  fill.classList.toggle('red', frac <= 0.20);
}
function handleRunClockExpiry(w){
  if(!w || w.over || S.workout !== w) return;
  w.runExpired = true;
  clearWorkoutRunClock(w);
  if(w.msgTimerId){ clearTimeout(w.msgTimerId); w.msgTimerId = 0; }
  updateShotClockUi(0);
  completeWorkoutRun(false);
}
function startRunClockInterval(w){
  if(!w || !isWorkoutRunClocked(w)) return;
  if(w.runTimerId){ clearInterval(w.runTimerId); w.runTimerId = 0; }
  w.runTimerId = setInterval(()=>{
    if(S.workout !== w || !isWorkoutRunClocked(w)){
      if(w.runTimerId){ clearInterval(w.runTimerId); w.runTimerId = 0; }
      return;
    }
    if(isDrillUiPaused() || (typeof document !== 'undefined' && document.visibilityState === 'hidden')){
      pauseRunClock(w);
      return;
    }
    if(!(w.runDeadlineAt > 0)){
      if(w.runTimerId){ clearInterval(w.runTimerId); w.runTimerId = 0; }
      return;
    }
    const remMs = w.runDeadlineAt - Date.now();
    updateShotClockUi(remMs);
    if(remMs <= 0){ handleRunClockExpiry(w); return; }
    if(remMs <= 5000 && remMs > 0){
      const sec = Math.ceil(remMs / 1000);
      if(sec <= 5 && sec >= 1 && sec < w.runLastTickSec){
        w.runLastTickSec = sec;
        beep('tick');
        haptic(12);
      }
    }
  }, 250);
}
function startRunClock(w){
  if(!w || !isWorkoutRunClocked(w) || w.runStarted) return;
  w.runStarted = true;
  w.runLastTickSec = 6;
  w._dispSec = -1;
  if(isDrillUiPaused() || (typeof document !== 'undefined' && document.visibilityState === 'hidden')){
    w.runPausedRemMs = w.runDurMs;
    w.runDeadlineAt = 0;
    updateShotClockUi();
    return;
  }
  w.runDeadlineAt = Date.now() + w.runDurMs;
  w.runPausedRemMs = 0;
  startRunClockInterval(w);
  updateShotClockUi();
}
function pauseRunClock(w){
  if(!w || !isWorkoutRunClocked(w)) return;
  if(!w.runTimerId && !(w.runDeadlineAt > 0)) return;
  const rawRem = w.runDeadlineAt > 0 ? (w.runDeadlineAt - Date.now()) : (w.runPausedRemMs || 0);
  const rem = Math.max(0, rawRem);
  if(w.runTimerId){ clearInterval(w.runTimerId); w.runTimerId = 0; }
  w.runPausedRemMs = (w.runDeadlineAt > 0 && rawRem <= 0) ? 1 : rem;
  w.runDeadlineAt = 0;
  updateShotClockUi(rem);
}
function resumeRunClock(w){
  if(!w || !isWorkoutRunClocked(w) || !w.runStarted) return;
  if(w.runTimerId || w.msgTimerId || !(w.runPausedRemMs > 0)) return;
  if(isDrillUiPaused() || (typeof document !== 'undefined' && document.visibilityState === 'hidden')) return;
  w.runDeadlineAt = Date.now() + w.runPausedRemMs;
  w.runPausedRemMs = 0;
  startRunClockInterval(w);
  updateShotClockUi();
}
function handlePressureTimeout(){
  const w = S.workout;
  if(!w || !isWorkoutClocked(w) || !w.cur || w.msgTimerId || S.done) return;
  stopWorkoutIntervalOnly(w);
  if(w.flashTimerId){ clearTimeout(w.flashTimerId); w.flashTimerId = 0; }
  w.deadlineAt = 0;
  w.pausedRemMs = 0;
  updateShotClockUi(0);
  const card = w.cur;
  const exp = (S.line && S.line.moves) ? S.line.moves[S.ply] : null;
  S.flash = exp ? exp.from : -1;
  S.hint = 2;
  S.selSq = -1;
  if(typeof cleanupDrag === 'function') cleanupDrag();
  S.tacDiff = '';
  card.missed = true;
  card.hits = 0;
  w.fails++;
  w.streak = 0;
  const san = (S.line && S.line.sans && S.line.sans[S.ply]) || '';
  w.results.push({
    lineId: S.line ? S.line.id : '',
    pk: card.pk || '',
    ply: S.ply,
    san,
    ok: false,
    reason: 'timeout',
    ms: Math.round(w.tempoSec * 1000)
  });
  const nextRequeue = (card.requeueCnt || 0) + 1;
  card.requeueCnt = nextRequeue;
  const doRequeue = (w.kind !== 'warmup' && nextRequeue <= 2);
  if(doRequeue){
    w.queue.splice(Math.min(w.idx + 4, w.queue.length), 0, Object.assign({}, card, { hits: 0, missed: false, requeueCnt: nextRequeue, requeued: true }));
  }
  haptic([30, 25, 30]);
  beep('bad');
  setMsg('⏱️ Time! Rep move: ' + san + (doRequeue ? ' — re-queued 3 ahead.' : ''), 'bad');
  if(typeof render === 'function') render();
  const tk = S.token;
  if(w.msgTimerId) clearTimeout(w.msgTimerId);
  w.msgTimerId = setTimeout(()=>{
    if(S.workout !== w || w.over || tk !== S.token) return;
    w.msgTimerId = 0;
    runOrDeferWorkoutCb(w, tk, ()=>{
      S.flash = -1;
      advanceWorkoutCard();
    });
  }, 1100);
}
function startPressureInterval(){
  const w = S.workout;
  if(!isWorkoutClocked(w)) return;
  stopWorkoutIntervalOnly(w);
  w.timerId = setInterval(()=>{
    if(S.workout !== w || !isWorkoutClocked(w)){ stopWorkoutIntervalOnly(w); return; }
    if(isDrillUiPaused() || (typeof document !== 'undefined' && document.visibilityState === 'hidden')){
      pauseWorkoutClock();
      return;
    }
    if(!(w.deadlineAt > 0)){ stopWorkoutIntervalOnly(w); return; }
    const remMs = w.deadlineAt - Date.now();
    updateShotClockUi(remMs);
    if(remMs <= 0){ handlePressureTimeout(); return; }
    if(remMs <= 2000 && remMs > 0){
      const sec = Math.ceil(remMs / 1000);
      if(sec <= 2 && sec >= 1 && sec < w.lastTickSec){
        w.lastTickSec = sec;
        beep('tick');
        haptic(12);
      }
    }
  }, 60);
}
function pauseWorkoutClock(){
  const w = S.workout;
  if(!w || w.over) return;
  const now = Date.now();
  if(w.wuStartMs > 0 && !w.wuHiddenAt) w.wuHiddenAt = now;
  if(w.cardStartMs > 0 && !w.cardHiddenAt) w.cardHiddenAt = now;
  if(isWorkoutRunClocked(w)){ pauseRunClock(w); return; }
  if(!isWorkoutClocked(w)) return;
  if(!w.timerId && !(w.deadlineAt > 0)) return;
  const rawRem = w.deadlineAt > 0 ? (w.deadlineAt - now) : (w.pausedRemMs || 0);
  const rem = Math.max(0, rawRem);
  stopWorkoutIntervalOnly(w);
  w.pausedRemMs = (w.deadlineAt > 0 && rawRem <= 0) ? 1 : rem;
  w.deadlineAt = 0;
  updateShotClockUi(rem);
}
function resumeWorkoutClock(){
  const w = S.workout;
  if(!w || w.over) return;
  if(isDrillUiPaused() || (typeof document !== 'undefined' && document.visibilityState === 'hidden')) return;
  const now = Date.now();
  if(w.wuHiddenAt){ w.wuPausedMs = (w.wuPausedMs || 0) + Math.max(0, now - w.wuHiddenAt); w.wuHiddenAt = 0; }
  if(w.cardHiddenAt){ w.cardPausedMs = (w.cardPausedMs || 0) + Math.max(0, now - w.cardHiddenAt); w.cardHiddenAt = 0; }
  if(isWorkoutRunClocked(w)){ resumeRunClock(w); return; }
  if(!isWorkoutClocked(w)) return;
  if(w.timerId || w.msgTimerId || !(w.pausedRemMs > 0)) return;
  if(!userTurn()) return;
  w.deadlineAt = now + w.pausedRemMs;
  w.pausedRemMs = 0;
  startPressureInterval();
  updateShotClockUi();
}
function startPressureClock(){
  const w = S.workout;
  if(!w || !isWorkoutClocked(w)) return;
  stopWorkoutIntervalOnly(w);
  w.tempoSec = w.kind === 'pressure' ? calcPressureTempoSec(w.sub, S.ply) : calcPressureTempoSec('blitz', S.ply);
  const totalMs = Math.round(w.tempoSec * 1000);
  w.lastTickSec = 3;
  w.cardStartMs = Date.now();
  w.cardPausedMs = 0;
  w.cardHiddenAt = isDrillUiPaused() ? w.cardStartMs : 0;
  if(isDrillUiPaused() || (typeof document !== 'undefined' && document.visibilityState === 'hidden')){
    w.pausedRemMs = totalMs;
    w.deadlineAt = 0;
    updateShotClockUi(totalMs);
    return;
  }
  w.deadlineAt = Date.now() + totalMs;
  w.pausedRemMs = 0;
  startPressureInterval();
  updateShotClockUi(totalMs);
}
function pickKeyUserPly(l, now){
  if(!l || !Array.isArray(l.moves) || !l.moves.length) return -1;
  const wt = l.side === 'w' ? 0 : 1;
  const uPlies = [];
  for(let k = wt; k < l.moves.length; k += 2) uPlies.push(k);
  if(!uPlies.length) return -1;
  let bestErrPly = -1, bestErrW = 0;
  if(Array.isArray(l.keys) && typeof POS_ERR !== 'undefined' && POS_ERR && typeof POS_ERR === 'object'){
    for(let i = 0; i < uPlies.length; i++){
      const k = uPlies[i], pk = l.keys[k];
      if(!pk || !Object.prototype.hasOwnProperty.call(POS_ERR, pk)) continue;
      const st = posErrStatus(POS_ERR[pk], now);
      if(st && st.tier !== 'fixed' && st.weight > bestErrW){ bestErrW = st.weight; bestErrPly = k; }
    }
  }
  if(bestErrPly >= 0) return bestErrPly;
  if(l.k === 'p' || tierOf(l) === 'trap') return uPlies[uPlies.length - 1];
  const bp = Math.max(0, l.bp || 0);
  const bpNonAuto = uPlies.find(k => k >= bp && Array.isArray(l.keys) && l.keys[k] && !isAutoPos(l.keys[k], now, l.moves[k]));
  if(bpNonAuto !== undefined) return bpNonAuto;
  const bpFirst = uPlies.find(k => k >= bp);
  return bpFirst !== undefined ? bpFirst : uPlies[uPlies.length - 1];
}
function makeWorkoutCard(line, startPly, targetPly, endPly, opts){
  const o = opts || {};
  const len = (line && Array.isArray(line.moves)) ? line.moves.length : 0;
  const tp = Math.max(0, Math.min(targetPly, len - 1));
  const sp = Math.max(0, Math.min(startPly, tp));
  const ep = Math.max(tp + 1, Math.min(endPly || (tp + 1), len));
  return {
    line,
    pk: (line.keys && line.keys[tp]) || '',
    startPly: sp,
    targetPly: tp,
    endPly: ep,
    needHits: o.needHits || 1,
    hits: 0,
    missed: false,
    requeueCnt: 0,
    requeued: false,
    tag: o.tag || ''
  };
}
function dedupWorkoutCards(cards, limit){
  const maxN = limit || 20;
  const seen = new Set();
  const out = [];
  for(let i = 0; i < cards.length; i++){
    const c = cards[i];
    if(!c || !c.line || !c.line.id) continue;
    const dk = c.line.id + ':' + c.targetPly;
    if(seen.has(dk)) continue;
    seen.add(dk);
    out.push(c);
    if(out.length >= maxN) break;
  }
  return out;
}
function mineCramDeck(sub, nowOpt, opts){
  const t = (typeof nowOpt === 'number' && Number.isFinite(nowOpt)) ? nowOpt : Date.now();
  const o = opts || {};
  const gidFilter = (typeof o.gid === 'string' && o.gid) ? o.gid : '';
  const needHits = o.clock === true ? 1 : 2;
  const cap = 20;
  const activeLines = ALL.filter(l => isActiveLine(l) && tierOf(l) !== 'off' && (!gidFilter || l.gid === gidFilter) && Array.isArray(l.moves) && l.moves.length > 0);
  const coreFirst = activeLines.slice().sort((a, b) => (tierOf(a) === 'core' ? 0 : 1) - (tierOf(b) === 'core' ? 0 : 1));

  if(sub === 'expiring'){
    const out = [], seenPk = new Set();
    const pmMap = (typeof POS_M !== 'undefined' && POS_M && typeof POS_M === 'object' && !Array.isArray(POS_M)) ? POS_M : null;
    const peMap = (typeof POS_ERR !== 'undefined' && POS_ERR && typeof POS_ERR === 'object' && !Array.isArray(POS_ERR)) ? POS_ERR : null;
    if(!pmMap) return [];
    for(let i = 0; i < coreFirst.length; i++){
      const l = coreFirst[i];
      if(!Array.isArray(l.keys)) continue;
      const wt = l.side === 'w' ? 0 : 1;
      for(let k = wt; k < l.moves.length; k += 2){
        const pk = l.keys[k];
        if(typeof pk !== 'string' || !pk || pk.startsWith('_') || seenPk.has(pk)) continue;
        if(!Object.prototype.hasOwnProperty.call(pmMap, pk)) continue;
        const e = pmMap[pk];
        if(!e || typeof e !== 'object' || Array.isArray(e)) continue;
        const expKey = moveKeyOf(l.moves[k]);
        if(!expKey) continue;
        if(typeof e.ok !== 'number' || !Number.isFinite(e.ok) || e.ok < 3) continue;
        if(typeof e.last !== 'number' || !Number.isFinite(e.last) || e.last <= 0) continue;
        if(e.S !== undefined && (typeof e.S !== 'number' || !Number.isFinite(e.S) || e.S < 0)) continue;
        if(e.bad !== undefined && (typeof e.bad !== 'number' || !Number.isFinite(e.bad) || e.bad < 0 || (e.bad > 0 && e.bad >= e.last))) continue;
        if(e.mv !== expKey) continue;
        if(peMap && Object.prototype.hasOwnProperty.call(peMap, pk)){
          const st = posErrStatus(peMap[pk], t);
          if(st && st.tier !== 'fixed' && st.weight >= 1.5) continue;
        }
        const rVal = posR(e, t);
        if(rVal < 0.85 || rVal > 0.94) continue;
        seenPk.add(pk);
        out.push({ card: makeWorkoutCard(l, k, k, k + 1, { needHits, tag: 'expiring' }), rVal });
      }
    }
    out.sort((a, b) => a.rVal - b.rVal);
    return dedupWorkoutCards(out.map(x => x.card), cap);
  }

  if(sub === 'horizon'){
    const out = [], seenPk = new Set();
    const groups = (typeof allGroups === 'function' ? allGroups() : []).filter(g => {
      if(!g || !Array.isArray(g.ok) || !g.ok.length) return false;
      if(gidFilter) return g.id === gidFilter;
      return !S.activeGids || !S.activeGids.length || S.activeGids.includes(g.id);
    });
    for(let i = 0; i < groups.length; i++){
      const g = groups[i];
      if(typeof computeOpeningHorizon !== 'function') break;
      const hz = computeOpeningHorizon(g, t);
      if(!hz || typeof hz.safeTo !== 'number' || hz.safeTo >= 12) continue;
      const safeTo = Math.max(0, Math.floor(hz.safeTo));
      const targetPly = g.side === 'w' ? (safeTo * 2) : (safeTo * 2 + 1);
      const coreLines = g.ok.filter(l => l && tierOf(l) === 'core' && Array.isArray(l.moves) && targetPly < l.moves.length);
      for(let j = 0; j < coreLines.length; j++){
        const l = coreLines[j];
        const pk = (l.keys && l.keys[targetPly]) || '';
        if(!pk || seenPk.has(pk)) continue;
        if(isAutoPos(pk, t, l.moves[targetPly])){
          const pe = (typeof POS_ERR !== 'undefined' && POS_ERR && Object.prototype.hasOwnProperty.call(POS_ERR, pk)) ? POS_ERR[pk] : null;
          const st = pe ? posErrStatus(pe, t) : null;
          if(!st || st.tier === 'fixed') continue;
        }
        seenPk.add(pk);
        out.push(makeWorkoutCard(l, targetPly, targetPly, targetPly + 1, { needHits, tag: 'horizon' }));
      }
    }
    return dedupWorkoutCards(out, cap);
  }

  if(sub === 'traps'){
    const out = [];
    const byId = new Map(activeLines.map(l => [l.id, l]));
    if(typeof REVLOG !== 'undefined' && Array.isArray(REVLOG)){
      for(let i = REVLOG.length - 1; i >= 0; i--){
        const re = REVLOG[i];
        if(!re || typeof re.id !== 'string') continue;
        const slowHit = typeof re.maxSec === 'number' && Number.isFinite(re.maxSec) && re.maxSec >= 8;
        const trapHit = re.zone === 'trap_punchline';
        if(!slowHit && !trapHit) continue;
        const l = byId.get(re.id);
        if(!l) continue;
        const tp = pickKeyUserPly(l, t);
        if(tp >= 0) out.push(makeWorkoutCard(l, tp, tp, tp + 1, { needHits, tag: trapHit ? 'trap' : 'slow' }));
      }
    }
    for(let i = 0; i < coreFirst.length; i++){
      const l = coreFirst[i];
      if(l.k !== 'p' && tierOf(l) !== 'trap') continue;
      const tp = pickKeyUserPly(l, t);
      if(tp >= 0) out.push(makeWorkoutCard(l, tp, tp, tp + 1, { needHits, tag: 'trap' }));
    }
    return dedupWorkoutCards(out, cap);
  }

  if(sub === 'leech'){
    const out = [];
    const revlogGf2Ids = new Set();
    if(typeof REVLOG !== 'undefined' && Array.isArray(REVLOG)){
      for(let i = 0; i < REVLOG.length; i++){
        const re = REVLOG[i];
        if(re && typeof re.id === 'string' && typeof re.gf === 'number' && Number.isFinite(re.gf) && re.gf >= 2){
          revlogGf2Ids.add(re.id);
        }
      }
    }
    const stMap = (typeof ST !== 'undefined' && ST && typeof ST === 'object' && !Array.isArray(ST)) ? ST : null;
    for(let i = 0; i < coreFirst.length; i++){
      const l = coreFirst[i];
      const rLeech = (stMap && Object.prototype.hasOwnProperty.call(stMap, l.id)) ? stMap[l.id] : null;
      const isLeech = !!(rLeech && (rLeech.leech === 1 || (rLeech.lapses || 0) >= 4));
      if(!isLeech && !revlogGf2Ids.has(l.id)) continue;
      const tp = pickKeyUserPly(l, t);
      if(tp < 0) continue;
      let sp = Math.max(0, tp - 2);
      const wantParity = l.side === 'w' ? 0 : 1;
      if((sp % 2) !== wantParity) sp = sp > 0 ? (sp - 1) : (wantParity < l.moves.length ? wantParity : 0);
      out.push(makeWorkoutCard(l, sp, tp, tp + 1, { needHits, tag: 'leech' }));
    }
    return dedupWorkoutCards(out, cap);
  }

  return [];
}
function getCramDeckCounts(nowOpt, opts){
  const t = (typeof nowOpt === 'number' && Number.isFinite(nowOpt)) ? nowOpt : Date.now();
  return {
    expiring: mineCramDeck('expiring', t, opts).length,
    horizon: mineCramDeck('horizon', t, opts).length,
    traps: mineCramDeck('traps', t, opts).length,
    leech: mineCramDeck('leech', t, opts).length
  };
}
function buildColorPrepQueue(side, nowOpt, opts){
  const s = side === 'b' ? 'b' : 'w';
  const t = (typeof nowOpt === 'number' && Number.isFinite(nowOpt)) ? nowOpt : Date.now();
  const o = (opts && typeof opts === 'object') ? opts : {};
  const gidFilter = (typeof o.gid === 'string' && o.gid) ? o.gid : '';
  const cap = Math.max(1, Math.min(24, (typeof o.limit === 'number' && Number.isFinite(o.limit) && o.limit > 0) ? Math.floor(o.limit) : 24));
  const wantParity = s === 'b' ? 1 : 0;
  const allLines = (typeof ALL !== 'undefined' && Array.isArray(ALL)) ? ALL : [];
  const sideLines = allLines.filter(l => l && l.side === s && isActiveLine(l) && tierOf(l) !== 'off' && (!gidFilter || l.gid === gidFilter) && Array.isArray(l.moves) && l.moves.length > 0);
  if(!sideLines.length) return [];

  const byId = new Map();
  const byPk = new Map();
  for(let i = 0; i < sideLines.length; i++){
    const l = sideLines[i];
    byId.set(l.id, l);
    if(!Array.isArray(l.keys)) continue;
    for(let p = wantParity; p < l.keys.length && p < l.moves.length; p += 2){
      const pk = l.keys[p];
      if(!pk) continue;
      if(!byPk.has(pk)) byPk.set(pk, { line: l, ply: p });
    }
  }

  const out = [];
  const seenLinePly = new Set();
  const seenPks = new Set();
  const pushCard = (line, startPly, targetPly, endPly, prepBucket) => {
    if(out.length >= cap || !line || line.side !== s || !Array.isArray(line.moves) || !line.moves.length) return false;
    if(!isActiveLine(line) || tierOf(line) === 'off' || (gidFilter && line.gid !== gidFilter)) return false;
    const len = line.moves.length;
    const tp = Math.max(0, Math.min(targetPly, len - 1));
    const dk = line.id + ':' + tp;
    if(seenLinePly.has(dk)) return false;
    const pk = (line.keys && line.keys[tp]) || '';
    if(pk && seenPks.has(pk)) return false;
    const sp = Math.max(0, Math.min(startPly, tp));
    const ep = Math.max(tp + 1, Math.min(endPly || (tp + 1), len));
    const card = makeWorkoutCard(line, sp, tp, ep, { needHits: 1, tag: 'colorprep' });
    card.prepBucket = prepBucket;
    seenLinePly.add(dk);
    if(pk) seenPks.add(pk);
    out.push(card);
    return true;
  };
  const spFor = (line, tp) => {
    if(!line || tp <= 0) return 0;
    return Math.max(0, tp - 1);
  };
  const lastUserOf = line => {
    if(!line || !Array.isArray(line.moves) || !line.moves.length) return 0;
    let lu = line.moves.length - 1;
    if(lu > 0 && (lu % 2) !== wantParity) lu--;
    return Math.max(0, lu);
  };
  const resolveLineForPk = (pk, preferredId, fallbackLine) => {
    if(preferredId && byId.has(preferredId)){
      const pl = byId.get(preferredId);
      if(!pk || (Array.isArray(pl.keys) && pl.keys.includes(pk))) return pl;
    }
    if(fallbackLine && fallbackLine.id && byId.has(fallbackLine.id)){
      const fl = byId.get(fallbackLine.id);
      if(!pk || (Array.isArray(fl.keys) && fl.keys.includes(pk))) return fl;
    }
    if(pk && byPk.has(pk)) return byPk.get(pk).line;
    return null;
  };

  const gs = (typeof GAME_SCAN !== 'undefined' && GAME_SCAN && typeof GAME_SCAN === 'object' && !Array.isArray(GAME_SCAN)) ? GAME_SCAN : null;
  const cc = (typeof CC_SYNC !== 'undefined' && CC_SYNC && typeof CC_SYNC === 'object' && !Array.isArray(CC_SYNC)) ? CC_SYNC : null;
  const hasBountyFn = (typeof isBountyResolved === 'function');
  const hasSpotResFn = (typeof isLiveSpotResolvedAfter === 'function');
  const stMap = (typeof ST !== 'undefined' && ST && typeof ST === 'object' && !Array.isArray(ST)) ? ST : null;
  const peMap = (typeof POS_ERR !== 'undefined' && POS_ERR && typeof POS_ERR === 'object' && !Array.isArray(POS_ERR)) ? POS_ERR : null;

  // Tier 1: OTB bounties & live lapses
  const seenBountyIds = new Set();
  const pushBountyArr = arr => {
    if(!Array.isArray(arr)) return;
    for(let i = 0; i < arr.length && out.length < cap; i++){
      const b = arr[i];
      if(!b || b.side !== s) continue;
      const rk = b.id || ((b.gameUuid && b.pk) ? (b.gameUuid + '|' + b.pk) : ('__' + i));
      if(seenBountyIds.has(rk)) continue;
      seenBountyIds.add(rk);
      if(hasBountyFn ? isBountyResolved(b) : (b.resolvedAt > 0)) continue;
      const line = resolveLineForPk(b.pk, b.anchorLineId, null);
      if(!line) continue;
      const tp = resolveBountyStartPly(line, b.pk, b.ply, lastUserOf(line));
      pushCard(line, spFor(line, tp), tp, tp + 1, 'otb');
    }
  };
  if(gs) pushBountyArr(gs.bounties);
  if(cc) pushBountyArr(cc.bounties);
  if(gs && gs.lapses && typeof gs.lapses.forEach === 'function' && out.length < cap){
    const lapseList = [];
    gs.lapses.forEach(e => {
      if(!e || e.side !== s) return;
      const resolved = hasSpotResFn ? isLiveSpotResolvedAfter(e.pk, e.lastTs, e.lines, { allowStFallback: false }) : !!e.resolved;
      if(!resolved) lapseList.push(e);
    });
    lapseList.sort((a, b) => ((b.count || 0) - (a.count || 0)) || ((b.lastTs || 0) - (a.lastTs || 0)));
    for(let i = 0; i < lapseList.length && out.length < cap; i++){
      const e = lapseList[i];
      const line = resolveLineForPk(e.pk, e.line && e.line.id, e.line);
      if(!line) continue;
      const tp = resolveBountyStartPly(line, e.pk, e.k, lastUserOf(line));
      pushCard(line, spFor(line, tp), tp, tp + 1, 'otb');
    }
  }

  // Tier 2: OTB hesitations
  if(gs && gs.hesitations && typeof gs.hesitations.forEach === 'function' && out.length < cap){
    const hesList = [];
    gs.hesitations.forEach(h => {
      if(!h || h.side !== s) return;
      const resolved = hasSpotResFn ? isLiveSpotResolvedAfter(h.pk, h.lastTs, h.line ? [h.line] : [], { allowStFallback: false }) : !!h.resolved;
      if(!resolved) hesList.push(h);
    });
    hesList.sort((a, b) => ((b.count || 0) - (a.count || 0)) || ((b.avgThink || 0) - (a.avgThink || 0)));
    for(let i = 0; i < hesList.length && out.length < cap; i++){
      const h = hesList[i];
      const line = resolveLineForPk(h.pk, h.line && h.line.id, h.line);
      if(!line) continue;
      const tp = resolveBountyStartPly(line, h.pk, h.k, lastUserOf(line));
      pushCard(line, spFor(line, tp), tp, tp + 1, 'otb');
    }
  }

  // Tier 3: Relearning lines & fresh POS_ERR spots ranked by spotPosFanout
  if(out.length < cap){
    const relearnLines = sideLines.filter(l => {
      const r = (stMap && Object.prototype.hasOwnProperty.call(stMap, l.id)) ? stMap[l.id] : null;
      return !!(r && r.state === 'relearning');
    });
    relearnLines.sort((a, b) => {
      const ca = tierOf(a) === 'core' ? 0 : 1;
      const cb = tierOf(b) === 'core' ? 0 : 1;
      if(ca !== cb) return ca - cb;
      const pa = (typeof reviewPriority === 'function') ? reviewPriority(a, t) : 0;
      const pb = (typeof reviewPriority === 'function') ? reviewPriority(b, t) : 0;
      return pb - pa;
    });
    for(let i = 0; i < relearnLines.length && out.length < cap; i++){
      const l = relearnLines[i];
      const tp = pickKeyUserPly(l, t);
      if(tp >= 0) pushCard(l, spFor(l, tp), tp, tp + 1, 'weak');
    }
  }
  if(peMap && typeof posErrStatus === 'function' && out.length < cap){
    const freshSpots = [];
    byPk.forEach((info, pk) => {
      if(pk === '_migrated' || seenPks.has(pk) || !Object.prototype.hasOwnProperty.call(peMap, pk)) return;
      const pe = peMap[pk];
      const st = pe ? posErrStatus(pe, t) : null;
      if(st && st.tier === 'fresh'){
        const fan = (typeof spotPosFanout === 'function') ? spotPosFanout(s, pk) : 1;
        freshSpots.push({ pk, line: info.line, ply: info.ply, fan, latest: st.latest || 0 });
      }
    });
    freshSpots.sort((a, b) => (b.fan - a.fan) || (b.latest - a.latest));
    for(let i = 0; i < freshSpots.length && out.length < cap; i++){
      const spItem = freshSpots[i];
      pushCard(spItem.line, spFor(spItem.line, spItem.ply), spItem.ply, spItem.ply + 1, 'weak');
    }
  }

  // Tier 4: Horizon frontier
  if(out.length < cap){
    const hzCards = mineCramDeck('horizon', t, Object.assign({}, o, { limit: cap })).filter(c => c && c.line && c.line.side === s);
    for(let i = 0; i < hzCards.length && out.length < cap; i++){
      const c = hzCards[i];
      pushCard(c.line, spFor(c.line, c.targetPly), c.targetPly, c.targetPly + 1, 'horizon');
    }
  }

  // Tier 5: Expiring auto & due Core
  if(out.length < cap){
    const expCards = mineCramDeck('expiring', t, Object.assign({}, o, { limit: cap })).filter(c => c && c.line && c.line.side === s);
    for(let i = 0; i < expCards.length && out.length < cap; i++){
      const c = expCards[i];
      pushCard(c.line, spFor(c.line, c.targetPly), c.targetPly, c.targetPly + 1, 'due');
    }
  }
  if(out.length < cap){
    const dueCore = sideLines.filter(l => tierOf(l) === 'core' && !isNew(l) && isDue(l, t));
    dueCore.sort((a, b) => {
      const pa = (typeof reviewPriority === 'function') ? reviewPriority(a, t) : 0;
      const pb = (typeof reviewPriority === 'function') ? reviewPriority(b, t) : 0;
      return pb - pa;
    });
    for(let i = 0; i < dueCore.length && out.length < cap; i++){
      const l = dueCore[i];
      const tp = pickKeyUserPly(l, t);
      if(tp >= 0) pushCard(l, spFor(l, tp), tp, tp + 1, 'due');
    }
  }

  // Tier 6: Trap & warmup fill (ensures full sprint even on fresh Starter profiles)
  if(out.length < cap){
    const trapCards = mineCramDeck('traps', t, Object.assign({}, o, { limit: cap })).filter(c => c && c.line && c.line.side === s);
    for(let i = 0; i < trapCards.length && out.length < cap; i++){
      const c = trapCards[i];
      pushCard(c.line, spFor(c.line, c.targetPly), c.targetPly, c.targetPly + 1, 'core');
    }
  }
  if(out.length < cap){
    const coreSeen = sideLines.filter(l => tierOf(l) === 'core' && !isNew(l));
    const coreNew = sideLines.filter(l => tierOf(l) === 'core' && isNew(l));
    const nonCore = sideLines.filter(l => tierOf(l) !== 'core');
    const fill = shuffleWorkoutArr(coreSeen).concat(shuffleWorkoutArr(coreNew), shuffleWorkoutArr(nonCore));
    for(let i = 0; i < fill.length && out.length < cap; i++){
      const l = fill[i];
      const tp = pickKeyUserPly(l, t);
      if(tp >= 0) pushCard(l, spFor(l, tp), tp, tp + 1, 'core');
    }
  }

  return out;
}
function getColorPrepCounts(nowOpt){
  const t = (typeof nowOpt === 'number' && Number.isFinite(nowOpt)) ? nowOpt : Date.now();
  const wQ = buildColorPrepQueue('w', t);
  const bQ = buildColorPrepQueue('b', t);
  const tally = q => {
    const m = { otb: 0, weak: 0, horizon: 0, due: 0, core: 0 };
    for(let i = 0; i < q.length; i++){
      const bk = q[i] && q[i].prepBucket;
      if(bk && Object.prototype.hasOwnProperty.call(m, bk)) m[bk]++;
    }
    return m;
  };
  return { w: wQ.length, b: bQ.length, wMix: tally(wQ), bMix: tally(bQ) };
}
function buildRepliesForGauntletHub(side, hubPk, gidFilter){
  const idxMap = (typeof ACTIVE_POS_INDEX !== 'undefined' && ACTIVE_POS_INDEX && ACTIVE_POS_INDEX[side]) ? ACTIVE_POS_INDEX[side] : null;
  if(!idxMap || !hubPk) return [];
  const arr = idxMap.get(hubPk);
  if(!Array.isArray(arr) || !arr.length) return [];
  const tierRank = l => { const tr = tierOf(l); return tr === 'core' ? 0 : (tr === 'extra' ? 1 : (tr === 'alt' ? 2 : 3)); };
  const byMv = new Map();
  for(let i = 0; i < arr.length; i++){
    const entry = arr[i];
    if(!entry || !entry.move || !Array.isArray(entry.lines)) continue;
    const mk = moveKeyOf(entry.move);
    if(!mk) continue;
    const valid = entry.lines.filter(item => {
      if(!item || !item.l || !Array.isArray(item.l.moves)) return false;
      if(!isActiveLine(item.l) || tierOf(item.l) === 'off') return false;
      if(gidFilter && item.l.gid !== gidFilter) return false;
      if(typeof item.nextPly !== 'number' || item.nextPly < 1 || item.nextPly >= item.l.moves.length) return false;
      const oppTurn = ((item.nextPly - 1) % 2 === 0) ? 'w' : 'b';
      return oppTurn !== side;
    });
    if(!valid.length) continue;
    valid.sort((a, b) => tierRank(a.l) - tierRank(b.l));
    if(!byMv.has(mk)){
      byMv.set(mk, { mk, san: entry.san || '', move: entry.move, line: valid[0].l, nextPly: valid[0].nextPly });
    }
  }
  return [...byMv.values()];
}
function collectGauntletHubs(opts){
  const o = opts || {};
  const gidFilter = (typeof o.gid === 'string' && o.gid) ? o.gid : '';
  if(o.hubPk){
    const sides = (o.side === 'w' || o.side === 'b') ? [o.side] : ['w', 'b'];
    for(let i = 0; i < sides.length; i++){
      const side = sides[i];
      let replies = buildRepliesForGauntletHub(side, o.hubPk, gidFilter);
      if(replies.length < 2 && gidFilter) replies = buildRepliesForGauntletHub(side, o.hubPk, '');
      if(replies.length >= 2){
        const r0 = replies[0];
        const prefixSans = Array.isArray(o.prefixSans) && o.prefixSans.length
          ? o.prefixSans.slice()
          : (r0.line && Array.isArray(r0.line.sans) ? r0.line.sans.slice(0, r0.nextPly - 1) : []);
        const gid = gidFilter || (r0.line ? r0.line.gid : '');
        return [{ hubPk: o.hubPk, side, gid, prefixSans, replies: replies.slice(0, 6) }];
      }
    }
    return [];
  }
  const now = Date.now();
  const hubs = [];
  ['w', 'b'].forEach(side => {
    const idxMap = (typeof ACTIVE_POS_INDEX !== 'undefined' && ACTIVE_POS_INDEX && ACTIVE_POS_INDEX[side]) ? ACTIVE_POS_INDEX[side] : null;
    if(!idxMap) return;
    idxMap.forEach((_arr, hubPk) => {
      const replies = buildRepliesForGauntletHub(side, hubPk, gidFilter);
      if(replies.length < 2 || replies.length > 6) return;
      const r0 = replies[0];
      const depth = r0.nextPly - 1;
      const coreCnt = replies.filter(r => tierOf(r.line) === 'core').length;
      const weakCnt = replies.filter(r => {
        const pk = r.line.keys && r.line.keys[r.nextPly];
        return pk && !isAutoPos(pk, now, r.line.moves[r.nextPly]);
      }).length;
      const depthScore = (depth >= 2 && depth <= 10) ? 2 : 0;
      const sizeScore = (replies.length >= 3 && replies.length <= 5) ? 2 : 1;
      const score = coreCnt * 3 + weakCnt * 2 + depthScore + sizeScore;
      const gid = replies.every(r => r.line.gid === r0.line.gid) ? r0.line.gid : (gidFilter || '');
      const prefixSans = Array.isArray(r0.line.sans) ? r0.line.sans.slice(0, depth) : [];
      hubs.push({ hubPk, side, gid, prefixSans, replies, score });
    });
  });
  hubs.sort((a, b) => b.score - a.score || b.replies.length - a.replies.length);
  const lim = Math.max(1, Math.min(50, o.limit || 20));
  return hubs.slice(0, lim);
}
function buildPressureQueue(opts){
  const o = opts || {};
  const now = Date.now();
  const limit = Math.max(1, Math.min(30, o.limit || 12));
  const gidFilter = (typeof o.gid === 'string' && o.gid) ? o.gid : '';
  const cards = [];
  const seenPk = new Set();
  const pushCard = (l, ply) => {
    if(!l || !Array.isArray(l.moves) || ply < 0 || ply >= l.moves.length) return false;
    const pk = (l.keys && l.keys[ply]) || '';
    if(pk && seenPk.has(pk)) return false;
    if(pk) seenPk.add(pk);
    cards.push(makeWorkoutCard(l, ply, ply, ply + 1, { needHits: 1, tag: 'pressure' }));
    return true;
  };
  if(o.focusLine && isActiveLine(o.focusLine) && tierOf(o.focusLine) !== 'off' && Array.isArray(o.focusLine.moves)){
    let fp = -1;
    if(o.focusPk && Array.isArray(o.focusLine.keys)){
      const idx = o.focusLine.keys.indexOf(o.focusPk);
      if(idx >= 0 && ((idx % 2 === 0 ? 'w' : 'b') === o.focusLine.side)) fp = idx;
    }
    if(fp < 0) fp = pickKeyUserPly(o.focusLine, now);
    if(fp >= 0) pushCard(o.focusLine, fp);
  }
  const active = ALL.filter(l => isActiveLine(l) && tierOf(l) !== 'off' && (!gidFilter || l.gid === gidFilter) && Array.isArray(l.moves) && l.moves.length > 0);
  if(o.focusPk && !cards.length){
    for(let i = 0; i < active.length; i++){
      const l = active[i];
      if(!Array.isArray(l.keys)) continue;
      const idx = l.keys.indexOf(o.focusPk);
      if(idx >= 0 && ((idx % 2 === 0 ? 'w' : 'b') === l.side)){ pushCard(l, idx); break; }
    }
  }
  const corePool = active.filter(l => tierOf(l) === 'core');
  const otherPool = active.filter(l => tierOf(l) !== 'core');
  const rankedCore = corePool.slice().sort((a, b) => {
    const wa = (typeof weakScore === 'function' ? weakScore(a) : 0) + (isNew(a) ? 0 : 1);
    const wb = (typeof weakScore === 'function' ? weakScore(b) : 0) + (isNew(b) ? 0 : 1);
    return wb - wa;
  });
  const pools = [rankedCore, shuffleWorkoutArr(otherPool)];
  for(let p = 0; p < pools.length && cards.length < limit; p++){
    const pool = pools[p];
    for(let i = 0; i < pool.length && cards.length < limit; i++){
      const l = pool[i];
      const tp = pickKeyUserPly(l, now);
      if(tp >= 0) pushCard(l, tp);
    }
  }
  if(cards.length < limit){
    for(let i = 0; i < corePool.length && cards.length < limit; i++){
      const l = corePool[i];
      const uPlies = getUserTurnPlies(l);
      for(let j = uPlies.length - 1; j >= 0 && cards.length < limit; j--){
        pushCard(l, uPlies[j]);
      }
    }
  }
  return dedupWorkoutCards(cards, limit);
}

// ======================= TRAINING STUDIO WORKOUT ENGINE (PHASE 2: M3) =======================
const PQ_OVERLAY_RE = (typeof OVERLAY_RE !== 'undefined') ? OVERLAY_RE : /^([gbr]:(?!([a-h][1-8])-\2$)[a-h][1-8]-[a-h][1-8]|r:[a-h][1-8])$/;
const PQ_FALLBACK_STRUCTS = ['Carlsbad', 'IQP', 'Closed Center', 'Open Center', 'Maroczy Bind'];

function parsePlanQuizTokens(line){
  const p = line && line.p;
  if(!p || !Array.isArray(p.a)) return [];
  const seen = new Set(), out = [];
  for(let i = 0; i < p.a.length; i++){
    const tok = p.a[i];
    if(typeof tok !== 'string' || !PQ_OVERLAY_RE.test(tok) || seen.has(tok)) continue;
    const spec = tok.slice(2);
    if(spec.includes('-')){
      const parts = spec.split('-');
      if(parts[0] === parts[1]) continue;
    }
    seen.add(tok);
    out.push(tok);
  }
  return out;
}
function planQuizKindLabel(kind){
  if(kind === 'g') return 'pawn break';
  if(kind === 'b') return 'piece route';
  if(kind === 'r') return 'target';
  return 'structure';
}
function getPlanQuizCounts(opts){
  const o = opts || {};
  const gidFilter = (typeof o.gid === 'string' && o.gid) ? o.gid : '';
  let arrows = 0, structOnly = 0;
  for(let i = 0; i < ALL.length; i++){
    const l = ALL[i];
    if(!l || !isActiveLine(l) || tierOf(l) === 'off' || (gidFilter && l.gid !== gidFilter) || !l.p) continue;
    if(parsePlanQuizTokens(l).length > 0) arrows++;
    else if(typeof l.p.st === 'string' && l.p.st.trim()) structOnly++;
  }
  return { arrows, structOnly };
}
function buildPlanQuizQueue(opts){
  const o = opts || {};
  const gidFilter = (typeof o.gid === 'string' && o.gid) ? o.gid : '';
  const wantKind = (o.pqKind === 'g' || o.pqKind === 'b' || o.pqKind === 'r') ? o.pqKind : 'mix';
  const limit = Math.max(1, Math.min(20, o.limit || 10));
  const active = ALL.filter(l => l && isActiveLine(l) && tierOf(l) !== 'off' && (!gidFilter || l.gid === gidFilter) && Array.isArray(l.moves) && l.moves.length > 0 && l.p);
  const allStructs = [], stSeen = new Set();
  for(let i = 0; i < ALL.length; i++){
    const st = (ALL[i] && ALL[i].p && typeof ALL[i].p.st === 'string') ? ALL[i].p.st.trim() : '';
    if(st && !stSeen.has(st)){ stSeen.add(st); allStructs.push(st); }
  }
  const coreFirst = shuffleWorkoutArr(active.filter(l => tierOf(l) === 'core'))
    .concat(shuffleWorkoutArr(active.filter(l => tierOf(l) !== 'core')));
  const cards = [];
  let rot = 0;
  for(let i = 0; i < coreFirst.length && cards.length < limit; i++){
    const l = coreFirst[i];
    const valid = parsePlanQuizTokens(l);
    const stName = (l.p && typeof l.p.st === 'string') ? l.p.st.trim() : '';
    if(valid.length > 0 && o.pqMode !== 'struct'){
      const kinds = ['g', 'b', 'r'].filter(k => valid.some(t => t.startsWith(k + ':')));
      if(!kinds.length) continue;
      let pickedKind = '';
      if(wantKind !== 'mix'){
        if(!kinds.includes(wantKind)) continue;
        pickedKind = wantKind;
      } else {
        pickedKind = kinds[rot % kinds.length];
        rot++;
      }
      const accepted = valid.filter(t => t.startsWith(pickedKind + ':'));
      const acceptedSq = new Set();
      const acceptedArrows = new Set();
      let hintMove = null;
      for(let j = 0; j < accepted.length; j++){
        const spec = accepted[j].slice(2);
        if(spec.includes('-')){
          acceptedArrows.add(spec);
          if(!hintMove){
            const parts = spec.split('-');
            hintMove = { from: sqi(parts[0]), to: sqi(parts[1]) };
          }
        } else {
          acceptedSq.add(spec);
        }
      }
      const c = makeWorkoutCard(l, l.moves.length, l.moves.length, l.moves.length, { needHits: 1, tag: 'planquiz-arrow' });
      c.startPly = l.moves.length;
      c.targetPly = l.moves.length;
      c.endPly = l.moves.length;
      c.pqMode = 'arrow';
      c.pqKind = pickedKind;
      c.pqAccepted = accepted;
      c.pqAcceptedSq = acceptedSq;
      c.pqAcceptedArrows = acceptedArrows;
      c.pqAcceptsSq = acceptedSq.size > 0;
      c.pqAcceptsArrows = acceptedArrows.size > 0;
      c.pqHintMove = hintMove;
      c.pqAttempts = 0;
      c.pqRevealed = false;
      c.pqCorrectSt = stName;
      cards.push(c);
    } else if(stName && (wantKind === 'mix' || o.pqMode === 'struct')){
      const pool = allStructs.filter(s => s !== stName);
      for(let f = 0; f < PQ_FALLBACK_STRUCTS.length && pool.length < 2; f++){
        if(PQ_FALLBACK_STRUCTS[f] !== stName && !pool.includes(PQ_FALLBACK_STRUCTS[f])) pool.push(PQ_FALLBACK_STRUCTS[f]);
      }
      const distractors = shuffleWorkoutArr(pool).slice(0, 2);
      const choices = shuffleWorkoutArr([stName].concat(distractors));
      const c = makeWorkoutCard(l, l.moves.length, l.moves.length, l.moves.length, { needHits: 1, tag: 'planquiz-struct' });
      c.startPly = l.moves.length;
      c.targetPly = l.moves.length;
      c.endPly = l.moves.length;
      c.pqMode = 'struct';
      c.pqKind = 'st';
      c.pqAccepted = [];
      c.pqAcceptsSq = false;
      c.pqAcceptsArrows = false;
      c.pqCorrectSt = stName;
      c.pqChoices = choices;
      c.pqPickedIdx = -1;
      c.pqAttempts = 0;
      c.pqRevealed = false;
      cards.push(c);
    }
  }
  return cards;
}
function matchPlanQuizInput(card, fromSq, toSq, isArrow){
  if(!card || card.pqMode !== 'arrow') return null;
  if(fromSq < 0 || fromSq > 63 || toSq < 0 || toSq > 63) return null;
  const s1 = sqNameOf(fromSq), s2 = sqNameOf(toSq);
  if(isArrow && fromSq !== toSq){
    if(card.pqAcceptsArrows){
      const key = s1 + '-' + s2;
      if(card.pqAcceptedArrows && card.pqAcceptedArrows.has(key)) return card.pqKind + ':' + key;
      return null;
    }
    if(card.pqKind === 'r' && card.pqAcceptsSq && card.pqAcceptedSq && card.pqAcceptedSq.has(s2)){
      return 'r:' + s2;
    }
    return null;
  }
  if(card.pqKind === 'r' && card.pqAcceptsSq && card.pqAcceptedSq && card.pqAcceptedSq.has(s2)){
    return 'r:' + s2;
  }
  return null;
}
function onPlanQuizTap(i){
  const w = S.workout;
  if(!w || w.over || w.msgTimerId || w.kind !== 'planquiz' || !w.cur || w.cur.pqMode !== 'arrow') return;
  const card = w.cur;
  if(card.pqKind === 'r' && card.pqAcceptsSq && !card.pqAcceptsArrows){
    attemptPlanQuizInput(i, i, false);
    return;
  }
  if(S.selSq < 0){
    S.selSq = i;
    if(typeof render === 'function') render();
    return;
  }
  if(i === S.selSq){
    if(card.pqKind === 'r' && card.pqAcceptsSq){
      attemptPlanQuizInput(i, i, false);
    } else {
      S.selSq = -1;
      if(typeof render === 'function') render();
    }
    return;
  }
  const fromSq = S.selSq;
  S.selSq = -1;
  attemptPlanQuizInput(fromSq, i, true);
}
function attemptPlanQuizInput(fromSq, toSq, isArrow){
  const w = S.workout;
  if(!w || w.over || w.msgTimerId || w.kind !== 'planquiz' || !w.cur || w.cur.pqMode !== 'arrow') return;
  const card = w.cur;
  const matched = matchPlanQuizInput(card, fromSq, toSq, isArrow);
  const nowPq = Date.now();
  const pqPause = (w.cardPausedMs || 0) + (w.cardHiddenAt ? Math.max(0, nowPq - w.cardHiddenAt) : 0);
  const ms = Math.max(1, w.cardStartMs > 0 ? (nowPq - w.cardStartMs - pqPause) : 1);
  S.selSq = -1;
  if(matched){
    card.pqRevealed = true;
    w.pqRevealTokens = card.pqAccepted.slice();
    const clean = !card.missed;
    if(clean){ w.cleared++; w.streak++; if(w.streak > w.bestStreak) w.bestStreak = w.streak; }
    else { w.streak = 0; }
    w.results.push({ lineId: S.line ? S.line.id : '', pk: card.pk || '', ply: card.targetPly, san: matched, ok: clean, reason: clean ? 'clean' : 'retry', ms });
    beep('ok'); haptic(16);
    const suffix = card.pqAccepted.length > 1 ? (' (all: ' + card.pqAccepted.join(', ') + ')') : '';
    setMsg((clean ? 'OK ' : 'Hinted/retried - ') + matched + suffix, clean ? 'ok' : 'info');
    S.done = true;
    if(typeof render === 'function') render();
    const tk = S.token;
    w.msgTimerId = setTimeout(()=>{
      if(S.workout !== w || w.over || tk !== S.token) return;
      w.msgTimerId = 0;
      runOrDeferWorkoutCb(w, tk, ()=>{ advanceWorkoutCard(); });
    }, 900);
    return;
  }
  card.pqAttempts = (card.pqAttempts || 0) + 1;
  card.missed = true;
  w.fails++;
  w.streak = 0;
  if(w.flashTimerId){ clearTimeout(w.flashTimerId); w.flashTimerId = 0; }
  S.flash = toSq;
  beep('bad'); haptic(18);
  if(card.pqAttempts >= 2){
    card.pqRevealed = true;
    w.pqRevealTokens = card.pqAccepted.slice();
    w.results.push({ lineId: S.line ? S.line.id : '', pk: card.pk || '', ply: card.targetPly, san: card.pqAccepted.join('/'), ok: false, reason: 'reveal', ms });
    setMsg('Revealed: ' + card.pqAccepted.join(', '), 'bad');
    S.done = true;
    if(typeof render === 'function') render();
    const tk = S.token;
    w.msgTimerId = setTimeout(()=>{
      if(S.workout !== w || w.over || tk !== S.token) return;
      w.msgTimerId = 0;
      runOrDeferWorkoutCb(w, tk, ()=>{
        S.flash = -1;
        advanceWorkoutCard();
      });
    }, 1300);
  } else {
    setMsg('Not one of the marked ' + planQuizKindLabel(card.pqKind) + 's. Try again!', 'bad');
    if(typeof render === 'function') render();
    const tk = S.token;
    w.flashTimerId = setTimeout(()=>{ if(S.workout !== w || tk !== S.token) return; w.flashTimerId = 0; S.flash = -1; if(typeof render === 'function') render(); }, 420);
  }
}
function attemptPlanQuizStruct(choiceIdx){
  const w = S.workout;
  if(!w || w.over || w.msgTimerId || w.kind !== 'planquiz' || !w.cur || w.cur.pqMode !== 'struct') return;
  const card = w.cur;
  if(!Array.isArray(card.pqChoices) || choiceIdx < 0 || choiceIdx >= card.pqChoices.length) return;
  const pick = card.pqChoices[choiceIdx];
  const ok = pick === card.pqCorrectSt;
  const nowPq = Date.now();
  const pqPause = (w.cardPausedMs || 0) + (w.cardHiddenAt ? Math.max(0, nowPq - w.cardHiddenAt) : 0);
  const ms = Math.max(1, w.cardStartMs > 0 ? (nowPq - w.cardStartMs - pqPause) : 1);
  card.pqPickedIdx = choiceIdx;
  card.pqRevealed = true;
  if(ok){ w.cleared++; w.streak++; if(w.streak > w.bestStreak) w.bestStreak = w.streak; beep('ok'); haptic(16); setMsg('OK Structure: ' + card.pqCorrectSt, 'ok'); }
  else { card.missed = true; w.fails++; w.streak = 0; beep('bad'); haptic(18); setMsg('Structure is: ' + card.pqCorrectSt, 'bad'); }
  w.results.push({ lineId: S.line ? S.line.id : '', pk: card.pk || '', ply: card.targetPly, san: card.pqCorrectSt, ok, reason: ok ? 'clean' : 'miss', ms });
  S.done = true;
  if(typeof render === 'function') render();
  const tk = S.token;
  w.msgTimerId = setTimeout(()=>{
    if(S.workout !== w || w.over || tk !== S.token) return;
    w.msgTimerId = 0;
    runOrDeferWorkoutCb(w, tk, ()=>{ advanceWorkoutCard(); });
  }, ok ? 850 : 1200);
}
function buildShadowQueue(opts){
  const o = opts || {};
  const blindPlies = (o.blindPlies === 4 || o.plies === 4 || o.sub === '4' || o.sub === '4p') ? 4 : 2;
  const gidFilter = (typeof o.gid === 'string' && o.gid) ? o.gid : '';
  const limit = Math.max(1, Math.min(20, o.limit || 10));
  const now = Date.now();
  const active = ALL.filter(l => l && isActiveLine(l) && tierOf(l) !== 'off' && (!gidFilter || l.gid === gidFilter) && Array.isArray(l.moves) && l.moves.length > blindPlies);
  const coreFirst = shuffleWorkoutArr(active.filter(l => tierOf(l) === 'core'))
    .concat(shuffleWorkoutArr(active.filter(l => tierOf(l) !== 'core')));
  const cards = [];
  for(let i = 0; i < coreFirst.length && cards.length < limit; i++){
    const l = coreFirst[i];
    const wt = l.side === 'w' ? 0 : 1;
    let tp = pickKeyUserPly(l, now);
    if(tp < blindPlies){
      tp = -1;
      for(let k = wt; k < l.moves.length; k += 2){
        if(k >= blindPlies){ tp = k; break; }
      }
    }
    if(tp < blindPlies || tp >= l.moves.length) continue;
    if(((tp % 2 === 0) ? 'w' : 'b') !== l.side) continue;
    const freezePly = tp - blindPlies;
    const c = makeWorkoutCard(l, freezePly, tp, tp + 1, { needHits: 1, tag: 'shadow' });
    c.shadowPlies = blindPlies;
    c.shadowSans = l.sans.slice(freezePly, tp);
    c.shadowMoves = l.moves.slice(freezePly, tp);
    cards.push(c);
  }
  return cards;
}
function playTransposePrefixStep(){
  const w = S.workout;
  if(!w || w.over || (w.kind !== 'transpose' && !(w.kind === 'warmup' && w.cur && w.cur.stageKind === 'transpose')) || !w.cur) return;
  const card = w.cur;
  if(w.altIdx >= card.altMoves.length){
    w.transposePlaying = false;
    w.msgTimerId = 0;
    if(posKey(S.pos) !== card.hubPk){ advanceWorkoutCard(); return; }
    S.ply = card.targetPly;
    S.autoTo = card.targetPly;
    w.endPly = card.targetPly + 1;
    step();
    return;
  }
  const mv = card.altMoves[w.altIdx];
  const lm = userMove(S.pos, mv.from, mv.to, mv.promo || undefined);
  if(!lm){ w.transposePlaying = false; w.msgTimerId = 0; advanceWorkoutCard(); return; }
  const mvSan = card.altSans[w.altIdx] || moveToSAN(S.pos, lm);
  S.pos = makeMove(S.pos, lm);
  S.last = lm;
  w.playedAltSans.push(mvSan);
  w.altIdx++;
  beep('move');
  setMsg('Transposing... (' + w.altIdx + '/' + card.altMoves.length + ')', 'info');
  if(typeof render === 'function') render();
  const tk = S.token;
  w.msgTimerId = setTimeout(()=>{
    if(S.workout !== w || w.over || tk !== S.token) return;
    w.msgTimerId = 0;
    const stepTranspose = ()=>{
      if(S.workout !== w || w.over || tk !== S.token) return;
      playTransposePrefixStep();
    };
    if((typeof isDrillUiPaused === 'function' && isDrillUiPaused()) || (typeof document !== 'undefined' && document.visibilityState === 'hidden')){
      deferredAdvanceFn = stepTranspose;
      deferredAdvanceToken = tk;
      return;
    }
    stepTranspose();
  }, 170);
}
// ======================= TRAINING STUDIO WORKOUT ENGINE (PHASE 3: M4) =======================
function buildLichessAnalysisUrl(fen, side){
  const parts = String(fen || '').trim().split(/\s+/);
  const encFen = parts.map((pt, i) => i === 0 ? pt.split('/').map(encodeURIComponent).join('/') : encodeURIComponent(pt)).join('_');
  return 'https://lichess.org/analysis/standard/' + encFen + '?color=' + (side === 'b' ? 'black' : 'white');
}
function curveballMaterialDeltaCp(posBefore, posAfter, userSide){
  if(!posBefore || !posAfter || !Array.isArray(posBefore.b) || !Array.isArray(posAfter.b)) return 0;
  const valMap = { P: 100, N: 320, B: 330, R: 500, Q: 900, K: 0 };
  const matOf = p => {
    let score = 0;
    for(let i = 0; i < 64; i++){
      const pc = p.b[i];
      if(!pc) continue;
      const v = valMap[pc.toUpperCase()] || 0;
      score += colorOf(pc) === userSide ? v : -v;
    }
    return score;
  };
  return Math.max(-9999, Math.min(9999, matOf(posAfter) - matOf(posBefore)));
}
function pickCurveballFallbackOppMove(pos){
  if(!pos) return null;
  const valMap = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
  const center = new Set([sqi('d4'), sqi('e4'), sqi('d5'), sqi('e5'), sqi('c4'), sqi('f4'), sqi('c5'), sqi('f5')]);
  const cands = [];
  for(let f = 0; f < 64; f++){
    const pc = pos.b[f];
    if(!pc || colorOf(pc) !== pos.turn) continue;
    for(let t = 0; t < 64; t++){
      if(f === t) continue;
      const m = userMove(pos, f, t);
      if(!m) continue;
      const after = makeMove(pos, m);
      let score = 0;
      const cap = pos.b[t];
      if(cap) score += (valMap[cap.toLowerCase()] || 0) * 10 - (valMap[pc.toLowerCase()] || 0);
      if(center.has(t)) score += 2;
      if(inCheck(after, after.turn)) score += 3;
      if(!hasLegalMove(after)) score += 20;
      cands.push({ m, score });
    }
  }
  if(!cands.length) return null;
  cands.sort((a, b) => b.score - a.score);
  return cands[0].m;
}
function clearCurveballTimers(){
  const w = S.workout;
  if(w && w.cbOppTimerId){ clearTimeout(w.cbOppTimerId); w.cbOppTimerId = 0; }
}
function replayCurveballTrapLine(l){
  if(!l || !Array.isArray(l.moves) || l.moves.length < 2) return null;
  const oppPlies = [];
  for(let k = 0; k < l.moves.length - 1; k++){
    const turn = (k % 2 === 0) ? 'w' : 'b';
    if(turn !== l.side) oppPlies.push(k);
  }
  if(!oppPlies.length) return null;
  let oppPly = oppPlies[oppPlies.length - 1];
  if(typeof l.bp === 'number' && oppPlies.includes(l.bp)) oppPly = l.bp;
  let hubPos = startPos();
  const prefixMoves = [];
  const prefixSans = [];
  for(let k = 0; k < oppPly; k++){
    const mv = l.moves[k];
    prefixSans.push((l.sans && l.sans[k]) || moveToSAN(hubPos, mv));
    prefixMoves.push(mv);
    hubPos = makeMove(hubPos, mv);
  }
  const devMove = l.moves[oppPly];
  const devSan = (l.sans && l.sans[oppPly]) || moveToSAN(hubPos, devMove);
  const afterPos = makeMove(hubPos, devMove);
  if(!hasLegalMove(afterPos)) return null;
  return {
    source: 'trap',
    sourceLabel: 'Trap Line',
    line: l,
    gid: l.gid || '',
    side: l.side,
    hubPk: posKey(hubPos),
    hubPos,
    prefixMoves,
    prefixSans,
    oppPly,
    devMove,
    devSan,
    afterPos,
    devLineId: l.id || ''
  };
}
function replayCurveballGap(gp){
  if(!gp || !gp.key || !gp.oppMove || !Array.isArray(gp.prefix) || !gp.prefix.length) return null;
  const devIdx = (typeof gp.dev === 'number' && gp.dev >= 0 && gp.dev < gp.prefix.length) ? gp.dev : (gp.prefix.length - 1);
  const preDevSans = gp.prefix.slice(0, devIdx);
  let hubPos = startPos();
  const prefixMoves = [];
  const prefixSans = [];
  for(let i = 0; i < preDevSans.length; i++){
    const m = parseSAN(hubPos, preDevSans[i]);
    if(!m) return null;
    prefixSans.push(preDevSans[i]);
    prefixMoves.push(m);
    hubPos = makeMove(hubPos, m);
  }
  const side = (gp.side === 'w' || gp.side === 'b') ? gp.side : (hubPos.turn === 'w' ? 'b' : 'w');
  if(hubPos.turn === side) return null;
  const devMove = parseSAN(hubPos, gp.oppMove);
  if(!devMove) return null;
  const afterPos = makeMove(hubPos, devMove);
  if(!hasLegalMove(afterPos)) return null;
  const cleanKey = String(gp.key).replace(/^[wb]\|/, '');
  if(cleanKey && posKey(afterPos) !== cleanKey) return null;
  const anchor = ALL.find(l => l.gid === gp.gid && tierOf(l) === 'core') || ALL.find(l => isActiveLine(l) && l.side === side) || ALL.find(l => l.side === side) || null;
  if(!anchor) return null;
  return {
    source: 'gap',
    sourceLabel: 'My Gap',
    line: anchor,
    gid: gp.gid || anchor.gid || '',
    side,
    hubPk: posKey(hubPos),
    hubPos,
    prefixMoves,
    prefixSans,
    oppPly: devIdx,
    devMove,
    devSan: moveToSAN(hubPos, devMove),
    afterPos,
    devLineId: ''
  };
}
function pickCurveballEngineHub(gidFilter){
  const pool = ALL.filter(l => isActiveLine(l) && tierOf(l) === 'core' && (!gidFilter || l.gid === gidFilter) && Array.isArray(l.moves) && l.moves.length >= 4);
  const src = pool.length ? pool : ALL.filter(l => tierOf(l) !== 'off' && Array.isArray(l.moves) && l.moves.length >= 4);
  if(!src.length) return null;
  const l = src[Math.floor(Math.random() * src.length)];
  const oppPlies = [];
  for(let k = 1; k < Math.min(l.moves.length, 12); k++){
    if(((k % 2 === 0) ? 'w' : 'b') !== l.side) oppPlies.push(k);
  }
  if(!oppPlies.length) return null;
  const oppPly = oppPlies[Math.min(oppPlies.length - 1, Math.floor(Math.random() * oppPlies.length))];
  let hubPos = startPos();
  const prefixMoves = [], prefixSans = [];
  for(let k = 0; k < oppPly; k++){
    const mv = l.moves[k];
    prefixSans.push((l.sans && l.sans[k]) || moveToSAN(hubPos, mv));
    prefixMoves.push(mv);
    hubPos = makeMove(hubPos, mv);
  }
  return {
    source: 'engine',
    sourceLabel: 'Engine MultiPV',
    line: l,
    gid: l.gid || '',
    side: l.side,
    hubPk: posKey(hubPos),
    hubPos,
    prefixMoves,
    prefixSans,
    oppPly,
    devMove: null,
    devSan: '',
    afterPos: null,
    devLineId: l.id || '',
    bookOppMove: l.moves[oppPly]
  };
}
function getCurveballSourceCounts(gidFilter){
  const nonCore = (typeof GAME_SCAN !== 'undefined' && GAME_SCAN && GAME_SCAN.nonCoreHits instanceof Map) ? GAME_SCAN.nonCoreHits : null;
  const gaps = (typeof GAME_SCAN !== 'undefined' && GAME_SCAN && GAME_SCAN.gaps instanceof Map) ? [...GAME_SCAN.gaps.values()] : [];
  const gapCnt = gaps.filter(gp => {
    if(!gp || !gp.key || !gp.oppMove || !Array.isArray(gp.prefix) || !gp.prefix.length) return false;
    if(gidFilter && gp.gid !== gidFilter) return false;
    if(typeof GAP_SKIP !== 'undefined' && GAP_SKIP && GAP_SKIP.has(gp.key)) return false;
    if(nonCore && nonCore.has(gp.key)) return false;
    return true;
  }).length;
  const trapCnt = ALL.filter(l => isActiveLine(l) && tierOf(l) !== 'off' && (!gidFilter || l.gid === gidFilter) && (l.k === 'p' || tierOf(l) === 'trap') && Array.isArray(l.moves) && l.moves.length >= 2).length;
  return { gaps: gapCnt, traps: trapCnt };
}
function buildCurveballCandidate(opts){
  const o = opts || {};
  const want = (o.source === 'gap' || o.source === 'trap' || o.source === 'engine') ? o.source : 'auto';
  const gidFilter = (typeof o.gid === 'string' && o.gid) ? o.gid : '';
  const nonCore = (typeof GAME_SCAN !== 'undefined' && GAME_SCAN && GAME_SCAN.nonCoreHits instanceof Map) ? GAME_SCAN.nonCoreHits : null;
  const tryGap = () => {
    if(typeof GAME_SCAN === 'undefined' || !GAME_SCAN || !(GAME_SCAN.gaps instanceof Map)) return null;
    const raw = [...GAME_SCAN.gaps.values()].filter(gp => {
      if(!gp || !gp.key || !gp.oppMove || !Array.isArray(gp.prefix) || !gp.prefix.length) return false;
      if(gidFilter && gp.gid !== gidFilter) return false;
      if(typeof GAP_SKIP !== 'undefined' && GAP_SKIP && GAP_SKIP.has(gp.key)) return false;
      if(nonCore && nonCore.has(gp.key)) return false;
      return true;
    }).sort((a, b) => (b.pain || 0) - (a.pain || 0) || (b.count || 0) - (a.count || 0));
    for(let i = 0; i < raw.length; i++){
      const cand = replayCurveballGap(raw[i]);
      if(cand) return cand;
    }
    return null;
  };
  const tryTrap = () => {
    const traps = shuffleWorkoutArr(ALL.filter(l => isActiveLine(l) && tierOf(l) !== 'off' && (!gidFilter || l.gid === gidFilter) && (l.k === 'p' || tierOf(l) === 'trap') && Array.isArray(l.moves) && l.moves.length >= 2));
    for(let i = 0; i < traps.length; i++){
      const cand = replayCurveballTrapLine(traps[i]);
      if(cand) return cand;
    }
    return null;
  };
  if(want === 'gap'){ return tryGap() || tryTrap() || pickCurveballEngineHub(gidFilter); }
  if(want === 'trap'){ return tryTrap() || pickCurveballEngineHub(gidFilter); }
  if(want === 'engine'){ return pickCurveballEngineHub(gidFilter) || tryGap() || tryTrap(); }
  return tryGap() || tryTrap() || pickCurveballEngineHub(gidFilter);
}
function applyCurveballFallbackDeviation(w, reason){
  if(!w || w.over || !w.cb || !w.cb.waitingDeviation) return;
  const cb = w.cb;
  cb.sfStatus = reason || 'unavailable';
  const gidFilter = (w.cfg && w.cfg.gid) || '';
  const traps = shuffleWorkoutArr(ALL.filter(l => isActiveLine(l) && tierOf(l) !== 'off' && (!gidFilter || l.gid === gidFilter) && (l.k === 'p' || tierOf(l) === 'trap') && Array.isArray(l.moves) && l.moves.length >= 2));
  let devMv = null, hubPos = sbCurrentPos();
  if(cb.bookOppMove){
    for(let f = 0; f < 64 && !devMv; f++){
      const pc = hubPos.b[f];
      if(!pc || colorOf(pc) !== hubPos.turn) continue;
      for(let t = 0; t < 64; t++){
        if(f === t) continue;
        const m = userMove(hubPos, f, t);
        if(!m) continue;
        if(m.from === cb.bookOppMove.from && m.to === cb.bookOppMove.to && (m.promo || '') === (cb.bookOppMove.promo || '')) continue;
        if(!hasLegalMove(makeMove(hubPos, m))) continue;
        devMv = m; break;
      }
    }
  }
  if(!devMv) devMv = cb.bookOppMove || pickCurveballFallbackOppMove(hubPos);
  if(!devMv && traps.length){
    const tr = replayCurveballTrapLine(traps[0]);
    if(tr){
      S.line = tr.line;
      S.sbBasePos = clonePos(tr.hubPos);
      S.sbBasePly = tr.prefixMoves.length;
      S.sbOrigBasePos = clonePos(tr.hubPos);
      S.sbOrigBasePly = tr.prefixMoves.length;
      S.sbPrefix = tr.prefixSans.slice();
      S.sbPrefixMoves = tr.prefixMoves.slice();
      S.sbSide = tr.side;
      S.sbGid = tr.gid;
      S.sbHist = [];
      S.sbPly = 0;
      cb.source = 'trap';
      cb.sourceLabel = 'Trap Line (fallback)';
      cb.userSide = tr.side;
      cb.hubPk = tr.hubPk || '';
      cb.oppPly = tr.oppPly;
      cb.devLineId = tr.devLineId || '';
      hubPos = tr.hubPos;
      devMv = tr.devMove;
    }
  }
  if(!devMv){ finishCurveballRound(); return; }
  cb.waitingDeviation = false;
  if(cb.source === 'engine') cb.sourceLabel = 'Offline Fallback';
  cb.devMove = devMv;
  cb.devSan = moveToSAN(hubPos, devMv);
  cb.afterDevPos = makeMove(hubPos, devMv);
  sbPlayMove(devMv);
  if(!cb.roundDone){
    cb.baseHistLen = S.sbHist.length;
    setMsg('Curveball (' + cb.sourceLabel + '): ' + cb.devSan + ' - punish it (' + cb.targetPlies + ' moves)!', 'info');
    if(typeof render === 'function') render();
  }
}
function scheduleCurveballOppFallback(w){
  clearCurveballTimers();
  if(!w || w.over || !w.cb || w.cb.roundDone) return;
  if(w.cb.waitingEvalBefore && typeof SF_CB_JOB !== 'undefined' && SF_CB_JOB) return;
  const tk = S.token;
  const delay = (typeof SF_LOAD_FAILED !== 'undefined' && SF_LOAD_FAILED) ? 160 : Math.max(200, (w.cfg && typeof w.cfg.sfTimeoutMs === 'number') ? w.cfg.sfTimeoutMs : 2800);
  w.cbOppTimerId = setTimeout(() => {
    if(S.workout !== w || w.over || tk !== S.token || !S.sandbox || !w.cb || w.cb.roundDone) return;
    w.cbOppTimerId = 0;
    if((typeof SF_CB_JOB !== 'undefined' && SF_CB_JOB) || (typeof document !== 'undefined' && document.visibilityState === 'hidden') || (typeof isDrillUiPaused === 'function' && isDrillUiPaused(true))){
      scheduleCurveballOppFallback(w);
      return;
    }
    const cur = sbCurrentPos();
    if(cur.turn === w.cb.userSide) return;
    const mv = pickCurveballFallbackOppMove(cur);
    if(!mv){ finishCurveballRound(); return; }
    w.cb.sfStatus = w.cb.sfStatus || 'fallback_opp';
    sbPlayMove(mv);
  }, delay);
}
function onCurveballMovePlayed(prevPos, m, san, posAfter){
  const w = S.workout;
  if(!w || w.over || w.kind !== 'curveball' || !w.cb || w.cb.waitingDeviation || w.cb.roundDone) return;
  const cb = w.cb;
  if(prevPos.turn === cb.userSide){
    cb.userMoves.push(san);
    if(!hasLegalMove(posAfter) || cb.userMoves.length >= cb.targetPlies){
      finishCurveballRound();
      return;
    }
    setMsg('Curveball · move ' + cb.userMoves.length + '/' + cb.targetPlies + ' - waiting for reply...', 'info');
    scheduleCurveballOppFallback(w);
  } else {
    clearCurveballTimers();
    if(!hasLegalMove(posAfter)){
      finishCurveballRound();
      return;
    }
    setMsg('Curveball · your move ' + (cb.userMoves.length + 1) + '/' + cb.targetPlies + ' - keep punishing!', 'info');
  }
}
function commitCurveballRec(w){
  if(!w || !w.cb || w.total <= 0 || typeof WORKOUT_REC === 'undefined' || !WORKOUT_REC) return;
  const cb = w.cb;
  const prevCbRuns = WORKOUT_REC.cbRuns || 0;
  const prevCbHeldBest = WORKOUT_REC.cbHeldBest || 0;
  const curBestCp = (typeof WORKOUT_REC.cbBestCp === 'number' && Number.isFinite(WORKOUT_REC.cbBestCp)) ? WORKOUT_REC.cbBestCp : 0;
  const hadEvalPb = prevCbRuns > 0 && curBestCp > -9999 && !(prevCbHeldBest === 0 && curBestCp === 0);
  WORKOUT_REC.totalRuns = (WORKOUT_REC.totalRuns || 0) + 1;
  WORKOUT_REC.totalCleared = (WORKOUT_REC.totalCleared || 0) + w.cleared;
  if(typeof localDayKey === 'function') WORKOUT_REC.lastDay = localDayKey();
  WORKOUT_REC.cbRuns = prevCbRuns + 1;
  let pbNew = false;
  if(cb.held && w.cleared > prevCbHeldBest){
    WORKOUT_REC.cbHeldBest = w.cleared;
    pbNew = true;
  }
  const hasEvalScore = (cb.evalSource === 'stockfish' || cb.evalSource === 'terminal');
  if(cb.held && hasEvalScore && cb.deltaCp !== null){
    const roundedDelta = Math.max(-9998, Math.min(9999, Math.round(cb.deltaCp)));
    if(!hadEvalPb || roundedDelta > curBestCp){
      WORKOUT_REC.cbBestCp = roundedDelta;
      pbNew = true;
    }
  } else if(cb.held && !hadEvalPb){
    WORKOUT_REC.cbBestCp = -9999;
  }
  w.pbNew = pbNew;
  if(typeof saveWorkoutRec === 'function') saveWorkoutRec();
}
function finishCurveballRound(){
  const w = S.workout;
  if(!w || w.over || w.kind !== 'curveball' || !w.cb) return;
  const cb = w.cb;
  if(cb.roundDone) return;
  clearCurveballTimers();
  cb.roundDone = true;
  cb.waitingDeviation = false;
  cb.waitingEvalBefore = false;
  const endPos = S.sandbox ? clonePos(sbCurrentPos()) : clonePos(S.pos);
  const endPly = S.sandbox ? (S.sbBasePly + S.sbPly) : S.ply;
  const endLast = (S.sandbox && S.sbPly > 0) ? S.sbHist[S.sbPly - 1].m : S.last;
  cb.endFen = toFEN(endPos, endPly);
  cb.lichessUrl = buildLichessAnalysisUrl(cb.endFen, cb.userSide);
  cb.matDeltaCp = curveballMaterialDeltaCp(cb.afterDevPos || S.sbBasePos || endPos, endPos, cb.userSide);
  const hasMoves = hasLegalMove(endPos);
  if(!hasMoves){
    const mateCp = inCheck(endPos, endPos.turn) ? (endPos.turn === cb.userSide ? -9999 : 9999) : 0;
    cb.evalAfter = mateCp;
    cb.deltaCp = (cb.evalBefore !== null) ? Math.max(-9999, Math.min(9999, mateCp - cb.evalBefore)) : null;
    cb.held = mateCp >= 0;
    cb.waitingEval = false;
    cb.evalSource = 'terminal';
  } else if(cb.evalBefore !== null && typeof requestCurveballSfJob === 'function' && !(typeof SF_LOAD_FAILED !== 'undefined' && SF_LOAD_FAILED)){
    cb.waitingEval = true;
    cb.held = cb.matDeltaCp >= 0;
    cb.deltaCp = null;
    cb.evalSource = 'pending';
  } else {
    cb.waitingEval = false;
    cb.deltaCp = null;
    cb.held = cb.matDeltaCp >= 0;
    cb.evalSource = 'unavailable';
  }
  w.cleared = cb.held ? (cb.evalSource === 'terminal' && cb.evalAfter === 9999 ? cb.targetPlies : cb.userMoves.length) : 0;
  w.total = cb.targetPlies;
  w.fails = cb.held ? 0 : 1;
  w.results = [{ lineId: cb.devLineId || '', pk: cb.hubPk || '', ply: cb.oppPly || 0, san: cb.devSan || '', ok: !!cb.held, reason: cb.held ? 'held' : 'slipped', ms: Math.max(1, Date.now() - (w.cardStartMs || Date.now())) }];
  if(typeof stopSandboxEngine === 'function') stopSandboxEngine(true);
  if(S.sandbox) exitSandbox(true);
  S.pos = clonePos(endPos);
  S.ply = endPly;
  S.last = endLast;
  completeWorkoutRun();
  if(cb.waitingEval && typeof requestCurveballSfJob === 'function'){
    const tk = S.token;
    requestCurveballSfJob({
      fen: cb.endFen,
      pos: endPos,
      multipv: 1,
      skill: 20,
      depthInline: 8,
      movetime: 400,
      timeoutMs: (w.cfg && typeof w.cfg.sfTimeoutMs === 'number') ? w.cfg.sfTimeoutMs : 2500,
      wo: w,
      token: tk
    }, (res, err) => {
      if(S.workout !== w || tk !== S.token) return;
      cb.waitingEval = false;
      const pv1 = res && res.pvMap && (res.pvMap[1] || res.pvMap['1']);
      if(pv1){
        const afterCp = curveballScoreToUserCp(pv1, endPos.turn, cb.userSide);
        cb.evalAfter = afterCp;
        cb.deltaCp = (cb.evalBefore !== null && afterCp !== null) ? Math.max(-9999, Math.min(9999, afterCp - cb.evalBefore)) : null;
        cb.held = (cb.deltaCp !== null) ? (cb.deltaCp >= -50 && afterCp >= -100) : (cb.matDeltaCp >= 0);
        cb.evalSource = 'stockfish';
        w.cleared = cb.held ? cb.userMoves.length : 0;
        w.fails = cb.held ? 0 : 1;
        if(Array.isArray(w.results) && w.results[0]){
          w.results[0].ok = !!cb.held;
          w.results[0].reason = cb.held ? 'held' : 'slipped';
        }
        commitCurveballRec(w);
      } else {
        cb.evalSource = err || 'unavailable';
        commitCurveballRec(w);
      }
      if(typeof render === 'function') render();
    });
  }
}
function buildWarmupQueue(nowOpt){
  const t = (typeof nowOpt === 'number' && Number.isFinite(nowOpt)) ? nowOpt : Date.now();
  const seen = new Set();
  const out = [];
  const takeUnique = (cands, need, decorate) => {
    let added = 0;
    for(let i = 0; i < cands.length && added < need; i++){
      const c = cands[i];
      if(!c || !c.line || !c.line.id) continue;
      const dk = c.line.id + ':' + c.targetPly;
      if(seen.has(dk)) continue;
      seen.add(dk);
      out.push(decorate(Object.assign({}, c, { needHits: 1, hits: 0, missed: false, requeueCnt: 0, requeued: false })));
      added++;
    }
    return added;
  };
  const fallbackPool = buildPressureQueue({ limit: 20 });
  const stages = [];

  // Stage 1: 3 pressure
  const s1 = takeUnique(buildPressureQueue({ limit: 8 }), 3, c => Object.assign(c, { stageKind: 'pressure', stageLabel: 'Pressure', clocked: true, hideName: false, tempoSec: calcPressureTempoSec('blitz', c.targetPly) }));
  stages.push({ kind: 'pressure', label: 'Pressure', target: 3, actual: s1, substituted: 0 });

  // Stage 2: 2 transpose via M3 collectTranspositionHubs() (substitute pressure cards if empty)
  let trRaw = [];
  if(typeof collectTranspositionHubs === 'function'){
    try{
      const hubs = collectTranspositionHubs({ limit: 6 }) || [];
      trRaw = hubs.map(h => {
        const card = makeWorkoutCard(h.line, 0, h.targetPly, h.targetPly + 1, { needHits: 1, tag: 'transpose' });
        card.altMoves = h.altMoves.slice();
        card.altSans = h.altSans.slice();
        card.hubPk = h.hubPk;
        card.expMove = h.expMove;
        card.expMoveKey = h.expMoveKey;
        card.source = h.source;
        card.crossGid = h.crossGid;
        card.altGroupName = h.altGroupName;
        card.coldBoard = false;
        return card;
      });
    }catch(e){ trRaw = []; }
  }
  const s2Real = takeUnique(trRaw, 2, c => Object.assign(c, { stageKind: 'transpose', stageLabel: 'Transpose', clocked: false, hideName: true, tempoSec: 0 }));
  const s2Sub = s2Real < 2 ? takeUnique(fallbackPool, 2 - s2Real, c => Object.assign(c, { stageKind: 'pressure', stageLabel: 'Pressure (sub)', substitutedFrom: 'transpose', clocked: true, hideName: false, tempoSec: calcPressureTempoSec('blitz', c.targetPly) })) : 0;
  stages.push({ kind: 'transpose', label: 'Transpose', target: 2, actual: s2Real + s2Sub, substituted: s2Sub });

  // Stage 3: 2 horizon-edge cram (gracefully substitute traps or fallback core cards)
  const hzRaw = mineCramDeck('horizon', t, { clock: true });
  const s3Real = takeUnique(hzRaw, 2, c => Object.assign(c, { stageKind: 'cram', stageSub: 'horizon', stageLabel: 'Horizon Cram', clocked: false, hideName: false, tempoSec: 0 }));
  let s3Sub = 0;
  if(s3Real < 2){
    const trapRaw = mineCramDeck('traps', t, { clock: true });
    s3Sub += takeUnique(trapRaw, 2 - s3Real, c => Object.assign(c, { stageKind: 'cram', stageSub: 'traps', stageLabel: 'Traps (sub)', substitutedFrom: 'horizon', clocked: false, hideName: false, tempoSec: 0 }));
  }
  if(s3Real + s3Sub < 2){
    s3Sub += takeUnique(fallbackPool, 2 - s3Real - s3Sub, c => Object.assign(c, { stageKind: 'pressure', stageLabel: 'Pressure (sub)', substitutedFrom: 'horizon', clocked: true, hideName: false, tempoSec: calcPressureTempoSec('blitz', c.targetPly) }));
  }
  stages.push({ kind: 'cram', label: 'Horizon', target: 2, actual: s3Real + s3Sub, substituted: s3Sub });

  // Stage 4: 1 gauntlet (single blind-recall branching-hub reply, else substitute trap/core)
  let handoff = null;
  let s4Real = 0;
  const hubs = collectGauntletHubs({});
  if(hubs.length){
    const pickOrder = shuffleWorkoutArr(hubs.slice(0, Math.min(5, hubs.length))).concat(shuffleWorkoutArr(hubs.slice(5)));
    for(let hi = 0; hi < pickOrder.length && !s4Real; hi++){
      const pickHub = pickOrder[hi];
      const reps = shuffleWorkoutArr(pickHub.replies);
      for(let ri = 0; ri < reps.length && !s4Real; ri++){
        const r = reps[ri];
        if(!r || !r.line) continue;
        const gc = makeWorkoutCard(r.line, Math.max(0, r.nextPly - 1), r.nextPly, Math.min(r.line.moves.length, r.nextPly + 1), { needHits: 1, tag: 'gauntlet' });
        s4Real = takeUnique([gc], 1, c => Object.assign(c, { stageKind: 'gauntlet', stageLabel: 'Gauntlet', clocked: false, hideName: true, tempoSec: 0 }));
        if(s4Real){
          handoff = { hubPk: pickHub.hubPk, side: pickHub.side, prefixSans: (pickHub.prefixSans || []).slice(), gid: pickHub.gid || '', line: r.line };
        }
      }
    }
  }
  const s4Sub = s4Real < 1 ? takeUnique(fallbackPool, 1 - s4Real, c => Object.assign(c, { stageKind: 'pressure', stageLabel: 'Pressure (sub)', substitutedFrom: 'gauntlet', clocked: true, hideName: false, tempoSec: calcPressureTempoSec('blitz', c.targetPly) })) : 0;
  stages.push({ kind: 'gauntlet', label: 'Gauntlet', target: 1, actual: s4Real + s4Sub, substituted: s4Sub });

  return { queue: out, stages, handoff };
}
function loadWorkoutCard(){
  const w = S.workout;
  if(!w || w.over) return;
  if(w.idx >= w.queue.length){ completeWorkoutRun(); return; }
  clearWorkoutTimer({ keepRunClock: isWorkoutRunClocked(w) });
  if(isWorkoutRunClocked(w)) w._dispSec = -1;
  resetDrillTransientState({ clearRetries: false });
  if(isWorkoutRunClocked(w) && w.runStarted) resumeRunClock(w);
  const card = w.queue[w.idx];
  card.pqRevealed = false;
  card.pqPickedIdx = -1;
  card.pqAttempts = 0;
  w.cur = card;
  if(w.kind === 'warmup'){
    w.hideName = !!card.hideName;
    w.tempoSec = card.clocked ? calcPressureTempoSec('blitz', card.targetPly) : 0;
  }
  S.line = card.line;
  S.lastId = card.line.id;
  S.token++;
  S.pos = startPos();
  S.last = null;
  S.ply = 0;
  S.done = false;
  S.graded = false;
  S.planRevealed = false;
  S.planOpen = false;
  S.planCollapsed = false;
  w.pqRevealTokens = [];
  w.playedAltSans = [];
  w.altIdx = 0;
  w.transposePlaying = false;
  w.frozenPos = null;
  w.virtualPos = null;
  w.shadowSans = [];
  w.shadowRevealed = false;
  w.coldFlashActive = false;

  if(w.kind === 'planquiz'){
    for(let k = 0; k < card.line.moves.length; k++){
      const mv = card.line.moves[k];
      S.pos = makeMove(S.pos, mv);
      S.last = mv;
      S.ply++;
    }
    S.autoTo = S.ply;
    w.endPly = S.ply;
    setMsg('', '');
    step();
    return;
  }
  if(w.kind === 'shadow'){
    const fp = Math.max(0, Math.min(card.startPly || 0, Math.max(0, card.line.moves.length - 1)));
    for(let k = 0; k < fp; k++){
      const mv = card.line.moves[k];
      S.pos = makeMove(S.pos, mv);
      S.last = mv;
    }
    const frozenPos = clonePos(S.pos);
    let virtualPos = clonePos(frozenPos);
    const shMoves = Array.isArray(card.shadowMoves) ? card.shadowMoves : card.line.moves.slice(fp, card.targetPly);
    for(let k = 0; k < shMoves.length; k++){
      virtualPos = makeMove(virtualPos, shMoves[k]);
    }
    w.frozenPos = frozenPos;
    w.virtualPos = virtualPos;
    w.shadowSans = Array.isArray(card.shadowSans) ? card.shadowSans.slice() : card.line.sans.slice(fp, card.targetPly);
    w.blindPlies = card.shadowPlies || w.blindPlies || 2;
    w.shadowRevealed = false;
    S.ply = card.targetPly;
    S.autoTo = card.targetPly;
    w.endPly = card.targetPly + 1;
    setMsg('', '');
    step();
    return;
  }
  if((w.kind === 'transpose' || (w.kind === 'warmup' && card.stageKind === 'transpose')) && Array.isArray(card.altMoves) && card.altMoves.length){
    if(card.coldBoard){
      let p = startPos(), lastMv = null;
      const played = [];
      for(let k = 0; k < card.altMoves.length; k++){
        const mv = card.altMoves[k];
        const lm = userMove(p, mv.from, mv.to, mv.promo || undefined);
        if(!lm){ advanceWorkoutCard(); return; }
        played.push(card.altSans[k] || moveToSAN(p, lm));
        p = makeMove(p, lm);
        lastMv = lm;
      }
      if(posKey(p) !== card.hubPk){ advanceWorkoutCard(); return; }
      S.pos = p;
      S.last = lastMv;
      w.playedAltSans = played;
      S.ply = card.targetPly;
      S.autoTo = card.targetPly;
      w.endPly = card.targetPly + 1;
      w.coldFlashActive = true;
      setMsg('', '');
      const tk = S.token;
      w.coldTimerId = setTimeout(()=>{
        if(S.workout !== w || w.over || tk !== S.token) return;
        w.coldTimerId = 0;
        runOrDeferWorkoutCb(w, tk, ()=>{
          w.coldFlashActive = false;
          S.last = null;
          const bw = (typeof document !== 'undefined' && document.getElementById) ? document.getElementById('boardWrap') : null;
          if(bw && bw.classList) bw.classList.remove('wo-cold-flash');
          if(typeof render === 'function') render();
        });
      }, 1100);
      step();
      return;
    }
    S.autoTo = 0;
    w.endPly = card.targetPly + 1;
    w.transposePlaying = true;
    playTransposePrefixStep();
    return;
  }

  const sp = Math.max(0, Math.min(card.startPly || 0, Math.max(0, card.line.moves.length - 1)));
  for(let k = 0; k < sp; k++){
    const mv = card.line.moves[k];
    S.pos = makeMove(S.pos, mv);
    S.last = mv;
    S.ply++;
  }
  S.autoTo = sp;
  w.endPly = Math.max(sp + 1, Math.min(card.endPly || card.line.moves.length, card.line.moves.length));
  setMsg('', '');
  step();
}
function startWorkout(kind, cfg){
  const k = String(kind || '');
  if(k !== 'pressure' && k !== 'cram' && k !== 'gauntlet' && k !== 'transpose' && k !== 'planquiz' && k !== 'shadow' && k !== 'curveball' && k !== 'warmup' && k !== 'colorprep'){
    setMsg('Unknown workout mode.', 'info');
    if(typeof render === 'function') render();
    return false;
  }
  const c = (cfg && typeof cfg === 'object') ? Object.assign({}, cfg) : {};
  let sub = '';
  let queue = [];
  let handoff = null;
  const now = Date.now();
  if(k === 'pressure'){
    sub = (c.sub === 'bullet' || c.sub === 'rapid' || c.sub === 'blitz') ? c.sub : 'blitz';
    queue = buildPressureQueue(c);
    if(!queue.length){
      setMsg('No active positions available for Pressure yet.', 'info');
      if(typeof render === 'function') render();
      return false;
    }
  } else if(k === 'cram'){
    sub = (c.sub === 'expiring' || c.sub === 'horizon' || c.sub === 'traps' || c.sub === 'leech') ? c.sub : 'horizon';
    queue = mineCramDeck(sub, now, c);
    if(!queue.length){
      const label = sub === 'expiring' ? 'Expiring Auto' : (sub === 'horizon' ? 'Horizon Edge' : (sub === 'leech' ? 'Leech Rescue' : 'Traps & Slow'));
      setMsg('No cards in ' + label + ' right now — try Horizon Edge or Traps & Slow.', 'info');
      if(typeof render === 'function') render();
      return false;
    }
  } else if(k === 'gauntlet'){
    const hubs = collectGauntletHubs(c);
    if(!hubs.length){
      setMsg('No branching hubs (2-6 replies) found for Gauntlet.', 'info');
      if(typeof render === 'function') render();
      return false;
    }
    const pickHub = c.hubPk ? hubs[0] : hubs[Math.min(hubs.length - 1, Math.floor(Math.random() * Math.min(5, hubs.length)))];
    const replies = shuffleWorkoutArr(pickHub.replies.slice(0, 6));
    queue = replies.map(r => makeWorkoutCard(r.line, Math.max(0, r.nextPly - 1), r.nextPly, Math.min(r.line.moves.length, r.nextPly + 1), { needHits: 1, tag: 'gauntlet' }));
    handoff = {
      hubPk: pickHub.hubPk,
      side: pickHub.side,
      prefixSans: (pickHub.prefixSans || []).slice(),
      gid: pickHub.gid || '',
      line: (pickHub.replies[0] && pickHub.replies[0].line) || null
    };
    sub = 'hub';
  } else if(k === 'transpose'){
    const hubs = (typeof collectTranspositionHubs === 'function')
      ? collectTranspositionHubs(Object.assign({}, c, { limit: Math.max(1, Math.min(20, c.limit || 10)) }))
      : [];
    if(!hubs.length){
      setMsg('No transposition hubs found in your active mix yet.', 'info');
      if(typeof render === 'function') render();
      return false;
    }
    queue = hubs.map(h => {
      const card = makeWorkoutCard(h.line, 0, h.targetPly, h.targetPly + 1, { needHits: 1, tag: 'transpose' });
      card.altMoves = h.altMoves.slice();
      card.altSans = h.altSans.slice();
      card.hubPk = h.hubPk;
      card.expMove = h.expMove;
      card.expMoveKey = h.expMoveKey;
      card.source = h.source;
      card.crossGid = h.crossGid;
      card.altGroupName = h.altGroupName;
      card.coldBoard = (c.cold === true);
      return card;
    });
    sub = c.cold === true ? 'cold' : 'replay';
  } else if(k === 'planquiz'){
    queue = buildPlanQuizQueue(c);
    if(!queue.length){
      setMsg('No lines with plan arrows or pawn structures found in your active mix.', 'info');
      if(typeof render === 'function') render();
      return false;
    }
    sub = (c.pqKind === 'g' || c.pqKind === 'b' || c.pqKind === 'r') ? c.pqKind : 'mix';
  } else if(k === 'shadow'){
    const bp = (c.blindPlies === 4 || c.plies === 4 || c.sub === '4' || c.sub === '4p') ? 4 : 2;
    queue = buildShadowQueue(Object.assign({}, c, { blindPlies: bp }));
    if(!queue.length){
      setMsg('No active lines long enough for Shadow ' + bp + '-Ply yet.', 'info');
      if(typeof render === 'function') render();
      return false;
    }
    sub = bp + 'p';
  } else if(k === 'warmup'){
    const wu = buildWarmupQueue(now);
    if(!wu.queue.length){
      setMsg('No active positions available for 5-Min Warmup yet.', 'info');
      if(typeof render === 'function') render();
      return false;
    }
    queue = wu.queue;
    handoff = wu.handoff;
    sub = 'circuit';
    c._wuStages = wu.stages;
  } else if(k === 'colorprep'){
    const recSide = (typeof computeColorReadiness === 'function') ? (computeColorReadiness(now).recommendedSide || 'w') : 'w';
    sub = (c.side === 'b' || c.sub === 'b') ? 'b' : ((c.side === 'w' || c.sub === 'w') ? 'w' : recSide);
    const rawDur = (typeof c.durSec === 'number' && Number.isFinite(c.durSec) && c.durSec > 0)
      ? c.durSec
      : ((typeof c.runDurSec === 'number' && Number.isFinite(c.runDurSec) && c.runDurSec > 0) ? c.runDurSec : 90);
    c._runDurMs = Math.round(Math.max(30, Math.min(300, rawDur)) * 1000);
    queue = buildColorPrepQueue(sub, now, c);
    if(!queue.length){
      setMsg('No active ' + (sub === 'b' ? 'Black' : 'White') + ' lines available for Color Prep yet.', 'info');
      if(typeof render === 'function') render();
      return false;
    }
    const pm = { otb: 0, weak: 0, horizon: 0, due: 0, core: 0 };
    for(let i = 0; i < queue.length; i++){
      const bk = queue[i] && queue[i].prepBucket;
      if(bk && Object.prototype.hasOwnProperty.call(pm, bk)) pm[bk]++;
    }
    c._prepMix = pm;
  } else if(k === 'curveball'){
    const cand = buildCurveballCandidate(c);
    if(!cand){
      setMsg('No active lines available for Curveball yet.', 'info');
      if(typeof render === 'function') render();
      return false;
    }
    const targetPlies = (c.targetPlies === 4 || c.plies === 4) ? 4 : 3;
    const prevLineCb = S.workout ? S.workout.prevLine : S.line;
    const prevSbEngineOn = (S.workout && S.workout.kind === 'curveball' && typeof S.workout.prevSbEngineOn === 'boolean') ? S.workout.prevSbEngineOn : S.sbEngineOn;
    if(!S.workout) penalizeIfDirty();
    if(typeof exitActiveSubRunner === 'function') exitActiveSubRunner(true);
    if(S.workout) exitWorkout(true);
    exitSandbox(true);
    cancelBlitzRun();
    if(S.mode !== 'drill'){
      S.mode = 'drill';
      if(typeof document !== 'undefined' && document.querySelectorAll){
        document.querySelectorAll('#modeSeg button').forEach(x=>{
          x.classList.toggle('on', x.dataset.mode === 'drill');
          x.classList.remove('blitz-on');
        });
      }
      if(typeof $ === 'function' && $('blitzHud')) $('blitzHud').style.display = 'none';
    }
    exitSpotDrill();
    const cbState = {
      source: cand.source,
      sourceLabel: cand.sourceLabel,
      devSan: cand.devSan || '',
      devMove: cand.devMove || null,
      bookOppMove: cand.bookOppMove || null,
      devLineId: cand.devLineId || '',
      hubPk: cand.hubPk || '',
      oppPly: cand.oppPly,
      userSide: cand.side,
      targetPlies,
      userMoves: [],
      afterDevPos: cand.afterPos ? clonePos(cand.afterPos) : null,
      evalBefore: null,
      evalAfter: null,
      matDeltaCp: 0,
      deltaCp: null,
      evalSource: 'pending',
      held: false,
      waitingDeviation: !cand.devMove,
      waitingEval: false,
      waitingEvalBefore: false,
      roundDone: false,
      baseHistLen: cand.devMove ? 1 : 0,
      sfStatus: '',
      endFen: '',
      lichessUrl: ''
    };
    const cbCard = makeWorkoutCard(cand.line, Math.max(0, cand.oppPly), Math.min(cand.line.moves.length - 1, cand.oppPly + 1), cand.line.moves.length, { needHits: 1, tag: 'curveball' });
    S.line = cand.line;
    S.lastId = cand.line.id;
    S.workout = {
      kind: 'curveball',
      sub: cand.source,
      queue: [cbCard],
      cur: cbCard,
      idx: 0,
      total: targetPlies,
      cleared: 0,
      fails: 0,
      streak: 0,
      bestStreak: 0,
      fastMs: 0,
      results: [],
      tempoSec: 0,
      deadlineAt: 0,
      pausedRemMs: 0,
      timerId: 0,
      lastTickSec: 3,
      blindPlies: 0,
      evalBefore: null,
      cfg: c,
      hideName: true,
      over: false,
      endPly: 0,
      handoff: { hubPk: cand.hubPk, side: cand.side, prefixSans: cand.prefixSans.slice(), gid: cand.gid, line: cand.line },
      side: cand.side,
      gid: cand.gid,
      prefixSans: cand.prefixSans.slice(),
      pbNew: false,
      cardStartMs: Date.now(),
      msgTimerId: 0,
      cbOppTimerId: 0,
      flashTimerId: 0,
      wuStartMs: 0,
      wuElapsedSec: 0,
      wuStages: [],
      prevLine: prevLineCb || null,
      prevSbEngineOn: !!prevSbEngineOn,
      cb: cbState
    };
    enterSandbox(true, {
      pos: cand.hubPos,
      ply: cand.prefixMoves.length,
      playMove: cand.devMove || undefined,
      engineOn: false,
      msg: cand.devMove
        ? ('Curveball (' + cand.sourceLabel + '): ' + cand.devSan + ' - punish it (' + targetPlies + ' moves)!')
        : 'Curveball: finding an imperfect deviation with offline Stockfish...'
    });
    S.sbPrefix = cand.prefixSans.slice();
    S.sbPrefixMoves = cand.prefixMoves.slice();
    S.sbSide = cand.side;
    S.sbGid = cand.gid;
    S.sbEngineOn = false;
    const woRef = S.workout;
    const tk = S.token;
    if(cbState.waitingDeviation){
      const probeFen = toFEN(cand.hubPos, cand.prefixMoves.length);
      requestCurveballSfJob({
        fen: probeFen,
        pos: cand.hubPos,
        multipv: 4,
        skill: 20,
        depthInline: 8,
        movetime: 450,
        timeoutMs: (typeof c.sfTimeoutMs === 'number') ? c.sfTimeoutMs : 2800,
        wo: woRef,
        token: tk
      }, (res, err) => {
        if(S.workout !== woRef || woRef.over || tk !== S.token || !S.sandbox) return;
        const pick = res ? pickCurveballMultiPvMove(cand.hubPos, res.pvMap) : null;
        if(pick){
          cbState.waitingDeviation = false;
          cbState.sfStatus = 'ok';
          cbState.devMove = pick.move;
          cbState.devSan = moveToSAN(cand.hubPos, pick.move);
          cbState.devDropCp = pick.dropCp;
          cbState.evalBefore = Math.max(-9999, Math.min(9999, Math.round(-pick.candCp)));
          woRef.evalBefore = cbState.evalBefore;
          cbState.afterDevPos = makeMove(cand.hubPos, pick.move);
          sbPlayMove(pick.move);
          if(!cbState.roundDone){
            cbState.baseHistLen = S.sbHist.length;
            setMsg('Curveball (Engine MultiPV -' + pick.dropCp + 'cp): ' + cbState.devSan + ' - punish it (' + targetPlies + ' moves)!', 'info');
            if(typeof render === 'function') render();
          }
        } else {
          applyCurveballFallbackDeviation(woRef, err || 'no_band');
        }
      });
    } else if(cand.afterPos){
      cbState.baseHistLen = S.sbHist.length;
      if(typeof requestCurveballSfJob === 'function' && !(typeof SF_LOAD_FAILED !== 'undefined' && SF_LOAD_FAILED)){
        const baseFen = toFEN(cand.afterPos, cand.prefixMoves.length + 1);
        cbState.waitingEvalBefore = true;
        const started = requestCurveballSfJob({
          fen: baseFen,
          pos: cand.afterPos,
          multipv: 1,
          skill: 20,
          depthInline: 8,
          movetime: 400,
          timeoutMs: (typeof c.sfTimeoutMs === 'number') ? c.sfTimeoutMs : 2400,
          wo: woRef,
          token: tk
        }, (res) => {
          cbState.waitingEvalBefore = false;
          if(S.workout !== woRef || tk !== S.token) return;
          const pv1 = res && res.pvMap && (res.pvMap[1] || res.pvMap['1']);
          if(pv1){
            cbState.evalBefore = curveballScoreToUserCp(pv1, cand.afterPos.turn, cand.side);
            woRef.evalBefore = cbState.evalBefore;
          }
          if(!woRef.over && S.sandbox && !cbState.roundDone && sbCurrentPos().turn !== cbState.userSide){
            scheduleCurveballOppFallback(woRef);
          }
        });
        if(!started) cbState.waitingEvalBefore = false;
      }
    }
    if(typeof render === 'function') render();
    return true;
  }
  const prevLine = S.workout ? S.workout.prevLine : S.line;
  if(!S.workout) penalizeIfDirty();
  if(typeof exitActiveSubRunner === 'function') exitActiveSubRunner(true);
  exitSandbox(true);
  cancelBlitzRun();
  if(S.mode !== 'drill'){
    S.mode = 'drill';
    if(document.querySelectorAll){
      document.querySelectorAll('#modeSeg button').forEach(x=>{
        x.classList.toggle('on', x.dataset.mode === 'drill');
        x.classList.remove('blitz-on');
      });
    }
    if($('blitzHud')) $('blitzHud').style.display = 'none';
  }
  exitSpotDrill();
  if(S.workout) exitWorkout(true);
  S.workout = {
    kind: k,
    sub,
    queue,
    cur: null,
    idx: 0,
    total: queue.length,
    cleared: 0,
    fails: 0,
    streak: 0,
    bestStreak: 0,
    fastMs: 0,
    results: [],
    tempoSec: k === 'pressure' ? calcPressureTempoSec(sub, queue[0].targetPly) : ((k === 'cram' && c.clock === true) ? 5 : 0),
    deadlineAt: 0,
    pausedRemMs: 0,
    timerId: 0,
    lastTickSec: 3,
    blindPlies: (k === 'shadow' && (c.blindPlies === 4 || c.plies === 4 || c.sub === '4' || c.sub === '4p')) ? 4 : ((k === 'shadow') ? 2 : 0),
    fullBlind: (k === 'shadow' && c.fullBlind === true),
    fullBlindRun: (k === 'shadow' && c.fullBlind === true),
    frozenPos: null,
    virtualPos: null,
    shadowSans: [],
    shadowRevealed: false,
    transposePlaying: false,
    altIdx: 0,
    playedAltSans: [],
    coldTimerId: 0,
    coldFlashActive: false,
    pqRevealTokens: [],
    evalBefore: null,
    cfg: c,
    hideName: (k === 'gauntlet' || k === 'transpose' || k === 'planquiz'),
    over: false,
    endPly: 0,
    handoff,
    side: handoff ? handoff.side : '',
    gid: handoff ? handoff.gid : '',
    prefixSans: handoff ? handoff.prefixSans.slice() : [],
    pbNew: false,
    cardStartMs: 0,
    cardPausedMs: 0,
    cardHiddenAt: 0,
    msgTimerId: 0,
    cbOppTimerId: 0,
    flashTimerId: 0,
    wuStartMs: k === 'warmup' ? Date.now() : 0,
    wuPausedMs: 0,
    wuHiddenAt: 0,
    wuElapsedSec: 0,
    wuStages: k === 'warmup' ? (c._wuStages || []) : [],
    runDurMs: k === 'colorprep' ? (c._runDurMs || 90000) : 0,
    runTimerId: 0,
    runDeadlineAt: 0,
    runPausedRemMs: 0,
    runStarted: false,
    runLastTickSec: 6,
    runExpired: false,
    prepSide: k === 'colorprep' ? sub : '',
    prepMix: k === 'colorprep' ? (c._prepMix || null) : null,
    _dispSec: -1,
    cb: null,
    prevLine: prevLine || null
  };
  loadWorkoutCard();
  return true;
}
function exitWorkout(silent){
  const was = S.workout;
  if(!was) return false;
  clearWorkoutTimer();
  clearCurveballTimers();
  S.token++;
  S.workout = null;
  if(was.kind === 'curveball'){
    if(was.cb){
      if(was.over && was.cb.waitingEval){
        was.cb.waitingEval = false;
        was.cb.evalSource = 'unavailable';
        commitCurveballRec(was);
      }
      was.cb.waitingEvalBefore = false;
      was.cb.waitingEval = false;
    }
    if(typeof stopSandboxEngine === 'function') stopSandboxEngine(true);
    exitSandbox(true);
    if(typeof was.prevSbEngineOn === 'boolean') S.sbEngineOn = was.prevSbEngineOn;
  }
  resetDrillTransientState({ clearRetries: false });
  S.done = false;
  S.graded = false;
  updateShotClockUi();
  if(silent) return true;
  const restored = (was.prevLine && ALL.includes(was.prevLine)) ? was.prevLine : null;
  S.line = restored;
  setMsg('Exited workout.', '');
  if(S.mode === 'blitz'){
    if(typeof render === 'function') render();
  } else {
    startLine(!restored);
  }
  return true;
}
function restartWorkoutCard(){
  const w = S.workout;
  if(!w || w.over || !w.cur || S.done || w.msgTimerId || w.kind === 'curveball' || isWorkoutClocked(w) || isWorkoutRunClocked(w)) return;
  loadWorkoutCard();
}
function advanceWorkoutCard(){
  const w = S.workout;
  if(!w || w.over) return;
  if(w.msgTimerId){ clearTimeout(w.msgTimerId); w.msgTimerId = 0; }
  w.idx++;
  if(w.idx >= w.queue.length){ completeWorkoutRun(); return; }
  loadWorkoutCard();
}
function attemptWorkoutMove(fromSq, toSq, chosenPromo){
  const w = S.workout;
  if(!w || w.over || w.msgTimerId || w.transposePlaying) return;
  if(w.kind === 'planquiz'){
    attemptPlanQuizInput(fromSq, toSq, fromSq !== toSq);
    return;
  }
  if(!userTurn()) return;
  const activePos = (w.kind === 'shadow' && w.virtualPos) ? w.virtualPos : S.pos;
  if(!chosenPromo && typeof needsPromoChoice === 'function' && needsPromoChoice(activePos, fromSq, toSq)){
    promptPromotionChoice(activePos.turn, pr => attemptWorkoutMove(fromSq, toSq, pr));
    return;
  }
  const m = userMove(activePos, fromSq, toSq, chosenPromo);
  if(!m){
    if(w.flashTimerId){ clearTimeout(w.flashTimerId); w.flashTimerId = 0; }
    S.flash = toSq; S.selSq = -1; beep('bad');
    if(typeof render === 'function') render();
    const tk = S.token;
    w.flashTimerId = setTimeout(()=>{ if(S.workout !== w || tk !== S.token) return; w.flashTimerId = 0; S.flash = -1; if(typeof render === 'function') render(); }, 260);
    return;
  }
  const exp = (S.line && S.line.moves) ? S.line.moves[S.ply] : null;
  if(!exp) return;
  if(m.from === exp.from && m.to === exp.to && (m.promo || '') === (exp.promo || '')){
    if(isWorkoutClocked(w)){
      const remMs = w.deadlineAt > 0 ? Math.max(0, w.deadlineAt - Date.now()) : (w.pausedRemMs || 0);
      stopWorkoutIntervalOnly(w);
      w.deadlineAt = 0;
      w.pausedRemMs = 0;
      w._lastPlyMs = Math.max(1, Math.round((w.tempoSec * 1000) - remMs));
      updateShotClockUi(remMs);
    } else {
      const nowM = Date.now();
      const cardPause = (w.cardPausedMs || 0) + (w.cardHiddenAt ? Math.max(0, nowM - w.cardHiddenAt) : 0);
      w._lastPlyMs = w.cardStartMs > 0 ? Math.max(1, nowM - w.cardStartMs - cardPause) : 1;
    }
    S.lastWrong = null;
    S.tacDiff = '';
    setMsg('✅ ' + S.line.sans[S.ply], 'ok');
    play(exp, true);
  } else {
    const badSan = moveToSAN(activePos, m);
    if(w.cur) w.cur.missed = true;
    S.mistakes++;
    if(S.plyMissed) S.plyMissed.add(S.ply);
    w.fails++;
    w.streak = 0;
    const wrongObj = { ply: S.ply, pos: clonePos(activePos), move: m, badSan, expectedSan: S.line.sans[S.ply] };
    S.lastWrong = wrongObj;
    if(!S.firstWrong) S.firstWrong = wrongObj;
    const isClockedWo = isWorkoutClocked(w);
    const hideBlindHint = !!(w.kind === 'shadow' && w.fullBlind);
    const skipConfWo = !!(
      w.kind === 'transpose' ||
      (w.kind === 'warmup' && w.cur && w.cur.stageKind === 'transpose') ||
      (w.cfg && w.cfg.cold === true)
    );
    const confWo = (!isClockedWo && !hideBlindHint && !skipConfWo && typeof diagnoseConfusionSlip === 'function')
      ? diagnoseConfusionSlip(S.line, S.ply, m, badSan)
      : { text: '', confusion: null };
    S.tacDiff = (!isClockedWo && !hideBlindHint)
      ? ((typeof diagnoseTacticalSlip === 'function' ? diagnoseTacticalSlip(activePos, m, exp) : '') || confWo.text)
      : '';
    if(w.flashTimerId){ clearTimeout(w.flashTimerId); w.flashTimerId = 0; }
    S.comboStreak = 0;
    S.flash = toSq; S.selSq = -1; beep('slip'); haptic([30, 25, 30]); triggerBoardComboFlash('bad');
    if(!isClockedWo && !hideBlindHint && S.mistakes >= 2){
      S.hint = Math.min(2, S.mistakes - 1);
    }
    setMsg('❌ ' + badSan + ' is not the rep move.' + (!hideBlindHint && S.hint === 1 ? ' (green square = piece)' : (!hideBlindHint && S.hint === 2 ? ' (move shown)' : ' Try again')), 'bad');
    if(typeof render === 'function') render();
    const tk = S.token;
    w.flashTimerId = setTimeout(()=>{ if(S.workout !== w || tk !== S.token) return; w.flashTimerId = 0; S.flash = -1; if(typeof render === 'function') render(); }, 450);
  }
}
function finishWorkoutCard(){
  const w = S.workout;
  if(!w || w.over) return;
  const keepRun = isWorkoutRunClocked(w);
  if(keepRun) pauseRunClock(w);
  clearWorkoutTimer({ keepRunClock: keepRun });
  const card = w.cur;
  const clean = !!(card && !card.missed && S.mistakes === 0);
  const nowFc = Date.now();
  const cardPause = (w.cardPausedMs || 0) + (w.cardHiddenAt ? Math.max(0, nowFc - w.cardHiddenAt) : 0);
  const ms = Math.max(1, w._lastPlyMs || (w.cardStartMs > 0 ? nowFc - w.cardStartMs - cardPause : 1));
  w._lastPlyMs = 0;
  w.results.push({
    lineId: S.line ? S.line.id : '',
    pk: (card && card.pk) || '',
    ply: card ? card.targetPly : S.ply,
    san: (S.line && card && S.line.sans && S.line.sans[card.targetPly]) || '',
    ok: clean,
    reason: clean ? 'clean' : 'retry',
    ms
  });
  let msg = '';
  let cls = 'ok';
  if(clean){
    w.streak++;
    if(w.streak > w.bestStreak) w.bestStreak = w.streak;
    if((w.kind === 'pressure' || (w.kind === 'warmup' && card && card.stageKind === 'pressure')) && (w.fastMs === 0 || ms < w.fastMs)) w.fastMs = ms;
    const nextHits = ((card && card.hits) || 0) + 1;
    const needHits = (card && card.needHits) || 1;
    if(w.kind === 'cram' && nextHits < needHits){
      w.queue.splice(Math.min(w.idx + 4, w.queue.length), 0, Object.assign({}, card, { hits: nextHits, missed: false }));
      msg = '✅ Clean hit ' + nextHits + '/' + needHits + ' — queued 3 ahead.';
    } else {
      w.cleared++;
      msg = (w.kind === 'pressure' || (w.kind === 'warmup' && card && card.clocked)) ? ('✅ ' + (ms / 1000).toFixed(1) + 's!') : '✅ Cleared!';
    }
    beep('ok'); haptic(16);
  } else {
    w.streak = 0;
    const nextRequeue = ((card && card.requeueCnt) || 0) + 1;
    if(((w.kind === 'pressure' || w.kind === 'cram') && card && nextRequeue <= 2) || (w.kind === 'colorprep' && card && nextRequeue <= 1)){
      w.queue.splice(Math.min(w.idx + 4, w.queue.length), 0, Object.assign({}, card, { hits: 0, missed: false, requeueCnt: nextRequeue, requeued: true }));
      msg = 'Missed — re-queued 3 ahead.';
    } else {
      msg = 'Next card…';
    }
    cls = 'info';
  }
  S.done = true;
  setMsg(msg, cls);
  if(w.idx + 1 >= w.queue.length){
    completeWorkoutRun(clean);
    return;
  }
  if(typeof render === 'function') render();
  const tk = S.token;
  const advDelay = w.kind === 'shadow' ? 850 : 450;
  w.msgTimerId = setTimeout(()=>{
    if(S.workout !== w || w.over || tk !== S.token) return;
    w.msgTimerId = 0;
    runOrDeferWorkoutCb(w, tk, ()=>{ advanceWorkoutCard(); });
  }, advDelay);
}
function completeWorkoutRun(skipBeep){
  const w = S.workout;
  if(!w || w.over) return;
  clearWorkoutTimer();
  w.over = true;
  S.done = true;
  S.token++;
  updateShotClockUi();
  const deferCbRec = (w.kind === 'curveball' && w.cb && w.cb.waitingEval);
  if(w.total > 0 && !deferCbRec && typeof WORKOUT_REC !== 'undefined' && WORKOUT_REC){
    if(w.kind === 'colorprep'){
      if(w.results.length > 0){
        WORKOUT_REC.totalRuns = (WORKOUT_REC.totalRuns || 0) + 1;
        WORKOUT_REC.totalCleared = (WORKOUT_REC.totalCleared || 0) + w.cleared;
        if(typeof localDayKey === 'function') WORKOUT_REC.lastDay = localDayKey();
        if(typeof saveWorkoutRec === 'function') saveWorkoutRec();
      }
    } else if(w.kind === 'curveball' && w.cb){
      commitCurveballRec(w);
    } else {
      let pbNew = false;
      WORKOUT_REC.totalRuns = (WORKOUT_REC.totalRuns || 0) + 1;
      WORKOUT_REC.totalCleared = (WORKOUT_REC.totalCleared || 0) + w.cleared;
      if(typeof localDayKey === 'function') WORKOUT_REC.lastDay = localDayKey();
      if(w.kind === 'pressure'){
        if(w.sub === 'bullet' && w.cleared > (WORKOUT_REC.prBulletBest || 0)){ WORKOUT_REC.prBulletBest = w.cleared; pbNew = true; }
        else if(w.sub === 'blitz' && w.cleared > (WORKOUT_REC.prBlitzBest || 0)){ WORKOUT_REC.prBlitzBest = w.cleared; pbNew = true; }
        else if(w.sub === 'rapid' && w.cleared > (WORKOUT_REC.prRapidBest || 0)){ WORKOUT_REC.prRapidBest = w.cleared; pbNew = true; }
        if(w.bestStreak > (WORKOUT_REC.prStreakBest || 0)){ WORKOUT_REC.prStreakBest = w.bestStreak; pbNew = true; }
        if(w.fastMs > 0 && (!(WORKOUT_REC.prFastMs > 0) || w.fastMs < WORKOUT_REC.prFastMs)){ WORKOUT_REC.prFastMs = w.fastMs; pbNew = true; }
      } else if(w.kind === 'cram'){
        WORKOUT_REC.crRuns = (WORKOUT_REC.crRuns || 0) + 1;
        if(w.cleared > (WORKOUT_REC.crClearedBest || 0)){ WORKOUT_REC.crClearedBest = w.cleared; pbNew = true; }
        const okCnt = w.results.filter(r => r && r.ok).length;
        const pct = w.results.length ? Math.max(0, Math.min(100, Math.round((okCnt * 100) / w.results.length))) : 0;
        if(w.cleared > 0 && w.results.length >= w.total && pct > (WORKOUT_REC.crCleanPctBest || 0)){ WORKOUT_REC.crCleanPctBest = pct; pbNew = true; }
      } else if(w.kind === 'gauntlet'){
        WORKOUT_REC.gaRuns = (WORKOUT_REC.gaRuns || 0) + 1;
        if(w.cleared > (WORKOUT_REC.gaCleanBest || 0)){ WORKOUT_REC.gaCleanBest = w.cleared; pbNew = true; }
        if(w.total >= 2 && w.cleared === w.total) WORKOUT_REC.gaHubsCleared = (WORKOUT_REC.gaHubsCleared || 0) + 1;
      } else if(w.kind === 'transpose'){
        WORKOUT_REC.trRuns = (WORKOUT_REC.trRuns || 0) + 1;
        if(w.bestStreak > (WORKOUT_REC.trStreakBest || 0)){ WORKOUT_REC.trStreakBest = w.bestStreak; pbNew = true; }
        if(w.cfg && w.cfg.cold === true && w.cleared > (WORKOUT_REC.trColdBest || 0)){ WORKOUT_REC.trColdBest = w.cleared; pbNew = true; }
      } else if(w.kind === 'planquiz'){
        WORKOUT_REC.pqRuns = (WORKOUT_REC.pqRuns || 0) + 1;
        const okCnt = w.results.filter(r => r && r.ok).length;
        const pct = w.results.length ? Math.max(0, Math.min(100, Math.round((okCnt * 100) / w.results.length))) : 0;
        if(w.cleared > 0 && w.results.length >= w.total && pct > (WORKOUT_REC.pqPctBest || 0)){ WORKOUT_REC.pqPctBest = pct; pbNew = true; }
        if(w.bestStreak > (WORKOUT_REC.pqStreakBest || 0)){ WORKOUT_REC.pqStreakBest = w.bestStreak; pbNew = true; }
      } else if(w.kind === 'shadow'){
        WORKOUT_REC.shRuns = (WORKOUT_REC.shRuns || 0) + 1;
        if(w.blindPlies === 4){
          if(w.cleared > (WORKOUT_REC.sh4Best || 0)){ WORKOUT_REC.sh4Best = w.cleared; pbNew = true; }
        } else {
          if(w.cleared > (WORKOUT_REC.sh2Best || 0)){ WORKOUT_REC.sh2Best = w.cleared; pbNew = true; }
        }
        if(w.fullBlindRun && w.cleared > (WORKOUT_REC.shBlindBest || 0)){ WORKOUT_REC.shBlindBest = w.cleared; pbNew = true; }
      } else if(w.kind === 'warmup'){
        const nowWu = Date.now();
        const wuPause = (w.wuPausedMs || 0) + (w.wuHiddenAt ? Math.max(0, nowWu - w.wuHiddenAt) : 0);
        const elapsedSec = Math.max(1, Math.round((nowWu - (w.wuStartMs || nowWu) - wuPause) / 1000));
        w.wuElapsedSec = elapsedSec;
        WORKOUT_REC.wuRuns = (WORKOUT_REC.wuRuns || 0) + 1;
        if(w.total > 0 && w.cleared === w.total && (!(WORKOUT_REC.wuBestSec > 0) || elapsedSec < WORKOUT_REC.wuBestSec)){
          WORKOUT_REC.wuBestSec = elapsedSec;
          pbNew = true;
        }
        if(w.cleared > 0){
          const todayDk = typeof localDayKey === 'function' ? localDayKey() : '';
          const prevLast = WORKOUT_REC.wuLastDay || '';
          const yestDk = typeof prevStudyDayKey === 'function' ? prevStudyDayKey(Date.now()) : '';
          if(todayDk){
            if(prevLast === todayDk) WORKOUT_REC.wuStreak = Math.max(1, WORKOUT_REC.wuStreak || 1);
            else if(yestDk && prevLast === yestDk) WORKOUT_REC.wuStreak = (WORKOUT_REC.wuStreak || 0) + 1;
            else WORKOUT_REC.wuStreak = 1;
            WORKOUT_REC.wuLastDay = todayDk;
          }
        }
      }
      w.pbNew = pbNew;
      if(typeof saveWorkoutRec === 'function') saveWorkoutRec();
    }
  }
  if(!skipBeep){
    if(w.kind === 'curveball' && w.cb && !w.cb.waitingEval && !w.cb.held){
      beep('bad'); haptic([30, 25, 30]);
    } else if(w.cleared > 0 && !(w.kind === 'curveball' && w.cb && w.cb.waitingEval)){
      beep('ok'); haptic(20);
    }
  }
  if(w.kind === 'colorprep'){
    setMsg(w.runExpired ? ('🏁 Time! ' + w.cleared + ' cleared (' + w.results.length + ' played).') : ('🏁 Workout complete: ' + w.cleared + '/' + w.total + ' cleared!'), 'ok');
  } else {
    setMsg('🏁 Workout complete: ' + w.cleared + '/' + w.total + ' cleared!', 'ok');
  }
  if(typeof render === 'function') render();
}

// ======================= LOCK-IT-IN REWIND, 5-PIP RESCUE, REVENGE & DUEL RUNNERS =======================
function completeRewindPhase(){
  const clean = !!S.rewindClean;
  const slipPly = S.rewindSlipPly;
  const wasGuided = !!S.rewindGuided;
  const fin = S.rewindSavedFinish;
  const lineId = S.line ? S.line.id : '';
  if(!wasGuided && lineId && typeof logRehearsalRun === 'function'){
    logRehearsalRun(lineId, slipPly, clean);
  }
  clearRewindState();
  S.ungradedReplay = false;
  S.done = true;
  S.graded = true;
  restoreFinishBoardEnd(fin);
  if(fin){
    if(wasGuided){
      fin.walkthroughDone = true;
    } else {
      fin.rewindDone = true;
      fin.rewindClean = clean;
    }
    S.lastFinish = fin;
  }
  beep('ok'); haptic(16);
  setMsg(wasGuided ? '📖 Walkthrough complete - review plan or tap Next.' : (clean ? '🔒 Locked in clean! Review plan or tap Next.' : '🔒 Repair complete - review plan or tap Next.'), 'ok');
  if(typeof render === 'function') render();
}

function getLockInSafeSkipPly(line, playedPrefixes){
  if(!line || !Array.isArray(line.moves) || !Array.isArray(line.keys)) return 0;
  if(!playedPrefixes || typeof playedPrefixes.has !== 'function' || playedPrefixes.size === 0) return 0;
  const want = line.side === 'b' ? 1 : 0;
  let lastUser = line.moves.length - 1;
  if(lastUser % 2 !== want) lastUser--;
  const cap = Math.min(6, lastUser);
  const nowSkip = Date.now();
  let k = want;
  while(k < cap){
    const pfx = line.moves.slice(0, k + 1).map(mv => moveKeyOf(mv)).join(' ');
    const autoOk = (typeof isAutoPos === 'function') && isAutoPos(line.keys[k], nowSkip, line.moves[k]);
    const liveBlk = (typeof isLiveSkipBlocked === 'function') && isLiveSkipBlocked(line.keys[k]);
    if(playedPrefixes.has(pfx) && autoOk && !liveBlk){
      k += 2;
    } else {
      break;
    }
  }
  return k > want ? (k - 1) : 0;
}

function buildFivePipLockInQueue(nowOpt){
  const now = (typeof nowOpt === 'number' && Number.isFinite(nowOpt)) ? nowOpt : Date.now();
  const actLines = ALL.filter(l => isActiveLine(l) && tierOf(l) !== 'off');
  const pool = actLines.length ? actLines : ALL.slice();
  if(!pool.length) return [];
  const lineById = new Map();
  ALL.forEach(l => { if(l && l.id) lineById.set(l.id, l); });
  const queue = [];
  const usedIds = new Set();

  const pushItem = (item) => {
    if(!item || !item.line || !item.line.id || usedIds.has(item.line.id)) return false;
    usedIds.add(item.line.id);
    queue.push(item);
    return true;
  };

  // Pip 1: Top unresolved bounty (GAME_SCAN.bounties -> CC_SYNC.bounties -> GAME_SCAN.lapses)
  let pip1Done = false;
  const bountySources = [];
  if(typeof GAME_SCAN !== 'undefined' && GAME_SCAN && Array.isArray(GAME_SCAN.bounties)){
    bountySources.push(GAME_SCAN.bounties);
  }
  if(typeof CC_SYNC !== 'undefined' && CC_SYNC && Array.isArray(CC_SYNC.bounties)){
    bountySources.push(CC_SYNC.bounties);
  }
  for(let sIdx = 0; sIdx < bountySources.length && !pip1Done; sIdx++){
    const bList = bountySources[sIdx];
    for(let i = 0; i < bList.length; i++){
      const b = bList[i];
      if(!b || (typeof isBountyResolved === 'function' && isBountyResolved(b))) continue;
      const line = lineById.get(b.anchorLineId);
      if(line){
        pip1Done = pushItem({
          type: 'revenge',
          graded: false,
          allowSkip: true,
          lineId: line.id,
          line,
          pk: b.pk || '',
          slipPly: Math.max(0, +b.ply || 0),
          bounty: b,
          label: 'Pip 1/5 · Revenge Spot'
        });
        if(pip1Done) break;
      }
    }
  }
  if(!pip1Done && typeof GAME_SCAN !== 'undefined' && GAME_SCAN && GAME_SCAN.lapses && typeof GAME_SCAN.lapses.values === 'function'){
    const lapses = [...GAME_SCAN.lapses.values()].filter(x => x && !x.resolved && x.line && lineById.has(x.line.id));
    if(lapses.length){
      lapses.sort((a, b) => (b.count - a.count) || ((b.lastTs || 0) - (a.lastTs || 0)));
      const top = lapses[0];
      const line = lineById.get(top.line.id);
      if(line){
        pushItem({
          type: 'revenge',
          graded: false,
          allowSkip: true,
          lineId: line.id,
          line,
          pk: top.pk || '',
          slipPly: Math.max(0, +top.k || 0),
          bounty: null,
          label: 'Pip 1/5 · Live Lapse'
        });
      }
    }
  }

  // Pips 2..4: Shortest due Core FSRS lines (session-verified trunk skip only!)
  const dueCore = ALL
    .filter(l => {
      if(!isQueueLine(l) || isNew(l) || !isDue(l, now) || !Array.isArray(l.moves) || !l.moves.length) return false;
      const rr = recOf(l);
      return !(rr.extFromPly > 0) && !(rr.stageIntroFromPly > 0);
    })
    .sort((a, b) => a.moves.length - b.moves.length);
  for(let i = 0; i < dueCore.length && queue.length < 4; i++){
    const l = dueCore[i];
    pushItem({
      type: 'fsrs_due',
      graded: true,
      allowSkip: false,
      lineId: l.id,
      line: l,
      label: 'Pip ' + (queue.length + 1) + '/5 · Due Lock-In'
    });
  }

  // Fallback Cram Fill (ungraded) if fewer than 4 items
  const coreShortest = ALL.filter(l => isQueueLine(l)).sort((a, b) => a.moves.length - b.moves.length);
  const fillPool = coreShortest.length ? coreShortest : pool.slice().sort((a, b) => a.moves.length - b.moves.length);
  for(let i = 0; i < fillPool.length && queue.length < 4; i++){
    const l = fillPool[i];
    pushItem({
      type: 'cram_fill',
      graded: false,
      allowSkip: true,
      lineId: l.id,
      line: l,
      label: 'Pip ' + (queue.length + 1) + '/5 · Quick Rep'
    });
  }

  // Pip 5: Trap / Punchline closer (deduplicated)
  const trapPool = pool.filter(l => (tierOf(l) === 'trap' || l.k === 'p') && !usedIds.has(l.id));
  const fallbackTrapPool = trapPool.length ? trapPool : ALL.filter(l => (tierOf(l) === 'trap' || l.k === 'p') && !usedIds.has(l.id));
  if(fallbackTrapPool.length){
    const pick = fallbackTrapPool[Math.floor(Math.random() * fallbackTrapPool.length)];
    pushItem({
      type: 'trap_closer',
      graded: false,
      allowSkip: true,
      lineId: pick.id,
      line: pick,
      label: 'Pip 5/5 · Trap Closer'
    });
  } else {
    for(let i = 0; i < fillPool.length; i++){
      if(pushItem({
        type: 'trap_closer',
        graded: false,
        allowSkip: true,
        lineId: fillPool[i].id,
        line: fillPool[i],
        label: 'Pip 5/5 · Closer'
      })) break;
    }
  }

  return queue.slice(0, 5).map((item, idx) => Object.assign({}, item, {
    label: item.label ? item.label.replace(/^Pip \d+\/\d+/, 'Pip ' + (idx + 1) + '/' + Math.min(5, queue.length)) : ('Pip ' + (idx + 1) + '/' + Math.min(5, queue.length))
  }));
}

function exitFivePipLockIn(silent){
  const had = !!S.lockIn;
  if(had && !silent && typeof penalizeIfDirty === 'function') penalizeIfDirty();
  const prevTab = (S.lockIn && typeof S.lockIn.prevTab === 'number') ? S.lockIn.prevTab : null;
  if(S.lockIn && S.lockIn.timerId){
    clearTimeout(S.lockIn.timerId);
    S.lockIn.timerId = 0;
  }
  S.lockIn = null;
  S.lockInEndPly = 0;
  syncSubRunnerState();
  if(had && !silent){
    if(prevTab !== null && typeof TABS !== 'undefined' && Array.isArray(TABS) && TABS.length){
      S.tab = Math.max(0, Math.min(TABS.length - 1, prevTab));
    }
    S.ungradedReplay = false;
    S.comboStreak = 0;
    clearBoardComboFlash();
    clearRewindState();
    setMsg('Exited 5-Pip Lock-In.', '');
    if(typeof buildTabs === 'function') buildTabs();
    if(typeof buildStructSel === 'function') buildStructSel();
    if(typeof buildSel === 'function') buildSel();
    if(typeof renderDailyBar === 'function') renderDailyBar();
    startLine(true);
  }
}

function finishFivePipRun(li){
  const queue = (li && Array.isArray(li.queue)) ? li.queue : [];
  const rawResults = (li && Array.isArray(li.results)) ? li.results : [];
  const reqIdxs = [];
  queue.forEach((it, idx) => { if(it && it.allowSkip === false) reqIdxs.push(idx); });
  const allReqDone = reqIdxs.every(idx => !!rawResults[idx]);
  const results = rawResults.filter(Boolean);
  const canLockStreak = results.length > 0 && allReqDone && (reqIdxs.length > 0 || results.length >= queue.length);
  const cleanCnt = results.filter(r => r.ok).length;
  const total = queue.length || results.length;
  const elapsedSec = Math.max(1, Math.round((Date.now() - ((li && li.startedAtMs) || Date.now())) / 1000));
  const prevTab = (li && typeof li.prevTab === 'number') ? li.prevTab : null;
  const locked = canLockStreak && typeof recordDailyStreakLockIn === 'function'
    ? recordDailyStreakLockIn()
    : { streak: (typeof activeStreak === 'function' ? activeStreak() : 0) };
  const streak = (locked && locked.streak) || (typeof activeStreak === 'function' ? activeStreak() : 0);
  S.lockIn = null;
  S.lockInEndPly = 0;
  S.ungradedReplay = false;
  syncSubRunnerState();
  S.done = true;
  S.graded = true;
  S.planRevealed = true;
  S.lastFinish = {
    mode: 'fivePip',
    line: S.line,
    results,
    streak,
    elapsedSec,
    cleanCnt,
    total,
    prevTab,
    streakLocked: canLockStreak
  };
  beep('ok'); haptic(22);
  if(canLockStreak){
    showToast('🔥 Streak Locked In (' + streak + 'd)!');
    setMsg('🔥 5-Pip Lock-In complete! Streak safe until 4 AM.', 'ok');
  } else {
    setMsg('5-Pip Lock-In ended (' + cleanCnt + '/' + total + ' clean).', 'info');
  }
  if(typeof buildTabs === 'function') buildTabs();
  if(typeof renderDailyBar === 'function') renderDailyBar();
  if(typeof render === 'function') render();
}

function startLockInPip(){
  if(!S.lockIn || !S.lockIn.active) return;
  if(S.lockIn.timerId){ clearTimeout(S.lockIn.timerId); S.lockIn.timerId = 0; }
  const cur = S.lockIn.queue[S.lockIn.idx];
  if(!cur || !cur.line){
    finishFivePipRun(S.lockIn);
    return;
  }
  S.lockIn.pipStartMs = Date.now();
  S.mode = 'drill';
  S.sel = 'random';
  syncSubRunnerState();
  if(typeof document !== 'undefined' && document.querySelectorAll){
    document.querySelectorAll('#modeSeg button').forEach(x=>{
      x.classList.toggle('on', x.dataset.mode === 'drill');
      x.classList.remove('blitz-on');
    });
  }
  if(typeof $ === 'function' && $('blitzHud')) $('blitzHud').style.display = 'none';
  if(typeof renderDailyBar === 'function') renderDailyBar();
  startLine(false);
}

function advanceLockInPip(){
  if(!S.lockIn || !S.lockIn.active) return;
  const li = S.lockIn;
  if(li.timerId){ clearTimeout(li.timerId); li.timerId = 0; }
  li.idx++;
  if(li.idx >= li.queue.length){
    finishFivePipRun(li);
    return;
  }
  startLockInPip();
}

function armLockInAdvanceTimer(){
  if(!S.lockIn || !S.lockIn.active) return false;
  const li = S.lockIn;
  if(li.timerId){ clearTimeout(li.timerId); li.timerId = 0; }
  const tk = S.token;
  li.timerId = setTimeout(()=>{
    if(S.lockIn !== li || tk !== S.token || S.sandbox || S.workout || S.mode !== 'drill' || (S.lastFinish && S.lastFinish.overridden)){
      if(S.lockIn === li) li.timerId = 0;
      syncSubRunnerState();
      return;
    }
    li.timerId = 0;
    const doAdv = () => {
      if(S.lockIn !== li || tk !== S.token || S.sandbox || S.workout || S.mode !== 'drill' || (S.lastFinish && S.lastFinish.overridden)) return;
      advanceLockInPip();
    };
    if((typeof isDrillUiPaused === 'function' && isDrillUiPaused()) || (typeof document !== 'undefined' && document.visibilityState === 'hidden')){
      deferredAdvanceFn = doAdv;
      deferredAdvanceToken = tk;
      return;
    }
    doAdv();
  }, 520);
  syncSubRunnerState();
  return true;
}

function completeCurrentLockInPip(wasClean){
  if(!S.lockIn || !S.lockIn.active) return;
  const li = S.lockIn;
  if(li.timerId){ clearTimeout(li.timerId); li.timerId = 0; }
  const cur = Array.isArray(li.queue) ? li.queue[li.idx] : null;
  const ok = wasClean !== undefined ? !!wasClean : (!S.plyMissed || S.plyMissed.size === 0) && !S.usedHint;
  const sec = Math.max(1, Math.round((Date.now() - (li.pipStartMs || S.lineT0 || Date.now())) / 1000));
  if(!Array.isArray(li.results)) li.results = [];
  if(!li.results[li.idx]){
    li.results[li.idx] = {
      lineId: (cur && cur.lineId) || (S.line && S.line.id) || '',
      name: (cur && cur.line && cur.line.n) || (S.line && S.line.n) || 'Line',
      type: (cur && cur.type) || 'rep',
      ok,
      sec
    };
    if(ok){
      li.completed = Math.min(li.queue.length, (li.completed || 0) + 1);
    }
  }
  if(typeof renderDailyBar === 'function') renderDailyBar();
  armLockInAdvanceTimer();
}

function startFivePipLockIn(){
  const queue = buildFivePipLockInQueue();
  if(!queue.length){
    setMsg('No lines available for 5-Pip Lock-In yet.', 'info');
    if(typeof render === 'function') render();
    return false;
  }
  if(typeof unlockAudioCtx === 'function') unlockAudioCtx();
  penalizeIfDirty();
  if(S.workout) exitWorkout(true);
  if(S.spotDrill) exitSpotDrill();
  cancelBlitzRun();
  exitSandbox(true);
  if(S.ghostDuel) exitGhostDuel(true);
  if(S.revengeBounty) exitRevengeBounty(true);
  clearRewindState();
  S.comboStreak = 0;
  const prevTab = S.tab;
  S.tab = 0;
  const now = Date.now();
  S.lockIn = {
    active: true,
    queue,
    idx: 0,
    completed: 0,
    timerId: 0,
    playedPrefixes: new Set(),
    prevTab,
    startedAtMs: now,
    pipStartMs: now,
    results: []
  };
  syncSubRunnerState();
  startLockInPip();
  return true;
}

function startRevengeBounty(bounty){
  if(!bounty || !bounty.anchorLineId) return false;
  const line = ALL.find(l => l && l.id === bounty.anchorLineId)
    || (typeof getAllCompiledBaseLines === 'function' ? getAllCompiledBaseLines().find(l => l && l.id === bounty.anchorLineId) : null);
  if(!line){
    showToast('Line no longer in repertoire.');
    return false;
  }
  if(typeof unlockAudioCtx === 'function') unlockAudioCtx();
  penalizeIfDirty();
  if(S.workout) exitWorkout(true);
  if(S.spotDrill) exitSpotDrill();
  if(S.lockIn) exitFivePipLockIn(true);
  if(S.ghostDuel) exitGhostDuel(true);
  cancelBlitzRun();
  exitSandbox(true);
  clearRewindState();
  S.mode = 'drill';
  if(typeof document !== 'undefined' && document.querySelectorAll){
    document.querySelectorAll('#modeSeg button').forEach(x=>{
      x.classList.toggle('on', x.dataset.mode === 'drill');
      x.classList.remove('blitz-on');
    });
  }
  if(typeof $ === 'function' && $('blitzHud')) $('blitzHud').style.display = 'none';
  S.revengeBounty = Object.assign({}, bounty, { anchorLine: line });
  syncSubRunnerState();
  startLine(false);
  return true;
}

function exitRevengeBounty(silent){
  const had = !!S.revengeBounty;
  S.revengeBounty = null;
  S.revengeEndPly = 0;
  syncSubRunnerState();
  if(had && !silent){
    S.ungradedReplay = false;
    clearRewindState();
    setMsg('Exited Revenge Bounty.', '');
    startLine(true);
  }
}

function startDailySeedBlitz(challengeObj){
  if(typeof unlockAudioCtx === 'function') unlockAudioCtx();
  penalizeIfDirty();
  if(S.workout) exitWorkout(true);
  if(S.spotDrill) exitSpotDrill();
  if(S.lockIn) exitFivePipLockIn(true);
  if(S.ghostDuel) exitGhostDuel(true);
  if(S.revengeBounty) exitRevengeBounty(true);
  exitSandbox(true);
  S.mode = 'blitz';
  if(typeof document !== 'undefined' && document.querySelectorAll){
    document.querySelectorAll('#modeSeg button').forEach(x=>{
      x.classList.toggle('on', x.dataset.mode === 'blitz');
      x.classList.toggle('blitz-on', x.dataset.mode === 'blitz');
    });
  }
  if(typeof $ === 'function' && $('blitzHud')) $('blitzHud').style.display = 'block';
  startBlitzRun({
    dailySeed: true,
    ymd: (challengeObj && challengeObj.ymd) || localDayKey(),
    broScore: (challengeObj && typeof challengeObj.broScore === 'number') ? challengeObj.broScore : null
  });
  return true;
}

function startGhostDuel(duelObj){
  if(!duelObj || !duelObj.matchedLine){
    showToast('Ghost duel line not found in this repertoire.');
    return false;
  }
  if(typeof unlockAudioCtx === 'function') unlockAudioCtx();
  penalizeIfDirty();
  if(S.workout) exitWorkout(true);
  if(S.spotDrill) exitSpotDrill();
  if(S.lockIn) exitFivePipLockIn(true);
  if(S.revengeBounty) exitRevengeBounty(true);
  cancelBlitzRun();
  exitSandbox(true);
  clearRewindState();
  S.comboStreak = 0;
  S.mode = 'drill';
  if(typeof document !== 'undefined' && document.querySelectorAll){
    document.querySelectorAll('#modeSeg button').forEach(x=>{
      x.classList.toggle('on', x.dataset.mode === 'drill');
      x.classList.remove('blitz-on');
    });
  }
  if(typeof $ === 'function' && $('blitzHud')) $('blitzHud').style.display = 'none';
  S.ghostDuel = Object.assign({}, duelObj, { active: true, done: false, startMs: Date.now() });
  delete S.ghostDuel.clash;
  syncSubRunnerState();
  startLine(false);
  return true;
}

function startHubClash(clashObjOrNull){
  const sharedGids = (typeof SHARED_BRO_GIDS !== 'undefined' && Array.isArray(SHARED_BRO_GIDS)) ? SHARED_BRO_GIDS : ['dr', 'qg', 'si', 'sd', 'fr', 'cw'];
  let lines = [];
  let broItems = [];
  let broTotalMs = 0;
  let broTotalSlips = 0;
  let isFreshCreate = false;

  if(clashObjOrNull && Array.isArray(clashObjOrNull.matchedLines)){
    if(clashObjOrNull.allMatched === false || clashObjOrNull.matchedLines.length !== 3 || clashObjOrNull.matchedLines.some(x => !x)){
      showToast('Hub Clash lines not found in this repertoire.');
      return false;
    }
    lines = clashObjOrNull.matchedLines.slice(0, 3);
    broItems = Array.isArray(clashObjOrNull.items) ? clashObjOrNull.items.slice(0, 3) : [];
    broTotalMs = Number(clashObjOrNull.totalElapsedMs || 0);
    broTotalSlips = Number(clashObjOrNull.totalSlips || 0);
  } else {
    isFreshCreate = true;
    const hubs = (typeof collectGauntletHubs === 'function') ? collectGauntletHubs({ limit: 50 }) : [];
    const sharedHubs = hubs.filter(h => h && Array.isArray(h.replies) && h.replies.length >= 3 && (sharedGids.includes(h.gid) || h.replies.filter(r => r && r.line && sharedGids.includes(r.line.gid)).length >= 3));
    if(sharedHubs.length){
      const pickedHub = sharedHubs[Math.floor(Math.random() * sharedHubs.length)];
      const seen = new Set();
      pickedHub.replies
        .slice()
        .sort((a, b) => (tierOf(a.line) === 'core' ? 0 : 1) - (tierOf(b.line) === 'core' ? 0 : 1))
        .forEach(r => {
          if(lines.length < 3 && r && r.line && sharedGids.includes(r.line.gid) && !seen.has(r.line.id)){
            seen.add(r.line.id);
            lines.push(r.line);
          }
        });
    }
    if(lines.length < 3){
      const pool = ALL.filter(l => l && sharedGids.includes(l.gid) && Array.isArray(l.moves) && l.moves.length >= 4 && tierOf(l) !== 'off');
      const basePool = (typeof getAllCompiledBaseLines === 'function')
        ? getAllCompiledBaseLines().filter(l => l && sharedGids.includes(l.gid) && Array.isArray(l.moves) && l.moves.length >= 4)
        : [];
      const combined = pool.concat(basePool);
      const seen = new Set(lines.map(x => x.id));
      for(let i = 0; i < combined.length && lines.length < 3; i++){
        if(!seen.has(combined[i].id)){
          seen.add(combined[i].id);
          lines.push(combined[i]);
        }
      }
    }
    if(lines.length < 3){
      showToast('Need 3 shared hub lines for Hub Clash.');
      return false;
    }
  }

  if(typeof unlockAudioCtx === 'function') unlockAudioCtx();
  penalizeIfDirty();
  if(S.workout) exitWorkout(true);
  if(S.spotDrill) exitSpotDrill();
  if(S.lockIn) exitFivePipLockIn(true);
  if(S.revengeBounty) exitRevengeBounty(true);
  cancelBlitzRun();
  exitSandbox(true);
  clearRewindState();
  S.comboStreak = 0;
  S.mode = 'drill';
  if(typeof document !== 'undefined' && document.querySelectorAll){
    document.querySelectorAll('#modeSeg button').forEach(x=>{
      x.classList.toggle('on', x.dataset.mode === 'drill');
      x.classList.remove('blitz-on');
    });
  }
  if(typeof $ === 'function' && $('blitzHud')) $('blitzHud').style.display = 'none';
  S.ghostDuel = {
    active: true,
    done: false,
    matchedLine: lines[0],
    elapsedMs: broItems[0] ? (broItems[0].elapsedMs || 0) : 0,
    slips: broItems[0] ? (broItems[0].slips || 0) : 0,
    startMs: Date.now(),
    clash: {
      lines,
      idx: 0,
      results: [],
      broTotalMs,
      broTotalSlips,
      broItems,
      isFreshCreate
    }
  };
  syncSubRunnerState();
  startLine(false);
  return true;
}

function exitGhostDuel(silent){
  const had = !!S.ghostDuel;
  S.ghostDuel = null;
  syncSubRunnerState();
  if(had && !silent){
    S.ungradedReplay = false;
    S.comboStreak = 0;
    clearBoardComboFlash();
    clearRewindState();
    setMsg('Exited Ghost Duel.', '');
    startLine(true);
  }
}

