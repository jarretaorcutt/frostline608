// needs: cycle water fire flow gear/tools gear/service gear/vessel place
/* Heat, pressure and state, on one pound of water in a glass vessel. The written version is in src/course/part1.html. */
(function(){
'use strict';
const W=Rig.water,GLASS={at:[-.12,.98,0],yaw:-12,pitch:9,dist:3.1},BOTH={at:[-.17,1.02,0],yaw:-7,pitch:9,dist:4.2},TOP={at:[-.02,1.36,0],yaw:-16,pitch:8,dist:4},WATER={heat:200,flame:0,vent:0,vacuum:0,frozen:0,fluid:'water'};
const whole=v=>Math.round(v).toLocaleString('en-US'),day=v=>W.lasts(v)>=10?Math.round(W.lasts(v)):W.lasts(v).toFixed(1);
/** The ton of ice comes and goes, so the light can stay tight on the small vessel the rest of the time. */
const ton=(c,on)=>{const d=c.data;if(on&&!d.ton){d.ton=Rig.Gear.iceTon();d.ton.position.set(5.6,0,-.6);d.ton.userData.set(1);c.rig.add(d.ton)}if(!on&&d.ton){c.rig.remove(d.ton);d.ton=null;c.rig.settle()}};
const L={
 slug:'heat',title:'Heat, pressure and state',
 view:{at:[.1,1.02,0],yaw:-15,pitch:11,dist:6.2},
 reads:{temp:['Temperature','temp',0,'°F','high'],heat:['Heat added','heat',0,'Btu',''],press:['Pressure',c=>{const n=c.sys.shown||c.sys.now;return n.psig<-.05?n.inHg.toFixed(1)+' in. Hg vacuum':Math.max(0,n.psig).toFixed(0)+' psig'},0,'','high'],boils:['Boils at','boilsAt',0,'°F','low'],air:['Air around it','air',0,'°F',''],rate:['Heat going in',c=>whole(c.data.rate||5000),0,'Btu per hour',''],lasts:['The ice lasts',c=>day(c.data.rate||5000),0,'hours',''],clock:['Time passed',c=>String(Math.round(c.data.hour||0)),0,'hours','']},
 build(c){c.sys=Rig.Gear.vessel();c.rig.add(c.sys.group);c.sys.attach(c.rig);Rig.place(c.rig,'shop',{floor:-36,back:-34,top:[-32,92,-30,24],board:96})},
 done:'You took a pound of ice all the way to steam.',
 end:'<p>Heat moves from warm to cool. It either changes a temperature or changes a state. Pressure decides the temperature where that change happens. Every air conditioner, freezer and heat pump is built on those three facts.</p>',
 stops:[
 {title:'Which way does heat go?',say:'<p>This thick glass vessel holds one pound of ice at 0°F. The room is 72°F. The burner under it is off. <b>Do these experiments only on the screen.</b> A sealed jar or pot can burst.</p>',
  scene:{set:{...WATER,heat:0,vent:1},read:['temp']},
  ask:{q:'Nobody touches anything. What moves?',a:['Cold moves out of the ice into the room','Heat moves from the room into the ice','Nothing moves until you light the burner'],c:1,why:['It can feel that way. But cold is not a thing that moves. It is only less heat. So what does move?','','Watch the red column of the thermometer. It creeps up with the burner off. Where is that heat coming from?']},
  async play(c){c.scene({air:true});await c.fly(GLASS);c.tell('Warm room air gives up heat to the cold glass, then sinks away cooler.');await c.set({heat:8},5200);await c.wait(900)},
  why:'<p>Heat moves from the warmer thing to the cooler thing. It never goes the other way by itself. An air conditioner does not make cold. It picks up heat in one place and drops it in another.</p>'},

 {title:'Stuck at 32',say:'<p>Now light the burner. We count heat in <b>British thermal units</b>, or Btu. One Btu warms one pound of water by one degree. Keep an eye on the red column.</p>',
  scene:{air:false,set:{heat:8,flame:.7},read:['heat','temp']},view:BOTH,
  slide:{ask:'Add heat until the last of the ice is gone.',label:'Heat added',min:8,max:200,step:2,from:8,unit:'Btu',key:'heat',best:170,goal:(v,n)=>n.ice<=0||(v>=20?'The thermometer stopped at 32°F. The flame has not. Keep adding heat.':'Keep going, and watch the thermometer.')},
  async play(c){await c.fly({part:'thermometer',yaw:-8,pitch:6,fill:.62});c.tell('144 Btu went in here, and the red column never moved.');await c.wait(3000);await c.fly(BOTH);await c.wait(700)},
  why:'<p>Only 16 Btu warmed the ice up to 32°F. Then 144 more went in while the thermometer sat still. It will not move again until the last bit of ice is gone.</p>'},

 {title:'Where did it go?',say:'<p>The chart kept track. The line climbed, then ran flat while 144 Btu went in.</p>',
  scene:{set:{heat:164,flame:.7},read:['heat','temp']},view:{at:[-.5,1.08,-.05],yaw:-2,pitch:8,dist:4},
  ask:{q:'What did those 144 Btu do?',a:['They turned ice into water','They leaked out through the glass','They warmed the water, but the ice hid it'],c:0,why:['','Some heat always leaks. This count is only what went in. What changed inside the glass?','The water sat at 32°F too, right beside the ice. What changed inside the glass?']},
  async play(c){c.tell('Watch it again. Ice turns to water at one steady temperature.');await c.set({heat:18},1100);await c.set({heat:164},6500);await c.wait(900)},
  why:'<p>Heat that changes a temperature is <b>sensible heat</b>. You can read it. Heat that changes a state, such as ice to water, is <b>latent heat</b>. Latent means hidden. The thermometer cannot see it.</p>'},

 {title:'A ton of ice',say:'<p>Before machines, people cooled buildings with ice. This block weighs one ton. Melting it soaks up 2,000 pounds × 144 Btu. That is 288,000 Btu.</p>',
  scene:{read:['rate','lasts']},view:{at:[4,1.7,-.3],yaw:-22,pitch:11,dist:12.5},
  start(c){c.data.rate=5000;c.data.hour=0},
  slide:{ask:'Set how fast heat goes in, so the block lasts one full day.',label:'Heat going in',min:4000,max:24000,step:500,from:5000,best:12000,show:v=>whole(v)+' Btu per hour',on:(v,c)=>{c.data.rate=+v;c.refresh()},goal:v=>+v===12000||(v<12000?`It would last ${day(v)} hours. Speed it up.`:`Gone in ${day(v)} hours. Slow it down.`)},
  async play(c){await c.fly({at:[5.6,1.6,-.6],yaw:-24,pitch:11,dist:9.5});c.scene({read:['rate','clock']});c.tell('One day at 12,000 Btu per hour.');await c.go(6500,t=>{c.data.hour=24*t;c.data.ton?.userData.set(1-t);c.refresh()},'line');await c.wait(1200)},
  why:'<p>That rate, <b>12,000 Btu per hour</b>, is one <b>ton</b> of cooling. A 3-ton air conditioner moves as much heat as three tons of melting ice a day. We still size cooling machines this way.</p>'},

 {title:'Three ways to travel',say:'<p>The water is warming. Heat gets around in three ways. By <b>touch</b>, through something solid. By <b>flow</b>, carried in a moving liquid or gas. By <b>light</b>, straight across a gap.</p>',
  scene:{set:{heat:200,flame:1},read:['temp']},view:{at:[.13,.78,.05],yaw:-6,pitch:9,dist:3.6},
  order:{ask:'Tap one of each: first touch, then flow, then light.',want:['basePlate','water','lightMill'],hint:'What carries the heat to it?',hints:{burner:'The burner makes the heat. Look for what passes it on.',basePlate:'That is solid metal, so heat moves through it by touch.',water:'The water moves around, so it carries heat by flow.',lightMill:'Nothing touches those vanes, so heat reaches them as light.',glass:'Glass is solid, but the flame is not on it. Look lower.'},list:['basePlate','water','lightMill','gauge','burner']},
  async play(c){const S=c.sys;await c.fly({part:'basePlate',yaw:-10,pitch:5,fill:.7});S.ways('touch');c.tell('<b>Touch.</b> The flame heats the bottom of the plate. The metal passes it up.');await c.wait(3600);S.ways('flow');await c.fly({at:[0,.86,0],yaw:-10,pitch:10,dist:2.1});c.tell('<b>Flow.</b> Warm water rises, cooler water sinks. Air in a room does the same.');await c.wait(3800);S.ways('light');await c.fly({at:[.42,.55,.25],yaw:14,pitch:8,dist:2.4});c.tell('<b>Light.</b> There is almost no air in that bulb, yet the vanes warm up and spin.');await c.wait(3800);S.ways(null)},
  why:'<p>Techs call them <b>conduction</b>, <b>convection</b> and <b>radiation</b>. A cooling coil uses the first two. Heat rides in on moving air, then passes through the metal by touch.</p>'},

 {title:'One pound, one degree',say:'<p>The ice is gone, so heat shows on the thermometer again. One pound of water. One Btu for each degree.</p>',
  scene:{set:{heat:200,flame:1},read:['heat','temp']},view:BOTH,
  slide:{ask:'Bring the water to a boil.',label:'Heat added',min:160,max:360,step:2,from:200,unit:'Btu',key:'heat',best:360,goal:(v,n)=>n.temp>=212||`${Math.round(212-n.temp)} degrees to go, so ${Math.round(212-n.temp)} more Btu.`},
  async play(c){await c.fly(GLASS);c.tell('Steam bubbles form on the hot plate and rise.');await c.wait(3400)},
  why:'<p>From 32 to 212 is 180 degrees, so one pound took 180 Btu. Five pounds would take five times as much. <b>Pounds × degrees = Btu.</b></p>'},

 {title:'The biggest job',say:'<p>It is boiling at 212°F. The flame is still on, and the thermometer has stopped again.</p>',
  scene:{set:{heat:360,flame:1,vent:1},read:['heat','temp']},view:GLASS,
  ask:{q:'How much heat will it take to boil the whole pound away?',a:['About 180 Btu, the same as warming it','About 970 Btu, more than five times as much','None. It is already boiling'],c:1,why:['That much got it to 212°F. Turning it into steam is a far bigger job.','','The flame is still on. That heat has to be doing something.']},
  async play(c){await c.fly(BOTH);c.tell('Time runs fast here. See how long the flat part gets.');await c.set({heat:1296},10500);await c.wait(1500)},
  why:'<p>Boiling one pound takes about <b>970 Btu</b>. That is why refrigeration works. A pound of liquid that boils soaks up far more heat than a pound that only gets warmer.</p>'},

 {title:'Close the vent',say:'<p>A fresh pound, boiling again. The vent on top is open, so the steam gets out and the gauge reads zero. Zero means the same pressure as the room. <b>Only on the screen:</b> never seal boiling water or steam, or pull a vacuum, in a jar or pot. It can burst.</p>',
  scene:{set:{heat:360,flame:1,vent:1,vacuum:0},read:['press','boils']},view:TOP,start(c){c.sys.held=true},
  turn:{ask:'Turn the red wheel to close the vent, until the gauge reads 10 psig.',part:'ventValve',axis:'z',turns:2.2,label:'Vent',min:0,max:1,step:.01,from:1,show:v=>+v===0?'shut':Math.round(v*100)+'% open',on:(v,c)=>c.set({vent:+v},420),settle:700,best:.31,goal:(v,n)=>n.psig>=9.9||(v>.6?'Keep closing. The last part of the turn does most of the work.':'Pressure is building. A little more.')},
  async play(c){await c.fly({at:[-.1,1.22,0],yaw:-12,pitch:8,dist:4.3});c.tell('Steam is trapped now. Pressure is up, and so is the boiling point.');await c.wait(3600)},
  why:c=>`<p>Pressure pushes back on the bubbles, so the water has to get hotter before it can boil. Now that takes ${Math.round(c.now().boilsAt)}°F. A pressure cooker works this way. It cooks faster because the water in it is hotter.</p>`},

 {title:'What lets go first',say:'<p>Say someone walks away. The vent is nearly shut, the flame is on, and the pressure is still climbing.</p>',
  scene:{set:{heat:360,flame:1,vent:.3,vacuum:0},read:['press','boils']},view:{at:[.06,1.5,0],yaw:-10,pitch:8,dist:3.6},
  pick:{ask:'Tap the part that keeps this vessel from bursting.',want:['reliefValve','reliefPipe'],hint:'The one you want has to work by itself, with nobody here.',hints:{gauge:'The gauge can only tell you. It cannot let anything out.',ventValve:'That is a hand valve. It helps only if someone is standing here.',ventBody:'That is a hand valve. It helps only if someone is standing here.',lid:'The lid is what holds the pressure in.'},list:['reliefValve','gauge','ventValve','lid','thermometer']},
  async play(c){await c.set({vent:.1},1400);await c.fly({at:[.2,1.12,0],yaw:-4,pitch:9,dist:4.7});c.tell('At 15 psig it pops open, lets steam out, then shuts by itself.');await c.wait(5600)},
  why:'<p>This is a <b>relief valve</b>. Water heaters, boilers and refrigerant cylinders have a relief device too. Never plug it, cap it or tie it down. If one opens, stay back. Shut off the heat only if you can do it from a safe place, let it cool, and then find out why.</p>'},

 {title:'Boil it cold',say:'<p>Flame off, and fresh water at 72°F. Now the pump will pull the air out. Pressure below the room is called a <b>vacuum</b>, and we read it in inches of mercury.</p>',
  scene:{set:{...WATER},read:['press','boils','temp']},view:{at:[.11,1.06,0],yaw:-10,pitch:9,dist:5},
  slide:{ask:'Pull a vacuum until the water boils with no flame.',label:'Vacuum',min:0,max:29.6,step:.1,from:0,unit:'in. Hg',digits:1,key:'vacuum',best:29.4,goal:(v,n)=>n.boil>0||`At this pressure it would boil at ${Math.round(n.boilsAt)}°F. The water is 72°F.`},
  async play(c){await c.fly({at:[-.08,.93,0],yaw:-12,pitch:9,dist:2.6});c.tell('Boiling at room temperature, with the burner off.');await c.wait(4200)},
  why:'<p>Less pressure on the water means it boils at a lower temperature. This is how a <b>vacuum pump</b> dries a system. Water left inside the pipes boils at room temperature and leaves as vapor.</p>'},

 {title:'Who pays for it?',say:'<p>There is no flame, and it is boiling hard. But boiling always takes heat from somewhere. Look at the thermometer.</p>',
  scene:{set:{...WATER,vacuum:29.5},read:['press','temp']},view:{at:[-.02,.92,0],yaw:-12,pitch:9,dist:3.6},
  pick:{ask:'Tap where the heat is coming from.',want:'water',hint:'What is getting colder?',hints:{burner:'It is off. The plate is cold.',basePlate:'The plate is cold. Nothing is heating it.',vacPump:'The pump only carries vapor away. It does not heat the water.',thermometer:'It only tells you. But look at what it says.',lid:'The lid only holds the vacuum.'},list:['water','burner','vacPump','thermometer','lid']},
  async play(c){await c.fly(GLASS);c.tell('Each bit that boils takes heat from the water left behind.');await c.set({vacuum:29.75},2600);c.tell('Now it is boiling and freezing at the same time.');await c.set({frozen:1},6000);await c.wait(1500)},
  why:'<p>The water cooled itself all the way to ice, with no freezer in sight. Boiling is how a system makes things cold. It is also why a big pump can freeze the water in a very wet system before it gets out.</p>'},

 {title:'Trade water for refrigerant',say:'<p>Same vessel, new liquid, and a stronger relief valve to match. This is <b>R-410A</b>, a refrigerant. It works only on the screen. Never put refrigerant, steam or a vacuum in a glass jar, because it can burst. The flame and the pump are off. The gauge reads 118 psig, and the room is 75°F.</p>',
  scene:{set:{...WATER,fluid:'R-410A',psig:118,air:75},read:['press','boils','air']},view:{at:[-.1,1.1,0],yaw:-12,pitch:9,dist:3.9},
  ask:{q:'It is boiling at 40°F. What is heating it?',a:['The air in the room','The burner, on low','Nothing. It makes its own heat'],c:0,why:['','Look under the plate. There is no flame.','Boiling uses heat up. It cannot make any. What is warmer than 40°F here?']},
  async play(c){c.scene({air:true});await c.fly(GLASS);c.tell('Room air is 35 degrees warmer, so heat goes in. The air sinks away cooler.');await c.wait(4600)},
  why:'<p>To this liquid, 75°F air is hot. It boils, and the heat for that comes out of the room. That is the job of every cooling coil. Water from the air even beads up on the cold glass.</p>'},

 {title:'Now give the heat away',say:'<p>Now the air around the vessel is 95°F, like a hot day outside. We want it to drop off the heat it picked up. But heat only moves from warmer to cooler.</p>',
  scene:{air:false,set:{psig:118,air:95},read:['press','boils','air']},view:{at:[-.42,1.2,0],yaw:-8,pitch:9,dist:4.8},
  slide:{ask:'Raise the pressure until the refrigerant is hotter than the outdoor air.',label:'Pressure',min:118,max:420,step:2,from:118,unit:'psig',key:'psig',best:330,goal:(v,n)=>n.temp>=99.9||(n.temp<95?`It is ${Math.round(n.temp)}°F. The air is 95°F, so heat still goes in.`:'Close. Give it a few degrees to work with.')},
  async play(c){c.scene({air:true});await c.fly(GLASS);c.tell('Vapor turns back into liquid on the glass, and the air carries the heat off.');await c.wait(4600)},
  why:'<p>At 318 psig it turns to liquid at 100°F, so even 95°F air can cool it. Low pressure picks heat up. High pressure drops it off. The next lesson is the machine that makes both pressures.</p>'},

 {title:'Three last taps',say:'<p>Back to water, boiling with the vent open. You know enough now to run this whole rig.</p>',
  scene:{air:false,set:{...WATER,heat:360,flame:1,vent:1},read:['press','boils']},view:{at:[.3,1.12,0],yaw:-12,pitch:10,dist:5.4},
  order:{ask:'Tap what makes water boil hotter, then what makes it boil colder, then what tells you the pressure.',want:['ventValve','vacPump','gauge'],hint:'Trap the steam, pull it out, then read it.',list:['ventValve','vacPump','gauge','thermometer','burner']},
  async play(c){const S=c.sys;S.held=false;await c.set({vent:.3},1600);c.tell('Trap the steam: pressure up, boiling point up.');await c.wait(2200);await c.set({...WATER,vacuum:0},500);await c.set({vacuum:29.4},2000);c.tell('Pull it out: pressure down, boiling point down.');await c.wait(2400);S.chart='pt';c.scene({set:{...WATER,fluid:'R-410A',psig:118,air:75}});await c.fly({part:'gauge',yaw:-4,pitch:3,fill:.98});c.tell('The pink ring turns pressure into a temperature.');await c.wait(3200);S.chart=null},
  why:'<p>You cannot see inside a copper pipe. But if you know the pressure, you know the temperature where the refrigerant boils. <b>A gauge is also a thermometer.</b> Techs read every system this way.</p>'}
 ]};
// Put away whatever the last stop left out, no matter which way the student got here.
for(const [i,s] of L.stops.entries()){const f=s.start;s.start=c=>{c.sys.ways(null);c.sys.chart=null;c.sys.held=false;ton(c,i===3);f?.(c)}}
Rig.lesson(L);
})();
