/* The bench, part 1: what the refrigerant, the water and the pumps really do. Pure math, no pictures, runs in Node too.

   const M=Bench.model;
   M.system({lb,amb,held,free,leak})   a split system: refrigerant, oil that holds some of it, water, a leak
   M.cylinder({lb,T,wc,tare,air})      a recovery cylinder
   M.recover(sys,cyl,how,dt)           run the recovery machine for dt minutes. how: {from:'vapor'|'liquid'|'pushpull',cores,on,out}. Gives back the flow and the pressures.
   M.settle(sys,dt)                    nothing running: cold liquid warms up and refrigerant boils out of the oil, so pressure comes back
   M.required({kind,charge,made})      the recovery level the rule asks for
   M.capacity({wc,tare,sg})            how much a cylinder may hold
   M.evacuate(sys,how,dt)              run the vacuum pump. how: {path,open,on,pump:{wet,ballast}}. Gives back microns at the system and at the pump.
   M.stand(sys,minutes)                the standing test as a list of readings, without touching sys
   M.judge(list)                       tight, moisture, leak or pump (it never got low), from the shape of that list
   M.testPressure(p1,t1,t2)            nitrogen pressure after a temperature change
   M.charge(sys,from,dt)               let liquid refrigerant into the system
   Units: pounds, °F, psia inside and psig in answers, cubic feet, minutes, grams of water, microns of mercury.

   What is exact and what is a teaching model:
   Saturation, density and boiling heat are real R-410A and water properties. Hose flow is the standard vacuum formula for round tubes (Knudsen, air, 20 °C).
   Volumes, heat transfer and how fast water leaves the oil are typical values for a 3-ton split with a 25 ft line set, set so times land where techs see them.
   tests/bench.js checks every direction and size this is meant to show. */
(function(root){
'use strict';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),ATM=14.696,PSI_HG=2.036,MICRON=51715;   // microns in one psi

/* ---------- R-410A ---------- */
/* °F, psia, liquid lb/ft³, vapor lb/ft³, Btu to boil a pound. The pressures from -40 up are the R-410A chart this site prints (CHART in rig/cycle.js) plus 14.7,
   so a gauge here reads what the chart says: 235 psig at 80 °F. */
const TAB=[[-90,5.92,87.4,.1106,123.1],[-80,8.22,86.34,.1504,121.1],[-70,11.18,85.27,.2008,119.2],[-60,14.94,84.19,.2638,117.2],[-50,19.65,83.08,.3415,115.1],[-40,25.7,81.96,.4363,113],[-30,32.52,80.82,.5508,110.8],[-20,40.7,79.65,.6879,108.6],[-10,51.17,78.46,.8508,106.2],[0,62.7,77.23,1.0431,103.8],[10,76.7,75.97,1.269,101.2],[20,92.7,74.66,1.5332,98.6],[30,111.7,73.31,1.8413,95.8],[40,132.7,71.91,2.1997,92.8],[50,157.7,70.45,2.6164,89.7],[60,184.7,68.91,3.1011,86.4],[70,215.7,67.29,3.6658,82.8],[80,249.7,65.58,4.3263,79],[90,288.7,63.74,5.1035,74.9],[100,332.7,61.76,6.0262,70.3],[110,379.7,59.58,7.1365,65.3],[120,432.7,57.15,8.4999,59.7],[130,490.7,54.34,10.2284,53.2],[140,553.7,50.9,12.5451,45.2],[150,622.7,46.13,16.0427,34.5]];
const R=10.7316,MW=72.585,abs=t=>t+459.67;
function look(t,col,log){t=clamp(t,-90,150);let i=1;while(i<TAB.length-1&&TAB[i][0]<t)i++;const a=TAB[i-1],b=TAB[i];if(!log){const f=(t-a[0])/(b[0]-a[0]);return a[col]+(b[col]-a[col])*f}const f=(1/abs(t)-1/abs(a[0]))/(1/abs(b[0])-1/abs(a[0]));return Math.exp(Math.log(a[col])+(Math.log(b[col])-Math.log(a[col]))*f)}
const psat=t=>look(t,1,true),rhoL=t=>look(t,2),rhoV=t=>look(t,3,true),boilHeat=t=>look(t,4);
const tsat=p=>{let a=-90,b=150;for(let i=0;i<40;i++){const m=(a+b)/2;if(psat(m)<p)a=m;else b=m}return(a+b)/2};
/** Real gas correction that is exact at zero pressure and at saturation. */
const bend=t=>{const p=psat(t);return(1-p*MW/(rhoV(t)*R*abs(t)))/p};
const gas=(p,t)=>{p=Math.min(p,psat(t));return p*MW/(R*abs(t)*(1-bend(t)*p))};
/** Pressure of some pounds in a space, all at one temperature. */
const press=(lb,vol,t)=>{if(lb<=0)return 0;if(lb>=rhoV(t)*vol)return psat(t);const k=lb/vol*R*abs(t);return k/(MW+k*bend(t))};
const psig=p=>p-ATM,vacuum=p=>(ATM-p)*PSI_HG;
/** How a compound gauge would say it: psig above zero, inches of mercury below. */
const gauge=p=>p>=ATM?{v:p-ATM,unit:'psig',n:p-ATM}:{v:(ATM-p)*PSI_HG,unit:'in Hg',n:-(ATM-p)*PSI_HG};

/* ---------- water ---------- */
/** Vapor pressure of water, or of ice below 32 °F, in microns (ASHRAE Hyland and Wexler equations). */
const water=t=>{const T=abs(t);const y=t<32?-1.0214165e4/T-4.8932428-5.376579e-3*T+1.9202377e-7*T*T+3.5575832e-10*T**3-9.0344688e-14*T**4+4.1635019*Math.log(T):-1.0440397e4/T-1.129465e1-2.7022355e-2*T+1.289036e-5*T*T-2.4780681e-9*T**3+6.5459673*Math.log(T);return Math.exp(y)*MICRON};
/** The temperature water boils at under a vacuum. */
const boils=m=>{let a=-90,b=212;m=clamp(m,1,760000);for(let i=0;i<44;i++){const c=(a+b)/2;if(water(c)<m)a=c;else b=c}return(a+b)/2};

/* ---------- the rule ---------- */
/** 40 CFR 82.156, Table 1. kind: 'low'|'medium'|'high'|'veryhigh'|'small'. charge in lb. made: 'after' or 'before' November 15, 1993, the date the recovery equipment was made. */
function required(o={}){
 const {kind='high',charge=0,made='after',running=true}=o,late=made!=='before',big=charge>=200;
 if(kind==='small')return{share:late&&running?.9:.8,vac:4,say:`${late&&running?90:80} percent of the charge, or 4 in Hg of vacuum`};
 if(kind==='low')return{abs:25,p:25/25.4/PSI_HG,vac:28.9,say:'25 mm Hg absolute'};
 const v=kind==='veryhigh'?0:kind==='high'?(big?late?10:4:0):big?late?15:4:late?10:4;
 return{vac:v,p:ATM-v/PSI_HG,say:v?`${v} in Hg of vacuum`:'0 in Hg, the same as 0 psig'}}
/** Which row a refrigerant falls in, by its pressure at 104 °F. */
const pressureKind=psia=>psia>355?'veryhigh':psia>=170?'high':psia>=45?'medium':'low';

/* ---------- the cylinder ---------- */
const SG=1.06,FT3=62.37;   // R-410A liquid at 77 °F against water, the figure the makers print, and a pound of water's worth of space
const capacity=({wc=47.7,tare=28.7,sg=SG,limit=.8}={})=>{const net=limit*wc*sg;return{net,gross:net+tare,room:(have=0)=>Math.max(0,net-have)}};
const cylinder=o=>({wc:47.7,tare:28.7,lb:0,T:80,amb:80,air:0,ice:false,...o});
/** Share of the inside that is liquid. Over 1 means there is no room left. */
function liquid(c){const v=c.wc/FT3;return Math.max(0,(c.lb-rhoV(c.T)*v)/(rhoL(c.T)-rhoV(c.T))/v)}
/** How hard liquid R-410A pushes back when it is squeezed, psi for a full squeeze to nothing. It gets softer as it nears its critical point, 160 °F. Within 8 percent of CoolProp from 60 to 145 °F. */
const stiff=t=>{const x=Math.max(10,160-t);return x*(56+1.55*x)};
/** Pressure in a cylinder, psia. Air that got in adds its own. Once it is full of liquid there is no vapor left to give way, and each degree adds several times as much pressure as before. */
function cylinderP(c){const v=c.wc/FT3,s=liquid(c),over=c.lb/(rhoL(c.T)*v)-1,air=c.air*abs(c.T)/abs(80)/Math.max(.03,1-s);return over<=0?press(c.lb,v,c.T)+air:Math.min(psat(c.T)+stiff(c.T)*over*(1+7*over)+air,2000)}
/** The temperature that fills a cylinder to the top with liquid. */
function fullAt(lb,wc=47.7){const v=wc/FT3;let a=0,b=150;if(lb<rhoL(150)*v)return null;for(let i=0;i<40;i++){const m=(a+b)/2;if(lb/v<rhoL(m))a=m;else b=m}return(a+b)/2}
/** Heat in, heat out. in: lb of refrigerant that just arrived, at `from` °F, with a share `raw` still vapor. */
function warm(c,dt,add=0,from=c.T,raw=0){const hold=c.tare*.11+c.lb*.4,q=add*(.4*(from-c.T)+raw*boilHeat(c.T)),ua=c.ice?95:9,to=c.ice?40:c.amb;c.T+=q/hold;c.T=to+(c.T-to)*Math.exp(-ua*dt/60/hold)}

/* ---------- the system being serviced ---------- */
/** lb refrigerant in all; oil: the most its oil can hold at rest; held and free: grams of water in the oil and loose; dry: gas pressure that is not refrigerant (air or nitrogen), microns; leak: how fast it would rise under vacuum, microns a minute */
function system(o={}){const s={vol:.45,lb:6.875,amb:80,T:80,oil:.3,inOil:null,dry:0,vapor:0,held:.4,free:0,gassy:0,leak:0,...o};if(s.inOil===null)s.inOil=Math.min(s.lb*.3,s.oil);return s}
function inside(s){
 const loose=Math.max(0,s.lb-s.inOil);let p=psat(s.T),vl=0;const g=gas(p,s.amb);let liq=loose-g*s.vol;if(liq>0){vl=liq/rhoL(s.T);liq=loose-g*(s.vol-vl)}
 if(liq<=0){liq=0;p=Math.min(press(loose,s.vol,s.amb),psat(s.amb))}return{p:p+s.dry/MICRON,liquid:Math.max(0,liq),loose}}
const systemP=s=>inside(s).p;
/** Refrigerant leaves the oil slowly as pressure drops. */
function oilGives(s,p,dt){const even=s.oil*clamp(p/251,0,1);s.inOil+=(Math.min(even,s.lb)-s.inOil)*(1-Math.exp(-dt/3.5))}
const WET=7,UA=55;   // Btu per °F of the metal the last liquid sits in, and Btu an hour per °F it takes in from outside
function pool(s,boiled,dt){const hold=WET+inside(s).liquid*.4;s.T-=boiled*boilHeat(s.T)/hold;s.T=s.amb+(s.T-s.amb)*Math.exp(-UA*dt/60/hold)}
function settle(s,dt){for(let left=dt;left>1e-9;){const h=Math.min(left,.25);left-=h;pool(s,0,h);oilGives(s,systemP(s),h)}return{p:systemP(s)}}

/* ---------- recovery ---------- */
/* A mid-size machine: rated about .5 lb a minute on vapor, 5 on liquid, 14 on push-pull with R-410A. Cuts out at 550 psig. */
const MACHINE={disp:.3,clear:.045,vapor:.5,liquid:5,push:14,trip:550,ua:150};
/** What is left of each piston stroke once squeezed gas in the head swells back. It is why no machine pulls a deep vacuum against a hot cylinder. */
const breath=(ps,pd)=>clamp(1+MACHINE.clear-MACHINE.clear*Math.pow(Math.max(1,pd/Math.max(.5,ps)),1/1.15),0,1);
function recover(s,c,how={},dt){
 const o={from:'vapor',on:true,out:true,cores:true,...how},r={lb:0,rate:0,p:0,head:0,trip:false,liquid:false,vented:0,relief:false};
 for(let left=dt;left>1e-9;){
  const h=Math.min(left,.05);left-=h;const now=inside(s),pc=cylinderP(c);let m=0,raw=0,at=s.amb+5,boiled=0;
  r.p=now.p;r.head=pc+4;
  if(o.out)how.head=0;
  // With the outlet shut there is nowhere to push. Head pressure climbs until the switch trips.
  if(o.on&&!o.out){how.head=Math.max(r.head,how.head||0)+900*h;r.head=how.head;if(psig(r.head)>=MACHINE.trip){r.trip=true;r.head=MACHINE.trip+ATM;break}}
  else if(o.on){
   const slow=clamp(1.55-r.head/530,.3,1.12);
   // Only the liquid that can reach the port comes out as liquid. The rest lies in low spots and has to boil.
   if(s.reach===undefined)s.reach=now.liquid*.75;
   if(o.from!=='vapor'&&s.reach>.02&&now.liquid>.02){const cap=o.from==='pushpull'?MACHINE.push:MACHINE.liquid*(o.cores?.55:1);m=Math.min(cap*slow*clamp((now.p-20)/80,.05,1)*h,s.reach);s.reach-=m;r.liquid=true;at=Math.max(s.T,s.amb)+4}
   else{r.liquid=false;m=Math.min(MACHINE.disp*gas(now.p,s.amb)*breath(now.p,r.head)*(o.cores?.9:1),MACHINE.vapor*slow)*h;boiled=now.liquid>0?m:0;
    // The machine's own coil turns vapor to liquid only if it can get hot enough above the air. What it cannot, the cylinder must.
    const can=Math.max(0,tsat(r.head)-s.amb)*MACHINE.ua/60*h;raw=clamp(1-can/Math.max(1e-9,m*90),0,.9)}
   m=Math.min(m,Math.max(0,s.lb-s.inOil));s.lb-=m;c.lb+=m;r.lb+=m}
  pool(s,boiled,h);oilGives(s,systemP(s),h);warm(c,h,m,at,raw);r.rate=m/h;
  if(psig(cylinderP(c))>600){r.relief=true;const lost=Math.min(c.lb,.6*h*8);c.lb-=lost;r.vented+=lost}
  if(o.on&&o.out&&psig(cylinderP(c))+4>=MACHINE.trip){r.trip=true;r.head=MACHINE.trip+ATM;break}}
 r.p=systemP(s);r.cylinder=cylinderP(c);r.fill=liquid(c);r.recovered=c.lb;return r}

/* ---------- the vacuum ---------- */
const LITER=28.317,GRAM=9.7e-7,CM={'1/4':.635,'3/8':.9525,'1/2':1.27};   // grams of water vapor in a liter at one micron, near 77 °F
/** Air flow a round tube allows, liters a second. d and l in centimeters, p in microns. From smooth flow down to single molecules. */
function tube(d,l,p){const q=p/750.06;return 135*d**4/l*q+12.1*d**3/l*(1+192*d*q)/(1+237*d*q)}
/** Every piece in line slows the pull. A piece: {d,l,n} n of them side by side. */
const through=(path,p)=>1/path.reduce((a,x)=>a+1/(tube(x.d,x.l,p)*(x.n||1)),0);
/** The usual ways to hook a pump up. via: 'direct' from a core tool to the pump, or 'manifold' through the gauges. */
function path({bore='1/2',feet=6,cores=0,via='direct',hoses=1}={}){
 const end={d:.48,l:3},p=[];if(cores)p.push({d:.2,l:.8,n:hoses});p.push({d:CM[bore],l:feet*30.48,n:hoses},{...end,n:hoses},{...end,n:hoses});
 if(via==='manifold')p.push({d:.48,l:14},{d:CM[bore],l:5*30.48},end,end);return p}
const PUMP={cfm:6,best:15};
/** The lowest a pump can pull. Water in the oil keeps boiling inside the pump, and an open gas ballast lets a little air in on purpose. */
const floorOf=({wet=0,ballast=false}={})=>PUMP.best+2600*wet*wet+(ballast?600:0);
const CAP=2,GIVE=.25;   // grams of water that soak the oil and the walls, and how freely it comes out, liters a second
/** The pressure the water left inside would settle at if you waited. */
const waterAt=s=>s.free>.001?water(s.T):water(s.T)*clamp(s.held/CAP,0,1);
function pull(P,C,S,low){let a=0,b=P;for(let i=0;i<26;i++){const m=(a+b)/2;if(C*(P-m)>S*Math.max(0,m-low))a=m;else b=m}return(a+b)/2}
/** s.dry air and nitrogen, s.vapor water vapor, s.gassy gas still in the oil: all microns. */
function evacuate(s,how={},dt){
 const o={path:path(),open:true,on:true,pump:{wet:0,ballast:false},...how},V=s.vol*LITER,S=PUMP.cfm*LITER/60,r={};let pump=null;
 for(let left=dt*60;left>1e-9;){
  const h=Math.min(left,2);left-=h;const P=s.dry+s.vapor;let out=0;pump=P;
  if(o.open&&o.on){const C=through(o.path,Math.max(5,P)),low=floorOf(o.pump);pump=pull(P,C,S,low);out=P>low?Math.max(0,C*(P-pump)/Math.max(P,1)):0;
   if(P<low){s.dry+=(low-P)*(1-Math.exp(-h/40))}}
  else if(o.open&&!o.on)s.dry+=(760000-P)*(1-Math.exp(-h/90));   // the pump stopped with the way open: air comes back through it
  // Water: loose water boils until it is gone, then what the oil and walls hold comes out more and more slowly.
  const even=waterAt(s),give=s.free>.001?GIVE*28:GIVE,k=out+give,to=give*even/k,was=s.vapor;s.vapor=to+(s.vapor-to)*Math.exp(-k*h/V);
  const gone=out*(to*h+(was-to)*(1-Math.exp(-k*h/V))*V/k)*GRAM,left2=Math.max(0,gone+(s.vapor-was)*V*GRAM);if(s.free>0){s.free-=left2;if(s.free<0){s.held+=s.free;s.free=0}}else s.held=clamp(s.held-left2,0,CAP);
  if(o.pump&&gone>0)o.pump.wet=clamp((o.pump.wet||0)+gone/(o.pump.ballast?40:7),0,1);
  // Dry gas: what is there, what the oil gives up, and what leaks in. Below half an atmosphere a leak runs at a steady rate.
  const oil=.0225,add=oil*Math.max(0,s.gassy-s.dry)+s.leak/60*V*(P<380000?1:Math.max(0,1-P/760000)*2);s.gassy=Math.max(0,s.gassy-oil*Math.max(0,s.gassy-s.dry)*h/2.7);
  const k2=out,stay=k2>1e-6?add/k2:0;s.dry=k2>1e-6?stay+(s.dry-stay)*Math.exp(-k2*h/V):s.dry+add*h/V;s.dry=Math.min(760000,s.dry)}
 r.system=s.dry+s.vapor;r.pump=o.open&&o.on?Math.min(pump,r.system):r.system;return r}
/** Watch the gauge with the pump shut off from the system. */
function stand(s,minutes=10,every=.5){const c={...s},list=[{t:0,m:c.dry+c.vapor}];for(let t=every;t<=minutes+1e-6;t+=every){evacuate(c,{open:false},every);list.push({t,m:c.dry+c.vapor})}return list}
/** Read the shape. Flat and low passes. A rise that bends over and goes flat is water. A rise that never bends is a leak. Flat but high from the start means the pump never got there. */
function judge(list,limit=1000){
 const n=list.length;if(n<4)return{kind:'short'};const a=list[0],z=list[n-1],i=Math.max(1,Math.round((n-1)*.25)),j=Math.min(n-2,Math.round((n-1)*.7)),first=(list[i].m-a.m)/(list[i].t-a.t),last=(z.m-list[j].m)/(z.t-list[j].t),flat=last<12||last<first*.22;
 const kind=z.m<=limit&&last<=25?'tight':a.m>limit*.9&&z.m-a.m<120?'pump':flat?'moisture':'leak';return{kind,start:a.m,end:z.m,rise:z.m-a.m,first,last}}

/* ---------- pressure test and charging ---------- */
/** Nitrogen in a closed system follows the absolute temperature. psig in, psig out. */
const testPressure=(p,t1,t2)=>(p+ATM)*abs(t2)/abs(t1)-ATM;
/** Nitrogen under test, with a leak that would show as `leak` microns a minute under vacuum. */
const testHold=(p,minutes,leak=0)=>(p+ATM)*Math.exp(-leak*minutes/760000*.9)-ATM;
/** Liquid from a supply cylinder. It keeps flowing because the indoor coil is cooler than the cylinder. */
function charge(s,{supply=80,cold=72,open=1}={},dt){let got=0,rate=0;for(let left=dt;left>1e-9;){const h=Math.min(left,.02);left-=h;const p=press(s.lb,s.vol,cold)+s.dry/MICRON,d=Math.max(0,psat(supply)-p);rate=open*.035*Math.sqrt(rhoL(supply)*d);s.lb+=rate*h;got+=rate*h}return{lb:got,rate,p:press(s.lb,s.vol,cold)}}

const lboz=lb=>{let o=Math.round(lb*160)/10,l=Math.floor(o/16+1e-9);o=Math.round((o-l*16)*10)/10;return{lb:l,oz:o}};
const API={ATM,SG,psat,tsat,rhoL,rhoV,gas,press,psig,vacuum,gauge,water,boils,required,pressureKind,capacity,cylinder,cylinderP,liquid,fullAt,warm,system,inside,systemP,settle,recover,breath,MACHINE,PUMP,tube,through,path,floorOf,waterAt,evacuate,stand,judge,testPressure,testHold,charge,lboz};
if(typeof module!=='undefined')module.exports=API;else(root.Bench=root.Bench||{}).model=API;
})(typeof window!=='undefined'?window:globalThis);
