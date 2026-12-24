/* Checks the live evaporative cooler and absorption loop in rig/evap.js against the written lesson.   node tests/rig_evap.js [-v] */
'use strict';
const assert=require('assert'),E=require('../rig/evap.js'),talk=process.argv.includes('-v');let n=0;
const ok=(t,m)=>{n++;assert(t,m)},near=(a,b,d,m)=>ok(Math.abs(a-b)<=d,`${m}: ${a} is not within ${d} of ${b}`),at=o=>{const r=E.make(o).now();if(talk)console.log(JSON.stringify(o),['db','wb','rh','out','rhOut','drop','added','room','rhRoom','dewRoom','gph'].map(k=>k+' '+r[k].toFixed(1)).join('  '));return r};
// The written lesson's worked examples.
near(at({db:105,wb:68}).out,75.4,.01,'105 and 68 at 80%');near(at({db:105,wb:76}).out,81.8,.01,'105 and 76 at 80%');near(at({db:95,wb:65}).out,71,.01,'95 and 65 at 80%');
// Moist air against textbook values: 95 °F dry, 75 °F wet is about 40% and 0.0141 lb a pound. 75 and 63 is about 50%.
near(E.wetness(95,75),.0141,.0003,'moisture at 95/75');near(E.humid(95,E.wetness(95,75)),40,1.2,'humidity at 95/75');near(E.humid(75,E.wetness(75,62.5)),50,1.2,'humidity at 75/62.5');near(E.dew(E.fromRh(75,50)),55.1,.6,'dew point at 75 and 50%');
for(const db of [70,85,105,115])for(const rh of [5,20,50,80,99]){const w=E.fromRh(db,rh),wb=E.wetbulb(db,w);near(E.humid(db,w),rh,.01,'humidity there and back');near(E.wetness(db,wb),w,1e-5,'wet bulb there and back');ok(wb<=db+1e-6,'wet bulb under dry bulb')}
// The wet bulb is a floor. Dry air cools a lot, humid air hardly at all.
for(const rh of [5,20,40,60,80,95])for(const eff of [.4,.8,.95]){const r=at({db:100,rh,eff});ok(r.out>=r.wb-1e-9&&r.out<=100,'between the wet bulb and the dry bulb');ok(r.rhOut<=100&&r.rhOut>=r.rh-.5,'comes out damper');near(E.enth(r.out,r.wOut),E.enth(r.db,r.w),.55,'heat only changes form')}
{const dry=at({db:100,rh:10}),damp=at({db:100,rh:80});ok(dry.drop>26,'dry air drops '+dry.drop.toFixed(1));ok(damp.drop<6,'humid air drops '+damp.drop.toFixed(1))}
// Indirect adds no water and cools less.
{const d=at({}),i=at({mode:'indirect'});near(i.wOut,i.w,1e-12,'no water added');ok(i.out>d.out+4&&i.out<i.db-10,'cools, but less');ok(i.rhOut<d.rhOut-25,'and comes out drier')}
// Shut windows, a dry pad, a crusted pad.
{const open=at({}),shut=at({windows:0});ok(open.room<82&&open.room>open.out,'an open house holds '+open.room.toFixed(1));ok(shut.room>open.room+6,'a shut one gets away: '+shut.room.toFixed(1));ok(shut.flow<open.flow*.3,'because air cannot get through')}
near(at({pump:false}).drop,0,1e-9,'no water, no cooling');
{const a=E.make({}),b=E.make({bleed:false});a.days(45);b.days(45);ok(b.now().reach<50&&a.now().reach>75,`bleeding keeps the pad good: ${a.now().reach.toFixed(0)} against ${b.now().reach.toFixed(0)}`);ok(b.now().out>a.now().out+8,'and the air shows it')}
ok(at({}).gph>5&&at({}).gph<25,'gallons an hour: '+at({}).gph.toFixed(1));
// Absorption: water boiling at 40 °F needs a deep vacuum. No heat, no cooling. Air spoils it.
{const r=E.absorb({});near(r.chilled,44,.01,'makes 44 °F water');ok(r.evap>=36,'stays above freezing');ok(r.low<.2&&r.high<1.2,`deep vacuum on both sides: ${r.low.toFixed(3)} and ${r.high.toFixed(2)} psia`);near(E.pws(40),.1217,.001,'water boils at 40 °F near 0.12 psia');near(E.pws(100),.950,.006,'and at 100 °F near 0.95');
 ok(E.absorb({heat:0}).chilled===54,'no heat, no cooling');ok(E.absorb({pump:false}).chilled===54,'no pump either');ok(E.absorb({air:1}).chilled>51,'air ruins it');ok(E.absorb({heat:.5}).chilled>44,'half the heat, less cooling')}
let k=0;for(const db of [60,80,105,120])for(const rh of [2,50,100])for(const eff of [0,.8,1])for(const scale of [0,1])for(const windows of [0,1])for(const fan of [true,false])for(const mode of ['direct','indirect']){const r=E.make({db,rh,eff,scale,windows,fan,mode}).now();k++;for(const q in r)if(typeof r[q]==='number'&&!Number.isFinite(r[q]))assert.fail(q+' '+JSON.stringify({db,rh,eff,scale,windows,fan,mode}));if(r.out<r.wb-1e-6||r.rhOut>100.01)assert.fail(JSON.stringify({db,rh,eff,mode,out:r.out,wb:r.wb}))}
console.log(`Live evaporative cooler: ${n} checks and ${k} odd settings, all sound.`);
