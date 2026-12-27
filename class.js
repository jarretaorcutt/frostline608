/* The class page. A teacher picks work and gets a link and a QR code, and later drops in the files the students saved.
   Files are read here and kept only in this page's memory: nothing is stored, nothing is sent. What this browser keeps is the teacher's own lists (frostline-class-1).
   catalog.data.js says what can be picked, tally.js says what a record means, and report.js draws one student, so a student and a teacher see the same thing.
   One student has the address #student=<number>, so Back goes to the class. It is a number, because an address stays in the history of the browser and a name should not. */
(function(){
'use strict';
const host=document.querySelector('[data-class]');if(!host||!window.Record)return;
const Y=window.Tally,R=window.Record,P=window.Report,C=window.Catalog||{},{T,esc,day,long,span}=Y,{plural}=P,$=(s,r=host)=>r.querySelector(s),$$=(s,r=host)=>[...r.querySelectorAll(s)],part=k=>$(`[data-part=${k}]`);
const KEEP='frostline-class-1',say=(t,k='say')=>{const e=part(k);if(e)e.textContent='';setTimeout(()=>{const e=part(k);if(e)e.textContent=t},40)};

/* ---------- the list in the card, and the lists from before, newest first ---------- */
const tidy=d=>({list:(Array.isArray(d?.list)?d.list:[]).filter(k=>C[k]&&!C[k].r).slice(0,200),due:/^\d{4}-\d\d-\d\d$/.test(d?.due)?d.due:'',class:String(d?.class||'').slice(0,60)});
let plan=tidy(),given=[];
try{const d=JSON.parse(localStorage.getItem(KEEP));plan=tidy(d);if(d.next)plan.next=true;given=(Array.isArray(d.given)?d.given:[]).map(tidy).filter(l=>l.list.length).slice(0,6)}catch{}
/** The list the files are checked against. A list for next week that is still being made must not make anyone look behind. */
let M=plan.next&&given[0]||plan;
const keep=()=>{try{localStorage.setItem(KEEP,JSON.stringify({...plan,given}))}catch{}},hash=l=>Y.list.hash(l);
/** Put the list in the card aside and start an empty one for the same class. Gives back the old one. */
function aside(){const old=plan;if(old.list.length){delete old.next;given=[old,...given.filter(g=>hash(g)!==hash(old))].slice(0,6)}plan={list:[],due:'',class:old.class};return old}
const label=l=>[l.class,l.due?T('due {d}',{d:day(Y.list.due(l.due))}):'',plural(l.list.length,'1 thing','{n} things')].filter(Boolean).join(', ');

/* ---------- pick the work ---------- */
const groups=(()=>{const m=new Map;for(const k in C)if(!C[k].r)m.has(C[k].g)?m.get(C[k].g).push(k):m.set(C[k].g,[k]);return[...m]})(),name=k=>Y.full(k);
/** The same name, short enough for the head of a column. */
const own=k=>Y.thing(...k.split(/\/(.*)/s)).t,head=k=>{const t=own(k);return k.startsWith('exam/')?t.includes(': ')?t:T('Practice: {t}',{t}):k.startsWith('mock/')?T('Mock: {t}',{t}):t||name(k)};
/* What a teacher types that is not in the name. The inside of the lessons (txv, freon) comes from the site's own search, when that is here. */
const ALSO={exam:'test quiz practice test 608 epa questions',mock:'test final exam practice test 608 epa timed',fault:'troubleshooting diagnose service call',bench:'hands on recovery vacuum',lab:'design project',walk:'tour visit building',lesson:'lesson homework',system:'design project building',sim:'simulator lab'};
const box=k=>{const c=C[k];return`<label class="it" data-k="${esc(k)}" data-find="${esc((own(k)+' '+T(c.g)+' '+(c.a||'')+' '+T(ALSO[k.split('/')[0]]||'')).toLowerCase())}"><input type="checkbox" value="${esc(k)}"><span>${esc(own(k))}${c.a?`<em>${T('Answer: {a}',{a:esc(T(c.a))})}</em>`:''}</span><small>${c.m?T('{m} min',{m:c.m}):''}</small></label>`};
function drawPick(){part('pick').innerHTML=`<label class="hunt">${T('Find')}<input type="search" data-in="find" autocomplete="off" placeholder="${T('recovery, superheat, test')}"></label><div class="quick"><p>${T('Add a test')}</p>${['exam/core','mock/core+type2','mock/core+type1+type2+type3'].filter(k=>C[k]).map(k=>`<button type="button" data-add="${esc(k)}">${esc(head(k))}</button>`).join('')}</div><p class="pickNone" hidden></p><label class="ans"><input type="checkbox" data-in="answers"><span>${T('Show the answers of the service calls')}</span></label>${groups.map(([g,keys],i)=>`<details data-g="${esc(g)}"${i?'':' open'}><summary><b>${esc(T(g))}</b><span class="s"></span></summary><div class="in">${keys.length>1?`<button type="button" class="link" data-all="${esc(g)}"></button>`:''}${keys.map(box).join('')}</div></details>`).join('')}`}
function marks(){
 for(const i of $$('.it input'))i.checked=plan.list.includes(i.value);
 for(const b of $$('[data-add]'))b.setAttribute('aria-pressed',String(plan.list.includes(b.dataset.add)));
 for(const [g,keys] of groups){const d=$(`[data-g="${CSS.escape(g)}"]`),n=keys.filter(k=>plan.list.includes(k)).length,seen=$$('.it',d).filter(l=>!l.hidden).map(l=>l.dataset.k),some=!!was&&seen.length<keys.length;$('summary .s',d).textContent=some?T('{k} of {n} shown',{k:seen.length,n:keys.length}):n?T('{k} of {n} picked',{k:n,n:keys.length}):plural(keys.length,'1 to pick from','{n} to pick from');const b=$('[data-all]',d);if(b){b.hidden=some&&seen.length<2;b.textContent=seen.length&&seen.every(k=>plan.list.includes(k))?T('Take them all off'):some?T('Pick these {n}',{n:seen.length}):T('Pick all {n}',{n:keys.length})}}}
let was=null;   // which groups were open before the search
function find(q){
 q=q.trim().toLowerCase();const all=$$('[data-g]');if(q&&!was)was=new Set(all.filter(d=>d.open));
 const more=inside(q);let sum=0;
 for(const d of all){let hit=0;for(const l of $$('.it',d)){const ok=q.split(/\s+/).every(w=>l.dataset.find.includes(w))||more.has(l.dataset.k);l.hidden=!ok;hit+=ok}sum+=hit;d.hidden=!hit;d.open=q?!!hit:was?was.has(d):d.open}
 if(!q)was=null;const no=$('.pickNone');no.hidden=!!sum;no.textContent=sum?'':T('Nothing here is called that. Try recovery, exam or chiller.');marks()}
/** The lessons that teach what was typed, by the site's own search. */
function inside(q){
 const s=new Set;if(q.length<3||!window.Find?.list)return s;const l=Find.search(q),best=l[0]?.score??0;
 for(const h of l.slice(0,6)){const m=/course\/([\w-]+)/.exec(h.h||''),k=m&&'lesson/'+m[1];if(k&&C[k]&&(h.score??99)>=Math.max(18,best*.5))s.add(k)}
 return s}

/* ---------- the card: the link and its code on top, so they stay on the screen, and the list under them ---------- */
/** The link opens My record on this same site. A page opened from a folder has no address a student could use, so then it is the public site. */
const link=()=>(/^https?:$/.test(location.protocol)?new URL('report.html',location.href).href.split('#')[0]:(document.querySelector('link[rel=canonical]')?.href||'').replace(/class\.html.*/,'report.html'))+hash(plan);
const X='<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="m3.500 3.500 9 9m0-9-9 9" stroke="currentColor" stroke-width="1.800" stroke-linecap="round"/></svg>',code=()=>window.QR?.svg(link(),T('A code that opens this list'))||'';
function drawCard(){part('card').innerHTML=`<h3 tabindex="-1">${plan.next?T('Your next list'):T('Your list')}</h3><div class="row"><label>${T('Class name')}<input data-in="class" maxlength="60" autocomplete="off" placeholder="HVAC 101" value="${esc(plan.class)}"></label><label>${T('Due date')}<input type="date" data-in="due" value="${plan.due}"></label></div><div data-part="out"></div><div class="lst" data-part="chosen"></div><p class="did" role="status" data-part="did"></p>`}
function drawList(){
 const n=plan.list.length,time=plan.list.reduce((a,k)=>a+(C[k].m||0),0);
 part('chosen').innerHTML=n?`<p class="sum">${plural(n,'1 thing','{n} things')}, ${T('about {t} for most students',{t:span(time*60)})}</p><ol class="chosen">${plan.list.map(k=>`<li><span>${esc(name(k))}</span><small>${C[k].m?T('{m} min',{m:C[k].m}):''}</small><button type="button" class="off" data-off="${esc(k)}" aria-label="${T('Take off the list: {t}',{t:esc(name(k))})}">${X}</button></li>`).join('')}</ol>`:`<p class="sum">${T('Nothing picked yet. Check the boxes for the work you want.')}</p>${given.length?`<button type="button" class="link" data-do="again">${T('Bring back: {l}',{l:esc(label(given[0]))})}</button>`:''}`;
 drawOut();marks()}
function drawOut(){
 if(!plan.list.length){part('out').innerHTML='';return}const u=link(),q=code();
 part('out').innerHTML=`<label class="lk">${T('Link for your students')}<input readonly data-in="link" value="${esc(u)}"></label><div class="outs"><div><p class="acts"><button type="button" class="button" data-do="copy">${T('Copy the link')}</button><button type="button" class="button quiet" data-do="handout">${T('Print a handout')}</button></p><p class="acts"><a href="${esc(u)}" target="_blank" rel="noopener">${T('See what a student sees')}</a><button type="button" class="link" data-do="clear">${T('Clear the list')}</button></p></div>${q?`<button type="button" class="code" data-do="big">${q}<span>${T('Show it big')}</span></button>`:`<p class="fine">${T('This list is too long for a code. Use the link.')}</p>`}</div><p class="toSchool"><button type="button" class="button quiet" data-do="course">${T('Put it in Canvas, Moodle, Blackboard or Brightspace')}</button></p>`}
function put(k,on){plan.list=on?[...plan.list.filter(x=>x!==k),k]:plan.list.filter(x=>x!==k);if(on){const at=Object.keys(C);plan.list.sort((a,b)=>at.indexOf(a)-at.indexOf(b))}keep()}

/* ---------- reading files ---------- */
const files=[],BIG=25e6,together=new Set;let roster='',sort='need',who=null,no=0,cache=null,more=false;
/** The text files in a zip from a school system: up to 500 of them. Anything else in it is passed over. */
async function unzip(f){
 const b=new DataView(await f.arrayBuffer()),n=b.byteLength,out=[];let e=n-22;while(e>=0&&e>n-65558&&b.getUint32(e,true)!==0x06054b50)e--;if(e<0||b.getUint32(e,true)!==0x06054b50)throw Error('zip');
 let at=b.getUint32(e+16,true);
 for(let i=0,c=b.getUint16(e+10,true);i<c&&out.length<500&&at+46<=n&&b.getUint32(at,true)===0x02014b50;i++){
  const how=b.getUint16(at+10,true),size=b.getUint32(at+20,true),nl=b.getUint16(at+28,true),loc=b.getUint32(at+42,true),nm=new TextDecoder().decode(new Uint8Array(b.buffer,at+46,nl));at+=46+nl+b.getUint16(at+30,true)+b.getUint16(at+32,true);
  if(!/\.(txt|json)$/i.test(nm)||/(^|\/)(__MACOSX\/|\._)/.test(nm)||loc+30>n)continue;
  const start=loc+30+b.getUint16(loc+26,true)+b.getUint16(loc+28,true);let s='';
  if(start+size<=n&&size<BIG){const raw=new Blob([new Uint8Array(b.buffer,start,size)]);if(how===0)s=await raw.text();else if(how===8){const r=raw.stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader(),d=new TextDecoder;let got=0;try{for(;;){const {done,value}=await r.read();if(done)break;got+=value.length;if(got>BIG){r.cancel();s='';break}s+=d.decode(value,{stream:true})}}catch{s=''}}}
  out.push({name:nm.split('/').pop(),text:s})}
 return out}
/** Take these files in. Each one is looked at by record.js, which never trusts what is in it. */
async function take(list){
 const fresh=[];say(T('Reading the files.'));
 for(const f of list.slice(0,1000)){
  try{if(/\.zip$/i.test(f.name)){const inside=await unzip(f);if(!inside.length)fresh.push({file:f.name,ok:false,why:T('There is no record in this zip file.')});for(const x of inside)fresh.push({file:x.name,...R.read(x.text)})}
  else if(f.size>BIG)fresh.push({file:f.name,ok:false,why:T('This file is too big to be a record.')});
  else fresh.push({file:f.name,...R.read(await f.text())})}catch{fresh.push({file:f.name,ok:false,why:/\.zip$/i.test(f.name)?T('This zip file could not be read. Unzip it first, then drop what was in it.'):T('This file could not be read.')})}}
 add(fresh)}
function add(fresh,made=false){
 let again=0;for(const f of fresh){if(f.why)f.why=T(f.why);const twin=files.find(g=>g.ok&&f.ok&&g.saved===f.saved&&g.who.name===f.who.name&&g.tries.length===f.tries.length&&g.changed===f.changed);twin?again++:files.push(Object.assign(f,{no:++no,made}))}
 cache=null;who=null;deep=false;tidyUrl();drawClass();const bad=fresh.filter(f=>!f.ok).length,ok=fresh.length-bad;
 say([ok?plural(ok,'1 record read.','{n} records read.'):'',again?plural(again,'1 was here already.','{n} were here already.'):'',bad?plural(bad,'1 file could not be read. It is listed below.','{n} files could not be read. They are listed below.'):''].filter(Boolean).join(' '));if(ok)part('class').scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'})}

/* ---------- one student from one or more files ---------- */
const low=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim().replace(/\s+/g,' '),ids=l=>l.filter(t=>!t.old).map(t=>t.id);
/** Good files first, the newest of them on top. A file that was changed by hand adds nothing when a good one of the same student is here. */
function people(){
 if(cache)return cache;const out=[];
 for(const f of files.filter(f=>f.ok).sort((a,b)=>!!a.changed-!!b.changed||b.saved-a.saved)){
  const key=low(f.who.name),mine=new Set(ids(f.tries)),p=out.find(p=>(p.key===key||!key||!p.key)&&(p.ids.some(i=>mine.has(i))||key&&p.key===key&&together.has(key)));
  if(!p){out.push({key,name:f.who.name||f.file.replace(/\.(txt|json)$/i,''),noname:!f.who.name,class:f.who.class,saved:f.saved,changed:!!f.changed,from:[f],out:[],ids:[...mine]});continue}
  if(f.changed&&!p.changed){p.out.push(f);continue}
  if(!p.key&&key){p.key=key;p.name=f.who.name;p.noname=false}p.class=p.class||f.who.class;p.from.push(f);p.ids.push(...mine)}
 for(const p of out){p.tries=p.from.length>1?R.blend(p.from.map(f=>f.tries)):p.from[0].tries;p.ids=ids(p.tries);p.files=p.from.length;p.no=Math.min(...p.from.map(f=>f.no))}
 const by=new Map;out.forEach((p,i)=>{for(const t of p.ids)by.has(t)?by.get(t).add(i):by.set(t,new Set([i]))});
 out.forEach((p,i)=>{const n=new Map;for(const t of p.ids)for(const j of by.get(t))if(j!==i)n.set(j,(n.get(j)||0)+1);p.shared=[...n].map(([j,k])=>({name:out[j].name,n:k}));p.twin=!!p.key&&out.some((q,j)=>j!==i&&q.key===p.key)});
 const ps=out.map(study),dones=ps.map(p=>p.done).sort((a,b)=>a-b),mid=dones[Math.floor(dones.length/2)]||0;for(const p of ps)p.need=need(p,mid);
 return cache=ps.sort((a,b)=>a.name.localeCompare(b.name))}
const person=n=>people().find(p=>[...p.from,...p.out].some(f=>f.no===n)),listed=(l,n=2)=>l.slice(0,n).join('; ')+(l.length>n?'; '+T('and {n} more',{n:l.length-n}):'');
/** An address without its step: skills that one lesson fixes are one spot. */
const page=h=>h.startsWith('course/')?h.split('#')[0]:h;
/** A weak exam topic by itself says which section it is in: two sections have one called Safety. */
const called=s=>s.id.startsWith('topic:')?T('{topic}, {section}',{topic:s.name,section:s.strand}):s.name;
/** What the teacher needs to know about one student, each thing said once. */
function study(p){
 const st=M.list.map(k=>Y.list.state(k,p.tries,M.due)),is=x=>st.filter(s=>s.state===x),todo=is('todo'),half=is('started'),bad=st.filter(Y.list.low),failed=bad.filter(s=>s.short.length),poor=bad.filter(s=>!s.short.length),skills=Y.skills(p.tries),weak=skills.filter(s=>s.level==='weak'),f=P.facts(p.tries),last=Math.max(0,...p.tries.map(Y.when)),why=[],spots=new Map;
 const said=new Set(poor.map(s=>page(s.thing.h)));for(const s of weak){const k=s.learn?page(s.learn.h):s.id;if(!said.has(k))spots.has(k)?spots.get(k).push(s):spots.set(k,[s])}
 if(todo.length)why.push(todo.length===st.length?T('Has not started the list'):plural(todo.length,'1 thing not started','{n} things not started'));if(half.length)why.push(plural(half.length,'1 thing half done','{n} things half done'));
 for(const s of failed)why.push(T('Did not pass on the mock exam: {x}',{x:s.short.map(x=>T('{part} {r} of {n}',{part:x.name,r:x.right,n:x.of})).join(', ')}));
 if(poor.length)why.push(T('Low scores: {x}',{x:listed(poor.map(s=>`${name(s.key)} ${s.score}%`))}));
 const weakOn=[...spots.values()].map(l=>l.length>1?T('{t} ({n} skills)',{t:l[0].learn.t,n:l.length}):T('{t} ({r} of {n})',{t:called(l[0]),r:l[0].right,n:l[0].seen})).map(x=>x.replace(/ (?=[^(]*\)$)/g,'\u00a0'));if(weakOn.length)why.push(T('Weak on: {x}',{x:listed(weakOn)}));
 const slow=!st.length&&f.all>9&&f.share<60;if(slow)why.push(T('{p}% right the first time',{p:f.share}));
 return{...p,st,done:is('done').length,late:st.filter(s=>s.late).length,skills,weak,f,last,why,todo:todo.length,half:half.length,bad:bad.reduce((a,s)=>a+(s.short.length||s.score<60?1:.5),0),spots:spots.size,slow}}
/** How much a student needs the teacher. Before the due date only the work behind the middle of the class counts, after it everything that is missing. Then what went badly (a 65 half as much as a 40), and what is weak. Somebody whose finished work mostly went badly needs help at any time. From 3 up it is time to talk. */
const need=(p,mid)=>Math.min(4,M.due&&Date.now()>Y.list.due(M.due)?p.todo+p.half/2:Math.max(0,mid-p.done))+Math.min(3,p.bad)+Math.min(2,p.spots/2)+(p.slow||p.bad>=1&&p.st.filter(Y.list.low).length*2>p.done?3:0),HELP=3;
/** Skills the class has trouble with, under the lesson that fixes them. One student alone is not the class, unless there is nothing else to say. */
function trouble(ps){
 const m=new Map;for(const p of ps)for(const s of p.skills){const x=m.get(s.id)||{id:s.id,name:called(s),learn:s.learn,weak:0,tried:0,right:0,seen:0,who:[]};x.tried++;x.right+=s.right;x.seen+=s.seen;if(s.level==='weak'){x.weak++;x.who.push(p.name)}m.set(s.id,x)}
 const l=[...m.values()].filter(x=>x.weak).sort((a,b)=>b.weak-a.weak||b.weak/b.tried-a.weak/a.tried||a.right/a.seen-b.right/b.seen),many=l.filter(x=>x.weak>1&&x.weak/ps.length>=.1),top=many.length?many.slice(0,9):l.slice(0,3),by=new Map;
 for(const x of top){const k=x.learn?page(x.learn.h):x.id;if(!by.has(k))by.set(k,{t:x.learn?.t||x.name,h:x.learn?k:'',key:Object.keys(C).find(c=>C[c].h===k&&!C[c].r)||'',list:[]});by.get(k).list.push(x)}
 return[...by.values()]}
/** The whole class by area, and in it skill by skill: who stands where. An area nobody has tried is on the list too, so a teacher sees what is left to teach. */
function areas(ps){
 const n=ps.length,m=new Map;for(const p of ps)for(const s of p.skills){const x=m.get(s.id)||{id:s.id,name:s.name,strand:s.strand,learn:s.learn,right:0,seen:0,strong:[],fair:[],weak:[]};x[s.level].push(p.name);x.right+=s.right;x.seen+=s.seen;m.set(s.id,x)}
 const bar=(l,all)=>{const [strong,fair,weak]=['strong','fair','weak'].map(k=>l.reduce((a,x)=>a+x[k].length,0));return{strong,fair,weak,all:n*all,list:{length:strong+fair+weak}}};
 return Y.strands([...m.values()],true).map(a=>({name:a.name,rest:a.rest,bar:bar(a.list,Math.max(a.all,a.list.length)),list:a.list.map(x=>({...x,bar:bar([x],1)})).sort((a,b)=>b.weak.length-a.weak.length||a.strong.length-b.strong.length)}))}
const words=s=>low(s.includes(',')?s.split(',').reverse().join(' '):s).split(' ').filter(Boolean);
/** Names on the teacher's own list that no file belongs to. "Reyes, Ana" and "Ana M. Reyes" are the same person here. */
const missing=ps=>{const got=ps.map(p=>words(p.name));return roster.split(/\n+/).map(s=>s.replace(/^[\s\d.)-]+/,'').trim()).filter(Boolean).filter(s=>{const w=words(s);return!got.some(g=>{const [a,b]=w.length<g.length?[w,g]:[g,w];return a.every(x=>b.includes(x))})})};

/* ---------- what the class looks like ---------- */
const SAY={strong:'Done',weak:'Under 70%, or a section not passed',fair:'Started, or only the written questions',none:'Not started'},SEC=['core','type1','type2','type3'],pc=v=>v===null||v===undefined?'':v+'%',best=(p,s)=>p.f.exam.best[s];
/** One thing one student did. The number on the left shows only on a phone, where the heads of the table are a list of numbers. */
const cell=(s,i)=>{const small=[s.short.length?T('not {x}',{x:s.short.map(p=>p.name).join(', ')}):'',s.by==='check'?T('questions'):'',s.late?T('late'):''].filter(Boolean);
 return`<td class="c ${s.state}" data-l="${i+1}">${P.mk(Y.list.mark(s))}<span class="sr">${esc(Y.list.say(s))}</span><span aria-hidden="true">${s.state==='done'&&s.score!==null?s.score+'<small>%</small>':''}${small.length?` <small class="nb${s.late||s.short.length?' late':''}">${esc(small.join(', '))}</small>`:''}</span></td>`};
const SORT={need:(a,b)=>b.need-a.need,name:()=>0,done:(a,b)=>b.done-a.done||(b.f.share||0)-(a.f.share||0)};
const room=ps=>M.class||ps.find(p=>p.class)?.class||T('Your class');
/** Files the teacher should look at: what could not be read, what was changed, and who may have shared a computer. */
function odd(ps){
 const li=(who,say,...x)=>`<li><b>${esc(who)}</b> ${say}${x.join('')}</li>`,gone=f=>` <button type="button" class="link" data-gone="${f.no}">${T('Remove it')}<span class="sr">: ${esc(f.file)}</span></button>`;
 return[...files.filter(f=>!f.ok).map(f=>li(f.file,esc(f.why),gone(f))),...ps.flatMap(p=>[
  p.changed?li(p.name,T('This file was changed or damaged after it was saved. Ask the student for a new one.'),...p.from.filter(f=>f.changed).map(gone)):'',
  p.out.length?li(p.name,plural(p.out.length,'One file was changed or damaged after it was saved. It is left out, because a good one is here too.','{n} files were changed or damaged after they were saved. They are left out, because a good one is here too.'),...p.out.map(gone)):'',
  p.noname?li(p.name,T('There is no name in this file, so this is the name of the file.')):'',
  p.shared.length?li(p.name,T('{n} of these tries are also in the file of {x}. They may have used one computer.',{n:p.shared[0].n,x:esc(p.shared.map(s=>s.name).join(', '))})):'',
  p.twin&&ps.find(q=>q.key===p.key)===p?li(p.name,T('Two files have this name and no work in common.'),` <button type="button" class="link" data-join="${esc(p.key)}">${T('It is one student, put them together')}</button>`):'']).filter(Boolean)]}
/** Links go to a new tab, because leaving this page loses the files. */
const blank=box=>{for(const a of $$('a[href]',box))if(!a.getAttribute('href').startsWith('#')){a.target='_blank';a.rel='noopener'}};
function drawClass(){
 const box=part('class');window.Class={people,files};if(!files.length){box.innerHTML='';return}
 const ps=people(),p=who!==null&&person(who);if(p)return drawOne(ps,p);who=null;
 const open=new Set($$('details[data-k][open]',box).map(d=>d.dataset.k)),n=ps.length,L=M.list.length,full=ps.filter(p=>L&&p.done===L).length,all=ps.reduce((a,p)=>a+p.f.all,0),right=ps.reduce((a,p)=>a+p.f.right,0),weak=trouble(ps),worst=[...ps].sort(SORT.need),help=worst.filter(p=>p.need>=HELP),near=worst.filter(p=>p.need>0&&p.need<HELP).slice(0,Math.max(0,3-help.length)),shown=help.length?more?help:help.slice(0,8):near,rows=[...ps].sort(SORT[sort]),miss=missing(ps),look=odd(ps);
 const tile=(k,v,s,a)=>`<li><p class="k">${k}</p><p class="v">${v}</p>${a===undefined?'':`<span class="rb" aria-hidden="true" style="--a:${a}%"><i></i></span>`}<p class="s">${s}</p></li>`,pick=p=>`<button type="button" class="link nm" data-who="${p.no}">${esc(p.name)}</button>`,names=l=>l.length<4?l.join(', '):T('{a} and {n} more',{a:l.slice(0,3).join(', '),n:l.length-3});
 const one=p=>`<li>${pick(p)}${(p.why.length?p.why:[T('A little behind the class')]).map(w=>`<p>${esc(w)}</p>`).join('')}</li>`;
 const pool=[plan.list.length?plan:null,...given].filter(Boolean),lists=pool.length>1||!pool.includes(M)&&pool.length?`<label class="by">${T('Check them against')} <select data-in="by">${[...pool,...(pool.includes(M)?[]:[M])].map((l,i)=>`<option value="${i}"${l===M?' selected':''}>${l.list.length?esc((l===plan?plan.next?T('Next list'):T('The list above'):T('Before'))+': '+label(l)):T('No list')}</option>`).join('')}</select></label>`:'';
 box.innerHTML=!n?`<div class="clsBar"><h3 tabindex="-1">${T('Your class')}</h3></div>${look.length?`<div class="odd"><h3>${P.mk('weak')}${T('Look at these')}</h3><ul>${look.join('')}</ul></div>`:''}`:`<div class="clsBar"><div><h3 tabindex="-1">${esc(room(ps))}</h3>${lists}</div><p class="acts"><button type="button" class="button quiet" data-do="csv">${T('Save a spreadsheet')}</button><button type="button" class="button quiet" data-do="summary">${T('Print a class report')}</button><button type="button" class="button quiet" data-do="reports">${T('Print every report')}</button><button type="button" class="link" data-do="forget">${T('Take the files off this page')}</button></p></div>
 <ul class="recTop">${tile(T('Students'),n,miss.length?plural(miss.length,'1 on your roster has not handed in a file','{n} on your roster have not handed in a file'):plural(files.filter(f=>f.ok).length,'From 1 file','From {n} files'))}${L?tile(T('Finished the whole list'),`${full} <small>${T('of {n}',{n})}</small>`,M.due?T('Due {d}',{d:long(Y.list.due(M.due))}):T('No due date'),Y.pct(full,n)):tile(T('Lessons finished'),Math.round(ps.reduce((a,p)=>a+p.f.l.done.length,0)/n*10)/10,T('A student, on average'))}${tile(T('Right the first time'),all?`${Y.pct(right,all)}<small>%</small>`:'0',plural(all,'1 answer from the class','{n} answers from the class'),all?Y.pct(right,all):undefined)}${!help.length&&near.length?tile(T('Could use a look'),near.length,T('See who, and why, below')):tile(T('Need your help'),help.length,help.length?help.length>8?T('The first 8, and why, are below'):T('See who, and why, below'):T('Nobody is far behind'))}</ul>
 ${look.length?`<div class="odd"><h3>${P.mk('weak')}${T('Look at these')}</h3><ul>${look.join('')}</ul></div>`:''}
 <div class="recTwo"><section><h2>${T('Who needs you first')}</h2>${!help.length&&near.length?`<p class="fine">${near.length>1?T('Nobody is far behind. These could use a look.'):T('Nobody is far behind. This one could use a look.')}</p>`:''}${shown.length?`<ol class="need">${shown.map(one).join('')}</ol>${help.length>8&&!more?`<button type="button" class="link" data-do="more">${T('Show {n} more',{n:help.length-8})}</button>`:''}${help.length&&near.length?`<p class="fine">${near.length>1?T('These could use a look too.'):T('This one could use a look too.')}</p><ol class="need too">${near.map(one).join('')}</ol>`:''}`:`<p class="fine">${L&&full===n?T('Nobody. Everyone did the whole list, and no skill needs work.'):T('Nobody stands out. No skill needs work in what they handed in.')}</p>`}</section>
 <section><h2>${T('What the class is weak on')}</h2>${weak.length?`<p class="fine">${T('How many of your {n} students still need work on it, under the lesson that teaches it.',{n})}</p><ul class="trouble">${weak.map(g=>`<li><p class="nm">${g.h?`<a href="${esc(g.h)}">${esc(g.t)}</a>`:esc(g.t)}${g.key?`<button type="button" class="link" data-put="${esc(g.key)}">${plan!==M&&plan.list.includes(g.key)?T('On your next list. Take it off'):T('Put it on your next list')}</button>`:''}</p>${g.list.map(w=>`<p class="s">${w.name===g.t?g.list.length>1?T('The questions in the lesson itself'):'':esc(w.name)}</p><span class="wb" aria-hidden="true"><i style="width:${100*w.weak/n}%"></i></span><p class="s">${T('{k} of {n}: {x}',{k:w.weak,n,x:esc(names(w.who))})}</p>`).join('')}</li>`).join('')}</ul>`:`<p class="fine">${T('No skill needs work yet. This fills in as students answer more questions.')}</p>`}</section></div>
 <section><h2>${T('Every student')}</h2><div class="clsTools"><label>${T('Sort by')} <select data-in="sort">${[['need',T('Who needs help first')],['name',T('Name')],['done',T('Most done')]].map(([k,t])=>`<option value="${k}"${k===sort?' selected':''}>${t}</option>`).join('')}</select></label>${L?`<p class="key">${Object.keys(SAY).map(k=>`<span>${P.mk(k)}${T(SAY[k])}</span>`).join('')}</p>`:''}</div>
 <ol class="heads" aria-hidden="true">${(L?M.list.map(k=>esc(name(k))):SEC.map(s=>T('Mock exam: {s}',{s:esc(Y.secName(s))}))).map(t=>`<li>${t}</li>`).join('')}</ol>
 <div class="wide clsBox${n>12?' tall':''}" tabindex="0" role="region" aria-label="${T('Every student')}"><table class="recT clsT"><thead><tr><th scope="col">${T('Name')}</th>${L?`<th scope="col">${T('Done')}</th>${M.list.map(k=>`<th scope="col" class="c" title="${esc(name(k))}">${esc(head(k))}</th>`).join('')}`:`<th scope="col">${T('Lessons')}</th>${SEC.map(s=>`<th scope="col" class="c">${T('Mock: {t}',{t:esc(Y.secName(s))})}</th>`).join('')}`}<th scope="col" class="r">${T('Right the first time')}</th><th scope="col">${T('Time')}</th><th scope="col">${T('Last work')}</th></tr></thead><tbody>${rows.map(p=>`<tr><th scope="row">${pick(p)}${p.changed?P.mk('weak'):''}</th>${L?`<td class="d"><b>${p.done}</b> ${T('of {n}',{n:L})}</td>${p.st.map(cell).join('')}`:`<td class="d"><b>${p.f.l.done.length}</b> ${T('of {n}',{n:p.f.l.all.length})}</td>${SEC.map((s,i)=>{const b=best(p,s);return`<td class="c${b?'':' no'}" data-l="${i+1}">${b?`${P.mk(b.pass?'strong':'weak')}${b.right}/${b.of}`:''}</td>`}).join('')}`}<td class="x" data-l="${T('right first')}">${pc(p.f.share)}</td><td class="x">${span(p.f.used)}</td><td class="x">${p.last?esc(day(p.last)):''}</td></tr>`).join('')}</tbody></table></div>
 <details class="ros" data-k="ros"${roster?' open':''}><summary>${T('Who has not handed in a file?')}</summary><label>${T('Paste your class roster, one name on a line. It stays on this page only.')}<textarea rows="5" data-in="roster">${esc(roster)}</textarea></label><p class="miss" role="status">${missSay(ps)}</p></details></section>
 <section class="recKnow"><h2>${T('What the class knows')}</h2><p class="fine">${T('Each bar is all of your {n} students on every skill in that area. Open one to see who needs work on what.',{n})}</p><p class="key">${P.rank(['strong','fair','weak','none'])}</p>
 <div class="strands">${areas(ps).map(a=>`<details data-k="a:${esc(a.name)}"><summary><b>${esc(a.name)}</b>${P.split(a.bar)}<span class="s">${a.list.length?T('{p}% strong',{p:Y.pct(a.bar.strong,a.bar.all)}):T('Nobody tried it yet')}</span></summary><ul class="bySkill">${a.list.map(x=>`<li><p class="nm">${esc(called(x))}</p>${P.split(x.bar)}<div class="s"><p>${[x.strong.length?T('{n} strong',{n:x.strong.length}):'',x.fair.length?T('{n} getting there',{n:x.fair.length}):'',x.weak.length?plural(x.weak.length,'1 needs work','{n} need work')+': '+esc(names(x.weak)):''].filter(Boolean).join(', ')}</p>${x.learn?`<p>${P.go(x.learn,'',T('Lesson: {t}',{t:x.learn.t}))}</p>`:''}</div></li>`).join('')}${a.rest.length?`<li class="rest"><p class="nm">${a.list.length?T('Nobody tried these yet'):T('What is in it')}</p><p class="s">${a.rest.map(id=>esc(Y.about(id).name)).join('. ')}.</p></li>`:''}</ul></details>`).join('')}</div></section>`;for(const d of $$('details[data-k]',box))if(open.has(d.dataset.k))d.open=true;blank(box)}
const missSay=ps=>{if(!roster.trim())return'';const m=missing(ps);return m.length?`<b>${plural(m.length,'1 missing:','{n} missing:')}</b> ${m.map(esc).join(', ')}`:T('Everyone on your roster handed in a file.')};
function drawOne(ps,p){
 const i=ps.indexOf(p),step=(j,t)=>ps[j]?`<button type="button" class="link" data-who="${ps[j].no}">${t}: ${esc(ps[j].name)}</button>`:'';
 part('class').innerHTML=`<div class="one"><p class="acts"><button type="button" class="button quiet" data-who="">${T('Back to the class')}</button><button type="button" class="button quiet" data-do="report">${T('Print this report')}</button>${step(i-1,T('Before'))}${step(i+1,T('Next'))}</p>
 <h2 tabindex="-1">${esc(p.name)}</h2><p class="recSay">${[p.class?esc(p.class):'',p.saved?T('File saved {d}',{d:esc(long(p.saved))}):'',p.last?T('Last work {d}',{d:esc(day(p.last))}):''].filter(Boolean).join('. ')}</p>
 ${p.changed?`<p class="recWarn">${P.mk('weak')}${T('This file was changed or damaged after it was saved. Ask the student for a new one.')}</p>`:''}
 ${p.st.length?`<ul class="oneList">${p.st.map(s=>`<li>${P.mk(Y.list.mark(s))}<span>${esc(name(s.key))}</span><small>${esc([Y.list.say(s),s.first!==null&&s.score>s.first&&!s.parts.length?T('first try {p}%',{p:s.first}):'',s.when?day(s.when):''].filter(Boolean).join(', '))}</small></li>`).join('')}</ul>`:''}
 ${P.view(p.tries,{they:true,work:p.st})}</div>`;blank(part('class'))}

/* ---------- where we are: the class, or one student ---------- */
const asked=()=>Number(/^#student=(\d{1,6})$/.exec(location.hash)?.[1])||0,tidyUrl=()=>{if(location.hash.startsWith('#student'))history.replaceState(null,'',location.pathname+location.search)};let deep=false;
/** The next student takes the place of this one, so Back always goes to the class. */
function show(n){if(who!==null)location.replace('#student='+n);else{deep=true;location.hash='student='+n}}
function home(){if(deep){deep=false;history.back()}else{tidyUrl();route()}}
function route(){
 const was=who,p=files.length&&asked()?person(asked()):null;who=p?p.no:null;if(!p){deep=false;tidyUrl()}if(who===was)return;drawClass();
 const h=who!==null?$('.one h2'):$(`.clsT [data-who="${was}"]`)||$('.clsBar h3');h?.focus({preventScroll:true});(who===null?h:part('class'))?.scrollIntoView({block:who===null?'center':'start'})}
addEventListener('hashchange',()=>shown()||route());
/** A link straight to the made-up class (the five-minute tour and the page for schools use it). */
function shown(){if(location.hash!=='#sample')return false;history.replaceState(null,'',location.pathname+location.search);if(!files.length)DO.sample();return true}

/* ---------- out again: a spreadsheet and paper ---------- */
const sheetName=x=>`frostline-${P.slug(M.class||'class')}-${x?x+'-':''}${P.today()}.csv`,iso=ms=>{if(!ms)return'';const d=new Date(ms);return`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`};
/** One row for each student. Scores are plain numbers, so a teacher can average them. What a number cannot say has a column of its own. */
function csv(){
 const ps=people(),L=M.list.length,top=[T('Name'),T('Class'),...L?[T('Done'),T('On the list'),T('Late')]:[],...M.list.map(k=>name(k)+' (%)'),...L?[T('Mock exam sections not passed'),T('Only the written questions')]:[],T('Lessons finished'),T('Questions answered'),T('Right the first time (%)'),...SEC.map(s=>T('Best mock exam, {s} (of 25)',{s:Y.secName(s)})),T('Minutes'),T('Last work'),T('Needs work on'),T('File')];
 return Y.csv([top,...ps.map(p=>[p.name,p.class,...L?[p.done,p.st.length,p.late]:[],...p.st.map(s=>s.state==='done'?s.score??T('done'):s.state==='started'?T('started'):''),...L?[[...new Set(p.st.flatMap(s=>s.short.map(x=>x.name)))].join('; '),p.st.filter(s=>s.by==='check').map(s=>name(s.key)).join('; ')]:[],p.f.l.done.length,p.f.all,p.f.share??'',...SEC.map(s=>{const b=best(p,s);return b?Math.round(b.right/b.of*25):''}),Math.round(p.f.used/60),iso(p.last),p.weak.slice(0,5).map(s=>s.name).join('; '),p.changed?T('changed or damaged'):T('ok')])])}
/** One row for each try, for a teacher who wants to see all of it. */
const every=()=>Y.csv([[T('Name'),T('Class'),T('Part of the site'),T('What'),T('Date'),T('Score (%)'),T('Right the first time'),T('Questions'),T('Minutes'),T('Finished')],...people().flatMap(p=>p.tries.map(t=>{const x=Y.thing(t.kind,t.ref,t.title);return[p.name,p.class,T(x.g),x.t,iso(Y.when(t)),t.score??'',t.done?t.right:'',t.done||'',Math.round(t.used/60),t.part?T('practice'):t.end&&!t.left?T('yes'):T('no')]}))]);
/** One row for each skill, with the outside topics it belongs to, for a teacher who plans and for a school that reviews its program. A skill nobody tried is in it too. */
const outside=()=>Object.entries(window.Standards||{});
function bySkill(){
 const ps=people(),n=ps.length,on=id=>window.Skills?.[id]?.maps||{},order=Object.keys(window.Skills||{}),at=x=>{const i=order.indexOf(x.id);return i<0?1e9:i};
 return Y.csv([[T('Area'),T('Skill'),T('Students strong'),T('Getting there'),T('Need work'),T('Not tried'),T('Right the first time (%)'),T('Lesson'),...outside().map(([,s])=>s.title)],
  ...areas(ps).flatMap(a=>[...a.list,...a.rest.map(id=>({...Y.about(id),id,strong:[],fair:[],weak:[],right:0,seen:0}))].sort((p,q)=>at(p)-at(q)).map(x=>[a.name,called(x),x.strong.length,x.fair.length,x.weak.length,n-x.strong.length-x.fair.length-x.weak.length,x.seen?Y.pct(x.right,x.seen):'',x.learn?.t||'',...outside().map(([k,s])=>(on(x.id)[k]||[]).map(i=>s.items[i]||i).join('; '))]))])}
const logo='<p class="mark"><svg viewBox="0 0 64 64" width="26" height="26" aria-hidden="true"><path fill="none" stroke="#00606f" stroke-width="5" stroke-linecap="round" d="M32 6v52M9.500 19l45 26M9.500 45l45-26"/></svg>Frostline</p>';
function summary(){
 const ps=people(),L=M.list.length,weak=trouble(ps),help=[...ps].sort(SORT.need).filter(p=>p.need>=HELP),first=[...ps].sort(SORT.need).filter(p=>p.need>0).slice(0,Math.min(8,Math.max(3,help.length))),miss=missing(ps),wide=L>14,few=L>0&&L<4;   // a short list has its names over the columns, a long one has numbers
 const num=(p,f)=>p.st.map((s,i)=>f(s)?i+1:0).filter(Boolean).join(', '),mark=s=>s.short.length?'†':s.by==='check'?'‡':'',val=s=>s.state==='done'?(s.score===null?T('done'):s.score)+mark(s)+(s.late?' '+T('late'):''):s.state==='started'?T('part'):'–',bad=(on,v)=>`<td${on?' class="low"':''}>${v}</td>`,mean=l=>l.length?Math.round(l.reduce((a,x)=>a+x,0)/l.length):'',all=ps.reduce((a,p)=>a+p.f.all,0),right=ps.reduce((a,p)=>a+p.f.right,0),know=areas(ps).filter(a=>a.list.length),any=f=>ps.some(p=>p.st.some(f));
 return`<article class="paper room${ps.length>18?' many':''}" data-foot="${esc(room(ps))}. ${T('Practice records, not certificates')}"><header>${logo}<p class="kind">${T('Class report')}</p></header><h1>${esc(room(ps))}</h1><dl class="who"><div><dt>${T('Students')}</dt><dd>${ps.length}</dd></div>${M.due?`<div><dt>${T('Due')}</dt><dd>${esc(long(Y.list.due(M.due)))}</dd></div>`:''}${L?`<div><dt>${T('Finished the whole list')}</dt><dd>${T('{k} of {n}',{k:ps.filter(p=>p.done===L).length,n:ps.length})}</dd></div>`:''}<div><dt>${T('Printed')}</dt><dd>${esc(long(Date.now()))}</dd></div></dl>
 <section><h2>${T('Every student')}</h2><table class="mini${few?' few':''}"><thead><tr><th scope="col">${T('Name')}</th>${L?`<th scope="col">${T('Done')}</th>${wide?`<th scope="col">${T('Not done')}</th><th scope="col">${T('Went badly')}</th>`:M.list.map((k,i)=>`<th scope="col">${few?esc(name(k)):i+1}</th>`).join('')}`:`<th scope="col">${T('Lessons')}</th>${SEC.map(s=>`<th scope="col">${T('Mock: {t}',{t:esc(Y.secName(s))})}</th>`).join('')}`}<th scope="col">${T('Right first time')}</th><th scope="col">${T('Time')}</th></tr></thead><tbody>${ps.map(p=>`<tr><th scope="row">${esc(p.name)}${p.changed?' *':''}</th>${L?`<td>${p.done}</td>${wide?`<td class="nums">${num(p,s=>s.state!=='done')}</td><td class="nums">${num(p,Y.list.low)}</td>`:p.st.map(s=>bad(Y.list.low(s),val(s))).join('')}`:`<td>${p.f.l.done.length}</td>${SEC.map(s=>{const b=best(p,s);return bad(b&&!b.pass,b?`${b.right}/${b.of}${b.pass?'':'†'}`:'–')}).join('')}`}<td>${pc(p.f.share)}</td><td>${span(p.f.used)}</td></tr>`).join('')}${ps.length>1?`<tr class="avg"><th scope="row">${T('Class average')}</th>${L?`<td>${Math.round(ps.reduce((a,p)=>a+p.done,0)/ps.length*10)/10}</td>${wide?'<td></td><td></td>':M.list.map((k,i)=>`<td>${mean(ps.map(p=>p.st[i].score).filter(v=>v!==null))}</td>`).join('')}`:`<td>${Math.round(ps.reduce((a,p)=>a+p.f.l.done.length,0)/ps.length*10)/10}</td>${SEC.map(s=>{const l=ps.map(p=>best(p,s)).filter(Boolean);return`<td>${l.length?mean(l.map(b=>Y.pct(b.right,b.of)))+'%':''}</td>`}).join('')}`}<td>${all?Y.pct(right,all)+'%':''}</td><td>${span(ps.reduce((a,p)=>a+p.f.used,0)/ps.length)}</td></tr>`:''}</tbody></table>
 ${L?`<p class="s">${few?'':M.list.map((k,i)=>`<b>${i+1}</b>&nbsp;${esc(name(k))}`).join('. ')+'. '}${wide?'':T('Scores are the best try, in percent. Shaded: under 70, or a section of the mock exam not passed.')}</p>`:''}${(L?any(s=>s.short.length):ps.some(p=>SEC.some(s=>best(p,s)&&!best(p,s).pass)))?`<p class="s">† ${T('A section of the mock exam was not passed.')}</p>`:''}${any(s=>s.by==='check')?`<p class="s">‡ ${T('Only the written questions of the lesson, not its steps.')}</p>`:''}${ps.some(p=>p.changed)?`<p class="s">* ${T('This file was changed or damaged after it was saved.')}</p>`:''}${miss.length?`<p class="s">${T('No file from: {x}',{x:esc(miss.join(', '))})}</p>`:''}</section>
 ${first.length?`<section class="nx"><h2>${T('Who needs you first')}</h2><table><tbody>${first.map(p=>`<tr><th scope="row">${esc(p.name)}</th><td>${esc(p.why.join('. '))}.</td></tr>`).join('')}</tbody></table>${help.length>first.length?`<p class="s">${T('And {n} more.',{n:help.length-first.length})}</p>`:''}</section>`:''}
 ${weak.length?`<section class="wk"><h2>${T('What the class is weak on')}</h2><table><thead><tr><th scope="col">${T('Lesson that teaches it')}</th><th scope="col">${T('Skill')}</th><th scope="col">${T('Need work')}</th></tr></thead>${weak.map(g=>`<tbody>${g.list.map((w,i)=>`<tr>${i?'':`<th scope="row" rowspan="${g.list.length}">${esc(g.t)}</th>`}<td>${w.name!==g.t?esc(w.name):T('The questions in the lesson itself')}</td><td>${T('{k} of {n}',{k:w.weak,n:ps.length})}</td></tr>`).join('')}</tbody>`).join('')}</table></section>`:''}
 ${know.length?`<section class="kn"><h2>${T('What the class knows')}</h2><table class="sk"><thead><tr><th scope="col">${T('Area')}</th><th scope="col"><span class="sr">${T('Share')}</span></th>${['strong','fair','weak'].map(k=>`<th scope="col">${P.rank([k])}</th>`).join('')}<th scope="col">${T('Not tried yet')}</th></tr></thead><tbody>${know.map(a=>`<tr><th scope="row">${esc(a.name)}</th><td>${P.split(a.bar)}</td>${['strong','fair','weak'].map(k=>`<td>${Y.pct(a.bar[k],a.bar.all)}%</td>`).join('')}<td>${Math.max(0,100-['strong','fair','weak'].reduce((s,k)=>s+Y.pct(a.bar[k],a.bar.all),0))}%</td></tr>`).join('')}</tbody></table><p class="s">${T('Each row is all {n} students on every skill in that area.',{n:ps.length})}</p></section>`:''}
 <dl class="sign"><div><dt>${T('Instructor')}</dt><dd></dd></div><div><dt>${T('Date')}</dt><dd></dd></div></dl>
 <footer><p><b>${T('These are records of practice. They are not certificates.')}</b> ${T('The students’ own browsers kept these scores, and nobody watched the work.')}</p>${BY()}</footer></article>`}
/** Whose work this is, at the foot of every sheet. */
const BY=()=>`<p>${T('Frostline 608 by Jarret A. Orcutt. Free HVAC/R training:')} jarretaorcutt.github.io/frostline608</p>`;
/** Where the site is, short enough to type. The code only helps somebody with a camera. */
const site=()=>link().replace(/^https?:\/\//,'').replace(/\/?report\.html.*$/,'');
function handout(){
 return`<article class="paper hand" data-foot="${esc(plan.class)}"><header>${logo}<p class="kind">${T('Your work')}</p></header><h1>${esc(plan.class||T('Your list'))}</h1>${plan.due?`<p class="due">${T('Due {d}',{d:esc(new Date(Y.list.due(plan.due)).toLocaleDateString(document.documentElement.lang||'en-US',{weekday:'long',month:'long',day:'numeric',year:'numeric'}))})}</p>`:''}
 <div class="two"><ol>${plan.list.map(k=>`<li><i></i><span>${esc(name(k))}</span><small>${C[k].m?T('{m} min',{m:C[k].m}):''}</small></li>`).join('')}</ol><div>${code()}<p>${T('Scan this with the device you will do the work on, or open the link your teacher sent. It shows this list and what you have done.')}</p><p>${T('No camera and no link? Go to {site}, press Find, and type a name from this list.',{site:`<b>${esc(site())}</b>`})}</p></div></div>
 <section><h2>${T('How to do it')}</h2><ol class="st"><li>${T('Use the same browser on the same device each time. Your scores are kept there. You do not need an account.')}</li><li>${T('Do the work in any order. You can stop and go on later. Your record shows your first try and your best one.')}</li><li>${T('When you are done, open the list again and press Save my file to hand in. Give that file to your teacher.')}</li></ol></section><footer>${BY()}</footer></article>`}

/* ---------- buttons ---------- */
const pick=document.createElement('input');pick.type='file';pick.multiple=true;pick.accept='.txt,.json,.zip,text/plain,application/json,application/zip';pick.hidden=true;host.append(pick);pick.onchange=()=>{const l=[...pick.files];pick.value='';if(l.length)take(l)};
const title=x=>['Frostline',x[1]||M.class,x[0]].filter(Boolean).join(' '),focus=(...s)=>{for(const x of s){const e=$(x);if(e){e.focus();return}}},sheets=(html,else_)=>{const k=P.pages(html);return k?plural(k,'about 1 page','about {n} pages'):else_};
/** The list is handed out now, so from the next visit on the files are checked against it. */
const handed=()=>{if(plan.next){delete plan.next;keep();$('.card h3').textContent=T('Your list')}};
/** The score report of one student, with the list this class was given on top. */
const scores=p=>P.paper(p.tries,{...p,work:{due:M.due,items:p.st}});
const bring=f=>new Promise((ok,no)=>{const s=document.createElement('script');s.src=f;s.onload=ok;s.onerror=()=>{s.remove();no(new Error(f))};document.head.append(s)});
/** How a teacher puts one of our files (pack.js) into a course. The words of the buttons are the ones each system uses. */
const SCHOOLS=()=>[
 ['Canvas',[T('Press SCORM in the menu of your course. If it is not there, ask your school to turn it on.'),T('Upload the file and import it as a graded assignment. That choice cannot be changed later.'),T('Put the new assignment in a module, so that your students find it.')]],
 ['Moodle',[T('Turn on edit mode. Press “Add an activity or resource” and pick “SCORM package”.'),T('Give it a name, and put the file under “Package file”.'),T('Under “Appearance”, press “Show more”. Set “Disable preview mode” to “Yes”, because a preview sends no score. Set “Display content structure in player” to “Disabled”, and the lesson gets the whole width.'),T('Under “Attempts management”, set “Force new attempt” to “When previous attempt completed, passed or failed”. Then a second try counts too. Moodle takes the highest one, unless you change “Attempts grading”.')]],
 ['Blackboard',[T('On the content page of your course, add a SCORM package and choose the file.'),T('Turn on grading while you add it. The points cannot be changed later.'),T('If you allow several attempts, Blackboard counts the last one.')]],
 ['Brightspace',[T('In Content, press “Upload / Create” and pick “New SCORM/xAPI Object”.'),T('Choose the file. When it asks about a grade item, say yes.')]],
 [T('Another system'),[T('Every system that takes a SCORM 1.2 package can use the file.')]]];
/** Printing starts only when the teacher knows how much paper it takes. */
async function paper(what,html,t){const a=await P.ask({title:what,html:`<p>${T('This takes {x}.',{x:sheets(html,T('one or two pages for each student'))})}</p>`,yes:T('Print')});if(a.v==='yes')P.print(html,t)}
/** One test of one student, on paper. */
async function oneTest(id){
 const p=person(who),t=p?.tries.find(t=>t.id===id);if(!t)return;try{await P.bank()}catch{return say(T('The questions did not load. Reload the page to try again.'))}
 const miss=t.items.some(i=>!i.ok)&&t.items.some(i=>i.ok),all=P.took(t,p),some=miss?P.took(t,p,true):'',a=await P.ask({title:P.testName(t),html:`<p>${T('Each question with the right answer. All of it takes {a}.',{a:sheets(all,T('a few pages'))})}${miss?' '+T('Only the ones {name} missed: {b}.',{name:esc(p.name),b:sheets(some,T('fewer pages'))}):''}</p>`,yes:T('Print all of it'),also:miss?T('Print only the missed ones'):''});
 if(a.v)P.print(a.v==='also'?some:all,`Frostline ${P.testName(t)} ${p.name}`)}
const DO={
 files:()=>pick.click(),
 async paste(){const a=await P.ask({title:T('Paste a record'),html:`<p>${T('For a student who pressed “Copy it as text”. Paste all of it.')}</p><textarea name="text" rows="7" aria-label="${T('The record as text')}"></textarea>`,yes:T('Read it')});if(a.v==='yes'&&a.data.text.trim())add([{file:T('Pasted text'),...R.read(a.data.text)}])},
 async sample(){
  if(!window.Sample)await bring('sample.js');
  if(!plan.list.length){const d=new Date(Date.now()+3*864e5);plan={list:window.Sample.list.filter(k=>C[k]),due:iso(d.getTime()),class:'HVAC 101'};M=plan;drawCard();drawList()}
  add(window.Sample.files().map(f=>({file:f.name,...R.read(f.text)})),true);say(T('These eight students are made up. Take the files off this page before you read real ones.'))},
 async copy(b){const t=link();handed();try{await navigator.clipboard.writeText(t)}catch{const i=$('[data-in=link]');i.select();document.execCommand?.('copy')}b.textContent=T('Copied');setTimeout(()=>{if(b.isConnected)b.textContent=T('Copy the link')},2000)},
 clear(){const old=aside();if(!files.length)M=plan;else if(M===old)plan.next=true;keep();drawCard();drawList();drawClass();focus('[data-do=again]','[data-in=find]');say(T('The list is clear.'),'did')},
 again(){const l=given.shift();if(!l)return;const on=M===plan;plan=l;if(on||!files.length)M=plan;keep();drawCard();drawList();drawClass();focus('.card h3');say(T('It is back.'),'did')},
 big:()=>P.ask({title:plan.class||T('Your list'),html:`<div class="big">${code()}</div><p>${T('Scan it with the device you will do the work on. No camera? Go to {site}, press Find, and type a name from the list.',{site:`<b>${esc(site())}</b>`})}</p>`,no:T('Close')}),
 /** The same work as files that a school's own system takes in. */
 async course(){
  const n=plan.list.length,many=n>1,a=await P.ask({title:T('Put the work in your course'),yes:many?T('Save the {n} files',{n}):T('Save the file'),html:`<p>${T('Students open the work inside your course, and the score goes into your grade book.')} ${many?T('You get a zip with {n} files in it. Open that zip, then upload the files one at a time.',{n}):T('You get one small file to upload.')}</p>
   <fieldset class="ways two"><legend>${T('Which score counts')}</legend>${[['best',T('The best')],['last',T('The newest')]].map(([v,t],i)=>`<label><input type="radio" name="count" value="${v}"${i?'':' checked'}><span><b>${t}</b></span></label>`).join('')}</fieldset>
   <div class="schools"><p class="q">${T('How to upload it')}</p>${SCHOOLS().map(([t,l])=>`<details name="school"><summary>${esc(t)}</summary><ol>${l.map(x=>`<li>${esc(x)}</li>`).join('')}</ol></details>`).join('')}</div>
   <p class="fine">${T('These are SCORM 1.2 files, the kind that Canvas, Moodle, Blackboard and Brightspace take. Open the work once as a test student before you give it to a class, and {tell} if something is wrong.',{tell:`<a href="${esc(document.querySelector('a[href*="issues/new"]')?.href||'https://github.com/jarretaorcutt/frostline608/issues')}" target="_blank" rel="noopener">${T('tell us')}</a>`})}</p>
   <p class="fine">${T('The lesson itself opens from {site}, so your school’s network has to allow that address. Nothing about your students is sent to us.',{site:`<b>${esc(site())}</b>`})}</p>`});
  if(a.v!=='yes')return;
  try{if(!window.Package)await bring('pack.js');const f=window.Package.save(plan.list,{names:Object.fromEntries(plan.list.map(k=>[k,name(k)])),best:a.data.count!=='last'});say(T('Saved: {f}',{f}),'did')}catch{say(T('The files could not be made. Reload the page to try again.'),'did')}},
 handout:()=>{handed();P.print(handout(),title([T('work list'),plan.class]))},
 async csv(){
  const a=await P.ask({title:T('Save a spreadsheet'),html:`<fieldset class="ways"><legend class="sr">${T('What is in it')}</legend>${[['student',T('One row for each student'),T('Every score on your list, the mock exam and the time. For a grade book.')],['skill',T('One row for each skill'),T('How many students are strong in it, and how many need work. For planning, and for a program review.')],['try',T('One row for each try'),T('Everything they did, with dates.')]].map(([v,t,s],i)=>`<label><input type="radio" name="rows" value="${v}"${i?'':' checked'}><span><b>${t}</b>${s}</span></label>`).join('')}</fieldset><p class="fine">${T('It opens in Excel, Google Sheets and Numbers. The first and the last one hold student names, so keep them where your school keeps grades.')}</p>`,yes:T('Save it')});
  if(a.v!=='yes')return;const [x,rows]={skill:['by-skill',bySkill],try:['every-try',every]}[a.data.rows]||['',csv];P.file(sheetName(x),rows(),'text/csv')},
 summary:()=>P.print(summary(),title([T('class page')])),
 reports(){const ps=people();return paper(plural(ps.length,'Print 1 report?','Print {n} reports?'),ps.map(scores).join(''),title([T('score reports')]))},
 report(){const p=person(who);if(p)P.print(scores(p),title([p.name]))},
 more(){const at=8;more=true;drawClass();$$('.need .nm')[at]?.focus()},
 forget(){files.length=0;together.clear();who=null;roster='';cache=null;more=deep=false;if(!given.includes(M))M=plan.next&&given[0]||plan;tidyUrl();drawClass();focus('[data-do=files]');say(T('The files are gone from this page.'))}};
host.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;const d=b.dataset;
 if(d.do)DO[d.do]?.(b);
 else if(d.off){const at=plan.list.indexOf(d.off);put(d.off,false);cache=null;drawList();drawClass();const l=$$('.off');(l[Math.min(at,l.length-1)]||$('[data-in=find]')).focus();say(T('Off your list: {t}',{t:name(d.off)}),'did')}
 else if(d.add){put(d.add,!plan.list.includes(d.add));cache=null;drawList();drawClass()}
 else if(d.all){const keys=groups.find(([g])=>g===d.all)[1].filter(k=>!$(`.it input[value="${CSS.escape(k)}"]`).closest('label').hidden),on=!keys.every(k=>plan.list.includes(k));for(const k of keys)put(k,on);cache=null;drawList();drawClass()}
 else if(d.put){if(M===plan){M=aside();plan.next=true}const had=plan.list.includes(d.put);put(d.put,!had);drawCard();drawList();drawClass();$(`[data-put="${CSS.escape(d.put)}"]`)?.focus({preventScroll:true});say(had?T('Off your next list: {t}',{t:name(d.put)}):T('On your next list: {t}. This class is still checked against the list it had.',{t:name(d.put)}))}
 else if(d.join){together.add(d.join);cache=null;drawClass();focus('.odd [data-gone]','.clsBar h3')}
 else if(d.gone){const i=files.findIndex(f=>f.no===+d.gone),f=files[i];if(!f)return;files.splice(i,1);cache=null;drawClass();focus('.odd [data-gone]','.clsBar h3','[data-do=files]');say(T('Removed: {f}',{f:f.file}))}
 else if(d.test)oneTest(d.test);
 else if(d.who!==undefined)d.who===''?home():show(+d.who)});
host.addEventListener('change',e=>{const i=e.target,k=i.dataset.in;if(k==='answers'){part('pick').classList.toggle('showA',i.checked)}else if(i.matches('.it input')){put(i.value,i.checked);cache=null;drawList();drawClass()}else if(k==='sort'){sort=i.value;drawClass();$('[data-in=sort]').focus()}else if(k==='by'){const pool=[plan.list.length?plan:null,...given].filter(Boolean);M=pool[+i.value]||M;cache=null;drawClass();$('[data-in=by]')?.focus()}else if(k==='due'){plan.due=i.value;keep();cache=null;drawOut();drawClass()}});
host.addEventListener('input',e=>{const k=e.target.dataset.in,v=e.target.value;if(k==='find')find(v);else if(k==='class'){plan.class=v.slice(0,60);keep();drawOut()}else if(k==='roster'){roster=v;$('.miss').innerHTML=missSay(people())}});
host.addEventListener('focusin',e=>{const i=e.target,k=i.dataset.in;if(k==='link')i.select();if(k==='find'){const get=()=>{if(window.Find?.list)return;if(!window.Find?.ready){if(document.activeElement===i)setTimeout(get,120);return}/* the search is still on its way when somebody is quick */Promise.resolve(Find.ready()).then(()=>{if(i.value)find(i.value)}).catch(()=>{})};get()}});
/* Files dropped anywhere, a folder too. */
const walk=async e=>e.isFile?[await new Promise((ok,no)=>e.file(ok,no))]:(async()=>{const r=e.createReader(),out=[];for(;;){const l=await new Promise((ok,no)=>r.readEntries(ok,no));if(!l.length)break;for(const x of l)out.push(...await walk(x))}return out})();
addEventListener('dragover',e=>{if([...e.dataTransfer?.types||[]].includes('Files')){e.preventDefault();part('drop').classList.add('over')}});addEventListener('dragleave',e=>{if(!e.relatedTarget)part('drop').classList.remove('over')});
addEventListener('drop',async e=>{const l=[...e.dataTransfer?.items||[]].map(i=>i.webkitGetAsEntry?.()).filter(Boolean),f=[...e.dataTransfer?.files||[]];if(!f.length&&!l.length)return;e.preventDefault();part('drop').classList.remove('over');let got=f;if(l.some(x=>x.isDirectory))try{got=(await Promise.all(l.map(walk))).flat()}catch{}take(got.filter(x=>!x.name.startsWith('.')))});
/* The browser's own Print gives what is on the screen: one student, the class, or the handout. */
addEventListener('beforeprint',()=>{if(document.body.classList.contains('printing'))return;const p=who!==null&&person(who);if(p)P.sheetIn(scores(p),title([p.name]));else if(files.some(f=>f.ok))P.sheetIn(summary(),title([T('class page')]));else if(plan.list.length)P.sheetIn(handout(),title([T('work list'),plan.class]))});
/* The files live only on this page, so leaving asks first. A made-up class can go. */
addEventListener('beforeunload',e=>{if(files.some(f=>f.ok&&!f.made))e.preventDefault()});
drawPick();drawCard();drawList();drawClass();shown()||route();
})();
