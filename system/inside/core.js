/* Step inside, part 1: the picture, the light and the page around Rig.walk. Nothing in here knows what a building is. One plugs in like this:

   Inside.add('data',{
     name:'data center', start:'front', into:'lobby',            the first stop, and the stop you are walked to on the way in
     from:{at:[x,z],look:[x,y,z],y:0},                           where the walk in begins, some way back, so the building is seen first. Without it: at the first stop
     why:d=>'',                                                  a reason this design has no inside to visit, or ''
     door:d=>({x,y,z,yaw,tilt,dist}),                            where the camera of the view from above ends its drop, in that view's own feet
     world:(d,o,act,st)=>place,                                  the place for Rig.walk (see system/inside/data.world.js). words:{things:{id:{title,text,read}}} go on the card
     sees:{hall:['hall','control','lobby:hall']},                the zones drawn from each room. 'lobby:hall' is drawn only while the door named hall is open. 'walls' and the doors come along by themselves
     zones:{hall:{key:(d,o,st)=>'',make(z,d,o,st){}}},           a zone is built again only when its key changes
     act:(id,N)=>'',                                             a thing was used. Change N.st, or the design with N.design({wrap:true}). Return text only to replace the card's words
     meters:(N,eye,room)=>[['Air here','62°F','cold']],
     light:(N,room)=>({...}),                                    changes to LIGHT.in or LIGHT.out below
     bar:(N,eye,room)=>({label,value,unit,min,max,marks:[[45,'Limit']],tone,say}),   a reading drawn as a bar, or null
     loud:(N,eye,room)=>dBA,
     tick:(N,dt,time)=>{} });                                    return true while something is still moving

   Inside.open('data','cold') enters and stands you at a stop. Inside.go('cut to a stop'), Inside.shut() leaves. The page address #data?inside=cold does the same.
   In make(z,…) z.k is Rig.kit in feet, with corners cut once and small sets of copies joined (Inside.kit(group) gives the same for a group of your own), z.lamp() adds a light, z.sign() prints text, z.live(f) runs again when numbers change, z.tick(f) runs every frame,
   A mesh on layer 1 is fine detail only the eye sees; on layer 2 it is a sparkle, seen in the floor but not counted as light.
   z.hot(id,mesh) outlines a mesh while its thing is in reach. Everything still is joined by material when make returns, so keep the number of materials low. */
(function(){
'use strict';
const T=typeof THREE==='undefined'?null:THREE,Rig=window.Rig||(window.Rig={}),PI=Math.PI,clamp=(v,a,b)=>v<a?a:v>b?b:v,mix=(a,b,t)=>a+(b-a)*t,smooth=t=>t*t*(3-2*t);
const calm=matchMedia('(prefers-reduced-motion:reduce)'),small=matchMedia('(max-width:56.1875em)'),ASKED=new URLSearchParams(location.search).get('rigq'),FULLQ=ASKED!==null;   // ?rigq=3 holds the best picture, ?rigq=-1 the plainest. ?rigq=-2 draws nothing until Inside.frame(level) asks for one finished picture, for tests and screenshots
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const DEFS={};let N=null,gl=null,box=null,raf=0,last=0,time=0,back=null,opener=null;

/* ================================================================ light ================================================================ */
const LIGHT={
 in:{dir:[.2,1,.13],key:['#f3f8ff',1.25],hemi:['#e8f0f6','#6d757b',.28],env:.95,exposure:1.02,haze:null,lamp:1,reach:24},
 out:{dir:[-.5,.74,.62],key:['#ffe6bd',4.3],hemi:['#b4d4f6','#8a8068',.3],env:.6,exposure:.82,haze:['#a9c4e2',600,6400],lamp:0,reach:64},
 night:{dir:[.46,.7,-.5],key:['#a9c2ee',.5],hemi:['#4a628e','#2a2b2c',.62],env:.45,exposure:1.6,haze:['#17202e',260,4600],lamp:1,reach:64}};
const SKY=`uniform sampler2D n;uniform vec3 sun,moon;uniform float dark;varying vec3 d;
 float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
 float fb(vec2 p){float v=0.,a=.54;mat2 r=mat2(1.6,1.2,-1.2,1.6);for(int i=0;i<4;i++){v+=a*texture2D(n,p).b;p=r*p+.31;a*=.46;}return v;}
 void main(){vec3 v=normalize(d);float y=max(v.y,0.),s=max(dot(v,sun),0.);
 vec3 c=mix(vec3(.63,.77,.93),vec3(.17,.41,.84),smoothstep(0.,.2,y));c=mix(c,vec3(.024,.11,.41),smoothstep(.08,.85,y));c+=vec3(1.,.86,.64)*(pow(s,1800.)*26.+pow(s,60.)*.2+pow(s,7.)*.08);
 // Clouds lie on a flat sheet far overhead, so they crowd together toward the horizon. The side toward the sun is brighter.
 vec2 p=v.xz/(y+.1)*.15;p+=.1*vec2(texture2D(n,p*.4).b,texture2D(n,p*.4+.43).b);float q=fb(p),q2=fb(p+normalize(sun.xz)*.05),o=smoothstep(.54,.69,q)*smoothstep(.01,.1,v.y),thin=smoothstep(.45,.75,texture2D(n,vec2(p.x*.35+p.y*.2,p.y*1.5-p.x*.3)*.7).b)*smoothstep(.12,.45,v.y);
 c=mix(c,vec3(.95,.97,1.),thin*.22);c=mix(c,mix(vec3(.52,.6,.72),vec3(1.32,1.27,1.19),clamp(.55+(q-q2)*6.,0.,1.)),o*.92);
 if(dark>0.){vec3 k=mix(vec3(.05,.075,.13),vec3(.008,.015,.04),pow(y,.42));vec2 t=vec2(atan(v.z,v.x)*58.,asin(clamp(v.y,-1.,1.))*62.),i=floor(t),f=fract(t)-.5;float r=h(i);
  k+=vec3(.92,.95,1.)*step(.9,r)*smoothstep(.15,.0,length(f+(vec2(h(i+3.),h(i+7.))-.5)*.6))*(.15+1.5*pow(h(i+11.),4.))*smoothstep(.02,.25,v.y)*(1.-o);
  // The lights of the town warm the sky low on one side.
  float town=pow(max(dot(normalize(v.xz+1e-4),vec2(-.55,.835)),0.),3.);k=mix(k,vec3(.06,.075,.11),o*.55);k+=vec3(.34,.2,.1)*exp(-y*8.5)*(.16+town*.84)*(1.+o*.8);
  float m=max(dot(v,moon),0.);k+=vec3(.95,.96,1.)*(smoothstep(.99955,.9997,m)*1.5+pow(m,300.)*.12)*(1.-o*.7);c=mix(c,k,dark);}
 if(v.y<0.)c=mix(c,mix(vec3(.42,.39,.32),vec3(.03,.03,.033),dark),smoothstep(0.,-.03,v.y));gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`;
/* The floors read this to mirror the room. See parts.js. */
const MIR={mir:{value:null},mirM:{value:null},mirK:{value:0},mirY:{value:0}};

function makeGL(){
 if(gl)return gl;if(!T||!Rig.skin||!Rig.form||!Rig.finish||!Rig.pace||!Rig.walk)return null;
 let R;try{R=new T.WebGLRenderer({antialias:!Rig.able,powerPreference:'high-performance'})}catch{return null}
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(62,1,.14,6000),post=Rig.finish(R),canvas=R.domElement;cam.rotation.order='YXZ';cam.layers.enable(1);cam.layers.enable(2);canvas.className='in-canvas';canvas.setAttribute('aria-hidden','true');
 R.toneMapping=T.ACESFilmicToneMapping;R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;R.shadowMap.autoUpdate=false;
 const sun=new T.DirectionalLight('#fff',1);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.0005;sun.shadow.normalBias=.03;sun.shadow.radius=2.6;
 const hemi=new T.HemisphereLight('#fff','#777',.3),lamps=[0,1,2].map(()=>{const l=new T.PointLight('#fff',0,26,2);scene.add(l);return{l,lamp:null,k:0}});
 scene.add(sun,sun.target,hemi);scene.fog=new T.Fog('#c9d9e4',1e5,2e5);
 const sky=new T.Mesh(new T.SphereGeometry(1,32,20),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,depthTest:false,uniforms:{n:{value:Rig.noise()[0]},dark:{value:0},sun:{value:new T.Vector3(...LIGHT.out.dir).normalize()},moon:{value:new T.Vector3(...LIGHT.night.dir).normalize()}},fragmentShader:SKY,
  vertexShader:'varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position*50.,1.);gl_Position=p.xyww;}'}));sky.frustumCulled=false;sky.renderOrder=-10;scene.add(sky);
 // A plain bright room, for the first look and for lighting the pictures the rooms take of themselves.
 const s=new T.Scene();s.background=new T.Color('#30363b');for(const [c,i,x,y,z,w,h] of [['#f6faff',5,0,6,0,3,16],['#f6faff',5,-5,6,0,1.6,16],['#f6faff',5,5,6,0,1.6,16],['#cdd8e0',1,-9,1,0,12,7],['#cdd8e0',1,9,1,0,12,7],['#cdd8e0',1,0,1,-9,12,7],['#cdd8e0',1,0,1,9,12,7],['#8a9196',.5,0,-5,0,18,18]]){const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:new T.Color(c).multiplyScalar(i),side:T.DoubleSide}));m.position.set(x,y,z);m.lookAt(0,0,0);s.add(m)}
 // One softener for all of these pictures. With a new one each time its shaders would be built again in every room.
 const soft=new T.PMREMGenerator(R);
 const bright=()=>{if(!Rig.able)return null;// As large as the pictures the rooms take of themselves. The size is written into every shader, so with another one each of them would be built twice.
  const c=new T.WebGLCubeRenderTarget(96,{type:T.HalfFloatType}),q=new T.CubeCamera(.1,100,c);q.update(R,s);const t=soft.fromCubemap(c.texture).texture;c.dispose();return t},plain=scene.environment=bright();
 const mirror=Rig.able?new T.WebGLRenderTarget(16,16,{type:T.HalfFloatType,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter}):null;MIR.mirM.value=new T.Matrix4();
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();cancelAnimationFrame(raf);raf=0;fences.length=0;gone=true;canvas.style.opacity=0;/* a dead canvas is white in some browsers */clearTimeout(gap);gap=setTimeout(()=>{if(gone&&N)note('The 3D picture stopped. Reload the page to get it back.','bad')},3000);gl.plain?.dispose();sun.shadow.map?.dispose();sun.shadow.map=null;mirror?.dispose();post?.again();if(N){for(const v of N.envs.values())v.dispose();N.envs.clear()}});
 // Three.js sends its own things again. What was only ever drawn on the chip, the reflections above all, is let go while it is lost and then drawn anew.
 canvas.addEventListener('webglcontextrestored',()=>{gone=false;canvas.style.opacity='';clearTimeout(gap);if(N)note('');gl.plain=gl.scene.environment=bright();if(N){wear(N.room);fit();N.shade=true;last=0;wake()}});
 const x=R.getContext(),chip=(()=>{try{const e=x.getExtension('WEBGL_debug_renderer_info');return e?String(x.getParameter(e.UNMASKED_RENDERER_WEBGL)):''}catch{return''}})()
 // How good the picture may be: the rules every page shares, rig/pace.js. A strong chip gets no extra sharpness here, because a room fills the whole picture.
  ,steps=(W=1,H=1)=>{const l=Rig.pace.ladder({dots:devicePixelRatio,area:W*H,chip,plain:!Rig.able}),n=l.rungs.findIndex(q=>q[1]<=1);return{...l,rungs:l.rungs.slice(n),top:Math.max(0,l.top-n)}},pace=Rig.pace(steps(),{hold:FULLQ});
 return gl={R,soft,scene,cam,post,canvas,sun,hemi,lamps,sky,plain,mirror,glass:(c=>{c.layers.enable(2);return c})(new T.PerspectiveCamera()),W:1,H:1,steps,pace,level:FULLQ?clamp(+ASKED||0,-2,Rig.able?3:-1):pace.at[0],ratio:Math.min(devicePixelRatio||1,2),now:null,mark:{layer:21,ink:new T.MeshBasicMaterial({color:'#ffc857',toneMapped:false,side:T.DoubleSide}),list:[]}}}

const dark=room=>!!(room&&room.out&&N.st.night),envOf=room=>room.id+(dark(room)?' at night':'');
const roomLight=room=>{const b=LIGHT[room&&room.out?dark(room)?'night':'out':'in'],x=N.def.light?N.def.light(N,room)||{}:{};return{...b,...x}};
/** Ease the light toward what this room wants. `now` skips the easing. */
function relight(dt,now){
 const L=roomLight(N.room),g=gl,k=now||calm.matches?1:1-Math.exp(-dt*3.2),c=g.now||(g.now={dir:new T.Vector3(),key:new T.Color(),hs:new T.Color(),hg:new T.Color(),kp:0,hp:0,env:0,ex:1,lamp:0,reach:24});
 const swap=!g.was||!!g.was.out!==!!(N.room&&N.room.out)||g.was.dark!==!!N.st.night;if(swap||now){c.dir.set(...L.dir).normalize();c.reach=L.reach;N.shade=true}
 g.was={out:N.room&&N.room.out,dark:!!N.st.night};g.sky.material.uniforms.dark.value=N.st.night?1:0;const f=swap?1:k;c.key.lerp(tint(L.key[0]),f);c.hs.lerp(tint(L.hemi[0]),f);c.hg.lerp(tint(L.hemi[1]),f);
 c.kp=mix(c.kp,L.key[1],f);c.hp=mix(c.hp,L.hemi[2],f);c.env=mix(c.env,L.env,f);c.ex=mix(c.ex,L.exposure,now?1:1-Math.exp(-dt*2.2));c.lamp=mix(c.lamp,L.lamp,f);
 g.sun.color.copy(c.key);g.sun.intensity=c.kp;g.hemi.color.copy(c.hs);g.hemi.groundColor.copy(c.hg);g.hemi.intensity=c.hp;g.scene.environmentIntensity=c.env;g.R.toneMappingExposure=c.ex;
 FLAT.value=N.room&&N.room.out?(N.st.night?.26:1):.32+.68*(N.st.dim??1);if(L.haze){g.scene.fog.color.set(L.haze[0]);g.scene.fog.near=L.haze[1];g.scene.fog.far=L.haze[2]}else{g.scene.fog.near=1e5;g.scene.fog.far=2e5}
 g.sky.visible=N.shown.has('site')}
const TINT=new Map(),tint=c=>{if(!TINT.has(c))TINT.set(c,new T.Color(c));return TINT.get(c)};
/** Shadows only cover the ground near you, so they stay sharp. Indoors the light hangs just under the ceiling. */
function shade(e){
 const g=gl,c=g.now,h=N.shot,r=h?h.reach:c.reach,out=N.room&&N.room.out;if(!N.shade&&Math.hypot(e.x-N.sx,e.z-N.sz)<r*.12)return;
 N.shade=false;N.sx=e.x;N.sz=e.z;const s=g.sun,q=s.shadow.camera,fx=h?h.look[0]:e.x-Math.sin(e.yaw)*r*.45,fz=h?h.look[2]:e.z-Math.cos(e.yaw)*r*.45,fy=N.walk.body.g,top=out?130:Math.max(3,(N.room.y||0)+(N.room.h||10)-.5-fy),step=r/256;
 s.target.position.set(Math.round(fx/step)*step,fy,Math.round(fz/step)*step);s.position.copy(s.target.position).addScaledVector(c.dir,top/c.dir.y);s.target.updateMatrixWorld();
 q.left=q.bottom=-r;q.right=q.top=r;q.near=.05;q.far=top/c.dir.y+(out?90:14);q.updateProjectionMatrix();g.R.shadowMap.needsUpdate=true}
/** The three nearest lamps are real lights. The rest only glow. */
function nearLamps(dt,e){
 const all=[];for(const z of N.zones.values())if(z.g.visible)for(const l of z.lamps){const d=Math.hypot(l.x-e.x,l.z-e.z)+Math.abs(l.y-e.y)*.3;if(d<44)all.push([d,l])}
 all.sort((a,b)=>a[0]-b[0]);const want=all.slice(0,3).map(q=>q[1]),used=new Set(gl.lamps.map(s=>s.lamp));
 for(const s of gl.lamps){const keep=s.lamp&&want.includes(s.lamp);if(keep)s.k=Math.min(1,s.k+dt*2.4);else{s.k=Math.max(0,s.k-dt*3.4);if(s.k<=0||dt===0){const n=want.find(l=>!used.has(l));used.delete(s.lamp);s.lamp=n||null;if(n)used.add(n);s.k=dt===0?1:0}}
  const l=s.lamp;s.l.intensity=l?l.power*s.k*gl.now.lamp*(l.dim?l.dim():1):0;if(l){s.l.position.set(l.x,l.y,l.z);s.l.color.copy(tint(l.color));s.l.distance=l.far}}}
/** A room takes a picture of itself and is lit by it, so chrome shows the real lamps and a blue wall tints the floor. */
/** The picture is taken one side at a time, so it can be spread over some frames. */
function* looks(room){
 if(!room||N.envs.has(envOf(room))||!Rig.able||gl.level<0)return;const nite=dark(room);const g=gl,c=new T.WebGLCubeRenderTarget(96,{type:T.HalfFloatType}),q=new T.CubeCamera(.3,900,c),b=N.walk.body,x=room.out?b.x:clamp(b.x,(room.box[0]*3+room.box[1])/4,(room.box[0]+room.box[1]*3)/4),z=room.out?b.z:clamp(b.z,(room.box[2]*3+room.box[3])/4,(room.box[2]+room.box[3]*3)/4);
 q.position.set(x,(room.y||0)+Math.min(6.5,(room.h||10)*.6),z);q.coordinateSystem=g.R.coordinateSystem;q.updateCoordinateSystem();q.updateMatrixWorld(true);const n=N,id=envOf(room);
 for(let i=0;i<6;i++){
  const was=[g.scene.environment,g.scene.environmentIntensity,MIR.mirK.value],to=g.R.getRenderTarget();g.scene.environment=g.plain;g.scene.environmentIntensity=nite?.03:room.out?.8:.7;MIR.mirK.value=0;dots&&(dots.visible=false);if(!i)g.R.shadowMap.needsUpdate=true;
  g.R.setRenderTarget(c,i);g.R.render(g.scene,q.children[i]);g.R.setRenderTarget(to);[g.scene.environment,g.scene.environmentIntensity,MIR.mirK.value]=was;dots&&(dots.visible=true);yield;if(N!==n||n.envs.has(id))return c.dispose()}
 const rt=g.soft.fromCubemap(c.texture);c.dispose();N.envs.set(id,rt)}
const look=room=>{for(const side of looks(room));};

const frameEnd=()=>new Promise(requestAnimationFrame);
/** Have the shaders of these groups ready before they are drawn. first: the finishing step as well. */
function order(groups,first){const n=N,g=gl;if(!Rig.able||g.level<0)return Promise.resolve();return SystemFX.ahead(g.R,groups,g.cam,g.scene,{alive:()=>N===n&&!gone,finish:first&&g.post&&(()=>g.post.render(new T.Scene(),g.cam,1.3))})}

/** Light a room with its own picture. */
function wear(room,slowly){if(!room)return;const n=N,v0=n.envs.has(envOf(room)),old=()=>{for(const s of n.stale.splice(0))s.dispose()};
 if(slowly&&!FULLQ&&!v0){const it=looks(room);n.jobs.add(()=>{if(!it.next().done)return true;if(N===n&&n.room===room){wear(room);old()}return false});return}
 look(room);const v=N.envs.get(envOf(room));if(v)gl.scene.environment=v.texture;N.shade=true;if(slowly)old()}

/* ---------- the plain picture, for a machine with no graphics chip: flat paint, no shadows, no mirror ---------- */
const cheap=new Map,FLAT={value:1};let isPlain=false;
/** The light is worked out at the corners of each face instead of at every dot of the picture. */
function easy(q){q.vertexShader=q.vertexShader.replace('#include <common>','#include <common>\nvarying float vL;').replace('#include <begin_vertex>',`#include <begin_vertex>
 vec3 pn=normal;
 #ifdef USE_INSTANCING
 pn=mat3(instanceMatrix)*pn;
 #endif
 pn=normalize(mat3(modelMatrix)*pn);vL=.5+.16*pn.y+.62*max(dot(pn,vec3(.44,.76,.48)),0.)+.26*max(dot(pn,vec3(-.72,.34,-.6)),0.);`);q.uniforms.flatK=FLAT;q.uniforms.litK=this;q.fragmentShader=q.fragmentShader.replace('#include <common>','#include <common>\nvarying float vL;uniform float flatK,litK;').replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.rgb*=mix(vL*flatK,1.,litK);')}
function plain(m){
 let p=cheap.get(m);if(!p){p=new T.MeshBasicMaterial({alphaMap:m.alphaMap,alphaTest:m.alphaTest,transparent:m.transparent,side:m.side,depthWrite:m.depthWrite,vertexColors:m.vertexColors,polygonOffset:m.polygonOffset,polygonOffsetFactor:m.polygonOffsetFactor,polygonOffsetUnits:m.polygonOffsetUnits});p.userData.lit={value:0};p.onBeforeCompile=easy.bind(p.userData.lit);p.customProgramCacheKey=()=>'plain';p.userData.rich=m;cheap.set(m,p);m.addEventListener('dispose',()=>{p.dispose();cheap.delete(m)})}
 const g=m.emissiveIntensity>.05&&m.emissive.r+m.emissive.g+m.emissive.b>.05,map=g&&m.emissiveMap||m.map;if(p.map!==map){p.map=map;p.needsUpdate=true}if(g)p.color.copy(m.emissive).multiplyScalar(Math.min(2,m.emissiveIntensity));else p.color.copy(m.color);p.userData.lit.value=g?1:0;p.opacity=m.opacity;return p}
function repaint(){const on=gl.level===-1;if(!on&&!isPlain)return;isPlain=on;gl.sun.castShadow=!on;gl.scene.traverse(m=>{const q=m.material;if(!m.isMesh||!q||Array.isArray(q))return;if(on){if(q.isMeshStandardMaterial)m.material=plain(q);else if(q.userData.rich)plain(q.userData.rich)}else if(q.userData.rich)m.material=q.userData.rich})}

/* ================================================================ zones ================================================================ */
/** One sheet of paper that all the small prints of a zone share, so a hundred labels are one draw. */
function sheets(size){
 const list=[];
 const make=()=>{const c=document.createElement('canvas');c.width=c.height=size;const g=c.getContext('2d'),t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;const s={c,g,t,x:0,y:0,row:0,items:[],mats:{}};list.push(s);return s};
 return{list,
  add(w,h,draw,mat){w=Math.min(w,size);h=Math.min(h,size);let s=list.find(s=>(s.x+w<=size&&s.y+h<=size)||s.y+s.row+2+h<=size)||make();if(s.x+w>size){s.x=0;s.y+=s.row+2;s.row=0}
   const it={x:s.x,y:s.y,w,h,draw,s};s.x+=w+2;s.row=Math.max(s.row,h);s.items.push(it);
   it.mat=s.mats[mat]||(s.mats[mat]=mat==='glow'?new T.MeshBasicMaterial({map:s.t,color:new T.Color(1.9,1.9,1.9)}):new T.MeshStandardMaterial({map:s.t,roughness:mat==='matte'||mat==='decal'?.9:.42,metalness:0,...(mat==='decal'?{transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-6}:{})}));it.uv=[it.x/size,1-(it.y+h)/size,(it.x+w)/size,1-it.y/size];return it},
  paint(only){for(const s of list){let hit=false;for(const it of s.items)if(!only||it.live){s.g.save();s.g.beginPath();s.g.rect(it.x,it.y,it.w,it.h);s.g.clip();s.g.translate(it.x,it.y);s.g.clearRect(0,0,it.w,it.h);it.draw(s.g,it.w,it.h);s.g.restore();hit=true}if(hit)s.t.needsUpdate=true}},
  drop(){for(const s of list){s.t.dispose();for(const m of Object.values(s.mats))m.dispose()}}}}
/** Words on a canvas. at: 0 left, .5 middle, 1 right. Shrinks to fit `max`. */
function write(g,t,x,y,px,color='#fff',o={}){const f=p=>`${o.weight||700} ${p}px ${o.mono?'ui-monospace,Menlo,Consolas,monospace':'"Segoe UI",system-ui,-apple-system,Roboto,sans-serif'}`;g.font=f(px);const w=g.measureText(t).width;if(o.max&&w>o.max)g.font=f(px*o.max/w);g.fillStyle=color;g.textAlign=['left','center','right'][(o.at||0)*2];g.textBaseline=o.base||'middle';g.fillText(t,x,y)}

/** Rig.kit for whole rooms. Seen from a few feet away a corner cut once looks the same as a rounded one, and a small set of copies is joined with everything else of its material, so a room is a few dozen draws. */
function roomKit(g){
 const up=k=>{const {box,cyl,many,at,part}=k;k.box=(m,w,h,d,x,y,z,o={})=>box(m,w,h,d,x,y,z,{s:1,...o});k.cyl=(m,r,h,x,y,z,o={})=>cyl(m,r,h,x,y,z,{steps:1,...o});k.at=(...a)=>up(at(...a));k.part=(...a)=>up(part(...a));
  k.many=(m,geo,list)=>{const n=(geo.index?geo.index.count:geo.attributes.position.count)/3*list.length;if(n>6000||list.length>500||!list.length)return many(m,geo,list);const d=new T.Object3D();return k.add(Rig.form.merge(list.map(p=>{d.position.set(p[0],p[1],p[2]);d.rotation.set(p[3]||0,p[4]||0,p[5]||0);d.scale.set(p[6]??1,p[7]??p[6]??1,p[8]??p[6]??1);d.updateMatrix();return[geo,d.matrix.clone()]})),m)};return k};
 return up(Rig.kit(g))}

const buildZone=id=>{for(const bit of zoneBits(id));};
/** The same in small bits with a rest between them. make(z,…) of a zone may be a generator that yields where it can rest. rest() gives a promise. */
async function buildSlowly(id,rest){const n=N;let t=performance.now();for(const bit of zoneBits(id))if(performance.now()-t>8){await rest();if(N!==n)return;t=performance.now()}}
function* zoneBits(id){
 const n=N,def=N.def.zones[id],old=N.zones.get(id);if(!def)return;const keyNow=()=>String(def.key?def.key(N.d,N.o,N.st):''),key=keyNow();if(old){if(old.key===key)return;dropZone(old)}
 const g=new T.Group();g.name=id;const z={id,key,g,k:roomKit(g),N,lamps:[],ticks:[],lives:[],hots:{},paper:sheets(def.paper||1024),
  lamp(x,y,q,o={}){const l={x,y,z:q,color:'#f2f7ff',power:46,far:26,...o};z.lamps.push(l);return l},
  tick(f){z.ticks.push(f)},live(f){z.lives.push(f)},hot(id,m){z.hots[id]=m;return m},keep(m){m.userData.keep=true;return m},
  /** A print, w by h feet, centered at x,y,z and facing +z unless turned. draw(g,w,h) paints it. o: rot, px (dots per foot), mat ('glow' for a lit screen, 'decal' for paint on a floor with nothing behind the letters), live (painted again when numbers change), to (a kit). */
  sign(w,h,x,y,q,draw,o={}){const px=o.px||170,it=z.paper.add(Math.ceil(w*px),Math.ceil(h*px),draw,o.mat||'');it.live=o.live;const p=new T.PlaneGeometry(w,h),[a,b,c,d]=it.uv;p.setAttribute('uv',new T.Float32BufferAttribute([a,d,c,d,a,b,c,b],2));const m=new T.Mesh(p,it.mat);m.position.set(x,y,q);if(o.rot)m.rotation.set(...o.rot);m.receiveShadow=true;(o.to?o.to.group:g).add(m);return m}};
 const bits=def.make(z,N.d,N.o,N.st);if(bits&&bits.next)yield* bits;yield;z.paper.paint();yield;
 // Somebody walked in or changed the design in the meantime: this one is not wanted any more.
 if(N!==n||n.zones.has(id)||keyNow()!==key){dropZone(z);if(N===n&&!n.zones.has(id))yield* zoneBits(id);return}
 Rig.fuse(g);g.traverse(m=>{if(m.isMesh&&m.material.transparent)m.castShadow=false});for(const f of z.lives)f(N.d,N.o,N.st);
 N.zones.set(id,z);gl.scene.add(g);g.visible=N.shown.has(id);N.shade=true;for(const [r,l] of Object.entries(N.def.sees))if(l.some(q=>q===id||q.startsWith(id+':'))){for(const q of [r,r+' at night']){const e=N.envs.get(q);if(e){N.stale.push(e);N.envs.delete(q)}}}}
// Shapes that other rooms still use are sent to the graphics side again by themselves.
function dropZone(z){gl.scene.remove(z.g);z.g.traverse(m=>{if(!m.geometry)return;m.geometry.dispose();if(m.isInstancedMesh)m.dispose()});z.paper.drop();if(N&&N.zones.get(z.id)===z)N.zones.delete(z.id)}
/** What a room can see. 'lobby:hall' in the list means the lobby, but only while the door called hall is open. */
const ajar=q=>{const i=q.indexOf(':');if(i<0)return q;const d=N.walk&&N.walk.place.door[q.slice(i+1)];return d&&d.open>0?q.slice(0,i):null};
const roomsOf=id=>(N.def.sees[id]||[id]).map(ajar).filter(Boolean);
/** Show what this room can see. */
function showFrom(room){
 N.shown=new Set(['walls',...roomsOf(room?room.id:N.def.start)]);for(const id of N.shown)buildZone(id);for(const [id,z] of N.zones)z.g.visible=N.shown.has(id);
 for(const q of N.doors.values())q.g.visible=q.rooms.some(r=>N.shown.has(r)||r===(room||{}).id);if(isPlain||gl.level===-1)repaint()}

/* ---------- doors ---------- */
function hangDoors(){
 const P=N.walk.place;for(const q of N.doors.values())if(!P.door[q.id]){gl.scene.remove(q.g);N.doors.delete(q.id)}
 for(const d of P.doors){if(N.doors.has(d.id))continue;const q=Inside.parts.door(d);q.id=d.id;q.g.position.set(d.at[0],d.y,d.at[1]);if(d.along==='z')q.g.rotation.y=PI/2;
  q.rooms=P.rooms.filter(r=>d.at[0]>r.box[0]-1.5&&d.at[0]<r.box[1]+1.5&&d.at[1]>r.box[2]-1.5&&d.at[1]<r.box[3]+1.5).map(r=>r.id);q.was=-1;gl.scene.add(q.g);N.doors.set(d.id,q)}}
function swingDoors(){const P=N.walk.place,b=N.walk.body;let look=false;for(const q of N.doors.values()){const d=P.door[q.id];if(!d||d.open===q.was)continue;if((d.open>0)!==(q.was>0))look=true;if(q.was<=0){const s=d.along==='x'?b.z-d.at[1]:b.x-d.at[0];q.side=s>0?-1:1}q.set(smooth(d.open),q.side||1);q.was=d.open;N.shade=true}if(look&&N.ready)showFrom(N.walk.room||N.room)}

/* ---------- small rings on the things a visitor can use ---------- */
let dots=null;
function ringThings(){
 const list=N.walk.place.things,n=64;
 if(!dots){const q=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(2,2));q.setAttribute('at',new T.InstancedBufferAttribute(new Float32Array(n*4),4));
  dots=new T.Mesh(q,new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{t:Rig.clock,k:{value:1}},vertexShader:'attribute vec4 at;varying vec2 q;varying float a;uniform float t;void main(){vec4 c=viewMatrix*vec4(at.xyz,1.);float d=-c.z;a=at.w*smoothstep(46.,30.,d)*smoothstep(1.2,2.2,d);q=position.xy;c.xyz*=1.-min(.3,.35/max(d,.5));c.xy+=position.xy*(.011*d+.045);gl_Position=projectionMatrix*c;}',
   fragmentShader:'varying vec2 q;varying float a;uniform float t;void main(){float l=length(q),w=fwidth(l),r=.62+.1*sin(t*2.6),e=smoothstep(.13+w,.13-w,abs(l-r)-.02)+smoothstep(.27+w,.27-w,l);float s=smoothstep(1.,.55,l)*.35;gl_FragColor=vec4(mix(vec3(.02,.05,.08),vec3(1.7,1.15,.42),clamp(e,0.,1.)),a*max(clamp(e,0.,1.),s));\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'}));
  dots.frustumCulled=false;dots.renderOrder=8;gl.scene.add(dots)}
 const a=dots.geometry.attributes.at,room=N.room,near=N.walk.near;list.slice(0,n).forEach((g,i)=>{const r=N.roomOf.get(g.id),on=g!==near&&room&&(r===room.id||roomsOf(room.id).includes(r)&&room.out);a.setXYZW(i,...g.at,on?1:0)});dots.geometry.instanceCount=Math.min(n,list.length);a.needsUpdate=true}
function outline(g){const m=gl.mark;for(const q of m.list)q.traverse(x=>x.layers.disable(m.layer));m.list=[];if(!g)return;for(const z of N.zones.values()){const h=z.hots[g.id];if(h){m.list=[h];h.traverse(x=>x.layers.enable(m.layer))}}}

/* ================================================================ the page ================================================================ */
const stage=()=>document.querySelector('.stage');
function makeBox(){
 if(box)return box;box=document.createElement('div');box.className='inside';box.hidden=true;box.setAttribute('role','region');
 box.innerHTML=`<div class="in-free"><div class="in-view"></div><div class="in-marks" aria-hidden="true"></div><div class="in-side"><div class="in-head"><button type="button" class="in-out"><span aria-hidden="true">&#8592;</span> Leave</button><a class="mnDock" href="map.html" data-view="site">Menu</a><p class="in-where"><b></b><span></span></p></div><div class="in-card" role="region" aria-label="What this is" hidden></div></div>
<div class="in-tools" role="group" aria-label="Ways to look"></div><div class="in-note" role="status" hidden></div><div class="in-dip"></div></div><div class="in-cover" aria-live="polite"><p></p></div>`;
 stage().append(box);box.querySelector('.in-out').onclick=()=>shut();
 box.addEventListener('click',e=>{const b=e.target.closest('button');if(!b||!N)return;if(b.classList.contains('in-x')){hideCard();N.walk.focus()}else if(b.dataset.tool){N.def.tools.find(t=>t.id===b.dataset.tool)?.press(N);paintTools();wake()}else if(b.dataset.use){N.walk.use(b.dataset.use)}else if(b.dataset.visit){N.walk.visit(b.dataset.visit)}else if(b.dataset.deeper!==undefined)Inside.read?.(b.dataset.deeper||null)});
 new ResizeObserver(()=>fit(true)).observe($('.in-free'));document.addEventListener('visibilitychange',()=>{last=0;wake()});new IntersectionObserver(l=>{shown=l.at(-1).isIntersecting;last=0;wake()}).observe(box);small.addEventListener('change',behind);
 return box}
const $=s=>box.querySelector(s);
/** later: at the start of the next frame, because a new size empties the picture and the browser would show that. */
function fit(later){if(!gl||!N||box.hidden)return;const w=$('.in-free').clientWidth,h=$('.in-free').clientHeight;if(!w||!h)return;gl.W=w;gl.H=h;gl.cam.aspect=w/h;fine=devicePixelRatio;if(!FULLQ)gl.pace.fit(gl.steps(w,h));if(later===true&&N.ready)due=true;else{due=false;take();setQuality()}wake()}
function setQuality(){const g=gl;repaint();g.R.setPixelRatio(g.ratio);const q=Rig.pace.look(FULLQ?[g.level,1]:[g.level,g.pace.at[1]],g.pace.strong),s=q.shadow;if(g.post){g.post.level=q.level;g.post.samples=q.samples;g.post.crisp=q.crisp}if(g.sun.shadow.mapSize.x!==s){g.sun.shadow.mapSize.set(s,s);g.sun.shadow.map?.dispose();g.sun.shadow.map=null;if(N)N.shade=true}g.R.setSize(g.W,g.H,false)}
/** Stand on the rung the rules have chosen: the mirror in the floor goes with level 3, contact shade with 2, the glow with 1. */
function take(){const [l,k]=FULLQ?[gl.level,1]:gl.pace.at;gl.level=l;gl.ratio=Math.min(devicePixelRatio||1,2)*k}
/** The walk has the whole window, so nothing behind it should take focus. The way out and the way to the menu are at the top left. */
function behind(){const on=!!N;document.documentElement.classList.toggle('in-full',on);const m=document.querySelector('main');for(const e of [...[...document.body.children].filter(e=>!e.contains(box)&&e.tagName!=='SCRIPT'),document.querySelector('.panel')])if(e&&e!==m)e.inert=on}
const paintTools=()=>{const t=$('.in-tools');t.innerHTML=(N.def.show&&window.Deeper?'<button type="button" class="in-ask" data-deeper="">Go deeper</button>':'')+(N.def.tools||[]).filter(q=>!q.when||q.when(N)).map(q=>`<button type="button" data-tool="${q.id}" aria-pressed="${!!q.on(N)}">${esc(typeof q.name==='function'?q.name(N):q.name)}</button>`).join('')};
function card(title,text,read,more=''){
 const c=$('.in-card');c.innerHTML=`<button type="button" class="in-x" aria-label="Close">&times;</button><h2>${esc(title)}</h2><p>${esc(text)}</p>${read?`<p class="in-read"><span>${esc(read[0])}</span><b>${esc(read[1])}</b></p>`:''}${more}`;c.hidden=false;c.scrollTop=0;box.classList.add('reading')}
function hideCard(){$('.in-card').hidden=true;N.card=null;box.classList.remove('reading')}
function paintCard(){
 const c=N.card,w=N.walk.place.words;if(!c||!w)return;if(c.stop){const s=N.walk.place.stop[c.stop];if(s)card(s.name,typeof s.say==='function'?s.say():s.say,null,Inside.deepButtons?Inside.deepButtons(N,c.stop):'');return}
 const t=w.things[c.thing];if(!t)return hideCard();const g=N.walk.place.thing[c.thing],verb=g&&(typeof g.verb==='function'?g.verb():g.verb);card(c.title||t.title,c.text||t.text,t.read,g&&t.again!==false&&verb!==c.first?`<button type="button" class="in-do" data-use="${esc(c.thing)}">${esc(verb)}</button>`:'')}
/** A line of news along the top, for a drill or a warning. */
function note(t,tone=''){const e=$('.in-note');e.hidden=!t;if(t){e.textContent=t;e.dataset.tone=tone}}

/* ---------- time ---------- */
let shown=true;   // false while the menu or the search lies over the walk
function wake(){if(!raf&&N&&N.ready&&!gone&&!document.hidden&&!box.hidden&&shown)raf=requestAnimationFrame(frame)}
let meterT=0,quietT=0,nap=0,drawn=0,due=false,late=false,spent=0,built=0,tock=0,gone=false,gap=0,fine=devicePixelRatio;   // fine: dots for each point of the page. the window may go to another screen, or the page may be zoomed
/** Frames the graphics side has not finished yet. Two at most, so a slow machine lags by a frame, not by a minute. */
const fences=[],caughtUp=()=>{const x=gl.R.getContext();while(fences.length&&x.getSyncParameter(fences[0],x.SYNC_STATUS)!==x.UNSIGNALED)x.deleteSync(fences.shift());return fences.length<2};
/** One frame at a time. While a frame runs raf is -1, so a wake() from inside it never books a second one. */
function frame(now){
 if(!N||!N.ready||gone||document.hidden||box.hidden||!shown){raf=tock=0;return}const free=caughtUp(),waits=fences.length>0;if(tock)gl.pace.screen(now-tock,waits);tock=now;if(waits)late=true;if(!free){raf=requestAnimationFrame(frame);return}
 raf=-1;let rest=false;try{rest=turn(now)}catch(e){raf=0;throw e}raf=0;if(rest){tock=last=0;clearTimeout(nap);nap=setTimeout(wake,240)}else wake()}
/** Everything that happens in one frame. Returns true when nothing moves and the next look can wait. */
function turn(now){
 if(fine!==devicePixelRatio)fit(true);if(due){due=false;take();setQuality()}const t0=performance.now(),paced=last?now-last:0,dt=clamp((paced||16)/1000,.001,.05);last=now;time+=calm.matches?0:dt;Rig.clock.value=time;
 const busy=N.walk.tick(dt);swingDoors();let moving=busy;for(const j of [...N.jobs])if(j(dt)===false)N.jobs.delete(j);else moving=true;
 for(const z of N.zones.values())if(z.g.visible)for(const f of z.ticks)f(calm.matches?0:dt,time);if(N.def.tick&&N.def.tick(N,dt,time))moving=true;
 const me=N.walk.eye,e=N.shot?N.shot.eye(calm.matches?0:dt):me;if(e.moving)moving=true;relight(dt);nearLamps(dt,e);shade(e);meterT-=dt;if(meterT<=0){meterT=.22;paintMeters(me)}
 draw(e);Inside.placeMarks?.();if(gl.level<-1)return false;const x=gl.R.getContext(),f=x.fenceSync(x.SYNC_GPU_COMMANDS_COMPLETE,0);if(f){fences.push(f);x.flush()}const n=gl.R.info.programs.length;if(gl.pace.frame(paced,now,{late,built:n!==built,page:spent}))due=true;late=false;built=n;spent=performance.now()-t0;
 // Still picture, motion turned off: four looks a second are plenty.
 if(calm.matches&&!moving&&!FULLQ){quietT+=dt;return quietT>.6}quietT=0;return false}
/** A bar with marks on it. {label,value,unit,min,max,marks:[[45,'Limit at a home']],tone} */
const barOf=q=>{const x=v=>clamp((v-q.min)/(q.max-q.min)*100,0,100).toFixed(1);return`<span class="in-bar ${q.tone||''}" role="img" aria-label="${esc(`${q.label} ${Math.round(q.value)} ${q.unit}. ${q.marks.map(m=>m[1]+' '+m[0]).join('. ')}`)}"><b>${esc(q.label)} <em>${Math.round(q.value)} ${esc(q.unit)}</em></b><i><u style="width:${x(q.value)}%"></u>${q.marks.map(m=>`<s style="left:${x(m[0])}%"></s>`).join('')}</i><span>${q.marks.map(m=>`<small style="left:${x(m[0])}%"><strong>${m[0]}</strong>${esc(m[1])}</small>`).join('')}</span>${q.say?`<q>${esc(q.say)}</q>`:''}</span>`};
function paintMeters(e){const m=N.def.meters?N.def.meters(N,e,N.room)||[]:[],q=N.def.bar?N.def.bar(N,e,N.room):null,h=m.map(([l,v,t])=>`<i class="${t||''}"><small>${esc(l)}</small> ${esc(v)}</i>`).join('')+(q?barOf(q):'');if(h!==N.mh){N.mh=h;$('.in-where span').innerHTML=h}
 const s=N.def.loud?N.def.loud(N,e,N.room):null;if(s!==null&&window.FrostSound&&Math.abs(s-(N.db||0))>.4){N.db=s;window.FrostSound.heard(s)}}
const pl=T?new T.Plane():null,clip=T?new T.Vector4():null,qq=T?new T.Vector4():null;
function draw(e){
 const g=gl,c=g.cam;c.position.set(e.x,e.y,e.z);c.rotation.set(e.pitch,e.yaw,0);c.fov=e.fov;c.near=N.room&&N.room.out?.35:.14;c.updateProjectionMatrix();c.updateMatrixWorld();if(g.level<-1)return;
 // A building can have everything painted with one material of its own. A heat camera is one.
 if(N.over){const s=g.scene;c.layers.disable(1);c.layers.disable(2);if(dots)dots.visible=false;s.overrideMaterial=N.over;g.R.setRenderTarget(null);g.R.render(s,c);s.overrideMaterial=null;if(dots)dots.visible=true;c.layers.enable(1);c.layers.enable(2);return}
 const b=N.walk.body,flat=!N.shot&&Math.abs(b.g-b.y)<.02&&N.def.shine&&N.def.shine(N,N.room),on=g.level>2&&g.mirror&&flat;MIR.mirK.value=clamp(MIR.mirK.value+(on?.06:-.12),0,1);if(FULLQ)MIR.mirK.value=on?1:0;
 if(MIR.mirK.value>0&&g.level>2&&g.mirror)reflect(b.g);
 const m=g.mark.list.length?[g.mark]:[];g.post?g.post.render(g.scene,c,1.3,m):g.R.render(g.scene,c)}
/** One finished picture, while ?rigq=-2 draws nothing. q is the quality to draw it with, from -1 to 3. The light, the lamps and the room's picture of itself are brought up to date first. */
function still(q=1){
 if(!N||!N.ready)return false;const g=gl,was=g.level,e=()=>N.shot?N.shot.eye(0):N.walk.eye;g.level=clamp(q,-1,3);setQuality();relight(0,true);wear(N.room);relight(0,true);nearLamps(0,e());N.shade=true;shade(e());paintMeters(N.walk.eye);draw(e());g.R.getContext().finish();Inside.placeMarks?.();g.level=was;return true}
/** Draw the room upside down for the shiny floor to show. */
function reflect(y){
 const g=gl,c=g.cam,q=g.glass,w=Math.max(64,Math.round(g.W*g.ratio*.5)),h=Math.max(64,Math.round(g.H*g.ratio*.5));if(g.mirror.width!==w||g.mirror.height!==h)g.mirror.setSize(w,h);
 const f=new T.Vector3(0,0,-1).applyQuaternion(c.quaternion),u=new T.Vector3(0,1,0).applyQuaternion(c.quaternion);f.y*=-1;u.y*=-1;q.position.copy(c.position);q.position.y=2*y-c.position.y;q.up.copy(u);q.lookAt(f.add(q.position));q.updateMatrixWorld();q.projectionMatrix.copy(c.projectionMatrix);const e=q.projectionMatrix.elements;
 MIR.mirM.value.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1).multiply(q.projectionMatrix).multiply(q.matrixWorldInverse);MIR.mirY.value=y;
 pl.set(u.set(0,1,0),-y-.002).applyMatrix4(q.matrixWorldInverse);clip.set(pl.normal.x,pl.normal.y,pl.normal.z,pl.constant);qq.set((Math.sign(clip.x)+e[8])/e[0],(Math.sign(clip.y)+e[9])/e[5],-1,(1+e[10])/e[14]);clip.multiplyScalar(2/clip.dot(qq));e[2]=clip.x;e[6]=clip.y;e[10]=clip.z+1;e[14]=clip.w;q.projectionMatrixInverse.copy(q.projectionMatrix).invert();
 const k=MIR.mirK.value;MIR.mirK.value=0;MIR.mir.value=null;if(dots)dots.visible=false;const col=g.R.getClearColor(new T.Color()),al=g.R.getClearAlpha();g.R.setClearColor(0,0);g.R.setRenderTarget(g.mirror);g.R.clear();g.R.render(g.scene,q);g.R.setRenderTarget(null);g.R.setClearColor(col,al);if(dots)dots.visible=true;MIR.mir.value=g.mirror.texture;MIR.mirK.value=k}

/* ================================================================ in and out ================================================================ */
const app=()=>window.Frostline,design=()=>{const a=app(),n=a.now();return{d:n.d,o:a.O[a.S.at]||{},T:n.T}};
function remake(){
 const w=N.def.world(N.d,N.o,act,N.st);w.words=w.words||{things:{}};N.roomOf=new Map(w.things.map(g=>{const r=N.def.roomOf?N.def.roomOf(g):null;return[g.id,r]}));if(N.walk){N.walk.set(w)}else N.first=w;
 if(N.walk)for(const g of N.walk.place.things)if(!N.roomOf.get(g.id)){const r=Rig.walk.core.roomAt(N.walk.place,(g.stand||[g.at[0],g.at[2]])[0],(g.stand||[g.at[0],g.at[2]])[1],0)||Rig.walk.core.roomAt(N.walk.place,g.at[0],g.at[2],g.at[1]);N.roomOf.set(g.id,r?r.id:null)}}
/** Something was used. */
function act(id){
 const g=N.walk.place.thing[id],before=g?(typeof g.verb==='function'?g.verb():g.verb):'';N.acting=true;const r=N.def.act?N.def.act(id,N,before)||'':'';N.acting=false;refresh();N.card={thing:id,text:typeof r==='string'?r:'',first:before};paintCard();paintTools();
 const t=N.walk.place.words.things[id]||{};window.FrostSound?.click?.();return[t.title,r||t.text,t.read?t.read.join(' '):''].filter(Boolean).join('. ')}
/** The design or the state changed: new words, and new rooms where something really is different. */
function refresh(){
 if(!N||!N.walk)return;remake();hangDoors();showFrom(N.walk.room||N.room);for(const z of N.zones.values()){for(const f of z.lives)f(N.d,N.o,N.st);z.paper.paint(true)}if(N.near&&!N.walk.place.thing[N.near.id])outline(null);ringThings();if(N.card)paintCard();N.shade=true;N.mh='';N.def.again?.(N);N.redo?.();wake()}
/** Called by the page whenever the design, the weather or the results change. */
function sync(){if(!N||N.acting)return;const a=app();if(a.S.at!==N.kind)return shut(true);const q=design();N.d=q.d;N.o=q.o;N.T=q.T;N.peeked=null;N.own=q;const why=N.def.why?N.def.why(N.d):'';if(why)return shut();refresh();paintTools()}

function open(kind,stop,chapter){
 const def=DEFS[kind],a=app();if(!def||!a)return false;if(N&&N.kind===kind){if(stop)N.walk?.visit(stop,'cut');if(chapter)Inside.read?.(chapter);return true}if(N)shut(true);if(a.S.at!==kind)a.go(kind);
 const q=design(),why=def.why?def.why(q.d):'';if(why)return false;makeBox();opener=document.activeElement;
 if(!makeGL())return readOnly(def,q);
 N={kind,def,d:q.d,o:q.o,T:q.T,own:q,st:{...(def.state||{})},zones:new Map,doors:new Map,envs:new Map,stale:[],shown:new Set,jobs:new Set,room:null,ready:false,shade:true,sx:1e9,sz:0,card:null,roomOf:new Map,
  design(p){a.set(kind,p);const n=design();N.d=n.d;N.o=n.o;N.T=n.T},note,wake,calm:()=>calm.matches,
  /** Show a design without changing the visitor's own. N.own keeps theirs. peek(null) goes back to it. */
  peek(p){const n=design();N.peeked=p||null;N.own={d:n.d,o:n.o};N.T=n.T;N.d=n.d;N.o=n.o;if(p){N.d={...n.d,...p};N.o=N.def.run(N.d,n.T)}refresh()},
  /** The outdoor temperature. Set on the page as well, unless it is only for a picture. */
  weather(t,only){if(only){N.T=Math.round(t);N.o=N.def.run(N.d,N.T);refresh();return}N.acting=true;a.weather(t);N.acting=false;const n=design();N.d=n.d;N.o=n.o;N.T=n.T;refresh();paintTools()},
  /** Day or night outdoors. */
  night(on){N.st.night=!!on;Inside.parts.dusk(on?1:0);repaint();relight(0,true);wear(N.room);relight(0,true);nearLamps(0,N.walk.eye);refresh();paintTools()},
  /** Move a number from here to there over some seconds. f gets 0 to 1. */
  run(sec,f,end){if(calm.matches||sec<=0){f(1);end&&end();N.shade=true;wake();return}let t=0;N.jobs.add(dt=>{t=Math.min(1,t+dt/sec);f(smooth(t));N.shade=true;if(t>=1){end&&end();return false}});wake()}};
 const s=a.scene,to=def.door&&s?def.door(q.d):null,straight=!!stop;if(straight&&s)s.S.vis=false;box.setAttribute('aria-label','Inside the '+def.name);
 const enter=()=>{box.hidden=false;box.classList.add('cover');$('.in-cover p').textContent=`Stepping inside the ${def.name}`;stage().classList.add('within');behind();requestAnimationFrame(()=>requestAnimationFrame(()=>build(stop||def.start,straight,chapter)))};
 back=s?{...s.S.cam}:null;if(to&&!calm.matches&&!straight){stage().classList.add('diving');s.S.focus=null;s.S.fly={from:{...s.S.cam},to,t:0,sec:1.35,hop:0};s.wake();setTimeout(enter,1120)}else enter();
 return true}
/** Build what the first room can see, one zone to a frame so the page stays alive, then lift the cover. */
function build(stop,straight,chapter){
 if(!N)return;remake();const g=gl,view=$('.in-view');view.prepend(g.canvas);const a=app();if(a.scene){a.scene.S.vis=false}
 N.walk=Rig.walk({el:view,world:N.first,start:stop,calm:()=>calm.matches,label:`Inside the ${N.def.name}. Arrow keys walk and turn.`,wake,pose(){},fov:()=>N.def.fov?.(gl.cam.aspect)??(gl.cam.aspect>1.15?62:gl.cam.aspect>.8?68:78),far:N.def.far,
  on:{room(r){N.room=r;$('.in-where b').textContent=r.name;if(!N.ready)return;showFrom(r);wear(r,true);ringThings();paintTools();N.def.enter&&N.def.enter(N,r)},
   stop(s){N.card={stop:s.id};paintCard();try{history.replaceState(null,'',`#${N.kind}?inside=${s.id}`)}catch{}},use(){},near(t){N.near=t;outline(t);ringThings()},door(d){if(d.want)window.FrostSound?.tick?.()},leave:()=>shut()}});
 if(!straight&&N.def.from)N.walk.put(N.def.from);remake();N.room=N.walk.room||Rig.walk.core.roomAt(N.walk.place,N.walk.body.x,N.walk.body.z,N.walk.body.g);hangDoors();
 const list=['walls',...roomsOf(N.room?N.room.id:'')].filter(id=>N.def.zones[id]);let i=0;N.shown=new Set(list);
 (function next(){if(!N)return;const n=N;if(i<list.length){buildSlowly(list[i++],frameEnd).then(()=>requestAnimationFrame(next));return}
  fit();relight(0,true);showFrom(N.room);nearLamps(0,N.walk.eye);g.scene.environment=g.plain;
  order([g.scene],true).then(async()=>{if(N!==n)return;N.shade=true;shade(N.walk.eye);for(const side of looks(N.room)){await frameEnd();if(N!==n)return}show()})})();
 const show=()=>{
  fit();N.ready=true;g.pace.start();relight(0,true);showFrom(N.room);nearLamps(0,N.walk.eye);N.shade=true;shade(N.walk.eye);wear(N.room);relight(0,true);ringThings();paintTools();N.shade=true;
  $('.in-where b').textContent=N.room?N.room.name:'';stage().classList.remove('diving');box.classList.remove('cover');last=0;wake();N.walk.focus();window.FrostSound?.ambient?.(N.def.sound||N.kind);N.def.enter&&N.def.enter(N,N.room);
  if(straight){N.card={stop};paintCard();if(!chapter)N.walk.say(N.walk.place.stop[stop]?.say)}if(chapter)Inside.read?.(chapter);else if(!straight&&N.def.into)setTimeout(()=>{if(N&&!N.walk.busy)N.walk.visit(N.def.into)},calm.matches?0:420);
  // The rest of the building, a zone at a time while nothing else is going on.
  const rest=Object.keys(N.def.zones).filter(id=>!N.zones.has(id)),idle=window.requestIdleCallback||(f=>setTimeout(f,120));idle(function more(){if(!N||!rest.length)return;const n=N,id=rest.shift(),on=()=>N===n&&idle(more,{timeout:2500});if(N.zones.has(id))return on();buildSlowly(id,()=>new Promise(f=>idle(f,{timeout:300}))).then(()=>N===n&&N.zones.has(id)&&order([N.zones.get(id).g])).then(on)},{timeout:2500})}}

function shut(quiet){
 if(!N)return;Inside.dropReader?.();Inside.parts.dusk?.(0);const n=N,a=app(),e=n.walk?n.walk.eye:null;n.def.leave&&n.def.leave(n);cancelAnimationFrame(raf);raf=0;n.walk?.dispose();for(const z of [...n.zones.values()])dropZone(z);for(const q of n.doors.values())gl.scene.remove(q.g);for(const v of [...n.envs.values(),...n.stale])v.dispose();gl.scene.environment=gl.plain;outline0();N=null;gl.was=null;
 box.hidden=true;box.classList.remove('cover','reading');$('.in-card').hidden=true;note('');stage().classList.remove('within','diving');behind();window.FrostSound?.ambient?.(quiet?null:a.S.at);a.update();
 const s=a.scene;if(s){s.S.vis=true;if(!quiet&&back){const at=n.def.above&&e?n.def.above(e):null;if(at&&!calm.matches){Object.assign(s.S.cam,at);s.S.fly={from:{...s.S.cam},to:back,t:0,sec:1.5,hop:0}}else Object.assign(s.S.cam,back)}s.wake()}
 if(!quiet){try{history.replaceState(null,'','#'+n.kind)}catch{}(document.querySelector('.in-door')||opener)?.focus?.({preventScroll:true})}}
const outline0=()=>{for(const q of gl.mark.list)q.traverse(x=>x.layers.disable(gl.mark.layer));gl.mark.list=[]};
/** No 3D here: the same stops and things, as text. */
function readOnly(def,q){
 const w=def.world(q.d,q.o,()=>'',{...(def.state||{})}),T0=w.words?w.words.things:{};N={kind:app().S.at,def,d:q.d,o:q.o,zones:new Map,doors:new Map,envs:new Map,stale:[],ready:false,flat:true};box.hidden=false;box.classList.add('flat');stage().classList.add('within');behind();
 $('.in-view').innerHTML=`<div class="in-text"><h2>Inside the ${esc(def.name)}</h2><p>This browser cannot draw the 3D view, so here is the walk in words.</p>${w.stops.map(s=>`<h3>${esc(s.name)}</h3><p>${esc(typeof s.say==='function'?s.say():s.say||'')}</p>`).join('')}<h3>Things to look at</h3>${w.things.map(g=>T0[g.id]?`<h4>${esc(T0[g.id].title)}</h4><p>${esc(T0[g.id].text)}${T0[g.id].read?` <b>${esc(T0[g.id].read.join(': '))}</b>`:''}</p>`:'').join('')}</div>`;
 $('.in-cover').hidden=true;$('.in-out').onclick=()=>{N=null;box.hidden=true;stage().classList.remove('within');behind();document.querySelector('.in-door')?.focus()};$('.in-out').focus();return true}

/** What the address asks for: #data?inside=cold */
function asked(){const m=/^#([a-z]+)\?(?:.*&)?inside=([\w-]+)/.exec(location.hash);const q=/[?&]deeper=([\w-]+)/.exec(location.hash);return m&&DEFS[m[1]]?{kind:m[1],stop:m[2]==='1'?undefined:m[2],deeper:q?q[1]:undefined}:null}
const Inside=window.Inside={add(k,d){DEFS[k]=d},has:k=>!!DEFS[k],why:(k,d)=>DEFS[k]&&DEFS[k].why?DEFS[k].why(d):'',open,shut,sync,asked,go:id=>N&&N.walk&&N.walk.visit(id),near:(k,part)=>DEFS[k]&&DEFS[k].parts&&DEFS[k].parts[part]||null,places:k=>DEFS[k]?DEFS[k].world(app().S.d[k],app().O[k],()=>'',{}).stops.map(s=>[s.id,s.name]):[],
 frame:still,write,MIR,LIGHT,parts:{},kit:roomKit,refresh,get now(){return N},get box(){return box},clock:T&&window.Rig?Rig.clock:null,get gl(){return gl},get inside(){return!!N}};
})();
