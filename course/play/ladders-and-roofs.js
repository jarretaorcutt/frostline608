// needs: gear/people place gear/roof
/* Ladders and roofs: getting up to a rooftop unit, working there and coming down. A lesson of the OSHA 10 tutor, general industry. */
(function(){
'use strict';
const F=(x,y,z)=>[x/12,y/12,z/12],near=(v,a,b)=>v>=a-1e-6&&v<=b+1e-6,ease=t=>t*t*(3-2*t);
const BASE={x:40,foot:3,crate:0,crateOut:0,past:3,bad:0,tagged:0,ladder:1,tied:1,cage:1,line:null,rope:null,bag:[96,0,40],hoist:0,cones:0,zones:0};
const put=(c,s={})=>{c.S.set({...BASE,...s});c.rig.shade();c.refresh?.()};
/** Move numbers from where they are to where they should be. */
const to=(c,ms,v)=>{const a={};for(const k in v)a[k]=Array.isArray(v[k])?c.S.now[k].slice():c.S.now[k];return c.go(ms,t=>{const e=ease(t),o={};for(const k in v)o[k]=Array.isArray(v[k])?v[k].map((q,i)=>a[k][i]+(q-a[k][i])*e):a[k]+(v[k]-a[k])*e;c.S.set(o);c.refresh()},'line')};
const START={x:-112,past:null,tied:0,cage:0};

Rig.lesson({
 slug:'ladders-and-roofs',title:'Ladders and roofs',watch:'Watch what happens.',
 view:{at:F(60,86,0),yaw:-22,pitch:10,dist:30},
 reads:{gap:['Ladder to the wire',c=>c.S.gap(),0,'ft',''],foot:['Foot to wall',c=>c.S.now.foot,2,'ft',''],up:['Up to the edge',()=>12,0,'ft',''],past:['Past the edge',c=>c.S.now.past??0,2,'ft',''],line:['Line to edge',c=>c.S.now.line??0,1,'ft',''],unit:['Unit to edge',()=>10,0,'ft',''],rope:['Rope',c=>c.S.now.rope??0,1,'ft',''],edge:['Anchor to edge',()=>12,0,'ft',''],job:['Fan to edge',()=>3,0,'ft','']},
 build(c){const g=Rig.Gear.roofJob();c.S=g.userData;c.rig.add(g);put(c,START);Rig.place(c.rig,'street')},
 done:'You got up there, did the job and got down.',
 end:'<p>Look up. Check the ladder. Firm ground, one out for four up, three feet past. Then know where the edge is and where the holes are, the whole time you are up there.</p>',
 stops:[
 {title:'Look up first',say:'<p>The bakery is hot inside. The unit that cools it is on the roof, 12 feet up. Your ladder is leaning on the wall already.</p>',
  scene:{read:[]},view:{at:F(-84,124,20),yaw:-24,pitch:4,dist:27},start:c=>put(c,START),
  pick:{ask:'Before anybody touches that ladder: tap what could kill you here.',want:'powerLine',hint:'Look higher than the roof.',hints:{pole:'The pole holds it up. What is it holding?',ladderRails:'The ladder is the thing that could touch it. What is it close to?',roofEdge:'You will deal with the edge once you are up. Something else is closer to the ladder right now.',shopWall:'Look higher.',shopDoor:'People do walk in and out there. Look higher first.'},list:['powerLine','ladderRails','roofEdge','shopDoor']},
  async play(c){c.scene({read:['gap']});c.tell('About 6 feet. That is too close.');await c.wait(2400);await Promise.all([to(c,2600,{x:40}),c.fly({at:F(-40,124,10),yaw:-20,pitch:5,dist:31},2600)]);c.tell('Same wall, other end. Now the wire is far away.');await c.wait(2400)},
  why:'<p>Those wires are bare. Unless you are trained and qualified for that work, keep yourself and anything you carry at least <b>10 feet</b> away. High voltage lines need even more. If you cannot get the distance, the power company shuts the line off first.</p>'},

 {title:'Read the ladder',say:'<p>Look a ladder over before the first climb of every shift. Rungs, rails, feet, locks.</p>',
  scene:{read:[]},view:{at:F(40,47,34),yaw:-16,pitch:6,dist:7.4},start:c=>put(c,{past:null,tied:0,cage:0,bad:1}),
  pick:{ask:'One thing puts this ladder out of service. Tap it.',want:'rungBent',hint:'Compare each rung with the one above it.',hints:{rung:'That one is straight and tight. Check the others.',ladderFeet:'Both feet swivel, and the rubber is good.',ladderRails:'No cracks, and fiberglass is the right kind near electricity.',rungLock:'The locks are hooked over a rung, the way they should be.'},list:['rungBent','rung','ladderFeet','ladderRails','rungLock']},
  async play(c){c.S.set({tagged:1});c.tell('Tag it, so nobody else climbs it.');await c.wait(2600);await to(c,1500,{x:-420});c.S.set({bad:0,tagged:0});c.tell('That one is gone. Get another.');await to(c,1500,{x:40});await c.wait(1500)},
  why:'<p>A bent rung has already failed once. Do not hammer it straight. Mark the ladder <b>“Dangerous: Do Not Use”</b> right away and take it out of service until it is properly repaired or replaced.</p>'},

 {title:'What is it standing on?',say:'<p>This ladder is good. But it was too short to reach, so somebody made it taller.</p>',
  scene:{read:[]},view:{at:F(40,30,40),yaw:-26,pitch:12,dist:9.5},start:c=>put(c,{past:null,tied:0,cage:0,crate:1}),
  pick:{ask:'Tap what has to go.',want:'crate',hint:'Start at the ground.',hints:{ladderFeet:'The feet are fine. What are they on?',ladderRails:'The rails are fine. Look lower.',rung:'The rungs are fine. Look lower.',shopWall:'The wall is not going anywhere. Look lower.'},list:['crate','ladderFeet','rung','ladderRails']},
  async play(c){await to(c,700,{crate:1.12});await to(c,900,{crateOut:-110});await to(c,900,{crate:0});c.tell('Both feet flat, on the walk itself.');await c.wait(2200)},
  why:'<p>No boxes, no buckets, no tailgate. A ladder stands on something <b>firm and level</b>, or it gets secured so it cannot move. If it is too short, you need a longer ladder.</p>'},

 {title:'One out, four up',say:'<p>Too straight and it tips back with you on it. Too flat and the feet slide out. For every <b>4 feet</b> up, the feet go <b>1 foot</b> out.</p>',
  scene:{read:['up','foot']},view:{at:F(40,78,24),yaw:-74,pitch:5,dist:21},start:c=>put(c,{past:null,tied:0,cage:0,foot:1.25}),
  slide:{ask:'It is 12 feet up to the edge. Set the feet.',label:'Foot to wall',min:1,max:7,step:.25,from:1.25,best:3,unit:'ft',digits:2,on(v,c){c.S.set({foot:v})},goal:v=>near(v,2.75,3.5)||(v<2.75?'Too steep. It could tip backward. Pull the feet out.':'Too flat. The feet could slide. Bring them in.')},
  async play(c){c.S.set({foot:3});c.refresh();c.tell('12 divided by 4 is 3 feet.');await c.wait(2600)},
  why:'<p>No tape measure? <b>Count rungs</b>. They are about a foot apart, so 12 rungs up means 3 feet out. The one-in-four rule is written in OSHA’s construction rules. It is good practice on every job.</p>'},

 {title:'Three feet past',say:'<p>Stepping off at the top is a bad moment. You need something to hold on to while you do it.</p>',
  scene:{read:['past']},view:{at:F(40,152,6),yaw:-58,pitch:7,dist:11},start:c=>put(c,{past:.5,tied:0,cage:0}),
  slide:{ask:'Pull the ladder out until its rails go far enough past the roof.',label:'Past the edge',min:.5,max:5,step:.25,from:.5,best:3.25,unit:'ft',digits:2,on(v,c){c.S.set({past:v})},goal:v=>near(v,3,4.25)||(v<3?'Reach for it in your head. You would be bending down to hold on. More.':'That is more than you need, and it gets heavy up top. Bring it down a little.')},
  async play(c){c.S.set({past:3.25});c.tell('Rails to hold on both sides. Now strap the top.');await c.wait(1800);c.S.set({tied:1});await c.wait(2400)},
  why:'<p>The side rails go at least <b>3 feet</b> past the roof you are stepping onto. The top gets strapped so it cannot slide sideways. Step through onto the roof, not around the outside.</p>'},

 {title:'Both hands free',say:'<p>You are ready to climb. Your tool bag weighs 15 pounds.</p>',
  scene:{read:[]},view:{at:F(62,62,26),yaw:-30,pitch:8,dist:16},start:c=>put(c,{cage:0,bag:[74,0,36]}),
  ask:{q:'How does the bag get up there?',a:['In one hand. The other hand holds the ladder.','On a rope, after you are up','Somebody tosses it up to you'],c:1,why:['One foot slips. Now you have one hand to catch yourself, and 15 pounds pulling you to the side.','','Now you are leaning over an edge to catch 15 pounds.']},
  async play(c){c.tell('Face the ladder. Hands on, all the way up.');await c.fly({at:F(40,96,10),yaw:0,pitch:14,dist:6},1900);await c.fly({at:F(40,150,-20),yaw:-8,pitch:16,dist:9},2000);await c.fly({at:F(74,128,0),yaw:-34,pitch:10,dist:15},1500);c.S.set({hoist:1,bag:[74,0,13]});c.tell('Then the bag comes up.');await to(c,2600,{bag:[74,150,13]});await to(c,900,{bag:[74,144.6,-26]});c.S.set({hoist:0});await c.wait(1200)},
  why:'<p>Face the ladder and keep a hand on it the whole way. Carry nothing that could pull you off balance. Three points touching, two feet and a hand or two hands and a foot, is the habit to build.</p>'},

 {title:'The floor that is not a floor',say:'<p>You are up. The edge is easy to see. The next one catches people who are walking backward, looking at the job.</p>',
  scene:{read:[]},view:{at:F(18,150,-116),yaw:-26,pitch:26,dist:21},start:c=>put(c,{cage:0,bag:[74,144.6,-60]}),
  pick:{ask:'Tap the hole in this roof.',want:'skylight',hint:'What lets the light into the shop?',hints:{roofHatch:'That is a steel lid, and it is shut. Look for something that was never made to stand on.',exhaustFan:'There is a hole under it, but a metal fan is sitting in it. What is only covered with plastic?',roofUnit:'That sits on its own steel. What is only covered with plastic?',roofEdge:'That is an edge, and it comes next. Look for a hole.',roofDeck:'This part holds you. What lets the light in?'},list:['skylight','roofHatch','exhaustFan','roofUnit']},
  async play(c){await c.fly({at:F(-52,154,-78),yaw:-28,pitch:22,dist:10.5});c.tell('It was made to let in light, not to carry you.');await c.wait(2400);await to(c,1700,{cage:1});c.tell('With a guard over it, you can work near it.');await c.wait(2200)},
  why:'<p>OSHA counts a <b>skylight as a hole</b>. When the drop is 4 feet or more it needs a cover, a guardrail, or you tied off. Never sit on one, step on one or put tools on one.</p>'},

 {title:'How close is too close?',say:'<p>The front of the unit is <b>10 feet</b> from the edge. It is one filter change. The power is locked out. You need half an hour, and nobody will be back for months.</p>',
  scene:{read:['unit']},view:{at:F(70,158,-70),yaw:-28,pitch:18,dist:20},start:c=>put(c,{bag:[122,144.6,-108]}),
  ask:{q:'What does OSHA want here?',a:['Nothing. 10 feet is plenty.','At least a warning line around the work','A full harness, or you may not go up'],c:1,why:['You will kneel, stand up and step back to look at your work. Between 6 and 15 feet, something has to be in place.','','A harness is always allowed. For a short job done once in a while, this far back, there is a simpler way.']},
  async play(c){c.S.set({zones:1});await c.fly({at:F(70,146,-130),yaw:-34,pitch:44,dist:38});c.tell('Red is under 6 feet from an edge. Something has to stop you there.');await c.wait(3000);c.tell('Yellow is 6 feet and more. Your job is in the yellow.');await c.wait(2600)},
  why:'<p>On a flat roof the distance decides. <b>Under 6 feet</b>: a guardrail, a net, or you on a rope. <b>6 to 15 feet</b>: the same, or a warning line if the work is short and does not happen often. <b>15 feet or more</b>, for that same kind of work: a firm rule that nobody goes closer.</p>'},

 {title:'Draw the line',say:'<p>A warning line is rope with flags, 34 to 39 inches up. It will not hold you. It tells your legs what your eyes forgot.</p>',
  scene:{read:['line','unit']},view:{at:F(70,152,-72),yaw:-28,pitch:22,dist:21},start:c=>put(c,{line:2,bag:[122,144.6,-112]}),
  slide:{ask:'Set the front of the line. Leave yourself about 3 feet to kneel at the unit.',label:'Line to edge',min:1,max:9.5,step:.5,from:2,best:7,unit:'ft',digits:1,on(v,c){c.S.set({line:v})},goal:v=>near(v,6,7.5)||(v<6?'Too close to the edge. A warning line starts at 6 feet.':'Now you have no room to kneel. Give yourself about 3 feet.')},
  async play(c){c.S.set({line:7});c.refresh();c.tell('7 feet from the edge, 3 feet to work in. All the way around, with the anchor inside.');await c.fly({at:F(70,150,-110),yaw:-34,pitch:30,dist:23},1600);await c.wait(1800)},
  why:'<p>At least <b>6 feet</b> from the edge, and as close around the work as the job allows. You stay inside it until you are done. For work that is long or that happens often, the line moves back to 15 feet.</p>'},

 {title:'Three feet from the edge',say:'<p>One more job: the belt on the exhaust fan. It is only <b>3 feet</b> from the edge, so a warning line is not enough. The fan is locked out and your harness is on. The anchor is 12 feet back, inside your line.</p>',
  scene:{read:['edge','job','rope']},view:{at:F(196,152,-76),yaw:-58,pitch:24,dist:24},start:c=>put(c,{line:7,rope:4,bag:[150,144.6,-112]}),
  slide:{ask:'Set the rope so you can reach the fan and never the edge.',label:'Rope',min:4,max:14,step:.5,from:4,best:9,unit:'ft',digits:1,on(v,c){c.S.set({rope:v})},goal:v=>near(v,8,10)||(v<8?'You cannot reach the fan yet. Let some out.':v<12?'You can lean out over the edge. Take some in.':'<b>Stop.</b> That rope lets you go over. Take it in.')},
  async play(c){c.S.set({rope:9});c.refresh();c.tell('Walk as far as you like. The rope stops you 3 feet short.');await c.fly({at:F(190,166,-60),yaw:-38,pitch:18,dist:16},1600);await c.wait(2600)},
  why:'<p>This is <b>travel restraint</b>. The rope is too short for you to fall at all. That beats a rope that catches you after you fell. Look over the harness, the hook and the rope before the first use of every shift. An anchor is something rated for it, never a pipe or the unit.</p>'},

 {title:'What could land on somebody?',say:'<p>The belt is on and you are unhooked. You are back at the unit, packing up. The shop door is right below, and it is lunchtime.</p>',
  scene:{read:[]},view:{at:F(150,112,-6),yaw:-28,pitch:15,dist:21},start:c=>put(c,{line:7,bag:[160,145.1,-7]}),
  pick:{ask:'Tap what is one kick away from hurting someone.',want:'toolBag',hint:'What is loose, and close to the edge?',hints:{exhaustFan:'That is bolted down. What is loose?',warnLine:'That has heavy feet, and it is 7 feet back. What is closer?',roofUnit:'That is not going anywhere. What is loose?',shopDoor:'That is where they walk. What could fall on them?',roofEdge:'Right place. What is sitting on it?',anchor:'That is bolted to steel. What is loose?'},list:['toolBag','exhaustFan','warnLine','anchor','shopDoor']},
  async play(c){await to(c,900,{bag:[150,156,-40]});await to(c,1100,{bag:[128,144.6,-104]});c.tell('Tools stay back with you.');await c.wait(1500);await c.fly({at:F(160,60,40),yaw:-30,pitch:16,dist:18});await to(c,900,{cones:1});c.tell('Door locked, cones out. Nobody walks under the work.');await c.wait(2300)},
  why:'<p>A wrench that falls 12 feet lands hard. Keep loose things well back from the edge, and <b>block off the ground below</b>. Where something could still fall, the people below wear hard hats.</p>'},

 {title:'The way down',say:'<p>Line rolled up, skylight guard still on, bag lowered on its rope. You are the last thing up here.</p>',
  scene:{read:[]},view:{at:F(40,130,4),yaw:-40,pitch:12,dist:13},start:c=>put(c,{cones:1,bag:[74,0,36]}),
  ask:{q:'Which way do you face going down?',a:['Out, so you can see where you step','Toward the ladder','Sideways, with one hand on a rail'],c:1,why:['Then your heels find the rungs and your hands are behind you.','','Half your foot is on the rung, and one side of you has nothing to hold.']},
  async play(c){c.tell('Through the rails, turn, and both hands on.');await c.fly({at:F(40,150,-4),yaw:-10,pitch:14,dist:8},1500);await c.fly({at:F(40,76,16),yaw:-4,pitch:10,dist:8},2200);await c.fly({at:F(40,30,34),yaw:-14,pitch:8,dist:11},1600);c.tell('Down to the last rung. No jumping.');await c.wait(2000)},
  why:'<p>Face the ladder, <b>up and down</b>. Hold on until your foot is on the ground. The last rung is easy to miss when you think you are already down.</p>'}
 ]});
})();
