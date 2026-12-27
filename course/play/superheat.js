// needs: cycle flow gear/outdoor gear/indoor gear/tools gear/split place
/* Superheat and subcooling, at the outdoor unit with a gauge set and two pipe clamps. The written version is in src/course/part1.html. */
(()=>{
Object.assign(Rig.PARTS=Rig.PARTS||{},{gauges:['Gauge set','Blue reads low-side pressure, red reads high-side pressure. The pink ring gives the boiling temperature.'],clampLow:['Pipe clamp','Reads the temperature of the pipe it closes on.'],clampHigh:['Pipe clamp','Reads the temperature of the pipe it closes on.']});
/** Every number a student reads comes from the running system, rounded the way it shows on screen. */
const n=(c,k)=>Math.round(c.now()[k]),SH=c=>n(c,'suctionT')-n(c,'evap'),SC=c=>n(c,'seenCond')-n(c,'liquidT');
const PIPE={suction:[-3.03,.667,.625],foam:[-1.9,.667,.625],liquid:[-2.55,.475,.85]},V=(...a)=>new THREE.Vector3(...a);
/** Put the tools where they stand at a step: is the blue clamp on, are the hoses on, is the red clamp on. */
function kit(c,low,hoses,high){
 const d=c.data;d.meter('txv');d.low=d.high=hoses?1:0;d.onA=low;d.onB=high;
 d.clampA.position.set(...(low?PIPE.suction:d.rest.A));d.clampB.position.set(...(high?PIPE.liquid:d.rest.B));d.blue.position.set(...(hoses?d.port.suction:d.rest.blue));d.red.position.set(...(hoses?d.port.liquid:d.rest.red));d.lines();d.show(c.now());c.rig.shade()}
/** The marker that rides with the refrigerant. */
function bead(c,coil,s,word){
 const d=c.data,p=c.sys.along(coil,s,1);d.bead.visible=true;d.bead.position.set(...p.at);const wet=word||(p.q>=.995?'all vapor':p.q<=.005?'all liquid':'part liquid, part vapor'),t=`<b>${Math.round(p.t)}°F</b> ${wet}`;
 if(!d.beadTag)d.beadTag=c.rig.tag(()=>d.bead.position,t,{cls:'live',dy:-40});else d.beadTag.set(t);d.beadTag.top=true;d.last=[coil,s,word];c.rig.shade()}
function noBead(c){const d=c.data;d.bead.visible=d.follow=false;d.beadTag?.remove();d.beadTag=null}

Rig.lesson({
 slug:'superheat',title:'Superheat and subcooling',
 view:{at:[-3.7,1.45,.5],yaw:26,pitch:14,dist:7.2},
 build(c){
  const {rig,data:d}=c,G=Rig.Gear;c.sys=G.split({meter:'orifice',state:{meter:'txv'}});rig.add(c.sys.group);c.sys.attach(rig);Rig.place(rig,'yard');
  // Both metering devices sit in this coil. Step 11 is about a unit with a fixed orifice, all others have the valve.
  d.txv=G.txvKit();c.sys.ind.children[0].add(d.txv);d.meter=kind=>{d.txv.visible=kind==='txv';rig.part('orifice').visible=kind!=='txv'};d.meter('txv');rig.world.updateMatrixWorld(true);
  const port=(name,z)=>rig.part(name).localToWorld(V(0,.1,z)).toArray();d.port={suction:port('suctionValve',1.75),liquid:port('liquidValve',1.55)};
  // The gauge set hangs from the louvers by its hook, clear of the data plate. The clamps wait on the concrete pad, the loose hoses on the manifold.
  const box=new THREE.Box3().setFromObject(rig.part('cabinet')),g=d.gauges=G.manifold();g.userData.part='gauges';g.position.set(box.max.x-1.24,box.max.y-.72,box.max.z+.08);{const q=Rig.gear(k=>k.tube('steel',[[0,5.72,.12],[0,5.72,-1.7],[0,5,-1.7]],.09,{bend:.3}));q.userData.part='gauges';g.add(q)}rig.add(g);g.updateMatrixWorld(true);const park=n=>g.localToWorld(g.userData.park[n].clone()).toArray();
  d.rest={A:[box.max.x-1.02,.35,box.max.z+.05],B:[box.max.x-1.42,.35,box.max.z+.05],blue:park('low'),red:park('high')};
  d.clampA=G.clamp({color:'#2f7fe0'});d.clampA.userData.part='clampLow';d.clampB=G.clamp({color:'#e0442f',pipe:.1875});d.clampB.userData.part='clampHigh';
  const end=color=>Rig.gear(k=>{k.cyl('brass',.36,.95,0,0,0,{axis:'z',seg:6,bevel:.06});k.cyl('brass',.3,.6,0,0,.7,{axis:'z'});k.cyl(['rubber',{color}],.24,.8,0,0,1.2,{axis:'z'})});
  d.blue=end('#2467c9');d.red=end('#cf2f28');rig.add(d.clampA,d.clampB,d.blue,d.red);
  const from=k=>g.localToWorld(g.userData.ports[k].clone()),way={a:[0,-.16,0],b:[0,0,.16],sag:.2};
  const tail=o=>o.position.clone().add(V(0,0,.12));d.hoseA=G.hose(from('low'),V(...d.rest.blue),'#2467c9',way);d.hoseB=G.hose(from('high'),V(...d.rest.red),'#cf2f28',way);for(const h of [d.hoseA,d.hoseB]){h.userData.part='gauges';rig.add(h)}
  // Once a hose nears its port it hangs in front of the cabinet and comes around the corner to it.
  const X=box.max.x,Z=box.max.z,route={low:[[X-1.28,1.2,Z+.13],[X-.62,.72,Z+.24],[X+.1,.8,Z+.16]],high:[[X-.92,1,Z+.16],[X-.42,.42,Z+.24],[X+.1,.42,Z+.14]]},near=(o,at,a)=>THREE.MathUtils.smoothstep(1-o.position.distanceTo(V(...at)),a,1);
  // Parked, a hose hangs in its loop. In the hand it sags. Close to its port it goes around the corner.
  const lead=(h,o,n,home,to)=>{const k=near(o,home,.6),m=near(o,to,.35);h.reach(from(n),tail(o),k>m?{via:g.userData.loop(n),mix:k}:{via:route[n],mix:m})};
  d.lines=()=>{lead(d.hoseA,d.blue,'low',d.rest.blue,d.port.suction);lead(d.hoseB,d.red,'high',d.rest.red,d.port.liquid)};
  d.bead=new THREE.Mesh(new THREE.SphereGeometry(.062,24,16),new THREE.MeshBasicMaterial({color:'#fff3b0',depthTest:false,transparent:true}));d.bead.renderOrder=9;d.bead.userData={keep:true,loose:true,ghost:true};d.bead.raycast=()=>{};d.bead.visible=false;rig.add(d.bead);
  d.tagA=rig.tag(()=>d.clampA.position,'',{cls:'live',dy:-46});d.tagB=rig.tag(()=>d.clampB.position,'',{cls:'live',dy:-70});
  d.airA=1;d.airB=1;// 1 while a clamp still hangs in the outdoor air, 0 once the pipe has cooled or warmed it
  d.show=m=>{g.userData.set({low:m.suction*(d.low||0),high:m.head*(d.high||0)});const mix=(t,k)=>Math.round(t+(m.outdoor-t)*k);d.tagA.el.style.opacity=d.onA?1:0;d.tagB.el.style.opacity=d.onB?1:0;d.tagA.set(`<b>${mix(m.suctionT,d.onA?0:d.airA)}°F</b> suction line`);d.tagB.set(`<b>${mix(m.liquidT,d.onB?0:d.airB)}°F</b> liquid line`);if(d.follow)bead(c,'evaporator',c.sys.ends(m).evaporator,'last drop');else if(d.bead.visible)bead(c,...d.last)};
  c.sys.on('change',m=>d.show(m));kit(c,false,false,false)},
 done:'You can prove what is inside the pipes.',
 end:'<p><b>Superheat</b> is how far the vapor has warmed past boiling. <b>Subcooling</b> is how far the liquid has cooled past condensing. Each one needs a pressure and a pipe temperature.</p><p>Some blends boil across a range of temperatures. For those, use the dew point for superheat and the bubble point for subcooling.</p>',
 stops:[
 {title:'Which pipe?',say:'<p>This system is running. You want proof that what comes back to the compressor is all vapor. You have two pipe thermometers and a gauge set.</p>',
  scene:{set:{outdoor:95,indoor:75,wet:63,charge:1,restrict:0,meter:'txv'}},view:{at:[-2.95,1.05,.75],yaw:20,pitch:16,dist:4.8},start:c=>{noBead(c);kit(c,false,false,false)},
  place:{ask:'Drag the blue clamp onto the pipe that brings cold vapor back.',tool:c=>c.data.clampA,spots:PIPE,names:{suction:'Bare copper, big pipe',foam:'Black insulation',liquid:'Small pipe'},want:'suction',hints:{foam:'That is foam. The clamp would read the foam, not the pipe. Find bare copper.',liquid:'That small one is the liquid line, and it is warm.'}},
  async play(c){const d=c.data;d.onA=true;c.tell('The clamp settles as the pipe cools it.');await c.go(1700,t=>{const m=c.now();d.tagA.el.style.opacity=1;d.tagA.set(`<b>${Math.round(m.outdoor+(m.suctionT-m.outdoor)*t)}°F</b> suction line`)});await c.wait(1300)},
  why:c=>`<p>It reads <b>${n(c,'suctionT')}°F</b>. Clamp clean, bare pipe close to the service valve. On a real job, wrap the clamp so outdoor air does not warm it.</p>`},

 {title:'Degrees of what?',say:c=>`<p>Your helper looks over and says, “Great. That’s ${n(c,'suctionT')} degrees of superheat.”</p><p>It is not.</p>`,start:c=>{noBead(c);kit(c,true,false,false)},
  view:{at:[-3,.8,.65],yaw:12,pitch:14,dist:3},
  ask:{q:'What is the helper missing?',a:['How warm it is outside','The temperature where the refrigerant boils in the coil','How long the pipe is'],c:1,why:['Outdoor air matters when you pick a target. Superheat itself compares two temperatures of the refrigerant.','','Length does not come into it.']},
  async play(c){c.scene({open:true,xray:true,only:['feeders','evaporator','suctionOut']});await c.fly({part:'evaporator',yaw:-28,pitch:10,fill:.78});c.tell('It boils in here, all at one temperature. You cannot clamp the inside of a coil.');await c.wait(3600);c.tell('But its pressure gives that temperature away.');await c.wait(2600)},
  why:'<p>Superheat means degrees <b>past boiling</b>. So you need the boiling temperature first. You get it from the pressure.</p>'},

 {title:'Ask the pressure',say:'<p>Glasses and gloves on before you connect a hose. On a real unit, only a certified technician, or a registered apprentice with one watching the whole time, connects gauges. Blue is for the low side. Leave both hand valves closed. The gauges read anyway.</p>',start:c=>{noBead(c);kit(c,true,false,false)},
  scene:{open:false,xray:false,only:null},view:{at:[-3.62,1.38,1.05],yaw:27,pitch:12,dist:4.1},
  place:{ask:'Drag the blue hose to the port that shares the coil’s pressure.',tool:c=>{const d=c.data;d.blue.userData.pull=d.lines;return d.blue},move:t=>t.userData.pull(),spots:c=>({suction:c.data.port.suction,liquid:c.data.port.liquid}),names:{suction:'Port on the big valve',liquid:'Port on the small valve'},want:'suction',hints:{liquid:'That is the high side. It is more pressure than the blue gauge is made to read.'}},
  async play(c){const d=c.data,m=c.now();c.tell('Low side on.');await c.go(1100,t=>{d.low=t;d.show(m)});await c.wait(500);const a=d.red.position.clone(),b=V(...d.port.liquid);c.tell('Red goes on the small valve, the high side.');await c.go(1000,t=>{d.red.position.lerpVectors(a,b,t);d.lines()});await c.go(1100,t=>{d.high=t;d.show(m)});await c.fly({at:d.gauges.position.toArray().map((v,i)=>v+(i===1?.22:0)),yaw:4,pitch:3,dist:1.9});await c.wait(1800)},
  why:c=>`<p>The coil and the big pipe share one pressure, so the blue gauge is reading the evaporator: <b>${n(c,'suction')} psig</b>. Red reads the condenser: <b>${n(c,'head')} psig</b>.</p>`},

 {title:'Read the pink ring',say:'<p>Look closely at the blue gauge. The outer numbers are pressure. The pink ring inside is the temperature where R-410A boils at that pressure.</p>',start:c=>{noBead(c);kit(c,true,true,false)},
  scene:{read:['suction']},view:c=>{const p=c.data.gauges.position;return{at:[p.x-1.95/12,p.y+3.1/12,p.z],yaw:0,pitch:0,dist:.72}},
  slide:{ask:'Follow the needle to the pink ring. Set the boiling temperature.',label:'It boils at',min:0,max:80,step:1,from:72,unit:'°F',best:42,goal:(v,m)=>Math.abs(v-m.evap)<=2.5||(v>m.evap?'Lower than that. See where the needle crosses the pink ring.':'Higher than that. See where the needle crosses the pink ring.')},
  async play(c){c.scene({read:['suction','evap']});c.tell(`${n(c,'suction')} psig and ${n(c,'evap')}°F are the same place on this dial.`);await c.wait(3600)},
  why:c=>`<p>At ${n(c,'suction')} psig, R-410A boils at <b>${n(c,'evap')}°F</b>. The ring is a pressure and temperature chart printed on the gauge. Each refrigerant needs its own.</p>`},

 {title:'Past boiling',say:c=>`<p>The big pipe is <b>${n(c,'suctionT')}°F</b>. The refrigerant boils at <b>${n(c,'evap')}°F</b>.</p>`,start:c=>{noBead(c);kit(c,true,true,false)},
  scene:{read:['suctionT','evap']},view:{at:[-3.2,1.05,.75],yaw:22,pitch:14,dist:3.6},
  ask:{q:'What is the superheat?',a:c=>[`${n(c,'suctionT')}°F`,`${SH(c)}°F`,`${n(c,'suctionT')+n(c,'evap')}°F`],c:1,why:['That is the pipe temperature again. How far past boiling is it?','','Do not add them. You want how far apart they are.']},
  async play(c){c.scene({read:['suctionT','evap','superheat']});c.tell(`${n(c,'suctionT')} − ${n(c,'evap')} = ${SH(c)}`);await c.wait(3000)},
  why:c=>`<p><b>Superheat = suction line temperature − boiling temperature.</b> This vapor is ${SH(c)} degrees past boiling, so there is no liquid left in it.</p>`},

 {title:'The last drop',say:'<p>Now see where those degrees come from. The bright marker rides along with the refrigerant through the coil.</p>',start:c=>{noBead(c);kit(c,true,true,false);bead(c,'evaporator',0)},
  scene:{open:true,xray:true,only:['feeders','evaporator','suctionOut'],read:['evap','superheat']},view:{part:'evaporator',yaw:28,pitch:8,fill:.86},
  slide:{ask:'Move the marker to the first spot with no liquid left.',label:'Through the coil',min:0,max:100,step:1,from:0,show:v=>Math.round(v)+'%',on:(v,c)=>bead(c,'evaporator',v/100),best:89,goal:(v,m,c)=>{const e=c.sys.ends(m).evaporator*100;return v>=e-1.5&&v<=e+4.5?true:v<e?`Still ${Math.round(m.evap)}°F here, because liquid is still boiling.`:'It is already warmer than boiling. The liquid ran out before this spot.'}},
  async play(c){const e=c.sys.ends(c.now()).evaporator;c.tell('No liquid left. Now any heat makes the vapor warmer.');await c.wait(1500);await c.go(3200,t=>bead(c,'evaporator',e+(1-e)*t),'line');await c.wait(1500)},
  why:c=>`<p>While liquid boils, the temperature holds at ${n(c,'evap')}°F. Once the last drop is gone, it climbs. That climb is superheat.</p>`},

 {title:'The other end',say:'<p>The second check is on the liquid going to the house. It should be cooler than the temperature where it condensed. That is <b>subcooling</b>, and it shows the pipe is full of liquid.</p>',start:c=>{noBead(c);kit(c,true,true,false)},
  scene:{open:false,xray:false,only:null,read:['head']},view:{at:[-2.7,.8,.8],yaw:16,pitch:18,dist:3.7},
  pick:{ask:'Tap the pipe where you would measure subcooling.',want:['lineLiquid','liquidValve'],hint:'The one you want is the small one.',hints:{lineSuction:'That is where you measured superheat.',suctionValve:'That valve is on the vapor side.'},list:['lineLiquid','lineSuction','coil','cabinet']},
  async play(c){const d=c.data,a=d.clampB.position.clone(),b=V(...PIPE.liquid);await c.go(900,t=>{d.clampB.position.lerpVectors(a,b,t);d.clampB.position.y+=Math.sin(t*Math.PI)*.2});d.onB=true;await c.go(1200,t=>{const m=c.now();d.tagB.el.style.opacity=1;d.tagB.set(`<b>${Math.round(m.outdoor+(m.liquidT-m.outdoor)*t)}°F</b> liquid line`)});await c.wait(1400)},
  why:c=>`<p>The red clamp reads <b>${n(c,'liquidT')}°F</b>. The red gauge gives you the other half: at ${n(c,'head')} psig, R-410A condenses at <b>${n(c,'seenCond')}°F</b>.</p>`},

 {title:'Past condensing',say:c=>`<p>It condenses at <b>${n(c,'seenCond')}°F</b>. The small pipe is <b>${n(c,'liquidT')}°F</b>.</p>`,start:c=>{noBead(c);kit(c,true,true,true)},
  scene:{read:['cond','liquidT']},view:{at:[-3.15,1.1,.85],yaw:24,pitch:13,dist:3.7},
  ask:{q:'What is the subcooling?',a:c=>[`−${SC(c)}°F`,`${n(c,'liquidT')}°F`,`${SC(c)}°F`],c:2,why:['A minus sign means the subtraction is backward. Which of the two is hotter?','That is the pipe temperature. How far below condensing is it?','']},
  async play(c){c.scene({open:true,xray:true,only:['condenser','liquidOut'],read:['cond','liquidT','subcool']});await c.fly({at:[-4.35,1.35,.3],yaw:-34,pitch:10,dist:5.5});const e=c.sys.ends(c.now()).condenser;c.tell('Vapor turns to liquid at one temperature all the way down.');await c.go(3400,t=>bead(c,'condenser',.3+(e-.3)*t),'line');c.tell('The last vapor is gone. From here the liquid only gets cooler.');await c.go(2600,t=>bead(c,'condenser',e+(1-e)*t),'line');await c.wait(1400);noBead(c)},
  why:'<p><b>Subcooling = condensing temperature − liquid line temperature.</b> It is the same idea turned around: past condensing instead of past boiling.</p>'},

 {title:'Spring a leak',say:'<p>This valve holds superheat steady for as long as it has liquid to feed. Let some refrigerant leak out and watch both numbers. The marker sits at the last drop of liquid.</p>',start:c=>{kit(c,true,true,true);c.data.follow=true;bead(c,'evaporator',c.sys.ends(c.now()).evaporator,'last drop')},
  scene:{set:{charge:1,restrict:0},open:true,xray:true,only:['liquidIn','feeders','evaporator','suctionOut'],read:['suction','superheat','subcool']},view:{part:'evaporator',yaw:28,pitch:8,fill:.8},
  slide:{ask:'Let refrigerant out until superheat passes 25°F.',label:'Charge left',min:.7,max:1,step:.01,from:1,key:'charge',show:v=>Math.round(v*100)+'%',best:.72,goal:(v,m)=>Rig.gap(m,'suctionT','evap')>=25||(m.trueSubcool<2?'Subcooling is gone. Superheat is next.':'Subcooling is falling first. Keep going.')},
  async play(c){c.tell('The liquid runs out early. The top of the coil is only warming vapor.');await c.wait(4200)},
  why:'<p>High superheat with low subcooling points to a <b>low charge</b>. It did not wear out or get used up. It leaked. Find the leak and fix it before you add any.</p>'},

 {title:'Same superheat, new story',say:'<p>Another house. Superheat is high again, so your helper reaches for a cylinder. But look at subcooling. It is high too. There is plenty of liquid, and it cannot get through.</p>',start:c=>{c.data.follow=false;noBead(c);kit(c,true,true,true);const p=(x,t)=>c.tag([x,1.533,.683],t,{cls:'live',dy:-58});c.data.two=[p(.72,`<b>${Math.round(c.now().liquidT)}°F</b>`),p(1.55,`<b>${Math.round(c.now().liquidT-c.now().drierDrop)}°F</b>`)]},
  scene:{set:{charge:1,restrict:.55},open:false,xray:false,only:null,read:['suction','superheat','subcool']},view:{at:[1.3,1.65,.5],yaw:-10,pitch:9,dist:4.4},
  arrive(c){const m=c.now(),[a,b]=c.data.two;a.set(`<b>${Math.round(m.liquidT)}°F</b>`);b.set(`<b>${Math.round(m.liquidT-m.drierDrop)}°F</b>`)},
  pick:{ask:'Tap the part that is plugged.',want:'drier',hint:'Compare the pipe temperature on each side of it.',hints:{lineLiquid:'Close. The pipe is fine, but something on it is not.',lineSuction:'That is the vapor line. The trouble is on the liquid side.'},list:['drier','lineSuction','coilDoor','drainPan']},
  async play(c){await c.fly({part:'drier',yaw:-14,pitch:10,fill:.42});c.tell('Warm going in, cool coming out. The pressure is dropping inside the drier.');await c.wait(4200)},
  why:'<p>High superheat with <b>high</b> subcooling points to a restriction. More refrigerant would only push head pressure up. Recover the charge and replace the drier.</p>'},

 {title:'One number is a clue',say:'<p>Last call of the day, a 75°F evening. This unit has a fixed orifice. Your helper reads one gauge and one clamp and says, “Superheat is 22°F, so it needs refrigerant.”</p>',start:c=>{c.data.follow=false;noBead(c);kit(c,true,true,true);c.data.meter('orifice')},
  scene:{set:{restrict:.1,charge:.96,meter:'orifice',outdoor:75,indoor:80,wet:67},open:false,xray:false,only:null,read:['superheat','subcool']},view:{at:[-3.6,1.5,.6],yaw:26,pitch:13,dist:6},
  ask:{q:'What is your best reply?',a:['“Add some until it reads 10.”','“What is the target for this unit today, and is the airflow right?”','“Superheat only matters in winter.”'],c:1,why:['Ten is right for some units on some days. How do you know it is right for this one?','','It matters whenever a compressor runs.']},
  async play(c){await c.fly({part:'filter',yaw:-22,pitch:8,fill:.5});c.tell('Look at the filter and the coil first. Poor airflow bends every reading.');await c.wait(3800);await c.fly({part:'panel',yaw:14,pitch:6,fill:.8});c.tell('Then use the target on the unit’s own chart.');await c.wait(3200)},
  why:'<p>The target depends on the unit and the day. With a fixed orifice, use its superheat chart. With an expansion valve, charge to the subcooling on the data plate. One number is a clue. The pair, the target and the airflow make a diagnosis.</p>'}
 ]});
})();
