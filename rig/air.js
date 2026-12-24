/* The rig: air. How a blower pushes it through ducts, what the water in it does, and what it carries through the walls of a house. Plain math, no drawing.

   Rig.air.run({speed:1,filter:'m8',dirt:0,dampers:[1,1,1,1]})   the duct system in rig/gear/ducts.js: airflow, the pressure at every test hole, the air at every register
   Rig.air.moist(75,50)                                     dew point, wet bulb, grains and total heat of air at 75 °F and 50% relative humidity
   Rig.air.coil({db:75,rh:50,cfm:800,surface:45})           what a cold coil does to that air, and how much water it takes out
   Rig.air.trap({pull:.5,H:1.5,J:.75})                      whether a condensate trap holds its water
   Rig.air.house({outdoor:95,wall:15,...})                  heat through every part of a small house, in Btu per hour
   Rig.air.cycle(load,capacity)                             how long an air conditioner runs and rests

   Pressure is in inches of water, speed in feet per minute, airflow in cfm, water in grains (7,000 to the pound). Sea level.
   This is a teaching model, not a design tool. Standard formulas: velocity pressure (V ÷ 4005)², duct friction 0.109136 q^1.9 ÷ d^5.02 for each 100 ft of round steel duct,
   the ASHRAE saturation equation (the same one course/course.js uses), 1.08 and 4.5 for standard air, and the three fan laws. tests/rig_air.js checks them. */
(function(root){
'use strict';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),PI=Math.PI,RAD=PI/180;
const find=(g,lo,hi,n=60)=>{for(let i=0;i<n;i++){const m=(lo+hi)/2;if(g(m)>0)hi=m;else lo=m}return(lo+hi)/2};   // where a rising function crosses zero
const along=(T,x)=>{if(x<=T[0][0])return T[0][1];for(let i=1;i<T.length;i++)if(x<=T[i][0]){const [a,p]=T[i-1],[b,q]=T[i];return p+(q-p)*(x-a)/(b-a)}return T.at(-1)[1]};

/* ---------- ducts ---------- */
const sqft=(w,h)=>h===undefined?PI*w*w/576:w*h/144;                       // inches in, square feet out. One number is a round duct.
const vp=fpm=>(fpm/4005)**2;                                              // what moving air pushes with, because it is moving
const equal=(a,b)=>1.3*(a*b)**.625/(a+b)**.25;                            // the round duct that rubs as much as an a by b rectangle
const friction=(cfm,d)=>.109136*cfm**1.9/d**5.02;                         // for each 100 ft
/** Loss of a butterfly damper, in velocity pressures, by how far the blade is turned from open. */
const BLADE=[[0,.2],[10,.52],[20,1.5],[30,4.5],[40,11],[50,29],[60,108],[70,625],[80,2600],[90,5200]].map(([a,c])=>[a,Math.log(c)]);
const damper=open=>Math.exp(along(BLADE,(1-clamp(open,0,1))*90));

/* ---------- filters ----------
   dp: pressure drop when clean at 300 ft per minute. e: the least it must catch at 0.3 to 1, 1 to 3 and 3 to 10 microns to earn its rating. null: that size is not part of its rating. */
const FILTERS={
 glass:{name:'Flat fiberglass',merv:'1 to 4',dp:.05,deep:1,e:[null,null,null]},
 m8:{name:'1 inch pleated',merv:'8',dp:.12,deep:1,e:[null,20,70]},
 m11:{name:'1 inch pleated',merv:'11',dp:.16,deep:1,e:[20,65,85]},
 m13:{name:'1 inch pleated',merv:'13',dp:.25,deep:1,e:[50,85,90]},
 m13deep:{name:'4 inch pleated',merv:'13',dp:.14,deep:4,e:[50,85,90]}};
const CLOG=1.8;   // a filter packed with dust pushes back about six times as hard
/** One filter in a rack. gap is the open space around it, in square inches. Air takes both ways at once until the pressure across them matches. */
function filter({kind='m8',cfm=800,w=20,h=20,dirt=0,gap=0}={}){
 const F=FILTERS[kind],face=sqft(w,h),hole=gap/144,drop=q=>F.dp*(q/face/300)**1.74*Math.exp(CLOG*dirt),slip=p=>hole*.61*4005*Math.sqrt(p);
 const through=hole>0?find(q=>slip(drop(q))+q-cfm,0,cfm):cfm,p=drop(through),around=cfm-through;
 return{drop:p,through,around,share:cfm?around/cfm:0,speed:cfm/face,face,gets:F.e.map(e=>e===null?null:e*through/Math.max(1,cfm))}}

/* ---------- the blower and the system it works on ----------
   A two-ton system: 800 cfm at half an inch. The blower's own table does not count the filter or the coil, so both are outside it. */
const FULL=800,DESIGN=.5;
/** Pressure this blower makes at an airflow. Change the speed and the whole curve moves the way the fan laws say. */
const fan=(cfm,speed=1)=>speed<=0?0:speed*speed*(1.15-.65*(Math.max(0,cfm)/(FULL*speed))**4.07);
const table=(speed=1,list=[.1,.2,.3,.4,.5,.6,.7,.8,.9])=>list.map(p=>[p,p/speed/speed<1.15?FULL*speed*((1.15-p/speed/speed)/.65)**(1/4.07):0]);
const ROOMS=[{name:'Kitchen',d:8,feet:56,want:200},{name:'Living room',d:8,feet:78,want:200},{name:'Bedroom',d:8,feet:97,want:200},{name:'Back bedroom',d:8,feet:196,want:200}];   // feet: pipe plus what the elbows and boot are worth
const SIZE={rtn:[8,22],trunk:[18,8],small:[9,8],filter:[20,20],plenum:[17,20],register:[12,6]};
const REG=.03/200**2,kRun=r=>friction(200,r.d)*r.feet/100/200**2+REG,kBlade=(d,open)=>damper(open)/(sqft(d)*4005)**2;
/** Everything downstream of the coil, worked out for one airflow. */
function branches(q,dampers){
 const g=ROOMS.map((r,i)=>1/Math.sqrt(kRun(r)+kBlade(r.d,dampers[i]??1))),k1=friction(FULL,equal(...SIZE.trunk))*.12/FULL**2,k2=friction(FULL/2,equal(...SIZE.small))*.12/(FULL/2)**2;
 const far=g[2]+g[3],tail=1/Math.sqrt(1/far**2+k2),all=g[0]+g[1]+tail,p1=q*q/all**2,q2=tail*Math.sqrt(p1),p2=p1-k2*q2*q2;
 return{drop:p1+k1*q*q,p1,p2,q2,rooms:[g[0]*Math.sqrt(p1),g[1]*Math.sqrt(p1),g[2]*Math.sqrt(p2),g[3]*Math.sqrt(p2)]}}
const BASE={speed:1,filter:'m8',dirt:0,gap:0,dampers:[1,1,1,1],wet:true,coilDirt:0,crush:0,motor:'psc',hold:FULL};
/** Where the blower and the system settle. `crush` squeezes the return duct, 0 to 1. motor:'ecm' speeds up to hold its airflow. */
function run(given={}){
 const s={...BASE,...given},over=q=>{
  const rtn=.05*(q/FULL)**1.9*(1+14*s.crush**2),f=filter({kind:s.filter,cfm:q,dirt:s.dirt,gap:s.gap}),coil=(s.wet?.22:.19)*(q/FULL)**1.9*(1+3.5*s.coilDirt),b=branches(q,s.dampers);return{rtn,f,coil,b,sum:rtn+f.drop+coil+b.drop}};
 const settle=n=>find(q=>over(q).sum-fan(q,n),1,FULL*n*1.16);
 let n=s.speed;if(s.motor==='ecm'){n=find(x=>settle(x)-s.hold,.3,1.3,26);if(n>1.299)n=1.3}
 const q=n<=0?0:settle(n);if(q<2)return{...s,speed:0,cfm:0,esp:0,before:0,after:0,blower:0,coil:0,trunk:0,small:0,filterDrop:0,coilDrop:0,ductDrop:0,rtnDrop:0,rooms:[0,0,0,0],rpm:0,watts:0,power:0,share:0,v:{rtn:0,filter:0,trunk:0,small:0,plenum:0,branch:[0,0,0,0],register:[0,0,0,0]}};
 const o=over(q),x=q/(FULL*n),power=n**3*(.3+.7*x),after=-(o.rtn+o.f.drop),blower=o.coil+o.b.drop;
 return{...s,speed:n,cfm:q,esp:blower-after,
  // the four test holes, in the order the air passes them
  before:-o.rtn,after,blower,coil:o.b.drop,
  trunk:o.b.p1,small:o.b.p2,filterDrop:o.f.drop,coilDrop:o.coil,ductDrop:o.b.drop,rtnDrop:o.rtn,rooms:o.b.rooms,share:o.f.share,
  rpm:1075*n,power,watts:FULL*.365*power,
  v:{rtn:q/sqft(...SIZE.rtn),filter:q/sqft(...SIZE.filter),plenum:q/sqft(...SIZE.plenum),trunk:q/sqft(...SIZE.trunk),small:o.b.q2/sqft(...SIZE.small),branch:o.b.rooms.map((r,i)=>r/sqft(ROOMS[i].d)),register:o.b.rooms.map(r=>r/(sqft(...SIZE.register)*.7))}}}

/* ---------- moist air ---------- */
/** Pressure of water vapor when air is full of it, psia, over ice or liquid water (ASHRAE). */
const full=t=>{const T=t+459.67;return Math.exp(t<32?-1.0214165e4/T-4.8932428-5.3765794e-3*T+1.9202377e-7*T*T+3.5575832e-10*T**3-9.0344688e-14*T**4+4.1635019*Math.log(T):-1.0440397e4/T-1.129465e1-2.7022355e-2*T+1.289036e-5*T*T-2.4780681e-9*T**3+6.5459673*Math.log(T))};
const ATM=14.696,carry=pw=>.621945*pw/(ATM-pw),holds=t=>carry(full(t));   // pounds of water for each pound of dry air
const heat=(db,w)=>.24*db+w*(1061+.444*db);
const dewOf=w=>find(t=>holds(t)-w,-60,140),wetOf=(db,w)=>find(t=>((1093-.556*t)*holds(t)-.24*(db-t))/(1093+.444*db-t)-w,-40,db+.01);
/** From temperature and pounds of water. */
function state(db,w){w=Math.min(w,holds(db));const pw=ATM*w/(.621945+w);return{db,w,grains:w*7000,rh:100*pw/full(db),dew:w>1e-7?Math.min(db,dewOf(w)):-60,wb:wetOf(db,w),h:heat(db,w)}}
const moist=(db,rh)=>state(db,carry(clamp(rh,0,100)/100*full(db)));
/** Air across a cold coil. Part of it (`miss`) slips between the fins untouched. The rest leaves at the temperature of the metal. Water drops out only when the metal is below the dew point. */
function coil({db=75,rh=50,cfm=800,surface=45,miss=.2}={}){
 const a=moist(db,rh),cold=Math.min(surface,db),wet=cold<a.dew-.01,w=wet?a.w*miss+holds(cold)*(1-miss):a.w,out=state(db*miss+cold*(1-miss),w),water=4.5*cfm*(a.w-out.w);
 const total=4.5*cfm*(a.h-out.h),sensible=4.5*cfm*(a.h-heat(out.db,a.w));   // cool it first, then count the water
 return{in:a,out,wet,surface:cold,water,pints:water/1.043,gallons:water/8.34,total,sensible,latent:Math.max(0,total-sensible),shr:total>1?sensible/total:1,frost:cold<=32&&wet}}

/** A trap on a drain pan that sits on the suction side of the blower. pull is how hard the cabinet pulls, in inches of water. H is from the pan outlet down to the trap outlet, J is the water below that.
    While it drains, water stands `pull` higher on the pan side, so H has to beat the pull. When the blower starts, the water shifts by half the pull, so J has to beat that. */
function trap({pull=.5,H=1+pull,J=H/2,water=1,none=false}={}){
 const seal=J*water,holdsOn=!none&&seal>=pull/2-1e-9&&water>0,clears=H>pull;
 return{ok:holdsOn&&clears,state:none?'open':!holdsOn?'dry':clears?'good':'backs up',up:holdsOn?-H+pull:0,needH:1+pull,needJ:(1+pull)/2}}
/** Carbon dioxide in a room that has settled, in parts per million: outdoors plus what the people breathe out, thinned by the outdoor air. */
const co2=(people,cfm,out=420)=>out+(people<=0?0:10500*people/Math.max(.5,cfm));

/* ---------- the sun ----------
   A clear sky on the 21st, at 40 degrees north: [sun strength, haze, sky glow, declination] for winter and summer. */
const SKY={1:[390,.142,.058,-20],7:[344,.207,.136,20.6]},FACE={south:0,west:90,north:180,east:-90};
/** Btu per hour on a square foot that faces a way. hour is sun time, 12 is noon. face:'up' is a flat roof. */
function sun(hour=16,face='west',month=7,lat=40){
 const [A,B,C,dec]=SKY[month],H=15*(hour-12)*RAD,L=lat*RAD,d=dec*RAD,sb=Math.sin(L)*Math.sin(d)+Math.cos(L)*Math.cos(d)*Math.cos(H);if(sb<.02)return 0;
 const beam=A*Math.exp(-B/sb),cb=Math.sqrt(1-sb*sb),az=Math.atan2(Math.cos(d)*Math.sin(H),(sb*Math.sin(L)-Math.sin(d))/Math.cos(L)*1);   // from south, west is plus
 if(face==='up')return beam*(sb+C);
 const cs=cb*Math.cos(az-FACE[face]*RAD),Y=cs>-.2?.55+.437*cs+.313*cs*cs:.45;return beam*(Math.max(0,cs)+C*Y+(C+sb)*.2*.5)}
const height=(hour=16,month=7,lat=40)=>{const dec=SKY[month][3]*RAD,L=lat*RAD,H=15*(hour-12)*RAD,sb=Math.sin(L)*Math.sin(dec)+Math.cos(L)*Math.cos(dec)*Math.cos(H);return{up:Math.asin(sb)/RAD,round:Math.atan2(Math.cos(dec)*Math.sin(H),(sb*Math.sin(L)-Math.sin(dec))/Math.cos(L))/RAD}};

/* ---------- a small house ----------
   36 by 28 ft with 8 ft walls: 900 sq ft of wall, 120 of window, 1,008 of ceiling. The floor and the ducts are left out, and a real calculation counts them. */
const HOUSE={wide:36,deep:28,wall:904,ceiling:1008,glass:{south:48,west:30,east:24,north:18}};
const PANES={one:{name:'Single pane, clear',u:1.04,shgc:.8},two:{name:'Double pane, clear',u:.5,shgc:.65},low:{name:'Double pane, low-E',u:.3,shgc:.3}};
/** Air through gaps, from how big they are together (sq in), the temperature difference and the wind (mph). One story with other houses around. */
const leak=(area,dt,wind)=>area*Math.sqrt(.015*Math.abs(dt)+.0065*wind*wind);
const HOME={outdoor:95,outRh:40,indoor:75,inRh:50,hour:16,wind:7.5,wall:15,ceiling:38,pane:'low',gaps:57,people:4,watts:600,shade:0,clear:1};
/** Heat through each path. Plus is heat coming in, minus is heat going out. */
function house(given={}){
 const s={...HOME,...given},dt=s.outdoor-s.indoor,p=PANES[s.pane],month=s.outdoor>=60?7:1,out=moist(s.outdoor,s.outRh),room=moist(s.indoor,s.inRh),air=leak(s.gaps,dt,s.wind);
 const rays=f=>s.clear*sun(s.hour,f,month),glass=Object.entries(HOUSE.glass),attic=s.outdoor+(month===7?35:8)*rays('up')/290,area=glass.reduce((a,[,v])=>a+v,0);
 const paths={walls:HOUSE.wall/s.wall*dt,ceiling:HOUSE.ceiling/s.ceiling*(attic-s.indoor),windows:area*p.u*dt,sun:glass.reduce((a,[f,v])=>a+v*p.shgc*rays(f)*(1-s.shade),0),leaks:1.08*air*dt,people:250*s.people,lights:3.413*s.watts};
 const damp=Math.max(0,.68*air*(out.grains-room.grains))+200*s.people,dry=Object.values(paths).reduce((a,b)=>a+b,0);
 return{...s,paths,dry,damp,total:dry+(dt>0?damp:0),tons:(dry+damp)/12000,cfm:air,attic,dt,area,rays:Object.fromEntries(glass.map(([f])=>[f,rays(f)])),/** Without the sun and the people, the way a furnace is sized. */heating:Math.max(0,-(paths.walls+HOUSE.ceiling/s.ceiling*dt+paths.windows+paths.leaks))}}
/** A thermostat that starts the unit at most three times an hour. Gives minutes on and off, and the share of the hour it runs. */
function cycle(load,capacity,most=3){const x=clamp(load/capacity,0,1);if(x>=.995)return{share:1,on:60,off:0,starts:0,short:load>capacity*1.005};if(x<=0)return{share:0,on:0,off:60,starts:0,short:false};const n=4*most*x*(1-x);return{share:x,on:60*x/n,off:60*(1-x)/n,starts:n,short:false}}

const api={run,BASE,ROOMS,SIZE,FILTERS,filter,fan,table,damper,sqft,vp,equal,friction,branches,moist,state,coil,trap,co2,sun,height,house,HOUSE,HOME,PANES,leak,cycle,holds,DESIGN,FULL};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else(root.Rig=root.Rig||{}).air=api;
})(typeof window!=='undefined'?window:globalThis);
