/* Lab Design Studio: finds a change that settles a finding, and proves it with the same check the student runs.
   It tries the small things first: another option, a short move, a turn. Then it tries adding a piece or a fan. Nothing here knows a rule by heart.
   A change counts only if the rule passes afterward and no other rule gets worse. */
(function(root,make){if(typeof module==='object'&&module.exports)module.exports=make();else root.StudioFix=make()})(typeof self!=='undefined'?self:this,function(){
'use strict';
const OPEN={fail:3,warn:2,note:1},open=r=>OPEN[r.status]||0,WANT=['from_tags','to_tags','item_tags','count_tags','a_tags','b_tags','at_tags','of_tags'];
const copy=L=>({room:{...L.room},items:L.items.map(i=>({...i,o:{...i.o}}))}),inches=f=>{const i=Math.round(Math.abs(f)*12),a=Math.floor(i/12),b=i%12;return a?b?`${a} ft ${b} in`:`${a} ft`:`${b} in`};
const WALLS={0:'north',90:'east',180:'south',270:'west'};

function search(E,L0,id,packs,goals,catalog,opt={}){
 let rule=null,pack=null;for(const p of packs)for(const r of p.rules)if(r.id===id){rule=r;pack=p}
 const lone=L=>E.check(L,rule?[{...pack,rules:[rule]}]:[],[]).results.find(r=>r.id===id),whole=L=>E.check(L,packs,goals).results;
 const weight=r=>r?open(r)*1000+r.items.length*10+r.marks.filter(m=>m.bad).length:0,base=new Map(whole(L0).map(r=>[r.id,open(r)])),worse=L=>whole(L).some(r=>open(r)>(base.get(r.id)||0));
 const hit=(L,it)=>{const a=E.rect(it),flat=!E.solid(it);return L.items.some(o=>o!==it&&(flat?E.def(o).wall&&E.hits(a,E.rect(o)):(E.solid(o)||o.t==='door')&&E.hits(a,E.rect(o))))};
 const tagged=(t,o={})=>E.tags({t,o}),wants=rule?WANT.flatMap(k=>rule[k]||[]).filter(t=>t!=='*'):[];
 const change=(L,i,f)=>{const n=copy(L);f(n.items[i],n);return n};

 /** Every small change worth trying on this layout, cheapest first. */
 function ideas(L,r){
  const out=[],used=new Set(r.items),near=L.items.map((it,i)=>({it,i})).filter(({it})=>!it.lock&&(used.has(it.id)||wants.some(t=>E.tags(it).has(t))));
  const path=rule&&rule.kind==='path'||id==='overlap',far=rule&&rule.kind==='travel';
  if(path){// Anything standing within 4 ft of something else may be what pinches the route.
   for(const [i,it] of L.items.entries()){if(it.lock||!E.solid(it)||near.some(n=>n.i===i))continue;const a=E.rect(it);if(L.items.some(o=>o!==it&&(E.solid(o)||o.t==='door')&&E.gap(a,E.rect(o))<4)||a.x0<4&&a.x0>0||a.y0<4&&a.y0>0||L.room.w-a.x1<4&&L.room.w-a.x1>0||L.room.d-a.y1<4&&L.room.d-a.y1>0)near.push({it,i})}}
  for(const {it,i} of near){
   const mine=used.has(it.id)?0:1.5;
   for(const o of E.def(it).options||[]){const now=E.choices(it)[o.key].v;for(const c of o.choices)if(c.v!==now)out.push({cost:(it.t==='wall'?5:1)+mine,act:{kind:'option',id:it.id,label:o.label,to:c.label},make:()=>change(L,i,n=>{n.o[o.key]=c.v})})}
   const slide=(x,y,r0,cost)=>out.push({cost,act:{kind:'move',id:it.id,from:{x:it.x,y:it.y,r:it.r}},make:()=>change(L,i,(n,Q)=>{n.x=x;n.y=y;n.r=r0;E.settle(n,Q.room)}),room:true});
   if(E.def(it).wall){for(const w of [0,90,180,270]){const len=w%180?L.room.d:L.room.w;for(let q=1;q<len;q+=far?2:1){const x=w===270?0:w===90?L.room.w:q,y=w===0?0:w===180?L.room.d:q,d=Math.hypot(x-it.x,y-it.y);if(d>.4)slide(x,y,w,2.2+d*.12+mine)}}}
   else if(!far){const R=path?4:14,s=path?.5:1;for(let dx=-R;dx<=R;dx+=s)for(let dy=-R;dy<=R;dy+=s){const d=Math.hypot(dx,dy);if(!d||d>R||path&&dx&&dy)continue;slide(it.x+dx,it.y+dy,it.r,2+d*.35+mine)}
    for(const q of [90,180,270])out.push({cost:3.4+mine,act:{kind:'turn',id:it.id},make:()=>change(L,i,(n,Q)=>{n.r=(n.r+q)%360;E.settle(n,Q.room)}),room:true})}}
  if(rule&&(rule.kind==='travel'||rule.min||rule.max_ft)){
   const need=rule.to_tags||rule.b_tags||rule.count_tags||[],mid=L.items.filter(i=>used.has(i.id)),cx=mid.length?mid.reduce((s,i)=>s+i.x,0)/mid.length:L.room.w/2,cy=mid.length?mid.reduce((s,i)=>s+i.y,0)/mid.length:L.room.d/2;
   for(const c of catalog){const sets=[{}];for(const o of c.options||[])for(const v of o.choices)sets.push({[o.key]:v.v});const o=sets.find(o=>need.some(t=>tagged(c.id,o).has(t)));if(!o||c.id==='crib')continue;
    const drop=(x,y,r0)=>out.push({cost:7+Math.hypot(x-cx,y-cy)*.05,act:{kind:'add',t:c.id,name:c.name,how:(c.options||[]).filter(k=>o[k.key]).map(k=>k.choices.find(v=>v.v===o[k.key]).label.toLowerCase()).join(', ')},make:()=>{const n=copy(L),it=E.settle({id:'fix'+n.items.length,t:c.id,x,y,r:r0,o:{...o},lock:false},n.room);n.items.push(it);return n},added:true,room:true});
    if(c.wall){for(const w of [0,90,180,270]){const len=w%180?L.room.d:L.room.w;for(let q=2;q<len-1;q+=2)drop(w===270?0:w===90?L.room.w:q,w===0?0:w===180?L.room.d:q,w)}}else for(let x=3;x<L.room.w-2;x+=4)for(let y=3;y<L.room.d-2;y+=4)drop(x,y,0)}}
  if(rule&&rule.kind==='volume')for(let c=2000;c<=2000*Math.max(1,L.items.filter(i=>i.t==='brazing').length);c+=2000)if(c>L.room.cfm)out.push({cost:9+c/20000,act:{kind:'fan',cfm:c},make:()=>{const n=copy(L);n.room.cfm=c;return n}});
  return out.sort((a,b)=>a.cost-b.cost)}

 /** Works in short slices so the page stays alive. Gives back {L,acts} or null. */
 return function*(){
  let L=copy(L0),acts=[],tries=0;const first=lone(L);if(!first||!open(first))return null;let now=weight(first),r=first;
  for(let step=0;step<(opt.steps||5);step++){
   let best=null,n=0;
   for(const q of ideas(L,r)){
    const N=q.make(),it=q.act.id?N.items.find(i=>i.id===q.act.id):q.added?N.items[N.items.length-1]:null;if(q.room&&it&&hit(N,it))continue;
    tries++;if(++n%4===0)yield tries;const t=lone(N),w=weight(t);if(!t||w>=now)continue;
    if(!open(t)){if(worse(N))continue;const act={...q.act};if(act.kind==='move')act.to={x:it.x,y:it.y,r:it.r};if(act.kind==='add')Object.assign(act,{id:it.id,x:it.x,y:it.y,r:it.r});return{L:N,acts:[...acts,act],tries}}
    if((!best||w<best.w)&&!worse(N))best={w,N,q,it,t}}
   if(!best)return null;L=best.N;now=best.w;r=best.t;const act={...best.q.act};if(act.kind==='move')act.to={x:best.it.x,y:best.it.y,r:best.it.r};if(act.kind==='add')Object.assign(act,{id:best.it.id,x:best.it.x,y:best.it.y,r:best.it.r});acts.push(act)}
  return null}}

/** Plain words for a change. `names` come from the layout before it, `room` is the room. */
function words(act,names,room){
 const n=names[act.id]||act.name,place=(x,y,r)=>`on the ${WALLS[r]} wall, ${inches(r%180?y:x)} from the ${r%180?'north':'west'} wall`;
 if(act.kind==='option')return`Change ${n}: ${act.label.toLowerCase()} to ${act.to.charAt(0).toLowerCase()+act.to.slice(1)}`;
 if(act.kind==='turn')return`Turn ${n}`;if(act.kind==='fan')return`Set the room exhaust fan to ${act.cfm.toLocaleString('en-US')} cfm`;if(act.kind==='add')return`Add ${/^[aeiou]/i.test(act.name)?'an':'a'} ${act.name.toLowerCase()}${act.how?` (${act.how})`:''}${act.wall?' '+place(act.x,act.y,act.r):`, ${inches(act.x)} from the west wall and ${inches(act.y)} from the north wall`}`;
 const dx=act.to.x-act.from.x,dy=act.to.y-act.from.y;if(act.wall&&(act.to.r!==act.from.r||dx&&dy))return`Move ${n} to a spot ${place(act.to.x,act.to.y,act.to.r)}`;
 return`Move ${n} ${[dx?`${inches(dx)} ${dx>0?'east':'west'}`:'',dy?`${inches(dy)} ${dy>0?'south':'north'}`:''].filter(Boolean).join(' and ')}`}
const say=(fix,names,E,room)=>fix.acts.map(a=>words({...a,wall:a.t?E.def({t:a.t}).wall:a.id&&fix.L.items.find(i=>i.id===a.id)&&E.def(fix.L.items.find(i=>i.id===a.id)).wall},names,room));
/** Run a search to the end at once. For tests and for small rooms. */
function solve(...a){const g=search(...a)();for(;;){const s=g.next();if(s.done)return s.value}}
return{search,solve,words,say}});
