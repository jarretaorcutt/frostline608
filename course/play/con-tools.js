// needs: gear/people place gear/osha-con-tools
/* Choosing, checking and using hand and power tools on a building site, and running the tool round as the lead. A lesson of the OSHA 30 tutor, construction. */
(function(){
'use strict';
const F=(x,y,z)=>[x/12,y/12,z/12],ease=t=>t*t*(3-2*t),PI=Math.PI;
const TAB=0,SAW=200,TS=370,NAIL=540,AIR=720,SW=920,PAT=1100,JACK=1290,FUEL=1460,SIZE=[.25,.375,.5,.625,.75],SHOW=['1/4 in','3/8 in','1/2 in','5/8 in','3/4 in'];
const PLANK=[JACK+19,.9,16],DRILL=[40,0,0];
const BASE={table:'gang',drill:DRILL,tag:0,bin:0,pry:0,gopen:1,wedge:0,spread:[TS+12,36.2,13],hood:0,feed:0,shots:0,bore:.375,clip:0,pat:'bench',pin:0,lift:0,capOn:0,crib:0,plankAt:PLANK,engine:1,pour:0,folk:{}};
const put=(c,s={})=>{c.S.set({...BASE,...s});c.rig.shade();c.refresh?.()};
const set=(c,v)=>{c.S.set(v);c.refresh();c.rig.shade()};
/** Move numbers from where they are to where they should be. */
const to=(c,ms,v)=>{const a={};for(const k in v)a[k]=Array.isArray(v[k])?c.S.now[k].slice():c.S.now[k];return c.go(ms,t=>{const e=ease(t),o={};for(const k in v)o[k]=Array.isArray(v[k])?v[k].map((q,i)=>(a[k][i]||0)+(q-(a[k][i]||0))*e):a[k]+(v[k]-a[k])*e;c.S.set(o);c.refresh();c.rig.shade()},'line')};
const BENCH={at:F(TAB+2,34,-4),yaw:0,pitch:42,dist:11.6};

Rig.lesson({
 slug:'con-tools',title:'Ready, sharp, guarded',watch:'Watch what happens.',
 view:BENCH,
 build(c){const g=Rig.Gear.ctSite();c.S=g.userData;c.rig.add(g);put(c);Rig.place(c.rig,'ctSite')},
 done:'You can look over a crew’s tools and stop the bad ones before they are used.',
 end:'<p>On your next shift, take <b>two minutes</b> before the work starts. Pick up each tool your crew will use. Check the handle, the cord, the guard and the switch. Put a tag on the first one that fails, take it off the job, and tell whoever can replace it.</p>',
 stops:[
 {title:'The gang box',say:'<p>You lead the framing crew. It is 6:45, and the tools from the gang box are laid out. Four of them may not go to work today. You check them before anybody else does.</p>',
  scene:{read:[]},view:BENCH,start:c=>put(c),
  order:{ask:'Tap the four bad tools, from left to right.',want:['ctChisel','ctHammer','ctWrench','ctDrill'],hint:'Look at the end you hit, the handle, the jaws and the cord.',hints:{ctChiselOk:'Its struck end is clean and beveled. Compare the other chisel.',ctHammerOk:'Whole handle, tight head. Look at the other hammer.',ctWrenchOk:'Its jaws are square. Compare the other wrench.',ctGang:'The box is fine. Look at what lies in front of it.'},list:['ctChisel','ctHammerOk','ctHammer','ctChiselOk','ctWrenchOk','ctWrench','ctDrill']},
  async play(c){await c.fly({at:F(-43,36,-6),yaw:0,pitch:46,dist:3},900);c.tell('Mushroomed: bits of that spread-out steel can break off when you strike it.');await c.wait(2500);await c.fly({at:F(-15,36,-3),yaw:0,pitch:52,dist:3},900);c.tell('Cracked handle. The head can fly off.');await c.wait(2100);await c.fly({at:F(28,36,-6),yaw:0,pitch:52,dist:3},900);c.tell('Sprung jaws slip off the nut, and your hand goes with them.');await c.wait(2400);await c.fly({at:F(48,36,4),yaw:0,pitch:52,dist:3.2},900);c.tell('A cut cord shows bare copper. Nobody plugs this in.');await c.wait(2600)},
  why:'<p>Your company may not hand out a bad tool, and it may not let anyone use one. <b>As the lead, you are the company.</b> A spread-out chisel head can shoot off a chip. A cracked handle lets the head fly. Bent jaws slip off the nut. None of that gets better by itself during the day.</p>'},

 {title:'The wrong tool',say:'<p>A form board is nailed down, and it has to come off. Three tools lie beside it. One was made for this job.</p>',
  scene:{read:[]},view:{at:F(TAB-15,35,-2),yaw:0,pitch:42,dist:9},start:c=>put(c,{table:'pry'}),
  pick:{ask:'Tap the tool you hand over for this job.',want:'ctPry',hint:'Which one is made to lift?',hints:{ctScrew:'A screwdriver is not a pry bar. The tip can snap, and a piece can fly.',ctPryChisel:'That edge is made to cut when struck. Bending it sideways can break it.',ctForm:'That is the board. Pick what lifts it.'},list:['ctScrew','ctPryChisel','ctPry','ctForm']},
  async play(c){await c.fly({at:F(-22,37,0),yaw:-18,pitch:26,dist:5},1100);await c.go(1200,t=>set(c,{pry:ease(t)}));c.tell('A flat bar gives leverage, and the board comes up.');await c.wait(2600)},
  why:'<p>A screwdriver used as a lever <b>can snap, and the piece flies at somebody’s face</b>. People do not grab the wrong tool because they are careless. They grab it because the right one is far away. So make sure the pry bar lies where the forms come off. That is good practice, and it is your job as the lead.</p>'},

 {title:'Whose drill is it?',say:'<p>Dario brought a drill from home. The cord is cut, and copper shows. Dario says, “It is my drill, not the company’s. I know it. I will watch out.”</p>',
  scene:{read:[]},view:{at:F(20,49,-6),yaw:0,pitch:16,dist:8.8},start:c=>put(c,{table:'own',folk:{dario:[TAB+22,-28,0]}}),
  ask:{q:'What do you say?',a:['“Your drill, your risk. Just do not let anyone else use it.”','“It has to be safe, no matter who owns it. It comes out of use now.”','“Fine for today if you wrap the cord and go slow.”'],c:1,why:['The rule covers tools that workers bring too. It also puts your whole crew at risk.','','Wrapping tape over a cut does not make the cord safe, and “go slow” does not stop a shock.']},
  async play(c){await c.fly({at:F(40,36,4),yaw:0,pitch:46,dist:3.6},1000);await c.go(800,t=>set(c,{tag:ease(t)}));c.tell('A red tag goes on. Dario gets a checked drill.');await c.wait(2800)},
  why:'<p>OSHA does not care who paid for the tool. If it is used on your job, <b>it has to be safe</b>. A bad one gets a tag, or a lock so it cannot run, or <b>it leaves the site</b>. Say it kindly and have a spare ready. Then nobody has to choose between a safe tool and a day’s work.</p>'},

 {title:'The guard that sticks open',say:'<p>A helper set down the circular saw. The bottom half of the blade is bare. Somebody pushed a piece of wood in to hold the lower guard up, because it got in the way.</p>',
  scene:{read:[]},view:{at:F(SAW,40,0),yaw:8,pitch:8,dist:3.9},start:c=>put(c,{gopen:1,wedge:0,folk:{}}),
  pick:{ask:'Tap the thing that has to come out.',want:'ctWedge',hint:'The guard wants to close. What is stopping it?',hints:{ctLower:'Right part. What is holding it up?',ctUpper:'The upper guard stays where it is.',ctBlade:'The blade is what the guard should hide.',ctShoe:'The base plate rides on the wood. Look higher and to the left.'},list:['ctWedge','ctLower','ctUpper','ctBlade','ctShoe']},
  async play(c){await c.go(600,t=>set(c,{wedge:ease(t)}));await c.go(450,t=>set(c,{gopen:1-ease(t)}));c.tell('Snap. The lower guard swings down and covers the teeth by itself.');await c.wait(3000)},
  why:'<p>A circular saw has two guards. The upper one stays put. The lower one opens as you cut and has to <b>snap shut by itself the moment you lift the saw out</b>. If it sticks, the saw is broken. Take it out of use, and ask why somebody needed the wedge. That is what you really have to fix.</p>'},

 {title:'The thin steel blade',say:'<p>The crew is about to rip boards on the table saw. The hood is up, and the <b>spreader</b>, a thin steel blade that keeps the cut from closing on the saw, is lying loose on the table.</p>',
  scene:{read:[]},view:{at:F(TS,40,2),yaw:-6,pitch:20,dist:5.2},start:c=>put(c,{folk:{}}),
  place:{ask:'The wood moves from left to right. Put the spreader where it works.',tool:c=>c.S.spreader,spots:c=>c.S.spots,names:{front:'In front of the blade',behind:'Behind the blade',beside:'On the fence'},want:'behind',grip:'Spreader',hint:'It holds the cut open after the teeth have gone through.',hints:{front:'In front, the wood has not been cut yet. There is nothing to hold open.',beside:'The fence guides the board. It cannot hold the cut open.'}},
  async play(c){set(c,{spread:[TS+6.4,38,0]});await c.go(800,t=>set(c,{hood:ease(t)}));c.tell('Hood down over the teeth. Spreader behind the blade, so the wood cannot pinch.');await c.wait(2000);await c.go(2600,t=>set(c,{feed:ease(t)}));c.tell('The push stick finishes the cut. Fingers never come near the teeth.');await c.wait(2600)},
  why:'<p>Behind the blade, the cut wants to close. If it pinches the saw, <b>the board shoots back at you</b>. The spreader holds the cut open. On a building site OSHA asks for the <b>hood</b>. The rule for shops adds the <b>spreader</b>, fingers that stop the board from flying back, and a push stick. Use all of it here, too.</p>'},

 {title:'Pick a nail gun',say:'<p>A new framer starts today on a crowded deck. Two nail guns lie on the bench. One fires only if you press the tip to the wood first and then pull the trigger. The other can fire with every bump while you hold the trigger.</p>',
  scene:{read:[]},view:{at:F(NAIL,42,4),yaw:0,pitch:18,dist:6.6},start:c=>put(c,{folk:{}}),
  pick:{ask:'Tap the gun you hand the new framer.',want:'ctSeq',hint:'Which one cannot fire by a bump?',hints:{ctBump:'With the trigger held, a bump against your leg or a coworker can fire a nail.'},list:['ctSeq','ctBump']},
  async play(c){await c.go(1500,t=>set(c,{shots:ease(t)}));c.tell('One press and one pull make one nail. The bump gun can fire again and again.');await c.wait(3000)},
  why:'<p>With a contact trigger, your finger stays on it and every bump shoots a nail. NIOSH, the federal institute that studies safety at work, says the <b>full sequential trigger is the safest</b>. The other kind about <b>doubles the risk of getting hurt</b>. So a new person gets the slow one. And nobody walks with a finger on the trigger.</p>'},

 {title:'A hose that could whip',say:'<p>The chipping hammer needs air from the compressor. If a big hose breaks, the loose end can lash around hard. Past one size, the air supply needs a device that shuts the flow down.</p>',
  scene:{read:[]},view:{at:F(AIR-10,24,8),yaw:-6,pitch:20,dist:9.2},start:c=>put(c,{folk:{}}),
  slide:{ask:'Set the hose to the smallest size that must have the safety device.',label:'Hose, inside diameter',min:1,max:5,step:1,from:2,best:4,show:v=>SHOW[Math.round(v)-1],on(v,c){set(c,{bore:SIZE[Math.round(v)-1]})},goal:v=>+v===4||(v<3?'This hose is small. The device is not required yet.':v<4?'Exactly half an inch does not count. The rule says more than half.':'This size needs it too, but it is not the smallest one that does.')},
  async play(c){set(c,{bore:.625});await c.fly({at:F(AIR-24,25,12),yaw:10,pitch:18,dist:4.2},1100);c.tell('More than 1/2 inch: a safety device at the source or branch line.');await c.wait(2600);await c.fly({at:F(AIR-16,22,13),yaw:20,pitch:28,dist:4},900);set(c,{clip:1});c.tell('Every air tool also gets held to its hose by a positive means, such as a clip.');await c.wait(3000)},
  why:'<p>Over <b>½ inch</b> on the inside, a hose needs a device at the compressor or the branch line. If the hose breaks, it takes the pressure away. For every size, the <b>tool is held to the hose</b>, with a clip or a pin, so it cannot shoot off. And the pressure never goes above what the maker allows.</p>'},

 {title:'Let go and it stops',say:'<p>Four tools are on the bench. Some must stop the moment you let go of the switch. Others may have a lock button or a plain on and off switch.</p>',
  scene:{read:[]},view:{at:F(SW-4,38,0),yaw:0,pitch:22,dist:10.4},start:c=>put(c),
  order:{ask:'Tap the two that must stop when you let go. Go left to right.',want:['ctCirc','ctChain'],hint:'Which two cut with teeth that keep turning?',hints:{ctDrill8:'A drill may have a lock button, if one motion of the same finger turns it off.',ctJig:'A jigsaw with a thin blade, up to a quarter inch, may have a plain on and off switch.',ctRack:'That is the bench. Pick the tools on it.'},list:['ctCirc','ctDrill8','ctJig','ctChain']},
  async play(c){await c.fly({at:F(SW-36,39,0),yaw:0,pitch:16,dist:3},1000);c.tell('Circular saw: a constant pressure switch. Let go, and the power is off.');await c.wait(2400);await c.fly({at:F(SW+30,38,0),yaw:0,pitch:20,dist:3.4},1000);c.tell('Chain saw: the same. A taped-down trigger is a broken tool.');await c.wait(2600)},
  why:'<p>If a circular saw or a chain saw slips out of your hand, it has to <b>lose its power right then</b>. So neither one may have a button that keeps it running. A drill may have one, if the same finger can turn it off in one move. Some small tools, like a jigsaw with a thin blade, may have a plain on and off switch.</p>'},

 {title:'Before the first pin',say:'<p>Anchors for a wall frame have to go into concrete with a <b>powder-actuated tool</b>. A small charge drives the pin. Before the first shot, four things happen in order. You decide who gets to start.</p>',
  scene:{read:[]},view:{at:F(PAT+10,44,-6),yaw:0,pitch:12,dist:11.4},start:c=>put(c,{folk:{amara:[PAT+57,2,-.4]}}),
  order:{ask:'Tap them in order.',want:['ctCard','ctPat','ctConc','ctLoads'],hint:'Who, then the tool, then the wall, and the load comes last.',hints:{ctTile:'Glazed tile is brittle. OSHA says not to drive into it.',ctDrywall:'Drywall is soft. A pin can fly through, unless something behind it would stop it.',ctLoads:'Loading comes just before firing, not sooner.'},list:['ctCard','ctPat','ctConc','ctTile','ctDrywall','ctLoads']},
  async play(c){c.tell('Amara is trained on this tool. It was tested today, and it is loaded only now.');await c.wait(2600);await c.go(900,t=>set(c,{pat:'wall'}));c.tell('The shield sits flat against sound concrete.');await c.wait(2000);set(c,{pin:1,pat:'bench'});await c.fly({at:F(PAT+4,44,-16),yaw:0,pitch:8,dist:5.8},900);c.tell('One pin, and it holds.');await c.wait(2400)},
  why:'<p>This tool works like a gun. So you start with the person: <b>trained on exactly this tool</b>. Then the tool gets its <b>test, every day, while it is empty</b>. Then you look at the wall. Tile can shatter, and a pin can fly right through drywall. The load goes in <b>last, just before the shot</b>, and nobody lays the tool down loaded.</p>'},

 {title:'Block it first',say:'<p>A steel beam has to come up a few inches. The crew set the jack right on the soft dirt. It is leaning a little, and the wood block is lying beside it.</p>',
  scene:{read:[]},view:{at:F(JACK-14,34,0),yaw:6,pitch:18,dist:12},start:c=>put(c,{folk:{sven:[JACK+22,-30,-.2]}}),
  place:{ask:'Where does the wood block go first?',tool:c=>c.S.plank,spots:c=>c.S.jackSpots,names:{under:'Under the jack’s base',top:'On top of the beam',side:'Behind the jack'},want:'under',grip:'Wood block',hint:'The jack needs a firm footing.',hints:{top:'Up there it does nothing to hold the jack steady.',side:'Lying beside it, it holds nothing.'}},
  async play(c){set(c,{plankAt:[JACK,.9,0],capOn:1});c.tell('A block under the base, and wood between the cap and the steel.');await c.wait(2400);await to(c,1800,{lift:1});c.tell('Raise it.');await c.wait(900);for(let i=1;i<=3;i++){set(c,{crib:i});await c.wait(500)}c.tell('Then crib it at once, so the beam does not rest on the jack alone.');await c.wait(3000)},
  why:'<p>Soft ground gives way on one side, and the jack tips. A <b>wide block under the base</b> spreads the load. Steel on steel slips, so wood goes between the cap and the beam, too. Then comes the step people skip: as soon as the load is up, <b>stack blocks under it</b>. A jack lifts. It is not made to hold while you work.</p>'},

 {title:'The can and the engine',say:'<p>The generator is running low. Hana walks over with the gas can while the engine still runs. “I will pour carefully,” Hana says.</p>',
  scene:{read:[]},view:{at:F(FUEL-4,38,0),yaw:-4,pitch:12,dist:10.8},start:c=>put(c,{engine:1,folk:{hana:[FUEL+22,-16,-.3]}}),
  ask:{q:'What happens first?',a:['The engine is shut off, then you fill it','Pour slowly while it runs, with an extinguisher close by','Fill it running, so the crew keeps its power'],c:0,why:['','Careful pouring does not help if fuel reaches a hot, running engine. The engine stops first.','Losing a few minutes of power is nothing next to a fuel fire.']},
  async play(c){await to(c,600,{engine:0});c.tell('Engine off. Let hot parts cool, and no smoking or flame nearby.');await c.wait(2600);await c.go(1400,t=>set(c,{pour:ease(t)}));c.tell('Pour from an approved safety can.');await c.wait(2600)},
  why:'<p>The engine is <b>off before the cap comes off</b>. Gas fumes travel, and a hot muffler or a spark can light them. No smoking and no open flame near it. Let the hot parts cool first. OSHA does not say how long, but it is a good habit. If the crew cannot be without power, fill the tank before work starts.</p>'},

 {title:'Your tool round',say:'<p>Back at the table. You found the drill with the cut cord. A tag stack, a lockbox and a checked spare are there. Do it in order, so nobody picks it up again by mistake.</p>',
  scene:{read:[]},view:{at:F(TAB-6,34,0),yaw:0,pitch:40,dist:11},start:c=>put(c,{table:'round',drill:[-42,0,0]}),
  order:{ask:'Tap them in the order you act.',want:['ctDrill','ctTags','ctBin','ctSpare'],hint:'Stop it, mark it, put it away, replace it.',hints:{ctSpare:'The spare comes after the bad one is out of the way.',ctBin:'Tag it first, so anybody who finds it knows why.',ctTags:'First get the bad drill out of use. Which one is it?'},list:['ctDrill','ctTags','ctBin','ctSpare']},
  async play(c){await c.go(900,t=>set(c,{drill:[-42,0,0,4*Math.sin(PI*t)],tag:ease(t)}));c.tell('Tagged: it says why, so nobody uses it.');await c.wait(2000);await c.go(1400,t=>set(c,{drill:[-42+48*ease(t),-1*ease(t),0,12*Math.sin(PI*t)+ease(t)],tag:1}));await c.go(700,t=>set(c,{bin:ease(t)}));c.tell('Into the lockbox. The checked spare goes to work.');await c.wait(2800)},
  why:'<p>A bad tool that only gets put aside is back in somebody’s hand by lunch. So it gets a <b>tag that says why</b>, and then it goes <b>where nobody can grab it</b>. The spare comes last, so the work can go on. Write down what you pulled and who fixes it. Otherwise the box is full by Friday, and nothing has been repaired.</p>'}
 ]});
})();
