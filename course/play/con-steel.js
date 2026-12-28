// needs: gear/people place gear/osha-con-steel
/* Up on the iron: what has to be true before a column goes up, before the hook lets go, before a bundle lands and before the next trade walks on. A lesson of the OSHA 30 tutor, construction. */
(function(){
'use strict';
const F=(x,y,z)=>[x/12,y/12,z/12],ease=t=>t*t*(3-2*t),PI=Math.PI;
const put=(c,s={})=>{c.S.set({...c.S.ZERO,...s});c.rig.shade();c.refresh?.()};
const set=(c,v)=>{c.S.set(v);c.rig.shade();c.refresh?.()};
/** Move numbers from where they are to where they should be. */
const to=(c,ms,v)=>{const a={};for(const k in v)a[k]=c.S.now[k];return c.go(ms,t=>{const e=ease(t),o={};for(const k in v)o[k]=a[k]+(v[k]-a[k])*e;c.S.set(o);c.refresh?.();c.rig.shade()},'line')};
const RT=290.5,D1=148.6,DR=292.6,LIFE=RT+43,FLOOR={floor:1,jL:1,brL:1,roofL:1,edgeL:1,jR:1,brR:1,roofR:7,edgeR:1},EDGE={wire:1,sides:1};
const HOME=[132,372,30],LAND=[-24,RT+.8,-120];

Rig.lesson({
 slug:'con-steel',title:'Up on the iron',watch:'Watch what happens.',
 view:{at:F(20,170,-100),yaw:18,pitch:9,dist:62},
 reads:{low:['Lowest point of the wire',c=>c.S.now.wire===null?undefined:c.S.low(),0,'in',v=>v>=41.4?'good':'bad'],tree:['Top beam to lowest beam',c=>c.S.now.tree===null?undefined:(c.S.now.tree-1)*7,0,'ft','']},
 build(c){const g=Rig.Gear.stSite();c.S=g.userData;c.rig.add(g);put(c);Rig.place(c.rig,'stYard')},
 done:'You took a frame from bare piers to a floor that other crews can work on.',
 end:'<p>On your next shift near new steel, stop before you walk in. Look up: is anyone still working over your spot? Then ask who is in charge of the wires at the edge, and get a name. If nobody has one, your crew stays on the ground until somebody does.</p>',
 stops:[
 {title:'Two notes before the first column',say:'<p>You lead the crew that puts up the steel. The crane is here, and so are the beams. On the table lie five papers from the general contractor. Two of them have to be in your hand before any steel goes up.</p>',
  scene:{read:[]},view:{at:F(0,36,150),yaw:0,pitch:52,dist:13},start:c=>put(c,{frame:0,beamR:0,table:1}),
  order:{ask:'Tap the two notes. First: is what the columns stand on ready? Then: is what holds them down all right?',want:['stConcrete','stBoltNote'],list:['stSlip','stConcrete','stColor','stBoltNote','stPark'],hint:'A column stands on one thing and is held down by another. Which papers talk about those?',hints:{stSlip:'Good to have. But it says nothing about what the steel will stand on.',stPark:'That helps the trucks. A column does not care where they park.',stColor:'That can wait until spring.',stBoltNote:'You need that one too. But first, what does the column stand on?',stConcrete:'You have that one. Now, what holds the column down?',stTable:'Look at the papers on it.'}},
  async play(c){c.tell('Both notes are in your hand.');await c.wait(1700);await c.fly({at:F(180,90,-200),yaw:14,pitch:13,dist:74},2200);c.tell('Now the crane may start.');await c.wait(1900)},
  why:'<p>The company that runs the whole job gives you two things <b>in writing</b>. One: the concrete has reached <b>75 percent</b> of its planned strength, or enough to carry the work. Two: any anchor bolt that was fixed was fixed the right way. No concrete note means no steel.</p>'},

 {title:'Four bolts, or no column',say:'<p>The stair tower comes first. The concrete crew says that all three of its piers are ready. You look for yourself before the crane swings over.</p>',
  scene:{read:[]},view:{at:F(0,20,150),yaw:6,pitch:26,dist:20},start:c=>put(c,{frame:0,beamR:0,piers:1}),
  pick:{ask:'Tap the pier that may get its column now.',want:'stPier1',hint:'Count the bolts on each pier. Then look at how they were made.',hints:{stPier2:'Count again, and look at the corner in front.',stPier3:'One bolt was cut off, and a new piece was welded on. Nobody has shown you a note about that.',stFoot:'Those are for the big frame. Today it is the tower.'},list:['stPier1','stPier2','stPier3']},
  async play(c){set(c,{pier1:70});c.tell('The column comes in, straight down over the four bolts.');await to(c,2600,{pier1:0});await c.wait(500);set(c,{nuts:1});c.tell('Nuts on, all four. The other two piers wait.');await c.wait(2500)},
  why:'<p>Every column needs at least <b>4 anchor bolts</b>. A person may lean out from the top of it, and four bolts keep it from tipping. A bolt may be repaired only when the <b>engineer who designed the steel</b> says yes. Then you get that in writing before the column goes up.</p>'},

 {title:'Before the hook lets go',say:'<p>The crane holds a new roof beam, 24 feet up. You work with Amina, a connector. The far end is done. At this end, the holes in the beam line up with the four holes in the plate.</p>',
  scene:{read:[]},view:{at:F(4,300,0),yaw:18,pitch:7,dist:13},start:c=>put(c,{bolts:0,away:0,lineL:1,who:{Amina:[-24,RT,-1,PI/2-.5]},tie:{Amina:[-60,LIFE,-9]}}),
  slide:{ask:'Put in the fewest bolts that let the crane go.',label:'Tight bolts at this end',min:0,max:4,step:1,from:0,best:2,unit:'',digits:0,on(v,c){set(c,{bolts:v})},goal:v=>v===2||(v<1?'Only the crane holds it now.':v<2?'On one bolt, the beam can turn like the hand of a clock. Add to it.':'That is strong. But the crew fills those holes later. What is the least?')},
  async play(c){c.tell('Two bolts, tight. Then you give the sign.');await c.wait(1700);await c.fly({at:F(76,318,0),yaw:18,pitch:7,dist:30},1700);await to(c,1900,{away:1});c.tell('The slings come off. The beam stays.');await c.wait(2100)},
  why:'<p>Each end of the beam needs at least <b>two bolts</b> before the crane lets go. They are the size and strength on the drawing, and they are pulled tight with a wrench. Hand tight does not count. The rest of the holes get their bolts later.</p>'},

 {title:'Too many on one hook',say:'<p>To save trips, your crew sends up several beams at once. Each one hangs on its own line, one below the other. Someone has hooked on seven.</p>',
  scene:{read:['tree']},view:{at:F(500,370,-120),yaw:8,pitch:3,dist:60},start:c=>put(c,{tree:7,lineL:1,lineR:1}),
  slide:{ask:'Take beams off until this lift is allowed. How many may stay on, at most?',label:'Beams on this lift',min:1,max:7,step:1,from:7,best:5,unit:'',digits:0,on(v,c){set(c,{tree:v})},goal:v=>v===5||(v>5?'Still too many. Take one off.':'That is allowed, but the rule lets you send up more.')},
  async play(c){set(c,{tree:5});c.tell('Five. The lowest one is set first, then the next one up.');await c.wait(3000)},
  why:'<p><b>Five</b> beams at most, and at least <b>7 feet</b> between them, so a person can work on one with the next one overhead. You need rigging that was made for this. Everyone who works on the lift has had <b>special training</b> for it.</p>'},

 {title:'Who has to hook up?',say:'<p>You are the foreman. Three people work on the steel, with only the ground below. All wear a harness, and nobody is hooked up. <b>Amina</b> connects beams, 24 feet up. <b>Teo</b> fills in bolts, 24 feet up. <b>Kofi</b> welds, 12 feet up.</p>',
  scene:{read:[],tags:{stAmina:'Amina: connector, 24 ft',stTeo:'Teo: fills in bolts, 24 ft',stKofi:'Kofi: welder, 12 ft'}},view:{at:F(20,252,0),yaw:10,pitch:3,dist:46},start:c=>put(c,{lineL:1,lineR:1,who:{Amina:[42,RT,-1,PI/2],Teo:[176,RT,-1,0],Kofi:[-120,146.5,-1,.2]}}),
  pick:{ask:'Tap the one who breaks the rule right now.',want:'stTeo',hint:'Two things count: how high they are, and what their job is.',hints:{stAmina:'Connectors put the steel together as the crane brings it. For them, the rule is a little different at this height.',stKofi:'The number for steel work is higher than 12 feet.',stLife:'It is ready for someone to use. Who?'},list:['stAmina','stTeo','stKofi']},
  async play(c){set(c,{tie:{Teo:[156,LIFE-.6,-9]}});c.tell('Teo hooks on to the lifeline.');await c.wait(2100);set(c,{tie:{Teo:[156,LIFE-.6,-9],Amina:[62,LIFE,-9]}});c.tell('You ask Amina to hook up too. A crew may always do more than the rule.');await c.wait(2700)},
  why:'<p>In steel work, you need protection from falls <b>above 15 feet</b>. Only a trained connector gets some room. Up to 30 feet or two stories, whichever is less, connectors must <b>wear</b> the gear and be able to hook up. Above that, they must be protected like everyone else.</p>'},

 {title:'Who stays out from under it?',say:'<p>You run this site for the general contractor. Up top, the crew bolts steel. The crane brings beams from the pile on the right. Sam and the electricians want to bend pipe for their wires today. They need a place on the ground.</p>',
  scene:{read:[]},view:{at:F(215,175,40),yaw:10,pitch:15,dist:68},start:c=>put(c,{lift:1,spots:1,lineL:1,lineR:1,who:{Amina:[52,RT,-1,PI/2],Teo:[200,RT,-1,0]},tie:{Teo:[180,LIFE-.6,-9],Amina:[72,LIFE,-9]}}),
  pick:{ask:'Tap the spot where they may set up.',want:'stC',hint:'Look straight up from each letter. What could come down?',hints:{stA:'Look up from there. The crew has bolts and wrenches in their hands.',stB:'Look up from there. Something heavy hangs over it.',stLift:'It is on its way to the frame. Who should not be under it?',stPile:'The crane picks from there all day.'},list:['stA','stB','stC']},
  async play(c){set(c,{bar:1,who:{Amina:[52,RT,-1,PI/2],Teo:[200,RT,-1,0],Sam:[96,0,214,.3]}});c.tell('Sam sets up at C, and a barrier closes off the rest.');await c.wait(2900)},
  why:'<p>The company that runs the site <b>keeps other crews out</b> from under steel work, unless something over their heads protects them. The path of every load is planned, so nobody has to work under it. Only the people who hook, unhook or connect the steel may be there.</p>'},

 {title:'Where may the bundle land?',say:'<p>Now the roof gets its deck. All joists are attached at both ends. The <b>yellow bars</b> between them are the bridging. They keep the thin joists from rolling over. The crane holds a bundle of steel sheets.</p>',
  scene:{read:[]},view:{at:F(20,300,-100),yaw:0,pitch:36,dist:50},start:c=>{put(c,{jL:1,jR:1,brL:1,bundle:HOME,slings:1})},
  place:{ask:'Drag the bundle to the spot where it may land.',tool:c=>c.S.bundle,home:F(...HOME),grip:'Bundle of deck',spots:{end:F(...LAND),mid:F(-132,LAND[1],-120),bare:F(150,LAND[1],-120)},names:{end:'Left bay, beside the middle beam',mid:'Left bay, halfway along the joists',bare:'Right bay'},want:'end',hints:{mid:'The joists are weakest in the middle. Go to where they rest on something.',bare:'Compare this bay with the other one. What is missing between the joists?'}},
  async play(c){set(c,{bundle:LAND,slings:0});c.tell('It lies across four joists, right beside the beam that holds them up.');await c.wait(3000)},
  why:'<p>No bundle goes on the joists until <b>all the bridging</b> is in and anchored, and every joist end is attached. Then it goes close to the end: its edge within <b>1 foot</b> of where the joists rest. The load is spread out, so that no joist carries too much.</p>'},

 {title:'The line on the roof',say:'<p>The deck crew lays sheets on the right roof, 24 feet up. At the open edge there is no rail yet. You have marked off a deck zone with a line. Three people stand at it: <b>Luka</b> lays sheets, <b>Kofi</b> welds them down for good, <b>Sam</b> pulls wire.</p>',
  scene:{read:[],tags:{stLuka:'Luka: lays sheets',stKofi:'Kofi: final welds',stSam:'Sam: electrician'}},view:{at:F(-24,316,-90),yaw:-10,pitch:17,dist:46},start:c=>put(c,{...FLOOR,...EDGE,roofR:4,edgeR:0,zone:1,who:{Luka:[-40,DR,-60,PI/2-.4],Kofi:[-104,DR,-90,PI/2-.7],Sam:[-168,DR,-60,PI/2-.6]}}),
  pick:{ask:'All three have had the training for this zone. Tap the one who may cross the line now.',want:'stLuka',hint:'The zone is for one kind of work only. What is being done at the open edge?',hints:{stKofi:'The final welds are not made inside the zone. They come later, when the line has moved on.',stSam:'Wire can wait. Training alone is not enough. What work goes on in there?',stZone:'Who may go past it?'},list:['stLuka','stKofi','stSam']},
  async play(c){set(c,{roofR:5,who:{Luka:[112,DR,-60,PI/2-.5],Kofi:[-104,DR,-90,PI/2-.7],Sam:[-168,DR,-60,PI/2-.6]}});c.tell('Luka goes in and sets the next sheet. The others wait behind the line.');await c.wait(3000)},
  why:'<p>This is a <b>controlled decking zone</b>. Inside, people may lay the first sheets without a rail or a line to hook to. So only those who do that work go in, and only with special training. It is allowed <b>above 15 and up to 30 feet</b>, never higher.</p>'},

 {title:'Cut it today?',say:'<p>Below, the left floor has its deck. Mei leads the crew that hangs the duct. The duct comes on Thursday. “Let your people cut the opening today,” Mei says. “Then it is out of the way.”</p>',
  scene:{read:[]},view:{at:F(-122,166,-100),yaw:-8,pitch:22,dist:21},start:c=>put(c,{...FLOOR,...EDGE,mark:1,who:{Mei:[-66,D1,-122,-.75]}}),
  ask:{q:'You run the deck crew. What do you answer?',a:['“Fine. We cut it, and put cones around it.”','“We mark it now, and cut it on Thursday when your duct is here.”','“Fine. We cut it, and lay a loose sheet over it.”'],c:1,why:['A cone does not hold anyone. The hole would be open for days.','','A loose sheet slides, or the wind takes it. Someone picks it up and steps into the hole.']},
  async play(c){c.tell('Thursday. The duct is here.');await c.wait(1500);set(c,{mark:0,duct:1});c.tell('Cut, and filled at once. There was never an open hole.');await c.wait(2700)},
  why:'<p>A hole in the deck is cut only <b>right before</b> it gets filled for good. If it has to be cut sooner, it is covered <b>at once</b>. That cover holds twice the weight that may be on it, it is fastened, and it is marked HOLE or COVER.</p>'},

 {title:'Same floor, other number',say:'<p>The deck on this floor went down an hour ago. It is 12 feet up, and the wire at the edge is not there yet. Teo bolts steel at the edge and is not hooked up. In steel work, that is allowed up to 15 feet. Mei wants to hang duct right beside Teo.</p>',
  scene:{read:[]},view:{at:F(-130,176,-20),yaw:16,pitch:9,dist:25},start:c=>put(c,{...FLOOR,spiral:1,who:{Teo:[-206,D1,-12,.3],Mei:[-72,D1,-96,.2]}}),
  ask:{q:'Does Mei need protection from a fall here?',a:['No. On a steel job, everyone goes by the steel number.','Yes. Hanging duct is not steel work, so Mei’s number is 6 feet.','Only if it takes longer than an hour.'],c:1,why:['That number is for the people who put up the steel. Is that what Mei does?','','The rule has a height in it. It has no number of hours.']},
  async play(c){set(c,{wire:1,sides:1});c.tell('The wires go up. They were due as soon as the deck was in.');await c.wait(2300);set(c,{who:{Teo:[-206,D1,-12,.3],Mei:[-72,D1,-42,.2]}});c.tell('Now both can work here.');await c.wait(2100)},
  why:'<p>The number goes with the <b>work</b>, not with the place. Steel work: above 15 feet. Other trades on a building site: <b>6 feet</b> or more. In a building with several floors, the steel crew puts wires around the edge <b>as soon as the deck is in</b>.</p>'},

 {title:'Whose wire is it?',say:'<p>The steel crew is done with this floor. You run the site, and you told them to leave the wires up for the next trades. Now you look them over before anyone else comes up. This one hangs too low.</p>',
  scene:{read:['low']},view:{at:F(-150,170,0),yaw:-6,pitch:6,dist:20},start:c=>put(c,{...FLOOR,wire:0,sides:1,tape:1}),
  turn:{ask:'Turn the turnbuckle until the lowest point of the wire is at 42 inches.',part:'stBuckle',label:'Turnbuckle',axis:'x',turns:3,min:0,max:1,step:.05,from:0,best:1,show:v=>`${Math.round(30+12*v)} in`,on(v,c){set(c,{wire:v})},goal:(v,n,c)=>v>=.95||(v<.72?'Still too low. If you trip, you go right over it. Keep turning.':'Better, but it will sink when someone leans on it. Keep turning.')},
  async play(c){set(c,{wire:1,tag:1});c.tell('Tight, checked, and you sign for it.');await c.wait(2300);set(c,{who:{Mei:[-206,D1,-92,.3],Sam:[-66,D1,-104,-.3]}});c.tell('From now on it is yours to look after. The next crews may come up.');await c.wait(2300)},
  why:'<p>The wire is a guardrail: <b>42 inches</b> high, give or take 3. It may not sink below 39 when 200 pounds push on it. The steel crew leaves it for others only if the general contractor <b>told them to</b>, then looked it over and <b>took charge</b> of it.</p>'},

 {title:'Your crew comes in next',say:'<p>Now you lead the duct crew. They wait behind you with their tools. You look at this floor from the ground up, the way your people will walk it.</p>',
  scene:{read:[]},view:{at:F(-110,212,0),yaw:-10,pitch:12,dist:59},start:c=>put(c,{...FLOOR,...EDGE,board:1,cover:1,tag:1,hook:[-70,362,34]}),
  order:{ask:'Tap in the order you ask: who says we may go up, what is over us, what is under our feet, what is at the edge.',want:['stBoard','stHook','stCover','stWire'],list:['stBoard','stHook','stCover','stWire','stLadder'],hint:'It starts on the ground, with a name and a signature.',hints:{stLadder:'Yes, that is your way up, and it is tied. But it does not answer one of these four questions.',stBoard:'That comes first. Who has opened this floor?',stHook:'You ask that second. Is anything still going to swing over your crew?',stCover:'You ask that third. Is every hole covered, and can you tell?',stWire:'You ask that last. Is the wire tight, and who looks after it?',stTag:'Good sign. It hangs on the thing you are looking for.',stCrane:'What hangs on it matters. Look at the hook.'}},
  async play(c){c.tell('The floor is open, the holes are covered, the edge is closed.');await c.wait(1700);set(c,{hook:null});c.tell('And the operator says: no more lifts over this floor today.');await c.wait(2100);set(c,{who:{Mei:[-196,D1,-70,.3],Sam:[-60,D1,-96,-.3]}});c.tell('Four answers. Now your crew goes up.');await c.wait(2300)},
  why:'<p>Steel that looks done may not be done. Before you send people up, get <b>four answers</b>. Who opened this floor? Is steel still moving above it? Is every hole covered and marked? Who has charge of the wires? If one answer is missing, your crew waits.</p>'}
 ]});
})();
