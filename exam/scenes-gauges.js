/* Section 608 practice exam, part 3: the gauge set. The needles tell the story. They start where the question finds them and end on the reading that answers it.
   The set hangs where the question is: on a home air conditioner, by a refrigerator, by a low-pressure chiller, or on its stand in a machine room.
   Close to zero a normal gauge says very little, so there the set wears low-pressure faces, from a full vacuum to 15 psig. */
(function(){
'use strict';
if(typeof THREE==='undefined')return;
const X=window.ExamScenes,Rig=window.Rig,T=THREE,G=Rig.Gear,P=Rig.prints,PI=Math.PI,{PEN,DARK,AMBER,clamp,mix,ease}=X.board,{psat,tsat}=Rig.cycle,n0=v=>Math.round(v),psig=v=>n0(v)+' psig',deg=v=>n0(v)+'°F',V3=(...a)=>new T.Vector3(...a);
Object.assign(Rig.PARTS,{hoseLow:['Blue hose','Belongs to the blue gauge.'],hoseHigh:['Red hose','Belongs to the red gauge.'],hoseMid:['Yellow hose','The center hose. It goes to a vacuum pump, a cylinder or a nitrogen regulator.'],svcPipes:['Refrigerant lines','Each has a valve where the hoses go on.'],n2Relief:['Relief valve','Opens by itself if the regulator ever lets too much through.']});

/* ---------- the faces ---------- */
/** Readings are psig above zero and inches of mercury below it. On a normal blue face the first sixth of the sweep is vacuum. A red gauge has no vacuum scale: it starts at 0 and its needle rests there. */
const DIP=.16,turnOf=(v,max,red)=>red?Math.min(1,Math.max(0,v)/max):v<0?DIP*(1-Math.min(30,-v)/30):DIP+(1-DIP)*Math.min(1,v/max),nearOf=(v,red)=>red?Math.min(1,Math.max(0,v)/15):v<0?.5*(1-Math.min(30,-v)/30):.5+.5*Math.min(1,v/15),swing=f=>-.75*PI+PI*1.5*f;
/** Where three refrigerants boil, psig from °F. R-410A comes from the live model. The other two are fitted to the published equation of state, 0 to 140°F, within half a psi. */
const SAT={'R-410A':psat,'R-22':f=>Math.exp(12.64853-2151.201/((f-32)/1.8+273.15-16.136))-14.7,'R-134a':f=>Math.exp(13.11481-2444.955/((f-32)/1.8+273.15-12.15))-14.7},
 PINK={'R-22':{LOW:[0,20,40,60,80,100,120,140],HIGH:[60,80,100,120,140,160,180]},'R-134a':{LOW:[0,20,40,60,80,100,120,140,160],HIGH:[100,120,140,160,180]}};
const dual=(max,step,tint,temps,name,ref='R-410A')=>Rig.print(720,720,(g,w)=>{
 const c=w/2,SW=Math.PI*1.5,red=name==='HIGH',D=red?0:DIP,at=f=>-1.25*Math.PI+SW*f,ang=v=>at(turnOf(v,max,red)),R=w*.47,font=(p,k)=>{g.font=`${k} ${p}px Inter,Arial,sans-serif`};g.fillStyle='#fbfcfa';g.beginPath();g.arc(c,c,w/2,0,7);g.fill();g.textAlign='center';g.textBaseline='middle';
 g.lineWidth=28;g.strokeStyle='#2b9a63';g.beginPath();g.arc(c,c,R-11,at(0),at(D));if(!red)g.stroke();g.strokeStyle=tint;g.beginPath();g.arc(c,c,R-11,at(D),at(1));g.stroke();
 const tick=(v,a,b,l,col)=>{const f=ang(v);g.strokeStyle=col;g.lineWidth=l;g.beginPath();g.moveTo(c+Math.cos(f)*a,c+Math.sin(f)*a);g.lineTo(c+Math.cos(f)*b,c+Math.sin(f)*b);g.stroke()},word=(t,v,r,p,col)=>{const f=ang(v);g.fillStyle=col;font(p,700);g.fillText(t,c+Math.cos(f)*r,c+Math.sin(f)*r)};
 if(!red)for(let v=-30;v<0;v+=5)tick(v,R-26,R-(v%10?42:58),v%10?3:6,'#1d6b45');if(!red)for(const v of [-30,-20,-10])word(-v,v,R-82,26,'#1d6b45');
 for(let v=0;v<=max+.1;v+=step/5)tick(v,R-26,R-44,3,'#15191c');for(let v=0;v<=max+.1;v+=step){tick(v,R-26,R-62,6,'#15191c');word(v,v,R-94,36,'#111')}
 g.strokeStyle='#c65f86';g.lineWidth=3;g.beginPath();g.arc(c,c,R-142,ang(0),ang(max));g.stroke();for(const t of temps){const v=SAT[ref](t);if(v>max)continue;tick(v,R-142,R-158,4,'#b23c69');word(t,v,R-180,27,'#a3345f')}
 g.fillStyle='#111';font(30,800);g.fillText('psig',c,c+74);g.fillStyle='#1d6b45';font(22,700);if(!red)g.fillText('green: in. Hg',c,c+104);g.fillStyle='#a3345f';g.fillText('pink: '+ref+' °F',c,c+(red?108:134));g.fillStyle=tint;font(32,900);g.fillText(name,c,w-62);g.textAlign='left';g.textBaseline='alphabetic'},{roughness:.5});
/** The low-pressure face: a full vacuum on the left, zero at the top, 15 psig on the right. The red one starts at 0. */
const close=(tint,name)=>Rig.print(720,720,(g,w)=>{
 const c=w/2,R=w*.47,red=name==='HIGH',at=v=>-1.25*PI+PI*1.5*nearOf(v,red),font=(p,k)=>{g.font=`${k} ${p}px Inter,Arial,sans-serif`},ray=(v,a,b,l,col)=>{const f=at(v);g.strokeStyle=col;g.lineWidth=l;g.beginPath();g.moveTo(c+Math.cos(f)*a,c+Math.sin(f)*a);g.lineTo(c+Math.cos(f)*b,c+Math.sin(f)*b);g.stroke()},word=(t,v,r,p,col)=>{const f=at(v);g.fillStyle=col;font(p,750);g.fillText(t,c+Math.cos(f)*r,c+Math.sin(f)*r)},band=(a,b,col)=>{g.strokeStyle=col;g.lineWidth=30;g.beginPath();g.arc(c,c,R-12,at(a),at(b));g.stroke()};
 g.fillStyle='#fbfcfa';g.beginPath();g.arc(c,c,w/2,0,7);g.fill();g.textAlign='center';g.textBaseline='middle';if(!red)band(-30,0,'#2b9a63');band(0,15,tint);
 if(!red)for(let v=-30;v<0;v++)ray(v,R-28,R-(v%10?v%5?42:54:66),v%5?3:6,'#1d6b45');if(!red)for(let v=-30;v<0;v+=5)word(-v,v,R-98,40,'#1d6b45');
 for(let v=0;v<=15;v+=.5)ray(v,R-28,R-(v%1?38:v%5?50:66),v%5?3:7,'#15191c');for(const v of [0,5,10,15])word(v,v,R-102,50,'#111');
 if(!red){g.fillStyle='#1d6b45';font(34,800);g.fillText('in. Hg',c-92,c+64);font(24,650);g.fillText('vacuum',c-92,c+94)}g.fillStyle='#111';font(34,800);g.fillText('psig',c+(red?0:92),c+(red?84:64));g.fillStyle=tint;font(34,900);g.fillText(name,c,w-70);g.textAlign='left';g.textBaseline='alphabetic'},{roughness:.5});

/* ---------- the gauge set ---------- */
/** Dials sit 1.95 inches to each side, 3.1 up. Radii below are inches on the dial. */
const FACE={low:-1.95,high:1.95},FY=3.1;
function gaugeSet(){
 const was=P.dial,faces={};let m;P.dial=(max,step,tint,temps,name)=>{const full=dual(max,step,tint,temps,name);faces[name==='LOW'?'low':'high']={max,step,tint,name,full,of:{'R-410A':full}};return full};try{m=G.manifold()}finally{P.dial=was}
 const R=m.userData.refs,root=m.children[0],cur={low:0,high:0};let near=false;m.traverse(o=>{for(const n in faces)if(o.material===faces[n].full)faces[n].mesh=o});
 const place=(n,v)=>swing(near?nearOf(v,n==='high'):turnOf(v,faces[n].max,n==='high')),bits=[],flat=(geo,mat,n,z)=>{const q=new T.Mesh(geo,mat);q.position.set(FACE[n],FY,z);q.castShadow=q.receiveShadow=false;q.raycast=()=>{};q.userData.loose=true;root.add(q);bits.push(q);return q};
 const S={group:m,cur,
  /** Move the needles. */
  turn(v={}){for(const n of ['low','high'])if(v[n]!==undefined){cur[n]=v[n];R[n].rotation.z=-place(n,v[n])}return cur},
  /** Put the low-pressure faces on, or the normal ones. */
  near(on){near=on;for(const n in faces){const f=faces[n];if(on)f.close??=close(f.tint,f.name);f.mesh.material=on?f.close:f.full}S.turn({...cur})},
  /** Print the pink scale for another refrigerant. */
  scale(ref){for(const n in faces){const f=faces[n];f.full=f.of[ref]??=dual(f.max,f.step,f.tint,PINK[ref][f.name],f.name,ref)}S.near(near)},
  /** Color the dial from one reading to another, under the needle. */
  band(n,a,b,color='#ffdd3d'){const p=place(n,Math.min(a,b)),q=place(n,Math.max(a,b)),mat=PEN();mat.color.set(color);return flat(new T.RingGeometry(.62,1.52,56,1,PI/2-q,Math.max(.001,q-p)),mat,n,.53)},
  /** A bright pointer that stays on one reading. */
  flag(n,v,color=AMBER){const a=place(n,v),s=new T.Shape();s.moveTo(-.055,.5);s.lineTo(.055,.5);s.lineTo(.03,1.5);s.lineTo(-.03,1.5);const q=flat(new T.ShapeGeometry(s),new T.MeshBasicMaterial({color}),n,.55);q.rotation.z=-a;const t=new T.Shape();t.moveTo(0,1.62);t.lineTo(.17,1.98);t.lineTo(-.17,1.98);const e=flat(new T.ShapeGeometry(t),new T.MeshBasicMaterial({color}),n,.72);e.rotation.z=-a;return q},
  /** Where a reading is on the dial, in feet on the stage. */
  spot(n,v,r=1.5){const a=place(n,v);root.updateWorldMatrix(true,false);return root.localToWorld(V3(FACE[n]+Math.sin(a)*r,FY+Math.cos(a)*r,.72))},
  wipe(){while(bits.length){const q=bits.pop();q.removeFromParent();q.geometry.dispose();q.material.dispose()}}};
 S.turn(cur);return S}
const inHg=v=>+v?(+v).toFixed(v%1?1:0)+' in. Hg vacuum':'0 psig';
/** Where R-22 boils at a gauge pressure, °F. Fitted to the published equation of state, 0 to 130°F, within half a degree. */
const boil22=p=>(2151.201/(12.64853-Math.log(p+14.7))+16.136-273.15)*1.8+32;

/** Where R-134a and R-22 sit at rest, psig. Published saturation pressures. */
const REST={R134a_72:74,R22_75:132};
/* What the needles do for a question, when swinging to the reading is not the whole story. s is the set, o the scene's tools. */
const PLAY={
 // Nitrogen may be let go. Refrigerant may not, so it comes out first.
 async 'core-19'(b,o){const {s}=o;await b.fly(o.wide,900);b.panel([['Still in there','60 psig','R-410A, not yours to let go','bad']]);await b.wait(900);await b.go(1900,t=>s.turn({low:60*(1-t),high:60*(1-t)}),'line');b.panel([['First','recovered','0 psig','good']]);await b.wait(700);await o.gas(b,150);b.mark('want',['n2Reg']);b.tag(s.spot('low',150,1.8),'Nitrogen only<b>150 psig</b>',{top:true,dx:-30,dy:-38});b.panel([['First','recovered','0 psig','good'],['Then','150 psig','nitrogen only, and that may be let go','good']])},
 async 'core-27'(b,o){await b.fly(o.near,800);o.s.flag('low',-7);b.tag(o.s.spot('low',-7,1.7),'7 in. Hg vacuum',{top:true,dx:-30,dy:-34});await b.wait(500);b.panel([['At 70°F','it rests at'],['R-410A','201 psig'],['R-22','121 psig'],['R-134a','71 psig'],['R-123','7 in. Hg vacuum','','good']])},
 async 'core-49'(b,o){
  await b.fly(o.near,700);await b.go(1300,t=>o.s.turn({low:130*t,high:365*t}));b.mark('want',['hoseLow']);await b.wait(500);await b.fly({at:[1,b.rig.size()[1]<430?1.02:1.2,1.05],yaw:34,pitch:14,dist:3.5},1500);b.mark('good',['suctionValve']);b.tag('suctionValve','Blue hose<b>low side</b>',{top:true,dy:-52,dx:-40});await b.wait(900);b.tag('liquidValve','Red hose<b>high side</b>',{top:true,dy:49,dx:40});b.panel([['Low side',psig(130)],['High side',psig(365)]])},
 async 'core-50'(b,o){await b.fly(o.dial('low'),900);o.s.band('low',-30,0,'#9ff0c0');b.tag(o.s.spot('low',-10,1.8),'Below zero: inches of mercury',{top:true,dy:-34});o.s.flag('low',-10);b.panel([['Blue gauge','10 in. Hg vacuum','','good']])},
 async 'core-51'(b,o){const {s}=o;await b.fly(o.near,800);await o.to(b,{low:143,high:418});await b.fly(o.dial('high'),900);s.band('high',500,800,'#ff9d8a');s.flag('high',500,'#ff5b43');b.tag(s.spot('high',500,1.8),'An old R-22 gauge<b>stops at 500</b>',{top:true,dx:56,dy:-30});b.panel([['R-410A, 105°F day',psig(418),'','bad']])},
 async 'core-65'(b,o){await b.fly(o.wide,900);b.mark('want',['n2Reg']);b.tag('n2Valve','In the cylinder<b>2,000 psi</b>',{top:true,dy:-40});await o.gas(b,150);b.tag(o.s.spot('low',150,1.9),'In the system<b>150 psig</b>',{top:true,dy:-34});b.panel([['Before the regulator','2,000 psi','','bad'],['After it','150 psig','','good']])},
 async 'core-81'(b,o){
  const {s}=o;await b.fly(o.wide,900);await o.gas(b,150);b.panel([['Regulator set to','150 psig'],['In the system','150 psig','','good']]);await b.wait(1100);
  // The regulator sticks open. The needle climbs until the relief valve lets go, and there it stays.
  await b.fly({at:[-.72,1.86,1.32],yaw:8,pitch:9,dist:b.rig.size()[0]<560?3.1:2.1},1200);b.mark('bad',['n2Reg']);b.tag('n2Screw','It sticks open',{top:true,dy:64,dx:-30});
  await b.go(2400,t=>{const v=150+28*t;s.turn({low:v,high:v});o.tank.userData.set({valve:1,screw:1,out:v});b.panel([['Regulator set to','150 psig','it does not hold','bad'],['In the system',psig(v)]])},'line');
  o.blow(true);b.mark('bad',['n2Screw']);b.mark('good',['n2Relief']);b.tag('n2Relief','It opens by itself<b>and lets the gas out</b>',{top:true,dy:-46,dx:40});b.panel([['Regulator set to','150 psig','it does not hold','bad'],['Relief valve','open','the needle stops climbing','good']])},
 async 'type1-12'(b,o){await b.fly(o.near,800);o.s.flag('low',-4);b.tag(o.s.spot('low',-4,1.7),'The goal: 4 in. Hg',{top:true,dx:-30,dy:-36});await b.wait(900);b.panel([['Blue gauge','4 in. Hg vacuum, holding','','good'],['Red gauge','stays at 0','it cannot read a vacuum'],['Scale','60 percent out','it does not have to say 80 as well']])},
 async 'type1-17'(b,o){await b.fly(o.near,800);o.s.flag('low',REST.R134a_72);b.tag(o.s.spot('low',REST.R134a_72,1.75),'With a charge<b>over 70 psig</b>',{top:true,dx:-34,dy:-34});await b.wait(900);b.panel([['Now','0 psig','the same as the room','bad'],['Charged, at 72°F','over 70 psig']])},
 async 'type2-16'(b,o){await b.fly(o.wide,900);await o.gas(b,150);b.panel([['Nitrogen in','150 psig']]);await b.wait(1200);await b.fly(o.near,900);o.s.flag('low',150);o.s.flag('high',150);b.tag(o.s.spot('low',150,1.75),'It has not moved',{top:true,dy:-36});b.panel([['Nitrogen in','150 psig'],['Later','150 psig','the repair holds, so charge it','good']])},
 async 'type2-32'(b,o){const {s}=o;await b.fly(o.dial('low'),900);const [x,y]=[s.band('low',-10,0,'#d6dde0'),0];b.tag(s.spot('low',-5,1.1),'Gone<b>a third</b>',{top:true,dx:30,dy:-70});await b.wait(900);s.band('low',-30,-10);b.tag(s.spot('low',-20,1.1),'Left inside<b>two thirds</b>',{top:true,dx:-30,dy:-60});b.panel([['Open air','29.9 in. Hg'],['Pulled out','10'],['Left','about 20','two thirds','good']])},
 async 'type2-34'(b,o){await b.fly(o.near,800);await b.wait(300);await b.go(2600,t=>{const v=REST.R22_75*Math.pow(1-t,1.6);o.s.turn({low:v,high:v});b.panel([['Inside',psig(v)],['Outside','0 psig']])},'line');for(const n of ['low','high'])o.s.flag(n,0);b.tag(o.s.spot('low',0,1.75),'Stop at 0',{top:true,dx:-34,dy:-34});b.panel([['Inside','0 psig','','good'],['Outside','0 psig','the push is the same on both sides']])},
 async 'type2-39'(b,o){await b.fly(o.near,800);o.s.flag('low',5);await b.wait(300);await b.go(2600,t=>{const v=5+(REST.R22_75-5)*Math.pow(1-t,1.6);o.s.turn({low:v,high:v});b.panel([['Crankcase',psig(v),t<1?'':'low enough to open',t<1?'':'good']])},'line');b.tag(o.s.spot('low',5,1.75),'5 psig or less',{top:true,dx:-34,dy:-34})},
 async 'type3-10'(b,o){
  const {s}=o;await b.fly(o.wide,900);await o.gas(b,8,2600);b.panel([['Nitrogen in','8 psig','the needle hardly moved']]);await b.wait(1300);
  // The same 8 psig on a face made for it
  await b.fly(o.near,900);await b.cut(()=>s.near(true));s.band('low',10,15,'#ff9d8a');s.band('high',10,15,'#ff9d8a');s.flag('low',10,'#ff5b43');b.tag(s.spot('low',10,1.8),'About 10 psig at most<b>Trane says 8</b>',{top:true,dx:70,dy:-92});b.panel([['Low-pressure gauge','8 psig','now you can see it','good'],['Rupture disc','bursts at 15 psig','','bad']])},
 async 'type3-44'(b,o){
  const {s}=o,red='#ff5b43';await b.fly(o.near,800);s.band('low',10,15,'#ff9d8a');s.flag('low',15,red);b.tag(s.spot('low',15,1.75),'The disc bursts<b>15 psig</b>',{top:true,dx:46,dy:58});await b.wait(900);
  await b.go(3200,t=>{const v=17*t-7;s.turn({low:v,high:Math.max(0,v)});b.panel([['In the shell',v<-.4?n0(-v)+' in. Hg vacuum':psig(Math.max(0,v))],['Recovery machine',t<1?'pushing vapor in':'stopped itself','',t<1?'':'good']])},'line');
  s.flag('low',10);b.tag(s.spot('low',10,1.75),'The cut-out trips<b>10 psig</b>',{top:true,dx:18,dy:-104})},
 async 'type3-43'(b,o){
  const {s,probe}=o,r=X.r123;await b.fly(o.near,800);s.flag('low',-7,'#8fb9cc');b.tag(s.spot('low',-7,1.75),'At 70°F',{top:true,dx:34,dy:-34});await b.wait(600);
  await b.go(4200,t=>{const f=mix(70,50,t),v=-r.inHg(r.psia(f));s.turn({low:v,high:0});probe.userData.set(String(n0(f)),'°F');b.panel([['The room and the chiller',deg(f)],['Gauge',n0(-v)+' in. Hg vacuum','',t<1?'':'good']])},'line');
  s.flag('low',-15);b.tag(s.spot('low',-15,1.75),'At 50°F<b>15 in. Hg vacuum</b>',{top:true,dx:-58,dy:-30});b.panel([['The room and the chiller','50°F'],['Gauge','15 in. Hg vacuum','what the chart says','good'],['Lost','nothing','the vapor just got colder']])},
 async 'type3-27'(b,o){
  const {s,probe}=o,r=X.r123;await b.fly(o.near,800);await b.go(4200,t=>{const f=mix(70,82,t),p=r.psia(f),v=t<1?-Math.max(0,r.inHg(p)):0;s.turn({low:v,high:v});probe.userData.set(String(n0(f)),'°F');b.panel([['R-123 at',deg(f)],['Gauge',v<-.4?n0(-v)+' in. Hg vacuum':'0 psig','',t<1?'':'good']])},'line');for(const n of ['low','high'])s.flag(n,0);b.tag(s.spot('low',0,1.75),'0 psig: now you may open it',{top:true,dy:-34});b.panel([['Gauge','0 psig','','good'],['Then','cover the opening','and run the fans']])},
 async 'type3-34'(b,o){const {s}=o;await b.fly(o.near,800);s.flag('low',-7);b.tag(s.spot('low',-7,1.75),'The chart says<b>7 in. Hg vacuum</b>',{top:true,dx:-50,dy:-34});await b.wait(1200);s.band('low',-7,0,'#ff9d8a');b.tag(s.spot('low',0,1.75),'The gauge says<b>0 psig</b>',{top:true,dx:60,dy:-34});b.panel([['The gap','air','it leaked in','bad']])}};
/** Where the set hangs for a question, whether it needs the low-pressure faces, and what is known before the answer. */
const story=(see,q)=>{const t=q?.q||'',at=/chiller/i.test(t)?'chiller':/freezer|refrigerator/i.test(t)?'fridge':/\brack\b|crankcase|idle systems/i.test(t)?'room':'yard',R=[see.low,see.high].filter(v=>v!==undefined);
 return{at,ref:/crankcase|R-22\b/i.test(t)&&!/R-410A/.test(t)?'R-22':at==='fridge'?'R-134a':'R-410A',near:!!see.vacuum&&R.every(v=>v<=30)||at==='chiller'&&!/nitrogen|pressurize/i.test(t),gas:/nitrogen/i.test(t),far:/hose connect/i.test(t),from:{'core-19':60,'type2-34':REST.R22_75,'type2-39':REST.R22_75,'type3-10':-28,'type3-27':-7,'type3-44':-7,'type3-43':-7}[q?.id],cold:{'type3-43':70}[q?.id]}};
X.def('gauges',{title:'Gauge set',idle:'A gauge set, hooked up. The needles show what the question tells you.',
 order:(see,q)=>['yard','room','fridge','chiller'].indexOf(story(see,q).at)*3+(see.vacuum?2:see.high===undefined?0:1),
 build(c){
  const g=new T.Group(),s=gaugeSet(),m=s.group,probe=G.probe(),at=V3(.42,1.72,1.5);m.position.copy(at);m.rotation.x=-.06;g.add(m);probe.position.set(1.14,1.86,1.5);probe.rotation.z=-.08;g.add(probe);
  const hose=(name,color)=>{const l=G.line([0,0,0],[1,1,1],{color,name,wa:[0,-1,0]});g.add(l);return l},lo=hose('hoseLow','#1f62c9'),hi=hose('hoseHigh','#cf2a24'),mid=hose('hoseMid','#e0b21b'),port=n=>m.localToWorld(m.userData.ports[n].clone());
  // A floor stand for the places without a cabinet to hang on
  const stand=Rig.gear(k=>{k.cyl(DARK,6.5,.8,5,.4,16.2,{bevel:.2,seg:48});k.cyl('steel',.42,26.4,5,13.6,16.2,{seg:20});k.tube('steel',[[5,26.6,16.2],[5,27.6,16.4],[5,27.4,17.4]],.2,{bend:.5});k.cyl('steel',.22,9.4,9.5,23.9,16.6,{axis:'x'});k.box(DARK,1.1,1.1,1.2,5,23.9,16.4,{r:.2});k.box(DARK,1,1.3,.8,13.6,23.7,17.2,{r:.2})});stand.visible=false;g.add(stand);
  // Built the first time a question goes there
  const made={},spot=(n,...d)=>c.rig.middle(n).clone().add(V3(...d)),PLACES={
   yard(){const u=G.outdoor(),U=X.onUnit(u);for(const n of ['suction','liquid'])U.bare(n);return{list:[u],run(){lo.reach(port('low'),U.port('suction'),{wb:[0,0,1],floor:.34});hi.reach(port('high'),U.port('liquid'),{wb:[0,0,1],floor:.34})},set:()=>c.rig.light?Rig.place?.(c.rig,'yard'):null}},
   fridge(){const f=G.fridge();f.position.set(2.15,0,-.45);f.userData.set({pierce:1,high:true});return{list:[f,stand],run(){lo.reach(port('low'),spot('pierceValve',0,.02,.1),{wb:[-.2,.1,1]});hi.reach(port('high'),spot('pierceHigh',0,.02,.1),{wb:[-.4,.1,1]})},set:()=>X.shop(c.rig,{back:3.4})}},
   chiller(){const f=G.lowChiller(),tee=Rig.gear(k=>{k.cyl('brass',.62,8,0,0,0,{axis:'x',bevel:.12});k.cyl('brass',.8,2.4,0,0,-1.2,{axis:'z',seg:6});for(const x of [-3,3])k.cyl('brass',.42,1.6,x,0,1,{axis:'z'})});f.position.set(-.6,0,-3.1);return{list:[f,stand,tee],run(){const v=c.rig.boxOf('chargeValve');tee.position.set((v.min.x+v.max.x)/2,5.4/12,v.max.z+.18);g.updateMatrixWorld(true);const e=x=>tee.position.clone().add(V3(x,0,.15));lo.reach(port('low'),e(-.25),{wb:[0,-.1,1]});hi.reach(port('high'),e(.25),{wb:[0,-.1,1]})},set:()=>X.shop(c.rig,{back:7.8,plant:true})}},
   room(){const p=Rig.gear((k,part)=>{const q=part('svcPipes'),B=['cloth',{color:'#22282c',rough:.85}];for(const x of [-34,46]){q.box(DARK,1.6,30,1.6,x,15,0,{r:.2});q.box(DARK,7,.6,7,x,.3,0,{r:.1});for(const y of [24,14])q.box('steel',2.4,.5,5.4,x,y-2.2,1.6,{r:.1})}q.cyl(B,2,150,6,24,2,{axis:'x',seg:36});q.cyl('copper',.7,150,6,13.4,2,{axis:'x',seg:28});
     for(const [x,y,r,cap] of [[-4,24,2,'#2467c9'],[17,13.4,.7,'#cf2f28']]){q.cyl('copper',r+.25,6,x,y,2,{axis:'x',seg:32});q.box('brass',2.6,2.2,2.2,x,y,2+r+.6,{r:.3});q.cyl('brass',.5,2.2,x,y,2+r+2.4,{axis:'z'});q.cyl('steel',.3,1.6,x,y+1.7,2+r+.6);q.cyl(['plastic',{color:cap}],1,.5,x,y+2.6,2+r+.6,{bevel:.12,seg:10})}});return{list:[p,stand],run(){lo.reach(port('low'),V3(-4/12,2,.55),{wb:[0,0,1]});hi.reach(port('high'),V3(17/12,13.4/12,.44),{wb:[0,0,1]})},set:()=>X.shop(c.rig,{back:3.6,plant:true})}}};
  let where='',place=null,tank=null,hiss=null;const near=()=>({at:[.42,1.97,1.5],yaw:4,pitch:6,dist:1.95}),wide={at:[-.36,1.86,1.4],yaw:3,pitch:7,dist:3.1},far={fridge:{at:[1,1.75,.6],yaw:-10,pitch:8,dist:5},chiller:{at:[.55,2,.4],yaw:14,pitch:8,dist:5.4}},home={at:[.5,1.4,.6],yaw:16,pitch:12,dist:7.6};
  const hang=w=>{if(w===where)return;place?.remove();place=null;if(where)c.rig.light?.('studio');where=w;for(const k in made)for(const o of made[k].list)o.visible=false;if(!w)return;const p=made[w]??=PLACES[w]();for(const o of p.list){o.visible=true;if(!o.parent)g.add(o)}g.updateMatrixWorld(true);p.run();place=p.set()};
  /** Nitrogen: the cylinder, its regulator and the yellow hose. Without it the yellow hose lies on the floor. */
  const bottle=on=>{if(on&&!tank){tank=G.nitrogen({relief:true});tank.position.set(-1.3,0,1.3);hiss=Rig.puff({n:60,rise:.75,wide:.3,size:.075,color:'#f2fbff',alpha:.75,life:.6});hiss.position.copy(tank.userData.ports.relief);hiss.rotation.x=1.1;tank.add(hiss);g.add(tank)}if(tank){tank.visible=on;hiss.visible=false;tank.userData.set({valve:on?1:0,out:0,screw:0,relief:0})}g.updateMatrixWorld(true);on?mid.reach(port('mid'),tank.localToWorld(tank.userData.ports.out.clone()),{wb:[1,-.1,0],sag:.3}):mid.reach(port('mid'),V3(.1,.03,2.5),{wb:[0,1,.6],sag:.22})};
  const sign=(see,k)=>see[k]===undefined||see[k]===null?0:see.vacuum?-Math.abs(see[k]):see[k];
  const o={s,probe,wide,get tank(){return tank},blow(on){hiss.visible=on;tank.userData.set({relief:on?1:0})},get near(){return near()},dial:n=>({at:[at.x+FACE[n]/12,at.y+FY/12,1.52],yaw:2,pitch:5,dist:1.12}),
   /** A real needle swings past, then settles. */
   to:(b,v,ms=1500)=>{const a={...s.cur};return b.go(ms,t=>{const k=1+Math.sin(t*PI*3)*.12*(1-t),w={};for(const n in v)w[n]=a[n]+(v[n]-a[n])*Math.min(1,t*1.6)*(t<1?k:1);s.turn(w)},'line')},
   /** Let nitrogen in, slowly, up to this many psig. */
   async gas(b,v,ms=2200){bottle(true);const a={...s.cur};await b.go(ms,t=>{const u=ease(t);s.turn({low:mix(a.low,v,u),high:mix(a.high,v,u)});tank.userData.set({valve:1,screw:t,out:v*u})},'line')}};
  /** Put everything the way the question finds it. */
  const ready=(see,q)=>{const y=story(see,q);s.wipe();s.scale(y.ref);s.near(y.near);if(made.yard)X.plate(made.yard.list[0],q);bottle(y.gas);probe.visible=see.temp!==undefined;return y};
  return{group:g,home,enter(see,q){hang(story(see||{},q).at);ready(see||{},q);s.turn({low:0,high:0})},leave(){hang('')},
   spot:see=>see.high!==undefined&&see.low===undefined?[.58,1.98,1.56]:[.26,1.98,1.56],
   async ask(see,q,b){
    const y=story(see,q);if(y.at!==where)await b.cut(()=>{hang(y.at);ready(see,q)});else ready(see,q);
    // Once the question gives one reading, both may stand on the dials. Otherwise they wait where the job starts.
    const L=sign(see,'low'),H=sign(see,'high'),given=X.known(q,see.low)||X.known(q,see.high),to=y.from!==undefined?{low:y.from,high:y.from}:given?{low:L,high:H}:{low:0,high:0},a={...s.cur};b.go(700,t=>s.turn({low:mix(a.low,to.low,t),high:mix(a.high,to.high,t)}));
    probe.userData.set(y.cold?String(y.cold):X.known(q,see.temp)?String(see.temp):'--','°F');return y.far?home:y.gas?wide:far[y.at]||near()},
   async tell(see,q,b){
    const y=story(see,q);if(y.at!==where)await b.cut(()=>{hang(y.at);ready(see,q)});else ready(see,q);const play=PLAY[q?.id];if(see.temp!==undefined&&q?.id!=='type3-27')probe.userData.set(String(see.temp),'°F');
    if(play){if(y.from!==undefined)s.turn({low:y.from,high:y.from});else if(X.known(q,see.low)||X.known(q,see.high))s.turn({low:sign(see,'low'),high:sign(see,'high')});return play(b,o,see,q)}
    const L=sign(see,'low'),H=sign(see,'high'),both=see.low!==undefined&&see.high!==undefined,idle=both&&see.low===see.high,text=q?.q||'';
    await b.fly(both?near():o.dial(see.high!==undefined?'high':'low'),900);await o.to(b,{low:L,high:H});s.turn({low:L,high:H});const rows=[];
    if(see.low!==undefined)rows.push(['Low side',see.vacuum?inHg(see.low):psig(see.low)]);if(see.high!==undefined)rows.push(see.vacuum&&see.high?['Red gauge','stays at 0','it cannot read a vacuum']:['High side',psig(see.high)]);
    if(idle){if(!see.vacuum)rows.push(['Both the same','not running']);if(see.temp!==undefined)rows.push(['Air around it',deg(see.temp)])}
    else if(/absolute pressure/i.test(text)){rows.length=0;rows.push(['On the gauge',psig(see.low)],['Open air','14.7 psi','already there before you connect'],['Absolute',(see.low+14.7).toFixed(1)+' psia','','good']);s.flag('low',see.low)}
    else if(/suction line is/i.test(text)&&see.low!==undefined&&!see.vacuum){const t=n0(/R-22\b/.test(text)?boil22(see.low):tsat(see.low));rows.push(['Boils at',deg(t),'from the chart'],['Suction line',deg(see.temp)],['Superheat',deg(see.temp-t),`${see.temp} minus ${t}`,'good']);s.flag('low',see.low)}
    else if(see.temp!==undefined)rows.push([see.vacuum?'Air around it':'Outdoor air',deg(see.temp)]);
    b.panel(rows);if(see.low!==undefined)b.tag(s.spot('low',L,1.75),see.vacuum?inHg(see.low):psig(see.low),{top:true,dy:-34,dx:-20})}}},
 still(see,told){const mark=(t,v,x,n,c='#15191c')=>{const a=(-135+270*turnOf(v,n==='LOW'?350:800,n==='HIGH'))*Math.PI/180;return `<path d="M${x+Math.sin(a)*104} ${180-Math.cos(a)*104}L${x+Math.sin(a)*92} ${180-Math.cos(a)*92}" stroke="${c}" stroke-width="4"/><text x="${x+Math.sin(a)*76}" y="${186-Math.cos(a)*76}" font-size="16" font-weight="700" fill="${c}" text-anchor="middle">${t}</text>`},marks=(x,n)=>(n==='LOW'?[mark('30',-30,x,n,'#1d6b45')]:[]).concat(mark('0',0,x,n),...(n==='LOW'?[100,200,300]:[200,400,600,800]).map(v=>mark(v,v,x,n))).join('');const f=(v,x,c,n)=>{const a=(-135+270*turnOf(v,n==='LOW'?350:800,n==='HIGH'))*Math.PI/180;return `<circle cx="${x}" cy="180" r="112" fill="#fbfcfa" stroke="${c}" stroke-width="14"/><text x="${x}" y="262" fill="${c}" font-size="22" font-weight="800" text-anchor="middle">${n}</text>${marks(x,n)}<path d="M${x} 180L${x+Math.sin(a)*92} ${180-Math.cos(a)*92}" stroke="#d8261c" stroke-width="7" stroke-linecap="round"/><circle cx="${x}" cy="180" r="9" fill="#333"/>`},s=k=>told&&see[k]!==undefined?see.vacuum?-see[k]:see[k]:0,w=k=>told&&see[k]!==undefined?see.vacuum&&see[k]?k==='high'?'no vacuum scale':see[k]+' in. Hg vacuum':see[k]+' psig':'';
  return `<g font-family="Segoe UI,system-ui,sans-serif">${f(s('low'),190,'#2467c9','LOW')}${f(s('high'),450,'#cf2f28','HIGH')}<g fill="#edf6fb" font-size="26" font-weight="700" text-anchor="middle"><text x="190" y="340">${w('low')}</text><text x="450" y="340">${w('high')}</text></g></g>`}});
})();
