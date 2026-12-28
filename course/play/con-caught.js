// needs: gear/people place gear/osha-con-caught
/* Nothing under, nothing between: trenches, machines and walls that can trap you, on a building site. A lesson of the OSHA 10 tutor, construction. */
(function(){
'use strict';
const F=(x,y,z)=>[x/12,y/12,z/12],near=(v,a,b)=>v>=a-1e-6&&v<=b+1e-6,ease=t=>t*t*(3-2*t),PI=Math.PI;
const BASE={scene:'trench',dirt:3,d:60,w:36,r:0,L:300,box:0,rod:0,ladder:0,heap:null,heapK:1,tape:0,flag:null,signs:0,rain:0,crack:0,keep:0,meter:null,blow:0,air:0,lad:2,swing:PI,bar:null,ring:0,up:38,prop:0,key:0,run:0,guard:0,off:0,zone:4,brace:0,fall:0,dana:null,mate:null};
const put=(c,s={})=>{c.S.set({...BASE,...s});c.place?.hide('front',c.S.cut());c.rig.shade();c.refresh?.()};
const snap=(c,v)=>{c.S.set(v);c.rig.shade();c.refresh?.()};
/** Move numbers from where they are to where they should be. */
const to=(c,ms,v)=>{const a={};for(const k in v)a[k]=Array.isArray(v[k])?c.S.now[k].slice():c.S.now[k];return c.go(ms,t=>{const e=ease(t),o={};for(const k in v)o[k]=Array.isArray(v[k])?v[k].map((q,i)=>a[k][i]+(q-a[k][i])*e):a[k]+(v[k]-a[k])*e;c.S.set(o);c.refresh()},'line').then(()=>c.rig.shade())};
const BOX={d:72,w:52,box:1,ladder:1},FLAG=F(120,0,-40),BAR=F(-150,0,-10);

Rig.lesson({
 slug:'con-caught',title:'Nothing under, nothing between',watch:'Watch what happens.',
 view:{at:F(0,20,-120),yaw:16,pitch:16,dist:26},
 reads:{lb:['Dirt',c=>Math.round(c.S.now.dirt*111/10)*10,0,'lb',''],deep:['Depth',c=>c.S.now.d/12,1,'ft',(v,c)=>c.S.now.d>=60?'bad':''],left:['A to ladder',c=>c.S.gaps()[0],0,'ft',v=>v<=25?'good':'bad'],right:['B to ladder',c=>c.S.gaps()[1],0,'ft',v=>v<=25?'good':'bad'],o2:['Oxygen',c=>c.S.oxygen(),1,'%',v=>v<19.5?'bad':'good'],down:['Meter is down',c=>c.S.now.meter??0,1,'ft',''],line:['Wall to line',c=>c.S.now.zone,1,'ft','']},
 build(c){const g=Rig.Gear.caughtSite();c.S=g.userData;c.rig.add(g);put(c);c.place=Rig.place(c.rig,'caughtSite');c.S.ground(c.place);put(c)},
 done:'You looked for what can close in on you, and you stayed out of it.',
 end:'<p>Tomorrow, ask one thing before you step in: what could come down or close in here? If a trench is 5 feet deep and has no slope, no shores and no box, <b>do not go in</b>. Say it out loud, tell your boss, and offer to do other work until it is fixed. The lesson “Know your rights” shows what you can do next.</p>',
 stops:[
 {title:'What does dirt weigh?',say:'<p>How heavy is dirt? This car weighs about 3,000 pounds. The box is 3 feet long and 3 feet wide.</p>',
  scene:{read:['lb']},view:{at:F(-46,46,-170),yaw:6,pitch:10,dist:66},start:c=>put(c,{scene:'scale'}),
  slide:{ask:'Fill the box until the scale is level.',label:'Dirt in the box',min:3,max:36,step:1,from:3,best:27,unit:'cubic feet',digits:0,on(v,c){c.S.set({dirt:v})},goal:v=>near(v,26,28)||(v<26?'The car is still heavier. Add more dirt.':'Now the dirt is heavier than the car. Take some out.')},
  async play(c){await to(c,500,{dirt:27});c.tell('Level. That is one cubic yard of dirt: 3 by 3 by 3 feet.');await c.wait(2400);await c.fly({at:F(-150,48,-170),yaw:10,pitch:18,dist:17});c.tell('A box this size, and it weighs as much as a car.');await c.wait(2600)},
  why:'<p>A cubic yard of dirt can weigh <b>more than 3,000 pounds</b>. A trench wall can drop that much too fast to jump away.</p>'},

 {title:'How deep is too deep?',say:'<p>This trench is for a drain pipe. We cut the ground open, so you can look inside. The soil is plain dirt, and its sides are straight.</p>',
  scene:{read:['deep']},view:{at:F(38,-20,-20),yaw:-10,pitch:15,dist:27},start:c=>put(c,{d:24,rod:1,mate:[118,-110,-.6]}),
  slide:{ask:'Dig down. Stop at the first depth where it always needs a slope, shores or a box.',label:'Depth',min:2,max:10,step:.5,from:2,best:5,unit:'ft',digits:1,on(v,c){c.S.set({d:v*12})},goal:v=>near(v,5,5)||(v<5?(v>=4?'Close. Here the competent person may still say it can stay bare, if there is no sign of trouble.':'Dig a little deeper.'):'The line came earlier than this. Go back up.')},
  async play(c){c.tell('5 feet. From here on, bare walls are not allowed in soil.');await c.wait(2500);snap(c,{keep:2});await c.fly({at:F(26,-12,-40),yaw:-12,pitch:17,dist:29});c.tell('So nobody goes in until something holds the walls.');await c.wait(2600)},
  why:'<p>In a trench <b>5 feet deep or more</b>, something has to protect you from a cave-in. The only exception is solid, stable rock. Under 5 feet you may go in without it only if a <b>competent person</b> looked and found no sign that the ground could cave in.</p>'},

 {title:'Slope it, shore it, shield it',say:'<p>Four trenches, all 6 feet deep, all dug in soil today. They lie side by side here so you can compare them. Three crews did their homework.</p>',
  scene:{read:[]},view:{at:F(-32,-30,-40),yaw:0,pitch:24,dist:51},start:c=>put(c,{scene:'four'}),
  pick:{ask:'Tap the trench that nobody may enter.',want:'ctBare',hint:'Look for what would stop the soil.',hints:{ctSloped:'These sides lean far back. There is no wall left to fall on you.',ctShored:'Look at the pumps between the two sides. They push outward.',ctBoxed:'Two steel walls stand in this one.'},list:['ctBare','ctSloped','ctShored','ctBoxed']},
  async play(c){await c.fly({at:F(92,-30,-20),yaw:-6,pitch:24,dist:15});c.tell('Straight walls, 6 feet deep, and nothing holds them.');await c.wait(2500);await c.fly({at:F(-32,-30,-40),yaw:0,pitch:24,dist:51});c.tag('ctShored','Shore it');c.tag('ctSloped','Slope it');c.tag('ctBoxed','Shield it');c.tell('Three ways to make it safe. One of them has to be there.');await c.wait(2800)},
  why:'<p><b>Slope</b> it: cut the sides back so they cannot fall. <b>Shore</b> it: push against both sides with rails and pumps. <b>Shield</b> it: stand inside a trench box. A box does not stop the cave-in. It keeps it off you, but only while you are <b>inside the box</b>.</p>'},

 {title:'The way out',say:'<p>This trench is 40 feet long and 4 feet deep. The competent person checked it and found no sign of trouble. Two people will work here, one at A and one at B. There is one ladder.</p>',
  scene:{read:['left','right']},view:{at:F(0,-14,-20),yaw:0,pitch:26,dist:55},start:c=>put(c,{scene:'long',lad:2}),
  slide:{ask:'Slide the ladder to where it works for both of them.',label:'Ladder, from the left end',min:0,max:40,step:1,from:2,best:20,unit:'ft',digits:0,on(v,c){c.S.set({lad:v})},goal:v=>near(v,13,27)||(v<13?'Good for A. But B has too far to go.':'Good for B. But A has too far to go.')},
  async play(c){await to(c,900,{lad:20});c.tell('18 feet for A, and 18 feet for B. Both are inside 25.');await c.wait(2500);await c.fly({at:F(0,-8,-20),yaw:14,pitch:20,dist:13});c.tell('It stands firm, and it sticks out 3 feet above the edge, so you have something to hold.');await c.wait(2800)},
  why:'<p>From <b>4 feet deep</b>, a trench needs a ladder, stairs or a ramp. Nobody may have to go more than <b>25 feet</b> sideways to get to it. When a wall starts to move, you have no time to look for the way out.</p>'},

 {title:'Where does the dirt go?',say:'<p>The digger is about to dump what comes out of this trench. The operator drops it where the flag stands, and away from you.</p>',
  scene:{read:[]},view:{at:F(44,-10,-50),yaw:-6,pitch:26,dist:26},start:c=>put(c,{d:60,w:52,box:1,ladder:1,flag:FLAG}),
  place:{ask:'Set the flag where the pile may start.',tool:c=>c.S.refs.flag,home:FLAG,spots:{edge:F(29,0,-60),one:F(41,0,-60),three:F(62,0,-60)},names:{edge:'Right at the edge',one:'One foot back',three:'Three feet back'},want:'three',grip:'Flag',hints:{edge:'Then all that weight pushes on the wall, and clods roll in on whoever is down there.',one:'Better, but still too close. The weight sits right beside the wall.'}},
  async play(c){snap(c,{flag:F(62,0,-60),heap:3,heapK:.05});await to(c,2200,{heapK:1});snap(c,{tape:1});c.tell('The pile starts 3 feet back. The rule says 2 feet or more.');await c.wait(2400);await c.fly({at:F(62,2,-70),yaw:-10,pitch:30,dist:18.5});c.tell('Measure from the edge to the foot of the pile, not to the top.');await c.wait(2700)},
  why:'<p>Keep dirt, pipe and tools <b>at least 2 feet</b> back from the edge, or put up something that holds them back. A pile at the edge does two bad things. Its weight pushes the wall in, and loose pieces roll down on you.</p>'},

 {title:'Who says it is safe today?',say:'<p>At 7 this morning the trench passed its check. Then it rained hard over lunch. Now the sun is out, and the pipe layer wants to get back to work.</p>',
  scene:{read:[],tags:{ctDana:'Dana, competent person',ctMate:'Pipe layer'}},view:{at:F(44,8,-60),yaw:-6,pitch:18,dist:29},start:c=>put(c,{d:60,w:52,box:1,ladder:1,rain:1,dana:[128,-70,-.7],mate:[80,-130,.2]}),
  ask:{q:'When may the crew go back in?',a:['Now. It passed this morning','When the water is pumped out','When Dana has checked it again and says yes'],c:2,why:['The rain changed the soil. This morning’s check does not count for that.','The water has to be dealt with. But wet soil can move even when the bottom is dry.','']},
  async play(c){await to(c,1700,{dana:[74,-66,-1.2]});snap(c,{crack:1});await c.fly({at:F(38,2,-60),yaw:-6,pitch:32,dist:11.5});c.tell('Dana walks the edge first. There is a new crack.');await c.wait(2600);await to(c,900,{dana:[112,-70,-.9]});snap(c,{keep:2});await c.fly({at:F(26,12,-60),yaw:-6,pitch:19,dist:31});c.tell('Everybody stays out until it is fixed. Dana can stop the job, right now.');await c.wait(2700)},
  why:'<p>A <b>competent person</b> can see the danger and has the power to fix it at once. That person checks the trench <b>every day before work</b>, during the shift as needed, and <b>again after each rainstorm</b>. If they find a sign of danger, everybody gets out and stays out until it is made safe.</p>'},

 {title:'The ground tells you',say:'<p>This trench was dug yesterday. Nobody is in it, and nobody should be. It shows four signs that the ground is moving.</p>',
  scene:{read:[]},view:{at:F(4,-24,-56),yaw:3,pitch:33,dist:18},start:c=>put(c,{d:60,w:46,signs:1,L:220}),
  order:{ask:'Tap all four, from the top to the bottom.',want:['ctCrack','ctBulge','ctFallen','ctWater'],hint:'Start up at the edge and work your way down.',hints:{ctBulge:'Yes, that is a sign. But one sits higher.',ctFallen:'Yes, that is a sign. But one sits higher.',ctWater:'Yes, that is a sign. It comes last, at the very bottom.'},list:['ctCrack','ctBulge','ctFallen','ctWater']},
  async play(c){c.tag('ctCrack','Crack');c.tag('ctBulge','Bulge');c.tag('ctFallen','Fallen soil');c.tag('ctWater','Water');c.tell('One of these is enough. Do not wait for the second.');await c.wait(2800);snap(c,{keep:2});await c.fly({at:F(-8,-14,-50),yaw:3,pitch:28,dist:24});c.tell('Out, keep others out, and get the competent person.');await c.wait(2400)},
  why:'<p><b>Cracks</b> along the edge, a wall that <b>bulges</b>, soil that <b>falls off</b>, <b>water</b> in the bottom. Each one means the ground may be about to move. Get out by the ladder, keep others out, and tell the competent person. Do not climb down to take a closer look.</p>'},

 {title:'Air you cannot trust',say:'<p>This trench is 6 feet deep and runs past an old landfill. Gas from the landfill can creep through soil and sink into a trench. You cannot see it. So the meter goes down first, on a cord.</p>',
  scene:{read:['o2','down']},view:{at:F(26,-8,-50),yaw:-8,pitch:18,dist:27},start:c=>put(c,{...BOX,meter:0,dana:[76,-34,-1.3]}),
  slide:{ask:'Lower the meter. Stop at the first depth where the oxygen is too low to go in.',label:'Meter below the edge',min:0,max:6,step:.5,from:0,best:3.5,unit:'ft',digits:1,on(v,c){c.S.set({meter:v})},goal:v=>near(v,3.5,3.5)||(v<3.5?'The air is still good here. Keep going down, slowly.':'It was too low before this. Come back up to where the red light first comes on.')},
  async play(c){c.tell('19.4 percent. Below 19.5, nobody goes in.');await c.wait(2300);await to(c,1500,{meter:5.5});c.tell('At the bottom it is worse. That is where you would kneel.');await c.wait(2500);snap(c,{blow:1});c.tell('Now a blower pushes fresh air down.');await to(c,2600,{air:1});c.tell('Good at the bottom too. Keep the blower on, and keep testing.');await c.wait(2700)},
  why:'<p>In a trench <b>deeper than 4 feet</b>, the air is tested <b>before anybody goes in</b> if there is reason to expect bad air. Less than <b>19.5 percent</b> oxygen is too little. Then it needs fresh air, or breathing gear, and more tests while you work. Never go in to pull somebody out without that.</p>'},

 {title:'The machine that swings',say:'<p>This digger will turn its bucket to the left to dump. When the front goes left, the heavy back end comes around on the other side. A concrete wall stands there.</p>',
  scene:{read:[]},view:{at:F(-50,26,-150),yaw:12,pitch:31,dist:42},start:c=>put(c,{scene:'swing',bar:BAR,mate:[-36,56,2.9]}),
  place:{ask:'You have one barricade so far. Close the spot where a person could get crushed.',tool:c=>c.S.refs.bar,home:BAR,spots:{gap:F(22,0,-62),cab:F(-176,0,-200),front:F(-90,0,-60)},names:{gap:'Between the digger and the wall',cab:'On the open side of the digger',front:'Behind the digger'},want:'gap',grip:'Barricade',hints:{cab:'There is danger here too. But a person has room to get away. Where is there none?',front:'The back end sweeps through here too, but a person has room to step back. Where is there none?'}},
  async play(c){await c.fly({at:F(20,34,-150),yaw:12,pitch:38,dist:22});c.tell('Watch the space beside the wall.');await c.wait(1200);await to(c,3200,{swing:PI*1.5});c.tell('Less than 2 feet are left, and the wall does not give.');await c.wait(2600);snap(c,{ring:1,mate:null});await c.fly({at:F(-60,20,-190),yaw:14,pitch:36,dist:36});c.tell('Then close off the whole circle.');await c.wait(2500)},
  why:'<p>The back of the machine swings out past the tracks, and the operator cannot see all of it. <b>Never stand or walk between it and something that does not move.</b> Keep the whole swing area closed off with barricades or a line. If you must get closer, the operator has to stop first and let you know.</p>'},

 {title:'Under something held up',say:'<p>A dump truck sits on level ground. The body is empty and up in the air. Somebody has to look at an oil hose under it. Right now only oil pressure holds that body up.</p>',
  scene:{read:[]},view:{at:F(6,76,-190),yaw:12,pitch:9,dist:42},start:c=>put(c,{scene:'truck'}),
  pick:{ask:'Tap the part that has to be set before anybody goes under.',want:'ctProp',hint:'Which part would still hold the body if the hose burst?',hints:{ctRam:'That holds it now. If a hose bursts, the oil runs out and the body comes down.',ctChock:'They stop the truck from rolling, and they are already in place. They do not hold the body.',ctGate:'That only closes the back.',ctBed:'That is the weight itself. What could hold it?'},list:['ctProp','ctRam','ctChock','ctGate']},
  async play(c){await to(c,1700,{prop:1});c.tell('The prop swings up from the frame and locks.');await c.wait(1900);await to(c,1700,{up:33.6});c.tell('Now the body rests on steel, not on oil.');await c.wait(2200);snap(c,{key:1});await c.fly({at:F(0,66,-180),yaw:14,pitch:9,dist:31});c.tell('Engine off, brake set, key out. Now you can look.');await c.wait(2500)},
  why:'<p>A raised body, blade or bucket has to be <b>all the way down or blocked</b> before anybody works on it. The same goes for any machine that hangs on a jack or a hoist. Oil pressure does not count. Dump trucks have a <b>steel prop built in</b> for this. Use it every time, also for a quick look.</p>'},

 {title:'What can grab you',say:'<p>The masons want mortar. The mixer is off, and somebody is about to start it. Look it over first.</p>',
  scene:{read:[]},view:{at:F(24,38,-130),yaw:12,pitch:12,dist:19},start:c=>put(c,{scene:'mixer',mate:[84,-214,-.5]}),
  pick:{ask:'Tap what could pull a hand or a sleeve in.',want:'ctBelt',hint:'Look for something that will turn and has nothing over it.',hints:{ctGrate:'The grate is on. It keeps your arm out of the drum.',ctGuard:'That is a cover. It belongs somewhere else. Where?',ctSwitch:'That is how you stop it. Good to know where it is.',ctTire:'It rolls, but not while you mix.',ctDrum:'The paddles turn in there, and the grate closes it.'},list:['ctBelt','ctGrate','ctSwitch','ctTire','ctDrum']},
  async play(c){await c.fly({at:F(38,40,-128),yaw:8,pitch:7,dist:7.5});c.tell('An open belt. It would pull you in where it runs onto the wheel.');await c.wait(2500);snap(c,{off:1});c.tell('Stop. Nobody starts it. Switch off, tag on, and the wire off the spark plug.');await c.wait(2600);await to(c,1700,{guard:1});c.tell('Now the guard goes back on, with its bolts.');await c.wait(1400);snap(c,{off:0});await c.fly({at:F(24,38,-130),yaw:12,pitch:12,dist:18});c.tell('The one who tagged it takes the tag off. Now it can run.');await c.wait(2200)},
  why:'<p>Belts, gears, chains and shafts need a <b>guard</b> wherever you could touch them. No guard, no start. Loose sleeves, long hair, jewelry <b>and gloves</b> can get caught in turning parts and pull you in. The same is true for a pipe threader or a drill press.</p>'},

 {title:'A wall that is not done',say:'<p>Masons are building this block wall from the scaffold behind it. It will be 10 feet tall. The mortar is fresh, and nothing holds the wall yet. Your shortcut runs right past the front.</p>',
  scene:{read:['line']},view:{at:F(0,30,-200),yaw:32,pitch:22,dist:41},start:c=>put(c,{scene:'wall',zone:4,mate:[76,-22,2.9]}),
  slide:{ask:'Move the line out. How far from the wall must everybody else stay?',label:'Wall to line',min:4,max:20,step:.5,from:4,best:14,unit:'ft',digits:1,on(v,c){c.S.set({zone:v})},goal:v=>near(v,14,15)||(v<10?'If it tipped over now, the top would land outside your line.':v<14?'That covers the wall itself. But blocks break off and roll. Add some more.':'That is far enough and then some. What is the least? Think of the height, and add a few feet.')},
  async play(c){await to(c,500,{zone:14});snap(c,{fall:.01});await to(c,1900,{fall:1});c.tell('10 feet of wall, and 4 feet more.');await c.wait(2600);snap(c,{fall:0,brace:1});c.tell('Braces hold it until the building does. Until then, the line stays.');await c.wait(2800)},
  why:'<p>Before the first block is laid, the side <b>without the scaffold</b> gets a closed zone: as wide as the wall will be tall, <b>plus 4 feet</b>. Only the crew that builds the wall goes in. A wall over <b>8 feet</b> also gets braces, and the line stays until they are in. Take the long way around.</p>'}
 ]});
})();
