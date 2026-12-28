/* What a record means: names, first and best, sections, weak skills and what fixes them, a teacher's list, and the spreadsheet. Run: node tests/tally.js */
'use strict';
const assert=require('assert'),fs=require('fs'),path=require('path'),root=path.join(__dirname,'..');
globalThis.window=globalThis;require(path.join(root,'catalog.data.js'));const R=require(path.join(root,'record.js')),Y=require(path.join(root,'tally.js'));
let n=0;const eq=(a,b,m)=>{assert.deepStrictEqual(a,b,m);n++},ok=(a,m)=>{assert.ok(a,m);n++};
const DAY=864e5,T0=new Date(2026,11,1,10).getTime();let k=0;
const Try=(kind,ref,items,o={})=>{const right=items.filter(i=>i.ok).length;k++;return{id:'t'+k,kind,ref,title:o.title||ref,of:items.length,start:T0+k*DAY,end:o.open?0:T0+k*DAY+6e5,used:600,n:k,items,right,done:items.length,score:o.score??(items.length?Math.round(100*right/items.length):null),open:!!o.open,...o}};
const It=(id,okay,skill='')=>({id,ok:!!okay,tries:okay?1:2,skill});

/* every entry of the catalog opens a page that is there */
for(const [key,c] of Object.entries(Catalog)){ok(c.t&&c.h&&c.g,key);const page=c.h.split(/[?#]/)[0];ok(fs.existsSync(path.join(root,page.startsWith('course/')?'src/course':page==='simulator.html'?'src/simulator.html':'src/'+page))||/^(inside|practice)/.test(page),key+' opens '+page);ok(!/\u2014/.test(c.t),'no long dash in '+key);ok(!/\\|&#?\w+;/.test(c.t+(c.a||'')),'no code in the name of '+key+': '+c.t)}
for(const [id,q] of Object.entries(Asks)){ok(Topics[q[1]],id+' has a topic');if(q[3])ok(Catalog['lesson/'+q[3]],id+' has a lesson')}
for(const t of Object.values(Topics))ok(!t.l||Catalog['lesson/'+t.l],t.t);
/* a call number hides the fault the catalog says it does */
{const F=['leak','over','filter','condenser','drier','valves','air','bulb'],src=fs.readFileSync(path.join(root,'faults/faults.js'),'utf8'),rule=/const byNumber=n=>([^\n]*);/.exec(src);ok(rule,'faults.js still has byNumber');
 const at=new Function('X','n','return '+rule[1]);let calls=0;for(const [key,c] of Object.entries(Catalog)){const m=/^fault\/call-(\d+)$/.exec(key);if(m){calls++;eq(c.a,Catalog['fault/'+at({KEYS:F},+m[1])].t,key)}}eq(calls,8)}

/* names */
eq(Y.thing('lesson','cycle').t,Catalog['lesson/cycle'].t);eq(Y.thing('check','cycle').h,'course/cycle.html');ok(Y.thing('check','cycle').t.startsWith('Questions: '));
eq(Y.thing('fault','call','Service call 417').t,'Service call 417');eq(Y.thing('fault','call-417').t,'Any service call');eq(Y.thing('lab','my-own-room','A room').h,'design.html#my-own-room');
eq(Y.thing('lab','x" onclick="alert(1)').h,'','nothing odd goes into an address');eq(Y.thing('nonsense','a').h,'');eq(Y.words('find-the-pump'),'Find the pump');
eq(Y.span(0),'');eq(Y.span(20),'under 1 min');eq(Y.span(600),'10 min');eq(Y.span(3600),'1 h');eq(Y.span(4000),'1 h 7 min');eq(Y.esc('<b a="1">\'&'),'&lt;b a=&quot;1&quot;&gt;&#39;&amp;');

/* first and best */
const A=[Try('lesson','cycle',[It('cycle/find-the-pump',0),It('cycle/the-big-drop',1)]),Try('lesson','cycle',[It('cycle/find-the-pump',1),It('cycle/the-big-drop',1)]),Try('lesson','heat',[It('heat/a',1)],{open:true}),Try('lesson','cycle',[It('cycle/find-the-pump',0)],{left:true}),Try('check','heat',[It('heat/check-1',1)])];
{const r=Y.rows(A);eq(r.map(x=>x.key),['lesson/heat','check/heat','lesson/cycle'],'in the order of the course');const c=r[2];eq([c.first.score,c.best.score,c.gain,c.done,c.tries.length],[50,100,50,2,3]);ok(r[0].open&&!r[0].best);eq(Y.lessons(A).done,['lesson/heat','lesson/cycle'],'the written questions count as the lesson');eq(Y.lessons(A).all.length,25);eq(Y.lessons([]).all.length,25);
 const S=Try('lesson','con-falls',[It('con-falls/a',1)]);eq(Y.lessons([S]).all.length,33,'only safety begun: only safety counts');eq(Y.lessons([...A,S]).all.length,58,'both begun: both count')}
eq(Y.groups(Y.rows(A)).map(g=>g.name),['The cycle']);

/* the exam: what was right the first time, what is right now, and a mock exam by section */
const ids=s=>Object.keys(Asks).filter(i=>i.startsWith(s+'-')).slice(0,25),mock=(a,b)=>[...ids('core').map((i,j)=>It('exam/'+i,j<a)),...ids('type2').map((i,j)=>It('exam/'+i,j<b))];
const X=[Try('exam','core',[It('exam/core-01',0),It('exam/core-02',1)]),Try('exam','misses',[It('exam/core-01',1)]),Try('mock','core+type2',mock(18,17)),Try('mock','core+type2',mock(24,20),{left:true})];
{const e=Y.exam(X),c=e.sections[0];eq(c.seen,25);eq(e.mocks.length,1,'a mock exam nobody finished does not count');eq(e.mocks[0].parts.map(p=>[p.s,p.right,p.of,p.need,p.pass]),[['core',18,25,18,true],['type2',17,25,18,false]]);eq(e.best.core.right,18);ok(e.sections[1].seen===0&&e.sections[1].all>0)}
eq(Y.parts({items:[],place:{parts:{core:[20,25],type1:[1,0],hack:[9,9],type3:'x'}}}).map(p=>p.s),['core'],'an old mock exam, and no nonsense from a file');for(const v of [[1e9,1],[1e9,1e9],[-3,25],[20.5,25],['20','25'],[NaN,25],[],[20]])eq(Y.parts({items:[],place:{parts:{core:v}}}),[],'no score like '+v);
eq(Y.missed([Try('exam','core',[It('exam/core-01',0),It('exam/core-02',0)]),Try('exam','misses',[It('exam/core-01',1)])]),['core-02']);

/* skills: the topic or the lesson stands in until a question has a skill. The skills here are made up, so the site's own do not mix in */
{const s=Y.skills([...A,...X]),pump=s.find(x=>x.id==='thing:lesson/cycle');ok(pump.learn.h.startsWith('course/cycle.html'));const t=s.find(x=>x.id==='topic:core.ozone');ok(t&&t.strand==='Core'&&t.drill.h==='exam.html#topic=core.ozone');
 const list=Y.strands(s);ok(list.length>=3);eq(list.reduce((a,b)=>a+b.list.length,0),s.length);ok(s.every((x,i)=>!i||{weak:0,fair:1,strong:2}[s[i-1].level]<={weak:0,fair:1,strong:2}[x.level]),'weak ones first')}
Object.assign(globalThis,{Strands:{cyc:'The cycle',rec:'Recovery'},Skills:{'cyc-02':{can:'Name the four main parts',strand:'cyc'},'rec-01':{can:'Pick the right cylinder',strand:'rec'}},Teach:{'cyc-02':[['lesson/cycle','find-the-pump']],'rec-01':[['bench/bench-recover','pick-a-cylinder']]}});for(const q of Object.values(Asks))q[2]='';Asks['core-41'][2]='rec-01';
{const s=Y.skills([Try('lesson','cycle',[It('cycle/find-the-pump',0,'cyc-02')]),Try('exam','core',[It('exam/core-41',0)]),Try('lesson','cycle',[It('cycle/x',1,'gone-99')])]),a=s.find(x=>x.id==='cyc-02'),b=s.find(x=>x.id==='rec-01');
 eq([a.name,a.strand,a.level,a.learn.h],['Name the four main parts','The cycle','weak','course/cycle.html#find-the-pump']);eq([b.learn.h,b.drill.h],['bench.html#recover','exam.html#only=core-41'],'a bench part has an address of its own');ok(s.find(x=>x.id==='thing:lesson/cycle'),'a skill that is gone falls back to its lesson');
 eq(Y.strands(s)[0].name,'The cycle');eq(Y.next([Try('lesson','cycle',[It('cycle/find-the-pump',0,'cyc-02')])],2).map(x=>x.h),['course/cycle.html#find-the-pump','course/heat.html']);
 /* The card at the top sends the student to one step of a lesson. The other steps of that lesson are not a new thing to do. */
 const S=globalThis.Skills,L=globalThis.Teach;globalThis.Skills={...S,'cyc-07':{can:'Follow the oil',strand:'cyc'}};globalThis.Teach={...L,'cyc-07':[['lesson/cycle','the-big-drop']]};
 const two=[Try('lesson','cycle',[It('cycle/find-the-pump',0,'cyc-02'),It('cycle/the-big-drop',0,'cyc-07')])],first=Y.next(two,1)[0],rest=Y.next(two,4,first.h);ok(first.h.startsWith('course/cycle.html#')&&rest.length===4,'a card and four more');ok(!rest.some(x=>x.h.startsWith('course/cycle.html')),'the lesson on the card is not in the list as well');
 ok(Y.next(two,4,'exam.html#mock').some(x=>x.h.startsWith('course/cycle.html')),'a page that is not a lesson takes nothing out');globalThis.Skills=S;globalThis.Teach=L}

/* a teacher's list goes into an address and comes back the same */
{const L={list:['lesson/cycle','lesson/superheat','bench/bench-recover','fault/call-417','fault/system-house-filter','mock/core+type2','exam/core.ozone','walk/hospital'],due:'2027-01-15',class:'HVAC 101 & friends #2, día'},h=Y.list.hash(L),b=Y.list.read('https://x.test/report.html'+h);eq({list:b.list,due:b.due,class:b.class,lost:b.lost},{...L,lost:0});ok(h.length<230,h);
 eq(Y.list.read('#list=cycle,heat').list,['lesson/cycle','lesson/heat']);eq(Y.list.read('#list=lesson/cycle,lesson/gone,javascript:alert(1)').lost,2);for(const x of ['','#','#list=','#due=2027-01-01','#list=%E0%A4%A','#list=gone'])eq(Y.list.read(x),null,x);eq(Y.list.read('#list=cycle&due=soon').due,'');
 const every=Object.keys(Catalog).filter(k=>!Catalog[k].r);eq(Y.list.read(Y.list.hash({list:every})).list,every,'everything at once')}
{const due='2026-12-02',S=(k,t)=>Y.list.state(k,t,due);eq(S('lesson/cycle',A).state,'done');eq([S('lesson/cycle',A).score,S('lesson/cycle',A).late],[100,false]);eq(S('lesson/heat',[A[2]]).state,'started');eq(S('lesson/loads',A).state,'todo');ok(Y.list.state('lesson/cycle',A,'2026-11-30').late);
 const call=Try('fault','leak',[It('fault/leak/name',1)],{place:{call:417}}),house=Try('fault','system-house-fan',[It('system-house-fan/cause',1)]);eq([S('fault/call-417',[call]).state,S('fault/call-418',[call]).state,S('fault/call',[call]).state,S('fault/call',[house]).state,S('fault/system-house-fan',[house]).state],['done','todo','done','todo','done']);
 eq([S('mock/core+type2',X).state,S('mock/core+type1',X).state],['done','todo']);const all=Try('mock','core+type1+type2+type3',mock(20,20));eq(S('mock/core+type1',[all]).state,'done','Universal covers Core and Type I')}

/* what a teacher gave them comes before the usual order of lessons, and one place stays free for what went badly */
{const S=window.Skills,L=window.Teach;window.Skills={'cyc-02':{can:'Say what the pump does',strand:'cycle'}};window.Teach={};const t=[Try('lesson','cycle',[It('cycle/find-the-pump',0,'cyc-02')])],work=['lesson/cycle','lesson/recovery','lesson/charging','exam/core','lesson/tubing'].map(k=>Y.list.state(k,t));
 eq(Y.next(t,4,'',work).slice(0,3).map(x=>x.h),['course/recovery.html','course/charging.html','exam.html#section=core']);ok(!Y.next(t,9,'',work).some(x=>/teacher/.test(x.why)&&/cycle/.test(x.h)),'what is done is not given again');eq(Y.next(t,2),Y.next(t,2,'',[]));window.Skills=S;window.Teach=L}
/* the spreadsheet */
eq(Y.csv([['Name','Score'],['Lee, "J"',88],['=HYPERLINK("http://x")','-5'],['line\nbreak',null]]),'\uFEFFName,Score\r\n"Lee, ""J""",88\r\n"\'=HYPERLINK(""http://x"")",\'-5\r\nline break,\r\n');
/* A file may use names that every JavaScript object already has, or put markup in an id. Nothing of it may come out as something we made. */
{const had=window.Skills;window.Skills={...had};const now=Date.now(),mk=(kind,ref,skill,i)=>({id:'x'+i,kind,ref,title:'t',start:now-1e5,end:now-5e4,used:5,done:3,right:0,score:0,n:i,items:[{id:kind+'/'+ref,skill,ok:false},{id:'exam/__proto__',skill,ok:false},{id:'exam/constructor',skill:'constructor',ok:false},{id:'exam/x"><img src=x>',skill:'<b>',ok:false}]});
 const bad=[mk('constructor','constructor','__proto__',1),mk('lesson','__proto__','constructor',2),mk('mock','__proto__+constructor','toString',3),mk('exam','constructor','valueOf',4)];
 for(const r of Y.rows(bad)){assert.strictEqual(typeof r.thing.g,'string');assert.strictEqual(typeof r.thing.h,'string');assert.strictEqual(typeof r.thing.t,'string');n+=3}
 assert.deepStrictEqual(Y.missed(bad),[]);assert.deepStrictEqual(Y.skills(bad),[]);assert.strictEqual({}.right,undefined);for(const g of Y.groups(Y.rows(bad)))assert.strictEqual(typeof g.name,'string');n+=4;window.Skills=had}
/* practice on single steps, calls by number, and what a list says */
{const part=Try('lesson','cycle',[It('cycle/a',1),It('cycle/b',1)],{left:true}),whole=Try('lesson','cycle',[It('cycle/a',0),It('cycle/b',1)]);part.part=true;part.score=null;
 const [r]=Y.rows([whole,part]);eq([r.tries.length,r.practice,r.best.score,r.first.score,r.used],[1,1,50,50,1200],'practice is no try of the whole lesson, but its time counts');eq(Y.rows([part]),[],'practice alone is no row');eq(Y.list.state('lesson/cycle',[part]).state,'todo');eq(Y.lessons([part]).done,[]);
 const c12=Try('fault','call',[],{open:true,place:{call:12,checks:3}}),c31=Try('fault','call',[],{open:true,place:{call:31,checks:1}}),leak=Try('fault','leak',[It('fault/leak/name',1)],{place:{call:9}});eq(Y.rows([c12,c31,leak]).map(r=>[r.key,r.tries.length]).sort(),[['fault/call-12',1],['fault/call-31',1],['fault/leak',1]],'two calls left open are two rows, a finished one goes by its fault');
 eq([Y.on(c12),Y.at(c12).say,Y.at(c31).say],['faults.html?call=12','3 checks made','1 check made'])}
/* where an open try stands, and the address that goes on with it */
{const O=(kind,ref,done,of,place,items)=>({id:'o-1',kind,ref,title:ref,of,done,right:0,items:items||[],score:null,open:true,end:0,start:T0,used:1,n:1,...(place?{place}:{})}),say=t=>[Y.at(t).say,Math.round(100*Y.at(t).part),Y.on(t),Y.keeps(t)];
 eq(say(O('lesson','cycle',3,8,{step:4,of:13})),['Step 5 of 13',31,'course/cycle.html',true]);eq(say(O('check','cycle',2,4,{solved:'1.3'})),['2 of 4 questions answered',50,'course/cycle.html#check',true]);
 eq(say(O('mock','core+type2',30,50,{at:44,done:30,of:50,run:'core-01:0123:1'})),['30 of 50 answered',60,'exam.html#exam=o-1',true],'how many are answered, not the question they stand on');eq(say(O('mock','core',0,25,{at:2})),['0 of 25 answered',0,'exam.html#exam',false],'an old one without its paper cannot go on');
 eq(say(O('exam','core',12,42)),['12 of 42 questions answered',29,'exam.html#section=core',true]);eq(say(O('exam','core.ozone',2,6))[2],'exam.html#topic=core.ozone');eq(say(O('exam','walk.loop',2,6))[2],'exam.html#walk=loop');eq(say(O('exam','only',1,3,{only:'core-01,type1-04,core-09'}))[2],'exam.html#only=core-01,type1-04,core-09');eq(say(O('exam','only',1,3,{only:'"><img src=x>'}))[2],'exam.html#misses','nothing odd gets into an address');eq(say(O('exam','misses',1,9)).slice(2),['exam.html#misses',false]);
 eq(say(O('bench','bench-job',5,28,{step:5,of:28,job:{}})),['5 of 28 steps done',18,'bench.html#job',true]);eq(say(O('bench','bench-job',5,28,{step:5}))[3],false);eq(say(O('bench','bench-recover',2,6,{step:3,of:9})),['Step 4 of 9',33,'bench.html#recover',true]);
 eq(say(O('lab','accommodate',9,0,{checks:2,left:4})),['4 things left to fix',0,'design.html#accommodate',false],'the drawing is in another browser');eq(say(O('sim','job-2',2,5,{step:2,of:5})),['Step 3 of 5',40,'simulator.html',false].map((v,i)=>i===2?Y.thing('sim','job-2').h:v));eq(say(O('walk','hospital',4,11)),['4 of 11 questions answered',36,Y.thing('walk','hospital').h,true]);eq(Y.at(O('lesson','cycle',0,0,{step:3})).say,'');
 globalThis.localStorage={getItem:k=>({'frostline-studio-1':'{"work":{"accommodate":{"items":[]}}}','frostline-608-1':'{"progress":[null,{"step":2}],"career":{"current":{"id":7}}}'})[k]||null};eq([O('lab','accommodate',9,0,{left:4}),O('lab','budget',1,0,{left:1}),O('sim','job-2',2,5,{step:2,of:5}),O('sim','job-1',2,5,{step:2,of:5}),O('sim','calls',0,1,{call:7,step:2,of:5}),O('sim','calls',0,1,{call:8,step:2,of:5}),O('sim','questions',3,8,{set:'1.2'}),O('sim','coach',1,3)].map(Y.keeps),[true,false,true,false,true,false,true,false],'work that a tool keeps itself goes on only in the browser that has it');delete globalThis.localStorage;
 const n=Y.next([O('exam','core',12,42)],2)[0];eq([n.t,n.h],['Practice exam: '+Catalog['exam/core'].t,'exam.html#section=core'],'an exam section says that it is one');eq(Y.next([O('exam','core',12,42)],1,'exam.html#section=core')[0].h===n.h,false,'what the page shows already is not said twice')}
/* a list: what is due first comes first, and a mock exam that was not passed is not a clean check */
{const h=(l,due)=>Y.list.hash({list:l,due,class:''}),lists=[h(['lesson/cycle'],'2027-03-01'),h(['lesson/heat','lesson/cycle'],''),h(['lesson/cycle','lesson/loads'],'2027-01-10'),'#list=gone'],done=Try('lesson','cycle',[It('cycle/a',1)]),all=Y.list.all(lists,[done]);eq(all.map(l=>[l.due,l.done,l.left.length]),[['2027-01-10',1,1],['',1,1],['2027-03-01',1,0]],'due first, then without a day, finished lists last');
 const items=(s,r)=>Array.from({length:25},(_,i)=>It(`exam/${s}-${String(i+1).padStart(2,'0')}`,i<r)),st=(...t)=>Y.list.state('mock/core+type1',t),bad=st(Try('mock','core+type1',[...items('core',24),...items('type1',15)]));eq([bad.state,bad.score,Y.list.mark(bad),Y.list.say(bad)],['done',78,'weak','Type I 15 of 25, not passed'],'78 percent, and still one section short');
 const later=st(Try('mock','core+type1',[...items('core',24),...items('type1',15)]),Try('mock','core+type1',[...items('core',10),...items('type1',19)]));eq([Y.list.mark(later),Y.list.say(later)],['strong','Passed: Core 24/25, Type I 19/25'],'each section counts by its best try, as on the real test');
 const q=Y.list.state('lesson/cycle',[Try('check','cycle',[It('cycle/check-1',1),It('cycle/check-2',0),It('cycle/check-3',1)])]);eq([q.state,q.by,Y.list.mark(q),Y.list.say(q)],['done','check','weak','Only the written questions, best 67%']);const ok4=Y.list.state('lesson/cycle',[Try('check','cycle',[It('cycle/check-1',1),It('cycle/check-2',1),It('cycle/check-3',1)])]);eq(Y.list.mark(ok4),'fair','all right, and still only the written questions');const l=Y.list.state('lesson/cycle',[Try('check','cycle',[It('cycle/check-1',1)]),Try('lesson','cycle',[It('cycle/a',0),It('cycle/b',1)])]);eq([l.by,l.score,Y.list.mark(l)],['',50,'weak'],'the lesson itself says more than its written questions');const g=Y.list.state('lesson/cycle',[Try('lesson','cycle',[It('cycle/a',1),It('cycle/b',1),It('cycle/c',1),It('cycle/d',0)])]);eq([g.score,Y.list.mark(g)],[75,'strong']);
 eq(['todo','started'].map(s=>Y.list.mark({state:s,short:[],parts:[],by:''})),['none','fair'])}
/* skills one lesson fixes are one thing to do */
{const had=[window.Skills,window.Teach];window.Skills={'cyc-03':{can:'Say what the pump does',strand:'cycle'},'cyc-05':{can:'Follow the pressure',strand:'cycle'}};window.Teach={};const t=Try('lesson','cycle',[It('cycle/a-hotter-day',0,'cyc-03'),It('cycle/the-way-back',0,'cyc-05')]),n=Y.next([t],4);
 eq([n[0].h,n[0].skills.length,n[0].why],['course/cycle.html#the-way-back',2,'2 weak skills: Follow the pressure. Say what the pump does']);eq(n.filter(x=>x.h.startsWith('course/cycle')).length,1);[window.Skills,window.Teach]=had}
/* an old answer that was wrong once and right the last time is not a miss */
{const t=Try('exam','before',[It('exam/core-41',0),It('exam/core-02',0)]);t.items[0].now=true;eq(Y.missed([t]),['core-02']);const s=Y.exam([t]).sections[0];eq([s.seen,s.first,s.now],[2,0,1])}
/* the list that says which question asks for which skill (src/assign.json, by way of skills.data.js) */
{const was={Skills:globalThis.Skills,Strands:globalThis.Strands,Assign:globalThis.Assign};
 globalThis.Strands={job:'Service calls',shp:'The shop'};globalThis.Skills={'job-1':{strand:'job',can:'Prove a fault'},'job-2':{strand:'job',can:'Say what a repair needs'},'job-3':{strand:'job',can:'Not taught here yet',gap:true},'shp-1':{strand:'shp',can:'Keep the eyewash clear'}};
 globalThis.Assign={'job-1':'fault/leak/name system-house-filter/cause sim/job-1/1','job-2':'cycle/find-the-pump exam/core-01','shp-1':'lab/inspect/eyewash-travel','gone-9':'heat/a'};
 const of=(id,skill='')=>Y.skillOf(It(id,1,skill));
 eq([of('fault/leak/name'),of('system-house-filter/cause'),of('sim/job-1/1'),of('lab/inspect/eyewash-travel'),of('exam/core-01')],['job-1','job-1','job-1','shp-1','job-2'],'every kind of answer has its skill');
 eq(of('cycle/find-the-pump','shp-1'),'job-2','the list is right when the question says something else');eq(of('cycle/find-the-pump/more-2'),'job-2','a follow-up has the skill of its step');eq(of('cycle/find-the-pump/more-2','shp-1'),'shp-1','unless it says its own');
 eq(of('heat/a'),'thing:lesson/heat','a skill that is not on the list is not used');eq(of('__proto__'),'thing:lesson/__proto__');eq(of('sim/q-3'),'');
 const l=Y.strands(Y.skills([Try('fault','leak',[It('fault/leak/name',1)]),Try('lab','inspect',[It('lab/inspect/eyewash-travel',0)])]));eq(l.map(x=>[x.name,x.all,x.weak]),[['Service calls',2,0],['The shop',1,1]],'a skill the site does not teach yet is not in the total');
 Object.assign(globalThis,was)}

/* how the skills grew */
{const on=(day,ref,oks,o={})=>{const t=Try('lesson',ref,oks.map((x,i)=>It(ref+'/s-'+i,x)),o);t.start=new Date(2026,11,day,9).getTime();t.end=t.start+6e5;return t};
 let g=Y.growth([on(1,'cycle',[1,0,0]),on(1,'heat',[1,1,1]),on(3,'cycle',[1,1,1,1])]);eq(g.by,'day');eq(g.list.map(x=>[new Date(x.at).getDate(),x.strong,x.fair,x.weak,x.right,x.done]),[[1,1,0,1,4,6],[3,2,0,0,4,4]],'one entry a day, and where every skill stood at the end of it');
 eq(Y.growth([on(1,'cycle',[1])]).list,[],'one day is not a line');eq(Y.growth([]).list,[]);
 const undated=on(2,'cycle',[1]);undated.start=undated.end=5;eq(Y.growth([undated,on(3,'heat',[1]),on(4,'heat',[1]),undated]).list.map(x=>x.done),[2,2],'work without a date belongs to the work beside it');
 const back=on(1,'heat',[1]);g=Y.growth([on(5,'cycle',[1]),back,on(6,'cycle',[1])]);eq(g.list.map(x=>[new Date(x.at).getDate(),x.done]),[[5,2],[6,1]],'a clock that ran backward does not make a day of its own');
 g=Y.growth(Array.from({length:20},(_,i)=>on(i+1,'cycle',[1])));eq(g.by,'week');ok(g.list.length<5&&g.list.reduce((a,x)=>a+x.done,0)===20,'many days become weeks');ok(new Date(g.list[0].at).getDay()===0)}

console.log(`tally: ${n} checks passed`);
