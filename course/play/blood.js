// needs: gear/people place gear/osha-blood
/* Treat it all as if: handle blood at work without catching anything. A lesson of the OSHA 30 tutor, general industry. */
(function(){
'use strict';
const F=(x,y,z)=>[x/12,y/12,z/12],near=(v,a,b)=>v>=a-1e-6&&v<=b+1e-6,ease=t=>t*t*(3-2*t);
const BASE={same:0,crew:0,gl:0,tongs:0,level:.3,lid:0,sp:0,swept:0,pan:null,tow:0,tied:0,day:0,papers:0,eye:0,plan:0,chk:0};
const put=(c,s={})=>{c.S.set({...BASE,...s});c.rig.shade();c.refresh?.()};
const snap=(c,v)=>{c.S.set(v);c.rig.shade();c.refresh?.()};
/** Move numbers from where they are to where they should be. */
const to=(c,ms,v)=>{const a={};for(const k in v)a[k]=Array.isArray(v[k])?c.S.now[k].slice():c.S.now[k];return c.go(ms,t=>{const e=ease(t),o={};for(const k in v)o[k]=Array.isArray(v[k])?v[k].map((q,i)=>a[k][i]+(q-a[k][i])*e):a[k]+(v[k]-a[k])*e;c.S.set(o);c.refresh()},'line').then(()=>c.rig.shade())};
const STOOL=F(-58,22.8,10);

Rig.lesson({
 slug:'blood',title:'Treat it all as if',watch:'Watch what happens.',
 view:{at:F(10,46,-10),yaw:-8,pitch:10,dist:24},
 reads:{},
 build(c){const g=Rig.Gear.bbRooms();c.S=g.userData;c.rig.add(g);put(c,{scene:'people'});Rig.place(c.rig,'bbRooms')},
 done:'You kept the blood on the cloth, on the floor and in the box, and out of everybody.',
 end:'<p>On your next shift, open the first aid kit and find four things: gloves in your size, goggles, tongs and a hard box with room in it. Then ask your boss: <b>“Who here is trained to clean up blood, and who do we call if it gets on somebody?”</b> This lesson is not the yearly training. That one needs a person who can answer your questions.</p>',
 stops:[
 {title:'Does the rule cover you?',say:'<p>You lead the crew that keeps a sports center running. OSHA has a rule about germs that travel in blood. It covers people <b>whose job can bring them in touch with blood</b>. So you go through the jobs, one by one.</p>',
  scene:{read:[]},view:{at:F(3,35,24),yaw:-3,pitch:7,dist:17.6},start:c=>put(c,{scene:'people'}),
  pick:{ask:'Three of these jobs are covered. Tap the one that is not.',want:'bbDesk',hint:'Read the cards. Where is blood no part of the job?',hints:{bbAider:'Help for people who are hurt is this person’s job today.',bbCleaner:'Blood on a locker room floor is no surprise. Cleaning it up is part of the work.',bbLaundry:'Those towels come from the first aid room. Some of them have blood on them.'},list:['bbAider','bbCleaner','bbLaundry','bbDesk']},
  async play(c){snap(c,{crew:1});c.tell('These three get training, gloves and a free shot against hepatitis B.');await c.wait(3000);c.tell('And the ticket seller learns one thing: do not touch it, call one of the three.');await c.wait(2800)},
  why:'<p>The rule asks: <b>can you expect that this job brings somebody in touch with blood?</b> Your employer has to write the list of those jobs. Gloves do not take a job off the list. It counts what could happen without them.</p>'},

 {title:'Whose blood is it?',say:'<p>Three cloths lie in the first aid corner. Each has one small dark spot, and all three are dry. Rosa says: “That one is mine. I am healthy.”</p>',
  scene:{read:[]},view:{at:F(2,34,-26),yaw:-4,pitch:34,dist:9.2},start:c=>put(c,{scene:'cloths'}),
  ask:{q:'For which cloths do you put on gloves?',a:['Only for the one from the floor','For all three','For none of them. Dry blood is harmless'],c:1,why:['Rosa may feel fine and still carry something. And nobody ever tested Kofi.','','Dry does not mean dead. The virus for hepatitis B can last for days in a dry spot.']},
  async play(c){snap(c,{same:1});c.tell('Same spot, same rule. You do not have to know, and you do not have to ask.');await c.wait(3000)},
  why:'<p>Treat <b>all</b> human blood as if it could make you sick. That is the heart of the rule. You cannot see it, and the person may not know it. The hepatitis B virus can still infect somebody after <b>at least 7 days</b> on a dry surface.</p>'},

 {title:'Off without touching',say:'<p>The job is done. You look down at your own hands. The outside of both gloves is dirty, and the inside is clean. Your skin has to stay clean too.</p>',
  scene:{read:[]},view:{at:F(-214,42,-12),yaw:-8,pitch:21,dist:6.4},start:c=>put(c,{scene:'hands'}),
  order:{ask:'Get the gloves off. Tap the four places in order, and start with the left glove.',want:['bbCuffL','bbCuffR','bbCan','bbSink'],hint:'Dirty touches dirty. Clean touches clean.',hints:{bbSkin:'Your right glove is dirty. If it touches your bare arm, the germs are on your skin.',bbCuffR:'That is for a clean, bare finger. First you need a bare hand.',bbCan:'Not yet. Both gloves have to be off first.',bbSink:'That comes last, when the gloves are gone.',bbCuffL:'Start there: pinch it on the outside and peel it off.'},list:['bbCuffL','bbCuffR','bbSkin','bbCan','bbSink'],
   on(n,c){snap(c,{bbCuffL:{gl:1},bbCuffR:{gl:2},bbCan:{gl:3},bbSink:{gl:4}}[n])}},
  async play(c){c.tell('Glove to glove, then skin to skin. The dirty side ends up inside.');await c.wait(2800);c.tell('Soap and running water, every time. A glove can have a hole that you cannot see.');await c.wait(2800)},
  why:'<p>Pinch the <b>outside</b> of the first glove and peel it off. Then slide a bare finger <b>under</b> the other cuff and roll that one off over the first. Bin, soap, water. Gloves for one use are <b>never washed and never used again</b>.</p>'},

 {title:'Above the ceiling',say:'<p>You work on a duct. You stand on a platform with rails, with goggles and thin gloves on. You looked with a light before you reached in, and that was smart. A needle lies on the tile. Nobody knows how long it has been there.</p>',
  scene:{read:[]},view:{at:F(307,103,0),yaw:-4,pitch:36,dist:7.4},start:c=>put(c,{scene:'ceiling'}),
  pick:{ask:'You are trained for this. Tap what you pick it up with.',want:'bbTongs',hint:'What keeps your hand far away from the point?',hints:{bbLeather:'A needle goes through leather. Your fingers would be right behind it.',bbThinBag:'That is as thin as paper. The needle goes right through.',bbPort:'That is where it goes. But how do you get it in there?'},list:['bbTongs','bbLeather','bbThinBag','bbPort']},
  async play(c){await to(c,1500,{tongs:1});c.tell('Take it in the middle, with the point away from you.');await c.wait(1600);await to(c,2200,{tongs:2});snap(c,{tongs:3});c.tell('Straight into the hard box, and shut the lid. No cap back on, no bending.');await c.wait(2800)},
  why:'<p>Never pick up a needle with your hand, glove or no glove. <b>Bring the box to the needle</b>, not the needle to the box. Never bend it, break it or push the cap back on. No training or no tongs? Leave it there, keep people away and call the one who is trained.</p>'},

 {title:'How full is full?',say:'<p>This box takes needles, blades and broken glass. It is hard, it cannot leak, it stands upright, and it has a lid. A needle that is just thrown on top can stick the next person.</p>',
  scene:{read:[]},view:{at:F(12,44,-26),yaw:-6,pitch:13,dist:5.4},start:c=>put(c,{scene:'box',level:.3}),
  slide:{ask:'Slide the level up to where you close this box for good.',label:'Box is full to',min:0,max:100,step:5,from:30,best:75,unit:'%',digits:0,on(v,c){c.S.set({level:v/100})},goal:v=>near(v,70,80)||(v<70?'There is still room. Look for the line on the box.':'Too full. Now a point can stick out of the top, and somebody pushes it down with a hand.')},
  async play(c){snap(c,{level:.75});c.tell('Three quarters. The line on the box is there so that nobody has to guess.');await c.wait(2400);await to(c,900,{lid:1});c.tell('Shut it before you move it. A new box goes up right away.');await c.wait(2500)},
  why:'<p>OSHA says that the box may <b>never be overfilled</b>. The FDA says <b>about three quarters</b> is the time to stop. Never press things down, and never reach in. Close the lid <b>before</b> you carry it anywhere.</p>'},

 {title:'A spot on the floor',say:'<p>A small spot in the wash room. Thuy is trained and gets the spill kit. The sign already keeps people out. The label on the spray says that it kills hepatitis B and HIV.</p>',
  scene:{read:[]},view:{at:F(-206,24,4),yaw:-7,pitch:21,dist:13.4},start:c=>put(c,{scene:'spill'}),
  order:{ask:'Tap the five things in the order that Thuy needs them.',want:['bbWear','bbRoll','bbSpray','bbBag','bbSink'],hint:'Cover yourself, soak it up, kill what is left, pack it up, wash.',hints:{bbRoll:'Soon. But what has to be on your hands before you kneel down there?',bbSpray:'Spray works on a clean floor. What gets the wet part away first?',bbBag:'What would go in it now? First the floor has to be done.',bbSink:'That is the very last thing, when the gloves are off.'},list:['bbWear','bbRoll','bbSpray','bbBag','bbSink'],
   on(n,c){snap(c,{sp:{bbWear:1,bbRoll:2,bbSpray:3,bbBag:4,bbSink:5}[n]})}},
  async play(c){c.tell('The floor had to stay wet for 10 minutes. The label of this spray says so.');await c.wait(2800);c.tell('Towels and gloves are in the bag. Hands are washed. The sign can go when the floor is dry.');await c.wait(2800)},
  why:'<p><b>Soak it up first, then clean, then disinfect.</b> Under a layer of blood the spray does not do its job. And it needs time: the floor has to stay <b>wet as long as the label says</b>. Spray and wipe in one go only looks clean.</p>'},

 {title:'Broken glass',say:'<p>A bottle broke in the locker room, and somebody got cut. That person is with the first aider now. You swept up the glass with a brush and a dust pan. A few pieces have blood on them.</p>',
  scene:{read:[]},view:{at:F(-4,24,0),yaw:-5,pitch:19,dist:12.8},start:c=>put(c,{scene:'glass'}),
  place:{ask:'Bring the dust pan to the right place.',tool:c=>c.S.pan,home:STOOL,spots:{trash:F(-14,33,8),red:F(22,33,8),hard:F(58,32,8)},names:{trash:'Trash can',red:'Red bag',hard:'Hard sharps box'},want:'hard',grip:'Dust pan',hints:{trash:'Tonight somebody ties that bag and swings it against a leg.',red:'It is the right color, but it is only a bag. Glass cuts through it.'}},
  async play(c){snap(c,{pan:[58,33,8],swept:1,lid:0});c.tell('A piece of glass with blood on it counts just like a needle.');await c.wait(2600);snap(c,{pan:[-58,22.8,10],lid:1});c.tell('Lid shut. Then disinfect the brush, the dust pan and the floor.');await c.wait(2700)},
  why:'<p>Broken glass that may have blood on it is <b>never picked up by hand</b>, not even with gloves. Use a brush and a dust pan, or tongs. Then it goes in the <b>hard box</b>, because glass cuts through every bag.</p>'},

 {title:'What goes in the red bag?',say:'<p>Three things are left from the locker room. Most of it is normal trash. But some things have to go in the red bag. Ask yourself: <b>would blood come out if I squeezed it?</b></p>',
  scene:{read:[]},view:{at:F(20,30,-24),yaw:-5,pitch:31,dist:11.2},start:c=>put(c,{scene:'sort'}),
  pick:{ask:'Tap the one that has to go in the red bag.',want:'bbWet',hint:'Read the three cards.',hints:{bbBand:'One dry spot, and nothing would drip or flake off. That can go in the normal trash.',bbClean:'Those have no blood on them. They go in the normal trash.'},list:['bbBand','bbWet','bbClean']},
  async play(c){await to(c,2200,{tow:1});snap(c,{tied:1});c.tell('Tie it before you carry it. If the bag gets dirty on the outside, put it in a second one.');await c.wait(3000)},
  why:'<p>In the red bag: things that are <b>wet with blood and would drip</b>, and things with <b>dried blood that can flake off</b>. Red means “careful” to everybody who carries it. So does an <b>orange label</b> with the sign on it. A small bandage is not on that list.</p>'},

 {title:'The free shot',say:'<p>Thuy starts today, a Friday. Cleaning up blood is part of the job, and Thuy was trained this morning. There is a shot that protects against hepatitis B. As the lead you have to know the last day to offer it.</p>',
  scene:{read:[]},view:{at:F(22,58,-34),yaw:-5,pitch:7,dist:11.2},start:c=>put(c,{scene:'shot',day:1}),
  slide:{ask:'Slide to the last working day that OSHA allows.',label:'Working day',min:1,max:15,step:1,from:1,best:10,unit:'',digits:0,on(v,c){c.S.set({day:v})},goal:v=>v===10||(v<10?'You may offer it this early, and that is a good idea. But it is not the last day yet.':'Too late. Thuy has been cleaning up blood for more than two weeks by then.')},
  async play(c){snap(c,{day:10});c.tell('10 working days after the start. Thuy pays nothing.');await c.wait(2600);snap(c,{papers:1});await c.fly({at:F(22,50,-30),yaw:-5,pitch:9,dist:11.2});c.tell('Thuy decides. If it is no, Thuy signs a paper, and can still say yes later.');await c.wait(2900)},
  why:'<p>The employer has to offer the hepatitis B shots <b>after the training and within 10 working days</b> of the start of the job. They are <b>free</b>, at a good time and place. Nobody can force you. If you say no, you <b>sign for it</b>, and you can change your mind while you do this work.</p>'},

 {title:'It got in your eye',say:'<p>Omar from the laundry pulls a wet towel out of a bag. It snaps, and a drop hits Omar’s eye. Omar wipes it with a sleeve and says: “It is nothing. I will finish first.” You are the lead.</p>',
  scene:{read:[]},view:{at:F(-230,44,-20),yaw:-5,pitch:9,dist:13.6},start:c=>put(c,{scene:'eye'}),
  order:{ask:'What now? Tap the three things in order.',want:['bbEyewash','bbPhone','bbForm'],hint:'The eye first. Then the doctor. Paper last.',hints:{bbPhone:'A call takes minutes. What helps the eye right now?',bbForm:'You need it, but it can wait a little. The eye and the doctor cannot.'},list:['bbEyewash','bbPhone','bbForm'],
   on(n,c){snap(c,{eye:{bbEyewash:1,bbPhone:2,bbForm:3}[n]})}},
  async play(c){c.tell('Water, call, paper. And Omar goes to the clinic now, not after the shift.');await c.wait(2900);c.tell('Omar pays nothing. What the doctor finds stays between the doctor and Omar.');await c.wait(2800)},
  why:'<p>Flush the eye with water <b>right away</b>. For a stick or a cut: soap and water. Then tell the lead, and the employer sends you to a doctor <b>at once, for free</b>. It is urgent. Medicine against HIV has to start <b>within 72 hours</b>, and every hour counts.</p>'},

 {title:'The plan on the shelf',say:'<p>Every place with covered jobs has a written plan. It is good only if it is true today. You are the new lead, so you take it off the shelf and read it. Look at the date next to it, too.</p>',
  scene:{read:[]},view:{at:F(12,52,-30),yaw:-4,pitch:7,dist:6.4},start:c=>put(c,{scene:'plan'}),
  pick:{ask:'One line is out of date. Tap it.',want:'bbPlDate',hint:'Which line should have a newer date?',hints:{bbPlJobs:'Those are the three jobs that you found in the first step.',bbPlTrain:'March to December is less than a year. This one is still good.',bbPlShots:'Offered, and the papers are there. That is what the rule wants.',bbPlCall:'What to do, who to tell and a number. You tried it, and it works.'},list:['bbPlJobs','bbPlTrain','bbPlShots','bbPlDate','bbPlCall']},
  async play(c){c.tell('May 2025. That is 19 months ago.');await c.wait(2300);snap(c,{plan:1});c.tell('You go through it with the crew. Is there a new job? A safer tool? Then you date it.');await c.wait(3000)},
  why:'<p>The plan has to be checked and brought up to date <b>at least once a year</b>, and whenever a job changes. So does the training: <b>once a year, in paid time, with somebody who can answer your questions</b>. You have a right to see the plan. Ask for it.</p>'},

 {title:'Ready for the next one',say:'<p>Last night the night crew used the kit twice. Half of it is gone, and the box on the wall has reached its line. In one hour the center opens. You are the lead.</p>',
  scene:{read:[]},view:{at:F(5,56,-32),yaw:-5,pitch:9,dist:10.2},start:c=>put(c,{scene:'check'}),
  order:{ask:'Get the corner ready. Tap the four things in order.',want:['bbOld','bbNew','bbKit','bbCard'],hint:'What can hurt somebody comes first. Your name comes last.',hints:{bbNew:'It needs the place on the wall. What still hangs there, open?',bbKit:'Soon. First take care of what could stick somebody.',bbCard:'Your name says that it is all done. Is it?'},list:['bbOld','bbNew','bbKit','bbCard'],
   on(n,c){snap(c,{chk:{bbOld:1,bbNew:2,bbKit:3,bbCard:4}[n]})}},
  async play(c){c.tell('Shut the full one, hang up the empty one, fill the kit, try the phone number.');await c.wait(2800);c.tell('Only then do you sign.');await c.wait(2200)},
  why:'<p>The lid goes on <b>before</b> the full box comes off the wall. The new one goes up right away, so that no needle is left without a place. Gloves have to be there <b>in the right sizes</b>. A kit is only as good as the last person who filled it, so put a name on it.</p>'}
 ]});
})();
