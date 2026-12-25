/* Design the System: a hospital wing. 40,000 ft2 on two floors: 2 operating rooms (OR), 2 airborne isolation rooms (AII),
   1 protective environment room (PE), 24 patient rooms and the halls and support rooms around them.
   The numbers come from the public sources in the library group "The industrial park". Where a limit is ours, the comment says ASSUMPTION.
   The rooms follow ANSI/ASHRAE/ASHE Standard 170-2021 Table 7-1 as amended: the rows were read on ashrae.org in addendum h (operating, isolation and protective rooms) and addendum c (filters). */
(function(root){
'use strict';
const M=typeof module!=='undefined'&&module.exports?require('../model.js'):root.SystemModel;
const {clamp,PRICE,n0,n2,hum,wet}=M;
const ROOM={temp:72,or:{n:2,vol:9000,leak:1},aii:{n:2,vol:3200,leak:.35},pe:{n:1,vol:4000,leak:.35},pt:{n:24,vol:4480}};   // 30x30x10, 16x20x10, 20x20x10 and 16x28x10 ft. Leak: ft2 of door gap and cracks (ASSUMPTION)
const HALLS=13200;                    // ASSUMPTION: halls, lobby and support rooms (labs, imaging, clean and soiled rooms), about 26,400 ft2 at an average 3 air changes an hour, cfm
const OFFSET=.2;                      // ASSUMPTION: a pressurized room is supplied (or exhausted) 20% off balance
const UA=6000;                        // ASSUMPTION: walls, windows and roof of a two-story, 20,000 ft2 footprint, Btu per hour per degree F
const SUN=60e3;                       // ASSUMPTION: sun through the windows on a hot afternoon, Btu per hour (scaled down on mild days)
// Internal gains by room. ASSUMPTION: lights 1.0 W/ft2 (about the 90.1 hospital allowance). Plug and equipment loads: patient and isolation rooms 2.0 W/ft2, halls, labs and imaging 2.0 W/ft2.
// An operating room gives off 2 to 3 tons from people, lights, surgical lights and equipment (ASHRAE HVAC Design Manual for Hospitals and Clinics, Fig. 8-2); we use 2.5 tons = 30,000 Btu/h each.
const LPD=1.0,EPD={aii:2,pe:2,pt:2,halls:2},OR_GAIN=30e3,PEOPLE={or:0,aii:2,pe:2,pt:1.5,halls:30};   // PEOPLE: sensible 250 Btu/h each (ASSUMPTION: a patient plus half a staff member per room; 30 staff and visitors in the halls)
const W2B=3.412;
const MOIST=35;                       // ASSUMPTION: lb of water a hour from patients, staff and scrub sinks
const RH_SET=.35;                     // ASSUMPTION: the humidifier holds 35% RH. Std 170 allows 20 to 60% in an OR and a 60% ceiling elsewhere.
const OR_UNOCC=.3,OR_SHARE=.7;        // ASSUMPTION: ORs are empty 70% of the hours. Unoccupied, they drop to 30% of flow and keep their pressure (the UF Health case study cut flow the same way).
// Std 170 Table 7-1, sections 7.2.1 (AII), 7.2.2 (PE) and 7.4.1 (OR). In. w.c. to pascals: 1 in. = 249 Pa.
const LIM={orAch:20,orOa:4,aiiAch:12,aiiOa:2,peAch:12,peOa:2,ptAch:4,ptOa:2,pa:2.5,rhLo:20,rhHi:60};
const PA=249;
const MERV={'8':{name:'MERV 8',rank:0,pa:60},'14':{name:'MERV 14',rank:1,pa:188},'16':{name:'MERV 16',rank:2,pa:250},hepa:{name:'HEPA',rank:3,pa:374}};   // average pressure drop over the filter's life, Pa. MERV 14 and HEPA: Azimi and Stephens 2013, Table 6. MERV 8 and 16: ASSUMPTION.
const SET={pos:1,neu:0,neg:-1};
const FILTERS=[['8','MERV 8'],['14','MERV 14'],['16','MERV 16'],['hepa','HEPA']],PRESS=[['pos','Positive'],['neu','Neutral'],['neg','Negative']],ERV=[['none','None'],['wheel','Wheel'],['coil','Run-around coil']];
const EPS={none:0,wheel:.75,coil:.5};   // ASSUMPTION: sensible effectiveness of the wheel and of the coil loop
const START={achOr:15,achAii:6,achPt:2,oa:15,filt:'8',peh:false,pOr:'neu',pAii:'pos',pPe:'neu',hum:false,erv:'wheel',setback:false};
const clear999=a=>414/a;                // CDC Appendix B, Table B.1: minutes to remove 99.9% of airborne contaminant, empty room, well mixed. Fits 12 ACH to 35 min.
/** Supply airflow, in cfm, by kind of room. The protective room is held to the same air changes as the isolation rooms. orAvg averages the hours when the ORs are empty and set back. */
const flows=d=>{
 const or=ROOM.or.n*ROOM.or.vol*d.achOr/60,aii=ROOM.aii.n*ROOM.aii.vol*d.achAii/60,pe=ROOM.pe.n*ROOM.pe.vol*d.achAii/60,pt=ROOM.pt.n*ROOM.pt.vol*d.achPt/60;
 const orAvg=or*(d.setback?(1-OR_SHARE)*OR_UNOCC+OR_SHARE:1),rest=aii+pe+pt+HALLS;
 return{or,aii,pe,pt,halls:HALLS,orAvg,total:or+rest,avg:orAvg+rest}};
/** Pressure of one room against the hall, in pascals (Q is that room's supply). The offset flow squeezes through the gaps: flow = 4005 x 0.65 x area x sqrt(inches). */
const dpOf=(Q,leak,set)=>{const q=OFFSET*Q*SET[set],v=Math.abs(q)/(4005*.65*leak);return Math.sign(q)*v*v*PA};
/** Humidity ratio in the room, then the relative humidity at 72°F. */
const ws=t=>hum(t,t);   // saturated air at t
const rhOf=w=>w/ws(ROOM.temp);
const RET_T=ROOM.temp;
const AREA=(()=>{const a={or:ROOM.or.n*ROOM.or.vol/10,aii:ROOM.aii.n*ROOM.aii.vol/10,pe:ROOM.pe.n*ROOM.pe.vol/10,pt:ROOM.pt.n*ROOM.pt.vol/10};a.halls=40000-a.or-a.aii-a.pe-a.pt;return a})();   // floor area by kind of room, ft2 (10 ft ceilings)
const NROOM={or:ROOM.or.n,aii:ROOM.aii.n,pe:ROOM.pe.n,pt:ROOM.pt.n,halls:1};
/** Heat each kind of room gives off at outdoor temperature T, Btu/h: lights, equipment, people and the envelope (walls, roof and sun, shared out by floor area). */
function gains(T){
 const env=(UA*(T-RET_T)+SUN*clamp((T-20)/75,.3,1)),z={};
 for(const k of ['or','aii','pe','pt','halls']){
  const lights=AREA[k]*LPD*W2B,equip=k==='or'?OR_GAIN*NROOM.or-lights:AREA[k]*EPD[k]*W2B,ppl=PEOPLE[k]*NROOM[k]*250,e=env*AREA[k]/40000;
  z[k]={lights,equip,people:ppl,env:e,total:lights+equip+ppl+e}}
 const sum=f=>Object.values(z).reduce((a,x)=>a+x[f],0);
 return{z,lights:sum('lights'),equip:sum('equip'),people:sum('people'),env:sum('env'),total:sum('total')}
}
function run(d,T){
 const F=flows(d),Q=F.avg,oaQ=Q*d.oa/100,oaT=T+EPS[d.erv]*(RET_T-T),wOut=hum(T,wet(T)),wRet=.45*ws(RET_T);   // ASSUMPTION: the return air is at 45% RH
 const wOa=wOut+(d.erv==='wheel'?.6*(wRet-wOut):0);                  // a wheel hands back some moisture too (ASSUMPTION: 60% of the way to room air)
 const tm=d.oa/100*oaT+(1-d.oa/100)*RET_T;                          // mixed air: fresh air after any recovery, plus return air
 const wMix=d.oa/100*wOa+(1-d.oa/100)*wRet;                         // humidity of the mixed air
 // Each kind of room has its own load and its own air (the minimum air changes). The air has to arrive at Tz to hold 72°F in that room.
 const G=gains(T),zq={or:F.orAvg,aii:F.aii,pe:F.pe,pt:F.pt,halls:F.halls},Tz={};
 for(const k in zq)Tz[k]=RET_T-G.z[k].total/(1.08*zq[k]);
 // One coil serves every room, so the air leaves it as cold as the hungriest room needs (never below 52°F, never above 65°F). With humidity control it is chilled to 55°F whenever the mixed air is too wet (dew point above 55°F).
 let deck=clamp(Math.min(...Object.values(Tz)),52,65);if(d.hum&&wMix>ws(55))deck=Math.min(deck,55);
 const need=Math.min(...Object.values(Tz)),preheat=1.08*Q*Math.max(0,deck-tm);
 // Cooling coil: sensible plus latent. The air leaves no wetter than saturated at the coil.
 const wc=Math.min(wMix,ws(deck)),cool=Math.max(0,4.5*Q*(M.enth(tm,wMix)-M.enth(deck,wc))),coolSens=Math.min(cool,1.08*Q*Math.max(0,tm-deck)),coolLat=cool-coolSens;
 // Reheat: every room that needs warmer air than the coil made gets it heated again. Rooms with low loads and high air changes (operating rooms, isolation rooms, halls) are the ones that do it.
 const rz={};let reheat=0;for(const k in zq){rz[k]=1.08*zq[k]*Math.max(0,Tz[k]-deck);reheat+=rz[k]}
 // Fresh air load before any recovery, so the caption and the readout say the same thing: sensible and latent, Btu/h (negative sensible is heating).
 const oaSens=1.08*oaQ*(T-RET_T),oaLat=Math.max(0,4775*oaQ*(wOut-wRet));
 // Humidifier: steam to hold RH_SET in winter. A wheel hands back some moisture too (ASSUMPTION: 60% of the way to room air).
 const wT=RH_SET*ws(RET_T),wIn=wOut+(d.erv==='wheel'?.6*(wT-wOut):0);
 const lbs=d.hum?4.5*oaQ*Math.max(0,wT-wIn):0;
 const steam=lbs*1060;
 // Humidity in the room: the air leaves the coil no wetter than saturated at the coil, plus what the room gives off.
 let w=wOut;for(let i=0;i<6;i++){const wm=d.oa/100*(wOut+(d.erv==='wheel'?.6*(w-wOut):0))+(1-d.oa/100)*w;w=Math.min(wm,ws(deck))+MOIST/(4.5*Q)}
 const roomRh=rhOf(d.hum?Math.max(w,wT):w);   // the humidifier lifts a dry room to its setpoint
 // Fans. Watts per cfm are .26 for each inch of water the fan has to push (Azimi and Stephens). 2.0 in. is the duct, coils and louvers (ASSUMPTION).
 const pf=MERV[d.filt].pa/PA,pre=MERV['8'].pa/PA,ercv=d.erv==='wheel'?.5:d.erv==='coil'?.4:0,wpc=.26*(2+pre+pf+ercv*(d.oa/100));
 const hepaT=d.peh&&d.filt!=='hepa'?F.pe*.26*MERV.hepa.pa/PA:0;   // a HEPA at the protective room's supply only pushes that room's air
 const exhaust=Q*.97;   // ASSUMPTION: 97% leaves by exhaust fans, the rest through the building
 const kwFan=(Q*wpc+hepaT)/1000+exhaust*.3/1000;   // exhaust fans: ASSUMPTION .3 W/cfm
 const kwCool=cool/12000*.7,kwPump=(preheat+reheat+cool)>0?.5+(preheat+reheat+cool)/1e6*2:0;   // chiller at .7 kW per ton (ASSUMPTION)
 const therm=((preheat+reheat)/.8+steam/.8)/1e5,kw=kwFan+kwCool+kwPump;
 const mode=T<=60?'heat':T>=76?'cool':'mild';
 return{T,kw,therm,water:lbs/8.33,cost:kw*PRICE.kwh+therm*PRICE.therm,mode,
  cfm:Q,air:{q:Q},oaCfm:oaQ,flows:F,coil:{preheat,cool,coolSens,coolLat,reheat,steam},deckT:deck,mixT:tm,supplyT:need,tons:cool/12000,reheatBy:rz,gain:G,oaLoad:{sens:oaSens,lat:oaLat},
  dpOr:dpOf(F.or/ROOM.or.n,ROOM.or.leak,d.pOr),dpAii:dpOf(F.aii/ROOM.aii.n,ROOM.aii.leak,d.pAii),dpPe:dpOf(F.pe/ROOM.pe.n,ROOM.pe.leak,d.pPe),
  rh:roomRh,wpc,kwFan,kwCool,steamLb:lbs,fil:{pa:MERV[d.filt].pa,w:pf*.26}}
}
/** Fresh air Standard 170 asks for, cfm: outdoor air changes in each kind of room (OR 4, AII 2, PE 2, patient 2). Halls and support rooms are not counted. */
const minOa=()=>(ROOM.or.n*ROOM.or.vol*LIM.orOa+ROOM.aii.n*ROOM.aii.vol*LIM.aiiOa+ROOM.pe.n*ROOM.pe.vol*LIM.peOa+ROOM.pt.n*ROOM.pt.vol*LIM.ptOa)/60;
const eui=(d)=>{const a=M.annual('hospital',d);return(a.kwh*3.412+a.therm*100)/40000}   // kBtu per ft2 a year: kWh x 3.412 kBtu, therm x 100 kBtu, over 40,000 ft2
/** The checks. Each one names the part to look at. */
function test(d){
 const o=[],add=(id,ok,name,say,part)=>o.push({id,ok,name,say:say.trim(),part});
 const cold=run(d,M.COLD),hot=run(d,M.HOT),F=flows(d),pa=v=>(v>0?'+':v<0?'−':'')+Math.abs(v).toFixed(1)+' Pa';
 const orOa=d.oa/100*d.achOr,aiiOa=d.oa/100*d.achAii,ptOa=d.oa/100*d.achPt;
 // Std 170-2021 Table 7-1 and 7.4.1: OR 20 total ACH, 4 outdoor, at least +2.5 Pa at all times.
 const orOk=d.achOr>=LIM.orAch&&orOa>=LIM.orOa&&cold.dpOr>=LIM.pa;
 add('or',orOk,'Operating rooms stay clean',orOk?`${d.achOr} air changes an hour, ${n2(orOa)} of them fresh, and ${pa(cold.dpOr)} against the hall. Standard 170 asks for 20, 4 fresh and at least +2.5 Pa.`
  :d.achOr<LIM.orAch?`${d.achOr} air changes an hour is too few. Standard 170 asks for 20 in an operating room, so the air sweeps germs away from the cut.`
  :orOa<LIM.orOa?`${n2(orOa)} fresh air changes an hour. Standard 170 asks for 4. Raise the outdoor air share.`
  :`The room reads ${pa(cold.dpOr)} against the hall. It needs at least +2.5 Pa, or dirty hall air leaks in around the door.`,'or');
 // Std 170 7.2.1: AII 12 ACH (CDC: 12 new, 6 existing), 2 outdoor, at least -2.5 Pa, all of it exhausted outdoors. CDC Appendix B gives the clearing time.
 const aiiOk=d.achAii>=LIM.aiiAch&&aiiOa>=LIM.aiiOa&&cold.dpAii<=-LIM.pa;
 add('aii',aiiOk,'Isolation rooms hold the germs in',aiiOk?`${d.achAii} air changes clear 99.9% of the air in about ${n0(clear999(d.achAii))} minutes at best (CDC). The room reads ${pa(cold.dpAii)}, so air flows in at the door and all of it leaves outside.`
  :d.achAii<LIM.aiiAch?`${d.achAii} air changes an hour takes ${n0(clear999(d.achAii))} minutes to clear 99.9% of the air (CDC). New rooms need 12, which takes about 35 minutes. CDC allows 6 only in old rooms.`
  :aiiOa<LIM.aiiOa?`Only ${n2(aiiOa)} fresh air changes an hour. Standard 170 asks for 2.`
  :`The room reads ${pa(cold.dpAii)}. It needs −2.5 Pa or lower, or the germs follow the air out into the hall. In 1992 a ward with positive isolation rooms spread drug-resistant TB (NEJM).`,'aii');
 // Std 170 7.2.2: PE 12 ACH, 2 outdoor, at least +2.5 Pa.
 const peOk=d.achAii>=LIM.peAch&&aiiOa>=LIM.peOa&&cold.dpPe>=LIM.pa;
 add('pe',peOk,'Protective room keeps germs out',peOk?`${pa(cold.dpPe)} against the hall and ${d.achAii} air changes an hour. Patients with no immune system get clean air pushed out, never hall air pulled in.`
  :`The protective room reads ${pa(cold.dpPe)}. It needs at least +2.5 Pa and 12 air changes. A hospital unit that lost pressure to its hall pulled in dust and mold spores, and patients got sick (Thio, 2000).`,'pe');
 // Std 170 Table 7-1: patient room 4 total, 2 outdoor.
 const ptOk=d.achPt>=LIM.ptAch&&ptOa>=LIM.ptOa;
 add('ward',ptOk,'Patient rooms have fresh air',ptOk?`${d.achPt} air changes an hour, ${n2(ptOa)} of them fresh. Standard 170 asks for 4, with 2 fresh.`
  :d.achPt<LIM.ptAch?`${d.achPt} air changes an hour is too few. Standard 170 asks for 4 in a patient room.`:`${n2(ptOa)} fresh air changes an hour. Standard 170 asks for 2. Raise the outdoor air share.`,'ward');
 // Std 170-2021 Table 7-1 (Addendum a to 2017 moved the filter rows there): OR MERV 16, AII and patient MERV 14, PE HEPA at the supply, and a MERV 8 prefilter ahead of the first coil (sec. 6.4a). The 2017 edition (Table 6.4) asked MERV 7 then MERV 14 for an OR.
 const orF=MERV[d.filt].rank>=2,peF=d.filt==='hepa'||d.peh;
 add('filter',orF&&peF,'Right filter for each room',orF&&peF?`${MERV[d.filt].name} at the air handler clears every room, and the protective room has HEPA right at its supply. The final filter costs ${n2(cold.fil.w)} W of fan power for each cfm.`
  :!orF?`${MERV[d.filt].name} is too weak for an operating room. The 2021 edition of Standard 170 (Table 7-1) asks for MERV 16 in an operating room, MERV 14 in wards and isolation rooms, and a MERV 8 prefilter ahead of the coils. The 2017 edition asked MERV 14 for an operating room.`
  :'The protective room needs HEPA at its supply. Put one on that room alone. HEPA on the whole air handler pushes far more air through a thick filter.','filt');
 // Std 170 Table 7-1: OR 20 to 60% RH; patient and AII rooms 60% maximum.
 const rhOk=cold.rh*100>=LIM.rhLo&&hot.rh*100<=LIM.rhHi;
 add('humid',rhOk,'Humidity stays in range',rhOk?`${n0(cold.rh*100)}% RH on a ${M.COLD}°F day and ${n0(hot.rh*100)}% on a ${M.HOT}°F day. Standard 170 allows 20 to 60% in an operating room.`
  :cold.rh*100<LIM.rhLo?`${n0(cold.rh*100)}% RH on a ${M.COLD}°F day. Winter air holds almost no water. An operating room needs at least 20%, or dry air makes sparks and dries out patients.`
  :`${n0(hot.rh*100)}% RH on a ${M.HOT}°F day. The limit is 60%. Chill the air to dry it, then warm it back up.`,'hum');
 // Std 170 Addendum w, 6.8.3: no more than 5% of supply air may be exhaust air, and no energy recovery from listed exhaust such as AII rooms. A wheel leaks.
 add('erv',d.erv!=='wheel','Energy recovery without mixing',d.erv==='wheel'?'A wheel carries some exhaust air back into the supply. Standard 170 Addendum w allows at most 5% and none from isolation room exhaust. Use a run-around coil, or none.'
  :d.erv==='coil'?'A run-around coil swaps heat through water mixed with antifreeze (glycol). The two air streams never touch, so nothing from the isolation rooms gets back in.':'No energy recovery. Nothing mixes, but the heating bill is high.','erv');
 // Energy per ft2 against the cited hospital figure. CBECS 2018 inpatient healthcare: space heating 62.6 + ventilation 28.6 = 91.2 kBtu/ft2, plus cooling about 8% of 193.3 = 15.5. Limit 107. This is the average, so passing means "no worse than a typical hospital".
 // A design that starves the rooms of fresh air looks efficient, so it is judged separately: the fresh air must cover Standard 170's minimum for every room.
 const e=eui(d),need=minOa(),have=run(d,M.HOT).oaCfm,starved=have<need*.999;
 add('energy',e<=107&&!starved,'Energy use is in line',starved?`${n0(e)} thousand Btu for each square foot a year looks low, but only because the air handler brings in ${n0(have)} cfm of fresh air. Standard 170's minimums for these rooms add up to ${n0(need)} cfm. Saving energy by starving the rooms of fresh air is not efficiency.`
  :e<=107?`${n0(e)} thousand Btu for each square foot a year for heating, cooling and fans, with all ${n0(need)} cfm of required fresh air. Typical inpatient hospitals use about 107 for those (CBECS 2018).`
  :`${n0(e)} thousand Btu for each square foot a year for heating, cooling and fans. Typical inpatient hospitals use about 107 for those (CBECS 2018). Look at the air you cool and then reheat, and at the ORs when nobody is in them.`,'ahu');
 return o
}
/** Chart: tons of cooling the coil has to make (sensible plus latent) at each outdoor temperature, against chillers of 100 tons each, with one spare. */
function curve(d){
 const T=[];for(let t=0;t<=105;t+=2.5)T.push(t);const tons=t=>run(d,t).tons,peak=tons(105),n=Math.ceil(peak/100)+1;
 return{unit:'tons',stepName:'100-ton chiller',need:T.map(t=>[t,tons(t)]),steps:Array.from({length:n},(_,i)=>(i+1)*100)}   // ASSUMPTION: 100-ton chillers, N+1
}
const GOOD={achOr:20,achAii:12,achPt:6,oa:35,filt:'16',peh:true,pOr:'pos',pAii:'neg',pPe:'pos',hum:true,erv:'coil',setback:true};
const RANGES={achOr:[10,15,20,30],achAii:[4,6,12,16],achPt:[2,4,6,8],oa:[10,25,40,100],filt:FILTERS.map(x=>x[0]),peh:[false,true],pOr:PRESS.map(x=>x[0]),pAii:PRESS.map(x=>x[0]),pPe:PRESS.map(x=>x[0]),hum:[false,true],erv:ERV.map(x=>x[0]),setback:[false,true]};
M.register('hospital',{start:START,run,test,on:1,curve,ranges:RANGES});
M.GOOD_hospital=GOOD;M.HOSPITAL={minOa,gains,AREA,ROOM,LIM,MERV,FILTERS,PRESS,ERV,EPS,flows,dpOf,clear999,eui,HALLS,SET,OR_UNOCC,OR_SHARE};
if(typeof module!=='undefined'&&module.exports)module.exports=M.RUN.hospital;
})(typeof window!=='undefined'?window:globalThis);
