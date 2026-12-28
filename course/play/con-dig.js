// needs: gear/people place gear/osha-con-dig
/* Read the dirt: what is down there, which soil it is, how far back the sides go, what a box, shores, a footing, a street and water change, and who says yes in the morning. A lesson of the OSHA 30 tutor, construction. */
(function(){
'use strict';
const F=(x,y,z)=>[x/12,y/12,z/12],near=(v,a,b)=>v>=a-1e-6&&v<=b+1e-6,ease=t=>t*t*(3-2*t);
const BASE={scene:'trench',open:0,table:'soil',read:0,x:0,d:60,w:48,r:0,v:0,L:220,soil:'B',type:null,plan:null,box:0,band:0,ladder:0,pipe:0,rod:0,shore:null,fill:0,garage:0,pin:0,truck:null,bars:0,crumbs:0,heap:null,ditch:0,pump:0,hose:null,wet:0,flow:0,only:0,check:null,rim:0,meter:0,gate:null,a:null,b:null,e:null};
const put=(c,s={})=>{c.S.set({...BASE,...s});c.place?.hide('front',c.S.cut());c.rig.shade();c.refresh?.()};
const snap=(c,v)=>{c.S.set(v);c.place?.hide('front',c.S.cut());c.rig.shade();c.refresh?.()};
/** Move numbers from where they are to where they should be. */
const to=(c,ms,v)=>{const a={};for(const k in v)a[k]=c.S.now[k];return c.go(ms,t=>{const e=ease(t),o={};for(const k in v)o[k]=a[k]+(v[k]-a[k])*e;c.S.set(o);c.refresh()},'line').then(()=>c.rig.shade())};
const HOSE=F(56,0,-22);

Rig.lesson({
 slug:'con-dig',title:'Read the dirt',watch:'Watch what happens.',
 view:{at:F(0,10,-150),yaw:12,pitch:18,dist:40},
 reads:{deep:['Depth',c=>c.S.now.d/12,1,'ft',''],foot:['Back for each foot down',c=>c.S.now.r/(c.S.now.d||1)*12,0,'in',''],plan:['Depth in the plan',()=>10,0,'ft',''],stick:['Steel above the straight part',c=>c.S.now.box-c.S.now.v,0,'in',v=>v>=18?'good':'bad'],foot0:['Bottom of the footing',()=>3,1,'ft',''],wet:['Water',c=>c.S.now.wet,0,'in',v=>v>2?'bad':'good']},
 build(c){const g=Rig.Gear.dgSite();c.S=g.userData;c.rig.add(g);put(c);c.place=Rig.place(c.rig,'dgSite');c.S.ground(c.place);put(c)},
 done:'You read the soil, picked the protection, and only then let people in.',
 end:'<p>On your next shift near a dig, ask two questions before anyone goes down: “<b>What soil type is it, and who decided that?</b>” and “<b>What holds these walls?</b>” You should get a letter, a name, and something you can point at. If one is missing, the crew stays up top until you have it.</p>',
 stops:[
 {title:'The pipe nobody marked',say:'<p>You lead the crew that digs here on Monday. You called 811, and the gas and water companies set their flags. The white lines show where the trench goes. Now you walk the yard yourself.</p>',
  scene:{read:[]},view:{at:F(4,6,-170),yaw:-14,pitch:30,dist:35},start:c=>put(c,{scene:'mark',e:[92,-120,-1.1]}),
  pick:{ask:'Tap the sign that something else may be down there.',want:'dgLid',hint:'What sits in the ground here and belongs to nobody?',hints:{dgGas:'The gas line is marked. You know about that one.',dgWater:'The water line is marked. You know about that one.',dgPaint:'Those lines are yours. They show where you want to dig.',dgDigger:'It is parked, with its bucket down. Look at the ground.',dgE:'They wait for your word. Look at the ground.'},list:['dgLid','dgGas','dgWater','dgPaint']},
  async play(c){c.tell('No flag, no paint. So the machine stays parked.');await c.fly({at:F(-50,2,-96),yaw:-10,pitch:34,dist:12},1400);await c.wait(2300);snap(c,{open:1});c.tell('You ask around, and dig here by hand. There it is: an old pipe.');await c.fly({at:F(0,-16,-60),yaw:10,pitch:33,dist:18},1600);await c.wait(2300);c.tag('dgBeam','Held up while the hole is open');await c.wait(2200)},
  why:'<p>Flags show only what somebody knows about. Before you dig, you find out about <b>every line you can expect</b> down there, old ones too. Close to it, you find the exact spot in a safe way. While the hole is open, you <b>protect it, hold it up or take it out</b>.</p>'},

 {title:'Three clods on a table',say:'<p>Three fresh clods from three digs. The competent person pushed a thumb into each one. The cards say how that went.</p>',
  scene:{read:[]},view:{at:F(0,31,-58),yaw:0,pitch:33,dist:10.5},start:c=>put(c,{scene:'table',table:'soil'}),
  order:{ask:'Tap them in order, from the strongest soil to the weakest.',want:['dgClodA','dgClodB','dgClodC'],list:['dgClodB','dgClodC','dgClodA'],hint:'The harder it is to push a thumb in, the stronger the soil.',hints:{dgClodA:'Look at the other two again.',dgClodB:'A thumb goes in when you push. Is there one that holds out better?',dgClodC:'A thumb slides right in. Can this be strong?',dgTable:'Look at the clods and their cards.'}},
  async play(c){snap(c,{read:1});c.tell('They have names: Type A, Type B and Type C.');await c.wait(3000)},
  why:'<p><b>Type A</b> is the strongest: a hard push makes only a dent. <b>Type C</b> is the weakest: the thumb slides in. <b>Type B</b> is in between. The competent person sorts the soil with at least <b>one test by eye and one by hand</b>. How far you dig back the sides depends on that letter.</p>'},

 {title:'How far back?',say:'<p>In Type A soil, each side goes back 9 inches for every foot of depth. In Type C, it is 18 inches. Type B is in between: 1 foot for every foot. This trench is 8 feet deep, and the board says B.</p>',
  scene:{read:['deep','foot']},view:{at:F(0,-24,-60),yaw:0,pitch:23,dist:47},start:c=>put(c,{d:96,r:24,L:160,type:'B'}),
  slide:{ask:'How far back does each side have to go, at least?',label:'Each side goes back',min:2,max:14,step:1,from:2,best:8,unit:'ft',digits:0,on(v,c){c.S.set({r:v*12})},goal:v=>near(v,8,8)||(v<6?'Much too steep. Not even strong Type A soil may stand like that for days. Go back more.':v<8?'That would do in Type A. This is Type B. Go back more.':'That holds. But you dig out dirt for nothing. What is the least?')},
  async play(c){c.tell('8 feet deep, 8 feet back.');await c.wait(2100);snap(c,{soil:'A',type:'A'});await to(c,900,{r:72});c.tell('In Type A, it would be 6 feet.');await c.wait(2200);snap(c,{soil:'C',type:'C'});await to(c,1100,{r:144});c.tell('In Type C, it would be 12 feet.');await c.wait(2400);snap(c,{soil:'B',type:'B'});await to(c,900,{r:96});c.tell('Same depth, three different trenches.');await c.wait(2000)},
  why:'<p>For each foot down, a side goes back <b>¾ foot in Type A</b>, <b>1 foot in Type B</b> and <b>1½ feet in Type C</b>. That is the steepest you may dig, for trenches up to 20 feet deep. If nobody has sorted the soil, dig it as Type C.</p>'},

 {title:'Mark it before you dig',say:'<p>Tomorrow your crew digs here: 10 feet deep, 4 feet wide at the bottom, Type B soil. You set the stakes tonight, so no truck and no dirt pile ends up in the wrong place.</p>',
  scene:{read:['plan']},view:{at:F(0,6,-70),yaw:0,pitch:25,dist:47},start:c=>put(c,{d:0,plan:4,L:160,type:'B',e:[-84,-352,.25]}),
  slide:{ask:'How far apart are the two top edges?',label:'Stake to stake',min:4,max:40,step:1,from:4,best:24,unit:'ft',digits:0,on(v,c){c.S.set({plan:v})},goal:v=>near(v,24,24)||(v===14?'You counted one side. Both sides go back.':v<24?'Too narrow. Add three things: the bottom, the left side and the right side.':'That is more than you need. Add three things: the bottom, the left side and the right side.')},
  async play(c){c.tell('10 feet, 4 feet, 10 feet. That makes 24.');await c.wait(2300);await to(c,2600,{d:120,r:120});snap(c,{rod:1});c.tell('The edges land right on your stakes.');await c.wait(2600)},
  why:'<p>The bottom, plus the depth twice: <b>4 + 10 + 10 = 24 feet</b>. The dirt pile stays at least 2 more feet back, and it needs room of its own. Do this sum <b>before</b> the digger comes. If your yard is too small for it, you plan shores or a box instead.</p>'},

 {title:'A box and a slope',say:'<p>This trench is 10 feet deep, in Type B soil. A box 8 feet tall stands on the bottom. Down there the soil stands straight up. Above that part, it slopes back.</p>',
  scene:{read:['stick']},view:{at:F(0,-52,-30),yaw:-7,pitch:20,dist:27},start:c=>put(c,{d:120,w:52,v:108,r:12,box:96,L:222}),
  slide:{ask:'How high may the straight part go, at most?',label:'Straight part of the wall',min:4,max:9,step:.5,from:9,best:6.5,unit:'ft',digits:1,on(v,c){c.S.set({v:v*12,r:(10-v)*12})},goal:v=>near(v,6.5,6.5)||(v>8?'The soil stands higher than the box. It could fall right in over the top.':v>7.9?'The soil is level with the top of the steel. What rolls down the slope would land inside.':v>6.5?'Better. But the steel has to stick out more: a foot and a half.':'That is safe. But you dig out more than you have to. What is the most?')},
  async play(c){snap(c,{band:1});await c.fly({at:F(14,-40,-20),yaw:-12,pitch:20,dist:17},1500);c.tell('The top 18 inches of steel stand free. They stop what rolls down.');await c.wait(2800)},
  why:'<p>When the lower part of the wall stands straight and the upper part slopes, the box reaches <b>at least 18 inches above</b> the straight part. The slope above it still follows the soil type. Here that is 1 foot back for each foot up.</p>'},

 {title:'Take the braces out',say:'<p>The pipe is in, and the first soil is back in the trench. Your crew has to get the timber shores out now. These walls still want to come in.</p>',
  scene:{read:[]},view:{at:F(0,-44,-30),yaw:-9,pitch:21,dist:24},start:c=>put(c,{d:96,w:43.6,L:216,shore:0,fill:11,pipe:1}),
  order:{ask:'Tap the orange braces in the order they come out.',want:['dgLow','dgMid','dgTop'],list:['dgTop','dgMid','dgLow'],hint:'Where can soil take over the job of a brace first?',hints:{dgTop:'The upper walls would have nothing left to hold them. Where is the soil already close?',dgMid:'There is still a gap below it, with nothing in it. Which one sits right above the soil?',dgLow:'Good eye. That one goes first.',dgBoards:'The boards stay until the braces are out. Look at the braces.',dgFill:'It holds the walls from the inside. Which brace can it replace first?'},on:(n,c)=>{if(n==='dgLow'){snap(c,{shore:1});to(c,1000,{fill:43})}if(n==='dgMid'){snap(c,{shore:2});to(c,1000,{fill:75})}if(n==='dgTop'){snap(c,{shore:3});to(c,1000,{fill:95.6})}}},
  async play(c){snap(c,{shore:3});await to(c,900,{fill:95.6});c.tell('A brace out, soil in, the next brace.');await c.wait(2800)},
  why:'<p>Shores come out <b>from the bottom up</b>. The soil goes back in <b>along with it</b>, so something always holds the walls. Let go of each brace <b>slowly</b> and watch. If another brace or the soil starts to move, stop.</p>'},

 {title:'Next to the garage',say:'<p>The new drain runs 3 feet from the neighbor’s garage. In the cut you see its footing, the concrete it stands on. Nothing has moved so far. You plan how deep the crew may go.</p>',
  scene:{read:['deep'],tags:{dgFoot:'Footing'}},view:{at:F(-280,-10,-20),yaw:12,pitch:13,dist:27},start:c=>put(c,{x:-246,w:52,d:12,L:222,garage:1}),
  slide:{ask:'Dig down. Stop at the last depth before the garage needs a plan of its own.',label:'Depth',min:1,max:6,step:.5,from:1,best:3,unit:'ft',digits:1,on(v,c){c.S.set({d:v*12})},goal:v=>near(v,3,3)||(v<3?'You are still above the bottom of the footing. You can go a little deeper.':'You are below the bottom of the footing. The soil that carries the garage could slip into your trench. Go back up.')},
  async play(c){c.tell('Level with the bottom of the footing. Stop here.');await c.wait(2300);snap(c,{pin:1});c.tag('dgPin','New piers');c.tell('To go deeper, the garage gets new support first.');await c.wait(2300);await to(c,1500,{d:72});snap(c,{box:78});c.tell('Then the trench goes on, with a box in it.');await c.wait(2500)},
  why:'<p>If digging <b>below the bottom of a footing</b> could put people in danger, one of these has to be true first. The building is <b>held up</b>, for example with new piers. The dig is in <b>solid rock</b>. Or a <b>professional engineer</b> approved that the dig will do no harm.</p>'},

 {title:'The trucks go by',say:'<p>You are the competent person here. The clod from this trench passed the thumb test for Type A. But loaded trucks roll by all day, a few steps from the edge. Kwame holds the pen: “So I write A?”</p>',
  scene:{read:['foot']},view:{at:F(226,0,-110),yaw:-19,pitch:22,dist:35},start:c=>put(c,{x:188,w:36,d:72,r:54,L:190,soil:'A',type:'?',truck:0,bars:1,b:[96,-300,.5]}),
  ask:{q:'What do you tell Kwame?',a:['“Yes, A. The thumb test decides.”','“No, B. And we cut the sides back more.”','“Yes, A, as long as the trucks go slow.”'],c:1,why:['The thumb tells you about the clod. What does the street do to the wall?','','Slow trucks weigh just as much, and the ground still shakes.']},
  async play(c){await to(c,2600,{truck:620});snap(c,{crumbs:1});c.tell('One truck went by, and some soil came loose.');await c.wait(2400);snap(c,{type:'B',crumbs:0});await to(c,1300,{r:72});c.tell('Type B: 12 inches back for each foot, not 9.');await c.wait(2600)},
  why:'<p>Soil that <b>heavy traffic shakes</b> is never Type A. The same goes for soil with <b>cracks</b> and soil that was <b>dug up before</b>. The weight of the trucks counts too. The competent person decides how much flatter the slope has to be because of it.</p>'},

 {title:'Deeper than 20 feet',say:'<p>Your next job is a pit for a pump station, 24 feet deep. Somebody has to say how its walls will be held. Four papers lie on your table.</p>',
  scene:{read:[]},view:{at:F(0,33,-68),yaw:0,pitch:58,dist:12.8},start:c=>put(c,{scene:'table',table:'plans'}),
  pick:{ask:'Tap the paper you may dig by.',want:'dgDoc3',hint:'Compare the depth on each paper with yours. And who stands behind it?',hints:{dgDoc1:'This table is good up to 20 feet. You go deeper.',dgDoc2:'The maker says up to 16 feet. More than that, and the steel may give.',dgDoc4:'It worked once, in another place. Who worked it out for this one?',dgTable:'Look at the four papers.'},list:['dgDoc1','dgDoc2','dgDoc3','dgDoc4']},
  async play(c){await c.fly({at:F(12.5,35,-68),yaw:0,pitch:62,dist:5.4},1400);c.tell('Made for this pit, by a professional engineer.');await c.wait(2700)},
  why:'<p>OSHA’s tables for slopes and shores <b>end at 20 feet</b>. For anything deeper, a <b>registered professional engineer</b> has to design the protection. It is in writing, with the engineer’s name on it. A copy stays <b>on the site</b> while the protection is being built.</p>'},

 {title:'Where does the water go?',say:'<p>It rained last night, and water stands in the trench. The box is in, but nobody goes down yet. The pump is ready to run. You decide where the hose ends.</p>',
  scene:{read:['wet']},view:{at:F(98,-10,-100),yaw:4,pitch:31,dist:41},start:c=>put(c,{d:72,w:52,box:78,ladder:1,L:222,wet:14,pump:1,ditch:1,heap:[128,-282],hose:HOSE}),
  place:{ask:'Drag the end of the hose to where the water should go.',tool:c=>c.S.refs.nozzle,home:HOSE,grip:'Hose',spots:{edge:F(34,0,-62),heap:F(118,20,-226),ditch:F(262,0,-70)},names:{edge:'At the edge of the trench',heap:'On the dirt pile',ditch:'In the ditch that runs downhill'},want:'ditch',move:()=>Rig.current?.S?.pull(),hints:{edge:'It runs right back in. And on the way, it softens the wall.',heap:'That turns the pile to mud, and mud slides. Where does water leave for good?'}},
  async play(c){snap(c,{hose:F(262,0,-70),flow:1,e:[92,-62,-.9]});c.tell('The water leaves, and it does not come back.');await to(c,3000,{wet:1});await c.wait(900);c.tell('A competent person watches the pump the whole time.');await c.wait(2500)},
  why:'<p>Nobody works in a trench where water <b>stands or runs in</b>, unless there is protection against it. Pumping is one way. Then a <b>competent person watches the pump</b>, because a pump can stop. After heavy rain, the trench gets a new check before anyone goes back in.</p>'},

 {title:'Three ways across',say:'<p>This trench is 7 feet deep, and boxes hold the soil. All day long, people have to cross it with tools in their hands. Somebody put up three ways to get over.</p>',
  scene:{read:[]},view:{at:F(0,2,-122),yaw:-12,pitch:40,dist:44},start:c=>put(c,{scene:'cross',b:[-60,-262,.3]}),
  pick:{ask:'Tap the one your crew may use.',want:'dgBridge',hint:'It is 7 feet down. What would stop somebody who trips halfway over?',hints:{dgPlank:'It bends, it can roll, and there is nothing to hold.',dgDeck:'It is wide and solid. But one wrong step to the side is a 7-foot fall.',dgShield:'The boxes hold the soil. They are no way across.'},list:['dgPlank','dgDeck','dgBridge']},
  async play(c){snap(c,{only:1});await c.fly({at:F(140,14,-124),yaw:-28,pitch:30,dist:18},1600);c.tell('One way across is left: the good one.');await c.wait(2700)},
  why:'<p>Where people have to cross a trench, there has to be a <b>walkway</b>. If it is <b>6 feet or more</b> above the bottom, it needs guardrails: a top rail about <b>42 inches</b> up, and a midrail. Take the bad ones away. If they stay, somebody will use them.</p>'},

 {title:'Before the first boot',say:'<p>It is 6:30, and the crew waits behind the barrier. Today you are the competent person. The sheet is empty, and nobody goes in before you say so.</p>',
  scene:{read:[]},view:{at:F(18,2,-130),yaw:-9,pitch:33,dist:36},start:c=>put(c,{d:72,w:52,box:78,ladder:1,L:222,pipe:1,check:0,rim:1,meter:1,gate:0,a:[-34,-330,.1],b:[26,-336,-.15]}),
  order:{ask:'Check from the outside in and from the top down. Then open it. Tap all four.',want:['dgRim','dgBox','dgMeter','dgGate'],list:['dgGate','dgMeter','dgRim','dgBox'],hint:'Read the four lines on the sheet.',hints:{dgRim:'That comes at the start: is there a crack, a sinking edge, something heavy too close?',dgBox:'The steel comes after the ground around it.',dgMeter:'Air and water at the bottom come after the box. You check them from up here.',dgGate:'That comes last. Once it is open, people go down.',dgSheet:'Read the lines. Then tap the real thing.',dgLadder:'It is in place. It is not on the sheet as a line of its own.',dgPipe:'That is the job. First comes the check.',dgA:'They are waiting for you.',dgB:'They are waiting for you.'},on:(n,c)=>snap(c,n==='dgRim'?{check:1}:n==='dgBox'?{check:2}:n==='dgMeter'?{check:3}:{check:4,gate:1})},
  async play(c){snap(c,{check:4,gate:1});c.tell('Four looks, four ticks. Now the crew can go to work.');await c.wait(2900)},
  why:'<p>A competent person checks the trench, <b>the ground next to it</b> and the protection <b>every day before work starts</b>. Then again during the shift as needed, and after each rainstorm. If something is wrong, nobody goes in until it is fixed. OSHA sets no order. This one keeps you safe up top until the end.</p>'}
 ]});
})();
