// needs: air flow gear/indoor gear/tools gear/ducts gear/people gear/filters
/* Filters and indoor air, on the same duct system as the airflow lesson. The written version is in src/course/part5.html. */
(()=>{
let S,F;// the duct system, and the filters, specks and people added to it
const n0=x=>Math.round(x),R2=x=>Math.round(x*100)/100,at=(x,y,z)=>[x/12,y/12,z/12],GRADE=['glass','m8','m11','m13'];
/** Pressure lost across the filter, from holes 1 and 2 as a student reads them. */
const drop=n=>R2(n.before)-R2(n.after),total=n=>R2(-n.after)+R2(n.blower);
const FRESH={dirt:0,coilDirt:0,crush:0,speed:1,d1:1,d2:1,d3:1,d4:1},caught=i=>()=>{const v=F.now.gets[i];return v===null?(F.loaded==='glass'&&i===2?'under 20':'not rated'):String(n0(v))};
/** How things stand when a step begins: which filter is in, what the probes touch, and who is in the room. */
function kit(c,kind,o={}){F.door(o.door!==false);F.bin(!!o.bin);S.kit(!o.bare);S.rig.show(['blowerSwitch','holeBefore'],!o.bare);S.probe('low',o.low||null,0);S.probe('high',o.high||null,0);if(F.gap)F.short(0);F.load(kind,0);F.specks(!!o.specks);F.only(null);F.room(!!o.room);F.haze(!!o.room);F.wind(!!o.room);F.people(o.people??6);F.fresh(o.fresh??0,0);c.data.beep=false;if(o.gap)F.short(o.gap)}
const near={at:at(-17,18,0),yaw:-24,pitch:8,dist:5};

Rig.lesson({
 slug:'filters',title:'Filters and indoor air',look:'shop',view:{at:at(-24,34,0),yaw:-18,pitch:9,dist:15},
 reads:{big:['Pollen and dust',caught(2),0,'% caught',''],mid:['Mold and fine dust',caught(1),0,'% caught',''],smoke:['Smoke',caught(0),0,'% caught',''],drop:['Pressure drop across filter',(c,n)=>drop(n),2,'in. of water','high'],cfm:['Airflow','cfm',0,'cfm','low'],
  skip:['Air that skips the filter',()=>n0(F.now.share*100),0,'%','high'],fresh:['Outdoor air',()=>F.now.fresh,0,'cfm','low'],each:['For each person',()=>F.now.each,0,'cfm','low'],co2:['Carbon dioxide',()=>(Math.round(F.now.co2/10)*10).toLocaleString('en-US'),0,'ppm','high']},
 build(c){const {rig}=c;S=c.sys=Rig.Gear.ducts();rig.add(S.group);S.attach(rig);F=c.data.clean=Rig.Gear.cleanAir(S);F.on(()=>c.refresh?.());
  // The alarm blinks when it has something to say.
  const red=[];rig.part('coAlarm').traverse(m=>{if(m.isMesh&&m.material.emissive?.r>.5&&!m.material.map){m.material=m.material.clone();red.push(m.material)}});rig.tick((dt,t)=>{const k=c.data.beep?(Math.sin(t*9)>0?6:.2):.3;for(const m of red)m.emissiveIntensity=k})},
 done:'You can pick a filter, fit it, and know when it is finished.',
 end:'<p><b>Pick the rating for the job, then check what it costs.</b> A deeper or bigger filter catches the same with less pressure drop.</p><p>Filters stop specks. They do not stop gases. For stale air you need outdoor air, and for carbon monoxide you need to get out.</p>',
 stops:[
 {title:'What the air carries',say:'<p>You can see into the return duct now. The specks are drawn far bigger than life. Gold is pollen and dust. Green is mold and finer dust. The pale dots are smoke.</p>',
  scene:{set:FRESH,open:true,xray:true,air:false,read:[],hide:['filter']},view:near,start:c=>kit(c,'glass',{specks:true,bare:true}),
  pick:{ask:'Tap the part that is supposed to stop them.',want:['fGlass','filterRack'],hint:'The one you want stands between the return duct and the blower.',hints:{blower:'By the time specks reach the blower, it is too late.',blowerCab:'By the time specks reach the blower, it is too late.',returnDrop:'This duct only carries them.'},list:['fGlass','blower','returnDrop','evaporator']},
  async play(c){c.scene({read:['big','mid','smoke']});c.tell('Pick one speck and follow it. Most of them go right through.');await c.wait(5600)},
  why:'<p>This is a flat fiberglass filter, rated <b>MERV 1 to 4</b>. It catches lint and helps keep the coil clean. It does very little for the people who breathe this air.</p>'},

 {title:'Higher number, smaller specks',say:'<p><b>MERV</b> is a score for how well a filter catches specks. A higher number catches smaller ones. There are four grades to try.</p>',
  scene:{set:FRESH,open:true,xray:true,read:['big','mid','smoke']},view:near,start:c=>kit(c,'glass',{specks:true,bare:true}),
  slide:{ask:'Find the lowest grade that catches at least half of the smoke.',label:'In the rack',min:0,max:3,step:1,from:0,show:v=>['MERV 1 to 4','MERV 8','MERV 11','MERV 13'][Math.round(v)],on:v=>F.load(GRADE[Math.round(v)],500),settle:480,best:3,goal:v=>Math.round(v)===3||['Smoke sails through this one.','MERV 8 is good with dust, but smoke is not part of its score.','MERV 11 only has to catch 20% of the smoke. Go up one more.'][Math.round(v)]},
  async play(c){F.only(2);c.tell('Here is the smoke by itself. At least half of it stays on the filter.');await c.wait(5200);F.only(null)},
  why:'<p>To earn <b>MERV 13</b>, a filter has to catch at least 50% of the smoke-size specks and 85% or more of the rest. HEPA filters catch far more, but they need a fan and housing built for them.</p>'},

 {title:'Nothing is free',say:'<p>The owner wants cleaner air, so you pull out a MERV 8 and slide in a MERV 13. Both are 1 inch thick. The blower stays on the same speed.</p>',
  scene:{set:FRESH,open:true,xray:true,read:['drop','cfm']},view:{at:at(-20,28,4),yaw:-20,pitch:7,dist:7.4},start:c=>kit(c,'m8',{low:'after',high:'before'}),
  ask:{q:'What happens to the airflow?',a:['It goes up, because the air is cleaner','It stays the same','It goes down'],c:2,why:['Clean air does not push itself. Think about what the blower has to pull through now.','The blower speed stays the same. The job got harder.','']},
  async play(c){await F.load('m13',1900);c.tell(`Twice the pressure drop, and ${n0(799-c.now().cfm)} cfm less air.`);await c.wait(4400)},
  why:c=>`<p>Finer media is harder to pull air through. The drop across the filter went from 0.11 to <b>${drop(S.what({filter:'m13'})).toFixed(2)}</b>. This system had some room to spare. One that is already struggling would lose more.</p>`},

 {title:'Same rating, easier air',say:'<p>There is a way to get both. Look over the filters on the stand. The colored labels show the rating and how deep each one is.</p>',
  scene:{set:FRESH,open:false,xray:false,read:['drop','cfm']},view:{at:at(-52,20,-4),yaw:-22,pitch:11,dist:8.4},start:c=>kit(c,'m13',{low:'after',high:'before'}),
  pick:{ask:'Tap the one that catches the same specks but is easier on the blower.',want:'fDeep',hint:'Keep the rating. Look for more depth.',hints:{fM11:'This one is easier to pull through, but it catches less smoke.',fM8:'This one is easier to pull through, but it misses most of the smoke.',fGlass:'This one is the easiest to pull through, and it catches the least.',fM13:'That is the one in the rack now.'},list:['fDeep','fM11','fM8','fGlass']},
  async play(c){c.scene({open:true,xray:true});await F.load('m13deep',1900);await c.fly({at:at(-18,20,4),yaw:-24,pitch:8,dist:5.6});c.tell('Same MERV 13. Less pull, more air.');await c.wait(4000)},
  why:c=>`<p>Four inches deep means a lot more media folded into the same frame, so air creeps through every bit of it. The drop is <b>${drop(S.what({filter:'m13deep'})).toFixed(2)}</b> instead of 0.22. The rack has to be built to hold it.</p>`},

 {title:'How fast is too fast?',say:c=>`<p>Slow air gives a filter an easy job. This rack is 20 by 20 inches, which is <b>2.78 square feet</b>. It carries <b>${n0(c.now().cfm)} cfm</b>.</p>`,
  scene:{set:FRESH,open:true,xray:true,read:['cfm']},view:{at:at(-15,18,2),yaw:-40,pitch:7,dist:4.6},start:c=>kit(c,'m13deep',{specks:true,bare:true}),
  ask:{q:'How fast does air cross the face of the filter?',a:c=>[`${n0(c.now().cfm/20/1)} feet per minute`,`${n0(c.now().cfm/2.78)} feet per minute`,`${n0(c.now().cfm*2.78).toLocaleString('en-US')} feet per minute`],c:1,why:['That divides by one side of the filter. Use the area in square feet.','','That multiplies. Spreading air over more area slows it down, so divide.']},
  async play(c){c.tag(at(-13.75,28,10),`<b>${n0(c.now().cfm/2.78)}</b> feet per minute`,{cls:'live'});await c.wait(4200)},
  why:c=>`<p><b>Face speed = airflow ÷ area.</b> ${n0(c.now().cfm)} ÷ 2.78 = ${n0(c.now().cfm/2.78)}. Many homes aim for 300 or less. If it is too fast, put two filters side by side, and the speed drops by half.</p>`},

 {title:'Follow the arrow',say:'<p>Every filter has an arrow on its edge, and wire or webbing on one side. The wire holds the pleats up against the moving air. This one is about to go in backward.</p>',
  scene:{set:FRESH,open:false,xray:false,read:[]},view:{at:at(-13,18,22),yaw:-20,pitch:9,dist:5.6},start:c=>{kit(c,'m13deep',{door:false});F.pivot();F.turn(0)},
  turn:{ask:'Turn the filter until its arrow points at the blower.',part:'fDeep',axis:'y',turns:.5,back:true,min:0,max:1,step:.01,from:0,label:'Turn the filter',show:v=>v>.97?'arrow to the blower':v<.03?'arrow to the return':Math.round(v*180)+'°',on:v=>F.turn(v),best:1,goal:v=>v>=.96||'Keep going. The blower is on the right.'},
  async play(c){F.turn(1);await c.wait(300);await F.push(1000);c.tell('Arrow to the blower, wire on the side where the air leaves.');await c.wait(1800);F.door(true);c.tell('Then the door goes back on.');await c.wait(3600)},
  why:'<p>The arrow always points the way the air goes, <b>toward the blower</b>. Put in backward, the pleats have nothing behind them to hold them up.</p>'},

 {title:'The easy way around',say:'<p>Someone slid in a filter that is too short for this rack. Air takes the easy way. Watch the specks near the top.</p>',
  scene:{set:FRESH,open:true,xray:true,read:['skip','smoke']},view:{at:at(-16,21,0),yaw:-22,pitch:3,dist:4},start:c=>{kit(c,'m13',{specks:true,gap:1,bare:true});c.data.gap=c.tag(at(-13.75,27,3),'the gap',{cls:'live',dy:-40})},
  slide:{ask:'Close the gap until no air skips the filter.',label:'Gap above the filter',min:0,max:1,step:.125,from:1,show:v=>v<.01?'sealed':['','⅛','¼','⅜','½','⅝','¾','⅞','1'][Math.round(v*8)]+' inch',on:(v,c)=>{F.short(v);c.data.gap.el.style.opacity=v<.01?0:1},best:0,goal:v=>v<.01||`${n0(F.now.share*100)}% of the air still goes around.`},
  async play(c){c.tell('Now every speck has to face the filter.');await c.wait(4400)},
  why:'<p>With that 1-inch gap, 17% of the air never touched the filter, and it carried its dust straight to the coil. Use the size printed on the rack, seal the edges, and close the door.</p>'},

 {title:'When is it finished?',say:'<p>Put one probe before the filter and one after it, and the meter shows what the filter costs. This home blower is rated for 0.50 in all, with the coil and the ducts counted too. So the plan here is a new filter at <b>0.25</b>.</p>',
  scene:{set:FRESH,open:true,xray:true,read:['drop','cfm']},view:{at:at(-20,28,4),yaw:-26,pitch:7,dist:7},start:c=>kit(c,'m13deep',{low:'after',high:'before'}),
  slide:{ask:'Let it load up. Stop when it is time to change it.',label:'Dust in the filter',min:0,max:1,step:.01,from:0,key:'dirt',show:v=>Math.round(v*100)+'%',best:.41,goal:(v,n)=>drop(n)>=.245&&drop(n)<=.285||(drop(n)<.25?`The drop is ${drop(n).toFixed(2)}. It still has some life left.`:'That is past its limit. Go back a little.')},
  async play(c){c.tell(`Airflow is down to ${n0(c.now().cfm)} cfm. Time for a new one.`);await c.wait(4200)},
  why:'<p>The pressure drop tells you when. A calendar can only guess. A house with two dogs fills a filter much sooner than an empty one.</p>'},

 {title:'A full room',say:c=>`<p>Six people have been in this room all morning. The air feels stale. The meter reads <b>${(Math.round(F.now.co2/10)*10).toLocaleString('en-US')} ppm</b> of carbon dioxide. We drew the gas so you can see it.</p>`,
  scene:{set:FRESH,open:false,xray:false,read:['co2']},view:{at:at(12,43,26),yaw:-17,pitch:10,dist:21},start:c=>kit(c,'m13deep',{room:true}),
  pick:{ask:'Tap something here that can bring that number down.',want:['freshDamper','freshHandle','freshDuct','freshHood'],hint:'You need air from outside.',hints:{fDeep:'Carbon dioxide is a gas. It goes through every filter here.',fM13:'Carbon dioxide is a gas. It goes through every filter here.',filterRack:'Carbon dioxide is a gas. It goes through every filter here.',coilDoor:'Cooling the air does not take it out.',blowerDoor:'The blower only moves the same air around again.',returnGrille:'The grille only takes in the same room air again.',co2Meter:'That only measures it.'},list:['freshDamper','filterRack','coilDoor','blowerDoor']},
  async play(c){await c.fly({at:at(-60,54,0),yaw:-18,pitch:7,dist:8.4});c.tell('This duct comes from outside. Its damper is shut.');await c.wait(4200)},
  why:'<p>People breathe out <b>carbon dioxide</b>. No particle filter stops a gas. When the number keeps climbing, the room is not getting enough outdoor air for the people in it.</p>'},

 {title:'Let some in',say:'<p>The blower pulls on the return duct, so it will bring in outdoor air by itself if you open the way. The plan for this room calls for <b>90 cfm</b>.</p>',
  scene:{set:FRESH,read:['fresh','each','co2']},view:{at:at(-50,55,2),yaw:-14,pitch:7,dist:6},start:c=>{kit(c,'m13deep',{room:true});c.tag(at(-66,62,0),'from outside',{dy:-24})},
  turn:{ask:'Open the outdoor air damper until you get 90 cfm.',part:'freshHandle',axis:'z',turns:.25,back:true,min:0,max:1,step:.01,from:0,label:'Outdoor air damper',show:v=>v<.03?'shut':Math.round(v*100)+'% open',on:v=>F.fresh(v),best:.53,goal:()=>Math.abs(F.now.fresh-90)<=8||(F.now.fresh<90?'Not enough yet. Open it more.':'More than the plan calls for. Ease it back.')},
  async play(c){await c.fly({at:at(40,40,34),yaw:-14,pitch:11,dist:15});c.tell('A real room takes a while to settle. This one is sped up.');await c.wait(4600)},
  why:c=>`<p>That is about ${n0(F.now.each)} cfm for each person. The usual reference is ASHRAE Standard 62.1. It adds an amount for people to an amount for floor area, so look up the current table. Extra outdoor air has to be heated or cooled, so more is not always better.</p>`},

 {title:'The other gas',say:'<p>You are packing up when the <b>carbon monoxide</b> alarm goes off. This gas comes from fuel that does not burn all the way. You cannot see it or smell it.</p>',
  scene:{set:FRESH,read:[]},view:{at:at(46,51,22),yaw:-8,pitch:6,dist:9},start:c=>{kit(c,'m13deep',{room:true,fresh:.53});F.haze(false);c.data.beep=true},
  ask:{q:'What do you do first?',a:['Open the outdoor air damper all the way','Get everyone out, then call for help from outside','Put in a finer filter'],c:1,why:['It may still be filling the building faster than you can clear it, and you are still breathing it.','','No particle filter takes out carbon monoxide.']},
  async play(c){c.tell('Everybody out. Count heads outside.');for(let i=5;i>=0;i--){F.people(i);await c.wait(380)}await c.wait(2600)},
  why:'<p>No carbon monoxide is best. <b>A quiet alarm does not prove the air is safe.</b> If people feel ill, get everyone out and call anyway. Do not stay to look for the source, and do not go back in until the fire department says it is safe.</p>'},

 {title:'Change it right',say:'<p>Back to work. This MERV 8 is packed solid, and the 4-inch filter is waiting on the stand. Do the whole job in order.</p>',
  scene:{set:{...FRESH,dirt:.95},open:false,xray:false,read:['drop','cfm']},view:{at:at(-42,22,0),yaw:-20,pitch:9,dist:9},start:c=>kit(c,'m8',{low:'after',high:'before',bin:true}),
  order:{ask:'Tap them in order: stop the air, open the rack, take out the old filter, pick up the new one.',want:['blowerSwitch','filterDoor','fM8','fDeep'],on:n=>{if(n==='blowerSwitch')S.set({speed:0},700);if(n==='filterDoor')F.door(false);if(n==='fM8')F.toss()},hint:'The blower goes off before anything opens.',hints:{fM13:'Same rating, but only 1 inch deep. Take the deep one.',blowerDoor:'You do not need to open the blower for this.'},list:['blowerSwitch','filterDoor','fM8','fDeep','blowerDoor']},
  async play(c){await c.set({speed:0},10);if(F.tossed)await c.wait(1300);else{F.door(false);await F.toss()}await F.load('m13deep',2000);await c.set({dirt:0},10);F.door(true);c.tell('The old one is in the bin. Arrow to the blower. Door on.');await c.wait(900);await c.set({speed:1},1100);c.tell(`${n0(c.now().cfm)} cfm again.`);await c.wait(3200)},
  why:'<p>With the blower running, the dust you shake loose goes straight to the coil. Write the date and the starting pressure drop on the frame. Next time you will know how far it has come.</p>'}
 ]});
})();
