/* Headless test of the Lab Design Studio rules. Run: node tests/studio_rules.js */
const fs=require('fs'),path=require('path'),assert=require('assert');
const E=require('../studio/engine.js'),D=n=>JSON.parse(fs.readFileSync(path.join(__dirname,'../studio/data',n+'.json'),'utf8'));
E.setCatalog(D('catalog'));
const packs=[D('safety-hvac'),D('access')],data=D('challenges');
const load=l=>{const room={...l.room};return{room,items:l.items.map(([t,x,y,r,o,lock],i)=>E.settle({id:'i'+i,t,x,y,r,o:{...(o||{})},lock:!!lock},room))}};
const run=(L,goals)=>E.check(L,packs,goals);
const failing=R=>R.results.filter(r=>['fail','warn','note'].includes(r.status)).map(r=>r.id).sort();
const one=(L,id)=>run(L).results.find(r=>r.id===id);
const show=process.argv.includes('-v');
const print=R=>{if(show)for(const r of R.results)console.log(r.status.padEnd(5),r.id.padEnd(28),r.msg)};

// Every rule in both packs has a check or is marked for human judgement, plus a title and a source.
for(const p of packs)for(const r of p.rules){assert(E.handled.includes(r.id),r.id);assert(r.title&&r.why&&r.source.cite,r.id)}

// A piece that points to a lesson points to one that exists, by its real name.
for(const c of D('catalog'))if(c.learn){const page=fs.readFileSync(path.join(__dirname,'../course',c.learn[0]+'.html'),'utf8');assert(page.includes(c.learn[1].replace('&','&amp;')),c.id+' lesson')}

// The model lab passes everything.
const model=load(data.layouts.model);let R=run(model);print(R);
assert.deepStrictEqual(failing(R),[]);assert.strictEqual(R.counts.na,0);assert.strictEqual(R.counts.judge,2);

// It also meets the goals of challenge 1.
const goals=data.challenges.find(c=>c.id==='build').goals;assert(run(model,goals).done);

// The lab pictured on the home page passes everything too.
assert.deepStrictEqual(failing(run(load(data.layouts.hero))),[]);

// Challenge 2 starts with exactly the barriers it describes, and each fix uncovers the next one.
let L=load(data.layouts.section2);if(show)console.log('--- section 2');R=run(L);print(R);
assert.deepStrictEqual(failing(R),['accessible-eyewash','accessible-share','alarms-visible','route-width','turning-space']);
L.items.find(i=>i.t==='station').o.bench='accessible';
assert(failing(run(L)).includes('reach-range'),'the high shut-off shows up once the bench is accessible');
L.items.filter(i=>i.t==='station')[0].o.shutoff='40';
L.items.filter(i=>i.t==='alarm').forEach(i=>i.o.signal='both');
L.items.find(i=>i.t==='eyewash').o.model='ada';
L.items.filter(i=>i.t==='recovery')[1].y+=12;
L.items=L.items.filter(i=>i.o.len!=='2.5');
R=run(L,data.challenges.find(c=>c.id==='accommodate').goals);print(R);assert.deepStrictEqual(failing(R),[]);assert(R.done);

// Challenge 3 can be solved in 60 x 80 ft.
L=load({room:data.layouts.budget.room,items:[...data.layouts.budget.items,
 ['station',13,22,0,{bench:'accessible'}],['station',13,37,0],['station',13,52,0],['station',40,22,0],['station',40,37,0],['station',40,52,0],
 ['instructor',26,12,0],['recovery',26,30.5,0],['recovery',26,45.5,0],['condenser',26.5,37.5,0],
 ['eyewash',0,30,270,{model:'ada'}],['eyewash',60,45,90],['extinguisher',14,80,180],['extinguisher',58,0,0],['extinguisher',60,58,90],['extinguisher',0,16,270],
 ['alarm',34,0,0],['flammable',6,1,0],['shelf',18,1,0],['brazing',58.75,66,90],['brazing',58.75,74,90],['oxygen',46,79,180],['fuelgas',23,79,180]]});
if(show)console.log('--- budget');R=run(L,data.challenges.find(c=>c.id==='budget').goals);print(R);assert.deepStrictEqual(failing(R),[]);assert(R.done);

// Challenge 4 has exactly five violations, each tied to pieces a student can flag.
L=load(data.layouts.broken);if(show)console.log('--- broken');R=run(L);print(R);
assert.deepStrictEqual(failing(R),['brazing-ventilation','electrical-working-space','eyewash-travel','flammable-cabinet','oxygen-fuel-separation']);
for(const r of R.results.filter(r=>r.status==='fail'))assert(r.items.length,r.id);

// Measured edges: 36 in passes and 30 in fails the access route, while OSHA accepts 30 in.
const door=(x,y,use)=>['door',x,y,0,{leaf:'72',use}];
for(const [g,route,exit] of [[3,'pass','pass'],[2.5,'fail','pass'],[2,'fail','fail']]){
 const t=load({room:{w:30,d:40,h:16},items:[door(6,40,'main'),['wall',5,20,0],['wall',10+g+5,20,0],['wall',20+g+3,20,0],['station',8,10,0,{bench:'accessible'}]]});
 t.items[3].x=30-5;E.settle(t.items[3],t.room);t.items[2].x=10+g+5;
 // Close the overlap the third wall would create by shortening the test to what fits.
 t.items=t.items.filter((i,k)=>k!==3||20+g<30);t.items.forEach(i=>i.o=i.o||{});
 assert.strictEqual(one(t,'route-width').status,route,'route '+g);assert.strictEqual(one(t,'exit-access-width').status,exit,'exit '+g);
}

// Brazing air: 10,000 cu ft per bench and a 16 ft ceiling, or 2,000 cfm each.
const braze=(h,cfm,n)=>one(load({room:{w:50,d:50,h,cfm},items:Array.from({length:n},(_,i)=>['brazing',8+i*10,10,0,{exhaust:'none'}])}),'brazing-ventilation').status;
assert.strictEqual(braze(16,0,4),'pass');assert.strictEqual(braze(16,0,5),'fail');assert.strictEqual(braze(15,0,1),'fail');assert.strictEqual(braze(15,2000,1),'pass');assert.strictEqual(braze(15,2000,2),'fail');

// Cylinders: 20 ft apart passes, 19.5 ft fails, a rated barrier fixes it.
const gas=(d,wall)=>one(load({room:{w:60,d:30,h:16},items:[['oxygen',10,10,0],['fuelgas',12.5+d,10,0],...(wall?[['barrier',20,10,90]]:[])]}),'oxygen-fuel-separation').status;
assert.strictEqual(gas(20),'pass');assert.strictEqual(gas(19.5),'fail');assert.strictEqual(gas(10,true),'pass');

// A lowered bench without knee space is a trap.
assert.strictEqual(one(load({room:{w:40,d:40,h:16},items:[['station',20,20,0,{bench:'low'}]]}),'work-surface').status,'fail');

// The one minute build: six kits hold every piece of the finished lab once, nothing lands on anything else, and each press meets more rules until all pass.
{const starts=D('starts'),q=starts.quick,lab=data.layouts[q.layout],all=[...q.base,...q.kits.flatMap(k=>k.items)];
 assert.deepStrictEqual([...all].sort((a,b)=>a-b),lab.items.map((_,i)=>i));
 for(const order of [[0,1,2,3,4,5],[5,4,3,2,1,0]]){let have=[...q.base],met=-1;for(const k of order){have=have.concat(q.kits[k].items);const r=run(load({room:lab.room,items:have.map(i=>lab.items[i])}));assert(!failing(r).includes('overlap'));assert(r.counts.pass>met,'kit '+k);met=r.counts.pass}assert.strictEqual(met,29)}
 assert.deepStrictEqual(failing(run(load(data.layouts[starts.tour.layout]))),[])}

// A blocked route shows where it is pinched. Section 2 has a 30 in gap in its partition.
{const m=one(load(data.layouts.section2),'route-width').marks[0];assert(m&&m.bad&&m.k==='zone'&&Math.abs(m.r.x1-m.r.x0-2.5)<1e-6,'pinch');assert(/30 in/.test(m.label))}

// Speed: the full check on the largest layout stays interactive.
const t0=process.hrtime.bigint();run(model);const ms=Number(process.hrtime.bigint()-t0)/1e6;assert(ms<1500,'slow: '+ms);
console.log(`Lab Design Studio rules passed. ${packs.reduce((n,p)=>n+p.rules.length,0)} rules, 6 layouts, full check in ${Math.round(ms)} ms.`);
