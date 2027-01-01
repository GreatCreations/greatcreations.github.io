// What happens to him when you take him in your hand: weight, spin, and everything loose on him following.
import {kit} from './man.js'
const {V,add,sub,mul,dot,cross,len,nor,mix,clamp,sst,mm,T4,rot,ap,dir,about,H,MC,CT,ANK,S3}=kit,{exp,sqrt,min,max,abs,sin,cos,hypot}=Math
const G=9,C0=V(0,0,.98)
const qmul=(a,b)=>[a[0]*b[0]-a[1]*b[1]-a[2]*b[2]-a[3]*b[3],a[0]*b[1]+a[1]*b[0]+a[2]*b[3]-a[3]*b[2],a[0]*b[2]-a[1]*b[3]+a[2]*b[0]+a[3]*b[1],a[0]*b[3]+a[1]*b[2]-a[2]*b[1]+a[3]*b[0]]
const mat=([w,x,y,z])=>[1-2*(y*y+z*z),2*(x*y-w*z),2*(x*z+w*y),0,2*(x*y+w*z),1-2*(x*x+z*z),2*(y*z-w*x),0,2*(x*z-w*y),2*(y*z+w*x),1-2*(x*x+y*y),0,0,0,0,1]
const inv=(m,v)=>V(m[0]*v[0]+m[4]*v[1]+m[8]*v[2],m[1]*v[0]+m[5]*v[1]+m[9]*v[2],m[2]*v[0]+m[6]*v[1]+m[10]*v[2])
const cap=(v,r)=>{const l=len(v);return l>r?mul(v,r*(1+Math.tanh((l-r)/r)*.25)/l):v}
// a weight on a spring: k pull, c drag
class Loose{constructor(k,c,n=3){this.k=k;this.c=c;this.p=Array(n).fill(0);this.v=Array(n).fill(0)}
  to(t,dt){for(let i=0;i<this.p.length;i++){this.v[i]+=((t[i]-this.p[i])*this.k-this.v[i]*this.c)*dt;this.p[i]+=this.v[i]*dt}return this.p}}
export class Hands{
  constructor(){this.q=[1,0,0,0];this.w=V(0,0,0);this.w0=V(0,0,0);this.a=V(0,0,0);this.x=V(0,0,0);this.v=V(0,0,0);this.held=null;this.M=mat(this.q);this.sw=V(0,0,0);this.ht=V(0,0,0);this.hz=0;this.hzv=0;this.hup=0
    this.l={R:new Loose(70,6),L:new Loose(80,7),fR:new Loose(55,5),fL:new Loose(48,4.6),head:new Loose(85,8),chest:new Loose(95,10),hair:new Loose(42,4.2),tip:new Loose(60,4)}}
  // P is where the hand is on the ball around him, d how far it moved (both in his units: right, toward you, up)
  grab(P){this.held={P,want:V(0,0,0),pull:V(0,0,0)}}
  drag(P,d,dt){const h=this.held;if(!h)return;h.P=P;h.want=mul(cross(P,d),1/max(dot(P,P),.3)/max(dt,.004));h.fresh=.05;h.pull=cap(add(h.pull,d,.16),.16)}
  drop(){this.held=null}
  // the turning itself: he is long and narrow, so a free spin tumbles the way a real body does
  spin(dt){const h=this.held,w0=this.w
    if(h){h.fresh-=dt;if(h.fresh<0)h.want=mul(h.want,exp(-dt*22));this.w=mix(this.w,cap(h.want,26),1-exp(-dt*20));h.pull=mul(h.pull,exp(-dt*3))}
    else{const I=[1,.94,.34],b=inv(this.M,this.w),L=V(b[0]*I[0],b[1]*I[1],b[2]*I[2]),t=cross(b,L),n=V(b[0]-t[0]/I[0]*dt,b[1]-t[1]/I[1]*dt,b[2]-t[2]/I[2]*dt),e0=dot(b,L),e1=n[0]*n[0]*I[0]+n[1]*n[1]*I[1]+n[2]*n[2]*I[2],k=sqrt(e0/max(e1,1e-9))*exp(-dt*(.30+.012*len(b)));this.w=dir(this.M,mul(n,e0<1e-9?0:k))}
    const s=len(this.w),a=s*dt/2,u=s>1e-9?mul(this.w,sin(a)/s):V(0,0,0);let q=qmul([cos(a),...u],this.q);const l=hypot(...q);this.q=q.map(v=>v/l);this.M=mat(this.q)
    this.a=mix(this.a,mul(sub(this.w,w0),1/dt),min(1,dt*30))
    const f=add(mul(sub(h?h.pull:V(0,0,0),this.x),60),this.v,-9);this.v=add(this.v,f,dt);this.x=add(this.x,this.v,dt)}
  // the pull he feels at a point of his body, beyond standing upright, in units of his own weight
  feel(p){const r=sub(p,C0),w=inv(this.M,this.w),a=inv(this.M,this.a),g=inv(this.M,V(0,0,-G)),c=add(cross(a,r),cross(w,cross(w,r)));return cap(mul(sub(sub(g,c),V(0,0,-G)),1/G),3.2)}
  limbs(p,feet,dt){
    p.free=1;this.spin(dt);const l=this.l,R=l.R.to(mul(this.feel(CT),.13),dt),L=l.L.to(mul(this.feel(MC),.12),dt);p.R=add(p.R,cap(R,.30));p.L=add(p.L,cap(L,.26));p.Rx+=clamp(-R[1]*1.4,-.7,.7);p.Ry+=clamp(R[0]*1.4,-.7,.7);p.Lx+=clamp(-L[1]*1.2,-.6,.6);p.Ly+=clamp(L[0]*1.2,-.6,.6)
    const h=l.head.to(mul(this.feel(H),.20),dt),c=l.chest.to(mul(this.feel(V(0,0,1.1)),.10),dt),tw=inv(this.M,this.w)[2];p.hp+=clamp(-h[1],-.5,.5);p.hr+=clamp(h[0],-.45,.45);p.hy=clamp(p.hy-tw*.035,-.6,.6);p.lean+=clamp(-c[1],-.28,.28);p.side+=clamp(c[0],-.28,.28);p.mous+=clamp(h[2]*.35,-.5,.6);p.brow+=clamp(h[2]*.05,-.01,.05)
    for(const[k,s]of[['R',-1],['L',1]]){const at=S3(ANK,s),o=l['f'+k].to(mul(this.feel(at),.15),dt),d=cap(add(o,V(0,-.02,-.02)),.30);feet[k]=mm(T4(V(d[0],d[1],min(d[2],.27))),feet[k],about(at,mm(rot('x',.22+clamp(-d[1]*2.2+d[2]*.7,-.8,.9)),rot('y',clamp(d[0]*1.6,-.6,.6)))))}
    const s=l.hair.to(mul(this.feel(V(0,.05,1.4)),.62),dt);this.sw=cap(s,2.1);const t=l.tip.to(mul(this.feel(V(.3,0,1.8)),.085),dt);this.ht=cap(t,.24)}
  // the hat only sits on him: it lifts when he is thrown or hangs upside down, and his head keeps it from leaving
  hat(m,dt){const up=this.feel(V(0,0,1.9))[2]-1;this.hzv+=(up*9-this.hz*(this.hz>0?55:0)-this.hzv*6)*dt;this.hz+=this.hzv*dt;if(this.hz<0){this.hz=0;this.hzv*=-.25}this.hz=min(this.hz,.17);m.hat=mm(m.hat,T4(V(0,0,this.hz)))}
  turn(m){const c=add(C0,this.x),W=this.W=mm(T4(c),this.M,T4(mul(C0,-1))),far=1e3;for(const k in m)if(abs(m[k][11])<far)m[k]=mm(W,m[k]);const q=this.M;this.q3=[q[0],q[4],q[8],q[1],q[5],q[9],q[2],q[6],q[10]]}
  // the beard: three units of rope with weight, pulled by the real down, thrown out by the spin, kept off his body
  beard(man,dt){
    const N=34,LEN=3.05,seg=LEN/(N-1),m=man.m,W=this.W,Q=this.M,P0=ap(m.head,add(H,V(0,-.24,-.24))),out=p=>inv(Q,sub(p,V(W[3],W[7],W[11])))
    if(!man.rope||man.rope.length!==N||!man.rope.mine){const d=dir(Q,V(0,-.12,-1));man.rope=Array.from({length:N},(_,i)=>{const p=add(P0,nor(d),i*seg);return{p,o:p.slice()}});man.rope.mine=1}
    const R=man.rope,S=6,h=dt/S,chin=[V(0,-.325,1.195),V(0,-.385,1.125),V(0,-.43,1.045),V(0,-.46,.96)].map(p=>ap(m.head,p)),balls=[[V(0,-.02,1.02),.40],[V(0,-.03,.80),.42],[V(0,.03,.58),.43],[V(-.17,0,.30),.19],[V(.17,0,.30),.19],[V(-.2,-.08,.08),.2],[V(.2,-.08,.08),.2],[V(0,0,1.5),.53],[V(0,-.48,1.42),.2]]
    for(let s=0;s<S;s++){
      const dr=exp(-h*1.15);for(let i=1;i<N;i++){const a=R[i],x=a.p[0]+(a.p[0]-a.o[0])*dr,y=a.p[1]+(a.p[1]-a.o[1])*dr,z=a.p[2]+(a.p[2]-a.o[2])*dr-G*h*h;a.o=a.p;a.p=[x,y,z]}
      R[0].p=P0
      for(let n=0;n<16;n++){
        for(let i=0;i<N-1;i++){const a=R[i].p,b=R[i+1].p,x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2],L=sqrt(x*x+y*y+z*z)||1e-6,k=(L-seg)/L*(i?.5:1);if(i){a[0]+=x*k;a[1]+=y*k;a[2]+=z*k}b[0]-=x*k;b[1]-=y*k;b[2]-=z*k}
        for(let i=0;i<N-2;i++){const a=R[i].p,b=R[i+2].p,x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2],L=sqrt(x*x+y*y+z*z)||1e-6;if(L<seg*1.8){const k=(L-seg*1.8)/L*.25;if(i){a[0]+=x*k;a[1]+=y*k;a[2]+=z*k}b[0]-=x*k;b[1]-=y*k;b[2]-=z*k}}
        if(n%4===3)for(let i=1;i<N;i++){const a=R[i];if(i<5)a.p=mix(a.p,chin[i-1],[.5,.4,.25,.1][i-1]);let p=out(a.p),hit=0;for(let j=0;j<balls.length;j++){if(j>6&&i<3)continue;const[c,r]=balls[j],x=p[0]-c[0],y=p[1]-c[1],z=p[2]-c[2],l=sqrt(x*x+y*y+z*z);if(l<r){const k=r/(l||1e-6);p=[c[0]+x*k,c[1]+y*k,c[2]+z*k];hit=1}}
          if(hit){const q=dir(Q,p);a.p=[q[0]+W[3],q[1]+W[7],q[2]+W[11]];a.o=mix(a.o,a.p,.06)}}}}
    for(const a of R){const v=sub(a.p,a.o),l=len(v);if(l>.14)a.o=add(a.p,v,-.14/l)}
    // the way the flat of the beard faces: away from his body where it lies on him, carried along where it flies
    const M=128,path=man.path&&man.path.length===M*12?man.path:(man.path=new Float32Array(M*12)),C=[];for(let j=0;j<M;j++){const u=j/(M-1)*(N-1),i=min(N-2,Math.floor(u)),f=u-i,q=n=>R[clamp(n,0,N-1)].p,a=q(i-1),b=q(i),c=q(i+1),d=q(i+2);C.push([0,1,2].map(k=>.5*(2*b[k]+(c[k]-a[k])*f+(2*a[k]-5*b[k]+4*c[k]-d[k])*f*f+(3*b[k]-a[k]-3*c[k]+d[k])*f*f*f)))}
    let n=dir(m.head,V(0,-1,.1));const old=this.B;this.B=[]
    for(let j=0;j<M;j++){const T=nor(sub(C[min(M-1,j+2)],C[max(0,j-2)])),p=out(C[j]),ax=V(0,0,clamp(p[2],.3,1.2)),o=sub(p,ax),l=len(o),k=j<10?0:.10*(1-sst((l-.55)/.6));n=add(n,T,-dot(n,T));if(k){let w=dir(Q,mul(o,1/max(l,1e-6)));w=add(w,T,-dot(w,T));if(len(w)>.2)n=mix(nor(n),nor(w),k)}n=nor(add(n,T,-dot(n,T)))
      let B=nor(cross(T,n));if(dot(B,dir(m.head,V(1,0,0)))<0&&j<3)B=mul(B,-1),n=mul(n,1);if(old){let e=mix(B,old[j],exp(-dt*26));e=add(e,T,-dot(e,T));if(len(e)>.15)B=nor(e)}this.B.push(B);let Nn=cross(B,T);if(dot(Nn,n)<0)Nn=mul(Nn,-1)
      path.set(C[j],j*4);path.set(B,(M+j)*4);path.set(Nn,(2*M+j)*4)}}
}
