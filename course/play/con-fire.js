// needs: gear/people place gear/osha-con-fire
/* Fire on a half-built site: what is not ready yet, extinguishers, fuel, heaters, air, glue, water, the lane for the fire truck, the alarm, cylinders, and the plan for the day it burns. A lesson of the OSHA 30 tutor, construction. */
(function(){
'use strict';
const F=(x,y,z)=>[x/12,y/12,z/12],near=(v,a,b)=>v>=a-1e-6&&v<=b+1e-6,ease=t=>t*t*(3-2*t);
const BASE={built:3,steel:0,stock:1,water:null,missing:0,card:0,ext:[1,1,1],plan:null,walk:0,cans:0,cab:0,fuel:0,warm:0,gap:6.5,lit:0,poly:0,tarp:1,tape:0,glue:0,smoke:null,nosmoke:0,load:null,truck:null,up:0,spare:null,cage:0,ply:1,saw:0,horn:0,blow:0,code:0,meet:0,gate:1,carry:0,a:null,b:null,c:null,d:null};
const put=(c,s={})=>{c.S.set({...BASE,...s});c.rig.shade();c.refresh?.()};
const set=(c,v)=>{c.S.set(v);c.refresh?.();c.rig.shade()};
/** Move numbers from where they are to where they should be. */
const to=(c,ms,v)=>{const a={};for(const k in v)a[k]=c.S.now[k];return c.go(ms,t=>{const e=ease(t),o={};for(const k in v)o[k]=a[k]+(v[k]-a[k])*e;c.S.set(o);c.refresh();c.rig.shade()},'line')};
/** People walk from where they are to where they should be. */
const walk=(c,ms,v)=>{const a={};for(const k in v)a[k]=[...c.S.now[k]];return c.go(ms,t=>{const e=ease(t),o={};for(const k in v)o[k]=[0,1,2,3].map(i=>(a[k][i]||0)+((v[k][i]||0)-(a[k][i]||0))*e);c.S.set(o);c.rig.shade()},'line')};
/** The site in week 1 to 6. */
const WEEK=[,{built:0,steel:0,stock:0},{built:0,steel:1,stock:0},{built:0,steel:1,stock:1},{built:1,steel:1,stock:1},{built:2,steel:1,stock:1},{built:3,steel:1,stock:1}],ON=['','A bare slab','Slab and steel pipe','Two piles of lumber','Lumber and one level','Lumber and two levels','Lumber and three levels'];
const week=(c,w)=>{c.data.week=w;c.S.set(WEEK[w])};
const PILE=[-300,280],HOME3=F(262,240.4,-40);

Rig.lesson({
 slug:'con-fire',title:'Fire on a half-built site',watch:'Watch what happens.',
 view:{at:F(200,165,-60),yaw:-14,pitch:12,dist:62},
 reads:{floor:['Floor for each extinguisher',c=>c.S.now.plan?9000/c.S.now.plan:undefined,0,'sq ft',''],fuel:['In the store room',c=>c.S.now.cans*5,0,'gal',''],tank:['Heater to cylinder',c=>c.S.now.gap,1,'ft',''],tarp:['Heater to tarp',c=>c.S.free(),1,'ft',''],site:['On the site',c=>ON[c.data.week||1],0,'','']},
 build(c){const g=Rig.Gear.frSite();c.S=g.userData;c.rig.add(g);put(c);Rig.place(c.rig,'frSite')},
 done:'You know what feeds a fire here, what stops it, and how everybody gets out.',
 end:'<p>On your next shift, stand on the highest floor and ask three questions. “<b>Which way do I get out?</b>” “<b>Where is the closest extinguisher?</b>” “<b>What sound means fire here?</b>” Then ask the newest person on the crew the same three. If one of you does not know, tell your lead before work goes on.</p>',
 stops:[
 {title:'Not ready yet',say:'<p>You lead this job. The building is three levels of dry wood. A finished building has a lot that slows a fire or wakes people up. Here, some of that does not work yet.</p>',
  scene:{read:[]},view:{at:F(228,170,-60),yaw:-12,pitch:10,dist:62},start:c=>put(c,{missing:1,d:[96,60,.3]}),
  order:{ask:'Tap the three things that are not ready. Start on the ground and go up.',want:['frValve','frBell','frHole'],list:['frHole','frPipe','frValve','frStair','frBell','frConn'],hint:'Look for the yellow signs. Start at the lowest one.',hints:{frHole:'Good eye. But that one is on the top floor. Start on the ground.',frBell:'That is one of them. But is there something lower down?',frPipe:'This one works. It climbs along with the building, with an outlet on each floor.',frStair:'It is there, and it is clear.',frConn:'It is ready for the fire department.',frExt:'It is full and in its place.',frRail:'The rails are up. Look for what is still missing.'},on:(n,c)=>set(c,{card:n==='frValve'?1:n==='frBell'?2:3})},
  async play(c){set(c,{card:3});c.tell('The green cards say what does the job until then.');await c.wait(3000)},
  why:'<p>A sprinkler or an alarm may come later. <b>The protection may not.</b> The plan against fire counts from the first day of the job to the last. So for each thing that is missing, you decide what does its job <b>until then</b>.</p>'},

 {title:'Count the floor',say:'<p>Next month the building next door starts. Its floors are 120 by 75 feet. That makes 9,000 square feet each. You order the extinguishers. The ones in the catalog are rated 2A.</p>',
  scene:{read:['floor']},view:{at:F(-250,37,96),yaw:0,pitch:58,dist:9.4},start:c=>put(c,{plan:1}),
  slide:{ask:'Put the smallest number on this floor that OSHA allows.',label:'Extinguishers on this floor',min:1,max:6,step:1,from:1,best:3,unit:'',digits:0,on(v,c){set(c,{plan:v,walk:0})},goal:v=>near(v,3,3)||(v<3?'Part of the floor is still gray. One of these covers 3,000 square feet.':'You may do that, and more is never wrong. But what is the smallest number?')},
  async play(c){await c.wait(700);set(c,{walk:1});c.tell('The longest walk is 95 feet. The limit is 100.');await c.wait(3000)},
  why:'<p>Two rules count at the same time. You need one extinguisher rated 2A or better for each <b>3,000 square feet</b>. And from any spot, the walk to the closest one is <b>100 feet or less</b>. Count the walk the way feet go, not straight through walls.</p>'},

 {title:'Where you run past it',say:'<p>The third floor is open for work today. It gets one extinguisher. Three places have a hook for it.</p>',
  scene:{read:[]},view:{at:F(180,268,-130),yaw:-8,pitch:27,dist:35},start:c=>{put(c,{ext:[1,1,0],carry:1,b:[330,-120,-.5,240.4]});c.S.tool.position.set(...HOME3)},
  place:{ask:'Drag the extinguisher to its place.',tool:c=>c.S.tool,home:HOME3,grip:'Extinguisher',spots:{stair:F(-8,276,-76),window:F(400,268,-288),ply:F(330,268,-288)},names:{stair:'On the wall at the top of the stair',window:'Under the far window',ply:'Behind the plywood'},want:'stair',hints:{window:'To get it, you walk away from the only way out. What if the fire is between you and the stair?',ply:'Nobody sees it back there. And tomorrow the stack is higher.'}},
  async play(c){set(c,{carry:0,ext:[1,1,1]});await c.fly({at:F(20,290,-70),yaw:-4,pitch:12,dist:15},1500);c.tell('Same place on every floor. So people find it without thinking.');await c.wait(2800)},
  why:'<p>Every floor needs at least one, rated 2A or better. In a building with more than one story, one of them hangs <b>right next to the stair</b>. That way you run toward the way out, not away from it. And it has to be easy to see, with nothing in front of it.</p>'},

 {title:'How much fuel may stay?',say:'<p>This container is the store room. The saws and the generator need gasoline, so people bring cans. Each can here is a safety can and holds 5 gallons. There is no storage cabinet yet.</p>',
  scene:{read:['fuel']},view:{at:F(946,46,-30),yaw:0,pitch:16,dist:15},start:c=>put(c,{fuel:1,cans:1}),
  slide:{ask:'Fill the room up to the limit, and stop there.',label:'Fuel in the room',min:5,max:60,step:5,from:5,best:25,unit:'gal',digits:0,on(v,c){set(c,{cans:v/5})},goal:v=>near(v,25,25)||(v<25?'That is fine. But the limit is a little higher. Keep going.':'Too much for a room without a cabinet. Take some out.')},
  async play(c){c.tell('Five cans. The next one needs a cabinet.');await c.wait(2200);set(c,{cab:1});await c.fly({at:F(946,44,-90),yaw:0,pitch:12,dist:11},1300);c.tell('More than 25 gallons? Then the extra goes in here.');await c.wait(2600)},
  why:'<p>In one room, <b>25 gallons</b> of liquid that catches fire easily is the most you may store outside a cabinet. What goes over that belongs in an <b>approved or acceptable storage cabinet</b>. The less you keep, the less can burn. So ask first: what do we need this week?</p>'},

 {title:'One spot for the heater',say:'<p>It is 20 degrees out. The pipe crew needs heat on the ground floor. The propane cylinder stands on the left. On the right, a tarp keeps the wind out. The heater blows toward you, not at either one.</p>',
  scene:{read:['tank','tarp']},view:{at:F(350,46,-90),yaw:0,pitch:15,dist:28},start:c=>put(c,{warm:1,gap:2,tape:1}),
  slide:{ask:'Find the spot that is far enough from both.',label:'Heater to cylinder',min:1.5,max:14,step:.5,from:2,best:6.5,unit:'ft',digits:1,on(v,c){c.S.set({gap:v});c.refresh();c.rig.shade()},goal:(v,n,c)=>near(v,6,7)||(v<6?'Too close to the cylinder. Heat makes the pressure in it climb. Move it away.':'Now it is too close to the tarp. A tarp needs more room than the cylinder does. Move it back.')},
  async play(c){set(c,{lit:1});c.tag('frCyl','6 feet or more');c.tag('frTarp','10 feet or more');c.tell('Now it may burn.');await c.wait(3000)},
  why:'<p>A heater like this stands <b>at least 6 feet</b> from any propane cylinder. A tarp needs <b>at least 10 feet</b>, and it is tied down so the wind cannot blow it into the heater. And a heater that blows never points at a cylinder that is less than <b>20 feet</b> away.</p>'},

 {title:'Linh has a headache',say:'<p>The heater has run since 6. To save gas, somebody closed the front with a plastic sheet. Now it is 10. Linh says, “My head hurts, and I feel dizzy.” Mateo is yawning. You are the lead.</p>',
  scene:{read:[]},view:{at:F(342,52,-60),yaw:0,pitch:9,dist:27},start:c=>put(c,{warm:1,lit:1,poly:1,a:[300,-62,.25],b:[422,-84,-.5]}),
  ask:{q:'What do you do first?',a:['Give Linh something for the headache and a chair by the heater','Get everybody out into fresh air and shut the heater off','Turn the heater down and look again at lunch'],c:1,why:['The headache may come from the air in here. A pill does not change the air.','','Then they breathe the same air for two more hours. Look at both of them: who else feels it?']},
  async play(c){await to(c,900,{poly:0});await walk(c,2300,{a:[252,34,.25],b:[420,40,-.3]});set(c,{lit:0});c.tell('Out first. Then the heater goes off.');await c.wait(2300);await to(c,900,{tarp:0});c.tell('Two sides open. Now air can move through.');await c.wait(2500)},
  why:'<p>A flame needs air, just like you do. In a closed room it uses up the good air. Burning also makes <b>carbon monoxide</b>, a gas you cannot see or smell. A headache, feeling dizzy and feeling weak are signs. OSHA wants <b>enough fresh air</b> wherever a heater like this runs. Get medical help for Linh: call 911.</p>'},

 {title:'Somebody opens the glue',say:'<p>A crew glues a black sheet onto a basement wall. The label on the pail says: catches fire easily. People smoke on that bench. The numbers on the ground count from the open pail.</p>',
  scene:{read:[]},view:{at:F(15,34,490),yaw:-56,pitch:16,dist:57},start:c=>put(c,{glue:1,smoke:15,c:[-236,488,2.7]}),
  slide:{ask:'Move the smoking area to the shortest distance that OSHA allows.',label:'Open pail to smoking area',min:15,max:70,step:5,from:15,best:50,unit:'ft',digits:0,on(v,c){c.S.set({smoke:v});c.rig.shade()},goal:v=>near(v,50,50)||(v<35?'Much too close. The vapor from the pail can travel. Go farther.':v<50?'Better, but not enough. 35 feet is a number for welding sparks. This is an open pail.':'You may do that. But the rule starts closer. What is the shortest distance?')},
  async play(c){set(c,{nosmoke:1});c.tell('And a sign at the pail, so everybody knows.');await c.wait(2900)},
  why:'<p>An open pail gives off vapor, and the vapor is what burns. Where a liquid like this is used, there may be no open flame and nothing else that can light it <b>within 50 feet</b>. If there is more danger, you go farther. The sign says <b>“No Smoking or Open Flame.”</b></p>'},

 {title:'First the water',say:'<p>Now you plan the next building. On day one there is only a slab. The city needs notice to connect the hydrant, so you have to name a week. Move the weeks and watch the site grow.</p>',
  scene:{read:['site']},view:{at:F(10,130,-20),yaw:-10,pitch:15,dist:68},start:c=>{put(c,{water:0,ply:0,gate:0});week(c,1);c.refresh?.()},
  slide:{ask:'Stop at the first week when the water has to work.',label:'Week',min:1,max:6,step:1,from:1,best:3,unit:'',digits:0,on(v,c){week(c,v);c.rig.shade()},goal:v=>near(v,3,3)||(v<3?'Look around. What could burn here? Concrete and steel do not. Go on.':v<6?'There was already something to burn before this. Go back.':'Three levels of dry wood, and no water until now? Go back.')},
  async play(c){set(c,{water:1});c.tell('The lumber comes, and the water is on.');await c.wait(2700);for(const w of [4,5,6]){week(c,w);c.refresh();c.rig.shade();await c.wait(700)}c.tell('The red pipe grows along, one floor at a time.');await c.wait(2400)},
  why:'<p>Water for the fire hoses has to work <b>as soon as things that burn pile up</b> on the site. That is the week the lumber comes, not the week the building is done. It can be a temporary line, but it needs enough water and enough pressure.</p>'},

 {title:'The lumber is in the way',say:'<p>A truck left two bundles of lumber in the lane. The forklift is ready, and the driver asks you, “Where do you want it?”</p>',
  scene:{read:[]},view:{at:F(165,40,60),yaw:-6,pitch:30,dist:76},start:c=>put(c,{water:1,load:PILE,ply:0}),
  place:{ask:'Drag the lumber to the place you would pick.',tool:c=>c.S.load,home:F(PILE[0],0,PILE[1]),grip:'Lumber',spots:{hydrant:F(-130,0,226),wall:F(330,0,40),yard:F(655,0,90)},names:{hydrant:'In front of the hydrant',wall:'Right against the building',yard:'In the yard on the right'},want:'yard',hints:{hydrant:'Think of the worst day. Who has to get here fast?',wall:'It is close to the work. But if the pile burns, what burns next?'}},
  async play(c){set(c,{load:[655,90],truck:-900});await to(c,3400,{truck:290});c.tell('The lane is free, and the hydrant too.');await c.wait(2700)},
  why:'<p>Nothing that burns is stored outside <b>within 10 feet</b> of a building. The driveways between and around the piles are <b>at least 15 feet wide</b>, and they stay empty. The way to a hydrant or an extinguisher stays open <b>all the time</b>. “Only for an hour” counts too.</p>'},

 {title:'Who hears you?',say:'<p>The saw and the compressor run on the ground. Sione is up on the third floor and smells smoke. The fire alarm of the building is not wired yet. Today you set up how a warning reaches everybody.</p>',
  scene:{read:[]},view:{at:F(60,150,0),yaw:-10,pitch:8,dist:46},start:c=>put(c,{saw:1,c:[92,-14,.1,240.4],b:[62,40,0],a:[300,-14,-.3,120.4]}),
  ask:{q:'What do you set up?',a:['Whoever sees a fire shouts down the stair','A group text to the whole crew','A horn that everybody knows, and a call to the fire department'],c:2,why:['Stand next to that saw. Would you hear a shout from the third floor?','Phones are in pockets and lunch bags, and gloves are on hands. Who sees it in the first minute?','']},
  async play(c){set(c,{horn:1,blow:1});c.tell('One push on any floor, and all of them sound.');await c.wait(2700);set(c,{code:1});await c.fly({at:F(-108,50,30),yaw:-6,pitch:6,dist:15},1700);c.tell('At the way in, a board says what it means and who to call.');await c.wait(2900)},
  why:'<p>The alarm has two jobs. It warns <b>everybody on the site</b>, and it gets the <b>fire department</b>. It can be a siren, a horn or a phone system. What the signal means and how to report a fire is <b>posted at the phones and where workers come in</b>.</p>'},

 {title:'The spare cylinder',say:'<p>It is 4 o’clock on the third floor. The floor is too high for a hose from outside, so the heater’s cylinder had to come up here. You walk through before everybody goes home.</p>',
  scene:{read:[]},view:{at:F(332,266,-130),yaw:-4,pitch:12,dist:20},start:c=>put(c,{up:1,spare:'up',cage:1,d:[214,-120,1,240.4]}),
  pick:{ask:'Tap the one thing that has to leave the building tonight.',want:'frSpare',hint:'One of these is in use. One is only waiting.',hints:{frUse:'It is connected to the heater, so it counts as in use. What about the one that is not?',frHeat2:'It stands on concrete pads, and its cylinder is more than 6 feet away. It may stay.',frHose:'The hose belongs to the heater. What stands here without a hose?',frExt:'That stays right where it is.',frPly:'You need it tomorrow, and it is not in anybody’s way.'},list:['frHeat2','frUse','frSpare','frPly']},
  async play(c){set(c,{spare:'cage'});c.tell('It goes down to the cage.');await c.fly({at:F(1090,44,-10),yaw:-12,pitch:8,dist:15},2200);await c.wait(2700)},
  why:'<p>Propane may <b>not be stored inside a building</b>. Not for a night, and not on an upper floor. A cylinder may be inside only while it is <b>connected for use</b>, and only if there is no good way to keep it outside. The spare waits outside, where nobody can play with it, near an extinguisher.</p>'},

 {title:'If it burns on Monday',say:'<p>On Monday, 14 people work in here. Tonight you walk through your plan for the worst day: a fire on the second floor, too big for an extinguisher.</p>',
  scene:{read:[]},view:{at:F(-170,75,90),yaw:4,pitch:17,dist:78},start:c=>put(c,{horn:1,code:1,meet:1,ply:0,a:[182,-14,-.6,120.4],b:[120,-14,-.5,120.4],c:[290,-14,-.6,120.4],d:[-20,60,0]}),
  order:{ask:'Tap the four parts of the plan in the order you need them.',want:['frHorn','frStair','frMeet','frGate'],list:['frMeet','frHorn','frGate','frStair'],hint:'First they have to know. Where do they go then? Who is missing? And who has to hear that?',hints:{frHorn:'That one is done. What comes after it?',frStair:'Nobody runs yet, because nobody knows. What tells them?',frMeet:'That comes after everybody is out. What happens before?',frGate:'Somebody waits there for the fire truck. But first you have to know who is missing.',frCode:'It helps with the call. What do you push first?',frHyd:'That is a job for the firefighters. What do your people do?',frConn:'That is a job for the firefighters. What do your people do?'},on:(n,c)=>set(c,n==='frHorn'?{blow:1}:n==='frStair'?{a:[-90,96,-1.4],b:[-130,86,-1.4],c:[-50,110,-1.4],d:[-200,96,-1.4]}:n==='frMeet'?{a:[-420,136,-.2],b:[-466,142,.1],c:[-510,136,.4],d:[-380,176,-1.9]}:{d:[-590,160,.6]})},
  async play(c){set(c,{blow:1,a:[-420,136,-.2],b:[-466,142,.1],c:[-510,136,.4],d:[-590,160,.6],truck:-1100});await to(c,3000,{truck:40});c.tell('“Everybody is out. It is on the second floor.”');await c.wait(3000)},
  why:'<p><b>Warn, get out, count, tell.</b> The person at the gate tells the firefighters two things: where it burns, and whether anybody is missing. OSHA does not set this order. But a written emergency plan has to name <b>the way out, how you count people, and how a fire gets reported</b>. Walk it once with the crew, before they need it.</p>'}
 ]});
})();
