/* The bench, part 8: "Find the problem". Someone else did the hook-up and the vacuum is not right. Read the chart, test one thing at a time, find it and fix it.
   Each case is a short lesson for the step player. The numbers come from the same model as the rest of the bench. */
(function(){
'use strict';
const B=window.Bench,{STEPS}=B,M=B.model,um=v=>Math.round(v).toLocaleString('en-US'),index=id=>STEPS.findIndex(s=>s.id===id),micron=J=>J.S.sys.dry+J.S.sys.vapor;
const act=(c,...m)=>{for(const x of m){const r=c.J.act(...x);if(r.ok===false)(c.refused||(c.refused=[])).push(x.join(' ')+': '+r.say)}},eye=k=>c=>c.yard.eye[k],PUMPING=[['bring','evacuate'],['ball','liquid',0],['hose','blue',null],['hose','vac','pump'],['hose','gauge','system'],['ballast',1],['pump',true],['pumpValve',1],['ball','suction',1]];
/** Set the job up as the other tech left it. */
function set(c,o){const J=c.J=B.job({at:index('vac')}),S=J.S;Object.assign(S.sys,o.sys||{});act(c,...PUMPING);if(o.wet)S.pump.wet=o.wet;const list=[{t:0,m:micron(J)}],t0=S.t,log=()=>list.push({t:S.t-t0,m:micron(J)});let t=0;while(t<(o.most||60)&&micron(J)>(o.to||240)){J.run(.25);t+=.25;log();if(micron(J)<2000||o.running&&t>=8)S.pump.ballast=0}
 act(c,['ballast',0]);J.down=list;if(!o.running){act(c,['ball','suction',0],['pump',false],['hold']);J.run(10);J.up=S.test.list.slice()}c.yard.use(J);c.yard.trend=o.running?'hold':'up';c.yard.paint();return J}
/** Nitrogen on, and only up to 0 psig. Then the micron gauge can come off: no air rushes in, and pressure cannot ruin it. The knob on the regulator is set after that. */
const NITROGEN=[['pumpValve',0],['bring','nitrogen'],['ball','liquid',1],['hose','yellow','n2'],['n2valve',1],['knob','high',1]],AIR=51715*14.7,gas=(c,psig,screw)=>{const S=c.J.S;S.sys.vapor=0;S.sys.dry=AIR+51715*psig;S.n2.screw=screw};
const UP={title:'Standing test, pump off',max:2000,span:10,target:500},DOWN={title:'Microns while the pump runs',log:true,min:100,max:1e6,span:30,target:500};
/** A stop can open after the one before it, with Back, from the bar, or after a reload. c.mark names the stop the case is ready for. For any other stop the case is set up again from the first one on: was(c) makes what each stop finds when it opens. */
const staged=stops=>stops.map((s,i)=>({...s,start(c){c.yard.sweep();if(c.mark!==i){for(const x of stops.slice(0,i+1))x.was?.(c);c.yard.use(c.J)}c.mark=s.play?i:i+1;s.start?.(c)},...s.play&&{async play(c){c.mark=-1;await s.play(B.playing(c));c.mark=i+1}}}));
/** Shut off from the pump, the system in the oil case holds still. */
const cut=c=>{const y=c.J.S.sys;act(c,['ball','suction',0]);Object.assign(y,{held:y.vapor*2/M.water(y.T),gassy:y.dry})};
const JOINTS={nutHouse:['Drier flare, house side','drier'],nutUnit:['Drier flare, unit side','drier'],coreBody:['Core tool on the suction port','ports'],coreBody2:['Core tool on the liquid port','ports'],micron:['Side port for the micron gauge','ports']};
const READS={um:['Micron gauge',c=>{const v=c.yard.now.gauge;return v>20000?'Above range':um(v>9999?Math.round(v/100)*100:v)+' microns'},0,'',''],high:['Red gauge',c=>`${Math.max(0,Math.round(c.yard.now.high))} psig`,0,'','high']};
let turn=0;

B.find=(which)=>{
 let ch=null;const chart=(c,o)=>{ch?.off();ch=null;if(o){ch=B.chart(o);ch.el.classList.add('float');c.rig.host.after(ch.el);ch.set(o.list||[])}return ch};
 const list=['leak','wet','oil'],kind=list.includes(which)?which:list[turn++%list.length],E=eye,spots=Object.keys(JOINTS),bad=spots[Math.floor(Math.random()*spots.length)],where=JOINTS[bad][0],
  /* Anything on the leaking tool counts. The side port is on the suction tool, and by now the gauge is off it. */
  TOOL=['coreBody','coreValve','coreTip','coreRod'],leaky={micron:TOOL,coreBody:TOOL,coreBody2:TOOL.map(k=>k+'2')}[bad]||[bad];
 const again='<p><button type="button" class="onward" data-find="next">Another one</button></p>';
 turn=list.indexOf(kind)+1;   // Another one: the case after this one, however they came here
 /** Run it again after the fix, and show that it holds. */
 const prove=async(c,sys)=>{const J=c.J;Object.assign(J.S.sys,sys,{gassy:20000,held:.05});J.S.pump.wet=0;act(c,['ballast',0],['pump',true],['pumpValve',1],['ball','suction',1]);await c.fly(c.yard.eye.micron,800);const l=[{t:0,m:micron(J)}],t0=J.S.t;c.yard.trend='down';chart(c,{...DOWN,list:l});await c.yard.time(c,14,3600,()=>{l.push({t:J.S.t-t0,m:micron(J)});ch?.set(l)});act(c,['ball','suction',0],['pump',false],['hold']);const u=[{t:0,m:micron(J)}],t1=J.S.t;c.yard.trend='up';chart(c,{...UP,list:u});await c.yard.time(c,10,3600,()=>{u.push({t:J.S.t-t1,m:micron(J)});ch?.set(u)});c.yard.trend='hold';c.yard.paint()};
 const base={look:'studio',next:false,reads:READS,build(c){c.J=B.job();c.yard=B.yard(c.rig,c.J);c.yard.changed=()=>c.refresh();c.rig.on('pick',n=>{if(c.J.leaks&&c.step===2&&!leaky.includes(n)&&c.yard.W.n2?.visible&&/^(nut|core)/.test(n||''))c.yard.foam(n,false,1500)})},view:c=>c.yard?.eye.all};
 const read=(want,why,say)=>({title:'Read the chart',say,view:E('micron'),scene:{read:['um']},ask:{q:'What is this system telling you?',a:['Tight and dry','Still wet','Leaking'],c:want,why}});
 const CASES={
 leak:{title:'The vacuum will not hold',done:'Found it.',end:`<p>The leak was at the <b>${where.toLowerCase()}</b>. A straight climb means a leak. Nitrogen and bubbles say where.</p>${again}`,stops:staged([
  {...read(2,['Tight systems flatten out under 500. This one went right through it.','A wet system slows down and levels off. This one climbs at the same speed the whole time.',''],'<p>Another tech pulled this one down, shut the core tool and stopped the pump. Ten minutes later you walk up. Look at the chart.</p>'),was(c){set(c,{sys:{leak:120}})},start(c){chart(c,{...UP,list:c.J.up})},
   why:c=>`<p>Straight up from ${um(c.J.up[0].m)} to ${um(c.J.up.at(-1).m)}. Air is coming in at a steady rate, and it will keep coming until the system is full of it.</p>`},
  {title:'Now find it',say:'<p>You cannot find a leak with a vacuum. Air goes in without a sound. You need pressure pushing out.</p>',view:E('all'),scene:{read:['high']},start(c){chart(c)},
   ask:{q:'What do you do next?',a:['Add a little refrigerant and listen','Fill it with dry nitrogen and soap the joints','Pull the vacuum longer'],c:1,why:['Then you have to recover it all over again. Dry nitrogen costs little and you can let it go.','','Pull as long as you like. Air comes in as fast as the pump takes it out.']},
   async play(c){const from=micron(c.J),show=()=>{c.yard.paint();c.refresh()};chart(c);act(c,...NITROGEN);await c.yard.arrange(1000);await c.fly(c.yard.eye.reach,800);
    await c.go(1100,t=>{gas(c,0,.01*t);c.J.S.sys.dry=from+(AIR-from)*t;show()},'line');c.tell('That is 0 psig. Now the micron gauge can come off.');act(c,['hose','gauge',null]);await c.yard.arrange(900);await c.wait(700);
    await c.fly(c.yard.eye.n2,900);c.tell('');await c.go(2200,t=>{gas(c,250*t,.01+.615*t);show()},'line');act(c,['knob','high',0]);c.J.leaks=bad;await c.wait(400)},
   why:'<p>First only to 0 psig. Then no air rushes in when the micron gauge comes off, and it has to come off, because pressure ruins it. Then on to 250 psig, the low side limit on the data plate. If the maker’s manual gives a lower number, stop there.</p>'},
  {title:'Soap the joints',say:'<p>Soap every joint, one at a time. Good ones sit there. A leak blows bubbles.</p>',view:E('joints'),scene:{read:['high']},was(c){act(c,...NITROGEN);gas(c,0,.01);act(c,['hose','gauge',null]);gas(c,250,.625);act(c,['knob','high',0]);c.J.leaks=bad},start(c){chart(c)},
   pick:{ask:'Tap a joint to soap it. Find the one that bubbles.',want:leaky,hint:'Nothing growing there. Try the next one.',hints:Object.fromEntries(spots.filter(k=>k!==bad).map(k=>[k,`${JOINTS[k][0]}: the soap just sits there.`])),list:spots.filter(k=>k!=='micron')},
   async play(c){c.yard.foam(bad==='micron'?'coreBody':bad);await c.fly({part:bad==='micron'?'coreBody':bad,yaw:18,pitch:14,fill:.34},900);await c.wait(1500)},
   why:`<p>There it is: <b>${where.toLowerCase()}</b>. ${bad.startsWith('nut')?'Let the nitrogen out, take the flare apart and look at it. A scratch or a split means you cut it off and make a new one.':'Let the nitrogen out, then check the seal in the tool and thread it back on by hand.'}</p>`},
  {title:'Fix it and prove it',say:'<p>The joint is remade. Nothing is fixed until the test says so.</p>',view:E('all'),scene:{read:['um']},start(c){chart(c)},
   ask:{q:'What comes next?',a:['Charge it','Pressure test again, then vacuum, then the ten minute test'],c:1,why:['You opened a joint, so air got in. And you have not shown that the new joint holds.','']},
   async play(c){const J=c.J,S=J.S;c.J.leaks=null;S.sys.leak=0;c.tell('Joint remade, nitrogen back in. It holds 250 psig for fifteen minutes and nothing bubbles.');await c.fly(c.yard.eye.gauges,900);J.run(15.2);act(c,['soap'],['n2valve',0],['loose',true],['screw',0],['knob','high',1]);await c.yard.time(c,6,1600);act(c,['knob','high',0]);act(c,['bring','evacuate'],['ball','liquid',0],['hose','blue',null],['hose','vac','pump'],['hose','gauge','system']);c.tell('Nitrogen out. Now the pump goes back on.');await c.yard.arrange(900);c.tell('');await prove(c,{leak:0,free:0})},late:true,
   why:c=>`<p>Up to ${um(micron(c.J))} after ten minutes, and flat. Now it is tight and dry.</p>`}])},
 wet:{title:'It passed 500 and then it did not',done:'Dry this time.',end:`<p>Water does not leave because the gauge touched 500 once. It leaves when you give it time, a wide hose and good oil.</p>${again}`,stops:staged([
  {...read(1,['It went well past 500 before it leveled off. Tight and dry stays under.','','A leak never levels off. Look at the right end of the line.'],'<p>The last tech saw 500 on the gauge, shut the core tool and stopped the pump. This is the ten minutes after that.</p>'),was(c){set(c,{sys:{held:.75},to:500});Object.assign(c.J.S.pump,{wet:.7,oil:'milky'})},start(c){chart(c,{...UP,list:c.J.up})},
   why:c=>`<p>It climbed fast, slowed down and settled near ${um(c.J.up.at(-1).m)}. Water in the oil keeps boiling until the pressure is high enough to stop it. Then it sits there.</p>`},
  {title:'Check the pump first',say:'<p>Before you blame the system, look at your own tools. All that water went through this pump.</p>',view:E('pump'),scene:{read:['um']},start(c){chart(c)},
   pick:{ask:'Tap the place that shows you what shape the oil is in.',want:['pumpSight'],hint:'The oil shows in the little round window on the front of the pump.',list:['pumpSight','pumpBallast','pumpSwitch','micron']},
   async play(c){await c.fly({part:'pumpSight',yaw:8,pitch:6,fill:.4},900);await c.wait(1400);act(c,['oil']);await c.go(900,t=>{c.J.S.pump.wet=.7*(1-t);c.yard.paint()});await c.wait(500)},
   why:'<p>It looked like milk. That is water mixed into the oil. Wet oil gives the water right back, so the pump can never pull deep. Drain it warm and fill it with clean pump oil.</p>'},
  {title:'Then finish the job',say:'<p>Clean oil is in. The system still has water in it.</p>',view:E('vac'),was(c){act(c,['oil']);c.J.S.pump.wet=0},start(c){chart(c)},
   ask:{q:'What gets the water out?',a:['Keep pulling until it holds under 500 with the pump cut off','Add refrigerant so the drier soaks it up','Turn the pump off and let it sit'],c:0,why:['','A drier holds a few drops. It is there for what you miss, and not for this.','Off, nothing leaves. The water just waits for you.']},
   async play(c){await prove(c,{held:.05,free:0})},late:true,
   why:c=>`<p>${um(micron(c.J))} after ten minutes with the pump off, and flat. Breaking the vacuum with dry nitrogen part way and pulling again also helps, because the nitrogen carries water out with it.</p>`}])},
 oil:{title:'It gets stuck near 1,500',done:'The system was fine all along.',end:`<p>When a reading will not go down, split the job in two at the valve. Then you know which half to look at.</p>${again}`,stops:staged([
  {title:'The gauge is stuck',say:'<p>The pump has been running for half an hour. The reading stopped falling a long time ago.</p>',view:E('micron'),scene:{read:['um']},was(c){set(c,{sys:{},wet:.755,running:true,most:30})},start(c){chart(c,{...DOWN,list:c.J.down})},
   ask:{q:c=>`It is sitting at ${um(micron(c.J))} microns with the pump on. How do you find out which side is at fault?`,a:['Let it run overnight','Shut the core tool valve and watch the gauge','Swap the micron gauge'],c:1,why:['You would find the same number in the morning.','','Maybe later. First find out which half of the setup has the problem. That takes one valve.']},
   async play(c){const J=c.J;cut(c);const u=[{t:0,m:micron(J)}],t0=J.S.t;c.yard.trend='hold';chart(c,{...UP,title:'Core tool shut, system by itself',list:u});await c.yard.time(c,10,3600,()=>{u.push({t:J.S.t-t0,m:micron(J)});ch?.set(u)})},
   why:'<p>Cut off from the pump, the system holds still. Nothing is leaking in and nothing much is boiling off. So the trouble is on the other side of that valve.</p>'},
  {title:'What is left?',say:'<p>On the other side there is one hose, two fittings and a pump.</p>',view:E('pump'),was(c){cut(c);c.J.run(10)},start(c){c.J.S.pump.wet=.755;c.yard.paint();chart(c)},
   pick:{ask:'Tap what you check first.',want:['pumpSight'],hint:'What does a pump need to pull deep? Look for the window.',hints:{pumpBallast:'Good thought. An open ballast also keeps a pump from pulling deep. This one is shut. Check the oil.',hoseVac:'A loose hose fitting can do this too. Snug it, then look at the oil.'},list:['pumpSight','pumpBallast','hoseVac','pumpSwitch']},
   async play(c){await c.fly({part:'pumpSight',yaw:8,pitch:6,fill:.4},900);await c.wait(1500);act(c,['pumpValve',0],['pump',false],['oil']);await c.go(900,t=>{c.J.S.pump.wet=.755*(1-t);c.yard.paint()});await c.wait(400);await prove(c,{})},late:true,
   why:c=>`<p>Milky. The water in the oil was boiling inside the pump, and that is what the gauge was reading. Clean oil took it down, and it held at ${um(micron(c.J))}.</p>`}])}};
 return{...base,...CASES[kind],slug:'bench-find-'+kind}};
B.JOINTS=JOINTS;
})();
