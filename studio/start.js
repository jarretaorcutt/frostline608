/* Lab Design Studio: the first minute. Six presses turn an empty room into a lab that passes every rule. Press them in any order, and drag things in between. */
(function(){
'use strict';
/** `app` is what the studio lends out: data, open, put, score, names, view, finish, sound. */
window.StudioStart=function(app){
 const $=s=>document.querySelector(s),root=$('#app'),E=StudioEngine;let done=null,box=null,last=null;
 const tile=app.tile,kits=app.data.quick.kits;
 function draw(){
  const all=done.size===kits.length,s=app.score();
  const text=!done.size?'An empty room, two exits and a panel. Press any part to set it in place.':all&&s&&!s.open?`Every rule passes. ${app.count()} pieces, and the lab is yours. Drag anything and the rules keep checking.`:all&&s?`${s.open===1?'One thing':s.open+' things'} to fix. Press a red pin to see what and why.`:kits[last].say;
  box.innerHTML=`<p class="kitSay" role="status">${text}</p>${all?`<div class="btns"><button type="button" class="go" data-kit="class">Start a class in it</button><button type="button" class="ghost" data-kit="walk">Walk through it</button><button type="button" class="ghost" data-kit="end">Change it</button></div>`
   :`<div class="kitRow">${kits.map((k,i)=>`<button type="button" data-kit="${i}" ${done.has(i)?'disabled':''}><i style="${tile(k.piece)}"></i><b>${k.name}</b></button>`).join('')}</div><button type="button" class="skip2" data-kit="end">Skip to all the tools</button>`}`}
 /** Set one kit down. If the student has put something in the way, look nearby for a clear spot. */
 function place(i){
  const L=app.layout(),lab=app.data.lab.items,fresh=[];
  for(const n of kits[i].items){const it=app.make(lab[n]);
   const free=()=>{const a=E.rect(it);return!L.items.some(o=>(E.solid(o)||o.t==='door')&&(E.solid(it)||E.def(o).wall)&&E.hits(a,E.rect(o)))};
   if(!free()){const x=it.x,y=it.y;search:for(let r=1;r<16;r++)for(let a=0;a<16;a++){it.x=x+Math.cos(a*Math.PI/8)*r;it.y=y+Math.sin(a*Math.PI/8)*r;E.settle(it,L.room);if(free())break search}}
   L.items.push(it);fresh.push(it.id)}
  done.add(i);last=i;app.put(kits[i].name+' added',fresh);app.sound('click')}
 function press(e){
  const b=e.target.closest('[data-kit]');if(!b)return;const k=b.dataset.kit;
  if(k==='end'||k==='walk'||k==='class')return close(k);
  place(+k);draw();const next=box.querySelector('[data-kit]:not([disabled])');if(next)next.focus({preventScroll:true})}
 function close(then){if(!box)return;box.remove();box=null;delete root.dataset.quick;app.finish(then)}
 return{
  get on(){return!!box},get full(){return!!done&&done.size===kits.length},
  go(){close();done=new Set;last=null;app.open();root.dataset.quick='1';box=document.createElement('section');box.className='kits';box.setAttribute('aria-label','Build one in a minute');box.addEventListener('click',press);$('.stage').append(box);draw();app.ready();const b=box.querySelector('[data-kit]');if(b)b.focus({preventScroll:true})},
  /** The check has new results. */
  update(){if(!box)return;const was=box.dataset.all,s=app.score(),all=done.size===kits.length&&s&&!s.open;draw();if(all&&!was){box.dataset.all='1';app.glow();app.sound('good')}if(!all)delete box.dataset.all},
  height:()=>box?box.offsetHeight+18:0,close}};
})();
