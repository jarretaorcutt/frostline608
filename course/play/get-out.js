// needs: fire gear/people place gear/osha-get-out
/* When the alarm sounds: two ways out, a plan, a small fire and the meeting point. Lesson of the OSHA 10 tutor, general industry. */
(function(){
'use strict';
const F=(x,y,z)=>[x/12,y/12,z/12],ease=t=>t*t*(3-2*t);
const BASE={way:44,chain:0,doorA:0,doorB:0,signB:1,notExit:1,plan:1,waste:0,lid:0,lock:0,oil:0,trio:0,ext:8,gauge:1,path:0,alarm:0,fire:0,smoke:0,routeA:0,routeB:0,crew:'in',you:[0,68,0],fighter:0,spray:0,sweep:0,pin:0};
const HOME={rags:F(-210,15,124),fighter:F(8,0,-106)};
/** The whole room the way a step needs it, so any step can be opened on its own. */
const put=(c,s={})=>{const S=c.S;S.set({...BASE,...s});S.refs.rags.position.set(...HOME.rags);S.refs.fighter.position.set(...HOME.fighter);S.refs.fighter.rotation.y=Math.atan2(157,208);c.rig.shade();c.refresh?.()};
/** Change something at once, and draw it. */
const snap=(c,v)=>{c.S.set(v);c.rig.shade();c.refresh?.()};
/** Move numbers from where they are to where they should be. */
const to=(c,ms,v)=>{const a={};for(const k in v)a[k]=c.S.now[k];return c.go(ms,t=>{const e=ease(t),o={};for(const k in v)o[k]=a[k]+(v[k]-a[k])*e;c.S.set(o);c.refresh()},'line')};
const NEW={notExit:0};

Rig.lesson({
 slug:'get-out',title:'When the alarm sounds',watch:'Watch what happens.',
 view:{at:F(-20,44,0),yaw:22,pitch:26,dist:42},
 reads:{way:['Way through',c=>c.S.now.way,0,'in',''],walk:['Walk to it',c=>c.S.now.ext===null?undefined:c.S.walk(),0,'ft',''],alarm:['Alarm',c=>c.S.now.alarm?'on':'off',0,'',''],count:['Counted',()=>'5 of 6',0,'','']},
 build(c){const g=Rig.Gear.getOut();c.S=g.userData;c.rig.add(g);put(c,NEW);Rig.place(c.rig,'stockroom')},
 done:'You got out, and everybody knows it.',
 end:'<p>Know two ways out. Keep them empty, unlocked and lit. Know the plan. When it happens: alarm first, then out. Fight a fire only if you are trained, it is small, and the exit is behind you.</p>',
 stops:[
 {title:'Two ways out',say:'<p>First day in this stock room. You are the one in the yellow shirt, at the packing table. Before you learn the job, learn the way out.</p>',
  scene:{read:[]},view:{at:F(-26,40,-10),yaw:32,pitch:24,dist:44},start:c=>put(c,NEW),
  order:{ask:'Tap the exit closest to you. Then tap the one you use when that one is on fire.',want:['goExitA','goExitB'],hint:'Look for the lit red signs. Start with the closer one.',hints:{goDock:'That door is for trucks. It rolls up, and it needs a motor or a strong back. Look for a lit sign.',goCloset:'There is no sign on that one. Look for a lit sign.',goExitB:'That is an exit. It is farther from you than the other one.'},list:['goExitA','goExitB','goDock','goCloset']},
  async play(c){await to(c,1500,{routeA:1});c.tell('28 feet from your table.');await to(c,900,{doorA:1});await c.wait(1300);await to(c,1700,{routeB:1});c.tell('Fire over there? Turn around. The second way out is 38 feet.');await to(c,900,{doorB:1});await c.wait(2400)},
  why:'<p>A workplace needs <b>at least two ways out</b>, as far apart as is practical, so one fire cannot block both. One is enough only where everybody could still get out safely. A big or crowded place can need more than two.</p>'},

 {title:'Clear the way',say:'<p>A delivery came in. Somebody set it down in the lane to the back exit, “just for a minute.”</p>',
  scene:{read:['way']},view:{at:F(238,42,-96),yaw:-14,pitch:26,dist:20.5},start:c=>put(c,{...NEW,way:8,crew:null}),
  slide:{ask:'Push the pallet until this lane is the way it has to be.',label:'Way through',min:8,max:44,step:1,from:8,best:44,unit:'in',digits:0,on(v,c){snap(c,{way:v})},goal:v=>v>=43.5||(v<28?'Turn sideways and suck in your belly? Not with smoke in the room. More.':'Wide enough to walk, but the pallet is still in the lane. Nothing may stand there. Keep going.')},
  async play(c){snap(c,{way:44});c.tell('All 44 inches are free, and the pallet has its own spot.');await c.wait(2000);await to(c,1200,{routeB:1});await c.wait(1600)},
  why:'<p>Nothing may be put in an exit route, <b>not even for a minute</b>. The path to an exit is never narrower than <b>28 inches</b>, and wider when more people need it. This lane is 44, so all 44 stay free.</p>'},

 {title:'Push and go',say:'<p>Boxes went missing last month. So somebody did something about this door.</p>',
  scene:{read:[]},view:{at:F(232,50,-140),yaw:-4,pitch:6,dist:12.5},start:c=>put(c,{...NEW,chain:1,crew:null}),
  pick:{ask:'Tap what could kill you here.',want:'goChain',hint:'Lean on the bar in your mind. What stops the door?',hints:{goPanic:'That is the good part: lean on it and the door opens. Unless something holds it.',goPane:'You can see what is behind the door. That is good.',goSignB:'The sign is lit and easy to read.',goLight:'That runs on a battery when the power goes out. You want it.',goLeafB:'The door is fine. What keeps it shut?'},list:['goChain','goPanic','goPane','goSignB','goLight']},
  async play(c){snap(c,{chain:0});c.tell('Gone, for good.');await c.wait(1500);await to(c,1300,{doorB:1});c.tell('One push, and it swings out. Nobody needs a key.');await c.wait(2400)},
  why:'<p>From the inside, an exit door opens <b>at any time, with no key, no tool and no trick</b>. It may be locked against people outside. Where more than 50 people can be in the room, or things in it burn very fast or explode, it has to swing out.</p>'},

 {title:'The door that fools you',say:'<p>Smoke gets into the room. You find a wall and feel your way along it. Your hand finds a door.</p>',
  scene:{read:[]},view:{at:F(180,56,-140),yaw:-10,pitch:9,dist:18.5},start:c=>put(c,{...NEW,signB:0,crew:null}),
  pick:{ask:'Tap the door that would trap you.',want:'goCloset',hint:'Two doors, same color. Only one goes outside.',hints:{goExitB:'That one does go outside. Its sign is dark, and we fix that next. Which one goes nowhere?',goSignB:'Good eye, it is dark. We fix that next. Which door goes nowhere?',goPull:'That is the alarm. Which door goes nowhere?',goBins:'You can walk around that. Which door goes nowhere?'},list:['goCloset','goExitB','goPull','goBins']},
  async play(c){snap(c,{notExit:1});c.tell('A supply closet, with one way in. Now it says so.');await c.fly({at:F(130,54,-140),yaw:-8,pitch:5,dist:9.5},1300);await c.wait(1900);await c.fly({at:F(235,74,-140),yaw:-8,pitch:4,dist:11},1500);await c.wait(500);snap(c,{signB:1});c.tell('And this sign gets its light back.');await c.wait(2300);await c.fly({at:F(180,56,-140),yaw:-10,pitch:9,dist:18.5},1200)},
  why:'<p>A door you could mistake for an exit says <b>“Not an Exit”</b> or says what it is, like “Closet.” Every real exit has a sign that reads “Exit,” it is <b>lit</b>, and nothing covers it. If you cannot tell which way to go, more signs point there.</p>'},

 {title:'Read the plan',say:'<p>This is the emergency action plan. It hangs where everybody can read it. Take a minute and do that.</p>',
  scene:{read:[]},view:{at:F(-226,62,-148),yaw:0,pitch:2,dist:8},start:c=>put(c,{plan:0,crew:null}),
  pick:{ask:'One line is not finished. Tap it.',want:'goPlan4',hint:'Which line has nothing written in it?',hints:{goPlan1:'That one says what to do. Look for a line with no answer.',goPlan2:'That one gives you your exit. Look for a line with no answer.',goPlan3:'That one names who stops what. Look for a line with no answer.',goPlan5:'That one says who does it. Look for a line with no answer.',goPlan6:'That one gives you a name. Look for a line with no answer.',goBoard:'Tap the line itself.'},list:['goPlan1','goPlan2','goPlan3','goPlan4','goPlan5','goPlan6']},
  async play(c){snap(c,{plan:1});c.tell('Meet at the green sign. Rosa counts.');await c.wait(3000)},
  why:'<p>If nobody knows where you are, people go looking for you <b>inside a burning building</b>. So the plan says how everybody gets counted. It is written down and kept where you can read it. With <b>10 workers or fewer</b>, the boss may tell it out loud instead.</p>'},

 {title:'Starve the fire',say:'<p>A fire needs something to burn. The conveyor is locked out, and somebody wiped the motor. The oily rags are still on it.</p>',
  scene:{read:[]},view:{at:F(-160,20,118),yaw:-8,pitch:22,dist:18},start:c=>put(c,{waste:1,lock:1}),
  place:{ask:'Put the rags where they belong.',tool:c=>c.S.refs.rags,spots:{can:F(-100,23,130),box:F(-68,16,134),under:F(-160,2,99)},names:{can:'Covered metal can',box:'Cardboard box',under:'Floor under the conveyor'},want:'can',hint:'Where could they burn without lighting anything else?',hints:{box:'Oil on cloth, on top of paper. That is how you build a campfire.',under:'Out of sight is not out of the fire. Dust and boxes land there too.'},turn:(k)=>{const c=Rig.current;snap(c,{lid:k==='can'?1:0})}},
  async play(c){await c.go(500,t=>{c.S.refs.rags.position.set(-100/12,(23-15*t)/12,130/12)},'line');c.S.refs.rags.visible=false;c.rig.shade();await to(c,500,{lid:0});c.tell('Lid shut. It gets emptied at the end of the day.');await c.wait(2400);c.S.refs.rags.visible=false},
  why:'<p>Do not let things that burn <b>pile up</b>. Where flammable liquids are used, OSHA wants waste that can burn in a <b>covered metal can</b>, emptied every day. A fire prevention plan says who looks after this. Your boss has to tell you which fire dangers you work around.</p>'},

 {title:'Read the letters',say:'<p>The motor has an oil leak. Oil is one kind of fire, class <b>B</b>. A machine with the power on is another, class <b>C</b>. Paper and wood are class <b>A</b>.</p>',
  scene:{read:[]},view:{at:F(-166,14,128),yaw:-10,pitch:15,dist:12.4},start:c=>put(c,{oil:1,trio:1}),
  pick:{ask:'The oil catches fire and the motor still has power. Tap the extinguisher that is made for it.',want:'goAbc',hint:'You need two letters on one label.',hints:{goWater:'<b>Never.</b> Water spreads burning oil, and it carries electricity to you.',goMetal:'That powder is for burning metal. Look for two letters.',goMotor:'That is what would burn. What do you put it out with?',goOil:'That is what would burn. What do you put it out with?'},list:['goWater','goAbc','goMetal']},
  async play(c){await c.fly({at:F(-148,12,136),yaw:-6,pitch:8,dist:5.4},1200);c.tell('B for the oil, C for the power. It has both.');await c.wait(2800);snap(c,{trio:0});await c.fly({at:F(-190,12,124),yaw:-12,pitch:20,dist:10},1200);await c.wait(400);snap(c,{oil:0,lock:1});c.tell('Better still: lock it out, fix the leak and wipe it up.');await c.wait(2600)},
  why:'<p><b>A</b>: paper, wood, cloth. <b>B</b>: oil, gas, grease. <b>C</b>: electrical things with the power on. <b>D</b>: metals that burn. The letters on the label have to match the fire. An ABC extinguisher covers the first three.</p>'},

 {title:'How far to walk?',say:'<p>The extinguisher hangs way over by the closet. For a paper fire that would do. But oil is used at this motor, and an oil fire grows fast.</p>',
  scene:{read:['walk']},view:{at:F(-44,20,0),yaw:-4,pitch:44,dist:53},start:c=>put(c,{path:1,you:null,crew:null,ext:c.S.hang(62)}),
  slide:{ask:'Slide it along the back wall until it is close enough for an oil fire.',label:'Walk to it',min:45,max:62,step:1,from:62,best:48,unit:'ft',digits:0,on(v,c){snap(c,{ext:c.S.hang(v)})},goal:v=>v<=50.01||(v>56?'Too far for oil. Bring it closer to the motor.':'Closer, but an oil fire would still get a head start. The limit for oil is 50 feet.')},
  async play(c){snap(c,{ext:8});c.tell('Count the way your feet go, around the conveyor. Not the way a bird flies.');await c.wait(3200)},
  why:'<p>For fires in paper and wood, <b>75 feet</b> of walking at most. From the place where oil or gas could burn, <b>50 feet</b> at most. That is for extinguishers you are meant to use. Each one hangs where you can see it and grab it.</p>'},

 {title:'Is it ready?',say:'<p>Somebody has to look at every extinguisher once a month. Today it is you.</p>',
  scene:{read:[]},view:{at:F(8.5,39,-145),yaw:-4,pitch:4,dist:2.9},start:c=>put(c,{gauge:0,you:null}),
  pick:{ask:'It has one problem. Tap it.',want:'goGauge',hint:'What tells you if there is enough pressure inside?',hints:{goPin:'The pin is in, and the seal is not broken. Good.',goTag:'Serviced in March, and a check for every month. Good.',goHose:'No cracks and nothing stuck in it. Good.',goLabel:'You can read it, and it faces out. Good.',goExt:'Look closer. Check one piece at a time.'},list:['goGauge','goPin','goTag','goHose','goLabel']},
  async play(c){await c.fly({at:F(7,43.5,-144),yaw:-3,pitch:3,dist:1.9},900);c.tell('The needle is in the red. Squeeze the handle and little comes out.');await c.wait(2600);snap(c,{ext:null});c.tell('Out of service. Another one goes up in its place right away.');await c.wait(2000);snap(c,{ext:8,gauge:1});await c.fly({at:F(8.5,37.5,-145),yaw:-4,pitch:4,dist:4},900);c.tell('Needle in the green.');await c.wait(1800)},
  why:'<p>Look at each one <b>every month</b>: in its place, needle in the green, pin and seal there, nothing broken. Once <b>a year</b> it gets a full service. When one goes out for repair, <b>something just as good</b> takes its place.</p>'},

 {title:'What do you do first?',say:'<p>It is a normal afternoon. Then you see it: flames in the waste bin by the totes.</p>',
  scene:{read:['alarm']},view:{at:F(98,40,-20),yaw:-8,pitch:20,dist:31},start:c=>put(c,{fire:1,smoke:.8}),
  pick:{ask:'Tap what you go to first.',want:'goPull',hint:'The others are busy and have no idea. How do they find out?',hints:{goExt:'Maybe later. If it does not work, nobody else knows there is a fire.',goBin:'Do not go near it, and do not carry it. Who else needs to know?',goExitB:'You would be safe. What about the others?',goExitA:'You would be safe. What about the others?',goHorn:'Yes, that has to go off. What sets it off?',goYou:'That is you. Where do you go?'},list:['goPull','goExt','goBin','goExitB']},
  async play(c){snap(c,{you:[30,-112,2.5]});await c.fly({at:F(62,62,-146),yaw:-6,pitch:6,dist:8.5},1300);await c.wait(400);snap(c,{alarm:1});c.tell('Pull it down. Now everybody knows.');await c.wait(2400);snap(c,{crew:'lane',doorA:1,you:[-10,-40,-2]});await c.fly({at:F(-150,40,20),yaw:32,pitch:24,dist:27},1700);c.tell('Everybody walks to an exit. Nobody stops for a coat.');await c.wait(2600)},
  why:'<p><b>Alarm first.</b> It warns people who cannot see the fire, and it gets help on the way while the fire is small. Your boss has to show you how to report a fire here. In a shop of 10 or fewer, a loud shout is allowed, as long as everybody can hear it.</p>'},

 {title:'Where do you stand?',say:'<p>The alarm is on and people are leaving. The fire is still small and only in the bin. The plan names you, and you had your training this year. <b>All of that has to be true</b>, or you leave too.</p>',
  scene:{read:[]},view:{at:F(130,26,62),yaw:-8,pitch:36,dist:21},start:c=>put(c,{fire:1,smoke:.6,alarm:1,doorA:1,crew:null,you:null,ext:null,fighter:1}),
  place:{ask:'You have the extinguisher. Take your place.',tool:c=>c.S.refs.fighter,home:F(40,0,-40),spots:{lane:F(82,0,86),corner:F(246,0,112),close:F(160,0,70)},names:{lane:'On the open side, a few steps away',corner:'In the corner behind the bin',close:'Right over the bin'},want:'lane',hint:'If it does not go out, how do you leave?',hints:{corner:'Now the fire stands between you and the way out. If it grows, you are stuck.',close:'Too close. Heat and smoke hit your face, and the blast can throw burning paper around.'},grip:'Drag me',turn:(k,m)=>{m.rotation.y={lane:Math.atan2(83,16),corner:Math.atan2(-81,-10),close:Math.atan2(5,32)}[k]??Math.atan2(125,142)}},
  async play(c){const S=c.S;await to(c,900,{routeA:1});c.tell('The way out is behind you. Now you may try.');await c.wait(1800);await c.fly({at:F(122,34,96),yaw:-4,pitch:14,dist:11.5},1200);snap(c,{pin:1});c.tell('<b>Pull</b> the pin.');await c.wait(1700);c.tell('<b>Aim</b> low, where the fire starts.');await c.wait(1700);await to(c,400,{spray:1});c.tell('<b>Squeeze</b> the handle.');await c.wait(1400);c.tell('<b>Sweep</b> from side to side.');await c.go(3200,t=>{S.set({sweep:Math.sin(t*12.6),fire:Math.max(0,1-t*1.15),smoke:.6-.45*t})},'line');await to(c,500,{spray:0,sweep:0,smoke:0});c.tell('Step back and keep your eyes on it. It can flare up again.');const m=S.refs.fighter,x=m.position.x,z=m.position.z;c.fly({at:F(116,34,94),yaw:-4,pitch:14,dist:14},1200);await c.go(1200,t=>{const e=ease(t);m.position.set(x-1.6*e,0,z-.3*e)},'line');await c.wait(1500)},
  why:'<p>Try <b>one extinguisher</b>, with the exit <b>behind you</b>. It does not last long. If the fire is still burning, or smoke fills the room, or you are not sure, get out. If your plan says everybody leaves, then you leave too, even with an extinguisher next to you.</p>'},

 {title:'Somebody is missing',say:'<p>Outside, at the green sign. Rosa has the list and counts. There should be six of you. There are five. Luis is not here.</p>',
  scene:{read:['count']},view:{at:F(-640,46,90),yaw:-24,pitch:13,dist:20},start:c=>put(c,{alarm:1,doorA:1,crew:'out',you:[-632,132,3.05]}),
  ask:{q:'You think he was in the supply closet. What do you do?',a:['Run in and get him. It is only a minute.','Tell Rosa and the firefighters where you saw him last','Wait a while. He is probably on a break.'],c:1,why:['Then two people are missing, and the firefighters have to look for both.','','If he is not on a break, every minute counts. Say it now.']},
  async play(c){await c.fly({at:F(-640,58,84),yaw:-14,pitch:10,dist:15},1400);c.tell('A name and the last place you saw him. That tells the firefighters where to look.');await c.wait(3400)},
  why:'<p>Go to the meeting point, <b>get counted, and stay there</b> until the person in charge lets you go back in. Rescue is for people who are trained for it and named in the plan. Your job is to say who is missing and where they were.</p>'}
 ]});
})();
