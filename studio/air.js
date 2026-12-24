/* Lab Design Studio: the air at a torch. How far a slot hood reaches, and what gets away from it.
   The math is at the top and is tested in tests/studio_live.js. The moving smoke is a picture of that math, not a measurement. */
(function(root,make){const m=make();if(typeof module==='object'&&module.exports)module.exports=m;else root.StudioAir=m})(typeof self!=='undefined'?self:this,function(){
'use strict';
/** Air speed in ft/min, `x` ft in front of a flanged opening of `a` sq ft that moves `q` cfm. */
const speed=(q,x,a)=>q/(.75*(10*x*x+a));
/** Airflow in cfm that gives `v` ft/min at `x` ft. */
const need=(v,x,a)=>.75*v*(10*x*x+a);
/** How far in front of the opening the air still moves at `v`. */
const reach=(q,v,a)=>Math.sqrt(Math.max(0,(q/(.75*v)-a)/10));
// The slots on the bench model: a face 64 in wide and 17 in high, 10.3 in behind the middle of the bench, centered 48 in up.
const FACE={w:64/12,h:17/12,z:-10.3/12,y:4,area:64*17/144},N=150;
let c=null,on=null;
const num=n=>Math.round(n).toLocaleString('en-US');
function facts(air){
 const v=speed(air.q,air.x/12,FACE.area),ok=v>=c.M.target_fpm;
 return c.row([[num(v),'ft a minute at the torch'],[num(Math.ceil(need(c.M.target_fpm,air.x/12,FACE.area)/10)*10)+' cfm','is what 100 ft a minute takes here'],[Math.round(reach(air.q,c.M.target_fpm,FACE.area)*12)+' in','is how far this hood reaches']])+`<p class="now ${ok?'':'warnText'}">${ok?'The hood pulls hard enough. The smoke goes in, not up past a face. Now move the torch back or turn the air down.':'Too weak at this distance. Smoke gets past. Move the work closer or move more air.'}</p>`}
function card(air,ctx){
 close();c=ctx;c.sheet();const b=c.L.items.filter(i=>i.t==='brazing'),it=b.find(i=>(i.o.exhaust||'hood')==='hood')||b[0];
 if(!it){c=null;return'<p>Add a brazing bench to see its air.</p>'}
 const hood=(it.o.exhaust||'hood')==='hood',T=THREE,g=new T.Group,[x,z]=c.at(it.x,it.y);g.position.set(x,0,z);g.rotation.y=-it.r*Math.PI/180;c.root.add(g);
 const puff=new T.InstancedMesh(new T.SphereGeometry(.13,7,5),new T.MeshBasicMaterial({color:'#e9eef0',transparent:true,opacity:.3,depthWrite:false}),N);puff.frustumCulled=false;puff.raycast=()=>{};puff.userData.loose=puff.userData.ghost=true;puff.renderOrder=7;g.add(puff);
 const flame=new T.Mesh(new T.ConeGeometry(.045,.42,10).rotateX(Math.PI),new T.MeshBasicMaterial({color:new T.Color('#7fc4ff').multiplyScalar(2.4),transparent:true,opacity:.9}));flame.raycast=()=>{};flame.userData.ghost=flame.userData.loose=true;g.add(flame);
 const dome=new T.Mesh(new T.SphereGeometry(1,40,20),new T.MeshBasicMaterial({color:'#3fe0a0',transparent:true,opacity:.16,depthWrite:false,side:T.DoubleSide}));dome.raycast=()=>{};dome.userData.ghost=dome.userData.loose=true;dome.renderOrder=6;g.add(dome);
 on={g,puff,flame,dome,hood,it,bits:Array.from({length:N},(_,i)=>({age:i/N*4.5,x:0,y:0,z:0,seed:(i*.618)%1})),M:new T.Matrix4,H:c.L.room.h};
 c.people(1,()=>({look:2,shirt:c.TEAMS[1]}));const [fx,fy]=StudioEngine.FACE[it.r];c.stand(c.crowd[0],it.x+fx*2.35,it.y+fy*2.35,Math.atan2(-fx,-fy),null,0);
 c.view.visit([it.id],[],{pitch:20,yaw:it.r===0?-38:undefined});tune(air);
 const cap=c.L.room.w*c.L.room.d*c.L.room.h/b.length;
 return hood?`<div class="facts">${facts(air)}</div><div class="field"><label for="airx">Hood to torch: <b>${air.x} in</b></label><input id="airx" type="range" min="4" max="24" step="1" value="${air.x}" data-air="x"></div><div class="field"><label for="airq">Air through the hood: <b>${num(air.q)} cfm</b></label><input id="airq" type="range" min="200" max="3000" step="50" value="${air.q}" data-air="q"></div>`
  :`<p>${c.names[it.id]} has no hood, so the smoke rises past the student’s face and into the room.</p><p class="now">This room has ${num(cap)} cubic feet for each torch under a ${c.L.room.h} ft ceiling. OSHA asks for 10,000 and 16 ft, or a fan moving 2,000 cfm for each torch.</p>`}
function tune(air,card){
 if(!on)return;const x=air.x/12,r=reach(air.q,c.M.target_fpm,FACE.area);on.air=air;on.at=FACE.z+x;on.flame.position.set(.05,FACE.y-.42,on.at);on.dome.visible=on.hood&&r>.05;on.dome.scale.set(FACE.w/2+r*.7,FACE.h/2+r*.7,r);on.dome.position.set(0,FACE.y,FACE.z);on.dome.material.color.set(r>=x?'#3fe0a0':'#ffb347');
 if(card){card.querySelector('.facts').innerHTML=facts(air);card.querySelector('label[for=airx] b').textContent=air.x+' in';card.querySelector('label[for=airq] b').textContent=num(air.q)+' cfm'}}
function draw(air,t,dt){
 if(!on)return;const D=Math.max(dt||0,0),steps=dt===0?90:1,h=dt===0?.05:D;
 for(let s=0;s<steps;s++)for(const b of on.bits){
  b.age+=h;if(b.age>4.5||b.y===0){b.age=b.y===0?b.age%4.5:0;b.x=.05+(b.seed-.5)*.1;b.y=FACE.y-.2;b.z=on.at;b.in=false}
  if(b.in)continue;const dx=b.x*.35,dy=FACE.y-b.y,dz=FACE.z-b.z,d=Math.hypot(dx,dy,dz)||.01,v=on.hood?speed(on.air.q,Math.max(.12,d),FACE.area)/60:0,up=1.15*Math.exp(-b.age*.35)+.35,w=Math.sin(b.age*3+b.seed*20)*.18;
  b.x+=(-dx/d*v+w)*h;b.y+=(dy/d*v+up)*h;b.z+=(dz/d*v+Math.cos(b.age*2.6+b.seed*31)*.1)*h;
  if(on.hood&&b.z<=FACE.z+.06&&Math.abs(b.y-FACE.y)<FACE.h/2+.3)b.in=true;b.z=Math.max(b.z,FACE.z+.04);if(b.y>on.H-.4)b.y=on.H-.4}
 on.bits.forEach((b,i)=>{const k=b.in?0:(.5+b.age*.62)*Math.min(1,b.age*4)*(1-Math.max(0,b.age-3.6)/.9);on.puff.setMatrixAt(i,on.M.makeScale(k,k,k).setPosition(b.x,b.y,b.z))});on.puff.instanceMatrix.needsUpdate=true;on.flame.scale.y=1+Math.sin(t*31)*.08}
function close(){if(!on)return;on.g.removeFromParent();on.g.traverse(m=>{m.geometry?.dispose();m.material?.dispose()});on=null}
return{speed,need,reach,FACE,card,tune,draw,close}});
