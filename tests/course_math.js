/* Checks the course calculators against hand-worked answers. Run: node tests/course_math.js */
const assert=require('assert');global.document={querySelector(){},querySelectorAll:()=>[]};
const {M,TOOLS}=require('../course/course.js');
const near=(a,b,t,n)=>assert(Math.abs(a-b)<=t,`${n}: ${a} is not within ${t} of ${b}`);
// Heat: 0.5 × 32, then 144, 180 and 970 Btu.
assert.strictEqual(M.water(100).state,'Ice and water');assert.strictEqual(M.water(100).kind,'latent');near(M.water(250).t,122,.01,'water at 250 Btu');near(M.water(800).t,212,.01,'boiling');
// Module examples.
near(M.cfm(24000,20),1111,1,'airflow');near(M.stop(47.7,1.06,27.5),67.95,.01,'cylinder');near(M.tons(480,54,44),200,0,'tons');near(M.gas(1.5,95),15.79,.01,'gas');near(M.electric(.15,3),14.65,.01,'electric');
// ASHRAE moist air at sea level: 75°F and 50% is about 55°F dew point, 62.6°F wet bulb, 65 grains, 28.1 Btu/lb. 95°F and 40% is about 67°F dew, 75°F wet bulb.
let a=M.air(75,50);near(a.dew,55.1,.3,'dew');near(a.wb,62.6,.3,'wet bulb');near(a.gr,64.9,.6,'grains');near(a.h,28.1,.15,'enthalpy');
a=M.air(95,40);near(a.dew,66.7,.5,'dew 95');near(a.wb,75,.6,'wet bulb 95');a=M.air(70,100);near(a.dew,70,.1,'saturated');near(a.wb,70,.1,'saturated wet bulb');
// OSHA 1910.252(c)(2): each trigger on its own, and the edges.
assert.deepStrictEqual(M.vent(50,50,16,4,false).why,[]);assert.strictEqual(M.vent(50,50,16,5,false).cfm,10000);assert.strictEqual(M.vent(100,100,14,3,false).why.length,1);assert.strictEqual(M.vent(100,100,20,1,true).cfm,2000);
// Compression ratio in absolute pressure, and the same two pressures the cycle module uses.
near(M.ratio(118,318),2.507,.001,'ratio');near(M.ratio(45,285),5.02,.01,'ratio quiz');
// Target superheat. The printed chart gives 13.9 at 68/95, 19.0 at 68/85 and 17.8 at 70/95.
near(M.target(67,95),13,0,'target');for(const [wb,db,chart] of [[68,95,13.9],[68,85,19],[70,95,17.8],[64,95,5.6],[72,110,15.3]])near(M.target(wb,db),chart,3,'target '+wb+'/'+db);
// 1,000,000 ÷ (2 × π × 60) = 2,652.6
near(M.farads(1,1),2652.58,.01,'capacitor');near(M.farads(5.58,370),40,.05,'40 microfarads');
// Wet pad. Published example: 40°C air with a 24°C wet bulb and 85% gives 26.4°C at 82%. 27% humidity gives that wet bulb.
a=M.pad(104,27,85);near((a.wb-32)/1.8,24,.4,'pad wet bulb');near((a.t-32)/1.8,26.4,.4,'pad supply');near(a.rh,82,1.5,'pad humidity');near(M.pad(90,40,100).rh,100,.2,'a perfect pad saturates');
near(M.gpm(100000,20),10,0,'water flow');
// A 36,000 Btu/h gas heater rated at 36.4 gallons an hour through a 90°F rise, and 40 gallons from 50 to 120°F.
near(M.recover(27300,90),36.4,.05,'recovery');near(40*8.33*70/27300*60,51.3,.1,'minutes to heat 40 gallons');near(M.velocity(1200,20,25),345.6,.1,'filter speed');
assert.deepStrictEqual([M.defrost(45,35)[0],M.defrost(36,26)[1],M.defrost(0,-10)[0]],['Not needed',16,'Hot gas or electric']);
// Suction scales. Daikin and Goodman chart points, then two other makers: Honeywell R-454B dew 45.7°F at 120 psig and 38.8°F at 105, National Refrigerants R-32 133 psig at 45°F.
near(M.boil('R-454B',107.7),40,.01,'454B chart');near(M.boil('R-410A',118.4),40,.01,'410A chart');near(M.boil('R-454B',120),45.7,.15,'454B Honeywell');near(M.boil('R-454B',105),38.8,.15,'454B Honeywell low');near(M.boil('R-32',133),45,.1,'32 National');
assert.deepStrictEqual([M.boil('R-454B',118),M.boil('R-410A',118)].map(Math.round),[45,40]);
// A2L room size. Lennox tables, sea level: pounds, square feet, cfm. Johnson Controls: 6 lb is 90 sq ft and 162.6 cfm.
for(const [lb,ft,cfm] of [[10,149.9,271],[15,224.9,406],[20,299.9,541],[30,449.8,812],[6,90,162.6]]){const R=M.room('R-454B',lb,400);near(R.least,ft,.2,lb+' lb floor');near(R.mix,cfm,.8,lb+' lb air')}
// Carrier allows a quarter, so 5 lb needs 147 sq ft. Lennox altitude example: 164 cfm × 1.05. Trane: half the burning limit in 11,500 cubic feet is 106 lb.
near(M.room('R-454B',5,400,.25).least,147,3.5,'quarter factor');near(M.room('R-454B',6,400,.5,1.05).mix/M.room('R-454B',6,400).mix,1.05,1e-9,'altitude');near(M.room('R-454B',5,11500/7.218).most,106,.5,'Trane volume');
// No room size under about 4 lb. Printed limits are 3.9 lb for R-454B and 4.1 for R-32.
near(M.room('R-454B',5,400).free,3.91,.02,'454B no limit');near(M.room('R-32',5,400).free,4.1,.06,'32 no limit');{const R=M.room('R-32',12,300);near(R.part*300*7.218*.0191,12,.05,'share of the burning limit')}
// Every calculator gives clean text at each end of each control.
let n=0;for(const [name,t] of Object.entries(TOOLS)){const base=Object.fromEntries(t.fields.map(x=>[x.k,x.val]));
 const tries=[base];for(const x of t.fields)for(const v of x.check?[true,false]:x.options?x.options.map(o=>o[0]):[x.min,x.max])tries.push({...base,[x.k]:v});
 tries.push(Object.fromEntries(t.fields.map(x=>[x.k,x.check?true:x.options?x.options.at(-1)[0]:x.max])),Object.fromEntries(t.fields.map(x=>[x.k,x.check?false:x.options?x.options[0][0]:x.min])));
 for(const v of tries){const r=t.run(v),s=JSON.stringify(r);assert(!/NaN|undefined|Infinity|null/.test(s),name+' '+JSON.stringify(v)+' '+s.match(/.{60}(NaN|undefined|Infinity|null).{30}/));assert(r.read.length&&r.say,name);n++}}
console.log(`Course math passed. ${Object.keys(TOOLS).length} calculators, ${n} settings.`);
