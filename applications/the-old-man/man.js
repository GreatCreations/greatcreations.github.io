// The live old man. One body (man.bin), posed, simulated and drawn every frame. Nothing here is a film.
const {sin,cos,max,min,abs,PI,sqrt,exp,atan2,hypot,floor,sign}=Math,TAU=2*PI
const V=(x,y,z)=>[x,y,z],add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],sub=(a,b)=>add(a,b,-1),mul=(a,k)=>[a[0]*k,a[1]*k,a[2]*k],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],len=a=>sqrt(a[0]*a[0]+a[1]*a[1]+a[2]*a[2]),nor=a=>mul(a,1/max(len(a),1e-9)),mix=(a,b,k)=>a.length===3?[a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k,a[2]+(b[2]-a[2])*k]:a.map((v,i)=>v+(b[i]-v)*k),lerp=(a,b,k)=>a+(b-a)*k
const clamp=(x,a=0,b=1)=>min(b,max(a,x)),sst=x=>{x=clamp(x);return x*x*(3-2*x)},pulse=(t,a,b,r=.12)=>sst((t-a)/r)*(1-sst((t-b)/r))
// ---- 4x4, row major, like the sculptor's own
const I=()=>[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],T4=v=>[1,0,0,v[0],0,1,0,v[1],0,0,1,v[2],0,0,0,1]
const mm=(...a)=>a.reduce((A,B)=>{const o=new Array(16);for(let i=0;i<4;i++)for(let j=0;j<4;j++)o[i*4+j]=A[i*4]*B[j]+A[i*4+1]*B[4+j]+A[i*4+2]*B[8+j]+A[i*4+3]*B[12+j];return o})
const rot=(x,a)=>{const c=cos(a),s=sin(a),m=I(),[i,j]={x:[1,2],y:[2,0],z:[0,1]}[x];m[i*5]=m[j*5]=c;m[i*4+j]=-s;m[j*4+i]=s;return m}
const about=(p,m)=>mm(T4(p),m,T4(mul(p,-1))),ap=(m,p)=>[0,4,8].map(i=>m[i]*p[0]+m[i+1]*p[1]+m[i+2]*p[2]+m[i+3]),dir=(m,p)=>[0,4,8].map(i=>m[i]*p[0]+m[i+1]*p[1]+m[i+2]*p[2])
const only=m=>{const o=m.slice();o[3]=o[7]=o[11]=0;return o}
function minrot(u,v){u=nor(u);v=nor(v);const w=cross(u,v),c=dot(u,v),K=[0,-w[2],w[1],0,w[2],0,-w[0],0,-w[1],w[0],0,0,0,0,0,0],Q=mm(K,K),k=1/(1+max(c,-.999));return I().map((x,i)=>x+K[i]+Q[i]*k)}
const seg=(base,a0,b0,a1,b1)=>{const R=only(base);return mm(T4(a1),minrot(ap(R,sub(b0,a0)),sub(b1,a1)),R,T4(mul(a0,-1)))}
function bend(a,b,l1,l2,pole){let d=sub(b,a),L=len(d),L2=min(L,(l1+l2)*.995);d=mul(d,1/max(L,1e-6));b=add(a,d,L2);const x=(l1*l1-l2*l2+L2*L2)/(2*L2),h=sqrt(max(0,l1*l1-x*x)),p=nor(add(pole,d,-dot(pole,d)));return[add(add(a,d,x),p,h),b]}
// ---- his measurements
const H=V(0,-.02,1.5),E0=V(.125,-.262,.05),CT=V(-.485,-.5,.985),MC=V(.52,-.6,1.2),RW=V(-.47,-.36,.93),LW=V(.5,-.44,1.13),SHR=V(-.25,0,1.12),ELR=V(-.5,0,.86),SHL=V(.25,0,1.12),ELL=V(.53,-.1,.88),HIP=V(.14,.03,.54),ANK=V(.255,-.03,.2),KNEE=add(mul(add(HIP,ANK),.5),V(.02,-.02,0)),S3=(v,q)=>V(v[0]*q,v[1],v[2])
const D={yaw:0,roll:0,hz:0,hx:0,lean:0,side:0,hy:0,hp:0,hr:0,R:CT,Rx:0,Ry:0,L:MC,Lx:0,Ly:0,blink:0,gx:0,gz:0,hatr:0,brow:0,mous:0}
function solve(p,root,feet){
  const m={},pel=mm(root,T4(V(p.hx,0,-p.hz))),chest=mm(pel,about(V(0,0,.72),mm(rot('x',p.lean),rot('y',p.side)))),head=mm(chest,about(V(0,0,1.27),mm(rot('z',p.hy),rot('x',p.hp),rot('y',p.hr)))),R=only(root)
  Object.assign(m,{pel,chest,head,root})
  for(const[k,c0,sh,el,wr,pole]of[['R',CT,SHR,ELR,RW,V(-.8,.35,-.7)],['L',MC,SHL,ELL,LW,V(.8,.35,-.7)]]){
    let h=mm(root,T4(p[k]),rot('x',p[k+'x']),rot('y',p[k+'y']),T4(mul(c0,-1)));const A=ap(chest,sh),w=ap(h,wr),[E,w2]=bend(A,w,len(sub(el,sh)),len(sub(wr,el)),ap(R,pole));h=mm(T4(sub(w2,w)),h);m['h'+k]=h;m['u'+k]=seg(chest,sh,el,A,E);m['l'+k]=seg(m['u'+k],el,wr,E,w2)}
  const l=len(sub(KNEE,HIP))*1.06
  for(const[k,q]of[['R',-1],['L',1]]){let f=feet[k],w=ap(f,S3(ANK,q));const A=ap(pel,S3(HIP,q)),[K,w2]=bend(A,w,l,l,ap(R,V(q*.45,-1,.1)));if(p.free){f=mm(T4(sub(w2,w)),f);w=w2}m['f'+k]=f;m['t'+k]=seg(pel,S3(HIP,q),S3(KNEE,q),A,K);m['s'+k]=seg(m['t'+k],S3(KNEE,q),S3(ANK,q),K,w)}
  return m}
const THINGS={mug:{hand:'hL',mid:MC,axis:V(0,0,1),long:.088,thick:.072,rest:PI/2,turn:PI,v:V(.45,-.5,.5),w:3.6},cane:{hand:'hR',mid:V(-.575,-.545,.56),axis:V(.13,.08,1),long:.57,thick:.035,rest:-PI/2,turn:TAU,rod:1,v:V(-.5,-.6,.35),w:-1.5}}
// ---- how he carries himself
function still(t){const f=TAU*t/5,b=sin(TAU*t/3.125);return{hy:.30*sin(f)+.10*sin(f*.4),hp:-.10+.04*sin(2*f),hr:.07*sin(f+.6),lean:.04+.018*b,side:.03*sin(f),gx:.25*sin(f+.5),gz:-.08,hz:.012+.008*b,L:add(MC,V(-.03*sin(f),0,-.10+.02*b)),brow:.014*max(0,sin(2*f)),mous:.05*sin(3*f)}}
function walking(ph,d){const f=TAU*(ph+.5),s=sin(f),c=cos(f+PI);return{lean:.20+.03*sin(2*f),roll:.055*s,hz:.032+.020*cos(2*f),hx:.03*s,side:-.07*s,hp:-.10+.05*sin(2*f+.6),hr:.06*s,hy:-.38*d,R:add(CT,V(0,.05-.13*c,.05+.05*max(0,s))),Rx:.28*c,L:V(.44,-.42-.08*cos(f),.98+.02*sin(2*f)),mous:.05*sin(2*f),hatr:.03*sin(f+1)}}
export const kit={V,add,sub,mul,dot,cross,len,nor,mix,lerp,clamp,sst,mm,T4,rot,ap,dir,about,only,H,MC,CT,ANK,S3}
// ---------------------------------------------------------------- the person
export class Man{
  constructor(world){this.w=world;this.t=0;this.x=-.15;this.z=world.ground(this.x);this.on='logo';this.yaw=0;this.yawT=0;this.v=0;this.vT=0;this.ph=0;this.p={...D};this.walk=0;this.air=null;this.queue=[];this.act=null
    this.hz=0;this.hzv=0;this.bendT=0;this.hat=0;this.hatv=0;this.vz=0;this.pvz=0;this.shake=0;this.nextBlink=2;this.blinkT=-9;this.skin=null;this.tilt=0
    this.feet={};for(const k of'RL')this.feet[k]={x:this.x,yaw:0,lift:0,pitch:0,sw:null};this.rope=null;this.step(1/60)}
  do(...a){this.queue.push(...a);return this}
  now(...a){if(!this.air){this.queue=[];this.act=null;this.vT=0}else this.queue=[];return this.do(...a)}
  slope(x){return this.on==='logo'?atan2(this.w.ground(x-.12)-this.w.ground(x+.12),.24):0}
  g(x){return this.on==='logo'?this.w.ground(x):this.w.floor()}
  frame(x,z,k){return mm(T4(V(x,0,z)),rot('y',this.slope(x)*k))}
  think(dt){
    if(!this.act&&this.queue.length){const[n,a]=this.queue.shift();this.act={n,a,t:0}}
    const c=this.act;if(!c)return;c.t+=dt
    if(c.n==='wait'){if(c.t>c.a)this.act=null}
    else if(c.n==='walk'){const to=typeof c.a==='function'?c.a(this.w):c.a,e=to-this.x,d=sign(e);if(c.d===undefined)c.d=d;this.yawT=1.08*c.d;const face=this.yaw*c.d>.45
      this.vT=face?c.d*min(1.08,.25+abs(e)*2.2):0;if(e*c.d<.03){this.vT=0;this.act=null;if(!['jump','walk','pick'].includes(this.queue[0]?.[0]))this.yawT=0}}
    else if(c.n==='face'){this.yawT=c.a;this.act=null}
    else if(c.n==='jump'||c.n==='home'){const to=typeof c.a==='function'?c.a(this.w):c.a;this.vT=0;this.yawT=.85*sign(to-this.x)
      if(c.t>.95&&abs(this.v)<.05){const G=8.6,top=c.n==='home',z1=top?this.w.ground(to):this.w.floor(),up=.75+max(0,z1-this.z),vz=sqrt(2*G*up),T=(vz+sqrt(vz*vz+2*G*(this.z-z1)))/G;this.air={t:0,T,G,x0:this.x,vx:(to-this.x)/T,z0:this.z,vz,yaw:this.yaw,to:top?'logo':'floor',x1:to};this.act=null;this.on='air';this.hzv=-1.2}}
    else if(c.n==='pick'){this.vT=0;const side=c.a==='cane'?1.08:-1.08;this.yawT=side;if(abs(this.yaw-side)>.15)c.t=0;const L=this.lost?.[c.a];if(c.t>.62&&L&&!L.grab)L.grab=.001;if(c.t>1.75){this.act=null;if(!['jump','home','walk','pick'].includes(this.queue[0]?.[0]))this.yawT=0}}
    else if(c.n==='skin'){this.skinTo=c.a;this.act=null}
    else this.act=null}
  step(dt){
    this.t+=dt;const t=this.t;this.think(dt);let T={...D,...still(t)};const z0=this.z
    this.yaw+=clamp((this.yawT-this.yaw)*min(1,dt*7),-dt*4.2,dt*4.2);this.v+=clamp(this.vT-this.v,-dt*3.2,dt*2.4)
    const A=this.air,ready=this.act?.n==='jump'||this.act?.n==='home'?sst(this.act.t/.75):0
    if(A){A.t+=dt;const k=A.t;this.x=A.x0+A.vx*k;this.z=A.z0+A.vz*k-.5*A.G*k*k
      if(k>=A.T){this.air=null;this.on=A.to;this.x=A.x1;this.z=this.g(this.x);this.yawT=0;this.hzv=3.9;this.shake=1;this.v=0;this.tilt=0;for(const q of'RL')Object.assign(this.feet[q],{x:this.x,yaw:this.yaw,lift:0,pitch:0,sw:null})}}
    else{this.x+=this.v*dt;this.z+=(this.g(this.x)-this.z)*min(1,dt*30);this.tilt+=(this.slope(this.x)*.62-this.tilt)*min(1,dt*9)}
    if(A)this.tilt+=(0-this.tilt)*min(1,dt*3)
    // feet: each one is planted on the real surface and stays there until it steps
    const F=this.feet,gaitT=.74,mv=abs(this.v)>.06||abs(this.vT)>.06,off=abs(F.R.x-this.x)>.03||abs(F.L.x-this.x)>.03||abs(F.R.yaw-this.yaw)>.07||abs(F.L.yaw-this.yaw)>.07
    if(!A){const go=mv||off||F.R.sw||F.L.sw;if(go)this.ph=(this.ph+dt/gaitT)%1;else this.ph=0
      for(const[k,at]of[['R',0],['L',.5]]){const f=F[k],u=((this.ph-at+1)%1)/.42
        if(u<1&&go){if(!f.sw&&u<.5&&(mv||abs(f.x-this.x)>.02||abs(f.yaw-this.yaw)>.04))f.sw={x:f.x,yaw:f.yaw,u0:u}
          if(f.sw){const e=sst((u-f.sw.u0)/(1-f.sw.u0)),left=(1-u)*.42*gaitT,tx=this.x+this.v*(left+gaitT*.29);f.x=lerp(f.sw.x,tx,e);f.yaw=lerp(f.sw.yaw,this.yaw,e);f.lift=.095*sin(PI*clamp(u));f.pitch=.42*sin(PI*clamp(u*1.15))*(1-u)*2*min(1,abs(this.v)*2)-.20*pulse(u,.72,.9,.2)*min(1,abs(this.v))}}
        else if(f.sw){f.sw=null;f.lift=0;f.pitch=0}else if(!mv)f.pitch*=exp(-dt*12)}}
    this.walk+=((mv?1:0)-this.walk)*min(1,dt*7)
    const d=sign(this.yaw)||1,W={...D,...walking(this.ph,d)},w=this.walk;for(const k in T)T[k]=Array.isArray(T[k])?mix(T[k],W[k],w):lerp(T[k],W[k],w)
    // gathering himself for the jump, the air, and what the landing does to him
    if(ready){const r=ready*(this.act.t>.8?1-sst((this.act.t-.8)/.15)*.4:1);T.lean+=.34*r;T.hp-=.30*r;T.R=mix(T.R,add(CT,V(-.10,.26,-.02)),r);T.Rx+=.5*r;T.L=mix(T.L,add(MC,V(.10,.30,-.12)),r);T.brow+=.04*r;T.hy*=1-r;T.gz-=.25*r;this.hzT=.17*r}
    else this.hzT=this.bendT
    if(A){const k=A.t,a=sst(k/.25),fl=sst((k-.55)/.4),s=sin(k*13),c=cos(k*13);T.lean=lerp(T.lean,.10-.16*fl,a);T.hp=lerp(T.hp,-.10+.38*fl,a);T.hy=lerp(T.hy,0,a);T.R=mix(T.R,add(CT,V(-.12,-.02+.06*s*fl,.34+.10*c*fl)),a);T.Ry=.55*a;T.L=mix(T.L,add(MC,V(.10,.05+.06*c*fl,.26+.09*s*fl)),a);T.Ly=.35*a;T.brow=.055*a;T.mous=.35*fl*(1+.3*s);T.side=.07*s*fl;T.roll=.05*c*fl;T.gz=.25*fl;this.yawT=A.yaw*.55
      const land=sst((k-A.T+.28)/.25);for(const[q,g]of[['R',0],['L',PI]]){const f=F[q],u=k*12+g;f.x=this.x;f.yaw=this.yaw;f.air=V(0,(-.13*cos(u)*fl-.05)*a*(1-land),(.05+.07*max(0,sin(u))*fl)*a*(1-land)-.02*land);f.pitch=(.55*(1-fl)+(.25*sin(u)-.1)*fl)*a*(1-land)-.12*land}}
    else for(const k of'RL')F[k].air=null
    for(const n in this.lost){const c=this.lost[n],e=sst(c.t/.9)*.85*(A||ready?.3:1),d=n==='mug'?1:-1,a=n==='mug'?'L':'R';T[a]=mix(T[a],V(.47*d,-.30-.06*d*(this.walk?sin(TAU*this.ph):0),.84),e)
      if(c.t>.12&&c.t<2.6){const k=pulse(c.t,.15,2.2,.3);T.hp+=.30*k;T.hy=lerp(T.hy,.25*d,k);T.gz+=.3*k;T.brow+=.05*k;T.lean+=.08*k}}
    if(this.act?.n==='pick'){const u=this.act.t,k=sst(u/.6)*(1-sst((u-.95)/.7)),a=this.act.a==='mug'?'L':'R';T.lean=lerp(T.lean,1.02,k);T.hp=lerp(T.hp,-.05,k);T.hy*=1-k;T.gz+=.3*k;T.side*=1-k;this.bendT=.25*k;T[a]=mix(T[a],V(a==='L'?.44:-.44,-.62,.13),k);if(a==='R')T.Rx=lerp(T.Rx,-1.45,k);const b=a==='L'?'R':'L';if(this.lost?.[b==='R'?'cane':'mug'])T[b]=mix(T[b],V(b==='R'?-.44:.44,-.2,.6),k)}else this.bendT=0
    if(this.shake>.01){this.shake*=exp(-dt*1.9);const s=this.shake,q=sin(t*15)*s;T.side+=.11*q;T.roll+=.06*q;T.hr+=.14*sin(t*15-.8)*s;T.brow+=.05*s;T.mous+=.3*q;T.lean+=.22*s;T.L=add(T.L,V(.10*s,-.06*s,.10*s+.05*q));T.R=add(T.R,V(-.08*s,-.05*s,.04*s));T.Ly+=.4*q}
    const r=1-exp(-dt*(A||this.shake>.2?20:13));for(const k in T)this.p[k]=Array.isArray(T[k])?mix(this.p[k],T[k],r):lerp(this.p[k],T[k],r)
    this.hzv+=((this.hzT-this.hz)*210-this.hzv*15)*dt;this.hz=clamp(this.hz+this.hzv*dt,-.02,.31);if(this.hz>=.31)this.hzv=min(0,this.hzv)
    if(t>this.nextBlink){this.blinkT=t;this.nextBlink=t+1.6+3.4*abs(sin(t*91.7))}
    const bl=exp(-(((t-this.blinkT-.09)/.055)**2));const p={...this.p};p.hz+=this.hz;p.blink=max(bl,this.shake>.75?.9:0)
    const root=mm(T4(V(this.x,0,this.z)),rot('y',this.tilt),rot('z',this.yaw),rot('y',p.roll)),feet={}
    for(const[k,q]of[['R',-1],['L',1]]){const f=F[k],pit=about(S3(ANK,q),rot('x',f.pitch));feet[k]=f.air?mm(T4(V(this.x,0,this.z)),rot('y',this.tilt),rot('z',f.yaw),T4(f.air),pit):mm(this.frame(f.x,this.g(f.x),1),rot('z',f.yaw),T4(V(0,0,f.lift)),pit)}
    this.free?.limbs(p,feet,dt)
    const m=this.m=solve(p,root,feet)
    // the hat only rests on him: it flies when he drops and comes back when he lands
    const hz=m.head[11],hv=dt?(hz-(this.hz0??hz))/dt:0,ha=(hv-(this.hv0??hv))/max(dt,1e-4);this.hz0=hz;this.hv0=hv;this.hatv+=(-9-clamp(ha,-40,40)+(hv<-2?(-hv-2)*2.4:0)-this.hatv*3.2)*dt;this.hat+=this.hatv*dt;if(this.hat<0){this.hat=0;this.hatv=this.hatv<-1.2?-this.hatv*.28:0}if(this.hat>.62){this.hat=.62;this.hatv=min(0,this.hatv)}
    const b=m,hr=p.hatr+.30*this.hat*sin(t*9);b.hat=mm(m.head,T4(V(0,0,this.hat)),about(add(H,V(0,.03,.3)),rot('y',hr)));b.mug=m.hL;b.cane=m.hR;this.fall(dt);for(const n in this.lost)b[n]=T4(V(0,0,1e4));for(const n of this.off||[])b[n]=T4(V(0,0,1e4)) // what he has taken off
    for(const s of[-1,1]){const c=add(H,S3(E0,s));b['eye'+s]=mm(m.head,about(c,mm(rot('z',p.gx),rot('x',p.gz))));b['lid'+s]=mm(m.head,T4(c),rot('x',-2.15*(1-p.blink)));b['mous'+s]=mm(m.head,about(add(H,V(0,-.38,-.15)),rot('y',-s*p.mous)));b['brow'+s]=mm(m.head,T4(V(0,0,p.brow)))}
    if(this.free){this.free.hat(m,dt);this.free.turn(m);this.free.beard(this,dt)}else this.beard(dt)
    if(this.skinTo){const k=min(1,dt*9);this.skin=this.skin||[1,1,1,0,0];this.skin=this.skin.map((v,i)=>v+(this.skinTo[i]-v)*k)}}
  // ---- what he lets go of falls, tumbles, bounces and ends up lying at the bottom of the screen
  drop(n){const K=THINGS[n],P=this.lost||(this.lost={});if(!K||P[n])return;const h=this.m[K.hand],x=dir(h,K.axis);P[n]={K,p:ap(h,K.mid),v:K.v.slice(),a:0,a0:atan2(x[0],x[2]),w:K.w,R:only(h),t:0}}
  gone(n){this.drop(n);for(let i=0;i<900&&!this.lost[n].still;i++)this.fall(.01)} // dropped a while ago
  // where to stand so his hand comes down on it
  reach(n){let to;return()=>{if(to===undefined){const c=this.lost?.[n];if(!c)return this.x;to=n==='cane'?c.p[0]-.5-.33:c.p[0]+.33}return to}}
  fetch(n){return[['walk',this.reach(n)],['pick',n]]}
  fall(dt){for(const n in this.lost){const c=this.lost[n],K=c.K;c.t+=dt
    if(c.grab){c.still=0;c.grab+=dt/.24;const e=sst(c.grab),h=this.m[K.hand],A=mm(rot('y',c.a),c.R),B=only(h),M=A.map((v,i)=>v+(B[i]-v)*e),x=i=>V(M[i],M[i+4],M[i+8]);let X=nor(x(0)),Z=x(2);Z=nor(add(Z,X,-dot(Z,X)));const Y=cross(Z,X);c.m=mm(T4(mix(c.p,ap(h,K.mid),e)),[X[0],Y[0],Z[0],0,X[1],Y[1],Z[1],0,X[2],Y[2],Z[2],0,0,0,0,1],T4(mul(K.mid,-1)));if(c.grab>=1)delete this.lost[n];continue}
    if(!c.still){const fl=this.w.floor(),h=()=>abs(cos(c.a+c.a0))*K.long+abs(sin(c.a+c.a0))*K.thick;c.v[2]-=8.6*dt;c.p=add(c.p,c.v,dt);c.a+=c.w*dt
      if(c.p[2]<fl+h()){c.p[2]=fl+h();const hard=abs(c.v[2]),o=K.rest-c.a0,rest=o+K.turn*Math.round((c.a+c.w*.12-o)/K.turn);c.v[2]=hard*.36;c.v[0]*=.62;c.v[1]*=.4;if(hard<1.6||K.rod){c.w+=((rest-c.a)*9-c.w)*(K.rod?.35:1);if(hard<1.6)c.v[2]=hard*.2}else c.w*=.55
        if(hard<.35&&abs(rest-c.a)<.03)c.still=1}}
    c.m=mm(T4(c.p),rot('y',c.a),c.R,T4(mul(K.mid,-1)))}}
  alone(n){const m={},far=T4(V(0,0,1e4)),c=this.lost[n];for(const k in this.m)m[k]=far;m[n]=c.m;m.root=T4(V(c.p[0],0,c.p[2]-.35));return{m,path:this.none||=Float32Array.from(this.path,(v,i)=>i<512?i%4===2?1e4:0:v),fine:this.fine}}
  // ---- the very long beard is a real rope: it hangs, drags, slides over the gold edge and flies
  beard(dt){
    const N=34,LEN=3.05,seg=LEN/(N-1),m=this.m,S=[[V(0,-.43,1.10),m.chest],[V(-.01,-.48,.80),m.chest],[V(.02,-.52,.46),m.pel]].map(([p,b])=>ap(b,p)),P0=ap(m.head,add(H,V(0,-.24,-.24)))
    const lead=[P0,...S],ld=[0];for(let i=1;i<4;i++)ld.push(ld[i-1]+len(sub(lead[i],lead[i-1])))
    const guide=s=>{let i=0;while(i<2&&s>ld[i+1])i++;return mix(lead[i],lead[i+1],clamp((s-ld[i])/(ld[i+1]-ld[i])))}
    if(!this.rope){const W=[...lead,...[V(.03,-.60,.17),V(.03,-.76,.055),V(.05,-.93,-.10),V(.11,-1.02,-.38),V(.02,-1.03,-.74),V(-.13,-1.03,-1.10),V(-.06,-1.04,-1.6)].map(v=>add(v,V(this.x,0,this.z)))],wl=[0];for(let i=1;i<W.length;i++)wl.push(wl[i-1]+len(sub(W[i],W[i-1])))
      this.rope=Array.from({length:N},(_,j)=>{const s=j*seg;let i=0;while(i<W.length-2&&s>wl[i+1])i++;const p=mix(W[i],W[i+1],(s-wl[i])/(wl[i+1]-wl[i]));return{p,o:p.slice(),g:0}})}
    const R=this.rope,sub_=4,h=dt/sub_,root=m.root,near=V(root[3],root[7],root[11]),air=this.on==='air'
    for(let q=0;q<sub_;q++){
      for(let i=1;i<N;i++){const a=R[i],v=sub(a.p,a.o),dr=exp(-h*(air?5.5:3.4+a.g*26));a.o=a.p.slice();a.p=add(a.p,V(v[0]*dr,v[1]*dr,v[2]*dr-9*h*h));a.g=0
        if(air)a.p[0]+=sin(this.t*11-i*.5)*.0011*i/N,a.p[1]+=cos(this.t*9-i*.45)*.0009*i/N}
      R[0].p=P0
      for(let n=0;n<14;n++){
        for(let i=0;i<N-1;i++){const a=R[i],b=R[i+1],e=sub(b.p,a.p),L=len(e)||1e-6,k=(L-seg)/L;if(i===0)b.p=add(b.p,e,-k);else{a.p=add(a.p,e,k*.5);b.p=add(b.p,e,-k*.5)}}
        for(let i=0;i<N-2;i++){const a=R[i],b=R[i+2],e=sub(b.p,a.p),L=len(e)||1e-6;if(L<seg*1.72){const k=(L-seg*1.72)/L*.22;if(i)a.p=add(a.p,e,k);b.p=add(b.p,e,-k)}}
        for(let i=1;i<N;i++){const a=R[i],s=i*seg
          if(s<(air?ld[1]:ld[3]*1.02)){const k=(air?.10:.30)*(1-s/(ld[3]*1.3));a.p=mix(a.p,guide(s),k)}
          // his own body
          const up=a.p[2]-near[2];if(up>.02&&up<(air?1.75:1.25)){const dx=a.p[0]-near[0],dy=a.p[1]-near[1]+.02,r=up<.45?.30:.40,L=hypot(dx,dy);if(L<r){const ny=dy-.10,l=hypot(dx,ny)||1;a.p[0]+=dx/l*(r-L)*.6;a.p[1]+=ny/l*(r-L)*.6}}
          if(air&&this.air?.to==='logo'&&a.p[1]>-.96&&a.p[2]<this.w.ground(a.p[0])+.06&&abs(a.p[0])<3.7)a.p[1]-=min(.02,a.p[1]+.96)
          if(this.hang);else if(this.on==='logo'){const z=this.w.ground(a.p[0])+.06;if(a.p[2]<z&&a.p[1]>-.90){const dz=z-a.p[2],dy=a.p[1]+.90;if(dz<dy||a.p[1]>-.6)a.p[2]=z;else a.p[1]=-.90;a.g=1}}
          else{const z=this.w.floor()+.055;if(a.p[2]<z){a.p[2]=z;a.g=1}}}}}
    for(const a of R){const v=sub(a.p,a.o),l=len(v),mx=.16;if(l>mx)a.o=add(a.p,v,-mx/l);a.gs=(a.gs||0)+((a.g||0)-(a.gs||0))*min(1,dt*10)}
    // a smooth path with a width direction, for the hair to grow along
    const M=128,out=this.path||(this.path=new Float32Array(M*3*4)),hf=dir(m.head,V(0,-1,.2)),hx=dir(m.head,V(1,0,0));let pb=hx;const C=[]
    for(let j=0;j<M;j++){const u=j/(M-1)*(N-1),i=min(N-2,floor(u)),f=u-i,q=n=>R[clamp(n,0,N-1)].p,a=q(i-1),b=q(i),c=q(i+1),d=q(i+2);C.push([0,1,2].map(k=>.5*(2*b[k]+(c[k]-a[k])*f+(2*a[k]-5*b[k]+4*c[k]-d[k])*f*f+(3*b[k]-a[k]-3*c[k]+d[k])*f*f*f)))}
    for(let j=0;j<M;j++){const T=nor(sub(C[min(M-1,j+2)],C[max(0,j-2)])),s=j/(M-1),i=min(N-1,floor(s*(N-1))),gr=R[i].gs||0;let n=mix(mix(hf,V(0,-1,.2),sst(s/.3)),V(0,-.62,.8),gr*.8);let B=cross(T,n);if(dot(B,pb)<0)B=mul(B,-1);const l=len(B);B=nor(add(mul(pb,.86),B,.14*min(1,l*2)+.0001));B=nor(add(B,T,-dot(B,T)));pb=B;let Nn=cross(B,T);if(dot(Nn,n)<0)Nn=mul(Nn,-1)
      out.set(C[j],j*4);out.set(B,(M+j)*4);out.set(Nn,(2*M+j)*4)}}
}
// ---------------------------------------------------------------- drawing him
const LIGHTS=[[[-3.6,-4.6,4.4],[0,0,1.1],1.7,470,[1,.78,.55]],[[4.5,-5.5,1.6],[0,0,.8],4,150,[.8,.86,1]],[[3.2,3,3.6],[0,0,1.2],1.2,560,[1,.3,.52]],[[-3.4,3.2,2.6],[0,0,1],1.2,520,[.25,.62,1]],[[0,1.5,5.2],[0,0,1.4],1.6,190,[1,.86,.62]],[[-3,-8,-1],[0,0,-3],5,430,[1,.93,.86]]]
const NSH=5,EXT=2.5
const HEADV=`#version 300 es
precision highp float;precision highp int;precision highp sampler2D;
uniform mat4 uB[26];uniform mat4 uVP;uniform vec3 uSw,uHt;uniform mat3 uQ;uniform float uFine;uniform vec3 uView;uniform float uWide,uMin;uniform vec3 uOff;
out vec3 vP,vN,vC;flat out int vM;out float vIn;
vec3 tip(vec3 p){float d=length(p-vec3(-.05,0,1.80)),k=clamp((d-.27)/.38,0.,1.);return p+uHt*k*k*(3.-2.*k);}`
const MESHV=HEADV+`
layout(location=0)in vec3 p;layout(location=1)in vec3 n;layout(location=2)in vec4 c;layout(location=3)in uvec4 bi;layout(location=4)in vec4 bw;
void main(){mat4 m=uB[bi.x]*bw.x;if(bw.y>0.)m+=uB[bi.y]*bw.y;if(bw.z>0.)m+=uB[bi.z]*bw.z;if(bw.w>0.)m+=uB[bi.w]*bw.w;vec4 w=m*vec4(bi.x==11u?tip(p):p,1);vP=w.xyz;vN=mat3(m)*n;vC=c.rgb*c.rgb;vM=int(c.a*255.+.5);vIn=1.;gl_Position=uVP*vec4(w.xyz-uOff,1);}`
const HAIRV=HEADV+`
uniform sampler2D uT;uniform int uK;layout(location=0)in uvec4 b;
vec3 sway(vec3 a,vec3 r0,float L,int k){if(b.x==11u)return tip(a);vec3 d=a-r0;float l=length(d);if(l<1e-4)return a;vec3 p=r0+normalize(d+uSw*l*smoothstep(.06,.34,L)*(.35+.65*float(k)/float(uK-1)))*l,c=vec3(0,.0,1.5),q=p-c;float e=length(q),m=min(length(a-c),.37);return e<m?c+q/e*m:p;}
void main(){int k=gl_VertexID>>1,i=gl_InstanceID;float sd=float(gl_VertexID&1)*2.-1.;vec4 a=texelFetch(uT,ivec2((i&127)*uK+k,i>>7),0),q=texelFetch(uT,ivec2((i&127)*uK+min(k+1,uK-1),i>>7),0),o=texelFetch(uT,ivec2((i&127)*uK+max(k-1,0),i>>7),0);if(b.x==11u||dot(uSw,uSw)>1e-8){vec3 r0=texelFetch(uT,ivec2((i&127)*uK,i>>7),0).xyz;float L=length(texelFetch(uT,ivec2((i&127)*uK+uK-1,i>>7),0).xyz-r0);a.xyz=sway(a.xyz,r0,L,k);q.xyz=sway(q.xyz,r0,L,min(k+1,uK-1));o.xyz=sway(o.xyz,r0,L,max(k-1,0));}
mat4 m=uB[b.x];vec3 w=(m*vec4(a.xyz,1)).xyz,t=normalize(mat3(m)*(q.xyz-o.xyz));float r=max(a.w*uWide*(1.-.75*pow(float(k)/float(uK-1),2.)),uMin);w+=normalize(cross(t,uView))*sd*r;vP=w;vN=t;vM=100+int(b.y);
vC=b.y==2u?vec3(.95,.20,.42):b.y==1u?vec3(.74,.70,.65):vec3(.86,.85,.83);vIn=b.y==2u?mix(.45,1.,float(k)/float(uK-1)):mix(.55,1.,min(1.,float(k)/4.));gl_Position=uVP*vec4(w-uOff,1);}`
const BEARDV=HEADV+`
uniform sampler2D uPath;uniform int uK;uniform mat4 uHead;
layout(location=0)in vec3 r0;layout(location=1)in vec3 n0;layout(location=2)in vec3 uvl;layout(location=3)in vec2 cc;layout(location=4)in vec3 wv;layout(location=5)in vec4 fly;
const float S7[7]=float[7](0.,.12,.3,.5,.6,.8,1.);const float W8s[8]=float[8](0.,.12,.3,.45,.6,.8,.93,1.);const float W8[8]=float[8](.255,.275,.235,.185,.165,.135,.075,.010);const float H7[7]=float[7](.12,.12,.105,.085,.07,.06,.01);
float wide(float s){for(int i=0;i<7;i++)if(s<=W8s[i+1])return mix(W8[i],W8[i+1],(s-W8s[i])/(W8s[i+1]-W8s[i]));return .01;}
float thick(float s){for(int i=0;i<6;i++)if(s<=S7[i+1])return mix(H7[i],H7[i+1],(s-S7[i])/(S7[i+1]-S7[i]));return .01;}
vec3 pt(int row,float s){float x=s*127.;int i=int(min(x,126.));return mix(texelFetch(uPath,ivec2(i,row),0).xyz,texelFetch(uPath,ivec2(i+1,row),0).xyz,x-float(i));}
vec3 at(float t,out float dp,out vec3 Nn){float sv=clamp(t*uvl.z,0.,1.),w=wide(sv),th=thick(sv),cl=clamp(sv*4.,0.,mix(.66,.77,uFine))*(1.-.25*clamp((t-.85)/.15,0.,1.)),a=mix(uvl.x,cc.x,cl),b=mix(uvl.y,cc.y,cl),g=clamp(sv*3.5,0.,1.),w1=sin(sv*6.2832*wv.y+wv.x)*mix(1.,.95,uFine),w2=cos(sv*7.1*wv.y+wv.x*1.7)*mix(1.,.9,uFine);
Nn=pt(2,sv);vec3 X=pt(0,sv)+pt(1,sv)*(a+wv.z*2.*w1*g)*w+Nn*(b*th+wv.z*.55*w2*g*th/.1);dp=b+wv.z*5.*w2*g;
float e=clamp(sv/.10,0.,1.);e=e*e*(3.-2.*e);vec3 s=(uHead*vec4(r0,1)).xyz+mat3(uHead)*n0*min(sv,.10)*1.15+uQ*vec3(0,-.10,-.75)*pow(sv,1.15);return mix(s,X,e)+uQ*fly.xyz*pow(t,1.5);}
void main(){int k=gl_VertexID>>1;float sd=float(gl_VertexID&1)*2.-1.,t=float(k)/float(uK-1),d,d2;vec3 n,n2;vec3 w=at(t,d,n),q=at(t+.012,d2,n2),T=normalize(q-w);float r=max(.00135*fly.w*uWide*(1.-.85*t*t),uMin);w+=normalize(cross(T,uView))*sd*r;vP=w;vN=T;vM=100;vC=mix(vec3(.86,.85,.83),vec3(.80,.775,.735),uFine);vIn=clamp(.60+.66*d,.10,1.4)*mix(.62,1.18,fract(wv.x*7.31));if(uFine>0.){vec2 o=uvl.xy-cc;float in_=exp(-dot(o,o)*9.);vIn=mix(vIn,clamp(.52+.55*d,.16,1.1)*mix(.42,1.12,in_)*mix(.80,1.12,fract(wv.x*7.31)),uFine*smoothstep(.0,.16,t*uvl.z));}gl_Position=uVP*vec4(w-uOff,1);}`
const FRAG=`#version 300 es
precision highp float;precision highp int;precision highp sampler2DArray;
in vec3 vP,vN,vC;flat in int vM;in float vIn;out vec4 o;uniform vec3 uView,uOff;uniform mat4 uS[5];uniform sampler2DArray uSh;uniform vec3 uLp[6],uLc[6],uLd[6];uniform float uLs[6];uniform vec3 uMu;uniform vec2 uGl;uniform float uExp,uFine;
const float R_[11]=float[11](.42,.12,.95,.9,.32,.2,.18,.32,.5,.25,.08);
const float SH_[11]=float[11](0.,0.,.7,.6,0.,0.,0.,0.,0.,0.,0.);const float CO[11]=float[11](.08,1.,0.,0.,.6,0.,1.,.6,0.,.8,0.);
float h13(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float shadow(int i,vec3 P,float soft,bool hair){vec4 q=uS[i]*vec4(P-uOff,1);vec3 c=q.xyz*.5+.5;if(any(lessThan(c.xy,vec2(.002)))||any(greaterThan(c.xy,vec2(.998))))return 1.;float a=h13(vec3(gl_FragCoord.xy,float(i)))*6.283,s=0.;
for(int k=0;k<10;k++){float r=sqrt((float(k)+.5)/10.)*soft,g=a+float(k)*2.39996;float z=texture(uSh,vec3(c.xy+vec2(cos(g),sin(g))*r,float(i))).r,d=(c.z-z)*10.;s+=hair?exp(-max(0.,d-.008)*15.):(d>.022?0.:1.);}return s/10.;}
vec3 agx(vec3 v){const mat3 A=mat3(.856627153315983,.137318972929847,.11189821299995,.0951212405381588,.761241990602591,.0767994186031903,.0482516061458583,.101439036467562,.811302368396859);const mat3 B=mat3(1.1271005818144368,-.1413297634984383,-.14132976349843826,-.11060664309660323,1.157823702216272,-.11060664309660294,-.016493938717834573,-.016493938717834257,1.2519364065950405);
const mat3 U=mat3(.6274,.0691,.0164,.3293,.9195,.0880,.0433,.0113,.8956),W=mat3(1.6605,-.1246,-.0182,-.5876,1.1329,-.1006,-.0728,-.0083,1.1187);
v=A*(U*v);v=clamp((log2(max(v,1e-10))+12.47393)/(4.026069+12.47393),0.,1.);vec3 x2=v*v,x4=x2*x2;v=15.5*x4*x2-40.14*x4*v+31.96*x4-6.868*x2*v+.4298*x2+.1191*v-.00232;
v=pow(max(v,0.),vec3(1.28));float l=dot(v,vec3(.2126,.7152,.0722));v=l+1.45*(v-l);v=B*v;v=pow(max(v,0.),vec3(2.2));v=W*v;v=clamp(v,0.,1.);return mix(v*12.92,1.055*pow(v,vec3(1./2.4))-.055,step(.0031308,v));}
float ggx(float nh,float a){float a2=a*a,d=nh*nh*(a2-1.)+1.;return a2/(3.1416*d*d);}
void main(){vec3 V=-uView,C=vC,L_=vec3(0);if(vM==2)C*=vec3(1.05,.72,1.3);if(vM==0)C*=mix(vec3(1.18,.90,.80),vec3(1.14,.96,.90),uFine);bool hair=vM>=100;vec3 N=normalize(vN);if(!hair&&dot(N,V)<0.)N=-N;int M=hair?0:vM;
for(int i=0;i<6;i++){vec3 d=uLp[i]-vP;float D2=dot(d,d),D1=sqrt(D2);vec3 L=d/D1;float fall=max(0.,dot(-L,uLd[i]));vec3 E=uLc[i]*fall/D2;float soft=uLs[i]*.0135;float s=i<5?shadow(i,vP+(hair?vec3(0):N*(vM==2||vM==3?.035:.014)),soft,hair):1.;
 vec3 Hh=normalize(L+V);
 if(hair){float tl=dot(N,L),dif=sqrt(max(0.,1.-tl*tl));float back=pow(max(0.,dot(-L,V)),3.);float th=dot(N,Hh),sh=sqrt(max(0.,1.-th*th)),sp=pow(sh,60.)*.20+pow(sh,14.)*.10;L_+=E*s*(C*(dif*.078+back*.16)+sp*.50)*vIn;}
 else{float nl=dot(N,L),nlc=max(0.,nl);vec3 df;if(vM==0){vec3 wr=mix(vec3(.42,.20,.12),vec3(.50,.32,.24),uFine);df=max(vec3(0),(nl+wr)/((1.+wr)*(1.+wr)));s=mix(s,1.,.06);}else df=vec3(nlc);
  float a=min(1.,R_[M]*R_[M]+uLs[i]/(3.*D1)*.9),nh=max(0.,dot(N,Hh)),vh=max(0.,dot(V,Hh)),nv=max(.05,dot(N,V));float norm_=(R_[M]*R_[M])/a;
  bool me=vM==5;vec3 F0=me?C:vec3(.04);vec3 F=F0+(1.-F0)*pow(1.-vh,5.);vec3 sp=F*ggx(nh,a)*norm_*norm_*.25/max(.1,nv*.5+nlc*.5)*nlc*3.;
  float ac=min(1.,.01+uLs[i]/(3.*D1)*.9);sp+=CO[M]*(.04+.96*pow(1.-vh,5.))*ggx(nh,ac)*pow(.01/ac,1.)*nlc*2.;
  vec3 sh=SH_[M]*pow(1.-nv,3.)*mix(vec3(1),C,.5)*.35*max(0.,nl*.6+.4);
  L_+=E*s*((me?vec3(0):C*df/3.1416)+sp+sh);}}
 vec3 am=vec3(.020,.019,.026);L_+=C*am*(hair?vIn*1.3:1.)*(vM==0?vec3(1.5,1.,.8):vec3(1));
 vec3 c=agx(L_*uExp);if(vM==0){float l=dot(c,vec3(.3,.59,.11)),sh=pow(clamp((l-.5)/.5,0.,1.),1.6)*uGl.x;c=mix(c,l*vec3(1.16,.96,.80),uGl.y)*uMu+sh*vec3(1,.8,.66);}
 o=vec4(clamp(c,0.,1.),1);}`
const DEPTHF=`#version 300 es
precision highp float;out vec4 o;void main(){o=vec4(1);}`
export function birth(canvas,J,buf,SH=1024){
  const gl=canvas.getContext('webgl2',{alpha:true,premultipliedAlpha:true,antialias:false,powerPreference:'high-performance'})
  if(!gl)throw Error('This browser cannot draw him')
  gl.getExtension('EXT_color_buffer_float')
  const prog=(v,f)=>{const p=gl.createProgram();for(const[t,s]of[[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(o));gl.attachShader(p,o)}gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));const u={};for(let i=0,n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i<n;i++){const a=gl.getActiveUniform(p,i);u[a.name.replace('[0]','')]=gl.getUniformLocation(p,a.name)}return{p,u}}
  const P={};for(const[n,v]of[['mesh',MESHV],['hair',HAIRV],['beard',BEARDV]])P[n]=[prog(v,FRAG),prog(v,DEPTHF)]
  const blit=prog(`#version 300 es
  uniform vec4 uR;out vec2 v;void main(){vec2 p=vec2(gl_VertexID&1,gl_VertexID>>1);v=p;gl_Position=vec4(mix(uR.xy,uR.zw,p),0,1);}`,`#version 300 es
  precision highp float;in vec2 v;uniform sampler2D t;uniform vec2 px;out vec4 o;void main(){o=.25*(texture(t,v+px*vec2(-.5,-.5))+texture(t,v+px*vec2(.5,-.5))+texture(t,v+px*vec2(-.5,.5))+texture(t,v+px*vec2(.5,.5)));}`)
  const A=(n,C)=>new C(buf,J.parts[n][0],J.parts[n][1]),vb=(data,t=gl.ARRAY_BUFFER)=>{const b=gl.createBuffer();gl.bindBuffer(t,b);gl.bufferData(t,data,gl.STATIC_DRAW);return b}
  {const q=A('col',Uint8Array),w=A('bi',Uint8Array);J.bones.push('cane');for(let i=0;i<q.length;i+=4)if(q[i+3]===4||q[i+3]===5)w[i]=25} // the cane is its own thing, not part of his hand
  const vMesh=gl.createVertexArray();gl.bindVertexArray(vMesh)
  for(const[i,n,C,k,t,nm]of[[0,'pos',Float32Array,3,gl.FLOAT],[1,'nrm',Int8Array,4,gl.BYTE,1],[2,'col',Uint8Array,4,gl.UNSIGNED_BYTE,1],[4,'bw',Uint8Array,4,gl.UNSIGNED_BYTE,1]]){vb(A(n,C));gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,k===4&&n==='nrm'?3:k,t,!!nm,n==='nrm'?4:0,0)}
  vb(A('bi',Uint8Array));gl.enableVertexAttribArray(3);gl.vertexAttribIPointer(3,4,gl.UNSIGNED_BYTE,0,0);vb(A('idx',Uint32Array),gl.ELEMENT_ARRAY_BUFFER);const NI=J.parts.idx[1]
  const vHair=gl.createVertexArray();gl.bindVertexArray(vHair);vb(A('hairb',Uint8Array));gl.enableVertexAttribArray(0);gl.vertexAttribIPointer(0,4,gl.UNSIGNED_BYTE,0,0);gl.vertexAttribDivisor(0,1)
  const tex=(w,h,inf,f,t,d)=>{const x=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,x);gl.texImage2D(gl.TEXTURE_2D,0,inf,w,h,0,f,t,d);for(const[a,b]of[[gl.TEXTURE_MIN_FILTER,gl.NEAREST],[gl.TEXTURE_MAG_FILTER,gl.NEAREST],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,a,b);return x}
  const K=J.K,rows=Math.ceil(J.hairs/128),hd=new Uint16Array(128*K*rows*4);hd.set(A('hair',Uint16Array));const tHair=tex(128*K,rows,gl.RGBA16F,gl.RGBA,gl.HALF_FLOAT,hd),tPath=tex(128,3,gl.RGBA32F,gl.RGBA,gl.FLOAT,null)
  const vBeard=gl.createVertexArray();gl.bindVertexArray(vBeard);vb(A('beard',Uint16Array));[[3,0],[3,3],[3,6],[2,9],[3,11],[4,14]].forEach(([n,o],i)=>{gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,gl.HALF_FLOAT,false,J.beardStride*2,o*2);gl.vertexAttribDivisor(i,1)})
  gl.bindVertexArray(null)
  const sh=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D_ARRAY,sh);gl.texStorage3D(gl.TEXTURE_2D_ARRAY,1,gl.DEPTH_COMPONENT32F,SH,SH,NSH);for(const[a,b]of[[gl.TEXTURE_MIN_FILTER,gl.NEAREST],[gl.TEXTURE_MAG_FILTER,gl.NEAREST],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D_ARRAY,a,b)
  const fsh=Array.from({length:NSH},(_,i)=>{const f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTextureLayer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,sh,0,i);gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);return f})
  let rt=null;const target=n=>{if(rt?.n===n)return rt;if(rt){gl.deleteRenderbuffer(rt.c);gl.deleteRenderbuffer(rt.d);gl.deleteTexture(rt.t);gl.deleteFramebuffer(rt.f);gl.deleteFramebuffer(rt.g)}
    const s=min(4,gl.getParameter(gl.MAX_SAMPLES)),r=f=>{const b=gl.createRenderbuffer();gl.bindRenderbuffer(gl.RENDERBUFFER,b);gl.renderbufferStorageMultisample(gl.RENDERBUFFER,s,f,n,n);return b},c=r(gl.RGBA8),d=r(gl.DEPTH_COMPONENT24),f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.RENDERBUFFER,c);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,d)
    const t=tex(n,n,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,null);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);const g=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,g);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);return rt={n,c,d,f,t,g}}
  const col=m=>[m[0],m[4],m[8],m[12],m[1],m[5],m[9],m[13],m[2],m[6],m[10],m[14],m[3],m[7],m[11],m[15]],ortho=(r,u,f,c,e,d)=>[...mul(r,1/e),-dot(r,c)/e,...mul(u,1/e),-dot(u,c)/e,...mul(f,1/d),-dot(f,c)/d,0,0,0,1]
  const tl=.07,VF=V(0,cos(tl),-sin(tl)),VU=V(0,sin(tl),cos(tl)),BOX=3.35
  // draws him at a place on the canvas: P pixels per unit, (ox,oy) where his world's origin is, in canvas pixels from the top left
  function draw(man,Pp,ox,oy){
    const W=canvas.width,Hh=canvas.height,rp=man.m.root,vw=man.view,off=vw?V(0,0,0):V(rp[3],0,rp[11]),box=vw?.box||BOX,ext=vw?.ext||EXT,mid=vw?.c||V(0,0,.25),fr=man.free,bb=new Float32Array(26*16);J.bones.forEach((n,i)=>bb.set(col(man.m[n]),i*16));gl.bindTexture(gl.TEXTURE_2D,tPath);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,128,3,gl.RGBA,gl.FLOAT,man.path)
    const ss=Pp<190?2:1,n=Math.ceil(2*box*Pp*ss/8)*8,px=Pp*ss,R=target(min(n,4096)),sk=man.skin||[1,1,1,0,0]
    const LM=LIGHTS.slice(0,NSH).map(([p])=>{const f=nor(sub(V(0,0,.6),p)),r=nor(cross(f,V(0,0,1))),u=cross(r,f);return ortho(r,u,f,mid,ext,5)})
    const pass=(D,vp,view,wide,mn,frac)=>{
      for(const[n,vao]of[['mesh',vMesh],['hair',vHair],['beard',vBeard]]){const{p,u}=P[n][D];gl.useProgram(p);gl.bindVertexArray(vao);gl.uniformMatrix4fv(u.uB,false,bb);gl.uniformMatrix4fv(u.uVP,false,col(vp));gl.uniform3fv(u.uOff,off);if(u.uSw)gl.uniform3fv(u.uSw,fr?.sw||[0,0,0]);if(u.uHt)gl.uniform3fv(u.uHt,fr?.ht||[0,0,0]);if(u.uQ)gl.uniformMatrix3fv(u.uQ,false,fr?.q3||[1,0,0,0,1,0,0,0,1]);if(u.uFine)gl.uniform1f(u.uFine,man.fine||0);if(u.uView)gl.uniform3fv(u.uView,view);if(u.uWide){gl.uniform1f(u.uWide,wide);gl.uniform1f(u.uMin,mn)}
        if(!D){gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D_ARRAY,sh);gl.uniform1i(u.uSh,1);gl.activeTexture(gl.TEXTURE0);gl.uniformMatrix4fv(u.uS,false,LM.flatMap(col));gl.uniform3fv(u.uLp,LIGHTS.flatMap(l=>add(l[0],off)));gl.uniform3fv(u.uLd,LIGHTS.flatMap(l=>nor(sub(l[1],l[0]))));gl.uniform3fv(u.uLc,LIGHTS.flatMap(l=>mul(l[4],l[3]/PI)));gl.uniform1fv(u.uLs,LIGHTS.map(l=>l[2]));gl.uniform3f(u.uMu,sk[0],sk[1],sk[2]);gl.uniform2f(u.uGl,sk[3],sk[4]);gl.uniform1f(u.uExp,man.exposure||1.11)}
        if(n==='mesh')gl.drawElements(gl.TRIANGLES,NI,gl.UNSIGNED_INT,0)
        else if(n==='hair'){gl.uniform1i(u.uT,0);gl.bindTexture(gl.TEXTURE_2D,tHair);gl.uniform1i(u.uK,K);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,K*2,floor(J.hairs*frac))}
        else{const k=D?20:36;gl.uniform1i(u.uPath,0);gl.bindTexture(gl.TEXTURE_2D,tPath);gl.uniform1i(u.uK,k);gl.uniformMatrix4fv(u.uHead,false,col(man.m.head));gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,k*2,floor(J.beards*frac))}}}
    gl.enable(gl.DEPTH_TEST);gl.disable(gl.BLEND);gl.viewport(0,0,SH,SH)
    for(let i=0;i<NSH;i++){gl.bindFramebuffer(gl.FRAMEBUFFER,fsh[i]);gl.clear(gl.DEPTH_BUFFER_BIT);pass(1,LM[i],nor(sub(V(0,0,.6),LIGHTS[i][0])),2.4,0,.14)}
    const c=vw?.c||V(0,0,.35),mn=.30/px,frac=clamp(1.25*px*.00135*2/.62,.2,1)
    gl.bindFramebuffer(gl.FRAMEBUFFER,R.f);gl.viewport(0,0,R.n,R.n);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);const cam=ortho(V(1,0,0),VU,VF,c,R.n/2/px,8);if(vw?.lens){const k=1/vw.lens;cam[12]=VF[0]*k;cam[13]=VF[1]*k;cam[14]=VF[2]*k;cam[15]=1-dot(VF,c)*k}pass(0,cam,VF,1,mn,frac)
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER,R.f);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,R.g);gl.blitFramebuffer(0,0,R.n,R.n,0,0,R.n,R.n,gl.COLOR_BUFFER_BIT,gl.NEAREST)
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,W,Hh);gl.clear(gl.COLOR_BUFFER_BIT);gl.disable(gl.DEPTH_TEST);const cx=ox+off[0]*Pp,cy=oy-dot(add(off,c),VU)*Pp,hh=R.n/2/ss
    gl.bindVertexArray(null);gl.useProgram(blit.p);gl.uniform4f(blit.u.uR,(cx-hh)/W*2-1,1-(cy+hh)/Hh*2,(cx+hh)/W*2-1,1-(cy-hh)/Hh*2);gl.uniform2f(blit.u.px,ss>1?1/R.n:0,ss>1?1/R.n:0);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,R.t);gl.uniform1i(blit.u.t,0);gl.drawArrays(gl.TRIANGLE_STRIP,0,4)}
  return{draw,gl,J}}
