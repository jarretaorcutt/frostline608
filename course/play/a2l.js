// needs: cycle flow gear/outdoor gear/a2l gear/a2l-bench place
/* A2L refrigerants, along one shop bench. The written version is in src/course/part7.html. Pressures and boiling points come from Rig.boils in rig/gear/a2l-bench.js, the same numbers as the gauge calculator on the page. */
(function(){
'use strict';
const BASE={limit:2500,stack:0,share:0,fire:0,spark:0,race:-1,psig:118,tilt:0,full:.78,lift:0,fullB:.78,nut:0,hose:0},A2L=['a2lCylinder','a2lBand','a2lLabel','a2lValve','a2lPort','a2lRelief'],A1=['a1Cylinder','a1Label','a1Valve','a1Port','a1Disc'],each=(list,t)=>Object.fromEntries(list.map(n=>[n,t])),even='line';   // 'line' keeps a steady pace, for anything shown at its real speed
/** Everything back where it belongs, then what this step changes. `clear` turns the cylinders to glass and `ring` is the one scale to read. */
const start=(v={},o={})=>c=>{const B=c.data.B;B.set({...BASE,...v},0);B.puffs.forEach((p,i)=>p.visible=!!o.puff);if(c.data.clear!==!!o.clear){c.data.clear=!!o.clear;B.clear(!!o.clear,500)}B.only(o.ring);B.old.position.x=B.at.old;B.wear(!o.fixed);B.tag.visible=!!o.fixed;c.refresh?.()};
const boils=(c,r)=>Rig.boils(r,(c.data.B.shown||BASE).psig);

Rig.lesson({
 slug:'a2l',title:'A2L refrigerants',
 view:{at:[.3,3.5,0],yaw:-18,pitch:11,dist:11},
 build(c){const B=c.data.B=Rig.Gear.a2lBench();c.rig.add(B.group);B.attach(c.rig);c.data.clear=false;B.set(BASE);Rig.place(c.rig,'shop',{board:104})},
 reads:{clock:['Time',c=>Math.max(0,c.data.B.shown.race),1,'seconds',''],on454:['R-454B ring',c=>boils(c,'R-454B'),0,'°F','low'],on410:['R-410A ring',c=>boils(c,'R-410A'),0,'°F','high']},
 done:'You know what is in the gray cylinder.',
 end:'<p>These refrigerants warm the planet less than R-410A, and they can burn if enough collects. They go only in equipment built for them. The next lesson is how to work around them safely.</p>',
 stops:[
 {title:'Two gray cylinders',say:'<p>Two new cylinders came off the truck. Both are light gray, because every new refrigerant cylinder is now. One of these can burn.</p>',
  start:start(),scene:{read:[]},view:{at:[-.12,3.5,0],yaw:-14,pitch:9,dist:4},
  pick:{ask:'Tap the one that can burn.',want:A2L,hint:'Look at the shoulder, then read the label.',hints:each(A1,'That is R-410A, class A1. No flame in the standard test.'),list:['a2lCylinder','a1Cylinder']},
  async play(c){await c.fly({part:'a2lLabel',yaw:-8,pitch:4,fill:.62});c.tell('R-454B, class A2L. It can burn, but it is hard to light.');await c.wait(3200);await c.fly({part:'a1Label',yaw:8,pitch:4,fill:.62});c.tell('R-410A, class A1. No flame in the standard test.');await c.wait(2400);await c.fly({at:[-.15,3.5,0],yaw:-20,pitch:9,dist:3.6});await c.wait(500)},
  why:'<p>The paint tells you nothing. The <b>red band</b> and the label do. The <b>A</b> means lower toxicity. <b>2L</b> means it can carry a flame, but the flame is hard to start and moves slowly.</p>'},

 {title:'Why the change',say:'<p>Each block is 100 on the <b>warming scale</b>. It compares a leaked pound with a pound of carbon dioxide. New home air conditioners have to stay under 700.</p>',
  start:c=>{start()(c);c.data.B.set({stack:1},900)},view:{at:[-2.6,4.2,0],yaw:12,pitch:7,dist:6.5},
  slide:{ask:'Bring the limit down to 700.',label:'Limit',min:700,max:2500,step:25,from:2500,show:v=>(+v).toLocaleString('en-US'),on:(v,c)=>c.data.B.set({limit:+v}),goal:v=>v<=700||(v>2088?'Everything still fits. Keep going.':'R-410A is over the line now. Keep going to 700.')},
  async play(c){c.tell('R-410A is 2,088, about three times the limit.');await c.wait(2800);await c.fly({at:[-2.45,3.95,0],yaw:14,pitch:9,dist:5.9});c.tell('R-32 is 675 and R-454B is 465. Both fit under it.');await c.wait(3000)},
  why:'<p>That is why new equipment changed on January 1, 2025. <b>R-32</b> fits at 675 and <b>R-454B</b> fits at 465. Lower is not zero, so venting any of them is still illegal.</p>'},

 {title:'How much does it take?',say:'<p>A clear box, a strong spark in the middle, and a valve that lets in R-454B. We colored the gas so you can see it. The spark never stops. For a while, nothing happens. <b>On the screen only. Never light refrigerant.</b></p>',
  start:start({spark:1}),view:{at:[2.6,3.55,0],yaw:15,pitch:10,dist:4.2},
  slide:{ask:'Let gas in until it lights.',label:'R-454B in the air',min:0,max:16,step:.1,from:0,digits:1,unit:'%',on:(v,c)=>c.data.B.set({share:+v,fire:0}),goal:v=>v>=11.5||'Sparks, and no fire. The mix is still too thin.',settle:260},
  async play(c){c.tell('It lit. The flame eats outward about 2 inches a second.');await c.go(7000,t=>c.data.B.set({fire:14*t}),even);await c.data.B.set({share:11.5,fire:0,spark:0},500);c.tell('This is all it takes: 11.5 percent.');await c.wait(1400)},
  why:'<p>R-454B has to be <b>11.5%</b> of the air before it can burn. R-32 has to be 14.4%. Propane needs only 2.1%. Below that level a fire cannot spread through the air, so keep it from collecting. But a flame can still turn a thin leak into <b>poison gas</b>. Any leak means no flame.</p>'},

 {title:'Race the flames',say:'<p>Four gases, each lit at the left end. The class tells you most of it: A3 burns fastest, then A2L, and A1 does not burn. Of the two A2Ls, R-32 is a little faster.</p>',
  start:start(),view:{at:[5.85,3.75,0],yaw:-5,pitch:4,dist:4.7},scene:{read:['clock']},
  order:{ask:'Tap them from the fastest flame to no flame.',want:['tubePropane','tube32','tube454','tube410'],hint:'Read the class on each label.',hints:{tube410:'Class A1. That one goes last.',tube454:'Close. The other A2L is a little faster.',tube32:'It is an A2L. Is there an A3?'},list:['tubePropane','tube32','tube454','tube410']},
  async play(c){const B=c.data.B,calm=c.rig.calm;c.tell('Real speed. Propane is already across.');if(calm){B.set({race:4});c.refresh();await c.wait(900)}await c.go(11200,t=>{B.set({race:calm?4:11.2*t});c.refresh();if(!calm&&t>.32)c.tell(t<.72?'The A2Ls are still walking.':'R-410A never lit.')},even);if(calm){B.set({race:11.2});c.refresh()}for(const [n,t] of [['tubePropane','Across in 1.1 seconds'],['tube32','Across in 7.7 seconds'],['tube454','Across in 10 seconds'],['tube410','Never lit']])c.tag(n,t,{dy:15,top:true});await c.wait(900)},
  why:'<p>Propane runs about 18 inches a second, R-32 runs 2.6 and R-454B runs 2.0. A flame has to stay under <b>3.9</b> to be called 2L. These are lab speeds, for comparing one gas with another.</p>'},

 {title:'Put the hose on',say:'<p>Glasses and gloves on. The threads on an A2L cylinder run the other way on purpose, so an ordinary hose will not go on by mistake. The red ring on the nut marks a left-hand thread.</p>',
  start:start({hose:1}),scene:{read:[]},view:{at:[-.55,4.02,.12],yaw:-34,pitch:22,dist:1.05},
  turn:{ask:'Thread the nut on. Find out which way it goes.',part:'hoseNut',label:'Nut',axis:'z',turns:6,min:-1,max:1,step:.01,from:0,show:v=>v<-.02?'turning right':v>.02?`${(v*3).toFixed(1)} turns left`:'not started',on:(v,c)=>c.data.B.set({nut:+v,hose:1}),goal:v=>v>=.95||(v<-.15?'It spins and will not catch. That is how an R-410A hose goes on.':'Keep going.')},
  async play(c){c.data.B.set({nut:1,hose:1});c.tell('Left to tighten. Right to loosen.');await c.wait(2600)},
  why:'<p>Left-hand threads mean your older hoses need an <b>adapter</b>. The service ports on the unit itself still have ordinary threads, with red marks around them.</p>'},

 {title:'When it gets too hot',say:'<p>Both cylinders sat in a hot van and both are letting pressure out. One has a spring behind the opening. The other has a thin metal disc that burst.</p>',
  start:start({lift:1},{puff:1,clear:1}),scene:{tags:{a2lRelief:'Spring',a1Disc:'Burst disc'}},view:{at:[-.1,3.82,.05],yaw:-24,pitch:24,dist:2.7},
  pick:{ask:'Tap the one that will close again.',want:['a2lRelief','a2lCylinder','a2lBand','a2lValve','a2lLabel'],hint:'Which one can snap shut?',hints:each(A1,'A burst disc cannot close.'),list:['a2lRelief','a1Disc']},
  async play(c){const B=c.data.B;B.puffs[0].visible=false;B.set({lift:0,full:.74},260);c.tell('The spring snaps it shut. Most of the charge is still inside.');await c.wait(1800);c.tell('The disc is gone, so this one empties.');await c.go(4200,t=>B.set({fullB:.78*(1-t)}),even);B.puffs[1].visible=false;await c.wait(900)},
  why:'<p>An A2L cylinder has a <b>relief valve</b>. It opens, lets out a little and closes. The disc on an R-410A cylinder opens once and <b>lets everything out</b>. Keep both under 125°F. If one hisses in a van, keep everybody well back, leave the van shut and call the fire department.</p>'},

 {title:'Stand it up',say:'<p>Somebody laid the A2L cylinder down in the van. The steel is clear here so you can see the liquid. Look where the relief valve ended up.</p>',
  start:start({tilt:85},{clear:1}),scene:{tags:{a2lRelief:'Relief valve',a1Disc:null}},view:{at:[-1.05,3.4,0],yaw:-8,pitch:7,dist:4.8},
  slide:{ask:'Stand it up, so the relief valve lets out vapor and not liquid.',label:'Lean',min:0,max:85,step:1,from:85,unit:'°',on:(v,c)=>c.data.B.set({tilt:+v}),goal:v=>v<=3||(v>38?'The relief valve is still under liquid.':'Better. Now all the way up.')},
  async play(c){c.data.B.set({tilt:0},300);c.tell('Vapor at the valve, liquid below it.');await c.wait(2600)},
  why:'<p>Upright, the relief valve sits in <b>vapor</b>. On its side it would let out <b>liquid</b>, which boils into a lot more gas. Stand cylinders up, strap them, and let outside air through the van.</p>'},

 {title:'The old R-410A unit',say:'<p>The compressor in this R-410A condenser is dead. The rest of the system is sound. The owner says: “Just put the new gas in it.”</p>',
  start:start(),scene:{tags:{a2lRelief:null}},view:{at:[9.75,1.55,.3],yaw:-27,pitch:12,dist:8},
  ask:{q:'What can you do?',a:['Pull a deep vacuum, then charge it with R-454B','Put in a new R-410A condenser','Change the metering valve, then charge it with R-454B'],c:1,why:['A vacuum does not change the equipment. It was never built or labeled for a gas that burns.','','No new part makes it legal. EPA allows R-454B only in equipment designed for it.']},
  async play(c){const B=c.data.B,x=B.at.old;await c.go(1300,t=>{B.old.position.x=x+7*t*t;c.rig.shade()},even);B.wear(false);B.tag.visible=true;await c.go(1300,t=>{B.old.position.x=x+7*(1-t)*(1-t);c.rig.shade()},even);B.old.position.x=x;c.tell('A new R-410A condenser, labeled for servicing existing equipment only.');await c.fly({at:[9.55,1.7,.6],yaw:-24,pitch:7,dist:5.4});await c.wait(2400)},
  why:'<p>EPA allows R-32 and R-454B only in <b>new equipment built and labeled for them</b>. There is no drop-in. An old R-410A system can still be repaired, even with a new R-410A condenser.</p>'},

 {title:'Read the right ring',say:'<p>Now a new unit, with your gauge on its suction side. The outer numbers are pressure. Each colored ring turns that pressure into a boiling point.</p>',
  start:start(),view:{at:[-5.2,3.75,0],yaw:4,pitch:5,dist:3.9},
  pick:{ask:'Tap the ring to read on this unit.',want:'scale454',hint:'The data plate names the refrigerant.',hints:{scale410:'That ring is for R-410A. Is that what is in here?',scale32:'That ring is for R-32. Is that what is in here?',a2lPlate:'Good place to look. It says R-454B. Now find that ring on the gauge.',bigGauge:'Those outer numbers are pressure. Pick one of the colored rings.'},list:['scale454','scale32','scale410']},
  async play(c){const B=c.data.B;B.only('scale454');await c.fly({at:[-4.55,3.75,0],yaw:4,pitch:2,dist:2.7});c.tell('118 psig is 45°F on the R-454B ring.');await c.wait(3200);B.only('scale410');c.tell('The same needle is 40°F on the R-410A ring.');await c.wait(3200);B.only('scale454');await c.wait(500)},
  why:'<p>One pressure, two answers. At 118 psig <b>R-454B boils near 45°F</b> and R-410A boils near 40°F. Match the ring to the data plate before you believe the number.</p>'},

 {title:'Find 40 degrees',say:'<p>Say this coil should boil at 40°F. On R-410A that is 118 psig, and a lot of techs know it by heart. This is not R-410A.</p>',
  start:start({},{ring:'scale454'}),scene:{read:['on454']},view:{at:[-4.55,3.72,0],yaw:5,pitch:3,dist:3.1},
  slide:{ask:'Set the pressure so R-454B boils at 40°F.',label:'Suction pressure',min:95,max:130,step:1,from:118,unit:'psig',on:(v,c)=>c.data.B.set({psig:+v}),goal:v=>{const t=Rig.boils('R-454B',v);return Math.abs(t-40)<.4||`That boils at ${Math.round(t)}°F.`}},
  async play(c){c.data.B.set({psig:108},200);c.tell('108 psig. Ten less than the number you may know.');await c.wait(3200)},
  why:'<p>R-454B runs <b>lower</b>: 108 psig at 40°F, where R-410A reads 118. R-32 runs a little higher, at 121. The numbers are close, and that is the trap.</p>'},

 {title:'Is it low on charge?',say:'<p>The gauge reads 118 psig and the suction line is 55°F. This unit should run 10°F of <b>superheat</b>, which is how far the vapor has warmed past its boiling point.</p>',
  start:start(),scene:{read:[],tags:{}},view:{at:[-5.25,3.75,0],yaw:3,pitch:5,dist:3.9},
  ask:{q:'What do you do?',a:['Add refrigerant. Superheat is 15°F.','Leave the charge alone. Superheat is 10°F.','Recover some. Superheat is 5°F.'],c:1,why:['That is 55 minus 40, off the R-410A ring. Which ring goes with this unit?','','Take the boiling point away from the line temperature. 55 minus what?']},
  async play(c){const B=c.data.B;B.only('scale454');c.tell('55 − 45 = 10°F. The charge is right.');await c.wait(3000);B.only('scale410');c.tell('Off the old ring it looks like 15°F, and you would add too much.');await c.wait(3200);B.only('scale454')},
  why:'<p>On the right ring, 55 − 45 = <b>10°F</b>. On the R-410A ring it looks like 15°F, and you would push extra refrigerant into a good system. Set the gauge before you hook up.</p>'},

 {title:'Liquid at the valve',say:'<p>Some day a unit will need refrigerant. R-454B is a <b>blend</b>, 69% R-32 and 31% R-1234yf. If it leaves the cylinder as vapor, the two come out in the wrong mix.</p>',
  start:start({full:.6},{clear:1}),scene:{tags:{a2lValve:'Valve'}},view:{at:[-.45,3.5,0],yaw:-6,pitch:6,dist:3.5},
  slide:{ask:'Turn the cylinder until there is liquid at the valve.',label:'Turned',min:0,max:180,step:2,from:0,best:180,unit:'°',on:(v,c)=>c.data.B.set({tilt:+v}),goal:v=>v>=172||(v>100?'Liquid has reached the valve. Go all the way over, so it stays there.':'The valve is still in vapor.')},
  async play(c){c.data.B.set({tilt:180},300);c.tell('Liquid at the valve, so both parts leave together.');await c.go(3200,t=>c.data.B.set({full:.6-.12*t}),even);await c.wait(700)},
  why:'<p>A blend leaves the cylinder as <b>liquid</b>, so you turn it over to charge. Store it upright. Charge it upside down, unless its label says it has a dip tube. R-32 is one pure refrigerant, so its mix cannot change.</p>'},

 {title:'Three signs',say:'<p>Last one. A gray cylinder is waiting on the truck. One sign you can see from across the room, one takes arm’s length, and one you feel with your hand.</p>',
  start:start(),scene:{tags:{a2lValve:null}},view:{at:[-.12,3.6,0],yaw:-12,pitch:15,dist:3.7},
  order:{ask:'Tap the three signs of an A2L, from farthest away to closest.',want:['a2lBand','a2lLabel','a2lPort'],hint:'Color first, then words, then threads.',hints:{a2lCylinder:'Gray tells you nothing. What is painted on it?',a2lValve:'Close. The sign is on the port where the hose goes.',a2lPort:'That is the one you feel. It goes last.',a2lLabel:'You need to be close to read that. What shows from across the room?'},list:['a2lBand','a2lLabel','a2lPort','a2lValve']},
  async play(c){await c.fly({at:[-.3,3.6,0],yaw:-20,pitch:12,dist:9});c.tell('Across the room: the red band.');await c.wait(1900);await c.fly({part:'a2lLabel',yaw:-4,pitch:4,fill:.66});c.tell('At arm’s length: R-454B, A2L.');await c.wait(1900);await c.fly({at:[-.57,4.03,.08],yaw:-20,pitch:20,dist:.85});c.tell('In your hand: threads that run to the left.');await c.wait(2200)},
  why:'<p>Red band, label, left-hand threads. After that, the habits you already have: the right ring on the gauge, the cylinder strapped upright, and nothing vented.</p>'}
 ]});
})();
