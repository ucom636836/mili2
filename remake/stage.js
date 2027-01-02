// 場景、角色、特效的繪圖（canvas）。只讀 Fight 的狀態與事件，不影響勝負。
const Stage=(()=>{
  const cv=document.getElementById('view'), cx=cv.getContext('2d');
  const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
  const R=(a,b)=>a+Math.random()*(b-a), C=(v,a,b)=>Math.max(a,Math.min(b,v)), L=(a,b,t)=>a+(b-a)*t;
  let W=0,H=0,g=null,T=0,cam={x:0,y:0,s:1},shake=0,flash=0,flashC='#fff',parts=[],pops=[],arcs=[],rings=[],stars=[],ghosts=[],scene=null,bolt=0,intro=1,poseNow=[{},{}];
  const KIND={火:'ember',毒:'ember',風:'spark',雷:'spark',光:'spark',冰:'shard',星:'shard',鋼:'shard',地:'smoke',暗:'smoke'};
  const SCENES=[
    {name:'夜港',sky:['#07131f','#123a4c','#2f7480'],far:'#0f2c3a',near:'#0a1f2a',win:['#ffd98a','#8fe0e6'],sea:['#1c5463','#06161e'],glow:'#e5301d'},
    {name:'火燒天',sky:['#1a0f1c','#6b2430','#f08a3c'],far:'#3b1a2a','near':'#1f101b',win:['#ffe0a0','#ffb56b'],sea:['#8a3b35','#1a0d14'],glow:'#ffcf1f'},
    {name:'暴風夜',sky:['#0a0f1f','#26315a','#6a7fae'],far:'#1b2546',near:'#10172e',win:['#dfe8ff','#ffcf7a'],sea:['#33487c','#090e1e'],glow:'#8ec9ff'},
  ];
  function resize(){ const d=Math.min(devicePixelRatio||1,2), w=cv.clientWidth, h=cv.clientHeight; if(!w||!h) return; if(W!==w||H!==h||cv.width!==Math.round(w*d)){ W=w;H=h;cv.width=Math.round(w*d);cv.height=Math.round(h*d); } cx.setTransform(d,0,0,d,0,0); }
  // ---- 圖片：原圖、白色剪影（受擊閃白）、光色剪影（殘影） ----
  const cache={};
  function load(src){
    if(cache[src]) return cache[src];
    const attempt=url=>new Promise(ok=>{
      const im=new Image();
      const timer=setTimeout(()=>finish(null),8000);
      function finish(result){
        clearTimeout(timer);
        im.onload=im.onerror=null;
        ok(result);
      }
      im.onload=()=>finish(im.naturalWidth ? im : null);
      im.onerror=()=>finish(null);
      im.src=url;
    });
    cache[src]=(async()=>{
      const im=await attempt(src) || await attempt(src+(src.includes('?')?'&':'?')+'retry='+Date.now());
      if(!im) delete cache[src];
      return im;
    })();
    return cache[src];
  }
  function tint(im,c){ const k=document.createElement('canvas'); k.width=im.width/2; k.height=im.height/2; const x=k.getContext('2d'); x.drawImage(im,0,0,k.width,k.height); x.globalCompositeOperation='source-in'; x.fillStyle=c; x.fillRect(0,0,k.width,k.height); return k; }
  function soften(im){ const k=document.createElement('canvas'); k.width=im.width; k.height=im.height; const x=k.getContext('2d'); x.drawImage(im,0,0);
    try{ if(x.getImageData(2,2,1,1).data[3]<200) return k; }catch(e){ return k; } // 已是去背圖就不柔邊
    x.globalCompositeOperation='destination-in'; x.save(); x.translate(k.width/2,k.height*.47); x.scale(1,(k.height*.55)/(k.width*.54));
    const g=x.createRadialGradient(0,0,k.width*.30,0,0,k.width*.54); g.addColorStop(0,'rgba(0,0,0,1)'); g.addColorStop(.60,'rgba(0,0,0,1)'); g.addColorStop(1,'rgba(0,0,0,0)');
    x.fillStyle=g; x.beginPath(); x.arc(0,0,k.width*.54,0,6.3); x.fill(); x.restore(); return k; }
  async function prep(c){ const all={base:c.cut,...(c.poses||{})}, out={}; for(const k in all){ let im=await load(all[k]); if(!im&&k==='base'&&all[k]!==c.img) im=await load(c.img); if(im){ const m=soften(im); out[k]={im:m,white:tint(m,'#fff'),glow:tint(m,c.color)}; } } return out; }
  let sprites=[];
  // ---- 背景：先畫好兩層城市，再依鏡頭做視差 ----
  function city(w,h,c,win,dense,seed,mark){ const k=document.createElement('canvas'); k.width=w;k.height=h; const x=k.getContext('2d'); let s=seed; const r=()=>(s=(s*16807)%2147483647)/2147483647;
    for(let p=-20;p<w;){ const bw=34+r()*58, bh=h*(.22+r()*(dense?.38:.6)), y=h-bh; x.fillStyle=c; x.fillRect(p,y,bw,bh); if(r()<.35){ x.fillRect(p+bw*.3,y-14,bw*.4,14); } if(r()<.3){ x.fillRect(p+bw/2-1.5,y-44,3,44); x.fillStyle='#ff5a44'; x.fillRect(p+bw/2-2,y-46,4,4); }
      for(let yy=y+9;yy<h-6;yy+=11) for(let xx=p+6;xx<p+bw-7;xx+=10) if(r()<(dense?.3:.2)){ x.globalAlpha=.35+r()*.6; x.fillStyle=win[r()<.75?0:1]; x.fillRect(xx,yy,4.5,5); } x.globalAlpha=1; p+=bw*(dense?.96:1.02); }
    if(mark==='tower'){ const m=w*.36; x.strokeStyle=c; x.lineWidth=7; x.beginPath(); x.moveTo(m-46,h); x.quadraticCurveTo(m-9,h*.55,m,h*.03); x.quadraticCurveTo(m+9,h*.55,m+46,h); x.stroke(); x.lineWidth=3; for(let q=0;q<11;q++){ const t=q/11, ww=42*(1-t)**1.7+3, yy=h-t*h*.9; x.beginPath(); x.moveTo(m-ww,yy); x.lineTo(m+ww,yy-16); x.moveTo(m+ww,yy); x.lineTo(m-ww,yy-16); x.stroke(); } x.fillStyle=c; x.fillRect(m-24,h*.42,48,10); x.fillStyle='#ff5a44'; x.fillRect(m-3,h*.02,6,6); }
    if(mark==='crane') for(const m of [w*.2,w*.52,w*.83]){ x.strokeStyle=c; x.lineWidth=9; x.beginPath(); x.moveTo(m-30,h);x.lineTo(m-16,h*.3);x.moveTo(m+34,h);x.lineTo(m+18,h*.3);x.moveTo(m-120,h*.2);x.lineTo(m+96,h*.34);x.moveTo(m,h*.06);x.lineTo(m,h*.36);x.stroke(); x.lineWidth=3; x.beginPath(); x.moveTo(m,h*.06);x.lineTo(m-120,h*.2);x.moveTo(m,h*.06);x.lineTo(m+96,h*.34);x.moveTo(m-96,h*.2);x.lineTo(m-96,h*.55);x.stroke(); }
    if(mark==='bridge'){ x.strokeStyle=c; x.fillStyle=c; x.fillRect(0,h*.68,w,13); for(const m of [w*.25,w*.72]){ x.fillRect(m-9,h*.08,9,h); x.fillRect(m+12,h*.08,9,h); x.fillRect(m-9,h*.2,30,8); } x.lineWidth=5; x.beginPath(); x.moveTo(0,h*.5); x.quadraticCurveTo(w*.14,h*.7,w*.25,h*.1); x.quadraticCurveTo(w*.48,h*1.15,w*.72,h*.1); x.quadraticCurveTo(w*.86,h*.7,w,h*.5); x.stroke(); x.lineWidth=1.5; for(let q=w*.28;q<w*.7;q+=22){ const t=(q-w*.25)/(w*.47); x.beginPath(); x.moveTo(q,h*.68); x.lineTo(q,h*(.1+2.1*t*(1-t))); x.stroke(); } }
    return k; }
  function build(i){ const s=SCENES[i%3]; return {...s,farC:city(1500,330,s.far,s.win,true,91+i*7,['tower','bridge','tower'][i%3]),nearC:city(1900,300,s.near,s.win,false,17+i*31,['crane','crane','bridge'][i%3]),clouds:Array.from({length:9},()=>({x:R(0,1),y:R(.02,.5),w:R(.3,.7),v:R(.002,.006)}))}; }
  async function setup(fight,n){ g=fight; scene=build(n); parts=[];pops=[];arcs=[];rings=[];stars=[];ghosts=[];shake=flash=0;intro=0;poseNow=[{},{}]; cam.x=0;cam.y=0; const next=await Promise.all(fight.f.map(f=>prep(f.c))); if(g!==fight||next.some(sp=>!sp.base)) return false; sprites=next; return true; }
  function reset(fight){ g=fight; intro=0; poseNow=[{},{}]; pops=[];ghosts=[]; }
  // ---- 座標 ----
  const gy=()=>H*(H>W?.84:.83);
  const X=x=>W/2+(x-cam.x)*cam.s, Y=y=>gy()-(y-cam.y)*cam.s;
  // ---- 事件 → 特效 ----
  function burst(x,y,el,color,p=1){ const kind=KIND[el]||'spark'; for(let k=0;k<Math.round((calm?8:20)*p);k++){ const a=R(0,6.3),v=R(2,9)*Math.sqrt(p); parts.push({kind,x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v+1,r:R(3,8)*(kind==='smoke'?3:1),a,sp:R(-.2,.2),l:0,m:R(18,48),c:Math.random()<.3?'#fff':color}); } }
  function splash(x,p=1){ for(let k=0;k<(calm?8:26)*p;k++) parts.push({kind:'drop',x:x+R(-70,70),y:R(0,20),vx:R(-4,4)*p,vy:R(4,13)*Math.sqrt(p),r:R(2,6),a:0,sp:0,l:0,m:R(28,60),c:Math.random()<.5?'#e9fbff':'#9fdbe6'}); rings.push({x,y:0,l:0,m:34,r:170*p,c:'#d9f6ff',flat:true}); }
  const jolt=v=>{ if(!calm) shake=Math.max(shake,v); };
  function on(e){ const f=g.f[e.i];
    if(e.t==='swing'){ arcs.push({i:e.i,mv:e.mv,l:-MOVES[e.mv].su+2,m:12}); }
    if(e.t==='hit'){ stars.push({x:e.x,y:e.y,l:0,m:e.big?16:11,r:e.ult?150:e.big?130:82,a:R(0,3),c:e.ult?e.color:'#ffd21f'}); burst(e.x,e.y,e.el,e.color,e.ult?.8:e.big?1.7:.8); jolt(e.last?22:e.big?13:5); if(e.last||(e.big&&e.extra==='反擊')){ flash=.5; flashC=e.color; }
      pops.push({x:e.x+R(-20,20),y:e.y+60,t:'-'+e.n,l:0,m:46,s:e.big?44:30,c:e.big?'#ffcf1f':'#fff'}); }
    if(e.t==='block'){ rings.push({x:e.x,y:e.y,l:0,m:18,r:95,c:'#8fe3ff',hex:true}); burst(e.x,e.y,'冰','#8fe3ff',.5); if(e.br){ jolt(14); burst(e.x,e.y,'冰','#8fe3ff',2.4); pops.push({x:e.x,y:e.y+80,t:'破防',l:0,m:60,s:46,c:'#8fe3ff'}); } }
    if(e.t==='miss') pops.push({x:e.x,y:e.y+50,t:'閃避',l:0,m:45,s:34,c:'#c9dde2'});
    if(e.t==='tick') pops.push({x:f.x,y:200,t:'-'+e.n,l:0,m:40,s:22,c:'#ff9a6b'});
    if(e.t==='land'){ splash(f.x,e.big?1.5:.8); if(e.big) jolt(12); }
    if(e.t==='jump') splash(f.x,.7); if(e.t==='dash') splash(f.x,.5);
    if(e.t==='ult'){ for(let k=0;k<(calm?0:40);k++){ const a=R(0,6.3),d=R(130,260),m=R(24,50); parts.push({kind:'spark',x:f.x+Math.cos(a)*d,y:165+Math.sin(a)*d,vx:-Math.cos(a)*d/m,vy:-Math.sin(a)*d/m,r:4,a,sp:0,l:0,m,c:f.c.color,nog:true}); } }
    if(e.t==='over') jolt(26);
  }
  // ---- 姿勢：同一張圖靠前傾、彎曲、伸縮做動作 ----
  function target(f){ const n=f.st, S=Math.sin, p={lean:0,bend:0,sx:1,sy:1,ox:0,oy:0,rot:0,k:.28};
    if(f.s==='idle'){ const ph=T*.055+f.i*2.4; p.bend=S(ph)*.032; p.sy=1+S(ph)*.02; p.oy=S(ph)*8+4; p.ox=S(ph*.5)*6; p.rot=S(ph*.5)*.02; }
    else if(f.s==='walk'){ const d=Math.sign(f.vx)*f.dir; p.lean=d*.1; p.oy=Math.abs(S(n*.2))*14; p.rot=S(n*.2)*.035; p.bend=S(n*.2)*.02; }
    else if(f.s==='dash'){ p.lean=Math.sign(f.vx)*f.dir*.26; p.sx=1.05; p.k=.5; }
    else if(f.s==='jump'){ p.sy=f.vy>0?1.07:1.02; p.lean=f.vx*f.dir*.016; p.rot=-f.vy*.004; }
    else if(f.s==='guard'||f.s==='block'){ p.lean=-.13; p.sx=.93; p.sy=.94; p.oy=-12; p.ox=-10; p.k=.45; if(f.s==='block') p.ox=-22+Math.min(18,n*2); }
    else if(f.s==='atk'){ const m=MOVES[f.mv], on=n>m.su-2&&n<=m.su+m.ac+4, pre=n<=m.su-2; p.k=pre?.35:on?.72:.2;
      if(f.mv==='hv'){ if(pre){ p.lean=-.28; p.ox=-34; p.sy=.95; p.sx=1.04; p.oy=-10; p.rot=-.07; } else if(on){ p.lean=.5; p.bend=.2; p.ox=104; p.rot=.15; p.sy=.92; p.sx=1.1; } }
      else if(f.mv==='air'){ if(on||!pre){ p.lean=.3; p.rot=.3; p.ox=34; } else p.rot=-.15; }
      else { const q=f.mv==='l3'?1.5:1, side=f.mv==='l2'?-1:1; if(pre){ p.lean=-.14*q; p.ox=-16; p.sy=.97; } else if(on){ p.lean=.32*q; p.bend=.09*side*q; p.ox=68*q; p.rot=.06*side*q; p.sx=1.07; p.sy=.97; } } }
    else if(f.s==='ult'){ if(g.freeze>0){ const u=1.06+Math.sin(T*.35)*.035; p.lean=-.12; p.sy=u; p.sx=u; p.oy=6+Math.sin(T*.35)*5; } else { p.lean=-.05; p.ox=-16+R(-4,4); p.oy=R(-3,3); p.k=.6; } }
    else if(f.s==='hit'){ const q=Math.max(0,1-n/f.stun); p.lean=-.38*q; p.bend=-.16*q; p.rot=-.09*q; p.ox=-38*q+(g.stop?R(-9,9):0); p.oy=6*q; p.k=.75; }
    else if(f.s==='break'){ p.lean=S(n*.22)*.12; p.sy=.94; p.rot=S(n*.16)*.06; }
    else if(f.s==='air'){ p.rot=-.35-C(n,0,40)*.022; p.bend=-.16; p.k=.3; if(g.stop) p.ox=R(-9,9); }
    else if(f.s==='down'){ const up=f.hp>0?C((n-14)/14,0,1):0; p.rot=-1.2*(1-up); p.oy=-95*(1-up); p.k=.34; }
    if(g.over&&g.winner===f.i&&f.s!=='down'){ p.oy+=Math.abs(Math.sin(T*.09))*16; p.rot+=Math.sin(T*.09)*.03; p.sy*=1.02; }
    return p; }
  function draw(f){ const sp=sprites[f.i]; if(!sp||!sp.base) return; const t=target(f), q=poseNow[f.i]; for(const k in t) q[k]=q[k]===undefined?t[k]:L(q[k],t[k],t.k);
    const pk=f.s==='atk'?(f.mv==='hv'?'heavy':'light'):{guard:'guard',block:'guard',hit:'hit',air:'hit',down:'hit',break:'hit',jump:'jump',ult:'ult'}[f.s], set=sp[pk]||(g.over&&g.winner===f.i&&sp.win)||sp.base;
    const full=f.c.full, h=(full?330:292)*f.c.size, w=h*set.im.width/set.im.height; let y=f.y, ix=0;
    if(intro<1){ const e=1-(1-intro)**3; if(f.i===0) y+=(1-e)*620; else y-=(1-e)*330; }
    const breathe=f.s==='idle'||f.s==='walk'?Math.sin(T*.035+f.i)*4:0, sink=full?-8:34;
    const x0=X(f.x+q.ox*f.dir+ix), y0=Y(y+q.oy+breathe-sink);
    const pic=(im,al,dx=0,mode)=>{ cx.save(); cx.globalAlpha=al; if(mode) cx.globalCompositeOperation=mode; cx.translate(x0+dx,y0); cx.scale(cam.s,cam.s); cx.scale(f.dir,1); cx.translate(0,-h*.42); cx.rotate(q.rot); cx.translate(0,h*.42); cx.transform(1,0,-q.lean,1,0,0); cx.scale(f.c.face*q.sx,q.sy); if(mode||im===set.white){ cx.drawImage(im,-w/2,-h,w,h); cx.restore(); return; } const N=48, sh=im.height/N, dh=h/N;
      for(let k=0;k<N;k++){ const v=1-(k+.5)/N, off=q.bend*v*v*h*f.c.face; cx.drawImage(im,0,k*sh,im.width,Math.min(sh+.8,im.height-k*sh),-w/2+off,-h+k*dh,w,dh+.9); } cx.restore(); };
    { const sh=C(1-(f.y+q.oy)/420,.35,1); cx.save(); cx.globalAlpha=.34*sh; cx.fillStyle='#02141c'; cx.beginPath(); cx.ellipse(X(f.x+q.ox*f.dir*.4),Y(-8),w*.34*cam.s*(2-sh)*.8,13*cam.s*sh,0,0,6.3); cx.fill(); cx.restore(); }
    if(!calm){ const au=.06+.045*Math.sin(T*.07+f.i*2.4)+(f.s==='ult'?.22:0)+(g.over&&g.winner===f.i?.16+.1*Math.sin(T*.16):0); pic(set.glow,au,0,'lighter'); }
    if(!calm&&f.s==='atk'){ cx.save(); cx.globalCompositeOperation='lighter'; cx.strokeStyle=f.c.color; for(let k=0;k<7;k++){ const yy=Y(f.y+40+k*38+R(-8,8)), x1=X(f.x-f.dir*(60+R(0,50))), len=(70+R(0,90))*cam.s; cx.globalAlpha=.35; cx.lineWidth=3*cam.s; cx.beginPath(); cx.moveTo(x1,yy); cx.lineTo(x1-f.dir*len,yy); cx.stroke(); } cx.restore(); }
    if(!calm&&(f.s==='dash'||f.s==='ult'||(f.s==='atk'&&f.mv!=='l1')||(f.s==='jump'&&Math.abs(f.vx)>2))) { const v=f.s==='ult'?0:f.vx||f.dir*4; for(let k=3;k>0;k--) pic(set.glow,.16,-Math.sign(v)*k*17*cam.s,'lighter'); }
    if(f.m>=3||f.s==='ult'){ const u=1+Math.sin(T*.16)*.5; for(const d of [-5,5]) pic(set.glow,.18+.1*u,d*u*cam.s,'lighter'); }
    pic(set.im,1);
    if((f.s==='hit'||f.s==='air'||f.s==='break')&&f.st<5&&g.stop) pic(set.white,.75);
    if(f.burn>0&&T%5<1) parts.push({kind:'ember',x:f.x+R(-60,60),y:f.y+R(40,200),vx:0,vy:2,r:R(4,8),a:0,sp:0,l:0,m:30,c:'#ff7a2e'});
    if(f.s==='guard'||f.s==='block'){ const gx=X(f.x+f.dir*92), yy=Y(f.y+150), r=96*cam.s, p=f.gh/100; cx.save(); cx.globalAlpha=.35+.5*p; cx.translate(gx,yy); cx.scale(.42,1); cx.beginPath(); for(let k=0;k<6;k++) cx.lineTo(Math.cos(k*1.047+.52)*r*1.25,Math.sin(k*1.047+.52)*r*1.25); cx.closePath(); cx.fillStyle=f.s==='block'?'rgba(190,240,255,.5)':'rgba(70,180,225,.25)'; cx.fill(); cx.lineWidth=5; cx.strokeStyle=p<.35?'#ff8a6b':'#aeeaff'; cx.stroke(); cx.restore(); }
  }
  function beam(f){ if(f.s!=='ult'||g.freeze>0) return; const k=f.st-ULT.su+6, end=ULT.every*ULT.hits+8; if(k<0||k>end+8) return; const grow=C(k/7,0,1), fade=C((end+8-k)/10,0,1), a={x:X(f.x+f.dir*80),y:Y(165)}, len=W*1.3*grow, w=62*cam.s*fade*R(.88,1.14);
    cx.save(); cx.translate(a.x,a.y); cx.scale(f.dir,1); cx.globalCompositeOperation='lighter'; for(const [q,c,al] of [[2.1,f.c.color,.25],[1.25,f.c.color,.6],[.6,'#fff',1]]){ cx.globalAlpha=al; cx.fillStyle=c; cx.beginPath(); cx.moveTo(-12,0); cx.quadraticCurveTo(10,-w*q,70*cam.s,-w*q); cx.lineTo(len,-w*q*.94); cx.lineTo(len,w*q*.94); cx.lineTo(70*cam.s,w*q); cx.quadraticCurveTo(10,w*q,-12,0); cx.fill(); }
    cx.strokeStyle='#fff'; for(let n=0;n<(calm?0:3);n++){ cx.globalAlpha=.8; cx.lineWidth=R(1.5,4); cx.beginPath(); for(let p=0;p<=12;p++) cx.lineTo(len*p/12,R(-1.7,1.7)*w); cx.stroke(); } cx.restore(); }
  function slash(a){ const f=g.f[a.i]; if(f.s!=='atk') { a.l=99; return; } if(a.l<0) return; const t=a.l/a.m, hv=a.mv==='hv', r=(hv?150:a.mv==='l3'?132:104)*cam.s, px=X(f.x+f.dir*(hv?96:84)), py=Y(f.y+(a.mv==='air'?120:165)), up=a.mv==='l2'?-1:1;
    cx.save(); cx.translate(px,py); cx.scale(f.dir,up); cx.rotate(-.5+t*.9); cx.globalCompositeOperation='lighter'; cx.globalAlpha=1-t; const e=-1.5+C(t*3.2,0,1)*2.7, s=-1.5+C(t*2-.6,0,1)*2.3;
    for(const [q,c] of [[1,f.c.color],[.5,'#fff']]){ cx.fillStyle=c; cx.beginPath(); cx.arc(0,0,r,s,e); cx.arc(-r*.2*q,0,r*(1-.26*q),e,s,true); cx.closePath(); cx.fill(); } cx.restore(); }
  // ---- 每一格 ----
  function bg(){ const s=scene, G=gy()+cam.y*cam.s; let q=cx.createLinearGradient(0,0,0,G); q.addColorStop(0,s.sky[0]); q.addColorStop(.6,s.sky[1]); q.addColorStop(1,s.sky[2]); cx.fillStyle=q; cx.fillRect(0,0,W,H);
    for(const c of s.clouds){ c.x+=c.v*.02; if(c.x>1.5) c.x=-.5; const w=c.w*Math.max(W,500), x=c.x*W-cam.x*.05, y=c.y*G; q=cx.createRadialGradient(0,0,0,0,0,1); q.addColorStop(0,'rgba(190,215,225,.13)'); q.addColorStop(1,'rgba(190,215,225,0)'); cx.save(); cx.translate(x,y); cx.scale(w/2,w/9); cx.fillStyle=q; cx.fillRect(-1,-1,2,2); cx.restore(); }
    if(!calm&&Math.random()<.0035&&!bolt) bolt=14; if(bolt>0){ bolt--; if(bolt>6){ cx.globalAlpha=(bolt-6)/20; cx.fillStyle='#cfe8ff'; cx.fillRect(0,0,W,G); cx.globalAlpha=(bolt-6)/8; cx.strokeStyle='#eef8ff'; cx.lineWidth=2.5; cx.beginPath(); let x=W*((T*7919%100)/100), y=0; cx.moveTo(x,y); while(y<G*.55){ x+=R(-26,26); y+=R(14,34); cx.lineTo(x,y); } cx.stroke(); cx.globalAlpha=1; } }
    cx.save(); cx.globalAlpha=.1; cx.fillStyle='#fff'; for(const [o,v] of [[.24,.006],[.78,-.005]]){ const x=W*o-cam.x*.15*cam.s, a=Math.sin(T*v+o*9)*.55; cx.beginPath(); cx.moveTo(x,G-20); cx.lineTo(x+Math.tan(a-.06)*G,0); cx.lineTo(x+Math.tan(a+.06)*G,0); cx.fill(); } cx.restore();
    const lay=(im,p,hh)=>{ const k=hh*H/im.height*(.7+.3*cam.s), w=im.width*k, h=im.height*k; cx.drawImage(im,W/2-w/2-cam.x*p*cam.s,G-h+4+cam.y*(p-1)*cam.s*.3,w,h); };
    lay(s.farC,.22,.42); q=cx.createLinearGradient(0,G-H*.3,0,G); q.addColorStop(0,'rgba(0,0,0,0)'); q.addColorStop(1,s.sky[2]+'88'); cx.fillStyle=q; cx.fillRect(0,G-H*.3,W,H*.3); lay(s.nearC,.5,.26);
    q=cx.createLinearGradient(0,G-34*cam.s,0,H); q.addColorStop(0,s.sea[0]); q.addColorStop(1,s.sea[1]); cx.fillStyle=q; cx.fillRect(0,G-34*cam.s,W,H); }
  function rain(){ if(calm) return; cx.save(); cx.strokeStyle='rgba(190,225,245,.34)'; cx.lineWidth=1.4; cx.beginPath(); for(let k=0;k<80;k++){ const x=((k*173.3+T*(7+(k%5)*2))%(W+120))-60, y=((k*271.7+T*(15+(k%7)*3))%(H+60))-30; cx.moveTo(x,y); cx.lineTo(x-7,y+22); } cx.stroke(); cx.restore(); }
  function wave(y0,amp,sp,c,al){ cx.globalAlpha=al; cx.fillStyle=c; cx.beginPath(); cx.moveTo(0,H); for(let x=0;x<=W+12;x+=12){ const w=(x-W/2)/cam.s+cam.x; cx.lineTo(x,y0+(Math.sin(w*.021+T*sp)+Math.sin(w*.047-T*sp*1.4)*.5)*amp*cam.s); } cx.lineTo(W,H); cx.fill(); cx.globalAlpha=1; }
  function sea(){ const s=scene; wave(Y(2),5,.045,s.sea[0],.62); // 角色前方的水面，遮住下半身
    for(const f of g.f){ if(f.y>40||intro<.6) continue; cx.strokeStyle='#e4fbff'; for(let k=0;k<3;k++){ const t=((T*.012+k/3)%1); cx.globalAlpha=(1-t)*.6; cx.lineWidth=2.5; cx.beginPath(); cx.ellipse(X(f.x),Y(-9),(78+t*70)*cam.s,(9+t*13)*cam.s,0,0,6.3); cx.stroke(); } cx.globalAlpha=.16; cx.fillStyle=f.c.color; cx.beginPath(); cx.ellipse(X(f.x),Y(-34),110*cam.s,20*cam.s,0,0,6.3); cx.fill(); }
    cx.globalAlpha=1; wave(Y(-24),7,-.05,s.sea[0],.55); wave(Y(-48),8,.06,s.sea[1],.8); }
  function fx(){
    cx.globalCompositeOperation='lighter';
    for(const r of rings){ r.l++; const t=r.l/r.m; cx.globalAlpha=C(1-t,0,1); cx.strokeStyle=r.c; cx.lineWidth=9*(1-t)+1; cx.beginPath(); const q=r.r*(1-(1-t)**3)*cam.s; if(r.hex) for(let k=0;k<=6;k++) cx.lineTo(X(r.x)+Math.cos(k*1.047)*q,Y(r.y)+Math.sin(k*1.047)*q); else cx.ellipse(X(r.x),Y(r.y),q,r.flat?q*.17:q,0,0,6.3); cx.stroke(); }
    for(const p of parts){ p.l++; p.x+=p.vx; p.y+=p.vy; if(!p.nog){ p.vx*=.95; p.vy=p.kind==='drop'?p.vy-.5:p.vy*.95+(p.kind==='ember'?.12:p.kind==='spark'?0:-.16); } p.a+=p.sp; if(p.kind==='drop'&&p.y<-10) p.l=p.m; const t=p.l/p.m, r=p.r*(1-t*.5)*cam.s, x=X(p.x), y=Y(p.y); cx.globalAlpha=C(1-t,0,1); cx.fillStyle=cx.strokeStyle=p.c;
      if(p.kind==='spark'){ cx.lineWidth=r*.7; cx.beginPath(); cx.moveTo(x,y); cx.lineTo(x-p.vx*4*cam.s,y+p.vy*4*cam.s); cx.stroke(); } else if(p.kind==='shard'){ cx.save(); cx.translate(x,y); cx.rotate(p.a); cx.beginPath(); cx.moveTo(0,-r*2.2); cx.lineTo(r*.8,0); cx.lineTo(0,r*2.2); cx.lineTo(-r*.8,0); cx.fill(); cx.restore(); } else { if(p.kind==='smoke') cx.globalAlpha*=.3; cx.beginPath(); cx.arc(x,y,r,0,6.3); cx.fill(); } }
    cx.globalCompositeOperation='source-over';
    for(const s of stars){ s.l++; const t=s.l/s.m, r=s.r*cam.s*(.55+.6*Math.sqrt(t)); cx.globalAlpha=C(1.5-t*1.5,0,1); for(const [q,c] of [[1,s.c],[.66,'#fff6c9'],[.36,'#fff']]){ cx.fillStyle=c; cx.beginPath(); for(let k=0;k<18;k++){ const a=s.a+k*Math.PI/9, d=r*q*(k%2?.34:(k%4?1:.68)); cx.lineTo(X(s.x)+Math.cos(a)*d,Y(s.y)+Math.sin(a)*d); } cx.fill(); } }
    cx.globalAlpha=1; cx.textAlign='center'; cx.lineJoin='round'; for(const p of pops){ p.l++; const t=p.l/p.m, k=p.l<7?2-p.l/7:1; cx.globalAlpha=C(3-t*3,0,1); cx.font=`${p.t[0]==='-'?400:900} ${Math.round(p.s*k*Math.max(.72,cam.s))}px Dela,NotoTCBlack,sans-serif`; cx.lineWidth=7; cx.strokeStyle='#07151b'; const y=Y(p.y)-t*34; cx.strokeText(p.t,X(p.x),y); cx.fillStyle=p.c; cx.fillText(p.t,X(p.x),y); }
    cx.globalAlpha=1; const ok=o=>o.l<o.m; parts=parts.filter(ok).slice(-420); rings=rings.filter(ok); stars=stars.filter(ok); pops=pops.filter(ok); }
  function frame(){ if(!g||!scene) return; resize(); if(!W) return; T++; for(const e of g.events) on(e); const ev=g.events; g.events=[];
    const [a,b]=g.f, d=Math.abs(a.x-b.x), s=Math.min(W/C(d+(H>W?290:350),H>W?440:500,1100),H*.6/300,1.9), zoom=g.freeze>0?1.16:1, u=a.s==='ult'?a:b.s==='ult'?b:null;
    const half=W/2/cam.s, lim=Math.max(0,ARENA+190-half); cam.s=L(cam.s,s*zoom,.07); cam.x=L(cam.x,C(g.freeze>0&&u?u.x:(a.x+b.x)/2,-lim,lim),.1); cam.y=L(cam.y,Math.max(0,Math.max(a.y,b.y)-110)*.45,.12);
    cx.save(); if(shake>.4){ cx.translate(R(-shake,shake),R(-shake,shake)*.7); shake*=.86; }
    bg(); rain(); if(g.freeze>0){ cx.fillStyle='rgba(3,10,14,.6)'; cx.fillRect(-30,-30,W+60,H+60); }
    const top=a.s==='atk'||a.s==='ult'?a:b; draw(top===a?b:a); draw(top); for(const q of arcs){ slash(q); if(!g.stop&&!g.freeze) q.l++; } arcs=arcs.filter(q=>q.l<q.m); beam(a); beam(b); sea(); fx(); cx.restore();
    if(flash>.02){ cx.globalAlpha=calm?0:flash; cx.fillStyle=flashC; cx.fillRect(0,0,W,H); cx.globalAlpha=1; flash*=.78; }
    return ev; }
  return {setup,reset,frame,splash,jolt,set intro(v){intro=v},get intro(){return intro},SCENES,prep};
})();
