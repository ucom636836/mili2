const $=id=>document.getElementById(id);
const wait=ms=>new Promise(r=>setTimeout(r,ms));
let mode='single', difficulty='normal';
let selSide=0, selIndex=0, pickHero=null, pickMonster=null;
let units=null, turn=0, wins=[0,0], round=1, busy=false, matchOver=false;
let soundOn=true, audioCtx=null;
function beep(f=320,d=.12,end=90){ if(!soundOn) return; try{ audioCtx??=new (window.AudioContext||window.webkitAudioContext)(); const o=audioCtx.createOscillator(),g=audioCtx.createGain(),t=audioCtx.currentTime; o.type='triangle'; o.frequency.setValueAtTime(f,t); o.frequency.exponentialRampToValueAtTime(end,t+d); g.gain.setValueAtTime(.14,t); g.gain.exponentialRampToValueAtTime(.001,t+d); o.connect(g).connect(audioCtx.destination); o.start(); o.stop(t+d);}catch(e){} }
function vibrate(ms){ try{ navigator.vibrate&&navigator.vibrate(ms);}catch(e){} }
function show(id){ document.querySelectorAll('.screen').forEach(s=>s.classList.toggle('active',s.id===id)); window.scrollTo(0,0); }
function artHTML(c){ return c.img?`<img src="${c.img}" alt="${c.name}">`:`<div class="ph" style="background:radial-gradient(100% 100% at 50% 20%, ${c.color}55, #101a2e 70%)">${c.name[0]}</div>`; }
function advText(c,opp){ if(!opp) return ''; const a=elementAdvantage(c.element,opp.element); return a>1?'・剋制對手':a<1?'・被對手剋制':''; }

// ---------- 首頁 ----------
$('diff-row').addEventListener('click',e=>{ const b=e.target.closest('button'); if(!b)return; difficulty=b.dataset.diff; document.querySelectorAll('#diff-row button').forEach(x=>x.classList.toggle('active',x===b)); });
$('btn-single').onclick=()=>{ mode='single'; startSelect(0); };
$('btn-multi').onclick=()=>{ mode='multi'; startSelect(0); };
$('btn-help').onclick=()=>$('help-dialog').showModal();
$('help-close').onclick=()=>$('help-dialog').close();
$('btn-sound').onclick=()=>{ soundOn=!soundOn; $('btn-sound').textContent='音效：'+(soundOn?'開':'關'); };

// ---------- 選角 ----------
function startSelect(side){ selSide=side; selIndex=0; renderSelect(); show('screen-select'); }
function curList(){ return selSide===0?HEROES:MONSTERS; }
function renderSelect(){
  const list=curList();
  $('sel-title').textContent = selSide===0 ? (mode==='multi'?'P1 選擇超人':'選擇超人') : 'P2 選擇怪獸';
  $('sel-grid').innerHTML=list.map((c,i)=>`<button class="tile ${i===selIndex?'active':''}" data-i="${i}" style="--glow:${c.color}">${artHTML(c)}<span>${c.name}</span></button>`).join('');
  const c=list[selIndex], opp=selSide===1?pickHero:null;
  $('sel-detail').innerHTML=`<h3>${c.name}<span class="tag" style="--glow:${c.color}">${c.element}屬性${advText(c,opp)}</span></h3>
    <div class="role">${c.role}</div>
    <div class="stats"><span>HP ${c.hp}</span><span>攻 ${c.atk}</span><span>防 ${c.def}</span></div>
    <p>必殺：<b>${c.ult}</b></p><p>被動：${c.passiveText}</p>`;
  $('sel-go').textContent = selSide===0 ? (mode==='multi'?'確認，換 P2 選怪獸':'確認，開始對戰') : '確認，開始對戰';
}
$('sel-grid').addEventListener('click',e=>{ const t=e.target.closest('.tile'); if(!t)return; selIndex=+t.dataset.i; beep(520,.06,300); renderSelect(); });
$('sel-back').onclick=()=>{ if(selSide===1) startSelect(0); else show('screen-home'); };
$('sel-go').onclick=()=>{
  if(selSide===0){ pickHero=HEROES[selIndex];
    if(mode==='multi'){ startSelect(1); return; }
    pickMonster=MONSTERS[Math.floor(Math.random()*MONSTERS.length)];
  } else pickMonster=MONSTERS[selIndex];
  startMatch();
};

// ---------- 對戰 ----------
function mkUnit(c){ return {...c,maxHp:c.hp,hp:c.hp,energy:0,guard:false,burn:0,weak:false,turns:0}; }
function startMatch(){ wins=[0,0]; round=1; matchOver=false; show('screen-battle'); startRound(true); }
async function startRound(first=false){
  units=[mkUnit(pickHero),mkUnit(pickMonster)]; turn=0; busy=true;
  renderBattle();
  const vs=$('vs-overlay');
  vs.innerHTML=`<div class="vs-names">${pickHero.name}　VS　${pickMonster.name}</div><div class="vs-big">${first?'FIGHT!':'第 '+round+' 局'}</div><div>${mode==='single'?'CPU 難度：'+({easy:'簡單',normal:'普通',hard:'困難'})[difficulty]:'雙人同機'}</div>`;
  vs.classList.add('show'); beep(180,.35,60); vibrate(60);
  await wait(1100); vs.classList.remove('show');
  log(`第 ${round} 局開始，${units[0].name} 先手！`);
  busy=false; renderBattle();
}
function hudHTML(u,i){
  const pct=Math.max(0,u.hp/u.maxHp*100);
  return `<div class="hud-name"><span>${i===0?(mode==='multi'?'P1 ':''):(mode==='multi'?'P2 ':'CPU ')}${u.name}</span><span>${Math.max(0,Math.ceil(u.hp))}</span></div>
  <div class="hpbar"><div class="hpfill ${pct<=30?'low':''}" style="width:${pct}%"></div></div>
  <div class="energy">${[0,1,2].map(n=>`<i class="${u.energy>n?'on':''}"></i>`).join('')}</div>`;
}
function renderBattle(){
  if(!units) return;
  $('hud-left').innerHTML=hudHTML(units[0],0); $('hud-right').innerHTML=hudHTML(units[1],1);
  $('hud-left').classList.toggle('turn',turn===0&&!busy); $('hud-right').classList.toggle('turn',turn===1&&!busy);
  $('round-label').textContent='第 '+round+' 局'; $('wins-label').textContent=wins[0]+' : '+wins[1];
  [0,1].forEach(i=>{ const f=$(i?'fighter-right':'fighter-left'), u=units[i];
    if(!f.dataset.id||f.dataset.id!==u.id){ f.innerHTML=`<div class="art" style="--glow:${u.color}">${artHTML(u)}</div>`; f.dataset.id=u.id; }
    f.classList.toggle('guard',u.guard); f.classList.toggle('dead',u.hp<=0);
  });
  const humanTurn = mode==='multi' || turn===0;
  const canAct = !busy && !matchOver && humanTurn;
  $('act-attack').disabled=!canAct; $('act-guard').disabled=!canAct;
  const u=units[turn];
  $('act-ult').disabled=!canAct||u.energy<3;
  $('act-ult').classList.toggle('ready',canAct&&u.energy>=3);
  $('ult-hint').textContent = u.energy>=3 ? u.ult : `需 3 格（目前 ${u.energy}）`;
  document.querySelector('#act-attack small').textContent = (mode==='multi'?(turn===0?'P1 ':'P2 '):'')+'+1 能量';
}
function log(t){ $('log').textContent=t; }
function floatText(side,text,cls=''){ const d=document.createElement('div'); d.className='dmg '+cls; d.textContent=text; d.style[side===0?'left':'right']='16%'; $('stage').appendChild(d); setTimeout(()=>d.remove(),1000); }

async function act(kind){
  if(busy||matchOver) return;
  const atk=units[turn], def=units[1-turn], ai=turn, di=1-turn;
  if(kind==='ult'&&atk.energy<3) return;
  busy=true; renderBattle();
  atk.turns++;
  // 燃燒結算（回合開始）
  if(atk.burn>0){ atk.hp-=atk.burn; floatText(ai,'-'+atk.burn); log(`${atk.name} 被燃燒，-${atk.burn} HP`); atk.burn=0; renderBattle(); await wait(550);
    if(await checkKO()) return; }
  if(kind==='guard'){
    atk.guard=true; atk.energy=Math.min(3,atk.energy+1);
    let msg=`${atk.name} 展開防禦，能量 ${atk.energy}/3`;
    if(atk.passive==='guard_heal'){ atk.hp=Math.min(atk.maxHp,atk.hp+10); floatText(ai,'+10','heal'); msg+='，回復 10 HP'; }
    log(msg); beep(240,.15,140); renderBattle(); await wait(650);
  } else {
    const isUlt=kind==='ult';
    if(isUlt){ atk.energy-=3;
      const cut=$('cutin'); cut.textContent=atk.ult; cut.style.setProperty('--glow',atk.color); cut.classList.add('show');
      beep(140,.4,700); vibrate(80); await wait(750); cut.classList.remove('show');
      const beam=$('beam'); beam.style.setProperty('--glow',atk.color); beam.className=ai===0?'fire-l':'fire-r';
      setTimeout(()=>beam.className='',450);
    } else atk.energy=Math.min(3,atk.energy+1);
    // 閃避/落空（僅普攻）
    const missP = isUlt?0:(def.passive==='dodge'?0.15:def.passive==='miss_aura'?0.20:0);
    const fAtk=$(ai?'fighter-right':'fighter-left'), fDef=$(di?'fighter-right':'fighter-left');
    fAtk.classList.add(ai===0?'lunge-r':'lunge-l'); beep(isUlt?90:420,isUlt?.35:.1,isUlt?40:160);
    await wait(200);
    if(Math.random()<missP){
      floatText(di,'MISS'); log(`${def.name} 閃開了 ${atk.name} 的攻擊！`); beep(700,.1,900);
    } else {
      let dmg=atk.atk*(0.9+Math.random()*0.2)-def.def*0.5;
      if(isUlt) dmg*=1.8;
      dmg*=elementAdvantage(atk.element,def.element);
      if(atk.passive==='low_hp_atk'&&atk.hp<atk.maxHp*0.3) dmg*=1.25;
      if(!isUlt&&atk.passive==='first_strike'&&atk.turns===1) dmg*=1.2;
      if(!isUlt&&atk.passive==='full_hp_slayer'&&def.hp>=def.maxHp) dmg*=1.3;
      if(isUlt&&atk.passive==='ult_plus') dmg*=1.15;
      if(atk.weak){ dmg*=0.7; atk.weak=false; }
      const crit=Math.random()<0.10; if(crit) dmg*=1.5;
      if(def.guard){ let cut=isUlt?0.30:0.60; if(def.passive==='guard_plus') cut+=0.10; dmg*=(1-cut); def.guard=false; }
      if(!isUlt&&def.passive==='armor') dmg*=0.85;
      if(isUlt&&def.passive==='ult_resist') dmg*=0.8;
      dmg=Math.max(5,Math.round(dmg));
      def.hp-=dmg;
      fDef.style.setProperty('--knock',di===0?'-12px':'12px'); fDef.classList.add('hit');
      floatText(di,(crit?'暴擊 ':'')+'-'+dmg,crit?'crit':'');
      vibrate(crit?90:40);
      let msg=`${atk.name} ${isUlt?'施放【'+atk.ult+'】':'普攻'}，${def.name} -${dmg} HP${crit?'（暴擊！）':''}`;
      // 追加效果
      if(!isUlt&&atk.passive==='combo'&&Math.random()<0.25&&def.hp>0){ const extra=Math.round(dmg*0.4); def.hp-=extra; msg+=`，連擊追加 -${extra}`; }
      if(!isUlt&&atk.passive==='heavy_hit'&&Math.random()<0.20&&def.hp>0){ def.hp-=10; msg+='，重擊額外 -10'; }
      if(!isUlt&&atk.passive==='burn'&&def.hp>0){ def.burn=8; msg+='，對手燃燒中'; }
      if(!isUlt&&atk.passive==='weaken'&&Math.random()<0.20){ def.weak=true; msg+='，對手被削弱'; }
      if(!isUlt&&def.passive==='reflect'&&def.hp>0){ atk.hp-=8; msg+=`，反彈 -8 給 ${atk.name}`; }
      log(msg); renderBattle();
      await wait(520); fDef.classList.remove('hit');
    }
    fAtk.classList.remove('lunge-r','lunge-l');
    renderBattle();
    if(await checkKO()) return;
  }
  // 回合結束被動
  if(atk.passive==='regen'&&atk.hp>0){ atk.hp=Math.min(atk.maxHp,atk.hp+6); }
  if(atk.passive==='energy_plus'&&atk.turns%2===0){ atk.energy=Math.min(3,atk.energy+1); }
  turn=1-turn; busy=false; renderBattle();
  if(mode==='single'&&turn===1&&!matchOver){ busy=true; renderBattle(); await wait(750); busy=false; act(cpuChoice()); }
}
async function checkKO(){
  const dead=units.findIndex(u=>u.hp<=0);
  if(dead<0) return false;
  const winner=1-dead; wins[winner]++;
  renderBattle();
  const cut=$('cutin'); cut.textContent='K.O.'; cut.style.setProperty('--glow','#ffd343'); cut.classList.add('show');
  $(winner?'fighter-right':'fighter-left').classList.add('winner');
  log(`${units[winner].name} 拿下第 ${round} 局！目前 ${wins[0]} : ${wins[1]}`);
  beep(90,.6,40); vibrate([80,60,160]);
  await wait(1500); cut.classList.remove('show');
  $(winner?'fighter-right':'fighter-left').classList.remove('winner');
  if(wins[winner]>=2){ matchOver=true; busy=false; showResult(winner); }
  else { round++; startRound(); }
  return true;
}
function cpuChoice(){
  const cpu=units[1], player=units[0];
  if(difficulty==='easy'){
    if(cpu.energy>=3&&Math.random()<0.5) return 'ult';
    return Math.random()<0.25?'guard':'attack';
  }
  if(difficulty==='normal'){
    if(cpu.energy>=3) return 'ult';
    if(cpu.hp<cpu.maxHp*0.35&&Math.random()<0.5) return 'guard';
    return Math.random()<0.15?'guard':'attack';
  }
  // hard
  if(player.energy>=3&&Math.random()<0.7) return 'guard';
  if(cpu.energy>=3) return 'ult';
  if(cpu.hp<cpu.maxHp*0.3&&Math.random()<0.6) return 'guard';
  return Math.random()<0.1?'guard':'attack';
}
function showResult(winner){
  const w=units[winner];
  $('result-title').textContent = mode==='single' ? (winner===0?'勝利！':'敗北…') : (winner===0?'P1 獲勝！':'P2 獲勝！');
  $('result-art').innerHTML=artHTML(w); $('result-art').style.setProperty('--glow',w.color);
  $('result-text').textContent=`${w.name} 以 ${wins[0]} : ${wins[1]} 贏下這場對戰（必殺：${w.ult}）`;
  show('screen-result');
}
$('act-attack').onclick=()=>act('attack');
$('act-guard').onclick=()=>act('guard');
$('act-ult').onclick=()=>act('ult');
$('btn-quit').onclick=()=>{ matchOver=true; busy=false; show('screen-home'); };
$('btn-rematch').onclick=()=>startMatch();
$('btn-reselect').onclick=()=>startSelect(0);
$('btn-home').onclick=()=>show('screen-home');
document.addEventListener('keydown',e=>{
  if(!$('screen-battle').classList.contains('active')) return;
  const k=e.key.toLowerCase();
  if(mode==='multi'&&turn===1){ if(k==='j')act('attack'); if(k==='k')act('guard'); if(k==='l')act('ult'); }
  else { if(k==='a'||k==='1')act('attack'); if(k==='s'||k==='2')act('guard'); if(k==='d'||k==='3')act('ult'); }
});
// 測試/除錯掛勾
window.__game={get units(){return units},get wins(){return wins},get turn(){return turn},get busy(){return busy},get matchOver(){return matchOver},act,startMatch};
