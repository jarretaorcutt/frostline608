// needs: gear/people place gear/osha-whats-in-the-bottle
/* What is in the bottle? Labels, pictures and data sheets in a utility room. A lesson of the OSHA 10 tutor, general industry. */
(function(){
'use strict';
const F=(x,y,z)=>[x/12,y/12,z/12],ease=t=>t*t*(3-2*t);
const BASE={bleach:1,floor:1,mystery:0,win:1,acid:[-80,15.4,-32],sprays:0,labB:0,label:0,binder:'rack',book:0,card:'',at:[0,36,-30,1],got:[],names:0,glove:0,goggle:0,you:null,mate:null,pail:0,fan:0,haze:0,gas:0,ways:0,drum:0,list:0,spill:0,door:1,board:0,put:[],mop:0,ask:0,nums:0};
const put=(c,s={})=>{c.S.set({...BASE,...s});c.rig.shade();c.refresh?.()};
/** Move numbers from where they are to where they should be. */
const to=(c,ms,v)=>{const a={};for(const k in v)a[k]=Array.isArray(v[k])?c.S.now[k].slice():c.S.now[k];return c.go(ms,t=>{const e=ease(t),o={};for(const k in v)o[k]=Array.isArray(v[k])?v[k].map((q,i)=>a[k][i]+(q-a[k][i])*e):a[k]+(v[k]-a[k])*e;c.S.set(o);c.refresh()},'line')};
const AIR=['Thick','Some','A little','Almost none'],HAZE=[1,.62,.3,.06],SPEED=['Off','Low','Medium','High'];
const START={mystery:1};
const SPILL={bleach:0,win:0,spill:1,mate:[40,14,-75],mop:1},MATE=[158,16,-24];

Rig.lesson({
 slug:'whats-in-the-bottle',title:'What is in the bottle?',watch:'Watch what happens.',
 view:{at:F(-10,48,-20),yaw:-18,pitch:10,dist:17},
 reads:{air:['Vapor in the room',c=>AIR[Math.round(c.S.now.fan)],0,'',''],fan:['Fan',c=>SPEED[Math.round(c.S.now.fan)],0,'','']},
 build(c){const g=Rig.Gear.hazRoom();c.S=g.userData;c.rig.add(g);c.S.attach(c.rig);put(c,START);Rig.place(c.rig,'hzCloset')},
 done:'You can read the bottle, the label and the sheet.',
 end:'<p>No label, no use. Read the word and the picture. Then let the data sheet tell you what to wear, where to store it and what to do when it goes wrong.</p>',
 stops:[
 {title:'The bottle with no name',say:'<p>First day. You are sent to the utility room for a cleaner.</p>',
  scene:{read:[]},view:{at:F(-16,42,-24),yaw:-10,pitch:9,dist:7.6},start:c=>put(c,START),
  pick:{ask:'Tap the bottle you must not use.',want:'hzMystery',hint:'Which one tells you nothing?',hints:{hzBleach:'Strong stuff, but it says what it is and what it does.',hzFloor:'This one has a name, a word and a picture.',hzWin:'This spray bottle has a label.'},list:['hzMystery','hzBleach','hzFloor','hzWin']},
  async play(c){await c.fly({at:F(6,41,-23),yaw:-14,pitch:8,dist:3},1500);c.tell('No name. No word. No picture. Do not sniff it to find out.');await c.wait(2800);c.S.set({ask:1});c.tell('Mark it, and get your supervisor. Nobody guesses.');await c.fly({at:F(-16,42,-24),yaw:-10,pitch:9,dist:7.6},1300);await c.wait(1300)},
  why:'<p>A bottle that holds a hazardous chemical needs a <b>label</b>: what it is, and what it can do to you. No label means you do not use it, move it to another bottle or pour it out. Ask.</p>'},

 {title:'How bad is it?',say:'<p>This jug came from the factory. A label on a shipped chemical has <b>six parts</b>.</p>',
  scene:{read:[]},view:{at:F(-80,23,-27),yaw:-5,pitch:7,dist:3.1},start:c=>put(c),
  pick:{ask:'One of the six is a single word that tells you how bad it can get. Tap it.',want:'hzLblWord',hint:'It is one word, in big letters.',hints:{hzLblName:'That is the name of the product.',hzLblPic:'That shows the kind of danger. Look for a word.',hzLblHaz:'That says what it does to you. The word you want is shorter.',hzLblDo:'That tells you how to stay safe. Look higher.',hzLblWho:'That is who made it. Look higher.'},list:['hzLblWord','hzLblName','hzLblPic','hzLblHaz','hzLblDo','hzLblWho']},
  async play(c){c.S.set({nums:1});c.tell('Name, word, harm, picture, advice, maker. That makes six.');await c.wait(4200)},
  why:'<p>There are only two signal words. <b>Danger</b> is for the worse hazards. <b>Warning</b> is for the less severe ones. A label never carries both. Warning still means you can get hurt.</p>'},

 {title:'Eight pictures',say:'<p>OSHA requires these eight. Each one is a different kind of harm.</p>',
  scene:{read:[]},view:{at:F(134,75,-43),yaw:4,pitch:2,dist:6.6},start:c=>put(c),
  order:{ask:'Tap four, in this order: it catches fire, it eats into skin, a small dose can kill, it can harm you for years.',want:['hzPic_flame','hzPic_corr','hzPic_skull','hzPic_health'],list:['flame','oxid','excl','gas','corr','skull','health','bomb'].map(k=>'hzPic_'+k),
   hint:'Look at what is drawn.',hints:{hzPic_oxid:'The flame sits on a circle. That one feeds a fire. What burns by itself?',hzPic_excl:'That one is for milder harm, like sore eyes or a rash.',hzPic_gas:'That is gas under pressure.',hzPic_bomb:'That one can explode.',hzPic_flame:'That one catches fire.',hzPic_corr:'Look close: something drips on a hand and eats it.',hzPic_skull:'That one is the fast poison.',hzPic_health:'A person, with the harm inside the chest. That is the slow one.'},
   on(n,c){const k=n.slice(6);if(!c.S.now.got.includes(k))c.S.set({got:[...c.S.now.got,k]})}},
  async play(c){await c.wait(500);c.S.set({names:1});c.tell('Now all eight have their names.');await c.wait(3600)},
  why:'<p>The <b>flame</b> burns. <b>Corrosion</b> eats skin, eyes and metal. The <b>skull</b> can poison you fast. The <b>health hazard</b> can mean cancer, bad lungs or harm to an unborn child. The exclamation mark is the milder one, not the safe one.</p>'},

 {title:'You fill a bottle',say:'<p>You poured floor cleaner into two spray bottles. You have one new label.</p>',
  scene:{read:[],tags:{hzSprayA:'You empty it today',hzSprayB:'For the night crew'}},view:{at:F(-10,43,-22),yaw:-6,pitch:9,dist:6.2},start:c=>put(c,{bleach:0,win:0,sprays:1,label:1}),
  place:{ask:'Put the label on the bottle that has to have one.',tool:c=>c.S.loose,home:F(-26,51.5,-16),spots:{maker:F(-22,41,-20),mine:F(-4,41,-20),night:F(14,41,-20)},want:'night',grip:'Drag me',hint:'Who will pick it up without knowing what is in it?',names:{maker:'The gallon jug',mine:'The blue bottle, which you empty today',night:'The red bottle, for the night crew'},hints:{maker:'The jug still has the label of its maker.',mine:'You filled it, only you use it, and it is empty before you go home.'}},
  async play(c){c.S.set({label:0,labB:1});await c.fly({at:F(14,41,-22),yaw:-10,pitch:7,dist:2.8},1500);c.tell('Now the night crew knows what it is and what it does.');await c.wait(3200)},
  why:'<p>There is <b>one exception</b>. A bottle you fill from a labeled jug needs no label if only <b>you</b> use it, it stays with you, and you use it up <b>this shift</b>. Hand it over, or leave it for tomorrow, and it needs a label. The safe habit is to label every bottle.</p>'},

 {title:'The sheet behind the label',say:'<p>Floor cleaner got in your coworker’s eyes. They are at the eyewash, rinsing already. You open the data sheet.</p>',
  scene:{read:[]},view:{at:F(-20,43.6,-23),yaw:0,pitch:20,dist:3.2},start:c=>put(c,{bleach:0,floor:0,win:0,book:1}),
  pick:{ask:'Tap the section that says how to help.',want:'hzS4',hint:'You need help for a person who is hurt.',hints:{hzS1:'That gives the name, the maker and a phone number.',hzS2:'That says what it can do. Now you need what to do about it.',hzS5:'That is for a fire.',hzS6:'That is for a chemical on the floor.',hzS8:'That would have kept it out of the eyes. Now you need help after the fact.',hzS11:'That is about long-term harm, and it is written for experts.'},list:['hzS4','hzS2','hzS6','hzS8','hzS11']},
  async play(c){c.S.set({book:2,card:'s4',at:[0,36.4,-14,1.15]});await c.fly({at:F(-8,43.6,-18),yaw:4,pitch:12,dist:4.6},1300);c.tell('Section 4. Rinse first, read while the water runs.');await c.wait(3600)},
  why:'<p>Every data sheet has the same <b>16 sections in the same order</b>. First aid is always <b>Section 4</b>. Fire is 5, spills are 6, storage is 7, what to wear is 8. Learn those five and you can find help fast.</p>'},

 {title:'What do you wear?',say:'<p>Your turn to mix the floor cleaner. Its page stands on the counter. On the wall hang leather, nitrile and cotton gloves, from left to right.</p>',
  scene:{read:[]},view:{at:F(6,51.5,-34),yaw:-3,pitch:4,dist:6.3},start:c=>put(c,{bleach:0,floor:0,win:0,card:'s8',at:[6,36.4,-24,.98]}),
  order:{ask:'Read Section 8. Tap the right gloves, then the right eye protection.',want:['hzNitrile','hzGoggles'],list:['hzNitrile','hzLeather','hzCotton','hzGoggles','hzGlasses'],hint:'Section 8 names both.',hints:{hzLeather:'Leather soaks up liquid.',hzCotton:'Cotton holds the liquid against your skin.',hzGlasses:'Those are open at the top and the sides. A splash gets in.',hzNitrile:'Those are the gloves. You need them first, then your eyes.',hzGoggles:'Right for your eyes. Gloves come first here.'},
   on(n,c){c.S.set(n==='hzNitrile'?{glove:1}:{goggle:1})}},
  async play(c){c.S.set({you:[36,-2,-22]});c.rig.shade();await c.fly({at:F(34,50,-2),yaw:-20,pitch:4,dist:7},1500);c.tell('Blue gloves, sealed goggles. Now open the jug.');await c.wait(3200)},
  why:'<p><b>Section 8</b> tells you what to wear for this chemical. No glove stops everything, so the sheet names the material. Goggles seal all the way around. Your employer picks the gear for the job and shows you how to use it.</p>'},

 {title:'Where are the sheets?',say:'<p>You just used the binder. Now it needs a place, and everybody on every shift may need it in a hurry.</p>',
  scene:{read:[]},view:{at:F(136,58,-32),yaw:6,pitch:5,dist:10},start:c=>put(c,{binder:[92,20,16]}),
  place:{ask:'Put the binder where it belongs.',tool:c=>c.S.binder,home:F(96,26,4),spots:{high:F(134,97,-36),file:F(168,54,-28),rack:F(114,39.2,-39)},want:'rack',names:{high:'The shelf up high',file:'The locked office cabinet',rack:'The holder by the door'},hint:'Think of 3 in the morning, with the boss at home.',hints:{high:'You would need a ladder first.',file:'It is locked at night, and only the boss has the key.'}},
  async play(c){c.S.set({binder:'rack'});await c.fly({at:F(114,50,-38),yaw:8,pitch:5,dist:4.6},1400);c.tell('No key, no ladder, nobody to ask.');await c.wait(3000)},
  why:'<p>You must be able to get to the data sheets <b>during your whole shift, while you are in your work area</b>. A computer or a phone is fine if nothing stops you: no password you do not have, no dead battery. If you cannot find a sheet, ask for it before you use the chemical.</p>'},

 {title:'Two that must not meet',say:'<p>A driver left the acid cleaner on the counter. The jug beside it is bleach.</p>',
  scene:{read:[],tags:{hzBleach:'Bleach'}},view:{at:F(-48,42,-26),yaw:-8,pitch:9,dist:11.4},start:c=>put(c,{floor:0,win:0,acid:[-46,35.8,-23]}),
  place:{ask:'Put the acid cleaner where it should live.',tool:c=>c.S.acid,home:F(-46,35.8,-20),spots:{beside:F(-4,36,-22),above:F(-24,63,-34),stand:F(-80,15.4,-30)},want:'stand',names:{beside:'On the other side of the bleach',above:'The shelf over the bleach',stand:'The low stand with a tray'},hint:'If it leaks, what will it reach?',hints:{beside:'Still side by side. One leak and they mix.',above:'If it leaks up there, it drips onto the bleach. And a heavy jug could fall on you.'}},
  async play(c){c.S.set({acid:[-80,15.4,-32]});c.tell('Good. Here is what you just stopped.');await c.wait(1900);c.S.set({acid:[-38,35.8,-23]});await Promise.all([to(c,1500,{gas:1}),c.fly({at:F(-28,46,-24),yaw:-6,pitch:8,dist:7},1500)]);c.tell('Bleach and acid mix: chlorine, a poison gas.');await c.wait(2700);c.S.set({acid:[-80,15.4,-32],gas:0});await c.fly({at:F(-48,42,-26),yaw:-8,pitch:9,dist:11.4},1300);await c.wait(900)},
  why:'<p>Bleach and acid make <b>chlorine gas</b>. A little hurts your eyes, nose and throat. A lot can kill. <b>Section 10</b> of the sheet lists what must not mix. <b>Section 7</b> says how to store it. Never mix bleach with any other cleaner.</p>'},

 {title:'How it gets in',say:'<p>You are using floor stripper. It stings your nose, and the fan is off.</p>',
  scene:{read:['fan','air']},view:{at:F(-46,60,-20),yaw:-10,pitch:5,dist:12},start:c=>put(c,{bleach:0,floor:0,win:0,pail:1,haze:1,glove:1,goggle:1,you:[-32,-2,-42],card:'s8b',at:[-8,36.4,-18,1.5]}),
  slide:{ask:'Section 8 on the counter says: exhaust fan on high the whole time. Set the fan.',label:'Exhaust fan',min:0,max:3,step:1,from:0,best:3,unit:'',digits:0,show:v=>SPEED[Math.round(v)],on(v,c){c.S.set({fan:v,haze:HAZE[Math.round(v)]});c.refresh()},goal:v=>Math.round(v)===3||'You can still see vapor. What does the page say about the fan?'},
  async play(c){c.S.set({fan:3,haze:.06,ways:1});c.refresh();await c.fly({at:F(-34,59.5,1),yaw:-34,pitch:3,dist:2.9},1600);c.scene({read:['fan','air'],tags:{hzWayEyes:'Eyes',hzWayNose:'Breathing',hzWayMouth:'Swallowing',hzWaySkin:'Skin'}});c.tell('Four ways in. The fan guards one. Your gear and your habits guard the rest.');await c.wait(4600);c.S.set({ways:0});c.scene({read:['fan','air'],tags:{hzWayEyes:null,hzWayNose:null,hzWayMouth:null,hzWaySkin:null}});await c.fly({at:F(-46,60,-20),yaw:-10,pitch:5,dist:12},1400)},
  why:'<p>A chemical gets in four ways: you <b>breathe</b> it, it gets on your <b>skin</b>, in your <b>eyes</b>, or you <b>swallow</b> it. That last one happens when you eat with dirty hands. Fresh air helps with the first. Wash your hands before you eat, drink or smoke.</p>'},

 {title:'A new drum',say:'<p>A drum of cutting fluid just came in. Nobody here has worked with anything like it.</p>',
  scene:{read:[]},view:{at:F(30,40,-10),yaw:-12,pitch:10,dist:11},start:c=>put(c,{drum:1,win:0,bleach:0}),
  ask:{q:'What has to happen before you use it?',a:['Nothing. The label says enough.','You get training on this new hazard','You wait for the safety class next year'],c:1,why:['The label is a start. It does not show you how to work with it here.','','You would be using it for months without knowing how.']},
  async play(c){await c.fly({at:F(47,62,-40),yaw:-4,pitch:3,dist:5},1500);c.S.set({list:1});c.tell('The name goes on the list.');await c.wait(2300);await c.fly({at:F(114,50,-38),yaw:8,pitch:5,dist:5},1500);c.tell('Its data sheet goes in the binder.');await c.wait(2300);c.tell('And you get training. Then the drum gets opened.');await c.fly({at:F(30,40,-10),yaw:-12,pitch:10,dist:11},1500);await c.wait(1400)},
  why:'<p>Training comes <b>when you start the job</b>, and again <b>whenever a new kind of hazard shows up</b> that you were not trained on. It covers how to notice a leak, what the chemical can do, how to protect yourself, and how to read labels and sheets. Your employer also keeps a written plan and a list of the chemicals.</p>'},

 {title:'Something spills',say:'<p>A whole pail of stripper tipped over. Nobody here is trained for a spill this big.</p>',
  scene:{read:[]},view:{at:F(56,40,-8),yaw:15,pitch:14,dist:21},start:c=>put(c,SPILL),
  order:{ask:'Tap in order: who you warn, how you both get out and shut it in, how you get help.',want:['hzMate','hzDoor','hzPhone'],list:['hzMate','hzDoor','hzPhone','hzMop','hzJug'],hint:'People first. Then out. Then help.',hints:{hzMop:'Then you are standing in it, and you are not trained for that.',hzJug:'To reach it you would walk through the spill.',hzSpill:'Stay out of it. Who else is in the room?',hzDoor:'Yes, soon. Somebody is still inside.',hzPhone:'Yes, but first get everybody out.',hzMate:'First of all, warn the person next to it.'},
   on(n,c){if(n==='hzMate')to(c,900,{mate:[62,15,90]}).then(()=>to(c,900,{mate:MATE}));else if(n==='hzDoor')to(c,800,{door:0})}},
  async play(c){c.S.set({mate:MATE,door:0});await c.fly({at:F(136,50,-20),yaw:8,pitch:7,dist:11.5},1700);c.tell('Take the sheet to the phone. Section 6 is spills. Section 4 is first aid.');await c.wait(3200);c.tell('Nobody goes back in until trained people say so.');await c.wait(2400)},
  why:'<p>Warn, get out, close it off, call. <b>Only trained people clean up</b> a dangerous spill. A small one that you know, are trained for and have the gear for is different. Ask today what your plan says, before anything spills.</p>'},

 {title:'Make the label',say:'<p>One more bottle of floor cleaner for the night crew. The label is empty. Some of these pieces do not belong.</p>',
  scene:{read:[]},view:{at:F(-28,48.6,-31),yaw:0,pitch:3,dist:6.2},start:c=>put(c,{bleach:0,floor:0,win:0,board:1}),
  order:{ask:'Tap in order: what it is, how bad, what it does to you, the picture.',want:['hzP1','hzP2','hzP3','hzP4'],list:['hzP1','hzP2','hzP3','hzP4','hzP5','hzP6','hzP7'],hint:'What would the night crew need, to stay safe?',hints:{hzP5:'The price does not keep anybody safe.',hzP6:'A nice smell says nothing about the harm.',hzP7:'It is not harmless, and that word tells nobody what to watch for.',hzP1:'That is the name. It goes first.',hzP2:'That is the signal word. It says how bad.',hzP3:'That is what it does to you.',hzP4:'The picture goes on last here.'},
   on(n,c){if(!c.S.now.put.includes(n))c.S.set({put:[...c.S.now.put,n]})}},
  async play(c){await c.wait(1500);c.S.set({sprays:2,labB:1});await c.fly({at:F(13,41,-22),yaw:-8,pitch:7,dist:3.2},1700);c.S.set({board:0});c.tell('Name, word, harm, picture. Anybody can pick it up and know.');await c.wait(3200)},
  why:'<p>The label on a bottle you fill needs the <b>name</b>, the same one as on the data sheet, and <b>words or pictures that say what it can do</b>. It must be in English and easy to read. You can add another language. If it fades or falls off, make a new one.</p>'}
 ]});
})();
