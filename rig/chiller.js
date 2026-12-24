/* The rig: a live chilled water plant. A low-pressure centrifugal chiller, its two water loops and its cooling tower.
   const p=Rig.Chiller.make({load:200});   a building that needs 200 tons. The nameplate says 300.
   p.set({wb:70})                          the outdoor wet bulb. Also gpm, towerGpm, set (leaving water), fan, fill, scale, air.
   p.now()                                 every reading: supply, back, range, approach, vacuum, head, kwton ...
   p.week()                                let a week go by. A leak lets air in and the purge unit takes it out.

   A teaching model, not a selection program. What it is built on:
     tons = gallons a minute x degrees / 24, both loops
     the tower is solved with the Merkel method: water gives up heat to air by its enthalpy, so the wet bulb is the floor
     the fill is sized so 900 gallons a minute go from 95 to 85 °F at a 78 °F wet bulb, which is how a 300 ton tower is rated
     refrigerant pressures are R-1233zd(E), from the reference equation of state
     power follows lift: how far the compressor has to raise the heat, from the evaporator's temperature to the condenser's
   tests/rig_chiller.js checks all of it against the numbers in the written lesson. */
(function(root){
'use strict';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),mix=(a,b,t)=>a+(b-a)*t;
/* °F: psia for R-1233zd(E) */
const CHART=[[20,5.21],[30,6.70],[40,8.52],[50,10.71],[60,13.32],[70,16.42],[80,20.05],[90,24.29],[100,29.18],[110,34.81],[120,41.24],[130,48.53],[140,56.78]],ATM=14.696;
const look=(t,C)=>{t=clamp(t,C[0][0],C.at(-1)[0]);let i=1;while(i<C.length-1&&C[i][0]<t)i++;const [a,p]=C[i-1],[b,q]=C[i];return Math.exp(mix(Math.log(p),Math.log(q),(t-a)/(b-a)))};
const psia=t=>look(t,CHART);
/** A gauge reading: psig above the air outside, inches of mercury of vacuum below it. */
const gauge=p=>p>=ATM?{v:p-ATM,unit:'psig'}:{v:(ATM-p)*2.036,unit:'in. Hg vacuum'};
/* Moist air, sea level */
const pws=t=>{const c=(t-32)/1.8;return .088649*Math.exp(17.62*c/(243.12+c))},wsat=t=>{const p=pws(t);return .62198*p/(ATM-p)},hsat=t=>.24*t+wsat(t)*(1061+.444*t);
/** How big a job the tower has: Merkel's number for cooling water from hot to cold with air that comes in at this wet bulb. lg is pounds of water per pound of air. */
function merkel(hot,cold,wb,lg){const h1=hsat(wb),r=hot-cold;let s=0;for(const f of [.1,.4,.6,.9]){const d=hsat(cold+f*r)-(h1+lg*f*r);if(d<=.05)return 1e3;s+=1/d}return r/4*s}
const RATED=900,LG=1.3,POWER=-.6,FILL=merkel(95,85,78,LG)*Math.pow(LG,-POWER);
/** Water leaving a tower that must drop it by `range`. fan is air moved, fill is how good the wet deck is, both 1 when new. */
function tower(range,wb,gpm=RATED,fan=1,fill=1){
 const lg=LG*gpm/RATED/Math.max(.08,fan),can=FILL*Math.pow(lg,POWER)*fill;let a=wb+.05,b=wb+90;
 for(let i=0;i<50;i++){const m=(a+b)/2;if(merkel(m+range,m,wb,lg)>can)a=m;else b=m}return b}
const tons=(gpm,dt)=>gpm*dt/24,range=(q,gpm)=>q/(500*gpm);
const BASE={load:200,name:300,gpm:480,towerGpm:900,set:44,wb:78,db:95,fan:1,fill:1,scale:0,air:0,leak:0,purge:true,on:true,cycles:4,floor:55};

function make(o={}){
 const s={...BASE,...o},w={weeks:0,ran:0,last:0};
 function solve(){
  const L=s.on?Math.max(0,s.load):0;let q=Math.min(L,s.name*1.08),kw=q*.58,r={};
  for(let i=0;i<14;i++){
   const heat=q*12000+kw*3412.14,rg=range(heat,s.towerGpm),cold=Math.max(s.floor,tower(Math.max(.05,rg),s.wb,s.towerGpm,s.fan,s.fill)),hot=cold+rg,part=q/s.name;
   // A bypass valve keeps tower water from getting too cold for the machine, so it never goes under s.floor.
   // Leaving water stays at the set point until the machine runs out. Then it drifts up.
   const supply=s.set+(L-q)*24/s.gpm,evap=supply-(.6+1.6*part),clean=.4+1.8*part,cap=clean*(1+4.2*s.scale),sat=hot+cap;
   // Air takes up room in the condenser. The gauge reads refrigerant plus air, and the tubes under the air stop working.
   const seen=psia(sat+3.2*s.air)+5.2*s.air,cond=sat+3.2*s.air,work=satAt(seen),lift=Math.max(4,work-evap),eff=.655*(1-.32*Math.pow(1-clamp(part,.1,1),2.2)),cop=eff*(evap+459.67)/lift;
   const most=s.name*(1.02-.011*(lift-55));q=q+(Math.min(L,Math.max(20,most))-q)*.6;kw=q*3.5169/cop;r={q,kw,heat,range:rg,cold,hot,supply,back:supply+q*24/s.gpm,evap,cond,seen,lift,cop,capproach:sat-hot,eapproach:supply-evap,most}}
  return r}
 const api={s,w,set(v){Object.assign(s,v);return api},
  /** One week. Air leaks in through anything under vacuum. The purge pumps it back out, and its hours tell on the leak. */
  week(n=1){for(let i=0;i<n;i++){const into=.02+s.leak*.5;s.air=clamp(s.air+into,0,1);let out=0;if(s.purge){out=Math.min(s.air,.9);s.air-=out}w.last=out*22;w.ran+=w.last;w.weeks++}return api},
  now(){const r=solve(),ev=psia(r.evap),g=gauge(ev),part=s.on?r.q/s.name:0,evapWater=s.towerGpm*r.range*.001;
   return{...s,tons:r.q,part,supply:r.supply,back:r.back,drop:r.back-r.supply,towerIn:r.hot,towerOut:r.cold,range:r.range,approach:r.cold-s.wb,evap:r.evap,cond:r.cond,evapPsia:ev,condPsia:r.seen,vacuum:g.unit==='psig'?0:g.v,head:r.seen-ATM,lift:r.lift,
    kw:s.on?r.kw:0,kwton:r.q>1?r.kw/r.q:0,cop:r.cop,heat:s.on?r.heat:0,rejected:r.heat/12000,condApproach:r.capproach,evapApproach:r.eapproach,smoke:evapWater,bleed:evapWater/(s.cycles-1),purgeHours:w.last,weeks:w.weeks,short:Math.max(0,s.load-r.q)}}};
 return api}
/** The temperature that goes with a pressure. */
function satAt(p){let a=20,b=140;for(let i=0;i<40;i++){const m=(a+b)/2;psia(m)>p?b=m:a=m}return(a+b)/2}
const api={make,tower,merkel,tons,range,psia,satAt,gauge,hsat,pws,wsat,ATM,CHART};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else(root.Rig=root.Rig||{}).Chiller=api;
})(typeof window!=='undefined'?window:globalThis);
