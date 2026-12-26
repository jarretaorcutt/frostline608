/* My record: where they stopped, what they have done, first try and best, what they know and what to study next. Also the printed score report, and a test they took with every answer.
   record.js keeps the tries and tally.js says what they mean. This file only draws. class.js uses Report.view and Report.paper for each student, so a teacher and a student look at the same thing.

   Report.view(tries,{they,not,work})   the page for one record, as HTML. `they` is a teacher looking at somebody else's: no buttons that change anything. `not` is an address the page shows already
   Report.paper(tries,{name,class,saved,changed,work})   the printed score report. Every row is on it, and most records take one sheet, front and back. `work` is a teacher's list: {due,items}, items from Tally.list.state
   Report.bank()  then  Report.took(try,{name,class},only)   one practice set or mock exam on paper: each question, their answer, the right one and the reason
   Report.pages(html,[wide,high])   how many sheets that takes, in inches inside the margins, or 0 when the browser will not say
   Report.ask({title,html,yes,no,also})   a question in a box. Gives back 'yes', 'also' or '' */
(function(){
'use strict';
const Y=window.Tally,R=window.Record,{T,esc,day,long,span}=Y,$=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)],plural=(n,one,many)=>n===1?T(one):T(many,{n:n.toLocaleString()});
const SAY={strong:'Strong',fair:'Getting there',weak:'Needs work',none:'Not tried yet'};
const PIC={strong:'<circle cx="8" cy="8" r="8" fill="var(--strong)"/><path d="m4.300 8.300 2.600 2.600 4.900-5.500" fill="none" stroke="var(--on)" stroke-width="1.900" stroke-linecap="round" stroke-linejoin="round"/>',fair:'<circle cx="8" cy="8" r="7" fill="none" stroke="var(--fair)" stroke-width="2"/><path d="M8 2.500a5.500 5.500 0 0 1 0 11z" fill="var(--fair)"/>',weak:'<path d="M8 .8 15.800 14.800H.2z" fill="var(--weak)"/><path d="M8 5.600v4.200M8 12.300v.2" stroke="var(--on)" stroke-width="1.800" stroke-linecap="round"/>',none:'<circle cx="8" cy="8" r="6.500" fill="none" stroke="var(--none)" stroke-width="1.500" stroke-dasharray="2.600 2.500"/>'};
/** Strong, getting there, needs work or not tried: a shape as well as a color. */
const mk=l=>`<svg class="mk ${l}" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">${PIC[l]}</svg>`;
const pc=v=>v===null||v===undefined?'':v+'%',tries=n=>n===1?T('1 try'):T('{n} tries',{n});
/** The best score as a bar. The darker part is the first try, the lighter part is what came after it. */
const bar=(first,best)=>`<span class="rb" aria-hidden="true" style="--a:${first??0}%;--b:${best??0}%"><i></i>${best>first?'<u></u>':''}</span>`;
const go=(x,cls='',word='')=>x&&x.h?`<a class="${cls}" href="${esc(x.h)}">${esc(word||x.t)}</a>`:'';

/* ---------- the numbers at the top ---------- */
/** Each question counts once, by its first answer. The questions of a mock exam from before this record are in the old practice list already. Follow-ups are counted apart. */
function facts(list){
 const l=Y.lessons(list),seen=new Map,days=new Set,had=list.some(t=>t.old&&t.kind==='exam');let right=0,all=0,dug=0,dugRight=0;
 for(const t of list){if(t.sum&&!(t.old&&t.kind==='mock'&&had)){right+=t.sum.right;all+=t.sum.done}for(const i of t.items)if(!/\/more-\d+$/.test(i.id)&&!seen.has(i.id))seen.set(i.id,i.ok);dug+=t.extra?.done||0;dugRight+=t.extra?.right||0;const d=Y.when(t);if(d)days.add(new Date(d).toDateString())}
 for(const ok of seen.values()){all++;if(ok)right++}
 return{l,right,all,share:Y.pct(right,all),dug,dugRight,exam:Y.exam(list),used:list.reduce((a,t)=>a+t.used,0),days:days.size}}
function top(f){
 const b=Object.values(f.exam.best),good=b.filter(p=>p.pass).length,tile=(k,v,s,more='')=>`<li><p class="k">${k}</p><p class="v">${v}</p>${more}<p class="s">${s}</p></li>`;
 return`<ul class="recTop">${tile(T('Lessons finished'),`${f.l.done.length} <small>${T('of {n}',{n:f.l.all.length})}</small>`,f.l.done.length?T('{p}% of the course',{p:Y.pct(f.l.done.length,f.l.all.length)}):T('None yet'),`<span class="rb" aria-hidden="true" style="--a:${100*f.l.done.length/f.l.all.length}%"><i></i></span>`)}${
  tile(T('Right the first time'),f.all?`${f.share}<small>%</small>`:'0',f.all?T('{r} of {n} questions',{r:f.right.toLocaleString(),n:f.all.toLocaleString()})+(f.dug?'. '+T('Going deeper: {r} of {n}',{r:f.dugRight,n:f.dug}):''):T('No questions answered yet'),f.all?`<span class="rb" aria-hidden="true" style="--a:${f.share}%"><i></i></span>`:'')}${
  tile(T('Mock exam'),b.length?`${good} <small>${T('of {n} sections passed',{n:b.length})}</small>`:T('Not yet'),b.length?b.map(p=>`${esc(p.name)} ${p.right}/${p.of}`).join(', ')+`. <span class="tie">${T('To pass: {n} of {of}',{n:b[0].need,of:b[0].of})}</span>`:T('{n} questions a section, like the real one',{n:Y.PER}))}${
  tile(T('Time spent'),span(f.used)?span(f.used).replace(/ (h|min)/g,' <small>$1</small>'):'0',f.days?f.days===1?T('On 1 day'):T('On {n} days',{n:f.days}):T('Counted while a page is open in front of you'))}</ul>`}

/* ---------- what to study next, and the skills ---------- */
function nextUp(list,they,not,work){const n=Y.next(list,4,not,work);return n.length?`<section class="recNext"><h2>${they?T('What to study next'):T('Study this next')}</h2><ol>${n.map(x=>`<li><a href="${esc(x.h)}"><b>${esc(x.t)}</b><span>${esc(x.why)}</span></a></li>`).join('')}</ol></section>`:''}
const split=s=>{const n=Math.max(s.all,s.list.length),w=k=>s[k]?`<i class="${k}" style="flex:${s[k]}"></i>`:'',rest=n-s.list.length;return`<span class="seg" aria-hidden="true">${w('strong')}${w('fair')}${w('weak')}${rest>0?`<i class="none" style="flex:${rest}"></i>`:''}</span>`};
const count=s=>[['strong',T('{n} strong',{n:s.strong})],['fair',T('{n} getting there',{n:s.fair})],['weak',s.weak===1?T('1 needs work',{}):T('{n} need work',{n:s.weak})]].filter(([k])=>s[k]).map(([,t])=>t).join(', ');
const skill=s=>`<li class="${s.level}">${mk(s.level)}<div><p class="nm"><span class="sr">${T(SAY[s.level])}: </span>${esc(s.name)}</p><p class="s">${s.seen?T('{r} of {n} right the first time',{r:s.right,n:s.seen}):T('Not tried yet')}${s.level==='strong'?'':[go(s.learn,'',s.learn?T('Study: {lesson}',{lesson:s.learn.t}):''),go(s.drill)].filter(Boolean).map(a=>' '+a).join('')}</p></div></li>`;
const untried=id=>({...Y.about(id),id,level:'none',seen:0,drill:null});
function know(list,they){
 const s=Y.skills(list),b=Y.strands(s),weak=s.filter(x=>x.level==='weak');if(!s.length)return'';
 return`<section class="recKnow"><h2>${they?T('What they know'):T('What you know')}</h2>
 <p class="key">${rank(['strong','fair','weak',...(b.some(x=>x.all>x.list.length)?['none']:[])])}</p>
 <div class="strands">${b.map(x=>`<details data-k="s:${esc(x.name)}"><summary><b>${esc(x.name)}</b>${split(x)}<span class="s">${count(x)}</span></summary><ul class="skills">${[...x.list,...x.rest.map(untried)].map(skill).join('')}</ul></details>`).join('')}</div>
 ${weak.length?`<h3>${T('Needs work')}</h3><ul class="skills">${weak.slice(0,5).map(skill).join('')}</ul>`:''}
 <p class="fine">${they?T('Only the last five answers on a skill count here, so an old mistake fades once they have it right.'):T('Only the last five answers on a skill count here, so an old mistake fades once you have it right.')}</p></section>`}

/* ---------- progress ---------- */
/** One column for each day they worked, or each week or month: how many skills stood where at the end of it. The strong ones stand on the ground line, so they are easy to compare. */
const EACH={day:'Skills at the end of each day of work.',week:'Skills at the end of each week with work.',month:'Skills at the end of each month with work.',year:'Skills at the end of each year with work.'};
const round=n=>[4,10,20,30,40,50,60,80,100,120,160,200,300].find(x=>x>=n)||Math.ceil(n/100)*100,rank=l=>l.map(k=>`<span>${mk(k)}${T(SAY[k])}</span>`).join('');
function chart(g){
 const l=g.list,top=round(Math.max(...l.map(x=>x.strong+x.fair+x.weak))),on=x=>g.by==='month'||g.by==='year'?new Date(x.last).toLocaleDateString(document.documentElement.lang||'en-US',g.by==='year'?{year:'numeric'}:{month:'short',year:'2-digit'}):day(x.last),bit=(x,k)=>x[k]?`<i class="${k}" style="flex:${x[k]}"></i>`:'',every=l.length>8?2:1;
 return`<div class="grow"><p class="ax" aria-hidden="true"><b>${top}</b><b>${top/2}</b><b>0</b></p><ol>${l.map((x,i)=>{const n=x.strong+x.fair+x.weak,said=esc(T('{d}: {x}',{d:on(x),x:count(x)}));return`<li data-say="${said}"><span class="sr">${said}</span><span class="col" aria-hidden="true"><span style="height:${100*n/top}%">${bit(x,'weak')}${bit(x,'fair')}${bit(x,'strong')}</span></span><span class="d${(l.length-1-i)%every?' alt':''}" aria-hidden="true">${esc(on(x))}</span></li>`}).join('')}</ol></div>`}
const grown=l=>esc(T('Strong skills: {a} on {d}, {b} on {e}.',{a:l[0].strong,d:day(l[0].last),b:l.at(-1).strong,e:day(l.at(-1).last)}));
function rise(list,they){
 const g=Y.growth(list),l=g.list;if(!l.length)return'';
 return`<section class="recRise"><h2>${they?T('Progress'):T('Your progress')}</h2><p class="said">${grown(l)}</p><p class="key">${rank(['strong','fair','weak'])}</p>${chart(g)}<p class="fine" data-each="${esc(T(EACH[g.by]))}">${esc(T(EACH[g.by]))}</p>
 <details data-k="rise"><summary>${T('See the numbers')}</summary><div class="wide"><table class="recT"><thead><tr><th scope="col">${T('Date')}</th>${['strong','fair','weak'].map(k=>`<th scope="col">${T(SAY[k])}</th>`).join('')}<th scope="col">${T('Questions')}</th><th scope="col">${T('Right the first time')}</th></tr></thead><tbody>${l.slice().reverse().map(x=>`<tr><th scope="row">${esc(day(x.last))}</th><td>${x.strong}</td><td>${x.fair}</td><td>${x.weak}</td><td>${x.done}</td><td>${x.done?pc(Y.pct(x.right,x.done)):''}</td></tr>`).join('')}</tbody></table></div></details></section>`}
/** Point at a column and the line under the picture says its numbers. The table under it has them all. */
document.addEventListener('pointerover',e=>{const li=e.target.closest?.('.grow li'),p=(li||$('.recRise .grow.on'))?.closest('.recRise')?.querySelector('[data-each]');if(!p)return;$$('.grow .at').forEach(x=>x.classList.remove('at'));li?.classList.add('at');li?.closest('.grow').classList.add('on');if(!li)$$('.grow.on').forEach(x=>x.classList.remove('on'));p.textContent=li?li.dataset.say:p.dataset.each});

/* ---------- the 608 exam ---------- */
/** A test that is over can be read again, question by question. */
const seeIt=(t,they)=>!/^(exam|mock)$/.test(t.kind)||t.open||!t.items.length||t.old?'':they?`<button type="button" class="link" data-test="${esc(t.id)}">${T('See this test')}</button>`:`<a href="#test=${esc(t.id)}">${T('See this test')}</a>`;
function test(list,e,they){
 if(!e.seen&&!e.mocks.length)return'';
 return`<section class="recExam"><h2>${T('Section 608 exam')}</h2><div class="wide"><table class="recT stack"><thead><tr><th scope="col">${T('Section')}</th><th scope="col">${T('Practice: right the first time')}</th><th scope="col"><span class="sr">${T('Share')}</span></th><th scope="col">${T('Best mock exam')}</th></tr></thead><tbody>${
  e.sections.map(s=>{const m=e.best[s.s],p=Y.pct(s.first,s.seen);return`<tr><th scope="row">${they?esc(s.name):`<a href="exam.html#section=${s.s}">${esc(s.name)}</a>`}</th><td data-l="${T('Practice')}">${s.seen?`<b>${p}%</b> ${T('{r} of {n}',{r:s.first,n:s.seen})}`:T('Not tried yet')}</td><td class="b">${s.seen?bar(p,p):''}</td><td data-l="${T('Best mock exam')}">${m?`${mk(m.pass?'strong':'weak')}<b>${m.right}</b> ${T('of {n}',{n:m.of})}, ${m.pass?T('pass'):T('{n} short',{n:m.need-m.right})}`:T('Not taken')}</td></tr>`}).join('')}</tbody></table></div>
 ${e.mocks.length?`<details data-k="mocks"><summary>${they?plural(e.mocks.length,'The mock exam they took','Every mock exam they took ({n})'):plural(e.mocks.length,'The mock exam you took','Every mock exam you took ({n})')}</summary><div class="wide"><table class="recT"><thead><tr><th scope="col">${T('Date')}</th>${e.sections.map(s=>`<th scope="col">${esc(s.name)}</th>`).join('')}<th scope="col">${T('Time')}</th><th scope="col"><span class="sr">${T('The test')}</span></th></tr></thead><tbody>${e.mocks.slice().reverse().map(m=>`<tr><th scope="row">${esc(day(m.when))}</th>${e.sections.map(s=>{const p=m.parts.find(p=>p.s===s.s);return`<td>${p?`${mk(p.pass?'strong':'weak')}<span class="sr">${p.pass?T('Pass'):T('Not a pass')}: </span>${p.right}/${p.of}`:''}</td>`}).join('')}<td>${span(m.t.used)}</td><td>${seeIt(m.t,they)}</td></tr>`).join('')}</tbody></table></div></details>`:''}</section>`}

/* ---------- every try ---------- */
const note=t=>t.open?Y.at(t).say||T('Still open'):t.left?T('Not finished'):'';
const dug=t=>t.extra?.done?`<small>${T('Going deeper: {r} of {n}',{r:t.extra.right,n:t.extra.done})}</small>`:'';
/** What they missed in the last finished try and have not put right since, each with a link to it. */
function misses(r){
 if(r.kind==='exam'||r.kind==='mock'){const last=[...r.tries].reverse().find(t=>t.items.length),still=new Set(Y.missed(R.tries())),ids=(last?.items||[]).filter(i=>!i.ok).map(i=>i.id.slice(5)).filter(id=>still.has(id));return ids.length?`<a class="button quiet" href="exam.html#only=${esc(ids.join(','))}">${ids.length===1?T('Only the one you missed'):T('Only the {n} you missed',{n:ids.length})}</a>`:''}
 if(r.kind!=='lesson')return'';const {all,left}=R.misses('lesson',r.ref),steps=[...new Set(left.map(i=>i.split('/')[1]).filter(Boolean))];
 return steps.length?`<p class="missed">${T('Still to fix from last time:')} ${steps.slice(0,8).map(s=>`<a href="course/${esc(r.ref)}.html#${esc(s)}">${esc(Y.words(s))}</a>`).join(', ')}${steps.length>8?' '+T('and {n} more',{n:steps.length-8}):''}</p>`:all.length?`<p class="missed">${T('You have since fixed everything you missed in it.')}</p>`:''}
function row(r,they){
 const x=r.thing,b=r.best,f=r.first,when=Y.when(r.last),state=b?`<b>${pc(b.score)}</b>${f&&b.score>f.score?` <small>${T('from {p}%',{p:f.score})}</small>`:''}`:r.done?`<b>${T('Done')}</b>`:`<b class="open">${r.open?T('Started'):T('Not finished')}</b>`,test=/^(exam|mock)$/.test(r.kind);
 return`<details class="recRow" data-k="${esc(r.key)}"><summary><span class="nm">${esc(x.t)}</span>${b?bar(f.score,b.score):'<span class="rb none" aria-hidden="true"></span>'}<span class="sc">${state}</span><span class="tr">${tries(r.tries.length)}</span><span class="dt">${esc(day(when))}</span></summary>
 <div class="in"><div class="wide"><table class="recT"><thead><tr><th scope="col">${T('Date')}</th><th scope="col">${T('Score')}</th><th scope="col">${T('Right the first time')}</th><th scope="col">${T('Time')}</th><th scope="col"><span class="sr">${T('Note')}</span></th></tr></thead><tbody>${r.tries.slice().reverse().map(t=>`<tr><th scope="row">${esc(t.old?T('Before this record began'):day(Y.when(t)))}</th><td>${pc(t.score)}</td><td>${t.done?T('{r} of {n}',{r:t.right,n:t.done}):''}${dug(t)}</td><td>${span(t.used)}</td><td>${[esc(note(t)),test?seeIt(t,they):''].filter(Boolean).join(' ')}</td></tr>`).join('')}</tbody></table></div>${r.practice?`<p class="missed">${plural(r.practice,'Single steps practiced once more.','Single steps practiced {n} more times.')}</p>`:''}
 ${they?'':`${r.kind==='lesson'?misses(r):''}<div class="acts">${x.h?`<a class="button${r.open?'':' quiet'}" href="${esc(r.open?Y.on(r.open):x.h)}">${r.open?Y.keeps(r.open)?T('Keep going'):T('Start again'):T('Go again')}</a>`:''}${r.kind==='lesson'?'':misses(r)}<button type="button" class="link" data-over="${esc(r.key)}">${T('Start this one over')}</button></div>`}</div></details>`}
/** On a phone the finished groups start closed, or the page would be ten screens long. */
function all(list,they){
 const g=Y.groups(Y.rows(list)),small=matchMedia('(max-width:760px)').matches;if(!g.length)return'';
 return`<section class="recAll"><h2>${they?T('Everything they did'):T('Everything you did')}</h2><p class="key"><span><i class="sw a"></i>${T('First try')}</span><span><i class="sw b"></i>${T('Better since')}</span></p>${g.map(x=>{const open=x.rows.filter(r=>r.open).length,done=x.rows.filter(r=>r.done).length;return`<details class="recGroup" data-k="g:${esc(x.name)}"${small&&!open?'':' open'}><summary><h3>${esc(T(x.name))}</h3><span class="s">${[done?T('{n} done',{n:done}):'',open?T('{n} open',{n:open}):''].filter(Boolean).join(', ')}</span></summary>${x.rows.map(r=>row(r,they)).join('')}</details>`}).join('')}</section>`}

function view(list,{they=false,not='',work}={}){const f=facts(list);const left=nextUp(list,they,not,work)+rise(list,they);return`${top(f)}<div class="recTwo">${left?`<div>${left}</div>`:''}${know(list,they)}</div>${test(list,f.exam,they)}${all(list,they)}`}

/* ---------- on paper ---------- */
const LOGO='<p class="mark"><svg viewBox="0 0 64 64" width="26" height="26" aria-hidden="true"><path fill="none" stroke="#00606f" stroke-width="5" stroke-linecap="round" d="M32 6v52M9.500 19l45 26M9.500 45l45-26"/></svg>Frostline</p>',LINE='<span class="line"></span>';
const cell=(k,v)=>`<div><dt>${k}</dt><dd>${v}</dd></div>`,made=saved=>`<p>${T('Frostline 608 by Jarret A. Orcutt. Free HVAC/R training:')} jarretaorcutt.github.io/frostline608${saved?' &nbsp; '+T('File saved {d}',{d:esc(long(saved))}):''}</p>`;
const HONEST=()=>`<p><b>${T('This is a record of practice. It is not a certificate.')}</b> ${T('The student’s own browser kept these scores, and nobody watched the work. Section 608 certification comes only from an exam given by an EPA-approved certification program (40 CFR 82.161).')}</p>`;
/** What a teacher asked for, on top of the report. Of a long list only what still needs something. */
function assigned({due='',items=[]}={}){
 if(!items.length)return'';const good=items.filter(s=>Y.list.mark(s)==='strong'),show=items.length>16?items.filter(s=>!good.includes(s)):items,rest=items.length-show.length;
 return`<section class="work"><h2>${T('Assigned work')}</h2><p class="s">${[due?T('Due {d}',{d:esc(long(Y.list.due(due)))}):'',T('{k} of {n} done',{k:items.filter(s=>s.state==='done').length,n:items.length})].filter(Boolean).join('. ')}.${rest?' '+plural(rest,'One went well and is not in this list.','{n} went well and are not in this list.'):''}</p>${show.length?`<ol>${show.map(s=>`<li>${mk(Y.list.mark(s))}<span>${esc(Y.full(s.key))}</span><small>${esc(Y.list.say(s))}</small></li>`).join('')}</ol>`:''}</section>`}
function paper(list,{name='',class:room='',saved=0,changed=false,work}={}){
 const f=facts(list),e=f.exam,idle=e.sections.filter(x=>!x.seen&&!e.best[x.s]),s=Y.skills(list),b=Y.strands(s),n=Y.next(list,5,'',work?.items),up=Y.growth(list),dates=list.map(Y.when).filter(Boolean),g=Y.groups(Y.rows(list)),from=dates.length?Math.min(...dates):0,to=dates.length?Math.max(...dates):0;
 const last=r=>{const d=Y.when(r.last);return d?new Date(d).toLocaleDateString(document.documentElement.lang||'en-US',{month:'numeric',day:'numeric',...(new Date(d).getFullYear()===new Date().getFullYear()?{}:{year:'2-digit'})}):''},best=r=>r.best?pc(r.best.score):r.done?T('done'):r.open?T('open'):T('left');
 /* Each kind of work is a small table with its own heading row, and a long one is cut into parts, so no column or page starts with numbers that have no name. */
 const cut=l=>{const k=Math.ceil(l.length/10),n=Math.ceil(l.length/k);return Array.from({length:k},(_,i)=>l.slice(i*n,i*n+n))},many=g.reduce((a,x)=>a+x.rows.length,0),heads=x=>[...new Set(x.rows.map(r=>r.thing.short?r.thing.s:''))].map(s=>({name:s?T('{name}, {section}',{name:T(x.name),section:T(s)}):T(x.name),rows:x.rows.filter(r=>(r.thing.short?r.thing.s:'')===s)}));
 const rows=g.flatMap(heads).flatMap(x=>cut(x.rows).map((part,i)=>({name:i?T('{name}, more',{name:x.name}):x.name,rows:part}))).map(x=>`<table><thead><tr><th scope="col">${esc(x.name)}</th><th scope="col">${T('Tries')}</th><th scope="col">${T('First')}</th><th scope="col">${T('Best')}</th><th scope="col">${T('Last')}</th></tr></thead><tbody>${x.rows.map(r=>`<tr><th scope="row"><span>${esc(r.thing.short||r.thing.t)}</span></th><td>${r.tries.length}</td><td>${pc(r.first?.score)}</td><td>${best(r)}</td><td>${esc(last(r))}</td></tr>`).join('')}</tbody></table>`).join(''),part=g.some(x=>x.rows.some(r=>!r.done));
 return`<article class="paper" data-foot="${esc([name,T('Practice record, not a certificate')].filter(Boolean).join('. '))}"><header>${LOGO}<p class="kind">${T('Score report')}</p></header>
 <h1>${name?esc(name):`<small>${T('Name')}</small>${LINE}`}</h1><dl class="who">${cell(T('Class'),room?esc(room):LINE)}${from?cell(T('Work from'),esc(Y.dates(from,to))):''}${cell(T('Printed'),esc(long(Date.now())))}</dl>
 ${changed?`<p class="warn">${T('This file was changed or damaged after it was saved. Check it with the student.')}</p>`:''}
 <dl class="sum">${cell(T('Lessons finished'),`<b>${f.l.done.length}</b> ${T('of {n}',{n:f.l.all.length})}`)}${cell(T('Right the first time'),f.all?`<b>${f.share}%</b> ${T('of {n} questions',{n:f.all.toLocaleString()})}`:T('No answers yet'))}${cell(T('Mock exam sections'),Object.keys(e.best).length?`<b>${Object.values(e.best).filter(p=>p.pass).length}</b> ${T('passed of {n} taken',{n:Object.keys(e.best).length})}`:T('None taken yet'))}${cell(T('Time spent'),span(f.used)?`<b>${span(f.used)}</b>`:'0 min')}</dl>
 ${assigned(work)}${e.seen||e.mocks.length?`<section><h2>${T('Section 608 practice, by section')}</h2><table><thead><tr><th scope="col">${T('Section')}</th><th scope="col">${T('Questions answered')}</th><th scope="col">${T('Right the first time')}</th><th scope="col">${T('Right the last time')}</th><th scope="col">${T('Best mock exam')}</th><th scope="col">${T('Taken')}</th></tr></thead><tbody>${e.sections.filter(x=>x.seen||e.best[x.s]).map(x=>{const m=e.best[x.s];return`<tr><th scope="row">${esc(x.name)}</th><td>${x.seen} ${T('of {n}',{n:x.all})}</td><td>${x.seen?pc(Y.pct(x.first,x.seen)):''}</td><td>${x.seen?pc(Y.pct(x.now,x.seen)):''}</td><td>${m?`${m.right} ${T('of {n}',{n:m.of})}, ${m.pass?T('pass'):T('not a pass yet')}`:T('Not taken')}</td><td>${m?esc(day(m.when)):''}</td></tr>`}).join('')}</tbody></table><p class="s">${T('To pass a section takes {n} of {of}, the same as on the real test.',{n:Y.PASS,of:Y.PER})}${idle.length?' '+T('Not started yet: {x}.',{x:idle.map(x=>esc(x.name)).join(', ')}):''}</p></section>`:''}
 ${b.length?`<section><h2>${T('Skills')}</h2><table class="sk own"><thead><tr><th scope="col">${T('Area')}</th><th scope="col"><span class="sr">${T('Share')}</span></th><th scope="col">${mk('strong')}${T('Strong')}</th><th scope="col">${mk('fair')}${T('Getting there')}</th><th scope="col">${mk('weak')}${T('Needs work')}</th><th scope="col">${T('What needs work')}</th></tr></thead><tbody>${b.map(x=>{const w=x.list.filter(k=>k.level==='weak'&&k.name!==x.name);return`<tr><th scope="row">${esc(x.name)}</th><td class="b">${split(x)}</td><td>${x.strong}</td><td>${x.fair}</td><td>${x.weak}</td><td>${w.slice(0,3).map(k=>esc(k.name)).join('; ')}${w.length>3?'; '+T('and {n} more',{n:w.length-3}):''}</td></tr>`}).join('')}</tbody></table></section>`:''}
 ${up.list.length?`<section class="up"><h2>${T('Progress')}</h2><p>${grown(up.list)} <span class="key">${rank(['strong','fair','weak'])}</span></p>${chart(up)}<p class="s">${esc(T(EACH[up.by]))}</p></section>`:''}${n.length?`<section class="nx"><h2>${T('What to study next')}</h2><table><tbody>${n.map((x,i)=>`<tr><td class="no">${i+1}</td><th scope="row">${esc(x.t)}</th><td>${x.skills?.length>1?T('{n} weak skills',{n:x.skills.length}):esc(x.why)}</td></tr>`).join('')}</tbody></table></section>`:''}
 ${rows?`<section class="lg${many>34?' long':''}"><h2>${T('Everything they did')}</h2><p class="s">${T('First is the score of the first try, Best is the highest one.')}${part?' '+T('Open and left are work that is not finished.'):''}</p><div class="lgc">${rows}</div></section>`:''}
 <dl class="sign"><div><dt>${T('Instructor')}</dt><dd></dd></div><div><dt>${T('Date')}</dt><dd></dd></div></dl><footer>${HONEST()}${made(saved)}</footer></article>`}

/* ---------- a test they took ---------- */
/** The questions, 230 KB of them, come only when somebody looks at a test. */
const bank=()=>window.ExamBank?Promise.resolve():new Promise((ok,no)=>{const s=document.createElement('script');s.src='exam/bank.js';s.onload=()=>window.ExamBank?ok():no();s.onerror=no;document.head.append(s)});
/** R-22 stays on one line. */
const txt=s=>esc(T(s)).replace(/\bR-(?=\d)/g,'R&#8209;');
/** One test, section by section. A mock exam keeps its paper (place.run), so the answers stand in the order the student saw. */
function sheetOf(t){
 const Q=new Map((window.ExamBank?.questions||[]).map(q=>['exam/'+q.id,q])),run=new Map,by=new Map,got=new Map(t.items.map(i=>[i.id,i])),picks=t.items.some(i=>i.pick!==undefined);let gone=0;
 for(const x of String(t.place?.run||'').split(',')){const m=/^([\w-]+):([0-3]{4}):[0-3]?!?$/.exec(x);if(m&&new Set(m[2]).size===4)run.set('exam/'+m[1],[...m[2]].map(Number))}
 for(const id of [...[...run.keys()].filter(k=>got.has(k)),...t.items.map(i=>i.id).filter(k=>!run.has(k)&&!/\/more-\d+$/.test(k))]){const q=Q.get(id),i=got.get(id);if(!q){gone++;continue}if(!by.has(q.section))by.set(q.section,[]);const l=by.get(q.section);l.push({q,no:l.length+1,ok:i.ok,k:i.pick,o:run.get(id)||[0,1,2,3]})}
 return{gone,picks,secs:window.ExamBank.sections.filter(s=>by.has(s.key)).map(s=>({s:s.key,name:Y.secName(s.key),list:by.get(s.key)}))}}
const testName=t=>Y.full(t.kind+'/'+t.ref,Y.thing(t.kind,t.ref,t.title)),testDay=t=>{const d=Y.when(t);return d?long(d):T('Date unknown')};
function result(t,sheet){
 const pass=new Map(t.kind==='mock'?Y.parts(t).map(p=>[p.s,p]):[]);
 return sheet.secs.map(s=>{const r=s.list.filter(x=>x.ok).length,n=s.list.length,p=pass.get(s.s);return{...s,right:r,n,p}})}
/** On paper the words are short, and nobody is called you, because a teacher prints it too. */
function questions(secs,only,{picks=true,onPaper=false,gone=0}={}){
 const some=secs.map(s=>({...s,show:s.list.filter(x=>!only||!x.ok)})).filter(s=>s.show.length);
 return some.length?some.map(s=>`<section class="tk"><h2>${esc(s.name)}</h2><ol>${s.show.map(x=>`<li class="${x.ok?'ok':'no'}"><p class="q"><b>${x.no}${mk(x.ok?'strong':'weak')}<span class="sr">${x.ok?T('Right'):T('Missed')}: </span></b><span>${txt(x.q.q)}</span></p><ol>${x.o.map((k,i)=>{const r=k===x.q.c,y=k===x.k;return`<li${r?' class="right"':y?' class="wrong"':''}><b>${'ABCD'[i]}</b><span>${txt(x.q.a[k])}${r||y?` <em>${onPaper?r&&y?T('Right, picked'):r?T('Right'):T('Picked'):r&&y?T('Right, your answer'):r?T('Right answer'):T('Your answer')}</em>`:''}</span></li>`}).join('')}</ol>${x.ok?'':`<p class="why">${picks&&x.k===undefined?`<b>${T('Not answered.')}</b> `:''}${txt(x.q.why)}</p>`}</li>`).join('')}</ol></section>`).join(''):gone?'':`<p class="fine">${T('Every answer was right.')}</p>`}
/** The same test on paper. */
function took(t,{name='',class:room=''}={},only=false){
 const sheet=sheetOf(t),secs=result(t,sheet),title=testName(t);
 return`<article class="paper took" data-foot="${esc([name,title,T('Practice only')].filter(Boolean).join('. '))}"><header>${LOGO}<p class="kind">${t.kind==='mock'?T('Mock exam, with the answers'):T('Practice test, with the answers')}</p></header>
 <h1>${name?esc(name):`<small>${T('Name')}</small>${LINE}`}</h1><dl class="who">${cell(T('Class'),room?esc(room):LINE)}${cell(T('Test'),esc(title))}${cell(T('Taken'),esc(testDay(t)))}${span(t.used)?cell(T('Time'),span(t.used)):''}${t.extra?.done?cell(T('Going deeper'),T('{r} of {n}',{r:t.extra.right,n:t.extra.done})):''}</dl>
 <table class="res"><thead><tr><th scope="col">${T('Section')}</th><th scope="col">${T('Right')}</th><th scope="col">${T('Score')}</th>${t.kind==='mock'?`<th scope="col">${T('To pass')}</th><th scope="col">${T('Result')}</th>`:''}</tr></thead><tbody>${secs.map(s=>`<tr><th scope="row">${esc(s.name)}</th><td>${T('{r} of {n}',{r:s.right,n:s.n})}</td><td>${pc(Y.pct(s.right,s.n))}</td>${t.kind==='mock'?`<td>${s.p?s.p.need:''}</td><td>${s.p?mk(s.p.pass?'strong':'weak')+(s.p.pass?T('Pass'):T('Not a pass yet')):''}</td>`:''}</tr>`).join('')}</tbody></table>
 ${only?`<p class="s">${T('Only the questions that were missed.')}</p>`:''}${sheet.gone?`<p class="s">${plural(sheet.gone,'One question of this test is not on the site any more.','{n} questions of this test are not on the site any more.')}</p>`:''}
 <p class="s key">${mk('strong')}${T('Right')} ${mk('weak')}${T('Missed')}${sheet.picks?'':'. '+T('Which answers were picked was not kept for this test.')}</p>
 <div class="tkc">${questions(secs,only,{picks:sheet.picks,onPaper:true,gone:sheet.gone})}</div><footer>${HONEST()}${made(0)}</footer></article>`}

/* ---------- a question in a box ---------- */
function ask({title,html='',yes,no=T('Cancel'),also='',danger=false}){
 return new Promise(done=>{const d=document.createElement('dialog');d.className='recAsk';d.setAttribute('aria-labelledby','askT');d.innerHTML=`<form method="dialog"><h2 id="askT">${esc(title)}</h2>${html}<div class="acts">${yes?`<button class="button${danger?' risk':''}" value="yes">${esc(yes)}</button>`:''}${also?`<button class="button quiet" value="also">${esc(also)}</button>`:''}<button class="button quiet" value="" formnovalidate>${esc(no)}</button></div></form>`;
  document.body.append(d);const was=document.activeElement;d.addEventListener('close',()=>{const v=d.returnValue,data=Object.fromEntries(new FormData(d.querySelector('form')));d.remove();if(was?.isConnected)was.focus({preventScroll:true});done({v,data})});d.addEventListener('cancel',()=>{d.returnValue=''});d.showModal();(d.querySelector('input,textarea')||d.querySelector('.acts button:last-child')).focus()})}
const file=(name,text,type='text/plain')=>{const a=document.createElement('a'),url=URL.createObjectURL(new Blob([text],{type:type+';charset=utf-8'}));a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000)};
const slug=s=>String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,40),today=()=>{const d=new Date();return`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`};
/** The name and the page number at the bottom of every sheet, in browsers that can (Chrome 131 and later). Others print the same report without them. The numbers run through the whole print, so a stack for many students has none, unless `one` says that it is one set. */
function margins(p,one){
 const s=document.createElement('style'),all=$$('.paper',p),q=t=>'"'+t.replace(/[^\p{L}\p{N} .,:'/-]/gu,' ')+'"',foot='font:400 8pt "Segoe UI",system-ui,sans-serif;color:#4a606d;';
 s.textContent='@media print{'+all.map((a,i)=>{a.style.page='s'+i;return`@page s${i}{@bottom-left{content:${q(a.dataset.foot||'')};${foot}}${one||all.length===1?`@bottom-right{content:counter(page) " / " counter(pages);width:.8in;text-align:right;white-space:nowrap;${foot}}`:''}}`}).join('')+'}';return s}
const paperBox=()=>{let p=$('#paper');if(!p){p=document.createElement('div');p.id='paper';document.body.append(p)}return p};
/** Print these sheets and nothing else. */
function sheetIn(html,title,one=false){
 const p=paperBox(),was=document.title;p.innerHTML=html;p.append(margins(p,one));document.body.classList.add('printing');if(title)document.title=title;   // the title is the name of the PDF
 addEventListener('afterprint',()=>{document.body.classList.remove('printing');p.innerHTML='';document.title=was},{once:true})}
const print=(html,title,one)=>{sheetIn(html,title,one);window.print()};
/** How many sheets this takes. The styles for paper are switched on for a moment, out of sight, and each part is poured into columns the size of a sheet, which break where paper breaks. A page opened from a folder may not look at its styles: then 0. */
function pages(html,[wide,high]=[7.2,9.9]){
 const rules=[],p=paperBox();try{for(const s of document.styleSheets)if(/\b(report|paper)\.css/.test(s.href))for(const r of s.cssRules)if(r.media&&r.cssRules&&r.media.mediaText==='print')rules.push(r)}catch{return 0}
 try{for(const r of rules)r.media.mediaText='all';p.innerHTML=html;p.className='count';p.style.cssText=`--w:${wide}in;--h:${high}in`;return $$('.paper',p).reduce((a,x)=>a+Math.max(1,Math.round(x.scrollWidth/(wide*96))),0)}finally{p.className=p.style.cssText='';p.innerHTML='';for(const r of rules)r.media.mediaText='print'}}
window.Report={view,paper,facts,ask,file,slug,today,print,sheetIn,pages,bar,mk,split,rank,go,bank,took,testName,plural};

/* ---------- the page: My record ---------- */
const host=$('[data-record]');if(!host)return;
const part=k=>$(`[data-part=${k}]`,host),LISTS='frostline-lists-1';
const say=t=>{const e=part('say');e.textContent='';setTimeout(()=>{e.textContent=t},40)};
/** After something is gone the keys need a place to stand: the next thing like it, or a heading. */
const land=(...to)=>{const e=to.map(s=>s&&$(s,host)).find(Boolean);if(!e)return;if(!e.matches('a,button,summary,input'))e.tabIndex=-1;e.focus({preventScroll:true});e.scrollIntoView({block:'nearest'})};
/* A teacher's list comes in the address. It is kept here, so the plain page shows it the next time too. */
let lists=[];try{lists=JSON.parse(localStorage.getItem(LISTS))}catch{}
lists=(Array.isArray(lists)?lists:[]).filter(l=>typeof l==='string').slice(0,12);
const keep=()=>{try{localStorage.setItem(LISTS,JSON.stringify(lists))}catch{}},byLink=()=>Y.list.read(location.hash),sorted=list=>Y.list.all(lists,list);
/** The same work for the same class with a new due date takes the place of the old one. */
function take(){const l=byLink();if(!l)return;const id=x=>x.class+'|'+x.list.join();lists=[Y.list.hash(l),...lists.filter(h=>{const o=Y.list.read(h);return o&&id(o)!==id(l)})].slice(0,12);keep()}

const LIST={strong:'Done',fair:'Started, or only the written questions',weak:'Under 70%, or a section not passed',none:'Not yet'};
function listBox(l,i){
 const n=l.items.length,had=new Set(l.items.map(s=>Y.list.mark(s))),any=l.items.some(s=>s.state!=='todo');
 return`<section class="recList"><header><div><p class="k">${T('From your teacher')}</p><h2 tabindex="-1">${l.class?esc(l.class):T('Your list')}</h2><p class="s">${[l.due?Y.list.dueSay(l.due):'',T('{k} of {n} done',{k:l.done,n})].filter(Boolean).join('. ')}</p></div><span class="rb" aria-hidden="true" style="--a:${100*l.done/n}%"><i></i></span></header>
 <ol>${l.items.map(s=>`<li class="${s.state}">${mk(Y.list.mark(s))}<a href="${esc(s.open&&s.state!=='done'?openAt(s.key)||s.thing.h:s.thing.h)}">${esc(Y.full(s.key))}</a><span class="s">${esc(Y.list.say(s))}</span></li>`).join('')}</ol>
 ${had.has('weak')||had.has('fair')?`<p class="key">${Object.keys(LIST).filter(k=>had.has(k)).map(k=>`<span>${mk(k)}${T(LIST[k])}</span>`).join('')}</p>`:''}
 <div class="acts">${any?`<button type="button" class="button${l.left.length?' quiet':''}" data-do="save">${T('Save my file to hand in')}</button>`:''}<button type="button" class="link" data-do="unlist" data-h="${esc(l.h)}">${T('Remove this list')}</button></div>
 <p class="fine">${any?T('To hand it in, save your file and give it to your teacher the way they asked for it. Work you do later is not in that file until you save again.'):T('Once you have done something on this list, you can save a file here and hand it in.')}</p>${l.lost?`<p class="fine">${plural(l.lost,'One thing on this list is not on the site any more.','{n} things on this list are not on the site any more.')}</p>`:''}</section>`}
/** The address that goes on with something on the list that they left open. */
const openAt=key=>{const r=Y.rows(R.tries()).find(r=>r.key===key);return r?.open?Y.on(r.open):''};

/** Where they stopped. Nothing open: the first thing left on a teacher's list, the one that is due first, and then what the skills say. */
function stopped(list,ls){
 const o=R.last(),x=o&&Y.thing(o.kind,o.ref,o.title);
 if(o&&x.h){const on=Y.keeps(o),at=Y.at(o),d=Y.when({...o,end:0});
  return{k:T('Where you stopped'),t:Y.full(o.kind+'/'+o.ref,x),h:Y.on(o),go:on?T('Keep going'):T('Start again'),part:on?at.part:0,s:[on?at.say:T('This one starts from the beginning'),on&&o.done&&o.kind!=='mock'?T('{r} right the first time',{r:o.right}):'',d?T('Started {d}',{d:day(d)}):''].filter(Boolean).join('. ')}}
 const l=ls.find(l=>l.left.length);if(l){const s=l.left[0];return{k:T('Next on your list'),t:Y.full(s.key),h:s.thing.h,go:T('Start'),s:l.due?Y.list.dueSay(l.due):l.class}}
 const n=Y.next(list,1)[0];return n?{k:list.length?T('Up next'):T('Start here'),t:n.t,h:n.h,go:T('Start'),s:list.length?n.why:T('The first lesson. It takes about {m} minutes.',{m:Object.values(window.Catalog||{})[0]?.m||10})}:{k:T('Up next'),t:T('A full mock exam'),h:'exam.html#mock',go:T('Start'),s:T('You have finished every lesson.')}}
/** The last stop of a walk is kept beside the record, by the menu. It goes when the record goes. */
const unwalk=()=>{try{localStorage.removeItem('frostline-walk-1')}catch{}};
const doBtn=(k,t,cls='button quiet')=>`<button type="button" class="${cls}" data-do="${k}">${t}</button>`;
function head(list,x){
 const w=R.who(),has=list.length;
 return`<header class="recHead"><div><h1 tabindex="-1">${T('My record')}</h1>
 <p class="who">${w.name?`<b>${esc(w.name)}</b>${w.class?`<span>${esc(w.class)}</span>`:''}${doBtn('who',T('Change'),'link')}`:`${doBtn('who',T('Add your name'),'link')}<span class="fine">${T('Only if you want it on your file and your report.')}</span>`}</p>
 <div class="acts">${has?doBtn('save',T('Save my record'))+doBtn('print',T('Print a score report')):doBtn('open',T('Open a saved record'))}</div></div>
 <div class="resume"><p class="k">${x.k}</p><h2>${esc(x.t)}</h2>${x.s?`<p class="what">${esc(x.s)}</p>`:''}${x.part?`<span class="rb" aria-hidden="true" style="--a:${100*x.part}%"><i></i></span>`:''}<a class="button" href="${esc(x.h)}">${x.go}</a></div></header>`}
/** What to say when this browser keeps nothing, is full, or had to make room. */
const bad=()=>R.saving==='no'?R.blocked?T('This browser does not let the site keep anything, so your work is gone each time you leave a page. When you finish a lesson here, save the file on its last screen, or use another browser.'):T('This browser is full, so new work is not being kept. Save your record to a file now. Then start something over below to make room.'):R.saving==='full'?T('This browser is full. New work is still kept, but the oldest tries lost their details to make room. Save your record to a file now.'):'';
/** A link from a teacher, on a computer that has somebody's work in it. The next student must not hand in the last one's file. */
const whose=list=>{const w=R.who();return list.length&&byLink()?`<p class="recWhose">${w.name?T('The work in this browser is {name}’s.',{name:`<b>${esc(w.name)}</b>`}):T('There is work in this browser already.')} ${doBtn('fresh',w.name?T('That is not me'):T('It is not mine'),'link')}</p>`:''};
const end=list=>`<section class="recEnd"><h2>${T('Keep it, move it, start over')}</h2><div class="cols"><div><h3>${T('Your record is on this device only')}</h3><p>${T('Nobody else can see it, and we cannot either. If someone clears this browser, it is gone. Save my record, at the top, makes a file to keep or to open on another device.')}</p><p class="acts">${list.length?doBtn('open',T('Open a saved record'),'link')+doBtn('copy',T('Copy it as text'),'link')+(canSend()?doBtn('send',T('Send the file from this phone'),'link'):''):''}</p></div>
 <div><h3>${T('Is this a shared device?')}</h3><p>${T('Save your file before you leave, then start everything over. The next person gets a clean page, and your scores go home with you.')}</p>${list.length?`<p class="acts">${doBtn('over',T('Start everything over'),'link')}</p>`:''}</div></div></section>`;
const none=()=>`<section class="recNone"><h2>${T('Nothing here yet')}</h2><p>${T('Finish a lesson, a practice test, a bench job or a service call, and it shows up here with its date and its score.')}</p><p>${T('Did you save a record on another device? Open the file here and go on where you stopped.')}</p></section>`;

/* ---------- one test, at #test=<its id> ---------- */
const asked=()=>/^#test=([\w-]{1,60})$/.exec(location.hash)?.[1]||'';let only=false;
function drawTest(id){
 const t=R.tries({ids:[id]})[0],back=`<p class="k"><a href="report.html">${T('My record')}</a></p>`,put=(top,body)=>{part('top').innerHTML=top;part('body').innerHTML=body;part('lists').innerHTML=part('end').innerHTML=''};
 if(!t||!t.items.length||!/^(exam|mock)$/.test(t.kind))return put(`<header class="recHead"><div>${back}<h1 tabindex="-1">${T('That test is not here')}</h1><p class="recSay">${t?T('Only its score was kept, not the questions.'):T('It is not in this browser. If you took it on another device, open your saved file on My record.')}</p></div></header>`,'');
 if(!window.ExamBank){put(`<header class="recHead"><div>${back}<h1 tabindex="-1">${esc(testName(t))}</h1><p class="recSay">${T('Getting the questions.')}</p></div></header>`,'');bank().then(()=>{if(asked()===id)drawTest(id)}).catch(()=>{if(asked()===id)$('.recSay',host).textContent=T('The questions did not load. Reload the page to try again.')});return}
 const sheet=sheetOf(t),secs=result(t,sheet),known=secs.flatMap(s=>s.list),wrong=known.filter(x=>!x.ok).map(x=>x.q.id);
 put(`<header class="recHead tkHead"><div>${back}<h1 tabindex="-1">${esc(testName(t))}</h1><p class="who"><span>${esc(testDay(t))}</span>${span(t.used)?`<span>${span(t.used)}</span>`:''}${t.left?`<span>${T('Not finished')}</span>`:''}</p><div class="acts">${doBtn('print',T('Print this test'),'button')}${wrong.length?`<a class="button quiet" href="exam.html#only=${esc(wrong.join(','))}">${plural(wrong.length,'Try the one you missed','Try the {n} you missed')}</a>`:''}</div></div>
 ${known.length?`<table class="recT"><thead><tr><th scope="col">${T('Section')}</th><th scope="col">${T('Right')}</th><th scope="col">${t.kind==='mock'?T('To pass'):T('Score')}</th></tr></thead><tbody>${secs.map(s=>`<tr><th scope="row">${esc(s.name)}</th><td>${s.p?`${mk(s.p.pass?'strong':'weak')}<span class="sr">${s.p.pass?T('Pass'):T('Not a pass')}: </span>`:''}<b>${s.right}</b> ${T('of {n}',{n:s.n})}</td><td>${s.p?s.p.need:pc(Y.pct(s.right,s.n))}</td></tr>`).join('')}</tbody></table>`:''}</header>`,
  `<div class="tks">${wrong.length&&wrong.length<known.length?`<label class="tkOnly"><input type="checkbox" data-in="only"${only?' checked':''}> ${T('Show only the ones you missed')}</label>`:''}${sheet.gone?`<p class="fine">${plural(sheet.gone,'One question of this test is not on the site any more.','{n} questions of this test are not on the site any more.')}</p>`:''}${sheet.picks||!known.length?'':`<p class="fine">${T('Which answers you picked was not kept for this test, only which ones were right.')}</p>`}${questions(secs,only,{picks:sheet.picks,gone:sheet.gone})}</div>`)}

/** The same thing on the page after it is drawn again, for the focus. */
const spot=f=>{if(!f||!host.contains(f))return'';for(const k of['do','h','over','in'])if(f.dataset[k]!==undefined)return`[data-${k}="${CSS.escape(f.dataset[k])}"]`;return f.matches('summary')?`[data-k="${CSS.escape(f.parentNode.dataset.k||'')}"]>summary`:f.matches('a[href]')?`a[href="${CSS.escape(f.getAttribute('href'))}"]`:f.matches('h1')?'h1':''};
let wait=0;
function draw(){
 clearTimeout(wait);wait=0;   // a change of our own is on the page now, so it is not drawn a second time
 const id=asked();if(id)return drawTest(id);
 const list=R.tries(),ls=sorted(list),x=stopped(list,ls),was=new Map($$('details[data-k]',host).map(d=>[d.dataset.k,d.open])),at=spot(document.activeElement);
 part('top').innerHTML=head(list,x)+(bad()?`<p class="recWarn">${mk('weak')}<span>${bad()}</span></p>`:'');part('lists').innerHTML=whose(list)+ls.map(listBox).join('');part('body').innerHTML=list.length?view(list,{not:x.h,work:ls.find(l=>l.left.length)?.left}):none();part('end').innerHTML=end(list);
 for(const d of $$('details[data-k]',host))if(was.has(d.dataset.k))d.open=was.get(d.dataset.k);const f=at&&$(at,host);if(f){if(f.matches('h1'))f.tabIndex=-1;f.focus({preventScroll:true})}}
const soon=()=>{if(!wait)wait=setTimeout(()=>{wait=0;draw()},60)};

/* ---------- name, file, print, start over ---------- */
const fields=w=>`<label>${T('Name')}<input name="name" maxlength="60" autocomplete="name" value="${esc(w.name)}"></label><label>${T('Class')}<input name="class" maxlength="60" autocomplete="off" value="${esc(w.class||sorted([])[0]?.class||'')}"></label>`;
/** A file to hand in needs a name on it. We ask once. */
async function named(yes){const w=R.who();if(w.name)return true;const a=await ask({title:T('Put your name on it?'),html:`<p>${T('Your teacher needs a name to know whose file it is. You can leave it empty.')}</p>${fields(w)}`,yes});if(a.v!=='yes')return false;R.who(a.data);return true}
/** An empty file must never be handed in by mistake. */
async function saveIt(){
 if(!R.tries().length){await ask({title:T('There is nothing to save yet'),html:`<p>${R.saving==='no'&&R.blocked?bad():T('A file from this browser would be empty. Finish something first.')}</p>`,no:T('OK')});return false}
 if(!await named(T('Save the file')))return false;const n=R.file();file(n,R.save());say(T('Saved as {file}. Look in your downloads.',{file:n}));return true}
async function copyIt(){
 if(!await named(T('Copy it')))return;const t=R.save();try{await navigator.clipboard.writeText(t);say(T('Copied. Paste it into a message or a document.'))}catch{const a=ask({title:T('Copy this text'),html:`<textarea readonly rows="6" aria-label="${T('Your record as text')}">${esc(t)}</textarea>`,no:T('Close')});$('.recAsk textarea').select();await a}}
const asFile=()=>new File([R.save()],R.file(),{type:'text/plain'}),canSend=()=>{try{return matchMedia('(pointer:coarse)').matches&&!!navigator.canShare?.({files:[new File(['x'],'x.txt',{type:'text/plain'})]})}catch{return false}};
async function send(){if(!await named(T('Next')))return;try{await navigator.share({files:[asFile()]})}catch{}}

/** Ana and Ana Ruiz, or one letter off, is the same person fixing the name. */
function near(a,b){[a,b]=[a,b].map(slug);if(a.includes(b)||b.includes(a))return true;let i=0;while(i<a.length&&a[i]===b[i])i++;return[[1,1],[0,1],[1,0]].some(([x,y])=>a.slice(i+x)===b.slice(i+y))}
/** Someone else sits down here. The work that is in this browser goes into its owner's file first, and the next one starts clean. */
async function fresh(typed){
 const w=R.who(),n=plural(R.tries().length,'one try','{n} tries');
 const a=await ask({title:T('Is this a new person?'),html:`<p>${w.name?T('This browser holds {n} for {name}.',{n,name:esc(w.name)}):T('This browser holds {n} with no name on it.',{n})}</p><p>${T('If you are someone else, save that work to a file first and start clean. Then your scores and theirs do not get mixed up.')}</p>`,
  yes:w.name?T('Save {name}’s file and start clean',{name:w.name}):T('Save that file and start clean'),also:typed?w.name?T('I am {name}, only change the name',{name:w.name}):T('It is mine, only add my name'):''});
 if(a.v==='also'){R.who(typed);draw();return}if(a.v!=='yes')return;
 const f=R.file(),mine=byLink();file(f,R.save());R.wipe();unwalk();R.who(typed||{name:'',class:w.class});lists=mine?[Y.list.hash(mine)]:[];keep();draw();say(T('Saved as {file} in your downloads. This is a clean page.',{file:f}));land('h1')}

async function openIt(text){
 const f=R.read(text),mine=R.tries();if(!f.ok)return ask({title:T('That file did not open'),html:`<p>${T(f.why)}</p>`,no:T('OK')});
 const w=R.who(),same=f.tries.some(t=>mine.some(m=>m.id===t.id&&!m.old)),who=f.who.name,odd=f.changed?`<p class="recWarn">${mk('weak')}<span>${T('This file was changed or damaged after it was saved, so some of it may be wrong.')}</span></p>`:'';
 if(!f.tries.length)return ask({title:T('That record is empty'),html:`<p>${T('The file opened, but there are no tries in it.')}</p>`,no:T('OK')});
 if(mine.length&&(!same||who&&w.name&&who.toLowerCase()!==w.name.toLowerCase())||odd){
  const a=await ask({title:who?T('Open the record of {name}?',{name:who}):T('Open this record?'),html:`${odd}<p>${T('The file has {n}, saved {d}.',{n:plural(f.tries.length,'one try','{n} tries'),d:f.saved?long(f.saved):T('on a day it does not say')})} ${mine.length?w.name?T('This browser already holds {n} for {name}.',{n:plural(mine.length,'one try','{n} tries'),name:esc(w.name)}):T('This browser already holds {n}.',{n:plural(mine.length,'one try','{n} tries')}):''}</p>${mine.length?`<p>${T('Put them together if both are yours. If not, use only the file. That erases what is in this browser now.')}</p>`:''}`,yes:mine.length?T('Put them together'):T('Open it anyway'),also:mine.length?T('Use only the file'):''});
  if(!a.v)return;if(a.v==='also'){const l=lists;R.wipe();unwalk();R.who({name:'',class:''});lists=l;keep()}}
 const r=R.load(text);say(r.added||r.grew?T('Opened. {n} added.',{n:plural(r.added+r.grew,'One try','{n} tries')}):T('Opened. Everything in that file was already here.'));draw();land('h1')}

async function over(key){
 const [kind,ref]=key.split(/\/(.*)/s),rows=()=>$$('.recRow',host).map(d=>d.dataset.k),at=rows().indexOf(key),r=Y.rows(R.tries()).find(r=>r.key===key);if(!r)return;const under=kind==='lesson'&&R.tries({kind:'check',ref}).length;
 const a=await ask({title:T('Start this over?'),html:`<p><b>${esc(Y.full(key,r.thing))}</b></p><p>${T('This erases {n} and the scores from this browser. Everything else stays.',{n:plural(r.tries.length,'one try','{n} tries')})}${under?' '+T('The questions under the lesson go too.'):''}</p><p>${T('To try again and keep your old scores, choose Go again instead.')}</p>`,yes:T('Erase these tries'),danger:true});
 if(a.v!=='yes')return;if(/^call-/.test(ref)&&kind==='fault')R.wipe({ids:r.tries.map(t=>t.id)});else R.wipe({kind,ref});if(under)R.wipe({kind:'check',ref});draw();say(T('Erased: {t}. You can start it fresh.',{t:Y.full(key,r.thing)}));
 const l=rows(),to=l[Math.min(at,l.length-1)];land(to&&`[data-k="${CSS.escape(to)}"]>summary`,'h1')}
async function overAll(){
 const n=R.tries().length;for(;;){const a=await ask({title:T('Start everything over?'),html:`<p>${T('This erases {n} from this browser: every score, date and skill, your name, your teacher’s lists, and what the simulator and the lab design tool remember of your answers. It cannot be undone.',{n:plural(n,'one try','{n} tries')})}</p><p>${T('Only your drawings in the lab design tool and the sound setting stay.')}</p>`,yes:T('Erase everything'),also:T('Save a copy first'),danger:true});
  if(a.v==='also'){await saveIt();continue}if(a.v==='yes'){R.wipe();unwalk();R.who({name:'',class:''});lists=[];keep();if(location.hash)history.replaceState(null,'',location.pathname+location.search);draw();scrollTo(0,0);land('h1');say(T('Erased. This is a clean page.'))}return}}

const pick=document.createElement('input');pick.type='file';pick.accept='.txt,.json,text/plain,application/json';pick.hidden=true;host.append(pick);pick.onchange=async()=>{const f=pick.files[0];pick.value='';if(f)openIt(await f.text().catch(()=>''))};
/** What Print gives: the test that is on the screen, or the score report. */
/** The teacher's list that goes on the report: the one for this class, or the one on top of the page. */
const given=w=>{const l=sorted(R.tries());return l.find(x=>x.class&&x.class===w.class)||l[0]};
const sheet=()=>{const w=R.who(),t=asked()&&window.ExamBank&&R.tries({ids:[asked()]})[0];return t&&t.items.length?[took(t,w,only),`Frostline ${testName(t)}${w.name?' '+w.name:''}`]:[paper(R.tries(),{...w,work:given(w)}),`Frostline score report${w.name?' '+w.name:''}`]};
const DO={save:saveIt,copy:copyIt,send,open:()=>pick.click(),print:()=>print(...sheet()),over:overAll,fresh:()=>fresh(),
 async who(){const w=R.who(),a=await ask({title:T('Your name'),html:`${fields(w)}<p class="fine">${T('Both are optional. They stay in this browser and go on your file and your printed report.')}</p>`,yes:T('Save')});if(a.v!=='yes')return;const typed=a.data.name.trim();if(w.name&&typed&&R.tries().length&&!near(typed,w.name))return fresh(a.data);R.who(a.data);draw()},
 unlist(b){const l=Y.list.read(b.dataset.h);lists=lists.filter(h=>h!==b.dataset.h);keep();if(byLink())history.replaceState(null,'',location.pathname+location.search);draw();land('.recList h2','h1');say(T('Removed: {t}. Your scores stay.',{t:l?.class||T('Your list')}))}};
host.addEventListener('click',e=>{const b=e.target.closest('[data-do],[data-over]');if(!b)return;b.dataset.over?over(b.dataset.over):DO[b.dataset.do]?.(b)});
host.addEventListener('change',e=>{if(e.target.dataset.in==='only'){only=e.target.checked;draw();$('[data-in=only]',host)?.focus()}});
/* A file dropped anywhere on the page opens too. */
addEventListener('dragover',e=>{if([...e.dataTransfer?.types||[]].includes('Files'))e.preventDefault()});addEventListener('drop',async e=>{const f=e.dataTransfer?.files?.[0];if(f){e.preventDefault();openIt(await f.text().catch(()=>''))}});
/* The browser's own Print gives the report as well, not this page. */
addEventListener('beforeprint',()=>{if(!document.body.classList.contains('printing')&&R.tries().length)sheetIn(...sheet())});
/** A test, or the lists, by address: the keys and the screen go there. */
const arrive=()=>{if(asked()){scrollTo(0,0);land('h1')}else if(location.hash==='#lists'){part('lists').scrollIntoView();land('.recList h2')}};
addEventListener('hashchange',()=>{only=false;take();draw();arrive()});R.on('change',soon);addEventListener('storage',e=>{if(e.key===LISTS){try{lists=JSON.parse(e.newValue)||[]}catch{}soon()}});
take();draw();arrive();
})();
