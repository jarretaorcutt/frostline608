// needs: cycle flow gear/service gear/tools gear/car
/* One delivery truck, two cooling systems. The cab air conditioner is Section 609. The unit that cools the food is Section 608.
   The written version is in src/course/part2.html. */
(function(){
'use strict';
const T=THREE,F=(x,y,z)=>[x/12,y/12,z/12],V=(...p)=>new T.Vector3(...p),near=(v,a,b)=>v>=a-1e-9&&v<=b+1e-9;
/** Covers that turn to glass so the cab system shows. */
const SHELL=['hood','fender','door','windshield','firewall','airCase','dash','cab'],MACH=F(88,0,74),PARK={low:F(75.4,34,80),high:F(100.6,34,80)};
/** Puts the truck, the shop's machine and both hoses the way a step needs them, so a step can be opened on its own. */
function shop(c,s={}){const B=c.B,D=c.data;B.set({engine:0,clutch:0,ac:0,reach:5,cargo:0,can:'drier',hood:0,caps:true,lamp:null,dye:0,load:6/7,doors:0,air:false,...s.set});
 c.rig.glass(SHELL,!!s.open,1);c.rig.glass(['boxWall'],!!s.box,1);c.rig.glass(['boxEvaporator'],!!s.coil,1);B.show(['fender','door'],!s.bare);c.rig.glass(['unitShell','unitGrille'],!!s.unit,1);B.show(['grille','radiator','fan','condenser'],!s.front);if(s.bare)B.show('grille',false);
 D.m.visible=s.mach!==false;D.m.userData.set({low:0,high:0,mode:'READY',lb:0,unit:'lb',note:'R-134a',foot:'',used:0,oil:0,tank:.45,...s.show});c.rig.show(['rrrDoor'],!s.inside);
 for(const k of ['low','high'])hook(c,k,!!s.on);c.rig.shade?.();c.refresh?.()}
/** A coupler sits on its port, or hangs on the machine. The hose follows. */
function hook(c,k,on){const q=c.data[k];if(on)q.position.copy(c.B.ports[k]);else q.position.set(...PARK[k]);q.userData.set({on:on?1:0});q.visible=c.data.m.visible;hose(c,k)}
function hose(c,k){const q=c.data[k],m=c.data.m,h=c.data[k+'Hose'];q.updateMatrixWorld(true);m.updateMatrixWorld(true);h.visible=q.visible;h.reach(m.localToWorld(m.userData[k+'Out'].clone()),q.localToWorld(q.userData.tail.clone()))}
const to=(c,ms,f,ease)=>c.go(ms,t=>{c.B.set(f(t));c.refresh()},ease||'line'),mach=(c,ms,f)=>c.go(ms,t=>{c.data.m.userData.set(f(t));c.refresh()},'line'),mix=(a,b,t)=>a+(b-a)*t;
const BAY={at:F(58,40,8),yaw:34,pitch:34,dist:6.4};

Rig.lesson({
 slug:'vehicles',title:'Cars and trucks: Section 609',look:'studio',
 view:{at:F(-38,56,0),yaw:24,pitch:9,dist:29},
 reads:{low:['Low side',c=>c.data.m.userData.now.low,0,'psig','low'],high:['High side',c=>c.data.m.userData.now.high,0,'psig','high'],lb:['In the tank',c=>c.data.out||0,2,'lb',''],put:['Into the truck',c=>c.data.put||0,2,'lb',''],air:['Air reaches the doors',c=>c.B.now.load<=6.4/7?'Yes':'No',0,'','']},
 build(c){const t=Rig.Gear.truck(),m=Rig.Gear.acMachine();c.B=t.userData;c.rig.add(t);c.B.attach(c.rig);m.position.set(...MACH);m.rotation.y=.5;c.rig.add(m);c.data.m=m;
  for(const [k,col] of [['low','#1f62c9'],['high','#c8362b']]){const q=c.data[k]=Rig.Gear.acCoupler(k);c.rig.add(q);const h=c.data[k+'Hose']=Rig.Gear.hose([0,1,0],[1,1,0],col,{sag:.12,r:.022,a:[0,.05,0],b:[.14,.02,0]});h.userData.loose=true;c.rig.add(h)}shop(c)},
 done:'One truck, two cards.',
 end:'<p>Section 609 is for the air conditioning that cools people in a vehicle. Section 608 is for everything else that cools, even when it rides on the same truck.</p>',
 stops:[
 {title:'One truck, two cold systems',say:'<p>This truck has two cooling systems. One keeps the driver cool. The other keeps the food cold. They fall under two different parts of the Clean Air Act.</p>',
  scene:{read:[]},start:c=>shop(c,{mach:false}),
  pick:{ask:'Tap the cooling system that you need a <b>Section 609</b> card for.',want:'hood',hint:'Section 609 is about cooling people.',hints:{unitShell:'That one cools the food. It takes a Section 608 card.',boxWall:'The box holds food. Its unit takes a Section 608 card.',grille:'Right end of the truck. Tap the hood.',cab:'It cools the cab, but the machinery is under the hood. Tap that.'},list:['hood','unitShell','rearWheels']},
  async play(c){c.B.set({engine:1,clutch:1,ac:1,cargo:1});c.rig.glass(SHELL,true,900);c.rig.glass(['boxWall','unitShell','unitGrille'],true,900);c.tag('hood','Section 609');c.tag('unitShell','Section 608');c.tell('One truck. Two loops of refrigerant that never meet.');await c.wait(3400)},
  why:'<p><b>Section 609</b> covers the air conditioning that cools people in a vehicle. <b>Section 608</b> covers the unit on the box, because it cools freight. Working on both takes both cards.</p>'},

 {title:'Follow the refrigerant',say:'<p>The hood is glass now. This is the same loop as a house air conditioner, with the same four jobs. Here the engine turns the compressor with a belt.</p>',
  scene:{read:[]},view:BAY,start:c=>shop(c,{open:true,bare:true,mach:false,set:{reach:0}}),
  order:{ask:'Start at the compressor. Tap each part in the order the refrigerant reaches it.',want:['compressor','condenser','receiverDrier','expansionValve','evaporator'],hint:'Hot gas has to lose its heat before it can become a liquid.',
   on(n,c){const i=['compressor','condenser','receiverDrier','expansionValve','evaporator'].indexOf(n);c.B.set({engine:1,clutch:1,ac:1,reach:Math.min(4,i+1)})},
   hints:{evaporator:'That is the cold coil behind the dash. The liquid has to pass the valve first.',expansionValve:'The valve needs liquid. Where does the gas turn to liquid?',receiverDrier:'The drier holds liquid. The gas has not cooled yet.',radiator:'That one cools the engine. Look right in front of it.'},list:['receiverDrier','compressor','evaporator','condenser','expansionValve']},
  async play(c){c.B.set({engine:1,clutch:1,ac:1,reach:5});for(const [p,t] of [['condenser','Hot gas goes to the condenser, in front of the radiator.'],['receiverDrier','Liquid passes the drier.'],['expansionValve','The valve drops the pressure, and it turns cold.'],['evaporator','It boils behind the dash and cools the cab.']]){c.mark('want',[p]);c.tell(t);await c.wait(1700)}c.mark('want',[])},
  why:'<p>The engine moves on its mounts, so rubber hoses connect the compressor to the rest. Hoses, fittings and the seal around the compressor shaft are common places for a leak.</p>'},

 {title:'The belt turns. The compressor does not.',say:'<p>The engine is running, so keep hands and sleeves clear. The belt and the pulley spin all the time. But the compressor behind the pulley is standing still, and the vents blow warm.</p>',
  scene:{read:[]},view:{at:F(68,35,12),yaw:36,pitch:24,dist:2.9},start:c=>shop(c,{open:true,mach:false,front:true,set:{engine:.5}}),
  pick:{ask:'Tap the part that has to grab the pulley.',want:'clutch',hint:'The one you want is the plate on the very front.',hints:{pulley:'The pulley is already turning. What has to grab it?',compressor:'That is what needs to turn. What connects it to the pulley?',belt:'The belt is doing its job. Look at the plate in front of the pulley.'},list:['pulley','clutch','compressor','belt']},
  async play(c){c.tell('Click.');c.B.set({clutch:1,ac:1});await c.wait(2400);c.tell('Now the compressor turns with the pulley.');await c.wait(1600);c.B.set({clutch:0,ac:0});c.tell('A switch can let go of it any time.');await c.wait(1700);c.B.set({clutch:1,ac:1});await c.wait(900)},
  why:'<p>A coil inside pulls the steel plate against the pulley. If the pressure is too low or too high, a switch lets go. So <b>a truck that lost its refrigerant will not run its compressor</b>.</p>'},

 {title:'What is in it?',say:'<p>Most vehicles on the road use R-134a or R-1234yf. Each one needs its own machine and its own hoses. Never mix them.</p>',
  scene:{read:[]},view:{at:F(72,45,8),yaw:30,pitch:40,dist:5},start:c=>shop(c,{open:true,mach:false}),
  pick:{ask:'Tap what tells you which one is in this truck.',want:'acLabel',hint:'Look near the front, above the radiator.',hints:{receiverDrier:'The drier looks the same with either one.',compressor:'You cannot tell from the compressor.',lowPort:'The shape of the port is a good clue. But something here says it in words.',highPort:'The shape of the port is a good clue. But something here says it in words.'},list:['battery','acLabel','receiverDrier']},
  async play(c){await c.fly({at:F(80,47,13),yaw:78,pitch:56,dist:1.7});c.tell('R-134a, and it holds 1.75 pounds.');await c.wait(3000)},
  why:'<p>Newer cars mostly use R-1234yf. <b>It can burn</b> (class A2L), so work where air moves and keep sparks and flames away. Each refrigerant has its own fittings, and adapters that change one into another are not allowed.</p>'},

 {title:'Hook up the low side',say:'<p>Glasses and gloves on before you connect a hose. The shop machine recovers, cleans and recharges. It has a blue coupler for the low side and a red one for the high side.</p>',
  scene:{read:['low','high']},view:{at:F(71,40,40),yaw:22,pitch:25,dist:8.2},start:c=>{shop(c,{open:true});c.data.low.position.set(...F(58,61,40));hose(c,'low')},
  place:{ask:'Drag the blue coupler onto the low side port.',tool:c=>c.data.low,spots:c=>({low:c.B.ports.low,high:c.B.ports.high}),names:{low:'The port on the big hose',high:'The port on the thin line'},want:'low',move:()=>hose(Rig.current,'low'),hint:'Cold vapor needs a big pipe. Which line is bigger?',hints:{high:'The thin line carries liquid at high pressure. This coupler is made for the other port and does not fit.'}},
  async play(c){c.B.set({lowCap:false,highCap:false});hook(c,'low',true);c.data.low.userData.set({on:0});const a=V(...PARK.high),b=c.B.ports.high;c.tell('Blue on the low side. Red on the high side.');
   await c.go(1100,t=>{c.data.high.position.lerpVectors(a,b,t);c.data.high.position.y+=Math.sin(t*Math.PI)*.7;hose(c,'high')});await c.go(1100,t=>{c.data.low.userData.set({on:t});c.data.high.userData.set({on:t});c.data.m.userData.set({low:71*t,high:71*t});c.refresh()},'line');c.tell('The engine is off. Both sides read the same.');await c.wait(2400)},
  why:'<p>The low port is on the big line between the evaporator and the compressor. The high port is on the small line. Liquid refrigerant can freeze skin and eyes, so the glasses and gloves stay on.</p>'},

 {title:'Both gauges read 71',say:'<p>The engine is off and it is 70 °F out. Both gauges read 71 psig. That is just what the chart says for R-134a at 70 °F.</p>',
  scene:{read:['low','high']},view:{at:F(76,46,56),yaw:20,pitch:20,dist:6.4},start:c=>shop(c,{open:true,on:true,set:{caps:false},show:{low:71,high:71}}),
  ask:{q:'How much refrigerant is in this truck?',a:['You cannot tell from this','It is full','It is half full'],c:0,why:['','A few ounces of liquid would give the same reading.','A half charge reads the same as a full one while any liquid is left.']},
  async play(c){c.data.out=0;c.scene({read:['low','high','lb']});c.tell('So take it all out, and weigh it.');await mach(c,4600,t=>{c.data.out=1.1*Math.min(1,t*1.12);const p=71*Math.pow(1-t,.6)-10*t*t;return{low:p,high:p,mode:'RECOVER',lb:c.data.out,tank:.45+.12*t}});c.tell('1.10 pounds. The label says 1.75.');await c.wait(3000)},
  why:'<p>While there is liquid inside, temperature sets the pressure. The only way to know how much is there is to <b>recover it and weigh it</b>. This truck is short by more than half a pound.</p>'},

 {title:'Where did the rest go?',say:'<p>A sealed system does not use up refrigerant. If it is low, it leaks. Someone put dye in last month. Any dye that got out glows under a blue lamp.</p>',
  scene:{read:[]},view:{at:F(54,42,15),yaw:30,pitch:26,dist:4.9},start:c=>shop(c,{open:true,mach:false,front:true,set:{lamp:0,dye:1,hood:0}}),
  slide:{ask:'Move the lamp along the system until you find the leak.',label:'Blue lamp',min:0,max:1,step:.0125,from:0,best:.43,show:v=>v<.12?'Firewall':v<.36?'Suction hose':v<.52?'Compressor':v<.74?'Discharge hose':'Condenser',on:(v,c)=>c.B.set({lamp:v}),goal:(v,n,c)=>c.B.now.glow>.8||(c.B.now.glow>.12?'Something is glowing. Get closer.':false)},
  async play(c){c.B.set({lamp:.43});await c.fly({at:F(67,35,12),yaw:36,pitch:16,dist:2});c.tell('There it is, at the front of the compressor.');await c.wait(3000)},
  why:'<p>The shaft has to come out through the case so the belt can turn it. The seal around it wears. Check hose fittings and the condenser too, where stones hit it. <b>Fix the leak. Do not just top it off.</b></p>'},

 {title:'One part never goes back in',say:'<p>The new compressor is in. The system was open to the air while you worked, and one part has been soaking up moisture the whole time.</p>',
  scene:{read:[]},view:{at:F(68,41,14),yaw:36,pitch:30,dist:4.8},start:c=>shop(c,{open:true,mach:false}),
  pick:{ask:'Tap the part you replace every time the system has been open.',want:'receiverDrier',hint:'The one you want is full of beads that hold water.',hints:{expansionValve:'Clean it and check it. It does not soak up water.',condenser:'It stays, unless it leaks or is plugged.',compressor:'That one is new.',battery:'That starts the engine.'},list:['expansionValve','condenser','receiverDrier']},
  async play(c){const d=c.B.refs.drier,p=d.position.clone();await c.go(1200,t=>{d.position.set(p.x+9*t,p.y+13*t,p.z+5*t)});c.tell('Old one out. New one in, and cap it until the last minute.');await c.wait(900);await c.go(1200,t=>{d.position.set(p.x+9*(1-t),p.y+13*(1-t),p.z+5*(1-t))});await c.wait(900);
   c.B.set({can:'accumulator'});c.tag('accumulator','Accumulator');c.tag('orificeTube','Orifice tube');await c.fly({at:F(54,45,20),yaw:20,pitch:32,dist:3.4});c.tell('Some vehicles have this pair instead.');await c.wait(3200)},
  why:'<p>An expansion valve goes with a <b>receiver drier</b> on the high side. An orifice tube goes with an <b>accumulator</b> on the low side, which also keeps liquid out of the compressor. A vehicle has one or the other.</p>'},

 {title:'Back into the same truck?',say:'<p>The machine is holding 1.10 pounds from this truck. You want to put it right back into the same truck.</p>',
  scene:{read:[]},view:{at:F(86,38,76),yaw:20,pitch:12,dist:6},start:c=>shop(c,{open:true,on:true,set:{caps:false},show:{mode:'HOLD',lb:1.1,tank:.45,used:.85}}),
  ask:{q:'What has to happen to it first?',a:['It has to be recycled in an approved machine, or reclaimed','Nothing. It never left the shop','It has to sit for 24 hours'],c:0,why:['','Even refrigerant going back into the same vehicle has to be recycled or reclaimed.','Waiting does not clean it.']},
  async play(c){c.rig.show(['rrrDoor'],false);await c.fly({at:F(86,24,76),yaw:24,pitch:10,dist:4});c.tell('Oil drops out. The filter holds water and acid.');await mach(c,5200,t=>({mode:'RECYCLE',lb:1.1,used:.85*(1-t),oil:.5*t,tank:.45+.12*t}));c.data.m.userData.set({mode:'CLEAN'});c.tell('Now it may go back into a vehicle.');await c.wait(2400)},
  why:'<p>This rule is stricter than the one for buildings. The machine has to be approved for the refrigerant in it, and the person running it has to be certified. If you ship refrigerant out, keep the name and address for three years.</p>'},

 {title:'A small system, a small charge',say:'<p>The leak is fixed and the system is under a vacuum. The label says 1.75 pounds. A few ounces more or less changes how a system this small cools.</p>',
  scene:{read:['put']},view:{at:F(74,44,54),yaw:20,pitch:22,dist:6.8},start:c=>{c.data.put=0;shop(c,{open:true,on:true,set:{caps:false},show:{low:-29,high:-29,mode:'CHARGE',lb:0}})},
  slide:{ask:'Weigh in the charge on the label.',label:'Into the truck',min:0,max:2.4,step:.05,from:0,best:1.75,unit:'lb',digits:2,on(v,c){c.data.put=v;c.data.m.userData.set({lb:v,low:v?Math.min(71,-29+v*400):-29,high:v?Math.min(71,-29+v*400):-29});c.refresh()},goal:v=>near(v,1.7,1.8)||(v<1.7?`${(1.75-v).toFixed(2)} pounds to go.`:'Too much. The pressure climbs and it cools worse. You would have to recover some.')},
  async play(c){c.data.put=1.75;c.data.m.userData.set({lb:1.75,low:71,high:71,mode:'DONE'});c.scene({read:['low','high']});c.tell('Truck outside, or the exhaust hose on. Hands and sleeves clear of the belt.');await c.wait(2800);c.B.set({engine:1});c.tell('Now start the engine and turn on the air.');await c.wait(1200);c.B.set({clutch:1,ac:1});await mach(c,2600,t=>({low:mix(71,35,t),high:mix(71,171,t),mode:'TEST'}));await c.fly({at:F(14,50,0),yaw:30,pitch:24,dist:6});c.tell('35 psig on the low side is 40 °F in the coil. Cold air at the vents.');await c.wait(3000)},
  why:'<p>Do not charge a vehicle by pressure alone. Empty it, pull a vacuum and weigh in what the label says. Then take the truck outside or put the exhaust hose on, and keep hands and sleeves clear of the belt. Now run it and check the air at the vents.</p>'},

 {title:'Now the food is warm',say:'<p>The driver is cool. Back in the box, the food is not. The box has a compressor, a condenser and an evaporator of its own.</p>',
  scene:{read:[]},view:{at:F(-40,108,10),yaw:-16,pitch:1,dist:7.6},start:c=>shop(c,{box:true,unit:true,coil:true,mach:false,set:{load:2/7}}),
  pick:{ask:'Tap the coil that cools the food.',want:'boxCoil',hint:'The one you want has to be inside the box, where the food is.',hints:{unitCondenser:'That coil is outside. It throws heat away.',boxEvaporator:'That is its housing. Tap the coil inside.',unitCompressor:'The compressor pumps. The cold is somewhere else.',unitEngine:'That little engine only drives the compressor.'},list:['unitCondenser','unitCompressor','boxCoil']},
  async play(c){c.B.set({cargo:1,air:'box'});c.tag('unitShell','Section 608');await c.fly({at:F(-76,88,0),yaw:22,pitch:9,dist:18.5});c.tell('Cold air runs along the roof to the doors.');await c.wait(2600);c.tell('It comes back low, under the load.');await c.wait(3000)},
  why:'<p>Think of a walk-in cooler on wheels. It cools freight, so it is <b>Section 608</b> work, with the same card you need for other high-pressure systems. A small engine keeps it cold while the truck is parked.</p>'},

 {title:'One more layer?',say:'<p>The driver wants to stack the boxes higher. This box has a red line on the wall. The cold air needs the space above it to reach the doors.</p>',
  scene:{read:['air']},view:{at:F(-104,88,0),yaw:18,pitch:7,dist:13.6},start:c=>shop(c,{box:true,mach:false,set:{cargo:1,air:'box',load:3/7}}),
  slide:{ask:'Load as much as you can and keep the food cold.',label:'Layers of boxes',min:0,max:7,step:1,from:3,best:6,digits:0,unit:'',on:(v,c)=>c.B.set({load:v/7}),goal:v=>v===6?true:v>6?'Over the red line. The air has nowhere to go, and the food by the doors gets warm.':'There is room for more.'},
  async play(c){c.B.set({load:6/7});c.tell('Six layers, and air still gets all the way back.');await c.wait(3200)},
  why:'<p>Before you blame the unit, look at the load. Boxes packed to the roof stop the air. And load the food cold: a truck unit is made to <b>hold</b> a temperature, not to cool down a warm load.</p>'},

 {title:'Paid in firewood',say:'<p>A neighbor hears about this truck. They fix car air conditioners on weekends, and people pay them with firewood.</p>',
  scene:{read:[]},view:{at:F(-38,56,0),yaw:24,pitch:9,dist:29},start:c=>shop(c,{open:true,box:true,unit:true,mach:false,set:{engine:1,clutch:1,ac:1,cargo:1,air:true}}),
  ask:{q:'Do they need Section 609 certification?',a:['Yes','No, no money changes hands','Only for R-12'],c:0,why:['','Pay is any kind of payment. Trade counts.','The rule covers R-134a and R-1234yf too.']},
  async play(c){c.tag('hood','Cools people: 609');c.tag('unitShell','Cools freight: 608');c.tell('Same truck, same customer, two cards.');await c.wait(3600)},
  why:'<p>Anyone paid to work on the refrigerant side of a vehicle air conditioner needs the certification and approved equipment. <b>Trade counts as pay.</b></p>'}
 ]});
})();
