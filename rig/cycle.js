/* The rig, part 5: a live 3-ton split system you can push around.
   Rig.cycle.run({outdoor:95,indoor:80,wet:67,air:1,condAir:1,charge:1,meter:'txv',restrict:0,valves:1,trapped:0}) gives back every reading a tech would take.

   This is a teaching model, not a design tool. Two coils, a compressor and a metering device are solved together until the heat balances:
     compressor   pumps more when suction pressure is higher, less when head pressure is higher
     evaporator   boils refrigerant with heat from the air, driven by the wet bulb on a wet coil and the dry bulb on a dry one
     condenser    gives away the evaporator's heat plus the compressor's work
     metering     a TXV holds superheat near 10 °F while it has liquid to feed; a fixed orifice just passes what the pressure pushes
   Rated point: 95 °F outside, 80 °F dry bulb and 67 °F wet bulb inside, 400 cfm a ton: 45 °F coil, 115 °F condensing, 10 °F superheat, 10 °F subcooling.
   Saturation values are the rounded R-410A chart used across this site. tests/rig_cycle.js checks the direction and size of every fault. */
(function(root){
'use strict';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
/* °F: psig, R-410A */
const CHART=[[-40,11],[-20,26],[0,48],[5,55],[10,62],[15,70],[20,78],[25,87],[30,97],[35,107],[40,118],[45,130],[50,143],[55,156],[60,170],[65,185],[70,201],[75,217],[80,235],[85,254],[90,274],[95,296],[100,318],[105,341],[110,365],[115,391],[120,418],[125,446],[130,476],[135,507],[140,539],[145,573],[150,608],[155,645]];
const lnp=p=>Math.log(p+14.7),inv=t=>1/(t+459.67);
const psat=t=>{t=clamp(t,-40,155);let i=1;while(i<CHART.length-1&&CHART[i][0]<t)i++;const [a,p]=CHART[i-1],[b,q]=CHART[i],f=(inv(t)-inv(a))/(inv(b)-inv(a));return Math.exp(lnp(p)+(lnp(q)-lnp(p))*f)-14.7};
const tsat=g=>{g=clamp(g,11,645);let i=1;while(i<CHART.length-1&&CHART[i][1]<g)i++;const [a,p]=CHART[i-1],[b,q]=CHART[i],f=(lnp(g)-lnp(p))/(lnp(q)-lnp(p));return 1/(inv(a)+(inv(b)-inv(a))*f)-459.67};

/* Btu in a pound of R-410A, fitted to rig/fluid.js within half a Btu: liquid, vapor at the boiling point, and what superheat adds on the cold side. warmer() turns Btu past the boiling point on the hot side into degrees. */
const wetH=t=>{t/=100;return 10.903+t*(46.258+t*(8.8592*t-14.514))},dryH=t=>{t/=100;return t<.6?117.31+t*(9.4677-3.7298*t):95.365+t*(110.46+t*(t*(125.81-35.874*t)-173.91))},over=(t,s)=>s*(.23732+.00077587*t-.00028065*s),warmer=(t,x)=>{t/=100;return x*(5.4818+t*(t*(3.3022-1.4414*t)-4.8910)+x*(.011238+.026299*t-.00033731*x))};
/** How hot the vapor leaves. A pound brings its own heat in and gets the compressor's power on top, less what the warm shell gives to the air around it. So heat out is always heat in plus work, on every chart. */
function leaves(Te,Tc,SH,liquidT,Q,W,outdoor){
 const one=dryH(Te)+over(Te,SH),lb=Math.max(20,Q/(one-wetH(liquidT)));let t=Tc+50;for(let i=0;i<6;i++){const x=Math.max(1,one+(W*3.412-8.6*Math.max(0,t-outdoor))/lb-dryH(Tc));t+=(Tc+warmer(Tc,Math.min(x,60))-t)*.7}return t}

/* Moist air at sea level. holds: pounds of water in a pound of air that can hold no more. airH: Btu in a pound of dry air and its water. */
const holds=t=>{const c=(t-32)/1.8,p=6.112*Math.exp(17.62*c/(243.12+c));return .62198*p/(1013.25-p)},airH=(t,w)=>.24*t+w*(1061+.444*t),water=(db,wb)=>Math.max(0,((1093-.556*wb)*holds(wb)-.24*(db-wb))/(1093+.444*db-wb));
/** The coldest the supply air can be. Q comes out of the air as cooling and as water, and air off a wet coil is nearly full of water. If it left any colder, it would have to hold more water than air can. */
const DAMP=.92;
function coldest(s,Q,cfm){const h=airH(s.indoor,water(s.indoor,Math.min(s.wet,s.indoor)))-Q/(4.5*cfm);let a=-60,b=s.indoor;for(let i=0;i<40;i++){const t=(a+b)/2;airH(t,DAMP*holds(t))<h?a=t:b=t}return a}

const BASE={outdoor:95,indoor:80,wet:67,air:1,condAir:1,charge:1,meter:'txv',restrict:0,valves:1,trapped:0,tons:3,on:true,bulb:1,stuck:null};
function run(given){
 const s={...BASE,...given},Q0=12000*s.tons,W0=2750*s.tons/3,cfm=400*s.tons*s.air,air=Math.max(.05,s.air),cair=Math.max(.04,s.condAir);
 if(!s.on)return rest(s);
 const KE=Q0/22,KD=Q0/45,KC=(Q0+W0*3.413)/20;
 let Te=45,Tc=s.outdoor+20,SH=10,SC=10,held=10,Q=Q0,W=W0,flash=0,starved=false,flood=0;
 for(let n=0;n<220;n++){
  const Pe=psat(Te),Pc=psat(Tc),Tp=s.trapped?tsat(Pc+s.trapped):Tc;   // trapped air adds its own pressure, and the compressor has to push against all of it
  // What the evaporator could boil at this coil temperature, and what the compressor could pump
  const wetQ=KE*Math.pow(air,.8)*Math.max(0,s.wet-Te),dryQ=KD*Math.pow(air,.72)*Math.max(0,s.indoor-Te),load=Math.max(1500,Math.max(wetQ,dryQ));
  const pump=Q0*s.valves*Math.max(.05,1+.02*(Te-45)-.0055*(Tp-115))*(1-.0015*(SH-10));
  // What the metering device lets through
  const push=Math.sqrt(Math.max(4,Pc-Pe)/261),liquid=(1+(s.meter==='txv'?.005:.012)*(Math.min(SC,25)-10)-flash*4.2)*(1+.0045*clamp(105-(Tc-SC),-30,45));
  const open=s.stuck==='closed'?.42:s.stuck==='open'?1.75:1.32,feed=Q0*(s.meter==='txv'?open:.965)*(1-s.restrict)*push*Math.max(.08,liquid);
  let q,sh;
  if(s.meter==='txv'&&feed>=load*.995&&s.stuck!=='open'){// The valve is in control: it closes down to hold superheat
   q=Math.min(load,feed);sh=10;starved=false;flood=0}
  else{q=Math.min(feed,load);starved=feed<load;const part=clamp(feed/load,0,2);sh=s.meter==='txv'?(part<1?(1-part)*1.25*(s.indoor-Te)+10*part:10-(part-1)*40):12+25*(1-part)+42*Math.pow(Math.max(0,.6-part)/.6,1.3);sh=Math.min(sh,s.indoor-Te-3);sh=Math.max(0,sh);flood=part>1?part-1:0}
  // Suction settles where the compressor pumps exactly what boils
  const back=(q-pump)/(Q0*.02+KE*.35);
  Te=clamp(Te+back*.22,-38,s.indoor-2);
  SH+=(Math.max(0,sh)-SH)*.18;Q+=(Math.min(q,pump*1.02)-Q)*.3;
  // Liquid backs up in the condenser when there is too much of it, or when it cannot get through. It takes up coil the vapor needs.
  // Outdoor air is all that cools it, so however much is held there, it cannot leave colder than that air.
  const raw=10+55*(s.charge-1)+(starved&&s.charge>.93?22*clamp(1-feed/load,0,.6):0)+(s.meter==='txv'?0:(SH-13)*.05);
  held+=(clamp(raw,0,38)-held)*.2;SC=Math.min(held,.92*Math.max(0,Tc-s.outdoor));flash+=(clamp(-raw/55,0,.5)-flash)*.2;
  W=W0*(.45+.55*s.valves)*Math.max(.25,1+.0125*(Tp-115)+.003*(Te-45));
  const room=clamp(1-.024*(held-10)*(held>10?1:.25),.35,1.1),want=s.outdoor+(Q+W*3.413)/(KC*Math.pow(cair,.72)*room);
  Tc+=(clamp(want,s.outdoor+1,154)-Tc)*.22}
 const head=psat(Tc)+s.trapped,suction=psat(Te),seenTc=tsat(head),liquidT=Tc-SC,suctionT=Te+SH,discharge=leaves(Te,Tc,SH,liquidT,Q,W,s.outdoor)+s.trapped*.12;
 // About three quarters of the cooling lowers the temperature at the rated point. Slow air over a cold coil gives up more water, so that share falls.
 const flowing=Math.max(60,cfm),usual=clamp(.75+.026*((s.indoor-s.wet)-13),.5,1),supply=Math.min(s.indoor,Math.max(Te+3,s.indoor-usual*Q/(1.08*flowing),coldest(s,Q,flowing))),shr=clamp((s.indoor-supply)*1.08*flowing/Q,.05,1);
 return{on:true,...s,suction,head,evap:Te,cond:Tc,seenCond:seenTc,superheat:SH,subcool:seenTc-liquidT,trueSubcool:SC,suctionT,liquidT,discharge,afterValve:Te,btuh:Q,tons:Q/12000,watts:W,amps:W/(230*.95),supply,shr,split:s.indoor-supply,ratio:(head+14.7)/(suction+14.7),
  freezing:Te<=30,flooding:SH<1.5,quality:clamp(.18+(liquidT-Te-60)*.004+flash*.6,.08,.75),flash,flow:Q/Q0,eer:(Q)/(W+440*s.tons/3),drierDrop:s.restrict>.35?clamp((s.restrict-.3)*34,2,24):0,cutout:head>610?'high':suction<50?'low':null}}
/** Switched off long enough to settle: both sides sit at one pressure set by the coolest coil. */
function rest(s){const t=Math.min(s.outdoor,s.indoor),p=psat(t)+s.trapped;return{on:false,...s,suction:p,head:p,evap:t,cond:t,seenCond:tsat(p),superheat:0,subcool:0,trueSubcool:0,suctionT:s.indoor,liquidT:s.outdoor,discharge:s.outdoor,afterValve:s.indoor,btuh:0,tons:0,watts:0,amps:0,supply:s.indoor,split:0,ratio:1,freezing:false,flooding:false,quality:.3,flash:0,flow:0,eer:0,drierDrop:0,cutout:null}}
/** What superheat a fixed-orifice system should show: the common field rule, (3 × indoor wet bulb − 80 − outdoor dry bulb) ÷ 2. */
const target=(wet,outdoor)=>(3*wet-80-outdoor)/2;

/* ---------- faults a tech gets called for ----------
   set: what is wrong. clue: what a careful look finds. fix, why: what to do and how the numbers show it. */
const FAULTS={
 leak:{name:'Low charge from a leak',set:{charge:.72},clue:'Oil stain at a flare nut on the liquid line',fix:'Recover the charge, repair the leak, pressure test with nitrogen, evacuate, then weigh in the charge.',why:'High superheat with low subcooling. The coil runs out of liquid early, and there is little liquid waiting in the condenser.'},
 over:{name:'Overcharge',set:{charge:1.24},clue:'A sticker from last week: “Topped off, 2 lb”',fix:'Recover refrigerant into a cylinder until subcooling meets the data plate.',why:'High head with high subcooling. Extra liquid backs up in the condenser and takes away space for condensing.'},
 filter:{name:'Dirty air filter',set:{air:.42},clue:'The filter is gray and bowed in',fix:'Replace the filter, thaw the coil, then check airflow before you touch the charge.',why:'Low suction with normal superheat on a TXV. The coil gets too little heat, so it runs cold and can freeze.'},
 condenser:{name:'Dirty condenser coil',set:{condAir:.42},clue:'Cottonwood fluff covers the outdoor coil',fix:'Lock out the power and prove it dead. Rinse the coil from the inside out, then measure again.',why:'High head with ordinary subcooling. The condenser cannot give its heat to the air.'},
 drier:{name:'Plugged liquid line drier',set:{restrict:.62},clue:'The drier outlet is cooler than its inlet',fix:'Recover the charge, replace the drier, pressure test with nitrogen, evacuate, then weigh in the charge.',why:'High superheat with normal or high subcooling. There is liquid, but it cannot get through.'},
 valves:{name:'Worn compressor valves',set:{valves:.5},clue:'The compressor shell is very hot and the amps are low',fix:'Confirm with the maker’s test, then replace the compressor and find out why it failed.',why:'High suction, low head and low amps. The compressor cannot build a difference in pressure. Confirm it with the maker’s test before you replace it.'},
 air:{name:'Air in the system',set:{trapped:62},clue:'The last repair ticket shows no vacuum reading',fix:'Recover the charge, put in a new drier, pressure test with nitrogen, evacuate below 500 microns, prove it holds, then weigh in fresh refrigerant.',why:'Head pressure is above what the liquid temperature can explain, so subcooling looks too good. The compressor pushes against that extra pressure, and its amps go up.'},
 bulb:{name:'TXV stuck nearly closed',set:{stuck:'closed'},clue:'The drier has no temperature drop, but the valve is starving the coil',fix:'Check the bulb, its clamp and its insulation first. If they are good, recover the charge and replace the valve and the drier. Then pressure test, evacuate and weigh in the charge.',why:'High superheat with normal or high subcooling, and no temperature drop at the drier. The stop is at the valve.'}
};
const api={run,psat,tsat,target,CHART,BASE,FAULTS};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else(root.Rig=root.Rig||{}).cycle=api;
})(typeof window!=='undefined'?window:globalThis);
