/* The practice test. The questions come from the lessons (safety/test.data.js, made by make_safety.py). Nothing leaves this browser.
   A test of n questions takes one from each topic in turn, so every topic of the course is in it as long as n allows. The test in progress and the last score of each course stay in localStorage under frostline-safety-test-1. */
(()=>{'use strict';
const D=window.PATHS,Q=window.TEST,KEY='frostline-safety-test-1',root=document.querySelector('.test'),start=root.querySelector('.start'),form=start.querySelector('form');
const h=(t,c,...kids)=>{const e=document.createElement(t);if(c)e.className=c;e.append(...kids.filter(k=>k!==null&&k!==undefined));return e},link=(a,x,c)=>{const e=h('a',c,x);e.href=a;return e},press=(x,c,f)=>{const b=h('button',c,x);b.type='button';b.addEventListener('click',f);return b};
const store=()=>{try{return JSON.parse(localStorage.getItem(KEY))||{}}catch{return{}}},keep=o=>{try{localStorage.setItem(KEY,JSON.stringify({...store(),...o}))}catch{}};
const mix=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const byId=new Map(Object.values(Q).flatMap(l=>l.q.map(q=>[q.id,q]))),lessonOf=id=>id.split('/')[0];
const pathOf=id=>D.lists.find(p=>p.id===id&&p.test),topics=p=>p.parts.flatMap(x=>x.list).filter(([s])=>Q[s]);
const LAST=/^(both|all|none|neither)\b/i;/* these answers only make sense at the end */
const page=(p,s,hash)=>`${document.body.dataset.course}${s}.html?for=${p.id}${hash}`;
const place=(p,q)=>{const [s,step]=q.id.split('/');return step==='check'?[page(p,s,'#main'),`Read it in the lesson: ${Q[s].title}`]:[page(p,s,'#'+step),`Go to the step: ${q.step}`]};
const outside=(p,q)=>{const [a,t]=place(p,q),e=link(a,t);e.target='_blank';e.rel='noopener';e.append(h('span','sr',' (opens in a new tab)'));return e};
let now=null,path=null,view=null;

function make(p,n){
 const piles=mix(topics(p).map(([s])=>mix(Q[s].q))),list=[];
 while(list.length<n&&piles.some(x=>x.length))for(const x of piles)if(list.length<n&&x.length)list.push(x.pop());
 return {for:p.id,list:mix(list).map(q=>{const o=mix(q.a.map((_,i)=>i));o.sort((a,b)=>LAST.test(q.a[a])-LAST.test(q.a[b]));return [q.id,o]}),picks:[]}}
const whole=t=>t&&pathOf(t.for)&&Array.isArray(t.list)&&t.list.length&&t.list.every(([id,o])=>byId.has(id)&&byId.get(id).a.length===o.length)&&t.picks.length<=t.list.length;
function show(e){if(view)view.remove();start.hidden=!!e;view=e;if(e)root.append(e);scrollTo({top:0,behavior:'instant'})}
function begin(t){now=t;path=pathOf(t.for);keep({now:t});ask()}

/* ---------- one question ---------- */
function ask(){
 const at=now.picks.length,[id,order]=now.list[at],q=byId.get(id),name=topics(path).find(([s])=>s===lessonOf(id))?.[1]||Q[lessonOf(id)].title;
 const title=h('h1','',q.q);title.tabIndex=-1;const track=h('span','track');track.style.setProperty('--at',at/now.list.length*100+'%');
 const count=h('span','');count.append(h('b','',`Question ${at+1}`),` of ${now.list.length}`);
 const list=h('div','answers'),out=h('div','');out.setAttribute('aria-live','polite');list.setAttribute('role','group');list.setAttribute('aria-label','Answers');
 const next=h('div','acts');next.hidden=true;
 const buttons=order.map((k,i)=>{const n=h('i','',String(i+1));n.setAttribute('aria-hidden','true');const b=press('','',()=>answer(k));b.append(n,h('span','',q.a[k]));return b});list.append(...buttons);
 function answer(k){
  if(now.picks.length>at)return;const ok=k===q.c;now.picks.push(k);keep({now});
  order.forEach((x,i)=>{const b=buttons[i];b.setAttribute('aria-disabled','true');if(x===q.c){b.className='right';b.append(h('em','',ok?'Right':'Right answer'))}else if(x===k){b.className='wrong';b.append(h('em','','Your answer'))}});
  const box=h('div','told'+(ok?'':' no'),h('h2','',ok?'Right.':'Not quite.'));
  if(!ok&&q.not?.[k])box.append(h('p','',q.not[k]));
  const why=h('p','');if(!ok)why.append(h('b','',q.a[q.c].replace(/\.$/,'')+'.'),' ');why.append(q.why);box.append(why,outside(path,q));out.append(box);
  track.style.setProperty('--at',(at+1)/now.list.length*100+'%');
  const go=press(at+1<now.list.length?'Next question':'See your score','button',()=>at+1<now.list.length?ask():end());next.append(go);next.hidden=false;go.focus({preventScroll:true});next.scrollIntoView({block:'nearest',behavior:'instant'})}
 const e=h('section','ask',h('p','at',count,press('Stop here','',()=>now.picks.length?end():leave())),track,h('p','of',name),title,list,out,next,h('p','keys','Keys: 1, 2, 3 to answer. Enter for the next question.'));
 e.pick=i=>buttons[i]?.click();show(e);title.focus({preventScroll:true})}
function leave(){now=null;keep({now:undefined});show(null);resume();form.querySelector('.button').focus({preventScroll:true})}
addEventListener('keydown',e=>{if(!view?.pick||e.ctrlKey||e.metaKey||e.altKey||e.repeat)return;if(/^[1-9]$/.test(e.key)){view.pick(e.key-1);e.preventDefault()}});

/* ---------- the score ---------- */
function end(){
 const p=path,made=now.picks.map((k,i)=>{const q=byId.get(now.list[i][0]);return {q,k,ok:k===q.c,s:lessonOf(q.id)}}),ok=made.filter(x=>x.ok).length,of=made.length,cut=of<now.list.length,date=new Date().toLocaleDateString('en-US',{year:'numeric',month:'long',day:'numeric'});
 if(!cut)keep({last:{...store().last,[p.id]:{ok,of}}});keep({now:undefined});
 const rows=topics(p).map(([s,t])=>{const m=made.filter(x=>x.s===s);return {s,t,of:m.length,ok:m.filter(x=>x.ok).length}}).filter(r=>r.of),weak=rows.filter(r=>r.ok<r.of).sort((a,b)=>a.ok/a.of-b.ok/b.of),body=h('tbody','');
 for(const r of rows){const t=h('span','track');t.style.setProperty('--at',r.ok/r.of*100+'%');const th=h('th','',r.t);th.scope='row';body.append(h('tr','',th,h('td','',t),h('td','',`${r.ok} of ${r.of}`)))}
 const bar=h('th','','');bar.append(h('span','sr','Bar'));const head=h('tr','',h('th','','Topic'),bar,h('th','','Right'));for(const c of head.children)c.scope='col';
 const title=h('h1','','Your score');title.tabIndex=-1;
 const e=h('section','end',title,h('p','say',`Practice test: ${p.name}`),h('p','paperOnly',`${date}. Name: ______________________________`),h('p','score',h('b','',`${ok} of ${of}`),cut?`right. You stopped after ${of} of ${now.list.length} questions.`:'right'),
  h('div','acts',press('New test','button',()=>begin(make(p,now.list.length))),press('Print this page','button quiet',()=>print()),link(`${document.body.dataset.home}safety.html#${p.id}`,'Back to the course','button quiet')));
 e.append(h('h2','','Score by topic'),h('table','by',h('thead','',head),body),h('h2','',weak.length?'Go over these topics':'Nothing to go over'));
 if(weak.length){e.append(h('ul','over',...weak.map(r=>{const a=link(page(p,r.s,''),r.t);a.append(h('span','',`${r.of-r.ok} missed`));return h('li','',a)})),h('h2','','The questions you missed'),h('ol','missed',...made.filter(x=>!x.ok).map(x=>{const a=h('p','',h('b','','The right answer: '),x.q.a[x.q.c]);return h('li','',h('p','q',x.q.q),h('p','','You said: '+x.q.a[x.k]),a,h('p','',x.q.why),outside(p,x.q))})))}
 else e.append(h('p','','You got every question right. A new test brings other questions.'));
 e.append(h('p','small note','This is a practice test. It is not a certificate and not a card.'));
 show(e);title.focus({preventScroll:true})}

/* ---------- the start ---------- */
const picked=n=>form.querySelector(`[name=${n}]:checked`)?.value;
function sizes(){const p=pathOf(picked('for')),out=D.lists.length&&p.parts.flatMap(x=>x.list).filter(([s])=>!Q[s]).length;form.querySelector('[data-full]').textContent=`${p.test} questions`;
 const w=start.querySelector('.missing');w.hidden=!out;w.textContent=out===1?'One topic of this course is still in work. It is not in the test yet.':`${out} topics of this course are still in work. They are not in the test yet.`}
function resume(){const t=store().now,box=start.querySelector('.goOn');box.hidden=!whole(t);if(whole(t))box.querySelector('button').textContent=`Go on with question ${Math.min(t.picks.length+1,t.list.length)} of ${t.list.length}`}
const want=new URLSearchParams(location.search),first=pathOf(want.get('for'));if(first)form.querySelector(`[value=${first.id}]`).checked=true;if(want.get('n')==='10')form.querySelector('[value=short]').checked=true;
form.addEventListener('change',sizes);form.addEventListener('submit',e=>{e.preventDefault();const p=pathOf(picked('for'));begin(make(p,picked('size')==='short'?10:p.test))});
start.querySelector('.goOn button').addEventListener('click',()=>{const t=store().now;now=t;path=pathOf(t.for);t.picks.length<t.list.length?ask():end()});
sizes();resume();form.hidden=false;
})();
