// needs: flow gear/service gear/copper place
/* Tubing and joints, on the bench. The written version is in src/course/part6.html. */
(function(){
'use strict';
const PI=Math.PI,F=(x,y,z)=>[x/12,y/12,z/12],ROW=['cutter','reamer','nut','yoke','punch','torque','backup','caliper','hammer'];
const near=(v,a,b)=>v>=a-1e-6&&v<=b+1e-6,inch=v=>{const w=Math.floor(v+1e-6),e=Math.round((v-w)*8),f=['','⅛','¼','⅜','½','⅝','¾','⅞'][e]||'';return`${w||(f?'':'0')}${f} in`};
const HELD={x:-3,y:47,z:6},SEE={x:-4,y:43.4,z:4,rx:0,ry:.8,rz:1.72},LOOK={at:F(-3.6,43.35,3.8),yaw:-8,pitch:10,dist:.44},H0=.045,IN={x:15.5,z:14.6};   // where a piece is held up to work on it, and the hole in the flaring bar
/** Move a tool or the work. The nut rides on the work once it is on. */
const go=(c,n,p,ms=900,o)=>{const f=c.B.tween(n,p,o);return c.go(ms,t=>{f(t);if(n==='work'&&c.data.on!==undefined)ride(c)})};
function ride(c){const w=c.B.named.work,n=c.B.named.nut;n.position.set(0,-c.data.on,0).applyQuaternion(w.quaternion).add(w.position);n.quaternion.copy(w.quaternion).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1,0,0),PI))}
/** How the bench stands when a step opens, so any step can be opened on its own. */
/** Takes the third joint apart, and turns the bad flare up so you can look into it. */
function apart(c,v){const J=c.B.refs.joint.c,r=c.data.rest||(c.data.rest={t:J.tube.position.clone(),n:J.nut.position.clone(),a:J.tube.rotation.x}),f=1.75*v;
 J.tube.position.set(r.t.x,r.t.y+5.4*v,r.t.z-2.6*v);J.tube.rotation.x=r.a+f;J.nut.position.copy(r.n);J.nut.rotation.x=f;
 if(v){const d=(r.n.y-r.t.y)+2.6*v;J.nut.position.set(J.tube.position.x,J.tube.position.y+d*Math.cos(f),J.tube.position.z+d*Math.sin(f))}c.rig.shade()}
function bench(c,s={}){
 const B=c.B;apart(c,0);for(const n of ROW)B.pose(n);B.pose('work',s.work);c.data.on=s.on;c.data.h=s.h??H0;B.set({cut:0,screw:0,caliper:0,torque:0,psi:s.psi||0,lever:0,soap:s.soap||0,leak:{a:0,b:0,c:s.leak||0}});
 if(s.cut)B.set({cut:1});if(s.end)B.set({end:s.end});if(s.on!==undefined)ride(c);
 const J=B.refs.joint.b;J.tube.visible=J.nut.visible=!!s.joined;B.show(['work'],!s.joined||!!s.work);B.show(['nut'],!s.joined||s.on!==undefined||!!s.nut);B.show(['handBend','mate'],false);B.refs.ghost.visible=B.refs.band.visible=false;for(const n of 'abc')B.slice(n,n===s.slice);B.refs.supply.visible=true;B.refs.cone.visible=true;
 c.hose.visible=!!s.gas;c.n2.userData.set({valve:s.gas?1:0,screw:s.gas?.6:0,out:s.psi||0});c.hose.userData.flow({on:false});c.rig.glass(['yoke','work'],false,1);c.rig.shade();c.refresh?.()}
const DONE={cut:1,joined:1};

/** Lifts the tube in the flaring bar, with the blue shape of the flare it will make. */
const raise=(c,v)=>{c.data.h=v;c.B.pose('work',{...IN,y:39.2+v,rx:0,ry:0,rz:0});ride(c);const g=c.B.refs.ghost;g.position.y=39.2+v;g.userData.set({len:c.B.SEAT+v});c.rig.shade()};

Rig.lesson({
 slug:'tubing',title:'Tubing and joints',
 view:{at:F(-2,37,0),yaw:-31,pitch:17,dist:8.8},
 reads:{od:['Outside',c=>c.B.now.caliper,3,'in',''],turns:['Around the tube',c=>c.data.turns||0,1,'turns',''],flare:['Flare will be',c=>c.B.width(c.B.SEAT+(c.data.h||0)),3,'in wide',''],made:['Flare is',c=>c.data.made||0,3,'in wide',''],torque:['Wrench',c=>c.B.now.torque,0,'ft-lb',''],psi:['Test gauge',c=>c.B.now.psi,0,'psig','high'],radius:['Bend radius',c=>inch(c.data.r||6),0,'',''],shape:['The tube is',c=>c.data.word||'Round',0,'',''],cup:['Cup depth',c=>c.data.cup||0,2,'in','']},
 build(c){
  const G=Rig.Gear,b=G.tubingBench(),B=c.B=b.userData;c.rig.add(b);B.attach(c.rig);
  c.n2=G.nitrogen();c.n2.position.set(3.75,0,-.1);c.ox=G.nitrogen({gas:'oxygen'});c.ox.position.set(4.95,0,-.1);const out=c.n2.userData.ports.out.clone().add(c.n2.position);
  c.hose=G.line(out,B.port,{color:'#d8a21c',wa:[1,0,0],wb:[1,0,0],pull:.5,sag:.06});c.rig.add(c.n2,c.ox,c.hose);bench(c);Rig.place(c.rig,'shop')},
 done:'You made a joint that holds.',
 end:'<p>Cut square, take out the burr, nut on first, flare to the width on the chart, torque it, then prove it with nitrogen and bubbles. Every step protects the one after it.</p>',
 stops:[
 {title:'What size is this tube?',say:'<p>This bench has everything you need to join copper. The coil on the left is soft refrigeration tube. A plumber would look at it and call it ½ inch.</p>',
  scene:{read:[]},start:c=>bench(c),
  ask:{q:'You call a refrigeration supply house for more of it. What size do you ask for?',a:['½ in','⅝ in','¾ in'],c:1,why:['That is the plumbing name. Plumbing tube is ⅛ in larger on the outside than its name.','','Too big. Plumbing tube is only ⅛ in larger than its name.']},
  async play(c){c.scene({read:['od']});c.B.set({caliper:1.5});await Promise.all([c.fly({at:F(-2,40.6,-.9),yaw:-46,pitch:20,dist:1.15}),go(c,'caliper',{x:-2,y:39.4,z:-1.8125,rx:0,ry:-PI/2,rz:0},1500,{lift:4})]);await c.go(900,t=>{c.B.set({caliper:1.5-.875*t});c.refresh()});c.tell('Outside, it measures 0.625 in. That is ⅝.');await c.wait(2800)},
  why:'<p>Refrigeration tube, called <b>ACR</b>, is named by its <b>outside</b> diameter. It also comes clean, dry and capped. Plumbing tube is named ⅛ in smaller than its outside.</p>'},

 {title:'Cut it square',say:'<p>A tubing cutter rolls a sharp wheel around the tube. Go around, tighten the knob a little, and go around again. Rush it and you crush the tube.</p>',
  scene:{read:['turns']},view:{at:F(-5,41.2,-1.5),yaw:40,pitch:17,dist:1.15},start(c){bench(c);c.data.turns=0},arrive:c=>{go(c,'cutter',{x:-5,y:39.6,z:-1.5,rx:0,ry:0,rz:0},1000,{lift:3}).catch(()=>{})},
  slide:{ask:'Take the cutter around until the tube comes apart.',label:'Turn the cutter',min:0,max:8,step:.1,from:0,best:8,unit:'turns',digits:1,on(v,c){c.data.turns=v;c.B.set({cut:v/8});c.B.named.cutter.rotation.x=v*PI*2;c.rig.shade()},goal:v=>v>=7.95||'Keep going. Look at the groove get deeper.'},
  async play(c){c.data.turns=8;c.B.set({cut:1});c.refresh();await Promise.all([go(c,'cutter',{},1100,{lift:4}),go(c,'work',{x:-2.4,y:39.6,z:-1.5,rx:0,ry:0,rz:PI/2},700,{lift:0})]);await Promise.all([c.fly(LOOK),go(c,'work',SEE,1100,{lift:0})]);c.tell('Square, with no filings. But look at the ridge inside the end.');await c.wait(2400)},
  why:'<p>A square cut matters because the flare is only as even as the end you start with. A hacksaw leaves a crooked end and fills the tube with chips.</p>'},

 {title:'The burr inside',say:'<p>The wheel pushed some copper inward. That ridge is a <b>burr</b>. It narrows the tube, and it will ruin a flare. A reamer scrapes it off.</p>',
  scene:{read:[]},view:LOOK,start:c=>bench(c,{cut:1,work:SEE}),
  ask:{q:'Which way should the open end point while you ream it?',a:['Up, so I can see what I am doing','Down, so the chips fall out','Either way. Chips blow out later.'],c:1,why:['Then every chip you cut falls into the tube. Where do they end up?','','They do not blow out. They ride to the smallest hole in the system and plug it.']},
  async play(c){await Promise.all([c.fly({at:F(HELD.x,45.6,HELD.z),yaw:-20,pitch:8,dist:1.7}),go(c,'work',{...HELD,rx:0,ry:0,rz:PI},1200,{lift:0})]);await go(c,'reamer',{x:HELD.x,y:45.6,z:HELD.z,rx:0,ry:0,rz:0},900,{lift:0});c.tell('End down. The burr comes off and the chips fall clear.');
   await c.go(3000,t=>{const r=c.B.named.reamer;r.position.y=45.6+.34*Math.min(1,t*5);r.rotation.y=t*PI*9;c.B.set({end:{burr:1-t}});c.B.chips(t,HELD.x,HELD.y,HELD.z)},'line');c.B.chips(1,0,0,0);await go(c,'reamer',{},800);await Promise.all([c.fly(LOOK),go(c,'work',SEE,1100,{lift:0})]);c.tell('Full size again, with a clean edge.');await c.wait(1800)},
  why:'<p>A chip left in the tube travels with the refrigerant until it reaches the metering device, which has the smallest opening in the system.</p>'},

 {title:'Everyone forgets this once',say:'<p>The end is clean. You are about to spread it into a cone, wider than the tube. Stop and think about what cannot get past that cone.</p>',
  scene:{read:[]},view:{at:F(-8.5,37.4,8),yaw:-6,pitch:30,dist:2.5},start:c=>bench(c,{cut:1,end:{burr:0},work:{x:-1,y:47.6,z:-4,rx:0,ry:0,rz:0}}),
  pick:{ask:'Tap the part that has to go on the tube now.',want:'flareNut',hint:'The one you want slides over the tube and pulls the joint tight later.',hints:{yoke:'That makes the cone. If you use it now, you will be cutting the cone back off.',cutter:'The cut is done.',reamer:'The burr is already out.',swagePunch:'That is for a different joint.',torqueWrench:'You will need it soon, but not yet.'},list:['cutter','reamer','flareNut','yoke','torqueWrench']},
  async play(c){await Promise.all([c.fly({at:F(-10,43.6,7),yaw:-6,pitch:12,dist:2.1}),go(c,'work',{x:-10,y:47.6,z:7,rx:0,ry:0,rz:0},900,{lift:0})]);await go(c,'nut',{x:-10,y:50.2,z:7,rx:PI,ry:0,rz:0},900,{lift:2});c.tell('Threads face the end you will flare.');await c.go(1400,t=>{const n=c.B.named.nut;n.position.y=50.2-11.1*t;n.rotation.y=t*2});c.data.on=8.5;ride(c);await c.wait(1300)},
  why:'<p>The <b>flare nut</b> cannot pass over a finished flare. If you forget it, you cut the flare off and start over.</p>'},

 {title:'How much copper?',say:'<p>The tube is clamped in the flaring bar. How far it sticks up decides how wide the flare will be. The blue shape is the flare you will get.</p><p>The green band is the width on the chart: <b>0.760 to 0.776 in</b> for ⅝ in tube.</p>',
  scene:{read:['flare']},view:{at:F(IN.x-.05,39.24,IN.z),yaw:10,pitch:36,dist:.36},start(c){bench(c,{cut:1,end:{burr:0},work:{...IN,y:39.2,rx:0,ry:0,rz:0},on:8.5,h:0});const g=c.B.refs.ghost,b=c.B.refs.band;g.visible=b.visible=true;g.position.y=39.2;g.userData.set({len:c.B.SEAT});b.position.set(IN.x,39.2,IN.z)},
  slide:{ask:'Raise the tube until the flare will come out the right width.',label:'Height above the bar',min:0,max:.12,step:.005,from:0,best:.045,unit:'in',digits:3,on:(v,c)=>raise(c,v),goal:(v,n,c)=>{const w=c.B.width(c.B.SEAT+v);return near(w,.76,.776)||(w<.76?'Too narrow. The nut would have little to hold. Raise it to the green band.':'Too wide. The copper would split, or jam in the nut.')}},
  async play(c){if(!(c.data.h>=.04))raise(c,.0425);c.refresh();c.tell('Too low leaves a thin edge that pulls out. Too high splits, or will not fit the nut.');await c.wait(3000);c.B.refs.band.visible=false},
  why:'<p>Makers print the finished width because that is what has to be right. The height that gets you there depends on your tool, so make a practice flare and measure it.</p>'},

 {title:'Make the flare',say:'<p>The yoke hooks under the bar. Turning its handle drives a polished cone straight down into the tube. The edge of the hole is cut to 45 degrees, so the copper has a shape to lie on.</p>',
  scene:{read:[]},view:{at:F(IN.x,39.7,IN.z),yaw:22,pitch:30,dist:1.05},start:c=>{bench(c,{cut:1,end:{burr:0,len:c.B.SEAT+H0},work:{...IN,y:39.2+H0,rx:0,ry:0,rz:0},on:8.5})},arrive:c=>{(async()=>{await go(c,'yoke',{x:IN.x,y:39.2,z:IN.z,rx:0,ry:0,rz:0},1100,{lift:3});c.B.set({screw:0,top:H0});c.rig.glass(['yoke'],true,400)})().catch(()=>{})},
  slide:{ask:'Turn the handle until the copper lies flat on the cone.',label:'Turn the handle',min:0,max:1,step:.01,from:0,best:1,show:v=>(v*2.5).toFixed(1)+' turns',on(v,c){c.B.set({screw:v,top:H0});c.rig.shade()},goal:v=>v>=.985||(v<.4?'The cone has not reached the copper yet.':'It is spreading. Keep going.')},
  async play(c){c.B.set({screw:1,top:H0});await c.wait(500);await c.go(700,t=>{const s=c.B.refs.screw;s.position.y=c.B.TIP(1)+H0+t*1.2;s.rotation.y=-PI*5+t*PI*4});c.rig.glass(['yoke'],false,300);await go(c,'yoke',{},1000,{lift:4});c.data.made=c.B.width(c.B.SEAT+H0);c.scene({read:['made']});await c.fly({at:F(IN.x,39.25,IN.z),yaw:18,pitch:34,dist:.5});c.tell('Smooth, shiny and even, all the way around.');await c.wait(2600)},
  why:'<p>The copper was stretched, not cut. The inside of that cone is the only thing that will seal the joint. A scratch across it is a path for a leak.</p>'},

 {title:'Would you trust it?',say:'<p>Here are three finished flares. One will hold for years. Two will leak, maybe not until winter.</p>',
  scene:{read:[]},view:{at:F(12.4,37.7,-4.4),yaw:-8,pitch:34,dist:.8},start:c=>bench(c,DONE),
  pick:{ask:'Tap the one you would put a nut on.',want:'flareGood',hint:'Look at the edge, all the way around.',hints:{flareCrack:'It is split. Under pressure, gas goes straight through a split.',flareLean:'It is wider on one side, so the nut squeezes one side and not the other.'},list:['flareCrack','flareGood','flareLean']},
  async play(c){await c.fly({at:F(9.7,38.15,-4.4),yaw:12,pitch:42,dist:.36});c.tell('Split: the end was not reamed, or the copper was forced.');await c.wait(2600);await c.fly({at:F(15.1,38.15,-4.4),yaw:-20,pitch:26,dist:.4});c.tell('Crooked: the tube was not cut square, or it sat at an angle.');await c.wait(2600);await c.fly({at:F(12.4,38.15,-4.4),yaw:-4,pitch:40,dist:.4});c.tell('This one is even all around.');await c.wait(1500)},
  why:'<p>Look before you assemble. A bad flare costs one inch of tube if you cut it off now. It costs a full charge if you find it next summer.</p>'},

 {title:'Pull it tight, not tighter',say:'<p>Your flare is on the fitting, cut open here so you can see in. The nut squeezes soft copper between two brass faces. One wrench holds the fitting still. The other tells you how hard you pull. Their jaws are drawn clear.</p>',
  scene:{read:['torque']},view:{at:F(27.6,40.9,-3.4),yaw:-34,pitch:22,dist:1.05},start(c){bench(c,{...DONE,slice:'b'})},arrive:c=>{Promise.all([go(c,'backup',{x:27.2,y:40.4,z:-4.92,rx:0,ry:0,rz:-1.35},1000,{lift:4}),go(c,'torque',{x:27.2,y:40.4,z:-3.86,rx:0,ry:0,rz:1.95},1100,{lift:4})]).catch(()=>{})},
  slide:{ask:'Pull until you are inside the chart’s range for ⅝ in tube.',label:'Pull on the wrench',min:0,max:90,step:1,from:0,best:55,unit:'ft-lb',on(v,c){c.B.set({torque:v});c.B.named.torque.rotation.z=1.95-v/90*.95;c.rig.shade()},goal:v=>near(v,50,60)||(v<50?'Not there yet. The chart on the board says 50 to 60.':'Too far. You are crushing the flare thin. Ease back.')},
  async play(c){if(!near(c.B.now.torque,50,60))c.B.set({torque:55});c.refresh();await c.wait(500);await Promise.all([go(c,'torque',{},900,{lift:4}),go(c,'backup',{},900,{lift:4}),c.fly({at:F(27.2,40.5,-3.85),yaw:-42,pitch:26,dist:.44})]);c.tell('Copper against brass, all the way around. That is the whole seal.');await c.wait(3000);await c.fly({at:F(27.2,41,-4),yaw:-20,pitch:16,dist:1.9});c.B.slice('b',false)},
  why:'<p>Too loose leaks today. Too tight thins the copper, and it cracks later. If a flare leaks, do not just pull harder. Cut it off and make a new one.</p>'},

 {title:'Now prove it',say:'<p>Three joints are on the test block. Before any refrigerant goes in, you fill it with a gas under pressure and see if it stays.</p>',
  scene:{read:['psi']},view:{at:F(52,14.5,-1),yaw:-12,pitch:10,dist:3.5},start:c=>bench(c,DONE),
  pick:{ask:'Tap the gas you would test with.',want:['n2Body','n2Reg','n2Valve','n2Stand'],hint:'Read the label. Never go by the color.',hints:{oxBody:'<b>Never.</b> Oxygen and oil under pressure can explode, with no spark. There is oil in every refrigeration system.',oxReg:'<b>Never.</b> Oxygen and oil under pressure can explode, with no spark.',oxValve:'<b>Never.</b> Oxygen and oil under pressure can explode, with no spark.',oxStand:'<b>Never.</b> Oxygen and oil under pressure can explode, with no spark.'},list:['n2Body','oxBody']},
  async play(c){c.hose.visible=true;c.n2.userData.set({valve:0,screw:0,out:0});await c.fly({at:F(46,20,-1),yaw:-22,pitch:12,dist:2.1});c.tell('Back the screw out. Stand to one side and open the cylinder slowly.');await c.wait(1600);await c.go(1200,t=>c.n2.userData.set({valve:t}));await c.wait(600);c.tell('Now the regulator sets the pressure.');c.hose.userData.flow({on:true,q:1,temp:75,speed:1});await c.go(2600,t=>{c.n2.userData.set({screw:.6*t,out:250*t});c.B.set({psi:250*t});c.refresh()});await c.fly({at:F(28.5,41.5,-4.5),yaw:-14,pitch:12,dist:2.6});c.tell('250 psig on the test gauge. Close the cylinder and watch.');c.hose.userData.flow({on:false});await c.wait(2600)},
  why:'<p><b>Dry nitrogen, always through a regulator.</b> A full cylinder can hold more than 2,000 psi. Back the screw out, stand to one side and open it slowly. Shop air carries water. Test to the pressure in the unit’s instructions, never past what the label allows.</p>'},

 {title:'Find the leak',say:'<p>The needle is creeping down, so something leaks. You cannot see nitrogen. You can see what it does to soap.</p>',
  scene:{read:['psi']},view:{at:F(27.6,40.9,-3.2),yaw:-8,pitch:20,dist:1.42},start(c){bench(c,{...DONE,gas:1,psi:250,leak:.75,soap:1});c.data.psi=250},
  arrive(c){const f=c.rig.tick(dt=>{if(c.step!==9||c.data.psi<215){f?.();return false}c.data.psi-=dt*1.1;c.B.set({psi:c.data.psi});c.refresh()});c.data.stop=f},
  pick:{ask:'Every joint is wet with bubble liquid. Tap the one that leaks.',want:['jointC','nutC','tubeC'],hint:'Look for bubbles that keep growing.',hints:{jointA:'Wet, but nothing is growing there.',nutA:'Wet, but nothing is growing there.',tubeA:'Wet, but nothing is growing there.',jointB:'That is yours, and it is holding.',nutB:'That is yours, and it is holding.',tubeB:'That is yours, and it is holding.'},list:['jointA','jointB','jointC']},
  async play(c){await c.fly({at:F(31,40.6,-3.7),yaw:-34,pitch:24,dist:.72});c.tell('Bubbles swell and pop, and more take their place.');await c.wait(2600);c.data.stop?.();const p=c.data.psi;await c.go(1500,t=>{c.data.psi=p*(1-t);c.B.set({psi:c.data.psi});c.refresh()});c.B.set({psi:0,soap:0,leak:{a:0,b:0,c:0}});c.refresh();c.tell('Pressure out first. Now take it apart.');await c.go(1700,t=>apart(c,t));await c.fly({at:F(31,42.6,2.4),yaw:-14,pitch:38,dist:.4});c.tell('The burr was never reamed out, and the edge split.');await c.wait(3600)},
  why:'<p>The burr held the two faces apart and the thin edge cracked. Give each joint a few minutes. A small leak makes a slow white foam, not a big bubble. Let the pressure out before you take it apart.</p>'},

 {title:'Bend it without a kink',say:'<p>Every fitting is one more joint that can leak, so bend the tube when you can. A common shop rule by hand is <b>five times the outside diameter</b> or more. The blue fan is the radius.</p>',
  scene:{read:['radius','shape']},view:{at:F(-1.6,46.2,15),yaw:-9,pitch:5,dist:2.15},start(c){bench(c,DONE);c.B.show('handBend',true);c.B.named.handBend.position.set(-8,42,15);c.B.refs.fan.visible=c.B.refs.hub.visible=true;c.data.r=6;c.data.word='Round';c.B.set({bend:{r:6,turn:90}})},
  slide:{ask:'Bend this ⅝ in tube by hand, as tight as the shop rule allows.',label:'Bend radius',min:1.5,max:6,step:.125,from:6,best:3.125,show:inch,on(v,c){c.data.r=v;c.data.word=Rig.Gear.bendWord(v);c.B.set({bend:{r:v,turn:90}});c.rig.shade()},goal:v=>near(v,3.125,3.375)||(v<3.125?'It is losing its shape. Open it back up.':'There is room to go tighter. What is 5 × ⅝?')},
  async play(c){c.data.word='Round';await c.wait(900);c.tell('Keep going and it folds. That spot is now a restriction.');await c.go(1800,t=>{c.data.r=3.125-1.5*t;c.data.word=Rig.Gear.bendWord(c.data.r);c.B.set({bend:{r:c.data.r,turn:90}});c.refresh()});c.B.refs.fan.visible=c.B.refs.hub.visible=false;await c.fly({at:F(-1.6,43.4,15),yaw:-26,pitch:16,dist:1.05});await c.wait(2200);c.scene({read:[]});await c.fly({at:F(-25.5,43,8.8),yaw:-10,pitch:8,dist:2.7});c.tell('A lever bender holds the tube round, so it can turn tighter: 2¼ in for this size.');await c.go(2600,t=>c.B.set({lever:90*t}));await c.wait(2200)},
  why:'<p>5 × ⅝ = <b>3⅛ in</b>. A flattened spot chokes the flow like a pinched hose, and no one can see it once the wall is closed. With a lever bender, go by the radius made for that tool.</p>'},

 {title:'One less fitting',say:'<p>For a straight run you can skip the coupling. Drive a <b>swaging punch</b> into one tube and it stretches into a cup. The next tube slides in, ready to braze. The tube is clear here so you can see the punch.</p>',
  scene:{read:['cup']},view:{at:F(IN.x,41.7,IN.z),yaw:20,pitch:12,dist:1.6},start(c){bench(c,{...DONE,end:{burr:0,neck:.2,flare:0},work:{...IN,y:40.1,rx:0,ry:0,rz:0}});c.data.cup=0;c.B.pose('punch',{...IN,y:40.1-.46,rx:0,ry:0,rz:0});c.B.pose('hammer',{x:IN.x,y:45.2,z:IN.z,rx:0,ry:-.6,rz:0});const b=c.B.refs.band;b.visible=true;b.position.set(IN.x,40.1-.625-.037,IN.z);c.rig.glass(['work'],true,300)},
  slide:{ask:'Drive the punch down to the green ring, where the cup is as deep as the tube is wide.',label:'Drive the punch',min:0,max:.9,step:.025,from:0,best:.625,unit:'in',digits:2,on(v,c){c.data.cup=v;c.B.set({end:{swage:v}});c.B.pose('punch',{...IN,y:40.1-.46-v,rx:0,ry:0,rz:0});c.B.pose('hammer',{x:IN.x,y:44.7-v+Math.abs(Math.sin(v*34))*.9,z:IN.z,rx:0,ry:-.6,rz:0});c.rig.shade()},goal:v=>near(v,.6,.65)||(v<.6?'Not at the ring yet. This tube is ⅝ in, or 0.625.':'Past the ring. Ease back to 0.625.')},
  async play(c){c.data.cup=.625;c.refresh();c.B.refs.band.visible=false;c.rig.glass(['work'],false,400);await Promise.all([go(c,'hammer',{},900,{lift:3}),go(c,'punch',{},900,{lift:5})]);c.B.show('mate',true);c.B.pose('mate',{...IN,y:44.5,rx:PI,ry:0,rz:0});await c.fly({at:F(IN.x,40,IN.z),yaw:16,pitch:18,dist:.62});await go(c,'mate',{...IN,y:40.1-.625,rx:PI,ry:0,rz:0},1500,{lift:0});c.tell('One joint instead of two. Filler metal will fill the thin gap all around.');await c.wait(2600)},
  why:'<p>One outside diameter deep is the old shop rule. On jobs under <b>ASHRAE 15</b>, a brazed cup on this tube is 0.22 to 0.33 in deep. Ask which code the job is under before you swage. A <b>swage</b> is brazed, so it does not come apart again. Use a flare where you may need to open it later.</p>'},

 {title:'From coil to joint',say:'<p>Last one. Nothing on this mat is new to you now.</p>',
  scene:{read:[]},view:{at:F(-9,36.4,6.2),yaw:-8,pitch:32,dist:3.3},start:c=>bench(c,{...DONE,nut:1}),
  order:{ask:'Tap the five things in the order you use them to make a flare joint.',want:['cutter','reamer','flareNut','yoke','torqueWrench'],hint:'What does the next step need?',hints:{yoke:'Something has to go on the tube before the flare is made.',swagePunch:'That makes a swage, not a flare.'},list:['cutter','reamer','flareNut','yoke','torqueWrench']},
  async play(c){for(const [n,t] of [['cutter','1. Cut'],['reamer','2. Ream'],['flareNut','3. Nut on'],['yoke','4. Flare'],['torqueWrench','5. Torque']]){c.tag(n,t);await c.wait(650)}await c.wait(1200);await c.fly({at:F(27.4,41,-4),yaw:-14,pitch:14,dist:2.4});c.tell('Then nitrogen and bubbles, every time.');await c.wait(2200)},
  why:'<p>Cut, ream, nut, flare, torque. Then test. Cap the ends any time you walk away, even for lunch.</p>'}
 ]});
})();
