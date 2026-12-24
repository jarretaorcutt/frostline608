/* The glass vessel must follow the steam tables and the numbers the lesson prints. Run: node tests/rig_water.js */
'use strict';
const assert=require('assert'),W=require('../rig/water.js'),{run}=W;let n=0;const ok=(v,m)=>{n++;assert(v,m)},near=(a,b,d,m)=>ok(Math.abs(a-b)<=d,`${m}: ${a} should be within ${d} of ${b}`);
// Published points: °F and psia.
for(const [t,p,d] of [[32,.0885,.0004],[72,.3889,.002],[100,.9503,.004],[212,14.71,.03],[250,29.84,.08],[300,67.03,.2]]){near(W.psat(t),p,d,`boiling pressure at ${t}`);near(W.tsat(W.psat(t)),t,.02,'round trip')}
near(W.hfg(212),970,1,'Btu to boil a pound at sea level');near(W.hfg(72),1053,1.5,'Btu to boil a pound at 72');
// The heating curve, turn by turn.
const T=h=>run({heat:h}).temp;near(T(0),0,.01,'ice at the start');near(T(16),32,.01,'16 Btu warm the ice');near(T(90),32,.01,'stuck while it melts');near(T(159.9),32,.01,'still stuck');near(T(160+68),100,.01,'one Btu, one degree');near(T(340),212,.01,'180 Btu to boiling');near(T(900),212,.01,'stuck while it boils');ok(T(1330)>212,'steam alone gets hotter');
near(W.MELTED-W.WARM,144,0,'melting');near(W.BOILS-W.MELTED,180,0,'warming');near(W.DRY-W.BOILS,970,0,'boiling');near(run({heat:88}).ice,.5,.001,'half melted');near(run({heat:340+485,flame:1}).liquid,.5,.001,'half boiled away');
let last=-1;for(let h=0;h<1400;h+=3){const r=run({heat:h});ok(r.temp>=last-1e-9,'never cools while heat goes in');near(r.ice+r.liquid+r.vapor,1,1e-9,'a pound stays a pound');near(r.sensible+r.latent,h,.01,'every Btu is counted');last=r.temp}
// Shut the vent.
const open=run({heat:360,flame:1,vent:1}),shut=run({heat:360,flame:1,vent:0});near(open.temp,212,.4,'open vent boils at 212');ok(open.psig<.1,'open vent holds no pressure');near(shut.psig,15,.01,'the relief valve holds it at 15');near(shut.temp,250,.5,'15 psig boils at 250');ok(shut.relief===1&&open.relief===0,'relief opens only when it must');
last=0;for(let v=1;v>=0;v-=.02){const r=run({heat:360,flame:1,vent:v});ok(r.psig>=last-1e-6,'closing the vent never lowers pressure');near(r.temp,W.tsat(r.psia),.06,'it stays on the boiling line');last=r.psig}
near(run({heat:360,flame:1,vent:.3}).psig,10.5,1.2,'vent 30 percent open');
// Pull a vacuum on room temperature water.
const room=W.MELTED+40,at=v=>run({heat:room,vacuum:v});near(at(20).temp,72,.01,'no boiling yet at 20 inches');near(at(20).boilsAt,161,1,'20 inches boils at 161');ok(at(28.9).boil===0&&at(29.3).boil>0,'72 degree water starts to boil just past 29 inches');near(W.psat(72)*51715,20100,120,'that is about 20,000 microns');ok(at(29.5).temp<72&&at(29.5).temp>32,'boiling chills what is left');near(at(29.75).temp,32,.2,'down to freezing');
const iced=run({heat:room,vacuum:29.75,frozen:1});near(iced.gone,.15,.02,'about a seventh leaves as vapor');ok(iced.ice>.84&&iced.liquid===0,'the rest is ice');
// Refrigerant in the same vessel.
near(run({fluid:'R-410A',psig:118}).temp,40,.3,'R-410A at 118 psig');near(run({fluid:'R-410A',psig:318}).temp,100,.3,'R-410A at 318 psig');ok(run({fluid:'R-410A',psig:118,air:75}).state==='boiling'&&run({fluid:'R-410A',psig:365,air:95}).state==='condensing','boils in warm air, condenses in cooler air');
// A ton of cooling.
near(W.TON,288000,0,'a ton of ice');near(W.lasts(12000),24,1e-9,'12,000 Btu an hour melts it in a day');
console.log(`Ice, water and steam: ${n} checks, all sound.`);
