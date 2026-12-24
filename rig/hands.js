/* The rig, part 7: hands. Turn a valve, slide a panel, carry a tool to where it belongs.

   const h=Rig.hands(rig);
   h.turn('suctionValve',{axis:'y',min:0,max:1,turns:2,value:0,on:v=>{}})     drag around or sideways to turn. Gives back {set,value,off}. locked:()=>true holds it still, here and in carry.
   h.carry(tool,{spots:{suction:[x,y,z],liquid:()=>vector},near:(name)=>{},drop:(name)=>{}})
        drag a tool. A ring shows each spot it can go. It is drawn in when the pointer comes close to a ring (px, 78 on screen), so depth never gets in the way.
        turn:(name,tool)=>{} sets how it sits there, move:tool=>{} runs as it moves (a hose follows), grip:'Drag me' is the word on it.
        The word stands beside the thing, on the side away from the rings when that has room, and can be dragged like the thing itself. tag:[dx,dy] puts it somewhere else, in pixels from the middle. It fades while the thing is in the hand and comes back if there is more to do. The same goes for turn.
        On a touch screen the tool rides a little above the finger, so it can be seen.
   h.press('contactor',()=>{})          a tap.
   Each one hands back off(). Whatever can be done by hand here must also have a button or slider on the page; rig/play.js adds those. */
(function(){
'use strict';
const T=THREE,Rig=window.Rig,V=Rig.V,clamp=Rig.clamp;
Rig.hands=rig=>{
 const plane=new T.Plane(),ray=new T.Raycaster(),ndc=new T.Vector2(),P=V(),Q=V(),W=V();
 const at=e=>{const r=rig.canvas.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top,r.width,r.height]};
 const aim=e=>{const [x,y,w,h]=at(e);ndc.set(x/w*2-1,1-y/h*2);ray.setFromCamera(ndc,rig.cam);return ray.ray};
 /** Where a place in the scene shows on the canvas. */
 const seen=v=>{const r=rig.canvas.getBoundingClientRect();Q.copy(v).project(rig.cam);return Q.z<1?[(Q.x+1)/2*r.width,(1-Q.y)/2*r.height]:[-1e5,-1e5]};
 const inside=(o,x)=>{while(o){if(o===x)return true;o=o.parent}return false},listen=f=>{rig.downs.unshift(f);return()=>{const i=rig.downs.indexOf(f);if(i>=0)rig.downs.splice(i,1)}};
 /** What can be seen of a thing, piece by piece. Each has its own box, also when the thing is loose and never part of the machine. */
 const solid=o=>{const l=[];o.updateWorldMatrix(true,true);o.traverseVisible(m=>{if(!m.isMesh||m.userData.shell||m.userData.ghost||!m.geometry)return;if(!m.geometry.boundingBox)m.geometry.computeBoundingBox();l.push(m.geometry.boundingBox.clone().applyMatrix4(m.matrixWorld))});return l};
 /** The word on something that can be moved. */
 const word=(where,text,thing,o,side=true)=>{const t=rig.tag(where,text,{cls:'grip',side,box:()=>solid(thing),...(o.tag?{dx:o.tag[0],dy:o.tag[1]}:{})});t.top=true;return t},onWord=(t,e)=>{if(!t||!t.el.isConnected||t.el.style.visibility==='hidden')return false;const r=t.el.lastChild.getBoundingClientRect();return e.clientX>r.left-8&&e.clientX<r.right+8&&e.clientY>r.top-8&&e.clientY<r.bottom+8};
 const spotOf=s=>typeof s==='function'?spotOf(s()):Array.isArray(s)?W.clone().set(...s):s.isVector3?s:rig.middle(s);
 return{
  turn(name,o={}){const p=rig.part(name),ax=o.axis||'y',min=o.min??0,max=o.max??1,rest=p.userData.rest0?.[ax]??p.rotation[ax],turns=(o.turns??1)*Math.PI*2*(o.back?-1:1);p.userData.rest0={...(p.userData.rest0||{}),[ax]:rest};let v=o.value??min;
   const put=()=>{p.rotation[ax]=rest+(v-min)/(max-min)*turns;rig.shade()};put();const grip=o.grip===false?null:word(()=>rig.middle(p),o.grip||'Drag to turn',p,o),held=on=>grip?.el.classList.toggle('held',on);let gone=false,back=0;
   const c={set(x,quiet){v=clamp(x,min,max);put();if(!quiet)o.on?.(v)},get value(){return v}},stop=listen((h,e)=>{if(o.locked?.())return null;const [x,y]=at(e),g=seen(rig.middle(p));if(!(h&&inside(h.object,p))&&!onWord(grip,e)&&Math.hypot(g[0]-x,g[1]-y)>(e.pointerType==='touch'?44:26))return null;const s=v;clearTimeout(back);held(true);return{move:(e2,dx,dy)=>c.set(s+(dx-dy)/(o.travel||260)*(max-min)),up:()=>{o.done?.(v);back=setTimeout(()=>{if(!gone&&!o.locked?.())held(false)},1600)}}});c.off=()=>{gone=true;clearTimeout(back);stop();grip?.remove()};return c},
  press(name,f){return{off:listen((h,e)=>{if(!h||!inside(h.object,rig.part(name)))return null;return{move(){},up:e2=>{if(Math.hypot(e2.clientX-e.clientX,e2.clientY-e.clientY)<8)f()}}})}},
  carry(tool,o={}){
   let on=null,busy=false,gone=false;const range=o.px??78,reach=o.reach??.3,home=o.home?V(...o.home):tool.position.clone(),keys=Object.keys(o.spots),where=k=>spotOf(o.spots[k]);
   const dots=keys.map(k=>[k,rig.tag(()=>where(k),'',{cls:'spot',bare:true})]),grip=word(()=>tool.position,o.grip||'Drag me',tool,o,()=>{const x=seen(tool.position)[0];return keys.reduce((a,k)=>a+seen(where(k))[0]-x,0)>0?'l':'r'});
   const nearest=(x,y)=>{let best=null,d=range;for(const k of keys){const q=seen(where(k)),m=Math.hypot(q[0]-x,q[1]-y);if(m<d){d=m;best=k}}return[best,d]},close=()=>keys.find(k=>where(k).distanceTo(tool.position)<reach)||null;
   const light=k=>{for(const [n,t] of dots)t.el.classList.toggle('near',n===k)};
   const c={get on(){return on},/** Every spot by name, and where it is now. */ places:()=>Object.fromEntries(keys.map(k=>[k,where(k).clone()])),/** The room the thing itself takes, null when it cannot be seen. */ box:()=>{const l=solid(tool);return l.length?l.reduce((a,b)=>a.union(b)):null},
    /** Put it on a spot without dragging. No name sends it home. */
    go(k,ms=700){const from=tool.position.clone(),to=k?where(k).clone():home;on=k||null;grip.el.classList.toggle('held',!!k);o.turn?.(k||null,tool);return rig.go(ms,t=>{tool.position.lerpVectors(from,to,t);tool.position.y+=Math.sin(t*Math.PI)*(ms>400?.25:0);o.move?.(tool)}).then(()=>{tool.position.copy(to);o.move?.(tool);rig.shade();if(k&&!gone)o.drop?.(k)})},
    off(){if(gone)return;gone=true;stop();for(const [,t] of dots)t.remove();grip.remove()}};
   const stop=listen((h,e)=>{
    if(gone||busy||o.locked?.())return null;const [x,y]=at(e),g=seen(tool.position),held=h&&inside(h.object,tool),finger=e.pointerType==='touch';if(!held&&!onWord(grip,e)&&Math.hypot(g[0]-x,g[1]-y)>(finger?54:36))return null;
    const start=tool.position.clone(),grab=held?h.point.clone():start.clone();plane.setFromNormalAndCoplanarPoint(rig.cam.getWorldDirection(V()).negate(),grab);const off=start.clone().sub(held?grab:aim(e).intersectPlane(plane,P)||grab);let was=null,moved=false;on=null;grip.el.classList.add('held');
    return{move:(e2,dx,dy)=>{const lift=finger?Math.min(34,Math.hypot(dx,dy)*.6):0,see={clientX:e2.clientX,clientY:e2.clientY-lift};if(!aim(see).intersectPlane(plane,P))return;moved=true;const [mx,my]=at(see),[k,d]=nearest(mx,my),to=P.clone().add(off);if(k)to.lerp(where(k),clamp(1.35-d/range,0,1));tool.position.copy(to);tool.position.y=Math.max(.05,tool.position.y);if(k!==was){was=k;light(k);o.near?.(k);o.turn?.(k,tool)}o.move?.(tool);rig.shade()},
     up:()=>{const k=was||(moved?close():null);busy=true;light(null);o.near?.(null);c.go(k,k?220:420).then(()=>{busy=false;if(!k)o.miss?.()})}}});
   return c}}};
})();
