/* Frostline 608, the town. File 2 of the city: the kit. Order: light.js, kit.js, land.js, life.js, places/*.js, city.js.
   All files share one global, window.City. What each file adds is written at its top.

   In here:  City.parts   small math, noise, the Pen (every shape is drawn with it), names of surfaces (K) and of walls (WI)
             City.gl      the one shader that paints the whole town, and the land's shader. The evening they share is light.js
             City.tone    colors of steel and of lamps
             On the Pen   machines a tech would point at: rtu, condenser, upblast, makeup, fanbank, tower, generator, transformer,
                          fence, lamp, pylon, wire, truck, car, van, person, tree, plume ...

   Units are feet. x is east, z is south, y is up. A local x is a building's width, local +z is its front, unless a place says otherwise.

   Why the town does not stand on Rig.open: that stage is made for one machine an arm's length away. A town is a mile wide and has
   four thousand small things in it. So it goes into a few large meshes with ONE shader that knows what each surface is, and all the
   light that does not move is worked out once, from above, into two small pictures. Rig.finish still finishes the picture. */
(function(){
'use strict';
const T=THREE,PI=Math.PI,V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),clamp=(v,a,b)=>v<a?a:v>b?b:v,mix=(a,b,t)=>a+(b-a)*t,smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)},ease=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;
function rng(seed){let a=seed>>>0;return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}

/* ================================================================ the land ================================================================ */
const TAB=Float32Array.from({length:4096},rng(11)),cell=(i,j)=>TAB[((i*73+j*179)&4095)];
const vn=(x,y)=>{const i=Math.floor(x),j=Math.floor(y),a=x-i,b=y-j,u=a*a*(3-2*a),v=b*b*(3-2*b);return(cell(i,j)*(1-u)+cell(i+1,j)*u)*(1-v)+(cell(i,j+1)*(1-u)+cell(i+1,j+1)*u)*v};
const fbm=(x,y,o=4)=>{let s=0,a=.5,n=0;for(let i=0;i<o;i++){s+=vn(x,y)*a;n+=a;x=x*2.03+17.1;y=y*2.03+5.7;a*=.5}return s/n};
/** Height of the ground. land.js brings it; without land.js the world is flat. */
const ground=(x,z)=>{const h=window.City.parts.high;return h?h(x,z):0};
/* ================================================================ what the shader knows ================================================================ */
const K={plain:0,seam:1,roof:2,shingle:3,glow:4,glass:5,leaf:6,water:7,louver:8,fan:9,road:10,lot:11,paint:12,route:13,blink:14,fence:15,rail:16,rock:20,drift:21,flow:22,foot:23,arc:24};
/* Walls with windows are one flat face each. A wall lower than .86 of its floor gets no windows at all. The shader draws the panes, the frames and a lit room behind every pane.
   bay, floor, window w, window h | sill, panes across, panes up, share lit | tone 0 warm 1 white 2 cool, blinds, wall 0 plain 1 brick 2 ribbed metal 3 panels 4 boards, pitch */
const WALLS={
 home:[12,9.5,4.2,4.4, 3,2,2,.6, 0,.5,4,.75], flat:[10.5,12,3.8,6, 2.8,1,2,.55, 0,.4,1,1], shop:[14,13,12.2,8.8, 1.3,2,1,.97, 0,0,0,8],
 klass:[14.4,14,11,7, 3.1,3,2,.86, 1,.22,1,1], lab:[20,27,17.2,18, 3.2,4,5,1, 1,0,3,10], hall:[8.3,11,7.7,10.4, .3,1,1,1, 0,0,0,8],
 school:[17,14,11,6, 3,3,1,.42, 1,.3,1,1], wing:[20,14,7,6, 3,2,1,.86, 2,.3,3,20], beds:[12.5,14,7.4,6, 3,2,1,.74, 1,.45,3,12.5],
 panel:[1000,99,0,0, 0,1,1,0, 1,0,3,16], ribbed:[1000,99,0,0, 0,1,1,0, 1,0,2,2.6], brick:[1000,99,0,0, 0,1,1,0, 1,0,1,1], stucco:[1000,99,0,0, 0,1,1,0, 1,0,0,12],
 store:[16.6,22,13,11, 0,2,1,1, 1,0,2,4], weld:[26,24,11,6, 15,3,1,.9, 0,0,2,3], library:[13,20,6.4,13, 2.6,2,4,1, 0,0,3,13], office:[11.5,16,10,10.4, .4,2,1,1, 1,.1,3,15],
 shed:[14,14,4,4, 5,2,2,.8, 0,0,2,2], narrow:[9,14,2.6,8, 3,1,3,.9, 1,.2,3,9], cabin:[12,12,4,4.2, 3.4,2,1,.95, 0,.2,2,2.6]};
const WI=Object.fromEntries(Object.keys(WALLS).map((k,i)=>[k,40+i])),NW=Object.keys(WALLS).length;

/* ================================================================ the pen: every shape goes into one mesh per district ================================================================ */
const HEX=new Map(),rgb=c=>{if(typeof c!=='string')return c;if(!HEX.has(c)){const n=parseInt(c.slice(1),16);HEX.set(c,[n>>16,n>>8&255,n&255])}return HEX.get(c)};
const SPARE=[];
class Pen{
 constructor(){Object.assign(this,{count:0,room:0,i:[],id:0,m:[1,0,0,0,0]});const s=SPARE.pop();if(s){[this.p,this.n,this.c,this.u,this.k]=s;this.room=this.p.length/3}else this.grow(4096)}
 /* The corners go straight into the lists the graphics card reads. Plain lists that are turned into these at the end took half of the building time on a slow computer. A pen that is done hands its lists to the next one. */
 grow(n){const old=this.p&&[this.p,this.n,this.c,this.u,this.k];this.room=n;this.p=new Float32Array(n*3);this.n=new Int8Array(n*4);this.c=new Uint8ClampedArray(n*4);this.u=new Float32Array(n*4);this.k=new Uint8Array(n*4);if(old)[this.p,this.n,this.c,this.u,this.k].forEach((a,i)=>a.set(old[i]))}
 /** Draw something in its own space: x, z on the ground, turned about y. */
 at(x,z,rot,f,y=0){const o=this.m,[c,s,X,Y,Z]=o,C=Math.cos(rot),S=Math.sin(rot);this.m=[c*C-s*S,s*C+c*S,X+x*c+z*s,Y+y,Z-x*s+z*c];f(this);this.m=o;return this}
 v(x,y,z,nx,ny,nz,c,a,U,W,SU,SW,k,seed,g){const m=this.m,C=m[0],S=m[1],q=this.count++;if(q>=this.room)this.grow(this.room*2);const t=q*3,f=q*4,p=this.p,n=this.n,h=this.c,u=this.u,w=this.k;p[t]=m[2]+x*C+z*S;p[t+1]=m[3]+y;p[t+2]=m[4]-x*S+z*C;n[f]=Math.round((nx*C+nz*S)*127);n[f+1]=Math.round(ny*127);n[f+2]=Math.round((-nx*S+nz*C)*127);h[f]=Math.round(c[0]);h[f+1]=Math.round(c[1]);h[f+2]=Math.round(c[2]);h[f+3]=Math.round(a*255);u[f]=U;u[f+1]=W;u[f+2]=SU;u[f+3]=SW;w[f]=k;w[f+1]=this.id;w[f+2]=seed;w[f+3]=g;return q}
 /** Corners go around: (0,0), (U,0), (U,W), (0,W). ao darkens the bottom two and the top two. thick: how thick the bar is that this is a side of (cyl and pipe say it too), so the shader knows when it gets thinner than two pixels. */
 quad(a,b,c,d,n,col,k=0,o={}){col=rgb(col);const U=o.U??Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]),W=o.W??Math.hypot(d[0]-a[0],d[1]-a[1],d[2]-a[2]),e=o.seed||0,g=o.g||0,A=o.ao??1,B=o.ao2??1,t=o.thick?-o.thick:U,q=[[a,0,0,A],[b,U,0,A],[c,U,W,B],[d,0,W,B]].map(([p,u,w,s])=>this.v(p[0],p[1],p[2],n[0],n[1],n[2],col,s,u,w,t,W,k,e,g));this.i.push(q[0],q[1],q[2],q[0],q[2],q[3]);return this}
 tri(a,b,c,n,col,k=0,o={}){col=rgb(col);const q=[[a,0,0],[b,1,0],[c,.5,1]].map(([p,u,w])=>this.v(p[0],p[1],p[2],n[0],n[1],n[2],col,1,o.uv?p[0]:u,o.uv?p[1]:w,0,0,k,o.seed||0,o.g||0));this.i.push(...q);return this}
 /** A box standing on y. wall and top are surface kinds; wall may be {s,w,n,e}. */
 box(x,y,z,w,h,d,c,o={}){
  const X=w/2,Z=d/2,W=o.wall??0,side=k=>typeof W==='object'?W[k]??W.all??0:W,e={seed:o.seed||0,g:o.g||0,ao:o.ao},go=()=>{
   const L=[['s',[-X,0,Z],[X,0,Z],[0,0,1]],['e',[X,0,Z],[X,0,-Z],[1,0,0]],['n',[X,0,-Z],[-X,0,-Z],[0,0,-1]],['w',[-X,0,-Z],[-X,0,Z],[-1,0,0]]];
   for(const [k,a,b,n] of L)if(!(o.skip||'').includes(k))this.quad([a[0],0,a[2]],[b[0],0,b[2]],[b[0],h,b[2]],[a[0],h,a[2]],n,o[k+'c']||c,side(k),e);
   if(!(o.skip||'').includes('t'))this.quad([-X,h,Z],[X,h,Z],[X,h,-Z],[-X,h,-Z],[0,1,0],o.topc||c,o.top??(typeof W==='object'||W>=40?0:W===1?1:0),{seed:e.seed,g:e.g});
   if(o.under)this.quad([-X,0,-Z],[X,0,-Z],[X,0,Z],[-X,0,Z],[0,-1,0],c,0)};
  this.at(x,z,o.rot||0,go,y);return this}
 /** A flat roofed building with a parapet you can look down behind. */
 block(x,y,z,w,h,d,c,o={}){
  const p=o.par??2.6,t=o.lip??.9;this.box(x,y,z,w,h+p,d,c,{...o,skip:'t'+(o.skip||'')});
  this.at(x,z,o.rot||0,()=>{const X=w/2,Z=d/2,H=h+p,cap=o.capc||'#aab2b4',i=[X-t,Z-t],R=o.roofc||'#62696c';
   for(const [a,b,e,f] of [[-X,X,Z-t,Z],[-X,X,-Z,-Z+t],[-X,-X+t,-Z+t,Z-t],[X-t,X,-Z+t,Z-t]])this.quad([a,H,f],[b,H,f],[b,H,e],[a,H,e],[0,1,0],cap,0,{U:0,W:0});
   for(const [a,b,n] of [[[i[0],h,-i[1]],[-i[0],h,-i[1]],[0,0,1]],[[-i[0],h,i[1]],[i[0],h,i[1]],[0,0,-1]],[[i[0],h,i[1]],[i[0],h,-i[1]],[-1,0,0]],[[-i[0],h,-i[1]],[-i[0],h,i[1]],[1,0,0]]])this.quad(a,b,[b[0],H,b[2]],[a[0],H,a[2]],n,'#767d80',0,{U:0,W:0,ao:.6});
   this.quad([-i[0],h,i[1]],[i[0],h,i[1]],[i[0],h,-i[1]],[-i[0],h,-i[1]],[0,1,0],R,o.top??K.roof,{seed:o.seed||0})},y);return this}
 /** A ridge along x unless turned. over: how far the eaves reach past the wall. */
 gable(x,y,z,w,d,h,c,o={}){const e=o.over??1.6,X=w/2,Z=d/2,s=h/Z,E=Z+e,yb=-e*s,L=Math.hypot(E,h-yb),n=V(0,E,h-yb).normalize(),k=o.k??K.shingle,G=X+(o.end??1.1);
  this.at(x,z,o.rot||0,()=>{this.quad([-G,yb,E],[G,yb,E],[G,h,0],[-G,h,0],[0,n.y,n.z],c,k,{seed:o.seed||0});this.quad([G,yb,-E],[-G,yb,-E],[-G,h,0],[G,h,0],[0,n.y,-n.z],c,k,{seed:o.seed||0});
   const f=o.trim||'#c9cbc6',th=.55;for(const q of [1,-1]){this.quad([-G*q,yb-th,E*q],[G*q,yb-th,E*q],[G*q,yb,E*q],[-G*q,yb,E*q],[0,0,q],f,0,{U:0,W:0});for(const r of [1,-1])this.quad([G*q,yb-th,E*r],[G*q,h-th,0],[G*q,h,0],[G*q,yb,E*r],[q,0,0],f,0,{U:0,W:0})}
   if(o.gc)for(const q of [1,-1])this.tri([X*q,0,Z*q],[X*q,0,-Z*q],[X*q,h,0],[q,0,0],o.gc,o.gk||0,{uv:0})},y+.07);return this}   // an inch above the wall, or the wall's top edge shines through the shingles in dots
 cyl(x,y,z,r,h,c,o={}){const n=o.seg||12,r2=o.r2??r,k=o.k||0;c=rgb(c);this.at(x,z,0,()=>{const a=[],b=[],sl=(r-r2)/h,l=Math.hypot(1,sl),t=-2*Math.max(r,r2);for(let j=0;j<=n;j++){const f=j/n*2*PI,s=Math.sin(f),q=Math.cos(f),u=j/n*2*PI*r;a.push(this.v(s*r,0,q*r,s/l,sl/l,q/l,c,o.ao??1,u,0,t,0,k,o.seed||0,o.g||0));b.push(this.v(s*r2,h,q*r2,s/l,sl/l,q/l,c,1,u,h,t,0,k,o.seed||0,o.g||0))}
   for(let j=0;j<n;j++)this.i.push(a[j],a[j+1],b[j+1],a[j],b[j+1],b[j]);
   if(o.cap!==false&&r2>.01){const m=this.v(0,h,0,0,1,0,c,1,0,0,0,0,o.capk??0,0,o.capg||0),e=[];for(let j=0;j<=n;j++){const f=j/n*2*PI;e.push(this.v(Math.sin(f)*r2,h,Math.cos(f)*r2,0,1,0,c,1,Math.sin(f),Math.cos(f),0,0,o.capk??0,0,o.capg||0))}for(let j=0;j<n;j++)this.i.push(m,e[j],e[j+1])}},y);return this}
 /** A square bar from a to b. */
 bar(a,b,w,c,o={}){const A=V(...a),B=V(...b),D=B.clone().sub(A),L=D.length();if(L<1e-3)return this;D.divideScalar(L);const S=Math.abs(D.y)>.95?V(1,0,0):V(0,1,0).cross(D).normalize(),U=D.clone().cross(S).normalize(),h=w/2,q=(P,s,u)=>[P.x+(S.x*s+U.x*u)*h,P.y+(S.y*s+U.y*u)*h,P.z+(S.z*s+U.z*u)*h];
  for(const [s,u] of [[1,0],[0,1],[-1,0],[0,-1]]){const n=S.clone().multiplyScalar(s).addScaledVector(U,u),t=[-u,s];this.quad(q(A,s-t[0],u-t[1]),q(A,s+t[0],u+t[1]),q(B,s+t[0],u+t[1]),q(B,s-t[0],u-t[1]),[n.x,n.y,n.z],c,o.k||0,{U:o.k?0:w,W:0,thick:o.k?0:w,g:o.g||0,seed:o.seed||0})}return this}
 bars(pts,w,c,o){for(let i=1;i<pts.length;i++)this.bar(pts[i-1],pts[i],w,c,o);return this}
 /** A round pipe through points, with plain mitered bends. */
 pipe(pts,r,c,o={}){const n=o.seg||6,P=pts.map(p=>V(...p)),R=[];c=rgb(c);for(let i=0;i<P.length;i++){const a=i?P[i].clone().sub(P[i-1]).normalize():null,b=i<P.length-1?P[i+1].clone().sub(P[i]).normalize():null,t=(a&&b?a.clone().add(b):a||b).clone().normalize(),s=Math.abs(t.y)>.9?V(1,0,0):V(0,1,0).cross(t).normalize(),u=t.clone().cross(s),row=[];for(let j=0;j<=n;j++){const f=j/n*2*PI,e=s.clone().multiplyScalar(Math.cos(f)).addScaledVector(u,Math.sin(f));row.push(this.v(P[i].x+e.x*r,P[i].y+e.y*r,P[i].z+e.z*r,e.x,e.y,e.z,c,1,o.k?0:j/n*2*PI*r,0,o.k?0:-2*r,0,o.k||0,0,o.g||0))}R.push(row)}
  for(let i=1;i<R.length;i++)for(let j=0;j<n;j++)this.i.push(R[i-1][j],R[i-1][j+1],R[i][j+1],R[i-1][j],R[i][j+1],R[i][j]);return this}
 /** Flat on the ground. */
 flat(x0,z0,x1,z1,y,c,k=K.lot,o={}){return this.quad([x0,y,z1],[x1,y,z1],[x1,y,z0],[x0,y,z0],[0,1,0],c,k,o)}
 ring(x0,z0,x1,z1,t,y,c,k=K.foot,o={}){for(const [a,b,e,f] of [[x0-t,z0-t,x1+t,z0],[x0-t,z1,x1+t,z1+t],[x0-t,z0,x0,z1],[x1,z0,x1+t,z1]])this.flat(a,b,e,f,y,c,k,{U:0,W:0,...o});return this}
 disc(x,y,z,r,c,k,o={}){const n=o.seg||20;c=rgb(c);const m=this.v(x,y,z,0,1,0,c,1,0,0,1,1,k,o.seed||0,o.g||0),e=[];for(let j=0;j<=n;j++){const f=j/n*2*PI;e.push(this.v(x+Math.sin(f)*r,y,z+Math.cos(f)*r,0,1,0,c,1,Math.sin(f),Math.cos(f),1,1,k,o.seed||0,o.g||0))}for(let j=0;j<n;j++)this.i.push(m,e[j],e[j+1]);return this}
 poly(pts,y,c,k=K.lot,o={}){c=rgb(c);const q=pts.map(p=>this.v(p[0],y,p[1],0,1,0,c,1,p[0],p[1],0,0,k,o.seed||0,o.g||0));let a=0;for(let i=0;i<pts.length;i++){const p=pts[i],r=pts[(i+1)%pts.length];a+=p[0]*r[1]-r[0]*p[1]}for(let i=2;i<pts.length;i++)a<0?this.i.push(q[0],q[i-1],q[i]):this.i.push(q[0],q[i],q[i-1]);return this}
 /** A band that follows a line over the land: streets, the creek, the path. u is across, w is the way along. */
 band(path,half,lift,c,k,o={}){c=rgb(c);let d=o.from||0,A=null;const n=path.length;for(let i=0;i<n;i++){const p=path[i],a=path[Math.max(0,i-1)],b=path[Math.min(n-1,i+1)];let tx=b[0]-a[0],tz=b[1]-a[1];const l=Math.hypot(tx,tz)||1;tx/=l;tz/=l;let H=typeof half==='function'?half(i/(n-1)):half;
   if(i&&i<n-1){const e=Math.hypot(p[0]-a[0],p[1]-a[1])||1,cs=((p[0]-a[0])*tx+(p[1]-a[1])*tz)/e;H/=Math.max(.6,cs)}
   if(i)d+=Math.hypot(p[0]-a[0],p[1]-a[1]);const yy=(x,z)=>{if(o.flat)return lift;const h=Math.max(0,ground(x,z));return h+lift+Math.min(1.3,h*.02)},hx=-tz*H,hz=tx*H,h0=typeof half==='function'?half(i/(n-1)):half;
   const L=this.v(p[0]-hx,yy(p[0]-hx,p[1]-hz),p[1]-hz,0,1,0,c,1,-h0,d,h0,o.len||0,k,o.seed||0,o.g||0),R=this.v(p[0]+hx,yy(p[0]+hx,p[1]+hz),p[1]+hz,0,1,0,c,1,h0,d,h0,o.len||0,k,o.seed||0,o.g||0);if(A)this.i.push(A[0],A[1],R,A[0],R,L);A=[L,R]}return d}
 mesh(mat){const g=new T.BufferGeometry(),n=this.count,put=(name,list,size,norm)=>g.setAttribute(name,new T.BufferAttribute(list.slice(0,n*size),size,norm));put('position',this.p,3);put('normal',this.n,4,true);put('aC',this.c,4,true);put('aU',this.u,4);put('aK',this.k,4);
  g.setIndex(new T.BufferAttribute(n>65535?new Uint32Array(this.i):new Uint16Array(this.i),1));SPARE.push([this.p,this.n,this.c,this.u,this.k]);this.p=this.n=this.c=this.u=this.k=null;const m=new T.Mesh(g,mat);m.layers.enable(1);return m}
}
/** Points along a line of corners, rounded if soft, close enough together to follow the land. */
function along(p,step=24,soft=0){let L=p.map(q=>[...q]);if(soft)for(let r=0;r<soft;r++){const o=[L[0]];for(let i=0;i<L.length-1;i++){const a=L[i],b=L[i+1];if(i)o.push([mix(a[0],b[0],.25),mix(a[1],b[1],.25)]);if(i<L.length-2)o.push([mix(a[0],b[0],.75),mix(a[1],b[1],.75)])}o.push(L.at(-1));L=o}
 const out=[L[0]];for(let i=1;i<L.length;i++){const a=L[i-1],b=L[i],n=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/step));for(let j=1;j<=n;j++)out.push([mix(a[0],b[0],j/n),mix(a[1],b[1],j/n)])}return out}

window.City=Object.assign(window.City||{},{parts:{T,PI,V,clamp,mix,smooth,ease,rng,vn,fbm,K,WALLS,WI,NW,Pen,along,rgb,ground}});
})();

/* ================================================================ part 2: one shader for the whole town ================================================================ */
(function(){
'use strict';
const C=window.City,{T,PI,V,clamp,mix,WALLS,NW}=C.parts,NP=24;
/* Everything drawn shares these. The three pictures: tPool is the town's light seen from above (rgb) and how closed in each spot is (a),
   tHead is the lamps themselves, for the shine on wet asphalt, tShade is the shadow of the last sun. */
/* The evening itself (sky, air, light from all around, the last sun) is city/light.js. It gives skyAt, hazeAt, airOn, amb and lastSun to every shader here. */
const L=window.CityLight;
const COMMON=`
${L.glsl.uniforms}uniform vec3 uSunC;uniform vec3 uCutX;uniform float uT,uPx,uReach,uAA;uniform sampler2D tPool,tHead,tN,tN2;uniform vec4 uArea,uRoute;uniform float uLit[${NP}],uHot[${NP}];
vec4 h4(vec2 p){return fract(sin(vec4(dot(p,vec2(12.98,78.23)),dot(p,vec2(39.35,11.13)),dot(p,vec2(73.16,52.23)),dot(p,vec2(27.16,94.67))))*43758.5453);}
float bayer(){return fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));}
${L.glsl.evening}
/* From far away a lit window still has to read as a lit window. */
float afar(vec3 w){return smoothstep(uReach*.22,uReach,length(cameraPosition-w));}
vec4 pool(vec2 p){return texture2D(tPool,(p-uArea.xy)*uArea.zw);}
/* Lamps light the evening air over a street a little, so a lit town glows from far away. */
vec3 air(vec3 c,vec3 w){return airOn(c+pool(w.xz).rgb*afar(w)*.036*exp(-max(w.y,0.)/26.),w);}
vec3 sunOn(vec3 w,vec3 n){return uSunC*lastSun(w)*(max(dot(n,normalize(vec3(uSun.x,.16,uSun.z))),0.)*1.2+.10*max(n.y,0.));}
/* No shadow map: the town lies in the blue shade of the hills, and the hills carry their own sun. */
float shade(vec3 w,vec3 n){return lastSun(w);}
vec3 sky(vec3 r){return skyAt(vec3(r.x,abs(r.y),r.z))*.8;}
${L.glsl.lit}
`;
const VERT=`attribute vec4 aC,aU,aK;varying vec3 vW,vN;varying vec4 vC,vU;flat varying vec4 vK;
void main(){vec4 p=vec4(position,1.);vec3 n=normal;
#ifdef USE_INSTANCING
 p=instanceMatrix*p;n=mat3(instanceMatrix)*n;
#endif
 vC=aC;
#ifdef USE_INSTANCING_COLOR
 vC.rgb*=instanceColor;
#endif
 vU=aU;vK=aK;p=modelMatrix*p;vW=p.xyz;vN=mat3(modelMatrix)*n;gl_Position=projectionMatrix*viewMatrix*p;}`;
const THINGS=`varying vec3 vW,vN;varying vec4 vC,vU;flat varying vec4 vK;${COMMON}
uniform vec4 wA[${NW}],wB[${NW}],wC[${NW}],seg[28];uniform int nSeg;uniform float uPlaceT;
vec3 TONE(float t){return t<.5?vec3(1.,.60,.27):t<1.5?vec3(1.,.80,.56):vec3(.78,.90,1.);}
/* A real room behind the pane, with furniture and people: the line of sight walks on into a box. */
${L.glsl.room}
float sdSeg(vec2 p,vec4 s){vec2 a=s.xy,b=s.zw-a,q=p-a;return length(q-b*clamp(dot(q,b)/dot(b,b),0.,1.));}
/* The color of this dot before the air is laid over it. There is one way out for the air and one for the light of open surfaces, because every place that calls them gets a copy of its own, and the graphics driver of a PC needs seconds for each on the first visit. */
vec4 face(){
 int k=int(vK.x+.5),pid=int(vK.y+.5);float sd=vK.z,gl=vK.w,ao=vC.a,rough=.82,spec=.035,alpha=1.;vec3 N=normalize(vN),V=normalize(cameraPosition-vW),c=vC.rgb*vC.rgb,em=vec3(0.);
 float open=1.;bool bare=false;   // open: how much of the dot is not a window. bare: no light lines and no heat here
 if(!gl_FrontFacing&&k!=15)N=-N;
 vec2 u=vU.xy,S=vU.zw,fw=fwidth(u)+1e-4;float g=vW.z<-790.&&vW.y>422.?430.:0.,px=length(fwidth(vW));
 // The faces that stand on the ground are darker where they meet it.
 if(abs(N.y)<.5&&k!=20&&k!=21)ao*=mix(.5,1.,smoothstep(-1.,11.,vW.y-g));
 if(k<2){vec2 f=fw/max(abs(S),1e-3);thin=S.x<0.?smoothstep(.3,.8,f.x):S.x>0.&&S.y>0.?smoothstep(.3,.8,max(f.x,f.y)):0.;}
 vec2 wp=abs(N.y)>.5?vW.xz:abs(N.x)>.5?vW.zy:vW.xy;vec4 n1=texture2D(tN,wp*.013),n2=texture2D(tN,wp*.11);
 float cloud=n1.b*.6+n2.b*.4-.5;
#ifndef FEW   // the cars on the move have no walls, streets, lots, paths or rock. Their shader leaves all that out, so it is ready sooner
 if(k>=40){ // a wall
  int i=k-40;vec4 A=wA[i],B=wB[i],D=wC[i];float hgt=S.y;
  if(D.z>.5&&D.z<1.5){vec2 q=vec2(u.x/1.33,u.y/.44);float r=mod(floor(q.y),2.);vec2 f=fract(vec2(q.x+r*.5,q.y)),fq=vec2(fw.x/1.33,fw.y/.44);float j=max(1.-smoothstep(.0,.07+fq.x,min(f.x,1.-f.x)),1.-smoothstep(.0,.13+fq.y,min(f.y,1.-f.y)));float kf=1.-smoothstep(.25,.8,max(fq.x,fq.y));c*=1.+(h4(floor(vec2(q.x+r*.5,q.y))).x-.5)*.34*kf;c=mix(c,c*1.55+.012,j*.55*kf);}
  else if(D.z<2.5&&D.z>1.5){float q=u.x/D.w,f=abs(fract(q)-.5)*2.,kf=1.-smoothstep(.3,.9,fw.x/D.w);c*=1.-.34*kf*smoothstep(.55,1.,f);N=normalize(N+cross(vec3(0.,1.,0.),N)*(fract(q)-.5)*.5*kf);rough=.5;spec=.05;}
  else if(D.z<3.5&&D.z>2.5){vec2 q=vec2(u.x/D.w,u.y/(D.w>12.?14.:7.)),f=min(fract(q),1.-fract(q))*vec2(D.w,D.w>12.?14.:7.);float j=1.-min(smoothstep(.06,.16+fw.x,f.x),smoothstep(.06,.16+fw.y,f.y));c*=1.-.42*j*(1.-smoothstep(1.,4.,max(fw.x,fw.y)));c*=1.+(h4(floor(q)+sd).x-.5)*.09;rough=.6;}
  else if(D.z>3.5){float f=fract(u.y/D.w),kf=1.-smoothstep(.25,.8,fw.y/D.w);c*=1.-.4*kf*(1.-smoothstep(0.,.22,f));}
  c*=1.+cloud*.26;c*=mix(.84,1.,smoothstep(0.,3.,u.y));
  float n=floor((S.x-1.5)/A.x);
  if(n>.5&&A.z>0.){
   float off=(S.x-n*A.x)*.5,cx=floor((u.x-off)/A.x),cy=floor(u.y/A.y);
   if(cx>=0.&&cx<n&&(cy+.86)*A.y<hgt){
    vec3 Tn=cross(vec3(0.,1.,0.),N),d=vec3(dot(-V,Tn),-V.y,dot(V,N));d.z=max(d.z,.03);
    vec2 q=vec2(u.x-off-(cx+.5)*A.x,u.y-cy*A.y-B.x),hw=vec2(A.z*.5,A.w);
    vec2 e=vec2(hw.x-abs(q.x),min(q.y,hw.y-q.y))/fw;float in1=clamp(min(e.x,e.y)+.5,0.,1.);
    // A light frame around the opening, a sill, then the glass set back in the wall.
    vec2 fr=vec2(abs(q.x)-hw.x,max(-q.y,q.y-hw.y));float trim=step(max(fr.x,fr.y),.42)*(1.-in1);c=mix(c,c*1.5+.03,trim*.6);
    if(in1>0.){
     vec4 r=h4(vec2(cx+sd*3.1,cy+float(pid)*7.7));vec3 tone=TONE(D.x);tone=mix(tone,tone.bgr,step(.94,r.w)*.35);
     vec2 q2=q+d.xy/d.z*.55;vec2 e2=vec2(hw.x-abs(q2.x),min(q2.y,hw.y-q2.y))/fw;float gls=clamp(min(e2.x,e2.y)+.5,0.,1.);
     vec2 mu=abs(fract(vec2(q2.x/A.z+.5,q2.y/A.w)*B.yz+.5)-.5)/B.yz*vec2(A.z,A.w);float bar=1.-min(B.y>1.5?smoothstep(.07,.13+fw.x,mu.x):1.,B.z>1.5?smoothstep(.07,.13+fw.y,mu.y):1.);bar*=1.-smoothstep(.8,3.,max(fw.x,fw.y));
     float on=step(r.x,min(B.w*1.22,.96)*uLit[pid]),dim=.55+.6*r.y;
     // Near, a window is a room. Far away it is one calm warm light, so it does not flicker.
     vec3 inn=(px>1.25?tone*(.42+.30*r.w):mix(room(vec2(q2.x,q2.y+B.x),normalize(d),vec2(A.x*(r.z>.5?1.9:1.),A.y),13.+9.*r.y,r,tone),tone*(.42+.30*r.w),smoothstep(.6,1.25,px)))*on*dim*mix(.92,7.6,smoothstep(130.,1900.,length(cameraPosition-vW)));
     float bl=step(r.z,D.y);inn=mix(inn,tone*(.62+.12*step(.5,fract(q2.y*2.2)))*on*dim,bl*step(A.w*(.25+.6*r.w),q2.y)*.9);
     float fz=pow(1.-d.z,4.);vec3 gc=inn*(1.-fz*.6)+skyAt(reflect(-V,N))*(.08+fz*.7)+pool(vW.xz+N.xz*16.).rgb*.05;
     vec3 fm=lit(c*.4+.02,N,V,ao,.5,.04,vW,g);gc=mix(gc,fm,bar*.85);gc=mix(lit(c*.55,N,V,ao*.6,.8,.02,vW,g),gc,gls);
     em=gc*in1;c*=1.-in1;ao*=1.-in1*.0;alpha=1.;
     open=in1>.999?0.:1.-in1;bare=true;}
   }}
 }
 else
#endif
 if(k==0){c*=1.+cloud*.2;}
 else if(k==1){float q=u.x/1.6,f=fract(q),kf=1.-smoothstep(.3,.9,fw.x/1.6);c*=1.+cloud*.14;c*=1.-.35*kf*(1.-smoothstep(.0,.16,f));c=mix(c,c*1.4,kf*(1.-smoothstep(.0,.1,abs(f-.2))));rough=.42;spec=.06;}
 else if(k==2){vec2 f=min(fract(u/vec2(9.5,46.)),1.-fract(u/vec2(9.5,46.)))*vec2(9.5,46.);float j=1.-min(smoothstep(.05,.2+fw.x,f.x),smoothstep(.05,.2+fw.y,f.y));c*=1.+cloud*.5;c*=1.-j*.22*(1.-smoothstep(1.,4.,max(fw.x,fw.y)));c*=mix(.62,1.,smoothstep(0.,7.,min(min(u.x,S.x-u.x),min(u.y,S.y-u.y))));}
 else if(k==3){float f=fract(u.y/.62),kf=1.-smoothstep(.2,.7,fw.y/.62),t=h4(vec2(floor(u.x/1.05+floor(u.y/.62)*.5),floor(u.y/.62))).x;c*=1.+(t-.5)*.5*(1.-smoothstep(.3,1.1,fw.x));c*=1.-.45*kf*(1.-smoothstep(0.,.25,f));c*=1.+cloud*.4;}
 else if(k==4){em=c*gl/36.*(uLit[pid]*.8+.2)*mix(1.,1.5,afar(vW));c*=.2;}
 else if(k==5){rough=.08;spec=.09;c*=.35;em=TONE(sd)*gl/255.*1.2;}
 else if(k==6){vec3 an=abs(vN);vec2 lq=an.y>max(an.x,an.z)*1.1?vW.xz:an.x>an.z?vW.zy:vW.xy;float t=texture2D(tN,vW.xz*.05+vW.y*.031).a,t2=clamp(texture2D(tN,lq*.085).b*.45+texture2D(tN,lq.yx*.21+.3).b*.35+texture2D(tN,lq*.47+.7).b*.30,0.,1.),nr=1.-smoothstep(.18,.9,px),rim=abs(dot(normalize(vN),V));if(nr>.02){alpha=smoothstep(.10,.26,rim+.18-(1.-t2)*.62*nr);if(alpha<.3)discard;}c*=mix(.55+.9*t,.30+1.35*smoothstep(.30,.72,t2)*(.6+.6*t),nr);c*=mix(.42,1.15,clamp(N.y*.5+.5,0.,1.));rough=1.;spec=.01;N=normalize(N+vec3(0.,.5,0.));}
 else if(k==7){float a1=texture2D(tN,vW.xz*.011+vec2(0.,-uT*.006)).b-.5,b1=texture2D(tN,vW.xz*.05+vec2(uT*.004,-uT*.012)).b-.5;N=normalize(vec3(a1*.35+b1*.3,1.,b1*.35-a1*.2));rough=.08;spec=.05;c*=1.+a1*.8;em=vec3(.017,.036,.046)*(1.+a1*1.3+b1*.8);
  // Half dry: gravel bars show between the threads of water.
  float dry=smoothstep(.50,.58,texture2D(tN,vW.xz*.023).b*.55+texture2D(tN,vW.xz*.09).r*.45);c=mix(c,vec3(.120,.112,.096)*(.8+b1),dry*.9);em*=1.-dry;rough=mix(.08,.95,dry);spec=mix(.05,.01,dry);}
 else if(k==8){float f=fract(u.y/(.4+sd*.1)),kf=1.-smoothstep(.25,.8,fw.y/(.4+sd*.1));c*=mix(.62,mix(.25,1.15,smoothstep(.1,.6,f)),kf);rough=.6;}
 else if(k==9){float r=length(u),a=atan(u.y,u.x),fr=fwidth(r);c=vec3(.012);float bl=smoothstep(.0,.35,sin((a-uT*(6.+sd))*(sd>8.?6.:4.)+r*1.6))*step(.16,r)*step(r,.93);c=mix(c,vec3(.10,.11,.115),bl*.8);float gr=1.-smoothstep(.05,.12+fr*12.,abs(fract(r*7.)-.5));c=mix(c,vec3(.30),gr*.5*(1.-smoothstep(.03,.1,fr)));c=mix(c,vec3(.34,.36,.37),max(step(.93,r),step(r,.17)));rough=.5;ao*=.9;}
#ifndef FEW
 else if(k==10){ // a street
  float x=u.x,w=S.x,y=u.y;rough=.55;vec3 a=c;float wear=texture2D(tN,vW.xz*.021).b-.5,fine=texture2D(tN,vW.xz*.3).b-.5;a*=1.+wear*.5+fine*.22;
  float lane=abs(x);if(sd<2.5){float tr=exp(-pow((abs(lane-w*.42)-2.9)/1.1,2.));a*=1.-tr*.16;}
  vec3 ink=vec3(.42,.47,.5);float ln=0.,wd=max(.34,uPx*.45*fw.x);
  if(sd<.5)ln=0.;else if(sd<1.5){ink=mix(ink,vec3(.62,.44,.16),.75);ln=(1.-smoothstep(wd*.6,wd*.6+fw.x,abs(lane-.62)))*.8;}
  else if(sd<2.5){ln=(1.-smoothstep(wd*.6,wd*.6+fw.x,abs(lane-w*.96)))*.9;ln=max(ln,(1.-smoothstep(wd*.6,wd*.6+fw.x,abs(lane-w*.6)))*step(fract(y/40.),.3)*.8);float md=1.-smoothstep(w*.17,w*.17+fw.x,lane);a=mix(a,vec3(.030,.034,.026),md);ln=max(ln,(1.-smoothstep(wd*.6,wd*.6+fw.x,abs(lane-w*.21)))*.7);}
  a=mix(a,ink*.55,ln*.8);
  c=a;rough=.7;spec=.03;g=vW.y;bare=true;
  // Damp road: each lamp is mirrored where a mirror would show it, drawn out toward you by the rough surface.
  if(sd<2.5){vec3 r=reflect(-V,normalize(N+vec3(n2.r-.5,0.,n2.g-.5)*.05));vec3 s=vec3(0.);float wt=0.;vec2 st=r.xz/max(r.y,.12),g1=st*6.6*uArea.zw,g2=vec2(-st.y,st.x)/max(length(st),.001)*2.*uArea.zw;
   // Each sample is as long as the gap to the next one, so five are enough and no dots show.
   for(int i=0;i<5;i++){float t=9.+6.6*(float(i)+.5),ww=1.-abs(t-22.)/34.;s+=textureGrad(tHead,(vW.xz+st*t-uArea.xy)*uArea.zw,g1,g2).rgb*ww;wt+=ww;}
   float F=.03+.97*pow(1.-clamp(r.y,0.,1.),4.);float wet=(smoothstep(-.12,.22,wear+fine*.3)*.75+.25)*(1.-smoothstep(3.,40.,vW.y))*smoothstep(-1880.,-1420.,vW.x);   // the road that leaves town in the west dries out, or its end would shine like a plank
   em+=s/wt*F*wet*3.2;em+=skyAt(r)*F*wet*.32;}
  }
 else if(k==11){ // plain ground of a lot
  float t=texture2D(tN,vW.xz*.17).b-.5;c*=1.+cloud*.36+t*.34;
  if(sd>.5&&sd<1.5)c*=1.+.14*sign(sin(vW.x*.262));          // mown grass
  else if(sd>2.5&&sd<3.5){vec2 f=min(fract(vW.xz/12.),1.-fract(vW.xz/12.))*12.;float j=1.-min(smoothstep(.05,.2+px,f.x),smoothstep(.05,.2+px,f.y));c*=1.-j*.3*(1.-smoothstep(.8,3.,px));}
  else if(sd>3.5&&sd<4.5){float f=abs(fract(u.x/9.)-.5)*9.;float j=smoothstep(4.5-max(.3,px*.6),4.5,f)*step(.4,u.y)*step(u.y,S.y-.4);c=mix(c,vec3(.36),j*.5);}
  else if(sd>4.5){c*=1.+.20*sin(vW.z*.55+vW.x*.12)*(1.-smoothstep(1.2,4.,px));}
  rough=.95;spec=.02;g=vW.y;bare=true;}
#endif
 else if(k==12){em=c*.16;c*=.8;}
#ifndef FEW
 else if(k==13){ // the student's path
  float d=u.y,x=abs(u.x),w=min(S.x,max(2.3,fw.x*4.6));vec3 am=vec3(1.,.56,.17);float body=1.-smoothstep(w*.52-fw.x,w*.52+fw.x*.5,x),core=1.-smoothstep(0.,w*.42,x),glow=pow(1.-smoothstep(w*.3,w,x),2.);
  if(d<uRoute.x){float p=fract((d-uT*62.)/210.),run=smoothstep(.0,.55,p)*(1.-smoothstep(.55,.62,p));em=am*(body*(.92+core*.30+run*.55)+glow*.14)*mix(.34,1.,smoothstep(160.,1100.,length(cameraPosition-vW)));alpha=clamp(body+glow*.35,0.,1.);}
  else{float s=34.,f=abs(fract(d/s)-.5)*s,nx=step(d,uRoute.y),hw=max(w*.30,fw.x*.9);float dash=(1.-smoothstep(hw-fw.x*.5,hw+fw.x*.7,x))*(1.-smoothstep(10.5-fw.y*.5,10.5+fw.y*.7,f));dash=mix(dash,(1.-smoothstep(hw*.7,hw*2.6+fw.x,x))*.42,step(uRoute.z,d))*nx;em=am*dash*(.98+.26*sin(uT*2.-d*.02));alpha=dash*.92;}
  if(alpha<.03)discard;return vec4(em,alpha);}
#endif
 else if(k==14){float b=smoothstep(.55,.9,sin(uT*2.4+sd));em=c*(1.2+7.*b)*gl/60.;}
 else if(k==15){vec2 q=u/.9;float f=min(abs(fract(q.x+q.y)-.5),abs(fract(q.x-q.y)-.5)),kf=smoothstep(.12,.5,fw.x/.9);float m=mix(1.-smoothstep(.04,.1,f),.24,kf);m=max(m,step(S.y-.3,u.y));alpha=m*.8;c*=1.4;if(alpha<.04)discard;}
 /* Light from a welding arc, and what it falls on. It burns for a few seconds, rests, and starts again. It trembles by less than a tenth and goes out once in eight seconds: nothing here flashes. */
 else if(k==24){float on=smoothstep(-.72,-.68,sin(uT*.8+sd*2.4)),lo=gl>200.?0.:.14;em=c*gl/36.*(lo+(1.-lo)*on*(.95+.05*sin(uT*57.+sd*9.)))*mix(1.,1.5,afar(vW));c*=.35;}
 else if(k==23){float hot=uHot[pid];c*=.75+hot*1.6;em=c*(.10+hot*.9);}
#ifdef ROCK   // the cut mountain and its tunnels. Only the mine has them
 else if(k==20){ // the cut face: rock, drawn the way a geologist draws it
  vec2 p=u;float dep=vU.z-u.y;vec2 wv=vec2(texture2D(tN,p*.0021).b,texture2D(tN,p*.0021+.37).b)-.5;
  float sF=smoothstep(-2.,2.,p.x-165.-(p.y-215.)*.42),fd=abs(p.x-165.-(p.y-215.)*.42)*.92;
  float s=p.y+.11*p.x+wv.x*74.+13.*sin(p.x*.0125+.6)-sF*34.;s/=31.;float b=floor(s),f=fract(s);vec4 h=h4(vec2(b,3.7));
  vec3 L=vec3(.235,.222,.20),M=vec3(.175,.135,.10),D=vec3(.082,.082,.088),O=vec3(.235,.165,.105);c=h.x<.36?L:h.x<.62?M:h.x<.8?D:O;c*=.86+.3*h.y;
  float j=1.-smoothstep(.0,.05+fwidth(s),min(f,1.-f));vec3 ink=vec3(.02,.018,.016);
  vec2 q=vec2(p.x+wv.y*30.,fract(s)*31.);float ls=0.,ww=fw.x*uPx*.7+.25;
  if(h.x<.36){float r=floor(q.y/10.3);ls=1.-min(smoothstep(ww,ww+fw.y*1.5,abs(fract(q.y/10.3)-.5)*-10.3+5.15),smoothstep(ww,ww+fw.x*1.5,abs(fract(q.x/27.+r*.5)-.5)*-27.+13.5));}
  else if(h.x<.62){float r=floor(q.y/6.);ls=(1.-smoothstep(ww,ww+fw.y*1.5,abs(fract(q.y/6.)-.5)*6.))*step(.42,fract(q.x/23.+r*.37));}
  else if(h.x>.8){vec2 e=q/6.5,i=floor(e);vec2 o=h4(i).xy*.6+.2;ls=1.-smoothstep(.10,.10+fw.x/6.5,length(fract(e)-o));}
  float fine=texture2D(tN2,p*.021).b*.55+texture2D(tN,p*.055).b*.45-.5,sc=texture2D(tN2,p.yx*vec2(.012,.05)).r-.5;c*=1.+fine*1.05+sc*.3;c=mix(c,ink,ls*.36*(1.-smoothstep(1.4,3.5,fw.x)));c=mix(c,ink,j*.42);
  {float bd=texture2D(tN,vec2(s*.11,p.x*.0006)).b;vec3 rk=mix(vec3(.096,.074,.068),vec3(.160,.128,.106),smoothstep(.30,.62,bd));rk=mix(rk,vec3(.066,.068,.082),smoothstep(.60,.82,bd));c=mix(c,rk*(.8+fine*1.3),.62);if(sd<.5)c*=mix(.38,1.,smoothstep(-20.,64.,min(p.x-uCutX.x,uCutX.y-p.x)))*mix(.55,1.,smoothstep(0.,46.,p.y-4.));}
  // The gold: a rusty, broken band along the fault, with specks in it.
  float ore=(1.-smoothstep(3.,25.+wv.x*34.,fd))*smoothstep(18.,60.,dep);c=mix(c,vec3(.33,.16,.055)*(.75+fine*1.4),ore*.72);float spk=step(.985,h4(floor(p*.62)).x)*ore;em+=vec3(1.,.66,.2)*spk*(.55+.45*sin(uT*1.7+p.x))*1.1;c=mix(c,ink,(1.-smoothstep(.4,.9+fw.x,fd))*.8*step(8.,dep));
  float soil=1.-smoothstep(7.,13.+wv.x*9.,dep);c=mix(c,vec3(.10,.068,.044)*(1.+fine),soil);
  // Openings: close to one the rock is lit from below, and the lip is worn dark.
  float m=1e3;vec2 pr=p+vec2(texture2D(tN,p*.03).b-.5,texture2D(tN,p*.03+.5).b-.5)*7.;for(int i=0;i<28;i++){if(i>=nSeg)break;vec4 s4=seg[i];float r=fract(s4.w)*100.;s4.w=floor(s4.w);m=min(m,sdSeg(pr,s4)-r);}
  if(sd<.5){alpha=smoothstep(-.6*fw.x-.2,.6*fw.x+.2,m);if(alpha<.02)discard;}else m=1e3;
  N=normalize(N+vec3(texture2D(tN,p*.03).rg-.5,0.).xyz*vec3(1.6,1.6,0.)*(sd<.5?1.:0.));
  float lip=smoothstep(0.,9.,m);c*=mix(.5,1.,lip);vec3 o=c*amb(normalize(N+vec3(0.,.35,0.)))*1.25+c*sunOn(vW,N)*.5;
  o+=c*vec3(1.,.58,.26)*(exp(-max(m,0.)/17.)*1.15*(.55+.45*smoothstep(-.2,.6,-N.y+.4))+exp(-max(m,0.)/70.)*.24);o+=c*pool(vW.xz+N.xz*14.).rgb*exp(-u.y/80.)*.9;
  o+=vec3(.55,.40,.28)*(1.-smoothstep(1.,3.2+fw.y,dep))*.08;return vec4(o*mix(.22,1.,vC.a)+em,alpha);}
 else if(k==21){ // inside a tunnel: rock lit by a string of lamps
  float s=u.x,y,z;if(sd<.5){y=u.y;z=S.y;}else{z=u.y;y=sd<1.5?0.:S.x;}float H=S.x;float gr=texture2D(tN2,vec2(s*.03,(y+z)*.045)).b*.6+texture2D(tN,vec2(s*.011,(y+z)*.02)).b*.7-.62;c*=1.+gr*1.5;
  float l=0.,a=gl;for(int i=-1;i<2;i++){float q=(floor(s/a)+float(i)+.5)*a;vec3 d=vec3(q-s,H-3.-y,S.y*.38-z);l+=1./(1.+dot(d,d)*.012);}
  vec3 tone=mix(vec3(1.,.66,.34),vec3(1.,.78,.5),texture2D(tN,vec2(s*.002,.3)).b);if(vC.a<.5)tone=vec3(.62,.84,1.);
  float bolt=sd<.5||sd>1.5?1.-smoothstep(.0,.35+fw.x,length(fract(vec2(s,y+z)/5.)-.5)*5.):0.;c=mix(c,vec3(.4),bolt*.4*(1.-smoothstep(.5,1.6,fw.x)));
  vec3 o=c*tone*l*5.4+c*tone*.12;if(sd>.5&&sd<1.5)o+=tone*l*.10*smoothstep(.45,.7,gr+.6);return vec4(o,1.);}
#endif
 else if(k==22){float d=u.y,x=abs(u.x)/S.x,p=fract(d/S.y-uT*.32*(sd>.5?1.:1.)+gl*.13),a=(1.-smoothstep(.2,1.,x))*smoothstep(0.,.5,p)*(1.-smoothstep(.5,.96,p));alpha=a*.85;if(alpha<.04)discard;return vec4(c*2.1,alpha);}
 // Fine light lines on the edges of things, as on a drawn map. They are one pixel wide at any size.
 if(!bare&&S.x>0.&&(k<4||k==8||k>=40)){vec2 e=min(u,S-u)/fw;float ln=1.-smoothstep(.5,1.5,min(e.x,e.y)/uPx);ln*=smoothstep(3.,12.,min(S.x/fw.x,S.y/fw.y));c=mix(c,c*1.55+.022,ln*.5);}
 float hot=bare?0.:uHot[pid];
 vec3 o=em;if(open>0.)o+=lit(c,N,V,ao,rough,spec,vW,g)*open;o+=c*vec3(1.,.72,.4)*hot*.12;
 return vec4(o,alpha);}
void main(){vec4 f=face();gl_FragColor=vec4(air(f.rgb,vW),f.a);
}`;
/* The land itself, printed like a night atlas: tints by height, contour lines every 20 ft with a heavy one every 100, small grid crosses. */
/* The land: dry grass, sage and bare rock, with the map's contour lines drawn on it. vH.x: height for the contour lines. vH.y: how much of the last sun gets here. vH.z: how open the spot is to the sky. */
const LAND=`varying vec3 vW,vN;varying vec3 vH;${COMMON}
float cont(float h,float st,float w){float q=h/st,fd=fwidth(q),f=abs(fract(q-.5)-.5)/max(fd,1e-5);return(1.-smoothstep(w-.5,w+.6,f))*(1.-smoothstep(.20,.46,fd));}
void main(){vec3 N=normalize(vN),V=normalize(cameraPosition-vW);float h=vW.y,n1=texture2D(tN,vW.xz*.0023).b,n2=texture2D(tN,vW.xz*.0171).b,n=n1*.6+n2*.4-.5,fine=texture2D(tN2,vW.xz*.05).b-.5,hill=smoothstep(4.,60.,h);
 float st=smoothstep(.90,.66,N.y),br=smoothstep(.40,.66,n1*.55+n2*.45);vec3 c=mix(vec3(.150,.126,.092),vec3(.080,.090,.062),br);c=mix(c,vec3(.136,.104,.084)*(.45+1.1*texture2D(tN,vec2(vW.x*.0021+vW.z*.0016,vW.y*.0125)).b),st);c*=.62+.76*(n2*.6+(fine+.5)*.4);
 vec2 b=texture2D(tN,vW.xz*.006).rg-.5+(texture2D(tN,vW.xz*.021).rg-.5)*.6;N=normalize(N+vec3(b.x,0.,b.y)*.46*hill);
 vec4 pl=pool(vW.xz);vec3 L=amb(N)*(1.-pl.a*.7)*1.1*vH.z+pl.rgb*mix(1.9,5.0,afar(vW));vec3 sn=uSunC*vH.y*(max(dot(N,normalize(vec3(uSun.x,.16,uSun.z))),0.)*1.25+.10*max(N.y,0.));
 /* The tunnels throw their light out on the floor of the cut and on its two slopes. The ground there is bare earth. */
 float dz=vW.z-uCutX.z,dx=max(max(uCutX.x-vW.x,vW.x-uCutX.y),0.),spill=step(-.5,dz)*exp(-max(dz,0.)/110.)*exp(-dx/80.);c=mix(c,vec3(.120,.092,.072)*(1.+n*.7+fine*.5),min(1.,spill*1.6));
 vec3 o=c*(L+sn);o+=c*vec3(1.,.58,.27)*2.1*spill*(.30+.70*max(dot(N,normalize(vec3((uCutX.x+uCutX.y)*.5-vW.x,40.,uCutX.z-vW.z))),0.));
 // Contour lines belong to the near hills. They thin out with distance and end long before the far ridges.
 float near=exp(-max(length(cameraPosition-vW)-1700.,0.)/420.),thin=near<.02?0.:cont(vH.x,20.,.42*uPx),fat=near<.02?0.:cont(vH.x,100.,.80*uPx),down=mix(.42,1.,smoothstep(.06,.40,V.y))*near*smoothstep(10.,40.,h)*smoothstep(-300.,-460.,vW.z);
 vec3 ink=mix(vec3(.105,.135,.175),vec3(.30,.235,.185),smoothstep(0.,60.,h))*(.62+dot(sn,vec3(.6)));o=mix(o,ink,thin*.34*down);o=mix(o,ink*1.35,fat*.56*down);
 gl_FragColor=vec4(air(o,vW),1.);}`;
const LANDV=`attribute vec3 aH;varying vec3 vW,vN;varying vec3 vH;void main(){vW=position;vN=normal;vH=aH;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`;

C.gl={COMMON,VERT,THINGS,LAND,LANDV,NP};
})();

/* ================================================================ part 3: the things a tech would point at ================================================================ */
(function(){
'use strict';
const C=window.City,{PI,V,mix,rng,ground,K,WI,Pen,along}=C.parts,P=Pen.prototype;
const STEEL='#9aa5aa',DARK='#3c464c',PALE='#c6cdce',CONC='#7d8486',WARM=window.CityLight.WARM,LED=window.CityLight.LED,COOL=[.72,.88,1];
/* The town is one set of lists: light from above, lamps, contact shade, halos, wires, plumes, trees. */
C.book=()=>({pool:[],head:[],dark:[],halo:[],wire:[],plume:[],cotton:[],yard:[],pine:[],sage:[]});
/** Turn a local spot of the pen into the world. */
P.w=function(x,z){const [c,s,X,,Z]=this.m;return[X+x*c+z*s,Z-x*s+z*c,Math.atan2(s,c)]};
P.shadeBox=function(x,z,w,d,h,rot=0,k=1){const [X,Z,r]=this.w(x,z);this.book.dark.push({x:X,z:Z,w,d,r:r+rot,soft:Math.min(46,7+h*.95),k:.82*k})};
P.glowAt=function(x,z,r,c=LED,k=1,o={}){const [X,Z,a]=this.w(x,z);this.book.pool.push({x:X,z:Z,w:o.w||0,d:o.d||0,r:a+(o.r||0),soft:r,round:!o.w,c,k})};
/** Light over a door that people use, and over the doors of a truck dock. rot 0 faces +z. */
P.door=function(x,z,rot=0,w=4,k=1){const s=Math.sin(rot),c=Math.cos(rot);this.glowAt(x+s*7,z+c*7,17,WARM,1.5*k,{w,d:2,r:rot});this.halo(x+s*1.2,9.5,z+c*1.2,2.6,WARM,.8*k)};
P.dock=function(x,z,rot=0,n=3,step=14,k=1){const s=Math.sin(rot),c=Math.cos(rot);for(let i=0;i<n;i++){const u=(i-(n-1)/2)*step,X=x+c*u,Z=z-s*u;this.glowAt(X+s*12,Z+c*12,17,LED,1.05*k,{w:8,d:10,r:rot});this.halo(X+s*1.5,15,Z+c*1.5,3,LED,.9*k)}};
/** arc: the number of a welding arc this light belongs to. It goes on and off with it. */
P.halo=function(x,y,z,s,c=LED,k=1,arc){const [X,Z]=this.w(x,z);this.book.halo.push([X,y+this.m[3],Z,s,c[0]*k,c[1]*k,c[2]*k,arc===undefined?0:10+arc])};
P.lamp=function(x,z,rot=0,o={}){const h=o.h||23,a=o.arm??5,c=o.c||LED,k=o.k??1,[X,Z]=this.w(x+Math.sin(rot)*a,z+Math.cos(rot)*a);
 this.at(x,z,rot,()=>{this.bar([0,o.y?-5:0,0],[0,h,0],.55,'#59646a',{});if(a)this.bar([0,h-.3,0],[0,h+.4,a],.4,'#59646a');this.box(0,h+.1,a,1.1,.35,2.4,'#6a757a');this.box(0,h-.12,a,.9,.22,2,o.hex||'#ffe2b8',{wall:K.glow,top:K.glow,under:0,g:210})},o.y||0);
 this.book.pool.push({x:X,z:Z,soft:o.r||62,round:1,c,k:1.05*k});this.book.head.push({x:X,z:Z,soft:7,round:1,c,k:3.2*k});this.halo(x+Math.sin(rot)*a,h+(o.y||0),z+Math.cos(rot)*a,9,c,.5*k)};
P.wire=function(a,b,sag=6,n=10){const A=this.w(a[0],a[2]),B=this.w(b[0],b[2]);let q=null;for(let i=0;i<=n;i++){const t=i/n,p=[mix(A[0],B[0],t),mix(a[1],b[1],t)-sag*4*t*(1-t),mix(A[1],B[1],t)];if(q)this.book.wire.push(...q,...p);q=p}};
P.plume=function(x,y,z,s,k=1,c=[.62,.70,.78]){const [X,Z]=this.w(x,z);this.book.plume.push([X,y+this.m[3],Z,s,k,...c])};
/** A clipped shrub against a wall, or a plant in a pot or a bed: about 2 ft high at s 1. */
P.shrub=function(x,z,s=1,y=0,c='#4d6340'){this.cyl(x,y,z,1.2*s,1.1*s,c,{seg:7,r2:1.4*s,k:K.leaf,cap:false});this.cyl(x,y+1.1*s,z,1.4*s,.85*s,c,{seg:7,r2:.5*s,k:K.leaf})};
/* In the town a tree stands on its lot. On the hills, and wherever it grows wild (wild), it stands on the triangle that is drawn there, a little deeper where it is steep, so no edge of it hangs in the air. Nothing grows on the steepest ones. */
const DEEP={pine:[3.2,1.05],sage:[1.7,1.05],cotton:[1,.75],yard:[1,.75]};
P.tree=function(x,z,s=1,kind='yard',wild){const [X,Z]=this.w(x,z),D=C.parts.drawn;let y=0;if(!D||!wild&&X>-1240&&X<834&&Z>-442&&Z<770)y=Math.max(0,ground(X,Z));else{const [h,steep]=D(X,Z),[k,most]=DEEP[kind];if(steep>most)return;y=h-s*k*steep}this.book[kind].push([X,y,Z,s])};
/** A closed shape drawn from the side, given width. Points run clockwise, x forward, y up. */
P.prof=function(pts,w,c,o={}){const h=w/2,n=pts.length;let mx=0,my=0;for(const p of pts){mx+=p[0]/n;my+=p[1]/n}for(let i=0;i<n;i++){const a=pts[i],b=pts[(i+1)%n],nx=b[1]-a[1],ny=a[0]-b[0],l=Math.hypot(nx,ny)||1,s=(nx*((a[0]+b[0])/2-mx)+ny*((a[1]+b[1])/2-my))<0?-1:1;this.quad([a[0],a[1],h],[a[0],a[1],-h],[b[0],b[1],-h],[b[0],b[1],h],[nx/l*s,ny/l*s,0],o.edge?.[i]||c,o.ek?.[i]??o.k??0,{U:0,W:0,g:o.eg?.[i]||0})}
 for(const s of [1,-1])for(let i=2;i<n;i++)this.tri([pts[0][0],pts[0][1],h*s],[pts[i-1][0],pts[i-1][1],h*s],[pts[i][0],pts[i][1],h*s],[0,0,s],o.side||c,o.sk??o.k??0);return this};
/* Only the outer side of a wheel. Nobody sees the inner one, and there are hundreds of cars. */
P.wheel=function(x,z,r=1.25,w=.9){this.at(x,z,0,()=>{const n=8,S=[Math.sign(z)||1];for(const s of S){const e=[];for(let j=0;j<n;j++){const f=j/n*2*PI;e.push([Math.cos(f)*r,r+Math.sin(f)*r,s*w/2])}for(let i=2;i<n;i++)this.tri(e[0],e[i-1],e[i],[0,0,s],'#1d2023',0)}for(let j=0;j<n;j++){const f=j/n*2*PI,g=(j+1)/n*2*PI;this.quad([Math.cos(f)*r,r+Math.sin(f)*r,w/2],[Math.cos(f)*r,r+Math.sin(f)*r,-w/2],[Math.cos(g)*r,r+Math.sin(g)*r,-w/2],[Math.cos(g)*r,r+Math.sin(g)*r,w/2],[Math.cos(f),Math.sin(f),0],'#17191b',0,{U:0,W:0})}
  for(const s of S){const e=[];for(let j=0;j<n;j++){const f=(j+.5)/n*2*PI;e.push([Math.cos(f)*r*.54,r+Math.sin(f)*r*.54,s*(w/2+.03)])}for(let i=2;i<n;i++)this.tri(e[0],e[i-1],e[i],[0,0,s],'#7d868a',0)}})};
/** A patch on the face or the tail of a vehicle: grille, lamp, bumper. The face runs from a to b (x forward, y up). The patch lies on it from height y0 to y1 and never sinks in. */
P.patch=function(a,b,y0,y1,z0,z1,c,k=0,g=0,out=.035){if(b[1]<a[1])[a,b]=[b,a];const dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy),s=a[0]+b[0]>0?1:-1,nx=s*dy/l,ny=-s*dx/l,at=(y,z)=>[a[0]+dx*(y-a[1])/dy+nx*out,y+ny*out,z];this.quad(at(y0,z0),at(y0,z1),at(y1,z1),at(y1,z0),[nx,ny,0],c,k,{U:0,W:0,g})};
/* The dark gap over a wheel. */
P.arch=function(x,r,z,m=.2){const s=Math.sign(z),e=[];for(let j=0;j<=6;j++){const f=j/6*PI;e.push([x+Math.cos(f)*(r+m),r+Math.sin(f)*(r+m),z])}for(let i=2;i<=6;i++)this.tri(e[0],e[i-1],e[i],[0,0,s],'#101417',0)};
/* Three everyday shapes from the side: sedan, SUV, pickup. b body, w half its width, g glass house, v half its width, p posts between the side windows, t wheels (back, front, radius).
   Heights on the face and the tail: h lamps and from where to where across, a grille and half its width, u what is below it, l tail lamps and across, m bumper, n plate. */
const RIDES=[
 {b:[[-7.5,1.1],[7.4,1.1],[7.68,1.9],[7.5,2.68],[6.9,2.95],[3.2,3.35],[-7,3.45],[-7.6,3.28],[-7.78,2.25]],w:3,g:[[-6.4,3.4],[3.4,3.3],[1.1,4.9],[-4.6,5]],v:2.6,p:[-1.5],t:[-4.7,4.6,1.15],h:[2.02,2.56,1.65,2.9],a:[2.06,2.48,1.4],u:[1.22,1.62,2.2],l:[2.62,3.08,1.6,2.9],m:[1.15,1.6],n:[2.56,2.96]},
 {b:[[-7.9,1.35],[7.5,1.35],[7.85,2.15],[7.7,3.2],[7.05,3.6],[3.6,4],[-7.65,4.05],[-8,2.6]],w:3.1,g:[[-7.6,4],[3.9,3.95],[2,5.8],[-7,5.9]],v:2.75,p:[-4.4,-.6],t:[-4.75,4.9,1.25],h:[2.5,3.06,1.75,3],a:[2.35,3.05,1.5],u:[1.5,1.95,2.3],l:[2.8,3.75,2.4,3],m:[1.4,2],n:[2.8,3.22]},
 {b:[[-8.5,1.55],[7.9,1.55],[8.3,2.35],[8.15,3.5],[7.5,3.85],[3.8,4.1],[-8.5,4.02],[-8.62,2.6]],w:3.15,g:[[-1.7,4],[4,4.05],[2.2,6],[-1.3,6.05]],v:2.75,p:[1],t:[-5.2,5.1,1.35],h:[2.72,3.36,1.75,3.05],a:[2.5,3.38,1.6],u:[1.66,2.24,3.05,1],l:[2.75,3.75,2.6,3.1],m:[1.66,2.3,1],n:[1.85,2.2,1]}];
/** A parked or driving car, nose along local x. type 0 sedan, 1 SUV, 2 pickup. Left out, the spot decides, so a row of cars is mixed as in any mining town. */
P.car=function(x,z,rot,c,on=0,y=0,type){const [X,Z,r]=this.w(x,z),q=Math.abs(Math.sin(X*12.9898+Z*78.233)*43758.5453)%1,R=RIDES[type??(q<.4?0:q<.68?1:2)],{b,w,g,v}=R,n=b.length,[F0,F1,F2]=[b[1],b[2],b[3]],[B0,B1,B2]=[b[0],b[n-1],b[n-2]],G='#1b2429',D='#15191c',M='#9aa4a8',f=F1[0]+.3,hy=(R.h[0]+R.h[1])/2;
 this.at(x,z,rot,()=>{this.prof(b,w*2,c,{k:1,sk:0});this.prof(g,v*2,G,{edge:{2:c},k:K.glass,ek:{0:0,2:0},side:c,sk:0});
  const y0=Math.max(g[0][1],g[1][1])+.1,y1=g[2][1]-.24,on1=(p,q,h)=>p[0]+(q[0]-p[0])*(h-p[1])/(q[1]-p[1]),E=[[on1(g[0],g[3],y0)+.5,on1(g[0],g[3],y1)+.42],...R.p.map(a=>[a,a]),[on1(g[1],g[2],y0)-.42,on1(g[1],g[2],y1)-.34]],[tb,tf,tr]=R.t;
  for(const s of [1,-1]){for(let i=1;i<E.length;i++){const a=E[i-1],e=E[i],l=i>1?.17:0,m=i<E.length-1?.17:0,o=s*(v+.03);this.quad([a[0]+l,y0,o],[e[0]-m,y0,o],[e[1]-m,y1,o],[a[1]+l,y1,o],[0,0,s],G,K.glass,{U:0,W:0})}
   const o=s*(w+.02),e=b[0][1];this.quad([tb+tr+.2,e,o],[tf-tr-.2,e,o],[tf-tr-.2,e+.34,o],[tb+tr+.2,e+.34,o],[0,0,s],'#1d2326',0,{U:0,W:0});for(const a of [tb,tf]){this.arch(a,tr,s*(w+.015));this.wheel(a,s*(w-.25),tr,.7)}
   this.patch(F1,F2,R.h[0],R.h[1],s*R.h[2],s*R.h[3],on?'#fff0d8':'#c2c9cb',on?K.glow:0,255);this.patch(B1,B2,R.l[0],R.l[1],s*R.l[2],s*R.l[3],on?'#ff3b22':'#7a231b',on?K.glow:0,150)}
  this.patch(F1,F2,R.a[0],R.a[1],-R.a[2],R.a[2],D);this.patch(F0,F1,R.u[0],R.u[1],-R.u[2],R.u[2],R.u[3]?M:D);this.patch(B0,B1,R.m[0],R.m[1],.3-w,w-.3,R.m[2]?M:'#22282c');this.patch(R.n[2]?B0:B2,B1,R.n[0],R.n[1],-.5,.5,'#c3c9cb',0,0,.06);
  if(R===RIDES[2]){this.flat(-8.25,-2.6,-1.95,2.6,4.1,'#1b2023',0,{U:0,W:0});if(q*50%1<.5)this.box(-2.8,4.06,0,1.5,.9,5.7,'#aab3b6',{skip:'b'})}},y);
 this.book.dark.push({x:X,z:Z,w:f-B1[0]-1.6,d:w*2-.6,r:r+rot,soft:5,k:.7});if(on){const a=Math.cos(rot),e=Math.sin(rot);this.glowAt(x+a*24,z-e*24,26,[1,.9,.72],.55);this.halo(x+a*f,hy+y,z-e*f,7,[1,.9,.72],.55);this.halo(x+a*(B1[0]-.3),R.l[0]+.2+y,z-e*(B1[0]-.3),4,[1,.12,.05],.5)}};
P.suv=function(x,z,rot,c,on,y){this.car(x,z,rot,c,on,y,1)};P.pickup=function(x,z,rot,c,on,y){this.car(x,z,rot,c,on,y,2)};
/** The service van: high roof, ladder rack, the site's blue stripe and its snowflake. */
P.van=function(x,z,rot,on=1){this.at(x,z,rot,()=>{const w='#e3e8ea',g='#18222a',d='#3b4347',k='#20282d',b='#2aa3bb',h=3.35,F=[[9.9,1.3],[10.42,2.3],[10.2,3.95]],B=[[-10,1.3],[-10.2,9]];
 this.prof([B[0],...F,[9.6,4.45],[7.1,5.1],[4.7,8.7],[3.6,9.35],[-9.7,9.5],B[1]],6.7,w,{k:0,ek:{5:K.glass},edge:{1:d,5:g},sk:0});
 // The face: a dark band with the grille between the lamps, the plate, the opening in the bumper. Wipers and the white posts beside the windshield.
 this.patch(F[1],F[2],2.85,3.85,-h,h,k);for(const y of [3.08,3.4])this.patch(F[1],F[2],y,y+.1,-1.65,1.65,'#9aa5a9',0,0,.06);this.patch(F[1],F[2],2.36,2.76,-.5,.5,'#c9cfd1',0,0,.05);this.patch(F[0],F[1],1.55,2,-2,2,'#14191c');
 for(const q of [-2.1,.5])this.bar([7.12,5.2,q],[6.25,6.55,q+1.75],.07,'#0c1013');
 // The tail: two doors with windows, lamps up the corners, the bumper.
 this.patch(...B,1.35,1.95,-h,h,d);this.patch(...B,2.1,8.9,-.05,.05,'#8b979c');this.patch(...B,3,3.42,.5,1.5,'#c9cfd1');
 for(const s of [1,-1]){const o=s*(h+.03),q=(p,c,k=0,m={})=>this.quad(...p.map(([a,b])=>[a,b,o]),[0,0,s],c,k,{U:0,W:0,...m});
  this.patch(F[1],F[2],3,3.72,s*2.05,s*3.3,'#fff3df',K.glow,on?255:24,.06);this.patch([7.1,5.1],[4.7,8.7],5.12,8.68,s*2.95,s*h,w);this.patch(...B,3.2,5.4,s*2.8,s*3.25,'#ff3b22',K.glow,on?150:16);this.patch(...B,5.8,8.1,s*.35,s*2.7,g,K.glass);
  q([[9.55,3.02],[10.3,2.98],[10.2,3.78],[9.65,3.7]],'#fff3df',K.glow,{g:on?120:16});q([[2.6,5.2],[6.4,5.2],[4.6,7.9],[2.6,7.9]],g,K.glass);q([[-10,3.3],[9.2,3.3],[9.15,4.14],[-10,4.6]],'#35c3d8');q([[-7.6,5.4],[-.4,5.4],[-.4,7.4],[-7.6,7.4]],'#cfd8db',0,{U:7,W:2});q([[-4.8,1.3],[4.7,1.3],[4.7,1.7],[-4.8,1.7]],d);for(const a of [2.05,.75])q([[a,4.68],[a+.62,4.68],[a+.62,4.86],[a,4.86]],k);
  // The snowflake: six arms with two short branches each, painted flat on the panel.
  const arm=(a,b,t)=>{const l=Math.hypot(b[0]-a[0],b[1]-a[1]),u=-(b[1]-a[1])/l*t,v=(b[0]-a[0])/l*t;this.quad(...[[a[0]+u,a[1]+v],[a[0]-u,a[1]-v],[b[0]-u,b[1]-v],[b[0]+u,b[1]+v]].map(([m,n])=>[m-4,n+6.4,s*(h+.05)]),[0,0,s],b2,0,{U:0,W:0})},b2=b;for(let i=0;i<6;i++){const f=(i+.5)/6*2*PI,d=(r,e)=>[Math.cos(f+e)*r,Math.sin(f+e)*r];arm([0,0],d(.9,0),.06);for(const e of [.38,-.38])arm(d(.5,0),d(.8,e),.05)}
  this.bar([1.7,1.5,s*(h+.02)],[1.7,9.1,s*(h+.02)],.07,'#8b979c');this.box(5.75,4.95,s*3.86,.55,1.5,1,k);for(const a of [-6.4,6.3]){this.arch(a,1.35,s*(h+.012),.24);this.wheel(a,s*2.95,1.35,.95)}}
 for(const b of [-2.3,2.3])this.box(0,9.5,b,12,.25,.25,DARK);
 for(let i=0;i<4;i++)this.box(-5+i*3.6,9.6,0,.25,.25,5,DARK);for(const b of [-1.2,-.1]){this.bar([-9,10.1,b],[7,10.1,b],.25,'#c8892f')}for(let i=0;i<9;i++)this.bar([-8.4+i*1.8,10.1,-1.2],[-8.4+i*1.8,10.1,-.1],.18,'#c8892f');this.pipe([[-9,10.05,1.6],[6,10.05,1.6]],.25,'#d3d9db',{seg:8})});   // an orange ladder and a white tube for copper pipe
 const [X,Z,r]=this.w(x,z);this.book.dark.push({x:X,z:Z,w:19,d:6,r:r+rot,soft:7,k:.8});if(on){this.glowAt(x+Math.cos(rot)*30,z-Math.sin(rot)*30,30,[1,.92,.78],.7);for(const b of [-2.65,2.65])this.halo(x+Math.cos(rot)*10.6+Math.sin(rot)*b,3.36,z-Math.sin(rot)*10.6+Math.cos(rot)*b,8,[1,.93,.8],.7)}};
P.truck=function(x,z,rot,c='#aeb7bb',on=0,o={}){const long=o.trailer!==false;this.at(x,z,rot,()=>{ // tractor and a 48 ft refrigerated trailer, nose along x
 if(long){this.box(-9,3.6,0,48,9.6,8.4,'#d5dadb',{wall:1,top:1});this.box(15.9,6.6,0,2.4,5.4,6.6,'#c9d2d6',{wall:{all:0,e:K.louver}});this.disc(16,12.05,0,1.7,DARK,K.fan,{seg:12});this.box(-9,2.6,0,46,1,3,'#23292d');for(const a of [-29,-24.6])for(const b of [-3.3,3.3])this.wheel(a,b,1.7,1.7);this.box(-33.1,1.7,0,.3,.5,7.4,'#59646a');for(const b of [-3.35,3.35])this.box(-33.1,3.65,b,.3,.8,1.2,'#ff3b22',{wall:K.glow,g:on?150:16});for(const b of [-3.2,3.2])this.box(-33,2.1,b,.25,1.6,.3,'#59646a')}
 if(o.cab!==false){this.prof([[20,2],[34,2],[34.4,6],[32.6,6.9],[30.4,11.4],[20.4,11.8]],8,c,{ek:{3:K.glass},edge:{3:'#182229'}});for(const s of [1,-1])this.quad([26.4,6.9,s*4.05],[31.2,6.9,s*4.05],[29.8,10.2,s*4.05],[26.4,10.2,s*4.05],[0,0,s],'#182229',K.glass,{U:0,W:0});this.box(17.5,2.1,0,23,1.3,3.4,'#23292d');this.box(10.6,3.2,0,4,.5,4,'#3a4347');for(const a of [8.4,12.8,30.6])for(const b of [-3.1,3.1])this.wheel(a,b,1.6,1.5);
  const F=[[34,2],[34.4,6]],M='#9aa5a9';this.patch(...F,2.05,3.05,-4,4,M);this.patch(...F,3.3,5.75,-1.8,1.8,'#1b2226');for(const y of [3.8,4.4,5])this.patch(...F,y,y+.13,-1.8,1.8,M,0,0,.06);
  for(const s of [1,-1]){this.patch(...F,3.6,4.5,s*2.2,s*3.8,on?'#fff0d8':'#c2c9cb',on?K.glow:0,255);this.box(31.5,7.5,s*4.5,.45,2.2,.8,'#20282d');this.box(24.6,1.5,s*3.45,5,1.9,1.5,'#a4adb0');this.cyl(19.4,3.6,s*3.5,.3,10,'#b3bcbf',{seg:8})}}});
 const [X,Z,r]=this.w(x,z);this.book.dark.push({x:X,z:Z,w:long?66:20,d:8,r:r+rot,soft:9,k:.85});if(on){this.glowAt(x+Math.cos(rot)*60,z-Math.sin(rot)*60,38,[1,.9,.72],.7);this.halo(x+Math.cos(rot)*35,4.2,z-Math.sin(rot)*35,10,[1,.9,.72],.8)}};

/* ---------- machines on roofs and pads ---------- */
/** Condensing unit at a house: louvered on all sides, fan on top, on a pad. rot turns the service side. */
P.condenser=function(x,y,z,s=1,rot=0){this.at(x,z,rot,()=>{const w=2.9*s,h=3*s;this.box(0,0,0,w+1.2,.35,w+1.2,'#8a8f8f');this.box(0,.35,0,w,h,w,'#a9b3b2',{wall:K.louver,seed:1});for(const a of [-1,1])for(const b of [-1,1])this.bar([a*w/2,.35,b*w/2],[a*w/2,h+.45,b*w/2],.18*s,'#8b9695');this.box(0,h+.35,0,w+.1,.16,w+.1,'#8f9a99');this.disc(0,h+.56,0,w*.44,DARK,K.fan,{seg:14,seed:1})},y)};
/** Packaged rooftop unit on its curb: coil end with fans on top, a hood for fresh air at the other end. */
P.rtu=function(x,y,z,s=1,rot=0,o={}){this.at(x,z,rot,()=>{const w=13*s,d=7.2*s,h=5.4*s;this.box(0,0,0,w*.86,1.2,d*.86,'#5d6669');this.box(-w*.16,1.2,0,w*.68,h,d,'#b3bab8',{wall:1,topc:'#9ea6a5'});this.box(w*.34,1.2,0,w*.32,h*.96,d,'#a4adab',{wall:K.louver,seed:2,topc:'#8e9796'});for(const b of [-.25,.25])this.disc(w*.34,1.2+h*.96+.12,b*d,d*.21,DARK,K.fan,{seg:14,seed:b>0?1:3});
  this.prof([[-w*.5,1.2+h*.35],[-w*.5-2.2*s,1.2+h*.35],[-w*.5,1.2+h*.88]],d*.7,'#a4adab');this.box(-w*.12,1.2+h,-d*.1,2.2*s,1.1*s,1.5*s,'#8e9796');this.box(-w*.05,2.4,d/2+.05,1.3,2.2,.5,'#6d777a')},y);this.shadeRoof(x,y,z)};
P.shadeRoof=()=>{};
/** Upblast grease fan: tall hinged curb, spun bowl, grease box. */
P.upblast=function(x,y,z,s=1){this.at(x,z,0,()=>{this.box(0,0,0,3*s,2.4*s,3*s,'#8d979a');this.cyl(0,2.4*s,0,1.1*s,.9*s,'#a9b2b4',{seg:12,cap:false});this.cyl(0,3.1*s,0,1.2*s,1.5*s,'#b7c0c1',{r2:2.1*s,seg:16,capk:0});this.cyl(0,4.3*s,0,.75*s,1.2*s,'#8d979a',{seg:10,r2:.6*s});this.box(1.9*s,1.6*s,0,1,.7,1.2,'#6d777a')},y)};
/** Makeup air unit: a long case with a slanted intake hood. The hood is at local -x. */
P.makeup=function(x,y,z,w=16,d=8,h=5,rot=0){this.at(x,z,rot,()=>{this.box(0,0,0,w*.9,1.1,d*.82,'#5d6669');this.box(0,1.1,0,w,h,d,'#a8b1ae',{wall:3+0?1:1,topc:'#949d9b'});this.prof([[-w/2,1.4],[-w/2-4,1.6],[-w/2-4,2.2],[-w/2,1.1+h]],d*.92,'#98a19f');this.box(w*.22,1.1,d/2+.06,w*.3,h*.72,.1,'#7d8786',{wall:K.louver,seed:1});this.box(-w*.1,1.2+h,0,1,1.6,1,'#8c9694')},y)};
/** A flat bank with a row of fans: air-cooled condenser or chiller. */
P.fanbank=function(x,y,z,l,w,h,n,o={}){this.at(x,z,o.rot||0,()=>{const rows=o.rows||1,t=o.legs??1.6;for(let i=0;i<=n;i++)for(const b of [-1,1])this.bar([-l/2+i*l/n,0,b*w*.42],[-l/2+i*l/n,t+.2,b*w*.42],.35,'#6c777b');this.box(0,t,0,l,h,w,o.c||'#a3adad',{wall:K.louver,seed:1,topc:'#8c9797'});for(let i=0;i<n;i++)for(let j=0;j<rows;j++){const X=-l/2+(i+.5)*l/n,Z=((j+.5)/rows-.5)*w,r=Math.min(l/n,w/rows)*.42;this.cyl(X,t+h,Z,r,.7,'#9aa4a4',{seg:16,cap:false});this.disc(X,t+h+.6,Z,r*.97,DARK,K.fan,{seg:16,seed:i%3})}if(o.box)this.box(-l/2-1.6,t,0,3.2,h*.95,w*.9,'#939d9e',{wall:1})},y)};
/** Cooling tower: louvers below, solid above, a fan in its ring on top, a ladder. */
P.tower=function(x,y,z,s=10,o={}){this.at(x,z,o.rot||0,()=>{const h=o.h||12,c=o.c||'#a9b0ab';this.box(0,0,0,s+1.4,1,s+1.4,'#6f7778');this.box(0,1,0,s,h*.52,s,c,{wall:K.louver,seed:6});this.box(0,1+h*.52,0,s+.3,h*.34,s+.3,c,{wall:1,topc:'#8f9893'});this.cyl(0,1+h*.86,0,s*.40,h*.17,'#b8beba',{seg:22,cap:false,r2:s*.42});this.disc(0,1+h*.98,0,s*.385,DARK,K.fan,{seg:22,seed:0});for(const q of [-.6,.6])this.bar([s/2+.5,0,q],[s/2+.5,h+3,q],.2,'#d1b45a');for(let i=0;i<9;i++)this.bar([s/2+.5,1+i*1.4,-.6],[s/2+.5,1+i*1.4,.6],.14,'#d1b45a')},y);if(o.plume!==0)this.plume(x,y+(o.h||12)+1,z,s*.9,o.plume??1)};
/** Standby generator in its case, on its own fuel tank. */
P.generator=function(x,z,rot=0,o={}){this.at(x,z,rot,()=>{const w=o.w||22,d=9;this.box(0,0,0,w+3,.6,d+3,'#777e7e');this.box(0,.6,0,w,1.8,d,'#4a5357');this.box(0,2.4,0,w,7.6,d,'#a8a48f',{wall:{all:1,e:K.louver,w:K.louver},seed:5,topc:'#98947f'});for(const i of [-.3,-.05,.2])this.box(w*i,3,d/2+.05,3.2,6,.12,'#959180');this.box(-w*.12,10,0,w*.4,1.7,2.6,'#6f6c60');this.cyl(w*.22,10,0,.55,5.2,'#8d9698',{seg:9})})};
P.transformer=function(x,z,s=1,rot=0,o={}){this.at(x,z,rot,()=>{const w=8*s,h=7*s,d=6*s;this.box(0,0,0,w+4*s,.7,d+4*s,'#6d7475');this.box(0,.7,0,w,h,d,'#8c999b',{wall:0});for(const q of [-1,1]){this.box(q*(w/2+1.2*s),1.3*s,0,2.1*s,h*.78,d*.86,'#7d8a8c',{wall:K.louver,seed:3});this.disc(q*(w/2+1.2*s),1.3*s+h*.78+.1,0,.9*s,DARK,K.fan,{seg:10})}for(const q of [-2,0,2]){this.cyl(q*s*1.2,h+.7,0,.36*s,2.6*s,'#b7a08b',{r2:.2*s,seg:8});this.cyl(q*s*1.2,h+3.3*s,0,.2*s,.5*s,'#d6dcdd',{seg:6})}if(o.big)this.at(0,-d*.32,0,()=>this.pipe([[-w*.46,h+3.4*s,0],[w*.46,h+3.4*s,0]],1.1*s,'#8c999b',{seg:10}))})};
P.fence=function(pts,h=8,o={}){for(let i=1;i<pts.length;i++){const a=pts[i-1],b=pts[i],l=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.round(l/12)),t=this.thin||this;this.thinQuad([a[0],0,a[1]],[b[0],0,b[1]],h);for(let j=0;j<=n;j++){const x=mix(a[0],b[0],j/n),z=mix(a[1],b[1],j/n);this.bar([x,0,z],[x,h+.3,z],.3,'#7b868a')}this.bar([a[0],h,a[1]],[b[0],h,b[1]],.2,'#7b868a')}};
/** Chain link goes into its own mesh, so it casts no solid shadow. */
P.thinQuad=function(a,b,h){const t=this.net,l=Math.hypot(b[0]-a[0],b[2]-a[2]),n=[(b[2]-a[2])/l,0,-(b[0]-a[0])/l];const o=t.m;t.m=this.m;t.id=this.id;t.quad(a,b,[b[0],h,b[2]],[a[0],h,a[2]],n,'#8d999d',K.fence,{U:l,W:h});t.m=o};
P.pine=function(x,z,s=1){this.tree(x,z,s,'pine')};
/** Steel pole or lattice tower for the big wires. Gives back the three places a wire hangs from. */
P.pylon=function(x,z,h=92,rot=0,y=0){const S='#7f8b91';this.at(x,z,rot,()=>{const b=8,t=1.6,L=[0,.3,.56,.76,1],W=k=>mix(b,t,Math.pow(k,.8));for(let i=1;i<L.length;i++){const a=L[i-1],c=L[i],p=W(a),q=W(c);for(const [u,v] of [[1,1],[1,-1],[-1,-1],[-1,1]]){let foot=a*h;if(!a&&C.parts.drawn){const [X,Z]=this.w(u*p,v*p);foot=Math.min(0,C.parts.drawn(X,Z)[0]-y-.6)}this.bar([u*p,foot,v*p],[u*q,c*h,v*q],.75,S);const [u2,v2]=[-v,u];this.bar([u*p,a*h,v*p],[u2*q,c*h,v2*q],.4,S)}}
  for(const [k,r] of [[.78,17],[.9,13]]){this.bar([-r,h*k,0],[r,h*k,0],.9,S);for(const q of [-1,1])this.bar([q*2,h*(k+.055),0],[q*r,h*k,0],.5,S)}},y);const o=[];for(const [q,k] of [[-16,.78],[16,.78],[-12,.9]]){const [X,Z]=this.w(x+q*Math.cos(rot),z-q*Math.sin(rot));o.push([X,y+h*k-3,Z]);this.bar([x+q*Math.cos(rot),y+h*k,z-q*Math.sin(rot)],[x+q*Math.cos(rot),y+h*k-3,z-q*Math.sin(rot)],.5,'#8fb0b8')}return o};
P.hang=function(a,b,sag=14){for(let i=0;i<a.length;i++){let q=null;for(let j=0;j<=12;j++){const t=j/12,p=[mix(a[i][0],b[i][0],t),mix(a[i][1],b[i][1],t)-sag*4*t*(1-t),mix(a[i][2],b[i][2],t)];if(q)this.book.wire.push(...q,...p);q=p}}};
/** The flag on its pole, from both sides: thirteen stripes, the blue field with fifty stars next to the pole. Two lights at the foot shine on it, so it may fly after dark. It blows to the north-east like everything here. h: the pole, s: the flag from its top to its lower edge, in feet. */
P.flag=function(x,z,h,s=6){const l=s*5/3,top=h-.9,at=(u,v,o=0)=>{const f=u/l,w=Math.sin(f*7.4+.6)*.15*s*f*(1.25-f*.35)+o;return[x+.3+.83*u+.56*w,top-v-f*f*s*.17,z-.56*u+.83*w]},
  piece=(a,b,c,d,col)=>{const m=(a+b)/2,p=at(m-.1,0),q=at(m+.1,0),k=((q[0]-p[0])*.56+(q[2]-p[2])*.83)/.2;this.quad(at(a,d),at(b,d),at(b,c),at(a,c),[.56,0,.83],col,K.glow,{U:0,W:0,g:Math.round(13*(1+1.25*k))})};
 this.cyl(x,0,z,.3,h,'#c8cfd0',{seg:7,r2:.18,cap:false});this.cyl(x,h,z,.42,.7,'#c9a24a',{seg:7});this.cyl(x,0,z,2.4,.8,'#a29a89',{seg:12});
 for(let r=0;r<13;r++)for(let i=r<7?4:0;i<10;i++)piece(i*l/10,(i+1)*l/10,r*s/13,(r+1)*s/13,r%2?'#e6e3da':'#b3221f');for(let i=0;i<4;i++)piece(i*l/10,(i+1)*l/10,0,s*7/13,'#2f437c');
 const e=s*.021;for(let r=0;r<9;r++)for(let i=0;i<(r%2?5:6);i++){const u=l*.4*(i*2+(r%2?2:1))/12,v=s*7/13*(r+1)/10;for(const o of [-.04,.04])this.quad(at(u-e,v,o),at(u,v+e,o),at(u+e,v,o),at(u,v-e,o),[.56,0,.83],'#e6e3da',K.glow,{U:0,W:0,g:16})}
 for(const q of [-1,1]){this.box(x+q*3.4,0,z+1.6,.9,.9,.9,'#3a4347',{top:K.glow,topc:'#fff1da',g:120});this.halo(x+q*3.4,1.3,z+1.6,1.6,LED,.45)}this.glowAt(x,z,10,LED,.8)};
P.person=function(x,z,c='#c97a4a',y=0){const q=(x*7.3+z*3.1)%6.28;this.at(x,z,q,()=>{for(const [b,a] of [[-.36,.32],[.36,-.22]]){this.bar([a,0,b],[0,2.75,b*.8],.42,'#2b323b');this.box(a+.12,0,b,.85,.28,.4,'#1b1f24')}this.cyl(0,2.6,0,.5,2.05,c,{seg:8,r2:.66});for(const b of [-.78,.78]){this.bar([.05,4.5,b*.9],[.18,3.4,b*1.08],.3,c);this.bar([.18,3.4,b*1.08],[.62,2.75,b],.24,'#b98f72')}this.cyl(0,4.65,0,.2,.3,'#b98f72',{seg:6});this.cyl(0,4.88,0,.34,.36,'#b98f72',{seg:8,r2:.4});this.cyl(0,5.24,0,.42,.34,'#3a3029',{seg:8,r2:.2})},y)};
C.tone={STEEL,DARK,PALE,CONC,WARM,LED,COOL};
})();

/* ================================================================ ready made: a house, the good house, parking rows ================================================================ */
(function(){
'use strict';
const C=window.City,{PI,V,mix,rng,K,WI,Pen}=C.parts,{STEEL,DARK,PALE,CONC,WARM,LED,COOL}=C.tone,HP=PI/2;
const GRASS='#2f3b2c',LAWN='#34442f',PAVE='#3a4146',ASPH='#2b3136',WALK='#565e61',YARD='#3b3a35',EARTH='#332e28';
const SKIN=['#b9b3a4','#8f9ba0','#a8937c','#c3c2ba','#7d8b86','#a59a92','#93877b'],TILE=['#4a4d52','#5b4c44','#3f474e','#57524c'];
function home(p,x,z,rot,o={}){const r=o.r||(()=>.5),w=o.w||44,d=o.d||30,h=o.h||9.6,c=o.c||'#b9b3a4',t=o.t||'#4a4d52';
 p.at(x,z,rot,()=>{p.shadeBox(0,0,w,d,20);p.box(0,0,0,w+1,.9,d+1,'#767b7a');p.box(0,.9,0,w,h,d,c,{wall:WI.home,seed:o.seed||1,skip:'t'});p.gable(0,h+.9,0,w,d,o.rh||8,t,{gc:c,gk:0});
  const g=o.garage??1;if(g){const s=o.gs||1,gx=s*(w/2+8.5);p.box(gx,0,2,18,9,22,c,{wall:0,skip:'t',seed:2});p.gable(gx,9,2,22,18,5.4,t,{gc:c,rot:HP});p.box(gx,.3,13.05,14.5,7.2,.3,'#cdd1cf',{wall:K.louver,seed:14});p.flat(gx-8,13.2,gx+8,43,.07,'#4c5356',K.lot,{seed:3});p.shadeBox(gx,2,18,22,14);if(r()>.35)p.car(gx+(r()-.5),30,-HP+(r()>.5?PI:0),['#7f8a90','#8a3b34','#2f4a5f','#c9cdcc','#4b5a4a'][Math.floor(r()*5)])}
  p.box(-w*.12,.9,d/2+.1,3.4,7,.3,o.door||'#7b4a34');p.box(-w*.12,0,d/2+3,8,.8,6,'#82868a');for(const s of [-1,1])p.bar([-w*.12+s*3.6,.8,d/2+5.4],[-w*.12+s*3.6,8.4,d/2+5.4],.45,'#d2d3cd');p.box(-w*.12,8.3,d/2+3,9,.5,6.6,t);p.flat(-w*.12-1.6,d/2+6,-w*.12+1.6,43-z*0,.07,'#5b6163',K.lot,{seed:3});
  p.cyl(w*.2,h+4,-d*.2,.35,6.4,'#9aa1a2',{seg:7});p.cyl(-w*.28,h+3,-d*.24,.22,4.6,'#c7ccca',{seg:6});p.condenser(-(o.gs||1)*(w/2+4),0,-d*.12,1,HP);p.shadeBox(-(o.gs||1)*(w/2+4),-d*.12,3,3,3);
  if(o.lamp){p.glowAt(-w*.12,d/2+5,24,WARM,1.05);p.box(-w*.12+2.6,6.6,d/2+.3,.5,.8,.5,'#ffdca0',{wall:K.glow,g:230})}p.glowAt(w*.22,d/2+5,17,WARM,.45,{w:w*.4,d:2})})}
function fine(hs,x,z,rot,o){hs.at(x,z,rot,()=>{const w=56,d=36,c=o.c,t=o.t;hs.flat(-50,-60,50,46,.06,LAWN,K.lot,{seed:1});hs.shadeBox(0,0,w,d,24);hs.box(0,0,0,w+1,1.2,d+1,'#7b807f');hs.box(0,1.2,0,w,9.6,d,c,{wall:WI.home,seed:9,skip:'t'});hs.gable(0,10.8,0,w,d,11,t,{gc:c,gk:0});
  // Two dormers for the half floor, a chimney, a plumbing vent, a furnace flue.
  for(const x of [-13,13]){hs.box(x,12.6,10.6,9,6.4,8,c,{wall:{all:0,s:WI.shed},seed:4,skip:'t'});hs.gable(x,19,10.6,8,9,3.4,t,{gc:c,rot:HP,over:.8})}
  hs.box(17,14,-6,3,13,3,'#7a5a4c',{wall:WI.brick});hs.box(17,27,-6,3.6,.7,3.6,'#a7a49a');hs.cyl(-18,16,-8,.35,5.4,'#c7ccca',{seg:7});hs.cyl(4,18,-6,.5,4.6,'#a9b1b2',{seg:8});hs.cyl(4,22.4,-6,.9,.5,'#8d9698',{seg:8});
  // Porch.
  hs.box(-6,0,21.5,30,1.1,8,'#8b8d88');hs.box(-6,0,26.6,8,.55,2.4,'#8b8d88');for(const x of [-20,-10.5,-1.5,8])hs.box(x,1.1,24.6,.8,8,.8,'#e2e1da');hs.quad([-22,9.1,26.4],[10,9.1,26.4],[10,11.6,17.6],[-22,11.6,17.6],[0,.96,.28],t,K.shingle);hs.box(-6,8.6,26,32,.6,.7,'#e2e1da');hs.box(-6,1.2,18.15,3.6,7.2,.3,o.door);hs.box(-2.6,6.6,18.4,.5,.8,.5,'#ffdca0',{wall:K.glow,g:220});hs.glowAt(-6,28,o.porch?34:24,WARM,o.porch?1.9:.9);hs.halo(-2.6,7,18.8,o.porch?13:6,WARM,o.porch?1.3:.7);
  // Outside on the wall: gas meter, electric meter, disconnect. The unit stands on a pad with its two lines.
  if(!o.yard){hs.condenser(-34.5,0,-3,1.15,HP);hs.shadeBox(-34.5,-3,3.4,3.4,4);hs.box(-28.3,4.2,-3,.4,1.6,1,'#aab2b3');hs.pipe([[-28.2,2.6,-1.6],[-30,2.4,-1.6],[-32.6,1.6,-2.2]],.24,'#1b1e20');hs.pipe([[-28.2,2.4,-1.1],[-30,2.2,-1.1],[-32.6,1.3,-1.8]],.1,'#b9683a',{seg:5});}hs.box(-28.4,4.6,8,.5,2.4,1.5,'#9aa4a6');hs.box(-28.9,1.4,12,1.2,1.4,1.3,'#8f999b');hs.pipe([[-28.8,2.6,12],[-28.8,4,12],[-28.1,4,12]],.12,'#8f999b',{seg:5});
  hs.flat(-8,28,-4,46,.09,'#6a7071',K.lot,{seed:3});hs.flat(30,8,46,46,.09,'#5a6163',K.lot,{seed:3});hs.car(38,20,HP,'#4f6b7d');for(const [x,z,s] of o.yard?[[42,-34,1],[-44,-30,.85]]:[[-44,24,.92],[42,-30,1],[-40,-36,.85]])hs.tree(x,z,s);for(let i=0;i<7;i++)hs.tree(-26+i*2.7+(i>2?16:0),19.8,.5,'sage')
  // The yard side: a patio with its door, and the unit on a pad by the wall with its two lines and its disconnect.
  if(o.yard){hs.flat(-22,-40,6,-18,.12,'#7b8283',K.lot,{seed:3});hs.box(-9,1.2,-18.2,11,7.4,.3,'#ffcf96',{wall:K.glow,g:38});hs.box(-9,1.2,-18.45,.4,7.4,.2,'#d9dcda');hs.glowAt(-9,-25,18,WARM,.9,{w:10,d:2});hs.condenser(17,0,-23.4,1.25,0);hs.shadeBox(17,-23.4,3.6,3.6,4);hs.box(22.6,4.4,-18.3,1.1,1.7,.5,'#aab2b3');hs.pipe([[21.4,4.6,-18.6],[20.6,2.6,-19.8],[19,2.2,-22]],.12,'#8f999b',{seg:5});hs.pipe([[14.6,7.6,-18.4],[14.6,2.4,-18.8],[15.4,1.8,-21.4]],.27,'#1b1e20');hs.pipe([[13.9,7.6,-18.4],[13.9,2.2,-18.8],[15,1.4,-21.4]],.12,'#b9683a',{seg:5});
   hs.cyl(-15,0,-31,2.2,2.5,'#6d5f4c',{seg:12});for(const [a,b] of [[-19,-31],[-11,-31],[-15,-35]])hs.box(a,0,b,1.7,1.6,1.7,'#59636a');hs.box(0,0,-34,3.4,3.2,2,'#2c3236');hs.person(-13,-26,'#c97a4a');hs.fence([[-50,-20],[-50,-60],[50,-60],[50,-20]],5)}})}
function parking(p,x0,z0,n,o={}){const r=o.r,w=9,L=18;const x1=x0+n*w;p.flat(x0,z0,x1,z0+L,.12,ASPH,K.lot,{seed:4,U:n*w,W:L});if(o.two)p.flat(x0,z0+L+(o.aisle||24),x1,z0+2*L+(o.aisle||24),.12,ASPH,K.lot,{seed:4,U:n*w,W:L});const C2=['#7f8a90','#8a3b34','#2f4a5f','#c9cdcc','#4b5a4a','#a9b0b2','#3a3f44','#b0a58f'];for(let i=0;i<n;i++)for(const q of o.two?[0,L+(o.aisle||24)]:[0])if(r()<(o.fill??.6))p.car(x0+(i+.5)*w,z0+q+L/2,HP+(r()>.5?PI:0),C2[Math.floor(r()*8)],0,.1)}
C.kit={home,fine,parking,SKIN,TILE,HP,GRASS,LAWN,PAVE,ASPH,WALK,YARD,EARTH};C.place={};
})();
