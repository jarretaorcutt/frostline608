/* Design the System: every word the page shows. Choices, layers, parts and service calls for the three buildings. */
(function(){
'use strict';
const M=SystemModel,n0=v=>Math.round(v).toLocaleString('en-US'),n1=v=>v.toFixed(1),n2=v=>v.toFixed(2),F=v=>n0(v)+'°F',TONS=v=>v>=10?n0(v):n1(v);
const LAYERS=[['all','Everything','#edf6fb'],['heat','Heat','#ff8a3a'],['equip','Equipment','#9fb9c7'],['air','Air','#3fc6ff'],['water','Water','#2f7dff'],['refrig','Refrigerant','#ffc759'],['controls','Controls','#d7f36a'],['power','Power','#ffe27a']];
const learn=(slug,name)=>({href:`course/${slug}.html`,name});
const rtu=d=>d.plant==='rtu',dry=d=>d.reject==='dry'||d.reject==='adia';

const house={
 name:'House',size:'2,000 square feet',
 brief:'A family of four on one floor. Winter nights reach 10°F and summer days reach 95°F.',
 controls:d=>[
  {id:'shell',label:'The house itself',pick:Object.entries(M.SHELL).map(([k,s])=>[k,s.name])},
  {id:'sys',label:'Heating and cooling',pick:[['furnace','Furnace and A/C'],['hp','Heat pump'],['cold','Cold-climate heat pump'],['dual','Heat pump with a furnace']]},
  {id:'tons',label:d.sys==='furnace'?'A/C size':'Heat pump size',min:1.5,max:5,step:.5,show:v=>v+' tons'},
  ...(M.gas(d)?[{id:'fire',label:'Furnace size',pick:[40,60,80,100,120].map(v=>[v,v+'k'])}]:[]),
  {id:'duct',label:'Main duct',pick:Object.entries(M.TRUNK).map(([k,s])=>[k,s.name])}],
 layers:{
  all:()=>'The roof is off. Pick a layer to see one system at a time, or press a dot to learn what a part does.',
  heat:o=>o.mode==='heat'?'Heat leaks out through the walls, windows, roof and gaps. Bigger arrows carry more of it.':o.mode==='mild'?'It is close to room temperature outside. Sun, people and cooking make most of the heat.':'Heat comes in through the walls, windows, roof and gaps. Bigger arrows carry more of it.',
  equip:(o,d)=>d.sys==='furnace'?'The furnace makes heat. The coil on top of it and the unit outside move heat out.':d.sys==='dual'?'The heat pump works first. On the coldest nights the furnace takes over.':'One machine heats and cools. It moves heat in for winter and out for summer.',
  air:o=>`The blower pushes ${n0(o.air.q)} cfm through the supply duct. The same air comes back through the return.`,
  water:()=>'A house this size skips the water loop. The only water here drips off the cold coil and drains outside.',
  refrig:(o,d)=>o.mode==='heat'&&M.pumps(d)?'Running backward for winter. The outdoor coil picks up heat and the indoor coil lets it go.':o.mode==='heat'?'The A/C is off for the winter, so the refrigerant sits still.':'Refrigerant boils in the indoor coil to pick up heat, then lets it go outside.',
  controls:()=>'The thermostat closes a 24-volt circuit. That small signal starts the big loads.',
  power:(o,d)=>M.gas(d)?'Electricity runs the blower and the outdoor unit. The orange pipe brings gas to the furnace.':'Electricity runs all of it: the blower, the outdoor unit and the backup heat strips.'},
 now:(o,d)=>[[o.mode==='heat'?'Heat the house loses':'Heat to remove',n0(o.load.total)+' Btu/h'],['Equipment can move',n0(o.cap)+' Btu/h'],['Inside',F(o.inside)],['Air at the registers',o.run<2?'Off':F(o.supply)],['Runs each hour',n0(o.run)+' min'],['Duct pressure',n2(o.air.sp)+' in.']],
 parts:{
  furnace:{name:(o,d)=>M.gas(d)?'Gas furnace':'Air handler',what:(o,d)=>M.gas(d)?'Burns gas inside a sealed heat exchanger. House air passes over the outside of it, so the two never mix.':'Holds the blower and the backup heat strips. The strips turn electricity straight into heat, about a third as efficiently as the heat pump.',read:(o,d)=>M.gas(d)?['Firing now',o.fire?n0(o.fire)+' Btu/h':'Off']:['Backup heat',o.strip?n1(o.strip/M.KW)+' kW':'Off'],link:learn('heating','Furnaces and heat pumps')},
  coil:{name:()=>'Indoor coil',what:()=>'In summer, cold refrigerant inside pulls heat and moisture out of the air. It needs about 400 cfm for each ton.',read:o=>['Air for each ton',n0(o.air.perTon)+' cfm'],link:learn('cycle','The refrigeration cycle')},
  outdoor:{name:(o,d)=>M.pumps(d)?'Heat pump, outdoor unit':'A/C, outdoor unit',what:(o,d)=>M.pumps(d)?'Compressor, coil and fan. A reversing valve swaps the two coils, so the same machine can heat the house.':'Compressor, coil and fan. It throws the heat from the house into the outdoor air.',read:o=>o.mode==='heat'?['Heat for each unit of electricity',o.main?n1(o.cop)+' to 1':'Off']:['Electricity',n1(o.kw)+' kW'],type:'Type II',why:'A split system like this is high pressure and field assembled. You need Type II or Universal to open it.',link:{href:'simulator.html#calls',name:'Practice recovery on a split system'}},
  trunk:{name:()=>'Supply trunk',what:()=>'The main duct. Make it too small and the blower strains, the air gets loud and the far rooms starve.',read:o=>['Air speed',n0(o.air.vel)+' ft/min'],link:learn('airflow','Airflow and static pressure')},
  register:{name:()=>'Bedroom register',what:()=>'The end of the line. This room is the first to feel a duct that is too small.',read:o=>['This bedroom',F(o.rooms[5])],link:learn('airflow','Airflow and static pressure')},
  return:{name:()=>'Return grille',what:()=>'Air has to get back to the blower. A blocked return or a dirty filter starves the whole system.',read:o=>['Coming back',n0(o.air.q)+' cfm'],link:learn('airflow','Airflow and static pressure')},
  lineset:{name:()=>'Line set',what:()=>'Two copper lines join the coils. The large insulated one carries vapor and the small one carries liquid.',read:(o,d)=>['Large line',o.mode==='heat'&&M.pumps(d)?'Hot vapor':'Cool vapor'],link:learn('superheat','Superheat and subcooling')},
  drain:{name:()=>'Condensate drain',what:()=>'Water from the air drips off the coil and runs outside. A plugged drain can flood a ceiling.',read:o=>['Right now',o.mode==='heat'?'Dry':'Dripping'],link:learn('moist-air','Moist air')},
  stat:{name:()=>'Thermostat',what:()=>'A switch that watches the room. It sends 24 volts to the furnace board and the outdoor contactor.',read:o=>['Reads',F(o.rooms[2])],link:learn('electricity','24-volt controls')},
  panel:{name:()=>'Electrical panel',what:()=>'Each large load gets its own breaker. The outdoor unit also gets a disconnect you can see from where you work.',read:o=>['Comfort system',n1(o.kw)+' kW'],link:learn('electricity','Electricity')}}
};

const SIZES={water:[30,40,60,80,100,120,180],air:[30,40,60,80,100,120,180],rtu:[10,15,20,25,30,40]};
const school={
 name:'School',size:'40,000 square feet',
 brief:'24 classrooms on two floors. A student gives off about as much heat as a 130-watt light bulb, and needs fresh air all day.',
 controls:d=>[
  {id:'plant',label:'Cooling plant',pick:[['water','Chillers and towers'],['air','Air-cooled chillers'],['rtu','Rooftop units']]},
  {id:'n',label:rtu(d)?'How many rooftop units':'How many chillers',min:1,max:rtu(d)?12:6,step:1,show:v=>String(v)},
  {id:'size',label:'Size of each one',list:SIZES[d.plant],show:v=>v+' tons'},
  ...(d.plant==='water'?[{id:'tower',label:'Cooling tower',pick:Object.entries(M.TOWER).map(([k,t])=>[k,t.name])}]:[]),
  ...(rtu(d)?[]:[{id:'dt',label:'Chilled water temperature rise',min:8,max:18,step:2,show:v=>v+'°F'}]),
  {id:'oa',label:'Outdoor air for each student',min:5,max:25,step:1,show:v=>v+' cfm'},
  {id:'kids',label:'Students',min:300,max:720,step:30,show:v=>String(v)},
  {id:'econ',label:'Economizer (free cooling with outdoor air)',flag:1}],
 layers:{
  all:()=>'We pulled the floors apart so you can see between them. Press a dot to learn what a part does.',
  heat:o=>{const p=[...o.load.parts].sort((a,b)=>b[1]-a[1])[0];return`At ${F(o.T)} outside, the biggest source of heat is ${{'Outdoor air':'the outdoor air you bring in for students','Sun and walls':'sun through the windows','Lights and computers':'lights and computers','Students':'the students'}[p[0]]}.`},
  equip:(o,d)=>rtu(d)?'Each rooftop unit is a complete system in one box, set on the roof above the rooms it serves.':'The chillers sit in their own plant. They cool water, and pumps carry the cold to the roof.',
  air:o=>`${n0(o.cfm)} cfm goes down the shafts, along each hallway and into 24 classrooms. ${n0(o.oaNow)} of it is fresh from outside.`,
  water:(o,d)=>rtu(d)?'Rooftop units skip the water loop. Refrigerant cools the air directly.':d.plant==='air'?'Blue water carries cold to the roof and comes back warmer. These chillers dump their heat straight into the air.':'Two loops. Blue carries cold to the building. Green carries heat to the towers, where some of it evaporates.',
  refrig:(o,d)=>rtu(d)?'Refrigerant stays inside each box on the roof.':'Refrigerant never leaves the chiller. Water does the traveling, so a leak stays in the plant room.',
  controls:()=>'Each room has a sensor that opens or closes its own air valve. The building system watches all 24 and tells the plant what to do.',
  power:o=>`The cooling system is pulling ${n0(o.kw)} kW. Compressors take most of it on a hot day. Fans take a share all year.`},
 now:(o,d)=>[[o.heat?'Heat needed':'Cooling needed',o.heat?n0(o.heat/1000)+'k Btu/h':n0(o.tons)+' tons'],['Outdoors does for free',n0(o.free)+' tons'],[rtu(d)?'Units running':'Chillers running',`${o.on} of ${d.n}`],['Classrooms upstairs',F(o.inside+(o.short?3:0))],[rtu(d)?'Air moving':'Chilled water',rtu(d)?n0(o.cfm)+' cfm':n0(o.gpm)+' gpm'],['Electricity',n0(o.kw)+' kW']],
 parts:{
  chiller:{name:(o,d)=>rtu(d)?'Rooftop unit':d.plant==='water'?'Water-cooled chiller':'Air-cooled chiller',what:(o,d)=>rtu(d)?'Compressors, coils, fans and filters in one box. It is simple to replace, and every repair happens on the roof.':d.plant==='water'?'Makes cold water in one shell and sends the heat to the tower from the other.':'Makes cold water and blows the heat into the outdoor air. It needs no tower and uses more electricity.',read:o=>['Electricity for each ton',o.on?n2(o.kwt)+' kW':'Off'],type:(o,d)=>d.plant==='water'?'Type II or III':'Type II',why:(o,d)=>d.plant==='water'?'The refrigerant decides. An older low-pressure centrifugal machine on R-123 is Type III. An older screw or scroll chiller on R-134a is Type II. Building chillers made since January 2025 may not use an HFC with a GWP of 700 or more.':'This is high-pressure equipment, so it takes Type II or Universal.',link:learn('chillers','Chillers and towers')},
  tower:{name:()=>'Cooling tower',what:()=>'Warm water falls through moving air and a little of it evaporates. That carries off the rest of the heat, so the water can end up cooler than the air around it.',read:o=>['Water leaving',o.tower?F(o.tower):'Off'],link:learn('chillers','Chillers and towers')},
  ahu:{name:()=>'Air handler',what:()=>'Mixes outdoor air with return air, filters it, then cools or heats it with water from the plant.',read:o=>['Moving',n0(o.cfm)+' cfm'],link:learn('moist-air','Moist air')},
  intake:{name:()=>'Outdoor air intake',what:()=>'Fresh air for the students. It is often the largest load in a school, and you cannot skip it.',read:o=>['Outdoor air',n0(o.oaNow)+' cfm'],link:learn('filters','Filters and indoor air')},
  vav:{name:()=>'Air valve for one classroom',what:()=>'A damper in a box above the ceiling, called VAV for variable air volume. It gives this room more or less air as the sun and the class move.',read:o=>['Average for each room',n0(o.cfm/24)+' cfm'],link:learn('airflow','Airflow')},
  pumps:{name:()=>'Chilled water pumps',what:()=>'They push cold water to the roof. If the water picks up more heat on each trip, you can pump less of it.',read:o=>['Flow',n0(o.gpm)+' gpm'],link:learn('chillers','Chillers and towers')},
  boiler:{name:()=>'Boiler',what:()=>'Heats water for the air handlers. A full classroom can need cooling in winter while the empty gym needs heat.',read:o=>['Making',o.heat?n0(o.heat/1000)+'k Btu/h':'Off'],link:learn('boilers','Hot water heat')},
  main:{name:()=>'Hallway duct',what:()=>'The main supply for one floor. It runs above the hall, where a crew can reach it without stopping a class.',read:o=>['This floor',n0(o.cfm/2)+' cfm'],link:learn('airflow','Airflow')},
  sensor:{name:()=>'Room sensor',what:()=>'Reports temperature to the building system. Many also read carbon dioxide, which shows how stale the air is.',read:o=>['This room',F(o.inside)],link:learn('schematics','Reading schematics')},
  class:{name:()=>'A classroom',what:()=>'Up to 30 people, their computers and a wall of windows. People alone can need more than a ton of cooling.',read:(o,d)=>['Heat from students here',n0(d.kids*450/24)+' Btu/h'],link:learn('loads','Heat loads')},
  panel:{name:()=>'Motor control and panels',what:()=>'Starters and variable speed drives for the pumps, fans and chillers.',read:o=>['Cooling system',n0(o.kw)+' kW'],link:learn('motors','Motors and capacitors')}}
};

const data={
 name:'Data center',size:'100 racks',
 brief:d=>({hall:'Servers run all day and all night. Nearly every watt they use turns into heat, and they overheat in minutes when cooling stops.',block:'One shipping container of servers, parked beside the school. Its heat can warm the school, and its fans can be heard from the street.',garage:'One to three racks of servers in the garage of a house. All of it turns to heat, which can warm the house, while the roof makes the power.'})[d.scale]||'',
 controls:d=>{
  const S=M.SCALE[d.scale]||M.SCALE.hall,g=d.scale==='garage',ft=v=>n0(v)+' ft',pk=(list,all)=>all.filter(p=>list.includes(p[0]));
  const C=M.climate(d.climate),all=[
   {id:'climate',label:'Where it is',place:true},
   {id:'scale',label:'How big is it',pick:Object.entries(M.SCALE).map(([k,s])=>[k,s.label]),note:'For scale: real AI campuses draw about 100 to 1,000 MW, roughly 100 to 1,000 times the 1 MW hall here.'},
   {id:'it',label:'Computing load',min:S.it.min,max:S.it.max,step:S.it.step,show:v=>(g?n1(v):n0(v))+' kW'},
   {id:'circuit',label:'Electric circuit to the garage',pick:[['120-15','120 V, 15 A outlet'],['240-20','240 V, 20 A'],['240-30','240 V, 30 A'],['240-50','240 V, 50 A']]},
   {id:'liquid',label:'Liquid cooling to the chips',flag:1},
   {id:'wrap',label:'Panels that separate hot and cold air',flag:1},
   {id:'supply',label:'Supply air temperature',min:56,max:82,step:2,show:v=>v+'°F'},
   {id:'n',label:'How many 150-ton chillers',min:1,max:10,step:1,show:v=>String(v)},
   {id:'reject',label:g?'Get the heat out with':'Send the heat out with',pick:pk(S.reject,[['tower','Cooling towers'],['dry','Dry air coolers'],['adia','Dry coolers with spray on hot days'],['ground','Wells in the ground'],['river','River water'],['split','A quiet heat pump outside'],['evap','A cooler fed by a rain tank']])},
   {id:'rise',label:'How much it may warm the river',min:2,max:20,step:1,show:v=>v+'°F'},
   {id:'site',label:'Distance to the nearest home',pick:S.site.map(k=>[k,ft(S.siteFt[k])]),note:'Every town sets its own distance and sound limits, so check with your local officials. The town of Eden, Wisconsin asks for at least 2,000 ft from its smallest data centers, or 3,000 ft with generators.'},
   {id:'quiet',label:g?'Quiet mode that slows the outdoor fan':'Quiet fans that slow down at night',flag:1},
   {id:'wall',label:'Sound wall around the yard',flag:1},
   {id:'rain',label:g?'Catch roof rain in a tank':'Catch rain for the towers',flag:1},
   {id:'grid',label:'How clean the grid is here',pick:[['local',`Local grid (${n0(C.egridLb)} lb CO2/MWh)`],['clean','Clean'],['avg','Average'],['coal','Mostly coal']]},
   {id:'solar',label:g?'Solar on your roof':'Solar you build',min:S.solar.min,max:S.solar.max,step:S.solar.step,show:v=>v?(g?n1(v):S.solar.unit==='MW'&&S.solar.max<5?n1(v):n0(v))+' '+S.solar.unit:'None'},
   {id:'store',label:'Battery',list:S.store,show:v=>v?v+' hours of the load':'None'},
   {id:'offsite',label:'Where the power comes from',power:true},
   {id:'backup',label:'Backup power',pick:pk(S.backup,[['none','None'],['diesel2','Older diesel'],['diesel4','Cleaner diesel'],['batt','Battery only']])},
   {id:'reuse',label:'Send the waste heat to',pick:pk(S.reuse,[['none','Nobody'],['school','The school'],['district','Homes on a heating main'],['house','Heat the house']])}];
  // Hidden at this size, never deleted. A cooler only needs a rain tank when it is the cooler.
  return all.filter(c=>!S.hide.includes(c.id)&&!(g&&c.id==='rain'&&d.reject!=='evap')&&!(c.id==='rise'&&d.reject!=='river'))},
 layers:{
  all:()=>'Chillers on the left, servers in the middle, power on the right. Press a dot to learn what a part does.',
  heat:o=>`Each rack makes ${n0(o.perRack)} kW of heat. ${o.perRack<15?'A hair dryer on high makes about 1.5.':'A home furnace makes about 20.'}`,
  equip:(o,d)=>dry(d)?'Air-cooled chillers sit in the yard. They use no water and more electricity.':'Chillers inside make cold water. Towers outside get rid of the heat.',
  air:(o,d)=>d.wrap?'Cold air rises through the floor into closed aisles, passes through the servers and leaves hot. The panels keep the two apart.':'Cold air rises through the floor. Watch the red dots curl over the racks and back into the servers.',
  water:(o,d)=>d.liquid?'Blue water cools the air. The second loop, green and red, runs straight to the chips and is warm enough to cool outdoors.':'Cold water runs to twelve air handlers along the walls and comes back warmer.',
  refrig:(o,d)=>dry(d)?'Refrigerant stays inside the chillers in the yard.':o.free>=1?'It is cold enough outside to skip the compressors. The refrigerant sits still.':'Refrigerant stays inside the chillers. Nothing with refrigerant goes near the servers.',
  controls:()=>'Sensors at the server inlets run the air handlers. Operators watch inlet temperature before anything else.',
  power:(o,d)=>`The grid delivers ${n0(o.kw)} kW. Servers use ${n0(o.it)} of it. Batteries cover the seconds before the generators start.${Object.keys(d.offsite||{}).length?' The glowing lines from the horizon bring power from plants far away.':''}`},
 now:(o,d)=>[['Heat to remove',n0(o.tons+o.liqTons)+' tons'],['Chillers running',`${o.on} of ${d.n}`],['Air at the server inlet',F(o.inlet)],['Outdoors does',n0(o.free*100)+'%'],[`Power beyond servers (PUE) at ${F(o.T)}`,o.short>0?n2(o.pue)+', not meaningful: cooling is short':n2(o.pue)],['Sound at the nearest home',n0(o.dbaHome)+' dBA'],['Water for each kWh of computing, yearly average',n2(o.wue)+' L'+(o.shortHot?', not meaningful: cooling is short on the hottest day':'')],['Clean power, hour by hour',n0(o.hourlyMatch*100)+'%'],['Waste heat reused',n0(o.erf*100)+'%']],
 parts:{
  chiller:{name:(o,d)=>dry(d)?'Air-cooled chiller':'Water-cooled chiller',what:(o,d)=>'One machine here could cool about 50 houses. A good design keeps a spare, because the servers cannot wait for a repair.',read:o=>['Electricity for each ton',o.on?n2(o.kwt)+' kW':'Off'],type:(o,d)=>dry(d)?'Type II':'Type II or III',why:(o,d)=>(dry(d)?'This is high-pressure equipment, so it takes Type II or Universal.':'The refrigerant decides. An older low-pressure centrifugal machine on R-123 is Type III. An older screw or scroll chiller on R-134a is Type II, because R-134a is a medium-pressure refrigerant.')+' From January 2027 a new data center cooling system may not use an HFC with a GWP of 700 or more. R-1234ze(E) has a GWP of 1.',link:{href:'simulator.html#calls',name:'Practice recovery on a chiller'}},
  tower:{name:()=>'Cooling tower',what:()=>'Gets rid of heat by evaporating water. It saves electricity and uses a lot of water: the heat of the servers, plus the compressors, goes out as vapor. That is about the same water in Seattle and in Phoenix.',read:o=>['Water evaporated',n0(o.water)+' gal/h'],link:learn('evaporative','Evaporative cooling')},
  crah:{name:()=>'Computer room air handler',what:()=>'A large fan and a chilled water coil. It pulls hot air in at the top and pushes cold air under the floor.',read:o=>['All twelve move',n0(o.cfm)+' cfm'],link:learn('airflow','Airflow')},
  racks:{name:()=>'Server racks',what:()=>'Each server has fans that pull cold air in the front and push hot air out the back.',read:o=>['Heat in each rack',n0(o.perRack)+' kW'],link:learn('heat','Heat')},
  aisle:{name:()=>'Cold aisle',what:(o,d)=>d.wrap?'Panels and doors close it off, so servers breathe only cold air.':'It is open at the top and the ends. Hot air leaks in and servers near the top of the rack run warm.',read:o=>['At the server inlet',F(o.inlet)],link:learn('airflow','Airflow')},
  floor:{name:()=>'Raised floor',what:()=>'The space under the tiles works like one wide supply duct. Cold air comes up through the tiles with holes.',read:(o,d)=>['Air under the floor',F(d.supply)],link:learn('airflow','Airflow')},
  headers:{name:()=>'Chilled water mains',what:()=>'Supply and return for the whole hall. Data centers often run this water warmer than a school does, so the outdoors can help more often.',read:o=>['Water supplied at',F(o.chw)],link:learn('chillers','Chillers and towers')},
  cdu:{name:()=>'Coolant pump unit',what:()=>'Keeps the liquid that touches the chips separate from the building’s water, and controls its temperature and pressure.',read:o=>['Carried by liquid',n0(o.liqTons)+' tons'],link:learn('heat','Heat')},
  probe:{name:()=>'Inlet sensor',what:()=>'Reads the air where it enters the servers. ASHRAE recommends 64.4 to 80.6°F here.',read:o=>['Reads',F(o.inlet)],link:learn('schematics','Reading schematics')},
  ups:{name:()=>'Switchgear and batteries',what:()=>'Batteries carry the servers through a power failure until the generators take over.',read:o=>['Lost as heat here',n0(o.kwLoss)+' kW'],link:learn('electricity','Electricity')},
  gen:{name:(o,d)=>d.backup==='batt'?'Backup batteries':'Backup generators',what:(o,d)=>d.backup==='batt'?'Battery containers stand where the engines would. They make no exhaust and no test noise.':'Diesel engines that start when the grid fails. They have to carry the cooling as well as the servers.',read:o=>['Would need to carry',n0(o.kw)+' kW'],link:learn('electricity','Electricity')},
  solar:{name:()=>'Solar field',what:()=>`Panels make power only in daylight. A megawatt takes about ${n0(M.ACRE)} acres (the land figure in our sources table), so a field this size would not fit on the site. The drawing stops at 14 rows.`,read:(o,d)=>['Built',n0(o.acres/M.ACRE)+' MW, '+n0(o.acres)+' acres'],link:learn('electricity','Electricity')},
  battery:{name:()=>'Battery yard',what:()=>'Batteries hold daytime solar for the evening. Big ones can also carry the hall instead of diesel engines.',read:(o,d)=>d.store?['Stored',d.store+' hours, about $'+n0(o.battCost/1e6)+' million']:['Stored','None'],link:learn('electricity','Electricity')},
  wall:{name:()=>'Sound wall',what:()=>'A wall around the fans blocks sound that travels in a straight line. It takes about 10 dBA off. Low hum bends over the top.',read:o=>['Sound at the fence',n0(o.dbaLot)+' dBA'],link:learn('motors','Motors and capacitors')},
  heatmain:{name:(o,d)=>d.reuse==='school'?'Heat main to the school':'Heat main to homes',what:()=>'A buried pipe of hot water. A heat pump lifts the data center’s waste heat to 150°F first. The neighbor pays less for heating.',read:o=>['Energy reused',n0(o.erf*100)+'%'],link:learn('heat','Heat')},
  wells:{name:()=>'Well field',what:()=>'Closed pipe loops in drilled holes, about 300 ft of hole for each ton. The ground takes the heat in summer. If it never gives the heat back, it warms each year. Not free: drilling, and an acre or more of land for a big field. Nothing is pumped out, so no water right is needed.',read:o=>['Drilled',n0(o.boreFt)+' ft'],link:learn('heat','Heat')}}
};

/* ---------- power from far away: one entry for each source in places.js ---------- */
const SRC={
 solar_far:{name:'Solar far away',short:'Solar farm',color:'#ffd23f',deal:'Google and Treaty Oak: 100 MW from the Redfield solar farm in Grant County, Arkansas, on about 1,000 acres, signed November 2025.',what:'Panels on open land far from town. Their power reaches the hall over the grid, and 5% is lost on the way. They make nothing at night.'},
 wind:{name:'Wind',short:'Wind farm',color:'#8fe0ff',deal:'Google and Apex: the 79 MW Rocky Forge wind farm in Virginia, signed 2024.',what:'Turbines on a ridge. Wind is strongest at night and in winter, when solar makes the least, but it comes and goes.'},
 geo:{name:'Geothermal',short:'Geothermal plant',color:'#ff8a3a',deal:'Google and NV Energy: 115 MW of geothermal from Fervo, approved 2025.',what:'Hot water or steam from deep wells spins a turbine. It runs day and night, in every season.'},
 nuclear:{name:'Nuclear, large reactor',short:'Nuclear plant',color:'#b79bff',deal:'Meta and Constellation: 1,121 MW from the Clinton plant in Illinois, 20 years from 2027.',what:'A reactor boils water for a turbine, and a big cooling tower lets the heat go. It runs day and night for months.'},
 smr:{name:'Small modular reactor',short:'Small reactor',color:'#dcc8ff',deal:'Google and Kairos: up to 500 MW of small reactors by 2035, the first 50 MW in 2030.',what:'A factory-built reactor, much smaller than a large one. None is selling power yet, so its numbers here are the large reactor’s.'},
 hydro:{name:'Hydro',short:'Hydro dam',color:'#3f8cff',deal:'QScale: 142 MW from Hydro-Québec for a 96 MW campus in Lévis, Canada.',what:'A dam holds a lake and lets it fall through turbines. It follows the water year, so a dry summer makes less.'},
 gas:{name:'Gas, for comparison',short:'Gas plant',color:'#9aa7b2',deal:'Goodnight campus, Armstrong County, Texas: a permit for a 933 MW gas plant on site in January 2026, up to 4.5 million tons of CO2 a year, no carbon capture.',what:'A gas turbine and a steam turbine on one site. It runs on demand, and it is the dirtiest choice on the menu.'}};
const FIRM=['geo','nuclear','smr','hydro','gas'];
const price=x=>x.price?`$${n0(x.price[0])} to $${n0(x.price[1])} per MWh${x.priceBasis==='new-build'?' for a new plant':''} (Lazard, ${x.priceYear})`:x.id==='smr'?'no public price yet':'no price in our table';
const plantPart=id=>({name:()=>SRC[id].name,what:()=>SRC[id].what+' '+SRC[id].deal,read:(o,d)=>{const m=(d.offsite||{})[id]||0;return['Built',`${n1(m)} MW, ${n0(m*M.SOURCES.find(x=>x.id===id).acres)} acres`]},link:learn('electricity','Electricity')});
Object.assign(data.parts,{
 river:{name:()=>'River intake and outfall',what:(o,d)=>`Pumps lift river water through a heat exchanger and send it back warmer. Nothing evaporates. Water at 15°C cooled a data center in Marseille at a PUE of 1.2. States cap how much a plant may warm a river, and the plant needs a discharge permit, a fish screen on the intake and a plan for droughts.`,read:(o,d)=>o.riverT==null?['River water','Not used']:['Goes back at',`${F(o.discharge)}, ${n0(d.rise)}°F warmer`],link:learn('evaporative','Evaporative cooling')},
 ...Object.fromEntries(Object.keys(SRC).map(id=>[id,plantPart(id)]))});

/* ---------- the data center at two other sizes: a module next to the school, a rack in a garage ----------
   Each size can replace the hall's layer captions, its live rows and any part card. Anything it does not replace stays the hall's. */
const LICENSE='This is for learning. A real installation needs a licensed electrician, a permit and a word with your insurer.';
const SIZED={
 garage:{
  layers:{
   all:()=>'The garage on the left holds the rack. The outdoor unit, the rain tank and the neighbor’s window are outside. Press a dot to learn what a part does.',
   heat:o=>`All ${n1(o.it)} kW of the rack becomes heat, like a space heater. ${o.reuse>0?'The house takes it.':'It goes outside through the cooler.'}`,
   equip:(o,d)=>d.reject==='evap'?'A cooler outside the garage wall blows air through wet pads. The tank beside it holds the rain.':'The outdoor unit of a mini-split sits on the garage wall. A short line set joins it to the head inside.',
   air:()=>'Air from the garage goes through the cooler or the indoor head and comes back cold. It never goes into the house, because garage air can carry car exhaust.',
   water:(o,d)=>d.reject==='evap'?'The gutter and downspout fill the tank. A small pump sends the water to the cooler’s pads.':d.reuse==='house'?'The two thin pipes into the house are a sealed loop of water. They carry heat and no garage air.':'A mini-split uses no water.',
   refrig:(o,d)=>d.reject==='split'?'Refrigerant in the line set carries heat from the garage to the outdoor coil.':'The evaporative cooler uses no refrigerant. It uses water.',
   controls:()=>'A thermostat in the garage runs the cooler. A breaker in the panel stops the circuit if it is asked for too much.',
   power:(o,d)=>`The panel feeds the rack and its cooling, ${n0(o.kw*1000)} W right now. Roof panels${d.store?' and the wall battery':''} supply what they can.`},
  now:(o,d)=>[['Computing load',n1(d.it)+' kW'],['Circuit used',`${n0(o.kw*1000)} W of ${n0(o.circuitW)} W`],['Sound at the neighbor’s window',n0(o.neighborDba)+' dBA'],['Roof solar',`${n0(o.roofFt2)} of ${n0(M.ROOF)} ft2`],['Clean power, hour by hour',n0(o.hourlyMatch*100)+'%'],['House heating covered',n0(o.houseShare*100)+'%'],['Water from the rain tank',d.reject==='evap'?n0(o.rainShare*100)+'%':'No water used']],
  parts:{
   rack:{name:()=>'Server rack',what:()=>`One to three racks of servers, standing in the garage. Every watt they use turns into heat, so 3 kW of servers is a 3 kW space heater. ${LICENSE}`,read:o=>['Heat from the rack',n1(o.it)+' kW'],link:learn('heat','Heat')},
   outdoor:{name:(o,d)=>d.reject==='evap'?'Evaporative cooler':'Mini-split, outdoor unit',what:(o,d)=>d.reject==='evap'?'Water evaporates off wet pads and takes heat from the air. It uses little electricity and a lot of water. Its sound level here is our assumption.':'A compressor and a fan outside the wall. A line set joins it to a head inside. Quiet mode slows the fan at night.',read:(o,d)=>d.reject==='evap'?['Water used in a year',n0(o.galYear+o.rainGal)+' gal']:['Electricity for cooling',n2(o.kwCool)+' kW'],type:(o,d)=>d.reject==='split'?'Type II':'',why:()=>'A mini-split joins its indoor and outdoor halves with a line set that a technician charges on site, so it takes a Type II card. Small factory-sealed appliances are Type I.',link:learn('cycle','The refrigeration cycle')},
   tank:{name:()=>'Rain tank',what:()=>'The gutter and downspout fill it from the roof. A 2,000 ft2 roof sheds about 42,000 gal in a year here. The cooler drinks from the tank first and from the tap when it is empty.',read:(o,d)=>['Roof rain in a year',n0(M.RAINGAR)+' gal'],link:learn('evaporative','Evaporative cooling')},
   solar:{name:()=>'Roof solar',what:(o,d)=>`Panels on the sunny half of the roof. We give the house ${n0(M.ROOF)} ft2 of it, our assumption, and each kW takes about ${n0(M.PVFT2)} ft2. ${d.solar*M.PVFT2<=M.ROOF?'Yours fit.':'Yours do not all fit, so the drawing stops at the roof’s edge.'}`,read:(o,d)=>['Panels',`${n0(d.solar*M.PVFT2)} ft2 of ${n0(M.ROOF)}`],link:learn('electricity','Electricity')},
   power:{name:()=>'Circuit and panel',what:(o,d)=>`A circuit may carry only 80% of its breaker for hours at a time. A normal 120 V outlet gives 1,440 W. ${LICENSE}`,read:(o,d)=>['In use now',`${n0(o.kw*1000)} W of ${n0(M.circuitW(d.circuit||'120-15'))} W`],link:learn('electricity','Electricity')},
   pipe:{name:()=>'Heat to the house',what:()=>'Garage air never goes into a house, because it can carry car exhaust. A sealed coil takes the heat from the rack, and a small loop of water gives only the heat to the house. In summer the heat goes outside instead.',read:o=>['Heat to the house now',n1(o.reuse)+' kW'],link:learn('heat','Heat')},
   battery:{name:()=>'Wall battery',what:()=>'A battery on the garage wall stores daytime roof power for the evening. It can also run the rack through a short outage.',read:(o,d)=>['Stored',d.store+' hours of the load'],link:learn('electricity','Electricity')}}},
 block:{
  layers:{
   all:()=>'One container beside the school, with dry coolers on its roof and a heat main into the school’s boiler room. Press a dot to learn what a part does.',
   heat:o=>`The module makes ${n0(o.tons)} tons of heat. ${o.reuse>0?'The school takes '+n0(o.reuse*3412/12000)+' tons of it.':'It all goes out through the roof.'}`},
  now:(o,d)=>[['Heat to remove',n0(o.tons+o.liqTons)+' tons'],['Dry coolers running',`${Math.max(1,M.fill(d).n-1)} of ${M.fill(d).n}`],['Outdoors does',n0(o.free*100)+'%'],[`Power beyond servers (PUE) at ${F(o.T)}`,o.short>0?n2(o.pue)+', not meaningful: cooling is short':n2(o.pue)],['Sound at the nearest home',n0(o.dbaHome)+' dBA'],['Water for each kWh of computing, yearly average',n2(o.wue)+' L'+(o.shortHot?', not meaningful: cooling is short on the hottest day':'')],['Clean power, hour by hour',n0(o.hourlyMatch*100)+'%'],['Waste heat reused',n0(o.erf*100)+'%']],
  parts:{
   module:{name:()=>'Container module',what:()=>'Servers, switchgear and cooling in one shipping container, about the size of the 400 kW unit that already heats a public pool. A truck sets it down in a day.',read:o=>['Computing in it',n0(o.it)+' kW'],link:learn('heat','Heat')},
   coolers:{name:()=>'Dry coolers on the roof',what:()=>'Fans blow outdoor air through coils and no water evaporates. There is one for each 150 kW and a spare. Their fans make the noise the neighbors hear.',read:o=>['Sound at the nearest home',n0(o.dbaHome)+' dBA'],link:learn('chillers','Chillers and towers')},
   solar:{name:()=>'Solar field',what:()=>`Panels make power only in daylight. A megawatt takes about ${n0(M.ACRE)} acres. The drawing stops at 10 rows.`,read:(o,d)=>['Built',n1(d.solar)+' MW, '+n0(o.acres)+' acres'],link:learn('electricity','Electricity')},
   battery:{name:()=>'Battery containers',what:()=>'Batteries hold daytime solar for the evening and carry the module through an outage with no exhaust.',read:(o,d)=>['Stored',d.store+' hours of the load'],link:learn('electricity','Electricity')}}}
};
{
 const H={layers:data.layers,now:data.now,parts:{...data.parts}},pick=(id,f)=>(o,d)=>{const q=SIZED[d.scale]?.parts[id]||H.parts[id]||Object.values(SIZED).map(z=>z.parts[id]).find(Boolean),v=q&&q[f];return typeof v==='function'?v(o,d):v};
 data.layers=Object.fromEntries(Object.keys(H.layers).map(k=>[k,(o,d)=>(SIZED[d.scale]?.layers[k]||H.layers[k])(o,d)]));
 data.now=(o,d)=>(SIZED[d.scale]?.now||H.now)(o,d);
 for(const id of new Set([...Object.keys(H.parts),...Object.values(SIZED).flatMap(s=>Object.keys(s.parts))]))
  data.parts[id]={name:pick(id,'name'),what:pick(id,'what'),read:pick(id,'read'),type:pick(id,'type'),why:pick(id,'why'),link:(H.parts[id]||Object.values(SIZED).map(s=>s.parts[id]).find(Boolean)).link}
}

/* ---------- service calls ---------- */
const hot=(o,t)=>({...o,inside:t,rooms:[-2,-1,0,1,2,2].map(k=>t+k)});
const CALLS={
 house:{design:{shell:'code',sys:'cold',tons:3,fire:40,duct:'mid'},list:[
  {id:'filter',T:95,say:'“It runs all day, and now there’s ice on the copper line.”',part:'return',layer:'air',
   rows:[['Air from the blower','1,150 cfm','610 cfm'],['Temperature drop across the coil','20°F','31°F'],['Refrigerant in the coil','44°F','26°F'],['Outdoor fan','Running','Running']],
   pick:['The filter is plugged','The compressor is dead','The furnace is too small','The thermostat wire is loose'],right:0,
   why:'Half the air is missing, and the little that gets through comes out extra cold. The coil fell below 32°F, so water froze on it. Change the filter, thaw the coil, then measure the airflow again.',fx:o=>({...hot(o,81),air:{...o.air,q:610}})},
  {id:'valve',T:25,say:'“The heat is on, and it’s blowing cold air.”',part:'outdoor',layer:'refrig',
   rows:[['Compressor','Running','Running'],['Air at the registers','96°F','55°F'],['Outdoor coil','14°F, cold','48°F, warm'],['Blower','1,150 cfm','1,150 cfm']],
   pick:['The blower motor failed','The filter is plugged','The reversing valve is stuck in cooling','The duct is too small'],right:2,
   why:'In heating, the outdoor coil should be colder than the weather because it is picking up heat. This one is warm, so the machine is moving heat out of the house. Lock out the power and prove it dead before you open the unit. Check the valve’s 24-volt coil first, then the valve.',fx:o=>hot(o,58)},
  {id:'fan',T:95,say:'“It cools for five minutes, then the outside unit shuts off.”',part:'outdoor',layer:'equip',
   rows:[['Compressor','Running','Stops and starts'],['High-side pressure, R-410A','390 psig','580 psig'],['Outdoor fan motor','1.1 amps','0 amps'],['Air from the blower','1,150 cfm','1,150 cfm']],
   pick:['The refrigerant leaked out','The outdoor fan stopped','The return is blocked','The house needs a bigger unit'],right:1,
   why:'The fan motor draws no current, so heat has nowhere to go. Pressure climbs until the safety switch opens. A leak would push the pressure down. Lock out the power, prove it dead and drain the capacitor. Then test it before you condemn the motor.',fx:o=>({...hot(o,84),run:12})}]},
 school:{design:{plant:'water',n:2,size:60,kids:600,oa:10,econ:true,tower:'mid',dt:14},list:[
  {id:'belt',T:95,say:'“Chiller 1 keeps tripping on high pressure every afternoon.”',part:'tower',layer:'water',
   rows:[['Water leaving the tower','83°F','97°F'],['Tower fan motor','18 amps','6 amps'],['Tower water flow','310 gpm','310 gpm'],['Chilled water flow','180 gpm','180 gpm']],
   pick:['The chilled water pump failed','A classroom sensor is wrong','The tower fan belt broke','The boiler is stuck on'],right:2,
   why:'Water is flowing but it comes back hot, so the tower has no air. The motor spins with almost no load because the belt is gone. Lock it out before you open the guard.',fx:o=>({...o,short:30,inside:78})},
  {id:'strainer',T:95,say:'“Every room upstairs is warm. The chillers look fine.”',part:'pumps',layer:'water',
   rows:[['Chilled water temperature','44°F','44°F'],['Chilled water flow','180 gpm','75 gpm'],['Pressure entering the pump','12 psi','2 psi'],['Pump motor','Running','Running, and noisy']],
   pick:['The strainer ahead of the pump is plugged','The chiller lost its refrigerant','The outdoor air damper is shut','The tower is too small'],right:0,
   why:'The chiller still makes 44°F water. Less than half of it arrives. Low pressure entering a noisy pump means it is starving, and the strainer is the first thing upstream.',fx:o=>({...o,short:40,inside:80,gpm:75})},
  {id:'damper',T:95,say:'“We added no students, but the school can’t keep up this week.”',part:'intake',layer:'air',
   rows:[['Outdoor air','9,800 cfm','24,000 cfm'],['Air reaching the coil','82°F','91°F'],['Carbon dioxide in rooms','1,000 ppm','620 ppm'],['Chilled water flow','180 gpm','180 gpm']],
   pick:['A chiller is low on refrigerant','The outdoor air damper is stuck open','The filters are plugged','A pump is running backward'],right:1,
   why:'Carbon dioxide dropped, so the rooms are getting far more fresh air than they need. On a 95°F day, every extra cubic foot has to be cooled. Lock out the fan and the damper motor, then check the motor and its linkage.',fx:o=>({...o,short:40,inside:80,oaNow:24000})}]},
 data:{design:{it:1250,liquid:false,wrap:true,supply:74,n:4,reject:'tower'},list:[
  {id:'door',T:95,say:'“One row is alarming. The rest of the hall is fine.”',part:'aisle',layer:'air',
   rows:[['Air under the floor','74°F','74°F'],['Inlets at the end of row 5','76°F','91°F'],['Inlets in other rows','76°F','76°F'],['Chilled water','60°F','60°F']],
   pick:['A chiller tripped','The floor air is too warm','An aisle door was left open','The tower ran out of water'],right:2,
   why:'The supply air is right and the other rows are fine, so the plant is doing its job. Hot air is getting into one aisle. Close the door, then find out why it was open.',fx:o=>({...o,inlet:84})},
  {id:'crah',T:95,say:'“Air handler 4 is running, but the floor near it is hot.”',part:'crah',layer:'water',
   rows:[['Fan on unit 4','Running','Running'],['Air leaving unit 4','74°F','97°F'],['Air leaving unit 3','74°F','74°F'],['Water leaving unit 4’s coil','74°F','No flow']],
   pick:['The chilled water valve on unit 4 is stuck shut','The servers are overloaded','Every chiller is off','The floor tiles are missing'],right:0,
   why:'Unit 4 blows its air out as hot as it came in, and its neighbor is fine. With no water moving through the coil, the fan is spreading hot air under the floor. Turn unit 4 off while you free the valve.',fx:o=>({...o,inlet:86})},
  {id:'trip',T:95,say:'“Every inlet in the hall is climbing, about a degree a minute.”',part:'chiller',layer:'equip',
   rows:[['Chilled water','60°F','69°F and rising'],['Chillers running','3 of 4','2 of 4'],['Tower water','83°F','83°F'],['Air handler fans','Running','Running']],
   pick:['Open the aisle doors','Turn off the air handlers','Call for more fans','Start the standby chiller'],right:3,
   why:'All the rows rise together, so the problem is upstream. One chiller tripped and two cannot carry the load. Start the spare first. Diagnose the one that tripped after the hall is safe.',fx:o=>({...o,on:2,inlet:89,hot:111})}]}
};
/** For each building: where its heat comes from, how it travels, and what happens if cooling stops. */
const ROWS={house:['Sun and leaky walls','Air and refrigerant','Open a window'],school:['Students and the fresh air they need','Water to the roof, then air','Send students home'],data:['The servers','Water, air and sometimes liquid to the chip','Servers shut down in minutes']};
window.SystemContent={LAYERS,B:{house,school,data},CALLS,ROWS,SIZES,SRC,FIRM,price,n0,n1,n2,F,TONS}
})();
