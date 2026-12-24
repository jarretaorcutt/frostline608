/* Design the System: cold storage and grocery. Words, service calls and the 3D drawing.
   The model is in cold.model.js. The road is toward -z. The store entrance and the dock doors are on that side. The machine room is in the middle,
   the cooler and freezer are on the +x side (toward the camera) and the sales floor is on the -x side. The gas cooler stands on the roof over the machine room. */
(function(){
'use strict';
const M=SystemModel,X=SystemContent,K=M.COLDSTORE,{n0,n1,n2,F}=X,L=SystemBuildings.lib;
const {T,PI,C,mat,geo,kit,bake,empty,many,shell,E,vapor,clamp,SUP,RET,glow,SIG,GRILLE,PALE,HEATED,trees,FOLK,label}=L;
const learn=(slug,name)=>({href:`course/${slug}.html`,name}),pc0=v=>n0(v*100);
const FROST='#9fdcff',BAD='#ff9a8a',OK='#9fe3b8';

/* ---------- words ---------- */
const cold={
 name:'Cold storage and grocery',short:'Cold storage',size:'9,000 ft² store, 8,800 ft² cold store',first:'rack',
 big:o=>n0(o.tons)+' tons',
 brief:'A grocery store in front of a cold storage warehouse. A 35°F cooler, a −10°F freezer and a loading dock. One machine room makes all the cold. In Reno the winters are cold and the summers reach 92°F, and heat is what the plant has to throw away.',
 controls:d=>[
  {id:'refr',label:'Refrigerant',pick:K.REF_LIST},
  {id:'sys',label:'System',pick:K.SYS_LIST},
  {id:'built',label:'Installed',pick:K.BUILT},
  {id:'ins',label:'Insulation in the walls and roof',pick:K.INS},
  {id:'dock',label:'Dock doors',pick:K.DOCK},
  {id:'reclaim',label:'Heat reclaim (send the rack\u2019s heat to the store\u2019s heating)',flag:1},
  {id:'leaks',label:'Leak checks',pick:K.LEAKS},
  {id:'pc',label:'Parallel compression (helps CO2 only)',flag:1}],
 layers:{
  all:()=>'The roof is off. Pick a layer to see one system at a time, or press a dot to learn what a part does.',
  heat:(o,d)=>`The plant moves ${n0(o.tons)} tons of heat out of the cases and boxes and throws ${n0(o.rej/1000)}k Btu/h out through the roof. ${d.reclaim?`${n0(o.recUsed/1000)}k Btu/h of it goes to the store instead.`:'None of it is used. The store burns gas.'}`,
  equip:()=>'The compressor rack and its receiver stand in the machine room. The gas cooler or condenser is on the roof. Unit coolers hang in the freezer and the cooler. Cases line the sales floor. A truck backs to each dock door.',
  air:(o,d)=>`Fans in the unit coolers blow frost-blue air through the freezer and the cooler. Cases hold their own cold with an air curtain. ${d.dock==='open'?'The dock doors are open, so warm air pours in.':d.dock==='strip'?'Strip curtains slow the air but do not stop it.':'A vestibule with fast doors keeps most of it out.'}`,
  water:(o,d)=>d.reclaim?'Hot water takes the rack\u2019s heat to a coil in the store\u2019s air handler. A drain carries defrost water out of the freezer.':'The only water is defrost melt, which drains out of the freezer. Heat reclaim is off, so the store\u2019s heating is gas.',
  refrig:(o,d)=>`${K.REFS[d.refr].name} runs from the rack to every coil and case. Cyan lines carry cold gas back. Yellow lines carry liquid out. ${d.reclaim?'A pink line carries hot gas to the reclaim heat exchanger.':''} A leak shows as a faint cloud.`,
  controls:()=>'A controller reads box temperatures and pressures. It stages compressors, runs the defrost clock and fans on the gas cooler. Gas detectors in the machine room and over the cases watch for leaks.',
  power:()=>'Electricity runs the compressors, the fans and the lights. A gas line runs to the store\u2019s heater.'},
 now:(o,d)=>[['Refrigeration load',n0(o.tons)+' tons'],['Cooler COP',n2(o.copMt)],['Dock door air',n0(o.dockCfm)+' cfm'],['Refrigerant in the plant',n0(o.charge)+' lb'],['Leak rate',pc0(o.leak)+'% a year'],['Heat thrown away',n0(o.rej/1000)+'k Btu/h'],['Store heating covered',o.heatNeed>0?pc0(o.recUsed/o.heatNeed)+'%':'No heating needed'],['Electricity',n0(o.kw)+' kW']],
 parts:{
  rack:{name:(o,d)=>({rack:'Compressor rack',dist:'Distributed racks',pack:'Packaged units'})[d.sys],what:(o,d)=>`The compressors squeeze ${K.REFS[d.refr].name} so it can dump its heat outside. This plant holds about ${n0(o.charge)} lb of it. Its GWP is ${n0(K.REFS[d.refr].gwp)}, so ${n0(o.leakLb)} lb a year of leaking means about ${n0(o.co2e)} tons of CO2 equivalent.`,read:(o,d)=>['Cooler COP',n2(o.copMt)],link:learn('compressors','Compressors')},
  cond:{name:(o,d)=>d.refr==='co2'?'Gas cooler':'Condenser',what:(o,d)=>d.refr==='co2'?'On the roof. Hot CO2 gas gives up its heat to outside air. CO2\u2019s critical point is 87.8°F, and the gas leaves the cooler a few degrees warmer than the air, so above about 80°F outside it cannot turn to liquid here. It runs transcritical: it just cools, and the compressors work harder. Its head pressure already climbs above about 57°F. Parallel compression helps.':'On the roof. Hot gas gives up its heat to outside air and turns to liquid. The hotter the day, the higher the pressure and the more the compressors work.',read:(o,d)=>['Heat out',n0(o.rej/1000)+'k Btu/h'],link:learn('cycle','The refrigeration cycle')},
  evapf:{name:()=>'Freezer unit coolers',what:()=>'Coils hung from the freezer ceiling with fans. Liquid refrigerant boils inside at about −20°F and takes heat from the air. Frost builds on the fins, so a heater melts it a few times a day.',read:(o,d)=>['Freezer load',n0(o.tonsF)+' tons'],link:learn('walk-ins','Refrigerators, freezers and walk-ins')},
  evapc:{name:()=>'Cooler unit coolers',what:()=>'Coils hung in the 35°F cooler. They boil refrigerant at about 20°F. That is warm enough that the frost melts off by itself between cycles.',read:(o,d)=>['Cooler load',n0(o.tonsC)+' tons'],link:learn('walk-ins','Refrigerators, freezers and walk-ins')},
  cases:{name:()=>'Grocery cases',what:()=>'Open cases for dairy, meat and produce, and doors for frozen food. They share the rack\u2019s refrigerant. Cold air falls from the top shelf in a curtain that keeps the store air out. Open cases cool the aisles too.',read:(o,d)=>['Case load',n0(o.qCases/12000)+' tons'],link:learn('walk-ins','Refrigerators, freezers and walk-ins')},
  dock:{name:(o,d)=>({open:'Open dock doors',strip:'Strip curtains',vest:'Vestibule and fast doors'})[d.dock],what:(o,d)=>`Trucks back to the doors to unload. Warm air rolls in at the top while cold air spills out at the floor. Air through the doors: ${n0(o.dockCfm)} cfm. That water freezes on the coils and the floor.`,read:(o,d)=>['Dock air',n0(o.dockCfm)+' cfm'],link:learn('moist-air','Moist air')},
  reclaim:{name:(o,d)=>d.reclaim?'Heat reclaim':'Gas heater',what:(o,d)=>d.reclaim?'A heat exchanger takes heat from the rack\u2019s hot gas. A water loop carries it to a coil in the store\u2019s air handler. The cold plant becomes the furnace. A Quebec store did this with CO2 and heated nearly the whole building.':'No heat is collected. A gas burner heats the store while the rack throws away more heat than the store needs.',read:(o,d)=>['Store heating covered',o.heatNeed>0?pc0(o.recUsed/o.heatNeed)+'%':'None needed'],link:learn('recovery','Heat recovery')},
  mroom:{name:()=>'Machine room',what:(o,d)=>d.refr==='nh3'?'A room with a door to outside, a ventilation fan and gas detectors. Ammonia stays in here. OSHA PSM starts at 10,000 lb of it. Smell is a poor alarm: sources say people notice it between 5 and 50 ppm.':'A room for the rack, receiver and electric panel. Fans keep it from getting hot and detectors watch for leaks.',read:(o,d)=>['Charge',n0(o.charge)+' lb'],link:learn('lab-safety','Shop safety')},
  leakdet:{name:(o,d)=>d.leaks==='monitor'?'Gas monitor':'Leak check log',what:(o,d)=>d.leaks==='monitor'?'A sensor that reads all the time. It finds a small leak in days. GreenChill stores with good checks leak about 14% a year, and monitors do better.':`A person checks joints with a handheld sensor ${d.leaks==='year'?'once a year':'every 3 months'}. A typical store leaks 25% a year because a leak can run for months before anyone finds it.`,read:(o,d)=>['Leak rate',pc0(o.leak)+'% a year'],link:learn('refrigerants','Refrigerants')},
  box:{name:()=>'Insulated panels',what:(o,d)=>`Foam panels ${{thin:'about R-20',std:'about R-30',thick:'about R-45'}[d.ins]}. The freezer gains ${n0(o.qBox/12000)} tons through them (walls, roof and floor, cooler and freezer together). Thicker panels cost more once and save every day.`,read:(o,d)=>['Heat through the walls',n0(o.qBox/1000)+'k Btu/h'],link:learn('heat','Heat')},
  panel:{name:()=>'Electric panel',what:()=>'Breakers for the compressors, the gas cooler fans, the unit coolers and the controls. The compressors are the biggest load.',read:(o)=>['Electricity',n0(o.kw)+' kW'],link:learn('electricity','Electricity')}}
};

/* ---------- service calls ---------- */
const CALLS={design:M.GOOD_cold,list:[
 {id:'defrost',T:60,say:'“The freezer won\u2019t get below 15°F and there is a white wall of frost on the coil.”',part:'evapf',layer:'refrig',
  rows:[['Freezer air','−10°F','15°F'],['Coil face','Clear fins','Solid frost'],['Defrost heater','18 amps','0 amps'],['Unit cooler fans','Running','Running']],
  pick:['A compressor tripped','The defrost heater is open','The refrigerant is low','The dock door is open'],right:1,
  why:'The fans run and nothing is low. The defrost heater draws no current, so frost keeps building until air cannot get through the fins. With no air across the coil, no heat reaches the cold refrigerant. Lock out the power and prove it dead. Open the heater circuit and test the element and the defrost timer or relay. Close it up, then run a manual defrost.',fx:o=>({...o,frost:1,on:2})},
 {id:'leak',T:60,say:'“The log says we are 300 pounds short, and there\u2019s oil on the floor under the receiver.”',part:'leakdet',layer:'refrig',
  rows:[['Charge in the plant','1,212 lb','910 lb'],['Receiver level','70%','35%'],['Sight glass','Clear','Bubbling'],['Oil under the receiver','None','A puddle']],
  pick:['The compressors are worn out','A joint is leaking','The gas cooler is dirty','The unit coolers are frosted'],right:1,
  why:'The charge is down 25%, the level in the receiver is half and the sight glass bubbles, so refrigerant is going somewhere. Oil follows refrigerant out of a leak. A plant that loses a quarter of its charge needs a repair now, whatever the refrigerant is. Read the gas alarm from outside and run the exhaust fan before anyone goes in, because CO2 pushes out the air you breathe. Then find the leak, fix it and log it. Do not just top it off.',fx:o=>({...o,leakNow:1,on:3})},
 {id:'cooler',T:92,say:'“It is 92°F outside, the gas cooler is roaring and the cooler is running warm.”',part:'cond',layer:'power',
  rows:[['Gas cooler fans running','6 of 6','2 of 6'],['Discharge pressure','1,350 psi','1,550 psi'],['Compressor current','65 amps','80 amps'],['Cooler air','35°F','43°F']],
  pick:['The thermostat is set wrong','Four gas cooler fans have tripped off','The dock door is open','The freezer is frosted'],right:1,
  why:'The pressure is high and the compressors draw more current, which means the heat is not getting out. Only two of six fans run. Fewer fans mean less air across the coil, so the gas stays hot. The fans can start by themselves, so lock out the power and prove it dead before you reach in. Check the fan contactors and breaker first. On a 92°F day a CO2 plant has little room to spare.',fx:o=>({...o,fans:2/6,kw:o.kw*1.35,on:4})}]};

/* ---------- the drawing ---------- */
const W=240,D=100,H=22,LIFT=24,XS=-30,XM=10;   // the building; the store ends at XS; the machine room runs from XS to XM; the warehouse begins at XM
const COOL=[XM,65],FRZ=[65,120],DOCKX=[28,53,78,103],TRUCKS=[53,103];
const SHIRT=['#f4f7f9','#f4f7f9','#59c3e8','#ff9d6b','#f2c84b','#7fd08b','#d987b8','#6f8fe0','#ef6f5e'].map(c=>new T.Color(c));
const crowd=(g,list)=>{const o=many(g,FOLK,mat('people','#ffffff',{move:'folk',emissive:'#ff9a5c',emissiveIntensity:.06,roughness:.75}),list);list.forEach((p,i)=>o.setColorAt(i,SHIRT[p.col!==undefined?p.col:i%SHIRT.length]));return o};
const BOXG=()=>geo('BoxGeometry',1,1,1);
/** A rack of pallets: rows along x. Every position is [x0,x1,z,levels, ...]. */
function stock(g,x0,x1,rows,c1,c2,seed){
 const frames=[],beams=[],ps1=[],ps2=[];let n=seed;
 for(const z of rows){
  for(let x=x0;x<=x1+.01;x+=5)for(const dz of [-3.6,3.6])frames.push([x,9.5,z+dz,0,.35,19,.35]);
  for(let l=0;l<4;l++)for(const dz of [-3.6,3.6])beams.push([(x0+x1)/2,l*4.7+.9,z+dz,0,x1-x0,.3,.35]);
  for(let x=x0+2.5;x<x1;x+=5)for(let l=0;l<4;l++)for(const dz of [-1.8,1.8]){n=(n*9301+49297)%233280;if(n/233280<.84)(n%2?ps1:ps2).push([x,l*4.7+3,z+dz,0,4.1,3.6,3.2])}
 }
 many(g,BOXG(),mat('equip','#5f7d8c',{roughness:.5,metalness:.4}),frames);many(g,BOXG(),mat('equip','#e08a3a',{roughness:.5,metalness:.3}),beams);
 many(g,BOXG(),mat('equip',c1),ps1);many(g,BOXG(),mat('equip',c2),ps2)
}
function coldBuild(b){
 const s=b.fixed,q=kit(s,'shell'),pave=mat('town','#1d2f3b',{roughness:.95}),paveL=mat('town','#222f38',{roughness:.95});
 // Slab and the floors of each part.
 q.box(0,-1,0,W+2,1,D+2,C.slab,.3);q.box(-75,0,0,90,.05,D,'#34495a');q.box(-10,0,0,40,.05,D,'#2d3d48');q.box(65,0,-40,110,.05,20,'#3a4a55');q.box(37.5,0,10,55,.05,80,'#3b6b7e');q.box(92.5,0,10,55,.05,80,'#4b87a0');
 // The lot: paving in front of the store and the docks, around the drive that comes from the road at x=0.
 const lot=kit(s,'town');lot.box(0,-1.31,-60,W+8,.34,20,pave);for(const [x0,x1] of [[-124,-8],[8,124]])lot.box((x0+x1)/2,-1.31,-74,x1-x0,.34,8,paveL);
 for(let i=0;i<=8;i++)lot.box(-112+i*10.5,-.96,-62,.35,.06,13,'#8fa5b1');lot.box(-75,-.96,-53,14,.06,2.4,'#c8d3d8');
 SystemFX.parked(s,[-108,-98,-87,-66,-55,-45].map((x,i)=>[x,-62+(i%2?-.5:.4),1]));
 trees(s,[[-125,-1,-62,1,.8,.9,.8],[-126,-1,-20,3,.9,1,.9],[126,-1,56,2,.85,.95,.85],[-125,-1,40,5,.8,.9,.8]]);
 // Interior walls. The machine room is 14 ft high, the others reach the roof.
 const wl=(x0,x1,z0,z1,h=H,c=C.wallIn,t=.6)=>q.box((x0+x1)/2,0,(z0+z1)/2,Math.max(t,x1-x0),h,Math.max(t,z1-z0),c,.2);
 wl(XS,XS,-50,-8,6);wl(XS,XS,-2,50,6);                            // store wall, low so the sales floor shows, with a door
 wl(XS,XM,-35,-35,3.5);wl(XS,XM,5,5,14);wl(XM,XM,-35,5,3.5);       // machine room: the walls toward the camera are low
 wl(XM,120,-30,-30,3.5,'#6b8696');
 for(const x of DOCKX){q.box(x,.35,-29.4,9,.5,3,'#52707e',.3);q.box(x,0,-50.5,10,.3,1.6,'#2b3d48')}   // dock levelers and bumpers
 // Sales floor: cases, dry goods, checkouts, shoppers.
 const body='#d9e5ec',frost=glow('equip','#cfeaf7','#7fd6ff',1.1),dark='#2a3943';
 const mt=(x0,x1,z)=>{q.box((x0+x1)/2,0,z,x1-x0,2.4,4.2,body,.3);q.box((x0+x1)/2,2.4,z+1.8,x1-x0,4.6,.4,'#aab9c2');for(let i=0;i<4;i++){q.box((x0+x1)/2,2.6+i*1.1,z+.2,x1-x0-.4,.18,3.4,'#8ea5b1');q.box((x0+x1)/2,2.35+i*1.1,z-1.5,x1-x0-.6,.1,.3,frost)}};
 const lt=(x0,x1,z)=>{q.box((x0+x1)/2,0,z,x1-x0,2.2,4.4,body,.3);for(let x=x0;x<x1-.1;x+=3.6)q.box(x+1.8,2.2,z-2.1,3.4,5,.2,mat('shell','#a9d8ee',{opacity:.35,emissive:'#5fb7d9',emissiveIntensity:.5,depthWrite:false,roughness:.1}),.4);q.box((x0+x1)/2,2.4,z+1.5,x1-x0,4.4,.6,'#aab9c2');q.box((x0+x1)/2,7.4,z,x1-x0,.4,4.4,'#aab9c2')};
 lt(-108,-52,-26);mt(-108,-52,-8);mt(-108,-60,10);mt(-56,-36,10);mt(-112,-38,44);
 const tops=[];for(const [x0,x1,z] of [[-108,-52,-26],[-108,-52,-8],[-108,-60,10],[-112,-38,44]])for(let x=x0+2;x<x1;x+=2.6){const r=(x*7+z)%5;tops.push([x,3.4+((x*3+z)%4)*1.1,z+(z===44?.6:-.5),0,1.9,.6,1.8,r])}
 const pm=[0,1,2,3,4].map(i=>mat('equip',['#e9edf0','#e66a4a','#6fc47a','#f2c84b','#e9a0c0'][i]));
 for(let i=0;i<5;i++)many(s,BOXG(),pm[i],tops.filter(p=>p[7]===i).map(p=>p.slice(0,7)));
 for(const z of [26,34]){q.box(-78,0,z,64,6.2,2,'#9aa9b2',.3);for(let i=0;i<4;i++)q.box(-78,1.2+i*1.5,z,63.4,.2,2.6,'#6b7d88')}
 for(const x of [-104,-96,-52,-44]){q.box(x,0,-40,3,3,7,C.wood,.3);q.box(x,3,-40,3.2,.15,7.2,'#4a5a63')}
 q.box(-75,.1,-40,16,.1,1,'#3f5360');
 const ppl=[[-90,1.9,-16,0,1.1,1.1,1.1],[-60,1.9,0,0,1.1,1.1,1.1],[-100,1.9,2,0,1.1,1.1,1.1],[-46,1.9,18,0,1.1,1.1,1.1],[-84,1.9,-33,0,1.1,1.1,1.1],[-70,1.9,36,0,1.1,1.1,1.1],[-100,1.9,-42,0,1.1,1.1,1.1],[-54,1.9,-34,0,1.1,1.1,1.1]].map((p,i)=>Object.assign(p,{col:2+i%7}));
 crowd(s,ppl);crowd(s,[[-75,1.9,-44,PI,1.15,1.15,1.15],[-106,1.9,-39,PI,1.15,1.15,1.15]].map(p=>Object.assign(p,{col:0})));
 // The dock: pallets, a forklift and the trucks. Doors are on the front wall.
 q.box(66,.3,-40,4,3.2,3,'#b08a5a');q.box(32,.3,-40,4,3.2,3,'#b08a5a');q.box(112,.3,-42,3.6,3,3,'#b08a5a');
 const fk=kit(s,'equip');fk.box(88,.3,-42,3,2.2,5,'#e5a42c',.3);fk.box(88,2.5,-42.6,2.6,3.6,.2,'#3b4a53');fk.box(88,.1,-44.6,2.2,.3,2.8,'#3b4a53');
 const tk=kit(s,'shell'),box=mat('shell','#e6eef2',{roughness:.5,metalness:.2});
 for(const x of TRUCKS){
  tk.box(x,1.7,-58.5,8.4,9.3,15,box,.2);tk.box(x,1.7,-69.5,8,7.2,6.5,'#c9524a',.2);tk.box(x,7.6,-71.6,7.6,.2,2.4,'#7fa6b8');tk.box(x,10.5,-60,5.6,3.4,2.6,'#9db4c0',.3);
  for(const dz of [-55,-62,-69])for(const q2 of [-1,1]){tk.rod(x+q2*4.3,.95,dz,1.45,.9,'#1d2830');tk.rod(x+q2*4.3,.95,dz,.6,.95,'#7c8c96')}
  tk.box(x,1.1,-51.2,9.6,9.2,1.2,'#1b262e',.2);   // the shelter around the door
 }
 // Fixed signs and labels.
 q.box(-75,H-6,-50.5,26,4,.5,'#2f6f8f',.3);q.box(-75,H-6,-50.8,24.6,3,.2,glow('shell','#cfeaf7','#7fd6ff',1.2));
 label(s,'shell','Sales floor',-75,13,-2,.7,'#9fd0e8');label(s,'shell','Machine room',-10,15.5,-34,.6,'#9fd0e8');label(s,'shell','Dock',66,9,-41,.6,'#9fd0e8');label(s,'shell','Cooler 35°F',38,24,-28,.6,'#9fd0e8');label(s,'shell','Freezer −10°F',92,24,-28,.6,'#9fd0e8');
 shell(b,b.root,{w:W,d:D,h:H,win:[{side:0,at:[-108,-91,-75,-59,-42],w:12,sill:0,head:10},{side:1,at:[-20,20],w:8,sill:3,head:10},{side:2,at:[-104,-80,-56],w:12,sill:3,head:10},{side:3,at:[-30,0,30],w:10,sill:3,head:10}]});
 bake(s);
 // The roof comes off in one piece.
 const R=kit(b.roof,'deck'),lip=mat('deck','#8197a6',{opacity:.5});R.box(0,0,0,W+2,.7,D+2,mat('deck','#3b5362',{opacity:.6,depthWrite:false}),.7);for(const z of [-1,1]){R.box(0,.7,z*(D/2+.7),W+2,2,.5,lip);R.box(z*(W/2+.7),.7,0,.5,2,D+2,lip)}bake(b.roof);
 b.top=new T.Group();b.rise=new T.Group();b.root.add(b.top,b.rise);
 const roofY=()=>H+b.open*LIFT,rt=y=>()=>roofY()+y;
 b.level=()=>{
  b.roof.position.y=b.top.position.y=roofY();b.rise.visible=b.open>.02;
  for(const r of b.rise.children){const u=r.userData;if(!u.to)continue;const top=u.to();r.scale.y=Math.max(.01,top-u.from);r.position.y=(u.from+top)/2}
 };

 b.make=(d,o)=>{
  const v=b.vars,tp=b.top;empty(tp);empty(b.rise);
  const e=kit(v,'equip'),a=kit(v,'air'),w=kit(v,'water'),rf=kit(v,'refrig'),ct=kit(v,'controls'),p=kit(v,'power'),h=kit(v,'heat'),sh=kit(v,'shell'),sup=SUP(),REF=K.REFS[d.refr],fl2=()=>b.o||o;
  const rise=(x,z,shape,m,from,to)=>{const q=new T.Group();q.add(new T.Mesh(shape,m));q.position.set(x,0,z);q.userData={from,to};b.rise.add(q)};
  const pipeUp=(x,z,r,m,from,to)=>rise(x,z,geo('CylinderGeometry',r,r,1,10),m,from,to);
  const frozen=mat('equip','#eaf6fb',{roughness:.9}),panel=mat('shell','#cfe6f0',{opacity:.26,depthWrite:false,roughness:.3,emissive:'#3c6e86',emissiveIntensity:.35});
  const t=({thin:.5,std:.9,thick:1.5})[d.ins];
  // ---- the insulated boxes: translucent panels as thick as the insulation ----
  const room=(x0,x1,z0,z1)=>{for(const [x,z,ww,dd] of [[(x0+x1)/2,z0,x1-x0,t],[(x0+x1)/2,z1,x1-x0,t],[x0,(z0+z1)/2,t,z1-z0],[x1,(z0+z1)/2,t,z1-z0]])sh.box(x,0,z,ww,H-.4,dd,panel,.45)};
  room(XM+t,COOL[1]-t/2,-30+t,50-t);room(FRZ[0]+t/2,120-t,-30+t,50-t);
  // ---- stock on racks ----
  stock(v,14,61,[-16,0,16,32],'#b08a5a','#9c7a4e',7);stock(v,69,116,[-16,0,16,32],'#dfeaf0','#b9d3e0',23);
  // ---- machine room: the rack, receiver, hot gas header, panel and controller ----
  const nh=d.refr==='nh3',rc=nh?'#d9b34a':d.refr==='co2'?'#5fa6a1':'#8aa3b0',sysn=d.sys;
  const rackAt=(x0,n,z)=>{for(let i=0;i<n;i++){const x=x0+i*3.9;e.box(x,0,z,3.2,4.4,5,rc,.35);e.cyl(x,4.4,z,1.1,1.4,'#6e8391');e.box(x,5.5,z,2.6,.4,4.2,'#9fb4c0');e.box(x,.6,z+2.55,2.4,1.4,.12,glow('equip','#2a3a44','#63f0ff',.5))}e.box(x0+(n-1)*1.95,5.9,z,n*3.9,.7,.6,'#9fb4c0',.3)};
  if(sysn==='rack')rackAt(-26,8,-17.5);else if(sysn==='dist'){rackAt(-27,3,-17.5);rackAt(-14,3,-17.5);rackAt(-1,2,-17.5)}
  else for(let i=0;i<6;i++){const x=-26+i*5.6;e.box(x,0,-17.5,4,3.4,3,'#9fb4c0',.35);e.box(x,3.4,-17.5,3.2,1.8,2.4,'#6e8391');E.fan(b,v,x,5.4,-17.5,1.2,4,3)}
  e.rod(-14,3,-27.5,1.6,16,rc);e.cyl(-6,0,-27.5,.3,3,'#6a7f8a');e.cyl(-22,0,-27.5,.3,3,'#6a7f8a');e.box(-14,0,-27.5,2,.4,.6,'#44545e');   // receiver
  if(nh)e.rod(-14,5.2,-25,.9,14,'#d9b34a');
  e.box(-27.6,0,-5,1.2,6,5,'#9aa9b2',.5);e.box(-27.2,1.6,-5,.1,.8,2.6,glow('power',C.pow,C.pow,1.1));
  ct.box(-27.5,3.5,-12,1,2.4,1.8,SIG(),.3);
  // heat exchanger beside the rack, and the store air handler in the store ceiling
  const ah=[-62,17.3,-28];
  if(d.reclaim){e.box(-6,0,-28,6,3,2.6,'#9fb4c0',.4);for(let i=0;i<8;i++)e.box(-6,.4+i*.32,-26.6,5.6,.1,.1,'#44545e')}
  const ahX=ah[0],ahY=ah[1],ahZ=ah[2];e.box(ahX,ahY,ahZ,14,3.4,4.6,'#8ea5b1',.4);e.box(ahX,ahY-.5,ahZ,13,.5,4,'#6a828f');e.box(ahX+3,ahY-.9,ahZ,5,.5,3.6,GRILLE,.4);
  if(d.reclaim)e.box(ahX-7.1,ahY+.2,ahZ,.3,2.8,4,mat('equip',C.copper,{metalness:.5}));else{e.box(ahX-7.1,ahY+.2,ahZ,.3,2.8,4,glow('equip','#3a2a24','#ff6a2a',2.4));p.cyl(ahX-9,ahY,ahZ,.4,.4,'#ffb347')}
  // ---- unit coolers hung from the ceiling ----
  const uc=(x,z,fr)=>{const y=17.4;e.box(x,y,z,12,2.7,3.2,'#4a6a7a',.4);for(let i=0;i<12;i++)e.box(x-5.5+i,y+.2,z+1.62,.14,2.3,.04,fr?'#ffffff':glow('equip','#9fdcff','#5fb7d9',.9));if(fr)e.box(x,y+.1,z+1.7,11.8,2.5,.1,mat('equip','#ffffff',{opacity:.85,emissive:'#cfeaf7',emissiveIntensity:.5}));e.box(x,y+2.7,z,3,.6,3,'#6e8391');for(const dx of [-3,3])E.fan(b,v,x+dx,y+2.9,z,1.2,5,2.2);const sp=b.spin.at(-1);Object.defineProperty(sp,'rate',{get:()=>(fl2().frost?.2:1)*3})};
  const frozenFrost=!!o.frost;
  const cU=[[24,-8],[46,-8],[36,24]],fU=[[80,-8],[104,-8],[80,24],[104,24]];
  for(const [x,z] of cU)uc(x,z,false);for(const [x,z] of fU)uc(x,z,frozenFrost);
  // ---- pipes: cyan suction, yellow liquid. They run from the rack, up and over the walls ----
  const sOff=(pts,dx,dy,dz)=>pts.map(q=>[q[0]+dx,q[1]+dy,q[2]+dz]);
  const trunkS=[[-2,5.8,-17.5],[6,5.8,-17.5],[6,21.2,-17.5],[116,21.2,-17.5]],trunkL=sOff(trunkS,1.6,-.7,-2.2);
  rf.pipe(trunkS,.5,C.suck,1);rf.pipe(trunkL,.26,C.liq,1);
  const br=[];for(const [x,z] of [...cU,...fU]){const s2=[[x-3,21.2,-17.5],[x-3,21.2,z],[x-3,20.2,z]],l2=sOff(s2,1,-.7,0);s2[0][2]=-17.5;rf.pipe(s2,.36,C.suck,.8);rf.pipe(l2,.18,C.liq,.7);br.push([s2,l2])}
  const caseDrop=[[-100,-26],[-74,-26],[-100,-8],[-74,-8],[-96,10],[-48,10],[-90,44],[-60,44]];
  const trS=[[-26,5.8,-17.5],[-28.6,5.8,-17.5],[-28.6,15.6,-17.5],[-112,15.6,-17.5]],trL=sOff(trS,-.4,-.7,1.6);
  rf.pipe(trS,.5,C.suck,1);rf.pipe(trL,.26,C.liq,1);
  const cbr=[];for(const [x,z] of caseDrop){const hi=z>=10?[[x,15.6,-17.5],[x,15.6,z],[x,8.4,z]]:[[x,15.6,-17.5],[x,15.6,z],[x,8.4,z]];rf.pipe(hi,.3,C.suck,.6);rf.pipe(sOff(hi,.9,-.6,.9),.16,C.liq,.5);cbr.push(hi)}
  // hot gas to the reclaim exchanger, and hot water from it to the store air handler
  const hg=[[-4,5.8,-20],[-4,8.4,-26],[-8,3.5,-27.9],[-6,2.7,-27]],hw=[[-9,2,-28],[-9,19.4,-28],[ahX+7,19.4,ahZ],[ahX+7,ahY+1.2,ahZ]],hr=sOff(hw,0,-.9,1.2);
  if(d.reclaim){rf.pipe(hg,.2,C.gas,.6);w.pipe(hw,.3,C.hot,.8);w.pipe(hr,.3,C.chr,.8)}
  // ---- dock doors: open, strip curtains, or a vestibule with fast doors ----
  const dk=kit(v,'air'),sc=mat('air','#bfe3f2',{opacity:.35,depthWrite:false,roughness:.4}),vm=mat('shell','#a9d8ee',{opacity:.22,emissive:'#5fb7d9',emissiveIntensity:.35,depthWrite:false,roughness:.1});
  for(const x of DOCKX){
   if(d.dock==='strip'){for(let i=0;i<9;i++)sh.box(x-4+i,.4,-50.2,.6,8.6,.05,sc)}
   if(d.dock==='vest'&&!TRUCKS.includes(x)){sh.box(x,0,-55,11.4,10.2,8,vm,.5);sh.box(x,0,-50.4,10,9.2,.3,'#52707e',.3)}
   if(d.dock==='vest'&&TRUCKS.includes(x))sh.box(x,0,-51.6,10,9.8,1.2,'#52707e',.3)
  }
  // ---- gas cooler or condenser on the roof ----
  const tk=kit(tp,'equip'),gc=d.refr==='co2',n=6;
  tk.box(-10,.7,-12,42,.8,10,C.mid);tk.box(-10,1.5,-12,40,2.4,8,'#8ea5b1',.5);for(let i=0;i<10;i++)tk.box(-10,1.7+i*.22,-7.9,39.6,.08,.1,'#2b3d48');
  for(let i=0;i<n;i++){const x=-27+i*6.8;E.fan(b,tp,x,4.3,-12,2.7,6,3);const sp=b.spin.at(-1),k=i;Object.defineProperty(sp,'rate',{get:()=>{const f=fl2();return clamp(f.rej/450000,.15,1.2)*(k/n<(f.fans??1)?4:0)}});tk.ring(x,3.9,-12,2.9,.08,'#9db2bf')}
  if(gc)tk.box(-10,3.9,-16.2,40,.3,.4,'#5fa6a1');
  // the leak plume: faint at the plant's own leak rate, strong in a service call
  const kleak=o.leakNow?.95:clamp(o.leak*1.9,0,.5);bake(tp);
  // ---- power: panel to the rack, the roof, and the unit coolers; gas to the heater ----
  const pr=[[-27.1,5,-5],[-27.1,10,-5],[-12,10,-5],[-12,10,-16]],pe=[[-27.1,5,-4],[-27.1,21.9,-4],[110,21.9,-4]],pg=[[-27.1,5,-3],[-27.1,12,-3],[-34,12,-3],[-34,12,-28],[ahX-9,12,-28],[ahX-9,ahY,-28]];
  p.pipe(pr,.2,C.pow,.8);p.pipe(pe,.2,C.pow,.8);p.pipe([[-24.4,10,-5],[-24.4,21.7,-5],[-24.4,21.7,-12]],.2,C.pow,.8);pipeUp(-24.4,-12,.2,mat('power',C.pow),21.6,rt(1.4));
  if(!d.reclaim)p.pipe(pg,.28,'#ffb347',.8);
  // ---- controls: the controller, wires to the roof and the boxes, and leak detectors ----
  const cw=[[-27.5,4.5,-12],[-27.5,20.4,-12],[44,20.4,-12],[44,19.6,-12]],cw2=[[44,20.4,-12],[100,20.4,-12],[100,19.6,-12]];
  ct.pipe(cw,.08,C.sig,.4);ct.pipe(cw2,.08,C.sig,.4);
  for(const [x,z] of [[-14,-26],[-30.5,-17.5],[-100,2],[-70,44]])ct.box(x,d.leaks==='monitor'?6.4:3,z,.9,.9,.9,d.leaks==='monitor'?SIG():'#7a8b94',.3);
  // ---- drains from the freezer ----
  w.pipe([[100,.5,-2],[100,.5,-47],[100,.5,-54]],.25,'#6a7f8a',.8);w.box(100,-.9,-54,4,1.4,4,'#4d6472',.3);
  // ---- heat zones ----
  const hz=(x0,x1,z0,z1,hh,c,op)=>h.box((x0+x1)/2,.1,(z0+z1)/2,x1-x0,hh,z1-z0,mat('heat',c,{opacity:op,emissive:c,emissiveIntensity:.5,depthWrite:false}));
  hz(14,61,-28,48,18,'#55b8ff',.14);hz(69,118,-28,48,18,'#3b7dff',.2);hz(-118,-32,-48,48,12,'#ffb36b',.1);hz(-28,8,-33,3,12,'#ff8a5a',.16);
  // ---- air: frost-blue from every evaporator, curtains at the cases, dock spill, warm air from the store heater and the gas cooler ----
  const ef=()=>clamp((fl2().frost?.25:1),.2,1)*7;
  for(const [x,z] of cU)for(const dz of [-1,1])b.flow('air',[[x,17.2,z+dz*1.5],[x+(dz>0?4:-4),13,z+dz*5.5],[x+(dz>0?9:-9),8,z+dz*7.5],[x+(dz>0?9:-9),2,z+dz*7.5]],{c:FROST,n:10,size:.9,wide:.8,v:ef});
  for(const [x,z] of fU)for(const dz of [-1,1])b.flow('air',[[x,17.2,z+dz*1.5],[x+(dz>0?4:-4),13,z+dz*5.5],[x+(dz>0?9:-9),8,z+dz*7.5],[x+(dz>0?9:-9),2,z+dz*7.5]],{c:'#c9ecff',n:10,size:.9,wide:.8,v:ef});
  for(const [x0,x1,z] of [[-108,-52,-26],[-108,-52,-8],[-108,-60,10],[-112,-38,44]])b.flow('air',[[x0,7.2,z],[x1,7.2,z]],{c:FROST,n:14,size:.7,spread:[.2,.3,1],v:()=>4});
  for(const x of [-100,-74,-48])b.flow('air',[[x,18,-26],[x,3.8,-30],[x+.3,1,-28]],{c:FROST,n:6,size:.55,wide:.5,v:()=>4});
  if(d.dock!=='vest')for(const x of DOCKX)b.flow('air',[[x,6.5,-34],[x,6.5,-48],[x,6.5,-56]],{c:'#ffd6a0',n:6,size:.7,wide:.5,v:()=>clamp(fl2().dockCfm/2000,.05,1.5)*6});
  if(d.dock!=='vest')for(const x of DOCKX)b.flow('air',[[x,1,-55],[x,1,-45],[x,1.5,-34]],{c:FROST,n:5,size:.7,wide:.4,v:()=>clamp(fl2().dockCfm/2000,.05,1.5)*5});
  b.flow('air',[[ahX+3,ahY-1.2,ahZ],[ahX+3,10,ahZ],[ahX+6,3,ahZ+4]],{c:HEATED,n:12,size:.7,wide:1.2,v:()=>clamp(fl2().heatNeed/150000,.1,1.4)*6});
  for(let i=0;i<n;i++)b.flow('air',()=>[[-27+i*6.8,roofY()+4.6,-12],[-27+i*6.8,roofY()+12,-12]],{c:HEATED,n:6,size:.8,spread:[1.2,.4,1.2],v:()=>clamp(fl2().rej/450000,.1,1.2)*8});
  // ---- refrigerant flow ----
  const rv=()=>clamp(fl2().tons/40,.25,1.4)*8;
  b.flow('refrig',[...trunkS].reverse(),{c:C.suck,n:30,pipe:.5,bend:1,v:rv});b.flow('refrig',trunkL,{c:C.liq,n:30,pipe:.26,bend:1,v:rv});
  for(const [s2,l2] of br){b.flow('refrig',[...s2].reverse(),{c:C.suck,n:6,pipe:.36,bend:.8,v:rv});b.flow('refrig',l2,{c:C.liq,n:5,pipe:.18,bend:.7,v:rv})}
  b.flow('refrig',[...trS].reverse(),{c:C.suck,n:22,pipe:.5,bend:1,v:rv});b.flow('refrig',trL,{c:C.liq,n:22,pipe:.26,bend:1,v:rv});
  for(const hi of cbr)b.flow('refrig',[...hi].reverse(),{c:C.suck,n:4,pipe:.3,bend:.6,v:rv});
  if(d.reclaim){b.flow('refrig',hg,{c:C.gas,n:6,pipe:.2,bend:.6,v:rv});b.flow('water',hw,{c:C.hot,n:14,pipe:.3,bend:.8,v:()=>clamp(fl2().recUsed/150000,.2,1.5)*8});b.flow('water',[...hr].reverse(),{c:C.chr,n:14,pipe:.3,bend:.8,v:()=>clamp(fl2().recUsed/150000,.2,1.5)*8})}
  b.flow('water',[[100,.5,-2],[100,.5,-47],[100,.5,-54]],{c:'#9aa9b2',n:6,pipe:.25,bend:1,v:()=>fl2().frost?1:3});
  b.flow('power',pr,{c:PALE,n:7,pipe:.2,bend:.8,v:()=>16});b.flow('power',pe,{c:PALE,n:12,pipe:.2,bend:.8,v:()=>16});b.flow('power',[[-24.4,10,-5],[-24.4,21.7,-5],[-24.4,21.7,-12]],{c:PALE,n:5,pipe:.2,bend:.8,v:()=>16});
  if(!d.reclaim)b.flow('power',pg,{c:'#ffd7a0',n:10,pipe:.28,bend:.8,v:()=>clamp(fl2().heatNeed/150000,.1,1.5)*9});
  b.flow('controls',cw,{c:C.sig,n:7,pipe:.08,bend:.5,v:()=>14});b.flow('controls',cw2,{c:C.sig,n:5,pipe:.08,bend:.5,v:()=>14});
  // a leak is a white cloud rising from the receiver and the rack
  if(kleak>.12){const pf=(x,z)=>[[x,6.5,z],[x+.8,11,z+.6],[x+2.2,16,z-.4],[x+3.6,21,z+.8]];for(const [x,z,n2] of [[-14,-27.5,Math.round(8+kleak*18)],[-26,-17.5,Math.round(5+kleak*12)]])b.flow('refrig',pf(x,z),{c:'#f2fbff',n:n2,size:1.1,spread:[1.4,.5,1.4],bend:3,v:()=>3.5})}
  // ---- heat arrows ----
  const tot=o.rej+o.heatNeed+1,ar=(q,k)=>clamp(Math.sqrt(Math.abs(q)/tot)*k,1.4,6);
  for(const x of [80,104])b.arrow([x,24,-10],[0,-1,0],ar(o.qBox/3,12),true,'#ff9a4d');
  for(const x of [24,46])b.arrow([x,24,-10],[0,-1,0],ar(o.qBox/5,12),true,'#ff9a4d');
  for(const x of DOCKX)b.arrow([x,7,-60],[0,0,1],ar(o.qInfil/4,14),true,'#ff9a4d');
  for(let i=0;i<n;i+=2)b.arrow([-27+i*6.8,()=>roofY()+6,-12],[0,1,0],ar(o.rej/3,14),true,'#ff6b3d');
  if(o.heatNeed>0)b.arrow([ahX+3,ahY-2,ahZ],[0,-1,0],ar(Math.max(o.recUsed,5000),14),true,d.reclaim?'#ff6b4f':'#ffb36b');
  bake(v);v.add(vapor('air',[...cU,...fU].map(([x,z])=>[x,17,z,5,8,2.4,.3]),10));if(kleak>.12)v.add(vapor('refrig',[[-14,6.5,-27.5,4.4,10,2.4,kleak],[-26,6.4,-17.5,3.2,7,2,kleak*.8]],o.leakNow?30:16));
 };
 b.o=null;
 b.pins=[['rack',()=>[-14,8,-17.5],'equip refrig'],['cond',()=>[-10,H+b.open*LIFT+7,-12],'equip refrig power'],['evapf',()=>[92,22.4,-8],'equip refrig air'],['evapc',()=>[35,22.4,-8],'equip refrig air'],
  ['cases',()=>[-80,8.5,-8],'equip air refrig'],['dock',()=>[78,10.5,-50.4],'equip air'],['reclaim',()=>[-62,21.4,-28],'water heat refrig'],['mroom',()=>[-10,15,-34],'equip controls'],
  ['leakdet',()=>[-30.5,7.5,-17.5],'controls refrig'],['box',()=>[120,14,10],'equip heat'],['panel',()=>[-27.6,7,-5],'power']]
}
X.B.cold=cold;X.CALLS.cold=CALLS;X.ROWS.cold=['Frozen food, chilled food and the store above them','Refrigerant lines out and back, heat out through the roof','A leak, a frosted coil or a hot day and the food spoils'];
SystemBuildings.list.push({key:'cold',build:coldBuild,at:[794,320],box:[-130,130,-1,48,-76,60],yaw:PI-.5,tilt:.6});
})();
