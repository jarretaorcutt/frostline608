/* The rig: ice, water and steam by the numbers. One pound of water in a glass vessel you can heat, seal and pull a vacuum on.
   Pure math, so tests/rig_water.js can check it against the steam tables.

   Rig.water.run({heat:200})                        open to the air. heat is the Btu added since it was ice at 0 °F
   Rig.water.run({heat:360,flame:1,vent:.3})        vent part shut: steam cannot leave as fast as it is made, so pressure climbs
   Rig.water.run({heat:200,vacuum:29.2})            flame off, pump on: inches of mercury below the air outside. frozen:0..1 keeps pumping
   Rig.water.run({fluid:'R-410A',psig:118,air:75})  the same vessel with refrigerant in it
   Each gives back temp, psia, psig, inHg, boilsAt, ice, liquid, vapor, boil (how hard, 0 to 1), steam, relief, state and more.

   Whole numbers a student can carry: ice 0.5 and water 1 Btu for each pound and degree, 144 to melt, about 970 to boil at sea level.
   Saturation pressure is the Hyland and Wexler formula from the ASHRAE Fundamentals handbook. Latent heat is a short steam table. */
(function(root){
'use strict';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),ATM=14.696,INHG=.491154,ICE=.5,MELT=144,STEAM=.48;
/** Pressure in psia where water boils (or ice turns straight to vapor) at t °F. */
const psat=t=>{const R=t+459.67,L=Math.log(R);return Math.exp(t<32.018?-1.0214165e4/R-4.8932428-5.3765794e-3*R+1.9202377e-7*R*R+3.5575832e-10*R**3-9.0344688e-14*R**4+4.1635019*L:-1.0440397e4/R-11.29465-2.7022355e-2*R+1.289036e-5*R*R-2.4780681e-9*R**3+6.5459673*L)};
/** The other way around: the boiling temperature at p psia. */
const tsat=p=>{let a=-60,b=420;for(let i=0;i<46;i++){const m=(a+b)/2;psat(m)<p?a=m:b=m}return(a+b)/2};
/* °F: Btu to boil one pound */
const HFG=[[32,1075.8],[50,1065.6],[70,1054.3],[100,1037.2],[150,1008.2],[200,977.9],[212,970.3],[230,958.8],[250,945.5],[280,924.7],[300,910.1]];
const hfg=t=>{t=clamp(t,32,300);let i=1;while(i<HFG.length-1&&HFG[i][0]<t)i++;const [a,x]=HFG[i-1],[b,y]=HFG[i];return x+(y-x)*(t-a)/(b-a)};
/* Where the open-air heating curve turns, in Btu since ice at 0 °F */
const WARM=32*ICE,MELTED=WARM+MELT,BOILS=MELTED+180,DRY=BOILS+970;
/** Relief valve: opens at 15 psig and shuts again a little lower, the way a low pressure steam boiler's does. */
const RELIEF=15,RESEAT=12.5,BURN=2000;
/** Opening of the vent in square inches. The last quarter turn does nearly all the work. */
const hole=v=>.0049*v+.05*v**5;
/** Steam that gets through a hole, pounds a second (Napier). Above about 1.7 times the pressure outside it cannot go any faster. */
const leak=(a,p,out=ATM)=>out/p<.58?a*p/70:.029*a*Math.sqrt(Math.max(0,out*(p-out)));
/** Where the pressure settles with the flame on and the vent part shut. */
function settle(vent,flame){const top=ATM+RELIEF;if(flame<=0)return ATM;const made=p=>flame*BURN/hfg(tsat(p))/3600,a=hole(clamp(vent,0,1));if(leak(a,top)<made(top))return top;let lo=ATM,hi=top;for(let i=0;i<34;i++){const m=(lo+hi)/2;leak(a,m)<made(m)?lo=m:hi=m}return(lo+hi)/2}

const BASE={fluid:'water',heat:0,vent:1,flame:0,vacuum:0,frozen:0,room:72,psig:118,air:75,level:.62};
function run(given){
 const s={...BASE,...given};if(s.fluid!=='water')return cold(s);
 const H=s.heat,out=(o)=>{const psig=o.psia-ATM;return{...s,relief:0,steam:0,gone:0,...o,psig,inHg:psig<0?-psig/INHG:0,boilsAt:tsat(o.psia),
  /* Heat that showed on the thermometer, and heat that did not */ sensible:o.sensible??(Math.min(H,WARM)+clamp(H-MELTED,0,180)+Math.max(0,H-DRY)),latent:o.latent??(clamp(H-WARM,0,MELT)+clamp(H-BOILS,0,970))}};
 // The pump is on.
 if(s.vacuum>0&&H>=MELTED){const from=Math.min(212,32+H-MELTED),psia=Math.max(psat(32.02),ATM-s.vacuum*INHG),ts=tsat(psia);
  if(ts>=from-.01)return out({temp:from,psia,ice:0,liquid:1,vapor:0,boil:0,state:'water'});
  // Whatever boils takes its heat from the water that stays.
  const temp=Math.max(32,ts),left=Math.exp(-(from-temp)/hfg((from+temp)/2)),f=temp<=32.1?clamp(s.frozen,0,1):0,keep=left*(1-f*MELT/(MELT+1075.8));
  return out({temp:f>=1?31.5:temp,psia,ice:keep*f,liquid:keep*(1-f),vapor:1-keep,gone:1-keep,boil:f>=1?0:clamp(.45+(from-temp)*.02,0,1)*(1-f*.7),state:f>0?'freezing':'boiling'})}
 // Sealed, or nearly: it follows the boiling line up.
 if(s.vent<1&&s.flame>0&&H>=BOILS){const psia=settle(s.vent,s.flame),pop=psia>=ATM+RELIEF-.001,temp=tsat(psia),x=clamp((H-BOILS)/970,0,1);
  return out({temp,psia,ice:0,liquid:1-x,vapor:x,gone:x,boil:clamp(.75-.35*(psia-ATM)/RELIEF,0,1)*s.flame,steam:pop?0:s.flame,relief:pop?1:0,state:'boiling'})}
 // Open to the air: the plain heating curve.
 if(H<WARM)return out({temp:H/ICE,psia:ATM,ice:1,liquid:0,vapor:0,boil:0,state:'ice'});
 if(H<MELTED){const f=(H-WARM)/MELT;return out({temp:32,psia:ATM,ice:1-f,liquid:f,vapor:0,boil:0,state:'melting'})}
 if(H<BOILS)return out({temp:32+H-MELTED,psia:ATM,ice:0,liquid:1,vapor:0,boil:0,simmer:clamp((H-MELTED-120)/60,0,1),state:'water'});
 if(H<DRY){const x=(H-BOILS)/970;return out({temp:212,psia:ATM,ice:0,liquid:1-x,vapor:x,gone:x,boil:s.flame>0?s.flame:.0,steam:s.flame>0?s.flame:0,state:'boiling'})}
 return out({temp:212+(H-DRY)/STEAM,psia:ATM,ice:0,liquid:0,vapor:1,gone:1,boil:0,state:'steam'})}
/** Refrigerant: the pressure alone says where it boils. Air that is warmer boils it, air that is cooler turns it back to liquid. */
function cold(s){const C=root.Rig?.cycle||(typeof require==='function'?require('./cycle.js'):null),temp=C.tsat(s.psig),d=s.air-temp;
 return{...s,temp,psia:s.psig+ATM,inHg:0,boilsAt:temp,ice:0,liquid:s.level,vapor:1-s.level,gone:0,relief:0,steam:0,boil:clamp(d/45,0,1),rain:clamp(-d/25,0,1),gap:d,state:d>1?'boiling':d<-1?'condensing':'even',sensible:0,latent:0}}
/** Ice to cooling: how many hours one ton of ice lasts at a steady rate in Btu per hour. */
const TON=2000*MELT,lasts=rate=>TON/rate;
const api={run,psat,tsat,hfg,settle,lasts,leak,ATM,INHG,WARM,MELTED,BOILS,DRY,RELIEF,RESEAT,TON,BASE};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else(root.Rig=root.Rig||{}).water=api;
})(typeof window!=='undefined'?window:globalThis);
