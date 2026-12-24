/* The rig: hot water you can push around. A storage tank in layers, water that grows as it warms, a cushion of air, a relief valve, and a heat pump.

   const t=Rig.tank.make({set:120,cold:55});      a 40 gallon class gas heater, 16 layers, bottom first in t.t
   Rig.tank.step(t,60);                           one minute goes by: burner, tap, thermostat, pressure, relief valve
   Rig.tank.drawn(20,{hot:120,cold:55})           the layers after 20 gallons have been used
   Rig.tank.grow(40,50,120)                       gallons that 40 gallons grows by, from 50 to 120 °F
   Rig.tank.cushion(2,60,.45)                     psi in a 2 gallon expansion tank set at 60 psi once .45 gallon has pushed in
   Rig.tank.burn(130)                             seconds of 130 °F water that can give most adults a third-degree burn
   Rig.tank.heatPump({room:68,water:120})         heat into the water, heat out of the air, watts

   This is a teaching model, not a design tool. The heater is a 38 gallon tank with a 36,000 Btu/h burner that recovers 36.4 gallons an hour at a 90 °F rise,
   so 76% of the gas heat ends up in the water. Water density is the ordinary handbook table. tests/rig_tank.js checks the direction and size of everything here. */
(function(root){
'use strict';
/* STIFF: gallons a full steel tank and its pipes give for each psi. Steel and water hardly give at all. */
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),N=16,ATM=14.7,STIFF=.0008;
/* °F: pounds in a cubic foot of water */
const DENSITY=[[32,62.42],[40,62.42],[50,62.41],[60,62.37],[70,62.30],[80,62.22],[90,62.11],[100,62.00],[110,61.86],[120,61.71],[130,61.55],[140,61.38],[150,61.20],[160,61.00],[170,60.80],[180,60.58],[190,60.36],[200,60.12],[212,59.83],[240,59.08]];
const line=(L,x)=>{x=clamp(x,L[0][0],L.at(-1)[0]);let i=1;while(i<L.length-1&&L[i][0]<x)i++;const [a,p]=L[i-1],[b,q]=L[i];return p+(q-p)*(x-a)/(b-a)};
const density=t=>line(DENSITY,t);
/** How many more gallons the same water takes up. */
const grow=(gal,from,to)=>gal*(density(from)/density(to)-1);
/** Pressure in a tank with an air cushion, once `gal` of water has pushed in. The air was set at `pre` psi before any water came. */
const cushion=(size,pre,gal)=>(pre+ATM)*size/Math.max(size*.02,size-gal)-ATM;

/* Consumer Product Safety Commission: most adults, third-degree burn */
const BURN=[[120,300],[130,30],[140,6],[150,2]];
const burn=t=>t<120?Infinity:Math.exp(line(BURN.map(([a,s])=>[a,Math.log(s)]),t));
const burnText=t=>{const s=burn(t);return s===Infinity?'over 5 min':t>150?'under 2 s':s>=290?'5 min':s>=60?`${(s/60).toFixed(1)} min`:`${Math.round(s)} s`};
/** What Legionella does: it grows best from 77 to 113 °F, and 140 °F is the advice for stored water. */
const germs=t=>t<68?'too cold to grow':t<77?'grows slowly':t<=113?'grows fast':t<139.5?'can survive':'dies off';

/** Layers, bottom first, after `used` gallons of hot have been replaced from below. The two waters blend over a few gallons. */
function drawn(used,{hot=120,cold=55,gal=38,blend=6}={}){return Array.from({length:N},(_,i)=>{const x=clamp(((i+.5)/N*gal-used)/blend+.5,0,1);return cold+(hot-cold)*x*x*(3-2*x)})}
const mean=a=>a.reduce((x,y)=>x+y,0)/a.length;

function make(o={}){const s={gal:38,input:36000,eff:.76,set:120,cold:55,room:70,gas:true,tap:0,dip:true,diff:14,stuck:false,sediment:0,house:60,closed:true,tank:2,capped:false,...o};
 s.t=o.t?o.t.slice():new Array(N).fill(o.start??s.set);s.firing=false;s.time=0;s.spilled=0;s.base=mean(s.t);s.relief=false;press(s);return s}
/** Pressure in a house where a check valve keeps the grown water from going back to the street. */
function press(s){
 const now=mean(s.t),top=s.t[N-1];if(s.tap>0||!s.closed){s.base=now;s.psi=s.house}
 else{const g=Math.max(0,grow(s.gal,s.base,now)-s.spilled);s.grown=g;s.psi=s.tank?cushion(s.tank,s.house,g):s.house+g/STIFF}
 const hot=top>=210,high=s.psi>=150;s.relief=!s.capped&&(hot||high);
 if(s.relief&&high){s.spilled+=Math.max(0,(s.psi-150)*STIFF);s.psi=150}
 s.out=top;s.mean=now;return s}
function mixUp(t){for(let pass=0;pass<N;pass++){let calm=true;for(let i=0;i<N-1;i++)if(t[i]>t[i+1]+.01){let a=t[i]+t[i+1],n=2,j=i+2;while(j<N&&a/n>t[j]+.01){a+=t[j];n++;j++}for(let k=i;k<i+n;k++)t[k]=a/n;calm=false}if(calm)break}}
function step(s,seconds){
 let left=seconds;const node=s.gal/N,lb=node*density(100)/7.4805;
 while(left>1e-6){
  const flow=s.tap/60+(s.relief&&s.t[N-1]>=210?.12:0),dt=Math.min(left,10,flow?node*.45/flow:10);left-=dt;s.time+=dt;
  const feel=(s.t[0]+s.t[1]+s.t[2])/3;if(!s.gas)s.firing=false;else if(s.stuck)s.firing=true;else if(feel<s.set-s.diff)s.firing=true;else if(feel>=s.set)s.firing=false;
  if(s.firing){const q=s.input*s.eff*(1-.22*s.sediment)/3600*dt/lb;s.t[0]+=q*.6;for(let i=0;i<N;i++)s.t[i]+=q*.4/N;mixUp(s.t)}
  if(flow){const f=flow*dt/node;if(s.dip){for(let i=N-1;i>0;i--)s.t[i]+=f*(s.t[i-1]-s.t[i]);s.t[0]+=f*(s.cold-s.t[0])}
   else{// A broken dip tube drops the cold in at the top, where the hot is leaving.
    for(let i=N-4;i<N;i++)s.t[i]+=f*.42*(s.cold-s.t[i]);mixDown(s.t)}}
  for(let i=0;i<N;i++)s.t[i]-=(s.t[i]-s.room)*2.2e-6*dt;press(s)}
 return s}
function mixDown(t){for(let i=N-1;i>N-6&&i>0;i--)if(t[i]<t[i-1]-.01){const a=t[i]*.75+t[i-1]*.25;t[i-1]=t[i]*.25+t[i-1]*.75;t[i]=a}}

/* A 50 gallon class heat pump water heater, rated 3.88 units of heat for each unit of electricity, moving 4,200 Btu an hour.
   Warmer room air makes the lift smaller, so it does better. */
function heatPump({room=68,water=120}={}){
 const hot=water+15,cold=room-15,lift=(hot+459.67)/Math.max(25,hot-cold),best=(135+459.67)/82,cop=clamp(3.88*lift/best,1.5,6),heat=4200*clamp(1+.012*(room-68),.55,1.35),power=heat/cop;
 return{cop,heat,power,air:heat-power,watts:power/3.412,leaving:room-(heat-power)/(1.08*150)*.62}}

const api={make,step,press,drawn,grow,cushion,burn,burnText,germs,density,heatPump,mean,N};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else(root.Rig=root.Rig||{}).tank=api;
})(typeof window!=='undefined'?window:globalThis);
