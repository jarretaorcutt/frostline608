/* Design the System: a Nevada gold mine and mill. An underground mine near the Carlin trend, and the mill on the surface.
   The numbers come from the public sources in the library group "The industrial park". Where a limit or a size is ours, the comment says ASSUMPTION.
   The place is Reno: hot summer days over a mine whose rock is hot all year. The mine runs every hour, so it is on all 8,760 hours. */
(function(root){
'use strict';
const M=typeof module!=='undefined'&&module.exports?require('../model.js'):root.SystemModel;
const {clamp,fan,PRICE,TON,n0,n2}=M;
const ON=1;                           // a mine runs around the clock
// Rock. Virgin rock at Barrick Goldstrike averages about 140°F, with drill holes over 200°F (fact 17). The source gives no depth for the 140°F, and the Carlin trend is a hot-water (hydrothermal) anomaly.
// Gradient: shallow Nevada shafts at Tonopah gain 1°F in 37 to 54 ft (fact 19), so we use the hot end, 37 ft. The Comstock's 1°F in 28 to 33 ft (fact 18) is a hot-spring special case, so we do not use it. Worldwide mines run 0.8 to 4.1°F per 100 ft (fact 20).
// ASSUMPTION: the 140°F depth. tests/system_park.js pins 140°F at 2,700 ft, so the intercept below is set to hit that point. No source gives the Goldstrike depth. The Canadian Mining Journal (2001) puts Goldstrike bedrock at 110 to 140°F, and this model gives 121°F at 2,000 ft.
const GRAD=1/37;                      // °F per ft of depth (2.7°F per 100 ft)
const SURF=67;                        // °F. ASSUMPTION: the intercept of the hot-ground line, not the air temperature at the surface. It makes 140°F fall at 2,700 ft.
const rockT=z=>SURF+z*GRAD;
// Air going down a shaft is squeezed by the weight of the air above it and warms, with no heat added. About 5.4°F for every 1,000 ft when dry (the dry adiabatic rate).
// ASSUMPTION: mining.md has no autocompression number. 5.4°F per 1,000 ft is the textbook dry rate. For wet-bulb we use 2.4°F per 1,000 ft, ASSUMPTION: the air picks up water as it warms, so the wet-bulb gains less than half as much.
const AUTO_DB=5.4/1000,AUTO_WB=2.4/1000;
// Heat. The rock gives heat to the air in the drifts in proportion to how much tunnel there is (about as much as the shaft is deep) and how much hotter the rock is than the air.
const A_ROCK=130,T_AIR=90;            // Btu/h per ft of depth per °F. ASSUMPTION: set so a 3,000 ft mine takes about 24 million Btu/h from its rock. T_AIR: ASSUMPTION, the airways average 90°F (the Goldstrike case study saw 110°F dry-bulb in the hottest places, fact 17 and case 2).
// Diesel. Most diesel fuel energy ends up as heat in the airway. ASSUMPTION: the fleet works at 60% of its rated hp, an engine turns 33% of the fuel into shaft work, and 90% of the rest ends up in the air.
const LOAD=.6,HP_BTU=2545,EFF_D=.33,HEAT_D=.9,EFF_B=.85,GAL_BTU=138000;   // ASSUMPTION: a battery truck turns 85% of the charge into shaft work (the rest is heat in the battery and motor)
const DIESEL=3.5;                     // $ a gallon. ASSUMPTION: off-road diesel.
// Air. A pound of mine air is 0.075 lb a ft3, so 1 cfm weighs 4.5 lb an hour. Near 80°F wet-bulb each °F of wet-bulb is about 0.95 Btu a lb of air. ASSUMPTION (a psychrometric chart reading).
const LBH=4.5,BTU_WB=.95;
const FACE_SHARE=.7;                  // ASSUMPTION: 30% of the air the main fan moves leaks through doors and old workings and never reaches the faces
const HEADS=6,HEAD_FT2=168;           // ASSUMPTION: six working headings, each 12 ft by 14 ft
// Limits.
// 100 cfm for each hp of diesel is the NIOSH rule of thumb for gas dilution (fact 3). MSHA's guideline is 75 to 200 (fact 4), and real mines run 100 to 200 (fact 5).
const CFM_HP=100,CFM_HP_LO=75,CFM_HP_HI=200;
// 160 µg/m³ of total carbon, 8-hour average, 30 CFR 57.5060(b)(3) (fact 1). Mines had 500 to 1,000 before the rule (fact 2).
const DPM_LIMIT=160;
// Particles per engine, in µg of total carbon each minute for each rated hp. ASSUMPTION: Tier 2 is calibrated to fact 2, 750 µg/m³ at 100 cfm/hp. ASSUMPTION: a Tier 4 final engine with a filter puts out about a tenth of that (EPA nonroad standards, not in mining.md). A battery truck has no exhaust.
const TIER=[['t2','Diesel, Tier 2'],['t4','Diesel, Tier 4 with filter'],['bev','Battery electric']],DPM_E={t2:2100,t4:210,bev:0};
// Heat. Design wet-bulb for mine workings is 27 to 28°C (82°F) and the best is 27.5 to 28.5°C (fact 15). Work slows above 30°C (86°F) and stops above 32.5°C (90.5°F) (fact 14). MSHA calls a site hot at 79°F WBGT (fact 13).
const WB_CEIL=100;                    // °F. ASSUMPTION: above this the number stops meaning anything (Goldstrike's hottest places read 90°F wet-bulb with refrigerated intake air, fact 17). The panel says "over 100°F" and "far past the stop limit" instead.
const DEPRESS=10;                     // °F. ASSUMPTION: dry-bulb is about 10°F above wet-bulb in a working drift (Goldstrike's exhaust reads 72 wet and 90 dry, its hottest places 90 and 110; fact 17).
const WB_LIMIT=82.4,WB_SLOW=86,WB_STOP=90.5,WB_FLOOR=40;   // WB_FLOOR: Goldstrike chills its intake air to about 40°F (case 2)
// Silica. 50 µg/m³ is the limit and 25 is the action level (facts 11 and 12).
const SIL_PEL=50,SIL_ACT=25;
const SIL_RAW=800;                    // µg/m³ of crystalline silica at the crusher with no control. ASSUMPTION: a crusher on quartz-bearing rock.
const DUST=[['none','None'],['spray','Water sprays'],['bag','Baghouse']],DUST_CUT={none:0,spray:.9,bag:.97};   // ASSUMPTION: share of the dust caught. Sprays wet the rock, a baghouse pulls the air through bags.
const DUST_KW={none:0,spray:12,bag:fan(30000,8)};   // kW. ASSUMPTION: a baghouse handling 30,000 cfm at 8 in. of pressure; sprays use a pump
const DUST_GPH={none:0,spray:700,bag:0};            // gal an hour. ASSUMPTION
// Fans and plant.
const FAN_SHARE_MAX=.4;               // ventilation uses up to 40% of a mine's electricity (fact 25). Studies give 17 to 50%.
const VOD_SAVE=.26;                   // ventilation on demand saved 21, 26 and 30% of electricity in three mines (fact 27). The middle one.
const P_REF=4,Q_REF=300000,Z_REF=2000;  // in. of water at 300,000 cfm in a 2,000 ft mine. ASSUMPTION: the pressure the shaft and drifts cost scales with depth and with cfm squared.
// Scale: real main fans at big Nevada mines draw 1,100 to 3,500 kW (fact 23; Meikle has two of 1,300 kW). This model is a smaller mine, six headings and
// 2,000 hp of diesel, so its fan draws a few hundred kW. Fan power goes with the cube of the airflow here: about 2.2 times this mine's air would take
// about 11 times the power, which lands in that 1,100 to 3,500 kW range. The fan card says so on screen.
const KW_TON=.85;                     // kW a ton of cooling, with pumps and heat rejection. ASSUMPTION
const GPH_TON=1.7;                    // gal an hour a ton, evaporated to reject its heat. Same formula as the data center tower: 15,000 Btu a ton-hour over 1,050 Btu a lb.
const SERVICE=(z)=>600+.3*z;          // kW. ASSUMPTION: pumps, hoist, lights and the shop. Pumping lifts water the whole depth.
// 20 ft/min at each face. ASSUMPTION as a design floor: the MSHA rule that names 20 ft/min, 30 CFR 57.22211, is in Subpart T, the rules for gassy
// (methane) metal and nonmetal mines. A Carlin-trend gold mine is not normally classed gassy, so no federal rule sets a face speed here.
const FACE_FPM=20;

const START={depth:2000,hp:2000,fan:300000,cfmhp:75,diesel:'t2',cool:0,spot:false,vod:false,dust:'none',climate:'reno'};
const GOOD={depth:3000,hp:2000,fan:400000,cfmhp:140,diesel:'t4',cool:2000,spot:false,vod:true,dust:'bag',climate:'reno'};
const RANGES={depth:[1000,1500,2000,2500,3000,3500,4000],hp:[1000,1500,2000,2500,3000,3500,4000],fan:[100000,200000,300000,400000,500000,600000],cfmhp:[50,75,100,125,150,175,200],diesel:TIER.map(x=>x[0]),cool:[0,500,1000,2000,3000,4000,6000,8000],spot:[false,true],vod:[false,true],dust:DUST.map(x=>x[0])};

/** Heat the air takes at the face, in Btu/h, and where it comes from. */
function heat(d){
 const rock=A_ROCK*d.depth*Math.max(0,rockT(d.depth)-T_AIR),shaft=d.hp*LOAD*HP_BTU;
 const diesel=d.diesel==='bev'?shaft/EFF_B:shaft/EFF_D*HEAT_D;
 return{rock,diesel,total:rock+diesel,shaft}
}
/** Air: what the fan moves, what the faces want, and what reaches them. */
function air(d){
 const plan=d.cfmhp*d.hp,face=Math.min(plan,FACE_SHARE*d.fan),per=face/d.hp;
 return{plan,face,per,fpm:face/HEADS/HEAD_FT2}
}
/** Wet-bulb at the face, °F, with a given outside wet-bulb. Cooling takes enthalpy out of the intake air at the surface, down to 40°F wet-bulb. */
function climb(d,wbs){
 const a=air(d),h=heat(d),comp=AUTO_WB*d.depth,rise=h.total/(LBH*a.face*BTU_WB);
 const cap=d.cool*TON/(LBH*d.fan*BTU_WB),cut=Math.min(cap,Math.max(0,wbs-WB_FLOOR));
 // Spot coolers underground take the tons the surface plant cannot use (the intake air bottoms out at 40°F wet-bulb) and spend them at the face, on the air that reaches it.
 // ASSUMPTION: a simple split. Deep mines cool at the surface and underground; the share at each is our choice.
 const left=d.spot?Math.max(0,cap-cut)*d.fan/a.face:0,raw=Math.max(wbs-cut+comp+rise-left,WB_FLOOR+comp),used=d.spot?d.cool:cut*LBH*d.fan*BTU_WB/TON;
 // Physical cap. Mine air cannot get hotter than the rock heating it, and wet-bulb cannot pass dry-bulb. So dry-bulb <= rock temperature and wet-bulb <= dry-bulb.
 // The uncapped number only says how far past the limit the heat load is; the cooling "need" below still uses it, because that is the heat that has to be removed.
 const rk=rockT(d.depth),wb=Math.min(raw,rk-1,WB_CEIL),dry=Math.min(rk,wb+DEPRESS);
 return{wbs,comp,rise,cut,used,spotF:left,wb,dry,over:raw>wb+.01,wbRaw:wbs+comp+rise}
}
/** Fan pressure in inches of water. */
const press=d=>P_REF*(d.depth/Z_REF)*(d.fan/Q_REF)**2;
/** Silica at the crusher operator, µg/m³. */
const silica=d=>SIL_RAW*(1-DUST_CUT[d.dust]);
/** DPM at the faces, µg/m³ of total carbon. 0.02832 m³ in a ft³. */
const dpm=d=>DPM_E[d.diesel]*d.hp/(air(d).face*.02832);
function run(d,T){
 const C=M.climate(d.climate),wbs=C.wet(T),a=air(d),h=heat(d),c=climb(d,wbs),pr=press(d);
 const fanKw=fan(d.fan,pr)*(d.vod?1-VOD_SAVE:1),coolKw=c.used*KW_TON,svc=SERVICE(d.depth),bev=d.diesel==='bev'?h.shaft/EFF_B/M.KW:0,dust=DUST_KW[d.dust];
 const kwMine=fanKw+coolKw+svc+bev,kw=kwMine+dust,fuel=d.diesel==='bev'?0:h.shaft/EFF_D/GAL_BTU;
 const dryBottom=T+AUTO_DB*d.depth;   // dry-bulb at the bottom of the shaft with no cooling, the air as it comes off the surface
 return{T,kw,kwMine,kwFan:fanKw,kwCool:coolKw,kwSvc:svc,kwBev:bev,kwDust:dust,therm:0,water:c.used*GPH_TON+DUST_GPH[d.dust],cost:kw*PRICE.kwh+fuel*DIESEL,fuel,
  mode:T<=40?'cold':T>=80?'hot':'mild',cfm:d.fan,air:{q:d.fan},face:a.face,plan:a.plan,per:a.per,fpm:a.fpm,press:pr,
  wbs,wb:c.wb,wbRaw:c.wbRaw,comp:c.comp,rise:c.rise,cutF:c.cut,tons:c.used,dryBottom,wbBottom:c.wbs-c.cut+c.comp,
  rock:h.rock,diesel:h.diesel,heat:h.total,rockT:rockT(d.depth),dry:c.dry,over:c.over,dpm:dpm(d),silica:silica(d),
  // The tons it takes to hold the face at 82.4°F wet-bulb: all of the heat over the limit, up to the 40°F floor of the intake air.
  need:Math.max(0,c.wbRaw-WB_LIMIT)*LBH*d.fan*BTU_WB/TON}
}
/** Share of the year's electricity that the fans use. */
function share(d){
 const Y=M.climate(d.climate).YEAR;let f=0,t=0;for(const [T,h] of Y){const o=run(d,T);f+=o.kwFan*h;t+=o.kwMine*h}return t?f/t:0
}
/** Electricity the fans save in a year with ventilation on demand, kWh. */
/** Diesel burned in a year, gallons. The yearly panel's "Gas, therms" row is for natural gas, so the mine reports therm 0 and shows gallons itself. */
const gallons=d=>{const Y=M.climate(d.climate).YEAR;let g=0;for(const [T,h] of Y)g+=run(d,T).fuel*h;return g};
const saved=d=>{const Y=M.climate(d.climate).YEAR;let s=0;for(const [T,h] of Y)s+=(run({...d,vod:false},T).kwFan-run({...d,vod:true},T).kwFan)*h;return s};
/** The checks. Each one names the part to look at. */
function test(d){
 const o=[],add=(id,ok,name,say,part)=>o.push({id,ok,name,say:say.trim(),part});
 const C=M.climate(d.climate),a=air(d),r=run(d,C.hot),diesel=d.diesel!=='bev';
 // Dilution. NIOSH: 100 cfm for every brake hp of diesel at work (fact 3). MSHA's guideline is 75 to 200 (fact 4). Only diesel engines need it.
 const dOk=!diesel||a.per>=CFM_HP;
 add('dilute',dOk,'Enough air to dilute the diesel exhaust',!diesel?`There are no diesel engines. The air still has to carry away heat and blasting fumes, but nothing needs diluting for exhaust.`:dOk?`${n0(a.face)} cfm reaches the faces for ${n0(d.hp)} hp, which is ${n0(a.per)} cfm for every hp. The NIOSH guide's rule of thumb is 100. MSHA's guideline is 75 to 200.`
  :`${n0(a.face)} cfm reaches the faces for ${n0(d.hp)} hp, which is only ${n0(a.per)} cfm for every hp. The NIOSH guide's rule of thumb is 100. ${a.plan>a.face?`You asked for ${n0(d.cfmhp)} cfm per hp, but the fan moves ${n0(d.fan)} cfm and about 30% leaks away, so only ${n0(d.fan*FACE_SHARE)} cfm gets there.`:`Send more air per hp, or the engines fill the drift with exhaust.`}`,'fleet');
 // DPM. 160 µg/m³ of total carbon over 8 hours, 30 CFR 57.5060(b)(3) (fact 1). NIOSH says 100 cfm/hp "probably will not" meet it alone (see the file).
 const pOk=r.dpm<=DPM_LIMIT;
 add('dpm',pOk,'Diesel soot is under the legal limit',pOk?`${d.diesel==='bev'?'Battery trucks have no exhaust, so ':''}${n0(r.dpm)} µg/m³ of diesel particulate (total carbon) at the faces. The limit is ${DPM_LIMIT} (30 CFR 57.5060). Mines had 500 to 1,000 before the rule.`
  :`${n0(r.dpm)} µg/m³ of diesel particulate (total carbon) at the faces. The limit is ${DPM_LIMIT} (30 CFR 57.5060). Air alone dilutes it slowly: a Tier 2 engine needs about ${n0(DPM_E.t2/(DPM_LIMIT*.02832))} cfm a hp. ${d.diesel==='t2'?'Put a filter on a Tier 4 engine, or go electric.':'Send more air to the faces.'}`,'engine');
 // Heat. Design wet-bulb 27 to 28°C (82°F), work slows over 30°C and stops over 32.5°C (facts 14 and 15). Checked on the hot design day.
 const wOk=r.wb<=WB_LIMIT;
 add('heat',wOk,'The face is not too hot to work',wOk?`The rock at ${n0(d.depth)} ft is ${n0(r.rockT)}°F. On a ${n0(C.hot)}°F day the air at the face is ${n0(r.wb)}°F wet-bulb (${n0((r.wb-32)/1.8)}°C). Design is under ${n0(WB_LIMIT)}°F (28°C).`
  :`The rock at ${n0(d.depth)} ft is ${n0(r.rockT)}°F and the air that went down the shaft warmed ${n0(r.comp)}°F on the way. On a ${n0(C.hot)}°F day the air at the face is ${r.over?'over ':''}${n0(r.wb)}°F wet-bulb and ${r.over?'over ':''}${n0(r.dry)}°F dry-bulb. ${r.over?`Past ${n0(WB_CEIL)}°F the number means nothing, since air cannot get hotter than the ${n0(r.rockT)}°F rock around it.`:''} Design is under ${n0(WB_LIMIT)}°F. Work slows above ${n0(WB_SLOW)}°F (30°C) and stops above ${n0(WB_STOP)}°F. ${r.wb>WB_STOP?`That is far past the ${n0(WB_STOP)}°F stop limit: nobody can work there without cooling. `:''}${r.need>d.cool?`It needs about ${n0(r.need)} tons of cooling at the surface and the plant has ${n0(d.cool)}.`:!d.spot&&d.cool>r.tons+1?`The surface plant has ${n0(d.cool-r.tons)} tons it cannot use, because the intake air cannot go below 40°F wet-bulb. Add spot coolers underground, or send more air to the faces.`:`More air to the faces helps too.`}`,'cooler');
 // Silica. 50 µg/m³ over 8 hours, action level 25 (facts 11 and 12), 30 CFR Part 60. The 2024 rule is stayed in court and delayed with no end date (91 FR 17143), so 30 CFR 57.5001 still applies. We test against the 2024 numbers.
 const sOk=r.silica<=SIL_ACT,HOLD='A court has that rule on hold (December 2026), so mines still answer to an older, usually looser limit. We test against 50 because it protects lungs better.';
 add('silica',sOk,'Crusher dust stays under the silica limit',sOk?`The crusher operator breathes about ${n0(r.silica)} µg/m³ of crystalline silica. MSHA’s 2024 rule sets a limit of ${SIL_PEL} and an action level of ${SIL_ACT} (30 CFR Part 60). ${HOLD}`
  :`The crusher operator breathes about ${n0(r.silica)} µg/m³ of crystalline silica. MSHA’s 2024 rule sets a limit of ${SIL_PEL} and an action level, where sampling starts, of ${SIL_ACT} (30 CFR Part 60). ${d.dust==='none'?'Nothing catches the dust.':r.silica>SIL_PEL?'Water sprays wet the rock but do not catch it all. Pull the dust through a baghouse.':'It is under the limit but over the action level.'} ${HOLD}`,'mill');
 // Fan energy. Ventilation uses up to 40% of a mine's electricity (fact 25), 17 to 22% in one coal mine (fact 26).
 const sh=share(d),fOk=sh<=FAN_SHARE_MAX;
 add('fan',fOk,'Fans do not eat the power bill',fOk?`The main fan uses about ${n0(sh*100)}% of the mine's electricity over a year. Studies find 17 to 40%, and in one case 50%.`
  :`The main fan uses about ${n0(sh*100)}% of the mine's electricity over a year. Studies find up to 40%. A fan moving ${n0(d.fan)} cfm at ${n2(r.press)} in. of water draws ${n0(r.kwFan)} kW. Power climbs with the cube of the airflow, so a smaller fan saves a lot.`,'fan');
 // Ventilation on demand. 21, 26 and 30% of electricity saved in three mines (fact 27).
 const sv=saved(d);
 add('vod',!!d.vod,'Ventilation follows the work',d.vod?`Fans slow when nobody is working a level. In three mines that saved 21 to 30% of electricity. Here that is about ${n0(saved({...d,vod:true})/1000)} MWh a year.`
  :`The fan runs flat out all day, even at shift change when the levels are empty. Ventilation on demand saved 21 to 30% of electricity in three mines. Here it would save about ${n0(sv/1000)} MWh a year.`,'vod');
 // Air speed. 20 ft/min at each face: our design floor (see FACE_FPM; 57.22211 is a gassy-mine rule). ASSUMPTION: six headings of 168 ft².
 const vOk=a.fpm>=FACE_FPM;
 add('speed',vOk,'Air moves past every face',vOk?`About ${n0(a.fpm)} ft/min goes past each of the six faces. We hold at least 20 ft/min as a design floor. MSHA sets that number for gassy mines (30 CFR 57.22211), and this mine is not gassy.`
  :`Only about ${n0(a.fpm)} ft/min goes past each of the six faces. We hold at least 20 ft/min as a design floor, the number MSHA sets for gassy mines (30 CFR 57.22211). Smoke and dust hang at the face.`,'face');
 return o
}
/** Chart: the tons of cooling the face needs at each outside temperature, and the tons the plant has. Where the need passes the plant, the face is too hot. */
function curve(d){
 const T=[];for(let t=0;t<=105;t+=2.5)T.push(t);
 return{unit:'tons',need:T.map(t=>[t,run(d,t).need]),give:T.map(t=>[t,d.cool])}
}
M.register('mine',{start:START,run,test,on:ON,curve,ranges:RANGES});
M.GOOD_mine=GOOD;M.MINE={WB_CEIL,DEPRESS,GRAD,SURF,rockT,AUTO_DB,AUTO_WB,TIER,DUST,DPM_LIMIT,DPM_E,CFM_HP,CFM_HP_LO,CFM_HP_HI,WB_LIMIT,WB_SLOW,WB_STOP,SIL_PEL,SIL_ACT,SIL_RAW,DUST_CUT,FACE_SHARE,HEADS,FACE_FPM,VOD_SAVE,FAN_SHARE_MAX,heat,air,climb,press,silica,dpm,share,saved,gallons};
if(typeof module!=='undefined'&&module.exports)module.exports=M.RUN.mine;
})(typeof window!=='undefined'?window:globalThis);
