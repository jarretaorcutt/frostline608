/* Inside the gold mine, part 2: the rock. One function says how far a point is from the rock, and everything comes from it:
   the walls and the back (miners say back, not ceiling), where a bolt plate sits, how the mesh hangs, the ruts in the road.
   Feet. x and z are the mine's own, y is height over the floor of the level. Nothing here is built until a room asks for it. */
(function(){
'use strict';
const W=window.InsideWorlds&&window.InsideWorlds.mine,T=typeof THREE==='undefined'?null:THREE,Rig=window.Rig,In=window.Inside;if(!W||!In)return;
const M=In.mine||(In.mine={zones:{}}),hyp=Math.hypot,clamp=(v,a,b)=>v<a?a:v>b?b:v,mix=(a,b,t)=>a+(b-a)*t,ease=(a,b,v)=>{const t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t)};

/* ---------- broken faces ---------- */
/* Blasted rock breaks along flat faces. So the noise is flat pieces with sharp edges between them: every cube of a grid is cut in six wedges and each wedge is a plane. */
const RND=(()=>{let a=9173;const r=()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};return Float32Array.from({length:4096},r)})();
const at=(i,j,k)=>RND[(Math.imul(i,73856093)^Math.imul(j,19349663)^Math.imul(k,83492791))>>>3&4095];
function facet(x,y,z){
 const i=Math.floor(x),j=Math.floor(y),k=Math.floor(z),a=x-i,b=y-j,c=z-k,o=at(i,j,k),e=at(i+1,j+1,k+1);let p,q;
 if(a>=b){if(b>=c){p=at(i+1,j,k);q=at(i+1,j+1,k);return o+(p-o)*a+(q-p)*b+(e-q)*c}if(a>=c){p=at(i+1,j,k);q=at(i+1,j,k+1);return o+(p-o)*a+(q-p)*c+(e-q)*b}p=at(i,j,k+1);q=at(i+1,j,k+1);return o+(p-o)*c+(q-p)*a+(e-q)*b}
 if(a>=c){p=at(i,j+1,k);q=at(i+1,j+1,k);return o+(p-o)*b+(q-p)*a+(e-q)*c}if(b>=c){p=at(i,j+1,k);q=at(i,j+1,k+1);return o+(p-o)*b+(q-p)*c+(e-q)*a}p=at(i,j,k+1);q=at(i,j+1,k+1);return o+(p-o)*c+(q-p)*b+(e-q)*a}
/** Slow round noise, 0 to 1. */
function cloud(x,y,z){const i=Math.floor(x),j=Math.floor(y),k=Math.floor(z),s=t=>t*t*(3-2*t),a=s(x-i),b=s(y-j),c=s(z-k),f=(u,v)=>mix(at(i,j+u,k+v),at(i+1,j+u,k+v),a);return mix(mix(f(0,0),f(1,0),b),mix(f(0,1),f(1,1),b),c)}
// The layers of the rock lean about 25 degrees, so the slabs do too.
const BA=.42,BB=.31,ca=Math.cos(BA),sa=Math.sin(BA),cb=Math.cos(BB),sb=Math.sin(BB);
const bed=(x,y,z,o)=>{const u=x*ca+y*sa,v=-x*sa+y*ca;o[0]=u;o[1]=v*cb+z*sb;o[2]=-v*sb+z*cb;return o},Q=[0,0,0];
/** How far the blast went past the line, in feet. spray: 0 bare rock, 1 under sprayed concrete. */
function broken(x,y,z,spray){
 bed(x,y,z,Q);const big=facet(Q[0]/6.1+3.7,Q[1]/3.1,Q[2]/6.4),mid=facet(Q[2]/2.5+9.1,Q[1]/1.25,Q[0]/2.3),raw=-.45+1.75*big+.62*mid;
 return spray>.99?.1+.75*cloud(x/5,y/4,z/5)+.1*mid:spray<.01?raw:mix(raw,.1+.62*big+.45*cloud(x/5,y/4,z/5)+.1*mid,spray)}

/* ---------- the tunnels as one shape ---------- */
const TU=W.TUN.map(t=>({...t,r:t.w/2,hs:t.h*.5,b:[Math.min(...t.pts.map(p=>p[0]))-t.w,Math.max(...t.pts.map(p=>p[0]))+t.w,Math.min(...t.pts.map(p=>p[1]))-t.w,Math.max(...t.pts.map(p=>p[1]))+t.w]}));
/** Feet from a point to the line one tunnel was drawn on. Less than zero is inside. Straight sides, then an arch. */
const SIDE=[0,0];
function plan(t,x,z){   // seen from above: feet to the center line, and feet past the end of the tunnel
 let best=1e9,end=-1e9;const p=t.pts,n=p.length-1;
 for(let i=0;i<n;i++){const a=p[i],b=p[i+1],u=b[0]-a[0],v=b[1]-a[1],l2=u*u+v*v;let k=((x-a[0])*u+(z-a[1])*v)/l2;if(k<0)k=0;const last=i===n-1&&t.end;if(k>1&&!last)k=1;const dx=x-a[0]-u*k,dz=z-a[1]-v*k,q=dx*dx+dz*dz;if(q<best){best=q;end=last?(k-1)*Math.sqrt(l2):-1e9}}
 SIDE[0]=Math.sqrt(best);SIDE[1]=end;return SIDE}
function arch(t,s,end,y){let d;if(y<=t.hs)d=s-t.r;else{const a=s/t.r,b=(y-t.hs)/(t.h-t.hs),r=Math.sqrt(a*a+b*b),e=a/t.r,f=b/(t.h-t.hs);d=r<.4?-3:(r-1)*r/Math.sqrt(e*e+f*f)}return end>d?end:d}
const tun=(t,x,y,z)=>{const q=plan(t,x,z);return arch(t,q[0],q[1],y)};
/** All of them joined. Gives the distance and how much sprayed concrete is on the rock there. */
const R0={d:0,shot:0};
/** A column of points over one spot: [tunnel, feet from its line, feet past its end], only the tunnels that come near. */
function column(x,z,list=TU){const out=[];for(const t of list){if(x<t.b[0]||x>t.b[1]||z<t.b[2]||z>t.b[3])continue;const q=plan(t,x,z);if(q[0]-t.r<6&&q[1]<6)out.push([t,q[0],q[1]])}return out}
function join(col,y){
 if(!col.length){R0.d=9;R0.shot=0;return R0}if(col.length===1){const c=col[0];R0.d=arch(c[0],c[1],c[2],y);R0.shot=c[0].shot;return R0}
 let d=1e9,w=0,s=0;for(const c of col){const q=arch(c[0],c[1],c[2],y),e=Math.exp(-2*clamp(q,-6,20)),h=clamp(.5+.5*(d-q)/1.3,0,1);w+=e;s+=e*c[0].shot;d=d>1e8?q:mix(d,q,h)-1.3*h*(1-h)}
 R0.d=d;R0.shot=s/w;return R0}
const open=(x,y,z,list)=>join(column(x,z,list),y);
const spray=(shot,x,y,z)=>shot>.98?1:shot<.02?0:ease(.42,.58,shot+(cloud(x/11+5,y/9,z/11)-.5)*1.05+(cloud(x/2.7,y/2.2+9,z/2.7)-.5)*.3+(y-6)*.045);   // more of it overhead, ragged at the edge
/** Feet to the rock itself. */
const solid=(o,x,y,z)=>{const d=o.d;return d>3||d<-2.5?d-.5:d-broken(x,y,z,spray(o.shot,x,y,z))};
const rock=(x,y,z,list)=>solid(open(x,y,z,list),x,y,z);
/** Walk from a point along a direction until the rock is there. Gives the feet walked. */
function reach(x,y,z,dx,dy,dz,max=16){let t=0;for(let i=0;i<60&&t<max;i++){const d=rock(x+dx*t,y+dy*t,z+dz*t);if(d>-.03)return t;t+=Math.max(.05,-d*.6)}return t}

/* ---------- from the function to a surface ---------- */
const CELL=.56,TOP=33,LOW=-1.2;   // size of one step, steps up, and how far under the road the walls go
/** One block of rock as plain lists. x0,z0 count in cells, n cells wide. Null when there is no rock face in it. */
function block(x0,z0,n){
 const c=CELL,m=n+3,h=TOP+1,V=new Float32Array(m*m*h),ix=(i,j,k)=>(k*m+i)*h+j,bx=[(x0-2)*c,(x0+n+1)*c],bz=[(z0-2)*c,(z0+n+1)*c];
 const list=TU.filter(t=>bx[1]>t.b[0]&&bx[0]<t.b[1]&&bz[1]>t.b[2]&&bz[0]<t.b[3]);if(!list.length)return null;
 for(let k=0;k<m;k++)for(let i=0;i<m;i++){const x=(x0+i-1)*c,z=(z0+k-1)*c,col=column(x,z,list),o=ix(i,0,k);if(!col.length){V.fill(9,o,o+h);continue}for(let j=0;j<h;j++){const y=LOW+j*c;V[o+j]=solid(join(col,y),x,y,z)}}
 const pos=[],nor=[],rk=[],idx=[],id=new Int32Array(m*m*h).fill(-1);
 const point=(i,j,k)=>{const at=ix(i,j,k);if(id[at]>=0)return id[at];let sx=0,sy=0,sz=0,cnt=0;const cut=(a,b,x,y,z,dx,dy,dz)=>{if(a<0===b<0)return;const t=a/(a-b);sx+=x+dx*t;sy+=y+dy*t;sz+=z+dz*t;cnt++};
  const g=(a,b,q)=>V[ix(i+a,j+b,k+q)];for(let a=0;a<2;a++)for(let b=0;b<2;b++){cut(g(0,a,b),g(1,a,b),0,a,b,1,0,0);cut(g(a,0,b),g(a,1,b),a,0,b,0,1,0);cut(g(a,b,0),g(a,b,1),a,b,0,0,0,1)}
  const x=(x0+i-1+sx/cnt)*c,y=LOW+(j+sy/cnt)*c,z=(z0+k-1+sz/cnt)*c,e=.16,o=rock(x,y,z,list);let nx=rock(x+e,y,z,list)-o,ny=rock(x,y+e,z,list)-o,nz=rock(x,y,z+e,list)-o;const l=-1/(hyp(nx,ny,nz)||1);
  const q=open(x,y,z,list),sp=spray(q.shot,x,y,z),deep=ease(-.35,1.7,q.d);   // how deep in a pocket: pockets are darker
  pos.push(x,y,z);nor.push(nx*l,ny*l,nz*l);rk.push(sp,1-.72*deep,ease(.6,.78,cloud(x/7+2,y/30,z/7)));return id[at]=pos.length/3-1};
 const face=(a,b,d,e,flip)=>{const g=(p,q)=>(pos[p*3]-pos[q*3])**2+(pos[p*3+1]-pos[q*3+1])**2+(pos[p*3+2]-pos[q*3+2])**2;if(g(a,d)<=g(b,e))flip?idx.push(a,d,b,a,e,d):idx.push(a,b,d,a,d,e);else flip?idx.push(a,e,b,b,e,d):idx.push(a,b,e,b,d,e)};
 for(let k=1;k<=n;k++)for(let i=1;i<=n;i++)for(let j=1;j<h-1;j++){const v=V[ix(i,j,k)],s=v<0,x=(x0+i-1)*c,z=(z0+k-1)*c;if(hyp(x-W.SX,z-W.SZ)<W.SR+.9)continue;   // the shaft has its own walls
  if(s!==V[ix(i+1,j,k)]<0)face(point(i,j-1,k-1),point(i,j,k-1),point(i,j,k),point(i,j-1,k),s);
  if(s!==V[ix(i,j+1,k)]<0)face(point(i-1,j,k-1),point(i-1,j,k),point(i,j,k),point(i,j,k-1),s);
  if(s!==V[ix(i,j,k+1)]<0)face(point(i-1,j-1,k),point(i,j-1,k),point(i,j,k),point(i-1,j,k),s)}
 if(!idx.length)return null;
 const inside=(x,y,z)=>{const a=x/c-x0+1,b=(y-LOW)/c,d=z/c-z0+1;if(a<0||b<0||d<0||a>m-1.01||b>h-1.01||d>m-1.01)return-1;const i=a|0,j=b|0,k=d|0,u=a-i,v=b-j,w=d-k,o=ix(i,j,k),p=o+h,q=o+m*h,r=q+h;return mix(mix(mix(V[o],V[o+1],v),mix(V[p],V[p+1],v),u),mix(mix(V[q],V[q+1],v),mix(V[r],V[r+1],v),u),w)};
 return{pos,nor,rk,idx,...(M.bake?M.bake(pos,nor,inside):{})}}
const N=46;   // cells to a block, about 26 ft
/** Every block of the level: [x0,z0]. */
function blocks(){const l=[];for(let i=Math.floor(-128/CELL/N);i<=Math.ceil(122/CELL/N);i++)for(let k=Math.floor(-68/CELL/N);k<=Math.ceil(54/CELL/N);k++){const a=(i+.5)*N*CELL,b=(k+.5)*N*CELL;let d=1e9;for(const t of TU)d=Math.min(d,W.gap(t,a,b));if(d<N*CELL*.72)l.push([i*N,k*N])}return l}

/* ---------- the road ---------- */
/** Height of the muck over the level's floor. Two ruts from the loaders, and loose rock heaped along the walls. */
function road(x,z){
 let s=1e9,g=1e9;for(const t of TU){const q=W.gap(t,x,z);if(q<g){g=q;s=q+t.w/2}}
 const n=cloud(x/3.1,4,z/3.1),f=cloud(x/.9+7,2,z/.9),rut=Math.exp(-(((s-3.05)/.62)**2)),wide=cloud(x/13,1,z/13);
 return-.02+.1*(n-.5)+.035*(f-.5)-rut*(.1+.13*wide)+ease(-2.6,.1,g)*(.35+.75*cloud(x/4+1,3,z/4)+.28*facet(x/1.3,1,z/1.3))}
const POOL=-.085;   // the height water stands at

Object.assign(M,{rock,open,reach,facet,cloud,block,blocks,road,TU,CELL,N,POOL,RND});if(!T)return;

/* ================================================================ how it looks ================================================================ */
/* A tile of small broken faces at two sizes. Red and green: how each face leans. Blue: its shade. Alpha: 0 in the crack between two faces. */
let tile=null;
function faces(){
 if(tile)return tile;const S=512,a=new Uint8Array(S*S*4),lay=(C,seed,lean)=>{const r=i=>RND[(i*7919+seed*104729>>>0)%4096],p=[];for(let i=0;i<C*C;i++){const t=r(i*5+2)*6.283,l=Math.sqrt(r(i*5+3))*lean;p.push([r(i*5),r(i*5+1),Math.cos(t)*l,Math.sin(t)*l,r(i*5+4)])}
  return(x,y,o)=>{const u=x/S*C,v=y/S*C,i=Math.floor(u),j=Math.floor(v);let d1=9,d2=9,b=0;for(let m=-1;m<2;m++)for(let n=-1;n<2;n++){const q=p[((j+m+C)%C)*C+(i+n+C)%C],dx=i+n+q[0]-u,dy=(j+m+q[1]-v)*1.5,d=Math.sqrt(dx*dx+dy*dy);if(d<d1){d2=d1;d1=d;b=q}else if(d<d2)d2=d}o[0]=b[2];o[1]=b[3];o[2]=b[4];o[3]=d2-d1;return o}};
 const A=lay(8,3,.62),B=lay(23,5,.42),p=[0,0,0,0],q=[0,0,0,0],byte=v=>clamp(Math.round(v*255),0,255);
 for(let y=0;y<S;y++)for(let x=0;x<S;x++){A(x,y,p);B(x,y,q);const o=(y*S+x)*4;a[o]=byte(.5+(p[0]+q[0])*.5);a[o+1]=byte(.5+(p[1]+q[1])*.5);a[o+2]=byte(p[2]*.62+q[2]*.38);a[o+3]=byte(Math.min(ease(0,.07,p[3]),.35+.65*ease(0,.1,q[3])))}
 tile=new T.DataTexture(a,S,S,T.RGBAFormat);tile.wrapS=tile.wrapT=T.RepeatWrapping;tile.magFilter=T.LinearFilter;tile.minFilter=T.LinearMipmapLinearFilter;tile.generateMipmaps=true;tile.anisotropy=8;tile.needsUpdate=true;return tile}
/* Shared by the rock, the shaft and the road. vW: feet in the mine. vR: sprayed concrete, open to light, wet. */
const HEAD=`varying vec3 vW,vRN,vR;uniform sampler2D faces,rigA;uniform vec4 rk;
vec3 rG;vec2 rH;
void broke(vec3 p,vec3 w,float k){vec4 a=texture2D(faces,p.zy),b=texture2D(faces,p.xz),c=texture2D(faces,p.xy);rG+=k*(w.x*vec3(0.,a.g-.5,a.r-.5)+w.y*vec3(b.r-.5,0.,b.g-.5)+w.z*vec3(c.r-.5,c.g-.5,0.));rH+=w.x*a.ba+w.y*b.ba+w.z*c.ba;}
void grain(vec3 p,vec3 w,float k){vec2 a=texture2D(rigA,p.zy).rg-.5,b=texture2D(rigA,p.xz).rg-.5,c=texture2D(rigA,p.xy).rg-.5;rG+=k*(w.x*vec3(0.,a.g,a.r)+w.y*vec3(b.r,0.,b.g)+w.z*vec3(c.r,c.g,0.));}
float slow(vec2 p){return texture2D(rigA,p).b;}
float pick(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
/* The color of this rock: thin leaning layers of dark limy mud rock, white calcite where cracks healed, rust where water runs. */
vec3 stone(vec3 p,float shade){
 float q=dot(p,vec3(.39,.87,.29))+(slow(p.xz*.011)+slow(p.zy*.014)-1.)*4.,a=slow(vec2(q*.05,.37)),b=slow(vec2(q*.23,.77));
 vec3 c=mix(vec3(.088,.088,.092),vec3(.275,.265,.248),smoothstep(.34,.68,a*.55+b*.45));c=mix(c,vec3(.32,.265,.19),rk.x*.62);c*=.36+1.28*shade;
 // Veins run nearly straight across the layers, in swarms, thick here and thin there.
 float vq=dot(p,vec3(.55,-.36,.62))*.3+slow(p.xy*.013+p.zz*.011)*.8+slow(p.zy*.06+p.xx*.05)*.09,v=abs(fract(vq)-.5),vw=slow(p.zx*.06+p.yy*.05),o=slow(p.xy*.019+p.zz*.015);c=mix(c,vec3(.5,.475,.43),smoothstep(.006+.045*max(0.,vw-.4),.002,v)*smoothstep(.5,.62,o)*.8);
 float r=slow(p.zy*vec2(.05,.019)+p.xx*.037);return mix(c,vec3(.3,.158,.078)*(.5+shade),smoothstep(.6,.84,r)*.5);}`;
const VERT=s=>'attribute vec3 rk3;varying vec3 vW,vRN,vR;uniform mat4 turnM;\n'+s.replace('#include <begin_vertex>','#include <begin_vertex>\nvec4 wq=vec4(position,1.);\n#ifdef USE_INSTANCING\nwq=instanceMatrix*wq;\n#endif\nvW=(modelMatrix*wq).xyz;vR=rk3;').replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\nvRN=objectNormal;\n#ifdef USE_INSTANCING\nvRN=mat3(instanceMatrix)*vRN;\n#endif');
const U={rk:{value:new T.Vector4(0,.5,1e6,0)}};   // x: how shallow (tan rock near the surface), y: how wet, z: gap between stations in the shaft, w: spare
const made={};
/** kind: 'wall' for the drifts, 'shaft' for the shaft, where stations cut openings, 'road' for the floor. */
function stuff(kind){
 if(made[kind])return made[kind];
 const m=new T.MeshStandardMaterial({color:kind==='road'?'#6e675d':'#77716a',roughness:.95,metalness:0,side:kind==='shaft'?T.DoubleSide:T.FrontSide}),w=kind==='road',u={faces:{value:faces()},rigA:{value:Rig.noise()[0]},rk:U.rk,...In.MIR};
 m.onBeforeCompile=s=>{Object.assign(s.uniforms,u);s.vertexShader=VERT(s.vertexShader);const own=kind!=='shaft';if(own)s.vertexShader='attribute vec3 lit,from;varying vec3 vE,vD;\n'+s.vertexShader.replace('vR=rk3;','vR=rk3;vE=lit;vD=from;');if(w)s.vertexShader='varying vec4 vM;uniform mat4 mirM;\n'+s.vertexShader.replace('vR=rk3;','vR=rk3;vM=mirM*vec4(vW,1.);');
  let f=(w?'varying vec4 vM;uniform sampler2D mir;uniform float mirK,mirY;\n':'')+(own?'varying vec3 vE,vD;\n':'')+HEAD+'\n'+s.fragmentShader;
  if(own)f=f.replace('#include <lights_fragment_begin>',M.REAL()).replace('#include <lights_fragment_maps>','#include <lights_fragment_maps>'+(w?'\n#if defined( RE_IndirectSpecular )\nradiance*=mix(1.,6.,pool);\n#endif':'')).replace('#include <lights_fragment_end>','#include <lights_fragment_end>\n{vec3 wn=normalize((vec4(normal,0.)*viewMatrix).xyz),n0=rn,vV=normalize((vec4(normalize(vViewPosition),0.)*viewMatrix).xyz);'+M.GLOW+'}');
  f=f.replace('#include <color_fragment>',w?`#include <color_fragment>
   rG=vec3(0.);rH=vec2(0.);vec3 rn=normalize(vRN),w3=vec3(0.,1.,0.);float near=smoothstep(46.,14.,length(vViewPosition));broke(vW*.31,w3,.75);broke(vW.zyx*.87+.3,w3,.8*near);grain(vW*.7,w3,.8);rH*=.5;
   float ry=vW.y-(${W.LY.toFixed(1)}),pool=smoothstep(${POOL.toFixed(3)}+.024,${POOL.toFixed(3)}+.004,ry),damp=smoothstep(.1,-.06,ry+(slow(vW.xz*.05)-.5)*.22-.05*rk.y);
   vec3 mud=mix(vec3(.135,.12,.102),vec3(.25,.226,.192),slow(vW.xz*.06));mud*=.42+1.1*rH.x;mud*=mix(1.,.6+.4*rH.y,1.-pool);mud*=mix(1.,.42,damp);mud=mix(mud,vec3(.02,.018,.015),pool*.9);diffuseColor.rgb=mud;`
  :`${kind==='shaft'?'if(rk.z<1e5){float sy=mod(vW.y+rk.w,rk.z);if(sy<11.&&vW.z<27.&&abs(vW.x+84.)<5.4)discard;}':''}
   #include <color_fragment>
   rG=vec3(0.);rH=vec2(0.);vec3 rn=normalize(vRN),w3=pow(abs(rn),vec3(5.));w3/=w3.x+w3.y+w3.z;float near=smoothstep(60.,16.,length(vViewPosition)),bare=1.-smoothstep(.35,.65,vR.x+(slow(vW.zy*.13+vW.xx*.09)-.5)*.5);
   float run=slow(vec2(vW.x*.09+vW.z*.11,vW.y*.012+.3)),wet=smoothstep(.52,.72,run*.55+vR.z*.5+rk.y*.16);
   broke(vW*.145,w3,1.9*bare);broke(vW.yzx*.41+.37,w3,1.25*bare*near);grain(vW*(bare>.5?.9:.55),w3,(.55+.75*(1.-bare))*(1.-.8*wet));rH*=.5;rH=mix(vec2(.5,1.),rH,.35+.65*bare);
   vec3 c=stone(vW,rH.x);
   // Half of a drill hole stays in the wall after a good blast: straight grooves along the tunnel, one set for each round.
   ${kind==='shaft'?'':`float ax=step(abs(rn.x),abs(rn.z)),al=mix(vW.z,vW.x,ax)/11.3,ri=floor(al),rf=al-ri,hy=(vW.y+500.)/1.9+pick(vec2(ri,ax*7.+step(0.,mix(rn.x,rn.z,ax))*3.)),hi=floor(hy),h1=pick(vec2(hi*3.+ax,ri)),h2=pick(vec2(ri*5.+1.,hi+ax*9.)),dv=(hy-hi-.5-(h1-.5)*.5-(rf-.5)*(h2-.5)*.22)*1.9/.1;
   float got=step(.38,h1)*smoothstep(.02+.3*h2,.05+.3*h2,rf)*smoothstep(.98-.4*h1,.92-.4*h1,rf)*smoothstep(.8,.5,abs(rn.y))*bare*near*smoothstep(1.08,.92,abs(dv));
   rG=rG*(1.-.75*got)+vec3(0.,1.,0.)*(dv*1.15*got);c=mix(c,vec3(.36,.335,.3),.5*got)*(1.-.55*got*smoothstep(.55,1.,abs(dv)));`}
   vec3 spr=vec3(.31,.304,.29)*(.72+.56*slow(vW.zy*.21+vW.xx*.17))*(.9+.2*slow(vW.xz*1.3+vW.yy*.9));c=mix(spr,c,bare);
   c*=mix(1.,.26+.74*rH.y,bare);c*=mix(.42,1.,vR.y);c*=mix(1.,.5,wet);diffuseColor.rgb=c;`)
  .replace('#include <roughnessmap_fragment>',w?'float roughnessFactor=mix(mix(.96,.42,damp),.045,pool);':'float roughnessFactor=mix(.95-.08*rH.x,.44,wet);')
  .replace('#include <normal_fragment_maps>',`{vec3 g=rG${w?'*(1.-pool)':''};g-=rn*dot(g,rn);normal=normalize(normal-(viewMatrix*vec4(g,0.)).xyz);${w?'normal=normalize(mix(normal,(viewMatrix*vec4(0.,1.,0.,0.)).xyz,pool));':''}}`);
  if(w)f=f.replace('#include <opaque_fragment>',`if(mirK>0.&&pool>0.){vec3 vv=normalize(vViewPosition);float fr=.03+.97*pow(1.-clamp(dot(vv,normal),0.,1.),4.);vec2 uv=vM.xy/vM.w+(vec2(slow(vW.xz*.4),slow(vW.zx*.37))-.5)*.012;outgoingLight+=min(textureLod(mir,uv,.4).rgb,vec3(6.))*mirK*pool*fr;}\n#include <opaque_fragment>`);
  s.fragmentShader=f};
 m.customProgramCacheKey=()=>'mine-'+kind;return made[kind]=m}
/** Lists from block() as a shape the graphics side takes. */
function shape(b){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(b.pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(b.nor,3));g.setAttribute('rk3',new T.Float32BufferAttribute(b.rk,3));if(b.lit){g.setAttribute('lit',new T.BufferAttribute(b.lit,3));g.setAttribute('from',new T.BufferAttribute(b.from,3))}g.setIndex(b.idx);g.computeBoundingSphere();return g}
/** The road as blocks of a grid, only where there is a tunnel over it. One block at a time, and nothing where there is none. west: only the blocks that can start west of the middle, or only those that can start east of it. */
function* roads(west){
 const c=.72,n=36;for(let I=Math.floor(-126/c/n);I<=Math.ceil(120/c/n);I++)for(let K=Math.floor(-67/c/n);K<=Math.ceil(53/c/n);K++){if(west?I*n*c>=-20:(I*n+n)*c<-20)continue;const pos=[],nor=[],rk=[],idx=[],id=new Map(),pt=(i,k)=>{const q=i*4096+k;if(id.has(q))return id.get(q);const x=(I*n+i)*c,z=(K*n+k)*c,y=road(x,z),e=.3,nx=y-road(x+e,z),nz=y-road(x,z+e),l=1/hyp(nx,e,nz);pos.push(x,Math.max(y,POOL),z);nor.push(nx*l,e*l,nz*l);rk.push(0,1,0);id.set(q,pos.length/3-1);return pos.length/3-1};
  for(let i=0;i<n;i++)for(let k=0;k<n;k++){const x=(I*n+i+.5)*c,z=(K*n+k+.5)*c;if(hyp(x-W.SX,z-W.SZ)<W.SR+.4||z>W.EDGE&&x<-70)continue;let g=1e9;for(const t of TU)g=Math.min(g,W.gap(t,x,z));if(g>2.2)continue;const a=pt(i,k),b=pt(i+1,k),d=pt(i+1,k+1),e=pt(i,k+1);idx.push(a,e,b,b,e,d)}
  yield idx.length?{pos,nor,rk,idx,...(M.bake?M.bake(pos,nor):{})}:null}}

/* ---------- what holds it up ---------- */
/** Points along the sides and back of a tunnel. Each: place, the way out of the rock, feet along, feet around. from and to are feet along the line. */
function skinGrid(t,from,to,step,low){
 const p=t.pts,seg=[];let L=0;for(let i=1;i<p.length;i++){const a=p[i-1],b=p[i],l=hyp(b[0]-a[0],b[1]-a[1]);seg.push([L,L+l,a,b]);L+=l}
 const side=t.hs-low,arc=Math.PI/2*Math.sqrt((t.r*t.r+(t.h-t.hs)**2)/2)*2,all=side*2+arc,nv=Math.round(all/step),nu=Math.max(1,Math.round((to-from)/step)),rows=[];
 for(let i=0;i<=nu;i++){const s=mix(from,to,i/nu),g=seg.find(q=>s<=q[1]+1e-6)||seg.at(-1),k=(s-g[0])/(g[1]-g[0]),cx=mix(g[2][0],g[3][0],k),cz=mix(g[2][1],g[3][1],k),e=1.2,dir=u=>{const h=seg.find(q=>u<=q[1]+1e-6)||seg.at(-1),l=h[1]-h[0];return[(h[3][0]-h[2][0])/l,(h[3][1]-h[2][1])/l]},d0=dir(Math.max(0,s-e)),d1=dir(Math.min(L,s+e));let ux=d0[0]+d1[0],uz=d0[1]+d1[1];const ul=hyp(ux,uz);ux/=ul;uz/=ul;const sx=-uz,sz=ux,row=[];
  for(let j=0;j<=nv;j++){const v=j/nv*all;let lat,y,nl,ny;if(v<side){lat=-t.r;y=low+v;nl=-1;ny=0}else if(v>all-side){lat=t.r;y=low+(all-v);nl=1;ny=0}else{const a=Math.PI*(1-(v-side)/arc);lat=Math.cos(a)*t.r;y=t.hs+Math.sin(a)*(t.h-t.hs);nl=Math.cos(a)/t.r;ny=Math.sin(a)/(t.h-t.hs);const l=hyp(nl,ny);nl/=l;ny/=l}
   row.push({x:cx+sx*lat,y,z:cz+sz*lat,nx:sx*nl,ny,nz:sz*nl,u:s,v})}rows.push(row)}
 // Where the rock really is, then pull the sheet tight over its high spots.
 for(const r of rows)for(const q of r){const others=TU.filter(o=>o!==t);q.cut=others.some(o=>tun(o,q.x,q.y,q.z)<.15);let k=-1;for(;k<2.4;k+=.12)if(rock(q.x+q.nx*k,q.y+q.ny*k,q.z+q.nz*k)>0)break;q.k=k}
 for(let i=0;i<rows.length;i++)for(let j=0;j<rows[i].length;j++){let lo=9,sum=0,n=0;for(let a=-2;a<3;a++)for(let b=-2;b<3;b++){const q=rows[i+a]&&rows[i+a][j+b];if(q){lo=Math.min(lo,q.k);sum+=q.k;n++}}rows[i][j].s=mix(lo,sum/n,.42)-.1}
 return rows}
const put=(q,k=0)=>[q.x+q.nx*(q.s+k),q.y+q.ny*(q.s+k),q.z+q.nz*(q.s+k)];
/** A sheet of welded mesh over a grid from skinGrid. */
function sheet(rows){
 const pos=[],uv=[],nor=[],idx=[],w=rows[0].length;for(const r of rows)for(const q of r){pos.push(...put(q));uv.push(q.u,q.v);nor.push(-q.nx,-q.ny,-q.nz)}
 for(let i=0;i<rows.length-1;i++)for(let j=0;j<w-1;j++){const q=[rows[i][j],rows[i+1][j],rows[i+1][j+1],rows[i][j+1]];if(q.some(a=>a.cut))continue;const a=i*w+j;idx.push(a,a+w,a+1,a+1,a+w,a+w+1)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeBoundingSphere();return g}
/* Steel wires 4 in. apart, drawn in the shader so they stay clean when they get thin. Far away the sheet is just a gray veil. */
let wires=null;
function mesh(){
 if(wires)return wires;const m=new T.MeshStandardMaterial({color:'#a9aaa6',roughness:.42,metalness:.75,transparent:true,depthWrite:false,side:T.DoubleSide});
 m.onBeforeCompile=s=>{s.vertexShader='varying vec2 vS;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvS=uv;');if(!/attribute vec2 uv;/.test(s.vertexShader))s.vertexShader=s.vertexShader;
  s.fragmentShader='varying vec2 vS;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   vec2 g=vS*3.,fw=max(fwidth(g),vec2(1e-4)),e=abs(fract(g-.5)-.5);float hw=.034;vec2 k=clamp((hw+fw*.5-e)/fw,0.,1.)*min(vec2(1.),vec2(hw*2.)/fw+.0);k=min(k,vec2(1.));float a=max(k.x,k.y);
   vec2 r=e/hw;float round=a>0.?(k.x>k.y?r.x:r.y):0.;diffuseColor.rgb*=1.-.45*clamp(round,0.,1.);float ru=fract(sin(dot(floor(vS/7.),vec2(12.99,78.2)))*43758.5);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.23,.12,.06),ru*.45);if(a<.02)discard;diffuseColor.a=a;`)};
 m.customProgramCacheKey=()=>'mine-mesh';return wires=m}
/** The end of a rock bolt: a square dished plate, the nut and a stub of bar. It points along +y, out of the rock. */
let stud=null;const boltShape=()=>stud||(stud=Rig.form.merge([[new T.CylinderGeometry(.3,.36,.05,4,1).rotateY(Math.PI/4),new T.Matrix4().makeTranslation(0,.02,0)],[new T.CylinderGeometry(.09,.2,.08,8,1,true),new T.Matrix4().makeTranslation(0,.085,0)],[new T.CylinderGeometry(.075,.075,.1,6,1),new T.Matrix4().makeTranslation(0,.16,0)],[new T.CylinderGeometry(.034,.036,.24,5,1,true),new T.Matrix4().makeTranslation(0,.3,0)]]));
/** Bolts at chosen points. list: [x,y,z,nx,ny,nz] with n pointing out of the rock. */
function bolts(z,list,mat=['castIron',{color:'#8d8a84',metal:.7,rough:.5}]){const o=new T.InstancedMesh(boltShape(),Rig.skin(...mat),list.length),q=new T.Quaternion(),up=new T.Vector3(0,1,0),n=new T.Vector3(),m=new T.Matrix4(),spin=new T.Quaternion();list.forEach((p,i)=>{n.set(p[3],p[4],p[5]).normalize();q.setFromUnitVectors(up,n);spin.setFromAxisAngle(n,RND[i%4096]*1.6);q.premultiply(spin);m.compose(new T.Vector3(p[0],p[1],p[2]),q,new T.Vector3(1,1,1));o.setMatrixAt(i,m)});o.computeBoundingSphere();o.castShadow=false;o.receiveShadow=true;z.g.add(o);return o}
Object.assign(M,{stuff,shape,roads,skinGrid,sheet,mesh,bolts,put,rockU:U,facesTile:faces,HEAD});
})();
