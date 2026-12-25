/* Design the System: the fabrication shop. Words, service calls and the 3D drawing.
   The model is in shop.model.js. The road is toward -z. The dock doors and the front door are on that side. The welding stations are in the middle,
   the heaters hang along the back wall (+z) and the office is the small low room in the corner nearest the camera (+x, -z). The makeup air unit and the exhaust fans stand on the roof. */
(function(){
'use strict';
const M=SystemModel,X=SystemContent,K=M.SHOP,{n0,n2,F}=X,L=SystemBuildings.lib;
const {T,PI,C,mat,geo,kit,bake,empty,many,shell,E,clamp,SUP,glow,SIG,GRILLE,PALE,HEATED,trees,FOLK,label}=L;
const learn=(slug,name)=>({href:`course/${slug}.html`,name});
const FUME='#d6c3a3',CO='#b58cff',SPARK='#ffe08a',COLDAIR='#9fdcff';

/* ---------- words ---------- */
const shop={
 name:'Fabrication shop',short:'Shop',size:'20,000 ft², 24 ft ceiling, 6 welders',first:'arm',
 big:o=>n0(o.cfm)+' cfm',
 win:'This shop catches its fume, keeps fresh air coming in and stays warm on the coldest night. The welders and the forklift driver can breathe.',
 brief:'A shop that welds stainless steel, with six welding stations, two dock doors and a forklift. The ceiling is 24 ft up. Stainless has chromium in it, and the arc turns some of it into hexavalent chromium. Plain steel makes other harmful fume, such as manganese. The forklift may make carbon monoxide, and warm air floats to the roof while the welders stand in the cold. Reno nights fall to 8°F.',
 controls:d=>[
  {id:'heat',label:'Heating',pick:K.HEAT_LIST},
  {id:'hvls',label:'Big slow ceiling fans (HVLS)',flag:1},
  {id:'exh',label:'Welding exhaust',pick:K.EXH},
  {id:'arm',label:'Suction for each arm',min:300,max:1500,step:100,show:v=>v+' cfm'},
  {id:'mua',label:'Makeup air unit',pick:K.MUA},
  {id:'dock',label:'Dock doors',pick:K.DOCK},
  {id:'fork',label:'Forklift',pick:K.FORK},
  {id:'alarm',label:'Carbon monoxide alarm',flag:1}],
 layers:{
  all:()=>'The roof is off. Pick a layer to see one system at a time, or press a dot to learn what a part does.',
  heat:(o,d)=>o.mode!=='heat'?`It is ${F(o.T)} outside and the shop has no cooling. The sun and the welding warm it, and the hottest air sits at the roof: ${F(o.tCeil)} up there, ${F(o.tFloorNow)} at the floor. Slide the outside temperature down below 60°F to see the heaters work.`:`Warm air rises. The ceiling is ${F(o.tCeil)} and the floor is ${F(o.tFloorNow)}. The roof loses ${n0(o.qRoof/1000)}k Btu/h and the walls ${n0(o.qWall/1000)}k. ${d.hvls?'Big slow fans keep the room mixed.':'Nothing mixes the room, so the roof wastes the warmest air.'}`,
  equip:()=>'Six welding stations with arms. Heaters hang from the roof. Big slow fans turn under it. A makeup air unit and the exhaust fans stand on the roof. A forklift works at the docks.',
  air:(o,d)=>`${n0(o.exh)} cfm leaves ${d.exh==='arms'?'through the arms':d.exh==='general'?'through roof fans':'nowhere on purpose'}. Makeup air brings back ${n0(o.mua)} cfm. ${o.short>0?`The other ${n0(o.short)} cfm squeezes in through the cracks.`:'Slight pressure keeps cold air out of the cracks.'} ${o.coFork>0?'Purple dots are carbon monoxide from the forklift.':'Tan dots are welding fume.'}`,
  water:()=>'A city water line feeds the sink and the eyewash by the welding bay. Nothing in the heating or ventilation uses water.',
  refrig:()=>'Only the small office has cooling, a rooftop unit with a line set to its coil. The shop has none. In July the doors and the big fans do the work. The shop numbers leave the office out.',
  controls:(o,d)=>`A thermostat on a post, 5 ft up, runs the heaters. ${d.mua!=='none'?'The makeup air fan starts with the exhaust fan.':'Nothing links the exhaust to any makeup air.'} ${d.alarm?'A carbon monoxide alarm warns at 35 ppm.':'There is no carbon monoxide alarm.'}`,
  power:()=>'Electricity runs the fans and the controls. A gas line runs along the back wall to each heater and up to the makeup air unit.'},
 now:(o,d)=>[['Exhaust',n0(o.exh)+' cfm'],['Makeup air',n0(o.mua)+' cfm'],['Welder breathes',n2(o.fume)+' µg/m³ Cr(VI)'],['Carbon monoxide',n0(o.co)+' ppm'],['Ceiling and floor',F(o.tCeil)+' and '+F(o.tFloorNow)],['Door air',n0(o.doorCfm)+' cfm'],['Gas',n2(o.therm)+' therms/h'],['Electricity',n2(o.kw)+' kW']],
 parts:{
  arm:{name:(o,d)=>d.exh==='arms'?'Welding extraction arm':d.exh==='general'?'General exhaust fans':'No exhaust',what:(o,d)=>d.exh==='arms'?`A hood on a jointed arm that the welder sets a foot from the arc. At ${n0(d.arm)} cfm it pulls ${n0(o.fpm)} fpm there. OSHA asks for 100. Above 200 fpm it blows the shielding gas off the weld. The fume from stainless holds hexavalent chromium.`:d.exh==='general'?'Fans in the roof pull air out of the whole room. They dilute the fume but the welder still breathes it first. OSHA asks for 2,000 cfm a welder in small or low rooms (under 10,000 ft³ a welder or a 16 ft ceiling). This shop is bigger than that, but 2,000 cfm a welder is still how a general system is sized, and it does not catch hexavalent chromium.':'Nothing takes the fume away. The stainless puts hexavalent chromium in it. It rises in a plume to the ceiling and hangs there.',read:(o,d)=>['Welder breathes',n2(o.fume)+' µg/m³ (limit 5)'],link:learn('airflow','Airflow and static pressure')},
  mua:{name:(o,d)=>({none:'No makeup air',direct:'Direct-fired makeup air unit',indirect:'Indirect-fired makeup air unit'})[d.mua],what:(o,d)=>d.mua==='none'?`Whatever the fans pull out has to come in somewhere. With no unit it squeezes through every crack. That is ${n0(o.short)} cfm cold air at the floor, and a shop pulled below the outside pressure.`:d.mua==='direct'?`The burner is in the air stream, so all the heat goes into the room. About 92% is sensible heat. It adds a little combustion gas (CO under 5 ppm). It brings ${n0(o.mua)} cfm, 110% of the exhaust and not under the ${n0(K.OA_REQ)} cfm that ASHRAE 62.1 asks for.`:`A heat exchanger keeps the flame gases in a flue. It is cleaner but about 80% efficient. It brings ${n0(o.mua)} cfm.`,read:(o,d)=>['Makeup air',n0(o.mua)+' cfm'],link:learn('heating','Heating')},
  heater:{name:(o,d)=>K.HEAT[d.heat].name,what:(o,d)=>d.heat==='unit80'?'A box with a burner and a fan, hung high. It takes air from the room and sends the flue gas up a pipe. If the shop is pulled below outside pressure, flue gas can spill back into the room. Efficiency about 80%.':d.heat==='cond93'?'A second heat exchanger takes the heat out of the flue gas, so it condenses and the efficiency is 93%. It breathes through pipes to outside, so it cannot spill into the room.':'A tube of burning gas with a polished reflector. Heat leaves as infrared, like sunlight, and warms the floor and people before the air. The air can sit about 5°F lower.',read:(o,d)=>['Can make',n0(o.cap/1000)+'k Btu/h'],link:learn('heating','Heating')},
  hvls:{name:(o,d)=>d.hvls?'Big slow fans (HVLS)':'No ceiling fans',what:(o,d)=>d.hvls?'Four fans 18 ft across turn slowly and move a lot of air. They push the warm air at the ceiling down to the floor. A Toronto warehouse saw gas fall 19% and a garden center saw 21%. Each fan draws about 1 kW.':`Warm air rises about 0.5°F for every foot. Over 24 ft that is ${n0(K.H*.5)}°F. The thermostat reads at 5 ft, so the heaters run until the middle is warm, and the roof wastes the hottest air.`,read:(o,d)=>['Ceiling minus floor',n0(o.tCeil-o.tFloorNow)+'°F'],link:learn('heat','Heat')},
  dock:{name:(o,d)=>({plain:'Plain overhead doors',curtain:'Air curtains',fast:'Fast roll-up doors'})[d.dock],what:(o,d)=>`Trucks back to the two dock doors. A door that stays open lets in about 2,200 cfm. This shop leaks ${n0(o.doorCfm)} cfm through them. ${d.dock==='plain'?'A plain door is open for minutes.':d.dock==='curtain'?'A sheet of air blown across the door cuts the leak, and one field test saw 42% less gas.':'A fast door opens and shuts in seconds.'}`,read:(o,d)=>['Door air',n0(o.doorCfm)+' cfm'],link:learn('loads','Heat loads')},
  fork:{name:(o,d)=>d.fork==='propane'?'Propane forklift':'Electric forklift',what:(o,d)=>d.fork==='propane'?'A propane engine burns fuel indoors. Its exhaust can be 40,000 ppm carbon monoxide. At one Iowa plant in 1998, 34 of 75 workers got sick. OSHA allows 50 ppm over 8 hours and NIOSH asks for 35.':'A battery and an electric motor. It makes no exhaust. The battery charges on the wall with a charger that uses power but no air.',read:(o,d)=>['Carbon monoxide',n0(o.co)+' ppm'],link:learn('lab-safety','Shop safety')},
  alarm:{name:(o,d)=>d.alarm?'Carbon monoxide alarm':'No alarm',what:(o,d)=>d.alarm?'A sensor on the wall at breathing height. At 35 ppm it sounds and starts the fans. OSHA allows 50 over 8 hours, in shops and on construction sites. NIOSH asks for 35. Some alarms wait until 70.':'Carbon monoxide has no smell and no color. Without a sensor, the first alarm is a headache.',read:(o,d)=>['In the room',n0(o.co)+' ppm'],link:learn('lab-safety','Shop safety')},
  stat:{name:()=>'Thermostat',what:()=>'It hangs 5 ft from the floor on a post, where people stand. It sees the air there, not at the ceiling. In a tall shop with no mixing, the ceiling can be 12°F warmer and the thermostat does not know.',read:(o)=>['Shop air at 5 ft',F(o.tSet)],link:learn('heating','Heating')},
  rtu:{name:()=>'Office rooftop unit',what:()=>'A small cooling and heating unit for the office. A refrigerant line set runs down to its coil. The shop has no air conditioning, so this is the only refrigerant in the building. It is not counted in the shop numbers.',read:()=>['Office','3 tons'],link:learn('cycle','The refrigeration cycle')},
  sink:{name:()=>'Sink and eyewash',what:()=>'City water for hand washing and an eyewash station by the welding bay. Nothing in the shop\u2019s heating or ventilation uses water. OSHA asks for one where acid or another corrosive can reach the eyes, such as battery acid.',read:()=>['Used for','People, not HVAC'],link:learn('lab-safety','Shop safety')},
  panel:{name:()=>'Electric panel',what:()=>'Breakers for the ceiling fans, the exhaust and makeup fans and the controls. The heaters burn gas, so the welding machines are the big electric load and are not counted here.',read:(o)=>['HVAC electricity',n2(o.kw)+' kW'],link:learn('electricity','Electricity')}}
};

/* ---------- service calls ---------- */
const CALLS={design:M.GOOD_shop,list:[
 {id:'mua',T:10,say:'“The doors slam, the floor is freezing and the heaters never shut off.”',part:'mua',layer:'air',
  rows:[['Exhaust arms','4,200 cfm','4,200 cfm'],['Makeup air fan','4,620 cfm','0 cfm'],['Makeup air burner','Lit','Flame fault'],['Cracks in the walls','Air out','Air pouring in']],
  pick:['The exhaust fan is too big','The makeup air unit has locked out','The thermostat is bad','The doors are the wrong size'],right:1,
  why:'The arms still pull 4,200 cfm and the makeup unit shows a flame fault, so it shut down. Nothing brings the air back, so it pours in through the cracks at the floor. The heaters cannot keep up. Shut off the gas and the power and let it cool. Check the flame sensor, the gas supply and the exhaust interlock. Reset the unit once, after you know why it stopped.',fx:o=>({...o,mua:0,short:o.exh,dp:(o.exh/65081)**2,heatMua:0,on:2})},
 {id:'co',T:20,say:'“The CO alarm goes off every afternoon and the forklift driver has a headache.”',part:'fork',layer:'air',
  rows:[['Forklift','Electric','Propane rental'],['CO at the alarm','4 ppm','85 ppm'],['Makeup air','4,620 cfm','4,620 cfm'],['Dock doors','Fast','Fast']],
  pick:['The makeup unit has failed','The rental forklift runs on propane','The alarm is out of calibration','The heaters are spilling'],right:1,
  why:'The makeup air and the doors are normal, so the room has enough fresh air. The only thing that changed is the forklift. A rental propane engine puts out a lot of carbon monoxide, and 85 ppm is over the OSHA limit of 50. Get everyone out into fresh air first and call 911, because the driver already has a headache. Nobody runs that forklift inside again. Send the rental back for an electric one.',fx:o=>({...o,rental:1,co:85,coFork:81,on:3})},
 {id:'fan',T:15,say:'“The thermostat says 65°F but my feet are freezing, and it is hot at the roof.”',part:'hvls',layer:'heat',
  rows:[['Ceiling fans','On, slow','Stopped'],['Air at the floor','64°F','61°F'],['Air at the ceiling','67°F','73°F'],['Fan drive display','Running','Fault F07']],
  pick:['The thermostat is wrong','The fan drives have faulted and stopped','The heaters are undersized','The makeup air is too cold'],right:1,
  why:'The thermostat is right, the air at 5 ft is 65°F. The fans have stopped, and a drive fault code is on the display, so the warm air has gone back to the roof. The floor is 12°F colder than the ceiling. Read the drive fault first. Then lock out the power and prove it dead before you check the breaker and the cable.',fx:o=>({...o,fanOff:1,slope:.5,tHold:63,tCeil:72.5,tFloorNow:60.5,on:4})}]};

/* ---------- the drawing ---------- */
const W=200,D=100,H=24,LIFT=30;
const DOORS=[-62,-22],DW=12,DH=14;        // dock door centres, width, height
const SX=[-70,-38,-6],SZ=[8,34],ST=SX.flatMap(x=>SZ.map(z=>[x,z]));   // the six welding stations
const HX=[-85,-55,-25,5,35,65],HZ=44;      // unit heaters along the back wall
const FANS=[[-52,-24],[-52,24],[52,-24],[52,24]];   // big slow fans
const TRUNK_Z=21,TRUNK_Y=17.5,RISER=[14,21];    // the exhaust header over the stations and the riser to the roof fan
const MUA=[68,8],FK=[-42,-34];             // makeup air unit (roof) and the forklift
const SHIRT=['#f4f7f9','#59c3e8','#ff9d6b','#f2c84b','#7fd08b','#d987b8','#6f8fe0','#ef6f5e'].map(c=>new T.Color(c));
const crowd=(g,list)=>{const o=many(g,FOLK,mat('people','#ffffff',{move:'folk',emissive:'#ff9a5c',emissiveIntensity:.06,roughness:.75}),list);list.forEach((p,i)=>o.setColorAt(i,SHIRT[p.col!==undefined?p.col:i%SHIRT.length]));return o};
const BOXG=()=>geo('BoxGeometry',1,1,1);
// Temperature colors, from a cold floor to a hot roof.
const RAMP=[[40,'#2f5bff'],[55,'#2f95e0'],[62,'#35c4c0'],[68,'#e6d84a'],[74,'#ff8a3c'],[84,'#e8452c'],[105,'#8e1a18']].map(([t,c])=>[t,new T.Color(c)]);
const warm=t=>{let i=1;while(i<RAMP.length-1&&t>RAMP[i][0])i++;const a=RAMP[i-1],b=RAMP[i];return'#'+a[1].clone().lerp(b[1],clamp((t-a[0])/(b[0]-a[0]),0,1)).getHexString()};

function shopBuild(b){
 const s=b.fixed,q=kit(s,'shell'),pave=mat('town','#1d2f3b',{roughness:.95}),paveL=mat('town','#222f38',{roughness:.95});
 // Slab, floor zones and the lot. The drive from the road arrives at the middle of the front (-z).
 q.box(0,-1,0,W+2,1,D+2,C.slab,.3);q.box(0,0,0,W,.05,D,'#34464f');q.box(-38,.06,21,86,.02,48,'#3f4f58');
 q.box(-38,.1,-6,86,.02,.5,'#e0b92f');q.box(-81,.1,22,.5,.02,56,'#e0b92f');q.box(5,.1,22,.5,.02,56,'#e0b92f');   // the yellow line around the welding bay
 const lot=kit(s,'town');lot.box(0,-1.31,-62,W+24,.34,22,pave);for(const [x0,x1] of [[-112,-6],[6,112]])lot.box((x0+x1)/2,-1.31,-76,x1-x0,.34,6,paveL);
 for(let i=0;i<=5;i++)lot.box(52+i*9.2,-.96,-62,.35,.06,13,'#8fa5b1');
 SystemFX.parked(s,[57,66,75,84,93].map((x,i)=>[x,-62+(i%2?-.4:.5),1]));
 trees(s,[[-108,-1,-64,1,.85,.95,.85],[-110,-1,-20,3,.9,1,.9],[-110,-1,30,5,.85,.95,.85],[108,-1,20,2,.9,1,.9]]);
 // Steel frame columns along the far walls, and the racks and machines.
 const col=(x,z)=>q.box(x,0,z,1.3,H,1.3,'#5f7380',.15);
 for(const x of [-80,-40,0,40,80])col(x,48.6);for(const z of [-30,0,30])col(-98.6,z);
 const racks=[],ps1=[],ps2=[];
 for(const z of [-32,-12,8,28]){for(const l of [0,1,2])racks.push([-94,l*4.2+.9,z,0,6,.3,16]);for(const z2 of [-7.6,7.6])for(let l=0;l<3;l++)racks.push([-94,l*4.2+2,z+z2,0,.35,.35,.35]);
  for(let l=0;l<3;l++)for(let k=0;k<3;k++)ps1.push([-94+(k-1)*1.4,l*4.2+1.55,z+(l%2?-1:1)*2,0,1,.9,12])}
 for(const z of [-32,-12,8,28])for(const x of [-97,-91])for(const l of [0,1,2])q.box(x,l*4.2+.9,z,.3,.3,16,'#e08a3a',.2);
 for(const z of [-32,-12,8,28])for(const x of [-97,-91])for(const dz of [-8,8])q.box(x,0,z+dz,.35,12,.35,'#5f7d8c');
 for(const z of [-32,-12,8,28])for(let l=0;l<3;l++){q.box(-94,l*4.2+1.2,z,5.4,.9,14,'#8e99a1',.15);q.box(-94,l*4.2+2.1,z-1,4.6,.6,10,'#6f7b83')}
 // Machines: a press brake, a shear and a band saw.
 q.box(30,0,38,14,7,5,'#c9892f',.3);q.box(30,2.8,35.2,12,.6,1.4,'#5f6d75');q.box(30,7,38,12,1.2,4,'#9aa9b2');
 q.box(58,0,36,10,4.5,4,'#6f8794',.3);q.box(58,4.5,36,9,2,3,'#9aa9b2');q.box(84,0,32,5,6,5,'#8a5b9a',.3);q.box(84,6,32,2,2.5,2,'#b9c8d1');
 // Pallets and steel near the docks.
 for(const [x,z,w] of [[-62,-30,6],[-12,-32,5],[-28,-14,6],[-52,-10,5]]){q.box(x,0,z,w,.6,5,'#b08a5a');q.box(x,.6,z,w-.4,2.4,4.6,'#7d8890',.25);for(let i=0;i<4;i++)q.box(x,.8+i*.6,z,w-.2,.12,4.8,'#4c5860')}
 // Welding stations: a steel table, curtains around three sides, and a welder.
 const cur=mat('shell','#e8a13a',{opacity:.4,emissive:'#b86a10',emissiveIntensity:.45,roughness:.5,depthWrite:false}),tbl='#4c5860';
 for(const [x,z] of ST){
  q.box(x,0,z,7,3,3.4,tbl,.3);q.box(x,3,z,7.4,.25,3.8,'#7d8d98');for(const dx of [-3,3])for(const dz of [-1.3,1.3])q.box(x+dx,.1,z+dz,.3,2.9,.3,'#2d3a42');
  const back=z<21?1:-1;q.box(x,0,z+back*3,9,7.5,.15,cur,.4);q.box(x-4.6,0,z+back*1.1,.15,7.5,4.5,cur,.4);q.box(x+4.6,0,z+back*1.1,.15,7.5,4.5,cur,.4);
  q.box(x+4.6+.5,0,z-back*2.6,1.3,2.8,1.3,'#c9453a',.3);   // welding machine (power source)
 }
 crowd(s,ST.map(([x,z],i)=>[x+(i%2?1:-1)*1.2,1.9,z+(z<21?-3:3),z<21?0:PI,1.2,1.2,1.2]).map((p,i)=>Object.assign(p,{col:i%2?3:2})));
 crowd(s,[[-82,1.9,-40,.5,1.2,1.2,1.2],[24,1.9,-24,2,1.2,1.2,1.2]].map((p,i)=>Object.assign(p,{col:5+i})));
 // Dock doors: frames, levelers, bumpers and trucks backed to the doors. The door panels are drawn with the design.
 for(const x of DOORS){q.box(x,0,-50.2,DW+2,DH+1.2,.9,'#52707e',.25);q.box(x,.35,-49.3,DW-1,.5,3,'#52707e',.3);q.box(x,0,-51.6,DW+1,.3,1.6,'#2b3d48')}
 const tk=kit(s,'shell'),box=mat('shell','#e6eef2',{roughness:.5,metalness:.2});
 for(const x of DOORS){
  tk.box(x,1.7,-60.5,8.4,9.3,17,box,.2);tk.box(x,1.7,-72,8,7.2,6.2,x<-40?'#c9524a':'#3f7fb0',.2);tk.box(x,7.6,-74,7.6,.2,2.2,'#7fa6b8');
  for(const dz of [-56,-63,-70])for(const q2 of [-1,1]){tk.rod(x+q2*4.3,.95,dz,1.45,.9,'#1d2830');tk.rod(x+q2*4.3,.95,dz,.6,.95,'#7c8c96')}
  tk.box(x,1.1,-52,9.6,9.2,1.4,'#1b262e',.2);   // the shelter around the door
 }
 // The office: a small low room in the corner. Desks, a table and a window wall.
 const wl=(x0,x1,z0,z1)=>q.box((x0+x1)/2,0,(z0+z1)/2,Math.max(.5,x1-x0),4.2,Math.max(.5,z1-z0),C.wallIn,.2);
 q.box(79,.05,-38,38,.05,22,'#4a3d3a');wl(60,98,-27.6,-27.6);wl(60,60,-49,-27.6);wl(98,98,-49,-27.6);
 for(const [x,z,w,d] of [[70,-34,6,2.6],[84,-34,6,2.6],[78,-44,4,6]])q.box(x,0,z,w,2.6,d,C.wood,.3);
 crowd(s,[[70,1.9,-37,PI,1.2,1.2,1.2],[84,1.9,-37,PI,1.2,1.2,1.2]].map((p,i)=>Object.assign(p,{col:4+i})));
 q.box(79,0,-50.6,10,9,.5,'#2b3d48',.3);q.box(79,5,-51,8,2,.2,glow('shell','#cfeaf7','#7fd6ff',1.1));   // the front door and a sign over it
 label(s,'shell','Welding bay',-38,9,21,.7,'#ffd08a');label(s,'shell','Dock',-42,16,-46,.6,'#9fd0e8');label(s,'shell','Office',79,7,-38,.55,'#9fd0e8');label(s,'shell','Racks',-94,14,-12,.5,'#9fd0e8');
 shell(b,b.root,{w:W,d:D,h:H,win:[{side:0,at:[-86,-5,30,56],w:10,sill:15,head:21},{side:1,at:[-30,0,30],w:12,sill:15,head:21},{side:2,at:[-85,-45,-5,35,75],w:14,sill:15,head:21},{side:3,at:[-30,0,30],w:12,sill:15,head:21}]});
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
  const e=kit(v,'equip'),a=kit(v,'air'),w=kit(v,'water'),rf=kit(v,'refrig'),ct=kit(v,'controls'),p=kit(v,'power'),h=kit(v,'heat'),sh=kit(v,'shell'),sup=SUP(),fl2=()=>b.o||o;
  const rise=(x,z,shape,m,from,to)=>{const g=new T.Group();g.add(new T.Mesh(shape,m));g.position.set(x,0,z);g.userData={from,to};b.rise.add(g)};
  const pipeUp=(x,z,r,m,from,to)=>rise(x,z,geo('CylinderGeometry',r,r,1,10),m,from,to);
  const arms=d.exh==='arms',gen=d.exh==='general',heating=o.mode==='heat',prop=d.fork==='propane'||!!o.rental,tube=d.heat==='tube';
  const hot=mat('equip','#3a2a24',{emissive:'#ff6a2a',emissiveIntensity:heating?2.2:.08}),fire=glow('equip','#3a2a24','#ff6a2a',heating?2.2:.08);
  // ---- stratification: eight slabs, colored by the air temperature at their height. Only for the heat layer: in the whole picture they laid one red sheet over the floor. ----
  for(let i=0;i<8;i++){const t=o.tHold+o.slope*(i*3+1.5-K.ZSET),c=warm(t),m=mat('heat',c,{opacity:.085,emissive:c,emissiveIntensity:.34,depthWrite:false});if(!m.userData.only){m.userData.only='heat';m.opacity=0;m.visible=false}h.box(0,i*3,0,W-3,3,D-3,m)}
  // ---- dock doors ----
  for(const x of DOORS){
   if(d.dock==='fast'){sh.box(x,0,-49.4,DW,DH-3,.3,mat('shell','#5fa7c9',{opacity:.55,emissive:'#2a6f8f',emissiveIntensity:.5,depthWrite:false}),.3);for(const dx of [-DW/2-.4,DW/2+.4])sh.box(x+dx,0,-49.3,.8,DH,.9,'#e6b82a',.3);sh.box(x,DH-2,-49.3,DW+1.6,2,.9,'#e6b82a',.3)}
   else{for(let i=0;i<3;i++)sh.box(x,DH-1.3-i*1.15,-49.4,DW,1.05,.3,'#c3ced5',.3);}
   if(d.dock==='curtain'){a.box(x,DH+.2,-48.6,DW+.6,1.3,1.4,'#3d6b82',.4);a.box(x,DH+.5,-47.8,DW,.5,.15,glow('air','#cfeaf7','#7fd6ff',1.2))}
  }
  // ---- the forklift, its fuel, and the charger ----
  const fx=FK[0],fz=FK[1],fk=kit(v,'equip');
  fk.box(fx,.9,fz,3.4,2.4,5.6,'#e5a42c',.3);fk.box(fx,3.3,fz-1,3,.2,3,'#3b4a53');for(const dx of [-1.4,1.4])fk.box(fx+dx,3.3,fz-2.4,.2,3.6,.2,'#3b4a53');fk.box(fx,3.3,fz+1.6,3.4,1.4,1.4,prop?'#9aa9b2':'#3f7fb0',.3);
  fk.box(fx,.9,fz-3.4,.3,8,.3,'#3b4a53');fk.box(fx+.5,.2,fz-5.2,.5,.4,3.4,'#3b4a53');fk.box(fx-.5,.2,fz-5.2,.5,.4,3.4,'#3b4a53');
  if(prop)fk.rod(fx,3.6,fz+2.8,.8,3,'#c9d3d9','x');else fk.box(fx,.9,fz+1.8,3,1.9,2.2,'#3a8f6a',.3);
  for(const dx of [-1.7,1.7])for(const dz of [-1.6,1.9]){fk.rod(fx+dx,.95,fz+dz,.95,.8,'#1d2830','x');}
  crowd(v,[[fx,2.1,fz-.6,PI,1.1,1.1,1.1]].map(q2=>Object.assign(q2,{col:1})));
  if(!prop){e.box(-98.6,0,-44,2,4.6,3.6,'#9aa9b2',.4);e.box(-97.5,1.6,-44,.2,1.2,2.2,glow('power',C.pow,C.pow,1.1))}
  // CO from the forklift: a haze over the floor and a thread of dots from the tailpipe
  const kco=clamp(o.co/90,0,1);
  if(prop)a.box(fx-4,0,fz+2,34,9,26,mat('air',CO,{opacity:.05+kco*.2,emissive:CO,emissiveIntensity:.4+kco*.6,depthWrite:false}));
  // ---- welding stations: arc, spark and fume ----
  const arc=glow('equip','#fff7e0','#9fd0ff',3.4);
  for(const [x,z] of ST){
   e.box(x,3.25,z,.9,.35,.9,arc);e.box(x,3.5,z,.4,.4,.4,glow('equip','#ffffff','#ffffff',4));
   b.flow('equip',[[x,3.6,z],[x,6.4,z]],{c:SPARK,n:7,size:.28,spread:[1.6,.4,1.6],v:()=>6});
  }
  // ---- welding exhaust ----
  const fan=(g,x,z,y,r,scale=6000)=>{E.fan(b,g,x,y,z,r,5,3);const sp=b.spin.at(-1);Object.defineProperty(sp,'rate',{get:()=>clamp(fl2().exh/scale,.2,1.3)*(fl2().exh>0?4.5:0)})};
  const tk=kit(tp,'equip'),fv=()=>clamp(fl2().fpm/110,.25,2.2)*7,duct=mat('air','#b7c3cb',{opacity:.55,roughness:.4,metalness:.3,depthWrite:false});
  if(arms){
   a.duct([[-76,TRUNK_Y,TRUNK_Z],[RISER[0],TRUNK_Y,TRUNK_Z]],1.9,1.9,duct);
   rise(RISER[0],RISER[1],geo('BoxGeometry',2.6,1,2.6),duct,TRUNK_Y,rt(1.2));
   for(const [x,z] of ST){
    const arm=[[x,TRUNK_Y-.9,TRUNK_Z],[x,13,TRUNK_Z+(z-TRUNK_Z)*.35],[x,8,z+(TRUNK_Z-z)*.12],[x,5.5,z]];
    e.pipe(arm,.5,'#b9c8d1',1.4);e.cyl(x,4.3,z,1.7,1.2,'#c7cfd4',.55);e.ring(x,4.3,z,1.7,.08,'#e6b82a');
    b.flow('air',[[x,3.7,z],[x,4.9,z]],{c:FUME,n:4,size:.4,spread:[.4,.1,.4],v:fv});
    b.flow('air',[...arm].reverse(),{c:FUME,n:8,size:.4,pipe:.5,bend:1.3,v:fv});
   }
   b.flow('air',()=>[[-76,TRUNK_Y,TRUNK_Z],[RISER[0],TRUNK_Y,TRUNK_Z],[RISER[0],roofY()+2,TRUNK_Z]],{c:FUME,n:26,size:.55,pipe:.8,bend:3,v:fv});
   tk.box(RISER[0],.7,RISER[1],5,1,5,C.mid);tk.cyl(RISER[0],1.7,RISER[1],2.1,2.2,'#9fb4c0');fan(tp,RISER[0],RISER[1],3.95,2);
   b.flow('air',()=>[[RISER[0],roofY()+4.2,RISER[1]],[RISER[0],roofY()+14,RISER[1]]],{c:FUME,n:8,size:.8,spread:[.8,.4,.8],v:()=>clamp(fl2().exh/5000,.2,1.5)*7});
  }
  // the fume the arms miss, or all of it
  for(const [x,z] of ST){
   if(arms)b.flow('air',[[x,3.7,z],[x+.5,10,z],[x,19,z]],{c:FUME,n:3,size:.4,spread:[1.3,1,1.3],v:()=>2.5});
   else b.flow('air',[[x,3.7,z],[x+.8,12,z],[x-.6,21,z]],{c:FUME,n:9,size:.5,spread:[1.8,1.2,1.8],v:()=>3});
  }
  if(gen)for(const [x,z] of ST){tk.box(x,.7,z,3.6,.8,3.6,C.mid);tk.cyl(x,1.5,z,1.5,1.1,'#9fb4c0');fan(tp,x,z,3.1,1.3,12000);b.flow('air',()=>[[x,21,z],[x,roofY()+4,z],[x,roofY()+11,z]],{c:FUME,n:5,size:.7,spread:[.8,.4,.8],v:()=>clamp(fl2().exh/12000,.2,1.2)*6})}
  // ---- unit heaters, tubes and their vents ----
  const vent=d.heat==='unit80'?mat('equip','#2b3135',{roughness:.7}):mat('equip','#e9edf0',{roughness:.5});
  if(!tube){
   HX.forEach(x=>{
    e.box(x,17.2,HZ-1.5,5.4,2.8,3.2,'#8ea5b1',.4);e.box(x,17.5,HZ-3.17,4.2,2.2,.1,GRILLE,.3);e.box(x-2.2,17.6,HZ-3.2,.9,.9,.1,fire);
    if(d.heat==='unit80')pipeUp(x+1.8,HZ-1.5,.5,vent,20,rt(1.2));else for(const dx of [1,2.6])pipeUp(x+dx,HZ-1.5,.25,vent,20,rt(1.2));
    pipeUp(x-2,HZ-1.5,.15,mat('equip','#6a7f8a'),20,rt(0));
    b.flow('air',[[x,16.4,HZ-3.6],[x,12,HZ-9],[x,7,HZ-15],[x,2,HZ-20]],{c:HEATED,n:9,size:.8,wide:1.4,v:()=>fl2().mode==='heat'?clamp(fl2().got/260000,.15,1.4)*6:.4});
    if(d.heat==='unit80'){
     if(o.coSpill>0)b.flow('air',[[x+1.8,19.5,HZ-1.5],[x+2.2,17,HZ-4],[x+2.6,13,HZ-6]],{c:CO,n:6,size:.5,spread:[.5,.5,.5],v:()=>3.5});
     else b.flow('air',()=>[[x+1.8,20,HZ-1.5],[x+1.8,roofY()+4,HZ-1.5]],{c:'#a7a7b2',n:5,size:.45,pipe:.5,bend:1,v:()=>3.5})
    }
   });
  }else{
   for(const [xc,zc] of [[-48,-32],[-48,0],[-48,32],[48,-32],[48,0],[48,32]]){
    e.rod(xc,18.4,zc,.5,64,'#2f3a40','x');e.box(xc,19.4,zc,64,.2,3.6,'#8fa0ab',.3);e.box(xc-33.2,17.6,zc,2.4,2.2,2.4,'#6f7d86',.4);e.box(xc,18,zc,63.6,.15,.7,hot);
    pipeUp(xc-33.2,zc,.3,vent,19.8,rt(1.2));pipeUp(xc+31,zc,.3,vent,19.5,rt(1.2));
    b.flow('air',[[xc-20,17.6,zc],[xc-20,12,zc],[xc-20,3,zc]],{c:'#ffb36b',n:4,size:.5,spread:[16,.4,2.4],v:()=>fl2().mode==='heat'?4:.4});
   }
  }
  // gas line along the back wall, and a drop to every heater
  const gas='#ffb347',gl=[[-103,.5,40],[-103,21.5,40],[-96,21.5,47.5],[76,21.5,47.5],[76,21.5,12]];
  p.pipe(gl,.5,gas,1.6);
  if(!tube)for(const x of HX)p.pipe([[x,21.5,47.5],[x,18.8,46]],.3,gas,.5);
  p.pipe([[76,21.5,12],[76,21.5,MUA[1]+4]],.3,gas,1);if(d.mua!=='none')pipeUp(76,MUA[1]+4,.3,mat('power',gas),21.5,rt(1.6));
  b.flow('power',gl,{c:'#ffd7a0',n:30,pipe:.5,bend:1.6,v:()=>clamp((fl2().therm||.1)/6,.15,1.5)*8});
  // ---- makeup air unit on the roof, the duct to the ceiling and its nozzles ----
  const mx=MUA[0],mz=MUA[1];
  if(d.mua!=='none'){
   const dir=d.mua==='direct';
   tk.box(mx,.7,mz,16,.8,8,C.mid);tk.box(mx,1.5,mz,16,5,7,'#8ea5b1',.5);tk.box(mx+8.2,2,mz,1.6,4,6,'#6a828f',.4);for(let i=0;i<6;i++)tk.box(mx+9.04,2.5+i*.55,mz,.08,.2,5.6,'#2b3d48');
   tk.box(mx-3,2.3,mz-3.55,5,2.4,.1,glow('equip','#3a2a24','#ff6a2a',o.mua>0&&heating?2.4:.06));
   if(!dir){tk.cyl(mx-6,6.5,mz+1.5,.6,3.2,'#6a7f8a');tk.cyl(mx-6,9.7,mz+1.5,.9,.4,'#8aa0ab')}
   rise(mx,mz,geo('BoxGeometry',3.4,1,3.4),sup,21.5,rt(1.2));
   a.duct([[mx,21.5,mz],[-20,21.5,mz]],3,2,sup);
   for(const x of [45,15,-15]){a.box(x,19,mz,3.2,2.4,3.2,GRILLE,.4);a.box(x,18.9,mz,2.2,.3,2.2,'#8ea0b5');
    b.flow('air',[[x,18.6,mz],[x,12,mz+(x>20?5:-5)],[x,6,mz+(x>20?8:-8)]],{c:HEATED,n:9,size:.8,wide:1.3,v:()=>fl2().mua>0?clamp(fl2().mua/4600,.2,1.6)*6:0})}
   b.flow('air',()=>[[mx+11,roofY()+4.5,mz],[mx+9.4,roofY()+3.4,mz]],{c:COLDAIR,n:8,size:.7,spread:[.3,1.6,3],v:()=>fl2().mua>0?clamp(fl2().mua/4600,.2,1.6)*6:0});
   b.flow('air',()=>[[mx,roofY()+3,mz],[mx,21.5,mz],[mx-24,21.5,mz]],{c:HEATED,n:20,size:.7,pipe:1.2,bend:3,v:()=>fl2().mua>0?clamp(fl2().mua/4600,.2,1.6)*7:0});
   if(!dir)b.flow('air',()=>[[mx-6,roofY()+8,mz+1.5],[mx-6,roofY()+13,mz+1.5]],{c:'#a7a7b2',n:5,size:.7,spread:[.4,.4,.4],v:()=>4});
  }
  // ---- big slow fans ----
  const hv=mat('equip','#6a7f8a');
  for(const [x,z] of FANS){
   pipeUp(x,z,.28,hv,20.3,rt(0));
   E.fan(b,v,x,20.3,z,9,6,1);Object.defineProperty(b.spin.at(-1),'rate',{get:()=>d.hvls&&!fl2().fanOff?1.1:0});e.cyl(x,20.2,z,.9,.7,'#6a7f8a');
   if(d.hvls){const f=r2=>[[x,19,z],[x,10,z],[x+r2[0]*8,2,z+r2[1]*8],[x+r2[0]*22,3,z+r2[1]*22],[x+r2[0]*28,12,z+r2[1]*28],[x+r2[0]*16,19,z+r2[1]*16],[x,19,z]];
    for(const r2 of [[1,0],[-1,0],[0,1],[0,-1]])b.flow('air',()=>fl2().fanOff?[[x,19,z],[x,19.1,z]]:f(r2),{c:'#cfe6ee',n:9,size:.6,bend:4,v:()=>5})}
   else{b.flow('air',[[x-6,19.4,z],[x+6,19.4,z]],{c:HEATED,n:3,size:.35,spread:[6,.3,6],v:()=>.6})}
  }
  // ---- cold air that leaks in, or warm air that leaks out ----
  const inn=o.short>0,sl=()=>inn?clamp(fl2().short/5000,.2,1.5)*6:2,nl=inn?Math.min(9,Math.round(3+o.short/900)):2;
  for(const pts of [[[-60,5,57],[-60,5,50],[-60,4,43]],[[20,5,57],[20,5,50],[20,4,43]],[[75,5,57],[75,5,50],[75,4,43]],[[-107,5,-20],[-100,5,-20],[-93,4,-20]],[[-107,5,24],[-100,5,24],[-93,4,24]]])
   b.flow('air',inn?pts:[...pts].reverse(),{c:inn?COLDAIR:HEATED,n:nl,size:.55,wide:.4,v:sl});
  // ---- air through the dock doors ----
  for(const x of DOORS){const n=Math.round(clamp(o.doorCfm/2200*9,1,9));
   b.flow('air',[[x,1.2,-58],[x,1,-48],[x,1.4,-38]],{c:COLDAIR,n,size:.65,wide:.9,v:()=>clamp(fl2().doorCfm/2200,.1,1.2)*5});
   b.flow('air',[[x,11,-40],[x,11,-48],[x,10,-57]],{c:HEATED,n:Math.max(1,Math.round(n*.6)),size:.65,wide:.6,v:()=>clamp(fl2().doorCfm/2200,.1,1.2)*4});
   if(d.dock==='curtain')b.flow('air',[[x,DH,-48],[x,8,-48],[x,1.4,-47.2]],{c:'#7fd6ff',n:8,size:.5,wide:.5,v:()=>9})}
  // ---- CO ----
  if(prop){
   const n=Math.round(clamp(6+o.co/5,6,30));
   b.flow('air',[[fx,3.2,fz+3.6],[fx+3,8,fz+5],[fx+8,15,fz+3],[fx+10,21,fz]],{c:CO,n,size:1,spread:[2,.8,2],v:()=>3.5});
   b.flow('air',[[fx,2,fz+4],[fx-18,3,fz+3],[-62,3,-45]],{c:CO,n:Math.round(n/2),size:.85,spread:[1.4,1.4,1.4],v:()=>2.4});
  }
  // ---- the office: a rooftop unit, a coil in the ceiling and a line set ----
  const ox=82,oz=-36;
  tk.box(ox,.7,oz,9,.8,6,C.mid);tk.box(ox,1.5,oz,9,3.4,5.4,'#8ea5b1',.5);tk.box(ox+4.6,1.9,oz,.2,2.6,4.8,'#6a828f');E.fan(b,tp,ox,5,oz,1.4,5,3);Object.defineProperty(b.spin.at(-1),'rate',{get:()=>fl2().mode==='cool'?3:.4});
  rise(ox-4.6,oz-3,geo('CylinderGeometry',.3,.3,1,10),mat('refrig',C.suck),9.4,rt(1));rise(ox-5.4,oz-3,geo('CylinderGeometry',.15,.15,1,10),mat('refrig',C.liq),9.4,rt(1));
  rf.box(ox-5,9,oz-3,8,1.4,2.4,'#9fb4c0',.4);a.box(ox-9,8.5,oz-3,3,.4,3,GRILLE,.4);
  b.flow('refrig',()=>[[ox-4.6,9.6,oz-3],[ox-4.6,roofY()+1,oz-3]],{c:C.suck,n:6,pipe:.3,bend:.5,v:()=>fl2().mode==='cool'?6:1});b.flow('refrig',()=>[[ox-5.4,roofY()+1,oz-3],[ox-5.4,9.6,oz-3]],{c:C.liq,n:6,pipe:.15,bend:.5,v:()=>fl2().mode==='cool'?6:1});
  // ---- water: a sink and an eyewash by the welding bay ----
  w.box(-100,0,36,1,3,2.4,'#b9c8d1',.3);w.box(-100.4,2.2,32,.8,1.2,.8,'#4a8fb0',.3);
  w.pipe([[-103,-1,40],[-103,2.5,40],[-100.5,2.5,36],[-100.5,2.5,32]],.22,C.chs,.5);b.flow('water',[[-103,-1,40],[-103,2.5,40],[-100.5,2.5,36],[-100.5,2.5,32]],{c:'#7cc4ff',n:6,pipe:.22,bend:.5,v:()=>2});
  // ---- controls: the thermostat post, the CO alarm, the link between the fans, and wires to every heater ----
  const post=[-3,12];ct.box(post[0],0,post[1],.6,5.6,.6,'#5f7380');ct.box(post[0]+.4,5,post[1],.3,.8,.7,SIG(),.3);
  e.box(-62,0,-48.2,.8,5.2,.8,'#5f7380');ct.box(-62,5,-48.2,1.5,1.2,.4,d.alarm?SIG():'#7a8b94',.3);
  ct.pipe([[post[0],5.4,post[1]],[post[0],22.6,post[1]],[post[0],22.6,HZ-6],[HX[0],22.6,HZ-6]],.08,C.sig,.5);
  if(d.alarm)ct.pipe([[-62,6.2,-48.2],[-62,22.6,-48.2],[-62,22.6,-40]],.08,C.sig,.5);
  if(d.mua!=='none')ct.pipe([[RISER[0]+2,22.8,RISER[1]],[mx-2,22.8,mz]],.08,C.sig,.5);
  b.flow('controls',[[post[0],5.4,post[1]],[post[0],22.6,post[1]],[post[0],22.6,HZ-6],[HX[0],22.6,HZ-6]],{c:C.sig,n:10,pipe:.08,bend:.5,v:()=>14});
  if(d.mua!=='none'&&arms)b.flow('controls',[[RISER[0]+2,22.8,RISER[1]],[mx-2,22.8,mz]],{c:C.sig,n:6,pipe:.08,bend:.5,v:()=>14});
  // ---- power: the panel, and wires to the big fans ----
  p.box(-99.4,0,-6,1.4,6.2,5,'#9aa9b2',.5);p.box(-98.6,1.6,-6,.1,.8,2.6,glow('power',C.pow,C.pow,1.1));
  const pw=[[-98.6,5,-6],[-98.6,22.6,-6],[-52,22.6,-6],[-52,22.6,24]],pw2=[[-52,22.6,-6],[52,22.6,-6],[52,22.6,24]];
  p.pipe(pw,.3,C.pow,.9);p.pipe(pw2,.3,C.pow,.9);p.pipe([[-52,22.6,-6],[-52,22.6,-24]],.3,C.pow,.9);p.pipe([[52,22.6,-6],[52,22.6,-24]],.3,C.pow,.9);
  b.flow('power',pw,{c:PALE,n:16,pipe:.3,bend:.9,v:()=>16});b.flow('power',pw2,{c:PALE,n:14,pipe:.3,bend:.9,v:()=>16});
  // ---- heat arrows: loss through the roof, walls and doors ----
  const tot=o.qRoof+o.qWall+o.heatDoor+Math.abs(o.qFloor)+1,ar=(q2,k)=>clamp(Math.sqrt(Math.abs(q2)/tot)*k,1.4,6),sg=o.qRoof<0?-1:1;
  for(const x of [-60,0,60])for(const z of [-24,24])b.arrow([x,()=>roofY()+(sg<0?7:1),z],[0,sg,0],ar(o.qRoof/6,14),true,'#ff6b3d');
  for(const z of [-20,20])b.arrow([sg<0?-109:-103,10,z],[-sg,0,0],ar(o.qWall/4,13),true,'#ff9a4d');
  for(const x of DOORS)b.arrow([x,6,sg<0?-62:-55],[0,0,-sg],ar(o.heatDoor/2,14),true,'#ff9a4d');
  bake(v);
 };
 b.o=null;
 b.pins=[['arm',()=>[-38,7,21],'equip air'],['hvls',()=>[-52,21.5,24],'equip air heat'],['heater',()=>[HX[3],21,HZ-1.5],'equip heat power'],['mua',()=>[MUA[0],H+b.open*LIFT+8,MUA[1]],'equip air power'],
  ['dock',()=>[DOORS[1]+11,10,-50.4],'equip air'],['fork',()=>[FK[0],9,FK[1]],'equip air'],['alarm',()=>[-62,8,-48.2],'controls'],['stat',()=>[-3,7.6,12],'controls'],
  ['rtu',()=>[82,H+b.open*LIFT+7,-36],'equip refrig'],['panel',()=>[-99.4,8,-6],'power'],['sink',()=>[-100,5.5,34],'water']]
}
X.B.shop=shop;X.CALLS.shop=CALLS;X.ROWS.shop=['Welding, a forklift and a cold tall room','Fume, heat and fresh air carried by moving air','A dead makeup unit or a dirty forklift and the air turns bad'];
SystemBuildings.list.push({key:'shop',build:shopBuild,at:[-380,310],box:[-112,112,-1,58,-78,56],yaw:PI-.5,tilt:.6});
})();
