const $=id=>document.getElementById(id);
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const pick=a=>a[Math.floor(Math.random()*a.length)];
let mode='single', difficulty='normal', selSide=0, selIndex=0, pickHero=HEROES[0], pickMonster=MONSTERS[0];
let game=null, wins=[0,0], round=1, recorded=false, sceneNo=0, best=0;
let phase='off'; // off 不在對戰、intro 開場、fight 對打、end 局末演出
let paused=false, matchId=0; // matchId：離開或重開時 +1，讓上一場還沒播完的流程自動停止
function show(id){ document.querySelectorAll('.screen').forEach(s=>s.classList.toggle('active',s.id===id)); window.scrollTo(0,0); }
function artHTML(c){ return `<img src="${c.img}" alt="${c.name}" draggable="false">`; }
const panelHTML=c=>`<div class="art">${artHTML(c)}</div>`;

// ---------- 音效（全部即時合成，無外部檔案） ----------
let soundOn=true, ac=null, noiseBuf=null;
function audio(){ try{ if(!ac) ac=new (window.AudioContext||window.webkitAudioContext)(); if(ac.state==='suspended') ac.resume(); return ac; }catch(e){ return null; } }
function beep(f=320,d=.12,end=90,type='triangle',v=.14){ if(!soundOn||!audio()) return; const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime; o.type=type; o.frequency.setValueAtTime(f,t); o.frequency.exponentialRampToValueAtTime(end,t+d); g.gain.setValueAtTime(v,t); g.gain.exponentialRampToValueAtTime(.001,t+d); o.connect(g).connect(ac.destination); o.start(); o.stop(t+d); }
function noise(d,f,end,v=.25){ if(!soundOn||!audio()) return; if(!noiseBuf){ noiseBuf=ac.createBuffer(1,ac.sampleRate,ac.sampleRate); const a=noiseBuf.getChannelData(0); for(let i=0;i<a.length;i++) a[i]=Math.random()*2-1; } const s=ac.createBufferSource(),q=ac.createBiquadFilter(),g=ac.createGain(),t=ac.currentTime; s.buffer=noiseBuf; q.type='lowpass'; q.frequency.setValueAtTime(f,t); q.frequency.exponentialRampToValueAtTime(end,t+d); g.gain.setValueAtTime(v,t); g.gain.exponentialRampToValueAtTime(.001,t+d); s.connect(q).connect(g).connect(ac.destination); s.start(0,Math.random()*.5); s.stop(t+d); }
function vibrate(ms){ try{ navigator.vibrate&&navigator.vibrate(ms); }catch(e){} }

// ---------- 本機紀錄 ----------
const LS={get(k,d){try{const v=localStorage.getItem('mili2remake_'+k);return v==null?d:JSON.parse(v);}catch(e){return d;}},set(k,v){try{localStorage.setItem('mili2remake_'+k,JSON.stringify(v));}catch(e){}}};
function streakInfo(){ return {cur:LS.get('streak',0), best:LS.get('best',0)}; }
function renderStats(){
  const stats=LS.get('stats',{}), all=[...HEROES,...MONSTERS];
  const rows=all.filter(c=>stats[c.id]&&stats[c.id].games>0)
    .map(c=>({name:c.name,color:c.color,...stats[c.id],rate:stats[c.id].wins/stats[c.id].games}))
    .sort((a,b)=>b.rate-a.rate||b.wins-a.wins);
  const recent=LS.get('recent',[]), st=streakInfo();
  $('records').hidden=!rows.length&&!recent.length;
  $('streak-line').textContent=st.best?(st.cur?`目前 ${st.cur} 連勝，`:'')+`最高 ${st.best} 連勝`:'';
  $('winrate-list').innerHTML=rows.map(r=>`<li style="--glow:${r.color};--w:${Math.round(r.rate*100)}%"><span>${r.name}</span><i></i><span>${Math.round(r.rate*100)}%（${r.wins}/${r.games}）</span></li>`).join('');
  $('recent-list').innerHTML=recent.map(r=>`<li><span>${r.p1} 對 ${r.p2}（${r.mode}）</span><b>${r.score} ${r.winner}勝</b></li>`).join('');
}
function recordSeries(winner){
  if(recorded) return; recorded=true;
  const pair=[pickHero,pickMonster], stats=LS.get('stats',{});
  pair.forEach((c,i)=>{ const st=stats[c.id]||(stats[c.id]={wins:0,games:0}); st.games++; if(i===winner) st.wins++; });
  LS.set('stats',stats);
  const recent=LS.get('recent',[]);
  recent.unshift({p1:pair[0].name,p2:pair[1].name,score:wins[0]+' : '+wins[1],winner:pair[winner].name,mode:mode==='single'?'單人':'雙人'});
  LS.set('recent',recent.slice(0,10));
  if(mode==='single'){ let {cur,best:top}=streakInfo(); cur=winner===0?cur+1:0; LS.set('streak',cur); LS.set('best',Math.max(top,cur)); }
}
function renderPoster(){ $('poster-far').innerHTML=panelHTML(pick(MONSTERS)); $('poster-near').innerHTML=panelHTML(pick(HEROES)); }
function goHome(){ renderStats(); renderPoster(); show('screen-home'); }

// ---------- 首頁 ----------
difficulty=LS.get('diff','normal');
function renderDiff(){ document.querySelectorAll('#diff-row button').forEach(x=>{ const on=x.dataset.diff===difficulty; x.classList.toggle('active',on); x.setAttribute('aria-pressed',on); }); }
$('diff-row').addEventListener('click',e=>{ const b=e.target.closest('button'); if(!b)return; difficulty=b.dataset.diff; LS.set('diff',difficulty); renderDiff(); });
$('btn-single').onclick=()=>{ mode='single'; startSelect(0); };
$('btn-multi').onclick=()=>{ mode='multi'; startSelect(0); };
$('btn-help').onclick=()=>$('help-dialog').showModal();
$('help-close').onclick=()=>$('help-dialog').close();
$('btn-single').onclick=()=>{ mode='single'; startSelect(0); };
$('btn-multi').onclick=()=>{ mode='multi'; startSelect(0); };
$('btn-help').onclick=()=>$('help-dialog').showModal();
$('help-close').onclick=()=>$('help-dialog').close();
$('ring').textContent=[...ELEMENT_RING,ELEMENT_RING[0]].join('＞');
soundOn=LS.get('sound',true);
function renderSound(){ $('btn-sound').textContent='音效：'+(soundOn?'開':'關'); }
$('btn-sound').onclick=()=>{ soundOn=!soundOn; LS.set('sound',soundOn); renderSound(); };

// ---------- 選角 ----------
const list=()=>selSide===0?HEROES:MONSTERS;
let rolling=false;
function startSelect(side){ selSide=side; selIndex=Math.max(0,list().indexOf(side===0?pickHero:pickMonster)); rolling=false; renderSelect(); show('screen-select'); }
function sideHTML(i,c,lit){ const el=$('side-'+i); if(!c){ el.className='side empty '+(i?'right':'left'); el.innerHTML=''; return; }
  el.className='side '+(i?'right':'left')+(c.face===(i?1:-1)?' flip':'')+(lit?' lit':''); el.style.setProperty('--glow',c.color);
  el.innerHTML=`${artHTML(c)}<b>${c.name}<small>${c.element}屬性</small></b>`; }
function renderSelect(){
  $('sel-title').textContent=selSide===0?(mode==='multi'?'P1 選擇超人':'選擇超人'):'P2 選擇怪獸';
  $('sel-grid').innerHTML=list().map((c,i)=>`<button class="tile" data-i="${i}" style="--glow:${c.color}"><img src="${c.img}" alt=""><span>${c.name}</span></button>`).join('');
  $('sel-go').textContent=selSide===0&&mode==='multi'?'確認，換 P2 選怪獸':'開始對戰'; $('sel-go').disabled=false;
  if(selSide===0) sideHTML(1,null); else sideHTML(0,pickHero);
  renderPick();
}
function renderPick(){
  const c=list()[selIndex];
  document.querySelectorAll('#sel-grid .tile').forEach((t,i)=>{ t.classList.toggle('active',i===selIndex); t.setAttribute('aria-pressed',i===selIndex); });
  sideHTML(selSide,c);
  const a=selSide===1?elementAdvantage(c.element,pickHero.element):1, bar=(l,v,w)=>`<div>${l} ${v}<i style="--w:${Math.round(w*100)}%"></i></div>`;
  $('sel-detail').style.setProperty('--glow',c.color);
  $('sel-detail').innerHTML=`<div class="stats">${bar('HP',c.hp,c.hp/280)}${bar('攻',c.atk,(c.atk-35)/25)}${bar('防',c.def,c.def/38)}${bar('速',Math.round(c.spd*50),(c.spd-.6)/.65)}</div>
    <p>必殺：<b>${c.ult}</b>${a>1?'，屬性剋制對手':a<1?'，屬性被對手剋制':''}</p><p>特性：${c.passiveText}</p>`;
}
$('sel-grid').addEventListener('click',e=>{ const t=e.target.closest('.tile'); if(!t||rolling) return; selIndex=+t.dataset.i; beep(520,.06,300); renderPick(); });
$('sel-back').onclick=()=>{ matchId++; if(selSide===1) startSelect(0); else goHome(); };
$('sel-go').onclick=async()=>{
  if(rolling) return; audio();
  if(selSide===0){ pickHero=HEROES[selIndex];
    if(mode==='multi'){ startSelect(1); return; }
    // 對手用輪盤揭曉
    rolling=true; $('sel-go').disabled=true; const id=++matchId; let c=null;
    for(let k=0;k<11;k++){ let n; do n=pick(MONSTERS); while(n===c); c=n; sideHTML(1,c); beep(300+k*40,.05,200); await wait(55+k*9); if(id!==matchId) return; }
    pickMonster=c; sideHTML(1,c,true); beep(160,.4,60); vibrate(50); await wait(750); if(id!==matchId) return; rolling=false;
  } else { pickMonster=MONSTERS[selIndex]; sideHTML(1,pickMonster,true); const id=++matchId; await wait(450); if(id!==matchId) return; }
  sceneNo=Math.floor(Math.random()*3); startMatch();
};

// ---------- 對戰流程 ----------
const sideName=i=>i===0?'P1':(mode==='multi'?'P2':'電腦');
function leaveMatch(){ matchId++; phase='off'; paused=false; game=null; banner(''); $('cutin').className=''; $('say-0').innerHTML=$('say-1').innerHTML=''; release(); }
function banner(text,cls=''){ $('banner').className=cls; $('banner').innerHTML=text?`<b>${text}</b>`:''; }
async function startMatch(){
  leaveMatch(); const id=matchId; wins=[0,0]; round=1; recorded=false; best=0; show('screen-battle'); buildPads();
  game=new Fight(pickHero,pickMonster); buildHud();
  banner('載入中');
  const ready=await Stage.setup(game,sceneNo);
  if(id!==matchId) return;
  if(ready===false){
    leaveMatch();
    startSelect(0);
    $('sel-title').textContent='角色圖片載入失敗，請檢查網路後重試';
    return;
  }
  banner('');
  startRound(id);
}
async function startRound(id){
  const carry=game.f.map(f=>f.m); game=new Fight(pickHero,pickMonster); game.f.forEach((f,i)=>f.m=round>1?Math.min(2,carry[i]):0);
  Stage.reset(game); phase='intro'; hudNow=[{},{}]; renderHud(); beep(700,.5,120,'sine',.08);
  await wait(560); if(id!==matchId) return; Stage.splash(-170,1.8); Stage.splash(170,1.8); Stage.jolt(14); noise(.5,900,120,.3); vibrate(50);
  await wait(420); if(id!==matchId) return; banner('ROUND '+round); beep(220,.3,200,'sawtooth',.07);
  await wait(900); if(id!==matchId) return; banner('FIGHT!','fight'); beep(330,.5,660,'sawtooth',.09); vibrate(40); phase='fight'; release();
  await wait(620); if(id!==matchId) return; banner('');
}
async function endRound(){
  const id=matchId; phase='end'; best=Math.max(best,game.f[0].best); const w=game.winner;
  banner(game.timeUp?'時間到':'K.O.','ko'); noise(.9,1400,60,.4); beep(110,.9,34,'sawtooth',.16); vibrate([80,60,160]);
  if(w!==null) wins[w]++; renderHud();
  await wait(1900); if(id!==matchId) return;
  if(w===null){ banner('平手'); await wait(1000); if(id!==matchId) return; banner(''); startRound(id); return; }
  banner(''); if(wins[w]>=2){ showResult(w); return; }
  round++; startRound(id);
}
function showResult(w){
  recordSeries(w); leaveMatch(); const c=[pickHero,pickMonster][w], lose=mode==='single'&&w===1, st=streakInfo();
  $('result-title').textContent=mode==='single'?(lose?'敗北':'勝利'):(w===0?'P1 獲勝':'P2 獲勝'); $('result-title').classList.toggle('lose',lose);
  $('result-art').innerHTML=artHTML(c);
  $('result-text').textContent=`${c.name}以 ${wins[w]} : ${wins[1-w]} 拿下這場對戰。${best>1?(mode==='single'?'你的':'P1 ')+`最高 ${best} 連擊。`:''}`+(mode==='single'&&!lose?`目前 ${st.cur} 連勝，最高 ${st.best} 連勝。`:'');
  show('screen-result');
}

// ---------- HUD ----------
let hudNow=[{},{}], sayT=[0,0];
function buildHud(){ [pickHero,pickMonster].forEach((c,i)=>{ const h=$('hud-'+i); h.className='hud '+(i?'right':'left')+(c.face===(i?1:-1)?' flip':''); h.style.setProperty('--glow',c.color);
  h.innerHTML=`<div class="face" style="background-image:url('${c.img}')"></div><div><div class="hp"><i></i><b></b></div><div class="nm"><span>${c.name}</span><span class="wins"><i></i><i></i></span></div></div>`; $('pow-'+i).style.setProperty('--glow',c.color); }); }
function renderHud(){ if(!game) return; game.f.forEach((f,i)=>{ const n=hudNow[i], h=$('hud-'+i), pct=Math.max(0,f.hp/f.max*100), m=Math.floor(f.m*50), w=wins[i];
    if(n.hp!==pct){ n.hp=pct; const q=h.querySelector('.hp'); q.style.setProperty('--w',pct+'%'); q.classList.toggle('low',pct<=30); }
    if(n.w!==w){ n.w=w; h.querySelectorAll('.wins i').forEach((x,k)=>x.classList.toggle('on',k<w)); }
    if(n.m!==m){ n.m=m; const p=$('pow-'+i), full=f.m>=3; p.classList.toggle('full',full); p.querySelectorAll('i').forEach((x,k)=>x.style.setProperty('--w',Math.max(0,Math.min(1,f.m-k))*100+'%')); document.querySelectorAll(`.k[data-k=ult][data-p="${i}"]`).forEach(x=>x.classList.toggle('ready',full)); } });
  const t=Math.max(0,Math.ceil(game.time/60)); if(hudNow.t!==t){ hudNow.t=t; $('clock').firstElementChild.textContent=t; $('clock').classList.toggle('hurry',t<=10); if(t<=10&&t>0&&phase==='fight') beep(880,.07,800); } }
function say(i,combo,extra){ const el=$('say-'+i); el.innerHTML=(combo>1?`<em><b>${combo}</b> 連擊</em>`:'')+(extra?`<small>${extra}！</small>`:''); sayT[i]=75; }
function hear(e){
  if(e.t==='swing') noise(.09,e.mv==='hv'?1800:3200,500,.07);
  if(e.t==='hit'){ noise(e.big?.24:.12,e.big?2200:3600,120,e.big?.4:.26); beep(e.big?150:230,e.big?.22:.1,45,'square',.1); vibrate(e.big?45:15); if(e.combo>1||e.extra) say(e.by,e.combo,e.extra); }
  if(e.t==='block'){ beep(620,.1,300,'square',.06); if(e.br){ noise(.4,5000,300,.3); beep(900,.4,90,'square',.1); } }
  if(e.t==='miss') beep(700,.12,1200,'sine',.08); if(e.t==='jump') beep(240,.14,420,'sine',.08); if(e.t==='land') noise(.2,700,120,e.big?.3:.12);
  if(e.t==='ult'){ const f=game.f[e.i], c=$('cutin'); c.className=(e.i?'right':'')+(f.c.face!==f.dir?' flip':''); c.style.setProperty('--glow',f.c.color); c.querySelector('.cut-img').style.backgroundImage=`url("${f.c.img}")`; c.querySelector('b').textContent=f.c.ult; void c.offsetWidth; c.classList.add('show'); beep(110,.95,880,'sawtooth',.08); vibrate(80); setTimeout(()=>{ c.classList.remove('show'); if(phase!=='off'){ noise(.8,5000,200,.28); beep(90,.8,50,'sawtooth',.14); } },970); }
}

// ---------- 主迴圈：邏輯固定 60 步／秒，畫面跟著螢幕更新 ----------
let last=0, acc=0;
function loop(now){
  requestAnimationFrame(loop); const dt=Math.min(.1,(now-last)/1000); last=now; if(phase==='off'||!game||paused) return;
  acc+=dt*(phase==='end'&&!game.timeUp?.42:1); let n=0;
  if(Stage.intro<1) Stage.intro=Math.min(1,Stage.intro+dt*1.7);
  while(acc>=1/60&&n++<5){ acc-=1/60; if(phase==='intro') continue; if(phase==='fight'){ applyHold(); if(mode==='single') think(game,1,difficulty); } game.step(); for(const i of [0,1]) if(sayT[i]&&!--sayT[i]) $('say-'+i).innerHTML=''; if(game.over&&phase==='fight') endRound(); }
  if(n>5) acc=0; renderHud(); const ev=Stage.frame(); if(ev) ev.forEach(hear);
}
requestAnimationFrame(loop);
document.addEventListener('visibilitychange',()=>{ if(document.hidden&&phase==='fight') openMenu(); });

// ---------- 輸入：觸控（可同時多指、可滑動換鍵）與鍵盤 ----------
const held=[{},{}], tap=[{},{}], fingers=new Map();
function release(){ held[0]={}; held[1]={}; fingers.clear(); document.querySelectorAll('.k.on').forEach(x=>x.classList.remove('on')); }
function applyHold(){ const n=mode==='multi'?2:1; for(let i=0;i<n;i++) for(const k of ['left','right','guard']) game.f[i].hold[k]=!!held[i][k]; }
function down(i,k){ if(held[i][k]) return; held[i][k]=true; if(phase!=='fight'||!game||paused) return;
  const b={light:'l',heavy:'h',ult:'u',jump:'j'}[k]; if(b) game.press(i,b);
  if(k==='left'||k==='right'){ const t=performance.now(); if(tap[i].k===k&&t-tap[i].t<260) game.press(i,'d',k==='left'?-1:1); tap[i]={k,t}; } }
function up(i,k){ held[i][k]=false; }
const ARROW={left:'M21 5v20L6 15z',right:'M9 5v20l15-10z',jump:'M5 21h20L15 6z'}, LABEL={left:'左移',right:'右移',jump:'跳躍',light:'輕攻',heavy:'重擊',guard:'防禦',ult:'必殺'};
const key=(p,k)=>`<div class="k" role="button" aria-label="${LABEL[k]}" data-p="${p}" data-k="${k}">${ARROW[k]?`<svg viewBox="0 0 30 30"><path d="${ARROW[k]}"/></svg>`:LABEL[k]}</div>`;
function buildPads(){ const P=$('pads'); P.className=mode==='multi'?'two':'';
  P.innerHTML=mode==='multi'?[0,1].map(p=>`<div class="side-pad"><p>${sideName(p)} ${p?pickMonster.name:pickHero.name}</p>${['left','jump','right','light','heavy','guard','ult'].map(k=>key(p,k)).join('')}</div>`).join('')
    :`<div class="pad move">${key(0,'jump')}${key(0,'left')}${key(0,'right')}</div><div class="pad hit">${key(0,'light')}${key(0,'heavy')}${key(0,'guard')}${key(0,'ult')}</div>`;
  $('keys').textContent=mode==='multi'?'P1：A D 移動　W 跳　F 輕攻　G 重擊　S 防禦　R 必殺　　P2：← → 移動　↑ 跳　J 輕攻　K 重擊　↓ 防禦　L 必殺':'A D 移動　W 跳　S 防禦　J 輕攻　K 重擊　L 必殺　（方向鍵也可以）'; }
function touch(id,el){ const old=fingers.get(id); if(old===el) return; if(old){ old.classList.remove('on'); up(+old.dataset.p,old.dataset.k); } if(el){ el.classList.add('on'); fingers.set(id,el); down(+el.dataset.p,el.dataset.k); } else fingers.delete(id); }
$('pads').addEventListener('pointerdown',e=>{ const k=e.target.closest('.k'); if(!k) return; e.preventDefault(); audio(); try{ k.releasePointerCapture(e.pointerId); }catch(_){} touch(e.pointerId,k); });
addEventListener('pointermove',e=>{ if(!fingers.has(e.pointerId)) return; const t=document.elementFromPoint(e.clientX,e.clientY), k=t&&t.closest?t.closest('.k'):null; if(k) touch(e.pointerId,k); });
for(const t of ['pointerup','pointercancel']) addEventListener(t,e=>{ if(fingers.has(e.pointerId)) touch(e.pointerId,null); });
$('screen-battle').addEventListener('contextmenu',e=>e.preventDefault());
$('screen-battle').addEventListener('touchmove',e=>e.preventDefault(),{passive:false});
const KEYS={KeyA:[0,'left'],KeyD:[0,'right'],KeyW:[0,'jump'],KeyS:[0,'guard'],KeyF:[0,'light'],KeyG:[0,'heavy'],KeyR:[0,'ult'],ArrowLeft:[1,'left'],ArrowRight:[1,'right'],ArrowUp:[1,'jump'],ArrowDown:[1,'guard'],KeyJ:[1,'light'],KeyK:[1,'heavy'],KeyL:[1,'ult']};
addEventListener('keydown',e=>{ if(phase==='off'||document.querySelector('dialog[open]')) return; if(e.code==='Escape'){ e.preventDefault(); openMenu(); return; } const k=KEYS[e.code]; if(!k||e.ctrlKey||e.metaKey) return; e.preventDefault(); if(!e.repeat) down(mode==='multi'?k[0]:0,k[1]); });
addEventListener('keyup',e=>{ const k=KEYS[e.code]; if(k) up(mode==='multi'?k[0]:0,k[1]); });
addEventListener('blur',release);

// ---------- 選單（開啟時暫停） ----------
const menu=$('menu-dialog');
function openMenu(){ if(phase==='off'||menu.open) return; if(phase!=='fight') return; paused=true; release(); menu.showModal(); }
$('btn-menu').onclick=openMenu;
$('menu-close').onclick=()=>menu.close();
menu.addEventListener('close',()=>{ paused=false; });
$('btn-help2').onclick=()=>$('help-dialog').showModal();
$('btn-restart').onclick=()=>{ menu.close(); startMatch(); };
$('btn-change').onclick=()=>{ menu.close(); leaveMatch(); startSelect(0); };
$('btn-home-battle').onclick=()=>{ menu.close(); leaveMatch(); goHome(); };
$('btn-rematch').onclick=()=>startMatch();
$('btn-reselect').onclick=()=>startSelect(0);
$('btn-home').onclick=goHome;
renderDiff(); renderSound(); renderStats(); renderPoster();
try{ document.fonts.load('400 40px Dela','K.O.0123'); document.fonts.load('900 40px NotoTCBlack','破防閃避'); }catch(e){}
window.__game={get g(){return game},get wins(){return wins},get phase(){return phase}}; // 測試用
