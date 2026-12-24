/* city/borrow.js: the best parts of the "last light" draft that are more than light, redrawn with the town's own Pen. A plain script, one global: CityBorrow.
   Load it after the file that makes the Pen. p is a Pen, x and z are feet on the ground, rot turns the thing about y. A front faces +z when rot is 0.

   B=CityBorrow.houses        ways to keep a street from being ten times the same house: B.houses.forEach((o,i)=>B.house(p,x+i*70,z,0,o))
   B.house(p,x,z,rot,o)       a home with a hip roof, a front wing, a porch with a lit door, a garage, a chimney      o:{w,d,wall,roof,door,garage,wing,flip,seed}
   B.shop(p,x,z,rot,o)        a shopfront: lit window, striped awning, sign with its own light, cornice, flats above  o:{w,d,h,wall,awning,sign,seed}   h over 20 gives a second floor
   B.townHall(p,x,z,rot)      a town hall: steps, columns, a clock tower lit on four sides, a green metal roof. About 74 by 64 ft
   B.square(p,x,z,w,d)        the lawn in front of it: crossing walks, benches, lamps, trees along the edge
   B.trees(book,U)            tree crowns made of small clumps of leaves instead of balls. Takes the same lists the town keeps (cotton, yard, pine, sage), gives a group.
                              They hold up from near and cost a third of the triangles. Needs city/light.js
   B.rubble(p,shape,ground,cut)   loose rock at the foot of the two slopes, so the cut does not meet the floor in a ruled line. shape is CityLight.hills(...)
   B.road(high,line,half)     gives back a height function in which a road lies level in the hill, so it never breaks up on a slope
   B.bench(high,[[x,z,r]])    the same for round pads: a water tank, a pylon, a mine yard */
(function(){
'use strict';
const T=THREE,PI=Math.PI,HP=PI/2,clamp=(v,a=0,b=1)=>v<a?a:v>b?b:v,mix=(a,b,t)=>a+(b-a)*t,smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)};
const rng=s=>{let a=s>>>0;return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}};
const kit=()=>window.City.parts,WARM=[1,.60,.27];
/* The way a flat face looks, from three of its corners. */
const facing=(a,b,d)=>{const e=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],f=[d[0]-a[0],d[1]-a[1],d[2]-a[2]],n=[e[1]*f[2]-e[2]*f[1],e[2]*f[0]-e[0]*f[2],e[0]*f[1]-e[1]*f[0]],l=Math.hypot(...n)||1;return n.map(v=>v/l)};
const face=(p,a,b,c,d,col,k=0,o)=>p.quad(a,b,c,d,facing(a,b,d),col,k,o);

/** A hip roof: it slopes on all four sides. y is the top of the wall, h the rise. */
function hip(p,x,y,z,w,d,h,c,k,o={}){const e=o.over??1.7,X=w/2+e,Z=d/2+e,s=h/(Math.min(w,d)/2),b=y-e*s,long=w>=d,r=Math.abs(w-d)/2,P=long?[-r,y+h,0]:[0,y+h,r],Q=long?[r,y+h,0]:[0,y+h,-r],A=[-X,b,Z],B=[X,b,Z],C=[X,b,-Z],D=[-X,b,-Z],t={seed:o.seed||0};
 p.at(x,z,0,()=>{if(long){face(p,A,B,Q,P,c,k,t);face(p,C,D,P,Q,c,k,t);face(p,B,C,Q,Q,c,k,t);face(p,D,A,P,P,c,k,t)}else{face(p,A,B,P,P,c,k,t);face(p,C,D,Q,Q,c,k,t);face(p,B,C,Q,P,c,k,t);face(p,D,A,P,Q,c,k,t)}
  const f=o.trim||'#cfcbc0',th=.6;for(const [a,g] of [[A,B],[B,C],[C,D],[D,A]])face(p,[a[0],b-th,a[2]],[g[0],b-th,g[2]],g,a,f,0,{U:0,W:0})})}

const houses=[
 {wall:'#b8aa92',roof:'#5f5851',door:'#7c3a2a',w:44},{wall:'#a3a99f',roof:'#4f545b',door:'#2f4d63',w:40,flip:1},{wall:'#c3b79f',roof:'#6b5a4b',door:'#40583f',w:48,garage:0},
 {wall:'#97a1a6',roof:'#54504d',door:'#8a5a2c',w:42,wing:0},{wall:'#b79a7f',roof:'#5a5f63',door:'#23353f',w:46,flip:1,garage:0},{wall:'#aeb3a2',roof:'#665a50',door:'#6d2f36',w:38,wing:0,flip:1}];
function house(p,x,z,rot=0,o={}){
 const {K,WI}=kit(),w=o.w||44,d=o.d||28,h=9.6,m=o.flip?-1:1,wall=o.wall||'#b8aa92',roof=o.roof||'#5f5851',trim='#d9d4c6',s=o.seed||3,f=d/2,rise=d*.31;
 p.at(x,z,rot,()=>{p.shadeBox(0,0,w+2,d+2,h+5);p.box(0,0,0,w,h,d,wall,{wall:WI.home,skip:'t',seed:s});hip(p,0,h,0,w,d,rise,roof,K.shingle,{seed:s,trim});
  if(o.wing!==0){const W=w*.36,X=-m*w*.28,L=f+7;p.box(X,0,f+3.5,W,h,7,wall,{wall:WI.home,skip:'tn',seed:s+1});p.gable(X,h,f+7-L/2,L,W,W*.33,roof,{rot:HP,gc:wall,trim,seed:s})}
  if(o.garage!==0){const X=m*(w/2+10);p.shadeBox(X,1,21,24,11);p.box(X,0,1,20,h-.6,23,wall,{wall:{all:WI.stucco},skip:'t',seed:s+2});p.gable(X,h-.6,1,24,20,5.6,roof,{rot:HP,gc:wall,trim,seed:s});p.box(X,.1,12.65,16,7.4,.3,'#bdb9ad',{wall:K.louver,seed:9,skip:'n'});p.flat(X-8.5,12.8,X+8.5,f+30,.1,'#74736d',K.foot)}
  // The porch: one step up, two posts, a low roof, a lit door.
  const D=m*w*.10,pw=w*.40;p.box(D,0,f+3.4,pw,.75,6.8,'#96928a');for(const q of [-1,1])p.box(D+q*(pw/2-.7),.75,f+6.1,.55,h-2.2,.55,trim);face(p,[D-pw/2-.8,h-1.5,f+7.4],[D+pw/2+.8,h-1.5,f+7.4],[D+pw/2+.8,h+.7,f-.4],[D-pw/2-.8,h+.7,f-.4],roof,K.shingle,{seed:s});p.box(D,h-2.1,f+7.2,pw+1.6,.7,.4,trim);
  p.box(D,.75,f+.1,3.4,7,.3,o.door||'#7c3a2a');p.box(D+2.6,6.2,f+.3,.5,.9,.5,'#ffdca0',{wall:K.glow,g:230});p.glowAt(D,f+7,18,WARM,1.0);p.halo(D+2.6,6.7,f+1,4,WARM,.55);p.flat(D-1.8,f+6.8,D+1.8,f+28,.1,'#86837b',K.foot);
  p.box(-m*w*.36,h,-d*.16,2.8,rise+3.4,3.4,'#8a5a48',{wall:WI.brick});p.condenser(-m*(w/2+3),0,-d*.2,1)});return p}

function shop(p,x,z,rot=0,o={}){
 const {K,WI}=kit(),w=o.w||34,d=o.d||52,h=o.h||17,two=h>20,f=d/2,c=o.wall||'#8e5f4d',aw=o.awning??'#2f4b50',trim=o.trim||'#c6bda9',s=o.seed||5;
 p.at(x,z,rot,()=>{p.shadeBox(0,0,w,d,h);p.block(0,0,0,w,h,d,c,{wall:{all:WI.brick,s:two?WI.flat:WI.brick},par:3.2,capc:trim,seed:s});
  // The ground floor is glass, with a real room behind it. Two piers, a base, a beam above.
  p.box(0,0,f+.35,w-2.2,13,.7,'#3a3f3e',{wall:{all:0,s:WI.shop},seed:s+1,skip:'n'});for(const q of [-1,1])p.box(q*(w/2-.9),0,f+.7,1.8,13.4,1.4,trim,{skip:'n'});p.box(0,13,f+.8,w,1,1.6,trim,{skip:'n'});
  p.box(0,13.9,f+.55,w*.74,2.1,.7,'#23282a',{skip:'n'});p.box(0,14.35,f+.95,w*.50,1.15,.14,o.sign||'#ffdca6',{wall:K.glow,g:150,skip:'n'});for(const q of [-.26,0,.26]){p.bar([q*w,17.3,f+.4],[q*w,17.2,f+2.4],.16,'#22282a');p.halo(q*w,16.8,f+2.5,2.4,WARM,.5)}
  if(aw){const n=Math.max(5,Math.round((w-3)/2.4)),a=(w-3)/n;for(let i=0;i<n;i++){const X=-(w-3)/2+i*a,k=i%2?'#d8cfb8':aw;face(p,[X,9.4,f+6.4],[X+a,9.4,f+6.4],[X+a,12.6,f+1.1],[X,12.6,f+1.1],k,0,{U:0,W:0});face(p,[X,8.5,f+6.4],[X+a,8.5,f+6.4],[X+a,9.4,f+6.4],[X,9.4,f+6.4],k,0,{U:0,W:0})}}
  p.box(0,h+2.3,f+.55,w+.8,1.1,1.5,trim,{skip:'n'});const n=Math.round(w/2.6);for(let i=0;i<n;i++)p.box(-w/2+(i+.5)*w/n,h+1.3,f+.45,.9,1,.9,trim,{skip:'nt'});
  p.glowAt(0,f+9,17,WARM,1.25,{w:w-10,d:6});p.rtu(-w*.12,h,-d*.12,.85,s%2?0:PI)});return p}

function townHall(p,x,z,rot=0,o={}){
 const {K,WI}=kit(),S=o.wall||'#b39c7c',trim='#d6ccb4',G='#5b7a70';
 p.at(x,z,rot,()=>{p.shadeBox(0,0,72,52,28);p.block(0,0,0,70,24,50,S,{wall:{all:WI.library},par:2.4,capc:trim,seed:2});p.box(0,0,0,71.4,2.6,51.4,'#8d8371',{skip:'t'});
  for(let i=0;i<5;i++)p.box(0,0,36.4-i*1.3,30-i*.6,.55*(i+1),4,'#a39b89',{skip:'n'});for(const q of [-11.4,-3.8,3.8,11.4]){p.cyl(q,2.75,32.6,1.25,15.6,trim,{seg:12,r2:1.05,cap:false});p.box(q,18.35,32.6,3,.9,3,trim);p.box(q,2.75,32.6,3.1,.7,3.1,trim)}
  p.box(0,19.2,30.4,28,2.4,11,trim,{under:1});p.gable(0,21.6,29.6,13.4,28,6.4,G,{rot:HP,k:K.seam,gc:'#cbbfa6',trim});p.box(0,2.75,25.4,6.4,11,.5,'#ffd9a0',{wall:K.glow,g:70,skip:'n'});p.box(0,2.75,25.8,.5,11,.3,'#3b2c20',{skip:'n'});
  // The tower: a clock on each side, lit from behind, under a green metal roof.
  p.box(0,24,3,17,23,17,S,{wall:WI.stucco,skip:'t'});p.box(0,31.4,3,18,1,18,trim);p.box(0,46,3,19,1.6,19,trim);
  for(let q=0;q<4;q++)p.at(0,3,q*HP,()=>{const n=20,R=4.6,y=39,F=8.6,g=(a,r,e)=>[Math.sin(a)*r,y+Math.cos(a)*r,F+e];for(let i=0;i<n;i++){const a=i/n*2*PI,b=(i+1)/n*2*PI;p.tri(g(0,0,.12),g(b,R,.12),g(a,R,.12),[0,0,1],'#ffe9c4',K.glow,{g:62});p.quad(g(b,R,.2),g(a,R,.2),g(a,R+.7,.2),g(b,R+.7,.2),[0,0,1],'#4a4238',0,{U:0,W:0})}
   for(let i=0;i<12;i++){const a=i/12*2*PI,u=[Math.cos(a)*.17,-Math.sin(a)*.17];const A=g(a,3.5,.2),B=g(a,4.3,.2);p.quad([A[0]-u[0],A[1]-u[1],A[2]],[A[0]+u[0],A[1]+u[1],A[2]],[B[0]+u[0],B[1]+u[1],B[2]],[B[0]-u[0],B[1]-u[1],B[2]],[0,0,1],'#2b241d',0,{U:0,W:0})}
   for(const [a,l,b] of [[.62*PI*2,2.5,.30],[.12*PI*2,3.7,.20]]){const u=[Math.cos(a)*b,-Math.sin(a)*b],A=g(a,-.6,.26),B=g(a,l,.26);p.quad([A[0]-u[0],A[1]-u[1],A[2]],[A[0]+u[0],A[1]+u[1],A[2]],[B[0]+u[0]*.5,B[1]+u[1]*.5,B[2]],[B[0]-u[0]*.5,B[1]-u[1]*.5,B[2]],[0,0,1],'#17130f',0,{U:0,W:0})}
   p.halo(0,y,F+2.5,11,WARM,.30)});
  p.at(0,3,0,()=>hip(p,0,47.6,0,17,17,15,G,K.seam,{over:1.5,trim}));p.bar([0,62,3],[0,71,3],.4,'#c4a660');
  p.glowAt(0,42,24,WARM,1.15,{w:26,d:6});for(const q of [-1,1]){p.halo(q*8,17,34.5,4,WARM,.5);p.lamp(q*20,46,0,{h:13,arm:0,k:.8,r:38})}for(const q of [-24,24])p.rtu(q,24,-12,.95,0)});return p}

function square(p,x,z,w=170,d=110){
 const {K}=kit();p.at(x,z,0,()=>{p.flat(-w/2,-d/2,w/2,d/2,.09,'#3f5236',K.lot,{seed:1});const a=[w/2,d/2],l=Math.hypot(...a),n=[-a[1]/l*3.4,a[0]/l*3.4];
  for(const q of [-1,1])p.quad([-a[0]-n[0]*q,.13,-a[1]*q-n[1]],[-a[0]+n[0]*q,.13,-a[1]*q+n[1]],[a[0]+n[0]*q,.13,a[1]*q+n[1]],[a[0]-n[0]*q,.13,a[1]*q-n[1]],[0,1,0],'#8b867a',K.lot,{seed:3,U:0,W:0});p.disc(0,.15,0,15,'#8f8a7d',K.lot,{seed:3});
  // A round bed in the middle, benches around it, a lamp at each end of a walk.
  p.cyl(0,0,0,6,1.7,'#a39b89',{seg:16});p.cyl(0,1.7,0,5,1.1,'#45573a',{seg:10,r2:3.4,k:K.leaf});for(let i=0;i<4;i++)p.at(0,0,i*HP+PI/4,()=>{p.box(0,0,12,6,1.5,1.7,'#6b5138');p.box(0,1.5,12.8,6,1.7,.3,'#6b5138')});
  for(const i of [-1,1])for(const j of [-1,1]){p.lamp(i*w*.23,j*d*.23+5*i*j,0,{h:13,arm:0,k:.75,r:38});p.tree(i*w*.38,j*d*.12,.9);p.tree(i*w*.13,j*d*.40,1.05);p.tree(i*w*.29,j*d*.43,.85)}});return p}

/* ---------- trees ---------- */
/* A crown is a cloud of small cards. Each card is a clump of leaves cut out by noise, and all of them are lit as one round crown. */
function crown(spec,trunk,seed){
 const r=rng(seed),P=[],N=[],Q=[],A=[],I=[],V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
 for(const [a,b,w0,w1] of trunk){const d=V(b[0]-a[0],b[1]-a[1],b[2]-a[2]).normalize(),u=(Math.abs(d.y)>.95?V(1,0,0):V(0,1,0)).cross(d).normalize(),v=d.clone().cross(u),m=P.length/3,n=5;for(let i=0;i<=n;i++){const f=i/n*2*PI,c=[u.x*Math.cos(f)+v.x*Math.sin(f),u.y*Math.cos(f)+v.y*Math.sin(f),u.z*Math.cos(f)+v.z*Math.sin(f)];for(const [e,w] of [[a,w0],[b,w1]]){P.push(e[0]+c[0]*w,e[1]+c[1]*w,e[2]+c[2]*w);N.push(...c);Q.push(0,0);A.push(0,0,.7,0)}if(i<n){const k=m+i*2;I.push(k,k+2,k+3,k,k+3,k+1)}}}
 for(const [x,y,z,rx,ry,rz,n,size] of spec)for(let i=0;i<n;i++){const u=r()*2-1,f=r()*2*PI,k=Math.sqrt(1-u*u),d=[k*Math.cos(f),u,k*Math.sin(f)],R=.55+.45*Math.sqrt(r()),C=[x+d[0]*rx*R,y+d[1]*ry*R,z+d[2]*rz*R],nn=V(d[0]+(r()-.5)*1.1,d[1]+(r()-.5)*1.1,d[2]+(r()-.5)*1.1).normalize(),a=V(r()-.5,r()-.5,r()-.5).cross(nn).normalize(),b=nn.clone().cross(a),S=size*(.75+r()*.5),ao=clamp(.34+.40*(u*.5+.5)+.30*(R-.55)/.45),s=[r()*9,r()*9],m=P.length/3;
  for(const [e,g] of [[-1,-1],[1,-1],[1,1],[-1,1]]){P.push(C[0]+(a.x*e+b.x*g)*S,C[1]+(a.y*e+b.y*g)*S*.85,C[2]+(a.z*e+b.z*g)*S);N.push(...d);Q.push(e,g);A.push(s[0],s[1],ao,1)}I.push(m,m+1,m+2,m,m+2,m+3)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setAttribute('uv',new T.Float32BufferAttribute(Q,2));g.setAttribute('aS',new T.Float32BufferAttribute(A,4));g.setIndex(I);return g}
const KINDS={
 cotton:[()=>crown([[0,18.6,0,8.2,8.2,8.2,25,4.0],[5.2,13.6,2.6,5.8,4.6,5.6,10,3.5],[-5.4,14.2,-2.4,5.8,4.8,5.6,10,3.5],[1,12.6,-5.4,5.2,4,4.8,7,3.3]],[[[0,0,0],[.5,11,0],.95,.62],[[.5,10,0],[4.6,17,1.6],.5,.2],[[.5,10,0],[-4.6,18,-1.6],.5,.2]],3),[.130,.142,.058],r=>r()>.70?[1.55,1.06,.45]:[.85+r()*.3,.9+r()*.22,.85]],
 yard:[()=>crown([[0,13.8,0,7.2,6.9,7.2,20,3.7],[3.8,10.6,-2.2,4.6,3.8,4.4,7,3.1],[-4,11,2.4,4.6,3.8,4.4,7,3.1]],[[[0,0,0],[.3,9,0],.8,.45]],13),[.078,.112,.052],r=>r()>.84?[1.75,1.0,.55]:[.82+r()*.32,.88+r()*.26,.84]],
 pine:[()=>crown([[0,5.4,0,5.4,4.9,5.3,14,3.6]],[],21),[.056,.080,.050],r=>[.75+r()*.4,.82+r()*.32,.8+r()*.24]],
 sage:[()=>crown([[0,1.1,0,2.4,1.3,2.4,8,1.25]],[],5),[.096,.112,.086],r=>[.75+r()*.45,.78+r()*.4,.75+r()*.35]]};
const LV=`attribute vec4 aS;varying vec2 q;varying vec3 vW,vN,vT;varying vec4 vS;varying float vU;void main(){q=uv;vS=aS;vT=vec3(1.);
#ifdef USE_INSTANCING_COLOR
 vT=instanceColor;
#endif
 vec4 p=instanceMatrix*vec4(position,1.);vN=mat3(instanceMatrix)*normal;vW=p.xyz;vU=p.y-instanceMatrix[3].y;gl_Position=projectionMatrix*viewMatrix*p;}`;
function trees(book,U){
 const L=window.CityLight,G=new T.Group();G.name='trees';
 for(const k in KINDS){const list=book[k];if(!list?.length)continue;const [make,c,tint]=KINDS[k],r=rng(5),o=new T.Object3D(),C=new T.Color();
  const m=new T.InstancedMesh(make(),new T.ShaderMaterial({uniforms:U,defines:{LEAF:`vec3(${c.map(v=>v.toFixed(4))})`},side:T.DoubleSide,vertexShader:LV,fragmentShader:`uniform sampler2D tN,tPool;uniform vec4 uArea;uniform vec3 uSunC;${L.glsl.uniforms}${L.glsl.air}
   varying vec2 q;varying vec3 vW,vN,vT;varying vec4 vS;varying float vU;void main(){if(length(cameraPosition-vW)<30.)discard;vec3 N=normalize(vN+vec3(0.,.35,0.)),V=normalize(cameraPosition-vW),c=vec3(.050,.036,.026);float ao=vS.z,leaf=vS.w;
    if(leaf>.5){float r=length(q),n=texture2D(tN,q*.34+vS.xy).b*.45+texture2D(tN,q*.95+vS.yx).b*.35+texture2D(tN,q*2.1+vS.xy*1.7).b*.20;if(r*r*.9+(.5-n)*2.1>.62)discard;c=LEAF*1.35*vT*(.25+1.5*n);}
    vec4 pl=texture2D(tPool,(vW.xz-uArea.xy)*uArea.zw);float west=max(dot(N.xz,normalize(uSun.xz)),0.),nv=abs(dot(N,V)),d=length(cameraPosition-vW);
    vec3 l=amb(N)*ao+uSunC*max(dot(N,uSun)*.7+.3,0.)*lastSun(vW)*ao+vec3(.30,.150,.075)*west*ao*smoothstep(3.,16.,vU)+vec3(.030,.040,.050)*ao+pl.rgb*mix(1.3,2.6,smoothstep(420.,1900.,d))*exp(-vU/20.)*(.35+.65*ao);
    gl_FragColor=vec4(air(c*l+vec3(1.,.47,.22)*pow(1.-nv,3.)*west*.04*ao*leaf,vW),1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`}),list.length);
  list.forEach(([x,y,z,s],i)=>{o.position.set(x,y-.3,z);o.rotation.set(0,r()*6.3,0);o.scale.set(s*(.9+r()*.25),s*(.85+r()*.4),s*(.9+r()*.25));o.updateMatrix();m.setMatrixAt(i,o.matrix);m.setColorAt(i,C.setRGB(...tint(r)))});m.frustumCulled=false;m.name=k;G.add(m)}
 return G}

/* ---------- the land ---------- */
/** Loose rock where the slopes of the cut meet its floor. */
function rubble(p,shape,ground,cut,n=130){const r=rng(17),z1=cut.z+260;for(let i=0;i<n;i++){const z=mix(cut.z+6,z1,Math.pow(r(),1.4)),left=r()<.55,mid=(cut.x0+cut.x1)/2;let x=mid;for(let s=0;s<90;s++){x+=left?-9:9;if(shape.open(x,z)<.97)break}x+=(left?1:-1)*(r()*r()*52-6);const s=2+r()*r()*r()*13,y=ground(x,z)-s*.3,g=new T.IcosahedronGeometry(1,0).attributes.position,a=[];for(let j=0;j<g.count;j++){const X=g.getX(j),Y=g.getY(j),Z=g.getZ(j),k=.8+.35*Math.sin(X*7.1+i)*Math.cos(Z*5.3+Y*4.1+i);a.push([x+X*s*1.25*k,y+(Y+.6)*s*.8*k,z+Z*s*k])}
  const c=['#5b4d43','#6a584a','#4d4640'][i%3];for(let j=0;j<a.length;j+=3)p.tri(a[j],a[j+1],a[j+2],facing(a[j],a[j+1],a[j+2]),c,0)}return p}
const nearest=(L,x,z)=>{let best=1e9,X=0,Z=0;for(let i=1;i<L.length;i++){const [ax,az]=L[i-1],[bx,bz]=L[i],dx=bx-ax,dz=bz-az,t=clamp(((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz||1)),px=ax+dx*t,pz=az+dz*t,d=Math.hypot(x-px,z-pz);if(d<best){best=d;X=px;Z=pz}}return[best,X,Z]};
/** Cut and fill: across the road the ground is level, then it runs back into the slope within 'fall' feet. */
function road(high,line,half=16,fall=38){const x0=Math.min(...line.map(q=>q[0]))-half-fall,x1=Math.max(...line.map(q=>q[0]))+half+fall,z0=Math.min(...line.map(q=>q[1]))-half-fall,z1=Math.max(...line.map(q=>q[1]))+half+fall;return(x,z)=>{const h=high(x,z);if(x<x0||x>x1||z<z0||z>z1)return h;const [d,X,Z]=nearest(line,x,z);return d>half+fall?h:mix(high(X,Z),h,smooth(half,half+fall,d))}}
function bench(high,pads){const y=pads.map(([x,z])=>high(x,z));return(x,z)=>{let h=high(x,z);pads.forEach(([X,Z,r],i)=>{const d=Math.hypot(x-X,z-Z);if(d<r*2.1)h=mix(y[i],h,smooth(r,r*2.1,d))});return h}}

window.CityBorrow={houses,house,shop,townHall,square,trees,rubble,road,bench,hip};
})();
