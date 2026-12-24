/* The live split system must behave like a real one. Run: node tests/rig_cycle.js */
'use strict';
const assert=require('assert'),C=require('../rig/cycle.js'),{run,FAULTS}=C;let n=0;const ok=(v,m)=>{n++;assert(v,m)},near=(a,b,d,m)=>ok(Math.abs(a-b)<=d,`${m}: ${a.toFixed(1)} should be within ${d} of ${b}`);
const show=process.argv.includes('-v'),row=(k,r)=>show&&console.log(k.padEnd(12),`suction ${r.suction.toFixed(0)}  head ${r.head.toFixed(0)}  SH ${r.superheat.toFixed(1)}  SC ${r.subcool.toFixed(1)}  coil ${r.evap.toFixed(1)}  cond ${r.cond.toFixed(1)}  disch ${r.discharge.toFixed(0)}  liq ${r.liquidT.toFixed(0)}  supply ${r.supply.toFixed(1)}  tons ${r.tons.toFixed(2)}  amps ${r.amps.toFixed(1)}  ratio ${r.ratio.toFixed(2)}`);
// The chart: the points the lessons print, and there and back again.
for(const [t,p] of [[40,118],[45,130],[50,143],[100,318],[105,341],[110,365],[115,391]])near(C.psat(t),p,.6,`chart at ${t}`);for(let t=-35;t<150;t+=3)near(C.tsat(C.psat(t)),t,.05,'round trip');
// The rated point.
const g=run({});row('rated',g);near(g.evap,45,1.2,'rated coil');near(g.cond,115,1.5,'rated condensing');near(g.superheat,10,.6,'rated superheat');near(g.subcool,10,1,'rated subcooling');near(g.tons,3,.12,'rated tons');near(g.discharge,170,8,'rated discharge');near(g.split,20,3.5,'rated split');
// Heat out is heat in plus work.
const o=run({meter:'orifice'});row('orifice',o);near(o.superheat,C.target(67,95),4,'fixed orifice superheat at 95 and 67');
let last=null;for(const t of [70,80,90,100,110,115]){const r=run({outdoor:t}),q=run({outdoor:t,meter:'orifice'});row('txv '+t,r);row('orf '+t,q);near(r.superheat,10,1.5,`TXV holds superheat at ${t}`);near(q.superheat,Math.max(0,C.target(67,t)),7,`orifice superheat follows the chart at ${t}`);if(last){ok(r.head>last[0].head+15,'head climbs with outdoor heat');ok(r.tons<last[0].tons+.01,'capacity falls with outdoor heat');ok(r.watts>last[0].watts,'power climbs with outdoor heat');ok(q.superheat<=last[1].superheat+.3,'orifice superheat falls as it gets hotter outside')}last=[r,q]}
// Faults: each must read the way a tech is taught to expect.
const f={};for(const k in FAULTS){f[k]=run(FAULTS[k].set);row(k,f[k])}
ok(f.leak.superheat>g.superheat+8&&f.leak.subcool<4&&f.leak.suction<g.suction-8&&f.leak.head<g.head,'low charge: high superheat, low subcooling, both pressures down');
ok(f.over.head>g.head+20&&f.over.subcool>g.subcool+8&&Math.abs(f.over.superheat-10)<2,'overcharge: head and subcooling up, a TXV holds superheat');
ok(f.filter.suction<g.suction-15&&f.filter.superheat<13&&f.filter.split>g.split+2,'low airflow: suction down, superheat not high, colder supply air');ok(run({air:.3}).freezing,'very low airflow freezes the coil');
ok(f.condenser.head>g.head+60&&Math.abs(f.condenser.subcool-g.subcool)<5&&f.condenser.amps>g.amps+1,'dirty condenser: head and amps up');
ok(f.drier.superheat>g.superheat+8&&f.drier.subcool>g.subcool-1&&f.drier.suction<g.suction-10&&f.drier.drierDrop>3,'restriction: superheat up, subcooling not low, a drop at the drier');
ok(f.drier.head<g.head+5&&f.bulb.head<g.head+5,'restriction: head normal or a little low, the way the makers\' fault tables read');
for(const k in f)ok(f[k].liquidT>=95,k+': the liquid line is never colder than the outdoor air that cools it');
ok(f.valves.suction>g.suction+8&&f.valves.head<g.head-15&&f.valves.amps<g.amps,'worn valves: suction up, head down, amps down');
ok(f.air.head>g.head+40&&f.air.subcool>g.subcool+7,'air in the system: head above what the liquid explains');
ok(f.bulb.superheat>g.superheat+8&&f.bulb.subcool>g.subcool-1&&f.bulb.drierDrop===0,'valve stuck closed: like a restriction, with no drop at the drier');
const oc=run({meter:'orifice',charge:1.2}),ou=run({meter:'orifice',charge:.8});row('orf over',oc);row('orf under',ou);ok(oc.superheat<o.superheat-1.5,'orifice overcharge lowers superheat');ok(ou.superheat>o.superheat+8,'orifice undercharge raises superheat');
// Nothing breaks anywhere you can push it.
let c=0;for(const meter of ['txv','orifice'])for(const outdoor of [55,75,95,115,122])for(const indoor of [66,75,84])for(const wet of [52,62,70])for(const air of [.15,.6,1.3])for(const condAir of [.05,.5,1])for(const charge of [.45,.9,1.35])for(const restrict of [0,.8])for(const valves of [.35,1]){if(wet>=indoor)continue;const r=run({meter,outdoor,indoor,wet,air,condAir,charge,restrict,valves});c++;for(const k of ['suction','head','superheat','subcool','suctionT','liquidT','discharge','supply','btuh','watts'])if(!Number.isFinite(r[k]))assert.fail(k+' is not a number');if(!(r.head>r.suction&&r.suction>0&&r.superheat>=0&&r.supply<=indoor+.01&&r.suctionT<=indoor+.01&&r.liquidT>=outdoor-.01))assert.fail(JSON.stringify(r))}
const r0=run({on:false,outdoor:95,indoor:75});near(r0.head,r0.suction,.01,'both sides level when off');
console.log(`Live split system: ${n} checks and ${c} odd settings, all sound.`);
