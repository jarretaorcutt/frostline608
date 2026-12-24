/* Every wrong turn on the bench. Tries each control at each point of the job, then long runs of random moves, and after that follows
   the hints with the same controls a student has. The job always has to come out right, no hint may cause a mistake, and no text may
   show a number that is not there. Run: node tests/bench_turns.js [how many random jobs] */
'use strict';
globalThis.window=globalThis;globalThis.matchMedia=()=>({matches:true,addEventListener(){}});globalThis.Rig={};globalThis.THREE={};
const M=require('../bench/model.js'),API=require('../bench/job.js');globalThis.Bench={...API,model:M};require('../bench/free.js');
const {STEPS,PLACES,WHY,TARGET}=Bench,bad=new Map,fail=(where,...x)=>{const k=x.join(' ').replace(/[\d.,]+/g,'#');bad.has(k)?bad.get(k).n++:bad.set(k,{n:1,say:`${where} ${x.join(' ')}`})};let jobs=0,moves=0,most=0,hints=0;
const plain=m=>JSON.stringify(m.map(x=>x===true?1:x===false?0:typeof x==='number'?(x>.05?1:0):x??null)).replace(/,1\]$/,']'),MONEY=/NaN|undefined|null|Infinity|\[object/;
/** What is on the cards right now: [label, moves]. */
const cards=J=>{const S=J.S,out=[];for(const [k,p] of Object.entries(PLACES)){if(p.only&&p.only!==S.out)continue;for(const c of p.controls){if(c.when&&!c.when(S,J))continue;const add=(t,l)=>out.push([k,`${p.name}: ${c.label}${t?' '+t:''}`,l]);
 if(c.t==='on')add(c.words[c.get(S)?0:1],[c.act(!c.get(S))]);else if(c.t==='slide')for(const v of c.part==='n2Screw'?[0,.005,.3,.62,1]:[0,.12,1]){if(Math.abs(c.get(S)-v)>.02)add(v,[c.act(v)])}else if(c.t==='pick')for(const [v,t] of c.opts(S))add(t,[c.act(v)]);else add('',typeof c.acts==='function'?c.acts(S):c.acts)}}return out};
/** Can a student make this move here, with what is on the cards? */
const reach=(J,at,m)=>{const S=J.S,p=PLACES[at],w=plain(m);if(p.only&&p.only!==S.out)return false;return p.controls.some(c=>{if(c.when&&!c.when(S,J))return false;if(c.t==='on')return[true,false].some(v=>plain(c.act(v))===w);if(c.t==='slide')return[0,1].some(v=>plain(c.act(v))===w);if(c.t==='pick')return c.opts(S).some(o=>plain(c.act(o[0]))===w);return(typeof c.acts==='function'?c.acts(S):c.acts).some(x=>plain(x)===w)})};
const sane=(J,where)=>{const r=J.read();for(const k in r)if(typeof r[k]==='number'&&!Number.isFinite(r[k]))fail(where,k,'is',r[k]);if(r.p<0||J.S.sys.lb<-1e-9||J.S.cyl.lb<0)fail(where,'less than nothing',r.p,J.S.sys.lb)};
const make=(J,list,where)=>{for(const m of list){moves++;const r=J.act(...m);if(r.ok===false){if(!r.say||MONEY.test(r.say))fail(where,'refused with',r.say);break}if(r.note!==undefined&&(!r.note||MONEY.test(r.note)))fail(where,'note',r.note)}sane(J,where)};
/** Follow the hints to the end, one at a time, with the controls on the page. */
function follow(J,where){
 jobs++;J.halt=false;J.careful=false;const S=J.S,n=S.events.length,told=[];let i=0,last=null,same=0;
 for(;i<400;i++){const s=J.next();if(!s)break;const h=J.todo(s);if(!h){fail(where,'nothing to do at',s.id);return}
  if(h===last){if(++same>4){fail(where,'stuck at',s.id,h.say);return}}else same=0;last=h;told.push(s.id);hints++;
  const act=J.act;J.act=(...m)=>{if(!reach(J,h.at,m))fail(where,s.id,'no control for',plain(m),'under',h.at);const r=act(...m);if(r.ok===false)fail(where,s.id,'the hint was refused:',r.say);return r};
  if(typeof h.acts==='function')h.acts(J,S);else for(const m of h.acts)J.act(...m);J.act=act;sane(J,where);
  if(S.events.length>n){fail(where,s.id,'the hint caused',S.events.at(-1).id,'by',h.say);return}}
 most=Math.max(most,i);if(J.next())return fail(where,'never finished',told.slice(-6).join(' '));
 if(Math.abs(S.sys.lb-TARGET)>.12&&!S.did.over)fail(where,'left with',S.sys.lb.toFixed(2),'lb');if(S.sys.dry>20000)fail(where,'air left inside',Math.round(S.sys.dry));
 for(const row of API.record(J))if(MONEY.test(row.join(' ')))fail(where,'record says',row.join(' '));
 for(const e of S.events)if(MONEY.test(e.title+e.text)||/ 0 lb 0 oz/.test(e.text))fail(where,'card',e.id,e.text)}

/* 1. Every control at every step, then the hints. */
const seen=new Set;
for(let i=0;i<=STEPS.length;i++)for(const [,label,list] of cards(API.job({at:i})))for(const wait of [0,20]){const J=API.job({at:i}),where=`step ${i+1}, ${label}, ${wait} min:`;J.careful=true;make(J,list,where);J.run(wait);for(const e of J.S.events)seen.add(e.id);if(i<STEPS.length)follow(J,where)}
/* 2. Random jobs. The same numbers every time. */
let seed=608;const rnd=()=>(seed=(seed*1103515245+12345)%2147483648)/2147483648,any=a=>a[Math.floor(rnd()*a.length)];
for(let k=0,all=+process.argv[2]||1500;k<all;k++){const at=Math.floor(rnd()*STEPS.length),J=API.job({at}),n=1+Math.floor(rnd()*40),trail=[];for(let i=0;i<n;i++){const [,label,list]=any(cards(J));trail.push(label);J.careful=true;J.halt=false;make(J,list,`random ${k}: ${label}`);if(rnd()<.5)J.run(any([.1,1,5,15]))}for(const e of J.S.events)seen.add(e.id);if(J.next())follow(J,`random ${k} from ${STEPS[at].id}, ${trail.slice(-5).join(' > ')}:`)}
/* 3. The mistakes that take more than one move. Each one has to be told, by name, and then the job goes on. */
const START=[['valve','vapor',1],['output',1],['input','recover'],['knob','high',1],['power',true]],N2=[['bring','nitrogen'],['hose','yellow','n2'],['n2valve',1]],PULL=[['pumpValve',1],['pump',true],['ball','suction',1]],
 NEW=[['bring','charge'],['fresh',true],['flip',true],['hose','yellow','fresh']],CLEAN=[['freshValve',.1],['knob','high',1],['purge','fresh'],['freshValve',0],['zero']],RED=[['knob','high',1],['ball','liquid',1]],BACK=[['freshValve',0],['ball','liquid',0],['knob','high',0],['bring','recover'],['hose','out','vapor'],['valve','vapor',1],['purge','out'],['output',1],['hose','yellow','in'],['input','recover'],['knob','high',1]],run=m=>J=>J.run(m);
const LONG={air:['purge',START,run(1)],airPump:['purge',[['hose','yellow',null]],START,run(1)],trip:['start',START.filter(m=>m[0]!=='output'),run(2)],n2mix:['tank',N2,[['screw',.5],['knob','low',1]]],tooSoon:['wait',[['open']]],blown:['release',[['n2valve',0],['bring','evacuate'],['ball','suction',0],['hose','blue',null],['hose','vac','pump'],['pumpValve',1],['ball','suction',1]]],
 openEnd:['pull',[['ball','liquid',1],['knob','high',1]],PULL,run(1)],milky:['pull',J=>{J.S.sys.free=6},PULL,run(90)],soon:['pull',PULL,J=>J.until(r=>r.microns<500,90),[['ball','suction',0],['pump',false],['hold']],run(11)],leaky:['pull',PULL,J=>J.until(r=>r.microns<250,90),J=>{J.S.sys.leak=150},[['ball','suction',0],['pump',false],['hold']],run(11),J=>{J.S.sys.leak=0}],
 untested:['hold',NEW,CLEAN,RED,[['freshValve',.1]]],notZero:['charge',NEW,CLEAN.slice(0,4),RED],notYet:['soap',[['n2valve',0],['loose',true]]],trapped:['empty',[['ball','liquid',0],['hose','red',null]]],pullBack:['empty',BACK,[['ball','liquid',1],['power',true]]],lowSide:['charge',NEW,CLEAN,[['hose','blue','suction'],['ball','suction',1],['knob','low',1],['freshValve',.1]]],airIn:['charge',NEW,[['zero']],RED,[['freshValve',.1]],run(.1)],
 overcharge:['charge',NEW,CLEAN,RED,[['freshValve',.1]],J=>J.until(r=>r.sys>4,5,.002),[['freshValve',0],['hose','gauge',null],['freshValve',1]],run(9)],toolOpen:['gauges',[['ball','suction',1],['hose','blue','suction']]],undercharge:['charge',NEW,CLEAN,RED,[['freshValve',.1]],J=>J.until(r=>r.sys>4,5,.002),[['freshValve',0],['hose','gauge',null],['freshValve',.5]],J=>J.until((r,S)=>S.fresh.given>6,20,.01),[['freshValve',0],['finish']]],
 over:['start',{loose:true},J=>{J.S.cyl.lb=37.4},START,run(9)],relief:['start',{loose:true},J=>{J.S.cyl.lb=50.3;J.S.cyl.T=100},START,run(9)]};
for(const [id,[from,...parts]] of Object.entries(LONG)){const o=parts[0].loose?parts.shift():{},J=API.job({...o,at:STEPS.findIndex(s=>s.id===from)}),n=J.S.events.length;for(const p of parts)typeof p==='function'?p(J):make(J,p,id);const got=J.S.events.slice(n).map(e=>e.id);if(!got.includes(id))fail(id,'was never told. Told instead:',got.join(' ')||'nothing');for(const e of got)seen.add(e);if(!o.loose)follow(J,'after '+id)}
/* 4. The words themselves. */
for(const s of STEPS)for(const h of s.needs)if(!/[.]$/.test(h.say)||/[–—]/.test(h.say)||!PLACES[h.at])fail(s.id,'hint text',h.say,h.at);
const never=Object.keys(WHY).filter(k=>!seen.has(k));
for(const x of bad.values())console.log('FAIL',x.say,x.n>1?`(${x.n} times)`:'');
console.log(`${jobs} jobs, ${moves} moves, ${hints} hints followed, at most ${most} in one job. ${seen.size} of ${Object.keys(WHY).length} mistakes came up.${never.length?' Not seen: '+never.join(', ')+'.':''}`);
if(bad.size)process.exit(1);
