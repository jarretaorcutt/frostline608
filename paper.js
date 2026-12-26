/* Print a test: a paper test from the practice exam's questions with an answer sheet, and a key with reasons and sources. The key has a button of its own, so it never lies in the pile for the students.
   A version number holds everything: E25-4817-3F is Core and Type II, 25 questions a section, deal 4817, and two check digits. The same number deals the same test again, on any computer.
   The check digits are made from the questions themselves, so a typing slip is caught. When questions are added or reworded, write it down in SINCE, or the tests that teachers have on paper no longer open.

   PaperTest.make({secs:['core','type2'],per:25,seed:4817})   {code,secs:[{key,title,list:[{id,q,a:[four answers in printed order],c}]}],n}    per: 10, 25 or 0 for all of them
   PaperTest.read('E25-4817-3F')   {secs,per,seed,fits}, or null when it is not a version number. A test printed when there were fewer questions also has old, the steps back to it (see SINCE), and make() deals it as it was.   tests/paper.js runs this half in Node */
(function(root){
'use strict';
const B=()=>root.ExamBank,SECS=['core','type1','type2','type3'],SIZES=[10,25,0],LETTERS='ABCD';
/** What changed since, a line for each day the questions did, the newest first: the ones that were added, and the old words of the ones that were rewritten. A test from an earlier day is dealt from what there was then. */
const SINCE=[
 {added:['core-80','core-81','core-82','type2-49','type3-42','type3-43','type3-44','type3-45'],was:{'type3-27':{q:"An R-123 chiller sits in a vacuum, and you have to open it for a small repair that is not a major one. What do you do first?"}}},
 {added:['core-79','type3-40','type3-41'],was:{'type2-17':{q:"You add 10 lb to bring a rooftop unit back to its full charge of 100 lb of R-22. The last top-off was 73 days ago. If it keeps leaking at that pace, what is its yearly leak rate?",a:["10 percent", "20 percent", "50 percent", "73 percent"],why:"10 ÷ 100 is 10 percent in 73 days. A year holds five stretches of 73 days, so 10 × 5 is 50 percent a year. The limit for comfort cooling is 10."}}}];
/** What a test is dealt from. A question marked "job" is about a law the 608 test does not cover. Tests printed before December 25, 2026, two steps back, had those too. */
const pool=(old=0)=>{const gone=SINCE.slice(0,old),late=gone.flatMap(x=>x.added),was=Object.assign({},...gone.map(x=>x.was));return B().questions.filter(q=>!late.includes(q.id)&&(old===SINCE.length||!q.job)).map(q=>was[q.id]?{...q,...was[q.id]}:q)};
/** A well mixed number from a text. */
function hash(s){let h=0x811c9dc5;for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),0x01000193);h^=h>>>16;h=Math.imul(h,0x85ebca6b);h^=h>>>13;h=Math.imul(h,0xc2b2ae35);return(h^h>>>16)>>>0}
/** Numbers stay in order, up in one deal and down in another, so that the last letter is right as often as the first. Everything else is shuffled. */
function order(q,seed){const n=q.a.map(t=>parseFloat((/^[^\d]{0,2}(-?[\d,]+(\.\d+)?)/.exec(t)||[])[1]?.replace(/,/g,''))),i=[0,1,2,3],k=x=>hash(`${seed}|${q.id}|${x}`);return n.every(Number.isFinite)&&new Set(n).size===4?i.sort((a,b)=>(n[a]-n[b])*(k('up')&1?1:-1)):i.sort((a,b)=>k(a)-k(b))}
/** The questions of one section. Topics take turns, so a short test still covers all of them. */
function deal(sec,per,seed,old){
 const h=q=>hash(seed+'|'+q.id),by=new Map;for(const q of pool(old))if(q.section===sec)by.has(q.topic)?by.get(q.topic).push(q):by.set(q.topic,[q]);
 const all=[];for(const [t,l] of by)l.sort((a,b)=>h(a)-h(b)).forEach((q,r)=>all.push([r,hash(seed+'|'+sec+t),q]));all.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
 return all.slice(0,per||all.length).map(x=>x[2]).sort((a,b)=>h(a)-h(b)).map(q=>{const o=order(q,seed);return{id:q.id,q:q.q,a:o.map(i=>q.a[i]),c:o.indexOf(q.c)}})}
function make({secs,per,seed,old}){
 secs=SECS.filter(s=>secs.includes(s));per=SIZES.includes(+per)?+per:25;seed=Math.abs(Math.round(+seed||0))%10000;const list=secs.map(key=>({key,title:B().sections.find(s=>s.key===key).title,list:deal(key,per,seed,old)}));
 const mask=secs.reduce((a,s)=>a|1<<SECS.indexOf(s),0),sum=(hash(JSON.stringify(list))&255).toString(16).toUpperCase().padStart(2,'0');
 return{code:mask?`${String.fromCharCode(64+mask)}${per||99}-${String(seed).padStart(4,'0')}-${sum}`:'',secs:list,per,seed,n:list.reduce((a,s)=>a+s.list.length,0)}}
function read(code){
 const m=/^([A-O])(10|25|99)(\d{4})([0-9A-F]{2})?$/.exec(String(code).toUpperCase().replace(/[\s-]+/g,''));if(!m)return null;
 const bits=m[1].charCodeAt(0)-64,o={secs:SECS.filter((_,i)=>bits>>i&1),per:+m[2]===99?0:+m[2],seed:+m[3]};
 if(!m[4]||make(o).code.endsWith(m[4]))return{...o,fits:true};
 for(let old=1;old<=SINCE.length;old++)if(make({...o,old}).code.endsWith(m[4]))return{...o,old,fits:true};return{...o,fits:false}}
const api={make,read,LETTERS,SIZES};root.PaperTest=api;if(typeof module==='object'&&module.exports)module.exports=api;

/* ---------- the page ---------- */
const host=root.document?.querySelector('[data-paper]');if(!host)return;
const Y=root.Tally,P=root.Report,{T,esc}=Y,$=(s,r=host)=>r.querySelector(s),$$=(s,r=host)=>[...r.querySelectorAll(s)],part=k=>$(`[data-part=${k}]`),need=n=>Math.ceil(n*7/10),SHEET=[7.4,10];   // inside the margins of paper.css, in inches
const roll=()=>{try{return crypto.getRandomValues(new Uint16Array(1))[0]%10000}catch{return Math.floor(Math.random()*10000)}};
let want={secs:['core','type2'],per:25,seed:roll()},title='',on={test:true,sheet:true},test;
/** A number has only letters, digits and dashes, so nothing in the address has to be decoded. */
const from=()=>{const r=read(/[#&]v=([\w-]+)/.exec(location.hash)?.[1]||'');return r?.secs.length?r:null};
const logo='<p class="mark"><svg viewBox="0 0 64 64" width="26" height="26" aria-hidden="true"><path fill="none" stroke="#00606f" stroke-width="5" stroke-linecap="round" d="M32 6v52M9.500 19l45 26M9.500 45l45-26"/></svg>Frostline</p>';
const top=(name,more='')=>`<header>${logo}<p class="kind">${T('Version {v}',{v:test.code})}</p></header><h2 class="ttl">${name}</h2>${title?`<p class="for">${esc(title)}</p>`:''}${more}`,foot=x=>`data-foot="${esc([x,T('Version {v}',{v:test.code}),T('Practice only, not an EPA test')].join(', '))}. ${T('By Jarret Orcutt, jarretaorcutt.github.io/frostline608')}"`;
const lines=`<dl class="fill"><div><dt>${T('Name')}</dt><dd></dd></div><div><dt>${T('Date')}</dt><dd></dd></div></dl>`,secOf=q=>T(q.title.split(':')[0]);
/** R-22 stays on one line. */
const txt=s=>esc(T(s)).replace(/\bR-(?=\d)/g,'R&#8209;');

function testSheet(){
 const p=need(test.secs[0].list.length),same=test.secs.every(s=>s.list.length===test.secs[0].list.length);
 return`<article class="paper tst" ${foot(T('Test'))}>${top(T('Section 608 practice test'),lines)}<p class="how">${T('Choose the best answer for each question.')} ${on.sheet?T('Mark it on the answer sheet.'):T('Circle its letter.')} ${same?T('Each section has {n} questions, and {k} right is a pass. Every section is graded on its own.',{n:test.secs[0].list.length,k:p}):T('To pass a section, get 70 percent of it right. Every section is graded on its own.')}</p>
 ${test.secs.map((s,n)=>`<section><h3>${esc(T(s.title))}</h3><ol class="qs">${s.list.map(q=>`<li><p>${txt(q.q)}</p><ol${q.a.every(a=>T(a).length<18)?' class="sh"':''}>${q.a.map((a,i)=>`<li><b>${LETTERS[i]}</b> ${txt(a)}</li>`).join('')}</ol></li>`).join('')}${n===test.secs.length-1?`<li class="end">${T('End of the test')}</li>`:''}</ol></section>`).join('')}</article>`}
const bubbles=[...LETTERS].map(l=>`<i>${l}</i>`).join('');
function answerSheet(){
 return`<article class="paper tst ans" ${foot(T('Answer sheet'))}>${top(T('Answer sheet'),lines)}<p class="how">${T('Fill in one circle for each question. To change an answer, erase it all the way.')}</p>
 <div class="${test.per?test.secs.length<3?'side few':'side':'long'}">${test.secs.map(s=>`<section><h3>${esc(secOf(s))}</h3><ol class="bub">${s.list.map((q,i)=>`<li><b>${i+1}</b>${bubbles}</li>`).join('')}</ol><p class="score">${T('Right')} <u></u> ${T('of {n}',{n:s.list.length})}<br>${T('To pass: {n}',{n:need(s.list.length)})}</p></section>`).join('')}</div></article>`}
/** The key: letters first, for quick grading. Then each answer with its reason and the numbers of its sources. */
function keySheet(){
 const by=new Map(pool(want.old).map(q=>[q.id,q])),S={...root.Sources,...B().sources},src=[];
 // A source is an id, or an id and the place in it.
 const refs=q=>q.src.map(c=>[].concat(c)).filter(([k])=>S[k]).map(([k,at])=>{let i=src.findIndex(x=>x.k===k);if(i<0)i=src.push({k,at:new Set})-1;if(at)src[i].at.add(at);return i+1}).join(', ');
 const body=test.secs.map(s=>`<section><h3>${esc(secOf(s))}</h3><ol class="why">${s.list.map((q,i)=>{const o=by.get(q.id);return`<li><span class="qn">${i+1}</span><b>${LETTERS[q.c]}</b><p><strong>${txt(q.a[q.c])}${/[.?!]$/.test(q.a[q.c])?'':'.'}</strong> ${txt(o.why)} <span class="ref">[${refs(o)}]</span></p></li>`}).join('')}</ol></section>`).join(''),seen=src.map(({k})=>S[k].opened).filter(Boolean).sort().map(d=>new Date(d+'T12:00').getTime());
 return`<article class="paper tst akey" ${foot(T('Answer key'))}>${top(T('Answer key'))}<p class="how">${T('For the teacher. Keep it apart from the test.')} ${T('A number in brackets is a source. The list is at the end.')}</p>
 <div class="quick">${test.secs.map(s=>`<section><h3>${esc(secOf(s))}</h3><p>${s.list.map((q,i)=>`<span><small>${i+1}</small>${LETTERS[q.c]}</span>`).join('')}</p></section>`).join('')}</div>${body}
 <section class="srcs"><h3>${T('Sources')}</h3>${seen.length?`<p class="how">${T('Opened {d}.',{d:esc(Y.dates(seen[0],seen.at(-1)))})}</p>`:''}<ol>${src.map(({k,at})=>`<li><p><b>${esc(S[k].title)}</b>. ${esc([S[k].by,!`${S[k].by}`.includes(S[k].year)&&S[k].year,at.size<4&&[...at].join('; ')].filter(Boolean).join(', '))}${S[k].url?`<br><span>${esc(S[k].url.replace(/^https:\/\//,''))}</span>`:''}</p></li>`).join('')}</ol></section></article>`}
/** What each student gets. How many pages: the printer breaks a line in another place now and then, so when the text ends less than 0.2 in into a new page, both numbers are said. */
const hand=()=>[on.test&&[T('The test'),testSheet()],on.sheet&&[T('The answer sheet'),answerSheet()]].filter(Boolean),many=(n,low=n)=>n>9||low<n-1?T('about {n} pages',{n}):low<n?T('{a} or {n} pages',{a:low,n}):P.plural(n,'1 page','{n} pages'),name=()=>`Frostline test ${test.code}`;

function draw(){
 test=make(want);const bank=k=>pool(want.old).filter(q=>q.section===k).length,ok=test.n>0;
 for(const i of $$('[name=sec]'))i.checked=want.secs.includes(i.value);for(const i of $$('[name=per]'))i.checked=+i.value===want.per;for(const e of $$('[data-n]'))e.textContent=T('{n} questions to draw from',{n:bank(e.dataset.n)});
 part('code').textContent=ok?test.code:'';part('sum').textContent=ok?T('{n} questions, about {n} minutes',{n:test.n}):T('Pick at least one section.');const l=ok?hand():[],all=ok?[...l,[T('The key, printed by itself'),keySheet()]]:[],n=all.map(([,h])=>P.pages(h,SHEET)),low=n.map((k,i)=>k>1&&k<10?P.pages(all[i][1],[SHEET[0],SHEET[1]+.2]):k),sum=l=>l.slice(0,-1).reduce((a,b)=>a+b,0),each=many(sum(n),sum(low)),key=n.length?many(n.at(-1),low.at(-1)):'';
 const go=$('[data-do=print]');go.disabled=!l.length;go.textContent=on.test||!on.sheet?T('Print the test'):T('Print the answer sheet');$('[data-do=key]').disabled=!ok;
 part('pages').textContent=!n.at(-1)?'':l.length?T('For each student: {n}. The key, for you: {k}.',{n:each,k:key}):T('The key, for you: {k}.',{k:key});
 if(ok)history.replaceState(null,'','#v='+test.code);part('look').innerHTML=all.map(([t,h],i)=>`<p class="cap"><b>${t}</b>${n[i]?` ${many(n[i],low[i])}`:''}</p>${h}`).join('')}
const OLD='This is that test again. It was dealt before December 25, 2026, so it can hold questions about the AIM Act, which are not on EPA’s list of 608 test topics.';
const note=t=>{part('note').textContent=t};
function back(){const v=$('[data-in=code]').value,r=read(v);if(!r||!r.secs.length)return note(T('That is not a version number. It looks like this: {v}',{v:test.code||'E25-4817-3F'}));want={secs:r.secs,per:r.per,seed:r.seed,old:r.old};draw();note(r.old===2?T(OLD):r.fits?T('This is that test again, with the same questions in the same order.'):T('The last two digits do not fit. Either there is a slip in the number, or some questions were changed after that test was printed. Check it against your paper copy before you use this key.'))}
const DO={again(){want.seed=roll();want.old=0;draw();note(T('A new version. The questions and the order of the answers are different.'))},back,print:()=>P.print(hand().map(x=>x[1]).join(''),name(),true),key:()=>P.print(keySheet(),name()+' key')};
host.addEventListener('click',e=>{const b=e.target.closest('[data-do]');if(b)DO[b.dataset.do]?.()});
host.addEventListener('change',e=>{const i=e.target;if(i.name==='sec'){want.old=0;want.secs=$$('[name=sec]:checked').map(x=>x.value);note('');draw()}else if(i.name==='per'){want.old=0;want.per=+i.value;note('');draw()}else if(i.name==='on'){on[i.value]=i.checked;draw()}});
let wait=0;host.addEventListener('input',e=>{if(e.target.dataset.in==='title'){title=e.target.value.slice(0,80);clearTimeout(wait);wait=setTimeout(draw,250)}});
host.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.dataset.in==='code'){e.preventDefault();back()}});
/* The browser's own Print gives the students' pages, never the key with them. */
addEventListener('beforeprint',()=>{if(!document.body.classList.contains('printing')&&test.n)P.sheetIn(hand().map(x=>x[1]).join('')||keySheet(),name(),true)});
const old=from();if(old){want={secs:old.secs,per:old.per,seed:old.seed,old:old.old}}draw();if(old?.old===2)note(T(OLD));if(old&&!old.fits)note(T('The last two digits do not fit. Either there is a slip in the number, or some questions were changed after that test was printed. Check it against your paper copy before you use this key.'));
addEventListener('hashchange',()=>{const r=from();if(r&&make(r).code!==test.code){want={secs:r.secs,per:r.per,seed:r.seed,old:r.old};draw();note(r.old===2?T(OLD):'')}});
})(typeof window!=='undefined'?window:globalThis);
