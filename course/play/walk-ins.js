// needs: walkin flow gear/outdoor gear/indoor gear/wet gear/walkin place
/* A walk-in box, first as a cooler and then as a freezer. The written version is in src/course/part6.html. The readings come from rig/walkin.js. */
(function(){
// Every step says which walls are out of the way, so going back never leaves one missing.
// What is fastened to a wall goes with it. A cooler has no heaters, so they come with the freezer in step 7.
const WALLS=['boxRight','buildingWall','kitchenWall','defrostClock','pipeSleeves','valveWire'],LINES=['coldSuction','coldLiquid','solenoid','drainLine','drainTrap'],HEAT=['defrostHeat','drainHeat'],ALL=[...WALLS,...LINES,...HEAT,'cuHood','boxFront','boxDoor','boxBack','shelves','roomStat'],but=(...out)=>({hide:out,show:ALL.filter(p=>!out.includes(p))});
const whole=but(...HEAT),clear=but(...WALLS,'roomStat'),coil=but(...WALLS,...LINES,'roomStat','drainHeat'),cooler=but(...WALLS,...LINES,'roomStat',...HEAT);
/** Put the box back to a known state before a step. */
const tidy=(c,food,v)=>{const s=c.sys;s.door(0,0);s.plug(0,0);s.wilt(0);s.beads(false);s.stock(food);s.doorHeat(food==='frozen'?1:0);c.rig.show(['boxClosed','kitchenSide'],false);if(c.data.cable)c.data.cable.visible=false;s.set({gap:10,defrost:true,on:true,phase:'cool',...v},0)};
const frozen=(c,v)=>tidy(c,'frozen',{set:0,frost:.6,...v});
Rig.lesson({
 slug:'walk-ins',title:'Refrigerators, freezers and walk-ins',
 view:{at:[-.3,3.4,0],yaw:-12,pitch:10,dist:23},
 build(c){c.sys=Rig.Gear.walkin({state:{set:36}});c.rig.add(c.sys.group);c.sys.attach(c.rig);c.data.day=120000;Rig.place(c.rig,'kitchen')},
 reads:{
  box:['Box air','box',0,'°F',''],coil:['Coil','coil',0,'°F','low'],rh:['Humidity in the box','rh',0,'%',''],press:['Suction pressure','suction',0,'psig','low'],
  frost:['Frost on the coil','frost',0,'lb','low'],air:['Air through the coil',(c,n)=>n&&n.clear*100,0,'%',''],food:['Food','product',0,'°F',''],
  hours:['Time to defrost',c=>24-(c.data.hours||24),0,'hours a day',''],size:['Compressor needed',c=>(Math.round(c.data.day/(c.data.hours||24)/50)*50).toLocaleString('en-US'),0,'Btu/h',''],how:['Defrosts with',c=>c.sys.now.needs==='heat'?'heat':'box air',0,'','']},
 done:'You ran a walk-in through its whole day.',
 end:'<p>Count a whole day of heat, and fit it into the hours left after defrost. The gap between box and coil sets the humidity. Under 35°F, frost needs heat, and the fans wait until the coil is freezing again. If a system with 15 pounds or more really is low, the federal leak rule may apply before you add any.</p>',
 stops:[
 {title:'A box that cannot take a night off',say:'<p>This is a walk-in cooler with its front cut away. It keeps lettuce at 36°F, day and night. Heat never stops getting in.</p>',
  scene:{...whole,set:{set:36},read:['box'],air:false,open:false,xray:false},start(c){tidy(c,'greens',{set:36})},
  ask:{q:'The walls are four inches of foam. Where does most of the heat come from on a busy day?',a:['Straight through the foam walls','The door, the food, and the people and lights inside','The compressor'],c:1,why:['Four inches of foam stops most of that. What happens forty times on a busy day?','','The compressor is outdoors, past the block wall. Its heat never enters the box.']},
  async play(c){await c.fly({at:[-5,3.7,2.6],yaw:21,pitch:8,dist:15});c.tell('Warm air rolls in at the top. Cold air falls out along the floor.');await c.sys.door(1);await c.wait(4400);await c.sys.door(0)},
  why:'<p>Every opening trades cold air for warm, damp air. New food arrives warm. People, lights and fans add more. That is why a walk-in load is added up for a <b>whole day</b>, not by the hour.</p>'},

 {title:'Leave time to defrost',say:'<p>All that adds up to 120,000 Btu a day. A compressor that ran all 24 hours could be small. But the coil needs time every day to shed its frost.</p>',
  scene:{...but('cuHood',...HEAT),read:['size','hours']},start(c){tidy(c,'greens',{set:36});c.data.hours=24},view:{part:['cuCompressor','cuShroud','receiver'],yaw:9,pitch:15,fill:1},
  slide:{ask:'Cut the running time until the coil gets 8 hours a day to defrost.',label:'Compressor runs',min:12,max:24,step:1,from:24,best:16,unit:'hours a day',digits:0,on(v,c){c.data.hours=v},goal:v=>v===16||(v>16?`That leaves only ${24-v} hours to defrost.`:`That leaves ${24-v} hours. It needs 8.`)},
  async play(c){c.data.hours=16;c.sys.set({},0);c.scene({tags:{cuCompressor:'7,500 Btu an hour'}});c.tell('120,000 Btu ÷ 16 hours = 7,500 Btu an hour.');await c.wait(3800);c.scene({tags:{cuCompressor:null}})},
  why:'<p><b>Compressor size = Btu in a day ÷ hours it can run.</b> Fewer hours means a bigger compressor. Designers often plan on 16 hours for a cooler and 18 for a freezer. If you divide by 24, there is no time left for frost.</p>'},

 {title:'Find the cold part',say:'<p>Now look inside. Something in this box has to be colder than 36°F, or no heat would leave the air.</p>',
  scene:{...whole,open:true,read:['box'],tags:{cuCompressor:null}},start(c){tidy(c,'greens',{set:36})},view:{at:[-1.1,5.6,.2],yaw:-32,pitch:2,dist:7.6},
  pick:{ask:'Tap the part that takes the heat out of the air.',want:['coldCoil'],hint:'Look behind the fans, inside the housing that hangs from the ceiling.',hints:{evapFans:'The fans only push the air. Look behind them.',evapMotor:'The fans only push the air. Look behind them.',coilPan:'That pan catches water. Look just above it.',roomStat:'That only feels the temperature.'},list:['coldCoil','evapFans','coilPan','roomStat','boxLight']},
  async play(c){c.scene({tags:{coldCoil:'Evaporator coil'},read:['box','coil'],air:true});await c.fly({at:[-2.1,4.5,-.3],yaw:-14,pitch:5,dist:11});c.tell('Box air at 36 degrees crosses a 26 degree coil and comes out colder.');await c.wait(4200)},
  why:'<p>This is the <b>evaporator coil</b>. In a walk-in, the coil, fans and drain pan hang together as a <b>unit cooler</b>. This coil runs 10 degrees colder than the box. That gap is called the temperature difference, or <b>TD</b>.</p>'},

 {title:'The gap decides the humidity',say:'<p>A colder coil sounds better. But a very cold coil pulls more water out of the air, and dry air pulls water out of the food.</p>',
  scene:{...whole,read:['box','coil','rh'],tags:{coldCoil:null},air:false},start(c){tidy(c,'greens',{set:36})},view:{at:[-3,4.2,-1.8],yaw:14,pitch:4,dist:9.6},
  slide:{ask:'Widen the gap until humidity in the box drops to 60 percent.',label:'Gap, box to coil',min:8,max:22,step:1,from:10,best:19,unit:'°F',digits:0,key:'gap',on(v,c){c.sys.wilt(Math.max(0,Math.min(1,(v-11)/8.5)))},goal:(v,n)=>n.rh<=60||'Watch the humidity, and watch the lettuce.'},
  async play(c){c.tell('With a small gap the box stays damp, and the lettuce stays crisp.');c.sys.wilt(0,1400);await c.set({gap:10},1400);await c.wait(3200);c.tell('A wide gap, the same box temperature. Dry air takes the water out of the lettuce.');c.sys.wilt(1,1800);await c.set({gap:19},1800);await c.wait(2600)},
  why:'<p>Lettuce and flowers want a small gap. That takes a bigger coil, so it costs more up front. Bottled drinks do not care, so a large gap is fine for them. When greens wilt in a box at the right temperature, <b>measure the gap</b>.</p>'},

 {title:'What grows on a 26 degree coil',say:'<p>Here is the back of that coil, where air goes in. The fins sit at about 26°F, and there is water in the air that crosses them.</p>',
  scene:{...cooler,open:true,read:['coil','frost','air']},view:{part:'coldCoil',yaw:62,pitch:7,fill:1.3},start(c){tidy(c,'greens',{set:36,frost:.3})},
  ask:{q:'What happens to the water in the air?',a:['It runs off the fins as drops','It freezes on the fins','Nothing. The fans blow it past'],c:1,why:['It would on a coil above 32°F. This one is at 26.','','The fins are cold enough to pull water out of the air. Think of a cold can on a damp day, but colder.']},
  async play(c){c.tell('First it is just white edges.');await c.sys.set({frost:4},2600);c.tell('Then the gaps between the fins start to close.');await c.sys.set({frost:11},2800);await c.sys.set({frost:19},2600);await c.wait(1500)},
  why:'<p>Frost is <b>insulation</b>, and it blocks the air. It is not a fault by itself. A coil under 30°F will always make some. What matters is having a plan to get rid of it.</p>'},

 {title:'When box air stops working',say:'<p>In this cooler the plan is easy. The compressor stops, the fans keep running, and 36°F air melts the frost. That is <b>off-cycle defrost</b>. Now store something colder.</p>',
  scene:{...whole,read:['box','coil','how']},view:{at:[-2.3,4.3,-.4],yaw:-17,pitch:6,dist:10.5},start(c){tidy(c,'greens',{set:36,frost:4})},
  slide:{ask:'Turn the box down until its air is too cold to melt frost.',label:'Box setting',min:0,max:40,step:1,from:36,unit:'°F',digits:0,best:0,key:'set',on(v,c){c.sys.stock(v>=32?'greens':'frozen')},goal:v=>v<35||'Still warm enough. Keep going.'},
  async play(c){c.sys.stock('frozen');await c.set({set:0,frost:4},1600);c.tell('At 0 degrees, nothing in here will ever melt by itself.');await c.wait(3600)},
  why:'<p>In a box at <b>35°F or warmer</b>, the air can clear the coil. In a colder box, frost needs <b>heat</b>. So a freezer has something in its coil that a cooler does not. This box is now a freezer at 0°F.</p>'},

 {title:'Heaters in a freezer',say:'<p>It sounds wrong, but there are heaters in this freezer. They run for a short time, a few times a day.</p>',
  scene:{...coil,open:true,read:['coil','frost']},start(c){frozen(c,{frost:5})},view:{part:'coldCoil',yaw:48,pitch:9,fill:1.25},
  pick:{ask:'Tap the rods that melt the frost.',want:'defrostHeat',hint:'The ones you want are bare steel rods that run the length of the coil, across the fins.',hints:{coldCoil:'Those are the fins, and the frost is on them. Look for the rods lying across them.',coilPan:'That catches the water. The rods are just above it.',defrostStat:'That feels the coil. It tells the heat when to stop.'},list:['defrostHeat','coldCoil','coilPan','defrostStat','evapMotor']},
  async play(c){await c.sys.heat();c.tell('Compressor off, fans off, heaters on.');await c.sys.until(n=>n.coil>=31.9,2.4,1);c.tell('The coil sticks at 32 degrees while the frost melts.');await c.sys.until(n=>n.frost<=.05,2.2,1);c.tell('The last of it runs into the pan.');await c.wait(1200)},
  why:'<p>These are electric <b>defrost heaters</b>. Some systems send hot refrigerant gas through the coil instead. The coil stays at 32°F until the frost is gone, because the heat is busy melting ice. Then it climbs fast. That climb is the signal to stop.</p>'},

 {title:'Run a defrost yourself',say:'<p>A clock starts the defrost. A thermostat on the coil ends it, near 55°F. Four things happen in between, and the order matters.</p>',
  scene:{...clear,open:true,read:['coil','press','box']},start(c){frozen(c,{frost:5})},view:{at:[.35,6,.2],yaw:27,pitch:10,dist:7.4},
  order:{ask:'Tap each part when its turn comes. First stop the liquid. Then melt the frost. Then get cold vapor moving again. Air comes last.',want:['solenoid','defrostHeat','coldSuction','evapFans'],hint:'Stop the liquid, melt, pull vapor, then move air.',hints:{coldLiquid:'Right pipe. Tap the blue valve that shuts it.',evapMotor:'Tap the fan blades.',coldTxv:'That one meters the liquid. The valve that shuts it off is blue.'},list:['solenoid','defrostHeat','coldSuction','evapFans'],
   on(n,c){const s=c.sys;if(n==='solenoid'){c.tell('Valve shut. The low side empties and the compressor stops.');s.pumpdown(1600,'pump')}else if(n==='defrostHeat'){c.tell('Heat on. The frost turns to water.');s.heat(400).then(()=>s.until(r=>r.frost<=.05,6,1))}else if(n==='coldSuction'){c.tell('Heat off. The compressor pulls cold vapor again.');s.set({frost:0,phase:'drip',coil:50},700)}else{c.tell('');s.set({frost:0,phase:'cool'},900)}}},
  async play(c){c.sys.set({frost:0,phase:'cool',box:4,product:0},300);c.scene({read:['coil','box','food']});c.tell('The box warmed a few degrees. The food hardly noticed.');await c.wait(3600)},
  why:'<p>Valve shut, heat on, compressor back, fans last. If the thermostat on the coil ever fails, the clock ends the heat on time instead, so the box cannot cook.</p>'},

 {title:'Why the fans wait',say:'<p>Stop at the third part. The heat is off and the compressor is pumping again, but the fans sit still. The coil is wet, and it is on its way back below zero.</p>',
  scene:{...coil,open:true,read:['coil']},view:{at:[-.75,5.75,-.4],yaw:36,pitch:4,dist:4.6},start(c){frozen(c,{frost:0,phase:'drip',coil:50});c.sys.beads()},
  ask:{q:'What would go wrong if the fans came on right away?',a:['They would blow water onto the food, and it would freeze there','They would use too much power','The motors would burn out'],c:0,why:['','Two small motors use very little. What is still hanging on the fins?','The motors are fine. What is still hanging on the fins?']},
  async play(c){c.tell('The coil passes 32 degrees. The last drops freeze in place.');await c.sys.until(n=>n.fans,.8,1);c.tell('Now the fans can start. Nothing blows onto the food.');await c.wait(2800)},
  why:'<p>The thermostat on the coil holds the fans off until the coil is freezing again. If you find ice on the ceiling, or on the boxes in front of the fans, <b>check the fan delay</b>.</p>'},

 {title:'Get the water out',say:'<p>The frost is now a pan of water in a room at 0°F. It has to get outside before it freezes again. This heater cable has come off its pipe. Lock out the power and prove it dead before you touch it.</p>',
  scene:{...but(...WALLS,'roomStat','drainHeat'),open:true,read:['box']},view:{at:[.75,3.6,.6],yaw:15,pitch:7,dist:9.6},start(c){frozen(c,{frost:5,on:false});if(!c.data.cable){c.data.cable=Rig.Gear.heaterCable();c.rig.add(c.data.cable)}c.data.cable.position.set(-2.1,3.9,1.6);c.data.cable.visible=true},
  place:{ask:'Drag the heater cable to the pipe that needs it.',tool:c=>c.data.cable,home:[-2.1,3.9,1.6],grip:'Heater cable',spots:{inside:[.1,5.36,.92],trap:[2.3,1.15,.92],suction:[2.2,6.12,.63]},names:{inside:'Drain pipe, inside the box',trap:'Drain trap, in the warm kitchen',suction:'Suction line'},want:'inside',hints:{trap:'The trap sits out in the warm kitchen on purpose. It cannot freeze there.',suction:'That pipe carries cold refrigerant back to the compressor. Warming it makes the compressor work harder.'}},
  async play(c){c.data.cable.visible=false;c.sys.set({on:true},0);c.tell('First, what happens without it. The pipe plugs with ice.');await c.sys.plug(1,1400);await c.sys.heat(300);await c.sys.until(n=>n.frost<=.05,6,1);c.tell('The water has nowhere to go. It runs over and freezes on the floor.');await c.wait(3200);c.scene({show:['drainHeat']});c.tell('With the cable on and the power back, the drain runs clear.');await c.sys.plug(0,1500);await c.wait(1400)},
  why:'<p>A freezer drain is short and steep. It falls at least a quarter inch per foot, and some makers ask for 4 inches. The part inside has a <b>heater</b>. The <b>trap</b> stays outside where it is warm. Its plug of water keeps damp kitchen air from being pulled up the pipe.</p>'},

 {title:'The way out',say:'<p>You are inside the freezer and the door swings shut. There may be a padlock on the outside, and nobody knows you are in here.</p>',
  scene:{...but('boxBack','shelves','frozenFood','greens'),open:false,read:[]},view:{at:[-6.6,3.7,3.9],yaw:160,pitch:3,dist:5.4},start(c){frozen(c,{});c.rig.show(['frozenFood','greens'],false);c.rig.show(['boxClosed','kitchenSide'])},
  pick:{ask:'Tap the part that lets you out.',want:'doorRelease',hint:'The one you want is on the inside of the door, and it glows in the dark.',hints:{doorGasket:'That is the seal. It keeps damp air out.',boxDoor:'Right place. Now find the knob on it.',doorHeat:'That warms the frame so the door does not freeze shut.',boxFront:'That is the wall panel. The door is to the side.'},list:['doorRelease','boxDoor','doorGasket','doorHeat','boxLight']},
  async play(c){c.scene({tags:{doorRelease:'Push to open'}});await c.wait(500);await c.sys.door(1,1600);c.tell('The release should open it from inside, even with a padlock on the outside.');await c.wait(3400);c.tell('Test it before the door closes behind you. If it sticks, stay out and get it fixed.');await c.wait(3900);c.tell('Tell somebody before you go in, and carry a phone.');await c.wait(2600)},
  why:'<p>Try the release with the door open, every time, before you go in. Look at the door while you are there. A torn <b>gasket</b> lets in damp air all day, and that turns into frost. The <b>frame heater</b> keeps the door from freezing shut.</p>'},

 {title:'Pumping down',say:'<p>The box has reached 0°F. The thermostat does not switch the compressor off. It shuts a valve, and the compressor stops itself a moment later.</p>',
  scene:{...clear,read:['press'],open:true,xray:true,tags:{doorRelease:null}},view:{at:[2.2,5.8,.4],yaw:10,pitch:6,dist:7.4},start(c){frozen(c,{box:1})},
  pick:{ask:'Tap the valve the thermostat closes.',want:'solenoid',hint:'The one you want is on the thin liquid line, just outside the box, with an electric coil on top.',hints:{coldTxv:'That one meters the liquid. It has no wires.',lowSwitch:'That comes last. Something has to happen before the pressure drops.',receiver:'That is the tank the liquid waits in.',coldLiquid:'Right pipe. Now tap the valve on it.',coldSuction:'That is the wide pipe going back. The valve is on the thin one.'},list:['solenoid','coldTxv','lowSwitch','receiver','cuCompressor']},
  async play(c){c.tell('Valve shut. The compressor keeps pulling, and the low side empties into the tank outside.');const p=c.sys.pumpdown(5200);await c.fly({at:[6.5,2.4,.5],yaw:-6,pitch:12,dist:7.6},1800);c.scene({tags:{lowSwitch:'Low-pressure switch'}});await p;c.tell('The pressure falls to the switch setting, and the switch stops the compressor.');await c.wait(3600);c.scene({tags:{lowSwitch:null}})},
  why:'<p>This is a <b>pump-down</b>. No liquid is left in the cold coil to drift back into the compressor while it rests. When the box warms up, the valve opens, the pressure rises, and the same switch starts the compressor.</p>'},

 {title:'The freezer is warming up',say:'<p>Now something is wrong. The fans run and the compressor never rests, but nothing has defrosted this coil since midnight. Let time go by.</p>',
  scene:{...coil,xray:false,open:true,only:null,tags:{lowSwitch:null},read:['box','press','air','frost']},view:{part:'coldCoil',yaw:58,pitch:7,fill:1.25},start(c){frozen(c,{defrost:false,frost:.5})},
  slide:{ask:'Let the hours pass until the box is above 10°F.',label:'Hours with no defrost',min:0,max:44,step:1,from:0,best:37,unit:'hours',digits:0,on(v,c){const m=c.sys.model;m.set({set:0,frost:.5,defrost:false,phase:'cool'});m.step(Math.max(.01,v));c.sys.set({box:m.w.box,product:m.w.product,frost:m.w.frost},140)},goal:(v,n)=>n.box>10||'Watch the pressure and the air as the ice builds.'},
  async play(c){if(c.now().box<10){const m=c.sys.model;m.set({set:0,frost:.5,defrost:false,phase:'cool'});m.step(37);c.sys.set({box:m.w.box,product:m.w.product,frost:m.w.frost},600)}c.tell('Low suction pressure and a warm box. It looks just like low refrigerant.');await c.wait(4400)},
  why:'<p>Ice blocks the air, so the coil picks up less heat and suction pressure drops. That can fool you into adding refrigerant. <b>Look at the coil before you reach for the cylinder.</b> And ask how long the food has been warm. That is a safety problem even after the machine is fixed.</p>'},

 {title:'Find out why',say:'<p>Three things can stop a defrost: the heaters, the thermostat on the coil, or the clock. The first two test good. The clock has live wires in it. Lock out the power and prove it dead before you put a hand in.</p>',
  scene:{...but('boxRight','buildingWall','pipeSleeves','valveWire','roomStat',...LINES,'drainHeat'),open:true,read:['coil','frost']},view:{part:'clockDial',yaw:-9,pitch:4,fill:.8},start(c){frozen(c,{defrost:false,frost:24,box:11,product:8,on:false});c.sys.dial=1;c.sys.set({},0)},
  turn:{ask:'Turn the dial by hand until the next red pin is under the pointer.',part:'clockDial',label:'Clock dial',axis:'z',min:0,max:12,step:.1,turns:.5,back:true,from:0,best:5,unit:'hours on',digits:1,goal:v=>Math.abs(v-5)<.35||(v<5?'A little further.':'You went past it. Bring the pin back under the pointer.')},
  async play(c){c.tell('Hands out, clock closed, power back on.');await c.wait(2200);c.sys.set({on:true},300);c.tell('Click. The defrost starts at once.');await c.sys.heat(600);await c.wait(1200);await c.fly({part:'coldCoil',yaw:44,pitch:9,fill:1.1});await c.sys.until(n=>n.phase!=='heat',9,1.2);c.tell('There is so much ice that it takes more than one defrost to clear it.');await c.wait(3000)},
  why:'<p>It ran as soon as the power came back, so the heaters, the thermostat and the wires all work. The clock’s motor quit. The dial had been stuck in one place the whole time. Lock out the power again and replace the clock. Then come back and make sure the next defrost starts by itself.</p>'}
 ]});
})();
