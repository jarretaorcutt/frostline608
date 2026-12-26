// needs: flow circuit gear/outdoor gear/tools gear/controls
/* Electricity and 24 volt controls, on one no-cooling call. Every meter reading comes from rig/circuit.js. The written version is in src/course/part3.html. */
(()=>{
let B=null;// the control compartment
/** How the job stands at a step. Every step says all of it, so a student can jump to any one. */
const set=o=>({breaker:true,disconnect:true,call:true,water:.82,open:[],shut:[],dampers:null,...o});
function stand(c,o={}){const b=c.sys;b.lock(!!o.lock);b.mode(o.mode||'volts');b.clamp(o.clamp||null,0);b.home(o.meter||null,o.yaw||0,o.pitch||0);b.lead('black',o.black||null,0);b.lead('red',o.red||null,0);b.only(o.only||null)}
/** A step where the student carries a probe. The meter reads while they hold it near a terminal. */
const carry=(who,rest,o)=>({tool:c=>c.sys.grab(who,rest),turn:(k,t)=>t.userData.touch(k),move:t=>t.userData.pull(),...o,spots:c=>Object.fromEntries(o.spots.map(t=>[t,c.sys.at(t)]))});
const now=()=>B.reading().text,LOW=['w5','w6','w7','w8','w10','w11','w12','w13','w14','w15'];
/** Hints that quote what the meter is showing at that moment. */
const live=o=>{const r={};for(const k in o)Object.defineProperty(r,k,{enumerable:true,get:()=>typeof o[k]==='function'?o[k]():o[k]});return r};
/** Touch two points, wait for the probes to land, and say what it means. */
async function touch(c,red,black,text,ms=2600){await Promise.all([c.sys.lead('red',red),c.sys.lead('black',black)]);await c.wait(120);if(text)c.tell(text);await c.wait(ms)}

Rig.lesson({
 slug:'electricity',title:'Electricity and 24 volt controls',
 view:{at:[-.38,1.42,0],yaw:-15,pitch:9,dist:8.2},
 reads:{volts:['Meter, AC volts',()=>now(),0,'V',''],ohms:['Meter, ohms',()=>now(),0,'Ω',''],clamp:['Clamp meter',()=>B.clamped?B.s.say('amps',B.clamped).text:'0.0',0,'amps',''],
  xv:['Transformer',()=>B.s.volts('R','C'),1,'volts','low'],xa:['Flow',()=>B.s.amps('w5'),2,'amps','low'],xva:['Volts × amps',()=>B.s.volts('R','C')*B.s.amps('w5'),0,'VA','high']},
 build(c){c.sys=B=Rig.Gear.controls();c.rig.add(B.group);B.attach(c.rig);B.set(set(),0)},
 done:'You found where the voltage stopped.',
 end:'<p><b>Volts</b> push across two points. <b>Amps</b> flow through a wire. <b>Ohms</b> hold it back, and you measure them with the power off.</p><p>Leave one lead on C and hop the other along the path. The fault sits between the last good reading and the first dead one. Then ask why it opened.</p>',
 stops:[
 {title:'Nothing is running',say:'<p>It is hot, the thermostat is calling, and nothing outside has started. Before the panel comes off a unit like this, the power has to go. We drew it without the panel so you can see inside.</p>',
  scene:{set:set()},start:c=>stand(c),
  pick:{ask:'First, tap the part that cuts the 240 volts right here.',want:['pullout','disconnect'],hint:'Look for the box the power comes in through.',hints:{thermostat:'That only switches 24 volts. The 240 would still be there.',contactor:'Even when it is open, its top screws stay live.',transformer:'It makes the 24 volts. The 240 feeds it.'},list:['pullout','thermostat','contactor','transformer']},
  async play(c){await c.fly({at:[-1.1,2.12,.3],yaw:-20,pitch:8,dist:3.7});c.sys.set({disconnect:false});c.tell('Pull it straight out. Both legs open at once.');await c.wait(2600);c.sys.lock(true);c.tell('Lock it and tag it. You keep the key.');await c.wait(2600)},
  why:'<p>That box is the last place the 240 volts passes before this unit. Pull it, lock it, and nobody can turn it back on while your hands are inside. Its top lugs are <b>still live</b>, fed from the breaker in the house. And pulled is not proven. You still have to test.</p>'},

 {title:'Test the tester',say:'<p>This is live work, only for people trained for it. Rated gloves and safety glasses on. Look for CAT III, 600 V or better, on the meter and the leads. A broken meter reads zero on everything. Trust that zero and it can kill you. The black probe is already in the long slot of this outlet.</p>',
  scene:{set:set({disconnect:false}),read:['volts']},view:{at:[-1.12,1.5,.2],yaw:-10,pitch:7,dist:4.9},start:c=>stand(c,{lock:true,black:'VN',meter:[-17.3,7.6,8],yaw:-8}),
  place:carry('red',[-15,13.5,9],{ask:'Drag the red probe to something you know is live.',spots:['VH','L1','R'],names:{VH:'Outlet, short slot',L1:'Contactor L1',R:'R on the strip'},want:'VH',hints:{L1:'Zero. Is the wire dead, or is the meter dead? You cannot tell yet.',R:'That 24 volts comes from the power you just pulled. Use something you know is live.'}}),
  async play(c){c.tell('120 volts. The meter works.');await c.fly({at:[-1.72,1,.35],yaw:-6,pitch:6,dist:2.3});await c.wait(2400)},
  why:'<p>This outlet does not depend on the power you just pulled. The meter read 120 on it, so <b>now a zero will mean something</b>. Set the dial to AC volts and look over the leads for cracks before you touch anything with them.</p>'},

 {title:'Zero. Is that enough?',say:'<p>Two hot legs feed this unit. You test from L1 to L2 and read 0.0. Your helper reaches for a wire. Stop them. What if only one leg opened? Gloves and glasses stay on until zero is proven.</p>',
  scene:{set:set({disconnect:false}),read:['volts']},view:{at:[.05,1.32,.1],yaw:9,pitch:7,dist:4},start:c=>stand(c,{lock:true,black:'L1',red:'L2',meter:[-6.6,9.2,1.4]}),
  place:carry('red',null,{ask:'Drag the red probe to the spot that would catch one live leg.',spots:['GND','C','T1'],names:{GND:'Ground lug',C:'C on the strip',T1:'Contactor T1'},want:'GND',hints:{C:'On this unit C is not tied to earth, so it cannot show you a live leg.',T1:'That screw is past an open contact. It reads zero either way.'}}),
  async play(c){const b=c.sys;b.lead('red','L2',300);b.set({shut:['d1']});c.tell('Say one blade stuck. L1 is live, and leg to leg still reads zero.');await c.wait(3800);await touch(c,'GND','L1','Leg to ground gives it away: 120 volts.',3000);b.set({shut:[]});c.tell('Yours opened clean. L1 to ground, zero.');await c.wait(2200);await touch(c,'GND','L2','L2 to ground, zero.',1800);b.home([-17.3,7.6,8],-8);c.tell('Then prove the meter once more.');await Promise.all([c.fly({at:[-1.72,1,.35],yaw:-6,pitch:6,dist:2.6}),b.lead('red','VH'),b.lead('black','VN')]);await c.wait(1900)},
  why:'<p>With one leg still live, leg to leg reads zero, but that leg to ground reads <b>120</b>. So test leg to leg, then each leg to ground, then the meter again. Live, dead, live. Then a trained person drains the capacitor through a resistor before anyone touches its wires.</p>'},

 {title:'Power off: ohms',say:'<p><b>Ohms</b> tell you how hard it is for current to get through. The meter pushes with its own small battery, so the power must be off. Black is on one end of the contactor coil.</p>',
  scene:{set:set({disconnect:false}),read:['ohms']},view:{at:[-.12,1.8,.12],yaw:-6,pitch:7,dist:2.35},start:c=>stand(c,{lock:true,mode:'ohms',black:'A2',meter:[5.2,17.6,3.6],yaw:4}),
  place:carry('red',[2.6,17.4,5],{ask:'Drag the red probe to the other end of the coil.',spots:['A1','L1','R'],names:{A1:'Contactor coil, A1',L1:'Contactor L1',R:'R on the strip'},want:'A1',hints:live({L1:()=>`${now()}. That means no path. The 240 volt screws never touch the coil.`,R:()=>`${now()} ohms. You just measured the transformer winding. Look for the tab across from black.`})}),
  async play(c){c.tell('11.0 ohms. The coil wire is whole.');await c.wait(2700);await touch(c,'XR','R','Two ends of one wire: 0.0. Nothing in the way.');await touch(c,'T1','L1','Across an open contact: OL. No path at all.');await touch(c,'A1','A2','Back on the coil: 11.0. Right in between.',1600)},
  why:'<p>A coil is one long wire, so a good one reads in between. Near 0 would be a closed path, and <b>OL</b> an open one. This contactor’s maker lists 11 ohms, and that is what you got. On a real job, take one wire off the coil first, so you read only the coil. Never use ohms on a live circuit.</p>'},

 {title:'Volts: the push',say:'<p>The coil is good. To hunt for missing voltage, the power has to be on. That is live work, only for people trained for it, with a supervisor or a second trained person there. Rated gloves and safety glasses on. <b>Volts</b> are the push between two points, so it always takes two probes.</p>',
  scene:{set:set(),read:['volts']},view:{at:[-.02,1.44,.1],yaw:8,pitch:8,dist:3.3},start:c=>stand(c,{black:'L1',meter:[-6.6,9.2,1.4],yaw:4}),
  place:carry('red',[-1.6,15.6,6],{ask:'Black is on L1. Drag red to where the meter reads the full 240.',spots:['L2','XP1','GND'],names:{L2:'Contactor L2',XP1:'Transformer, black lead',GND:'Ground lug'},want:'L2',hints:live({XP1:()=>`${now()}, and it is live! Both probes are on wire number 3. Same wire, no difference, no reading.`,GND:()=>`${now()}. One leg to ground is only half.`})}),
  async play(c){c.tell('240 volts across L1 and L2.');await c.wait(2500);await touch(c,'T2','T1','Below the contactor, nothing. It has not pulled in.',2900)},
  why:'<p>There is 240 on top and none below. Line power is fine, and the contactor is not closing. So the next question is about its coil: is 24 volts getting there?</p>'},

 {title:'How much can it carry?',say:'<p>The transformer turns 240 volts into 24 for the controls. Its label says <b>40 VA</b>. VA is volts times amps. Say this unit fed six zone dampers too, at 8 VA each.</p>',
  scene:{set:set({dampers:0}),read:['xv','xa','xva']},view:{at:[-.2,2.06,.1],yaw:9,pitch:6,dist:2.05},start:c=>stand(c,{only:['w3','w4','w5','w6','w7','w10']}),
  slide:{ask:'Turn on as many dampers as it can carry.',label:'Dampers on',min:0,max:6,step:1,from:0,unit:'',key:'dampers',best:4,goal:n=>n===4||(n<4?'There is room for another. Watch volts × amps climb toward 40.':'Past 40 VA. The volts sag and the transformer gets hot. Turn one off.')},
  async play(c){const b=c.sys;b.set({dampers:4});c.tell(`Four of them: ${b.s.volts('R','C').toFixed(1)} volts × ${b.s.amps('w5').toFixed(2)} amps = 37 VA. A fifth would put it over.`);await c.wait(3800);b.set({dampers:5});await c.wait(900);b.set({dampers:6});c.tell('Turn them all on and the volts sag. Contactors chatter and the transformer cooks.');await c.wait(3800);b.set({dampers:4});c.tell('Back to four, and it holds.');await c.wait(1500)},
  why:'<p><b>40 VA ÷ 24 V = 1.67 amps.</b> That is all it has. Add up every device that can run at once. If the total is over the label, fit a bigger transformer. Our unit has no dampers, so its load is small. It is not our problem.</p>'},

 {title:'Where does it stop?',say:'<p>A call for cooling leaves R, runs through one switch after another, and ends at the contactor coil. Leave black on C. Hop red along the path and watch the meter.</p>',
  scene:{set:set(),read:['volts']},view:{at:[-.42,1.36,.12],yaw:-7,pitch:6,dist:3.05},start:c=>stand(c,{black:'C',meter:[6.9,9.6,4],yaw:6,only:LOW}),
  place:carry('red',[-2.6,16.4,5],{ask:'Let go of red at the first dead point.',spots:['R','Y','F1','F2','H1','H2','P1','P2','A1'],names:{R:'R on the strip',Y:'Y on the strip',F1:'Float switch, in',F2:'Float switch, out',H1:'High-pressure switch, in',H2:'High-pressure switch, out',P1:'Low-pressure switch, in',P2:'Low-pressure switch, out',A1:'Contactor coil, A1'},want:'F2',
   hints:live({...Object.fromEntries(['R','Y','F1'].map(k=>[k,()=>`${now()} volts. Still good here. Keep going toward the coil.`])),H1:()=>`${now()}, but this is wire 12, and wire 12 starts at another switch. Step back.`,...Object.fromEntries(['H2','P1','P2','A1'].map(k=>[k,()=>`${now()}. Dead, but is it the first dead point? Step back toward R.`]))})}),
  async play(c){await touch(c,'F1','C','26 volts going in.',2100);await touch(c,'F2','C','Nothing coming out.',2300);c.mark('bad',['floatSwitch']);await c.fly({at:[-.94,.86,.28],yaw:-10,pitch:7,dist:1.5});await c.wait(1300);c.mark('bad',[])},
  why:'<p>The break is between the <b>last good point</b> and the <b>first dead one</b>. That puts it right at the float switch. You found it without taking anything apart.</p>'},

 {title:'Across the open switch',say:'<p>Check it one more way. Take black off C. Put one probe on each side of the float switch. The probes are there now, and the meter is still off.</p>',
  scene:{set:set(),read:['volts']},view:{at:[-.88,.92,.2],yaw:2,pitch:6,dist:1.9},start:c=>stand(c,{mode:'off',red:'F1',black:'F2',meter:[-6.4,9.2,4.4],yaw:4}),blank:['volts'],
  ask:{q:'What will the meter read across the open switch?',a:['0 volts','About 24 volts','OL'],c:1,why:['Zero is what a closed switch shows. Both of its sides are the same point.','','OL belongs to ohms, with the power off. This circuit is live.']},
  async play(c){c.sys.mode('volts');await touch(c,'F1','F2','All 24 volts, nearly 26 here, sit across the open switch.',3300);await c.fly({at:[-.5,1.72,.12],yaw:-6,pitch:7,dist:1.9});c.sys.home([-1.4,18,3.6]);await touch(c,'R','Y',null,100);c.tell(`R to Y goes through the closed thermostat: ${now()}. Almost nothing.`);await c.wait(3300)},
  why:'<p>Open switch: the push is stacked up on one side and there is none on the other, so the meter sees it all. Closed switch: one point, no difference, so it reads <b>close to 0</b>.</p>'},

 {title:'Why did it open?',say:'<p>You could clip a jumper across this switch and the unit would start. Do not. A safety switch that opens is telling you something. Find out what.</p>',
  scene:{set:set(),read:[]},view:{at:[-1.06,.74,.2],yaw:-10,pitch:13,dist:1.8},start:c=>stand(c,{}),
  pick:{ask:'Tap what made the float switch open.',want:'drainPan',hint:'What is lifting the float?',hints:{floatSwitch:'The switch did its job. Look under it.',evaporator:'The coil makes the water. Where did the water end up?'},list:['drainPan','evaporator','hps','groundLug']},
  async play(c){c.tell('The drain is plugged and the pan is full. The water lifted the float.');await c.wait(3200);c.tell('This unit can start by itself when the float drops. Lock out the power and prove it dead.');await c.fly({at:[-1.1,2.12,.3],yaw:-20,pitch:8,dist:3.7});c.sys.set({disconnect:false});await c.wait(1500);c.sys.lock(true);await c.wait(2400);await c.fly({at:[-1.06,.74,.2],yaw:-10,pitch:13,dist:1.8});c.tell('Now clear the drain. The float drops and the switch closes.');await c.go(2600,t=>c.sys.set({water:Math.round(41*(1-t))/50}),'line');await c.wait(1700);c.tell('Hands out, lock off, power back on.');await c.fly({at:[.1,1.75,0],yaw:-8,pitch:8,dist:4.6});c.sys.lock(false);c.sys.set({disconnect:true});await c.wait(2200);c.tell('24 volts reaches the coil. The contactor pulls in.');await c.wait(3000)},
  why:'<p>The full pan floated the switch open. It did its job and saved a ceiling. Lock out the power before you clear the drain. The unit can start by itself when the float drops. Flush the drain and see it run dry before you leave. <b>Never jump out a safety switch to make a unit run.</b></p>'},

 {title:'Amps: the flow',say:'<p>It runs, so this is live work, only for people trained for it, with a supervisor there. Gloves and glasses stay on. Volts push <b>across</b>. Amps flow <b>through</b>. A clamp meter reads the flow from outside the wire, so nothing comes apart.</p>',
  scene:{set:set({water:0}),read:['clamp']},view:{at:[-.12,1.55,.1],yaw:-9,pitch:8,dist:3},start:c=>stand(c,{}),
  place:{tool:c=>c.sys.grabClamp([-10.4,17.4,6.5]),turn:(k,t)=>t.userData.touch(k),ask:'Drag the clamp to where it reads the compressor’s amps.',spots:c=>({w16:c.sys.gripAt('w16'),'w1,w2':c.sys.gripAt(['w1','w2']),w11:c.sys.gripAt('w11')}),names:{w16:'One compressor wire','w1,w2':'Both line wires together',w11:'Yellow control wire'},want:'w16',
   hints:{'w1,w2':'0.0, on a running unit! What goes out on one leg comes back on the other, and they cancel. Clamp one wire.',w11:'Only about a third of an amp. That is the contactor coil. The compressor is on the thick wires.'}},
  async play(c){c.tell('11.6 amps through the compressor.');await c.wait(2700);await c.sys.clamp('w20');c.tell('1.0 amp through the fan motor.');await c.wait(2500);await c.sys.clamp('w1');c.tell('12.7 on the line. That one wire feeds them both.');await c.wait(2700);await c.sys.clamp('w16');c.tell('Back on the compressor: 11.6.');await c.wait(1500)},
  why:'<p>Current goes out on one leg and back on the other, so two wires in the jaws cancel. <b>One wire, never two.</b> Now compare. This compressor is rated 16.7 amps and the fan 1.1, so 11.6 and 1.0 look healthy.</p>'},

 {title:'Side by side, or in a line',say:'<p>The compressor and fan each connect to both T1 and T2. That is <b>parallel</b>: each gets its own path. The float and pressure switches are in <b>series</b>: one path through all of them.</p>',
  scene:{set:set({water:0}),read:['volts']},view:{at:[.42,1.5,-.05],yaw:13,pitch:9,dist:4.6},start:c=>stand(c,{red:'T2',black:'T1',meter:[-6.6,9.2,1.4]}),
  ask:{q:'A wire to the fan motor breaks. What does the compressor do?',a:['It stops too','It keeps running','It runs at half speed'],c:1,why:['That is how a series circuit acts. Does the compressor’s current go through the fan?','','It still has the full 240 volts across it.']},
  async play(c){c.sys.set({open:['w20']});c.tell('The fan coasts to a stop. The compressor still has its 240 volts.');await c.wait(4300);c.sys.set({open:['w20','hps']});c.tell('No fan, so head pressure climbs. The high-pressure switch opens and it all stops.');await c.wait(4600);c.sys.set({open:[]});await c.wait(900)},
  why:'<p>In parallel, one load can quit and the other carries on. In series, one open switch stops everything after it. That is why safety switches are wired in series.</p>'},

 {title:'The whole call',say:'<p>The house has cooled and the unit is resting. Now it warms up again.</p>',
  scene:{set:set({water:0,call:false}),read:[]},view:{at:[-.42,1.5,0],yaw:-13,pitch:8,dist:6.6},start:c=>stand(c,{}),
  order:{ask:'Tap the path of the 24 volt call, from the wall to the coil.',want:['thermostat','floatSwitch','hps','lps','coilK'],hint:'Follow the yellow wires.',list:['thermostat','floatSwitch','hps','lps','coilK','transformer','disconnect']},
  async play(c){c.sys.set({call:true});c.tell('The thermostat closes. 24 volts runs through every switch.');await c.wait(2400);await c.fly({at:[.02,1.84,.12],yaw:16,pitch:12,dist:1.7});c.tell('The coil pulls the plunger in, and copper meets copper.');c.sys.set({call:false});await c.wait(1300);c.sys.set({call:true});await c.wait(2600);await c.fly({at:[-.2,1.5,0],yaw:-12,pitch:9,dist:7});c.tell('240 volts reaches the compressor and the fan.');await c.wait(2400)},
  why:'<p>The call has to pass the thermostat and all three switches before it reaches the coil. Then a few watts at 24 volts switches thousands of watts at 240. When a unit will not start, find where the voltage stops. Then ask why.</p>'}
 ]});
})();
