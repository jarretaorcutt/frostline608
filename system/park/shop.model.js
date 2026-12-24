/* Design the System: a fabrication shop. A 20,000 ft² steel shop with a 24 ft ceiling, six welding stations, two dock doors and a forklift.
   The numbers come from the public sources in the library group "The industrial park". Where a limit or a size is ours, the comment says ASSUMPTION.
   The default place is Reno: the winters are cold at night, and a tall room is the hardest kind to keep warm at the floor. */
(function(root){
'use strict';
const M=typeof module!=='undefined'&&module.exports?require('../model.js'):root.SystemModel;
const {clamp,PRICE,n0,n2}=M;
const ON=.3;                          // ASSUMPTION: one shift, 10 hours a day for 5 days, is about 2,600 of 8,760 hours (research file: shop ~.3)
// The building.
const AREA=20000,H=24,STATIONS=6,PEOPLE=20,DOORS=2,FANS=4,VOL=AREA*H;   // ft², ft, welders, people on a shift (ASSUMPTION), dock doors, HVLS fans, ft3
const TSET=65,ZSET=5;                 // ASSUMPTION: air held at 65°F where the thermostat hangs, 5 ft above the floor
// Outdoor air by ASHRAE 62.1 Table 6.2.2.1, general manufacturing: 10 cfm a person and 0.18 cfm a ft² (shop.md facts 2 and 3).
const OA_REQ=10*PEOPLE+.18*AREA;      // 3,800 cfm
// Envelope. ASSUMPTION: a metal building with R-13 walls and an R-25 roof, a slab with an uninsulated edge.
const UA={wall:1100,roof:800,floor:360};   // Btu/h per °F: 14,400 ft² of wall at U .077, 20,000 ft² of roof at U .04, 600 ft of slab edge
const INF0=800;                       // cfm. ASSUMPTION: leaks and wind, 0.1 air change an hour in 480,000 ft3
const LEAK_AREA=25;                   // ft². ASSUMPTION: the gaps around doors, eaves and wall joints that air squeezes through
// Dock doors. An unsealed door leaks about 2,200 cfm (Title 24 CASE report, fact 30). ASSUMPTION: a door is open half the working hours.
const DOOR_CFM=2200,DOOR_DUTY=.5;
const DOCK=[['plain','Plain overhead doors'],['curtain','Air curtains'],['fast','Fast roll-up doors']],DOCK_F={plain:1,curtain:.55,fast:.25};   // ASSUMPTION: the share of door air that still gets in. A field test saw 42.5% less gas with a curtain (fact 29); a sealed door leaked 416 of 2,200 cfm (fact 30).
// Heating. Efficiency from the DOE field demonstration (fact 19): 80% for a conventional unit heater, 90% or more for a condensing one. Infrared tubes: ASSUMPTION 85% and a thermostat 5°F lower, because the people feel the heat before the air has it (fact 27 saw 19.5 to 25% less gas).
const HEAT={
 unit80:{name:'Gas unit heaters, 80%',eff:.8,out:720,set:TSET,s:.5,vented:true},       // out: k Btu/h the heaters can deliver. ASSUMPTION: six heaters of 150 k Btu/h input.
 cond93:{name:'Condensing unit heaters, 93%',eff:.93,out:837,set:TSET,s:.5,vented:false},   // sealed combustion, so they take air from outside and vent through a pipe
 tube:{name:'Infrared tube heaters',eff:.85,out:680,set:TSET-5,s:.3,vented:false}};     // ASSUMPTION: eight tubes of 100 k Btu/h input, sealed
const HEAT_LIST=Object.entries(HEAT).map(([k,v])=>[k,v.name]);
// Stratification: 0.5°F for every foot above the floor with nothing mixing the air (fact 26). ASSUMPTION: a tube heater makes 0.3. Big fans bring the
// ceiling down 7.2°F and raise the floor 2.7°F (fact 24): that is about a quarter of the 9.5°F the ceiling had, so they leave 0.12°F a foot.
const FAN_LEFT=.24,MUA_MIX=.85;
const STRAT_COST=.25;                 // ASSUMPTION: with nothing mixing the air, the heaters have to make 25% more heat than they would in a well mixed room: the roof and the leaks at the eaves lose the hottest air. Fans leave 6%. That is a 15% saving, inside the 15 to 21% measured in the field (facts 24 to 26).       // ASSUMPTION: a direct-fired unit throws warm air across the room and mixes it a little (fact 23)
const FAN_KW=1;                       // kW for each HVLS fan. ASSUMPTION: the research file has no fan power (see "Not found")
// Exhaust: nothing, general roof fans (2,000 cfm a welder, the OSHA 1910.252(c)(2) number, fact 5), or an arm at each station (fact 6 to 9).
// 1910.252(c)(2) only asks for that 2,000 cfm where a welder has under 10,000 ft3 of room, or the ceiling is under 16 ft, or walls and partitions
// block cross ventilation. This shop has 480,000 ft3 for six welders (80,000 each) under a 24 ft ceiling, so the rule does not strictly apply here.
// We use 2,000 cfm a welder as the size of a general system. Stainless fume still has to meet the Cr(VI) limit (1910.1026), which is what the test checks.
const VOL_PER=VOL/STATIONS,OSHA_VOL=10000,OSHA_CEIL=16;
const EXH=[['none','None'],['general','General roof fans only'],['arms','An arm at each station']];
const GENERAL=2000*STATIONS;          // cfm
const ARM_FPM=6;                      // cfm per fpm. The OSHA table gives 600 cfm for 100 fpm at the arc when the arm is 10 to 12 in away (fact 6, 7), so 6 cfm for each fpm. ASSUMPTION: welders keep the arm there.
const ARM_MIN=100,ARM_MAX=200;        // fpm at the arc: OSHA says 100 (fact 7); ACGIH says 100 to 200 (fact 8) and NIOSH says above 200 blows the shielding gas away (see the file)
const KW_FAN=.0003;                   // kW for each cfm of exhaust or makeup air. ASSUMPTION: 1.5 in. of static pressure at 60% fan efficiency
// Makeup air. Sized to 110% of the exhaust (Reznor guide, fact 22), and never under the outdoor air that 62.1 asks for. Both heat the air to 68°F (ASSUMPTION).
const MUA=[['none','None'],['direct','Direct-fired'],['indirect','Indirect-fired']],MUA_EFF={direct:.92,indirect:.8},MUA_T=68;   // direct-fired 92% sensible (fact 20). Indirect: ASSUMPTION, a conventional heat exchanger at 80%.
const MUA_KW={direct:.0006,indirect:.0004};   // kW for each cfm. ASSUMPTION: a direct-fired unit pushes harder (fact 23: fan electricity +260%)
// Welding fume. ASSUMPTION: stainless steel, 600 micrograms of Cr(VI) a minute at each station. OSHA PEL 5 µg/m³ (29 CFR 1910.1026, fact 12).
const CR_MIN=600,CR_PEL=5,BZ=2;       // ASSUMPTION: the air at the welder's face is twice the room average
const ARM_EFF=.9;                     // ASSUMPTION: an arm at 100 fpm catches 90% of the fume
// Forklift. Propane engines put out a lot of CO: more than 40,000 ppm at the tailpipe (Iowa, fact 3 case). ASSUMPTION: 0.3 cfm of CO into the room, averaged over the hour.
// Limits: OSHA PEL 50 ppm, NIOSH REL 35 ppm (fact 14). A direct-fired heater may add up to 5 ppm (fact 21, ANSI Z83.4).
const FORK=[['propane','Propane'],['electric','Electric']],CO_FORK=.3,CO_OSHA=50,CO_NIOSH=35,CO_MUA=5;
const BACKDRAFT_DP=.02;               // in. of water below outside. ASSUMPTION: about 5 Pa, where a vented heater starts to spill its flue gas into the room
const BACKDRAFT_CO=20;                // ppm. ASSUMPTION: what a spilling vented heater adds
const STRAT_LIMIT=5;                  // °F. ASSUMPTION: ceiling no more than 5°F warmer than the floor

const START={heat:'unit80',hvls:false,exh:'general',arm:300,mua:'none',dock:'plain',fork:'propane',alarm:false,climate:'reno'};
const GOOD={heat:'cond93',hvls:true,exh:'arms',arm:700,mua:'direct',dock:'fast',fork:'electric',alarm:true,climate:'reno'};
const RANGES={heat:HEAT_LIST.map(x=>x[0]),hvls:[false,true],exh:EXH.map(x=>x[0]),arm:[300,500,700,900,1100,1300,1500],mua:MUA.map(x=>x[0]),dock:DOCK.map(x=>x[0]),fork:FORK.map(x=>x[0]),alarm:[false,true]};

/** The air through the shop, in cfm. Exhaust, makeup, and what leaks. */
function airflow(d){
 const arm=d.exh==='arms'?d.arm:0,E=d.exh==='general'?GENERAL:d.exh==='arms'?STATIONS*d.arm:0;
 const Mk=d.mua==='none'?0:Math.max(1.1*E,OA_REQ),door=DOORS*DOOR_CFM*DOOR_DUTY*DOCK_F[d.dock],b=INF0+door;
 const short=Math.max(0,E-Mk),through=Math.max(E,Mk)+b;   // air through the whole building, and the part pulled in through the cracks
 const dp=(short/(4005*.65*LEAK_AREA))**2;
 return{E,Mk,door,b,short,through,dp,arm,oa:Mk+b+short}
}
/** Slope of the temperature up the wall, °F for each foot. */
const slope=d=>HEAT[d.heat].s*(d.hvls?FAN_LEFT:1)*(d.mua==='direct'?MUA_MIX:1);
/** Air temperature at a height, when the room is held at its set point. */
const tAt=(d,z)=>HEAT[d.heat].set+slope(d)*(z-ZSET);
/** Air at 5 ft when it is warmer than the set point outside. There is no cooling: ASSUMPTION, the shop sits 2°F above the air outside. */
const tIn=(d,T)=>Math.max(HEAT[d.heat].set,T+2);
/** Fume at the welder's face (µg/m³ of Cr(VI)) and the share the arms catch. */
function fume(d,a){
 const v=d.exh==='arms'?d.arm/ARM_FPM:0;   // fpm at the arc
 const eff=d.exh==='arms'?ARM_EFF*(v<ARM_MIN?v/ARM_MIN:v>ARM_MAX?clamp(1-(v-ARM_MAX)/200,.5,1):1):0;
 const room=STATIONS*CR_MIN*(1-eff)/(a.through*.02832);
 return{v,eff,room,bz:room*BZ}
}
/** CO in the room, ppm. */
function co(d,a){
 const q=a.through,fork=d.fork==='propane'?CO_FORK/q*1e6:0,spill=HEAT[d.heat].vented&&a.dp>BACKDRAFT_DP?BACKDRAFT_CO:0,mua=d.mua==='direct'?CO_MUA*a.Mk/q:0;
 return{ppm:fork+spill+mua,fork,spill,mua}
}
function run(d,T){
 const a=airflow(d),h=HEAT[d.heat],s=slope(d);
 const ts=h.set,tb=tIn(d,T)-ts,tc=tAt(d,H)+tb,tm=tAt(d,H/2)+tb,tf=tAt(d,0)+tb;
 const Ii=a.b+a.short,Ie=a.b+Math.max(0,a.Mk-a.E);
 const qEnv=UA.roof*(tc-T)+UA.wall*(tm-T)+UA.floor*(tf-T),qDoor=1.08*a.door*(ts-T);
 const qh=Math.max(0,qEnv+1.08*(a.E*ts+Ie*ts-a.Mk*MUA_T-Ii*T))*(1+STRAT_COST*s/.5),qm=a.Mk?1.08*a.Mk*Math.max(0,MUA_T-T):0;
 const heating=T<ts;
 const delivered=Math.min(qh,h.out*1000),hold=qh>h.out*1000?T+(ts-T)*h.out*1000/qh:ts+tb,therm=heating?(delivered/h.eff+qm/(MUA_EFF[d.mua]||1))/1e5:0;
 const kw=(heating&&d.hvls||d.hvls&&T>=ts?FAN_KW*FANS:0)+KW_FAN*a.E+a.Mk*(MUA_KW[d.mua]||0);
 const f=fume(d,a),c=co(d,a);
 return{T,kw,therm,water:0,cost:kw*PRICE.kwh+therm*PRICE.therm,mode:T<=60?'heat':T>=76?'cool':'mild',
  cfm:a.E,air:{q:a.E},exh:a.E,mua:a.Mk,doorCfm:a.door,short:a.short,dp:a.dp,through:a.through,oaIn:a.oa,
  heatNeed:qh,heatMua:qm,heatDoor:qDoor,qRoof:UA.roof*(tc-T),qWall:UA.wall*(tm-T),qFloor:UA.floor*(tf-T),cap:h.out*1000,got:delivered,tHold:hold,tFloorNow:hold-s*ZSET,tCeil:hold+s*(H-ZSET),tFloor:hold-s*ZSET,tMid:hold+s*(H/2-ZSET),tSet:ts,slope:s,
  fpm:f.v,catch:f.eff,fume:f.bz,co:c.ppm,coFork:c.fork,coSpill:c.spill,coMua:c.mua}
}
/** Gas used for heating, in k Btu for each ft² of floor in a year. */
const eui=d=>{const a=M.annual('shop',d);return(a.therm*100+a.kwh*3.412)/AREA};
const TYP=30.2;                       // kBtu/ft² a year: all warehouses and storage, EIA CBECS 2018 (fact 16). A baseline only: a welding shop is not a warehouse.
/** The checks. Each one names the part to look at. */
function test(d){
 const o=[],add=(id,ok,name,say,part)=>o.push({id,ok,name,say:say.trim(),part});
 const a=airflow(d),Tc=M.climate(d.climate),cold=run(d,Tc.cold),f=fume(d,a),c=co(d,a),h=HEAT[d.heat];
 // Capture. OSHA 29 CFR 1910.252(c)(3): 100 fpm at the arc, which is 600 cfm for a hood 10 to 12 in away. ACGIH 100 to 200 fpm. NIOSH: above 200 fpm blows the shield gas off the weld.
 // Cr(VI) PEL 5 µg/m³, 29 CFR 1910.1026. ASSUMPTION: stainless at 600 µg a minute a station, and the face sees twice the room.
 const capOk=d.exh==='arms'&&f.v>=ARM_MIN&&f.v<=ARM_MAX&&f.bz<=CR_PEL;
 add('capture',capOk,'Fume is caught at the arc',d.exh==='arms'
  ?(capOk?`Each arm pulls ${n0(d.arm)} cfm, which is ${n0(f.v)} fpm at the arc. OSHA asks for 100 fpm. The welder breathes about ${n2(f.bz)} µg/m³ of hexavalent chromium. The limit is 5.`
   :f.v<ARM_MIN?`Each arm pulls ${n0(d.arm)} cfm, which is only ${n0(f.v)} fpm at the arc. OSHA (1910.252) asks for 100 fpm, which is 600 cfm when the arm is a foot away. The welder breathes about ${n2(f.bz)} µg/m³ of hexavalent chromium. The limit is 5.`
   :f.v>ARM_MAX?`Each arm pulls ${n0(d.arm)} cfm, which is ${n0(f.v)} fpm at the arc. Over 200 fpm blows the shielding gas off the weld and makes a bad weld. It also pulls ${n0(a.E)} cfm of warm air out of the shop.`
   :`The arms catch fume, but the welder still breathes about ${n2(f.bz)} µg/m³ of hexavalent chromium. The limit is 5 (29 CFR 1910.1026).`)
  :d.exh==='general'?`Roof fans move ${n0(GENERAL)} cfm, 2,000 cfm a welder. That is the OSHA general rate (1910.252(c)(2)), which applies where a welder has under ${n0(OSHA_VOL)} ft³ of room, the ceiling is under ${OSHA_CEIL} ft, or walls block the cross draft. Here each welder has ${n0(VOL_PER)} ft³ under a ${H} ft ceiling, so that rule does not strictly apply, but the chromium limit does. Roof fans thin the fume out but do not catch it. The welder breathes about ${n2(f.bz)} µg/m³ of hexavalent chromium. The limit is 5. Catch it at the arc.`
  :`Nothing pulls the fume away. It rises into the welder's face. About ${n2(f.bz)} µg/m³ of hexavalent chromium, and the limit is 5 (29 CFR 1910.1026).`,'arm');
 // Makeup air at least as big as the exhaust (shop.md rule 5). ASSUMPTION: a building 0.02 in. of water below outside (5 Pa) spills vented heaters.
 const pOk=a.Mk>=a.E;
 add('pressure',pOk,'Makeup air matches the exhaust',pOk?(a.E?`Makeup air brings in ${n0(a.Mk)} cfm for ${n0(a.E)} cfm of exhaust, about ${n0(a.Mk/a.E*100)}%. Slight pressure inside keeps cold air out of the cracks and flue gas out of the room.`:`Nothing is exhausted, so nothing needs replacing. Makeup air still brings in ${n0(a.Mk)} cfm of fresh air.`)
  :`Exhaust pulls out ${n0(a.E)} cfm and nothing brings it back, so ${n0(a.short)} cfm squeezes in through the cracks. The shop sits ${a.dp.toFixed(3)} in. of water below outside. ${h.vented&&a.dp>BACKDRAFT_DP?'That is enough to pull flue gas back down the vents of the unit heaters and into the room.':'Doors are hard to open and cold air pours in at the floor.'}`,'mua');
 // CO. OSHA PEL 50 ppm (8 hours), NIOSH REL 35 ppm (shop.md fact 14). A propane forklift needs an alarm. ASSUMPTION: alarm at 35 ppm, the Macurco default and the NIOSH limit. OSHA's construction limit is 50 too (29 CFR 1926.55, Appendix A).
 const coOk=c.ppm<=CO_NIOSH&&(d.fork==='electric'||d.alarm);
 add('co',coOk,'Carbon monoxide stays low',coOk?`${n0(c.ppm)} ppm of carbon monoxide in the room. NIOSH asks for 35 and OSHA allows 50 over 8 hours.${d.fork==='electric'?' An electric forklift makes none.':' An alarm at 35 ppm warns people.'}`
  :c.ppm>CO_NIOSH?`${n0(c.ppm)} ppm of carbon monoxide in the room. NIOSH asks for 35 and OSHA allows 50.${d.fork==='propane'?' A propane forklift puts out more than 40,000 ppm at the tailpipe. In Iowa in 1998, 34 of 75 workers at one plant had carbon monoxide poisoning.':''}${c.spill>0?' Flue gas from the unit heaters is spilling into the room too.':''}${d.fork==='propane'?' Switch to an electric forklift.':''}`
  :`${n0(c.ppm)} ppm is under the limit, but a propane forklift can climb past it with one closed door. Put in an alarm that starts the fans at 35 ppm.`,'fork');
 // Stratification: 0.5°F a foot (FacilitiesNet, fact 26). ASSUMPTION: ceiling no more than 5°F warmer than the floor.
 const dT=run(d,Tc.cold).tCeil-run(d,Tc.cold).tFloor,stOk=dT<=STRAT_LIMIT;
 add('strat',stOk,'Heat is not stuck at the ceiling',stOk?`The ceiling is ${n0(cold.tCeil)}°F and the floor is ${n0(cold.tFloor)}°F, ${n0(dT)}°F apart. ${d.hvls?'Big slow fans mix the air. A Toronto warehouse saw 19% less gas with them.':'Tube heaters warm the floor first, so the air stratifies less.'}`
  :`The ceiling is ${n0(cold.tCeil)}°F and the floor is ${n0(cold.tFloor)}°F, ${n0(dT)}°F apart. Warm air rises about ${h.s}°F a foot. The roof loses heat through the hottest air in the room while the welders stand in the coldest. Big slow fans cut the gas bill by 19 to 21% in field tests.`,'hvls');
 // Heat on the coldest night (Reno 8°F). The heaters have to cover envelope, door air, exhaust and makeup air.
 const hOk=cold.heatNeed<=cold.cap,dTc=TSET-Tc.cold,parts={short:1.08*a.short*dTc,door:1.08*a.door*dTc,env:cold.qRoof+cold.qWall+cold.qFloor},big=Object.keys(parts).reduce((x,y)=>parts[y]>parts[x]?y:x);   // the biggest share of the load names the cause
 add('heat',hOk,'Warm on the coldest night',hOk?`At ${n0(Tc.cold)}°F the shop needs ${n0(cold.heatNeed/1000)}k Btu/h from the heaters, and they can make ${n0(cold.cap/1000)}k.${cold.mua?` The makeup air unit heats its own ${n0(cold.mua)} cfm.`:''}`
  :`At ${n0(Tc.cold)}°F the shop needs ${n0(cold.heatNeed/1000)}k Btu/h from the heaters and they can only make ${n0(cold.cap/1000)}k. The shop holds only ${n0(cold.tHold)}°F and the floor sits near ${n0(cold.tFloorNow)}°F. ${big==='short'?`The exhaust pulls out ${n0(a.E)} cfm with ${a.Mk?'too little':'no'} makeup air, so ${n0(a.short)} cfm of ${n0(Tc.cold)}°F air leaks in through the cracks and the heaters have to warm all of it. A makeup air unit heats its own air with its own burner.`:big==='door'?'Door air is the biggest part of it. Faster doors or air curtains keep it out.':'A tall room with a hot ceiling loses most of its heat through the roof.'}`,'heater');
 // ASHRAE 62.1: 10 cfm a person and 0.18 cfm a ft² for general manufacturing (facts 2 and 3). Outdoor air counts when it comes through the makeup unit.
 const oaOk=a.Mk>=OA_REQ;
 add('oa',oaOk,'Enough fresh air for people',oaOk?`Makeup air brings ${n0(a.Mk)} cfm from outside. ASHRAE 62.1 asks for ${n0(OA_REQ)} cfm for ${PEOPLE} people in ${n0(AREA)} ft² (10 cfm a person and 0.18 cfm a ft²).`
  :`ASHRAE 62.1 asks for ${n0(OA_REQ)} cfm of outdoor air: 10 cfm for each of ${PEOPLE} people and 0.18 cfm for each ft². A unit that brings it in on purpose supplies ${n0(a.Mk)}. The rest is luck, whatever leaks in through the doors and cracks.`,'mua');
 // Dock doors. ASSUMPTION: door air should be under 12% of the heating the shop needs on the coldest night. Air curtain: 42.5% less gas in a field test (fact 29).
 const sh=cold.heatDoor/(cold.heatNeed+cold.heatMua),dkOk=sh<=.12;
 add('dock',dkOk,'Dock doors keep the heat in',dkOk?`Air through the dock doors is ${n0(a.door)} cfm and about ${n0(sh*100)}% of the heating on a ${n0(Tc.cold)}°F night.${d.dock==='fast'?' Fast doors are open for seconds.':' '}`
  :`Air through the dock doors is ${n0(a.door)} cfm and about ${n0(sh*100)}% of the heating on a ${n0(Tc.cold)}°F night. We want under 12%. ${d.dock==='plain'?'A plain overhead door is open for minutes every time a truck backs in.':'An air curtain helps, but a fast door shuts the hole.'}`,'dock');
 // Energy: all warehouses use 30.2 kBtu a ft² a year (CBECS 2018, fact 16). Only a baseline: a welding shop is not a warehouse.
 const e=eui(d),eOk=e<=TYP;
 add('energy',eOk,'Energy is at or below typical',eOk?`${n0(e)} kBtu for each ft² a year, heat and fans together. A typical warehouse uses ${n2(TYP)}. A shop with welding is harder than a warehouse, so this is a good number.`
  :`${n0(e)} kBtu for each ft² a year, heat and fans together. A typical warehouse uses ${n2(TYP)}. Look at the roof fans, the makeup air and the dock doors.`,'heater');
 return o
}
/** Chart: the heat the shop needs from its heaters at each outside temperature, and what the heaters can make. Where the lines cross, the floor starts to cool.
    Drawn at every temperature, so a hot day reads "needs 0, can make" the heaters' size instead of "none". */
function curve(d){
 const T=[];for(let t=0;t<=105;t+=2.5)T.push(t);
 return{unit:'k Btu/h',scale:1000,need:T.map(t=>[t,t<HEAT[d.heat].set?run(d,t).heatNeed:0]),give:T.map(t=>[t,HEAT[d.heat].out*1000])}
}
M.register('shop',{start:START,run,test,on:ON,curve,ranges:RANGES});
M.GOOD_shop=GOOD;M.SHOP={AREA,H,STATIONS,PEOPLE,DOORS,FANS,OA_REQ,UA,HEAT,HEAT_LIST,EXH,MUA,DOCK,FORK,GENERAL,ARM_FPM,ARM_MIN,ARM_MAX,CR_PEL,CO_NIOSH,CO_OSHA,TSET,ZSET,airflow,slope,tAt,fume,co,eui,TYP,MUA_T,BACKDRAFT_DP,STRAT_LIMIT};
if(typeof module!=='undefined'&&module.exports)module.exports=M.RUN.shop;
})(typeof window!=='undefined'?window:globalThis);
