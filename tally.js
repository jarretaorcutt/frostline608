/* Reading a record (record.js) and saying what it means: names, sections, the first try and the best, what is weak and what fixes it, and a teacher's list.
   My record, the class page and the printed report all use it, so they can never disagree. Nothing is drawn here, so tests/tally.js can run it in Node.

   Tally.thing(kind,ref,title)   what a try was about: {key,t,h,g,n,m}, from catalog.data.js, or from the try itself when the catalog has no entry
   Tally.rows(tries)             one row for each lesson or tool: its tries, the first score, the best score, the time spent
   Tally.exam(tries)             the 608 sections: practice so far, and every mock exam with its score by section
   Tally.skills(tries)           [{id,name,strand,level,right,seen,learn,drill}], the weakest first
   Tally.strands(skills,every)   the same by area: how many are strong, getting there, need work, not tried
   Tally.growth(tries,max)       how that grew: the three numbers at the end of each day with work, or week, or month
   Tally.next(tries,n,not,work)  what to study next. `not` is an address the page already shows. `work` is what a teacher gave them (items from Tally.list.state): what is left of it comes first
   Tally.list.read(hash)  Tally.list.hash(list)  Tally.list.state(key,tries,due)   a teacher's list
   Tally.list.all(hashes,tries)  a student's lists, the one that is due first on top, each with what is left on it
   Tally.on(try)                 the address that goes on with a try they left open
   Tally.at(try)                 {say,part}: where an open try stands, in words and from 0 to 1
   Tally.keeps(try)              true when that page opens the way they left it. When it cannot, no page may promise a step
   Tally.csv(rows)               a spreadsheet that Excel opens cleanly */
(function(root){
'use strict';
const doc=root.document,C=()=>root.Catalog||{},A=()=>root.Asks||{},P=()=>root.Topics||{};
const T=(t,s)=>root.T?root.T(t,s):s?t.replace(/\{([a-z]\w*)\}/gi,(m,k)=>k in s?s[k]:m):t;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const lang=()=>doc?.documentElement?.lang||'en-US',pct=(r,n)=>n?Math.round(100*r/n):null;

/* ---------- words for time ---------- */
const day=ms=>ms?new Date(ms).toLocaleDateString(lang(),{month:'short',day:'numeric',...(new Date(ms).getFullYear()===new Date().getFullYear()?{}:{year:'numeric'})}):T('Date unknown');
const long=ms=>new Date(ms).toLocaleDateString(lang(),{month:'long',day:'numeric',year:'numeric'});
/** From one day to another, with the year said once. */
const dates=(a,b)=>{const [x,y]=[a,b].map(d=>new Date(d));return x.toDateString()===y.toDateString()?long(b):T('{a} to {b}',{a:x.getFullYear()===y.getFullYear()?x.toLocaleDateString(lang(),{month:'long',day:'numeric'}):long(a),b:long(b)})};
function span(sec){const m=Math.round(sec/60),h=Math.floor(m/60);return!sec?'':m<1?T('under 1 min'):h?m%60?T('{h} h {m} min',{h,m:m%60}):T('{h} h',{h}):T('{m} min',{m})}
/** A slug back into words: find-the-pump is Find the pump. */
const words=s=>{const t=String(s).replace(/-/g,' ').trim();return t.charAt(0).toUpperCase()+t.slice(1)};

/* ---------- what a try was about ---------- */
const HOME={__proto__:null,lesson:r=>`course/${r}.html`,check:r=>`course/${r}.html`,exam:()=>'exam.html',mock:()=>'exam.html#mock',bench:()=>'bench.html',fault:()=>'faults.html',sim:()=>'simulator.html',lab:r=>`design.html#${r}`,walk:()=>'inside.html'};
const GROUP={__proto__:null,lesson:'Lessons',check:'Lessons',exam:'Practice exam',mock:'Mock exam',bench:'Recovery bench',fault:'Find the fault',sim:'Simulator',lab:'Lab design',walk:'Go inside'};
const safe=r=>/^[\w.+-]{1,80}$/.test(r);   // a file may hold anything, and this goes into an address
const brief=(s,n=70)=>{const l=[...s];return l.length>n?l.slice(0,n-1).join('').trimEnd()+'\u2026':s};
const own=(o,k)=>o&&Object.hasOwn(o,k)?o[k]:undefined;   // "constructor" from a file must not find what every object has
function thing(kind,ref,title=''){
 const key=kind+'/'+ref,c=own(C(),key)||(kind==='check'?own(C(),'lesson/'+ref):kind==='fault'&&/^call-/.test(ref)?C()['fault/call']:null);
 if(c&&kind==='exam')return{...c,key,...topic(c,T(c.t))};
 if(c)return{...c,key,t:kind==='check'?T('Questions: {lesson}',{lesson:T(c.t)}):kind==='fault'&&/^call/.test(ref)&&title&&!own(C(),key+(ref==='call'?'-':''))?brief(title):T(c.t)};
 return{key,t:brief(title||words(ref)),h:safe(ref)&&HOME[kind]?HOME[kind](ref):'',g:GROUP[kind]||'Other'}}
/** Two sections of the exam both have a topic called Safety, so a topic carries its section. `short` is for a table whose heading says it already. */
const topic=(c,t)=>c.s?{t:T('{section}: {topic}',{section:T(c.s),topic:t}),short:t}:{t};
/** The order the site teaches in. What the catalog does not know goes last. */
let place=null;const order=key=>{place||(place=new Map(Object.keys(C()).map((k,i)=>[k,i])));const k=key.replace(/^check\//,'lesson/');return(place.get(k)??1e4)+(k===key?0:.5)};

/** The name on a list or in a table, where nothing around it says that "Core" is a test. */
const full=(key,x)=>{const [kind,ref]=key.split(/\/(.*)/s);x||(x=thing(kind,ref));return kind==='exam'?x.t.includes(': ')?T('Practice exam, {t}',{t:x.t}):T('Practice exam: {t}',{t:x.t}):kind==='mock'?T('Mock exam: {t}',{t:x.t}):x.t};
/** Where to go on with a try that is still open. A mock exam, a numbered service call and a set of questions have an address of their own. */
const on=t=>{
 const p=t.place||{},h=thing(t.kind,t.ref,t.title).h,walk=/^walk\.([\w-]+)$/.exec(t.ref),only=typeof p.only==='string'&&/^[\w,-]{1,2000}$/.test(p.only)?p.only:'';
 if(t.kind==='mock')return'exam.html#exam'+(p.run&&/^[\w-]{1,60}$/.test(t.id)?'='+t.id:'');
 if(t.kind==='exam')return walk?'exam.html#walk='+walk[1]:t.ref==='only'&&only?'exam.html#only='+only:/^(misses|only)$/.test(t.ref)?'exam.html#misses':h;
 if(t.kind==='check')return h&&h.split('#')[0]+'#check';
 return t.kind==='fault'&&t.ref==='call'&&p.call>0?'faults.html?call='+Math.round(p.call):h};
/** Some tools keep the work itself in this browser, next to the record. On another computer they start again, so there the page has to say so. */
const here=k=>{try{return JSON.parse(root.localStorage.getItem('frostline-'+k))||{}}catch{return{}}};
const keeps=t=>{
 const p=t.place||{},k=t.kind;if(k==='mock')return!!p.run;if(k==='exam')return!/^(misses|one)$/.test(t.ref);if(k==='bench')return t.ref!=='bench-job'||!!p.job;if(k==='fault')return t.ref!=='call'||!!p.did;if(k==='lab')return!!here('studio-1').work?.[t.ref];
 if(k==='sim'){const s=here('608-1'),j=/^job-([1-4])$/.exec(t.ref)?.[1];return j?s.progress?.[j-1]?.step>0:t.ref==='calls'?!!p.call&&s.career?.current?.id===p.call:t.ref==='questions'?!!p.set:t.ref==='checks'}
 return true};

/** Where an open try stands. A mock exam counts answers, because a student jumps around in it. A lesson counts the step they stand on. */
function at(t){
 const p=t.place||{},n=v=>Number.isFinite(v)&&v>0?Math.round(v):0,say=(k,of,f)=>of?{say:f(Math.min(k,of),of),part:Math.min(1,k/of)}:{say:'',part:0},only=(k,one,many)=>({say:k?k===1?T(one):T(many,{n:k}):'',part:0});
 if(t.kind==='mock')return say(n(p.done),n(p.of)||t.of,(k,n)=>T('{k} of {n} answered',{k,n}));
 if(t.kind==='bench'&&t.ref==='bench-job')return say(n(p.step)||t.done,t.of,(k,n)=>T('{k} of {n} steps done',{k,n}));
 if(t.kind==='fault')return only(t.ref==='call'?n(p.checks):0,'1 check made','{n} checks made');
 if(t.kind==='lab')return only(n(p.left),'1 thing left to fix','{n} things left to fix');
 if(/^(exam|check|walk)$/.test(t.kind)||t.kind==='sim'&&/^(questions|coach|checks)$/.test(t.ref)||!Number.isFinite(p.step))return say(t.done,t.of,(k,n)=>T('{k} of {n} questions answered',{k,n}));
 const of=n(p.of)||t.of,s=say(n(p.step)+1,of,(k,n)=>T('Step {k} of {n}',{k,n}));return{say:s.say,part:of?Math.min(1,n(p.step)/of):0}}

/* ---------- one row for each thing they did ---------- */
const real=t=>!t.left&&!t.open&&!t.part,when=t=>root.Record?.when?root.Record.when(t):t.end||t.start;
function rows(tries){
 const by=new Map;for(const t of tries){const k=t.kind+'/'+(t.kind==='fault'&&t.ref==='call'&&t.place?.call>0?'call-'+Math.round(t.place.call):t.ref);by.has(k)?by.get(k).push(t):by.set(k,[t])}
 return[...by].filter(([,l])=>l.some(t=>!t.part)).map(([key,every])=>{   // practice on single steps counts for the skills and the time. It is not a try of the whole thing
  const list=every.filter(t=>!t.part),done=list.filter(real),scored=done.filter(t=>t.score!==null),x=thing(list[0].kind,key.slice(key.indexOf('/')+1),list.at(-1).title),best=scored.length?scored.reduce((a,b)=>b.score>=a.score?b:a):null;
  return{key,thing:x,kind:list[0].kind,ref:list[0].ref,tries:list,practice:every.length-list.length,done:done.length,first:scored[0]||null,best,last:list.at(-1),open:list.filter(t=>t.open).at(-1)||null,used:every.reduce((a,t)=>a+t.used,0),gain:scored.length>1?best.score-scored[0].score:0}}).sort((a,b)=>order(a.key)-order(b.key)||(a.key<b.key?-1:1))}
/** Rows under their headings, in the order of the site. */
function groups(list){const by=new Map;for(const r of list)by.has(r.thing.g)?by.get(r.thing.g).push(r):by.set(r.thing.g,[r]);return[...by].map(([name,rows])=>({name,rows}))}
/** Lessons that are finished: in 3D, or by the questions under the written lesson. */
/* The HVAC course and the Safety Center are counted apart: only the one you have begun counts, both when you have begun both, and HVAC before you begin. */
const lessons=tries=>{const every=Object.keys(C()).filter(k=>k.startsWith('lesson/')),safe=k=>C()[k].g==='Safety Center',seen=new Set(tries.filter(t=>/^(lesson|check)$/.test(t.kind)).map(t=>'lesson/'+t.ref)),got=new Set(tries.filter(t=>real(t)&&/^(lesson|check)$/.test(t.kind)).map(t=>'lesson/'+t.ref)),
 s=every.some(k=>safe(k)&&seen.has(k)),h=!s||every.some(k=>!safe(k)&&seen.has(k)),all=every.filter(k=>safe(k)?s:h);return{done:all.filter(k=>got.has(k)),all}};

/* ---------- the 608 exam ---------- */
const PASS=18,PER=25,LOW=70,SEC=['core','type1','type2','type3'],secOf=id=>/^exam\/([a-z]+\d?)-\d+$/.exec(id)?.[1]||'';
const need=n=>n===PER?PASS:Math.ceil(n*7/10);
/** The score by section of one mock exam. An old one kept only its totals. */
function parts(t){
 const m={};if(t.items.length)for(const i of t.items){const s=secOf(i.id);if(SEC.includes(s)){const p=m[s]||(m[s]=[0,0]);p[1]++;if(i.ok)p[0]++}}
 else for(const [s,v] of Object.entries(t.place?.parts||{}))if(SEC.includes(s)&&Array.isArray(v)&&v.every(Number.isInteger)&&v[0]>=0&&v[0]<=v[1]&&v[1]>0&&v[1]<=100)m[s]=[v[0],v[1]];
 return SEC.filter(s=>m[s]).map(s=>({s,name:secName(s),right:m[s][0],of:m[s][1],need:need(m[s][1]),pass:m[s][0]>=need(m[s][1])}))}
const secName=s=>T((C()['exam/'+s]?.t||words(s)).split(':')[0]);
function exam(tries){
 const q=new Map,out={};for(const t of tries)if(t.kind==='exam'||t.kind==='mock')for(const i of t.items){const s=secOf(i.id);if(!SEC.includes(s))continue;const e=q.get(i.id),now=i.ok||i.now===true;if(e){e.last=now;e.n++}else q.set(i.id,{s,first:i.ok,last:now,n:1})}
 for(const s of SEC)out[s]={s,name:secName(s),all:C()['exam/'+s]?.n||0,seen:0,first:0,now:0};
 for(const e of q.values()){const o=out[e.s];o.seen++;if(e.first)o.first++;if(e.last)o.now++}
 const mocks=tries.filter(t=>t.kind==='mock'&&real(t)).map(t=>({t,when:when(t),parts:parts(t)})).filter(m=>m.parts.length),best={};
 for(const m of mocks)for(const p of m.parts)if(!best[p.s]||p.right/p.of>=best[p.s].right/best[p.s].of)best[p.s]={...p,when:m.when};
 return{sections:SEC.map(s=>out[s]),mocks,best,seen:q.size}}
/** Questions whose last answer was wrong. */
const missed=tries=>{const m=new Map,known=root.Asks;for(const t of tries)for(const i of t.items)if(i.id.startsWith('exam/')&&(known?Object.hasOwn(known,i.id.slice(5)):/^exam\/[\w-]+$/.test(i.id)))m.set(i.id.slice(5),i.ok||i.now===true);return[...m].filter(([,ok])=>!ok).map(([id])=>id)};

/* ---------- skills ---------- */
/** The site's own list of which question asks for which skill (src/assign.json). It comes by skill and is turned around once. */
let given=null,from;const assigned=id=>{if(!given||from!==root.Assign){from=root.Assign;given=new Map;for(const [k,l] of Object.entries(root.Assign||{}))if(own(root.Skills,k))for(const i of l.split(' '))given.set(i,k)}return given.get(id)||''};
/** The skill of an answer: from that list, or what the question said itself, and a follow-up may take the one of its step. Until a question has one, its exam topic or its lesson stands in. */
function skillOf(i){
 const k=assigned(i.id)||i.skill&&own(root.Skills,i.skill)&&i.skill||assigned(i.id.replace(/\/more-\d+$/,''));if(k)return k;const [a,b]=i.id.split('/');
 if(a==='exam'){const q=own(A(),b);return q?root.Skills?.[q[2]]?q[2]:'topic:'+q[1]:''}
 if(a==='walk')return'thing:walk/'+b;if(a==='lab'||a==='sim')return'';if(a==='fault')return'thing:fault/call';if(a.startsWith('system-'))return'';
 return'thing:'+(a.startsWith('bench')?'bench/':'lesson/')+a}
function about(id,miss=[]){
 const [kind,x]=id.split(/:(.*)/s),link=(key,at)=>{const c=own(C(),key);return c?{t:T(c.t),h:c.h+(at&&!c.h.includes('#')?'#'+at:'')}:null},ask=miss.filter(i=>i.startsWith('exam/')).map(i=>i.slice(5));
 if(kind==='topic'){const p=own(P(),x);return p?{name:T(p.t),strand:T(p.s),learn:link('lesson/'+p.l),drill:{t:T('Practice the questions'),h:'exam.html#topic='+x}}:null}
 if(kind==='thing'){const c=own(C(),x);if(!c)return null;const step=miss.map(i=>i.split('/')).find(i=>i[1]&&!/^check-/.test(i[1]));return{name:x==='fault/call'?T('Finding the fault'):T(c.t),strand:T(c.g),learn:link(x,x.startsWith('lesson/')&&step?step[1]:''),drill:null}}
 const k=own(root.Skills,id);if(!k)return null;const hit=miss.map(i=>i.split('/')).find(i=>own(C(),'lesson/'+i[0])&&i[1]&&!/^check-/.test(i[1])),first=hit?['lesson/'+hit[0],hit[1]]:(own(root.Teach,id)||[])[0],all=Object.keys(A()).filter(q=>A()[q][2]===id),ids=[...ask,...all.filter(q=>!ask.includes(q))].slice(0,12);
 const les=all.length?A()[all[0]][3]:'';
 return{name:T(k.can),strand:T(root.Strands?.[k.strand]||k.strand),learn:first?link(first[0],first[1]):les?link('lesson/'+les):null,drill:ids.length?{t:T('Practice the questions'),h:'exam.html#only='+ids.join(',')}:null}}
const RANK={weak:0,fair:1,strong:2};
function skills(tries){
 const m=root.Record.skills(tries,skillOf),out=[];for(const id in m){const a=about(id,m[id].miss);if(a)out.push({id,...m[id],...a})}
 return out.sort((a,b)=>RANK[a.level]-RANK[b.level]||a.now-b.now||b.seen-a.seen||(a.name<b.name?-1:1))}
/** Skills by strand, in the order of the skill list. `all` is how many skills the strand has, when we know, and `rest` the ones that are not in the list. With `every` also the strands without any work. */
function strands(list,every=false){
 const by=new Map,size={},rest={},had=new Set(list.map(s=>s.id));for(const [id,k] of Object.entries(root.Skills||{})){const n=T(root.Strands?.[k.strand]||k.strand);by.has(n)||by.set(n,[]);if(k.gap)continue;size[n]=(size[n]||0)+1;if(!had.has(id))(rest[n]||(rest[n]=[])).push(id)}   // gap: a skill the site knows about and does not teach yet
 for(const x of [...Object.values(P()).map(p=>p.s),...Object.values(C()).map(c=>c.g)])by.has(T(x))||by.set(T(x),[]);   // then the exam sections and the parts of the site, in their own order
 for(const s of list)by.has(s.strand)?by.get(s.strand).push(s):by.set(s.strand,[s]);
 return[...by].filter(([n,l])=>l.length||every&&size[n]).map(([name,l])=>({name,list:l,all:size[name]||0,rest:rest[name]||[],strong:l.filter(s=>s.level==='strong').length,fair:l.filter(s=>s.level==='fair').length,weak:l.filter(s=>s.level==='weak').length}))}
/** How the skills grew. One entry for each day with work, or for each week or month when there are more than `max`: how many skills stood where at the end of it, the last day of work in it, and what was answered.
    Work without a good date belongs to the work before it. Nothing for less than two days: that is not a line yet. */
const UNIT=[['day',d=>d.setHours(0,0,0,0)],['week',d=>{d.setDate(d.getDate()-d.getDay());return d.setHours(0,0,0,0)}],['month',d=>new Date(d.getFullYear(),d.getMonth(),1).getTime()],['year',d=>new Date(d.getFullYear(),0,1).getTime()]];
function growth(tries,max=12){
 const [by,of]=UNIT.find(([,f])=>new Set(tries.map(when).filter(Boolean).map(d=>f(new Date(d)))).size<=max)||UNIT[3],list=[],known=id=>id.startsWith('topic:')?own(P(),id.slice(6)):id.startsWith('thing:')?own(C(),id.slice(6)):own(root.Skills,id);let b=null,m=null;
 const shut=()=>{for(const id in m)if(known(id))b[root.Record.stand(m[id]).level]++};
 root.Record.skills(tries,skillOf,(t,now)=>{const w=when(t),at=w?of(new Date(w)):0;if(!b||at>b.at&&b.at)
  {if(b)shut();list.push(b={at,last:w,strong:0,fair:0,weak:0,done:0,right:0})}
  else if(!b.at)b.at=at;
  m=now;b.last=Math.max(b.last,w);b.done+=t.done||0;b.right+=t.right||0});
 if(b)shut();return{by,list:list.length>1&&list[0].at?list:[]}}
/** Up to `n` things to do next: weak skills first, then what is half done, then the next lesson. Weak skills that one lesson fixes are one entry. `not` is an address the page shows already: when it is a lesson, no step of that lesson comes again. */
function next(tries,n=4,not='',work=[]){
 const out=[],page=h=>h.split('#')[0],had=new Set([not]),shown=/^course\//.test(not)?page(not):'',add=(why,to,skill)=>{
  if(!to||had.has(to.h)||shown&&page(to.h)===shown)return;const l=skill&&out.find(o=>o.skills&&page(o.h)===page(to.h)&&page(to.h).startsWith('course/'));if(l){l.skills.push(skill);had.add(to.h);return}
  if(out.length<n){had.add(to.h);out.push({why,...to,...(skill?{skills:[skill]}:{})})}};
 const left=work.filter(s=>s.state!=='done'&&s.thing.h),give=l=>{for(const s of l)add(s.state==='started'?T('On your teacher’s list. Started, not finished'):T('On your teacher’s list'),{t:full(s.key,s.thing),h:s.thing.h})};
 give(left.slice(0,Math.max(1,n-1)));   // one place stays free for what went badly
 for(const s of skills(tries))if(s.level==='weak'){const to=s.learn||s.drill;add(to&&to.t===s.name?T('{r} of {n} right the first time',{r:s.right,n:s.seen}):T('{r} of {n} right on: {skill}',{r:s.right,n:s.seen,skill:s.name}),to,s)}
 for(const o of out)if(o.skills?.length>1)o.why=T('{n} weak skills: {names}',{n:o.skills.length,names:o.skills.slice(0,2).map(s=>s.name).join('. ')+(o.skills.length>2?'. '+T('And {n} more',{n:o.skills.length-2}):'')});
 give(left);
 for(const r of rows(tries))if(r.open&&!r.done&&r.thing.h&&!work.some(s=>s.key===r.key))add(T('Started, not finished'),{t:full(r.key,r.thing),h:on(r.open)});
 const l=lessons(tries);for(const k of l.all)if(!l.done.includes(k))add(T('Next lesson'),{t:T(C()[k].t),h:C()[k].h});
 return out}

/* ---------- a list from a teacher. It is only an address: #list=lesson/cycle,superheat,bench/bench-recover&due=2027-01-15&class=HVAC%20101 ---------- */
/** The day something is due, in words. */
const dueSay=d=>{const end=list.due(d),now=Date.now(),on=new Date(end).toLocaleDateString(lang(),{weekday:'long',month:'long',day:'numeric'});return end-now<0?T('Was due {d}',{d:on}):end-now<864e5?T('Due today'):T('Due {d}',{d:on})};
const list={
 /** An item with no kind of its own takes the kind of the one before it. */
 read(hash){
  const p={};for(const x of String(hash||'').replace(/^[^#]*#/,'').split('&')){const [k,...v]=x.split('=');try{p[k]=decodeURIComponent(v.join('='))}catch{p[k]=v.join('=')}}if(!p.list)return null;
  let kind='lesson',lost=0;const keys=[];for(const x of p.list.split(',').slice(0,200)){const at=x.indexOf('/'),k=at<0?kind:x.slice(0,at),key=k+'/'+(at<0?x:x.slice(at+1));kind=k;C()[key]||/^fault\/call-\d{1,6}$/.test(key)?keys.includes(key)||keys.push(key):lost++}
  return keys.length?{list:keys,due:/^\d{4}-\d\d-\d\d$/.test(p.due||'')?p.due:'',class:(p.class||'').slice(0,60),lost}:null},
 hash(o){let kind='';const l=o.list.map(k=>{const a=k.split(/\/(.*)/s);if(a[0]===kind)return a[1];kind=a[0];return k}).join(',');return'#list='+l+(o.due?'&due='+o.due:'')+(o.class?'&class='+encodeURIComponent(o.class):'')},
 /** Work counts until midnight at the end of the day it is due, by the clock of whoever is looking. */
 due:d=>{const [y,m,x]=String(d).split('-').map(Number);return y?new Date(y,m-1,x,23,59,59,999).getTime():0},
 /** Where one student stands on one thing: done, started or not yet. `by` says when only the written questions of a lesson were done. `short` names the exam sections that did not reach a passing score, by the best try of each. */
 state(key,tries,due=''){
  const [kind,ref]=key.split(/\/(.*)/s),call=kind==='fault'&&/^call(-\d+)?$/.exec(ref),sec=ref.split('+');
  const mine=tries.filter(t=>!t.part&&(kind==='lesson'?/^(lesson|check)$/.test(t.kind)&&t.ref===ref:t.kind!==kind?false:call?!t.ref.startsWith('system-')&&(!call[1]||t.place?.call===+call[1].slice(1)):kind==='mock'?sec.every(s=>t.ref.split('+').includes(s)):t.ref===ref));
  const all=mine.filter(real),whole=all.filter(t=>t.kind===kind),done=whole.length?whole:all,scored=done.filter(t=>t.score!==null),best=scored.length?Math.max(...scored.map(t=>t.score)):null,at=all.map(when).filter(Boolean).sort((a,b)=>a-b)[0]||0,end=list.due(due),part={};
  if(kind==='mock')for(const p of done.flatMap(parts))if(sec.includes(p.s)&&!(part[p.s]?.right/part[p.s]?.of>p.right/p.of))part[p.s]=p;
  return{key,thing:thing(kind,ref),state:done.length?'done':mine.length?'started':'todo',score:best,first:scored[0]?.score??null,by:all.length&&!whole.length?'check':'',parts:SEC.filter(s=>part[s]).map(s=>part[s]),short:SEC.filter(s=>part[s]&&!part[s].pass).map(s=>part[s]),when:at,late:!!(all.length&&end&&at>end),tries:mine.length,used:mine.reduce((a,t)=>a+t.used,0),open:mine.some(t=>t.open)}},
 /** Done, and it went badly: under 70 percent, or a mock exam with a section that was not passed. */
 low:s=>s.state==='done'&&(s.parts.length?s.short.length>0:s.score!==null&&s.score<LOW),
 /** strong, fair, weak or none. Only the written questions of a lesson is half of it. */
 mark:s=>s.state==='todo'?'none':s.state==='started'?'fair':list.low(s)?'weak':s.by==='check'?'fair':'strong',
 /** What one row of a list says about how it went. */
 say:s=>s.state==='started'?T('Started'):s.state!=='done'?T('Not yet'):[s.parts.length?(s.short.length?s.short.map(p=>T('{part} {r} of {n}, not passed',{part:p.name,r:p.right,n:p.of})).join('. '):T('Passed: {parts}',{parts:s.parts.map(p=>`${p.name} ${p.right}/${p.of}`).join(', ')})):s.by==='check'?s.score===null?T('Done, only the written questions'):T('Only the written questions, best {p}%',{p:s.score}):s.score===null?T('Done'):T('Done, best {p}%',{p:s.score}),s.late?T('late'):''].filter(Boolean).join(', '),
 dueSay,
 all(hashes,tries){
  const date=l=>list.due(l.due)||8e15;return hashes.map(h=>({h,...list.read(h)})).filter(l=>l.list).map((l,i)=>{const items=l.list.map(k=>list.state(k,tries,l.due)),left=items.filter(s=>s.state!=='done');return{...l,i,items,left,done:items.length-left.length}}).sort((a,b)=>!a.left.length-!b.left.length||date(a)-date(b)||a.i-b.i)}};

/* ---------- a spreadsheet ---------- */
/** Excel reads the first mark as "this is UTF-8". A cell that begins like a formula gets a quote mark in front, so a name can never run as one. */
const cell=v=>{if(typeof v==='number')return Number.isFinite(v)?String(v):'';let s=String(v??'').replace(/[\r\n]+/g,' ');if(/^[=+\-@\t]/.test(s))s="'"+s;return/[",;]/.test(s)?`"${s.replace(/"/g,'""')}"`:s};
const csv=rows=>'\uFEFF'+rows.map(r=>r.map(cell).join(',')).join('\r\n')+'\r\n';

const api={T,esc,pct,day,long,dates,span,words,thing,full,on,at,keeps,rows,groups,lessons,exam,parts,missed,skillOf,about,skills,strands,growth,next,list,dueSay,csv,when,real,secName,PASS,PER,LOW};
root.Tally=api;if(typeof module==='object'&&module.exports)module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
