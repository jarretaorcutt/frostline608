/* One page for each lesson, many courses. The address says which course the student is in: course/con-falls.html?for=con30.
   This file puts that course into the page: its name and its list at the side, "Lesson 3 of 24", the note and the next topic. Without ?for= it is the first course that has the lesson,
   the same one that make_safety.py wrote into the page for readers without scripts. The courses and trades come from safety/paths.data.js.
   Safety.page() runs right after the lesson text, so nothing moves on the screen. */
(()=>{'use strict';
const D=window.PATHS,$=s=>document.querySelector(s),el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!==undefined)e.textContent=x;return e};
const all=p=>p.parts.flatMap(x=>x.list),asked=(/[?&]for=([a-z0-9-]+)/.exec(location.search)||[])[1];
let slug,path;
function find(){slug=document.body.dataset.lesson;const has=p=>all(p).some(x=>x[0]===slug);path=D.lists.find(p=>p.id===asked&&has(p))||D.lists.find(has)}
const to=s=>`${document.body.dataset.course}${s}.html?for=${path.id}`,home=(page,x='')=>`${document.body.dataset.home}${page}.html${x}`;

function page(){
 find();if(!path)return;
 const list=all(path),at=list.findIndex(x=>x[0]===slug),rail=$('.rail'),where=$('.paper .where'),go=$('.paper .do');
 const top=el('summary','',path.name);top.append(' ',el('span','count',`${list.length} topics`));rail.replaceChildren(top);
 for(const p of path.parts){
  if(p.name)rail.append(el('p','railPart',p.name));const ol=el('ol');rail.append(ol);
  for(const [s,topic] of p.list){const li=el('li');ol.append(li);
   if(!D.ready.includes(s)){li.className='wait';li.append(topic+' ',el('small','','In work'));continue}
   const a=el('a','',topic);a.href=to(s);a.dataset.m=s;if(s===slug)a.setAttribute('aria-current','page');li.append(a)}}
 const back=el('a','',path.name);back.href=home('safety','#'+path.id);where.replaceChildren(`Lesson ${at+1} of ${list.length}`,el('span','',list[at][1]),back);
 for(const e of document.querySelectorAll('[data-for]'))e.hidden=!e.dataset.for.split(' ').includes(path.id);
 const next=list.slice(at+1).find(x=>D.ready.includes(x[0])),b=el('a','button',next?'Next topic: '+next[1]:'Back to all topics');b.href=next?to(next[0]):home('safety','#'+path.id);go.replaceChildren(b);
 if(path.test){const t=el('a','button quiet','Practice test');t.href=home('safety-test','?for='+path.id);go.append(t)}
 /* On a phone the list waits folded up. On a wide screen the lesson they are in is in view. */
 if(matchMedia('(max-width:980px)').matches)rail.open=false;
 else{const here=$('.rail [aria-current]'),r=here.getBoundingClientRect(),b2=rail.getBoundingClientRect();if(r.bottom>b2.bottom-40)rail.scrollTop+=r.top-b2.top-b2.height/2}}

window.Safety={page};
})();
