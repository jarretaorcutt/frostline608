// needs: gear/people place gear/osha-con-stairs
/* Every way up: when a site needs a stair or a ladder, how each one has to be made, which one comes out of use, and who plans it all before Monday. A lesson of the OSHA 30 tutor, construction. */
(function(){
'use strict';
const F=(x,y,z)=>[x/12,y/12,z/12],near=(v,a,b)=>v>=a-1e-6&&v<=b+1e-6,ease=t=>t*t*(3-2*t);
const BASE={trailer:19,steps:1,tape:0,ladders:'double',lanes:0,tag:0,out:0,fresh:0,homes:1,rail:36.5,gauge:0,odd:0,pans:'full',stepl:null,boots:null,door:0,fence:0,cleat:null,plan:0,chain:0,crew:['yard']};
const put=(c,s={})=>{c.S.set({...BASE,...s});c.rig.shade();c.refresh?.()};
const set=(c,v)=>{c.S.set(v);c.refresh();c.rig.shade()};
/** Move numbers from where they are to where they should be. */
const to=(c,ms,v)=>{const a={};for(const k in v)a[k]=c.S.now[k];return c.go(ms,t=>{const e=ease(t),o={};for(const k in v)o[k]=a[k]+(v[k]-a[k])*e;c.S.set(o);c.refresh();c.rig.shade()},'line')};

Rig.lesson({
 slug:'con-stairs',title:'Every way up',watch:'Watch what happens.',
 view:{at:F(130,112,0),yaw:-16,pitch:9,dist:56},
 reads:{sill:['Door above the ground',c=>c.S.now.trailer,0,'in',''],top:['Top rail',c=>c.S.now.rail??undefined,1,'in',''],mid:['Midrail',c=>c.S.now.rail===null?undefined:c.S.now.rail/2,1,'in',''],cleat:['Cleat to cleat',c=>c.S.now.cleat??undefined,0,'in','']},
 build(c){const g=Rig.Gear.csSite();c.S=g.userData;c.rig.add(g);put(c);Rig.place(c.rig,'csSite')},
 done:'Every way up on this site is one you would send your own crew on.',
 end:'<p>On your next shift, walk every way up before the crew does. Put your hand on each rail. Look at each step and each rung. If one is bad, tag it and take it away right then. Then ask one person: “Which way do you go up today, and why that one?”</p>',
 stops:[
 {title:'How high is that door?',say:'<p>You lead this job. The new site trailer sits on blocks. How will people get up to the door?</p>',
  scene:{read:['sill']},view:{at:F(-372,42,-34),yaw:12,pitch:8,dist:17},start:c=>put(c,{trailer:8,steps:0,tape:1,crew:['trailer']}),
  slide:{ask:'Raise the trailer to the lowest height where OSHA wants a way up.',label:'Door above the ground',min:8,max:32,step:1,from:8,best:19,unit:'in',digits:0,on(v,c){c.S.set({trailer:v,steps:0});c.rig.shade()},goal:v=>near(v,19,19)||(v<19?'That is a big step, but the rule starts higher. Go up.':v<25?'You need one here, yes. But the rule started a little lower. Come down.':'Here you need one for sure. It started well below this. Come down.')},
  async play(c){set(c,{trailer:19,steps:0});c.tell('19 inches. Now there has to be a way up.');await c.wait(2100);set(c,{steps:1});c.tell('Two steps, a landing and rails.');await c.wait(2500)},
  why:'<p>When people have to get from one level to another and the break is <b>19 inches</b> or more, there has to be a stair or a ladder. A ramp, a runway, a sloped bank or a personnel hoist also counts. A bucket turned upside down does not.</p>'},

 {title:'One ladder for 27 people',say:'<p>The stairs come next week. Until then, 27 people work on the second floor, and one ladder is their only way up and down. Three ladders lean here. All are tied at the top.</p>',
  scene:{read:[]},view:{at:F(96,88,14),yaw:-10,pitch:8,dist:23},start:c=>put(c,{ladders:'three'}),
  pick:{ask:'Tap the one ladder that may do this job alone.',want:'csDouble',hint:'Look at how wide each one is. What happens when one person comes down while another goes up?',hints:{csSingle:'It is built well. But two people cannot pass each other on it.',csFactory:'It is a good ladder. But two people cannot pass each other on it.',csGate:'That closes the gap in the rail. Look at the ladders below it.',csFrame:'That is the building. Look at the ladders in front of it.',csEdge:'The rails are fine. Look at the ladders in front of them.'},list:['csSingle','csFactory','csDouble']},
  async play(c){set(c,{lanes:1});await c.fly({at:F(152,94,14),yaw:-6,pitch:5,dist:12},1600);c.tell('Three rails make two lanes.');await c.wait(2600)},
  why:'<p>When ladders are the only way for <b>25 or more</b> people, you need a double cleat ladder, or at least two separate ladders. The same goes for any ladder that people climb up and down at the same time. As the lead, you count the heads before Monday.</p>'},

 {title:'Which stair needs rails?',say:'<p>Next door, three houses get their front stairs today. The steps are all 7 inches high. The carpenter asks you, “Do I need rails on any of these?”</p>',
  scene:{read:[]},view:{at:F(660,46,-56),yaw:-12,pitch:12,dist:31},start:c=>put(c,{homes:0}),
  pick:{ask:'Tap the stair that has to have rails.',want:'csFour',hint:'Two things can trigger the rule: how many steps up, or how high.',hints:{csTwo:'Two steps up, 14 inches. That is under both limits.',csThree:'Three steps up, 21 inches. That is close, but still under both limits.',csHomes:'Look at the stairs in front of the doors. Count the steps up.'},list:['csTwo','csThree','csFour']},
  async play(c){set(c,{homes:1});await c.fly({at:F(665,36,-46),yaw:-24,pitch:12,dist:14},1600);c.tell('Both sides are open, so both sides get a rail.');await c.wait(2700)},
  why:'<p>A step up is called a <b>riser</b>. A stair with <b>4 or more risers</b> needs a handrail, and a stair rail along each open side. So does a stair that climbs more than <b>30 inches</b>. Whichever comes first counts. This one is only 28 inches high, but it has 4.</p>'},

 {title:'A rail your hand can find',say:'<p>This is the wood stair to the second floor. You want one rail that does two jobs: it stops a fall, and it is the handrail people hold. The midrail moves along with it.</p>',
  scene:{read:['top','mid']},view:{at:F(-72,98,-36),yaw:-8,pitch:4,dist:13},start:c=>put(c,{rail:29,gauge:1}),
  slide:{ask:'Set the top rail so that it can do both jobs.',label:'Rail above the step',min:28,max:44,step:.5,from:29,best:36.5,unit:'in',digits:1,on(v,c){c.S.set({rail:v});c.rig.shade()},goal:v=>near(v,36,37)||(v<30?'Too low, even for a handrail. Go up.':v<36?'Your hand would find it. But it is too low to stop a fall. Go up.':'It would stop a fall. But it is too high for a handrail. Come down a bit.')},
  async play(c){await to(c,500,{rail:36.5});c.tell('Between 36 and 37 inches, it does both.');await c.wait(2700)},
  why:'<p>On a building site, a stair rail is at least <b>36 inches</b> high. A handrail is 30 to 37. If one rail does both jobs, only <b>36 to 37 inches</b> is left. Measure straight up from the front edge of the step, not from the floor.</p>'},

 {title:'Pans with nothing in them',say:'<p>The steel stair is up. Each step is a shallow pan that gets concrete on Friday. Somebody started to put boards in, so the crew can use it today. The first four steps are all different.</p>',
  scene:{read:[]},view:{at:F(270,18,26),yaw:-30,pitch:34,dist:8.4},start:c=>put(c,{pans:'mixed',ladders:null,crew:[]}),
  pick:{ask:'Tap the step that is ready for boots.',want:'csPanFull',hint:'Think of your toe on the way up and your heel on the way down. Where is there no edge to catch them?',hints:{csPanEmpty:'The steel edge stands up like a trip wire. What is missing inside?',csPanThin:'There is a board, but the steel edge still stands up above it.',csPanHalf:'The height is right. But walk on the other half and your foot drops into the pan.',csPans:'Look at the first four steps, at the bottom of the stair.'},list:['csPanThin','csPanEmpty','csPanFull','csPanHalf']},
  async play(c){set(c,{pans:'full'});c.tell('Now every step has a board like that one.');await c.fly({at:F(300,38,26),yaw:-26,pitch:32,dist:15},1700);await c.wait(1900)},
  why:'<p>Nobody walks on empty pans, except the people who build the stair. To open it early, fill each pan with <b>wood or something solid</b>, at least up to the top edge. It has to cover the full width and the full depth of the step.</p>'},

 {title:'The step that feels wrong',say:'<p>Two people tripped on the wood stair this morning. You look at it and see nothing. So you measure. Each card tells how high that step is above the one below it, in inches.</p>',
  scene:{read:[]},view:{at:F(-133,30,-36),yaw:-5,pitch:7,dist:9},start:c=>put(c,{odd:1}),
  pick:{ask:'Tap the step that was put in at the wrong height.',want:'csT5',hint:'Most cards are close to 7 ½. Which one is far off?',hints:{csT1:'7 ½ is what the stair was planned for.',csT2:'It is off by an eighth. That is not enough to break the rule.',csT3:'It is off by an eighth. That is not enough to break the rule.',csT4:'7 ½ is what the stair was planned for.',csT6:'Its card is wrong too, but this step sits where it should. What about the one right below it?',csT7:'7 ½ is what the stair was planned for.',csNums:'Compare the numbers. Which step sits too high?',csWood:'Look at the cards on the side of the stair.'},list:['csT1','csT2','csT3','csT4','csT5','csT6','csT7']},
  async play(c){await c.fly({at:F(-120,36,-36),yaw:-6,pitch:9,dist:5.6},1500);c.tell('Somebody put a shim under it: one inch.');await c.wait(2700)},
  why:'<p>Your feet expect every step to be like the last one. So the steps of a stair may not differ by more than <b>¼ inch</b> in height, and the same goes for how deep they are. One wrong step makes two wrong heights: the one up to it and the one after it.</p>'},

 {title:'A stepladder is not a wall ladder',say:'<p>Second floor. Noor has to put mud on the joints up high. The stepladder is folded shut and leans on the drywall. “It is only for a minute,” Noor says.</p>',
  scene:{read:[]},view:{at:F(52,157,-92),yaw:9,pitch:23,dist:14},start:c=>put(c,{stepl:'lean',crew:['wall']}),
  ask:{q:'You are in charge here. What do you say?',a:['“I will hold the bottom for you.”','“Open it, and lock the arms on both sides.”','“Put it at a flatter angle, so it cannot tip back.”'],c:1,why:['You would hold a ladder that was not made for this. Its feet are cut to stand open, so only an edge of them touches the floor.','','Flatter makes the feet slide out sooner. What was this ladder made to do?']},
  async play(c){set(c,{stepl:'open'});c.tell('Open, all four feet flat, arms locked.');await c.fly({at:F(48,154,-66),yaw:26,pitch:27,dist:12.5},1700);await c.wait(2000)},
  why:'<p>A ladder may be used <b>only for what it was designed for</b>. A stepladder is made to stand on four feet. It needs a metal arm or a lock that holds it open. Need to lean one on a wall? Get a ladder that was made to lean.</p>'},

 {title:'The highest step',say:'<p>Now it stands right. The joint is up near the top of the wall, and Noor asks how high up you may stand on this ladder.</p>',
  scene:{read:[]},view:{at:F(40,163,-58),yaw:-24,pitch:25,dist:12},start:c=>{put(c,{stepl:'open',crew:[],boots:F(70,120.2,-56)});c.S.boots.rotation.set(0,0,0)},
  place:{ask:'Drag the boots to the highest place where OSHA lets you stand.',tool:c=>c.S.boots,home:F(70,120.2,-56),grip:'Boots',spots:c=>({cap:c.S.step(72),top:c.S.step(60),good:c.S.step(48),low:c.S.step(24)}),names:{cap:'On the very top',top:'First step below the top',good:'Second step below the top',low:'Second step from the floor'},want:'good',hints:{cap:'There is nothing left to lean on or hold. That is not a step at all.',top:'That one is off limits too. Your knees would be above the top of the ladder.',low:'You may stand there. But there is a higher one that is still allowed.'}},
  async play(c){c.S.boots.position.set(...c.S.step(48));c.rig.shade();c.tell('Here the ladder still comes up in front of your legs.');await c.fly({at:F(40,170,-58),yaw:-40,pitch:16,dist:9},1700);await c.wait(2000)},
  why:'<p>You may not stand on <b>the top</b> of a stepladder, and not on <b>the top step</b> below it. If you cannot reach from the next one down, you need a taller ladder or a platform. The label on the ladder may set a lower limit. Then the label wins.</p>'},

 {title:'Nail up a ladder',say:'<p>The carpenter builds a wood ladder for the site. The side rails lie ready. The pieces you step on are called <b>cleats</b>. The first try is 17 inches apart.</p>',
  scene:{read:['cleat']},view:{at:F(94,26,92),yaw:-8,pitch:38,dist:21},start:c=>put(c,{cleat:17,ladders:null,crew:['build']}),
  slide:{ask:'Set a space that OSHA allows, the same all the way up.',label:'Cleat to cleat',min:7,max:18,step:1,from:17,best:12,unit:'in',digits:0,on(v,c){c.S.set({cleat:v});c.rig.shade()},goal:v=>near(v,10,14)||(v<10?'Too tight. Your boots need more room, and your feet lose count. Go wider.':'Too far. That is a stretch on every step, with tools on your belt. Go closer.')},
  async play(c){c.tell(`${c.S.now.cleat} inches, center to center, all the way.`);await c.wait(2700)},
  why:'<p>The steps of a ladder are <b>10 to 14 inches</b> apart, from the middle of one to the middle of the next. They are level and <b>evenly spaced</b> when the ladder is up. It makes no difference if a factory built it or your own carpenter did.</p>'},

 {title:'The broken rung',say:'<p>A forklift backed into this ladder. One rung is broken. The crew wants to go up now. A roll of tape and some scrap wood lie right there.</p>',
  scene:{read:[]},view:{at:F(174,62,46),yaw:-4,pitch:11,dist:30},start:c=>put(c,{ladders:'swap',crew:[]}),
  order:{ask:'Tap three things in order: mark it, take it away, bring what they need.',want:['csTag','csRack','csGood'],list:['csTag','csRack','csGood','csDuct','csStick'],hint:'First nobody may trust it by mistake. Then it has to be gone. Then the crew still needs a way up.',hints:{csDuct:'Tape hides the break and holds nobody.',csStick:'A stick is not a rung. A repair has to make it as good as it was built.',csBad:'That is the bad one. What tells the next person not to climb it?',csTag:'You need that first. It takes ten seconds.',csRack:'It belongs there. But first, what if somebody grabs it on the way?',csGood:'They need it. But first deal with the bad one.'},on:(n,c)=>{if(n==='csTag')set(c,{tag:1});if(n==='csRack'){set(c,{tag:1});to(c,1300,{out:1})}if(n==='csGood')set(c,{tag:1,out:1,fresh:1})}},
  async play(c){set(c,{tag:1,out:1,fresh:1});c.tell('Tagged, set aside, and the crew can work.');await c.wait(2800)},
  why:'<p>A ladder with a broken part gets marked or tagged <b>“Do not use” right away</b>. Then it stays out of service until it is repaired. A repair has to bring it back to the way it was designed. Tape and a stick do not do that.</p>'},

 {title:'A ladder behind a door',say:'<p>Amara has to wire the light over the hallway door. The only place for the ladder is right in front of it. People come through that door all day.</p>',
  scene:{read:[]},view:{at:F(124,158,-76),yaw:12,pitch:30,dist:16},start:c=>put(c,{stepl:'door',door:.3,crew:['door']}),
  ask:{q:'What has to happen before Amara goes up?',a:['Hang a sign on the door: “Ladder! Open slowly.”','Do it at lunch, when fewer people come through','Block the door on both sides, and send people around another way'],c:2,why:['The sign trusts every single person to read it with their hands full. One push is enough.','Fewer is not none. The ladder can be hit by the one person who forgot something.','']},
  async play(c){await to(c,700,{door:0});set(c,{fence:1});c.tell('Door shut. One barrier here, one in the hallway.');await c.fly({at:F(118,140,-88),yaw:6,pitch:72,dist:21},1900);await c.wait(2300);await c.fly({at:F(122,152,-70),yaw:12,pitch:36,dist:18},1700)},
  why:'<p>A ladder in a doorway, a hallway or a driveway can get knocked over. So it has to be <b>secured</b> so nobody can move it, or a <b>barricade</b> keeps people and carts away. A stepladder in the middle of a floor is hard to tie to anything. So here you close the door.</p>'},

 {title:'Monday’s way up',say:'<p>It is Friday. On Monday, 27 people go up this stair for the first time. You are the lead. The stair stands, but it has no rails yet, and a chain keeps people off.</p>',
  scene:{read:[]},view:{at:F(-74,60,0),yaw:-22,pitch:11,dist:29},start:c=>put(c,{rail:null,plan:1,chain:1,ladders:null,crew:['talk']}),
  order:{ask:'Tap the four things in the order you do them.',want:['csPlanBoard','csBundle','csTalk','csChain'],list:['csPlanBoard','csBundle','csTalk','csChain'],hint:'Count first. Then build it complete. Then look it over and teach. Only then open it.',hints:{csWood:'It is almost ready. What does it still need, and who has to know what?',csPlanBoard:'You need that first. It tells you how many people go up, and which way.',csBundle:'The rails come right after the plan. Without them there is nothing to look over.',csTalk:'They look over the finished stair and learn how to use it. Is it finished?',csChain:'That comes last. Once it is down, people go up.'},on:(n,c)=>{if(n==='csBundle')set(c,{rail:36.5});if(n==='csChain')set(c,{rail:36.5,chain:0})}},
  async play(c){set(c,{rail:36.5,chain:0});c.tell('Planned, finished, checked and taught. Now it is open.');await c.wait(2800)},
  why:'<p>The rails go on <b>before</b> anyone starts the work that needs the stair. And everyone who uses stairs and ladders gets trained as needed, by a <b>competent person</b>. That is someone who can spot what is wrong and has the power to get it fixed right away.</p>'}
 ]});
})();
