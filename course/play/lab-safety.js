// needs: flow gear/service gear/copper gear/torch place
/* Brazing without getting hurt, at a brazing station. The written version is in src/course/part4.html. */
(function(){
'use strict';
const PI=Math.PI,F=(x,y,z)=>[x/12,y/12,z/12],near=(v,a,b)=>v>=a-1e-6&&v<=b+1e-6,step=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)};
const BASE={fuel:0,ox:0,green:0,valves:{ac:0,ox:0},psi:{ac:0,ox:0},heat:70,fill:0,scale:0,open:false,purge:0,line:0,capped:false,chain:1,cloth:1,minutes:0,ember:0,char:0,haze:0};
const READY={valves:{ac:.5,ox:1},psi:{ac:5,ox:5}},SIDE=['n2Body','n2Reg','n2Valve','n2Stand','n2Screw','purgeHose'];
const go=(c,n,p,ms=900,o)=>c.go(ms,c.B.tween(n,p,o)),to=(c,ms,f)=>c.go(ms,t=>{c.B.set(f(t));c.refresh()},'line');
/** Puts the whole station the way a step needs it, so any step can be opened on its own. */
function shop(c,s={}){
 const B=c.B;for(const n in B.REST)B.pose(n,s.pose?.[n]);B.set({...BASE,...s.set});B.show(['solvent','carton'],!!s.clutter);const on=!!(s.set?.purge);B.refs.n2.userData.set({valve:s.gas||on?1:0,screw:s.gas||on?.12:0,out:s.gas||on?6:0});B.refs.purge.userData.flow({on,q:1,temp:75,speed:.5});c.rig.shade();c.refresh?.()}
/** The torch held up in the open, where you can study its flame. */
const HOLD=c=>c.B.aim([4.4,45,12],[-.22,.97,.08],[1,-.2,.2]);
/** Smoke starts, then a glow, then it is out because someone was there. */
const ember=m=>step(9,18,m)*(1-step(23,27,m));

Rig.lesson({
 slug:'lab-safety',title:'Brazing safely',
 view:{at:F(6,35,0),yaw:-15,pitch:12,dist:9.2},
 reads:{line:['In the pipe',c=>c.B.now.line,0,'psig','high'],fuel:['Fuel hose',c=>c.B.now.psi.ac,1,'psig',''],oxy:['Oxygen hose',c=>c.B.now.valves.ox?c.B.now.psi.ox:0,1,'psig',''],flame:['Flame',c=>Rig.Gear.flameWord(c.B.now.ox),0,'',''],heat:['Joint',c=>c.B.now.heat,0,'°F','high'],mins:['Since the last flame',c=>c.B.now.minutes,0,'min','']},
 build(c){const b=Rig.Gear.brazing();c.B=b.userData;c.rig.add(b);c.B.attach(c.rig);shop(c,{set:{line:71,capped:'brass',cloth:0},clutter:1});Rig.place(c.rig,'shop')},
 done:'You can light it, and you can leave it.',
 end:'<p>System open, area clear, cylinders chained, extinguisher close, nitrogen flowing. Then light it. After the last flame, stay a full hour, or longer if your shop or permit says so.</p>',
 stops:[
 {title:'Are you ready to light it?',say:'<p>You are here to braze a joint in this line. The filler rods are out. The cylinders are full. The striker is on the table.</p>',
  scene:{read:['line']},start:c=>shop(c,{set:{line:71,capped:'brass',cloth:0,chain:0},clutter:1}),
  pick:{ask:'Tap the one thing that says no flame yet.',want:'lineGauge',hint:'What is inside the pipe?',hints:{line:'Right pipe. Now tap what tells you what is in it.',joint:'That is where you will braze. What is inside the pipe right now?',solvent:'That has to move, and it will. First, look at the pipe itself.',carton:'That has to move, and it will. First, look at the pipe itself.',chain:'Good eye, and it will get fixed. First, look at the pipe itself.',outCap:'That cap has to come off too. What is it holding in?'},list:['lineGauge','joint','torch','rod','striker']},
  async play(c){await c.fly({at:F(-3.4,40.6,0),yaw:-16,pitch:8,dist:1.3});c.tell('71 psig. There is still R-134a in this pipe.');await c.wait(2000);await to(c,2200,t=>({line:71*(1-t)}));c.tell('Recovered to zero. Now open the system, so it cannot build pressure.');await c.fly({at:F(8,53.4,0),yaw:-10,pitch:6,dist:1.7});c.B.set({capped:false});await c.wait(2000)},
  why:'<p>Recover the refrigerant, then open the system. A flame turns refrigerant into <b>toxic, acidic gas</b>. And a sealed pipe builds pressure when you heat it.</p>'},

 {title:'Too close to the flame',say:'<p>Sparks and hot metal travel. Anything that burns has to be at least <b>35 feet</b> away, or covered so heat cannot reach it.</p>',
  scene:{read:[]},view:{at:F(-6,30,6),yaw:-10,pitch:16,dist:6},start:c=>shop(c,{set:{cloth:0,chain:0},clutter:1}),
  pick:{ask:'Tap the one that can catch fire without a spark ever touching it.',want:'solvent',hint:'Which one gives off a vapor?',hints:{carton:'That burns, and it has to go. But a spark has to land in it first.',woodWall:'That burns, but it needs heat. What sends vapor out to meet the flame?',gloves:'Those are for you to wear.'},list:['solvent','carton','woodWall','gloves']},
  async play(c){c.tell('Its vapor drifts along the bench to the flame, and burns all the way back.');await c.wait(2400);await Promise.all([go(c,'solvent',{x:-62,y:20,z:30},1300,{lift:6}),go(c,'carton',{x:-70,z:44},1300,{lift:0})]);c.B.show(['solvent','carton'],false);await c.fly({at:F(0,50,-8),yaw:-14,pitch:8,dist:5.4});c.tell('You cannot move the wall. So you shield it.');await c.go(1300,t=>c.B.set({cloth:t}));await c.wait(1600)},
  why:'<p>Move what you can 35 feet away. Cover what you cannot with fire-resistant cloth. Check the other side of the wall too, because heat goes right through.</p>'},

 {title:'Keep them standing',say:'<p>The oxygen cylinder can hold more than <b>2,000 psi</b>. If it tips over and the valve snaps off, all of that comes out one small hole.</p>',
  scene:{read:[]},view:{at:F(36,21,2),yaw:-20,pitch:10,dist:4.6},start:c=>shop(c,{set:{chain:0}}),
  pick:{ask:'One thing on this cart is not done. Tap it.',want:'chain',hint:'What stops the cylinders from falling?',hints:{acKey:'That wrench belongs there, so anyone can shut the gas off fast.',cart:'The cart is fine. What holds the cylinders to it?'},list:['chain','acKey','acReg','oxReg','cart']},
  async play(c){await c.go(2200,t=>c.B.set({chain:t}));c.tell('Chained, and standing up. Every time, even for five minutes.');await c.wait(2200)},
  why:'<p>Acetylene has one more reason to stand. It is dissolved in a liquid inside the cylinder. Lay it down and that liquid comes out too. In storage, keep oxygen <b>20 feet</b> from fuel gas, or behind a fire-rated wall 5 ft high.</p>'},

 {title:'The nut that turns backward',say:'<p>Mix up these two hoses and you can blow up a regulator. So the fuel side got its own thread. Look at the notches cut into its nut.</p>',
  scene:{read:[]},view:{at:F(29.6,25.1,1.6),yaw:-24,pitch:12,dist:.86},start:c=>shop(c),
  ask:{q:'You want to tighten the notched fuel nut. Which way does the wrench go?',a:['Clockwise, like any other nut','Counterclockwise','Either way. Hand tight is enough.'],c:1,why:['On this one, clockwise takes it off. The notches are the warning.','','It needs a wrench, and only one direction tightens it.']},
  async play(c){c.tell('Notches mean left-hand thread. It tightens counterclockwise.');await c.go(2200,t=>{c.B.refs.acNut.rotation.x=-t*PI*1.34});await c.fly({at:F(38.5,22.4,4),yaw:-20,pitch:10,dist:3.1});c.tag('acArrest','Stops a flame running back');c.tag('oxArrest','One on this side too');await c.wait(3000)},
  why:'<p>Fuel gas: red hose, <b>left-hand</b> thread, notched nuts. Oxygen: green hose, right-hand thread. A <b>flashback arrestor</b> on each side stops a flame that tries to run back up the hose.</p>'},

 {title:'Five pounds, not fifteen',say:'<p>Open the acetylene valve slowly, <b>a turn and a half at most</b>, and leave the wrench on it. The regulator screw sets what goes down the hose. In is more. Out is less.</p>',
  scene:{read:['fuel']},view:{at:F(28.2,26.4,2.4),yaw:-10,pitch:10,dist:1.12},start:c=>shop(c,{set:{valves:{ac:.5,ox:0}}}),
  slide:{ask:'The chart for this tip says 5 psig of fuel. Set it.',label:'Regulator screw',min:0,max:20,step:.5,from:0,best:5,unit:'psig',digits:1,on(v,c){c.B.set({psi:{ac:v}})},goal:v=>near(v,4.5,5.5)||(v<4.5?'Not enough yet. Turn the screw in.':v<=15?'More than this tip needs. Back it off.':'<b>Stop.</b> You are in the red zone. Back it off.')},
  async play(c){c.B.set({psi:{ac:5}});c.tell('Red starts at 15. Acetylene is never used above it.');await c.wait(2400);await c.fly({at:F(43,27.6,3),yaw:-34,pitch:10,dist:1.6});c.scene({read:['oxy']});await to(c,2200,t=>({valves:{ox:Math.min(1,t*2)},psi:{ox:5*step(.45,1,t)}}));c.tell('Oxygen next. Then bubbles on every connection.');await c.wait(2000)},
  why:'<p>Squeezed past <b>15 psig</b>, acetylene can break apart and explode with no air and no spark. The short turn and the wrench left in place let anyone shut it off in a second.</p>'},

 {title:'Within reach',say:'<p>Goggles on, <b>shade 3 or darker</b>. Leather gloves on. Sleeves down. The area is clear and the gas is set.</p>',
  scene:{read:[]},view:{at:F(5,21.5,8),yaw:-10,pitch:15,dist:5.9},start:c=>shop(c,{set:READY}),
  pick:{ask:'Tap the one thing you must be able to grab without walking.',want:'extinguisher',hint:'What do you need if something catches?',hints:{striker:'That starts a fire. What stops one?',goggles:'Put those on first. What do you grab if something catches?',gloves:'Put those on first. What do you grab if something catches?',hood:'That helps with smoke, not with fire.'},list:['extinguisher','striker','goggles','gloves','hood']},
  async play(c){await go(c,'extinguisher',{x:11,y:0,z:19,ry:-.1},900,{lift:3});await c.fly({at:F(11,11,19),yaw:-12,pitch:10,dist:2.5});c.tell('ABC rated, needle in the green, pin in place.');await c.wait(2400);await c.fly({at:F(5,34.4,8.8),yaw:-14,pitch:24,dist:1.4});c.tell('Light the torch with a striker. Never a match or a pocket lighter.');await c.wait(2200);await c.fly({at:F(7,24,12),yaw:-12,pitch:14,dist:4.8})},
  why:'<p>A small fire grows while you look for the extinguisher. Know where it is and that it is charged. If something catches, <b>send people out and have someone call 911 first</b>. Then aim at the base of the flame. If one extinguisher does not stop it, get out.</p>'},

 {title:'Tune the flame',say:'<p>Fuel first. Open the red valve a crack, strike it, and you get a lazy orange flame that drops soot. Now add oxygen with the green valve, and watch the middle.</p>',
  scene:{read:['flame']},view:{at:F(2.6,47.3,12),yaw:-10,pitch:6,dist:.92},start(c){shop(c,{set:{...READY,fuel:1,ox:0}});c.B.pose('torch',HOLD(c))},
  slide:{ask:'Add oxygen until the soft feather shrinks into the bright cone.',label:'Green valve',min:0,max:1.4,step:.01,from:0,best:1,show:v=>Rig.Gear.flameWord(v),on(v,c){c.B.set({ox:v})},goal:v=>near(v,.94,1.07)||(v<.3?'Fuel only. Keep adding oxygen.':v<.94?'There is still a feather past the bright cone. A little more.':'Too far. Short, sharp and hissing. Back it off.')},
  async play(c){const a=c.B.now.ox;c.tell('Neutral: one clear cone, no feather.');await c.wait(2000);await to(c,900,t=>({ox:a+(.55-a)*t}));c.tell('Too much fuel: a long feather, and soot.');await c.wait(2000);await to(c,900,t=>({ox:.55+.8*t}));c.tell('Too much oxygen: short, pointed and loud. It burns the copper.');await c.wait(2200);await to(c,700,t=>({ox:1.35-.35*t}));await c.wait(700)},
  why:'<p>A <b>neutral</b> flame burns all its fuel and leaves no oxygen over to attack the copper. A hair of feather is fine. If the flame ever pops back into the torch and squeals, shut both valves at once.</p>'},

 {title:'What happens inside',say:'<p>Next you will look inside this joint, cut open. When copper gets this hot, the air inside the tube burns its surface black.</p>',
  scene:{read:['heat']},view:{at:F(2,32,0),yaw:-8,pitch:10,dist:8.6},start:c=>shop(c,{set:{...READY,open:true}}),
  pick:{ask:'Tap what should be flowing through this pipe before you heat it.',want:SIDE,hint:'The one you want has to push the air out, and it must not burn.',hints:{oxBody:'<b>Never.</b> Oxygen makes it burn harder, and oil in the pipe can explode.',oxReg:'<b>Never.</b> Oxygen makes it burn harder, and oil in the pipe can explode.',acBody:'That is fuel. You would be filling the pipe with it.',acReg:'That is fuel. You would be filling the pipe with it.'},list:['n2Body','oxBody','acBody']},
  async play(c){const B=c.B;await c.fly({at:F(2,43.9,0),yaw:-12,pitch:9,dist:.78});c.tell('First, watch what happens without it.');B.pose('torch',B.heatAt(-.3,.75,.42));B.set({fuel:1,ox:1});await to(c,3000,t=>({heat:70+1350*t,scale:step(.35,1,t)}));c.tell('Black scale. It flakes off later and plugs the metering device.');await c.wait(2800);B.set({fuel:0});await to(c,900,t=>({heat:1420*(1-t)+70,scale:1-t}));B.refs.n2.userData.set({valve:1,screw:.12,out:6});B.refs.purge.userData.flow({on:true,q:1,temp:75,speed:.5});B.set({purge:1,fuel:1});c.tell('Now with nitrogen flowing.');await to(c,3000,t=>({heat:70+1350*t}));c.tell('Same heat, bright copper.');await c.wait(2400)},
  why:'<p>A slow flow is plenty, about <b>1 to 2 psi</b>. Too much blows pinholes in the filler. Leave the far end of the pipe open so the gas has a way out, and keep it flowing until the joint cools.</p>'},

 {title:'Let the copper melt the rod',say:'<p>Warm the tube first, then the cup, and keep the flame moving. When the copper itself is hot enough, it melts the rod on contact.</p>',
  scene:{read:['heat']},view:{at:F(2,43.9,0),yaw:-12,pitch:9,dist:.74},start(c){shop(c,{set:{...READY,open:true,purge:1,fuel:1,ox:1}});c.B.pose('torch',c.B.heatAt(-.3,.75,.42));c.B.pose('rod',c.B.feedAt(.5));c.B.refs.bead.visible=false},
  slide:{ask:'Bring the joint up to where this rod flows, 1,300 to 1,500 °F.',label:'Heat in the joint',min:70,max:2000,step:10,from:70,best:1400,unit:'°F',digits:0,on(v,c){c.B.set({heat:v})},goal:v=>near(v,1300,1500)||(v<1000?'It is hot, but not hot enough to show. Keep the flame moving.':v<1300?'Dull red. The rod would only go soft and sticky.':'Too hot. Copper melts just under 2,000 °F. Pull the flame back.')},
  async play(c){const B=c.B;B.set({heat:1400});await go(c,'rod',B.feedAt(0),500,{lift:0});B.refs.bead.visible=true;c.tell('Touch the rod to the lip. The gap pulls the metal in.');await to(c,3400,t=>({fill:step(0,1,t)}));B.refs.bead.visible=false;await Promise.all([go(c,'rod',{},900),go(c,'torch',{},1000)]);B.set({fuel:0});c.tell('A thin bright ring all the way around. Let it cool with the nitrogen still on.');await to(c,2600,t=>({heat:1400-1250*t}));await c.wait(800)},
  why:'<p>Brazing means a filler that melts above <b>840 °F</b>. The thin gap draws it in, the way a paper towel draws up water. Melt the rod in the flame instead, and it only sits on top.</p>'},

 {title:'Something smells sharp',say:'<p>Another day, an older unit. Someone told you the pipe was empty. It still had some <b>R-22</b> in it. The flame turns green, and a sharp smell hits your nose.</p>',
  scene:{read:[]},view:{at:F(1,46.4,0),yaw:-12,pitch:7,dist:1.9},start(c){shop(c,{set:{...READY,fuel:1,ox:1,green:1,haze:.5,heat:1150}});c.B.pose('torch',c.B.heatAt(-.3,.9,.42))},
  ask:{q:'What do you do?',a:['Finish the joint fast','Shut the torch off and get everyone to fresh air','Hold my breath and find the leak'],c:1,why:['Every second makes more of that gas, and you are breathing it.','','You cannot hold it long enough. Some of these gases hurt your lungs hours later.']},
  async play(c){const B=c.B;B.set({fuel:0});c.tag('joint','Acid gases, some phosgene');c.tell('Flame out. Everyone out. Then get the air moving.');await c.wait(2600);await c.fly({at:F(-3,51,0),yaw:-16,pitch:5,dist:2.7});c.tag('hood','Exhaust pulls it away from your face');await to(c,2600,t=>({haze:.5*(1-t),heat:1150-900*t}));await c.wait(1800)},
  why:'<p>Flame breaks refrigerant into acid gases that can be <b>toxic in tiny amounts</b>. Phosgene can hurt your lungs up to two days later. See a doctor now, even if you feel fine. OSHA calls for exhaust fans with less than 10,000 cu ft of room per person brazing, or a ceiling under 16 ft.</p>'},

 {title:'Shut it down',say:'<p>The joint is done. A torch that is off can still have two hoses full of gas behind it, waiting for a leak and a spark.</p>',
  scene:{read:['fuel']},view:{at:F(24,28.5,3),yaw:-14,pitch:13,dist:3.5},start(c){shop(c,{set:{...READY,fuel:1,ox:1}});c.B.pose('torch',{...c.B.aim([9,41,14.5],[-.6,.8,.1],[.8,.6,.1])})},
  order:{ask:'Shut down the fuel side. Tap the three controls in order.',want:['torchValves','acKey','acScrew'],hint:'Flame out, supply off, then take the pressure off the regulator.',hints:{torch:'Right tool. Tap the valves at the back of it.',acReg:'Close. Tap the screw on the front of it.',acBody:'Close. Tap the wrench on top of it.'},list:['torchValves','acKey','acScrew']},
  async play(c){const B=c.B;await to(c,700,t=>({fuel:1-t}));c.tell('1. Torch valves. The flame goes out.');await c.wait(1500);await c.fly({at:F(28.6,25.8,2.4),yaw:-10,pitch:10,dist:1.35});await c.go(900,t=>{B.set({valves:{ac:.5*(1-t)+.03}});B.refs.acTank.userData.to(235)});c.tell('2. Cylinder valve. But the gauges have not dropped.');await c.wait(2000);c.tell('Open the torch valves again to bleed the hose. Now both read zero.');await c.go(1600,t=>{B.refs.acTank.userData.to(235*(1-t));B.refs.acOut.userData.to(5*(1-t))});B.set({valves:{ac:0}});await c.wait(1100);c.tell('3. Back the screw out, so nothing slams the regulator next time.');await to(c,1000,t=>({psi:{ac:5*(1-t)}}));await c.wait(1500)},
  why:'<p>Torch valves, cylinder valve, <b>bleed the hose</b>, screw out. Then the same on the oxygen side, one hose at a time. Makers differ on which torch valve closes first, so follow the sheet for yours.</p>'},

 {title:'The fire watch',say:'<p>The flame is out and your joint looks great. But heat went into that wall, and wood can smolder a long time before it shows.</p>',
  scene:{read:['mins']},view:{at:F(5,54,-10),yaw:-8,pitch:4,dist:4.4},start:c=>shop(c,{set:{cloth:0,open:false,fill:1}}),
  slide:{ask:'Move the clock to when you can leave.',label:'Minutes after the last flame',min:0,max:60,step:1,from:0,best:60,unit:'min',digits:0,on(v,c){c.B.set({minutes:v,ember:ember(v),char:step(9,18,v)})},goal:v=>v>=60||(v>=30?'OSHA’s legal minimum is 30. The national hot work standard asks for an hour. Stay.':v<11?'Nothing yet. That proves nothing. Keep watching.':v<=26?'<b>Look at the stud on the right.</b>':'It is out, because you were here. Not time to go yet.')},
  async play(c){c.B.set({minutes:18,ember:1,char:1});c.refresh();await c.fly({at:F(13.6,46,-12.6),yaw:-14,pitch:4,dist:1.25});c.tell('18 minutes after the flame went out. You were still here to stop it.');await c.wait(3200);await to(c,1200,t=>({minutes:18+42*t,ember:1-t}));await c.wait(600)},
  why:'<p>Stay <b>an hour</b>. That is what the national hot work standard, NFPA 51B, has asked since 2019. OSHA’s legal minimum is 30 minutes. If your shop or permit asks for longer, stay longer. Feel the wall, look behind it, and check once more before you lock up.</p>'},

 {title:'One thing is still wrong',say:'<p>A helper set up your next job while you ate. The wall is covered. The chain is on. Nitrogen is hooked up and open. But the gauge on the pipe is not at zero.</p>',
  scene:{read:['line']},view:{at:F(7,47.5,0),yaw:-13,pitch:9,dist:4.1},start:c=>shop(c,{set:{...READY,capped:true,open:false,line:6},gas:1}),
  pick:{ask:'Tap the one thing you would change before you strike a light.',want:'outCap',hint:'Follow the nitrogen. Where does it go?',hints:{lineGauge:'Good eye. With nitrogen flowing through, it would stay near zero. Something is holding the gas in. Follow it to the end.',heatCloth:'The wall is covered. That is right.',purgeHose:'It is hooked up. Now follow the gas to the other end.',chain:'The chain is on. That is right.',joint:'Clean and ready. Follow the nitrogen through it.',line:'Yes, follow it. All the way to the end.'},list:['outCap','lineGauge','heatCloth','purgeHose','joint']},
  async play(c){const B=c.B;await c.fly({at:F(11.5,54,0),yaw:-12,pitch:8,dist:1.2});c.tell('The plug is still in. Nitrogen has no way out, so the gauge came up.');await c.wait(2200);const p=B.named.outCap;await c.go(700,t=>{p.position.set(12.3+5*t,54.4-9*t*t,2*t);B.set({line:6*(1-t)});c.refresh()});B.set({capped:false,line:0});c.refresh();p.position.set(12.3,54.4,0);B.set({purge:1});B.refs.purge.userData.flow({on:true,q:1,temp:75,speed:.5});c.tell('Back to zero. Now it can flow, and now you can light the torch.');await c.wait(2200)},
  why:'<p>With the end plugged, nitrogen builds pressure and blows the melted filler right out of the joint. System open, area clear, cylinders chained, extinguisher close, nitrogen flowing. <b>Then</b> light it.</p>'}
 ]});
})();
