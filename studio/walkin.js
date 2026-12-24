/* Lab Design Studio: walk in. Turns the plan into a place for rig/walk.js and stands you in it, on foot or in a wheelchair.
   In an inspection, E flags what is in front of you. The place is plain data, so tests/studio_live.js can check it without a page. */
(function(){
'use strict';
// The order a visitor sees things in: where people work first, then what keeps them safe, then what is stored.
const TOUR=['door','instructor','station','condenser','furnace','rooftop','minisplit','coldtrainer','controls','brazing','recovery','table','whiteboard','panel','eyewash','shutoff','monitor','alarm','extinguisher','firstaid','sink','flammable','refrigerant','oxygen','fuelgas','crib','shelf'],
 SEAT={eye:3.9,r:1.25,cell:.5},FEET={eye:5.3,r:.75,cell:.5};
/** The spot `ft` in front of a piece, in feet from the middle of the room. */
const front=(E,L,it,ft)=>{const [x,y]=E.FACE[it.r],k=E.props(it).d/2+ft;return[it.x+x*k-L.room.w/2,it.y+y*k-L.room.d/2]};
/** x east, z south, the middle of the room at zero. `o`: {names, seat, verb(it), use(it), say(it)}. */
function place(E,L,o={}){
 const {w,d,h}=L.room,box=[-w/2,w/2,-d/2,d/2],[x0,x1,z0,z1]=box,names=o.names||{},seen={},stops=[],things=[];
 const {r}=o.seat?SEAT:FEET,solids=L.items.filter(E.solid).map(i=>{const q=E.rect(i);return{box:[q.x0-w/2,q.x1-w/2,q.y0-d/2,q.y1-d/2],y:[0,E.props(i).h]}}),free=(x,z)=>x>x0+r&&x<x1-r&&z>z0+r&&z<z1-r&&!solids.some(q=>x>q.box[0]-r&&x<q.box[1]+r&&z>q.box[2]-r&&z<q.box[3]+r);
 /** Where to stand for a piece: in front of it, or beside that spot when something is parked there. */
 const before=(it,ft)=>{const [fx,fy]=E.FACE[it.r];for(const f of [0,-.6,-1,1,2,3])for(const s of [0,1.5,-1.5,3,-3,4.5,-4.5]){const [x,z]=front(E,L,it,ft+f),p=[x+fy*s,z+fx*s];if(free(...p))return p}return front(E,L,it,ft)};
 const kinds=[...L.items].filter(i=>i.t!=='wall'&&i.t!=='barrier').sort((a,b)=>TOUR.indexOf(a.t)-TOUR.indexOf(b.t));
 for(const it of kinds){
  const p=E.props(it),low=p.h<4.4&&!E.def(it).wall,face=front(E,L,it,.12),high=E.def(it).wall?Math.min(4.6,Math.max(3.4,p.h*.6)):Math.min(4.6,p.h*.62),at=low?[it.x-w/2,p.h+.35,it.y-d/2]:[face[0],high,face[1]],stand=before(it,(it.t==='door'?5:E.def(it).wall?3.2:2.2)+(o.seat?.4:0)),name=names[it.id]||it.t;
  things.push({id:it.id,name,verb:()=>o.verb?o.verb(it):`Look at ${name}`,at,reach:7,stand,use:()=>o.use?o.use(it):name});
  seen[it.t]=(seen[it.t]||0)+1;if(seen[it.t]>(it.t==='station'?2:1))continue;
  // At a door you turn round and look at the room. Everywhere else you look at the piece.
  const look=it.t==='door'?[0,3.2,0]:it.t==='instructor'?null:at,f=E.FACE[it.r],away=Math.atan2(-f[0],-f[1]);stops.push({id:it.id,name,at:stand,...(look?{look}:{yaw:away,pitch:-.06}),say:()=>o.say?o.say(it):''})}
 return{...(o.seat?SEAT:FEET),rooms:[{id:'lab',name:'Lab',box,h}],floors:[{box,y:0}],walls:[[x0,z0,x1,z0,{t:.5,h}],[x0,z1,x1,z1,{t:.5,h}],[x0,z0,x0,z1,{t:.5,h}],[x1,z0,x1,z1,{t:.5,h}]],
  solids,stops,things}}
if(typeof module==='object'&&module.exports){module.exports={place,front,SEAT,FEET};return}

window.StudioWalkIn=function(app){
 const E=StudioEngine;let w=null,el=null,card=null,going=false,timer=0,seat=false;
 const world=()=>place(E,app.layout(),{names:app.names(),seat,verb:it=>app.verb(it),use:it=>{const said=app.use(it);show(it);return said},say:it=>app.about(it).note});
 const wake=()=>{if(going||!w)return;going=true;app.view().rig.tick(dt=>going=!!(w&&w.tick(dt)))};
 /** What this is, how big it is and what the rules say about it. */
 function show(it){
  clearTimeout(timer);if(!it){card.hidden=true;return}const q=app.about(it);card.innerHTML=`<b>${app.esc(q.name)}</b>${q.flag?'<em>Flagged</em>':''}<span>${app.esc(q.size)}</span><p>${app.esc(q.note)}</p>${q.learn||''}${q.found.map(f=>`<p class="warnText">${app.esc(f)}</p>`).join('')}`;card.hidden=false;timer=setTimeout(()=>{if(card)card.hidden=true},9000)}
 const api={get on(){return!!w},get walk(){return w},
  /** Stand at a piece, or at {at:[x,z],yaw}. */
  start(from,sit){
   api.stop();seat=!!sit;const view=app.view();view.enter();el=document.createElement('div');el.className='walkIn';card=document.createElement('div');card.className='walkSay';card.hidden=true;document.querySelector('.stage').append(el);
   const data=world(),start=data.stops.find(s=>s.id===(from&&from.id));
   w=Rig.walk({el,world:data,start:start?start.id:data.stops[0]&&data.stops[0].id,label:seat?'The lab from a wheelchair':'The lab at eye level',calm:()=>Rig.calm(),wake,pose:p=>view.look(p),fov:()=>innerWidth<innerHeight?76:62,
    tip:app.tip(seat),
    on:{stop:s=>{const it=app.item(s.id);if(it)show(it)},leave:()=>app.leave(),foot:()=>window.Sfx&&Sfx.step&&Sfx.step()}});
   el.append(card);if(from&&from.at)w.put({x:from.at[0],z:from.at[1],yaw:from.yaw||0,pitch:-.05});else if(from&&!start&&from.t){const [x,z]=front(E,app.layout(),from,2.2);w.put({x,z,yaw:Math.atan2(x,z),pitch:-.05})}
   document.querySelector('#app').dataset.walk=seat?'sit':'stand';wake();w.focus()},
  stop(){if(!w)return;clearTimeout(timer);w.dispose();el.remove();w=el=card=null;delete document.querySelector('#app').dataset.walk},
  changed(){if(w)w.set(world())}};
 return api};
})();
