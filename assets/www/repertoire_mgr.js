// ======================= OPENING REPS v39 — REPERTOIRE, AI SYNC, AUDIT & CUSTOMIZER =======================
// ======================= REPERTOIRE BUILD, BOOK INDEX & BRANCH POINTS =======================
const $=id=>document.getElementById(id);
let errors=[], ALL=[], TABS=[];
let ACTIVE_POS_INDEX={w:new Map(), b:new Map()}, ALL_POS_INDEX={w:new Map(), b:new Map()}, POS_INDEX=ACTIVE_POS_INDEX;
let CORE_PK_MV=new Map();
function isNonCorePosConflict(line, pk, mv){
  if(!line || (typeof isQueueLine === 'function' ? isQueueLine(line) : (typeof tierOf === 'function' && tierOf(line) === 'core')) || !pk) return false;
  if(typeof CORE_PK_MV === 'undefined' || !CORE_PK_MV || typeof CORE_PK_MV.has !== 'function') return false;
  const sideKey = (line.side === 'b' ? 'b' : 'w') + '|' + pk;
  if(!CORE_PK_MV.has(sideKey)) return false;
  const mk = (typeof moveKeyOf === 'function') ? moveKeyOf(mv) : '';
  return CORE_PK_MV.get(sideKey) !== mk;
}

function hasUnsafeKeyDeep(val, seen){
  if(!val || typeof val !== 'object') return false;
  if(!seen) seen = new Set();
  if(seen.has(val)) return false;
  seen.add(val);
  const keys = Object.getOwnPropertyNames(val);
  for(let i = 0; i < keys.length; i++){
    const k = keys[i];
    if(typeof UNSAFE_MAP_KEYS !== 'undefined' && UNSAFE_MAP_KEYS ? UNSAFE_MAP_KEYS.has(k) : (k === '__proto__' || k === 'constructor' || k === 'prototype')) return true;
    if(hasUnsafeKeyDeep(val[k], seen)) return true;
  }
  return false;
}
function isSafeId(k){
  return typeof k === 'string' && k.length > 0 && !/\s/.test(k) &&
    (typeof isSafeMapKey === 'function' ? isSafeMapKey(k) : (k !== '__proto__' && k !== 'constructor' && k !== 'prototype'));
}

function getEffectiveData(){
  const remSet=new Set(PATCHES.removed||[]);
  return allGroups().map(g=>{
    const outLines=[];
    if(Array.isArray(g.lines)) g.lines.forEach(l=>{
      if(!l || typeof l !== 'object' || remSet.has(l.id)) return;
      const u=PATCHES.updated&&PATCHES.updated[l.id];
      const merged=u ? {...l, ...u} : {...l};
      delete merged.resetSrs;
      outLines.push(merged);
    });
    (PATCHES.added||[]).forEach(a=>{
      if(a.gid===g.id && !outLines.some(x=>x.id===a.id)){
        const clean={id:a.id, n:a.n, m:a.m, i:a.i||''};
        if(a.k!==undefined) clean.k=a.k;
        if(a.t) clean.t=a.t;
        if(a.p) clean.p=a.p;
        if(a.c) clean.c=a.c;
        outLines.push(clean);
      }
    });
    const outG={id:g.id, name:g.name, side:g.side, lines:outLines};
    if(g.k) outG.k=g.k;
    return outG;
  });
}

function computeBranchPoint(l){
  const peers=(l.peers||[]).filter(x=>x!==l);
  if(!peers.length || l.moves.length<=2) return 0;
  let maxC=0;
  peers.forEach(p=>{
    let k=0, lim=Math.min(l.moves.length, p.moves.length);
    while(k<lim && l.moves[k].from===p.moves[k].from && l.moves[k].to===p.moves[k].to && (l.moves[k].promo||'')===(p.moves[k].promo||'')) k++;
    if(k>maxC && k<l.moves.length) maxC=k;
  });
  if(maxC<2) return 0;
  let bp=maxC;
  const turnAt=ply=>(ply%2===0?'w':'b');
  if(turnAt(bp)===l.side && bp>0) bp--;
  let userLeft=0;
  for(let k=bp;k<l.moves.length;k++) if(turnAt(k)===l.side) userLeft++;
  if(userLeft<1 && bp>=2) bp-=2;
  return Math.max(0, bp);
}

function indexLineInto(idxMap, l){
  const map=idxMap[l.side];
  for(let k=0;k<l.moves.length;k++){
    const pk=l.keys[k], san=l.sans[k], mv=l.moves[k];
    let arr=map.get(pk);
    if(!arr){ arr=[]; map.set(pk,arr); }
    let entry=arr.find(e=>e.move.from===mv.from && e.move.to===mv.to && (e.move.promo||'')===(mv.promo||''));
    if(!entry){ entry={san, move:mv, lines:[]}; arr.push(entry); }
    entry.lines.push({l, nextPly:k+1});
  }
}

function rebuildRepertoire(){
  errors=[]; ALL=[];
  ALL_POS_INDEX={w:new Map(), b:new Map()};
  ACTIVE_POS_INDEX={w:new Map(), b:new Map()};
  POS_INDEX=ACTIVE_POS_INDEX;
  const srcGroups = DATA.concat(Array.isArray(PATCHES.groups) ? PATCHES.groups : []);
  RUNTIME_GROUPS = srcGroups.map(g => ({
    id: g.id,
    name: g.name,
    side: (g.side === 'b' ? 'b' : 'w'),
    k: g.k || '',
    lines: Array.isArray(g.lines) ? g.lines : [],
    ok: []
  }));
  const eff=getEffectiveData();
  const allG=RUNTIME_GROUPS;
  const addedSet=new Set((PATCHES.added||[]).map(x=>x.id));

  eff.forEach((eg, idx)=>{
    const g=allG[idx];
    g.ok=[];
    eg.lines.forEach(l=>{
      l.side=g.side; l.gid=g.id; l.group=g.name; l.peers=g.ok;
      l.k=(l.k!==undefined)?l.k:(g.k||'');
      l.custom=addedSet.has(l.id);
      const c=compile(l);
      if(c.err){ errors.push(c.err); return; }
      l.sans=c.sans; l.moves=c.moves; l.keys=c.keys;
      g.ok.push(l); ALL.push(l);
    });
  });

  ALL.forEach(l=>{
    l.bp = computeBranchPoint(l);
    if(l.t && typeof VALID_TIERS !== 'undefined' && !VALID_TIERS.has(l.t)) delete l.t;
    if(l.t){
      indexLineInto(ALL_POS_INDEX, l);
      if(isActiveLine(l)) indexLineInto(ACTIVE_POS_INDEX, l);
    }
  });
  // Lines without explicit tier (imports/AI patches) auto-tier strictly against active profile (or own group if inactive)
  ALL.forEach(l=>{
    if(l.t) return;
    if(l.k==='p'){ l.t='trap'; }
    else {
      const cf = isActiveLine(l)
        ? findCoreConflictRaw(l.side, l.keys, l.moves, l.id)
        : findCoreConflictRaw(l.side, l.keys, l.moves, l.id, {sameGidOnly: l.gid});
      l.t = cf ? 'alt' : 'core';
    }
    indexLineInto(ALL_POS_INDEX, l);
    if(isActiveLine(l)) indexLineInto(ACTIVE_POS_INDEX, l);
  });
  CORE_PK_MV = new Map();
  ALL.forEach(l=>{
    if(!isActiveLine(l) || tierOf(l) !== 'core' || l.k === 'p' || !Array.isArray(l.keys) || !Array.isArray(l.moves)) return;
    const want = l.side === 'w' ? 0 : 1;
    for(let k = want; k < l.moves.length; k += 2){
      const pk = l.keys[k];
      const mk = (typeof moveKeyOf === 'function') ? moveKeyOf(l.moves[k]) : '';
      if(pk && mk) CORE_PK_MV.set(l.side + '|' + pk, mk);
    }
  });

  const prevTab = TABS[S.tab];
  const prevWasDue = !!(prevTab && prevTab.isDueTab);
  const prevWasMix = !!(prevTab && TABS.length > 0 && S.tab === TABS.length - 1 && !prevTab.gid && !prevTab.isDueTab);
  const prevGid = (prevTab && prevTab.gid) ? prevTab.gid : null;
  const activeG = allG.filter(g=>S.activeGids.includes(g.id));
  const inactiveG = allG.filter(g=>!S.activeGids.includes(g.id));
  TABS=[{name:'🔥 Due Now',isDueTab:true,lines:ALL.filter(isActiveLine)}]
    .concat(activeG.map(g=>({name:(g.side==='w'?'♙ ':'♟ ')+g.name,lines:g.ok,gid:g.id})))
    .concat(inactiveG.map(g=>({name:(g.side==='w'?'♙ ':'♟ ')+g.name,lines:g.ok,gid:g.id,inactive:true})))
    .concat([{name:'🎲 Mix all',lines:ALL.filter(isActiveLine)}]);
  if(prevWasDue) S.tab = 0;
  else if(prevWasMix) S.tab = TABS.length - 1;
  else if(prevGid){
    const hitIdx = TABS.findIndex(t => t.gid === prevGid);
    S.tab = hitIdx >= 0 ? hitIdx : 0;
  } else if(S.tab >= TABS.length) S.tab = 0;

  const actLines = ALL.filter(isActiveLine);
  const st=$('status'), nT=actLines.filter(l=>l.k).length;
  if(errors.length){ st.className='err'; st.innerHTML=errors.slice(0,3).map(escHtml).join('<br>'); }
  else { st.className=''; st.textContent=actLines.length+' lines ✓'; st.title=currentProfile().name+': '+(actLines.length-nT)+' Sound · '+nT+' Tricks ('+ALL.length+' total)'; }

  const pc=patchCount();
  if($('patchBadge')){
    $('patchBadge').style.display = (!DISK_MODE && pc>0) ? 'inline' : 'none';
    $('patchBadge').textContent = pc>0 ? ('● '+pc+' local edit'+(pc>1?'s':'')) : '';
  }
  if(typeof migrateLineWmToPosErr==='function') migrateLineWmToPosErr();
  if(typeof refreshPgnExpScope==='function') refreshPgnExpScope();
  if(typeof S!=='undefined' && S){
    if(S.line && S.line.id){
      const freshLine = ALL.find(x => x.id === S.line.id);
      if(freshLine) S.line = freshLine;
    }
    if(S.spotCur && S.spotCur.line && S.spotCur.line.id){
      const freshSpot = ALL.find(x => x.id === S.spotCur.line.id);
      if(freshSpot) S.spotCur.line = freshSpot;
    }
  }
  if(typeof recomputeGameScan==='function') recomputeGameScan();
}

function tabIndexForGid(gid){
  const i = TABS.findIndex(t => t.gid === gid);
  return i >= 0 ? i : (TABS.length - 1);
}

// Checks conflict strictly against active profile's Core lines (or same gid if opts.sameGidOnly)
function findCoreConflictRaw(side, keys, moves, selfId, opts){
  const idx = (opts && opts.sameGidOnly) ? ALL_POS_INDEX[side] : ACTIVE_POS_INDEX[side];
  const excl = opts && opts.excludeIds;
  if(!idx) return null;
  let first = null;
  const hitMap = new Map();
  for(let k=(side==='w'?0:1); k<moves.length; k+=2){
    const arr=idx.get(keys[k]); if(!arr) continue;
    const mv=moves[k];
    for(const e of arr){
      if(e.move.from===mv.from && e.move.to===mv.to && (e.move.promo||'')===(mv.promo||'')) continue;
      const hits=e.lines.filter(x=>x.l.id!==selfId && !(excl && excl.has(x.l.id)) && tierOf(x.l)==='core' && x.l.k!=='p' &&
        (opts && opts.sameGidOnly ? x.l.gid===opts.sameGidOnly : isActiveLine(x.l)));
      if(hits.length){
        if(!first) first = {ply:k, san:e.san, line:hits[0].l};
        hits.forEach(h=>{ if(!hitMap.has(h.l.id)) hitMap.set(h.l.id, h.l); });
      }
    }
  }
  if(!first) return null;
  const lines = [...hitMap.values()];
  return { ply:first.ply, san:first.san, line:first.line, lines, lineIds:lines.map(l=>l.id) };
}
function findCoreConflict(l){ return l.keys ? findCoreConflictRaw(l.side, l.keys, l.moves, l.id) : null; }

function findActiveConflicts(){
  const conflicts=[], conflictGids=new Set();
  for(const side of ['w','b']){
    const seen=new Map();
    ALL.filter(l=>isActiveLine(l) && l.side===side && tierOf(l)==='core' && l.k!=='p').forEach(l=>{
      for(let ply=(side==='w'?0:1); ply<l.moves.length; ply+=2){
        const pk=l.keys[ply];
        const mk=l.moves[ply].from+'-'+l.moves[ply].to+(l.moves[ply].promo||'');
        if(seen.has(pk)){
          const prev=seen.get(pk);
          if(prev.mk!==mk){
            const key=pk+'|'+(prev.mk<mk?(prev.mk+'|'+mk):(mk+'|'+prev.mk));
            if(!conflicts.some(c=>c.key===key)){
              conflicts.push({key, side, ply, sanA:prev.san, sanB:l.sans[ply], a:prev.l, b:l});
              conflictGids.add(prev.l.gid); conflictGids.add(l.gid);
            }
          }
        } else {
          seen.set(pk, {mk, san:l.sans[ply], l});
        }
      }
    });
  }
  return {conflicts, conflictGids};
}

function setLineTier(l, t){
  if(t==='core' && l.k==='p'){
    alert('Traps/gambits cannot be promoted to Core.');
    return false;
  }
  if(t==='core'){
    const act=isActiveLine(l);
    const c=act ? findCoreConflict(l) : findCoreConflictRaw(l.side, l.keys, l.moves, l.id, {sameGidOnly: l.gid});
    if(c){
      const mv=Math.floor(c.ply/2)+1+(c.ply%2?'...':'.');
      alert('Can\'t make this Core: at '+mv+' your '+(act?'active ':'')+'Core line "'+c.line.group+' · '+c.line.n+'" plays '+c.san+', this one plays '+l.sans[c.ply]+'.\n\nOne position = one answer. Switch that line or disable its opening first.');
      return false;
    }
  }
  const baseT = l.t || (l.k==='p'?'trap':'core');
  if(t === baseT) delete PROFILE_TIERS[l.id];
  else PROFILE_TIERS[l.id] = t;
  const id=l.id;
  saveProfileTiers();
  rebuildRepertoire();
  if(typeof seedPosM === 'function') seedPosM();
  refreshDailySnap();
  const fresh=ALL.find(x=>x.id===id); if(fresh && S.line && S.line.id===id) S.line=fresh;
  buildTabs(); buildSel();
  return true;
}


const passType=l=>{
  const t=tierOf(l);
  if(t==='off') return false;
  if(S.filt==='all') return true;
  if(S.filt==='hard') return isHard(l);
  if(S.filt==='extra') return t==='extra'||t==='alt';
  return t===S.filt;
};
const passStruct = l => S.struct === 'all' || !!(l && l.p && typeof l.p.st === 'string' && l.p.st.trim() === S.struct);
function passSubtree(l){
  const sf = S.subtreeFilter;
  if(!sf || !sf.path || !sf.path.length) return true;
  if(sf.side && l.side !== sf.side) return false;
  if(!l.sans || l.sans.length < sf.path.length) return false;
  const norm = s => String(s || '').replace(/[+#!?]/g, '');
  for(let i = 0; i < sf.path.length; i++){
    if(norm(l.sans[i]) !== norm(sf.path[i])) return false;
  }
  return true;
}
function clearSubtreeFilter(){ S.subtreeFilter = null; }
function fmtSubtreeLabel(path){
  if(!path || !path.length) return '';
  const start = Math.max(0, path.length - 4);
  const parts = [];
  for(let i = start; i < path.length; i++){
    if(i % 2 === 0) parts.push((i/2 + 1) + '.' + path[i]);
    else if(i === start) parts.push((Math.floor(i/2) + 1) + '...' + path[i]);
    else parts.push(path[i]);
  }
  return (start > 0 ? '... ' : '') + parts.join(' ');
}
const passF=l=>passType(l)&&passStruct(l)&&passSubtree(l);

function rawTabLines(t){
  const tb=TABS[t];
  if(!tb) return ALL.filter(isActiveLine);
  if(tb.isDueTab){ const now=Date.now(); return ALL.filter(l=>isQueueLine(l)&&isDue(l,now)); }
  if(t===TABS.length-1) return ALL.filter(isQueueLine);
  return tb.lines;
}
function filtLines(t){
  const g=TABS[t]&&(TABS[t].isDueTab||t===TABS.length-1);
  return rawTabLines(t).filter(l=>(g?passStruct(l):(passType(l)&&passStruct(l)))&&passSubtree(l));
}
function tabLines(t){
  const L=filtLines(t);
  if(L.length) return L;
  if(S.subtreeFilter){
    if(TABS[t]&&TABS[t].isDueTab){
      if(S.struct!=='all'){
        const actStructSub=ALL.filter(l=>isQueueLine(l)&&passStruct(l)&&passSubtree(l));
        if(actStructSub.length) return actStructSub;
      }
      const actSub=ALL.filter(l=>isQueueLine(l)&&passSubtree(l));
      if(actSub.length) return actSub;
      const anySub=ALL.filter(l=>isActiveLine(l)&&tierOf(l)!=='off'&&passSubtree(l));
      if(anySub.length) return anySub;
    } else {
      const byTypeSub=rawTabLines(t).filter(l=>passType(l)&&passSubtree(l));
      if(byTypeSub.length) return byTypeSub;
      const anyTabSub=(TABS[t]?TABS[t].lines:ALL).filter(l=>tierOf(l)!=='off'&&passSubtree(l));
      if(anyTabSub.length) return anyTabSub;
    }
  }
  if(TABS[t]&&TABS[t].isDueTab){
    if(S.struct!=='all'){
      const actStruct=ALL.filter(l=>isQueueLine(l)&&passStruct(l));
      if(actStruct.length) return actStruct;
    }
    const act=ALL.filter(isQueueLine);
    if(act.length) return act;
    const actNotOff=ALL.filter(l=>isActiveLine(l)&&tierOf(l)!=='off');
    if(actNotOff.length) return actNotOff;
    const anyNotOff=ALL.filter(l=>tierOf(l)!=='off');
    return anyNotOff.length?anyNotOff:ALL;
  }
  const byType=rawTabLines(t).filter(passType);
  if(byType.length) return byType;
  const notOff=(TABS[t]?TABS[t].lines:ALL).filter(l=>tierOf(l)!=='off');
  return notOff.length?notOff:(TABS[t]?TABS[t].lines:ALL);
}


// ======================= AI SYNC & REPERTOIRE PACK EXPORT/IMPORT =======================
function activeGroupsForExport(full){
  const eff = getEffectiveData();
  if(full) return eff;
  const tb = TABS[S.tab];
  if(tb && tb.gid){ const hit = eff.find(g=>g.id===tb.gid); if(hit) return [hit]; }
  const act = eff.filter(g=>S.activeGids.includes(g.id));
  return act.length ? act : eff;
}

function buildAISpecText(){
  const gidList = allGroups().map(g=>`${g.id} (${g.name}, side=${g.side})`).join(', ');
  return [
    '# === INSTRUCTIONS & JSON PATCH SPEC FOR AI ===',
    '# You are auditing or expanding a chess opening repertoire for Opening Reps v39 ('+currentProfile().name+').',
    '# Follow every rule strictly:',
    '# 1. VALID GROUP IDs (gid) & PLAYER SIDE: ' + gidList,
    '# 2. NO SELF-BRANCHING: Within the same gid, from any board position where `side` is to move, all core sound lines (`k:""`, `t:"core"` or omitted) MUST play the exact same move. Opponent moves SHOULD branch across lines. Exceptions are ONLY allowed if marked `k:"g"` (gambit/risky), `k:"p"` (trap/blunder), `t:"alt"`, or `t:"extra"`.',
    '# 3. END ON USER MOVE: Every line `m` MUST end on `side`\'s move (odd ply count if side="w", even ply count if side="b").',
    '# 4. MOVE FORMAT (`m`): Standard ASCII SAN from move 1 (e.g. "1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 Bc5 5.Nb3"). Use capital O for castling (`O-O`, `O-O-O`), `=Q` for promotions, and NO `{comments}`, `(variations)`, `$n` NAGs, or Unicode piece icons.',
    '# 5. FIELD CODES:',
    '#    - `k`: `""` (sound, default) | `"g"` (gambit/risky) | `"p"` (trap/blunder)',
    '#    - `t`: `"core"` (daily SRS, default) | `"extra"` (optional depth) | `"trap"` (Blitz pool) | `"alt"` (conflicts with a core move)',
    '#    - `p` (4-box middlegame blueprint, optional but recommended):',
    '#      * `st`: structure tag (e.g. "Space Edge", "Opposite Castling", "Open Center", "French Chain", "Carlsbad", "IQP", "Symmetrical", "Dragon Structure", "Gambit Attack", "Punish Blunder")',
    '#      * `g`: Structure & Goal | `b`: Key Pawn Breaks | `r`: Piece Routes & Targets | `w`: Watch Out For',
    '#      * `a`: array of board overlays using ONLY these formats:',
    '#        - `"g:e2-e4"` = green arrow (pawn break)',
    '#        - `"b:g1-f3"` = blue arrow (piece route)',
    '#        - `"r:e4-e5"` = red arrow (threat / tactic)',
    '#        - `"r:d5"`    = red target circle on ONE square (never put two squares after `r:` without a dash)',
    '#    - `c`: optional per-move notes map `{"ply":"short note"}` (e.g. `{"10":"Break the pin immediately"}`).',
    '#    - `resetSrs` (boolean on `update` items): set `true` ONLY if you changed earlier moves and want a full wipe; set `false` for text edits or extending the end of a line (v19 auto-queues a guided mini-intro for new tail moves while keeping FSRS S/D).',
    '#',
    '# ACCEPTED OUTPUT FORMATS (reply with ONLY valid JSON — no prose outside JSON):',
    '# Option A — AI JSON Patch (paste into AI Sync -> Apply Patch):',
    '# {',
    '#   "add": [{"gid":"dr","id":"dr_new_line","n":"Yugoslav 9.Bc4","m":"1.e4 c5 ...","i":"Recap.","k":"","t":"core","p":{"st":"Opposite Castling","g":"Goal.","b":"Breaks.","r":"Routes.","w":"Watch.","a":["b:e5-c4","r:c2"]}}],',
    '#   "update": [{"id":"existing_line_id","n":"...","k":"","t":"core","m":"...","i":"...","p":{...},"resetSrs":false}],',
    '#   "remove": ["line_id_to_delete"]',
    '# }',
    '# Option B — Full Repertoire Pack (import via Share & Backup -> Import Pack):',
    '# { "type": "nara-repertoire-pack", "v": 15, "groups": [{ "id": "dr", "name": "Sicilian Dragon", "side": "b", "lines": [...] }] }',
  ].join('\n');
}

function buildAIBlurb(){
  const active = allGroups().filter(g=>S.activeGids.includes(g.id)).map(g=>`${g.id} (${g.name})`).join(', ');
  return [
    'You are helping expand/audit my chess opening repertoire for Opening Reps v39 ('+currentProfile().name+', offline FSRS trainer).',
    'Active openings: ' + active,
    '',
    buildAISpecText(),
    '',
    'I am attaching/pasting my current repertoire tab below (and possibly a game PGN where I got outplayed). Please audit gaps/weak spots and return ONLY a valid JSON Patch (Option A) or Repertoire Pack (Option B).',
  ].join('\n');
}

function buildCoachContextText(groups){
  const now = Date.now();
  const gidSet = new Set(groups.map(g=>g.id));
  const weak = [];
  const seenPk = new Set();
  const hardLines = [];
  groups.forEach(g=>{
    (g.lines||[]).forEach(l=>{
      const r = ST[l.id];
      if(r && ((r.D||5) >= 6.0 || (r.lapses||0) >= 2)){
        hardLines.push({ id:l.id, n:l.n, st:r.state||'learning', D:+(r.D||5).toFixed(1), lapses:r.lapses||0 });
      }
      const c = compile({...l, side:g.side});
      if(c.err) return;
      const wt = g.side === 'w' ? 0 : 1;
      for(let p=wt; p<c.moves.length; p+=2){
        const pk = c.keys[p];
        if(!pk || seenPk.has(pk)) continue;
        if(!isSafeMapKey(pk) || !hasOwn(POS_ERR, pk)) continue;
        const st = posErrStatus(POS_ERR[pk], now);
        if(st && st.tier !== 'fixed'){
          seenPk.add(pk);
          const ent = POS_ERR[pk];
          const topBad = (ent && isPlainObj(ent.moves))
            ? Object.entries(ent.moves)
                .filter(([k,v])=>isSafeMapKey(k) && isPlainObj(v) && typeof v.cnt === 'number' && Number.isFinite(v.cnt) && v.cnt > 0)
                .sort((a,b)=>(b[1].cnt||0)-(a[1].cnt||0))[0] || null
            : null;
          const mv = (Math.floor(p/2)+1) + (p%2?'...':'.') + c.sans[p];
          weak.push({ w:st.weight, txt:'- ['+g.id+'] '+mv+(topBad?(' vs played '+topBad[0]+' ('+topBad[1].cnt+'x)'):(' ('+st.cnt+'x)'))+' · "'+l.n+'"' });
        }
      }
    });
  });
  weak.sort((a,b)=>b.w-a.w);
  hardLines.sort((a,b)=>(b.D-a.D)||(b.lapses-a.lapses));
  const gaps = [];
  if(GAME_SCAN && GAME_SCAN.gaps){
    [...GAME_SCAN.gaps.values()]
      .filter(gp=>gp && gidSet.has(gp.gid) && !GAP_SKIP.has(gp.key))
      .sort((a,b)=>((b.pain||0)-(a.pain||0))||(b.count-a.count)||(a.gapPly-b.gapPly))
      .slice(0, 8)
      .forEach(gp=>{
        const last = gp.gapPly>0 ? plyLabel(gp.gapPly-1, gp.oppMove || gp.prefix[gp.gapPly-1]) : 'start';
        const reps = Object.entries(gp.replies||{}).sort((a,b)=>b[1]-a[1]).slice(0,3).map(([m,c])=>m+'('+c+'x)').join(', ');
        const scoreTxt = gp.scoreN ? (' ['+Math.round(100*gp.scored/gp.scoreN)+'%/'+gp.scoreN+']') : '';
        gaps.push('- '+gp.count+'x after '+last+scoreTxt+(reps?' (you: '+reps+')':'')+' · '+formatMovesStr(gp.prefix));
      });
  }
  const lapses = [];
  const lapseMap = GAME_SCAN && (GAME_SCAN.lapses || GAME_SCAN.errs);
  if(lapseMap){
    [...lapseMap.values()]
      .filter(e=>e && !e.resolved && gidSet.has(e.gid || (e.line && e.line.gid)))
      .sort((a,b)=>(b.count-a.count)||(a.k-b.k))
      .slice(0, 6)
      .forEach(e=>{
        const bookStr = Array.isArray(e.book) ? e.book.join('/') : '';
        const played = isPlainObj(e.played) ? Object.entries(e.played).filter(([m])=>isSafeMapKey(m)).sort((a,b)=>(b[1]||0)-(a[1]||0)).slice(0,3).map(([m,c])=>m+'('+c+'x)').join(', ') : '';
        const scoreTxt = e.scoreN ? (' ['+Math.round(100*e.scored/e.scoreN)+'%/'+e.scoreN+']') : '';
        const gid = e.gid || (e.line && e.line.gid) || '?';
        lapses.push('- ['+gid+'] '+e.count+'x at '+plyLabel(e.k, bookStr)+scoreTxt+(played?' (played '+played+')':'')+(e.line?' · "'+e.line.n+'"':''));
      });
  }
  if(!weak.length && !hardLines.length && !gaps.length && !lapses.length) return '';
  const out = ['', '# === COACH CONTEXT (WEAK SPOTS & GAME GAPS) ==='];
  if(weak.length){
    out.push('# Top unresolved weak positions:');
    weak.slice(0, 8).forEach(x=>out.push(x.txt));
  }
  if(hardLines.length){
    out.push('# Hardest lines (high FSRS D / lapses):');
    hardLines.slice(0, 5).forEach(h=>out.push('- '+h.id+' | "'+h.n+'" | '+h.st+', D='+h.D+', lapses='+h.lapses));
  }
  if(lapses.length){
    out.push('# Recent From Games live recall lapses:');
    lapses.forEach(l=>out.push(l));
  }
  if(gaps.length){
    out.push('# Recent From Games opponent sidelines:');
    gaps.forEach(g=>out.push(g));
  }
  return out.join('\n');
}
function exportTextForAI(full, includeBp, includeCoach){
  const groups = activeGroupsForExport(full);
  let out = [
    '# Opening Reps v39 ('+currentProfile().name+') — Repertoire Export (' + (full ? 'FULL' : (groups.length===1 ? groups[0].name : (currentProfile().name+' Active'))) + ')',
    '#',
    buildAISpecText(),
    '#',
    '# === CURRENT REPERTOIRE LINES (' + (includeBp ? 'id | kind | tier | name | moves + recap/blueprint' : 'id | kind | tier | name | moves') + ') ==='
  ];
  groups.forEach(g=>{
    out.push(`\n## [${g.id}] ${g.name} (side: ${g.side})`);
    g.lines.forEach(l=>{
      const k = l.k==='g'?'gambit':(l.k==='p'?'trap':'sound');
      const t = tierOf(l);
      const note = NOTES[l.id] ? '  // user_note: '+NOTES[l.id].replace(/\s+/g,' ') : '';
      out.push(`${l.id} | ${k} | ${t} | ${l.n} | ${l.m}${note}`);
      if(includeBp){
        if(l.i) out.push(`  i: ${l.i}`);
        if(l.p) out.push(`  p: ${JSON.stringify(l.p)}`);
      }
    });
  });
  if(includeCoach){
    const ctx = buildCoachContextText(groups);
    if(ctx) out.push(ctx);
  }
  return out.join('\n');
}

function buildProfilePack(){
  const eff = getEffectiveData();
  const groups = eff.filter(g => S.activeGids.includes(g.id));
  return {
    type: 'nara-repertoire-pack',
    v: 15,
    scope: currentProfile().id,
    exported: new Date().toISOString(),
    groups: groups.map(g=>({
      id: g.id, name: g.name, side: g.side, ...(g.k?{k:g.k}:{}),
      lines: g.lines.map(l=>({
        id: l.id, n: l.n, m: l.m, i: l.i||'', ...(l.k?{k:l.k}:{}), ...(l.t?{t:l.t}:{}), ...(l.p?{p:l.p}:{}), ...(l.c?{c:l.c}:{})
      }))
    }))
  };
}
function buildRepertoirePack(full){
  const groups = activeGroupsForExport(full);
  return {
    type: 'nara-repertoire-pack',
    v: 15,
    scope: full ? 'full' : (groups.length===1 ? groups[0].id : currentProfile().id),
    exported: new Date().toISOString(),
    groups: groups.map(g=>({
      id: g.id, name: g.name, side: g.side, ...(g.k?{k:g.k}:{}),
      lines: g.lines.map(l=>({
        id: l.id, n: l.n, m: l.m, i: l.i||'', ...(l.k?{k:l.k}:{}), ...(l.t?{t:l.t}:{}), ...(l.p?{p:l.p}:{}), ...(l.c?{c:l.c}:{})
      }))
    }))
  };
}

async function importRepertoirePack(raw){
  const obj = JSON.parse(raw);
  if(!obj || typeof obj !== 'object') throw new Error('Not a valid Repertoire Pack (.json). For SRS backups use "Import Progress .json".');
  const groups = Array.isArray(obj) ? obj : (obj.type==='nara-repertoire-pack' && Array.isArray(obj.groups) ? obj.groups : null);
  if(!groups) throw new Error('Not a valid Repertoire Pack (.json). For SRS backups use "Import Progress .json".');
  let incomingLines = 0;
  const validGids = new Set(allGroups().map(g=>g.id));
  const newGroups = [];
  const validTiers = new Set(['core','extra','trap','alt']);
  const validKinds = new Set(['','g','p']);
  const seenPackGids = new Set();
  const seenPackLineIds = new Set();
  groups.forEach(g=>{
    if(!g || typeof g !== 'object' || Array.isArray(g) || hasUnsafeKeyDeep(g) || !isSafeId(g.id)) throw new Error('Missing or invalid group id');
    if(seenPackGids.has(g.id)) throw new Error('Duplicate group id in pack: '+g.id);
    seenPackGids.add(g.id);
    if(!validGids.has(g.id)){
      if(typeof g.name==='string' && g.name.trim() && (g.side==='w'||g.side==='b')){
        if(g.k!==undefined && !validKinds.has(g.k)) throw new Error('Invalid group kind k="'+g.k+'" for: '+g.id);
        const ng = {id:g.id, name:g.name, side:g.side, ...(g.k?{k:g.k}:{}), lines:[]};
        newGroups.push(ng);
        validGids.add(g.id);
      } else throw new Error('Unknown group id: '+g.id);
    }
    if(g.lines!==undefined && !Array.isArray(g.lines)) throw new Error('Invalid lines array in group: '+g.id);
    (g.lines||[]).forEach(l=>{
      if(!l || typeof l !== 'object' || Array.isArray(l) || hasUnsafeKeyDeep(l)) throw new Error('Invalid line entry in group: '+g.id);
      if(!isSafeId(l.id)) throw new Error('Missing or invalid line id in group: '+g.id);
      if(seenPackLineIds.has(l.id)) throw new Error('Duplicate line id in pack: '+l.id);
      seenPackLineIds.add(l.id);
      if(typeof l.n !== 'string' || !l.n.trim()) throw new Error('Missing line name (n) for: '+l.id);
      if(typeof l.m !== 'string' || !l.m.trim()) throw new Error('Missing line moves (m) for: '+l.id);
      if(l.k!==undefined && !validKinds.has(l.k)) throw new Error('Invalid kind k="'+l.k+'" for: '+l.id);
      if(l.t!==undefined && !validTiers.has(l.t)) throw new Error('Invalid tier t="'+l.t+'" for: '+l.id);
      if(l.k==='p' && l.t==='core') throw new Error('Trap/blunder line (k="p") cannot have tier t="core" for: '+l.id);
      if(l.i!==undefined && typeof l.i!=='string') throw new Error('Invalid note (i) (must be a string) for: '+l.id);
      if(l.p!==undefined){
        if(!l.p || typeof l.p !== 'object' || Array.isArray(l.p) || hasUnsafeKeyDeep(l.p)) throw new Error('Invalid plan object (p) for: '+l.id);
        ['st','g','b','r','w'].forEach(fk=>{
          if(l.p[fk]!==undefined && typeof l.p[fk]!=='string') throw new Error('Invalid plan field p.'+fk+' (must be a string) for: '+l.id);
        });
        if(l.p.a!==undefined){
          if(!Array.isArray(l.p.a)) throw new Error('Invalid plan overlays (p.a must be an array) for: '+l.id);
          l.p.a.forEach(tok=>{
            if(typeof tok!=='string' || !OVERLAY_RE.test(tok)) throw new Error('Invalid overlay token "'+tok+'" in p.a for: '+l.id);
          });
        }
      }
      if(l.c!==undefined && (!l.c || typeof l.c !== 'object' || Array.isArray(l.c) || hasUnsafeKeyDeep(l.c) || !Object.values(l.c).every(v => typeof v === 'string'))) throw new Error('Invalid comments object (c) for: '+l.id);
      const c=compile(l);
      if(c.err) throw new Error('Illegal move in pack: '+c.err);
      incomingLines++;
    });
  });
  const scopeLabel = groups.length===1 ? `${groups[0].name} (${incomingLines} lines)` : `${groups.length} groups (${incomingLines} lines)`;
  const doMerge = confirm(`Import Repertoire Pack: ${scopeLabel}\n\nOK = MERGE (add new lines & update changed ones; keeps your SRS)\nCancel = REPLACE all lines in the imported group(s)?`);
  if(!doMerge && !confirm(`Confirm REPLACE all existing lines in ${scopeLabel}?`)) return false;

  if(newGroups.length){
    PATCHES.groups = PATCHES.groups||[];
    newGroups.forEach(ng=>{
      if(!PATCHES.groups.some(x=>x.id===ng.id)) PATCHES.groups.push(ng);
      if(!S.activeGids.includes(ng.id)) S.activeGids.push(ng.id);
    });
    savePrefs();
  }
  const eff = getEffectiveData();
  const byId = new Map();
  eff.forEach(g=>g.lines.forEach(l=>byId.set(l.id, {g, l})));
  const baseById = new Map();
  DATA.forEach(g=>g.lines.forEach(l=>baseById.set(l.id, {g, l})));
  const allIncIds = new Set();
  groups.forEach(ig=>(ig.lines||[]).forEach(l=>allIncIds.add(l.id)));
  let added=0, updated=0, removed=0, tierCh=false;

  groups.forEach(ig=>{
    const curG = eff.find(g=>g.id===ig.id);
    if(!doMerge && curG){
      curG.lines.forEach(cl=>{
        if(!allIncIds.has(cl.id)){
          PATCHES.added = PATCHES.added.filter(x=>x.id!==cl.id);
          delete PATCHES.updated[cl.id];
          if(PROFILE_TIERS[cl.id]){ delete PROFILE_TIERS[cl.id]; tierCh=true; }
          if(!PATCHES.removed.includes(cl.id)) PATCHES.removed.push(cl.id);
          removed++;
        }
      });
    }
    (ig.lines||[]).forEach(il=>{
      const safeIl = {id:il.id, n:il.n, m:il.m, i:typeof il.i==='string'?il.i:''};
      if(il.k!==undefined) safeIl.k=il.k;
      if(il.t!==undefined) safeIl.t=il.t;
      if(il.p!==undefined) safeIl.p=il.p;
      if(il.c!==undefined) safeIl.c=il.c;
      const exEntry = byId.get(il.id);
      if(!exEntry){
        const baseHit = baseById.get(il.id);
        if(baseHit && baseHit.g.id === ig.id){
          PATCHES.removed = PATCHES.removed.filter(id=>id!==il.id);
          PATCHES.added = PATCHES.added.filter(x=>x.id!==il.id);
          PATCHES.updated[il.id] = Object.assign({}, PATCHES.updated[il.id]||{}, safeIl);
        } else if(baseHit){
          delete PATCHES.updated[il.id];
          if(!PATCHES.removed.includes(il.id)) PATCHES.removed.push(il.id);
          PATCHES.added = PATCHES.added.filter(x=>x.id!==il.id);
          PATCHES.added.push({gid:ig.id, ...safeIl});
        } else {
          PATCHES.removed = PATCHES.removed.filter(id=>id!==il.id);
          PATCHES.added = PATCHES.added.filter(x=>x.id!==il.id);
          PATCHES.added.push({gid:ig.id, ...safeIl});
        }
        added++;
      } else {
        const ex = exEntry.l;
        const movedGroup = exEntry.g.id !== ig.id;
        if(movedGroup || ex.m!==safeIl.m || ex.n!==safeIl.n || (ex.i||'')!==(safeIl.i||'') || (ex.k||'')!==(safeIl.k||'') || (ex.t||'')!==(safeIl.t||'') || canonicalJson(ex.p||{})!==canonicalJson(safeIl.p||{}) || canonicalJson(ex.c||{})!==canonicalJson(safeIl.c||{})){
          if(safeIl.m && ex.m !== safeIl.m) syncSrsOnLineMoveChange(il.id, ex.m, safeIl.m, false);
          if(safeIl.t && PROFILE_TIERS[il.id]){ delete PROFILE_TIERS[il.id]; tierCh=true; }
          const baseHit = baseById.get(il.id);
          if(movedGroup){
            if(baseHit && baseHit.g.id === ig.id){
              PATCHES.removed = PATCHES.removed.filter(id=>id!==il.id);
              PATCHES.added = PATCHES.added.filter(x=>x.id!==il.id);
              PATCHES.updated[il.id] = Object.assign({}, PATCHES.updated[il.id]||{}, safeIl);
            } else if(baseHit){
              delete PATCHES.updated[il.id];
              if(!PATCHES.removed.includes(il.id)) PATCHES.removed.push(il.id);
              PATCHES.added = PATCHES.added.filter(x=>x.id!==il.id);
              PATCHES.added.push({gid:ig.id, ...safeIl});
            } else {
              const inAdd = PATCHES.added.find(x=>x.id===il.id);
              if(inAdd) Object.assign(inAdd, {gid:ig.id, ...safeIl});
              else PATCHES.added.push({gid:ig.id, ...safeIl});
            }
          } else {
            const inAdd = PATCHES.added.find(x=>x.id===il.id);
            if(inAdd) Object.assign(inAdd, {gid:ig.id, ...safeIl});
            else PATCHES.updated[il.id] = Object.assign({}, PATCHES.updated[il.id]||{}, safeIl);
          }
          updated++;
        }
      }
    });
  });

  if(tierCh) saveProfileTiers();
  reconcilePatchesAgainstData(); savePatches(); rebuildRepertoire(); refreshDailySnap();
  const savedDisk = await persistRepertoireToDisk();
  if(typeof refreshPgnGrp==='function') refreshPgnGrp();
  renderActiveMixChips();
  buildTabs(); buildStructSel(); buildSel();
  const packAudit = groups.reduce((acc,ig)=>{ const g=getEffectiveData().find(x=>x.id===ig.id); return g ? acc.concat(auditGroupLines(g.id,g.side,g.lines)) : acc; }, []);
  setMsg(`✅ Pack imported (+${added} / ~${updated} / -${removed})`+(packAudit.length?` · ⚠️ ${packAudit.length} audit note(s) — check Share & Sync`:'')+(savedDisk?' · Saved to repertoire.js!':''), packAudit.length?'info':'ok');
  startLine(true);
  return true;
}

let PENDING_AI_PATCH = null;
function validateAIPatch(raw){
  let s=(typeof raw==='string'?raw:'').trim();
  s=s.replace(/^```(?:json)?\s*/i,'').replace(/\s*```$/,'').trim();
  let obj=JSON.parse(s);
  if(!obj || typeof obj !== 'object') return {patch:{add:[],update:[],remove:[]}, errs:['Patch must be a JSON object or array.'], warns:[]};
  if(hasUnsafeKeyDeep(obj)) return {patch:{add:[],update:[],remove:[]}, errs:['Patch contains unsafe key (__proto__/constructor/prototype).'], warns:[]};
  if(Array.isArray(obj)) obj={add:obj, update:[], remove:[]};
  const errs=[], warns=[];
  if(obj.add!==undefined && !Array.isArray(obj.add)) errs.push('Field "add" must be an array.');
  if(obj.update!==undefined && !Array.isArray(obj.update)) errs.push('Field "update" must be an array.');
  if(obj.remove!==undefined && !Array.isArray(obj.remove)) errs.push('Field "remove" must be an array.');
  const add=Array.isArray(obj.add)?obj.add:[];
  const update=Array.isArray(obj.update)?obj.update:[];
  const remove=Array.isArray(obj.remove)?obj.remove:[];
  const validGids=new Set(allGroups().map(g=>g.id));
  const eff=getEffectiveData();
  const byId=new Map();
  eff.forEach(g=>g.lines.forEach(l=>byId.set(l.id, {g,l})));

  const checkPlanObj = (p, label) => {
    if(p === undefined) return;
    if(!p || typeof p !== 'object' || Array.isArray(p)){ errs.push(`${label}: invalid plan object (p)`); return; }
    if(hasUnsafeKeyDeep(p)){ errs.push(`${label}: unsafe key in plan object (p)`); return; }
    ['st','g','b','r','w'].forEach(fk=>{
      if(p[fk]!==undefined && typeof p[fk]!=='string') errs.push(`${label}: p.${fk} must be a string`);
    });
    if(p.a === undefined) return;
    if(!Array.isArray(p.a)){ errs.push(`${label}: p.a must be an array of overlay tokens`); return; }
    p.a.forEach((tok, ti)=>{
      if(typeof tok !== 'string' || !OVERLAY_RE.test(tok)){
        errs.push(`${label}: invalid p.a[${ti}] overlay token "${String(tok)}" (use g:a1-a2, b:a1-a2, r:a1-a2, or r:d5)`);
      }
    });
  };
  const checkCommentsObj = (c, label) => {
    if(c === undefined) return;
    if(!c || typeof c !== 'object' || Array.isArray(c)){ errs.push(`${label}: invalid comments object (c)`); return; }
    if(hasUnsafeKeyDeep(c)){ errs.push(`${label}: unsafe key in comments object (c)`); return; }
    if(!Object.values(c).every(v => typeof v === 'string')) errs.push(`${label}: all values in comments object (c) must be strings`);
  };

  const remSet = new Set();
  remove.forEach((id,idx)=>{
    if(!isSafeId(id)) errs.push(`Remove #${idx+1}: invalid id "${String(id)}" (must be a non-empty safe string without whitespace).`);
    else {
      if(remSet.has(id)) warns.push(`Remove "${id}": duplicate entry (ignored).`);
      remSet.add(id);
      if(!byId.has(id)) warns.push(`Remove "${id}": not found (ignored).`);
    }
  });

  const excludeIds = new Set([
    ...remSet,
    ...update.filter(u => u && typeof u==='object' && isSafeId(u.id) && ((u.t && u.t !== 'core') || u.k === 'p' || (typeof u.m==='string' && u.m.trim()))).map(u => u.id),
    ...add.filter(a=>a && typeof a==='object' && isSafeId(a.id)).map(a=>a.id)
  ]);
  const batchIdx = {w:new Map(), b:new Map()};
  const swapBatchIdx = {w:new Map(), b:new Map()};
  const checkConflictIdx = (idxMap, side, gid, selfId, c) => {
    const map = idxMap[side];
    const inAct = S.activeGids.includes(gid);
    let first = null;
    const hitIds = [];
    for(let k=(side==='w'?0:1); k<c.moves.length; k+=2){
      const arr = map.get(c.keys[k]); if(!arr) continue;
      const mv = c.moves[k];
      for(const e of arr){
        if(e.id===selfId) continue;
        if(inAct ? !S.activeGids.includes(e.gid) : e.gid!==gid) continue;
        if(e.move.from===mv.from && e.move.to===mv.to && (e.move.promo||'')===(mv.promo||'')) continue;
        if(!first) first = { ply:k, san:e.san, line:{id:e.id, n:e.n} };
        if(!hitIds.includes(e.id)) hitIds.push(e.id);
      }
    }
    return first ? { ...first, lineIds:hitIds } : null;
  };
  const checkBatchConflict = (side, gid, selfId, c) => checkConflictIdx(batchIdx, side, gid, selfId, c);
  const addToConflictIdx = (idxMap, side, gid, id, n, c) => {
    const map = idxMap[side];
    for(let k=(side==='w'?0:1); k<c.moves.length; k+=2){
      let arr = map.get(c.keys[k]);
      if(!arr){ arr=[]; map.set(c.keys[k], arr); }
      arr.push({gid, id, n, move:c.moves[k], san:c.sans[k]});
    }
  };
  const addToBatchIdx = (side, gid, id, n, c) => addToConflictIdx(batchIdx, side, gid, id, n, c);
  const recordSwapConflict = (item, label, side, gid, id, c, cf) => {
    item._conflict = { ply: cf.ply, newSan: c.sans[cf.ply], oldSan: cf.san, lineId: cf.line.id, lineName: cf.line.n, lineIds: cf.lineIds, count: cf.lineIds.length };
    item._res = 'alt';
    const bcf = checkConflictIdx(swapBatchIdx, side, gid, id, c);
    if(bcf){
      const mv = Math.floor(bcf.ply/2)+1+(bcf.ply%2?'...':'.');
      item._conflict.batchConflict = { ply: bcf.ply, newSan: c.sans[bcf.ply], oldSan: bcf.san, lineId: bcf.line.id, lineName: bcf.line.n, lineIds: bcf.lineIds };
      warns.push(`Intra-batch Core conflict: "${label}" (${mv}${c.sans[bcf.ply]}) also conflicts with "${bcf.line.n}" (${mv}${bcf.san}) — if both are swapped to Core, only one can stay Core (the later item will remain Alt).`);
    }
    addToConflictIdx(swapBatchIdx, side, gid, id, label, c);
  };
  const seenUpdIds = new Set();
  update.forEach((u,idx)=>{
    if(!u || typeof u !== 'object' || Array.isArray(u)){ errs.push(`Update #${idx+1}: invalid entry`); return; }
    if(hasUnsafeKeyDeep(u)){ errs.push(`Update #${idx+1}: unsafe key (__proto__/constructor/prototype)`); return; }
    if(!isSafeId(u.id) || !byId.has(u.id)) errs.push(`Update #${idx+1}: unknown id "${String(u.id)}"`);
    else {
      if(seenUpdIds.has(u.id)) errs.push(`Update #${idx+1}: duplicate id "${u.id}"`);
      seenUpdIds.add(u.id);
      if(remSet.has(u.id)) errs.push(`Update #${idx+1}: id "${u.id}" also appears in remove`);
      if(u.n!==undefined && (typeof u.n!=='string' || !u.n.trim())) errs.push(`Update #${idx+1}: invalid name (n) (must be a non-empty string)`);
      if(u.m!==undefined && (typeof u.m!=='string' || !u.m.trim())) errs.push(`Update #${idx+1}: invalid moves (m) (must be a non-empty string)`);
      if(u.i!==undefined && typeof u.i!=='string') errs.push(`Update #${idx+1}: invalid note (i) (must be a string)`);
      if(u.k!==undefined && !['','g','p'].includes(u.k)) errs.push(`Update #${idx+1}: invalid kind k="${String(u.k)}" (use "", "g", or "p")`);
      if(u.t!==undefined && !['core','extra','trap','alt'].includes(u.t)) errs.push(`Update #${idx+1}: invalid tier t="${String(u.t)}" (use core, extra, trap, alt)`);
      checkPlanObj(u.p, `Update #${idx+1}`);
      checkCommentsObj(u.c, `Update #${idx+1}`);
      const entry = byId.get(u.id);
      const merged = {...entry.l, ...u};
      if(u.t==='core' && merged.k==='p') errs.push(`Update #${idx+1}: trap/blunder line (k="p") cannot have tier t="core"`);
      else if(u.k==='p' && u.t===undefined){ u.t = 'trap'; merged.t = 'trap'; }
      delete u._conflict; delete u._res;
      if((u.m || u.t || u.k !== undefined) && typeof merged.m === 'string' && merged.m.trim()){
        const c=compile(merged);
        if(c.err){ if(typeof u.m==='string' && u.m.trim()) errs.push('Illegal move: '+c.err); }
        else {
          const baseTier = (typeof PROFILE_TIERS !== 'undefined' && PROFILE_TIERS && isSafeMapKey(u.id) && hasOwn(PROFILE_TIERS, u.id) && PROFILE_TIERS[u.id])
            ? PROFILE_TIERS[u.id]
            : (entry.l.t || (merged.k==='p'?'trap':'core'));
          const effT = (u.t !== undefined) ? u.t : (u.k === 'p' ? 'trap' : baseTier);
          if(effT==='core' && merged.k!=='p'){
            const g = entry.g;
            const cf = (S.activeGids.includes(g.id)
              ? findCoreConflictRaw(g.side, c.keys, c.moves, u.id, {excludeIds})
              : findCoreConflictRaw(g.side, c.keys, c.moves, u.id, {sameGidOnly:g.id, excludeIds}))
              || checkBatchConflict(g.side, g.id, u.id, c);
            if(cf){
              warns.push(`Core conflict on update "${merged.n}": plays ${c.sans[cf.ply]} where Core line "${cf.line.n}" plays ${cf.san}.`);
              recordSwapConflict(u, merged.n, g.side, g.id, u.id, c, cf);
            } else {
              addToBatchIdx(g.side, g.id, u.id, merged.n, c);
            }
          }
        }
      }
    }
  });
  const seenAddIds = new Set();
  add.forEach((a,idx)=>{
    if(!a || typeof a !== 'object' || Array.isArray(a)){ errs.push(`Add #${idx+1}: invalid entry`); return; }
    if(hasUnsafeKeyDeep(a)){ errs.push(`Add #${idx+1}: unsafe key (__proto__/constructor/prototype)`); return; }
    if(!a.gid || typeof a.gid !== 'string' || !validGids.has(a.gid)) errs.push(`Add #${idx+1}: invalid gid "${String(a.gid)}" (valid: ${[...validGids].join(', ')})`);
    const hasName = typeof a.n === 'string' && a.n.trim().length > 0;
    const hasMoves = typeof a.m === 'string' && a.m.trim().length > 0;
    if(!hasName || !hasMoves) errs.push(`Add #${idx+1}: missing or invalid name (n) or moves (m)`);
    if(a.i!==undefined && typeof a.i!=='string') errs.push(`Add #${idx+1}: invalid note (i) (must be a string)`);
    if(a.k!==undefined && !['','g','p'].includes(a.k)) errs.push(`Add #${idx+1}: invalid kind k="${String(a.k)}" (use "", "g", or "p")`);
    if(a.t!==undefined && !['core','extra','trap','alt'].includes(a.t)) errs.push(`Add #${idx+1}: invalid tier t="${String(a.t)}" (use core, extra, trap, alt)`);
    if(a.t==='core' && a.k==='p') errs.push(`Add #${idx+1}: trap/blunder line (k="p") cannot have tier t="core"`);
    if(a.id===undefined) a.id = (validGids.has(a.gid)?a.gid:'cust')+'_ai_'+Date.now()+'_'+idx;
    else if(!isSafeId(a.id)) errs.push(`Add #${idx+1}: invalid id "${String(a.id)}" (must be a non-empty safe string without whitespace)`);
    else {
      if(seenAddIds.has(a.id)) errs.push(`Add #${idx+1}: duplicate id "${a.id}"`);
      seenAddIds.add(a.id);
      if(remSet.has(a.id)) errs.push(`Add #${idx+1}: id "${a.id}" also appears in remove`);
      else if(seenUpdIds.has(a.id)) errs.push(`Add #${idx+1}: id "${a.id}" also appears in update`);
      else if(byId.has(a.id)) warns.push(`Add "${a.id}" already exists — will overwrite it.`);
    }
    checkPlanObj(a.p, `Add #${idx+1}`);
    checkCommentsObj(a.c, `Add #${idx+1}`);
    if(hasMoves){ const c=compile(a); if(c.err) errs.push('Illegal move: '+c.err);
      else {
        const g=allGroups().find(x=>x.id===a.gid);
        delete a._conflict; delete a._res;
        if(g && (a.t===undefined || a.t==='core') && a.k!=='p' && isSafeId(a.id)){
          const cf = (S.activeGids.includes(g.id)
            ? findCoreConflictRaw(g.side, c.keys, c.moves, a.id, {excludeIds})
            : findCoreConflictRaw(g.side, c.keys, c.moves, a.id, {sameGidOnly:g.id, excludeIds}))
            || checkBatchConflict(g.side, g.id, a.id, c);
          if(cf){
            const msg = cf.lineIds.length > 1
              ? `Core conflict: "${a.n}" plays ${c.sans[cf.ply]} where ${cf.lineIds.length} Core lines (e.g. "${cf.line.n}") play ${cf.san} — pick resolution below.`
              : `Core conflict: "${a.n}" plays ${c.sans[cf.ply]} where Core line "${cf.line.n}" plays ${cf.san} — pick resolution below.`;
            warns.push(msg);
            recordSwapConflict(a, a.n, g.side, g.id, a.id, c, cf);
          } else {
            addToBatchIdx(g.side, g.id, a.id, a.n, c);
          }
        }
      }
    }
  });

  if(!errs.length){
    const touchedGids=new Set();
    const sim=eff.map(g=>({...g, lines:g.lines.map(l=>({...l}))}));
    const remSet=new Set(remove);
    sim.forEach(g=>{
      const before=g.lines.length;
      g.lines=g.lines.filter(l=>!remSet.has(l.id));
      if(g.lines.length!==before) touchedGids.add(g.id);
    });
    update.forEach(u=>{
      sim.forEach(g=>{
        const hit=g.lines.find(l=>l.id===u.id);
        if(hit){ Object.assign(hit,u); touchedGids.add(g.id); }
      });
    });
    add.forEach(a=>{
      const g=sim.find(x=>x.id===a.gid);
      if(g){
        g.lines=g.lines.filter(l=>l.id!==a.id);
        g.lines.push(a);
        touchedGids.add(g.id);
      }
    });
    sim.forEach(g=>{
      if(touchedGids.has(g.id)) warns.push(...auditGroupLines(g.id, g.side, g.lines));
    });
  }
  return {patch:{add,update,remove}, errs, warns};
}


// ======================= REPERTOIRE AUDIT & BACKUP =======================
function findAuditEntries(groups){
  const items = [];
  const liveByGid = new Map(allGroups().map(x => [x.id, x]));
  groups.forEach(g=>{
    const liveG = liveByGid.get(g.id) || g;
    const lines = liveG.ok || liveG.lines || [];
    const seenPos = new Map();
    lines.forEach(l=>{
      const hasCompiled = !!(l.moves && l.keys && l.sans);
      const c = hasCompiled ? { moves:l.moves, keys:l.keys, sans:l.sans } : compile({...l, side:liveG.side});
      if(c.err) return;
      const endSide = (c.moves.length % 2 === 1) ? 'w' : 'b';
      if(endSide !== liveG.side){
        items.push({ gid:liveG.id, group:liveG.name, line:l, ply:c.moves.length, text:`[${liveG.name}] "${l.n}" ends on opponent's move (${c.moves.length} plies)` });
      }
      if(tierOf(l) !== 'core' || l.k === 'p') return;
      for(let ply=0; ply<c.moves.length; ply++){
        const turn = (ply % 2 === 0) ? 'w' : 'b';
        if(turn !== liveG.side) continue;
        const key = c.keys[ply];
        const mvKey = c.moves[ply].from + '-' + c.moves[ply].to + (c.moves[ply].promo || '');
        if(seenPos.has(key)){
          const prev = seenPos.get(key);
          if(prev.mvKey !== mvKey && l.k !== 'p' && prev.k !== 'p'){
            items.push({ gid:liveG.id, group:liveG.name, line:l, ply:ply, text:`[${liveG.name}] Self-branch at move ${Math.floor(ply/2)+1}${ply%2===0?'.':'...'}: "${prev.n}" plays ${prev.san} vs "${l.n}" plays ${c.sans[ply]}` });
          }
        } else {
          seenPos.set(key, {mvKey, san:c.sans[ply], n:l.n, k:l.k||''});
        }
      }
    });
  });
  return items;
}
function runAuditUI(allTabs){
  const groups = activeGroupsForExport(allTabs);
  const items = findAuditEntries(groups);
  const box = $('auditOut');
  if(!box) return;
  box.style.display = 'block';
  if(!items.length){
    box.innerHTML = `<div style="color:var(--ok);padding:4px 2px">✅ Zero self-branching conflicts in ${allTabs?'all tabs':'this tab'}! (Traps/gambits excluded)</div>`;
    return;
  }
  box.innerHTML = `<div style="color:var(--acc);font-weight:600;margin-bottom:4px">⚠️ Found ${items.length} issue${items.length>1?'s':''} (tap to inspect):</div>` +
    items.map((it, idx)=>`<div class="audit-item" data-ai="${idx}">${escHtml(it.text)}</div>`).join('');
  box.querySelectorAll('.audit-item').forEach(el=>{
    el.onclick = () => { const it = items[+el.dataset.ai]; openLineInLearn(it.line, it.ply); };
  });
}


function resolveFen(fen, preferredGid){
  const p=parseFEN(fen); if(!p) return null;
  const key=posKey(p);
  const prefG = preferredGid ? allGroups().find(x=>x.id===preferredGid) : null;
  let best=null;
  ALL.forEach(l=>{
    const idx=l.keys ? l.keys.indexOf(key) : -1;
    if(idx<0) return;
    const score=(prefG && l.gid===prefG.id?10000:0)+(prefG && l.side===prefG.side?2000:0)+(tierOf(l)==='core'?1000:0)+(isActiveLine(l)?100:0)-idx;
    if(!best || score>best.score) best={score, l, idx};
  });
  if(!best) return null;
  return {sans:best.l.sans.slice(0,best.idx), gid:best.l.gid, side:best.l.side, groupName:best.l.group};
}

function coreEntriesAt(side, pk){
  const arr=POS_INDEX[side].get(pk)||[];
  return arr.filter(e=>e.lines.some(x=>tierOf(x.l)==='core' && isActiveLine(x.l)));
}
// Walk a game through your Core book for `side`; returns the first ply that isn't covered
function bookWalk(side, keys, moves){
  for(let k=0;k<moves.length;k++){
    const ents=coreEntriesAt(side, keys[k]);
    const turn=(k%2===0)?'w':'b';
    if(!ents.length) return {dev:k, inPos:false, turn, ents};
    const mv=moves[k];
    if(!ents.some(e=>e.move.from===mv.from && e.move.to===mv.to && (e.move.promo||'')===(mv.promo||''))) return {dev:k, inPos:true, turn, ents};
  }
  return {dev:moves.length, inPos:true, turn:null, ents:[]};
}
function guessGid(side, keys, ply){
  const idx = ACTIVE_POS_INDEX && ACTIVE_POS_INDEX[side];
  for(let k=Math.min(ply, keys.length-1); k>=1; k--){
    const ents = idx ? idx.get(keys[k]) : null;
    if(ents && ents.length){
      const tally={}, seen=new Set();
      for(let i=0; i<ents.length; i++){
        const ls = ents[i].lines;
        for(let j=0; j<ls.length; j++){
          const l = ls[j].l;
          if(tierOf(l)==='core' && isActiveLine(l) && !seen.has(l.id)){
            seen.add(l.id);
            tally[l.gid]=(tally[l.gid]||0)+1;
          }
        }
      }
      const best=Object.keys(tally).sort((a,b)=>tally[b]-tally[a])[0];
      if(best) return best;
    }
  }
  const _ag=allGroups(); const g=_ag.find(x=>x.side===side && S.activeGids.includes(x.id)) || _ag.find(x=>x.side===side);
  return g ? g.id : null;
}
function matchedActiveGid(side, keys, moves, depthPly){
  if(!(depthPly >= 1)) return null;
  const idx = ACTIVE_POS_INDEX && ACTIVE_POS_INDEX[side];
  if(!idx) return null;
  const maxK = Math.min(depthPly - 1, moves.length - 1, keys.length - 1);
  for(let k = maxK; k >= 0; k--){
    const ents = idx.get(keys[k]);
    if(!ents || !ents.length) continue;
    const mv = moves[k];
    const matchEnt = mv
      ? ents.find(e => e.move && e.move.from === mv.from && e.move.to === mv.to && (e.move.promo || '') === (mv.promo || ''))
      : null;
    const targetEnts = matchEnt ? [matchEnt] : (k >= 1 ? ents : []);
    if(!targetEnts.length) continue;
    const tally = {}, seen = new Set();
    for(let i = 0; i < targetEnts.length; i++){
      const ls = targetEnts[i].lines || [];
      for(let j = 0; j < ls.length; j++){
        const l = ls[j] && ls[j].l;
        if(l && tierOf(l) === 'core' && isActiveLine(l) && !seen.has(l.id)){
          seen.add(l.id);
          tally[l.gid] = (tally[l.gid] || 0) + 1;
        }
      }
    }
    const best = Object.keys(tally).sort((a, b) => tally[b] - tally[a])[0];
    if(best) return best;
  }
  return null;
}
function extractOpeningSansFromPgn(raw, limit){
  const lim = (typeof limit === 'number' && Number.isFinite(limit) && limit > 0) ? Math.min(40, Math.floor(limit)) : 24;
  if(typeof raw !== 'string' || !raw.trim()) return [];
  const games = (typeof splitPgnGames === 'function') ? splitPgnGames(raw) : [raw];
  for(let gi = 0; gi < games.length; gi++){
    const parsed = (typeof pgnHeaders === 'function') ? pgnHeaders(games[gi]) : { headers: {}, body: games[gi] };
    const hdr = parsed && parsed.headers ? parsed.headers : {};
    if(hdr.Variant && !/^standard$/i.test(String(hdr.Variant).trim())) continue;
    const toks = (typeof tokenizePgnBody === 'function') ? tokenizePgnBody(parsed.body || '') : [];
    if(!toks.length) continue;
    const root = (typeof parsePgnTree === 'function') ? parsePgnTree(toks) : null;
    const out = [];
    let node = root;
    while(node && Array.isArray(node.children) && node.children.length && out.length < lim){
      node = node.children[0];
      if(node && node.san) out.push(node.san);
    }
    if(out.length) return out;
  }
  return [];
}
function detectGroupFromSans(sans, opts){
  if(!Array.isArray(sans) || sans.length < 2) return null;
  if(typeof startPos !== 'function' || typeof parseSAN !== 'function' || typeof makeMove !== 'function' || typeof posKey !== 'function') return null;
  if(typeof ALL_POS_INDEX === 'undefined' || !ALL_POS_INDEX) return null;
  const o = (opts && typeof opts === 'object') ? opts : {};
  const orient = (o.side === 'w' || o.side === 'b') ? o.side : null;
  let pos = startPos();
  const moves = [], keys = [posKey(pos)];
  const maxPlies = Math.min(sans.length, 24);
  for(let i = 0; i < maxPlies; i++){
    const san = sans[i];
    if(typeof san !== 'string' || !san.trim()) break;
    const m = parseSAN(pos, san);
    if(!m) break;
    moves.push(m);
    pos = makeMove(pos, m);
    keys.push(posKey(pos));
  }
  if(moves.length < 2) return null;
  const groups = (typeof allGroups === 'function') ? allGroups() : [];
  const nameByGid = new Map();
  for(let i = 0; i < groups.length; i++){
    if(groups[i] && groups[i].id) nameByGid.set(groups[i].id, groups[i].name || groups[i].id);
  }
  const activeSet = new Set((typeof S !== 'undefined' && S && Array.isArray(S.activeGids)) ? S.activeGids : []);
  const sameMv = (a, b) => !!(a && b && a.from === b.from && a.to === b.to && (a.promo || '') === (b.promo || ''));
  for(let k = moves.length - 1; k >= 1; k--){
    const mv = moves[k];
    const pk = keys[k];
    const cands = new Map();
    for(let si = 0; si < 2; si++){
      const s = si === 0 ? 'w' : 'b';
      const idx = ALL_POS_INDEX[s];
      if(!idx || !idx.has(pk)) continue;
      const ents = idx.get(pk) || [];
      const matchEnt = ents.find(e => e && sameMv(e.move, mv));
      const targetEnts = matchEnt ? [matchEnt] : (k >= 2 ? ents : []);
      if(!targetEnts.length) continue;
      const exact = !!matchEnt;
      const matchedPly = exact ? (k + 1) : k;
      const seenLineIds = new Set();
      for(let ei = 0; ei < targetEnts.length; ei++){
        const ls = targetEnts[ei] && targetEnts[ei].lines;
        if(!Array.isArray(ls)) continue;
        for(let li = 0; li < ls.length; li++){
          const l = ls[li] && ls[li].l;
          if(!l || !l.id || !l.gid || seenLineIds.has(l.id)) continue;
          const t = (typeof tierOf === 'function') ? tierOf(l) : (l.t || (l.k === 'p' ? 'trap' : 'core'));
          if(t === 'off') continue;
          seenLineIds.add(l.id);
          const isAct = (typeof isActiveLine === 'function') ? isActiveLine(l) : activeSet.has(l.gid);
          const key = l.gid + '|' + s;
          let rec = cands.get(key);
          if(!rec){
            rec = {
              gid: l.gid,
              groupName: nameByGid.get(l.gid) || l.group || l.gid,
              side: s,
              matchedPly,
              exact,
              isActive: isAct,
              coreHits: 0,
              lineHits: 0
            };
            cands.set(key, rec);
          } else {
            if(matchedPly > rec.matchedPly) rec.matchedPly = matchedPly;
            if(exact) rec.exact = true;
            if(isAct) rec.isActive = true;
          }
          rec.lineHits++;
          if(t === 'core' && l.k !== 'p') rec.coreHits++;
        }
      }
    }
    if(!cands.size) continue;
    const ranked = [...cands.values()].map(rec => {
      rec.score = (rec.matchedPly * 1000) + (orient === rec.side ? 400 : 0) + (rec.exact ? 250 : 0) + (rec.isActive ? 120 : 0) + (rec.coreHits * 5) + rec.lineHits;
      return rec;
    }).sort((a, b) => (b.score - a.score) || (b.coreHits - a.coreHits) || (a.gid < b.gid ? -1 : (a.gid > b.gid ? 1 : 0)));
    const best = ranked[0];
    const second = ranked[1] || null;
    if(best.matchedPly >= 3){
      if(second && second.score === best.score && second.matchedPly === best.matchedPly) return null;
      return { gid: best.gid, groupName: best.groupName, side: best.side, matchedPly: best.matchedPly, isActive: best.isActive };
    }
    if(best.matchedPly >= 2){
      const actRanked = ranked.filter(r => r.isActive);
      if(actRanked.length === 1){
        const u = actRanked[0];
        return { gid: u.gid, groupName: u.groupName, side: u.side, matchedPly: u.matchedPly, isActive: u.isActive };
      }
    }
  }
  return null;
}
const plyLabel=(ply, san)=>(Math.floor(ply/2)+1)+(ply%2===0?'. ':'... ')+san;

const GAME_REPLAY_CACHE = new Map();

function parseClkSec(comment){
  if(!comment) return null;
  const m = String(comment).match(/\[%clk\s+(?:(\d+):)?(\d{1,2}):(\d{1,2}(?:\.\d+)?)\s*\]/i);
  if(!m) return null;
  const hh = m[1] !== undefined ? (+m[1]) : 0;
  const mm = +m[2];
  const ss = +m[3];
  if(!Number.isFinite(hh) || !Number.isFinite(mm) || !Number.isFinite(ss)) return null;
  if(hh < 0 || mm < 0 || mm >= 60 || ss < 0 || ss >= 60) return null;
  const sec = hh * 3600 + mm * 60 + ss;
  return isFinite(sec) ? Math.round(sec * 10) / 10 : null;
}

function parsePgnTimeControl(tcStr, eventStr){
  let initSec = 0, incSec = 0, speed = '';
  const tc = (tcStr || '').trim();
  if(/^1\/(\d+)$/.test(tc)){
    return { initSec: 0, incSec: 0, speed: 'daily' };
  }
  const tm = tc.match(/^(\d+)(?:\+(\d+))?$/);
  if(tm){
    initSec = parseInt(tm[1], 10) || 0;
    incSec = parseInt(tm[2] || '0', 10) || 0;
  }
  if(initSec > 0){
    const est = initSec + 40 * incSec;
    if(est < 180) speed = 'bullet';
    else if(est < 480) speed = 'blitz';
    else if(est < 1500) speed = 'rapid';
    else speed = 'classical';
  } else if(eventStr){
    const em = String(eventStr).match(/(bullet|blitz|rapid|classical|daily)/i);
    if(em) speed = em[1].toLowerCase();
  }
  return { initSec, incSec, speed };
}

function parsePgnTs(headers){
  const dateRe = /^(\d{4})[.\-\/](\d{1,2})[.\-\/](\d{1,2})$/;
  const dm = (headers.UTCDate || '').trim().match(dateRe) || (headers.Date || '').trim().match(dateRe);
  if(dm){
    const y = +dm[1], mo = +dm[2], d = +dm[3];
    let hh = 0, mm = 0, ss = 0;
    const tStr = (headers.UTCTime || headers.StartTime || '').trim();
    const tm = tStr.match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?/);
    if(tm){ hh = +tm[1]; mm = +tm[2]; ss = +(tm[3] || 0); }
    const ms = Date.UTC(y, mo - 1, d, hh, mm, ss);
    if(isFinite(ms) && ms > 0) return ms;
  }
  return Date.now();
}

function extractPgnGameId(headers, sans){
  const hObj = (headers && typeof headers === 'object') ? headers : {};
  const site = (hObj.Site || '').trim();
  const liHostRe = /^https?:\/\/(?:[a-z0-9-]+\.)*lichess\.org(?::\d+)?(?:[/?#]|$)/i;
  const reserved = new Set([
    'study','game','export','training','analysis','broadcast','tournament','swiss',
    'practice','embed','paste','coach','forum','players','tv','editor','puzzles',
    'inbox','team','blog','streamer','video','login','signup','account','api',
    'learn','coordinate','storm','streak','racer','simul','variant','features',
    'faq','contact','about','terms','privacy','source','donate','patron','lag',
    'mobile','verify','reset','password','user','mod','report','appeal','opening',
    'openings','timeline','insights','community','lobby','seek',
    'settings','register','messages','security','calendar','accounts','coaching',
    'rankings','download','articles','trophies','activity','overview','feedback',
    'contacts','coverage','donation','tourneys','champion','bookmark','follower',
    'notebook','lectures','computer','notification','championship','competitions',
    'live','daily','games','play','home','archive','replay'
  ]);
  if(liHostRe.test(site)){
    const liStudy = site.match(/^https?:\/\/(?:[a-z0-9-]+\.)*lichess\.org(?::\d+)?\/study\/([A-Za-z0-9_-]+)\/([A-Za-z0-9_-]+)/i);
    if(liStudy && liStudy[1] && liStudy[2]){
      const sId = liStudy[1], cId = liStudy[2];
      if(sId.includes('_') || cId.includes('_')) return 'study:' + encodeURIComponent(sId) + '/' + encodeURIComponent(cId);
      return 'study_' + sId + '_' + cId;
    }
    const liExport = site.match(/^https?:\/\/(?:[a-z0-9-]+\.)*lichess\.org(?::\d+)?\/game\/export\/([A-Za-z0-9]{8}|[A-Za-z0-9]{12})(?:[/?#]|$)/i);
    if(liExport && liExport[1] && !reserved.has(liExport[1].toLowerCase())) return liExport[1];
    const liRoot = site.match(/^https?:\/\/(?:[a-z0-9-]+\.)*lichess\.org(?::\d+)?\/([A-Za-z0-9]{8}|[A-Za-z0-9]{12})(?:\/(?:white|black))?(?:[?#]|\/?$)/i);
    if(liRoot && liRoot[1] && !reserved.has(liRoot[1].toLowerCase())) return liRoot[1];
  }
  const gid = (hObj.GameId || '').trim();
  if(gid && gid !== '?' && (typeof isSafeMapKey === 'function' ? isSafeMapKey(gid) : isSafeId(gid))) return gid;
  const cleanUrl = s => String(s || '').trim().replace(/[?#].*$/, '').replace(/\/+$/, '');
  const siteClean = cleanUrl(site);
  const urlStr = /^https?:\/\/[^/]+\/.+/.test(siteClean) ? siteClean : cleanUrl(hObj.Link);
  if(/^https?:\/\/[^/]+\/.+/.test(urlStr) && !liHostRe.test(urlStr)){
    const ccMatch = urlStr.match(/^https?:\/\/(?:[a-z0-9-]+\.)*chess\.com\/game\/(live|daily)\/(\d+)$/i);
    if(ccMatch) return 'cc_' + ccMatch[1].toLowerCase() + '_' + ccMatch[2];
    const seg = urlStr.split('/').pop();
    if(seg && seg.length >= 4 && !reserved.has(seg.toLowerCase()) && (typeof isSafeMapKey === 'function' ? isSafeMapKey(seg) : isSafeId(seg))) return seg;
  }
  const basis = [
    hObj.UTCDate || hObj.Date || '',
    hObj.UTCTime || '',
    hObj.White || '',
    hObj.Black || '',
    hObj.Result || '',
    hObj.TimeControl || '',
    (sans || []).join(' ')
  ].join('|');
  let h = 0x811c9dc5;
  for(let i = 0; i < basis.length; i++){
    h ^= basis.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return 'g_' + (h >>> 0).toString(36);
}

function parsePgnToCompactGames(raw, user){
  if(!raw || typeof raw !== 'string') return [];
  const u = (user || '').trim().toLowerCase();
  const liHostRe = /^https?:\/\/(?:[a-z0-9-]+\.)*lichess\.org(?::\d+)?(?:[/?#]|$)/i;
  const ccHostRe = /^https?:\/\/(?:[a-z0-9-]+\.)*chess\.com(?::\d+)?(?:[/?#]|$)/i;
  const out = [];
  const blocks = splitPgnGames(raw);
  for(let bIdx = 0; bIdx < blocks.length; bIdx++){
    const { headers, body } = pgnHeaders(blocks[bIdx]);
    if(headers.Variant && !/^standard$/i.test(headers.Variant.trim())) continue;
    if(headers.FEN && !headers.FEN.trim().startsWith('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR')) continue;
    const toks = tokenizePgnBody(body);
    if(!toks.length) continue;
    let node = parsePgnTree(toks);
    const rawNodes = [];
    while(node.children.length && rawNodes.length < 60){
      node = node.children[0];
      rawNodes.push(node);
    }
    let pos = startPos();
    const sans = [], clkArr = [];
    let hasClk = false;
    for(let i = 0; i < rawNodes.length; i++){
      const nd = rawNodes[i];
      const m = parseSAN(pos, nd.san);
      if(!m) break;
      sans.push(moveToSAN(pos, m));
      pos = makeMove(pos, m);
      const cSec = parseClkSec(nd.comment);
      if(cSec !== null) hasClk = true;
      clkArr.push(cSec);
    }
    if(sans.length < 2) continue;
    let side = null;
    if(u){
      if((headers.White || '').trim().toLowerCase() === u) side = 'w';
      else if((headers.Black || '').trim().toLowerCase() === u) side = 'b';
    }
    const { initSec, incSec, speed } = parsePgnTimeControl(headers.TimeControl, headers.Event);
    const rated = headers.Event ? !/casual/i.test(headers.Event) : true;
    const rawOppElo = side === 'w' ? headers.BlackElo : (side === 'b' ? headers.WhiteElo : '');
    const oppElo = parseInt(rawOppElo, 10) || 0;
    const rawOppName = side === 'w' ? (headers.Black || '') : (side === 'b' ? (headers.White || '') : '');
    const oppName = rawOppName.trim() ? rawOppName.trim().slice(0, 48) : (side ? 'Opponent' : '');
    const resHdr = (headers.Result || '*').trim();
    let score = null;
    if(side){
      if(resHdr === '1-0') score = side === 'w' ? 1 : 0;
      else if(resHdr === '0-1') score = side === 'b' ? 1 : 0;
      else if(resHdr === '1/2-1/2') score = 0.5;
    }
    const siteHdr = (headers.Site || '').trim();
    const src = liHostRe.test(siteHdr) ? 'li' : (ccHostRe.test(siteHdr) ? 'cc' : 'raw');
    const id = extractPgnGameId(headers, sans);
    const ts = parsePgnTs(headers);
    const endTimeSec = (Number.isFinite(ts) && ts > 0) ? Math.floor(ts / 1000) : 0;
    const isWin = score === 1;
    const rec = { id, ts, endTimeSec, side, speed, rated, oppName, oppElo, score, isWin, initSec, incSec, sans, clk: hasClk ? clkArr : null, src };
    if(!side) rec.result = resHdr;
    out.push(rec);
  }
  return out;
}

function replayCompactSans(sansArr){
  if(!Array.isArray(sansArr) || sansArr.length < 2) return null;
  const sig = sansArr.join(' ');
  const cached = GAME_REPLAY_CACHE.get(sig);
  if(cached){
    GAME_REPLAY_CACHE.delete(sig);
    GAME_REPLAY_CACHE.set(sig, cached);
    return cached;
  }
  let pos = startPos();
  const moves = [], sans = [], keys = [posKey(pos)];
  for(let i = 0; i < sansArr.length && i < 60; i++){
    const m = parseSAN(pos, sansArr[i]);
    if(!m) break;
    sans.push(moveToSAN(pos, m));
    moves.push(m);
    pos = makeMove(pos, m);
    keys.push(posKey(pos));
  }
  const compiled = { moves, sans, keys };
  while(GAME_REPLAY_CACHE.size >= 300){
    const oldest = GAME_REPLAY_CACHE.keys().next().value;
    if(oldest === undefined) break;
    GAME_REPLAY_CACHE.delete(oldest);
  }
  GAME_REPLAY_CACHE.set(sig, compiled);
  return compiled;
}

function findMatchingHorizonLine(side, keys, maxPly, leafMap){
  let bestExact = null, bestLeaf = null;
  if(leafMap){
    const atMax = leafMap.get(keys[maxPly]);
    if(atMax){
      for(let i = 0; i < atMax.length; i++){
        const l = atMax[i];
        const len = l.moves.length;
        if(len > maxPly) continue;
        if(l.keys[len] === keys[len]){
          let exact = true;
          for(let j = 1; j < len; j++){ if(l.keys[j] !== keys[j]){ exact = false; break; } }
          if(exact){
            if(!bestExact || len > bestExact.moves.length) bestExact = l;
            continue;
          }
        }
        if(!bestLeaf || len > bestLeaf.moves.length) bestLeaf = l;
      }
      if(bestExact) return bestExact;
    }
    for(let k = maxPly - 1; k >= 1; k--){
      const hits = leafMap.get(keys[k]);
      if(!hits) continue;
      for(let i = 0; i < hits.length; i++){
        const l = hits[i];
        const len = l.moves.length;
        if(len !== k) continue;
        let exact = true;
        for(let j = 1; j < len; j++){ if(l.keys[j] !== keys[j]){ exact = false; break; } }
        if(exact && (!bestExact || len > bestExact.moves.length)) bestExact = l;
      }
      if(bestExact) return bestExact;
    }
    return bestLeaf;
  }
  for(let i = 0; i < ALL.length; i++){
    const l = ALL[i];
    if(l.side !== side || !isActiveLine(l) || tierOf(l) !== 'core') continue;
    if(!l.keys || !l.moves || !l.moves.length || l.moves.length > maxPly) continue;
    const len = l.moves.length;
    if(l.keys[len] === keys[len]){
      let exact = true;
      for(let j = 1; j < len; j++){
        if(l.keys[j] !== keys[j]){ exact = false; break; }
      }
      if(exact){
        if(!bestExact || len > bestExact.moves.length) bestExact = l;
        continue;
      }
    }
    if(l.keys[len] === keys[maxPly]){
      if(!bestLeaf || len > bestLeaf.moves.length) bestLeaf = l;
    }
  }
  return bestExact || bestLeaf;
}

function analyzeGames(rawOrGames, user, filterOpt){
  const now = Date.now();
  const isRaw = typeof rawOrGames === 'string';
  let gamesArr = [];
  let totalInput = 0;
  let preSkipped = 0;
  if(isRaw){
    const blocks = splitPgnGames(rawOrGames);
    totalInput = blocks.length;
    gamesArr = parsePgnToCompactGames(rawOrGames, user);
    preSkipped = Math.max(0, totalInput - gamesArr.length);
  } else if(Array.isArray(rawOrGames)){
    gamesArr = rawOrGames;
    totalInput = gamesArr.length;
  }

  const flt = (filterOpt && typeof filterOpt === 'object') ? filterOpt : (S.gmFilter || {});
  const speedSet = Array.isArray(flt.speeds) ? new Set(flt.speeds) : null;
  const ratedOnly = !!flt.ratedOnly;
  const platFilter = (flt.platform === 'li' || flt.platform === 'cc') ? flt.platform : 'all';
  const lineIsNew = (typeof isNew === 'function') ? isNew : (() => true);
  const analyzedGames = [];

  const lapses = new Map();
  const res = {
    games: 0,
    totalInput,
    filteredOut: 0,
    skipped: preSkipped,
    fully: 0,
    depthSum: 0,
    gameDepths: [],
    gidDepths: new Map(),
    bySrc: { li: 0, cc: 0, raw: 0 },
    bySide: {
      w: { games: 0, depthSum: 0, scored: 0, scoreN: 0 },
      b: { games: 0, depthSum: 0, scored: 0, scoreN: 0 }
    },
    bounties: [],
    kills: [],
    ts: now,
    source: isRaw ? 'raw' : 'cache',
    unseenHits: new Map(),
    lapses,
    errs: lapses,
    gaps: new Map(),
    transpositions: new Map(),
    horizons: new Map(),
    strugglingHorizons: [],
    hesitations: new Map(),
    blindSpots: new Map(),
    nonCoreHits: new Map(),
    lapsePks: new Set(),
    hesPks: new Set(),
    hubGapPks: new Map(),
    unseenByLineId: new Map(),
    lapseByLineId: new Map()
  };

  const groupNameById = new Map(allGroups().map(g => [g.id, g.name]));
  const leafBySide = { w: new Map(), b: new Map() };
  for(let i = 0; i < ALL.length; i++){
    const l = ALL[i];
    if(!isActiveLine(l) || tierOf(l) !== 'core' || !l.keys || !l.moves || !l.moves.length) continue;
    const lm = leafBySide[l.side];
    if(!lm) continue;
    const leafPk = l.keys[l.moves.length];
    let arr = lm.get(leafPk);
    if(!arr){ arr = []; lm.set(leafPk, arr); }
    arr.push(l);
  }
  const recordHorizon = (hLine, side, score, gameTs) => {
    if(!hLine) return;
    let h = res.horizons.get(hLine.id);
    if(!h){
      h = {
        lineId: hLine.id, line: hLine, gid: hLine.gid, side,
        leafPly: hLine.moves.length, struct: (hLine.p && hLine.p.st) || '',
        count: 0, scored: 0, scoreN: 0, lastTs: 0
      };
      res.horizons.set(hLine.id, h);
    }
    h.count++;
    if(score !== null){ h.scored += score; h.scoreN++; }
    if(gameTs > h.lastTs) h.lastTs = gameTs;
  };

  for(let gi = 0; gi < gamesArr.length; gi++){
    const g = gamesArr[gi];
    if(!g || typeof g !== 'object'){ res.skipped++; continue; }
    const gSrc = (g.src === 'li' || g.src === 'cc' || g.src === 'raw') ? g.src : 'li';
    if(platFilter !== 'all' && gSrc !== platFilter){ res.filteredOut++; continue; }
    if(ratedOnly && g.rated === false){ res.filteredOut++; continue; }
    if(speedSet){
      if(speedSet.size === 0){ res.filteredOut++; continue; }
      if(g.speed && g.speed !== 'unknown' && g.speed !== 'daily' && !speedSet.has(g.speed)){ res.filteredOut++; continue; }
    }
    const rep = replayCompactSans(g.sans);
    if(!rep || rep.moves.length < 2){ res.skipped++; continue; }
    const { moves, sans, keys } = rep;

    let side = (g.side === 'w' || g.side === 'b') ? g.side : null;
    let walk;
    if(side){
      walk = bookWalk(side, keys, moves);
    } else {
      const ww = bookWalk('w', keys, moves), wb = bookWalk('b', keys, moves);
      if(Math.max(ww.dev, wb.dev) < 2){ res.skipped++; continue; }
      if(ww.dev >= wb.dev){ side = 'w'; walk = ww; } else { side = 'b'; walk = wb; }
    }

    res.games++;
    res.bySrc[gSrc] = (res.bySrc[gSrc] || 0) + 1;
    analyzedGames.push(Object.assign({}, g, { side, src: gSrc }));
    const depthPly = Math.min(walk.dev, moves.length);
    res.depthSum += depthPly;

    let score = (g.score === 1 || g.score === 0.5 || g.score === 0) ? g.score : null;
    if(score === null && g.result){
      if(g.result === '1-0') score = side === 'w' ? 1 : 0;
      else if(g.result === '0-1') score = side === 'b' ? 1 : 0;
      else if(g.result === '1/2-1/2') score = 0.5;
    }
    const sideStat = res.bySide[side];
    if(sideStat){
      sideStat.games++;
      sideStat.depthSum += depthPly;
      if(score !== null){ sideStat.scored += score; sideStat.scoreN++; }
    }
    const depthTs = (typeof g.ts === 'number' && Number.isFinite(g.ts) && g.ts > 0) ? g.ts : 0;
    const gameTs = depthTs > 0 ? depthTs : now;
    const label = g.id || ('Game ' + res.games);

    // Mix Blind Spots: when active bookWalk exits early (<4 plies), check ALL_POS_INDEX (inactive groups or Alt lines)
    if(walk.dev < 4 && ALL_POS_INDEX && ALL_POS_INDEX[side]){
      let bestBs = null;
      for(let k = 0; k < moves.length; k++){
        const arr = ALL_POS_INDEX[side].get(keys[k]);
        if(!arr) break;
        const mv = moves[k];
        const ent = arr.find(e => e.move.from === mv.from && e.move.to === mv.to && (e.move.promo || '') === (mv.promo || ''));
        if(!ent) break;
        const cands = ent.lines.filter(x => tierOf(x.l) !== 'off' && (!isActiveLine(x.l) || tierOf(x.l) !== 'core'));
        if(cands.length){
          const pick = cands.find(x => !isActiveLine(x.l) && tierOf(x.l) === 'core')
            || cands.find(x => !isActiveLine(x.l))
            || cands.find(x => tierOf(x.l) === 'alt')
            || cands[0];
          bestBs = { allDev: k + 1, gid: pick.l.gid, line: pick.l, isInactive: !isActiveLine(pick.l) };
        }
      }
      if(bestBs && bestBs.allDev >= Math.max(4, walk.dev + 2)){
        res.gameDepths.push({ ts: depthTs, depthPly, gid: null, side });
        let bs = res.blindSpots.get(bestBs.gid);
        if(!bs){
          bs = {
            gid: bestBs.gid,
            name: groupNameById.get(bestBs.gid) || bestBs.line.group || bestBs.gid,
            side,
            reason: bestBs.isInactive ? 'inactive' : tierOf(bestBs.line),
            count: 0, scored: 0, scoreN: 0, maxDepth: 0,
            sampleLine: bestBs.line,
            samplePrefix: sans.slice(0, bestBs.allDev)
          };
          res.blindSpots.set(bestBs.gid, bs);
        }
        bs.count++;
        if(score !== null){ bs.scored += score; bs.scoreN++; }
        if(bestBs.allDev > bs.maxDepth){
          bs.maxDepth = bestBs.allDev;
          bs.sampleLine = bestBs.line;
          bs.samplePrefix = sans.slice(0, bestBs.allDev);
          bs.reason = bestBs.isInactive ? 'inactive' : tierOf(bestBs.line);
        }
        if(bestBs.isInactive) bs.reason = 'inactive';
        continue;
      }
    }

    const depthGid = (walk.dev >= 1) ? matchedActiveGid(side, keys, moves, depthPly) : null;
    res.gameDepths.push({ ts: depthTs, depthPly, gid: depthGid, side });
    if(depthGid){
      let gd = res.gidDepths.get(depthGid);
      if(!gd){ gd = { sumPly: 0, count: 0 }; res.gidDepths.set(depthGid, gd); }
      gd.sumPly += depthPly;
      gd.count++;
    }

    // In-book clock hesitations (Blitz & Rapid only; Classical >=30m and Bullet never flagged)
    if(g.clk && Array.isArray(g.clk) && g.initSec > 0 && g.initSec < 1800 && (g.speed === 'blitz' || g.speed === 'rapid')){
      const thresh = g.speed === 'blitz' ? Math.max(g.initSec * 0.12, 12) : Math.max(g.initSec * 0.15, 45);
      const maxK = Math.min(walk.dev, moves.length);
      const gameGid = guessGid(side, keys, maxK);
      const firstPly = side === 'w' ? 0 : 1;
      const isBerserk = gSrc === 'li' && g.clk[firstPly] != null && g.clk[firstPly] <= g.initSec * 0.55;
      const effInit = isBerserk ? g.clk[firstPly] : g.initSec;
      const effInc = isBerserk ? 0 : (g.incSec || 0);
      for(let k = firstPly; k < maxK; k += 2){
        if(g.clk[k] == null) continue;
        if(k < 2 && gSrc === 'li') continue;
        const thinkSec = (k < 2)
          ? Math.max(0, effInit - g.clk[k])
          : (g.clk[k - 2] != null ? Math.max(0, g.clk[k - 2] - g.clk[k] + effInc) : -1);
        if(thinkSec < thresh) continue;
        const pk = keys[k];
        const eligible = (k <= 12) || (typeof isAutoPos === 'function' && isAutoPos(pk, now, moves[k]));
        if(!eligible) continue;
        const mv = moves[k];
        const ents = coreEntriesAt(side, pk);
        const matchEnt = ents.find(e => e.move.from === mv.from && e.move.to === mv.to && (e.move.promo || '') === (mv.promo || ''));
        const hLines = matchEnt ? matchEnt.lines.filter(x => tierOf(x.l) === 'core' && isActiveLine(x.l)).map(x => x.l) : [];
        const hLine = hLines.find(l => l.gid === gameGid && !lineIsNew(l) && l.keys && l.keys[k] === pk)
          || hLines.find(l => l.gid === gameGid && l.keys && l.keys[k] === pk)
          || hLines.find(l => !lineIsNew(l) && l.keys && l.keys[k] === pk)
          || hLines.find(l => l.keys && l.keys[k] === pk)
          || hLines.find(l => l.gid === gameGid && !lineIsNew(l))
          || hLines.find(l => l.gid === gameGid)
          || hLines.find(l => !lineIsNew(l))
          || hLines[0] || null;
        const hGid = hLine ? hLine.gid : (gameGid || guessGid(side, keys, k));
        const hKey = side + '|' + pk;
        let h = res.hesitations.get(hKey);
        if(!h){
          h = {
            key: hKey, pk, side, k, gid: hGid, san: sans[k], prefix: sans.slice(0, k),
            speed: g.speed, count: 0, totalThink: 0, maxThink: 0, avgThink: 0, lastTs: 0, line: hLine
          };
          res.hesitations.set(hKey, h);
        }
        h.count++;
        h.totalThink = Math.round((h.totalThink + thinkSec) * 10) / 10;
        if(thinkSec > h.maxThink) h.maxThink = Math.round(thinkSec * 10) / 10;
        h.avgThink = Math.round((h.totalThink / h.count) * 10) / 10;
        if(gameTs > h.lastTs){ h.lastTs = gameTs; h.speed = g.speed; }
      }
    }

    // 1. Fully in book or clean Book Horizon (!walk.inPos)
    if(walk.dev >= moves.length){
      res.fully++;
      const hLine = findMatchingHorizonLine(side, keys, moves.length, leafBySide[side]);
      if(hLine) recordHorizon(hLine, side, score, gameTs);
      continue;
    }
    if(!walk.inPos){
      const hLine = walk.dev > 0 ? findMatchingHorizonLine(side, keys, walk.dev, leafBySide[side]) : null;
      if(hLine){
        res.fully++;
        recordHorizon(hLine, side, score, gameTs);
      }
      continue;
    }

    // 2. User left Core book -> split into Live Recall Lapse (studied) vs Unseen Book Hit (all isNew)
    if(walk.turn === side){
      const k = walk.dev;
      const pk = keys[k];
      const key = side + '|' + pk;
      const lineMap = new Map();
      walk.ents.forEach(ent => {
        ent.lines.forEach(x => {
          if(tierOf(x.l) === 'core' && isActiveLine(x.l) && !lineMap.has(x.l.id)) lineMap.set(x.l.id, x.l);
        });
      });
      const coreLines = [...lineMap.values()];
      const studiedLines = coreLines.filter(l => !lineIsNew(l));
      const book = [...new Set(walk.ents.map(x => x.san))];
      if(studiedLines.length > 0){
        const chosenLine = studiedLines.find(l => l.keys && l.keys[k] === pk) || studiedLines[0];
        const gid = chosenLine ? chosenLine.gid : guessGid(side, keys, k);
        let e = res.lapses.get(key);
        if(!e){
          e = {
            key, pk, side, k, gid, prefix: sans.slice(0, k), book, played: {},
            count: 0, scored: 0, scoreN: 0, lastTs: 0, line: chosenLine, lines: studiedLines
          };
          res.lapses.set(key, e);
        }
        e.count++;
        e.played[sans[k]] = (e.played[sans[k]] || 0) + 1;
        if(score !== null){ e.scored += score; e.scoreN++; }
        if(gameTs > e.lastTs) e.lastTs = gameTs;
      } else {
        const chosenLine = coreLines.find(l => l.keys && l.keys[k] === pk) || coreLines[0] || null;
        const gid = chosenLine ? chosenLine.gid : guessGid(side, keys, k);
        let u = res.unseenHits.get(key);
        if(!u){
          u = {
            key, pk, side, k, gid, prefix: sans.slice(0, k), book, played: {},
            count: 0, scored: 0, scoreN: 0, lastTs: 0, line: chosenLine, lines: coreLines,
            urgent: false, score: 0
          };
          res.unseenHits.set(key, u);
        }
        u.count++;
        u.played[sans[k]] = (u.played[sans[k]] || 0) + 1;
        if(score !== null){ u.scored += score; u.scoreN++; }
        if(gameTs > u.lastTs) u.lastTs = gameTs;
      }
      continue;
    }

    // 3. Opponent left Core book -> check Transposition Recovery vs True Opponent Sideline
    const dev = walk.dev;
    const gapPly = dev + 1;
    if(gapPly > moves.length) continue;
    const hubPk = keys[dev];
    const gapKey = side + '|' + keys[gapPly];
    const gid = guessGid(side, keys, gapPly);
    if(!gid) continue;

    let trPly = -1, trEnts = null;
    const maxR = Math.min(moves.length, dev + 6);
    for(let r = dev + 1; r <= maxR; r++){
      const rEnts = coreEntriesAt(side, keys[r]);
      if(rEnts.length > 0){
        trPly = r;
        trEnts = rEnts;
        break;
      }
    }
    if(trPly > 0){
      let trLine = null;
      for(let ei = 0; ei < trEnts.length; ei++){
        const sameG = trEnts[ei].lines.find(x => tierOf(x.l) === 'core' && isActiveLine(x.l) && x.l.gid === gid);
        if(sameG){ trLine = sameG.l; break; }
        if(!trLine){
          const anyC = trEnts[ei].lines.find(x => tierOf(x.l) === 'core' && isActiveLine(x.l));
          if(anyC) trLine = anyC.l;
        }
      }
      const trGid = trLine ? trLine.gid : gid;
      const trTurn = (trPly % 2 === 0) ? 'w' : 'b';
      let trReturnSan = sans[trPly] || '';
      let trReturnMv = null;
      if(trTurn === side){
        const trIdx = (trLine && trLine.keys) ? trLine.keys.indexOf(keys[trPly]) : -1;
        if(trIdx >= 0 && trLine.moves && trLine.moves[trIdx]){
          trReturnSan = (trLine.sans && trLine.sans[trIdx]) || trReturnSan;
          trReturnMv = trLine.moves[trIdx];
        } else if(trEnts && trEnts[0]){
          trReturnSan = trEnts[0].san || trReturnSan;
          trReturnMv = trEnts[0].move || null;
        }
      }
      const trReturnMoveKey = (trReturnMv && typeof moveKeyOf === 'function') ? moveKeyOf(trReturnMv) : '';
      const trReturnPrefix = sans.slice(0, trPly);
      const trReturnMoves = moves.slice(0, trPly).map(m => ({ from: m.from, to: m.to, promo: m.promo || '' }));
      let tr = res.transpositions.get(gapKey);
      if(!tr){
        tr = {
          key: gapKey, hubPk, returnPk: keys[trPly], returnPly: trPly,
          movesToReturn: Math.ceil((trPly - dev) / 2),
          side, dev, gapPly, prefix: sans.slice(0, gapPly), oppMove: sans[dev],
          returnPrefix: trReturnPrefix, returnMoves: trReturnMoves, returnMoveKey: trReturnMoveKey,
          returnSan: trReturnSan, gid: trGid, srcGid: gid, replies: {},
          count: 0, scored: 0, scoreN: 0, lastTs: 0, line: trLine
        };
        res.transpositions.set(gapKey, tr);
      } else if(trPly < tr.returnPly){
        tr.returnPk = keys[trPly];
        tr.returnPly = trPly;
        tr.movesToReturn = Math.ceil((trPly - dev) / 2);
        tr.returnPrefix = trReturnPrefix;
        tr.returnMoves = trReturnMoves;
        tr.returnMoveKey = trReturnMoveKey;
        tr.returnSan = trReturnSan;
        if(trLine) tr.line = trLine;
        tr.gid = trGid;
        tr.srcGid = gid;
      }
      tr.count++;
      if(score !== null){ tr.scored += score; tr.scoreN++; }
      if(gapPly < sans.length) tr.replies[sans[gapPly]] = (tr.replies[sans[gapPly]] || 0) + 1;
      if(gameTs > tr.lastTs) tr.lastTs = gameTs;
      continue;
    }

    // dev >= 1: record opponent sidelines already covered by non-Core lines without polluting gaps/hubGapPks
    if(dev >= 1 && ALL_POS_INDEX && ALL_POS_INDEX[side]){
      const ncArr = ALL_POS_INDEX[side].get(hubPk);
      if(ncArr){
        const devMv = moves[dev];
        const devPromo = devMv.promo || '';
        const ncEnt = ncArr.find(e => e.move.from === devMv.from && e.move.to === devMv.to && (e.move.promo || '') === devPromo);
        if(ncEnt){
          const ncCands = ncEnt.lines.filter(x => x && x.l && tierOf(x.l) !== 'off' && (!isActiveLine(x.l) || tierOf(x.l) !== 'core'));
          if(ncCands.length){
            const ncRank = l => {
              const inact = !isActiveLine(l);
              const t = tierOf(l);
              if(!inact && (t === 'extra' || t === 'alt')) return 4;
              if(inact && t === 'core') return 3;
              if(inact) return 2;
              if(!inact && t === 'trap') return 1;
              return 0;
            };
            let bestNc = null;
            for(let ci = 0; ci < ncCands.length; ci++){
              const cand = ncCands[ci].l;
              const rk = ncRank(cand);
              if(!bestNc || rk > bestNc.rk){
                bestNc = { line: cand, rk, isInactive: !isActiveLine(cand) };
              }
            }
            if(bestNc && bestNc.rk > 0){
              const ncGid = bestNc.line.gid || gid;
              const ncReason = bestNc.isInactive ? 'inactive' : tierOf(bestNc.line);
              let nc = res.nonCoreHits.get(gapKey);
              if(!nc){
                nc = {
                  gapKey, hubPk, gid: ncGid,
                  name: groupNameById.get(ncGid) || bestNc.line.group || ncGid,
                  side, reason: ncReason, san: sans[dev],
                  count: 0, scored: 0, scoreN: 0, maxDepth: 0,
                  sampleLine: bestNc.line,
                  samplePrefix: sans.slice(0, gapPly)
                };
                res.nonCoreHits.set(gapKey, nc);
              }
              nc.count++;
              if(score !== null){ nc.scored += score; nc.scoreN++; }
              const prevMaxDepth = nc.maxDepth;
              const prevRk = ncRank(nc.sampleLine);
              if(gapPly > nc.maxDepth) nc.maxDepth = gapPly;
              if(bestNc.rk > prevRk || (bestNc.rk === prevRk && gapPly > prevMaxDepth)){
                nc.sampleLine = bestNc.line;
                nc.samplePrefix = sans.slice(0, gapPly);
                nc.reason = ncReason;
                nc.gid = ncGid;
                nc.name = groupNameById.get(ncGid) || bestNc.line.group || ncGid;
                nc.san = sans[dev];
              }
              continue;
            }
          }
        }
      }
    }

    let gp = res.gaps.get(gapKey);
    if(!gp){
      gp = {
        key: gapKey, hubPk, side, dev, gapPly,
        prefix: sans.slice(0, gapPly), oppMove: sans[dev],
        gid, replies: {}, count: 0, scored: 0, scoreN: 0, lastTs: 0, pain: 0, games: []
      };
      res.gaps.set(gapKey, gp);
    }
    gp.count++;
    gp.games.push(label);
    if(score !== null){ gp.scored += score; gp.scoreN++; }
    if(gapPly < sans.length) gp.replies[sans[gapPly]] = (gp.replies[sans[gapPly]] || 0) + 1;
    if(gameTs > gp.lastTs) gp.lastTs = gameTs;
  }

  // Finalize scores, pain, strugglingHorizons, and O(1) lookup structures
  res.unseenHits.forEach(u => {
    const winRate = u.scoreN > 0 ? (u.scored / u.scoreN) : 0.5;
    const effTs = u.lastTs || now;
    const recency = Math.max(0.35, 1 / (1 + Math.max(0, (now - effTs) / DAY) / 30));
    u.urgent = (u.count >= 2) || (u.scoreN > 0 && (u.scored / u.scoreN) <= 0.5) || (u.k <= 14);
    u.score = u.count * recency * (1.2 - winRate);
    (u.lines || []).forEach(l => {
      if(!lineIsNew(l)) return;
      const cand = { count: u.count, urgent: u.urgent, score: u.score, lastTs: u.lastTs, dev: u.k, pk: u.pk };
      const prev = res.unseenByLineId.get(l.id);
      if(!prev || (cand.urgent && !prev.urgent) || (cand.urgent === prev.urgent && cand.score > prev.score)){
        res.unseenByLineId.set(l.id, cand);
      }
    });
  });

  refreshLiveScanResolution(res);

  res.gaps.forEach(gp => {
    const winRate = gp.scoreN > 0 ? (gp.scored / gp.scoreN) : 0.5;
    const effTs = gp.lastTs || now;
    const recency = Math.max(0.35, 1 / (1 + Math.max(0, (now - effTs) / DAY) / 30));
    gp.pain = gp.count * recency * (1 - winRate);
    if(!GAP_SKIP.has(gp.key) && gp.hubPk){
      const prev = res.hubGapPks.get(gp.hubPk);
      if(prev === undefined || gp.pain > prev) res.hubGapPks.set(gp.hubPk, gp.pain);
    }
  });

  res.strugglingHorizons = [...res.horizons.values()]
    .filter(h => h.scoreN >= 2 && (h.scored / h.scoreN) <= 0.40)
    .sort((a, b) => ((a.scored / a.scoreN) - (b.scored / b.scoreN)) || (b.count - a.count) || (b.lastTs - a.lastTs));

  if(typeof extractBountiesAndKills === 'function'){
    const bk = extractBountiesAndKills(analyzedGames, user, now);
    res.bounties = bk.bounties;
    res.kills = bk.kills;
  }

  return res;
}

function isLiveSpotResolvedAfter(pk, gameLastTs, lines, opts){
  if(!isSafeMapKey(pk) || !(gameLastTs > 0)) return false;
  const allowStFallback = !(opts && opts.allowStFallback === false);
  let latestDrillErr = 0;
  const pe = (typeof POS_ERR !== 'undefined' && isPlainObj(POS_ERR) && hasOwn(POS_ERR, pk)) ? POS_ERR[pk] : null;
  if(pe && isPlainObj(pe.moves)){
    Object.keys(pe.moves).forEach(mk => {
      if(!isSafeMapKey(mk)) return;
      const mv = pe.moves[mk];
      if(isPlainObj(mv) && typeof mv.last === 'number' && Number.isFinite(mv.last) && mv.last > latestDrillErr){
        latestDrillErr = mv.last;
      }
    });
  }
  const pm = (typeof POS_M !== 'undefined' && isPlainObj(POS_M) && hasOwn(POS_M, pk)) ? POS_M[pk] : null;
  let mvOk = true;
  if(isPlainObj(pm) && pm.mv && Array.isArray(lines) && lines.length > 0 && typeof moveKeyOf === 'function'){
    const expMvs = [];
    lines.forEach(l => {
      if(!l || !Array.isArray(l.keys) || !Array.isArray(l.moves)) return;
      const idx = l.keys.indexOf(pk);
      if(idx >= 0 && idx < l.moves.length){
        const mk = moveKeyOf(l.moves[idx]);
        if(mk) expMvs.push(mk);
      }
    });
    if(expMvs.length > 0 && !expMvs.includes(pm.mv)) mvOk = false;
  }
  const pmLast = (isPlainObj(pm) && typeof pm.last === 'number' && Number.isFinite(pm.last)) ? pm.last : 0;
  const pmBad = (isPlainObj(pm) && typeof pm.bad === 'number' && Number.isFinite(pm.bad)) ? pm.bad : 0;
  const pmOk = (isPlainObj(pm) && typeof pm.ok === 'number' && Number.isFinite(pm.ok)) ? pm.ok : 0;
  const pmFailedAfterGame = isPlainObj(pm) && pmBad > gameLastTs && pmBad >= pmLast;
  const pmMismatchAfterGame = isPlainObj(pm) && !mvOk && pmLast > gameLastTs;
  const posProved = !!(isPlainObj(pm) && mvOk && pmLast > gameLastTs && pmOk >= 1 && !(pmBad && pmBad >= pmLast) && latestDrillErr < pmLast);
  if(posProved) return true;
  if(allowStFallback && Array.isArray(lines) && lines.length > 0 && typeof ST !== 'undefined' && isPlainObj(ST)){
    return lines.some(l => {
      if(!l || !isSafeMapKey(l.id) || !hasOwn(ST, l.id)) return false;
      const r = ST[l.id];
      const lr = (isPlainObj(r) && typeof r.lastRev === 'number' && Number.isFinite(r.lastRev)) ? r.lastRev : 0;
      if(!lr || lr <= gameLastTs || (r.s || 0) < 1 || latestDrillErr >= lr) return false;
      if(pmFailedAfterGame && pmBad >= lr) return false;
      if(pmMismatchAfterGame && pmLast >= lr) return false;
      return true;
    });
  }
  return false;
}

function refreshLiveScanResolution(scanObj){
  const sc = scanObj || GAME_SCAN;
  if(!sc) return;
  sc.lapsePks = new Set();
  sc.hesPks = new Set();
  sc.lapseByLineId = new Map();
  const lineIsNew = l => (typeof isNew === 'function') ? isNew(l) : !(ST[l.id] && ((ST[l.id].reps||0)>0 || (ST[l.id].lapses||0)>0 || ST[l.id].seen));
  if(sc.lapses){
    sc.lapses.forEach(e => {
      if(!e) return;
      e.resolved = isLiveSpotResolvedAfter(e.pk, e.lastTs, e.lines);
      if(e.resolved) return;
      if(e.pk) sc.lapsePks.add(e.pk);
      (e.lines || []).forEach(l => {
        if(!l || lineIsNew(l)) return;
        const cand = { count: e.count, lastTs: e.lastTs, pk: e.pk, k: e.k };
        const prev = sc.lapseByLineId.get(l.id);
        if(!prev || cand.count > prev.count || (cand.count === prev.count && cand.lastTs > prev.lastTs)){
          sc.lapseByLineId.set(l.id, cand);
        }
      });
    });
  }
  if(sc.hesitations){
    sc.hesitations.forEach(h => {
      if(!h) return;
      h.resolved = isLiveSpotResolvedAfter(h.pk, h.lastTs, h.line ? [h.line] : []);
      if(!h.resolved && h.pk) sc.hesPks.add(h.pk);
    });
  }
  if(sc.unseenByLineId && typeof ALL !== 'undefined' && Array.isArray(ALL)){
    const byId = new Map(ALL.map(l => [l.id, l]));
    for(const lineId of [...sc.unseenByLineId.keys()]){
      const l = byId.get(lineId);
      if(!l || !lineIsNew(l)) sc.unseenByLineId.delete(lineId);
    }
  }
}

function recomputeGameScan(){
  if(typeof GAME_CACHE !== 'undefined' && GAME_CACHE && Array.isArray(GAME_CACHE.games) && GAME_CACHE.games.length){
    GAME_SCAN = analyzeGames(GAME_CACHE.games, GAME_CACHE.user, S.gmFilter);
  } else if(typeof GAME_SCAN !== 'undefined' && GAME_SCAN && GAME_SCAN.source === 'raw'){
    if(typeof refreshLiveScanResolution === 'function') refreshLiveScanResolution(GAME_SCAN);
  } else {
    GAME_SCAN = null;
  }
  if(typeof recomputeCcBountiesFromCache === 'function') recomputeCcBountiesFromCache();
  return GAME_SCAN;
}

function verifyAltPrefixToKey(altMoves, targetPk){
  if(!Array.isArray(altMoves) || !altMoves.length || typeof targetPk !== 'string' || !targetPk) return null;
  let pos = startPos();
  const outMoves = [], outSans = [];
  for(let i = 0; i < altMoves.length; i++){
    const raw = altMoves[i];
    let lm = null;
    if(typeof raw === 'string'){
      lm = parseSAN(pos, raw);
    } else if(raw && typeof raw === 'object' && Number.isInteger(raw.from) && Number.isInteger(raw.to)){
      let reqPromo = undefined;
      if(raw.promo !== undefined && raw.promo !== null && raw.promo !== ''){
        if(typeof raw.promo !== 'string') return null;
        reqPromo = raw.promo.trim().toUpperCase();
        if(!['Q','R','B','N'].includes(reqPromo)) return null;
      }
      lm = userMove(pos, raw.from, raw.to, reqPromo);
      if(lm && reqPromo && lm.promo !== reqPromo) return null;
    }
    if(!lm) return null;
    outSans.push(moveToSAN(pos, lm));
    outMoves.push({ from: lm.from, to: lm.to, promo: lm.promo || '' });
    pos = makeMove(pos, lm);
  }
  if(posKey(pos) !== targetPk) return null;
  return { moves: outMoves, sans: outSans, pos };
}

// Keyed strictly by side + '|' + posKey and expected reply moveKeyOf(m) (never raw SAN, avoiding Ncb4 collisions).
function collectTranspositionHubs(opts){
  const o = opts || {};
  const gidFilter = (typeof o.gid === 'string' && o.gid) ? o.gid : '';
  const sideFilter = (o.side === 'w' || o.side === 'b') ? o.side : '';
  const now = Date.now();
  const tierRank = l => { const tr = tierOf(l); return tr === 'core' ? 0 : (tr === 'extra' ? 1 : (tr === 'alt' ? 2 : 3)); };
  const activeLines = ALL.filter(l =>
    l && isActiveLine(l) && tierOf(l) !== 'off' &&
    (!gidFilter || l.gid === gidFilter) &&
    (!sideFilter || l.side === sideFilter) &&
    Array.isArray(l.moves) && Array.isArray(l.keys) && l.moves.length >= 3
  );
  const byId = new Map(activeLines.map(l => [l.id, l]));
  const hubsMap = new Map();
  const mvSig = arr => arr.map(m => moveKeyOf(m)).join(',');

  const addHubCandidate = (side, hubPk, canonLine, targetPly, altRawMoves, meta) => {
    if(!canonLine || !Array.isArray(canonLine.moves) || !Array.isArray(canonLine.keys)) return;
    if(targetPly < 2 || targetPly >= canonLine.moves.length) return;
    if(((targetPly % 2 === 0) ? 'w' : 'b') !== side) return;
    if(canonLine.keys[targetPly] !== hubPk) return;
    const expMove = canonLine.moves[targetPly];
    const expMoveKey = moveKeyOf(expMove);
    if(!expMoveKey) return;
    const canonPrefixSig = mvSig(canonLine.moves.slice(0, targetPly));
    const verified = verifyAltPrefixToKey(altRawMoves, hubPk);
    if(!verified) return;
    const altPrefixSig = mvSig(verified.moves);
    if(!altPrefixSig || altPrefixSig === canonPrefixSig) return;
    const hubKey = side + '|' + hubPk;
    let hub = hubsMap.get(hubKey);
    const altExpMoveKey = meta.altExpMoveKey || expMoveKey;
    const altObj = {
      altMoves: verified.moves,
      altSans: verified.sans,
      altPrefixSig,
      altLineId: meta.altLineId || '',
      altGid: meta.altGid || '',
      altGroupName: meta.altGroupName || '',
      altExpMoveKey,
      crossGid: !!(meta.altGid && meta.altGid !== canonLine.gid),
      sameExpMove: meta.sameExpMove !== false,
      source: meta.source || 'rep',
      gameCount: meta.gameCount || 0
    };
    if(!hub){
      hub = {
        hubKey,
        hubPk,
        side,
        gid: canonLine.gid,
        line: canonLine,
        targetPly,
        expMove: { from: expMove.from, to: expMove.to, promo: expMove.promo || '' },
        expMoveKey,
        canonPrefixSig,
        alts: [],
        altSigSet: new Set()
      };
      hubsMap.set(hubKey, hub);
    } else if(tierRank(canonLine) < tierRank(hub.line)){
      hub.line = canonLine;
      hub.gid = canonLine.gid;
      hub.targetPly = targetPly;
      hub.expMove = { from: expMove.from, to: expMove.to, promo: expMove.promo || '' };
      hub.expMoveKey = expMoveKey;
      hub.canonPrefixSig = canonPrefixSig;
      hub.alts.forEach(a => {
        a.crossGid = !!(a.altGid && a.altGid !== hub.gid);
        a.sameExpMove = a.altExpMoveKey ? (a.altExpMoveKey === hub.expMoveKey) : false;
      });
    }
    altObj.crossGid = !!(altObj.altGid && altObj.altGid !== hub.gid);
    altObj.sameExpMove = altObj.altExpMoveKey ? (altObj.altExpMoveKey === hub.expMoveKey) : false;
    if(!hub.altSigSet.has(altPrefixSig) && altPrefixSig !== hub.canonPrefixSig){
      hub.altSigSet.add(altPrefixSig);
      hub.alts.push(altObj);
    } else if(meta.source === 'game'){
      const ex = hub.alts.find(a => a.altPrefixSig === altPrefixSig);
      if(ex){ ex.source = 'game'; ex.gameCount = Math.max(ex.gameCount, meta.gameCount || 1); }
    }
  };

  // Source 1: GAME_SCAN.transpositions (real games, highest priority)
  if(typeof GAME_SCAN !== 'undefined' && GAME_SCAN && GAME_SCAN.transpositions && typeof GAME_SCAN.transpositions.forEach === 'function'){
    GAME_SCAN.transpositions.forEach(tr => {
      if(!tr || !tr.returnPk || (tr.side !== 'w' && tr.side !== 'b')) return;
      if(sideFilter && tr.side !== sideFilter) return;
      let canonLine = (tr.line && tr.line.id && byId.get(tr.line.id)) || null;
      if(!canonLine && typeof ACTIVE_POS_INDEX !== 'undefined' && ACTIVE_POS_INDEX && ACTIVE_POS_INDEX[tr.side]){
        const ents = ACTIVE_POS_INDEX[tr.side].get(tr.returnPk) || [];
        const cands = [];
        for(let ei = 0; ei < ents.length; ei++){
          const ls = ents[ei].lines || [];
          for(let li = 0; li < ls.length; li++){
            const item = ls[li];
            if(item && item.l && byId.has(item.l.id)) cands.push(item.l);
          }
        }
        cands.sort((a, b) => tierRank(a) - tierRank(b));
        canonLine = cands[0] || null;
      }
      if(!canonLine) return;
      const rIdx = canonLine.keys.indexOf(tr.returnPk);
      if(rIdx < 0 || rIdx >= canonLine.moves.length) return;
      const rawAlt = (Array.isArray(tr.returnMoves) && tr.returnMoves.length)
        ? tr.returnMoves.slice()
        : ((Array.isArray(tr.returnPrefix) && tr.returnPrefix.length) ? tr.returnPrefix.slice() : null);
      if(!rawAlt || !rawAlt.length) return;
      let targetPly = rIdx;
      let targetPk = tr.returnPk;
      if(((rIdx % 2 === 0) ? 'w' : 'b') !== tr.side){
        if(rIdx + 1 >= canonLine.moves.length) return;
        const oppMv = canonLine.moves[rIdx];
        rawAlt.push({ from: oppMv.from, to: oppMv.to, promo: oppMv.promo || '' });
        targetPly = rIdx + 1;
        targetPk = canonLine.keys[targetPly];
      }
      if(targetPly === rIdx && tr.returnMoveKey && tr.returnMoveKey !== moveKeyOf(canonLine.moves[targetPly])) return;
      const trExpKey = (targetPly === rIdx && tr.returnMoveKey) ? tr.returnMoveKey : moveKeyOf(canonLine.moves[targetPly]);
      addHubCandidate(tr.side, targetPk, canonLine, targetPly, rawAlt, {
        source: 'game',
        gameCount: tr.count || 1,
        altLineId: '',
        altGid: tr.srcGid || tr.gid || '',
        altGroupName: 'Your Game',
        altExpMoveKey: trExpKey,
        sameExpMove: true
      });
    });
  }

  // Source 2: Repertoire-internal move-order transpositions (100% offline)
  const occByPos = new Map();
  for(let i = 0; i < activeLines.length; i++){
    const l = activeLines[i];
    const wt = l.side === 'w' ? 0 : 1;
    for(let k = wt; k < l.moves.length; k += 2){
      if(k < 2) continue;
      const pk = l.keys[k];
      if(!pk) continue;
      const mk = moveKeyOf(l.moves[k]);
      if(!mk) continue;
      const key = l.side + '|' + pk;
      let arr = occByPos.get(key);
      if(!arr){ arr = []; occByPos.set(key, arr); }
      arr.push({
        line: l,
        k,
        mk,
        prefixSig: mvSig(l.moves.slice(0, k))
      });
    }
  }
  occByPos.forEach((arr, key) => {
    if(arr.length < 2) return;
    const sep = key.indexOf('|');
    const side = key.slice(0, sep);
    const hubPk = key.slice(sep + 1);
    const sorted = arr.slice().sort((a, b) => tierRank(a.line) - tierRank(b.line) || a.k - b.k);
    const canon = sorted[0];
    const altCands = sorted.slice(1).filter(x => x.prefixSig !== canon.prefixSig && x.mk === canon.mk);
    if(!altCands.length) return;
    const cFirst = canon.prefixSig.split(',').slice(0, 2).join(',');
    altCands.sort((a, b) => {
      const ac = a.line.gid !== canon.line.gid ? 1 : 0;
      const bc = b.line.gid !== canon.line.gid ? 1 : 0;
      if(ac !== bc) return bc - ac;
      const ad = a.prefixSig.split(',').slice(0, 2).join(',') !== cFirst ? 1 : 0;
      const bd = b.prefixSig.split(',').slice(0, 2).join(',') !== cFirst ? 1 : 0;
      return bd - ad;
    });
    const seenAltSigs = new Set();
    for(let j = 0; j < altCands.length && seenAltSigs.size < 3; j++){
      const alt = altCands[j];
      if(seenAltSigs.has(alt.prefixSig)) continue;
      seenAltSigs.add(alt.prefixSig);
      addHubCandidate(side, hubPk, canon.line, canon.k, alt.line.moves.slice(0, alt.k), {
        source: 'rep',
        gameCount: 0,
        altLineId: alt.line.id,
        altGid: alt.line.gid,
        altGroupName: alt.line.group || alt.line.gid || '',
        altExpMoveKey: alt.mk,
        sameExpMove: alt.mk === canon.mk
      });
    }
  });

  const hubs = [];
  hubsMap.forEach(h => {
    const validAlts = h.alts.filter(a => a.altPrefixSig !== h.canonPrefixSig);
    if(!validAlts.length) return;
    if(o.hubPk && h.hubPk !== o.hubPk) return;
    validAlts.sort((a, b) => {
      const ag = a.source === 'game' ? 1 : 0;
      const bg = b.source === 'game' ? 1 : 0;
      if(ag !== bg) return bg - ag;
      if(a.gameCount !== b.gameCount) return b.gameCount - a.gameCount;
      if(a.crossGid !== b.crossGid) return (b.crossGid ? 1 : 0) - (a.crossGid ? 1 : 0);
      return 0;
    });
    const bestAlt = validAlts[0];
    const isGame = bestAlt.source === 'game';
    const weakBonus = (typeof isAutoPos === 'function' && !isAutoPos(h.hubPk, now, h.expMove)) ? 4 : 0;
    const coreBonus = tierOf(h.line) === 'core' ? 8 : 0;
    const depthBonus = (h.targetPly >= 4 && h.targetPly <= 16) ? 4 : 0;
    const score = (isGame ? (100 + bestAlt.gameCount * 10) : 0)
      + (bestAlt.crossGid ? 12 : 0)
      + coreBonus + depthBonus + weakBonus + Math.min(5, validAlts.length * 2);
    hubs.push({
      hubKey: h.hubKey,
      hubPk: h.hubPk,
      side: h.side,
      gid: h.gid,
      crossGid: bestAlt.crossGid,
      source: bestAlt.source,
      gameCount: bestAlt.gameCount,
      line: h.line,
      targetPly: h.targetPly,
      expMove: h.expMove,
      expMoveKey: h.expMoveKey,
      altMoves: bestAlt.altMoves,
      altSans: bestAlt.altSans,
      altLineId: bestAlt.altLineId,
      altGroupName: bestAlt.altGroupName,
      canonPrefixSig: h.canonPrefixSig,
      altPrefixSig: bestAlt.altPrefixSig,
      score
    });
  });
  hubs.sort((a, b) => b.score - a.score || b.gameCount - a.gameCount);
  const lim = Math.max(1, Math.min(50, o.limit || 20));
  return hubs.slice(0, lim);
}

// Save a new line (moves from move 1) into a group; auto-tier keeps "one position = one answer"
function saveNewLine(gid, sans, name, note){
  const g=allGroups().find(x=>x.id===gid); if(!g) return null;
  const clean=s=>s.replace(/[+#!?]/g,'');
  const sig=sans.map(clean).join(' ');
  const dup=ALL.find(l=>l.gid===gid && (()=>{ const s=l.sans.map(clean).join(' '); return s===sig || s.startsWith(sig+' '); })());
  if(dup){ setMsg('Already covered by \"'+dup.n+'\".','info'); render(); return dup; }
  const line={gid, id:gid+'_gm_'+Date.now().toString(36)+Math.floor(Math.random()*1e3), n:name, m:formatMovesStr(sans), i:note||'', k:''};
  const c=compile(line); if(c.err){ setMsg('Could not save: '+c.err,'bad'); render(); return null; }
  PATCHES.added=PATCHES.added||[]; PATCHES.added.push(line);
  reconcilePatchesAgainstData(); savePatches(); rebuildRepertoire(); refreshDailySnap(); persistRepertoireToDisk();
  buildTabs(); buildStructSel(); buildSel();
  const saved=ALL.find(x=>x.id===line.id);
  if(saved){
    if(tierOf(saved)==='alt'){
      const cf=findCoreConflict(saved) || findCoreConflictRaw(saved.side, saved.keys, saved.moves, saved.id, {sameGidOnly: saved.gid});
      if(cf) setMsg('\u2194 Saved as Alt \u2014 at '+plyLabel(cf.ply, saved.sans[cf.ply])+' your Core line \"'+cf.line.n+'\" plays '+cf.san+' instead.','info');
      else setMsg('\u2194 Saved \"'+saved.n+'\" to '+g.name+' as Alt.','info');
    } else setMsg('\u2705 Added \"'+saved.n+'\" to '+g.name+' (Core) \u2014 it will come up as a new line.','ok');
  }
  render();
  return saved;
}


const REP_UI = { open:false, expanded:new Set(), qByGid:{}, isNewProfile:false };
function groupMode(g){
  if(!S.activeGids.includes(g.id)) return 'off';
  const sound = (g.ok || []).filter(l => l.k !== 'p');
  if(!sound.length) return 'core';
  const coreCnt = sound.filter(l => tierOf(l)==='core').length;
  return coreCnt > 0 ? 'core' : 'side';
}
function openRepCustomizer(isNewProfile){
  REP_UI.open = true; REP_UI.isNewProfile = !!isNewProfile;
  const modal = $('repModal'); if(!modal) return;
  $('repModalTitle').textContent = isNewProfile
    ? ('Pick Core & Sidelines · ' + currentProfile().name)
    : ('Core & Sidelines · ' + currentProfile().name);
  modal.style.display = 'flex';
  renderRepCustomizer();
}
function finalizeRepCustomizer(skipStartLine){
  REP_UI.open = false; REP_UI.isNewProfile = false;
  const modal = $('repModal'); if(modal) modal.style.display = 'none';
  cancelBlitzRun();
  if(typeof exitSpotDrill === 'function') exitSpotDrill();
  saveProfileTiers(); savePrefs();
  S.retryQ = []; S.retryQueuedAt = {}; S.retryPly = {}; S.retryLeft = {}; S.spotOnly.clear(); S.treePath = []; S.subtreeFilter = null; S.treeView = 'tree'; S.treeContrast = null; S.lesson = null;
  rebuildRepertoire(); refreshDailySnap(); renderActiveMixChips(); buildTabs(); buildStructSel(); buildSel();
  const gmOut = $('gmOut');
  if(gmOut && gmOut.style.display !== 'none' && typeof refreshGameScanAfterChange === 'function'){
    refreshGameScanAfterChange();
  }
  if(skipStartLine !== true) startLine(true);
}
function closeRepCustomizer(){ penalizeIfDirty(); finalizeRepCustomizer(false); }
function formatLinePreview(l){
  if(l && l.bp > 2 && l.sans && l.sans.length){
    const p0 = Math.max(0, l.bp - 1);
    const out = [];
    for(let k = p0; k < l.sans.length && out.length < 10; k++){
      if(k % 2 === 0) out.push((Math.floor(k/2)+1)+'.'+l.sans[k]);
      else if(k === p0) out.push((Math.floor(k/2)+1)+'...'+l.sans[k]);
      else out.push(l.sans[k]);
    }
    return ('… ' + out.join(' ')).slice(0, 58);
  }
  return String((l && l.m) || '').slice(0, 58);
}
function renderRepCustomizer(){
  const body = $('repBody'); if(!body) return;
  const allG = allGroups();
  const actLines = ALL.filter(isActiveLine);
  const coreCnt = actLines.filter(l => tierOf(l)==='core').length;
  const sideCnt = actLines.filter(l => { const t=tierOf(l); return t==='extra'||t==='alt'; }).length;
  const offCnt = actLines.filter(l => tierOf(l)==='off').length;
  $('repSummary').textContent = S.activeGids.length+'/'+allG.length+' openings active · '+coreCnt+' Core · '+sideCnt+' Sidelines'+(offCnt?' · '+offCnt+' skipped':'');
  const nMeta = (typeof getProfilePresetMeta === 'function') ? getProfilePresetMeta('nara') : { shortLabel: '♞ Nara' };
  const yMeta = (typeof getProfilePresetMeta === 'function') ? getProfilePresetMeta('yatta') : { shortLabel: '🐉 Yatta' };
  const ysMeta = (typeof getProfilePresetMeta === 'function') ? getProfilePresetMeta('yatta_starter') : { shortLabel: '🐉 Starter' };
  $('repPresets').innerHTML =
    '<button data-rp="nara">' + escHtml(nMeta.shortLabel) + '</button>' +
    '<button data-rp="yatta">' + escHtml(yMeta.shortLabel) + '</button>' +
    '<button data-rp="yatta_starter">' + escHtml(ysMeta.shortLabel) + '</button>' +
    '<button data-rp="round_yatta">+ e4/e5 &amp; Reti</button>' +
    '<button data-rp="core_only">Essentials (Core only)</button>' +
    '<button data-rp="reset">Reset overrides</button>';
  $('repPresets').querySelectorAll('[data-rp]').forEach(b=>{
    b.onclick = () => {
      const k = b.dataset.rp;
      if(k==='nara' || k==='yatta' || k==='yatta_starter'){
        if(!applyProfilePreset(k, { resetTiers: 'preset', confirmOnTiers: true })) return;
      } else if(k==='round_yatta'){
        const added = (typeof applyRoundOutOpenings === 'function') ? applyRoundOutOpenings() : [];
        if(typeof showToast === 'function'){
          showToast(added.length ? ('Added ' + added.length + ' opening' + (added.length > 1 ? 's' : '') + ' (' + added.join(', ') + ')') : 'Petroff, Philidor, e4/e5 Sidelines & Reti already active');
        }
      } else if(k==='core_only'){
        ALL.forEach(l => {
          const bt = l.t||(l.k==='p'?'trap':'core');
          const curT = tierOf(l);
          if(bt!=='core' || curT==='extra' || curT==='alt') PROFILE_TIERS[l.id] = 'off';
          else if(hasOwn(PROFILE_TIERS, l.id)){
            const prevTier = PROFILE_TIERS[l.id];
            delete PROFILE_TIERS[l.id];
            if(l.keys && l.moves && findCoreConflictRaw(l.side, l.keys, l.moves, l.id, isActiveLine(l) ? undefined : { sameGidOnly: l.gid })){
              PROFILE_TIERS[l.id] = prevTier;
            }
          }
        });
        saveProfileTiers(); savePrefs();
      } else if(k==='reset'){
        PROFILE_TIERS = {};
        saveProfileTiers(); savePrefs();
      }
      rebuildRepertoire(); if(typeof renderActiveMixChips==='function') renderActiveMixChips(); renderRepCustomizer();
    };
  });

  const { conflicts, conflictGids } = findActiveConflicts();
  const warn = $('repWarn');
  if(conflicts.length){
    warn.style.display = 'block';
    warn.innerHTML = '<b>Conflict in active Core:</b> ' + conflicts.slice(0,3).map(c=>{
      const mv = Math.floor(c.ply/2)+1+(c.ply%2?'...':'.');
      return escHtml(c.a.group)+' ('+mv+' '+escHtml(c.sanA)+') vs '+escHtml(c.b.group)+' ('+mv+' '+escHtml(c.sanB)+')';
    }).join(' · ');
  } else {
    warn.style.display = 'none';
  }

  function renderGrp(g){
    const gm = groupMode(g);
    const gl = g.ok || [];
    const gc = gl.filter(l => tierOf(l)==='core').length;
    const gs = gl.filter(l => { const t=tierOf(l); return t==='extra'||t==='alt'; }).length;
    const go = gl.filter(l => tierOf(l)==='off').length;
    const exp = REP_UI.expanded.has(g.id);
    const cf = gm==='core' && conflictGids.has(g.id);
    const isFocused = Array.isArray(S.focusGids) && S.focusGids.includes(g.id);
    const q = (REP_UI.qByGid[g.id] || '').trim().toLowerCase();
    const shownLines = q ? gl.filter(l => (l.n+' '+l.m).toLowerCase().includes(q)) : gl;
    const lHtml = exp ? ('<div class="rm-lines">' +
      '<div class="rm-lbar">' +
        '<input type="text" placeholder="Filter '+escHtml(g.name)+' lines…" value="'+escHtml(REP_UI.qByGid[g.id]||'')+'" data-rq="'+escHtml(g.id)+'">' +
        '<button data-rba="'+escHtml(g.id)+'|core">All Core</button>' +
        '<button data-rba="'+escHtml(g.id)+'|extra">All Side</button>' +
        '<button data-rba="'+escHtml(g.id)+'|reset">Reset</button>' +
      '</div>' +
      shownLines.map(l => {
        const tRaw = tierOf(l);
        const t = (typeof VALID_TIERS !== 'undefined' && VALID_TIERS.has(tRaw)) ? tRaw : (l.k==='p'?'trap':'core');
        const tLbl = (typeof TIER_LBL !== 'undefined' && hasOwn(TIER_LBL, t)) ? TIER_LBL[t] : t;
        return '<div class="rm-lrow">' +
          '<div class="rm-lmeta"><div class="rm-lname">'+escHtml(l.n)+'</div><div class="rm-lmv">'+escHtml(formatLinePreview(l))+'</div></div>' +
          '<button class="pill tier-pill rm-ltier t-'+escHtml(t)+'" data-rlid="'+escHtml(l.id)+'">'+escHtml(tLbl)+'</button>' +
        '</div>';
      }).join('') +
    '</div>') : '';

    return '<div class="rm-grp'+(cf?' conflict':'')+(exp?' is-exp':'')+'">' +
      '<div class="rm-top">' +
        '<div class="rm-info"><div class="rm-name">'+escHtml(g.name)+'</div><div class="rm-cnt">'+gc+' Core · '+gs+' Side'+(go?' · '+go+' skip':'')+'</div></div>' +
        (gm!=='off' ? '<button class="rm-star'+(isFocused?' on':'')+'" data-rfocus="'+escHtml(g.id)+'" title="Focus opening (2:1 new-line priority)">'+(isFocused?'★':'☆')+'</button>' : '') +
        '<div class="rm-seg">' +
          '<button class="'+(gm==='core'?'on-core':'')+'" data-rgm="'+escHtml(g.id)+'|core">Core</button>' +
          '<button class="'+(gm==='side'?'on-side':'')+'" data-rgm="'+escHtml(g.id)+'|side">Side</button>' +
          '<button class="'+(gm==='off'?'on-off':'')+'" data-rgm="'+escHtml(g.id)+'|off">Off</button>' +
        '</div>' +
        '<button class="rm-exp" data-rexp="'+escHtml(g.id)+'">'+(exp?'Hide ▴':'Lines ▾')+'</button>' +
      '</div>' + lHtml +
    '</div>';
  }

  const whiteG = allG.filter(g=>g.side==='w'), blackG = allG.filter(g=>g.side==='b');
  body.innerHTML = '<div class="act-grp-lbl">♙ As White</div>' + whiteG.map(renderGrp).join('') +
    '<div class="act-grp-lbl" style="margin-top:8px">♟ As Black</div>' + blackG.map(renderGrp).join('');

  body.querySelectorAll('[data-rfocus]').forEach(b=>{
    b.onclick = () => {
      const gid = b.dataset.rfocus;
      if(!Array.isArray(S.focusGids)) S.focusGids = [];
      if(S.focusGids.includes(gid)) S.focusGids = S.focusGids.filter(id=>id!==gid);
      else S.focusGids = S.focusGids.concat([gid]);
      savePrefs();
      if(typeof renderActiveMixChips==='function') renderActiveMixChips();
      renderRepCustomizer();
    };
  });
  body.querySelectorAll('[data-rgm]').forEach(b=>{
    b.onclick = () => {
      const [gid, mode] = b.dataset.rgm.split('|');
      const g = allG.find(x=>x.id===gid); if(!g) return;
      if(mode==='off'){
        if(S.activeGids.length > 1) S.activeGids = S.activeGids.filter(id=>id!==gid);
      } else {
        if(!S.activeGids.includes(gid)) S.activeGids.push(gid);
        (g.ok||[]).forEach(l=>{
          if(l.k==='p') return;
          if(mode==='core'){
            if(PROFILE_TIERS[l.id]==='extra'||PROFILE_TIERS[l.id]==='off') delete PROFILE_TIERS[l.id];
          } else if(mode==='side'){
            PROFILE_TIERS[l.id] = 'extra';
          }
        });
      }
      saveProfileTiers(); savePrefs(); rebuildRepertoire();
      if(typeof seedPosM === 'function') seedPosM();
      renderRepCustomizer();
    };
  });
  body.querySelectorAll('[data-rexp]').forEach(b=>{
    b.onclick = () => {
      const gid = b.dataset.rexp;
      if(REP_UI.expanded.has(gid)) REP_UI.expanded.delete(gid); else REP_UI.expanded.add(gid);
      renderRepCustomizer();
    };
  });
  body.querySelectorAll('[data-rq]').forEach(inp=>{
    inp.oninput = () => { REP_UI.qByGid[inp.dataset.rq] = inp.value; const pos=inp.selectionStart; const gid=inp.dataset.rq; renderRepCustomizer(); let nx=null; const rqs=body.querySelectorAll('[data-rq]'); for(let i=0;i<rqs.length;i++){ if(rqs[i].dataset.rq===gid){ nx=rqs[i]; break; } } if(nx){ nx.focus(); try{ nx.setSelectionRange(pos,pos); }catch(e){} } };
  });
  body.querySelectorAll('[data-rba]').forEach(b=>{
    b.onclick = () => {
      const [gid, act] = b.dataset.rba.split('|');
      const g = allG.find(x=>x.id===gid); if(!g) return;
      const promotedIdx = new Map();
      (g.ok||[]).forEach(l=>{
        if(act==='reset') delete PROFILE_TIERS[l.id];
        else if(act==='extra'){ if(l.k!=='p') PROFILE_TIERS[l.id] = 'extra'; }
        else if(act==='core'){
          if(l.k!=='p'){
            const prevT = PROFILE_TIERS[l.id];
            delete PROFILE_TIERS[l.id];
            let cf = findCoreConflictRaw(l.side, l.keys, l.moves, l.id, isActiveLine(l) ? undefined : {sameGidOnly: l.gid});
            if(!cf && l.keys){
              for(let k=(l.side==='w'?0:1); k<l.moves.length; k+=2){
                const prev = promotedIdx.get(l.keys[k]);
                const mv = l.moves[k];
                const mk = mv.from+'-'+mv.to+(mv.promo||'');
                if(prev && prev !== mk){ cf = true; break; }
              }
            }
            if(cf){ PROFILE_TIERS[l.id] = (prevT==='alt' || l.t==='alt') ? 'alt' : (prevT || 'alt'); }
            else {
              if(tierOf(l)!=='core') PROFILE_TIERS[l.id] = 'core';
              if(l.keys){
                for(let k=(l.side==='w'?0:1); k<l.moves.length; k+=2){
                  const mv = l.moves[k];
                  promotedIdx.set(l.keys[k], mv.from+'-'+mv.to+(mv.promo||''));
                }
              }
            }
          }
        }
      });
      saveProfileTiers(); rebuildRepertoire();
      if(typeof seedPosM === 'function') seedPosM();
      renderRepCustomizer();
    };
  });
  body.querySelectorAll('[data-rlid]').forEach(b=>{
    b.onclick = () => {
      const l = ALL.find(x=>x.id===b.dataset.rlid); if(!l) return;
      const order = l.k==='p' ? ['extra','trap','off'] : ['core','extra','trap','off'];
      const cur = tierOf(l);
      const idx = order.indexOf(cur);
      let nx = (cur==='alt' || idx<0) ? order[0] : order[(idx+1)%order.length];
      if(!setLineTier(l, nx) && nx==='core') setLineTier(l, 'extra');
      renderRepCustomizer();
    };
  });
}

function buildSiblingContrast(hubPk, side, moveKeyA, moveKeyB, opts){
  if(typeof hubPk !== 'string' || !hubPk) return null;
  if(side !== 'w' && side !== 'b') return null;
  const o = isPlainObj(opts) ? opts : {};
  const pool = Array.isArray(o.lines)
    ? o.lines
    : ALL.filter(l => l && l.side === side && isActiveLine(l) && tierOf(l) !== 'off' && (!o.gid || l.gid === o.gid));
  const ovRe = (typeof OVERLAY_RE !== 'undefined' && OVERLAY_RE instanceof RegExp)
    ? OVERLAY_RE
    : /^([gbr]:(?!([a-h][1-8])-\2$)[a-h][1-8]-[a-h][1-8]|r:[a-h][1-8])$/;

  const sanAt = (l, idx) => (Array.isArray(l.sans) && typeof l.sans[idx] === 'string') ? l.sans[idx] : '';
  const hasNonEmptyC = (cObj) => {
    if(!isPlainObj(cObj)) return false;
    const ks = Object.keys(cObj);
    for(let i = 0; i < ks.length; i++){
      const k = ks[i];
      if(isSafeMapKey(k) && hasOwn(cObj, k) && typeof cObj[k] === 'string' && cObj[k].trim().length > 0) return true;
    }
    return false;
  };
  const cleanArrows = (l) => {
    const raw = (l && isPlainObj(l.p) && Array.isArray(l.p.a)) ? l.p.a : [];
    const out = [], seen = new Set();
    for(let i = 0; i < raw.length; i++){
      const tok = raw[i];
      if(typeof tok !== 'string' || !ovRe.test(tok) || seen.has(tok)) continue;
      seen.add(tok);
      out.push(tok);
      if(out.length >= 4) break;
    }
    return out;
  };
  const tierRank = t => t === 'core' ? 0 : (t === 'extra' || t === 'alt' ? 1 : (t === 'trap' ? 2 : 3));
  const metaRank = (hasP, hasC) => (hasP && hasC) ? 0 : (hasP ? 1 : 2);
  const cmpRep = (x, y) => {
    if(x.actRank !== y.actRank) return x.actRank - y.actRank;
    if(x.tRank !== y.tRank) return x.tRank - y.tRank;
    if(x.mRank !== y.mRank) return x.mRank - y.mRank;
    if(x.len !== y.len) return x.len - y.len;
    if(x.id !== y.id) return x.id < y.id ? -1 : 1;
    return 0;
  };

  const buckets = new Map();
  for(let i = 0; i < pool.length; i++){
    const l = pool[i];
    if(!l || typeof l !== 'object') continue;
    if(l.side && l.side !== side) continue;
    if(!Array.isArray(l.keys) || !Array.isArray(l.moves)) continue;
    let hubPly = -1;
    for(let p = 0; p < l.moves.length - 1; p++){
      if(l.keys[p] !== hubPk) continue;
      if(((p % 2 === 0) ? 'w' : 'b') !== side){
        hubPly = p;
        break;
      }
    }
    if(hubPly < 0) continue;
    const mk = moveKeyOf(l.moves[hubPly]);
    const userMk = moveKeyOf(l.moves[hubPly + 1]);
    if(!mk || !userMk) continue;

    const t = tierOf(l);
    const hasP = isPlainObj(l.p) && Object.keys(l.p).length > 0;
    const hasC = hasNonEmptyC(l.c);
    const arrows = cleanArrows(l);
    const st = (hasP && typeof l.p.st === 'string') ? l.p.st.trim() : '';
    const cand = {
      l,
      hubPly,
      mk,
      oppSan: sanAt(l, hubPly),
      userMk,
      userSan: sanAt(l, hubPly + 1),
      st,
      hasP,
      arrows,
      arrowsSig: arrows.slice().sort().join(','),
      actRank: isActiveLine(l) ? 0 : 1,
      tRank: tierRank(t),
      mRank: metaRank(hasP, hasC),
      len: l.moves.length,
      id: typeof l.id === 'string' ? l.id : ''
    };
    let lineErrW = 0;
    const errPk = l.keys[hubPly + 1];
    if(typeof POS_ERR !== 'undefined' && POS_ERR && typeof posErrStatus === 'function' && t !== 'off' && isSafeMapKey(errPk) && hasOwn(POS_ERR, errPk) && !isNonCorePosConflict(l, errPk, l.moves[hubPly + 1])){
      const stErr = posErrStatus(POS_ERR[errPk], Date.now());
      if(stErr && stErr.tier !== 'fixed' && stErr.weight > 0) lineErrW = stErr.weight;
    }
    let bucket = buckets.get(mk);
    if(!bucket){
      bucket = { mk, lineCount: 0, coreCount: 0, errWeight: 0, rep: cand };
      buckets.set(mk, bucket);
    } else if(cmpRep(cand, bucket.rep) < 0){
      bucket.rep = cand;
    }
    bucket.lineCount++;
    if(t === 'core') bucket.coreCount++;
    if(isActiveLine(l) && lineErrW > bucket.errWeight) bucket.errWeight = lineErrW;
  }

  if(buckets.size < 2) return null;

  const allSorted = [...buckets.values()].sort((x, y) => {
    if(x.coreCount !== y.coreCount) return y.coreCount - x.coreCount;
    if((x.errWeight || 0) !== (y.errWeight || 0)) return (y.errWeight || 0) - (x.errWeight || 0);
    if(x.lineCount !== y.lineCount) return y.lineCount - x.lineCount;
    if(x.rep.oppSan !== y.rep.oppSan) return x.rep.oppSan < y.rep.oppSan ? -1 : 1;
    return x.mk < y.mk ? -1 : (x.mk > y.mk ? 1 : 0);
  });

  const pickFrom = allSorted.slice(0, 6);
  const reqA = (typeof moveKeyA === 'string' && buckets.has(moveKeyA)) ? buckets.get(moveKeyA) : null;
  const reqB = (typeof moveKeyB === 'string' && buckets.has(moveKeyB)) ? buckets.get(moveKeyB) : null;
  let bA = reqA;
  let bB = (reqB && reqB !== bA) ? reqB : null;

  const findPartner = (anchor, list) => {
    const preds = [
      x => x.rep.userMk !== anchor.rep.userMk,
      x => x.rep.st !== anchor.rep.st,
      x => x.rep.arrowsSig !== anchor.rep.arrowsSig
    ];
    for(let p = 0; p < preds.length; p++){
      for(let i = 0; i < list.length; i++){
        if(list[i] !== anchor && preds[p](list[i])) return list[i];
      }
    }
    for(let i = 0; i < list.length; i++){
      if(list[i] !== anchor) return list[i];
    }
    return null;
  };

  if(!bA && !bB){
    const preds = [
      (x, y) => x.rep.userMk !== y.rep.userMk,
      (x, y) => x.rep.st !== y.rep.st,
      (x, y) => x.rep.arrowsSig !== y.rep.arrowsSig
    ];
    outer:
    for(let p = 0; p < preds.length; p++){
      for(let i = 0; i < pickFrom.length; i++){
        for(let j = i + 1; j < pickFrom.length; j++){
          if(preds[p](pickFrom[i], pickFrom[j])){
            bA = pickFrom[i];
            bB = pickFrom[j];
            break outer;
          }
        }
      }
    }
    if(!bA || !bB){
      bA = pickFrom[0];
      bB = pickFrom[1];
    }
  } else if(bA && !bB){
    bB = findPartner(bA, pickFrom) || findPartner(bA, allSorted);
  } else if(!bA && bB){
    bA = findPartner(bB, pickFrom) || findPartner(bB, allSorted);
  }

  if(!bA || !bB || bA === bB) return null;

  const replyBuckets = pickFrom.slice();
  [bA, bB].forEach(bk => {
    if(!bk || replyBuckets.includes(bk)) return;
    if(replyBuckets.length < 6){
      replyBuckets.push(bk);
    } else {
      let slot = replyBuckets.length - 1;
      while(slot >= 0 && (replyBuckets[slot] === bA || replyBuckets[slot] === bB)) slot--;
      if(slot >= 0) replyBuckets[slot] = bk;
    }
  });

  const buildSide = (bucket) => {
    const r = bucket.rep;
    const line = r.l;
    let moveNote = '';
    if(isPlainObj(line.c)){
      for(let k = r.hubPly; k <= r.hubPly + 3; k++){
        const sk = String(k);
        if(hasOwn(line.c, sk) && typeof line.c[sk] === 'string' && line.c[sk].trim()){
          moveNote = line.c[sk].trim();
          break;
        }
      }
    }
    const plan = (r.hasP && ['g','b','r','w'].some(fk => typeof line.p[fk] === 'string' && line.p[fk].trim()))
      ? {
          g: typeof line.p.g === 'string' ? line.p.g : '',
          b: typeof line.p.b === 'string' ? line.p.b : '',
          r: typeof line.p.r === 'string' ? line.p.r : '',
          w: typeof line.p.w === 'string' ? line.p.w : ''
        }
      : null;
    const fallbackNote = (!plan && typeof line.i === 'string') ? line.i : '';
    const synthPlan = !plan ? synthesizeFallbackPlan(line) : null;
    return {
      mk: bucket.mk,
      oppSan: r.oppSan,
      userMk: r.userMk,
      userSan: r.userSan,
      line,
      st: r.st,
      plan,
      fallbackNote,
      synthPlan,
      moveNote,
      arrows: r.arrows.slice(),
      lineCount: bucket.lineCount,
      coreCount: bucket.coreCount
    };
  };

  const sideA = buildSide(bA);
  const sideB = buildSide(bB);
  const replyDiffers = sideA.userMk !== sideB.userMk;
  const setA = new Set(sideA.arrows);
  const setB = new Set(sideB.arrows);
  const shared = [], onlyA = [], onlyB = [];
  for(let i = 0; i < sideA.arrows.length; i++){
    const tok = sideA.arrows[i];
    if(setB.has(tok)){
      if(shared.length < 4) shared.push(tok);
    } else if(onlyA.length < 4){
      onlyA.push(tok);
    }
  }
  for(let i = 0; i < sideB.arrows.length; i++){
    const tok = sideB.arrows[i];
    if(!setA.has(tok) && onlyB.length < 4) onlyB.push(tok);
  }
  const diffOverlays = [];
  const reOvDiff = (typeof OVERLAY_RE !== 'undefined') ? OVERLAY_RE : /^([gbr]:(?!([a-h][1-8])-\2$)[a-h][1-8]-[a-h][1-8]|r:[a-h][1-8])$/;
  const pushDiffOv = tok => {
    if(typeof tok === 'string' && reOvDiff.test(tok) && !diffOverlays.includes(tok)) diffOverlays.push(tok);
  };
  const oppMvA = bA.rep.l.moves[bA.rep.hubPly];
  const oppMvB = bB.rep.l.moves[bB.rep.hubPly];
  const usrMvA = bA.rep.l.moves[bA.rep.hubPly + 1];
  const usrMvB = bB.rep.l.moves[bB.rep.hubPly + 1];
  if(oppMvA && oppMvB && typeof sqNameOf === 'function'){
    if(oppMvA.to !== oppMvB.to){
      pushDiffOv('r:' + sqNameOf(oppMvA.to));
      pushDiffOv('r:' + sqNameOf(oppMvB.to));
    } else if(oppMvA.from !== oppMvB.from){
      pushDiffOv('r:' + sqNameOf(oppMvA.from));
      pushDiffOv('r:' + sqNameOf(oppMvB.from));
    }
  }
  if(replyDiffers){
    if(usrMvA && usrMvA.from !== usrMvA.to && typeof sqNameOf === 'function'){
      pushDiffOv('g:' + sqNameOf(usrMvA.from) + '-' + sqNameOf(usrMvA.to));
    }
    if(usrMvB && usrMvB.from !== usrMvB.to && typeof sqNameOf === 'function' && (!usrMvA || usrMvB.from !== usrMvA.from || usrMvB.to !== usrMvA.to)){
      pushDiffOv('b:' + sqNameOf(usrMvB.from) + '-' + sqNameOf(usrMvB.to));
    }
  }

  return {
    hubPk,
    side,
    hubPly: Math.min(bA.rep.hubPly, bB.rep.hubPly),
    replies: replyBuckets.map(b => ({
      mk: b.mk,
      san: b.rep.oppSan,
      lineCount: b.lineCount,
      coreCount: b.coreCount,
      st: b.rep.st
    })),
    a: sideA,
    b: sideB,
    replyDiffers,
    structDiffers: !!(sideA.st && sideB.st && sideA.st !== sideB.st),
    arrows: { shared, onlyA, onlyB, diff: diffOverlays }
  };
}

// ======================= CHESS.COM SEALED ARCHIVE SYNC, BOUNTIES & KILLS =======================
function ccMonthCacheKey(uLower, year, mm){
  return 'reps.cc.' + String(uLower || '').trim().toLowerCase() + '.' + year + '_' + mm;
}

function pruneCcMonthCache(maxKeep, excludeKey){
  const limit = Math.max(0, Math.floor(maxKeep || 6));
  try{
    const keys = [];
    for(let i = 0; i < localStorage.length; i++){
      const k = localStorage.key(i);
      if(!k || !k.startsWith('reps.cc.') || k === excludeKey) continue;
      let ts = 0;
      const ymMatch = k.match(/_(\d{4})_(\d{2})$/);
      const ymNum = ymMatch ? (parseInt(ymMatch[1], 10) * 100 + parseInt(ymMatch[2], 10)) : 0;
      try{
        const p = JSON.parse(localStorage.getItem(k) || 'null');
        ts = (p && typeof p.fetchedAtMs === 'number') ? p.fetchedAtMs : 0;
      }catch(e){}
      keys.push({ k, ymNum, ts });
    }
    keys.sort((a, b) => (b.ymNum - a.ymNum) || (b.ts - a.ts));
    for(let i = limit; i < keys.length; i++){
      localStorage.removeItem(keys[i].k);
    }
  }catch(e){}
}

function evictOldestCcMonthCache(keepKey){
  try{
    const keys = [];
    for(let i = 0; i < localStorage.length; i++){
      const k = localStorage.key(i);
      if(k && k.startsWith('reps.cc.') && k !== keepKey){
        let ts = 0;
        try{
          const p = JSON.parse(localStorage.getItem(k) || 'null');
          ts = (p && typeof p.fetchedAtMs === 'number') ? p.fetchedAtMs : 0;
        }catch(e){}
        keys.push({ k, ts });
      }
    }
    keys.sort((a, b) => a.ts - b.ts);
    if(keys.length){
      localStorage.removeItem(keys[0].k);
      return true;
    }
  }catch(e){}
  return false;
}

function writeCcMonthCacheSafe(cacheKey, obj){
  pruneCcMonthCache(5, cacheKey);
  const payload = JSON.stringify(obj);
  try{
    localStorage.setItem(cacheKey, payload);
    pruneCcMonthCache(6, '');
    return true;
  }catch(e){
    if(evictOldestCcMonthCache(cacheKey)){
      try{
        localStorage.setItem(cacheKey, payload);
        pruneCcMonthCache(6, '');
        return true;
      }catch(e2){}
    }
  }
  return false;
}

const CC_DRAW_RESULTS = new Set(['agreed', 'repetition', 'stalemate', 'insufficient', '50move', 'timevsinsufficient']);

async function fetchChessComMonthArchive(uLower, year, month1To12, opts){
  const o = (opts && typeof opts === 'object') ? opts : {};
  const cleanUser = String(uLower || '').trim().toLowerCase();
  const mm = String(month1To12).padStart(2, '0');
  const cacheKey = ccMonthCacheKey(cleanUser, year, mm);
  const nowMs = (typeof o.nowMs === 'number' && Number.isFinite(o.nowMs)) ? o.nowMs : Date.now();
  const monthEndUtcMs = Date.UTC(year, month1To12, 1) - 1;

  let cached = null;
  try{
    const raw = localStorage.getItem(cacheKey);
    if(raw){
      const parsed = JSON.parse(raw);
      if(parsed && typeof parsed === 'object' && Array.isArray(parsed.games)) cached = parsed;
    }
  }catch(e){}

  if(cached){
    if(cached.sealed === true && !o.force){
      return { games: cached.games, fromCache: true, sealed: true };
    }
    if(!o.force && nowMs <= monthEndUtcMs && (nowMs - (cached.fetchedAtMs || 0)) < 15 * 60 * 1000){
      return { games: cached.games, fromCache: true, sealed: false };
    }
  }

  const url = 'https://api.chess.com/pub/player/' + encodeURIComponent(cleanUser) + '/games/' + year + '/' + mm;
  // Plain fetch with zero custom headers to avoid CORS OPTIONS preflight failures on api.chess.com
  const res = await fetch(url, o.signal ? { signal: o.signal } : undefined);
  if(res.status === 404) throw new Error('User "' + cleanUser + '" not found on Chess.com.');
  if(res.status === 429) throw new Error('Chess.com rate limit reached - try again in a minute.');
  if(!res.ok){
    if(cached) return { games: cached.games, fromCache: true, sealed: !!cached.sealed };
    throw new Error('Chess.com returned HTTP ' + res.status + '.');
  }

  const data = await res.json();
  const fetchedAtMs = (typeof o.nowMs === 'number' && Number.isFinite(o.nowMs)) ? o.nowMs : Date.now();
  const rawGames = (data && Array.isArray(data.games)) ? data.games : [];
  const slimGames = [];
  for(let i = 0; i < rawGames.length; i++){
    const g = rawGames[i];
    if(!g || g.rules !== 'chess' || typeof g.pgn !== 'string' || !g.pgn.trim()) continue;
    const parsedArr = parsePgnToCompactGames(g.pgn, cleanUser);
    if(!parsedArr.length) continue;
    const rec = parsedArr[0];
    const isWhite = g.white && typeof g.white.username === 'string' && g.white.username.toLowerCase() === cleanUser;
    const isBlack = g.black && typeof g.black.username === 'string' && g.black.username.toLowerCase() === cleanUser;
    if(!isWhite && !isBlack) continue;
    const userObj = isWhite ? g.white : g.black;
    const oppObj = isWhite ? g.black : g.white;
    const endSec = (typeof g.end_time === 'number' && Number.isFinite(g.end_time) && g.end_time > 0)
      ? Math.floor(g.end_time)
      : Math.floor((+rec.ts || fetchedAtMs) / 1000);
    const uRes = (userObj && typeof userObj.result === 'string') ? userObj.result.toLowerCase() : '';
    const isWin = uRes === 'win';
    const isDraw = !isWin && (CC_DRAW_RESULTS.has(uRes) || rec.score === 0.5);
    const score = isWin ? 1 : (isDraw ? 0.5 : 0);
    const oppName = (oppObj && typeof oppObj.username === 'string' && oppObj.username.trim()) ? oppObj.username.trim().slice(0, 48) : 'Opponent';
    const oppElo = (oppObj && typeof oppObj.rating === 'number' && Number.isFinite(oppObj.rating) && oppObj.rating > 0) ? Math.floor(oppObj.rating) : (rec.oppElo || 0);
    const uuid = (typeof g.uuid === 'string' && g.uuid.trim()) ? g.uuid.trim().slice(0, 100) : rec.id;
    slimGames.push({
      id: rec.id || uuid,
      uuid,
      ts: endSec * 1000,
      endTimeSec: endSec,
      side: isWhite ? 'w' : 'b',
      speed: rec.speed || 'unknown',
      rated: typeof g.rated === 'boolean' ? g.rated : !!rec.rated,
      oppName,
      oppElo,
      score,
      isWin,
      isLossOrDraw: !isWin,
      initSec: rec.initSec || 0,
      incSec: rec.incSec || 0,
      sans: Array.isArray(rec.sans) ? rec.sans.slice(0, 60) : [],
      clk: rec.clk || null,
      src: 'cc'
    });
  }

  const isSealed = fetchedAtMs > monthEndUtcMs + 6 * 3600 * 1000;
  writeCcMonthCacheSafe(cacheKey, {
    sealed: isSealed,
    fetchedAtMs,
    games: slimGames
  });
  return { games: slimGames, fromCache: false, sealed: isSealed };
}

function isBountyResolved(b){
  if(!b) return true;
  if(b.resolvedAt > 0) return true;
  const resolvedSet = new Set((CC_SYNC && Array.isArray(CC_SYNC.resolvedIds)) ? CC_SYNC.resolvedIds : []);
  if((b.id && resolvedSet.has(b.id)) || (b.gameUuid && b.pk && resolvedSet.has(b.gameUuid + '|' + b.pk))) return true;
  const endMs = (b.endTimeSec || 0) * 1000;
  if(b.pk && endMs > 0){
    const pe = (typeof POS_ERR !== 'undefined' && POS_ERR) ? POS_ERR[b.pk] : null;
    if(pe && (pe.streak || 0) >= 3 && (pe.lastOk || 0) > endMs) return true;
    const anchorLine = (b.anchorLineId && typeof ALL !== 'undefined' && Array.isArray(ALL))
      ? ALL.find(l => l && l.id === b.anchorLineId)
      : null;
    if(typeof isLiveSpotResolvedAfter === 'function' && isLiveSpotResolvedAfter(b.pk, endMs, anchorLine ? [anchorLine] : [], { allowStFallback: false })) return true;
  }
  return false;
}

function extractBountiesAndKills(compactGames, username, nowMsOpt){
  const list = Array.isArray(compactGames) ? compactGames : [];
  const uLower = String(username || '').trim().toLowerCase();
  const nowSec = ((typeof nowMsOpt === 'number' && Number.isFinite(nowMsOpt)) ? nowMsOpt : Date.now()) / 1000;

  const activeLines = ALL.filter(l => isActiveLine(l) && tierOf(l) !== 'off' && Array.isArray(l.moves) && Array.isArray(l.keys));
  const byId = new Map(activeLines.map(l => [l.id, l]));
  const index = { w: new Map(), b: new Map() };
  for(let i = 0; i < activeLines.length; i++){
    const l = activeLines[i];
    const sideMap = index[l.side];
    if(!sideMap) continue;
    const userParity = l.side === 'b' ? 1 : 0;
    const lt = tierOf(l);
    const isTrap = (lt === 'trap' || l.k === 'p');
    const isCore = (lt === 'core' && !isTrap);
    for(let ply = 0; ply < l.moves.length; ply++){
      if(ply % 2 !== userParity) continue;
      const pk = l.keys[ply];
      if(!pk) continue;
      let node = sideMap.get(pk);
      if(!node){
        node = { expectedMoves: new Map(), anchorLineId: l.id, hasTrapLine: false };
        sideMap.set(pk, node);
      }
      if(isTrap) node.hasTrapLine = true;
      const mv = l.moves[ply];
      const mk = moveKeyOf(mv);
      if(!mk) continue;
      let ent = node.expectedMoves.get(mk);
      if(!ent){
        ent = { move: mv, san: (l.sans && l.sans[ply]) || '', lineIds: [], hasTrapLine: false, hasCoreLine: false };
        node.expectedMoves.set(mk, ent);
      }
      if(isTrap) ent.hasTrapLine = true;
      if(isCore) ent.hasCoreLine = true;
      if(!ent.lineIds.includes(l.id)) ent.lineIds.push(l.id);
    }
  }

  const findAnchorPly = (line, pk, targetSide) => {
    if(!line || !Array.isArray(line.keys)) return -1;
    const parity = targetSide === 'b' ? 1 : 0;
    for(let k = 0; k < line.keys.length; k++){
      if(line.keys[k] === pk && (k % 2) === parity) return k;
    }
    return line.keys.indexOf(pk);
  };
  const isStudiedId = id => !!(ST[id] && (ST[id].reps || 0) >= 1);

  const rawBounties = [];
  const rawKills = [];
  const seenGameIds = new Set();

  for(let gi = 0; gi < list.length; gi++){
    const g = list[gi];
    if(!g || !Array.isArray(g.sans) || g.sans.length < 12) continue;
    if(g.side !== 'w' && g.side !== 'b') continue;
    const gidKey = g.uuid || g.id;
    if(gidKey){
      if(seenGameIds.has(gidKey)) continue;
      seenGameIds.add(gidKey);
    }
    const side = g.side;
    const sideMap = index[side];
    if(!sideMap || sideMap.size === 0) continue;

    const userParity = side === 'b' ? 1 : 0;
    const maxPly = Math.min(g.sans.length, 30);
    const endTimeSec = (typeof g.endTimeSec === 'number' && g.endTimeSec > 0) ? Math.floor(g.endTimeSec) : Math.floor((+g.ts || 0) / 1000);
    const oppName = (typeof g.oppName === 'string' && g.oppName.trim()) ? g.oppName.trim() : 'Opponent';
    const oppRating = (typeof g.oppElo === 'number' && g.oppElo > 0) ? Math.floor(g.oppElo) : 0;
    const isWin = g.isWin === true || g.score === 1;
    const isLossOrDraw = !isWin;
    const gSrc = (g.src === 'li' || g.src === 'cc' || g.src === 'raw') ? g.src : 'cc';

    let pos = startPos();
    let firstStudiedLapse = null;
    let firstUnseenHit = null;
    let cleanUserBookMoves = 0;
    let hitTrapNode = false;
    let lastBookAnchorLineId = null;

    for(let ply = 0; ply < maxPly; ply++){
      const pkBefore = posKey(pos);
      const played = parseSAN(pos, g.sans[ply]);
      if(!played) break;
      const playedSan = moveToSAN(pos, played);
      const playedMk = moveKeyOf(played);
      pos = makeMove(pos, played);

      if(ply % 2 === userParity){
        const node = sideMap.get(pkBefore);
        if(!node) continue; // Keep scanning for transpositions back into studied book!
        if(node.expectedMoves.has(playedMk)){
          const playedEnt = node.expectedMoves.get(playedMk);
          cleanUserBookMoves++;
          if(playedEnt && playedEnt.hasTrapLine && !playedEnt.hasCoreLine) hitTrapNode = true;
          if(playedEnt && Array.isArray(playedEnt.lineIds) && playedEnt.lineIds.length){
            const wantTrap = !!(playedEnt.hasTrapLine && !playedEnt.hasCoreLine);
            const prefId = playedEnt.lineIds.find(id => {
              const ln = byId.get(id);
              if(!ln) return false;
              const isTr = tierOf(ln) === 'trap' || ln.k === 'p';
              return wantTrap ? isTr : (tierOf(ln) === 'core' && !isTr);
            }) || playedEnt.lineIds[0];
            lastBookAnchorLineId = prefId;
          } else {
            lastBookAnchorLineId = node.anchorLineId;
          }
        } else {
          const expectedList = [...node.expectedMoves.values()];
          let studiedEnt = null;
          let studiedLineId = null;
          for(let ei = 0; ei < expectedList.length; ei++){
            const exp = expectedList[ei];
            const coreMatchId = exp.lineIds.find(id => {
              const ln = byId.get(id);
              return ln && tierOf(ln) === 'core' && isStudiedId(id);
            });
            if(coreMatchId){
              studiedEnt = exp;
              studiedLineId = coreMatchId;
              break;
            }
          }
          if(!studiedEnt){
            for(let ei = 0; ei < expectedList.length; ei++){
              const exp = expectedList[ei];
              const matchId = exp.lineIds.find(isStudiedId);
              if(matchId){
                studiedEnt = exp;
                studiedLineId = matchId;
                break;
              }
            }
          }
          const moveNumber = (ply >> 1) + 1;
          if(studiedEnt && !firstStudiedLapse){
            const sep = side === 'b' ? '...' : '.';
            const anchorLine = byId.get(studiedLineId) || null;
            const anchorPly = findAnchorPly(anchorLine, pkBefore, side);
            firstStudiedLapse = {
              type: 'BOOK_LAPSE',
              id: String(gidKey || (uLower + '_' + endTimeSec)) + '|' + pkBefore,
              gameUuid: String(gidKey || ''),
              endTimeSec,
              side,
              ply: anchorPly >= 0 ? anchorPly : ply,
              gamePly: ply,
              src: gSrc,
              moveNumber,
              playedSan,
              expectedSan: studiedEnt.san,
              anchorLineId: studiedLineId,
              pk: pkBefore,
              opponentName: oppName,
              opponentRating: oppRating,
              isLossOrDraw,
              score: 0,
              egoCopy: 'vs ' + oppName + ' (' + (oppRating || '?') + ') - ' + moveNumber + sep + playedSan + '? instead of ' + studiedEnt.san,
              resolvedAt: 0
            };
          } else if(!studiedEnt && !firstUnseenHit){
            firstUnseenHit = { ply };
          }
        }
      }
    }

    if(firstStudiedLapse){
      if(!isBountyResolved(firstStudiedLapse)){
        const ageDays = Math.max(0, (nowSec - (firstStudiedLapse.endTimeSec || nowSec)) / 86400);
        const recencyDecay = Math.pow(0.88, ageDays);
        const priorityWeight = 1.0 + Math.min(0.4, (firstStudiedLapse.opponentRating || 1000) / 5000);
        const lossBoost = firstStudiedLapse.isLossOrDraw ? 1.25 : 1.0;
        firstStudiedLapse.score = priorityWeight * recencyDecay * lossBoost;
        rawBounties.push(firstStudiedLapse);
      }
    } else if(isWin && !firstUnseenHit && (cleanUserBookMoves >= 4 || (hitTrapNode && cleanUserBookMoves >= 3))){
      rawKills.push({
        type: 'BOOK_KILL',
        id: String(gidKey || (uLower + '_' + endTimeSec)) + '|kill',
        gameUuid: String(gidKey || ''),
        endTimeSec,
        side,
        src: gSrc,
        cleanUserBookMoves,
        hitTrapNode,
        anchorLineId: lastBookAnchorLineId || '',
        opponentName: oppName,
        opponentRating: oppRating,
        stampCopy: (hitTrapNode ? 'Trap Kill' : 'Book Kill') + ' vs ' + oppName + ' (' + (oppRating || '?') + ') · ' + cleanUserBookMoves + ' clean book moves'
      });
    }
  }

  rawBounties.sort((a, b) => (b.score - a.score) || ((b.endTimeSec || 0) - (a.endTimeSec || 0)));
  const dedupBounties = [];
  const seenBountyPks = new Set();
  for(let i = 0; i < rawBounties.length; i++){
    const b = rawBounties[i];
    if(b.pk){
      if(seenBountyPks.has(b.pk)) continue;
      seenBountyPks.add(b.pk);
    }
    dedupBounties.push(b);
    if(dedupBounties.length >= 3) break;
  }
  rawKills.sort((a, b) => (b.endTimeSec || 0) - (a.endTimeSec || 0));
  return {
    bounties: dedupBounties,
    kills: rawKills.slice(0, 20)
  };
}
const extractChessComBountiesAndKills = extractBountiesAndKills;

function recomputeCcBountiesFromCache(){
  if(typeof CC_SYNC === 'undefined' || !CC_SYNC) return;
  const prevBountiesJson = JSON.stringify(Array.isArray(CC_SYNC.bounties) ? CC_SYNC.bounties : []);
  const prevKillsJson = JSON.stringify(Array.isArray(CC_SYNC.kills) ? CC_SYNC.kills : []);
  const cachedGames = (typeof GAME_CACHE !== 'undefined' && GAME_CACHE && Array.isArray(GAME_CACHE.games))
    ? GAME_CACHE.games.filter(g => g && Array.isArray(g.sans))
    : [];
  if(cachedGames.length){
    const flt = (typeof S !== 'undefined' && S && S.gmFilter && typeof S.gmFilter === 'object') ? S.gmFilter : {};
    const speedSet = Array.isArray(flt.speeds) ? new Set(flt.speeds) : null;
    const ratedOnly = !!flt.ratedOnly;
    const platFilter = (flt.platform === 'li' || flt.platform === 'cc') ? flt.platform : 'all';
    const filtered = cachedGames.filter(g => {
      const gSrc = (g.src === 'li' || g.src === 'cc' || g.src === 'raw') ? g.src : 'li';
      if(platFilter !== 'all' && gSrc !== platFilter) return false;
      if(ratedOnly && g.rated === false) return false;
      if(speedSet){
        if(speedSet.size === 0) return false;
        if(g.speed && g.speed !== 'unknown' && g.speed !== 'daily' && !speedSet.has(g.speed)) return false;
      }
      return true;
    });
    const uname = CC_SYNC.user || (GAME_CACHE.users && (GAME_CACHE.users.cc || GAME_CACHE.users.li)) || GAME_CACHE.user || '';
    const res = extractBountiesAndKills(filtered, uname);
    CC_SYNC.bounties = res.bounties;
    CC_SYNC.kills = res.kills;
  } else {
    CC_SYNC.bounties = Array.isArray(CC_SYNC.bounties) ? CC_SYNC.bounties.filter(b => !isBountyResolved(b)) : [];
    CC_SYNC.kills = [];
  }
  if((JSON.stringify(CC_SYNC.bounties) !== prevBountiesJson || JSON.stringify(CC_SYNC.kills) !== prevKillsJson) && typeof saveCcSync === 'function'){
    saveCcSync();
  }
}

async function syncChessComGames(username, opts){
  const o = (opts && typeof opts === 'object') ? opts : {};
  const uLower = String(username || '').trim().toLowerCase();
  if(!uLower) throw new Error('Enter a Chess.com username first.');
  const nowMs = (typeof o.nowMs === 'number' && Number.isFinite(o.nowMs)) ? o.nowMs : Date.now();
  const now = new Date(nowMs);
  const curY = now.getUTCFullYear();
  const curM = now.getUTCMonth() + 1;
  const prevDate = new Date(Date.UTC(curY, curM - 2, 1));
  const prevY = prevDate.getUTCFullYear();
  const prevM = prevDate.getUTCMonth() + 1;

  const prevRes = await fetchChessComMonthArchive(uLower, prevY, prevM, o);
  const curRes = await fetchChessComMonthArchive(uLower, curY, curM, o);
  const combined = prevRes.games.concat(curRes.games);

  const prevCcUser = (CC_SYNC && CC_SYNC.user) ? CC_SYNC.user.toLowerCase() : '';
  if(prevCcUser && prevCcUser !== uLower){
    CC_SYNC = defaultCcSync();
  }
  const merged = (typeof mergeGamesIntoCache === 'function')
    ? mergeGamesIntoCache(combined, username.trim(), { src: 'cc' })
    : { added: combined.length, total: combined.length, srcTotal: combined.length };
  CC_SYNC.user = username.trim();
  CC_SYNC.lastSyncTs = nowMs;
  const seenSet = new Set(CC_SYNC.processedIds || []);
  combined.forEach(g => { if(g && g.uuid) seenSet.add(g.uuid); });
  CC_SYNC.processedIds = [...seenSet].slice(-600);

  if(typeof recomputeGameScan === 'function') recomputeGameScan();
  else recomputeCcBountiesFromCache();
  saveCcSync();

  return {
    added: merged.added,
    total: merged.total,
    srcTotal: merged.srcTotal,
    bounties: CC_SYNC.bounties.slice(),
    kills: CC_SYNC.kills.slice(),
    cachedOnly: !!(prevRes.fromCache && curRes.fromCache)
  };
}

// ======================= BROTHER RIVALRY: DAILY SEED BLITZ & OR1: GHOST CODEC =======================
const SHARED_BRO_GIDS = ['dr', 'qg', 'si', 'sd', 'fr', 'cw'];
let _baseCompiledRef = null;
let _baseCompiledLines = [];

function getAllCompiledBaseLines(){
  if(typeof DATA === 'undefined' || !Array.isArray(DATA)) return [];
  if(_baseCompiledRef === DATA && _baseCompiledLines.length) return _baseCompiledLines;
  const out = [];
  for(let gi = 0; gi < DATA.length; gi++){
    const g = DATA[gi];
    if(!g || !Array.isArray(g.lines)) continue;
    for(let li = 0; li < g.lines.length; li++){
      const raw = g.lines[li];
      const copy = Object.assign({}, raw, {
        gid: g.id,
        group: g.name,
        side: g.side === 'b' ? 'b' : 'w',
        k: raw.k !== undefined ? raw.k : (g.k || ''),
        peers: []
      });
      const c = compile(copy);
      if(c && !c.err){
        copy.sans = c.sans;
        copy.moves = c.moves;
        copy.keys = c.keys;
        copy.bp = typeof computeBranchPoint === 'function' ? computeBranchPoint(copy) : 0;
        out.push(copy);
      }
    }
  }
  _baseCompiledRef = DATA;
  _baseCompiledLines = out;
  return out;
}

function mulberry32(seedInt){
  let a = seedInt >>> 0;
  return function(){
    a |= 0;
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function ymdToSeedInt(ymdStr){
  const clean = String(ymdStr || localDayKey()).replace(/-/g, '');
  const num = parseInt(clean, 10) || 20270101;
  return (num ^ 0x5A17C3) >>> 0;
}

function canonicalLineSig(line){
  if(!line || !Array.isArray(line.moves)) return '';
  return (line.side === 'b' ? 'b' : 'w') + ':' + line.moves.map(m => moveKeyOf(m)).join(',');
}

function buildDailySeededBlitzDeck(ymdStr){
  const ymd = ymdStr || localDayKey();
  const base = getAllCompiledBaseLines().filter(l =>
    SHARED_BRO_GIDS.includes(l.gid) && (l.t || (l.k === 'p' ? 'trap' : 'core')) !== 'off'
  );
  const pool = base.slice().sort((a, b) => canonicalLineSig(a).localeCompare(canonicalLineSig(b)));
  const rand = mulberry32(ymdToSeedInt(ymd));
  for(let i = pool.length - 1; i > 0; i--){
    const j = Math.floor(rand() * (i + 1));
    const tmp = pool[i];
    pool[i] = pool[j];
    pool[j] = tmp;
  }
  return pool;
}

function parseDailyBlitzChallengeCode(text){
  const m = String(text || '').trim().match(/\bOR-(\d{4})(\d{2})(\d{2})-(\d{1,3})\b/i);
  if(!m) return null;
  const y = parseInt(m[1], 10);
  const mo = parseInt(m[2], 10);
  const da = parseInt(m[3], 10);
  if(mo < 1 || mo > 12 || da < 1 || da > 31) return null;
  const dt = new Date(Date.UTC(y, mo - 1, da));
  if(dt.getUTCFullYear() !== y || (dt.getUTCMonth() + 1) !== mo || dt.getUTCDate() !== da) return null;
  return {
    ymd: m[1] + '-' + m[2] + '-' + m[3],
    broScore: parseInt(m[4], 10),
    rawCode: m[0].toUpperCase()
  };
}

function buildDailyBlitzShareReceipt(opts){
  const o = (opts && typeof opts === 'object') ? opts : {};
  const ymd = String(o.ymd || localDayKey());
  const score = Math.max(0, Math.floor(+o.score || 0));
  const maxStreak = Math.max(0, Math.floor(+o.maxStreak || 0));
  const results = Array.isArray(o.results) ? o.results : [];
  const grid = results.slice(0, 24).map(r => (r === 'clean' || r === true) ? '🟩' : '🟥').join('');
  const compactYmd = ymd.replace(/-/g, '');
  return [
    'Opening Reps Daily 60s (' + ymd + ')',
    'Score: ' + score + ' · Best streak: ' + maxStreak,
    grid || '⬜',
    'Beat it: OR-' + compactYmd + '-' + score
  ].join('\n');
}

function fnv1a32Or(bytesOrStr){
  let h = 0x811c9dc5;
  if(typeof bytesOrStr === 'string'){
    for(let i = 0; i < bytesOrStr.length; i++){
      h ^= bytesOrStr.charCodeAt(i);
      h = Math.imul(h, 0x01000193);
    }
  } else {
    for(let i = 0; i < bytesOrStr.length; i++){
      h ^= bytesOrStr[i];
      h = Math.imul(h, 0x01000193);
    }
  }
  return h >>> 0;
}

function fnv1a16Or(uint8Arr){
  const h32 = fnv1a32Or(uint8Arr);
  return ((h32 >>> 16) ^ (h32 & 0xFFFF)) & 0xFFFF;
}

function computeLineHash24(line){
  return fnv1a32Or(canonicalLineSig(line)) & 0xFFFFFF;
}

function writeVarintOr(outArr, val){
  let v = Math.max(0, Math.floor(val)) >>> 0;
  while(v >= 0x80){
    outArr.push((v & 0x7F) | 0x80);
    v >>>= 7;
  }
  outArr.push(v);
}

function readVarintOr(bytes, offsetObj){
  let result = 0, shift = 0;
  while(offsetObj.i < bytes.length){
    const b = bytes[offsetObj.i++];
    result |= (b & 0x7F) << shift;
    if((b & 0x80) === 0) return result >>> 0;
    shift += 7;
    if(shift > 28) throw new Error('Malformed OR1 varint');
  }
  throw new Error('Truncated OR1 varint');
}

function bytesToBase64UrlOr(bytes){
  let bin = '';
  for(let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function base64UrlToBytesOr(b64u){
  const padded = b64u.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((b64u.length + 3) % 4);
  const bin = atob(padded);
  const out = new Uint8Array(bin.length);
  for(let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

function encodeOr1GhostCode(opts){
  const o = (opts && typeof opts === 'object') ? opts : {};
  const line = o.line;
  if(!line || !Array.isArray(line.moves) || !line.moves.length) return '';
  const version = 1;
  const sideBit = line.side === 'b' ? 1 : 0;
  const replyBit = o.isReply ? 1 : 0;
  const headerByte = (version & 0x0F) | (sideBit << 4) | (replyBit << 5);
  const hash24 = computeLineHash24(line);
  const slips = Math.max(0, Math.floor(+o.slips || 0));
  const elapsedCs = Math.round(Math.max(0, +o.elapsedMs || 0) / 10);
  const nowMs = (typeof o.nowMs === 'number' && Number.isFinite(o.nowMs)) ? o.nowMs : Date.now();
  const dayIndex = Math.floor(nowMs / 86400000);

  const body = [
    headerByte,
    (hash24 >>> 16) & 0xFF,
    (hash24 >>> 8) & 0xFF,
    hash24 & 0xFF
  ];
  writeVarintOr(body, slips);
  writeVarintOr(body, elapsedCs);
  writeVarintOr(body, line.moves.length);
  writeVarintOr(body, dayIndex);

  const bodyBytes = new Uint8Array(body);
  const sum16 = fnv1a16Or(bodyBytes);
  const full = new Uint8Array(bodyBytes.length + 2);
  full.set(bodyBytes, 0);
  full[bodyBytes.length] = (sum16 >>> 8) & 0xFF;
  full[bodyBytes.length + 1] = sum16 & 0xFF;
  return 'OR1:' + bytesToBase64UrlOr(full);
}

function decodeOr1GhostCode(rawText){
  if(!rawText || typeof rawText !== 'string') return null;
  const match = rawText.match(/OR1:([A-Za-z0-9_-]{10,48})/);
  if(!match) return null;
  try{
    const full = base64UrlToBytesOr(match[1]);
    if(full.length < 8) return null;
    const bodyBytes = full.subarray(0, full.length - 2);
    const expectedSum = (full[full.length - 2] << 8) | full[full.length - 1];
    if(fnv1a16Or(bodyBytes) !== expectedSum) return null;

    const header = bodyBytes[0];
    const version = header & 0x0F;
    if(version !== 1) return null;

    const side = ((header >>> 4) & 1) === 1 ? 'b' : 'w';
    const isReply = ((header >>> 5) & 1) === 1;
    const lineHash24 = (bodyBytes[1] << 16) | (bodyBytes[2] << 8) | bodyBytes[3];
    const ptr = { i: 4 };
    const slips = readVarintOr(bodyBytes, ptr);
    const elapsedMs = readVarintOr(bodyBytes, ptr) * 10;
    const plies = readVarintOr(bodyBytes, ptr);
    const dayIndex = readVarintOr(bodyBytes, ptr);

    const searchPool = (typeof ALL !== 'undefined' && Array.isArray(ALL)) ? ALL.concat(getAllCompiledBaseLines()) : getAllCompiledBaseLines();
    const matchedLine = searchPool.find(l => l && l.side === side && Array.isArray(l.moves) && l.moves.length === plies && computeLineHash24(l) === lineHash24)
      || searchPool.find(l => l && Array.isArray(l.moves) && computeLineHash24(l) === lineHash24)
      || null;

    return {
      rawCode: match[0],
      version,
      side,
      isReply,
      lineHash24,
      slips,
      elapsedMs,
      plies,
      dayIndex,
      matchedLine
    };
  }catch(e){
    return null;
  }
}

function encodeOr2ClashCode(opts){
  const o = (opts && typeof opts === 'object') ? opts : {};
  const rawItems = Array.isArray(o.items) ? o.items : [];
  if(rawItems.length !== 3) return '';
  const replyBit = o.isReply ? 1 : 0;
  const headerByte = (2 & 0x0F) | (replyBit << 5) | (1 << 6);
  const body = [headerByte, 3];
  const seenHashes = new Set();

  for(let i = 0; i < 3; i++){
    const it = rawItems[i];
    const line = it && it.line;
    if(!line || !Array.isArray(line.moves) || !line.moves.length) return '';
    const sideBit = line.side === 'b' ? 1 : 0;
    const hash24 = computeLineHash24(line);
    if(seenHashes.has(hash24)) return '';
    seenHashes.add(hash24);
    const slips = Math.max(0, Math.floor(+it.slips || 0));
    const elapsedCs = Math.round(Math.max(0, +it.elapsedMs || 0) / 10);
    body.push(
      sideBit,
      (hash24 >>> 16) & 0xFF,
      (hash24 >>> 8) & 0xFF,
      hash24 & 0xFF
    );
    writeVarintOr(body, line.moves.length);
    writeVarintOr(body, slips);
    writeVarintOr(body, elapsedCs);
  }

  const nowMs = (typeof o.nowMs === 'number' && Number.isFinite(o.nowMs)) ? o.nowMs : Date.now();
  const dayIndex = Math.floor(nowMs / 86400000);
  writeVarintOr(body, dayIndex);

  const bodyBytes = new Uint8Array(body);
  const sum16 = fnv1a16Or(bodyBytes);
  const full = new Uint8Array(bodyBytes.length + 2);
  full.set(bodyBytes, 0);
  full[bodyBytes.length] = (sum16 >>> 8) & 0xFF;
  full[bodyBytes.length + 1] = sum16 & 0xFF;
  return 'OR2:' + bytesToBase64UrlOr(full);
}

function decodeOr2ClashCode(rawText){
  if(!rawText || typeof rawText !== 'string') return null;
  const match = rawText.match(/OR2:([A-Za-z0-9_-]{24,80})/);
  if(!match) return null;
  try{
    const full = base64UrlToBytesOr(match[1]);
    if(full.length < 22) return null;
    const bodyBytes = full.subarray(0, full.length - 2);
    const expectedSum = (full[full.length - 2] << 8) | full[full.length - 1];
    if(fnv1a16Or(bodyBytes) !== expectedSum) return null;

    const header = bodyBytes[0];
    const version = header & 0x0F;
    const kind = (header >>> 6) & 0x03;
    if(version !== 2 || kind !== 1) return null;
    const isReply = ((header >>> 5) & 1) === 1;
    const count = bodyBytes[1];
    if(count !== 3) return null;

    const ptr = { i: 2 };
    const items = [];
    const seenHashes = new Set();
    for(let i = 0; i < 3; i++){
      if(ptr.i + 4 > bodyBytes.length) return null;
      const sideByte = bodyBytes[ptr.i++];
      if(sideByte !== 0 && sideByte !== 1) return null;
      const side = sideByte === 1 ? 'b' : 'w';
      const lineHash24 = (bodyBytes[ptr.i] << 16) | (bodyBytes[ptr.i + 1] << 8) | bodyBytes[ptr.i + 2];
      ptr.i += 3;
      if(seenHashes.has(lineHash24)) return null;
      seenHashes.add(lineHash24);
      const plies = readVarintOr(bodyBytes, ptr);
      const slips = readVarintOr(bodyBytes, ptr);
      const elapsedMs = readVarintOr(bodyBytes, ptr) * 10;
      items.push({ side, lineHash24, plies, slips, elapsedMs });
    }
    const dayIndex = readVarintOr(bodyBytes, ptr);
    if(ptr.i !== bodyBytes.length) return null;

    const searchPool = (typeof ALL !== 'undefined' && Array.isArray(ALL)) ? ALL.concat(getAllCompiledBaseLines()) : getAllCompiledBaseLines();
    const matchedLines = items.map(it =>
      searchPool.find(l => l && l.side === it.side && Array.isArray(l.moves) && l.moves.length === it.plies && computeLineHash24(l) === it.lineHash24)
      || searchPool.find(l => l && Array.isArray(l.moves) && computeLineHash24(l) === it.lineHash24)
      || null
    );
    const allMatched = matchedLines.every(Boolean);
    const totalSlips = items.reduce((s, it) => s + it.slips, 0);
    const totalElapsedMs = items.reduce((s, it) => s + it.elapsedMs, 0);

    return {
      rawCode: match[0],
      version: 2,
      isClash: true,
      isReply,
      dayIndex,
      items,
      matchedLines,
      allMatched,
      totalSlips,
      totalElapsedMs
    };
  }catch(e){
    return null;
  }
}

// ======================= PURE MOVE-PURPOSE & FALLBACK PLAN SYNTHESIS (JE #4) =======================
const OR_PIECE_NAMES = { P: 'pawn', N: 'knight', B: 'bishop', R: 'rook', Q: 'queen', K: 'king' };
const OR_PIECE_VALS = { P: 1, N: 3, B: 3, R: 5, Q: 9, K: 100 };

function toStraightAsciiCue(raw, maxLen){
  const clean = String(raw || '')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/\u2026/g, '...')
    .replace(/[^\x20-\x7E]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  if(!maxLen || clean.length <= maxLen) return clean;
  let cut = clean.slice(0, maxLen - 1);
  const sp = cut.lastIndexOf(' ');
  if(sp > Math.floor(maxLen * 0.55)) cut = cut.slice(0, sp);
  cut = cut.replace(/[,;:\- ]+$/, '');
  return (cut.endsWith('.') ? cut : (cut + '.')).slice(0, maxLen);
}

function isSquareDefendedLegal(pos, sq, defenderSide){
  if(!pos || !Array.isArray(pos.b) || sq < 0 || sq > 63) return false;
  const curOcc = pos.b[sq];
  let probePos;
  if(!curOcc || colorOf(curOcc) === defenderSide){
    const b = pos.b.slice();
    b[sq] = defenderSide === 'w' ? 'p' : 'P';
    probePos = { b, turn: defenderSide, cr: { K: 0, Q: 0, k: 0, q: 0 }, ep: -1 };
  } else {
    probePos = pos.turn === defenderSide ? pos : { b: pos.b.slice(), turn: defenderSide, cr: Object.assign({}, pos.cr), ep: pos.ep };
  }
  for(let r = 0; r < 64; r++){
    const pc = probePos.b[r];
    if(!pc || colorOf(pc) !== defenderSide) continue;
    if(userMove(probePos, r, sq)) return true;
  }
  return false;
}

function findCreatedKingPin(nextPos, fromSq, moverSide, oppSide){
  if(!nextPos || !Array.isArray(nextPos.b)) return null;
  const pc = nextPos.b[fromSq];
  if(!pc || colorOf(pc) !== moverSide) return null;
  const pt = pc.toUpperCase();
  if(pt !== 'B' && pt !== 'R' && pt !== 'Q') return null;
  const dirs = [];
  if(pt === 'B' || pt === 'Q') dirs.push([-1, -1], [-1, 1], [1, -1], [1, 1]);
  if(pt === 'R' || pt === 'Q') dirs.push([-1, 0], [1, 0], [0, -1], [0, 1]);
  const oppKing = oppSide === 'w' ? 'K' : 'k';
  const r0 = fromSq >> 3, f0 = fromSq & 7;
  for(let di = 0; di < dirs.length; di++){
    const dr = dirs[di][0], df = dirs[di][1];
    let r = r0 + dr, f = f0 + df;
    let victimSq = -1;
    while(r >= 0 && r < 8 && f >= 0 && f < 8){
      const sq = r * 8 + f;
      const occ = nextPos.b[sq];
      if(occ){
        if(victimSq < 0){
          if(colorOf(occ) === oppSide && occ !== oppKing){
            victimSq = sq;
          } else {
            break;
          }
        } else {
          if(occ === oppKing){
            const vPt = nextPos.b[victimSq].toUpperCase();
            // Confirm pin with userMove() (no legalMoves() in chess.js)
            let canLeaveRay = false;
            for(let t = 0; t < 64; t++){
              const tr = t >> 3, tf = t & 7;
              const onRay = ((tr - r0) * df === (tf - f0) * dr) &&
                ((dr === 0 || (tr - r0) * dr >= 0) && (df === 0 || (tf - f0) * df >= 0));
              if(!onRay && userMove(nextPos, victimSq, t)){
                canLeaveRay = true;
                break;
              }
            }
            if(!canLeaveRay){
              return { sq: victimSq, piece: vPt, name: OR_PIECE_NAMES[vPt] || 'piece' };
            }
          }
          break;
        }
      }
      r += dr;
      f += df;
    }
  }
  return null;
}

function findOverlayPurposeHint(line, fromSqName, toSqName, isPawn){
  const arr = (line && isPlainObj(line.p) && Array.isArray(line.p.a)) ? line.p.a : [];
  if(!arr.length) return '';
  const ovRe = (typeof OVERLAY_RE !== 'undefined' && OVERLAY_RE instanceof RegExp)
    ? OVERLAY_RE
    : /^([gbr]:(?!([a-h][1-8])-\2$)[a-h][1-8]-[a-h][1-8]|r:[a-h][1-8])$/;
  let destFallback = '';
  for(let i = 0; i < arr.length; i++){
    const tok = arr[i];
    if(typeof tok !== 'string' || !ovRe.test(tok)) continue;
    if(tok.length === 4 && tok.startsWith('r:')){
      if(tok.slice(2) === toSqName && !destFallback){
        destFallback = 'Targets the planned ' + toSqName + ' square.';
      }
      continue;
    }
    const col = tok[0];
    const parts = tok.slice(2).split('-');
    const aFrom = parts[0], aTo = parts[1];
    if(aFrom === fromSqName && aTo === toSqName){
      if(col === 'g') return isPawn ? ('Plays the planned ' + toSqName + ' pawn break.') : ('Reaches the planned ' + toSqName + ' square.');
      if(col === 'b') return 'Follows the planned route to ' + toSqName + '.';
      return 'Launches the planned threat on ' + toSqName + '.';
    }
    if(aTo === toSqName && !destFallback){
      if(col === 'g') destFallback = isPawn ? ('Prepares the ' + toSqName + ' break idea.') : ('Supports the ' + toSqName + ' break.');
      else if(col === 'b') destFallback = 'Reaches the planned ' + toSqName + ' outpost.';
      else destFallback = 'Pressures the planned ' + toSqName + ' target.';
    }
  }
  return destFallback;
}

function synthesizeMovePurpose(pos, move, line, ply){
  if(!pos || !Array.isArray(pos.b) || !move || !Number.isInteger(move.from) || !Number.isInteger(move.to)) return '';
  const pc = pos.b[move.from];
  if(!pc) return '';
  const moverSide = colorOf(pc);
  if(moverSide !== pos.turn) return '';
  const m = userMove(pos, move.from, move.to, move.promo) || null;
  if(!m) return '';
  const pt = pc.toUpperCase();
  const oppSide = moverSide === 'w' ? 'b' : 'w';
  const fromName = sqNameOf(m.from);
  const toName = sqNameOf(m.to);
  const pName = OR_PIECE_NAMES[pt] || 'piece';
  const nextPos = makeMove(pos, m);
  const capPc = pos.b[m.to] || (pt === 'P' && m.to === pos.ep ? (moverSide === 'w' ? 'p' : 'P') : null);
  const capPt = capPc ? capPc.toUpperCase() : '';
  const capName = capPt ? (OR_PIECE_NAMES[capPt] || 'piece') : '';
  const givesCheck = inCheck(nextPos, oppSide);
  const stRaw = (line && isPlainObj(line.p) && typeof line.p.st === 'string') ? line.p.st.trim() : '';
  const stSuffix = stRaw ? (' (' + stRaw + ')') : '';
  const addSt = (msg) => {
    const base = toStraightAsciiCue(msg, 90);
    if(!stSuffix) return base;
    const cand = base.replace(/\.$/, '') + stSuffix + '.';
    return cand.length <= 90 ? toStraightAsciiCue(cand, 90) : base;
  };

  if(pt === 'K' && Math.abs(m.to - m.from) === 2){
    return addSt('Castles ' + (m.to > m.from ? 'kingside' : 'queenside') + ' for king safety and rook activity.');
  }
  if(givesCheck){
    if(capPt){
      return toStraightAsciiCue('Captures the ' + capName + ' on ' + toName + ' with check.', 90);
    }
    const pinAfterChk = findCreatedKingPin(nextPos, m.to, moverSide, oppSide);
    if(pinAfterChk){
      return toStraightAsciiCue('Checks from ' + toName + ' and pins the ' + pinAfterChk.name + '.', 90);
    }
    return addSt('Gives check from ' + toName + ' to seize the initiative.');
  }
  if(capPt){
    const myVal = OR_PIECE_VALS[pt] || 1;
    const capVal = OR_PIECE_VALS[capPt] || 1;
    const defended = isSquareDefendedLegal(nextPos, m.to, oppSide);
    if(capVal > myVal || !defended){
      return toStraightAsciiCue('Wins the ' + (defended ? '' : 'loose ') + capName + ' on ' + toName + '.', 90);
    }
  }
  const pinHit = findCreatedKingPin(nextPos, m.to, moverSide, oppSide);
  if(pinHit){
    return toStraightAsciiCue('Pins the ' + pinHit.name + ' on ' + sqNameOf(pinHit.sq) + ' to the king.', 90);
  }
  const ovHint = findOverlayPurposeHint(line, fromName, toName, pt === 'P');
  if(ovHint){
    return addSt(ovHint);
  }
  if(capPt){
    return addSt('Trades ' + pName + ' for ' + capName + ' on ' + toName + '.');
  }
  const innerCenter = ['d4', 'e4', 'd5', 'e5'];
  const outerCenter = ['c4', 'c5', 'f4', 'f5', 'c3', 'c6', 'f3', 'f6'];
  const toFile = m.to & 7;
  const fromRank = m.from >> 3;
  const backRank = moverSide === 'w' ? 0 : 7;
  const myVal = OR_PIECE_VALS[pt] || 1;
  if(pt === 'N' || pt === 'B' || pt === 'P' || pt === 'Q' || pt === 'R'){
    let forkCnt = 0;
    for(let sq = 0; sq < 64; sq++){
      const opc = nextPos.b[sq];
      if(!opc || colorOf(opc) !== oppSide) continue;
      const opt = opc.toUpperCase();
      if(opt === 'K') continue;
      if(!attacks(nextPos, m.to, sq)) continue;
      const oVal = OR_PIECE_VALS[opt] || 1;
      if(oVal > myVal || (opt !== 'P' && !isSquareDefendedLegal(nextPos, sq, oppSide))){
        forkCnt++;
        if(forkCnt >= 2) break;
      }
    }
    if(forkCnt >= 2){
      return addSt('Double-attacks enemy targets from ' + toName + '.');
    }
  }
  let defendedTarget = '';
  for(let fSq = 0; fSq < 64; fSq++){
    if(fSq === m.to) continue;
    const fpc = nextPos.b[fSq];
    if(!fpc || colorOf(fpc) !== moverSide) continue;
    const fpt = fpc.toUpperCase();
    if(fpt === 'K') continue;
    if(fpt === 'P' && !innerCenter.includes(sqNameOf(fSq))) continue;
    if(attacked(pos, fSq, oppSide) && !isSquareDefendedLegal(pos, fSq, moverSide) && isSquareDefendedLegal(nextPos, fSq, moverSide)){
      defendedTarget = (OR_PIECE_NAMES[fpt] || 'piece') + ' on ' + sqNameOf(fSq);
      break;
    }
  }
  if(defendedTarget && !(pt === 'P' && innerCenter.includes(toName))){
    return addSt('Defends the attacked ' + defendedTarget + '.');
  }
  if(pt === 'P'){
    if(innerCenter.includes(toName)) return addSt('Claims central space with ' + toName + '.');
    const dir = moverSide === 'w' ? 1 : -1;
    const oppPawn = moverSide === 'w' ? 'p' : 'P';
    const nextRank = (m.to >> 3) + dir;
    if(nextRank >= 0 && nextRank < 8){
      const leftHit = toFile > 0 && nextPos.b[nextRank * 8 + toFile - 1] === oppPawn;
      const rightHit = toFile < 7 && nextPos.b[nextRank * 8 + toFile + 1] === oppPawn;
      if(leftHit || rightHit) return addSt('Challenges the center with the ' + toName + ' pawn lever.');
    }
    if(toName === 'g3' || toName === 'g6' || toName === 'b3' || toName === 'b6'){
      return addSt('Prepares to fianchetto on the long diagonal.');
    }
    if(toName === 'h3' || toName === 'h6' || toName === 'a3' || toName === 'a6'){
      return addSt('Prophylactic ' + toName + ' push curbing enemy piece access.');
    }
    return addSt('Gains space and supports pawn structure via ' + toName + '.');
  }
  if((pt === 'N' || pt === 'B') && fromRank === backRank){
    if(innerCenter.includes(toName) || outerCenter.includes(toName)){
      return addSt('Develops the ' + pName + ' to control the center.');
    }
    return addSt('Develops the ' + pName + ' to ' + toName + ' for piece activity.');
  }
  if(pt === 'R' || pt === 'Q'){
    const myPawn = moverSide === 'w' ? 'P' : 'p';
    const oppPawn = moverSide === 'w' ? 'p' : 'P';
    let hasOwnPawn = false, hasOppPawn = false;
    for(let rk = 1; rk < 7; rk++){
      const fp = nextPos.b[rk * 8 + toFile];
      if(fp === myPawn) hasOwnPawn = true;
      else if(fp === oppPawn) hasOppPawn = true;
    }
    if(!hasOwnPawn && hasOppPawn){
      return addSt('Pressures the half-open ' + FILES[toFile] + '-file.');
    }
    if(!hasOwnPawn){
      return addSt('Activates the ' + pName + ' on the open ' + FILES[toFile] + '-file.');
    }
  }
  if(typeof ply === 'number' && ply <= 6 && innerCenter.includes(toName)){
    return addSt('Centralizes the ' + pName + ' on ' + toName + '.');
  }
  return addSt('Repositions the ' + pName + ' to ' + toName + '.');
}

function synthesizeFallbackPlan(line){
  if(!line || typeof line !== 'object'){
    return { g: 'Develop pieces actively and fight for the center.', b: 'Look for c4/d4/e4 or c5/d5/e5 pawn levers.', r: 'Castle early and activate rooks on central files.', w: 'Watch for loose pieces and tactical checks.' };
  }
  const side = line.side === 'b' ? 'b' : 'w';
  const opp = side === 'w' ? 'b' : 'w';
  const hasCompiled = Array.isArray(line.moves) && Array.isArray(line.sans) && line.moves.length > 0;
  const comp = hasCompiled ? { moves: line.moves, sans: line.sans } : (typeof compile === 'function' ? compile(line) : null);
  const moves = (comp && !comp.err && Array.isArray(comp.moves)) ? comp.moves : [];
  const sans = (comp && !comp.err && Array.isArray(comp.sans)) ? comp.sans : [];
  let pos = startPos();
  let castledSelf = false, castledOpp = false, selfCastleType = '', oppCastleType = '';
  for(let i = 0; i < moves.length; i++){
    const mv = moves[i];
    const san = sans[i] || '';
    const turnSide = (i % 2 === 0) ? 'w' : 'b';
    const mvPc = pos.b[mv.from];
    const isKingCastle = mvPc && mvPc.toUpperCase() === 'K' && Math.abs(mv.to - mv.from) === 2;
    if(isKingCastle || /^(?:O-O|0-0)/.test(san)){
      const cType = (isKingCastle ? mv.to < mv.from : /^(?:O-O-O|0-0-0)/.test(san)) ? 'queenside' : 'kingside';
      if(turnSide === side){ castledSelf = true; selfCastleType = cType; }
      else { castledOpp = true; oppCastleType = cType; }
    }
    pos = makeMove(pos, mv);
  }
  const oppSideCastled = castledSelf && castledOpp && selfCastleType && oppCastleType && selfCastleType !== oppCastleType;
  const myP = side === 'w' ? 'P' : 'p';
  const oppP = opp === 'w' ? 'P' : 'p';
  const centerNames = side === 'w' ? ['d4', 'e4', 'c4'] : ['d5', 'e5', 'c5'];
  const heldCenter = centerNames.filter(sn => pos.b[sqi(sn)] === myP);
  const goalParts = [];
  if(heldCenter.length) goalParts.push('Keep control over ' + heldCenter.join('/'));
  else goalParts.push('Challenge the center with piece play');
  if(oppSideCastled) goalParts.push('opposite-side castling race');
  else if(castledSelf) goalParts.push('king is castled ' + selfCastleType);
  else goalParts.push('finish development and castle safely');
  const gText = toStraightAsciiCue(goalParts.join('; ') + '.', 140);

  const leverFiles = ['c', 'd', 'e', 'f'];
  const targetRank = side === 'w' ? 3 : 4;
  const breakCands = [];
  for(let fi = 0; fi < leverFiles.length; fi++){
    const fIdx = FILES.indexOf(leverFiles[fi]);
    const tSq = targetRank * 8 + fIdx;
    const prevSq = (side === 'w' ? 2 : 5) * 8 + fIdx;
    const homeSq = (side === 'w' ? 1 : 6) * 8 + fIdx;
    if(!pos.b[tSq] && (pos.b[prevSq] === myP || pos.b[homeSq] === myP)){
      breakCands.push(FILES[fIdx] + (targetRank + 1));
    }
  }
  const stormHint = oppSideCastled
    ? ('Launch a pawn storm toward the enemy ' + oppCastleType + ' king.')
    : '';
  const bText = toStraightAsciiCue(
    stormHint || (breakCands.length
      ? ('Consider ' + breakCands.slice(0, 3).join(', ') + ' pawn breaks to open lines.')
      : ('Prepare a flank break (' + (side === 'w' ? 'a4/b4 or f4' : 'a5/b5 or f5') + ') once developed.')),
    140
  );

  const backRank = side === 'w' ? 0 : 7;
  const devNeeded = [];
  const minorTypes = [side === 'w' ? 'N' : 'n', side === 'w' ? 'B' : 'b'];
  for(let f = 0; f < 8; f++){
    const pc = pos.b[backRank * 8 + f];
    if(pc && minorTypes.includes(pc)) devNeeded.push(pc.toUpperCase() + FILES[f] + (backRank + 1));
  }
  const openFiles = [];
  const oppPawnFiles = new Array(8).fill(false);
  for(let f = 0; f < 8; f++){
    let hasMyP = false, hasOppP = false;
    for(let r = 1; r < 7; r++){
      const pc = pos.b[r * 8 + f];
      if(pc === myP) hasMyP = true;
      if(pc === oppP){ hasOppP = true; oppPawnFiles[f] = true; }
    }
    if(!hasMyP && (hasOppP || f === 2 || f === 3 || f === 4)) openFiles.push(FILES[f]);
  }
  const isoOppFiles = [];
  for(let f = 0; f < 8; f++){
    if(oppPawnFiles[f] && (f === 0 || !oppPawnFiles[f - 1]) && (f === 7 || !oppPawnFiles[f + 1])) isoOppFiles.push(FILES[f]);
  }
  const rParts = [];
  if(devNeeded.length) rParts.push('develop ' + devNeeded.slice(0, 3).join('/'));
  if(isoOppFiles.length) rParts.push('target isolated ' + isoOppFiles[0] + '-pawn');
  if(openFiles.length) rParts.push('route rooks to ' + openFiles.slice(0, 2).join('/') + '-file');
  const rText = toStraightAsciiCue((rParts.length ? rParts.join('; ') : 'Coordinate rooks behind central levers') + '.', 140);

  const wParts = [];
  if(line.k === 'p' || (typeof tierOf === 'function' && tierOf(line) === 'trap')){
    wParts.push('Trappy line - double-check forcing replies and tactics');
  } else if(oppSideCastled){
    wParts.push('Fast opposite-wing race - watch counter-storm breakthroughs on your king');
  } else if(!castledSelf && castledOpp){
    wParts.push('Opponent is already castled - avoid opening the center prematurely');
  } else if(inCheck(pos, side)){
    wParts.push('Your king is currently in check');
  } else {
    wParts.push('Check opponent threats and central tension before each move');
  }
  const wText = toStraightAsciiCue(wParts.join('. ') + '.', 140);
  return { g: gText, b: bText, r: rText, w: wText };
}

function spotPosFanout(side, pk, moveKey, opts){
  if(!pk) return 1;
  const s = side === 'b' ? 'b' : 'w';
  const o = (opts && typeof opts === 'object') ? opts : {};
  const actMap = (typeof ACTIVE_POS_INDEX !== 'undefined' && ACTIVE_POS_INDEX) ? ACTIVE_POS_INDEX[s] : null;
  const allMap = (typeof ALL_POS_INDEX !== 'undefined' && ALL_POS_INDEX) ? ALL_POS_INDEX[s] : null;
  const actHas = !!(actMap && actMap.has(pk) && (!o.gid || (actMap.get(pk) || []).some(e => e && Array.isArray(e.lines) && e.lines.some(x => x && x.l && x.l.gid === o.gid))));
  const useAll = !actHas || !!o.includeInactive;
  const map = useAll ? allMap : actMap;
  if(!map || !map.has(pk)) return 1;
  const entries = map.get(pk) || [];
  const mkFilter = (typeof moveKey === 'string' && moveKey) ? moveKey : '';
  const ids = new Set();
  for(let i = 0; i < entries.length; i++){
    const ent = entries[i];
    if(!ent) continue;
    if(mkFilter && typeof moveKeyOf === 'function' && moveKeyOf(ent.move) !== mkFilter) continue;
    const lines = ent.lines;
    if(!Array.isArray(lines)) continue;
    for(let j = 0; j < lines.length; j++){
      const l = lines[j] && lines[j].l;
      if(!l || !l.id) continue;
      if(useAll){
        if(o.gid && l.gid !== o.gid) continue;
      } else if(typeof isActiveLine === 'function' && !isActiveLine(l)){
        continue;
      }
      if(typeof tierOf === 'function' && tierOf(l) === 'off') continue;
      ids.add(l.id);
    }
  }
  return Math.max(1, ids.size);
}

function diagnoseConfusionSlip(line, ply, badMove, badSan){
  const empty = { text: '', confusion: null };
  if(!line || !Array.isArray(line.keys) || !Array.isArray(line.sans) || !Array.isArray(line.moves)) return empty;
  if(typeof ply !== 'number' || ply < 0 || ply >= line.moves.length || !badMove || !badSan) return empty;
  const side = line.side === 'b' ? 'b' : 'w';
  const normCmp = s => String(s || '').replace(/[+#!?]/g, '').trim();
  const bNorm = normCmp(badSan);
  const expNorm = normCmp(line.sans[ply]);
  if(!bNorm || bNorm === expNorm) return empty;
  const idxMap = (typeof ACTIVE_POS_INDEX !== 'undefined' && ACTIVE_POS_INDEX && ACTIVE_POS_INDEX[side]) ? ACTIVE_POS_INDEX[side] : null;
  const activeNonOff = l => !!(l && l.id !== line.id && (typeof isActiveLine !== 'function' || isActiveLine(l)) && (typeof tierOf !== 'function' || tierOf(l) !== 'off'));

  // Priority 1: Exact position exists in another active line (Core vs Sideline/Trap)
  const pk = line.keys[ply];
  if(idxMap && pk && idxMap.has(pk)){
    const entries = idxMap.get(pk) || [];
    const hit = entries.find(e => e && ((e.move && e.move.from === badMove.from && e.move.to === badMove.to && (e.move.promo || '') === (badMove.promo || '')) || normCmp(e.san) === bNorm));
    if(hit && Array.isArray(hit.lines)){
      const others = hit.lines.filter(x => x && activeNonOff(x.l));
      if(others.length){
        const curTier = (typeof tierOf === 'function') ? tierOf(line) : 'core';
        const hasOtherCore = others.some(x => (typeof tierOf === 'function' ? tierOf(x.l) : 'core') === 'core' && x.l.k !== 'p');
        if(curTier === 'core' && !hasOtherCore){
          return {
            text: toStraightAsciiCue('Sideline/Trap move: ' + badSan + ' is not your Core line here.', 96),
            confusion: { kind: 'noncore', hubPk: '', side, moveKeyA: '', moveKeyB: '', sisOpp: '' }
          };
        }
        if(curTier !== 'core' && hasOtherCore){
          return {
            text: toStraightAsciiCue('Core move: ' + badSan + ' is your main line, not this variation.', 96),
            confusion: { kind: 'noncore', hubPk: '', side, moveKeyA: '', moveKeyB: '', sisOpp: '' }
          };
        }
      }
    }
  }

  // Priority 2: Premature same-line move order (strictly bounded by effectiveEndPly)
  const effLim = (typeof effectiveEndPly === 'function' && typeof recOf === 'function')
    ? Math.min(line.sans.length, effectiveEndPly(line, recOf(line)))
    : line.sans.length;
  for(let k = ply + 2; k <= ply + 6 && k < effLim; k += 2){
    if(normCmp(line.sans[k]) === bNorm){
      const mvNum = Math.floor(k / 2) + 1;
      return {
        text: toStraightAsciiCue('Too early: ' + badSan + ' comes on move ' + mvNum + ' in this line.', 96),
        confusion: { kind: 'order', hubPk: '', side, moveKeyA: '', moveKeyB: '', sisOpp: '' }
      };
    }
  }

  // Priority 3: 1-ply sister fork (only emits hubPk here for #fcCompareBtn)
  if(ply >= 1 && idxMap && line.keys[ply - 1]){
    const hubPk = line.keys[ply - 1];
    const curOppSan = line.sans[ply - 1];
    const curOppMk = moveKeyOf(line.moves[ply - 1]);
    const oppEntries = idxMap.get(hubPk) || [];
    let bestP3 = null;
    outerP3:
    for(let i = 0; i < oppEntries.length; i++){
      const oe = oppEntries[i];
      if(!oe || !oe.move || !oe.san || moveKeyOf(oe.move) === curOppMk || !Array.isArray(oe.lines)) continue;
      const sisOppMk = moveKeyOf(oe.move);
      const seenKey = new Set();
      for(let j = 0; j < oe.lines.length; j++){
        const x = oe.lines[j];
        if(!x || !activeNonOff(x.l) || !Array.isArray(x.l.sans)) continue;
        if(x.nextPly < x.l.sans.length && ((x.nextPly % 2 === 0 ? 'w' : 'b') === side) && normCmp(x.l.sans[x.nextPly]) === bNorm){
          const sameGid = x.l.gid === line.gid;
          const isCore = (typeof tierOf === 'function' ? tierOf(x.l) : 'core') === 'core' && x.l.k !== 'p';
          const dedupK = (sameGid ? '1' : '0') + '|' + (isCore ? '1' : '0');
          if(seenKey.has(dedupK)) continue;
          seenKey.add(dedupK);
          const rank = (sameGid ? 0 : 2) + (isCore ? 0 : 1);
          if(!bestP3 || rank < bestP3.rank){
            bestP3 = { rank, sameGid, sisOppMk, san: oe.san };
            if(rank === 0) break outerP3;
          }
        }
      }
    }
    if(bestP3){
      return {
        text: toStraightAsciiCue('Mix-up: ' + badSan + ' is after ' + bestP3.san + ' (here ' + curOppSan + ').', 96),
        confusion: { kind: 'sister', hubPk, side, moveKeyA: curOppMk, moveKeyB: bestP3.sisOppMk, sisOpp: bestP3.san, sameGid: bestP3.sameGid }
      };
    }
  }

  // Priority 4: 2-ply grandparent fork (never emits hubPk for #fcCompareBtn)
  if(ply >= 3 && idxMap && line.keys[ply - 3]){
    const gpPk = line.keys[ply - 3];
    const curGpMk = moveKeyOf(line.moves[ply - 3]);
    const gpEntries = idxMap.get(gpPk) || [];
    let bestP4 = null;
    outerP4:
    for(let i = 0; i < gpEntries.length; i++){
      const ge = gpEntries[i];
      if(!ge || !ge.move || !ge.san || moveKeyOf(ge.move) === curGpMk || !Array.isArray(ge.lines)) continue;
      const seenKey = new Set();
      for(let j = 0; j < ge.lines.length; j++){
        const x = ge.lines[j];
        if(!x || !activeNonOff(x.l) || !Array.isArray(x.l.sans)) continue;
        const p2 = x.nextPly + 2;
        if(p2 < x.l.sans.length && ((p2 % 2 === 0 ? 'w' : 'b') === side) && normCmp(x.l.sans[p2]) === bNorm){
          const sameGid = x.l.gid === line.gid;
          const isCore = (typeof tierOf === 'function' ? tierOf(x.l) : 'core') === 'core' && x.l.k !== 'p';
          const dedupK = (sameGid ? '1' : '0') + '|' + (isCore ? '1' : '0');
          if(seenKey.has(dedupK)) continue;
          seenKey.add(dedupK);
          const rank = (sameGid ? 0 : 2) + (isCore ? 0 : 1);
          if(!bestP4 || rank < bestP4.rank){
            bestP4 = { rank, san: ge.san };
            if(rank === 0) break outerP4;
          }
        }
      }
    }
    if(bestP4){
      return {
        text: toStraightAsciiCue('Mix-up: ' + badSan + ' belongs to the ' + bestP4.san + ' branch.', 96),
        confusion: { kind: 'gp', hubPk: '', side, moveKeyA: '', moveKeyB: '', sisOpp: bestP4.san }
      };
    }
  }

  return empty;
}

async function shareGhostCodeToClipboard(label, text){
  const clean = String(text || '').trim();
  if(!clean) return false;
  if(typeof S !== 'undefined' && S) S.lastOwnSharedCode = clean;
  try{
    if(typeof window !== 'undefined' && window.AndroidBridge && typeof window.AndroidBridge.copyGhostText === 'function'){
      window.AndroidBridge.copyGhostText(String(label || 'OR1_GHOST'), clean);
      return true;
    }
  }catch(e){}
  try{
    if(typeof navigator !== 'undefined' && navigator.clipboard && typeof window !== 'undefined' && window.isSecureContext){
      await navigator.clipboard.writeText(clean);
      return true;
    }
  }catch(e){}
  if(typeof execCopyTextarea === 'function'){
    try{ return !!execCopyTextarea(clean); }catch(e){}
  }
  return false;
}

