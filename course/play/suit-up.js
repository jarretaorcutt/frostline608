// needs: gear/people place gear/osha-suit-up
/* Suit up: picking, checking and wearing protective gear in a maintenance shop. A lesson of the OSHA 10 tutor, general industry. */
(function(){
'use strict';
const F=(x,y,z)=>[x/12,y/12,z/12],near=(v,a,b)=>v>=a-1e-6&&v<=b+1e-6,ease=t=>t*t*(3-2*t);
const BASE={bench:null,gone:[],tags:0,redTag:0,doors:1,run:1,hours:0,meter:1,grind:0,chip:0,pump:0,man:null,pose:'stand',wear:[],visor:0,trainer:null,pull:0,plug:0,swell:0};
const put=(c,s={})=>{c.S.set({...BASE,...s});c.S.goggles.visible=false;c.rig.shade();c.refresh?.()};
/** Move numbers from where they are to where they should be. */
const to=(c,ms,v)=>{const a={};for(const k in v)a[k]=c.S.now[k];return c.go(ms,t=>{const e=ease(t),o={};for(const k in v)o[k]=a[k]+(v[k]-a[k])*e;c.S.set(o);c.refresh();c.rig.shade()},'line')};
const set=(c,v)=>{c.S.set(v);c.refresh();c.rig.shade()};
const BENCH={at:F(-80,39.5,-42),yaw:-4,pitch:22,dist:4.9},ROW={at:F(-80,41,-42),yaw:-2,pitch:20,dist:8.6},WHEEL=[-16.4,-29,Math.PI/2],PUMP=[116,-38,Math.PI/2],READY=['goggles','shield','gloves','apron','boots'];

Rig.lesson({
 slug:'suit-up',title:'Suit up',watch:'Watch what happens.',
 view:{at:F(70,48,-30),yaw:-8,pitch:9,dist:24},
 reads:{db:['Sound here',c=>c.S.db()||undefined,0,'dBA',''],hours:['Time in the noise',c=>c.S.now.hours,2,'h',''],dose:['Of the daily limit',c=>c.S.dose(),0,'%',c=>c>100?'bad':'good']},
 build(c){const g=Rig.Gear.oszShop();c.S=g.userData;c.rig.add(g);put(c);Rig.place(c.rig,'oszShop');c.rig.tick((dt,t)=>c.S.tick(dt,t))},
 done:'You picked it, checked it and put it on.',
 end:'<p>Look for the hazard. Fix it if you can. Then match the gear to what is left, check it, and wear it right. If it does not fit, or you were never shown how, stop and ask.</p>',
 stops:[
 {title:'Look before you dress',say:'<p>First day in the repair shop. There is a whole wall of gear. Do not take any of it yet. First find out what could hurt you here.</p>',
  scene:{read:[]},view:{at:F(44,48,-34),yaw:-6,pitch:9,dist:29},start:c=>put(c,{doors:0}),
  order:{ask:'Walk from left to right. Tap the three things that could hurt you.',want:['oszGrinder','oszBox','oszDrum'],hint:'Go from left to right, and skip what is there to help you.',hints:{oszWall:'That gear is the answer. What is the question? Look for what could hurt you.',oszBench:'Nothing on it moves or spills. Look farther right.',oszEyewash:'That one is there to help you. Which thing next to it could you need it for?',oszDoors:'You are close. What is behind those doors?',oszNoise:'That is the noise. Tap the machine that makes it.'},list:['oszGrinder','oszBox','oszDrum','oszEyewash','oszBench']},
  async play(c){await c.fly({at:F(8,46,-30),yaw:-30,pitch:12,dist:8},1500);c.tell('The wheel throws bits of metal and stone. Eyes and face.');await c.wait(2600);await c.fly({at:F(82,36,-40),yaw:-14,pitch:10,dist:10},1300);c.tell('Loud enough to harm your hearing. Ears.');await c.wait(2400);await c.fly({at:F(142,28,-34),yaw:-14,pitch:12,dist:9},1300);c.tell('It burns skin and eyes. Eyes, face, hands and body.');await c.wait(2600)},
  why:'<p>Your employer has to do this walk before picking any gear, and has to put it <b>in writing</b>. It is called a hazard assessment. Without it, gear is a guess. You see the shop every day, so speak up when something is missing from the list.</p>'},

 {title:'Fix it first',say:'<p>The compressor sits in a box made to hold the noise in. Even so, it is 100 dBA out here. That is a sound level, and 100 is a lot. The boss says: “Take some earplugs.”</p>',
  scene:{read:['db']},view:{at:F(80,46,-36),yaw:-16,pitch:9,dist:13},start:c=>put(c,{doors:0}),
  pick:{ask:'Something comes before earplugs. Tap what you would fix first.',want:'oszDoors',hint:'What was built to keep this noise in?',hints:{oszBox:'Right place. Why does the box not work?',oszMeter:'It only tells you the number. What would bring the number down?',oszNoise:'Yes, that has to get smaller. What lets it out?',oszClock:'Less time helps. But what would make it quieter for everyone?',oszGrinder:'It is switched off. Where does the noise come from?'},list:['oszDoors','oszMeter','oszClock','oszGrinder']},
  async play(c){await to(c,2000,{doors:1});c.tell('From 100 down to 88, for everyone in the shop.');await c.wait(3000)},
  why:'<p>Gear comes <b>last</b>. It only helps the person who wears it, and only while it is worn right. So first get rid of the hazard, or lock it away from people. For noise and for bad air, OSHA says this outright.</p>'},

 {title:'Chips come from the side',say:'<p>You have to grind the edge off a steel bar. Bits fly off the wheel, hit the guard or the wall, and bounce.</p>',
  scene:{read:[]},view:{...BENCH,dist:4.1},start:c=>put(c,{bench:'eyes'}),
  pick:{ask:'Tap the pair that works at the wheel.',want:'oszSafe',hint:'Look at each pair from the side.',hints:{oszPlain:'Those are made to read with. Look at the gap at the side.',oszSun:'Dark is not strong, and the sides are open.',oszWall:'Pick from the bench. Compare the sides.',oszBench:'Pick one of the three pairs. Compare the sides.'},list:['oszSafe','oszPlain','oszSun']},
  async play(c){c.S.set({bench:null,man:WHEEL,pose:'work',wear:['glasses','plugs','shoes']});c.refresh();await c.fly({at:F(-4,50,-26),yaw:-14,pitch:8,dist:7.6},1700);c.tell('Guards on, rest set close to the wheel, bare hands kept back from it.');await c.wait(2200);await to(c,900,{grind:1});await c.wait(900);await c.fly({at:F(-13,60,-28),yaw:4,pitch:4,dist:3.6},1600);await to(c,1300,{chip:1});c.tell('This one came from the side. The glasses go around the corner of the eye.');await c.wait(2800)},
  why:'<p>When things fly, eye protection needs <b>side protection</b>. Side pieces that clip on are fine if they are made for safety glasses. If you wear prescription glasses, you need safety glasses with your lenses in them, or a pair that fits over your own.</p>'},

 {title:'Splash is different',say:'<p>Next job: pump cleaner from the drum into a pail. The label shows a hand being eaten by drops. Liquid runs and creeps. It gets behind safety glasses from above and below.</p>',
  scene:{read:[]},view:BENCH,start:c=>put(c,{bench:'splash'}),
  order:{ask:'You need two things for your eyes and face. Tap them in the order you put them on.',want:['oszGoggles','oszShield'],hint:'Start with what seals around the eyes.',hints:{oszSafe:'They stop chips. But liquid runs in around the edges. What seals to your skin?',oszShield:'You need that one, but it goes on last. It is open at the bottom, so what goes on under it?',oszBench:'Tap the gear on the bench.',oszWall:'Tap the gear on the bench.'},list:['oszGoggles','oszShield','oszSafe']},
  async play(c){c.S.set({bench:null,man:[112,-14,.5],pose:'stand',wear:['goggles','apron','boots']});c.refresh();await c.fly({at:F(114,58,-14),yaw:-2,pitch:4,dist:5},1800);c.tell('Goggles first. They touch your skin all the way around.');await c.wait(2300);c.S.set({wear:['goggles','shield','apron','boots'],visor:1});c.refresh();await to(c,900,{visor:0});c.tell('Then the shield, for the rest of your face.');await c.wait(2200);await c.fly({at:F(176,50,-44),yaw:-8,pitch:8,dist:11},1500);c.tell('And before you open the drum: here is the eyewash. Nothing stands in the way.');await c.wait(2600)},
  why:'<p>Safety glasses are for things that fly. <b>Goggles</b> are for things that splash. A face shield is never worn alone: it always goes over goggles or safety glasses. Where something can burn eyes or skin this badly, water to rinse with has to be right there in the work area.</p>'},

 {title:'Which glove?',say:'<p>Four pairs on the bench. All of them are “work gloves” to somebody. Only one of them is right for this cleaner.</p>',
  scene:{read:[]},view:{at:F(-81,43,-44),yaw:-2,pitch:21,dist:7.6},start:c=>put(c,{bench:'gloves'}),
  pick:{ask:'Read section 8 of the data sheet. Then tap the right pair.',want:'oszNitrile',hint:'Look for the yellow part of the sheet.',hints:{oszLeather:'Good for rough metal. But leather soaks up the cleaner and holds it on your skin.',oszCotton:'Liquid goes straight through cotton.',oszLatex:'Thin, short and easy to tear. What does the sheet say about the cuff?',oszSheet:'That is where the answer is. Now tap the pair it names.',oszWall:'Pick from the bench.'},list:['oszLeather','oszLatex','oszNitrile','oszCotton']},
  async play(c){c.S.set({bench:null,man:PUMP,pose:'work',wear:READY,trainer:null});c.refresh();await c.fly({at:F(126,44,-30),yaw:-18,pitch:9,dist:8.4},1800);c.tell('Gloves, goggles, shield, apron, boots. Now you can pump.');await c.wait(1500);await to(c,3200,{pump:.97});await to(c,300,{pump:1});c.tell('Slowly, into a pail with its own label.');await c.wait(2200)},
  why:'<p>No glove stops everything. The employer picks the glove for <b>this chemical, this job and this much time</b>, and the data sheet is where to look. A glove that lets the liquid in also holds it on your skin.</p>'},

 {title:'How long in the noise?',say:'<p>The fan in the sound box broke. Until it is fixed, the doors stay open, and it is <b>100 dBA</b> here again. OSHA’s limit is 8 hours a day at 90. For every 5 more, the time is cut in half.</p>',
  scene:{read:['db','hours','dose']},view:{at:F(82,58,-42),yaw:-6,pitch:7,dist:12.5},start:c=>put(c,{doors:0,hours:8}),
  slide:{ask:'How long can someone be here before the day’s limit is used up? Set the clock.',label:'Hours here',min:.5,max:8,step:.5,from:8,best:2,unit:'h',digits:1,on(v,c){c.S.set({hours:v})},goal:v=>near(v,2,2)||(v>2?'Too long. 90 gives you 8 hours and 95 gives you 4. What about 100?':'There is a little more time than that. 90 is 8 hours, 95 is 4. And 100?')},
  async play(c){set(c,{hours:2});c.tell('90 is 8 hours. 95 is 4. 100 is only 2.');await c.wait(2600);c.S.set({man:[50,0,.5],pose:'stand',wear:['glasses','muffs','shoes']});c.refresh();await c.fly({at:F(66,50,-24),yaw:-6,pitch:7,dist:10.5},1500);c.tell('So the fan gets fixed today. Until then, ears covered from the first minute.');await c.wait(2800)},
  why:'<p>At 100 dBA the limit is <b>2 hours</b> a day. Help starts sooner. If your noise averages <b>85</b> or more over 8 hours, your employer has to offer ear protection you can choose from, a hearing test every year, and training. The ear protection and the tests cost you nothing.</p>'},

 {title:'Get the plug in',say:'<p>This ear is cut open so you can see inside. The foam plug has been rolled thin, with clean hands. But the canal has a bend, and the plug will not go around it.</p>',
  scene:{read:[]},view:{at:F(-82,44,-46),yaw:-34,pitch:9,dist:4.2},start:c=>put(c,{bench:'ear'}),
  slide:{ask:'Reach over your head with the other hand. Pull the ear up and back until the canal is straight.',label:'Pull',min:0,max:100,step:5,from:0,best:100,unit:'%',on(v,c){c.S.set({pull:v/100})},goal:v=>v>=90||'Look at the canal. There is still a bend in it. Pull more.'},
  async play(c){set(c,{pull:1});await c.wait(500);c.tell('Now it slides in.');await to(c,1700,{plug:1});c.tell('Hold it there with a finger while the foam opens up.');await to(c,3400,{swell:1});c.tell('It fills the canal, and much less sound gets through.');await c.wait(2400)},
  why:'<p><b>Roll, pull, hold.</b> When it is right, most of the foam is inside the ear. Test it: cup your hands tight over your ears. If that makes things a lot quieter, the plug is not sealing. Take it out and start again.</p>'},

 {title:'Before the respirator',say:'<p>Next month there is dust that the fans cannot catch. You will need a respirator: a tight mask that cleans the air you breathe in. Three things on the bench, and the order matters.</p>',
  scene:{read:[]},view:{...BENCH,dist:5.7},start:c=>put(c,{bench:'lungs'}),
  order:{ask:'What comes first, second and third? Tap them.',want:['oszForm','oszFit','oszMask'],hint:'Is your body ready? Does it fit? Only then you work in it.',hints:{oszMask:'You wear it at work only after two other things are done. What are they?',oszFit:'Not yet. Breathing through a filter is hard work. Who has to say that you can do that?',oszForm:'You already have that one. What comes now?',oszBench:'Tap the things on the bench.',oszWall:'Tap the things on the bench.'},list:['oszForm','oszFit','oszMask']},
  async play(c){c.S.set({bench:null,man:[-84,-6,.25],pose:'stand',wear:['mask','hood']});c.refresh();await c.fly({at:F(-84,60,-6),yaw:-6,pitch:4,dist:5},1700);c.tell('In the hood, somebody sprays a sweet or bitter mist. Taste it, and the mask leaks.');await c.wait(3400)},
  why:'<p>A mask makes your heart and lungs work harder. So a <b>doctor</b> or another licensed health worker clears you first. Then comes the <b>fit test</b>, with the same make, model and size that you will wear, and again every year. You also get training before you use it at work, and every year after that.</p>'},

 {title:'What breaks the seal?',say:'<p>A coworker wears the same mask. Cleared by the doctor, fit test passed in spring, new filters. Now it is fall, and the mask would leak.</p>',
  scene:{read:[]},view:{at:F(-84,61,-6),yaw:-20,pitch:2,dist:2.9},start:c=>put(c,{man:[-84,-6,.25],pose:'stand',wear:['beard','shoes']}),
  pick:{ask:'Tap what breaks the seal.',want:'oszBeard',hint:'The edge of the mask goes over the nose, down the cheeks and under the chin.',hints:{oszYou:'Close. What is on the skin where the edge of the mask has to touch?',oszWall:'Look at the face.'},list:['oszBeard','oszYou','oszWall']},
  async play(c){c.S.set({wear:['shoes']});c.refresh();c.tell('Clean shaven, where the mask touches.');await c.wait(2000);c.S.set({wear:['mask','shoes']});c.refresh();c.tell('Mask on, both straps.');await c.wait(1900);c.S.set({pose:'chin'});c.refresh();c.tell('Hand over the valve. Breathe out gently. It should push out a little, and no air should hiss at the edges.');await c.wait(4200)},
  why:'<p>Air takes the easy way in. Hair under the edge is a gap, so with a tight mask <b>no hair may lie under the seal</b>. Then check the seal <b>every single time</b> you put the mask on. That check does not replace the yearly fit test.</p>'},

 {title:'Look it over',say:'<p>Today you help take steel pipe down from the high rack. Something could fall on your head or your feet. You go and get your gear.</p>',
  scene:{read:[]},view:{at:F(-78,42,-42),yaw:-4,pitch:18,dist:7},start:c=>put(c,{bench:'head'}),
  pick:{ask:'One piece here must not be used. Tap it.',want:'oszHatBad',hint:'Look at every surface for lines that should not be there.',hints:{oszHat:'Turn it in your mind: smooth shell, straps in place. Look at the others.',oszShoes:'The toe caps are fine, and the soles are whole.',oszGoggles:'Clear lens, soft edge, good strap. Look at the others.',oszWall:'Look at the things on the bench.',oszBench:'Look at the things on the bench.'},list:['oszHat','oszHatBad','oszShoes','oszGoggles']},
  async play(c){set(c,{redTag:1});c.tell('It gets a tag, and it does not go back on the wall.');await c.wait(2400);c.S.set({gone:['oszHatBad']});c.refresh();await c.wait(900);c.S.set({bench:null,gone:[],man:[-128,12,-.5],pose:'stand',wear:['glasses','hat','shoes'],redTag:0});c.refresh();await c.fly({at:F(-152,62,-20),yaw:24,pitch:6,dist:13},1900);c.tell('Good hat, hard toes. And nobody stands right under the load.');await c.wait(2700)},
  why:'<p><b>Hard hat</b> where something could fall on your head. <b>Safety shoes</b> where something could fall on your feet, roll over them or come up through the sole. Broken gear must not be used at all. A cracked shell may not hold when you need it.</p>'},

 {title:'Who pays?',say:'<p>Everything on this bench is needed for the job. Somebody has to buy it.</p>',
  scene:{read:[]},view:ROW,start:c=>put(c,{bench:'pay',tags:1}),
  pick:{ask:'For one of these, the boss may tell you to pay. Tap it.',want:'oszShoes',hint:'Which one could you also wear on the way home?',hints:{oszNitrile:'Nobody wears those at home. The boss buys them.',oszGoggles:'They are for this job only. The boss buys them.',oszMuffs:'The noise belongs to the shop. The boss pays.',oszMask:'The boss pays for that, and for the doctor and the fit test too.',oszWall:'Pick one from the bench.',oszBench:'Pick one from the bench.'},list:['oszNitrile','oszGoggles','oszShoes','oszMuffs','oszMask']},
  async play(c){set(c,{tags:2});c.tell('Four are always on the boss. Plain safety shoes may be on you.');await c.wait(3000)},
  why:'<p>The rule: gear that OSHA asks for is <b>free for you</b>. There are a few exceptions. The main ones are plain safety-toe shoes and plain prescription safety glasses, if you are allowed to wear them outside of work. Your boss may still choose to pay for those. Ask.</p>'},

 {title:'The last piece',say:'<p>Back to the drum. Apron, boots, gloves, and the shield is still up. Your trainer is watching. Before you do this job, you have to show that you can wear all of it right.</p>',
  scene:{read:[]},view:{at:F(116,62,-14),yaw:-4,pitch:4,dist:4.7},start:c=>{put(c,{man:[106,-12,.3],pose:'stand',wear:['shield','gloves','apron','boots'],visor:1,trainer:[58,-4,.75]});c.S.goggles.position.set(...F(126,54,2));c.S.goggles.rotation.set(0,.2,0);c.S.goggles.visible=true},
  place:{ask:'You still have the goggles in your hand. Drag them to where they belong.',tool:c=>c.S.goggles,home:F(126,54,2),grip:'Goggles',spots:{eyes:F(107.3,63.4,-8),head:F(106.6,70.6,-10),hook:F(133,65,-57)},names:{eyes:'Over your eyes',head:'Up on your forehead',hook:'Back on the wall hook'},want:'eyes',turn:(k,t)=>{t.rotation.y=k==='hook'?0:.3},hints:{head:'Up there they protect nothing. Where would a drop do the most harm?',hook:'The shield alone is not enough. It is open at the bottom and at the sides.'}},
  async play(c){c.S.goggles.visible=false;set(c,{wear:['goggles','shield','gloves','apron','boots']});await c.wait(900);await to(c,1100,{visor:0});c.tell('Goggles, then the shield down.');await c.wait(1700);await c.fly({at:F(92,46,-14),yaw:-4,pitch:6,dist:10.5},1700);c.tell('“What is it for? What can it not do? Show me how you take it off.”');await c.wait(3400)},
  why:'<p>Before you work in protective gear, you get trained: when you need it, which kind, how to put it on and take it off, what it <b>cannot</b> do, and how to care for it. Then you have to <b>show it</b>. If the job or the gear changes, you get trained again.</p>'}
 ]});
})();
