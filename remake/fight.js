// 即時格鬥引擎：純計算、不碰畫面。每秒固定 60 步；畫面與音效讀取 events。
// 座標：x 左右（0 為場地中央）、y 離水面高度（往上為正）。
const ARENA=470, GAP=150;
// su 起手、ac 判定、re 收招（影格）；dmg 為基礎傷害倍率；gd 削減防禦值
const MOVES={
  l1:{su:5,ac:4,re:10,dmg:.2,reach:228,hs:19,push:5,mtr:.17,gd:9,lunge:3,next:'l2'},
  l2:{su:5,ac:4,re:12,dmg:.21,reach:235,hs:20,push:5,mtr:.17,gd:9,lunge:4,next:'l3'},
  l3:{su:8,ac:5,re:19,dmg:.3,reach:245,hs:26,push:13,mtr:.22,gd:16,lunge:5,big:true},
  hv:{su:15,ac:6,re:22,dmg:.52,reach:262,hs:30,push:7,mtr:.32,gd:34,lunge:6,launch:14,big:true},
  air:{su:6,ac:14,re:6,dmg:.29,reach:222,hs:22,push:7,mtr:.2,gd:16,lunge:0},
};
const ULT={su:8,every:7,hits:6,dmg:.25,end:72,top:130};
class Fight{
  constructor(a,b,rng=Math.random){
    this.rng=rng; this.time=99*60; this.t=0; this.stop=0; this.freeze=0; this.over=false; this.winner=null; this.events=[]; this.first=false;
    this.f=[a,b].map((c,i)=>({c,i,hp:c.hp,max:c.hp,x:i?170:-170,y:0,vx:0,vy:0,dir:i?-1:1,s:'idle',st:0,mv:null,m:0,gh:100,
      hold:{left:false,right:false,guard:false},buf:{l:0,h:0,u:0,j:0,d:0},dashDir:1,stun:0,inv:0,combo:0,best:0,jg:0,burn:0,weak:0,hit:false,con:0,ai:{cd:20}}));
  }
  ev(t,o={}){ this.events.push({t,...o}); }
  press(i,k,dir){ const f=this.f[i]; f.buf[k]=9; if(k==='d') f.dashDir=dir; }
  set(f,s){ f.s=s; f.st=0; }
  gain(f,v){ f.m=Math.min(3,f.m+v*(f.c.passive==='energy_plus'?1.3:1)); }
  heal(f,v){ if(f.hp>0) f.hp=Math.min(f.max,f.hp+v); }
  step(){
    if(this.stop>0){ this.stop--; return; }
    if(this.freeze>0){ this.freeze--; return; }
    this.t++; if(!this.over) this.time--;
    for(const f of this.f) this.upd(f,this.f[1-f.i]);
    const [a,b]=this.f, d=b.x-a.x, gap=GAP;
    if(Math.abs(d)<gap&&Math.abs(a.y-b.y)<190&&a.s!=='down'&&b.s!=='down'){ const p=(gap-Math.abs(d))/2*(d>=0?1:-1)*.5; a.x-=p; b.x+=p; }
    for(const f of this.f) f.x=Math.max(-ARENA,Math.min(ARENA,f.x));
    for(const f of this.f) this.strike(f,this.f[1-f.i]);
    if(!this.over){
      const ka=a.hp<=0, kb=b.hp<=0;
      if(ka||kb||this.time<=0){ this.over=true; this.timeUp=!(ka||kb);
        const pa=a.hp/a.max, pb=b.hp/b.max; this.winner=ka&&kb?null:ka?1:kb?0:Math.abs(pa-pb)<.001?null:pa>pb?0:1;
        for(const f of this.f){ f.hp=Math.max(0,f.hp); f.hold={left:false,right:false,guard:false}; if(f.hp<=0){ this.set(f,'air'); f.vy=Math.max(f.vy,11); f.vx=-f.dir*7; } }
        this.ev('over'); }
    }
  }
  free(f){ return f.s==='idle'||f.s==='walk'||f.s==='guard'; }
  upd(f,o){
    f.st++; if(f.inv>0) f.inv--; if(f.weak>0) f.weak--;
    if(f.burn>0&&!this.over){ f.burn--; if(f.burn%45===0){ f.hp=Math.max(1,f.hp-3); this.ev('tick',{i:f.i,n:3}); } }
    if(f.c.passive==='regen'&&this.t%180===0&&!this.over) this.heal(f,2);
    if(f.gh<100&&f.s!=='block') f.gh=Math.min(100,f.gh+.28);
    if(this.free(f)){ f.dir=o.x>=f.x?1:-1; f.jg=0; if(f.combo){ f.combo=0; } }
    const B=f.buf;
    if(this.free(f)&&!this.over){
      if(B.u&&f.m>=3) this.ult(f);
      else if(B.h) this.atk(f,'hv');
      else if(B.l) this.atk(f,'l1');
      else if(B.j){ B.j=0; this.set(f,'jump'); f.vy=16; f.vx=(f.hold.right-f.hold.left)*5.4*f.c.spd; f.air=false; this.ev('jump',{i:f.i}); }
      else if(B.d){ B.d=0; this.set(f,'dash'); f.vx=f.dashDir*12.5*f.c.spd; this.ev('dash',{i:f.i}); }
      else if(f.hold.guard){ if(f.s!=='guard') this.set(f,'guard'); f.vx=0; }
      else { const w=f.hold.right-f.hold.left; f.vx=w*4.3*f.c.spd*(w===f.dir?1:.82); const s=w?'walk':'idle'; if(f.s!==s) this.set(f,s); }
    } else if(this.free(f)){ f.vx=0; if(f.s!=='idle') this.set(f,'idle'); }
    if(f.s==='jump'){ if((B.l||B.h)&&!f.air&&!this.over){ B.l=B.h=0; f.s='atk'; f.st=0; f.mv='air'; f.hit=false; f.con=0; f.air=true; this.ev('swing',{i:f.i,mv:'air'}); } }
    if(f.s==='atk'){ const m=MOVES[f.mv];
      if(f.mv!=='air'){ f.vx=f.st<=m.su+m.ac?f.dir*m.lunge:f.vx*.7;
        if(f.con&&f.st>m.su+1&&!this.over){ // 命中後可接招
          if(B.u&&f.m>=3) this.ult(f);
          else if(B.h&&f.mv[0]==='l') this.atk(f,'hv');
          else if(B.l&&m.next) this.atk(f,m.next);
          else if(B.j&&f.mv==='hv'&&f.con===2){ B.j=0; this.set(f,'jump'); f.vy=17; f.vx=f.dir*5; f.air=false; this.ev('jump',{i:f.i}); } } }
      if(f.s==='atk'&&f.st>m.su+m.ac+m.re) f.y>0?this.set(f,'jump'):this.set(f,'idle'); }
    else if(f.s==='ult'){ f.vx=0; if(f.st>ULT.end) this.set(f,'idle'); }
    else if(f.s==='dash'){ f.vx*=.95; if(f.st>15) this.set(f,'idle'); }
    else if(f.s==='block'||f.s==='hit'||f.s==='break'){ f.vx*=.84; if(f.st>=f.stun) this.set(f,'idle'); }
    else if(f.s==='down'){ f.vx*=.8; if(f.st>28&&f.hp>0){ this.set(f,'idle'); f.inv=22; } }
    f.x+=f.vx;
    if(f.y>0||f.vy>0){ f.y+=f.vy; f.vy-=.78; if(f.y<=0){ f.y=0; f.vy=0; this.ev('land',{i:f.i,big:f.s==='air'});
      if(f.s==='air'){ this.set(f,'down'); f.combo=0; } else if(f.s==='jump'||(f.s==='atk'&&f.mv==='air')){ f.vx=0; this.set(f,'idle'); } } }
    for(const k in B) if(B[k]>0) B[k]--;
  }
  atk(f,mv){ f.buf.l=f.buf.h=0; this.set(f,'atk'); f.mv=mv; f.hit=false; f.con=0; this.ev('swing',{i:f.i,mv}); }
  ult(f){ f.buf.u=0; f.m=0; f.y=0; f.vy=0; this.set(f,'ult'); f.hit=false; this.freeze=58; this.ev('ult',{i:f.i}); }
  strike(f,o){
    if(this.over) return;
    if(f.s==='atk'){ const m=MOVES[f.mv]; if(f.hit||f.st<=m.su||f.st>m.su+m.ac) return;
      const d=(o.x-f.x)*f.dir; if(d<-30||d>m.reach||Math.abs(o.y-f.y)>185||o.inv>0||o.s==='down') return;
      f.hit=true; this.land(f,o,m,false,false);
    } else if(f.s==='ult'){ const k=f.st-ULT.su; if(k<0||k%ULT.every||k/ULT.every>=ULT.hits) return;
      if((o.x-f.x)*f.dir<0||o.y>ULT.top||o.inv>0||o.s==='down') return;
      const last=k/ULT.every===ULT.hits-1; this.land(f,o,{dmg:ULT.dmg,hs:16,push:3,mtr:0,gd:10,launch:last?13:0,big:last},true,last); }
  }
  land(f,o,m,ult,last){
    const P=f.c.passive,Q=o.c.passive,at={i:o.i,x:o.x-o.dir*-40*.9,y:o.y+165};
    if(!ult&&o.s!=='hit'&&o.s!=='air'&&((Q==='dodge'&&this.rng()<(o.c.id==='jinyi'?.10:.12))||(Q==='miss_aura'&&this.rng()<.14))){ this.ev('miss',at); return; }
    const blocked=(o.s==='guard'||o.s==='block')&&o.y<=0;
    let d=(f.c.atk*(.95+this.rng()*.1)-o.c.def*.45)*m.dmg*elementAdvantage(f.c.element,o.c.element);
    if(P==='low_hp_atk'&&f.hp<f.max*.3) d*=1.25;
    if(P==='full_hp_slayer'&&o.hp>o.max*.8) d*=1.2;
    if(P==='heavy_hit'&&m===MOVES.hv) d*=1.2;
    if(ult&&P==='ult_plus') d*=1.15; if(ult&&Q==='ult_resist') d*=.75;
    if(!ult&&Q==='armor') d*=.88; if(f.weak>0) d*=.75;
    let extra=''; const counter=!blocked&&!ult&&(o.s==='atk'||o.s==='dash')&&o.y<=0;
    if(blocked){ d*=1-(ult?.3:.6)-(Q==='guard_plus'?.1:0);
      o.gh-=m.gd*(Q==='guard_plus'?.6:1); if(Q==='guard_heal') this.heal(o,3); this.gain(o,.1); this.gain(f,m.mtr*.5); f.con=1;
      const br=o.gh<=0; if(br){ o.gh=100; this.set(o,'break'); o.stun=58; } else { this.set(o,'block'); o.stun=ult?10:Math.round(m.hs*.6); }
      o.vx=f.dir*m.push*1.1; this.ev('block',{...at,br,ult});
    } else {
      o.combo++; if(o.combo===1) o.comboDmg=0; f.best=Math.max(f.best,o.combo);
      d*=Math.max(.4,1-.08*(o.combo-1)); if(counter){ d*=1.3; extra='反擊'; }
      if(!this.first){ this.first=true; extra='首擊'; }
      if(P==='first_strike'&&!f.fs){ f.fs=true; d*=1.5; }
      if(P==='combo'&&m.mtr===.17&&this.rng()<.25) d*=1.4;
      if(m===MOVES.hv){ if(P==='burn') o.burn=181; if(P==='weaken') o.weak=240; }
      f.con=2; this.gain(f,m.mtr); this.gain(o,ult?.05:.13);
      const up=m.launch||o.y>0||o.s==='air';
      if(up){ o.jg++; this.set(o,'air'); o.y=Math.max(o.y,1); o.vy=m.launch?m.launch:8; o.vx=f.dir*(m.push*.55+1); if(o.jg>5) o.inv=60; }
      else { this.set(o,'hit'); o.stun=m.hs+(counter?6:0); o.vx=f.dir*m.push; }
      if(!ult&&Q==='reflect') { const r=Math.max(1,Math.round(d*.15)); f.hp=Math.max(1,f.hp-r); this.ev('tick',{i:f.i,n:r}); }
    }
    d=Math.max(1,Math.round(d)); o.hp-=d; o.comboDmg=(o.comboDmg||0)+d;
    if(Math.abs(o.x)>=ARENA-2&&!ult) f.vx=-f.dir*m.push;
    this.stop=ult?(last?12:2):blocked?4:m.launch?11:m.big?8:5;
    if(!blocked) this.ev('hit',{...at,n:d,by:f.i,combo:o.combo,extra,ult,big:!!m.big,el:f.c.element,color:f.c.color,last});
  }
}
// 電腦：react 反應影格、block 防守率、agg 進攻欲望、combo 接招率、ult 放必殺意願
const AI={easy:{react:40,block:.1,agg:.26,combo:.25,ult:.25},normal:{react:18,block:.42,agg:.56,combo:.65,ult:.6},hard:{react:12,block:.6,agg:.7,combo:.9,ult:1}};
function think(g,i,level){
  const f=g.f[i],o=g.f[1-i],L=AI[level],A=f.ai,r=g.rng,d=Math.abs(o.x-f.x),to=o.x>f.x?'right':'left',back=to==='left'?'right':'left';
  if(g.over||g.stop||g.freeze) return;
  const threat=(o.s==='atk'&&d<310&&o.st<=MOVES[o.mv].su+MOVES[o.mv].ac+4)||(o.s==='ult'&&o.st<ULT.su+ULT.every*ULT.hits);
  if(threat){ if(!A.seen){ A.seen=g.t; A.will=r()<L.block+(o.s==='ult'?.15:0); } if(A.will&&g.t-A.seen>=L.react/2){ f.hold={left:false,right:false,guard:true}; A.cd=Math.max(A.cd,6); return; } }
  else A.seen=0;
  if(f.s==='atk'&&f.con){ if(A.move!==f.st+f.mv&&!A.dec){ A.dec=true; if(r()<L.combo){ if(f.m>=3&&f.con===2&&r()<L.ult*.7) g.press(i,'u'); else if(f.mv==='hv'){ if(f.con===2&&r()<.5) g.press(i,'j'); } else if(f.mv==='l3'||r()<.25) g.press(i,'h'); else g.press(i,'l'); } } if(f.st<=2) A.dec=false; return; }
  A.dec=false;
  if(f.s==='jump'&&d<230&&Math.abs(o.y-f.y)<170&&f.vy<6&&r()<L.agg*.25) g.press(i,'l');
  if(--A.cd>0) return;
  A.cd=Math.round(L.react*(.6+r())); f.hold={left:false,right:false,guard:false};
  if(f.m>=3&&o.y<50&&o.s!=='down'&&r()<L.ult*(o.s==='guard'?.1:.3)){ g.press(i,'u'); return; }
  if(o.s==='down'){ if(r()<.5) f.hold[back]=true; return; }
  const q=r();
  if(d>255){ if(q<L.agg){ f.hold[to]=true; if(d>360&&r()<.22) g.press(i,'d',to==='right'?1:-1); else if(r()<.1) g.press(i,'j'); } else if(q<L.agg+.12) f.hold[back]=true; }
  else if(q<L.agg){ g.press(i,r()<(o.s==='guard'?.5:.24)?'h':'l'); }
  else if(r()<.4) f.hold.guard=r()<L.block+.2; else if(r()<.55) f.hold[back]=true; else if(r()<.3) g.press(i,'j');
}
