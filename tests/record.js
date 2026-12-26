/* The student's record, tried hard: a full browser, a blocked one, two tabs, a clock that jumps, broken entries and broken files. Run: node tests/record.js */
'use strict';
const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('assert');
const SRC=fs.readFileSync(path.join(__dirname,'../record.js'),'utf8');
let checks=0;const ok=(v,m)=>{checks++;assert.ok(v,m)},eq=(a,b,m)=>{checks++;assert.deepStrictEqual(JSON.parse(JSON.stringify(a??null)),b,m)};

/** One browser: what it keeps, how much fits, and its open tabs. */
function browser({room=Infinity,blocked=false,data={}}={}){
 const m=new Map(Object.entries(data)),tabs=[];let clock=Date.UTC(2026,11,23,15),mono=0;
 const size=()=>[...m].reduce((a,[k,v])=>a+k.length+v.length,0),B={m,tabs,size,get room(){return room},set room(v){room=v},
  tell(from,key,newValue){for(const t of tabs)if(t!==from)t.fire('storage',{key,newValue})},
  pass(sec,wall=sec){mono+=sec*1000;clock+=wall*1000},jump(ms){clock+=ms},set clock(v){clock=v},get clock(){return clock},
  /** pass: what a school's system says when it opens the page. framed: the page stands inside a course page. */
  tab({pass=null,framed=false}={}){
   const on={},t={hidden:false,fire(k,e={}){for(const f of on[k]||[])f(e)}};
   const store={getItem:k=>m.has(String(k))?m.get(String(k)):null,setItem(k,v){k=String(k);v=String(v);if(size()-(m.has(k)?k.length+m.get(k).length:0)+k.length+v.length>room){const e=new Error('full');e.name='QuotaExceededError';throw e}m.set(k,v);B.tell(t,k,v)},removeItem(k){if(m.delete(k))B.tell(t,k,null)},key:i=>[...m.keys()][i]??null,get length(){return m.size}};
   const doc={get hidden(){return t.hidden},addEventListener(k,f){(on['doc:'+k]||(on['doc:'+k]=[])).push(f)}};
   class Clock extends Date{constructor(...a){a.length?super(...a):super(clock)}static now(){return clock}}
   const w={document:doc,performance:{now:()=>mono},addEventListener(k,f){(on[k]||(on[k]=[])).push(f)},console:{error(e){t.errors.push(e)}}};t.errors=[];
   Object.defineProperty(w,'localStorage',{get(){if(blocked)throw new Error('SecurityError');return store}});
   if(pass){const hold=new Map;Object.assign(w,{location:{pathname:'/course/cycle.html',search:'',hash:'#school='+Buffer.from(JSON.stringify(pass)).toString('base64url')},history:{replaceState(a,b,to){t.at=to}},parent:framed?{}:null,sessionStorage:{getItem:k=>hold.get(k)??null,setItem:(k,v)=>{hold.set(k,v)}}});w.parent??=w;Object.assign(doc,{currentScript:{src:'https://x/record.js'},createElement:()=>({}),head:{append(){}}})}
   vm.runInContext(SRC,vm.createContext({window:w,Date:Clock,console,atob,TextDecoder,Uint8Array}));t.R=w.Record;t.hide=()=>{t.hidden=true;t.fire('doc:visibilitychange')};t.show=()=>{t.hidden=false;t.fire('doc:visibilitychange')};tabs.push(t);return t}};
 return B}
const lesson={kind:'lesson',ref:'cycle',title:'Follow the refrigerant',of:3},bare=l=>JSON.parse(JSON.stringify(l)).map(({n,...t})=>t);   // n is only this browser's own count

{ // An ordinary lesson.
 const b=browser(),{R}=b.tab(),heard=[];R.on('answer',(i,t)=>heard.push('a '+i.id+' '+t.done));R.on('end',t=>heard.push('e '+t.score));
 const a=R.begin(lesson);a.place({step:0});eq(R.tries().length,0,'opening a lesson leaves no trace');b.pass(20);a.answer({id:'cycle/one',skill:'cyc-01',ok:true,tries:1});b.pass(30);a.answer({id:'cycle/two',skill:'cyc-02',ok:false,tries:1}).answer({id:'cycle/two',skill:'cyc-02',ok:true,tries:3});a.place({step:2});
 let t=R.open('lesson','cycle').data;eq([t.right,t.done,t.score,t.open,t.used,t.place.step],[1,2,50,true,50,2]);eq(t.items[1],{id:'cycle/two',skill:'cyc-02',ok:false,tries:3},'the first answer counts, the tries add up');
 b.pass(10);a.answer({id:'cycle/three',skill:'cyc-02',ok:true,tries:1});a.end();t=R.tries({kind:'lesson',ref:'cycle'})[0];eq([t.right,t.done,t.score,t.open,t.used],[2,3,67,false,60]);eq(R.open('lesson','cycle'),null);eq(heard,['a cycle/one 1','a cycle/two 2','a cycle/three 3','e 67']);
 // Again, better. The best is the better one, and both stay.
 b.pass(60);const c=R.begin(lesson);for(const k of ['one','two','three'])c.answer({id:'cycle/'+k,skill:'cyc-0'+(k==='one'?1:2),ok:true,tries:1});c.end();eq(R.tries({ref:'cycle'}).map(t=>t.score),[67,100]);eq(R.best('lesson','cycle').score,100);
 const s=R.skills();eq([s['cyc-02'].seen,s['cyc-02'].right,s['cyc-02'].level,s['cyc-02'].miss.length],[4,3,'fair',0]);ok(R.when(R.tries()[0])>0);
}
{ // It picks up where they stopped, in a new page.
 const b=browser(),one=b.tab();one.R.begin(lesson).answer({id:'cycle/one',ok:true}).place({step:1});b.pass(5);one.fire('pagehide');const two=b.tab(),a=two.R.open('lesson','cycle');eq(a.data.place,{step:1});a.answer({id:'cycle/two',ok:true});a.end();eq(two.R.tries().map(t=>[t.done,t.used]),[[2,5]]);eq(two.R.last(),null);
}
{ // Starting again closes the one that was open. An empty one goes away.
 const b=browser(),{R}=b.tab();R.begin(lesson).place({step:2});R.begin(lesson).answer({id:'x',ok:true});eq(R.tries().length,1);R.begin(lesson).answer({id:'x',ok:false}).end();eq(R.tries().map(t=>[t.open,!!t.left,t.score]),[[false,true,100],[false,false,0]]);eq(R.best('lesson','cycle').score,0,'an unfinished try is not the best when a finished one exists');
}
{ // Two tabs, two lessons, answers in turn.
 const b=browser(),x=b.tab(),y=b.tab(),p=x.R.begin(lesson),q=y.R.begin({kind:'exam',ref:'core',title:'Core',of:9});for(let i=0;i<9;i++){p.answer({id:'p'+i,ok:i%2>0});q.answer({id:'q'+i,ok:true})}p.end();q.end();for(const t of [x,y,b.tab()])eq(t.R.tries().map(t=>t.done).sort(),[9,9]);
 // The same try in both.
 const p2=x.R.begin(lesson);p2.answer({id:'a',ok:true});const q2=y.R.open('lesson','cycle');q2.answer({id:'b',ok:false});p2.answer({id:'c',ok:true});q2.answer({id:'a',ok:false});eq(x.R.last().items.map(i=>[i.id,i.ok]),[['a',true],['b',false],['c',true]]);q2.end();p2.answer({id:'d',ok:true});p2.end();const t=b.tab().R.tries({kind:'lesson'}).pop();eq([t.done,t.right,t.open],[4,3,false]);
 // The tabs do not hear each other in time (no storage event): still nothing is lost.
 const quiet=browser(),m=quiet.tab(),n=quiet.tab();quiet.tell=()=>{};const a=m.R.begin(lesson);a.answer({id:'a',ok:true});n.fire('storage',{key:null});const c=n.R.open('lesson','cycle');c.answer({id:'b',ok:true});a.answer({id:'c',ok:true});c.answer({id:'d',ok:true});eq(quiet.tab().R.tries()[0].items.map(i=>i.id).sort(),['a','b','c','d']);
}
{ // Wiped in one tab while the other is still going.
 const b=browser(),x=b.tab(),y=b.tab(),a=x.R.begin(lesson);a.answer({id:'a',ok:true});y.R.wipe();eq(x.R.tries().length,0);a.end();eq(x.R.tries().length,0,'nothing to end');a.answer({id:'b',ok:true});eq(x.R.tries().map(t=>t.items.map(i=>i.id)),[['b']],'old answers stay gone');y.R.wipe({kind:'lesson',ref:'cycle'});x.hide();eq(b.tab().R.tries().length,0,'leaving the page does not bring it back');
}
{ // A blocked browser: it works until the page closes, and says so.
 const b=browser({blocked:true}),{R}=b.tab();eq(R.saving,'no');R.who({name:'Ana',class:'HVAC 101'});const a=R.begin(lesson);a.answer({id:'a',ok:true});a.answer({id:'b',ok:false});a.end();eq([R.tries().length,R.tries()[0].score,R.saving,R.who().name],[1,50,'no','Ana']);const f=R.save(),n=browser().tab().R;eq(n.load(f).added,1);eq(n.who(),{name:'Ana',class:'HVAC 101'});R.wipe();eq(R.tries().length,0);
}
{ // A full browser: old answers give way, totals stay, and the newest try is whole.
 const b=browser(),{R}=b.tab(),run=(n,good)=>{const a=R.begin({kind:'mock',ref:'core',title:'Mock exam',of:100});for(let i=0;i<100;i++)a.answer({id:'exam/core-'+i,skill:'s'+i%7,ok:i<good,tries:1});a.end()};
 run(1,40);const size=b.size();b.room=Math.round(size*2.6);run(2,60);const before=R.skills();run(3,80);ok(b.size()<=b.room);eq(R.saving,'full','new work is kept, old details are not');eq(b.tab().R.saving,'full','and it still says so the next time');eq(R.tries().map(t=>[t.score,t.done,t.items.length]),[[40,100,0],[60,100,100],[80,100,100]].map((x,i)=>i===1?[60,100,R.tries()[1].items.length]:x));eq(b.tab().R.tries().map(t=>t.score),[40,60,80]);ok(before.s0.seen<R.skills().s0.seen);eq(Object.values(R.skills()).reduce((a,s)=>a+s.seen,0),300,'no answer is forgotten in the totals');
 // No room at all: it goes on in memory and says so.
 b.room=b.size();run(4,90);for(let i=0;i<6;i++)run(5+i,90);ok(['full','no'].includes(R.saving));eq(R.tries().length,10);const c=browser({room:10}).tab().R;const a=c.begin(lesson);a.answer({id:'a',ok:true});a.answer({id:'b',ok:true});a.end();eq([c.tries().length,c.tries()[0].done],[1,2]);eq(c.saving,'no');eq(browser().tab().R.load(c.save()).added,1);
}
{ // A clock that jumps back a year in the middle, then ahead.
 const b=browser(),{R}=b.tab(),a=R.begin(lesson);b.pass(60);a.answer({id:'a',ok:true});b.jump(-365*864e5);b.pass(60);a.answer({id:'b',ok:true});a.end();let t=R.tries()[0];eq(t.used,120);ok(t.end>t.start);b.jump(400*864e5);R.begin(lesson).answer({id:'a',ok:false}).end();b.clock=Date.UTC(2026,11,24);R.begin({...lesson,ref:'heat'}).answer({id:'z',ok:true});eq(R.tries().map(t=>t.score),[100,0,100],'the order they were done in');eq(R.last().ref,'heat');eq(R.when(R.tries()[1]),0,'a date in the future is no date');ok(R.when(R.tries()[2])>0);
 // 1970: no battery in the clock.
 b.clock=5000;R.begin({...lesson,ref:'air'}).answer({id:'q',ok:true}).end();eq(R.when(R.tries({ref:'air'})[0]),0);
}
{ // Time counts only while the page is in front of them, and a long silence counts three minutes.
 const b=browser(),t=b.tab(),a=t.R.begin(lesson);b.pass(30);t.fire('pointerdown');b.pass(30);a.answer({id:'a',ok:true});t.hide();b.pass(5000);t.show();b.pass(10);a.answer({id:'b',ok:true});b.pass(9000);a.answer({id:'c',ok:true});a.end();eq(t.R.tries()[0].used,60+10+180);
}
{ // Broken and hostile entries.
 const b=browser({data:{'frostline-try-bad':'{"id":"bad","kind":','frostline-try-odd':'[1,2]','frostline-try-null':'null','frostline-try-num':'7','frostline-record-1':'nonsense','frostline-exam':'{"v":1,"q":[],"mocks":{}}','frostline-play-1':'"x"','frostline-608-1':'{"best":"***"}',other:'keep me',
  'frostline-try-ok':JSON.stringify({id:'ok',kind:'lesson',ref:'cycle',title:{a:1},of:'9',start:-4,end:1e400,used:'x',items:[null,{id:'a',ok:'yes',tries:-3},{id:'a',ok:true},{id:'b',ok:true,tries:1e9,skill:['x'],pick:-1},{ok:true},7],place:{step:1,deep:{a:[1]}},score:900,sum:{right:'q',done:null,skills:{__proto__:[1,2],k:'zz'}}})}}),t=b.tab(),R=t.R;
 eq(R.tries().length,1);const v=R.tries()[0];eq([v.title,v.of,v.start,v.used,v.score,v.items.map(i=>[i.id,i.ok,i.tries,i.skill])],['',0,0,0,100,[['a',false,1,''],['b',true,99,'']]]);ok(b.m.has('frostline-try-bad')&&b.m.get('other')==='keep me','what it cannot read it leaves alone');R.skills();R.save();R.begin(lesson).answer({id:'n',ok:true}).end();eq(t.errors,[]);eq(({}).polluted,null);
 const a=R.begin(lesson);a.answer({id:'__proto__',skill:'__proto__',ok:false});a.answer({id:'constructor',skill:'constructor',ok:true});eq(Object.keys(R.skills()).sort(),['__proto__','constructor']);
 // Callers that make mistakes do not stop a lesson.
 const z=R.begin({});z.answer();z.answer({ok:true});z.answer({id:7,ok:true});z.place(null);z.place({big:'x'.repeat(9000)});const loop={};loop.loop=loop;z.place(loop);z.end({score:NaN});R.begin().end();R.on('answer',()=>{throw new Error('listener')});R.begin(lesson).answer({id:'k',ok:true});eq(t.errors.length,1);ok(R.tries({kind:'other'}).length===1);
}
{ // Files: there and back, twice, cut short, changed, renamed, from Windows, and not ours.
 const b=browser(),{R}=b.tab();R.who({name:'  Zoë “Z” O’Neil 日本 ',class:'HVAC-101'});for(let i=0;i<30;i++){const a=R.begin({...lesson,ref:'l'+i%4});for(let j=0;j<=i%9;j++)a.answer({id:'l'+i%4+'/'+j,skill:'k'+j,ok:(i+j)%3>0,tries:1+(i+j)%3});if(i!==29)a.end()}
 const f=R.save(),r=R.read(f);ok(r.ok&&!r.changed);eq(r.tries,JSON.parse(JSON.stringify(R.tries())));eq(r.who.name,'Zoë “Z” O’Neil 日本');ok(r.saved>1e12);ok(f.split('\n').length>30,'a line for each try');
 const n=browser().tab().R;eq((({added,grew,same,changed})=>[added,grew,same,changed])(n.load(f)),[30,0,0,false]);eq((({added,grew,same})=>[added,grew,same])(n.load(f)),[0,0,30]);eq(bare(n.tries()),bare(R.tries()));eq(n.last().ref,R.last().ref);n.open('lesson',R.last().ref).answer({id:'more',ok:true}).end();const g=n.save();eq((({added,grew,same})=>[added,grew,same])(R.load(g)),[0,1,29],'home, school and home again');eq(R.last(),null);
 ok(!R.read('\uFEFF'+f.replace(/\n/g,'\r\n')).changed,'line ends and a mark at the start are harmless');ok(!R.read(JSON.stringify(JSON.parse(f),null,4)).changed);ok(R.read(f.replace('"ok":false','"ok":true')).changed);ok(R.read(f.replace('Zoë','Zoe')).changed);
 for(let i=1;i<f.length;i+=Math.ceil(f.length/97)){const c=R.read(f.slice(0,i));ok(!c.ok||c.changed,'cut at '+i)}
 for(const [x,w] of [['','empty'],['   ','empty'],[null,'empty'],[undefined,'empty'],['hello','broken'],['7','broken'],['null','broken'],['[]','not a Frostline'],['{"a":1}','not a Frostline'],['{"frostline":"record"}','not a Frostline'],['{"frostline":"record","v":9,"tries":[]}','newer']]){const c=R.read(x);ok(!c.ok&&c.why.includes(w),x+' '+c.why);ok(!R.load(x).ok)}
 // A small random change anywhere is noticed, or the file no longer opens.
 let s=7;const rnd=n=>(s=Math.imul(s,48271)>>>0)%n;for(let i=0;i<1500;i++){const p=rnd(f.length),c=String.fromCharCode(33+rnd(90));if(f[p]===c||/\s/.test(f[p]))continue;const x=R.read(f.slice(0,p)+c+f.slice(p+1));ok(!x.ok||x.changed,`changed at ${p}: ${f.slice(p-20,p+20)}`)}
 const evil={frostline:'record',v:1,who:{name:'=HYPERLINK("x")'.repeat(20),class:{}},tries:[{id:'../../x',kind:'lesson'},{id:'fine',kind:'lesson',ref:'cycle',n:1e300,end:5,items:Array(5000).fill({id:'<img src=x onerror=alert(1)>',ok:true})},...Array(50).fill('x')]},q=n.read(JSON.stringify(evil));ok(q.ok&&q.changed);eq([q.tries.length,q.tries[0].items.length,q.who.class,q.who.name.length<=60],[1,1,'',true]);ok(n.load(JSON.stringify(evil)).ok);n.begin(lesson).answer({id:'after',ok:true}).end();ok(n.tries().length>30);
}
{ // The old records come in once, stay where they are, and starting over clears them.
 const data={'frostline-course-1':JSON.stringify({heat:3,cycle:1,tubing:1}),'frostline-play-1':JSON.stringify({auto:false,cycle:{step:0,done:true,first:9,of:11},superheat:{step:4,done:false},'bench-recover':{step:0,done:true,first:5,of:6},junk:7}),'frostline-exam':JSON.stringify({v:1,q:{'core-01':{n:2,ok:1,need:1,last:1},'core-02':{n:1,ok:0,need:2,last:0},'core-03':{n:0}},mocks:[{t:Date.UTC(2026,11,20),used:1800000,sec:{core:[20,25],type2:[15,25]}},{t:'x'}],run:{ids:[]},clock:false}),
  'frostline-608-1':JSON.stringify({best:[3,0,2,0]}),'frostline-studio-1':JSON.stringify({work:{inspect:{done:true,at:Date.UTC(2026,11,21),items:[1,2]},budget:{done:false}}}),'frostline-faults-1':JSON.stringify({calls:3,found:{leak:2}}),'frostline-last-1':'{"lesson":"heat"}'},b=browser({data}),{R}=b.tab(),by=(k,r)=>R.tries({kind:k,ref:r})[0];
 eq([by('lesson','cycle').score,by('lesson','cycle').done,R.when(by('lesson','cycle'))],[82,11,0]);eq([by('lesson','heat').score,by('lesson','heat').open],[null,false]);eq([by('lesson','superheat').open,by('lesson','superheat').place.step],[true,4]);eq(by('bench','bench-recover').score,83);eq(by('exam','before').items.map(i=>[i.id,i.ok,!!i.now]),[['exam/core-01',false,true],['exam/core-02',false,false]],'one of two right, and the last one right');
 const m=by('mock','core+type2');eq([m.score,m.used,m.place.parts.core],[70,1800,[20,25]]);ok(R.when(m)>0);eq(R.tries({kind:'mock'}).length,1);eq(by('sim','job-3').score,67);eq(by('fault','leak').score,67);ok(R.when(by('lab','inspect'))>0);eq(R.last().ref,'superheat');
 for(const k in data)eq(b.m.get(k),data[k],k+' is untouched');const n=R.tries().length;eq(b.tab().R.tries().length,n,'only once');
 // A lesson from before goes on in the same try.
 R.open('lesson','superheat').answer({id:'superheat/x',ok:true}).end();eq(R.tries().length,n);
 R.wipe({kind:'lesson',ref:'cycle'});eq(JSON.parse(b.m.get('frostline-play-1')).cycle,null);eq(JSON.parse(b.m.get('frostline-course-1')),{heat:3,tubing:1});R.wipe();eq(R.tries().length,0);eq(JSON.parse(b.m.get('frostline-play-1')),{auto:false});eq(JSON.parse(b.m.get('frostline-exam')).clock,false);eq(JSON.parse(b.m.get('frostline-studio-1')).work.inspect,{at:Date.UTC(2026,11,21),items:[1,2]},'drawings stay');eq(b.tab().R.tries().length,0,'they do not come back');
}
{ // A file opened on another computer: the older records learn it too, so the lesson pages show it. They are never lowered.
 const b=browser(),{R}=b.tab(),a=R.begin(lesson);a.answer({id:'cycle/a',ok:true});a.answer({id:'cycle/b',ok:false});a.end();const p=R.begin({kind:'lesson',ref:'heat',title:'Heat',of:9});p.answer({id:'heat/a',ok:true});p.place({step:4});
 const f=R.begin({kind:'fault',ref:'call',title:'Service call 9',of:3});f.place({call:9});f.end({ref:'leak',title:'A leak',score:66.7});R.begin({kind:'bench',ref:'bench-recover',title:'x',of:3}).answer({id:'bench-recover/a',ok:true}).end();const file=R.save();
 const c=browser({data:{'frostline-course-1':'{"cycle":4}','frostline-play-1':'{"auto":false,"heat":{"step":2}}','frostline-faults-1':'{"calls":3,"found":{"leak":3}}'}}),t=c.tab();ok(t.R.load(file).ok);const g=k=>JSON.parse(c.m.get(k));
 eq(g('frostline-course-1').cycle,4,'a better score stays');eq([g('frostline-play-1').heat.step,g('frostline-play-1').auto,g('frostline-play-1')['bench-recover'].done,g('frostline-play-1').cycle.of],[4,false,true,lesson.of]);eq(g('frostline-faults-1'),{calls:3,found:{leak:3}});
 const d=browser().tab();d.R.load(file);eq(d.R.tries().length,4,'and they are not read back in as new tries');
}
{ // Starting an exam section over also clears what the exam page counts for it, and nothing else.
 const ex={v:1,q:{'core-01':{n:1,ok:1,need:0,last:1},'core-02':{n:1,ok:0,need:2,last:0},'type2-01':{n:1,ok:1,need:0,last:1}},mocks:[{t:Date.UTC(2026,11,20),used:9e5,sec:{core:[20,25],type2:[19,25]}},{t:Date.UTC(2026,11,21),used:9e5,sec:{core:[20,25],type1:[19,25]}}],run:{secs:['core','type2'],ids:[]}};
 const b=browser({data:{'frostline-exam':JSON.stringify(ex)}}),{R}=b.tab(),a=R.begin({kind:'exam',ref:'core',title:'Core',of:2});a.answer({id:'exam/core-01',ok:true});a.end();const now=()=>JSON.parse(b.m.get('frostline-exam'));
 R.wipe({kind:'exam',ref:'core'});eq(Object.keys(now().q),['core-02','type2-01']);R.wipe({kind:'mock',ref:'core+type2'});eq([now().mocks.length,now().run],[1,null]);R.wipe({kind:'mock'});eq(now().mocks.length,0);
}
{ // Going deeper never changes the score, and a finished lesson stays finished.
 const b=browser(),{R}=b.tab(),ends=[];R.on('end',t=>ends.push(t.score));const a=R.begin(lesson);for(const k of ['one','two','three'])a.answer({id:'cycle/'+k,skill:'k',ok:true});a.answer({id:'cycle/one/more-1',skill:'k',ok:false}).answer({id:'cycle/two/more-1',skill:'k',ok:false}).end();
 let t=R.tries()[0];eq([t.right,t.done,t.score,t.extra],[3,3,100,{right:0,done:2}],'the lesson is 3 of 3, and the extra questions stand apart');eq([R.skills().k.seen,R.skills().k.right],[5,3],'they still count for the skill');
 b.pass(60);const was=t.end;a.answer({id:'cycle/three/more-1',ok:true});t=R.tries()[0];eq([t.open,t.end,t.score,t.extra],[false,was,100,{right:1,done:3}],'a follow-up later does not open it again');eq([R.last(),R.open('lesson','cycle'),ends],[null,null,[100]]);
 const again=b.tab().R;eq(again.tries()[0].extra,{right:1,done:3});eq(bare(browser().tab().R.read(again.save()).tries),bare(again.tries()));
}
{ // One more on a question, days after the exam: it joins that exam, for the skill. The result, the time and the date stay.
 const b=browser(),{R}=b.tab(),heard=[];const a=R.begin({kind:'mock',ref:'core+type1',title:'Mock exam',of:2});b.pass(30);a.answer({id:'exam/core-01',skill:'k',ok:true,pick:2}).answer({id:'exam/core-02',skill:'k',ok:false,pick:0});b.pass(90);a.end();const was=bare(R.tries())[0];eq([was.right,was.done,was.score,was.used],[1,2,50,120]);
 b.pass(86400*3);const tab=b.tab(),S=tab.R;S.on('end',()=>heard.push('end'));const l=S.late(was.id);ok(l,'the exam is there in a new tab');b.pass(300);l.answer({id:'exam/core-02/more-1',skill:'k',ok:false,tries:1,pick:1}).answer({id:'exam/core-02/more-1',skill:'k',ok:true,tries:2,pick:0});
 const t=bare(S.tries())[0];eq(t.items.at(-1),{id:'exam/core-02/more-1',skill:'k',ok:false,tries:2,pick:1},'the first answer counts');eq(t.extra,{right:0,done:1});
 for(const k of ['right','done','score','used','start','end','open','place'])eq(t[k],was[k]??null,k+' stays');eq([S.skills().k.seen,S.skills().k.right,S.tries().length,heard],[3,1,1,[]],'the skill hears of it, and nobody hears of a finished exam');eq([S.last(),S.open('mock','core+type1')],[null,null]);
 eq([S.late('nobody'),S.late()],[null,null],'no such try');const o=R.begin({kind:'exam',ref:'core',title:'Core',of:2});o.answer({id:'exam/core-01',ok:true});eq(S.late(R.open('exam','core').data.id),null,'a try that is still open is not late');
}
{ // Practice on a few steps of a finished lesson: it feeds the skill and fixes the miss. The score stays, nothing is open, and nobody hears of a finished lesson.
 const b=browser(),{R}=b.tab(),ends=[];R.on('end',t=>ends.push(t.score));const a=R.begin({...lesson,of:4});'abcd'.split('').forEach((k,i)=>a.answer({id:'cycle/'+k,skill:'k',ok:i>2}));a.end();eq(R.misses('lesson','cycle'),{all:['cycle/a','cycle/b','cycle/c'],left:['cycle/a','cycle/b','cycle/c']});
 b.pass(9);const p=R.begin({...lesson,of:4,part:true});p.answer({id:'cycle/b',skill:'k',ok:true});p.answer({id:'cycle/c',skill:'k',ok:false});p.end();const t=R.tries().pop();eq([t.part,t.left,t.open,t.score,t.right,t.done],[true,true,false,null,1,2]);eq(R.misses('lesson','cycle').left,['cycle/a','cycle/c']);eq([R.best('lesson','cycle').score,ends,R.last(),R.open('lesson','cycle')],[25,[25],null,null]);eq(R.skills().k.seen,6);
 // The next whole try is a new one, and what it gets right is fixed too. Practice next to an open try leaves that try alone.
 const c=R.begin({...lesson,of:4});c.answer({id:'cycle/a',ok:true});eq(R.misses('lesson','cycle').left,['cycle/c']);R.begin({...lesson,part:true}).answer({id:'cycle/c',ok:true});ok(R.open('lesson','cycle')&&!R.misses('lesson','cycle').left.length);eq(R.misses('lesson','heat'),{all:[],left:[]});
 const f=R.save(),n=browser().tab().R;ok(!n.read(f).changed);n.load(f);eq(bare(n.tries()),bare(R.tries()));eq(n.tries().filter(t=>t.part).length,2);
}
{ // Home and school: each computer counts its own tries, so the dates decide what came first.
 const home=browser(),h=home.tab().R,go=(R,ref,marks)=>{const a=R.begin({kind:'lesson',ref,title:ref,of:marks.length});[...marks].forEach((m,i)=>a.answer({id:ref+'/'+i,skill:'k-'+ref,ok:m==='1'}));a.end()};home.clock=Date.UTC(2026,11,10,15);go(h,'heat','11111');go(h,'air','11111');go(h,'cycle','01010');
 const school=browser(),s=school.tab().R;school.clock=Date.UTC(2026,11,20,15);go(s,'cycle','11111');
 for(const [first,second] of [[h,s],[s,h]]){const c=browser(),R=c.tab().R;R.load(first.save());R.load(second.save());eq(R.tries({ref:'cycle'}).map(t=>t.score),[40,100],'the older one is the first try');eq(R.skills()['k-cycle'].level,'strong');eq(R.tries().map(t=>t.n),[1,2,3,4]);const w=c.tab().R;go(w,'cycle','11110');eq(w.tries({ref:'cycle'}).map(t=>t.score),[40,100,80],'and work done here comes after both')}
 const m=s.blend([h.read(h.save()).tries,s.tries()]);eq(m.filter(t=>t.ref==='cycle').map(t=>t.score),[40,100],'the class page puts two files of one student together the same way');
 // Begun at school, finished at home, begun again at school: the first one is finished on both.
 const x=browser(),X=x.tab().R,a=X.begin(lesson);a.answer({id:'cycle/a',ok:true});const y=browser(),Y=y.tab().R;Y.load(X.save());const o=Y.open('lesson','cycle');o.answer({id:'cycle/b',ok:true}).answer({id:'cycle/c',ok:true}).end();x.pass(60);X.begin(lesson).answer({id:'cycle/a',ok:false});eq(X.tries()[0].left,true);X.load(Y.save());eq(X.tries().map(t=>[t.done,!!t.left,t.open]),[[3,false,false],[1,false,true]]);
 // The same try with more answers in one copy is taken from that copy, whatever the counters say.
 const p=browser(),P=p.tab().R;P.begin(lesson).answer({id:'cycle/a',ok:true}).place({step:1});const q=browser(),Q=q.tab().R;Q.load(P.save());Q.open('lesson','cycle').answer({id:'cycle/b',ok:true}).place({step:2});for(let i=0;i<9;i++)P.open('lesson','cycle').place({step:1});P.load(Q.save());eq([P.last().done,P.last().place.step],[2,2]);
}
{ // A browser that fills up in the middle of a try says so. Work that is not kept is never called kept.
 const b=browser(),{R}=b.tab(),a=R.begin({...lesson,of:30});a.answer({id:'q0',ok:true});b.room=b.size()+300;for(let i=1;i<30;i++)a.answer({id:'q'+i,ok:true});a.end();eq(R.saving,'no');const kept=b.tab().R;ok(!kept.tries()[0]||kept.tries()[0].done<30);eq(browser().tab().R.load(R.save()).added,1,'the file has all of it');
 b.room=1e6;R.open('x','y');const c=R.begin(lesson);c.answer({id:'z',ok:true});eq(R.saving,'yes','room again');
 // A try that gave up its details, and the file from before: the details come back, and nothing is counted twice.
 const d=browser(),D=d.tab().R,run=k=>{const m=D.begin({kind:'mock',ref:'core',title:'m',of:50});for(let i=0;i<50;i++)m.answer({id:'exam/core-'+i,skill:'s',ok:i<40});m.end()};run();const file=D.save();d.room=Math.round(d.size()*1.6);run();eq(D.saving,'full');eq([D.tries()[0].items.length,D.tries()[0].done],[0,50]);d.room=1e6;D.load(file);eq([D.tries()[0].items.length,D.tries()[0].done,D.tries()[0].score],[50,50,80]);eq(D.skills().s.seen,100);
}
{ // Two values in an edited file that used to cost data.
 const {R}=browser().tab();for(const ref of ['heat','cycle','air'])R.begin({...lesson,ref}).answer({id:ref+'/a',ok:true}).end();const t=JSON.parse(R.save());t.tries[0].place={step:1,tries:[1]};t.tries.push({id:'noref',kind:'lesson',ref:'',items:[{id:'x',ok:true}],end:1.77e12});const n=browser().tab().R;ok(n.load(JSON.stringify(t)).ok);const f=n.read(n.save());ok(f.ok&&!f.changed,'the next file from there opens');eq(n.tries().length,3,'a try of nothing is left out');n.wipe({kind:'lesson',ref:''});eq(n.tries().length,3);n.wipe({ids:[n.tries()[0].id]});eq(n.tries().length,2);
}
{ // Numbers that cannot be true do not get in: more right than were asked, more answers in the skills than there were, a hundred days in one lesson, a file from the year 30,000.
 const {R}=browser().tab(),file=(tries,o={})=>R.read(JSON.stringify({frostline:'record',v:1,saved:1.798e12,who:{},tries,...o})),one=t=>file([{id:'a',kind:'lesson',ref:'cycle',end:1.797e12,...t}]).tries[0];
 eq(one({sum:{right:1e9,done:-4,more:['a'],skills:{x:[1,2],y:[1e9,1e9]}}}).sum,{right:0,done:0,more:[0,0],skills:{}});eq(one({sum:{right:30,done:20.4,more:[9,2],skills:{a:[9,5],b:[50,100],c:[1,1]}}}).sum,{right:20,done:20,more:[2,2],skills:{a:[5,5],b:[17,17]}});eq(one({used:1e300}).used,36e4);eq([1e300,-5,'soon',1.798e12].map(saved=>file([],{saved}).saved),[0,0,0,1.798e12]);
 // A small file made to keep the page busy for minutes: 5,000 tries that each say 300 skills with 999 answers.
 const many=Object.fromEntries(Array.from({length:300},(_,i)=>['s'+i,[999,999]])),l=file(Array.from({length:5000},(_,i)=>({id:'t'+i,kind:'lesson',ref:'cycle',end:1.797e12,sum:{right:1,done:9,skills:many}}))).tries,t0=process.hrtime.bigint(),s=R.skills(l);eq([Object.keys(s),s.s0.seen],[['s0'],45000]);ok(Number(process.hrtime.bigint()-t0)/1e6<1500);
}
{ // Starting everything over leaves nothing of the last person: name, typed answers, solved calls and the teacher's list go. Drawings and the switches stay.
 const b=browser({data:{'frostline-studio-1':'{"name":"Ana","last":"inspect","work":{"inspect":{"items":[1],"flags":[2],"analysis":"mine","process":"mine","log":[1],"done":true}}}','frostline-system-1':'{"d":{"house":{}},"solved":{"filter":true}}','frostline-lists-1':'["#list=heat"]','frostline-last-1':'{}','frostline-deeper-1':'{"noise":1}','frostline-class-1':'{"list":[]}','frostline-sound':'0'}}),{R}=b.tab();R.wipe();
 eq(JSON.parse(b.m.get('frostline-studio-1')),{name:'',last:'inspect',work:{inspect:{items:[1]}}});eq(JSON.parse(b.m.get('frostline-system-1')),{d:{house:{}},solved:{}});eq(['frostline-lists-1','frostline-last-1','frostline-deeper-1','frostline-class-1','frostline-sound'].map(k=>b.m.has(k)),[false,false,false,true,true]);
 // One thing over: the tool itself starts over too.
 const c=browser({data:{'frostline-608-1':JSON.stringify({best:[3,2,0,0],progress:[{step:5},{step:5}],missed:[1],mastered:[2],career:{points:9,cleared:1,seen:[0],history:[1],mistakes:[1,2],concepts:{a:1}}}),'frostline-system-1':'{"solved":{"filter":true,"low":true}}'}}),C=c.tab().R,g=k=>JSON.parse(c.m.get(k));C.wipe({kind:'sim',ref:'job-1'});eq([g('frostline-608-1').best,g('frostline-608-1').progress[0]],[[0,2,0,0],null]);C.wipe({kind:'sim',ref:'calls'});eq([g('frostline-608-1').career.points,g('frostline-608-1').career.concepts],[0,{a:1}]);C.wipe({kind:'fault',ref:'system-house-filter'});eq(g('frostline-system-1').solved,{low:true});
}
{ // The old exam list says how often and what the last answer was. Wrong twice and then right is not right the first time, and not a miss any more.
 const {R}=browser({data:{'frostline-exam':JSON.stringify({v:1,q:{'core-01':{n:3,ok:1,need:1,last:1},'core-02':{n:2,ok:2,need:0,last:1},'core-03':{n:2,ok:1,need:2,last:0}}})}}).tab(),i=R.tries({kind:'exam'})[0].items;eq(i.map(x=>[x.ok,x.tries,!!x.now]),[[false,3,true],[true,2,false],[false,2,false]]);const n=browser().tab().R;ok(!n.read(R.save()).changed);n.load(R.save());eq(n.tries()[0].items[0].now,true);
}
{ // Skills: only the last five answers decide, so old trouble fades. A folded try still counts.
 const {R}=browser().tab(),a=(...v)=>{const t=R.begin(lesson);v.forEach((ok,i)=>t.answer({id:Math.random()+'',skill:'k',ok}));t.end()};a(false,false,false);eq(R.skills().k.level,'weak');a(true,true,true,true);eq([R.skills().k.level,R.skills().k.right,R.skills().k.seen,R.skills().k.miss.length],['strong',4,7,3]);const b=R.begin(lesson);b.answer({id:'only',skill:'one',ok:true});eq(R.skills().one.level,'fair');eq(R.skills([{items:[{id:'exam/core-41',ok:false}]}],i=>'look-'+i.id)['look-exam/core-41'].level,'weak');
}
{ // A year of heavy use stays quick and small.
 const b=browser(),{R}=b.tab(),t0=process.hrtime.bigint();for(let i=0;i<600;i++){const a=R.begin({kind:i%5?'lesson':'exam',ref:'r'+i%30,title:'Something to learn',of:15});for(let j=0;j<15;j++)a.answer({id:'r'+i%30+'/a-step-with-a-long-name-'+j,skill:'cyc-'+j,ok:j%4>0,tries:1});a.end()}const ms=Number(process.hrtime.bigint()-t0)/1e6;ok(ms<20000,ms+' ms');ok(b.size()<1.2e6,b.size()+' characters for 600 tries');const t1=process.hrtime.bigint();b.tab();ok(Number(process.hrtime.bigint()-t1)/1e6<1500);
 console.log(`600 tries, 9,000 answers: ${Math.round(ms)} ms, ${Math.round(b.size()/1000)} kB`);
}
{ // Opened inside a course that kept the open work from another computer (school.js sends it there with Record.save([try])).
 const school=(text,more)=>({pass:{k:'lesson/cycle',w:'s',g:true,to:'https://learn.example.edu',p:'word',had:text},framed:true,...more});
 const home=browser(),{R}=home.tab();R.who({name:'Ana',class:'HVAC 101'});const a=R.begin(lesson);a.answer({id:'cycle/one',ok:true,tries:1}).answer({id:'cycle/two',ok:false,tries:2});a.place({step:2});const text=R.save([R.tries()[0]]);ok(!/Ana|HVAC 101/.test(text),'no name in it');ok(text.length<1000);
 const lab=browser(),other=lab.tab().R;other.begin(lesson).answer({id:'cycle/one',ok:false}).place({step:1});other.begin({kind:'lesson',ref:'heat',title:'Heat',of:4}).answer({id:'heat/one',ok:true});
 const t=lab.tab(school(text)),open=t.R.open('lesson','cycle').data;eq([open.done,open.right,open.place.step],[2,1,2],'their own work, not what somebody else left there');eq(t.at,'/course/cycle.html','the pass is gone from the address');eq([t.R.school.p.k,t.R.school.p.w],['lesson/cycle','s']);eq(t.errors,[]);
 eq(t.R.tries({ref:'cycle'}).map(t=>[t.open,!!t.left,t.done]),[[false,true,1],[true,false,2]],'the other one stays in the record, closed');eq(t.R.open('lesson','heat').data.done,1,'other lessons are not touched');
 t.R.open('lesson','cycle').answer({id:'cycle/three',ok:true}).end();eq(t.R.best('lesson','cycle').score,67);
 // The same work comes in again after more was done here: nothing is lost, and finished stays finished.
 const again=lab.tab(school(text));eq(again.R.open('lesson','cycle'),null);eq(again.R.best('lesson','cycle').score,67);
 // What does not belong there stays out: outside a course, broken, finished, empty, several.
 const end=browser().tab().R,e=end.begin(lesson);for(const k of ['one','two','three'])e.answer({id:'cycle/'+k,ok:true});e.end();const two=browser().tab().R;two.begin(lesson).answer({id:'x',ok:true});two.begin({...lesson,ref:'heat'}).answer({id:'y',ok:true});
 for(const [what,x,more] of [['outside a course',text,{framed:false}],['cut short',text.slice(0,-40)],['not a file','hello'],['finished',end.save([end.tries()[0]])],['two of them',two.save(two.tries())],['nothing',''],['not text',{a:1}]]){const b=browser().tab(school(x,more));eq(b.R.tries().length,0,what);eq(b.errors,[],what)}
 // A browser that keeps nothing: the open work is there for this visit.
 const shut=browser({blocked:true}).tab(school(text));eq(shut.R.open('lesson','cycle').data.done,2);eq(shut.R.saving,'no');
}
console.log(`record: ${checks} checks passed`);
