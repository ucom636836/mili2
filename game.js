const monsters=[["embraspine","焰脊巨龍",260,52,28,"蒼焰吐息"],["trihydra","三首金雷龍",245,56,24,"三重雷擊"],["lumimoth","鱗光天蛾",210,48,22,"鱗粉風暴"],["ironwyrm","鋼甲機龍",255,50,34,"零度冷凍砲"],["crystalord","星晶魔龍",235,58,25,"晶簇光束"],["galewing","赤翼風神",225,55,22,"音爆俯衝"],["spikeshell","棘甲背龍",275,46,36,"尖刺翻滾"],["abyssweb","深淵巨蛛",235,50,27,"天羅絲網"],["dustdemon","微塵甲魔",250,57,26,"微塵光線"],["islandape","島嶼巨猿",265,54,27,"雷霆巨拳"]];
const monsterFx={embraspine:'#35c8ff',trihydra:'#ffd343',lumimoth:'#2ee6c8',ironwyrm:'#bfe9ff',crystalord:'#b46cff',galewing:'#ff7a3c',spikeshell:'#ffb347',abyssweb:'#7dff57',dustdemon:'#ff5a2e',islandape:'#ffe14d'}
const heroes=[
  [19941,'冰翼',240,57,25,'雙極螺旋砲'],
  [19938,'鋼印',270,49,32,'鋼印光線'],
  [19946,'晶刃',255,53,29,'晶核閃擊'],
  [7368960,'夜刃',240,56,24,'夜刃斬擊'],
  [7360191,'蒼電',250,54,26,'蒼電奔流'],
  [7703646,'雷霆',265,50,30,'雷霆破空'],
  [7701531,'星環',235,57,24,'星環脈衝'],
  [7697935,'金翼',245,55,26,'金翼閃光'],
  [7695782,'赤焰',230,59,22,'赤焰風暴'],
  [7694348,'銀角',275,48,32,'銀河衝擊'],
  [7350912,'曙光',255,53,28,'曙光裂空'],
  [7341472,'紫曜',260,51,31,'紫曜光輪'],
  [19897,'初光',255,54,27,'十字星光線']
]
const $=id=>document.getElementById(id), dialog=document.querySelector('dialog')
let pair=[heroes[0],monsters[0]],multi=false,pick=0,playing=false,busy=false,turn,units,wins,epoch=0
let audio,enabled=true
function fx(freq=320,duration=.12,end=90){
  if(!enabled||!window.AudioContext)return
  try{
    audio??=new AudioContext()
    const o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime
    o.connect(g).connect(audio.destination)
    o.type='triangle'
    o.frequency.setValueAtTime(freq,t)
    o.frequency.exponentialRampToValueAtTime(end,t+duration)
    g.gain.setValueAtTime(.15,t)
    g.gain.exponentialRampToValueAtTime(.001,t+duration)
    o.start();o.stop(t+duration)
  }catch{}
}
function soundIcon(){
  $('sound').innerHTML='<svg width="22" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2"><path d="M3 9h4l6-5v16l-6-5H3z"/><path d="'+(enabled?'M16 8q4 4 0 8M19 5q7 7 0 14':'M16 9l6 6m0-6-6 6')+'"/></svg>'
}
soundIcon()
$('sound').onclick=()=>{enabled=!enabled;soundIcon();fx()}
function popup(title,body,action,fn){
  if(dialog.open)dialog.close()
  dialog.querySelector('article').innerHTML=`<h2>${title}</h2><p>${body}</p><div class="row"><button class="primary">${action}</button></div>`
  dialog.querySelector('button').onclick=()=>{dialog.close();fn?.()}
  dialog.oncancel=null
  dialog.showModal()
}
$('help').onclick=()=>popup('三戰兩勝','超人先手，每回合選一招。<br>普攻或防禦可獲得1 格能量。<br>防禦可減免下次普攻 60% 或必殺 30% 的傷害，效果不疊加。<br>集滿 3 格，施放 1.8 倍傷害的必殺技。<br><br>超人 A / S / D　怪獸 J / K / L<br>也可以用 1 / 2 / 3 出招。','知道了')
const clips={
  7360191:{idle:'19931.gif'},
  7368960:{card:'19934.jpg',preview:'19934.jpg',idle:'19935.gif',charge:'19936.jpg',ult:'19937.gif'},
  19938:{card:'19938.jpg',idle:'19939.gif',ult:'19940.gif'},
  19941:{card:'19941.jpg',preview:'19942.jpg',idle:'19943.gif',charge:'19944.jpg',ult:'19945.gif'},
  19946:{card:'19946.jpg',preview:'19947.jpg',idle:'19948.gif',guard:'19950.gif'},
  19897:{card:'19897.jpg',idle:'19900.gif',strike:'19902.gif',charge:'19898.jpg',ult:'19899.gif'},
  7694348:{card:'19906.jpg',preview:'19907.jpg',idle:'19908.gif',guard:'19894.jpg',windup:'19909.jpg',strike:'19910.gif',charge:'19895.jpg',ult:'19896.gif'},
  7703646:{idle:'19903.gif',charge:'19904.jpg',ult:'19905.gif'},
  7341472:{card:'19911.jpg',preview:'19912.jpg',idle:'19913.gif',ult:'19915.gif'},
  7350912:{card:'19917.jpg',preview:'19918.jpg',idle:'19919.gif',charge:'19920.jpg',ult:'19921.gif'},
  7695782:{card:'19923.jpg',idle:'19924.gif'}
}
function media(file){
  return 'motion/'+file
}
function sprite(id,card=false){
  const file=card?clips[id]?.card:clips[id]?.idle
  if(file)return `<img class="portrait" alt="" draggable="false" src="${media(file)}">`
  return `<div class="sprite" style="background-image:url(assets/179784${id}.webp)"></div>`
}
function frame(n){
  const id=pair[0][0],clip=clips[id]
  if(clip){
    const art=$('left').querySelector('.art')
    const file=[clip.preview||clip.idle,clip.idle,clip.strike,clip.charge,clip.ult,clip.ult,clip.guard||clip.idle,clip.windup][n]
    if(file||id<70000){
      const url=media(file||clip.idle)
      let img=art.querySelector('img')
      if(!img){
        img=new Image()
        img.className='portrait'
        art.replaceChildren(img)
      }
      if(img.getAttribute('src')!==url)img.src=url
      img.classList.toggle('mirror',file!=='19895.jpg'&&file!=='19896.gif')
      return
    }
    if(!art.querySelector('.sprite'))art.innerHTML=`<div class="sprite" style="background-image:url(assets/179784${id}.webp)"></div>`
  }
  const s=$('left').querySelector('.sprite')
  s.style.backgroundPosition=String(n%3*50)+'% '+(n>2?100:0)+'%'
  s.style.transform='translateX(-50%) scaleX('+([7695782,7368960].includes(pair[0][0])&&n>=4?-1:1)+')'
}
function stats(){
  try{return JSON.parse(localStorage.getItem('mili2.results')||'[]')}catch{return []}
}
function record(){
  const entry={hero:pair[0][1],monster:pair[1][1],score:wins.join(' : '),mode:multi?'同機':'單人'}
  try{localStorage.setItem('mili2.results',JSON.stringify([entry,...stats()].slice(0,10)))}catch{}
}
function historyPanel(){
  const rows=stats()
  popup('最近 10 場',rows.length?'':'完成一場三戰兩勝後，這裡會顯示比分。','返回')
  dialog.querySelector('p').innerText=rows.length?rows.map(r=>[r.mode,r.hero,r.score,r.monster].join('　')).join('\n'):dialog.querySelector('p').innerText
}
function render(){
  $('solo').classList.toggle('active',!multi)
  $('duo').classList.toggle('active',multi)
  $('solo').disabled=$('duo').disabled=playing
  $('vs').style.display=playing?'none':''
  pair.forEach(([id,name,hp,atk,def,ult],i)=>{
    $(i?'right':'left').innerHTML=(i?`<div class="art mon" style="--glow:${monsterFx[id]||'#ff7961'}"><img class="monster-img" src="images/${id}.webp" alt="${name}" draggable="false"><div class="monster-aura"></div><div class="monster-shadow"></div></div>`:`<div class="art">${sprite(id)}</div>`)+(playing?'':`<div class="info"><div class="tag">${i?multi?'P2':'CPU · 隨機':'P1'} / ${i?'怪獸':'超人'}</div><div class="name">${name}</div><div class="stats">HP ${hp}　攻 ${atk}　防 ${def}</div></div>`)
  })
  frame(playing?1:0)
}
function choose(i=0){
  epoch++;playing=false;pick=i
  $('hud').textContent=$('status').textContent=$('damage').textContent=''
  render()
  const list=i?monsters:heroes
  $('controls').innerHTML=`<div class="bar"><b>選擇${i?'怪獸':'超人'}</b><small>必殺技　${pair[i][5]}</small></div>
  <div class="grid" style="--count:${list.length}">${list.map(([id,name])=>`<button class="tile ${i?'mon':''} ${id===pair[i][0]?'active':''}" style="${i?'background-image:url(images/'+id+'.webp);--glow:'+(monsterFx[id]||'#ff7961'):''}">${i?'':sprite(id,true)}<span>${name}</span></button>`).join('')}</div>
  <div class="row"><button id="history">戰績</button>${i?'<button id="back">重選超人</button>':''}<button id="go" class="primary">${multi&&!i?'選擇怪獸':'開始對戰'}　▶</button></div>`
  document.querySelectorAll('.tile').forEach((el,j)=>el.onclick=()=>{fx();pair[i]=list[j];choose(i)})
  $('history').onclick=historyPanel
  if(i)$('back').onclick=()=>choose()
  $('go').onclick=()=>{fx(400,.18,850);if(multi&&!i)choose(1);else start()}
}
$('solo').onclick=()=>{multi=false;choose()}
$('duo').onclick=()=>{multi=true;choose()}
function start(){
  const clip=clips[pair[0][0]]
  if(clip)for(const file of Object.values(clip)){
    const img=new Image()
    img.src=media(file)
  }
  if(!multi)pair[1]=monsters[Math.floor(Math.random()*monsters.length)]
  wins=[0,0];playing=true;round()
}
function round(){
  epoch++;turn=0;busy=false
  units=pair.map(([,name,hp,atk,def,ult])=>({name,hp,max:hp,atk,def,ult,en:0,guard:false}))
  render()
  for(const [id,dir] of [['left',-1],['right',1]])$(id).querySelector('.art').animate([{transform:`translateX(${dir*16}%) scale(1.06)`,filter:'brightness(1.7)'},{transform:'translateX(0) scale(1)',filter:'none'}],{duration:620,easing:'cubic-bezier(.17,.84,.44,1)'})
  banner('第 '+(1+wins[0]+wins[1])+' 局　FIGHT!',fxColor(1),900)
  controls()
}
function hud(){
  const panel=i=>{
    let u=units[i]
    return `<div class="health ${u.hp<=u.max*.3?'low':''}">${u.name}　${u.hp}/${u.max}<progress value="${u.hp}" max="${u.max}"></progress><span class="energy">${'◆'.repeat(u.en)+'◇'.repeat(3-u.en)}</span>${u.guard?' 防禦':''}</div>`
  }
  $('hud').innerHTML=panel(0)+`<center>第${1+wins[0]+wins[1]}局<br>${wins.join(' : ')}</center>`+panel(1)
}
function controls(){
  $('arena').dataset.turn=turn
  hud()
  let u=units[turn],cpu=turn&&!multi
  $('status').textContent=(cpu?'電腦':turn?'P2':'P1')+' · '+u.name+(cpu?' 思考中':' 出招')
  $('controls').innerHTML=`<div class="actions"><button>普攻<small>能量 +1</small></button><button>防禦<small>減傷 · 能量 +1</small></button><button>必殺技<small>${u.ult} · ${u.en}/3</small></button></div><div class="row"><button id="exit">退出對戰</button><button id="restart">重新開局</button></div>`
  document.querySelectorAll('.actions button').forEach((el,j)=>{el.disabled=!!cpu||j===2&&u.en<3;el.onclick=()=>move(j)})
  $('exit').onclick=()=>choose()
  $('restart').onclick=start
  if(cpu){
    const token=epoch
    setTimeout(()=>{if(token===epoch)move(u.en===3?2:!u.guard&&units[0].en===3&&Math.random()<.65?1:0)},650)
  }
}
const sleep=t=>new Promise(resolve=>setTimeout(resolve,t))
function fxColor(side){return side?monsterFx[pair[1][0]]||'#ff7961':'#69e6ff'}
function burst(side,color,count=16){
  const box=$('fx')
  for(let n=0;n<count;n++){
    const el=document.createElement('i');el.className='particle';el.style.setProperty('--glow',color)
    el.style.left=(side?72:24)+'%';el.style.top='46%';box.append(el)
    const ang=Math.random()*Math.PI*2,dist=60+Math.random()*150
    el.animate([{transform:'translate(-50%,-50%) scale(1)',opacity:1},{transform:`translate(${Math.cos(ang)*dist}px,${Math.sin(ang)*dist*.62-24}px) scale(.15)`,opacity:0}],{duration:520+Math.random()*320,easing:'cubic-bezier(.17,.84,.44,1)'}).onfinish=()=>el.remove()
  }
}
function claw(side,color){
  const box=$('fx')
  for(let n=0;n<3;n++){
    const el=document.createElement('i');el.className='claw-line';el.style.setProperty('--glow',color)
    el.style.left=(side?58:9)+'%';el.style.top=(34+n*11)+'%';box.append(el)
    const flip=side?1:-1
    el.animate([{transform:`rotate(${flip*-24}deg) scaleX(0)`,opacity:0},{transform:`rotate(${flip*-24}deg) scaleX(1)`,opacity:1,offset:.35},{transform:`translateX(${flip*46}px) rotate(${flip*-24}deg) scaleX(1)`,opacity:0}],{duration:430,delay:n*55,easing:'ease-out'}).onfinish=()=>el.remove()
  }
}
function shieldFx(side,color){
  const el=document.createElement('i');el.className='shield-ring';el.style.setProperty('--glow',color)
  el.style.left=(side?57:3)+'%';el.style.top='16%';$('fx').append(el)
  el.animate([{transform:'scale(.72)',opacity:0},{transform:'scale(1)',opacity:.95,offset:.35},{transform:'scale(1.1)',opacity:0}],{duration:680,easing:'ease-out'}).onfinish=()=>el.remove()
}
function banner(text,color='#ffda4e',ms=850){
  const el=$('banner');el.textContent=text;el.style.setProperty('--glow',color)
  el.animate([{transform:'translate(-50%,-50%) scale(2.4) rotate(-4deg)',opacity:0},{transform:'translate(-50%,-50%) scale(1) rotate(-2deg)',opacity:1,offset:.28},{transform:'translate(-50%,-50%) scale(1.04) rotate(-2deg)',opacity:1,offset:.75},{transform:'translate(-50%,-62%) scale(1.1) rotate(-2deg)',opacity:0}],{duration:ms,easing:'cubic-bezier(.17,.84,.44,1)'})
}
async function move(j){
  if(!playing||busy)return
  let a=units[turn],b=units[1-turn],special=j===2
  if(special&&a.en<3)return
  busy=true
  const token=epoch
  document.querySelectorAll('#controls button').forEach(el=>el.disabled=true)
  $('status').textContent=a.name+' · '+['普攻','防禦',a.ult][j]
  a.en=special?0:Math.min(3,a.en+1)
  let [src,dst]=turn?[$('right'),$('left')]:[$('left'),$('right')]
  if(!turn){
    const clip=clips[pair[0][0]]
    if(j===0&&clip?.windup){frame(7);await sleep(120)}
    if(!special)frame(j===1?(clip?6:3):2)
  }
  if(j===1){
    a.guard=true;fx(230,.3,800);shieldFx(turn,fxColor(turn))
    src.animate([{filter:'brightness(1.8) saturate(1.8)'},{filter:'none'}],450)
  }else{
    if(special){
      fx(160,.4,1100);banner(a.ult,fxColor(turn),780)
      const art=src.querySelector('.art');art.classList.add('charging')
      for(let n of [3,4,5]){await sleep(125);if(!turn)frame(n)}
      art.classList.remove('charging')
      const beam=$('beam'),color=fxColor(turn)
      beam.style.background='white';beam.style.boxShadow=`0 0 10px 8px ${color},0 0 44px 16px ${color}`
      beam.animate([{transform:`translate(-50%,-50%) scaleX(${turn?-.15:.15})`,opacity:1},{transform:`translate(-50%,-50%) scaleX(${turn?-1:1})`,opacity:1,offset:.45},{transform:`translate(-50%,-50%) scaleX(${turn?-1:1})`,opacity:0}],520)
      burst(1-turn,color,22)
    }else{
      const dir=turn?-1:1
      src.querySelector('.art').animate([{transform:'translateX(0) scale(1)'},{transform:`translateX(${-dir*3}%) scale(.98) rotate(${-dir*1.2}deg)`,offset:.22},{transform:`translateX(${dir*10}%) scale(1.15) rotate(${dir*1.8}deg)`,offset:.52},{transform:'translateX(0) scale(1)'}],460)
      await sleep(175);claw(1-turn,fxColor(turn))
    }
    fx(special?220:120,.26,28)
    const damage=Math.round((a.atk-b.def*.45)*(special?1.8:1)*(b.guard?(special ? .7 : .4):1))
    b.hp=Math.max(0,b.hp-damage);b.guard=false
    $('damage').style.left=turn?'25%':'75%'
    $('damage').textContent='−'+damage
    $('damage').animate([{transform:'translate(-50%,-50%) scale(.6) rotate(-4deg)',opacity:0},{transform:'translate(-50%,-80%) scale(1.18) rotate(2deg)',opacity:1,offset:.4},{transform:'translate(-50%,-105%) scale(1)',opacity:1}],520)
    burst(1-turn,fxColor(turn),special?10:14)
    dst.querySelector('.art').animate([{transform:'translateX(0)'},{transform:`translateX(${turn?12:-12}px) rotate(${turn?1.4:-1.4}deg)`,filter:'brightness(2.6) saturate(.4)'},{transform:'translateX(-6px)'},{transform:'translateX(0)',filter:'none'}],430)
    $('arena').animate([0,-6,5,-3,0].map(x=>({transform:'translateX('+x+'px)'})),220)
  }
  hud();await sleep(!turn&&special&&clips[pair[0][0]]?.ult?1250:520)
  if(token!==epoch)return
  $('damage').textContent=''
  if(b.hp)frame(1)
  if(!b.hp){
    dst.querySelector('.art').classList.add('defeated');src.querySelector('.art').classList.add('winner');banner('K.O.!',fxColor(turn),1000);burst(1-turn,fxColor(turn),26);await sleep(820)
    if(token!==epoch)return
    wins[turn]++
    const end=wins[turn]===2
    if(end)record()
    $('status').textContent=wins.join(' : ')
    fx(390,.5,end?1200:780)
    popup(a.name+(end?' 奪冠！':' 拿下一局！'),wins.join('　:　'),end?'重新選角':'下一局',end?()=>choose():round)
    dialog.oncancel=e=>{e.preventDefault();dialog.querySelector('button').click()}
    
    return
  }
  turn=1-turn;busy=false;controls()
}
document.onkeydown=e=>{
  if(e.repeat||!playing||busy||dialog.open||turn&&!multi)return
  const k=e.key.toLowerCase(),j=Math.max('123'.indexOf(k),(turn?'jkl':'asd').indexOf(k))
  if(j>=0)move(j)
}
choose()
