/* Lab Design Studio 3D view. Shows the layout as a real room and lets you work in it: point, pick up, slide, turn and drop.
   The room is studio/room.js, the equipment is rig/gear/lab*.js, and light, camera and picture are the shared rig. */
(function(){
'use strict';
const E=StudioEngine,T=THREE,PI=Math.PI,RAD=PI/180,V=Rig.V,mix=(a,b,t)=>a+(b-a)*t,clamp=Rig.clamp;
const chosen=it=>{const o={};for(const [k,v] of Object.entries(E.choices(it)))o[k]=v.v;return o};
const INK={ok:'#3ddcf7',bad:'#ff5b40',soft:'#3ddcf7',good:'#46e08a',warn:'#ffc04a'};

/** Glowing shapes on the floor: a filled zone, a round turning space, or a ring at a set distance from a piece. */
const padGeo=new T.PlaneGeometry(1,1).rotateX(-PI/2);
function pad(c,hs,ft,room,o={}){
 const m=new T.Mesh(padGeo,new T.ShaderMaterial({transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,uniforms:{c:{value:new T.Color(o.color||INK.ok)},at:{value:new T.Vector2(...c)},hs:{value:new T.Vector2(...hs)},ft:{value:ft},room:{value:new T.Vector2(room.w/2,room.d/2)},fill:{value:o.fill??.2},k:{value:1},t:Rig.clock,bad:{value:o.bad?1:0}},
  vertexShader:'varying vec2 p;void main(){vec4 q=modelMatrix*vec4(position,1.);p=q.xz;gl_Position=projectionMatrix*viewMatrix*q;}',
  fragmentShader:`uniform vec3 c;uniform vec2 at,hs,room;uniform float ft,fill,k,t,bad;varying vec2 p;void main(){
   vec2 q=abs(p-at)-hs;float d=length(max(q,0.))+min(max(q.x,q.y),0.)-ft,w=max(fwidth(d),.001);if(d>.12||abs(p.x)>room.x||abs(p.y)>room.y)discard;
   float line=1.-smoothstep(.05,.05+w*1.5,abs(d+.06)),glow=exp(d*1.7);float s=bad*step(.5,fract((p.x+p.y)*.7-t*.35))*.16;
   gl_FragColor=vec4(c*1.25,clamp(line*.95+glow*fill*1.7+fill*.5+s*step(d,0.),0.,1.)*k);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
  }`}));
 m.scale.set((hs[0]+ft)*2+.6,1,(hs[1]+ft)*2+.6);m.position.set(c[0],.03+(o.y||0),c[1]);m.renderOrder=2;m.userData.ghost=m.userData.loose=true;m.raycast=()=>{};return m}
/** A walking route: chevrons that run along the floor. */
function trail(pts,o={}){
 const pos=[],uv=[],idx=[],hw=o.w||.34;let len=0;
 for(let i=0;i<pts.length;i++){const a=pts[Math.max(0,i-1)],b=pts[Math.min(pts.length-1,i+1)],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,nx=-(b[1]-a[1])/l,nz=(b[0]-a[0])/l;if(i)len+=Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]);
  pos.push(pts[i][0]+nx*hw,0,pts[i][1]+nz*hw,pts[i][0]-nx*hw,0,pts[i][1]-nz*hw);uv.push(len,0,len,1);if(i){const k=i*2;idx.push(k-2,k,k-1,k-1,k,k+1)}}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);
 const m=new T.Mesh(g,new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-6,uniforms:{c:{value:new T.Color(o.color||INK.ok)},t:Rig.clock},vertexShader:'varying vec2 q;void main(){q=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`uniform vec3 c;uniform float t;varying vec2 q;void main(){float y=abs(q.y-.5)*2.,s=fract(q.x*.55+y*.42-t*1.3),a=smoothstep(.02,.1,s)*(1.-smoothstep(.42,.52,s));gl_FragColor=vec4(c*1.5,max(a*.95,.24)*(1.-smoothstep(.86,1.,y)));
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
  }`}));m.position.y=o.y||.06;m.renderOrder=3;m.frustumCulled=false;m.userData.ghost=m.userData.loose=true;m.raycast=()=>{};return m}
/** Round the corners of a route so the ribbon does not fold. */
function soften(pts,r=.9){const out=[pts[0]];for(let i=1;i<pts.length-1;i++){const p=pts[i],a=pts[i-1],b=pts[i+1],la=Math.hypot(a[0]-p[0],a[1]-p[1]),lb=Math.hypot(b[0]-p[0],b[1]-p[1]);if(la<.01||lb<.01)continue;const q=Math.min(r,la/2,lb/2),s=[p[0]+(a[0]-p[0])*q/la,p[1]+(a[1]-p[1])*q/la],e=[p[0]+(b[0]-p[0])*q/lb,p[1]+(b[1]-p[1])*q/lb];for(let k=0;k<=4;k++){const t=k/4,u=1-t;out.push([u*u*s[0]+2*u*t*p[0]+t*t*e[0],u*u*s[1]+2*u*t*p[1]+t*t*e[1]])}}out.push(pts[pts.length-1]);return out}

function View3D(host,app){
 const LABEL='3D view of the lab. Drag a piece to move it. Drag the floor to turn the room. With a piece selected the arrow keys slide it, R turns it and Delete removes it.';
 const rig=Rig.open(host,{look:'shop',fov:30,outline:false,wheel:true,label:LABEL,canPoint:n=>n&&n!=='the-room',light:{sky:'#0a131b',haze:'#14232e',env:.86,exposure:1.02,key:['#fff1dd',2.55,-.55,1.25,.62],rim:['#a9d4f5',.8,.9,.7,-1],hemi:['#dcebf5','#3c4348',.72],floor:'#7d8587',mirror:.62}});if(!rig)return null;
 const room=StudioRoom(rig),set=Rig.Lab.batch(rig.world),pieces=new Map,over=new T.Group,none=new T.MeshBasicMaterial({visible:false}),canvas=rig.canvas,cam=rig.cam;rig.world.add(over);over.userData.ghost=true;
 rig.limits.low=7;rig.limits.high=89;rig.limits.near=5;
 /** A label that is never faded, even when something stands in front of its spot. */
 const label=(...a)=>{const t=rig.tag(...a);t.top=true;return t};
 let L=app.layout(),mode='orbit',vis=false,placed=false,stirring=false,held=null,running=false,tools=null,tip=null,pins=new Map,gapTags=[],calm=()=>Rig.calm();
 const eye={x:0,y:5.3,z:0,yaw:0,pitch:-.05,fov:62};

 /* ---------- pieces ---------- */
 const X=it=>it.x-L.room.w/2,Z=it=>it.y-L.room.d/2;
 function put(p){const n=p.now;p.h.place(n.x,n.lift,n.z,n.turn,n.k);p.box.position.set(n.x,n.lift+p.box.userData.up,n.z);p.box.rotation.y=n.turn;if(p.ghost){p.ghost.position.set(n.x,n.lift,n.z);p.ghost.rotation.y=n.turn;p.ghost.scale.setScalar(n.k)}}
 function make(it,o){
  const q=E.props(it),h=set.add(it.t,o),bw=Math.max(q.w,1.3),bh=q.h<6||q.h>7.9?q.h:q.h,wall=E.def(it).wall,y0=['extinguisher','alarm','monitor','shutoff','sink'].includes(it.t)?Math.max(0,q.h-3):0,box=new T.Mesh(new T.BoxGeometry(bw,bh-y0+.4,Math.max(q.d,wall?.9:1)),none);
  box.userData={part:it.id,up:(bh+y0)/2+.1,loose:true};rig.world.add(box);return{id:it.id,t:it.t,o,h,box,ghost:null,now:{x:X(it),z:Z(it),turn:-it.r*RAD,lift:0,k:1},want:null}}
 function ghost(p){if(!p)return null;if(!p.ghost){p.ghost=new T.Mesh(outline(p.t,p.o),none.clone());p.ghost.material.visible=true;p.ghost.layers.disable(0);p.ghost.userData.loose=p.ghost.userData.ghost=true;p.ghost.raycast=()=>{};rig.world.add(p.ghost);put(p)}return p.ghost}
 const shapes=new Map;function outline(t,o){const k=t+JSON.stringify(o);if(!shapes.has(k))shapes.set(k,Rig.form.merge(Rig.Lab.list(t,o).filter(s=>!s.fine||s.skin==='@print').map(s=>[s.geo,s.spin?new T.Matrix4().makeTranslation(...s.spin.at.map(v=>v/12)):new T.Matrix4()])));return shapes.get(k)}
 function shed(p){p.h.drop();rig.world.remove(p.box);p.box.geometry.dispose();if(p.ghost){for(const k of ['hover','want','bad','good'])rig.mark(k,[]);rig.world.remove(p.ghost)}pieces.delete(p.id)}
 /** Match the 3D pieces to the layout. `fresh` lets a whole new lab drop into place. */
 function sync(fresh){
  L=app.layout();const seen=new Set;let n=0;
  for(const it of L.items){seen.add(it.id);const o=chosen(it),key=it.t+JSON.stringify(o);let p=pieces.get(it.id),was=null;if(p&&p.key!==key){was=p.now;shed(p);p=null}
   const to={x:X(it),z:Z(it),turn:-it.r*RAD};
   if(!p){p=make(it,o);p.key=key;pieces.set(it.id,p);if(was)Object.assign(p.now,was);else if(!calm()&&vis&&(fresh||!held)){p.now.lift=fresh?3.2:1.6;p.now.k=.001;p.wait=fresh?Math.min(1200,n++*(fresh===true?16:fresh)):0}p.want={...to,lift:0,k:1};if(calm())Object.assign(p.now,p.want);put(p)}
   else{to.turn=p.now.turn+((((to.turn-p.now.turn)/RAD%360)+540)%360-180)*RAD;p.want={...p.want,...to};if(!vis||calm())Object.assign(p.now,p.want);put(p)}}
  for(const p of [...pieces.values()])if(!seen.has(p.id))shed(p);stir()}
 // The stage must not be woken from inside one of its own frames: it would ask for two frames each time. So wait until the frame is over.
 let due=false;const redraw=(ms=160)=>{if(due)return;due=true;queueMicrotask(()=>{due=false;rig.shade();rig.wake(ms)})};
 /** Slide everything toward where it should be. Frames stop when nothing is moving. */
 function stir(){
  if(stirring||!vis)return;stirring=true;rig.tick(dt=>{let busy=running||!!held;
   for(const p of pieces.values()){if(running)p.h.run(dt);if(!p.want)continue;if(p.wait>0){p.wait-=dt*1000;busy=true;continue}const n=p.now,w=p.want;let far=0;for(const [k,v] of [['x',22],['z',22],['turn',13],['lift',11],['k',12]]){const d=w[k]-n[k];if(Math.abs(d)>.0015){n[k]+=d*(1-Math.exp(-dt*v));far=1}else n[k]=w[k]}if(far){put(p);redraw();busy=true}}
   if(!busy)stirring=false;return busy})}

 /* ---------- what is drawn on the floor ---------- */
 const at=(x,y)=>[x-L.room.w/2,y-L.room.d/2];
 function lay(m,o={}){
  const color=o.color||(m.bad?INK.bad:INK.ok);
  if(m.k==='path'&&m.pts&&m.pts.length>1)over.add(trail(soften(m.pts.map(p=>at(...p))),{color}));
  if(m.k==='zone')over.add(pad(at((m.r.x0+m.r.x1)/2,(m.r.y0+m.r.y1)/2),[(m.r.x1-m.r.x0)/2,(m.r.y1-m.r.y0)/2],0,L.room,{color,bad:m.bad,fill:o.fill}));
  if(m.k==='circle')over.add(pad(at(...m.c),[0,0],m.r,L.room,{color,bad:m.bad,fill:o.fill}));
  if(m.k==='ring')over.add(pad(at((m.r.x0+m.r.x1)/2,(m.r.y0+m.r.y1)/2),[(m.r.x1-m.r.x0)/2,(m.r.y1-m.r.y0)/2],m.ft,L.room,{color,bad:m.bad,fill:.035}))}
 function clean(){for(const m of [...over.children]){over.remove(m);if(m.geometry!==padGeo)m.geometry.dispose();m.material.dispose()}}
 const texts=[];const word=(p,h,cls)=>texts.push(label(p,h,{cls:'note '+(cls||''),dy:-14,top:true}));
 /** Who is standing in a zone that should be clear. */
 function blockers(m,own){const box=m.k==='zone'?m.r:m.k==='circle'?{x0:m.c[0]-m.r,x1:m.c[0]+m.r,y0:m.c[1]-m.r,y1:m.c[1]+m.r}:null;if(!box)return[];
  return L.items.filter(o=>o.id!==own&&E.solid(o)&&(m.k==='zone'?E.hits(box,E.rect(o)):(()=>{const r=E.rect(o);return Math.hypot(Math.max(r.x0-m.c[0],0,m.c[0]-r.x1),Math.max(r.y0-m.c[1],0,m.c[1]-r.y1))<m.r-.01})()))}
 function overlay(){
  if(!L)return;clean();for(const t of texts.splice(0))t.remove();for(const t of gapTags.splice(0))t.remove();const s=app.state(),names=app.names();
  if(mode==='orbit'){
   const sel=L.items.find(i=>i.id===s.sel);
   if(sel&&!(s.marks||[]).length){for(const m of StudioPlan.needs(sel,L)){const b=blockers(m,sel.id),out=m.k==='zone'&&(m.r.x0<-.01||m.r.y0<-.01||m.r.x1>L.room.w+.01||m.r.y1>L.room.d+.01),bad=b.length>0||out;lay({...m,bad});if(bad&&m.k!=='ring'&&(m.label||b.length)){const c=m.k==='zone'?[(m.r.x0+m.r.x1)/2,(m.r.y0+m.r.y1)/2]:m.c,[x,z]=at(clamp(c[0],1,L.room.w-1),clamp(c[1],1,L.room.d-1));word([x,.3,z],b.length?`${names[b[0].id]} is in the way`:'The wall is in the way','bad')}else if(m.label&&held){const c=m.k==='zone'?[(m.r.x0+m.r.x1)/2,(m.r.y0+m.r.y1)/2]:m.k==='circle'?m.c:null;if(c){const [x,z]=at(...c);word([x,.3,z],m.label)}}}
    if(held&&E.solid(sel))for(const g of StudioPlan.gaps(sel,L)){const a=at(...g.p0),b=at(...g.p1);over.add(trail([a,b],{color:g.tight?INK.bad:'#dff6ff',w:.07,y:.08}));if(g.ft<24)gapTags.push(label([(a[0]+b[0])/2,.2,(a[1]+b[1])/2],StudioPlan.inches(g.ft),{cls:'gap'+(g.tight?' bad':''),dy:-8,top:true}))}}
   if(s.clear)for(const i of L.items)if(i!==sel&&(['panel','eyewash'].includes(i.t)||E.has(i,'station:accessible')))for(const m of StudioPlan.needs(i,L))lay({...m,bad:blockers(m,i.id).length>0},{fill:.12})}
  for(const m of s.marks||[]){lay(m);if(m.label&&mode==='orbit'){const c=m.k==='path'?m.pts[Math.floor(m.pts.length/2)]:m.k==='circle'?m.c:m.r?[(m.r.x0+m.r.x1)/2,(m.r.y0+m.r.y1)/2]:null;if(c){const [x,z]=at(clamp(c[0],1,L.room.w-1),clamp(c[1],1,L.room.d-1));word([x,.4,z],m.label,m.bad?'bad':'')}}}
  for(const id of s.flags||[]){const p=pieces.get(id);if(p)word([p.want.x,Math.min(E.props(app.item(id)).h,8)+.7,p.want.z],'Flagged','bad')}
  if((s.marks||[]).length&&!calm()){const n=over.children.length&&over.children[0];rig.tick(()=>!!(n&&n.parent===over&&vis))}
  rig.wake()}
 let shown='';
 function mark(){
  if(!L||!vis)return;const s=app.state(),sel=pieces.get(s.sel);
  rig.mark('want',sel&&mode==='orbit'?[ghost(sel)]:[]);rig.mark('bad',(s.bad||[]).map(id=>ghost(pieces.get(id))).filter(Boolean));
  const html=sel&&mode==='orbit'&&app.tools?app.tools(s.sel):'';if(html!==shown){shown=html;tools?.remove();tools=html?label(()=>{const p=pieces.get(app.state().sel);if(!p)return V();return V(p.now.x,p.now.lift+Math.min(E.props(app.item(p.id)).h,9)+.5,p.now.z)},html,{cls:'tools3',top:true,dy:-26}):null}
  overlay()}

 /* ---------- picking up and moving ---------- */
 const ray=new T.Raycaster,ndc=new T.Vector2,plane=new T.Plane(V(0,1,0),0),P=V();
 function aim(x,y){const r=canvas.getBoundingClientRect();ndc.set((x-r.left)/r.width*2-1,1-(y-r.top)/r.height*2);ray.setFromCamera(ndc,cam);return ray.ray}
 /** The spot in the room under the pointer, in layout feet. Wall pieces follow the wall they are over. */
 function under(x,y,lift=0,wall=false){
  const r=aim(x,y),{w,d,h}=L.room;plane.constant=-lift;const g=r.intersectPlane(plane,P)?[P.x+w/2,P.z+d/2]:null;
  if(wall){let best=null;for(const [ax,s] of [['x',1],['x',-1],['z',1],['z',-1]]){const edge=s*(ax==='x'?w:d)/2,v=r.direction[ax];if(v*s<=0)continue;const t=(edge-r.origin[ax])/v;if(t<=0)continue;const q=r.at(t,V());if(q.y<-1||q.y>Math.min(h,12)||Math.abs(q[ax==='x'?'z':'x'])>(ax==='x'?d:w)/2)continue;if(!best||t<best.t)best={t,p:[q.x+w/2,q.z+d/2]}}if(best)return best.p}
  return g}
 rig.downs.push((h,e)=>{
  if(mode!=='orbit')return null;if(e.button||e.shiftKey||e.ctrlKey||e.metaKey)return null;const it=h&&h.name&&app.item(h.name);if(!it)return null;
  const touch=e.pointerType==='touch';if(!app.can(it)||touch&&app.state().sel!==it.id)return null;
  const wall=E.def(it).wall,y0=wall?0:clamp(h.point.y,0,6),s=under(e.clientX,e.clientY,y0,wall)||[it.x,it.y],off=[it.x-s[0],it.y-s[1]],from={x:it.x,y:it.y,r:it.r},p=pieces.get(it.id);let live=false,last='';
  return{move(e,dx,dy){if(!live){if(Math.hypot(dx,dy)<5)return;live=true;held=it.id;if(app.state().sel!==it.id)app.select(it.id);rig.mark('hover',[]);tip?.remove();tip=null;host.classList.add('moving');app.dragging(it);p.want.lift=wall?0:.35}
    const q=under(e.clientX,e.clientY,y0,wall);if(!q)return;it.x=q[0]+(wall?0:off[0]);it.y=q[1]+(wall?0:off[1]);E.settle(it,L.room);const k=[it.x,it.y,it.r].join();if(k!==last){last=k;const turn=-it.r*RAD;p.want={...p.want,x:X(it),z:Z(it),turn:p.now.turn+((((turn-p.now.turn)/RAD%360)+540)%360-180)*RAD};const clash=E.solid(it)&&L.items.some(o=>o!==it&&E.solid(o)&&E.hits(E.rect(it),E.rect(o)));rig.mark('bad',clash?[ghost(p)]:[]);rig.mark('want',clash?[]:[ghost(p)]);overlay();app.sliding&&app.sliding(it)}stir()},
   up(e){host.classList.remove('moving');if(!live){app.select(it.id);return}held=null;p.want.lift=0;stir();if(e.type==='pointercancel'){Object.assign(it,from);sync();mark()}else if(it.x!==from.x||it.y!==from.y||it.r!==from.r)app.moved(it);else mark()}}});
 let last=[0,0];canvas.addEventListener('pointerdown',e=>last=[e.clientX,e.clientY]);
 rig.on('pick',n=>{if(mode!=='orbit')return;const id=n&&n!=='the-room'&&app.item(n)?n:null;if(!id&&app.floor){const p=under(...last);if(p&&app.floor(p))return}app.select(id)});
 rig.on('hover',n=>{const p=mode==='orbit'&&!held&&n&&pieces.get(n);rig.mark('hover',p&&n!==app.state().sel?[ghost(p)]:[]);tip?.remove();tip=null;if(p&&n!==app.state().sel){const it=app.item(n);if(it)tip=label(()=>V(p.now.x,Math.min(E.props(it).h,9)+.3,p.now.z),app.names()[n],{cls:'tip',top:true,dy:-16})}app.hovered&&app.hovered(p?n:null)});
 /* Keys. They reach the piece first, then the camera. Arrows follow the way you are facing. */
 host.addEventListener('keydown',e=>{
  if(e.target!==canvas)return;if(mode!=='orbit')return;
  const it=app.item(app.state().sel);if(!it)return;let k=e.key;const i=['ArrowUp','ArrowRight','ArrowDown','ArrowLeft'].indexOf(k);
  if(i>=0)k=['ArrowUp','ArrowRight','ArrowDown','ArrowLeft'][(i-Math.round(rig.view().yaw/90)%4+8)%4];
  if(app.key({key:k,shiftKey:e.shiftKey,ctrlKey:e.ctrlKey,metaKey:e.metaKey},it)){e.preventDefault();e.stopPropagation()}},true);

 /* ---------- the camera ---------- */
 // The rig measures its box a moment after it opens, so the first look at the room asks the box itself.
 const box=()=>host.clientWidth?[host.clientWidth,host.clientHeight]:rig.size();
 /** How far back the whole room fits in the free part of the picture. */
 function reach(yaw,pitch,top=7){
  const {w,d}=L.room,[W,H]=box(),q=app.pad?app.pad():{l:0,r:0,t:0,b:0},tv=Math.tan(30*RAD/2),th=tv*W/H,fw=Math.max(.3,1-(q.l+q.r)/W),fh=Math.max(.3,1-(q.t+q.b)/H),a=yaw*RAD,b=pitch*RAD;let D=0;
  for(const x of [-w/2-.6,w/2+.6])for(const z of [-d/2-.6,d/2+.6])for(const y of [-.7,top]){const r=x*Math.cos(a)-z*Math.sin(a),o=x*Math.sin(a)+z*Math.cos(a),u=(y-1.5)*Math.cos(b)-o*Math.sin(b),f=o*Math.cos(b)+(y-1.5)*Math.sin(b);D=Math.max(D,Math.abs(r)/(th*fw)+f,Math.abs(u)/(tv*fh)+f)}return D*1.03}
 /* In a low and wide space the room is seen flatter and more from its long side, and so it is larger. */
 const angle=()=>{const [W,H]=box(),q=app.pad?app.pad():{l:0,r:0,t:0,b:0};return W<H?{yaw:-38,pitch:46}:(W-q.l-q.r)/Math.max(80,H-q.t-q.b)>2.6?{yaw:-21,pitch:29}:{yaw:-30,pitch:36}};
 function home(ms,o){const v={...angle(),...o};rig.limits.far=Math.max(160,reach(v.yaw,30)*1.6);return rig.fly({at:[0,1.5,0],...v,dist:reach(v.yaw,v.pitch)/aspectFix()},ms)}
 // The rig pulls back by itself for covered margins and tall screens. `reach` has already allowed for both, so take that out again.
 const aspectFix=()=>{const [W,H]=rig.size(),q=app.pad?app.pad():{l:0,r:0,t:0,b:0},fw=Math.max(80,W-q.l-q.r),fh=Math.max(80,H-q.t-q.b);return H/fh*Math.max(1,Math.min(2.2,1.5*fh/fw))};
 rig.on('frame',dt=>{
  if(!L)return;const v=rig.view(),[,H]=rig.size();if(mode!=='orbit')pose();
  set.fine(mode!=='orbit'||H/(2*Math.tan(15*RAD)*v.dist)>8.5);if(room.look(v.yaw,v.pitch,dt))redraw()});

 /* ---------- standing in the room: rig/walk.js says where the eyes are ---------- */
 function pose(){cam.clearViewOffset();const [W,H]=rig.size();cam.fov=eye.fov;cam.aspect=W/H;cam.near=.12;cam.far=260;cam.position.set(eye.x,eye.y,eye.z);cam.rotation.set(eye.pitch,eye.yaw,0,'YXZ');cam.updateProjectionMatrix();cam.updateMatrixWorld()}

 function build(fresh){L=app.layout();const f=room.build(L,mode!=='orbit');sync(fresh||f&&!pieces.size);mark();rig.wake()}
 const view={rig,room,set,canvas,eye,pieces,mode:()=>mode,build,
  show(v){vis=v;rig.pause(!v);if(!v)return;build(!pieces.size);view.pad();if(!placed){placed=true;home(0)}},
  refresh(fresh){if(vis)build(fresh);else L=app.layout()},mark(){if(vis)mark()},render(){rig.wake()},
  pad(){const q=app.pad?app.pad():{l:0,r:0,t:0,b:0};rig.pad({left:q.l,right:q.r,top:q.t,bottom:q.b,_l:q.l,_r:q.r,_t:q.t,_b:q.b})},
  orbit(ms){const was=mode;mode='orbit';if(was!=='orbit'){cam.fov=30;cam.rotation.order='XYZ';if(vis)build();home(0)}else home(ms)},home,
  zoom(f){if(mode==='orbit')rig.zoom(1/f)},
  /** Go to eye level. After this the walk engine moves the eyes with look(). */
  enter(){mode='eye';L=app.layout();rig.jump({at:[0,4,0],dist:9});if(vis)build()},look(p){Object.assign(eye,p)},
  /** Lean toward new pieces without leaving the room. */
  lean(ids){if(mode!=='orbit'||calm())return;const l=ids.map(id=>app.item(id)).filter(Boolean);if(!l.length)return;const [x,z]=at(l.reduce((n,i)=>n+i.x,0)/l.length,l.reduce((n,i)=>n+i.y,0)/l.length),v=angle();rig.fly({at:[x*.55,1.5,z*.55],yaw:v.yaw+clamp(-x*.5,-14,14),pitch:v.pitch-4,dist:reach(v.yaw,v.pitch)/aspectFix()*.78,home:false},1100)},
  /** Every piece lights up green for a moment. */
  glow(){const g=[...pieces.values()].map(ghost).filter(Boolean);rig.mark('good',g);setTimeout(()=>rig.mark('good',[]),calm()?900:1500);home(1400)},
  /** Fly to a finding, a piece or a place. */
  visit(ids,marks=[],o={}){if(mode!=='orbit')view.orbit(0);const b={x0:1e9,y0:1e9,x1:-1e9,y1:-1e9},add=(x0,y0,x1,y1)=>{b.x0=Math.min(b.x0,x0);b.y0=Math.min(b.y0,y0);b.x1=Math.max(b.x1,x1);b.y1=Math.max(b.y1,y1)};let face=null;
   for(const id of ids){const it=app.item(id);if(!it)continue;const r=E.rect(it);add(r.x0,r.y0,r.x1,r.y1);face=face??it.r}for(const m of marks){if(m.pts)for(const p of m.pts)add(p[0],p[1],p[0],p[1]);if(m.r&&m.k==='zone')add(m.r.x0,m.r.y0,m.r.x1,m.r.y1);if(m.c)add(m.c[0]-m.r,m.c[1]-m.r,m.c[0]+m.r,m.c[1]+m.r)}
   if(b.x0>1e8)return home();b.x0=Math.max(0,b.x0);b.y0=Math.max(0,b.y0);b.x1=Math.min(L.room.w,b.x1);b.y1=Math.min(L.room.d,b.y1);const [x,z]=at((b.x0+b.x1)/2,(b.y0+b.y1)/2),size=Math.max(9,Math.hypot(b.x1-b.x0,b.y1-b.y0)),big=reach(-30,38);
   // Look at the front of the piece, from inside the room.
   const [fx,fz]=face===null?[0,1]:E.FACE[face],yaw=o.yaw??Math.atan2(fx+(-x/L.room.w)*.5,fz+(-z/L.room.d)*.5)/RAD-(ids.length>1?0:18);return rig.fly({at:[x,1.8,z],yaw,pitch:o.pitch??clamp(26+size*.35,26,48),dist:Math.min(big,size*2.1+7)/aspectFix(),home:false})},
  /** Numbered pins where the rules fail. */
  pins(list,go){
   const seen=new Set;if(L)for(const q of list){
    seen.add(q.id);const [x,z]=at(clamp(q.at[0],.4,L.room.w-.4),clamp(q.at[1],.4,L.room.d-.4)),spot=[x,q.at[2]||0,z],[cls,on]=q.cls.split(' on');let p=pins.get(q.id);
    if(p&&p.cls!==cls){p.tag.remove();p=null}if(!p){p={cls,tag:label(spot,'',{act:()=>p.go(q.id),cls:'pin '+cls,top:true,dy:-30})};pins.set(q.id,p)}
    p.go=go;p.tag.el.classList.toggle('on',on!==undefined);if(p.spot!==spot.join()){p.spot=spot.join();p.tag.move(spot)}if(p.text!==q.n+q.label){p.text=q.n+q.label;p.tag.set(`<b>${q.n}</b><em>${q.label}</em>`);p.tag.el.setAttribute('aria-label',q.label)}}
   for(const [id,p] of pins)if(!seen.has(id)){p.tag.remove();pins.delete(id)}},
  under:(x,y,wall)=>{const el=document.elementFromPoint(x,y);if(!el||!host.contains(el)||!L)return null;const p=under(x,y,0,wall);return p&&p[0]>-3&&p[1]>-3&&p[0]<L.room.w+3&&p[1]<L.room.d+3?p:null},
  hold(id){held=id;overlay();stir()},run(on){running=on;stir()},trail,pad3:pad,at,
  /** A still picture at a chosen size. Gives back a promise of a data URL. */
  shot(w,h,o={}){
   const was=vis,style=host.getAttribute('style'),hide=host.hidden;return new Promise(done=>{host.hidden=false;host.classList.add('posing');const k=rig.stats().ratio;host.style.cssText=`position:fixed;left:0;top:0;width:${Math.round(w/k)}px;height:${Math.round(h/k)}px;z-index:-1`;
    const pads=app.pad;app.pad=null;let n=0;const off=rig.on('frame',()=>{n++;if(n===2&&mode==='orbit'&&!o.keep){vis=true;build();for(const p of pieces.values()){Object.assign(p.now,p.want);put(p)}rig.pad({left:0,right:0,top:0,bottom:0,_l:0,_r:0,_t:0,_b:0});home(0)}redraw(400);if(n<14)return;off();queueMicrotask(()=>{const url=canvas.toDataURL(o.type||'image/png',.92);app.pad=pads;host.classList.remove('posing');if(style===null)host.removeAttribute('style');else host.setAttribute('style',style);host.hidden=hide;vis=was;view.pad();done(url)})});rig.pause(false);rig.wake(900)})},
  close(){room.close();rig.close()}};
 return view}
window.StudioView3D=Object.assign(View3D,{pad,trail,soften,chosen,INK});
})();
