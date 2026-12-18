/* Design the System: shapes. Pipes, ducts, walls and HVAC equipment built from simple geometry at real size, in feet.
   Every material belongs to a layer, so the page can show air, water, power and the rest one at a time. */
(function(){
'use strict';
const T=THREE,PI=Math.PI,V=(x,y,z)=>new T.Vector3(x,y,z);
const C={cold:'#3fc6ff',warm:'#ffa04d',back:'#93a7c4',chs:'#2f7dff',chr:'#8fb6ff',cws:'#25b57a',cwr:'#8ff0bd',hot:'#ff6b4f',suck:'#55eafa',liq:'#ffc759',gas:'#ff8f78',sig:'#d7f36a',pow:'#ffd23f',
 wall:'#93acbd',wallIn:'#748ea0',slab:'#263a48',cab:'#54707f',dark:'#1a262e',mid:'#3a505d',wood:'#8d7257',soft:'#4d6472',copper:'#d8834b',green:'#2f8f74',white:'#dfe9ee'};
/* One clock, one ring of light and one weather for every surface. scene.js moves them. */
const U={time:{value:0},o:{value:V(0,0,0)},r:{value:-999},c:{value:new T.Color(0,0,0)},w:{value:6},frost:{value:0},at:{value:V(0,0,0)},reach:{value:200}};
const MOVE={
 tree:'float lift=max(0.,transformed.y-3.)/14.;vec3 root=instanceMatrix[3].xyz;transformed.x+=sin(uT*1.1+root.x*.05+root.z*.03)*lift*.55;transformed.z+=cos(uT*.9+root.x*.04)*lift*.4;',
 folk:'vec3 seat=instanceMatrix[3].xyz;transformed.x+=sin(uT*1.3+seat.x*2.1+seat.z)*max(0.,transformed.y)*.07;transformed.y+=sin(uT*1.9+seat.x+seat.z*3.)*.035;',
 led:'vI=fract(sin(float(gl_InstanceID)*12.9898)*43758.5453);'};
/** Give a material the shared ring of light, and a kind of motion if it has one. */
function live(m,kind=''){
 const lit=m.isMeshStandardMaterial,snowy=['town','roof','deck','ground'].includes(m.userData.layer)&&lit,line=m.isLineBasicMaterial;
 m.customProgramCacheKey=()=>['fl',kind,snowy,line,m.userData.layer==='ground'].join();
 m.onBeforeCompile=s=>{
  Object.assign(s.uniforms,{uT:U.time,uO:U.o,uR:U.r,uC:U.c,uW:U.w,uF:U.frost,uA:U.at,uN:U.reach});
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vW;uniform float uT;'+(kind==='led'?'varying float vI;':''))
   .replace('#include <project_vertex>',(MOVE[kind]||'')+'\nvec4 wq=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nwq=instanceMatrix*wq;\n#endif\nvW=(modelMatrix*wq).xyz;\n#include <project_vertex>');
  let f=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vW;uniform float uT,uR,uW,uF,uN;uniform vec3 uO,uC,uA;'+(kind==='led'?'varying float vI;':'')+`
float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1.,0.)),f.x),mix(h2(i+vec2(0.,1.)),h2(i+1.),f.x),f.y);}`)
   .replace('#include <opaque_fragment>',`#include <opaque_fragment>
float wd=distance(vW.xz,uO.xz)-uR,wv=exp(-wd*wd/(uW*uW))+(wd<0.?exp(wd/(uW*4.))*.16:0.);gl_FragColor.rgb+=uC*wv*${line?'2.2':'.5'};`);
  if(snowy)f=f.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.15,.22,.3),uF*smoothstep(.45,.85,dot(normal,(viewMatrix*vec4(0.,1.,0.,0.)).xyz))*(.55+.45*n2(vW.xz*.09)));`);
  if(m.userData.layer==='ground')f=f.replace('#include <color_fragment>',`#include <color_fragment>
float near=exp(-dot(vW.xz-uA.xz,vW.xz-uA.xz)/(uN*uN));diffuseColor.rgb*=.7+.5*n2(vW.xz*.013)+.25*n2(vW.xz*.11)+near*.9;
vec2 gq=vW.xz/10.,gl=abs(fract(gq-.5)-.5)/max(fwidth(gq),vec2(1e-4)),g5=gq/5.,gm=abs(fract(g5-.5)-.5)/max(fwidth(g5),vec2(1e-4));
float tight=smoothstep(500.,120.,uN);diffuseColor.rgb+=vec3(.04,.12,.17)*(1.-uF)*near*(tight*(1.-min(min(gl.x,gl.y),1.))*.3+(1.-min(min(gm.x,gm.y),1.))*(.14+.3*tight));`);
  if(kind==='led')f=f.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance*=.3+1.1*step(.32,fract(vI*17.+uT*(.5+vI*1.3)));');
  if(kind==='glint')f=f.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\nvec2 pc=floor(vW.xz/vec2(4.6,16.));float gl2=pow(max(0.,sin(vW.x*.55+vW.z*.21-uT*.8+h2(pc)*6.28)),28.)*(.35+.65*h2(pc+3.1));totalEmissiveRadiance+=vec3(.55,.8,1.)*gl2*2.4*(1.-uF*.7);');
  if(kind==='floor')f=f.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\nfloat fl=n2(vW.xz*.22+vec2(uT*.16,uT*.1))*.6+n2(vW.xz*.5-vec2(uT*.2,uT*.13))*.4;totalEmissiveRadiance*=.62+.8*fl;');
  s.fragmentShader=f};
 return m
}
const mats=new Map(),byLayer={},geos=new Map();

function mat(layer,color,o={}){
 const k=layer+color+JSON.stringify(o);let m=mats.get(k);
 if(!m){
  const {line,basic,move,...p}=o;
  m=line?new T.LineBasicMaterial({color,...p}):basic?new T.MeshBasicMaterial({color,...p}):new T.MeshStandardMaterial({color,roughness:.58,metalness:.15,...p});
  m.userData={layer,full:p.opacity??1,depth:p.depthWrite??true};if(m.userData.full<1)m.transparent=true;live(m,move);
  mats.set(k,m);(byLayer[layer]||(byLayer[layer]=[])).push(m)
 }
 return m
}
const geo=(n,...a)=>{const k=n+a.map(v=>typeof v==='number'?v.toFixed(3):v).join();let g=geos.get(k);if(!g){g=new T[n](...a);geos.set(k,g)}return g};

// The same boxes and cylinders come back on every redraw, so their outlines and loose triangles are worked out once.
const once=f=>{const seen=new WeakMap();return g=>{let v=seen.get(g);if(!v){v=f(g);seen.set(g,v)}return v}},outline=once(g=>new T.EdgesGeometry(g,30)),loose=once(g=>g.index?g.toNonIndexed():g);

/** Builder for one group and one layer. A box sits on its y. */
function kit(g,layer){
 const put=(shape,m,x,y,z)=>{const o=new T.Mesh(shape,typeof m==='string'?mat(layer,m):m);o.position.set(x,y,z);g.add(o);return o};
 const edge=(shape,x,y,z,opacity=.3,c='#bfe9f7')=>{const o=new T.LineSegments(outline(shape),mat(layer,c,{line:1,opacity,depthWrite:false}));o.position.set(x,y,z);g.add(o);return o};
 return{put,edge,
  box(x,y,z,w,h,d,m,e){const b=geo('BoxGeometry',w,h,d),o=put(b,m,x,y+h/2,z);if(e)edge(b,x,y+h/2,z,e);return o},
  cyl:(x,y,z,r,h,m,r2=r,s=24)=>put(geo('CylinderGeometry',r2,r,h,s),m,x,y+h/2,z),
  rod(x,y,z,r,len,m,axis='x'){const o=put(geo('CylinderGeometry',r,r,len,20),m,x,y,z);if(axis==='x')o.rotation.z=PI/2;if(axis==='z')o.rotation.x=PI/2;return o},
  ring(x,y,z,r,t,m){const o=put(geo('TorusGeometry',r,t,8,36),m,x,y,z);o.rotation.x=PI/2;return o},
  /** Round pipe through points, with soft elbows. */
  pipe(pts,r,m,bend=r*3){
   const p=pts.map(q=>V(...q)),c=new T.CurvePath();let from=p[0];
   for(let i=1;i<p.length-1;i++){const a=p[i-1],b=p[i],d=p[i+1],e=Math.min(bend,a.distanceTo(b)*.45,b.distanceTo(d)*.45),s=b.clone().lerp(a,e/a.distanceTo(b)),t=b.clone().lerp(d,e/b.distanceTo(d));c.add(new T.LineCurve3(from,s));c.add(new T.QuadraticBezierCurve3(s,b,t));from=t}
   c.add(new T.LineCurve3(from,p.at(-1)));return put(new T.TubeGeometry(c,Math.max(8,pts.length*10),r,8,false),m,0,0,0)
  },
  /** Sheet-metal duct through points that turn at right angles. */
  duct(pts,w,h,m,e=.5){
   for(let i=1;i<pts.length;i++){
    const a=pts[i-1],b=pts[i],dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],up=Math.abs(dy)>.01,L=Math.abs(dx)+Math.abs(dz)+w;
    const s=geo('BoxGeometry',...(up?[w,Math.abs(dy)+h,w]:Math.abs(dx)>.01?[L,h,w]:[w,h,L])),x=(a[0]+b[0])/2,y=(a[1]+b[1])/2,z=(a[2]+b[2])/2;
    put(s,m,x,y,z);edge(s,x,y,z,e,'#e6faff')
   }
  }}
}

/** Join everything in a group that shares a material into one mesh. Keeps anything marked keep. */
function bake(g){
 g.updateMatrixWorld(true);const inv=g.matrixWorld.clone().invert(),lots=new Map(),gone=[];
 (function walk(o){for(const c of o.children){if(c.userData.keep||c.isInstancedMesh)continue;walk(c);if(c.isMesh||c.isLineSegments){const k=c.material.uuid+!!c.isMesh;if(!lots.has(k))lots.set(k,[]);lots.get(k).push(c);gone.push(c)}}})(g);
 for(const list of lots.values()){
  const mesh=!!list[0].isMesh,m=list[0].material,parts=list.map(c=>loose(c.geometry).clone().applyMatrix4(inv.clone().multiply(c.matrixWorld)));
  const n=parts.reduce((s,b)=>s+b.attributes.position.count,0),pos=new Float32Array(n*3),nor=mesh?new Float32Array(n*3):null;let at=0;
  for(const b of parts){pos.set(b.attributes.position.array,at*3);if(nor)nor.set(b.attributes.normal.array,at*3);at+=b.attributes.position.count;b.dispose()}
  const out=new T.BufferGeometry();out.setAttribute('position',new T.BufferAttribute(pos,3));if(nor)out.setAttribute('normal',new T.BufferAttribute(nor,3));
  const o=mesh?new T.Mesh(out,m):new T.LineSegments(out,m);o.userData.own=true;if(mesh){o.castShadow=m.userData.full>=.95&&!m.isMeshBasicMaterial;o.receiveShadow=!m.isMeshBasicMaterial}g.add(o)
 }
 for(const c of gone)c.parent.remove(c)
}
const empty=g=>{for(const c of [...g.children]){c.traverse(o=>{if(o.userData.own)o.geometry.dispose()});g.remove(c)}};

/** Copies of one shape. Each entry is x, y, z, turn and three scales. */
function many(g,shape,m,list){
 const o=new T.InstancedMesh(shape,m,Math.max(1,list.length)),d=new T.Object3D();o.count=list.length;
 list.forEach(([x,y,z,ry=0,sx=1,sy=1,sz=1],i)=>{d.position.set(x,y,z);d.rotation.set(0,ry,0);d.scale.set(sx,sy,sz);d.updateMatrix();o.setMatrixAt(i,d.matrix)});
 o.castShadow=m.userData.full>=.95;o.receiveShadow=true;o.frustumCulled=false;g.add(o);return o
}

/** Room color for a temperature: blue is cold, teal is comfortable, red is hot. */
const tint=(()=>{
 const c=[[58,'#1f4fd8'],[66,'#216ba8'],[70,'#1c5058'],[76,'#1c5058'],[80,'#8f6526'],[86,'#d0552a'],[98,'#e62a1c']].map(([t,h])=>[t,new T.Color(h)]);
 return t=>{let i=1;while(i<c.length-1&&t>c[i][0])i++;return c[i-1][1].clone().lerp(c[i][1],Math.max(0,Math.min(1,(t-c[i-1][0])/(c[i][0]-c[i-1][0]))))}
})();

/** Outside walls with windows. Each side has a full wall and a knee wall, so the near side can drop away. */
function shell(b,g,{w,d,h,low=3,win=[]}){
 [[0,-1,w],[1,0,d],[0,1,w],[-1,0,d]].forEach(([nx,nz,len],i)=>{
  const tall=new T.Group(),short=new T.Group(),list=win.find(q=>q.side===i)||{at:[]},W=list.w||5,sill=list.sill??3,head=list.head??7,L=len/2+(nz?.3:-.3);
  for(const [grp,full] of [[tall,true],[short,false]]){
   const k=kit(grp,'shell');
   const along=(a,c,y,hh,m,th,e)=>{
    if(c-a<.02||hh<.02)return;const mid=(a+c)/2;
    k.box(nx?nx*w/2:mid,y,nz?nz*d/2:mid,nx?th:c-a,hh,nx?c-a:th,m==='glass'?mat('shell','#8fd9f2',{opacity:.28,emissive:'#ffc67c',emissiveIntensity:1.5,roughness:.1,depthWrite:false}):mat('shell',C[m]),e)
   };
   if(!full)along(-L,L,0,low,'wall',.6,.28);
   else{
    let from=-L;
    for(const c of [...list.at].sort((p,q)=>p-q)){along(from,c-W/2,0,h,'wall',.6);along(c-W/2,c+W/2,0,sill,'wall',.6);along(c-W/2,c+W/2,head,h-head,'wall',.6);along(c-W/2,c+W/2,sill,head-sill,'glass',.2,.4);from=c+W/2}
    along(from,L,0,h,'wall',.6);along(-L,L,h-.02,.12,'white',.62)
   }
   bake(grp);g.add(grp)
  }
  short.visible=false;b.sides.push({nx,nz,tall,short})
 })
}

/* ---------- equipment ---------- */
const E={
 fan(b,g,x,y,z,r,blades=5,rate=1){
  const k=kit(g,'equip'),rot=new T.Group();k.ring(x,y,z,r,.09,'#b9cad4');rot.position.set(x,y-.12,z);rot.userData.keep=true;
  for(let i=0;i<blades;i++){const f=new T.Group(),m=new T.Mesh(geo('BoxGeometry',r*.9,.06,r*.36),mat('equip','#6d8593'));f.rotation.y=i*2*PI/blades;m.position.x=r*.5;m.rotation.x=.45;f.add(m);rot.add(f)}
  kit(rot,'equip').cyl(0,-.1,0,r*.16,.25,'#9fb4c0');g.add(rot);b.spin.push({o:rot,rate});for(let j=1;j<4;j++)k.ring(x,y+.1,z,r*j/4,.025,'#9db2bf')
 },
 condenser(b,g,x,z,s){
  const k=kit(g,'equip'),w=2.6*s;k.box(x,0,z,w+.9,.35,w+.9,'#5f6d75');k.box(x,.35,z,w,w,w,C.cab,.5);
  for(let i=0;i<7;i++)k.box(x,.6+i*w/7.6,z,w+.07,.07,w+.07,'#2b3d48');k.box(x,.35+w,z,w+.12,.18,w+.12,C.mid);E.fan(b,g,x,.61+w,z,w*.42,5,6)
 },
 /** Two shells with a compressor on top. */
 chiller(b,g,x,z,s,on=true){
  const o=new T.Group();o.position.set(x,0,z);g.add(o);const k=kit(o,'equip'),L=12*s,r=1.25*s,c=mat('equip',on?C.green:'#4b6460',{roughness:.4,metalness:.35}),top=1+r*2.9;
  for(const q of [-1,1])k.box(q*L*.36,0,0,.7*s,1,5*s,C.mid);
  for(const [zz,rr] of [[-1.35*s,r],[1.35*s,r*.92]]){k.rod(0,1+rr,zz,rr,L,c);for(const q of [-1,1]){k.rod(q*L/2,1+rr,zz,rr*1.1,.35,'#88a3a0');k.rod(q*(L/2+.5),1+rr,zz,rr*.95,.8,c)}}
  k.rod(0,top,0,.95*s,4.4*s,c);k.rod(-2.9*s,top,0,1.15*s,1.5*s,'#9db4b4');
  k.pipe([[-2.9*s,top,0],[-4.3*s,top,0],[-4.3*s,1+r*1.6,-1.3*s]],.42*s,c);k.pipe([[-2.6*s,top,.4*s],[-2.6*s,1+r*3.2,1.35*s],[-2.6*s,1+r*1.6,1.35*s]],.34*s,c);
  k.box(3.4*s,1+r*1.9,2*s,2.2*s,2.6*s,.7*s,'#9fb2ba',.4);k.box(3.4*s,1+r*1.9+1.5*s,2.36*s,1.1*s,.7*s,.05,mat('equip',on?'#63f0ff':'#23343d',on?{emissive:'#36dcf4',emissiveIntensity:3}:{}))
 },
 tower(b,g,x,z,s,on=true){
  const k=kit(g,'equip'),w=9*s,h=10*s;k.box(x,0,z,w+1,.8,w+1,'#5f6d75');k.box(x,.8,z,w,1.6,w,'#31505a',.4);k.box(x,2.4,z,w*.9,h-3,w*.9,'#22343d');
  for(let i=0;i<9;i++)k.box(x,2.6+i*.62*s,z,w+.1,.2,w+.1,'#7d98a0');k.box(x,h-.6,z,w,1.8,w,'#8aa3ab',.5);k.cyl(x,h+1.2,z,w*.42,1.5,'#9db4bb',w*.39);E.fan(b,g,x,h+2.7,z,w*.37,6,on?3.4:0)
 },
 aircooled(b,g,x,z,s,on=true,color='#6f8894'){
  const k=kit(g,'equip'),L=20*s,w=7*s,h=5.4*s;k.box(x,0,z,w+1,.6,L+1,'#5f6d75');k.box(x,.6,z,w*.9,h,L,'#2d424d');
  for(const q of [-1,1])for(let i=0;i<16;i++)k.box(x+q*w*.46,1,z-L/2+(i+.5)*L/16,.12,4.6*s,L/32,color);
  k.box(x,.6+h,z,w,.5,L,color,.5);for(let i=0;i<4;i++)for(const q of [-1,1])E.fan(b,g,x+q*w*.24,1.2+h,z-L/2+(i+.5)*L/4,w*.2,4,on?6:0)
 },
 rooftop(b,g,x,y,z,s,on=true){
  const k=kit(g,'equip');k.box(x,y,z,11*s,.7,6*s,C.mid);k.box(x,y+.7,z,11*s,4.6*s,6*s,'#8ea5b1',.5);k.box(x-2.8*s,y+1.4,z+3.02*s,4*s,3.2*s,.1,C.mid);k.box(x+6.4*s,y+1.6,z,1.8*s,2.6*s,4.6*s,'#6a828f',.4);
  for(const q of [-.5,1.6])E.fan(b,g,x-q*2.2*s-s,y+.9+4.6*s,z,1.5*s,5,on?6:0)
 },
 airHandler(g,x,y,z){
  const k=kit(g,'equip');k.box(x,y,z,30,.6,10,C.mid);k.box(x,y+.6,z,30,8,9.4,'#8ea5b1',.5);for(const q of [-9,-3,3,9])k.box(x+q,y+.9,z+4.75,.12,7.4,.1,'#5c7380');
  k.box(x-9,y+2.2,z+4.8,4,5,.12,mat('equip',C.copper,{metalness:.5}));k.box(x-17.4,y+1.5,z,5,6,8,'#6a828f',.4);for(let i=0;i<6;i++)k.box(x-19.95,y+2+i*.9,z,.12,.5,7.4,'#b8cad3')
 },
 pumps(g,x,z,n){
  const k=kit(g,'equip');for(let i=0;i<n;i++){const q=z+i*4.2;k.box(x,0,q,5,.7,2.6,'#5f6d75');k.rod(x+1,2,q,.85,2.6,'#2b79a8');k.rod(x-1.2,2,q,1.15,.9,'#2f8f9a');k.cyl(x-1.2,2,q,.4,2,C.chs)}
 }
};
window.SystemKit={C,V,mat,geo,kit,bake,empty,many,tint,shell,E,byLayer,U,live,LAYERS:['heat','equip','air','water','refrig','controls','power']};
})();
