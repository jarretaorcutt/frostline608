/* Step inside, part 2: pieces every building shares. Floors, walls, windows, doors, lamps, pipes, signs, fences, trees and houses. Feet everywhere.
   Most take z, the zone being built (see core.js), and add to it. The names are at the bottom of the file. */
(function(){
'use strict';
const T=typeof THREE==='undefined'?null:THREE,Rig=window.Rig;if(!T||!Rig||!Rig.skin||!window.Inside)return;
const PI=Math.PI,F=Rig.form,In=window.Inside,write=In.write,skin=Rig.skin,clamp=(v,a,b)=>v<a?a:v>b?b:v;

/* ---------- floors ---------- */
/* joint: [size x, size z, offset x, offset z, half gap, how dark]. vary: tile to tile. cloud: stains. fleck: grain. shine: how much of the room it mirrors.
   wild: ground outdoors. Two more colors that come and go in patches, and how much pebble shows. */
const FLOOR={
 tile:{color:'#a7b0b6',rough:.33,joint:[2,2,1,0,.011,.62],vary:.06,cloud:.08,fleck:.12,shine:.95},
 lobby:{color:'#a4abae',rough:.24,joint:[4,2,0,0,.012,.3],vary:.07,cloud:.12,fleck:.05,shine:.8},
 carpet:{color:'#38434d',rough:1,joint:[2,2,0,0,.004,.25],vary:.16,cloud:.08,fleck:.5,shine:0},
 slab:{color:'#8b9194',rough:.42,joint:[12,12,0,0,.014,.45],vary:.03,cloud:.3,fleck:.12,shine:.34},
 pad:{color:'#a3a59f',rough:.92,joint:[10,10,0,0,.02,.4],vary:.05,cloud:.22,fleck:.2,shine:0},
 walk:{color:'#b3b3ab',rough:.95,joint:[5,5,0,0,.02,.4],vary:.07,cloud:.2,fleck:.2,shine:0},
 road:{color:'#3f4245',rough:.95,cloud:.25,fleck:.45,shine:0},
 gravel:{color:'#979085',rough:1,wild:['#857e73','#a8a196',.55]},
 land:{color:'#a39472',rough:1,wild:['#8d7d64','#77704f',.3]},
 meadow:{color:'#70834a',rough:1,wild:['#8a9152','#55683a',.12]},
 lawn:{color:'#54783a',rough:1,wild:['#668b46','#48682e',0]},
 rubber:{color:'#2c3338',rough:.8,cloud:.1,fleck:.2,shine:0}};
const floorMats=new Map();
function floorMat(kind,lift=0){
 const id=kind+lift;if(floorMats.has(id))return floorMats.get(id);const f=FLOOR[kind]||FLOOR.slab,j=f.joint,n=v=>Number(v).toFixed(4),m=new T.MeshStandardMaterial({color:f.color,roughness:f.rough,metalness:0,...(lift?{polygonOffset:true,polygonOffsetFactor:-lift,polygonOffsetUnits:-lift*4}:{})}),u={rigA:{value:Rig.noise()[0]},...In.MIR};
 const joint=j?`{vec2 g=(vW.xz-vec2(${n(j[2])},${n(j[3])}))/vec2(${n(j[0])},${n(j[1])}),c=floor(g),q=fract(g),e=min(q,1.-q)*vec2(${n(j[0])},${n(j[1])});float h=fract(sin(dot(c,vec2(12.9898,78.233)))*43758.5453);
  vec2 k=clamp((${n(j[4])}+fw*.5-e)/max(fw,vec2(.0001))+.5,0.,1.)*clamp(vec2(${n(j[4]*3)})/max(fw,vec2(.0001)),0.,1.);seam=max(k.x,k.y);diffuseColor.rgb*=1.+(h-.5)*${n(f.vary)};diffuseColor.rgb*=1.-seam*${n(j[5])};}`:'';
 m.onBeforeCompile=s=>{Object.assign(s.uniforms,u);
  s.vertexShader='varying vec3 vW;varying vec4 vM;uniform mat4 mirM;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvec4 wq=modelMatrix*vec4(position,1.);vW=wq.xyz;vM=mirM*wq;');
  let fs='varying vec3 vW;varying vec4 vM;uniform sampler2D mir,rigA;uniform float mirK,mirY;\n'+s.fragmentShader;
  const w=f.wild&&f.wild.slice(0,2).map(q=>{const c=new T.Color(q);return`vec3(${n(c.r)},${n(c.g)},${n(c.b)})`});
  // Outdoors every layer of noise is turned and sized differently, so no pattern repeats where you can see it.
  if(w)fs=fs.replace('#include <color_fragment>',`#include <color_fragment>
   vec2 gp=vW.xz,fw=fwidth(gp);mat2 gr=mat2(.799,-.602,.602,.799);float px=max(fw.x,fw.y),near=clamp(.1/px,0.,1.),mid=clamp(1.1/px,0.,1.),seam=0.;
   float n1=texture2D(rigA,gp*.0017+.13).b,n2=texture2D(rigA,gr*gp*.0083).b,n3=texture2D(rigA,gr*gr*gp*.047+.4).b,n4=texture2D(rigA,gr*gp*.31).b,n5=texture2D(rigA,gr*gr*gp*1.7).b,peb=texture2D(rigA,gp*.42).a-.5;
   vec3 q=mix(diffuseColor.rgb,${w[0]},smoothstep(.42,.64,n1*.42+n2*.34+n3*.24));q=mix(q,${w[1]},smoothstep(.56,.8,n3*.5+n4*.5)*.75*mix(.45,1.,mid));
   diffuseColor.rgb=q*(1.+(n2-.54)*.3+(n4-.54)*.4*mid+(n5-.54)*.55*near+peb*${n(f.wild[2])}*near);`)
   .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=1.;');
  else fs=fs.replace('#include <color_fragment>',`#include <color_fragment>
   float n1=texture2D(rigA,vW.xz*.019).b,n2=texture2D(rigA,vW.zx*.11+.3).b,n3=texture2D(rigA,vW.xz*1.9).b,n4=texture2D(rigA,vW.zx*.61).b,seam=0.;vec2 fw=fwidth(vW.xz);float near=clamp(.12/max(fw.x,fw.y),0.,1.);
   diffuseColor.rgb*=1.+(n1*.6+n2*.4-.5)*${n(f.cloud*2)}+(n3*.6+n4*.4-.5)*${n(f.fleck)}*near;${joint}`)
   .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor+(n2-.5)*.22+(n1-.5)*.16+seam*.4,.05,1.);');
  if(f.shine)fs=fs.replace('#include <lights_fragment_end>','#include <lights_fragment_end>\nfloat mk=abs(vW.y-mirY)<.05?mirK:0.;reflectedLight.indirectSpecular*=1.-mk*.85;reflectedLight.directSpecular*=1.-mk*.7;')
   .replace('#include <opaque_fragment>',`if(mk>0.){vec3 vv=normalize(vViewPosition);float f=pow(1.-clamp(dot(vv,normal),0.,1.),3.2);vec2 uv=vM.xy/vM.w+(vec2(n4,n2)-.5)*.006;vec4 r=textureLod(mir,uv,.6+n2*2.+clamp(length(vViewPosition)*.02,0.,1.));outgoingLight+=min(r.rgb,vec3(5.))*mk*(.045+${n(f.shine)}*f)*(1.-seam*.7);}
   #include <opaque_fragment>`);
  s.fragmentShader=fs};
 m.customProgramCacheKey=()=>'in-floor-'+kind;floorMats.set(id,m);return m}
const still=m=>{m.castShadow=false;m.receiveShadow=true;return m};
/** Pieces for a long side. One triangle of a mile of desert loses so much depth that it shows through the lawn on top of it. */
const cut=l=>Math.min(24,Math.max(1,Math.ceil(l/350)));
/** A flat floor. holes: [[x0,x1,z0,z1]] cut right through it. lift: 1, 2, 3 for one that lies on another outdoors, so the two do not flicker far away. */
function floor(z,kind,x0,x1,z0,z1,y=0,holes=[],lift=0){
 let list=[[x0,x1,z0,z1]];for(const h of holes)list=list.flatMap(r=>{const a=Math.max(r[0],h[0]),b=Math.min(r[1],h[1]),c=Math.max(r[2],h[2]),d=Math.min(r[3],h[3]);if(a>=b||c>=d)return[r];return[[r[0],a,r[2],r[3]],[b,r[1],r[2],r[3]],[a,b,r[2],c],[a,b,d,r[3]]].filter(q=>q[1]-q[0]>.001&&q[3]-q[2]>.001)});
 for(const [a,b,c,d] of list){const m=still(new T.Mesh(new T.PlaneGeometry(b-a,d-c,cut(b-a),cut(d-c)).rotateX(-PI/2),floorMat(kind,lift)));m.position.set((a+b)/2,y,(c+d)/2);z.g.add(m)}}
/** A ramp along x or z, from height a to height b. */
function ramp(z,kind,box,a,b,along='x'){const [x0,x1,z0,z1]=box,g=new T.PlaneGeometry(1,1).rotateX(-PI/2),p=g.attributes.position;for(let i=0;i<4;i++){const u=p.getX(i)+.5,v=p.getZ(i)+.5;p.setXYZ(i,x0+(x1-x0)*u,a+(b-a)*(along==='x'?u:v),z0+(z1-z0)*v)}g.computeVertexNormals();z.g.add(still(new T.Mesh(g,floorMat(kind))))}

/* ---------- many of the same ---------- */
/** Copies of a small machine: build it once, then draw every copy together. list: [x,y,z,turn,scale].
    o.near: draw only the copies within that many feet of the visitor, for detail nobody can make out from farther off. o.fine: only the eye camera sees it. */
function copies(z,list,build,o={}){
 const g=new T.Group(),k=In.kit(g);build(k);Rig.fuse(g);g.updateMatrixWorld(true);const out=[],q=new T.Matrix4(),e=new T.Euler(),r=new T.Quaternion();
 g.traverse(m=>{if(!m.isMesh||m.isInstancedMesh)return;const i=new T.InstancedMesh(m.geometry,m.material,list.length);list.forEach((p,j)=>{q.compose(new T.Vector3(p[0],p[1],p[2]),r.setFromEuler(e.set(0,p[3]||0,0)),new T.Vector3(p[4]||1,p[4]||1,p[4]||1));i.setMatrixAt(j,q.multiply(m.matrixWorld))});i.castShadow=m.castShadow&&o.shadow!==false&&!m.material.transparent;i.receiveShadow=true;i.computeBoundingSphere();if(o.fine)i.layers.set(1);z.g.add(i);out.push(i)});
 if(o.near){const all=out.map(i=>i.instanceMatrix.array.slice()),was=[1e9,0];for(const i of out){i.frustumCulled=false;i.count=0}
  z.tick(()=>{const e=z.N.walk.eye;if(Math.hypot(e.x-was[0],e.z-was[1])<2)return;was[0]=e.x;was[1]=e.z;const pick=[];list.forEach((p,j)=>{if(Math.hypot(p[0]-e.x,p[2]-e.z)<o.near)pick.push(j)});out.forEach((i,n)=>{pick.forEach((j,q)=>i.instanceMatrix.array.set(all[n].subarray(j*16,j*16+16),q*16));i.count=pick.length;i.instanceMatrix.needsUpdate=true})})}
 return out}

/* ---------- walls ---------- */
const WALL={out:['paint',{color:'#b7c0c5',rough:.5,dirt:[.12,0,.1,.5],coat:undefined}],steel:['paint',{color:'#9fb0ba',coat:undefined}],block:['block',{color:'#b4babd'}],sound:['powder',{color:'#75827f',rough:.8}],white:['drywall',{color:'#dce2e5'}],blue:['drywall',{color:'#2d4a5d'}],clean:['paint',{color:'#e4ebee',rough:.35,coat:undefined}]};
const wallSkin=k=>skin(...(WALL[k]||WALL.white));
/** The wall pieces of a place, with windows let in. wins: [{at:[x,z],along,w,h,y,skin}]. skip: wall skins somebody else draws. */
function walls(z,P,{wins=[],skip=['fence','aisle'],base=true}={}){
 const k=z.k,put=(x0,x1,y0,y1,z0,z1,m)=>{if(x1-x0>.004&&y1-y0>.004&&z1-z0>.004)still(k.add(new T.BoxGeometry(x1-x0,y1-y0,z1-z0),m,(x0+x1)/2,(y0+y1)/2,(z0+z1)/2))};
 for(const b of P.bits){
  if(b.seg||skip.includes(b.skin))continue;const m=wallSkin(b.skin),X=b.x1-b.x0>b.z1-b.z0,c=X?(b.z0+b.z1)/2:(b.x0+b.x1)/2,t=X?b.z1-b.z0:b.x1-b.x0;let parts=[[X?b.x0:b.z0,X?b.x1:b.z1,b.y0,b.y1]];
  for(const w of wins){if((w.along==='x')!==X||Math.abs((X?w.at[1]:w.at[0])-c)>.4)continue;const m0=X?w.at[0]:w.at[1],a=m0-w.w/2,e=m0+w.w/2,lo=w.y,hi=w.y+w.h;
   parts=parts.flatMap(p=>{const l=Math.max(p[0],a),r=Math.min(p[1],e),d=Math.max(p[2],lo),u=Math.min(p[3],hi);if(l>=r||d>=u)return[p];return[[p[0],l,p[2],p[3]],[r,p[1],p[2],p[3]],[l,r,p[2],d],[l,r,u,p[3]]].filter(q=>q[1]-q[0]>.004&&q[3]-q[2]>.004)})}
  for(const [a,e,lo,hi] of parts)X?put(a,e,lo,hi,b.z0,b.z1,m):put(b.x0,b.x1,lo,hi,a,e,m);
  if(base&&(!b.skin||b.skin==='white')&&b.y0<2.5&&b.y1-b.y0>3){const s=skin('plastic',{color:'#3a4650'});X?put(b.x0,b.x1,b.y0,b.y0+.36,b.z0-.02,b.z1+.02,s):put(b.x0-.02,b.x1+.02,b.y0,b.y0+.36,b.z0,b.z1,s)}}
 for(const w of wins)pane(z,w)}
/** A window: frame, bars and glass. */
function pane(z,w){const k=z.k.at(w.at[0],w.y,w.at[1],w.along==='z'?[0,PI/2,0]:undefined),m=['aluminum',{color:w.frame||'#39434b'}],n=w.bars||Math.max(1,Math.round(w.w/5)),t=.62;for(const s of [-1,1])k.box(m,.16,w.h,t,s*(w.w/2-.08),w.h/2,0,{r:.02});k.box(m,w.w,.16,t,0,.08,0,{r:.02});k.box(m,w.w,.16,t,0,w.h-.08,0,{r:.02});for(let i=1;i<n;i++)k.box(m,.09,w.h,.3,-w.w/2+i*w.w/n,w.h/2,0,{r:.02});const g=still(k.box(['glass',{clear:.1}],w.w-.2,w.h-.2,.04,0,w.h/2,0,{r:.01}));g.castShadow=false}
/** A ceiling of lay-in tiles, or painted deck on joists when `open`. Neither throws a shadow, because the lamps hang below. */
function ceiling(z,x0,x1,z0,z1,y,o={}){
 const k=z.k,w=x1-x0,d=z1-z0,x=(x0+x1)/2,c=(z0+z1)/2;
 if(!o.open){still(k.add(new T.PlaneGeometry(w,d).rotateX(PI/2),['media',{color:o.color||'#dde3e6'}],x,y,c));const m=['paint',{color:'#eef2f4',coat:undefined}];for(let i=Math.ceil(x0/2)*2;i<x1;i+=2)still(k.add(new T.BoxGeometry(.075,.03,d),m,i,y-.012,c));for(let i=Math.ceil(z0/2)*2;i<z1;i+=2)still(k.add(new T.BoxGeometry(w,.03,.075),m,x,y-.012,i));return}
 const deck=['paint',{color:o.color||'#d3dade',rough:.8,coat:undefined}];still(k.add(new T.PlaneGeometry(w,d).rotateX(PI/2),deck,x,y,c));
 // Ribs of the roof deck, then open web joists.
 const ribs=[];for(let i=x0+.5;i<x1;i+=1)ribs.push([i,y-.06,c]);still(k.many(deck,new T.BoxGeometry(.3,.12,d),ribs));
 const joist=[],long=o.along==='x'?w:d,n=Math.round(long/3);joist.push([new T.BoxGeometry(.32,.16,long),new T.Matrix4().makeTranslation(0,-.12,0)],[new T.BoxGeometry(.26,.12,long),new T.Matrix4().makeTranslation(0,-1.5,0)]);
 for(let i=0;i<n;i++)for(const s of [0,1]){const a=-long/2+(i+s*.5)*long/n,b=a+long/n/2,l=Math.hypot(1.36,b-a),q=new T.Matrix4().makeRotationX(s?Math.atan2(1.36,b-a):-Math.atan2(1.36,b-a));q.setPosition(0,-.81,(a+b)/2);joist.push([new T.CylinderGeometry(.045,.045,l,5).rotateX(PI/2),q])}
 const at=[];if(o.along==='x'){for(let i=z0+3;i<z1;i+=o.pitch||6)at.push([x,y-.1,i,0,PI/2,0])}else for(let i=x0+3;i<x1;i+=o.pitch||6)at.push([i,y-.1,c]);still(k.many(['paint',{color:o.joist||'#c3ccd1',coat:undefined}],F.merge(joist),at))}

/* ---------- lamps ---------- */
const lens=skin('plastic',{color:'#ffffff',rough:.6,glow:'#f1f6ff',emissiveIntensity:4.4}),spare=skin('plastic',{color:'#fff4e0',rough:.6,glow:'#ffe9c4',emissiveIntensity:4.4});
/** Rows of lamps. list: [x,y,z,turned]. o: len, wide, drop (how far up the hangers go), every (which ones are real lights), power, dim. Every sixth stays on when the power fails. */
function lamps(z,list,o={}){
 const {len=4,wide=.42,drop=0,every=2,power=46,color='#f1f6ff'}=o,k=z.k,at=list.map(l=>[l[0],l[1],l[2],0,l[3]?PI/2:0,0]),low=list.map(l=>[l[0],l[1]-.1,l[2],0,l[3]?PI/2:0,0]);
 still(k.many(['paint',{color:'#e6eaec',coat:undefined}],F.box(wide,.2,len,.03,1),at));const main=low.filter((_,i)=>i%6),keep=low.filter((_,i)=>!(i%6));if(main.length)still(k.many(lens,F.box(wide*.82,.06,len*.97,.02,1),main));if(keep.length)still(k.many(spare,F.box(wide*.82,.06,len*.97,.02,1),keep));
 if(drop){const rods=[];for(const l of list)for(const s of [-1,1]){const u=s*len*.36;rods.push([l[0]+(l[3]?u:0),l[1]+drop/2,l[2]+(l[3]?0:u)])}still(k.many('galv',new T.CylinderGeometry(.018,.018,drop,5),rods))}
 list.forEach((l,i)=>{if(i%every===0)z.lamp(l[0],l[1]-.35,l[2],{power,color,dim:()=>i%6?z.N.st.dim??1:1,...(o.lamp||{})})})}
/** Lamps and windows that only shine after dark. */
const nite=skin('plastic',{color:'#f4f0e6',rough:.5,glow:'#ffe2b0',emissiveIntensity:.01}),cozy=skin('gloss',{color:'#24323d',rough:.08,glow:'#ffc987',emissiveIntensity:.01});
const dusk=v=>{nite.emissiveIntensity=.01+7*v;cozy.emissiveIntensity=.01+.95*v;for(const m of Object.values(GLOW))m.uniforms.on.value=v};
/* Light that hangs in the air and lies on things after dark. Only three lamps at a time are real, so the far ones are painted: a halo at the lamp, a pool on the ground, a fan of light down a wall.
   Pools and fans fade out near the eye, where the real lamps take over. */
const GLOW={};{const v=(face,near)=>`varying vec2 u;varying float k;varying vec3 tint;void main(){u=uv*2.-1.;tint=instanceColor;vec4 c=modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.);k=${near?'smoothstep(30.,62.,distance(cameraPosition.xz,c.xz))':'1.'};${face?'vec4 e=viewMatrix*c;e.xy+=position.xy*length(instanceMatrix[0].xyz);gl_Position=projectionMatrix*e;':'gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);'}}`,
 f=a=>`varying vec2 u;varying float k;varying vec3 tint;uniform float on;void main(){float r=length(u),a=${a};if(on*k*a<.003)discard;gl_FragColor=vec4(tint*a*k*on,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}`,make=(vs,fs)=>new T.ShaderMaterial({uniforms:{on:{value:0}},vertexShader:vs,fragmentShader:fs,transparent:true,depthWrite:false,blending:T.AdditiveBlending,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-12});
 GLOW.halo=make(v(1,0),f('pow(max(0.,1.-r),3.)*.5+pow(max(0.,1.-r*3.4),2.)*.9'));GLOW.pool=make(v(0,1),f('pow(max(0.,1.-r*r),2.2)*.3'));GLOW.wall=make(v(0,1),f('exp(-u.x*u.x/((.16+.275*(1.-u.y))*(.16+.275*(1.-u.y))))*pow(clamp((1.+u.y)*.5,0.,1.),1.6)*smoothstep(1.,.93,u.y)*.42'))}
/** Glow for lamps of one zone, in up to three draws. list: [kind,x,y,z,size,turn,height]. kind: halo (size: how wide), pool (lies at y), wall (hangs down from y, size wide, height tall, facing turn). */
function glow(z,list,color='#ffd7a0'){
 for(const kind of ['halo','pool','wall']){const L=list.filter(q=>q[0]===kind);if(!L.length)continue;const m=new T.InstancedMesh(new T.PlaneGeometry(1,1),GLOW[kind],L.length),d=new T.Object3D(),c=new T.Color(color);L.forEach((q,i)=>{d.position.set(q[1],q[2]-(kind==='wall'?q[6]/2:0),q[3]);d.rotation.set(kind==='pool'?-PI/2:0,kind==='wall'?q[5]||0:0,0);d.scale.set(q[4],kind==='wall'?q[6]:q[4],1);d.updateMatrix();m.setMatrixAt(i,d.matrix);m.setColorAt(i,c)});m.computeBoundingSphere();m.boundingSphere.radius+=20;m.layers.set(1);m.userData.keep=true;m.visible=false;m.renderOrder=2;z.g.add(m);z.tick(()=>{m.visible=!!z.N.st.night})}}
/** Turn the lamps down for a power cut. */
const dim=v=>{lens.emissiveIntensity=4.4*v+.02};

/* ---------- doors ---------- */
const mesh=new Map();
/** Chain link, drawn once as a small tile. */
function link(){if(mesh.has('link'))return mesh.get('link');const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');g.strokeStyle='#fff';g.lineWidth=5;for(const s of [-128,0,128]){g.beginPath();g.moveTo(s,0);g.lineTo(s+128,128);g.moveTo(s+128,0);g.lineTo(s,128);g.stroke()}const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;
 const m=new T.MeshStandardMaterial({color:'#aeb7bc',metalness:.7,roughness:.45,alphaMap:t,transparent:true,side:T.DoubleSide,depthWrite:false});mesh.set('link',m);return m}
function chain(k,w,h,x,y,z,rot){const p=new T.PlaneGeometry(w,h),u=p.attributes.uv;for(let i=0;i<4;i++)u.setXY(i,u.getX(i)*w/.36,u.getY(i)*h/.36);const m=still(k.add(p,link(),x,y,z,rot));return m}
const FRAME={steel:'#56646e',wood:'#4a555d',glass:'#2f3940',aisle:'#c3cacf',gate:'#9aa5ab',clean:'#c9d2d6'},LEAF={steel:'#7f97a6',wood:'#9a7750',clean:'#dbe5e9',red:'#a03a30'};
/** A door that can open. Local x runs across the opening, z through it. set(open 0..1, side) moves it. */
function door(d){
 const g=new T.Group(),k=In.kit(g),w=d.w,h=d.h,s=d.skin||'steel',fm=['aluminum',{color:FRAME[s]||FRAME.steel}],out={g,set(){}};g.name='door '+d.id;
 if(s!=='aisle'&&s!=='gate')for(const [a,b,x,y] of [[.2,h,-w/2+.02,h/2],[.2,h,w/2-.02,h/2],[w+.24,.2,0,h]])k.box(fm,a,b,.66,x,y,0,{r:.025});
 if(d.kind==='slide'){
  const deep=s==='aisle'?.1:.17,off=s==='aisle'?.12:.24,leaves=[-1,1].map(e=>{const q=new T.Group();q.userData.keep=true;const c=In.kit(q),lw=w/2+.06,m=['aluminum',{color:s==='aisle'?'#b9c2c8':'#38434b'}],b=s==='aisle'?.13:.2;c.box(m,b,h-.06,deep,-lw/2+b/2,h/2,0,{r:.02});c.box(m,b,h-.06,deep,lw/2-b/2,h/2,0,{r:.02});c.box(m,lw,b*1.2,deep,0,b*.6+.03,0,{r:.02});c.box(m,lw,b,deep,0,h-b/2-.05,0,{r:.02});
   const v=c.box(['glass',s==='aisle'?{clear:.13,color:'#d8eef8'}:{clear:.12}],lw-b*2,h-b*2,.03,0,h/2,0,{r:.005});v.castShadow=false;c.box('stainless',.06,1.2,.1,e*-(lw/2-b-.12),h*.47,off>0?.1:0,{r:.025});q.position.set(e*lw/2*.98,0,off);g.add(q);return[q,e,lw]});
  k.box(m2(s),w*2+.2,s==='aisle'?.22:.46,s==='aisle'?.3:.5,0,h+(s==='aisle'?.12:.26),off*.8,{r:.03});if(s!=='aisle')k.box('plastic',.5,.16,.14,0,h+.12,off+.34,{r:.04});
  out.set=o=>{for(const [q,e,lw] of leaves)q.position.x=e*(lw/2*.98+o*(w/2-.08))}}
 else{
  const leaf=new T.Group();leaf.userData.keep=true;leaf.position.set(-w/2+.12,0,0);g.add(leaf);const c=In.kit(leaf),lw=w-.26,lh=h-.14,y=lh/2+.03;
  if(s==='gate'){const m=['galv',{}];for(const x of [.05,lw-.05])c.cyl(m,.085,lh,x,y,0);for(const q of [.12,lh*.5,lh-.02])c.cyl(m,.07,lw,lw/2,q,0,{axis:'x'});chain(c,lw,lh-.1,lw/2,y,0);for(const x of [-w/2-.1,w/2+.1]){k.cyl(m,.14,h+.5,x,h/2+.25,0);k.ball(m,.16,x,h+.5,0,{seg:12})}k.box('castIron',.3,.42,.16,w/2-.16,3.4,.1,{r:.03})}
  else{const m=s==='wood'?['wood',{color:LEAF.wood,axis:'y'}]:['paint',{color:LEAF[s]||LEAF.steel,rough:.45}],a=lw-.95,W=.62,H=2.4,yb=lh*.52;   // a leaf with a narrow window near the lock
   c.box(m,a,lh,.15,a/2,y,0,{r:.015});c.box(m,.33,lh,.15,lw-.165,y,0,{r:.015});c.box(m,W+.02,yb,.15,a+W/2,yb/2+.03,0,{r:.012});c.box(m,W+.02,lh-yb-H,.15,a+W/2,(lh+yb+H)/2+.03,0,{r:.012});const v=c.box(['glass',{clear:.16}],W,H,.05,a+W/2,yb+H/2+.03,0,{r:.01});v.castShadow=false;
   for(const e of [-1,1]){c.box('stainless',lw-.14,.8,.02,lw/2,.46,e*.085,{r:.005});c.cyl('stainless',.11,.05,lw-.22,3.2,e*.1,{axis:'z'});c.box('stainless',.44,.085,.075,lw-.4,3.2,e*.21,{r:.03});c.cyl('stainless',.035,.14,lw-.22,3.2,e*.15,{axis:'z'})}for(const q of [.7,lh/2,lh-.6])c.cyl('stainless',.05,.42,0,q,0);
   c.box('aluminum',1,.2,.26,.62,lh-.12,.2,{r:.03});for(const e of [-1,1]){k.box('plastic',.27,.5,.1,w/2+.5,3.7,e*.31,{r:.03});k.box(['plastic',{color:'#7df0b0',glow:'#46f59a',emissiveIntensity:2.6}],.12,.035,.02,w/2+.5,3.86,e*.365,{r:.005})}}
  out.set=(o,side)=>{leaf.rotation.y=-side*o*1.5}}
 Rig.fuse(g);return out}
const m2=s=>['aluminum',{color:s==='aisle'?'#aab4bb':'#2f3940'}];

/* ---------- pipes and what hangs on them ---------- */
const PIPE={chs:'#2f6fd0',chr:'#86a8dc',cws:'#2b9a6b',cwr:'#7fc9a6',hot:'#c8553f',suck:'#4fb9c8',liq:'#d5a640',gas:'#d8b23a',fire:'#b3342b',steam:'#d97b4a',water:'#4aa05c',drain:'#6d777d',o2:'#3f9a4d',air:'#d9c34a',vac:'#e2e6e8'};
/** A run of insulated pipe in the color of what is in it. */
function pipe(z,pts,r,kind,o={}){const m=o.skin||['paint',{color:PIPE[kind]||kind,rough:.5,coat:undefined}];z.k.tube(m,pts,r,{bend:o.bend??r*2.2,seg:o.seg||14});if(o.hang)for(let i=1;i<pts.length;i++){const a=pts[i-1],b=pts[i],l=Math.hypot(b[0]-a[0],b[2]-a[2]);if(Math.abs(a[1]-b[1])>.1||l<8)continue;const n=Math.floor(l/9);for(let j=0;j<n;j++){const u=(j+.5)/n,x=a[0]+(b[0]-a[0])*u,q=a[2]+(b[2]-a[2])*u,along=Math.abs(b[0]-a[0])>Math.abs(b[2]-a[2]);for(const s of [-1,1])z.k.add(rod(o.hang-a[1]),'galv',x+(along?0:s*(r+.12)),(o.hang+a[1])/2,q+(along?s*(r+.12):0));z.k.box('galv',along?.14:r*2+.5,.1,along?r*2+.5:.14,x,a[1]-r-.05,q,{r:.01})}}}
const rods=new Map(),rod=h=>{h=Math.max(.1,Math.round(h*20)/20);if(!rods.has(h))rods.set(h,new T.CylinderGeometry(.03,.03,h,5));return rods.get(h)};
/** A name and an arrow stuck on a pipe. */
function pipeTag(z,text,x,y,q,rot,o={}){const w=o.w||2.4,h=o.h||.42;return z.sign(w,h,x,y,q,(g,W,H)=>{g.fillStyle=o.color||'#f4f7f8';g.fillRect(0,0,W,H);g.fillStyle=o.ink||'#14212b';const a=H*.32,l=o.flip;g.beginPath();const X=l?H*.35:W-H*.35,s=l?-1:1;g.moveTo(X,H/2);g.lineTo(X-s*a*1.3,H/2-a);g.lineTo(X-s*a*1.3,H/2+a);g.fill();write(g,text,l?W-H*.3:H*.3,H/2,H*.5,o.ink||'#14212b',{at:l?1:0,max:W-H*1.4})},{rot,px:150})}
/** A butterfly valve with a hand wheel. axis: which way the pipe runs. */
function valve(z,x,y,q,r,axis='x',o={}){const k=z.k,m=['paint',{color:o.color||'#3d5a78',rough:.4}];k.cyl(m,r+.16,.32,x,y,q,{axis,bevel:.03});for(const s of [-1,1])k.cyl('castIron',r+.2,.1,x+(axis==='x'?s*.24:0),y+(axis==='y'?s*.24:0),q+(axis==='z'?s*.24:0),{axis,bevel:.02});const up=axis==='y'?[0,0,1]:[0,1,0];k.cyl(m,.1,.5,x+up[0]*(r+.35),y+up[1]*(r+.35),q+up[2]*(r+.35),{axis:axis==='y'?'z':'y'});
 k.box(m,.34,.34,.42,x+up[0]*(r+.68),y+up[1]*(r+.68),q+up[2]*(r+.68),{r:.05});k.ring(['gloss',{color:'#c9382c'}],.34,.035,x+(axis==='y'?.34:axis==='x'?0:.38),y+up[1]*(r+.68),q+up[2]*(r+.68)+(axis==='x'?.38:0),{axis:axis==='x'?'z':'x',seg:22})}
/** A round gauge. value() gives [share of the dial 0 to 1, text]. */
function gauge(z,x,y,q,rot,unit,value,o={}){const R=o.r||.24,k=z.k.at(x,y,q,rot);k.cyl('chrome',R*1.12,.14,0,0,-.05,{axis:'z',bevel:.02});k.cyl('brass',.045,.5,0,-R-.2,-.05);
 return z.sign(R*2,R*2,0,0,.03,(g,w,h)=>{const [s,t]=value(z.N.d,z.N.o,z.N.st);g.fillStyle='#fbfcfa';g.beginPath();g.arc(w/2,h/2,w/2,0,7);g.fill();g.strokeStyle='#1d2a33';g.lineWidth=w*.012;for(let i=0;i<=20;i++){const a=(-225+i*13.5)*PI/180,l=i%5?.4:.35;g.beginPath();g.moveTo(w/2+Math.cos(a)*w*l,h/2+Math.sin(a)*w*l);g.lineTo(w/2+Math.cos(a)*w*.44,h/2+Math.sin(a)*w*.44);g.stroke()}write(g,t,w/2,h*.73,w*.15,'#14212b',{at:.5});write(g,unit,w/2,h*.86,w*.08,'#4d5b64',{at:.5});const a=(-225+clamp(s,0,1)*270)*PI/180;g.strokeStyle='#c62f22';g.lineWidth=w*.03;g.beginPath();g.moveTo(w/2-Math.cos(a)*w*.1,h/2-Math.sin(a)*w*.1);g.lineTo(w/2+Math.cos(a)*w*.36,h/2+Math.sin(a)*w*.36);g.stroke();g.fillStyle='#14212b';g.beginPath();g.arc(w/2,h/2,w*.05,0,7);g.fill()},{px:420,live:true,to:k})}
/** A ladder tray with cables in it, along x or z. */
function tray(z,x0,x1,y,q,o={}){const k=z.k,l=x1-x0,c=(x0+x1)/2,w=o.w||1.4,m=o.color?['powder',{color:o.color}]:'galv',A=(a,b,x,yy,s,r)=>{const g=F.box(a,b,s,r,1);o.along==='z'?k.add(g,m,q+x*0+s*0,yy,x,[0,PI/2,0]):k.add(g,m,x,yy,q)};
 const side=s=>{const g=F.box(l,.32,.07,.015,1);o.along==='z'?k.add(g,m,q+s*w/2,y,c,[0,PI/2,0]):k.add(g,m,c,y,q+s*w/2)};side(-1);side(1);const n=Math.floor(l/1.5),at=[];for(let i=0;i<n;i++){const u=x0+(i+.5)*l/n;at.push(o.along==='z'?[q,y-.1,u,0,PI/2,0]:[u,y-.1,q])}k.many(m,F.box(.1,.07,w,.01,1),at);
 (o.cables||[['#2b5f9e',.055,5],['#22272b',.075,4],['#c9ccd0',.05,3]]).forEach(([col,r,cnt],j,A2)=>{for(let i=0;i<cnt;i++){const s=(-.42+(j+(i+.5)/cnt)/A2.length*.84)*w,pts=[];for(let u=0;u<=8;u++){const v=x0+l*u/8,j2=Math.sin(u*2.1+i*1.7+j)*.05;pts.push(o.along==='z'?[q+s+j2,y-.04+r,v]:[v,y-.04+r,q+s+j2])}k.wire(['rubber',{color:col,rough:.6}],pts,r,{seg:5,steps:14})}})}

/* ---------- signs and safety ---------- */
/** A wall sign: dark plate, white words, a colored edge. lines: [big,small]. */
function sign(z,w,h,x,y,q,rot,big,small='',o={}){z.k.box(['aluminum',{color:o.back||'#1c2b36'}],w+.06,h+.06,.05,x,y,q,{r:.015,rot});const n=new T.Vector3(0,0,.032).applyEuler(new T.Euler(...(rot||[0,0,0])));return z.sign(w,h,x+n.x,y+n.y,q+n.z,(g,W,H)=>{g.fillStyle=o.color||'#14222d';g.fillRect(0,0,W,H);g.fillStyle=o.edge||'#55eafa';g.fillRect(0,0,H*.07,H);const p=H*(small?.36:.42);write(g,big,H*.26,small?H*.36:H*.53,p,o.ink||'#fff',{max:W-H*.42,weight:750});if(small)write(g,small,H*.26,H*.72,H*.2,o.ink2||'#b8ccd8',{max:W-H*.42,weight:600})},{rot,px:o.px||150,live:o.live})}
/** A safety label: colored head, plain words. kind: danger, warning, caution, notice. */
const HEAD={danger:['#c7271d','#fff','DANGER'],warning:['#e8751a','#111','WARNING'],caution:['#f4c51d','#111','CAUTION'],notice:['#1f5fa8','#fff','NOTICE'],safe:['#23804a','#fff','SAFETY']};
function label(z,w,h,x,y,q,rot,kind,lines,o={}){const [c,i,t]=HEAD[kind];return z.sign(w,h,x,y,q,(g,W,H)=>{g.fillStyle='#fdfdfb';g.fillRect(0,0,W,H);g.fillStyle=c;g.fillRect(0,0,W,H*.3);write(g,t,W/2,H*.16,H*.2,i,{at:.5,weight:850,max:W*.8});lines.forEach((l,n)=>write(g,l,W/2,H*(.3+(n+.55)*.68/lines.length),Math.min(H*.15,H*.56/lines.length),'#14181b',{at:.5,weight:700,max:W*.92}));g.strokeStyle='#14181b';g.lineWidth=W*.012;g.strokeRect(0,0,W,H)},{rot,px:o.px||230,to:o.to})}
/** The green exit sign that stays lit. */
function exit(z,x,y,q,rot){z.k.box(['paint',{color:'#eef2f3'}],1.15,.7,.16,x,y,q,{r:.03,rot});for(const s of [0,PI]){const e=new T.Euler(0,(rot?rot[1]:0)+s,0),n=new T.Vector3(0,0,.084).applyEuler(e);z.sign(1,.56,x+n.x,y+n.y,q+n.z,(g,W,H)=>{g.fillStyle='#0c1f16';g.fillRect(0,0,W,H);write(g,'EXIT',W/2,H*.54,H*.74,'#4dffa0',{at:.5,weight:850,max:W*.9})},{rot:[0,e.y,0],mat:'glow',px:150})}}
/** A fire extinguisher on its bracket, with its sign above. rot turns it away from the wall. */
function extinguisher(z,x,y,q,rot,text='Clean agent'){const k=z.k.at(x,y,q,rot);k.lathe(['gloss',{color:'#c4251b'}],[[0,1.5],[.12,1.5,.05],[.27,1.32,.12],[.27,.05,.05],[0,.02]],0,0,.34);k.cyl('castIron',.09,.2,0,1.6,.34);k.box('castIron',.07,.07,.42,0,1.74,.42,{r:.02});k.wire('rubber',[[.08,1.58,.36],[.36,1.4,.36],[.36,.8,.38],[.33,.5,.4]],.035);k.sign=0;z.sign(.34,.5,0,.8,.615,(g,W,H)=>{g.fillStyle='#fff';g.fillRect(0,0,W,H);write(g,text,W/2,H*.3,H*.16,'#111',{at:.5,max:W*.9});write(g,'A B C',W/2,H*.65,H*.24,'#c4251b',{at:.5,max:W*.9})},{to:k,px:200})}

/* ---------- furniture ---------- */
function chair(z,x,y,q,turn=0,color='#26323b'){const k=z.k.at(x,y,q,[0,turn,0]);for(let i=0;i<5;i++){const a=i/5*2*PI;k.tube('plastic',[[0,.32,0],[Math.cos(a)*.95,.2,Math.sin(a)*.95]],.06);k.ball('plastic',.1,Math.cos(a)*.95,.1,Math.sin(a)*.95,{seg:8})}k.cyl('chrome',.08,1.1,0,.8,0);k.box(['cloth',{color}],1.7,.3,1.6,0,1.55,0,{r:.13,s:3});k.box(['cloth',{color}],1.6,1.9,.24,0,2.95,.78,{r:.11,s:3,rot:[-.12,0,0]});k.box('plastic',.12,.9,.1,0,1.95,.86);for(const s of [-1,1]){k.box('plastic',.14,.7,.12,s*.92,1.9,.1);k.box('plastic',.24,.09,.95,s*.92,2.28,.05,{r:.04})}}
/** A desk monitor. draw paints the screen. */
function monitor(z,x,y,q,turn,w,draw,o={}){const k=z.k.at(x,y,q,[0,turn,0]),h=w*.58;k.box('plastic',.9,.05,.6,0,.03,0,{r:.02});k.box('plastic',.14,.6,.08,0,.32,-.08);k.box('plastic',w+.08,h+.08,.1,0,.42+h/2,0,{r:.03});return z.sign(w,h,0,.42+h/2,.053,draw,{to:k,mat:'glow',px:o.px||130,live:o.live!==false})}

/* ---------- outdoors ---------- */
/** Chain link fence between two points, with a gap where a gate hangs. */
function fence(z,x0,z0,x1,z1,h=8){const k=z.k,l=Math.hypot(x1-x0,z1-z0),n=Math.max(1,Math.round(l/10)),a=Math.atan2(-(z1-z0),x1-x0),at=(u)=>[x0+(x1-x0)*u,z0+(z1-z0)*u],posts=[];for(let i=0;i<=n;i++){const p=at(i/n);posts.push([p[0],h/2+.15,p[1]])}k.many('galv',new T.CylinderGeometry(.11,.11,h+.3,10),posts);const c=at(.5);k.add(new T.CylinderGeometry(.07,.07,l,8).rotateZ(PI/2),'galv',c[0],h,c[1],[0,a,0]);k.add(new T.CylinderGeometry(.05,.05,l,8).rotateZ(PI/2),'galv',c[0],.2,c[1],[0,a,0]);chain(k,l,h-.1,c[0],h/2,c[1],[0,a,0])}
const hash=(i,s=1)=>{const v=Math.sin(i*127.1+s*311.7)*43758.5453;return v-Math.floor(v)};
/** A clump of leaves painted once. Crowns and bushes are a few dozen of these cards, each lit as part of one round shape. */
const LEAVES=new Map();
function leaves(color){
 if(LEAVES.has(color))return LEAVES.get(color);const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d'),b=new T.Color(color),q=new T.Color();for(let i=0;i<420;i++){const a=hash(i,1)*2*PI,r=Math.sqrt(hash(i,2))*104,x=128+Math.cos(a)*r,y=128+Math.sin(a)*r,l=9+hash(i,3)*11;q.copy(b).multiplyScalar(.55+i/420*.75+hash(i,4)*.25);g.save();g.translate(x,y);g.rotate(hash(i,5)*6.3);g.fillStyle='#'+q.getHexString();g.beginPath();g.ellipse(0,0,l,l*.42,0,0,7);g.fill();g.restore()}
 const m=new T.CanvasTexture(c);m.colorSpace=T.SRGBColorSpace;m.anisotropy=4;const mat=new T.MeshStandardMaterial({map:m,alphaTest:.42,side:T.DoubleSide,roughness:1});LEAVES.set(color,mat);return mat}
/** Cards spread through a round crown: middle y, half width, half height, how many, how big. tip: how far a card may lean out of the round shape, so a crown looks like leaves and not like a wrapped ball. */
function crown(y,R,H,n,size,tip=0){const list=[],up=new T.Vector3(0,0,1),right=new T.Vector3(1,0,0),v=new T.Vector3(),e=new T.Quaternion(),s=new T.Vector3();for(let i=0;i<n;i++){const u=1-2*(i+.5)/n,a=i*2.39996,w=Math.sqrt(1-u*u),k=.62+.38*hash(i,7);v.set(Math.cos(a)*w,u,Math.sin(a)*w);const p=new T.PlaneGeometry(1,1),z=size*(.8+hash(i,8)*.5);e.setFromUnitVectors(up,v).multiply(new T.Quaternion().setFromAxisAngle(up,hash(i,9)*6.3));if(tip)e.multiply(new T.Quaternion().setFromAxisAngle(right,(hash(i,10)<.5?-1:1)*tip*(.35+.65*hash(i,11))));p.applyMatrix4(new T.Matrix4().compose(new T.Vector3(v.x*R*k,y+v.y*H*k,v.z*R*k),e,s.set(z,z,z)));const N0=p.attributes.normal;for(let j=0;j<4;j++)N0.setXYZ(j,v.x*.8,v.y*.8+.35,v.z*.8);list.push([p,new T.Matrix4()])}const g=F.merge(list),nn=g.attributes.normal;for(let j=0;j<nn.count;j++){s.fromBufferAttribute(nn,j).normalize();nn.setXYZ(j,s.x,s.y,s.z)}return g}
/** Trees: a trunk and a leafy crown, all in two draws. list: [x,z,size]. o: color, y. */
function trees(z,list,o={}){
 const at=list.map((t,i)=>[t[0],o.y||0,t[1],0,hash(i)*6,0,t[2]*(1+hash(i,2)*.2),t[2]*(1+hash(i,5)*.25),t[2]]),d=new T.Object3D(),m=new T.InstancedMesh(crown(13.4,6,5.2,230,3,1.25),leaves(o.color||'#6f8f4a'),at.length),tint=new T.Color();at.forEach((p,i)=>{d.position.set(p[0],p[1],p[2]);d.rotation.set(0,p[4],0);d.scale.set(p[6],p[7],p[8]);d.updateMatrix();m.setMatrixAt(i,d.matrix);const v=.82+hash(i,6)*.3;m.setColorAt(i,tint.setRGB(v,v*(.97+hash(i,7)*.05),v*.93))});m.castShadow=m.receiveShadow=true;m.computeBoundingSphere();z.g.add(m);
 const limb=[[F.tube([[0,-.2,0],[.2,5,.1],[-.1,10,0],[.2,14,.2]],d=>.55-d*.022,{soft:true,seg:8}),new T.Matrix4()]];for(let i=0;i<5;i++){const a=i*1.3;limb.push([F.tube([[0,7.5+i*.8,0],[Math.cos(a)*1.8,10.4+i*.6,Math.sin(a)*1.8],[Math.cos(a)*3.6,12.4+i*.7,Math.sin(a)*3.6]],d=>.24-d*.03,{soft:true,seg:5}),new T.Matrix4()])}z.k.many(['wood',{color:'#6b5846'}],F.merge(limb),at)}
/** Tufts of grass: a few crossed cards each, painted with blades. where: [[x0,x1,z0,z1,how many]]. o: color, tall (feet), skip(x,z). */
let bladeM=null;function tufts(z,where,o={}){
 if(!bladeM){const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');for(let i=0;i<54;i++){const x=64+(hash(i,1)-.5)*46,l=(hash(i,2)-.5)*84,t=30+hash(i,3)*88,v=Math.round(120+hash(i,4)*135),q=g.createLinearGradient(0,128,0,128-t);q.addColorStop(0,`rgb(${v*.55|0},${v*.55|0},${v*.5|0})`);q.addColorStop(1,`rgb(${v},${v},${v*.93|0})`);g.strokeStyle=q;g.lineWidth=1.6+hash(i,5)*2;g.lineCap='round';g.beginPath();g.moveTo(x,128);g.quadraticCurveTo(x+l*.25,128-t*.6,x+l,128-t);g.stroke()}bladeM=new T.CanvasTexture(c);bladeM.colorSpace=T.SRGBColorSpace}
 const at=[];where.forEach(([a,b,c,d,n],w)=>{for(let i=0;i<n;i++){const x=a+(b-a)*hash(i,w*9+51),q=c+(d-c)*hash(i,w*9+52);if(!o.skip||!o.skip(x,q))at.push([x,q,.5+hash(i,w*9+53)])}});if(!at.length)return;
 const list=[];for(let i=0;i<3;i++){const p=new T.PlaneGeometry(1.5,1).translate(0,.47,0).rotateY(i*PI/3),q=p.attributes.normal;for(let j=0;j<4;j++)q.setXYZ(j,0,1,0);list.push([p,new T.Matrix4()])}
 const key='tuft'+(o.color||''),mat=LEAVES.get(key)||new T.MeshStandardMaterial({color:o.color||'#c9b27c',map:bladeM,alphaTest:.3,side:T.DoubleSide,roughness:1});LEAVES.set(key,mat);const m=new T.InstancedMesh(F.merge(list),mat,at.length),d=new T.Object3D(),tint=new T.Color(),h=o.tall||1.1;at.forEach((p,i)=>{d.position.set(p[0],-.05,p[1]);d.rotation.set(0,hash(i,3)*6,0);d.scale.set(p[2]*h*1.1,p[2]*h,p[2]*h*1.1);d.updateMatrix();m.setMatrixAt(i,d.matrix);const v=.7+hash(i,5)*.5;m.setColorAt(i,tint.setRGB(v,v*(.94+hash(i,6)*.1),v*.9))});m.receiveShadow=true;m.computeBoundingSphere();z.g.add(m)}
/** A puddle that shows the sky. */
let wetM=null;function puddle(z,x,q,w,l,turn=0){
 if(!wetM){const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');g.fillStyle='#000';g.fillRect(0,0,128,128);g.filter='blur(3px)';g.fillStyle='#fff';for(let i=0;i<13;i++){g.beginPath();g.ellipse(64+(hash(i,61)-.5)*62,64+(hash(i,62)-.5)*62,10+hash(i,63)*18,8+hash(i,64)*15,hash(i,65)*3,0,7);g.fill()}wetM=new T.MeshStandardMaterial({color:'#2f3335',roughness:.06,metalness:0,envMapIntensity:1.5,transparent:true,opacity:.82,alphaMap:new T.CanvasTexture(c),depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-9})}
 const m=still(new T.Mesh(new T.PlaneGeometry(w,l).rotateX(-PI/2),wetM));m.position.set(x,.012,q);m.rotation.y=turn;m.userData.keep=true;z.g.add(m)}
/** Parked cars. kind: sedan, suv or truck. list: [x,z,turn]. The nose points to +x before turning. */
const CAR={sedan:{l:15.6,w:6,body:[[-7.7,1.15,.25],[-7.75,2.5,.5],[-6.9,3.05,.6],[3.1,3.1,1.2],[6.9,2.6,.9],[7.75,2,.4],[7.7,1.05,.25]],top:[[-5.6,3.02,.4],[-3.7,4.62,1],[.7,4.72,1.1],[3.5,3.06,.4]],wheel:[-4.7,4.75,1.08]},
 suv:{l:15.8,w:6.3,body:[[-7.8,1.35,.25],[-7.9,3.1,.4],[-7.5,3.6,.5],[3.2,3.62,.9],[7.1,3.25,.8],[7.9,2.5,.4],[7.8,1.25,.25]],top:[[-7.3,3.5,.4],[-6.4,5.5,.7],[1.1,5.6,.9],[3.6,3.56,.3]],wheel:[-4.8,4.85,1.24]},
 truck:{l:19,w:6.6,body:[[-9.5,1.7,.2],[-9.5,3.75,.15],[-2.2,3.8,.1],[-2.1,3.85,.1],[4.6,3.85,.7],[9,3.5,.7],[9.5,2.6,.35],[9.4,1.55,.25]],top:[[-2.2,3.7,.2],[-1.9,6,.5],[2.6,6.05,.8],[5,3.8,.3]],wheel:[-6,6.1,1.36]}};
function cars(z,kind,list,color){
 const c=CAR[kind],R=c.wheel[2];copies(z,list.map(q=>[q[0],0,q[1],q[2]||0]),k=>{
  const paint=['gloss',{color,rough:.22}],dark=['plastic',{color:'#15191c'}],W=c.w;k.plate(paint,c.body,W,0,0,0,{bevel:.16});k.plate(['gloss',{color:'#10171c',rough:.05}],c.top,W*.84,0,0,0,{bevel:.14});const T0=c.top,r=[(T0[1][0]+T0[2][0])/2,(T0[1][1]+T0[2][1])/2];k.box(paint,T0[2][0]-T0[1][0]+.35,.16,W*.8,r[0],r[1]-.01,0,{r:.07});
  for(const x of c.wheel.slice(0,2))for(const s of [-1,1]){k.cyl(dark,R*1.16,.3,x,R+.06,s*(W/2-.02),{axis:'z',seg:26});k.cyl('rubber',R,.72,x,R,s*(W/2-.28),{axis:'z',bevel:.13,seg:28});k.cyl('aluminum',R*.64,.1,x,R,s*(W/2+.08),{axis:'z',bevel:.04,seg:22})}
  const n=c.l/2,y=c.body[c.body.length-2][1];for(const s of [-1,1]){k.box(['gloss',{color:'#e9f1f5',rough:.08}],.5,.42,1.25,n-.42,y+.1,s*(W/2-.85),{r:.1});k.box(['gloss',{color:'#9c1d17',rough:.12}],.3,.55,.8,-n+.1,y+.35,s*(W/2-.55),{r:.08});k.box(paint,.42,.42,.55,T0[3][0]-.6,T0[3][1]+.42,s*(W/2+.16),{r:.12})}
  k.box(dark,.3,.5,2.6,n-.1,y-.35,0,{r:.08});k.box(dark,.36,.42,W-.5,n-.12,c.body[0][1]+.1,0,{r:.1});k.box(dark,.36,.42,W-.5,-n+.14,c.body[0][1]+.1,0,{r:.1});if(kind==='truck')k.box(['powder',{color:'#1b2024'}],6.9,.1,5.6,-5.8,3.72,0,{r:.03})})}
/** Low brush scattered over the ground. where: [[x0,x1,z0,z1,how many]], skip(x,z) keeps it off paths. */
function brush(z,where,o={}){
 const at=[];where.forEach(([a,b,c,d,n],w)=>{for(let i=0;i<n;i++){const x=a+(b-a)*hash(i,w*7+31),q=c+(d-c)*hash(i,w*7+32);if(!o.skip||!o.skip(x,q))at.push([x,q,.6+hash(i,w*7+33)*.8])}});if(!at.length)return;const m=new T.InstancedMesh(crown(.85,1.25,.8,13,1.7),leaves(o.color||'#8f9a78'),at.length),d=new T.Object3D(),tint=new T.Color();at.forEach((p,i)=>{d.position.set(p[0],0,p[1]);d.rotation.set(0,hash(i,3)*6,0);d.scale.set(p[2],p[2]*(.8+hash(i,4)*.5),p[2]);d.updateMatrix();m.setMatrixAt(i,d.matrix);const v=.75+hash(i,5)*.45;m.setColorAt(i,tint.setRGB(v*(1+hash(i,6)*.12),v,v*.95))});m.castShadow=o.shadow!==false;m.receiveShadow=true;m.computeBoundingSphere();z.g.add(m)}
/** Soft round puffs, for smoke and mist. */
let puffM=null;const puffMap=()=>{if(!puffM){const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),r=g.createRadialGradient(32,32,2,32,32,31);r.addColorStop(0,'#ffffff');r.addColorStop(.45,'#ffffff90');r.addColorStop(1,'#ffffff00');g.fillStyle=r;g.fillRect(0,0,64,64);puffM=new T.CanvasTexture(c)}return puffM};
const PLUME={v:`attribute vec4 at;attribute vec2 seed;uniform float t,life,rise,s0,s1;uniform vec2 wind;varying vec2 u;varying float a,h;
 void main(){float k=fract(seed.x+t/life),n=seed.x*97.,r=at.w*sqrt(seed.y);vec3 p=at.xyz;p.xz+=vec2(cos(n),sin(n))*r*(1.+k*1.3)+wind*k*k;p.y+=rise*(1.-pow(1.-k,1.6));p.x+=sin(n*3.+k*5.)*k*s1*.12;
 vec4 e=modelViewMatrix*vec4(p,1.);float b=n+k*1.1,c=cos(b),d=sin(b);vec2 q=mat2(c,d,-d,c)*position.xy*mix(s0,s1,sqrt(k))*(.75+.5*fract(seed.x*7.3));e.xy+=q;u=uv;h=.5+q.y/s1*.5;a=smoothstep(0.,.07,k)*pow(1.-k,1.25);gl_Position=projectionMatrix*e;}`,
 f:`uniform sampler2D puff,grain;uniform vec3 lit,shade;uniform float amt;varying vec2 u;varying float a,h;
 void main(){float m=texture2D(puff,u).a*(.45+1.1*texture2D(grain,u*.35+h*.1).b);gl_FragColor=vec4(mix(shade,lit,clamp(h,0.,1.)),clamp(m*a*amt,0.,1.));
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`};
/** Steam or smoke that leaves a stack, rises, drifts and thins out, all in one draw. from: [[x,y,z,radius]].
    o: n (puffs for each stack), still() (true when there is no wind and it stays low), life (seconds), rise and wind [x,z] in feet, size [first,last], lit, shade (colors), opacity, amount() 0 to 1. */
function plume(z,from,o={}){
 const n=o.n||34,N=n*from.length,b=new T.PlaneGeometry(1,1),g=new T.InstancedBufferGeometry(),A=new Float32Array(N*4),S=new Float32Array(N*2);g.index=b.index;g.attributes.position=b.attributes.position;g.attributes.uv=b.attributes.uv;for(let i=0;i<N;i++){A.set(from[i%from.length],i*4);S[i*2]=((i/from.length|0)+hash(i,1))/n;S[i*2+1]=hash(i,2)}g.setAttribute('at',new T.InstancedBufferAttribute(A,4));g.setAttribute('seed',new T.InstancedBufferAttribute(S,2));g.instanceCount=N;
 const [s0,s1]=o.size||[3,14],wind=o.wind||[10,4],rise=o.rise||40,box=new T.Box3();for(const q of from){box.expandByPoint(new T.Vector3(q[0]-s1,q[1]-s0,q[2]-s1));box.expandByPoint(new T.Vector3(q[0]+wind[0]+s1,q[1]+rise+s1,q[2]+wind[1]+s1))}g.boundingBox=box;g.boundingSphere=box.getBoundingSphere(new T.Sphere());
 const u={t:{value:(o.life||9)*3.3},life:{value:o.life||9},rise:{value:rise},s0:{value:s0},s1:{value:s1},wind:{value:new T.Vector2(...wind)},puff:{value:puffMap()},grain:{value:Rig.noise()[0]},lit:{value:new T.Color()},shade:{value:new T.Color()},amt:{value:0}},m=new T.Mesh(g,new T.ShaderMaterial({uniforms:u,vertexShader:PLUME.v,fragmentShader:PLUME.f,transparent:true,depthWrite:false,side:T.DoubleSide}));m.layers.set(1);m.userData.keep=true;m.visible=false;z.g.add(m);
 const lit=new T.Color(o.lit||'#ffffff'),shade=new T.Color(o.shade||'#9fb0bd');let amt=0,low=0;z.tick(dt=>{const want=o.amount?o.amount():1,k=z.N.st.night?.13:1;low+=((o.still&&o.still()?1:0)-low)*(dt>0?Math.min(1,dt*1.6):1);u.wind.value.set(wind[0]*(1-.75*low),wind[1]*(1-.75*low));u.rise.value=rise*(1-.74*low);u.s1.value=s1*(1+.8*low);amt+=(want-amt)*(dt>0?Math.min(1,dt*.9):1);u.t.value+=dt;u.amt.value=amt*(o.opacity??.5);u.lit.value.copy(lit).multiplyScalar(k);u.shade.value.copy(shade).multiplyScalar(k);m.visible=amt>.01});return m}
/** A small screen of its own that paints itself again while you stand near it: a counter or a clock. every: seconds. */
function ticker(z,w,h,x,y,q,draw,o={}){
 const c=document.createElement('canvas'),px=o.px||160;c.width=Math.ceil(w*px);c.height=Math.ceil(h*px);const g=c.getContext('2d'),t=new T.CanvasTexture(c),m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshStandardMaterial({map:t,roughness:.35}));t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;m.userData.keep=true;m.position.set(x,y,q);if(o.rot)m.rotation.set(...o.rot);z.g.add(m);let wait=0,sec=0;const paint=()=>{draw(g,c.width,c.height,sec);t.needsUpdate=true};paint();
 z.tick(dt=>{sec+=dt;wait-=dt;const e=z.N.walk.eye;if(wait>0||Math.hypot(e.x-x,e.z-q)>40)return;wait=o.every||.5;paint()});z.live(paint);return m}
/** A single story house. o: w,d,color,roof,porch, and deck:false for a porch flat on the ground. The front faces +z before turning. */
function house(z,x,q,turn=0,o={}){const k=z.k.at(x,0,q,[0,turn,0]),w=o.w||40,d=o.d||28,h=9,sid=['paint',{color:o.color||'#d9d2c3',rough:.8,streak:[0,.5,0,9],axis:'x',coat:undefined}],tr=['paint',{color:'#f3f3ee',coat:undefined}],rf=['foam',{color:o.roof||'#53504d',rough:.95}];
 k.box(sid,w,h,d,0,h/2+.6,0,{r:.05});k.box('concrete',w+.3,.9,d+.3,0,.35,0,{r:.04});const s=Math.atan2(6,d/2+2),l=Math.hypot(6,d/2+2);for(const e of [-1,1])k.box(rf,w+3,.35,l,0,h+3.5,e*(d/4+.9),{r:.05,rot:[e*s,0,0]});for(const e of [-1,1]){k.plate(sid,[[-d/2,0],[d/2,0],[0,5.5]],.3,e*(w/2-.2),h+.55,0,{rot:[0,PI/2,0],bevel:0})}
 const win=(a,b,ww=3.6)=>{k.box(tr,ww+.6,4.6,.2,a,b,d/2+.05,{r:.04});k.box(cozy,ww,4,.1,a,b,d/2+.14,{r:.02});k.box(tr,.12,4,.12,a,b,d/2+.18);k.box(tr,ww,.12,.12,a,b,d/2+.18)};for(const a of [-w*.36,-w*.18,w*.2,w*.38])win(a,5.6);
 k.box(tr,3.9,7.4,.2,.5,4.3,d/2+.06,{r:.03});k.box(['paint',{color:o.door||'#7a3b2c'}],3.1,6.8,.16,.5,4,d/2+.14,{r:.04});k.ball('brass',.1,1.7,3.8,d/2+.3,{seg:10});
 if(o.porch!==false){if(o.deck!==false)k.box(['wood',{color:'#8f8578'}],w*.62,.35,8,.5,.75,d/2+4,{r:.03});for(const a of [-w*.3+.5,-w*.1+.5,w*.1+.5,w*.3+.5]){k.box(tr,.5,8,.5,a,4.9,d/2+7.6,{r:.04})}k.box(rf,w*.66,.3,9.6,.5,9.4,d/2+4.2,{r:.04,rot:[.14,0,0]});k.box(tr,w*.62,.5,.4,.5,8.8,d/2+7.6,{r:.03})}return k}

Object.assign(In.parts,{copies,floorMat,floor,ramp,walls,pane,ceiling,lamps,dim,lens,door,pipe,pipeTag,valve,gauge,tray,sign,label,exit,extinguisher,chair,monitor,fence,chain,trees,brush,leaves,plume,ticker,nite,cozy,dusk,house,wallSkin,still,hash,PIPE,tufts,puddle,cars,glow});
})();
