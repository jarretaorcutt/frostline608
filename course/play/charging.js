// needs: cycle flow gear/outdoor gear/indoor gear/tools gear/split gear/service gear/hookup place
/* Checking a charge, on the live split system. The written version is in src/course/part5.html. */
(()=>{
const C=Rig.cycle,R=Math.round,V=(...a)=>new THREE.Vector3(...a),FULL=6.5;   // pounds on the data plate
const n=(c,k)=>R(c.now()[k]),SH=c=>Rig.gap(c.now(),'suctionT','evap'),SC=c=>Rig.gap(c.now(),'seenCond','liquidT'),lb=v=>{const oz=R(v*FULL*16);return`${Math.floor(oz/16)} lb ${oz%16} oz`};
Object.assign(Rig.PARTS,{recMachine:['Recovery machine','Pulls the refrigerant out and pushes it into a recovery cylinder.'],nitrogen:['Dry nitrogen','Pressurizes the empty system to prove the repair holds.'],vacPump:['Vacuum pump','Pulls out air and boils off moisture.'],recTank:['Recovery cylinder','Gray with a yellow top. The recovery machine fills it. A throwaway cylinder must never be filled again.'],probe:['Wet bulb thermometer','A thermometer with a damp sock on its tip. Drier air makes it read lower.']});
const DAY={...C.BASE,outdoor:95,indoor:80,wet:67};delete DAY.meter;
/** Swap what feeds the coil: a fixed orifice, or an expansion valve with its bulb. */
function meter(c,kind){const d=c.data,x=kind==='txv';d.txv.visible=x;c.rig.part('orifice').visible=!x;c.sys.set({meter:kind},0)}
/** Everything the way it stands at the start of a step. */
function stand(c,{set={},feed='orifice',put={},see={},tools=false}={}){
 const d=c.data;meter(c,feed);c.sys.set({...DAY,meter:feed,...set},0);d.h.put({gauges:0,low:0,high:0,tank:0,...put},0);d.k.set({filter:0,condenser:0,oil:0,foam:0,frost:0,...see},0);
 for(const t of d.tools)t.visible=tools;if(tools)d.h.scale.visible=d.h.jug.visible=true;d.gun.visible=false;d.probe.visible=false;d.off=0;for(const g of d.ghost||[])g.visible=false;d.h.gauges.userData.knob('low',0);d.k.pull(0,0);c.rig.shade()}
/** Close on the bottom rows of the condenser, from the left, clear of the gauges. */
const LOW={at:[-4.35,1.25,.35],yaw:-34,pitch:9,dist:5.4};
/** A tag that rides on the spot where the liquid backed up to. */
function flood(c){const at=V(0,0,0),put=()=>{const m=c.now();at.set(...c.sys.along('condenser',c.sys.ends(m).condenser).at)};put();c.tag(()=>{put();return at},'Solid liquid from here down',{cls:'live',dy:-44})}
/** After the shut-off: both sides drift to one pressure. */
function settle(c,min){const d=c.data,e=1-Math.exp(-min/3.6);if(min>0&&c.now().on!==false&&!d.off){d.off=1;c.sys.set({on:false},0)}d.low=d.run.suction+(d.rest-d.run.suction)*e;d.high=d.run.head+(d.rest-d.run.head)*e;d.h.read(d.low,d.high);c.refresh()}

Rig.lesson({
 slug:'charging',title:'Charging and finding the fault',
 view:{at:[-.75,2.3,0],yaw:-16,pitch:11,dist:16.5},
 build(c){
  const {rig,data:d}=c,G=Rig.Gear;c.sys=G.split({meter:'orifice',state:{indoor:80,wet:67}});rig.add(c.sys.group);c.sys.attach(rig);Rig.place(rig,'yard');
  // The other kind of metering device, built into the same coil and hidden until it is needed
  d.txv=G.txvKit();c.sys.ind.children[0].add(d.txv);
  d.h=G.hookup(rig,c.sys);d.k=G.clues(rig,c.sys);
  // Tools for the repair wait in the grass until their step.
  const put=(g,name,x,z,turn)=>{g.traverse(q=>{delete q.userData.part});g.userData.part=name;g.position.set(x,0,z);g.rotation.y=turn;g.visible=false;rig.add(g);return g};
  const tank=put(G.cylinder({size:30}),'recTank',-4.35,2.35,.35),mach=put(G.machine({cord:[[1.6,-2.42,-3.6],[7,-2.42,-7],[14,-2.42,-16],[30,-2.42,-22]]}),'recMachine',-3.3,2.6,.05);rig.world.updateMatrixWorld(true);
  const p=(o,x)=>o.localToWorld(x.clone()),line=G.hose(p(mach,mach.userData.ports.out),p(tank,tank.userData.ports.vapor),'#e2b21f',{a:[0,0,.2],b:tank.userData.ways.vapor.clone().applyAxisAngle(V(0,1,0),.35).multiplyScalar(.16).toArray(),sag:.2});line.userData.part='recTank';line.visible=false;rig.add(line);
  d.tools=[put(G.pump({cord:[[-8.8,.7,-2.2],[-14,.2,-9],[-22,.2,-20]]}),'vacPump',-7.5,2.1,.5),tank,mach,line,put(G.nitrogen(),'nitrogen',-2.1,2.35,-.3)];
  d.gun=G.gun();d.gun.userData.part='gun';d.gun.visible=false;rig.add(d.gun);d.probe=G.probe();d.probe.userData.part='probe';d.probe.visible=false;d.probe.userData.set('67','°F');d.probe.add(Rig.gear(k=>k.cyl(['cloth',{color:'#f3f1ea',rough:1}],.17,1.5,0,-4.6,0,{bevel:.07})));rig.add(d.probe);
  // A second, pale needle on both dials, for what the chart says
  {const g=d.h.gauges,q=g.userData.refs;g.userData.set({low:C.psat(80),high:C.psat(80)});const green=new THREE.MeshBasicMaterial({color:'#1c9a57'});d.ghost=['low','high'].map(n=>{const m=q[n].clone();m.traverse(x=>{if(x.isMesh)x.material=green});m.position.z-=.02;m.visible=false;q[n].parent.add(m);return m})}
  stand(c)},
 reads:{wetB:['Wet bulb, return air',c=>c.sys.state.wet,0,'°F',''],aim:['Target superheat',(c,m)=>C.target(c.sys.state.wet,m?.outdoor??95),0,'°F','low'],gLow:['Blue gauge',c=>c.data.low,0,'psig','low'],gHigh:['Red gauge',c=>c.data.high,0,'psig','high'],chart:['R-410A chart at 80°F',()=>C.psat(80),0,'psig','']},
 done:'You can check a charge, and you know when not to add one.',
 end:'<p>Fix the air side first. Then charge a fixed orifice by superheat and a TXV by subcooling. Low suction by itself proves nothing. Read all four numbers together.</p><p>Now use it. <a href="../faults.html"><b>Find the fault</b></a> hands you a system with one hidden problem. You choose which readings to take.</p>',
 stops:[
 {title:'Eyes before gauges',say:'<p>It is 95°F outside and 80°F in this house. The owner says it stopped keeping up last week. Before you reach for a gauge set, take a look at the air side.</p>',
  view:{at:[3,1.5,.2],yaw:-22,pitch:9,dist:6.6},scene:{open:true,air:true,read:['indoor','supply']},start(c){stand(c,{set:{charge:.8,air:.45},see:{filter:1}})},
  pick:{ask:'Tap the part to check first.',want:['filter','filterDirt'],hint:'The one you want is the first thing the air from the house goes through.',hints:{blower:'If the blower were off, no air would move at all. Something is only slowing it down.',evaporator:'Good to look at, but something sits just below it that is quicker to check.',orifice:'Not yet. Start with the air.'},list:['filter','blower','evaporator','controls']},
  async play(c){await c.fly({at:[3,1.15,.9],yaw:-20,pitch:20,dist:5.2});await c.data.k.pull(1,1200);c.tell('Clogged solid. Hardly any air could get through.');await c.wait(2200);await c.data.k.swap(900);c.tell('Clean filter in. Now let the system run 15 minutes before you trust a gauge.');await c.sys.set({air:1},1400);await c.wait(3200)},
  why:'<p>A dirty filter drops suction pressure all by itself, just like a low charge does. A charge check with a dirty filter is a waste of time. Fix the air side first, then let it run 15 minutes.</p>'},

 {title:'What feeds this coil?',say:'<p>Cooler, but still not right. Now you need the charge. First find the <b>metering device</b>. It decides which reading you charge by.</p>',
  view:{at:[2.62,1.75,.55],yaw:-14,pitch:10,dist:3},scene:{open:true,air:false,read:[]},start(c){stand(c,{set:{charge:.8}})},
  pick:{ask:'Tap the metering device.',want:'orifice',hint:'Follow the small copper pipe in from the left. It is the last thing before the pipe splits into many thin tubes.',hints:{distributor:'Close. That splits the flow. The metering device is just before it.',drier:'That is the filter drier. It cleans the liquid.'},list:['orifice','distributor','drainPan','evaporator']},
  async play(c){c.scene({xray:true,only:['liquidIn','feeders']});c.tell('Warm liquid goes in. A cold mix comes out. There is no bulb and nothing to adjust.');await c.wait(4600)},
  why:'<p>This is a <b>fixed orifice</b>. You charge it by <b>superheat</b>. If you had found a valve with a bulb on the pipe, a TXV, you would charge it by subcooling.</p>'},

 {title:'The target moves',say:'<p>With a fixed orifice the right superheat depends on the weather. You need the outdoor air, and the <b>wet bulb</b> of the air coming back from the house, which tells you how humid it is.</p><p>(3 × 67 − 80 − 95) ÷ 2 = 13</p>',
  view:{at:[.9,1.75,.1],yaw:-30,pitch:9,dist:10.5},scene:{open:false,xray:false,only:null,read:['wetB','outdoor','aim']},start(c){stand(c,{set:{charge:.8}});const p=c.data.probe;p.visible=true;p.position.set(1.98,.66,.35);p.rotation.y=-Math.PI/2;c.tag(()=>p.position,'<b>67°F</b> wet bulb',{cls:'live',dy:-54})},
  slide:{ask:'Now make it a milder day. Bring the target up to 18°F.',label:'Outdoor air',min:75,max:115,step:1,from:95,unit:'°F',key:'outdoor',best:85,goal:(v,m)=>{const t=C.target(67,v);return Math.abs(t-18)<.6||(t<=6?`At ${v}°F outside the sum gives ${t}°F. At 6 or less, stop. Liquid could reach the compressor, so weigh the charge in. For now, make it milder.`:t<18?`At ${v}°F outside the target is ${t}°F. Make it milder.`:`At ${v}°F outside the target is ${t}°F. That is too far.`)}},
  async play(c){c.tell(`(3 × 67 − 80 − ${n(c,'outdoor')}) ÷ 2 = <b>${C.target(67,n(c,'outdoor'))}</b>. Milder day, higher target. Hotter day, lower target.`);await c.wait(4200)},
  why:'<p>The formula is a field estimate: three times the wet bulb, minus 80, minus the outdoor temperature, all divided by two. If the unit has its own chart, the chart always wins. <b>If you get 6°F or less, or the chart shows a dash, do not charge by superheat.</b> Weigh the charge in.</p>'},

 {title:'Take the reading',say:'<p>Goggles and insulated gloves are on, because liquid refrigerant freezes skin. The gauges are connected. Superheat also needs one pipe temperature.</p>',
  view:{at:[-2.85,1.32,.75],yaw:20,pitch:13,dist:5},scene:{read:['suction','evap']},start(c){stand(c,{set:{charge:.8},put:{gauges:1}});c.data.h.free(true)},
  place:{ask:'Drag the clamp to the right place for superheat.',tool:c=>c.data.h.clampLow,spots:c=>c.data.h.spots,names:{suction:'Bare copper, big pipe',foam:'Black insulation',liquid:'Small pipe'},want:'suction',hints:{foam:'That reads the foam, not the pipe. Find bare copper.',liquid:'That is the liquid line. It is for subcooling.'}},
  async play(c){c.data.h.free(false);await c.data.h.put({low:1},0);c.scene({read:['suction','suctionT','superheat','aim']});c.tell(`${n(c,'suctionT')} − ${n(c,'evap')} = ${SH(c)}°F of superheat.`);await c.wait(4200)},
  why:c=>`<p>At ${n(c,'suction')} psig the coil boils at ${n(c,'evap')}°F. The big pipe is ${n(c,'suctionT')}°F, so superheat is <b>${SH(c)}°F</b>. The target for today is <b>${C.target(67,95)}</b>.</p>`},

 {title:'What does it mean?',say:c=>`<p>Superheat is ${SH(c)}°F and it should be ${C.target(67,95)}. The filter is clean, both fans run and both coils are clear.</p>`,
  view:{at:[-3.05,1.42,.75],yaw:20,pitch:11,dist:4.6},scene:{open:false,xray:false,only:null,read:['suction','superheat','aim']},start(c){stand(c,{set:{charge:.8},put:{gauges:1,low:1}})},
  ask:{q:'What is going on in the indoor coil?',a:['It is flooded with liquid','It runs out of liquid too early','It is not getting enough air'],c:1,why:['A flooded coil has liquid near its end, so the vapor barely warms up. That is low superheat. Yours is high.','','You just fixed the air side. Poor airflow lowers superheat with a fixed orifice. Yours is high.']},
  async play(c){c.scene({open:true,xray:true,only:['feeders','evaporator','suctionOut'],read:['superheat','subcool']});await c.fly({part:'evaporator',yaw:-26,pitch:9,fill:.8});c.tell('The liquid is gone well before the end. The rest of the coil only warms up vapor.');await c.wait(4400)},
  why:'<p>High superheat with little or no subcooling points to a <b>low charge</b>. Refrigerant does not wear out or get used up. If it is low, it leaked. So the next job is not adding more. It is finding the leak.</p>'},

 {title:'Where did it go?',say:'<p>Refrigerant carries a little oil with it. When it leaks, some oil comes out too, and dust sticks to the oil.</p>',
  view:{at:[-2.95,.62,.8],yaw:16,pitch:16,dist:2.9},scene:{open:false,xray:false,only:null,read:[]},start(c){stand(c,{set:{charge:.8},see:{oil:1}})},
  pick:{ask:'Tap the sign of a leak.',want:'leak',hint:'Look for a dark, wet spot near the service valves.',hints:{liquidValve:'You are very close. Look at the pipe right beside it.',lineLiquid:'Right pipe. Look closer to the valve, where it turns dark.',suctionValve:'That one is clean and dry.',lineSuction:'That one is clean and dry.'},list:['leak','suctionValve','drier','panel']},
  async play(c){const d=c.data,g=d.gun,a=V(-2.5,1.5,1.8),b=V(-3.17,-.33,.8);g.visible=true;await c.go(1100,t=>{g.position.lerpVectors(a,b,t)});c.tell('The detector goes off here.');await c.wait(2000);g.visible=false;await d.k.set({foam:1},1800);c.tell('Soap bubbles show the exact spot.');await c.wait(3200)},
  why:'<p>An electronic detector gets you close. Soap bubbles show the exact spot. Now the joint has to be fixed, and you cannot braze a joint with refrigerant behind it.</p>'},

 {title:'Fix it the right way',say:'<p>Letting refrigerant out into the air on purpose is against the law. Every tool you need is set out next to the unit.</p>',
  view:{at:[-4.75,.95,1.6],yaw:6,pitch:17,dist:9.4},scene:{tags:{}},start(c){stand(c,{set:{charge:.8,on:false},see:{oil:1},tools:true})},
  order:{ask:'Tap the tools in the order you will use them.',want:['recMachine','nitrogen','vacPump','scale'],hint:'What has to happen before that?',hints:{nitrogen:'That proves the repair holds. The refrigerant has to come out first, and the joint has to be fixed.',vacPump:'That comes after the repair has passed its pressure test.',scale:'That is the last job. The system has to be empty, tight and dry first.',jug:'That is the last job. The system has to be empty, tight and dry first.',recTank:'That is where the old refrigerant goes. What pushes it in there?'},list:['nitrogen','scale','vacPump','recMachine']},
  async play(c){for(const [p,t] of [['recMachine','Recover the refrigerant into the gray and yellow cylinder. Then repair the joint.'],['nitrogen','Pressure test with dry nitrogen. Never oxygen.'],['vacPump','Evacuate to 500 microns or lower, and see that it holds.'],['scale','Weigh in the charge from the data plate.']]){c.mark('good',[p]);c.tell(t);await c.wait(2700)}c.mark('good',[])},
  why:'<p><b>Recover, repair, pressure test, evacuate, weigh in the charge.</b> Skip a step and the leak comes back, or air and moisture stay inside. Add refrigerant without fixing the leak and you will be back next month.</p>'},

 {title:'Weigh it in',say:`<p>The joint is fixed, the system is tight and dry, and most of the charge is in. The data plate says <b>6 lb 8 oz</b>. R-410A is a blend, so it leaves the cylinder as liquid. That is why the cylinder is upside down.</p>`,
  view:{at:[-4.35,1.12,1],yaw:14,pitch:13,dist:7.2},scene:{read:['suction','superheat','aim']},start(c){stand(c,{set:{charge:.8},put:{gauges:1,low:1,tank:1}});c.data.h.weigh(.8*FULL);c.data.h.gauges.userData.knob('low',.4)},
  slide:{ask:'Feed it in until superheat comes down to the target.',label:'Charged so far',min:.8,max:1.2,step:.01,from:.8,key:'charge',show:lb,on:(v,c)=>c.data.h.weigh(v*FULL),best:1,goal:(v,m)=>{const s=Rig.gap(m,'suctionT','evap'),t=C.target(67,95);return s===t||(s>t?`Superheat is ${s}°F. The coil still runs short of liquid. Keep going, slowly.`:`Superheat is ${s}°F. That is below the target, and liquid is getting close to the compressor. Take some back out.`)}},
  async play(c){c.tell('Feed liquid slowly, so it turns to vapor before it reaches the compressor.');await c.wait(4200)},
  why:'<p>Superheat hit the target right at the weight on the plate. Weighing in is the best way to charge. The readings then prove it. A long line set needs a few ounces more, and the installation guide says how many.</p>'},

 {title:'Same house, with a TXV',say:'<p>The next unit is the same size, but a <b>TXV</b> feeds its coil. This one calls for 10°F of subcooling. Keep one eye on superheat while you charge it.</p>',
  view:{at:[-.75,2.3,0],yaw:-14,pitch:11,dist:15.5},scene:{open:true,xray:true,read:['superheat','subcool'],tags:{txv:'TXV'}},start(c){stand(c,{feed:'txv',set:{charge:.8},put:{gauges:1,low:1,high:1,tank:1}});c.data.h.weigh(.8*FULL);c.data.h.gauges.userData.knob('low',.4)},
  slide:{ask:'Add refrigerant until subcooling reaches 10°F.',label:'Charged so far',min:.8,max:1.2,step:.01,from:.8,key:'charge',show:lb,on:(v,c)=>c.data.h.weigh(v*FULL),best:1,goal:(v,m)=>{const s=Rig.gap(m,'seenCond','liquidT');return Math.abs(s-10)<1||(s<10?`Subcooling is ${s}°F. Superheat has not moved from ${Rig.gap(m,'suctionT','evap')}.`:`Subcooling is ${s}°F. That is more than this unit calls for.`)}},
  async play(c){c.scene({only:['condenser','liquidOut'],tags:{txv:null}});c.data.h.gauges.userData.knob('low',0);c.data.h.put({tank:0});flood(c);await c.fly(LOW);c.tell('Extra liquid collects at the bottom of the condenser. The more there is, the longer it sits there cooling.');await c.wait(4600)},
  why:'<p>Superheat stayed at 10°F the whole time, because the TXV holds it there. So superheat cannot tell you about the charge. <b>Subcooling can.</b> It shows how much liquid is waiting in the condenser.</p><p>Check the weather first. One maker trusts this reading only from 70 to 100°F outside.</p>'},

 {title:'A little extra, to be safe',say:'<p>The last person here thought extra refrigerant would make it cool better. See what it really does.</p>',
  view:LOW,scene:{open:true,xray:true,only:['discharge','condenser','liquidOut'],read:['head','subcool','amps','tons'],tags:{txv:null}},start(c){stand(c,{feed:'txv',put:{gauges:1,low:1,high:1}});c.data.h.weigh(FULL);flood(c)},
  slide:{ask:'Overfill it until subcooling reaches 20°F.',label:'Charged so far',min:1,max:1.25,step:.01,from:1,key:'charge',show:lb,on:(v,c)=>c.data.h.weigh(v*FULL),best:1.2,goal:(v,m)=>{const s=Rig.gap(m,'seenCond','liquidT');return s>=20||`Subcooling is ${s}°F and head pressure is ${R(m.head)} psig. A bit more.`}},
  async play(c){c.tell('Head pressure and amps went up. Cooling did not.');await c.wait(4400)},
  why:'<p>Liquid takes up room the hot vapor needs, so the condenser acts smaller. Head pressure climbs and the compressor works harder for the same cooling. <b>High head with high subcooling</b> points to an overcharge.</p>'},

 {title:'Low suction, one more time',say:c=>`<p>A new call. This unit has a TXV too. The blue gauge reads <b>${n(c,'suction')} psig</b>, and it should be near 130. Superheat is ${SH(c)}°F and subcooling is ${SC(c)}°F.</p>`,
  view:c=>{const p=c.data.h.gauges.position;return{at:[p.x+.1,p.y+.1,p.z],yaw:6,pitch:4,dist:2.6}},scene:{open:false,xray:false,only:null,read:['suction','superheat','subcool']},start(c){stand(c,{feed:'txv',set:{air:.42},put:{gauges:1,low:1,high:1},see:{filter:1}})},
  ask:{q:'Your helper wants to add refrigerant. What do you say?',a:['“Yes. Low suction means a low charge.”','“Add a pound and see what happens.”','“No. The charge looks fine. Check the airflow.”'],c:2,why:['Then superheat would be high and subcooling low. Look at those two again.','The two readings that show the charge are both normal. What else makes suction pressure drop?','']},
  async play(c){c.scene({open:true});await c.fly({at:[3,1.15,.9],yaw:-20,pitch:18,dist:5.4});await c.data.k.pull(1,1100);c.tell('There it is.');await c.wait(1800);await c.data.k.swap(900);await c.sys.set({air:1},1600);c.tell(`Suction is back to ${n(c,'suction')} psig, and nobody opened a cylinder.`);await c.wait(3800)},
  why:'<p><b>Low suction does not prove a low charge.</b> Superheat and subcooling were both normal, so there was plenty of refrigerant. The coil was short of heat, because it was short of air.</p>'},

 {title:'Something that will not condense',say:'<p>Head pressure is high on this one, and so is subcooling. It looks overcharged. But the last person skipped the vacuum pump. The house and the yard are both at 80°F today, which makes for an easy test.</p>',
  view:c=>{const p=c.data.h.gauges.position;return{at:[p.x+.05,p.y+.1,p.z],yaw:5,pitch:4,dist:2.5}},scene:{open:false,read:['gLow','gHigh','chart']},
  start(c){const d=c.data,set={outdoor:80,indoor:80,wet:67,trapped:62};stand(c,{feed:'txv',set,put:{gauges:1,low:1,high:1}});d.run=C.run({...DAY,...set});d.rest=C.run({...DAY,...set,on:false}).suction;settle(c,0)},
  slide:{ask:'Shut it off and let it sit until both needles stop moving.',label:'Time since shut-off',min:0,max:20,step:1,from:0,unit:'min',on:(v,c)=>settle(c,v),best:18,goal:(v,m,c)=>v>=15||(v<1?'Still running.':`The gauges read ${R(c.data.low)} and ${R(c.data.high)} psig. They are still moving.`)},
  async play(c){const d=c.data;await c.go(1200,t=>settle(c,15+30*t));for(const g of d.ghost)g.visible=true;c.rig.shade();c.tell(`Both gauges read about ${R(d.rest)} psig. The green needles show what the chart says: ${R(C.psat(80))}.`);await c.wait(4400)},
  deep:async c=>{settle(c,60)},
  why:c=>`<p>Pure R-410A at 80°F sits at ${R(C.psat(80))} psig. This reads about ${R(c.data.rest)}. The extra is air or nitrogen. It takes up room in the condenser and never turns to liquid. Recover the charge, evacuate, and weigh in a fresh one.</p>`},

 {title:'The one that needs refrigerant',say:'<p>Three systems, all with a TXV. All three have low suction pressure. Only one of them is low on refrigerant.</p>',
  view:{at:[-.75,2.3,0],yaw:-18,pitch:11,dist:15.5},scene:{open:true,xray:true,read:[]},start(c){stand(c,{feed:'txv',set:{charge:.72}})},
  ask:{q:'Which one?',a:['High superheat, low subcooling','Normal superheat, normal subcooling','High superheat, high subcooling'],c:0,why:['','That has enough refrigerant. It is short of air or heat.','There is plenty of liquid, and it is stuck behind something, such as a plugged filter drier.']},
  async play(c){c.scene({read:['suction','head','superheat','subcool']});c.tell('Everything is low except superheat. The coil starves, and there is no spare liquid in the condenser.');await c.wait(4600)},
  why:'<p>One reading can fit five problems. Four readings usually fit one or two. Low suction, low head, high superheat and low subcooling mean a low charge. Find the leak before you add anything.</p>'}
 ]});
})();
