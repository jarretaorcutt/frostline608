/* The live walk-in must behave like a real one. Run: node tests/rig_walkin.js   (-v prints a day of readings) */
'use strict';
const assert=require('assert'),W=require('../rig/walkin.js');let n=0;const ok=(v,m)=>{n++;assert(v,m)},near=(a,b,d,m)=>ok(Math.abs(a-b)<=d,`${m}: ${(+a).toFixed(2)} should be within ${d} of ${b}`);
const show=process.argv.includes('-v'),row=(k,r)=>show&&console.log(k.padEnd(14),`box ${r.box.toFixed(1)}  product ${r.product.toFixed(1)}  coil ${r.coil.toFixed(1)}  suction ${r.suction.toFixed(1)}  frost ${r.frost.toFixed(1)} lb  air ${(r.air*100).toFixed(0)}%  ${r.phase}${r.compressor?' comp':''}${r.fans?' fans':''}${r.heaters?' heat':''}`);
// The written lesson's worked numbers.
near(W.size(120000,16),7500,.01,'cooler: 120,000 a day in 16 hours');near(W.size(160000,16),10000,.01,'160,000 a day in 16 hours');near(W.size(144000,18),8000,.01,'freezer: 144,000 a day in 18 hours');
// A clean coil at design runs ten degrees below the box.
const f=W.make({set:0,frost:0}),c=W.make({set:36,frost:0});near(f.now().coil,-10,.3,'freezer coil');near(c.now().coil,26,.3,'cooler coil');near(f.now().moved,8000,120,'freezer moves its size');near(c.now().moved,7500,120,'cooler moves its size');
ok(c.cooler&&c.now().needs==='off-cycle','a 36 °F box can melt its own frost');ok(!f.cooler&&f.now().needs==='heat','a 0 °F box cannot');ok(W.make({set:35}).cooler&&!W.make({set:34}).cooler,'the line is 35 °F');
near(W.psat(-10),24.6,.05,'R-404A at -10');near(W.psat(0),33.7,.05,'R-404A at 0');for(let t=-59;t<50;t++)ok(W.psat(t)>W.psat(t-1),'pressure climbs with temperature');
// A smaller gap keeps the box damp.
ok(W.humidity(8)>85&&W.humidity(11)>79&&W.humidity(11)<86&&W.humidity(14)>65&&W.humidity(14)<80&&W.humidity(20)>50&&W.humidity(20)<65,'humidity follows the gap');
// An ordinary day in the freezer: it stays cold, defrosts four times, and ends every one on temperature.
{const w=W.make({set:0,frost:0});let hi=-99,lo=99,most=0,ends=[];for(let i=0;i<24*60;i++){const was=w.w.phase;w.step(1/60);const r=w.now();hi=Math.max(hi,r.box);lo=Math.min(lo,r.box);most=Math.max(most,r.frost);if(was==='heat'&&w.w.phase==='drip')ends.push([w.w.ended,r.frost]);if(show&&i%60===0)row('hour '+(i/60),r)}
 const r=w.now();ok(ends.length>=3&&ends.length<=4,'a defrost about every six hours: '+ends.length);ok(ends.every(([e,q])=>e==='warm'&&q<.05),'each one clears the coil and stops on temperature');ok(hi<14&&lo>-6,`the box stays near 0: ${lo.toFixed(1)} to ${hi.toFixed(1)}`);ok(r.product<6,'the product barely moves');ok(most>3&&most<11,'frost between defrosts is pounds, not tons: '+most.toFixed(1));ok(w.w.run/24*24>12&&w.w.run<22,'the compressor gets time off: '+w.w.run.toFixed(1)+' h');ok(w.w.drained>10,'the water went down the drain')}
// One defrost, step by step.
{const w=W.make({set:0,frost:6});const cold=w.now();w.start();w.step(1/60);let r=w.now();ok(!r.compressor&&!r.solenoid&&!r.fans&&r.heaters,'defrost: valve shut, compressor and fans off, heat on');
 let held=0,mins=0,warm=0;while(w.w.phase==='heat'){w.step(1/120);mins+=.5;const q=w.now();if(q.frost>.05&&Math.abs(q.coil-32)<.05)held+=.5;warm=Math.max(warm,q.coil)}
 row('heat off',w.now());ok(held>5,'the coil waits at 32 °F while frost melts: '+held+' min');ok(mins>12&&mins<32,'it takes about twenty minutes: '+mins);ok(warm>=55,'it ends near 55 °F');r=w.now();ok(r.compressor&&!r.fans,'compressor first, fans later');let wait=0;while(w.w.phase==='drip'){w.step(1/120);wait+=.5}r=w.now();ok(r.fans&&r.coil<=25.01&&wait>=1&&wait<=8,'fans come back once the coil is below freezing: '+wait+' min');ok(r.box>cold.box+3&&r.box<16,'the box warmed a little: '+r.box.toFixed(1))}
// Turn defrost off and let it run: ice chokes the coil, suction falls, the box warms.
{const w=W.make({set:0,frost:.5,defrost:false}),a=w.now();let last=a;for(let i=1;i<=6;i++){w.step(8);const r=w.now();row(i*8+' h, no defrost',r);if(i>1&&i<5)ok(r.ice>=last.ice,'frost only builds');last=r}
 ok(last.ice>.85,'after two days the coil is packed: '+last.ice.toFixed(2));ok(last.clear<.25,'hardly any air gets through');ok(last.suction<a.suction-8,`suction is down from ${a.suction.toFixed(0)} to ${last.suction.toFixed(0)}`);ok(last.box>10,'the box is warming: '+last.box.toFixed(1));ok(last.compressor,'and the compressor never rests');
 // Then defrost it: too much ice for one go, so the clock ends the first one.
 w.start();while(w.w.phase==='heat')w.step(1/120);ok(w.w.ended==='time'||w.w.frost<1,'a packed coil can outlast one defrost');for(let i=0;i<3&&w.w.frost>.05;i++){w.set({phase:'cool'});w.start();while(w.w.phase==='heat')w.step(1/120)}ok(w.w.frost<.05,'a few more clear it');w.set({defrost:true});w.step(18);row('18 h later',w.now());ok(w.now().box<6,'and the box comes back')}
// A cooler clears itself in the off-cycle. A 34 °F box left on off-cycle does not keep up.
{const w=W.make({set:36,frost:4});let least=9;for(let i=0;i<24*30;i++){w.step(1/30);least=Math.min(least,w.now().frost)}ok(least<.05,'off-cycle melts it: '+least.toFixed(2));ok(Math.abs(w.now().box-36)<3,'and the box holds')}
// A phase set by hand reads right at once, before any time passes.
{const w=W.make({set:0});const on=()=>{const r=w.now();return[r.solenoid,r.compressor,r.heaters,r.fans].map(Number).join('')};
 w.set({phase:'pump'});ok(on()==='0000'&&w.now().suction<5,'pumped down: all still, low side near empty '+on());w.step(1);ok(on()==='0000','and it stays that way');
 w.set({phase:'heat'});ok(on()==='0010','heat only');w.set({phase:'drip',coil:48});ok(on()==='1100','compressor back, fans waiting');w.step(.4);ok(on()==='1101'&&w.w.coil<=25,'fans once the coil is cold');
 w.set({box:-1.7,phase:'cool'});ok(on()==='0001','box cold enough: valve shut, compressor off, fans still moving air');w.set({box:1});ok(on()==='1101','and back on as it warms');
 w.set({set:0,phase:'drip',coil:50,frost:0,box:3});ok(w.w.coil===50&&w.w.box===3&&w.w.phase==='drip','what you name sticks, even with a new setting');
 const c=w.copy();c.step(3);ok(c.w.clock>w.w.clock+2.9,'a twin runs ahead');ok(w.now().clock<c.now().clock,'and leaves the first alone')}
// A frozen drain puts the water on the floor.
{const w=W.make({set:0,frost:6,drain:false});w.start();w.step(1);ok(w.w.spilled>5&&w.w.drained===0,'no drain, wet floor')}
// Nothing breaks anywhere you can push it.
let k=0;for(const set of [-10,0,20,34,35,36,40])for(const doors of [0,1,3])for(const outdoor of [20,95,115])for(const gap of [6,10,22])for(const defrost of [true,false])for(const on of [true,false]){const w=W.make({set,doors,outdoor,gap,defrost,on,frost:12});w.step(30);const r=w.now();k++;for(const q of ['box','product','coil','suction','frost','air','rh'])if(!Number.isFinite(r[q]))assert.fail(q+' is not a number');if(r.frost<-1e-6||r.frost>W.SOLID+1e-6||r.coil>81||r.box>80||r.box<-30)assert.fail(JSON.stringify({set,doors,outdoor,gap,defrost,on,box:r.box,coil:r.coil,frost:r.frost}))}
console.log(`Live walk-in: ${n} checks and ${k} odd settings, all sound.`);
