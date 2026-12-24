/* The rig, part 2: shapes with real edges, and a small kit for building machines out of them.

   Real sheet metal, castings and tubing have rounded edges that catch the light, so every shape here does too.

   const g=Rig.gear((k,part)=>{            measure in inches; the finished machine is in feet
     k.box('paint',29,36,29, 0,18,0);      material, width, height, depth, then the center
     const c=part('compressor',0,2,0);     a named piece a student can point at, with its own kit
     c.lathe('enamel',[[0,14],[3.5,13,2],[3.5,1,1],[0,0]]);
   });

   Rig.fuse(g) is run for you: everything that never moves on its own is joined by material, so a machine with
   four hundred pieces draws in a few dozen calls. Mark a piece that must stay separate with userData.keep=true. */
(function(){
'use strict';
const T=THREE,Rig=window.Rig||(window.Rig={}),PI=Math.PI,V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
const cache=new Map(),once=(key,make)=>{if(!cache.has(key))cache.set(key,make());return cache.get(key)};

function finish(pos,nor,uv,idx,o={}){
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 if(!o.sure){// Turn every triangle to face the way its normals do.
  const a=V(),b=V(),c=V(),n=V();for(let i=0;i<idx.length;i+=3){a.fromArray(pos,idx[i]*3);b.fromArray(pos,idx[i+1]*3);c.fromArray(pos,idx[i+2]*3);b.sub(a);c.sub(a);b.cross(c);n.fromArray(nor,idx[i]*3);const m=V().fromArray(nor,idx[i+1]*3).add(n);if(b.dot(m)<0){const t=idx[i+1];idx[i+1]=idx[i+2];idx[i+2]=t}}}
 g.setIndex(idx);return g}

/* ---------- box with rounded edges ---------- */
const FACES=[[[1,0,0],[0,0,-1],[0,1,0]],[[-1,0,0],[0,0,1],[0,1,0]],[[0,1,0],[1,0,0],[0,0,-1]],[[0,-1,0],[1,0,0],[0,0,1]],[[0,0,1],[1,0,0],[0,1,0]],[[0,0,-1],[-1,0,0],[0,1,0]]];
function box(w,h,d,r,s){
 const least=Math.min(w,h,d);r=Math.min(r??Math.min(.12,least*.14),least*.499);s=s??(r>.5?4:2);
 return once(['b',w,h,d,r,s].join(),()=>{
  const half=[w/2,h/2,d/2],pos=[],nor=[],uv=[],idx=[],line=[];
  for(let i=s;i>=0;i--)line.push([-1,-Math.tan(i/s*PI/4)]);for(let i=0;i<=s;i++)line.push([1,Math.tan(i/s*PI/4)]);
  const n=line.length;
  for(const [N,A,B] of FACES){
   const ax=x=>Math.abs(x[0])*half[0]+Math.abs(x[1])*half[1]+Math.abs(x[2])*half[2],ha=ax(A),hb=ax(B),hn=ax(N),at=pos.length/3;
   for(const [sb,tb] of line)for(const [sa,ta] of line){
    const l=1/Math.hypot(ta,tb,1),p=[],q=[];for(let i=0;i<3;i++){q[i]=(N[i]+A[i]*ta+B[i]*tb)*l;p[i]=N[i]*(hn-r)+A[i]*sa*(ha-r)+B[i]*sb*(hb-r)+q[i]*r}
    pos.push(...p);nor.push(...q);uv.push((sa*(ha-r)+ta*l*r)/(2*ha)+.5,(sb*(hb-r)+tb*l*r)/(2*hb)+.5)}
   for(let j=0;j<n-1;j++)for(let i=0;i<n-1;i++){const a=at+j*n+i;idx.push(a,a+1,a+n+1,a,a+n+1,a+n)}}
  return finish(pos,nor,uv,idx,{sure:true})})}

/* ---------- a line with rounded corners, then spun around an axis ---------- */
/** Points are [x,y,round]. Gives back samples {x,y,nx,ny}. The normal points to the left of the way the line runs. */
function trace(pts,o={}){
 const n=pts.length,out=[],P=pts.map(p=>[p[0],p[1]]),closed=!!o.closed,m=closed?n:n-1,dir=[],len=[],cut=pts.map(()=>0);
 for(let i=0;i<m;i++){const a=P[i],b=P[(i+1)%n],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1e-9;dir[i]=[(b[0]-a[0])/l,(b[1]-a[1])/l];len[i]=l}
 for(let i=0;i<n;i++){if(!closed&&(i===0||i===n-1))continue;const a=dir[(i-1+m)%m],b=dir[i%m],r=pts[i][2]??o.round??0,dot=Math.max(-1,Math.min(1,a[0]*b[0]+a[1]*b[1])),th=Math.acos(dot);cut[i]=r&&th>.02?Math.min(r*Math.tan(th/2),len[(i-1+m)%m]*.49,len[i%m]*.49):0}
 const steps=o.steps||4;
 for(let i=0;i<m;i++){const a=P[i],d=dir[i],j=(i+1)%n,nx=-d[1],ny=d[0];
  out.push({x:a[0]+d[0]*cut[i],y:a[1]+d[1]*cut[i],nx,ny},{x:P[j][0]-d[0]*cut[j],y:P[j][1]-d[1]*cut[j],nx,ny});
  if(cut[j]>0&&(closed||j<n-1)){const e=dir[(i+1)%m],cr=d[0]*e[1]-d[1]*e[0],th=Math.acos(Math.max(-1,Math.min(1,d[0]*e[0]+d[1]*e[1]))),R=cut[j]/Math.tan(th/2),s=Math.sign(cr)||1,x0=P[j][0]-d[0]*cut[j],y0=P[j][1]-d[1]*cut[j],cx=x0-d[1]*R*s,cy=y0+d[0]*R*s;
   const q=Math.max(1,Math.ceil(steps*th/(PI/2)));for(let k=1;k<q;k++){const f=th*k/q*s,c=Math.cos(f),z=Math.sin(f),vx=x0-cx,vy=y0-cy,px=vx*c-vy*z,py=vx*z+vy*c;out.push({x:cx+px,y:cy+py,nx:-px/R*s,ny:-py/R*s})}}}
 if(closed)out.push({...out[0]});return out}
/** Spin a profile around the y axis. List it from the top, out, then down: [radius, height, round]. `from` and `arc` cut a slice out. */
function lathe(pts,o={}){
 const {seg=36,from=0,arc=PI*2,steps}=o,make=()=>{
  const L=trace(pts,{steps,round:o.round}),pos=[],nor=[],uv=[],idx=[],n=Math.max(3,Math.round(seg*arc/(PI*2))),m=L.length;let total=0;const v=[0];for(let i=1;i<m;i++){total+=Math.hypot(L[i].x-L[i-1].x,L[i].y-L[i-1].y);v.push(total)}
  for(let j=0;j<=n;j++){const f=from+arc*j/n,s=Math.sin(f),c=Math.cos(f);for(let i=0;i<m;i++){const p=L[i];pos.push(p.x*s,p.y,p.x*c);nor.push(p.nx*s,p.ny,p.nx*c);uv.push(j/n,1-v[i]/total)}}
  for(let j=0;j<n;j++)for(let i=0;i<m-1;i++){if(L[i].x===L[i+1].x&&L[i].y===L[i+1].y)continue;const a=j*m+i,b=a+m;if(L[i].x>1e-6)idx.push(a,a+1,b);if(L[i+1].x>1e-6)idx.push(b,a+1,b+1)}
  return finish(pos,nor,uv,idx)};
 return o.fresh?make():once('l'+JSON.stringify([pts,seg,from,arc,steps,o.round]),make)}
/** The flat face left where a slice was cut out of a lathe. Close the profile yourself: list it all the way around. */
function section(pts,angle=0){return once('s'+JSON.stringify([pts,angle]),()=>{const s=new T.Shape(trace(pts,{closed:true}).map(p=>new T.Vector2(p.x,p.y)));return new T.ShapeGeometry(s,6).rotateY(angle-PI/2)})}
/** A cylinder along y. `bevel` softens both rims; r2 is the top radius when it tapers. */
function cyl(r,h,o={}){const top=o.r2??r,b=o.bevel??Math.min(.1,h*.2,r*.2);return lathe([[0,h/2],[top,h/2,b],[r,-h/2,b],[0,-h/2]],{seg:o.seg||(r>4?48:r>1?32:r>.3?20:12),from:o.from,arc:o.arc,steps:o.steps||3})}
/** A pipe wall you can see both sides of. */
function sleeve(r,h,wall,o={}){const b=o.bevel??Math.min(wall*.3,.06);return lathe([[r-wall,-h/2,b],[r-wall,h/2,b],[r,h/2,b],[r,-h/2,b],[r-wall,-h/2,0]],{seg:o.seg||32,from:o.from,arc:o.arc,steps:2})}

/* ---------- tube along a path ---------- */
/** Stations along a path: corners become true arcs of radius `bend`, the way a tubing bender leaves them. */
function route(pts,bend=1,steps=7){
 const P=pts.map(p=>p.isVector3?p.clone():V(...p)),out=[],D=[];for(let i=0;i<P.length-1;i++)D.push(P[i+1].clone().sub(P[i]));const L=D.map(d=>d.length());D.forEach(d=>d.normalize());
 const cut=P.map((p,i)=>{if(!i||i===P.length-1)return 0;const th=D[i-1].angleTo(D[i]);if(th<.02||th>PI-.02)return 0;const r=pts[i][3]??bend;return Math.min(r*Math.tan(th/2),L[i-1]*(i===1?.98:.49),L[i]*(i===P.length-2?.98:.49))});
 for(let i=0;i<D.length;i++){
  out.push({p:P[i].clone().addScaledVector(D[i],cut[i]),t:D[i].clone()},{p:P[i+1].clone().addScaledVector(D[i],-cut[i+1]),t:D[i].clone()});
  const c=cut[i+1];if(c>0){const a=D[i],b=D[i+1],th=a.angleTo(b),R=c/Math.tan(th/2),s=P[i+1].clone().addScaledVector(a,-c),mid=b.clone().sub(a).normalize(),C=P[i+1].clone().addScaledVector(mid,R/Math.cos(th/2)),e=s.sub(C).divideScalar(R),n=Math.max(2,Math.ceil(steps*th/(PI/2)));
   for(let k=1;k<n;k++){const f=th*k/n;out.push({p:C.clone().addScaledVector(e,R*Math.cos(f)).addScaledVector(a,R*Math.sin(f)),t:a.clone().multiplyScalar(Math.cos(f)).addScaledVector(e,-Math.sin(f)).normalize()})}}}
 const keep=[out[0]];for(const s of out.slice(1))if(s.p.distanceToSquared(keep.at(-1).p)>1e-10||s.t.distanceToSquared(keep.at(-1).t)>1e-6)keep.push(s);
 let d=0;keep.forEach((s,i)=>{if(i)d+=s.p.distanceTo(keep[i-1].p);s.d=d});return keep}
/** A soft line through every point, for wires and hoses. */
function sweep(pts,n){const c=new T.CatmullRomCurve3(pts.map(p=>p.isVector3?p:V(...p)),false,'centripetal'),k=n||Math.max(12,pts.length*9),out=[];let d=0;for(let i=0;i<=k;i++){const u=i/k,p=c.getPointAt(u),t=c.getTangentAt(u);if(i)d+=p.distanceTo(out[i-1].p);out.push({p,t,d})}return out}
/** Skin a list of stations. `r` may be a number, or a function of the distance along the path. uv.x is that distance, so flow can run along it. */
function tube(path,r,o={}){
 const S=path[0]?.t?path:o.soft?sweep(path,o.steps):route(path,o.bend??1,o.steps),seg=o.seg||(typeof r==='number'&&r<.12?8:16),pos=[],nor=[],uv=[],idx=[],R=typeof r==='function'?r:()=>r;
 let n=Math.abs(S[0].t.y)<.9?V(0,1,0):V(1,0,0);n.sub(S[0].t.clone().multiplyScalar(n.dot(S[0].t))).normalize();const q=new T.Quaternion();
 S.forEach((s,i)=>{if(i){q.setFromUnitVectors(S[i-1].t,s.t);n.applyQuaternion(q).normalize()}const b=s.t.clone().cross(n),k=R(s.d);
  for(let j=0;j<=seg;j++){const f=j/seg*PI*2,x=n.x*Math.cos(f)+b.x*Math.sin(f),y=n.y*Math.cos(f)+b.y*Math.sin(f),z=n.z*Math.cos(f)+b.z*Math.sin(f);pos.push(s.p.x+x*k,s.p.y+y*k,s.p.z+z*k);nor.push(x,y,z);uv.push(s.d,j/seg)}});
 const m=seg+1;for(let i=0;i<S.length-1;i++)for(let j=0;j<seg;j++){const a=i*m+j,b=a+m;idx.push(a,b,a+1,b,b+1,a+1)}
 if(o.caps!==false)for(const [s,e,i] of [[S[0],-1,0],[S.at(-1),1,S.length-1]]){const c=pos.length/3,t=s.t.clone().multiplyScalar(e);pos.push(...s.p.toArray());nor.push(...t.toArray());uv.push(s.d,.5);for(let j=0;j<=seg;j++){pos.push(...pos.slice((i*m+j)*3,(i*m+j)*3+3));nor.push(...t.toArray());uv.push(s.d,.5)}for(let j=0;j<seg;j++)e>0?idx.push(c,c+1+j,c+2+j):idx.push(c,c+2+j,c+1+j)}
 const g=finish(pos,nor,uv,idx);g.userData.length=S.at(-1).d;g.userData.path=S;return g}
/** A coil spring or a wound capillary tube, standing on y. */
function helix(R,pitch,turns,r,o={}){const n=Math.ceil(turns*(o.steps||20)),S=[];let d=0;for(let i=0;i<=n;i++){const f=i/n*turns*PI*2,p=V(Math.cos(f)*R,f/(PI*2)*pitch,Math.sin(f)*R),t=V(-Math.sin(f)*R,pitch/(PI*2),Math.cos(f)*R).normalize();if(i)d+=p.distanceTo(S[i-1].p);S.push({p,t,d})}return tube(S,r,{seg:o.seg||8})}

/* ---------- sheet and plate ---------- */
/** A flat plate cut to an outline, thickness along z, centered. Outline points are [x,y,round]. Holes are outlines or [x,y,radius] circles in `holes`. */
function plate(pts,depth,o={}){
 return once('p'+JSON.stringify([pts,depth,o]),()=>{
  const b=Math.min(o.bevel??.04,depth*.45),k=b>0?(o.segs||2):0,pos=[],nor=[],uv=[],idx=[],z1=depth/2;
  /** An outline with the way out at every point, and how far to step in for the bevel. Square corners get a proper miter. */
  const ring=(P,steps,hole)=>{const L=trace(P,{closed:true,steps}),n=L.length;let area=0;for(let i=0;i<n-1;i++)area+=L[i].x*L[i+1].y-L[i+1].x*L[i].y;const s=(area>0?-1:1)*(hole?-1:1);
   return L.map((p,i)=>{const near=j=>{const q=L[(j+n)%n];return Math.hypot(q.x-p.x,q.y-p.y)<1e-7&&Math.hypot(q.nx-p.nx,q.ny-p.ny)>1e-5?q:null},q=near(i+1)||near(i-1)||(i===0?near(n-2):i===n-1?near(1):null);let ox=p.nx,oy=p.ny;if(q){const d=1+p.nx*q.nx+p.ny*q.ny;if(d>.15){ox=(p.nx+q.nx)/d;oy=(p.ny+q.ny)/d}}return{x:p.x,y:p.y,nx:p.nx*s,ny:p.ny*s,ox:ox*s,oy:oy*s}})};
  const circle=(x,y,r)=>{const c=o.curve||10,m=c*4;return Array.from({length:m+1},(_,i)=>{const f=i/m*PI*2,a=Math.cos(f),e=Math.sin(f);return{x:x+a*r,y:y+e*r,nx:-a,ny:-e,ox:-a,oy:-e}})};
  const loops=[ring(pts,o.steps||5,false),...(o.holes||[]).map(h=>typeof h[0]==='number'?circle(...h):ring(h,4,true))];
  // Walls: down one bevel, the straight side, then the other bevel.
  const rows=[];for(let i=0;i<=k;i++){const f=k?i/k*PI/2:PI/2;rows.push([1-Math.sin(f),z1-b*(1-Math.cos(f)),Math.sin(f),Math.cos(f)])}for(let i=k;i>=0;i--){const [a1,z,h,n]=rows[i];rows.push([a1,-z,h,-n])}
  for(const L of loops){const at=pos.length/3,m=rows.length;let run=0;L.forEach((p,i)=>{if(i)run+=Math.hypot(p.x-L[i-1].x,p.y-L[i-1].y);for(const [inn,z,h,n] of rows){pos.push(p.x-p.ox*b*inn,p.y-p.oy*b*inn,z);nor.push(p.nx*h,p.ny*h,n);uv.push(run,z)}});
   for(let i=0;i<L.length-1;i++){if(L[i].x===L[i+1].x&&L[i].y===L[i+1].y)continue;for(let j=0;j<m-1;j++){const a=at+i*m+j,c=a+m;idx.push(a,c,a+1,c,c+1,a+1)}}}
  const flat=L=>L.slice(0,-1).filter((p,i,A)=>!i||Math.hypot(p.x-A[i-1].x,p.y-A[i-1].y)>1e-7).map(p=>new T.Vector2(p.x-p.ox*b,p.y-p.oy*b)),sh=new T.Shape(flat(loops[0]));for(const L of loops.slice(1))sh.holes.push(new T.Path(flat(L)));
  const cap=new T.ShapeGeometry(sh),q=cap.attributes.position,ci=cap.index.array;for(const e of [1,-1]){const at=pos.length/3;for(let i=0;i<q.count;i++){pos.push(q.getX(i),q.getY(i),z1*e);nor.push(0,0,e);uv.push(q.getX(i),q.getY(i))}for(const i of ci)idx.push(at+i)}
  return finish(pos,nor,uv,idx)})}
const rect=(w,h,r=0,x=0,y=0)=>[[x-w/2,y-h/2,r],[x+w/2,y-h/2,r],[x+w/2,y+h/2,r],[x-w/2,y+h/2,r]];
/** A propeller: `n` wide blades with twist and sweep, turning about y. */
function propeller(R,hub,n,o={}){
 return once('f'+JSON.stringify([R,hub,n,o]),()=>{
  const {root=38,tip=22,chord=.95,sweep=.35,camber=.09,thick=R*.012}=o,A=12,B=9,pos=[],idx=[],deg=PI/180;
  for(let k=0;k<n;k++){const at=pos.length/3,loop=B*2;
   for(let i=0;i<=A;i++){const u=i/A,r=hub+(R-hub)*u,be=(root+(tip-root)*u)*deg,span=2*PI*r/n*chord*(.62+.3*Math.sin(u*PI*.86+.35)),shape=1-.55*Math.pow(Math.max(0,u-.72)/.28,3),c=span*shape,sw=sweep*u*u;
    for(let j=0;j<loop;j++){const top=j<B,t=top?-.5+j/(B-1):.5-(j-B)/(B-1),y=camber*c*(1-4*t*t)+(top?1:-1)*thick*.5*Math.sqrt(Math.max(.08,1-4*t*t)),x=c*t,tx=x*Math.cos(be)-y*Math.sin(be),ay=x*Math.sin(be)+y*Math.cos(be),f=k/n*2*PI+sw+tx/r;pos.push(r*Math.cos(f),ay,r*Math.sin(f))}}
   for(let i=0;i<A;i++)for(let j=0;j<loop;j++){const a=at+i*loop+j,b=at+i*loop+(j+1)%loop;idx.push(a,b,a+loop,b,b+loop,a+loop)}
   for(let j=1;j<loop-1;j++)idx.push(at+A*loop,at+A*loop+j,at+A*loop+j+1)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(pos.length/3*2),2));
  // Point the faces out: the top of each blade must look up.
  return g})}
/** Hex bolt head with its washer, standing on y. */
const bolt=(s=.25)=>once('bolt'+s,()=>merge([[lathe([[0,s*.95],[s*.92,s*.95,s*.12],[s*1.02,s*.8],[s*1.02,s*.16],[0,s*.16]],{seg:6,steps:1})],[cyl(s*1.45,s*.16,{seg:18,bevel:s*.05}),new T.Matrix4().makeTranslation(0,s*.08,0)]]));
/** Phillips pan head sheet metal screw. */
const screw=(s=.18)=>once('screw'+s,()=>merge([[lathe([[0,s*.62],[s*.7,s*.52,s*.25],[s,s*.1,s*.1],[s,0]],{seg:14,steps:2})]]));

/* ---------- boards ---------- */
/** Say which way the grain runs: along the longest side, unless told. Each board is cut from its own place in a tree. Works on a copy, because shapes are shared. */
let sawn=0;function saw(g,along){
 if(g.attributes.aW)return g;if(!g.boundingBox)g.computeBoundingBox();const b=g.boundingBox,s=[b.max.x-b.min.x,b.max.y-b.min.y,b.max.z-b.min.z],i=along??s.indexOf(Math.max(...s)),j=(i+1)%3,k=(i+2)%3,m=[(b.max.x+b.min.x)/2,(b.max.y+b.min.y)/2,(b.max.z+b.min.z)/2];
 const r=Rig.rng(97+sawn++*31),x=r()*240,far=1.5+r()*3.4,turn=r()*PI*2,y=Math.cos(turn)*far+s[j]*.3*(r()-.5),z=Math.sin(turn)*far+s[k]*.3*(r()-.5),p=g.attributes.position,a=new Float32Array(p.count*3);
 for(let n=0;n<p.count;n++){const q=[p.getX(n)-m[0],p.getY(n)-m[1],p.getZ(n)-m[2]];a[n*3]=q[i]+x;a[n*3+1]=q[j]+y;a[n*3+2]=q[k]+z}
 const c=new T.BufferGeometry();for(const n in g.attributes)c.setAttribute(n,g.attributes[n]);c.setIndex(g.index);c.userData=g.userData;c.setAttribute('aW',new T.BufferAttribute(a,3));return c}

/* ---------- joining ---------- */
/** Join [geometry, matrix] pairs into one. */
function merge(list){
 let nv=0,ni=0;for(const [g] of list){nv+=g.attributes.position.count;ni+=g.index?g.index.count:g.attributes.position.count}
 const wood=list.length&&list.every(([g])=>g.attributes.aW)?new Float32Array(nv*3):null,pos=new Float32Array(nv*3),nor=new Float32Array(nv*3),uv=new Float32Array(nv*2),idx=nv>65535?new Uint32Array(ni):new Uint16Array(ni),v=V(),nm=new T.Matrix3();let ov=0,oi=0;
 for(const [g,m] of list){const p=g.attributes.position,n=g.attributes.normal,t=g.attributes.uv,c=p.count;if(m)nm.getNormalMatrix(m);
  for(let i=0;i<c;i++){v.fromBufferAttribute(p,i);if(m)v.applyMatrix4(m);v.toArray(pos,(ov+i)*3);v.fromBufferAttribute(n,i);if(m)v.applyMatrix3(nm).normalize();v.toArray(nor,(ov+i)*3)}
  if(t)for(let i=0;i<c;i++){uv[(ov+i)*2]=t.getX(i);uv[(ov+i)*2+1]=t.getY(i)}
  if(wood)wood.set(g.attributes.aW.array,ov*3);
  const flip=m&&m.determinant()<0,q=g.index?g.index.count:c,at=i=>(g.index?g.index.getX(i):i)+ov;for(let i=0;i<q;i+=3){idx[oi+i]=at(i);idx[oi+i+1]=at(flip?i+2:i+1);idx[oi+i+2]=at(flip?i+1:i+2)}ov+=c;oi+=q}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('normal',new T.BufferAttribute(nor,3));g.setAttribute('uv',new T.BufferAttribute(uv,2));if(wood)g.setAttribute('aW',new T.BufferAttribute(wood,3));g.setIndex(new T.BufferAttribute(idx,1));return g}
/** A piece that has to stay on its own: named parts, anything marked keep or moving, and anything drawn in many copies. */
const alone=o=>o.userData.part||o.userData.keep||o.isInstancedMesh||o.isSprite||o.isLight||o.isLine||o.isPoints;
function fuse(root){
 const homes=[root];root.traverse(o=>{if(o!==root&&alone(o)&&!o.isMesh)homes.push(o)});root.updateMatrixWorld(true);
 for(const home of homes){
  const by=new Map(),gone=[],inv=home.matrixWorld.clone().invert();
  const walk=o=>{for(const c of o.children){if(alone(c)||c.isInstancedMesh)continue;if(c.isMesh){if(!by.has(c.material))by.set(c.material,[]);by.get(c.material).push(c);gone.push(c)}walk(c)}};walk(home);
  for(const [mat,list] of by){if(list.length<2&&list[0].parent===home)continue;const m=new T.Mesh(merge(list.map(c=>[c.geometry,inv.clone().multiply(c.matrixWorld)])),mat);m.castShadow=list.some(c=>c.castShadow);m.receiveShadow=true;m.renderOrder=list[0].renderOrder;home.add(m);for(const c of list){c.parent.remove(c);c.userData.fused=true}}
  // Groups that are empty now can go.
  const tidy=o=>{for(const c of o.children.slice()){if(alone(c))continue;tidy(c);if(c.isGroup&&!c.children.length)o.remove(c)}};tidy(home)}
 return root}

/* ---------- the kit ---------- */
const TURN={x:[0,0,-PI/2],y:[0,0,0],z:[PI/2,0,0],'-x':[0,0,PI/2],'-y':[PI,0,0],'-z':[-PI/2,0,0]};
/** Helpers that add shapes to a group. Materials are skin names, [name, settings], or a material. */
function kit(g){
 const M=m=>Array.isArray(m)?Rig.skin(...m):Rig.skin(m);
 const cut=(geo,m)=>{const q=M(m);return q.userData.board?[saw(geo,q.userData.along),q.userData.board()]:[geo,q]};
 const add=(geo,m,x=0,y=0,z=0,rot)=>{const o=new T.Mesh(...cut(geo,m));o.position.set(x,y,z);if(rot)typeof rot==='string'?o.rotation.set(...TURN[rot]):o.rotation.set(...rot);const see=!o.material.transparent;o.castShadow=see;o.receiveShadow=true;g.add(o);return o};
 const K={group:g,add,
  box:(m,w,h,d,x,y,z,o={})=>add(box(w,h,d,o.r,o.s),m,x,y,z,o.rot),
  cyl:(m,r,h,x,y,z,o={})=>add(cyl(r,h,o),m,x,y,z,o.axis||o.rot),
  sleeve:(m,r,h,wall,x,y,z,o={})=>add(sleeve(r,h,wall,o),m,x,y,z,o.axis||o.rot),
  lathe:(m,pts,x,y,z,o={})=>add(lathe(pts,o),m,x,y,z,o.axis||o.rot),
  tube:(m,pts,r,o={})=>add(tube(pts,r,o),m),
  wire:(m,pts,r=.06,o={})=>add(tube(pts,r,{soft:true,seg:6,...o}),m),
  plate:(m,pts,depth,x,y,z,o={})=>add(plate(pts,depth,o),m,x,y,z,o.axis||o.rot),
  ring:(m,R,r,x,y,z,o={})=>add(once(['t',R,r,o.seg||48].join(),()=>new T.TorusGeometry(R,r,o.thin||10,o.seg||48).rotateX(PI/2)),m,x,y,z,o.axis||o.rot),
  ball:(m,r,x,y,z,o={})=>add(once(['o',r,o.seg||24].join(),()=>new T.SphereGeometry(r,o.seg||24,(o.seg||24)/2)),m,x,y,z,o.rot),
  helix:(m,R,pitch,turns,r,x,y,z,o={})=>add(helix(R,pitch,turns,r,o),m,x,y,z,o.axis||o.rot),
  bolts:(m,list,s=.25,o={})=>{for(const [x,y,z,axis] of list)add(o.screw?screw(s):bolt(s),m,x,y,z,axis||o.axis||'y')},
  /** A label or plate drawn with Rig.print. It faces +z unless turned. */
  print:(m,w,h,x,y,z,rot)=>{const o=add(once(['q',w,h].join(),()=>new T.PlaneGeometry(w,h)),m,x,y,z,rot);o.castShadow=false;return o},
  /** A group to hold things that are placed together. */
  at:(x=0,y=0,z=0,rot)=>{const s=new T.Group();s.position.set(x,y,z);if(rot)s.rotation.set(...rot);g.add(s);return kit(s)},
  /** A named piece. Students can point at it, and it can be moved, hidden or lit on its own. */
  part:(name,x=0,y=0,z=0,rot)=>{const s=new T.Group();s.name=name;s.userData.part=name;s.position.set(x,y,z);if(rot)s.rotation.set(...rot);g.add(s);return kit(s)},
  /** Copies of one shape, drawn in one call. Each place is [x,y,z,rx,ry,rz,sx,sy,sz]. */
  many:(m,geo,list)=>{const o=new T.InstancedMesh(...cut(geo,m),list.length),d=new T.Object3D();list.forEach((p,i)=>{d.position.set(p[0],p[1],p[2]);d.rotation.set(p[3]||0,p[4]||0,p[5]||0);d.scale.set(p[6]??1,p[7]??p[6]??1,p[8]??p[6]??1);d.updateMatrix();o.setMatrixAt(i,d.matrix)});o.castShadow=o.receiveShadow=true;o.computeBoundingSphere();g.add(o);return o}};
 return K}
/** Build a machine measured in inches. It comes back in feet, joined up and ready to place. */
function gear(build,o={}){const root=new T.Group(),k=kit(root),refs=build(k,k.part)||{};if(o.fuse!==false)fuse(root);const out=new T.Group();root.scale.setScalar(o.scale??1/12);out.add(root);out.userData.refs=refs;return out}

Object.assign(Rig,{form:{box,cyl,sleeve,lathe,section,tube,route,sweep,helix,plate,rect,propeller,bolt,screw,trace,merge},kit,gear,fuse,V});
})();
