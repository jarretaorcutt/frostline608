/* Design the System: a restaurant kitchen. A 3,000 ft2 restaurant with a 16 ft hood over a fryer, range, griddle and charbroiler.
   The numbers come from the public sources in the library group "The industrial park". Where a limit is ours, the comment says ASSUMPTION.
   Where the International Mechanical Code (IMC) and California's code differ, this file uses the IMC. */
(function(root){
'use strict';
const M=typeof module!=='undefined'&&module.exports?require('../model.js'):root.SystemModel;
const {clamp,PRICE,n0,n2}=M;
const LEN=16;                         // feet of hood, over the whole cooking line
const ON=.458;                        // ASSUMPTION: open 11 hours a day, every day, is 4,015 of 8,760 hours
const DUTY=[['light','Light'],['medium','Medium'],['heavy','Heavy'],['xheavy','Extra heavy (wood or charcoal)']],HOODS=[['wall','Wall canopy'],['island','Island canopy'],['back','Backshelf']];
/* Minimum exhaust in cfm per linear foot of hood for unlisted hoods, light / medium / heavy / extra-heavy duty. null: not allowed.
   Source: IMC 2015 and 2021 sec. 507.5, "Capacity of hoods" (ICC; UpCodes). The 2024 IMC renumbered it 507.2.10 (rates unchanged).
   Backshelf (pass-over): 250 / 300 / 400 / not allowed. Only extra-heavy duty, solid fuel such as wood or charcoal, bars a backshelf hood.
   Extra-heavy duty: wall canopy 550, single island 700. Those 550 and 700 are the extra-heavy-duty numbers in the California Mechanical Code too
   (CMC/UMC Table 508.5.x, quoted in county hood data sheets), not a California heavy-duty number: for these hoods the CMC and the IMC list the same rates.
   An earlier version of this file said California asked 550/700 over heavy duty. That was wrong. */
const IMC={wall:[200,300,400,550],island:[400,500,600,700],back:[250,300,400,null]};
const DI={light:0,medium:1,heavy:2,xheavy:3};
const req=d=>IMC[d.hood][DI[d.duty]];
/* NFPA 96 Table 12.4 (2021 and 2024 editions; it was Table 11.4 in 2017): how often to INSPECT for grease. It goes by fuel and by how much is cooked, not by the hood duty of the mechanical code.
   Solid fuel every month, high volume (charbroil, wok, 24 hours) every 3, moderate every 6. Once a year is only for low-volume places such as churches and seasonal kitchens.
   This restaurant is open all day every day, so even its light menu counts as moderate. What the inspection finds decides when to clean. */
const MONTHS={month:1,quarter:3,half:6,year:12},NEED={light:6,medium:6,heavy:3,xheavy:1},COOKS={light:'a light menu, cooked all day',medium:'moderate-volume cooking',heavy:'high-volume cooking such as charbroiling',xheavy:'solid fuel'};
const CLEAN=[['month','Every month'],['quarter','Every 3 months'],['half','Every 6 months'],['year','Once a year']];
const TEMPER=[['none','None'],['heat','Heated'],['both','Heated and cooled']];
// ASSUMPTION: gas input under the hood, Btu per hour, for a 16 ft line. A heavy line adds a charbroiler. Extra heavy: a wood-fired grill and broilers, its fuel counted as heat input.
const INPUT={light:150000,medium:300000,heavy:400000,xheavy:500000};
// Radiant share of appliance energy is 15 to 45% (ASHRAE Fundamentals ch. 29). ASSUMPTION: 30%, with the line at 40% of its input on average, plus 8,000 Btu/h from people, lights and the dish machine.
const gain=d=>INPUT[d.duty]*.4*.3+8000;
const UA=600;                         // ASSUMPTION: the kitchen's walls and roof, Btu per hour per degree F
const DCKV_FLOW=.7;                   // ASSUMPTION: with demand control the hood averages 70% of full flow. Fan power then falls about half (SCE and PG&E field tests: 37 to 68%).
// Makeup air is held at 65°F in winter and 68°F in summer. ASSUMPTION. Fisher (ASHRAE) prices heating makeup air to 55°F and to 68°F.
const HEAT_TO=65,COOL_TO=68;
const COLDLIM=55;                     // ASSUMPTION: air colder than 55°F lands on the cooks as a draft
const ROOMLO=64,ROOMHI=79;            // 18 to 26 °C for kitchens, DIN 33403-3, quoted in an HVAC reference. A European source: we found no US kitchen limit.
const DPMAX=.02;                      // NFPA 96 sec. 8.3.1 (2021 ed. second draft text; also Accurex white paper, UMC 511.3): kitchen no more than 0.02 in. w.c. negative to the rooms around it. About 5 Pa.
const OPEN=3.5;                       // ASSUMPTION: ft2 of doors, pass-through and gaps that air squeezes through to reach the kitchen
const dining=T=>T<70?72:75;

const START={hood:'wall',duty:'heavy',rate:250,mua:50,temper:'none',dckv:false,clean:'year',supp:false};
/** The air in and out at one outside temperature. f is how hard the hood is pulling: 1 at full cooking. */
function air(d,T,f=1){
 const E=d.rate*LEN*f,M=E*d.mua/100,X=E-M,td=dining(T);
 const tm=d.temper==='none'?T:d.temper==='heat'?Math.max(T,HEAT_TO):T<HEAT_TO?HEAT_TO:T>COOL_TO?COOL_TO:T;
 const Q=gain(d),tk=(Q+1.08*(M*tm+X*td)+UA*T)/(1.08*E+UA);
 const dp=(X/(4005*.65*OPEN))**2;      // inches of water, from the air that squeezes in through the openings
 return{E,M,X,tm,td,tk,dp}
}
function run(d,T){
 const full=air(d,T),f=d.dckv?DCKV_FLOW:1,a=air(d,T,f),r=req(d),eff=d.rate*(1-Math.min(.3,3*full.dp));
 const hot=T<=60?'heat':T>=76?'cool':'mild';
 const heatM=1.08*a.M*(d.temper==='none'?0:Math.max(0,a.tm-T)),heatX=1.08*a.X*Math.max(0,a.td-T);
 const coolM=1.08*a.M*Math.max(0,T-a.tm),coolX=1.08*a.X*Math.max(0,T-a.td);
 const kwFan=.28*full.E/1000*f*f+.11*full.M/1000*f*f,kwCool=(coolM+coolX)/10/1000,therm=(heatM/.9+heatX/.8)/1e5,kw=kwFan+kwCool;
 return{T,kw,therm,water:0,cost:kw*PRICE.kwh+therm*PRICE.therm,mode:hot,
  cfm:full.E,air:{q:a.E},mua:full.M,transfer:full.X,mTemp:full.tm,inlet:full.tk,room:full.tk,dp:full.dp,flow:f,req:r,
  spill:r?clamp(1-eff/r,0,.9):.9,heatMua:heatM,coolMua:coolM,kwFan,kwCool}
}
/** The checks. Each one names the part to look at. */
function test(d){
 const o=[],E=d.rate*LEN,r=req(d),hot=air(d,95),cold=air(d,10),dp=cold.dp,add=(id,ok,name,say,part)=>o.push({id,ok,name,say:say.trim(),part});
 const hn={wall:'wall canopy',island:'island canopy',back:'backshelf'}[d.hood],dn=d.duty==='xheavy'?'extra-heavy':d.duty;
 add('capture',r!==null&&d.rate>=r,'The hood catches the smoke',r===null?`A ${hn} hood is not allowed over extra-heavy-duty cooking (wood or charcoal). The IMC (2021 sec. 507.5) has no rate for it. Pick a canopy.`:d.rate>=r?`${d.rate} cfm for each foot of hood is ${n0(E)} cfm. The IMC (2021 sec. 507.5) asks for ${r} for a ${dn}-duty ${hn}. California's mechanical code lists the same rate.`:`${d.rate} cfm for each foot of hood is only ${n0(E)} cfm. The IMC (2021 sec. 507.5) asks for ${r} for a ${dn}-duty ${hn}, which is ${n0(r*LEN)} cfm. Smoke and grease roll out past the hood into the room.`,'hood');
 const top=r===null?IMC.wall[DI[d.duty]]:r;   // a backshelf hood that is not allowed is judged against the wall canopy rate
 add('waste',d.rate<=top*1.4,'Not pulling too much',d.rate<=top*1.4?`${n0(E)} cfm is ${n2(E/(top*LEN))} times the code minimum. More air than that costs money without catching more smoke.`:`${n0(E)} cfm is ${n2(E/(top*LEN))} times the code minimum. Past about 1.4 times, you pay for fans and for heating and cooling air that does not improve capture. A field study found exhaust alone does not predict capture well.`,'fan');
 add('pressure',dp<=DPMAX,'Doors still open',dp<=DPMAX?`The kitchen sits ${dp.toFixed(3)} in. of water below the rooms around it. NFPA 96 (sec. 8.3.1) says no more than 0.02. You can open the back door.`:`The kitchen sits ${dp.toFixed(3)} in. of water below the rooms around it. NFPA 96 (sec. 8.3.1) says no more than 0.02. Only ${d.mua}% of the air is replaced on purpose, so the rest is pulled through the door cracks and the hood loses grip.`,'door');
 const big=E>5000,ok=!big||d.dckv;
 add('dckv',ok,'Demand ventilation',!big?`${n0(E)} cfm is under 5,000, so the energy code does not ask for demand control.`:d.dckv?`Over 5,000 cfm (${n0(E)} here), ASHRAE 90.1 and the IECC ask for a way to cut waste. Sensors slow the fans when nothing is cooking, and field tests cut fan energy about half.`:`${n0(E)} cfm is over 5,000. ASHRAE 90.1 and the IECC ask for demand control, transfer air or heat recovery. Without one, the fans run full speed all day, even at 3 p.m.`,'dckv');
 const need=NEED[d.duty],gm=MONTHS[d.clean];
 add('grease',gm<=need,'Grease in the duct',gm<=need?`${d.clean==='month'?'Every month':d.clean==='quarter'?'Every 3 months':d.clean==='half'?'Every 6 months':'Once a year'} is often enough to inspect the duct for ${COOKS[d.duty]}. NFPA 96 (2021/2024, Table 12.4) asks for every ${need===1?'month':need+' months'}. If the inspection finds too much grease, clean it then.`:`NFPA 96 (2021/2024, Table 12.4) asks for an inspection every ${need===1?'month':need+' months'} for ${COOKS[d.duty]}, and a cleaning when it finds too much grease.${d.clean==='year'?' Once a year is only for low-volume places like churches and seasonal kitchens.':''} ${CLEAN.find(c=>c[0]===d.clean)[1]} lets grease and creosote pile up in the duct until a flare-up lights it. Kitchen duct fires burn whole buildings.`,'duct');
 const cd=d.mua>0&&cold.tm<COLDLIM,ok2=!cd&&cold.tk>=ROOMLO&&hot.tk<=ROOMHI;
 add('comfort',ok2,'Makeup air is comfortable',cd?`Makeup air arrives at ${n0(cold.tm)}°F on a ${M.COLD}°F day. It lands on the cooks like a draft. Heat it.`:cold.tk<ROOMLO?`The kitchen sits at ${n0(cold.tk)}°F on a ${M.COLD}°F day. The goal is ${ROOMLO}°F or more.`:hot.tk>ROOMHI?`The kitchen reaches ${n0(hot.tk)}°F on a ${M.HOT}°F day. The goal is ${ROOMHI}°F or less. ${d.temper==='both'?'Send more of the air through the makeup unit.':'Makeup air that is cooled helps a lot.'}`:`${n0(cold.tk)}°F at ${M.COLD}°F outside and ${n0(hot.tk)}°F at ${M.HOT}°F. Makeup air is ${n0(cold.tm)}°F and ${n0(hot.tm)}°F at the unit. The goal is ${ROOMLO} to ${ROOMHI}°F.`,'mua');
 add('fire',d.supp,'Fire suppression',d.supp?'Wet chemical nozzles aim at the fryers, griddle and duct. They are listed to UL 300 and tied to the gas shutoff.':'No fire system. NFPA 96 asks for automatic suppression listed to UL 300 over every grease appliance, plus a gas shutoff.','supp');
 return o
}
/** Chart: heat the replacement air needs on the way in, and what the makeup unit supplies. Where the lines part, the room takes the rest. */
function curve(d){
 const T=[];for(let t=0;t<=105;t+=2.5)T.push(t);const E=d.rate*LEN;
 const need=t=>t<68?1.08*E*(72-t):t>78?1.08*E*(t-75):null,give=t=>{const a=air(d,t),m=1.08*a.M;return t<68?(d.temper==='none'?0:m*Math.max(0,a.tm-t)):t>78?(d.temper==='both'?m*Math.max(0,t-a.tm):0):null};
 return{unit:'k Btu/h',scale:1000,need:T.map(t=>[t,need(t)]),give:T.map(t=>[t,give(t)])}
}
const GOOD={hood:'wall',duty:'heavy',rate:400,mua:90,temper:'both',dckv:true,clean:'quarter',supp:true};
const RANGES={hood:HOODS.map(x=>x[0]),duty:DUTY.map(x=>x[0]),rate:[100,200,300,400,500,600,700],mua:[0,25,50,80,100],temper:TEMPER.map(x=>x[0]),dckv:[false,true],clean:CLEAN.map(x=>x[0]),supp:[false,true]};
M.register('kitchen',{start:START,run,test,on:ON,curve,ranges:RANGES});
M.GOOD_kitchen=GOOD;M.KITCHEN={LEN,IMC,HOODS,DUTY,CLEAN,TEMPER,NEED,MONTHS,req,air,gain,HEAT_TO,COOL_TO,ROOMLO,ROOMHI,DPMAX,OPEN};
if(typeof module!=='undefined'&&module.exports)module.exports=M.RUN.kitchen;
})(typeof window!=='undefined'?window:globalThis);
