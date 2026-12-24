/* The rig, part 10: the math inside compressors and expansion valves. Numbers only, no drawing, so it can be tested with Node.

   Rig.squeeze.scroll          a matched pair of scrolls. fi, fo, oi, oo give points on the four walls. pockets(turn) lists the gas pockets.
   Rig.squeeze.piston(turn,p)  one cylinder: how far down the piston is, the pressure over it, and how far each reed valve is open.
   Rig.squeeze.valve({bulb,coil})  a thermostatic expansion valve: bulb pressure against coil pressure plus spring, and how far the pin is off its seat.

   Turns are counted in whole turns of the shaft. Lengths are inches, pressures psig. tests/rig_squeeze.js checks that the scrolls touch and never cross. */
(function(root){
'use strict';
const PI=Math.PI,TAU=PI*2,ATM=14.7,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),soft=t=>{t=clamp(t,0,1);return t*t*(3-2*t)};

/* ---------- the scrolls ----------
   Each wall is an involute: the path of the end of a string unwound from a circle of radius a. Two walls of one wrap are the same curve started a little apart, so the wrap is equally thick everywhere.
   The second scroll is the first one turned half way around and shifted by the orbit radius, pi*a - t. Then the gap between facing walls is orbit*(1 - cos(angle from the contact)),
   so they touch along lines that slide toward the middle, and never cross. Sized to sweep 2.1 cubic inches a turn, about right for 3 tons. */
const a=.0875,t=.135,orbit=PI*a-t,tall=.966,end=6*PI,start=1.35,half=t/2/a,GAS=1.14;
const inv=(f,f0,s=1)=>[s*a*(Math.cos(f)+(f-f0)*Math.sin(f)),s*a*(Math.sin(f)-(f-f0)*Math.cos(f))];
/** Which way the moving scroll is pushed at this point of the turn. */
const push=turn=>end-PI/2-turn*TAU,shift=turn=>[orbit*Math.cos(push(turn)),orbit*Math.sin(push(turn))];
const add=(p,q)=>[p[0]+q[0],p[1]+q[1]];
const fi=f=>inv(f,half),fo=f=>inv(f,-half),mid=(f,s=1)=>inv(f,0,s),oi=(f,turn)=>add(inv(f,half,-1),shift(turn)),oo=(f,turn)=>add(inv(f,-half,-1),shift(turn));
const inner=start+PI;                 // closer in than this, the pocket is open to the discharge port
/** Both walls of a pocket at angle f. Kind 0 lies inside the fixed wrap, kind 1 outside it. */
const walls=(kind,f,turn)=>kind?[oi(f,turn),fo(f-PI)]:[fi(f),oo(f-PI,turn)];
const areaTo=f=>orbit*a*TAU*(f+PI-half)-PI*orbit*orbit;
const FULL=areaTo(end-TAU),LAST=areaTo(inner);
/** The pockets at this point of the turn, from the outside in. age counts turns since the pocket started to form.
    state: 'filling' open to suction, 'sealed' trapped and shrinking, 'leaving' open to the discharge port. size is its volume against a full pocket. */
function pockets(turn,ps=130,pd=391){
 const u=((turn%1)+1)%1,out=[];for(let k=0;k<4;k++){const age=k+u,lo=end-TAU*age,hi=lo+TAU;if(hi<=inner)break;const sealed=lo>=inner&&k>0,state=k===0?'filling':sealed?'sealed':'leaving',size=k===0?Math.max(.02,soft(u)):sealed?areaTo(lo)/FULL:Math.max(.02,LAST/FULL*(hi-inner)/TAU);
  const p=k===0?ps:Math.min(pd,sealed?(ps+ATM)*Math.pow(1/size,GAS)-ATM:pd);for(const kind of [0,1])out.push({kind,k,age,lo:Math.max(lo,inner),hi:Math.min(hi,end),from:lo,state,size,pressure:p})}
 return out}
const scroll={a,t,orbit,tall,end,start,inner,half,fi,fo,oi,oo,mid,shift,push,walls,pockets,sweep:2*FULL*tall,built:FULL/LAST};

/* ---------- one cylinder ----------
   Top dead center is turn 0. The space left over the piston there never empties. That gas has to spread out again before the suction reed can open, so a higher ratio means less fresh vapor. */
const ROD=3.1,THROW=.62,CLEAR=.045,STROKE=THROW*2;
const drop=turn=>{const f=turn*TAU,s=THROW*Math.sin(f);return THROW*(1-Math.cos(f))+ROD-Math.sqrt(ROD*ROD-s*s)};
/** The share of the stroke that brings in fresh vapor. */
const fresh=(ps,pd,n=GAS)=>Math.max(0,1+CLEAR-CLEAR*Math.pow((pd+ATM)/(ps+ATM),1/n));
function piston(turn,o={}){
 const {ps=130,pd=391,n=GAS}=o,u=((turn%1)+1)%1,x=drop(u),v=x/STROKE+CLEAR,big=1+CLEAR,Ps=ps+ATM,Pd=pd+ATM;let p,suck=0,blow=0,phase;
 if(u<.5){p=Pd*Math.pow(CLEAR/v,n);if(p<=Ps){p=Ps;phase='intake'}else phase='spread';
  if(phase==='intake'){const open=drop.back(1-fresh(ps,pd));suck=soft((u-open)/.06)*(1-soft((u-.45)/.05))}}
 else{p=Ps*Math.pow(big/v,n);if(p>=Pd){p=Pd;phase='discharge'}else phase='squeeze';
  if(phase==='discharge'){const need=big/Math.pow(Pd/Ps,1/n)-CLEAR,open=1-drop.back(clamp(need,0,1));blow=soft((u-open)/.05)*(1-soft((u-.96)/.04))}}
 return{turn:u,drop:x,part:x/STROKE,pressure:p-ATM,suck,blow,phase,volume:v}}
/** The first point of the turn where the piston has come down this share of its stroke. */
drop.back=share=>{let lo=0,hi=.5;for(let i=0;i<30;i++){const m=(lo+hi)/2;if(drop(m)/STROKE<share)lo=m;else hi=m}return(lo+hi)/2};
const cyl={ROD,THROW,CLEAR,STROKE};

/* ---------- the expansion valve ----------
   Bulb pressure pushes the pin open. Coil pressure and the spring push it shut. The spring starts at PRE and gains RATE as the pin opens all the way,
   so the pin settles where bulb = coil + spring. With the spring as set here that is about 10 °F of superheat, the pin half open. */
const PRE=18,RATE=16;
function valve(o={}){
 const C=root.Rig?.cycle||o.cycle||(typeof require==='function'?require('./cycle.js'):null),{bulb=55,coil=45,pre=PRE}=o,p1=C.psat(bulb),p2=o.p2??C.psat(coil),net=p1-p2,lift=clamp((net-pre)/RATE,0,1);
 return{bulb:p1,coil:p2,spring:pre+RATE*lift,lift,net,superheat:bulb-coil,shut:lift<=0,wide:lift>=1}}
const api={scroll,piston,drop,fresh,cyl,valve,PRE,RATE};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else(root.Rig=root.Rig||{}).squeeze=api;
})(typeof window!=='undefined'?window:globalThis);
