// needs: gear/people place gear/osha-body-work
/* Your back is not a crane: change the job so it does not wear out the body. A lesson of the OSHA 30 tutor, construction and general industry. */
(function(){
'use strict';
const F=(x,y,z)=>[x/12,y/12,z/12],near=(v,a,b)=>v>=a-1e-6&&v<=b+1e-6,ease=t=>t*t*(3-2*t);
const BASE={show:[],dist:22,lever:0,shelf:8,bench:22,take:0,ride:0,shaft:0,quiet:0,mark:0,up:0,pads:0,help:0,roll:0,spots:0,raise:0,line:0,slide:0,swap:0,cartOn:0,ductOn:0,cartAt:null,you:null,youPose:'stand'};
const CART=F(-130,0,-36),DUCT=F(-252,0,-66);
const put=(c,s={})=>{const a=c.S.cart,d=c.S.duct;a.position.set(...CART);a.rotation.set(0,0,0);d.position.set(...DUCT);d.rotation.set(0,0,0);c.S.set({...BASE,...s});c.rig.shade();c.refresh?.()};
const set=(c,v)=>{c.S.set(v);c.refresh();c.rig.shade()};
/** Move numbers from where they are to where they should be. */
const to=(c,ms,v)=>{const a={};for(const k in v)a[k]=c.S.now[k];return c.go(ms,t=>{const e=ease(t),o={};for(const k in v)o[k]=a[k]+(v[k]-a[k])*e;c.S.set(o);c.refresh();c.rig.shade()},'line')};
const HM=h=>Math.min(1,10/h),VM=v=>1-.0075*Math.abs(v-30),hands=c=>c.S.now.shelf+8;

Rig.lesson({
 slug:'body-work',title:'Your back is not a crane',watch:'Watch what happens.',
 view:{at:F(-215,38,-70),yaw:3,pitch:11,dist:32},
 reads:{box:['The box',()=>30,0,'lb',''],far:['From ankles to box',c=>c.S.now.dist,0,'in.',''],pull:['Back pulls (model)',c=>30*c.S.now.dist/2,0,'lb',v=>v<=165?'good':v>240?'bad':'warn'],limit:['NIOSH limit',c=>51*HM(c.S.now.dist),0,'lb',v=>v>30?'good':'bad'],
  hands:['Hands at',hands,0,'in.',''],left:['Limit that is left',c=>100*VM(hands(c)),0,'%',v=>v>=94?'good':v<85?'bad':'warn'],
  work:['Hands work at',c=>c.S.benchHands(),0,'in.',''],elbow:['Elbows at',c=>c.S.elbowY,0,'in.','']},
 build(c){const g=Rig.Gear.bwShop();c.S=g.userData;c.rig.add(g);put(c);Rig.place(c.rig,'bwHall')},
 done:'You changed twelve jobs, and no one had to be stronger.',
 end:'<p><b>Next shift, before the first lift:</b> pick one job your crew does a lot. Watch it for five minutes. Look for the far reach, the bend, the twist and the shaking tool. Then ask the person who does it: “What would make this easier?” Change one thing before lunch.</p>',
 stops:[
 {title:'What hurts later',say:'<p>You lead this crew. Nobody is hurt today. But four people work in a way that can wear out a back, a shoulder or a hand over months.</p>',
  scene:{read:[]},view:{at:F(-215,38,-70),yaw:3,pitch:11,dist:32},start:c=>put(c,{show:['crew']}),
  order:{ask:'Tap the four people, from left to right. What does each job do to the body?',want:['bwReach','bwTwist','bwShake','bwForce'],hint:'Tap the people, not the things. Start on the left, at the green bin.',hints:{bwBin:'The bin is part of the problem. Tap the person who has to reach into it.',bwLow:'Low boxes make people bend. Tap the person who does.',bwFrame:'Tap the person who holds the tool.',bwMotor:'Tap the person who carries it.',bwTwist:'Yes, but somebody stands farther left.',bwShake:'Yes, but not yet. Go from left to right.',bwForce:'Yes, but that is the last one on the right.'},list:['bwReach','bwTwist','bwShake','bwForce','bwBin','bwLow']},
  async play(c){for(const [x,t] of [[-330,'A long reach. The arms are far out, and the back has to hold it all.'],[-240,'Bend and twist, both at once. The feet did not move.'],[-138,'Shaking hands, the same move, hour after hour.'],[-46,'A lot of force. Too much for one person.']]){await c.fly({at:F(x,36,-66),yaw:3,pitch:9,dist:11.5},1000);c.tell(t);await c.wait(2100)}await c.fly({at:F(-215,38,-70),yaw:3,pitch:11,dist:34},1200)},
  why:'<p>Look for four things: <b>force, reach, bend or twist, and the same move or shaking again and again</b>. One bad lift can hurt you. But small strains can also add up, day after day, before you feel much. Two of these at once are worse than one.</p>'},

 {title:'Bring it close',say:'<p>Priya holds a box of 30 pounds. It never gets heavier. But the farther out it is, the harder the back has to pull to hold it. Blue is the box. Red is the back.</p>',
  scene:{read:['box','far','pull','limit']},view:{at:F(-292,42,-66),yaw:4,pitch:6,dist:12.5},start:c=>put(c,{show:['lift'],dist:24,lever:1}),
  slide:{ask:'Slide the box to where the back has the least to do.',label:'From ankles to box',min:10,max:25,step:1,from:24,best:10,unit:'in.',digits:0,on(v,c){c.S.set({dist:v})},goal:v=>near(v,10,11)||(v>17?'The red arrow is still long. Bring the box in.':'Better. Now all the way to the body.')},
  async play(c){await to(c,500,{dist:10});c.tell('Same box, same person. The back pulls much less.');await c.wait(2600);await to(c,1500,{dist:24});c.tell('Far out again, and the pull is more than twice as big.');await c.wait(2400);await to(c,1300,{dist:10})},
  why:'<p><b>Close is light.</b> Your back is on the short end of a lever, and the box is on the long end. The number for the pull comes from a simple model, and it leaves out the weight of your own body. But NIOSH has a real limit for lifting, and it drops the same way: <b>twice as far out, half as many pounds</b>.</p>'},

 {title:'Between knee and shoulder',say:'<p>These 40-pound boxes come and go all day. Sam gets them from the bottom of the rack. You can hang the shelf at any height.</p>',
  scene:{read:['hands','left']},view:{at:F(-92,42,-70),yaw:-14,pitch:7,dist:13.5},start:c=>put(c,{show:['shelf'],shelf:8}),
  slide:{ask:'Move the shelf to the best height for a heavy box.',label:'Height of the shelf',min:8,max:60,step:1,from:8,best:22,unit:'in.',digits:0,on(v,c){c.S.set({shelf:v})},goal:v=>near(v,17,30)||(v<18?'Sam still has to bend. Higher.':'Now the box is up near the chest or over it. The arms and shoulders do the work. Lower.')},
  async play(c){await to(c,700,{shelf:22});c.tell('The hands are 30 inches up. Much less bend.');await c.wait(2500);await to(c,1700,{shelf:60});c.tell('Too high is hard too. That is for light things.');await c.wait(2300);await to(c,1400,{shelf:22})},
  why:'<p>Heavy things live in the <b>power zone</b>: above the knees, below the shoulders, close to the body. In the NIOSH math, the best height for the hands is <b>30 inches</b>. The limit gets smaller with every inch above or below. Put light things up high and down low.</p>'},

 {title:'Turn your feet',say:'<p>Lena moves boxes of 35 pounds from the table to a cart. If the cart stands in the wrong place, Lena’s back does the turning.</p>',
  scene:{read:[]},view:{at:F(-222,30,-66),yaw:8,pitch:27,dist:17},start:c=>put(c,{show:['layout'],cartOn:1}),
  place:{ask:'Drag the cart to a place where Lena has to step, and will not twist.',tool:c=>c.S.cart,home:CART,grip:'Cart',spots:{beside:F(-206,0,-92),step:F(-184,0,-78),behind:F(-250,0,-38)},names:{beside:'Right next to the feet',step:'Two steps away',behind:'Close behind the back'},want:'step',hints:{beside:'So close, the feet stay put and the back twists. Leave room for a step.',behind:'Now it is half a turn every time, with no room for the feet. Try the side, with some space.'}},
  async play(c){c.S.now.cartAt=[66,2];await to(c,1000,{take:1});c.tell('Box close to the body.');await to(c,1400,{take:2});c.tell('The feet turn first. Nose and toes point the same way.');await c.wait(1300);await to(c,1300,{take:3});c.tell('A step or two, and the box goes down straight in front.');await to(c,1200,{take:4});await c.wait(2000)},
  why:'<p>Do not twist with a load. <b>Step, and turn your whole body.</b> But do not only tell people that. Set up the place so the feet have room and have a reason to move. If the cart stands so close that you can reach it without a step, most people will twist.</p>'},

 {title:'Two people or a cart?',say:'<p>This motor has to go to the truck, about 60 feet away. The tag says 130 pounds. Kofi says, “I can call somebody. Two of us can carry it.”</p>',
  scene:{read:[]},view:{at:F(20,36,-70),yaw:3,pitch:11,dist:20},start:c=>put(c,{show:['motor']}),
  pick:{ask:'What is the best way to move it? Tap it.',want:'bwHand',hint:'Which one takes the weight off people?',hints:{bwMate:'Half of 130 is 65 pounds for each person, all the way to the truck. And two people who walk with one load can trip. Is there something with wheels?',bwBelt:'The belt does not take a pound off. And NIOSH does not recommend back belts for this.',bwCreep:'Pulling it over the floor with a rope is hard work, and it can tip. Look for wheels.',bwMotor:'That is the load. What will carry it?',bwTruck:'That is where it goes. How does it get there?'},list:['bwHand','bwMate','bwBelt','bwCreep']},
  async play(c){set(c,{ride:.001});c.tell('The plate goes under, and the strap goes around.');await c.wait(1900);await to(c,1300,{ride:1});c.tell('Tip it back until it balances. Now the wheels carry the weight.');await c.wait(1900);await Promise.all([to(c,4200,{ride:2}),c.fly({at:F(170,34,-70),yaw:3,pitch:11,dist:17},4200)]);c.tell('Push, look ahead, and keep the way clear.');await c.wait(1700)},
  why:'<p><b>Wheels beat muscles.</b> Two people cut the load in half, but NIOSH calls that a fix for now, not for good. It brings its own danger of slips, trips and falls. If two people must lift, take partners of about the same height, plan the way, and let one person give the count.</p>'},

 {title:'Overhead all day',say:'<p>Noor drills 200 holes in the wood beams today, all over the head. Arms up, neck back, dust in the face.</p>',
  scene:{read:[]},view:{at:F(-492,52,-116),yaw:4,pitch:4,dist:15.5},start:c=>put(c,{show:['drill']}),
  pick:{ask:'What gets those arms down? Look around, and tap it.',want:'bwShaft',hint:'The hole stays up there. Does the drill have to be up there too?',hints:{bwStep:'Higher feet, but then you stand on a step and push up. That is good for a few holes, not for 200.',bwWrap:'A wrap does not bring the arms down.',bwRadio:'Music is nice. The arms are still up.',bwDrill:'What could go between the drill and the hole?',bwHold:'What could go between the drill and the hole?',bwBeams:'The beams stay where they are. What about the drill?'},list:['bwShaft','bwStep','bwWrap','bwRadio']},
  async play(c){set(c,{shaft:1});c.tell('The drill hangs near the waist now. The long shaft does the reaching.');await c.wait(3000);await c.fly({at:F(-496,62,-120),yaw:6,pitch:3,dist:8.5},1300);c.tell('The loose orange sleeve covers the spinning shaft. The hand holds the sleeve, never bare steel.');await c.wait(3400);await c.fly({at:F(-492,52,-116),yaw:4,pitch:4,dist:15.5},1200)},
  why:'<p>The shoulders are at risk when the <b>arms stay up</b>, more so with force and the same move again and again. A long bit shaft lets you hold the drill <b>below the shoulder, close to the waist</b>. It does not fix everything: the neck still looks up. So take turns, and wear your eye protection.</p>'},

 {title:'The tool that shakes',say:'<p>Tightening bolts, all afternoon. The old wrench shakes hard. Look at the cards: a bigger number means more shaking in your hands.</p>',
  scene:{read:[]},view:{at:F(162,45,-216),yaw:2,pitch:13,dist:10.2},start:c=>put(c,{show:['tools']}),
  order:{ask:'Tap three things, best help first: less shaking, less time, then something for the hands.',want:['bwNew','bwTimer','bwGloves'],hint:'First the tool, then the clock, then the hands.',hints:{bwOld:'It shakes twice as much as the other one.',bwTape:'Tape on a handle makes it thicker. It does not make the tool shake less.',bwTimer:'Yes, but something helps more: a tool that shakes less.',bwGloves:'Yes, but gloves come last. They may not be enough by themselves.'},list:['bwNew','bwTimer','bwGloves','bwOld','bwTape']},
  async play(c){set(c,{mark:1});c.tell('A tool that shakes less, and is kept in good shape.');await c.wait(2300);set(c,{quiet:1});c.tell('The old one is off the table.');await c.wait(2000);c.tell('Then the clock: a break from shaking, or somebody else’s turn. Then warm, dry hands in tested gloves.');await c.wait(3600)},
  why:'<p>Years of shaking can damage the nerves and blood vessels in your hands. <b>It can be prevented, but it cannot be cured.</b> So start with a tool that shakes less, then cut the time on it. Gloves help some, but do not count on them alone. Hold the tool as lightly as you safely can.</p>'},

 {title:'Raise the bench',say:'<p>Ivan puts screws in blower housings for four hours. The bench is low, so Ivan hangs over it. The legs of this bench go up and down.</p>',
  scene:{read:['work','elbow']},view:{at:F(18,38,-70),yaw:5,pitch:8,dist:12.5},start:c=>put(c,{show:['bench'],bench:22}),
  slide:{ask:'Set the bench so the hands work just below the elbows.',label:'Height of the bench',min:22,max:40,step:1,from:22,best:35,unit:'in.',digits:0,on(v,c){c.S.set({bench:v})},goal:v=>near(v,33,37)||(v<33?'Ivan still leans over. Higher.':'Now the hands are up at the elbows or over them, and the shoulders creep up. A little lower.')},
  async play(c){await to(c,500,{bench:35});c.tell('The back is straight, and the shoulders hang loose.');await c.wait(2500);c.tell('The green line is where the elbows are. The next person may be taller or shorter, so set it again.');await c.wait(3300)},
  why:'<p>Set the <b>work</b>, not the bench. What counts is where the hands are, and a tall housing brings them up. For this kind of work, <b>a bit below the elbow</b> is a good place to start. That is good practice, not an OSHA rule. Heavy work goes lower, fine work goes higher.</p>'},

 {title:'Off your knees',say:'<p>Luis has three hours of screws to put into duct. The floor is the work bench. The knees are on concrete, and the back is bent.</p>',
  scene:{read:[]},view:{at:F(-228,28,-66),yaw:4,pitch:19,dist:17.5},start:c=>put(c,{show:['duct'],ductOn:1}),
  place:{ask:'Drag the duct to where Luis can work standing up.',tool:c=>c.S.duct,home:DUCT,grip:'Duct',spots:{horses:F(-158,28.2,-90),card:F(-212,.6,-30),low:F(-322,10.8,-92)},names:{horses:'On the sawhorses',card:'On the cardboard',low:'On the two pallets'},want:'horses',hints:{card:'Softer for the duct. The knees are still down there.',low:'A foot higher is not enough. Luis still kneels or bends.'}},
  async play(c){set(c,{up:1});c.tell('The same screws, standing up.');await c.wait(2500);set(c,{pads:1});await c.fly({at:F(-150,24,-60),yaw:3,pitch:17,dist:15},1300);c.tell('Some work has to stay on the floor. Then: thick knee pads, a low seat on wheels, and short turns.');await c.wait(3700)},
  why:'<p>A lot of kneeling and squatting can hurt the knees for good. So first <b>bring the work up</b> to about waist height, on sawhorses, a table or a lift. Knee pads come second. They make the floor softer, but they do not get you off it, and your back is still bent.</p>'},

 {title:'Numb fingers',say:'<p>Omar puts the wrench down and rubs one hand. “It’s nothing. My fingers go numb at night. It’s been two weeks.”</p>',
  scene:{read:[]},view:{at:F(-24,42,-70),yaw:3,pitch:8,dist:13},start:c=>put(c,{show:['talk'],you:[-58,-60,1.1],youPose:'talk'}),
  ask:{q:'You are the lead. What do you do?',a:['Tell Omar to shake it out and see how it is next month','Thank Omar, change the job today, and get it reported and looked at','Give Omar thicker gloves and the same wrench'],c:1,why:['Two weeks is already a sign. The sooner somebody looks at it, the better.','','The wrench still shakes. And nobody has looked at the hand.']},
  async play(c){set(c,{youPose:'point',help:1});c.tell('“Good that you told me. You are off the wrench for today.”');await c.wait(2900);set(c,{youPose:'talk'});c.tell('“Let’s write it down, and get you to somebody who can check it.”');await c.wait(2900);c.tell('And then: who else uses that wrench?');await c.wait(2300)},
  why:'<p>Numb or tingling fingers, white fingertips in the cold, a weak grip, pain that is still there in the morning: these are <b>early signs</b>. A lead does not say what illness it is. A lead <b>says thanks, changes the job, gets it reported</b>, and helps the person get checked. And nobody may be punished for reporting.</p>'},

 {title:'Touch it once',say:'<p>40 sheets of drywall come off the truck, 70 pounds each. They go up on the new wall, over on the left. Tuan asks you, “Where do you want them?”</p>',
  scene:{read:[]},view:{at:F(-40,34,-130),yaw:-46,pitch:17,dist:43},start:c=>put(c,{show:['yard'],spots:1}),
  pick:{ask:'Tap the spot for the stack.',want:'bwC',hint:'How often will hands have to move these sheets again?',hints:{bwA:'Fast for the truck. But then your crew carries 40 sheets across the whole shop.',bwB:'That is halfway. Somebody still carries every sheet, and the stack is in everybody’s way.',bwStuds:'Yes, that is where they go up. Which spot is right in front of it?',bwTruck:'They have to come off the truck. Where to?',bwStack:'That is the load. Which letter is the best spot?'},list:['bwA','bwB','bwC']},
  async play(c){c.tell('The jack does the long way, one time.');await to(c,5600,{roll:1});await c.fly({at:F(-190,42,-170),yaw:3,pitch:14,dist:22},1500);c.tell('Now it is one short lift for each sheet, from the stack to the wall.');await c.wait(2800)},
  why:'<p>The lift you do not do cannot hurt you. <b>Every extra stop is one more lift</b> for each sheet. So tell the driver where it goes before the truck comes. Put it next to the work, on a floor that can hold it, and where nobody walks into it.</p>'},

 {title:'Rebuild one job',say:'<p>One person lifts boxes of pumps from a pallet on the floor to a bench. 45 pounds, 200 times a day. The crew wrote five ideas on cards.</p>',
  scene:{read:[]},view:{at:F(-30,53,-150),yaw:0,pitch:3,dist:12.4},start:c=>put(c,{show:['plan']}),
  order:{ask:'Tap the three that help, best first: no lift, a smaller lift, a shared lift.',want:['bwCard1','bwCard2','bwCard3'],hint:'First, what makes the lift go away? Then, what makes it easier? Last, who can share it?',hints:{bwCard4:'The box is just as heavy, and NIOSH does not recommend back belts for this.',bwCard5:'A poster does not lift anything. The job stays the same.',bwCard2:'Good idea, and it comes second. One card needs no lift at all.',bwCard3:'That helps, but the lift is as bad as before. Two cards are better.'},list:['bwCard1','bwCard2','bwCard3','bwCard4','bwCard5']},
  async play(c){await c.fly({at:F(-276,34,-86),yaw:4,pitch:12,dist:21},1700);c.tell('This is the job today. From the floor, 200 times.');await c.wait(2300);await to(c,2000,{raise:1});c.tell('Lift table: the box starts at a good height. That helps by next week.');await c.wait(2600);set(c,{swap:1});c.tell('Trading jobs shares the load. You can start that today.');await c.wait(2400);set(c,{raise:0,swap:0,line:1});c.tell('Rollers: nobody lifts at all.');await to(c,2200,{slide:1});await c.wait(1900)},
  why:'<p><b>Change the job before you change the person.</b> Take the lift away if you can. If not, make it closer, higher and lighter. Trading jobs helps today, but it only spreads the strain. NIOSH says it plainly: training alone does not fix a bad job. So start with what you can do today, and keep asking for the better fix.</p>'}
 ]});
})();
