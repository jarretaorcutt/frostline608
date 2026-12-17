/* Design the System: camera, light, layers and moving flows for the town in buildings.js. */
(function(){
'use strict';
const T=THREE,PI=Math.PI,{V,mat,geo,empty,tint,byLayer,LAYERS}=SystemKit,clamp=SystemModel.clamp,mix=(a,b,t)=>a+(b-a)*t,ease=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;

window.SystemScene=function(host,app){
 let renderer;try{renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'})}catch{return null}
 const canvas=renderer.domElement,scene=new T.Scene(),BG=new T.Color(app.bg||'#08131d');host.prepend(canvas);scene.background=BG;scene.fog=new T.Fog(BG,900,2600);
 renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;
 const cam=new T.PerspectiveCamera(24,1,2,6000);
 {// A small studio of soft panels, for reflections on metal.
  const s=new T.Scene(),pm=new T.PMREMGenerator(renderer);s.background=new T.Color('#0c1a24');
  for(const [c,i,x,y,z,w,h] of [['#dff3ff',5,0,9,2,9,6],['#ffd2a0',2.2,9,3,4,4,7],['#5ccfff',2.2,-9,3,-3,4,8],['#8fb3c9',1,0,-8,.1,20,20]]){const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:new T.Color(c).multiplyScalar(i),side:T.DoubleSide}));m.position.set(x,y,z);m.lookAt(0,0,0);s.add(m)}
  scene.environment=pm.fromScene(s,.04).texture;scene.environmentIntensity=.55;pm.dispose()}
 const sun=new T.DirectionalLight('#fff0dc',2.5),rim=new T.DirectionalLight('#63c9ff',.9);scene.add(new T.HemisphereLight('#b7dcf2','#14222c',.75),sun,sun.target,rim,rim.target);
 sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.0006;sun.shadow.normalBias=.35;
 const ground=new T.Mesh(new T.PlaneGeometry(9000,9000),mat('town','#0e1d28',{roughness:1,metalness:0})),grid=new T.GridHelper(3600,180,'#1d3a4b','#142b39');
 ground.rotation.x=-PI/2;ground.position.y=-1.4;ground.receiveShadow=true;grid.position.set(440,-1.3,0);grid.material.transparent=true;grid.material.opacity=.55;scene.add(ground,grid,SystemBuildings.town());

 const B={},all=()=>Object.values(B);
 for(const def of SystemBuildings.list){
  const b=B[def.key]={...def,root:new T.Group(),fixed:new T.Group(),vars:new T.Group(),roof:new T.Group(),heat:new T.Group(),open:0,at01:0,want:0,sides:[],spin:[],flows:[],rooms:[],inst:{},live:{run:1,air:1200}};
  b.root.position.set(def.at[0],0,def.at[1]);b.root.add(b.fixed,b.vars,b.roof,b.heat);b.heat.visible=false;scene.add(b.root);
  /** Dots that travel along a path. A path given as a function is measured again when floors move. */
  b.flow=(layer,pts,o)=>{
   const f={layer,...o,moves:typeof pts==='function',s:Math.random(),c:new T.Color(o.c),c2:o.c2?new T.Color(o.c2):null};
   f.lay=()=>{f.p=(f.moves?pts():pts).map(q=>V(...q));f.d=[0];for(let i=1;i<f.p.length;i++)f.d.push(f.d[i-1]+f.p[i].distanceTo(f.p[i-1]));f.len=f.d.at(-1)||1};f.lay();if(o.wide)f.off=Array.from({length:o.n},()=>[Math.random()-.5,Math.random()-.5,Math.random()-.5].map(v=>v*2*o.wide));b.flows.push(f)};
  b.arrow=(p,dir,s,out,color)=>{
   const g=new T.Group(),m=mat('heat',color,{emissive:color,emissiveIntensity:.35,opacity:.95}),tip=new T.Mesh(geo('ConeGeometry',.34,.5,14),m),rod=new T.Mesh(geo('CylinderGeometry',.13,.13,.6,10),m),n=V(...dir).normalize();
   tip.position.y=.45;rod.position.y=-.05;g.add(tip,rod);g.scale.setScalar(s);g.quaternion.setFromUnitVectors(V(0,1,0),out?n:n.clone().negate());g.userData={x:p[0],y:typeof p[1]==='function'?p[1]:()=>p[1],z:p[2],n,out,s};b.heat.add(g)};
  def.build(b);b.level(0)
 }
 function dotsFor(b){
  for(const o of Object.values(b.inst)){b.root.remove(o);o.dispose()}b.inst={};
  for(const l of LAYERS){const list=b.flows.filter(f=>f.layer===l),n=list.reduce((s,f)=>s+f.n,0);if(!n)continue;
   const o=new T.InstancedMesh(geo('SphereGeometry',.5,8,6),mat(l,'#ffffff',{basic:1,opacity:.96,toneMapped:false}),n);o.frustumCulled=false;o.renderOrder=3;o.visible=false;b.root.add(o);b.inst[l]=o;let i=0;for(const f of list)for(let j=0;j<f.n;j++)o.setColorAt(i++,f.c)}
 }

 const S={at:null,layer:'all',W:0,H:0,cam:{x:440,y:0,z:-20,yaw:.5,tilt:.5,dist:1500},fly:null,vis:true,calm:!!app.calm,own:false},goals=new Map();
 let shade=true,clock=0,last=0,slow=0,ratio=1.75,raf=0,still=0,drag=null;
 const wake=()=>{if(!app.manual&&!raf&&S.vis)raf=requestAnimationFrame(t=>{raf=0;frame(t)})},stir=()=>{still=0;wake()};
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
 function aim(k){if(k==='all')return fit([-40,915,-1,28,-110,80],.4,.46);const b=B[k],[x,z]=b.at,q=b.box;return fit([q[0]+x,q[1]+x,q[2],q[3],q[4]+z,q[5]+z],b.yaw,b.tilt)}
 function light(){
  const b=B[S.at],c=b?V(b.at[0]+(b.box[0]+b.box[1])/2,0,b.at[1]):V(440,0,-20),r=b?Math.hypot(b.box[1]-b.box[0],b.box[5]-b.box[4])/2*1.12+(b.key==='school'?30:4):620,q=sun.shadow.camera;
  for(const l of [sun,rim]){l.target.position.copy(c);l.target.updateMatrixWorld()}sun.position.copy(c).add(V(-.55,1.25,.62).multiplyScalar(r*1.8));rim.position.copy(c).add(V(r,r*.6,-r));
  q.left=q.bottom=-r;q.right=q.top=r;q.near=1;q.far=r*5;q.updateProjectionMatrix();shade=true
 }
 function settle(b){b.level(b.open);for(const f of b.flows)if(f.moves)f.lay();shade=true}
 function go(k,instant){
  S.at=k;S.own=false;for(const b of all())b.want=b.key===k?1:0;const to=aim(k);
  if(instant||S.calm){Object.assign(S.cam,to);S.fly=null;for(const b of all()){b.open=b.at01=b.want;settle(b)}light()}
  else{const from={...S.cam},gap=Math.hypot(from.x-to.x,from.z-to.z);S.fly={from,to,t:0,sec:gap>60?2.5:1.1,hop:gap>60?gap*.7:0}}
  stir()
 }
 function layer(l){
  S.layer=l;for(const [name,list] of Object.entries(byLayer))for(const m of list)goals.set(m,m.userData.full*(l!=='all'&&LAYERS.includes(name)&&name!==l?(name==='equip'?.2:.035):1));
  for(const b of all())b.root.traverse(o=>{if(!o.isMesh||o.isInstancedMesh)return;const m=o.material,n=m.userData.layer;if(LAYERS.includes(n)&&m.userData.full>=.95)o.castShadow=l==='all'||n===l});shade=true;stir()
 }
 function fade(){
  for(const [m,a] of goals){
   let v=m.opacity+(a-m.opacity)*(S.calm?1:.16);if(Math.abs(v-a)<.012){v=a;goals.delete(m)}else still=0;
   m.opacity=v;const see=v<.995||m.userData.full<1;if(m.transparent!==see){m.transparent=see;m.needsUpdate=true}m.depthWrite=v>.5&&m.userData.depth
  }
 }
 /** Show a design and its results. Shapes are redrawn only when something you can see has changed. */
 function set(k,d,o){
  const b=B[k],key=JSON.stringify([d,o.mode,o.on,o.fire>0,o.strip>0,o.main>0,Math.round(o.T/8),Math.round((o.hot||0)/3)]);b.d=d;b.o=o;b.live.run=k==='house'?(o.run<2?0:.35+.65*o.run/60):1;b.live.air=o.air?o.air.q:o.cfm;
  if(b.drawn!==key){b.drawn=key;b.spin.length=b.flows.length=0;empty(b.vars);empty(b.heat);b.make(d,o);dotsFor(b);settle(b);layer(S.layer)}
  b.rooms.forEach((r,i)=>{
   const hot=r.userData.hot;r.userData.goal=k==='house'?tint(o.rooms[i]):k==='school'?tint(o.inside+(o.short?(i>=12?3:-1):0)):hot?tint(Math.max(84,o.hot-6)):o.inlet<=80.6?new T.Color('#1f8fd0'):tint(o.inlet)});
  if(k==='data'){const bad=o.inlet>90;b.leds.material.emissive.set(bad?'#ff4a2a':'#2fd8f4');b.leds.material.color.set(bad?'#ff8a6a':'#63f0ff')}
  stir()
 }

 const one=new T.Object3D(),col=new T.Color(),scr=V();
 function dots(b,dt){
  for(const [l,o] of Object.entries(b.inst)){
   o.visible=b.open>.96&&(S.layer==='all'||S.layer===l);if(!o.visible)continue;let i=0;
   for(const f of b.flows){
    if(f.layer!==l)continue;const v=f.v();if(!S.calm)f.s=(f.s+v*dt/f.len)%1;
    for(let j=0;j<f.n;j++){
     const u=(j/f.n+f.s)%1,x=u*f.len,w=f.off?.[j],g=f.grow?.5+u*f.grow:1;let q=1;while(q<f.d.length-1&&x>f.d[q])q++;
     one.position.lerpVectors(f.p[q-1],f.p[q],(x-f.d[q-1])/Math.max(.001,f.d[q]-f.d[q-1]));if(w){one.position.x+=w[0]*g;one.position.y+=w[1];one.position.z+=w[2]*g}one.scale.setScalar(v>0?Math.max(.0001,f.size*g*clamp(Math.min(u,1-u)*14,0,1)*(S.layer==='all'?1:1.25)):.0001);one.updateMatrix();o.setMatrixAt(i,one.matrix);
     if(f.c2)o.setColorAt(i,col.copy(f.c).lerp(f.c2,clamp((u-f.at)*12+.5,0,1)));i++
    }
   }
   o.instanceMatrix.needsUpdate=true;if(o.instanceColor)o.instanceColor.needsUpdate=true
  }
 }
 function place(){
  const c=S.cam,p=pad();cam.aspect=S.W/S.H;cam.near=Math.max(1,c.dist*.02);cam.far=c.dist+5200;cam.position.set(c.x,c.y,c.z).addScaledVector(dir(c),c.dist);cam.lookAt(c.x,c.y,c.z);
  cam.setViewOffset(S.W,S.H,(p.r-p.l)/2,(p.b-p.t)/2,S.W,S.H);cam.updateProjectionMatrix();cam.updateMatrixWorld();scene.fog.near=c.dist*.9+260;scene.fog.far=c.dist*1.6+1500
 }
 function pins(){
  const b=B[S.at],list=[],at=(id,tags,x,y,z)=>{scr.set(x,y,z).project(cam);list.push({id,tags,x:(scr.x+1)/2*S.W,y:(1-scr.y)/2*S.H})};
  if(S.at==='all'&&!S.fly)for(const q of all())at(q.key,'',q.at[0]+(q.key==='school'?0:(q.box[0]+q.box[1])/2),q.box[3]>50?44:34,q.at[1]);
  if(b&&b.open>.96&&!S.fly)for(const [id,f,tags] of b.pins){const p=f();if(p)at(id,tags,p[0]+b.at[0],p[1],p[2]+b.at[1])}
  app.pins?.(list)
 }
 function frame(now){
  if(!S.vis||!S.W)return;const dt=app.fixed||Math.min(.1,(now-last)/1000||.016);last=now;clock+=dt;
  if(S.fly){
   const f=S.fly,c=S.cam;f.t=Math.min(1,f.t+dt/f.sec);const e=ease(f.t);for(const k of ['x','y','z','tilt','yaw'])c[k]=mix(f.from[k],f.to[k],e);c.dist=Math.exp(mix(Math.log(f.from.dist),Math.log(f.to.dist),e))+f.hop*Math.sin(PI*e);
   if(f.t>.35&&!f.lit){f.lit=true;light()}if(f.t===1)S.fly=null;still=0
  }
  const d=dir(S.cam);
  for(const b of all()){
   if(b.at01!==b.want&&(!S.fly||S.fly.t>.45||!b.want)){b.at01=clamp(b.at01+(b.want?dt/1.1:-dt/.5),0,1);b.open=ease(b.at01);settle(b);still=0}
   for(const s of b.sides){const near=b.open>.5&&s.nx*d.x+s.nz*d.z>.04;if(s.short.visible!==near){s.tall.visible=!near;s.short.visible=near;shade=true}}
   if(b.open>0)for(const r of b.rooms)if(r.userData.goal){r.material.color.lerp(r.userData.goal,S.calm?1:.12);r.material.emissive.copy(r.material.color);r.material.emissiveIntensity=S.layer==='heat'?.75:.28}
   if(b.open>.5&&!S.calm)for(const s of b.spin)s.o.rotation.y-=s.rate*dt*(b.key==='house'?b.live.run:1);
   dots(b,dt);b.heat.visible=b.open>.9&&S.layer==='heat';
   if(b.heat.visible)for(const a of b.heat.children){const u=a.userData,w=S.calm?0:Math.sin(clock*2.2+u.x*.1)*.12*u.s;a.position.set(u.x,u.y(),u.z).addScaledVector(u.n,(u.out?w:-w)+u.s*.6)}
  }
  fade();place();if(shade){renderer.shadowMap.needsUpdate=true;shade=false}renderer.render(scene,cam);pins();
  // Ease off the resolution if this machine is working too hard.
  if(!app.fixed){slow=slow*.95+(dt>.027?.05:0);if(slow>.6&&ratio>.8){ratio=Math.max(.8,ratio-.25);slow=0;resize()}}
  still++;if(!S.calm||still<40)wake()
 }
 function resize(){renderer.setPixelRatio(Math.min(devicePixelRatio||1,ratio));renderer.setSize(S.W,S.H,false)}
 function size(){const w=host.clientWidth,h=host.clientHeight;if(!w||!h)return;S.W=w;S.H=h;resize();if(S.at&&!S.own&&!S.fly)Object.assign(S.cam,aim(S.at));stir()}
 let seen=true;const look=()=>{S.vis=seen&&!document.hidden;last=performance.now();stir()};
 new ResizeObserver(size).observe(host);new IntersectionObserver(e=>{seen=e.at(-1).isIntersecting;look()}).observe(host);document.addEventListener('visibilitychange',look);
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();S.vis=false});canvas.addEventListener('webglcontextrestored',()=>{light();look()});

 // Turn, slide and zoom.
 const held=new Map(),mine=()=>{S.fly=null;S.own=true;stir()};
 const zoom=f=>{const [a,b]=S.at==='all'?[300,5200]:[26,1600];S.cam.dist=clamp(S.cam.dist*f,a,b);mine()},turn=(x,y)=>{S.cam.yaw-=x;S.cam.tilt=clamp(S.cam.tilt+y,.12,1.5);mine()};
 const slide=(x,y)=>{const c=S.cam,f=2*c.dist*Math.tan(cam.fov*PI/360)/S.H,s=Math.sin(c.yaw),k=Math.cos(c.yaw),u=y*f/Math.max(.35,Math.sin(c.tilt));c.x-=x*f*k+u*s;c.z-=u*k-x*f*s;mine()};
 canvas.addEventListener('pointerdown',e=>{canvas.setPointerCapture(e.pointerId);held.set(e.pointerId,[e.clientX,e.clientY]);drag={x:e.clientX,y:e.clientY,pan:e.shiftKey||e.button>0,d:0}});
 canvas.addEventListener('contextmenu',e=>e.preventDefault());
 canvas.addEventListener('pointermove',e=>{
  if(!drag||!held.has(e.pointerId))return;held.set(e.pointerId,[e.clientX,e.clientY]);
  if(held.size===2){const [a,b]=[...held.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]),mx=(a[0]+b[0])/2,my=(a[1]+b[1])/2;if(drag.d){zoom(drag.d/d);slide(mx-drag.mx,my-drag.my)}Object.assign(drag,{d,mx,my});return}
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag.x=e.clientX;drag.y=e.clientY;if(dx||dy)drag.pan?slide(dx,dy):turn(dx*.006,dy*.005)
 });
 const up=e=>{held.delete(e.pointerId);const [q]=held.values();drag=q?{x:q[0],y:q[1],d:0}:null};canvas.addEventListener('pointerup',up);canvas.addEventListener('pointercancel',up);
 canvas.addEventListener('wheel',e=>{if(app.wheel&&!app.wheel(e))return;e.preventDefault();zoom(Math.exp(clamp(e.deltaY,-120,120)*.0013))},{passive:false});
 canvas.addEventListener('keydown',e=>{const a={ArrowLeft:()=>turn(.12,0),ArrowRight:()=>turn(-.12,0),ArrowUp:()=>turn(0,.07),ArrowDown:()=>turn(0,-.07),'+':()=>zoom(.85),'=':()=>zoom(.85),'-':()=>zoom(1.18)}[e.key];if(a&&!e.ctrlKey&&!e.metaKey){a();e.preventDefault()}});
 size();light();
 return{canvas,set,go,layer,zoom,turn,B,S,wake:stir,calm(v){S.calm=v;stir()},info:()=>renderer.info.render,
  /** Draw one frame from someone else's clock. The home page uses this. */
  step(dt){app.fixed=dt;frame(performance.now())},
  /** Glide back to the whole building. */
  refit(){if(!S.at)return;S.own=false;const to=aim(S.at);if(S.calm)Object.assign(S.cam,to);else S.fly={from:{...S.cam},to,t:0,sec:.7,hop:0};stir()}}
}
})();
