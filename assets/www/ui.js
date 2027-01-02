// ======================= OPENING REPS v39 — RENDERING, PANELS, EVENTS & BOOT =======================
// ======================= SVG PLAN ARROWS =======================
function sqCenter(sqName, flip){
  const i=sqi(sqName), r=i>>3, f=i&7;
  const col = flip ? 7-f : f;
  const row = flip ? r : 7-r;
  return {x: col*100 + 50, y: row*100 + 50};
}
let GM_FETCH_ID = 0, GM_FETCH_AC = null;
function abortGameFetch(){
  GM_FETCH_ID++;
  if(GM_FETCH_AC){ try{ GM_FETCH_AC.abort(); }catch(e){} GM_FETCH_AC = null; }
  if(typeof $ === 'function'){
    const fb = $('gmFetchBtn');
    if(fb){
      fb.disabled = false;
      if(typeof syncGamesDrawerUI !== 'function') fb.textContent = '🌐 Fetch Lichess';
    }
    const cb = $('gmChessComBtn');
    if(cb){
      cb.disabled = false;
      cb.textContent = '♟️ Sync Chess.com (Revenge & Book Kills)';
    }
    if(fb && typeof syncGamesDrawerUI === 'function') syncGamesDrawerUI();
  }
}
function prefersReducedMotion(){
  try{
    return !!(typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }catch(e){ return false; }
}
const DIALOG_IDS = ['promoModal', 'workoutSheet', 'repModal', 'profileModal', 'helpModal'];
const DIALOG_TRIGGERS = {};
function isDialogVisible(el){
  return !!(el && el.style && el.style.display !== 'none');
}
function topVisibleDialog(){
  if(typeof $ !== 'function') return null;
  for(let i = 0; i < DIALOG_IDS.length; i++){
    const el = $(DIALOG_IDS[i]);
    if(isDialogVisible(el)) return el;
  }
  return null;
}
function getDialogFocusables(el){
  if(!el || typeof el.querySelectorAll !== 'function') return [];
  const sel = 'button:not([disabled]), [href], input:not([type="hidden"]):not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
  const nodes = Array.from(el.querySelectorAll(sel));
  return nodes.filter(n => {
    if(!n || n.disabled) return false;
    if(typeof getComputedStyle === 'function'){
      try{
        const cs = getComputedStyle(n);
        if(cs && (cs.display === 'none' || cs.visibility === 'hidden')) return false;
      }catch(e){}
    } else if(n.style && n.style.display === 'none'){
      return false;
    }
    return true;
  });
}
function openDialogFocus(el){
  if(!el || typeof document === 'undefined') return;
  const key = el.id || '_';
  const act = document.activeElement;
  if(act && act !== document.body && !(typeof el.contains === 'function' && el.contains(act))){
    DIALOG_TRIGGERS[key] = act;
  }
  const fList = getDialogFocusables(el);
  const closeBtn = (typeof el.querySelector === 'function') ? el.querySelector('.modal-hd .iconBtn') : null;
  const target = (closeBtn && fList.includes(closeBtn)) ? closeBtn : fList[0];
  if(target && typeof target.focus === 'function'){
    try{ target.focus({ preventScroll: true }); }catch(e){ try{ target.focus(); }catch(e2){} }
  }
}
function closeDialogFocus(el, skipRestore){
  if(!el) return;
  const key = el.id || '_';
  const trig = DIALOG_TRIGGERS[key];
  delete DIALOG_TRIGGERS[key];
  if(skipRestore || !trig || typeof trig.focus !== 'function') return;
  if(typeof document !== 'undefined' && document.body && typeof document.body.contains === 'function' && !document.body.contains(trig)) return;
  try{ trig.focus({ preventScroll: true }); }catch(e){ try{ trig.focus(); }catch(e2){} }
}
function trapDialogTab(e, dialogEl){
  const fList = getDialogFocusables(dialogEl);
  if(!fList.length){ e.preventDefault(); return; }
  const first = fList[0], last = fList[fList.length - 1];
  const act = (typeof document !== 'undefined') ? document.activeElement : null;
  const inside = !!(act && typeof dialogEl.contains === 'function' && dialogEl.contains(act));
  if(e.shiftKey){
    if(!inside || act === first){ e.preventDefault(); try{ last.focus(); }catch(err){} }
  } else {
    if(!inside || act === last){ e.preventDefault(); try{ first.focus(); }catch(err){} }
  }
}
function clearTreePreviewState(){
  S.treePreviewPos = null;
  S.treePreviewLast = null;
  S.treePreviewSide = null;
  S.treePreviewArrows = null;
}
function closeOverlayPanelsForPlay(opts){
  const skipRender = !!(opts && opts.skipRender);
  const skipResume = !!(opts && opts.skipResume);
  const tp = (typeof $ === 'function') ? $('treePanel') : null;
  if(tp && tp.style && tp.style.display !== 'none'){
    if(!skipRender && typeof window !== 'undefined' && typeof window.__closeTree === 'function'){
      window.__closeTree();
    } else {
      tp.style.display = 'none';
      if(typeof S !== 'undefined' && S){ S.treeView = 'tree'; S.treeContrast = null; }
      clearTreePreviewState();
      const tb = $('treeTogBtn');
      if(tb) tb.classList.remove('on');
    }
  }
  if(typeof $ === 'function' && $('statsPanel') && $('statsPanel').style.display !== 'none'){
    $('statsPanel').style.display = 'none';
    if($('statsTogBtn')) $('statsTogBtn').classList.remove('on');
  }
  if(typeof $ === 'function' && $('filterPanel') && $('filterPanel').style.display !== 'none'){
    $('filterPanel').style.display = 'none';
    if(typeof window !== 'undefined' && typeof window.__syncFilterBtn === 'function') window.__syncFilterBtn();
  }
  if(!(opts && opts.keepDrawers) && typeof document !== 'undefined' && document.querySelectorAll){
    document.querySelectorAll('.drawer.open').forEach(d => d.classList.remove('open'));
    document.querySelectorAll('.tb-tabs button[data-dr].on').forEach(tb => tb.classList.remove('on'));
  }
  if(!skipRender && !skipResume && typeof syncDrillPauseState === 'function') syncDrillPauseState();
}
function renderPlanArrows(flip, overrideArrows){
  const svg=$('planSvg');
  if(!svg) return;
  const re = (typeof OVERLAY_RE !== 'undefined') ? OVERLAY_RE : /^([gbr]:(?!([a-h][1-8])-\2$)[a-h][1-8]-[a-h][1-8]|r:[a-h][1-8])$/;
  let tokens;
  let isDragPreview = false;
  if(overrideArrows !== undefined){
    const showOv = S.showArrows && !S.workout && Array.isArray(overrideArrows) && overrideArrows.length > 0;
    if(!showOv){ svg.innerHTML=''; return; }
    tokens = overrideArrows.filter(tok => typeof tok === 'string' && re.test(tok));
    if(!tokens.length){ svg.innerHTML=''; return; }
  } else if(S.workout && S.workout.kind === 'planquiz' && !S.workout.over && !S.sandbox){
    const w = S.workout;
    if(w.cur && w.cur.pqRevealed && Array.isArray(w.pqRevealTokens) && w.pqRevealTokens.length){
      tokens = w.pqRevealTokens.filter(tok => typeof tok === 'string' && re.test(tok));
    } else if(typeof DRAG !== 'undefined' && DRAG && DRAG.dragging && DRAG.fromSq >= 0 && DRAG.overSq >= 0 && DRAG.overSq !== DRAG.fromSq && w.cur && w.cur.pqMode === 'arrow' && w.cur.pqAcceptsArrows){
      const pk = (w.cur.pqKind === 'g' || w.cur.pqKind === 'r') ? w.cur.pqKind : 'b';
      const pTok = pk + ':' + sqNameOf(DRAG.fromSq) + '-' + sqNameOf(DRAG.overSq);
      tokens = re.test(pTok) ? [pTok] : [];
      isDragPreview = true;
    } else {
      svg.innerHTML=''; return;
    }
    if(!tokens.length){ svg.innerHTML=''; return; }
  } else {
    const show = !S.sandbox && S.mode!=='blitz' && !S.workout && S.line && S.line.p && Array.isArray(S.line.p.a) && S.showArrows && S.done && S.ply >= S.line.moves.length && (S.planRevealed || S.mode==='learn');
    if(!show){ svg.innerHTML=''; return; }
    tokens = S.line.p.a.filter(tok => typeof tok === 'string' && re.test(tok));
    if(!tokens.length){ svg.innerHTML=''; return; }
  }
  const defs = `<defs>
    <marker id="ah-g" markerWidth="4" markerHeight="4" refX="2.5" refY="2" orient="auto"><path d="M0,0.4 L3.5,2 L0,3.6 Z" fill="rgba(47,191,113,0.92)"/></marker>
    <marker id="ah-b" markerWidth="4" markerHeight="4" refX="2.5" refY="2" orient="auto"><path d="M0,0.4 L3.5,2 L0,3.6 Z" fill="rgba(77,163,255,0.92)"/></marker>
    <marker id="ah-r" markerWidth="4" markerHeight="4" refX="2.5" refY="2" orient="auto"><path d="M0,0.4 L3.5,2 L0,3.6 Z" fill="rgba(255,107,107,0.92)"/></marker>
  </defs>`;
  let shapes = defs;
  tokens.forEach(tok=>{
    const [kind, spec] = tok.split(':');
    if(!spec) return;
    if(kind==='r' && !spec.includes('-')){
      if(!/^[a-h][1-8]$/.test(spec)) return;
      const c = sqCenter(spec, flip);
      shapes += `<circle cx="${c.x}" cy="${c.y}" r="40" fill="rgba(255,107,107,0.16)" stroke="rgba(255,107,107,0.92)" stroke-width="6" stroke-dasharray="12 6"/>`;
    } else {
      const [s1, s2] = spec.split('-');
      if(!s1||!s2||!/^[a-h][1-8]$/.test(s1)||!/^[a-h][1-8]$/.test(s2)) return;
      const a = sqCenter(s1, flip), b = sqCenter(s2, flip);
      const dx=b.x-a.x, dy=b.y-a.y, len=Math.hypot(dx,dy)||1;
      const sx = a.x + (dx/len)*16, sy = a.y + (dy/len)*16;
      const ex = b.x - (dx/len)*22, ey = b.y - (dy/len)*22;
      const col = kind==='g' ? 'rgba(47,191,113,0.88)' : (kind==='r' ? 'rgba(255,107,107,0.88)' : 'rgba(77,163,255,0.88)');
      const mk = kind==='g' ? 'url(#ah-g)' : (kind==='r' ? 'url(#ah-r)' : 'url(#ah-b)');
      const dash = isDragPreview ? ' stroke-dasharray="18 14" opacity="0.65"' : '';
      shapes += `<line x1="${sx}" y1="${sy}" x2="${ex}" y2="${ey}" stroke="${col}" stroke-width="13" stroke-linecap="round"${dash} marker-end="${mk}"/>`;
    }
  });
  svg.innerHTML = shapes;
}

// ======================= BOOK EXPLORER =======================
function renderBookExplorer(){
  const box=$('bookBar');
  const show = S.line && !S.workout && (S.sandbox || S.mode==='learn' || S.done || S.graded) && S.mode!=='blitz';
  if(!show){ box.style.display='none'; return; }
  const curPos = S.sandbox ? sbCurrentPos() : S.pos;
  const pk = posKey(curPos);
  const side = S.line.side;
  const entries = (ACTIVE_POS_INDEX[side].get(pk) || []).slice();
  if(!entries.length){
    box.style.display = S.sandbox ? 'block' : 'none';
    if(S.sandbox) box.innerHTML='<div class="book-hd"><span>🌳 Book Explorer</span><span>Out of book (free play)</span></div>';
    return;
  }
  const curGid = S.line.gid;
  entries.sort((a,b)=>{
    const aTab = a.lines.filter(x=>x.l.gid===curGid).length;
    const bTab = b.lines.filter(x=>x.l.gid===curGid).length;
    return (bTab>0)-(aTab>0) || b.lines.length - a.lines.length;
  });
  const who = curPos.turn===side ? 'Your rep replies' : 'Prepared opponent branches';
  box.style.display='block';
  box.innerHTML = `<div class="book-hd"><span>🌳 Book Explorer · ${who}</span><span>${entries.length} move${entries.length>1?'s':''}</span></div>` +
    '<div class="book-pills">' + entries.map((e,idx)=>{
      const inTab = e.lines.some(x=>x.l.gid===curGid);
      const isNext = !S.sandbox && S.ply<S.line.moves.length && S.line.moves[S.ply].from===e.move.from && S.line.moves[S.ply].to===e.move.to;
      return `<button class="bpill${isNext?' same':''}" data-bi="${idx}" title="${escHtml(e.lines.slice(0,4).map(x=>x.l.group+': '+x.l.n).join('\n'))}">${escHtml(e.san)}<span class="cnt">(${e.lines.length}${inTab?'':'↗'})</span></button>`;
    }).join('') + '</div>';
  box.querySelectorAll('.bpill').forEach(btn=>{
    btn.onclick=()=>{
      const e = entries[+btn.dataset.bi];
      if(S.sandbox){ if(isSparEngineTurn()) return; sbPlayMove(e.move); return; }
      let pick = e.lines.find(x=>x.l.id===S.line.id && x.nextPly===S.ply+1)
        || e.lines.find(x=>x.l.gid===curGid)
        || e.lines[0];
      if(pick.l.id !== S.line.id){
        openLineInLearn(pick.l, pick.nextPly);
        return;
      }
      jumpToPly(pick.nextPly);
    };
  });
}

// ======================= RENDER =======================
const BOARD_DOM = [];
function renderBoardInPlace(dispPos, dispLast, dispSel, exp, flip){
  const boardEl = $('board');
  if(BOARD_DOM.length !== 64 || boardEl.children.length !== 64){
    boardEl.innerHTML = '';
    BOARD_DOM.length = 0;
    const frag = document.createDocumentFragment();
    for(let idx = 0; idx < 64; idx++){
      const sq = document.createElement('div');
      const rk = (idx & 7) === 0 ? Object.assign(document.createElement('i'), {className:'rk'}) : null;
      const fl = (idx >> 3) === 7 ? Object.assign(document.createElement('i'), {className:'fl'}) : null;
      if(rk) sq.appendChild(rk);
      if(fl) sq.appendChild(fl);
      frag.appendChild(sq);
      BOARD_DOM.push({sq, pc:null, rk, fl, i:-1, cls:'', glyph:'', pCls:''});
    }
    boardEl.appendChild(frag);
  }
  const treePreviewActive = !!(typeof $ === 'function' && $('treePanel') && $('treePanel').style.display !== 'none' && S.treePreviewPos);
  const blindNow = !treePreviewActive && !S.sandbox && !!(S.workout && S.workout.kind === 'shadow' && S.workout.fullBlind && !S.workout.shadowRevealed && !S.workout.over);
  if(boardEl.classList && boardEl.classList.toggle) boardEl.classList.toggle('wo-blind', blindNow);
  const dragFrom = (DRAG && DRAG.dragging) ? DRAG.fromSq : -1;
  for(let rr = 0; rr < 8; rr++){
    const r = flip ? rr : 7 - rr;
    for(let c = 0; c < 8; c++){
      const f = flip ? 7 - c : c, i = r * 8 + f;
      const cell = BOARD_DOM[rr * 8 + c];
      let cls = 'sq ' + ((r + f) % 2 === 0 ? 'dk' : 'lt');
      if(dispLast && (dispLast.from === i || dispLast.to === i)) cls += ' last';
      if(dispSel === i) cls += ' sel';
      if(!blindNow && exp && S.hint >= 1 && exp.from === i) cls += ' hint';
      if(!blindNow && exp && S.hint >= 2 && exp.to === i) cls += ' hint2';
      if(S.flash === i) cls += ' bad';
      if(DRAG && DRAG.overSq === i && i !== DRAG.fromSq) cls += ' drop-over';

      if(cell.i !== i){ cell.sq.dataset.i = String(i); cell.i = i; }
      if(cell.cls !== cls){ cell.sq.className = cls; cell.cls = cls; }
      if(DRAG && DRAG.overSq === i) DRAG.overEl = cell.sq;

      const p = dispPos.b[i];
      if(!p){
        if(cell.pc){ cell.pc.remove(); cell.pc = null; cell.glyph = ''; cell.pCls = ''; }
      } else {
        const glyph = GLYPH[p.toUpperCase()];
        const pCls = 'pc ' + (isW(p) ? 'pw' : 'pb') + (dragFrom === i ? ' dragging' : '');
        if(!cell.pc){
          cell.pc = document.createElement('span');
          cell.sq.insertBefore(cell.pc, cell.sq.firstChild);
        }
        if(dragFrom === i && DRAG) DRAG.srcPcEl = cell.pc;
        if(cell.glyph !== glyph){ cell.pc.textContent = glyph; cell.glyph = glyph; }
        if(cell.pCls !== pCls){ cell.pc.className = pCls; cell.pCls = pCls; }
      }
      if(cell.rk) cell.rk.textContent = String(r + 1);
      if(cell.fl) cell.fl.textContent = FILES[f];
    }
  }
}
function buildWrongMovesHtml(line, r){
  if(!line || !line.keys) return '';
  const now = Date.now();
  const wantTurn = line.side==='w' ? 0 : 1;
  const rows = [];
  for(let ply=wantTurn; ply<line.sans.length; ply+=2){
    const pe = POS_ERR[line.keys[ply]];
    const st = posErrStatus(pe, now);
    if(!st || st.tier === 'fixed') continue;
    const entries = Object.entries(pe.moves||{}).filter(([,v])=>v && typeof v==='object').sort((a,b)=>(b[1].last||0)-(a[1].last||0) || (b[1].cnt||0)-(a[1].cnt||0));
    if(!entries.length) continue;
    const mvNum = Math.floor(ply/2)+1 + (ply%2===0?'.':'...');
    const badList = entries.slice(0,3).map(([san,info])=>{
      const dt = info.last ? fmtRelDate(info.last) : 'old';
      return `${escHtml(san)} <b>(${info.cnt}×)</b>`;
    }).join(', ');
    const badge = st.tier==='fixed' ? `✓ Fixed (${st.streak}/3)` : st.label;
    rows.push(`<div class="wm-item ${st.tier}" data-wply="${ply}" title="Tap to review in Learn mode"><span class="wm-cor">${mvNum} ${escHtml(line.sans[ply])}<span class="wm-age ${st.tier}">${escHtml(badge)}</span></span><span class="wm-bad">played ${badList}</span></div>`);
  }
  if(!rows.length) return '';
  return `<div class="wm-box"><div class="wm-hd"><span>⚠️ Position mistakes (across all lines)</span><button id="clearWmBtn" class="wm-clr">Clear</button></div><div class="wm-list">${rows.join('')}</div></div>`;
}
function resetAllSrsData(){
  if(!confirm('Reset all SRS progress?')) return;
  if(typeof exitWorkout==='function') exitWorkout(true);
  if(typeof exitRivalryAndLockInModes==='function') exitRivalryAndLockInModes();
  if(typeof cancelBlitzRun==='function') cancelBlitzRun();
  if(S.mode==='blitz'){
    S.mode='drill';
    if(document.querySelectorAll) document.querySelectorAll('#modeSeg button').forEach(x=>{ x.classList.toggle('on', x.dataset.mode==='drill'); x.classList.remove('blitz-on'); });
    if($('blitzHud')) $('blitzHud').style.display='none';
    if($('blitzOver')) $('blitzOver').style.display='none';
  }
  ST={}; POS_M={}; POS_ERR={_migrated:1}; REVLOG=[];
  DAILY_STAT.snap=null; DAILY_STAT.bypassDay=''; DAILY_STAT.streak=0; DAILY_STAT.lastGoalDay=''; DAILY_STAT.bonusDay=''; DAILY_STAT.bonusNew=0; DAILY_STAT.done=0; DAILY_STAT.avgSec=50;
  if(typeof defaultWorkoutRec==='function') WORKOUT_REC = defaultWorkoutRec();
  if(typeof defaultCcSync==='function') CC_SYNC = defaultCcSync();
  if(typeof REHEARSAL_LOG!=='undefined') REHEARSAL_LOG = [];
  if(typeof defaultRivalRec==='function') RIVAL_REC = defaultRivalRec();
  S.lastOwnSharedCode='';
  S.retryQ=[]; S.retryQueuedAt={}; S.runSeq=0; S.runsSinceRetry=0; S.learnStreak=0; S.lastNewByGid={}; S.retryPly={}; S.retryLeft={}; S.spotOnly.clear();
  S.newRot={lastSide:'', focusStreak:{w:0, b:0}, recentNewGids:[], lastLineId:''};
  S.spotDrill=false; S.spotQueue=[]; S.spotCur=null; S.lastFinish=null; S.runUndo=null;
  S.treeView='tree'; S.treeContrast=null; S.lesson=null;
  S.uiPauseOverride=false;
  S.todayDay=''; if(S.todayBeforeS) S.todayBeforeS.clear(); if(S.todayNewAutoPks) S.todayNewAutoPks.clear();
  if($('statsPanel')) $('statsPanel').style.display='none';
  if($('statsTogBtn')) $('statsTogBtn').classList.remove('on');
  if($('treePanel') && $('treePanel').style.display!=='none'){
    if(window.__closeTree) window.__closeTree();
    else { $('treePanel').style.display='none'; clearTreePreviewState(); }
  }
  if(typeof clearMisclickUndo==='function') clearMisclickUndo(true);
  if(typeof disarmRestartConfirm==='function') disarmRestartConfirm(true);
  if(typeof DIRTY_STORE!=='undefined' && DIRTY_STORE.delete) DIRTY_STORE.delete('newDay');
  if(typeof clearPendingStore==='function') clearPendingStore(PROFILE_ID, 'newDay');
  if(typeof pendingNewDayByProfile!=='undefined' && pendingNewDayByProfile.delete) pendingNewDayByProfile.delete(PROFILE_ID);
  try{ localStorage.removeItem(pKey('newDay')); }catch(e){}
  ['ccSync','rehearsal','rivalRec'].forEach(k=>{
    if(typeof DIRTY_STORE!=='undefined' && DIRTY_STORE.delete) DIRTY_STORE.delete(k);
    if(typeof clearPendingStore==='function') clearPendingStore(PROFILE_ID, k);
    try{ localStorage.removeItem(pKey(k)); }catch(e){}
  });
  if(typeof clearDirtyTimerIfIdle==='function') clearDirtyTimerIfIdle();
  save(); savePosM(); savePosErr(); saveRevlog(); saveDailyStat(); savePrefs();
  if(typeof saveWorkoutRec==='function') saveWorkoutRec();
  if(typeof flushDirtyStorageNow==='function') flushDirtyStorageNow();
  if(typeof flushNativeMirrorNow==='function') flushNativeMirrorNow(true);
  if(typeof syncNativeStreakWidget==='function') syncNativeStreakWidget();
  if(typeof syncDrillPauseState==='function') syncDrillPauseState();
  if(GAME_SCAN && typeof refreshLiveScanResolution==='function') refreshLiveScanResolution(GAME_SCAN);
  if(GAME_SCAN && $('gmOut') && $('gmOut').style.display !== 'none') renderGameScan();
  buildTabs(); buildSel(); startLine(true);
}
function render(){
  $('muteBtn').textContent = S.muted ? '🔇' : '🔊';
  if($('flipBtn')) $('flipBtn').classList.toggle('on', S.flipped);
  const smLbl = S.startMode==='full'?'Full':(S.startMode==='branch'?'Branch':'Smart');
  if($('startModeBtn')){
    $('startModeBtn').textContent = 'Start: ' + smLbl;
    $('startModeBtn').classList.toggle('on', S.startMode!=='full');
    $('startModeBtn').style.display = (S.mode==='learn'||S.spotDrill||S.workout) ? 'none' : '';
  }
  if($('spotDrillBtn')){
    $('spotDrillBtn').classList.toggle('spot-on', S.spotDrill);
    $('spotDrillBtn').textContent = S.spotDrill ? '✕ Exit Spot' : '⚡ Spot Drill';
    $('spotDrillBtn').style.display = S.mode==='blitz' ? 'none' : '';
  }
  if($('workoutBtn')){
    $('workoutBtn').classList.toggle('on', !!S.workout);
    $('workoutBtn').textContent = S.workout ? 'Exit Workout' : 'Workout';
  }
  if($('sbDiff')) $('sbDiff').value = S.sparDiff || 'club';
  $('sandboxBtn').classList.toggle('sb-on', S.sandbox);
  $('sandboxBtn').textContent = S.sandbox ? 'Sandbox: ON' : 'Sandbox';

  $('blitzHud').style.display = S.mode==='blitz' ? 'block' : 'none';
  if(S.mode==='blitz') updateBlitzHud();

  const treeOpenNow = $('treePanel') && $('treePanel').style.display !== 'none' && S.treePreviewPos;
  $('sbBar').style.display = (S.sandbox && !treeOpenNow) ? 'flex' : 'none';
  const dispPos = treeOpenNow ? S.treePreviewPos : (S.sandbox ? sbCurrentPos() : S.pos);
  const shBlindHideLast = !treeOpenNow && !S.sandbox && !!(S.workout && S.workout.kind === 'shadow' && S.workout.fullBlind && !S.workout.shadowRevealed && !S.workout.over);
  const dispLast = treeOpenNow ? S.treePreviewLast : (shBlindHideLast ? null : (S.sandbox ? (S.sbPly>0 ? S.sbHist[S.sbPly-1].m : (S.sbBasePly>0 && (S.sbPrefixMoves||(S.line&&S.line.moves)) ? (S.sbPrefixMoves||S.line.moves)[S.sbBasePly-1] : null)) : S.last));
  const dispSel = treeOpenNow ? -1 : (S.sandbox ? S.sbSelSq : S.selSq);
  const sbTerm = S.sandbox ? !hasLegalMove(dispPos) : false;
  if(S.sandbox){
    const uSide = S.sbSide || (S.line ? S.line.side : 'w');
    const sparSide = uSide==='w'?'b':'w';
    const sparWait = S.sbSpar && dispPos.turn===sparSide;
    if(sbTerm){
      const termTxt = inCheck(dispPos,dispPos.turn) ? ('Checkmate! '+(dispPos.turn==='w'?'Black':'White')+' wins') : 'Stalemate';
      $('sbTurn').textContent = (S.sbSpar?'Spar · ':'Sandbox · ')+termTxt;
    } else {
      $('sbTurn').textContent = (S.sbSpar?'Spar · ':'Sandbox · ')+(sparWait?'Engine thinking...':((dispPos.turn==='w'?'White':'Black')+' to move'+(inCheck(dispPos,dispPos.turn)?' (Check!)':'')));
    }
    if($('sbSparBtn')){ $('sbSparBtn').textContent = S.sbSpar ? 'Spar: ON' : 'Spar: OFF'; $('sbSparBtn').classList.toggle('on', S.sbSpar); }
    if(S.workout && S.workout.kind === 'curveball' && S.workout.cb){
      const cb = S.workout.cb;
      const floor = cb.baseHistLen || 0;
      const needUndo = (S.sbSpar && dispPos.turn === uSide) ? (floor + 2) : (floor + 1);
      $('sbUndoBtn2').disabled = !!(cb.waitingDeviation || cb.roundDone) || S.sbPly < needUndo;
      $('sbRedoBtn2').disabled = true;
      if($('sbResetBtn2')) $('sbResetBtn2').disabled = !!(cb.waitingDeviation || cb.roundDone) || S.sbPly <= floor;
    } else {
      const canUndo = S.sbPly>0 || S.sbBasePly>0;
      const canRedo = S.sbPly < S.sbHist.length;
      $('sbUndoBtn2').disabled = !canUndo;
      $('sbRedoBtn2').disabled = !canRedo;
      if($('sbResetBtn2')) $('sbResetBtn2').disabled = false;
    }
    if($('sbEngBtn')) $('sbEngBtn').textContent = S.sbEngineOn ? 'Engine: ON' : 'Engine: OFF';
  }
  if($('sbSaveBtn')) $('sbSaveBtn').disabled = !!S.workout;
  if($('sbEngine')){
    $('sbEngine').style.display = (S.sandbox && !treeOpenNow && S.sbEngineOn && !(S.workout && S.workout.kind === 'curveball' && !S.workout.over)) ? 'block' : 'none';
    if(S.sandbox && !treeOpenNow && !sbTerm && isSandboxEngineNeeded()) runSandboxEngine();
    else stopSandboxEngine();
  }

  const flip = treeOpenNow
    ? ((S.treePreviewSide === 'b') !== S.flipped)
    : ((S.line&&S.line.side==='b')!==S.flipped);
  const exp = (!S.sandbox && !treeOpenNow && !shBlindHideLast && userTurn())
    ? ((S.workout && S.workout.kind === 'planquiz' && S.workout.cur && S.workout.cur.pqHintMove)
        ? S.workout.cur.pqHintMove
        : S.line.moves[S.ply])
    : null;
  renderBoardInPlace(dispPos, dispLast, dispSel, exp, flip);
  const bwEl = $('boardWrap');
  if(bwEl && bwEl.classList && bwEl.classList.toggle){
    bwEl.classList.toggle('wo-cold-flash', !treeOpenNow && !!(S.workout && S.workout.kind === 'transpose' && S.workout.coldFlashActive && !S.workout.over));
  }
  if(treeOpenNow) renderPlanArrows(flip, S.treePreviewArrows);
  else renderPlanArrows(flip);
  if(!S.line){
    const tb=TABS[S.tab];
    $('title').textContent = tb ? (tb.name+' (empty)') : 'No lines';
    if($('submeta')) $('submeta').textContent='';
    if($('msg')){ $('msg').className='msg '+(S.msgCls||''); $('msg').textContent=S.msg||''; }
    if($('mvNoteBox')){ $('mvNoteBox').style.display='none'; $('mvNoteBox').textContent=''; }
    if($('altBranchBar')){ $('altBranchBar').style.display='none'; $('altBranchBar').innerHTML=''; }
    if($('startHintBar')){ $('startHintBar').style.display='none'; $('startHintBar').innerHTML=''; }
    if($('turnProg')){ $('turnProg').style.display='none'; $('turnProg').innerHTML=''; }
    if($('shadowBar')){ $('shadowBar').style.display='none'; $('shadowBar').textContent=''; }
    if($('undoSlipBtn')) $('undoSlipBtn').style.display='none';
    if($('checkWrongBtn')) $('checkWrongBtn').style.display='none';
    if($('hintBtn')) $('hintBtn').disabled=true;
    if($('drillBtns')) $('drillBtns').style.display='none';
    if($('learnBtns')) $('learnBtns').style.display='none';
    if($('sbBtnsBelow')) $('sbBtnsBelow').style.display='none';
    if(typeof disarmRestartConfirm==='function') disarmRestartConfirm(true);
    if($('restartBtn')){ $('restartBtn').textContent='↺ Restart'; $('restartBtn').classList.remove('is-armed'); }
    if($('moves')) $('moves').innerHTML='<span class="num">No lines in this tab yet</span>';
    if($('bookBar')) $('bookBar').style.display='none';
    if($('idea')) $('idea').style.display='none';
    if($('stats')) $('stats').innerHTML='<span>Due: <b>0</b> · Mastered (≥3d): <b>0/0</b></span><button id="reset">reset SRS</button>';
    if($('reset')) $('reset').onclick=()=>resetAllSrsData();
    renderDailyBar();
    return;
  }

  const r=recOf(S.line);
  const hideNm = ((S.ghostDuel && S.ghostDuel.active) || (S.workout && S.workout.hideName && !S.workout.over) || (S.hideName && S.mode!=='learn' && !S.sandbox)) && !S.done && !S.graded;
  $('title').textContent = hideNm ? ((S.line.side==='w'?'White':'Black')+' · [Name Hidden]') : (tag(S.line)+S.line.group+' · '+S.line.n+'  ('+(S.line.side==='w'?'White':'Black')+')');
  if($('hideNameBtn')){ $('hideNameBtn').classList.toggle('on', S.hideName); $('hideNameBtn').textContent = 'Hide Name: '+(S.hideName?'ON':'OFF'); }
  if($('autoNextBtn')){ $('autoNextBtn').classList.toggle('on', S.autoNext); $('autoNextBtn').textContent = 'Auto-Next: '+(S.autoNext?'ON':'OFF'); }
  renderDailyBar();
  let weakHtml = '';
  if(S.line.keys && !S.workout){
    const now = Date.now();
    const wantTurn = S.line.side==='w' ? 0 : 1;
    let bestPly=-1, bestW=-1, bestSt=null, bestEntry=null;
    for(let k=wantTurn; k<S.line.sans.length; k+=2){
      const pe = POS_ERR[S.line.keys[k]];
      const st = posErrStatus(pe, now);
      if(st && st.weight > bestW && st.tier !== 'fixed'){ bestW=st.weight; bestPly=k; bestSt=st; bestEntry=pe; }
    }
    if(bestPly>=0 && bestSt){
      const entries = Object.entries(bestEntry.moves||{}).filter(([,v])=>v && typeof v==='object').sort((a,b)=>(b[1].cnt||0)-(a[1].cnt||0));
      const topBad = entries.length ? (' · vs ' + entries[0][0]) : '';
      weakHtml = ` <button class="weak-pill" data-wply="${bestPly}" title="Jump to your weakest move in Learn mode">⚠️ Weakest: ${Math.floor(bestPly/2)+1}${bestPly%2===0?'.':'...'} ${escHtml(S.line.sans[bestPly])} (${bestSt.cnt}×${escHtml(topBad)} · ${escHtml(bestSt.label)})</button>`;
    }
  }
  const shBlindMeta = !!(S.workout && S.workout.kind === 'shadow' && S.workout.fullBlind && !S.workout.over);
  if((hideNm && !S.intro && !S.extIntro && !S.stageIntro) || shBlindMeta){
    $('submeta').textContent = (S.line.side==='w'?'White':'Black') + (shBlindMeta ? ' · Blindfold' : ' · Blind Recall');
    $('submeta').title = '';
  } else {
    $('submeta').innerHTML=escHtml((KIND[S.line.k] || KIND[''] || '')+(S.line.p?' · '+S.line.p.st:'')+' · '+fmtDue(S.line)+(S.line.bp>0?' · BP m'+(Math.floor(S.line.bp/2)+1):''))+weakHtml;
    $('submeta').title='S: '+((r.S||r.ivl||0).toFixed(1))+'d · D: '+((r.D||5).toFixed(1))+' · Lapses: '+(r.lapses||0);
    const wp=$('submeta').querySelector('.weak-pill');
    if(wp) wp.onclick=()=>openLineInLearn(S.line, +wp.dataset.wply);
  }
  const m=$('msg'); m.textContent=S.msg; m.className=S.msgCls;
  const mnBox=$('mvNoteBox');
  if(mnBox && S.line){
    const cMap=S.line.c;
    let noteTxt='';
    if(cMap && !S.sandbox && S.mode!=='blitz' && !S.workout){
      if(S.mode==='learn') noteTxt = cMap[S.ply] || (S.ply>0 ? cMap[S.ply-1] : '') || '';
      else if(S.mode==='drill' && (S.intro || S.extIntro || S.stageIntro || (S.inRewindPhase && S.rewindGuided)) && !S.done && cMap[S.ply]) noteTxt = cMap[S.ply];
      else if(S.mode==='drill' && S.plyMissed && S.plyMissed.has(S.ply) && cMap[S.ply] && !isMisclickUndoActive()) noteTxt = cMap[S.ply];
    }
    const tacAllowed = !S.sandbox && !S.intro && !S.extIntro && !S.stageIntro && !S.done && !S.graded && !isMisclickUndoActive() && (S.workout ? (!(typeof isWorkoutClocked === 'function' && isWorkoutClocked(S.workout)) && S.workout.kind !== 'planquiz' && !(S.workout.kind === 'shadow' && S.workout.fullBlind)) : S.mode === 'drill');
    const tacTxt = (tacAllowed && typeof S.tacDiff === 'string') ? S.tacDiff : '';
    if(!noteTxt && S.mode === 'drill' && !S.sandbox && !S.workout && !S.intro && !S.extIntro && !S.stageIntro &&
       !S.done && !S.graded && typeof userTurn === 'function' && userTurn() &&
       ((S.plyMissed && S.plyMissed.has(S.ply) && S.hint === 2) || (S.inRewindPhase && S.rewindGuided)) &&
       !isMisclickUndoActive() && typeof synthesizeMovePurpose === 'function' && S.line.moves && S.ply < S.line.moves.length){
      noteTxt = synthesizeMovePurpose(S.pos, S.line.moves[S.ply], S.line, S.ply) || '';
    }
    if(!noteTxt && !tacTxt && !S.sandbox && !S.workout && !(S.lesson && !S.lesson.revealed)){
      if(S.mode === 'learn' && S.ply <= (S.line.bp || 2) && S.line.i){
        noteTxt = 'Line goal: ' + S.line.i;
      } else if(((S.mode === 'learn' && S.ply > (S.line.bp || 2)) || S.inRewindPhase) && typeof synthesizeMovePurpose === 'function' && S.line.moves && S.ply < S.line.moves.length){
        noteTxt = synthesizeMovePurpose(S.pos, S.line.moves[S.ply], S.line, S.ply) || '';
      }
    }
    mnBox.textContent = '';
    if(noteTxt || tacTxt){
      mnBox.style.display = 'block';
      if(noteTxt && tacTxt){
        const nEl = document.createElement('div');
        nEl.textContent = '💡 ' + noteTxt;
        const tEl = document.createElement('div');
        tEl.className = 'mv-tac';
        tEl.textContent = tacTxt;
        mnBox.appendChild(nEl);
        mnBox.appendChild(tEl);
      } else if(noteTxt){
        mnBox.textContent = '💡 ' + noteTxt;
      } else {
        const tEl = document.createElement('div');
        tEl.className = 'mv-tac';
        tEl.textContent = tacTxt;
        mnBox.appendChild(tEl);
      }
    } else {
      mnBox.style.display = 'none';
    }
  }
  const drillBar = $('drillBtns');
  let undoSlipBtn = $('undoSlipBtn');
  if(!undoSlipBtn && drillBar){
    undoSlipBtn = document.createElement('button');
    undoSlipBtn.id = 'undoSlipBtn';
    undoSlipBtn.type = 'button';
    undoSlipBtn.textContent = '↶ Misclick';
    undoSlipBtn.title = 'Undo touchscreen slip (1 per line, 4.5s window)';
    undoSlipBtn.className = 'act-slip';
    undoSlipBtn.style.display = 'none';
    undoSlipBtn.onclick = () => applyMisclickUndo();
    const refBtn = $('checkWrongBtn') || $('restartBtn');
    if(refBtn) drillBar.insertBefore(undoSlipBtn, refBtn);
    else drillBar.appendChild(undoSlipBtn);
  }
  if(undoSlipBtn){
    undoSlipBtn.style.display = isMisclickUndoActive() ? '' : 'none';
  }
  const rstBtn = $('restartBtn');
  if(rstBtn){
    const armed = !!(S.restartArmedUntil && Date.now() < S.restartArmedUntil);
    rstBtn.textContent = armed ? '↺ Confirm?' : '↺ Restart';
    rstBtn.classList.toggle('is-armed', armed);
  }
  const chkBtn=$('checkWrongBtn');
  if(chkBtn){
    const showChk = !S.sandbox && !S.workout && S.mode==='drill' && !S.done && S.lastWrong && S.lastWrong.ply===S.ply;
    chkBtn.style.display = showChk ? '' : 'none';
    if(showChk) chkBtn.onclick = () => checkWrongMoveInSandbox(S.lastWrong);
  }
  if($('treeTogBtn')){
    const treeOpenNow2 = !!($('treePanel') && $('treePanel').style.display !== 'none');
    $('treeTogBtn').classList.toggle('on', treeOpenNow2 || !!S.subtreeFilter);
    $('treeTogBtn').textContent = S.subtreeFilter ? 'Tree •' : 'Tree';
  }
  const shBar=$('startHintBar');
  if(shBar){
    if(!S.sandbox && S.mode==='drill' && S.spotDrill && S.spotCur){
      shBar.style.display='flex'; shBar.className='spot';
      const scTag = S.spotScopeLabel ? (S.spotScopeLabel + ' · ') : '';
      shBar.innerHTML='<span class="sh-txt">'+escHtml(scTag+S.startReason)+' · Cleared '+S.spotCleared+'/'+S.spotTotal+'</span><button id="shExitSpotBtn">Done</button>';
      $('shExitSpotBtn').onclick=()=>toggleSpotDrill(false);
    } else if(!S.sandbox && S.workout && !S.workout.over){
      shBar.style.display='flex'; shBar.className='workout';
      const wo = S.workout;
      const wLbl = formatWorkoutBadge(wo);
      const cleared = wo.cleared || 0;
      const total = wo.total || (Array.isArray(wo.queue) ? wo.queue.length : 0);
      const streak = wo.streak || 0;
      const isRunClk = (typeof isWorkoutRunClocked === 'function' && isWorkoutRunClocked(wo)) || wo.kind === 'colorprep';
      if(isRunClk){
        wo._dispSec = -1;
        const clkTxt = (typeof formatWorkoutRunClock === 'function') ? formatWorkoutRunClock(wo) : '1:30';
        const cntTxt = wo.kind === 'colorprep' ? (cleared + ' cleared') : (cleared + '/' + total);
        const txt = wLbl + ' · ' + cntTxt + (streak > 0 ? (' · Streak ' + streak) : '');
        shBar.innerHTML='<span class="sh-txt">'+escHtml(txt)+'</span><span id="woRunClock" class="wo-run-clk" aria-live="off">'+escHtml(clkTxt)+'</span><button id="shExitWorkoutBtn" type="button">Done</button>';
      } else {
        const txt = wLbl + ' · ' + cleared + '/' + total + (streak > 0 ? (' · Streak ' + streak) : '');
        shBar.innerHTML='<span class="sh-txt">'+escHtml(txt)+'</span><button id="shExitWorkoutBtn" type="button">Done</button>';
      }
      $('shExitWorkoutBtn').onclick=()=>{ if(typeof exitWorkout==='function') exitWorkout(); };
    } else if(!S.sandbox && S.ghostDuel && S.ghostDuel.active){
      const gd = S.ghostDuel;
      const gSl = Number(gd.slips || 0);
      const gTxt = '👻 Beat Bro: ' + (Number(gd.elapsedMs || 0) / 1000).toFixed(1) + 's · ' + gSl + ' slip' + (gSl === 1 ? '' : 's');
      shBar.style.display='flex'; shBar.className='workout';
      shBar.innerHTML='<span class="sh-txt">'+escHtml(gTxt)+'</span><button id="shExitGhostBtn" type="button">Done</button>';
      $('shExitGhostBtn').onclick=()=>{ if(typeof exitGhostDuel==='function') exitGhostDuel(); };
    } else if(!S.sandbox && S.revengeBounty){
      const rb = S.revengeBounty;
      const rTxt = '⚔️ Revenge vs ' + (rb.opponentName || 'Opponent') + (rb.opponentRating ? ' (' + rb.opponentRating + ')' : '');
      shBar.style.display='flex'; shBar.className='spot';
      shBar.innerHTML='<span class="sh-txt">'+escHtml(rTxt)+'</span><button id="shExitRevengeBtn" type="button">Done</button>';
      $('shExitRevengeBtn').onclick=()=>{ if(typeof exitRevengeBounty==='function') exitRevengeBounty(); };
    } else if(!S.sandbox && S.inRewindPhase){
      shBar.style.display='flex'; shBar.className='workout';
      const rwTxt = S.rewindGuided ? '📖 Guided Walkthrough (Ungraded)' : '🔒 Lock It In · 4-ply repair (Ungraded)';
      shBar.innerHTML='<span class="sh-txt">'+escHtml(rwTxt)+'</span><button id="shExitRewindBtn" type="button">Done</button>';
      if($('shExitRewindBtn')) $('shExitRewindBtn').onclick=()=>{ if(typeof cancelRewindToFinish==='function') cancelRewindToFinish(); else if(typeof clearRewindState==='function') clearRewindState(); };
    } else if(!S.sandbox && S.mode==='drill' && !S.spotDrill && S.subtreeFilter){
      shBar.style.display='flex'; shBar.className='';
      const subCnt = tabLines(S.tab).length;
      const reasonPart = (!S.intro && !S.extIntro && !S.stageIntro && S.startReason) ? (' · ' + S.startReason) : '';
      const extraFocus = S.learnFocusNote ? (' · ' + S.learnFocusNote) : '';
      const canCleanFrom1 = !S.intro && !S.extIntro && !S.stageIntro && S.autoTo > 0 && S.mistakes === 0 && !S.usedHint && S.ply <= firstUserPlyOf();
      shBar.innerHTML='<span class="sh-txt">'+escHtml('Subtree: ' + S.subtreeFilter.label + ' (' + subCnt + ')' + reasonPart + extraFocus)+'</span>' +
        (canCleanFrom1 ? '<button id="shFrom1Btn">Move 1</button>' : '') +
        '<button id="shExitSubtreeBtn">✕ All</button>';
      if(canCleanFrom1 && $('shFrom1Btn')) $('shFrom1Btn').onclick=()=>requestRestartLine(true);
      if($('shExitSubtreeBtn')) $('shExitSubtreeBtn').onclick=()=>{
        penalizeIfDirty(); clearSubtreeFilter(); S.sel='random'; S._learnPinnedSel=false;
        buildTabs(); buildStructSel(); buildSel(); if(window.__syncFilterBtn) window.__syncFilterBtn();
        setMsg('Exited Subtree Drill.', ''); startLine(true);
      };
    } else if(!S.sandbox && S.mode==='drill' && !S.intro && !S.extIntro && !S.stageIntro && S.startReason){
      shBar.style.display='flex'; shBar.className='';
      const extraFocus = S.learnFocusNote ? (' · ' + S.learnFocusNote) : '';
      const canCleanFrom1 = S.autoTo > 0 && S.mistakes === 0 && !S.usedHint && S.ply <= firstUserPlyOf();
      shBar.innerHTML='<span class="sh-txt">'+escHtml(S.startReason + extraFocus)+'</span>' +
        (canCleanFrom1 ? '<button id="shFrom1Btn">From move 1</button>' : '');
      if(canCleanFrom1 && $('shFrom1Btn')) $('shFrom1Btn').onclick=()=>requestRestartLine(true);
    } else if(!S.sandbox && S.mode==='drill' && !S.spotDrill && !S.intro && !S.extIntro && !S.stageIntro && S.learnFocusNote && S.sel==='random'){
      shBar.style.display='flex'; shBar.className='';
      shBar.innerHTML='<span class="sh-txt">'+escHtml(S.learnFocusNote)+'</span>';
    } else {
      shBar.style.display='none'; shBar.innerHTML='';
    }
  }
  const tpEl=$('turnProg');
  if(tpEl){
    const showTp = !S.sandbox && S.mode!=='blitz' && S.line && !S.done && !S.graded && !(S.workout && (S.workout.over || S.workout.kind==='planquiz' || S.workout.kind==='shadow' || S.workout.kind==='transpose' || (S.workout.kind==='warmup' && S.workout.cur && S.workout.cur.stageKind==='transpose')));
    if(showTp){
      const effEnd = (typeof effectiveEndPly === 'function') ? effectiveEndPly(S.line, recOf(S.line)) : S.line.moves.length;
      const isStaged = effEnd > 0 && effEnd < S.line.moves.length;
      const uPlies = getUserTurnPlies(S.line).filter(p => p < effEnd);
      const curIdx = uPlies.findIndex(p => p >= S.ply);
      const doneCnt = uPlies.filter(p => p < S.ply).length;
      const dots = uPlies.map(p=>{
        let cls = 'tp-dot';
        if(p < S.autoTo) cls += ' skip';
        else if(S.plyMissed && S.plyMissed.has(p)) cls += (p < S.ply ? ' slip' : ' cur slip');
        else if(p < S.ply) cls += ' ok';
        else if(p === S.ply) cls += ' cur';
        return '<span class="'+cls+'"></span>';
      }).join('');
      const turnNum = Math.min(uPlies.length, curIdx >= 0 ? curIdx + 1 : doneCnt);
      const sm = (isStaged && typeof stageMetaForLine === 'function') ? stageMetaForLine(S.line, effEnd) : null;
      const stageSuffix = (sm && sm.isStaged) ? (' · Stage ' + sm.stageNum + ' · ply ' + effEnd + '/' + S.line.moves.length) : '';
      tpEl.style.display='flex';
      if(hideNm && !S.intro && !S.extIntro && !S.stageIntro){
        const playedDots = uPlies.filter(p => p <= S.ply).map(p => {
          let cls = 'tp-dot';
          if(p < S.autoTo) cls += ' skip';
          else if(S.plyMissed && S.plyMissed.has(p)) cls += (p < S.ply ? ' slip' : ' cur slip');
          else if(p < S.ply) cls += ' ok';
          else if(p === S.ply) cls += ' cur';
          return '<span class="'+cls+'"></span>';
        }).join('');
        tpEl.innerHTML='<div class="tp-dots">'+playedDots+'</div><span class="tp-lbl">Turn '+turnNum+'</span>';
      } else {
        tpEl.innerHTML='<div class="tp-dots">'+dots+'</div><span class="tp-lbl">Turn '+turnNum+'/'+uPlies.length+escHtml(stageSuffix)+'</span>';
      }
    } else {
      tpEl.style.display='none';
    }
  }
  const shadowBar = $('shadowBar');
  if(shadowBar){
    if(!S.sandbox && S.workout && S.workout.kind === 'shadow' && !S.workout.over && S.workout.cur){
      const sw = S.workout;
      const sp = sw.cur.startPly || 0;
      const chips = (sw.shadowSans || []).map((san, idx) => {
        const p = sp + idx;
        const num = (p % 2 === 0) ? ((p / 2 + 1) + '. ') : (idx === 0 ? ((Math.floor(p / 2) + 1) + '... ') : '');
        return '<span class="wo-sh-chip">' + escHtml(num + san) + '</span>';
      }).join('');
      const lbl = sw.fullBlind ? ('Blindfold · +' + sw.blindPlies + 'p') : ('Frozen · +' + sw.blindPlies + 'p');
      shadowBar.style.display = 'flex';
      shadowBar.innerHTML = '<span class="wo-sh-lbl">' + escHtml(lbl) + '</span>' + chips +
        '<button id="woBlindTogBtn" type="button" class="wo-sh-tog' + (sw.fullBlind ? ' on' : '') + '" aria-pressed="' + (sw.fullBlind ? 'true' : 'false') + '">Blind: ' + (sw.fullBlind ? 'ON' : 'OFF') + '</button>';
      if($('woBlindTogBtn')) $('woBlindTogBtn').onclick = () => {
        if(!S.workout || S.workout.kind !== 'shadow' || S.workout.over) return;
        S.workout.fullBlind = !S.workout.fullBlind;
        if(!S.workout.fullBlind) S.workout.fullBlindRun = false;
        render();
      };
    } else {
      shadowBar.style.display = 'none';
      shadowBar.textContent = '';
    }
  }
  const ab=$('altBranchBar');
  if(ab){
    if(!S.sandbox && !S.workout && S.mode==='drill' && !hideNm && S.altBranch && S.altBranch.line){
      ab.style.display='flex';
      ab.innerHTML=`<button id="switchBranchBtn">Switch to "${escHtml(S.altBranch.line.n)}"</button>`;
      $('switchBranchBtn').onclick=()=>{
        const b=S.altBranch; if(!b || !b.line) return; S.altBranch=null;
        const expPk = (b.line.keys && b.nextPly > 0) ? b.line.keys[b.nextPly - 1] : '';
        if(expPk && typeof posKey === 'function' && S.pos && expPk !== posKey(S.pos)){ render(); return; }
        if(typeof dismissPromoModal==='function') dismissPromoModal();
        if(typeof syncDrillPauseState==='function') syncDrillPauseState();
        S.token = (S.token || 0) + 1;
        if(typeof disarmRestartConfirm==='function') disarmRestartConfirm(true);
        const prevUndo = S.runUndo;
        if(prevUndo && prevUndo.lineId && prevUndo.lineId !== b.line.id && prevUndo.pm && prevUndo.pm.size && typeof restoreUndoLinePm === 'function'){
          restoreUndoLinePm(prevUndo.lineId, prevUndo.pm, prevUndo.stExisted);
        }
        if(typeof clearMisclickUndo==='function') clearMisclickUndo(true);
        S.line=b.line; if(S.sel!=='random') S.sel=b.line.id; S.lastId=b.line.id; S.ply=b.nextPly-1;
        S.isFromRetry=false;
        S.stageIntro=false; S.stageIntroEndPly=0; S.stageFullOverride=false;
        S.tacDiff='';
        S.lastWrong=null;
        S.startReason=''; S.spot=false;
        if(b.transposed){ S.misclickUsed=false; S.linePausedMs=0; }
        if(b.transposed || (S.firstWrong && S.firstWrong.ply >= b.nextPly-1)) S.firstWrong=null;
        S.autoTo = b.transposed ? (b.nextPly - 1) : Math.min(S.autoTo, b.nextPly-1);
        const tgtRec = recOf(b.line);
        const tgtSiAnchor = Math.max(tgtRec.stageIntroTs || 0, (tgtRec.learnTs && !(tgtRec.peekTs > 0 && tgtRec.peekTs === tgtRec.learnTs)) ? tgtRec.learnTs : 0);
        if(isNew(b.line)){
          S.intro=true; S.extIntro=false; S.ungradedReplay=false;
          S.stageIntroEndPly = (typeof computeInitialDepthPly === 'function') ? computeInitialDepthPly(b.line, Date.now()) : b.line.moves.length;
          if(S.ply >= S.stageIntroEndPly){ S.stageIntroEndPly = 0; S.stageFullOverride = true; }
          S.plyMissed=new Set(); S.plyHinted=new Set(); S.plyFailCnt={}; S.plyHintLevel={};
          S.moveTimes=[]; S.plyTimeRecorded=new Set(); S.lineHighlights=[]; S.lineNewAuto=0; S.runNewAutoPks=new Set();
          S.mistakes=0; S.usedHint=false;
        } else if(tgtRec.extFromPly > 0 && tgtRec.extFromPly < b.line.moves.length){
          S.intro=false; S.extIntro=true; S.ungradedReplay=false;
          S.plyMissed=new Set(); S.plyHinted=new Set(); S.plyFailCnt={}; S.plyHintLevel={};
          S.moveTimes=[]; S.plyTimeRecorded=new Set(); S.lineHighlights=[]; S.lineNewAuto=0; S.runNewAutoPks=new Set();
          S.mistakes=0; S.usedHint=false;
        } else if(tgtRec.state === 'review' && tgtRec.stageIntroFromPly > 0 && tgtRec.stageIntroFromPly < b.line.moves.length && S.ply >= tgtRec.stageIntroFromPly && !(tgtSiAnchor > (tgtRec.lastRev || 0))){
          S.intro=false; S.extIntro=false; S.stageIntro=true; S.ungradedReplay=false;
          S.plyMissed=new Set(); S.plyHinted=new Set(); S.plyFailCnt={}; S.plyHintLevel={};
          S.moveTimes=[]; S.plyTimeRecorded=new Set(); S.lineHighlights=[]; S.lineNewAuto=0; S.runNewAutoPks=new Set();
          S.mistakes=0; S.usedHint=false;
        } else {
          S.intro=false; S.extIntro=false; S.ungradedReplay=false;
          const targetEffEnd = (typeof effectiveEndPly === 'function') ? effectiveEndPly(S.line, tgtRec) : S.line.moves.length;
          if(S.ply >= targetEffEnd) S.stageFullOverride = true;
          S.plyMissed = b.transposed ? new Set() : new Set([...S.plyMissed].filter(p=>p<b.nextPly-1));
          S.plyHinted = b.transposed ? new Set() : new Set([...S.plyHinted].filter(p=>p<b.nextPly-1));
          if(b.transposed){ S.plyFailCnt = {}; S.plyHintLevel = {}; S.moveTimes = []; S.plyTimeRecorded = new Set(); S.lineHighlights = []; S.lineNewAuto = 0; S.runNewAutoPks = new Set(); }
          else {
            const nf = {}, nh = {};
            Object.keys(S.plyFailCnt||{}).forEach(k=>{ if(+k < b.nextPly-1) nf[k] = S.plyFailCnt[k]; });
            Object.keys(S.plyHintLevel||{}).forEach(k=>{ if(+k < b.nextPly-1) nh[k] = S.plyHintLevel[k]; });
            S.plyFailCnt = nf; S.plyHintLevel = nh;
            S.moveTimes = (S.moveTimes||[]).filter(t=>t.ply < b.nextPly-1);
            S.plyTimeRecorded = new Set([...(S.plyTimeRecorded||[])].filter(p=>p < b.nextPly-1));
            S.lineHighlights = (S.lineHighlights||[]).filter(h=>h && typeof h.ply === 'number' && h.ply < b.nextPly-1);
          }
          S.mistakes = S.plyMissed.size; S.usedHint = S.plyHinted.size > 0;
        }
        if(typeof captureRunPreSnapshots === 'function') captureRunPreSnapshots(S.line, Date.now(), b.transposed ? (b.nextPly - 1) : Math.min(S.autoTo || 0, b.nextPly - 1), { preserveSharedPreAuto: !b.transposed, sharedBeforePly: b.nextPly - 1 });
        S.runUndo={ lineId:b.line.id, posM:new Map(), posErr:new Map(), pm:new Map(), addedTodayAuto:new Set(), stExisted:!!ST[b.line.id] };
        buildSel();
        setMsg('✅ '+b.line.sans[S.ply]+' (switched → "'+b.line.n+'")','ok');
        play(b.move, true);
      };
    } else {
      ab.style.display='none'; ab.innerHTML='';
    }
  }
  $('drillBtns').style.display = ((S.mode==='blitz' && !S.workout) || S.sandbox || (S.workout && S.workout.over)) ? 'none' : 'flex';
  const woNoHint = !!(S.workout && (
    (typeof isWorkoutClocked === 'function' && isWorkoutClocked(S.workout)) ||
    S.workout.kind==='gauntlet' ||
    S.workout.kind==='curveball' ||
    (S.workout.kind==='shadow' && S.workout.fullBlind) ||
    (S.workout.kind==='warmup' && S.workout.cur && S.workout.cur.stageKind==='gauntlet') ||
    (S.workout.kind==='planquiz' && (!S.workout.cur || S.workout.cur.pqMode==='struct' || !S.workout.cur.pqAcceptsArrows || S.hint>=1))
  ));
  if($('hintBtn')) $('hintBtn').disabled = !!(S.sandbox || (S.mode==='learn' && !S.workout) || S.done || S.graded || woNoHint || !userTurn());
  $('learnBtns').style.display = (!S.sandbox && S.mode!=='blitz' && !S.workout && (S.mode==='learn'||S.done||S.graded)) ? 'flex' : 'none';
  $('sbBtnsBelow').style.display = (S.sandbox && !treeOpenNow) ? 'flex' : 'none';
  $('prevPlyBtn').disabled=S.ply<=0;
  $('nextPlyBtn').disabled=S.ply>=S.line.moves.length;
  if($('learnBranchBtn')){
    const showLb = S.mode==='learn' && !S.sandbox && S.line.bp>0;
    $('learnBranchBtn').style.display = showLb ? '' : 'none';
    if(showLb) $('learnBranchBtn').textContent = 'Branch m'+(Math.floor(S.line.bp/2)+1);
  }

  let mv='';
  const woCur = S.workout && !S.workout.over ? S.workout : null;
  if(woCur && (woCur.kind === 'transpose' || (woCur.kind === 'warmup' && woCur.cur && woCur.cur.stageKind === 'transpose' && Array.isArray(woCur.playedAltSans)))){
    if(woCur.cfg && woCur.cfg.cold){
      mv = '<span class="wo-alt-chip">Cold board · alternate move order</span>';
    } else {
      (woCur.playedAltSans || []).forEach((s, k) => {
        if(k % 2 === 0) mv += '<span class="num">' + (k / 2 + 1) + '.</span>';
        mv += '<span class="mv' + (k === woCur.playedAltSans.length - 1 ? ' cur' : '') + '">' + escHtml(s) + '</span>';
      });
    }
    $('moves').innerHTML = mv || '<span class="num">Transposing...</span>';
  } else {
    const showAll = !S.sandbox && S.mode!=='blitz' && (!woCur || woCur.kind==='planquiz') && (S.mode==='learn'||S.done||S.graded||(woCur&&woCur.kind==='planquiz'));
    const maxWoPly = (woCur && woCur.kind === 'shadow' && woCur.cur && !woCur.shadowRevealed) ? (woCur.cur.startPly || 0) : S.ply;
    const baseSans = (S.sandbox && S.sbPrefix) ? S.sbPrefix : S.line.sans;
    baseSans.forEach((s,k)=>{
      if(S.sandbox && k>=S.sbBasePly) return;
      if(!S.sandbox && !showAll && k>=maxWoPly) return;
      if(k%2===0) mv+='<span class="num">'+(k/2+1)+'.</span>';
      const c = S.sandbox ? ((S.sbPly===0 && k===S.sbBasePly-1)?'cur':'') : ((k===S.ply-1&&S.done)?'cur':((k===S.ply&&!S.done&&!(woCur&&woCur.kind==='shadow'))?'cur':(k>=S.ply?'fut':'')));
      mv+='<span class="mv '+c+'" data-k="'+k+'">'+escHtml(s)+'</span>';
    });
    if(S.sandbox && S.sbHist.length){
      mv+='<span class="num">|</span>';
      S.sbHist.forEach((item,j)=>{
        const ply=S.sbBasePly+j;
        if(ply%2===0) mv+='<span class="num">'+(ply/2+1)+'.</span>';
        else if(j===0) mv+='<span class="num">'+(Math.floor(ply/2)+1)+'...</span>';
        const sc = j===S.sbPly-1 ? 'cur' : (j>=S.sbPly ? 'fut' : '');
        mv+='<span class="mv sb-mv '+sc+'" data-sb="'+j+'">'+escHtml(item.san)+'</span>';
      });
    } else if(!S.sandbox && !showAll && maxWoPly<S.line.sans.length){
      mv+='<span class="mv fut">…</span>';
    }
    $('moves').innerHTML=mv||'<span class="num">Moves appear here</span>';
  }

  renderBookExplorer();

  const idea=$('idea');
  if(S.workout && S.workout.over){
    idea.style.display='block';
    idea.innerHTML = workoutFinishCard();
    wireWorkoutFinishHandlers(idea);
  } else if(S.workout && S.workout.kind === 'planquiz' && S.workout.cur && S.workout.cur.pqMode === 'struct'){
    idea.style.display='block';
    idea.innerHTML = renderPlanQuizStructCard(S.workout);
    idea.querySelectorAll('[data-pq-choice]').forEach(btn => {
      btn.onclick = () => { if(typeof attemptPlanQuizStruct === 'function') attemptPlanQuizStruct(+btn.dataset.pqChoice); };
    });
  } else if(S.workout){
    idea.style.display='none';
  } else if(!S.sandbox && S.mode!=='blitz' && (S.done||S.graded||S.mode==='learn')){
    idea.style.display='block';
    const p=S.line.p;
    const fen = toFEN(S.pos, S.ply);
    const licUrl = (typeof buildLichessAnalysisUrl === 'function')
      ? buildLichessAnalysisUrl(fen, S.line.side)
      : ('https://lichess.org/analysis/standard/'+fen.replace(/ /g,'_')+'?color='+(S.line.side==='w'?'white':'black'));
    const curNote = NOTES[S.line.id] || '';
    const _rawTier = tierOf(S.line);
    const _hasTier = (typeof hasOwn === 'function') ? hasOwn(TIER_LBL, _rawTier) : Object.prototype.hasOwnProperty.call(TIER_LBL, _rawTier);
    const _safeTier = _hasTier ? _rawTier : (S.line.k === 'p' ? 'trap' : 'core');
    const head = `<div class="idea-head">
      <div class="idea-tags">
        <span class="pill">${escHtml(KIND[S.line.k] || KIND[''] || '')}</span>
        <button class="pill tier-pill t-${escHtml(_safeTier)}" id="tierBtn" title="Tap to change this line's tier for ${escHtml(currentProfile().name)}">${escHtml(TIER_LBL[_safeTier])}</button>
        ${p?`<span class="pill st">📐 ${escHtml(p.st)}</span>`:''}
        ${S.line.custom?`<span class="pill" style="color:var(--acc)">★ Added</span>`:''}
      </div>
      <div class="idea-toggles">
        <button class="tog ${S.showArrows?'on':''}" id="togArrows">🎯 Arrows</button>
        <button class="tog ${S.recallMode?'on':''}" id="togRecall">🧠 Recall</button>
        ${S.line.custom?'<button class="del-cust" id="delCustBtn">🗑 Delete</button>':''}
      </div>
    </div>`;
    const finishCardHtml = buildFinishCardHtml();
    if(S.recallMode && S.mode==='drill' && S.showPlans && !S.planRevealed){
      idea.innerHTML = head + finishCardHtml + `<div class="recall-box">
        <p><b>Active Plan Recall:</b> Before revealing, what is your main <b>pawn break</b>, <b>piece route</b>, or <b>target</b> from this position?</p>
        <button id="revealPlanBtn">👁 Reveal Gameplan</button>
      </div>`;
      $('revealPlanBtn').onclick=()=>{ S.planRevealed=true; render(); };
    } else if(S.mode==='drill' && (S.planCollapsed || !S.showPlans) && !S.planOpen){
      idea.innerHTML = head + finishCardHtml +
        (finishCardHtml ? '' : `<div class="recap"><b>Recap:</b> ${escHtml(S.line.i || 'No recap note yet.')}</div>`) +
        `<button class="ext-btn" id="openPlanBtn" style="width:100%">📐 Show plan, notes & tools</button>`;
      $('openPlanBtn').onclick=()=>{ S.planOpen=true; render(); };
    } else {
      idea.innerHTML = head + finishCardHtml +
        (finishCardHtml ? '' : `<div class="recap"><b>Opening Recap:</b> ${escHtml(S.line.i || 'No recap note yet.')}</div>`) +
        buildWrongMovesHtml(S.line, r) +
        (p ? `<div class="bp-grid">
          <div class="bp-item"><span class="bp-lbl goal">🎯 Structure &amp; Goal</span>${escHtml(p.g)}</div>
          <div class="bp-item"><span class="bp-lbl brk">♟️ Key Pawn Breaks</span>${escHtml(p.b)}</div>
          <div class="bp-item"><span class="bp-lbl rte">♞ Piece Routes &amp; Targets</span>${escHtml(p.r)}</div>
          <div class="bp-item"><span class="bp-lbl wat">⚠️ Watch Out For</span>${escHtml(p.w)}</div>
        </div>
        <div class="legend"><span>🟢 Pawn break</span><span>🔵 Piece route</span><span>🔴 Target square</span></div>` : ((S.planOpen || S.mode === 'learn') ? (() => {
          const fb = (typeof synthesizeFallbackPlan === 'function') ? synthesizeFallbackPlan(S.line) : null;
          return `<div class="recap" style="color:var(--mute)">No structure blueprint recorded yet - see the recap above.</div>` +
            (fb ? `<div class="bp-grid" style="margin-top:6px">
              <div class="bp-item"><span class="bp-lbl goal">🎯 Auto-derived Goal</span>${escHtml(fb.g || '')}</div>
              <div class="bp-item"><span class="bp-lbl brk">♟️ Pawn Breaks</span>${escHtml(fb.b || '')}</div>
              <div class="bp-item"><span class="bp-lbl rte">♞ Piece Routes</span>${escHtml(fb.r || '')}</div>
              <div class="bp-item"><span class="bp-lbl wat">⚠️ Watch Out For</span>${escHtml(fb.w || '')}</div>
            </div>
            <div class="legend"><span>Auto-derived summary (read-only)</span></div>` : '');
        })() : '')) +
        `<div class="scratch-box">
          <div class="scratch-hd"><span>📝 My Scratchpad (saved offline)</span><span id="scratchSaved" style="color:var(--ok)"></span></div>
          <textarea id="scratchTa" placeholder="Jot mnemonics, traps to remember, or 'check with Stockfish later'..."></textarea>
        </div>` +
        `<div class="ext-row">
          <button class="ext-btn sb" id="openSbBtn">🧪 Play Out Offline (Sandbox)</button>
          <a class="ext-btn lic" href="${escHtml(licUrl)}" target="_blank" rel="noopener noreferrer">⚔️ Lichess Analysis</a>
          <button class="ext-btn" id="copyFenBtn">📋 Copy FEN</button>
        </div>`;
      idea.querySelectorAll('.wm-item').forEach(el=>{
        el.onclick=()=>openLineInLearn(S.line, +el.dataset.wply);
      });
      if($('clearWmBtn')) $('clearWmBtn').onclick=()=>{
        if(ST[S.line.id]){ delete ST[S.line.id].wm; delete ST[S.line.id].pm; save(); }
        if(S.line && S.line.keys){
          const wantTurn = S.line.side==='w' ? 0 : 1;
          for(let k=wantTurn; k<S.line.sans.length; k+=2) delete POS_ERR[S.line.keys[k]];
          savePosErr();
        }
        render();
      };
      const ta=$('scratchTa');
      ta.value=curNote;
      ta.oninput=()=>{
        const v=ta.value;
        if(v.trim()) NOTES[S.line.id]=v; else delete NOTES[S.line.id];
        saveNotes();
        if($('scratchSaved')) $('scratchSaved').textContent='Saved ✓';
      };
      $('openSbBtn').onclick=()=>enterSandbox();
      $('copyFenBtn').onclick=async()=>{
        let ok=false;
        try{ if(navigator.clipboard && window.isSecureContext){ await navigator.clipboard.writeText(fen); ok=true; } }catch(e){}
        if(!ok) ok=execCopyTextarea(fen);
        $('copyFenBtn').textContent=ok?'✅ Copied!':'Copy failed';
        setTimeout(()=>{if($('copyFenBtn'))$('copyFenBtn').textContent='📋 Copy FEN';},1400);
      };
    }
    wireFinishCardHandlers(idea);
    $('togArrows').onclick=()=>{ S.showArrows=!S.showArrows; savePrefs(); render(); };
    if($('tierBtn')) $('tierBtn').onclick=()=>{
      const cur=tierOf(S.line), order=S.line.k==='p'?['extra','trap','off']:['core','extra','trap','off'];
      const idx=order.indexOf(cur);
      const nx = idx<0 ? order[0] : order[(idx+1)%order.length];
      if(!setLineTier(S.line, nx) && nx==='core') setLineTier(S.line, 'extra');
      render();
    };
    $('togRecall').onclick=()=>{ S.recallMode=!S.recallMode; savePrefs(); if(!S.recallMode) S.planRevealed=true; render(); };
    if($('delCustBtn')) $('delCustBtn').onclick=async()=>{
      const delId = S.line.id;
      if(!confirm('Delete custom line "'+S.line.n+'"?')) return;
      const inBase = DATA.some(g=>g.lines.some(l=>l.id===delId));
      PATCHES.added = (PATCHES.added||[]).filter(x=>x.id!==delId);
      if(PATCHES.updated) delete PATCHES.updated[delId];
      if(PROFILE_TIERS && PROFILE_TIERS[delId]){ delete PROFILE_TIERS[delId]; saveProfileTiers(); }
      if(inBase && !PATCHES.removed.includes(delId)) PATCHES.removed.push(delId);
      reconcilePatchesAgainstData(); savePatches(); rebuildRepertoire(); refreshDailySnap();
      await persistRepertoireToDisk();
      S.sel='random'; S._learnPinnedSel=false; buildTabs(); buildStructSel(); buildSel(); setMsg('Deleted line.',''); startLine(true);
    };
  } else {
    idea.style.display='none';
  }

  const tbNow=TABS[S.tab], isDueTb=!!(tbNow && tbNow.isDueTab);
  const baseLines=isDueTb ? ALL.filter(isQueueLine) : tabLines(S.tab);
  const now=Date.now();
  const dueRevCnt=baseLines.filter(l=>!isNew(l)&&isDue(l,now)).length;
  const newCnt=baseLines.filter(l=>isNew(l)).length;
  const mastered=baseLines.filter(l=>isMastered(l)).length;
  const retryTxt = S.retryQ.length ? ` · <span class="rbadge">Retry: ${S.retryQ.length}</span>` : '';
  const newTxt = newCnt ? ` · New: <b>${newCnt}</b>` : '';
  $('stats').innerHTML='<span>Due: <b>'+dueRevCnt+'</b>'+newTxt+' · Mastered (≥3d): <b>'+mastered+'/'+baseLines.length+'</b>'+retryTxt+'</span><button id="reset">reset SRS</button>';
  $('reset').onclick=()=>resetAllSrsData();
}

function buildTabs(){
  const now=Date.now();
  const capRem=Math.max(0, effectiveNewCap()-getNewToday());
  let seenInactive=false;
  $('tabs').innerHTML=TABS.map((t,k)=>{
    const div=(t.inactive && !seenInactive)?'<span class="tab-div" aria-hidden="true"></span>':'';
    if(t.inactive) seenInactive=true;
    const L=t.isDueTab ? ALL.filter(l=>isQueueLine(l)&&isDue(l,now)&&passStruct(l)) : filtLines(k);
    let due=L.filter(l=>!isNew(l)&&isDue(l,now)).length;
    if(t.isDueTab) due = dailyProgress().left;
    const badge=(!t.inactive && due>0)?'<span class="badge">'+due+'</span>':'';
    return div+'<button class="tab'+(k===S.tab?' on':'')+(t.inactive?' inactive':'')+(!t.isDueTab&&!L.length?' empty':'')+'" data-t="'+k+'">'+escHtml(t.name)+badge+'</button>';
  }).join('');
}
function buildStructSel(){
  const base = rawTabLines(S.tab).filter(passType);
  const pool = base.length ? base : TABS[S.tab].lines;
  const map = Object.create(null);
  pool.forEach(l=>{
    const st = (l && l.p && typeof l.p.st === 'string') ? l.p.st.trim() : '';
    if(st) map[st] = (map[st] || 0) + 1;
  });
  const keys = Object.keys(map).sort();
  if(S.struct !== 'all' && !map[S.struct]) S.struct = 'all';
  $('structSel').innerHTML='<option value="all">📐 All structures</option>'+
    keys.map(k=>`<option value="${escHtml(k)}">${escHtml(k)} (${map[k]})</option>`).join('');
  $('structSel').value = S.struct;
}
function buildSel(){
  const lines=tabLines(S.tab), now=Date.now();
  const dueCnt=lines.filter(l=>!isNew(l)&&isDue(l,now)).length;
  const newCnt=lines.filter(l=>isNew(l)).length;
  const showGrp = TABS[S.tab].isDueTab || S.tab===TABS.length-1;
  $('lineSel').innerHTML='<option value="random">🎲 SRS Queue ('+dueCnt+' due'+(newCnt?' · '+newCnt+' new':'')+')</option>'+
    lines.map(l=>'<option value="'+escHtml(l.id)+'">'+fmtDue(l,now)+' · '+tag(l)+escHtml((showGrp?l.group+': ':'')+l.n)+'</option>').join('');
  $('lineSel').value=lines.some(l=>l.id===S.sel)?S.sel:'random';
  if($('lineSel').value==='random') S.sel='random';
}
function buildFilt(){
  document.querySelectorAll('#filt button').forEach(x=>x.classList.toggle('on',x.dataset.f===S.filt));
}
function openLineInLearn(l, targetPly){
  penalizeIfDirty(); exitSpotDrill(); cancelBlitzRun(); exitSandbox(true); if(typeof exitWorkout==='function') exitWorkout(true); if(typeof exitRivalryAndLockInModes==='function') exitRivalryAndLockInModes();
  closeOverlayPanelsForPlay();
  if(!S.activeGids.includes(l.gid) && !S.showAllTabs){ S.showAllTabs=true; savePrefs(); rebuildRepertoire(); }
  if(S.subtreeFilter && !passSubtree(l)){
    clearSubtreeFilter();
    if(window.__syncFilterBtn) window.__syncFilterBtn();
  }
  if(!passF(l)){ S.filt='all'; S.struct='all'; savePrefs(); buildFilt(); }
  S.tab = tabIndexForGid(l.gid);
  const keepRandom = (S.sel === 'random') || !!S._learnPinnedSel;
  S.sel=l.id; S._learnPinnedSel=keepRandom; S.mode='learn';
  document.querySelectorAll('#modeSeg button').forEach(x=>{
    x.classList.toggle('on', x.dataset.mode==='learn');
    x.classList.remove('blitz-on');
  });
  buildTabs(); buildStructSel(); buildSel(); setMsg('',''); startLine(true);
  jumpToPly(targetPly!==undefined ? targetPly : l.moves.length);
  if($('title') && typeof $('title').scrollIntoView === 'function') $('title').scrollIntoView({behavior:'smooth',block:'start'});
}


// ======================= SEARCH =======================
const nm=s=>s.replace(/^\d+\.+/,'').replace(/[+#!?x]/g,'').toLowerCase();
const SQ_RE=/^[a-h][1-8]$/;
function tokMatch(a,t,isLast){
  if(a===t) return 0;
  if(t.length>=2&&a.startsWith(t)) return 1;
  if(isLast&&a.startsWith(t)) return 1;
  if(SQ_RE.test(t)&&a.endsWith(t)) return 2;
  return -1;
}
function matchSeq(ns,toks){
  const m=toks.length, n=ns.length;
  if(!m||m>n) return null;
  let bestContig=null;
  for(let s=0;s<=n-m;s++){
    let pen=0, ok=true;
    for(let j=0;j<m;j++){
      const c=tokMatch(ns[s+j],toks[j],j===m-1);
      if(c<0){ok=false;break;}
      pen+=c;
    }
    if(ok){
      const hits=[]; for(let j=0;j<m;j++) hits.push(s+j);
      const cand={hits,skips:0,pen,start:s};
      if(!bestContig || (cand.start===0 && bestContig.start>0) || ((cand.start===0)===(bestContig.start===0) && cand.pen<bestContig.pen)){
        bestContig=cand;
        if(cand.start===0&&cand.pen===0) return bestContig;
      }
    }
  }
  if(bestContig) return bestContig;
  const MAX_GAP=4, MAX_TOTAL_SKIPS=Math.max(4,m);
  let best=null;
  for(let s=0;s<n;s++){
    const c0=tokMatch(ns[s],toks[0],m===1);
    if(c0<0) continue;
    const hits=[s]; let pos=s, skips=0, pen=c0, ok=true;
    for(let j=1;j<m;j++){
      let found=-1, bestC=99;
      for(let k=pos+1;k<Math.min(n,pos+1+MAX_GAP+1);k++){
        const c=tokMatch(ns[k],toks[j],j===m-1);
        if(c>=0){found=k;bestC=c;break;}
      }
      if(found<0){ok=false;break;}
      skips+=(found-pos-1);
      if(skips>MAX_TOTAL_SKIPS){ok=false;break;}
      pen+=bestC; hits.push(found); pos=found;
    }
    if(ok){
      const cand={hits,skips,pen,start:s};
      if(!best||cand.skips<best.skips||(cand.skips===best.skips&&(cand.start<best.start||(cand.start===best.start&&cand.pen<best.pen)))){
        best=cand;
      }
    }
  }
  return best;
}
function searchLines(q){
  q=q.trim(); if(!q) return [];
  const toks=q.split(/[\s,]+/).map(nm).filter(Boolean);
  const words=q.toLowerCase().split(/\s+/).filter(Boolean), out=[];
  ALL.forEach(l=>{
    if(!l.ns) l.ns=l.sans.map(nm);
    const m=toks.length?matchSeq(l.ns,toks):null;
    const txt=(l.group+' '+l.n+' '+(l.p?l.p.st:'')+' '+(NOTES[l.id]||'')).toLowerCase();
    const nameHit=words.every(w=>txt.includes(w));
    if(!m&&!nameHit) return;
    let score=10;
    if(m) score=(m.skips===0?(m.start===0?0:1):(2+m.skips*0.25))+m.pen*0.01;
    out.push({l,m,score});
  });
  out.sort((a,b)=>(isActiveLine(b.l)-isActiveLine(a.l))||a.score-b.score||((a.m?a.m.start:999)-(b.m?b.m.start:999))||a.l.sans.length-b.l.sans.length);
  return out;
}
function snip(r){
  const s=r.l.sans, hits=r.m?r.m.hits:null, hitSet=hits?new Set(hits):null;
  const from=hits?Math.max(0,hits[0]-3):0;
  const to=hits?Math.min(s.length,hits[hits.length-1]+4):Math.min(s.length,8);
  let h=from>0?'… ':'';
  for(let k=from;k<to;k++){
    if(k%2===0) h+=(k/2+1)+'.'; else if(k===from) h+=((k-1)/2+1)+'...';
    const mv=escHtml(s[k]);
    h+=(hitSet&&hitSet.has(k)?'<b>'+mv+'</b>':mv)+' ';
  }
  return h+(to<s.length?'…':'');
}
let RES=[];
function renderResults(){
  const q=$('q').value, box=$('results');
  if(!q.trim()){box.style.display='none';box.innerHTML='';RES=[];return;}
  RES=searchLines(q); box.style.display='block';
  if(!RES.length){box.innerHTML='<div class="none">No lines found. Try moves like <b>e4 c6 f3</b>, a name like <b>Potter</b>, or a structure like <b>Carlsbad</b>.</div>';return;}
  box.innerHTML='<div class="none">'+RES.length+' line'+(RES.length>1?'s':'')+' found · tap one to open it</div>'+
    RES.slice(0,40).map((r,k)=>'<div class="res" data-k="'+k+'"><div class="rn"><span>'+tag(r.l)+(r.l.side==='w'?'♙ ':'♟ ')+escHtml(r.l.group)+' · '+escHtml(r.l.n)+'</span>'+(r.l.p?'<span class="rst">'+escHtml(r.l.p.st)+'</span>':'')+'</div><div class="rm">'+snip(r)+'</div></div>').join('');
}

function lastBakKey(){ return pKey('lastBak'); }
function markBackupDone(){
  const ts = Date.now();
  if(typeof saveLastBackupTs === 'function'){
    saveLastBackupTs(ts);
  } else {
    try{ localStorage.setItem(lastBakKey(), String(ts)); }catch(e){}
  }
  scheduleNativeMirror();
  updateBackupStatus();
}
function updateBackupStatus(){
  const el = $('bakStatus');
  if(!el) return;
  let ts = 0;
  if(typeof pendingLastBakByProfile !== 'undefined' && pendingLastBakByProfile && pendingLastBakByProfile.has(PROFILE_ID)){
    ts = +(pendingLastBakByProfile.get(PROFILE_ID) || 0);
  }
  if(!ts){
    try{ ts = +(localStorage.getItem(lastBakKey()) || 0); }catch(e){}
  }
  const isOverdue = !ts || Math.floor((Date.now() - ts) / DAY) >= 7;
  const bakTabBtn = (typeof document !== 'undefined' && document.querySelector) ? document.querySelector('.tb-tabs button[data-dr="bak"]') : null;
  if(bakTabBtn && bakTabBtn.classList) bakTabBtn.classList.toggle('bak-due', isOverdue);
  const span = el.querySelector('span');
  if(!ts){
    el.classList.add('warn');
    if(span) span.textContent = '⚠️ Not backed up yet — export a backup so uninstalling never wipes your SRS';
    return;
  }
  const days = Math.floor((Date.now() - ts) / DAY);
  if(days >= 7){
    el.classList.add('warn');
    if(span) span.textContent = `⚠️ Last backup ${days} days ago`;
  } else {
    el.classList.remove('warn');
    if(span) span.textContent = days === 0 ? '💾 Backed up today' : `💾 Last backup ${days}d ago`;
  }
}


// ======================= STUDY TIME TRACKER =======================
// v13: the study day rolls over at 4 AM, so a late session isn't split across two days

function formatStudyDur(sec){
  sec = Math.max(0, Math.floor(sec || 0));
  if(sec < 60) return sec + 's';
  const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60);
  if(h > 0) return h + 'h ' + m + 'm';
  return m + 'm';
}
function renderStudyTime(){
  const el = $('timeStat');
  if(!el) return;
  const todaySec = (STUDY_TIME.days && STUDY_TIME.days[localDayKey()]) || 0;
  const sessDone = (S && S.sessionStats && S.sessionStats.done) || 0;
  const sessExtra = sessDone > 0 ? (' (' + sessDone + ' line' + (sessDone===1?'':'s') + ')') : '';
  el.innerHTML = '<span>⏱ Today: <b>' + formatStudyDur(todaySec) + '</b> · Session: <b>' + formatStudyDur(sessionSec) + sessExtra + '</b> · Total: <b>' + formatStudyDur(STUDY_TIME.totalSec) + '</b></span>';
}

// ======================= v28: DAILY FINISH LINE, ACTIVE MIX & LICHESS CHECKER =======================
function renderDailyBar(){
  const bar = $('dailyBar'); if(!bar) return;
  if(S.lockIn && S.lockIn.active && !S.sandbox && S.mode !== 'blitz'){
    const li = S.lockIn;
    const total = Array.isArray(li.queue) ? li.queue.length : 0;
    const results = Array.isArray(li.results) ? li.results : [];
    const doneCnt = results.filter(Boolean).length;
    const idx = Math.max(0, Math.min(Math.max(0, total - 1), li.idx || 0));
    let pips = '';
    for(let i = 0; i < total; i++){
      const rItem = results[i];
      const cls = rItem ? (rItem.ok ? 'or-pip done' : 'or-pip slip') : (i === idx ? 'or-pip cur' : 'or-pip');
      pips += '<span class="' + cls + '"></span>';
    }
    bar.style.display = 'block';
    bar.innerHTML = '<div class="db-top"><span class="db-lead"><b>Lock-In:</b> Pip ' + (idx + 1) + '/' + total + '</span>' +
      '<span class="db-right"><span class="or-pips-slot" role="progressbar" aria-label="5-Pip Lock-In progress" aria-valuemin="0" aria-valuemax="' + total + '" aria-valuenow="' + doneCnt + '">' + pips + '</span>' +
      '<button id="dbExitPipBtn" type="button">✕ Exit</button></span></div>';
    if($('dbExitPipBtn')) $('dbExitPipBtn').onclick = () => { if(typeof exitFivePipLockIn === 'function') exitFivePipLockIn(); };
    return;
  }
  const tb = TABS[S.tab];
  if(!tb || S.sandbox || S.mode==='blitz' || S.workout){ bar.style.display='none'; return; }
  if(!tb.isDueTab){
    const localCap = tabLocalNewCap(S.tab);
    const showBoost = !S.workout && !S.spotDrill && S.mode==='drill' && S.sel==='random' && tabLines(S.tab).some(isNew) && getNewToday() >= localCap;
    if(!showBoost){ bar.style.display='none'; return; }
    bar.style.display='block';
    bar.innerHTML = `<div class="db-done db-cap"><span>Daily new cap (${getNewToday()}/${localCap}) reached · practicing learned</span><button id="dbMoreNewBtn">+3 new today</button></div>`;
    const mb = $('dbMoreNewBtn');
    if(mb) mb.onclick = () => { penalizeIfDirty(); addTodayNewBonus(3); showToast('Unlocked +3 new lines for today'); buildTabs(); buildSel(); startLine(true); };
    return;
  }
  bar.style.display='block';
  const nowBar = Date.now();
  const dk = localDayKey(new Date(nowBar)), p = dailyProgress(nowBar);
  const tSec = todaySec(), bSec = budgetSec();
  const timeDone = tSec >= bSec;
  const pct = (p.target && !timeDone) ? Math.min(100, Math.round(100 * p.done / p.target)) : 100;
  const estMin = Math.max(1, Math.ceil((p.estSec || (p.left * effLineSec())) / 60));
  const dayStart = studyDayStart(nowBar);
  const dayEnd = (typeof nextStudyDayStart === 'function') ? nextStudyDayStart(nowBar) : Infinity;
  const drilled = new Set((REVLOG || []).filter(e => e && e.ts >= dayStart && e.ts < dayEnd && !e.abandoned).map(e => e.id)).size;
  const countTxt = drilled > p.done
    ? `${p.done}/${p.target} locked in · ${drilled} drilled`
    : `${p.done}/${p.target} lines`;
  const curSt = activeStreak();
  const streakTxt = curSt ? (' · 🔥 ' + curSt + 'd') : '';
  const leadTxt = p.left === 0
    ? `✓ ${countTxt}`
    : (timeDone ? `✓ ${S.budgetMin}m goal hit · ${countTxt}` : `${countTxt} · ~${estMin} min left`);
  let html = `<div class="db-top"><span class="db-lead"><b>Today:</b> ${leadTxt}${streakTxt}</span><span class="db-right"><span class="db-prog" aria-hidden="true"><span class="db-fill" style="width:${pct}%"></span></span><span class="db-time">⏱ ${Math.floor(tSec/60)}/${S.budgetMin}m</span></span></div>`;
  if(p.rolled){
    const parts=[];
    if(p.rolledRev) parts.push(p.rolledRev+' lower-priority review'+(p.rolledRev>1?'s':''));
    if(p.rolledLearn) parts.push(p.rolledLearn+' extra learning line'+(p.rolledLearn>1?'s':''));
    const txt = parts.length ? parts.join(' + ') : (p.rolled+' lower-priority line'+(p.rolled>1?'s':''));
    html += `<div class="db-note">${txt} wait${p.rolled>1?'':'s'} for later so today stays focused.</div>`;
  }
  let dbPrepSide = '';
  if(DAILY_STAT.bypassDay !== dk){
    if(p.left === 0 || timeDone){
      const leechDeck = (typeof mineCramDeck === 'function') ? mineCramDeck('leech', nowBar) : null;
      const stuckCnt = Array.isArray(leechDeck)
        ? leechDeck.length
        : ALL.filter(l => isQueueLine(l) && (recOf(l).leech === 1 || (recOf(l).lapses || 0) >= 4)).length;
      let actionBtnHtml = '';
      if(stuckCnt >= 1){
        actionBtnHtml = `<button id="dbRescueBtn" type="button">⚡ Rescue ${stuckCnt} stuck</button>`;
      } else if(typeof computeColorReadiness === 'function'){
        const rd = computeColorReadiness(nowBar);
        if(rd && (rd.recommendedSide === 'w' || rd.recommendedSide === 'b')){
          dbPrepSide = rd.recommendedSide;
          actionBtnHtml = `<button id="dbPrepBtn" type="button">${dbPrepSide === 'b' ? '♟ Prep Black 90s' : '♙ Prep White 90s'}</button>`;
        }
      }
      if(p.left === 0){
        const rcpt = (typeof computeDailyReceipt === 'function')
          ? computeDailyReceipt(nowBar, p)
          : { text: '✓ Today\'s lines done!' };
        html += `<div class="db-done"><span class="db-rcpt">${escHtml(rcpt.text)}</span>${actionBtnHtml}<button id="dbKeepBtn">Keep Practicing</button></div>`;
      } else {
        html += `<div class="db-done"><span>⏱ ${S.budgetMin} min done — extra reps are bonus!</span>${actionBtnHtml}<button id="dbKeepBtn">Keep Going</button></div>`;
      }
    }
  }
  bar.innerHTML = html;
  const rb = $('dbRescueBtn');
  if(rb) rb.onclick = () => {
    const launchedCram = (typeof startWorkout === 'function') && !!startWorkout('cram', { sub: 'leech' });
    if(launchedCram){
      closeOverlayPanelsForPlay({ skipRender: true });
      if(typeof syncDrillPauseState === 'function') syncDrillPauseState();
      return;
    }
    if(typeof toggleSpotDrill === 'function'){
      toggleSpotDrill(true, 'all');
      if(S.spotDrill){
        closeOverlayPanelsForPlay({ skipRender: true });
        if(typeof syncDrillPauseState === 'function') syncDrillPauseState();
      }
    }
  };
  const pb = $('dbPrepBtn');
  if(pb && dbPrepSide) pb.onclick = () => {
    if(typeof unlockAudioCtx === 'function') unlockAudioCtx();
    const ok = (typeof startWorkout === 'function') && !!startWorkout('colorprep', { side: dbPrepSide });
    if(ok){
      closeOverlayPanelsForPlay({ skipRender: true });
      if(typeof syncDrillPauseState === 'function') syncDrillPauseState();
    } else {
      openWorkoutSheet('No active ' + (dbPrepSide === 'b' ? 'Black' : 'White') + ' lines available for Color Prep yet.');
    }
  };
  const kb = $('dbKeepBtn');
  if(kb) kb.onclick = () => { DAILY_STAT.bypassDay = dk; saveDailyStat(); buildTabs(); renderDailyBar(); if(!S.workout && !S.spotDrill && S.mode==='drill' && S.sel==='random' && !S.done && S.mistakes===0 && !S.usedHint && S.ply<=firstUserPlyOf()) startLine(true); };
}

function renderActiveMixChips(){
  const box = $('activeMixBox'); if(!box) return;
  const allG = allGroups();
  const { conflicts, conflictGids } = findActiveConflicts();
  const chipHtml = g => {
    const on = S.activeGids && S.activeGids.includes(g.id);
    const foc = on && Array.isArray(S.focusGids) && S.focusGids.includes(g.id);
    const cf = on && conflictGids.has(g.id) ? ' conflict' : '';
    const star = foc ? '<span class="chip-star">★</span>' : '';
    return `<button class="act-chip ${on?'on':''}${cf}" data-act-gid="${escHtml(g.id)}"${foc?' title="Focused opening (2:1 new-line priority)"':''}>${star}${escHtml(g.name)}</button>`;
  };
  const whiteG = allG.filter(g=>g.side==='w'), blackG = allG.filter(g=>g.side==='b');
  const warnHtml = conflicts.length
    ? '<div class="act-warn">⚠️ <b>Conflict in active profile:</b> '+conflicts.slice(0,3).map(c=>{
        const mv=Math.floor(c.ply/2)+1+(c.ply%2?'...':'.');
        return escHtml(c.a.group)+' ('+mv+' '+escHtml(c.sanA)+') vs '+escHtml(c.b.group)+' ('+mv+' '+escHtml(c.sanB)+')';
      }).join(' · ')+(conflicts.length>3?' (+'+(conflicts.length-3)+' more)':'')+'</div>'
    : '';
  const naraMeta = (typeof PROFILE_PRESET_META !== 'undefined' && PROFILE_PRESET_META && PROFILE_PRESET_META.nara) || null;
  const yattaMeta = (typeof PROFILE_PRESET_META !== 'undefined' && PROFILE_PRESET_META && PROFILE_PRESET_META.yatta) || null;
  const starterMeta = (typeof PROFILE_PRESET_META !== 'undefined' && PROFILE_PRESET_META && PROFILE_PRESET_META.yatta_starter) || null;
  const naraLbl = (naraMeta && (naraMeta.label || naraMeta.shortLabel)) || '♞ Nara (Scotch+Dragon)';
  const yattaLbl = (yattaMeta && (yattaMeta.label || yattaMeta.shortLabel)) || '🐉 Yatta (Italian+Dragon)';
  const starterLbl = (starterMeta && (starterMeta.shortLabel || starterMeta.label)) || '🐉 Starter';
  box.innerHTML = `<div class="act-mix-hd"><span>Active Openings (${escHtml(currentProfile().name)})</span><span>${S.activeGids.length}/${allG.length}</span></div>` +
    `<div class="act-presets">` +
      `<button class="act-pre" data-pre="nara">${escHtml(naraLbl)}</button>` +
      `<button class="act-pre" data-pre="yatta">${escHtml(yattaLbl)}</button>` +
      `<button type="button" class="act-pre" data-pre="yatta_starter">${escHtml(starterLbl)}</button>` +
      `<button type="button" class="act-pre" data-pre="round_yatta">+ e4/e5 &amp; Reti</button>` +
      `<button class="act-pre" data-pre="all">All</button>` +
      `<button class="act-pre" id="mixCustomizeBtn" style="color:var(--acc);border-color:rgba(227,168,87,.5)">✏️ Pick Core &amp; Sidelines</button>` +
    `</div>` + warnHtml +
    `<div class="act-grp-lbl">♙ As White</div><div class="act-chips">${whiteG.map(chipHtml).join('')}</div>` +
    `<div class="act-grp-lbl">♟ As Black</div><div class="act-chips">${blackG.map(chipHtml).join('')}</div>` +
    `<div class="act-new">` +
      `<input id="newGrpName" placeholder="+ New opening tab..." maxlength="28">` +
      `<select id="newGrpSide"><option value="w">♙ White</option><option value="b">♟ Black</option></select>` +
      `<button id="newGrpAddBtn">+ Add</button>` +
    `</div>`;
  const applyChange = () => {
    penalizeIfDirty();
    if(typeof cancelBlitzRun === 'function') cancelBlitzRun();
    if(typeof exitSpotDrill === 'function') exitSpotDrill();
    if(typeof exitWorkout === 'function') exitWorkout(true);
    if(typeof exitRivalryAndLockInModes === 'function') exitRivalryAndLockInModes();
    S.retryQ = []; S.retryQueuedAt = {}; S.retryPly = {}; S.retryLeft = {}; S.spotOnly.clear(); S.treePath = []; S.subtreeFilter = null;
    S.treeView = 'tree'; S.treeContrast = null; S.lesson = null;
    if(typeof clearTreePreviewState === 'function') clearTreePreviewState();
    savePrefs(); rebuildRepertoire();
    if(typeof seedPosM === 'function') seedPosM();
    if(GAME_SCAN && typeof recomputeGameScan === 'function') recomputeGameScan();
    refreshDailySnap(); renderActiveMixChips(); buildTabs(); buildStructSel(); buildSel();
    if($('treePanel') && $('treePanel').style.display !== 'none' && typeof renderTreePanel === 'function'){
      renderTreePanel();
      if(window.__syncTreeBoard) window.__syncTreeBoard();
    }
    if($('gmOut') && $('gmOut').style.display !== 'none') refreshGameScanAfterChange();
    const tbNow = TABS[S.tab];
    const isDueTab = !!(tbNow && tbNow.isDueTab);
    const isMixTab = !!(tbNow && !tbNow.isDueTab && !tbNow.gid && S.tab === TABS.length - 1);
    if(isDueTab || isMixTab || !S.line || !tabLines(S.tab).some(l => l.id === S.line.id)) startLine(true); else render();
  };
  const applyPreset = ids => {
    const valid = new Set(allG.map(g=>g.id));
    S.activeGids = ids.filter(id=>valid.has(id));
    if(!S.activeGids.length) S.activeGids = [allG[0].id];
    applyChange();
  };
  if($('mixCustomizeBtn')) $('mixCustomizeBtn').onclick=()=>{ if(S) S.uiPauseOverride = false; openRepCustomizer(false); if(typeof syncDrillPauseState==='function') syncDrillPauseState(); };
  box.querySelectorAll('[data-pre]').forEach(b=>{
    b.onclick = () => {
      const k = b.dataset.pre;
      const validGids = new Set(allG.map(g=>g.id));
      if(k==='nara' || k==='yatta' || k==='yatta_starter'){
        if(typeof applyProfilePreset === 'function'){
          if(applyProfilePreset(k, { resetTiers: 'ask', validGids })) applyChange();
        } else {
          S.focusGids = k==='nara' ? ['sc','dr'] : (k==='yatta_starter' ? ['it','dr'] : []);
          applyPreset(PROFILE_PRESETS[k==='yatta_starter' ? 'yatta' : k]);
        }
      } else if(k==='round_yatta'){
        const added = (typeof applyRoundOutOpenings === 'function') ? applyRoundOutOpenings(validGids) : [];
        if(added.length > 0){
          showToast('Added ' + added.length + ' conflict-free openings');
          applyChange();
        } else {
          showToast('Petroff, Philidor, e4/e5 Sidelines & Reti already active');
        }
      } else {
        applyPreset(allG.map(g=>g.id));
      }
    };
  });
  box.querySelectorAll('[data-act-gid]').forEach(b=>{
    b.onclick = () => {
      const gid = b.dataset.actGid;
      const idx = S.activeGids.indexOf(gid);
      if(idx >= 0){ if(S.activeGids.length > 1) S.activeGids.splice(idx, 1); }
      else S.activeGids.push(gid);
      applyChange();
    };
  });
  const addBtn = $('newGrpAddBtn');
  if(addBtn) addBtn.onclick = () => {
    const name = ($('newGrpName').value||'').trim();
    if(!name){ setMsg('Enter an opening name first','bad'); render(); return; }
    penalizeIfDirty();
    const side = $('newGrpSide').value === 'b' ? 'b' : 'w';
    const baseG = 'c_' + (name.toLowerCase().replace(/[^a-z0-9]+/g,'_').replace(/^_|_$/g,'').slice(0,16).replace(/_+$/,'') || Date.now().toString(36));
    const usedGids = new Set(allGroups().map(g => g.id));
    let slug = baseG;
    let gn = 2;
    while(usedGids.has(slug) || (typeof UNSAFE_MAP_KEYS !== 'undefined' && UNSAFE_MAP_KEYS.has(slug))){
      slug = baseG + '_' + gn;
      gn++;
    }
    PATCHES.groups = PATCHES.groups || [];
    PATCHES.groups.push({id:slug, name, side, lines:[]});
    if(!S.activeGids.includes(slug)) S.activeGids.push(slug);
    S.treeView = 'tree'; S.treeContrast = null; S.lesson = null;
    if(typeof clearTreePreviewState === 'function') clearTreePreviewState();
    savePatches(); savePrefs(); rebuildRepertoire();
    if(typeof seedPosM === 'function') seedPosM();
    if(GAME_SCAN && typeof recomputeGameScan === 'function') recomputeGameScan();
    if(typeof refreshPgnGrp==='function') refreshPgnGrp();
    if(typeof refreshPgnExpScope==='function') refreshPgnExpScope();
    renderActiveMixChips(); S.tab = tabIndexForGid(slug);
    buildTabs(); buildStructSel(); buildSel();
    if($('treePanel') && $('treePanel').style.display !== 'none' && typeof renderTreePanel === 'function'){
      renderTreePanel();
      if(window.__syncTreeBoard) window.__syncTreeBoard();
    }
    setMsg(`✅ Added opening tab "${name}"`,'ok'); startLine(true);
  };
}

function getGmFilter(){
  const validPlats = (typeof VALID_GM_PLATFORMS !== 'undefined' && Array.isArray(VALID_GM_PLATFORMS)) ? VALID_GM_PLATFORMS : ['all', 'li', 'cc'];
  if(!S.gmFilter || typeof S.gmFilter !== 'object'){
    S.gmFilter = { speeds:['blitz','rapid','classical'], ratedOnly:false, pauseSkipOnHes:false, spotIncludeHes:false, platform:'all' };
  }
  if(!Array.isArray(S.gmFilter.speeds)) S.gmFilter.speeds = ['blitz','rapid','classical'];
  if(!validPlats.includes(S.gmFilter.platform)) S.gmFilter.platform = 'all';
  return S.gmFilter;
}

function readGmUsers(){
  let obj = { li: '', cc: '' };
  try{
    const raw = localStorage.getItem(pKey('gmUsers'));
    if(raw){
      const parsed = JSON.parse(raw);
      if(parsed && typeof parsed === 'object'){
        if(typeof parsed.li === 'string') obj.li = parsed.li;
        if(typeof parsed.cc === 'string') obj.cc = parsed.cc;
      }
    }
  }catch(e){}
  try{
    const legacy = localStorage.getItem(pKey('gmUser'));
    if(legacy !== null && legacy !== ''){
      if(!obj.li) obj.li = legacy;
      if(!obj.cc) obj.cc = legacy;
    }
  }catch(e){}
  return obj;
}

function writeGmUserForSrc(src, val){
  const clean = String(val || '').trim();
  const obj = readGmUsers();
  if(src === 'cc') obj.cc = clean;
  else obj.li = clean;
  try{ localStorage.setItem(pKey('gmUsers'), JSON.stringify(obj)); }catch(e){}
}

function syncGamesDrawerUI(){
  const f = getGmFilter();
  const row = $('gmFilterRow');
  if(row){
    row.querySelectorAll('[data-gmp]').forEach(btn=>{
      const on = (f.platform || 'all') === btn.dataset.gmp;
      btn.classList.toggle('on', on);
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    row.querySelectorAll('[data-gms]').forEach(btn=>{
      const on = f.speeds.includes(btn.dataset.gms);
      btn.classList.toggle('on', on);
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }
  const rBtn = $('gmRatedBtn');
  if(rBtn){
    rBtn.classList.toggle('on', !!f.ratedOnly);
    rBtn.setAttribute('aria-pressed', f.ratedOnly ? 'true' : 'false');
  }
  const pChk = $('gmPauseHesChk');
  if(pChk) pChk.checked = !!f.pauseSkipOnHes;
  const hasCache = !!(typeof GAME_CACHE !== 'undefined' && GAME_CACHE && Array.isArray(GAME_CACHE.games) && GAME_CACHE.games.length);
  const hasLiCache = !!(hasCache && GAME_CACHE.games.some(g => g && (g.src || 'li') === 'li'));
  const hasCc = !!(typeof CC_SYNC !== 'undefined' && CC_SYNC && (CC_SYNC.user || (Array.isArray(CC_SYNC.bounties) && CC_SYNC.bounties.length) || (Array.isArray(CC_SYNC.kills) && CC_SYNC.kills.length)));
  const fBtn = $('gmFetchBtn');
  if(fBtn && !fBtn.disabled) fBtn.textContent = hasLiCache ? '🔄 Sync New' : '🌐 Fetch Lichess';
  const cBtn = $('gmClearBtn');
  if(cBtn) cBtn.style.display = (hasCache || hasCc) ? '' : 'none';
}

function refreshGameScanAfterChange(){
  if(GAME_SCAN && GAME_SCAN.source === 'raw' && $('gmText') && $('gmText').value.trim()){
    GAME_SCAN = analyzeGames($('gmText').value.trim(), $('gmUser') ? $('gmUser').value : '', getGmFilter());
  } else if(typeof GAME_CACHE !== 'undefined' && GAME_CACHE && Array.isArray(GAME_CACHE.games) && GAME_CACHE.games.length){
    if(typeof recomputeGameScan === 'function') recomputeGameScan();
  } else if($('gmText') && $('gmText').value.trim()){
    GAME_SCAN = analyzeGames($('gmText').value.trim(), $('gmUser') ? $('gmUser').value : '', getGmFilter());
  } else if(GAME_SCAN && GAME_SCAN.gaps){
    if(typeof refreshLiveScanResolution === 'function') refreshLiveScanResolution(GAME_SCAN);
    if(GAME_SCAN.blindSpots instanceof Map){
      for(const [k, bs] of [...GAME_SCAN.blindSpots.entries()]){
        if(!bs){ GAME_SCAN.blindSpots.delete(k); continue; }
        if(bs.reason === 'inactive' && Array.isArray(S.activeGids) && S.activeGids.includes(bs.gid)){
          GAME_SCAN.blindSpots.delete(k);
        } else if(bs.sampleLine){
          const liveBs = (typeof ALL !== 'undefined' && Array.isArray(ALL)) ? (ALL.find(x => x && x.id === bs.sampleLine.id) || bs.sampleLine) : bs.sampleLine;
          if(isActiveLine(liveBs) && tierOf(liveBs) === 'core') GAME_SCAN.blindSpots.delete(k);
        }
      }
    }
    if(GAME_SCAN.nonCoreHits instanceof Map){
      for(const [k, nc] of [...GAME_SCAN.nonCoreHits.entries()]){
        if(!nc){ GAME_SCAN.nonCoreHits.delete(k); continue; }
        if(nc.reason === 'inactive' && Array.isArray(S.activeGids) && S.activeGids.includes(nc.gid)){
          GAME_SCAN.nonCoreHits.delete(k);
        } else if(nc.sampleLine){
          const liveNc = (typeof ALL !== 'undefined' && Array.isArray(ALL)) ? (ALL.find(x => x && x.id === nc.sampleLine.id) || nc.sampleLine) : nc.sampleLine;
          if(isActiveLine(liveNc) && tierOf(liveNc) === 'core') GAME_SCAN.nonCoreHits.delete(k);
        }
      }
    }
    if(!GAME_SCAN.hubGapPks || typeof GAME_SCAN.hubGapPks.clear !== 'function') GAME_SCAN.hubGapPks = new Map();
    else GAME_SCAN.hubGapPks.clear();
    GAME_SCAN.gaps.forEach(gp=>{
      if(!gp || GAP_SKIP.has(gp.key)) return;
      const gpk = gp.hubPk || (typeof gp.key === 'string' ? gp.key.replace(/^[wb]\|/, '') : '');
      if(!gpk) return;
      const pVal = (typeof gp.pain === 'number' && Number.isFinite(gp.pain)) ? gp.pain : 0;
      const prev = GAME_SCAN.hubGapPks.get(gpk);
      if(prev === undefined || pVal > prev) GAME_SCAN.hubGapPks.set(gpk, pVal);
    });
  }
  if(GAME_SCAN) renderGameScan();
}

function canonicalSubtreePrefix(prefix, line, pk, maxPly, gid, side){
  const raw = Array.isArray(prefix) ? prefix.slice(0, maxPly != null ? maxPly : prefix.length) : [];
  const norm = s => String(s || '').replace(/[+#!?]/g, '');
  if(raw.length){
    const rawNorm = raw.map(norm);
    const matchesRaw = l => l.sans && l.sans.length >= rawNorm.length && rawNorm.every((s,i)=>norm(l.sans[i])===s);
    const hitRaw = ALL.find(l => (!gid || l.gid === gid) && (!side || l.side === side) && matchesRaw(l))
      || ALL.find(matchesRaw);
    if(hitRaw) return hitRaw.sans.slice(0, raw.length);
  }
  let targetLine = line;
  if(!targetLine && pk){
    const cands = ALL.filter(l => l.keys && l.keys.indexOf(pk) > 0);
    if(cands.length){
      cands.sort((a, b) => {
        const ra = (gid && a.gid === gid ? 8 : 0) + (side && a.side === side ? 4 : 0) + (tierOf(a) === 'core' ? 2 : 0) + (isActiveLine(a) ? 1 : 0);
        const rb = (gid && b.gid === gid ? 8 : 0) + (side && b.side === side ? 4 : 0) + (tierOf(b) === 'core' ? 2 : 0) + (isActiveLine(b) ? 1 : 0);
        return rb - ra;
      });
      targetLine = cands[0];
    }
  }
  if(targetLine && Array.isArray(targetLine.sans) && targetLine.sans.length){
    const idx = (pk && Array.isArray(targetLine.keys)) ? targetLine.keys.indexOf(pk) : -1;
    const end = idx > 0 ? idx : Math.min(raw.length || 1, targetLine.sans.length);
    return targetLine.sans.slice(0, Math.max(1, end));
  }
  return raw;
}

function drillSubtreeFromPath(prefixSans, side, gid){
  if(!Array.isArray(prefixSans) || !prefixSans.length) return;
  penalizeIfDirty(); exitSpotDrill(); cancelBlitzRun(); exitSandbox(true); if(typeof exitWorkout==='function') exitWorkout(true); if(typeof exitRivalryAndLockInModes==='function') exitRivalryAndLockInModes();
  closeOverlayPanelsForPlay();
  const curTb = TABS[S.tab];
  if(gid && curTb && !curTb.isDueTab && curTb.gid && curTb.gid !== gid){
    if(!S.activeGids.includes(gid) && !S.showAllTabs){ S.showAllTabs = true; savePrefs(); rebuildRepertoire(); }
    S.tab = tabIndexForGid(gid);
  }
  const tbNow = TABS[S.tab];
  const isMixedTab = !!(tbNow && (tbNow.isDueTab || (!tbNow.gid && S.tab === TABS.length - 1)));
  S.subtreeFilter = {
    path: prefixSans.slice(),
    label: fmtSubtreeLabel(prefixSans),
    side: (isMixedTab && side) ? side : null
  };
  S.mode = 'drill';
  S.sel = 'random';
  S._learnPinnedSel = false;
  document.querySelectorAll('#modeSeg button').forEach(x=>{
    x.classList.toggle('on', x.dataset.mode === 'drill');
    x.classList.remove('blitz-on');
  });
  if($('blitzOver')) $('blitzOver').style.display = 'none';
  buildTabs(); buildStructSel(); buildSel();
  if(window.__syncFilterBtn) window.__syncFilterBtn();
  setMsg('', '');
  startLine(true);
  try{ window.scrollTo({top:0, behavior:'smooth'}); }catch(e){}
}

function sparFromLeaf(line){
  if(!line || !Array.isArray(line.moves)) return;
  penalizeIfDirty(); exitSpotDrill(); cancelBlitzRun(); if(typeof exitWorkout==='function') exitWorkout(true); if(typeof exitRivalryAndLockInModes==='function') exitRivalryAndLockInModes();
  closeOverlayPanelsForPlay();
  if(S.mode === 'blitz'){
    S.mode = 'drill';
    document.querySelectorAll('#modeSeg button').forEach(x=>{
      x.classList.toggle('on', x.dataset.mode === 'drill');
      x.classList.remove('blitz-on');
    });
  }
  let endPos = startPos(), lastMv = null;
  for(const mv of line.moves){
    endPos = makeMove(endPos, mv);
    lastMv = mv;
  }
  S.line = line;
  S.pos = clonePos(endPos);
  S.ply = line.moves.length;
  S.last = lastMv;
  S.done = true;
  S.graded = true;
  S.lastFinish = null;
  enterSandbox(true, {
    pos: endPos,
    ply: line.moves.length,
    msg: '⚔️ Spar from book leaf: ' + line.n
  });
  try{ window.scrollTo({top:0, behavior:'smooth'}); }catch(e){}
}

function fmtGmResult(x){
  if(!x || !x.scoreN) return '';
  const sc = Number(x.scored || 0);
  const sStr = Number.isInteger(sc) ? String(sc) : sc.toFixed(1);
  const pct = Math.round((sc / x.scoreN) * 100);
  return sStr + '/' + x.scoreN + ' (' + pct + '%)';
}

function getActiveBountiesList(){
  if(typeof GAME_SCAN !== 'undefined' && GAME_SCAN && Array.isArray(GAME_SCAN.bounties)){
    return GAME_SCAN.bounties;
  }
  if(typeof CC_SYNC !== 'undefined' && CC_SYNC && Array.isArray(CC_SYNC.bounties)){
    return CC_SYNC.bounties;
  }
  return [];
}

function getActiveKillsList(){
  if(typeof GAME_SCAN !== 'undefined' && GAME_SCAN && Array.isArray(GAME_SCAN.kills)){
    return GAME_SCAN.kills;
  }
  if(typeof CC_SYNC !== 'undefined' && CC_SYNC && Array.isArray(CC_SYNC.kills)){
    return CC_SYNC.kills;
  }
  return [];
}

function buildCcBountyBoxHtml(){
  const allBounties = getActiveBountiesList();
  const allKills = getActiveKillsList();
  const bounties = allBounties.slice(0, 3);
  const kills = allKills.slice(0, 8);
  if(!bounties.length && !kills.length) return '';
  const plat = getGmFilter().platform || 'all';
  const hdLbl = plat === 'cc' ? 'Chess.com Revenge Bounties' : (plat === 'li' ? 'Lichess Revenge Bounties' : 'Revenge Bounties');
  let bHtml = '<div id="gmBountyBox" class="gm-bounty-box">';
  if(bounties.length){
    bHtml += '<div class="gm-bounty-hd">⚔️ ' + escHtml(hdLbl) + ' (' + bounties.length + ')</div>';
    bHtml += bounties.map((b, idx) => {
      const copy = (b && b.egoCopy) ? b.egoCopy : ('vs ' + ((b && b.opponentName) || 'Opponent') + ' - replay book move ' + ((b && b.expectedSan) || ''));
      return '<div class="gm-bounty-item">' +
        '<span class="gm-bounty-txt">' + escHtml(copy) + '</span>' +
        '<button type="button" data-cc-bounty="' + idx + '">⚔️ Revenge</button>' +
      '</div>';
    }).join('');
  }
  if(kills.length){
    bHtml += '<div class="gm-bounty-hd" style="' + (bounties.length ? 'margin-top:7px' : '') + '">🏆 Recent Book Kills (' + allKills.length + ')</div>';
    bHtml += '<div class="gm-kill-list">' + kills.map(k => {
      const txt = (k && k.stampCopy) ? k.stampCopy : ('Book Kill vs ' + ((k && k.opponentName) || 'Opponent'));
      return '<span class="gm-kill-pill">' + escHtml(txt) + '</span>';
    }).join('') + '</div>';
  }
  bHtml += '</div>';
  return bHtml;
}

function wireCcBountyButtons(out){
  if(!out) return;
  const bounties = getActiveBountiesList().slice(0, 3);
  out.querySelectorAll('[data-cc-bounty]').forEach(btn => {
    btn.onclick = () => {
      const b = bounties[+btn.dataset.ccBounty];
      if(!b) return;
      closeOverlayPanelsForPlay();
      if(typeof unlockAudioCtx === 'function') unlockAudioCtx();
      if(typeof startRevengeBounty === 'function') startRevengeBounty(b);
    };
  });
}

function renderGameScan(syncNote){
  const out=$('gmOut'); if(!out) return;
  const ccBoxHtml = buildCcBountyBoxHtml();
  if(!GAME_SCAN){
    if(!ccBoxHtml) return;
    out.style.display='block';
    out.innerHTML = (syncNote ? '<div class="gm-meta"><div class="gm-meta-sub">' + escHtml(syncNote) + '</div></div>' : '') + ccBoxHtml;
    wireCcBountyButtons(out);
    return;
  }
  const r=GAME_SCAN;
  out.style.display='block';
  const hasCache = !!(typeof GAME_CACHE !== 'undefined' && GAME_CACHE && Array.isArray(GAME_CACHE.games) && GAME_CACHE.games.length);
  const groupsById = new Map(allGroups().map(g => [g.id, g]));
  const grpName = gid => { const g = groupsById.get(gid); return (g && g.name) || gid || ''; };

  const lapses = [...(r.lapses || r.errs || new Map()).values()]
    .sort((a,b)=>(b.count-a.count)||((b.lastTs||0)-(a.lastTs||0))||(a.k-b.k)).slice(0,20);
  const unseenHits = [...(r.unseenHits || new Map()).values()]
    .sort((a,b)=>((b.urgent?1:0)-(a.urgent?1:0))||((b.score||0)-(a.score||0))||(b.count-a.count)||(a.k-b.k)).slice(0,20);
  const gaps = [...(r.gaps || new Map()).values()]
    .filter(g=>!GAP_SKIP.has(g.key))
    .sort((a,b)=>((b.pain||0)-(a.pain||0))||(b.count-a.count)||(a.gapPly-b.gapPly)).slice(0,30);
  const transpositions = [...(r.transpositions || new Map()).values()]
    .sort((a,b)=>(b.count-a.count)||(a.gapPly-b.gapPly)).slice(0,15);
  const hesitations = [...(r.hesitations || new Map()).values()]
    .sort((a,b)=>(b.count-a.count)||((b.avgThink||0)-(a.avgThink||0))||(a.k-b.k)).slice(0,15);
  const strugglingHorizons = (Array.isArray(r.strugglingHorizons) ? r.strugglingHorizons : []).slice(0,15);
  const blindSpots = [...(r.blindSpots || new Map()).values()]
    .sort((a,b)=>(b.count-a.count)||((b.maxDepth||0)-(a.maxDepth||0))).slice(0,15);
  const nonCoreHits = [...(r.nonCoreHits || new Map()).values()]
    .sort((a,b)=>(b.count-a.count)||((b.maxDepth||0)-(a.maxDepth||0))).slice(0,15);
  const ncBadge = reason => {
    if(reason === 'inactive') return { cls:'warn', lbl:'Off in Mix' };
    if(reason === 'trap') return { cls:'warn', lbl:'Trap' };
    if(reason === 'extra') return { cls:'tr', lbl:'Sideline' };
    return { cls:'tr', lbl:'Alt' };
  };

  if(!r.games){
    const subParts = [];
    if(syncNote) subParts.push(escHtml(syncNote));
    if(hasCache) subParts.push('Cache: ' + GAME_CACHE.games.length + ' game' + (GAME_CACHE.games.length===1?'':'s') + (GAME_CACHE.newestTs ? ' · newest ' + escHtml(fmtRelDate(GAME_CACHE.newestTs)) : ''));
    if(r.filteredOut) subParts.push(r.filteredOut + ' filtered out');
    if(r.skipped) subParts.push(r.skipped + ' skipped');
    const msg = r.filteredOut
      ? 'No games matched current filters (' + r.filteredOut + ' filtered out). Adjust speed or Rated chips above.'
      : 'No games matched your repertoire' + (r.skipped ? ' (' + r.skipped + ' skipped)' : '') + '.';
    out.innerHTML = '<div class="gm-meta"><div class="pv-err" style="margin:0">' + escHtml(msg) + '</div>' +
      (subParts.length ? '<div class="gm-meta-sub">' + subParts.join(' · ') + '</div>' : '') + '</div>' + ccBoxHtml;
    wireCcBountyButtons(out);
    return;
  }

  const avgBook = (r.depthSum / r.games / 2).toFixed(1);
  const metaSub = [];
  if(syncNote) metaSub.push(escHtml(syncNote));
  if(hasCache) metaSub.push('Cache: ' + GAME_CACHE.games.length + (GAME_CACHE.newestTs ? ' · newest ' + escHtml(fmtRelDate(GAME_CACHE.newestTs)) : ''));
  if(r.filteredOut) metaSub.push(r.filteredOut + ' filtered out');
  if(r.skipped) metaSub.push(r.skipped + ' skipped');

  let h = '<div class="gm-meta">' +
    '<div><b>' + r.games + ' game' + (r.games===1?'':'s') + '</b> · ~' + avgBook + ' moves in book · ' + r.fully + ' fully in book</div>' +
    (metaSub.length ? '<div class="gm-meta-sub">' + metaSub.join(' · ') + '</div>' : '') +
  '</div>' + ccBoxHtml;

  // Top-level Spot Drill Live Mistakes action bar
  const unresLapses = lapses.filter(e => !e.resolved);
  const unresHes = hesitations.filter(x => !x.resolved);
  if(unresLapses.length > 0 || unresHes.length > 0){
    const incHes = !!getGmFilter().spotIncludeHes;
    const effIncHes = incHes || unresLapses.length === 0;
    const spotCnt = unresLapses.length + (effIncHes ? unresHes.length : 0);
    h += '<div class="gm-spotbar">' +
      '<button type="button" id="gmSpotLiveBtn">🎯 Spot Drill Live Mistakes (' + spotCnt + ')</button>' +
      (unresHes.length > 0
        ? '<label for="gmSpotHesChk"><input type="checkbox" id="gmSpotHesChk"' + (incHes ? ' checked' : '') + '> + Hesitations (' + unresHes.length + ')</label>'
        : '') +
    '</div>';
  }
  const gmRd = (typeof computeColorReadiness === 'function') ? computeColorReadiness(Date.now()) : null;
  const gmRecSide = (gmRd && (gmRd.recommendedSide === 'w' || gmRd.recommendedSide === 'b')) ? gmRd.recommendedSide : '';
  const gmWS = (gmRd && gmRd.w && typeof gmRd.w.score === 'number') ? (' (' + Math.round(gmRd.w.score) + ')') : '';
  const gmBS = (gmRd && gmRd.b && typeof gmRd.b.score === 'number') ? (' (' + Math.round(gmRd.b.score) + ')') : '';
  h += '<div class="gm-prepbar">' +
    '<button type="button" id="gmPrepWBtn"' + (gmRecSide === 'w' ? ' class="rec"' : '') + '>♙ Prep White 90s' + gmWS + '</button>' +
    '<button type="button" id="gmPrepBBtn"' + (gmRecSide === 'b' ? ' class="rec"' : '') + '>♟ Prep Black 90s' + gmBS + '</button>' +
  '</div>';

  // 1. Live Recall Lapses (studied Core lines forgotten OTB)
  h += '<div class="gm-sec-hd"><span>❌ Live Recall Lapses (' + lapses.length + ')</span></div>';
  if(lapses.length){
    h += '<div class="gm-cards">' + lapses.map((e, i)=>{
      const mv = (Math.floor(e.k/2)+1) + (e.k%2===0?'.':'...');
      const played = Object.entries(e.played||{}).sort((a,b)=>b[1]-a[1])
        .map(([s,c])=>escHtml(s)+(c>1?' ('+c+')':'')).join(', ');
      const bookStr = escHtml((e.book||[]).join(' / '));
      const sc = fmtGmResult(e);
      const grp = grpName(e.gid);
      const subPrefix = canonicalSubtreePrefix(e.prefix, e.line, e.pk, undefined, e.gid, e.side);
      return '<div class="pv-item">' +
        '<div><b>' + e.count + '×</b> at <b>' + escHtml(mv) + '</b>: played <span style="color:var(--bad)">' + played + '</span>, book <b style="color:var(--ok)">' + bookStr + '</b>' +
          (e.resolved ? '<span class="gm-tag ok">✓ Fixed in drill</span>' : (sc ? '<span class="gm-tag urg">' + escHtml(sc) + '</span>' : '')) + '</div>' +
        (grp ? '<div class="gm-sub">' + escHtml(grp) + (e.line ? ' · ' + escHtml(e.line.n) : '') + '</div>' : '') +
        (e.prefix && e.prefix.length ? '<div class="pv-mv">' + escHtml(formatMovesStr(e.prefix)) + '</div>' : '') +
        '<div class="drow">' +
          (e.line ? '<button type="button" data-llearn="' + i + '">📖 Learn</button>' : '') +
          (subPrefix.length ? '<button type="button" data-lsub="' + i + '">⚡ Drill Subtree</button>' : '') +
        '</div></div>';
    }).join('') + '</div>';
  } else {
    h += '<div class="gm-empty">No live recall lapses — your studied book held up! 🔥</div>';
  }

  // 2. Unseen Book Hits (Core lines already in book, queued in newPool)
  if(unseenHits.length){
    h += '<div class="gm-sec-hd"><span>🎯 Unseen Book Hits (' + unseenHits.length + ')</span></div>';
    h += '<div class="gm-cards">' + unseenHits.map((u, i)=>{
      const mv = (Math.floor(u.k/2)+1) + (u.k%2===0?'.':'...');
      const played = Object.entries(u.played||{}).sort((a,b)=>b[1]-a[1])
        .map(([s,c])=>escHtml(s)+(c>1?' ('+c+')':'')).join(', ');
      const bookStr = escHtml((u.book||[]).join(' / '));
      const sc = fmtGmResult(u);
      const grp = grpName(u.gid);
      const subPrefix = canonicalSubtreePrefix(u.prefix, u.line, u.pk, undefined, u.gid, u.side);
      return '<div class="pv-item">' +
        '<div><b>' + u.count + '×</b> at <b>' + escHtml(mv) + '</b>: book <b style="color:var(--ok)">' + bookStr + '</b>' +
          (played ? ' <span style="color:var(--mute)">(played ' + played + ')</span>' : '') +
          (u.urgent ? '<span class="gm-tag urg">Queued next</span>' : '<span class="gm-tag">Unseen</span>') +
          (sc ? '<span class="gm-tag">' + escHtml(sc) + '</span>' : '') + '</div>' +
        (grp ? '<div class="gm-sub">' + escHtml(grp) + (u.line ? ' · ' + escHtml(u.line.n) : '') + '</div>' : '') +
        (u.prefix && u.prefix.length ? '<div class="pv-mv">' + escHtml(formatMovesStr(u.prefix)) + '</div>' : '') +
        '<div class="drow">' +
          (u.line ? '<button type="button" data-ulearn="' + i + '">📖 Learn</button>' : '') +
          (subPrefix.length ? '<button type="button" data-usub="' + i + '">⚡ Drill Subtree</button>' : '') +
        '</div></div>';
    }).join('') + '</div>';
  }

  // 3. True Opponent Sidelines (sorted by Pain Score desc)
  const skipCnt = (typeof GAP_SKIP !== 'undefined' && GAP_SKIP && typeof GAP_SKIP.size === 'number') ? GAP_SKIP.size : 0;
  const skipRestoreHtml = skipCnt > 0 ? '<button type="button" id="gmRestoreSkipBtn" class="gm-skip-restore">Skipped (' + skipCnt + ') · Restore</button>' : '';
  h += '<div class="gm-sec-hd"><span>🆕 True Opponent Sidelines (' + gaps.length + ')</span>' + skipRestoreHtml + '</div>';
  if(gaps.length){
    h += '<div class="gm-cards">' + gaps.map((g, i)=>{
      const devPly = (typeof g.dev === 'number') ? g.dev : Math.max(0, (g.gapPly||0) - 1);
      const last = g.gapPly > 0
        ? plyLabel(g.gapPly - 1, (g.prefix && g.prefix[g.gapPly - 1]) || g.oppMove || '')
        : 'start';
      const reps = Object.entries(g.replies||{}).sort((a,b)=>b[1]-a[1]);
      const top = reps[0] ? reps[0][0] : null;
      const grp = grpName(g.gid);
      const sc = fmtGmResult(g);
      const painTag = (typeof g.pain === 'number' && g.pain > 0) ? '<span class="gm-tag warn">Pain ' + g.pain.toFixed(1) + '</span>' : '';
      const hubPrefix = devPly > 0 ? canonicalSubtreePrefix(g.prefix, null, g.hubPk, devPly, g.gid, g.side) : [];
      return '<div class="pv-item">' +
        '<div><b>' + g.count + '×</b> after <b>' + escHtml(last) + '</b> <span style="color:var(--mute)">· ' + escHtml(grp) + '</span>' +
          painTag + (sc ? '<span class="gm-tag">' + escHtml(sc) + '</span>' : '') + '</div>' +
        '<div class="pv-mv">' + escHtml(formatMovesStr(g.prefix||[])) + '</div>' +
        '<div class="gm-sub">You played: ' + (reps.length ? reps.map(([s,c])=>escHtml(s)+(c>1?' ('+c+')':'')).join(', ') : '(game ended)') + '</div>' +
        '<div class="drow">' +
          (top ? '<button type="button" data-gadd="' + i + '" class="okbtn">➕ Add ' + escHtml(plyLabel(g.gapPly, top)) + '</button>' : '') +
          '<button type="button" data-gexp="' + i + '">⚔️ Explore</button>' +
          (hubPrefix.length ? '<button type="button" data-gsub="' + i + '">⚡ Drill Subtree</button>' : '') +
          '<button type="button" class="gm-skip-btn" data-gskip="' + i + '">Skip</button>' +
        '</div></div>';
    }).join('') + '</div>';
  } else {
    h += '<div class="gm-empty">No opponent sidelines — your book covered every opponent move! 🎉</div>';
  }

  // 4. Move-Order Transpositions (dedicated compact sub-section right under True Opponent Sidelines)
  if(transpositions.length){
    h += '<div class="gm-sec-hd gm-sec-tr"><span>🔀 Move-Order Transpositions (' + transpositions.length + ')</span></div>';
    h += '<div class="gm-cards">' + transpositions.map((t, i)=>{
      const devPly = (typeof t.dev === 'number') ? t.dev : Math.max(0, (t.gapPly||0) - 1);
      const oppLbl = plyLabel(devPly, t.oppMove || (t.prefix && t.prefix[devPly]) || '');
      const mRet = t.movesToReturn || 1;
      const retLbl = t.returnSan ? plyLabel(t.returnPly, t.returnSan) : ('move ' + (Math.floor((t.returnPly||0)/2)+1));
      const grp = grpName(t.gid);
      const sc = fmtGmResult(t);
      const tSubPrefix = canonicalSubtreePrefix(
        t.line && t.line.sans ? t.line.sans.slice(0, Math.max(1, (t.returnPk && t.line.keys && t.line.keys.indexOf(t.returnPk) > 0) ? t.line.keys.indexOf(t.returnPk) : (t.returnPly || 1))) : (t.prefix||[]).slice(0, devPly),
        t.line,
        t.returnPk,
        undefined,
        t.gid,
        t.side
      );
      return '<div class="pv-item">' +
        '<div><b>' + t.count + '×</b> after <b>' + escHtml(oppLbl) + '</b>' +
          '<span class="gm-tag tr">Transposes to Core in ' + mRet + ' move' + (mRet===1?'':'s') + '</span>' +
          (sc ? '<span class="gm-tag">' + escHtml(sc) + '</span>' : '') + '</div>' +
        '<div class="gm-sub">Returns at <b>' + escHtml(retLbl) + '</b> · ' + escHtml(grp) + (t.line ? ' · ' + escHtml(t.line.n) : '') + '</div>' +
        '<div class="pv-mv">' + escHtml(formatMovesStr(t.prefix||[])) + '</div>' +
        '<div class="drow">' +
          (t.line ? '<button type="button" data-tlearn="' + i + '">📖 Learn</button>' : '') +
          (tSubPrefix.length ? '<button type="button" data-tsub="' + i + '">⚡ Drill Subtree</button>' : '') +
          '<button type="button" data-tdrill="' + i + '">🔀 Transpose Drill</button>' +
        '</div></div>';
    }).join('') + '</div>';
  }

  // 5. In-Book Hesitations (Blitz & Rapid only; Classical is never flagged)
  if(hesitations.length){
    h += '<div class="gm-sec-hd"><span>⏱️ In-Book Hesitations (Blitz &amp; Rapid) (' + hesitations.length + ')</span></div>';
    h += '<div class="gm-cards">' + hesitations.map((x, i)=>{
      const mvLbl = plyLabel(x.k, x.san || '');
      const avgS = Math.round(x.avgThink || 0);
      const maxS = Math.round(x.maxThink || 0);
      const grp = grpName(x.gid);
      const subPrefix = canonicalSubtreePrefix(x.prefix, x.line, x.pk, undefined, x.gid, x.side);
      return '<div class="pv-item">' +
        '<div><b>' + x.count + '×</b> on <b>' + escHtml(mvLbl) + '</b>' +
          '<span class="gm-tag hes">avg ' + avgS + 's · max ' + maxS + 's</span>' +
          (x.speed ? '<span class="gm-tag">' + escHtml(x.speed) + '</span>' : '') +
          (x.resolved ? '<span class="gm-tag ok">✓ Fixed in drill</span>' : '') + '</div>' +
        (grp ? '<div class="gm-sub">' + escHtml(grp) + (x.line ? ' · ' + escHtml(x.line.n) : '') + '</div>' : '') +
        (x.prefix && x.prefix.length ? '<div class="pv-mv">' + escHtml(formatMovesStr(x.prefix)) + '</div>' : '') +
        '<div class="drow">' +
          (x.line ? '<button type="button" data-hlearn="' + i + '">📖 Learn</button>' : '') +
          (subPrefix.length ? '<button type="button" data-hsub="' + i + '">⚡ Drill Subtree</button>' : '') +
          '<button type="button" data-hpress="' + i + '">Pressure</button>' +
        '</div></div>';
    }).join('') + '</div>';
  }

  // 6. Struggling Book Horizons (<=40% over 2+ games)
  if(strugglingHorizons.length){
    h += '<div class="gm-sec-hd"><span>📉 Struggling Book Horizons (' + strugglingHorizons.length + ')</span></div>';
    h += '<div class="gm-cards">' + strugglingHorizons.map((sh, i)=>{
      const lnName = sh.line ? sh.line.n : sh.lineId;
      const grp = grpName(sh.gid);
      const sc = fmtGmResult(sh);
      const leafMv = Math.ceil((sh.leafPly || (sh.line ? sh.line.moves.length : 0)) / 2);
      return '<div class="pv-item">' +
        '<div><b>' + escHtml(lnName) + '</b>' +
          (sh.struct ? '<span class="gm-tag">' + escHtml(sh.struct) + '</span>' : '') +
          (sc ? '<span class="gm-tag urg">' + escHtml(sc) + '</span>' : '') + '</div>' +
        '<div class="gm-sub">' + escHtml(grp) + ' · ' + sh.count + ' game' + (sh.count===1?'':'s') + (leafMv ? ' · leaf m' + leafMv : '') + '</div>' +
        '<div class="drow">' +
          (sh.line ? '<button type="button" data-shspar="' + i + '" class="pri">⚔️ Spar from leaf</button>' : '') +
          (sh.line ? '<button type="button" data-shlearn="' + i + '">📖 Learn</button>' : '') +
        '</div></div>';
    }).join('') + '</div>';
  }

  // 7. Mix Blind Spots
  if(blindSpots.length){
    h += '<div class="gm-sec-hd"><span>👁️ Mix Blind Spots (' + blindSpots.length + ')</span></div>';
    h += '<div class="gm-cards">' + blindSpots.map((bs, i)=>{
      const isOff = bs.reason === 'inactive';
      const bd = ncBadge(bs.reason);
      const canPromote = !isOff && bs.reason !== 'trap' && bs.sampleLine && bs.sampleLine.k !== 'p';
      const depthMvs = Math.ceil((bs.maxDepth || 0) / 2);
      const sc = fmtGmResult(bs);
      return '<div class="pv-item">' +
        '<div><b>' + escHtml(bs.name || grpName(bs.gid)) + '</b> · ' + bs.count + '× · ~' + depthMvs + 'm depth' +
          '<span class="gm-tag ' + bd.cls + '">' + escHtml(bd.lbl) + '</span>' +
          (sc ? '<span class="gm-tag">' + escHtml(sc) + '</span>' : '') + '</div>' +
        (bs.samplePrefix && bs.samplePrefix.length ? '<div class="pv-mv">' + escHtml(formatMovesStr(bs.samplePrefix)) + '</div>' : '') +
        '<div class="drow">' +
          (isOff
            ? '<button type="button" data-bsenable="' + i + '" class="okbtn">➕ Enable in Mix</button>'
            : (canPromote ? '<button type="button" data-bspromote="' + i + '" class="okbtn">⭐ Promote to Core</button>' : '')) +
        '</div></div>';
    }).join('') + '</div>';
  }

  // 8. Non-Core Repertoire Hits (dev >= 4 sidelines covered by non-Core lines)
  if(nonCoreHits.length){
    h += '<div class="gm-sec-hd"><span>🧩 Non-Core Repertoire Hits (' + nonCoreHits.length + ')</span></div>';
    h += '<div class="gm-cards">' + nonCoreHits.map((nc, i)=>{
      const isOff = nc.reason === 'inactive';
      const bd = ncBadge(nc.reason);
      const canPromote = !isOff && nc.reason !== 'trap' && nc.sampleLine && nc.sampleLine.k !== 'p';
      const depthMvs = Math.ceil((nc.maxDepth || 0) / 2);
      const sc = fmtGmResult(nc);
      const mvTxt = nc.san ? (' · on ' + escHtml(nc.san)) : '';
      return '<div class="pv-item">' +
        '<div><b>' + escHtml(nc.name || grpName(nc.gid)) + '</b> · ' + nc.count + '× · ~' + depthMvs + 'm depth' + mvTxt +
          '<span class="gm-tag ' + bd.cls + '">' + escHtml(bd.lbl) + '</span>' +
          (sc ? '<span class="gm-tag">' + escHtml(sc) + '</span>' : '') + '</div>' +
        (nc.sampleLine ? '<div class="gm-sub">' + escHtml(nc.sampleLine.n) + '</div>' : '') +
        (nc.samplePrefix && nc.samplePrefix.length ? '<div class="pv-mv">' + escHtml(formatMovesStr(nc.samplePrefix)) + '</div>' : '') +
        '<div class="drow">' +
          (nc.sampleLine ? '<button type="button" data-nclearn="' + i + '">📖 Learn</button>' : '') +
          (isOff
            ? '<button type="button" data-ncenable="' + i + '" class="okbtn">➕ Enable in Mix</button>'
            : (canPromote ? '<button type="button" data-ncpromote="' + i + '" class="okbtn">⭐ Promote to Core</button>' : '')) +
        '</div></div>';
    }).join('') + '</div>';
  }

  out.innerHTML = h;
  if(typeof wireCcBountyButtons === 'function') wireCcBountyButtons(out);

  // Wire top-level Spot Drill Live Mistakes bar
  if($('gmSpotLiveBtn')){
    $('gmSpotLiveBtn').onclick = () => {
      closeOverlayPanelsForPlay({ keepDrawers: true, skipRender: true });
      const effIncHes = !!getGmFilter().spotIncludeHes || unresLapses.length === 0;
      toggleSpotDrill(true, effIncHes ? 'live+hes' : 'live');
      if(typeof syncDrillPauseState === 'function') syncDrillPauseState();
      try{ window.scrollTo({top:0, behavior: prefersReducedMotion() ? 'auto' : 'smooth'}); }catch(e){}
    };
  }
  if($('gmSpotHesChk')){
    $('gmSpotHesChk').onchange = e => {
      getGmFilter().spotIncludeHes = !!e.target.checked;
      savePrefs();
      renderGameScan();
    };
  }
  const launchGmPrep = side => {
    if(typeof unlockAudioCtx === 'function') unlockAudioCtx();
    const ok = (typeof startWorkout === 'function') && !!startWorkout('colorprep', { side });
    if(ok){
      closeOverlayPanelsForPlay({ skipRender: true });
      if(typeof syncDrillPauseState === 'function') syncDrillPauseState();
      try{ window.scrollTo({top:0, behavior: prefersReducedMotion() ? 'auto' : 'smooth'}); }catch(e){}
    } else {
      closeOverlayPanelsForPlay({ skipRender: true });
      if(typeof syncDrillPauseState === 'function') syncDrillPauseState();
      openWorkoutSheet('No active ' + (side === 'b' ? 'Black' : 'White') + ' lines available for Color Prep yet.');
    }
  };
  if($('gmPrepWBtn')) $('gmPrepWBtn').onclick = () => launchGmPrep('w');
  if($('gmPrepBBtn')) $('gmPrepBBtn').onclick = () => launchGmPrep('b');
  if($('gmRestoreSkipBtn')) $('gmRestoreSkipBtn').onclick = () => {
    if(typeof GAP_SKIP !== 'undefined' && GAP_SKIP && typeof GAP_SKIP.clear === 'function'){
      GAP_SKIP.clear();
      if(typeof saveGapSkip === 'function') saveGapSkip();
      refreshGameScanAfterChange();
    }
  };

  // Wire Section 1: Lapses
  out.querySelectorAll('[data-llearn]').forEach(b=>b.onclick=()=>{
    const e = lapses[+b.dataset.llearn];
    if(e && e.line) openLineInLearn(e.line, e.k);
  });
  out.querySelectorAll('[data-lsub]').forEach(b=>b.onclick=()=>{
    const e = lapses[+b.dataset.lsub];
    if(e) drillSubtreeFromPath(canonicalSubtreePrefix(e.prefix, e.line, e.pk, undefined, e.gid, e.side), e.side, e.gid);
  });

  // Wire Section 2: Unseen Book Hits
  out.querySelectorAll('[data-ulearn]').forEach(b=>b.onclick=()=>{
    const u = unseenHits[+b.dataset.ulearn];
    if(u && u.line) openLineInLearn(u.line, u.k);
  });
  out.querySelectorAll('[data-usub]').forEach(b=>b.onclick=()=>{
    const u = unseenHits[+b.dataset.usub];
    if(u) drillSubtreeFromPath(canonicalSubtreePrefix(u.prefix, u.line, u.pk, undefined, u.gid, u.side), u.side, u.gid);
  });

  // Wire Section 3: True Opponent Sidelines
  out.querySelectorAll('[data-gadd]').forEach(b=>b.onclick=()=>{
    const g = gaps[+b.dataset.gadd]; if(!g) return;
    const reps = Object.entries(g.replies||{}).sort((a,c)=>c[1]-a[1]);
    if(!reps.length) return;
    const top = reps[0][0];
    const prevLbl = (g.gapPly > 0 && g.prefix && g.prefix[g.gapPly-1]) ? plyLabel(g.gapPly-1, g.prefix[g.gapPly-1]) : 'start';
    const saved = saveNewLine(g.gid, (g.prefix||[]).concat([top]), 'From games: ' + prevLbl + ' ' + top, `Seen in ${g.count} game(s). Added from my games.`);
    if(saved){ GAP_SKIP.add(g.key); saveGapSkip(); refreshGameScanAfterChange(); }
  });
  out.querySelectorAll('[data-gexp]').forEach(b=>b.onclick=()=>{
    const g = gaps[+b.dataset.gexp];
    if(!g) return;
    closeOverlayPanelsForPlay({ skipRender: true });
    exploreGap(g.prefix, g.side, g.gid);
    if(typeof syncDrillPauseState==='function') syncDrillPauseState();
  });
  out.querySelectorAll('[data-gsub]').forEach(b=>b.onclick=()=>{
    const g = gaps[+b.dataset.gsub]; if(!g) return;
    const devPly = (typeof g.dev === 'number') ? g.dev : Math.max(0, (g.gapPly||0) - 1);
    if(devPly > 0) drillSubtreeFromPath(canonicalSubtreePrefix(g.prefix, null, g.hubPk, devPly, g.gid, g.side), g.side, g.gid);
  });
  out.querySelectorAll('[data-gskip]').forEach(b=>b.onclick=()=>{
    const g = gaps[+b.dataset.gskip]; if(!g) return;
    GAP_SKIP.add(g.key); saveGapSkip();
    refreshGameScanAfterChange();
  });

  // Wire Section 4: Move-Order Transpositions
  out.querySelectorAll('[data-tlearn]').forEach(b=>b.onclick=()=>{
    const t = transpositions[+b.dataset.tlearn];
    if(t && t.line){
      const rIdx = (t.returnPk && t.line.keys) ? t.line.keys.indexOf(t.returnPk) : -1;
      openLineInLearn(t.line, rIdx >= 0 ? rIdx : Math.min(t.returnPly || 0, t.line.moves.length));
    }
  });
  out.querySelectorAll('[data-tsub]').forEach(b=>b.onclick=()=>{
    const t = transpositions[+b.dataset.tsub]; if(!t) return;
    const devPly = (typeof t.dev === 'number') ? t.dev : Math.max(0, (t.gapPly||0) - 1);
    const rIdx = (t.returnPk && t.line && t.line.keys) ? t.line.keys.indexOf(t.returnPk) : -1;
    const base = (t.line && t.line.sans) ? t.line.sans.slice(0, Math.max(1, rIdx > 0 ? rIdx : (t.returnPly || 1))) : (t.prefix||[]).slice(0, devPly);
    drillSubtreeFromPath(canonicalSubtreePrefix(base, t.line, t.returnPk, undefined, t.gid, t.side), t.side, t.gid);
  });
  out.querySelectorAll('[data-tdrill]').forEach(b=>b.onclick=()=>{
    const t = transpositions[+b.dataset.tdrill];
    if(!t || typeof startWorkout !== 'function') return;
    const ok = startWorkout('transpose', { hubPk: t.returnPk, side: t.side, gid: t.gid })
      || startWorkout('transpose', { side: t.side, gid: t.gid });
    if(ok){
      closeOverlayPanelsForPlay({ skipRender: true });
      if(typeof syncDrillPauseState === 'function') syncDrillPauseState();
      try{ window.scrollTo({top:0, behavior: prefersReducedMotion() ? 'auto' : 'smooth'}); }catch(e){}
    } else {
      closeOverlayPanelsForPlay({ skipRender: true });
      if(typeof syncDrillPauseState === 'function') syncDrillPauseState();
      openWorkoutSheet('No transposition hubs available for that line right now.');
    }
  });

  // Wire Section 5: In-Book Hesitations
  out.querySelectorAll('[data-hlearn]').forEach(b=>b.onclick=()=>{
    const x = hesitations[+b.dataset.hlearn];
    if(x && x.line) openLineInLearn(x.line, x.k);
  });
  out.querySelectorAll('[data-hsub]').forEach(b=>b.onclick=()=>{
    const x = hesitations[+b.dataset.hsub];
    if(x) drillSubtreeFromPath(canonicalSubtreePrefix(x.prefix, x.line, x.pk, undefined, x.gid, x.side), x.side, x.gid);
  });
  out.querySelectorAll('[data-hpress]').forEach(b=>b.onclick=()=>{
    const x = hesitations[+b.dataset.hpress];
    if(!x) return;
    if(typeof unlockAudioCtx==='function') unlockAudioCtx();
    if(typeof startWorkout==='function'){
      const focusLine = (x.line && isActiveLine(x.line) && tierOf(x.line) !== 'off') ? x.line : null;
      const ok = startWorkout('pressure', { sub:'blitz', focusLine, focusPk: focusLine ? x.pk : '' });
      closeOverlayPanelsForPlay({ skipRender: true });
      if(typeof syncDrillPauseState==='function') syncDrillPauseState();
      if(!ok) openWorkoutSheet('No active positions available for Pressure yet.');
      else try{ window.scrollTo({top:0, behavior: prefersReducedMotion() ? 'auto' : 'smooth'}); }catch(e){}
    }
  });

  // Wire Section 6: Struggling Book Horizons
  out.querySelectorAll('[data-shspar]').forEach(b=>b.onclick=()=>{
    const sh = strugglingHorizons[+b.dataset.shspar];
    if(sh && sh.line) sparFromLeaf(sh.line);
  });
  out.querySelectorAll('[data-shlearn]').forEach(b=>b.onclick=()=>{
    const sh = strugglingHorizons[+b.dataset.shlearn];
    if(sh && sh.line) openLineInLearn(sh.line, sh.line.moves.length);
  });

  // Wire Section 7 & 8: Mix Blind Spots & Non-Core Repertoire Hits
  const enableHitGid = item => {
    if(!item || !item.gid) return;
    if(!S.activeGids.includes(item.gid)){
      penalizeIfDirty();
      S.activeGids.push(item.gid);
      savePrefs();
      rebuildRepertoire();
      if(typeof seedPosM === 'function') seedPosM();
      const { conflicts, conflictGids } = findActiveConflicts();
      if(conflictGids.has(item.gid)){
        const c = conflicts.find(x => x.a.gid === item.gid || x.b.gid === item.gid);
        const mv = c ? (Math.floor(c.ply/2)+1+(c.ply%2?'...':'.')) : '';
        setMsg('⚠️ Enabled ' + (item.name || item.gid) + ', but it conflicts with active Core' + (c ? (' at ' + mv + ' (' + c.sanA + ' vs ' + c.sanB + ')') : '') + ' — resolve in Core & Sidelines.', 'bad');
        showToast('Enabled with Core conflict — check Core & Sidelines');
      } else {
        setMsg('✅ Enabled ' + (item.name || item.gid) + ' in active Mix!', 'ok');
        showToast('Enabled ' + (item.name || item.gid) + ' in Mix');
      }
      refreshDailySnap();
      renderActiveMixChips();
      buildTabs(); buildStructSel(); buildSel();
      refreshGameScanAfterChange();
      render();
    }
  };
  const promoteHitLine = item => {
    if(!item || item.reason === 'trap' || !item.sampleLine) return;
    const ln = ALL.find(x => x.id === item.sampleLine.id) || item.sampleLine;
    if(!ln || ln.k === 'p') return;
    const cf = findCoreConflict(ln);
    if(cf){
      const mv = Math.floor(cf.ply/2)+1+(cf.ply%2?'...':'.');
      setMsg('⚠️ Cannot promote "' + ln.n + '": conflicts at ' + mv + ' with Core "' + cf.line.group + ' · ' + cf.line.n + '" (' + cf.san + ' vs ' + ln.sans[cf.ply] + ').', 'bad');
      showToast('Core conflict at ' + mv + ' with ' + cf.line.n);
      render();
      return;
    }
    if(setLineTier(ln, 'core')){
      setMsg('⭐ Promoted "' + ln.n + '" to Core!', 'ok');
      showToast('Promoted "' + ln.n + '" to Core');
      refreshGameScanAfterChange();
      render();
    }
  };
  out.querySelectorAll('[data-bsenable]').forEach(b=>b.onclick=()=>{ enableHitGid(blindSpots[+b.dataset.bsenable]); });
  out.querySelectorAll('[data-bspromote]').forEach(b=>b.onclick=()=>{ promoteHitLine(blindSpots[+b.dataset.bspromote]); });
  out.querySelectorAll('[data-nclearn]').forEach(b=>b.onclick=()=>{
    const nc = nonCoreHits[+b.dataset.nclearn];
    if(nc && nc.sampleLine) openLineInLearn(nc.sampleLine, Math.min(nc.maxDepth || nc.sampleLine.moves.length, nc.sampleLine.moves.length));
  });
  out.querySelectorAll('[data-ncenable]').forEach(b=>b.onclick=()=>{ enableHitGid(nonCoreHits[+b.dataset.ncenable]); });
  out.querySelectorAll('[data-ncpromote]').forEach(b=>b.onclick=()=>{ promoteHitLine(nonCoreHits[+b.dataset.ncpromote]); });
}


// ======================= PROFILE SWITCHER & ANDROID BACK (v15) =======================
function updateProfileBtn(){
  const p = currentProfile();
  if($('profileBtn') && p){
    $('profileBtn').innerHTML = '<span class="prof-name">' + escHtml(p.icon + ' ' + p.name) + '</span><span class="prof-caret" aria-hidden="true">▾</span>';
  }
}
function profileStatsSummary(pid){
  try{
    if(pid === PROFILE_ID){
      const pool = ALL.filter(l=>isActiveLine(l) && tierOf(l)!=='off');
      const prac = pool.filter(l=>!isNew(l)).length;
      const lck = pool.filter(l=>!isLearning(recOf(l)) && (recOf(l).ivl||0)>=1).length;
      const mast = pool.filter(isMastered).length;
      return prac ? (prac+' practiced · '+lck+' locked · '+mast+' mastered') : 'Fresh profile';
    }
    const st = JSON.parse(localStorage.getItem('reps.p.'+pid+'.st')||'{}') || {};
    const vals = Object.values(st).filter(r=>r && ((r.reps||0)>0 || (r.lapses||0)>0 || r.seen));
    const lck = vals.filter(r=>!isLearning(r) && (r.ivl||0)>=1).length;
    const mast = vals.filter(r=>!isLearning(r) && ((r.ivl||0)>=3 || (r.S||0)>=3)).length;
    return vals.length ? (vals.length+' practiced · '+lck+' locked · '+mast+' mastered') : 'Fresh profile';
  }catch(e){ return 'Fresh profile'; }
}
function renderProfileModal(welcome){
  const list=$('profList'); if(!list) return;
  $('profModalTitle').textContent = welcome ? "Who's training?" : 'Switch Profile';
  $('profCloseBtn').style.display = welcome ? 'none' : '';
  list.innerHTML = PROFILES.list.map(p=>{
    const on = !welcome && p.id === PROFILE_ID;
    const pKeyMeta = p.preset || p.id;
    const hasPresetMeta = typeof PROFILE_PRESET_META !== 'undefined' && PROFILE_PRESET_META && typeof hasOwn === 'function' && hasOwn(PROFILE_PRESET_META, pKeyMeta);
    const meta = (hasPresetMeta && typeof getProfilePresetMeta === 'function') ? getProfilePresetMeta(pKeyMeta) : null;
    const desc = (meta && meta.desc) ? meta.desc : (p.preset==='nara' ? 'Scotch + Sicilian Dragon + active mix' : (p.preset==='yatta' ? 'Italian + Dragon + QGD + Alapin + Scandi/French/vs Caro' : 'Custom repertoire'));
    return '<button class="prof-card'+(on?' on':'')+'" data-pid="'+escHtml(p.id)+'">' +
      '<span class="p-ico">'+escHtml(p.icon||'♟')+'</span>' +
      '<div class="p-meta"><div class="p-name">'+escHtml(p.name)+'</div><div class="p-desc">'+escHtml(desc)+' · '+escHtml(profileStatsSummary(p.id))+'</div></div>' +
      (on?'<span class="p-tag">ACTIVE</span>':'') +
    '</button>';
  }).join('');
  list.querySelectorAll('[data-pid]').forEach(b=>{
    b.onclick = ()=>{
      const ok = switchProfile(b.dataset.pid);
      if(ok !== false){
        $('profileModal').style.display='none';
        SHOW_FIRST_LAUNCH=false;
        if(typeof closeDialogFocus==='function') closeDialogFocus($('profileModal'));
        if(typeof syncNativeStreakWidget==='function') syncNativeStreakWidget();
        if(typeof flushPendingFivePipLaunch==='function') flushPendingFivePipLaunch();
      }
      if(typeof syncDrillPauseState==='function') syncDrillPauseState();
    };
  });
}
function guardSameProfileSwitch(){
  const stillDirty = (typeof hasDirtyProfileStores === 'function')
    ? hasDirtyProfileStores()
    : (typeof DIRTY_STORE !== 'undefined' && [...DIRTY_STORE].some(k => k !== 'profiles'));
  if(stillDirty){
    if(typeof flushDirtyStorageNow === 'function') flushDirtyStorageNow();
    const stillDirtyAfter = (typeof hasDirtyProfileStores === 'function')
      ? hasDirtyProfileStores()
      : (typeof DIRTY_STORE !== 'undefined' && [...DIRTY_STORE].some(k => k !== 'profiles'));
    if(stillDirtyAfter){
      setMsg('⚠️ Could not save current profile data — free storage or export a backup before switching profiles.', 'bad');
      showToast('Profile switch aborted: unsaved data');
      render();
      return false;
    }
  }
  return true;
}
function flushSwitch(){
  save(); saveNotes(); saveBlitz(); saveStudyTime(); savePatches(); savePosErr(); savePosM(); saveDailyStat(); savePrefs(); saveGapSkip(); saveProfileTiers(); saveRevlog();
  if(typeof saveWorkoutRec==='function') saveWorkoutRec();
  flushDirtyStorageNow();
  const stillDirty = (typeof hasDirtyProfileStores === 'function')
    ? hasDirtyProfileStores()
    : (typeof DIRTY_STORE !== 'undefined' && [...DIRTY_STORE].some(k => k !== 'profiles'));
  if(stillDirty){
    setMsg('⚠️ Could not save current profile data — free storage or export a backup before switching profiles.', 'bad');
    showToast('Profile switch aborted: unsaved data');
    render();
    return false;
  }
  return true;
}
function prepProfileSwitchExit(){
  exitSandbox(true);
  cancelBlitzRun();
  if(typeof exitWorkout==='function') exitWorkout(true);
  exitRivalryAndLockInModes();
  S.lastOwnSharedCode='';
}
function switchProfile(pid){
  if(!PROFILES.list.some(p=>p.id===pid)) return false;
  if(SHOW_FIRST_LAUNCH){
    if(pid===PROFILE_ID){
      SHOW_FIRST_LAUNCH = false;
      saveProfiles(); savePrefs();
      if(typeof seedPosM==='function') seedPosM();
      saveDailyStat();
      return true;
    }
    SHOW_FIRST_LAUNCH = false;
    if(typeof cancelDiskSaveTimer==='function') cancelDiskSaveTimer();
    prepProfileSwitchExit();
    PROFILE_ID = pid; PROFILES.active = pid; saveProfiles();
  } else {
    if(pid===PROFILE_ID) return guardSameProfileSwitch();
    if(!flushSwitch()) return false;
    penalizeIfDirty();
    if(!flushSwitch()) return false;
    if(typeof cancelDiskSaveTimer==='function') cancelDiskSaveTimer();
    prepProfileSwitchExit();
    PROFILE_ID = pid; PROFILES.active = pid; saveProfiles();
  }
  if(typeof DIRTY_STORE !== 'undefined' && DIRTY_STORE.has('profiles')){
    showToast('Warning: could not persist active profile switch');
  }
  scheduleNativeMirror();
  abortGameFetch();
  if($('gmFetchBtn')) $('gmFetchBtn').disabled = false;
  if($('gmChessComBtn')){ $('gmChessComBtn').disabled = false; $('gmChessComBtn').textContent = '♟️ Sync Chess.com (Revenge & Book Kills)'; }
  if(typeof hideDuelClipBar==='function') hideDuelClipBar();
  S.spotDrill=false; S.spotQueue=[]; S.spotCur=null; S.retryQ=[]; S.retryQueuedAt={}; S.runSeq=0; S.runsSinceRetry=0; S.learnStreak=0; S.lastNewByGid={}; S.retryPly={}; S.retryLeft={}; S.spotOnly=new Set(); S.recentGids=[];
  S.newRot = { lastSide:'', focusStreak:{w:0,b:0}, recentNewGids:[], lastLineId:'' };
  S.mode='drill';
  if(document.querySelectorAll){
    document.querySelectorAll('#modeSeg button').forEach(x=>{
      x.classList.toggle('on', x.dataset.mode==='drill');
      x.classList.remove('blitz-on');
    });
  }
  if($('blitzHud')) $('blitzHud').style.display='none';
  if($('blitzOver')) $('blitzOver').style.display='none';
  if(S.blitz && typeof S.blitz === 'object'){
    S.blitz.score=0; S.blitz.streak=0; S.blitz.maxStreak=0; S.blitz.lives=3; S.blitz.missed=[]; S.blitz.lineMistake=false;
    if(S.blitz.usedIds && typeof S.blitz.usedIds.clear==='function') S.blitz.usedIds.clear();
    else S.blitz.usedIds=new Set();
  }
  S.tab=0; S.lastId=null; S.sel='random'; S._learnPinnedSel=false; S.struct='all'; S.altBranch=null; S.treePath=[]; S.treeSide='all'; S.treeView='tree'; S.treeContrast=null; S.lesson=null; S.subtreeFilter=null;
  if($('q')) $('q').value='';
  if($('results')){ $('results').style.display='none'; $('results').innerHTML=''; }
  RES=[];
  if(typeof PENDING_AI_PATCH !== 'undefined') PENDING_AI_PATCH=null;
  if(typeof PARSED_PGN !== 'undefined') PARSED_PGN=[];
  if($('aiPatchText')) $('aiPatchText').value='';
  if($('aiApplyBtn')) $('aiApplyBtn').disabled=true;
  if($('aiPreview')){ $('aiPreview').style.display='none'; $('aiPreview').innerHTML=''; }
  if($('aiOutWrap')) $('aiOutWrap').style.display='none';
  if($('aiOutText')) $('aiOutText').value='';
  if($('pgnText')) $('pgnText').value='';
  if($('pgnImportBtn')) $('pgnImportBtn').disabled=true;
  if($('pgnPreview')){ $('pgnPreview').style.display='none'; $('pgnPreview').innerHTML=''; }
  if($('syncBox')) $('syncBox').style.display='none';
  if($('syncText')) $('syncText').value='';
  if($('auditOut')){ $('auditOut').style.display='none'; $('auditOut').innerHTML=''; }
  if($('treePanel')) $('treePanel').style.display='none';
  if($('treeTogBtn')) $('treeTogBtn').classList.remove('on');
  if($('statsPanel')) $('statsPanel').style.display='none';
  if($('statsTogBtn')) $('statsTogBtn').classList.remove('on');
  if($('filterPanel')){
    $('filterPanel').style.display='none';
    if(window.__syncFilterBtn) window.__syncFilterBtn();
    else if($('filterTogBtn')) $('filterTogBtn').classList.remove('on');
  }
  if($('repModal')) $('repModal').style.display='none';
  if(typeof REP_UI !== 'undefined' && REP_UI){ REP_UI.open = false; REP_UI.isNewProfile = false; }
  if($('helpModal')){ $('helpModal').style.display='none'; if(typeof closeDialogFocus==='function') closeDialogFocus($('helpModal'), true); }
  if($('workoutSheet')){ $('workoutSheet').style.display='none'; if(typeof closeDialogFocus==='function') closeDialogFocus($('workoutSheet'), true); }
  if(typeof closeDialogFocus==='function'){ closeDialogFocus($('repModal'), true); closeDialogFocus($('profileModal'), true); }
  if(typeof dismissPromoModal==='function') dismissPromoModal();
  else if($('promoModal') && $('promoModal').remove) $('promoModal').remove();
  if(document.querySelectorAll){
    document.querySelectorAll('.drawer.open').forEach(d=>d.classList.remove('open'));
    document.querySelectorAll('.tb-tabs button[data-dr].on').forEach(x=>x.classList.remove('on'));
  }
  S.uiPauseOverride = false;
  if(typeof syncDrillPauseState==='function') syncDrillPauseState();
  if(typeof GAME_REPLAY_CACHE !== 'undefined' && GAME_REPLAY_CACHE && typeof GAME_REPLAY_CACHE.clear === 'function') GAME_REPLAY_CACHE.clear();
  clearTreePreviewState(); S.tacDiff=''; S.startReason=''; S.lastFinish=null; S.sessionStats={done:0,lockedIn:0,goalToasted:false}; S.todayDay=''; if(S.todayBeforeS) S.todayBeforeS.clear(); if(S.todayNewAutoPks) S.todayNewAutoPks.clear(); sessionSec=0; sessionLastActiveAt=Date.now(); sessionDayKey=localDayKey(); GAME_SCAN=null;
  loadPrefsForProfile();
  loadStorage();
  migrateSt15();
  migrateSt16();
  migrateSt17();
  migrateSt18();
  migrateSt23();
  if(typeof migrateSt38==='function') migrateSt38();
  applyTheme(S.theme);
  rebuildRepertoire();
  migratePosKeysForLegalEp();
  seedPosM();
  if(typeof reconcileAutoSnapCap==='function') reconcileAutoSnapCap();
  if(typeof recomputeGameScan === 'function') recomputeGameScan();
  if($('gmUser')){
    try{
      const gu = readGmUsers();
      const cacheLi = (typeof GAME_CACHE !== 'undefined' && GAME_CACHE && GAME_CACHE.users && GAME_CACHE.users.li) || '';
      const cacheUser = (typeof GAME_CACHE !== 'undefined' && GAME_CACHE && GAME_CACHE.user) || '';
      $('gmUser').value = gu.li || gu.cc || cacheLi || cacheUser || '';
    }catch(e){}
  }
  if($('gmText')) $('gmText').value='';
  syncGamesDrawerUI();
  if(GAME_SCAN){
    renderGameScan();
  } else if($('gmOut')){
    $('gmOut').style.display='none'; $('gmOut').innerHTML='';
  }
  if(typeof refreshPgnGrp==='function') refreshPgnGrp();
  if(typeof refreshPgnExpScope==='function') refreshPgnExpScope();
  renderActiveMixChips();
  buildFilt(); buildStructSel(); buildTabs(); buildSel();
  updateBackupStatus(); renderStudyTime(); updateProfileBtn(); applyAdvToolsUI();
  if(typeof syncNativeStreakWidget === 'function') syncNativeStreakWidget();
  setMsg('Switched to '+currentProfile().name,'info');
  startLine(true);
  return true;
}

// ======================= v16: TOAST, FINISH CARD & 2-LEVEL REPERTOIRE CUSTOMIZER =======================
let TOAST_TIMER = null;
function showToast(txt){
  const el = $('milestoneToast');
  if(!el || !txt) return;
  el.textContent = txt;
  el.classList.add('show');
  if(TOAST_TIMER) clearTimeout(TOAST_TIMER);
  TOAST_TIMER = setTimeout(()=>{ el.classList.remove('show'); }, 2600);
}

function buildFinishCardHtml(){
  const lf = S.lastFinish;
  if(!lf || !S.line || lf.line.id !== S.line.id) return '';
  if(!S.done && !(S.graded && S.ply >= (lf.stageEndPly || S.line.moves.length))) return '';
  if(lf.mode === 'learn'){
    return '<div class="fc-box">' +
      '<div class="fc-top"><span class="fc-acc ok">Lesson Complete</span><span class="fc-time">'+lf.totalUser+' moves · '+lf.elapsedSec+'s</span></div>' +
      (S.line.i ? '<div class="fc-recap">'+escHtml(S.line.i)+'</div>' : '') +
      '<button class="fc-cta" id="fcDrillBtn">⚡ Drill This Line</button>' +
    '</div>';
  }
  const pct = lf.totalUser ? Math.round((lf.cleanCnt / lf.totalUser) * 100) : 100;
  if(lf.mode === 'intro'){
    const smI = (lf.stageEndPly > 0 && lf.stageEndPly < S.line.moves.length && typeof stageMetaForLine === 'function')
      ? stageMetaForLine(S.line, lf.stageEndPly) : null;
    const stageBadgeI = (smI && smI.isStaged) ? ('<div class="fc-hi"><span>Stage ' + smI.stageNum + ' · ply ' + lf.stageEndPly + '/' + S.line.moves.length + '</span></div>') : '';
    return '<div class="fc-box">' +
      '<div class="fc-top"><span class="fc-acc ok">Moves Seen · '+lf.totalUser+' moves</span><span class="fc-time">'+lf.elapsedSec+'s</span></div>' +
      '<div class="fc-srs"><span class="fc-chip">New</span><span class="fc-arrow">→</span><span class="fc-chip lrn">Learning · '+ankiCfg().learnSteps[0]+'m lock-in</span></div>' +
      stageBadgeI +
      (S.line.i ? '<div class="fc-recap">'+escHtml(S.line.i)+'</div>' : '') +
    '</div>';
  }
  if(lf.mode === 'extIntro'){
    return '<div class="fc-box">' +
      '<div class="fc-top"><span class="fc-acc ok">New Tail Seen · '+lf.totalUser+' moves</span><span class="fc-time">'+lf.elapsedSec+'s</span></div>' +
      '<div class="fc-srs"><span class="fc-chip">Extended</span><span class="fc-arrow">→</span><span class="fc-chip lrn">'+ankiCfg().learnSteps[0]+'m tail check · FSRS kept</span></div>' +
      (S.line.i ? '<div class="fc-recap">'+escHtml(S.line.i)+'</div>' : '') +
    '</div>';
  }
  if(lf.mode === 'stageIntro'){
    const smS = (lf.stageEndPly > 0 && lf.stageEndPly < S.line.moves.length && typeof stageMetaForLine === 'function')
      ? stageMetaForLine(S.line, lf.stageEndPly) : null;
    const stageBadgeS = (smS && smS.isStaged) ? ('<div class="fc-hi"><span>Stage ' + smS.stageNum + ' · ply ' + lf.stageEndPly + '/' + S.line.moves.length + '</span></div>') : '';
    return '<div class="fc-box">' +
      '<div class="fc-top"><span class="fc-acc ok">New Stage Seen · '+lf.totalUser+' moves</span><span class="fc-time">'+lf.elapsedSec+'s</span></div>' +
      '<div class="fc-srs"><span class="fc-chip">Stage</span><span class="fc-arrow">→</span><span class="fc-chip lrn">'+ankiCfg().learnSteps[0]+'m stage check · FSRS kept</span></div>' +
      stageBadgeS +
      (S.line.i ? '<div class="fc-recap">'+escHtml(S.line.i)+'</div>' : '') +
    '</div>';
  }
  if(lf.mode === 'practice'){
    return '<div class="fc-box">' +
      '<div class="fc-top"><span class="fc-acc '+(lf.ok?'ok':'warn')+'">'+(lf.ok?'Practice Replay Clean':'Practice Replay')+' · '+lf.cleanCnt+'/'+lf.totalUser+'</span><span class="fc-time">'+lf.elapsedSec+'s</span></div>' +
      (S.line.i ? '<div class="fc-recap">'+escHtml(S.line.i)+'</div>' : '') +
    '</div>';
  }
  if(lf.mode === 'reinforce'){
    return '<div class="fc-box">' +
      '<div class="fc-top"><span class="fc-acc '+(lf.ok?'ok':'warn')+'">'+(lf.ok?'Slip Reinforced':'Retry Again')+' · '+lf.cleanCnt+'/'+lf.totalUser+'</span><span class="fc-time">'+lf.elapsedSec+'s</span></div>' +
      (S.line.i ? '<div class="fc-recap">'+escHtml(S.line.i)+'</div>' : '') +
    '</div>';
  }
  if(lf.mode === 'fivePip'){
    const rows = Array.isArray(lf.results) ? lf.results : [];
    const streakTxt = lf.streakLocked ? ('🔥 Streak Locked In · ' + (lf.streak || 0) + 'd') : '5-Pip Run Complete';
    return '<div class="fc-box">' +
      '<div class="fc-top"><span class="fc-acc '+(lf.streakLocked?'ok':'warn')+'">'+escHtml(streakTxt)+'</span><span class="fc-time">'+Number(lf.cleanCnt||0)+'/'+Number(lf.total||rows.length)+' clean · '+Number(lf.elapsedSec||0)+'s</span></div>' +
      (rows.length ? ('<div class="fc-pip-list">' + rows.map((it, idx) => {
        const cls = it.ok ? 'ok' : 'slip';
        const stTxt = (it.ok ? '✓ ' : '↺ ') + Number(it.sec || 0) + 's';
        return '<div class="fc-pip-row"><span class="fc-pip-n">' + (idx + 1) + '. ' + escHtml(it.name || 'Line') + '</span><span class="fc-pip-st ' + cls + '">' + escHtml(stTxt) + '</span></div>';
      }).join('') + '</div>') : '') +
      '<div class="fc-hi">' +
        '<button id="fcFivePipDoneBtn" type="button" class="fc-act fc-act-acc">Done</button>' +
        '<button id="fcFivePipPinBtn" type="button" class="fc-act">📌 Add 2x1 Widget</button>' +
      '</div>' +
    '</div>';
  }
  if(lf.mode === 'ghostDuel' && lf.duel){
    const myS = (Number(lf.myElapsedMs || 0) / 1000).toFixed(1);
    const broS = (Number(lf.isClash ? lf.broElapsedMs : lf.duel.elapsedMs) / 1000).toFixed(1);
    const mySl = Number(lf.mySlips || 0);
    const broSl = Number(lf.isClash ? lf.broSlips : lf.duel.slips || 0);
    const isFreshClash = !!(lf.isClash && lf.isFreshCreate);
    const isTie = !!lf.tie;
    const winCls = (isFreshClash || lf.won) ? 'ok' : (isTie ? 'warn' : 'warn');
    const winTxt = lf.isClash
      ? (isFreshClash ? '⚔️ 3-Line Hub Clash Ready!' : (isTie ? '🤝 Hub Clash Draw!' : (lf.won ? '🏆 Hub Clash Won!' : '👻 Bro Held the Clash!')))
      : (isTie ? '🤝 Ghost Duel Draw!' : (lf.won ? '🏆 Ghost Duel Won!' : '👻 Bro Held the Ghost!'));
    const rec = (typeof RIVAL_REC !== 'undefined' && RIVAL_REC) ? RIVAL_REC : null;
    const recTxt = rec
      ? (lf.isClash
        ? ('Clash ' + (rec.clashW || 0) + '-' + (rec.clashL || 0) + '-' + (rec.clashD || 0))
        : ('Duels ' + (rec.duelW || 0) + '-' + (rec.duelL || 0) + '-' + (rec.duelD || 0)))
      : '';
    const clashRows = (lf.isClash && lf.clash && Array.isArray(lf.clash.results))
      ? ('<div class="fc-pip-list">' + lf.clash.results.map((it, idx) => {
          const itemS = (Number(it.elapsedMs || 0) / 1000).toFixed(1);
          const sl = Number(it.slips || 0);
          return '<div class="fc-pip-row"><span class="fc-pip-n">' + (idx + 1) + '. ' + escHtml(it.name || 'Line') + '</span><span class="fc-pip-st ' + (sl === 0 ? 'ok' : 'slip') + '">' + escHtml(itemS + 's · ' + sl + ' slip' + (sl === 1 ? '' : 's')) + '</span></div>';
        }).join('') + '</div>')
      : '';
    const copyLbl = lf.isClash ? (isFreshClash ? '📤 Copy OR2 Challenge' : '📤 Copy OR2 Reply') : '📤 Copy Reply Code';
    const rematchLbl = lf.isClash ? '↺ Rematch Clash' : '↺ Rematch Ghost';
    return '<div class="fc-box">' +
      '<div class="fc-top"><span class="fc-acc '+winCls+'">'+escHtml(winTxt)+'</span><span class="fc-time">'+escHtml(isFreshClash ? (myS+'s total') : (myS+'s vs '+broS+'s'))+'</span></div>' +
      '<div class="fc-srs"><span class="fc-chip '+((isFreshClash||lf.won)?'rev':'lrn')+'">You: '+escHtml(myS+'s · '+mySl+' slip'+(mySl===1?'':'s'))+'</span>' +
        (isFreshClash ? '' : ('<span class="fc-arrow">vs</span><span class="fc-chip">Bro: '+escHtml(broS+'s · '+broSl+' slip'+(broSl===1?'':'s'))+'</span>')) +
        (recTxt ? ('<span class="fc-ease">'+escHtml(recTxt)+'</span>') : '') + '</div>' +
      clashRows +
      '<div class="fc-hi">' +
        '<button id="fcCopyReplyDuelBtn" type="button" class="fc-act">'+escHtml(copyLbl)+'</button>' +
        '<button id="fcRematchDuelBtn" type="button" class="fc-act">'+escHtml(rematchLbl)+'</button>' +
        '<span id="fcDuelCopyTip" class="bh-copy-tip" role="status" aria-live="polite" style="display:none"></span>' +
      '</div>' +
      (S.line.i ? '<div class="fc-recap">'+escHtml(S.line.i)+'</div>' : '') +
    '</div>';
  }
  // mode === 'drill'
  const r = lf.res, b = lf.before;
  const slipMv = lf.firstSlipPly >= 0 ? fmtPlySan(S.line, lf.firstSlipPly) : '';
  const effQ = lf.overridden ? (lf.overridden === 'easy' ? 'good' : 'again') : lf.q;
  const accCls = (effQ==='good' || effQ==='easy') ? 'ok' : ((effQ==='hard'||effQ==='partial') ? 'warn' : 'bad');
  const accTxt = lf.q==='easy'
    ? (lf.cleanCnt+'/'+lf.totalUser+' clean · '+(r && r.autoEasy ? 'Fluent' : 'Easy'))
    : (lf.isHesitation
      ? (lf.cleanCnt+'/'+lf.totalUser+' clean · slow recall')
      : (lf.q==='good'
        ? (lf.cleanCnt+'/'+lf.totalUser+' clean · '+pct+'%')
        : (lf.cleanCnt+'/'+lf.totalUser+' · '+(lf.q==='partial'?'Partial':(lf.q==='hard'?'Hard':'Again'))+(slipMv?' at '+slipMv:''))));
  const chipCls = st => st==='review'?'rev':(st==='relearning'?'rel':'lrn');
  let srsHtml = '<span class="fc-chip '+chipCls(b.state)+'">'+escHtml(fmtStateLabel(b.state, b.ivl))+'</span>' +
    '<span class="fc-arrow">→</span>' +
    '<span class="fc-chip '+chipCls(r.state)+'">'+escHtml(fmtStateLabel(r.state, r.ivl))+'</span>';
  if(r.warmup) srsHtml += '<span class="fc-ease">warm-up</span>';
  else if(r.stageIntroRetry) srsHtml += '<span class="fc-ease">new stage retry · '+ankiCfg().learnSteps[0]+'m (schedule kept)</span>';
  else if(r.retryCleared) srsHtml += '<span class="fc-ease">retry cleared</span>';
  else if(r.peekConfirm) srsHtml += '<span class="fc-ease">1d peek confirm · S '+((r.S||0).toFixed(1))+'d · D '+((r.D||5).toFixed(1))+'</span>';
  else if(r.sameDayRepeat) srsHtml += '<span class="fc-ease">same-day practice</span>';
  else if(r.partialConfirm) srsHtml += '<span class="fc-ease">1d confirm · S '+((r.S||0).toFixed(1))+'d · D '+((r.D||5).toFixed(1))+'</span>';
  else if(lf.q==='partial' && r.early) srsHtml += '<span class="fc-ease">early practice · FSRS kept</span>';
  else if(r.early) srsHtml += '<span class="fc-ease">early · S '+((r.S||0).toFixed(1))+'d · D '+((r.D||5).toFixed(1))+'</span>';
  else if((r.S||0) > 0) srsHtml += '<span class="fc-ease">S '+((r.S||0).toFixed(1))+'d · D '+((r.D||5).toFixed(1))+'</span>';
  else srsHtml += '<span class="fc-ease">D '+((r.D||5).toFixed(1))+'</span>';

  const whyHtml = (!lf.overridden && lf.gradeReason)
    ? '<div class="fc-why">'+escHtml(lf.gradeReason)+'</div>'
    : '';

  const his = [];
  const cue = (typeof pickBreakthroughCue === 'function') ? pickBreakthroughCue(lf) : null;
  if(cue) his.push('<span class="fc-cue cue-'+escHtml(cue.kind)+'">'+escHtml(cue.text)+'</span>');
  (lf.highlights||[]).forEach(h=>{
    if(h && h.type !== 'fixed') his.push('<span>'+escHtml(h.text)+'</span>');
  });
  if(!cue && lf.newAuto > 0) his.push('<span>+'+lf.newAuto+' move'+(lf.newAuto>1?'s':'')+' now Automatic</span>');
  if(lf.stageEndPly > 0 && lf.stageEndPly < S.line.moves.length && typeof stageMetaForLine === 'function'){
    const smD = stageMetaForLine(S.line, lf.stageEndPly);
    if(smD && smD.isStaged) his.push('<span>Stage '+smD.stageNum+' · ply '+lf.stageEndPly+'/'+S.line.moves.length+'</span>');
  }
  if(lf.stageUnlocked){
    const unlTxt = (lf.stageNextPly >= S.line.moves.length)
      ? 'Full line unlocked on next review'
      : ('Next stage unlocked (ply '+lf.stageNextPly+'/'+S.line.moves.length+' on next review)');
    his.push('<span>'+escHtml(unlTxt)+'</span>');
  }
  if(lf.rewindDone) his.push('<span>'+(lf.rewindClean ? '🔒 Repair clean' : '🔒 Repair done')+'</span>');
  if(lf.walkthroughDone) his.push('<span>📖 Walkthrough done</span>');
  if(lf.stageRestaged && r.depthPly > 0 && S.line && S.line.moves){
    const smR = (typeof stageMetaForLine === 'function') ? stageMetaForLine(S.line, r.depthPly) : null;
    his.push('<span>Restaged · Stage '+((smR && smR.isStaged) ? smR.stageNum : 1)+'</span>');
  }
  if(lf.slowestMove && !lf.slowestMove.afk && lf.slowestMove.sec >= 4){
    his.push('<span class="slow">Slowest: '+escHtml(fmtPlySan(S.line, lf.slowestMove.ply))+' ('+lf.slowestMove.sec.toFixed(1)+'s)</span>');
  }
  const isStubborn = !!(r.leech || (r.lapses||0)>=3);
  if(r.leech) his.push('<span class="leech">Leech · '+r.lapses+' lapses</span>');
  else if(isStubborn) his.push('<span class="leech">Stubborn · '+r.lapses+' lapses</span>');
  const nowFc = Date.now();
  const inLockInFc = !!(S.lockIn && S.lockIn.active);
  let againToday = 0;
  if(lf.overridden !== 'easy' && effQ === 'again' && !inLockInFc && S.line && typeof REVLOG !== 'undefined' && Array.isArray(REVLOG)){
    const d0 = studyDayStart(nowFc), d1 = nextStudyDayStart(nowFc);
    for(let i = 0; i < REVLOG.length; i++){
      const e = REVLOG[i];
      if(e && e.id === S.line.id && e.q === 'again' && !e.abandoned && e.flag !== 'rc' && e.ts >= d0 && e.ts < d1){
        againToday++;
      }
    }
  }
  if(againToday >= 2){
    const ord = againToday === 2 ? '2nd' : (againToday === 3 ? '3rd' : (againToday + 'th'));
    his.push('<span class="leech">'+ord+' miss today · try Learn</span>');
    his.push('<button id="fcLearnSlipBtn" type="button" class="fc-act">📖 Step in Learn</button>');
  }
  if(!inLockInFc && lf.overridden !== 'easy'){
    if((lf.isCollapse || againToday >= 2) && !lf.walkthroughDone){
      const wtPly = Math.max(0, (typeof lf.firstSlipPly === 'number' && lf.firstSlipPly >= 0 ? lf.firstSlipPly : 0) - 2);
      const wtMoveNum = Math.floor(wtPly / 2) + 1;
      his.push('<button id="fcWalkthroughBtn" type="button" class="fc-act fc-act-acc">📖 Walkthrough from m'+wtMoveNum+'</button>');
    }
    if(typeof lf.firstSlipPly === 'number' && lf.firstSlipPly >= 4 && !lf.rewindDone){
      his.push('<button id="fcRepairBtn" type="button" class="fc-act">🔒 Repair 2 moves</button>');
    }
  }
  if(lf.lastWrong && !inLockInFc){
    his.push('<button id="fcCheckWrongBtn" type="button" class="fc-act fc-act-acc">Check '+escHtml(lf.lastWrong.badSan)+'</button>');
  }
  if(lf.confusion && lf.confusion.hubPk && !inLockInFc){
    his.push('<button id="fcCompareBtn" type="button" class="fc-act">⇄ Compare vs '+escHtml(lf.confusion.sisOpp || 'sister')+'</button>');
  }
  if(isStubborn && !inLockInFc && S.line && S.line.keys){
    his.push('<button id="fcFixWeakBtn" type="button" class="fc-act fc-act-bad">⚡ Fix weak move</button>');
  }
  if(!inLockInFc && ((r.lapses || 0) >= 4 || r.leech === 1) && S.line && typeof tierOf === 'function' && tierOf(S.line) === 'core'){
    his.push('<button id="fcParkBtn" type="button" class="fc-act">Park to Sideline</button>');
  }
  if(typeof encodeOr1GhostCode === 'function'){
    his.push('<button id="fcDuelBtn" type="button" class="fc-act">👻 Challenge Bro</button>');
    his.push('<span id="fcDuelCopyTip" class="bh-copy-tip" role="status" aria-live="polite" style="display:none"></span>');
  }
  const hiHtml = his.length ? '<div class="fc-hi">'+his.join('')+'</div>' : '';

  const easyIvl = easyPreviewIvl(b, nowFc, ankiCfg()).ivl;
  const hideEasy = lf.overridden !== 'easy' && typeof isEasyOverrideBlocked === 'function' && isEasyOverrideBlocked(lf, nowFc);
  const hideShaky = lf.overridden !== 'shaky' && (lf.q === 'again' || (r && r.grade === 'again'));
  const ovrHtml = (hideEasy && hideShaky && !lf.overridden) ? '' : (
    '<div class="fc-ovr"><span>Adjust:</span>' +
    (hideEasy ? '' : '<button id="fcEasyBtn" class="'+(lf.overridden==='easy'?'picked':'')+'">Too easy (→ '+fmtInterval(easyIvl)+')</button>') +
    (hideShaky ? '' : '<button id="fcShakyBtn" class="'+(lf.overridden==='shaky'?'picked':'')+'">Felt shaky (→ '+((b.state==='relearning'||(b.state==='review'&&!b.extPending))?ankiCfg().relearnSteps[0]:ankiCfg().learnSteps[0])+'m)</button>') +
    (lf.overridden ? '<span style="color:var(--ok)">Updated</span>' : '') +
    '</div>'
  );
  return '<div class="fc-box">' +
    '<div class="fc-top"><span class="fc-acc '+accCls+'">'+escHtml(accTxt)+'</span><span class="fc-time">'+lf.elapsedSec+'s</span></div>' +
    '<div class="fc-srs">'+srsHtml+'</div>' +
    whyHtml +
    hiHtml +
    (S.line.i ? '<div class="fc-recap">'+escHtml(S.line.i)+'</div>' : '') +
    ovrHtml +
  '</div>';
}

let FC_DUEL_COPY_TIMER = 0;
function showFcDuelCopyTip(txt){
  const tip = $('fcDuelCopyTip');
  if(tip){
    tip.textContent = txt;
    tip.style.display = 'inline';
    if(FC_DUEL_COPY_TIMER) clearTimeout(FC_DUEL_COPY_TIMER);
    FC_DUEL_COPY_TIMER = setTimeout(()=>{
      FC_DUEL_COPY_TIMER = 0;
      const t2 = $('fcDuelCopyTip');
      if(t2){ t2.textContent = ''; t2.style.display = 'none'; }
    }, 2200);
  } else {
    showToast(txt);
  }
}

function triggerPinStreakWidget(){
  let pinned = false;
  let supported = false;
  try{
    if(typeof window !== 'undefined' && window.AndroidBridge && typeof window.AndroidBridge.requestPinStreakWidget === 'function'){
      supported = true;
      pinned = !!window.AndroidBridge.requestPinStreakWidget();
    }
  }catch(e){}
  if(!supported) showToast('Home-screen widget pinning is available in the Android app.');
  else if(pinned) showToast('Follow the system prompt to pin the 2x1 Streak widget.');
  else showToast('Long-press your home screen -> Widgets -> Opening Reps Streak.');
}

function wireFinishCardHandlers(idea){
  if($('fcFivePipDoneBtn')) $('fcFivePipDoneBtn').onclick = () => {
    const lf = S.lastFinish;
    if(lf && typeof lf.prevTab === 'number' && Array.isArray(TABS) && TABS.length){
      S.tab = Math.max(0, Math.min(TABS.length - 1, lf.prevTab));
    }
    S.lastFinish = null;
    S.sel = 'random';
    closeOverlayPanelsForPlay({ skipRender: true });
    buildTabs(); buildStructSel(); buildSel();
    setMsg('', '');
    startLine(true);
    if(typeof syncDrillPauseState === 'function') syncDrillPauseState();
  };
  if($('fcFivePipPinBtn')) $('fcFivePipPinBtn').onclick = () => triggerPinStreakWidget();
  if($('fcDrillBtn')) $('fcDrillBtn').onclick = () => {
    const l = S.line; if(!l) return;
    closeOverlayPanelsForPlay({ skipRender: true });
    S.line = l; S.mode = 'drill';
    if(S._learnPinnedSel){ S.sel = 'random'; S._learnPinnedSel = false; }
    else { S.sel = l.id; }
    document.querySelectorAll('#modeSeg button').forEach(x=>{ x.classList.toggle('on', x.dataset.mode==='drill'); x.classList.remove('blitz-on'); });
    buildTabs(); buildSel(); startLine(false);
    if(typeof syncDrillPauseState === 'function') syncDrillPauseState();
  };
  if($('fcCopyReplyDuelBtn')) $('fcCopyReplyDuelBtn').onclick = async () => {
    const lf = S.lastFinish;
    if(!lf || !lf.replyCode) return;
    const label = lf.isClash ? 'OR2_CLASH' : 'OR1_GHOST';
    const ok = (typeof shareGhostCodeToClipboard === 'function')
      ? await shareGhostCodeToClipboard(label, lf.replyCode)
      : false;
    showFcDuelCopyTip(ok ? (lf.isClash ? 'Copied OR2 code!' : 'Copied reply code!') : lf.replyCode);
    if(ok) showToast(lf.isClash ? 'Copied OR2 Hub Clash code' : 'Copied Ghost Duel reply code');
  };
  if($('fcRematchDuelBtn')) $('fcRematchDuelBtn').onclick = () => {
    const lf = S.lastFinish;
    if(!lf || !lf.duel) return;
    closeOverlayPanelsForPlay({ skipRender: true });
    if(lf.isClash && lf.clash && typeof startHubClash === 'function'){
      startHubClash(lf.clash.isFreshCreate ? null : {
        matchedLines: lf.clash.lines,
        allMatched: true,
        items: lf.clash.broItems,
        totalSlips: lf.clash.broTotalSlips,
        totalElapsedMs: lf.clash.broTotalMs
      });
    } else if(typeof startGhostDuel === 'function'){
      startGhostDuel(lf.duel);
    }
    if(typeof syncDrillPauseState === 'function') syncDrillPauseState();
  };
  if($('fcDuelBtn')) $('fcDuelBtn').onclick = async () => {
    const lf = S.lastFinish;
    if(!S.line || typeof encodeOr1GhostCode !== 'function') return;
    const slips = (lf && lf.firstSlipPly >= 0) ? Math.max(1, (lf.totalUser || 0) - (lf.cleanCnt || 0)) : 0;
    const elapsedMs = Math.max(500, Math.round(((lf && lf.elapsedSec) || 1) * 1000));
    const code = encodeOr1GhostCode({ line: S.line, slips, elapsedMs });
    if(!code) return;
    const ok = (typeof shareGhostCodeToClipboard === 'function')
      ? await shareGhostCodeToClipboard('OR1_GHOST', code)
      : false;
    showFcDuelCopyTip(ok ? 'Copied!' : code);
    if(ok) showToast('Copied OR1 Ghost Duel code');
  };
  if($('fcRepairBtn')) $('fcRepairBtn').onclick = () => {
    closeOverlayPanelsForPlay({ skipRender: true });
    if(typeof startRewindPhase === 'function') startRewindPhase({ guided: false });
    if(typeof syncDrillPauseState === 'function') syncDrillPauseState();
  };
  if($('fcWalkthroughBtn')) $('fcWalkthroughBtn').onclick = () => {
    closeOverlayPanelsForPlay({ skipRender: true });
    if(typeof startRewindPhase === 'function') startRewindPhase({ guided: true });
    if(typeof syncDrillPauseState === 'function') syncDrillPauseState();
  };
  if($('fcLearnSlipBtn')) $('fcLearnSlipBtn').onclick = () => {
    if(!S.line) return;
    const lf = S.lastFinish;
    const sp = Math.max(0, (lf && typeof lf.firstSlipPly === 'number' && lf.firstSlipPly >= 0) ? lf.firstSlipPly : firstUserPlyOf());
    openLineInLearn(S.line, sp);
  };
  if($('fcCompareBtn')) $('fcCompareBtn').onclick = () => {
    const lf = S.lastFinish;
    const cf = lf && lf.confusion;
    if(!S.line || !cf || !cf.hubPk) return;
    const hubPly = Array.isArray(S.line.keys) ? S.line.keys.indexOf(cf.hubPk) : -1;
    if($('statsPanel')){ $('statsPanel').style.display = 'none'; if($('statsTogBtn')) $('statsTogBtn').classList.remove('on'); }
    if($('filterPanel')){ $('filterPanel').style.display = 'none'; if(window.__syncFilterBtn) window.__syncFilterBtn(); }
    if(document.querySelectorAll){
      document.querySelectorAll('.drawer.open').forEach(d => d.classList.remove('open'));
      document.querySelectorAll('.tb-tabs button[data-dr].on').forEach(tb => tb.classList.remove('on'));
    }
    if(S) S.uiPauseOverride = false;
    S.treeSide = S.line.side;
    S.treePath = (hubPly >= 0 && Array.isArray(S.line.sans)) ? S.line.sans.slice(0, hubPly) : [];
    S.treeView = 'contrast';
    S.treeContrast = {
      hubPk: cf.hubPk,
      side: cf.side || S.line.side,
      moveKeyA: cf.moveKeyA || '',
      moveKeyB: cf.moveKeyB || '',
      previewKey: 'hub',
      gid: cf.sameGid ? (S.line.gid || '') : '',
      fromFinish: true
    };
    if($('treePanel')) $('treePanel').style.display = 'block';
    if($('treeTogBtn')) $('treeTogBtn').classList.add('on');
    if(typeof renderTreePanel === 'function') renderTreePanel();
    if(typeof window !== 'undefined' && typeof window.__syncTreeBoard === 'function') window.__syncTreeBoard();
    if(typeof syncDrillPauseState === 'function') syncDrillPauseState();
    const tpEl = $('treePanel');
    if(tpEl && typeof tpEl.scrollIntoView === 'function'){
      try{ tpEl.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'nearest' }); }catch(e){}
    }
  };
  if($('fcCheckWrongBtn')) $('fcCheckWrongBtn').onclick = () => {
    if(S.lastFinish && S.lastFinish.lastWrong){
      closeOverlayPanelsForPlay({ skipRender: true });
      checkWrongMoveInSandbox(S.lastFinish.lastWrong);
      if(typeof syncDrillPauseState === 'function') syncDrillPauseState();
    }
  };
  if($('fcEasyBtn')) $('fcEasyBtn').onclick = () => overrideLastGrade('easy');
  if($('fcShakyBtn')) $('fcShakyBtn').onclick = () => overrideLastGrade('shaky');
  if($('fcParkBtn')) $('fcParkBtn').onclick = () => {
    const l = S.line; if(!l) return;
    closeOverlayPanelsForPlay({ skipRender: true });
    if(typeof exitActiveSubRunner === 'function') exitActiveSubRunner(true);
    PROFILE_TIERS[l.id] = 'extra';
    saveProfileTiers();
    if(typeof dropRetry === 'function') dropRetry(l.id);
    if(S.retryPly) delete S.retryPly[l.id];
    if(S.retryLeft) delete S.retryLeft[l.id];
    if(S.spotOnly && typeof S.spotOnly.delete === 'function') S.spotOnly.delete(l.id);
    if(S.sel === l.id) S.sel = 'random';
    if(typeof rebuildRepertoire === 'function') rebuildRepertoire();
    if(typeof seedPosM === 'function') seedPosM();
    refreshDailySnap();
    buildTabs(); buildStructSel(); buildSel();
    if($('gmOut') && $('gmOut').style.display !== 'none' && typeof refreshGameScanAfterChange === 'function') refreshGameScanAfterChange();
    if($('treePanel') && $('treePanel').style.display !== 'none' && typeof renderTreePanel === 'function'){ renderTreePanel(); if(window.__syncTreeBoard) window.__syncTreeBoard(); }
    showToast('Parked to Sideline: ' + l.n);
    startLine(true);
    if(typeof syncDrillPauseState === 'function') syncDrillPauseState();
  };
  if($('fcFixWeakBtn')) $('fcFixWeakBtn').onclick = () => {
    const l = S.line; if(!l || !l.keys) return;
    closeOverlayPanelsForPlay({ skipRender: true });
    if(typeof exitActiveSubRunner === 'function') exitActiveSubRunner(true);
    const now = Date.now(), want = l.side==='w'?0:1;
    let best = null;
    for(let k=want; k<l.moves.length; k+=2){
      const pk = l.keys[k], pe = pk && POS_ERR[pk];
      const st = pe ? posErrStatus(pe, now) : null;
      if(st && st.tier !== 'fixed'){
        const fan = (typeof spotPosFanout === 'function') ? spotPosFanout(l.side, pk) : 1;
        const wFan = st.weight * (1 + Math.log2(Math.max(1, fan)));
        if(!best || wFan > best.weight) best = { line:l, ply:k, key:pk, weight:wFan };
      }
    }
    if(!best){
      const fbPly = (S.lastFinish && S.lastFinish.firstSlipPly >= 0) ? S.lastFinish.firstSlipPly : want;
      best = { line:l, ply:fbPly, key:l.keys[fbPly], weight:1 };
    }
    S.spotDrill = true; S.spotQueue = [best]; S.spotTotal = 1; S.spotCleared = 0; S.spotCur = null;
    S.spotAvail = 1; S.spotScopeLabel = 'Weak Move';
    startLine(true);
    if(typeof syncDrillPauseState === 'function') syncDrillPauseState();
  };
}

function renderPlanQuizStructCard(w){
  const card = w && w.cur;
  if(!card || !Array.isArray(card.pqChoices)) return '';
  const rev = !!card.pqRevealed;
  const optsHtml = card.pqChoices.map((st, idx) => {
    let cls = 'wo-btn wo-pq-opt';
    if(rev){
      if(st === card.pqCorrectSt) cls += ' ok';
      else if(idx === card.pqPickedIdx) cls += ' bad';
    }
    return '<button type="button" class="' + cls + '" data-pq-choice="' + idx + '"' + (rev ? ' disabled' : '') + '>' + escHtml(st) + '</button>';
  }).join('');
  return '<div class="wo-pq-card">' +
    '<div class="wo-sec-hd"><span class="wo-sec-t">Identify Structure</span><span class="wo-sec-tag">Plan Tap</span></div>' +
    '<div class="wo-sec-desc">Which pawn structure defines this leaf position?</div>' +
    '<div class="wo-pq-opts">' + optsHtml + '</div>' +
  '</div>';
}

function formatWorkoutBadge(wo){
  if(!wo) return 'Workout';
  const kind = wo.kind || '';
  const sub = wo.sub || '';
  if(kind === 'pressure'){
    const tMap = { bullet:'Bullet', blitz:'Blitz', rapid:'Rapid' };
    return 'Pressure' + (tMap[sub] ? (' ' + tMap[sub]) : (sub ? (' ' + sub) : ''));
  }
  if(kind === 'cram'){
    const dMap = { expiring:'Expiring', horizon:'Horizon', traps:'Traps', leech:'Leech' };
    return 'Cram' + (dMap[sub] ? (' ' + dMap[sub]) : (sub ? (' ' + sub) : ''));
  }
  if(kind === 'gauntlet'){
    return 'Gauntlet' + (wo.hubLabel ? (' · ' + wo.hubLabel) : '');
  }
  if(kind === 'transpose'){
    return 'Transpose' + ((wo.cfg && wo.cfg.cold) ? ' Cold' : '');
  }
  if(kind === 'planquiz'){
    return 'Plan Tap' + (sub && sub !== 'mix' ? (' ' + sub.toUpperCase()) : '');
  }
  if(kind === 'shadow'){
    return 'Shadow ' + (wo.blindPlies === 4 ? '4-Ply' : '2-Ply') + (wo.fullBlind ? ' Blind' : '');
  }
  if(kind === 'curveball') return 'Curveball';
  if(kind === 'warmup') return '5-Min Warmup';
  if(kind === 'colorprep'){
    const sd = (wo.prepSide || (wo.cfg && wo.cfg.side) || sub) === 'b' ? 'Black' : 'White';
    return 'Color Prep · ' + sd;
  }
  return wo.label || kind || 'Workout';
}

function fmtPawns(cp){
  const v = (Number.isFinite(cp) ? cp : 0) || 0;
  return (v >= 0 ? '+' : '') + (v / 100).toFixed(2);
}

function workoutFinishCard(){
  const wo = S.workout;
  if(!wo) return '';
  const kind = wo.kind || '';
  const sub = wo.sub || '';
  const cleared = Number.isFinite(wo.cleared) ? wo.cleared : 0;
  const total = Number.isFinite(wo.total) ? wo.total : (Array.isArray(wo.queue) ? wo.queue.length : cleared);
  const fails = Number.isFinite(wo.fails) ? wo.fails : (Number.isFinite(wo.timeouts) ? wo.timeouts : 0);
  const streak = Number.isFinite(wo.bestStreak) ? wo.bestStreak : (Number.isFinite(wo.maxStreak) ? wo.maxStreak : (Number.isFinite(wo.streak) ? wo.streak : 0));
  const rec = (typeof WORKOUT_REC !== 'undefined' && WORKOUT_REC) ? WORKOUT_REC : {};
  let pbTxt = '0';
  if(kind === 'pressure'){
    const modeBest = sub === 'bullet' ? (rec.prBulletBest || 0) : (sub === 'rapid' ? (rec.prRapidBest || 0) : (rec.prBlitzBest || 0));
    pbTxt = modeBest + ' · streak ' + (rec.prStreakBest || 0);
  } else if(kind === 'cram'){
    pbTxt = (rec.crClearedBest || 0) + ' · ' + (rec.crCleanPctBest || 0) + '% clean';
  } else if(kind === 'gauntlet'){
    pbTxt = (rec.gaCleanBest || 0) + ' · ' + (rec.gaHubsCleared || 0) + ' hubs';
  } else if(kind === 'transpose'){
    pbTxt = 'streak ' + (rec.trStreakBest || 0) + ' · cold ' + (rec.trColdBest || 0);
  } else if(kind === 'planquiz'){
    pbTxt = (rec.pqPctBest || 0) + '% · streak ' + (rec.pqStreakBest || 0);
  } else if(kind === 'shadow'){
    pbTxt = '2p ' + (rec.sh2Best || 0) + ' · 4p ' + (rec.sh4Best || 0) + ' · blind ' + (rec.shBlindBest || 0);
  } else if(kind === 'curveball'){
    const cbRuns = Number.isFinite(rec.cbRuns) ? rec.cbRuns : 0;
    const waitingFirst = !!(wo.cb && wo.cb.waitingEval && cbRuns === 0);
    if(cbRuns === 0 || waitingFirst){
      pbTxt = '--';
    } else {
      const hasCp = (typeof hasCurveballCpPb === 'function')
        ? hasCurveballCpPb(rec)
        : (cbRuns > 0 && Number.isFinite(rec.cbBestCp) && rec.cbBestCp > -9999 && !((rec.cbHeldBest || 0) === 0 && rec.cbBestCp === 0));
      pbTxt = (rec.cbHeldBest || 0) + ' held · ' + (hasCp ? fmtPawns(rec.cbBestCp) : '--');
    }
  } else if(kind === 'warmup'){
    pbTxt = ((rec.wuBestSec || 0) > 0 ? (rec.wuBestSec + 's') : '--') + ' · streak ' + (rec.wuStreak || 0) + 'd';
  } else if(kind === 'colorprep'){
    pbTxt = (rec.totalRuns || 0) + ' total runs';
  }
  const clearedCls = (kind === 'colorprep' ? cleared > 0 : (total > 0 && cleared >= total)) ? ' ok' : '';
  const clearedVal = (kind === 'colorprep') ? String(cleared) : (cleared + '/' + total);
  const failsCls = fails > 0 ? ' bad' : '';
  const ho = (wo.handoff && typeof wo.handoff === 'object') ? wo.handoff : null;
  const prefix = (ho && Array.isArray(ho.prefixSans) && ho.prefixSans.length) ? ho.prefixSans
    : ((wo.cfg && Array.isArray(wo.cfg.prefixSans) && wo.cfg.prefixSans.length) ? wo.cfg.prefixSans
      : (Array.isArray(wo.prefixSans) && wo.prefixSans.length ? wo.prefixSans : []));
  let handoffHtml = '';
  if(kind === 'gauntlet'){
    handoffHtml = (prefix.length ? '<button type="button" class="wo-btn" id="woFinSubBtn">Drill Subtree</button>' : '') +
      '<button type="button" class="wo-btn" id="woFinSpotBtn">Spot Drill</button>' +
      '<button type="button" class="wo-btn" id="woFinLearnBtn">Learn</button>';
  } else if(kind === 'colorprep'){
    const curSide = (wo.prepSide || (wo.cfg && wo.cfg.side) || sub) === 'b' ? 'b' : 'w';
    const flipLbl = curSide === 'w' ? '♟ Prep Black 90s' : '♙ Prep White 90s';
    const hasMissed = fails > 0 || (Array.isArray(wo.queue) && wo.queue.some(c => c && c.missed)) || (Array.isArray(wo.results) && wo.results.some(r => r && r.missed));
    handoffHtml = (hasMissed ? '<button type="button" class="wo-btn" id="woFinSpotBtn">Spot Missed</button>' : '') +
      '<button type="button" class="wo-btn" id="woFinFlipColorBtn">' + escHtml(flipLbl) + '</button>';
  }
  let extraHtml = '';
  let licHtml = '';
  if(kind === 'curveball' && wo.cb){
    const cb = wo.cb;
    const movesTxt = Array.isArray(cb.userMoves) && cb.userMoves.length ? cb.userMoves.join(' ') : 'No punishment moves played';
    let evalTxt = '';
    if(cb.deltaCp !== null && Number.isFinite(cb.deltaCp)){
      const eb = (cb.evalBefore !== null && Number.isFinite(cb.evalBefore)) ? fmtPawns(cb.evalBefore) : '--';
      const ea = (cb.evalAfter !== null && Number.isFinite(cb.evalAfter)) ? fmtPawns(cb.evalAfter) : '--';
      evalTxt = 'Eval ' + eb + ' -> ' + ea + ' (delta ' + fmtPawns(cb.deltaCp) + ')';
    } else if(cb.waitingEval){
      evalTxt = 'Checking final position with offline Stockfish...';
    } else {
      evalTxt = 'Engine unavailable offline · Material delta ' + fmtPawns(cb.matDeltaCp || 0);
    }
    const rawLicUrl = (typeof cb.lichessUrl === 'string') ? cb.lichessUrl : '';
    const licUrl = /^https:\/\/lichess\.org\/analysis\/standard\//.test(rawLicUrl) ? rawLicUrl : '';
    extraHtml = '<div class="wo-cb-sum">' +
      '<div><b>' + escHtml(cb.sourceLabel || 'Curveball') + '</b> · Deviation: <b>' + escHtml(cb.devSan || '-') + '</b></div>' +
      '<div class="wo-cb-sub">Your line: ' + escHtml(movesTxt) + '</div>' +
      '<div class="wo-cb-sub">' + escHtml(evalTxt) + '</div>' +
      '<div class="wo-cb-disc">Tactical check only - verify opening theory on Lichess Explorer</div>' +
    '</div>';
    if(licUrl){
      licHtml = '<a class="wo-btn wo-lic-link" href="' + escHtml(licUrl) + '" target="_blank" rel="noopener noreferrer">Open in Lichess Analysis</a>';
    }
  } else if(kind === 'warmup' && Array.isArray(wo.wuStages) && wo.wuStages.length){
    const sParts = wo.wuStages.map(st => st.label + ' ' + st.actual + (st.substituted > 0 ? ' (' + st.substituted + ' sub)' : ''));
    const durTxt = wo.wuElapsedSec > 0 ? (' · ' + wo.wuElapsedSec + 's') : '';
    extraHtml = '<div class="wo-wu-stages">' + escHtml(sParts.join(' · ') + durTxt) + '</div>';
  } else if(kind === 'colorprep'){
    const mix = (wo.prepMix && typeof wo.prepMix === 'object') ? wo.prepMix : null;
    const mParts = [];
    if(mix){
      if(mix.otb > 0) mParts.push('OTB ' + mix.otb);
      if(mix.weak > 0) mParts.push('Weak ' + mix.weak);
      if(mix.horizon > 0) mParts.push('Horizon ' + mix.horizon);
      if(mix.due > 0) mParts.push('Due ' + mix.due);
      if(mix.core > 0) mParts.push('Core ' + mix.core);
    }
    const endTxt = wo.runExpired ? 'Time up (90s sprint)' : 'Deck swept';
    const curSide = (wo.prepSide || (wo.cfg && wo.cfg.side) || sub) === 'b' ? 'b' : 'w';
    const rdNow = (typeof computeColorReadiness === 'function') ? computeColorReadiness(Date.now()) : null;
    const sideRd = rdNow && rdNow[curSide] ? rdNow[curSide] : null;
    const leakTxt = (sideRd && sideRd.topLeak) ? (' · ' + sideRd.topLeak) : '';
    extraHtml = '<div class="wo-prep-mix">' + escHtml(endTxt + (mParts.length ? (' · ' + mParts.join(' · ')) : '') + leakTxt) + '</div>';
  }
  return '<div class="wo-fin-card">' +
    '<div class="wo-fin-hd">' +
      '<span class="wo-fin-t">' + escHtml(formatWorkoutBadge(wo) + ' Complete') + '</span>' +
      '<span class="wo-fin-note">Zero SRS impact</span>' +
    '</div>' +
    '<div class="wo-fin-grid">' +
      '<div class="wo-fin-stat"><div class="k">Cleared</div><div class="v' + clearedCls + '">' + escHtml(clearedVal) + '</div></div>' +
      '<div class="wo-fin-stat"><div class="k">Misses</div><div class="v' + failsCls + '">' + escHtml(String(fails)) + '</div></div>' +
      '<div class="wo-fin-stat"><div class="k">Best Streak</div><div class="v">' + escHtml(String(streak)) + '</div></div>' +
      '<div class="wo-fin-stat"><div class="k">' + (kind === 'colorprep' ? 'Studio Runs' : 'Personal Best') + '</div><div class="v">' + escHtml(pbTxt) + '</div></div>' +
    '</div>' +
    extraHtml +
    (wo.pbNew ? '<div class="wo-fin-pb">New Personal Best!</div>' : '') +
    '<div class="wo-fin-btns">' +
      handoffHtml +
      licHtml +
      '<button type="button" class="wo-btn pri" id="woFinAgainBtn">Again</button>' +
      '<button type="button" class="wo-btn" id="woFinDoneBtn">Done</button>' +
    '</div>' +
  '</div>';
}

function wireWorkoutFinishHandlers(idea){
  if(!idea) return;
  if($('woFinSubBtn')) $('woFinSubBtn').onclick = () => {
    const w = S.workout;
    const ho = (w && w.handoff && typeof w.handoff === 'object') ? w.handoff : null;
    const prefix = (ho && Array.isArray(ho.prefixSans) && ho.prefixSans.length) ? ho.prefixSans.slice()
      : ((w && w.cfg && Array.isArray(w.cfg.prefixSans) && w.cfg.prefixSans.length) ? w.cfg.prefixSans.slice()
        : (w && Array.isArray(w.prefixSans) && w.prefixSans.length ? w.prefixSans.slice() : []));
    const side = (ho && ho.side) || (w && w.cfg && w.cfg.side) || (w && w.side) || (S.line && S.line.side) || 'w';
    const gid = (ho && ho.gid) || (w && w.cfg && w.cfg.gid) || (w && w.gid) || '';
    if(typeof exitWorkout === 'function') exitWorkout(true);
    closeOverlayPanelsForPlay({ skipRender: true });
    if(prefix.length) drillSubtreeFromPath(prefix, side, gid);
    if(typeof syncDrillPauseState === 'function') syncDrillPauseState();
  };
  if($('woFinSpotBtn')) $('woFinSpotBtn').onclick = () => {
    const w = S.workout;
    const isCp = !!(w && w.kind === 'colorprep');
    const rawSrc = (w && Array.isArray(w.queue)) ? w.queue : [];
    const missedSrc = isCp ? rawSrc.filter(c => c && c.missed) : [];
    const src = (isCp && missedSrc.length) ? missedSrc : rawSrc;
    if(typeof exitWorkout === 'function') exitWorkout(true);
    closeOverlayPanelsForPlay({ skipRender: true });
    const seen = new Set();
    const items = [];
    src.forEach(card => {
      const ln = card && card.line;
      if(!ln || !Array.isArray(ln.keys) || !Array.isArray(ln.moves)) return;
      let ply = -1;
      if(typeof card.targetPly === 'number' && card.targetPly >= 0 && card.targetPly < ln.moves.length) ply = card.targetPly;
      else if(typeof card.ply === 'number' && card.ply >= 0 && card.ply < ln.moves.length) ply = card.ply;
      else if(typeof card.startPly === 'number' && card.startPly >= 0 && card.startPly < ln.moves.length) ply = card.startPly;
      else if(card.pk) ply = ln.keys.indexOf(card.pk);
      else if(card.targetPk) ply = ln.keys.indexOf(card.targetPk);
      if(ply < 0 || !ln.keys[ply]) return;
      if((ply % 2 === 0 ? 'w' : 'b') !== ln.side){
        if(ply + 1 < ln.moves.length) ply += 1;
        else return;
      }
      const key = ln.keys[ply];
      if(!key || seen.has(key)) return;
      seen.add(key);
      items.push({ line: ln, ply, key, weight: 1 });
    });
    if(items.length){
      S.spotDrill = true;
      S.spotQueue = items;
      S.spotTotal = items.length;
      S.spotCleared = 0;
      S.spotCur = null;
      S.spotAvail = items.length;
      S.spotScopeLabel = isCp ? 'Color Prep' : 'Gauntlet';
      S.mode = 'drill';
      document.querySelectorAll('#modeSeg button').forEach(x=>{
        x.classList.toggle('on', x.dataset.mode === 'drill');
        x.classList.remove('blitz-on');
      });
      if($('blitzHud')) $('blitzHud').style.display = 'none';
      startLine(true);
    } else if(typeof toggleSpotDrill === 'function'){
      toggleSpotDrill(true, 'all');
    }
    if(typeof syncDrillPauseState === 'function') syncDrillPauseState();
  };
  if($('woFinFlipColorBtn')) $('woFinFlipColorBtn').onclick = () => {
    const w = S.workout;
    if(!w) return;
    const curSide = (w.prepSide || (w.cfg && w.cfg.side) || w.sub) === 'b' ? 'b' : 'w';
    const flipSide = curSide === 'w' ? 'b' : 'w';
    const origPrevLine = w.prevLine;
    if(typeof unlockAudioCtx === 'function') unlockAudioCtx();
    if(typeof exitWorkout === 'function') exitWorkout(true);
    if(typeof startWorkout === 'function'){
      const ok = startWorkout('colorprep', { side: flipSide });
      if(!ok){
        if(origPrevLine && ALL.includes(origPrevLine)){ S.line = origPrevLine; startLine(false); }
        else startLine(true);
        openWorkoutSheet('No active ' + (flipSide === 'b' ? 'Black' : 'White') + ' lines available for Color Prep yet.');
      } else {
        if(S.workout && origPrevLine && ALL.includes(origPrevLine)) S.workout.prevLine = origPrevLine;
        closeOverlayPanelsForPlay({ skipRender: true });
        if(typeof syncDrillPauseState === 'function') syncDrillPauseState();
      }
    }
  };
  if($('woFinLearnBtn')) $('woFinLearnBtn').onclick = () => {
    const w = S.workout;
    const ho = (w && w.handoff && typeof w.handoff === 'object') ? w.handoff : null;
    const ln = (ho && ho.line) || (w && w.cur && w.cur.line) || (w && Array.isArray(w.queue) && w.queue[0] && w.queue[0].line) || S.line;
    const pLen = (ho && Array.isArray(ho.prefixSans)) ? ho.prefixSans.length
      : ((w && w.cfg && Array.isArray(w.cfg.prefixSans)) ? w.cfg.prefixSans.length : ((w && Array.isArray(w.prefixSans)) ? w.prefixSans.length : 0));
    if(typeof exitWorkout === 'function') exitWorkout(true);
    closeOverlayPanelsForPlay({ skipRender: true });
    if(ln) openLineInLearn(ln, Math.min(pLen, ln.moves ? ln.moves.length : 0));
    if(typeof syncDrillPauseState === 'function') syncDrillPauseState();
  };
  if($('woFinAgainBtn')) $('woFinAgainBtn').onclick = () => {
    const w = S.workout;
    if(!w) return;
    const kind = w.kind;
    const cfg = w.cfg ? Object.assign({}, w.cfg) : { sub: w.sub };
    const origPrevLine = w.prevLine;
    const isClocked = kind === 'pressure' || kind === 'warmup' || kind === 'colorprep' || (kind === 'cram' && !!(cfg && cfg.clock === true));
    if(isClocked && typeof unlockAudioCtx === 'function') unlockAudioCtx();
    if(typeof exitWorkout === 'function') exitWorkout(true);
    if(typeof startWorkout === 'function'){
      const ok = startWorkout(kind, cfg);
      if(!ok){
        if(origPrevLine && ALL.includes(origPrevLine)){ S.line = origPrevLine; startLine(false); }
        else startLine(true);
        openWorkoutSheet('No matching positions available to restart this workout.');
      } else {
        if(S.workout && origPrevLine && ALL.includes(origPrevLine)) S.workout.prevLine = origPrevLine;
        closeOverlayPanelsForPlay({ skipRender: true });
        if(typeof syncDrillPauseState === 'function') syncDrillPauseState();
      }
    }
  };
  if($('woFinDoneBtn')) $('woFinDoneBtn').onclick = () => {
    if(typeof exitWorkout === 'function') exitWorkout();
  };
}


$('board').addEventListener('pointerdown', e=>{
  if(isTreeOpen()) return;
  if(e.button && e.button !== 0) return;
  if(DRAG && e.pointerId !== DRAG.pointerId) return;
  if(S.restartArmedUntil) disarmRestartConfirm(false);
  const sqEl = e.target.closest('.sq');
  if(!sqEl) return;
  const i = +sqEl.dataset.i;
  const shVirtual = !!(S.workout && S.workout.kind === 'shadow' && S.workout.virtualPos && !S.workout.shadowRevealed);
  const pqArrow = !!(S.workout && S.workout.kind === 'planquiz' && S.workout.cur && S.workout.cur.pqMode === 'arrow' && !S.workout.over);
  const curPos = S.sandbox ? sbCurrentPos() : (shVirtual ? S.workout.virtualPos : S.pos);
  const turnSide = S.sandbox ? curPos.turn : (S.line ? S.line.side : null);
  const p = curPos.b[i];
  const canDragPiece = userTurn() && !isSparEngineTurn() && (
    pqArrow ? true : (shVirtual ? true : !!(p && colorOf(p) === turnSide))
  );
  if(S && !S.sandbox && userTurn() && (canDragPiece || S.selSq >= 0)){
    S.uiPauseOverride = true;
    if(typeof syncDrillPauseState === 'function') syncDrillPauseState(false);
  }
  const hideGhost = pqArrow || shVirtual;

  cleanupDrag();
  DRAG = {
    pointerId: e.pointerId,
    startX: e.clientX, startY: e.clientY,
    fromSq: i, piece: p, canDrag: canDragPiece, hideGhost,
    dragging: false, ghost: null, srcPcEl: sqEl.querySelector('.pc'), overSq: -1, overEl: null
  };
  try{ $('board').setPointerCapture(e.pointerId); }catch(err){}
});

$('board').addEventListener('pointermove', e=>{
  if(!DRAG || e.pointerId !== DRAG.pointerId || !DRAG.canDrag) return;
  const dist = Math.hypot(e.clientX - DRAG.startX, e.clientY - DRAG.startY);
  if(!DRAG.dragging && dist >= 8){
    DRAG.dragging = true;
    if(DRAG.piece && !DRAG.hideGhost){
      const g = document.createElement('div');
      g.className = 'drag-ghost ' + (isW(DRAG.piece) ? 'pw' : 'pb');
      g.style.left = '0px';
      g.style.top = '0px';
      g.style.willChange = 'transform';
      g.textContent = GLYPH[DRAG.piece.toUpperCase()];
      document.body.appendChild(g);
      DRAG.ghost = g;
      if(DRAG.srcPcEl) DRAG.srcPcEl.classList.add('dragging');
    }
  }
  if(DRAG.dragging){
    if(DRAG.ghost){
      DRAG.ghost.style.transform = 'translate3d(' + e.clientX + 'px,' + e.clientY + 'px,0) translate(-50%,-55%) scale(1.18)';
    }
    const sq = squareAtPoint(e.clientX, e.clientY);
    if(sq !== DRAG.overSq){
      if(DRAG.overEl) DRAG.overEl.classList.remove('drop-over');
      DRAG.overSq = sq;
      DRAG.overEl = sq >= 0 ? $('board').querySelector(`.sq[data-i="${sq}"]`) : null;
      if(DRAG.overEl && sq !== DRAG.fromSq) DRAG.overEl.classList.add('drop-over');
      if(S.workout && S.workout.kind === 'planquiz' && S.workout.cur && S.workout.cur.pqMode === 'arrow' && S.workout.cur.pqAcceptsArrows && typeof renderPlanArrows === 'function'){
        renderPlanArrows((S.line && S.line.side === 'b') !== S.flipped);
      }
    }
  }
});

$('board').addEventListener('pointerup', e=>{
  if(isTreeOpen()){ cleanupDrag(); return; }
  if(!DRAG || e.pointerId !== DRAG.pointerId) return;
  const d = DRAG;
  cleanupDrag();
  if(d.dragging){
    const toSq = squareAtPoint(e.clientX, e.clientY);
    if(toSq >= 0 && toSq !== d.fromSq){
      attemptMove(d.fromSq, toSq);
    } else if(toSq === d.fromSq){
      onTap(d.fromSq);
    }
    return;
  }
  // Check Learn/review swipe on non-drag gestures
  const dx = e.clientX - d.startX, dy = e.clientY - d.startY;
  if(S.sandbox && Math.abs(dx)>48 && Math.abs(dx)>Math.abs(dy)*1.5){
    if(dx<0){ if(!(S.workout && S.workout.kind === 'curveball')) sbRedo(); }
    else sbUndo();
    return;
  }
  if(!S.sandbox && !S.workout && S.mode!=='blitz' && Math.abs(dx)>48 && Math.abs(dx)>Math.abs(dy)*1.5 && (S.mode==='learn'||S.done||S.graded)){
    jumpToPly(S.ply + (dx<0 ? 1 : -1));
    return;
  }
  onTap(d.fromSq);
});
$('board').addEventListener('pointercancel', e=>{ if(!DRAG || e.pointerId !== DRAG.pointerId) return; cleanupDrag(); });
$('board').addEventListener('lostpointercapture', e=>{ if(!DRAG || e.pointerId !== DRAG.pointerId) return; cleanupDrag(); });
document.addEventListener('visibilitychange', ()=>{ if(document.visibilityState === 'hidden'){ if(S) S.uiPauseOverride = false; cleanupDrag(); } });
window.addEventListener('blur', ()=>{ cleanupDrag(); if(typeof syncDrillPauseState === 'function') syncDrillPauseState(true); });
window.addEventListener('focus', ()=>{ if(typeof syncDrillPauseState === 'function') syncDrillPauseState(); });


$('q').addEventListener('input',renderResults);
$('results').addEventListener('click',e=>{
  const d=e.target.closest('.res');
  if(d&&RES[+d.dataset.k]){
    const r=RES[+d.dataset.k];
    $('q').value=''; renderResults(); $('q').blur();
    openLineInLearn(r.l, r.m ? (r.m.hits[r.m.hits.length-1]+1) : r.l.moves.length);
  }
});

// ======================= UI EVENTS =======================
$('moves').addEventListener('click',e=>{
  const el=e.target.closest('.mv');
  if(!el) return;
  if(S.sandbox){
    if(S.workout && S.workout.kind === 'curveball') return;
    if(el.dataset.sb!==undefined) sbJumpTo(+el.dataset.sb + 1);
    else if(el.dataset.k!==undefined) sbJumpToBook(+el.dataset.k + 1);
    return;
  }
  if(el.dataset.k===undefined) return;
  if(!S.workout && S.mode!=='blitz' && (S.mode==='learn'||S.done||S.graded)) jumpToPly(+el.dataset.k + 1);
});
$('tabs').addEventListener('click',e=>{
  const b=e.target.closest('.tab'); if(!b) return;
  penalizeIfDirty(); exitSpotDrill(); cancelBlitzRun(); if(typeof exitWorkout==='function') exitWorkout(true); if(typeof exitRivalryAndLockInModes==='function') exitRivalryAndLockInModes();
  S.tab=+b.dataset.t; S.sel='random'; S._learnPinnedSel=false; S.struct='all'; S.subtreeFilter=null;
  S.treeView='tree'; S.treeContrast=null; S.lesson=null;
  buildTabs(); buildStructSel(); buildSel(); setMsg('',''); startLine(true);
  if($('treePanel') && $('treePanel').style.display!=='none'){ S.treePath=[]; renderTreePanel(); if(window.__syncTreeBoard) window.__syncTreeBoard(); }
});
$('lineSel').addEventListener('change',e=>{
  penalizeIfDirty(); exitSpotDrill(); if(S.mode==='blitz') cancelBlitzRun(); if(typeof exitWorkout==='function') exitWorkout(true); if(typeof exitRivalryAndLockInModes==='function') exitRivalryAndLockInModes();
  S.treeView='tree'; S.treeContrast=null; S.lesson=null;
  if(window.__closeTree && $('treePanel') && $('treePanel').style.display!=='none') window.__closeTree();
  S._learnPinnedSel=false; S.sel=e.target.value; setMsg('',''); startLine(true);
});
$('structSel').addEventListener('change',e=>{
  penalizeIfDirty(); exitSpotDrill(); if(S.mode==='blitz') cancelBlitzRun(); if(typeof exitWorkout==='function') exitWorkout(true); if(typeof exitRivalryAndLockInModes==='function') exitRivalryAndLockInModes();
  S.struct=e.target.value; S.sel='random'; S._learnPinnedSel=false;
  S.treeView='tree'; S.treeContrast=null; S.lesson=null;
  buildTabs(); buildSel(); setMsg('',''); startLine(true);
  if($('treePanel') && $('treePanel').style.display!=='none'){ S.treePath=[]; renderTreePanel(); if(window.__syncTreeBoard) window.__syncTreeBoard(); }
});
document.querySelectorAll('#modeSeg button').forEach(b=>b.addEventListener('click',()=>{
  penalizeIfDirty(); exitSpotDrill(); cancelBlitzRun(); if(typeof exitWorkout==='function') exitWorkout(true); if(typeof exitRivalryAndLockInModes==='function') exitRivalryAndLockInModes();
  S.isFromRetry=false;
  S.treeView='tree'; S.treeContrast=null; S.lesson=null;
  S.mode=b.dataset.mode;
  let pickNew = (S.mode==='blitz');
  if(S.mode==='drill' && S._learnPinnedSel){
    S.sel='random'; S._learnPinnedSel=false; buildSel();
    pickNew = true;
  }
  document.querySelectorAll('#modeSeg button').forEach(x=>{
    x.classList.toggle('on', x===b && S.mode!=='blitz');
    x.classList.toggle('blitz-on', x===b && S.mode==='blitz');
  });
  $('blitzOver').style.display='none';
  setMsg('',''); startLine(pickNew);
  if($('treePanel') && $('treePanel').style.display!=='none' && typeof renderTreePanel==='function'){ renderTreePanel(); if(window.__syncTreeBoard) window.__syncTreeBoard(); }
}));
document.querySelectorAll('#filt button').forEach(b=>b.addEventListener('click',()=>{
  penalizeIfDirty(); exitSpotDrill(); if(S.mode==='blitz') cancelBlitzRun(); if(typeof exitWorkout==='function') exitWorkout(true); if(typeof exitRivalryAndLockInModes==='function') exitRivalryAndLockInModes(); S.filt=b.dataset.f; savePrefs();
  S.sel='random'; S._learnPinnedSel=false;
  S.treeView='tree'; S.treeContrast=null; S.lesson=null;
  buildFilt(); buildStructSel(); buildTabs(); buildSel(); setMsg('',''); startLine(true);
  if($('treePanel') && $('treePanel').style.display!=='none'){ S.treePath=[]; renderTreePanel(); if(window.__syncTreeBoard) window.__syncTreeBoard(); }
}));
$('startModeBtn').addEventListener('click',()=>{
  const order=['smart','full','branch'];
  S.startMode = order[(order.indexOf(S.startMode)+1)%order.length];
  savePrefs();
  if(S.mode==='drill'&&!S.spotDrill&&!S.done&&!S.graded&&S.mistakes===0&&!S.usedHint) startLine(false);
  else render();
});
$('spotDrillBtn').addEventListener('click',()=>{ closeOverlayPanelsForPlay({ skipRender: true }); toggleSpotDrill(); if(typeof syncDrillPauseState==='function') syncDrillPauseState(); });
if($('learnBranchBtn')) $('learnBranchBtn').addEventListener('click',()=>{ if(S.line && S.line.bp>0) jumpToPly(S.line.bp); });
if($('hideNameBtn')) $('hideNameBtn').addEventListener('click',()=>{ S.hideName=!S.hideName; savePrefs(); render(); });
if($('autoNextBtn')) $('autoNextBtn').addEventListener('click',()=>{ S.autoNext=!S.autoNext; if(!S.autoNext) cancelAutoNext(); savePrefs(); render(); });
if($('idea')) $('idea').addEventListener('pointerdown', cancelAutoNext);
if($('sbDiff')) $('sbDiff').addEventListener('change',e=>{ S.sparDiff=e.target.value; savePrefs(); SF_FEN=''; runSandboxEngine(); });
$('sandboxBtn').addEventListener('click',()=>{
  if(S.sandbox){
    if(S.workout && S.workout.kind==='curveball') exitWorkout();
    else exitSandbox();
  } else {
    closeOverlayPanelsForPlay({ skipRender: true });
    const wasWorkout = !!(S.workout && typeof exitWorkout==='function');
    if(wasWorkout){
      exitWorkout();
      if(S.mode==='drill' && S.line && !S.done && !S.graded && !S.intro && !S.extIntro && !S.stageIntro && !S.spotDrill) S.ungradedReplay = true;
    }
    if(typeof exitRivalryAndLockInModes==='function') exitRivalryAndLockInModes();
    enterSandbox();
    if(typeof syncDrillPauseState==='function') syncDrillPauseState();
  }
});
$('sbUndoBtn2').addEventListener('click',sbUndo);
$('sbRedoBtn2').addEventListener('click',sbRedo);
$('sbResetBtn2').addEventListener('click',sbReset);
$('sbExitBtn2').addEventListener('click',()=>{ if(S.workout && S.workout.kind==='curveball') exitWorkout(); else exitSandbox(); });

$('bhStartBtn').addEventListener('click',()=>{ closeOverlayPanelsForPlay({ skipRender: true }); startBlitzRun(); if(typeof syncDrillPauseState==='function') syncDrillPauseState(); });
$('hintBtn').addEventListener('click',()=>{
  if(!userTurn()||S.sandbox||(S.workout&&((typeof isWorkoutClocked==='function'&&isWorkoutClocked(S.workout))||S.workout.kind==='gauntlet'||S.workout.kind==='curveball'||(S.workout.kind==='shadow'&&S.workout.fullBlind)||(S.workout.kind==='warmup'&&S.workout.cur&&S.workout.cur.stageKind==='gauntlet')))) return;
  if(S.workout && S.workout.kind === 'planquiz'){
    if(!S.workout.cur || S.workout.cur.pqMode !== 'arrow' || !S.workout.cur.pqAcceptsArrows) return;
    S.workout.cur.missed = true;
    S.hint = 1;
    render();
    return;
  }
  clearMisclickUndo(true);
  disarmRestartConfirm(true);
  S.hint=Math.min(2,S.hint+1);
  if(S.workout && S.workout.cur) S.workout.cur.missed = true;
  if(S.mode==='drill' && !S.workout){
    S.usedHint=true;
    if(!S.intro && !S.extIntro && !S.stageIntro){
      if(S.plyHinted) S.plyHinted.add(S.ply);
      S.plyHintLevel = S.plyHintLevel || {};
      S.plyHintLevel[S.ply] = Math.max(S.plyHintLevel[S.ply] || 0, S.hint);
    }
  }
  render();
});
$('restartBtn').addEventListener('click',()=>requestRestartLine(false));
$('nextBtn').addEventListener('click',advanceNextLine);
$('prevPlyBtn').addEventListener('click',()=>jumpToPly(S.ply-1));
$('nextPlyBtn').addEventListener('click',()=>jumpToPly(S.ply+1));
$('muteBtn').addEventListener('click',()=>{ S.muted=!S.muted; savePrefs(); render(); });
$('themeBtn').addEventListener('click',()=>{
  S.theme=(S.theme+1)%THEMES.length; applyTheme(S.theme); savePrefs();
  setMsg('🎨 Board theme: '+THEMES[S.theme].name,'info'); render();
});

// Tool drawer tabs
function applyAdvToolsUI(){
  const show=!!S.advTools;
  let closedDr=false;
  document.querySelectorAll('.tb-tabs button[data-adv="1"]').forEach(b=>{
    b.style.display=show?'':'none';
    if(!show && b.classList.contains('on')){
      b.classList.remove('on');
      const dr=$('dr-'+b.dataset.dr); if(dr){ dr.classList.remove('open'); closedDr=true; }
    }
  });
  if(closedDr){
    if(S) S.uiPauseOverride = false;
    if(typeof syncDrillPauseState==='function') syncDrillPauseState(false);
  }
  if($('tbAdvBtn')){
    $('tbAdvBtn').classList.toggle('on', show);
    $('tbAdvBtn').textContent=show?'Hide Adv':'⋯ Advanced';
  }
}
if($('tbAdvBtn')) $('tbAdvBtn').addEventListener('click',()=>{
  S.advTools=!S.advTools; savePrefs(); applyAdvToolsUI();
});
document.querySelectorAll('.tb-tabs button[data-dr]').forEach(btn=>{
  btn.addEventListener('click',()=>{
    const id='dr-'+btn.dataset.dr;
    const isOpen=$(id).classList.contains('open');
    document.querySelectorAll('.drawer').forEach(d=>d.classList.remove('open'));
    document.querySelectorAll('.tb-tabs button[data-dr]').forEach(x=>x.classList.remove('on'));
    if(!isOpen){
      if(typeof syncDrillPauseState==='function') syncDrillPauseState(true);
      $(id).classList.add('open'); btn.classList.add('on');
      const _tb=TABS[S.tab]; if(btn.dataset.dr==='pgn'){ pgnGrpManual=false; if(_tb && _tb.gid) $('pgnGrp').value=_tb.gid; }
      if(btn.dataset.dr==='games'){
        syncGamesDrawerUI();
        if(GAME_SCAN && GAME_SCAN.source === 'raw'){
          if(typeof refreshLiveScanResolution === 'function') refreshLiveScanResolution(GAME_SCAN);
        } else if(typeof GAME_CACHE !== 'undefined' && GAME_CACHE && Array.isArray(GAME_CACHE.games) && GAME_CACHE.games.length){
          if(typeof recomputeGameScan === 'function') recomputeGameScan();
        }
        if(GAME_SCAN) renderGameScan();
      }
    } else {
      if(typeof syncDrillPauseState==='function') syncDrillPauseState(false);
    }
  });
});

// Safe clipboard copy (never uses window.prompt)
function execCopyTextarea(txt){
  const ta=document.createElement('textarea');
  ta.value=txt; ta.setAttribute('readonly','');
  ta.style.cssText='position:fixed;top:-9999px;left:-9999px;opacity:0';
  document.body.appendChild(ta);
  ta.focus(); ta.select(); ta.setSelectionRange(0, txt.length);
  let ok=false;
  try{ ok=document.execCommand('copy'); }catch(e){ ok=false; }
  ta.remove();
  return ok;
}
async function copyTextSafe(txt, label){
  let copied=false;
  try{ if(navigator.clipboard && window.isSecureContext){ await navigator.clipboard.writeText(txt); copied=true; } }catch(e){}
  if(!copied) copied=execCopyTextarea(txt);
  $('aiOutWrap').style.display='block';
  $('aiOutText').value=txt;
  $('aiOutInfo').textContent=label+' · '+txt.length.toLocaleString()+' chars, '+txt.split('\n').length+' lines';
  if(copied) setMsg('✅ '+label+' copied!','ok');
  else setMsg('Use ⬇ .txt download or tap Select All below','info');
  render();
}

// AI Sync handlers
$('aiDlTabBtn').addEventListener('click',async()=>{
  const groups=activeGroupsForExport(false);
  const slug=groups.length===1?groups[0].id:currentProfile().id;
  const txt=exportTextForAI(false, $('aiIncBp').checked, $('aiIncCoach')?$('aiIncCoach').checked:true);
  const ok = await downloadFile(`ai-prompt-${slug}-${new Date().toISOString().slice(0,10)}.txt`, txt, 'text/plain;charset=utf-8');
  if(ok) setMsg(`✅ Exported ai-prompt-${slug}.txt (${txt.length.toLocaleString()} chars)`,'ok');
  else setMsg('Export cancelled.','info');
  render();
});
$('aiDlAllBtn').addEventListener('click',async()=>{
  const txt=exportTextForAI(true, $('aiIncBp').checked, $('aiIncCoach')?$('aiIncCoach').checked:true);
  const ok = await downloadFile(`ai-prompt-full-${new Date().toISOString().slice(0,10)}.txt`, txt, 'text/plain;charset=utf-8');
  if(ok) setMsg(`✅ Exported ai-prompt-full.txt (${txt.length.toLocaleString()} chars)`,'ok');
  else setMsg('Export cancelled.','info');
  render();
});
$('aiCopyTabBtn').addEventListener('click',()=>copyTextSafe(exportTextForAI(false, $('aiIncBp').checked, $('aiIncCoach')?$('aiIncCoach').checked:true), 'Current tab + AI spec'));
$('aiCopyAllBtn').addEventListener('click',()=>copyTextSafe(exportTextForAI(true, $('aiIncBp').checked, $('aiIncCoach')?$('aiIncCoach').checked:true), 'Full repertoire + AI spec'));
$('aiCopyBlurbBtn').addEventListener('click',()=>copyTextSafe(buildAIBlurb(), 'AI Prompt Blurb'));
$('aiDlJsonTabBtn').addEventListener('click',async()=>{
  const pack=buildRepertoirePack(false);
  const ok = await downloadFile(`repertoire-pack-${pack.scope}-${new Date().toISOString().slice(0,10)}.json`, JSON.stringify(pack, null, 2), 'application/json');
  if(ok) setMsg(`✅ Exported ${pack.scope}.json`,'ok');
  else setMsg('Export cancelled.','info');
  render();
});
$('aiDlJsonAllBtn').addEventListener('click',async()=>{
  const pack=buildRepertoirePack(true);
  const ok = await downloadFile(`repertoire-pack-full-${new Date().toISOString().slice(0,10)}.json`, JSON.stringify(pack, null, 2), 'application/json');
  if(ok) setMsg(`✅ Exported full .json (${ALL.length} lines)`,'ok');
  else setMsg('Export cancelled.','info');
  render();
});
$('aiSelOutBtn').addEventListener('click',()=>{
  const ta=$('aiOutText');
  const ok=execCopyTextarea(ta.value);
  if(!ok){ ta.focus(); ta.select(); ta.setSelectionRange(0, ta.value.length); }
  setMsg(ok?'✅ Copied!':'Selected — press Copy', ok?'ok':'info'); render();
});
$('aiCloseOutBtn').addEventListener('click',()=>{$('aiOutWrap').style.display='none';});
if($('aiPatchText')) $('aiPatchText').addEventListener('input',()=>{
  PENDING_AI_PATCH=null;
  if($('aiApplyBtn')) $('aiApplyBtn').disabled=true;
  if($('aiPreview') && $('aiPreview').style.display!=='none'){
    $('aiPreview').innerHTML='<div class="pv-warn">Patch changed — tap Validate &amp; Audit Patch again.</div>';
  }
});
$('aiUploadPatchBtn').addEventListener('click',()=>$('aiPatchFile').click());
$('aiPatchFile').addEventListener('change',e=>{
  const f=e.target.files[0]; if(!f) return;
  const rd=new FileReader();
  rd.onload=()=>{ $('aiPatchText').value=rd.result; $('aiCheckBtn').click(); };
  rd.onerror=()=>{ $('aiPreview').style.display='block'; $('aiPreview').innerHTML='<div class="pv-err">❌ Could not read patch file.</div>'; setMsg('❌ Could not read patch file.','bad'); render(); };
  rd.readAsText(f); e.target.value='';
});
$('aiCheckBtn').addEventListener('click',()=>{
  const box=$('aiPreview'); box.style.display='block'; PENDING_AI_PATCH=null; $('aiApplyBtn').disabled=true;
  try{
    const res=validateAIPatch($('aiPatchText').value);
    const {patch, errs, warns}=res;
    let h=`<div><b>Patch summary:</b> +${patch.add.length} add · ~${patch.update.length} update · -${patch.remove.length} remove</div>`;
    errs.forEach(e=>{ h+=`<div class="pv-err">❌ ${escHtml(e)}</div>`; });
    warns.forEach(w=>{ h+=`<div class="pv-warn">${escHtml(w)}</div>`; });
    const cfAdds = patch.add.map((a,i)=>({a,i})).filter(x=>x.a._conflict);
    const cfUpds = patch.update.map((u,i)=>({u,i})).filter(x=>x.u._conflict);
    if(cfAdds.length){
      h+=cfAdds.map(({a,i})=>{
        const c=a._conflict, mv=Math.floor(c.ply/2)+1+(c.ply%2?'...':'.'), cnt=c.count||1;
        const vsTxt = cnt>1 ? `${cnt} Core lines (e.g. ${escHtml(c.lineName)})` : `Core <b>${escHtml(c.lineName)}</b>`;
        const optAlt = cnt>1 ? `Demote new → Alt (keep ${cnt} Core lines at ${mv}${escHtml(c.oldSan)})` : `Demote new → Alt (keep "${escHtml(c.lineName)}" Core)`;
        const optSwap = cnt>1 ? `Make new Core at ${mv}${escHtml(c.newSan)} (demote all ${cnt} Core lines → Alt)` : `Make new Core (demote "${escHtml(c.lineName)}" → Alt)`;
        return `<div class="pv-item" style="display:block"><div style="font-size:11.5px;margin-bottom:4px"><b>${escHtml(a.n)}</b> (${mv}${escHtml(c.newSan)}) vs ${vsTxt} (${mv}${escHtml(c.oldSan)})</div><select data-ai-res="${i}" style="width:100%"><option value="alt" ${a._res==='alt'?'selected':''}>${optAlt}</option><option value="swap" ${a._res==='swap'?'selected':''}>${optSwap}</option></select></div>`;
      }).join('');
    }
    if(cfUpds.length){
      h+=cfUpds.map(({u,i})=>{
        const c=u._conflict, mv=Math.floor(c.ply/2)+1+(c.ply%2?'...':'.'), cnt=c.count||1;
        const vsTxt = cnt>1 ? `${cnt} Core lines (e.g. ${escHtml(c.lineName)})` : `Core <b>${escHtml(c.lineName)}</b>`;
        return `<div class="pv-item" style="display:block"><div style="font-size:11.5px;margin-bottom:4px">Update <b>${escHtml(u.n||u.id)}</b> (${mv}${escHtml(c.newSan)}) vs ${vsTxt} (${mv}${escHtml(c.oldSan)})</div><select data-ai-ures="${i}" style="width:100%"><option value="alt" ${u._res==='alt'?'selected':''}>Demote updated → Alt</option><option value="swap" ${u._res==='swap'?'selected':''}>Make updated Core (demote conflicting → Alt)</option></select></div>`;
      }).join('');
    }
    if(!errs.length){
      h+=`<div class="pv-ok">✅ All moves compiled legally! Ready to apply.</div>`;
      PENDING_AI_PATCH=patch; $('aiApplyBtn').disabled=false;
    }
    box.innerHTML=h;
    box.querySelectorAll('select[data-ai-res]').forEach(sel=>{
      sel.onchange=()=>{ if(PENDING_AI_PATCH && PENDING_AI_PATCH.add[+sel.dataset.aiRes]) PENDING_AI_PATCH.add[+sel.dataset.aiRes]._res=sel.value; };
    });
    box.querySelectorAll('select[data-ai-ures]').forEach(sel=>{
      sel.onchange=()=>{ if(PENDING_AI_PATCH && PENDING_AI_PATCH.update[+sel.dataset.aiUres]) PENDING_AI_PATCH.update[+sel.dataset.aiUres]._res=sel.value; };
    });
  }catch(e){
    box.innerHTML=`<div class="pv-err">❌ Invalid JSON: ${escHtml(e.message)}</div>`;
  }
});
function checkBatchCoreConflict(idx, side, gid, selfId, c){
  const map = idx && idx[side];
  if(!map || !c || !Array.isArray(c.moves)) return null;
  const inAct = S.activeGids.includes(gid);
  for(let k = (side === 'w' ? 0 : 1); k < c.moves.length; k += 2){
    const arr = map.get(c.keys[k]); if(!arr) continue;
    const mv = c.moves[k];
    for(const e of arr){
      if(e.id === selfId) continue;
      if(inAct ? !S.activeGids.includes(e.gid) : e.gid !== gid) continue;
      if(e.move.from === mv.from && e.move.to === mv.to && (e.move.promo || '') === (mv.promo || '')) continue;
      return { ply: k, san: e.san, line: { id: e.id, n: e.n }, lineIds: [e.id] };
    }
  }
  return null;
}
function recordBatchCore(idx, side, gid, id, name, c){
  const map = idx && idx[side];
  if(!map || !c || !Array.isArray(c.moves)) return;
  for(let k = (side === 'w' ? 0 : 1); k < c.moves.length; k += 2){
    let arr = map.get(c.keys[k]);
    if(!arr){ arr = []; map.set(c.keys[k], arr); }
    arr.push({ gid, id, n: name, move: c.moves[k], san: c.sans[k] });
  }
}
$('aiApplyBtn').addEventListener('click',async()=>{
  if(!PENDING_AI_PATCH) return;
  penalizeIfDirty();
  const {add, update, remove}=PENDING_AI_PATCH;
  const effData = getEffectiveData();
  const effById=new Map();
  const gidByLineId=new Map();
  const grpById=new Map(effData.map(g=>[g.id, g]));
  effData.forEach(g=>g.lines.forEach(l=>{ effById.set(l.id, l); gidByLineId.set(l.id, g.id); }));
  const baseById=new Map();
  DATA.forEach(g=>g.lines.forEach(l=>baseById.set(l.id, {g, l})));
  let tierCh=false;
  const swappedToAlt=new Set();
  const acceptedCoreIdx={w:new Map(), b:new Map()};
  const acceptedCoreIds=new Set();
  const batchDemotes=[];
  let removedCnt=0;
  remove.forEach(id=>{
    if(typeof id !== 'string' || !effById.has(id)) return;
    removedCnt++;
    PATCHES.added=PATCHES.added.filter(x=>x.id!==id);
    delete PATCHES.updated[id];
    if(PROFILE_TIERS[id]){ delete PROFILE_TIERS[id]; tierCh=true; }
    if(!PATCHES.removed.includes(id)) PATCHES.removed.push(id);
  });
  update.forEach(u=>{
    if(!u || typeof u.id !== 'string') return;
    const cf=u._conflict, res=u._res||'alt';
    delete u._conflict; delete u._res;
    const oldL=effById.get(u.id);
    const gid=gidByLineId.get(u.id);
    const gObj=gid ? grpById.get(gid) : null;
    const merged=oldL ? Object.assign({}, oldL, u) : Object.assign({}, u);
    const compiled=(gObj && merged.k!=='p' && merged.m) ? compile({...merged, side:gObj.side}) : null;
    const validComp=compiled && !compiled.err ? compiled : null;
    if(cf){
      if(res==='swap'){
        const intra=(gObj && validComp) ? checkBatchCoreConflict(acceptedCoreIdx, gObj.side, gObj.id, u.id, validComp) : null;
        if(intra){
          u.t='alt';
          batchDemotes.push(`"${merged.n||u.id}" → Alt (conflicts with batch Core "${intra.line.n}")`);
        } else {
          (cf.lineIds || [cf.lineId]).forEach(cid => {
            if(typeof cid==='string' && !acceptedCoreIds.has(cid)){ PROFILE_TIERS[cid]='alt'; swappedToAlt.add(cid); tierCh=true; }
          });
          delete PROFILE_TIERS[u.id]; swappedToAlt.delete(u.id);
          u.t='core'; tierCh=true;
        }
      } else { u.t='alt'; }
    } else if(gObj && validComp && (u.t || (oldL && oldL.t) || (merged.k==='p'?'trap':'core')) === 'core'){
      const intra=checkBatchCoreConflict(acceptedCoreIdx, gObj.side, gObj.id, u.id, validComp);
      if(intra){
        u.t='alt';
        batchDemotes.push(`"${merged.n||u.id}" → Alt (conflicts with batch Core "${intra.line.n}")`);
      }
    }
    const finalEffT = u.t || (oldL && oldL.t) || (merged.k==='p'?'trap':'core');
    if(finalEffT==='core' && merged.k!=='p' && gObj && validComp){
      recordBatchCore(acceptedCoreIdx, gObj.side, gObj.id, u.id, merged.n||u.id, validComp);
      acceptedCoreIds.add(u.id);
    }
    if(u.resetSrs || (u.m && oldL && u.m !== oldL.m)){
      syncSrsOnLineMoveChange(u.id, oldL ? oldL.m : '', u.m || '', !!u.resetSrs);
    }
    if(u.t && PROFILE_TIERS[u.id] && !swappedToAlt.has(u.id)){ delete PROFILE_TIERS[u.id]; tierCh=true; }
    const cleanU = Object.assign({}, u);
    delete cleanU.resetSrs;
    const inAdd=PATCHES.added.find(x=>x.id===u.id);
    if(inAdd) Object.assign(inAdd, cleanU);
    else PATCHES.updated[u.id]=Object.assign({}, PATCHES.updated[u.id]||{}, cleanU);
  });
  add.forEach(a=>{
    if(!a || typeof a.id !== 'string') return;
    const cf=a._conflict, res=a._res||'alt';
    delete a._conflict; delete a._res;
    const gObj=grpById.get(a.gid) || allGroups().find(x=>x.id===a.gid);
    const compiled=(gObj && a.k!=='p' && a.m) ? compile({...a, side:gObj.side}) : null;
    const validComp=compiled && !compiled.err ? compiled : null;
    if(cf){
      if(res==='swap'){
        const intra=(gObj && validComp) ? checkBatchCoreConflict(acceptedCoreIdx, gObj.side, gObj.id, a.id, validComp) : null;
        if(intra){
          a.t='alt';
          batchDemotes.push(`"${a.n||a.id}" → Alt (conflicts with batch Core "${intra.line.n}")`);
        } else {
          (cf.lineIds || [cf.lineId]).forEach(cid => {
            if(typeof cid==='string' && !acceptedCoreIds.has(cid)){ PROFILE_TIERS[cid]='alt'; swappedToAlt.add(cid); tierCh=true; }
          });
          delete PROFILE_TIERS[a.id]; swappedToAlt.delete(a.id);
          a.t='core'; tierCh=true;
        }
      }
      else { a.t='alt'; }
    } else if(!a.t){
      a.t = (a.k==='p') ? 'trap' : 'core';
    }
    if(a.t==='core' && a.k!=='p' && gObj && validComp){
      const intra=checkBatchCoreConflict(acceptedCoreIdx, gObj.side, gObj.id, a.id, validComp);
      if(intra){
        a.t='alt';
        batchDemotes.push(`"${a.n||a.id}" → Alt (conflicts with batch Core "${intra.line.n}")`);
      } else {
        recordBatchCore(acceptedCoreIdx, gObj.side, gObj.id, a.id, a.n||a.id, validComp);
        acceptedCoreIds.add(a.id);
      }
    }
    const oldL = effById.get(a.id);
    const baseHit = baseById.get(a.id);
    if(oldL && a.m && a.m !== oldL.m) syncSrsOnLineMoveChange(a.id, oldL.m, a.m, false);
    if(a.t && PROFILE_TIERS[a.id] && !swappedToAlt.has(a.id)){ delete PROFILE_TIERS[a.id]; tierCh=true; }
    if(baseHit && baseHit.g.id === a.gid){
      PATCHES.removed=PATCHES.removed.filter(id=>id!==a.id);
      PATCHES.added=PATCHES.added.filter(x=>x.id!==a.id);
      const upd = Object.assign({}, a); delete upd.gid;
      PATCHES.updated[a.id] = Object.assign({}, PATCHES.updated[a.id]||{}, upd);
    } else if(baseHit){
      delete PATCHES.updated[a.id];
      if(!PATCHES.removed.includes(a.id)) PATCHES.removed.push(a.id);
      PATCHES.added=PATCHES.added.filter(x=>x.id!==a.id);
      PATCHES.added.push(a);
    } else {
      PATCHES.removed=PATCHES.removed.filter(id=>id!==a.id);
      PATCHES.added=PATCHES.added.filter(x=>x.id!==a.id);
      PATCHES.added.push(a);
    }
  });
  if(tierCh) saveProfileTiers();
  reconcilePatchesAgainstData(); savePatches(); save(); rebuildRepertoire(); refreshDailySnap();
  const savedDisk = await persistRepertoireToDisk();
  PENDING_AI_PATCH=null; $('aiApplyBtn').disabled=true; $('aiPatchText').value=''; $('aiPreview').style.display='none';
  buildTabs(); buildStructSel(); buildSel();
  const demMsg = batchDemotes.length ? (` · ⚠️ ${batchDemotes.length} conflicting swap(s) set to Alt`) : '';
  if(batchDemotes.length) showToast(`${batchDemotes.length} conflicting line(s) demoted to Alt`);
  setMsg(`✅ AI Patch applied (+${add.length} / ~${update.length} / -${removedCnt})`+demMsg+(savedDisk?' · Saved to repertoire.js!':''),batchDemotes.length?'info':'ok');
  startLine(true);
});

// PGN Study Importer handlers
let PARSED_PGN=[];
let pgnGrpManual=false;
const syncPgnImportBtn=()=>{
  const btn=$('pgnImportBtn');
  const total=PARSED_PGN.length;
  let sel=0, clean=0;
  for(let i=0;i<total;i++){
    const r=PARSED_PGN[i];
    if(!r) continue;
    if(r.checked) sel++;
    if(!r.conflict) clean++;
  }
  const cf=total-clean;
  const cntEl=$('pgnSelCount');
  if(cntEl){
    cntEl.textContent=sel+'/'+total+' selected · '+clean+' clean'+(cf?(' · '+cf+' conflict'+(cf===1?'':'s')):'');
  }
  if(btn){
    btn.disabled=(sel===0);
    btn.textContent=sel>0?('➕ Import Selected ('+sel+')'):'➕ Import Selected';
  }
};
const invalidateParsedPgn=()=>{
  PARSED_PGN=[];
  if($('pgnImportBtn')){ $('pgnImportBtn').disabled=true; $('pgnImportBtn').textContent='➕ Import Selected'; }
  if($('pgnPreview') && $('pgnPreview').style.display!=='none'){
    $('pgnPreview').innerHTML='<div class="pv-warn">PGN or options changed — tap Parse &amp; Preview Lines again.</div>';
  }
};
if($('pgnText')) $('pgnText').addEventListener('input', ()=>{ if(!$('pgnText').value.trim()) pgnGrpManual=false; invalidateParsedPgn(); });
if($('pgnGrp')) $('pgnGrp').addEventListener('change', ()=>{ pgnGrpManual=true; invalidateParsedPgn(); });
['pgnOppOnly','pgnSkipBad','pgnTrimOpp','pgnMaxPly'].forEach(id=>{
  if($(id)) $(id).addEventListener('change', invalidateParsedPgn);
});
if($('pgnMaxPly')) $('pgnMaxPly').addEventListener('input', invalidateParsedPgn);
$('pgnUploadBtn').addEventListener('click',()=>$('pgnFile').click());
$('pgnFile').addEventListener('change',e=>{
  const f=e.target.files[0]; if(!f) return;
  const rd=new FileReader();
  rd.onload=()=>{ $('pgnText').value=rd.result; $('pgnParseBtn').click(); };
  rd.onerror=()=>{ $('pgnPreview').style.display='block'; $('pgnPreview').innerHTML='<div class="pv-err">❌ Could not read PGN file.</div>'; setMsg('❌ Could not read PGN file.','bad'); render(); };
  rd.readAsText(f); e.target.value='';
});
$('pgnParseBtn').addEventListener('click',()=>{
  const raw=$('pgnText').value.trim();
  const box=$('pgnPreview'); box.style.display='block';
  if(!raw){ PARSED_PGN=[]; pgnGrpManual=false; syncPgnImportBtn(); box.innerHTML='<div class="pv-err">Paste PGN text or load a .pgn file first.</div>'; return; }
  let pgnDet=null;
  let pgnDetHtml='';
  if(typeof detectGroupFromSans==='function' && typeof extractOpeningSansFromPgn==='function'){
    const openingSans=extractOpeningSansFromPgn(raw, 24);
    const grps=allGroups();
    const curG=grps.find(x=>x.id===$('pgnGrp').value);
    if(openingSans && openingSans.length){
      pgnDet=detectGroupFromSans(openingSans, (pgnGrpManual && curG) ? { orientation: curG.side } : {});
    }
    if(pgnDet && pgnDet.gid && grps.some(x=>x.id===pgnDet.gid)){
      if(!pgnGrpManual){
        if($('pgnGrp').value!==pgnDet.gid) $('pgnGrp').value=pgnDet.gid;
        pgnDetHtml=`<div class="pgn-det-info">Auto-detected: <b>${escHtml(pgnDet.groupName||pgnDet.gid)}</b>${pgnDet.matchedPly?(' ('+pgnDet.matchedPly+' plies)'):''}</div>`;
      } else if(pgnDet.gid!==$('pgnGrp').value){
        pgnDetHtml=`<div class="pgn-det-info">Looks like <b>${escHtml(pgnDet.groupName||pgnDet.gid)}</b> <button type="button" id="pgnSwitchGrpBtn">Switch &amp; Re-parse</button></div>`;
      }
    }
  }
  const gid=$('pgnGrp').value;
  const opts={
    oppOnly:$('pgnOppOnly').checked,
    skipBad:$('pgnSkipBad').checked,
    trimOpp:$('pgnTrimOpp').checked,
    maxPlies:Math.max(0, +$('pgnMaxPly').value || 0),
    resolveFen
  };
  const {results, warns}=parsePgnStudy(raw, gid, opts);
  const pgnGObj=allGroups().find(x=>x.id===gid);
  const pgnBatchIdx={w:new Map(), b:new Map()};
  results.forEach(r=>{
    r.checked = (r.checked !== false);
    const lineGObj=allGroups().find(x=>x.id===r.line.gid) || pgnGObj;
    if(lineGObj && r.line.k!=='p'){
      const c=compile({...r.line, side:lineGObj.side});
      if(!c.err){
        let cf=S.activeGids.includes(lineGObj.id) ? findCoreConflictRaw(lineGObj.side, c.keys, c.moves, r.line.id) : findCoreConflictRaw(lineGObj.side, c.keys, c.moves, r.line.id, {sameGidOnly:lineGObj.id});
        if(!cf){
          const map=pgnBatchIdx[lineGObj.side], inAct=S.activeGids.includes(lineGObj.id);
          outer: for(let k=(lineGObj.side==='w'?0:1); k<c.moves.length; k+=2){
            const arr=map.get(c.keys[k]); if(!arr) continue;
            const mv=c.moves[k];
            for(const e of arr){
              if(inAct ? !S.activeGids.includes(e.gid) : e.gid!==lineGObj.id) continue;
              if(e.move.from===mv.from && e.move.to===mv.to && (e.move.promo||'')===(mv.promo||'')) continue;
              cf={ply:k, san:e.san, line:{id:e.id, n:e.n}, lineIds:[e.id]};
              break outer;
            }
          }
        }
        if(cf){
          r.conflict={ ply:cf.ply, newSan:c.sans[cf.ply], oldSan:cf.san, lineId:cf.line.id, lineName:cf.line.n, lineIds:cf.lineIds, count:cf.lineIds.length };
          r.res='alt';
        } else {
          const map=pgnBatchIdx[lineGObj.side];
          for(let k=(lineGObj.side==='w'?0:1); k<c.moves.length; k+=2){
            let arr=map.get(c.keys[k]); if(!arr){ arr=[]; map.set(c.keys[k], arr); }
            arr.push({gid:lineGObj.id, id:r.line.id, n:r.line.n, move:c.moves[k], san:c.sans[k]});
          }
        }
      }
    }
  });
  PARSED_PGN=results;
  let h=`<div><b>Found ${results.length} new unique line${results.length===1?'':'s'}</b></div>${pgnDetHtml}`;
  warns.forEach(w=>{ h+=`<div class="pv-warn">⚠️ ${escHtml(w)}</div>`; });
  if(results.length){
    h+=`<div class="pgn-batch-bar"><span id="pgnSelCount" class="pgn-sel-cnt"></span><div class="pgn-batch-btns"><button type="button" class="pgn-batch-btn" data-pgn-batch="all">All</button><button type="button" class="pgn-batch-btn" data-pgn-batch="none">None</button><button type="button" class="pgn-batch-btn" data-pgn-batch="clean">Clean only</button></div></div>`;
    h+=results.map((r,idx)=>{
      let cfHtml='';
      if(r.conflict){
        const c=r.conflict, mv=Math.floor(c.ply/2)+1+(c.ply%2?'...':'.');
        const cnt=c.count||1;
        const optAlt = cnt>1 ? `Demote new → Alt (keep ${cnt} Core lines at ${mv}${escHtml(c.oldSan)})` : `Demote new → Alt (keep "${escHtml(c.lineName)}" at ${mv}${escHtml(c.oldSan)})`;
        const optSwap = cnt>1 ? `Make new Core at ${mv}${escHtml(c.newSan)} (demote all ${cnt} Core lines → Alt)` : `Make new Core at ${mv}${escHtml(c.newSan)} (demote "${escHtml(c.lineName)}" → Alt)`;
        cfHtml=`<select data-pgn-res="${idx}" style="margin-top:4px;width:100%"><option value="alt" ${r.res==='alt'?'selected':''}>${optAlt}</option><option value="swap" ${r.res==='swap'?'selected':''}>${optSwap}</option></select>`;
      }
      return `<div class="pv-item"><label class="pv-chk"><input type="checkbox" data-pi="${idx}" aria-label="Import ${escHtml(r.line.n)}"${r.checked?' checked':''}></label><div><div><b>${escHtml(r.line.n)}</b> (${r.plies} plies${r.line.p?' · 🎯 arrows':''})</div><div class="pv-mv">${escHtml(r.line.m)}</div>${cfHtml}</div></div>`;
    }).join('');
  }
  box.innerHTML=h;
  if($('pgnSwitchGrpBtn') && pgnDet && pgnDet.gid){
    $('pgnSwitchGrpBtn').onclick=()=>{
      $('pgnGrp').value=pgnDet.gid;
      pgnGrpManual=true;
      $('pgnParseBtn').click();
    };
  }
  box.querySelectorAll('input[data-pi]').forEach(cb=>{
    cb.onchange=()=>{
      PARSED_PGN[+cb.dataset.pi].checked=cb.checked;
      syncPgnImportBtn();
    };
  });
  box.querySelectorAll('[data-pgn-batch]').forEach(b=>{
    b.onclick=()=>{
      const mode=b.dataset.pgnBatch;
      PARSED_PGN.forEach((r,idx)=>{
        if(!r) return;
        const next = mode==='all' ? true : (mode==='none' ? false : !r.conflict);
        r.checked = next;
        const cb = box.querySelector('input[data-pi="'+idx+'"]');
        if(cb) cb.checked = next;
      });
      syncPgnImportBtn();
    };
  });
  box.querySelectorAll('select[data-pgn-res]').forEach(sel=>{ sel.onchange=()=>{ PARSED_PGN[+sel.dataset.pgnRes].res=sel.value; }; });
  syncPgnImportBtn();
});
$('pgnImportBtn').addEventListener('click',async()=>{
  const chosenRecs=PARSED_PGN.filter(r=>r.checked);
  if(!chosenRecs.length) return;
  penalizeIfDirty();
  const grpById = new Map(allGroups().map(g=>[g.id, g]));
  const acceptedCoreIdx = {w:new Map(), b:new Map()};
  const acceptedCoreIds = new Set();
  const batchDemotes = [];
  let tierCh=false;
  chosenRecs.forEach(r=>{
    const gObj = grpById.get(r.line.gid);
    const compiled = (gObj && r.line.k!=='p' && r.line.m) ? compile({...r.line, side:gObj.side}) : null;
    const validComp = compiled && !compiled.err ? compiled : null;
    const wantCore = r.conflict ? (r.res==='swap') : (!r.line.t || r.line.t==='core');
    if(r.conflict){
      if(r.res==='swap'){
        const intra = (gObj && validComp) ? checkBatchCoreConflict(acceptedCoreIdx, gObj.side, gObj.id, r.line.id, validComp) : null;
        if(intra){
          r.line.t='alt';
          batchDemotes.push(`"${r.line.n}" → Alt (conflicts with batch Core "${intra.line.n}")`);
        } else {
          (r.conflict.lineIds || [r.conflict.lineId]).forEach(cid => {
            if(typeof cid==='string' && !acceptedCoreIds.has(cid)){ PROFILE_TIERS[cid]='alt'; tierCh=true; }
          });
          if(PROFILE_TIERS[r.line.id]){ delete PROFILE_TIERS[r.line.id]; tierCh=true; }
          r.line.t='core';
        }
      } else {
        r.line.t='alt';
      }
    } else if(!r.line.t){
      r.line.t=(r.line.k==='p')?'trap':'core';
    } else if(wantCore && gObj && validComp){
      const intra = checkBatchCoreConflict(acceptedCoreIdx, gObj.side, gObj.id, r.line.id, validComp);
      if(intra){
        r.line.t='alt';
        batchDemotes.push(`"${r.line.n}" → Alt (conflicts with batch Core "${intra.line.n}")`);
      }
    }
    if(r.line.t==='core' && r.line.k!=='p' && gObj && validComp){
      recordBatchCore(acceptedCoreIdx, gObj.side, gObj.id, r.line.id, r.line.n, validComp);
      acceptedCoreIds.add(r.line.id);
    }
    PATCHES.added.push(r.line);
  });
  if(tierCh) saveProfileTiers();
  const chosen=chosenRecs.map(r=>r.line);
  reconcilePatchesAgainstData(); savePatches(); rebuildRepertoire(); refreshDailySnap();
  const savedDisk = await persistRepertoireToDisk();
  const gid=chosen[0].gid;
  PARSED_PGN=[]; pgnGrpManual=false; $('pgnImportBtn').disabled=true; $('pgnImportBtn').textContent='➕ Import Selected'; $('pgnText').value=''; $('pgnPreview').style.display='none';
  S.tab=tabIndexForGid(gid);
  S._learnPinnedSel = (S.sel === 'random') || !!S._learnPinnedSel;
  S.sel=chosen[0].id;
  buildTabs(); buildStructSel(); buildSel();
  const pgnG=getEffectiveData().find(x=>x.id===gid);
  const pgnAudit=pgnG?auditGroupLines(pgnG.id,pgnG.side,pgnG.lines):[];
  const demMsg = batchDemotes.length ? (` · ⚠️ ${batchDemotes.length} conflicting swap(s) set to Alt`) : '';
  if(batchDemotes.length) showToast(`${batchDemotes.length} conflicting line(s) demoted to Alt`);
  setMsg(`✅ Imported ${chosen.length} line${chosen.length>1?'s':''} from PGN`+demMsg+(pgnAudit.length?` · ⚠️ ${pgnAudit.length} audit note(s) — check Share & Sync`:'')+(savedDisk?' · Saved to repertoire.js!':''),(pgnAudit.length||batchDemotes.length)?'info':'ok');
  startLine(true);
});

// Share & Sync handlers
if($('expPackProfBtn')) $('expPackProfBtn').addEventListener('click',async()=>{
  const pack=buildProfilePack();
  const ok = await downloadFile(`repertoire-pack-${pack.scope}-${new Date().toISOString().slice(0,10)}.json`, JSON.stringify(pack, null, 2), 'application/json');
  if(ok){ markBackupDone(); setMsg(`✅ Exported ${currentProfile().name}'s Profile Pack (${pack.groups.length} openings)`,'ok'); }
  else setMsg('Export cancelled.','info');
  render();
});
$('expPackTabBtn').addEventListener('click',async()=>{
  const pack=buildRepertoirePack(false);
  const slug=pack.scope;
  const ok = await downloadFile(`repertoire-pack-${slug}-${new Date().toISOString().slice(0,10)}.json`, JSON.stringify(pack, null, 2), 'application/json');
  if(ok){ markBackupDone(); setMsg(`✅ Exported clean Repertoire Pack (${slug}) — ready to share!`,'ok'); }
  else setMsg('Export cancelled.','info');
  render();
});
$('expPackAllBtn').addEventListener('click',async()=>{
  const pack=buildRepertoirePack(true);
  const ok = await downloadFile(`repertoire-pack-full-${new Date().toISOString().slice(0,10)}.json`, JSON.stringify(pack, null, 2), 'application/json');
  if(ok){ markBackupDone(); setMsg(`✅ Exported full Repertoire Pack (${ALL.length} lines, no SRS/notes) — ready to share!`,'ok'); }
  else setMsg('Export cancelled.','info');
  render();
});
$('impPackBtn').addEventListener('click',()=>$('impPackFile').click());
$('impPackFile').addEventListener('change',e=>{
  const f=e.target.files[0]; if(!f) return;
  const rd=new FileReader();
  rd.onload=async()=>{
    try{ await importRepertoirePack(rd.result); }
    catch(err){ setMsg('❌ Pack import failed: '+err.message,'bad'); render(); }
  };
  rd.onerror=()=>{ setMsg('❌ Could not read pack file.','bad'); render(); };
  rd.readAsText(f); e.target.value='';
});
if($('pgnExpFmt')) $('pgnExpFmt').addEventListener('change',e=>{
  S.pgnFmt = (e.target.value === 'flat') ? 'flat' : 'tree';
  savePrefs();
});
$('expPgnTabBtn').addEventListener('click',async()=>{
  const fmt = ($('pgnExpFmt') && $('pgnExpFmt').value) || S.pgnFmt || 'tree';
  const sc = ($('pgnExpScope') && $('pgnExpScope').value) || 'auto';
  const coreOnly = !!($('pgnCoreOnly') && $('pgnCoreOnly').checked);
  const eff = getEffectiveData();
  let groups, slug;
  if(sc === 'full'){ groups = eff; slug = 'full'; }
  else if(sc === 'active'){
    groups = eff.filter(g=>S.activeGids.includes(g.id));
    if(!groups.length) groups = eff;
    slug = currentProfile().id;
  } else if(sc !== 'auto'){
    const hit = eff.find(g=>g.id===sc);
    groups = hit ? [hit] : activeGroupsForExport(false);
    slug = hit ? hit.id : (groups.length===1 ? groups[0].id : currentProfile().id);
  } else {
    groups = activeGroupsForExport(false);
    slug = groups.length===1 ? groups[0].id : currentProfile().id;
  }
  const pgn = exportToPGN(groups, fmt, { coreOnly });
  const keepL = l => !coreOnly || (tierOf(l)==='core' && l.k!=='p');
  const lineCnt = groups.reduce((s,g)=>s+(g.lines||[]).filter(keepL).length, 0);
  const chapCnt = fmt==='tree' ? groups.filter(g=>(g.lines||[]).some(keepL)).length : lineCnt;
  const ok = await downloadFile(`repertoire-${slug}${coreOnly?'-core':''}${fmt==='flat'?'-flat':''}-${new Date().toISOString().slice(0,10)}.pgn`, pgn, 'application/x-chess-pgn');
  if(ok) setMsg(`✅ Exported ${slug}${coreOnly?' (Core)':''}.pgn (${chapCnt} chapter${chapCnt===1?'':'s'}, ${lineCnt} lines)`,'ok');
  else setMsg('Export cancelled.','info');
  render();
});
$('expPgnAllBtn').addEventListener('click',async()=>{
  const fmt = ($('pgnExpFmt') && $('pgnExpFmt').value) || S.pgnFmt || 'tree';
  const coreOnly = !!($('pgnCoreOnly') && $('pgnCoreOnly').checked);
  const groups = activeGroupsForExport(true);
  const pgn = exportToPGN(groups, fmt, { coreOnly });
  const keepL = l => !coreOnly || (tierOf(l)==='core' && l.k!=='p');
  const lineCnt = groups.reduce((s,g)=>s+(g.lines||[]).filter(keepL).length, 0);
  const chapCnt = fmt==='tree' ? groups.filter(g=>(g.lines||[]).some(keepL)).length : lineCnt;
  const ok = await downloadFile(`repertoire-full${coreOnly?'-core':''}${fmt==='flat'?'-flat':''}-${new Date().toISOString().slice(0,10)}.pgn`, pgn, 'application/x-chess-pgn');
  if(ok) setMsg(`✅ Exported full repertoire${coreOnly?' (Core)':''} .pgn (${chapCnt} chapter${chapCnt===1?'':'s'}, ${lineCnt} lines)`,'ok');
  else setMsg('Export cancelled.','info');
  render();
});
$('dlRepJsBtn').addEventListener('click',async()=>{
  const eff=getEffectiveData();
  const txt = "window.DATA = " + JSON.stringify(eff, null, 2) + ";\n";
  const ok = await downloadFile('repertoire.js', txt, 'application/javascript;charset=utf-8');
  if(ok) setMsg('✅ Downloaded repertoire.js ('+ALL.length+' lines)','ok');
  else setMsg('Export cancelled.','info');
  render();
});
$('copyCodeBtn').addEventListener('click',async()=>{
  const code=encodeSave();
  let ok=false;
  try{ if(navigator.clipboard && window.isSecureContext){ await navigator.clipboard.writeText(code); ok=true; } }catch(e){}
  if(!ok) ok=execCopyTextarea(code);
  if(ok){ markBackupDone(); setMsg('✅ Save code copied ('+Object.keys(ST).length+' lines, '+Object.keys(NOTES).length+' notes)','ok'); render(); }
  else { $('syncBox').style.display='block'; $('syncText').value=code; $('syncText').select(); setMsg('Select & copy the save code below',''); render(); }
});
$('pasteCodeBtn').addEventListener('click',()=>{ $('syncBox').style.display='block'; $('syncText').value=''; $('syncText').focus(); });
$('closeSyncBtn').addEventListener('click',()=>{ $('syncBox').style.display='none'; });
$('applyPasteBtn').addEventListener('click',async()=>{
  try{
    if(await applySavePayload($('syncText').value)){
      $('syncBox').style.display='none';
      setMsg('✅ Progress & notes restored ('+Object.keys(ST).length+' lines)!','ok'); render();
    }
  }catch(e){ setMsg('❌ Invalid save code: '+e.message,'bad'); render(); }
});
$('exportJsonBtn').addEventListener('click',async()=>{
  const gapSkipArr = (GAP_SKIP && typeof GAP_SKIP.forEach === 'function')
    ? [...GAP_SKIP].filter(x => typeof x === 'string' && x)
    : [];
  const content=JSON.stringify({
    v:4,
    profile:currentProfile(),
    ts:Date.now(),
    exported:new Date().toISOString(),
    st:ST,
    notes:NOTES,
    patches:PATCHES,
    blitz:BLITZ_REC,
    time:STUDY_TIME,
    posErr:POS_ERR,
    posM:POS_M,
    tiers:PROFILE_TIERS,
    revlog:REVLOG,
    gapSkip:gapSkipArr,
    daily:(typeof sanitizeDailyStat==='function') ? sanitizeDailyStat(DAILY_STAT) : DAILY_STAT,
    newCap:getDailyNewCap(),
    newDay:getRawNewDayObj(),
    prefs:JSON.parse(serializePrefs())
  },null,2);
  const ok = await downloadFile(PROFILE_ID+'-progress-'+new Date().toISOString().slice(0,10)+'.json', content, 'application/json');
  if(ok){ markBackupDone(); setMsg('✅ Backup saved!','ok'); }
  else setMsg('Backup cancelled.','info');
  render();
});
$('importJsonBtn').addEventListener('click',()=>$('importFile').click());
$('importFile').addEventListener('change',e=>{
  const f=e.target.files[0]; if(!f) return;
  const rd=new FileReader();
  rd.onload=async()=>{
    try{ if(await applySavePayload(rd.result)){ setMsg('✅ Imported '+f.name,'ok'); render(); } }
    catch(err){ setMsg('❌ Import failed: '+err.message,'bad'); render(); }
  };
  rd.onerror=()=>{ setMsg('❌ Could not read backup file.','bad'); render(); };
  rd.readAsText(f); e.target.value='';
});
$('clearPatchBtn').addEventListener('click',async()=>{
  if(!patchCount()){ setMsg('No unbaked local edits to revert.',''); render(); return; }
  if(!confirm('Revert all '+patchCount()+' unbaked local edits back to repertoire.js?')) return;
  penalizeIfDirty();
  if(typeof exitActiveSubRunner === 'function') exitActiveSubRunner(true);
  exitSpotDrill(); cancelBlitzRun(); exitSandbox(true); if(typeof exitWorkout==='function') exitWorkout(true);
  if(S.mode==='blitz'){
    S.mode='drill';
    document.querySelectorAll('#modeSeg button').forEach(x=>{ x.classList.toggle('on', x.dataset.mode==='drill'); x.classList.remove('blitz-on'); });
    if($('blitzHud')) $('blitzHud').style.display='none';
    if($('blitzOver')) $('blitzOver').style.display='none';
  }
  S.retryQ=[]; S.retryQueuedAt={}; S.retryPly={}; S.retryLeft={};
  if(S.spotOnly && S.spotOnly.clear) S.spotOnly.clear();
  if(typeof clearSubtreeFilter==='function') clearSubtreeFilter(); else S.subtreeFilter=null;
  S.treePath=[]; S.treeView='tree'; S.treeContrast=null; S.lesson=null; clearTreePreviewState();
  PATCHES={added:[],updated:{},removed:[],groups:[]}; savePatches();
  const validGids = new Set(DATA.map(g=>g.id));
  S.activeGids = S.activeGids.filter(id=>validGids.has(id));
  if(Array.isArray(S.focusGids)) S.focusGids = S.focusGids.filter(id=>validGids.has(id));
  const prof = currentProfile();
  const presetKey = (prof && (prof.preset || prof.id)) || 'nara';
  if(!S.activeGids.length) S.activeGids = (PROFILE_PRESETS[presetKey] || PROFILE_PRESETS.nara).filter(id=>validGids.has(id));
  if(!S.activeGids.length && DATA.length) S.activeGids = [DATA[0].id];
  savePrefs();
  rebuildRepertoire();
  if(typeof seedPosM === 'function') seedPosM();
  refreshDailySnap();
  if(typeof refreshPgnGrp==='function') refreshPgnGrp();
  if(typeof refreshPgnExpScope==='function') refreshPgnExpScope();
  renderActiveMixChips();
  if(window.__syncFilterBtn) window.__syncFilterBtn();
  if(GAME_SCAN) refreshGameScanAfterChange();
  const savedDisk = await persistRepertoireToDisk();
  S.sel='random'; S._learnPinnedSel=false; buildTabs(); buildStructSel(); buildSel();
  if($('treePanel') && $('treePanel').style.display!=='none' && typeof renderTreePanel==='function'){ renderTreePanel(); if(window.__syncTreeBoard) window.__syncTreeBoard(); }
  setMsg('Reverted local edits.'+(savedDisk?' · Saved to repertoire.js!':''),''); startLine(true);
});

// Desktop keyboard shortcuts
document.addEventListener('keydown',e=>{
  if(e.key==='Tab' && !e.ctrlKey && !e.metaKey && !e.altKey){
    const top = (typeof topVisibleDialog === 'function') ? topVisibleDialog() : null;
    if(top && typeof trapDialogTab === 'function'){
      trapDialogTab(e, top);
      return;
    }
  }
  if(e.ctrlKey || e.metaKey || e.altKey) return;
  if(e.key==='Escape' && typeof window.__handleAndroidBack==='function'){
    if(window.__handleAndroidBack()) e.preventDefault();
    return;
  }
  const tgt = e.target;
  const tagN = (tgt && tgt.tagName) ? tgt.tagName.toUpperCase() : '';
  if(tagN==='INPUT'||tagN==='TEXTAREA'||tagN==='SELECT'||(tgt && tgt.isContentEditable)) return;
  if(typeof isDrillUiPaused==='function' && isDrillUiPaused()) return;
  if(['repModal','workoutSheet','helpModal','profileModal','promoModal','statsPanel','treePanel','filterPanel'].some(id=>{ const el=$(id); return el && el.style.display!=='none'; })) return;
  if(document.querySelector && document.querySelector('.drawer.open')) return;
  if((e.key===' '||e.key==='Enter') && (tagN==='BUTTON'||tagN==='A')) return;
  if(e.key==='ArrowLeft'&&!S.sandbox&&!S.workout&&S.mode!=='blitz'&&(S.mode==='learn'||S.done||S.graded)){ e.preventDefault(); jumpToPly(S.ply-1); }
  else if(e.key==='ArrowRight'&&!S.sandbox&&!S.workout&&S.mode!=='blitz'&&(S.mode==='learn'||S.done||S.graded)){ e.preventDefault(); jumpToPly(S.ply+1); }
  else if((e.key==='h'||e.key==='H')&&S.mode!=='blitz'&&!S.sandbox){ $('hintBtn').click(); }
  else if((e.key==='r'||e.key==='R')&&S.mode!=='blitz'&&!S.sandbox){ $('restartBtn').click(); }
  else if(e.key==='m'||e.key==='M'){ $('muteBtn').click(); }
  else if(e.key==='t'||e.key==='T'){ $('themeBtn').click(); }
  else if(e.key==='f'||e.key==='F'){ if($('flipBtn')) $('flipBtn').click(); }
  else if((e.key===' '||e.key==='Enter')&&(S.done||S.graded)&&S.mode!=='blitz'&&!S.sandbox&&!S.workout){
    e.preventDefault();
    if(S.recallMode && S.mode==='drill' && S.showPlans && !S.planRevealed){ S.planRevealed=true; render(); }
    else advanceNextLine();
  }
});


function refreshPgnExpScope(){
  const fmtEl = $('pgnExpFmt');
  if(fmtEl) fmtEl.value = (S.pgnFmt === 'flat') ? 'flat' : 'tree';
  const el = $('pgnExpScope'); if(!el) return;
  const cur = el.value || 'auto';
  const eff = getEffectiveData();
  const opts = [
    '<option value="auto">Current Tab</option>',
    '<option value="active">'+escHtml(currentProfile().name)+' Active ('+S.activeGids.length+' openings)</option>',
    '<option value="full">Full Repertoire ('+ALL.length+' lines)</option>'
  ].concat(eff.map(g=>'<option value="'+escHtml(g.id)+'">'+(g.side==='w'?'♙ ':'♟ ')+escHtml(g.name)+' ('+(g.lines||[]).length+')</option>'));
  el.innerHTML = opts.join('');
  el.value = (cur==='auto'||cur==='active'||cur==='full'||eff.some(g=>g.id===cur)) ? cur : 'auto';
}

if($('flipBtn')) $('flipBtn').addEventListener('click',()=>{ S.flipped=!S.flipped; render(); });
if($('sbEngBtn')) $('sbEngBtn').addEventListener('click',()=>{ if(S.workout && S.workout.kind === 'curveball') return; S.sbEngineOn=!S.sbEngineOn; SF_FEN=''; render(); });
if($('auditTabBtn')) $('auditTabBtn').addEventListener('click',()=>runAuditUI(false));
if($('auditAllBtn')) $('auditAllBtn').addEventListener('click',()=>runAuditUI(true));
if($('quickBakBtn')) $('quickBakBtn').addEventListener('click',()=>{ $('exportJsonBtn').click(); });

const closeRepAndRefresh = () => {
  closeRepCustomizer();
  if(typeof closeDialogFocus==='function') closeDialogFocus($('repModal'));
  if(typeof syncDrillPauseState==='function') syncDrillPauseState();
  if(typeof flushPendingFivePipLaunch==='function') flushPendingFivePipLaunch();
};
if($('repCloseBtn')) $('repCloseBtn').onclick = closeRepAndRefresh;
if($('repDoneBtn')) $('repDoneBtn').onclick = closeRepAndRefresh;
if($('repModal')) $('repModal').onclick = e=>{ if(e.target===$('repModal')) closeRepAndRefresh(); };

window.__handleAndroidBack = function(){
  if($('promoModal') && $('promoModal').style.display!=='none'){ if(typeof dismissPromoModal==='function') dismissPromoModal(); else if($('promoModal').remove) $('promoModal').remove(); if(typeof syncDrillPauseState==='function') syncDrillPauseState(); return true; }
  if($('workoutSheet') && $('workoutSheet').style.display!=='none'){ closeWorkoutSheet(); if(typeof syncDrillPauseState==='function') syncDrillPauseState(); return true; }
  if($('repModal') && $('repModal').style.display!=='none'){ closeRepAndRefresh(); return true; }
  if($('profileModal') && $('profileModal').style.display!=='none'){
    if(!SHOW_FIRST_LAUNCH){ $('profileModal').style.display='none'; if(typeof closeDialogFocus==='function') closeDialogFocus($('profileModal')); if(typeof syncDrillPauseState==='function') syncDrillPauseState(); }
    return true;
  }
  if($('helpModal') && $('helpModal').style.display!=='none'){ $('helpModal').style.display='none'; if(typeof closeDialogFocus==='function') closeDialogFocus($('helpModal')); if(typeof syncDrillPauseState==='function') syncDrillPauseState(); return true; }
  if($('treePanel') && $('treePanel').style.display!=='none'){
    if(S.treeView === 'contrast'){
      S.treeView = 'tree'; S.treeContrast = null; S.treePreviewArrows = null;
      if(typeof renderTreePanel==='function') renderTreePanel();
      if(window.__syncTreeBoard) window.__syncTreeBoard();
      return true;
    }
    if(window.__closeTree) window.__closeTree(); else $('treePanel').style.display='none';
    if(typeof syncDrillPauseState==='function') syncDrillPauseState();
    return true;
  }
  if($('statsPanel') && $('statsPanel').style.display!=='none'){ $('statsPanel').style.display='none'; if($('statsTogBtn')) $('statsTogBtn').classList.remove('on'); if(typeof syncDrillPauseState==='function') syncDrillPauseState(); return true; }
  if($('filterPanel') && $('filterPanel').style.display!=='none'){ $('filterPanel').style.display='none'; if(window.__syncFilterBtn) window.__syncFilterBtn(); else if($('filterTogBtn')) $('filterTogBtn').classList.remove('on'); if(typeof syncDrillPauseState==='function') syncDrillPauseState(); return true; }
  const openDr = document.querySelector('.drawer.open');
  if(openDr){ openDr.classList.remove('open'); document.querySelectorAll('.tb-tabs button[data-dr]').forEach(x=>x.classList.remove('on')); if(typeof syncDrillPauseState==='function') syncDrillPauseState(false); return true; }
  if(S.workout){ exitWorkout(); return true; }
  if(S.inRewindPhase || S.rewindTimer){
    if(typeof cancelRewindToFinish==='function') cancelRewindToFinish();
    else if(typeof clearRewindState==='function') clearRewindState();
    return true;
  }
  if(typeof isSingleLineSubRunnerActive==='function' ? isSingleLineSubRunnerActive() : ((S.lockIn && S.lockIn.active) || (S.ghostDuel && S.ghostDuel.active) || S.revengeBounty)){
    if(typeof exitActiveSubRunner==='function') exitActiveSubRunner(false);
    else if(typeof exitRivalryAndLockInModes==='function') exitRivalryAndLockInModes();
    return true;
  }
  if(S.sandbox){ exitSandbox(); return true; }
  if(S.spotDrill){ toggleSpotDrill(false); return true; }
  if(S.subtreeFilter){ penalizeIfDirty(); clearSubtreeFilter(); S.sel='random'; S._learnPinnedSel=false; buildTabs(); buildStructSel(); buildSel(); if(window.__syncFilterBtn) window.__syncFilterBtn(); setMsg('Exited Subtree Drill.',''); startLine(true); return true; }
  return false;
};

// ======================= BOOT =======================
applyTheme(S.theme);
loadStorage();
migrateSt15();
migrateSt16();
migrateSt17();
migrateSt18();
migrateSt23();
if(typeof migrateSt38==='function') migrateSt38();
rebuildRepertoire();
migratePosKeysForLegalEp();
if(!SHOW_FIRST_LAUNCH) seedPosM();
if(typeof reconcileAutoSnapCap==='function') reconcileAutoSnapCap();
function refreshPgnGrp(){ const el=$('pgnGrp'); if(!el) return; const cur=el.value; el.innerHTML = allGroups().map(g=>'<option value="'+escHtml(g.id)+'">'+(g.side==='w'?'♙ ':'♟ ')+escHtml(g.name)+'</option>').join(''); if(cur) el.value=cur; } refreshPgnGrp();

refreshPgnExpScope();
buildFilt(); buildStructSel(); buildTabs(); buildSel();
startLine(true);
initDiskSync();


updateBackupStatus();

// Mobile collapsible filter panel
(function(){
  const btn = $('filterTogBtn'), panel = $('filterPanel');
  if(!btn || !panel) return;
  function syncFilterBtn(){
    const active = S.filt!=='core' || S.struct!=='all' || ($('q') && $('q').value.trim().length>0);
    btn.classList.toggle('on', panel.style.display!=='none' || active);
    btn.textContent = panel.style.display!=='none' ? 'Filter ▴' : (active ? 'Filter •' : 'Filter');
  }
  btn.onclick = () => {
    const open = panel.style.display === 'none';
    panel.style.display = open ? 'block' : 'none';
    if(open){
      if(S) S.uiPauseOverride = false;
      if($('treePanel') && $('treePanel').style.display!=='none' && window.__closeTree) window.__closeTree();
      if($('statsPanel')) $('statsPanel').style.display='none';
      if($('statsTogBtn')) $('statsTogBtn').classList.remove('on');
    }
    syncFilterBtn();
    if(typeof syncDrillPauseState==='function') syncDrillPauseState();
  };
  ['filt','structSel','q'].forEach(id=>{
    const el=$(id); if(el) el.addEventListener('click', ()=>setTimeout(syncFilterBtn, 20));
  });
  if($('q')) $('q').addEventListener('input', syncFilterBtn);
  window.__syncFilterBtn = syncFilterBtn;
  syncFilterBtn();
})();

// Gestures & tips modal
(function(){
  const btn=$('helpBtn'), modal=$('helpModal'), closeBtn=$('helpCloseBtn');
  if(!btn || !modal) return;
  btn.onclick = () => { if(S) S.uiPauseOverride = false; modal.style.display = 'flex'; if(typeof openDialogFocus==='function') openDialogFocus(modal); if(typeof syncDrillPauseState==='function') syncDrillPauseState(); };
  if(closeBtn) closeBtn.onclick = () => { modal.style.display = 'none'; if(typeof closeDialogFocus==='function') closeDialogFocus(modal); if(typeof syncDrillPauseState==='function') syncDrillPauseState(); };
  modal.onclick = (e) => { if(e.target === modal){ modal.style.display = 'none'; if(typeof closeDialogFocus==='function') closeDialogFocus(modal); if(typeof syncDrillPauseState==='function') syncDrillPauseState(); } };
})();

// ======================= SPAR & BREADCRUMB OPENING TREE =======================
if($('sparBtn2')) $('sparBtn2').addEventListener('click', ()=>{
  closeOverlayPanelsForPlay({ skipRender: true });
  const wasWorkout = !!(S.workout && typeof exitWorkout==='function');
  if(wasWorkout){
    exitWorkout();
    if(S.mode==='drill' && S.line && !S.done && !S.graded && !S.intro && !S.extIntro && !S.stageIntro && !S.spotDrill) S.ungradedReplay = true;
  }
  enterSandbox(true);
  if(typeof syncDrillPauseState==='function') syncDrillPauseState();
});
if($('sbSparBtn')) $('sbSparBtn').addEventListener('click', ()=>{
  if(S.workout && S.workout.kind === 'curveball') return;
  S.sbSpar = !S.sbSpar;
  if(S.sbSpar) S.sbEngineOn = true;
  SF_FEN = '';
  render();
});


(function initBreadcrumbTree(){
  const btn = $('treeTogBtn'), panel = $('treePanel');
  if(!btn || !panel) return;
  const normSan = s => String(s || '').replace(/[+#!?]/g, '');

  function buildTrie(lines){
    const root = { san:'', ply:0, children:new Map(), lines:[] };
    lines.forEach(l=>{
      root.lines.push(l);
      let cur = root;
      for(let i=0;i<l.sans.length;i++){
        const s = l.sans[i];
        const k = normSan(s);
        if(!cur.children.has(k)) cur.children.set(k, { san:s, ply:i+1, children:new Map(), lines:[] });
        cur = cur.children.get(k);
        cur.lines.push(l);
      }
    });
    return root;
  }
  function fmtPly(ply, san){
    const mn = Math.floor((ply-1)/2) + 1;
    return (ply % 2 === 1) ? (mn + '.' + san) : (mn + '...' + san);
  }
  function syncTreeBoard(path){
    let pos = startPos(), last = null;
    for(const san of path){
      const m = parseSAN(pos, san);
      if(!m) break;
      pos = makeMove(pos, m); last = m;
    }
    S.treePreviewPos = pos; S.treePreviewLast = last;
    render();
  }
  function closeTree(){
    panel.style.display='none'; btn.classList.remove('on');
    S.treeView = 'tree'; S.treeContrast = null;
    clearTreePreviewState();
    if(typeof syncDrillPauseState==='function') syncDrillPauseState();
    render();
  }

  window.renderTreePanel = function(){
    S.treePreviewArrows = null;
    const t = TABS[S.tab];
    const isMixed = !t || t.isDueTab || S.tab===TABS.length-1;
    const rawL = rawTabLines(S.tab);
    const fLines = rawL.filter(l => isMixed ? passStruct(l) : (passType(l) && passStruct(l)));
    const dueAll = (t && t.isDueTab) ? t.lines.filter(passStruct) : [];
    const fellBackAll = !(t && t.isDueTab) && !fLines.length && rawL.length > 0;
    let lines = (t && t.isDueTab) ? (dueAll.length ? dueAll : t.lines).slice() : (fLines.length ? fLines : rawL).slice();
    if(isMixed && S.treeSide !== 'all') lines = lines.filter(l => l.side === S.treeSide);
    const trie = buildTrie(lines);
    let node = trie;
    const validPath = [];
    for(const san of S.treePath){
      const k = normSan(san);
      if(node.children.has(k)){ node = node.children.get(k); validPath.push(node.san); }
      else break;
    }
    if(!(S.treeView === 'contrast' && S.treeContrast && S.treeContrast.fromFinish)){
      S.treePath = validPath;
    }
    const curSide = node.lines.length ? node.lines[0].side : 'w';
    S.treePreviewSide = (isMixed && S.treeSide !== 'all') ? S.treeSide : curSide;
    const reOv = (typeof OVERLAY_RE !== 'undefined') ? OVERLAY_RE : /^([gbr]:(?!([a-h][1-8])-\2$)[a-h][1-8]-[a-h][1-8]|r:[a-h][1-8])$/;
    const sameUnansDrill = !!((S.mode === 'drill' || S.mode === 'blitz') && !S.done && !S.graded && S.line && node.lines.some(l => l && l.id === S.line.id));

    if(S.treeView === 'contrast'){
      const tc = S.treeContrast;
      const ct = (tc && typeof buildSiblingContrast === 'function')
        ? buildSiblingContrast(tc.hubPk, tc.side, tc.moveKeyA, tc.moveKeyB, { gid: tc.gid, lines: tc.fromFinish ? undefined : lines })
        : null;
      if(!ct){
        S.treeView = 'tree';
        S.treeContrast = null;
        S.treePath = validPath;
      } else {
        tc.moveKeyA = ct.a.mk;
        tc.moveKeyB = ct.b.mk;
        if(ct.side === 'w' || ct.side === 'b') S.treePreviewSide = ct.side;
        const contrastUnansDrill = !!(sameUnansDrill || (
          (S.mode === 'drill' || S.mode === 'blitz') && !S.done && !S.graded && S.line && (
            (ct.a && ct.a.line && ct.a.line.id === S.line.id) ||
            (ct.b && ct.b.line && ct.b.line.id === S.line.id)
          )
        ));
        const arrowsSuppressed = !S.showArrows || !!S.workout || contrastUnansDrill;
        const filterOv = arr => Array.isArray(arr) ? arr.filter(tok => typeof tok === 'string' && reOv.test(tok)) : [];
        const aSrc = (ct.arrows && Array.isArray(ct.arrows.onlyA) && ct.arrows.onlyA.length) ? ct.arrows.onlyA : (ct.a ? ct.a.arrows : []);
        const bSrc = (ct.arrows && Array.isArray(ct.arrows.onlyB) && ct.arrows.onlyB.length) ? ct.arrows.onlyB : (ct.b ? ct.b.arrows : []);
        const sSrc = (ct.arrows && Array.isArray(ct.arrows.shared)) ? ct.arrows.shared : [];
        const dSrc = (ct.arrows && Array.isArray(ct.arrows.diff)) ? ct.arrows.diff : [];
        const aToks = filterOv(aSrc), bToks = filterOv(bSrc), sToks = filterOv(sSrc), dToks = filterOv(dSrc);
        let pKey = tc.previewKey || 'hub';
        if(arrowsSuppressed) pKey = 'hub';
        if(pKey === 'a' && aToks.length) S.treePreviewArrows = aToks;
        else if(pKey === 'b' && bToks.length) S.treePreviewArrows = bToks;
        else if(pKey === 'shared' && sToks.length) S.treePreviewArrows = sToks;
        else if(pKey === 'diff' && dToks.length) S.treePreviewArrows = dToks;
        else { pKey = 'hub'; S.treePreviewArrows = null; }
        tc.previewKey = pKey;

        const basePly = (typeof ct.hubPly === 'number' && Number.isFinite(ct.hubPly) && ct.hubPly >= 0) ? ct.hubPly : validPath.length;
        const pillsHtml = '<div class="tr-sib-pills" role="group" aria-label="Sibling replies">' +
          (ct.replies || []).slice(0, 6).map(rep => {
            const isA = rep.mk === ct.a.mk;
            const isB = rep.mk === ct.b.mk;
            const cls = 'tr-sib-pill' + (isA ? ' is-a' : (isB ? ' is-b' : ''));
            const tag = isA ? '<span class="tr-sib-tag">X</span>' : (isB ? '<span class="tr-sib-tag">Y</span>' : '');
            const cnt = rep.lineCount > 1 ? '<span class="tr-sib-cnt">(' + rep.lineCount + ')</span>' : '';
            return '<button type="button" class="' + cls + '" data-cmp-mk="' + escHtml(rep.mk) + '" aria-pressed="' + ((isA || isB) ? 'true' : 'false') + '">' +
              tag + '<span>' + escHtml(rep.san || rep.mk) + '</span>' + cnt + '</button>';
          }).join('') +
          '</div>';

        const hasMoveNote = !!((ct.a && ct.a.moveNote) || (ct.b && ct.b.moveNote));
        const renderCard = (s, slot) => {
          const isA = slot === 'a';
          const lbl = isA ? 'Card X' : 'Card Y';
          const oppTxt = s.oppSan ? fmtPly(basePly + 1, s.oppSan) : (s.mk || '-');
          const userTxt = s.userSan ? fmtPly(basePly + 2, s.userSan) : '-';
          const replyBadge = ct.replyDiffers ? '<span class="tr-cmp-badge' + (isA ? '' : ' diff-b') + '">Diff reply</span>' : '';
          const stTxt = s.st || (s.plan && s.plan.st) || 'No structure';
          const stBadge = ct.structDiffers ? '<span class="tr-cmp-badge' + (isA ? '' : ' diff-b') + '">Diff struct</span>' : '';
          const sp = (!s.plan && s.synthPlan && typeof s.synthPlan === 'object') ? s.synthPlan : null;
          const synthHtml = sp
            ? '<div class="tr-cmp-synth">' +
                (sp.g ? '<div><b>Goal:</b> ' + escHtml(sp.g) + '</div>' : '') +
                (sp.b ? '<div><b>Break:</b> ' + escHtml(sp.b) + '</div>' : '') +
                (sp.r ? '<div><b>Route:</b> ' + escHtml(sp.r) + '</div>' : '') +
                (sp.w ? '<div><b>Watch:</b> ' + escHtml(sp.w) + '</div>' : '') +
              '</div>'
            : '';
          const bpHtml = (s.plan && typeof s.plan === 'object')
            ? '<div class="tr-cmp-bp">' +
                '<div class="tr-cmp-box"><span class="bp-lbl goal">Goal</span>' + escHtml(s.plan.g || '-') + '</div>' +
                '<div class="tr-cmp-box"><span class="bp-lbl brk">Break</span>' + escHtml(s.plan.b || '-') + '</div>' +
                '<div class="tr-cmp-box"><span class="bp-lbl rte">Route</span>' + escHtml(s.plan.r || '-') + '</div>' +
                '<div class="tr-cmp-box"><span class="bp-lbl wat">Watch</span>' + escHtml(s.plan.w || '-') + '</div>' +
              '</div>'
            : '<div class="tr-cmp-fallback">' + escHtml(s.fallbackNote || 'No blueprint plan recorded for this line.') + '</div>' + synthHtml;
          const noteHtml = hasMoveNote ? '<div class="tr-cmp-note" id="' + (isA ? 'trCmpNoteA' : 'trCmpNoteB') + '"></div>' : '';
          const learnBtnHtml = s.line
            ? '<div class="tr-cmp-act"><button type="button" class="tr-cmp-learn" data-cmp-learn="' + slot + '">📖 Learn ' + (isA ? 'X' : 'Y') + '</button></div>'
            : '';
          const lineMeta = (s.lineCount || 0) + ' line' + ((s.lineCount || 0) === 1 ? '' : 's') + (s.coreCount ? (' · ' + s.coreCount + ' core') : '');
          return '<div class="tr-cmp-card ' + (isA ? 'is-a' : 'is-b') + '">' +
            '<div class="tr-cmp-hd"><span class="tr-cmp-lbl">' + lbl + '</span><span class="tr-meta">' + escHtml(lineMeta) + '</span></div>' +
            '<div class="tr-cmp-moves"><span>' + escHtml(oppTxt) + '</span><span class="tr-sep">→</span><span>' + escHtml(userTxt) + '</span>' + replyBadge + '</div>' +
            '<div class="tr-cmp-st"><span class="tr-cmp-chip">' + escHtml(stTxt) + '</span>' + stBadge + '</div>' +
            bpHtml + noteHtml + learnBtnHtml +
          '</div>';
        };

        const prevBtns = [
          { k: 'hub', lbl: 'Hub', dis: false },
          { k: 'a', lbl: 'Preview X', dis: arrowsSuppressed || !aToks.length },
          { k: 'b', lbl: 'Preview Y', dis: arrowsSuppressed || !bToks.length },
          { k: 'shared', lbl: 'Shared', dis: arrowsSuppressed || !sToks.length },
          { k: 'diff', lbl: 'Diff', dis: arrowsSuppressed || !dToks.length }
        ];
        const prevNoteTxt = contrastUnansDrill
          ? 'Arrows hidden during active drill.'
          : (S.workout ? 'Arrows hidden during workout.' : (!S.showArrows ? 'Turn on Plan Arrows to preview overlays.' : ''));
        const diffLegHtml = (pKey === 'diff')
          ? '<div class="tr-diff-leg"><span><i class="tr-leg-dot g"></i>X reply</span><span><i class="tr-leg-dot b"></i>Y reply</span><span><i class="tr-leg-dot r"></i>Opponent fork</span></div>'
          : '';
        const prevBarHtml = '<div class="tr-prev-bar" role="group" aria-label="Arrow preview">' +
          prevBtns.map(pb =>
            '<button type="button" class="tr-prev-btn' + (pKey === pb.k ? ' on' : '') + '" data-cmp-prev="' + pb.k + '" aria-pressed="' + (pKey === pb.k ? 'true' : 'false') + '"' + (pb.dis ? ' disabled' : '') + '>' + pb.lbl + '</button>'
          ).join('') +
          '</div>' + diffLegHtml + (prevNoteTxt ? '<div class="tr-prev-note">' + escHtml(prevNoteTxt) + '</div>' : '');

        panel.innerHTML = '<div class="tree-hd"><span>⇄ Compare · ' + escHtml(t ? t.name : '') + '</span><div><button type="button" id="trCompareBackBtn">◀ Tree</button> <button type="button" id="treeCloseBtn" aria-label="Close">✕</button></div></div>' +
          pillsHtml +
          '<div class="tr-cmp-grid">' + renderCard(ct.a, 'a') + renderCard(ct.b, 'b') + '</div>' +
          prevBarHtml;

        if(hasMoveNote){
          const na = $('trCmpNoteA'), nb = $('trCmpNoteB');
          if(na){
            if(ct.a && ct.a.moveNote) na.textContent = '💡 ' + ct.a.moveNote;
            else { na.textContent = 'No ply note'; na.classList.add('tr-cmp-none'); }
          }
          if(nb){
            if(ct.b && ct.b.moveNote) nb.textContent = '💡 ' + ct.b.moveNote;
            else { nb.textContent = 'No ply note'; nb.classList.add('tr-cmp-none'); }
          }
        }
        $('treeCloseBtn').onclick = closeTree;
        if($('trCompareBackBtn')) $('trCompareBackBtn').onclick = ()=>{
          S.treeView = 'tree'; S.treeContrast = null; S.treePreviewArrows = null;
          renderTreePanel(); syncTreeBoard(S.treePath);
        };
        panel.querySelectorAll('[data-cmp-mk]').forEach(pb=>{
          pb.onclick = ()=>{
            const mk = pb.dataset.cmpMk;
            if(!mk || !S.treeContrast) return;
            if(mk === S.treeContrast.moveKeyA || mk === S.treeContrast.moveKeyB){
              const tmp = S.treeContrast.moveKeyA;
              S.treeContrast.moveKeyA = S.treeContrast.moveKeyB;
              S.treeContrast.moveKeyB = tmp;
            } else {
              S.treeContrast.moveKeyB = mk;
            }
            renderTreePanel(); syncTreeBoard(S.treePath);
          };
        });
        panel.querySelectorAll('[data-cmp-prev]').forEach(pb=>{
          pb.onclick = ()=>{
            if(pb.disabled || !S.treeContrast) return;
            S.treeContrast.previewKey = pb.dataset.cmpPrev || 'hub';
            renderTreePanel(); syncTreeBoard(S.treePath);
          };
        });
        panel.querySelectorAll('[data-cmp-learn]').forEach(lb=>{
          lb.onclick = ()=>{
            const slot = lb.dataset.cmpLearn;
            const sideCard = slot === 'a' ? ct.a : ct.b;
            if(!sideCard || !sideCard.line) return;
            const mvLen = Array.isArray(sideCard.line.moves) ? sideCard.line.moves.length : 0;
            openLineInLearn(sideCard.line, Math.min(basePly + 2, mvLen));
          };
        });
        return;
      }
    }

    if(S.showArrows && !S.workout && !sameUnansDrill && node.lines.length === 1 && validPath.length === node.lines[0].moves.length && node.lines[0].p && Array.isArray(node.lines[0].p.a)){
      const arrows = node.lines[0].p.a.filter(tok => typeof tok === 'string' && reOv.test(tok));
      if(arrows.length) S.treePreviewArrows = arrows;
    }
    let sharedPlyNote = '';
    if(validPath.length > 0 && !sameUnansDrill && !S.workout && node.lines.length > 0){
      const plyIdx = validPath.length - 1;
      const firstRaw = (node.lines[0] && node.lines[0].c && typeof node.lines[0].c[plyIdx] === 'string') ? node.lines[0].c[plyIdx].trim() : '';
      if(firstRaw && node.lines.every(ln => ln && ln.c && typeof ln.c[plyIdx] === 'string' && ln.c[plyIdx].trim() === firstRaw)){
        sharedPlyNote = firstRaw;
      }
    }
    const nextTurn = (validPath.length % 2 === 0) ? 'w' : 'b';
    const crumbs = '<div class="tr-crumbs"><button class="tr-crumb'+(validPath.length===0?' cur':'')+'" data-cp="0">Start</button>' +
      validPath.map((san, idx)=>'<span class="tr-sep">›</span><button class="tr-crumb'+(idx===validPath.length-1?' cur':'')+'" data-cp="'+(idx+1)+'">'+escHtml(fmtPly(idx+1, san))+'</button>').join('') +
      '</div>';
    const sideBar = isMixed
      ? '<div class="tr-sides">'+['all','w','b'].map(sd=>'<button class="'+(S.treeSide===sd?'on':'')+'" data-ts="'+sd+'">'+(sd==='all'?'All':(sd==='w'?'♙ White':'♟ Black'))+'</button>').join('')+'</div>'
      : '';
    const plyNoteHtml = sharedPlyNote ? '<div id="trPlyNote" class="tr-c-note"></div>' : '';
    const kids = [...node.children.values()].sort((a,b)=>b.lines.length - a.lines.length);
    const nowT = Date.now();
    const listHtml = kids.length ? '<div class="tr-list">' + kids.map(ch=>{
      const tot = ch.lines.length;
      const mast = ch.lines.filter(isMastered).length;
      const pct = tot ? Math.round((mast/tot)*100) : 0;
      const fCls = pct>=70 ? '' : (pct>0 ? 'mid' : 'lo');
      let eCnt = 0, bestTier = '';
      const seenK = new Set(), rank = {fresh:3, cooling:2, old:1};
      ch.lines.forEach(ln=>{
        if(!ln.keys) return;
        const p = ch.ply - 1;
        if((p%2===0?'w':'b') !== ln.side) return;
        const pk = ln.keys[p]; if(!pk || seenK.has(pk)) return;
        seenK.add(pk);
        const st = posErrStatus(POS_ERR[pk], nowT);
        if(st && st.tier!=='fixed'){ eCnt += st.cnt; if((rank[st.tier]||0)>(rank[bestTier]||0)) bestTier=st.tier; }
      });
      const errHtml = eCnt ? '<span class="tree-err '+bestTier+'">⚠'+eCnt+'</span>' : '';
      const who = isMixed ? '' : ('<span class="tr-who '+(nextTurn===curSide?'you':'opp')+'">'+(nextTurn===curSide?'You':'Opp')+'</span>');
      return '<div class="tr-item" role="button" tabindex="0" data-san="'+escHtml(ch.san)+'">' +
        '<span class="tr-san">'+escHtml(fmtPly(ch.ply, ch.san))+'</span>' +
        who +
        '<div class="tr-bar"><div class="tr-fill '+fCls+'" style="width:'+pct+'%"></div></div>' +
        errHtml +
        '<span class="tr-meta">'+tot+' line'+(tot>1?'s':'')+' · '+pct+'%</span>' +
      '</div>';
    }).join('') + '</div>' : '<div style="color:var(--mute);font-size:12px;padding:6px 2px">End of branch — tap 📖 Learn below to review this line.</div>';
    const hubSide = (isMixed && S.treeSide !== 'all') ? S.treeSide : curSide;
    let hubPk = '', hubReplies = [];
    if(validPath.length > 0 && ((validPath.length % 2 === 0 ? 'w' : 'b') !== hubSide) && typeof ACTIVE_POS_INDEX !== 'undefined' && ACTIVE_POS_INDEX[hubSide]){
      let hPos = startPos(), okWalk = true;
      for(let i = 0; i < validPath.length; i++){
        const hm = parseSAN(hPos, validPath[i]);
        if(!hm){ okWalk = false; break; }
        hPos = makeMove(hPos, hm);
      }
      if(okWalk){
        hubPk = posKey(hPos);
        const entries = ACTIVE_POS_INDEX[hubSide].get(hubPk) || [];
        const seenMv = new Set();
        const wantGid = (!isMixed && t && t.gid) ? t.gid : '';
        entries.forEach(entry => {
          if(!entry || !entry.move || !Array.isArray(entry.lines)) return;
          const hasLine = entry.lines.some(item => item && item.l && isActiveLine(item.l) && tierOf(item.l) !== 'off' && item.nextPly >= 1 && item.nextPly < item.l.moves.length && (!wantGid || item.l.gid === wantGid));
          if(!hasLine) return;
          const mk = (typeof moveKeyOf === 'function') ? moveKeyOf(entry.move) : (entry.move.from + '-' + entry.move.to + (entry.move.promo || ''));
          if(!mk || seenMv.has(mk)) return;
          seenMv.add(mk);
          hubReplies.push(mk);
        });
      }
    }
    const openBtn = node.lines[0]
      ? '<div class="drow" style="margin-top:8px;flex-wrap:wrap">' +
          (validPath.length > 0 ? '<button class="tree-go pri" id="trDrillSubBtn" style="flex:1 1 130px;padding:6px">⚡ Drill Subtree ('+node.lines.length+')</button>' : '') +
          (hubReplies.length >= 2 ? '<button type="button" class="tree-go" id="trGauntletBtn" style="flex:1 1 110px;padding:6px">Gauntlet ('+Math.min(6, hubReplies.length)+')</button>' : '') +
          (hubReplies.length >= 2 ? '<button type="button" class="tree-go" id="trCompareBtn" style="flex:1 1 110px;padding:6px">Compare ('+Math.min(6, hubReplies.length)+')</button>' : '') +
          '<button class="tree-go" id="trOpenBtn" style="flex:1 1 130px;padding:6px">📖 '+(validPath.length > 0 ? 'Learn (' : 'Learn from here (')+escHtml(node.lines[0].n)+')</button>' +
        '</div>'
      : '';
    const filtNote = fellBackAll ? ' · filter empty, showing all' : '';
    const clrSubBtn = S.subtreeFilter ? '<button type="button" id="trClearSubBtn">✕ Subtree</button> ' : '';
    const canJumpHere = !!(S.line && S.ply > 0 && !sameUnansDrill && !S.sandbox && !S.workout && S.mode !== 'blitz' && (S.mode === 'learn' || S.done || S.graded) && lines.some(l => l.id === S.line.id));
    const hereBtn = canJumpHere ? '<button type="button" id="trHereBtn" title="Jump tree to current board position">📍 Here</button> ' : '';
    panel.innerHTML = '<div class="tree-hd"><span>🌳 Tree · '+escHtml(t?t.name:'')+' ('+lines.length+filtNote+')</span><div>'+hereBtn+clrSubBtn+'<button type="button" id="treeBackBtn"'+(validPath.length?'':' disabled')+'>◀ Up</button> <button type="button" id="treeCloseBtn" aria-label="Close">✕</button></div></div>' +
      sideBar + crumbs + plyNoteHtml + listHtml + openBtn;
    if(sharedPlyNote && $('trPlyNote')) $('trPlyNote').textContent = '💡 ' + sharedPlyNote;
    $('treeCloseBtn').onclick = closeTree;
    if($('trHereBtn')) $('trHereBtn').onclick = ()=>{
      if(!S.line || !(S.ply > 0)) return;
      S.treeView = 'tree';
      S.treeContrast = null;
      S.treePath = S.line.sans.slice(0, Math.min(S.ply, S.line.sans.length));
      renderTreePanel();
      syncTreeBoard(S.treePath);
    };
    if($('trClearSubBtn')) $('trClearSubBtn').onclick = ()=>{
      penalizeIfDirty(); clearSubtreeFilter(); S.sel='random'; S._learnPinnedSel=false;
      buildTabs(); buildStructSel(); buildSel();
      renderTreePanel();
      if(window.__syncFilterBtn) window.__syncFilterBtn();
      setMsg('Exited Subtree Drill.', ''); startLine(true);
    };
    if($('treeBackBtn')) $('treeBackBtn').onclick = ()=>{ if(S.treePath.length){ S.treePath.pop(); renderTreePanel(); syncTreeBoard(S.treePath); } };
    panel.querySelectorAll('[data-cp]').forEach(b=>{
      b.onclick = ()=>{ S.treePath = S.treePath.slice(0, +b.dataset.cp); renderTreePanel(); syncTreeBoard(S.treePath); };
    });
    panel.querySelectorAll('[data-ts]').forEach(b=>{
      b.onclick = ()=>{ S.treeSide = b.dataset.ts; S.treePath = []; renderTreePanel(); syncTreeBoard(S.treePath); };
    });
    panel.querySelectorAll('.tr-item').forEach(el=>{
      el.onclick = ()=>{ S.treePath.push(el.dataset.san); renderTreePanel(); syncTreeBoard(S.treePath); };
      el.onkeydown = e => { if(e.key === 'Enter'){ e.preventDefault(); el.click(); } else if(e.key === ' '){ e.preventDefault(); } };
      el.onkeyup = e => { if(e.key === ' '){ e.preventDefault(); el.click(); } };
    });
    if($('trDrillSubBtn')) $('trDrillSubBtn').onclick = ()=>{
      if(!validPath.length) return;
      penalizeIfDirty();
      if(typeof exitActiveSubRunner === 'function') exitActiveSubRunner(true);
      exitSpotDrill(); cancelBlitzRun(); exitSandbox(true); if(typeof exitWorkout==='function') exitWorkout(true);
      S.subtreeFilter = {
        path: validPath.slice(),
        label: fmtSubtreeLabel(validPath),
        side: (isMixed && S.treeSide !== 'all') ? S.treeSide : null
      };
      closeOverlayPanelsForPlay({ skipRender: true });
      if(typeof syncDrillPauseState==='function') syncDrillPauseState();
      S.mode='drill'; S.sel='random'; S._learnPinnedSel=false;
      document.querySelectorAll('#modeSeg button').forEach(x=>{
        x.classList.toggle('on', x.dataset.mode==='drill');
        x.classList.remove('blitz-on');
      });
      buildTabs(); buildStructSel(); buildSel();
      if(window.__syncFilterBtn) window.__syncFilterBtn();
      setMsg('', '');
      startLine(true);
    };
    if($('trOpenBtn')) $('trOpenBtn').onclick = ()=>{
      const l = node.lines[0]; if(!l) return;
      const ply = validPath.length;
      closeOverlayPanelsForPlay({ skipRender: true });
      if(typeof syncDrillPauseState==='function') syncDrillPauseState();
      openLineInLearn(l, ply);
    };
    if($('trGauntletBtn')) $('trGauntletBtn').onclick = ()=>{
      if(!hubPk || hubReplies.length < 2) return;
      if(typeof startWorkout==='function'){
        const ok = startWorkout('gauntlet', { hubPk, side: hubSide, prefixSans: validPath.slice(), gid: (!isMixed && t ? t.gid : '') });
        if(ok){
          closeOverlayPanelsForPlay({ skipRender: true });
          if(typeof syncDrillPauseState==='function') syncDrillPauseState();
        } else {
          closeOverlayPanelsForPlay({ skipRender: true });
          if(typeof syncDrillPauseState==='function') syncDrillPauseState();
          openWorkoutSheet('Need a branching hub with at least 2 opponent replies.');
        }
      }
    };
    if($('trCompareBtn')) $('trCompareBtn').onclick = ()=>{
      if(!hubPk || hubReplies.length < 2) return;
      S.treeView = 'contrast';
      S.treeContrast = {
        hubPk,
        side: hubSide,
        moveKeyA: '',
        moveKeyB: '',
        previewKey: 'hub',
        gid: (!isMixed && t && t.gid) ? t.gid : ''
      };
      renderTreePanel();
      syncTreeBoard(S.treePath);
    };
  };

  window.__closeTree = closeTree;
  window.__syncTreeBoard = () => syncTreeBoard(S.treePath);
  btn.onclick = () => {
    const open = panel.style.display === 'none';
    if(open){
      if(S) S.uiPauseOverride = false;
      S.treeView = 'tree'; S.treeContrast = null;
      panel.style.display = 'block'; btn.classList.add('on');
      if($('filterPanel')){ $('filterPanel').style.display='none'; if(window.__syncFilterBtn) window.__syncFilterBtn(); }
      if($('statsPanel')) $('statsPanel').style.display='none';
      if($('statsTogBtn')) $('statsTogBtn').classList.remove('on');
      if(typeof syncDrillPauseState==='function') syncDrillPauseState();
      S.treePath = []; renderTreePanel(); syncTreeBoard(S.treePath);
    } else {
      closeTree();
    }
  };
})();


(function initStudyTimer(){
  sessionDayKey = localDayKey();
  sessionLastActiveAt = Date.now();
  let lastTouch = Date.now(), unsavedTicks = 0;
  const touch = () => {
    const now = Date.now();
    maybeResetSession(now);
    lastTouch = now;
    sessionLastActiveAt = now;
  };
  ['pointerdown','touchstart','keydown','click','change'].forEach(ev=>{
    document.addEventListener(ev, touch, {passive:true});
  });
  const flush = () => {
    if(unsavedTicks > 0){
      // Prune days older than 30 days to keep localStorage compact
      const keys = Object.keys(STUDY_TIME.days || {}).sort();
      while(keys.length > 30){ delete STUDY_TIME.days[keys.shift()]; }
      saveStudyTime();
      unsavedTicks = 0;
    }
  };
  window.__flushStudyTime = flush;
  document.addEventListener('visibilitychange', ()=>{
    if(document.visibilityState==='hidden'){
      flush();
      if(typeof syncDrillPauseState==='function') syncDrillPauseState(true);
      else {
        if(S.moveT0 && !S.moveHiddenAt) S.moveHiddenAt = Date.now();
        if(S.lineT0 && !S.lineHiddenAt) S.lineHiddenAt = Date.now();
      }
    } else {
      touch();
      if(typeof syncDrillPauseState==='function') syncDrillPauseState();
      else {
        if(S.moveHiddenAt){ S.movePausedMs = (S.movePausedMs||0) + (Date.now() - S.moveHiddenAt); S.moveHiddenAt = 0; }
        if(S.lineHiddenAt){ S.linePausedMs = (S.linePausedMs||0) + (Date.now() - S.lineHiddenAt); S.lineHiddenAt = 0; }
      }
    }
  });
  window.addEventListener('pagehide', flush);
  window.addEventListener('beforeunload', flush);
  renderStudyTime();
  setInterval(()=>{
    if(document.visibilityState !== 'visible') return;
    if(Date.now() - lastTouch > 35000) return;
    const modalOpen = ['profileModal','repModal','workoutSheet','helpModal','promoModal','statsPanel','treePanel','filterPanel'].some(id=>{ const el=$(id); return el && el.style.display!=='none'; });
    const drawerOpen = !!(document.querySelector && document.querySelector('.drawer.open'));
    if(modalOpen || drawerOpen) return;
    const nowTick = Date.now();
    maybeResetSession(nowTick);
    sessionLastActiveAt = nowTick;
    const dk = localDayKey(new Date(nowTick));
    if(!STUDY_TIME.days || typeof STUDY_TIME.days !== 'object') STUDY_TIME.days = {};
    STUDY_TIME.days[dk] = (STUDY_TIME.days[dk] || 0) + 1;
    STUDY_TIME.totalSec = (STUDY_TIME.totalSec || 0) + 1;
    sessionSec += 1;
    unsavedTicks += 1;
    renderStudyTime();
    if(unsavedTicks >= 10) flush();
  }, 1000);
})();

// ======================= STATS & SETTINGS PANEL (v15) =======================
function buildStatsM2CardHtml(coreLines, now){
  const t = (typeof now === 'number' && Number.isFinite(now)) ? now : Date.now();
  const ladder = computeStabilityLadder(coreLines, t);
  const fc = computeDueForecast7d(coreLines, t);
  const rhythm = computeRhythm30d(t);

  const avgRTxt = ladder.avgR !== null ? (ladder.avgR + '%') : '--';
  const segSpecs = [
    ['new', 'New', ladder.buckets.new],
    ['learn', 'Learn/Rel', ladder.buckets.learn],
    ['young', 'Young <7d', ladder.buckets.young],
    ['firm', 'Firm 7-29d', ladder.buckets.firm],
    ['deep', 'Deep 30d+', ladder.buckets.deep]
  ];
  const barSegs = ladder.total > 0
    ? segSpecs.filter(s => s[2] > 0).map(s => {
        const pct = Math.round((s[2] / ladder.total) * 100);
        const ttl = s[1] + ': ' + s[2] + ' (' + pct + '%)';
        return '<div class="st-lad-seg seg-' + s[0] + '" data-bucket="' + s[0] + '" style="flex:' + s[2] + ' 0 0" title="' + escHtml(ttl) + '"></div>';
      }).join('')
    : '';
  const ladLeg = segSpecs.map(s =>
    '<span class="st-lad-it"><i class="st-lad-dot seg-' + s[0] + '"></i>' + escHtml(s[1]) + ' <b>' + s[2] + '</b></span>'
  ).join('');

  const plotH = 44;
  const lblBottomH = 18;
  const safeCeil = (Number.isFinite(+fc.ceiling) && +fc.ceiling > 0) ? Math.max(1, Math.round(+fc.ceiling)) : 1;
  const safeMax = (Number.isFinite(+fc.maxCount) && +fc.maxCount > 0) ? +fc.maxCount : 0;
  const scaleMax = Math.max(safeCeil, safeMax, 1);
  const ceilFrac = Math.min(1, Math.max(0, safeCeil / scaleMax));
  const ceilBottomPx = (lblBottomH + ceilFrac * plotH).toFixed(1);
  const ceilLbl = fc.ceilingMode === 'cap' ? ('cap ' + safeCeil) : ('~' + safeCeil + '/d');
  const ceilTitle = fc.ceilingMode === 'cap'
    ? ('Max Reviews / Day cap: ' + safeCeil)
    : ('Auto time-budget pace: ~' + safeCeil + ' lines/day');
  const fcCols = fc.days.map((d, i) => {
    const barH = d.count > 0 ? Math.max(2, Math.round((d.count / scaleMax) * plotH * 10) / 10) : 0;
    const cls = ['st-fc-col'];
    if(i === 0) cls.push('is-td');
    if(d.count > safeCeil) cls.push('is-over');
    if(i === fc.lightest.idx) cls.push('is-light');
    const colTtl = d.label + ': ' + d.count + ' due';
    return '<div class="' + cls.join(' ') + '" data-fc-day="' + i + '" title="' + escHtml(colTtl) + '">' +
      '<div class="st-fc-n">' + d.count + '</div>' +
      '<div class="st-fc-track"><div class="st-fc-bar" style="height:' + barH + 'px"></div></div>' +
      '<div class="st-fc-d">' + escHtml(d.label) + '</div>' +
    '</div>';
  }).join('');

  let activeDays = 0;
  const rhyCells = rhythm.map((c, idx) => {
    if(c.sec > 0) activeDays++;
    const durTxt = c.sec > 0 ? formatStudyDur(c.sec) : '0m';
    const cls = 'st-rhy-cell lv-' + c.level + (idx === rhythm.length - 1 ? ' today' : '');
    const ttl = c.dk + ': ' + durTxt;
    return '<div class="' + cls + '" data-dk="' + escHtml(c.dk) + '" data-lv="' + c.level + '" title="' + escHtml(ttl) + '"></div>';
  }).join('');

  return '<div class="st-m2-card" id="stM2Card">' +
    '<div class="st-m2-blk" id="stLadderSec">' +
      '<div class="st-m2-hd"><span class="st-m2-ttl">Stability Ladder</span><span class="st-m2-meta">Avg R <b>' + escHtml(avgRTxt) + '</b></span></div>' +
      '<div class="st-lad-bar" role="img" aria-label="Stability ladder">' + barSegs + '</div>' +
      '<div class="st-lad-leg">' + ladLeg + '</div>' +
    '</div>' +
    '<div class="st-m2-blk" id="stForecastSec">' +
      '<div class="st-m2-hd"><span class="st-m2-ttl">7-Day Forecast</span><span class="st-m2-meta">Lightest: <b>' + escHtml(fc.lightest.label + ' (' + fc.lightest.count + ')') + '</b></span></div>' +
      '<div class="st-fc-wrap">' +
        '<div class="st-fc-ceil' + (ceilFrac > 0.72 ? ' lbl-below' : '') + '" style="bottom:' + ceilBottomPx + 'px" title="' + escHtml(ceilTitle) + '"><span class="st-fc-ceil-lbl">' + escHtml(ceilLbl) + '</span></div>' +
        '<div class="st-fc-grid">' + fcCols + '</div>' +
      '</div>' +
    '</div>' +
    '<div class="st-m2-blk" id="stRhythmSec">' +
      '<div class="st-m2-hd"><span class="st-m2-ttl">30-Day Rhythm</span><span class="st-m2-meta"><b>' + activeDays + '</b>/30d active</span></div>' +
      '<div class="st-rhy-grid">' + rhyCells + '</div>' +
      '<div class="st-rhy-leg">' +
        '<span class="st-rhy-k"><i class="st-rhy-sw"></i>0</span>' +
        '<span class="st-rhy-k"><i class="st-rhy-sw lv-1"></i>&lt;10m</span>' +
        '<span class="st-rhy-k"><i class="st-rhy-sw lv-2"></i>10-25m</span>' +
        '<span class="st-rhy-k"><i class="st-rhy-sw lv-3"></i>25m+</span>' +
      '</div>' +
    '</div>' +
  '</div>';
}

function buildStatsM3CardsHtml(now){
  const t = (typeof now === 'number' && Number.isFinite(now)) ? now : Date.now();
  const c = computeConquestStats(t, { activeOnly: true });
  const r = computeReflexStats(t, { activeOnly: true });

  const fixedBadge = c.total > 0
    ? ('Fixed <b' + (c.fixed > 0 ? ' class="st-ok-num"' : '') + '>' + c.fixed + '/' + c.total + '</b>')
    : 'No weak spots';
  const otbTxt = c.otbTotal > 0 ? (c.otbProven + '/' + c.otbTotal) : '--';
  const kpis = [
    '<span class="st-conq-kpi" data-kpi="otb">OTB Proven <b>' + escHtml(otbTxt) + '</b></span>'
  ];
  if(c.medianFixDays !== null && Number.isFinite(c.medianFixDays)){
    kpis.push('<span class="st-conq-kpi" data-kpi="median">Median fix <b>' + escHtml(c.medianFixDays.toFixed(1) + 'd') + '</b></span>');
  }
  if(c.depthDelta && Number.isFinite(c.depthDelta.delta)){
    const dSign = c.depthDelta.delta > 0 ? '+' : '';
    const dCls = c.depthDelta.delta > 0 ? ' is-pos' : (c.depthDelta.delta < 0 ? ' is-neg' : '');
    const dTitle = 'Older half: ' + c.depthDelta.olderAvg.toFixed(1) + 'm -> Newer half: ' + c.depthDelta.newerAvg.toFixed(1) + 'm (' + c.depthDelta.sampleCnt + ' games)';
    kpis.push('<span class="st-conq-kpi' + dCls + '" data-kpi="depth" title="' + escHtml(dTitle) + '">OTB Depth <b>' + escHtml(dSign + c.depthDelta.delta.toFixed(1) + 'm') + '</b></span>');
  }

  const maxZone = Math.max(1, c.zones.trunk, c.zones.branch, c.zones.mid, c.zones.tail);
  const zoneSpecs = [
    ['trunk', 'Trunk', c.zones.trunk],
    ['branch', 'Branch', c.zones.branch],
    ['mid', 'Mid', c.zones.mid],
    ['tail', 'Tail', c.zones.tail]
  ];
  const zoneBarsHtml = zoneSpecs.map(z => {
    const pct = z[2] > 0 ? Math.max(4, Math.round((z[2] / maxZone) * 100)) : 0;
    return '<div class="st-z-row" data-zone="' + z[0] + '">' +
      '<span class="st-z-lbl">' + escHtml(z[1]) + '</span>' +
      '<div class="st-z-trk"><div class="st-z-fill z-' + z[0] + '" style="width:' + pct + '%"></div></div>' +
      '<span class="st-z-cnt">' + z[2] + '</span>' +
    '</div>';
  }).join('');

  const conqHtml = '<div class="st-m3-card" id="stConqCard">' +
    '<div class="st-m2-hd"><span class="st-m2-ttl">Weak-Spot Conquest</span><span class="st-m2-meta">' + fixedBadge + '</span></div>' +
    '<div class="st-conq-kpis">' + kpis.join('') + '</div>' +
    '<div class="st-conq-pipe" aria-label="Weak-spot pipeline">' +
      '<span class="st-pipe-pill p-fresh" data-pipe="fresh">Fresh <b>' + c.fresh + '</b></span>' +
      '<span class="st-pipe-arr" aria-hidden="true">→</span>' +
      '<span class="st-pipe-pill p-cool" data-pipe="cooling">Cooling <b>' + c.cooling + '</b></span>' +
      '<span class="st-pipe-arr" aria-hidden="true">→</span>' +
      '<span class="st-pipe-pill p-fix" data-pipe="fixed">Fixed <b>' + c.fixed + '</b></span>' +
    '</div>' +
    '<div class="st-conq-zones">' +
      '<div class="st-conq-zhd"><span>30d Error Zones</span><span class="st-blank-b" data-blanked="' + c.blankedCnt + '">Blanked (gf&gt;=2): <b>' + c.blankedCnt + '</b></span></div>' +
      zoneBarsHtml +
    '</div>' +
  '</div>';

  // Reflex Speed SVG Sparkline (viewBox 0 0 300 58)
  let deltaHtml = '<span class="st-rfx-delta">--</span>';
  if(r.points.length >= 2 && r.delta !== null && Number.isFinite(r.delta) && Number.isFinite(r.firstMed) && Number.isFinite(r.lastMed)){
    const sgn = r.delta > 0 ? '+' : '';
    const dCls = r.delta < 0 ? ' is-fast' : (r.delta > 0 ? ' is-slow' : '');
    const txt = r.firstMed.toFixed(1) + 's → ' + r.lastMed.toFixed(1) + 's (' + sgn + r.delta.toFixed(1) + 's)';
    deltaHtml = '<span class="st-rfx-delta' + dCls + '">' + escHtml(txt) + '</span>';
  } else if(r.points.length === 1 && r.lastMed !== null && Number.isFinite(r.lastMed)){
    deltaHtml = '<span class="st-rfx-delta">' + escHtml(r.lastMed.toFixed(1) + 's') + '</span>';
  }

  let maxMed = 0;
  for(let i = 0; i < r.points.length; i++){
    const mVal = r.points[i] && r.points[i].med;
    if(typeof mVal === 'number' && Number.isFinite(mVal) && mVal > maxMed) maxMed = mVal;
  }
  const yMax = Math.max(16, maxMed >= 1e15 ? maxMed : Math.ceil(maxMed + 1));
  const yTop = 6, yBot = 52;
  const xLeft = 6, xRight = 272;
  const yOf = sec => {
    const val = (typeof sec === 'number' && Number.isFinite(sec)) ? sec : 0;
    const clamped = Math.max(0, Math.min(yMax, val));
    const rawY = yBot - (clamped / yMax) * (yBot - yTop);
    return Math.round(Math.max(4, Math.min(54, rawY)) * 10) / 10;
  };
  const y10 = yOf(10);
  const y13 = yOf(13);
  const y13Lbl = Math.round(Math.min(46.5, Math.max(8, y13 - 1)) * 10) / 10;
  const y10Lbl = Math.round(Math.min(55, Math.max(y13Lbl + 8.5, y10 + 3)) * 10) / 10;

  let plotEl = '';
  if(r.points.length >= 2){
    const n = r.points.length;
    const coords = r.points.map((pt, i) => {
      const x = Math.round((xLeft + (i / (n - 1)) * (xRight - xLeft)) * 10) / 10;
      const y = yOf(pt.med);
      return [x, y];
    });
    const ptsAttr = coords.map(pt => pt[0] + ',' + pt[1]).join(' ');
    const lastPt = coords[coords.length - 1];
    const lineCls = (r.delta !== null && r.delta < 0) ? ' is-fast' : '';
    plotEl = '<polyline class="st-rfx-line' + lineCls + '" fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" points="' + ptsAttr + '" />' +
      '<circle class="st-rfx-dot' + lineCls + '" cx="' + lastPt[0] + '" cy="' + lastPt[1] + '" r="2.8" />';
  } else if(r.points.length === 1){
    const cy = yOf(r.points[0].med);
    plotEl = '<circle class="st-rfx-dot" cx="139" cy="' + cy + '" r="3" />';
  } else {
    plotEl = '<text class="st-rfx-empty" x="139" y="34" text-anchor="middle">Complete clean reviews to plot speed</text>';
  }

  const instTxt = r.instPct !== null ? (r.instPct + '%') : '--';
  const pauseTxt = r.pausesTotal > 0 ? (r.pausesFixed + '/' + r.pausesTotal) : String(r.pausesFixed);

  const reflexHtml = '<div class="st-m3-card" id="stReflexCard">' +
    '<div class="st-m2-hd"><span class="st-m2-ttl">Reflex Speed</span><span class="st-m2-meta">' + deltaHtml + '</span></div>' +
    '<div class="st-rfx-wrap">' +
      '<svg class="st-rfx-svg" viewBox="0 0 300 58" role="img" aria-label="Reflex speed sparkline" style="width:100%;height:auto;display:block">' +
        '<line class="st-rfx-guide g-13" data-guide="13s" x1="4" y1="' + y13 + '" x2="274" y2="' + y13 + '" stroke-dasharray="3 3" />' +
        '<text class="st-rfx-glbl" x="298" y="' + y13Lbl + '" text-anchor="end">13s</text>' +
        '<line class="st-rfx-guide g-10" data-guide="10s" x1="4" y1="' + y10 + '" x2="274" y2="' + y10 + '" stroke-dasharray="3 3" />' +
        '<text class="st-rfx-glbl" x="298" y="' + y10Lbl + '" text-anchor="end">10s</text>' +
        plotEl +
      '</svg>' +
    '</div>' +
    '<div class="st-rfx-foot">' +
      '<span>Instinctive (&lt;5s): <b>' + escHtml(instTxt) + '</b></span>' +
      '<span>OTB pauses fixed: <b>' + escHtml(pauseTxt) + '</b></span>' +
    '</div>' +
  '</div>';

  return conqHtml + reflexHtml;
}

function buildOpeningHorizonHtml(g, now){
  const t = (typeof now === 'number' && Number.isFinite(now)) ? now : Date.now();
  const hz = computeOpeningHorizon(g, t);
  const segsHtml = hz.segments.map(seg => {
    const ttl = 'm' + seg.m + ': ' + (seg.total > 0 ? (seg.autoCnt + '/' + seg.total + ' auto (' + seg.pct + '%)') : 'no Core move') + (seg.hasErr ? ' · weak spot' : '');
    return '<div class="st-hz-seg hz-' + seg.cls + (seg.hasErr ? ' has-err' : '') + '" data-hz-m="' + seg.m + '" title="' + escHtml(ttl) + '">' +
      (seg.hasErr ? '<i class="st-hz-dot" aria-hidden="true"></i>' : '') +
    '</div>';
  }).join('');

  let tickHtml = '';
  let otbTxt = '';
  if(hz.avgExitMove !== null && typeof hz.avgExitMove === 'number' && Number.isFinite(hz.avgExitMove)){
    const exitLbl = Math.abs(hz.avgExitMove) >= 1e6 ? String(hz.avgExitMove) : hz.avgExitMove.toFixed(1);
    otbTxt = 'OTB m' + exitLbl;
    if(hz.avgExitMove > 0){
      const tickPct = Math.round(Math.max(0, Math.min(100, (hz.avgExitMove / 12) * 100)) * 10) / 10;
      tickHtml = '<span class="st-hz-tick" data-hz-exit="' + escHtml(exitLbl) + '" style="left:' + tickPct + '%" title="' + escHtml('Avg OTB exit: m' + exitLbl) + '"></span>';
    }
  }
  const safeTxt = hz.safeTo > 0 ? ('Safe m1-m' + hz.safeTo) : 'Building m1';
  return '<div class="st-hz-wrap" data-hz-safe="' + hz.safeTo + '">' +
    '<div class="st-hz-bar" role="img" aria-label="' + escHtml('Ply automaticity horizon m1 to m12, ' + safeTxt) + '">' +
      segsHtml + tickHtml +
    '</div>' +
    '<div class="st-hz-cap">' +
      '<span class="st-hz-safe' + (hz.safeTo > 0 ? ' is-safe' : '') + '">' + escHtml(safeTxt) + '</span>' +
      (otbTxt ? '<span class="st-hz-otb">' + escHtml(otbTxt) + '</span>' : '') +
      '<button type="button" class="st-hz-cram" data-hz-cram="' + escHtml(g.id) + '" title="Cram horizon edge for ' + escHtml(g.name || g.id) + '">Cram</button>' +
    '</div>' +
  '</div>';
}

function buildStructureRowsHtml(coreLines, now){
  const t = (typeof now === 'number' && Number.isFinite(now)) ? now : Date.now();
  const rows = computeStructureStats(coreLines, t);
  if(!rows.length){
    return '<div style="color:var(--mute);padding:6px 0">No active Core structures to show.</div>';
  }
  return rows.map(row => {
    const pct = Math.max(0, Math.min(100, Number.isFinite(row.pct) ? row.pct : 0));
    const hasOtb = row.scoreN >= 2 && row.otbPct !== null && Number.isFinite(row.otbPct);
    const otbCls = hasOtb ? (row.otbPct <= 40 ? ' is-low' : (row.otbPct >= 60 ? ' is-hi' : '')) : '';
    const otbChip = hasOtb
      ? '<span class="st-otb-chip' + otbCls + '" data-st-otb="1">OTB ' + escHtml(row.otbPct + '% (' + row.scoreN + ')') + '</span>'
      : '';
    const rowAttr = row.isOther
      ? 'class="st-row st-struct-row is-other" data-st-other="1"'
      : 'class="st-row st-struct-row" role="button" tabindex="0" data-st-struct="' + escHtml(row.tag) + '" style="cursor:pointer"';
    const goCue = row.isOther ? '' : '<span class="st-go-lbl">Filter ▶</span>';
    return '<div ' + rowAttr + '>' +
      '<div class="st-info">' +
        '<div class="st-struct-top">' +
          '<span class="st-struct-name">' + escHtml(row.tag) + ' <span class="st-struct-cnt">(' + row.total + ')</span></span>' +
          otbChip +
        '</div>' +
        '<div class="st-sub">' + row.mastered + ' / ' + row.total + ' mastered · ' + pct + '%</div>' +
        '<div class="st-prog"><div class="st-prog-fill ' + (pct >= 70 ? '' : 'mid') + '" style="width:' + pct + '%"></div></div>' +
      '</div>' +
      goCue +
    '</div>';
  }).join('');
}

function buildStatsWorkoutPbHtml(){
  const rec = (typeof WORKOUT_REC !== 'undefined' && WORKOUT_REC) ? WORKOUT_REC : {};
  const n = v => (typeof v === 'number' && Number.isFinite(v)) ? v : 0;
  const fmtFast = ms => { const v = n(ms); return v > 0 ? ((v / 1000).toFixed(2) + 's fast') : 'no clock PB'; };
  const cbRuns = n(rec.cbRuns);
  const cbPendingFirst = !!(S && S.workout && S.workout.kind === 'curveball' && S.workout.cb && S.workout.cb.waitingEval && cbRuns === 0);
  const hasCp = (typeof hasCurveballCpPb === 'function')
    ? hasCurveballCpPb(rec)
    : (cbRuns > 0 && Number.isFinite(rec.cbBestCp) && rec.cbBestCp > -9999 && !((rec.cbHeldBest || 0) === 0 && rec.cbBestCp === 0));
  const cbVal = (cbRuns > 0 && !cbPendingFirst) ? (n(rec.cbHeldBest) + ' held') : '--';
  const cbSub = (cbRuns > 0 && !cbPendingFirst) ? ('best ' + (hasCp ? fmtPawns(rec.cbBestCp) : '--') + ' · ' + cbRuns + 'r') : ('-- · ' + cbRuns + 'r');
  const tiles = [
    ['Pressure', 'B:' + n(rec.prBulletBest) + ' Z:' + n(rec.prBlitzBest) + ' R:' + n(rec.prRapidBest), 'strk ' + n(rec.prStreakBest) + ' · ' + fmtFast(rec.prFastMs)],
    ['Cram', String(n(rec.crClearedBest)), n(rec.crCleanPctBest) + '% clean · ' + n(rec.crRuns) + 'r'],
    ['Gauntlet', String(n(rec.gaCleanBest)), n(rec.gaHubsCleared) + ' hubs · ' + n(rec.gaRuns) + 'r'],
    ['Transpose', n(rec.trStreakBest) + ' strk', 'cold ' + n(rec.trColdBest) + ' · ' + n(rec.trRuns) + 'r'],
    ['Plan Tap', n(rec.pqPctBest) + '%', 'strk ' + n(rec.pqStreakBest) + ' · ' + n(rec.pqRuns) + 'r'],
    ['Shadow', '2p:' + n(rec.sh2Best) + ' 4p:' + n(rec.sh4Best), 'blind ' + n(rec.shBlindBest) + ' · ' + n(rec.shRuns) + 'r'],
    ['Curveball', cbVal, cbSub],
    ['Warmup', n(rec.wuBestSec) > 0 ? (n(rec.wuBestSec) + 's') : '--', 'strk ' + n(rec.wuStreak) + 'd · ' + n(rec.wuRuns) + 'r']
  ];
  const totRuns = n(rec.totalRuns);
  const metaParts = [totRuns + ' run' + (totRuns === 1 ? '' : 's'), n(rec.totalCleared) + ' cleared'];
  if(n(rec.wuStreak) > 0) metaParts.push('WU ' + n(rec.wuStreak) + 'd');
  return '<div class="st-m2-card" id="stWorkoutPbCard">' +
    '<div class="st-m2-hd"><span class="st-m2-ttl">Training Studio PBs</span><span class="st-m2-meta">' + escHtml(metaParts.join(' · ')) + '</span></div>' +
    '<div class="st-wo-grid">' +
      tiles.map(t => '<div class="st-wo-tile"><div class="st-wo-k">' + escHtml(t[0]) + '</div><div class="st-wo-v">' + escHtml(t[1]) + '</div><div class="st-wo-s">' + escHtml(t[2]) + '</div></div>').join('') +
    '</div>' +
  '</div>';
}

function buildStatsColorReadinessHtml(now){
  if(typeof computeColorReadiness !== 'function') return '';
  const rd = computeColorReadiness(now);
  if(!rd || (!rd.w && !rd.b)) return '';
  const validTiers = { ready: 'Ready', rusty: 'Rusty', leaking: 'Leaking', unstarted: 'Unstarted' };
  const recSide = (rd.recommendedSide === 'w' || rd.recommendedSide === 'b') ? rd.recommendedSide : '';
  const renderCol = side => {
    const s = rd[side];
    if(!s) return '';
    const isRec = recSide === side;
    const score = (typeof s.score === 'number' && Number.isFinite(s.score)) ? Math.round(s.score) : 0;
    const tierKey = Object.prototype.hasOwnProperty.call(validTiers, s.tier) ? s.tier : 'unstarted';
    const tierLbl = validTiers[tierKey];
    const autoPct = (s.practicedPks > 0) ? Math.round((s.autoPks / s.practicedPks) * 100) + '% auto' : '0 auto';
    const mParts = [autoPct];
    if(s.relearnCnt > 0) mParts.push(s.relearnCnt + ' rel');
    if(s.minSafeTo > 0) mParts.push('safe m' + s.minSafeTo);
    const otb = (s.unresBounties || 0) + (s.unresLapses || 0);
    if(otb > 0) mParts.push(otb + ' OTB');
    if(!s.seen) mParts.push((s.totalCore || 0) + ' core');
    const lbl = side === 'b' ? '♟ Black' : '♙ White';
    const btnLbl = side === 'b' ? 'Prep Black 90s' : 'Prep White 90s';
    return '<div class="st-cr-col' + (isRec ? ' is-rec' : '') + '">' +
      '<div class="st-cr-hd"><span class="st-cr-side">' + lbl + '</span><span class="st-cr-score">' + score + '/100</span><span class="st-cr-tier ' + tierKey + '">' + tierLbl + '</span></div>' +
      '<div class="st-cr-meta">' + escHtml(mParts.join(' · ')) + '</div>' +
      (s.topLeak ? '<div class="st-cr-leak">' + escHtml(s.topLeak) + '</div>' : '') +
      '<button type="button" class="st-prep-btn' + (isRec ? ' is-rec' : '') + '" data-st-prep="' + side + '">' + btnLbl + '</button>' +
    '</div>';
  };
  const metaTxt = recSide ? ('Focus: ' + (recSide === 'b' ? 'Black' : 'White')) : 'Match readiness';
  return '<div class="st-m2-card" id="stColorReadinessCard">' +
    '<div class="st-m2-hd"><span class="st-m2-ttl">Match Readiness by Color</span><span class="st-m2-meta">' + escHtml(metaTxt) + '</span></div>' +
    '<div class="st-cr-grid">' + renderCol('w') + renderCol('b') + '</div>' +
  '</div>';
}

(function initStatsPanel(){
  const btn = $('statsTogBtn'), panel = $('statsPanel');
  if(!btn || !panel) return;
  let subTab = 'progress', scope = 'tab', showFixed = false, showAllGrp = false, grpView = 'opening';

  function collectMistakes(lines){
    const now = Date.now(), seen = new Map();
    lines.forEach(l=>{
      if(!l.keys) return;
      const wt = (l.side==='w') ? 0 : 1;
      for(let k=wt; k<l.sans.length; k+=2){
        const pk = l.keys[k], pe = pk && POS_ERR[pk];
        if(!pe || !pe.moves) continue;
        const st = posErrStatus(pe, now);
        if(!st || (!showFixed && st.tier==='fixed')) continue;
        const mEntries = Object.entries(pe.moves).filter(([,v])=>v && typeof v==='object').sort((a,b)=>(b[1].cnt||0)-(a[1].cnt||0));
        if(!mEntries.length) continue;
        const [badSan, info] = mEntries[0];
        const totalCnt = mEntries.reduce((s,[,v])=>s+(v.cnt||0), 0);
        const mapK = pk + '|' + l.sans[k];
        if(!seen.has(mapK)) seen.set(mapK, { l, ply:k, expected:l.sans[k], badSan, topCnt:info.cnt||0, totalCnt, st, pe });
      }
    });
    return [...seen.values()].sort((a,b)=> (b.st.weight - a.st.weight) || (b.totalCnt - a.totalCnt));
  }

  function renderStatsPanel(){
    const tb = TABS[S.tab];
    const activeLines = ALL.filter(l=>isActiveLine(l) && tierOf(l)!=='off');
    const coreLines = activeLines.filter(l=>tierOf(l)==='core');
    const scopeLines = (scope==='all' || !tb || tb.isDueTab || S.tab===TABS.length-1) ? activeLines : tb.lines;
    const now = Date.now();
    const dueRevOnly = coreLines.filter(l=>!isNew(l) && !isLearning(recOf(l)) && isDue(l,now)).length;
    const relearnCnt = coreLines.filter(l=>!isNew(l) && recOf(l).state==='relearning').length;
    const learnCnt = coreLines.filter(l=>!isNew(l) && isNewLearning(recOf(l))).length;
    const locked = activeLines.filter(l=>!isLearning(recOf(l)) && (recOf(l).ivl||0)>=1).length;
    const mast = activeLines.filter(isMastered).length;
    const dp = dailyProgress();
    const cap = getDailyNewCap(), effCap = effectiveNewCap(), newUsed = getNewToday();
    const dueTot = queueDueReviews(now).length;
    const throttleWhy = (learnCnt >= 6 && dueTot <= 30)
      ? (learnCnt + ' learning')
      : ((learnCnt >= 6 && dueTot > 30) ? (dueTot + ' due, ' + learnCnt + ' learning') : (dueTot + ' due'));
    const throttleNote = effCap < cap ? (effCap===0 ? (' (paused: '+throttleWhy+')') : (' (throttled: '+throttleWhy+')')) : '';
    const activeUserMoves = new Map();
    activeLines.forEach(l=>{
      if(!l || !Array.isArray(l.keys) || !Array.isArray(l.moves)) return;
      const want = l.side === 'w' ? 0 : 1;
      for(let ply = want; ply < l.moves.length; ply += 2){
        const pk = l.keys[ply], mv = l.moves[ply];
        if(!pk || !mv) continue;
        const mk = moveKeyOf(mv);
        if(!mk) continue;
        let mMap = activeUserMoves.get(pk);
        if(!mMap){ mMap = new Map(); activeUserMoves.set(pk, mMap); }
        if(!mMap.has(mk)) mMap.set(mk, mv);
      }
    });
    let autoCnt = 0;
    activeUserMoves.forEach((mMap, pk)=>{
      for(const mv of mMap.values()){
        if(isAutoPos(pk, now, mv)){ autoCnt++; break; }
      }
    });
    const rl30 = (REVLOG||[]).filter(e=>e && e.ts >= now - 30*DAY && !e.flag && !e.ovr && !e.abandoned && e.st==='review');
    const retTxt = rl30.length >= 10 ? (' · 30d Clean: ' + Math.round(100 * rl30.filter(e=>e.q==='good'||e.q==='easy').length / rl30.length) + '%') : '';
    const mistakes = collectMistakes(scopeLines);

    const header = '<div class="tree-hd"><span>'+escHtml(currentProfile().icon+' '+currentProfile().name)+' · Stats &amp; Settings</span><button id="stCloseBtn" type="button" aria-label="Close">✕</button></div>' +
      '<div class="st-tabs">' +
        '<button class="st-tab '+(subTab==='progress'?'on':'')+'" data-stab="progress">📊 Progress</button>' +
        '<button class="st-tab '+(subTab==='settings'?'on':'')+'" data-stab="settings">⚙️ Settings</button>' +
      '</div>';

    if(subTab === 'settings'){
      panel.innerHTML = header +
        '<div class="set-row"><div><div class="set-lbl">Drill Start Mode</div><div class="set-sub">Smart skips mastered moves &amp; retries near slips</div></div>' +
          '<select id="setStart"><option value="smart" '+(S.startMode==='smart'?'selected':'')+'>Smart</option><option value="full" '+(S.startMode==='full'?'selected':'')+'>Full (move 1)</option><option value="branch" '+(S.startMode==='branch'?'selected':'')+'>Branch point</option></select></div>' +
        '<div class="set-row"><div><div class="set-lbl">New Lines / Day (max)</div><div class="set-sub">Used today: '+newUsed+' / '+effCap+(getTodayNewBonus()?' (+'+getTodayNewBonus()+' bonus)':'')+throttleNote+'</div></div>' +
          '<select id="stNewCap">'+[3,5,8,10,15].map(v=>'<option value="'+v+'" '+(cap===v?'selected':'')+'>'+v+'/d</option>').join('')+'</select></div>' +
        '<div class="set-row"><div><div class="set-lbl">Daily Time Budget</div><div class="set-sub">Today: '+Math.floor(todaySec()/60)+' / '+S.budgetMin+' min</div></div>' +
          '<select id="stBudget">'+[15,20,25,30,45,60].map(v=>'<option value="'+v+'" '+(S.budgetMin===v?'selected':'')+'>'+v+' min</option>').join('')+'</select></div>' +
        '<div class="set-row"><div><div class="set-lbl">Max Reviews / Day</div><div class="set-sub">Hard ceiling on daily reviews (Auto uses time budget)</div></div>' +
          '<select id="stMaxRev">'+[[0,'Auto'],[15,'15/d'],[20,'20/d'],[25,'25/d'],[35,'35/d'],[50,'50/d']].map(([v,lbl])=>'<option value="'+v+'" '+(S.maxRevDay===v?'selected':'')+'>'+lbl+'</option>').join('')+'</select></div>' +
        '<div class="set-row"><div><div class="set-lbl">Spar Difficulty (Stockfish)</div><div class="set-sub">Sandbox analysis always stays full strength</div></div>' +
          '<select id="setSpar">'+Object.entries(SPAR_LEVELS).map(([k,v])=>'<option value="'+escHtml(k)+'" '+(S.sparDiff===k?'selected':'')+'>'+escHtml(v.label)+'</option>').join('')+'</select></div>' +
        '<div class="set-row"><div><div class="set-lbl">Hide Line Name in Drill</div><div class="set-sub">Avoids spoiling the tactic before you play</div></div>' +
          '<button id="setHide" type="button" aria-pressed="'+(S.hideName?'true':'false')+'">'+((S.hideName)?'ON':'OFF')+'</button></div>' +
        '<div class="set-row"><div><div class="set-lbl">Auto-Next on Clean Lines</div><div class="set-sub">Advances automatically after known clean lines</div></div>' +
          '<button id="setAutoNext" type="button" aria-pressed="'+(S.autoNext?'true':'false')+'">'+((S.autoNext)?'ON':'OFF')+'</button></div>' +
        '<div class="set-row"><div><div class="set-lbl">Show Plan Card After Line</div><div class="set-sub">Always visible vs one tap to expand</div></div>' +
          '<button id="stPlans" type="button" aria-pressed="'+(S.showPlans?'true':'false')+'">'+(S.showPlans?'Shown':'Collapsed')+'</button></div>' +
        '<div class="set-row"><div><div class="set-lbl">Target Retention (FSRS)</div><div class="set-sub">Controls spacing between reviews (90% balanced)</div></div>' +
          '<select id="setFsrsRet">'+[[0.85,'85% · Light'],[0.90,'90% · Balanced'],[0.93,'93% · Sharp']].map(([v,lbl])=>'<option value="'+v+'" '+(Math.abs(ankiCfg().fsrsRet-v)<0.01?'selected':'')+'>'+lbl+'</option>').join('')+'</select></div>' +
        '<div class="set-row"><div><div class="set-lbl">Lock-In Step</div><div class="set-sub">Short-term lock-in check (full pass from move 1)</div></div>' +
          '<select id="setAnkiSteps">'+[['10','10m'],['15','15m'],['1,10','1m, 10m']].map(([v,lbl])=>'<option value="'+v+'" '+((ankiCfg().learnSteps.join(',')===v)?'selected':'')+'>'+lbl+'</option>').join('')+'</select></div>' +
        '<div class="set-row"><div><div class="set-lbl">Hesitation Nudge (≥12s)</div><div class="set-sub">Coaching note after a long freeze (no S/D penalty; blocks Auto-Easy)</div></div>' +
          '<button id="setHesNudge" type="button" aria-pressed="'+(ankiCfg().hesitationNudge?'true':'false')+'">'+(ankiCfg().hesitationNudge?'ON':'Display Only')+'</button></div>' +
        '<div class="set-row"><div><div class="set-lbl">Load-balance review dates</div><div class="set-sub">Spread due dates across quieter nearby days</div></div>' +
          '<button id="setLoadBalance" type="button" aria-pressed="'+(ankiCfg().loadBalance?'true':'false')+'">'+(ankiCfg().loadBalance?'ON':'OFF')+'</button></div>' +
        '<div class="set-row"><div><div class="set-lbl">Haptics (vibration)</div><div class="set-sub">Subtle tap feedback independent of sound mute</div></div>' +
          '<button id="setHaptics" type="button" aria-pressed="'+(S.haptics!==false?'true':'false')+'">'+(S.haptics!==false?'ON':'OFF')+'</button></div>' +
        '<div class="set-row"><div><div class="set-lbl">Core &amp; Sidelines</div><div class="set-sub">Pick openings &amp; individual lines for '+escHtml(currentProfile().name)+'</div></div>' +
          '<button id="setCustomizeBtn">✏️ Customize</button></div>' +
        '<div class="set-row"><div><div class="set-lbl">Advanced Tools</div><div class="set-sub">Show or hide PGN Study</div></div>' +
          '<button id="setAdvTools" type="button" aria-pressed="'+(S.advTools?'true':'false')+'">'+(S.advTools?'ON':'OFF')+'</button></div>';
      const refocusSettings = id => {
        const stTop = panel.scrollTop || 0;
        renderStatsPanel();
        panel.scrollTop = stTop;
        const el = $(id);
        if(el && typeof el.focus === 'function') el.focus();
      };
      $('stCloseBtn').onclick = ()=>{ panel.style.display='none'; btn.classList.remove('on'); if(typeof syncDrillPauseState==='function') syncDrillPauseState(); };
      panel.querySelectorAll('[data-stab]').forEach(b=>b.onclick=()=>{ subTab=b.dataset.stab; renderStatsPanel(); });
      $('setStart').onchange = e=>{ S.startMode=e.target.value; savePrefs(); refocusSettings('setStart'); render(); };
      $('stNewCap').onchange = e=>{ setDailyNewCap(+e.target.value); refreshDailySnap(); buildTabs(); refocusSettings('stNewCap'); };
      $('stBudget').onchange = e=>{ S.budgetMin=+e.target.value; savePrefs(); refreshDailySnap(); buildTabs(); refocusSettings('stBudget'); render(); };
      $('stMaxRev').onchange = e=>{ S.maxRevDay=+e.target.value; savePrefs(); refreshDailySnap(); buildTabs(); refocusSettings('stMaxRev'); render(); };
      $('setSpar').onchange = e=>{ S.sparDiff=e.target.value; savePrefs(); SF_FEN=''; refocusSettings('setSpar'); render(); };
      $('setHide').onclick = ()=>{ S.hideName=!S.hideName; savePrefs(); refocusSettings('setHide'); render(); };
      $('setAutoNext').onclick = ()=>{ S.autoNext=!S.autoNext; savePrefs(); refocusSettings('setAutoNext'); render(); };
      $('stPlans').onclick = ()=>{ S.showPlans=!S.showPlans; savePrefs(); refocusSettings('stPlans'); render(); };
      $('setFsrsRet').onchange = e=>{ if(!S.anki || typeof S.anki!=='object') S.anki={}; S.anki.fsrsRet=+e.target.value; savePrefs(); refocusSettings('setFsrsRet'); render(); };
      $('setAnkiSteps').onchange = e=>{ if(!S.anki || typeof S.anki!=='object') S.anki={}; const arr=e.target.value.split(',').map(Number).filter(n=>n>0); S.anki.learnSteps=arr; S.anki.relearnSteps=[arr[arr.length-1]]; savePrefs(); refocusSettings('setAnkiSteps'); };
      $('setHesNudge').onclick = ()=>{ if(!S.anki || typeof S.anki!=='object') S.anki={}; S.anki.hesitationNudge=!ankiCfg().hesitationNudge; savePrefs(); refocusSettings('setHesNudge'); };
      $('setLoadBalance').onclick = ()=>{ if(!S.anki || typeof S.anki!=='object') S.anki={}; S.anki.loadBalance=!ankiCfg().loadBalance; savePrefs(); refocusSettings('setLoadBalance'); };
      $('setHaptics').onclick = ()=>{ S.haptics=(S.haptics===false); savePrefs(); refocusSettings('setHaptics'); };
      $('setCustomizeBtn').onclick = ()=>{ if(S) S.uiPauseOverride = false; panel.style.display='none'; btn.classList.remove('on'); openRepCustomizer(false); if($('repModal') && typeof openDialogFocus==='function') openDialogFocus($('repModal')); if(typeof syncDrillPauseState==='function') syncDrillPauseState(); };
      $('setAdvTools').onclick = ()=>{ S.advTools=!S.advTools; savePrefs(); applyAdvToolsUI(); refocusSettings('setAdvTools'); };
      return;
    }

    const tierBadge = st => {
      if(st.tier==='fixed') return '<span class="pe-b fixed">✓ Fixed</span>';
      if(st.tier==='fresh') return '<span class="pe-b fresh">'+fmtRelDate(st.latest)+'</span>';
      if(st.tier==='cooling') return '<span class="pe-b cooling">'+fmtRelDate(st.latest)+'</span>';
      return '<span class="pe-b old">'+escHtml(st.label)+'</span>';
    };
    const mHtml = mistakes.length ? mistakes.slice(0, 25).map((m, idx)=>{
      const mn = Math.floor(m.ply/2)+1;
      const mvLbl = (m.ply%2===0)?(mn+'.'+m.expected):(mn+'...'+m.expected);
      return '<div class="st-row"><div class="st-info">' +
        '<div class="st-mv">'+escHtml(m.l.group)+' · <b>'+escHtml(mvLbl)+'</b> → <span style="color:var(--bad)">'+escHtml(m.badSan)+'</span> ('+m.topCnt+'×) '+tierBadge(m.st)+'</div>' +
        '<div class="st-sub">'+escHtml(m.l.n)+'</div></div>' +
        '<div class="st-btns"><button type="button" data-st-learn="'+idx+'" aria-label="Learn line" title="Learn">📖</button><button type="button" data-st-drill="'+idx+'" aria-label="Spot drill move" title="Spot drill">⚡</button></div></div>';
    }).join('') : '<div style="color:var(--mute);padding:6px 0">No '+(showFixed?'':'active ')+'wrong moves logged in this view yet.</div>';

    const groupsToShow = showAllGrp ? allGroups() : allGroups().filter(g=>S.activeGids.includes(g.id));
    const grpRows = grpView === 'opening'
      ? groupsToShow.map(g=>{
          const gl = (g.ok || []).filter(l=>tierOf(l)!=='off'); if(!gl.length) return '';
          const gm = gl.filter(isMastered).length;
          const glk = gl.filter(l=>!isLearning(recOf(l)) && (recOf(l).ivl||0)>=1).length;
          const gd = gl.filter(l=>tierOf(l)==='core' && !isNew(l) && isDue(l,now)).length;
          const pct = Math.round(100*gm/gl.length);
          return '<div class="st-row st-op-row" role="button" tabindex="0" data-st-gid="'+escHtml(g.id)+'" style="cursor:pointer">' +
            '<div class="st-info"><div class="st-mv">'+(g.side==='w'?'♙':'♟')+' '+escHtml(g.name)+'</div>' +
            '<div class="st-sub">'+gm+' mastered · '+glk+' locked ≥1d · '+gd+' due ('+gl.length+' lines)</div>' +
            '<div class="st-prog"><div class="st-prog-fill '+(pct>=70?'':'mid')+'" style="width:'+pct+'%"></div></div>' +
            buildOpeningHorizonHtml(g, now) + '</div>' +
            '<span class="st-go-lbl">Open ▶</span></div>';
        }).join('')
      : buildStructureRowsHtml(coreLines, now);

    panel.innerHTML = header +
      '<div class="st-grid">' +
        '<div class="st-box"><div class="k">Mastered (≥3d) / Locked (≥1d)</div><div class="v">'+mast+' / '+locked+' <span style="color:var(--mute);font-weight:400;font-size:11px">of '+activeLines.length+'</span></div></div>' +
        '<div class="st-box"><div class="k">Learning / Relearning / Due</div><div class="v">'+learnCnt+' lrn · '+relearnCnt+' rel · '+dueRevOnly+' rev due'+retTxt+'</div></div>' +
        '<div class="st-box"><div class="k">Today\'s Goal &amp; Streak</div><div class="v">'+dp.done+'/'+dp.target+' · 🔥 '+activeStreak()+'d</div></div>' +
        '<div class="st-box"><div class="k">Study Time (Today / Total)</div><div class="v">'+formatStudyDur(todaySec())+' / '+formatStudyDur(STUDY_TIME.totalSec||0)+'</div></div>' +
        '<div class="st-box"><div class="k">Automatic Positions</div><div class="v">'+autoCnt+' mastered</div></div>' +
        '<div class="st-box"><div class="k">Blitz Best</div><div class="v">'+BLITZ_REC.bestScore+' (🔥 '+BLITZ_REC.bestStreak+')</div></div>' +
      '</div>' +
      buildStatsM2CardHtml(coreLines, now) +
      '<div class="st-m3-grid">' + buildStatsM3CardsHtml(now) + '</div>' +
      buildStatsColorReadinessHtml(now) +
      buildStatsWorkoutPbHtml() +
      '<div class="st-lists-grid">' +
        '<div class="st-list-col">' +
          '<div class="st-sec"><span>Top Weak Moves ('+mistakes.length+')</span><span class="st-sec-btns">' +
            (mistakes.length?'<button id="stSpotAllBtn" class="st-sel st-spot-btn">⚡ Spot Drill</button>':'') +
            '<button id="stScopeBtn" class="st-sel">'+(scope==='all'?'Active':'This Tab')+'</button>' +
            '<button id="stFixBtn" class="st-sel">'+(showFixed?'Incl. Fixed':'Active Only')+'</button>' +
          '</span></div>' + mHtml +
        '</div>' +
        '<div class="st-list-col">' +
          '<div class="st-sec st-grp-hd">' +
            '<div class="st-seg" role="group" aria-label="Breakdown view">' +
              '<button type="button" class="st-seg-btn'+(grpView==='opening'?' on':'')+'" data-st-gview="opening" aria-pressed="'+(grpView==='opening'?'true':'false')+'">By Opening</button>' +
              '<button type="button" class="st-seg-btn'+(grpView==='struct'?' on':'')+'" data-st-gview="struct" aria-pressed="'+(grpView==='struct'?'true':'false')+'">By Structure</button>' +
            '</div>' +
            (grpView==='opening' ? '<button id="stGrpTogBtn" class="st-sel">'+(showAllGrp?'All':'Active Only')+'</button>' : '') +
          '</div>' + grpRows +
        '</div>' +
      '</div>';

    $('stCloseBtn').onclick = ()=>{ panel.style.display='none'; btn.classList.remove('on'); if(typeof syncDrillPauseState==='function') syncDrillPauseState(); };
    panel.querySelectorAll('[data-stab]').forEach(b=>b.onclick=()=>{ subTab=b.dataset.stab; renderStatsPanel(); });
    if($('stSpotAllBtn')) $('stSpotAllBtn').onclick = ()=>{ closeOverlayPanelsForPlay({ skipRender: true }); if(typeof syncDrillPauseState==='function') syncDrillPauseState(); toggleSpotDrill(true, scope==='all'?'all':'tab'); };
    $('stScopeBtn').onclick = ()=>{ scope=(scope==='all')?'tab':'all'; renderStatsPanel(); };
    $('stFixBtn').onclick = ()=>{ showFixed=!showFixed; renderStatsPanel(); };
    panel.querySelectorAll('[data-st-gview]').forEach(b=>b.onclick=()=>{ const v=b.dataset.stGview; if(v==='opening'||v==='struct'){ grpView=v; renderStatsPanel(); } });
    if($('stGrpTogBtn')) $('stGrpTogBtn').onclick = ()=>{ showAllGrp=!showAllGrp; renderStatsPanel(); };
    panel.querySelectorAll('button[data-st-learn]').forEach(b=>{
      b.onclick = ()=>{ const m=mistakes[+b.dataset.stLearn]; if(m){ closeOverlayPanelsForPlay({ skipRender: true }); if(typeof syncDrillPauseState==='function') syncDrillPauseState(); openLineInLearn(m.l, m.ply); } };
    });
    panel.querySelectorAll('button[data-st-drill]').forEach(b=>{
      b.onclick = ()=>{ const m=mistakes[+b.dataset.stDrill]; if(m){
        penalizeIfDirty();
        if(typeof exitActiveSubRunner === 'function') exitActiveSubRunner(true);
        closeOverlayPanelsForPlay({ skipRender: true });
        if(typeof syncDrillPauseState==='function') syncDrillPauseState();
        exitSandbox(true); cancelBlitzRun(); if(typeof exitWorkout==='function') exitWorkout(true);
        S.spotDrill=true; S.spotQueue=[{line:m.l, ply:m.ply, key:m.l.keys[m.ply], weight:m.st.weight}]; S.spotTotal=1; S.spotCleared=0;
        S.spotCur=null; S.spotAvail=1; S.spotScopeLabel='Weak Move';
        S.mode='drill'; document.querySelectorAll('#modeSeg button').forEach(x=>{ x.classList.toggle('on', x.dataset.mode==='drill'); x.classList.remove('blitz-on'); });
        $('blitzHud').style.display='none';
        startLine(true);
      }};
    });
    panel.querySelectorAll('[data-hz-cram]').forEach(b=>{
      b.onclick = e => {
        if(e && e.stopPropagation) e.stopPropagation();
        const gid = b.dataset.hzCram;
        if(typeof startWorkout==='function'){
          const ok = startWorkout('cram', { sub:'horizon', gid });
          if(ok){
            closeOverlayPanelsForPlay({ skipRender: true });
            if(typeof syncDrillPauseState==='function') syncDrillPauseState();
          } else {
            panel.style.display='none'; btn.classList.remove('on');
            if(typeof syncDrillPauseState==='function') syncDrillPauseState();
            openWorkoutSheet('No horizon-edge moves available for that opening yet.');
          }
        }
      };
    });
    panel.querySelectorAll('[data-st-gid]').forEach(el=>{
      el.onkeydown = e => {
        if(e.target && e.target !== el && e.target.closest && e.target.closest('button')) return;
        if(e.key === 'Enter'){ e.preventDefault(); el.click(); }
        else if(e.key === ' '){ e.preventDefault(); }
      };
      el.onkeyup = e => {
        if(e.target && e.target !== el && e.target.closest && e.target.closest('button')) return;
        if(e.key === ' '){ e.preventDefault(); el.click(); }
      };
      el.onclick = ()=>{
        penalizeIfDirty(); exitSpotDrill(); exitSandbox(true); cancelBlitzRun(); if(typeof exitWorkout==='function') exitWorkout(true); if(typeof exitRivalryAndLockInModes==='function') exitRivalryAndLockInModes();
        if(S.mode !== 'drill'){
          S.mode = 'drill';
          document.querySelectorAll('#modeSeg button').forEach(x=>{
            x.classList.toggle('on', x.dataset.mode === 'drill');
            x.classList.remove('blitz-on');
          });
          if($('blitzHud')) $('blitzHud').style.display = 'none';
          if($('blitzOver')) $('blitzOver').style.display = 'none';
        }
        if(S.subtreeFilter && typeof clearSubtreeFilter === 'function') clearSubtreeFilter();
        const gid=el.dataset.stGid;
        if(!S.activeGids.includes(gid) && !S.showAllTabs){ S.showAllTabs=true; savePrefs(); rebuildRepertoire(); }
        S.tab=tabIndexForGid(gid); S.sel='random'; S._learnPinnedSel=false;
        panel.style.display='none'; btn.classList.remove('on');
        if(typeof syncDrillPauseState==='function') syncDrillPauseState();
        buildTabs(); buildStructSel(); buildSel();
        if(window.__syncFilterBtn) window.__syncFilterBtn();
        startLine(true);
      };
    });
    panel.querySelectorAll('[data-st-struct]').forEach(el=>{
      el.onkeydown = e => {
        if(e.target && e.target !== el && e.target.closest && e.target.closest('button')) return;
        if(e.key === 'Enter'){ e.preventDefault(); el.click(); }
        else if(e.key === ' '){ e.preventDefault(); }
      };
      el.onkeyup = e => {
        if(e.target && e.target !== el && e.target.closest && e.target.closest('button')) return;
        if(e.key === ' '){ e.preventDefault(); el.click(); }
      };
      el.onclick = ()=>{
        const stTag = el.dataset.stStruct;
        if(!stTag) return;
        penalizeIfDirty(); exitSpotDrill(); exitSandbox(true); cancelBlitzRun(); if(typeof exitWorkout==='function') exitWorkout(true); if(typeof exitRivalryAndLockInModes==='function') exitRivalryAndLockInModes();
        if(S.mode !== 'drill'){
          S.mode = 'drill';
          document.querySelectorAll('#modeSeg button').forEach(x=>{
            x.classList.toggle('on', x.dataset.mode === 'drill');
            x.classList.remove('blitz-on');
          });
          if($('blitzHud')) $('blitzHud').style.display = 'none';
          if($('blitzOver')) $('blitzOver').style.display = 'none';
        }
        if(S.subtreeFilter && typeof clearSubtreeFilter === 'function') clearSubtreeFilter();
        S.tab = TABS.length - 1;
        S.filt = 'all';
        S.struct = stTag;
        S.sel = 'random';
        S._learnPinnedSel = false;
        panel.style.display = 'none'; btn.classList.remove('on');
        if(typeof closeOverlayPanelsForPlay === 'function') closeOverlayPanelsForPlay({ skipRender: true });
        if(typeof syncDrillPauseState === 'function') syncDrillPauseState();
        buildFilt(); buildTabs(); buildStructSel(); buildSel();
        if(window.__syncFilterBtn) window.__syncFilterBtn();
        startLine(true);
      };
    });
    panel.querySelectorAll('[data-st-prep]').forEach(el=>{
      el.onclick = () => {
        const side = el.dataset.stPrep === 'b' ? 'b' : 'w';
        if(typeof unlockAudioCtx === 'function') unlockAudioCtx();
        const ok = (typeof startWorkout === 'function') && !!startWorkout('colorprep', { side });
        if(ok){
          closeOverlayPanelsForPlay({ skipRender: true });
          if(typeof syncDrillPauseState === 'function') syncDrillPauseState();
        } else {
          panel.style.display = 'none'; btn.classList.remove('on');
          if(typeof syncDrillPauseState === 'function') syncDrillPauseState();
          openWorkoutSheet('No active ' + (side === 'b' ? 'Black' : 'White') + ' lines available for Color Prep yet.');
        }
      };
    });
  }

  btn.addEventListener('click', ()=>{
    const open = panel.style.display === 'none';
    panel.style.display = open ? 'block' : 'none';
    btn.classList.toggle('on', open);
    if(open){
      if(S) S.uiPauseOverride = false;
      if($('treePanel') && $('treePanel').style.display!=='none' && window.__closeTree) window.__closeTree();
      if($('filterPanel')){ $('filterPanel').style.display='none'; if(window.__syncFilterBtn) window.__syncFilterBtn(); }
      renderStatsPanel();
    }
    if(typeof syncDrillPauseState==='function') syncDrillPauseState();
  });
})();


renderActiveMixChips();

(function initGamesDrawer(){
  const user=$('gmUser'); if(!user) return;
  try{
    const gu = readGmUsers();
    const cacheLi = (typeof GAME_CACHE !== 'undefined' && GAME_CACHE && GAME_CACHE.users && GAME_CACHE.users.li) || '';
    const cacheUser = (typeof GAME_CACHE !== 'undefined' && GAME_CACHE && GAME_CACHE.user) || '';
    user.value = gu.li || gu.cc || cacheLi || cacheUser || '';
  }catch(e){}
  user.addEventListener('change', ()=>{
    // Platform handles are persisted per-source only on explicit Fetch Lichess / Sync Chess.com
  });

  const onFilterChanged = () => {
    savePrefs();
    syncGamesDrawerUI();
    refreshGameScanAfterChange();
  };

  const filterRow = $('gmFilterRow');
  if(filterRow){
    filterRow.querySelectorAll('[data-gmp]').forEach(btn=>{
      btn.addEventListener('click', ()=>{
        const plat = btn.dataset.gmp;
        const validPlats = (typeof VALID_GM_PLATFORMS !== 'undefined' && Array.isArray(VALID_GM_PLATFORMS)) ? VALID_GM_PLATFORMS : ['all', 'li', 'cc'];
        if(!plat || !validPlats.includes(plat)) return;
        const f = getGmFilter();
        if(f.platform === plat) return;
        f.platform = plat;
        onFilterChanged();
      });
    });
    filterRow.querySelectorAll('[data-gms]').forEach(btn=>{
      btn.addEventListener('click', ()=>{
        const spd = btn.dataset.gms;
        if(!spd) return;
        const f = getGmFilter();
        const idx = f.speeds.indexOf(spd);
        if(idx >= 0) f.speeds.splice(idx, 1);
        else f.speeds.push(spd);
        onFilterChanged();
      });
    });
  }
  if($('gmRatedBtn')){
    $('gmRatedBtn').addEventListener('click', ()=>{
      const f = getGmFilter();
      f.ratedOnly = !f.ratedOnly;
      onFilterChanged();
    });
  }
  if($('gmPauseHesChk')){
    $('gmPauseHesChk').addEventListener('change', e=>{
      const f = getGmFilter();
      f.pauseSkipOnHes = !!e.target.checked;
      onFilterChanged();
    });
  }
  if($('gmClearBtn')){
    $('gmClearBtn').addEventListener('click', ()=>{
      abortGameFetch();
      if($('gmFetchBtn')) $('gmFetchBtn').disabled = false;
      if($('gmChessComBtn')){ $('gmChessComBtn').disabled = false; $('gmChessComBtn').textContent = '♟️ Sync Chess.com (Revenge & Book Kills)'; }
      if(typeof clearGameCache === 'function') clearGameCache();
      else { GAME_SCAN = null; }
      const o = $('gmOut');
      if(o){ o.style.display = 'none'; o.innerHTML = ''; }
      syncGamesDrawerUI();
      showToast('Cleared cached Lichess & Chess.com games');
    });
  }

  if($('gmChessComBtn')) $('gmChessComBtn').addEventListener('click', async ()=>{
    const gu = readGmUsers();
    const fallbackU = gu.cc || ((typeof CC_SYNC !== 'undefined' && CC_SYNC && CC_SYNC.user) ? CC_SYNC.user : '');
    const u = (user.value || fallbackU || '').trim();
    const o = $('gmOut'); o.style.display = 'block';
    if(!u){ o.innerHTML = '<div class="pv-err">Enter a Chess.com username first.</div>'; user.focus(); return; }
    writeGmUserForSrc('cc', u);
    const hasCcCached = !!((typeof CC_SYNC !== 'undefined' && CC_SYNC && CC_SYNC.user && CC_SYNC.user.toLowerCase() === u.toLowerCase()) ||
      (typeof GAME_CACHE !== 'undefined' && GAME_CACHE && GAME_CACHE.users && GAME_CACHE.users.cc && GAME_CACHE.users.cc.toLowerCase() === u.toLowerCase()));
    abortGameFetch();
    const reqId = GM_FETCH_ID;
    const reqPid = PROFILE_ID;
    const btn = $('gmChessComBtn');
    btn.disabled = true;
    btn.textContent = hasCcCached ? 'Refreshing Chess.com...' : 'Syncing Chess.com...';
    o.innerHTML = '<div style="color:var(--mute)">Syncing recent Chess.com monthly archives for <b>' + escHtml(u) + '</b>...</div>';
    const ac = (typeof AbortController !== 'undefined') ? new AbortController() : null;
    GM_FETCH_AC = ac;
    const tId = ac ? setTimeout(()=>{ try{ ac.abort(); }catch(e){} }, 25000) : 0;
    try{
      if(typeof syncChessComGames !== 'function') throw new Error('Chess.com sync unavailable.');
      const res = await syncChessComGames(u, { signal: ac ? ac.signal : undefined, force: hasCcCached });
      if(reqId !== GM_FETCH_ID || PROFILE_ID !== reqPid) return;
      const bCnt = res && Array.isArray(res.bounties) ? res.bounties.length : 0;
      const kCnt = res && Array.isArray(res.kills) ? res.kills.length : 0;
      const note = 'Chess.com: ' + (res.cachedOnly ? 'cached' : ('+' + (res.added || 0) + ' new')) + ', ' + (res.total || 0) + ' total · ' + bCnt + ' bount' + (bCnt === 1 ? 'y' : 'ies') + ' · ' + kCnt + ' kill' + (kCnt === 1 ? '' : 's');
      renderGameScan(note);
    }catch(err){
      if(reqId !== GM_FETCH_ID || PROFILE_ID !== reqPid) return;
      const msg = (err && err.name === 'AbortError') ? 'Request timed out (25s)' : (err.message || 'network error');
      o.innerHTML = '<div class="pv-err">Could not sync Chess.com (offline or error): ' + escHtml(msg) + '</div>';
    }finally{
      if(tId) clearTimeout(tId);
      if(GM_FETCH_AC === ac) GM_FETCH_AC = null;
      if(reqId === GM_FETCH_ID && PROFILE_ID === reqPid){
        btn.disabled = false;
        btn.textContent = '♟️ Sync Chess.com (Revenge & Book Kills)';
        syncGamesDrawerUI();
      }
    }
  });

  if($('gmFetchBtn')) $('gmFetchBtn').addEventListener('click', async ()=>{
    const gu = readGmUsers();
    const u=(user.value || gu.li || '').trim();
    const o=$('gmOut'); o.style.display='block';
    if(!u){ o.innerHTML='<div class="pv-err">Enter a Lichess username first.</div>'; user.focus(); return; }
    writeGmUserForSrc('li', u);
    const cacheLiUser = (typeof GAME_CACHE !== 'undefined' && GAME_CACHE && GAME_CACHE.users && GAME_CACHE.users.li)
      ? GAME_CACHE.users.li
      : ((typeof GAME_CACHE !== 'undefined' && GAME_CACHE && GAME_CACHE.user) || '');
    const liGames = (typeof GAME_CACHE !== 'undefined' && GAME_CACHE && Array.isArray(GAME_CACHE.games))
      ? GAME_CACHE.games.filter(g => g && (g.src || 'li') === 'li')
      : [];
    const liNewestTs = (typeof GAME_CACHE !== 'undefined' && GAME_CACHE && GAME_CACHE.newestTsBySrc && GAME_CACHE.newestTsBySrc.li > 0)
      ? GAME_CACHE.newestTsBySrc.li
      : (liGames.length ? liGames.reduce((mx, g) => Math.max(mx, g.ts || 0), 0) : 0);
    const hasSameUserCache = !!(cacheLiUser && cacheLiUser.toLowerCase() === u.toLowerCase() && liNewestTs > 0 && liGames.length > 0);
    abortGameFetch();
    const reqId = GM_FETCH_ID;
    const reqPid = PROFILE_ID;
    const btn=$('gmFetchBtn'); btn.disabled=true; btn.textContent = hasSameUserCache ? 'Syncing…' : 'Fetching…';
    o.innerHTML = hasSameUserCache
      ? '<div style="color:var(--mute)">Checking for new games for <b>'+escHtml(u)+'</b> ('+liGames.length+' cached)…</div>'
      : '<div style="color:var(--mute)">Loading up to 150 recent games for <b>'+escHtml(u)+'</b> from Lichess…</div>';
    const ac = (typeof AbortController !== 'undefined') ? new AbortController() : null;
    GM_FETCH_AC = ac;
    const tId = ac ? setTimeout(()=>{ try{ ac.abort(); }catch(e){} }, 25000) : 0;
    try{
      let url = 'https://lichess.org/api/games/user/'+encodeURIComponent(u)+'?max=150&opening=true&clocks=true&perfType=bullet,blitz,rapid,classical';
      if(hasSameUserCache) url += '&since=' + (liNewestTs + 1);
      const res=await fetch(url,{headers:{Accept:'application/x-chess-pgn'}, signal:ac?ac.signal:undefined});
      if(reqId !== GM_FETCH_ID || PROFILE_ID !== reqPid) return;
      if(res.status===404) throw new Error('User "'+u+'" not found on Lichess.');
      if(res.status===429) throw new Error('Lichess rate limit reached — try again in a minute.');
      if(!res.ok) throw new Error('Lichess returned HTTP '+res.status+'.');
      const pgn=await res.text();
      if(reqId !== GM_FETCH_ID || PROFILE_ID !== reqPid) return;
      if(!pgn.trim()){
        if(hasSameUserCache){
          if(typeof recomputeGameScan === 'function') recomputeGameScan();
          renderGameScan('0 new games, ' + liGames.length + ' cached');
          return;
        }
        throw new Error('No public games found for "'+u+'".');
      }
      const parsed = (typeof parsePgnToCompactGames === 'function') ? parsePgnToCompactGames(pgn, u) : [];
      if(typeof mergeGamesIntoCache === 'function'){
        const merged = mergeGamesIntoCache(parsed, u, { src: 'li' });
        if(typeof recomputeGameScan === 'function') recomputeGameScan();
        if(typeof saveCcSync === 'function') saveCcSync();
        const note = hasSameUserCache
          ? (merged.added + ' new game' + (merged.added===1?'':'s') + ', ' + merged.total + ' cached')
          : (merged.total + ' game' + (merged.total===1?'':'s') + ' cached');
        renderGameScan(note);
      } else {
        GAME_SCAN = analyzeGames(pgn, u, getGmFilter());
        renderGameScan();
      }
    }catch(err){
      if(reqId !== GM_FETCH_ID || PROFILE_ID !== reqPid) return;
      const msg = (err && err.name==='AbortError') ? 'Request timed out (25s)' : (err.message||'network error');
      o.innerHTML='<div class="pv-err">Could not fetch games (offline or error): '+escHtml(msg)+'</div>';
    }finally{
      if(tId) clearTimeout(tId);
      if(GM_FETCH_AC === ac) GM_FETCH_AC = null;
      if(reqId === GM_FETCH_ID && PROFILE_ID === reqPid){
        btn.disabled=false;
        syncGamesDrawerUI();
      }
    }
  });
  $('gmLoadBtn').addEventListener('click', ()=>$('gmFile').click());
  $('gmFile').addEventListener('change', e=>{
    const f=e.target.files && e.target.files[0]; if(!f) return;
    abortGameFetch();
    const rd=new FileReader();
    rd.onload=()=>{ $('gmText').value=String(rd.result||''); $('gmAnalyzeBtn').click(); };
    rd.onerror=()=>{ const o=$('gmOut'); if(o){ o.style.display='block'; o.innerHTML='<div class="pv-err">Could not read .pgn file.</div>'; } setMsg('❌ Could not read .pgn file.','bad'); render(); };
    rd.readAsText(f); e.target.value='';
  });
  $('gmAnalyzeBtn').addEventListener('click', ()=>{
    abortGameFetch();
    const raw=($('gmText').value||'').trim();
    if(!raw){ const o=$('gmOut'); o.style.display='block'; o.innerHTML='<div class="pv-err">Load a .pgn file, fetch from Lichess, or paste games first.</div>'; return; }
    GAME_SCAN=analyzeGames(raw, user.value.trim(), getGmFilter());
    renderGameScan();
  });
  if($('sbSaveBtn')) $('sbSaveBtn').addEventListener('click', sbSaveLine);

  // Offline boot hydration from local GAME_CACHE / CC_SYNC (zero network)
  if(typeof recomputeGameScan === 'function') recomputeGameScan();
  syncGamesDrawerUI();
  const hasCcBoot = !!(getActiveBountiesList().length || getActiveKillsList().length);
  if((typeof GAME_CACHE !== 'undefined' && GAME_CACHE && Array.isArray(GAME_CACHE.games) && GAME_CACHE.games.length && GAME_SCAN) || hasCcBoot){
    renderGameScan();
  }
})();


(function initProfileUI(){
  updateProfileBtn(); applyAdvToolsUI();
  const modal=$('profileModal');
  if($('profileBtn')) $('profileBtn').onclick=()=>{ if(S) S.uiPauseOverride = false; renderProfileModal(false); modal.style.display='flex'; if(typeof openDialogFocus==='function') openDialogFocus(modal); if(typeof syncDrillPauseState==='function') syncDrillPauseState(); };
  if($('profCloseBtn')) $('profCloseBtn').onclick=()=>{ modal.style.display='none'; if(typeof closeDialogFocus==='function') closeDialogFocus(modal); if(typeof syncDrillPauseState==='function') syncDrillPauseState(); };
  if($('profCustomizeBtn')) $('profCustomizeBtn').onclick=()=>{
    if(SHOW_FIRST_LAUNCH){
      SHOW_FIRST_LAUNCH = false;
      saveProfiles(); savePrefs();
      if(typeof seedPosM==='function') seedPosM();
      saveDailyStat();
      if(typeof syncNativeStreakWidget==='function') syncNativeStreakWidget();
    }
    if(S) S.uiPauseOverride = false;
    modal.style.display='none';
    if(typeof closeDialogFocus==='function') closeDialogFocus(modal, true);
    openRepCustomizer(false);
    if($('repModal') && typeof openDialogFocus==='function') openDialogFocus($('repModal'));
    if(typeof syncDrillPauseState==='function') syncDrillPauseState();
  };
  if(modal) modal.onclick=e=>{ if(e.target===modal && !SHOW_FIRST_LAUNCH){ modal.style.display='none'; if(typeof closeDialogFocus==='function') closeDialogFocus(modal); if(typeof syncDrillPauseState==='function') syncDrillPauseState(); } };
  if($('addProfBtn')) $('addProfBtn').onclick=()=>{
    const name=($('newProfName').value||'').trim();
    if(!name) return;
    const exactMatch = PROFILES.list.find(p => p && String(p.name || '').toLowerCase() === name.toLowerCase());
    if(exactMatch){
      if(switchProfile(exactMatch.id) === false) return;
      $('newProfName').value='';
      modal.style.display='none'; SHOW_FIRST_LAUNCH=false;
      if(typeof closeDialogFocus==='function') closeDialogFocus(modal);
      if(typeof syncNativeStreakWidget==='function') syncNativeStreakWidget();
      if(typeof flushPendingFivePipLaunch==='function') flushPendingFivePipLaunch();
      if(typeof syncDrillPauseState==='function') syncDrillPauseState(); return;
    }
    let baseSlug = name.toLowerCase().replace(/[^a-z0-9]+/g,'_').replace(/^_|_$/g,'').slice(0,16).replace(/_+$/,'') || ('p'+Date.now().toString(36));
    if(typeof UNSAFE_MAP_KEYS !== 'undefined' && UNSAFE_MAP_KEYS.has(baseSlug)) baseSlug = 'p_' + baseSlug;
    let slug = baseSlug;
    let n = 2;
    while(PROFILES.list.some(p=>p.id===slug) || (typeof UNSAFE_MAP_KEYS !== 'undefined' && UNSAFE_MAP_KEYS.has(slug))){
      slug = baseSlug + '_' + n;
      n++;
    }
    const prevList = PROFILES.list.slice();
    PROFILES.list.push({id:slug, name, icon:'♟', preset:'custom'});
    saveProfiles();
    if(switchProfile(slug) === false){
      PROFILES.list = prevList;
      saveProfiles();
      return;
    }
    $('newProfName').value='';
    modal.style.display='none'; SHOW_FIRST_LAUNCH=false;
    if(typeof closeDialogFocus==='function') closeDialogFocus(modal, true);
    if(S) S.uiPauseOverride = false;
    openRepCustomizer(true);
    if($('repModal') && typeof openDialogFocus==='function') openDialogFocus($('repModal'));
    if(typeof syncDrillPauseState==='function') syncDrillPauseState();
  };
  if(SHOW_FIRST_LAUNCH && modal){ if(S) S.uiPauseOverride = false; renderProfileModal(true); modal.style.display='flex'; if(typeof openDialogFocus==='function') openDialogFocus(modal); }
})();

// ======================= TRAINING STUDIO WORKOUT LAUNCHER =======================
function refreshWorkoutSheet(){
  const now = Date.now();
  const cnts = (typeof getCramDeckCounts === 'function') ? (getCramDeckCounts(now) || {}) : {};
  const setCnt = (id, val) => { const el = $(id); if(el) el.textContent = String(val || 0); };
  setCnt('woCntExpiring', cnts.expiring);
  setCnt('woCntHorizon', cnts.horizon);
  setCnt('woCntTraps', cnts.traps);
  setCnt('woCntLeech', cnts.leech);
  const gInfo = $('woGauntletInfo');
  if(gInfo){
    const hubs = (typeof collectGauntletHubs === 'function') ? (collectGauntletHubs({}) || []) : [];
    gInfo.textContent = hubs.length
      ? (hubs.length + ' branching hub' + (hubs.length === 1 ? '' : 's') + ' available (2-6 opponent replies).')
      : 'No branching hubs with 2+ opponent replies in your active mix yet.';
  }
  const tInfo = $('woTransposeInfo');
  if(tInfo){
    const tHubs = (typeof collectTranspositionHubs === 'function') ? (collectTranspositionHubs({ limit: 50 }) || []) : [];
    const gmCnt = tHubs.filter(h => h && h.source === 'game').length;
    tInfo.textContent = tHubs.length
      ? (tHubs.length + ' transposition hub' + (tHubs.length === 1 ? '' : 's') + ' ready' + (gmCnt ? (' (' + gmCnt + ' from your games)') : '') + '.')
      : 'No transposition hubs found in your active mix yet.';
  }
  const pqInfo = $('woPlanQuizInfo');
  if(pqInfo){
    const pc = (typeof getPlanQuizCounts === 'function') ? (getPlanQuizCounts({}) || { arrows: 0, structOnly: 0 }) : { arrows: 0, structOnly: 0 };
    pqInfo.textContent = (pc.arrows || pc.structOnly)
      ? (pc.arrows + ' arrow lines · ' + pc.structOnly + ' structure-only fallback lines.')
      : 'No plan arrows or pawn structures in your active mix yet.';
  }
  const shInfo = $('woShadowInfo');
  if(shInfo){
    const shSelBtn = document.querySelector('#workoutSheet [data-wo-sh].on');
    const shPlies = (shSelBtn && +shSelBtn.dataset.woSh === 4) ? 4 : 2;
    const elig = (typeof ALL !== 'undefined' && Array.isArray(ALL))
      ? ALL.filter(l => l && isActiveLine(l) && tierOf(l) !== 'off' && Array.isArray(l.moves) && l.moves.length > (shPlies + (l.side === 'b' ? 1 : 0))).length
      : 0;
    shInfo.textContent = elig
      ? (elig + ' active lines eligible for Shadow ' + shPlies + '-Ply.')
      : ('No active lines long enough for Shadow ' + shPlies + '-Ply yet.');
  }
  const wuInfo = $('woWarmupInfo');
  if(wuInfo){
    const rec = (typeof WORKOUT_REC !== 'undefined' && WORKOUT_REC) ? WORKOUT_REC : {};
    const parts = [];
    if(rec.wuStreak > 0) parts.push('Streak: ' + rec.wuStreak + 'd');
    if(rec.wuBestSec > 0) parts.push('Best: ' + rec.wuBestSec + 's');
    wuInfo.textContent = parts.length ? parts.join(' · ') : 'Ready offline - zero SRS impact.';
  }
  const cbInfo = $('woCurveballInfo');
  if(cbInfo){
    const cc = (typeof getCurveballSourceCounts === 'function') ? (getCurveballSourceCounts('') || { gaps: 0, traps: 0 }) : { gaps: 0, traps: 0 };
    cbInfo.textContent = cc.gaps + ' filtered game gap' + (cc.gaps === 1 ? '' : 's') + ' · ' + cc.traps + ' active trap line' + (cc.traps === 1 ? '' : 's') + ' (Engine MultiPV 4 uses offline Stockfish).';
  }
  const rvStrip = $('woRivalStrip');
  if(rvStrip){
    const rv = (typeof RIVAL_REC !== 'undefined' && RIVAL_REC) ? RIVAL_REC : {};
    rvStrip.textContent = 'Duels ' + (rv.duelW || 0) + '-' + (rv.duelL || 0) + '-' + (rv.duelD || 0) +
      ' · Seed PB ' + (rv.seedBest || 0) +
      ' · Streak ' + (rv.seedStreak || 0) + 'd' +
      ' · Clash ' + (rv.clashW || 0) + '-' + (rv.clashL || 0) + '-' + (rv.clashD || 0);
  }
  const cpInfo = $('woColorPrepInfo');
  if(cpInfo){
    const rd = (typeof computeColorReadiness === 'function') ? computeColorReadiness(now) : null;
    const pc = (typeof getColorPrepCounts === 'function') ? getColorPrepCounts(now) : null;
    const cntOf = side => {
      if(!pc) return 0;
      const v = pc[side];
      return (typeof v === 'number' && Number.isFinite(v)) ? v : ((v && typeof v.total === 'number') ? v.total : 0);
    };
    const wCnt = cntOf('w'), bCnt = cntOf('b');
    const wRd = (rd && rd.w) ? rd.w : null;
    const bRd = (rd && rd.b) ? rd.b : null;
    const recSide = (rd && (rd.recommendedSide === 'w' || rd.recommendedSide === 'b')) ? rd.recommendedSide : '';
    const wBtn = $('woStartWhitePrepBtn'), bBtn = $('woStartBlackPrepBtn');
    if(wBtn){
      const ws = wRd && typeof wRd.score === 'number' ? (' · ' + Math.round(wRd.score)) : '';
      wBtn.textContent = '♙ White 90s' + ws + (wCnt ? (' (' + wCnt + ')') : '');
      wBtn.classList.toggle('is-rec', recSide === 'w');
    }
    if(bBtn){
      const bs = bRd && typeof bRd.score === 'number' ? (' · ' + Math.round(bRd.score)) : '';
      bBtn.textContent = '♟ Black 90s' + bs + (bCnt ? (' (' + bCnt + ')') : '');
      bBtn.classList.toggle('is-rec', recSide === 'b');
    }
    if(wRd || bRd){
      const parts = [];
      if(wRd) parts.push('White ' + Math.round(wRd.score || 0) + '/100 (' + (wRd.tier || 'unstarted') + ')');
      if(bRd) parts.push('Black ' + Math.round(bRd.score || 0) + '/100 (' + (bRd.tier || 'unstarted') + ')');
      const leakTxt = (rd && rd.topLeak) ? (' · Top leak: ' + rd.topLeak) : '';
      cpInfo.textContent = parts.join(' · ') + leakTxt;
    } else if(wCnt || bCnt){
      cpInfo.textContent = wCnt + ' White · ' + bCnt + ' Black sprint cards ready.';
    } else {
      cpInfo.textContent = 'Enable active openings to build your color-scoped 90s match sprint.';
    }
  }
}

function openWorkoutSheet(emptyMsg){
  const sheet = $('workoutSheet');
  if(!sheet) return;
  if(S) S.uiPauseOverride = false;
  refreshWorkoutSheet();
  const em = $('woEmptyMsg');
  if(em){
    if(emptyMsg){
      em.textContent = emptyMsg;
      em.style.display = 'block';
    } else {
      em.textContent = '';
      em.style.display = 'none';
    }
  }
  sheet.style.display = 'flex';
  if(typeof openDialogFocus === 'function') openDialogFocus(sheet);
  if(typeof syncDrillPauseState === 'function') syncDrillPauseState();
}

function closeWorkoutSheet(skipFocusRestore){
  const sheet = $('workoutSheet');
  const wasOpen = !!(sheet && sheet.style && sheet.style.display !== 'none');
  if(sheet) sheet.style.display = 'none';
  if(wasOpen && !skipFocusRestore && typeof closeDialogFocus === 'function') closeDialogFocus(sheet);
  if(typeof syncDrillPauseState === 'function') syncDrillPauseState();
}

(function initWorkoutUI(){
  const btn = $('workoutBtn'), sheet = $('workoutSheet'), closeBtn = $('woCloseBtn');
  if(!btn || !sheet) return;
  let selTempo = 'blitz', selCram = 'horizon';
  let selPq = 'mix', selShadow = 2;
  let selCbSrc = 'auto', selCbPlies = 3;
  const finishWoLaunch = (ok, failMsg) => {
    if(ok){
      closeWorkoutSheet(true);
      closeOverlayPanelsForPlay({ skipRender: true });
      if(typeof syncDrillPauseState === 'function') syncDrillPauseState();
    } else {
      openWorkoutSheet(failMsg);
    }
  };
  btn.onclick = () => {
    if(S.workout){
      if(typeof exitWorkout === 'function') exitWorkout();
    } else {
      openWorkoutSheet();
    }
  };
  if(closeBtn) closeBtn.onclick = () => closeWorkoutSheet();
  sheet.onclick = e => { if(e.target === sheet) closeWorkoutSheet(); };
  sheet.querySelectorAll('[data-wo-tempo]').forEach(ch => {
    ch.onclick = () => {
      selTempo = ch.dataset.woTempo || 'blitz';
      sheet.querySelectorAll('[data-wo-tempo]').forEach(x => {
        const on = x === ch;
        x.classList.toggle('on', on);
        x.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
    };
  });
  sheet.querySelectorAll('[data-wo-cram]').forEach(ch => {
    ch.onclick = () => {
      selCram = ch.dataset.woCram || 'horizon';
      sheet.querySelectorAll('[data-wo-cram]').forEach(x => {
        const on = x === ch;
        x.classList.toggle('on', on);
        x.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
    };
  });
  if($('woStartWhitePrepBtn')) $('woStartWhitePrepBtn').onclick = () => {
    if(typeof unlockAudioCtx === 'function') unlockAudioCtx();
    const ok = (typeof startWorkout === 'function') && !!startWorkout('colorprep', { side: 'w' });
    finishWoLaunch(ok, 'No active White lines available for Color Prep yet. Enable a White opening in Core & Sidelines.');
  };
  if($('woStartBlackPrepBtn')) $('woStartBlackPrepBtn').onclick = () => {
    if(typeof unlockAudioCtx === 'function') unlockAudioCtx();
    const ok = (typeof startWorkout === 'function') && !!startWorkout('colorprep', { side: 'b' });
    finishWoLaunch(ok, 'No active Black lines available for Color Prep yet. Enable a Black opening in Core & Sidelines.');
  };
  if($('woStartPressureBtn')) $('woStartPressureBtn').onclick = () => {
    if(typeof unlockAudioCtx === 'function') unlockAudioCtx();
    const ok = (typeof startWorkout === 'function') && !!startWorkout('pressure', { sub: selTempo });
    finishWoLaunch(ok, 'No active positions available for Pressure yet. Enable an opening in Core & Sidelines.');
  };
  if($('woStartCramBtn')) $('woStartCramBtn').onclick = () => {
    const useClock = !!($('woCramClock') && $('woCramClock').checked);
    if(useClock && typeof unlockAudioCtx === 'function') unlockAudioCtx();
    const ok = (typeof startWorkout === 'function') && !!startWorkout('cram', { sub: selCram, clock: useClock });
    const msg = selCram === 'expiring'
      ? 'No Expiring Auto positions yet. Drill a few lines first, or try Horizon Edge or Traps & Slow today.'
      : (selCram === 'leech'
        ? 'No Leech positions right now. Try Horizon Edge or Traps & Slow.'
        : 'No matching cards in this Cram deck right now. Try another deck or enable more openings.');
    finishWoLaunch(ok, msg);
  };
  if($('woStartGauntletBtn')) $('woStartGauntletBtn').onclick = () => {
    const ok = (typeof startWorkout === 'function') && !!startWorkout('gauntlet', {});
    finishWoLaunch(ok, 'No branching hubs with 2+ opponent replies found in your active mix.');
  };
  sheet.querySelectorAll('[data-wo-pq]').forEach(ch => {
    ch.onclick = () => {
      selPq = ch.dataset.woPq || 'mix';
      sheet.querySelectorAll('[data-wo-pq]').forEach(x => {
        const on = x === ch;
        x.classList.toggle('on', on);
        x.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
    };
  });
  sheet.querySelectorAll('[data-wo-sh]').forEach(ch => {
    ch.onclick = () => {
      selShadow = (+ch.dataset.woSh === 4) ? 4 : 2;
      sheet.querySelectorAll('[data-wo-sh]').forEach(x => {
        const on = x === ch;
        x.classList.toggle('on', on);
        x.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      refreshWorkoutSheet();
    };
  });
  if($('woStartTransposeBtn')) $('woStartTransposeBtn').onclick = () => {
    const cold = !!($('woTransposeCold') && $('woTransposeCold').checked);
    const ok = (typeof startWorkout === 'function') && !!startWorkout('transpose', { cold });
    finishWoLaunch(ok, 'No transposition hubs found in your active mix yet.');
  };
  if($('woStartPlanQuizBtn')) $('woStartPlanQuizBtn').onclick = () => {
    const ok = (typeof startWorkout === 'function') && !!startWorkout('planquiz', { pqKind: selPq });
    finishWoLaunch(ok, 'No matching Plan Tap lines for that filter in your active mix.');
  };
  if($('woStartShadowBtn')) $('woStartShadowBtn').onclick = () => {
    const fullBlind = !!($('woShadowBlind') && $('woShadowBlind').checked);
    const ok = (typeof startWorkout === 'function') && !!startWorkout('shadow', { blindPlies: selShadow, fullBlind });
    finishWoLaunch(ok, 'No active lines long enough for Shadow ' + selShadow + '-Ply yet.');
  };
  sheet.querySelectorAll('[data-wo-cbsrc]').forEach(ch => {
    ch.onclick = () => {
      selCbSrc = ch.dataset.woCbsrc || 'auto';
      sheet.querySelectorAll('[data-wo-cbsrc]').forEach(x => {
        const on = x === ch;
        x.classList.toggle('on', on);
        x.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
    };
  });
  sheet.querySelectorAll('[data-wo-cbplies]').forEach(ch => {
    ch.onclick = () => {
      selCbPlies = (+ch.dataset.woCbplies === 4) ? 4 : 3;
      sheet.querySelectorAll('[data-wo-cbplies]').forEach(x => {
        const on = x === ch;
        x.classList.toggle('on', on);
        x.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
    };
  });
  if($('woStartWarmupBtn')) $('woStartWarmupBtn').onclick = () => {
    if(typeof unlockAudioCtx === 'function') unlockAudioCtx();
    const ok = (typeof startWorkout === 'function') && !!startWorkout('warmup', {});
    finishWoLaunch(ok, 'No active positions available for 5-Min Warmup yet.');
  };
  if($('woStartCurveballBtn')) $('woStartCurveballBtn').onclick = () => {
    const ok = (typeof startWorkout === 'function') && !!startWorkout('curveball', { source: selCbSrc, targetPlies: selCbPlies });
    finishWoLaunch(ok, 'No active lines available for Curveball yet.');
  };
  if($('woStartLockInBtn')) $('woStartLockInBtn').onclick = () => {
    const ok = (typeof startFivePipLockIn === 'function') && !!startFivePipLockIn();
    finishWoLaunch(ok, 'No lines available for 5-Pip Lock-In yet.');
  };
  if($('woPinWidgetBtn')) $('woPinWidgetBtn').onclick = () => triggerPinStreakWidget();
  if($('woAcceptDuelBtn')) $('woAcceptDuelBtn').onclick = () => {
    const inp = $('woDuelInput');
    const raw = inp ? String(inp.value || '').trim() : '';
    if(!raw){
      const em = $('woEmptyMsg');
      if(em){ em.textContent = 'Paste an OR1: Ghost Duel, OR2: Hub Clash, or OR-YYYYMMDD-NN Daily Blitz code first.'; em.style.display = 'block'; }
      if(inp) inp.focus();
      return;
    }
    if(acceptChallengeCodeText(raw)){
      if(inp) inp.value = '';
    } else {
      const em = $('woEmptyMsg');
      if(em){ em.textContent = 'Invalid or unmatched duel code. Check for OR1:..., OR2:..., or OR-YYYYMMDD-NN.'; em.style.display = 'block'; }
    }
  };
  if($('woDailyBlitzBtn')) $('woDailyBlitzBtn').onclick = () => {
    closeWorkoutSheet(true);
    closeOverlayPanelsForPlay({ skipRender: true });
    if(typeof startDailySeedBlitz === 'function') startDailySeedBlitz();
    if(typeof syncDrillPauseState === 'function') syncDrillPauseState();
  };
  if($('woStartClashBtn')) $('woStartClashBtn').onclick = () => {
    const ok = (typeof startHubClash === 'function') && !!startHubClash(null);
    finishWoLaunch(ok, 'Need 3 shared hub lines for 3-Line Hub Clash.');
  };
  if($('bhChallengeBtn')) $('bhChallengeBtn').onclick = () => {
    openWorkoutSheet();
    const inp = $('woDuelInput');
    if(inp && typeof inp.focus === 'function') inp.focus();
  };
})();

function exitRivalryAndLockInModes(){
  if(typeof exitActiveSubRunner === 'function'){
    exitActiveSubRunner(true);
  } else {
    if(typeof exitFivePipLockIn === 'function') exitFivePipLockIn(true);
    if(typeof exitGhostDuel === 'function') exitGhostDuel(true);
    if(typeof exitRevengeBounty === 'function') exitRevengeBounty(true);
    if(typeof clearRewindState === 'function') clearRewindState();
  }
  if(typeof clearBoardComboFlash === 'function') clearBoardComboFlash();
}

function hideDuelClipBar(){
  const bar = $('duelClipBar');
  if(bar){ bar.style.display = 'none'; bar.innerHTML = ''; }
}

function acceptChallengeCodeText(rawText){
  const raw = String(rawText || '').trim();
  if(!raw) return false;
  if(typeof decodeOr2ClashCode === 'function'){
    const clash = decodeOr2ClashCode(raw);
    if(clash){
      if(!clash.allMatched || !Array.isArray(clash.matchedLines) || clash.matchedLines.length !== 3){
        showToast('Hub Clash lines not found in this repertoire.');
        return false;
      }
      closeWorkoutSheet();
      closeOverlayPanelsForPlay();
      hideDuelClipBar();
      return (typeof startHubClash === 'function') ? !!startHubClash(clash) : false;
    }
  }
  if(typeof decodeOr1GhostCode === 'function'){
    const duel = decodeOr1GhostCode(raw);
    if(duel){
      if(!duel.matchedLine){
        showToast('Ghost duel line not found in this repertoire.');
        return false;
      }
      closeWorkoutSheet();
      closeOverlayPanelsForPlay();
      hideDuelClipBar();
      return (typeof startGhostDuel === 'function') ? !!startGhostDuel(duel) : false;
    }
  }
  if(typeof parseDailyBlitzChallengeCode === 'function'){
    const ch = parseDailyBlitzChallengeCode(raw);
    if(ch){
      closeWorkoutSheet();
      closeOverlayPanelsForPlay();
      hideDuelClipBar();
      return (typeof startDailySeedBlitz === 'function') ? !!startDailySeedBlitz(ch) : false;
    }
  }
  return false;
}

function flushPendingFivePipLaunch(){
  if(!S || !S._pendingFivePipLaunch) return false;
  if(typeof SHOW_FIRST_LAUNCH !== 'undefined' && SHOW_FIRST_LAUNCH) return false;
  if(typeof REP_UI !== 'undefined' && REP_UI && REP_UI.open) return false;
  S._pendingFivePipLaunch = false;
  if(typeof startFivePipLockIn === 'function') return !!startFivePipLockIn();
  return false;
}

window.onNativeLaunchFivePipRun = function(){
  if(typeof SHOW_FIRST_LAUNCH !== 'undefined' && SHOW_FIRST_LAUNCH){
    if(S) S._pendingFivePipLaunch = true;
    return false;
  }
  if(typeof REP_UI !== 'undefined' && REP_UI && REP_UI.open && REP_UI.isNewProfile){
    if(S) S._pendingFivePipLaunch = true;
    return false;
  }
  if(typeof dismissPromoModal === 'function') dismissPromoModal();
  hideDuelClipBar();
  closeWorkoutSheet();
  if(typeof REP_UI !== 'undefined' && REP_UI && REP_UI.open){
    if(typeof penalizeIfDirty === 'function') penalizeIfDirty();
    if(typeof finalizeRepCustomizer === 'function'){
      finalizeRepCustomizer(true);
    } else {
      if($('repModal')) $('repModal').style.display = 'none';
      REP_UI.open = false;
    }
    if(typeof closeDialogFocus === 'function') closeDialogFocus($('repModal'));
  } else if($('repModal')){
    $('repModal').style.display = 'none';
  }
  if($('profileModal')){ $('profileModal').style.display = 'none'; if(typeof closeDialogFocus === 'function') closeDialogFocus($('profileModal')); }
  if($('helpModal')){ $('helpModal').style.display = 'none'; if(typeof closeDialogFocus === 'function') closeDialogFocus($('helpModal')); }
  if($('statsPanel')) $('statsPanel').style.display = 'none';
  if($('statsTogBtn')) $('statsTogBtn').classList.remove('on');
  if($('filterPanel')){
    $('filterPanel').style.display = 'none';
    if(window.__syncFilterBtn) window.__syncFilterBtn();
  }
  if($('treePanel') && $('treePanel').style.display !== 'none'){
    $('treePanel').style.display = 'none';
    S.treeView = 'tree'; S.treeContrast = null;
    clearTreePreviewState();
    if($('treeTogBtn')) $('treeTogBtn').classList.remove('on');
  }
  if(document.querySelectorAll){
    document.querySelectorAll('.drawer.open').forEach(d => d.classList.remove('open'));
    document.querySelectorAll('.tb-tabs button[data-dr].on').forEach(x => x.classList.remove('on'));
  }
  if(S) S.uiPauseOverride = false;
  if(typeof syncDrillPauseState === 'function') syncDrillPauseState();
  return (typeof startFivePipLockIn === 'function') ? !!startFivePipLockIn() : false;
};

window.onGhostClipDetected = function(clipText){
  if(typeof SHOW_FIRST_LAUNCH !== 'undefined' && SHOW_FIRST_LAUNCH) return false;
  const txt = String(clipText || '').trim();
  if(!txt) return false;
  const own = (S && S.lastOwnSharedCode) ? String(S.lastOwnSharedCode).trim() : '';
  if(own && (txt === own || txt.indexOf(own) >= 0)) return false;

  const clash = (typeof decodeOr2ClashCode === 'function') ? decodeOr2ClashCode(txt) : null;
  const duel = (!clash && typeof decodeOr1GhostCode === 'function') ? decodeOr1GhostCode(txt) : null;
  const ch = (!clash && !duel && typeof parseDailyBlitzChallengeCode === 'function') ? parseDailyBlitzChallengeCode(txt) : null;
  if(clash && !clash.allMatched) return false;
  if(duel && !duel.matchedLine) return false;
  if(!clash && !duel && !ch) return false;

  const bar = $('duelClipBar');
  if(!bar) return false;
  const msg = clash
    ? ('⚔️ 3-Line Hub Clash: ' + (clash.totalElapsedMs / 1000).toFixed(1) + 's · ' + clash.totalSlips + ' slip' + (clash.totalSlips === 1 ? '' : 's'))
    : (duel
      ? ('👻 Ghost Duel ready: ' + (duel.elapsedMs / 1000).toFixed(1) + 's · ' + duel.slips + ' slip' + (duel.slips === 1 ? '' : 's'))
      : ('⚔️ Daily Bro Blitz (' + ch.ymd + ') · Target: ' + ch.broScore));
  bar.style.display = 'flex';
  bar.innerHTML = '<span class="dc-txt">' + escHtml(msg) + '</span>' +
    '<span class="dc-btns"><button id="duelClipPlayBtn" type="button" class="pri">⚔️ Play</button>' +
    '<button id="duelClipDismissBtn" type="button">Dismiss</button></span>';
  if($('duelClipPlayBtn')) $('duelClipPlayBtn').onclick = () => {
    closeOverlayPanelsForPlay();
    hideDuelClipBar();
    if(clash && typeof startHubClash === 'function') startHubClash(clash);
    else if(duel && typeof startGhostDuel === 'function') startGhostDuel(duel);
    else if(ch && typeof startDailySeedBlitz === 'function') startDailySeedBlitz(ch);
  };
  if($('duelClipDismissBtn')) $('duelClipDismissBtn').onclick = () => hideDuelClipBar();
  return true;
};

window.onFreshExternalClipAvailable = function(){
  if(typeof SHOW_FIRST_LAUNCH !== 'undefined' && SHOW_FIRST_LAUNCH) return false;
  const bar = $('duelClipBar');
  if(!bar) return false;
  bar.style.display = 'flex';
  bar.innerHTML = '<span class="dc-txt">📋 Clipboard has text — check for Bro Duel code?</span>' +
    '<span class="dc-btns"><button id="duelClipCheckBtn" type="button" class="pri">Check Duel Code</button>' +
    '<button id="duelClipDismissBtn" type="button">Dismiss</button></span>';
  if($('duelClipCheckBtn')) $('duelClipCheckBtn').onclick = async () => {
    let txt = '';
    try{
      if(typeof window !== 'undefined' && window.AndroidBridge && typeof window.AndroidBridge.readClipboardTextExplicit === 'function'){
        txt = String(window.AndroidBridge.readClipboardTextExplicit() || '');
      } else if(typeof navigator !== 'undefined' && navigator.clipboard && typeof navigator.clipboard.readText === 'function'){
        txt = String(await navigator.clipboard.readText() || '');
      }
    }catch(e){}
    if(!window.onGhostClipDetected(txt)){
      hideDuelClipBar();
      showToast('No Opening Reps duel code in clipboard.');
    }
  };
  if($('duelClipDismissBtn')) $('duelClipDismissBtn').onclick = () => hideDuelClipBar();
  return true;
};

if(!SHOW_FIRST_LAUNCH && typeof syncNativeStreakWidget === 'function'){
  syncNativeStreakWidget();
}
