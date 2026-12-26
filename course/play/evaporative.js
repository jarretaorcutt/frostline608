// needs: evap flow fire gear/outdoor gear/indoor gear/wet gear/evaporative place
/* A desert house with an evaporative cooler on its wall, and beside it a small absorption chiller cut open. The written version is in src/course/part6.html. The readings come from rig/evap.js. */
(function(){
// The thermometer board hangs in front of the pad, so it only shows in the steps that use it.
const BOARD=['thermoBoard','dryThermo','wetThermo'],n0=v=>Math.round(v),gone={hide:['coolerPanel',...BOARD],show:[]},on={hide:BOARD,show:['coolerPanel']},gauged={hide:['coolerPanel'],show:BOARD},pct=v=>Math.round(v*100)+'%';
/** Put both machines back to a known state before a step. */
const tidy=(c,v,alone)=>{const s=c.sys;s.house(!alone);s.leaky(0,0);s.model.w.days=0;s.set({db:105,wb:68,eff:.8,mode:'direct',pump:true,wet:1,fan:true,windows:1,bleed:true,scale:0,full:1,supply:1,pulled:0,heat:1,solution:true,...v},0)};
const COOLER={at:[-3.2,4.1,.2],yaw:-26,pitch:8,dist:11.5},HOUSE={at:[1.4,4.3,-1],yaw:-7,pitch:8,dist:29},ABS={at:[22.8,5.4,0],yaw:-12,pitch:6,dist:20};
Rig.lesson({
 slug:'evaporative',title:'Evaporative and absorption cooling',
 view:HOUSE,
 build(c){c.sys=Rig.Gear.evaporative();c.rig.add(c.sys.group);c.sys.attach(c.rig);Rig.place(c.rig,'desert')},
 reads:{
  db:['Outdoor air','db',0,'°F','high'],wb:['Outdoor wet bulb','wb',0,'°F',''],rh:['Outdoor humidity','rh',0,'%',''],out:['Air from the cooler','out',0,'°F','low'],outRh:['Humidity of that air','rhOut',0,'%',''],
  room:['Room','room',0,'°F',''],flow:['Air moving through',(c,n)=>n&&Math.round(n.flow/50)*50,0,'cu ft/min',''],reach:['Pad effectiveness','reach',0,'%',''],gph:['Evaporates','gph',1,'gal/hour',''],bled:['Drained on purpose','bled',1,'gal/hour',''],
  gen:['Generator','genAt',0,'°F','high'],cold:['Water to the building','cold',0,'°F','low'],back:['Water coming back','coldBack',0,'°F',''],mm:['Pressure left inside','mmHg',0,'mm Hg',(c,n)=>n.mmHg>10?'bad':'good']},
 done:'You cooled a house with a wet pad, and a building with a flame.',
 end:'<p>Evaporating water takes heat from the air, down toward the wet bulb and never below it. Dry air makes these coolers strong and damp air makes them weak. Let air out, let some water drain, and keep it clean. An absorption chiller boils water in a vacuum, so the leak to fear is air getting in.</p>',
 stops:[
 {title:'Cold air from a wet pad',say:'<p>This desert house is cooled with water. A fan pulls hot outdoor air through a soaked pad and blows it indoors. There is no compressor and no refrigerant. Many people call it a <b>swamp cooler</b>.</p>',
  scene:{...on,air:false,xray:false,open:false,read:[],only:null},view:{...HOUSE,yaw:-24},start(c){tidy(c)},
  pick:{ask:'Tap the part that does the cooling.',want:'coolerPad',hint:'What does the hot air pass through first? Look at the open left side of the metal box.',hints:{coolerCabinet:'The box holds everything. Look at its open left side.',coolerPanel:'That is the door. Look at the open left side of the box.',coolerGrille:'Cool air comes out here. Where did it get cool?',coolerDuct:'Cool air passes through here. Where did it get cool?',coolerStand:'That only holds it up.'},list:['coolerPad','coolerCabinet','coolerPanel','coolerGrille']},
  async play(c){c.scene({...gone,air:true,read:['db','out']});await c.fly(COOLER);c.tell('105°F air goes in. 75°F air comes out.');await c.wait(4600)},
  why:'<p>Water needs heat to evaporate, and it takes that heat from the air. The air leaves cooler and damper. This is <b>evaporative cooling</b>. Sweat and a breeze cool you the same way.</p>'},

 {title:'The coldest it can get',say:'<p>A tech hung two thermometers in the air going into the cooler. One is plain. The other wears a wet sock, so evaporating water cools it, the same way the pad cools the air.</p>',
  scene:{...gauged,air:false,read:['db']},view:{at:[-4.8,4.3,-.5],yaw:-66,pitch:4,dist:6.4},start(c){tidy(c)},
  pick:{ask:'Tap the one that shows the coldest this cooler could ever make the air.',want:'wetThermo',hint:'Evaporation does the cooling. Which one has water on it?',hints:{dryThermo:'That is the hot air going in. Evaporating water can take it lower.',thermoBoard:'That is only the board. Pick one of the two thermometers.'},list:['wetThermo','dryThermo','thermoBoard']},
  async play(c){c.scene({read:['db','wb'],tags:{dryThermo:'Dry bulb 105',wetThermo:'Wet bulb 68'}});c.tell('The gap between them is 37 degrees. This pad covers 80% of it.');await c.wait(3400);c.scene({read:['db','wb','out']});c.tell('105 − 0.80 × 37 = 75°F');await c.wait(3600)},
  why:'<p><b>Air out = dry bulb − effectiveness × (dry bulb − wet bulb).</b> Effectiveness is how much of the gap a pad covers. No pad covers all of it, so the air never gets below the wet bulb.</p>'},

 {title:'Around and around',say:'<p>The door is off so you can see in. Never run a real one that way. The same water goes around in here all day, and fresh water joins it to replace what evaporates.</p>',
  scene:{...gone,air:false,read:[],tags:{dryThermo:null,wetThermo:null}},view:{at:[-2.9,4.1,.4],yaw:-27,pitch:9,dist:10},start(c){tidy(c)},
  order:{ask:'Tap the water’s path, from where it comes in to where it meets the air.',want:['coolerFloat','coolerSump','coolerPump','waterHeader','coolerPad'],list:['coolerFloat','coolerSump','coolerPump','waterHeader','coolerPad','coolerBlower'],hint:'In at the float, down to the pan, then up to the top of the pad.',
   hints:{waterSupply:'House water arrives here. Tap the valve that opens by itself when the pan runs low.',riserTube:'Water does climb this tube. Tap the part at each end of it.',coolerDrain:'That is for emptying the pan.',bleedValve:'That lets water out. We will get to it.',bleedKnob:'That lets water out. We will get to it.',coolerBlower:'That moves air, not water.',coolerWheel:'That moves air, not water.'},
   on(name,c){if(name==='coolerFloat')c.sys.set({full:.45},1100).then(()=>c.sys.set({full:1},2600));c.tell({coolerFloat:'The orange float sinks, and house water comes in.',coolerSump:'Water collects in the pan.',coolerPump:'The pump lifts it to the top.',waterHeader:'A pipe full of holes wets the pad.',coolerPad:'What does not evaporate drips back to the pan.'}[name])}},
  async play(c){c.scene({air:true,read:['gph']});await c.wait(4200)},
  why:'<p>The <b>float valve</b> works like the one in a toilet tank. It keeps the pan full without anyone watching. If the pan runs dry, the pad dries out and the cooler blows hot air. So a stuck float feels like a broken cooler.</p>'},

 {title:'Start it up right',say:'<p>The cooler has been off all day. The house is shut tight and the pad is bone dry.</p>',
  scene:{...gone,air:false,read:[]},view:{at:[2.9,4.3,-1],yaw:4,pitch:8,dist:25},start(c){tidy(c,{db:95,wb:65,pump:false,fan:false,windows:0})},
  order:{ask:'Tap three things in the order you would start them.',want:['evSash','coolerPump','coolerBlower'],list:['evSash','coolerPump','coolerBlower','evLamp'],hint:'Give the air a way out. Then wet the pad. Then move the air.',
   hints:{coolerPump:'Soon. First give the air a way out of the house.',coolerBlower:'Not yet. With the house shut and the pad dry, this only blows hot air.',coolerWheel:'Not yet. With the house shut and the pad dry, this only blows hot air.',evLamp:'A lamp only adds heat.',coolerSwitch:'The switches run the pump and the fan. Tap the machine itself.'},
   on(name,c){if(name==='evSash'){c.sys.set({windows:1},900);c.tell('Window open. Now air can leave.')}if(name==='coolerPump'){c.sys.set({pump:true},2600);c.tell('Give the pump a few minutes. The pad turns dark as it soaks.')}if(name==='coolerBlower'){c.sys.set({fan:true},900);c.scene({air:true});c.tell('Now the fan.')}}},
  async play(c){c.scene({air:true,read:['db','out','room']});await c.set({windows:1,pump:true,fan:true},700);await c.wait(900);c.tell('Cool air comes in through the wall and pushes the hot air out of the window.');await c.wait(4400)},
  why:'<p>Run the pump for a few minutes before you start the fan. Start the fan on a dry pad and the first thing people feel is a blast of hot air.</p>'},

 {title:'Who shut the window?',say:c=>`<p>A guest shut the window to keep the cool air in, the way you would with an air conditioner. The cooler is still running, but the room is now ${n0(c.sys.now.room)}°F.</p>`,
  scene:{...gone,air:true,read:['flow','room']},view:{at:[5.6,4.4,-2.4],yaw:3,pitch:7,dist:19},start(c){tidy(c,{windows:0})},
  slide:{ask:'Open the window until the room is below 80°F.',label:'Window',min:0,max:1,step:.05,from:0,best:1,show:v=>pct(v)+' open',key:'windows',goal:(v,n)=>n.room<79.5||'Watch the room. Let more air out.'},
  async play(c){c.set({windows:1},400);c.tell('Dry air in, damp air out, all day long.');await c.wait(4200)},
  why:'<p>This cooler keeps pushing in new air. Shut the house and that air has nowhere to go, so the fan pushes against a full room. An air conditioner cools the same air again and again, so there you do close the windows.</p>'},

 {title:'A storm moves in',say:'<p>It is 105°F again, but a storm is on the way and the air is getting damp. Damp air takes up less water, so less heat goes with it.</p>',
  scene:{...gauged,air:true,read:['db','rh','out']},view:{at:[-4,4.2,0],yaw:-54,pitch:6,dist:11.5},start(c){tidy(c)},
  slide:{ask:'Raise the wet bulb until the cooler cannot get its air below 80°F.',label:'Outdoor wet bulb',min:68,max:82,step:1,from:68,best:76,unit:'°F',digits:0,key:'wb',goal:(v,n)=>n.out>=79.9||'The air is still below 80. Let the storm get closer.'},
  async play(c){await c.set({wb:76},500);c.tell('At a 76°F wet bulb: 105 − 0.80 × 29 = 82°F.');await c.wait(3800);await c.set({db:90,rh:75},1500);c.tell(`Now a sticky day on the Gulf Coast, 90°F. The cooler takes off ${n0(c.sys.now.drop)} degrees and adds more damp.`);await c.wait(4600)},
  why:'<p>The customer says it quit working. <b>Nothing broke. The air outside changed.</b> These coolers belong in dry country. With no compressor to run, they need much less electricity than a regular air conditioner. They cannot take moisture out of a house.</p>'},

 {title:'White crust',say:'<p>Only pure water evaporates. The minerals stay behind. This house has <b>hard water</b>, which carries a lot of minerals, and someone shut the small drain valve.</p>',
  scene:{...gone,air:true,read:['reach','out']},view:{at:[-3.8,4.1,.2],yaw:-40,pitch:8,dist:10.5},start(c){tidy(c,{bleed:false})},
  slide:{ask:'Let the weeks go by until the pad’s effectiveness drops below 50%.',label:'Time with the drain valve shut',min:0,max:8,step:1,from:0,best:6,unit:'weeks',digits:0,on(v,c){c.sys.set({scale:v*.125},220)},goal:(v,n)=>n.reach<49.5||'Watch the pad turn white. Keep going.'},
  async play(c){c.set({scale:Math.max(.68,c.sys.now.scale)},400);c.tell('The crust blocks the air and keeps the pad from getting wet.');await c.wait(4400)},
  why:'<p>A clean, thick pad can reach 90% or more. A worn, dry or crusted one may not reach 50%. How fast this happens depends on the water. All the customer notices is that the air is not cold any more.</p>'},

 {title:'Let some water go',say:'<p>The blue handle is the <b>bleed valve</b>. It lets a little of the pump’s water run off to the garden all the time, and minerals leave with it.</p>',
  scene:{...gone,air:false,read:['gph','bled']},view:{at:[-4.7,2.5,1.5],yaw:-13,pitch:9,dist:10.4},start(c){tidy(c,{bleed:0,scale:.7})},
  turn:{ask:'Turn the blue handle until water runs steadily out of the hose.',part:'bleedKnob',label:'Bleed valve',axis:'y',min:0,max:1,step:.02,turns:.25,back:true,from:0,best:1,show:v=>v<.03?'shut':pct(v)+' open',key:'bleed',goal:v=>v>=.6||'Only a trickle. Open it more.'},
  async play(c){c.sys.set({bleed:1},200);await c.wait(2200);c.tell('That stops new crust. Lock out the power, then wash off the old crust or replace the pad.');await c.set({scale:0},2800);c.scene({air:true,read:['reach','out']});await c.wait(2600)},
  why:'<p>Open it only as far as your water needs, so you do not waste any. Warm, dirty water also grows bacteria, such as <b>Legionella</b>. Clean the pan and the pad through the season, and do not let water sit in a cooler that is off.</p>'},

 {title:'Cool without the damp',say:'<p>Now the pad is gone and thin plates sit in its place. House air runs along the dry side of each plate. Water and a second stream of outdoor air run along the wet side.</p>',
  scene:{...gone,air:true,read:['db']},view:{at:[-3.9,4.5,.2],yaw:-34,pitch:9,dist:11},start(c){tidy(c,{mode:'indirect'})},
  ask:{q:'What happens to the house air as it passes the plates?',a:['It gets cooler and damper','It gets cooler but no damper','It gets damper but no cooler'],c:1,why:['Water stays on the other side of the metal. Can it get into this air?','','The plates are cold, so heat leaves the air. The water stays on the other side.']},
  async play(c){c.scene({read:['out','outRh']});c.tell(`${n0(c.sys.now.out)}°F and still dry.`);await c.wait(3600);await c.set({mode:'direct'},300);c.tell(`With the wet pad back: ${n0(c.sys.now.out)}°F, but damp.`);await c.wait(3600);await c.set({mode:'indirect'},300)},
  why:'<p>The wet pad is <b>direct</b> cooling. The plates are <b>indirect</b> cooling. Indirect cools less, but adds no water to the house. The damp air from the wet side goes back outdoors through the cap on top.</p>'},

 {title:'Put it away for winter',say:'<p>Summer is over and the first freeze is on its way. The cooler is still running, and gallons of water sit in the pan.</p>',
  scene:{...gone,air:false,read:[]},view:{at:[-.7,3.8,-.6],yaw:3,pitch:9,dist:14.5},start(c){tidy(c,{db:66,wb:52})},
  order:{ask:'Tap what you would take care of first, second, third and last.',want:['coolerSwitch','waterSupply','coolerDrain','coolerPad'],list:['coolerSwitch','waterSupply','coolerDrain','coolerPad','evLamp'],hint:'Make it safe. Stop the water. Empty it. Then clean it.',
   hints:{waterSupply:'Soon. First make sure the fan cannot start while your hands are in there.',coolerDrain:'If the water is still on, the float fills the pan right back up.',coolerPad:'Clean it last, when the power is off and the pan is empty.',coolerFloat:'Close to it. Where do you shut off the water that feeds the float?',coolerPump:'It stops when the power is off. Where is the switch?',coolerBlower:'It stops when the power is off. Where is the switch?'},
   on(name,c){if(name==='coolerSwitch'){c.sys.set({fan:false,pump:false},900);c.tell('Off at the switch. Then lock out the breaker and prove the power dead.')}if(name==='waterSupply'){c.sys.set({supply:0},700);c.tell('A quarter turn. The red handle lies across the pipe now, so the house water is shut off.')}if(name==='coolerDrain'){c.sys.set({pulled:1},600).then(()=>c.sys.set({full:0},2200));c.tell('Pull the tube, and the pan empties.')}if(name==='coolerPad')c.tell('Wash the pad and the pan, and let them dry.')}},
  async play(c){await c.set({fan:false,pump:false,full:0,supply:0,pulled:1},300);c.tell('Drain the supply pipe too. Water left inside freezes, swells and splits it.');await c.wait(4400)},
  why:'<p>This order keeps your hands safe and your shoes dry. In spring you go the other way: water on, check the float, open the window, pump, then fan.</p>'},

 {title:'Cold water from a flame',say:'<p>Here is another machine that cools with water and has no compressor. It makes cold water for a whole building, and it runs on heat. It is called an <b>absorption chiller</b>.</p>',
  scene:{...on,air:false,xray:true,read:[]},view:ABS,start(c){tidy(c,{},1)},
  pick:{ask:'Tap the part where the heat goes in.',want:['absGenerator','absHeat'],hint:'Look in the upper barrel, on the right, for tubes in boiling gold liquid.',hints:{absPump:'That small motor is the only push in the machine. Where is it hot?',absEvaporator:'This is the cold corner. Look for the hot one.',absAbsorber:'Close. Same gold liquid, but the wrong barrel.',absCondenser:'Heat leaves here. Look on the other side of this barrel.',absUpper:'Right barrel. Tap the tubes inside it.',absLower:'Wrong barrel. Look at the one above.',absExchanger:'This passes heat from one stream to another. Where does the heat first come in?',absBoiler:'The flame is here. Follow the red pipes. Where does its heat go into the machine?'},list:['absGenerator','absCondenser','absEvaporator','absPump']},
  async play(c){await c.fly({at:[22.4,8.2,0],yaw:-6,pitch:4,dist:9.5});c.tell('Gas, steam or waste heat from a factory. It boils plain water out of salt water.');await c.wait(4600)},
  why:'<p>A regular chiller squeezes vapor with a big motor. This one uses a salt, <b>lithium bromide</b>, that soaks vapor up. A small pump moves the liquid, and heat drives the vapor back out. Pumping a liquid takes far less power than squeezing a vapor.</p>'},

 {title:'Follow one drop',say:'<p>Both barrels hold a deep vacuum. The blue liquid is plain water, and it is the refrigerant. The gold liquid is the salt water, always thirsty for vapor.</p>',
  scene:{...on,air:false,xray:true,read:[]},view:{...ABS,at:[22.3,5.4,0],yaw:-6,dist:17.5},start(c){tidy(c,{},1)},
  order:{ask:'Follow a drop of water all the way around. Start where it boils cold.',want:['absEvaporator','absAbsorber','absPump','absGenerator','absCondenser'],list:['absEvaporator','absAbsorber','absPump','absGenerator','absCondenser','absGauge'],hint:'Lower left, lower right, the pump, then upper right and upper left.',
   hints:{absLower:'Right barrel. Tap the tubes inside it.',absUpper:'Right barrel. Tap the tubes inside it.',absExchanger:'The liquid passes through here, but tap the next big stop.',absWeak:'That is the pipe between two stops. What is at the end of it?',absStrong:'That is the salt going back without the drop.',absWater:'That is the way back down. Which part does it leave?'},
   on(name,c){c.tell({absEvaporator:'It boils at about 40°F and chills the building’s water.',absAbsorber:'Salt water soaks up the vapor.',absPump:'A small pump lifts the liquid to the top barrel.',absGenerator:'Heat boils the drop back out of the salt.',absCondenser:'Tower water turns it back to liquid, and down it goes again.'}[name])}},
  async play(c){await c.wait(3800)},
  why:'<p>Water boils cold when the pressure is low enough. The salt keeps grabbing the vapor, and that is what holds the pressure down. The absorber, pump and generator together do the job a compressor does.</p>'},

 {title:'Turn up the heat',say:'<p>The burner is off. The pumps are running, but the building’s water leaves as warm as it came back.</p>',
  scene:{...on,air:false,xray:true,read:['gen','back','cold']},view:{...ABS,yaw:-14},start(c){tidy(c,{heat:0},1)},
  slide:{ask:'Turn up the heat until the building gets 44°F water.',label:'Heat going in',min:0,max:1,step:.05,from:0,best:1,show:pct,key:'heat',goal:(v,n)=>n.cold<44.6||'Colder, but not there yet. More heat.'},
  async play(c){c.set({heat:1},400);c.tell('More heat drives out more vapor, and more vapor carries off more of the building’s heat.');await c.wait(4400)},
  why:'<p>The refrigerant is water, so this kind has to stay above 32°F. Ammonia and water machines go below freezing. <b>Ammonia</b> is toxic and burns the eyes and lungs, so leaks need trained people with breathing protection.</p>'},

 {title:'The leak you cannot hear',say:c=>`<p>Months later. Full heat, both pumps running, clean tower water. But the building’s water leaves at ${n0(c.sys.now.cold)}°F instead of 44, and it gets a little worse every week.</p>`,
  scene:{...on,air:false,xray:true,read:['gen','cold']},view:{...ABS,at:[22,5.4,.2],yaw:-14,dist:15.5},start(c){tidy(c,{leak:1},1)},
  pick:{ask:'Tap the part that would have warned you.',want:'absGauge',hint:'This machine only works in a deep vacuum. What shows you the vacuum?',hints:{absPump:'It runs fine. The trouble is not a moving part.',absGenerator:'It is as hot as ever.',absHeat:'It is as hot as ever.',absEvaporator:'This is where you feel the trouble. What would have shown you the cause?',absAbsorber:'It cannot keep up. What would have shown you why?',absCooling:'The tower water is clean and cool.'},list:['absGauge','absPump','absGenerator','absEvaporator']},
  async play(c){c.scene({read:['mm','cold']});await c.fly({at:[20.3,5.6,1.2],yaw:-12,pitch:4,dist:7});c.sys.leaky(1);c.tell('A bad seal lets air in. You will not hear it, because it leaks inward.');await c.wait(3800);c.tell('Air takes up room and holds the pressure up, so water no longer boils cold enough.');await c.wait(3800);await c.sys.leaky(0,2200);c.tell('Fix the leak, pump the vacuum back down, and the cold comes back.');await c.wait(3000)},
  why:'<p>Air does two kinds of harm. It spoils the vacuum, and it lets the salt solution <b>corrode the steel</b> from the inside. Write down the vacuum on every visit. A slow change is the first sign you get.</p>'}
 ]});
})();
