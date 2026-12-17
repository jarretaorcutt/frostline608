/* Lab Design Studio 3D view. Every piece is built from simple shapes at real size, in feet.
   Three.js is bundled locally in vendor/three.js under the MIT License. */
(function(){
'use strict';
const E=StudioEngine,T=THREE,PI=Math.PI;
const COL={top:'#b9c9d2',edge:'#5f7685',frame:'#33444f',dark:'#1b262e',cab:'#3d5461',rubber:'#15191d',seat:'#23303a',copper:'#d08246',brass:'#c9a34a',steel:'#90a4b1',grey:'#6f828f',light:'#dfe8ed',green:'#23925c',red:'#cf3a31',yellow:'#f0b429',oxy:'#2f9a57',fuel:'#8d352f',ref:'#b4c7b5',wood:'#b98e63',brick:'#b8623f',blue:'#2c7fb8',glow:'#62ecff',wall:'#8fa5b2',card:'#b08a5e'};
const mats={},geos={};
const M=(c,o={})=>{const k=c+JSON.stringify(o);return mats[k]||(mats[k]=new T.MeshStandardMaterial({color:COL[c]||c,roughness:.62,metalness:.12,...o}))};
const metal=c=>M(c,{roughness:.36,metalness:.55});
const G=(n,...a)=>{const k=n+a.join();return geos[k]||(geos[k]=new T[n](...a))};
function kit(g){
 const put=(geo,m,x,y,z)=>{const o=new T.Mesh(geo,typeof m==='string'?M(m):m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;g.add(o);return o};
 return{
  /** Box by centre x,z and bottom y. */
  box:(x,y,z,w,h,d,m)=>put(G('BoxGeometry',w,h,d),m,x,y+h/2,z),
  cyl:(x,y,z,r,h,m,r2=r,seg=20)=>put(G('CylinderGeometry',r2,r,h,seg),m,x,y+h/2,z),
  rod:(x,y,z,r,len,m,axis)=>{const o=put(G('CylinderGeometry',r,r,len,10),m,x,y,z);if(axis==='x')o.rotation.z=PI/2;if(axis==='z')o.rotation.x=PI/2;return o},
  ring:(x,y,z,r,t,m)=>{const o=put(G('TorusGeometry',r,t,8,28),m,x,y,z);o.rotation.x=PI/2;return o},
  ball:(x,y,z,r,m)=>put(G('SphereGeometry',r,16,10),m,x,y,z)}
}
function tank(k,x,y,z,r,h,m,cap='brass'){
 const skin=M(m,{roughness:.4,metalness:.3});
 k.cyl(x,y,z,r,h*.82,skin);const d=k.ball(x,y+h*.82,z,r,skin);d.scale.y=.45;k.cyl(x,y+h*.88,z,r*.28,h*.12,metal(cap))
}
function stool(k,x,z){k.cyl(x,1.75,z,.5,.16,'seat');k.cyl(x,.1,z,.07,1.7,metal('steel'));k.cyl(x,0,z,.48,.1,metal('frame'),.16)}
function chair(k,x,z,r){
 const s=Math.sin(r),c=Math.cos(r);
 k.box(x,1.42,z,1.25,.12,1.25,'seat').rotation.y=r;k.box(x-s*.58,1.6,z-c*.58,1.2,1.2,.1,'seat').rotation.y=r;
 for(const a of [-.5,.5])for(const b of [-.5,.5])k.box(x+a,0,z+b,.07,1.42,.07,metal('steel'))
}
function canopy(k,x,y,z,w,d,top){
 const o=k.cyl(x,y,z,.74,.9,metal('steel'),.26,4);o.geometry.computeVertexNormals();o.rotation.y=PI/4;
 const holder=new T.Group();o.parent.add(holder);holder.position.set(x,0,z);holder.scale.set(w*.95,1,d*.95);holder.add(o);o.position.set(0,y+.45,0);
 k.box(x,y-.12,z,w,.14,d,metal('light'));k.cyl(x,y+.8,z,.34,Math.max(.4,top-y-.8),metal('steel'))
}
function rack(k,c,r,h){
 k.box(0,0,0,2.5,.12,1.5,metal('frame'));for(let i=0;i<4;i++)tank(k,-.84+i*.56,.12,i%2?.3:-.28,Math.min(r,.36),h,c);
 for(const x of [-1.2,1.2])k.box(x,0,-.6,.1,4,.1,metal('yellow'));for(const y of [1.6,3])k.box(0,y,.68,2.5,.07,.05,metal('yellow'));k.box(0,3.9,-.6,2.5,.1,.1,metal('yellow'))
}
const MAKE={
 station(k,p,c){
  const h=p.heightIn/12,knee=c.bench.v==='accessible';
  for(const x of [-3.8,3.8])for(const z of [-1.8,1.8])k.box(x,0,z,.18,h-.18,.18,metal('frame'));
  k.box(0,h-.18,0,8,.18,4,M('top',{roughness:.32,metalness:.45}));k.box(0,h-.3,1.96,7.9,.12,.06,knee?'glow':'edge');
  k.box(1.7,.25,0,4,h-.6,3.1,'cab');for(const x of [.4,1.7,3])k.box(x,.4,1.58,1.2,h-.95,.06,'edge');
  if(knee)k.box(-.4,0,0,.12,h-.2,3,metal('edge'));else k.box(-2.3,.35,0,3,.12,3,metal('edge'));
  for(const q of [-1,1])for(const x of [-2.3,2.3])if(!(knee&&q===1&&x<0))stool(k,x,q*2.75);
  k.box(2.3,h,.65,1.6,.62,.85,'blue');k.cyl(1.75,h+.62,.65,.16,.12,'dark');
  k.cyl(2.9,h,-.85,.36,.95,'yellow');k.cyl(2.9,h+.95,-.85,.12,.2,'dark');
  k.cyl(.9,h+.5,.2,.26,.12,'blue').rotation.x=PI/2;k.cyl(.3,h+.5,.2,.26,.12,'red').rotation.x=PI/2;k.box(.6,h+.1,.2,1,.22,.2,metal('brass'));k.box(.6,h,.2,.14,.2,.14,metal('steel'));
  k.ring(-.6,h+.08,-.9,.55,.07,metal('copper'));k.ring(-.6,h+.2,-.9,.5,.07,metal('copper'));
  if(c.hood.v!=='no')canopy(k,-2.5,6.6,0,2.5,2.3,9.2);
  if(c.shutoff.v!=='none'){const y=p.controlIn/12;k.box(3.7,h,1.75,.5,Math.max(.12,y-h+.25),.12,'yellow');k.cyl(3.7,y-.1,1.85,.17,.14,'red').rotation.x=PI/2}
 },
 brazing(k,p,c){
  for(const x of [-2.8,2.8])for(const z of [-1.05,1.05])k.box(x,0,z,.2,2.8,.2,metal('frame'));
  k.box(0,2.8,0,6,.18,2.5,metal('edge'));for(let i=0;i<3;i++)k.box(-1.7+i*1.7,2.98,0,1.6,.18,1.8,'brick');k.box(0,.7,0,5.4,.12,2,metal('frame'));
  k.box(.2,3.4,0,1.8,.1,.1,metal('copper'));k.box(-.6,3.16,0,.1,.28,.3,metal('steel'));k.box(1,3.16,0,.1,.28,.3,metal('steel'));
  k.rod(1.5,3.75,.35,.05,1.1,metal('brass'),'x').rotation.z=PI/2-.6;k.ball(1.04,3.46,.35,.1,M('#8fe6ff',{emissive:'#4fd8ff',emissiveIntensity:1.6}));
  if(c.exhaust.v==='hood')canopy(k,0,6.7,0,5.2,2.4,9.6);
  if(c.shield.v==='yes'){const m=M('#e07a2c',{transparent:true,opacity:.62,roughness:.4});for(const x of [-3.05,3.05])k.box(x,2.8,0,.06,3,2.5,m);k.box(0,2.8,-1.28,6.1,3,.06,m)}
 },
 condenser(k){
  k.box(0,0,0,3,.2,3,'#59656d');k.box(0,.2,0,2.7,2.7,2.7,'dark');for(let i=0;i<12;i++)k.box(0,.36+i*.21,0,2.86,.07,2.86,metal('grey'));
  for(const x of [-1.38,1.38])for(const z of [-1.38,1.38])k.box(x,.2,z,.2,2.8,.2,metal('edge'));k.box(0,2.9,0,2.95,.14,2.95,metal('edge'));
  k.cyl(0,3.03,0,1.15,.03,'rubber');for(const r of [1.18,.85,.5])k.ring(0,3.09,0,r,.03,metal('steel'));
  for(let i=0;i<5;i++){const b=k.box(0,3.05,0,2,.03,.34,metal('grey'));b.rotation.y=i*PI/2.5}k.cyl(0,3.04,0,.22,.12,'dark');
  k.rod(.9,.9,1.6,.07,.6,metal('copper'),'z');k.rod(1.15,.65,1.6,.045,.6,metal('copper'),'z')
 },
 furnace(k){
  k.box(0,0,0,2.5,.15,2.5,'dark');k.box(0,.15,-.1,2.3,4,2.2,M('light',{roughness:.5}));k.box(0,.5,1.02,1.9,1.5,.06,'dark');
  for(let i=0;i<4;i++)k.box(-.6+i*.4,.8,1.06,.16,.42,.05,M('#4aa8ff',{emissive:'#3d8cff',emissiveIntensity:1.5}));
  k.box(0,2.35,1.02,1.9,1.55,.05,'#b9c6ce');k.box(0,4.15,-.1,2.1,1.1,2,metal('steel'));k.cyl(-.6,5.2,-.5,.22,2.2,metal('steel'));k.rod(1.2,1.2,.4,.06,.7,metal('brass'),'x')
 },
 rooftop(k){
  k.box(0,0,0,7,.4,4,'frame');k.box(0,.4,0,6.8,3.1,3.8,M('#a9b8c1',{roughness:.5,metalness:.25}));
  for(const x of [-.9,.7,2.3])k.box(x,.7,1.92,1.4,2.5,.05,'#93a5b0');k.box(-2.6,.8,1.94,1.3,2.3,.06,'dark');for(let i=0;i<7;i++)k.box(-2.6,.95+i*.31,1.98,1.26,.06,.06,metal('grey'));
  for(const x of [-.5,1.9]){k.cyl(x,3.5,-.1,1.05,.16,metal('edge'));k.cyl(x,3.62,-.1,.95,.05,'rubber');for(let i=0;i<4;i++)k.box(x,3.66,-.1,1.7,.03,.28,metal('steel')).rotation.y=i*PI/4;k.cyl(x,3.66,-.1,.2,.08,'dark')}
  k.box(-2.7,3.5,0,1.1,.5,2.8,metal('steel'))
 },
 instructor(k){
  k.box(0,2.9,-.1,6,.16,2.6,'wood');k.box(-2.4,0,-.1,.9,2.9,2.4,'cab');k.box(2.4,0,-.1,.9,2.9,2.4,'cab');k.box(0,.5,-1.2,4,2.3,.1,'cab');
  k.box(0,3.3,-.75,2.4,1.45,.1,'dark');k.box(0,3.4,-.69,2.2,1.24,.02,M('#0c3d4a',{emissive:'#1fb6d0',emissiveIntensity:.75}));k.box(0,3.06,-.75,.3,.3,.2,'frame');k.box(0,3.06,.2,1.5,.06,.5,'dark');stool(k,0,2)
 },
 table(k){
  k.box(0,2.36,0,6,.14,4,'wood');for(const x of [-2.6,2.6])for(const z of [-1.6,1.6])k.box(x,0,z,.16,2.36,.16,metal('frame'));
  for(const x of [-2,0,2]){chair(k,x,-2.1,0);chair(k,x,2.1,PI)}chair(k,-3.1,0,PI/2);chair(k,3.1,0,-PI/2);
  k.box(-.8,2.5,.2,1.5,.03,1,'light').rotation.y=.25;k.box(1.4,2.5,-.5,1.1,.03,.8,'#9fd9e6').rotation.y=-.2
 },
 eyewash(k,p){
  const h=p.heightIn/12;k.box(0,0,-.9,2.5,7.4,.06,M('#d9efe3',{roughness:.7}));k.box(0,6.2,-.84,1.6,1.1,.05,'green');k.box(0,6.46,-.8,.22,.6,.04,'light');k.box(0,6.65,-.8,.6,.22,.04,'light');
  k.rod(0,3.6,-.6,.08,7.1,metal('green'));k.rod(0,7.05,-.05,.07,1.2,metal('green'),'z');k.cyl(0,6.72,.5,.48,.16,M('yellow'),.12);k.cyl(0,h-.28,.1,.62,.24,M('yellow'),.72);k.rod(0,h-.25,-.3,.07,.7,metal('green'),'z');
  for(const x of [-.2,.2])k.cyl(x,h-.1,.1,.08,.12,'light');k.box(.75,h-.05,.1,.5,.4,.04,'green');k.cyl(0,0,-.6,.28,.1,metal('green'))
 },
 extinguisher(k){tank(k,0,2.2,.05,.24,1.7,'red','dark');k.box(.18,3.6,.05,.3,.06,.06,'dark');k.box(0,5.2,-.2,.8,.9,.05,'red');k.box(0,5.45,-.16,.16,.42,.03,'light')},
 alarm(k,p,c){k.box(0,6.6,-.1,.8,.9,.26,'red');if(c.signal.v==='both')k.box(0,7.1,.06,.5,.28,.12,M('#ffffff',{emissive:'#dff6ff',emissiveIntensity:.9}));k.cyl(0,6.75,.02,.2,.05,'dark').rotation.x=PI/2},
 monitor(k){k.box(0,4.5,-.1,.9,1.1,.28,'light');k.box(0,4.9,.05,.62,.4,.03,M('#0c3d4a',{emissive:'#26d3ec',emissiveIntensity:1.1}));k.ball(.25,4.68,.06,.06,M('#68edb0',{emissive:'#68edb0',emissiveIntensity:1.2}))},
 shutoff(k,p){const y=p.controlIn/12;k.box(0,y-.4,-.15,.8,.9,.16,'yellow');k.cyl(0,y-.05,0,.24,.18,'red').rotation.x=PI/2},
 panel(k){k.box(0,1.6,0,2.5,4.4,.45,metal('grey'));k.box(0,1.75,.22,2.2,4.1,.05,M('#8fa1ac',{roughness:.5,metalness:.3}));k.box(.8,3.7,.27,.12,.4,.06,'dark');k.box(-.4,4.9,.26,1,.55,.03,'yellow');k.cyl(0,6,-.05,.14,2.4,metal('steel'))},
 barrier(k){k.box(0,0,0,6,5,.4,M('#a48a7a',{roughness:.9}));for(let i=1;i<5;i++)k.box(0,i,0,6.02,.04,.42,'#7d6a5e');k.box(0,5,0,6.1,.12,.5,metal('steel'))},
 firstaid(k){k.box(0,0,0,1.7,1.9,1.3,'yellow');k.box(0,1.9,0,1.8,.14,1.4,'dark');k.box(0,3.9,-.4,1.5,1.5,.6,'light');k.box(0,4.25,-.08,.24,.8,.04,'green');k.box(0,4.53,-.08,.8,.24,.04,'green')},
 recovery(k){
  for(const x of [-.8,.8])for(const z of [-1.1,1.1])k.rod(x,.3,z,.28,.14,'rubber','x');
  k.box(0,.45,0,1.8,.12,2.8,metal('frame'));k.box(0,.57,-.75,1.5,1.2,1.1,'blue');k.box(0,1.15,-.16,1.1,.45,.05,'dark');k.box(0,1.77,-.75,.9,.12,.2,'dark');
  k.box(0,.57,.65,1.4,.12,1.2,'dark');tank(k,0,.69,.65,.48,1.7,'#8b979f','yellow');k.cyl(0,1.95,.65,.49,.3,'yellow',.4);for(const x of [-.8,.8])k.box(x,.5,-1.3,.07,2.9,.07,metal('steel'));k.box(0,3.35,-1.3,1.65,.08,.08,metal('steel'))
 },
 flammable(k){k.box(0,.12,0,3.5,5.3,1.5,M('yellow',{roughness:.42}));k.box(0,0,0,3.4,.12,1.4,'dark');k.box(0,.3,.77,.04,4.9,.03,'#8a6a1a');for(const x of [-.25,.25])k.box(x,2.4,.8,.1,.6,.06,'dark');k.box(0,4.2,.78,2.4,.5,.02,'red')},
 oxygen(k){rack(k,'oxy',.34,4.5)},
 fuelgas(k){rack(k,'fuel',.42,3.3)},
 refrigerant(k){
  const m=metal('steel');for(const x of [-1.95,1.95])for(const z of [-.95,.95])k.box(x,0,z,.1,4,.1,m);for(const y of [0,2,3.95])k.box(0,y,0,4,.08,2,y===2?'frame':m);
  for(let i=0;i<9;i++){k.box(-2+i*.5,0,1,.03,4,.03,m);k.box(-2+i*.5,0,-1,.03,4,.03,m)}
  for(let i=0;i<4;i++)for(const y of [.08,2.08]){const rec=i>1;tank(k,-1.42+i*.95,y,0,.4,1.5,rec?'#8b979f':'ref',rec?'yellow':'brass');if(rec)k.cyl(-1.42+i*.95,y+1.06,0,.41,.22,'yellow',.36)}
 },
 shelf(k,p,c){
  for(const x of [-3.9,3.9])for(const z of [-.9,.9])k.box(x,0,z,.14,7,.14,metal('frame'));for(const y of [.4,2.4,4.4,6.4])k.box(0,y,0,7.9,.1,1.9,metal('edge'));
  const v=c.holds.v;
  for(let s=0;s<3;s++)for(let i=0;i<6;i++){
   const x=-3.2+i*1.28,y=.5+s*2,r=((i*7+s*5)%5)/5;
   if(v==='cardboard')k.box(x,y,0,1.1,.8+r*.7,1.5,i%2?'card':'#c29d70');
   else if(v==='oil')k.cyl(x,y,.1,.36,1+r*.2,i%3?'#274c6b':'#b5462f');
   else if(i%3===2){k.ring(x,y+.1,0,.45,.09,metal('copper'));k.ring(x,y+.28,0,.45,.09,metal('copper'))}
   else k.box(x,y,0,1.05,.6+r*.4,1.5,i%2?'blue':'grey')
  }
 },
 crib(k){
  const m=M('#9fb4c0',{transparent:true,opacity:.2,roughness:.4,metalness:.4}),f=metal('steel');
  for(const x of [-4.9,4.9])for(const z of [-2.9,2.9])k.box(x,0,z,.16,8,.16,f);
  for(const y of [0,4,7.9]){k.box(0,y,-2.9,10,.1,.1,f);k.box(-4.9,y,0,.1,.1,5.8,f);k.box(4.9,y,0,.1,.1,5.8,f);k.box(-3.2,y,2.9,3.5,.1,.1,f);k.box(3.2,y,2.9,3.5,.1,.1,f)}
  for(const a of [k.box(0,0,-2.9,9.8,8,.03,m),k.box(-4.9,0,0,.03,8,5.8,m),k.box(4.9,0,0,.03,8,5.8,m),k.box(-3.2,0,2.9,3.4,8,.03,m),k.box(3.2,0,2.9,3.4,8,.03,m)])a.castShadow=false;
  k.box(0,0,-2.2,8.6,3,1.1,'cab');k.box(0,3,-2.2,8.7,.1,1.2,'wood');k.box(0,3.9,-2.7,8.4,3.2,.08,'#2d4a59');
  for(let i=0;i<14;i++)k.box(-3.8+i*.58,4.3+(i%3)*.5,-2.6,.1+(i%2)*.06,1+((i*3)%4)*.22,.07,i%4===0?'red':i%4===1?'yellow':metal('steel'));
  k.box(-4,0,.3,1.2,5,3,'grey');k.box(4,0,.3,1.2,3.4,3,'red');for(let i=0;i<5;i++)k.box(4,.4+i*.6,1.82,1,.06,.05,metal('light'))
 },
 sink(k){k.box(0,2.2,0,1.9,.7,1.9,'light');k.cyl(0,2.86,.15,.62,.06,'#8fa4b0');k.rod(0,3.35,-.55,.06,.9,metal('steel'));k.rod(0,3.8,-.25,.06,.6,metal('steel'),'z');k.cyl(0,0,-.3,.12,2.2,metal('steel'));k.box(0,4.6,-.85,1,.8,.3,'light')},
 wall(k,p,c,H,low){const h=low?4:Math.min(9,H);k.box(0,0,0,p.w,h,.5,M('wall',{roughness:.9}));k.box(0,h,0,p.w,.06,.54,'light')}
};

function floorTexture(L){
 const s=Math.min(14,1400/Math.max(L.room.w,L.room.d)),cv=document.createElement('canvas');cv.width=L.room.w*s;cv.height=L.room.d*s;const c=cv.getContext('2d');
 c.fillStyle='#43525c';c.fillRect(0,0,cv.width,cv.height);
 let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
 for(let i=0;i<520;i++){
  const r=(3+rnd()*13)*s,x=rnd()*cv.width,y=rnd()*cv.height,g=c.createRadialGradient(x,y,0,x,y,r),a=.018+rnd()*.03;
  g.addColorStop(0,rnd()>.5?`rgba(190,215,225,${a})`:`rgba(8,18,26,${a*1.5})`);g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)
 }
 c.strokeStyle='rgba(10,20,28,.5)';c.lineWidth=Math.max(1,s*.09);
 for(let i=10;i<L.room.w;i+=10){c.beginPath();c.moveTo(i*s,0);c.lineTo(i*s,cv.height);c.stroke()}
 for(let j=10;j<L.room.d;j+=10){c.beginPath();c.moveTo(0,j*s);c.lineTo(cv.width,j*s);c.stroke()}
 const hatch=(r,col)=>{
  c.save();c.beginPath();c.rect(r.x0*s,r.y0*s,(r.x1-r.x0)*s,(r.y1-r.y0)*s);c.clip();c.strokeStyle=col;c.lineWidth=s*.3;
  for(let q=-(r.y1-r.y0);q<r.x1-r.x0;q+=.9){c.beginPath();c.moveTo((r.x0+q)*s,r.y0*s);c.lineTo((r.x0+q+r.y1-r.y0)*s,r.y1*s);c.stroke()}
  c.restore();c.strokeStyle=col;c.lineWidth=s*.2;c.strokeRect((r.x0+.1)*s,(r.y0+.1)*s,(r.x1-r.x0-.2)*s,(r.y1-r.y0-.2)*s)
 };
 for(const i of L.items){if(i.t==='panel')hatch(E.zone(i,3,Math.max(2.5,E.props(i).w)),'rgba(240,180,41,.75)');if(i.t==='eyewash')hatch(E.zone(i,3,3),'rgba(52,190,120,.75)')}
 const t=new T.CanvasTexture(cv);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t
}

function View3D(host,app){
 const canvas=document.createElement('canvas');canvas.tabIndex=0;canvas.setAttribute('role','img');
 canvas.setAttribute('aria-label','3D view of the lab. Drag or use the arrow keys to turn it. The floor plan holds the same pieces and works fully with a keyboard.');host.append(canvas);
 let renderer;try{renderer=new T.WebGLRenderer({canvas,antialias:true})}catch(e){canvas.remove();return null}
 renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.18;renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
 const scene=new T.Scene();scene.background=new T.Color('#08131d');
 const ortho=new T.OrthographicCamera(-50,50,50,-50,-400,600),eye=new T.PerspectiveCamera(62,1,.2,500);
 const hemi=new T.HemisphereLight('#d3ecff','#1a2730',1.35),sun=new T.DirectionalLight('#fff1dc',2.5),rim=new T.DirectionalLight('#b5e4f5',.5),fill=new T.AmbientLight('#cfe3ee',0);
 sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.0018;sun.shadow.normalBias=.12;scene.add(hemi,sun,sun.target,rim,fill);
 const world=new T.Group(),marks=new T.Group();scene.add(world,marks);
 const HOME={yaw:-.66,tilt:.62,zoom:1,x:0,z:0},cam={...HOME},look={x:0,z:0,yaw:0,pitch:-.08,h:5.3};
 let mode='orbit',walls=[],L=null,W=0,H=0,raf=0,vis=false,tex=null;
 const empty=g=>{for(const c of [...g.children])g.remove(c)};
 const rough=m=>M(m,{roughness:.92});
 function build(){
  L=app.layout();empty(world);walls=[];const {w,d,h}=L.room,low=mode==='orbit';
  if(tex)tex.dispose();tex=floorTexture(L);
  hemi.groundColor.set(low?'#22303a':'#8b9ba5');fill.intensity=low?.12:.5;sun.intensity=low?2.5:1.5;
  const floor=new T.Mesh(new T.PlaneGeometry(w,d),new T.MeshStandardMaterial({map:tex,roughness:.78,metalness:.05}));floor.rotation.x=-PI/2;floor.receiveShadow=true;world.add(floor);
  const slab=new T.Mesh(new T.BoxGeometry(w+1,1.2,d+1),rough('#2a3943'));slab.position.y=-.64;slab.receiveShadow=true;world.add(slab);
  if(!low){
   const c=new T.Mesh(new T.PlaneGeometry(w,d),rough('#7f929d'));c.rotation.x=PI/2;c.position.y=h;world.add(c);
   const lm=new T.MeshBasicMaterial({color:'#eef9ff'});for(let i=8;i<w;i+=16)for(let j=10;j<d;j+=18){const b=new T.Mesh(G('BoxGeometry',4,.15,1),lm);b.position.set(i-w/2,h-.1,j-d/2);world.add(b)}
  }
  for(const side of [0,90,180,270]){
   const v=side%180,len=v?d:w,g=new T.Group(),k=kit(g),doors=L.items.filter(i=>i.t==='door'&&i.r===side).map(i=>({c:v?i.y:i.x,w:E.props(i).w})).sort((a,b)=>a.c-b.c);
   const put=(a,b,y,hh,m='wall')=>{if(b-a<.01)return null;const mid=(a+b)/2;return v?k.box(side===90?w/2+.25:-w/2-.25,y,mid-d/2,.5,hh,b-a,rough(m)):k.box(mid-w/2,y,side===0?-d/2-.25:d/2+.25,b-a,hh,.5,rough(m))};
   const tall=[],short=[],start=v?0:-.5,end=len+(v?0:.5),top=low?8.5:h;let from=start;
   for(const q of [...doors,null]){
    const to=q?q.c-q.w/2:end;tall.push(put(from,to,0,top));short.push(put(from,to,0,.7));
    if(q){if(top>7.2)tall.push(put(q.c-q.w/2,q.c+q.w/2,7,top-7));from=q.c+q.w/2}
   }
   tall.push(put(start,end,top,.12,'light'));
   walls.push({side,tall:tall.filter(Boolean),short:short.filter(Boolean)});world.add(g)
  }
  for(const it of L.items){
   const g=new T.Group(),k=kit(g),p=E.props(it),c=E.choices(it);g.position.set(it.x-w/2,0,it.y-d/2);g.rotation.y=-it.r*PI/180;g.userData.id=it.id;
   if(it.t==='door'){
    const two=p.w>=5,leaf=two?p.w/2:p.w,a=1.1;
    for(const q of two?[-1,1]:[-1])k.box(q*p.w/2-q*Math.cos(a)*leaf/2,0,-.5-Math.sin(a)*leaf/2,leaf,6.9,.14,M('#3f6e86',{roughness:.5})).rotation.y=q<0?a:-a;
    for(const x of [-p.w/2,p.w/2])k.box(x,0,-.5,.16,7,.6,metal('light'));
    if(c.use.v!=='room')k.box(0,7.15,-.14,1.5,.6,.16,M('#0f5a38',{emissive:'#25d98a',emissiveIntensity:.75}))
   }else if(it.t==='wall')MAKE.wall(k,p,c,h,low);
   else if(MAKE[it.t])MAKE[it.t](k,p,c);
   const hit=new T.Mesh(G('BoxGeometry',Math.max(p.w,1.6),Math.max(p.h,2),Math.max(p.d,1.6)),new T.MeshBasicMaterial({visible:false}));hit.position.y=Math.max(p.h,2)/2;g.add(hit);world.add(g)
  }
  const R=Math.hypot(w,d)/2;sun.position.set(-R*.55,R*1.35,R*.62);const sc=sun.shadow.camera;sc.left=sc.bottom=-R*1.05;sc.right=sc.top=R*1.05;sc.near=1;sc.far=R*4;sc.updateProjectionMatrix();rim.position.set(R,R*.6,-R);
  overlay();render()
 }
 function ribbon(pts,w,m,y){
  const out=[];
  for(let i=1;i<pts.length;i++){
   const a=pts[i-1],b=pts[i],l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(l<.01)continue;
   const o=new T.Mesh(new T.BoxGeometry(l+w,.06,w),m);o.position.set((a[0]+b[0])/2-L.room.w/2,y,(a[1]+b[1])/2-L.room.d/2);o.rotation.y=-Math.atan2(b[1]-a[1],b[0]-a[0]);out.push(o)
  }
  return out
 }
 function overlay(){
  empty(marks);const s=app.state();if(!L)return;
  const ok=new T.MeshBasicMaterial({color:'#5ff0ff'}),no=new T.MeshBasicMaterial({color:'#ff7d63'}),soft=b=>new T.MeshBasicMaterial({color:b?'#ff7d63':'#5ff0ff',transparent:true,opacity:.34,depthWrite:false});
  for(const m of s.marks||[]){
   if(m.k==='path'&&m.pts.length>1){const r=ribbon(m.pts,.42,m.bad?no:ok,.12);if(r.length)marks.add(...r)}
   if(m.k==='zone'){const a=m.r,o=new T.Mesh(new T.BoxGeometry(a.x1-a.x0,.05,a.y1-a.y0),soft(m.bad));o.position.set((a.x0+a.x1)/2-L.room.w/2,.08,(a.y0+a.y1)/2-L.room.d/2);marks.add(o)}
   if(m.k==='circle'){const o=new T.Mesh(new T.CylinderGeometry(m.r,m.r,.05,48),soft(m.bad));o.position.set(m.c[0]-L.room.w/2,.09,m.c[1]-L.room.d/2);marks.add(o)}
  }
  const box=(i,c)=>{const p=E.props(i),g=new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(p.w+.4,p.h+.3,p.d+.4)),new T.LineBasicMaterial({color:c}));g.position.set(i.x-L.room.w/2,p.h/2+.1,i.y-L.room.d/2);g.rotation.y=-i.r*PI/180;marks.add(g)};
  for(const i of L.items){if((s.bad||[]).includes(i.id))box(i,'#ff7d63');if(i.id===s.sel)box(i,'#7df4ff')}
 }
 function frame(){
  if(!L||!W||!H)return;
  const dx=Math.sin(cam.yaw),dz=Math.cos(cam.yaw);
  for(const a of walls){
   const f={0:[0,-1],180:[0,1],90:[1,0],270:[-1,0]}[a.side],near=mode==='orbit'&&(f[0]*dx+f[1]*dz>-.02||cam.tilt>1.3);
   for(const t of a.tall)t.visible=!near;for(const t of a.short)t.visible=near
  }
  if(mode==='orbit'){
   const {w,d}=L.room,c=Math.abs(Math.cos(cam.yaw)),s=Math.abs(Math.sin(cam.yaw)),hw=(w*c+d*s)/2+2,hh=(w*s+d*c)/2*Math.sin(cam.tilt)+5*Math.cos(cam.tilt)+2,pd=app.pad?app.pad():{l:0,r:0,t:0,b:0};
   const ft=Math.max(2*hw/Math.max(120,W-pd.l-pd.r),2*hh/Math.max(120,H-pd.t-pd.b))/cam.zoom,hx=ft*W/2,hy=ft*H/2,ox=(pd.r-pd.l)/2*ft,oy=(pd.t-pd.b)/2*ft;
   ortho.left=-hx+ox;ortho.right=hx+ox;ortho.top=hy+oy;ortho.bottom=-hy+oy;
   ortho.position.set(cam.x+200*dx*Math.cos(cam.tilt),200*Math.sin(cam.tilt)+2.5,cam.z+200*dz*Math.cos(cam.tilt));ortho.lookAt(cam.x,2.5,cam.z);ortho.updateProjectionMatrix();renderer.render(scene,ortho)
  }else{eye.aspect=W/H;eye.fov=W<H?78:62;eye.position.set(look.x,look.h,look.z);eye.rotation.set(look.pitch,look.yaw,0,'YXZ');eye.updateProjectionMatrix();renderer.render(scene,eye)}
 }
 const render=()=>{if(!raf&&vis)raf=requestAnimationFrame(()=>{raf=0;frame()})};
 function size(){W=host.clientWidth;H=host.clientHeight;if(!W||!H)return;renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));renderer.setSize(W,H,false);render()}
 new ResizeObserver(size).observe(host);
 const bound=z=>Math.max(.6,Math.min(8,z)),ray=new T.Raycaster(),pts=new Map;let drag=null;
 canvas.addEventListener('pointerdown',e=>{canvas.setPointerCapture(e.pointerId);pts.set(e.pointerId,[e.clientX,e.clientY]);drag={x:e.clientX,y:e.clientY,sx:e.clientX,sy:e.clientY,moved:false,pan:e.shiftKey||e.button>0,d:0}});
 canvas.addEventListener('contextmenu',e=>e.preventDefault());
 canvas.addEventListener('pointermove',e=>{
  if(!drag||!pts.has(e.pointerId))return;pts.set(e.pointerId,[e.clientX,e.clientY]);
  if(pts.size===2){const [a,b]=[...pts.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(drag.d&&mode==='orbit')cam.zoom=bound(cam.zoom*d/drag.d);drag.d=d;drag.moved=true;render();return}
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag.x=e.clientX;drag.y=e.clientY;if(Math.hypot(e.clientX-drag.sx,e.clientY-drag.sy)>4)drag.moved=true;if(!drag.moved)return;
  if(mode==='eye'){look.yaw+=dx*.0042;look.pitch=Math.max(-1.2,Math.min(.9,look.pitch+dy*.0042))}
  else if(drag.pan){const f=(ortho.right-ortho.left)/W,c=Math.cos(cam.yaw),s=Math.sin(cam.yaw),k=dy*f/Math.max(.3,Math.sin(cam.tilt));cam.x-=dx*f*c+k*s;cam.z-=k*c-dx*f*s}
  else{cam.yaw-=dx*.007;cam.tilt=Math.max(.22,Math.min(1.55,cam.tilt+dy*.006))}
  render()
 });
 const up=e=>{
  pts.delete(e.pointerId);const d=drag;if(!pts.size)drag=null;if(!d||d.moved||e.type==='pointercancel')return;
  const b=canvas.getBoundingClientRect();ray.setFromCamera(new T.Vector2((e.clientX-b.left)/b.width*2-1,1-(e.clientY-b.top)/b.height*2),mode==='orbit'?ortho:eye);
  for(const h of ray.intersectObjects(world.children,true)){let o=h.object;while(o&&!o.userData.id)o=o.parent;if(o)return app.select(o.userData.id)}
  app.select(null)
 };
 canvas.addEventListener('pointerup',up);canvas.addEventListener('pointercancel',up);
 canvas.addEventListener('wheel',e=>{e.preventDefault();if(mode==='orbit')cam.zoom=bound(cam.zoom*Math.exp(-e.deltaY*.0013));else walk(-e.deltaY*.02,0);render()},{passive:false});
 function walk(f,s){const {w,d}=L.room,nx=look.x-Math.sin(look.yaw)*f+Math.cos(look.yaw)*s,nz=look.z-Math.cos(look.yaw)*f-Math.sin(look.yaw)*s;look.x=Math.max(1-w/2,Math.min(w/2-1,nx));look.z=Math.max(1-d/2,Math.min(d/2-1,nz))}
 canvas.addEventListener('keydown',e=>{
  const k=e.key.toLowerCase();
  const act=mode==='eye'?{arrowup:()=>walk(1.5,0),w:()=>walk(1.5,0),arrowdown:()=>walk(-1.5,0),s:()=>walk(-1.5,0),a:()=>walk(0,-1.2),d:()=>walk(0,1.2),arrowleft:()=>look.yaw+=.12,arrowright:()=>look.yaw-=.12}
   :{arrowleft:()=>cam.yaw-=.16,arrowright:()=>cam.yaw+=.16,arrowup:()=>cam.tilt=Math.min(1.55,cam.tilt+.08),arrowdown:()=>cam.tilt=Math.max(.22,cam.tilt-.08),'+':()=>cam.zoom=bound(cam.zoom*1.2),'=':()=>cam.zoom=bound(cam.zoom*1.2),'-':()=>cam.zoom=bound(cam.zoom/1.2)};
  if(act[k]&&!e.ctrlKey&&!e.metaKey){act[k]();e.preventDefault();e.stopPropagation();render()}
 });
 return{
  build,cam,look,render,canvas,mode:()=>mode,
  show(v){vis=v;if(v){size();build()}},
  refresh(){if(vis)build()},
  mark(){if(vis){overlay();render()}},
  orbit(){mode='orbit';Object.assign(cam,HOME);if(vis)build()},
  zoom(f){if(mode==='orbit')cam.zoom=bound(cam.zoom*f);else walk(f>1?2:-2,0);render()},
  /** Stand or sit at a piece and look back into the room. */
  stand(it,h){
   mode='eye';const {w,d}=app.layout().room;look.h=h;look.pitch=-.1;
   if(it){const [fx,fy]=E.FACE[it.r],p=E.props(it);look.x=it.x+fx*(p.d/2+1.6)-w/2;look.z=it.y+fy*(p.d/2+1.6)-d/2;look.yaw=it.t==='instructor'||it.t==='door'?Math.atan2(-fx,-fy):Math.atan2(look.x,look.z)}
   else{look.x=0;look.z=d/2-4;look.yaw=0}
   if(vis)build()
  },
  /** A still picture at a chosen size. */
  shot(w,h,opt={}){
   const keep={W,H,vis,r:renderer.getPixelRatio(),cam:{...cam}},pad=app.pad;W=w;H=h;vis=true;Object.assign(cam,opt.cam||{});app.pad=null;
   renderer.setPixelRatio(1);renderer.setSize(w,h,false);build();frame();const url=canvas.toDataURL(opt.type||'image/png',.92);
   app.pad=pad;Object.assign(cam,keep.cam);W=keep.W;H=keep.H;vis=keep.vis;if(W&&H){renderer.setPixelRatio(keep.r);renderer.setSize(W,H,false);frame()}return url
  }
 }
}
window.StudioView3D=View3D
})();
