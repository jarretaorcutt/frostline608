/* Moving air and moist air must behave like the real thing. Run: node tests/rig_air.js   (-v prints the readings) */
'use strict';
const assert=require('assert'),A=require('../rig/air.js');let n=0;const ok=(v,m)=>{n++;assert(v,m)},near=(a,b,d,m)=>ok(Math.abs(a-b)<=d,`${m}: ${(+a).toFixed(3)} should be within ${d} of ${b}`);
const show=process.argv.includes('-v'),row=(k,r)=>show&&console.log(k.padEnd(14),`${r.cfm.toFixed(0)} cfm  esp ${r.esp.toFixed(2)}  holes ${[r.before,r.after,r.blower,r.coil].map(v=>v.toFixed(3)).join(' ')}  rooms ${r.rooms.map(v=>v.toFixed(0)).join(' ')}  ${r.watts.toFixed(0)} W  trunk ${r.v.trunk.toFixed(0)} fpm`);

/* ---------- formulas against known values ---------- */
near(A.vp(4005),1,1e-9,'velocity pressure at 4,005 ft per minute');near(A.vp(800),.04,.0005,'velocity pressure at 800');
near(A.sqft(18,8),1,1e-9,'an 18 by 8 duct is one square foot');near(A.sqft(8),.349,.001,'an 8 inch round');
near(A.equal(12,12),13.1,.1,'round equal of a 12 by 12');near(A.friction(1000,14),.1,.02,'friction chart, 1,000 cfm in a 14 inch round');near(A.friction(400,10),.1,.02,'friction chart, 400 cfm in a 10 inch round');

/* ---------- the blower and its ducts ---------- */
const g=A.run();row('clean',g);near(g.cfm,800,12,'design airflow');near(g.esp,.5,.012,'design external static');near(A.fan(g.cfm),g.esp,.001,'the blower makes what the system takes');
near(g.blower-g.after,g.esp,1e-9,'total external static is the two right holes added');near(g.before-g.after,g.filterDrop,1e-9,'the filter drop is the difference across it');near(g.blower-g.coil,g.coilDrop,1e-9,'the coil drop is the difference across it');
near(g.rooms.reduce((a,b)=>a+b,0),g.cfm,.01,'the registers add up to the blower');ok(g.rooms[0]>g.rooms[1]&&g.rooms[1]>g.rooms[2]&&g.rooms[2]>g.rooms[3],'near rooms get more air than far ones');ok(g.rooms[3]<175&&g.rooms[0]>220,'the far room is short before balancing');
near(g.v.trunk,g.cfm,.01,'speed in a one square foot duct is the cfm');ok(g.before<0&&g.after<g.before&&g.blower>g.coil&&g.coil>0,'suction before the blower, pressure after it');
for(const [p,q] of A.table())near(A.fan(q),p,.001,`blower table at ${p}`);let was=1e9;for(const [,q] of A.table()){ok(q<was,'more pressure, less air');was=q}
// A filter that loads up
let last=g;for(const dirt of [.2,.4,.6,.8,1]){const r=A.run({dirt});row('dirt '+dirt,r);ok(r.esp>last.esp&&r.cfm<last.cfm&&r.after<last.after&&r.blower<last.blower,'a loading filter: more static, less air, deeper suction, less supply pressure');last=r}ok(last.cfm<720&&last.esp>.7,'a packed filter costs real airflow');
// Closing dampers
const one=A.run({dampers:[.2,1,1,1]}),two=A.run({dampers:[.2,.2,.2,1]});row('one closed',one);row('three closed',two);ok(one.esp>g.esp&&two.esp>one.esp&&two.cfm<one.cfm&&one.cfm<g.cfm,'closing dampers raises static and cuts airflow');ok(one.rooms[3]>g.rooms[3]&&one.rooms[0]<g.rooms[0]*.45,'the air goes to the other rooms');ok(two.blower>g.blower&&two.after>g.after,'a closed damper shows on the supply side, and the suction eases');
const off=A.run({dampers:[0,1,1,1]});ok(off.rooms[0]<12,'a shut damper nearly stops the air');
// Balance: ease the near dampers until the far room is within 25 cfm of its 200
const bal=A.run({dampers:[.6,.62,.68,1]});row('balanced',bal);bal.rooms.forEach((q,i)=>near(q,200,25,`${A.ROOMS[i].name} after balancing`));
// A crushed return, a dirty coil
const crush=A.run({crush:1}),dc=A.run({coilDirt:1});row('crushed return',crush);row('dirty coil',dc);ok(crush.before<g.before-.2&&Math.abs(crush.filterDrop-g.filterDrop)<.06,'a crushed return shows before the filter');ok(dc.coilDrop>g.coilDrop*2&&dc.ductDrop<g.ductDrop,'a dirty coil shows across the coil');
// Fan laws
for(const s of [.7,.8,.9,1.1,1.2]){const r=A.run({speed:s});row('speed '+s,r);near(r.cfm/g.cfm,s,.006*Math.abs(s-1)*10,'airflow follows speed');near(r.esp/g.esp,s*s,.03,'pressure follows speed squared');near(r.power/g.power,s**3,.02,'power follows speed cubed')}
// A motor that holds its airflow
const e0=A.run({motor:'ecm'}),e1=A.run({motor:'ecm',dirt:.7}),p1=A.run({dirt:.7});row('holds, clean',e0);row('holds, dirty',e1);near(e1.cfm,800,3,'holds 800 cfm');ok(e1.watts>e0.watts*1.1&&p1.watts<g.watts,'holding airflow costs power, an ordinary motor just moves less');

/* ---------- filters ---------- */
const f=k=>A.filter({kind:k,cfm:800});near(A.filter({kind:'m11',cfm:500*A.sqft(20,20)}).drop,.39,.02,'the MERV 11 sheet at 500 ft per minute');ok(f('glass').drop<f('m8').drop&&f('m8').drop<f('m11').drop&&f('m11').drop<f('m13').drop,'a finer filter costs more');ok(f('m13deep').drop<f('m13').drop*.6,'a deep filter costs less at the same rating');
near(A.filter({cfm:1200,w:20,h:25}).speed,346,1,'the lesson: 1,200 cfm through a 20 by 25');near(A.filter({cfm:1000,w:16,h:20}).speed,450,1,'the lesson: 1,000 cfm through a 16 by 20');
const tight=A.filter({kind:'m13',cfm:800}),loose=A.filter({kind:'m13',cfm:800,gap:14}),loose8=A.filter({kind:'m8',cfm:800,gap:14});ok(tight.around===0&&loose.share>.08&&loose.share<.25,'a half-inch gap lets a good share slip by');ok(loose.share>loose8.share,'the harder the filter is to push through, the more goes around');ok(loose.drop<tight.drop,'and the pressure drop looks better than it is');near(loose.through+loose.around,800,.01,'both ways add up');
near(A.co2(1,15)-420,700,1,'15 cfm a person settles 700 ppm above outdoors');ok(A.co2(20,60)>A.co2(20,300),'more outdoor air, less carbon dioxide');

/* ---------- moist air ---------- */
const m=A.moist(75,50);near(m.dew,55.1,.3,'dew point at 75 and 50%');near(m.wb,62.6,.3,'wet bulb at 75 and 50%');near(m.grains,65,.8,'grains at 75 and 50%');near(m.h,28.1,.1,'total heat at 75 and 50%');
const r8=A.moist(80,51.1);near(r8.wb,67,.3,'80 and 67');near(r8.h,31.5,.2,'total heat at 80 and 67');near(A.moist(70,100).wb,70,.05,'full air: wet bulb is dry bulb');near(A.moist(70,100).dew,70,.05,'full air: dew point too');
for(let t=35;t<=100;t+=13)for(const rh of [10,35,60,90]){const a=A.moist(t,rh);ok(a.dew<=a.wb+.01&&a.wb<=a.db+.01,'dew point, wet bulb, dry bulb stay in order');near(A.state(t,a.w).rh,rh,.05,'there and back')}
const warm=A.state(75,A.moist(60,50).w);ok(warm.rh<32&&Math.abs(warm.dew-A.moist(60,50).dew)<.05,'heating air drops its humidity and leaves its dew point alone');
const c60=A.coil({surface:60}),c45=A.coil({surface:45}),c56=A.coil({surface:56}),c54=A.coil({surface:54});ok(!c60.wet&&c60.water===0&&c60.shr===1,'a 60 degree coil stays dry');ok(!c56.wet&&c54.wet,'water starts at the dew point');ok(c45.water>4&&c45.water<14,'a 45 degree coil runs');near(c45.total,c45.sensible+c45.latent,1e-6,'dry and damp heat add up');ok(c45.shr>.6&&c45.shr<.85,'sensible share of a normal coil');ok(c45.out.rh>85,'air leaves a wet coil nearly full');
near(c45.latent,c45.water*1061,c45.latent*.06,'each pound of water is about 1,060 Btu');near(c45.out.db,51,.01,'leaving temperature');if(show)console.log('45 degree coil',c45.out.db.toFixed(1),c45.out.rh.toFixed(0)+'%',c45.water.toFixed(1)+' lb/h',c45.gallons.toFixed(2)+' gal/h',c45.shr.toFixed(2),(c45.total/12000).toFixed(2)+' tons');
let w0=0;for(let t=54;t>=34;t-=2){const c=A.coil({surface:t});ok(c.water>w0,'colder coil, more water');w0=c.water}ok(A.coil({rh:70}).water>c45.water*1.5,'damper air gives more water');near(4.5*1200*(28.1-22.6),29700,1,'the lesson: total cooling');
ok(A.trap({pull:.5}).ok,'a trap built to the rule holds');near(A.trap({pull:1}).needH,2,1e-9,'one inch of pull needs two inches');ok(A.trap({pull:1,H:.5,J:1}).state==='backs up'&&A.trap({pull:1,H:2,J:.2}).state==='dry'&&A.trap({none:true}).state==='open'&&A.trap({pull:1,water:0}).state==='dry','each way a trap fails');

/* ---------- the sun and the house ---------- */
const sg=(h,f)=>A.sun(h,f);near(sg(16,'west'),250,8,'west wall, 4 pm');near(sg(8,'east'),sg(16,'west'),.5,'morning mirrors afternoon');ok(sg(12,'south')<sg(16,'west')&&sg(12,'up')>sg(12,'south')*1.8,'high summer sun misses a south wall and hits the roof');ok(A.sun(12,'south',1)>A.sun(12,'south',7)*1.6,'low winter sun reaches in from the south');ok(sg(3,'east')===0,'no sun at night');ok(sg(16,'east')<60,'the shaded side gets only sky');
const near0=A.height(12,7);near(near0.up,70.6,.2,'noon sun height in July');near(A.height(12,1).up,30,.2,'noon sun height in January');near(A.height(16,7).round,90,8,'the 4 pm sun is in the west');
const cold={outdoor:20,outRh:60,indoor:70,inRh:35,wind:7,wall:15,pane:'low',gaps:57,people:0,watts:0,clear:0},hw=A.house(cold);near(-hw.paths.walls,3013,1,'the calculator: 904 sq ft at R-15 and 50 degrees');near(-hw.paths.windows,1800,1,'the calculator: windows');near(hw.cfm,60,3,'the calculator: 60 cfm of leaks');near(-hw.paths.leaks,1.08*hw.cfm*50,1,'leaks use 1.08');ok(hw.total<0&&hw.heating>9000,'a cold day loses heat');
const h0=A.house(),bad=A.house({wall:4,ceiling:11,pane:'one',gaps:180}),tightH=A.house({gaps:25,shade:.5});if(show)for(const [k,h] of [['good',h0],['bad',bad],['better',tightH]])console.log(k.padEnd(8),Object.entries(h.paths).map(([a,b])=>a+' '+b.toFixed(0)).join('  '),' damp',h.damp.toFixed(0),' total',h.total.toFixed(0),' tons',h.tons.toFixed(2),' attic',h.attic.toFixed(0),' leak',h.cfm.toFixed(0));
ok(bad.total>h0.total*2,'the same floor area can need twice the cooling');ok(A.house({people:12}).total-h0.total>3000,'a crowd is a load');ok(A.house({hour:16}).paths.sun>A.house({hour:12}).paths.sun,'west glass makes late afternoon the worst');ok(A.house({wind:20}).paths.leaks>h0.paths.leaks*1.5,'wind drives leaks');near(A.house({wall:15}).paths.walls/A.house({wall:30}).paths.walls,2,1e-9,'twice the R, half the heat');near(96/8*15,180,1e-9,'sanity');
const right=A.cycle(18000,18000),big=A.cycle(18000,36000),part=A.cycle(9000,18000),tiny=A.cycle(4500,36000);ok(right.share===1&&big.share===.5&&Math.abs(big.on-10)<1e-9&&Math.abs(part.on-10)<1e-9,'half load runs ten minutes at a time');ok(tiny.on<6,'far too big: about five minutes at a time');ok(A.cycle(20000,18000).short,'too small cannot keep up');

/* ---------- nothing breaks anywhere you can push it ---------- */
let c=0;for(const speed of [.4,1,1.25])for(const k in A.FILTERS)for(const dirt of [0,.5,1])for(const gap of [0,20])for(const d of [[1,1,1,1],[0,0,0,0],[.5,0,1,.1]])for(const crushed of [0,1])for(const motor of ['psc','ecm']){const r=A.run({speed,filter:k,dirt,gap,dampers:d,crush:crushed,motor});c++;for(const q of ['cfm','esp','before','after','blower','coil','watts','share'])if(!Number.isFinite(r[q]))assert.fail(q+' is not a number');if(!(r.cfm>0&&r.esp>0&&r.after<=r.before&&r.blower>=r.coil&&r.rooms.every(v=>v>=0)))assert.fail(JSON.stringify(r))}
for(const db of [55,75,95])for(const rh of [5,50,100])for(const surface of [20,45,80])for(const cfm of [100,1500]){const r=A.coil({db,rh,surface,cfm});c++;if(!(r.water>=0&&r.total>=-1e-6&&r.out.rh<=100.01&&r.out.db<=db+.01&&Number.isFinite(r.out.wb)))assert.fail(JSON.stringify(r))}
ok(A.run({speed:0}).cfm===0,'off is off');
console.log(`Air: ${n} checks and ${c} odd settings, all sound.`);
