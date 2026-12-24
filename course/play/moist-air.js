// needs: air cycle flow gear/indoor gear/ducts gear/coilbox
/* Moist air: the water in it, how a coil takes it out, and how it gets down the drain. The written version is in src/course/part3.html. */
(()=>{
let S,B;// the test duct, and the bottle of water
const n0=x=>Math.round(x),at=(x,y,z)=>[x/12,y/12,z/12];
const ROOM={db:75,rh:50,coil:75,heat:0,fan:1,air:1,pull:1,H:2,dry:0,none:0,sock:1},COLD={...ROOM,coil:45};
/** How things stand when a step begins. */
function kit(o={}){B.visible=false;S.rig.show('fillCap',true);S.rig.show(['meterIn','coilMeter','meterOut','tankIn','tankOut'],!!o.boards);S.table(o.table??null);S.vapor(o.vapor!==false);S.rule(!!o.rule);S.jar(o.jar||0);if(o.pan!==undefined)S.level(o.pan)}
/** How cold the coil gets when less air crosses it, from the same model as the refrigeration lessons. */
const coilAt=air=>Rig.cycle.run({air,indoor:75,wet:63,outdoor:95}).evap;
const table=at(-66,37,6),drain=at(9,33,14),btu=x=>(Math.round(x/100)*100).toLocaleString('en-US');

Rig.lesson({
 slug:'moist-air',title:'Moist air and comfort',look:'shop',view:{at:at(-6,43,2),yaw:-17,pitch:9,dist:15.5},
 reads:{coilT:['Coil','coil',0,'°F',''],dew:['Dew point','dew',0,'°F',''],rh:['Humidity',(c,n)=>n.in.rh,0,'%',''],rhOut:['Humidity after the heater',(c,n)=>n.out.rh,0,'%',''],gal:['Water out','gallons',2,'gallons an hour',''],sens:['Cooling the air',(c,n)=>btu(n.sensible),0,'Btu/h','high'],lat:['Taking out water',(c,n)=>btu(n.latent),0,'Btu/h','low'],flow:['Airflow','cfm',0,'cfm','low'],pull:['Pull on the pan','pulls',1,'in. of water','low'],drop:['Pan down to trap outlet','H',2,'inches','']},
 build(c){const {rig}=c;S=c.sys=Rig.Gear.coilbox();rig.add(S.group);S.attach(rig);
  const b=B=c.data.bottle=Rig.Gear.waterBottle();b.position.set(-4/12,20/12,18/12);b.visible=false;rig.add(b)},
 done:'You can tell where water will form, and get it out of the building.',
 end:'<p><b>Colder than the dew point means wet.</b> That one rule covers coils, ducts, pipes and windows.</p><p>Keep the humidity indoors under 60%. EPA likes 30 to 50%. Getting there takes a coil that runs long enough, a pan that drains, and a trap with water in it.</p>',
 stops:[
 {title:'Water out of thin air',say:'<p>Room air goes in on the left, passes a cooling coil, and a fan pulls it out. The blue dots are <b>water vapor</b>. We drew them, because you cannot see the real thing.</p>',
  scene:{set:ROOM,read:[]},start:()=>kit({table:'glass',boards:true}),
  pick:{ask:'Tap the part that will take water out of the air.',want:'testCoil',hint:'Look for cold metal.',hints:{testPan:'The pan catches water. Something has to make it first.',testFan:'The fan only moves the air.',heater:'A heater warms the air. The water stays in it.',jar:'The jar is where the water ends up.'},list:['testCoil','testFan','heater','testPan']},
  async play(c){await c.fly({at:at(-1,46,6),yaw:-34,pitch:7,dist:4.7});c.tell('The coil is getting cold. Watch the metal.');await c.set({coil:45},1800);await c.wait(3600);await c.fly({at:drain,yaw:-14,pitch:5,dist:5.2});c.tell('One hour of water, sped up.');await S.hour(4200);await c.wait(1200)},
  why:'<p>Cold metal turns vapor back into liquid. The drops run down the fins, into the pan, and out the drain. This coil makes about <b>a gallon an hour</b>.</p>'},

 {title:'Who spilled this?',say:'<p>Nobody did. This glass of ice water stands in the same room, and the outside of it is wet.</p>',
  scene:{set:ROOM,read:[]},view:{at:at(-66,34,8),yaw:-12,pitch:10,dist:2.3},start:()=>kit({table:'glass'}),
  ask:{q:'Where did that water come from?',a:['It soaked through the glass','It came out of the air','It splashed out when the ice went in'],c:1,why:['Glass does not leak. A sealed can of soda gets just as wet.','','Wipe it off and it comes right back.']},
  async play(c){S.wipe('iceGlass');c.tell('Wipe it dry, and it comes right back.');await c.wait(5200)},
  why:'<p>There is always some water in the air. When air touches something cold enough, that water turns back into liquid. This is called <b>condensing</b>. A cooling coil does it on purpose.</p>'},

 {title:'Find the line',say:'<p>The coil is as warm as the room and bone dry. The air is 75°F, with <b>50% relative humidity</b>. That means it holds half the water it could.</p>',
  scene:{set:ROOM,read:['coilT']},view:{at:at(-1,47,6),yaw:-28,pitch:6,dist:4.6},start:()=>kit(),
  slide:{ask:'Make the coil colder until the first drops show up. Then stop.',label:'Coil temperature',min:40,max:75,step:1,from:75,unit:'°F',key:'coil',settle:480,best:54,goal:v=>v>=53&&v<=55||(v>55?`${v}°F, and still dry. Go colder.`:'Already dripping. Warm it up to where the drops just begin.')},
  async play(c){c.tag('testCoil','<b>55°F</b> dew point',{cls:'live'});await c.wait(3400)},
  why:'<p>That line is the <b>dew point</b>: the temperature where this air starts to lose water. For this air it is 55°F. Metal above the line stays dry. Metal below it gets wet.</p>'},

 {title:'Which pipe stays dry?',say:'<p>Three cold water pipes run through the same room. The air is still 75°F and 50%, so its dew point is still 55°F.</p>',
  scene:{set:ROOM,read:['dew']},view:{at:at(-66,38.5,6),yaw:-10,pitch:7,dist:2.9},start:()=>{kit({table:'pipes'});for(const t of [45,52,60])S.wipe('pipe'+t,true)},
  pick:{ask:'Tap the pipe that will stay dry.',want:'pipe60',hint:'Compare each pipe with the dew point.',hints:{pipe45:'45°F is well below 55°F. This one will drip on the floor.',pipe52:'It is close, but 52°F is still below 55°F.'},list:['pipe45','pipe52','pipe60']},
  async play(c){for(const t of [45,52,60])S.wipe('pipe'+t);c.tell('Give them a few minutes.');await c.wait(5200)},
  why:'<p>60°F is above the dew point, so nothing forms. The other two need insulation with every seam sealed. So does a supply duct that runs through a hot, damp attic.</p>'},

 {title:'A muggier day',say:'<p>It rained all night, and now the air holds more water. The room is still 75°F. Keep an eye on the 60°F pipe.</p>',
  scene:{set:ROOM,read:['rh','dew']},view:{at:at(-66,38.5,6),yaw:10,pitch:7,dist:2.9},start:()=>kit({table:'pipes'}),
  slide:{ask:'Raise the humidity until the 60°F pipe just starts to sweat.',label:'Relative humidity',min:40,max:80,step:1,from:50,unit:'%',key:'rh',settle:480,best:61,goal:(v,n)=>n.dew>=60&&n.dew<=62||(n.dew<60?`The dew point is ${n0(n.dew)}°F. The pipe is still dry.`:'It is soaked. Come back down to where the drops begin.')},
  async play(c){c.tag('pipe60',`<b>60°F</b> pipe, <b>${n0(c.now().dew)}°F</b> dew point`,{cls:'live'});await c.wait(3400)},
  why:'<p>More water in the air means a higher dew point. A pipe that is dry in May can drip in July, and nothing about the pipe changed. Damp air is the first thing to check.</p>'},

 {title:'Warm it up',say:'<p>These tubes show how full the air is. The blue is the water it has. The lid is the most it could hold. The heater is about to take this air from 60°F to 75°F. It adds no water.</p>',
  scene:{set:{...ROOM,db:60,rh:60},read:['rhOut']},view:{at:at(-3,55,4),yaw:-7,pitch:7,dist:9.6},start:c=>{kit({boards:true});c.tag('heater','heater',{dy:40});c.data.full=[c.tag('tankIn','going in',{dy:-70}),c.tag('tankOut','coming out',{dy:-70,dx:-44})]},
  ask:{q:'What happens to the relative humidity?',a:['It goes up','It stays the same','It goes down'],c:2,why:['No water went in. Watch the lid, not the blue.','The amount of water stays the same. The room for it does not.','']},
  async play(c){c.tell('The heater is on. Watch the lid on the right.');await c.set({coil:75},10);await c.set({heat:15},4200);c.data.full[0].set('going in, <b>60%</b> full');c.data.full[1].set(`coming out, <b>${n0(c.now().out.rh)}%</b> full`);await c.wait(3200)},
  why:c=>`<p>Warm air has room for more water. The blue did not move, but the lid went up, so the air went from 60% full to <b>${n0(S.what({db:60,rh:60,coil:75,heat:15}).out.rh)}%</b>. The dew point did not change at all. This is why heated houses feel dry in winter.</p>`},

 {title:'The wet sock',say:'<p>These two thermometers hang in the same moving air, and both read 75°F. One wears a cotton sock. Next, we fill its cup, and the sock soaks up water.</p>',
  scene:{set:{...ROOM,sock:0},read:['rh']},view:{at:at(-21,46.6,5),yaw:-6,pitch:3,dist:2.9},start:()=>kit({vapor:false}),
  pick:{ask:'Tap the one that will read lower then.',want:'wetBulb',hint:'Think of how you feel when you step out of a pool.',hints:{dryBulb:'This one just reads the air. Something has to make the other one colder.'},list:['dryBulb','wetBulb']},
  async play(c){c.tell('Water in the cup. The sock soaks it up.');await c.set({sock:1},2600);c.tag('dryBulb',`dry bulb <b>${n0(c.now().warm.db)}°F</b>`,{cls:'live'});const t=c.tag('wetBulb',`wet bulb <b>${n0(c.now().wb)}°F</b>`,{cls:'live'});await c.wait(2400);c.tell('Now make the air drier.');await c.set({rh:25},2600);c.scene({read:['rh']});t.set(`wet bulb <b>${n0(c.now().wb)}°F</b> in drier air`);await c.wait(3200)},
  why:'<p>Water carries heat away when it evaporates. Drier air dries the sock faster, so it reads lower. This is the <b>wet bulb</b> temperature. You will need it to charge a system that has a fixed orifice.</p>'},

 {title:'Two jobs at once',say:'<p>A cooling coil does two jobs. It cools the air, and it takes water out. The two numbers below show how much work goes to each.</p>',
  scene:{set:{...ROOM,coil:55},read:['gal','sens','lat']},view:{at:at(4,39,8),yaw:-22,pitch:8,dist:7.4},start:()=>kit(),
  slide:{ask:'Set the coil so it takes out one gallon an hour.',label:'Coil temperature',min:34,max:60,step:1,from:55,unit:'°F',key:'coil',settle:480,best:45,goal:(v,n)=>n.gallons>=.97&&n.gallons<=1.12||(n.gallons<.97?`${n.gallons.toFixed(2)} gallons an hour. Go colder.`:'That is more than a gallon. Warm it up a little.')},
  async play(c){c.tell('One hour, sped up.');await Promise.all([c.fly({at:at(9,28,14),yaw:-10,pitch:6,dist:5.6}),S.hour(4600)]);await c.wait(1400)},
  why:c=>{const n=c.now();return`<p>${btu(n.sensible)} of the ${btu(n.total)} Btu cooled the air. The rest took out water. That share is the <b>sensible heat ratio</b>, here ${n.shr.toFixed(2)}. A crowd or a damp month adds water, so the ratio needs to be lower.</p>`}},

 {title:'Too cold',say:'<p>Now the filter is plugged, and less air crosses the coil. Less air brings less heat, so the metal gets colder and colder.</p>',
  scene:{set:{...COLD,coil:42},read:['flow','coilT']},view:{at:at(-2,47,6),yaw:-40,pitch:9,dist:4.9},start:()=>kit(),
  slide:{ask:'Cut the airflow until the water on the coil turns to ice.',label:'Airflow',min:.3,max:1,step:.02,from:1,show:v=>Math.round(v*100)+'% of normal',on:v=>S.set({air:v,coil:coilAt(v)},160),settle:480,best:.44,goal:(v,n)=>n.frost||`The coil is at ${n0(n.coil)}°F. Water freezes at 32°F.`},
  async play(c){c.tell('Ice blocks the fins, so even less air gets through.');await c.wait(5600)},
  why:'<p>Ice makes the airflow worse, and that makes more ice. Shut the cooling off, keep the fan on, and let it melt. Then find out why the airflow was low before you check anything else.</p>'},

 {title:'Water that will not leave',say:'<p>The drain is wide open, but the pan is full. The fan sits after the coil, so it pulls on the pan too. Follow the moving air.</p>',
  scene:{set:{...COLD,none:1},read:['pull']},view:{at:at(9,33,14),yaw:-15,pitch:3,dist:4.6},start:()=>kit({pan:1.8,vapor:false}),
  pick:{ask:'Tap the place where outside air gets in.',want:['drainEnd','trap'],hint:'The streaks run from outside to inside.',hints:{testPan:'The air passes over the pan. Follow it back to where it comes in.',fillCap:'That cap is on tight.',jar:'Look right above the jar.'},list:['drainEnd','testPan','fillCap','mouth']},
  async play(c){c.tag('drainEnd','air comes in here',{cls:'live'});await c.wait(4600)},
  why:'<p>The fan pulls air up the open pipe, and that air holds the water back. The pan fills until it spills into the ceiling below. The pipe needs something that lets water out and keeps air from coming in.</p>'},

 {title:'How deep a trap?',say:'<p>That something is a <b>trap</b>, a dip that stays full of water. This fan pulls <b>1.0 inch</b> of water on the pan, so a shallow dip gets sucked dry.</p>',
  scene:{set:{...COLD,H:.5},read:['pull','drop']},view:{at:at(12.5,35,14),yaw:-3,pitch:2,dist:3.5},start:()=>kit({pan:1.8,vapor:false,rule:true}),
  slide:{ask:'Lower the trap outlet until the pan drains, with an inch to spare.',label:'Pan down to outlet',min:.5,max:3,step:.25,from:.5,unit:' in.',key:'H',settle:480,best:2,goal:(v,n)=>v>=2&&v<=2.5||(v>2.5?'That works, but it is deeper than you need. Many units do not have the room.':n.drains?'It drains, but only just. A dirty filter makes the fan pull harder. Leave an inch to spare.':'The fan still wins. Go deeper.')},
  async play(c){const {H,J}=S.trapAt();c.tag(H,'<b>2 in.</b> = 1 for the pull + 1 to spare',{cls:'live',dy:-64});c.tag(J,'<b>1 in.</b> of water below that',{cls:'live',dy:84});c.tell('Water stands 1 inch higher on the pan side. That is the fan, pulling.');await c.wait(5200)},
  why:'<p>A common rule for a fan that pulls: outlet below the pan by <b>the pull plus 1 inch</b>. Here that is 2 inches. The dip under the outlet is half of that. If the maker gives a size, use theirs.</p>'},

 {title:'First hot day',say:'<p>Nobody ran the cooling all winter, and the water in the trap dried up. Now air comes up the drain again, and the pan is filling.</p>',
  scene:{set:{...COLD,dry:1},read:[]},view:{at:at(6,32,14),yaw:-12,pitch:6,dist:5.5},start:c=>{kit({pan:1.8,vapor:false});c.data.bottle.visible=true;c.data.bottle.position.set(-4/12,20/12,18/12);c.data.bottle.rotation.z=2.2},
  place:{ask:'Bring the water to the spot that will seal the drain.',tool:c=>c.data.bottle,spots:()=>({fillCap:S.places.fillCap,jar:S.places.jar}),names:{fillCap:'The fill opening above the trap',jar:'The jar at the end'},want:'fillCap',hints:{jar:'That is past the trap. The trap itself would stay dry.'},hint:'Pour it in above the dip.',grip:'Water',turn:(k,tool)=>{tool.rotation.z=k?0:2.2}},
  async play(c){c.tell('Fan off, cap off, pour.');S.rig.show('fillCap',false);await c.set({fan:0},700);await c.set({dry:0},10);await c.wait(1500);S.rig.show('fillCap',true);c.data.bottle.visible=false;c.tell('Cap on, fan on. The trap holds, and the pan drains.');await c.set({fan:1},900);await c.wait(4600)},
  why:'<p>A dry trap is the same as no trap. Fill it before you leave, and check it at the start of every cooling season. Then pour a little more in and watch it run out the end.</p>'},

 {title:'Bigger is not better',say:'<p>Two houses, one muggy day, both held at 75°F. One has the right size unit, and it ran for long stretches. The other is twice as big and ran in short bursts. These jars caught the water.</p>',
  scene:{set:ROOM,read:[]},view:{at:at(-66,37,6),yaw:-14,pitch:8,dist:4.2},start:()=>{kit({table:'jars'});S.fill(1.04,.42)},
  pick:{ask:'Tap the jar from the unit that is too big.',want:'jarB',hint:'Which one hardly had time to get wet?',hints:{jarA:'This one ran long enough to take out a lot of water.'},list:['jarA','jarB']},
  async play(c){c.tag('jarA','long runs, drier air',{cls:'live'});c.tag('jarB','short bursts, damp air',{cls:'live'});await c.wait(4800)},
  why:'<p>A big unit cools the room fast and shuts off. The coil has hardly started to drip, and the water still on it dries back into the air. The room ends up cool and clammy. The jars are drawn to show the idea, not measured.</p>'},

 {title:'Follow the drop',say:'<p>A call: water is dripping through the ceiling under an air handler. Our test duct has the same parts. Check the whole path, in the order the water takes.</p>',
  scene:{set:COLD,read:[]},view:{at:at(6,40,8),yaw:-26,pitch:7,dist:7},start:()=>kit(),
  order:{ask:'Tap the four stops, from the first drop to the way out.',want:['testCoil','testPan','trap','drainEnd'],hint:'Start where the water forms.',hints:{testFan:'The water never gets that far.',jar:'That comes after the last stop.'},list:['testPan','testCoil','drainEnd','trap']},
  async play(c){for(const [p,t,dy] of [['testCoil','dirty fins drip past the pan',-90],['testPan','cracks and rust leak',-40],['trap','dry or clogged',96],['drainEnd','plugged',60]]){c.tag(p,t,{cls:'live',dy});await c.wait(1100)}await c.wait(2600)},
  why:'<p>Each stop has its own way to fail. Many units also have a <b>float switch</b> that shuts the cooling off when the pan fills. If the cooling quit on a humid day, lock out the power, then look in the pan first.</p>'}
 ]});
})();
