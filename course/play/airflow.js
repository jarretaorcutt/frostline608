// needs: air flow gear/indoor gear/ducts
/* Moving air: one blower, its ducts, and the numbers that say how hard it has to work. The written version is in src/course/part3.html. */
(()=>{
let S;// the duct system, once it is built
const R2=x=>Math.round(x*100)/100,in2=x=>Math.abs(R2(x)).toFixed(2),sign=x=>(x<0?'−':'+')+in2(x),n0=x=>Math.round(x),at=(x,y,z)=>[x/12,y/12,z/12];
/** Total external static pressure, from the two holes as a student reads them. */
const total=n=>R2(-n.after)+R2(n.blower);
const CLEAN={filter:'m8',dirt:0,coilDirt:0,gap:0,crush:0,speed:1,d1:1,d2:1,d3:1,d4:1};
/** Where the tools stand when a step begins: the two probes, the hood, and the drawing of pressure. */
function kit(c,low=null,high=null,o={}){c.data.live=[];S.quiet(!!o.quiet);S.probe('low',low,0);S.probe('high',high,0);S.hood(o.hood??null,0);if(S.pressed!==!!o.press)S.press(!!o.press,300)}
/** A label whose number stays true while things change. */
function live(c,where,f,o){const t=c.tag(where,f(S.shown||S.now),{cls:'live',...o});c.data.live.push([t,f]);return t}
/** Airflow at each register. The one under the hood already shows it on the hood. */
const rooms=c=>{for(let i=0;i<4;i++){let t=null;const f=n=>{if(t)t.el.style.opacity=S.hoodOn===i?0:1;return`<b>${n0(n.rooms[i])}</b> cfm`};t=live(c,'register'+(i+1),f,{dy:-46});f(S.now)}};
const hole=(c,k,name)=>live(c,at(S.HOLES[k][0],S.HOLES[k][1]+.9,S.HOLES[k][2]),n=>`<b>${sign(n[k])}</b>${name?' '+name:''}`,{dy:-40});
const NAMES={before:'Hole 1, before the filter',after:'Hole 2, after the filter',blower:'Hole 3, after the blower',coil:'Hole 4, after the coil'};
const probe=(n,o)=>({names:NAMES,tool:()=>S.tips[n],spots:()=>S.hand(n).spots(),turn:k=>S.seat(n,k),move:()=>S.lay(n),grip:n==='low'?'Blue probe':'Red probe',...o});
const handle=(i,o)=>({part:'handle'+i,key:'d'+i,axis:'z',turns:.25,back:true,min:0,max:1,step:.01,from:1,show:v=>v<=.03?'shut':Math.round(v*100)+'% open',...o});

Rig.lesson({
 slug:'airflow',title:'Moving air: fans and ducts',look:'shop',
 view:{at:at(40,38,0),yaw:-15,pitch:9,dist:19.5},
 reads:{static:['Total static pressure',(c,n)=>total(n),2,'in. of water','high'],cfm:['Airflow','cfm',0,'cfm','low'],watts:['Blower power','watts',0,'watts','']},
 build(c){S=c.sys=Rig.Gear.ducts();c.rig.add(S.group);S.attach(c.rig);c.data.live=[];S.on('change',n=>{for(const [t,f] of c.data.live)t.set(f(n))})},
 done:'You can tell how hard a blower is working, and why.',
 end:'<p><b>Look, pull, push, table.</b> Check the filter. Read the pull after it and the push before the coil. Add them, and look up the airflow.</p><p>Every blower has its own table. Read its notes to see what it counts before you pick your test holes.</p>',
 stops:[
 {title:'Follow the air',say:'<p>This stand holds the ducts for a whole house. Room air goes in at the big grille. It gets cleaned and cooled, then comes out in four rooms.</p>',
  scene:{set:CLEAN,open:false,xray:false,air:false,read:[]},start:c=>kit(c),
  pick:{ask:'Tap the box that makes the air move.',want:['blowerDoor','blowerCab','blower','blowerWheel','blowerMotor'],hint:'There is a motor inside it.',hints:{coilDoor:'That box cools the air.',coilCase:'That box cools the air.',returnGrille:'Air goes in here, but nothing in it moves the air.',filterDoor:'That one holds the filter.'},list:['blowerDoor','coilDoor','returnGrille','trunk']},
  async play(c){c.scene({open:true,xray:true,air:true});await c.fly({at:at(-10,34,0),yaw:-20,pitch:8,dist:9.5});c.tell('In at the grille, down, and through the filter. The blower pulls it this far.');await c.wait(4200);c.tell('Then the blower pushes it up through the coil.');await c.fly({at:at(14,50,0),yaw:-12,pitch:7,dist:10});await c.wait(2200);c.tell('It runs along the trunk and drops into each room.');await c.fly({at:at(60,46,0),yaw:-8,pitch:8,dist:14.5},1900);await c.wait(2600)},
  why:'<p>One blower does it all. It <b>pulls</b> on everything before it and <b>pushes</b> on everything after it. The filter, the coil, the ducts and the grilles all get in the way.</p>'},

 {title:'Same air, smaller box',say:c=>`<p>Every box here carries the same air: ${n0(c.now().cfm)} <b>cfm</b>, which is cubic feet per minute. Long streaks mean fast air.</p>`,
  scene:{set:CLEAN,open:true,xray:true,air:true,read:['cfm']},view:{at:at(8,46,0),yaw:-18,pitch:7,dist:10.8},start:c=>kit(c),
  pick:{ask:'Tap the box where the air moves fastest.',want:'trunk',hint:'Look for the longest streaks.',hints:{plenum:'This box is wide, so the air slows down in it.',filter:'The filter is the widest spot. Air crosses it slowly.',filterDoor:'The filter is the widest spot. Air crosses it slowly.',returnDrop:'Close, but there is a smaller one.'},list:['trunk','plenum','filter','returnDrop']},
  async play(c){for(const k of ['filter','plenum','trunk'])live(c,k==='trunk'?at(20,68,9):k,n=>`<b>${n0(n.v[k])}</b> feet per minute`);await c.wait(5200)},
  why:c=>{const v=c.now().v;return`<p><b>Speed = airflow ÷ area.</b> The trunk is 1 square foot inside, so ${n0(c.now().cfm)} cfm moves at ${n0(v.trunk)} feet per minute. The filter is 2.8 square feet, so air crosses it at ${n0(v.filter)}. Over 900 is fast for the main duct in a home.</p>`}},

 {title:'Pull and push',say:'<p>The blower also puts pressure on the duct walls. In some places the walls get pushed out. In others they get sucked in. This is called <b>static pressure</b>.</p>',
  scene:{set:CLEAN,air:false,open:false,xray:false,read:[]},view:{at:at(-4,40,0),yaw:-22,pitch:8,dist:10.2},start:c=>kit(c),
  pick:{ask:'Tap a duct where the walls get sucked in.',want:['returnDrop','filterRack','filterDoor','returnGrille'],hint:'Which side does the blower pull on?',hints:{plenum:'The blower pushes air into this one.',trunk:'The blower pushes air into this one.',collar:'The blower pushes air into this one.'},list:['returnDrop','plenum','trunk','collar']},
  async play(c){c.scene({xray:true,open:true});await S.press(true,900);c.tell('Blue walls are sucked in. Red walls are pushed out. Real walls move far less than this.');await c.wait(5600)},
  why:'<p>Before the blower, pressure is <b>below</b> the room, so a gap sucks dusty air in. After the blower it is <b>above</b> the room, so a gap blows out air you paid to cool.</p>'},

 {title:'The pulling side',say:'<p>You measure static pressure with a probe in a small test hole. This rig has four. The blue probe reads the pull. You want all of the pull the blower has to make.</p>',
  scene:{set:CLEAN,open:false,xray:false,air:false,read:[]},view:{at:at(-13,30,8),yaw:-14,pitch:7,dist:7.2},start:c=>kit(c),
  place:probe('low',{ask:'Drag the blue probe to the last hole before the blower.',want:'after',hints:{before:'The filter is still ahead of you. This hole misses what the filter costs.',blower:'That is past the blower. This side pushes.',coil:'That is past the blower. This side pushes.'}}),
  async play(c){await c.fly({at:at(-28,42,12),yaw:-5,pitch:3,dist:2.6});c.tell(`The pull here is ${in2(c.now().after)} inches of water.`);await c.wait(3800)},
  why:c=>`<p>An <b>inch of water</b> is enough pull to lift water one inch up a straw. This is only ${in2(c.now().after)} of an inch, yet it keeps ${n0(c.now().cfm)} cubic feet of air moving every minute.</p>`},

 {title:'The pushing side',say:'<p>The red probe reads the push. The maker tested this blower with no coil on it. So measure before the coil uses up any of the pressure.</p>',
  scene:{set:CLEAN,open:false,xray:false,air:false,read:[]},view:{at:at(-9,40,8),yaw:-14,pitch:7,dist:7.8},start:c=>kit(c,'after'),
  place:probe('high',{ask:'Drag the red probe to the hole right after the blower.',want:'blower',hints:{before:'This side pulls. Red goes where the blower pushes.',coil:'The coil has used up some of the pressure by here. You would read too low.'}}),
  async play(c){hole(c,'after','pull');hole(c,'blower','push');await c.fly({at:at(-14,36,10),yaw:-10,pitch:4,dist:5.4});c.tell(`${in2(c.now().after)} + ${in2(c.now().blower)} = ${total(c.now()).toFixed(2)}`);await c.wait(4600)},
  why:c=>`<p>The blower pulls ${in2(c.now().after)} and pushes ${in2(c.now().blower)} at the same time. Add them and leave off the minus sign: <b>${total(c.now()).toFixed(2)} inches</b>. That is <b>total external static pressure</b>.</p>`},

 {title:'Ask the table',say:c=>`<p>Now turn that pressure into airflow. The blower is set to <b>High</b>, and you read <b>${total(c.now()).toFixed(2)}</b>.</p>`,
  scene:{set:CLEAN,read:['static']},view:{at:at(0,22.6,11.4),yaw:-3,pitch:2,dist:1.8},start:c=>kit(c,'after','blower',{quiet:true}),
  slide:{ask:'Find the spot on the table. Set the airflow it gives you.',label:'Airflow',min:600,max:1000,step:10,from:920,unit:'cfm',best:800,goal:(v,n)=>Math.abs(v-n.cfm)<=15||(v>n.cfm?'Too high. Go across the top to 0.5, then down to High.':'Too low. Go across the top to 0.5, then down to High.')},
  async play(c){c.scene({read:['static','cfm']});c.tell('This is a 2-ton system. 800 ÷ 2 = 400 cfm for each ton.');await c.wait(4000)},
  why:'<p>About 400 cfm for each ton is a good first check for cooling, so this one is healthy. Tables differ. Some count a coil or a filter and some do not. Read the notes before you pick your holes.</p>'},

 {title:'Load the filter',say:'<p>Months go by and nobody changes the filter. Dust packs into it, and air has fewer ways through. Watch the box after the filter.</p>',
  scene:{set:CLEAN,open:true,xray:true,air:false,read:['static','cfm']},view:{at:at(-12,28,2),yaw:-34,pitch:9,dist:7},start:c=>kit(c,'after','blower',{press:true}),
  slide:{ask:'Let dust build up until static pressure reaches 0.70.',label:'Dust in the filter',min:0,max:1,step:.01,from:0,key:'dirt',show:v=>Math.round(v*100)+'%',best:.75,goal:(v,n)=>total(n)>=.7||`It reads ${total(n).toFixed(2)}. Keep going.`},
  async play(c){c.tell('The blower pulls much harder now, and still moves less air.');await c.wait(4400)},
  why:c=>`<p>Airflow fell to ${n0(c.now().cfm)} cfm. Some motors speed up to hold the airflow. That hides the trouble and uses more power. Weak airflow can ice up a cooling coil or overheat a furnace.</p>`},

 {title:'Find the trouble',say:c=>`<p>Another house. Static pressure is <b>${total(c.now()).toFixed(2)}</b>, so everyone blames the filter. But the filter is new. You read all four holes.</p>`,
  scene:{set:{...CLEAN,coilDirt:.6},open:false,xray:false,air:false,read:['static','cfm']},view:{at:at(-6,41,4),yaw:-14,pitch:6,dist:9},start:c=>{kit(c,'after','blower');for(const k of ['before','after','blower','coil'])hole(c,k)},
  pick:{ask:'Tap the part that uses up too much pressure.',want:['coilDoor','coilCase','evaporator','lint','drainPan'],hint:'Compare the numbers on each side of a part.',hints:{filterDoor:'Only a little is lost across the filter.',filterRack:'Only a little is lost across the filter.',blowerDoor:'The blower makes the pressure. What uses it up?',blowerCab:'The blower makes the pressure. What uses it up?',plenum:'What is left here is all the ducts need.',trunk:'Not much pressure gets this far. Something used it up first.'},list:['coilDoor','filterDoor','blowerDoor','trunk']},
  async play(c){c.scene({open:true});await c.fly({at:at(1,50,4),yaw:-14,pitch:-11,dist:5});c.tell('Lint got past the old filters and stuck to the wet fins.');await c.wait(4400)},
  why:c=>`<p>Pressure drops where something is in the way. It was ${in2(c.now().blower)} before this coil and ${in2(c.now().coil)} after it, so the coil uses <b>${in2(R2(c.now().blower)-R2(c.now().coil))}</b>. Clean, it used about 0.22. It needs cleaning, not a bigger blower.</p>`},

 {title:'Shut a room, save money?',say:'<p>The owner shut the damper to the back bedroom. “Nobody sleeps there, so why cool it?” Now they want the other bedroom shut too.</p>',
  scene:{set:{...CLEAN,d4:0},open:false,xray:false,air:false,read:['static','cfm']},view:{at:at(82,45,0),yaw:-14,pitch:8,dist:7},start:c=>kit(c,'after','blower'),
  turn:handle(3,{ask:'Turn the Bedroom handle until it points across the pipe.',label:'Bedroom damper',best:0,goal:v=>v<=.04||'Keep going until it is shut.'}),
  async play(c){c.scene({xray:true,air:true});rooms(c);await c.fly({at:at(62,48,0),yaw:-9,pitch:7,dist:13});c.tell('That air had to go somewhere.');await c.wait(4800)},
  why:c=>`<p>Static pressure rose to ${total(c.now()).toFixed(2)}, and the blower still moves ${n0(c.now().cfm)} cfm. It crowds into the other rooms, faster and louder. More pressure also pushes more air out of leaky ducts. Shutting rooms often saves nothing.</p>`},

 {title:'Too much here, too little there',say:'<p>The back bedroom is always warm. Its duct has a big extra loop, and today nobody can get to it. So balance the rest. The plan gives every room <b>200 cfm</b>. A <b>flow hood</b> reads the air from a register.</p>',
  scene:{set:CLEAN,xray:false,open:false,air:false,read:[]},view:{at:at(64,48,8),yaw:-10,pitch:8,dist:12.6},start:c=>{kit(c,null,null,{hood:0});rooms(c)},
  turn:handle(1,{ask:'Ease the Kitchen damper until that room gets about 200 cfm.',label:'Kitchen damper',best:.72,goal:(v,n)=>Math.abs(n.rooms[0]-200)<=10||(n.rooms[0]>200?'Still too much. Close it a little more.':'Too far. Open it a little.')}),
  async play(c){c.tell('The other three rooms picked up what the kitchen gave away.');await c.wait(4200)},
  why:'<p>The kitchen is closest to the blower, so air reached it the easy way and it took more than its share. Closing its damper part way sends air on down the line. The back bedroom gained too. Taking out that extra loop would help it more.</p>'},

 {title:'Go around again',say:'<p>Now the living room has too much. Each damper you move changes every other room. So you go around more than once.</p>',
  scene:{set:{...CLEAN,d1:.72},read:[]},view:{at:at(64,48,8),yaw:-4,pitch:8,dist:12.4},start:c=>{kit(c,null,null,{hood:1});rooms(c)},
  turn:handle(2,{ask:'Ease the Living room damper to about 200 cfm.',label:'Living room damper',best:.73,goal:(v,n)=>Math.abs(n.rooms[1]-200)<=10||(n.rooms[1]>200?'Still too much. Close it a little more.':'Too far. Open it a little.')}),
  async play(c){c.tell('Once more around, a little at a time.');await S.hood(0,600);await c.set({d1:.61},1200);await c.wait(300);await S.hood(2,600);await c.set({d3:.68},1300);await c.wait(300);await S.hood(1,600);await c.set({d2:.63},1000);await S.hood(3,700);c.tell('Every room is within 10 cfm of the plan.');await c.wait(3600)},
  why:'<p>Leave the weakest room wide open and ease the others back to match it. In a new home, each room should land within 20% or 25 cfm of its plan, whichever is more.</p>'},

 {title:'Why not turn it up?',say:'<p>“It would be easier to speed up the blower.” You can. On this system, 10% more speed gives 10% more air.</p>',
  scene:{set:CLEAN,open:true,xray:false,air:false,read:['cfm','static','watts']},view:{at:at(1,19,2),yaw:-27,pitch:8,dist:4.8},start:c=>kit(c,'after','blower'),
  ask:{q:'How much more power does the blower need for that?',a:['10% more','21% more','33% more'],c:2,why:['That is how much the airflow goes up. Power climbs faster.','That is how much the pressure goes up. Power climbs faster still.','']},
  async play(c){c.scene({xray:true,air:true});const a={cfm:c.now().cfm,w:c.now().watts};c.tell('Watch all three readings.');await c.set({speed:1.1},3400);c.tell(`Airflow up ${n0(100*(c.now().cfm/a.cfm-1))}%. Power up ${n0(100*(c.now().watts/a.w-1))}%.`);await c.wait(4400)},
  why:'<p>These are the <b>fan laws</b>. Airflow follows speed. Pressure follows speed squared. Power at the wheel follows speed cubed: 1.1 × 1.1 × 1.1 = 1.33. So fix filters, coils and ducts first, and speed up the blower last.</p>'},

 {title:'The whole test',say:'<p>Last house. One room never gets cool, and nobody knows why. The system is running. Do the test from the start.</p>',
  scene:{set:CLEAN,open:false,xray:false,air:false,read:[]},view:{at:at(-9,34,5),yaw:-12,pitch:6,dist:7.6},start:c=>kit(c),
  order:{ask:'Tap the four stops in order: what clogs first, the pull, the push, and the answer.',want:['filterDoor','holeAfter','holeBlower','blowerDoor'],hint:'Start with what clogs first, then follow the air.',hints:{holeBefore:'Hole 1 is before the filter. It misses what the filter costs.',holeCoil:'Hole 4 is past the coil. You would read too low.',coilDoor:'You will not need to open that yet.'},list:['filterDoor','holeBefore','holeAfter','holeBlower','holeCoil','blowerDoor']},
  async play(c){await S.probe('low','after',800);await S.probe('high','blower',800);c.scene({read:['static','cfm']});c.tell(`${total(c.now()).toFixed(2)} on the meter. The table says ${n0(c.now().cfm/10)*10} cfm.`);await c.fly({at:at(-10,33,8),yaw:-8,pitch:4,dist:5.6});await c.wait(3600);c.scene({xray:true,air:true});await c.fly({at:at(108,36,0),yaw:-14,pitch:7,dist:7.5});live(c,'register4',n=>`<b>${n0(n.rooms[3])}</b> of 200 cfm`,{dy:-46});c.tell('The blower is fine. So look at the one duct that feeds this room. There is the extra loop.');await c.wait(4200)},
  why:'<p>Look at the filter. Read the pull after it and the push before the coil. Take the total to the blower table. Here the blower is fine, so the trouble is in that room’s own duct. When you are done, plug the test holes.</p>'}
 ]});
})();
