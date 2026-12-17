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
// Every calculator gives clean text at each end of each control.
let n=0;for(const [name,t] of Object.entries(TOOLS)){const base=Object.fromEntries(t.fields.map(x=>[x.k,x.val]));
 const tries=[base];for(const x of t.fields)for(const v of x.check?[true,false]:x.options?x.options.map(o=>o[0]):[x.min,x.max])tries.push({...base,[x.k]:v});
 tries.push(Object.fromEntries(t.fields.map(x=>[x.k,x.check?true:x.options?x.options.at(-1)[0]:x.max])),Object.fromEntries(t.fields.map(x=>[x.k,x.check?false:x.options?x.options[0][0]:x.min])));
 for(const v of tries){const r=t.run(v),s=JSON.stringify(r);assert(!/NaN|undefined|Infinity|null/.test(s),name+' '+JSON.stringify(v)+' '+s.match(/.{60}(NaN|undefined|Infinity|null).{30}/));assert(r.read.length&&r.say,name);n++}}
console.log(`Course math passed. ${Object.keys(TOOLS).length} calculators, ${n} settings.`);
