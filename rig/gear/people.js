/* Rig gear: people, in inches. For a room or, made smaller, for a model house.
   Rig.Gear.person({color,skin,hair,pants,cut:'short',pose:'table',look:[yaw,pitch],lean:[side,forward],sit:true,fine:1})   about 5 feet 8, faces +z. sit puts them on a stool.
   cut: short part bob bun curly tail bald    pose: table fold write chin cup lap (sitting) or stand hips (on their feet)    fine:.25 uses a quarter of the triangles, for a figure that is small on screen.
   Shoulders, sleeves and faces are shaped like clay: simple shapes melt into each other, then one smooth skin is wrapped around the lot. */
(function(){
'use strict';
const T=THREE,Rig=window.Rig,PI=Math.PI,G=Rig.Gear||(Rig.Gear={}),{sin,cos,sqrt,max,min,abs}=Math,len=(a,b,c=0)=>sqrt(a*a+b*b+c*c);   // Math.hypot is slow

/* ---------- clay ---------- */
/** How far a point is from a shape. Below zero is inside. */
const egg=([a,b,c],[r,s,t])=>(x,y,z)=>{x-=a;y-=b;z-=c;const k=len(x/r,y/s,z/t),g=len(x/r/r,y/s/s,z/t/t);return g<1e-6?-min(r,s,t):k*(k-1)/g};
const bone=(a,b,r,q=r)=>{const d=b.map((v,i)=>v-a[i]),l=d[0]*d[0]+d[1]*d[1]+d[2]*d[2]||1;return(x,y,z)=>{x-=a[0];y-=a[1];z-=a[2];const t=max(0,min(1,(x*d[0]+y*d[1]+z*d[2])/l));return len(x-d[0]*t,y-d[1]*t,z-d[2]*t)-r-(q-r)*t}};
const soft=(a,b,k)=>{const h=max(k-abs(a-b),0)/k;return min(a,b)-h*h*k*.25};
/** Melt shapes together. k is how far the joint spreads. */
const melt=(k,...f)=>(x,y,z)=>{let d=f[0](x,y,z);for(let i=1;i<f.length;i++)d=soft(d,f[i](x,y,z),k);return d};
const carve=(k,f,...c)=>(x,y,z)=>{let d=f(x,y,z);for(const g of c)d=-soft(-d,g(x,y,z),k);return d};
/** Wrap a smooth skin around f inside the box lo to hi. Triangles are about one cell across. */
function wrap(f,lo,hi,cell){
 const n=lo.map((v,i)=>Math.ceil((hi[i]-v)/cell)+1),[X,Y,Z]=n,at=(i,j,k)=>i+X*(j+Y*k),v=new Float32Array(X*Y*Z),id=new Int32Array(X*Y*Z).fill(-1),pos=[],nor=[],idx=[],step=[1,X,X*Y];
 const far=4*cell*1.5;for(let c=0;c<Z;c+=4)for(let b=0;b<Y;b+=4)for(let a=0;a<X;a+=4){const d=f(lo[0]+(a+1.5)*cell,lo[1]+(b+1.5)*cell,lo[2]+(c+1.5)*cell),near=abs(d)<far;for(let k=c;k<min(Z,c+4);k++)for(let j=b;j<min(Y,b+4);j++)for(let i=a;i<min(X,a+4);i++)v[at(i,j,k)]=near?f(lo[0]+i*cell,lo[1]+j*cell,lo[2]+k*cell):d}   // blocks well away from the surface are filled in one go
 const e=.02,grad=(x,y,z)=>{const a=f(x+e,y,z)-f(x-e,y,z),b=f(x,y+e,z)-f(x,y-e,z),c=f(x,y,z+e)-f(x,y,z-e),l=len(a,b,c)||1;return[a/l,b/l,c/l]};
 for(let k=0;k<Z-1;k++)for(let j=0;j<Y-1;j++)for(let i=0;i<X-1;i++){const o=at(i,j,k);let c=0,x=0,y=0,z=0;for(let a=0;a<3;a++){const b=(a+1)%3,d=(a+2)%3;for(let q=0;q<4;q++){const s=[0,0,0];s[b]=q&1;s[d]=q>>1;const p=o+s[0]+s[1]*step[1]+s[2]*step[2],u=v[p],w=v[p+step[a]];if(u<0===w<0)continue;s[a]=u/(u-w);c++;x+=s[0];y+=s[1];z+=s[2]}}
  if(!c)continue;let p=[lo[0]+(i+x/c)*cell,lo[1]+(j+y/c)*cell,lo[2]+(k+z/c)*cell],g=grad(...p);const d=max(-cell,min(cell,f(...p)));p=p.map((q,m)=>q-g[m]*d);g=grad(...p);id[o]=pos.length/3;pos.push(...p);nor.push(...g)}
 const tri=(a,b,c)=>{const A=a*3,B=b*3,C=c*3,ux=pos[B]-pos[A],uy=pos[B+1]-pos[A+1],uz=pos[B+2]-pos[A+2],wx=pos[C]-pos[A],wy=pos[C+1]-pos[A+1],wz=pos[C+2]-pos[A+2],s=(uy*wz-uz*wy)*(nor[A]+nor[B]+nor[C])+(uz*wx-ux*wz)*(nor[A+1]+nor[B+1]+nor[C+1])+(ux*wy-uy*wx)*(nor[A+2]+nor[B+2]+nor[C+2]);s<0?idx.push(a,c,b):idx.push(a,b,c)};
 for(let k=1;k<Z-1;k++)for(let j=1;j<Y-1;j++)for(let i=1;i<X-1;i++){const o=at(i,j,k);for(let a=0;a<3;a++){if(v[o]<0===v[o+step[a]]<0)continue;const b=step[(a+1)%3],d=step[(a+2)%3],q=[id[o],id[o-b],id[o-b-d],id[o-d]];if(q.some(m=>m<0))continue;tri(q[0],q[1],q[2]);tri(q[0],q[2],q[3])}}
 const g=new T.BufferGeometry(),uv=[];for(let i=0;i<pos.length;i+=3)uv.push(pos[i]/12,pos[i+1]/12);g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);return g}
const made=new Map(),once=(key,make)=>{if(!made.has(key))made.set(key,make());return made.get(key).clone()};

/* ---------- the head. 0 is the top of the neck. ---------- */
const FACE=carve(.55,melt(1,egg([0,6,-.1],[3.05,3.75,3.7]),egg([0,3.7,1.05],[2.4,3.1,2.75]),egg([0,1.75,2.3],[1.15,.9,1]),egg([-1.45,3.7,2.1],[1.1,1.2,1.2]),egg([1.45,3.7,2.1],[1.1,1.2,1.2])),egg([-1.3,5.25,4.35],[.95,.55,.75]),egg([1.3,5.25,4.35],[.95,.55,.75]));
const HEAD=melt(.45,FACE,bone([0,5.35,3.4],[0,3.95,4.25],.3,.5),egg([-.45,3.8,3.8],[.36,.3,.42]),egg([.45,3.8,3.8],[.36,.3,.42]),bone([-.6,2.72,3.5],[.6,2.72,3.5],.26),bone([-.45,2.3,3.4],[.45,2.3,3.4],.28),egg([-3,4.6,-.1],[.42,1.05,.7]),egg([3,4.6,-.1],[.42,1.05,.7]));
/** The front of the face at a spot, so eyes and brows sit right on it. */
const front=(x,y)=>{let z=6;for(let i=0;i<60;i++){const d=HEAD(x,y,z);if(d<.004)break;z-=max(.01,d*.8)}return z};
const strands=(f,n,a)=>(x,y,z)=>f(x,y,z)-a*sin(n*Math.atan2(x-.8,z+.6)+y*.5)*min(1,len(x-.8,z+.6)/2),ears=[egg([-3.3,4.35,.15],[1.1,1.35,1]),egg([3.3,4.35,.15],[1.1,1.35,1])];
const above=(h,back=0)=>(x,y,z)=>y-h-back*max(0,-z)*0,cap=(r=0,up=0)=>egg([0,6.25+up/2,-.45],[3.35+r,3.95+r+up/2,4.05+r]),brow=(y=3.35,z=4.7)=>egg([0,y,z],[2.95,4.5,3.75]);
const HAIR={
 short:()=>strands(carve(.4,melt(1,cap(.05,.25),egg([.5,9.4,1.3],[2.4,1,2.2])),brow(),...ears,above(2.7)),13,.07),
 part:()=>strands(carve(.35,melt(.9,cap(.08,.3),egg([-1.1,9.2,1.5],[2.2,1.15,2.1])),brow(3.5),bone([1.7,10.8,3.4],[1.5,10.7,-1.6],.3),...ears,above(2.4)),11,.08),
 bob:()=>strands(carve(.4,melt(1.2,cap(.25,.35),bone([-2.9,6.5,.1],[-2.9,1.7,.3],1.15,.95),bone([2.9,6.5,.1],[2.9,1.7,.3],1.15,.95),bone([0,5,-2.5],[0,1.7,-2.5],2.1,1.9)),brow(3.6),above(.9)),15,.09),
 bun:()=>strands(melt(.35,carve(.35,cap(-.02,.1),brow(3.9),...ears,above(2.5)),egg([0,8.7,-4.1],[1.75,1.65,1.6])),12,.05),
 tail:()=>strands(melt(.4,carve(.35,cap(0,.15),brow(3.7),...ears,above(2.5)),bone([0,7.9,-4],[0,6.2,-5.6],.85,1),bone([0,6.2,-5.6],[.3,-.6,-5.2],1,.45)),12,.07),
 curly:()=>{const f=carve(.5,melt(1,cap(.55,.8),egg([0,9.6,.8],[2.9,1.3,2.7])),brow(3.4,5),...ears,above(2.6));return(x,y,z)=>f(x,y,z)-.2*(sin(3.1*x+1)*sin(3.3*y)+sin(3.2*z+.6)*sin(2.9*x-y))},
 bald:()=>carve(.3,cap(-.12),egg([0,9.3,1.1],[2.9,3.4,4.4]),brow(3.2),...ears,above(2.7))};

/* ---------- how they sit and stand ---------- */
/** Elbow and wrist for each side, left (x below 0) then right, in a frame with the hips at 0. */
const POSES={
 table:[[[-9.4,11.4,7.2],[-4.4,11.3,14]],[[9.2,11.4,7.4],[4.9,11.3,14.6]]],
 fold:[[[-9.2,11.5,7.4],[-.6,11.5,12.6]],[[9.2,11.5,7.2],[2.4,12.6,10.6]]],
 write:[[[-9.6,11.4,7],[-3.2,11.3,13.2]],[[9.9,11.5,8.8],[5.6,11.6,16.4]]],
 chin:[[[-9.2,11.5,7.4],[-.4,11.4,12.2]],[[7.6,11.6,9.2],[3.7,19.6,7.4]]],
 cup:[[[-9.4,11.4,7],[-6.2,11.3,14.6]],[[9.4,11.6,8],[6.6,12.4,15.6]]],
 lap:[[[-9.2,8.6,2.6],[-4.6,4.6,9.6]],[[9.2,8.6,2.6],[4.6,4.6,9.8]]],
 stand:[[[-8.9,8.6,-.6],[-8.6,-.6,2.6]],[[8.9,8.6,-.6],[8.6,-.6,2.6]]],
 hips:[[[-8.9,8.6,-.6],[-8.6,-.6,2.6]],[[11.4,9.4,-1.8],[6.4,4.2,2.6]]]};
G.person=(o={})=>Rig.gear(k=>{
 const {color='#5b7f95',skin='#d9b08c',pants='#39424b',hair='#3b2c22',cut='short',sit=true,look=[0,0],lean=[0,0],fine=1}=o,pose=o.pose||(sit?'table':'stand'),hip=sit?19.6:35.6,[ls,lf]=lean,id=[pose,sit,lean,fine].join(),c=1/Math.sqrt(fine);
 /* the back tips over the hips, and takes the shoulders with it */
 const up=([x,y,z])=>{const a=x*cos(ls)-y*sin(ls),b=x*sin(ls)+y*cos(ls);return[a,b*cos(lf)-z*sin(lf),b*sin(lf)+z*cos(lf)]},W=(p,m=v=>v)=>{const q=m(p);return[q[0],q[1]+hip,q[2]]},B=p=>W(p,up),E=(p,r)=>egg(B(p),r),A=POSES[pose];
 const shirt=()=>{const f=[E([0,14.6,.1],[6.3,6.2,4]),E([0,8,.45],[5.5,6,4]),egg(W([0,2.2,.1]),[6,3.4,4.3])];for(const s of [0,1]){const S=s?1:-1,sh=B([S*6.5,17.9,-.1]),[el,wr]=A[s].map(p=>W(p));f.push(bone(B([S*1.4,20.3,-.5]),sh,1.75,1.95),bone(sh,el,2.05,1.65),bone(el,wr,1.7,1.25))}
  const g=melt(1.9,...f),neck=egg(B([0,22.6,.7]),[2.3,2.9,2.3]);return wrap(carve(.5,g,neck),[-13.5,hip-2,-8],[13.5,hip+23.5,19.5],1.12*c)};
 const pin=B([0,22.4,-.1]),neck=()=>{const a=B([0,17.6,-.6]);return wrap(bone(a,pin,2.2,1.75),a.map((v,i)=>min(v,pin[i])-2.8),a.map((v,i)=>max(v,pin[i])+2.8),1*c)};
 /** A hand: palm, two pads of fingers and a thumb. */
 const hand=n=>()=>{const S=n?1:-1,[el,wr]=A[n].map(p=>W(p)),d=wr.map((v,i)=>v-el[i]),l=len(...d),u=pose==='chin'&&n?[-.5,.8,-.3]:d.map(v=>v/l),flat=abs(u[1])<.5?-.35:0,q=(t,x=0,y=0)=>[wr[0]+u[0]*t+S*x,wr[1]+u[1]*t+y,wr[2]+u[2]*t];
  return wrap(melt(.8,bone(wr,q(1.6),1.05,1.1),bone(q(2),q(4.6,-.5,flat),1.05,.62),bone(q(2.2,.7),q(4.7,.5,flat),.95,.58),bone(q(1.2,-.8),q(3.3,-1.9),.6,.42)),wr.map((v,i)=>min(v,v+u[i]*5)-3),wr.map((v,i)=>max(v,v+u[i]*5)+3),.74*c)};
 const cloth=['cloth',{color}],body=['skinTone',{color:skin}],dark=['plastic',{color:'#1c2023',rough:.6}],locks=['cloth',{color:hair,rough:.7}];
 k.add(once('shirt'+id,shirt),cloth,0,0,0);k.add(once('neck'+id,neck),body,0,0,0);k.at(...B([0,20.7,.02]),[.24+lf,0,ls]).ring(cloth,2.3,.42,0,0,0,{axis:'y',seg:fine<1?12:22,thin:7});for(const n of [0,1])k.add(once('hand'+n+id,hand(n)),body,0,0,0);
 const h=k.at(...pin,[look[1]+lf*.4,look[0],-ls*.5]);h.add(once('head'+fine,()=>wrap(HEAD,[-4.2,-.4,-5],[4.2,10.6,5.6],.48*c)),body,0,0,0);h.add(once('hair'+cut+fine,()=>wrap(HAIR[cut](),[-5.4,-1.4,-7.4],[5.4,12.4,5.6],.6*c)),locks,0,0,0);
 for(const s of [-1,1]){h.ball(dark,.33,s*1.3,5.2,front(s*1.3,5.2)-.12,{seg:8}).scale.set(1.05,.95,.6);if(fine>=.7){const y=t=>6.15+.22*sin(t*PI)-t*.12,b=[0,.5,1].map(t=>[s*(.72+t*1.35),y(t),front(s*(.72+t*1.35),y(t))-.02]);h.tube(locks,b,.13,{bend:.5,seg:6})}}
 if(fine>=.7)h.tube(['skinTone',{color:new T.Color(skin).multiplyScalar(.56).getStyle()}],[-1,-.4,.4,1].map(x=>[x*.95,2.5+.16*x*x,front(x*.95,2.5+.16*x*x)+.01]),.07,{bend:.3,seg:6});
 /* legs and shoes */
 const legs=()=>{const f=[egg([0,hip+.6,0],[5.9,3.4,4.5])];for(const S of [-1,1]){const kn=sit?[S*4,hip+.7,15]:[S*3.5,19,.7],an=sit?[S*(pose==='cup'?3:4.2),3.6,pose==='cup'?13.5:16]:[S*3.9,3.4,-.2];f.push(bone([S*3,hip+.5,.6],kn,3.15,2.3),bone(kn,an,2.3,1.6))}return wrap(melt(1.1,...f),[-8.5,.6,-6],[8.5,hip+5,20],1.35*c)};k.add(once('legs'+[pose==='cup',sit,fine],legs),['cloth',{color:pants}],0,0,0);
 const shoe=()=>{const f=carve(.3,melt(1,egg([0,1.5,-.6],[1.55,1.7,1.9]),egg([.1,1.05,4.2],[1.65,1.25,3])),(x,y)=>y);return wrap(f,[-2.4,-.4,-3.4],[2.6,4,8.2],min(1.05,.92*c))};for(const S of [-1,1]){const x=sit?S*(pose==='cup'?3:4.2):S*3.9,z=sit?(pose==='cup'?14:16.4):.2;k.add(once('shoe'+fine,shoe),dark,x,.02,z,[0,S*.14,0])}
 if(sit){k.cyl(['wood',{color:'#8d6a48'}],8,1.4,0,hip-3.4,-.5,{seg:fine<1?18:30,bevel:.4});for(let i=0;i<3;i++){const f=i*2.094+.5;k.tube('steel',[[cos(f)*3,hip-3.8,sin(f)*3-.5],[cos(f)*7.4,.3,sin(f)*7.4-.5]],.5,{seg:8})}}});
})();
