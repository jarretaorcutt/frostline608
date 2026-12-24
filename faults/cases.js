/* Find the fault, part 1: the cases. No drawing in here, so Node can test it: node tests/faults.js
   const c=Rig.faults.make('leak',7);     one service call. The same key and number always give the same call.
   c.now       what the live model reads with the fault in it.   c.well  the same house on the same day with nothing wrong.
   c.is        what each check shows.   c.ok  what it would show if nothing were wrong.   c.word('suction')  low, normal or high.
   Rig.faults.CHECKS  everything a student can check.   Rig.faults.judge(c,taken,guess)  answers a guess from the evidence taken so far.   Rig.faults.best(c)  the fewest checks that prove it. */
(function(root){
'use strict';
const Rig=root.Rig=root.Rig||{},C=Rig.cycle||(typeof require==='function'?require('../rig/cycle.js'):null),F=C.FAULTS,KEYS=Object.keys(F),R=Math.round;
const rng=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296},pick=(r,l)=>l[Math.floor(r()*l.length)],gap=(n,a,b)=>R(n[a])-R(n[b]);

/** How bad each fault can be. The middle of each range is what rig/cycle.js uses. */
const RANGE={leak:['charge',.66,.73],over:['charge',1.21,1.27],filter:['air',.39,.45],condenser:['condAir',.38,.45],drier:['restrict',.58,.66],valves:['valves',.45,.55],air:['trapped',54,72]};
/** What the owner says. Some of it helps, and none of it proves anything. */
const SAID={
 leak:['It has been getting a little weaker every week.','It worked fine last summer. This year it never quite catches up.'],
 over:['Someone added refrigerant last week. It did not help.','The last tech said a little extra would not hurt.'],
 filter:['It cools for a while in the morning, then gives up in the afternoon.','I did not know it had a filter.'],
 condenser:['It is worst on the hottest days.','The fan outside runs all the time and the air coming off it is really hot.'],
 drier:['It was opened up for a repair in the spring. It has not been right since.','It quit keeping up over a couple of days.'],
 valves:['It is quieter than it used to be, and it runs all day.','It is old. It used to keep up just fine.'],
 air:['They fixed a leak last month and were gone in an hour.','It was opened up for a repair in the spring. It has not been right since.'],
 bulb:['It quit keeping up almost overnight.','It cooled fine on Monday. By Tuesday it did not.']};
/** Everything a student can check. facts lists what a check can prove, and needs lists what else has to be connected first. */
const CHECKS=[
 {key:'filter',group:'look',name:'Air filter',facts:['dust']},{key:'coilOut',group:'look',name:'Outdoor coil',facts:['lint']},{key:'coilIn',group:'look',name:'Indoor coil',facts:['frost']},{key:'joints',group:'look',name:'Pipes and joints',facts:['oil']},
 {key:'gauges',group:'measure',name:'Gauge set',facts:['suction','head']},{key:'low',group:'measure',name:'Suction line clamp',facts:['superheat']},{key:'high',group:'measure',name:'Liquid line clamp',facts:['subcool']},{key:'drier',group:'measure',name:'Both sides of the drier',facts:['drop']},{key:'air',group:'measure',name:'Air in and air out',facts:['split']},{key:'amps',group:'measure',name:'Compressor amps',facts:['amps']},{key:'settle',group:'measure',name:'Shut it off and let it settle',facts:['extra']}];
const NEED={dust:['filter'],lint:['coilOut'],frost:['coilIn'],oil:['joints'],suction:['gauges'],head:['gauges'],superheat:['gauges','low'],subcool:['gauges','high'],drop:['drier'],split:['air'],amps:['amps'],extra:['gauges','settle']};
const LABEL={dust:'the filter',lint:'the outdoor coil',frost:'the indoor coil',oil:'the joints',suction:'suction pressure',head:'head pressure',superheat:'superheat',subcool:'subcooling',drop:'the drier',split:'the air temperature drop',amps:'compressor amps',extra:'the settled pressure'};
/** What a set of gauges and clamps would read, rounded the way a student sees it. The second value is how far a reading has to be off before anyone calls it high or low.
    The last is how much slack to leave before it speaks against a fault, because real units, gauges and days all vary. */
const READ={suction:[n=>R(n.suction),6,'psig',26],head:[n=>R(n.head),12,'psig',55],superheat:[n=>gap(n,'suctionT','evap'),5,'°F',6],subcool:[n=>gap(n,'seenCond','liquidT'),3,'°F',5],split:[n=>R(n.split),3,'°F',7],amps:[n=>Math.round(n.amps*10)/10,.9,'amps',2]},NUM=Object.keys(READ);
/** Too low, about right or too high, next to the healthy twin. */
const side=(f,v,w)=>Math.abs(v-w)<=READ[f][1]?'normal':v<w?'low':'high';
/** What can be seen without a number. */
const eye=(n,key,hidden)=>({dust:key==='filter',lint:key==='condenser',oil:key==='leak'&&!hidden,drop:n.drierDrop>=4,extra:key==='air',frost:n.evap>=32.5?'none':gap(n,'suctionT','evap')>20?'feed':'face'});

function make(key,seed=1){
 const r=rng(seed*7919+KEYS.indexOf(key)*131+17),day={outdoor:86+R(r()*14),indoor:77+R(r()*4),air:1,condAir:1,charge:1,restrict:0,valves:1,trapped:0,on:true,meter:'txv',stuck:null};day.wet=day.indoor-12-R(r()*2);
 const set={...F[key].set},g=RANGE[key];if(g){const v=g[1]+(g[2]-g[1])*r();set[g[0]]=g[0]==='trapped'?R(v):Math.round(v*100)/100}
 const hidden=key==='leak'&&r()<.45,now=C.run({...day,...set}),well=C.run(day),off=C.run({...day,...set,on:false}),rest=Math.min(day.indoor,day.outdoor),num=n=>Object.fromEntries(NUM.map(f=>[f,READ[f][0](n)])),memo={};
 return{key,seed,day,set,hidden,now,well,off,rest,chart:C.psat(rest),said:pick(r,SAID[key]),is:{...num(now),...eye(now,key,hidden)},ok:{...num(well),...eye(well,'',true)},
  word:f=>side(f,READ[f][0](now),READ[f][0](well)),
  /** What another fault would show in the same house on the same day, from its mildest to its worst. */
  as(k){if(memo[k])return memo[k];const q=RANGE[k],runs=(q?[q[1],(q[1]+q[2])/2,q[2]].map(v=>({...F[k].set,[q[0]]:v})):[F[k].set]).map(v=>C.run({...day,...v})),mid=runs[runs.length>>1],o={...eye(mid,k,false)};for(const f of NUM){const l=runs.map(READ[f][0]);o[f]=[Math.min(...l),Math.max(...l),READ[f][0](mid)]}return memo[k]=o}}}

/** The facts a set of checks proves. */
const known=taken=>Object.keys(NEED).filter(f=>NEED[f].every(k=>taken.includes(k)));
/** Pairs that look the same on gauges and clamps, and the one check that tells them apart. A valve can stick at any opening and a drier can plug by any amount,
    so the pressures and temperatures never settle it. Neither do they tell extra refrigerant from air. */
const TWIN={drier:['bulb','drier'],bulb:['drier','drier'],over:['air','settle'],air:['over','settle']};
/** Does this fact speak against a fault? Frost only hints. An oily joint proves a leak, but clean joints do not rule one out. */
const against=(c,k,f)=>{if(f==='frost')return false;if(f==='oil')return c.is.oil&&k!=='leak';const v=c.is[f];if(!READ[f])return c.as(k)[f]!==v;
 const l=[k,...TWIN[k]?[TWIN[k][0]]:[]].map(q=>c.as(q)[f]);return v<Math.min(...l.map(e=>e[0]))-READ[f][3]||v>Math.max(...l.map(e=>e[1]))+READ[f][3]};
/** Faults that fit everything seen so far. */
const fits=(c,taken)=>{const see=known(taken);return KEYS.filter(k=>k===c.key||!see.some(f=>against(c,k,f)))};
/** A repair that opens the system needs more than one odd reading behind it, so these checks are always part of the proof. */
const MUST={leak:['gauges','low','high'],drier:['gauges','low','drier'],bulb:['gauges','low','high','drier'],valves:['gauges','amps']};
/** The fewest of these checks that leave only one answer, or null if they do not. When two sets tie, the one with more instruments in it wins: superheat is better proof than a clean filter. */
function prove(c,from){const grow=(at,n)=>{if(!n)return[[]];const o=[];for(let i=at;i<=from.length-n;i++)for(const t of grow(i+1,n-1))o.push([from[i],...t]);return o};
 for(let n=1;n<=from.length;n++){const l=grow(0,n).filter(t=>{const f=fits(c,t);return f.length===1&&f[0]===c.key&&(MUST[c.key]||[]).every(k=>t.includes(k))});if(l.length)return l.sort((a,b)=>score(b)-score(a))[0]}return null}
const best=c=>prove(c,CHECKS.map(q=>q.key));
const score=t=>t.filter(k=>['gauges','low','high'].includes(k)).length;

const TELL={dust:['the filter would be packed with dust. This one is clean.','the filter would be clean. This one is packed with dust.'],lint:['the outdoor coil would be matted with dirt. This one is clean.','the outdoor coil would be clean. This one is matted with dirt.'],oil:['','you would not see oil at a joint. Here you do.'],
 drop:['the drier would be cooler going out than coming in. This one is the same on both sides.','the drier would be the same temperature on both sides. This one is cooler going out.'],extra:['the pressure would settle above the chart. This one settled right on it.','the pressure would settle right on the chart. This one settled well above it.']};
/** Answer a guess from what the student has seen. */
function judge(c,taken,guess){
 const see=known(taken),left=fits(c,taken);if(guess===c.key)return{right:true,sure:left.length===1,left};
 const clash=see.filter(f=>against(c,guess,f)),name=lower(F[guess].name),e=c.as(guess);
 if(clash.length){const f=['subcool','superheat','head','suction'].find(q=>clash.includes(q))||clash[0];return{right:false,clash:f,say:`With ${name}, `+(TELL[f]?TELL[f][c.is[f]?1:0]:`${LABEL[f]} would be about ${e[f][2]}${unit(f)} today. Yours is ${c.is[f]}${unit(f)}.`)}}
 const twin=TWIN[c.key];if(twin&&twin[0]===guess&&!taken.includes(twin[1])&&known(taken).some(f=>READ[f]))return{right:false,next:twin[1],say:twin[1]==='drier'?`It is not ${name}. On gauges and clamps, two faults look just like this one. Check both sides of the drier. A plugged one is cooler going out.`:`It is not ${name}. On the gauges, extra refrigerant and trapped air look alike. ${taken.includes('gauges')?'':'Put the gauges on. Then s'}${taken.includes('gauges')?'S':''}hut the system off, let it settle and compare it with the chart.`}
 const next=CHECKS.find(q=>!taken.includes(q.key)&&known([...taken,q.key]).some(f=>against(c,guess,f)))||CHECKS.find(q=>!taken.includes(q.key)&&['gauges','low','high'].includes(q.key))||CHECKS.find(q=>!taken.includes(q.key));
 return{right:false,next:next?.key,say:`What you have seen so far would fit that too, but it is not the problem here. ${next?`Check this next: ${next.name.toLowerCase()}.`:''}`}}
const unit=f=>READ[f][2]==='°F'?'°F':' '+READ[f][2];
const lower=s=>s.startsWith('TXV')?'a '+s:/^(Low|Dirty|Plugged)/.test(s)?'a '+s[0].toLowerCase()+s.slice(1):/^Over/.test(s)?'an '+s.toLowerCase():s[0].toLowerCase()+s.slice(1);

/** The Section 608 idea each fault practices, in words the question bank and the lessons on this site already back up. */
const IDEA={
 leak:['Leak repair','Refrigerant is never used up. Find the leak and fix it before you add any. Since January 1, 2026, federal leak rules cover many systems that hold 15 lb or more.','refrigerants'],
 over:['Recovery, not venting','The extra charge goes into a recovery cylinder. Letting it out into the air on purpose is against the law. Stop filling the cylinder at 80 percent.','recovery'],
 filter:['Keep the system closed','Nothing here needed refrigerant. Every hookup can let a small puff out, so look before you connect. Low-loss fittings keep that puff small.','filters'],
 condenser:['Pressure and temperature','A hotter condenser means a higher pressure. The refrigerant is fine, so nothing has to be recovered or added.','cycle'],
 drier:['Recovery before opening','You have to open the system to change a drier. On a home system with R-410A, recover down to 0 psig first.','recovery'],
 valves:['A major repair','Taking out the compressor counts as a major repair under the recovery rule. Recover to the required level before you open the system.','recovery'],
 air:['Air and moisture','Air raises head pressure, and the water it brings makes acid and ice. Evacuate to 500 microns or lower and see that it holds.','recovery'],
 bulb:['Recovery before opening','Check the bulb first, because that costs nothing. To replace the valve you have to open the system, so recover the charge first.','compressors']};
/** One to three stars: few checks and no wrong names. A name without the proof is a guess, and that gets one. */
const stars=(c,taken,wrong)=>{if(!prove(c,taken))return 1;const over=taken.length-best(c).length;return wrong===0&&over<=2?3:wrong<=1&&over<=5?2:1};
Rig.faults={KEYS,CHECKS,NEED,TWIN,LABEL,IDEA,READ,make,known,fits,prove,best,judge,stars,lower,gap};if(typeof module!=='undefined')module.exports=Rig.faults;
})(typeof window!=='undefined'?window:globalThis);
