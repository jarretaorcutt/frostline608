// needs: cycle flow gear/outdoor gear/service gear/bench gear/fridge ../bench/model gear/recovery place
/* The whole job in order: recover, repair, pressure test, evacuate, charge. The ideas are here; bench.html is where the student does it by hand.
   The written version is in src/course/part2.html. */
(function(){
'use strict';
const F=(x,y,z)=>[x/12,y/12,z/12],mix=(a,b,t)=>a+(b-a)*t,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),num=v=>Math.round(v).toLocaleString('en-US'),near=(v,a,b)=>v>=a-1e-9&&v<=b+1e-9;
const MICRO=760000,LOW=450,deep=v=>MICRO*Math.pow(LOW/MICRO,v),round=m=>m>9999?Math.round(m/1000)*1000:m>999?Math.round(m/10)*10:Math.round(m),lboz=lb=>{const o=Math.round(lb*16);return`${Math.floor(o/16)} lb ${o%16} oz`},psig=p=>p<-.5?`${Math.round(-p)} in Hg`:`${Math.max(0,Math.round(p))} psig`;
const GLASS=['cabinet','panel','coil','electrical','compressor','louverFront','louverRight'],DOWN={hose:'vac',pump:1,iso:1};
/** Puts every machine, hose and reading the way a step needs it, so a step can be opened on its own. */
function job(c,s={}){const B=c.B;B.now.gaugeAt=null;B.now.flowing=false;B.set({...B.BASE,...s});B.micron.position.set(...F(...(s.gauge==='on'?[0,0,0]:[5,0,33])));if(s.gauge==='on')B.micron.position.copy(B.spots().system);B.micron.visible=s.hose==='vac'||s.trace>=0;B.now.gaugeAt=s.gauge==='on'?'system':null;c.data.air=80;c.rig.glass(GLASS,!!s.glass,1);blade(c,true);c.rig.shade?.();c.refresh?.()}
/** The fan would shine white in front of the compressor when the cabinet turns to glass. */
const blade=(c,on)=>{for(const n of ['fan','fanMotor','fanGuard']){const p=c.rig.part(n);if(p)p.visible=on}};
const to=(c,ms,f,ease)=>c.go(ms,t=>{c.B.set(f(t));c.refresh()},ease||'line');
/** The five sets of tools, in the order the job uses them. */
const FIVE=[['recShell','1. Recover'],['drier','2. Repair'],['n2Body','3. Pressure test'],['pumpBody','4. Evacuate'],['freshBody','5. Charge']];

Rig.lesson({
 slug:'recovery',title:'Recover, test and evacuate',look:'studio',
 view:{at:F(14,15,4),yaw:-5,pitch:14,dist:11.4},
 reads:{psi:['In the system',c=>psig(c.B.now.sys),0,'','low'],lb:['Scale',c=>c.B.now.scale,1,'lb',''],full:['Cylinder full',c=>Math.min(100,c.B.now.full*100),0,'%',''],cyl:['Cylinder',c=>c.B.now.head,0,'psig','high'],min:['Machine has run',c=>c.B.now.t,0,'min',''],
  oz:['Recovered',c=>c.B.now.ounces,1,'oz',''],n2:['Test pressure',c=>c.B.now.gas,0,'psig','high'],air:['Outside',c=>c.data.air,0,'°F',''],um:['Micron gauge',c=>num(round(c.B.now.gaugeAt==='pump'?c.B.now.atPump:c.B.now.microns)),0,'microns',''],boil:['Water boils at',c=>c.B.now.boils,0,'°F','low'],given:['Weighed in',c=>lboz(c.B.now.given),0,'','']},
 build(c){const m=Rig.Gear.recoveryJob();c.B=m.userData;c.rig.add(m);c.rig.add(m.userData.micron);c.B.attach(c.rig);c.data.air=80;job(c)},
 done:'Five jobs, in order.',
 end:'<p>Recover, repair, pressure test, evacuate, charge. Each one gets the system ready for the next.</p><p><a class="onward" href="../bench.html">Now do the whole job with your hands</a></p>',
 stops:[
 {title:'Five jobs, one order',say:'<p>The compressor in this unit burned out. Fixing it takes five jobs, and each one gets the system ready for the next. The tools for all five are here, but not in order.</p>',
  scene:{read:[]},start:c=>job(c),
  order:{ask:'Tap them in the order you would use them.',want:FIVE.map(f=>f[0]),hint:'What has to be out of the system before you can open it?',on:(n,c)=>c.tag(n,FIVE.find(f=>f[0]===n)[1]),
   hints:{pumpBody:'Not yet. A vacuum comes after the joints are proven tight.',freshBody:'New refrigerant goes in last, into a clean, dry, tight system.',n2Body:'You test the joints after you make them.',drier:'You cannot open the system yet. What is still inside it?',tankBody:'Right idea. Tap the machine that fills it.'},list:['pumpBody','recShell','freshBody','drier','n2Body']},
  async play(c){for(const [p,t] of [['recShell','Recover: get the refrigerant out and keep it.'],['drier','Repair: new compressor, new drier.'],['n2Body','Pressure test: nitrogen finds the leaks.'],['pumpBody','Evacuate: pull out the air and boil off the water.'],['freshBody','Charge: weigh the refrigerant in.']]){c.mark('want',[p]);c.tell(t);await c.wait(1500)}c.mark('want',[])},
  why:'<p>You cannot open a system that is full. You cannot find a small leak with a vacuum. And you cannot charge a system that still holds air and water.</p>'},

 {title:'Where is the liquid?',say:'<p>Glasses and gloves on, and outside air moving. This unit holds almost 7 pounds of R-410A, and most of it is liquid. The machine moves liquid far faster than vapor.</p>',
  scene:{read:['lb']},view:{at:F(-13,9,8),yaw:16,pitch:14,dist:2.7},start:c=>job(c,{bare:true}),
  pick:{ask:'Tap the service valve that gives you liquid.',want:'liquidValve',hint:'Liquid takes up less room, so it runs in the smaller pipe.',hints:{suctionValve:'That one feeds the big insulated line. It carries vapor back to the compressor.',lineSuction:'The big insulated line carries vapor. Look at the small one.',lineLiquid:'Right line. Tap the valve it is connected to.'},list:['suctionValve','liquidValve']},
  async play(c){job(c,{hose:'feed',run:1});await c.fly({at:F(18,9,14),yaw:-10,pitch:20,dist:8});c.tell('Liquid runs down the small line and into the cylinder.');await to(c,5200,t=>({t:1.6*t}));await c.wait(1100)},
  why:'<p>Take the liquid first from the small line. Then open the big line too and pull the vapor. The valve cores choke the flow. Take them out first with a <b>core removal tool</b>, which keeps the charge in.</p>'},

 {title:'Run it down',say:'<p>A high-pressure system like this, with less than 200 pounds in it, has to reach <b>0 psig</b> before you open it. The liquid leaves quickly. The last of the vapor takes its time.</p>',
  scene:{read:['psi','lb']},view:{at:F(16,12,12),yaw:-12,pitch:17,dist:9.4},start:c=>job(c,{hose:'feed',run:1}),
  slide:{ask:'Let the machine run until you may open the system.',label:'Minutes running',min:0,max:16,step:.2,from:0,best:12,unit:'min',digits:0,on:(v,c)=>c.B.set({t:v}),goal:(v,n,c)=>c.B.now.sys<=.4||`Still ${psig(c.B.now.sys)} inside. Let it run.`},
  async play(c){c.B.set({t:11.8,run:0});c.tell('0 psig. Shut the machine off, and watch the gauge.');await c.wait(1800);c.rig.glass(GLASS,true,900);blade(c,false);await c.fly({at:F(-29,11,0),yaw:10,pitch:14,dist:3.6});await to(c,5200,t=>({wait:.01+5*t,oil:Math.min(1,.2+t*2)}));c.tell('Nobody touched it, and 5 psi came back.');await c.wait(2600);c.tell('Refrigerant was hiding in the compressor oil.');await c.wait(2200)},
  why:'<p>Refrigerant soaks into oil and sits in cold spots. Shut off, wait a few minutes and watch the gauge. <b>If the pressure comes back, recover again.</b></p>'},

 {title:'Know when to stop',say:'<p>Stamped on the collar: <b>WC 47.7</b>, the pounds of water this cylinder can hold. <b>TW 28.7</b>, its weight empty. Liquid R-410A weighs 1.06 times as much as water.</p>',
  scene:{read:[]},view:{at:F(62,14.5,15),yaw:8,pitch:12,dist:3},start:c=>job(c,{net:19.1,temp:77,hose:'feed',t:12}),
  ask:{q:'The limit is 80 percent full. What does the scale read when you stop?',a:['40.4 lb','69.1 lb','79.3 lb'],c:1,why:['That is the refrigerant by itself. The scale is weighing the steel too.','','That is full to the top. It leaves the liquid no room to swell.']},
  async play(c){c.scene({read:['full','lb']});c.B.set({run:1});await to(c,4200,t=>({net:mix(19.1,40.4,t),temp:77}));c.B.set({run:0});c.tell('40.4 pounds of refrigerant, and 28.7 of steel.');await c.wait(2800)},
  why:'<p>0.80 × 47.7 × 1.06 = 40.4 lb of R-410A. Add the empty weight and the scale reads <b>69.1 lb</b>. Write that number down before you start the machine.</p>'},

 {title:'Why only 80?',say:'<p>You stopped at 80 percent on a 77 degree day. Then the cylinder rode around in a hot van. Liquid swells as it warms, and steel does not give.</p>',
  scene:{read:['full','cyl']},view:{at:F(61,13,12),yaw:10,pitch:8,dist:3.2},start:c=>job(c,{net:40.4,temp:77}),
  slide:{ask:'Warm it until the liquid has no room left.',label:'Cylinder temperature',min:75,max:140,step:1,from:77,best:134,unit:'°F',digits:0,on:(v,c)=>c.B.set({temp:v}),goal:(v,n,c)=>v>=134||`Still some room at the top. ${Math.round(c.B.now.full*100)} percent full.`},
  async play(c){c.B.set({temp:134});c.tell('Full at 134 °F. A closed van in the sun can get close.');await c.wait(2400);c.tell('Now the same cylinder, filled to 90 percent.');c.B.set({net:45.5,temp:77});await c.wait(1300);await to(c,4200,t=>({temp:77+35*t}));c.tell('Solid liquid at 111 °F. A few more degrees and the relief valve opens.');await c.wait(2600)},
  why:'<p>With no vapor left to squeeze, every extra degree adds a lot of pressure. The 80 percent limit leaves room for a hot day. <b>Never fill past it.</b></p>'},

 {title:'A sealed refrigerator',say:'<p>Different job. Read the plate first. <b>If it says R-600a or R-290, stop, because that gas burns.</b> This one says neither. It holds <b>5.0 ounces</b>, and with a dead compressor you have to get at least <b>80 percent</b>.</p>',
  scene:{read:['oz'],tags:{pierceValve:['Low side valve'],pierceHigh:['High side valve']}},view:{at:F(-44,15,9),yaw:-8,pitch:10,dist:4.7},start:c=>job(c,{kind:'fridge',hose:'feed',run:1}),
  slide:{ask:'Stop when you have recovered enough.',label:'Recovered',min:0,max:5,step:.1,from:0,best:4,unit:'oz',digits:1,on:(v,c)=>c.B.set({ounces:v}),goal:v=>v>=3.99||(v<2?'Not close yet. What is 80 percent of 5?':'Almost. 80 percent of 5 ounces is more than that.')},
  async play(c){const f=c.B.W.fridge.userData;c.B.set({ounces:4});c.tell('4.0 ounces. That meets the rule.');await c.wait(2000);await c.fly({at:F(-36,10,6),yaw:4,pitch:12,dist:2.8});f.set({mallet:true});c.tell('A few taps with a rubber mallet shake more out of the oil.');await to(c,3200,t=>({ounces:4+.4*t}));await c.wait(800);f.set({mallet:false});c.B.set({run:0});c.tell('If the compressor ran, the rule would be 90 percent: 4.5 ounces.');await c.wait(2400)},
  why:'<p>A small appliance is sealed at the factory with 5 pounds or less. It has no service ports, so valves are clamped onto its tubes. If the compressor is dead, fit two: one on the high side and one on the low side. Recover <b>90 percent if the compressor runs, 80 if it does not</b>, or pull it to 4 inches of mercury vacuum.</p>'},

 {title:'Prove the joints',say:'<p>The new compressor and drier are in. Dry nitrogen shows if the joints hold. The data plate gives the low side <b>250 psig</b>, so that is the ceiling. If the maker’s manual gives a lower number, stop there.</p>',
  scene:{read:['n2']},view:{at:F(40,21.5,-5),yaw:-14,pitch:8,dist:1.7},start:c=>job(c,{hose:'gas'}),
  turn:{ask:'Turn the regulator screw in until the gauge reads close to 250, and no higher.',part:'n2Screw',label:'Regulator',axis:'z',turns:2,back:true,min:0,max:1,from:0,step:.005,best:.78,show:v=>`${Math.round(v*320)} psig`,on:(v,c)=>c.B.set({screw:v}),goal:v=>{const p=v*320;return p>250.5?'<b>Past the plate.</b> The indoor coil is not built for that. Back it out.':p>=228||(p>150?'Getting close.':'Keep turning it in, a little at a time.')}},
  async play(c){c.B.set({screw:.78,flowing:true});c.tell('Never without a regulator. The tank holds about 2,000 psi.');await c.wait(2200);c.tell('Screw backed out, standing to one side, tank open slowly. Every time.');await c.wait(2400);await c.fly({at:F(2,13,10),yaw:-8,pitch:16,dist:2.6});c.tell('Soap on every joint you touched. No bubbles grow. It holds.');await c.wait(2800)},
  why:'<p>Only dry nitrogen. Oxygen and oil can explode. Shop air carries water and can make a mix that burns. Nitrogen does neither.</p>'},

 {title:'Colder this morning',say:'<p>You left 250 psig on it last evening, when it was 80 degrees out. This morning it is 60 degrees, and the gauge reads 240.</p>',
  scene:{read:['n2','air']},view:{at:F(26,19,-2),yaw:-14,pitch:10,dist:4.6},start(c){job(c,{hose:'gas',screw:.75,psi:240});c.data.air=60},
  ask:{q:'Is it leaking?',a:['Yes. It lost 10 psi.','No. The gas got colder.','You cannot tell with nitrogen.'],c:1,why:['Look at the temperature too. A closed tank of gas loses pressure when it cools.','','You can. Compare the pressure and the temperature together.']},
  async play(c){await to(c,3600,t=>{c.data.air=60+20*t;return{psi:240+10*t}});c.tell('The sun comes up. The 10 psi comes back by itself.');await c.wait(2600);await c.fly({at:F(4,14,10),yaw:-6,pitch:14,dist:1.9});c.tell('A real leak drops while the temperature holds still.');await to(c,4000,t=>({leak:t,psi:250-24*t}));await c.wait(1600)},
  why:'<p>Write down the pressure and the temperature together. At this pressure, every 10 degrees of cooling takes off about 5 psi. Anything past that is a leak.</p>'},

 {title:'Where the gauge goes',say:'<p>The nitrogen is out. A wide hose runs from the core tool to the pump. A <b>micron gauge</b> reads deep vacuum. The air around you is 760,000 microns. You want 500 or less.</p>',
  scene:{read:[]},view:{at:F(3,9,17),yaw:0,pitch:18,dist:5.6},start:c=>job(c,{hose:'vac',pump:1,microns:2400,atPump:90}),
  place:{ask:'Put the gauge where it tells you the truth about the system.',tool:c=>c.B.micron,spots:c=>Object.fromEntries(Object.entries(c.B.spots()).map(([k,v])=>[k,v.toArray()])),names:{system:'On the core tool, at the system',pump:'On the pump'},want:'system',px:70,home:F(5,0,33),
   hints:{pump:'That reads the pump. The far end of the hose can be many times higher.'}},
  async play(c){const B=c.B,s=B.spots();B.now.gaugeAt='system';B.set({});c.scene({read:['um']});c.tell('At the system: 2,400 microns. Not even close.');await c.wait(2600);await c.go(800,t=>{B.micron.position.lerpVectors(s.system,s.pump,t);B.micron.position.y+=Math.sin(t*Math.PI)*.5});B.now.gaugeAt='pump';B.set({});c.refresh();c.tell('Same moment, at the pump: 90. It looks finished, and it is not.');await c.wait(3000);await c.go(700,t=>{B.micron.position.lerpVectors(s.pump,s.system,t);B.micron.position.y+=Math.sin(t*Math.PI)*.5});B.now.gaugeAt='system';B.set({});c.refresh()},
  why:'<p>The pump end always looks better than it is. Read the system, with the hose short and wide and the valve cores out of the way.</p>'},

 {title:'Boil the water out',say:'<p>Water got into this low spot while the system was open. A pump cannot suck a puddle out. It lowers the pressure until water boils on an ordinary day, and then it carries off the steam.</p>',
  scene:{read:['um','boil']},view:{at:F(-1,8,31),yaw:-5,pitch:36,dist:2.7},start(c){job(c,{hose:'vac',pump:1,gauge:'on',pipe:true,microns:MICRO})},
  slide:{ask:'It is 80 °F out. Pull down until the water boils.',label:'Vacuum',min:0,max:1,step:.005,from:0,show:v=>`${num(round(deep(v)))} microns`,on(v,c){const m=deep(v);c.B.set({microns:m});c.B.set({boil:clamp((84-c.B.now.boils)/50,0,1)})},goal:(v,n,c)=>c.B.now.boils<=79||`At this pressure water boils at ${Math.round(c.B.now.boils)} °F. The pipe is only 80. Go deeper.`},
  async play(c){const a=Math.max(.47,Math.log(c.B.now.microns/MICRO)/Math.log(LOW/MICRO));await to(c,5600,t=>{const m=deep(a+(1-a)*t);return{microns:m,boil:clamp((84-c.B.boils(m))/50,0,1)*(t<.9?1:(1-t)*10),wet:Math.max(0,1-t*1.12)}});c.tell('Under 500 microns, water boils at about 12 below zero.');await c.wait(2800)},
  why:'<p>That is why the target is 500 or lower. Down there, any water left in the pipe turns to vapor and leaves. Left behind, it makes acid.</p>'},

 {title:'Shut it off right',say:'<p>The gauge reads 450. Now make the system prove it. You will shut the pump off and watch the gauge for ten minutes. The order matters.</p>',
  scene:{read:['um']},view:{at:F(1,9.5,16),yaw:0,pitch:15,dist:6.1},start:c=>job(c,{hose:'vac',pump:1,gauge:'on',microns:450,wet:0}),
  order:{ask:'Tap the two controls in the right order.',want:['coreValve','pumpSwitch'],hint:'If the pump stops while the way is open, what gets pulled back through the hose?',hints:{pumpSwitch:'Stop the pump with the way open, and the vacuum pulls air and pump oil back into the system. Shut the valve first.',coreBody:'Close. Tap the valve handle on it.',pumpValve:'That leaves the hose in the test. Shut the valve at the system end.',pumpBody:'Close. Tap its switch, after the system is sealed.',hoseVac:'Leave the hose on for now. Which valve seals the system?'},on:(n,c)=>c.B.set(n==='coreValve'?{iso:0}:{pump:0}),list:['pumpSwitch','coreValve']},
  async play(c){c.B.set({iso:0,pump:0});await c.fly({at:F(-15,13,11),yaw:16,pitch:10,dist:2.1});c.B.now.trend='up';await to(c,3800,t=>({microns:450+20*(1-Math.exp(-t*4))}));c.B.now.trend='hold';c.B.set({});c.tell('A small rise is normal. It settles, and it stays under 500.');await c.wait(2400)},
  why:'<p>Reaching 500 only shows what the pump can do. Holding there shows what the system can do.</p>'},

 {title:'Three systems, ten minutes',say:'<p>Each of these was pulled below 500 microns, and then the valve was shut. The green line is 500. Ten minutes go by.</p>',
  scene:{read:[]},view:{at:F(3,43,-20),yaw:-3,pitch:2,dist:8.3},start:c=>job(c,{trace:0}),arrive:c=>c.go(4200,t=>c.B.set({trace:10*t}),'line'),
  pick:{ask:'Tap the one with a leak.',want:'chartC',hint:'Air never stops coming in through a hole.',hints:{chartA:'It rose a little and went flat below 500. That one is tight and dry.',chartB:'It climbed, then went flat. A hole does not stop by itself. What does?'},list:['chartA','chartB','chartC']},
  async play(c){c.B.set({trace:10});for(const [p,t] of [['chartA','A: flat, and under 500. Tight and dry. Go ahead and charge it.'],['chartB','B: up, then flat near 1,400. Water is still boiling inside. Keep pumping.'],['chartC','C: up, and still going up. A leak. Back to nitrogen and bubbles.']]){c.mark('want',[p]);c.tell(t);await c.wait(3000)}c.mark('want',[])},
  why:'<p>Look at the shape. <b>Flat and low is good. A rise that levels off is water. A rise that never stops is a leak.</b></p>'},

 {title:'Weigh it in',say:'<p>It held. The data plate says <b>6 lb 8 oz</b> of R-410A. This is a blend, so it has to leave the cylinder as liquid. That is why the cylinder stands on its head.</p>',
  scene:{read:['given']},view:{at:F(62,12,13),yaw:-6,pitch:12,dist:3.3},start(c){job(c,{hose:'charge',microns:450})},
  slide:{ask:'Weigh in the plate charge.',label:'Into the system',min:0,max:8,step:.0625,from:0,best:6.5,show:lboz,on(v,c){c.B.now.flowing=v>0;c.B.set({given:v})},goal:v=>near(v,6.44,6.56)||(v<6.44?`${lboz(6.5-v)} to go.`:'Too much. Extra refrigerant raises the pressure and can flood the compressor. Now you would have to recover some.')},
  async play(c){c.B.now.flowing=false;c.B.set({given:6.5});c.tell('6 lb 8 oz covers 15 feet of pipe. This run is 25 feet.');await c.wait(2400);c.B.now.flowing=true;await to(c,1500,t=>({given:6.5+.375*t}));c.B.now.flowing=false;c.B.set({});c.tell('10 more feet took 6 more ounces. Close the valve.');await c.wait(2400);await c.fly({at:F(14,15,4),yaw:-5,pitch:14,dist:11.4});c.tell('Recover. Repair. Pressure test. Evacuate. Charge.');await c.wait(2600)},
  why:'<p>The plate charge covers a set length of pipe. For a longer run, add what the install sheet says for each extra foot. Here it said 0.6 oz. Then write it all down: what came out, what went in, what you fixed.</p>'}
 ]});
})();
