// 對戰特效（canvas）。只負責畫面，不碰勝負計算。
const FX=(()=>{
  const cv=document.getElementById('fx'), cx=cv.getContext('2d'), stage=document.getElementById('stage');
  const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
  let parts=[], beams=[], bolts=[], rings=[], raf=0, last=0, W=0, H=0;
  const R=(a,b)=>a+Math.random()*(b-a);
  // 每種屬性的粒子形狀：ember 往上飄、shard 尖片、spark 拖尾、smoke 煙塵
  const KIND={火:'ember',毒:'ember',風:'spark',雷:'spark',光:'spark',冰:'shard',星:'shard',鋼:'shard',地:'smoke',暗:'smoke'};
  function fit(){ const d=Math.min(devicePixelRatio||1,2); W=stage.clientWidth; H=stage.clientHeight; cv.width=W*d; cv.height=H*d; cx.setTransform(d,0,0,d,0,0); }
  function go(){ if(!raf){ last=performance.now(); raf=requestAnimationFrame(tick); } }
  // i=0 超人、1 怪獸；回傳角色胸口附近的座標
  function at(i){ const s=stage.getBoundingClientRect(), p=document.getElementById(i?'fighter-right':'fighter-left').getBoundingClientRect(); return {x:p.left-s.left+p.width/2,y:p.top-s.top+p.height*(i?.5:.55)}; }
  function zig(a,b,amp){ const n=11,pts=[a]; for(let k=1;k<n;k++){ const t=k/n; pts.push({x:a.x+(b.x-a.x)*t+R(-amp,amp),y:a.y+(b.y-a.y)*t+R(-amp,amp)}); } pts.push(b); return pts; }
  function burst(i,el,color,power=1){
    if(calm) return; fit(); const p=at(i), kind=KIND[el]||'spark', n=Math.round(26*power);
    for(let k=0;k<n;k++){ const a=R(0,Math.PI*2), v=R(90,430)*Math.sqrt(power);
      parts.push({kind,x:p.x,y:p.y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,r:R(3,9)*(kind==='smoke'?3.2:1),a,spin:R(-9,9),life:0,max:R(.35,.95),c:Math.random()<.3?'#fff':color}); }
    rings.push({x:p.x,y:p.y,life:0,max:.38,r:70+90*power,c:color}); go();
  }
  // 普攻：三道爪痕／斬痕
  function slash(i,color){ if(calm) return; fit(); const p=at(i), dir=i?1:-1;
    for(let k=-1;k<=1;k++) beams.push({slash:true,a:{x:p.x-120*dir+k*26,y:p.y+95+k*10},b:{x:p.x+120*dir+k*26,y:p.y-95+k*10},w:13-Math.abs(k)*4,life:-Math.abs(k)*.03-.01,max:.26,c:color}); go(); }
  function beam(from,el,color){ if(calm) return; fit(); const a=at(from), b=at(1-from);
    beams.push({a,b,w:58,life:0,max:.75,c:color});
    if(['雷','光','鋼','星'].includes(el)) for(let k=0;k<4;k++) bolts.push({a,b,life:-k*.1,max:.5,c:k%2?'#fff':color});
    go(); }
  function charge(i,color){ if(calm) return; fit(); const p=at(i);
    for(let k=0;k<34;k++){ const a=R(0,6.3), d=R(120,230), t=R(.35,.7); parts.push({kind:'spark',x:p.x+Math.cos(a)*d,y:p.y+Math.sin(a)*d,vx:-Math.cos(a)*d/t,vy:-Math.sin(a)*d/t,r:4,a,spin:0,life:0,max:t,c:color,nog:true}); } go(); }
  function guard(i){ if(calm) return; fit(); const p=at(i); for(let k=0;k<3;k++) rings.push({x:p.x,y:p.y,life:-k*.1,max:.5,r:150,c:'#8fe3ff',hex:true}); go(); }
  function line(pts,w,c){ cx.beginPath(); pts.forEach((p,i)=>i?cx.lineTo(p.x,p.y):cx.moveTo(p.x,p.y)); cx.lineWidth=w; cx.strokeStyle=c; cx.stroke(); }
  function tick(now){
    const dt=Math.min(.04,(now-last)/1000); last=now; cx.clearRect(0,0,W,H);
    cx.lineCap='round'; cx.lineJoin='round'; cx.globalCompositeOperation='lighter';
    for(const b of beams){ b.life+=dt; if(b.life<0) continue; const t=b.life/b.max; if(t>=1) continue;
      if(b.slash){ const h=Math.min(1,t*2.6), s=Math.max(0,t*1.7-.7), P=q=>({x:b.a.x+(b.b.x-b.a.x)*q,y:b.a.y+(b.b.y-b.a.y)*q}), A=P(s),B=P(h),M=P((s+h)/2), dx=b.b.x-b.a.x, dy=b.b.y-b.a.y, L=Math.hypot(dx,dy), nx=-dy/L*b.w, ny=dx/L*b.w;
        for(const [k,c] of [[1.7,b.c],[.8,'#fff']]){ cx.beginPath(); cx.moveTo(A.x,A.y); cx.quadraticCurveTo(M.x+nx*k,M.y+ny*k,B.x,B.y); cx.quadraticCurveTo(M.x-nx*k,M.y-ny*k,A.x,A.y); cx.globalAlpha=k>1?.7:1; cx.fillStyle=c; cx.fill(); } cx.globalAlpha=1;
      } else { const h=Math.min(1,t*5), w=b.w*(t>.7?(1-t)/.3:1)*R(.82,1.12), e={x:b.a.x+(b.b.x-b.a.x)*h,y:b.a.y+(b.b.y-b.a.y)*h};
        // 由細到粗的光束，末端是放射狀爆光
        const L=Math.hypot(e.x-b.a.x,e.y-b.a.y)||1, nx=-(e.y-b.a.y)/L, ny=(e.x-b.a.x)/L;
        for(const [k,c,al] of [[1.5,b.c,.28],[.9,b.c,.6],[.42,'#fff',1]]){ const n=w*k*.22, f=w*k; cx.globalAlpha=al; cx.fillStyle=c; cx.shadowColor=b.c; cx.shadowBlur=26;
          cx.beginPath(); cx.moveTo(b.a.x+nx*n,b.a.y+ny*n); cx.lineTo(e.x+nx*f,e.y+ny*f); cx.lineTo(e.x-nx*f,e.y-ny*f); cx.lineTo(b.a.x-nx*n,b.a.y-ny*n); cx.fill();
          cx.beginPath(); for(let q=0;q<26;q++){ const rr=f*(q%2?R(.7,1):R(1.5,2.9)), an=q/26*Math.PI*2; cx.lineTo(e.x+Math.cos(an)*rr,e.y+Math.sin(an)*rr); } cx.fill(); }
        cx.shadowBlur=0; cx.globalAlpha=1; } }
    for(const b of bolts){ b.life+=dt; if(b.life<0||b.life>b.max) continue; cx.globalAlpha=1-b.life/b.max; const z=zig(b.a,b.b,34); line(z,8,b.c); line(z,2.5,'#fff'); }
    for(const r of rings){ r.life+=dt; if(r.life<0||r.life>r.max) continue; const t=r.life/r.max; cx.globalAlpha=1-t; cx.strokeStyle=r.c; cx.lineWidth=12*(1-t)+1; cx.beginPath();
      if(r.hex) for(let k=0;k<=6;k++) cx.lineTo(r.x+Math.cos(k*Math.PI/3)*r.r*(.5+t*.5),r.y+Math.sin(k*Math.PI/3)*r.r*(.5+t*.5)); else cx.arc(r.x,r.y,r.r*(1-(1-t)**3),0,7); cx.stroke(); }
    for(const p of parts){ p.life+=dt; const t=p.life/p.max; if(t>=1) continue; p.x+=p.vx*dt; p.y+=p.vy*dt; if(!p.nog){ p.vx*=.95; p.vy=p.vy*.95+(p.kind==='ember'?-420:p.kind==='spark'?0:520)*dt; } p.a+=p.spin*dt; cx.globalAlpha=1-t; cx.fillStyle=cx.strokeStyle=p.c; const r=p.r*(1-t*.5);
      if(p.kind==='spark'){ cx.lineWidth=r*.6; cx.beginPath(); cx.moveTo(p.x,p.y); cx.lineTo(p.x-p.vx*.06,p.y-p.vy*.06); cx.stroke(); }
      else if(p.kind==='shard'){ cx.save(); cx.translate(p.x,p.y); cx.rotate(p.a); cx.beginPath(); cx.moveTo(0,-r*2.2); cx.lineTo(r*.8,0); cx.lineTo(0,r*2.2); cx.lineTo(-r*.8,0); cx.fill(); cx.restore(); }
      else { if(p.kind==='smoke') cx.globalAlpha*=.35; cx.beginPath(); cx.arc(p.x,p.y,r,0,7); cx.fill(); } }
    cx.globalAlpha=1; const live=o=>o.life<o.max; parts=parts.filter(live); beams=beams.filter(live); bolts=bolts.filter(live); rings=rings.filter(live);
    if(parts.length||beams.length||bolts.length||rings.length) raf=requestAnimationFrame(tick); else { raf=0; cx.clearRect(0,0,W,H); }
  }
  function kick(el,cls){ el.classList.remove('shake','quake','on'); void el.offsetWidth; el.classList.add(cls); }
  return {at,burst,slash,beam,charge,guard,shake:big=>kick(stage,big?'quake':'shake'),
    flash(c){ const f=document.getElementById('flash'); f.style.setProperty('--glow',c); kick(f,'on'); },
    clear(){ parts=[];beams=[];bolts=[];rings=[]; }};
})();
