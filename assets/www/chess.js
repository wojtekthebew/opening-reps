// ======================= CHESS CORE, COMPILER, AUDITOR & PGN =======================
const FILES='abcdefgh';
const GLYPH={K:'♚\uFE0E',Q:'♛\uFE0E',R:'♜\uFE0E',B:'♝\uFE0E',N:'♞\uFE0E',P:'♟\uFE0E'};
const sqi=n=>(n.charCodeAt(1)-49)*8+(n.charCodeAt(0)-97);
const sqNameOf=i=>FILES[i&7]+((i>>3)+1);
const isW=p=>!!p&&p===p.toUpperCase();
const colorOf=p=>p?(isW(p)?'w':'b'):null;

function startPos(){
  const b=new Array(64).fill(null), back='RNBQKBNR';
  for(let f=0;f<8;f++){b[f]=back[f];b[8+f]='P';b[48+f]='p';b[56+f]=back[f].toLowerCase();}
  return {b,turn:'w',cr:{K:1,Q:1,k:1,q:1},ep:-1};
}
function clonePos(p){ return {b:p.b.slice(), turn:p.turn, cr:{...p.cr}, ep:p.ep}; }

function attacks(pos,from,to){
  const p=pos.b[from]; if(!p||from===to) return false;
  const t=p.toUpperCase(), fr=from>>3, ff=from&7, tr=to>>3, tf=to&7, dr=tr-fr, df=tf-ff;
  if(t==='P') return dr===(isW(p)?1:-1)&&Math.abs(df)===1;
  if(t==='N') return (Math.abs(dr)===1&&Math.abs(df)===2)||(Math.abs(dr)===2&&Math.abs(df)===1);
  if(t==='K') return Math.max(Math.abs(dr),Math.abs(df))===1;
  const straight=dr===0||df===0, diag=Math.abs(dr)===Math.abs(df);
  if(t==='R'&&!straight) return false;
  if(t==='B'&&!diag) return false;
  if(t==='Q'&&!straight&&!diag) return false;
  const sr=Math.sign(dr), sf=Math.sign(df);
  let r=fr+sr, f=ff+sf;
  while(r!==tr||f!==tf){ if(pos.b[r*8+f]) return false; r+=sr; f+=sf; }
  return true;
}
function attacked(pos,s,by){
  for(let i=0;i<64;i++){const p=pos.b[i]; if(p&&colorOf(p)===by&&attacks(pos,i,s)) return true;}
  return false;
}
function inCheck(pos,c){ const s=pos.b.indexOf(c==='w'?'K':'k'); if(s<0) return false; return attacked(pos,s,c==='w'?'b':'w'); }

function canMove(pos,from,to){
  const p=pos.b[from]; if(!p||colorOf(p)!==pos.turn||from===to) return false;
  const target=pos.b[to]; if(target&&colorOf(target)===pos.turn) return false;
  if(p.toUpperCase()==='P'){
    const d=isW(p)?1:-1, fr=from>>3, ff=from&7, tr=to>>3, tf=to&7;
    if(tf===ff){
      if(target) return false;
      if(tr-fr===d) return true;
      return fr===(isW(p)?1:6)&&tr-fr===2*d&&!pos.b[from+8*d];
    }
    if(Math.abs(tf-ff)===1&&tr-fr===d) return !!target||to===pos.ep;
    return false;
  }
  return attacks(pos,from,to);
}

function castleMove(pos,side){
  const w=pos.turn==='w', r=w?0:7, e=r*8+4, opp=w?'b':'w';
  if(!pos.cr[w?side:side.toLowerCase()]) return null;
  if(pos.b[e]!==(w?'K':'k')) return null;
  if(side==='K'){
    if(pos.b[e+3]!==(w?'R':'r')) return null;
    if(pos.b[e+1]||pos.b[e+2]) return null;
    if(attacked(pos,e,opp)||attacked(pos,e+1,opp)||attacked(pos,e+2,opp)) return null;
    return {from:e,to:e+2};
  }
  if(pos.b[e-4]!==(w?'R':'r')) return null;
  if(pos.b[e-1]||pos.b[e-2]||pos.b[e-3]) return null;
  if(attacked(pos,e,opp)||attacked(pos,e-1,opp)||attacked(pos,e-2,opp)) return null;
  return {from:e,to:e-2};
}

function makeMove(pos,m){
  const b=pos.b.slice(), cr={...pos.cr}, p=b[m.from], w=isW(p); let ep=-1;
  if(p.toUpperCase()==='P'){
    if(m.to===pos.ep&&!b[m.to]) b[m.to+(w?-8:8)]=null;
    if(Math.abs(m.to-m.from)===16) ep=(m.from+m.to)/2;
  }
  b[m.to]=m.promo?(w?m.promo:m.promo.toLowerCase()):p; b[m.from]=null;
  if(p.toUpperCase()==='K'){
    if(m.to-m.from===2){b[m.from+1]=b[m.from+3];b[m.from+3]=null;}
    if(m.from-m.to===2){b[m.from-1]=b[m.from-4];b[m.from-4]=null;}
    if(w){cr.K=0;cr.Q=0;}else{cr.k=0;cr.q=0;}
  }
  [m.from,m.to].forEach(s=>{if(s===0)cr.Q=0;if(s===7)cr.K=0;if(s===56)cr.q=0;if(s===63)cr.k=0;});
  return {b,turn:pos.turn==='w'?'b':'w',cr,ep};
}

const legal=(pos,m)=>!inCheck(makeMove(pos,m),pos.turn);

function needsPromoChoice(pos,from,to){
  const p=pos.b[from];
  if(!p||colorOf(p)!==pos.turn||p.toUpperCase()!=='P') return false;
  if(((to>>3)!==7&&(to>>3)!==0)||!canMove(pos,from,to)) return false;
  return legal(pos,{from,to,promo:'Q'});
}

function userMove(pos,from,to,promoChoice){
  const p=pos.b[from]; if(!p||colorOf(p)!==pos.turn) return null;
  if(p.toUpperCase()==='K'&&(from>>3)===(to>>3)&&Math.abs(to-from)===2){
    const c=castleMove(pos,to>from?'K':'Q'); return c&&c.to===to?c:null;
  }
  if(!canMove(pos,from,to)) return null;
  const m={from,to};
  if(p.toUpperCase()==='P'&&((to>>3)===7||(to>>3)===0)){
    const pr=promoChoice?String(promoChoice).toUpperCase():'Q';
    m.promo=['Q','N','R','B'].includes(pr)?pr:'Q';
  }
  return legal(pos,m)?m:null;
}

function moveToSAN(pos,m){
  const p=pos.b[m.from], t=p.toUpperCase();
  const next=makeMove(pos,m);
  const chk=inCheck(next,next.turn)?(hasLegalMove(next)?'+':'#'):'';
  if(t==='K'&&Math.abs(m.to-m.from)===2) return (m.to>m.from?'O-O':'O-O-O')+chk;
  const cap=!!pos.b[m.to]||(t==='P'&&m.to===pos.ep);
  if(t==='P'){
    const pre=cap?(FILES[m.from&7]+'x'):'';
    const pro=m.promo?('='+m.promo):'';
    return pre+sqNameOf(m.to)+pro+chk;
  }
  let amb=[];
  for(let i=0;i<64;i++){
    if(i===m.from) continue;
    const q=pos.b[i];
    if(q&&q===p&&canMove(pos,i,m.to)&&legal(pos,{from:i,to:m.to})) amb.push(i);
  }
  let dis='';
  if(amb.length){
    const sameF=amb.some(i=>(i&7)===(m.from&7));
    const sameR=amb.some(i=>(i>>3)===(m.from>>3));
    if(!sameF) dis=FILES[m.from&7];
    else if(!sameR) dis=String((m.from>>3)+1);
    else dis=sqNameOf(m.from);
  }
  return t+dis+(cap?'x':'')+sqNameOf(m.to)+chk;
}

function parseSAN(pos,san){
  const s=san.replace(/[+#!?]/g,'');
  if(s==='O-O'||s==='0-0') return castleMove(pos,'K');
  if(s==='O-O-O'||s==='0-0-0') return castleMove(pos,'Q');
  const mm=s.match(/^([NBRQK])?([a-h])?([1-8])?(x)?([a-h][1-8])(?:=?([NBRQnbrq]))?$/);
  if(!mm) return null;
  const type=mm[1]||'P', to=sqi(mm[5]), c=[];
  if(mm[6] && (type!=='P' || ((to>>3)!==7 && (to>>3)!==0))) return null;
  for(let i=0;i<64;i++){
    const p=pos.b[i]; if(!p||colorOf(p)!==pos.turn||p.toUpperCase()!==type) continue;
    if(mm[2]&&FILES[i&7]!==mm[2]) continue;
    if(mm[3]&&String((i>>3)+1)!==mm[3]) continue;
    if(!canMove(pos,i,to)) continue;
    const m={from:i,to};
    if(mm[6]) m.promo=mm[6].toUpperCase();
    else if(type==='P' && ((to>>3)===7 || (to>>3)===0)) m.promo='Q';
    if(mm[4]&&!pos.b[to]&&!(type==='P'&&to===pos.ep)) continue;
    if(legal(pos,m)) c.push(m);
  }
  return c.length===1?c[0]:null;
}

function hasLegalEnPassant(pos){
  const ep=pos.ep;
  if(ep==null||ep<0||ep>63) return false;
  const epFile=ep&7;
  const wantPawn=pos.turn==='w'?'P':'p';
  const rowStep=pos.turn==='w'?-8:8;
  const leftSq=epFile>0?ep+rowStep-1:-1;
  const rightSq=epFile<7?ep+rowStep+1:-1;
  if(leftSq>=0&&pos.b[leftSq]===wantPawn&&legal(pos,{from:leftSq,to:ep})) return true;
  if(rightSq>=0&&pos.b[rightSq]===wantPawn&&legal(pos,{from:rightSq,to:ep})) return true;
  return false;
}

function hasLegalMove(pos){
  if(!pos || !pos.b) return false;
  for(let from=0;from<64;from++){
    const p=pos.b[from];
    if(!p || colorOf(p)!==pos.turn) continue;
    for(let to=0;to<64;to++){
      if(from===to) continue;
      if(userMove(pos, from, to)) return true;
    }
  }
  return false;
}

function posKeyBase(pos){
  let rows=[];
  for(let r=7;r>=0;r--){
    let row='', emp=0;
    for(let f=0;f<8;f++){
      const p=pos.b[r*8+f];
      if(!p) emp++;
      else{ if(emp){row+=emp;emp=0;} row+=p; }
    }
    if(emp) row+=emp;
    rows.push(row);
  }
  let cr='';
  if(pos.cr.K) cr+='K'; if(pos.cr.Q) cr+='Q';
  if(pos.cr.k) cr+='k'; if(pos.cr.q) cr+='q';
  return rows.join('/')+' '+pos.turn+' '+(cr||'-');
}

function posKey(pos){
  const base=posKeyBase(pos);
  return hasLegalEnPassant(pos)?(base+' '+sqNameOf(pos.ep)):base;
}

function toFEN(pos, ply){
  const ep = pos.ep>=0 ? sqNameOf(pos.ep) : '-';
  const full = Math.floor((ply||0)/2)+1;
  return posKeyBase(pos)+' '+ep+' 0 '+full;
}

const tokens=str=>str.split(/\s+/).map(t=>t.replace(/^\d+\.(\.\.)?/,'')).filter(Boolean);

function formatMovesStr(sans){
  let out=[];
  for(let k=0;k<sans.length;k++){
    if(k%2===0) out.push((k/2+1)+'.'+sans[k]);
    else out.push(sans[k]);
  }
  return out.join(' ');
}

function compile(line){
  let pos=startPos(); const sans=tokens(line.m), moves=[], keys=[posKey(pos)];
  if(!sans.length) return {err:(line.n||line.id)+': empty move list'};
  for(let k=0;k<sans.length;k++){
    const m=parseSAN(pos,sans[k]);
    if(!m) return {err:(line.n||line.id)+': "'+sans[k]+'" (ply '+(k+1)+') is not legal'};
    if(!userMove(pos,m.from,m.to,m.promo)) return {err:(line.n||line.id)+': tap-input check failed at '+sans[k]};
    moves.push(m); pos=makeMove(pos,m); keys.push(posKey(pos));
  }
  return {sans,moves,keys};
}

function auditGroupLines(gid, side, lines){
  const warnings=[];
  const seenPos=new Map();
  lines.forEach(l=>{
    const c=compile(l);
    if(c.err) return;
    const endSide = (c.moves.length%2===1)?'w':'b';
    if(endSide!==side) warnings.push(`⚠️ [${gid}] "${l.n}" ends on opponent's move (${c.moves.length} plies).`);
    if(l.p && Array.isArray(l.p.a)){
      l.p.a.forEach(tok=>{
        if(!/^([gbr]:[a-h][1-8]-[a-h][1-8]|r:[a-h][1-8])$/.test(tok)){
          warnings.push(`⚠️ [${gid}] "${l.n}" has invalid arrow token "${tok}" (use g:a1-a2, b:a1-a2, r:a1-a2, or r:d5).`);
        }
      });
    }
    const isCore = (!l.t || l.t==='core') && !l.k;
    if(!isCore) return;
    for(let ply=0;ply<c.moves.length;ply++){
      const turn=(ply%2===0)?'w':'b';
      if(turn!==side) continue;
      const key=c.keys[ply];
      const mvKey=c.moves[ply].from+'-'+c.moves[ply].to+(c.moves[ply].promo||'');
      if(seenPos.has(key)){
        const prev=seenPos.get(key);
        if(prev.mvKey!==mvKey){
          warnings.push(`⚠️ Self-branch in [${gid}] at ply ${ply+1}: "${prev.n}" plays ${prev.san} vs "${l.n}" plays ${c.sans[ply]}`);
        }
      } else {
        seenPos.set(key, {mvKey, san:c.sans[ply], n:l.n});
      }
    }
  });
  return warnings;
}

// ======================= PGN STUDY PARSER & EXPORTER =======================
function parseLichessAnnotations(comment){
  const norm=(comment||'').replace(/\s+/g,' ').trim();
  const arrows=[];
  const colMap={G:'g',B:'b',R:'r',Y:'g'};
  const calRe=/\[%cal\s+([^\]]+)\]/gi;
  let m;
  while((m=calRe.exec(norm))){
    m[1].split(',').forEach(tok=>{
      tok=tok.trim();
      const mm=tok.match(/^([GBRY])([a-h][1-8])([a-h][1-8])$/i);
      if(mm) arrows.push((colMap[mm[1].toUpperCase()]||'b')+':'+mm[2].toLowerCase()+'-'+mm[3].toLowerCase());
    });
  }
  const cslRe=/\[%csl\s+([^\]]+)\]/gi;
  while((m=cslRe.exec(norm))){
    m[1].split(',').forEach(tok=>{
      tok=tok.trim();
      const mm=tok.match(/^([GBRY])([a-h][1-8])$/i);
      if(mm) arrows.push('r:'+mm[2].toLowerCase());
    });
  }
  const cleanText = norm.replace(/\[%[a-z]+\s+[^\]]*\]/gi,'').replace(/\s+/g,' ').trim();
  return {cleanText, arrows};
}

// v13: tolerant splitter — handles Lichess exports, studies, and hand-pasted lists like
// "2. 1. e4 c6 …" / "4. [Variant …]" (numbered list prefixes) with no headers between games.
const PGN_HDR_RE=/^\s*(?:\d+\.\s*)?\[([A-Za-z0-9_]+)\s+"((?:\\.|[^"\\])*)"\]\s*$/;
function splitPgnGames(raw){
  const lines=raw.replace(/\r\n/g,'\n').split('\n');
  const games=[]; let cur=[], inMoves=false, seenHdr=false, sawBlankAfterHdr=false, inComment=false;
  for(const ln of lines){
    if(!inComment){
      const hdrM=ln.match(PGN_HDR_RE);
      if(hdrM){
        if(inMoves || (seenHdr && (sawBlankAfterHdr || /^Event$/i.test(hdrM[1])))){
          if(cur.join('\n').trim()) games.push(cur.join('\n'));
          cur=[ln]; inMoves=false; seenHdr=true; sawBlankAfterHdr=false;
        } else {
          cur.push(ln); seenHdr=true; sawBlankAfterHdr=false;
        }
        continue;
      }
      if(!ln.trim()){
        cur.push(ln);
        if(seenHdr && !inMoves) sawBlankAfterHdr=true;
        continue;
      }
    }
    const wasInComment=inComment;
    let nonCom='';
    for(let i=0;i<ln.length;i++){
      const ch=ln[i];
      if(inComment){ if(ch==='}') inComment=false; }
      else {
        if(ch==='{') inComment=true;
        else if(ch===';') break;
        else nonCom+=ch;
      }
    }
    const nonComTrimmed=nonCom.trim();
    const isNewGame=!wasInComment && inMoves && /^\s*(?:\d+\.\s+)?1\.\s*[a-hNBRQKO]/.test(nonComTrimmed);
    if(isNewGame){
      if(cur.join('\n').trim()) games.push(cur.join('\n'));
      cur=[ln]; inMoves=true; seenHdr=false; sawBlankAfterHdr=false;
    } else {
      cur.push(ln);
      if(nonComTrimmed) inMoves=true;
    }
  }
  if(cur.join('\n').trim()) games.push(cur.join('\n'));
  return games;
}
function pgnHeaders(gm){
  const headers={};
  const body=gm.split('\n').filter(ln=>{
    const m=ln.match(PGN_HDR_RE);
    if(m){ headers[m[1]]=m[2].replace(/\\"/g,'"').replace(/\\\\/g,'\\'); return false; }
    return true;
  }).join('\n');
  return {headers, body};
}
function parseFEN(fen){
  const parts=(fen||'').trim().split(/\s+/);
  const rows=(parts[0]||'').split('/'); if(rows.length!==8) return null;
  const b=new Array(64).fill(null);
  for(let i=0;i<8;i++){
    let f=0; const r=7-i;
    for(const ch of rows[i]){
      if(/[1-8]/.test(ch)) f+=+ch;
      else if(/^[pnbrqkPNBRQK]$/.test(ch)){ if(f>7) return null; b[r*8+f]=ch; f++; }
      else return null;
    }
    if(f!==8) return null;
  }
  const cs=parts[2]||'-';
  const epStr=(parts[3]&&/^[a-h][36]$/.test(parts[3]))?parts[3]:'';
  return {b, turn:parts[1]==='b'?'b':'w', cr:{K:cs.includes('K')?1:0,Q:cs.includes('Q')?1:0,k:cs.includes('k')?1:0,q:cs.includes('q')?1:0}, ep:epStr?sqi(epStr):-1};
}

function tokenizePgnBody(body){
  const out=[]; let i=0, n=body.length;
  while(i<n){
    const ch=body[i];
    if(/\s/.test(ch)){ i++; continue; }
    if(ch==='{'){
      let j=i+1; while(j<n && body[j]!=='}') j++;
      out.push({t:'com', v:body.slice(i+1,j)});
      i=j+1; continue;
    }
    if(ch===';'){
      let j=i+1; while(j<n && body[j]!=='\n') j++;
      i=j+1; continue;
    }
    if(ch==='('||ch===')'){ out.push({t:ch}); i++; continue; }
    let j=i;
    while(j<n && !/[\s(){};]/.test(body[j])) j++;
    const tok=body.slice(i,j);
    i=j;
    if(/^(1-0|0-1|1\/2-1\/2|\*)$/.test(tok)) continue;
    if(/^(\d+\.+|\.{2,3})$/.test(tok)) continue;
    if(/^\$\d+$/.test(tok)){ out.push({t:'nag', v:tok}); continue; }
    const clean=tok.replace(/^(\d+\.+|\.{2,3})/,'');
    if(clean) out.push({t:'san', v:clean});
  }
  return out;
}

function parsePgnTree(tokensArr){
  const root={san:null, children:[], comment:'', bad:false};
  let idx=0;
  function parseSeq(parent, depth){
    let cur=parent, prevParent=parent, pendingCom='';
    while(idx<tokensArr.length){
      const tk=tokensArr[idx];
      if(tk.t===')'){ idx++; if(depth===0) continue; return; }
      if(tk.t==='('){
        idx++;
        parseSeq(prevParent, depth+1);
        continue;
      }
      if(tk.t==='com'){
        if(cur===parent && parent!==root) pendingCom=(pendingCom?(pendingCom+' '):'')+tk.v;
        else cur.comment=(cur.comment?(cur.comment+' '):'')+tk.v;
        idx++; continue;
      }
      if(tk.t==='nag'){
        if(tk.v==='$2'||tk.v==='$4') cur.bad=true;
        idx++; continue;
      }
      if(tk.t==='san'){
        const hasBad=/(?:\?\?|(?:^|[^!])\?(?!\!))/.test(tk.v);
        const node={san:tk.v.replace(/[!?]+$/,''), raw:tk.v, children:[], comment:pendingCom, bad:hasBad};
        pendingCom='';
        cur.children.push(node);
        prevParent=cur;
        cur=node;
        idx++;
      }
    }
  }
  parseSeq(root, 0);
  return root;
}

function parsePgnStudy(raw, gid, opts){
  const grpList=(typeof allGroups==='function')?allGroups():DATA;
  const g=grpList.find(x=>x.id===gid);
  const side=g.side;
  const games=splitPgnGames(raw);
  const results=[], warns=[];
  const canonSansOf=mvs=>{ let p=startPos(); return mvs.map(m=>{ const s=moveToSAN(p,m); p=makeMove(p,m); return s; }); };
  const sigOf=sansArr=>sansArr.map(x=>x.replace(/[+#!?]/g,'')).join(' ');
  const buildExistSet=grp=>new Set((grp.ok||[]).map(l=>sigOf(l.moves?canonSansOf(l.moves):l.sans)));
  const existingMoves=buildExistSet(g);
  const batchMoves=new Set();

  games.forEach((gm, gIdx)=>{
    const {headers, body}=pgnHeaders(gm);
    const chapName = headers.ChapterName || headers.Event || ('Chapter '+(gIdx+1));
    let prefix=[], lineGid=gid, lineSide=side;
    if(headers.FEN && !headers.FEN.startsWith('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR')){
      // v13: "From Position" chapters — find a repertoire line that reaches this position and use its moves as the prefix
      const res = opts.resolveFen ? opts.resolveFen(headers.FEN, gid) : null;
      if(!res){ warns.push(`Skipped "${chapName}" — starts from a position that isn't in your repertoire yet (FEN ${headers.FEN.split(' ').slice(0,2).join(' ')}).`); return; }
      prefix=res.sans; lineGid=res.gid; lineSide=res.side;
      if(lineGid!==gid) warns.push(`"${chapName}" starts from a ${res.groupName} position — its lines go to ${res.groupName}.`);
    }
    const toks=tokenizePgnBody(body);
    if(!toks.length) return;
    const root=parsePgnTree(toks);
    const leaves=[];
    const gObj=grpList.find(x=>x.id===lineGid)||g;
    const exist=lineGid===gid?existingMoves:buildExistSet(gObj);

    function walk(node, path, lastComment, arrows, plyComments){
      const kids=node.children;
      const ply=path.length;
      const turn=(ply%2===0)?'w':'b';
      const capped = opts.maxPlies>0 && ply>=opts.maxPlies+prefix.length;
      const avail = (opts.skipBad && turn===lineSide) ? kids.filter(ch=>!ch.bad) : kids;
      if(!avail.length || capped){
        if(path.length>prefix.length) leaves.push({path, comment:lastComment, arrows, plyComments});
        return;
      }
      const nextKids = (opts.oppOnly && turn===lineSide) ? [avail[0]] : avail;
      nextKids.forEach(ch=>{
        const ann=parseLichessAnnotations(ch.comment);
        const nextCom=ann.cleanText || lastComment;
        const nextArr=ann.arrows.length ? ann.arrows : arrows;
        const nextPC=ann.cleanText ? Object.assign({}, plyComments, {[ply]: ann.cleanText}) : plyComments;
        walk(ch, path.concat([ch.san]), nextCom, nextArr, nextPC);
      });
    }
    const rootAnn=parseLichessAnnotations(root.comment);
    walk(root, prefix.slice(), rootAnn.cleanText, rootAnn.arrows, {});

    leaves.forEach((lf, lIdx)=>{
      let sans=lf.path.slice();
      if(opts.trimOpp && sans.length>1){
        const endSide=(sans.length%2===1)?'w':'b';
        if(endSide!==lineSide) sans.pop();
      }
      const sig=sigOf(sans);
      const bKey=lineGid+'|'+sig;
      if(sans.length<=prefix.length || exist.has(sig) || batchMoves.has(bKey)) return;
      const mStr=formatMovesStr(sans);
      const name=leaves.length>1 ? `${chapName} (#${lIdx+1}: ${sans.slice(Math.max(0,sans.length-3)).join(' ')})` : chapName;
      const cand={
        id: lineGid+'_pgn_'+Date.now()+'_'+gIdx+'_'+lIdx,
        gid:lineGid, n:name, m:mStr, i:lf.comment || ('Imported from '+chapName), k:''
      };
      const cleanPC={};
      Object.keys(lf.plyComments||{}).forEach(pk=>{ if(+pk < sans.length) cleanPC[pk]=lf.plyComments[pk]; });
      if(Object.keys(cleanPC).length) cand.c=cleanPC;
      if(lf.arrows.length){
        cand.p={st:'Imported Study', g:lf.comment||'Imported study line.', b:'Review key breaks in Sandbox.', r:'Follow highlighted study arrows.', w:'Double-check tactics with engine when online.', a:lf.arrows.slice(0,5)};
      }
      const c=compile(cand);
      if(c.err){ warns.push('Skipped illegal branch: '+c.err); return; }
      const canonSans=canonSansOf(c.moves);
      const canonSig=sigOf(canonSans);
      const canonBKey=lineGid+'|'+canonSig;
      if(exist.has(canonSig) || batchMoves.has(canonBKey)) return;
      cand.m=formatMovesStr(canonSans);
      if(leaves.length>1) cand.n=`${chapName} (#${lIdx+1}: ${canonSans.slice(Math.max(0,canonSans.length-3)).join(' ')})`;
      batchMoves.add(canonBKey);
      results.push({line:cand, plies:c.moves.length, checked:true});
    });
  });
  return {results, warns};
}

function exportToPGN(groups, mode, opts){
  const fmt = (mode === 'flat') ? 'flat' : 'tree';
  const coreOnly = !!(opts && opts.coreOnly);
  const keepLine = l => {
    if(!coreOnly) return true;
    const t = (typeof tierOf === 'function') ? tierOf(l) : (l.t || (l.k==='p' ? 'trap' : 'core'));
    return t === 'core' && l.k !== 'p';
  };
  const blocks=[];
  const esc=s=>String(s||'').replace(/"/g,"'").replace(/[{}]/g,'').replace(/\s+/g,' ').trim();
  const pushUniq=(arr, txt)=>{ if(txt && !arr.includes(txt)) arr.push(txt); };
  const formatOverlayTags=l=>{
    const cal=[], csl=[];
    (l.p && l.p.a || []).forEach(tok=>{
      const [kind, spec]=tok.split(':');
      if(!spec) return;
      if(kind==='r' && !spec.includes('-')) csl.push('R'+spec);
      else {
        const [s1,s2]=spec.split('-');
        if(s1&&s2) cal.push((kind==='g'?'G':(kind==='r'?'R':'B'))+s1+s2);
      }
    });
    const tags=[];
    if(cal.length) tags.push(`[%cal ${cal.join(',')}]`);
    if(csl.length) tags.push(`[%csl ${csl.join(',')}]`);
    return tags.join(' ');
  };
  const formatLeafComment=(l, includeName)=>{
    const parts=[];
    if(includeName && l.n) parts.push(esc(l.n));
    const intro=esc(l.i||'');
    if(intro) parts.push(intro);
    if(l.p && l.p.g) parts.push('Goal: '+esc(l.p.g));
    let com=parts.join(' | ');
    const ov=formatOverlayTags(l);
    if(ov) com += (com?' ':'') + ov;
    return com;
  };
  if(fmt === 'flat'){
    groups.forEach(g=>{
      (g.lines||[]).filter(keepLine).forEach(l=>{
        const com=formatLeafComment(l, false);
        const hdr=[
          `[Event "${esc(g.name)} — ${esc(l.n)}"]`,
          `[ChapterName "${esc(l.n)}"]`,
          `[White "${g.side==='w'?'Repertoire':'Opponent'}"]`,
          `[Black "${g.side==='b'?'Repertoire':'Opponent'}"]`,
          `[Orientation "${g.side==='w'?'white':'black'}"]`,
          `[Result "*"]`
        ].join('\n');
        blocks.push(hdr + '\n\n' + l.m + (com ? ` { ${com} }` : '') + ' *');
      });
    });
    return blocks.join('\n\n\n');
  }
  // Lichess-friendly variation tree: 1 chapter per opening group
  const fmtMove=(ch, forceNum)=>{
    const mn=Math.floor((ch.ply-1)/2)+1;
    if(ch.ply%2===1) return `${mn}. ${ch.san}`;
    return forceNum ? `${mn}... ${ch.san}` : ch.san;
  };
  const sortKids=kids=>kids.sort((a,b)=>(b.isCore?1:0)-(a.isCore?1:0) || (b.count-a.count));
  const emitNode=(node, needNum)=>{
    const kids=sortKids([...node.children.values()]);
    if(!kids.length) return '';
    const main=kids[0], vars=kids.slice(1);
    const out=[fmtMove(main, needNum)];
    let nextNeedNum=false;
    if(main.comments.length){
      out.push(`{ ${main.comments.join(' | ')} }`);
      nextNeedNum=true;
    }
    vars.forEach(v=>{
      const vParts=[fmtMove(v, true)];
      if(v.comments.length) vParts.push(`{ ${v.comments.join(' | ')} }`);
      if(v.children.size) vParts.push(emitNode(v, v.comments.length>0));
      out.push(`(${vParts.join(' ')})`);
      nextNeedNum=true;
    });
    if(main.children.size) out.push(emitNode(main, nextNeedNum));
    return out.join(' ');
  };
  groups.forEach(g=>{
    const rawLines=(g.lines||[]).filter(keepLine);
    if(!rawLines.length) return;
    const compiled=[];
    rawLines.forEach(l=>{
      const c=compile({...l, side:g.side});
      if(c.err) return;
      const isCore=(!l.t || l.t==='core') && !l.k;
      const isTrap=(l.k==='p' || l.t==='trap');
      compiled.push({l, c, isCore, isTrap});
    });
    if(!compiled.length) return;
    compiled.sort((a,b)=>
      ((b.isCore?1:0)-(a.isCore?1:0)) ||
      ((a.isTrap?1:0)-(b.isTrap?1:0)) ||
      (b.c.sans.length-a.c.sans.length)
    );
    const root={ply:0, san:'', children:new Map(), comments:[], isCore:false, count:0};
    compiled.forEach(({l, c, isCore})=>{
      let cur=root;
      for(let k=0;k<c.sans.length;k++){
        const san=c.sans[k];
        let ch=cur.children.get(san);
        if(!ch){
          ch={ply:k+1, san, children:new Map(), comments:[], isCore:false, count:0};
          cur.children.set(san, ch);
        }
        ch.count++;
        if(isCore) ch.isCore=true;
        if(l.c && Object.prototype.hasOwnProperty.call(l.c, k)){
          pushUniq(ch.comments, esc(l.c[k]));
        }
        cur=ch;
      }
      pushUniq(cur.comments, formatLeafComment(l, true));
    });
    const body=emitNode(root, true);
    if(!body) return;
    const hdr=[
      `[Event "${esc(g.name)}"]`,
      `[ChapterName "${esc(g.name)}"]`,
      `[White "${g.side==='w'?'Repertoire':'Opponent'}"]`,
      `[Black "${g.side==='b'?'Repertoire':'Opponent'}"]`,
      `[Orientation "${g.side==='w'?'white':'black'}"]`,
      `[Result "*"]`
    ].join('\n');
    blocks.push(hdr + '\n\n' + body + ' *');
  });
  return blocks.join('\n\n\n');
}
