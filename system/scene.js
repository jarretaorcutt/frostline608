/* Design the System: camera, light, layers and moving flows for the town in buildings.js. */
(function(){
'use strict';
const T=THREE,PI=Math.PI,{V,mat,geo,empty,tint,byLayer,U,live,LAYERS}=SystemKit,clamp=SystemModel.clamp,mix=(a,b,t)=>a+(b-a)*t,ease=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;
/* How brightly each flow glows, and the color of the ring of light when you pick its layer. */
const GLOW={heat:1,equip:1,air:2,water:2.1,refrig:2.3,controls:3,power:3.4},RING={all:'#49dcf5',heat:'#ff7a45',equip:'#b7d3e0',air:'#54cfff',water:'#3f8cff',refrig:'#ffbf4f',controls:'#c9f05a',power:'#ffd23f'};

const wide=k=>k==='all'||k==='park',GROUP=(window.SystemModel||{}).GROUP||{};
window.SystemScene=function(host,app){
 let renderer;try{renderer=new T.WebGLRenderer({antialias:!SystemFX.able,powerPreference:'high-performance'})}catch{return null}
 const canvas=renderer.domElement,scene=new T.Scene(),BG=new T.Color(app.bg||'#08131d');host.prepend(canvas);scene.background=BG;scene.fog=new T.Fog(BG,900,2600);const fx=SystemFX.pipeline(renderer);
 renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;
 const cam=new T.PerspectiveCamera(24,1,2,6000);
 {// A small studio of soft panels, for reflections on metal.
  const s=new T.Scene(),pm=new T.PMREMGenerator(renderer);s.background=new T.Color('#0c1a24');
  for(const [c,i,x,y,z,w,h] of [['#dff3ff',5,0,9,2,9,6],['#ffd2a0',2.2,9,3,4,4,7],['#5ccfff',2.2,-9,3,-3,4,8],['#8fb3c9',1,0,-8,.1,20,20]]){const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:new T.Color(c).multiplyScalar(i),side:T.DoubleSide}));m.position.set(x,y,z);m.lookAt(0,0,0);s.add(m)}
  scene.environment=pm.fromScene(s,.04).texture;scene.environmentIntensity=.42;pm.dispose()}
 const sun=new T.DirectionalLight('#ffe2c0',3.2),rim=new T.DirectionalLight('#4fb9ff',1.5);scene.add(new T.HemisphereLight('#8fc0e6','#16212c',.62),sun,sun.target,rim,rim.target);
 sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.0006;sun.shadow.normalBias=.35;
 /** One big plane, with a rectangular hole for any building that shows the ground below it (def.hole is local x0,x1,z0,z1). The plane lies flat: shape y is minus world z. */
 function groundShape(){
  const sh=new T.Shape([new T.Vector2(-4500,-4500),new T.Vector2(4500,-4500),new T.Vector2(4500,4500),new T.Vector2(-4500,4500)]);
  for(const d of SystemBuildings.list)if(d.hole){const [x0,x1,z0,z1]=d.hole,X0=d.at[0]+x0,X1=d.at[0]+x1,Y0=-(d.at[1]+z1),Y1=-(d.at[1]+z0);sh.holes.push(new T.Path([new T.Vector2(X0,Y0),new T.Vector2(X1,Y0),new T.Vector2(X1,Y1),new T.Vector2(X0,Y1)]))}
  return new T.ShapeGeometry(sh)}
 const ground=new T.Mesh(groundShape(),mat('ground','#0c1a25',{roughness:1,metalness:0})),street=SystemFX.street(),flakes=SystemFX.snow(),mark=SystemFX.beacon();
 ground.rotation.x=-PI/2;ground.position.y=-1.4;ground.receiveShadow=true;scene.add(ground,street.group,flakes,mark.group,SystemBuildings.town());
 // A curtain of light that climbs the building as its roof comes off.
 const veil=new T.Mesh(new T.CylinderGeometry(.7071,.7071,1,4,1,true).rotateY(PI/4),new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,uniforms:{k:{value:0}},vertexShader:'varying vec2 q;void main(){q=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform float k;varying vec2 q;void main(){gl_FragColor=vec4(vec3(.28,.95,1.15)*k*(pow(max(0.,q.y),5.)*.5+step(.965,q.y)*2.6),1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'}));veil.visible=false;veil.renderOrder=7;scene.add(veil);

 const B={},all=()=>Object.values(B);
 for(const def of SystemBuildings.list){
  const b=B[def.key]={...def,root:new T.Group(),fixed:new T.Group(),vars:new T.Group(),roof:new T.Group(),heat:new T.Group(),open:0,at01:0,want:0,sides:[],spin:[],turn:[],tick:[],flows:[],rooms:[],inst:{},live:{run:1,air:1200}};
  b.root.position.set(def.at[0],0,def.at[1]);b.root.add(b.fixed,b.vars,b.roof,b.heat);b.heat.visible=false;scene.add(b.root);
  /** Dots that travel along a path. A path given as a function is measured again when floors move. */
  b.flow=(layer,pts,o)=>{
   const gain=GLOW[layer],f={layer,...o,moves:typeof pts==='function',s:Math.random(),c:new T.Color(o.c).multiplyScalar(gain),c2:o.c2?new T.Color(o.c2).multiplyScalar(gain):null};
   f.lay=()=>{f.p=round((f.moves?pts():pts).map(q=>V(...q)),o.bend??(o.pipe?o.pipe*3:layer==='air'?2.4:1));f.n3=f.p.slice(1).map((q,i)=>q.clone().sub(f.p[i]).normalize());f.d=[0];for(let i=1;i<f.p.length;i++)f.d.push(f.d[i-1]+f.p[i].distanceTo(f.p[i-1]));f.len=f.d.at(-1)||1};f.lay();const sp=o.spread||(o.wide?[o.wide,o.wide,o.wide]:null);if(sp)f.off=Array.from({length:o.n},()=>sp.map(v=>(Math.random()-.5)*2*v));b.flows.push(f)};
  b.arrow=(p,dir,s,out,color)=>{
   const g=new T.Group(),m=mat('heat',color,{emissive:color,emissiveIntensity:1.5,opacity:.95}),tip=new T.Mesh(geo('ConeGeometry',.34,.5,14),m),rod=new T.Mesh(geo('CylinderGeometry',.13,.13,.6,10),m),n=V(...dir).normalize();
   tip.position.y=.45;rod.position.y=-.05;g.add(tip,rod);g.scale.setScalar(s);g.quaternion.setFromUnitVectors(V(0,1,0),out?n:n.clone().negate());g.userData={x:p[0],y:typeof p[1]==='function'?p[1]:()=>p[1],z:p[2],n,out,s};b.heat.add(g)};
  def.build(b);b.level(0)
 }
 const flames=new Map(),burn=()=>{for(const m of byLayer.equip||[]){const h=m.emissive?.getHexString();if(['3b8cff','ff6a2a'].includes(h)&&!flames.has(m)&&m.emissiveIntensity>1)flames.set(m,m.emissiveIntensity*1.6)}};
 function dotsFor(b){
  for(const o of Object.values(b.inst)){b.root.remove(o);o.dispose()}b.inst={};
  for(const l of LAYERS){const list=b.flows.filter(f=>f.layer===l),n=list.reduce((s,f)=>s+f.n,0);if(!n)continue;
   const o=new T.InstancedMesh(geo('SphereGeometry',.5,6,6),mat(l,'#ffffff',{basic:1,opacity:.96,toneMapped:false}),n);o.frustumCulled=false;o.renderOrder=3;o.visible=false;b.root.add(o);b.inst[l]=o;let i=0;for(const f of list)for(let j=0;j<f.n;j++)o.setColorAt(i++,f.c)}
 }

 /** The same path with its corners rounded, so a streak leans into a bend the way the pipe does. */
 function round(p,bend){
  const out=[p[0]];for(let i=1;i<p.length-1;i++){const a=p[i-1],b=p[i],c=p[i+1],A=a.distanceTo(b),B=b.distanceTo(c),e=Math.min(bend,A*.45,B*.45);if(e<.05){out.push(b);continue}
   const s=b.clone().lerp(a,e/A),t=b.clone().lerp(c,e/B);for(let j=0;j<=4;j++){const u=j/4;out.push(s.clone().lerp(b,u).lerp(b.clone().lerp(t,u),u))}}
  out.push(p.at(-1));return out}

 /** The ground a building's light and glow cover. A building that changes size says so with lit(). */
 const lbox=b=>b.lit?b.lit():b.box;
 const S={at:null,layer:'all',T:95,hold:false,focus:null,W:0,H:0,cam:{x:440,y:0,z:-20,yaw:.5,tilt:.5,dist:1500},fly:null,vis:true,calm:!!app.calm,own:false},goals=new Map();
 let ring=null,lit=null,weather=0,shade=true,clock=0,last=0,slow=.012,ratio=1.6,raf=0,still=0,drag=null;
 const wake=()=>{if(!app.manual&&!raf&&S.vis)raf=requestAnimationFrame(t=>{raf=0;frame(t)})},stir=()=>{still=0;wake()};
 const quiet=()=>S.calm||S.hold,quick=new T.Color(),warmth=new T.Color();
 const pad=()=>app.pad?app.pad():{l:0,r:0,t:0,b:0},dir=c=>V(Math.sin(c.yaw)*Math.cos(c.tilt),Math.sin(c.tilt),Math.cos(c.yaw)*Math.cos(c.tilt));
 /** The center and distance that fit a box in the free part of the stage, as the camera sees it. */
 function fit([x0,x1,y0,y1,z0,z1],yaw,tilt){
  const {W,H}=S,p=pad(),fw=Math.max(80,W-p.l-p.r)/W,fh=Math.max(80,H-p.t-p.b)/H,c=V((x0+x1)/2,(y0+y1)/2,(z0+z1)/2),d=dir({yaw,tilt}),right=V(Math.cos(yaw),0,-Math.sin(yaw)),up=V().crossVectors(d,right),th=Math.tan(cam.fov*PI/360),tw=th*W/H;let far=Math.max(x1-x0,z1-z0)*3;
  for(let n=0;n<14;n++){
   let a=-9,b=9,e=-9,f=9;
   for(const x of [x0,x1])for(const y of [y0,y1])for(const z of [z0,z1]){const q=V(x,y,z).sub(c),k=Math.max(1,far-q.dot(d)),X=q.dot(right)/k/tw,Y=q.dot(up)/k/th;a=Math.max(a,X);b=Math.min(b,X);e=Math.max(e,Y);f=Math.min(f,Y)}
   c.addScaledVector(right,(a+b)/2*far*tw).addScaledVector(up,(e+f)/2*far*th);far*=mix(1,Math.max((a-b)/2/fw,(e-f)/2/fh),.8)
  }
  return{x:c.x,y:c.y,z:c.z,dist:far*1.02,yaw,tilt}
 }
 function aim(k){
  if(k==='park')return fit([-520,1440,-60,70,200,470],.4,.46);
  if(k==='all'){const f=B.data.farBox?.(),a=[-40,915,-1,28,-110,80];if(f)for(let i=0;i<6;i++)a[i]=i%2?Math.max(a[i],f[i]):Math.min(a[i],f[i]);return fit(a,.4,.46)}const b=B[k],[x,z]=b.at,q=b.view?b.view():b.box;return fit([q[0]+x,q[1]+x,q[2],q[3],q[4]+z,q[5]+z],b.yaw,b.tilt)}
 function light(){
  const b=B[S.at],x=b&&lbox(b),c=b?V(b.at[0]+(x[0]+x[1])/2,0,b.at[1]+(b.lit?(x[4]+x[5])/2:0)):S.at==='park'?V(460,0,335):V(440,0,-20),r=b?Math.hypot(x[1]-x[0],x[5]-x[4])/2*1.12+(b.key==='school'?30:4):620,q=sun.shadow.camera;
  for(const l of [sun,rim]){l.target.position.copy(c);l.target.updateMatrixWorld()}sun.position.copy(c).add(V(-.55,1.25,.62).multiplyScalar(r*1.8));rim.position.copy(c).add(V(r,r*.6,-r));
  q.left=q.bottom=-r;q.right=q.top=r;q.near=1;q.far=r*5;q.updateProjectionMatrix();shade=true
 }
 function settle(b){b.level(b.open);for(const f of b.flows)if(f.moves)f.lay();shade=true}
 function go(k,instant){
  S.at=k;S.own=false;S.focus=null;mark.group.visible=false;lit=null;for(const b of all())b.want=b.key===k?1:0;const to=aim(k);
  if(instant||S.calm){Object.assign(S.cam,to);S.fly=null;for(const b of all()){b.open=b.at01=b.want;settle(b)}light()}
  else{const from={...S.cam},gap=Math.hypot(from.x-to.x,from.z-to.z);S.fly={from,to,t:0,sec:gap>60?2.5:1.1,hop:gap>60?gap*.7:0}}
  stir()
 }
 function layer(l){
  if(S.layer!==l&&B[S.at])wave(middle(B[S.at]),RING[l],{reach:span(B[S.at])*1.5,w:span(B[S.at])*.07});S.layer=l;for(const [name,list] of Object.entries(byLayer))for(const m of list)goals.set(m,m.userData.only&&m.userData.only!==l?0:m.userData.full*(l!=='all'&&LAYERS.includes(name)&&name!==l?(name==='equip'?.2:.035):1));
  for(const b of all())b.root.traverse(o=>{if(!o.isMesh||o.isInstancedMesh)return;const m=o.material,n=m.userData.layer;if(LAYERS.includes(n)&&m.userData.full>=.95)o.castShadow=l==='all'||n===l});shade=true;stir()
 }
 /** Send a ring of light across the ground, through everything it meets. */
 function wave(at,color,o={}){if(!S.calm&&!S.hold)ring={t:0,at,color:new T.Color(color),sec:1.5,from:0,power:1,...o}}
 const span=b=>b?Math.hypot(lbox(b)[1]-lbox(b)[0],lbox(b)[5]-lbox(b)[4])*.62:760,middle=b=>b?V(b.at[0]+(lbox(b)[0]+lbox(b)[1])/2,0,b.at[1]+(lbox(b)[4]+lbox(b)[5])/2):V(440,0,-20);
 /** Where a labeled part stands in the town, or null when this design does not have it. */
 function place3(id){const b=B[S.at],p=b?.pins.find(p=>p[0]===id)?.[1]();return p?V(p[0]+b.at[0],p[1],p[2]+b.at[1]):null}
 /** A ring of light from one part, or from the middle of the building. */
 function pulse(id,color=RING[S.layer]){const b=B[S.at];wave(place3(id)||middle(b),color,{reach:span(b)*1.5,w:b?span(b)*.07:40})}
 /** Move in on a part, unless the visitor has already chosen a view. */
 function look3(id){
  const b=B[S.at],at=b&&place3(id);if(!at)return;pulse(id);if(S.calm||app.manual||S.own&&!S.focus)return;S.focus=id;S.own=true;
  // A gentle move: the first part brings the camera partway in; once it is close, the next part only slides over to it at the same distance and angle.
  const base=aim(S.at),near=base.dist*(b.key==='house'?.66:.58),close=S.cam.dist<=near*1.15,to=close?{x:at.x,y:at.y,z:at.z,yaw:S.cam.yaw,tilt:S.cam.tilt,dist:S.cam.dist}:{x:at.x,y:at.y,z:at.z,yaw:base.yaw-.08,tilt:clamp(base.tilt-.05,.42,1),dist:near};
  S.fly={from:{...S.cam},to,t:0,sec:close?.6:.9,hop:0};stir()}
 function beacon(id,color){lit=id?{id,k:0}:null;if(id)mark.set(color);else mark.group.visible=false;stir()}

 function fade(){
  for(const [m,a] of goals){
   let v=m.opacity+(a-m.opacity)*(S.calm?1:.16);if(Math.abs(v-a)<.012){v=a;goals.delete(m)}else still=0;
   m.opacity=v;if(m.userData.only)m.visible=v>0;const see=v<.995||m.userData.full<1;if(m.transparent!==see){m.transparent=see;m.needsUpdate=true}m.depthWrite=v>.5&&m.userData.depth
  }
 }
 /** Show a design and its results. Shapes are redrawn only when something you can see has changed. */
 function set(k,d,o){
  const b=B[k],key=JSON.stringify([d,o.mode,o.on,o.fire>0,o.strip>0,o.main>0,Math.round(o.T/8),Math.round((o.hot||0)/3)]);b.d=d;b.o=o;S.T=o.T;b.live.run=k==='house'?(o.run<2?0:.35+.65*o.run/60):1;b.live.air=o.air?o.air.q:o.cfm;
  if(b.view){const vk=b.view().join();if(vk!==b.vk){const first=b.vk===undefined;b.vk=vk;if(!first&&S.at===k&&S.W&&!S.own&&!S.focus){const to=aim(k);if(S.fly)S.fly.to=to;else if(S.calm)Object.assign(S.cam,to);else S.fly={from:{...S.cam},to,t:0,sec:.7,hop:0}}}}
  if(b.lit){const lk=b.lit().join();if(lk!==b.lk){b.lk=lk;if(S.at===k)light()}}
  if(b.drawn!==key){b.drawn=key;b.spin.length=b.flows.length=0;empty(b.vars);empty(b.heat);b.make(d,o);b.words=null;dotsFor(b);settle(b);layer(S.layer);burn()}
  b.rooms.forEach((r,i)=>{
   const hot=r.userData.hot;r.userData.goal=k==='house'?tint(o.rooms[i]):k==='school'?tint(o.inside+(o.short?(i>=12?3:-1):0)):hot?tint(Math.max(84,o.hot-6)):o.inlet<=80.6?new T.Color('#1f8fd0'):tint(o.inlet)});
  if(k==='school')b.people.forEach(p=>p.material.emissiveIntensity=.06);
  if(k==='data'){const bad=o.inlet>90;b.leds.material.emissive.set(bad?'#ff4a2a':'#2fd8f4');b.leds.material.color.set(bad?'#ff8a6a':'#63f0ff')}
  stir()
 }

 const col=new T.Color(),scr=V();
 /** Place every streak. Each one points along its path and stretches with its speed. */
 function dots(b,dt){
  for(const [l,o] of Object.entries(b.inst)){
   o.visible=b.open>.96&&(S.layer==='all'||S.layer===l);if(!o.visible)continue;const m=o.instanceMatrix.array,boost=S.layer==='all'?1:1.25;let i=0;
   for(const f of b.flows){
    if(f.layer!==l)continue;const v=f.v(),thick=f.pipe?f.pipe*2.28:f.size*(l==='air'?.58:.8),long=f.pipe?thick*1.8+v*.04:f.size*1.3+v*(l==='air'?.12:.03);if(!quiet())f.s=(f.s+v*dt/f.len)%1;
    for(let j=0;j<f.n;j++,i++){
     const u=(j/f.n+f.s)%1,x=u*f.len,w=f.off?.[j],e=i*16;let q=1;while(q<f.d.length-1&&x>f.d[q])q++;
     const a=f.p[q-1],c=f.p[q],n=f.n3[q-1],t=(x-f.d[q-1])/Math.max(.001,f.d[q]-f.d[q-1]),k=v>0?Math.max(.0001,clamp(Math.min(u,1-u)*14,0,1)*b.show*(f.pipe?1:boost)):.0001,g=thick*k,h=long*k;
     // Two directions square to the path, then the path itself.
     const flat=Math.hypot(n.x,n.z),sx=flat>.01?n.z/flat:1,sz=flat>.01?-n.x/flat:0,ux=-sz*n.y,uy=sz*n.x-sx*n.z,uz=sx*n.y;
     m[e]=sx*g;m[e+1]=0;m[e+2]=sz*g;m[e+4]=ux*g;m[e+5]=uy*g;m[e+6]=uz*g;m[e+8]=n.x*h;m[e+9]=n.y*h;m[e+10]=n.z*h;
     m[e+12]=a.x+(c.x-a.x)*t+(w?w[0]:0);m[e+13]=a.y+(c.y-a.y)*t+(w?w[1]:0);m[e+14]=a.z+(c.z-a.z)*t+(w?w[2]:0);m[e+3]=m[e+7]=m[e+11]=0;m[e+15]=1;
     if(f.c2)o.setColorAt(i,col.copy(f.c).lerp(f.c2,clamp((u-f.at)*12+.5,0,1)))
    }
   }
   o.instanceMatrix.needsUpdate=true;if(o.instanceColor)o.instanceColor.needsUpdate=true
  }
 }
 /** A data center in a place whose cold design day is above freezing never sees snow (Phoenix, Miami). Other buildings keep the old weather. */
 const mild=()=>{const b=B[S.at],M=window.SystemModel;if(!M||S.at!=='data'||!b||!b.d)return false;return M.climOf(M.fill(b.d)).cold>32};
 /** Light, snow, traffic, flames and the ring. */
 function alive(dt,b){
  const go=quiet()?0:dt,t=U.time.value+=go;street.move(t);
  const cold=mild()?0:clamp((36-S.T)/14,0,1),k=S.calm?1:Math.min(1,dt*2.2);weather=mix(weather,cold,k);U.frost.value=weather;
  warmth.set('#ffc894').lerp(quick.set('#fff0de'),clamp((100-S.T)/40,0,1)).lerp(quick.set('#bcd8ff'),weather);sun.color.lerp(warmth,k);sun.intensity=mix(3.3,2.2,weather);
  const c=middle(b),r=span(b);U.at.value.lerp(c,S.calm?1:Math.min(1,dt*3));U.reach.value=mix(U.reach.value,r*1.25,S.calm?1:Math.min(1,dt*3));
  flakes.visible=weather>.02;if(flakes.visible){const u=flakes.material.uniforms;u.k.value=weather;u.at.value.set(c.x,-1,c.z);u.box.value.set(r*3.4,b?b.box[3]+r*.7:300,r*3.4);u.px.value=2*renderer.getPixelRatio()*clamp(S.H/760,.7,1.6);if(b){u.keep.value.set(b.box[0]+b.at[0],b.box[1]+b.at[0],b.box[4]+b.at[1],b.box[5]+b.at[1]);u.top.value=b.open>.4?b.box[3]:0}else u.top.value=-9}
  for(const [m,base] of flames)m.emissiveIntensity=base*(S.calm?1:.82+.18*Math.sin(t*9+base)+.12*Math.sin(t*23.7));
  if(ring){ring.t=Math.min(1,ring.t+dt/ring.sec);const q=1-(1-ring.t)**2.2;U.o.value.copy(ring.at);U.r.value=mix(ring.from,ring.reach,q);U.w.value=ring.w;U.c.value.copy(ring.color).multiplyScalar(ring.power*(1-ring.t)**1.3*1.5);still=0;if(ring.t===1){ring=null;U.c.value.setRGB(0,0,0);U.r.value=-999}}
  if(lit&&b){const p=place3(lit.id);mark.group.visible=!!p&&b.open>.9;if(p){lit.k=Math.min(1,lit.k+dt*2);mark.group.position.copy(p);mark.group.scale.setScalar(b.key==='house'?1.1:3.4);mark.frame(S.calm?.4:t,lit.k)}}
  const up=b&&b.want&&b.at01>0&&b.at01<1;veil.visible=!!up&&!S.calm;if(up){const q=b.box,h=(q[3]-q[2])*ease(b.at01)+1.5;veil.scale.set(q[1]-q[0],h,q[5]-q[4]);veil.position.set(b.at[0]+(q[0]+q[1])/2,q[2]+h/2,b.at[1]+(q[4]+q[5])/2);veil.material.uniforms.k.value=Math.sin(PI*b.at01)*1.1}
 }
 function place(){
  const c=S.cam,p=pad();cam.aspect=S.W/S.H;cam.near=Math.max(1,c.dist*.02);cam.far=c.dist+5200;cam.position.set(c.x,c.y,c.z).addScaledVector(dir(c),c.dist);cam.lookAt(c.x,c.y,c.z);
  cam.setViewOffset(S.W,S.H,(p.r-p.l)/2,(p.b-p.t)/2,S.W,S.H);cam.updateProjectionMatrix();cam.updateMatrixWorld();scene.fog.near=c.dist*.9+260;scene.fog.far=c.dist*1.6+1500
 }
 function pins(){
  const b=B[S.at],list=[],at=(id,tags,x,y,z)=>{scr.set(x,y,z).project(cam);list.push({id,tags,x:(scr.x+1)/2*S.W,y:(1-scr.y)/2*S.H})};
  if(wide(S.at)&&!S.fly)for(const q of all())if((GROUP[q.key]||'main')===(S.at==='park'?'park':'main'))at(q.key,'',q.at[0]+(q.key==='school'?0:(q.box[0]+q.box[1])/2),q.box[3]>50?44:34,q.at[1]);
  if(b&&b.open>.96&&!S.fly)for(const [id,f,tags] of b.pins){const p=f();if(p)at(id,tags,p[0]+b.at[0],p[1],p[2]+b.at[1])}
  app.pins?.(list);if(app.tags)app.tags(words(b))
 }
 /** The names written over the open building: where each one stands on the screen and how tall its letters are. */
 function words(b){
  if(!b||b.open<=.96||S.fly)return[];
  if(!b.words){b.words=[];b.root.traverse(o=>{if(o.userData.tag)b.words.push(o)});b.words.sort((p,q)=>q.userData.tag.s-p.userData.tag.s)}
  const list=[],d=dir(S.cam),near=S.H/(2*Math.tan(cam.fov*PI/360));
  for(const o of b.words){
   const t=o.userData.tag;if(S.layer!=='all'&&LAYERS.includes(t.layer)&&t.layer!==S.layer||t.front&&t.front[0]*d.x+t.front[1]*d.z<.04)continue;
   let on=true;for(let p=o;p&&on;p=p.parent)on=p.visible;if(!on)continue;
   const e=o.matrixWorld.elements;scr.set(e[12],e[13],e[14]);const far=scr.distanceTo(cam.position);scr.project(cam);
   list.push({text:t.text,col:t.col,s:t.s,x:(scr.x+1)/2*S.W,y:(1-scr.y)/2*S.H,px:3.3*t.s*Math.hypot(e[4],e[5],e[6])*near/far})
  }
  return list
 }
 let ready=!!(app.manual||app.fixed);   // the first picture waits for its shaders, so the page never stands still for them
 function frame(now){
  if(!S.vis||!S.W)return;if(!ready){if(ready===false){ready=null;SystemFX.ahead(renderer,[scene],cam,scene,{alive:()=>S.vis,finish:fx&&(()=>fx.render(scene,cam,1))}).then(ok=>{ready=ok;last=performance.now();stir()})}return}const dt=app.fixed||Math.min(.1,(now-last)/1000||.016);last=now;clock+=dt;
  if(S.fly){
   const f=S.fly,c=S.cam;f.t=Math.min(1,f.t+dt/f.sec);const e=ease(f.t);for(const k of ['x','y','z','tilt','yaw'])c[k]=mix(f.from[k],f.to[k],e);c.dist=Math.exp(mix(Math.log(f.from.dist),Math.log(f.to.dist),e))+f.hop*Math.sin(PI*e);
   if(f.t>.35&&!f.lit){f.lit=true;light()}if(f.t===1)S.fly=null;still=0
  }
  const d=dir(S.cam);alive(dt,B[S.at]);
  for(const b of all()){
   if(b.at01!==b.want&&(!S.fly||S.fly.t>.45||!b.want)){if(b.want&&!b.at01)wave(middle(b),RING.all,{reach:span(b)*1.8,w:span(b)*.09,sec:1.7});b.at01=clamp(b.at01+(b.want?dt/1.25:-dt/.5),0,1);b.open=ease(b.at01);settle(b);still=0}
   b.show=b.open>.96?Math.min(1,(b.show||0)+(S.calm?1:dt*1.6)):0;if(b.show>0&&b.show<1)still=0;
   for(const s of b.sides){const near=b.open>.5&&s.nx*d.x+s.nz*d.z>.04;if(s.short.visible!==near){s.tall.visible=!near;s.short.visible=near;shade=true}}
   if(b.open>0)for(const r of b.rooms)if(r.userData.goal){r.material.color.lerp(r.userData.goal,S.calm?1:.12);r.material.emissive.copy(r.material.color);r.material.emissiveIntensity=S.layer==='heat'?.75:.28}
   if(!quiet())for(const s of b.turn)s.o.rotation[s.axis||'y']-=s.rate*dt;for(const f of b.tick)f(U.time.value);
   if(b.open>.5&&!quiet())for(const s of b.spin)s.o.rotation[s.axis||'y']-=s.rate*dt*(b.key==='house'?b.live.run:1);
   if(b.tags)b.tags.visible=b.open>.9;dots(b,dt);b.heat.visible=b.open>.9&&S.layer==='heat';
   if(b.heat.visible)for(const a of b.heat.children){const u=a.userData,w=S.calm?0:Math.sin(U.time.value*2.2+u.x*.1)*.12*u.s;a.position.set(u.x,u.y(),u.z).addScaledVector(u.n,(u.out?w:-w)+u.s*.6)}
  }
  fade();place();if(shade){renderer.shadowMap.needsUpdate=true;shade=false}fx&&fx.level?fx.render(scene,cam,S.cam.dist*.011):(renderer.setRenderTarget(null),renderer.render(scene,cam));pins();
  // Ease off the resolution if this machine is working too hard.
  // Judge the average of the last second or so, give each step time to settle, and keep the picture sharp for as long as possible.
  if(!app.fixed&&!S.fly){slow+=(Math.min(dt,.08)-slow)*.03;if(slow>.0275){slow=.012;const r=Math.min(devicePixelRatio||1,ratio);if(r>1.3)ratio=r-.25;else if(fx?.level>1)fx.level=1;else if(r>.85)ratio=r-.15;resize()}}
  still++;if(!quiet()||still<40)wake()
 }
 function resize(){renderer.setPixelRatio(Math.min(devicePixelRatio||1,ratio));renderer.setSize(S.W,S.H,false)}
 function size(){const w=host.clientWidth,h=host.clientHeight;if(!w||!h)return;S.W=w;S.H=h;resize();if(S.at&&!S.own&&!S.fly)Object.assign(S.cam,aim(S.at));stir()}
 let seen=true,near=null;const indoors=()=>!!(near??=host.closest('.stage'))?.classList.contains('within'),look=()=>{S.vis=seen&&!document.hidden&&!indoors();last=performance.now();stir()};
 new ResizeObserver(size).observe(host);new IntersectionObserver(e=>{seen=e.at(-1).isIntersecting;look()}).observe(host);document.addEventListener('visibilitychange',look);
 // While somebody walks through a building this picture is hidden behind it, so it rests.
 {let was=indoors();if(near)new MutationObserver(()=>{if(was!==indoors()){was=!was;look()}}).observe(near,{attributes:true,attributeFilter:['class']})}
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();S.vis=false});canvas.addEventListener('webglcontextrestored',()=>{light();look()});

 // Turn, slide and zoom.
 let tap=null;
 const held=new Map(),mine=()=>{S.fly=null;S.own=true;S.focus=null;stir()};
 const zoom=f=>{const [a,b]=wide(S.at)?[300,5200]:[26,1600];S.cam.dist=clamp(S.cam.dist*f,a,b);mine()},turn=(x,y)=>{S.cam.yaw-=x;S.cam.tilt=clamp(S.cam.tilt+y,.12,1.5);mine()};
 const slide=(x,y)=>{const c=S.cam,f=2*c.dist*Math.tan(cam.fov*PI/360)/S.H,s=Math.sin(c.yaw),k=Math.cos(c.yaw),u=y*f/Math.max(.35,Math.sin(c.tilt));c.x-=x*f*k+u*s;c.z-=u*k-x*f*s;mine()};
 canvas.addEventListener('pointerdown',e=>{canvas.setPointerCapture(e.pointerId);held.set(e.pointerId,[e.clientX,e.clientY]);drag={x:e.clientX,y:e.clientY,pan:e.shiftKey||e.button>0,d:0};tap=held.size===1?{x:e.clientX,y:e.clientY,t:performance.now()}:null});
 canvas.addEventListener('contextmenu',e=>e.preventDefault());
 canvas.addEventListener('pointermove',e=>{
  if(!drag||!held.has(e.pointerId))return;held.set(e.pointerId,[e.clientX,e.clientY]);
  if(held.size===2){const [a,b]=[...held.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]),mx=(a[0]+b[0])/2,my=(a[1]+b[1])/2;if(drag.d){zoom(drag.d/d);slide(mx-drag.mx,my-drag.my)}Object.assign(drag,{d,mx,my});return}
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag.x=e.clientX;drag.y=e.clientY;if(dx||dy)drag.pan?slide(dx,dy):turn(dx*.006,dy*.005)
 });
 // A short press that barely moved is a click on empty space (the dots are buttons above the canvas). The page decides what that does.
 const up=e=>{if(tap&&e.type==='pointerup'&&Math.hypot(e.clientX-tap.x,e.clientY-tap.y)<6&&performance.now()-tap.t<500)app.tap?.();tap=null;held.delete(e.pointerId);const [q]=held.values();drag=q?{x:q[0],y:q[1],d:0}:null};canvas.addEventListener('pointerup',up);canvas.addEventListener('pointercancel',up);
 canvas.addEventListener('wheel',e=>{if(app.wheel&&!app.wheel(e))return;e.preventDefault();zoom(Math.exp(clamp(e.deltaY,-120,120)*.0013))},{passive:false});
 canvas.addEventListener('keydown',e=>{const a={ArrowLeft:()=>turn(.12,0),ArrowRight:()=>turn(-.12,0),ArrowUp:()=>turn(0,.07),ArrowDown:()=>turn(0,-.07),'+':()=>zoom(.85),'=':()=>zoom(.85),'-':()=>zoom(1.18)}[e.key];if(a&&!e.ctrlKey&&!e.metaKey){a();e.preventDefault()}});
 size();light();
 return{canvas,set,go,layer,zoom,turn,B,S,fx,pulse,focus:look3,beacon,wake:stir,calm(v){S.calm=v;stir()},
  /** Stop everything that moves by itself. */
  hold(v){S.hold=v;stir()},info:()=>renderer.info.render,
  /** Draw one frame from someone else's clock. The home page uses this. */
  step(dt){app.fixed=dt;frame(performance.now())},
  /** Glide back to the whole building. */
  refit(){if(!S.at)return;S.own=false;S.focus=null;const to=aim(S.at);if(S.calm)Object.assign(S.cam,to);else S.fly={from:{...S.cam},to,t:0,sec:.7,hop:0};stir()}}
}
})();
