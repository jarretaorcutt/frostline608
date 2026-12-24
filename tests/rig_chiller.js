/* Checks the live chilled water plant in rig/chiller.js against the written lesson and against itself.   node tests/rig_chiller.js [-v] */
'use strict';
const assert=require('assert'),C=require('../rig/chiller.js'),talk=process.argv.includes('-v');let n=0;
const ok=(t,m)=>{n++;assert(t,m)},near=(a,b,d,m)=>ok(Math.abs(a-b)<=d,`${m}: ${a} is not within ${d} of ${b}`),at=o=>{const r=C.make(o).now();if(talk)console.log(JSON.stringify(o),['tons','supply','back','towerIn','towerOut','range','approach','vacuum','head','lift','kwton','condApproach'].map(k=>k+' '+r[k].toFixed(2)).join('  '));return r};
// The written lesson's own numbers.
near(C.tons(480,10),200,1e-9,'480 gpm x 10 / 24');near(C.tons(240,12),120,1e-9,'240 gpm x 12 / 24');near(C.tons(2.4,10),1,1e-9,'2.4 gpm a ton');
const day=at({});near(day.supply,44,.01,'leaves at 44');near(day.back,54,.05,'comes back at 54');near(day.tons,200,.05,'carries 200 tons');ok(day.name===300,'on a 300 ton nameplate');
// The tower: rated at 95 in, 85 out, 78 wet bulb. The wet bulb is a floor it never reaches.
near(C.tower(10,78),85,.02,'rated point');for(const wb of [40,60,70,78,84])for(const r of [2,6,10,14])for(const fan of [.3,1])for(const fill of [.4,1])ok(C.tower(r,wb,900,fan,fill)>wb,'never below the wet bulb');
ok(C.tower(10,65)<C.tower(10,78),'drier air, colder water');ok(C.tower(10,78,900,1,.5)>C.tower(10,78)+3,'a fouled deck leaves warmer water');ok(C.tower(10,78,900,.4)>C.tower(10,78)+4,'so does a slow fan');
ok(at({wb:25}).towerOut===55,'on a cold day the bypass holds tower water at 55');
// Load sets the range. The tower's condition sets the approach.
{const a=at({load:100}),b=at({load:200}),c=at({load:300,gpm:720});near(b.range/a.range,2,.08,'twice the load, twice the range');ok(c.range>b.range,'and on up');const d=at({fill:.5});near(d.range,b.range,.2,'a bad deck does not change the range');ok(d.approach>b.approach+3,'it changes the approach');near(d.approach,d.towerOut-78,1e-9,'approach is leaving water minus wet bulb')}
// Energy balance: the tower gets the building's heat and the compressor's too.
for(const o of [{},{load:120},{load:300,gpm:720},{wb:60},{scale:.5}]){const r=at(o);near(r.heat,r.tons*12000+r.kw*3412.14,r.heat*.003,'heat out = heat in + work');near(r.range*500*r.towerGpm,r.heat,r.heat*.003,'and the tower water carries it')}
// Power follows lift.
{const full=at({load:300,gpm:720,wb:78});ok(full.kwton>.5&&full.kwton<.62,'about 0.56 to 0.61 kW a ton at full load: '+full.kwton);const cool=at({wb:60});ok(cool.kwton<day.kwton-.08,'cooler tower water saves power');
 const s=at({scale:.6});ok(s.condApproach>day.condApproach+3&&s.head>day.head+1.5&&s.kwton>day.kwton*1.05,'scale widens the approach, lifts the head and costs power');near(s.range,day.range,.2,'without changing the range');
 const a=at({air:.5});ok(a.head>day.head+2&&a.kwton>day.kwton*1.05,'so does air');near(a.condApproach,day.condApproach,.1,'but air is not scale')}
// Low pressure: the evaporator is under vacuum, and the refrigerant is under 45 psia at 104 °F.
ok(day.vacuum>10&&day.vacuum<13,'evaporator in a vacuum: '+day.vacuum);ok(day.head>5&&day.head<20,'condenser a little above the air outside');ok(C.psia(104)<45,'low pressure by the federal test');near(C.satAt(C.psia(73)),73,.05,'chart reads both ways');near(C.psia(104),31.3,.2,'104 °F');
// Air gets in where there is vacuum. The purge's hours tell on the leak.
{const run=l=>{const p=C.make({leak:l});p.week(4);return p.now()},t=run(0),b=run(.4);ok(b.purgeHours>t.purgeHours*5,'a leak keeps the purge busy');ok(b.air<.05,'and the purge keeps up');const off=C.make({leak:.4,purge:false});off.week(3);ok(off.now().air>.5&&off.now().head>t.head+2,'without it, air piles up and the head climbs')}
// Water used.
near(at({load:300,gpm:720}).smoke,900*at({load:300,gpm:720}).range*.001,1e-9,'evaporation rule');ok(day.bleed>0&&day.bleed<day.smoke,'some is drained to keep minerals down');
let k=0;for(const load of [0,20,200,300,420])for(const wb of [20,50,78,86])for(const gpm of [240,480,900])for(const fan of [.05,1])for(const scale of [0,1])for(const air of [0,1])for(const on of [true,false]){const r=C.make({load,wb,gpm,fan,scale,air,on}).now();k++;for(const q in r)if(typeof r[q]==='number'&&!Number.isFinite(r[q]))assert.fail(q+' is not a number for '+JSON.stringify({load,wb,gpm,fan,scale,air,on}));if(r.towerOut<wb||r.evap>r.cond+20)assert.fail(JSON.stringify({load,wb,gpm,fan,scale,air,on,out:r.towerOut,evap:r.evap,cond:r.cond}))}
console.log(`Live chiller: ${n} checks and ${k} odd settings, all sound.`);
