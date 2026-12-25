// needs: flow circuit gear/outdoor gear/tools gear/controls gear/motors place
/* Motors and capacitors: a PSC fan motor and an ECM, cut open on a bench. The written version is in src/course/part5.html. */
(()=>{
let B=null;
const set=o=>({pose:'side',power:false,cap:true,uF:5,poles:6,hand:null,fan:false,ecm:0,lid:false,loose:false,bleeder:null,...o});
/** How the bench stands when a step opens. */
function stand(c,o={}){B.mode(o.mode||'ohms');B.home(o.meter||null,o.yaw||0,o.pitch||0);B.lead('black',o.black||null,0);B.lead('red',o.red||null,0);B.charge=o.charge||0;B.capTool().position.copy(B.capAt);for(const k in o.tags||{})c.tag(()=>B.at(k),`<b>${o.tags[k]}</b>`,{dy:-15})}
const say=(c,t,ms)=>{c.tell(t);return c.wait(ms)};
const SIDE={at:[-.72,2.93,.1],yaw:-6,pitch:15,dist:1.45},FACE={at:[.02,3.1,0],yaw:-3,pitch:7,dist:2.95},CLOSE={at:[-.72,2.93,.1],yaw:-2,pitch:4,dist:1.02};
const amp=v=>(+v).toFixed(2),num=(k,d)=>B.now[k].toFixed(d);// live numbers, quoted as the screen shows them

Rig.lesson({
 slug:'motors',title:'Motors and capacitors',
 view:{at:[.35,3,0],yaw:-6,pitch:13,dist:6},
 reads:{field:['Field speed',(c,n)=>n.field,0,'rpm',''],rpm:['Shaft speed',(c,n)=>n.rpm,0,'rpm',''],draw:['Motor amps',(c,n)=>n.amps,1,'A',''],uF:['Capacitor',(c,n)=>n.uF,1,'µF',''],run:['Run winding',(c,n)=>n.runA,2,'A',''],start:['Start winding',(c,n)=>n.startA,2,'A',''],mdc:['Meter, DC volts',()=>B.reading().text,0,'V',''],muf:['Meter, microfarads',()=>B.reading().text,0,'µF',''],mohm:['Meter, ohms',()=>B.reading().text,0,'Ω','']},
 build(c){c.sys=B=Rig.Gear.motors();c.rig.add(B.group);B.attach(c.rig);Rig.place(c.rig,'shop')},
 done:'You know why it hums, and how to prove it.',
 end:'<p>A motor that hums and will not start is missing its second push. <b>Check the capacitor first.</b> Lock out the power, let the charge out through a resistor, prove zero, then measure.</p><p>Match the microfarads. Match or beat the volts. Never push a fan to get it going.</p>',
 stops:[
 {title:'Open one up',say:'<p>This is an outdoor fan motor with a slice cut out of it. It has two windings, two bearings and three wires. Only one part inside it turns.</p>',
  scene:{set:set()},view:SIDE,start:c=>stand(c),
  pick:{ask:'Tap the part that turns.',want:['rotor','shaft'],hint:'The one you want sits in the middle, on the shaft.',hints:{stator:'That is the stator. The name tells you: it stays still.',runWinding:'That is a winding. Its wires go to the power, so it cannot turn.',startWinding:'That is a winding. Its wires go to the capacitor, so it cannot turn.',bearing:'Close. The bearing holds the part that turns.'},list:['rotor','stator','runWinding','startWinding','bearing']},
  async play(c){B.set({power:true});await say(c,'The rotor. It is steel, with bars of aluminum cast into it.',3000);c.mark('want',['runWinding','startWinding']);await say(c,'No wire goes to it. The windings around it do all the pushing.',3000);c.mark('want',[]);B.set({power:false})},
  why:'<p>The <b>stator</b> stands still and holds the windings. The <b>rotor</b> turns. Only the two bearings touch it. There is a thin gap of air all the way around, so something else has to push it.</p>'},

 {title:'Be the magnet',say:'<p>We took the front half off and turned the motor to face you. The windings make magnetic poles, north and south, around the rotor. For now, you are the power.</p>',
  scene:{set:set({pose:'face',hand:0})},view:CLOSE,start:c=>stand(c),
  turn:{ask:'Drag the poles once around. Keep an eye on the red bar.',label:'Poles',part:'poles',axis:'z',min:0,max:360,turns:1,step:5,from:0,unit:'°',digits:0,key:'hand',goal:v=>v>=355||(v>120?'Keep going, all the way around.':'')},
  async play(c){await say(c,`The poles went all the way around. The rotor got to ${Math.round(360*.9)} degrees.`,3200)},
  why:'<p>The moving poles make current in the aluminum bars, and that turns the rotor into a magnet too. So it gets pulled along. It always runs a little behind the poles. That gap is called <b>slip</b>.</p>'},

 {title:'One winding is not enough',say:'<p>Now it is on real power, slowed down 120 times. Only the <b>run winding</b> is connected. Watch what its poles do.</p>',
  scene:{set:set({pose:'face',cap:false,power:true}),read:['draw','rpm']},blank:['draw','rpm'],view:CLOSE,start:c=>stand(c),
  ask:{q:'What will the rotor do?',a:['Turn slowly','Sit there and hum','Turn backward'],c:1,why:['Look again. The poles never move around the circle. They fade and swap in the same spot.','','Nothing points it backward, either. The poles swap in the same spot.']},
  async play(c){await say(c,'North turns to south and back again, in one place. Nothing tells the rotor which way to go.',3600);await say(c,`So it hums. It also draws ${num('amps',1)} amps. Running, it draws about 1.`,3200)},
  why:'<p>One winding on house power makes poles that swell and flip. They do not travel. The rotor shakes in place, which is the <b>hum</b>. It draws more than twice its normal current, and all of that turns to heat.</p>'},

 {title:'The second push',say:'<p>The <b>start winding</b> sits between the poles of the run winding. It needs its push to come at a different time. A capacitor does that. The brown lead is waiting for one.</p>',
  scene:{set:set({pose:'face',cap:false,power:false}),read:[]},view:{at:[-.12,2.98,.12],yaw:-3,pitch:17,dist:3.4},start:c=>{stand(c);B.capTool().position.set(.84,2.504,.36);c.data.brown=c.tag(()=>new THREE.Vector3(.2,2.53,.25),'Brown lead',{dy:34})},
  place:{ask:'Drag the capacitor to where it belongs.',tool:c=>B.capTool(),spots:()=>({start:B.capAt,line:[-.158,2.61,.383],run:[-.3,2.6,-.02]}),names:{start:'Between the brown lead and L2',line:'Across L1 and L2',run:'In the white lead'},want:'start',
   hints:{line:'There it only touches the power. The start winding still gets nothing.',run:'The run winding goes straight to power. It is the brown lead that has nowhere to go.'}},
  async play(c){c.data.brown?.remove();c.scene({read:['draw','rpm']});B.capTool().position.copy(B.capAt);B.set({cap:true,power:true});await say(c,'Now two currents, one ahead of the other. The poles sweep around the circle.',3600);await say(c,`And the rotor follows them at ${c.sys.now.rpm.toLocaleString('en-US')} rpm.`,3000)},
  why:'<p>The capacitor makes the start winding’s current come <b>earlier</b> than the run winding’s. Two pushes at two times move the poles around the circle. It stays in the whole time the motor runs, so this is a <b>permanent split capacitor</b> motor, or PSC. The part is a <b>run capacitor</b>.</p>'},

 {title:'Make it round',say:'<p>The screen shows the current in each winding. The green shape is the push on the rotor, once around. A flat shape is a push that comes and goes. A round one is steady.</p>',
  scene:{set:set({pose:'face',power:true,uF:2}),read:['uF','run','start','rpm']},view:FACE,start:c=>stand(c),
  slide:{ask:'Change the capacitor until the push is round.',label:'Capacitor',min:2,max:10,step:.5,from:2,unit:'µF',digits:1,key:'uF',best:5,goal:(v,n)=>v>=4.5&&v<=5.5||(v<4.5?'Still flat. The start winding is not doing its share.':`Too much. The start winding now carries ${amp(n.startA)} amps, and it is the thinner wire.`)},
  async play(c){B.set({uF:5});await say(c,`At 5 microfarads the two windings push almost the same: ${num('runA',2)} and ${num('startA',2)} amps.`,3400)},
  why:'<p>At <b>5 microfarads</b> the two windings push equally hard, so the push is steady all the way around. Too small and the motor is weak and runs hot. Too big and the start winding carries more than it should. That is why you match the microfarads.</p>'},

 {title:'Count the poles',say:'<p>The plate on this motor says 1,075 rpm. The speed of the poles comes from two things: 60 hertz power, and how many poles there are.</p>',
  scene:{set:set({pose:'face',power:true,poles:2}),read:['field']},view:CLOSE,start:c=>stand(c),
  slide:{ask:'Pick the number of poles that fits 1,075 rpm.',label:'Poles',min:2,max:8,step:2,from:2,digits:0,key:'poles',best:6,goal:v=>v===6||{2:'3,600 rpm. This rotor would never be that far behind.',4:'1,800 rpm. Closer, but still much too fast.',8:'900 rpm. A rotor cannot outrun its own poles.'}[v]},
  async play(c){B.set({poles:6});await say(c,'120 × 60 hertz ÷ 6 poles = 1,200 rpm.',2800);c.scene({read:['field','rpm']});await say(c,'The rotor slips a little behind that, to about 1,075.',3000)},
  why:'<p><b>Speed of the field = 120 × hertz ÷ poles.</b> Two poles give 3,600, four give 1,800 and six give 1,200. The plate shows the real speed, which is a bit less. So 1,075 is a six-pole motor.</p>'},

 {title:'Read the plate',say:'<p>Power off. Roll the motor over and there is the nameplate. You need a new capacitor for it.</p>',
  scene:{set:set({pose:'plate'}),read:[]},view:{at:[-.68,2.98,.12],yaw:-4,pitch:9,dist:1.05},start:c=>stand(c),
  pick:{ask:'Tap the line that tells you which one to buy.',want:'npCap',hint:'Look for microfarads.',hints:{npHp:'That is how much work it can do. You match it when you buy a motor.',npRpm:'That is its speed at full load. You match it when you buy a motor.',npVolts:'That is the power it runs on. The capacitor has its own voltage rating.',npAmps:'That is what it draws at full load. Compare your clamp to it.',npHz:'That is the kind of power it needs: 60 hertz, single phase.',npIns:'That is how much heat its windings can take.',npProt:'That is a switch inside that opens if the motor gets too hot, and closes when it cools.'},list:['npHp','npRpm','npVolts','npAmps','npCap']},
  async play(c){await say(c,'5 microfarads. Match that number.',2400);await say(c,'370 volts. Match that or go higher. A 440 volt one fits this job. A 250 volt one does not.',3800)},
  why:'<p>That line gives both numbers you need: <b>5 microfarads, 370 volts</b>. For a whole new motor, also match the horsepower, rpm, volts and shaft. The <b>amps</b> are for your clamp. If a running motor draws more than that, find out why.</p>'},

 {title:'Let it fade',say:'<p>The motor is back together with a small fan on it. Heat and age wear a capacitor out. Take this one down a little at a time and watch.</p>',
  scene:{set:set({power:true,fan:true}),read:['uF','rpm','draw']},view:{at:[-.36,3.02,-.05],yaw:-4,pitch:9,dist:3},start:c=>stand(c),
  slide:{ask:'Let the capacitor fade until the motor cannot start.',label:'Capacitor',min:.5,max:5,step:.5,from:5,unit:'µF',digits:1,key:'uF',best:1,goal:(v,n)=>n.state==='locked'||(v<=3.5?`It still runs, but it is down to ${n.rpm.toLocaleString('en-US')} rpm and draws ${n.amps.toFixed(1)} amps.`:'It runs fine so far.')},
  async play(c){if(B.now.state!=='locked')B.set({uF:1});await say(c,`It hums and sits there, drawing ${num('amps',1)} amps.`,2900);await say(c,'It gets hot until the protector inside opens. Then it cools, closes and tries again, with no warning.',3900);await say(c,'Lock out the power and prove it dead before you reach in.',3000)},
  why:'<p>With less capacitor, the start winding gets less current and the push goes flat. The motor turns slow, hot and hard to start. Then one day it only hums. A push by hand may start it, but <b>do not do that</b>. The blade can catch you, and the capacitor is still bad. It can also start by itself, so lock out the power before you reach in.</p>'},

 {title:'Take the charge out',say:'<p>Power is locked out and tested. Rated gloves and safety glasses on. This capacitor still holds 318 volts, and its wires are still on it. Nobody touches it yet.</p>',
  scene:{set:set(),read:['mdc']},view:{at:[.52,2.86,.42],yaw:4,pitch:20,dist:2.15},start:c=>stand(c,{mode:'dc',meter:[-.4,34.2,6.6],yaw:14,pitch:12,black:'KC',red:'KH',charge:318}),
  pick:{ask:'Tap what you would put across its terminals.',want:'bleeder',hint:'The charge has to come out slowly.',hints:{screwdriver:'That is a dead short. It can throw sparks and burn the terminals, the capacitor and you.',meter:'The meter shows you the charge. It is not made to drain it.',runCap:'That is the capacitor. What do you put across it?'},list:['bleeder','screwdriver','meter']},
  async play(c){c.tell('Hold the resistor by its insulated leads. It lets the charge out in a few seconds.');B.set({bleeder:'KH'});await B.bleed('KH',4200);await say(c,'0.0 volts. Now do the fan side the same way.',2200);B.set({bleeder:'KF'});await c.wait(1500);await B.lead('red','KF');await say(c,'Both sides are drained, and the meter says so.',2100);B.set({bleeder:null,cap:false});await say(c,'Now the wires can come off.',2000)},
  why:'<p>The resistor lets the charge out slowly, with no spark. Do each side of the can. Then prove zero volts with a meter you trust. Only then do you touch the terminals or take the wires off. Use a <b>resistor made for the job</b>, never a screwdriver.</p>'},

 {title:'Measure what is left',say:'<p>The meter is set to microfarads and black is on <b>C</b>, the terminal both sides share. The label says 45 + 5 µF, plus or minus 6 percent.</p>',
  scene:{set:set({cap:false,uF:1.4}),read:['muf']},view:{at:[.3,2.95,.35],yaw:-4,pitch:24,dist:1.7},start:c=>stand(c,{mode:'uF',meter:[-1.1,34.2,6],yaw:14,pitch:14,black:'KC',tags:{KH:'HERM',KF:'FAN'}}),
  place:{ask:'Drag red to check the side that runs the fan.',tool:c=>B.grab('red',[8.4,33.2,6]),turn:(k,t)=>t.userData.touch(k),move:t=>t.userData.pull(),spots:()=>({KF:B.at('KF'),KH:B.at('KH')}),names:{KF:'FAN',KH:'HERM'},want:'KF',
   hints:{get KH(){return'44.1. That is the compressor side, and it is good. Anything from 42.3 to 47.7 passes.'}}},
  async play(c){await say(c,'1.4 microfarads. The label says 5, so it should read 4.7 to 5.3.',3200);await say(c,'That is why the fan only hums.',2200)},
  why:'<p>The fan side reads 1.4, far below the 4.7 it needs. Both sides share one can, so the <b>whole can</b> gets replaced. Match both numbers, 45 and 5. Match or beat the 440 volts on the label. Then find out if heat is wearing them out.</p>'},

 {title:'Name the leads',say:'<p>Now the windings. The motor’s three leads are off and spread out on a test strip. The meter is on ohms and black is on the <b>brown</b> lead.</p>',
  scene:{set:set({cap:false,loose:true}),read:['mohm']},view:{at:[-.44,2.86,.36],yaw:-6,pitch:20,dist:2.4},start:c=>stand(c,{mode:'ohms',meter:[1.5,34.2,4.4],yaw:-14,pitch:12,black:'BN'}),
  place:{ask:'Drag red to find the pair with the biggest reading.',tool:c=>B.grab('red',[-7.6,35.4,8.6]),turn:(k,t)=>t.userData.touch(k),move:t=>t.userData.pull(),spots:()=>({WH:B.at('WH'),BK:B.at('BK'),SH:B.at('SH')}),names:{WH:'White lead',BK:'Black lead',SH:'Bare metal on the motor'},want:'WH',
   hints:{BK:'89.5 ohms. That is one winding. Is there a pair that reads more?',SH:'OL means no path to the metal. That is what you want. Millions of ohms would be fine too. A low reading, under about 1,000 ohms for each volt, would mean the motor is grounded.'}},
  async play(c){await say(c,'122.1 ohms. That is both windings in a row, so the lead left over is common: black.',3700);await B.lead('black','BK');await say(c,'Black to white: 32.6. The run winding is heavier wire.',2700);await B.lead('red','BN');await say(c,'Black to brown: 89.5. The start winding. 32.6 + 89.5 = 122.1.',3300)},
  why:'<p>White to brown goes through <b>both</b> windings in a row, so it reads the most. The lead left out is <b>common</b>. From common, the smaller reading is <b>run</b> and the larger is <b>start</b>. The two add up to the big one.</p><p>It works on a compressor too, but only for trained people. Those terminals hold back pressure, and a damaged one can blow out.</p>'},

 {title:'A motor with a brain',say:'<p>This is an <b>ECM</b>. It has three sets of coils and a rotor made of magnets. Yet it plugs into plain single-phase power, with no run capacitor.</p>',
  scene:{set:set({ecm:.35}),read:[]},view:{at:[1.74,2.9,.12],yaw:4,pitch:15,dist:1.75},start:c=>stand(c),
  pick:{ask:'Tap the part that decides how fast it turns.',want:['module','moduleLid','brain','switches','dcCaps'],hint:'The one you want is on the end closest to you.',hints:{magnets:'Those are permanent magnets. They follow. They do not decide.',phases:'Those are the coils. Something has to switch them on in turn.',powerPlug:'That brings in the power.',controlPlug:'Close. That carries the request. What acts on it?',ecmShell:'That is the motor half. Look at the other end.'},list:['magnets','phases','moduleLid','ecmStator']},
  async play(c){B.set({ecm:0});await say(c,'Lock out the power and prove it dead. Wait 5 minutes before the cover comes off.',3600);B.set({lid:true});await say(c,'The control module. It turns house power into DC, then feeds the three sets of coils in turn.',3700);B.set({ecm:1});await say(c,'Switch them faster and the magnets follow faster.',2700)},
  why:'<p>The module switches the coils, so it sets the speed. It can speed up to hold the airflow as a filter loads. A PSC motor cannot. The module keeps a charge, so <b>lock out the power, wait 5 minutes</b>, then open it. Never pull its power plug with the power on.</p>'}
 ]});
})();
