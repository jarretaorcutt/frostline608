// needs: gear/people place gear/osha-tight-space
/* Before you climb in: tell when a tight space needs a permit, and stop a deadly entry. A lesson of the OSHA 30 tutor, for both courses. */
(function(){
'use strict';
const F=(x,y,z)=>[x/12,y/12,z/12],near=(v,a,b)=>v>=a-1e-6&&v<=b+1e-6,ease=t=>t*t*(3-2*t);
const BASE={scene:'vault',cut:1,lid:0,rail:1,tripod:0,truck:0,paint:0,signs:0,hung:0,probe:null,spots:0,mins:null,meter:0,seen:0,fan:null,duct:0,haze:0,sam:null,noor:null,luis:null,ben:null,line:null,crank:0,permit:0,board:0,v1:1,v2:1,bleed:0,locks:0,puff:0,hatch:0};
const put=(c,s={})=>{c.S.set({...BASE,...s});c.place?.hide('front',!!c.S.now.cut);c.rig.shade();c.refresh?.()};
const snap=(c,v)=>{c.S.set(v);c.rig.shade();c.refresh?.()};
/** Move numbers from where they are to where they should be. */
const to=(c,ms,v)=>{const a={};for(const k in v)a[k]=Array.isArray(v[k])?c.S.now[k].slice():c.S.now[k];return c.go(ms,t=>{const e=ease(t),o={};for(const k in v)o[k]=Array.isArray(v[k])?v[k].map((q,i)=>a[k][i]+(q-a[k][i])*e):a[k]+(v[k]-a[k])*e;c.S.set(o);c.refresh()},'line').then(()=>c.rig.shade())};
const CLEAN=F(-104,0,-52),HOME=F(-4,0,-14),SAM=[0,-36,.15],NOOR=[70,-62,-.75],LUIS=[140,-64,-.35];

Rig.lesson({
 slug:'tight-space',title:'Before you climb in',watch:'Watch what happens.',
 view:{at:F(0,-20,-60),yaw:-14,pitch:20,dist:26},
 reads:{o2:['Oxygen',c=>c.S.air().o2,1,'%',v=>v===undefined?'':v<19.5||v>23.5?'bad':'good'],lel:['Flammable gas',c=>c.S.air().lel,0,'% LFL',v=>v===undefined?'':v>10?'bad':'good'],h2s:['Toxic gas',c=>c.S.air().h2s,0,'ppm',v=>v===undefined?'':v>=9.5?'bad':'good']},
 build(c){const g=Rig.Gear.tightYard();c.S=g.userData;c.rig.add(g);put(c);c.place=Rig.place(c.rig,'tightYard');put(c)},
 done:'You kept everybody out until the space was ready, and you got everybody out again.',
 end:'<p>On your next shift, walk your job and look for the three signs: you fit in, it is hard to get out, and it is not made to stay in. Tanks, pits, vaults, ducts, crawl spaces. For each one, ask your boss: <b>“Does this one need a permit?”</b> Until somebody who knows has checked it, nobody goes in.</p>',
 stops:[
 {title:'Three signs',say:'<p>You run a small crew in this yard. A <b>confined space</b> has three signs, and all three have to be true. You can get your whole body in. It is hard to get in or out. And it is not made for people to stay in. We cut the ground open so you can see.</p>',
  scene:{read:[]},view:{at:F(8,-8,-80),yaw:-3,pitch:17,dist:37},start:c=>put(c,{scene:'yard'}),
  pick:{ask:'Tap the one that has all three signs.',want:'tsVault',hint:'Go through the three signs, one by one.',hints:{tsShed:'You walk in and out through a door, and it is made for people.',tsCab:'It is dangerous, but you cannot get your whole body in.'},list:['tsVault','tsShed','tsCab']},
  async play(c){await c.fly({at:F(0,-46,-60),yaw:-10,pitch:19,dist:20});c.tell('One: your whole body fits in.');await c.wait(1900);c.tell('Two: one round hole, and steps in the wall. Hard to get out fast.');await c.wait(2500);c.tell('Three: nobody made it for people to stay in. All three are true.');await c.wait(2400)},
  why:'<p>A confined space is <b>big enough to get into, hard to get in or out of, and not made to stay in</b>. It does not have to be small. Tanks, pits, vaults, silos, boilers and big ducts can all be one.</p>'},

 {title:'Does it need a permit?',say:'<p>These three are all confined spaces, cut open so you can see in. One more thing decides: can something in there kill you or hurt you badly? Bad air, stuff that can bury you, walls that slope in and trap you, or any other serious danger. Then it needs a <b>permit</b>, a written OK for this one job.</p>',
  scene:{read:[]},view:{at:F(-14,14,-60),yaw:0,pitch:13,dist:47},start:c=>put(c,{scene:'three'}),
  pick:{ask:'Two of them need a permit. Tap the one that does not.',want:'tsCrawl',hint:'Read the boards. Where is nothing left that could kill you?',hints:{tsVault:'A sewer pipe can let gas in at any time.',tsHopper:'Loose sand can bury you, and the sides slope down to a small hole.'},list:['tsCrawl','tsVault','tsHopper']},
  async play(c){await c.fly({at:F(-152,34,-20),yaw:-4,pitch:13,dist:19});c.tell('Somebody who knows checked it, and found nothing that could kill you.');await c.wait(2600);await c.fly({at:F(142,74,-60),yaw:-6,pitch:20,dist:22});c.tell('Sand can bury you. That needs a permit.');await c.wait(2300);await c.fly({at:F(-14,14,-60),yaw:0,pitch:13,dist:47});c.tag('tsVault','Bad air: permit');c.tag('tsHopper','Buried or trapped: permit');c.tag('tsCrawl','No permit, as long as nothing changes');await c.wait(900)},
  why:'<p>One of these is enough: <b>bad air, or a chance of it</b>. Something that can <b>bury</b> you. A shape that can <b>trap</b> you. Or <b>any other serious danger</b>. If you bring glue, a torch or a running engine into the crawl space, it has to be checked again.</p>'},

 {title:'The sign on the hole',say:'<p>Nobody goes into Vault 3 today. But painters start in this yard this morning, and they have never been here. You have three signs in the truck.</p>',
  scene:{read:[]},view:{at:F(-2,20,-20),yaw:-6,pitch:22,dist:18.6},start:c=>put(c,{cut:0,lid:1,signs:1}),
  pick:{ask:'Tap the sign that belongs on this vault.',want:'tsSDanger',hint:'Somebody who knows nothing about vaults has to get it.',hints:{tsSCaution:'That tells them not to trip. It does not say that the air down there could kill them.',tsSNotice:'That is about a clean yard, not about a danger.'},list:['tsSCaution','tsSDanger','tsSNotice']},
  async play(c){await to(c,1600,{hung:1});c.tell('What it is, and what to do: do not enter.');await c.wait(2300);snap(c,{signs:2,noor:[84,14,-.6],ben:[40,38,.9]});await c.fly({at:F(14,28,-20),yaw:-8,pitch:18,dist:19});c.tell('Then walk over and tell the new crew, too. Do not count on the sign alone.');await c.wait(2700)},
  why:'<p>Workers near a permit space have to be told <b>that it is there, where it is and why it is dangerous</b>. A danger sign does that, or something that works just as well. And if your crew is not going in, you have to <b>keep them out</b>. A lid and a sign are a start.</p>'},

 {title:'Test before you open',say:'<p>Now somebody has to go down and change a valve. The meter stays up here, and only a hose goes in. The lid is still on. Gas can lie in layers, so one test is not enough.</p>',
  scene:{read:['o2','lel','h2s']},view:{at:F(6,-42,-50),yaw:-6,pitch:10,dist:26},start:c=>put(c,{lid:1,spots:1,haze:1,noor:[74,-46,-.9]}),
  order:{ask:'Tap the four places to test, in the order you reach them from outside.',want:['tsP0','tsP1','tsP2','tsP3'],hint:'Start outside, with the lid on. Then work your way down.',hints:{tsP1:'To get there, the lid has to come off. What can you test before that?',tsP2:'Not yet. Something comes before the middle.',tsP3:'That is the last one. Stop on the way down.'},list:['tsP0','tsP1','tsP2','tsP3'],
   on(n,c){const i=+n.slice(3);snap(c,{probe:i,lid:i?0:1})}},
  async play(c){c.tell('Three depths, three answers. At the bottom the oxygen is lowest and the toxic gas is highest.');await c.wait(3000);c.tell('And at the top there is the most gas that can burn. All three say no.');await c.wait(2600)},
  why:'<p>Test <b>from outside, before anybody goes in</b>: at the lid, at the top, in the middle and at the bottom. About every 4 feet is a good step. If you only test at the top, you miss what lies <b>at the bottom, where you will kneel</b>. Give the hose time at each stop.</p>'},

 {title:'Which line first?',say:'<p>This is the meter from the vault, with the worst number of each kind. The lines stand in no special order. You read them out, and Noor writes them down.</p>',
  scene:{read:[]},view:{at:F(98,44,-30),yaw:-6,pitch:9,dist:3.1},start:c=>put(c,{cut:0,meter:1,seen:0}),
  order:{ask:'Tap the lines in the order that you check them.',want:['tsMO2','tsMLel','tsMTox'],hint:'Think: what does the meter itself need to work right?',hints:{tsMLel:'Second. This sensor may need oxygen to read right, so something else comes first.',tsMTox:'This one comes last.'},list:['tsMO2','tsMLel','tsMTox'],
   on(n,c){snap(c,{seen:{tsMO2:1,tsMLel:2,tsMTox:3}[n]})}},
  async play(c){c.tell('17.3 percent oxygen. Too low, and it can fool the next line.');await c.wait(2400);c.tell('Then what could burn. Then what could poison you.');await c.wait(2300)},
  why:'<p><b>Oxygen, then flammable gas, then toxic gas.</b> Oxygen comes first because most meters for flammable gas need oxygen to give a true number. Fire and explosion come next, because they are the faster danger in most cases. Both OSHA rule books give the same order.</p>'},

 {title:'Where does the blower stand?',say:'<p>The air says no, so you will push fresh air down through a duct. The blower sends down whatever it takes in. Look around first: the truck is running, and a painter has opened some cans.</p>',
  scene:{read:[]},view:{at:F(-6,8,-100),yaw:-3,pitch:26,dist:37},start:c=>put(c,{cut:0,truck:1,paint:1,haze:1,fan:HOME}),
  place:{ask:'Set the blower where it takes in clean air.',tool:c=>c.S.refs.fan,home:HOME,spots:{tail:F(94,0,-150),paint:F(-116,0,-172),clean:CLEAN},names:{tail:'Behind the truck',paint:'Beside the table with the cans',clean:'On the open side of the yard'},want:'clean',grip:'Blower',hints:{tail:'It would suck in the exhaust and pump it down to Sam.',paint:'It would suck in the vapor from the thinner. That can burn, and it is bad to breathe.'}},
  async play(c){snap(c,{truck:0,paint:0,duct:1,cut:1,fan:CLEAN});c.place.hide('front',true);c.tell('Clean air here. And you had the engine turned off and the cans closed.');await c.fly({at:F(-22,-40,-60),yaw:-6,pitch:14,dist:28});await c.wait(1900);c.tell('The duct ends near the bottom, right where Sam will work.');await to(c,2600,{haze:.12});await c.wait(1500)},
  why:'<p>The air has to come from a <b>clean place</b>, and it has to reach <b>the spot where people work</b>. A duct that ends under the lid leaves the bottom as it was. The blower runs <b>until everybody is out</b>. If it stops, everybody comes up.</p>'},

 {title:'The number that says no',say:'<p>The blower runs, and nobody is down there yet. The meter shows the worst of three depths. Your permit says: <b>oxygen 19.5 to 23.5 percent, flammable gas no more than 10 percent of the LFL, toxic gas under 10 ppm.</b> LFL is the point where the gas can catch fire.</p>',
  scene:{read:['o2','lel','h2s']},view:{at:F(-18,-38,-60),yaw:-6,pitch:14,dist:28},start:c=>put(c,{fan:CLEAN,duct:1,mins:0,haze:1,noor:[74,-46,-.9]}),
  slide:{ask:'Let the blower run. Stop at the first minute when all three say yes.',label:'Blower has run',min:0,max:20,step:1,from:0,best:7,unit:'min',digits:0,on(v,c){c.S.set({mins:v,haze:Math.exp(-v/5)})},goal:v=>near(v,7,8)||(v<5?'The oxygen is still too low.':v<6?'The oxygen is fine now. But look at the flammable gas.':v<7?'Two say yes. The toxic gas still says no, because it has to be under 10.':'All three are fine here. But they were fine a little earlier.')},
  async play(c){await to(c,500,{mins:7});c.tell('Seven minutes. Two yeses would not have been enough.');await c.wait(2500);await to(c,2400,{mins:20,haze:.02});c.tell('Do not go in on the edge. Keep blowing until the numbers are good and stay good.');await c.wait(2700)},
  why:'<p><b>One no is a no.</b> With too little oxygen you can pass out, or get too weak to climb out. Over 23.5 percent, things burn much more easily. More than 10 percent of the LFL is too much gas. And every toxic gas has its own limit. Keep testing while people are inside, because air can change.</p>'},

 {title:'Close the pipe, twice',say:'<p>New job. Inez has to weld inside this boiler. It is empty and cool. But a steam pipe runs into it from the boiler next door, and that one is hot. Water and gas are already closed with steel plates.</p>',
  scene:{read:[]},view:{at:F(86,56,-120),yaw:4,pitch:11,dist:22},start:c=>put(c,{scene:'boiler',cut:0}),
  order:{ask:'Make the steam pipe safe. Start at the steam main, on the right.',want:['tsV1','tsV2','tsBleed','tsLocks'],hint:'Close, close, open the drain, lock.',hints:{tsV2:'That one too. But start at the steam main.',tsBleed:'If you open the drain now, live steam comes out. What has to be closed first?',tsLocks:'You lock them when all of them stand right.'},list:['tsV1','tsV2','tsBleed','tsLocks'],
   on(n,c){snap(c,{tsV1:{v1:0},tsV2:{v2:0},tsBleed:{bleed:1},tsLocks:{locks:1}}[n])}},
  async play(c){await c.fly({at:F(105,46,-118),yaw:4,pitch:8,dist:10});await to(c,700,{puff:1});c.tell('The steam that was trapped between the valves comes out. Keep clear of it.');await c.wait(1700);await to(c,1500,{puff:0});c.tell('Now the drain stays open. If the first valve leaks, the steam goes to the floor, not to Inez.');await c.wait(3000);await c.fly({at:F(14,56,-120),yaw:4,pitch:11,dist:22});await to(c,1300,{hatch:1});c.tell('Now the door may open. Then come the air test and the permit.');await c.wait(2200)},
  why:'<p>One closed valve can leak. So close <b>two valves, open the drain between them, and lock or tag all three</b>. That is called double block and bleed. Other strong ways are a solid steel plate in the pipe, or taking a piece of pipe out. Do it for <b>every</b> pipe: water, gas, steam, chemicals.</p>'},

 {title:'Three jobs at one hole',say:'<p>Back at Vault 3. The air is good, and the blower runs. A permit entry has three jobs. The <b>entrant</b> goes in. The <b>attendant</b> stays at the hole and watches. The <b>entry supervisor</b> checks everything and signs.</p>',
  scene:{read:[]},view:{at:F(50,38,-60),yaw:-4,pitch:12,dist:24.5},start:c=>put(c,{cut:0,tripod:1,fan:CLEAN,duct:1,sam:SAM,noor:NOOR,luis:LUIS,line:'sam',board:2,permit:2}),
  order:{ask:'Tap the entrant, then the attendant, then the supervisor.',want:['tsSam','tsNoor','tsLuis'],hint:'Look at what each of them has on or has in hand.',hints:{tsNoor:'A radio, and close to the hole. That is the one who watches.',tsLuis:'That is the one with the permit in hand.'},list:['tsSam','tsNoor','tsLuis']},
  async play(c){c.tag('tsSam','Entrant: goes in');c.tag('tsNoor','Attendant: watches');c.tag('tsLuis','Supervisor: signs');c.tell('No name for a job? Then there is no entry.');await c.wait(2800)},
  why:'<p>The <b>attendant stays outside the whole time</b>, counts who is in, keeps in touch, and does nothing else that takes their eyes off the job. They can order everybody out. Only another trained attendant can take over. One person may do more than one job if trained for each, but the attendant at the hole does not go in.</p>'},

 {title:'Nobody answers',say:'<p>Sam is down in the vault. You are the attendant today. You call on the radio, and nothing comes back. You call again. Nothing. The line hangs still. Ben runs over from the truck and wants to climb in.</p>',
  scene:{read:[]},view:{at:F(-4,30,-52),yaw:-10,pitch:24,dist:19},start:c=>put(c,{cut:0,tripod:1,fan:CLEAN,duct:1,noor:NOOR,ben:[-58,-6,2.5],line:'down',board:1,permit:3}),
  ask:{q:'What do you do?',a:['Climb down quickly and get Sam','Call the rescue team, and crank Sam up from out here','Tie a rope around Ben and send Ben down'],c:1,why:['What got Sam is still down there. Then two people need help, and nobody is left up here.','','A rope does not give Ben air to breathe. Nobody goes in without training and gear for a rescue.']},
  async play(c){await c.fly({at:F(20,44,-54),yaw:-8,pitch:16,dist:12});c.tell('Call first. It takes seconds: “Vault 3, no answer from Sam, send the team.”');await c.wait(2700);snap(c,{ben:[-104,14,2.1]});c.tell('Keep Ben back. Then crank.');await to(c,3200,{crank:7});c.tell('The harness and the line do the work. You never leave the top.');await c.wait(2700)},
  why:'<p><b>Do not go in after them.</b> Call for rescue right away, and use the winch from outside. That is what the harness and the line are for. NIOSH studied deaths in confined spaces from 1980 to 1988: <b>about 1 in 4 of the dead had gone in to help somebody else.</b></p>'},

 {title:'Before you sign',say:'<p>Now you are the entry supervisor. Sam has the harness on. The air test is good. Noor is at the hole. Everybody looks at you. With your name on this paper, Sam goes in. Read it line by line.</p>',
  scene:{read:[]},view:{at:F(104,51,-37),yaw:-6,pitch:4,dist:6.4},start:c=>put(c,{cut:0,tripod:1,fan:CLEAN,duct:1,permit:1,board:2,sam:SAM,line:'sam'}),
  pick:{ask:'Tap the line that has to be filled in before you sign.',want:'tsPRescue',hint:'Which line has a question and no answer?',hints:{tsPSign:'That one is yours, and it comes last. Something else is still empty.',tsPTest:'Numbers, a time and a name. This line is complete.',tsPAtt:'Noor has the job, by name. This line is complete.',tsPWho:'Sam goes in, by name. This line is complete.',tsPTime:'The permit is only good for the time of this job. This line is complete.'},list:['tsPSpace','tsPTime','tsPWho','tsPAtt','tsPTest','tsPRescue','tsPSign']},
  async play(c){snap(c,{permit:2});c.tell('You call them on channel 5. They answer, they are free, and they know this vault.');await c.wait(2900);snap(c,{permit:3});c.tell('Now you sign. The permit stays at the hole, where Sam can read it.');await c.wait(2600)},
  why:'<p>Your signature means that you <b>checked</b>: the tests are done, the gear is there, and <b>rescue is free and can be reached right now</b>. If a line is empty, nobody goes in. “We always call 911” is not a rescue plan. Those rescuers have to know the space and have the right gear.</p>'},

 {title:'Close it down',say:'<p>The new valve is in. Sam has come up and unhooked. The board still says IN. Lunch is waiting, and everybody wants to leave. You are the lead.</p>',
  scene:{read:[]},view:{at:F(-8,26,-50),yaw:-6,pitch:21,dist:24},start:c=>put(c,{cut:0,tripod:0,fan:CLEAN,duct:1,noor:[62,-104,-.6],sam:[-34,-160,.25],permit:3,board:1}),
  order:{ask:'Tap them in the order that closes the job.',want:['tsBoard','tsBlower','tsLid','tsPermit'],hint:'People first. Then gear, then the hole, then the paper.',hints:{tsBlower:'The blower runs until everybody is out. How do you know that they are?',tsLid:'First make sure that nobody and nothing is left down there.',tsPermit:'You cancel it when the job is really over. What is still open?'},list:['tsBoard','tsBlower','tsLid','tsPermit'],
   on(n,c){snap(c,{tsBoard:{board:2},tsBlower:{duct:0,haze:0},tsLid:{lid:1},tsPermit:{permit:4}}[n])}},
  async play(c){snap(c,{signs:2});await to(c,1400,{hung:1});c.tell('Everybody out and counted. Gear out. Hole closed. Permit canceled.');await c.wait(2700);await c.fly({at:F(104,50,-37),yaw:-6,pitch:5,dist:8});c.tell('If something went wrong, write it on the permit. The next crew learns from it.');await c.wait(2700)},
  why:'<p>The entry supervisor ends the entry and <b>cancels the permit</b> when the job is done. A canceled permit is <b>kept for at least 1 year</b>, with a note about anything that went wrong. If something comes up that the permit does not allow, everybody gets out, and that permit is over for now.</p>'}
 ]});
})();
