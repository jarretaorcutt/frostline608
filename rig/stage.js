/* The rig, part 4: the stage a machine stands on. Light, floor, camera, pointing and moving.

   const rig=Rig.open(host,{look:'studio'});   host is an element with a size; returns null without WebGL, or when a file of the rig did not arrive
   rig.add(Rig.gear(...));                     put something on the stage
   rig.fly({part:'compressor',yaw:-30,pitch:12});            swivel and zoom to a named part (degrees)
   rig.fly({at:[0,1.5,0],yaw:20,pitch:15,dist:6},1400);      or to a place, in feet. Both give back a promise.
   rig.on('pick',(name,hit,event)=>{});        a click or tap on a named part, or on the label of one. Also 'hover', 'view', 'frame'.
   rig.mark('want',['txv']);                   outline parts: hover, want, good, bad
   rig.glass(['cabinet'],true);                turn parts to glass so you can see inside
   rig.apart(1);                               take the machine apart along each part's userData.out
   rig.tag('compressor','Compressor');         a crisp label that follows the part
   rig.fly(rig.view());                        back to a view that was kept. rig.view(true) is where the camera is headed.
   rig.go(900,t=>{...});                       run something over time, 0 to 1. Gives back a promise.
   rig.swift=true;                             everything that moves jumps to its end, and so does what is started next, until it is false again.
   rig.tick((dt,time)=>{...});                 every frame. Give back false to stop.
   rig.pad({left:380});                        keep the machine centered beside a panel. roof: a strip at the top that labels stay clear of
   rig.pad({bottom:90},true);                  the same, and step back or closer so that what is in sight stays in sight. A new window size does that by itself.
   rig.sees(view,[[x,y,z]]);                   where these places would show on the canvas, in pixels, if the camera went to that view
   rig.light('shop');                          change the light, sky and floor while it is open. rig/place.js uses it to stand a machine somewhere real.
   rig.scenery(group);                         things around the machine. They are drawn and lit, but nobody can point at them and they never count as the machine.
   rig.on('lost',()=>{}); 'back'               the browser took the graphics chip away, and gave it back. The picture comes back by itself. If it has not after three seconds, the stage says so in words, unless it was opened with {quiet:true}. rig.shown: kept once the first picture is on the page.

   Drag turns, wheel or pinch zooms, right drag or two fingers slide, arrow keys and + - do the same, double click moves in on a part. */
(function(){
'use strict';
const T=THREE,Rig=window.Rig,PI=Math.PI,RAD=PI/180,V=Rig.V,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),mix=(a,b,t)=>a+(b-a)*t;
const say=x=>window.T?window.T(x):x;   // the text layer in words.js, when the page has it
const ease=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2,glide=t=>t*t*t*(t*(t*6-15)+10),settle=t=>1-Math.pow(1-t,3),calm=matchMedia('(prefers-reduced-motion:reduce)');
const ASKED=new URLSearchParams(location.search).get('rigq'),FULLQ=ASKED!==null;   // ?rigq=3 holds the best picture for checking renders, -1 is the plainest and fastest, -2 draws nothing until Rig.frame(level) asks for one finished frame (for tests and pictures)

/* ---------- light ---------- */
/* panels: color, strength, x y z, width, height. They are what shiny metal reflects. */
const LOOKS={
 studio:{sky:'#0a1119',haze:'#16212b',env:.62,exposure:1.06,key:['#fff0dc',3.1,-.62,1.2,.75],rim:['#b4dcf6',.95,1,.3,-.95],hemi:['#c4dcec','#15191d',.3],floor:'#1a2025',mirror:1,
  panels:[['#f2f8ff',9,0,8,1.5,8,5],['#ffe9cf',7,-8.5,3,3,2.6,9],['#8fd6ff',5,8.5,3,-3,2.2,9],['#dfefff',2.6,2,3.5,9,9,2.4],['#4a5a66',.7,0,-6,0,18,18],['#ffffff',5,-3,5,-8.5,7,1.2],['#c9dcea',1.5,0,3.2,-9.4,17,5],['#aebfcc',.8,-9.4,1,-2,12,4],['#aebfcc',.8,9.4,1,2,12,4]]},
 shop:{sky:'#1b2126',haze:'#39424a',env:.8,exposure:1.05,key:['#fff3e2',2.5,-.4,1.35,.6],rim:['#bfe0ff',.9,.9,.6,-1],hemi:['#dfe9f0','#3a3a38',.62],floor:'#5d6469',mirror:.5,
  panels:[['#fffaf0',6.5,-4,8,0,1.4,12],['#fffaf0',6.5,0,8,0,1.4,12],['#fffaf0',6.5,4,8,0,1.4,12],['#d6e6f2',2.2,-9,3,0,8,6],['#ffe2bd',1.6,9,3,0,8,6],['#6b6f70',.7,0,-6,0,18,18]]},
 day:{sky:'#8fbbdc',haze:'#cfe0ea',env:.95,exposure:.98,key:['#fff2d8',3.9,-.7,1.1,.6],rim:['#cfe8ff',.5,.9,.6,-1],hemi:['#cfe6f7','#6f7a5e',.85],floor:'#7d8780',mirror:.12,
  panels:[['#eaf5ff',3.2,0,9,0,16,16],['#fff3da',16,-6,8,5,2.4,2.4],['#d5e9f7',1.6,-9,2,0,14,8],['#d5e9f7',1.6,9,2,0,14,8],['#d5e9f7',1.6,0,2,9,14,8],['#d5e9f7',1.6,0,2,-9,14,8],['#7f8a78',.6,0,-6,0,18,18]]}
};
function reflections(renderer,look){
 const s=new T.Scene(),pm=new T.PMREMGenerator(renderer);s.background=new T.Color(look.sky).multiplyScalar(.8);
 for(const [c,i,x,y,z,w,h] of look.panels){const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.ShaderMaterial({side:T.DoubleSide,uniforms:{c:{value:new T.Color(c).multiplyScalar(i)}},vertexShader:'varying vec2 q;void main(){q=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'uniform vec3 c;varying vec2 q;void main(){vec2 e=smoothstep(1.,.62,abs(q));gl_FragColor=vec4(c*e.x*e.y*(.72+.28*(1.-dot(q,q)*.5)),1.);}',transparent:true,blending:T.AdditiveBlending,depthWrite:false}));m.position.set(x,y,z);m.lookAt(0,0,0);s.add(m)}
 const t=pm.fromScene(s,.015).texture;pm.dispose();s.traverse(o=>{o.geometry?.dispose();o.material?.dispose()});return t}

/* ---------- the floor: polished concrete that fades away into the backdrop and mirrors what stands on it ---------- */
function makeFloor(look){
 const [A]=Rig.noise(),u={mir:{value:null},mirM:{value:new T.Matrix4()},mirK:{value:0},edge:{value:new T.Color(look.haze)},R:{value:24},rigA:{value:A},hub:{value:new T.Vector2()}};
 const m=new T.MeshStandardMaterial({color:look.floor,roughness:.5,metalness:0,envMapIntensity:.55});
 m.onBeforeCompile=s=>{Object.assign(s.uniforms,u);
  s.vertexShader='varying vec3 vW;varying vec4 vM;uniform mat4 mirM;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvec4 wq=modelMatrix*vec4(position,1.);vW=wq.xyz;vM=mirM*wq;');
  s.fragmentShader='varying vec3 vW;varying vec4 vM;uniform sampler2D mir,rigA;uniform float mirK,R;uniform vec3 edge;uniform vec2 hub;\n'+s.fragmentShader
   .replace('#include <color_fragment>',`#include <color_fragment>
   float n1=texture2D(rigA,vW.xz*.045).b,n2=texture2D(rigA,vW.xz*.21+.3).b,n3=texture2D(rigA,vW.zx*1.1).b;float cloud=n1*.5+n2*.32+n3*.18;
   vec2 jt=abs(fract(vW.xz/4.+.5)-.5)*4.,jw=fwidth(vW.xz);float joint=1.-min(smoothstep(.008,.008+jw.x*1.5,jt.x),smoothstep(.008,.008+jw.y*1.5,jt.y));
   diffuseColor.rgb*=.72+cloud*.56;joint*=1.-smoothstep(R*.12,R*.5,length(vW.xz-hub));diffuseColor.rgb*=1.-joint*.3;`)
   .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=clamp(.34+cloud*.36+joint*.2,.05,1.);')
   .replace('#include <lights_fragment_end>','#include <lights_fragment_end>\nreflectedLight.directSpecular*=.1;')
   .replace('#include <opaque_fragment>',`{float far=length(vW.xz-hub),f=pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),3.);
   if(mirK>0.){vec2 uv=vM.xy/vM.w+(vec2(n3,n2)-.5)*.004;vec4 r=textureLod(mir,uv,max(0.,cloud*2.4-.085));outgoingLight=mix(outgoingLight,outgoingLight*.55,r.a*mirK*f)+min(r.rgb,vec3(6.))*mirK*(.06+.7*f)*(1.18-cloud*.7);}
   outgoingLight=mix(outgoingLight,edge,smoothstep(R*.22,R*.92,far));}
   #include <opaque_fragment>`)};
 const o=new T.Mesh(new T.CircleGeometry(1,72).rotateX(-PI/2),m);o.receiveShadow=true;o.name='floor';return{mesh:o,u,mat:m}}
/* The backdrop. A plain look is two colors that blend. A look with `sun` is a real sky: a warm side, clouds, a few stars, and a painted skyline if there is one. */
function makeDome(look){
 const [A]=Rig.noise(),u={a:{value:new T.Color()},b:{value:new T.Color()},c:{value:new T.Color()},sun:{value:new T.Vector4()},sky:{value:null},skyK:{value:0},dim:{value:0},rigA:{value:A}};
 const m=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:u,vertexShader:'varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position*50.,1.);gl_Position=p.xyww;}',
  fragmentShader:`uniform vec3 a,b,c;uniform vec4 sun;uniform float skyK,dim;uniform sampler2D sky,rigA;varying vec3 d;void main(){vec3 q=normalize(d);float y=q.y,g=exp(-max(y,0.)*5.);vec3 o=mix(b,a,g);
  if(sun.w>0.){float s=dot(normalize(q.xz+1e-5),sun.xz)*.5+.5,low=exp(-max(y,0.)*7.5);o+=c*low*(.1+.9*s*s*s);
   vec2 w=q.xz/max(y+.16,.05);float n=texture2D(rigA,w*vec2(.05,.09)+.1).b*.62+texture2D(rigA,w*vec2(.17,.3)).b*.38,k=smoothstep(.5,.78,n)*smoothstep(.0,.16,y)*sun.w;o=mix(o,o*.72+c*(.1+.42*s*s)*low+a*.16,k*.75);
   vec2 f=vec2(atan(q.x,-q.z)*14.,y*46.),i=floor(f),r=fract(sin(vec2(dot(i,vec2(12.98,78.23)),dot(i,vec2(39.35,11.13))))*43758.5);o+=vec3(.75,.85,1.)*smoothstep(.09,.0,length(fract(f)-.2-.6*r))*step(.86,r.x)*smoothstep(.22,.5,y)*(1.-k)*.5*r.y;}
  if(skyK>0.){vec2 t=vec2(atan(q.x,-q.z)/3.14159265,(asin(clamp(y,-1.,1.))+.105)/.7);vec4 p=texture2D(sky,t);float in1=step(0.,t.y)*step(t.y,1.);o=mix(o,p.rgb,p.a*in1);if(t.y<0.)o=texture2D(sky,vec2(t.x,.004)).rgb;}
  o=mix(o,o*vec3(.16,.2,.28),dim);gl_FragColor=vec4(o,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  gl_FragColor.rgb+=(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)/255.;}`});
 const o=new T.Mesh(new T.SphereGeometry(1,32,20),m);o.frustumCulled=false;o.renderOrder=1e4;o.name='dome';
 o.userData.look=l=>{u.a.value.set(l.haze);u.b.value.set(l.sky);u.c.value.set(l.sun?.[0]||'#000');const v=l.sun?V(l.sun[1],0,l.sun[2]).normalize():V();u.sun.value.set(v.x,0,v.z,l.sun?l.sun[3]??1:0);u.sky.value=l.skyline||null;u.skyK.value=l.skyline?1:0};o.userData.look(look);return o}

/* ---------- glass: what a part turns into when you look through it ----------
   Smoke gray on purpose. Blue is kept for cold refrigerant and cold air, so nothing else in the picture may be blue. */
function glassInk(){return new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{k:{value:0},c:{value:new T.Color('#b9c4cb').multiplyScalar(.8)}},
 vertexShader:'varying vec3 n,e;void main(){vec4 p=vec4(position,1.);vec3 q=normal;\n#ifdef USE_INSTANCING\np=instanceMatrix*p;q=mat3(instanceMatrix)*q;\n#endif\np=modelViewMatrix*p;e=-p.xyz;n=normalMatrix*q;gl_Position=projectionMatrix*p;}',
 fragmentShader:`uniform float k;uniform vec3 c;varying vec3 n,e;void main(){float f=1.-abs(dot(normalize(n),normalize(e)));f=pow(f,2.2);gl_FragColor=vec4(c*(.35+f*1.2),k*(.06+f*.5));
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`})}

const INK={hover:['#6be7ff',21],want:['#ffc857',22],good:['#5df2a0',23],bad:['#ff7a63',24]};

Rig.open=function(host,o={}){
 if(!Rig.pace||!Rig.finish||!Rig.noise||!Rig.form)return null;
 let renderer;try{renderer=new T.WebGLRenderer({antialias:!Rig.able,powerPreference:'high-performance'})}catch{return null}
 const look={...LOOKS[o.look||'studio'],...(o.light||{})},canvas=renderer.domElement,scene=new T.Scene(),cam=new T.PerspectiveCamera(o.fov||28,1,.05,400),post=Rig.finish(renderer);
 canvas.className='rig-canvas';canvas.tabIndex=0;canvas.setAttribute('role','application');canvas.setAttribute('aria-roledescription',say('3D view'));canvas.setAttribute('aria-label',o.label||say('3D view. Arrow keys turn it. Plus and minus zoom.'));host.prepend(canvas);
 renderer.debug.checkShaderErrors=/^(127\.|localhost$)/.test(location.hostname);   // asking after each shader makes the page wait for the chip. The tests ask, students do not
 renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=look.exposure;renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;
 /* Nearest first, so what is hidden behind something is never painted. The machine comes before the scenery, the ground after that and the backdrop last (by its renderOrder). Three.js on its own sorts by material first. */
 const mid=V();let look1=0;const isSet=o=>{for(let q=o;q;q=q.parent)if(q===set)return true;return false};
 const howFar=i=>{const o=i.object,g=o.geometry;let k=o._far;if(!k||k.set!==set)o._far=k={set,far:floor&&o===floor.mesh?3e4:isSet(o)?/ground/.test(o.name)?2e4:1e4:0,at:-1,d:0};if(k.at===look1)return k.d;k.at=look1;if(o.isInstancedMesh)return k.d=k.far+i.z;if(!g.boundingSphere)g.computeBoundingSphere();return k.d=k.far+mid.copy(g.boundingSphere.center).applyMatrix4(o.matrixWorld).distanceTo(cam.position)};
 renderer.setOpaqueSort((a,b)=>a.groupOrder-b.groupOrder||a.renderOrder-b.renderOrder||howFar(a)-howFar(b)||a.id-b.id);
 let around=null;/** What shiny things reflect. Worked out for the first rich picture, so a weak machine never pays for it. */
 function surround(){if(around||level<0||!Rig.able)return;
  /* The maker gives back a picture, but only the frame it was painted on frees the memory. So the frames it asks for are noted here. */
  const used=new Set,to=renderer.setRenderTarget;renderer.setRenderTarget=(t,...a)=>{if(t)used.add(t);return to.call(renderer,t,...a)};let pic;try{pic=(look.around||reflections)(renderer,look)}finally{renderer.setRenderTarget=to}
  around=[...used].find(t=>t.texture===pic)||pic;scene.environment=pic;scene.environmentIntensity=look.env}
 const dome=makeDome(look);scene.add(dome);
 const floor=o.floor===false?null:makeFloor(look);if(floor)scene.add(floor.mesh);
 const key=new T.DirectionalLight(look.key[0],look.key[1]),rim=new T.DirectionalLight(look.rim[0],look.rim[1]),hemi=new T.HemisphereLight(...look.hemi);scene.add(key,key.target,rim,rim.target,hemi);
 key.castShadow=true;key.shadow.mapSize.set(2048,2048);key.shadow.bias=-.0004;key.shadow.radius=2.2;key.shadow.intensity=look.shade??1;/* shade:.5 in a look makes shadows half as dark, for a room with a wall close behind the pipes */
 const world=new T.Group();scene.add(world);let set=null;// what stands around the machine
 const tags=document.createElement('div');tags.className='rig-tags';host.append(tags);

 /* ---------- parts ---------- */
 const nameOf=x=>{while(x&&x!==scene){if(x.userData.part)return x.userData.part;x=x.parent}return null};
 const part=n=>{let f=null;if(n&&n.isObject3D)return n;world.traverse(x=>{if(!f&&x.userData.part===n)f=x});return f};
 const parts=()=>{const s=new Set;world.traverse(x=>x.userData.part&&s.add(x.userData.part));return[...s]};
 const boxOf=list=>{const b=new T.Box3(),t=new T.Box3();for(const n of [].concat(list)){const p=part(n);if(!p)continue;p.updateWorldMatrix(true,true);p.traverse(m=>{if(m.isMesh&&!m.userData.shell&&m.geometry&&!m.userData.loose){if(m.isInstancedMesh){m.computeBoundingBox();t.copy(m.boundingBox)}else{if(!m.geometry.boundingBox)m.geometry.computeBoundingBox();t.copy(m.geometry.boundingBox)}t.applyMatrix4(m.matrixWorld);b.union(t)}})}return b};
 const middle=n=>{const p=part(n);if(p?.userData.eye){return p.localToWorld(V(...p.userData.eye))}return boxOf(n).getCenter(V())};

 /* ---------- camera ---------- */
 const at={x:0,y:2,z:0,yaw:-32,pitch:14,dist:12},want={...at},home={...at},pads={left:0,right:0,top:0,bottom:0,roof:0,_l:0,_r:0,_t:0,_b:0};let W=1,H=1,flight=null,busy=0,limits={near:.25,far:60,low:-4,high:86},last=0,spin={yaw:0,pitch:0};
 /** How much farther back the camera has to stand because a panel covers part of the picture. */
 const back=()=>{const fw=Math.max(80,W-pads.left-pads.right),fh=Math.max(80,H-pads.top-pads.bottom);return H/fh*Math.max(1,Math.min(2.2,1.5*fh/fw))};
 /** The room changed and the view did not. Every distance follows, and slip hides that at first and lets it in softly, together with the pads. */
 let slip=1;function keep(was){const k=back()/was;if(!(k>0)||Math.abs(k-1)<.004)return;for(const v of [at,want,home,flight?.from,flight?.to])if(v)v.dist*=k;slip/=k}
 /** Turn a view into numbers. A part is framed so it fills about `fill` of the free part of the picture. */
 function solve(v){
  if(v.exact){const {x,y,z,yaw,pitch,dist}=v;return{x,y,z,yaw,pitch,dist}}   // a view() that was kept
  const r={...want};if(v.part!==undefined){const b=boxOf(v.part);if(!b.isEmpty()){const c=v.look?V(...v.look):b.getCenter(V()),R=b.getSize(V()).length()/2;r.x=c.x;r.y=c.y;r.z=c.z;const freeW=Math.max(.25,1-(pads.left+pads.right)/W),freeH=Math.max(.25,1-(pads.top+pads.bottom)/H),vf=cam.fov*RAD/2,hf=Math.atan(Math.tan(vf)*cam.aspect),a=Math.min(Math.atan(Math.tan(vf)*freeH),Math.atan(Math.tan(hf)*freeW));r.dist=R/Math.sin(a)/(v.fill||.86)}}
  if(v.at){r.x=v.at[0];r.y=v.at[1];r.z=v.at[2]}if(v.shift){r.x+=v.shift[0];r.y+=v.shift[1];r.z+=v.shift[2]}
  if(v.yaw!==undefined)r.yaw=v.yaw;if(v.pitch!==undefined)r.pitch=v.pitch;if(v.dist!==undefined)r.dist=v.dist*(v.at?back():1);
  r.pitch=clamp(r.pitch,limits.low,limits.high);return r}
 /** Put a camera at a view, with the middle of the picture moved over by dx and dy. */
 function stand(c,v,dist,dx,dy){
  const y=v.yaw*RAD,p=v.pitch*RAD,cp=Math.cos(p);c.position.set(v.x+Math.sin(y)*cp*dist,v.y+Math.sin(p)*dist,v.z+Math.cos(y)*cp*dist);if(floor&&c.position.y<.06)c.position.y=.06;
  c.near=clamp(dist*.02,.01,.4);c.far=Math.max(set?150:60,dist*12);c.lookAt(v.x,v.y,v.z);
  c.aspect=W/H;if(Math.abs(dx)+Math.abs(dy)>.5)c.setViewOffset(W,H,dx,dy,W,H);else if(c.view)c.clearViewOffset();c.updateProjectionMatrix();c.updateMatrixWorld()}
 const place=()=>stand(cam,at,at.dist*slip,(pads._r-pads._l)/2,(pads._b-pads._t)/2);
 let guess=null;/** Where places would show if the camera went to view v: [x,y] in pixels of the canvas, null for one behind the camera. */
 function sees(v,list){guess=guess||new T.PerspectiveCamera(cam.fov,1,.05,400);const q=solve(v);stand(guess,q,q.dist,(pads.right-pads.left)/2,(pads.bottom-pads.top)/2);return list.map(p=>{const n=(p.isVector3?p.clone():V(...p)).project(guess);return n.z<1?[(n.x+1)/2*W,(1-n.y)/2*H]:null})}
 function fly(v,ms){
  const to=solve(v);if(v.home!==false)Object.assign(home,to);spin.yaw=spin.pitch=0;
  // The short way around.
  const from={...at};to.yaw=from.yaw+((((to.yaw-from.yaw)%360)+540)%360-180);const go=Math.hypot(to.x-from.x,to.y-from.y,to.z-from.z),turn=Math.abs(to.yaw-from.yaw)+Math.abs(to.pitch-from.pitch),zoom=Math.abs(Math.log(to.dist/from.dist));
  ms=ms??clamp(460+turn*5+go/Math.min(from.dist,to.dist)*300+zoom*300,600,1600);flight?.done(false);
  if(calm.matches||ms<=0||skip()){Object.assign(at,to);Object.assign(want,to);place();wake(400);if(!calm.matches||skip())return Promise.resolve(true);return dip()}
  // Back off a little on a long move, so you see where you are going.
  const lift=clamp(go/Math.max(from.dist,to.dist)*.42-.05,0,.7);
  return new Promise(res=>{const t0=performance.now();flight={from,to,done(ok){flight=null;Object.assign(want,at);res(ok)},end(){Object.assign(at,to);place();flight.done(true)},step(now){const t=clamp((now-t0)/ms,0,1),e=glide(t);for(const k of ['x','y','z','yaw','pitch'])at[k]=mix(from[k],to[k],e);at.dist=Math.exp(mix(Math.log(from.dist),Math.log(to.dist),e)+Math.sin(e*PI)*lift);Object.assign(want,at);if(t>=1)flight.done(true)}};wake(ms+300)})}
 /** With motion turned off the view changes behind a short dip to dark. */
 function dip(){if(!post)return Promise.resolve(true);return go(260,t=>{post.uniforms.fade.value=t},'settle').then(()=>true)}

 /* ---------- time ---------- */
 const jobs=new Set,ticks=new Set,ears={};let raf=0,awake=0,seen=true,dead=false,paused=false,time=0,level=FULLQ?Math.min(3,Math.max(-2,+ASKED||0)):3,ratio=Math.min(devicePixelRatio||1,2),crisp=0,shades=0,shadeNow=true;
 const emit=(k,...a)=>{for(const f of ears[k]||[])f(...a)};
 /** `how`: 'line' runs evenly, 'whole' jumps to its end when the student moves on, so a wall is never left half glass. Other changes stay where they are, and the next step starts from there. */
 function go(ms,f,how){if(ms<=0||skip()||calm.matches&&how!=='settle'){f(1);shadeNow=true;wake(200);return Promise.resolve()}
  return new Promise(res=>{const t0=performance.now(),j={step(now){const t=clamp((now-t0)/ms,0,1);f(how==='line'?t:how==='settle'?settle(t):ease(t));shadeNow=true;if(t>=1){jobs.delete(j);res()}},stop(){jobs.delete(j);if(how==='whole'||how==='settle'){f(1);shadeNow=true}res()},end(){jobs.delete(j);f(1);shadeNow=true;res()}};jobs.add(j);wake(ms+200)})}
 /** swift: everything that moves jumps to its end, and so does whatever is started until it is false again. The same goes while the picture is scrolled out of sight or the chip is gone (left), or a lesson would wait there for a machine nobody sees. */
 let swift=false,left=false;const skip=()=>swift||left||!seen&&!document.hidden,endAll=()=>{for(const j of [...jobs])j.end();flight?.end()};
 function wake(ms=250){awake=Math.max(awake,performance.now()+ms);if(!raf&&!dead&&!gone&&seen)raf=requestAnimationFrame(frame)}
 const busyNow=()=>ticks.size&&!paused||jobs.size||flight||grab||Math.abs(spin.yaw)+Math.abs(spin.pitch)>.01||performance.now()<awake;
 /** Frames the graphics side has not finished yet. Two at most, so a slow machine lags by a frame, not by a minute. */
 const gl=renderer.getContext(),fences=[],chip=(()=>{try{const e=gl.getExtension('WEBGL_debug_renderer_info');return e?String(gl.getParameter(e.UNMASKED_RENDERER_WEBGL)):''}catch{return''}})();
 /** The rules for the quality are in rig/pace.js. Here is only what they look at and what is done about it. A chip without half floats cannot draw the light, so it stays on flat paint even when a page asks for more. */
 const real=()=>Math.min(devicePixelRatio||1,2),steps=()=>Rig.pace.ladder({dots:devicePixelRatio,area:W*H,chip,plain:!Rig.able}),pace=Rig.pace(steps(),{hold:FULLQ}),strong=pace.strong;if(!FULLQ)level=pace.at[0];else if(!Rig.able)level=Math.min(level,-1);
 function caughtUp(){while(fences.length&&gl.getSyncParameter(fences[0],gl.SYNC_STATUS)!==gl.UNSIGNALED)gl.deleteSync(fences.shift());return fences.length<2}
 /* Shaders are built and pictures sent to the chip before the first frame shows, side by side and without holding up the page. What is hidden now follows one by one once the lesson is running, so no frame has to wait for all of it. */
 let ready=level<0,warming=false,tock=0,late=false,spent=0,built=0,due=false,gone=false,first=null;const shown=new Promise(r=>first=r);
 /** Order the shaders of these things, then wait until the chip has them. Things may be taken off the stage in the meantime, and then nobody waits for theirs. Six seconds are the most. */
 /* A finished shader still takes some milliseconds the first time it is touched. One after another here, not all of them in the first frame. */
 let finish=false,spare=null;const met=new WeakSet(),touch=(t0,done)=>{const t=performance.now();for(const p of [...renderer.info.programs]){if(dead||gone||t-t0>6000)break;if(met.has(p)||!p.usedTimes)continue;if(!p.isReady())return setTimeout(touch,10,t0,done);met.add(p);p.getUniforms();p.getAttributes();if(performance.now()-t>6)return setTimeout(touch,0,t0,done)}done()};
 const order=list=>new Promise(done=>{let set=null;const was=renderer.getRenderTarget(),t0=performance.now();try{if(post&&!finish){/* The finishing steps go through their paces once without drawing, so their shaders are ordered with the rest. */finish=true;const draw=renderer.render;renderer.render=(s,c)=>{renderer.compile(s,c)};try{post.render(new T.Scene(),cam,1)}finally{renderer.render=draw}}post?.aim();set=renderer.compile({traverse:f=>list.forEach(f),traverseVisible(){}},cam,scene)}catch{}renderer.setRenderTarget(was);
  (function look(){if(dead||gone||!set||performance.now()-t0>6000)return done();for(const m of set){const p=renderer.properties.get(m).currentProgram;if(!p||p.isReady())set.delete(m)}if(set.size)setTimeout(look,10);else touch(t0,done)})()});
 function warm(){
  raf=0;if(warming)return;warming=true;if(due){due=false;take();apply()}surround();const now=[],later=[];scene.traverse(o=>{if(!o.material)return;let v=true;for(let p=o;p&&v;p=p.parent)v=p.visible;(v?now:later).push(o)});
  for(const o of now)for(const m of [].concat(o.material))for(const k of ['map','normalMap','roughnessMap','alphaMap','emissiveMap'])if(m[k]?.image)renderer.initTexture(m[k]);
  order(now).then(()=>{warming=false;if(dead||gone)return;ready=true;last=0;shadeNow=true;wake(600);
   const left=[...new Map(later.map(o=>[[].concat(o.material).map(m=>m.uuid)+!!o.isInstancedMesh,o])).values()],more=()=>{if(dead||gone||!left.length)return;(seen?order([left.pop()]):Promise.resolve()).then(()=>setTimeout(more,seen?70:500))};
   /* Glass and its edges are only made when a step looks inside something. One of each is ordered here, so the first look inside does not stop the page. They are kept, or the chip would forget the shader. */
   if(!spare){const g=new T.BoxGeometry,e=new T.LineSegments(g,new T.LineBasicMaterial({transparent:true,opacity:0,depthWrite:false,blending:T.AdditiveBlending}));spare=[new T.Mesh(g,glassInk()),new T.InstancedMesh(g,glassInk(),1),e];left.push(...spare)}
   setTimeout(more,500)})}
 /** One frame at a time. While a frame runs raf is -1, so a wake() from inside it adds time but never books a second frame. */
 function frame(now){
  if(dead||gone||!seen){raf=tock=0;return}if(!ready){warm();return}const free=caughtUp(),waits=fences.length>0;if(tock)pace.screen(now-tock,waits);tock=now;if(waits)late=true;if(!free){raf=requestAnimationFrame(frame);return}raf=-1;try{turn(now)}catch(e){raf=0;throw e}
  raf=0;if(!dead&&!gone&&seen&&busyNow())raf=requestAnimationFrame(frame);else last=tock=0}
 function turn(now){
  if(dots!==devicePixelRatio){dots=devicePixelRatio;size()}if(due){due=false;take();apply()}
  const raw=last?now-last:0,dt=Math.min(.05,raw/1000),t0=performance.now();last=now;
  if(!paused){time+=dt;Rig.clock.value=time;for(const f of ticks)if(f(dt,time)===false)ticks.delete(f)}
  for(const j of [...jobs])j.step(now);flight?.step(now);
  if(!flight){const s=1-Math.exp(-dt*(grab?26:12));if(!grab){want.yaw+=spin.yaw*dt;want.pitch=clamp(want.pitch+spin.pitch*dt,limits.low,limits.high);const f=Math.exp(-dt*4.2);spin.yaw*=f;spin.pitch*=f}for(const k in at)at[k]=mix(at[k],want[k],s)}
  let moved=false;for(const k of ['left','right','top','bottom']){const q='_'+k[0],d=pads[k]-pads[q];if(Math.abs(d)>.5){pads[q]+=calm.matches?d:d*(1-Math.exp(-dt*7));moved=true}else pads[q]=pads[k]}if(slip!==1){slip=Math.abs(slip-1)<.002||calm.matches?1:Math.exp(Math.log(slip)*Math.exp(-dt*7));moved=true}if(moved)wake(120);
  place();emit('frame',dt,time);draw();const f=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);if(f){fences.push(f);gl.flush()}layTags();
  const n=renderer.info.programs.length;if(!FULLQ&&pace.frame(raw,now,{late,built:n!==built,page:spent}))due=true;late=false;built=n;spent=performance.now()-t0;first?.();first=null}
 /** Stand on the rung the rules have chosen. It waits for the start of a frame: a new size empties the picture, and changing it after drawing would show that for a moment. */
 function take(){if(FULLQ){ratio=real();return}const [l,s]=pace.at;level=l;ratio=Math.min(real()*s,Math.max(real(),1.5));crisp=Rig.pace.look(pace.at,strong).crisp}
 function apply(){renderer.setPixelRatio(ratio);const q=Rig.pace.look([level,1],strong),s=q.shadow;if(post){post.level=q.level;post.samples=q.samples;post.crisp=crisp}if(key.shadow.mapSize.x!==s){key.shadow.mapSize.set(s,s);key.shadow.map?.dispose();key.shadow.map=null;shadeNow=true}renderer.setSize(W,H,false)}

 /* ---------- the plain picture, for a machine with no graphics chip: flat paint and no shadows ---------- */
 const cheap=new Map;let isPlain=false;const lamp=l=>{const v=V(l[2],l[3],l[4]).normalize();return`vec3(${v.x.toFixed(3)},${v.y.toFixed(3)},${v.z.toFixed(3)})`};let SUN=lamp(look.key),SKY=lamp(look.rim);
 /** The light is worked out at the corners of each face instead of at every dot of the picture. */
 const easy=q=>{q.vertexShader=q.vertexShader.replace('#include <common>','#include <common>\nvarying float vL;').replace('#include <begin_vertex>',`#include <begin_vertex>
 vec3 pn=normal;
 #ifdef USE_INSTANCING
 pn=mat3(instanceMatrix)*pn;
 #endif
 pn=normalize(mat3(modelMatrix)*pn);vL=.42+.2*pn.y+1.15*max(dot(pn,${SUN}),0.)+.3*max(dot(pn,${SKY}),0.);`);q.fragmentShader=q.fragmentShader.replace('#include <common>','#include <common>\nvarying float vL;').replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.rgb*=vL;')};
 const glows=m=>m.emissiveIntensity>.05&&m.emissive.r+m.emissive.g+m.emissive.b>.05;
 function plain(m){let p=m.userData.plain;if(p){p.userData.rich=m;return p}p=cheap.get(m);if(!p){p=new T.MeshBasicMaterial({alphaMap:m.alphaMap,alphaTest:m.alphaTest,transparent:m.transparent,side:m.side,depthWrite:m.depthWrite,vertexColors:m.vertexColors,polygonOffset:m.polygonOffset,polygonOffsetFactor:m.polygonOffsetFactor,polygonOffsetUnits:m.polygonOffsetUnits});p.onBeforeCompile=easy;p.customProgramCacheKey=()=>'easy'+SUN+SKY;p.userData.rich=m;cheap.set(m,p)}
  const g=glows(m),map=g&&m.emissiveMap||m.map;if(p.map!==map){p.map=map;p.needsUpdate=true}if(g)p.color.copy(m.emissive).multiplyScalar(Math.min(2,m.emissiveIntensity));else p.color.copy(m.color);p.opacity=m.opacity;return p}
 function repaint(){const on=level<0;if(!on&&!isPlain)return;isPlain=on;key.castShadow=!on;for(const root of [world,set])root?.traverse(m=>{const q=m.material;if(!m.isMesh||Array.isArray(q))return;if(on){if(q.isMeshStandardMaterial||q.userData.plain)m.material=plain(q);else if(q.userData.rich)plain(q.userData.rich)}else if(q.userData.rich)m.material=q.userData.rich})}

 /* ---------- the mirror in the floor ---------- */
 const glassy=new T.PerspectiveCamera(),mir=floor&&Rig.able?new T.WebGLRenderTarget(16,16,{type:T.HalfFloatType,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter,samples:0}):null,pl=new T.Plane(),clip=new T.Vector4(),qq=new T.Vector4(),R3=V(),U3=V();
 function mirror(){
  /* Half as fine as the picture. Any less and the seams of a wall break into dashes on the floor, so it keeps what a full HD window has when the picture itself loses sharpness. */
  const fine=Math.max(ratio,Math.min(real(),Math.sqrt(2.07e6/(W*H))))/2,w=Math.max(64,Math.round(W*fine)),h=Math.max(64,Math.round(H*fine));if(mir.width!==w||mir.height!==h)mir.setSize(w,h);
  glassy.position.copy(cam.position);glassy.position.y*=-1;R3.set(at.x,-at.y,at.z);U3.set(0,1,0).applyQuaternion(cam.quaternion);U3.y*=-1;glassy.up.copy(U3);
  const f=V(0,0,-1).applyQuaternion(cam.quaternion);f.y*=-1;glassy.lookAt(R3.copy(glassy.position).add(f));glassy.updateMatrixWorld();glassy.projectionMatrix.copy(cam.projectionMatrix);const e=glassy.projectionMatrix.elements;e[8]*=-1;
  floor.u.mirM.value.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1).multiply(glassy.projectionMatrix).multiply(glassy.matrixWorldInverse);
  // Cut away everything below the floor.
  pl.set(V(0,1,0),-.002).applyMatrix4(glassy.matrixWorldInverse);clip.set(pl.normal.x,pl.normal.y,pl.normal.z,pl.constant);qq.set((Math.sign(clip.x)+e[8])/e[0],(Math.sign(clip.y)+e[9])/e[5],-1,(1+e[10])/e[14]);clip.multiplyScalar(2/clip.dot(qq));e[2]=clip.x;e[6]=clip.y;e[10]=clip.z+1;e[14]=clip.w;glassy.projectionMatrixInverse.copy(glassy.projectionMatrix).invert();
  floor.mesh.visible=dome.visible=false;renderer.setClearColor(0,0);renderer.setRenderTarget(mir);renderer.clear();renderer.render(scene,glassy);renderer.setRenderTarget(null);floor.mesh.visible=dome.visible=true;floor.u.mir.value=mir.texture}

 /* ---------- draw ---------- */
 const inks={},marks=[];for(const k in INK)inks[k]={layer:INK[k][1],ink:new T.MeshBasicMaterial({color:INK[k][0],toneMapped:false,side:T.DoubleSide}),list:[],color:INK[k][0]};
 let reach=.6,span=12;
 function draw(){
  if(level<-1||gone)return;look1++;repaint();surround();
  if(shadeNow||shades--<=0){renderer.shadowMap.needsUpdate=true;shades=[60,30,8,3,2][level+1];shadeNow=false}
  if(mir){const on=level>=2&&look.mirror>0&&floor.mesh.visible;floor.u.mirK.value=on?look.mirror:0;if(on)mirror()}
  if(post){post.uniforms.beat.value=.5+.5*Math.sin(time*4);post.uniforms.side.value=set&&pads._l>1?pads._l/W:0;post.render(scene,cam,clamp(at.dist*.045,.03,reach),marks.length?marks:[])}
  else{renderer.setRenderTarget(null);renderer.render(scene,cam);renderer.shadowMap.needsUpdate=false}}
 /** Outline a set of parts. An empty list clears it. */
 function mark(kind,list=[]){
  const k=inks[kind];if(!k)return;const next=[].concat(list||[]).map(part).filter(Boolean);for(const p of k.list)p.traverse(m=>m.isMesh&&m.layers.disable(k.layer));k.list=next;for(const p of next)p.traverse(m=>{if(m.isMesh&&!m.userData.shell)m.layers.enable(k.layer)});
  marks.length=0;for(const n of ['want','bad','good','hover'])if(inks[n].list.length)marks.push(inks[n]);wake(300)}

 /* ---------- see through, take apart, hide ---------- */
 const clear=new Set;
 /** The edges of the glass take the longest to work out. They come a few at a time, so the page never stands still for a whole cabinet. */
 const bare=[];let lining=0;function line(){lining=0;const t0=performance.now();while(bare.length&&performance.now()-t0<5){if(dead||gone)return;const g=bare.shift(),eg=new T.EdgesGeometry(g.geometry,28),busy=eg.attributes.position.count>1400,e=new T.LineSegments(eg,new T.LineBasicMaterial({color:busy?'#39444b':'#8b99a1',transparent:true,opacity:g.material.uniforms.k.value*.42,depthWrite:false,blending:T.AdditiveBlending}));e.raycast=()=>{};e.userData.shell=true;e.renderOrder=6;g.add(e);g.userData.edge=e}wake();if(bare.length)lining=setTimeout(line,4)}
 function glass(list,on=true,ms=650,touch=false){
  for(const n of [].concat(list))on?clear.add(n):clear.delete(n);emit('clear',clear.size,ms);
  const all=[];for(const n of [].concat(list)){const p=part(n);if(!p)continue;p.traverse(m=>{if(m.isMesh&&!m.userData.shell&&!m.userData.flow&&nearest(m)===p&&(on||m.userData.pane))all.push(m)})}
  if(!all.length)return Promise.resolve();
  for(const m of all){if(!m.userData.pane){const g=m.isInstancedMesh?new T.InstancedMesh(m.geometry,glassInk(),m.count):new T.Mesh(m.geometry,glassInk());if(m.isInstancedMesh)g.instanceMatrix=m.instanceMatrix;g.userData.shell=true;g.raycast=()=>{};g.renderOrder=6;g.visible=false;m.add(g);if(!m.isInstancedMesh&&m.geometry.attributes.position.count<9000)bare.push(g);m.userData.pane=g;m.userData.lit=m.castShadow}m.userData.pane.visible=true;m.userData.clear=on;m.layers[on&&touch?'enable':'disable'](25)}if(bare.length&&!lining)lining=setTimeout(line,0);
  const was=all.map(m=>m.userData.pane.material.uniforms.k.value);
  return go(ms,t=>{all.forEach((m,i)=>{const k=mix(was[i],on?1:0,t);m.userData.pane.material.uniforms.k.value=k;if(m.userData.pane.userData.edge)m.userData.pane.userData.edge.material.opacity=k*.42;const solid=k<.5;m.layers[solid?'enable':'disable'](0);m.castShadow=solid&&m.userData.lit;m.userData.pane.visible=k>.001})},'whole')}
 const nearest=m=>{while(m&&!m.userData.part)m=m.parent;return m};
 const show=(list,on=true)=>{for(const n of [].concat(list)){const p=part(n);if(p)p.visible=on}shadeNow=true;wake()};
 let spread=0;
 function apart(k=1,ms=900){const list=[];world.traverse(p=>{const d=p.userData;if(d.out){d.rest||(d.rest=p.position.clone());list.push(p)}});const s=spread;spread=k;return go(ms,t=>{const f=mix(s,k,t);for(const p of list)p.position.copy(p.userData.rest).addScaledVector(V(...p.userData.out),f)},'whole')}

 /* ---------- labels ---------- */
 const labels=new Set,ray=new T.Raycaster(),P=V();ray.layers.set(0);ray.layers.enable(25);let turnTag=0;
 /** `where` is a part name or a point in feet. raw: the words have been through the text layer already. clear: it stands just above its part and not on it. side: it stands beside the thing, with an arrow at the end it points to, on the right when there is room, or it is a function that says which side is better, l or r. box() gives the thing's box, or one for each piece of it. */
 function tag(where,html,c={}){
  const el=document.createElement(c.act?'button':'div');if(c.act){el.type='button';el.onclick=c.act}el.className='rig-tag '+(c.cls||'');el.innerHTML=`<i></i><span>${c.raw?html:say(html)}</span>`;tags.append(el);
  const t={el,where,own:Array.isArray(where)||where?.isVector3?null:where,dx:c.dx??0,dy:c.dy??-34,clear:!!c.clear&&c.dy===undefined,side:c.dx===undefined&&c.dy===undefined&&c.side||false,box:c.box,bare:!!c.bare,top:!!c.top,set(h){el.lastChild.innerHTML=c.raw?h:say(h);t.w=0;wake()},move(w){t.where=w;wake()},hide(v=true){if(el.hidden===v)return;el.hidden=v;t.w=0;t.up=undefined;wake(200)},remove(){el.remove();labels.delete(t);wake()}};labels.add(t);wake(200);return t}
 const spot=t=>typeof t.where==='function'?P.copy(t.where()):Array.isArray(t.where)?P.set(...t.where):t.where?.isVector3?P.copy(t.where):P.copy(middle(t.where));
 /** How far the thing at a label reaches around its pin on the screen, in pixels: left, right, up, down, and how high its left and its right end lie. Three times a second is enough, because it walks through the whole part. */
 const edge=V(),nil=[0,0,0,0,0,0];function extent(t,x,y){
  const now=performance.now();if(t.far&&now-t.when<330)return t.far;t.when=now;const r=[1e9,-1e9,1e9,-1e9,0,0];
  for(const b of t.box?[].concat(t.box()):typeof t.own==='string'?[boxOf(t.own)]:[]){if(b.isEmpty())continue;let l=1e9,q=-1e9,u=1e9,d=-1e9;
   for(let i=0;i<8;i++){edge.set(i&1?b.max.x:b.min.x,i&2?b.max.y:b.min.y,i&4?b.max.z:b.min.z).project(cam);if(edge.z>1)return t.far=nil;const ex=(edge.x+1)/2*W,ey=(1-edge.y)/2*H;l=Math.min(l,ex);q=Math.max(q,ex);u=Math.min(u,ey);d=Math.max(d,ey)}
   if(l<r[0]){r[0]=l;r[4]=(u+d)/2}if(q>r[1]){r[1]=q;r[5]=(u+d)/2}r[2]=Math.min(r[2],u);r[3]=Math.max(r[3],d)}
  return t.far=r[0]>1e8?nil:[x-r[0],r[1]-x,y-r[2],r[3]-y,r[4]-y,r[5]-y]}
 /** Where a label stands beside its thing: on the better side, on the other one, under it or over it. The first of these that has room and covers no ring. It stays there until that is no longer so. */
 function sideOf(t,x,y,half,rings){
  const [l,r,u,d,lo,ro]=extent(t,x,y),h=t.h/2,bare=(X,Y,gap)=>!rings.some(q=>Math.abs(q[1]-X)<half+gap&&Math.abs(q[2]-y-Y)<h+gap),/* under and over it may stand off to one side, with its arrow still on the thing */slip=Y=>{const l=[0,-.35,.35,-.7,.7].map(k=>clamp(x+k*half,pads._l+half+4,Math.max(pads._l+half+4,W-pads._r-half-4)));return[l.find(X=>bare(X,Y,17))??l.find(X=>bare(X,Y,11))??l[0],Y]},
   at={r:[x+Math.min(r,150)+15+half,r>150?0:ro],l:[x-Math.min(l,150)-15-half,l>150?0:lo],d:slip(Math.min(d,150)+13+h),u:slip(-Math.min(u,150)-13-h)},room=k=>{const [X,Y]=at[k];return X+half<W-pads._r-3&&X-half>pads._l+3&&y+Y+h<H-pads._b-3&&y+Y-h>pads.roof+3},free=(k,gap)=>bare(...at[k],gap);
  if(!at[t.on]||!room(t.on)||!free(t.on,9)){const all=[...(typeof t.side==='function'&&t.side()==='l'?'lr':'rl'),'d','u'].filter(room);t.on=all.find(k=>free(k,17))||all.find(k=>free(k,11))||all[0]||''}
  for(const [k,c] of [['r','to-l'],['l','to-r'],['d','to-u'],['u','to-d']])t.el.classList.toggle(c,t.on===k);if(t.on==='d'||t.on==='u')t.el.style.setProperty('--tip',clamp(x-at[t.on][0],12-half,half-12).toFixed(1)+'px');return at[t.on]||null}
 function layTags(){
  let i=0;const n=labels.size,seenNow=[];turnTag++;for(const t of labels){if(t.el.hidden)continue;spot(t);const d=P.distanceTo(cam.position);
   if((i++-turnTag)%Math.max(8,n)===0&&!t.top){ray.set(cam.position,P.clone().sub(cam.position).normalize());ray.far=d-.06;const h=ray.intersectObject(world,true).find(q=>q.object.layers.isEnabled(0)&&!q.object.userData.shell&&shownUp(q.object)&&nameOf(q.object)!==t.own);t.el.classList.toggle('behind',!!h)}
   P.project(cam);const x=(P.x+1)/2*W,y=(1-P.y)/2*H,on=P.z<1&&x>pads._l-6&&x<W-pads._r*.3+4&&y>0&&y<H-pads._b+4;t.el.style.visibility=on?'':'hidden';if(on)seenNow.push([t,x,y])}
  // Lay them out from the bottom up. One that would cover another moves above it, on a longer stem.
  seenNow.sort((p,q)=>!!q[0].side-!!p[0].side||q[2]-p[2]);const put=[],rings=seenNow.filter(q=>q[0].bare);let still=true,z=seenNow.length;
  for(const [t,x,y] of seenNow){const on=t.top||t.bare?99:z--;if(t.z!==on)t.el.style.zIndex=t.z=on;   // the stem of a higher one passes behind the words of a lower one
   if(t.bare){t.el.style.transform=`translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;continue}if(!t.w){t.w=t.el.lastChild.offsetWidth+10;t.h=t.el.lastChild.offsetHeight+5}
   const half=t.w/2,place=t.side?sideOf(t,x,y,half-5,rings):null;if(place){const [by,low]=place;put.push({x:by,half,b:y+low+t.h/2,h:t.h});t.up=low+t.h/2-2;t.at=t.at===undefined||calm.matches?by-x:t.at+(by-x-t.at)*.3;if(Math.abs(by-x-t.at)>.6)still=false;t.el.style.transform=`translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;t.el.style.setProperty('--dx',t.at.toFixed(1)+'px');t.el.style.setProperty('--dy',t.up.toFixed(1)+'px');continue}
   let dy=t.dy;if(t.clear||t.side){const f=extent(t,x,y);if(f[2]+f[3]<260&&f[0]+f[1]<440)dy=-clamp(f[2]+11,34,150)}
   const cx=clamp(x+t.dx,pads._l+half+4,Math.max(pads._l+half+4,W-half-4));let b=Math.max(y+dy,pads.roof+t.h+4);if(!t.top&&b>y-5&&b-t.h<y+5)b=y+14+t.h;/* no room above, so it goes below its point */for(let k=0,hit=true;hit&&k<9;k++){hit=false;for(const q of put)if(Math.abs(cx-q.x)<half+q.half&&b>q.b-q.h&&b-t.h<q.b){b=q.b-q.h-1;hit=true}}put.push({x:cx,half,b,h:t.h});
   const up=b-y;if(t.up===undefined||calm.matches)t.up=up;else{t.up+=(up-t.up)*.22;if(Math.abs(up-t.up)>.6)still=false}
   t.el.style.transform=`translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;t.el.style.setProperty('--dx',(cx-x).toFixed(1)+'px');t.el.style.setProperty('--dy',t.up.toFixed(1)+'px')}
  if(!still)wake(120)}

 /* ---------- pointing ---------- */
 const shownUp=x=>{while(x&&x!==scene){if(!x.visible)return false;x=x.parent}return true},ndc=new T.Vector2();
 /** Everything on show right now. Hidden tools and machines are left out before the slow test, not after it. */
 const onShow=()=>{const list=[];(function walk(o){if(!o.visible)return;if(o.isMesh)list.push(o);for(const q of o.children)walk(q)})(world);return list};
 function hit(e){const r=canvas.getBoundingClientRect();ndc.set((e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2);ray.setFromCamera(ndc,cam);ray.far=Infinity;ray.near=0;
  let solid=null,clear=null;const all=[];
  for(const h of ray.intersectObjects(onShow(),false)){const m=h.object;if(m.userData.shell||m.userData.ghost||!shownUp(m))continue;const n=nameOf(m),q={name:n,point:h.point,object:m,normal:h.face?.normal,all};if(n&&!all.includes(n))all.push(n);if(m.layers.isEnabled(0)){if(!solid)solid=q}else if(!clear)clear=q}
  return solid?.name?solid:clear||solid}
 const ptr=new Map;let grab=null,over=null,overAt=0,idle=0;const downs=[];
 function toGround(e){const r=canvas.getBoundingClientRect();return[(e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2]}
 canvas.addEventListener('pointerdown',e=>{
  canvas.focus({preventScroll:true});ptr.set(e.pointerId,[e.clientX,e.clientY]);try{canvas.setPointerCapture(e.pointerId)}catch{}
  if(ptr.size>1){grab={kind:'pinch',...two()};return}
  const h=hit(e);for(const f of downs){const g=f(h,e);if(g){grab={kind:'hand',hand:g,x:e.clientX,y:e.clientY};flight?.done(false);canvas.classList.add('holding');wake();return}}
  grab={kind:e.button===2||e.shiftKey?'slide':'turn',x:e.clientX,y:e.clientY,x0:e.clientX,y0:e.clientY,t:e.timeStamp,moved:false,h};spin.yaw=spin.pitch=0;wake()});
 const two=()=>{const [a,b]=[...ptr.values()];return{d:Math.hypot(a[0]-b[0],a[1]-b[1]),mx:(a[0]+b[0])/2,my:(a[1]+b[1])/2}};
 function slide(dx,dy){const k=at.dist*2*Math.tan(cam.fov*RAD/2)/H,y=want.yaw*RAD,p=want.pitch*RAD;want.x-=(Math.cos(y)*dx+Math.sin(y)*Math.sin(p)*dy)*k;want.z+=(Math.sin(y)*dx-Math.cos(y)*Math.sin(p)*dy)*k;want.y=Math.max(0,want.y+Math.cos(p)*dy*k)}
 function zoomBy(f,p){const d=clamp(want.dist*f,limits.near,limits.far),k=1-d/want.dist;if(p&&k){// Move toward what the pointer is on.
   const t=Math.tan(cam.fov*RAD/2)*want.dist,off=cam.view?.enabled?[cam.view.offsetX/W*2,-cam.view.offsetY/H*2]:[0,0],x=(p[0]+off[0])*t*cam.aspect*k,y=(p[1]+off[1])*t*k,a=want.yaw*RAD,b=want.pitch*RAD;want.x+=Math.cos(a)*x-Math.sin(a)*Math.sin(b)*y;want.z+=-Math.sin(a)*x-Math.cos(a)*Math.sin(b)*y;want.y=Math.max(0,want.y+Math.cos(b)*y)}want.dist=d;wake()}
 canvas.addEventListener('pointermove',e=>{
  if(!ptr.has(e.pointerId)){hover(e);return}const p=ptr.get(e.pointerId),dx=e.clientX-p[0],dy=e.clientY-p[1];ptr.set(e.pointerId,[e.clientX,e.clientY]);if(!grab)return;
  if(grab.kind==='pinch'&&ptr.size>1){const q=two();flight?.done(false);zoomBy(grab.d/Math.max(1,q.d));slide(q.mx-grab.mx,q.my-grab.my);Object.assign(grab,q);wake();return}
  if(grab.kind==='hand'){grab.hand.move?.(e,e.clientX-grab.x,e.clientY-grab.y);shadeNow=true;wake();return}
  if(!grab.moved&&Math.hypot(e.clientX-grab.x0,e.clientY-grab.y0)<5)return;if(!grab.moved){grab.moved=true;flight?.done(false);canvas.classList.add('turning')}
  if(grab.kind==='slide')slide(dx,dy);else{const k=.32*Math.min(1,900/Math.max(500,W));want.yaw-=dx*k;want.pitch=clamp(want.pitch+dy*k,limits.low,limits.high);const s=Math.max(8,e.timeStamp-grab.t)/1000;spin.yaw=mix(spin.yaw,-dx*k/s,.5);spin.pitch=mix(spin.pitch,dy*k/s,.5);grab.t=e.timeStamp}
  idle=0;wake()});
 function up(e){
  if(!ptr.has(e.pointerId))return;ptr.delete(e.pointerId);canvas.classList.remove('turning','holding');
  if(grab?.kind==='hand')grab.hand.up?.(e);else if(grab?.kind!=='pinch'&&grab&&!grab.moved&&e.type==='pointerup'){const own=named(e),h=own?{...grab.h,name:own,all:[own,...(grab.h?.all||[]).filter(n=>n!==own)]}:grab.h;if(e.timeStamp-lastTap<330&&h?.name){fly({part:h.name,home:false});lastTap=0}else{lastTap=e.timeStamp;emit('pick',h?.name||null,h,e)}}
  else if(grab&&e.timeStamp-grab.t>70)spin.yaw=spin.pitch=0;
  if(calm.matches)spin.yaw=spin.pitch=0;grab=null;emit('view');wake(600)}
 /** The part whose label is under the finger. Labels let the pointer through, so the machine can be turned from there too, and a tap on a name is a tap on its part. */
 function named(e){for(const t of labels){if(typeof t.own!=='string'||t.bare||t.el.style.visibility==='hidden'||t.el.localName==='button')continue;const r=t.el.lastChild.getBoundingClientRect();if(r.width&&e.clientX>r.left-3&&e.clientX<r.right+3&&e.clientY>r.top-3&&e.clientY<r.bottom+3)return t.own}return null}
 let lastTap=0;canvas.addEventListener('pointerup',up);canvas.addEventListener('pointercancel',up);canvas.addEventListener('contextmenu',e=>e.preventDefault());
 function hover(e){if(e.pointerType==='touch')return;const n=performance.now();if(n-overAt<55||flight)return;overAt=n;const h=hit(e),name=h?.name||null;if(name!==over){over=name;const ok=o.canPoint?o.canPoint(name):name;canvas.classList.toggle('can',!!ok);if(o.outline!==false)mark('hover',ok?[name]:[]);emit('hover',name,h)}}
 canvas.addEventListener('pointerleave',()=>{if(over){over=null;mark('hover',[]);canvas.classList.remove('can');emit('hover',null)}});
 canvas.addEventListener('wheel',e=>{if(o.wheel===false||o.wheel==='focus'&&document.activeElement!==canvas&&!e.ctrlKey)return;e.preventDefault();flight?.done(false);zoomBy(Math.exp(clamp(e.deltaY*(e.deltaMode?18:1),-160,160)*.0016),toGround(e))},{passive:false});
 canvas.addEventListener('keydown',e=>{const k=e.key.toLowerCase(),s=e.shiftKey?40:0,f={arrowleft:()=>s?slide(s,0):want.yaw-=12,arrowright:()=>s?slide(-s,0):want.yaw+=12,arrowup:()=>s?slide(0,s):want.pitch=clamp(want.pitch+8,limits.low,limits.high),arrowdown:()=>s?slide(0,-s):want.pitch=clamp(want.pitch-8,limits.low,limits.high),'+':()=>zoomBy(.84),'=':()=>zoomBy(.84),'-':()=>zoomBy(1.19),_:()=>zoomBy(1.19),home:()=>fly(home),0:()=>fly(home)}[k];if(!f||e.ctrlKey||e.metaKey||e.altKey)return;e.preventDefault();flight?.done(false);f();wake(700)});

 /* ---------- size, sight and leaving ---------- */
 function size(){const r=host.getBoundingClientRect();if(W>1&&(r.width<1||r.height<1))return;/* hidden, or on its way to paper */const was=W>1&&back();W=Math.max(1,Math.round(r.width));H=Math.max(1,Math.round(r.height));if(was)keep(was);if(!FULLQ)pace.fit(steps());cam.aspect=W/H;if(sized)due=true;else{sized=true;take();apply()}wake(300)}
 let sized=false;   // only the very first size is taken at once. Every later one waits for the start of the next frame, because a new size empties the picture
 const ro=new ResizeObserver(size);ro.observe(host);let near=true;const io=new IntersectionObserver(s=>{near=s[s.length-1].isIntersecting;seen=near&&!document.hidden;last=0;if(seen)wake();else if(!document.hidden)endAll()});io.observe(host);const vis=()=>{seen=near&&!document.hidden;last=0;if(seen)wake()};document.addEventListener('visibilitychange',vis);
 /* The window went to another screen, or the page was zoomed: the dots have another size, and the page may not have. turn() looks at that in every frame. This only wakes a picture that stands still. */
 let dots=devicePixelRatio,media=null;const other=()=>{media?.removeEventListener?.('change',other);media=matchMedia(`(resolution:${devicePixelRatio}dppx)`);media.addEventListener?.('change',other);wake()};other();
 /** A browser may take the chip away (a driver that restarts, a phone with too many pages open) and give it back empty. Three.js sends its own things again. What was only ever drawn on the chip is let go at once, while deleting it costs nothing, and drawn anew afterwards. */
 let gap=null;const sorry=document.createElement('p');sorry.className='rig-gone';sorry.setAttribute('role','status');
 canvas.addEventListener('webglcontextlost',e=>{if(dead)return;e.preventDefault();gone=true;canvas.style.opacity=0;/* a dead canvas is white in some browsers */cancelAnimationFrame(raf);raf=0;fences.length=0;around?.dispose();around=scene.environment=null;key.shadow.map?.dispose();key.shadow.map=null;mir?.dispose();post?.again();emit('lost');
  clearTimeout(gap);gap=setTimeout(()=>{if(!gone||dead)return;left=true;endAll();if(o.quiet)return;/* beside the panel, where the machine stood */for(const k of ['left','right','top','bottom'])sorry.style.setProperty('padding-'+k,(pads[k]||0)+24+'px');canvas.after(sorry);sorry.textContent=say('The 3D picture stopped. Reload the page to get it back.')},3000)});
 canvas.addEventListener('webglcontextrestored',()=>{if(dead)return;gone=left=false;canvas.style.opacity='';clearTimeout(gap);sorry.remove();ready=level<0;warming=false;last=0;shadeNow=true;pace.start();apply();wake(600);emit('back')});
 /** Fit the light and the floor to what is on the stage. Call it after adding things. */
 function settleIn(){
  const b=boxOfAll();if(b.isEmpty())return;const c=b.getCenter(V()),s=b.getSize(V()),r=Math.max(1,s.length()/2);span=r;reach=clamp(r*.16,.12,1.2);
  key.target.position.copy(c);key.position.copy(c).add(V(look.key[2],look.key[3],look.key[4]).normalize().multiplyScalar(r*3.2));rim.target.position.copy(c);rim.position.copy(c).add(V(look.rim[2],look.rim[3],look.rim[4]).normalize().multiplyScalar(r*3));
  const q=key.shadow.camera;q.left=q.bottom=-r*1.12;q.right=q.top=r*1.12;q.near=r*.6;q.far=r*6;q.updateProjectionMatrix();key.shadow.normalBias=r*.006;key.shadow.map?.dispose();key.shadow.map=null;
  if(floor){const R=Math.max(18,r*7);floor.mesh.scale.setScalar(R);floor.mesh.position.set(c.x,0,c.z);floor.u.R.value=R;floor.u.hub.value.set(c.x,c.z)}limits.far=look.far||Math.max(limits.far,r*7);shadeNow=true;wake()}
 function boxOfAll(){const b=new T.Box3(),t=new T.Box3();world.updateMatrixWorld(true);world.traverse(m=>{if(m.isMesh&&m.geometry&&!m.userData.shell&&!m.userData.loose){if(!m.geometry.boundingBox)m.geometry.computeBoundingBox();if(m.isInstancedMesh){m.computeBoundingBox();t.copy(m.boundingBox)}else t.copy(m.geometry.boundingBox);b.union(t.applyMatrix4(m.matrixWorld))}});return b}
 /** Change the light, the sky and the floor while the stage is open: a name from LOOKS, or your own settings laid over the studio. */
 function light(next){
  for(const k in look)delete look[k];Object.assign(look,LOOKS.studio,typeof next==='string'?LOOKS[next]:next);renderer.toneMappingExposure=look.exposure;
  for(const [l,v] of [[key,look.key],[rim,look.rim]]){l.color.set(v[0]);l.intensity=v[1]}key.shadow.intensity=look.shade??1;hemi.color.set(look.hemi[0]);hemi.groundColor.set(look.hemi[1]);hemi.intensity=look.hemi[2];
  dome.userData.look(look);if(floor){floor.mesh.visible=!!look.floor;if(look.floor)floor.mat.color.set(look.floor);floor.u.edge.value.set(look.haze)}
  SUN=lamp(look.key);SKY=lamp(look.rim);for(const p of cheap.values())p.needsUpdate=true;
  around?.dispose();around=scene.environment=null;settleIn();wake()}
 /** Things around the machine. They are drawn and lit, but they can never be pointed at, never block a tap and never count when a view is framed. */
 function scenery(g){if(set)scene.remove(set);set=g||null;if(g)scene.add(g);shadeNow=true;wake();return g}
 size();

 const rig={host,canvas,/** Kept once the first picture is on the page. */ shown,renderer,scene,world,cam,look,tags,limits,downs,home,THREE:T,floor,key,rim,
  light,scenery,get setting(){return set},get clear(){return clear.size},dome,add(x,...more){world.add(x);for(const m of more)world.add(m);settleIn();return x},remove(x){world.remove(x);shadeNow=true;wake()},settle:settleIn,
  part,parts,nameOf,boxOf,middle,hit,fly,solve,go,wake,mark,glass,show,apart,tag,emit,zoom:f=>zoomBy(f),
  turn(y,p=0){flight?.done(false);want.yaw+=y;want.pitch=clamp(want.pitch+p,limits.low,limits.high);wake(700)},
  jump(v){const to=solve(v);Object.assign(at,to);Object.assign(want,to);Object.assign(home,to);place();wake(300)},
  on(k,f){(ears[k]||(ears[k]=[])).push(f);return()=>{ears[k]=ears[k].filter(g=>g!==f)}},tick(f){ticks.add(f);wake();return()=>ticks.delete(f)},
  pad(p,hold){const was=back();Object.assign(pads,p);if(hold)keep(was);wake(900)},sees,/** Take the size of the room now, for somebody who has just changed it and cannot wait for the browser to say so. */ measure(){if(!dead)size()},shade(){shadeNow=true;wake()},
  /** Where the camera is now, or with view(true) where it is headed. fly() and jump() take it back just as it was. */
  view:there=>({...(there&&flight?flight.to:at),exact:true}),get flying(){return!!flight},get swift(){return swift},set swift(v){swift=!!v;if(swift)endAll()},get level(){return level},set level(v){if(FULLQ)level=v;else{pace.go(v);due=false;take()}apply();wake()},get time(){return time},get calm(){return calm.matches},get paused(){return paused},
  pause(v=!paused){paused=v;wake();return paused},stop(){for(const j of [...jobs])j.stop();flight?.done(false)},
  /** One finished frame, for a picture while ?rigq=-2 draws nothing. */
  frame(q=1,sharp=0){if(due){due=false;take()}const was=level,wr=ratio;level=q;if(sharp)ratio=sharp;apply();for(const k of ['left','right','top','bottom'])pads['_'+k[0]]=pads[k];slip=1;place();emit('frame',1,time);shadeNow=true;draw();gl.finish();layTags();level=was;ratio=wr},
  size:()=>[W,H],stats(){let n=0,t=0;for(const root of [world,set])root?.traverseVisible(m=>{if(m.isMesh){n++;const g=m.geometry;t+=(g.index?g.index.count:g.attributes.position.count)/3*(m.isInstancedMesh?m.count:1)}});return{meshes:n,triangles:Math.round(t),level,ratio}},
  close(){if(dead&&!canvas.isConnected)return;emit('close');dead=true;cancelAnimationFrame(raf);ro.disconnect();io.disconnect();document.removeEventListener('visibilitychange',vis);media?.removeEventListener?.('change',other);clearTimeout(gap);sorry.remove();post?.dispose();mir?.dispose();around?.dispose();key.shadow.map?.dispose();renderer.dispose();
   /* Give the chip back now. The shared materials still know this stage, so the browser would keep its picture memory, and it only allows sixteen of these before it takes the oldest away. */
   if(!gone)renderer.forceContextLoss();canvas.remove();tags.remove()}};
 return rig};
Object.assign(Rig,{LOOKS,ease,settle,mix,clamp,calm:()=>calm.matches});
})();
