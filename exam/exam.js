/* Section 608 practice exam, the page: practice with the machine in front of you, a mock exam, and fixing what you missed.
   Questions come from exam/bank.js, one more for each of them from exam/more.js, the machines from exam/scenes*.js. Progress stays in this browser. */
(function(){
'use strict';
/** The questions of a mock exam, for one section: one from every topic first, then the rest at random. Questions marked "job" are about a law the 608 test does not cover, so they stay in practice. tests/exam.js runs this in Node. */
function deal(list,per,shuffle){const topics=new Set,first=[],rest=[];for(const q of shuffle(list.filter(q=>!q.job)))topics.has(q.topic)?rest.push(q):(topics.add(q.topic),first.push(q));return shuffle([...first,...rest].slice(0,per))}
if(typeof module==='object'&&module.exports){module.exports={deal};return}
/** The one warning, in the same words everywhere: see make_site.py and tests/warning.js. */
const WARN='Practice here, not on a real machine. A real unit can shock, burn, poison or suffocate you, even switched off. Do not open one without training and a supervisor with you. If you are not trained, call a licensed technician.';
const B=window.ExamBank,X=window.ExamScenes,$=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const room=$('#main'),page=$('#page'),view=$('#view'),desk=$('.desk'),say=$('#say'),cap=$('.caption'),where=$('.where'),again=$('[data-look=again]'),dial=$('.dial');
if(!B||!X||!page)return;
const esc=X.esc,tidy=s=>esc(s).replace(/\bR-\d[\w()]*/g,'<span class="nb">$&</span>'),Q=new Map(B.questions.map(q=>[q.id,q])),SEC=new Map(B.sections.map(s=>[s.key,s])),PER=B.test.perSection||25,PASS=B.test.pass||18;
const pictured=q=>!X.of(q).none,topicOf=q=>SEC.get(q.section).topics.find(t=>t.key===q.topic),idsOf=f=>B.questions.filter(f).map(q=>q.id),plural=(n,w)=>n+' '+w+(n===1?'':'s');
const topicName=(s,p)=>esc(p.title)+(B.questions.every(q=>q.job||q.section!==s.key||q.topic!==p.key)?' (not on the 608 test)':'');
const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const MORE=(document.currentScript?.src||'exam/exam.js').replace(/exam\.js/,'more.js');
const calm=()=>matchMedia('(prefers-reduced-motion:reduce)').matches,flat=new URLSearchParams(location.search).has('flat');
const TICK='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 13l5 5L20 7" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>',CROSS='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>';

/* ---------- what this browser remembers ---------- */
const KEY='frostline-exam',D={v:1,q:{},mocks:[],run:null,clock:true};
try{const d=JSON.parse(localStorage.getItem(KEY));if(d&&d.v===1)Object.assign(D,d)}catch{}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(D))}catch{}};
/** A miss has to be answered right twice before it leaves the list. */
function note(id,ok){const r=D.q[id]||(D.q[id]={n:0,ok:0,need:0});r.n++;r.last=ok?1:0;if(ok){r.ok++;if(r.need)r.need--}else r.need=2;save()}
const missed=()=>B.questions.filter(q=>D.q[q.id]?.need>0).map(q=>q.id);
/* record.js keeps every try with its date. An answer it has and this list does not came in with a saved file from another computer, so it counts here too. */
const R=window.Record,ofRecord=()=>(R?.tries()||[]).filter(t=>t.kind==='exam'||t.kind==='mock').flatMap(t=>t.items.map(i=>[i.id.replace('exam/',''),i.ok])).filter(([id])=>Q.has(id)),logged=(id,k)=>({id:'exam/'+id,skill:Q.get(id).skill,ok:k===Q.get(id).c,tries:1,pick:k});
{const known=new Set(Object.keys(D.q));for(const [id,ok] of ofRecord())if(!known.has(id))note(id,ok)}
function tally(ids){let seen=0,right=0,need=0;for(const id of ids){const r=D.q[id];if(!r?.n)continue;seen++;if(r.last)right++;if(r.need)need++}return{all:ids.length,seen,right,need}}
const meter=t=>`<i class="meter" aria-hidden="true"><i class="ok" style="width:${100*t.right/Math.max(1,t.all)}%"></i><i class="no" style="width:${100*(t.seen-t.right)/Math.max(1,t.all)}%"></i></i>`;

/* ---------- the stage ---------- */
let stage=null,tried=false;
function open(){
 if(tried)return stage;tried=true;
 if(!flat)stage=X.open(view,{label:'The machine for this question, in 3D. Arrow keys turn it. Plus and minus zoom.',touched:()=>room.classList.add('touched'),corner:()=>{const a=where.getBoundingClientRect(),b=view.getBoundingClientRect();return[a.right-b.left,a.bottom-b.top]},words:()=>!run||run.done[now()?.id]?2:X.secret(now())?0:1,named:t=>talk(t),wait:on=>room.classList.toggle('loading',on),
  lost(){stage?.close();stage=null;room.classList.add('flat');if(run)draw(now(),!!run.done[now()?.id])}});
 room.classList.toggle('flat',!stage);if(stage)fit();return stage}
/** Keep the machine clear of the words that lie over the stage. */
function fit(){const wide=matchMedia('(min-width:900px)').matches;stage?.pad(wide?{top:70,bottom:96}:{top:30,bottom:6})}
addEventListener('resize',fit);
const draw=(q,told)=>{if(q&&!stage)view.innerHTML=X.still(q,told)};
$('.look').addEventListener('click',e=>{const k=e.target.closest('[data-look]')?.dataset.look;if(!k||!stage)return;if(k==='in')stage.rig.zoom(.8);if(k==='out')stage.rig.zoom(1.25);if(k==='fit')stage.reset();if(k==='again'&&run)play(now(),run.done[now().id])});
/** Some machines let the student slide a value once the answer is in. It works on the drawing too. */
function slider(q,told){const d=told&&X.of(q).dial?.(q.see,q);dial.hidden=!d;if(!d)return;const i=$('input',dial),out=$('output',dial),show=()=>{out.textContent=i.value+d.unit;i.setAttribute('aria-valuetext',i.value+d.unit)};$('span',dial).textContent=d.label;Object.assign(i,{min:d.min,max:d.max,step:d.step||1});i.value=d.value;show();
 i.oninput=()=>{show();stage?stage.slide(q,+i.value):draw({...q,see:{...q.see,temp:+i.value}},true)}}
const talk=t=>{say.textContent='';setTimeout(()=>{say.textContent=t},60)};
const mode=m=>{room.dataset.mode=m;if(m!=='walk'){room.classList.remove('none');dial.hidden=true}if(m!=='mock')stopClock()};

/* ---------- pages ---------- */
/** Put a page on the desk and move the reader to its heading. */
function put(html,focus=true){page.innerHTML=html;desk.scrollTop=0;if(focus){const h=$('[tabindex="-1"]',page)||$('h1,h2',page);if(h){h.tabIndex=-1;h.focus({preventScroll:true})}if(matchMedia('(max-width:899px)').matches)room.scrollIntoView({block:'start'})}}
const back=(to='',word='All ways to practice')=>`<a class="back" href="#${to}"><span aria-hidden="true">←</span> ${word}</a>`;

function home(focus){
 run=null;sync();mode('start');const t=tally([...Q.keys()]),m=missed().length,going=D.run;
 put(`<h1 tabindex="-1">Section 608 practice exam</h1>
 <p class="lede">${B.questions.length} questions on <a href="skills.html">every topic EPA lists for the test</a>. Answer one, and the machine shows you why.</p>
 <p class="realWarn">${WARN} A 608 card lets you handle refrigerant. It does not train you to work around electricity or gas.</p>
 ${going?`<a class="way go" href="#exam"><b>Go on with your mock exam</b><span>${Object.keys(going.pick).length} of ${going.ids.length} answered</span></a>`:''}
 <div class="ways">
  <a class="way" href="#practice"><b>Practice</b><span>See the picture and the reason right after each answer. Then take one more on it, if you like.</span></a>
  <a class="way" href="#mock"><b>Mock exam</b><span>${PER} questions a section. No answers until the end.</span></a>
  <a class="way" href="#misses"><b>Fix my misses${m?` <em>${m}</em>`:''}</b><span>${m?'Get each one right twice and it leaves the list.':'What you get wrong waits here until you have it right twice.'}</span></a>
 </div>
 <p class="last">Every try with its date is in <a href="report.html">My record</a>. You can also <a href="paper.html">print a test on paper</a>, with an answer sheet and a key.</p>
 ${lastMock()}
 <section class="progress" aria-labelledby="pr"><h2 id="pr">Your progress</h2>${B.sections.map(s=>progress(s)).join('')}
 <p class="small">Progress saves in this browser only.${t.seen?' <button type="button" class="link" data-do="wipe">Clear it</button>':''}</p></section>
 <section class="fine"><h2>About the real test</h2><ul>${(B.test.notes||[]).map(n=>`<li>${esc(n)}</li>`).join('')}</ul><p class="small">Sources: ${cites(B.test.src||[])}. Questions checked ${when(B.asof)}. This is practice. It does not certify anyone.</p></section>`,focus);
 open();if(stage)stage.visit('loop');else draw({q:'',see:{scene:'loop'}},false);cap.textContent='';where.hidden=true;again.hidden=true}
const when=d=>new Date(d+'T12:00:00').toLocaleDateString('en-US',{month:'long',day:'numeric',year:'numeric'});
function progress(s){const all=idsOf(q=>q.section===s.key),t=tally(all);return `<details><summary><b>${s.key==='core'?'Core: rules for everyone':esc(s.title)}</b>${meter(t)}<span>${t.seen?`${t.right} of ${t.all} right`:plural(t.all,'question')}</span></summary><ul class="topics">${s.topics.map(p=>{const k=tally(idsOf(q=>q.section===s.key&&q.topic===p.key));return k.all?`<li><a href="#topic=${s.key}.${p.key}">${topicName(s,p)}</a>${meter(k)}<span>${k.seen?`${k.right} of ${k.all} right`:k.all+' new'}</span></li>`:''}).join('')}</ul></details>`}
function lastMock(){const m=D.mocks.at(-1);return m?`<p class="last"><a href="#result">Your last mock exam</a>: ${Object.entries(m.sec).map(([k,[r,n]])=>`${esc(SEC.get(k)?.title||k)} ${r} of ${n}`).join(', ')}</p>`:''}

/* ---------- choosing what to practice ---------- */
const scenes=()=>{const by=new Map;for(const q of B.questions){const s=X.of(q);if(!by.has(s.name))by.set(s.name,[]);by.get(s.name).push(q.id)}return[...by].filter(([k])=>!X.book[k].none).map(([k,ids])=>({k,ids,title:X.book[k].title}))};
function chooser(tab='topic'){
 run=null;mode('start');const walk=tab==='walk';where.hidden=true;again.hidden=true;cap.textContent='';
 put(`${back()}<h1 tabindex="-1">Practice</h1>
 <div class="seg" role="group" aria-label="Choose by"><a href="#practice" ${walk?'':'aria-current="true"'}>Section or topic</a><a href="#walk" ${walk?'aria-current="true"':''}>Walk around a machine</a></div>
 ${walk?`<p class="lede">Pick a machine. The camera takes you around it, one question at a time.</p><ul class="machines">${scenes().sort((a,b)=>b.ids.length-a.ids.length).map(s=>{const t=tally(s.ids);return `<li><a href="#walk=${s.k}"><b>${esc(s.title)}</b><span>${plural(s.ids.length,'question')}</span>${meter(t)}</a></li>`}).join('')}</ul>`
 :B.sections.map(s=>{const all=idsOf(q=>q.section===s.key);return `<section class="pickSec"><h2>${esc(s.title)}</h2><p>${esc(s.who||'')}</p><a class="way slim" href="#section=${s.key}"><b>All of ${esc(s.title)}</b><span>${plural(all.length,'question')}</span></a><ul class="topics">${s.topics.map(p=>{const t=tally(idsOf(q=>q.section===s.key&&q.topic===p.key));return t.all?`<li><a href="#topic=${s.key}.${p.key}">${topicName(s,p)}</a>${meter(t)}<span>${t.all}</span></li>`:''}).join('')}</ul></section>`}).join('')}`);
 open();preview('loop')}
/** While you choose, the machine that your topic is mostly about stands on the stage. */
let later=0,shown='';
function preview(k,note=''){const q=B.questions.find(q=>q.see.scene===k);if(!q)return;where.hidden=false;$('b',where).textContent=X.of(q).title;$('span',where).textContent=note;$('.pips',where).innerHTML='';shown=k;if(stage)stage.visit(k,q);else draw(q,false)}
function peek(e){if(room.dataset.mode!=='start')return;const a=e.target.closest?.('a[href]');if(!a||!page.contains(a))return;const [,k,v]=/^#(topic|section|walk)=(.+)$/.exec(a.getAttribute('href'))||[];if(!k)return;
 const ids=k==='walk'?null:idsOf(q=>k==='section'?q.section===v:q.section+'.'+q.topic===v),n={};for(const i of ids||[]){const s=X.of(Q.get(i)).name;n[s]=(n[s]||0)+1}const top=k==='walk'?v:Object.keys(n).sort((a,b)=>n[b]-n[a])[0];
 clearTimeout(later);later=setTimeout(()=>{if(room.dataset.mode==='start'&&top!==shown)preview(top,k==='walk'?'':a.querySelector('b')?.textContent||a.textContent)},e.type==='focusin'?0:260)}
page.addEventListener('pointerover',peek);page.addEventListener('focusin',peek);

/* ---------- a run: machine by machine, question by question ---------- */
let run=null,token=0;
/** Questions that share a machine go back to back, in the order the camera walks around it. */
function stops(ids){
 const by=new Map;for(const id of ids){const q=Q.get(id),k=X.of(q).name;if(!by.has(k))by.set(k,[]);by.get(k).push(id)}
 return[...by].map(([scene,list])=>{const f=X.book[scene].order;return{scene,list:f?list.map((id,i)=>[f(Q.get(id).see,Q.get(id)),i,id]).sort((a,b)=>a[0]-b[0]||a[1]-b[1]).map(x=>x[2]):list}})}
/** Answers come in a new order each time. Plain numbers stay in counting order, the way a test prints them. */
function mix(q){const n=q.a.map(t=>parseFloat((/^[^\d]{0,2}(-?[\d,]+(\.\d+)?)/.exec(t)||[])[1]?.replace(/,/g,'')));const i=[...n.keys()];return n.every(Number.isFinite)&&new Set(n).size===n.length?i.sort((a,b)=>n[a]-n[b]):shuffle(i)}
function start(ids,o){
 run={mode:'practice',s:0,i:0,done:{},order:{},dug:{},...o,ids,stops:stops(ids)};
 // A set they left halfway goes on where it stopped. The one that changes every time (misses) starts fresh.
 const only=o.ref==='only'?ids.join():'',old=/^(misses|one)$/.test(o.ref)?null:R?.open('exam',o.ref),was=!only||old?.data.place?.only===only?old:null,went=(was?.data.items||[]).filter(i=>i.pick!==undefined&&ids.includes(i.id.slice(5)));
 if(went.length&&went.length<ids.length){run.log=was;run.went=went.length;for(const i of went)run.done[i.id.slice(5)]={k:i.pick,ok:i.ok};run.s=run.stops.findIndex(s=>s.list.some(id=>!run.done[id]));run.i=run.stops[run.s].list.findIndex(id=>!run.done[id])}
 else{if(went.length)was.end();run.log=R?.begin({kind:'exam',ref:o.ref,title:o.name,of:ids.length})}
 run.only=only;
 mode('walk');open();ask()}
const now=()=>run&&Q.get(run.stops[run.s]?.list[run.i]);
function answers(q,done){
 const ord=run.order[q.id]||(run.order[q.id]=mix(q));
 return `<ol class="answers">${ord.map((k,i)=>{const c=!done?'':k===q.c?' right':k===done.k?' wrong':' other',tag=!done?'':k===q.c?'<span class="sr">Right answer: </span>':k===done.k?'<span class="sr">Your answer: </span>':'';
  return `<li><button type="button" class="ans${c}" data-pick="${k}" ${done?'disabled':''}><kbd aria-hidden="true">${done&&k===q.c?TICK:done&&k===done.k?CROSS:i+1}</kbd><span>${tag}${tidy(q.a[k])}</span></button></li>`}).join('')}</ol>`}
const cites=src=>Cite.known(src).map(([s])=>`<a class="out" href="${esc(s.url)}" target="_blank" rel="noopener">${esc(Cite.short(s))}<span class="sr"> (opens in a new tab)</span></a>`).join('; ');
/** Where the answer comes from, the skill it checks, and "Tell us". cite.js draws the same line under every question on the site. */
const credit=(q,id=q.id,name='')=>$('#reason .src').prepend(Cite.line({src:q.src,skill:q.skill,where:'Question '+id+name,at:'q='+id,says:`${q.q}\nRight answer: ${q.a[q.c]}\n${q.why}`}));
const lessonLink=q=>q.lesson?`<a class="lesson" href="course/${esc(q.lesson)}.html">Open the lesson</a>`:'';
function reason(q,d){
 const others=q.a.map((a,k)=>[a,q.not[k],k]).filter(([,n,k])=>n&&k!==d.k);
 return `<div class="why"><h3 class="${d.ok?'good':'bad'}" tabindex="-1">${d.ok?TICK+'Right':d.k===undefined?'No answer':CROSS+'Not quite'}</h3>
 ${!d.ok&&d.k!==undefined&&q.not[d.k]?`<p class="yours"><b>${tidy(q.a[d.k])}</b> ${tidy(q.not[d.k])}</p>`:''}<p>${tidy(q.why)}</p>
 ${q.job?'<p>This one is about the AIM Act. It matters at work, but it is not on EPA’s list of 608 test topics.</p>':''}
 ${pictured(q)?`<p class="look-for"><b>In the picture</b> ${tidy(q.see.say)}</p>`:''}
 ${q.remember?`<p class="keep"><b>Remember</b> ${tidy(q.remember)}</p>`:''}
 ${others.length?`<details><summary>Why not the other${others.length>1?'s':''}</summary><ul>${others.map(([a,n])=>`<li><b>${tidy(a)}</b> ${tidy(n)}</li>`).join('')}</ul></details>`:''}
 <div class="src">${lessonLink(q)}</div></div>`}

/** The question on the desk, and the reason under it once it has an answer. */
const leave=()=>`<a class="end" href="#${run.back||''}">${run.mode==='review'?'Back to the result':'Stop'}</a>`;
function card(q,d){
 const st=run.stops[run.s],left=run.stops.length-run.s-1,s=SEC.get(q.section);
 put(`<div class="head"><p><span class="sr">${esc(X.book[st.scene].title)}, question ${run.i+1} of ${st.list.length}. </span>${esc(s.title)}: ${esc(topicOf(q).title)}</p>${leave()}</div>
 ${run.went&&!d?`<p class="small went">Going on from last time: ${run.went} of ${run.ids.length} done. <button type="button" class="link" data-do="afresh">Start again</button></p>`:''}
 ${q.job?'<p class="job">On the job, not on the 608 test</p>':''}<h2 class="ask" tabindex="-1">${tidy(q.q)}</h2>${answers(q,d)}<div id="reason">${d?reason(q,d):''}</div>
 <div class="foot">${d?onward(q):`<p class="hint">${left?plural(left,'more machine')+' after this one. ':''}Press 1 to 4 to answer.</p>`}</div>`);
 if(d)credit(q)}
function ask(){
 const q=now();if(!q)return finish();const id=++token,st=run.stops[run.s],d=run.done[q.id];run.on=null;
 mode('walk');where.hidden=false;$('b',where).textContent=X.book[st.scene].title;$('span',where).textContent=`Question ${run.i+1} of ${st.list.length}`;pips();
 card(q,d);again.hidden=!d||!pictured(q);cap.textContent=!pictured(q)?'':d?q.see.say:X.idle(q);room.classList.toggle('told',!!d);room.classList.toggle('none',!pictured(q));slider(q,!!d);
 draw(q,!!d);if(!stage)return;
 stage.showChips(false);
 if(d&&run.mode==='review')stage.ask(q).then(()=>id===token&&stage.tell(q,d.ok));
 else if(d)stage.tell(q,d.ok);
 else stage.ask(q).then(()=>{if(id===token&&run&&!run.done[q.id])chips()})}/* on the last question the test can be over before the camera is there */
/** Numbers on the machine: this question, and the ones still to come. Press one to walk there. */
function chips(){const st=run.stops[run.s];if(st.list.length<2)return stage.chips([]);stage.chips(st.list.map((id,i)=>({q:Q.get(id),n:i+1,on:i===run.i,label:i===run.i?'This question':'Go to question '+(i+1),act:i===run.i?null:()=>{run.i=i;ask()}})).filter((c,i)=>!run.done[st.list[i]]));stage.showChips(true)}
function pips(){const st=run.stops[run.s];$('.pips').innerHTML=st.list.map((id,i)=>`<i class="${i===run.i?'on ':''}${run.done[id]?run.done[id].ok?'ok':'no':''}"></i>`).join('')}
const lastOne=()=>{const st=run.stops[run.s];return run.mode==='review'?run.i>=st.list.length-1:st.list.every(id=>run.done[id])};
/** `soft` while a follow-up is still open: the way on is there, but it does not call. */
function nextButton(soft){const end=lastOne(),nx=run.stops[run.s+1];return `<button type="button" class="button next${soft?' quiet':''}" data-do="next"><span>${!end?'Next question':nx?`Next: ${esc(X.book[nx.scene].title)}`:'Finish'}</span>${soft?'':' <kbd>Enter</kbd>'}</button>`}
/** What stands under an answered question: one more on the same thing, and the way on. */
function onward(q){extras().catch(()=>{});const was=run.dug[q.id]?.done;return `<button type="button" class="button quiet more" data-do="dig"${was?' aria-label="One more on this, finished"':''}>${was?TICK:''}One more on this</button>${nextButton()}`}
function answer(k){
 const q=now();if(!q||run.done[q.id])return;const ok=k===q.c,d=run.done[q.id]={k,ok};note(q.id,ok);run.log?.answer(logged(q.id,k));if(run.only)run.log?.place({only:run.only});if(run.ids.every(id=>run.done[id]))run.log?.end();run.went=0;window.FrostSound?.[ok?'good':'bad']?.();
 $('.answers',page).outerHTML=answers(q,d);$('#reason').innerHTML=reason(q,d);$('.foot',page).innerHTML=onward(q);cap.textContent=pictured(q)?q.see.say:'';again.hidden=!pictured(q);room.classList.add('told');pips();slider(q,true);
 credit(q);verdict();
 talk(`${ok?'Right.':'Not quite. The answer is '+q.a[q.c]+'.'} ${q.why}${pictured(q)?' In the picture: '+q.see.say:''}`);play(q,d)}
const play=(q,d)=>{if(stage)stage.tell(q,d.ok);else draw(q,true)};
/** How much of the window the buttons at the bottom cover, for exam.css: one row or two, at any text size. A link reached with the Tab key then stops above them, not behind them. */
function foot(){const f=$('.foot',page);document.documentElement.style.setProperty('--foot',(f&&getComputedStyle(f).position==='sticky'?f.offsetHeight:0)+'px')}
if(window.ResizeObserver)new ResizeObserver(foot).observe(page);
/** Read on at the verdict: it and the reason stand clear of the buttons below. */
function verdict(){foot();const h=$('#reason h3');h.focus({preventScroll:true});h.scrollIntoView({block:matchMedia('(max-width:899px)').matches?'start':'center',behavior:calm()?'auto':'smooth'})}

/* ---------- one more on the same thing ---------- */
/** exam/more.js has one for every question. It comes once there is an answer, so it is here when somebody asks for it. Nothing in it changes the score: record.js keeps an id that ends in /more-1 apart. */
let coming=null;
const extras=()=>coming??=window.ExamMore?Promise.resolve(window.ExamMore):new Promise((ok,no)=>{const s=document.createElement('script');s.src=MORE;s.onload=()=>window.ExamMore?ok(window.ExamMore):no();s.onerror=no;document.head.append(s)}).catch(e=>{coming=null;throw e});
async function dig(){
 const q=now(),at=token;if(!q||!run.done[q.id]||run.on)return;let all;
 try{all=await extras()}catch{if(at!==token||!run)return;const say='That question did not load. Check your connection, then press it again.';if(!$('.foot .hint',page))$('.foot',page).insertAdjacentHTML('afterbegin',`<p class="hint">${say}</p>`);return talk(say)}
 if(at!==token||!run||run.on)return;const m=all.list[all.of[q.id]];if(!m)return;
 run.on=run.dug[q.id]||(run.dug[q.id]={m,order:mix(m),out:[],done:false});further(q,run.on)}
/** It takes the place of the question on the desk. The machine stays as it is, with the answer to the first one played out. */
function further(q,x){
 put(`<div class="head"><p>One more on this. It does not change your score.</p>${leave()}</div>
 <h2 class="ask" tabindex="-1">${tidy(x.m.q)}</h2>${choices(x)}<div id="reason">${x.done?because(q,x):''}</div><div class="foot${x.done?'':' open'}">${around(x)}</div>`);
 if(x.done)credit(x.m,q.id,', one more on it')}
const around=x=>`<button type="button" class="button quiet" data-do="less">Back<span class="sr"> to the reason</span></button>${nextButton(!x.done)}`;
/** A wrong answer stays on the page, crossed out, and the others stay open. It is not disabled, or the keyboard would lose its place. */
const choices=x=>`<ol class="answers">${x.order.map((k,i)=>{const r=x.done&&k===x.m.c,w=x.out.includes(k);
 return `<li><button type="button" class="ans${r?' right':w?' wrong':x.done?' other':''}" data-dig="${k}"${x.done||w?' aria-disabled="true"':''}><kbd aria-hidden="true">${r?TICK:w?CROSS:i+1}</kbd><span>${r?'<span class="sr">Right answer: </span>':w?'<span class="sr">Not this one: </span>':''}${tidy(x.m.a[k])}</span></button></li>`}).join('')}</ol>`;
const because=(q,x)=>`<div class="why"><h3 class="good" tabindex="-1">${TICK}${x.out.length?'That is it':'Right'}</h3><p>${tidy(x.m.why)}</p><div class="src">${x.m.go?`<a class="lesson" href="${esc(x.m.go)}">Go deeper in the lesson</a>`:lessonLink(q)}</div></div>`;
function choose(k){
 const q=now(),x=run?.on;if(!x||x.done||x.out.includes(k))return;const ok=k===x.m.c;
 run.log?.answer({id:`exam/${q.id}/more-1`,skill:x.m.skill,ok:ok&&!x.out.length,tries:x.out.length+1,pick:k});window.FrostSound?.[ok?'good':'bad']?.();
 if(!ok){
  x.out.push(k);const b=$(`[data-dig="${k}"]`,page),hint=x.m.not[k]||'Look at the others again.';b.classList.add('wrong');b.setAttribute('aria-disabled','true');$('kbd',b).innerHTML=CROSS;$('span',b).insertAdjacentHTML('afterbegin','<span class="sr">Not this one: </span>');
  $('#reason').innerHTML=`<p class="try"><b>Not quite.</b> ${tidy(hint)}</p>`;$('.try',page).scrollIntoView({block:'nearest',behavior:calm()?'auto':'smooth'});return talk('Not quite. '+hint)}
 x.done=true;$('.answers',page).outerHTML=choices(x);$('#reason').innerHTML=because(q,x);const f=$('.foot',page);f.classList.remove('open');f.innerHTML=around(x);credit(x.m,q.id,', one more on it');verdict();
 talk(`${x.out.length?'That is it.':'Right.'} ${x.m.why}`)}
/** Back to the answered question, at its reason. */
function less(){const q=now();if(!run?.on)return;run.on=null;card(q,run.done[q.id]);verdict()}
function next(){
 if(!run)return;const st=run.stops[run.s];
 if(run.mode==='review'){if(run.i<st.list.length-1)run.i++;else{run.s++;run.i=0}return ask()}
 if(!run.done[st.list[run.i]])return;
 // The next one still open on this machine, going around.
 for(let n=1;n<=st.list.length;n++){const j=(run.i+n)%st.list.length;if(!run.done[st.list[j]]){run.i=j;return ask()}}
 run.s++;run.i=0;ask()}
function finish(){
 if(run.mode==='review'){location.hash='result';return}
 run.log?.end();const id=run.log?.id,ref=run.ref,all=run.ids.length,ok=run.ids.filter(id=>run.done[id]?.ok).length,left=run.mode==='misses'?missed().filter(id=>run.ids.includes(id)):missed(),name=run.name,fix=run.mode==='misses';
 where.hidden=true;again.hidden=true;cap.textContent='';stage?.chips([]);
 put(`<h1 tabindex="-1">${fix?left.length?'One more round':'All fixed':'Done: '+esc(name)}</h1><p class="score"><b>${ok}</b> of ${all} right</p>
 ${fix?left.length?`<p class="lede">${plural(left.length,'question')} still ${left.length===1?'needs':'need'} another right answer.</p>`:'<p class="lede">You have each of these right twice. They are off the list.</p>':left.length?`<p class="lede">${plural(left.length,'question')} ${left.length===1?'is':'are'} waiting in Fix my misses.</p>`:'<p class="lede">Nothing is waiting in Fix my misses.</p>'}
 <div class="acts">${left.length?`<button type="button" class="button" data-do="fix">${fix?'Keep going':'Fix my misses'}</button>`:''}<a class="button quiet" href="#practice">Practice something else</a><a class="button quiet" href="#mock">Take a mock exam</a>${sheet(id)}</div>`);
 R?.after?.(page,{kind:'exam',ref});talk(`Finished. ${ok} of ${all} right.`);run=null}
/** The way to a printed copy: every question, their answer, the right one and the reason. My record makes it, from what this browser kept. */
const sheet=id=>id&&R.saving!=='no'?`<a class="button quiet" href="report.html#test=${id}">Print this test</a>`:'';
function fix(){const ids=missed();if(ids.length)return start(shuffle(ids),{mode:'misses',name:'your misses',ref:'misses',back:''});run=null;mode('start');put(`${back()}<h1 tabindex="-1">Fix my misses</h1><p class="lede">Nothing to fix. When you get a question wrong, it waits here until you have it right twice.</p><div class="acts"><a class="button" href="#practice">Practice</a><a class="button quiet" href="#mock">Take a mock exam</a></div>`);open()}

/* ---------- the mock exam ---------- */
let clock=0,tick=0;
const used=()=>D.run?(D.run.used||0)+(clock?Date.now()-clock:0):0,hms=ms=>{const s=Math.floor(ms/1000),h=Math.floor(s/3600);return(h?h+':'+String(Math.floor(s/60)%60).padStart(2,'0'):Math.floor(s/60))+':'+String(s%60).padStart(2,'0')};
function stopClock(){if(D.run&&clock){D.run.used=used();save()}clock=0;clearInterval(tick)}
function startClock(){stopClock();clock=Date.now();tick=setInterval(()=>{const c=$('.clock b');if(c)c.textContent=hms(used())},1000)}
addEventListener('pagehide',stopClock);
function setup(want=''){
 run=null;mode('start');where.hidden=true;again.hidden=true;cap.textContent='';
 put(`${back()}<h1 tabindex="-1">Mock exam</h1><p class="lede">Like the real one: ${PER} questions a section, and no answers until the end. Every topic comes up. Everyone takes Core. Pick at least one type to go with it.</p>
 <fieldset class="secs"><legend class="sr">Sections</legend>${B.sections.map((s,i)=>`<label><input type="checkbox" value="${s.key}" ${i<1?'checked disabled':want.split('+').includes(s.key)?'checked':''}><b>${esc(s.title)}</b><span>${esc(s.who||'')}</span></label>`).join('')}</fieldset>
 <p class="total" aria-live="polite"></p><div class="acts"><button type="button" class="button" data-do="begin">Start the exam</button><button type="button" class="button quiet" data-do="all">All four (Universal)</button></div>
 ${D.run?'<p class="small">You have a mock exam open. Starting a new one replaces it. <a href="#exam">Go on with it</a></p>':''}`);
 total();open()}
const chosen=()=>$$('.secs input:checked').map(i=>i.value);
const share=k=>Math.min(PER,idsOf(q=>q.section===k&&!q.job).length),mark=n=>n===PER?PASS:Math.ceil(n*PASS/PER);
function total(){const k=chosen(),n=k.reduce((a,s)=>a+share(s),0);$('.total').textContent=k.length>1?`${n} questions. To pass a section, get ${mark(share(k[0]))} of ${share(k[0])} right. Each section counts on its own.`:'Pick at least one type.';$('[data-do=begin]').disabled=k.length<2}
function begin(keys){
 const ids=[];for(const s of B.sections)if(keys.includes(s.key))ids.push(...deal(B.questions.filter(q=>q.section===s.key),PER,shuffle).map(q=>q.id));
 D.run={ids,secs:keys,order:Object.fromEntries(ids.map(id=>[id,mix(Q.get(id))])),pick:{},flag:{},at:0,used:0};mockLog(newLog());location.hash==='#exam'?sit():location.hash='exam'}
/** The mock exam in the record: where it stands now, and the whole paper in a few characters, so a file saved in the middle goes on with it on another computer. */
const keysOf=()=>B.sections.filter(s=>D.run.secs.includes(s.key)).map(s=>s.key).join('+'),newLog=()=>R?.begin({kind:'mock',ref:keysOf(),title:'Mock exam: '+keysOf().split('+').map(k=>SEC.get(k).title.split(':')[0]).join(' and '),of:D.run.ids.length});
const pack=r=>r.ids.map(id=>`${id}:${r.order[id].join('')}:${r.pick[id]??''}${r.flag[id]?'!':''}`).join(),answered=r=>r?Object.keys(r.pick).length:-1;
function mockLog(a=R?.open('mock',keysOf())){const r=D.run;a?.place({at:r.at,done:answered(r),of:r.ids.length,used:Math.round(used()/1000),run:pack(r)});if(a)r.try=a.id;save()}
function unpack(t){
 const r={ids:[],secs:t.ref.split('+').filter(k=>SEC.has(k)),order:{},pick:{},flag:{},at:0,used:(+t.place.used||0)*1000,try:t.id};
 for(const x of String(t.place.run).split(',')){const [,id,o,k,f]=/^([\w-]+):([0-3]{4}):([0-3]?)(!?)$/.exec(x)||[];if(!Q.has(id)||r.order[id]||new Set(o).size<4||!r.secs.includes(Q.get(id).section))return null;r.ids.push(id);r.order[id]=[...o].map(Number);if(k)r.pick[id]=+k;if(f)r.flag[id]=1}
 r.at=Math.max(0,Math.min(r.ids.length-1,Math.floor(+t.place.at)||0));return r}
/** Which mock exam is open: this browser's own, or one that came in with a file. The same one from two computers: the copy with more answers. One they finished on another computer is closed here too. */
function sync(want){
 const l=R?.tries({kind:'mock'})||[],mine=l.find(t=>t.id===D.run?.try);if(mine&&!mine.open)D.run=null;
 const t=l.filter(t=>t.open&&t.place?.run&&(want?t.id===want:!D.run||t.id===D.run.try)).pop(),r=t&&unpack(t);if(r&&(t.id!==D.run?.try||answered(r)>answered(D.run))){stopClock();D.run=r}save()}
function sit(id){
 sync(id);if(!D.run){location.hash='mock';return}
 if(D.run.ids.some(id=>!Q.has(id))){D.run=null;save();location.hash='mock';return}   // The questions changed since.
 if(!R?.open('mock',keysOf()))mockLog(newLog());run=null;mode('mock');paper();startClock()}
function paper(focus=true){
 const r=D.run,id=r.ids[r.at],q=Q.get(id),s=SEC.get(q.section),mine=r.ids.filter(i=>Q.get(i).section===q.section),n=r.ids.length;
 put(`<div class="sheet"><div class="head"><p>${esc(s.title)}, question ${mine.indexOf(id)+1} of ${mine.length}</p><p class="clock">${D.clock?`<span class="sr">Time used</span><b>${hms(used())}</b>`:''}<button type="button" class="link" data-do="clock" aria-pressed="${!D.clock}">${D.clock?'Hide the clock':'Show the clock'}</button></p></div>
 <h2 class="ask" id="ask" tabindex="-1">${tidy(q.q)}</h2>
 <div class="answers" role="radiogroup" aria-labelledby="ask">${r.order[id].map((k,i)=>`<label class="ans"><input type="radio" name="a" value="${k}" ${r.pick[id]===k?'checked':''}><kbd aria-hidden="true">${i+1}</kbd><span>${tidy(q.a[k])}</span></label>`).join('')}</div>
 <div class="foot"><button type="button" class="button quiet" data-do="prev" ${r.at?'':'disabled'}>Back</button><button type="button" class="flag" data-do="flag" aria-pressed="${!!r.flag[id]}">Come back to this</button><button type="button" class="button next" data-do="on">${r.at<n-1?'Next':'Finish'} <kbd>Enter</kbd></button></div></div>
 <nav class="map" aria-label="All questions"><p><b>${Object.keys(r.pick).length}</b> of ${n} answered</p>${r.secs.map(k=>`<h3>${esc(SEC.get(k).title)}</h3><ol>${r.ids.map((i,j)=>[i,j]).filter(([i])=>Q.get(i).section===k).map(([i,j],m)=>`<li><button type="button" data-at="${j}" class="${r.pick[i]!==undefined?'has ':''}${r.flag[i]?'flagged ':''}" ${j===r.at?'aria-current="true"':''} aria-label="Question ${m+1}${r.pick[i]!==undefined?', answered':''}${r.flag[i]?', come back':''}">${m+1}</button></li>`).join('')}</ol>`).join('')}<button type="button" class="link" data-do="finish">Finish the exam</button></nav>`,focus)}
function to(i){const r=D.run;if(i>=r.ids.length)return done();r.at=Math.max(0,i);mockLog();paper()}
function done(){
 const r=D.run,open=r.ids.filter(i=>r.pick[i]===undefined).length,flags=r.ids.filter(i=>r.flag[i]).length;let d=$('#done');if(!d){d=document.createElement('dialog');d.id='done';d.setAttribute('aria-labelledby','doneT');document.body.append(d)}
 d.innerHTML=`<h2 id="doneT">Finish the exam?</h2><p>${open?`${plural(open,'question')} ${open===1?'has':'have'} no answer. A blank counts as wrong.`:'Every question has an answer.'}${flags?` You marked ${flags} to come back to.`:''}</p><div class="acts"><button type="button" class="button" data-done="yes" autofocus>Finish</button><button type="button" class="button quiet" data-done="no">Keep working</button></div>`;
 d.onclick=e=>{const k=e.target.closest('[data-done]')?.dataset.done;if(k){d.close();if(k==='yes')grade()}};d.showModal()}
function grade(){
 stopClock();const r=D.run,sec={},log=R?.open('mock',keysOf())||newLog();log?.place({run:pack(r)});for(const k of r.secs)sec[k]=[0,0];
 for(const id of r.ids){const q=Q.get(id),ok=r.pick[id]===q.c;sec[q.section][1]++;if(ok)sec[q.section][0]++;note(id,ok);log?.answer(logged(id,r.pick[id]))}log?.end({used:r.used/1000});
 D.mocks.push({try:log?.id,t:Date.now(),used:r.used,sec,ids:r.ids,order:r.order,pick:r.pick});while(D.mocks.length>12)D.mocks.shift();D.mocks.slice(0,-1).forEach(m=>{delete m.ids;delete m.order;delete m.pick});   // Only the last one can be walked through.
 D.run=null;save();location.hash='result'}
/** Clearing takes the tries out of My record too, so it says how many there are, and offers a copy first. */
function wipe(){
 const real=k=>(R?.tries({kind:k})||[]).filter(t=>!t.old),m=real('mock').filter(t=>!t.open&&!t.left).length,p=real('exam').length,has=[m&&plural(m,'mock exam'),p&&plural(p,'practice try').replace('trys','tries'),D.run&&'the mock exam you have open'].filter(Boolean);
 let d=$('#wipe');if(!d){d=document.createElement('dialog');d.id='wipe';d.className='ask';d.setAttribute('aria-labelledby','wipeT');document.body.append(d)}
 d.innerHTML=`<h2 id="wipeT">Clear your exam progress?</h2><p>${has.length?`This erases ${has.length>1?has.slice(0,-1).join(', ')+' and '+has.at(-1):has[0]} from My record, and every question starts as new.`:'Every question starts as new.'} You cannot get it back. Your lessons and everything else stay.</p><div class="acts">${has.length?'<button type="button" class="button quiet" data-wipe="copy">Save a copy first</button>':''}<button type="button" class="button" data-wipe="yes">Clear it</button><button type="button" class="button quiet" data-wipe="no" autofocus>Keep it</button></div><p class="small" role="status"></p>`;
 d.onclick=e=>{const k=e.target.closest('[data-wipe]')?.dataset.wipe;if(!k)return;if(k==='copy'){R.download();$('[role=status]',d).textContent=`Saved as ${R.file()}. Look in your downloads.`;return}
  d.close();if(k==='yes'){Object.assign(D,{q:{},mocks:[],run:null});save();for(const kind of ['exam','mock'])R?.wipe({kind});home(true);talk('Cleared. Every question is new.')}};d.showModal()}
let show='missed';
/** What this result would earn: Core has to pass, and every type counts on its own. */
function earned(m){const ok=k=>m.sec[k]&&m.sec[k][0]>=mark(m.sec[k][1]),types=B.sections.slice(1).filter(s=>ok(s.key)).map(s=>s.title.split(':')[0]);
 if(!ok(B.sections[0].key))return['Not yet',types.length?`You passed ${types.join(' and ')}, but Core has to pass too.`:'Core has to pass, and at least one type with it.'];
 return types.length===B.sections.length-1?['You passed all four','On the real test that earns Universal certification.']:types.length?['You passed',`On the real test that earns ${types.join(' and ')} certification.`]:['Not yet','You passed Core. Now at least one type has to pass with it.']}
function result(){
 run=null;const m=D.mocks.at(-1);if(!m?.ids){location.hash='mock';return}mode('result');
 const [head,gets]=earned(m),bad=m.ids.filter(id=>Q.has(id)&&m.pick[id]!==Q.get(id).c),list=show==='missed'?bad:m.ids.filter(id=>Q.has(id)),by=stops(list),topics=new Map;
 for(const id of m.ids){const q=Q.get(id);if(!q)continue;const k=q.section+'.'+q.topic,t=topics.get(k)||{q,n:0,ok:0};t.n++;if(m.pick[id]===q.c)t.ok++;topics.set(k,t)}
 const weak=[...topics].filter(([,t])=>t.ok<t.n).sort((a,b)=>(b[1].n-b[1].ok)-(a[1].n-a[1].ok)).slice(0,6);
 put(`<div class="sheet"><h1 tabindex="-1">${head}</h1><p class="lede">${gets}</p><p class="small">The pass mark is ${PASS} of ${PER} in each section.${m.used?` Time used: ${hms(m.used)}.`:''}</p>
 <ul class="cards">${Object.entries(m.sec).map(([k,[r,n]])=>{const w=mark(n),ok=r>=w;return `<li class="${ok?'pass':'fail'}"><h2>${esc(SEC.get(k).title)}</h2><p class="score"><b>${r}</b> of ${n}</p><p class="bar2" aria-hidden="true"><i style="width:${100*r/n}%"></i><u style="left:${100*w/n}%"></u></p><p>${ok?TICK+' Pass':CROSS+` ${plural(w-r,'more')} to pass`.replace('mores','more')}</p></li>`}).join('')}</ul>
 ${weak.length?`<h2>Where to work next</h2><ul class="topics">${weak.map(([k,t])=>`<li><a href="#topic=${k}">${esc(topicOf(t.q).title)}</a>${meter({all:t.n,seen:t.n,right:t.ok})}<span>${t.ok} of ${t.n}</span></li>`).join('')}</ul>`:''}
 <h2>Walk through the answers</h2><p>The camera takes you to each machine and plays the answer out.</p>
 <div class="seg" role="group" aria-label="Show"><button type="button" data-show="missed" aria-pressed="${show==='missed'}">What I missed (${bad.length})</button><button type="button" data-show="all" aria-pressed="${show==='all'}">All ${m.ids.length}</button></div>
 ${by.length?`<ul class="machines">${by.map((s,i)=>`<li><button type="button" data-review="${i}"><b>${esc(X.book[s.scene].title)}</b><span>${plural(s.list.length,'question')}</span></button></li>`).join('')}</ul>`:'<p class="lede">You did not miss any.</p>'}
 <div class="acts">${bad.length?'<button type="button" class="button" data-do="fix">Fix my misses</button>':''}${sheet(m.try)}<a class="button quiet" href="#mock">Take another</a><a class="button quiet" href="#">All ways to practice</a></div></div>`);if(m.try)R?.after?.($('.sheet',page),{kind:'mock',ids:[m.try]});
 talk(`${head}. ${gets} ${Object.entries(m.sec).map(([k,[r,n]])=>`${SEC.get(k).title}, ${r} of ${n}`).join('. ')}`)}
/** It has an address of its own, so Back and "Back to the result" both leave it. */
function review(at){const m=D.mocks.at(-1);if(!m?.ids){location.hash='mock';return}const ids=m.ids.filter(id=>Q.has(id)&&(show==='all'||m.pick[id]!==Q.get(id).c)),dn={};for(const id of ids){const k=m.pick[id];dn[id]={k,ok:k===Q.get(id).c}}run={mode:'review',name:'your mock exam',back:'result',ids,s:at,i:0,done:dn,order:{...m.order},dug:{},log:R?.late(m.try),stops:stops(ids)};if(!run.stops[at]){location.hash='result';return}open();ask()}

/* ---------- moving around the page ---------- */
function route(first){
 const [k,v]=location.hash.slice(1).split('=');
 if(k==='practice')chooser();else if(k==='walk'&&!v)chooser('walk');
 else if(k==='walk'&&X.book[v]&&scenes().some(s=>s.k===v))start(idsOf(q=>X.of(q).name===v),{name:X.book[v].title,ref:'walk.'+v,back:'walk'});
 else if(k==='section'&&SEC.has(v))start(idsOf(q=>q.section===v),{name:SEC.get(v).title,ref:v,back:'practice'});
 else if(k==='topic'&&v){const [s,t]=v.split('.'),ids=idsOf(q=>q.section===s&&q.topic===t);ids.length?start(ids,{name:topicOf(Q.get(ids[0])).title,ref:v,back:'practice'}):home(!first)}
 else if(k==='q'&&Q.has(v))start([v],{name:'one question',ref:'one',back:'practice'});
 else if(k==='only'&&v){const ids=v.split(',').filter(id=>Q.has(id));ids.length?start(ids,{name:'the ones you missed',ref:'only',back:''}):home(!first)}
 else if(k==='misses')fix();else if(k==='mock')setup(v);else if(k==='exam')sit(v);else if(k==='result')result();else if(k==='review')review(+v||0);else home(!first)}
addEventListener('hashchange',()=>route());
document.addEventListener('click',e=>{
 const t=e.target.closest('[data-pick],[data-dig],[data-do],[data-at],[data-show],[data-review]');if(!t)return;const d=t.dataset;
 if(d.pick!==undefined&&run)return answer(+d.pick);if(d.dig!==undefined)return choose(+d.dig);if(d.at!==undefined)return to(+d.at);if(d.show){show=d.show;return result()}if(d.review!==undefined){location.hash='review='+d.review;return}
 ({next,dig,less,fix:()=>location.hash==='#misses'?fix():location.hash='misses',begin:()=>begin(chosen()),all:()=>{$$('.secs input').forEach(i=>{i.checked=true});total();begin(chosen())},on:()=>to(D.run.at+1),prev:()=>to(D.run.at-1),finish:done,
  flag(){const r=D.run,id=r.ids[r.at];r.flag[id]?delete r.flag[id]:r.flag[id]=1;mockLog();paper(false);$('[data-do=flag]').focus()},clock(){D.clock=!D.clock;save();paper(false);$('[data-do=clock]').focus()},
  afresh(){run.log?.end({left:true});route()},
  wipe}[d.do]||(()=>{}))()});
document.addEventListener('change',e=>{if(e.target.closest('.secs'))total();else if(e.target.name==='a'&&D.run){const r=D.run;r.pick[r.ids[r.at]]=+e.target.value;mockLog();const b=$(`[data-at="${r.at}"]`);b?.classList.add('has');const c=$('.map b');if(c)c.textContent=Object.keys(r.pick).length}});
document.addEventListener('keydown',e=>{
 if(e.ctrlKey||e.metaKey||e.altKey||$('dialog[open]')||e.target===$('input',dial)&&e.key!=='Enter')return;const m=room.dataset.mode,on=e.target.closest?.('button,a,summary');
 if(/^[1-4]$/.test(e.key)){const b=$$(m==='mock'?'.answers input':run?.on?'.answers [data-dig]':'.answers [data-pick]:not([disabled])',page)[e.key-1];if(b){e.preventDefault();m==='mock'?(b.focus(),b.click()):b.click()}}
 else if(e.key==='Escape'&&run?.on&&!e.defaultPrevented){e.preventDefault();less()}
 else if(e.key==='Enter'&&!on&&!e.repeat){if(m==='mock'){e.preventDefault();to(D.run.at+1)}else if(m==='walk'&&run&&(run.on?run.on.done:run.done[now()?.id])){e.preventDefault();next()}}});
route(true);
window.Frost608={get stage(){return stage},get run(){return run},store:D};
})();
