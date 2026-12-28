// needs: gear/people place gear/osha-con-falls
/* Six feet up: where you can fall on a building site, and what stops it. A lesson of the OSHA 10 tutor, construction. */
(function(){
'use strict';
const F=(x,y,z)=>[x/12,y/12,z/12],near=(v,a,b)=>v>=a-1e-6&&v<=b+1e-6,ease=t=>t*t*(3-2*t);
const BASE={landing:null,landRail:0,rails:[1,1,1],gate:1,newRail:null,net:0,beam:1,ladder:1,strap:1,grab:0,cover:1,screws:1,paint:1,items:0,winRail:1,tapes:0,form:0,man:null,line:null,mast:null,drop:0,block:1,plank:1,scRail:1,rescue:0,lift:0,hang:0,bin:0,crew:1,hook:0};
const put=(c,s={})=>{c.S.set({...BASE,...s});c.rig.shade();c.refresh?.()};
/** Move numbers from where they are to where they should be. */
const to=(c,ms,v)=>{const a={};for(const k in v)a[k]=c.S.now[k];return c.go(ms,t=>{const e=ease(t),o={};for(const k in v)o[k]=a[k]+(v[k]-a[k])*e;c.S.set(o);c.refresh();c.rig.shade()},'line')};
const PI=Math.PI,LAND={landing:2,crew:0},NEED=14.5;

Rig.lesson({
 slug:'con-falls',title:'Six feet up',watch:'Watch what happens.',
 view:{at:F(30,105,0),yaw:24,pitch:9,dist:42},
 reads:{top:['Top rail',c=>c.S.now.newRail??undefined,0,'in',''],mid:['Midrail',c=>c.S.now.newRail===null?undefined:c.S.now.newRail/2,1,'in',''],anchor:['Anchor',c=>c.S.now.mast??undefined,1,'ft',''],spare:['Room to spare',c=>c.S.now.mast===null?undefined:Math.max(0,c.S.now.mast-NEED),1,'ft','']},
 build(c){const g=Rig.Gear.falSite();c.S=g.userData;c.rig.add(g);put(c);Rig.place(c.rig,'falSite')},
 done:'You walked the whole site and closed every way to fall.',
 end:'<p>Do this tomorrow, before you pick up a tool. Walk your floor. Find every edge, every hole and every low window. Then ask two things: “Who is our competent person?” and “What is the rescue plan?”</p>',
 stops:[
 {title:'Three ways to stop a fall',say:'<p>First day on this site. The deck is 10 feet up. Each part of its edge has a different kind of protection. All three are allowed.</p>',
  scene:{read:[]},view:{at:F(74,130,0),yaw:16,pitch:7,dist:28},start:c=>put(c,{rails:[1,0,0],net:1,ladder:0,strap:0,man:[139,120,-34,.3],line:'srl',crew:0}),
  pick:{ask:'Two of them catch you after you fall. Tap the one that keeps you from falling at all.',want:'falRail',hint:'Which one stops you while you are still standing on the deck?',hints:{falNet:'You are already in the air when this one helps you.',falLine:'This one goes tight after you slip.',falMan:'This worker wears a harness. When does the line go tight?',falBeam:'That holds the line. Look at what stands along the edge.'},list:['falRail','falNet','falLine']},
  async play(c){await c.fly({at:F(-12,142,0),yaw:14,pitch:8,dist:12},1700);c.tell('You walk into it, and you are still on the deck.');await c.wait(2400);await c.fly({at:F(74,130,0),yaw:16,pitch:7,dist:28},1700)},
  why:'<p>A <b>guardrail</b> keeps you on the deck. A net or a harness lets you fall and then catches you. All three count under the rule. When you get to choose, stopping the fall is better than catching it.</p>'},

 {title:'The number to know',say:'<p>Carpenters, roofers, painters: every trade here works up high at some point. For most of it, one height decides when you must be protected from a fall.</p>',
  scene:{read:[]},view:{at:F(332,62,30),yaw:-14,pitch:7,dist:22},start:c=>put(c,LAND),
  slide:{ask:'Raise the landing to the height where the rule starts.',label:'Height of the landing',min:2,max:10,step:.5,from:2,best:6,unit:'ft',digits:1,on(v,c){c.S.set({landing:v});c.rig.shade()},goal:v=>near(v,6,6)||(v<6?(v===4?'That is the number in a plant or a shop. A building site has a different one.':'You could still get hurt from there. But the building site rule starts higher.'):'It started before that. Come down some.')},
  async play(c){c.S.set({landing:6});c.refresh();c.tell('6 feet. Now this edge needs protection.');await c.wait(1900);c.S.set({landRail:1});c.rig.shade();c.tell('Rails on, before anyone works up here.');await c.wait(2200)},
  why:'<p>On a building site, an open side <b>6 feet</b> or more above the next level needs protection. That is lower than the ceiling in your home.</p>'},

 {title:'Set the rail',say:'<p>The carpenters are closing the middle of this edge. The midrail moves along with the top rail, halfway up.</p>',
  scene:{read:['top','mid']},view:{at:F(73,146,0),yaw:12,pitch:6,dist:13},start:c=>put(c,{rails:[1,0,1],newRail:30}),
  slide:{ask:'Set the top rail to the right height.',label:'Top rail above the deck',min:28,max:56,step:1,from:30,best:42,unit:'in',digits:0,on(v,c){c.S.set({newRail:v});c.rig.shade()},goal:v=>near(v,39,45)||(v<39?'Your weight sits higher than that. You could tip right over it. Go up.':'Too high. The gaps get so big that you could slip through. Come down.')},
  async play(c){await to(c,700,{newRail:42});c.tell('42 inches. Halfway down, at 21, the midrail.');await c.wait(2600)},
  why:'<p>The top rail goes <b>42 inches</b> above the deck, give or take 3. The midrail goes halfway. The top rail has to take a push of 200 pounds. If you lean on it and it moves, tell someone.</p>'},

 {title:'The hole in the floor',say:'<p>The heating crew cut this hole for a duct. It drops 10 feet to a concrete slab. Someone carrying a sheet of plywood will not see it.</p>',
  scene:{read:[]},view:{at:F(52,122,-108),yaw:6,pitch:50,dist:17},start:c=>put(c,{cover:0,screws:0,paint:0,items:1,beam:0,crew:0}),
  order:{ask:'Tap three things in order: cover it, fasten it, mark it.',want:['falPly','falGun','falPaint'],list:['falPly','falGun','falPaint','falTarp','falCone'],hint:'Close the hole with something strong. Then make sure it cannot move. Then warn people.',hints:{falTarp:'It hides the hole and holds nobody. That is worse than no cover.',falCone:'A cone does not stop a foot. What could you walk on?',falHoleIn:'That is the danger. What closes it?',falPly:'That comes first. Nothing else works without it.',falGun:'You need this second. What does it fasten?',falPaint:'You need this last. There is nothing to write on yet.'},on:(n,c)=>{if(n==='falPly')to(c,900,{cover:1});if(n==='falGun')c.S.set({cover:1,screws:1});if(n==='falPaint')c.S.set({cover:1,screws:1,paint:1});c.rig.shade()}},
  async play(c){c.S.set({cover:1,screws:1,paint:1});c.rig.shade();c.tell('Strong, screwed down, and marked.');await c.fly({at:F(70,120,-108),yaw:6,pitch:42,dist:11},1500);await c.wait(1900)},
  why:'<p>A cover has to hold <b>twice the weight</b> of the people, tools and materials that could be on it. Fasten it, so wind or a boot cannot move it. Mark it <b>HOLE</b> or COVER. A skylight counts as a hole too.</p>'},

 {title:'The window that needs a rail',say:'<p>The back wall is framed. It has two window openings and a door. The ground out there is more than 10 feet down.</p>',
  scene:{read:[]},view:{at:F(72,166,-216),yaw:0,pitch:9,dist:25},start:c=>put(c,{beam:0,winRail:0,tapes:1,crew:0}),
  pick:{ask:'Tap the opening that needs a rail across it.',want:'falWinLow',hint:'How high does the wood come on your body? And what is outside?',hints:{falWinHigh:'This one stops you at the waist. Look for one that does not.',falDoor:'Look outside. There is a floor, with a rail around it.',falWall:'The wall is closed there. Tap one of the openings.'},list:['falWinLow','falWinHigh','falDoor']},
  async play(c){await c.fly({at:F(70,150,-216),yaw:8,pitch:6,dist:11},1500);c.S.set({winRail:.02});await to(c,1300,{winRail:1});c.tell('Two boards, screwed to the studs.');await c.wait(2200)},
  why:'<p>Trip here and you go out headfirst. A wall opening needs protection when the bottom of it is <b>less than 39 inches</b> above your floor and it is 6 feet or more down outside. This one is 16 inches. The other window is 44.</p>'},

 {title:'Check it before you wear it',say:'<p>This harness hangs on a dress form, with its back to you. A lanyard hangs beside it. Three things on them are bad.</p>',
  scene:{read:[]},view:{at:F(32,163,-154),yaw:-8,pitch:4,dist:6.7},start:c=>put(c,{form:1,beam:0,crew:0}),
  order:{ask:'Work from the top down and tap the three bad parts.',want:['falDring','falCut','falHookBad'],list:['falDring','falCut','falHookBad','falHookOk','falPack','falLabel'],hint:'Look for metal out of shape, torn webbing and a hook that stays open.',hints:{falHookOk:'This one snaps shut and locks. Compare it with the other one.',falPack:'It is still closed, so it has never caught anyone. That is good.',falLabel:'You can still read it. That is good.',falWeb:'Flat, clean and whole. Follow the other straps.',falLanyard:'The webbing is fine. Look at what is on its ends.',falForm:'Look at the harness on it.',falDring:'Yes, that is bad. It is the highest one, so start there.',falCut:'Yes, that is bad. Is there something higher up?',falHookBad:'Yes, that is bad. Is there something higher up?'}},
  async play(c){c.tell('One of these is enough. Hand it in and get another.');await c.wait(2800)},
  why:'<p>Look over your harness and lanyard <b>before each use</b>. Pull the webbing through your hands. Look at every ring. Snap every hook. If a part is damaged, that piece goes out of service right away.</p>'},

 {title:'Where the hook goes',say:'<p>Good harness, good fit. This worker has a full body harness on. You are standing behind them with the hook of the lanyard.</p>',
  scene:{read:[]},view:{at:F(78,167,-40),yaw:-10,pitch:5,dist:8.2},start:c=>{put(c,{man:[73,120,-44,PI],crew:0,beam:0,hook:1});c.S.hook.position.set(...F(104,168,-26));c.S.hook.rotation.set(0,0,0)},
  place:{ask:'Drag the hook to the ring that should hold them in a fall.',tool:c=>c.S.hook,home:F(104,168,-26),grip:'Snaphook',spots:c=>{const m=[73,120,-44];return{back:c.S.back(),hip:F(m[0]+7.4,m[1]+39,m[2]+.4),seat:F(m[0]-3,m[1]+39.5,m[2]+7)}},names:{back:'Ring between the shoulders',hip:'Ring on the hip',seat:'Strap around the hips'},want:'back',turn:(k,t)=>{t.rotation.x=k==='back'?.32:0},hints:{hip:'A fall would fold them sideways over that ring. Look higher.',seat:'A strap is not made for a hook, and it sits too low. Look for steel, higher up.'}},
  async play(c){c.tell('Click. Then tug on it to be sure.');await c.fly({at:F(74,170,-40),yaw:24,pitch:8,dist:5.4},1900);await c.wait(1700)},
  why:'<p>The hook goes on the ring in the <b>center of your back</b>, near your shoulders. Then a fall leaves you upright, with the force spread over your thighs, chest and shoulders. A body belt may not be used to stop a fall.</p>'},

 {title:'What do you tie to?',say:'<p>The other end of the lanyard needs an anchor. If this worker falls, all of the force ends up there.</p>',
  scene:{read:[]},view:{at:F(73,190,-6),yaw:10,pitch:3,dist:15},start:c=>put(c,{man:[73,120,-40,PI],crew:0}),
  pick:{ask:'Tap the only thing here that is a proper anchor.',want:'falAnchor',hint:'Which one was made to hold a falling person?',hints:{falRails:'It is made to stop a push of 200 pounds. A fall pulls far harder, so you may never tie to it.',falRail:'It is made to stop a push of 200 pounds. A fall pulls far harder, so you may never tie to it.',falPipe:'It carries water. A few thin straps hold it up.',falConduit:'It carries wires, and the tube is thin.',falBeam:'The steel is strong enough. But a hook does not go around a beam. What is fixed to it?'},list:['falAnchor','falRails','falPipe','falConduit']},
  async play(c){c.S.set({line:'lan'});c.rig.shade();c.tell('Hooked on, up above the shoulders.');await c.fly({at:F(73,194,-10),yaw:-16,pitch:3,dist:11},1800);await c.wait(1700)},
  why:'<p>An anchor for a fall has to hold <b>5,000 pounds</b> for each person on it. The other way is a complete system with double the strength it needs, set up and used under a qualified person. If nobody can tell you that an anchor is good, do not hook to it.</p>'},

 {title:'How much room is below?',say:'<p>A harness only helps if it stops you before the ground does. The crew tests that in the yard with a sandbag on a 6 foot lanyard. The colors add up the drop.</p>',
  scene:{read:['anchor','spare']},view:{at:F(392,118,30),yaw:-8,pitch:4,dist:31},start:c=>put(c,{mast:12,crew:0}),
  slide:{ask:'Raise the anchor until every color fits above the ground.',label:'Anchor above the ground',min:12,max:23,step:.5,from:12,best:17.5,unit:'ft',digits:1,on(v,c){c.S.set({mast:v,drop:0});c.rig.shade()},goal:v=>near(v,17.5,19)||(v<NEED?'The bag would hit the ground. Go up.':v<17.5?'It would stop just above the ground. The green part has to fit too.':'That works, but it is more than you need here. Find the lowest place where it all fits.')},
  async play(c){c.S.set({drop:0});c.tell('Let it go.');await c.wait(900);await c.go(620,t=>{c.S.set({drop:.64*t*t});c.rig.shade()},'line');await c.go(520,t=>{c.S.set({drop:.64+.36*(1-(1-t)*(1-t))});c.rig.shade()},'line');c.tell('Stopped, with room to spare.');await c.wait(2300)},
  why:'<p>OSHA allows at most <b>6 feet</b> of free fall and <b>3.5 feet</b> of slowing down. You also may not hit anything below. The 5 feet for your body and the 3 feet to spare are our numbers, not OSHA’s. The papers that come with your gear give the real ones.</p>'},

 {title:'Look over the scaffold',say:'<p>The painters want to go up. The platform is more than 13 feet above the ground. Nobody has checked this scaffold today, and three things are wrong.</p>',
  scene:{read:[]},view:{at:F(-126,106,44),yaw:24,pitch:25,dist:31},start:c=>put(c,{block:0,plank:0,scRail:0,crew:0}),
  order:{ask:'Start at the ground and go up. Tap the three faults.',want:['falBlocks','falGap','falNoRail'],list:['falBlocks','falGap','falNoRail','falPlate','falScLadder','falBrace'],hint:'First what it stands on. Then what you stand on. Then what is in front of you.',hints:{falPlate:'This leg is right: a base plate on a wide board. Check the other legs.',falScLadder:'That is the right way up. Never climb the cross braces.',falBrace:'They keep the frames square, and they are all here. Just never climb them.',falScaffold:'The frames are straight and pinned. What do they stand on?',falPlank:'These planks are good. Is one missing?',falScRail:'The rails on the ends are good. Which side has none?',falBlocks:'That is wrong too, and it is the lowest one. Start there.',falGap:'That is wrong too. First look at the ground.',falNoRail:'That is wrong too. First look lower.'},on:(n,c)=>{c.S.set(n==='falBlocks'?{block:1}:n==='falGap'?{plank:1}:{scRail:1});c.rig.shade()}},
  async play(c){c.S.set({block:1,plank:1,scRail:1});c.rig.shade();c.tell('Base plate, full platform, rails. The scaffold crew fixed it.');await c.wait(2700)},
  why:'<p>A scaffold stands on base plates and firm ground, has a full platform, and needs protection from falls when it is <b>more than 10 feet</b> up. A competent person looks for defects before every shift. Never move or fix parts yourself unless that is your trained job.</p>'},

 {title:'The ladder that ends too soon',say:'<p>This is the longest ladder that fits here. It ends right at the deck. The rails should go 3 feet past it, so you have something to hold when you step off.</p>',
  scene:{read:[]},view:{at:F(150,122,4),yaw:-34,pitch:9,dist:16},start:c=>put(c,{ladder:2,strap:0,grab:0,gate:0,man:null,crew:0}),
  ask:{q:'What makes this ladder safe to use?',a:['A coworker holds the bottom while you step off','Tie the top to something solid, and put up grab rails','Stand the ladder on a pallet, so it reaches higher'],c:1,why:['That steadies the bottom. At the top you still have nothing to hold.','','Now it stands on something that can rock. A ladder needs firm, level ground.']},
  async play(c){await c.fly({at:F(160,136,-4),yaw:-30,pitch:12,dist:10},1500);c.S.set({strap:1});c.rig.shade();c.tell('The top is tied. It cannot slide.');await c.wait(1900);c.S.set({grab:1});c.rig.shade();c.tell('And here is something to hold.');await c.wait(2200)},
  why:'<p>Rails <b>3 feet past</b> the landing are the first choice. If the ladder is not long enough for that, the top must be tied to something solid that will not bend. And there must be something to grab, like these rails.</p>'},

 {title:'After the fall',say:'<p>The rail was off here to bring in lumber. Someone fell, and the harness stopped them 10 feet below the beam. In the picture the harness is empty. In real life a person hangs there and needs to come down fast.</p>',
  scene:{read:[]},view:{at:F(86,92,40),yaw:6,pitch:6,dist:31},start:c=>put(c,{rails:[1,0,1],rescue:1,hang:1,crew:0}),
  order:{ask:'Tap in order: what was ready before work began, how you call, how they come down, where the harness goes.',want:['falPlan','falPhone','falLift','falBin'],list:['falPlan','falPhone','falLift','falBin','falLadder'],hint:'The plan comes first. It was written before anyone went up.',hints:{falLadder:'It stands too far away, and one person cannot carry another down it.',falHang:'It has to come down. First, what tells you who does what?',falPlan:'That comes first. It says who does what.',falPhone:'You need this second, right after you know the plan.',falLift:'Someone drives it over, but first call for help.',falBin:'That comes last, once the person is down.'},on:(n,c)=>{if(n==='falLift')to(c,1600,{lift:1});if(n==='falBin'){c.S.set({lift:1,hang:0,bin:1});c.rig.shade()}}},
  async play(c){c.S.set({lift:1,hang:0,bin:1});c.rig.shade();c.tell('Down, cared for, and the harness is out of use.');await c.wait(2700)},
  why:'<p>Your boss has to plan for a <b>quick rescue</b>, or be sure that people can rescue themselves. Calling 911 is part of a plan, not all of it. A harness that stopped a fall comes out of use at once. It stays out until a competent person has checked it and says it is safe to use.</p>'}
 ]});
})();
