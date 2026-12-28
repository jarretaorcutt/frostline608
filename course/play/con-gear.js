// needs: gear/people place gear/osha-con-gear
/* Dressed for the site: picking, fitting, checking and paying for protective gear on a building site. A lesson of the OSHA 10 tutor, construction. */
(function(){
'use strict';
const F=(x,y,z)=>[x/12,y/12,z/12],ease=t=>t*t*(3-2*t);
const SITE=['hat','glasses','vest','boots'],BASE={bench:null,show:0,gone:[],crew:{},cards:{},size:1,shade:10,arc:0,lens:0,rail:1,saw:0,jobs:0};
const put=(c,s={})=>{c.S.set({...BASE,...s});c.S.mask.visible=false;c.rig.shade();c.refresh?.()};
const set=(c,v)=>{c.S.set(v);c.refresh();c.rig.shade()};
const TABLE={at:F(-150,41,-28),yaw:-2,pitch:20,dist:8.8},SIZES=['XS','S','M','L','XL','2XL'];
const WELD={at:F(268,53,-30),yaw:-3,pitch:6,dist:8.4};
const FOUR=(lab,hv)=>({laborer:{at:[15,0,.1],wear:lab},welder:{at:[50,-4,.04],wear:[...SITE,'hoodHand']},hvac:{at:[86,0,-.04],wear:hv},elec:{at:[122,-4,-.1],wear:[...SITE,'coil']}});
const NO_HAT=['cap','glasses','vest','boots','shovel'],NO_EYES=['hat','vest','boots','beard'];
const MASKS=ok=>({crew:{hvac:{at:[24,0,.08],wear:[...SITE,'beard']},laborer:{at:[60,0,0],wear:SITE},elec:{at:[98,0,-.08],wear:ok?[...SITE,'mask']:SITE}},cards:{hvac:'cgCardAll',laborer:'cgCardNoFit',elec:'cgCardAll'}});
const ROOF={at:F(564,82,-10),yaw:-7,pitch:5,dist:18.4};

Rig.lesson({
 slug:'con-gear',title:'Dressed for the site',watch:'Watch what happens.',
 view:{at:F(68,58,-10),yaw:-6,pitch:6,dist:16},
 reads:{noise:['Noise here',()=>100,0,'dBA','warn']},
 build(c){const g=Rig.Gear.cgSite();c.S=g.userData;c.rig.add(g);put(c);Rig.place(c.rig,'cgSite');c.rig.tick((dt,t)=>c.S.tick(dt,t))},
 done:'Picked, checked, and it fits.',
 end:'<p>Tomorrow, before you walk through the gate, take one minute. Feel along the shell of your hard hat and look at every strap inside. Then ask yourself: does everything I wear fit me? If not, say so, and ask for your size.</p>',
 stops:[
 {title:'Before the gate',say:'<p>Four people, four trades. The sign says what this site asks of everyone: hard hat, safety glasses, bright vest, work boots.</p>',
  scene:{read:[]},view:{at:F(66,64,-10),yaw:-4,pitch:4,dist:16},start:c=>put(c,{crew:FOUR(NO_HAT,NO_EYES)}),
  order:{ask:'Two of them are not ready. Tap them from left to right.',want:['cgLaborer','cgHvac'],hint:'Check each person from the top down, against the sign.',hints:{cgWelder:'Hat, glasses, vest, boots. All there. The welding helmet in hand is for later.',cgElec:'All four are there. Look at the others.',cgSign:'Read it, then compare it with each person.',cgHvac:'Right, but there is somebody farther left. Look at the heads.'},list:['cgLaborer','cgWelder','cgHvac','cgElec']},
  async play(c){await c.fly({at:F(15,56,0),yaw:4,pitch:4,dist:6},1300);set(c,{crew:FOUR([...SITE,'shovel'],NO_EYES)});c.tell('A ball cap stops the sun. A hard hat takes the hit.');await c.wait(2500);await c.fly({at:F(86,58,0),yaw:-4,pitch:4,dist:5.4},1400);set(c,{crew:FOUR([...SITE,'shovel'],[...SITE,'beard'])});c.tell('Glasses on before the gate, not after the first chip.');await c.wait(2500);await c.fly({at:F(66,64,-10),yaw:-4,pitch:4,dist:16},1300)},
  why:'<p>On a building site <b>the employer has to require the right gear</b> wherever there is danger, and has to see that it gets worn. You can be hurt by somebody else’s work. The bolt that falls may come from a crew you never met.</p>'},

 {title:'It has to fit',say:'<p>The laborer has a small build. The only vest left on the hook is a 2XL. “Good enough,” somebody says. Look at how it hangs.</p>',
  scene:{read:[]},view:{at:F(67,47,0),yaw:-14,pitch:5,dist:6},start:c=>put(c,{size:5,crew:{laborer:{at:[67,0,.1],wear:SITE}}}),
  slide:{ask:'Change the size until the vest sits close and closes in front.',label:'Vest size',min:0,max:5,step:1,from:5,best:1,show:v=>SIZES[Math.round(v)],on(v,c){c.S.set({size:Math.round(v)});c.refresh();c.rig.shade()},goal:v=>+v===1||(v<1?'Now it is too tight. It rides up and does not close.':'Still loose. Look at the shoulders and at the bottom edge.')},
  async play(c){set(c,{size:1});await c.fly({at:F(67,48,0),yaw:18,pitch:5,dist:5.4},1500);c.tell('It closes, and nothing sticks out that a machine could grab.');await c.wait(2800)},
  why:'<p>The rule for construction says it outright: your employer has to choose gear that <b>properly fits each person</b>. Loose gear can catch on a machine or leave a gap. Gear that is too tight comes off at the first break. “One size fits all” is not a size.</p>'},

 {title:'Look inside the hat',say:'<p>From the outside this hard hat looks almost new. Now it lies upside down, so you can see how it is built. The straps hold the shell away from your head and take up the hit.</p>',
  scene:{read:[]},view:{at:F(-150,43.5,-26),yaw:-6,pitch:34,dist:3.3},start:c=>put(c,{bench:'inside'}),
  pick:{ask:'Something in here is wrong. Tap it.',want:'cgStrapBad',hint:'Follow every strap from one side to the other.',hints:{cgShell:'The shell is smooth and whole. Look at what holds it off your head.',cgBand:'The headband is fine. What is stretched over it?',cgStraps:'This one is tight at both ends. Is that true for all of them?',cgTable:'Look inside the hat.'},list:['cgShell','cgBand','cgStraps','cgStrapBad']},
  async play(c){await c.fly({at:F(-149,45,-24),yaw:8,pitch:42,dist:2.6},1300);c.tell('Pulled apart. The next hit would push the shell down onto the head.');await c.wait(3200)},
  why:'<p>You need a hard hat where something could <b>hit</b> your head, <b>fall</b> on it or <b>fly</b> at it, or where you could get a <b>shock or burn</b> there. The shell is only half of it. Check the straps and the band inside too, every day.</p>'},

 {title:'The letter in the hat',say:'<p>Every hard hat has a letter for electricity, on a label inside. <b>G</b> stands for general, <b>E</b> for electrical, <b>C</b> for conductive. Conductive means that current can go through.</p>',
  scene:{read:[]},view:{...TABLE,pitch:27,dist:8},start:c=>put(c,{bench:'class'}),
  pick:{ask:'Your job is near high voltage. Tap the hat you need.',want:'cgHatE',hint:'Which letter was made for this?',hints:{cgHatG:'G helps against lower voltage. There is a hat that was tested much higher.',cgHatC:'Holes for air, and C lets current through. That is the worst one here.',cgTable:'Tap one of the three hats.'},list:['cgHatG','cgHatC','cgHatE']},
  async play(c){set(c,{show:1});c.tell('The volts are what they were tested with. They are not a permit to touch anything.');await c.wait(3400)},
  why:'<p>Where high voltage could shock or burn you, the hat has to be made for it too. That is <b>class E</b>, tested at 20,000 volts. Class G is tested at 2,200. Class C gives <b>no protection</b> from electricity. No hat lets you go near a live wire: power off and distance come first.</p>'},

 {title:'Three jobs for your eyes',say:'<p>Three jobs are on the board this morning. Each one is a danger to your eyes in its own way: small bits, a splash, or a heavy spray of sparks and grit.</p>',
  scene:{read:[]},view:{at:F(-149,55,-40),yaw:-2,pitch:11,dist:8.6},start:c=>put(c,{bench:'eyes',jobs:1}),
  order:{ask:'Tap what you wear for job 1, then job 2, then job 3.',want:['cgGlasses','cgGoggles','cgShield'],hint:'Bits fly, liquid runs, and a grinder throws a whole stream.',hints:{cgShield:'Too much for the drill, and open at the bottom for the acid. Which job throws the most?',cgGoggles:'They seal all around. Which job needs that?',cgGlasses:'They have side pieces, but no seal. For which job is that enough?',cgJobs:'Yes, read it. Then tap the gear on the table.',cgTable:'Tap the gear on the table.'},list:['cgShield','cgGlasses','cgGoggles']},
  async play(c){put(c,{crew:{hvac:{at:[30,0,.08],wear:[...SITE,'beard']},laborer:{at:[67,0,0],wear:['hat','goggles','shield','vest','boots','gloves']},welder:{at:[104,0,-.08],wear:[...SITE,'shield','plugs']}}});await c.fly({at:F(66,57,0),yaw:-4,pitch:3,dist:11},1700);c.tell('Drill: glasses. Acid: goggles, and a shield on top for the face. Grinder: glasses under a shield.');await c.wait(4200)},
  why:'<p>First ask <b>what</b> could get into your eyes. If it <b>flies</b>, you need protection at the sides too. If it <b>splashes</b>, you need goggles that seal. A face shield covers the face, but it is open at the edges, so <b>something always goes under it</b>.</p>'},

 {title:'Which shade?',say:'<p>The arc of a welder is bright enough to burn your eyes. The dark window in the helmet is called a filter, and its number is the shade. A higher number is darker. The rods here are <b>1/8 inch</b> thick. The big lens shows what the welder would see.</p>',
  scene:{read:[]},view:WELD,start:c=>put(c,{shade:3,arc:1,lens:1,crew:{welder:{at:[250,-54,0],pose:'work',wear:[...SITE,'hood','gloves']}}}),
  slide:{ask:'Find the rod on the chart. Then set that shade.',label:'Shade',min:2,max:14,step:1,from:3,best:10,on(v,c){c.S.set({shade:Math.round(v)});c.refresh()},goal:v=>+v===10||(v<10?'Too bright for this rod. Which line on the chart has 1/8 inch in it?':'Safe for the eyes, but darker than the chart asks for. 1/8 is less than 5/32. Which line is that?')},
  async play(c){set(c,{shade:10});c.tell('Now the welder sees the seam, and the light is held back.');await c.wait(2800);set(c,{lens:0,crew:{welder:{at:[250,-54,0],pose:'work',wear:[...SITE,'hood','gloves']},laborer:{at:[136,-52,.1],wear:[...SITE,'shovel']}}});await c.fly({at:F(220,42,-48),yaw:-6,pitch:15,dist:20.5},1900);c.tell('And the others? A screen that does not burn keeps the arc away from them.');await c.wait(3400)},
  why:'<p>For stick welding with rods up to 5/32 inch, OSHA’s table says <b>shade 10</b>. You may go darker if you like. Cutting steel up to 1 inch or torch brazing needs only 3 or 4. The people around you need protection too: wherever it can be done, the arc gets <b>a screen that cannot burn</b>.</p>'},

 {title:'When the glove is the danger',say:'<p>Four jobs, four chances to hurt your hands. For three of them the right glove helps. At the fourth, a glove makes things worse.</p>',
  scene:{read:[]},view:{at:F(-150,46,-30),yaw:-2,pitch:18,dist:11},start:c=>put(c,{bench:'hands'}),
  pick:{ask:'Tap the job where you take your gloves off.',want:'cgDrill',hint:'Gloves can be cut, burned or soaked. What else can happen to one?',hints:{cgDuct:'Those edges cut to the bone. Here you want a glove.',cgPipe:'It was just brazed. Bare skin would burn.',cgPail:'Wet cement can burn your skin. You want a glove that keeps it out.',cgTable:'Tap one of the four jobs.'},list:['cgDuct','cgPipe','cgPail','cgDrill']},
  async play(c){set(c,{show:1});c.tell('Cut, heat, wet cement: three jobs, three gloves.');await c.wait(2600);await c.fly({at:F(-113,48,-28),yaw:-8,pitch:14,dist:4.4},1400);c.tell('Here the part sits in a vise, and your bare hands stay back from the bit.');await c.wait(3000)},
  why:'<p>Your hands need protection wherever they could be cut, burned or harmed by a chemical, and <b>each danger needs its own glove</b>. But a bit that spins can catch a glove and pull your hand in. So near open parts that turn: <b>no gloves</b>, a clamp for the work, and hands back.</p>'},

 {title:'Who buys what?',say:'<p>First day, long shopping list. For most of it, your boss has to pay. For some things the law does not make the boss pay.</p>',
  scene:{read:[]},view:{at:F(-150,41,-26),yaw:0,pitch:20,dist:11.4},start:c=>put(c,{bench:'pay'}),
  order:{ask:'Tap the three things that may be on you, from left to right.',want:['cgPayCoat','cgPayBoots','cgPaySun'],hint:'Which of these would you also use on a day off?',hints:{cgPayHat:'You wear it for the job only. That is on the boss.',cgPayHarness:'It is there so that you do not fall at work. That is on the boss.',cgPayHood:'Only the job needs it. That is on the boss.',cgPayBoots:'Yes, that is one of the three. But one more stands farther left.',cgPaySun:'Yes, but two others come before it, from the left.',cgTable:'Tap the things on the table.'},list:['cgPayHat','cgPayCoat','cgPayHarness','cgPayBoots','cgPayHood','cgPaySun']},
  async play(c){set(c,{show:1});c.tell('Weather and plain boots may be yours. What the job calls for is on the boss.');await c.wait(3400)},
  why:'<p>If an OSHA rule calls for the gear, it is <b>free for you</b>. The main exceptions: plain <b>safety-toe boots</b> and plain prescription safety glasses that you may wear away from the site, everyday clothes, and things that are only for the <b>weather</b>. A boss may still choose to pay for those. Ask.</p>'},

 {title:'Cotton is not a plug',say:'<p>Next to you a crew cuts concrete. It is 100 dBA here, and they need three hours. Quieter tools or less time would be better, but today that is not possible. So everybody needs something for the ears.</p>',
  scene:{read:['noise']},view:{at:F(-147,41,-26),yaw:-2,pitch:20,dist:6.2},start:c=>put(c,{bench:'ears'}),
  pick:{ask:'One of these does not count as ear protection. Tap it.',want:'cgCotton',hint:'Two of them were made for noise.',hints:{cgPlugs:'Foam that opens up in the ear. It counts, if it sits right.',cgMuffs:'Cups that seal around the ear. They count.',cgTable:'Tap one of the three things on the table.'},list:['cgPlugs','cgCotton','cgMuffs']},
  async play(c){set(c,{gone:['cgCotton']});c.tell('Soft in the ear, but most of the noise gets through.');await c.wait(2400);put(c,{crew:{laborer:{at:[50,0,.1],wear:[...SITE,'plugs','shovel']},hvac:{at:[86,0,-.1],wear:[...SITE,'beard','plugs']}}});await c.fly({at:F(68,60,0),yaw:-6,pitch:4,dist:7},1700);c.tell('Plugs in, for everyone who is close enough to hear it. Not only for the crew with the saw.');await c.wait(3000)},
  why:'<p>The construction rule says it in one line: <b>plain cotton does not count</b>. And plugs are not just handed out from a box. Somebody who knows how, a <b>competent person</b>, has to fit them to you or work out which ones you need.</p>'},

 {title:'Who can wear the mask today?',say:'<p>There will be dust that water and fans cannot catch. Three people could do the job. The cards show who was cleared by a doctor or nurse, and who passed a fit test with this very mask.</p>',
  scene:{read:[]},view:{at:F(61,50,0),yaw:0,pitch:3,dist:11},start:c=>{put(c,MASKS(false));c.S.mask.position.set(...F(61,31,20));c.S.mask.rotation.set(0,0,0);c.S.mask.visible=true},
  place:{ask:'Drag the mask to the one person who may wear it today.',tool:c=>c.S.mask,home:F(61,31,20),grip:'Mask',spots:c=>({hvac:c.S.spot('hvac',61,5),laborer:c.S.spot('laborer',61,5),elec:c.S.spot('elec',61,5)}),names:{hvac:'HVAC installer, on the left',laborer:'Laborer, in the middle',elec:'Electrician, on the right'},want:'elec',hints:{hvac:'The card is fine. Now look at the skin where the edge of the mask has to seal.',laborer:'Look at the card. Something has not been done yet.'}},
  async play(c){c.S.mask.visible=false;set(c,MASKS(true));await c.wait(700);await c.fly({at:F(98,60,0),yaw:8,pitch:3,dist:4.6},1500);c.tell('Cleared, tested, clean shaven. Now check the seal, and do it every time.');await c.wait(3200)},
  why:'<p>A tight mask is never just handed out. First comes the <b>medical check</b>, then the <b>fit test</b> with the same make, model and size, then training. And <b>no hair under the edge</b>. Construction uses the same rule for this as every other kind of work: 29 CFR 1910.134.</p>'},

 {title:'Your own gear',say:'<p>Sam has worn the same green hard hat for years and likes it. The foreman says: “Fine with me. Your hat, your problem.”</p>',
  scene:{read:[]},view:{at:F(66,54,0),yaw:0,pitch:4,dist:7.4},start:c=>put(c,{crew:{elec:{at:[48,0,.18],wear:SITE},boss:{at:[88,-2,-.5],wear:SITE}},cards:{elec:'cgCardOwn'}}),
  ask:{q:'Sam brings the hat along. Who has to make sure that it is good enough?',a:['Sam does, because it is Sam’s hat','The employer does','Nobody, as long as Sam feels fine with it'],c:1,why:['Sam should check it every day. But it does not end there. Who answers for safe gear on this job?','','A crack or a torn strap does not care how anybody feels. Who has to look?']},
  async play(c){set(c,{cards:{elec:'cgCardOwnOk'}});c.tell('Shell, straps, label, fit. Now it is good for this site.');await c.wait(3000)},
  why:'<p>You may use your own gear if the employer allows it. But the <b>employer still has to make sure</b> that it is good enough, in repair and clean. And <b>nobody can make you</b> bring or buy your own, except for the few things on the short list, like plain safety boots.</p>'},

 {title:'Dress for the roof',say:'<p>A new duct has to be cut on that flat roof, 11 feet up. There is a saw, thin steel, noise, and an open edge. The HVAC installer is still on the ground. Good.</p>',
  scene:{read:[]},view:ROOF,start:c=>put(c,{bench:'roof',rail:0,crew:{hvac:{at:[628,4,-.3],wear:['vest','boots','beard']}}}),
  order:{ask:'What comes first, before anyone works up there? Then dress the installer from the top down: head, eyes, ears.',want:['cgRail','cgRoofHat','cgRoofGlasses','cgRoofPlugs'],hint:'Start with the worst thing that could happen on that roof.',hints:{cgRoofHat:'That comes, but not first. A hat does not hold you at the edge.',cgRoofGlasses:'Soon. Is something still missing before it?',cgRoofPlugs:'They come last. What is still missing?',cgRoofCoat:'It keeps you warm. It stops no saw and no fall.',cgEdge:'That is the danger. What on the ground here takes care of it?',cgRoof:'That is where the work is. What makes its edge safe?',cgHvac:'Not ready yet. Tap what is missing.',cgTable2:'Tap the things on it, or next to it.'},list:['cgRail','cgRoofCoat','cgRoofHat','cgRoofGlasses','cgRoofPlugs']},
  async play(c){const a=t=>c.S.set({rail:ease(t)}),up={hvac:{at:[591,-156,0],up:132,pose:'work',wear:[...SITE,'beard','plugs','gloves']}};c.S.set({bench:null,crew:{hvac:{at:[628,4,-.3],wear:[...SITE,'beard','plugs']}}});c.refresh();await c.fly({at:F(580,130,-60),yaw:-14,pitch:14,dist:24},1700);c.tell('The rail goes up first. The crew that sets it wears harnesses, tied off.');await c.go(1800,t=>{a(t);c.refresh();c.rig.shade()},'line');await c.wait(1800);set(c,{rail:1,crew:up,saw:1});await c.fly({at:F(584,170,-130),yaw:-16,pitch:12,dist:12.5},1900);c.tell('Rail, hat, glasses, plugs. And gloves, because the steel is sharp.');await c.wait(3200)},
  why:'<p>From <b>6 feet</b> up, something has to keep you from falling: a guardrail, a net, or a harness that is tied off. Pick that <b>first</b>. All the other gear is for people who are still on the roof. Then go from the top down: head, eyes, ears, hands, feet.</p>'}
 ]});
})();
