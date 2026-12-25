/* Design the System: the hospital wing. Words, service calls and the 3D drawing.
   The model is in hospital.model.js. The front door faces the road (toward -z). The operating, isolation and protective rooms are on the ground floor
   along the +z side of the hall. The 24 patient rooms are on the second floor. The air handler stands on the roof. */
(function(){
'use strict';
const M=SystemModel,X=SystemContent,K=M.HOSPITAL,{n0,n1,n2,F}=X,L=SystemBuildings.lib;
const {T,PI,C,mat,geo,kit,bake,empty,many,shell,E,vapor,clamp,SUP,RET,glow,SIG,GRILLE,PALE,HEATED,trees,FOLK,label}=L;
const learn=(slug,name)=>({href:`course/${slug}.html`,name}),pa=v=>(v>0?'+':v<0?'−':'')+Math.abs(v).toFixed(1)+' Pa';

/* ---------- words ---------- */
const hospital={
 name:'Hospital wing',short:'Hospital',size:'40,000 square feet',first:'ahu',
 big:o=>n0(o.cfm)+' cfm',
 brief:'A 40,000 square foot hospital wing. Two operating rooms, two isolation rooms, one protective room and 24 patient rooms. Air here is part of the care. It carries germs away from the cut, holds them in an isolation room and keeps them out of a protective room.',
 controls:d=>[
  {id:'achOr',label:'Operating rooms, air changes an hour',min:10,max:30,step:1,show:v=>String(v)},
  {id:'achAii',label:'Isolation and protective rooms, air changes an hour',min:4,max:16,step:1,show:v=>String(v)},
  {id:'achPt',label:'Patient rooms, air changes an hour',min:2,max:8,step:1,show:v=>String(v)},
  {id:'oa',label:'Outdoor air, share of the supply',min:10,max:100,step:5,show:v=>v+'%'},
  {id:'filt',label:'Filter at the air handler',pick:K.FILTERS},
  {id:'peh',label:'Extra HEPA filter at the protective room',flag:1},
  {id:'pOr',label:'Operating room pressure',pick:K.PRESS},
  {id:'pAii',label:'Isolation room pressure',pick:K.PRESS},
  {id:'pPe',label:'Protective room pressure',pick:K.PRESS},
  {id:'hum',label:'Humidity control (humidifier, and chill then reheat)',flag:1},
  {id:'erv',label:'Energy recovery',pick:K.ERV},
  {id:'setback',label:'Set back empty operating rooms',flag:1}],
 layers:{
  all:()=>'The roof is off and the floors are pulled apart. Pick a layer to see one system at a time, or press a dot to learn what a part does.',
  heat:(o,d)=>{const s=o.oaLoad.sens,l=o.oaLoad.lat,k=v=>n0(Math.abs(v)/1000)+'k Btu/h';return`Fresh air is the biggest load. Bringing in ${n0(o.oaCfm)} cfm from ${F(o.T)} outside to a 72°F room is ${k(s)} of ${s<0?'heating':'cooling'} (sensible)${l>1000?` plus ${k(l)} of drying (latent), ${k(s+l)} together`:''}, before any energy recovery. The whole wing is ${o.tons>0?`${n0(o.tons)} tons of cooling at the coil: ${n0(o.coil.coolSens/12000)} sensible and ${n0(o.coil.coolLat/12000)} latent. The wing gives off ${n0(o.gain.total/1000)}k Btu/h inside (lights, equipment, people, walls and sun).`:`using no cooling now.`} ${o.coil.reheat>1000?`Then the rooms reheat the air by ${n0(o.coil.reheat/1000)}k Btu/h, because the minimum air changes send more cold air to some rooms than their loads need.`:''} A wheel or a coil moves some of that heat between the exhaust and the fresh air.`},
  equip:()=>'The air handler on the roof, in order: louver, MERV 8 filter, energy recovery, heating coil, cooling coil, humidifier, fan, final filter. The boiler and chiller stand on the roof beside it, and a generator outside backs them up.',
  air:(o,d)=>`${n0(o.cfm)} cfm is supplied and ${n0(o.oaCfm)} cfm of it is fresh. Small arrows at each door show where the air goes. In goes into a negative room, out comes from a positive one.`,
  water:()=>'Hot water from the boiler runs to the heating coil. Chilled water from the chiller runs to the cooling coil. Steam from the boiler goes to the humidifier.',
  refrig:()=>'Refrigerant stays inside the chiller. Water carries the cold to the roof, so a leak stays in the plant yard.',
  controls:(o,d)=>'A pressure monitor at each special room door reads the difference between the room and the hall. The controller moves air valves until it reads the right number. A gauge across the final filter shows when it is plugged.',
  power:()=>'Electricity runs the fans, chiller and pumps. A generator and transfer switch keep the air moving when the power fails. Gas runs the boiler.'},
 now:(o,d)=>[['Air supplied',n0(o.cfm)+' cfm'],['Fresh air',n0(o.oaCfm)+' cfm'],['Operating room',pa(o.dpOr)],['Isolation room',pa(o.dpAii)],['Protective room',pa(o.dpPe)],['Humidity in the rooms',n0(o.rh*100)+'%'],['Cooling at the coil',o.tons>0?n0(o.tons)+' tons':'None'],['Reheat',n0(o.coil.reheat/1000)+'k Btu/h'],['Fan and filter power',n2(o.wpc)+' W/cfm'],['Electricity',n0(o.kw)+' kW']],
 parts:{
  or:{name:()=>'Operating room',what:(o,d)=>`Surgery needs the cleanest air in the building. Standard 170 asks for 20 air changes an hour, 4 of them fresh, and at least +2.5 Pa against the hall, so air always flows out of the room. ${d.pOr==='pos'?'This room is set positive.':d.pOr==='neu'?'This room is set neutral, so hall air can drift in.':'This room is set negative, so hall air is pulled in over the patient.'}`,read:(o,d)=>['Against the hall',pa(o.dpOr)],link:learn('airflow','Airflow and static pressure')},
  aii:{name:()=>'Isolation room',what:(o,d)=>`For a patient with TB, measles or another germ that floats in the air. Standard 170 asks for 12 air changes an hour and at least −2.5 Pa, so air flows in at the door. All the room's air goes straight outside. At 12 changes the air clears 99.9% in ${n0(K.clear999(12))} minutes at best. At ${d.achAii} it takes at least ${n0(K.clear999(d.achAii))}. Real rooms mix poorly and take longer.`,read:(o,d)=>['Against the hall',pa(o.dpAii)],link:learn('airflow','Airflow and static pressure')},
  pe:{name:()=>'Protective room',what:(o,d)=>'For a patient with no immune system, after a transplant or chemotherapy. It works the other way: at least +2.5 Pa, so clean air flows out and hall air never flows in. The supply has HEPA filters.',read:(o,d)=>['Against the hall',pa(o.dpPe)],link:learn('airflow','Airflow and static pressure')},
  ward:{name:()=>'Patient rooms',what:(o,d)=>`24 rooms on the second floor. Standard 170 asks for 4 air changes an hour, 2 of them fresh. Each room is ${n0(K.ROOM.pt.vol)} cubic feet, so ${d.achPt} changes is ${n0(K.ROOM.pt.vol*d.achPt/60)} cfm for each room.`,read:(o,d)=>['Fresh air each room',n0(K.ROOM.pt.vol*d.achPt/60*d.oa/100)+' cfm'],link:learn('airflow','Airflow and static pressure')},
  ahu:{name:()=>'Air handler',what:(o,d)=>'One big box on the roof does all the work, in order. Fresh air comes in the louver and mixes with return air. A MERV 8 filter catches the big stuff. Energy recovery swaps heat with the exhaust. Coils heat or cool, the humidifier adds water, the fan pushes, and the final filter cleans the air before it goes to the rooms.',read:(o,d)=>['Supply air',n0(o.cfm)+' cfm'],link:learn('airflow','Airflow and static pressure')},
  filt:{name:(o,d)=>K.MERV[d.filt].name+' final filter',what:(o,d)=>`Standard 170-2021 (Table 7-1) asks for MERV 16 in operating rooms, MERV 14 in patient and isolation rooms, and HEPA for a protective room, with a MERV 8 prefilter ahead of the coils. The 2017 edition asked MERV 14 in an operating room. A thicker filter blocks more, and the fan has to push harder: ${n2(o.fil.w)} W for each cfm for this one. ${d.filt==='hepa'?'HEPA on the whole air handler is the most expensive way to get HEPA.':'HEPA only where it is needed costs far less.'}`,read:(o,d)=>['Pressure drop',n0(o.fil.pa)+' Pa'],link:learn('filters','Filters and indoor air')},
  hepa:{name:()=>'HEPA filter at the room',what:()=>'A box in the ceiling of the protective room with a HEPA filter inside. It catches 99.97% of particles 0.3 microns and bigger. Only this room needs it, so only this room pays for the fan power.',read:(o,d)=>['Pressure drop',n0(K.MERV.hepa.pa)+' Pa'],link:learn('filters','Filters and indoor air')},
  hum:{name:()=>'Humidifier',what:(o,d)=>'Winter air holds almost no water. Dry air makes static sparks and dries out patients. Standard 170 asks for at least 20% in an operating room. A steam grid in the air handler adds the water.',read:(o,d)=>['Steam now',o.steamLb>.5?n0(o.steamLb)+' lb/h':'Off'],link:learn('humidity','Humidity')},
  erv:{name:(o,d)=>d.erv==='wheel'?'Energy recovery wheel':d.erv==='coil'?'Run-around coil':'No energy recovery',what:(o,d)=>d.erv==='wheel'?'A slowly turning wheel passes through the exhaust, then through the fresh air, and carries heat across. It also carries a little of the exhaust air itself. Standard 170 Addendum w limits that to 5%, and does not let a wheel take air from isolation rooms.':d.erv==='coil'?'One coil in the exhaust picks up heat, and a pump carries it in water mixed with antifreeze (glycol) to a coil in the fresh air. The two air streams never touch. That is why hospitals use it.':'Nothing here moves heat from the exhaust to the fresh air. Every degree is paid for.',read:(o,d)=>['Recovers',n0(K.EPS[d.erv]*100)+'% of the heat'],link:learn('heating','Furnaces and heat pumps')},
  exh:{name:()=>'Isolation exhaust fan',what:()=>'A fan with its own duct pulls all the air out of the isolation rooms and blows it up and away from any intake. No air from here is recirculated. Run it all the time, and the room goes positive when it stops.',read:(o,d)=>['Moving',n0(o.flows.aii)+' cfm'],link:learn('airflow','Airflow and static pressure')},
  mon:{name:()=>'Room pressure monitor',what:()=>'A small sensor reads the pressure difference between a room and the hall, and sounds an alarm when it is wrong. Nurses check it before a patient moves in.',read:(o,d)=>['Isolation room',pa(o.dpAii)],link:learn('electricity','24-volt controls')},
  boiler:{name:()=>'Boiler',what:()=>'Burns gas to make hot water for the heating coil and steam for the humidifier.',read:(o)=>['Heat for coils and reheat',n0((o.coil.preheat+o.coil.reheat)/1000)+'k Btu/h'],link:learn('heating','Furnaces and heat pumps')},
  chiller:{name:()=>'Chiller',what:()=>'Makes cold water for the cooling coil. The hospital also uses the cooling coil to dry the air, then reheats it, which spends energy twice.',read:(o)=>['Cooling',n0(o.coil.cool/12000)+' tons'],link:learn('cooling','Cooling and air conditioning')},
  gen:{name:()=>'Emergency generator',what:()=>'If the grid goes down, it starts in seconds and a transfer switch moves the fans, pressure controls and chiller over to it. Isolation rooms must not lose their negative pressure.',read:()=>['Standby','Ready'],link:learn('electricity','Electricity')}}
};

/* ---------- service calls ---------- */
const CALLS={design:M.GOOD_hospital,list:[
 {id:'or',T:55,say:'“The pressure alarm in Operating Room 1 is going off. The door feels like it pulls open.”',part:'or',layer:'air',
  rows:[['Room against hall','+13 Pa','−6 Pa'],['Supply air valve','3,000 cfm','3,000 cfm'],['Exhaust air valve','2,400 cfm','3,400 cfm'],['Exhaust valve position','45% open','100% open']],
  pick:['The supply fan is too small','The exhaust valve is stuck wide open','The filter is plugged','The door closer is broken'],right:1,
  why:'The supply is steady at 3,000 cfm, so the fan and filter are fine. The exhaust valve is stuck fully open and pulls 3,400 cfm. The room now loses more air than it gets, so it goes negative and the hall air flows in over the patient. Put the room on hold and fix the valve actuator.',fx:o=>({...o,dpOr:-6,on:2})},
 {id:'aii',T:25,say:'“A nurse held a smoke pencil at the isolation room door. The smoke blew out into the hall.”',part:'exh',layer:'air',
  rows:[['Room against hall','−5 Pa','+3 Pa'],['Exhaust fan motor','11 amps','0 amps'],['Exhaust air','770 cfm','0 cfm'],['Supply air','640 cfm','640 cfm']],
  pick:['The door seal leaks','The supply air is too warm','The exhaust fan stopped','The room needs more filters'],right:2,
  why:'The exhaust fan motor draws no current and moves no air, but the supply is still pushing air in. With nothing leaving, the room goes positive and air leaks out under the door, germs and all. Tell the nurse in charge, who moves the patient. Lock out the fan, wear the respirator the hospital asks for, and check the breaker and the belt.',fx:o=>({...o,dpAii:3,flows:{...o.flows,aii:0},on:3})},
 {id:'filter',T:95,say:'“The rooms feel weak and the operating room is warm. Nothing sounds broken at the air handler.”',part:'filt',layer:'air',
  rows:[['Pressure across final filter','1.0 in.','3.4 in.'],['Air through the handler','26,400 cfm','17,000 cfm'],['Fan speed','Fixed (no drive)','Fixed (no drive)'],['Fan motor','55 amps','47 amps'],['Operating room supply','3,000 cfm','1,900 cfm']],
  pick:['The coil is frozen','The final filter is loaded with dirt','The fan belt is slipping','The humidifier is leaking'],right:1,
  why:'This air handler fan runs at one fixed speed. The gauge across the filter reads more than three times its normal pressure drop, so the duct pushes back harder and less air gets through. A fan at fixed speed that moves less air does less work, so the motor draws fewer amps (55 down to 47). Low air with low amps and a high gauge reading is a restriction. A slipping belt also gives low air and low amps, but the filter gauge would read normal. If the fan had a drive holding the duct pressure, it would speed up to make up the air and the amps would climb until it ran out of speed. Know which kind of fan you are on before you read the amps. Change the filter, then check what dust got past it.',fx:o=>({...o,cfm:17000,air:{q:17000},kw:o.kw-.15*o.kwFan,on:4,dirty:1})}]};

/* ---------- the drawing ---------- */
const W=216,D=92,H=14,LIFT=34,PH=4.6;
const XS=66,XR=50,XE=58,ZR=4,ZE=7.5,ZA=-3.5,AX0=-34,SEC=8.6,AZ=15,AW=9,AH=9;   // supply, return and exhaust shafts (ZR and ZE: where the return and exhaust ducts run on the roof; ZA: the isolation exhaust stack); the air handler's first section, section length, depth and size
const ROOMS={or1:{k:'or',n:'Operating room 1',x:[-102,-72],z:[-31,-1]},or2:{k:'or',n:'Operating room 2',x:[-70,-40],z:[-31,-1]},pe:{k:'pe',n:'Protective room',x:[-36,-16],z:[-31,-11]},aii1:{k:'aii',n:'Isolation room 1',x:[-12,4],z:[-31,-11]},aii2:{k:'aii',n:'Isolation room 2',x:[8,24],z:[-31,-11]}};
const FLOOR={or:'#2f6a73',pe:'#5b5588',aii:'#80632f'},FILT={'8':'#e8dca0','14':'#a7d3ea','16':'#5db3d8',hepa:'#f4f8fb'};
const mid=a=>(a[0]+a[1])/2,zd=r=>r.z[0],ENT=48,ZH=-38;   // zd: the z of a room's door, on the hall. ENT: the x of the front door. ZH: the middle of the ground floor hall, along the front
const BAD='#e8594a',OK='#3fd18b';
const SHIRT=['#f4f7f9','#7fd08b','#59c3e8','#ff9d6b','#d987b8','#f2c84b','#6f8fe0'].map(c=>new T.Color(c));
const crowd=(g,list)=>{const o=many(g,FOLK,mat('people','#ffffff',{move:'folk',emissive:'#ff9a5c',emissiveIntensity:.06,roughness:.75}),list);list.forEach((p,i)=>o.setColorAt(i,SHIRT[(p.col!==undefined?p.col:i)%SHIRT.length]));return o};
const cone=(k,x,y,z,dz,r=.6,h=2.4,c='#bff1ff')=>{const m=k.put(geo('ConeGeometry',r,h,10),mat('air',c,{emissive:'#6fd8ff',emissiveIntensity:1.4}),x,y,z);m.rotation.x=dz>0?PI/2:-PI/2;return m};

function hospitalBuild(b){
 const s=b.fixed,q=kit(s,'shell'),pave=mat('town','#1d2f3b',{roughness:.95}),Y=[()=>0,()=>H+b.open*LIFT,()=>2*H+b.open*2*LIFT];
 q.box(0,-1,0,W+2,1,D+2,C.slab,.3);
 // The lot out front, the entrance canopy, the plant yard out back.
 const lot=kit(s,'town');lot.box(0,-1.3,-62.5,230,.34,27,pave);lot.box(ENT,-1.28,-52,12,.34,10,'#2a3d49');
 for(let i=0;i<=16;i++)lot.box(-104+i*13,-.98,-66,.35,.06,11,'#8fa5b1');
 SystemFX.parked(s,[-97.5,-84.5,-71.5,-45.5,-32.5,71.5,84.5,97.5,20.5,-19.5].map((x,i)=>[x,-62-(i%2?1:-.4),1]));
 trees(s,[[-118,-1,-30,1,1,1.1,1],[118,-1,-22,3,1.05,1.1,1.05],[-120,-1,18,2,.9,1,.9],[120,-1,30,5,1,1.05,1]]);
 const door=kit(s,'shell');door.box(ENT,0,-D/2-.8,12,8.5,.5,mat('shell','#8fd9f2',{opacity:.35,emissive:'#ffc67c',emissiveIntensity:1.3,depthWrite:false}),.3);door.box(ENT,8.5,-D/2-3.2,16,.6,6,'#6a828f',.4);door.box(ENT-7.2,0,-D/2-5.5,.5,8.5,.5,'#5f6d75');door.box(ENT+7.2,0,-D/2-5.5,.5,8.5,.5,'#5f6d75');
 // The generator and the main panel stand beside the wing, on its east side. The chiller and boiler are on the roof next to the air handler.
 const pl=kit(s,'equip');pl.box(114,-.4,-22,16,.4,26,'#33444f',.2);pl.box(114,0,-30,9,5.6,5,'#4f7a5a',.4);pl.box(114,5.6,-30,8.4,.5,4.4,'#6f8f78');pl.cyl(117,6.1,-28,.45,5,'#7d8e96');for(let i=0;i<4;i++)pl.box(110.6+i*2.2,1.2,-32.6,1.5,2.8,.1,'#2b3d48');
 pl.box(110.5,0,-13,.8,6,4.2,'#9aa9b2',.5);pl.box(110.1,1.6,-13,.1,1.4,1.4,glow('power',C.pow,C.pow,1.1));pl.box(113,0,-20,5,3,2.2,'#9aa9b2',.5);
 // Floors: ground and second, each with a baked static group and a second group for what the design changes.
 b.floors=[0,1].map(i=>{
  const g=new T.Group(),st=new T.Group();b.root.add(g);g.add(st);const k=kit(st,'shell');
  if(i)k.box(0,-.9,0,W+1,.9,D+1,'#2a3d49',.45);
  k.box(0,0,i?0:ZH,W,.06,i?10:14,'#3a4f5b');
  const wall=(x0,x1,z)=>k.box((x0+x1)/2,0,z,x1-x0,PH,.5,C.wallIn,.2),wallZ=(z0,z1,x)=>k.box(x,0,(z0+z1)/2,.5,PH,z1-z0,C.wallIn,.2);
  /** A hall-side wall with a door gap, and a door leaf 1.2 ft off the floor so air can pass under it. */
  const doorWall=(x0,x1,z,gapAt,leaf=true)=>{wall(x0,gapAt-2,z);wall(gapAt+2,x1,z);k.box(gapAt,PH-.7,z,4,.7,.5,C.wallIn,.2);if(leaf)k.box(gapAt,1.3,z,3.7,PH-2,.18,'#c9d6dd',.35)};
  if(!i){
   // The special rooms, along the hall at the front of the ground floor. Each has its own colored floor so you can find it.
   for(const r of Object.values(ROOMS)){
    const [x0,x1]=r.x,[z0,z1]=r.z,cx=mid(r.x);k.box(cx,.04,mid(r.z),x1-x0-.3,.04,z1-z0-.3,FLOOR[r.k]);
    doorWall(x0,x1,z0,cx);wall(x0,x1,z1);wallZ(z0,z1,x0);wallZ(z0,z1,x1)}
   // Operating table and lamps; a bed in each isolation and protective room.
   for(const cx of [mid(ROOMS.or1.x),mid(ROOMS.or2.x)]){const cz=-16;k.box(cx,.1,cz,2.4,2.8,7,'#b8c3c9',.4);k.box(cx,2.9,cz,2.8,.35,7.4,'#6f8f9a');k.cyl(cx,3.2,cz-3.7,.5,.1,'#dfe9ee');k.cyl(cx+5.5,.1,cz+3,.1,6,'#9aa9b2');k.box(cx+5.5,6.1,cz+3,.1,.1,3,'#9aa9b2');k.cyl(cx-1,6.1,cz+4.5,1.7,.5,'#f4f7f9',2.4);k.cyl(cx+2.2,6.1,cz-.4,1.7,.5,'#f4f7f9',2.4);k.cyl(cx,6.1,cz,.15,3.4,'#9aa9b2');
    k.box(cx-9,.1,cz+7,4,3,2,'#b4c3cb',.35);k.box(cx+9,.1,cz-6,2,3.4,3,'#b4c3cb',.35);k.box(cx-8.5,.1,cz-9,3,3.8,2.4,'#59656d',.35)}
   for(const id of ['pe','aii1','aii2']){const r=ROOMS[id],cx=mid(r.x),cz=mid(r.z)+1;k.box(cx,.8,cz,3,1.2,6.8,'#dfe9ee',.35);k.box(cx,2,cz+2.8,3,1.4,1.1,'#9fb7c4');k.box(cx+(r.x[1]-r.x[0])/2-1.6,0,r.z[1]-1.8,1.8,3,1.4,'#9aa9b2',.35)}
   // The rest of the ground floor: a lobby and front door, a block for imaging, and the labs and sterile supply along the back.
   k.box(50,.05,-23,44,.04,44,'#4a5760');k.box(90,.05,-16,28,.04,30,'#2f4655');k.box(-39,.05,22,126,.04,44,'#3a4f5b');
   wallZ(-31,-1,76);wall(76,104,-31);wallZ(-31,-1,104);wall(76,104,-1);k.box(90,0,-16,16,7,10,'#59656d',.35);k.box(90,7,-16,12,.5,7,'#9fb7c4',.3);k.box(84,0,-8,6,3,3,'#b4c3cb',.35);
   k.box(ENT,0,-22,14,2.8,3,C.wood,.3);for(const x of [-14,-7,7,14])k.box(ENT+x,0,-9,5,1.5,2,'#6f8894');k.cyl(ENT+22,0,-38,1.8,3,'#3b6f58');k.cyl(ENT-22,0,-38,1.8,3,'#3b6f58');
   wall(-102,24,1);
   for(let n=0;n<10;n++){k.box(-92+n*9,0,16,5,3,12,'#9aa9b2',.35);k.box(-92+n*9,3,16,4.4,.8,10,'#dfe9ee')}
   k.box(30,0,22,18,3.4,6,'#b4c3cb',.35);k.box(62,0,22,14,3,6,'#b4c3cb',.35);k.box(88,0,32,10,7,10,'#59656d',.35);k.box(-30,0,36,9,3,4,C.wood,.3);
   crowd(st,[[mid(ROOMS.or1.x)+3.2,2,-18,0,1.15,1.15,1.15],[mid(ROOMS.or1.x)-3.4,2,-16,PI/2,1.15,1.15,1.15],[mid(ROOMS.or1.x),3.5,-16,0,.9,.4,.9],[mid(ROOMS.or2.x)+3.2,2,-14,0,1.15,1.15,1.15],[mid(ROOMS.or2.x)-3.4,2,-17,PI/2,1.15,1.15,1.15],[mid(ROOMS.or2.x),3.5,-16,0,.9,.4,.9],[ENT,1.9,-24.5,0,1.15,1.15,1.15],[ENT-7,1.9,-9,0,1.15,1.15,1.15],[-4,1.9,-38,0,1.15,1.15,1.15],[90,1.8,-11,0,1.15,1.15,1.15]].map((p,n)=>Object.assign(p,{col:n<6?0:n-4})))
  }else{
   // Second floor: 12 patient rooms on each side of a hall, each a bed, a headwall and a bath.
   const beds=[],bath=[];
   for(const z of [-1,1]){
    for(let n=0;n<12;n++){
     const x0=-96+n*16,cx=x0+8;k.box(cx,.04,z*20,15.7,.04,29,n%3===1?'#4a6f7a':'#3d5d68');
     if(n)wallZ(z*5,z*34,x0);
     doorWall(x0,x0+16,z*5,x0+4);
     beds.push([cx-1.5,1.1,z*24,0,3,1.3,7],[cx-1.5,2.2,z*27.3,0,3,1.4,.9]);bath.push([cx+4.5,0,z*29,0,5,PH,8]);
}
    k.box(0,0,z*34,W,PH,.5,C.wallIn,.2)}
   many(st,geo('BoxGeometry',1,1,1),mat('shell','#dfe9ee'),beds.filter((p,n)=>n%2===0));many(st,geo('BoxGeometry',1,1,1),mat('shell','#9fb7c4'),beds.filter((p,n)=>n%2===1));many(st,geo('BoxGeometry',1,1,1),mat('shell','#7f93a0'),bath.map(p=>[p[0],p[1]+p[5]/2,p[2],p[3],p[4],p[5],p[6]]));
   crowd(st,[[-80,1.8,26,0,1.1,1.1,1.1],[-48,1.8,-22,0,1.1,1.1,1.1],[-16,1.8,25,0,1.1,1.1,1.1],[16,1.8,-27,0,1.1,1.1,1.1],[48,1.8,23,0,1.1,1.1,1.1],[80,1.8,-23,0,1.1,1.1,1.1],[2,1.9,0,0,1.15,1.15,1.15],[-30,1.9,1,0,1.15,1.15,1.15]].map((p,n)=>Object.assign(p,{col:n<6?n%3+2:0})))
  }
  bake(st);
  shell(b,g,{w:W,d:D,h:H,win:[{side:0,at:i?[-90,-70,-50,-30,30,50,70,90]:[-90,-70,-50,-30,30,50,70,90],w:7,sill:3,head:9},{side:1,at:[-24,0,24],w:7,sill:3,head:9},{side:2,at:[-90,-70,-50,-30,30,50,70,90],w:7,sill:3,head:9},{side:3,at:[-24,0,24],w:7,sill:3,head:9}]});
  return g
 });
 // The roof deck comes off in one piece.
 const R=kit(b.roof,'deck'),lip=mat('deck','#8197a6',{opacity:.5});R.box(0,0,0,W+2,.7,D+2,mat('deck','#3b5362',{opacity:.6,depthWrite:false}),.7);for(const z of [-1,1]){R.box(0,.7,z*(D/2+.7),W+2,2,.5,lip);R.box(z*(W/2+.7),.7,0,.5,2,D+2,lip)}bake(b.roof);
 b.top=new T.Group();b.rise=new T.Group();b.root.add(b.top,b.rise);b.fl=b.floors.map(g=>{const q=new T.Group();g.add(q);return q});
 b.level=()=>{
  b.floors[1].position.y=Y[1]();b.roof.position.y=b.top.position.y=Y[2]();const on=b.open>.02;b.rise.visible=on;b.fl.forEach(g=>g.visible=on);
  for(const r of b.rise.children){const u=r.userData;if(!u.to)continue;const top=u.to();r.scale.y=Math.max(.01,top-u.from);r.position.y=(u.from+top)/2}
 };

 b.make=(d,o)=>{
  const v=b.vars,tp=b.top;empty(tp);empty(b.rise);b.fl.forEach(empty);
  const sup=SUP(),ret=RET(),exm=mat('air','#a68a66',{opacity:.5,roughness:.4,metalness:.3,depthWrite:false}),bad=mat('air','#d9604f',{opacity:.62,roughness:.4,metalness:.3,depthWrite:false}),roof=y=>()=>Y[2]()+y;
  const wheel=d.erv==='wheel',coil=d.erv==='coil',hot=o.mode==='heat';
  const rise=(x,z,shape,m,from,to,line)=>{const g=new T.Group();g.add(new T.Mesh(shape,m));if(line)g.add(new T.LineSegments(new T.EdgesGeometry(shape),mat('air','#e6faff',{line:1,opacity:.5,depthWrite:false})));g.position.set(x,0,z);g.userData={from,to};b.rise.add(g)};
  const shaft=(x,z,w,m,from,to)=>rise(x,z,geo('BoxGeometry',w,1,w),m,from,to,1),pipeUp=(x,z,r,m,from,to)=>rise(x,z,geo('CylinderGeometry',r,r,1,10),m,from,to);
  const A=[kit(b.fl[0],'air'),kit(b.fl[1],'air')],EQ=[kit(b.fl[0],'equip'),kit(b.fl[1],'equip')],CT=kit(b.fl[0],'controls');
  const ahuX=i=>AX0+i*SEC+SEC/2;   // the middle of one section
  // ---- the air handler, on the roof, one section at a time. The casings are glass so you can see the filters. ----
  const tk=kit(tp,'equip'),ta=kit(tp,'air'),glass=mat('equip','#a9c3d0',{opacity:.2,roughness:.2,depthWrite:false}),dirty=o.dirty?'#6d5535':null;
  tk.box(AX0+4.5*SEC,.7,AZ,9*SEC+2,.5,AW+2,C.mid);
  const names=['Mixing box','MERV 8',wheel?'Wheel':coil?'Coil':'No recovery','Heat','Cool','Humidifier','Fan',K.MERV[d.filt].name,'To rooms'];
  for(let i=0;i<9;i++){const x=ahuX(i);tk.put(geo('BoxGeometry',SEC-1,AH,AW),glass,x,1.2+AH/2,AZ);tk.edge(geo('BoxGeometry',SEC-1,AH,AW),x,1.2+AH/2,AZ,.5,'#d8f2fb');label(tp,'equip',names[i],x,AH+6,AZ+(i%2?5:-5),.4,i===7?(o.dirty?BAD:OK):'#9fd0e8')}
  const y0=1.2;
  // 0 mixing box: the louver for fresh air on the end, the damper, return air from above.
  for(let n=0;n<9;n++)tk.box(AX0-.35,y0+.8+n*.85,AZ,.2,.45,AW-1,'#6d8593');tk.box(ahuX(0),y0+.5,AZ,2.2,AH-1.4,AW-1.4,mat('equip','#4a5a64',{opacity:.5,depthWrite:false}));
  // 1 MERV 8 pre-filter: a zigzag of pleats
  const pleat=(x,col,n,depth)=>{for(let j=0;j<n;j++){const m=tk.put(geo('BoxGeometry',.12,AH-1.6,depth),mat('equip',col,{roughness:.9}),x+(j%2?.55:-.55),y0+AH/2,AZ-AW/2+.9+j*(AW-1.8)/(n-1));m.rotation.y=j%2?.9:-.9}tk.box(x,y0+.3,AZ,.3,.3,AW-.8,'#5c7380');tk.box(x,y0+AH-.5,AZ,.3,.3,AW-.8,'#5c7380')};
  pleat(ahuX(1),FILT['8'],10,1.5);
  // 2 energy recovery
  if(wheel){const rot=new T.Group();rot.position.set(ahuX(2),y0+AH/2,AZ);rot.userData.keep=true;const rk=kit(rot,'equip');rk.cyl(0,-.45,0,3.7,.9,mat('equip','#b58a52',{metalness:.4}));rk.cyl(0,.4,0,.5,.8,'#6a828f');for(let j=0;j<8;j++)rk.box(0,.45,0,7.2,.12,.35,'#7d6a4a').rotation.y=j*PI/4;tp.add(rot);b.spin.push({o:rot,rate:.9,axis:'y'})}
  else if(coil){tk.box(ahuX(2),y0+1,AZ-1.4,.9,AH-3,AW-3.2,mat('equip','#3f8fc2',{metalness:.5}));for(let j=0;j<6;j++)tk.box(ahuX(2),y0+1.4+j*1.1,AZ-1.4,1.1,.12,AW-3,'#8fd0f2')}
  else tk.box(ahuX(2),y0+.4,AZ,SEC-3,.3,AW-2,'#4a5a64');
  // 3 heating coil, 4 cooling coil: a block of fins with a header on the side
  const fins=(i,col,glowOn)=>{const x=ahuX(i);tk.box(x,y0+.8,AZ,1.4,AH-2,AW-1.6,mat('equip',col,{metalness:.5,emissive:glowOn?col:'#000',emissiveIntensity:glowOn?.7:0}));for(let j=0;j<8;j++)tk.box(x,y0+1.1+j*.9,AZ,1.7,.1,AW-1.4,'#3a2a24');tk.box(x+1.2,y0+.8,AZ+AW/2-.4,.6,AH-2,.6,'#cfd9de')};
  fins(3,'#e8864a',o.coil.preheat+o.coil.reheat>0);fins(4,'#4aa5e8',o.coil.cool>0);
  // 5 humidifier: a steam header and dispersion tubes
  {const x=ahuX(5);tk.box(x,y0+AH-2.2,AZ+AW/2-1,.8,.8,.8,'#cfd9de');for(let j=0;j<6;j++)tk.box(x+(j%2?.5:-.5),y0+1.8,AZ-AW/2+1.2+j*1.4,.35,.35,1.4,'#d9e2e6');tk.box(x,y0+AH-3,AZ,.5,.5,AW-1.6,'#cfd9de');
   if(o.steamLb>.5){tp.add(vapor('water',[[x,y0+2.4,AZ-2,3.4,5,3,.5],[x,y0+2.4,AZ+2,3.4,5,3,.5]],20))}}
  // 6 supply fan: a wheel on its side, turning
  {const x=ahuX(6),hold=new T.Group(),rot=new T.Group(),rk=kit(rot,'equip');hold.position.set(x,y0+AH/2,AZ);hold.rotation.z=PI/2;hold.userData.keep=true;rot.userData.keep=true;rk.cyl(0,-.4,0,3.4,.8,mat('equip','#7d98a0',{metalness:.4}));for(let j=0;j<12;j++)rk.box(0,-.4,0,6.6,.8,.14,'#3a505d').rotation.y=j*PI/6;hold.add(rot);tp.add(hold);b.spin.push({o:rot,rate:6,axis:'y'});tk.box(x+1.2,y0+.2,AZ-AW/2+.3,2.4,2,1.6,'#3a505d')}
  // 7 final filter bank: pockets for MERV, a deep box for HEPA
  {const x=ahuX(7),col=dirty||FILT[d.filt];if(d.filt==='hepa'){tk.box(x,y0+.5,AZ,2.2,AH-1,AW-1,mat('equip',dirty||'#f4f8fb',{roughness:.9,emissive:dirty?'#000':'#9cbccd',emissiveIntensity:.5}));tk.box(x-1.2,y0+.4,AZ,.3,AH-.8,AW-.8,'#8ea5b1');tk.box(x+1.2,y0+.4,AZ,.3,AH-.8,AW-.8,'#8ea5b1');for(let j=0;j<14;j++)tk.box(x,y0+.9,AZ-AW/2+1+j*.55,2.4,AH-1.8,.07,dirty?'#5a4528':'#6f8f9f')}
   else for(let j=0;j<5;j++){const z=AZ-AW/2+1.3+j*1.6;tk.put(geo('CylinderGeometry',.1,.75,AH-1.6,4),mat('equip',col,{roughness:.9}),x-1.6,y0+AH/2,z).rotation.z=-PI/2;const bag=tk.box(x,y0+.8,z,3.4,AH-1.8,1.2,mat('equip',col,{roughness:.9}));void bag;tk.box(x-1.8,y0+.8,z,.15,AH-1.8,1.5,'#5c7380')}}
  // 8 discharge plenum and the duct to the shaft
  tk.box(ahuX(8),y0+.6,AZ,SEC-2,AH-2.2,AW-2,mat('air','#a9d8ee',{opacity:.46,depthWrite:false}),.4);
  ta.duct([[ahuX(8)+SEC/2,6,AZ],[XS,6,AZ],[XS,6,0]],3.4,3,sup);
  // return duct from the return shaft, along the back of the roof and into the mixing box
  ta.duct([[XR,6,ZR],[AX0+2,6,ZR],[AX0+2,6,AZ-AW/2]],3.4,3,ret);
  // general exhaust, to the recovery section
  const ex=ahuX(2);ta.duct([[XE,6,ZE],[ex,6,ZE],[ex,6,AZ-AW/2]],2.6,2.4,exm);tk.cyl(ex+2.4,y0+AH,AZ+AW/2-1.6,1.2,5,'#9fb4c0');tk.cyl(ex+2.4,y0+AH+5,AZ+AW/2-1.6,1.5,.4,'#9fb4c0',1.2);
  // the isolation exhaust has its own fan and stack, unless a wheel is wired to it
  tk.box(36,.7,ZA,5,1.2,5,C.mid);tk.cyl(36,1.9,ZA,1.9,3.2,'#9fb4c0');E.fan(b,tp,36,5.4,ZA,1.8,5,0);const ef=b.spin.at(-1);Object.defineProperty(ef,'rate',{get:()=>(b.o?b.o.flows.aii:o.flows.aii)>0?4.5:0});tk.cyl(36,5.5,ZA,.4,.8,'#6a828f');
  if(wheel)ta.duct([[36,5,ZA],[36,8.2,ZA],[36,8.2,ZE]],2,2,bad,.7);
  // the water pipes come up behind the wing and run along the roof to the coils; the roof moves, so the risers stretch
  // The boiler and chiller stand on the roof at the back, close to the coils. Pipes run along the roof at y 3.4 (hot water and steam) and y 2 (chilled water).
  const wk=kit(tp,'water'),BX=-50,BZ=38,CX=-80,CZ=32,px=[ahuX(3)-1.4,ahuX(4)+1.4,ahuX(5)+1.2,ahuX(3)+1.6,ahuX(4)-1.6],zc=AZ+AW/2;
  const pa1=(x0,z0,x1,y)=>[[x0,y,z0],[x1,y,z0],[x1,y,zc]];
  const hw=pa1(BX+4.7,BZ-4.5,px[0],3.4),hwr=pa1(BX+4.7,BZ-3,px[3],3.4),st=pa1(BX+4.7,BZ-1,px[2],3.4),cwr=pa1(CX+6.5,CZ-4,px[4],2),cw=pa1(CX+6.5,CZ-2.5,px[1],2);
  for(const [p,c] of [[hw,C.hot],[hwr,'#d7a089'],[cw,C.chs],[cwr,C.chr],[st,'#e8f0f4']])wk.pipe(p,.3,c,.8);
  tk.box(BX,.7,BZ,9,6.4,5,'#a7664f',.4);tk.cyl(BX-3.5,7.1,BZ,.9,8,'#9aa9b2');tk.cyl(BX+2,7.1,BZ,.45,4,'#9aa9b2');tk.box(BX,2.5,BZ-2.55,4,3.4,.12,glow('equip','#2a2a2a','#59a8ff',2));
  E.chiller(b,tp,CX,CZ,.9,true);
  // refrigerant stays in the chiller: a suction and a discharge line between its two shells and the compressor
  const rf=kit(tp,'refrig'),cx=CX,cz=CZ,r1=[[cx+2.7,4.3,cz-1.2],[cx+2.7,6.9,cz-1.2],[cx-2.6,6.9,cz],[cx-2.6,5.8,cz]],r2=[[cx-2.6,5.8,cz+.9],[cx-2.6,7.2,cz+.9],[cx+2.7,7.2,cz+1.2],[cx+2.7,4.3,cz+1.2]];rf.pipe(r1,.18,C.suck,.5);rf.pipe(r2,.18,C.gas,.5);
  // ---- ducts on each floor: supply on the corridor line, return above it ----
  const regs0=[],regs1=[];
  for(let f=0;f<2;f++){
   const a=A[f],yy=11.2;
   const rr=yy+2.2,zm=f?0:ZH;   // zm: where this floor's hall is, and so its supply and return mains
   a.duct(f?[[XS,yy,0],[-100,yy,0]]:[[XS,yy,0],[XS,yy,zm],[-100,yy,zm]],3,2,sup);
   a.duct([[-100,rr,zm],[40,rr,zm],[40,rr,ZR],[XR,rr,ZR]],3,1.6,ret);a.duct([[30,rr,zm],[30,rr,ZE],[XE,rr,ZE]],2.4,1.6,exm);
   for(const x of [-84,-60,-30,0,60,92])a.duct([[x,rr,zm],[x,rr,zm+3.6],[x,10,zm+3.6]],1.2,1,ret,.3);
   if(!f){
    // supply branches, one into each special room, and its diffuser
    for(const [id,r] of Object.entries(ROOMS)){const cx=mid(r.x),cz=mid(r.z);a.duct([[cx,yy,ZH],[cx,yy,cz]],1.9,1.4,sup);a.box(cx-2.2,9.6,cz,2.8,.35,2.8,GRILLE,.4);a.box(cx+2.2,9.6,cz,2.8,.35,2.8,GRILLE,.4);a.box(cx,10,cz,1.8,1.2,1.8,'#8ea0b5',.4);
     if(id==='pe'&&d.peh){const hb=mat('air','#f4f8fb',{roughness:.8});a.put(geo('BoxGeometry',5,1.6,5),hb,cx,9.4,cz+5);a.edge(geo('BoxGeometry',5,1.6,5),cx,9.4,cz+5,.5,'#7fb2cf');for(let j=0;j<8;j++)a.box(cx-1.9+j*.55,8.5,cz+5,.15,.2,4.4,'#2b3d48');a.duct([[cx,yy,cz],[cx,yy,cz+5],[cx,10.2,cz+5]],1.4,1.2,sup,.3)}}
    // the isolation exhaust: from the ceiling of each room to a fan on the roof
    for(const id of ['aii1','aii2']){const cx=mid(ROOMS[id].x)+4;a.duct([[cx,yy+.4,-15],[cx,yy+.4,ZA]],1.4,1.2,exm);a.box(cx,9.6,-15,2,.3,2,'#a68a66',.4)}
    a.duct([[mid(ROOMS.aii1.x)+4,yy+.4,ZA],[36,yy+.4,ZA]],1.6,1.4,exm);
    // the pressure arrows through every special room door, and the number beside them
    const cases=[['or1',o.dpOr,d.pOr],['or2',o.dpOr,d.pOr],['pe',o.dpPe,d.pPe],['aii1',o.dpAii,d.pAii],['aii2',o.dpAii,d.pAii]];
    for(const [id,dp,set] of cases){const r=ROOMS[id],cx=mid(r.x),z0=zd(r),dir=Math.sign(dp);
     const goodSign=ROOMS[id].k==='aii'?dp<=-K.LIM.pa:dp>=K.LIM.pa;label(b.fl[0],'air',`${pa(dp)}`,cx,PH+3.6,z0-3.1,.36,goodSign?OK:BAD);
     if(Math.abs(dp)<.05||dir===0)continue;
     for(const dx of [-1.2,1.2])cone(a,cx+dx,.8,z0-2.6,dir>0?-1:1,.8,3.2);   // in the hall, and one inside the room: out of a positive room (pointing toward the hall, -z), into a negative one (pointing into the room, +z)
     cone(a,cx,.8,z0+2.6,dir>0?-1:1,.8,3.2)}
    // room names
    for(const r of Object.values(ROOMS))label(b.fl[0],'air',r.n,mid(r.x),PH+6.2,mid(r.z)+6,r.k==='or'?.72:r.k==='pe'?.5:.42);
    label(b.fl[0],'air','Lobby',ENT,8,-16,.4,'#9fd0e8');label(b.fl[0],'air','Labs and sterile supply',-40,8,20,.7,'#9fd0e8');label(b.fl[0],'air','Hall',-96,8,ZH,.4,'#9fd0e8');label(b.fl[0],'air','Imaging',90,9,-16,.4,'#9fd0e8');
    // each special room gets its own controls: a monitor by the door and a signal to the panel
    const sig=SIG();for(const [id,r] of Object.entries(ROOMS)){const cx=mid(r.x)+2.6;CT.box(cx,3.1,zd(r)-.55,.9,.7,.14,sig);CT.pipe([[cx,3.8,zd(r)-.6],[cx,10.6,zd(r)-.6],[cx,10.6,ZH-4],[30,10.6,ZH-4]],.06,C.sig,.4)}
    CT.box(30,0,ZH-5.4,1.6,5.2,.8,'#9aa9b2',.4);CT.box(30,3.2,ZH-5,1.1,.9,.1,SIG());
   }else{
    // second floor: one supply branch into every patient room, return grilles in the hall
    label(b.fl[1],'air','24 patient rooms',0,PH+7,-17,.9);label(b.fl[1],'air','Patient room',-72,PH+3.4,20,.4,'#9fd0e8');
    for(const z of [-1,1])for(let n=0;n<12;n++){const cx=-96+n*16+8;a.duct([[cx,yy,0],[cx,yy,z*20]],1.5,1.2,sup,.3);a.box(cx-1.2,9.6,z*20,2.6,.3,2.6,GRILLE,.4);a.box(cx+1.2,9.6,z*20,2.6,.3,2.6,GRILLE,.4)}
   }
  }
  // ---- the shafts ----
  shaft(XS,0,3.2,sup,10.2,roof(6.4));shaft(XR,ZR,3.2,ret,12.6,roof(6.4));shaft(XE,ZE,2.6,exm,12.6,roof(6.4));shaft(36,ZA,1.6,exm,10.6,roof(5.4));
  // ---- power: a panel and a generator in the plant yard, a feed up to the roof ----
  const pw=kit(v,'power'),pt=kit(tp,'power');
  pw.pipe([[113,3,-20],[110.5,3,-20],[110.5,3,-13]],.2,C.pow,.9);pw.pipe([[110.5,5.8,-13],[110.5,6.5,-13]],.2,C.pow,.3);pipeUp(110.5,-13,.22,mat('power',C.pow),6,roof(.8));
  const pf=[[104,.8,-13],[104,.8,AZ-4],[ahuX(6)+4,.8,AZ-4],[ahuX(6)+4,3,AZ-4]],pf2=[[110.5,.8,-13],[104,.8,-13]],pf3=[[104,.8,AZ-4],[104,.8,44],[CX,.8,44],[CX,.8,CZ+3]],pf4=[[BX,.8,44],[BX,.8,BZ+2.5]];
  pt.pipe(pf2,.22,C.pow,.5);pt.pipe(pf,.22,C.pow,.8);pt.pipe(pf3,.22,C.pow,.8);pt.pipe(pf4,.22,C.pow,.5);
  tp.add(vapor('air',[[ex+2.4,10,AZ+AW/2-1.6,3,12,2,.5]],18));

  // ---- flows ----
  const af=x=>()=>x*clamp(b.live.air/26000,.25,1.4),fo=()=>b.o||o,oaV=()=>clamp(fo().oaCfm/10500,.1,1.5)*8,Yf=[Y[0],Y[1]],mixY=roof(y0+AH/2);
  b.flow('air',()=>[[AX0-12,mixY(),AZ],[AX0,mixY(),AZ]],{c:C.cold,n:9,size:.8,wide:.9,v:oaV});
  b.flow('air',()=>[[AX0,mixY(),AZ],[ahuX(8)+SEC/2,mixY(),AZ],[XS,roof(6)(),AZ],[XS,roof(6)(),0]],{c:C.cold,n:26,size:.7,wide:.8,v:af(10)});
  for(const f of [0,1]){const zm=f?0:ZH;
   b.flow('air',()=>f?[[XS,roof(6)(),0],[XS,Yf[f]()+11.2,0],[-100,Yf[f]()+11.2,0]]:[[XS,roof(6)(),0],[XS,11.2,0],[XS,11.2,zm],[-100,11.2,zm]],{c:C.cold,n:18,size:.6,wide:.5,v:af(10)});
   b.flow('air',()=>[[-84,Yf[f]()+3,zm+2],[-84,Yf[f]()+13.4,zm],[40,Yf[f]()+13.4,zm],[40,Yf[f]()+13.4,ZR],[XR,Yf[f]()+13.4,ZR],[XR,roof(6)(),ZR],[AX0+2,roof(6)(),ZR],[AX0+2,mixY(),AZ-AW/2+.5]],{c:C.back,n:f?16:20,size:.6,wide:.6,v:af(9)});
   b.flow('air',()=>[[30,Yf[f]()+13.4,zm],[30,Yf[f]()+13.4,ZE],[XE,Yf[f]()+13.4,ZE],[XE,roof(6)(),ZE],[ex,roof(6)(),ZE],[ex,mixY(),AZ-AW/2+.5]],{c:'#d7b98a',n:10,size:.55,wide:.5,v:()=>clamp(fo().oaCfm/10500,.2,1.4)*7})}
  for(const [id,r] of Object.entries(ROOMS)){const cx=mid(r.x),cz=mid(r.z);b.flow('air',[[cx,11.2,ZH],[cx,11.2,cz],[cx,9.4,cz],[cx+(cx>0?-1:1),3,cz]],{c:C.cold,n:6,size:.5,wide:.4,v:()=>clamp(fo().cfm/26000,.2,1.4)*(r.k==='or'?10:7)})}
  for(const z of [-1,1])for(const n of [0,3,6,9,11]){const cx=-96+n*16+8;b.flow('air',()=>[[cx,Y[1]()+11.2,0],[cx,Y[1]()+11.2,z*20],[cx,Y[1]()+9.4,z*20],[cx+1,Y[1]()+3,z*20]],{c:C.cold,n:5,size:.45,wide:.35,v:af(8)})}
  b.flow('air',()=>[[ex+2.4,roof(y0+AH)(),AZ+AW/2-1.6],[ex+2.4,roof(y0+AH+16)(),AZ+AW/2-1.6]],{c:'#d7b98a',n:10,size:.6,spread:[1,.5,1],v:()=>6});
  for(const id of ['aii1','aii2']){const cx=mid(ROOMS[id].x)+4;b.flow('air',()=>[[cx,11.6,-15],[cx,11.6,ZA],[36,11.6,ZA],[36,roof(5.4)(),ZA],[36,roof(18)(),ZA]],{c:wheel?'#ff8a7a':'#d7b98a',n:id==='aii1'?14:6,size:.55,wide:.4,v:()=>fo().flows.aii>0?7:0})}
  if(wheel)b.flow('air',()=>[[36,roof(5)(),ZA],[36,roof(8.2)(),ZA],[36,roof(8.2)(),ZE],[ex,roof(6)(),ZE]],{c:'#ff8a7a',n:10,size:.55,wide:.4,v:()=>5});
  // pressure arrows: a few dots through each door gap, in for a negative room and out for a positive one
  for(const [id,dp] of [['or1',o.dpOr],['or2',o.dpOr],['pe',o.dpPe],['aii1',o.dpAii],['aii2',o.dpAii]]){if(Math.abs(dp)<.05)continue;const r=ROOMS[id],cx=mid(r.x),z0=zd(r),out=dp>0,p=[[cx,.9,z0+4.8],[cx,.9,z0-4.8]];b.flow('air',out?p:[...p].reverse(),{c:out?'#bff1ff':'#ffd27a',n:5,size:.6,wide:.5,v:()=>5})}
  // water, refrigerant, controls, power
  const heatOn=()=>(fo().coil.preheat+fo().coil.reheat)>0?5:0,coolOn=()=>fo().coil.cool>0?5:0,steamOn=()=>fo().steamLb>.5?5:0;
  const wflow=(p,y,c,on,back)=>b.flow('water',()=>{const q=p.map(t=>[t[0],roof(t[1])(),t[2]]);return back?q.reverse():q},{c,n:12,pipe:.3,bend:1.2,v:on});
  wflow(hw,3.4,C.hot,heatOn);wflow(hwr,3.4,'#d7a089',heatOn,true);wflow(cw,2,C.chs,coolOn);wflow(cwr,2,C.chr,coolOn,true);wflow(st,3.4,'#e8f0f4',steamOn);
  b.flow('refrig',()=>r1.map(t=>[t[0],roof(t[1])(),t[2]]),{c:C.suck,n:6,pipe:.18,bend:.5,v:()=>fo().coil.cool>0?6:0});b.flow('refrig',()=>r2.map(t=>[t[0],roof(t[1])(),t[2]]),{c:C.gas,n:6,pipe:.18,bend:.5,v:()=>fo().coil.cool>0?6:0});
  for(const [id,r] of Object.entries(ROOMS)){const cx=mid(r.x)+2.6;b.flow('controls',[[cx,3.8,zd(r)-.6],[cx,10.6,zd(r)-.6],[cx,10.6,ZH-4],[30,10.6,ZH-4]],{c:C.sig,n:4,pipe:.06,bend:.4,v:()=>10})}
  const rp3=a=>()=>a.map(t=>[t[0],roof(t[1])(),t[2]]);
  b.flow('power',[[113,3,-20],[110.5,3,-20],[110.5,3,-13]],{c:PALE,n:3,pipe:.2,bend:.9,v:()=>8});b.flow('power',()=>[[110.5,6,-13],[110.5,roof(.8)(),-13],[104,roof(.8)(),-13],[104,roof(.8)(),AZ-4],[ahuX(6)+4,roof(.8)(),AZ-4],[ahuX(6)+4,roof(3)(),AZ-4]],{c:PALE,n:12,pipe:.22,bend:.9,v:()=>16});
  b.flow('power',rp3(pf3),{c:PALE,n:10,pipe:.22,bend:.9,v:()=>12});b.flow('power',rp3(pf4),{c:PALE,n:3,pipe:.2,bend:.7,v:()=>8});
  // ---- heat arrows ----
  const oaL=1.08*o.oaCfm*Math.abs(72-o.T),env=11000*Math.abs(72-o.T)+1,gain=409e3,tot=oaL+env+gain,ar=(q,k)=>clamp(Math.sqrt(q/tot)*k,1.4,8),warm=hot?'#ff9a4d':'#ff6b3d';
  b.arrow([AX0-6,mixY,AZ],[-1,0,0],ar(oaL,14),false,warm);
  for(const x of [-60,0,60])b.arrow([x,6,-48],[0,0,-1],ar(env/6,14),hot,warm);
  for(const x of [-87,-55])b.arrow([x,PH+4,20],[0,1,0],ar(gain/10,14),true,'#ff6b3d');
  b.arrow([0,()=>Y[1]()+PH+4,0],[0,1,0],ar(gain/5,14),true,'#ff6b3d');
  if(o.coil.reheat>0)b.arrow([ahuX(3)+.5,roof(AH+3),AZ],[0,1,0],ar(o.coil.reheat,16),true,'#ffb36b');
  bake(v);bake(tp);b.fl.forEach(bake);
 };
 b.o=null;
 const rp=(id)=>{const r=ROOMS[id];return[mid(r.x),PH+1,zd(r)+3]};
 b.pins=[['or',()=>[...rp('or1')],'air heat'],['aii',()=>rp('aii1'),'air'],['pe',()=>rp('pe'),'air'],['ward',()=>[-24,Y1()+PH+1,20],'air'],
  ['ahu',()=>[AX0+4.5*SEC,Y2()+AH+3,AZ],'equip air'],['filt',()=>[AX0+7.5*SEC,Y2()+AH+3,AZ],'equip air'],['hum',()=>[AX0+5.5*SEC,Y2()+AH+3,AZ],'equip water'],['erv',()=>[AX0+2.5*SEC,Y2()+AH+3,AZ],'equip heat'],
  ['hepa',()=>b.d&&b.d.peh?[mid(ROOMS.pe.x),9.2,mid(ROOMS.pe.z)+5]:null,'equip air'],['exh',()=>[36,Y2()+7,ZA],'equip air'],['mon',()=>[mid(ROOMS.aii1.x)+2.6,4.2,zd(ROOMS.aii1)-.6],'controls'],
  ['boiler',()=>[-50,Y2()+9,38],'equip water'],['chiller',()=>[-80,Y2()+8,32],'equip water refrig'],['gen',()=>[114,8,-30],'equip power']];
 const Y1=()=>H+b.open*LIFT,Y2=()=>2*H+b.open*2*LIFT;
}
X.B.hospital=hospital;X.CALLS.hospital=CALLS;X.ROWS.hospital=['Patients, surgery and people who are sick','Clean air, filtered and pressurized room by room','A room loses pressure and the germs go where the air goes'];
SystemBuildings.list.push({key:'hospital',build:hospitalBuild,at:[356,330],box:[-112,112,-1,112,-72,72],yaw:PI-.5,tilt:.66});
})();
