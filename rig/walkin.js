/* The rig: a live walk-in box you can push around.
   const w=Rig.Walkin.make({set:0});   a freezer. set:36 makes it a cooler.
   w.step(6);                          run six hours. It works in steps of half a minute, so nothing jumps.
   w.now()                             every reading: box, product, coil, suction, frost, air, phase ...
   w.start()                           begin a heated defrost now.   w.set({defrost:false}) turns the clock off.
   w.set({phase:'pump'})               valve shut, low side pumped down, everything resting. Also 'cool', 'heat' and 'drip'.

   This is a teaching model, not a design tool. Four things push on each other:
     the room     leaks heat and damp air into the box, more when the door is used
     the coil     takes heat out. Frost on it chokes the air and holds the heat back
     the compressor pumps less as the coil gets colder, so an iced coil pulls suction pressure down
     defrost      off-cycle, when box air at 35 °F or more can melt the frost, or electric heat below that
   The numbers it is built around are the ones in the written lesson: a 10 °F gap between box and coil, 120,000 Btu a day for a
   cooler at 36 °F, 144,000 for a freezer at 0 °F, and time set aside every day to defrost. tests/rig_walkin.js checks how it behaves. */
(function(root){
'use strict';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),mix=(a,b,t)=>a+(b-a)*t;
/* °F: psig for R-404A, dew point, from the reference equation of state. A coil is read in the dew column. */
const CHART=[[-60,-3.6],[-50,-.1],[-40,4.3],[-30,9.6],[-20,16],[-10,23.6],[0,32.6],[10,43.1],[20,55.3],[25,62.1],[30,69.3],[35,77.1],[40,85.4],[50,103.6]];
const psat=t=>{t=clamp(t,-60,50);let i=1;while(i<CHART.length-1&&CHART[i][0]<t)i++;const [a,p]=CHART[i-1],[b,q]=CHART[i];return mix(p,q,(t-a)/(b-a))};
/** How damp the box settles for a gap between box and coil. Good from about 7 to 22 degrees. */
const humidity=gap=>clamp(90-2.85*(gap-8.3),35,95);
/** What the compressor has to move each hour if it may only run this long each day. */
const size=(day,hours)=>day/hours;
/** Can box air melt the frost while the compressor rests? Under this the coil needs heat. */
const OFFCYCLE=35;

const HEAT=2600*3.412,SOLID=26,TRIM=.55;      // heater output in Btu/h, pounds of frost that close the coil, share of the heat that reaches frost and metal
const BASE={set:0,gap:10,room:75,outdoor:95,doors:1,defrost:true,heat:true,on:true,every:6,failsafe:.75,drain:true,span:3};
function make(o={}){
 const s={...BASE,...o},w={clock:0,since:0,phase:'cool',in:0,run:0,solenoid:true,compressor:true,fans:true,heaters:false,frost:o.frost??.6,water:0,drained:0,spilled:0,ended:'',count:0};
 w.box=s.set;w.product=s.product??s.set;w.coil=s.set-s.gap;
 const cooler=()=>s.set>=OFFCYCLE,day=()=>mix(144000,120000,clamp(s.set/36,0,1)),hours=()=>mix(18,16,clamp(s.set/36,0,1)),cap=()=>size(day(),hours());
 /** Share of clean airflow left, and how well the coil can still pass heat. */
 const wind=(f=w.frost)=>clamp(1-Math.pow(clamp(f/SOLID,0,1),1.4),.04,1),hold=(f=w.frost)=>1/(1+.9*clamp(f/SOLID,0,1));
 /** Heat coming in, in Btu an hour: walls, door, then product, lights, people and fans. */
 const gains=()=>{const d=day()/24,t=clamp((s.room-w.box)/Math.max(8,75-s.set),-1,1.6),wall=13.4*(s.room-w.box),door=d*.33*s.doors*t,rest=Math.max(0,d-13.4*(75-s.set)-d*.33);
  // Warm product only adds heat while the box is colder than the product coming in. Lights and fans add it whenever they are on.
  return{wall,door,rest:rest*.8*Math.max(0,Math.min(1.2,t))+(s.on?rest*.2:0)}};
 /** Where the coil settles when what it soaks up equals what the compressor can pump. */
 function balance(){
  const Q=cap(),k=1-.006*(s.outdoor-95),rate=s.set-s.gap,ua=Q/s.gap*Math.pow(w.fans?wind():.06,.75)*hold(),tc=(ua*w.box-Q*k*(1-.025*rate))/(ua+Q*k*.025);
  const coil=clamp(tc,-60,w.box);return{coil,q:Math.max(0,ua*(w.box-coil))}}
 function tick(h){// one short step, in hours
  w.clock+=h;w.since+=h;w.in+=h;const g=gains();let q=g.wall+g.door+g.rest;w.moved=0;
  if(s.on&&s.defrost&&!cooler()&&w.phase==='cool'&&w.since>=s.every)start();
  if(w.phase==='cool'){
   if(!s.on){w.solenoid=w.compressor=false}
   else if(w.box<=s.set-s.span/2)w.solenoid=false;else if(w.box>=s.set+s.span/2)w.solenoid=true;
   w.compressor=s.on&&w.solenoid;w.fans=s.on;w.heaters=false;
   if(w.compressor){const b=balance();w.coil+=(b.coil-w.coil)*(1-Math.exp(-h*60));w.moved=b.q;q-=b.q;w.run+=h;
    // Damp air reaches the coil and freezes on it when the coil is below freezing.
    if(w.coil<31)w.frost=Math.min(SOLID,w.frost+h*(.35+.65*s.doors)*(.3+.7*wind())*(cooler()?1.15:1))}
   else{// Resting. The fans keep box air moving over the coil.
    const air=s.on?w.box:mix(w.coil,w.box,.5);w.coil+=((w.frost>0?Math.min(32,air):air)-w.coil)*(1-Math.exp(-h*14));
    if(w.box>32&&w.frost>0&&s.on){const m=Math.min(w.frost,h*300*(w.box-32)/144);w.frost-=m;w.water+=m;q-=m*144}}}
  else if(w.phase==='heat'){
   w.solenoid=w.compressor=w.fans=false;w.heaters=s.heat;const e=s.heat?HEAT*h:0;q+=e/h*(1-TRIM);let into=e*TRIM;
   if(into>0){const metal=8+w.frost*.5;if(w.coil<32&&w.frost>0){const up=Math.min(32-w.coil,into/metal);w.coil+=up;into-=up*metal}
    if(w.coil>=31.99&&w.frost>0&&into>0){const m=Math.min(w.frost,into/144);w.frost-=m;w.water+=m;into-=m*144}
    if(into>0&&(w.frost<=.001||w.coil<32)){w.frost=Math.max(0,w.frost);w.coil=Math.min(80,w.coil+into/8)}}
   if(w.coil>=55){w.ended='warm';drip()}else if(w.in>=s.failsafe){w.ended='time';drip()}}
  else if(w.phase==='drip'){// The compressor is back on, but the fans wait for the coil to freeze its last drops.
   w.solenoid=w.compressor=true;w.fans=w.heaters=false;w.coil+=(s.set-14-w.coil)*(1-Math.exp(-h*22));if(w.coil<=25){w.phase='cool';w.in=0;w.since=0;w.fans=true}}
  else if(w.phase==='pump')flags();// The valve is shut and the low side is empty. Nothing runs until someone moves it on.
  // Melted frost runs down the drain, unless the drain is frozen shut.
  const out=Math.min(w.water,h*30);w.water-=out;if(s.drain)w.drained+=out;else w.spilled+=out;
  // Food thaws near 28 °F and stays there a long time while it does.
  const trade=350*(w.fans?1:.35)*(w.product-w.box);w.product-=trade*h/(w.product>27&&w.product<29?14000:900);w.box+=(q+trade)*h/300;w.gains=q}
 const start=()=>{w.phase='heat';w.in=0;w.count++;w.ended='';w.solenoid=w.compressor=w.fans=false;w.heaters=s.heat},drip=()=>{w.phase='drip';w.in=0;w.heaters=w.fans=false;w.solenoid=w.compressor=true};
 /** What each phase switches on, so a phase set by hand reads right before any time passes. */
 function flags(){const p=w.phase;if(p==='heat'){w.solenoid=w.compressor=w.fans=false;w.heaters=s.heat}else if(p==='drip'){w.solenoid=w.compressor=true;w.fans=w.heaters=false}else if(p==='pump')w.solenoid=w.compressor=w.fans=w.heaters=false;
  else{w.solenoid=s.on&&w.box>s.set-s.span/2;w.compressor=w.solenoid;w.fans=s.on;w.heaters=false}}
 const api={s,w,start,get cooler(){return cooler()},
  /** Changing the thermostat starts the box over at that temperature, unless keep is true. Anything else you name is set after that, so it sticks. */
  set(v){Object.assign(s,v);if(v.set!==undefined&&v.keep!==true){w.box=v.set;w.product=v.set;w.coil=v.set-s.gap}for(const k of ['box','product','coil','frost','phase'])if(v[k]!==undefined){w[k]=v[k];if(k==='phase')w.in=0;delete s[k]}if(v.phase!==undefined||v.box!==undefined||v.set!==undefined||v.on!==undefined)flags();return api},
  step(h){for(let left=h;left>1e-9;){const d=Math.min(1/120,left);tick(d);left-=d}return api},
  /** Put the coil where it would settle right now, without letting time pass. */
  rest(){if(w.phase==='cool'&&w.compressor)w.coil=balance().coil;return api},
  now(){const b=w.phase==='cool'&&w.compressor?balance():null,air=w.fans?wind():0;
   const suction=w.phase==='heat'?2:!w.compressor?(w.solenoid?psat(Math.min(45,w.coil)):2):psat(w.coil);
   return{...s,box:w.box,product:w.product,coil:w.coil,td:w.box-w.coil,rh:humidity(s.gap),suction,frost:w.frost,ice:clamp(w.frost/SOLID,0,1),air,clear:wind(),phase:w.phase,compressor:w.compressor,solenoid:w.solenoid,fans:w.fans,heaters:w.heaters,
    water:w.water,drained:w.drained,spilled:w.spilled,clock:w.clock,since:w.since,in:w.in,run:w.run,ended:w.ended,count:w.count,day:day(),hours:hours(),cap:cap(),moved:b?b.q:0,gains:gains(),needs:cooler()?'off-cycle':'heat'}}};
 /** A twin to look ahead with. */
 api.copy=()=>{const m=make(s);Object.assign(m.w,JSON.parse(JSON.stringify(w)));return m};
 api.rest();return api}
const api={make,psat,humidity,size,OFFCYCLE,SOLID,CHART};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else(root.Rig=root.Rig||{}).Walkin=api;
})(typeof window!=='undefined'?window:globalThis);
