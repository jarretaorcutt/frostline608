// needs: squeeze cycle flow gear/tools gear/compressors gear/valves place
/* Compressors and metering devices, cut open on a shop floor. The written version is in src/course/part5.html. */
(()=>{
const C=Rig.cycle,R=Math.round,V=(...a)=>new THREE.Vector3(...a);
Object.assign(Rig.PARTS,{gauges:['Gauge set','Blue reads the suction side. Red reads the discharge side.'],post:['Stand','Holds the gauge set.']});
/** A home system on a warm day. The model works out every pressure and temperature a student sees. */
const day=(o={})=>C.run({outdoor:95,indoor:75,wet:63,...o}),clean=day();
const AT={scroll:-5.9,recip:-.6,piston:5.2,txv:10.7};   // where each machine stands, in feet
/** Put one set of readings on the compressors and the gauges. */
function load(c,r){const d=c.data,v={suction:r.suction,head:r.head,suctionT:r.suctionT,discharge:r.discharge};d.r=r;d.scroll.userData.set(v);d.recip.userData.set(v);d.gauges.userData.set({low:r.suction,high:r.head});c.refresh()}
/** Only the machine in front of the student keeps moving. */
function busy(c,which,speed=.3){const d=c.data;for(const k of ['scroll','recip'])d[k].userData.run(k===which&&!c.rig.calm?speed:0)}
function lid(c,off,ms=1){const d=c.data;if(d.off===off)return Promise.resolve();d.off=off;return d.scroll.userData.lid(c.rig,off,ms)}
const ride=(c,v)=>{const d=c.data,u=d.scroll.userData;u.go(1+v);d.p=u.trip(1+v);d.pTag?.set(`<b>${R(d.p.pressure)} psig</b>`);return d.p};
const crank=(c,v)=>c.data.recip.userData.go(.5+v/360),cyl=c=>c.data.recip.userData.at;
const valve=c=>c.data.txv.userData,feel=(c,v,ms)=>valve(c).set(v,ms).then(()=>c.refresh());
/** The three pushes, each with its live pressure. */
function pushes(c){const d=c.data,u=valve(c),put=(n,t,o)=>{const g=c.tag(()=>u.spot(n),'',{cls:'live',...o});g.top=true;return[n,t,g]};d.push=[put('bulb','Bulb',{dx:70,dy:-14}),put('coil','Coil',{dx:-86,dy:4}),put('spring','Spring',{dx:92,dy:8})];press(c)}
const press=c=>{for(const [n,t,g] of c.data.push||[])g.set(`${t} <b>${R(valve(c).now[n])}</b> psi`)};
/** The same system on the same day, once with each kind of metering device. */
function weather(c,v){const d=c.data,o={outdoor:v,indoor:80,wet:67};d.out=v;d.fix=C.run({...o,meter:'orifice'});d.auto=C.run(o);Object.assign(d.piston.userData.now,{liquid:d.fix.liquidT,coil:d.fix.evap});d.piston.userData.strength(.4+(d.fix.head-250)/200);c.refresh();return d.fix}

Rig.lesson({
 slug:'compressors',title:'Compressors and metering devices',look:'shop',
 view:{at:[AT.scroll,2.6,0],yaw:-12,pitch:10,dist:11},
 build(c){
  const {rig,data:d}=c,G=Rig.Gear;d.scroll=G.scroll();d.recip=G.recip();d.piston=G.pistonCut();d.txv=G.txvCut();for(const k in AT){d[k].position.x=AT[k];rig.add(d[k]);d[k].userData.attach(rig)}
  // The gauge set hangs on a post over the motor, with a hose to each service valve.
  const g=d.gauges=G.manifold(),K=2.2,x=AT.recip+1.75,y=3.3;g.userData.part='gauges';g.scale.setScalar(K);g.position.set(x,y,-.35);const post=Rig.gear(k=>{k.tube('steel',[[0,.7,-13],[0,53.4,-13],[0,53.4,-4.2]].map(p=>p),.55,{bend:2});k.box('powder',5,.5,5,0,.8,-13,{r:.1})});post.userData.part='post';post.position.set(x,.1,0);
  const port=k=>g.localToWorld(g.userData.ports[k].clone());rig.add(g,post);g.updateMatrixWorld(true);const X=AT.recip,way={a:[0,-.16,.03],r:.055};
  const a=G.hose(port('low'),V(X+3.2,1.9,-.35),'#2467c9',{...way,b:[.22,.02,0],via:[[X+1.6,2.84,.3],[X+2.7,2.86,.42],[X+3.55,2.5,.1]]}),b=G.hose(port('high'),d.recip.localToWorld(d.recip.userData.ports.high.clone()),'#cf2f28',{...way,b:[0,0,.2],via:[[X+1.75,2.72,.02],[X+.9,2.86,.34],[X+.1,3.5,.42]]});for(const h of [a,b]){h.userData.part='gauges';rig.add(h)}
  load(c,clean);weather(c,75);Rig.place(rig,'shop',{bare:true})},
 reads:{
  pocket:['In this pocket',c=>c.data.p?.pressure,0,'psig','low'],out:['Leaving the pump',c=>c.data.r?.head,0,'psig','high'],
  cyl:['In the cylinder',c=>c.data.recip?cyl(c).pressure:0,0,'psig','low'],above:['Above the top reed',c=>c.data.r?.head,0,'psig','high'],
  low:['Suction pressure',c=>c.data.r?.suction,0,'psig','low'],high:['Head pressure',c=>c.data.r?.head,0,'psig','high'],cr:['Compression ratio',c=>c.data.r?.ratio,1,'to 1',''],hot:['Discharge line',c=>c.data.r?.discharge,0,'°F','high'],
  gap:['Valve open',c=>valve(c).now.lift*100,0,'%',''],sh:['Superheat',c=>valve(c).now.superheat,0,'°F','low'],
  out2:['Outdoor air',c=>c.data.out,0,'°F',''],shFix:['Superheat, fixed orifice',c=>c.data.fix?.superheat,0,'°F','low'],shAuto:['Superheat, TXV',c=>c.data.auto?.superheat,0,'°F','low']},
 done:'You opened up both ends of the loop.',
 end:'<p>The compressor raises the pressure. The metering device drops it. A high compression ratio means hard, hot work. A liquid slug can end a compressor in one turn. And superheat tells you whether the metering device is feeding the coil the right amount.</p>',
 stops:[
 {title:'The pump, cut open',say:'<p>This is a <b>scroll compressor</b>, the kind in most newer home systems. It is cut open and shown much larger than life. The pump and its motor share one sealed steel shell.</p>',
  view:{at:[AT.scroll,2.65,0],yaw:-10,pitch:19,dist:7.4},start(c){load(c,clean);lid(c,false);busy(c,'scroll')},
  pick:{ask:'Tap the part that squeezes the vapor.',want:['orbitScroll','fixedScroll','fixedPlate'],hint:'Look above the motor, where two spirals fit together.',hints:{rotor:'That is the rotor, the part of the motor that spins.',stator:'That is the motor. It only turns the shaft.',crank:'That is the crankshaft. It carries the motor’s turning up to the pump.',sump:'That is the oil. It keeps the bearings from wearing out.'},list:['orbitScroll','rotor','stator','crank','sump','dischargeStub']},
  async play(c){await lid(c,true,900);await c.fly({at:[AT.scroll,3.4,0],yaw:-6,pitch:66,dist:3.5});c.tell('Two spirals, looking straight down. One is fixed. The other swings in a small circle and never spins.');await c.wait(5200)},
  why:'<p>One spiral is bolted in place. The other rides on the end of the shaft and swings in a small circle. Between them they trap pockets of vapor and carry them toward the middle.</p>'},

 {title:'Follow one pocket',say:'<p>Each colored crescent is a pocket of vapor. <b>Blue is cool and red is hot.</b> The pocket with the label has just closed. Nothing can get in or out of it now.</p>',
  view:{at:[AT.scroll,3.4,0],yaw:0,pitch:72,dist:3},scene:{read:['pocket','out']},
  start(c){load(c,clean);busy(c);lid(c,true);const d=c.data;d.pTag=null;ride(c,0);d.pTag=c.tag(()=>d.p.at,`<b>${R(d.p.pressure)} psig</b>`,{cls:'live',dy:-44});d.pTag.top=true;c.refresh()},
  slide:{ask:'Turn the shaft. Walk the pocket all the way to the hole in the middle.',label:'Shaft',min:0,max:1.6,step:.01,unit:'turns',digits:1,on:(v,c)=>{ride(c,v)},best:1.5,goal:(v,_,c)=>c.data.p.out||`It is up to ${R(c.data.p.pressure)} psig and still closed. Keep turning.`},
  async play(c){c.data.pTag?.remove();c.scene({read:[]});busy(c,'scroll',.35);c.tell('Every turn closes two new pockets, one on each side. While one pair empties, the next is on its way.');await c.wait(5200)},
  why:()=>`<p>It closed at ${R(clean.suction)} psig. The space kept shrinking, so the pressure kept climbing. A little over one turn later the pocket opened to the hole in the middle, where the pressure is ${R(clean.head)}.</p>`},

 {title:'What squeezing does',say:'<p>The same amount of vapor is in the pocket the whole way. Only the space around it shrinks. Look at how the specks crowd together.</p>',
  view:{at:[AT.scroll,3.4,0],yaw:-10,pitch:58,dist:3.6},scene:{read:[]},start(c){load(c,clean);lid(c,true);busy(c,'scroll',.22)},
  ask:{q:'What happens to the vapor in a pocket as the pocket gets smaller?',a:['Its pressure goes up, but it stays cool','Its pressure and its temperature both go up','It gets squeezed into a liquid'],c:1,why:['Watch the colors. The outside pockets are blue. What color are the ones in the middle?','','It stays a vapor. It is far too hot in there to turn to liquid. That happens later, in the condenser.']},
  async play(c){c.scene({read:['low','high','hot']});await lid(c,false,900);await c.fly({at:[AT.scroll,3.6,0],yaw:-16,pitch:8,dist:7});c.tell(`Vapor comes in on the side at about ${R(clean.suctionT)}°F. It leaves the top at about ${R(clean.discharge)}°F.`);await c.wait(4600)},
  why:'<p>The motor’s work goes into the vapor. It comes out at high pressure and hot, much hotter than the air outside. That is what lets the condenser give the heat away.</p>'},

 {title:'An older way to pump',say:'<p>This is a <b>reciprocating compressor</b>. You find them in refrigerators, walk-ins and older air conditioners. It is cut down the middle. The motor is on the right, inside the same case.</p>',
  view:{at:[AT.recip+.5,2.15,0],yaw:-15,pitch:12,dist:9.9},scene:{read:[]},start(c){const u=c.data.recip.userData;load(c,clean);u.mend();u.wet(0);busy(c,'recip',.2)},
  pick:{ask:'Tap a part that slides up and down to squeeze vapor.',want:['piston','piston2'],hint:'Look inside the two cylinders on the left.',hints:{rod:'That is the connecting rod. It pushes the part you want.',rod2:'That is the connecting rod. It pushes the part you want.',crankR:'That is the crankshaft. It spins. It does not slide.',motorR:'That is the motor. It spins the crankshaft.'},list:['piston','rod','crankR','motorR','valvePlate']},
  async play(c){await c.fly({at:[AT.recip-.55,2.4,0],yaw:-8,pitch:6,dist:5.6});c.tell('On the way down, vapor comes in. On the way up, it gets squeezed and pushed out.');await c.wait(6400)},
  why:'<p>The motor spins the crankshaft. The rods turn that spinning into up and down. The two pistons are half a turn apart, so one is always filling while the other is pushing.</p>'},

 {title:'Two strips of spring steel',say:'<p>A plate caps each cylinder. Thin steel strips called <b>reeds</b> cover the holes in it. The one underneath lets vapor in. The one on top lets it out. Pressure is all that moves them.</p>',
  view:{at:[AT.recip-.7,2.72,0],yaw:-8,pitch:7,dist:3.7},scene:{read:['cyl','above'],tags:{}},start(c){const u=c.data.recip.userData;load(c,clean);u.mend();u.wet(0);busy(c);crank(c,0);c.tag('blowReed','Discharge reed',{dx:-104,dy:-64});c.tag('suckReed','Suction reed',{dx:-116,dy:26});c.refresh()},
  slide:{ask:'The left piston is at the bottom. Turn the crankshaft until the top reed lifts.',label:'Crankshaft',min:0,max:175,step:1,unit:'°',on:(v,c)=>{crank(c,v)},best:150,goal:(v,_,c)=>cyl(c).blow>.45||`The cylinder is at ${R(cyl(c).pressure)} psig. The vapor above the reed pushes down with ${R(clean.head)}, so it stays shut.`},
  async play(c){await c.wait(600);busy(c,'recip',.11);c.tell('Now watch it come back down. Once the pressure drops below the suction side, the lower reed bends open.');await c.wait(7600)},
  why:()=>`<p>The top reed stayed shut until the cylinder passed the ${R(clean.head)} psig above it. No cam and no timer opens it. If a reed bends or cracks, hot vapor slips back and that cylinder pumps very little.</p>`},

 {title:'The path through it',say:'<p>Cool vapor from the house comes in at the brass valve on the far right. Hot vapor leaves at the top. Follow the specks.</p>',
  view:{at:[AT.recip+.6,2.15,0],yaw:-12,pitch:13,dist:9.7},scene:{read:[]},start(c){const u=c.data.recip.userData;load(c,clean);u.mend();u.wet(0);busy(c,'recip',.22)},
  order:{ask:'Tap these in the order the vapor meets them.',want:['suctionR','motorR','piston','dischargeR'],hint:'Start at the brass valve on the far right and follow the specks.',hints:{piston2:'That is the second piston. It does the same job. Tap the one on the left.'},list:['dischargeR','motorR','piston','suctionR']},
  async play(c){await c.fly({at:[AT.recip+.75,1.9,0],yaw:-10,pitch:12,dist:6.8});c.tell('The cool vapor passes over the motor first and carries off its heat. When refrigerant runs low, the motor loses that cooling.');await c.wait(6000)},
  why:'<p>Suction valve, motor, cylinder, discharge valve. The vapor coming back is what keeps this motor cool. So a system low on refrigerant can overheat its own compressor.</p>'},

 {title:'How hard is it working?',say:c=>`<p><b>Compression ratio</b> compares the pressure going out with the pressure coming in. Add 14.7 to both, because a gauge reads zero while the air still pushes on it.</p><p>(${R(clean.head)} + 14.7) ÷ (${R(clean.suction)} + 14.7) = ${((R(clean.head)+14.7)/(R(clean.suction)+14.7)).toFixed(1)}</p>`,
  view:{at:[AT.recip+.6,2.45,0],yaw:-9,pitch:8,dist:7.3},scene:{read:['low','high','cr','hot']},start(c){const u=c.data.recip.userData;load(c,clean);u.mend();u.wet(0);busy(c,'recip',.25)},
  slide:{ask:'Let dirt build up on the outdoor coil until the ratio reaches 3.5 to 1.',label:'Air blocked by dirt',min:0,max:70,step:1,unit:'%',on:(v,c)=>load(c,day({condAir:1-v/100})),best:62,goal:(v,_,c)=>c.data.r.ratio>=3.45||`Head pressure is ${R(c.data.r.head)} psig and the ratio is ${c.data.r.ratio.toFixed(1)}. Let more dirt build up.`},
  async play(c){const r=c.data.r;c.tell(`The discharge line went from ${R(clean.discharge)}°F to ${R(r.discharge)}°F. Cooling fell from ${clean.tons.toFixed(1)} tons to ${r.tons.toFixed(1)}.`);await c.wait(5200)},
  why:'<p>A high ratio costs you twice. Each turn moves less vapor, and it leaves hotter. Hot enough, and the oil breaks down. A frosted indoor coil raises the ratio too, by pulling suction pressure down.</p>'},

 {title:'Work one out',say:'<p>Another system, on a milder day. The blue gauge reads <b>118 psig</b> and the red gauge reads <b>318 psig</b>.</p>',
  view:{at:[AT.recip+1.75,3.75,0],yaw:0,pitch:4,dist:3.7},scene:{read:[]},start(c){busy(c,'recip',.25);load(c,{...clean,suction:118,head:318})},
  ask:{q:'What is the compression ratio?',a:['About 2.7 to 1','200 to 1','About 2.5 to 1'],c:2,why:['That divides the gauge numbers just as they are. Add 14.7 to each one first.','That subtracts one from the other. A ratio divides them.','']},
  async play(c){c.tell('318 + 14.7 = <b>332.7</b>');await c.wait(2200);c.tell('118 + 14.7 = <b>132.7</b>');await c.wait(2200);c.tell('332.7 ÷ 132.7 = <b>2.5</b>');await c.wait(3000)},
  why:'<p>Add first, then divide. The lower the suction pressure, the more it matters. At 45 psig suction and 285 psig head the ratio is 5.0 to 1. Forget the 14.7 and you would say 6.3.</p>'},

 {title:'What it cannot squeeze',say:'<p>Something went wrong upstream. <b>Liquid</b> came back with the vapor, and now it is lying on top of the left piston. That piston is about to come up.</p>',
  view:{at:[AT.recip-.7,2.6,0],yaw:-8,pitch:7,dist:4.1},scene:{read:[]},
  async start(c){const d=c.data,u=d.recip.userData;d.reedTag=c.tag('blowReed','Discharge reed',{dx:-104,dy:-64});load(c,clean);u.mend();busy(c);d.hand=false;u.wet(0);u.go(.08);await c.wait(700);await c.go(2400,t=>{if(d.hand)return;u.go(.08+.42*t);u.wet(.36*t)})},
  slide:{ask:'Turn the crankshaft and bring the piston up.',label:'Crankshaft',min:0,max:175,step:1,unit:'°',on:(v,c)=>{const d=c.data,u=d.recip.userData;if(!d.hand){d.hand=true;u.wet(.36)}crank(c,v);if(u.at.jam>.15)u.snap(c.rig.calm)},best:155,goal:(v,_,c)=>c.data.recip.userData.broken||(cyl(c).jam>0?'The liquid has nowhere to go. A little more.':'There is still room above the liquid. Keep turning.')},
  async play(c){const u=c.data.recip.userData;if(!u.broken){c.data.hand=true;crank(c,150);u.snap(c.rig.calm)}c.data.reedTag?.remove();c.tell('The reed snapped. The liquid would not squeeze, so something had to give.');await c.fly({at:[AT.recip-.72,2.95,0],yaw:-14,pitch:16,dist:2.7});await c.wait(3000);busy(c,'recip',.24);c.tell('With no reed to stop it, hot vapor falls back in on every stroke. This cylinder pumps nothing now.');await c.wait(4600)},
  why:'<p>Liquid does not squeeze. It breaks valves, and it can wash the oil off the bearings. That is why a healthy system boils all of its liquid before the suction line and then warms the vapor a few degrees more.</p>'},

 {title:'The other end of the loop',say:'<p>The compressor raises the pressure. A <b>metering device</b> drops it. This one is a thermostatic expansion valve, or <b>TXV</b>. Warm liquid comes in at the left. A cold mix leaves for the coil on the right.</p>',
  view:{at:[AT.txv+.25,2.85,0],yaw:-8,pitch:6,dist:5.6},start(c){const u=valve(c);u.loose(false,0);u.set({bulb:55,coil:45},0);u.arrows(false);c.data.push=null;busy(c);load(c,clean)},
  pick:{ask:'Tap the part that moves in and out of the hole to let more or less through.',want:['pin','seat'],hint:'The one you want is the pointed piece in the middle, just above the green spring.',hints:{spring:'That is the spring. It only pushes the part you want.',pushrods:'Those are the pushrods. They push on the part you want.',powerHead:'That is the power head. It does the pushing, up at the top.',diaphragm:'That is the diaphragm. It does the pushing, up at the top.'},list:['pin','spring','pushrods','powerHead','trainerCoil']},
  async play(c){await c.fly({at:[AT.txv,2.6,0],yaw:-6,pitch:5,dist:2.7});await feel(c,{bulb:51},1100);c.tell('Closed.');await c.wait(1500);await feel(c,{bulb:58},1500);c.tell('Wide open. The gap is only a sliver, and the whole pressure drop happens right there.');await c.wait(3600);await feel(c,{bulb:55},900)},
  why:'<p>High-pressure liquid waits above the <b>pin</b>. It squeezes past into low pressure, and part of it flashes to vapor. That chills the rest. How far the pin opens decides how much refrigerant the coil gets.</p>'},

 {title:'Three pushes',say:'<p>The <b>bulb</b> is strapped to the pipe that leaves the coil. Its pressure pushes down on the diaphragm. Coil pressure and a spring both push back up. The pin settles where they balance.</p>',
  view:{at:[AT.txv+1.9,3.3,0],yaw:-6,pitch:6,dist:9.2},scene:{read:['sh','gap']},start(c){const u=valve(c);u.loose(false,0);u.set({bulb:52,coil:45},0);u.arrows(true);busy(c);pushes(c);c.refresh()},
  slide:{ask:'Warm the pipe at the bulb until the pin is wide open.',label:'Pipe at the bulb',min:50,max:62,step:.5,from:52,unit:'°F',digits:0,on:(v,c)=>{feel(c,{bulb:v},0);press(c)},best:60,goal:(v,_,c)=>valve(c).now.lift>=.97||`The valve is ${R(valve(c).now.lift*100)}% open.`},
  async play(c){await c.wait(1500);c.tell('More refrigerant reaches the end of the coil. That cools the pipe, and the pin settles back.');const u=valve(c),a=u.want.bulb;await c.go(3600,t=>{u.set({bulb:a+(55-a)*t},0);press(c);c.refresh()});await c.wait(2600)},
  why:'<p>A warm pipe means the coil ran out of liquid too soon, so the valve feeds more. A cool pipe means liquid is getting close to the end, so it feeds less. The result is a steady superheat, often near 10°F.</p>'},

 {title:'A loose bulb',say:'<p>The strap let go. The bulb is off the pipe now and hangs in warm air.</p>',
  view:{at:[AT.txv+.6,3.6,0],yaw:-6,pitch:6,dist:9},scene:{read:[]},async start(c){const u=valve(c);u.arrows(false);c.data.push=null;u.loose(false,0);u.set({bulb:55,coil:45},0);await c.wait(500);await u.loose(true,1100)},
  ask:{q:'What will the valve do?',a:['Open too far and send liquid toward the compressor','Close, because it lost touch with the pipe','Nothing, until someone turns the stem'],c:0,why:['','The bulb does not know it fell off. It only feels how warm it is. Is the air warmer or cooler than that pipe?','The bulb still works, and it is feeling something new. Is the air warmer or cooler than that pipe?']},
  async play(c){await c.fly({at:[AT.txv+1.9,3.3,0],yaw:-6,pitch:6,dist:9.6});await feel(c,{bulb:75},1600);c.tell('It feels warm air, so it holds the pin wide open. White bubbles mark vapor. Now there is liquid all the way out.');await c.wait(5400);const u=valve(c);await u.loose(false,1200);await feel(c,{bulb:55},1500);c.tell('Tight on the pipe, in the right spot, and insulated.');await c.wait(2400)},
  why:'<p>Always check the bulb before you blame the valve. If the valve really does need a change, make a small one and wait 10 to 15 minutes before you read it again. Quick corrections make it swing between too much and too little.</p>'},

 {title:'A hole that never changes',say:'<p>This brass piston is a <b>fixed orifice</b>. It has one small hole and nothing to adjust. The readings show the same system with each kind of metering device.</p>',
  view:{at:[AT.piston,1.8,0],yaw:-12,pitch:11,dist:6.6},scene:{read:['out2','shFix','shAuto']},start(c){busy(c);valve(c).arrows(false);valve(c).loose(false,0);valve(c).set({bulb:55},0);weather(c,75)},
  slide:{ask:'Make the day hotter until the fixed orifice is down to 10°F of superheat.',label:'Outdoor air',min:70,max:115,step:1,from:75,unit:'°F',on:(v,c)=>{weather(c,v)},best:110,goal:(v,_,c)=>R(c.data.fix.superheat)<=10||`Superheat is ${R(c.data.fix.superheat)}°F with the fixed orifice. The TXV is still at ${R(c.data.auto.superheat)}.`},
  async play(c){c.tell('Head pressure rose with the heat, so it pushed more refrigerant through the same hole. The TXV closed down a little and stayed at 10.');await c.wait(6000)},
  why:'<p>The hole stays the same size, so superheat drifts with the weather. That is why you charge this kind by a chart that uses the weather. A TXV changes its own opening and holds steady.</p>'},

 {title:'Pick the one that adapts',say:'<p>Same job, two designs. One is cheap and has nothing to wear out. The other costs more and keeps up with the weather.</p>',
  view:{at:[AT.piston+2.9,2.4,0],yaw:-4,pitch:9,dist:12.6},scene:{read:[]},start(c){busy(c);valve(c).loose(false,0);valve(c).arrows(false);valve(c).set({bulb:55,coil:45},0);weather(c,95)},
  pick:{ask:'Tap the metering device that adjusts itself.',want:['valveBody','powerHead','pin','seat','spring','pushrods','diaphragm','stem','valveBulb','capTube','equalizer','strap'],hint:'The one you want has a bulb on it.',hints:{orificeBody:'That one is a hole in a piece of brass. It cannot change.',orificePiston:'That one is a hole in a piece of brass. It cannot change.',trainerCoil:'That is the coil it feeds.'},list:['valveBody','orificePiston','trainerCoil','trainerSuction']},
  async play(c){await feel(c,{bulb:58},900);await feel(c,{bulb:55},1200);busy(c,'recip',.2);await c.fly({at:[3.7,2.3,0],yaw:-14,pitch:9,dist:24.5});c.tell('One raises the pressure. The other drops it. Everything between them depends on how well they keep up with each other.');await c.wait(4600)},
  why:'<p>The TXV feels the pipe and changes its opening. An electronic expansion valve does the same job with a sensor and a small motor. A fixed orifice does neither, so its charge has to be right.</p>'}
 ]});
})();
