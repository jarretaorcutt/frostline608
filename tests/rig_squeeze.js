/* The insides of the compressors and the expansion valve must be true to the real thing. Run: node tests/rig_squeeze.js */
'use strict';
const assert=require('assert'),S=require('../rig/squeeze.js'),C=require('../rig/cycle.js'),q=S.scroll;let n=0;const ok=(v,m)=>{n++;assert(v,m)},near=(a,b,d,m)=>ok(Math.abs(a-b)<=d,`${m}: ${a} should be within ${d} of ${b}`),far=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
// The wrap is equally thick everywhere, and the swept volume fits a 3-ton compressor.
for(let f=q.start;f<=q.end;f+=.3)near(far(q.fi(f),q.fo(f)),q.t,1e-9,'wrap thickness');near(q.sweep,2.1,.03,'cubic inches a turn');near(q.built,2.45,.25,'built-in volume ratio');
// The walls touch where they should, and the gap is never negative anywhere else.
let least=9;for(let k=0;k<48;k++){const turn=k/48,u=[];for(let f=q.end-turn*2*Math.PI;f>=q.inner;f-=2*Math.PI)u.push(f);
 for(const kind of [0,1]){for(const f of u){const [a,b]=q.walls(kind,f,turn);near(far(a,b),0,1e-9,'the scrolls touch')}
  for(let f=q.inner;f<=q.end;f+=.05){const [a,b]=q.walls(kind,f,turn),s=kind?-1:1,nx=s*Math.sin(f),ny=-s*Math.cos(f),gap=(a[0]-b[0])*nx+(a[1]-b[1])*ny;least=Math.min(least,gap);if(gap<-1e-9)assert.fail('the scrolls cross at '+f)}}}
ok(least>-1e-9,'no crossing');
/* Measure real pockets by their outline, and compare with the sizes the model gives. */
const area=(kind,lo,hi,turn)=>{const A=[],B=[];for(let i=0;i<=400;i++){const [a,b]=q.walls(kind,lo+(hi-lo)*i/400,turn);A.push(a);B.push(b)}const P=[...A,...B.reverse()];let s=0;P.forEach((p,i)=>{const r=P[(i+1)%P.length];s+=p[0]*r[1]-r[0]*p[1]});return Math.abs(s/2)};
const full=area(0,q.end-2*Math.PI,q.end,1);near(full*2*q.tall,q.sweep,.02,'full pocket volume');
let last=null;for(let k=0;k<40;k++){const turn=1+k/40*1.25,age=turn,lo=q.end-2*Math.PI*age;const p=q.pockets(turn).find(x=>x.kind===0&&Math.abs(x.age%1-turn%1)<1e-9&&x.k===Math.floor(age));if(!p||p.state!=='sealed')continue;near(area(0,lo,lo+2*Math.PI,turn)/full,p.size,.01,'pocket size');if(last)ok(p.size<last.size&&p.pressure>last.pressure,'a sealed pocket only shrinks, and its pressure only climbs');last=p}
ok(last.pressure>330,'the pocket is near head pressure when it reaches the port: '+last.pressure);
// Pocket pressures stay between suction and head at every point.
for(let k=0;k<60;k++)for(const p of q.pockets(k/60,118,418))ok(p.pressure>=117.9&&p.pressure<=418.1&&p.size>0&&p.size<=1.001,'pocket sanity');
// The piston: right order of events, valves never open together, and less fresh vapor at a higher ratio.
let seen='';for(let i=0;i<400;i++){const r=S.piston(i/400);ok(!(r.suck>.02&&r.blow>.02),'both reeds open');ok(r.pressure>=129.9&&r.pressure<=391.1,'cylinder pressure');if(r.suck>.02)ok(Math.abs(r.pressure-130)<.01,'intake at suction pressure');if(r.blow>.02)ok(Math.abs(r.pressure-391)<.01,'discharge at head pressure');if(!seen.endsWith(r.phase))seen+=(seen?' ':'')+r.phase}
ok(seen==='spread intake squeeze discharge','events: '+seen);near(S.piston(0).part,0,1e-9,'top');near(S.piston(.5).part,1,1e-9,'bottom');ok(S.fresh(130,391)>S.fresh(130,573)&&S.fresh(130,391)>S.fresh(62,391),'a higher ratio brings in less');near(S.fresh(130,391),.93,.02,'fresh share at the rated point');
// The valve: balance holds, warm bulb opens, cold bulb shuts, more coil pressure shuts.
const v=S.valve({bulb:55,coil:45});near(v.bulb,v.coil+v.spring,.01,'bulb = coil + spring');near(v.lift,.5,.06,'half open at 10 °F');near(v.superheat,10,.01,'superheat');ok(S.valve({bulb:60,coil:45}).lift>v.lift&&S.valve({bulb:50,coil:45}).shut&&S.valve({bulb:55,coil:48}).lift<v.lift&&S.valve({bulb:75,coil:45}).wide,'valve directions');near(v.bulb,C.psat(55),.01,'bulb follows the chart');
console.log(`Scrolls, piston and valve: ${n} checks, all sound. Smallest gap ${least.toExponential(1)} in.`);
