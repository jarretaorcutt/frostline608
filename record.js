/* What this browser remembers about a student: every try, with its date, its length, its score and each answer by skill.
   No account and no network. Nothing leaves this browser until the student saves a file, or a school link listens with Record.on().

   const a=Record.begin({kind:'lesson',ref:'cycle',title:'Follow the refrigerant',of:13});   a new try. Nothing is written before the first answer or place
   const a=Record.open('lesson','cycle');                      the one they left open, or null
   a.answer({id:'cycle/find-the-pump',skill:'cyc-02',ok:true,tries:1});      the first answer to a question is the one that counts. Later ones only raise `tries`
   a.place({step:4});   a.end();   a.end({score:87});   a.end({of:12}) when only the end tells how many there were;   a.end({left:true}) closes it unfinished
   const a=Record.late(id);                                   a try that is over, for a follow-up answer that comes later. It keeps its score and its time
   Record.begin({...,part:true})                              practice on a few steps of something they already finished. It counts for skills, never as a try of the whole thing: it always has left:true and part:true, and no end event
   Record.tries({kind,ref})   Record.best(kind,ref)   Record.last()   Record.skills()   Record.who({name,class})
   Record.misses(kind,ref)                                    {all,left}: what the last finished try got wrong, and what of that is still not right
   Record.save() gives the text of a file. Record.save([a try, ...]) is only those, and no name.  Record.read(text) looks inside one.  Record.load(text) adds one to this browser.  Record.blend([tries,tries]) puts several records of one person in order.
   Record.wipe({kind,ref}) or {ids:[...]}, or Record.wipe() for all.
   Record.after(box,{kind,ref})                               what stands under finished work: that it is kept, and the way back to a teacher's list. When it is not kept, a loud word and a button. after.js draws it
   Record.download() saves the file, and Record.file() is the name it gets.
   Record.school                                              {pass,p,at,on,here} when a school's system opened this page, and school.js is on its way. Otherwise null. p: what the pass says
                                                              on: the page its link led to. here: the page this is, before any script changes the address
   Record.on('answer'|'end'|'change',f)   Record.saving: 'yes', 'full' (new work is kept, but the oldest tries lost their details to make room) or 'no' (new work is NOT kept: say so, and offer the file)

   A try: {id,kind,ref,title,of,start,end,used,place,items:[{id,skill,ok,tries,pick}],n} and, when you ask for it, also {right,done,score,extra,open}. `used` is seconds with the page in front of them.
   Follow-up questions (their ids end in /more-1) are extra: they count for the skill, and are shown apart in `extra`, but going deeper never changes the score.
   A try that has ended stays ended. An answer that comes later joins it and does not open it again.
   Each try has a key of its own, so two open tabs cannot write over each other and one broken entry cannot spoil the rest. `n` puts tries in order, because the clock on a school computer can be wrong. */
(function(root){
'use strict';
const PRE='frostline-try-',META='frostline-record-1',DAY=864e5,doc=root.document;
/** The five-minute tour (demo.js) shows the real pages in a frame of this name. What a visitor presses in there must not mix with the record this browser keeps, so each page in the tour gets a memory of its own, gone when the page closes. Only the choice of sound comes along. The bar with the menu goes too (menu.css), because the tour has one. */
const toured=root.name==='frostline-demo'&&!!root.parent&&root.parent!==root;
if(toured){
 const m=new Map;try{const s=root.localStorage.getItem('frostline-sound');if(s)m.set('frostline-sound',s)}catch{}
 try{Object.defineProperty(root,'localStorage',{configurable:true,value:{getItem:k=>m.get(String(k))??null,setItem(k,v){m.set(String(k),String(v))},removeItem(k){m.delete(String(k))},clear(){m.clear()},key:i=>[...m.keys()][i]??null,get length(){return m.size}}})}catch{}
 doc?.documentElement?.classList.add('toured')}
let box=null;try{box=root.localStorage||null}catch{}
const get=k=>{try{return box.getItem(k)}catch{return null}},put=(k,v)=>{try{box.setItem(k,v);return true}catch{return false}},drop=k=>{try{box.removeItem(k)}catch{}};
const keys=()=>{const l=[];try{for(let i=0;i<box.length;i++)l.push(String(box.key(i)))}catch{}return l};
const parse=s=>{try{return JSON.parse(s)}catch{return null}},obj=v=>v&&typeof v==='object'&&!Array.isArray(v)?v:{};

/* ---------- a try, made safe: it may come from a file somebody changed ---------- */
const str=(v,n=120)=>typeof v==='string'?v.slice(0,n):typeof v==='number'?String(v):'',num=(v,max)=>Number.isFinite(v)&&v>0?Math.min(max,v):0,pct=v=>Math.round(Math.min(100,Math.max(0,v)));
/** So many right, of so many. More right than were asked cannot be. */
const pair=(r,n,max)=>{n=Math.round(num(n,max));return[Math.min(n,Math.round(num(r,max))),n]};
/** Where they are: a few plain values of the caller's own. Too big or not plain: nothing. */
const spot=p=>{try{const s=JSON.stringify(obj(p));return s.length>2&&s.length<4000?JSON.parse(s):undefined}catch{return undefined}};
function item(x){x=obj(x);const id=str(x.id);if(!id)return null;const i={id,skill:str(x.skill,40),ok:x.ok===true,tries:Math.max(1,Math.round(num(x.tries,99)))};if(Number.isInteger(x.pick)&&x.pick>=0&&x.pick<20)i.pick=x.pick;if(x.now===true&&!i.ok)i.now=true;return i}   // now: wrong at some time, right the last time. Only the old exam list says that
const kindOf=k=>typeof k==='string'&&/^[a-z]{2,12}$/.test(k)?k:'';
function clean(t){
 t=obj(t);if(typeof t.id!=='string'||!/^[\w-]{1,60}$/.test(t.id)||!kindOf(t.kind))return null;
 const o={id:t.id,kind:t.kind,ref:str(t.ref),title:str(t.title),of:Math.round(num(t.of,2000)),start:num(t.start,9e15),end:num(t.end,9e15),used:Math.round(num(t.used,36e4)),n:Math.round(num(t.n,1e12)),items:[]},seen=new Set,p=spot(t.place);
 for(const x of Array.isArray(t.items)?t.items.slice(0,2000):[]){const i=item(x);if(i&&!seen.has(i.id)){seen.add(i.id);o.items.push(i)}}
 if(p)o.place=p;if(Number.isFinite(t.score))o.score=pct(t.score);if(t.left===true)o.left=true;if(t.part===true)o.part=o.left=true;if(t.old===true)o.old=true;
 if(t.sum){const s=obj(t.sum),[right,done]=pair(s.right,s.done,2000),m=pair(s.more?.[0],s.more?.[1],999);let room=done+m[1];   // an answer has one skill at most, so the skills together cannot have more answers than there were
  o.sum={right,done,...(s.more?{more:m}:{}),skills:Object.fromEntries(Object.entries(obj(s.skills)).slice(0,300).map(([a,b])=>{const p=pair(b?.[0],b?.[1],room);room-=p[1];return[str(a,40),p]}).filter(([,p])=>p[1]))}}
 return o}
const more=i=>/\/more-\d+$/.test(i.id);   // a follow-up question
const count=t=>{const own=t.items.filter(i=>!more(i)),dug=t.items.filter(more),right=(t.sum?.right||0)+own.filter(i=>i.ok).length,done=(t.sum?.done||0)+own.length;return{right,done,score:t.part?null:t.score??(done?pct(100*right/done):null),extra:{right:(t.sum?.more?.[0]||0)+dug.filter(i=>i.ok).length,done:(t.sum?.more?.[1]||0)+dug.length}}};
const view=t=>({...t,items:t.items.map(i=>({...i})),...count(t),open:!t.end});

/* ---------- what is kept ---------- */
const T=new Map;let top=0,saving='yes',gave=false;   // gave: some tries gave up their details to make room
const order=(a,b)=>a.n-b.n||a.start-b.start||(a.id<b.id?-1:1),all=()=>[...T.values()].sort(order),know=t=>{if(t){T.set(t.id,t);top=Math.max(top,t.n)}};
function scan(){T.clear();for(const k of keys())if(k.startsWith(PRE))know(clean(parse(get(k))));gave=[...T.values()].some(t=>t.sum&&!t.old)}
const real=t=>!!t.end&&!t.left;
/** The same try from two tabs, or from a file: nobody's answers are lost, and the first answer to a question stays. The copy with more in it is the newer one. n cannot say that, because every computer counts its own. */
function join(a,b){
 if(!b)return a;const size=t=>t.items.length+(t.sum?.done||0),[x,y]=(size(a)-size(b)||a.used-b.used||order(a,b))<=0?[a,b]:[b,a],m={...x,...y,items:x.items.slice()},at=new Map(x.items.map((i,k)=>[i.id,k]));
 for(const i of y.items){const k=at.get(i.id);if(k===undefined)m.items.push(i);else m.items[k]={...m.items[k],tries:Math.max(m.items[k].tries,i.tries),skill:m.items[k].skill||i.skill}}
 // Finished in one copy is finished, whatever happened to the other. Totals only stand in for answers that are gone.
 const done=[x,y].filter(real).pop();if(done){m.end=done.end;delete m.left}else if(a.end||b.end){m.end=Math.max(a.end,b.end);m.left=true}
 if(!m.old&&!a.sum!==!b.sum){const [s,f]=a.sum?[a,b]:[b,a];if(size(f)>=size(s))delete m.sum;else m.items=s.items.slice()}
 m.used=Math.max(a.used,b.used);m.n=Math.max(a.n,b.n);return m}
/** Totals only, for the day this browser is full. */
const fold=t=>{const k={...obj(t.sum?.skills)},{right,done,extra:e}=count(t);for(const i of t.items)if(i.skill){const [r,n]=k[i.skill]||[0,0];k[i.skill]=[r+i.ok,n+1]}const {run,...p}=obj(t.place);return{...t,items:[],...(t.place?{place:p}:{}),sum:{right,done,...(e.done?{more:[e.right,e.done]}:{}),skills:k}}};
/** Write one try. When the browser is full, the oldest finished tries give up their details and keep their totals until it fits. */
function write(t){
 know(t);const k=PRE+t.id,s=JSON.stringify(t),good=()=>saving=gave?'full':'yes';if(put(k,s))return good();
 if(box)for(const o of all())if(o!==t&&o.end&&o.items.length){const f=fold(o);if(put(PRE+o.id,JSON.stringify(f))){T.set(o.id,f);gave=true;if(put(k,s))return good()}}
 return saving='no'}

/* ---------- time spent: only while the page is in front of them, and never more than three minutes for one silence. The clock on the wall can jump, this one cannot. ---------- */
const tick=()=>root.performance?.now?root.performance.now():Date.now();let mark=tick(),pool=0;
function beat(hidden=doc?.hidden){const n=tick(),d=n-mark;mark=n;if(d>0&&hidden!==true)pool+=Math.min(d,180000)}
const spent=()=>{beat();const s=pool;pool=0;return s/1000};

/** The date of a try, or 0 when the clock was plainly wrong or nobody wrote one down. */
const dated=d=>d>1.767e12&&d<Date.now()+DAY?d:0,when=t=>dated(t.end>1?t.end:t.start);

/* ---------- a live try ---------- */
const hear={},tell=(k,...a)=>{for(const f of (hear[k]||[]).slice())try{f(...a)}catch(e){root.console?.error(e)}};
const uid=()=>Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,9).padEnd(7,'0');
let hand=null;
/** after.js has the words and the buttons for the end of a lesson, and for a browser that keeps nothing. It is fetched when it is needed. */
const src=doc?.currentScript?.src;let aid=null,warned=false;
const bring=file=>new Promise((ok,no)=>{const s=doc.createElement('script');s.src=src.replace(/record\.js.*$/,file);s.onload=ok;s.onerror=no;doc.head.append(s)});
const help=f=>{if(!src)return;aid??=bring('after.js').then(()=>root.After);aid.then(f).catch(()=>{})};
/** Opened from a school's own system: a pass stands after the # (school.js explains it). The pass goes out of the address before any other script reads it, and stays in this tab only. p: what the pass says. */
const unpack=s=>{try{return obj(JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0)))))}catch{return{}}};let had='';
function school(){
 if(!src||!root.location||toured)return null;const at=root.location,K='frostline-school',m=/^#school=([\w-]{20,})(?:~([^]*))?$/.exec(at.hash);let s=null;
 try{s=parse(root.sessionStorage.getItem(K))}catch{}
 if(m){s={pass:m[1],at:Date.now(),on:at.pathname+at.search+(m[2]?'#'+m[2]:'')};try{root.sessionStorage.setItem(K,JSON.stringify(s))}catch{}root.history.replaceState(null,'',s.on)}
 if(!s?.pass)return null;s.p=unpack(s.pass);s.here=at.pathname+at.search+at.hash;if(m&&root.parent!==root)had=str(s.p.had,4000);bring('school.js').catch(()=>{});return s}
/** What a school's system kept of this student's open try comes in as the newest one, ahead of what somebody else left open on this computer. Only inside a course: a link in a mail must not be able to write in anyone's record. */
function take(text){
 const f=look(text),t=f.ok&&f.tries.length===1&&f.tries[0];if(!t||t.end||t.part||!count(t).done&&!t.place)return;
 for(const o of all())if(o.id!==t.id&&o.kind===t.kind&&o.ref===t.ref&&!o.end)shut(o);const m=join(t,T.get(t.id));m.n=++top;write(m)}
function live(t,saved,late){
 let part=0;
 /** Look at what another tab wrote, change it, write it back, all in one go. Wiped in another tab: an answer starts a new try, and there is nothing to end. */
 const change=(f,more)=>{
  if(saved&&get(PRE+t.id)===null){const {kind,ref,title,of,part:p}=t;t=clean({kind,ref,title,of,part:p,id:uid(),start:Date.now()});saved=false;if(!more)return false}
  t=join(t,clean(parse(get(PRE+t.id))));if(!saved&&!t.part&&!T.has(t.id))for(const o of all())if(o.kind===t.kind&&o.ref===t.ref&&!o.end)shut(o);
  part+=late?0:spent();t={...t,used:t.used+Math.floor(part),n:++top};part%=1;f();saved=write(t)!=='no';hand=me;if(!saved&&!warned){warned=true;help(A=>A.warn())}return true};
 const me={get id(){return t.id},get data(){return view(T.get(t.id)||t)},
  answer(x){x=item(x);if(!x)return me;let first=true,all=false;change(()=>{first=!t.items.some(i=>i.id===x.id);t.items=first?[...t.items,x]:t.items.map(i=>i.id===x.id?{...i,tries:Math.max(i.tries,x.tries)}:i);if(t.part){t.end=Math.max(Date.now(),t.start+1);if(all=t.of>0&&count(t).done>=t.of){delete t.part;delete t.left}}},true);if(first)tell('answer',{...x},view(t));if(all)tell('end',view(t));tell('change');return me},   // practice that went through every question is a whole try after all
  /** Looking at the first step and leaving again leaves no trace. */
  place(p){if(!saved&&!count(t).done&&!Object.values(obj(p)).some(v=>v))return me;change(()=>{t.place=spot({...t.place,...p})},true);tell('change');return me},
  end(o={}){if(t.part||real(t)&&(o.left||!Object.keys(o).length)||!count(t).done&&!Number.isFinite(o.score))return me;const ok=change(()=>{t.end=Math.max(Date.now(),t.start+1);for(const k of ['ref','title'])if(o[k]!==undefined)t[k]=str(o[k]);if(o.place)t.place=spot({...t.place,...o.place});if(Number.isFinite(o.score))t.score=pct(o.score);if(Number.isFinite(o.used))t.used=Math.round(num(o.used,1e7));if(Number.isFinite(o.of))t.of=Math.round(num(o.of,2000));if(o.left)t.left=true;else delete t.left});if(ok){tell('end',view(t));tell('change')}return me},
  /** The page is going away: keep the time so far. */
  pause(){if(saved&&!t.end)change(()=>{})}};
 return me}
/** Closed because a new one began. One with nothing in it goes away. */
function shut(o){if(count(o).done)write({...o,end:Math.max(o.start+1,Math.min(Date.now(),o.start+o.used*1000)),left:true});else{T.delete(o.id);drop(PRE+o.id)}}
const same=(t,q)=>!q||(!q.kind||t.kind===q.kind)&&(q.ref===undefined||q.ref===null||t.ref===q.ref)&&(!q.ids||q.ids.includes(t.id));

/* ---------- how well each skill is going ---------- */
/** Each skill: how often it was asked, how often it was right the first time, what is still missed, and where it stands now. Only the last five answers decide that, so old trouble fades.
    `of` finds the skill of an answer that was kept without one. `each` sees every try with the skills as they stood before it. */
const stand=s=>{const now=s.last.filter(Boolean).length/s.last.length;return{now,level:now<.6?'weak':s.seen>2&&now>=.8?'strong':'fair'}};
function skills(list=all(),of=i=>i.skill,each=null){
 const m=Object.create(null),add=(k,ok,id)=>{if(!k)return;const s=m[k]||(m[k]={right:0,seen:0,last:[],miss:[]});s.seen++;if(ok)s.right++;s.last.push(ok);if(s.last.length>5)s.last.shift();if(id){s.miss=s.miss.filter(x=>x!==id);if(!ok)s.miss.push(id)}};
 for(const t of list){each?.(t,m);for(const [k,[r,n]] of Object.entries(t.sum?.skills||{}))for(let i=0;i<n;i++)add(k,i>=n-r);for(const i of t.items){add(of(i),i.ok,i.id);if(i.now)add(of(i),true,i.id)}}   // a folded try: what was wrong first, then what was right
 for(const k in m)Object.assign(m[k],stand(m[k]));
 return m}

/** What the last finished try got wrong, and what of it is still not right. A later answer that was right the first time fixes one, in a whole new try or in practice. */
function misses(kind,ref){
 const l=all().filter(t=>same(t,{kind,ref}));let k=l.length-1;while(k>=0&&!(real(l[k])&&l[k].items.length))k--;if(k<0)return{all:[],left:[]};
 const bad=l[k].items.filter(i=>!i.ok&&!i.now&&!more(i)).map(i=>i.id),fixed=new Set(l.slice(k+1).flatMap(t=>t.items.filter(i=>i.ok).map(i=>i.id)));return{all:bad,left:bad.filter(id=>!fixed.has(id))}}

/* ---------- one person, two computers ---------- */
const flat=t=>JSON.stringify({...clean(t),n:0});
/** A try as it is kept. A view carries a score that was worked out, and that one must not freeze. */
const bare=t=>{const c=clean(t);if(c&&c.score!==undefined&&c.score===count({...c,score:undefined}).score)delete c.score;return c};
/** Several records of one person as one list. Inside one record n says what came first. Between two, only the dates can. A try without a good date stays right behind the one before it. */
function blend(lists){
 const m=new Map;lists.forEach((list,k)=>{let at=0;list.map(bare).filter(Boolean).sort(order).forEach((t,i)=>{at=Math.max(at,when(t));const h=m.get(t.id);if(h){h.t=join(h.t,t);h.at=Math.max(h.at,at)}else m.set(t.id,{t,at,k,i})})});
 return[...m.values()].sort((a,b)=>a.at-b.at||a.k-b.k||a.i-b.i).map((x,i)=>({...x.t,n:i+1}))}

/* ---------- a file ---------- */
/** Catches a file that was cut short or changed by accident. It is not a lock: anyone who reads this code can make a new one. */
const sum=s=>{let a=0x811c9dc5,b=0x9e3779b9;for(let i=0;i<s.length;i++){const c=s.charCodeAt(i);a=Math.imul(a^c,0x01000193);b=Math.imul(b^c,0x5bd1e995)^b>>>13}return[a,b].map(n=>(n>>>0).toString(16).padStart(8,'0')).join('')};
const person=w=>{w=obj(w);return{name:str(w.name,60).trim(),class:str(w.class,60).trim()}},meta=()=>obj(parse(get(META)));let me2=null;   // me2: the name, for a browser that keeps nothing
/** One line for each try, so a person who opens the file can see what it is. */
function save(list){
 const head=JSON.stringify({frostline:'record',about:'A study record from Frostline. Open it on the My record page, or give it to your teacher.',v:1,saved:Date.now(),who:list?{}:api.who()}).slice(0,-1),l=(list?list.map(bare):all()).map(t=>JSON.stringify(t));
 return `${head},\n"tries":[\n${l.join(',\n')}\n],\n"sum":"${sum(`${head},"tries":[${l.join(',')}]}`)}"}\n`}
function look(text){
 if(typeof text!=='string'||!text.trim())return{ok:false,why:'This file is empty.'};
 const j=parse(text.replace(/^\uFEFF/,'').trim());if(!j||typeof j!=='object')return{ok:false,why:'This file is broken, or it was cut short.'};if(j.frostline!=='record'||!Array.isArray(j.tries))return{ok:false,why:'This is not a Frostline record.'};if(j.v>1)return{ok:false,why:'This record comes from a newer Frostline. Reload the page and try again.'};
 const {sum:s,...body}=j,seen=new Map;let bad=0;for(const x of j.tries.slice(0,20000)){const t=clean(x);if(t&&t.ref)seen.set(t.id,join(t,seen.get(t.id)));else bad++}
 return{ok:true,who:person(j.who),saved:dated(j.saved),tries:[...seen.values()].sort(order),changed:sum(JSON.stringify(body))!==s||bad>0}}
/** Add a file to what is here. Opening the same file twice changes nothing. */
function load(text){
 const f=look(text);if(!f.ok)return f;let added=0,grew=0;for(const t of f.tries){const h=T.get(t.id);if(!h)added++;else if(flat(join(t,h))!==flat(h))grew++}
 if(added||grew)for(const t of blend([all(),f.tries])){const h=T.get(t.id);if(!h||h.n!==t.n||flat(h)!==flat(t))write(t)}
 share(f.tries);const w=api.who();api.who({name:w.name||f.who.name,class:w.class||f.who.class});tell('change');return{ok:true,added,grew,same:f.tries.length-added-grew,who:f.who,changed:f.changed}}

/* ---------- the records from before this file: read once, never deleted ---------- */
function old(){
 if(meta().old)return;const o=k=>obj(parse(get(k))),add=(kind,ref,x)=>{const t=clean({id:`old-${kind}-${ref}`.replace(/[^\w-]+/g,'-').slice(0,60),kind,ref,start:x.end||1,end:1,old:true,...x});if(t&&!T.has(t.id)){t.n=++top;write(t)}},tot=(r,n)=>({right:+r||0,done:+n||0,skills:{}}),stars=n=>({score:100*Math.min(3,n)/3});
 const play=o('frostline-play-1'),course=o('frostline-course-1'),ex=o('frostline-exam'),sim=o('frostline-608-1');
 for(const [k,s] of Object.entries(play)){if(!s||typeof s!=='object')continue;const b=k.startsWith('bench-'),a=[b?'bench':'lesson',k];if(s.done)add(...a,s.of?{sum:tot(s.first,s.of)}:{});else if(s.step>0)add(...a,{end:0,place:{step:s.step}})}
 for(const k of Object.keys(course))if(course[k]&&!play[k]?.done)add('lesson',k,{});
 const q=Object.entries(obj(ex.q)).filter(([,r])=>r?.n);if(q.length)add('exam','before',{items:q.map(([id,r])=>({id:'exam/'+id,ok:num(r.ok,999)>=num(r.n,999),tries:num(r.n,99),now:r.last===1}))});
 for(const m of Array.isArray(ex.mocks)?ex.mocks:[]){const s=Object.entries(obj(m?.sec)).filter(([,v])=>Array.isArray(v)),all=i=>s.reduce((a,[,v])=>a+(+v[i]||0),0);if(num(m?.t,9e15)&&s.length)add('mock',''+m.t,{ref:s.map(([k])=>k).join('+'),start:m.t-num(m.used,1e8),end:m.t,used:num(m.used,1e8)/1000,place:{parts:Object.fromEntries(s)},sum:tot(all(0),all(1))})}
 (Array.isArray(sim.best)?sim.best:[]).forEach((n,i)=>{if(n>0)add('sim','job-'+(i+1),stars(n))});
 for(const [k,w] of Object.entries(obj(o('frostline-studio-1').work)))if(w?.done)add('lab',k,{end:num(w.at,9e15)||1});
 for(const [k,n] of Object.entries(obj(o('frostline-faults-1').found)))if(n>0)add('fault',k,stars(n));
 put(META,JSON.stringify({...meta(),v:1,old:1}))}
/** Starting over is the student's own choice, so then the older records of the same thing go too, or the pages would still say it is done. For everything: also the name and the answers typed in the lab tool and on the lab sheets, the calls marked solved, and a teacher's list. Drawings of a lab stay. */
function forget(q,gone=[]){
 const cut=(k,f)=>{const d=parse(get(k));if(d&&typeof d==='object'){f(d);put(k,JSON.stringify(d))}},empty=(k,...but)=>cut(k,d=>{for(const x in d)if(!but.includes(x))delete d[x]}),lab=w=>{if(w&&typeof w==='object')for(const k of ['done','flags','analysis','process','log'])delete w[k]};
 if(!q){empty('frostline-play-1','auto','still');empty('frostline-course-1');empty('frostline-faults-1');cut('frostline-exam',d=>Object.assign(d,{q:{},mocks:[],run:null}));cut('frostline-studio-1',d=>{d.name='';for(const w of Object.values(obj(d.work)))lab(w)});cut('frostline-system-1',d=>{d.solved={}});for(const k of ['608-1','last-1','lists-1','deeper-1','school-1','sheets-1'])drop('frostline-'+k);return}
 const k=q.ref,all=k===undefined;
 if(/lesson|bench/.test(q.kind))cut('frostline-play-1',d=>{if(!all)delete d[k]});if(/lesson|check/.test(q.kind))cut('frostline-course-1',d=>{if(!all)delete d[k]});
 if(q.kind==='exam')cut('frostline-exam',d=>{for(const i of gone.flatMap(t=>t.items))delete obj(d.q)[i.id.slice(5)]});
 if(q.kind==='mock')cut('frostline-exam',d=>{const same=s=>all||s.slice().sort().join('+')===k.split('+').sort().join('+');d.mocks=(Array.isArray(d.mocks)?d.mocks:[]).filter(m=>!same(Object.keys(obj(m?.sec))));if(d.run&&same(d.run.secs||[]))d.run=null});
 if(q.kind==='fault'&&!all){const m=/^system-([a-z]+-(.+))$/.exec(k);m?cut('frostline-system-1',d=>{delete obj(d.solved)[m[1]];delete obj(d.solved)[m[2]]}):cut('frostline-faults-1',d=>{delete obj(d.found)[k]})}
 if(q.kind==='lab'&&!all)cut('frostline-studio-1',d=>lab(obj(d.work)[k]));
 if(q.kind==='sim')cut('frostline-608-1',d=>{const j=/^job-([1-4])$/.exec(k||'')?.[1]-1,c=obj(d.career);
  if(j>=0){if(Array.isArray(d.best))d.best[j]=0;if(d.progress)delete d.progress[j]}if(k==='questions')Object.assign(d,{missed:[],mastered:[],hits:0,attempts:0,quiz:null});if(k==='calls'&&d.career)Object.assign(c,{points:0,cleared:0,clean:0,seen:[],history:[]});if(k==='coach'&&d.career)Object.assign(c,{drills:0,mistakes:(Array.isArray(c.mistakes)?c.mistakes:[]).map(()=>0)});if(k==='checks'&&d.career)c.concepts={}})}

/** After a file is opened, the older records learn what is in it, so a lesson shows as finished here and goes on where it stopped on the other computer. They are only added to. */
function share(list){
 const up=(k,f)=>{const d=obj(parse(get(k)));f(d);put(k,JSON.stringify(d))},most=(d,k,n)=>{d[k]=Math.max(+d[k]||0,n)},by=(...kinds)=>list.filter(t=>kinds.includes(t.kind)&&t.ref);
 if(by('lesson','bench').length)up('frostline-play-1',d=>{for(const t of by('lesson','bench')){const s=obj(d[t.ref]),n=count(t);if(t.end&&!t.left)d[t.ref]={...s,step:0,done:true,first:Math.max(+s.first||0,n.right),of:t.of||n.done};else if(!s.done&&!t.end)d[t.ref]={...s,step:Math.max(+s.step||0,Math.min(Math.round(num(t.place?.step,99)),(t.place?.of||t.of||99)-1))}}});
 if(by('lesson','check').length)up('frostline-course-1',d=>{for(const t of by('lesson','check'))if(t.end&&!t.left)most(d,t.ref,count(t).right||1)});
 if(by('fault').length)up('frostline-faults-1',d=>{d.found=obj(d.found);for(const t of by('fault'))if(t.end&&!t.left&&!/^(call|system-)/.test(t.ref))most(d.found,t.ref,Math.max(1,Math.round((t.score||0)*3/100)))});
 const calls=by('fault').filter(real).map(t=>/^system-[a-z]+-(.+)$/.exec(t.ref)?.[1]).filter(Boolean);if(calls.length)up('frostline-system-1',d=>{d.solved=obj(d.solved);for(const c of calls)d.solved[c]=true})}

const api={
 begin(o){hand?.pause();spent();return live(clean({...o,kind:kindOf(o?.kind)||'other',id:uid(),start:Date.now(),end:0,used:0,n:0,items:[],sum:null,score:null}),false)},
 late(id){const t=T.get(id);return t?.end?live(t,true,true):null},
 open(kind,ref){const t=all().filter(t=>!t.end&&same(t,{kind,ref})).pop();return t?live(t,!!get(PRE+t.id)):null},
 tries:q=>all().filter(t=>same(t,q)).map(view),
 /** The highest score. A tie goes to the newer one, and an unfinished try only counts when there is nothing else. */
 best(kind,ref){const l=api.tries({kind,ref}).filter(t=>t.end&&t.score!==null),f=l.filter(t=>!t.left),p=f.length?f:l;return p.length?p.reduce((a,b)=>b.score>=a.score?b:a):null},
 last(){const t=all().filter(t=>!t.end).pop();return t?view(t):null},
 skills,stand,misses,save,load,sum,blend:l=>blend(l).map(view),
 read(text){const f=look(text);return f.ok?{...f,tries:f.tries.map(view)}:f},
 who(w){if(w){me2=person(w);if(put(META,JSON.stringify({...meta(),v:1,who:me2})))me2=null}return me2?{...me2}:person(meta().who)},
 wipe(q){const gone=all().filter(t=>same(t,q));for(const t of gone){T.delete(t.id);drop(PRE+t.id)}if(!q){for(const k of keys())if(k.startsWith(PRE))drop(k);gave=false}if(!q?.ids)forget(q,gone);tell('change')},
 on(k,f){(hear[k]||(hear[k]=[])).push(f);return()=>{hear[k]=hear[k].filter(x=>x!==f)}},
 get saving(){return saving},
 /** True when the browser lets the site keep nothing at all. Otherwise 'no' means it is full. */
 get blocked(){return!box||!keys().length},
 file(){const d=new Date,two=n=>String(n).padStart(2,'0');return`frostline-${api.who().name.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'record'}-${d.getFullYear()}-${two(d.getMonth()+1)}-${two(d.getDate())}.txt`},
 after(box,q){help(A=>A.put(box,q))},
 /** The file, as a download. */
 download(){help(A=>A.save())},
 when};
root.Record=api;api.school=school();scan();old();if(had)take(had);saving=!box||!put(META,JSON.stringify(meta()))?'no':gave?'full':'yes';
if(root.addEventListener){
 root.addEventListener('storage',e=>{if(e.key===null)scan();else if(e.key.startsWith(PRE)){const t=clean(parse(e.newValue)),h=t&&T.get(t.id);if(t)know(h?join(h,t):t);else if(!e.newValue)T.delete(e.key.slice(PRE.length))}else if(e.key!==META)return;tell('change')});
 for(const k of ['pointerdown','keydown','wheel','scroll'])root.addEventListener(k,()=>beat(),{passive:true,capture:true});
 doc?.addEventListener('visibilitychange',()=>{if(doc.hidden){beat(false);hand?.pause()}else mark=tick()});
 root.addEventListener('pagehide',()=>hand?.pause());root.addEventListener('pageshow',e=>{if(e.persisted){mark=tick();scan();tell('change')}})}
if(typeof module==='object'&&module.exports)module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
