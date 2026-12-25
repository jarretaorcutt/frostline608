// needs: cycle flow gear/outdoor gear/indoor gear/tools gear/split place
/* The refrigeration cycle, on the machine. The written version is in src/course/part1.html. */
(()=>{
/** Every number a student reads comes from the running system, so the words and the gauges always agree. */
const n=(c,k)=>Math.round(c.now()[k]);
Rig.lesson({
 slug:'cycle',title:'The refrigeration cycle',
 view:{at:[-.75,2.3,0],yaw:-16,pitch:11,dist:16.5},
 build(c){c.sys=Rig.Gear.split();c.rig.add(c.sys.group);c.sys.attach(c.rig);Rig.place(c.rig,'yard')},
 done:'You traced the whole loop.',
 end:'<p>One loop, four components, two pressures. The compressor and the metering device set the pressures. The pressures decide where the refrigerant boils and where it turns back to liquid. The two coils move the heat.</p>',
 stops:[
 {title:'A machine that moves heat',say:'<p>This is a home cooling system. The outdoor unit is on the left. On the right, inside the house, is the air handler. Two copper lines run through the wall and join them.</p>',
  scene:{set:{outdoor:95,indoor:75,wet:63}},
  ask:{q:'The house is 75°F and it is 95°F outside. When this runs, where does the heat in the house go?',a:['The cold coil destroys it','Outside, through the unit on the left','It stays in the refrigerant'],c:1,why:['Heat cannot be destroyed. It can only be moved. So where is it moved to?','','The refrigerant only carries it. It has to drop the heat off somewhere, every trip around.']},
  async play(c){c.scene({air:true});await c.fly({at:[3,2.6,0],yaw:-20,pitch:8,dist:9});c.tell('Warm room air goes in at the bottom. Cool air comes out at the top.');await c.wait(3600);await c.fly({at:[-4.4,2.7,0],yaw:-24,pitch:10,dist:10});c.tell('The heat it lost is blowing out of the top of this unit.');await c.wait(3400)},
  why:'<p>Nothing in here makes cold. It picks heat up in one place and drops it in another. The air leaving the outdoor unit is hotter than the air going in. Most of that extra heat came from the house. The rest comes from the power the compressor uses.</p>'},

 {title:'Find the pump',say:'<p>Now the covers are glass, and you can see refrigerant moving in the pipes. <b>Red is hot, amber is warm, blue is cold.</b> One part drives the whole loop.</p>',
  scene:{open:true,xray:true,air:false},view:{at:[-4.55,1.75,0],yaw:-26,pitch:14,dist:7.4},
  pick:{ask:'Tap the compressor.',want:'compressor',hint:'Look low and in the middle of the outdoor unit, for a black steel can.',hints:{fanMotor:'That is the fan motor. It only moves air.',coil:'That is the condenser coil, wrapped around the outside.'},list:['compressor','coil','txv','evaporator','fanMotor']},
  async play(c){c.scene({only:['suctionBack','discharge'],tags:{compressor:'Compressor'},read:['suction','head']});await c.fly({part:'compressor',yaw:20,pitch:10,fill:.5});c.tell(`Cool vapor comes in at ${n(c,'suction')} psig. It leaves at ${n(c,'head')}.`);await c.wait(3400)},
  why:'<p>It takes in cool vapor at low pressure and pushes it out hot, at high pressure. Watch the two gauges. Everything between them happens in this can.</p>'},

 {title:'The hottest pipe',say:c=>`<p>This is the <b>discharge line</b>. Right now it is about ${Math.round(c.now().discharge)}°F, far hotter than the air outside. It can burn your skin, so do not touch it.</p>`,
  scene:{only:['discharge','alone'],tags:{dischargeLine:'Discharge line',compressor:null},hide:['fan','fanMotor','top','coil'],read:['head','discharge']},view:{at:[-4.35,2.2,.3],yaw:-20,pitch:20,dist:3.6},
  ask:{q:'What is inside this pipe?',a:['Hot liquid, at high pressure','Hot vapor, at high pressure','Hot vapor, at low pressure'],c:1,why:['A compressor can only pump vapor. Liquid would wreck it.','','It just left the compressor. What did the compressor do to the pressure?']},
  async play(c){c.scene({only:['discharge','condenser']});await c.fly({part:'coil',yaw:-38,pitch:16,fill:.8});c.tell('Follow it into the coil. Red vapor goes in at the top. Amber liquid comes out at the bottom.');await c.wait(4200)},
  why:'<p>It takes work to squeeze vapor, and that work goes into the vapor as heat. So its temperature shot up. Now it is hotter than the outdoor air. That is the point. Heat only flows from hot to cold.</p>'},

 {title:'A hotter day',say:'<p>This is the <b>condenser</b>. Outdoor air crosses the coil and takes the heat away. The vapor turns to liquid on the way down.</p><p>The refrigerant has to stay hotter than the air outside, or nothing leaves.</p>',
  scene:{air:'yard',only:['condenser'],tags:{coil:'Condenser',dischargeLine:null},show:['fan','fanMotor','top','coil'],read:['outdoor','cond','head']},view:{at:[-4.55,1.9,0],yaw:-34,pitch:15,dist:8.6},
  slide:{ask:'Make the day hotter until head pressure passes 450 psig.',label:'Outdoor air',min:75,max:115,from:95,unit:'°F',key:'outdoor',best:110,goal:(v,n)=>n.head>450||'Keep going, and watch the condensing temperature.'},
  async play(c){await c.wait(500);c.tell('The condensing temperature stays about 20 degrees above the air, so pressure had to climb.');await c.wait(4000);c.set({outdoor:95},1400);await c.wait(1400)},
  why:'<p>When the air got hotter, the refrigerant had to get hotter too, and for this refrigerant hotter means higher pressure. That is why a gauge reading means little until you know the outdoor temperature.</p>'},

 {title:'Two lines into the house',say:'<p>The condenser did its job. What leaves it is all <b>liquid</b>, warm to the touch, and still at high pressure.</p>',
  scene:{air:false,only:null,tags:{coil:null},read:['head','liquidT']},view:{at:[-1.4,1.3,.6],yaw:-6,pitch:15,dist:7.4},
  pick:{ask:'Tap the pipe that carries warm liquid into the house.',want:['lineLiquid','liquidLine','drier','liquidValve'],hint:'The one you want is the small one.',hints:{lineSuction:'That is the big line. It is cold, and it is coming back.',suctionValve:'That valve is on the big line, the one coming back.'},list:['lineLiquid','lineSuction','dischargeLine','drainPan']},
  async play(c){c.scene({only:['liquidOut','liquidLine','liquidIn'],tags:{lineLiquid:'Liquid line',drier:'Filter drier'}});await c.fly({part:['drier','txv'],yaw:-26,pitch:12,fill:.7});c.tell('Through the filter drier, and up to a valve.');await c.wait(3000)},
  why:'<p>The small line is the <b>liquid line</b>. Liquid takes up far less room than vapor, so its pipe can be small. The big insulated one is the vapor coming back.</p>'},

 {title:'The big drop',say:c=>`<p>This is the <b>metering device</b>, here a thermostatic expansion valve. High-pressure liquid is on one side. On the other side the pressure is only ${Math.round(c.now().suction)} psig.</p>`,
  scene:{only:['liquidIn','feeders'],tags:{txv:'Expansion valve',drier:null,lineLiquid:null},read:['head','suction','liquidT','evap']},view:{part:['txv','distributor'],yaw:-12,pitch:10,fill:.62},
  ask:{q:c=>`The liquid goes in at about ${n(c,'liquidT')}°F. How does it come out?`,a:c=>[`About ${n(c,'evap')}°F, part liquid and part vapor`,`About ${n(c,'liquidT')}°F, only slower`,'Hotter, because it squeezed through a small hole'],c:0,why:c=>['',`The pressure fell a long way. At the new pressure this refrigerant cannot stay a ${n(c,'liquidT')}°F liquid.`,'Squeezing would heat it. This is the reverse: the pressure is let go.']},
  async play(c){c.scene({only:['liquidIn','feeders','evaporator']});await c.fly({part:['txv','distributor','evaporator'],yaw:-20,pitch:10,fill:.84});c.tell('Some of it flashes to vapor in an instant. That chills all the rest.');await c.wait(4000)},
  why:c=>`<p>At ${n(c,'suction')} psig, R-410A boils at ${n(c,'evap')}°F. So part of the liquid boils at once, and the heat to do that comes out of the liquid itself. What is left is a cold mix, ready to pick up heat.</p>`},

 {title:'Where the cooling happens',say:'<p>The cold mix spreads out through the small tubes and into a coil. Room air is pulled across that coil.</p>',
  scene:{only:['feeders','evaporator','suctionOut'],air:'house',read:['indoor','evap','supply']},view:{at:[3,2.5,0],yaw:-24,pitch:10,dist:7.6},
  pick:{ask:'Tap the part where the refrigerant boils and soaks up heat.',want:'evaporator',hint:'The one you want is shaped like the letter A.',hints:{blower:'That only moves the air.',txv:'That sets the pressure. The heat comes in just after it.',filter:'That only cleans the air.'},list:['evaporator','blower','txv','filter','coil']},
  async play(c){c.scene({tags:{evaporator:'Evaporator'}});await c.fly({part:'evaporator',yaw:-30,pitch:10,fill:.7});c.tell('White bubbles are vapor. By the top of the coil there is no liquid left.');await c.wait(4000)},
  why:'<p>This is the <b>evaporator</b>. The refrigerant boils all the way through it and takes heat from the air. Cool air goes to the rooms.</p>'},

 {title:'Boiling cold',say:'<p>You usually think of boiling as hot. Here it happens in a pipe you could hold in your hand.</p>',
  scene:{only:['feeders','evaporator','suctionOut'],air:'house',tags:{evaporator:null},read:['indoor','evap','suction']},view:{part:'evaporator',yaw:-30,pitch:9,fill:.82},
  ask:{q:'Room air is only 75°F. How can it boil anything?',a:c=>['The blower heats the air first',`At this low pressure the refrigerant boils at ${n(c,'evap')}°F, so 75°F air is hot to it`,'The coil has an electric heater'],c:1,why:['The blower adds very little. Compare the two temperatures instead.','','There is no heater. Compare the two temperatures.']},
  async play(c){c.tell('Now the compressor pulls harder. Watch the boiling temperature follow the pressure.');await c.set({outdoor:70,wet:57},1600);await c.wait(2600);await c.set({outdoor:95,wet:63},1200)},
  why:'<p>Every pressure has its own boiling temperature. Lower the pressure and it boils colder. That one fact runs the whole system, and it is why techs carry a pressure and temperature chart.</p>'},

 {title:'The way back',say:'<p>All the liquid is gone. What is left is cool vapor that is carrying the heat from the house.</p>',
  scene:{air:false,only:null,tags:{evaporator:'Evaporator',txv:null},read:['suction','suctionT','superheat']},view:{at:[-.2,2.1,.3],yaw:-10,pitch:13,dist:10.5},
  pick:{ask:'Tap the pipe that takes it back to the compressor.',want:['lineSuction','suctionLine','suctionHeader','suctionValve'],hint:'Vapor needs a big pipe.',hints:{lineLiquid:'That one is bringing liquid in.',liquidLine:'That one is bringing liquid in.'},list:['lineSuction','lineLiquid','dischargeLine','drainPan']},
  async play(c){c.scene({only:['suctionOut','suctionLine','suctionBack'],tags:{lineSuction:'Suction line'}});await c.fly({at:[-3.2,1.4,.3],yaw:14,pitch:14,dist:6.6});c.tell('Back to the compressor, and around again.');await c.wait(3000)},
  why:c=>`<p>This is the <b>suction line</b>. It is about ${n(c,'superheat')} degrees warmer than the boiling temperature. Those extra degrees are called <b>superheat</b>, and they prove there is no liquid left in it.</p>`},

 {title:'What a compressor cannot forgive',say:'<p>A compressor is built to squeeze vapor. Watch the superheat reading while you answer.</p>',
  scene:{set:{stuck:null},only:['evaporator','suctionOut','suctionLine','suctionBack'],tags:{evaporator:null,lineSuction:null,suctionLine:'This line'},read:['superheat','suction']},view:{at:[-4.35,1.35,0],yaw:20,pitch:13,dist:5.4},
  ask:{q:'What must never come down this line?',a:['Vapor that is too warm','Liquid refrigerant','Refrigerant with oil in it'],c:1,why:['Very warm vapor is a problem over time, but there is something that can break it in seconds.','','A little oil always travels around the loop and comes back. That is normal.']},
  async play(c){c.tell('I am jamming the valve wide open. Too much liquid is going in.');await c.set({stuck:'open'},2200);await c.wait(1500);c.tell('Superheat is gone. Liquid is riding back to the compressor.');await c.wait(3200);c.tell('Valve fixed. Superheat is back.');await c.set({stuck:null},1600);await c.wait(1200)},
  why:'<p>Liquid does not squeeze. It washes the oil off the bearings and can break the compressor. That is what superheat protects against, and you will measure it in the next lesson.</p>'},

 {title:'All the way around',say:'<p>You have met all four. Now put them together.</p>',
  scene:{set:{stuck:null},only:null,read:[],tags:{suctionLine:null,compressor:null,coil:null,txv:null,evaporator:null,lineSuction:null}},view:{at:[-.75,2.2,0],yaw:-14,pitch:12,dist:16},
  order:{ask:'Tap the four parts in the order the refrigerant meets them. Start at the compressor.',want:['compressor','coil','txv','evaporator'],hint:'Follow the colors: blue, red, amber, blue.',list:['compressor','coil','txv','evaporator']},
  async play(c){c.scene({tags:{compressor:'1. Compressor',coil:'2. Condenser',txv:'3. Metering device',evaporator:'4. Evaporator'}});for(const [k,t] of [[['discharge','condenser'],'Pressure up, then heat out.'],[['liquidOut','liquidLine','liquidIn'],'Liquid to the valve.'],[['feeders','evaporator'],'Pressure down, then heat in.'],[['suctionOut','suctionLine','suctionBack'],'Vapor home.']]){c.scene({only:k});c.tell(t);await c.wait(1900)}c.scene({only:null})},
  why:'<p>Compressor, condenser, metering device, evaporator. If you can trace it with your finger, you can troubleshoot it.</p>'},

 {title:'High side, low side',say:'<p>The whole loop runs at only two pressures. Techs call them the high side and the low side.</p>',
  scene:{read:['head','suction'],air:false,tags:{compressor:null,coil:null,txv:null,evaporator:null}},start:c=>c.sys.ice(0),
  ask:{q:'Which two parts divide the high side from the low side?',a:['The two coils','The compressor and the metering device','The filter drier and the fan'],c:1,why:['Each coil works at one pressure from end to end. Look for the parts where the pressure changes.','','Neither one changes the pressure much. Look for the parts where it jumps or drops.']},
  async play(c){c.scene({only:['discharge','condenser','liquidOut','liquidLine','liquidIn']});c.tell('High side: from the compressor to the valve.');await c.wait(3000);c.scene({only:['feeders','evaporator','suctionOut','suctionLine','suctionBack']});c.tell('Low side: from the valve back to the compressor.');await c.wait(3000);c.scene({only:null})},
  why:'<p>The compressor raises the pressure. The metering device drops it. That is why a gauge set has two gauges.</p>'},

 {title:'Break it on purpose',say:'<p>Last one. Nobody has changed this air filter in a year. Less and less air is crossing the coil.</p>',
  scene:{air:'house',read:['suction','evap','supply']},view:{at:[3,2.3,0],yaw:-24,pitch:9,dist:7.4},start:c=>c.sys.ice(0),
  slide:{ask:'Cut the airflow until the coil gets cold enough to freeze.',label:'Indoor airflow',min:.2,max:1,step:.02,from:1,key:'air',show:v=>Math.round(v*100)+'%',best:.36,goal:(v,n)=>n.evap<=31||'Watch the coil temperature. Water freezes at 32°F.'},
  async play(c){await c.fly({part:'evaporator',yaw:-28,pitch:8,fill:.72});c.tell('Water in the air freezes on the fins. Ice blocks more air, and it gets worse.');await c.go(3600,t=>c.sys.ice(t),'whole');await c.wait(2200);await c.set({air:1},1200)},
  why:'<p>Less warm air means less heat to boil the refrigerant, so pressure falls, and the boiling temperature falls with it. Low suction pressure does not always mean low charge. <b>Check the filter first.</b></p>'}
 ]});
})();
