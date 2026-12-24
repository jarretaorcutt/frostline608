/* Design the System: cold storage and grocery. A 9,000 ft2 grocery store sits in front of a 8,800 ft2 cold storage warehouse:
   a 35°F cooler, a -10°F freezer, and a loading dock. One machine room serves all of it.
   The numbers come from the public sources in the library group "The industrial park". Where a limit or a size is ours, the comment says ASSUMPTION.
   The default place is Reno, where the summers are hot and that matters for CO2. */
(function(root){
'use strict';
const M=typeof module!=='undefined'&&module.exports?require('../model.js'):root.SystemModel;
const {clamp,PRICE,n0,n2,enth,hum,wet}=M;
const ON=1;                           // runs every hour of the year
// Sizes. Evaporator tons follow the CEC warehouse report (cold.md fact 4): 2.6 tons per 1,000 ft2 of cooler, 3.4 of freezer.
const AREA={store:9000,cooler:4400,freezer:4400,dock:2200},CEIL=24;   // ft2, and clear height in ft
const TONS={cooler:AREA.cooler*2.6/1000,freezer:AREA.freezer*3.4/1000,cases:14};   // cases: ASSUMPTION, 120 ft of medium temp case and 60 ft of low temp case, 14 tons together
const TONS_ALL=TONS.cooler+TONS.freezer+TONS.cases;
const BOX={cooler:35,freezer:-10,dock:40};   // °F. Cooler 35 and freezer -10 to 0 (facts 1 to 3). Dock 40: ASSUMPTION
const CASE={mt:120,lt:48};            // k Btu/h. ASSUMPTION: 120 ft of medium temp case at 1,000 Btu/h per ft, 60 ft of low temp at 800
const INT={freezer:55000,cooler:50000};   // Btu/h. ASSUMPTION: product, lights, forklifts, evaporator fans and defrost heat
const DOORS=4,OPEN_FRAC=.15,DOOR_CFM=3000;   // ASSUMPTION: four 8 by 9 ft dock doors, each open 15% of the hours, 3,000 cfm through one open door at a 40°F difference
const FAN_KW=20;                      // kW. ASSUMPTION: evaporator fans 9, case fans and lights 9, oil pumps and controls 2
const COND_KW=.07;                    // kW of condenser or gas cooler fan for each ton of heat rejected. ASSUMPTION
const STORE={ua:5100,gain:60000,caseCredit:.2};   // ASSUMPTION: walls, roof and fresh air, Btu/h per °F. People, lights, equipment. Cases cool the aisles by 20% of their load.
const HEAT_SET=68;
// Insulation. R values are ASSUMPTION: the research file has no code table for them. A cooler is built a little thinner than a freezer.
const R_F={thin:20,std:30,thick:45},R_C=.8;
const INS=[['thin','Thin (R-20)'],['std','Standard (R-30)'],['thick','Thick (R-45)']];
const REFS={
 r404a:{name:'R-404A',gwp:3922,lb:50},    // GWP: EPA Technology Transitions GWP table. 50 lb per ton: 4,000 lb in a typical store (fact 11), ASSUMPTION
 r448a:{name:'R-448A',gwp:1386,lb:50},    // GWP: same EPA table
 co2:{name:'CO2 (R-744)',gwp:1,lb:30},    // GWP 40 CFR 84.64. 30 lb per ton: ASSUMPTION
 nh3:{name:'Ammonia (R-717)',gwp:1,lb:20},// GWP 40 CFR 84.64. 20 lb per ton: ASSUMPTION
 r290:{name:'Propane (R-290)',gwp:3.3,lb:8}};  // GWP 40 CFR 84.64. 8 lb per ton: ASSUMPTION
const REF_LIST=Object.entries(REFS).map(([k,v])=>[k,v.name]);
const SYS={rack:{name:'Central rack, long piping',charge:1,leak:1,eff:1,rec:null},dist:{name:'Distributed racks',charge:.35,leak:.5,eff:1.03,rec:.7},pack:{name:'Packaged units',charge:.12,leak:.2,eff:.9,rec:0}};   // ASSUMPTION for all of these factors. rec: share of rejected heat a water loop can collect.
const SYS_LIST=Object.entries(SYS).map(([k,v])=>[k,v.name]);
const REC_RACK={r404a:.18,r448a:.18,co2:.75,nh3:.4,r290:.18};   // ASSUMPTION: a rack with an HFC only gives up its hot gas (desuperheat). CO2 runs hot at the top of its cycle (the Sobeys store in Quebec heated nearly the whole building, fact 29).
const DOCK=[['open','Open doors'],['strip','Strip curtains'],['vest','Vestibule and fast doors']],DOCK_EFF={open:0,strip:.8,vest:.95};   // ASSUMPTION: share of the air that stays out
const LEAKS=[['year','Once a year'],['quarter','Every 3 months'],['monitor','Continuous monitor']];
// Leak rates a year. Once a year: EPA's typical store, 25% (fact 11). Quarterly: the average of GreenChill partners, about 14% (EPA recognition slides, October 2024: 13.8 and 14.2%). Monitor: ASSUMPTION, 9%, since 12 GreenChill partners ended under 10%.
const LEAK={year:.25,quarter:.14,monitor:.09};
const BUILT=[['now','2026 to 2031'],['late','2032 or later']];
const LEAK_LIMIT=.2;                  // 40 CFR 84.106 (AIM Act leak repair, 15 lb or more of HFC, from 2026): fix a leak above 20% a year (facts 13, 14)
/* 40 CFR 84.106 leak inspections. Once a commercial refrigeration system has gone over the 20% rate, the rule asks for leak inspections every 3 months
   at 500 lb or more (until four quarters in a row stay under 20%), and once a year from 15 to 500 lb. This mirrors 40 CFR 82.157(g), which EPA's
   Section 608 pages quote. 40 CFR 84.108: commercial refrigeration with 1,500 lb or more of HFC needs an automatic leak detection system, for systems
   installed from 1 Jan 2026, and by 1 Jan 2027 for those installed from 2017 to 2025, audited and calibrated every year (EPA ER&R fact sheet on ALD, Jan 2026).
   The rule covers HFCs (and HFC substitutes with a GWP over 53), so not CO2, ammonia or propane.
   ASSUMPTION: a design that checks only once a year at 500 lb or more fails here. The rule's quarterly schedule starts only after a leak passes 20%,
   but a yearly walk-around is how a plant gets there (EPA's typical store leaks 25%). */
const INSPECT_Q=500,ALD_LB=1500;
const PSM=10000;                      // lb. OSHA PSM and EPA RMP threshold for anhydrous ammonia (fact 20)
/* Propane. UL 60335-2-89 (2nd edition, 2021) lets self-contained commercial refrigeration hold up to 13 times the lower flammable limit of an A3
   refrigerant in one circuit: 500 g, about 1.1 lb, of propane in an open case, and 8 times (about 300 g) in a case with doors (UL Code Authority page).
   Before that the cap was 150 g. So propane works as many small sealed
   units, each with its own circuit. A central rack with hundreds of pounds of propane would need a machinery room built for a flammable gas
   (ASHRAE 15) and a secondary loop to the cases. ASSUMPTION: this model allows propane only as packaged units, each circuit at or under 1.1 lb. */
const FLAM_LIMIT=1.1;                 // lb of propane in one circuit (500 g)
// EPA AIM Act limits on the GWP of a new system (Federal Register 2026-10387, facts 17 and 18). Cold storage: 700 from 27 Jul 2026. Supermarkets: 1,400 from 1 Jan 2027. From 1 Jan 2032 both: 150 at 200 lb or more, else 300.
const gwpLimit=(built,lb)=>built==='late'?(lb>=200?150:300):700;
const START={refr:'r404a',sys:'rack',built:'now',ins:'thin',dock:'open',reclaim:false,leaks:'year',pc:false,climate:'reno'};
const GOOD={refr:'co2',sys:'rack',built:'late',ins:'thick',dock:'vest',reclaim:true,leaks:'monitor',pc:true,climate:'reno'};
const RANGES={refr:REF_LIST.map(x=>x[0]),sys:SYS_LIST.map(x=>x[0]),built:BUILT.map(x=>x[0]),ins:INS.map(x=>x[0]),dock:DOCK.map(x=>x[0]),reclaim:[false,true],leaks:LEAKS.map(x=>x[0]),pc:[false,true]};

/* CO2's critical point is 87.8°F (31.0°C). A gas cooler leaves the gas a few degrees above the outside air, so a CO2 plant goes transcritical when the
   outside air passes about 77 to 80°F (25 to 27°C). ASSUMPTION: 80°F. Below that it condenses like any refrigerant. */
const CO2_TC=80;
/** Cooler COP against the outdoor air, worked out with the CoolProp property library for one plant: coil boiling at 20°F, 5°F of superheat, a 70% compressor.
    HFC, propane and ammonia condense 18°F over the air. They hold their head pressure up on cool days, so nothing is gained below 57°F.
    CO2 condenses 9°F over the air. Once it cannot condense, its gas cooler leaves the gas 5°F over the air, at the best pressure for that day.
    So CO2 ties R-404A near 57°F and falls behind as the air warms. R-448A: ASSUMPTION, 3% over R-404A. */
const COP_AT=[50,57,70,86,95,105,115],COP={r404a:[4.89,4.89,3.73,2.76,2.34,1.94,1.59],r448a:[5.04,5.04,3.84,2.84,2.41,2,1.64],
 r290:[5.23,5.23,4.05,3.08,2.67,2.29,1.97],nh3:[5.32,5.32,4.18,3.26,2.88,2.54,2.25],co2:[6.15,4.91,3.27,2.24,1.8,1.46,1.22]};
/** A real plant loses about a quarter of that to long suction lines, defrost and running part loaded. ASSUMPTION: 0.72, the same for every refrigerant.
    It puts R-404A at 2.0 on an 86°F day (2.1 in fact 28), and the plant you start with a little over EPA's typical store. */
const PLANT=.72;
/** COP at one outdoor temperature. Parallel compression adds 11% to CO2 at 86°F and 20% at 113°F (fact 26) and ASSUMPTION: its gain starts at 40°F. */
function cop(refr,T,pc){
 const A=COP_AT,C=COP[refr],n=A.length-1,t=clamp(T,A[0],A[n]);let i=0;while(i<n-1&&t>A[i+1])i++;
 const base=C[i]+(C[i+1]-C[i])*(t-A[i])/(A[i+1]-A[i]);
 return PLANT*base*(refr!=='co2'||!pc||T<=40?1:T<=86?1+.11*(T-40)/46:1+Math.min(.2,.11+.09*(T-86)/27))
}
/** Heat the box takes in at one outdoor temperature, in Btu/h. */
function boxes(d,T){
 const Rf=R_F[d.ins],Rc=Rf*R_C,sun=clamp((T-40)/50,0,1)*25;   // ASSUMPTION: the roof is 25°F hotter than the air in full sun
 const tf=BOX.freezer,tc=BOX.cooler;
 const f=AREA.freezer*(T+sun-tf)/Rf+3240*(T-tf)/Rf+1920*(tc-tf)/Rf+1320*(BOX.dock-tf)/Rf+AREA.freezer*2/Rf*(50-tf);   // roof, outer walls, wall to the cooler, wall to the dock, floor to the ground
 const c=AREA.cooler*(T+sun-tc)/Rc+1320*(T-tc)/Rc-1920*(tc-tf)/Rc+1320*(BOX.dock-tc)/Rc+1920*(80-tc)/Rc+AREA.cooler*2/Rc*(50-tc);   // the same, and the wall to the freezer takes heat away. The wall to the machine room is at 80°F.
 return{f,c}
}
/** Air that gets in through the dock doors, cfm and Btu/h. The load is the enthalpy the air has to lose on the way to the dock temperature. */
function dock(d,T){
 const dT=Math.abs(T-BOX.dock),cfm=DOORS*OPEN_FRAC*DOOR_CFM*Math.sqrt(Math.max(dT,10)/40)*(1-DOCK_EFF[d.dock]);
 const hOut=enth(T,hum(T,wet(T))),hIn=enth(BOX.dock,hum(BOX.dock,BOX.dock-5));   // outside air as it is, dock air a little drier than saturated
 return{cfm,q:4.5*cfm*Math.max(0,hOut-hIn)}
}
/** Store heating, in Btu/h. */
const heatNeed=T=>Math.max(0,STORE.ua*(HEAT_SET-T)-(STORE.gain-STORE.caseCredit*(CASE.mt+CASE.lt)*1000));
/** Pounds of refrigerant in the plant. */
const charge=d=>TONS_ALL*REFS[d.refr].lb*SYS[d.sys].charge;
const leakRate=d=>LEAK[d.leaks]*SYS[d.sys].leak;
function run(d,T){
 const b=boxes(d,T),dk=dock(d,T),Qf=b.f+INT.freezer,Qc=b.c+INT.cooler+dk.q,Qm=CASE.mt*1000,Ql=CASE.lt*1000;
 const cm=cop(d.refr,T,d.pc)*SYS[d.sys].eff,cl=cm/1.9;   // a freezer takes 1.9 times the power of a cooler for the same cooling (cold.md rule 1)
 const pen=(d.refr==='nh3'?1.04:1)*(d.reclaim&&d.refr!=='co2'?1.03:1);   // ammonia needs a secondary loop to the cases (ASSUMPTION); heat reclaim raises head pressure (ASSUMPTION)
 const Qmt=Qc+Qm,Qlt=Qf+Ql,Q=Qmt+Qlt,W=(Qmt/cm+Qlt/cl)/3412*pen;
 const rej=Q+W*3412,kwFan=FAN_KW+rej/12000*COND_KW;
 const H=heatNeed(T),avail=d.reclaim?rej*(SYS[d.sys].rec===null?REC_RACK[d.refr]:SYS[d.sys].rec):0,used=Math.min(avail,H);
 const kw=W+kwFan,therm=(H-used)/.8/1e5;
 const rate=leakRate(d);
 return{T,kw,therm,water:0,cost:kw*PRICE.kwh+therm*PRICE.therm,mode:T<=60?'heat':T>=76?'cool':'mild',
  cfm:dk.cfm,air:{q:dk.cfm},qFreezer:Qf,qCooler:Qc,qCases:Qm+Ql,qInfil:dk.q,qBox:b.f+b.c,tons:Q/12000,tonsF:Qf/12000,tonsC:Qc/12000,
  copMt:cm,copLt:cl,kwComp:W,kwFan,rej,heatNeed:H,recAvail:avail,recUsed:used,charge:charge(d),leak:rate,
  leakLb:charge(d)*rate,co2e:charge(d)*rate*REFS[d.refr].gwp/2000,dockCfm:dk.cfm}
}
/** What share of a year's store heating the reclaimed heat covers. */
function coverage(d){
 const Y=M.climate(d.climate).YEAR;let need=0,got=0;
 for(const [t,h] of Y){const o=run(d,t);need+=o.heatNeed*h;got+=o.recUsed*h}
 return need?got/need:0
}
/** Electric use in kWh for each ft2 of the store and warehouse together, over a year. Typical: the store's refrigeration is 36% of its energy (EPA, cold.md fact 24) at 232 kBtu/ft2 (CBECS 2018, fact 23),
    and a cold store uses 66.2 kWh per m3 a year (fact 30). */
const M3=AREA.cooler*2*CEIL*.0283168,TYP=(.36*232/3.412*AREA.store+66.2*M3)/(AREA.store+AREA.cooler+AREA.freezer);
const eui=d=>M.annual('cold',d).kwh/(AREA.store+AREA.cooler+AREA.freezer);
/** The checks. Each one names the part to look at. */
function test(d){
 const o=[],add=(id,ok,name,say,part)=>o.push({id,ok,name,say:say.trim(),part});
 const R=REFS[d.refr],gw=R.gwp<10?String(R.gwp):n0(R.gwp),lb=charge(d),lim=gwpLimit(d.built,lb),Tc=M.climate(d.climate),hot=run(d,Tc.hot),pc=v=>n0(v*100);
 // EPA AIM Act, Technology Transitions (Federal Register 2026-10387): cold storage 700 from 27 Jul 2026, supermarkets 1,400 from 1 Jan 2027, then 150 or 300 from 1 Jan 2032.
 const gwpOk=R.gwp<=lim;
 const HIST=' The 2023 rule set 150 or 300. EPA\u2019s rule of 26 May 2026 (Federal Register 2026-10387, effective 27 Jul 2026) relaxed that to 700 for cold storage until 1 Jan 2032, and to 1,400 for supermarkets from 1 Jan 2027.';
 add('gwp',gwpOk,'Refrigerant is under the EPA limit',gwpOk?`${R.name} has a GWP of ${gw}. The EPA limit for a new system installed ${d.built==='late'?'in 2032 or later is '+lim+' ('+(lb>=200?'200 lb or more':'under 200 lb')+')':'now is 700 for cold storage'}. ${R.gwp<=3.3?'Natural refrigerants are not limited.':''}${HIST}`
  :`${R.name} has a GWP of ${gw}. For a new system installed ${d.built==='late'?'in 2032 or later':'now'}, the EPA limit is ${lim}${d.built==='late'?' ('+(lb>=200?'150 at 200 lb or more':'300 under 200 lb')+')':' for cold storage (supermarkets get 1,400 from 2027, but this building has both)'}. Pick a refrigerant that fits, such as CO2 or ammonia.${HIST}`,'rack');
 // 40 CFR 84.106: HFC appliance of 15 lb or more must be repaired when it leaks 20% in 12 months. Typical store 25% (EPA GreenChill); GreenChill partners about 14%.
 const rate=leakRate(d),hfc=d.refr==='r404a'||d.refr==='r448a',needAld=hfc&&lb>=ALD_LB&&d.leaks!=='monitor',needQ=hfc&&lb>=INSPECT_Q&&d.leaks==='year',leakOk=rate<=LEAK_LIMIT&&!needAld&&!needQ;
 const ruleNote=hfc?(lb>=ALD_LB?` At ${n0(lb)} lb of HFC, 40 CFR 84.108 asks a plant installed in 2017 or later for an automatic leak detection system, checked every year.`:lb>=INSPECT_Q?` At ${n0(lb)} lb, once a leak passes 20% the rule asks for an inspection every 3 months.`:''):'';
 add('leak',leakOk,'Leaks stay under 20% a year',leakOk?`${pc(rate)}% a year is about ${n0(lb*rate)} lb of ${R.name} out of ${n0(lb)} lb. The EPA trigger is 20%.${ruleNote} ${d.leaks==='monitor'?'A monitor finds a leak in days, so it stays small.':'GreenChill partners average about 14%.'}`
  :needAld?`${n0(lb)} lb of ${R.name} is 1,500 lb or more, so 40 CFR 84.108 asks for an automatic leak detection system: a monitor that reads all the time, audited and calibrated every year. It applies to systems installed from 1 Jan 2026. Those installed from 2017 to 2025 have until 1 Jan 2027. ${d.leaks==='quarter'?'Checks every 3 months by hand are not enough here.':'A check once a year is far from it.'} At ${pc(rate)}% a year this plant loses about ${n0(lb*rate)} lb.`
  :needQ?`${n0(lb)} lb of ${R.name} is 500 lb or more. Once a leak passes 20% in a year, 40 CFR 84.106 asks for an inspection every 3 months until four quarters in a row stay under it. A check once a year is how a plant gets there: a typical store leaks 25% a year. At ${pc(rate)}% this plant loses about ${n0(lb*rate)} lb. Check every 3 months or add a monitor.`
  :`${pc(rate)}% a year is about ${n0(lb*rate)} lb of ${R.name} out of ${n0(lb)} lb. ${hfc?'The EPA rule (40 CFR 84.106) says repair an HFC system within 30 days when it loses more than 20% in a year.':'The EPA repair rule is written for HFCs, but a leak of this size is still lost product and lost money.'} A typical store leaks 25% a year. Check more often, or keep the lines short.`,'leakdet');
 // Propane: 500 g a circuit, UL 60335-2-89 (see FLAM_LIMIT). Ammonia: OSHA PSM and EPA RMP start at 10,000 lb (not for retail), but the general duty to prevent a release has no lower limit. EPA, Accident Prevention and Response Manual for Anhydrous Ammonia Refrigeration System Operators, 2015: smelled at 5 to 50 ppm. IDLH 300 ppm: EPA ammonia alert, 2001.
 let safeOk=true,safeSay;
 if(d.refr==='nh3'){const bad=d.sys!=='rack'||d.leaks!=='monitor';safeOk=!bad;
  safeSay=bad?(d.sys!=='rack'?'Ammonia stays in one machine room with a secondary loop to the cases. It cannot run out to cases and packaged units where shoppers walk.':`${n0(lb)} lb of ammonia is under the 10,000 lb line that starts OSHA PSM, but EPA's duty to prevent a leak holds for any amount. People smell ammonia somewhere between 5 and 50 ppm, and 300 ppm is immediately dangerous to life. Add a continuous monitor.`):`${n0(lb)} lb of ammonia is under the 10,000 lb line that starts OSHA PSM. It stays in a machine room with a monitor, and a glycol or CO2 loop carries the cold out to the cases.`}
 else if(d.refr==='r290'){const circ=Math.ceil(lb/FLAM_LIMIT),bad=d.sys!=='pack';safeOk=!bad;safeSay=bad?`${n0(lb)} lb of propane burns, and ${d.sys==='rack'?'a central rack puts it all in one machine room':'distributed racks still hold tens of pounds each'}. The safety standard for self-contained cases (UL 60335-2-89) allows up to 500 g, about ${FLAM_LIMIT} lb, in one circuit of an open case and about 300 g in a case with doors. A big propane charge needs a machinery room built for a flammable gas and a secondary loop to the cases. Use packaged units instead.`:`${n0(lb)} lb of propane, split across ${n0(circ)} or more sealed circuits of ${FLAM_LIMIT} lb (500 g) or less, the most UL 60335-2-89 allows in an open self-contained case (cases with doors: about 300 g). It burns, so each circuit holds only a little.`}
 else safeSay=d.refr==='co2'?`CO2 does not burn and its GWP is 1, but it is not harmless: it displaces air, and it is toxic at high concentration (OSHA limit 5,000 ppm over a shift; 40,000 ppm is immediately dangerous to life). A leak in a closed machine room needs a detector, an alarm and ventilation (ASHRAE 15). It works at 1,000 psi or more, so the lines are built heavy.`:`${R.name} is not flammable and is low in toxicity at this charge. The danger is its GWP, which the first check covers.`;
 add('safe',safeOk,'Dangerous gas stays contained',safeSay,'mroom');
 // Fact 26: a CO2 booster starts losing efficiency near 57°F (14°C), and parallel compression adds 11% at 86°F. CO2 goes transcritical above about 80°F (CO2_TC). Fact 27: +2°C raises a year's electricity by about 5%.
 const co2Ok=d.refr!=='co2'||d.pc||Tc.hot<=CO2_TC,cp=cop('co2',Tc.hot,d.pc),cpo=cop('co2',Tc.hot,false),cp57=cop('co2',57,false);
 add('co2',co2Ok,d.refr==='co2'?'CO2 holds up on a hot day':'Heat rejection holds up on a hot day',d.refr==='co2'
  ?(co2Ok?(Tc.hot<=CO2_TC&&!d.pc?`${Tc.name} reaches ${n0(Tc.hot)}°F, under the ${CO2_TC}°F or so where CO2 goes transcritical, so a plain booster keeps condensing.`:`${Tc.name} reaches ${n0(Tc.hot)}°F. CO2's critical point is 87.8°F, so above about ${CO2_TC}°F outside a CO2 plant runs transcritical. A plain booster's COP falls from ${n2(cp57)} at 57°F to ${n2(cpo)} on that day. Parallel compression lifts that to ${n2(cp)}.`)
   :`${Tc.name} reaches ${n0(Tc.hot)}°F. CO2's critical point is 87.8°F (31°C), so above about ${CO2_TC}°F outside the gas cooler cannot condense it and the plant runs transcritical. A plain booster's COP falls from ${n2(cp57)} at 57°F to ${n2(cpo)} on that day. Parallel compression adds about 11% at 86°F and 20% at 113°F.`)
  :`${R.name} loses about ${((1-cop(d.refr,105)/cop(d.refr,86))/19*100).toFixed(1)}% of its COP for each degree above 86°F. At ${n0(Tc.hot)}°F its COP is ${n2(hot.copMt)} for the cooler. CO2 would drop to ${n2(cpo)}, so a CO2 plant in ${Tc.name} needs parallel compression.`,'cond');
 // ASSUMPTION: typical energy is the store's refrigeration (36% of 232 kBtu/ft2, EPA and CBECS 2018) plus a cold store (66.2 kWh/m3, IIR), over all refrigerated and store floor.
 const e=eui(d);
 add('energy',e<=TYP,'Energy is at or below typical',e<=TYP?`${n2(e)} kWh for each square foot a year for refrigeration. A typical store and cold store together use about ${n2(TYP)}. Refrigeration is 36 to 56% of a store's energy.`
  :`${n2(e)} kWh for each square foot a year for refrigeration. A typical store and cold store together use about ${n2(TYP)}. Refrigeration is 36 to 56% of a store's energy, so look at insulation, the dock and how hot a day your plant can handle.`,'rack');
 // ASSUMPTION: the reclaimed heat should cover 70% of a year's store heating. The Sobeys store in Quebec heated nearly the whole building from its CO2 rack (419 kW).
 const cov=coverage(d),recOk=d.reclaim&&cov>=.7;
 add('reclaim',recOk,'Waste heat heats the store',recOk?`Heat from the rack covers ${pc(cov)}% of a year's store heating. A CO2 store in Quebec heated nearly the whole building this way.`
  :!d.reclaim?'The rack throws all its heat out of the roof while the store burns gas to stay warm. A pipe from the rack to the store\u2019s heating coil puts it to use.'
  :`Heat reclaim covers only ${pc(cov)}% of a year's store heating. We want 70%. ${d.sys==='pack'?'Packaged units each throw their heat out on their own, so there is nothing to collect.':'A rack with an HFC only gives up its hottest gas. CO2 or a water loop collects far more.'}`,'reclaim');
 // ASSUMPTION: dock door air should be under 5% of the refrigeration load on the hot design day.
 const sh=hot.qInfil/(hot.qFreezer+hot.qCooler+hot.qCases),dockOk=sh<=.05;
 add('dock',dockOk,'Dock doors keep the cold in',dockOk?`Air through the dock doors is ${n0(hot.dockCfm)} cfm and ${pc(sh)}% of the refrigeration load on a ${n0(Tc.hot)}°F day.`
  :`Air through the dock doors is ${n0(hot.dockCfm)} cfm and ${pc(sh)}% of the refrigeration load on a ${n0(Tc.hot)}°F day. Warm wet air also frosts the coils and ices the floor. We want under 5%. ${d.dock==='open'?'Open doors let it pour in.':'Strip curtains still leak. A vestibule with fast doors keeps most of it out.'}`,'dock');
 return o
}
/** Chart: the store's heating, and the heat the rack can hand it. Drawn at every temperature, so a hot day reads "needs 0, can make" the heat the rack
    has to spare (or 0 with reclaim off) instead of "none". */
function curve(d){
 const T=[];for(let t=0;t<=105;t+=2.5)T.push(t);
 return{unit:'k Btu/h',scale:1000,need:T.map(t=>[t,run(d,t).heatNeed]),give:T.map(t=>[t,run(d,t).recAvail])}
}
M.register('cold',{start:START,run,test,on:ON,curve,ranges:RANGES});
M.GOOD_cold=GOOD;M.COLDSTORE={CO2_TC,INSPECT_Q,ALD_LB,AREA,CEIL,TONS,TONS_ALL,BOX,CASE,REFS,REF_LIST,SYS,SYS_LIST,INS,DOCK,LEAKS,BUILT,LEAK,LEAK_LIMIT,PSM,FLAM_LIMIT,STORE,cop,boxes,dock,heatNeed,charge,leakRate,coverage,gwpLimit,eui,TYP,R_F};
if(typeof module!=='undefined'&&module.exports)module.exports=M.RUN.cold;
})(typeof window!=='undefined'?window:globalThis);
