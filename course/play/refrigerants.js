// needs: cycle flow gear/service gear/copper gear/a2l gear/cylinders place
/* What is in the cylinder and which rules come with it, at the counter of a supply house. The written version is in src/course/part2.html. */
(function(){
'use strict';
const F=(x,y,z)=>[x/12,y/12,z/12],mix=(a,b,t)=>a+(b-a)*t,num=v=>Math.round(v).toLocaleString('en-US'),CAR=10141,IDS=['22','410','404','32','454','290'];   // CAR: pounds of carbon dioxide from an average car in a year, EPA
/** Every part of one cylinder, so a tap anywhere on it counts. */
const every=id=>['Cylinder','Label','Valve','Port','Band','Relief','Disc'].map(k=>`c${id}${k}`).filter(k=>Rig.PARTS[k]&&!(Rig.GAS['r'+id].cls==='A1'?/Band|Relief/:/Disc/).test(k)).concat('card'+id),about=(id,t)=>Object.fromEntries(every(id).map(k=>[k,t])),each=k=>IDS.map(i=>'c'+i+k);
const BASE={old:0,burn:{a1:0,a2l:0,a3:0},eat:0,swap:0,odp:0,co2:0,at:'floor',temp:70,full:.8,tip:0,probe:0,tube:'blend',used:false,gauge:true,till:false},ZONES=['molBig','molRow','tubes','glide','house'];
/** Puts the whole counter the way a step needs it, so any step can be opened on its own. */
function shop(c,s={}){
 const B=c.B,on=s.show||['molRow','tubes','house'];B.set({...BASE,...s.set});B.show(ZONES.filter(z=>!on.includes(z)),false);B.show(on,true);c.data.h.visible=!!s.atom;c.data.h.position.set(...HOME);
 c.rig.glass(['c410Cylinder'],!!s.glass,1);c.rig.glass(['c410Label'],s.glass==='all',1);Rig.PARTS.c404Cylinder[0]=s.set?.used?'Cylinder with tape on it':'R-404A cylinder';
 // The poster would sit behind the ozone, and the ozone has nothing to do once the student is trading atoms.
 const see=(n,v)=>{const p=c.rig.part(n);if(p)p.visible=v};see('groupsChart',!on.includes('molBig'));see('ozone',!s.atom);see('carRing',!!s.ring);c.rig.shade();c.refresh?.()}
const HOME=F(-30.5,48.5,4),to=(c,ms,f,ease)=>c.go(ms,t=>{c.B.set(f(t));c.refresh()},ease||'line');
/** One spark. The flames climb at the speed each gas really burns: about 2 inches a second for R-454B and 18 for propane. */
const fire=(rig,B,id)=>rig.go(id==='a1'?1300:id==='a2l'?7800:900,t=>B.set({burn:{[id]:t>=1?0:id==='a1'?.02:Math.max(.001,t)}}),'line');

Rig.lesson({
 slug:'refrigerants',title:'Refrigerants and the rules',look:'shop',
 view:{at:F(-13,27,6),yaw:-12,pitch:9,dist:8.6},
 reads:{co2:['Same warming as',c=>num(c.B.now.co2),0,'lb of CO₂','high'],years:['Driving one car',c=>c.B.now.co2/CAR,2,'years',''],psi:['Pressure',c=>c.B.now.psi,0,'psig','high'],temp:['Cylinder',c=>c.B.now.temp,0,'°F',''],tube:['In the tube',c=>c.B.now.tubeT,0,'°F','']},
 build(c){const s=Rig.Gear.supplyHouse();c.B=s.userData;c.rig.add(s);c.B.attach(c.rig);c.data.h=Rig.Gear.atom('H',c.B.SCALE,'atomNew');c.rig.add(c.data.h);shop(c);Rig.place(c.rig,'shop',{bare:true})},
 done:'You can read a cylinder.',
 end:'<p>Read the label, not the paint. Check the safety group and the warming number. Temperature tells you the pressure. Only a scale tells you how much is left.</p>',
 stops:[
 {title:'Six gases, one color',say:'<p>This is the counter at a supply house. New refrigerant cylinders are all painted the same light gray green now. The industry agreed on it, with 2020 as the deadline.</p>',
  scene:{read:[]},start:c=>shop(c),
  pick:{ask:'Tap the part that tells you what is inside.',want:each('Label'),hint:'What is printed on it?',hints:{...Object.fromEntries(each('Cylinder').map(k=>[k,'The paint no longer tells you anything. What is printed on it?'])),c32Band:'The red band says it can burn. It does not say which gas it is.',c454Band:'The red band says it can burn. It does not say which gas it is.',c290Band:'The red band says it can burn. It does not say which gas it is.',...Object.fromEntries(IDS.map(i=>['card'+i,'That card belongs to the store. Read the cylinder itself.'])),...Object.fromEntries(each('Valve').map(k=>[k,'The valves look alike. What is printed on the cylinder?']))},list:['c410Label','c410Cylinder','c410Valve','c454Band']},
  async play(c){await c.fly({at:F(-20,13,16),yaw:-8,pitch:7,dist:5.2});c.tell('For years, many gases had their own paint color.');await to(c,1300,t=>({old:t}));await c.wait(2400);c.tell('Now there is one color. A red band means it can burn.');await to(c,1500,t=>({old:1-t}));await c.wait(1800)},
  why:'<p>Color was never proof, and old painted cylinders are still around. <b>Read the label every time</b>, and match it to the data plate on the unit.</p>'},

 {title:'Will it burn?',say:'<p>The label carries a <b>safety group</b>. The letter is toxicity: A is lower, B is higher. The number is fire. <b>1</b> shows no flame spread, <b>2L</b> burns slowly, <b>3</b> burns easily.</p>',
  view:{at:F(-11,48.2,-4),yaw:-7,pitch:5,dist:4.1},start:c=>shop(c),
  order:{ask:'Each tube holds gas, air and a spark. Tap them in order, hardest to burn first.',want:['tubeA1','tubeA2L','tubeA3'],hint:'Read the number: 1, then 2L, then 3.',on:(n,c)=>{fire(c.rig,c.B,{tubeA1:'a1',tubeA2L:'a2l',tubeA3:'a3'}[n])}},
  async play(c){await c.wait(1500);c.tell('Same spark in all three. Watch them race.');c.B.set({burn:{a1:0,a2l:0,a3:0}});await c.wait(900);await c.go(5000,t=>{const s=t*5;c.B.set({burn:{a1:s<1.3?.02:0,a2l:s/7.8,a3:s<.9?s/.9:0}})},'line');c.tell('Propane was done in a second. R-454B is still climbing.');await c.go(2600,t=>c.B.set({burn:{a2l:t<1?.64+.36*t:0}}),'line');c.tag('tubeA1','A spark, no flame',{top:true});c.tag('tubeA2L','8 seconds to the top',{top:true});c.tag('tubeA3','1 second to the top',{top:true})},
  why:'<p>A 2L flame moves less than 4 inches a second. Propane burns about nine times as fast as R-454B. A1 gases do not carry a flame, but a torch still turns them into toxic gas.</p>'},

 {title:'Look inside R-22',say:'<p>This is one molecule of R-22. The black ball is carbon. Around it sit hydrogen, fluorine and chlorine. One of those can break loose high in the sky and destroy ozone.</p>',
  view:{at:F(-40,57,-3),yaw:-10,pitch:5,dist:2.5},start:c=>shop(c,{show:['molBig','tubes','house']}),
  pick:{ask:'Tap the atom that harms ozone.',want:'atomCl',hint:'Look for the biggest one.',hints:{atomF:'Fluorine leaves ozone alone. It does make a gas last long and hold heat.',atomF2:'Fluorine leaves ozone alone. It does make a gas last long and hold heat.',atomH:'Hydrogen helps here. It lets the molecule break down sooner, lower in the sky.',atomC:'Carbon only holds the molecule together.'},list:['atomC','atomH','atomF','atomCl']},
  async play(c){await c.fly({at:F(-29,62,-3),yaw:-6,pitch:3,dist:4});c.tell('Sunlight breaks the chlorine loose.');await to(c,7200,t=>({eat:.001+t*6.999}));c.tell('One chlorine atom can destroy more than 100,000 ozone molecules.');await c.wait(2600)},
  why:'<p>Ozone high in the air blocks ultraviolet light. Chlorine takes an atom from one ozone molecule, lets it go, and moves on to the next. That is why no new R-22 has been made for use in the United States since 2020.</p>'},

 {title:'Count the green ones',say:'<p>Families are named for their atoms. A <b>CFC</b> has chlorine, fluorine and carbon. An <b>HCFC</b> has hydrogen too. An <b>HFC</b> has no chlorine at all.</p>',
  view:{at:F(-40.5,47.6,-3),yaw:-7,pitch:7,dist:3.4},start:c=>shop(c),
  order:{ask:'Tap them in order, worst for ozone first.',want:['mol12','mol22','mol32'],hint:'Count the chlorine.'},
  async play(c){c.tell('Ozone numbers: R-12 is 1. R-22 is 0.055. R-32 is 0.');await to(c,1700,t=>({odp:t}));await c.wait(2400)},
  why:'<p>The scale starts at 0 for no harm, and R-12 scores 1. R-22 scores much lower because its hydrogen lets most of it break down before it climbs that high. HFCs score 0. That does not make them harmless.</p>'},

 {title:'Take the chlorine out',say:'<p>Here is R-22 again. You want a gas that leaves ozone alone. You have one hydrogen atom to trade in.</p>',
  view:{at:F(-38,54,-1),yaw:-8,pitch:5,dist:2.7},start:c=>shop(c,{show:['molBig','tubes','house'],atom:true}),
  place:{ask:'Drag the hydrogen atom onto the atom it should replace.',tool:c=>c.data.h,spots:c=>({cl:c.B.atomAt(0,'Cl'),h:c.B.atomAt(1,'H'),f:c.B.atomAt(2,'F')}),names:{cl:'The chlorine',h:'The hydrogen',f:'The fluorine'},want:'cl',hint:'Which one harms ozone?',hints:{f:'Take that one out and the chlorine is still there.',h:'That is a hydrogen already. Nothing would change.'}},
  async play(c){const B=c.B,U=B.refs,h=c.data.h,a=h.position.clone(),b=new THREE.Vector3(...B.atomAt(0,'H')),p=U.Cl.position.clone(),k=1.09/1.76;
   await c.go(1300,t=>{U.Cl.position.set(p.x+13*t,p.y+5*t-22*t*t,p.z+3*t);const s=Math.max(0,t*1.6-.6);h.position.lerpVectors(a,b,s);U.stick[0].scale.setScalar(mix(1,k,s))});B.set({swap:1});c.tag('atomC','R-32');c.tell('One trade, and R-22 became R-32.');await c.wait(2600)},
  why:'<p>No chlorine, so its ozone number is 0. Its warming number fell from 1,810 to 675. But it has more hydrogen now, so it can burn slowly. Most new refrigerants make a trade like this one.</p>'},

 {title:'How big is one leak?',say:'<p>HFCs trap heat. One pound of R-410A warms the planet as much as <b>2,088 pounds</b> of carbon dioxide. The balloon holds that much carbon dioxide, next to a house at the same scale.</p>',
  scene:{read:['co2','years']},view:{at:F(17,44.4,-2),yaw:-12,pitch:9,dist:2.7},start:c=>{shop(c,{ring:true});c.tag('carRing','One car, one year')},
  slide:{ask:'Let R-410A leak out until it matches one car driven for a year.',label:'Leaked',min:0,max:8,step:.25,from:0,best:4.75,unit:'lb',digits:2,on:(v,c)=>{c.data.lb=v;c.B.set({co2:v*2088})},goal:v=>{const y=v*2088/CAR;return y<.95?false:y>1.08?'That is past one year. Back up a little.':true}},
  async play(c){const v=c.data.lb||5;c.tell('Many home systems hold more than that.');await c.wait(2400);c.tell(`The same leak of R-454B, warming number 465: ${num(v*465)} pounds.`);await to(c,1800,t=>({co2:v*mix(2088,465,t)}));await c.wait(2400)},
  why:'<p><b>Pounds leaked × warming number</b> = pounds of carbon dioxide. EPA says an average car gives off about 4.6 metric tons a year, or 10,100 pounds. The card in front of each cylinder shows its number.</p>'},

 {title:'What can go in a new home?',say:'<p>A homeowner is putting in a new central air conditioner. Federal rules say its refrigerant must have a warming number <b>under 700</b>. The cards show the numbers.</p>',
  scene:{read:[]},view:{at:F(-19,13.5,16),yaw:4,pitch:9,dist:7.9},start:c=>shop(c),
  pick:{ask:'Tap a cylinder that can go in the new system.',want:[...every('32'),...every('454')],hint:'Read the bottom number on each card.',hints:{...about('410','2,088 is over the limit. This is for repairs to systems that already use it.'),...about('404','3,922 is far over. This one is found in older coolers and freezers.'),...about('22','It harms ozone, and 1,810 is over the limit.'),...about('290','Only 3, but it burns easily. EPA allows propane in small self-contained room units, not in a central system.')},list:['c22Cylinder','c410Cylinder','c404Cylinder','c32Cylinder','c454Cylinder','c290Cylinder']},
  async play(c){c.mark('good',['c32Cylinder','c454Cylinder']);c.tell('675 and 465. Both are under 700, and both are A2L.');await c.wait(2200);c.mark('good',[]);await c.fly({at:F(6,17.4,17),yaw:14,pitch:14,dist:1.7});c.tell('Red band, left-hand threads.');await c.wait(2200)},
  why:'<p>Neither one can go into an old R-410A system. An A2L needs equipment made and listed for it. The threads turn the other way to help stop a mix-up.</p>'},

 {title:'Warm it up',say:c=>`<p>This R-410A cylinder rode in a cold van all night. It is 40 °F inside, and the gauge reads <b>${Math.round(Rig.cycle.psat(40))} psig</b>. The wall chart shows where it stands.</p>`,
  scene:{read:['temp','psi']},view:{at:F(33,64,-10),yaw:-7,pitch:5,dist:5.1},start:c=>shop(c,{set:{at:'bench',temp:40},glass:true}),
  slide:{ask:'Let it warm up until the pressure has doubled.',label:'Cylinder temperature',min:40,max:110,step:1,from:40,best:81,unit:'°F',on:(v,c)=>c.B.set({temp:v}),goal:(v,n,c)=>{const r=c.B.now.psi/Rig.cycle.psat(40);return r<1.93?false:r>2.15?'That is more than double. Cool it a little.':true}},
  async play(c){const v=c.B.now.temp;c.tell(`${Math.round(v)-40} degrees warmer, and twice the pressure.`);await c.wait(2400);await to(c,2400,t=>({temp:mix(v,125,t)}));c.tell('Keep every cylinder below 125 °F. Never warm one with a flame.');await c.wait(2600)},
  why:'<p>While there is liquid inside, <b>temperature sets the pressure</b>, and the chart tells you what it should be. If a gauge reads well above the chart, something else is in there. Most likely it is air.</p>'},

 {title:'Half of it is gone',say:'<p>The cylinder is at 70 °F and reads 201 psig. You use half of the liquid on a job. Then the cylinder settles back to 70 °F.</p>',
  scene:{read:['temp','psi']},view:{at:F(40,54,-3),yaw:-10,pitch:4,dist:3},start:c=>shop(c,{set:{at:'bench',temp:70},glass:'all'}),
  ask:{q:'What does the gauge read now?',a:['About 100 psig','201 psig, the same as before','More than 201 psig'],c:1,why:['Half the refrigerant does not mean half the pressure. There is still liquid in there.','','Less refrigerant cannot push harder. What sets the pressure?']},
  async play(c){c.tell('Less liquid. Same temperature. Same pressure.');await to(c,2600,t=>({full:mix(.8,.4,t)}));await c.wait(2600)},
  why:'<p>Liquid boils off to fill the space, so the pressure stays on the chart until the last drop is gone. A gauge cannot tell you how much is left. <b>Only a scale can.</b></p>'},

 {title:'A blend boils over a range',say:'<p>A <b>blend</b> is two or more refrigerants mixed together. The top tube holds R-407C, boiling from left to right at one steady pressure. The blue parts boil off first. The orange part goes last.</p>',
  scene:{read:['tube']},view:{at:F(-9,51,-4),yaw:-6,pitch:4,dist:4.48},start:c=>shop(c,{show:['glide']}),
  slide:{ask:'Slide the thermometer to where the last drop boils away.',label:'Thermometer',min:0,max:100,step:5,from:0,best:100,unit:'% along',on:(v,c)=>c.B.set({probe:v/100}),goal:v=>v>=95||(v>20?'There is still liquid there. Keep going.':false)},
  async play(c){c.tell('34 °F to 45 °F, and the pressure never changed.');await c.wait(2600);c.B.set({tube:'one',probe:0});c.refresh();c.tell('R-22 is one gas. It boils at 41 °F the whole way.');await to(c,3200,t=>({probe:t}));await c.wait(1200)},
  why:'<p>That spread is called <b>glide</b>. It is about 11 °F for R-407C, about 2 °F for R-454B and close to zero for R-410A. A blend with glide has two temperatures on the chart: the first bubble and the last drop.</p>'},

 {title:'Which way up?',say:'<p>R-410A is a blend too. Take vapor off the top, and the part that boils first leaves first, so the mix changes. Take <b>liquid</b>, and the mix stays right.</p>',
  scene:{read:[]},view:{at:F(42,48.5,-3),yaw:-10,pitch:5,dist:2.9},start:c=>shop(c,{set:{at:'bench',temp:70,gauge:false},glass:'all'}),
  turn:{ask:'Turn the cylinder until liquid is at the valve.',part:'tip',label:'Turn it over',axis:'z',turns:.5,min:0,max:180,step:5,from:0,best:180,unit:'°',on:(v,c)=>c.B.set({tip:v}),goal:v=>v>=150||(v>30?'Not yet. Look at where the liquid lies.':false)},
  async play(c){const a=c.B.now.tip;await to(c,500,t=>({tip:mix(a,180,t)}));c.tell('Liquid covers the valve now. Meter it in slowly.');await to(c,3200,t=>({full:mix(.8,.62,t)}));await c.wait(1200)},
  why:'<p>Set it upside down on a scale and weigh the charge in. Some cylinders have a tube that reaches the bottom, and those give liquid standing up. The label tells you which kind you have.</p>'},

 {title:'Who can buy it?',say:'<p>Someone without an EPA card walks up to the counter. Their car’s air conditioner is low, and they want to add refrigerant themselves.</p>',
  view:{at:F(32,44,-1),yaw:-4,pitch:9,dist:3.3},start:c=>shop(c,{show:[],set:{at:'bench',gauge:false,till:true}}),
  pick:{ask:'Tap the one thing you can sell them.',want:'can134',hint:'The one you want is small, and it is made for a car.',hints:{...about('454','You need a Section 608 card to buy a cylinder like this.'),...about('32','You need a Section 608 card to buy a cylinder like this.'),...about('404','You need a Section 608 card to buy a cylinder like this.'),...about('410','You need a Section 608 card to buy a cylinder like this.'),...about('22','You need a Section 608 card to buy a cylinder like this.'),...about('290','Propane is not made for a car’s air conditioner. What is?'),recBody:'That is an empty for used refrigerant. What is made for a car?'},list:['c454Cylinder','can134','c410Cylinder']},
  async play(c){await c.fly({at:F(32.6,41.5,3),yaw:-8,pitch:8,dist:1.35});c.tell('12 ounces, with a valve that seals itself.');await c.wait(2600)},
  why:'<p>Since 2018 it takes an EPA certification to buy HFCs. The exception is a can of <b>2 pounds or less</b> for a car, with a self-sealing valve.</p><p><b>Legal to buy is not the same as safe to use.</b> Low side port only, goggles and gloves on, clear of the belt and the fan. Never let the can get hot. A low system has a leak, so a certified shop is the better answer.</p>'},

 {title:'Something is wrong on this deck',say:'<p>The truck is back from a job. A helper took refrigerant out of an old system and found something to put it in. Look at every cylinder.</p>',
  view:{at:F(-12,14,16),yaw:-6,pitch:8,dist:8.6},start:c=>shop(c,{set:{used:true}}),
  pick:{ask:'Tap the one that should not be here.',want:every('404').filter(k=>k!=='card404'),hint:'Look for a cylinder with no factory label.',hints:{...about('22','That one has its factory label. Keep looking.'),...about('410','That one has its factory label. Keep looking.'),...about('32','That one has its factory label. Keep looking.'),...about('454','That one has its factory label. Keep looking.'),...about('290','That one has its factory label. Keep looking.'),recBody:'Gray with a yellow top is a recovery cylinder. That one is made to be filled again.'},list:['c22Cylinder','c410Cylinder','c404Cylinder','c454Cylinder','recBody']},
  async play(c){await c.fly({at:F(-20,13,16),yaw:-10,pitch:6,dist:2});c.tell('A disposable cylinder, filled a second time. It was made to be filled once.');await c.wait(2800);await c.fly({at:F(36,14,16),yaw:-14,pitch:8,dist:2.6});c.tell('Used refrigerant goes in one of these: gray, with a yellow top.');await c.wait(2600)},
  why:'<p>Federal law forbids hauling a disposable cylinder that has been refilled. The fine can reach $500,000, with up to 5 years in prison. When one is empty, recover what is left, then scrap it so nobody can fill it. From 2028, an HFC cylinder has to go to someone who can empty it, or a certified tech pulls it to 15 inches of mercury vacuum and signs for it.</p>'}
 ]});
})();
