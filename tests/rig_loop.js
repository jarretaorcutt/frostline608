/* The live hot water loop in rig/loop.js has to agree with the written boilers lesson. Run: node tests/rig_loop.js */
'use strict';
const assert=require('assert'),L=require('../rig/loop.js'),near=(a,b,d,m)=>assert(Math.abs(a-b)<=d,`${m}: ${a} should be ${b}`);
// The rule in the lesson: 500 x gallons a minute x the drop.
near(L.carry(10,20),100000,0,'heat carried');near(L.carry(1,20),10000,0,'one gallon a minute');
// The worked example: a house that loses 60,000 Btu an hour, 12 gallons a minute and a 10 degree drop. At half speed, 6 and 20.
const full=L.solve({speed:1}),half=L.solve({speed:.5});near(full.gpm,12,.05,'flow at full speed');near(full.drop,10,.05,'drop at full speed');near(half.gpm,6,.03,'flow at half speed');near(half.drop,20,.1,'drop at half speed');near(half.supply,180,.2,'water out');near(half.ret,160,.2,'water back');
// The pump laws: flow with speed, head with its square, power with its cube.
near(half.head/full.head,.25,.002,'head at half speed');near(half.power,12.5,.001,'power at half speed');near(L.head(0,1),10.5,.001,'head with no flow');near(L.head(15,1),5,.7,'head at 15 gallons a minute');
// One zone shut sends more through the other, but less in all.
const one=L.solve({z2:0});assert(one.gpm1>full.gpm1&&one.gpm<full.gpm&&one.gpm2===0);assert(L.solve({air:1}).gpm2<.5,'trapped air should nearly stop upstairs');
// Water grows. A good tank holds the pressure near 20 psi. One with no air in it, or too much, opens the 30 psi valve.
const hot=c=>L.solve({set:180,speed:.5,charge:c});near(L.pressure({mean:50}).free,12,.05,'cold pressure');near(hot(12).psi,20.4,.6,'hot pressure');assert(!hot(12).relief&&hot(0).relief&&hot(22).relief);near(hot(12).grown,.48,.02,'gallons of growth');
for(let c=0,was=1e9;c<=12;c++){const p=hot(c).free;assert(p<was,'more air, less pressure');was=p}
// A mild day. The house holds 70 with water cool enough to make the boiler condense.
const mild=t=>L.solve({outdoor:40,speed:.5,set:t});assert(mild(180).keeps&&mild(180).condense===0);assert(mild(132).keeps&&mild(132).ret<130&&mild(132).condense>0);assert(!mild(115).keeps&&mild(115).room1<70);
// Through time: a cold start warms up, the burner cycles between its settings, and nothing passes the limits.
const s=L.make({water:50,room1:64,room2:64,outdoor:10});let on=0,was=false,top=0;for(let i=0;i<360;i++){L.step(s,60);if(s.firing&&!was)on++;was=s.firing;top=Math.max(top,s.water)}assert(top<=181&&top>178,`aquastat ${top}`);assert(on>2,'the burner cycles');near(s.room1,70,1,'downstairs');near(s.room2,70,1,'upstairs');assert(s.psi>14&&s.psi<22&&!s.relief);
// The low-water cutoff wins over a call for heat.
const dry=L.make({water:170,level:.3,room1:60});L.step(dry,120);assert(!dry.firing&&dry.lowWater);
// Pumping away from the expansion tank raises the pressure upstairs. Pumping toward it lowers it by the same amount.
near(L.top(12),4.2,.02,'cold pressure upstairs, pump off');{const up=L.top(12,full.head,true)-L.top(12),down=L.top(12)-L.top(12,full.head,false);assert(up>1);near(up,down,1e-9,'same change either way')}
// Nothing breaks at odd settings.
let seen=0;for(const outdoor of [-20,20,69])for(const set of [null,90,140,200])for(const speed of [0,.05,.5,1.2])for(const z1 of [0,.4,1])for(const z2 of [0,1])for(const air of [0,1])for(const charge of [0,12,28]){const n=L.solve({outdoor,set,speed,z1,z2,air,charge});for(const k in n)if(typeof n[k]==='number')assert(Number.isFinite(n[k]),`${k} at ${JSON.stringify({outdoor,set,speed,z1,z2,air,charge})}`);assert(n.ret<=n.supply+1e-9&&n.psi<=30);seen++}
console.log(`Hot water loop holds. ${seen} odd settings, all sound.`);
