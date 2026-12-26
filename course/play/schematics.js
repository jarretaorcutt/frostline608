// needs: flow circuit gear/outdoor gear/tools gear/controls gear/ladder
/* Reading a schematic: a ladder diagram on a board, wired to the real unit under it. The written version is in src/course/part3.html. */
(()=>{
let B=null,L=null;// the unit and its drawing
const set=o=>({breaker:true,disconnect:true,call:false,water:0,head:350,suction:130,open:[],shut:[],...o});
/** How things stand when a step opens. */
function stand(c,o={}){B.clamp(null,0);B.mode('volts');B.home(o.meter||null,o.yaw||0);B.lead('black',o.black||null,0);B.lead('red',o.red||null,0);L.leaveOff(!!o.missing);L.rest(o.rest);c.data.tool.visible=!!o.missing;c.data.tool.position.copy(c.data.rest);L.link(o.link??null,o.only||{});for(const w of o.nums||[]){const q=B.noteAt(w);c.tag(()=>q.at,`<b>${L.net(w)}</b>`,{dx:q.dx,dy:q.dy})}}
const say=(c,t,ms)=>{c.tell(t);return c.wait(ms)};
/** Move red to a terminal and light the matching line on the board. */
async function hop(c,t,text,ms=2000){await B.lead('red',t);L.link(t);c.tell(`${text}: ${B.reading().text} volts`);await c.wait(ms)}

Rig.lesson({
 slug:'schematics',title:'Reading a schematic',
 view:{at:[-.4,2.86,-.3],yaw:-9,pitch:5,dist:12},
 reads:{volts:['Meter, AC volts',()=>B.reading().text,0,'V','']},
 build(c){
  c.sys=B=Rig.Gear.controls({lid:false});c.rig.add(B.group);B.attach(c.rig);L=c.data.L=Rig.Gear.ladder(B);c.rig.add(L.group);L.attach(c.rig);
  c.data.tool=L.floatTool();c.data.rest=L.spot('float').clone().add(new THREE.Vector3(-1.72,-.28,.35));c.data.tool.visible=false;c.rig.add(c.data.tool);B.set(set(),0);
  // Any time no question is waiting, touching a line lights the same wire on the other side, and a symbol outlines its part.
  const free=()=>{const t=Rig.current?.api?.task;return!t||t.solved},other=n=>{const k=L.net(n);if(k)L.link(k);else{const t=L.twin(n);if(t){c.rig.mark('good',[t]);setTimeout(()=>c.rig.mark('good',[]),2200)}}};
  c.rig.on('pick',n=>{if(n&&free()&&!c.busy)other(n)});c.rig.on('hover',n=>{if(!free()||c.busy)return;const k=n&&/^[nw]\d/.test(n)?L.net(n):null;if(k){L.link(k);c.data.over=true}else if(c.data.over){L.link(null);c.data.over=false}})},
 done:'You can read the drawing and find the part.',
 end:'<p>A unit shows you <b>where</b> things are. A ladder diagram shows you <b>what has to happen</b>. Say the order first, find the step that did not happen, and put your meter on that rung.</p><p>Now touch any line on the board. The same wire lights up on the unit. It works the other way too.</p>',
 stops:[
 {title:'Two pictures of one unit',say:'<p>That board is a <b>ladder diagram</b> of the unit below it. The unit shows where things are. The drawing shows what has to happen. Both carry the same wire numbers. Line 12 is lit on the board.</p>',
  scene:{set:set({breaker:false})},view:{part:['board','cabinet'],yaw:-10,pitch:4,fill:1.28},start:c=>stand(c,{link:12,only:{unit:false},nums:['w11','w12','w14','w16']}),
  pick:{ask:'Tap wire number 12 on the unit.',want:'w12',hint:'Look for the tag that says 12.',hints:{n12:'That is the line on the board. Now find the real wire below.'},list:['w11','w12','w14','w16']},
  async play(c){L.link(12);await say(c,'The same wire, twice. On paper it is a short line between two switches.',2900);await c.fly({at:[-.62,1.02,.2],yaw:-8,pitch:6,dist:2.6});await say(c,'On the unit it leaves the float switch and runs to the high-pressure switch.',3000)},
  why:'<p>The drawing does not care how far apart parts are or where a wire runs. It only shows what is joined to what. The number is how you get from one picture to the other.</p>'},

 {title:'Now go the other way',say:'<p>Three wires are lit on the unit. They are three different colors, and they all carry the same number.</p>',
  scene:{set:set({breaker:false})},view:{part:['board','cabinet'],yaw:9,pitch:5,fill:1.28},start:c=>stand(c,{link:6,only:{board:false},nums:['w17','w18','w21']}),
  pick:{ask:'Find their line on the board and tap it.',want:'n6',hint:'Match the number.',hints:{n5:'Close. That is 5, on the other side of the motors.',w17:'That is one of the wires. Look up, on the board.',w18:'That is one of the wires. Look up, on the board.',w21:'That is one of the wires. Look up, on the board.'},list:['n5','n6','n7','n14']},
  async play(c){L.link(6);await say(c,'Three wires on the unit. One line on paper.',2600);await c.fly({at:[.35,1.6,.1],yaw:10,pitch:7,dist:3.2});await say(c,'Red, purple and white all meet at T2, so they are one point.',3000)},
  why:'<p>Points joined by plain wire count as <b>one line</b>, no matter how many wires it takes. Your meter reads the same anywhere on it. So trust the number, not the color.</p>'},

 {title:'Finish the drawing',say:'<p>A float switch was added after this diagram was printed. Look at how it is wired on the unit: number 11 goes in and number 12 comes out.</p>',
  scene:{set:set({breaker:false})},view:{part:['board','cabinet'],yaw:-14,pitch:4,fill:1.28},start:c=>stand(c,{missing:true,nums:['w11','w12','w13','w14']}),
  place:{ask:'Drag the missing symbol to where it belongs on the board.',tool:c=>c.data.tool,spots:()=>({float:L.spot('float'),around:L.spot('around'),coil:L.spot('coil'),fan:L.spot('fan')}),names:{float:'Between Y and HPS',around:'Around the HPS',coil:'Between LPS and CC',fan:'In the fan’s line'},want:'float',
   hints:{around:'Side by side, the current would have another way around. The float switch could open and the unit would keep running.',coil:'It would still protect the unit there. But this one has 11 going in, so look nearer to Y.',fan:'That is a 240 volt line. The fan would stop and the compressor would keep going.'}},
  async play(c){L.leaveOff(false);c.data.tool.visible=false;L.link(11);await say(c,'11 goes in.',1700);L.link(12);await say(c,'12 comes out.',1700);L.link(null);B.set({breaker:true,call:true});await say(c,'On a call, all three safety switches stand in one line.',1900);B.set({water:.8});await say(c,'If the pan fills, this one opens and the rung goes dead from there on.',3000);B.set({water:0});await c.wait(900)},
  why:'<p>On the unit its wires are numbered 11 and 12, so on the board it sits between those two. Safety switches share one rung in <b>series</b>, so any one of them can stop the unit. They are spread out on the unit and stand in a row on paper.</p>'},

 {title:'One part, three places',say:'<p>The contactor is one part on the unit. The drawing splits it up, because its coil runs on 24 volts and its contacts carry 240. The label <b>CC</b> ties the pieces together.</p>',
  scene:{set:set({breaker:false})},view:{at:[-.1,4.42,-.7],yaw:6,pitch:3,dist:6.8},start:c=>stand(c,{}),
  order:{ask:'Tap coil CC, then its left contact, then its right one.',want:['sCoil','sK1','sK2'],hint:'The coil is the circle marked CC. The contacts are the two short lines marked CC, up top.',list:['sCoil','sK1','sK2','sStat','sHps','sComp']},
  async play(c){B.set({breaker:true,call:true});await say(c,'24 volts on the coil. Both contacts close together.',2700);B.set({call:false});await c.fly({at:[.02,1.84,.12],yaw:16,pitch:11,dist:1.75});B.set({call:true});await say(c,'Here is the same thing in iron and copper.',2900);B.set({call:false});await c.wait(900)},
  why:'<p>Same label, same part. When coil CC gets power, every contact marked CC moves at once. Relays are drawn the same way.</p>'},

 {title:'Drawn at rest',say:'<p>Everything on the board is drawn <b>at rest</b>, with no power. Two short lines with a gap are a contact that is open at rest. We call it <b>normally open</b>.</p>',
  scene:{set:set({breaker:false})},view:{at:[-.1,4.3,-.7],yaw:-9,pitch:2,dist:6.8},start:c=>stand(c,{}),
  pick:{ask:'Tap a contact in the 24 volt section that is normally open.',want:['sStat','sG'],hint:'Look for two short lines with a gap.',hints:{sHps:'Its blade is drawn touching both dots, so it is closed at rest.',sLps:'Its blade is drawn touching both dots, so it is closed at rest.',sFloat:'Its blade is drawn touching both dots, so it is closed at rest.',sCoil:'A circle is a load, not a switch.'},list:['sStat','sHps','sFloat','sCoil']},
  async play(c){B.set({breaker:true,call:true});await say(c,'Power on, and a call for cooling. Contact Y closes, and contact G for the indoor fan.',3200);B.set({breaker:false,call:false});await say(c,'No call and no power, and they are open again. That is how they are drawn.',2400)},
  why:'<p>Its two lines do not touch. A drawing shows every part at rest, with no power, so that contact is <b>normally open</b>. The safety switches on this drawing are <b>normally closed</b>. They open when something goes wrong. A normally closed contact is drawn with a slash across it.</p>'},

 {title:'Rails and rungs',say:'<p>The tall lines are <b>rails</b>, the two sides of the supply. Each line across is a <b>rung</b>, one full path from rail to rail. Switches come first and the load comes last. The power is on. Live work is only for people trained for it, with a supervisor, rated gloves and safety glasses.</p>',
  scene:{set:set({call:true}),read:['volts']},view:{part:['board','cabinet'],yaw:8,pitch:4,fill:1.28},start:c=>stand(c,{meter:[-6.6,9.2,1.4]}),
  pick:{ask:'You will hop a red lead along the cooling rung. Tap the rail where black should stay.',want:'n15',hint:'The one you want is on the far side of the 24 volt supply, past the loads.',hints:{n10:'That is R, the side the 24 volts comes from. Black belongs on the other side of the load.',n4:'That is a 240 volt rail.',n3:'That is a 240 volt rail.'},list:['n3','n4','n10','n15']},
  async play(c){L.link(15);await B.lead('black','C');await say(c,'Black sits on C, line 15, and stays there.',2200);for(const [t,n] of [['R','Line 10'],['Y','Line 11'],['F2','Line 12'],['H2','Line 13'],['A1','Line 14']])await hop(c,t,n,1500);L.link(null);await say(c,'Every switch passes it on, all the way to the coil.',2300)},
  why:'<p>Everything on that rung ends at <b>C</b>, the far side of the 24 volts. With black parked there, each hop of the red lead tells you if the push has made it that far. The other rail is <b>R</b>, where the 24 volts starts.</p>'},

 {title:'Open one on purpose',say:'<p>The unit is running. The high-pressure switch protects the compressor, and it is on both pictures. Watch the two of them.</p>',
  scene:{set:set({call:true}),read:['head']},view:{part:['board','cabinet'],yaw:-6,pitch:4,fill:1.28},start:c=>stand(c,{}),
  slide:{ask:'Raise the head pressure until the switch opens.',label:'Head pressure',min:300,max:660,step:5,from:350,unit:'psig',key:'head',best:620,goal:v=>v>=610||(v>520?'Almost there.':'Still closed. The rung is complete and the unit runs.')},
  async play(c){c.sys.set({head:620});await say(c,'HPS opens. The rung is broken, so coil CC lets go.',3000);await say(c,'Both CC contacts open. The compressor and the fan stop.',2600);await c.fly({at:[-.2,.86,.12],yaw:-8,pitch:7,dist:1.55});await say(c,'And on the unit: the blade in the red switch has lifted off its contact.',2800);await c.fly({part:['board','cabinet'],yaw:-6,pitch:4,fill:1.28})},
  why:'<p>This switch opens at <b>610 psig</b>. It is in series with coil CC, so the coil lost its 24 volts and both 240 volt contacts opened. One small switch stopped the whole unit, and you could see that coming from the drawing.</p>'},

 {title:'Fan yes, compressor no',say:'<p>New call. The contactor is pulled in and the outdoor fan is running, but the compressor is silent. Use the drawing before you pick up a tool.</p>',
  scene:{set:set({call:true,open:['overload']}),read:[]},view:{at:[-.1,4.42,-.7],yaw:8,pitch:3,dist:6.8},start:c=>stand(c,{}),
  ask:{q:'Where can the fault be?',a:['In the 24 volt rung with coil CC','In the part only the compressor uses','In the transformer'],c:1,why:['Coil CC is pulled in. That whole rung is working.','','With no 24 volts the contactor would be out, and the fan would be off too.']},
  async play(c){c.mark('want',['sComp','sCapH','n7']);await say(c,'The fan proves 240 volts gets through both contacts.',2900);c.mark('want',[]);await say(c,'Trained people only. Rated gloves and safety glasses on.',2800);c.tell('Stay away from the compressor’s own terminals.');B.home([-6.6,9.2,1.4]);await c.fly({at:[-.02,1.44,.1],yaw:8,pitch:8,dist:3.3});await c.wait(1500);await Promise.all([B.lead('black','T2'),B.lead('red','T1')]);await say(c,`At the contactor, where the compressor’s wires start: ${B.reading().text} volts.`,3200);await B.clamp('w16');await say(c,`A clamp on its black wire: ${B.s.say('amps','w16').text} amps.`,2600);await say(c,'It has power and draws none. Something past here is open: a wire, a terminal, the overload or a winding.',4200);await say(c,'If the shell is very hot, suspect the overload first.',2900)},
  why:'<p>The fan runs, so the call, the coil and both contacts must be good. The two motors share those. That leaves the compressor’s own wires, overload and windings. A dead capacitor would make it hum and draw a lot, so 0.0 amps clears that. A hot compressor may only need to cool so its <b>overload</b> can close. Then it starts by itself, so lock out the power before you reach in. Find out why it got hot.</p>'},

 {title:'Start in the middle',say:'<p>Another call. Live again, so trained people only. Rated gloves and safety glasses on. You have 24 volts at Y, line 11, but coil CC gets nothing. One of the three switches is open. You could test every point in order. Or you could be clever.</p>',
  scene:{set:set({call:true,suction:40}),read:['volts']},view:{at:[-.14,3.55,-.5],yaw:-6,pitch:4,dist:8},start:c=>stand(c,{rest:true,black:'C',red:'Y',meter:[-6.6,9.2,1.4]}),
  pick:{ask:'Tap a line where one test rules out the most.',want:['n12','n13'],hint:'Split what is left in two.',hints:{n11:'You already have 24 volts there.',n14:'It is dead, and you know that. Any of the three could be the reason.',n10:'If Y has 24 volts, then R does too.'},list:['n10','n11','n12','n14']},
  async play(c){await hop(c,'H2','Line 13',2600);await say(c,'So the float switch and the HPS are both closed. Only one is left.',3200)},
  why:'<p>Test near the middle and each reading throws out about half of what is left. The drawing shows you where the middle is. The unit does not.</p>'},

 {title:'Prove it on the unit',say:'<p>The low-pressure switch is the last one standing. Gloves and glasses stay on. Black is on line 13, where the 24 volts goes in.</p>',
  scene:{set:set({call:true,suction:40}),read:['volts']},view:{at:[.02,1.02,.12],yaw:-10,pitch:7,dist:2.5},start:c=>{stand(c,{rest:true,black:'P1',meter:[-6.6,9.2,1.4],yaw:4,nums:['w13','w14']});L.link(null)},
  place:{ask:'Drag red to read across the switch.',tool:c=>c.sys.grab('red',[3.1,15.4,5.4]),turn:(k,t)=>t.userData.touch(k),move:t=>t.userData.pull(),spots:()=>({P2:B.at('P2'),H2:B.at('H2'),H1:B.at('H1')}),names:{P2:'Low-pressure switch, line 14',H2:'High-pressure switch, line 13',H1:'High-pressure switch, line 12'},want:'P2',
   hints:{H2:'0.0. Both probes are on line 13 now. That is one point.',H1:'0.0. That reads across the high-pressure switch, and it is closed.'}},
  async play(c){c.mark('bad',['lps']);await say(c,`${B.reading().text} volts across it. It is open.`,2700);L.rest(false);c.mark('bad',[]);c.scene({read:['volts','suction']});await say(c,'The unit is off, and the low side sits at 40 psig. This switch opens at 50.',3400);await say(c,'With liquid inside, it would have climbed far past that while it rested.',3400)},
  why:'<p><b>26 volts across a switch means it is open.</b> A closed one reads 0. The switch did its job. A resting unit with liquid inside climbs far past 40 psig, and this one did not. So <b>most of the charge is gone</b>. Look for the leak. Never jump out a safety switch.</p>'},

 {title:'Run it on paper',say:'<p>All fixed, and the unit is resting. Before you turn it loose, say what should happen, in order.</p>',
  scene:{set:set(),read:[]},view:{at:[-.1,4.42,-.7],yaw:-5,pitch:3,dist:6.8},start:c=>stand(c,{}),
  order:{ask:'The house warms up. Tap the steps on the board.',want:['sStat','sCoil','sK1','sComp'],hint:'Which one has to happen before the rest can?',list:['sStat','sCoil','sK1','sComp','sHps','sXf']},
  async play(c){await c.fly({at:[-.4,2.86,-.3],yaw:-9,pitch:5,dist:11.6});B.set({call:true});await say(c,'Contact Y closes. The safeties are already closed. Coil CC pulls in.',3000);await say(c,'The CC contacts close. The compressor and fan start.',2800)},
  why:'<p>Each step makes the next one happen. So when a unit will not run, find the <b>first step that did not happen</b>. That rung is where your meter goes, and testing it live is for trained people with a supervisor. The drawing gave you the plan. The numbers take you to the wire.</p>'}
 ]});
})();
