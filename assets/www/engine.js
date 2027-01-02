// ======================= OPENING REPS v39 — SANDBOX & OFFLINE STOCKFISH =======================
// ======================= SANDBOX HELPERS =======================
function isSparEngineTurn(){
  if(!S.sandbox || !S.sbSpar) return false;
  const u = S.sbSide || (S.line ? S.line.side : 'w');
  return sbCurrentPos().turn !== u;
}

function enterSandbox(sparMode, opts){
  if(!S.line) return; S.altBranch=null;
  if(typeof clearMisclickUndo === 'function') clearMisclickUndo(true);
  if(typeof disarmRestartConfirm === 'function') disarmRestartConfirm(true);
  const hadSubRunner = !!(S.inRewindPhase || S.rewindTimer || S.ghostDuel || S.revengeBounty || S.lockIn);
  if(S.inRewindPhase || S.rewindTimer){
    if(typeof cancelRewindToFinish === 'function') cancelRewindToFinish();
    else if(typeof clearRewindState === 'function') clearRewindState();
  } else if(typeof clearRewindState === 'function'){
    clearRewindState();
  }
  if(typeof clearBoardComboFlash === 'function') clearBoardComboFlash();
  if(S.ghostDuel && typeof exitGhostDuel === 'function') exitGhostDuel(true);
  if(S.revengeBounty && typeof exitRevengeBounty === 'function') exitRevengeBounty(true);
  if(S.lockIn){
    const liPrevTab = (typeof S.lockIn.prevTab === 'number') ? S.lockIn.prevTab : null;
    if(typeof exitFivePipLockIn === 'function') exitFivePipLockIn(true);
    if(liPrevTab !== null && typeof TABS !== 'undefined' && Array.isArray(TABS) && TABS.length){
      S.tab = Math.max(0, Math.min(TABS.length - 1, liPrevTab));
    }
  }
  if(S.mode==='blitz' && (S.blitz.active || S.blitz.over)) cancelBlitzRun();
  if(!hadSubRunner && !S.workout && !S.sandbox && S.mode === 'drill' && S.line && !S.done && !S.graded && !S.intro && !S.extIntro && !S.stageIntro && !S.spotDrill && !S.ungradedReplay){
    const peekPly = (opts && typeof opts.ply === 'number') ? opts.ply : ((typeof userTurn === 'function' && userTurn()) ? S.ply : -1);
    if(peekPly >= 0 && peekPly < S.line.moves.length && ((peekPly % 2 === 0 ? 'w' : 'b') === S.line.side)){
      S.usedHint = true;
      if(S.plyHinted) S.plyHinted.add(peekPly);
      S.plyHintLevel = S.plyHintLevel || {};
      S.plyHintLevel[peekPly] = 2;
    } else {
      S.usedHint = true;
      S.inRunSandboxPeek = true;
      const r = (typeof ST !== 'undefined' && ST && S.line) ? ST[S.line.id] : null;
      if(r){
        const nowSb = Date.now();
        r.learnTs = nowSb;
        if(typeof isLearning === 'function' && isLearning(r)) r.warmupPending = 1;
        if(r.state === 'review') r.peekTs = nowSb;
        if(typeof save === 'function') save();
      }
    }
  }
  if(S.moveT0 && !S.moveHiddenAt) S.moveHiddenAt = Date.now();
  if(S.lineT0 && !S.lineHiddenAt) S.lineHiddenAt = Date.now();
  S.token++;
  S.sandbox=true; S.sbFromExplore=false;
  S.sbPrefix=null; S.sbPrefixMoves=null; S.sbSide=null; S.sbGid=null;
  S.sbSpar=!!sparMode;
  if(opts && opts.engineOn !== undefined) S.sbEngineOn = !!opts.engineOn;
  else if(S.sbSpar || (opts && opts.playMove)) S.sbEngineOn = true;
  const basePos = (opts && opts.pos) ? clonePos(opts.pos) : clonePos(S.pos);
  const basePly = (opts && typeof opts.ply === 'number') ? opts.ply : S.ply;
  S.sbBasePos=basePos;
  S.sbBasePly=basePly;
  S.sbOrigBasePos=clonePos(basePos);
  S.sbOrigBasePly=basePly;
  S.sbHist=[];
  S.sbPly=0;
  S.sbSelSq=-1;
  S.selSq=-1;
  SF_FEN='';
  if(opts && opts.playMove){
    const cur=sbCurrentPos();
    const san=moveToSAN(cur, opts.playMove);
    const posAfter=makeMove(cur, opts.playMove);
    S.sbHist.push({m:opts.playMove, san, posAfter});
    S.sbPly=1;
  }
  setMsg((opts && opts.msg) ? opts.msg : (S.sbSpar ? '⚔️ Spar mode: play against offline Stockfish!' : '🧪 Sandbox active — drag or tap pieces for either side.'),'info');
  render();
}
function exitSandbox(silent){
  const pmEl = (typeof document !== 'undefined' && document.getElementById) ? document.getElementById('promoModal') : null;
  const hadPromo = !!(pmEl && pmEl.style.display !== 'none');
  if(typeof dismissPromoModal === 'function') dismissPromoModal();
  else if(pmEl){ pmEl.style.display = 'none'; pmEl.remove(); }
  if(!S.sandbox){
    if(hadPromo){
      S.token++;
      if(typeof syncDrillPauseState === 'function') syncDrillPauseState();
    }
    return;
  }
  const wasSpar = S.sbSpar;
  stopSandboxEngine();
  S.sandbox=false; S.sbSpar=false; S.sbFromExplore=false;
  S.sbPrefix=null; S.sbPrefixMoves=null; S.sbSide=null; S.sbGid=null;
  S.sbSelSq=-1;
  if(typeof syncDrillPauseState === 'function') syncDrillPauseState();
  else {
    if(S.moveHiddenAt){ S.movePausedMs=(S.movePausedMs||0)+Math.max(0, Date.now()-S.moveHiddenAt); S.moveHiddenAt=0; }
    if(S.lineHiddenAt){ S.linePausedMs=(S.linePausedMs||0)+Math.max(0, Date.now()-S.lineHiddenAt); S.lineHiddenAt=0; }
  }
  if(silent === true) return;
  setMsg(wasSpar ? 'Exited Spar.' : 'Exited Sandbox.','');
  if((S.mode==='drill' || S.mode==='learn') && S.line && !S.done && !S.graded && (!userTurn() || S.ply < S.autoTo)) step();
  else render();
}
function sbCurrentPos(){
  return S.sbPly>0 ? S.sbHist[S.sbPly-1].posAfter : S.sbBasePos;
}
function sbPlayMove(m){
  const cur=sbCurrentPos();
  const san=moveToSAN(cur,m);
  const posAfter=makeMove(cur,m);
  if(S.sbPly < S.sbHist.length) S.sbHist = S.sbHist.slice(0, S.sbPly);
  S.sbHist.push({m, san, posAfter});
  S.sbPly = S.sbHist.length;
  S.sbSelSq=-1;
  beep('move');
  if(S.workout && S.workout.kind === 'curveball' && typeof onCurveballMovePlayed === 'function'){
    onCurveballMovePlayed(cur, m, san, posAfter);
    if(S.workout && S.workout.kind === 'curveball' && S.workout.cb && S.workout.cb.roundDone) return;
  }
  render();
}
function sbJumpTo(targetSbPly, allowCurveball){
  if(!S.sandbox) return;
  if(S.workout && S.workout.kind === 'curveball' && S.workout.cb && !allowCurveball) return;
  S.sbPly = Math.max(0, Math.min(S.sbHist.length, targetSbPly));
  S.sbSelSq = -1;
  render();
}
function sbJumpToBook(targetPly){
  if(!S.sandbox || !S.line) return;
  if(S.workout && S.workout.kind === 'curveball' && S.workout.cb) return;
  const srcMoves = S.sbPrefixMoves || S.line.moves;
  targetPly = Math.max(0, Math.min(srcMoves.length, targetPly));
  let pos = startPos();
  for(let k=0; k<targetPly; k++) pos = makeMove(pos, srcMoves[k]);
  S.sbBasePos = pos;
  S.sbBasePly = targetPly;
  S.sbHist = [];
  S.sbPly = 0;
  S.sbSelSq = -1;
  render();
}
function sbUndo(){
  if(!S.sandbox) return;
  if(S.workout && S.workout.kind === 'curveball' && S.workout.cb){
    const cb = S.workout.cb;
    const floor = cb.baseHistLen || 0;
    if(cb.waitingDeviation || cb.roundDone || S.sbPly <= floor) return;
    const userSide = S.sbSide || (S.line ? S.line.side : 'w');
    if(S.sbSpar && sbCurrentPos().turn === userSide){
      if(S.sbPly >= floor + 2){
        const target = S.sbPly - 2;
        if(typeof clearCurveballTimers === 'function') clearCurveballTimers();
        stopSandboxEngine();
        cb.userMoves = cb.userMoves.slice(0, Math.max(0, cb.userMoves.length - 1));
        S.sbHist = S.sbHist.slice(0, target);
        sbJumpTo(target, true);
      }
      return;
    }
    const target = Math.max(floor, S.sbPly - 1);
    if(typeof clearCurveballTimers === 'function') clearCurveballTimers();
    stopSandboxEngine();
    cb.userMoves = cb.userMoves.slice(0, Math.max(0, cb.userMoves.length - 1));
    S.sbHist = S.sbHist.slice(0, target);
    sbJumpTo(target, true);
    return;
  }
  const userSide = S.sbSide || (S.line ? S.line.side : 'w');
  if(S.sbSpar && sbCurrentPos().turn===userSide){
    if(S.sbPly>=2){ sbJumpTo(S.sbPly-2); return; }
    if(S.sbPly===1){
      if(S.sbBasePly>=1) sbJumpToBook(S.sbBasePly-1);
      else { S.sbSpar=false; sbJumpTo(0); }
      return;
    }
    if(S.sbBasePly>=2){ sbJumpToBook(S.sbBasePly-2); return; }
    if(S.sbBasePly===1){ S.sbSpar=false; sbJumpToBook(0); return; }
    return;
  }
  if(S.sbPly > 0) sbJumpTo(Math.max(0, S.sbPly - 1));
  else if(S.sbBasePly > 0) sbJumpToBook(S.sbBasePly - 1);
}
function sbRedo(){
  if(!S.sandbox) return;
  if(S.workout && S.workout.kind === 'curveball' && S.workout.cb) return;
  if(S.sbPly < S.sbHist.length) sbJumpTo(S.sbPly + 1);
}
function sbReset(){
  if(!S.sandbox) return;
  if(S.workout && S.workout.kind === 'curveball' && S.workout.cb){
    const cb = S.workout.cb;
    if(cb.waitingDeviation || cb.roundDone) return;
    const floor = cb.baseHistLen || 0;
    if(typeof clearCurveballTimers === 'function') clearCurveballTimers();
    stopSandboxEngine(false);
    S.sbHist = S.sbHist.slice(0, floor);
    S.sbPly = S.sbHist.length;
    S.sbSelSq = -1;
    cb.userMoves = [];
    SF_FEN = '';
    setMsg('Reset to deviation ' + (cb.devSan || '') + ' - find your punishment moves.', 'info');
    render();
    return;
  }
  S.sbBasePos = clonePos(S.sbOrigBasePos || S.sbBasePos);
  S.sbBasePly = (S.sbOrigBasePly != null) ? S.sbOrigBasePly : S.sbBasePly;
  S.sbHist = [];
  S.sbPly = 0;
  S.sbSelSq = -1;
  SF_FEN = '';
  render();
}


// ======================= OFFLINE STOCKFISH (SANDBOX) =======================
var SF_WORKER = null, SF_FEN = '', SF_TIMER = null;
var SF_INLINE_LOADING = false, SF_LOAD_FAILED = false, SF_SEARCH_ID = 0, SF_ACTIVE_ID = 0, SF_READY_PENDING = 0, SF_PENDING_GO = null, SF_PLAY_TIMER = null, SF_DEFERRED_SPAR = null;
var SF_CB_JOB = null, SF_CB_TIMER = null;
function clearSfPlayTimer(){
  if(SF_PLAY_TIMER){ clearTimeout(SF_PLAY_TIMER); SF_PLAY_TIMER = null; }
  SF_DEFERRED_SPAR = null;
}
function flushDeferredSparMove(){
  if(!SF_DEFERRED_SPAR) return;
  if(typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
  const d = SF_DEFERRED_SPAR;
  SF_DEFERRED_SPAR = null;
  if(d.expectedId !== SF_SEARCH_ID || !S.sandbox || !S.sbSpar) return;
  const cur = sbCurrentPos();
  if(cur.turn === d.sparSide && toFEN(cur, S.sbBasePly + S.sbPly) === d.expectedFen) sbPlayMove(d.mv);
}
if(typeof document !== 'undefined' && typeof document.addEventListener === 'function'){
  document.addEventListener('visibilitychange', ()=>{
    if(document.visibilityState !== 'hidden') flushDeferredSparMove();
  });
}
function scheduleSfReap(){
  if(SF_REAP_TIMER) clearTimeout(SF_REAP_TIMER);
  SF_REAP_TIMER = setTimeout(()=>{
    SF_REAP_TIMER = null;
    if(!S.sandbox && !SF_CB_JOB && SF_WORKER && !SF_WORKER._inline && typeof SF_WORKER.terminate === 'function'){
      try{ SF_WORKER.terminate(); }catch(e){}
      SF_WORKER = null;
    }
  }, 60000);
}
function finishCurveballSfJob(res, err){
  if(SF_CB_TIMER){ clearTimeout(SF_CB_TIMER); SF_CB_TIMER = null; }
  const job = SF_CB_JOB;
  if(!job) return;
  if(err === 'error' || err === 'unavailable') job.failed = true;
  SF_CB_JOB = null;
  if(err && job.id === SF_SEARCH_ID){
    SF_SEARCH_ID = (SF_SEARCH_ID || 0) + 1;
    SF_ACTIVE_ID = 0;
    SF_PENDING_GO = null;
    if(SF_WORKER){ try{ SF_WORKER.postMessage('stop'); }catch(e){} }
  }
  if(!S.sandbox) scheduleSfReap();
  if(typeof job.onDone === 'function'){
    try{ job.onDone(res, err || ''); }catch(e){ console.warn('curveball sf cb err', e); }
  }
  if(err !== 'superseded' && S.sandbox && isSandboxEngineNeeded() && !SF_CB_JOB && !(S.workout && S.workout.over)){
    runSandboxEngine();
  }
}
function dispatchPendingCurveballSfJob(w){
  if(!SF_CB_JOB || !w) return false;
  const job = SF_CB_JOB;
  if(SF_TIMER){ clearTimeout(SF_TIMER); SF_TIMER = null; }
  clearSfPlayTimer();
  if(SF_REAP_TIMER){ clearTimeout(SF_REAP_TIMER); SF_REAP_TIMER = null; }
  SF_FEN = job.fen;
  resetSfPv();
  SF_EXPECTED_MULTIPV = job.multipv || 1;
  SF_ACTIVE_ID = 0;
  SF_PENDING_GO = null;
  const myId = ++SF_SEARCH_ID;
  job.id = myId;
  try{ w.postMessage('stop'); }catch(e){}
  try{
    w.postMessage('setoption name Skill Level value ' + (typeof job.skill === 'number' ? job.skill : 20));
    w.postMessage('setoption name MultiPV value ' + (job.multipv || 1));
    SF_PENDING_GO = { id: myId, fen: job.fen, goCmd: job.goCmd };
    sendIsReady(w);
  }catch(e){
    finishCurveballSfJob(null, 'error');
    return false;
  }
  return true;
}
function requestCurveballSfJob(spec, onDone){
  const s = spec || {};
  const cb = (typeof onDone === 'function') ? onDone : (() => {});
  if(SF_CB_JOB) finishCurveballSfJob(null, 'superseded');
  if(SF_LOAD_FAILED){ cb(null, 'unavailable'); return false; }
  if(!s.fen || !s.pos){ cb(null, 'invalid'); return false; }
  const depthCap = Math.min(9, Math.max(1, Math.floor(s.depthInline || 8)));
  const isInlineLike = !!(typeof location !== 'undefined' && location.protocol === 'file:');
  const movetime = Math.max(150, Math.min(1200, Math.floor(s.movetime || 420)));
  const timeoutMs = (typeof s.timeoutMs === 'number' && s.timeoutMs >= 0) ? s.timeoutMs : 2800;
  const job = {
    id: 0,
    fen: s.fen,
    pos: clonePos(s.pos),
    multipv: Math.max(1, Math.min(4, Math.floor(s.multipv || 1))),
    skill: (typeof s.skill === 'number') ? s.skill : 20,
    depthInline: depthCap,
    movetime,
    goCmd: isInlineLike ? ('go depth ' + depthCap) : ('go movetime ' + movetime),
    wo: s.wo || null,
    token: s.token,
    onDone: cb
  };
  SF_CB_JOB = job;
  const w = initStockfish();
  if(!w){
    if(!SF_INLINE_LOADING){
      finishCurveballSfJob(null, 'unavailable');
      return false;
    }
  } else if(SF_CB_JOB === job && !job.id){
    if(w._inline) job.goCmd = 'go depth ' + depthCap;
    if(!dispatchPendingCurveballSfJob(w)) return false;
  }
  if(job.failed) return false;
  if(SF_CB_JOB === job){
    SF_CB_TIMER = setTimeout(() => {
      if(SF_CB_JOB === job) finishCurveballSfJob(null, 'timeout');
    }, timeoutMs);
  }
  return true;
}
function pickCurveballMultiPvMove(pos, pvMap){
  if(!pos || !pvMap || typeof pvMap !== 'object') return null;
  const best = pvMap[1] || pvMap['1'];
  if(!best || best.kind !== 'cp' || !Number.isFinite(best.val)) return null;
  const cands = [];
  for(let k = 2; k <= 4; k++){
    const c = pvMap[k] || pvMap[String(k)];
    if(!c || c.kind !== 'cp' || !Number.isFinite(c.val) || !c.uci) continue;
    const dropCp = best.val - c.val;
    if(dropCp < 60 || dropCp > 220) continue;
    const mv = uciToMove(pos, c.uci);
    if(!mv || !hasLegalMove(makeMove(pos, mv))) continue;
    cands.push({ mpv: k, move: mv, uci: c.uci, dropCp, bestCp: best.val, candCp: c.val, bestUci: best.uci || '' });
  }
  if(!cands.length) return null;
  return cands[Math.floor(Math.random() * cands.length)];
}
function curveballScoreToUserCp(pvEntry, sideToMove, userSide){
  if(!pvEntry || !Number.isFinite(pvEntry.val)) return null;
  const raw = pvEntry.kind === 'mate'
    ? (pvEntry.val === 0 ? -9000 : (pvEntry.val > 0 ? 9000 - Math.min(500, pvEntry.val * 10) : -9000 + Math.min(500, Math.abs(pvEntry.val) * 10)))
    : pvEntry.val;
  const cp = (sideToMove === userSide ? raw : -raw) || 0;
  return Math.max(-9999, Math.min(9999, Math.round(cp))) || 0;
}
function sendIsReady(w){
  if(!w || SF_WORKER !== w) return;
  try{ SF_READY_PENDING++; w.postMessage('isready'); }
  catch(e){ if(SF_WORKER === w) SF_READY_PENDING = Math.max(0, SF_READY_PENDING - 1); }
}
function loadStockfishInline(){
  if(SF_WORKER) return SF_WORKER;
  if(SF_LOAD_FAILED){ finishCurveballSfJob(null, 'unavailable'); return null; }
  if(typeof window.STOCKFISH === 'function'){
    try{
      const sf = window.STOCKFISH();
      const w = { postMessage: m => sf.postMessage(m), _inline: true };
      sf.onmessage = line => { if(SF_WORKER !== w) return; try{ onSfLine(String(line || '')); }catch(e){ console.warn('onSfLine err', e); } };
      SF_READY_PENDING = 0; SF_ACTIVE_ID = 0; SF_PENDING_GO = null;
      SF_WORKER = w;
      SF_WORKER.postMessage('uci');
      sendIsReady(SF_WORKER);
      SF_FEN = '';
      if(SF_CB_JOB){
        SF_CB_JOB.goCmd = 'go depth ' + Math.min(9, SF_CB_JOB.depthInline || 8);
        dispatchPendingCurveballSfJob(SF_WORKER);
      } else if(S.sandbox && isSandboxEngineNeeded()){
        setTimeout(runSandboxEngine, 60);
      }
      return SF_WORKER;
    }catch(e){
      SF_WORKER = null;
      SF_LOAD_FAILED = true;
      if($('engDepth')) $('engDepth').textContent = 'd0';
      if($('engPv')) $('engPv').textContent = 'Engine unavailable: ' + e.message;
      finishCurveballSfJob(null, 'unavailable');
      return null;
    }
  }
  if(SF_INLINE_LOADING) return null;
  SF_INLINE_LOADING = true;
  if($('engPv')) $('engPv').textContent = 'Loading offline engine...';
  const sc = document.createElement('script');
  sc.src = 'stockfish.asm.js';
  sc.onload = () => {
    SF_INLINE_LOADING = false;
    if(typeof window.STOCKFISH !== 'function'){
      SF_LOAD_FAILED = true;
      if($('engDepth')) $('engDepth').textContent = 'd0';
      if($('engPv')) $('engPv').textContent = 'Engine unavailable on this device';
      finishCurveballSfJob(null, 'unavailable');
      return;
    }
    loadStockfishInline();
  };
  sc.onerror = () => {
    SF_INLINE_LOADING = false;
    SF_LOAD_FAILED = true;
    if($('engDepth')) $('engDepth').textContent = 'd0';
    if($('engPv')) $('engPv').textContent = 'Engine unavailable on this device';
    finishCurveballSfJob(null, 'unavailable');
  };
  try{
    document.head.appendChild(sc);
  }catch(e){
    SF_INLINE_LOADING = false;
    SF_LOAD_FAILED = true;
    if($('engDepth')) $('engDepth').textContent = 'd0';
    if($('engPv')) $('engPv').textContent = 'Engine unavailable on this device';
    finishCurveballSfJob(null, 'unavailable');
  }
  return null;
}
function initStockfish(){
  if(SF_WORKER) return SF_WORKER;
  if(SF_LOAD_FAILED || SF_INLINE_LOADING) return null;
  if(typeof location !== 'undefined' && location.protocol === 'file:') return loadStockfishInline();
  let w = null;
  try{
    w = new Worker('stockfish.asm.js');
    w.onmessage = e => { if(SF_WORKER !== w) return; try{ onSfLine(String(e.data || '')); }catch(e){ console.warn('onSfLine err', e); } };
    w.onerror = () => {
      if(SF_WORKER !== w) return;
      try{ w.terminate(); }catch(e){}
      if(SF_TIMER){ clearTimeout(SF_TIMER); SF_TIMER = null; }
      clearSfPlayTimer();
      if(SF_REAP_TIMER){ clearTimeout(SF_REAP_TIMER); SF_REAP_TIMER = null; }
      SF_READY_PENDING = 0; SF_ACTIVE_ID = 0; SF_PENDING_GO = null;
      SF_FEN = ''; resetSfPv(); SF_EXPECTED_MULTIPV = 1;
      SF_SEARCH_ID = (SF_SEARCH_ID || 0) + 1;
      SF_WORKER = null;
      loadStockfishInline();
    };
    SF_READY_PENDING = 0; SF_ACTIVE_ID = 0; SF_PENDING_GO = null;
    SF_WORKER = w;
    w.postMessage('uci');
    if (SF_WORKER !== w) return SF_WORKER;
    sendIsReady(w);
    return SF_WORKER;
  }catch(err){
    if(w && SF_WORKER !== w) return SF_WORKER;
    if(w){ try{ w.terminate(); }catch(e){} }
    if(SF_TIMER){ clearTimeout(SF_TIMER); SF_TIMER = null; }
    clearSfPlayTimer();
    if(SF_REAP_TIMER){ clearTimeout(SF_REAP_TIMER); SF_REAP_TIMER = null; }
    SF_READY_PENDING = 0; SF_ACTIVE_ID = 0; SF_PENDING_GO = null;
    SF_FEN = ''; resetSfPv(); SF_EXPECTED_MULTIPV = 1;
    SF_SEARCH_ID = (SF_SEARCH_ID || 0) + 1;
    SF_WORKER = null;
    return loadStockfishInline();
  }
}
var SF_REAP_TIMER = null;
function stopSandboxEngine(force){
  if(SF_TIMER){ clearTimeout(SF_TIMER); SF_TIMER = null; }
  clearSfPlayTimer();
  const keepCb = !force && SF_CB_JOB && S.workout && S.workout.kind === 'curveball' && S.workout.cb && (S.workout.cb.waitingDeviation || S.workout.cb.waitingEval || S.workout.cb.waitingEvalBefore || (!S.workout.over && S.workout.cb.roundDone === false));
  if(keepCb) return;
  if(SF_CB_TIMER){ clearTimeout(SF_CB_TIMER); SF_CB_TIMER = null; }
  SF_CB_JOB = null;
  SF_SEARCH_ID = (SF_SEARCH_ID || 0) + 1; SF_ACTIVE_ID = 0; SF_PENDING_GO = null; SF_FEN = ''; resetSfPv(); SF_EXPECTED_MULTIPV = 1;
  if(SF_WORKER) try{ SF_WORKER.postMessage('stop'); }catch(e){}
  scheduleSfReap();
}
const SPAR_LEVELS = {
  beginner: { label:'Beginner (~800)', skill:1,  depth:5,  movetime:250, multipv:4 },
  casual:   { label:'Casual (~1100)',  skill:5,  depth:7,  movetime:320, multipv:3 },
  club:     { label:'Club (~1400)',    skill:10, depth:9,  movetime:420, multipv:1 },
  strong:   { label:'Strong (~1700)',  skill:15, depth:11, movetime:550, multipv:1 },
  master:   { label:'Master (Full)',   skill:20, depth:12, movetime:750, multipv:1 }
};
var SF_PV_MAP = {}, SF_PV_DEPTH = 0, SF_PV_COMPLETE_MAP = {}, SF_PV_COMPLETE_DEPTH = 0, SF_EXPECTED_MULTIPV = 1;
function resetSfPv(){
  SF_PV_MAP = {};
  SF_PV_DEPTH = 0;
  SF_PV_COMPLETE_MAP = {};
  SF_PV_COMPLETE_DEPTH = 0;
}
function getBestPvSnapshot(expectedMpv){
  const curKeys = Object.keys(SF_PV_MAP);
  const compKeys = Object.keys(SF_PV_COMPLETE_MAP);
  if(expectedMpv > 1 && curKeys.length < expectedMpv && compKeys.length > curKeys.length){
    return { map: SF_PV_COMPLETE_MAP, depth: SF_PV_COMPLETE_DEPTH };
  }
  return { map: SF_PV_MAP, depth: SF_PV_DEPTH };
}
function isSandboxEngineNeeded(){
  return !!((S.sandbox && (S.sbEngineOn || isSparEngineTurn())) || SF_CB_JOB);
}
function runSandboxEngine(){
  if(SF_REAP_TIMER){ clearTimeout(SF_REAP_TIMER); SF_REAP_TIMER = null; }
  if(!isSandboxEngineNeeded()) return;
  if(SF_CB_JOB) return;
  const pos = sbCurrentPos();
  if(!hasLegalMove(pos)) return;
  const w = initStockfish();
  if(!w) return;
  const fen = toFEN(pos, S.sbBasePly + S.sbPly);
  if(fen === SF_FEN) return;
  if(SF_TIMER){ clearTimeout(SF_TIMER); SF_TIMER = null; }
  clearSfPlayTimer();
  SF_FEN = fen; resetSfPv(); SF_EXPECTED_MULTIPV = 1; SF_ACTIVE_ID = 0; SF_PENDING_GO = null;
  const myId = ++SF_SEARCH_ID;
  try{ w.postMessage('stop'); }catch(e){}
  if(S.sbEngineOn){
    if($('engDepth')) $('engDepth').textContent = 'thinking...';
    if($('engPv')) $('engPv').textContent = 'Calculating...';
  }
  SF_TIMER = setTimeout(()=>{
    SF_TIMER = null;
    if(!isSandboxEngineNeeded() || SF_CB_JOB || myId !== SF_SEARCH_ID) return;
    try{
      const uSide = S.sbSide || (S.line ? S.line.side : 'w');
      const sparSide = uSide==='w'?'b':'w';
      const isSparTurn = S.sbSpar && pos.turn===sparSide;
      const lvl = SPAR_LEVELS[S.sparDiff] || SPAR_LEVELS.club;
      if(isSparTurn){
        SF_EXPECTED_MULTIPV = lvl.multipv || 1;
        w.postMessage('setoption name Skill Level value ' + lvl.skill);
        w.postMessage('setoption name MultiPV value ' + lvl.multipv);
      } else {
        SF_EXPECTED_MULTIPV = 1;
        w.postMessage('setoption name Skill Level value 20');
        w.postMessage('setoption name MultiPV value 1');
      }
      const isCb = !!(S.workout && S.workout.kind === 'curveball');
      const goCmd = isSparTurn
        ? (w._inline ? ('go depth ' + Math.min(lvl.depth, 9)) : ('go movetime ' + lvl.movetime))
        : (w._inline ? (isCb ? 'go depth 8' : 'go depth 9') : 'go depth 12');
      SF_PENDING_GO = { id: myId, fen, goCmd };
      sendIsReady(w);
    }catch(e){
      if(S.sbEngineOn){
        if($('engDepth')) $('engDepth').textContent = 'd0';
        if($('engPv')) $('engPv').textContent = 'Engine unavailable';
      }
    }
  }, 120);
}
function uciToMove(pos, uci){
  if(!uci || uci.length < 4) return null;
  const f = sqi(uci.slice(0,2)), t = sqi(uci.slice(2,4)), pr = uci[4] || '';
  const m = userMove(pos, f, t);
  if(!m) return null;
  if(pr){
    const pu = pr.toUpperCase();
    if(!m.promo || !['Q','N','R','B'].includes(pu)) return null;
    m.promo = pu;
  }
  return m;
}
function pickSparMove(bestUci){
  const lvl = SPAR_LEVELS[S.sparDiff] || SPAR_LEVELS.club;
  if(lvl.multipv <= 1) return bestUci;
  const cands = Object.values(getBestPvSnapshot(lvl.multipv).map).filter(x => x && x.uci);
  if(cands.length <= 1) return bestUci;
  // Filter out mate-against if a non-mate move exists
  const safe = cands.filter(c => !(c.kind === 'mate' && c.val < 0));
  const pool = safe.length ? safe : cands;
  pool.sort((a,b) => a.mpv - b.mpv);
  // Weighted random pick favoring softer moves slightly on Beginner/Casual
  const r = Math.random();
  if(S.sparDiff === 'beginner'){
    return pool[Math.min(pool.length - 1, Math.floor(r * pool.length))].uci;
  }
  if(r < 0.45) return pool[0].uci;
  if(r < 0.80 && pool[1]) return pool[1].uci;
  return (pool[2] || pool[pool.length - 1]).uci;
}
function onSfLine(line){
  if(line.trim() === 'readyok'){
    SF_READY_PENDING = Math.max(0, SF_READY_PENDING - 1);
    if(SF_READY_PENDING === 0 && SF_PENDING_GO && SF_PENDING_GO.id === SF_SEARCH_ID && isSandboxEngineNeeded() && SF_WORKER){
      const job = SF_PENDING_GO; SF_PENDING_GO = null;
      SF_ACTIVE_ID = job.id;
      try{
        SF_WORKER.postMessage('position fen ' + job.fen);
        SF_WORKER.postMessage(job.goCmd);
      }catch(e){
        if(S.sbEngineOn){
          if($('engDepth')) $('engDepth').textContent = 'd0';
          if($('engPv')) $('engPv').textContent = 'Engine unavailable';
        }
        if(SF_CB_JOB && SF_CB_JOB.id === job.id) finishCurveballSfJob(null, 'error');
      }
    }
    return;
  }
  if(!isSandboxEngineNeeded() || SF_ACTIVE_ID !== SF_SEARCH_ID) return;
  const uSide = S.sbSide || (S.line ? S.line.side : 'w');
  const sparSide = uSide==='w'?'b':'w';
  if(line.startsWith('bestmove ')){
    if(SF_CB_JOB && SF_CB_JOB.id === SF_ACTIVE_ID && SF_ACTIVE_ID === SF_SEARCH_ID){
      const bmRaw = line.split(/\s+/)[1] || '';
      const compLen = Object.keys(SF_PV_COMPLETE_MAP).length;
      const cbExpMpv = SF_CB_JOB.multipv || Math.max(SF_EXPECTED_MULTIPV || 1, compLen > 1 ? compLen : 1);
      const snap = getBestPvSnapshot(cbExpMpv);
      const pvSnap = {};
      Object.keys(snap.map).forEach(k => { pvSnap[k] = Object.assign({}, snap.map[k]); });
      finishCurveballSfJob({ bestUci: bmRaw === '(none)' ? '' : bmRaw, pvMap: pvSnap, depth: snap.depth, fen: SF_CB_JOB.fen }, '');
      return;
    }
    const bm = line.split(/\s+/)[1];
    const pos = sbCurrentPos();
    const expectedFen = SF_FEN, expectedId = SF_SEARCH_ID;
    if(S.sbSpar && bm && bm !== '(none)' && pos.turn === sparSide && toFEN(pos, S.sbBasePly + S.sbPly) === expectedFen){
      const chosen = pickSparMove(bm);
      const mv = uciToMove(pos, chosen);
      if(mv){
        clearSfPlayTimer();
        SF_PLAY_TIMER = setTimeout(()=>{
          SF_PLAY_TIMER = null;
          if(expectedId !== SF_SEARCH_ID || !S.sandbox || !S.sbSpar) return;
          if(typeof document !== 'undefined' && document.visibilityState === 'hidden'){
            SF_DEFERRED_SPAR = { expectedId, sparSide, expectedFen, mv };
            return;
          }
          const cur = sbCurrentPos();
          if(cur.turn === sparSide && toFEN(cur, S.sbBasePly + S.sbPly) === expectedFen) sbPlayMove(mv);
        }, 180);
      }
    }
    return;
  }
  if(!line.startsWith('info ') || line.indexOf(' pv ') === -1) return;
  if(/\b(lowerbound|upperbound)\b/.test(line)) return;
  const dm = line.match(/\bdepth (\d+)/);
  const cm = line.match(/\bscore (cp|mate) (-?\d+)/);
  const pm = line.match(/\bpv (.+)$/);
  const mm = line.match(/\bmultipv (\d+)/);
  if(!cm || !pm) return;
  const depth = dm ? +dm[1] : 0;
  const mpv = mm ? +mm[1] : 1;
  const ucis = pm[1].trim().split(/\s+/).slice(0, 6);
  const isCbJob = !!(SF_CB_JOB && SF_CB_JOB.id === SF_ACTIVE_ID && SF_ACTIVE_ID === SF_SEARCH_ID);
  const pos = isCbJob ? SF_CB_JOB.pos : sbCurrentPos();
  if(!isCbJob && toFEN(pos, S.sbBasePly + S.sbPly) !== SF_FEN) return;
  if(isCbJob && SF_CB_JOB.fen !== SF_FEN) return;
  if(!uciToMove(pos, ucis[0])) return;
  const expMpv = isCbJob ? (SF_CB_JOB.multipv || SF_EXPECTED_MULTIPV || 1) : (SF_EXPECTED_MULTIPV || 1);
  if(depth >= SF_PV_DEPTH){
    if(depth > SF_PV_DEPTH){
      if(SF_PV_DEPTH === 0){
        SF_PV_COMPLETE_MAP = {};
        SF_PV_COMPLETE_DEPTH = 0;
      } else {
        const prevKeys = Object.keys(SF_PV_MAP);
        const compKeys = Object.keys(SF_PV_COMPLETE_MAP);
        if(prevKeys.length >= 2 && (prevKeys.length >= expMpv || prevKeys.length >= compKeys.length)){
          SF_PV_COMPLETE_MAP = {};
          prevKeys.forEach(k => { SF_PV_COMPLETE_MAP[k] = Object.assign({}, SF_PV_MAP[k]); });
          SF_PV_COMPLETE_DEPTH = SF_PV_DEPTH;
        }
      }
      SF_PV_MAP = {};
      SF_PV_DEPTH = depth;
    }
    SF_PV_MAP[mpv] = { mpv, uci: ucis[0], kind: cm[1], val: +cm[2] };
    if(expMpv > 1 && Object.keys(SF_PV_MAP).length >= expMpv){
      SF_PV_COMPLETE_MAP = {};
      Object.keys(SF_PV_MAP).forEach(k => { SF_PV_COMPLETE_MAP[k] = Object.assign({}, SF_PV_MAP[k]); });
      SF_PV_COMPLETE_DEPTH = SF_PV_DEPTH;
    }
  }
  if(isCbJob || mpv > 1 || !S.sbEngineOn || (S.workout && S.workout.kind === 'curveball' && !S.workout.over)) return;
  const sign = pos.turn === 'w' ? 1 : -1;
  let scoreText = '0.0', pct = 50;
  if(cm[1] === 'mate'){
    const m = ((+cm[2]) * sign) || 0;
    if(m === 0){
      scoreText = sign > 0 ? '-M0' : '+M0';
      pct = sign > 0 ? 4 : 96;
    } else {
      scoreText = (m > 0 ? '+M' : '-M') + Math.abs(m);
      pct = m > 0 ? 96 : 4;
    }
  } else {
    const cp = ((+cm[2]) * sign) || 0;
    scoreText = (cp >= 0 ? '+' : '') + (cp / 100).toFixed(2);
    pct = Math.max(5, Math.min(95, 50 + (cp / 12)));
  }
  if($('engScore')) $('engScore').textContent = scoreText;
  if($('engFill')) $('engFill').style.width = pct + '%';
  if($('engDepth')) $('engDepth').textContent = 'd' + depth;
  let cur = pos, sans = [], firstMove = null;
  for(let idx = 0; idx < ucis.length; idx++){
    const mv = uciToMove(cur, ucis[idx]);
    if(!mv) break;
    if(idx === 0) firstMove = mv;
    sans.push(moveToSAN(cur, mv));
    cur = makeMove(cur, mv);
  }
  const pvBox = $('engPv');
  if(pvBox){
    if(firstMove && sans.length){
      const pvFen = SF_FEN;
      pvBox.innerHTML = `<button class="eng-best" id="engBestBtn">▶ ${escHtml(sans[0])}</button><span>${escHtml(sans.slice(1).join(' '))}</span>`;
      $('engBestBtn').onclick = () => {
        if(!S.sandbox || isSparEngineTurn()) return;
        if(toFEN(sbCurrentPos(), S.sbBasePly + S.sbPly) !== pvFen) return;
        sbPlayMove(firstMove);
      };
    } else {
      pvBox.textContent = ucis.join(' ');
    }
  }
}


function exploreGap(prefix, side, gid){
  const anchor=ALL.find(l=>l.gid===gid && tierOf(l)==='core') || ALL.find(l=>l.side===side);
  if(!anchor) return;
  if(typeof cancelAutoNext === 'function') cancelAutoNext();
  if(typeof penalizeIfDirty === 'function') penalizeIfDirty();
  if(typeof exitWorkout === 'function') exitWorkout(true);
  if(typeof clearCurveballTimers === 'function') clearCurveballTimers();
  if(typeof exitSpotDrill === 'function') exitSpotDrill();
  if(typeof exitActiveSubRunner === 'function') exitActiveSubRunner(true);
  else if(typeof exitRivalryAndLockInModes === 'function') exitRivalryAndLockInModes();
  if(typeof clearMisclickUndo === 'function') clearMisclickUndo(true);
  if(typeof disarmRestartConfirm === 'function') disarmRestartConfirm(true);
  cancelBlitzRun();
  if(typeof stopSandboxEngine === 'function') stopSandboxEngine(true);
  if(S.mode==='blitz'){ S.mode='drill'; document.querySelectorAll('#modeSeg button').forEach(x=>{ x.classList.toggle('on', x.dataset.mode==='drill'); x.classList.remove('blitz-on'); }); }
  S.token++; S.lastFinish=null; S.altBranch=null; S.lastWrong=null; S.firstWrong=null; S.line=anchor; S.done=true; S.graded=true;
  let aPos=startPos(), aLast=null;
  for(const mv of anchor.moves){ aPos=makeMove(aPos,mv); aLast=mv; }
  S.pos=aPos; S.ply=anchor.moves.length; S.last=aLast;
  let pos=startPos(); const mvs=[];
  for(const s of prefix){ const m=parseSAN(pos,s); if(!m) break; mvs.push(m); pos=makeMove(pos,m); }
  Object.assign(S, {sandbox:true, sbSpar:false, sbFromExplore:true, sbEngineOn:true, sbBasePos:pos, sbBasePly:mvs.length, sbOrigBasePos:clonePos(pos), sbOrigBasePly:mvs.length, sbHist:[], sbPly:0, sbSelSq:-1, selSq:-1,
    sbPrefix:prefix.slice(0,mvs.length), sbPrefixMoves:mvs, sbSide:side, sbGid:gid});
  setMsg('\ud83e\uddea Find your answer: play it on the board (engine is on), then tap \u2795 Save line.','info');
  render();
  try{ window.scrollTo({top:0, behavior:'smooth'}); }catch(e){}
}

function sbSaveLine(){
  if(!S.sandbox || !S.line) return;
  if(S.workout){ setMsg('Exit workout before saving lines to repertoire.', 'info'); render(); return; }
  const side=S.sbSide || S.line.side, gid=S.sbGid || S.line.gid;
  const base=(S.sbPrefix || S.line.sans).slice(0, S.sbBasePly);
  let sans=base.concat(S.sbHist.slice(0, S.sbPly).map(h=>h.san));
  while(sans.length && ((sans.length%2===1)?'w':'b')!==side) sans.pop();
  if(sans.length<=base.length){ setMsg('Play your move on the board first, then tap ➕ Save line.','bad'); render(); return; }
  const clean=s=>s.replace(/[+#!?]/g,'');
  const origSans=S.line.sans||[];
  const extendsOrig = !S.sbPrefix && sans.length > origSans.length && origSans.every((s,i)=>clean(s)===clean(sans[i]));
  if(extendsOrig && confirm('Extend existing line "'+S.line.n+'" in place (mini-intro new moves, keeps FSRS)?\n\nOK = Extend existing line\nCancel = Save as a new line')){
    const newM = formatMovesStr(sans);
    const id = S.line.id;
    const oldM = S.line.m;
    const inAdd = (PATCHES.added||[]).find(a=>a.id===id);
    if(inAdd) inAdd.m = newM;
    else PATCHES.updated[id] = Object.assign({}, PATCHES.updated[id]||{}, {m:newM});
    const syncRes = syncSrsOnLineMoveChange(id, oldM, newM, false);
    reconcilePatchesAgainstData(); savePatches(); rebuildRepertoire();
    if(typeof refreshDailySnap === 'function') refreshDailySnap();
    if(typeof buildStructSel === 'function') buildStructSel();
    persistRepertoireToDisk();
    const fresh = ALL.find(x=>x.id===id);
    if(fresh){
      S.line = fresh;
      SF_FEN = '';
      if(S.done){
        let fPos=startPos(), fLast=null;
        for(const mv of fresh.moves){ fPos=makeMove(fPos,mv); fLast=mv; }
        S.pos=fPos; S.ply=fresh.moves.length; S.last=fLast;
        S.sbBasePos=clonePos(fPos); S.sbBasePly=fresh.moves.length;
        S.sbOrigBasePos=clonePos(fPos); S.sbOrigBasePly=fresh.moves.length;
        S.sbHist=[]; S.sbPly=0;
      }
    }
    const extMsg = '✅ Extended "'+S.line.n+'" to '+sans.length+' plies'+(syncRes==='extended'?' — new moves queued for mini-intro!':'!');
    if(!S.done){
      S.token++;
      delete S.retryPly[id]; delete S.retryLeft[id]; S.spotOnly.delete(id);
      SF_FEN = '';
      if(fresh){
        if(S.spotCur && S.spotCur.line && S.spotCur.line.id === id) S.spotCur.line = fresh;
        if(Array.isArray(S.spotQueue)) S.spotQueue.forEach(it => { if(it && it.line && it.line.id === id) it.line = fresh; });
      }
      buildTabs(); buildSel();
      startLine(false);
      setMsg(extMsg,'ok'); render(); return;
    }
    buildTabs(); buildSel();
    setMsg(extMsg,'ok'); render(); return;
  }
  const from=base.length;
  const name='From games: '+plyLabel(from, sans[from])+(sans.length>from+1?' …':'');
  saveNewLine(gid, sans, name, 'Added from my games / sandbox.');
}


