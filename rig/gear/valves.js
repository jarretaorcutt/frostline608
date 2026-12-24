/* Rig gear: what meters the refrigerant, cut open and many times life size. Measured in inches.
   const v=Rig.Gear.txvCut();  rig.add(v);  v.userData.attach(rig);
     An expansion valve cut down the middle, feeding a small coil, with its bulb strapped to the pipe that leaves the coil and its equalizer line joined just past the bulb.
     v.userData.set({bulb,coil})  temperatures in °F. rig/squeeze.js works out the balance; the diaphragm, pushrods, pin and spring move to it. v.userData.now holds the pressures.
     v.userData.arrows(true)      three arrows, as long as the pressures are strong.
     v.userData.loose(true)       the strap has let go and the bulb hangs in the air. Set bulb to the air temperature and the coil floods.
   const p=Rig.Gear.pistonCut();  a fixed orifice: a brass piston with one small hole. p.userData.flow(1) cooling, flow(-1) backward, as in a heat pump.
   Needs rig/squeeze.js, rig/cycle.js, rig/flow.js and rig/gear/compressors.js first. */
(function(){
'use strict';
/** Object.assign would copy a getter's value once and freeze it, so hand the getters over whole. */
const give=(u,o)=>Object.defineProperties(u,Object.getOwnPropertyDescriptors(o));
const T=THREE,Rig=window.Rig,PI=Math.PI,TAU=PI*2,{form,V}=Rig,G=Rig.Gear||(Rig.Gear={}),P=Rig.prints||(Rig.prints={}),Q=Rig.squeeze,SC=.86;
const CUT=['paint',{color:'#c42d22',rough:.55,coat:[.2,.5]}],BRASS=['brass',{rough:.3}],BORE=['brass',{color:'#a9823a',rough:.5,side:T.DoubleSide}],STEEL=['steel',{color:'#d3dae0',rough:.3,metal:.5}];
Object.assign(Rig.PARTS=Rig.PARTS||{},{
 valveBody:['Expansion valve body','Brass, cut open here. High-pressure liquid comes in at the back. A cold mix leaves on the right.'],
 powerHead:['Power head','A sealed dome. The bulb’s pressure pushes down on the diaphragm inside it.'],
 diaphragm:['Diaphragm','A thin steel disc that flexes. Bulb pressure pushes down on it. Coil pressure pushes up.'],
 pushrods:['Pushrods','They carry the diaphragm’s push down to the pin.'],
 pin:['Pin','Moves in and out of the seat. The gap between them decides how much refrigerant gets through.'],
 seat:['Seat','The small port the pin closes. Pressure drops right here.'],
 spring:['Superheat spring','Always pushes the pin shut. How tight it is sets the superheat.'],
 stem:['Adjusting stem','Under a cap. In tightens the spring and raises superheat. Out lowers it.'],
 valveBulb:['Sensing bulb','Strapped to the pipe that leaves the coil. When that pipe warms, the pressure inside the bulb goes up.'],
 capTube:['Bulb tube','A thin tube that carries the bulb’s pressure to the power head.'],
 equalizer:['External equalizer','A small tube that brings the pressure at the end of the coil back to the underside of the diaphragm.'],
 strap:['Bulb strap','Holds the bulb tight against the pipe, so it feels the pipe and not the air.'],
 trainerCoil:['Evaporator coil','The cold mix boils in here. Ideally the last drop of liquid is gone a little before the bulb.'],
 trainerSuction:['Suction line','Vapor on its way back to the compressor.'],trainerLiquid:['Liquid line','Warm, high-pressure liquid on its way to the valve.'],
 orificeBody:['Orifice body','Holds the piston. It sits where the liquid line meets the coil.'],orificePiston:['Piston','A small brass plug with one hole through it. The hole never changes size.']
});
/** The back half of a spun shape: the front is cut away. */
const back={from:PI/2,arc:PI},hollow=(k,m,pts,x,y,z,o={})=>k.lathe(m,pts,x,y,z,{...back,seg:44,...o});
/** A cut face: flat, painted, just in front of the middle. */
const face=(k,m,pts)=>k.add(form.plate(pts.map(p=>[p[0],p[1],p[2]||0]),.02,{bevel:.004,steps:3}),m,0,0,.004);
const loose=m=>{m.userData={keep:true,flow:true,ghost:true,loose:true};m.raycast=()=>{};m.frustumCulled=false;return m};
/** A solid arrow that can grow. It points up from its own origin. */
function arrow(color){const g=new T.Group(),m=new T.MeshBasicMaterial({color,toneMapped:false}),a=loose(new T.Mesh(new T.CylinderGeometry(.06,.06,1,14).translate(0,.5,0),m)),b=loose(new T.Mesh(new T.ConeGeometry(.14,.2,20).translate(0,.1,0),m));a.renderOrder=b.renderOrder=9;m.depthTest=false;m.transparent=true;g.add(a,b);g.userData={keep:true,long(l){const k=Math.min(1,l/.34);b.scale.setScalar(k);a.scale.set(Math.max(.6,k),Math.max(.01,l-.18*k),Math.max(.6,k));b.position.y=Math.max(0,l-.2*k)}};g.userData.long(.5);return g}
const Y0=1.35,DIA=3.16,TRAVEL=.13,RD=.92,FLEX=.12;   // base of the valve, resting height of the diaphragm, pin travel, diaphragm radius, how far its middle moves

const JET=340;
G.txvCut=(o={})=>{
 const refs={},g=Rig.gear(k0=>{
  // Trainer board with a foot
  k0.box(['powder',{color:'#46525b'}],11.4,.5,3.4,2.7,.25,-.3,{r:.1});k0.box(['powder',{color:'#6b7a85'}],11,5.9,.22,2.7,3.35,-1.62,{r:.08});for(const x of [-2.55,7.95])for(const y of [.75,6])k0.add(form.bolt(.07),'steel',x,y,-1.5,'z');
  k0.print(P.stand('EXPANSION VALVE','Cut open. Shown about ten times life size.'),4.9,.475,2.7,.25,1.415);
  const k=k0.at(0,Y0,0),part=k.part;
  // Body: outside, inside and the cut face between them
  const b=part('valveBody');b.group.userData.eye=[-.62,1.3,0];hollow(b,BRASS,[[.42,2.95],[.62,2.95,.04],[.62,2.5,.03],[.7,2.45,.02],[.7,.62,.05],[.55,.45,.05],[.13,.45]],0,0,0);
  hollow(b,BORE,[[.13,.45],[.13,.78],[.42,.78],[.42,1.6],[.15,1.6],[.11,1.7],[.11,1.78],[.22,1.78],[.22,2.14],[0,2.14]],0,0,0);for(const x of [-.33,.33])hollow(b,BORE,[[.052,1.6],[.052,2.72]],x,0,0,{seg:14});hollow(b,BORE,[[0,2.72],[.42,2.72],[.42,2.95]],0,0,0);
  b.lathe(BRASS,[[.33,.6],[.33,-.55]],1.05,1.19,0,{axis:'x',seg:30,...back});b.lathe(BRASS,[[.33,.62],[.46,.62,.04],[.46,.12,.04],[.33,.12]],1.0,1.19,0,{axis:'x',seg:6,...back});hollow(b,BORE,[[.2,-.62],[.2,.6]],1.02,1.19,0,{axis:'x'});
  b.lathe(BRASS,[[.13,.28],[.13,-.28]],.88,2.83,0,{axis:'x',seg:20,...back});hollow(b,BORE,[[.045,-.4],[.045,.3]],.85,2.83,0,{axis:'x',seg:16});
  face(b,CUT,[[-.7,.62,.05],[-.55,.45,.05],[-.13,.45],[-.13,.78],[-.42,.78],[-.42,1.6],[-.385,1.6],[-.385,1.82],[-.7,1.82]]);face(b,CUT,[[-.7,2.1],[-.385,2.1],[-.385,2.72],[-.42,2.72],[-.42,2.95],[-.62,2.95,.04],[-.62,2.5],[-.7,2.45]]);
  face(b,CUT,[[.13,.45],[.55,.45,.05],[.7,.62,.05],[.7,.86],[1.62,.86],[1.62,.99],[.42,.99],[.42,.78],[.13,.78]]);face(b,CUT,[[.42,1.39],[1.62,1.39],[1.62,1.52],[.7,1.52],[.7,2.45],[.62,2.5],[.62,2.7],[1.16,2.7],[1.16,2.785],[.42,2.785],[.42,2.72],[.385,2.72],[.385,1.6],[.42,1.6]]);face(b,CUT,[[.42,2.875],[1.16,2.875],[1.16,2.96],[.42,2.96]]);for(const q of [-1,1])face(b,CUT,[[1.12,1.19+q*.32],[1.62,1.19+q*.32],[1.62,1.19+q*.47],[1.12,1.19+q*.47]]);
  // The seat is a harder insert, so it gets its own color
  const se=part('seat');se.group.userData.eye=[.2,1.69,0];const gold=['paint',{color:'#e0ad38',rough:.5}];face(se,CUT,[[-.275,2.1],[-.275,2.72],[.275,2.72],[.275,1.98],[.22,1.98],[.22,2.14],[-.22,2.14],[-.22,2.1]]);face(se,gold,[[.275,1.6],[.15,1.6],[.11,1.7],[.11,1.78],[.22,1.78],[.22,1.98],[.275,1.98]]);face(se,gold,[[-.275,1.6],[-.275,1.82],[-.22,1.82],[-.22,1.78],[-.11,1.78],[-.11,1.7],[-.15,1.6]]);
  // Liquid comes in from the left, into the room above the seat
  hollow(b,BORE,[[.14,-.36],[.14,.36]],-.48,1.96,0,{axis:'x'});const li=part('trainerLiquid');li.group.userData.eye=[-2.2,1.96,.1];li.lathe(BRASS,[[.14,.24],[.34,.24,.03],[.34,-.24,.03],[.14,-.24]],-.94,1.96,0,{axis:'x',seg:6,...back});for(const q of [-1,1])face(li,CUT,[[-1.18,1.96+q*.14],[-.7,1.96+q*.14],[-.7,1.96+q*.35],[-1.18,1.96+q*.35]]);
  li.tube(['glass',{color:'#e8a37c',clear:.2}],[[-1.1,1.96,0],[-3.1,1.96,0]],.185,{seg:22});li.box('galv',.08,.5,1.6,-2.35,1.96,-.8,{r:.02,s:1});
  // Power head: two shells with the diaphragm clamped between them
  const ph=part('powerHead');ph.group.userData.eye=[-.6,3.5,-.4];const up=[[.05,3.72],[.4,3.68,.12],[.98,3.24,.1],[1.06,3.2,.02],[1.06,3.165]],lo=[[1.06,3.155],[1.06,3.1,.02],[.96,3.06,.08],[.44,2.95,.05],[.42,2.86]],off=(L,d)=>L.map(([x,y,r],i)=>[Math.max(.02,x-(i===L.length-1||i===0?0:d*.5)),y-d*(L===up?1:-1),r]);
  hollow(ph,STEEL,up,0,0,0);hollow(ph,STEEL,lo,0,0,0);const upIn=[[.94,3.19],[.36,3.62,.1],[.05,3.66]],loIn=[[.42,2.95],[.5,3.0,.04],[.94,3.13]];hollow(ph,['steel',{color:'#8d979f',rough:.5}],upIn,0,0,0);hollow(ph,['steel',{color:'#8d979f',rough:.5}],loIn,0,0,0);
  for(const s of [-1,1]){face(ph,CUT,[...up.map(([x,y])=>[s*x,y]),[s*.94,3.19],[s*.36,3.62],[s*.05,3.66]]);face(ph,CUT,[...lo.slice(0,4).map(([x,y])=>[s*x,y]),[s*.42,2.95],[s*.5,3.0],[s*.94,3.13]])}
  // Diaphragm: rings that ride up and down
  const di=part('diaphragm');di.group.userData.eye=[.45,DIA-.04,0];refs.disc=disc();di.group.add(refs.disc);
  // Pad and pushrods, then the pin on its carrier. They move together.
  const rods=part('pushrods');rods.group.userData.eye=[-.33,2.4,0];refs.rods=rods.group;rods.lathe(STEEL,[[0,DIA-.03],[.36,DIA-.03,.02],[.36,DIA-.12,.02],[0,DIA-.12]],0,0,0,{seg:36});for(const x of [-.33,.33])rods.cyl(['steel',{color:'#eef2f5',rough:.3,metal:.35}],.042,1.66,x,DIA-.12-.83,0,{seg:14});
  const pn=part('pin');pn.group.userData.eye=[0,1.55,.1];refs.pin=pn.group;const pt=DIA-.12-1.66;pn.lathe(['steel',{color:'#f2f5f7',rough:.3,metal:.3}],[[0,1.79],[.03,1.77,.01],[.108,1.62,.01],[.108,pt],[.37,pt,.02],[.37,pt-.09,.02],[.16,pt-.1],[.16,pt-.24,.02],[0,pt-.24]],0,0,0,{seg:36});
  // Spring, its guide and the stem that sets it
  const sp=part('spring');sp.group.userData.eye=[.25,1.15,.1];refs.spring=sp.group;refs.top=pt-.1;sp.helix(['steel',{color:'#7fd0a0',metal:.55,rough:.3,emissive:'#1f6b45',emissiveIntensity:.35}],.26,.1,5.2,.036,0,0,0,{seg:8,steps:26});
  const sm=part('stem');sm.group.userData.eye=[0,.2,.2];sm.lathe(BRASS,[[0,.86],[.12,.86],[.12,.8],[.36,.8,.02],[.36,.72,.02],[.11,.72],[.11,-.1,.03],[0,-.1]],0,0,0,{seg:28});for(let i=0;i<7;i++)sm.ring(BRASS,.112,.012,0,.02+i*.055,0,{thin:5,seg:24});sm.lathe(BRASS,[[.3,.45],[.36,.45,.02],[.36,.16,.03],[.3,.12]],0,0,0,{seg:6,...back});sm.lathe(BRASS,[[.42,.02],[.42,-.3,.08],[0,-.3]],0,0,0,{seg:6,steps:2,...back});
  // The coil the valve feeds, with fins behind it
  const passes=[1.19,1.85,2.51,3.17],x0=2.35,x1=6.9,co=part('trainerCoil');co.group.userData.eye=[4.6,1.85,.2];const pts=[[1.3,1.19,0]];passes.forEach((y,i)=>{const a=i%2?x1:x0,z=i%2?x0:x1;if(i)pts.push([a,y,0]);pts.push([z,y,0])});refs.coilPts=pts;co.tube(['glass',{color:'#e8a37c',clear:.2}],pts,.2,{bend:.33,seg:18});for(let i=0;i<passes.length;i++)for(const x of [x0+.5,x1-.5])co.box('galv',.07,.62,.4,x,passes[i],-.32,{r:.02,s:1});const fin=[];for(let i=0;i<34;i++)fin.push([x0+.62+i*.1,2.18,-.78]);co.many(['aluminum',{color:'#cfd6da'}],form.box(.018,2.6,.9,.004,1),fin);co.box('galv',.08,2.8,1.1,x0+.5,2.18,-.72,{r:.02,s:1});co.box('galv',.08,2.8,1.1,x1-.5,2.18,-.72,{r:.02,s:1});
  // Suction line with the bulb strapped on, and the equalizer past it
  const su=part('trainerSuction');su.group.userData.eye=[7.2,4.05,0];refs.suctionPts=[[x0,3.17,0],[x0-.55,3.17,0],[x0-.55,4.05,0],[8.1,4.05,0]];su.tube(['glass',{color:'#e8a37c',clear:.2}],refs.suctionPts,.375,{bend:.42,seg:22});su.box('galv',.1,.8,1.1,7.5,4,-.95,{r:.02,s:1});
  const bu=part('valveBulb',4.35,4.05-.32,.56);bu.group.userData.eye=[0,.05,.26];bu.lathe('copper',[[0,1.05],[.16,1.04,.08],[.27,.92,.1],[.27,-.92,.1],[.16,-1.04,.08],[0,-1.05]],0,0,0,{axis:'x',seg:36,from:PI*.36,arc:PI*1.62});refs.charge=loose(new T.Mesh(form.lathe([[0,.93],[.2,.9,.08],[.22,.8,.05],[.22,-.8,.05],[.2,-.9,.08],[0,-.93]],{seg:28}).clone().rotateZ(-PI/2),new T.MeshBasicMaterial({color:'#fff'})));bu.group.add(refs.charge);refs.bulb=bu.group;const sr=part('strap',4.35,4.05-.32,.56);sr.group.userData.eye=[.6,.2,.3];refs.hoops=[1,.62].map((arc,i)=>{const h=new T.Group();h.userData.keep=true;h.visible=!i;for(const x of [-.6,.6]){const m=new T.Mesh(new T.TorusGeometry(.5,.035,8,40,TAU*arc).rotateZ(i?.5:0).scale(1.36,.84,1).rotateY(PI/2).rotateX(PI/6+(i?.35*Math.sign(x):0)),Rig.skin('steel',{color:'#dfe5e9'}));m.position.set(x,.15,-.27);m.userData.keep=true;h.add(m)}sr.group.add(h);return h});
  const ct=part('capTube');ct.group.userData.eye=[1.4,4.7,0];refs.line=[[[.35,4.7,.1],[1.5,4.95,.42],[2.6,4.45,.85],[3.05,3.85,.66],[3.36,3.73,.56]],[[-.35,4.75,.15],[-1.2,4.95,.4],[-1.88,4.75,.58],[-1.95,4.36,.6]]].map((end,i)=>{const w=ct.wire('copper',[[0,3.68,0],[0,4.1,0],...end],.042,{steps:40,seg:8});w.visible=!i;w.userData.keep=true;return w});
  const eq=part('equalizer');eq.group.userData.eye=[2,2.6,-.4];eq.tube('copper',[[1.1,2.83,0],[1.45,2.83,0],[1.45,2.83,-1.25],[1.45,4.75,-1.25],[6.4,4.75,-1.25],[6.4,4.75,0],[6.4,4.38,0]],.085,{bend:.2,seg:12});eq.cyl(BRASS,.17,.24,1.22,2.83,0,{axis:'x',seg:6,bevel:.02});eq.cyl('copper',.15,.14,6.4,4.42,0);
  // Refrigerant: the coil, the line out, and specks through the valve
  const run=(pts,r,b,c)=>{const geo=form.tube(pts,r,{bend:b,seg:14,caps:false}),f=Rig.flow(geo,{r,coil:c,length:geo.userData.length});k.group.add(f);return f};refs.coil=run(pts,.165,.33,true);refs.out=run(refs.suctionPts,.32,.42,false);refs.liquid=run([[-3.12,1.96,0],[-1.3,1.96,0],[-.2,1.96,0]],.13,.3,false);
  refs.jet=G.specks(JET,.034);refs.push=G.specks(90,.026);k.group.add(refs.jet,refs.push);
  refs.arrows=[['bulb','#ffb648',[0,DIA+.62,.12],PI],['coil','#4aa8ff',[-.42,DIA-.5,.3],0],['spring','#5fe39a',[.42,DIA-.2,.3],0]].map(([n,c,at,turn])=>{const a=arrow(c);a.position.set(...at);a.rotation.z=turn;a.visible=false;k.group.add(a);return[n,a]});return refs},{scale:o.scale||SC});
 return balance(g,refs)};

/** The diaphragm: a half disc of thin steel with ripples, and its cut edge. */
function disc(){
 const n=26,m=24,pos=[],idx=[];for(let i=0;i<=n;i++)for(let j=0;j<=m;j++)pos.push(0,0,0);for(let i=0;i<n;i++)for(let j=0;j<m;j++){const a=i*(m+1)+j,b=a+m+1;idx.push(a,b,a+1,b,b+1,a+1)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(pos.map((_,i)=>i%3===1?1:0),3));g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(pos.length/3*2),2));g.setIndex(idx);const d=new T.Mesh(g,Rig.skin('steel',{color:'#dfe7ee',rough:.2,side:T.DoubleSide,emissive:'#5b6a75',emissiveIntensity:.25}));d.userData.keep=true;
 const edge=new T.Mesh(new T.BufferGeometry(),new T.MeshBasicMaterial({color:'#f4f8fb'}));edge.userData.keep=true;d.add(edge);const e=[];for(let i=0;i<=n*2;i++)e.push(0,0,0,0,0,0);const ei=[];for(let i=0;i<n*2;i++){const a=i*2;ei.push(a,a+2,a+1,a+1,a+2,a+3)}edge.geometry.setAttribute('position',new T.Float32BufferAttribute(e,3));edge.geometry.setIndex(ei);edge.frustumCulled=d.frustumCulled=false;edge.material.side=T.DoubleSide;
 d.userData.flex=v=>{const P2=g.attributes.position,E=edge.geometry.attributes.position,h=r=>{const u=r/RD;return DIA+v*Math.pow(1-u*u,1.5)+.011*Math.sin(u*19)*Math.min(1,(1-u)*5)*Math.min(1,u*3)};for(let i=0;i<=n;i++){const r=RD*i/n,y=h(r);for(let j=0;j<=m;j++){const f=PI/2+PI*j/m;P2.setXYZ(i*(m+1)+j,Math.sin(f)*r,y,Math.cos(f)*r)}}for(let i=0;i<=n*2;i++){const x=RD*(i/n-1),y=h(Math.abs(x));E.setXYZ(i*2,x,y+.012,.012);E.setXYZ(i*2+1,x,y-.012,.012)}P2.needsUpdate=E.needsUpdate=true;g.computeVertexNormals()};d.userData.flex(0);return d}

/** Work out the balance and move everything to it. */
function balance(g,r){
 const u=g.userData,want={bulb:55,coil:45,liquid:105,pre:Q.PRE};let hang=0;const rest=r.bulb.position.clone(),down=V(-1.95,3.36,.6),c=new T.Color(),white=new T.Color('#fff'),AMBER=new T.Color('#f5a623'),M=new T.Matrix4(),rnd=Rig.rng(5),ears=[];let lift=.5,time=0,rig=null;
 const jet=Array.from({length:JET},(_,i)=>[i/JET,rnd()*TAU,Math.sqrt(rnd()),rnd()]),push=Array.from({length:90},()=>[rnd(),rnd(),rnd()*TAU,rnd()]);u.now=Q.valve(want);
 function pose(){
  const y=-(lift-.5)*TRAVEL;r.rods.position.y=r.pin.position.y=y;r.disc.userData.flex(-(lift-.5)*TRAVEL-.012);const base=.8,top=r.top+y,h=top-base;r.spring.position.y=base;r.spring.scale.y=h/.52;
  const n=u.now,sh=n.superheat,wet=hang?hang:sh<2?1-sh/2:0,out=hang?want.coil:want.bulb;r.coil.set({t0:want.coil,t1:Math.max(want.coil,out-(wet?0:2)),q0:.2,q1:wet?1-.45*wet:1,speed:.25+lift*.9});r.out.set({t0:out,t1:out,q0:wet?1-.45*wet:1,q1:wet?1-.45*wet:1,speed:.25+lift*.9});r.liquid.set({t0:want.liquid,t1:want.liquid,q0:0,q1:0,speed:.1+lift*.7});Rig.heat(want.bulb,c);if(hang)c.lerp(AMBER,hang*Math.max(0,Math.min(1,(want.bulb-55)/15)));r.charge.material.color.copy(c);
  // One scale for all three, so the two that push up add to the one that pushes down. Every tip touches the diaphragm.
  for(const [k,a] of r.arrows){const l=Math.max(.1,n[k]/165);a.userData.long(l);if(k!=='bulb')a.position.y=DIA-.05-l;else a.position.y=DIA+.05+l}}
 function flow(dt){
  time+=dt;let w=0;for(const [s,f,q,z] of jet){const e=(s+time*(.18+.22*lift))%1,on=lift>.01&&s<.25+lift*.75?1:0;let x,y,zz,t,k=on;
   if(e<.18){const a=e/.18,j=Math.max(0,a-.6)/.4;x=-.3+a*.3+Math.cos(f)*q*.1*(1-j*.4);y=1.96+Math.sin(f)*q*.11*(1-j)-j*.12;zz=-.02-Math.abs(Math.sin(f))*q*.12;t=want.liquid}
   else if(e<.26){const a=(e-.18)/.08;x=Math.cos(f)*(.085+.02*q);y=1.86-a*.24;zz=-Math.abs(Math.sin(f))*.085;t=want.liquid+(want.coil-want.liquid)*a}
   else{const a=(e-.26)/.74,sp=Math.min(1,a*5);x=Math.cos(f)*(.1+.26*sp)*(1-a)+a*1.75;y=1.6-Math.sin(Math.min(1,a*2.4)*PI/2)*.4+(q-.5)*.26*sp;zz=-Math.abs(Math.sin(f))*(.1+.2*sp)*(1-a*.5)-.02;t=want.coil;if(a>.35)y=1.19+(q-.5)*.3}
   Rig.heat(t,c).lerp(white,e>.22?.55:.12);M.makeScale(k,k,k).setPosition(x,y,zz);r.jet.setMatrixAt(w,M);r.jet.setColorAt(w++,c)}
  r.jet.instanceMatrix.needsUpdate=r.jet.instanceColor.needsUpdate=true;w=0;
  // Vapor on both sides of the diaphragm: more specks where the pressure is higher
  for(const [a,b,f,z] of push){const over=w%2===0,p=over?u.now.bulb:u.now.coil,on=(w>>1)/45<Math.min(1,p/235)?1:0,q=Math.sqrt(a)*(over?.62:.78)*(1-.25*b),j=.02*Math.sin(time*5+f*7);const y=over?DIA+.05+b*.4*(1-q*.55):DIA-.06-b*.09-(q<.4?b*.12:0);M.makeScale(on,on,on).setPosition(Math.cos(f)*q+j,y+j,-Math.abs(Math.sin(f))*q*.8-.02);Rig.heat(over?want.bulb:want.coil,c).lerp(white,.35);r.push.setMatrixAt(w,M);r.push.setColorAt(w++,c)}
  r.push.instanceMatrix.needsUpdate=r.push.instanceColor.needsUpdate=true}
 give(u,{want,get lift(){return lift},on(f){ears.push(f)},
  /** Change a temperature. The pressures follow at once and the pin glides to its new place. */
  set(v,ms=500){Object.assign(want,v);u.now=Q.valve(want);const a=lift,b=u.now.lift;for(const f of ears)f(u.now);if(!rig||ms<=0){lift=b;pose();return Promise.resolve()}return rig.go(ms,t=>{lift=a+(b-a)*t;pose()})},
  /** The strap lets go: the bulb swings down off the pipe and feels the air instead. */
  loose(on=true,ms=900){r.line[0].visible=r.hoops[0].visible=!on;r.line[1].visible=r.hoops[1].visible=on;const a=hang,b=on?1:0,f=k=>{hang=k;r.bulb.position.lerpVectors(rest,down,k);r.bulb.position.z+=Math.sin(k*PI)*1.2;r.bulb.rotation.z=-PI/2*k;pose()};if(!rig||ms<=0){f(b);return Promise.resolve()}return rig.go(ms,t=>f(a+(b-a)*t))},
  arrows(on=true){for(const [,a] of r.arrows)a.visible=on},spot:n=>{const a=r.arrows.find(q=>q[0]===n)[1];return a.localToWorld(V(0,n==='bulb'?.3:.06,0))},
  attach(R){rig=R;R.tick(dt=>flow(dt));pose();flow(0);return g}});pose();flow(0);return g}

/* ---------- the fixed orifice ---------- */
G.pistonCut=(o={})=>{
 const refs={},g=Rig.gear(k0=>{
  k0.box(['powder',{color:'#46525b'}],5.6,.5,3,0,.25,0,{r:.1});k0.print(P.stand('FIXED ORIFICE','A piston with one small hole.'),3.6,.35,0,.25,1.515);for(const x of [-1.5,1.5])k0.box(['powder',{color:'#55626c'}],.3,1.5,.8,x,1.1,-.25,{r:.05});
  const k=k0.at(0,2.2,0),b=k.part('orificeBody');b.group.userData.eye=[-1.2,.3,0];const ax={axis:'x',seg:40,...back};
  b.lathe(BRASS,[[.22,2.4],[.34,2.4,.03],[.34,1.55],[.62,1.5,.05],[.62,-1.1,.05],[.5,-1.2],[.34,-1.25],[.34,-2.4,.03],[.22,-2.4]],0,0,0,ax);b.lathe(BRASS,[[.62,-.35],[.78,-.35,.04],[.78,-1.0,.04],[.62,-1.0]],0,0,0,{...ax,seg:6});
  // Inside: a wide room for the piston, a shoulder it seats on, and a shoulder that stops it going the other way
  b.lathe(BORE,[[.2,-2.4],[.2,-1.0],[.43,-1.0],[.43,.62],[.2,.86],[.2,2.4]],0,0,0,ax);
  for(const s of [-1,1])face(b,CUT,[[-2.4,s*.2],[-1.0,s*.2],[-1.0,s*.43],[.62,s*.43],[.86,s*.2],[2.4,s*.2],[2.4,s*.34],[1.55,s*.34],[1.5,s*.62],[-1.1,s*.62],[-1.2,s*.5],[-1.25,s*.34],[-2.4,s*.34]].map(([x,y])=>[x,y]));
  for(const s of [-1,1])face(b,CUT,[[-1.01,s*.6],[-.34,s*.6],[-.34,s*.79],[-1.01,s*.79]]);
  const p=k.part('orificePiston');p.group.userData.eye=[-.1,.3,.1];refs.piston=p.group;const br=['brass',{color:'#f0c766',rough:.2}],HOLE=.05;
  hollow(p,br,[[HOLE,.62],[.17,.62,.02],[.4,.38,.02],[.4,-.5,.03],[HOLE,-.5]],0,0,0,{axis:'x',seg:40});hollow(p,BORE,[[HOLE,-.5],[HOLE,.62]],0,0,0,{axis:'x',seg:16});for(const s of [-1,1])face(p,['paint',{color:'#e0ad38',rough:.45}],[[-.5,s*HOLE],[.62,s*HOLE],[.62,s*.17],[.38,s*.4],[-.5,s*.4]]);
  for(const a of [PI*.72,PI,PI*1.28])p.box(['brass',{color:'#8a6a2c'}],1.0,.09,.06,-.1,-Math.sin(a)*.0+Math.cos(a+PI/2)*.4,-Math.abs(Math.sin(a+PI/2))*.4,{r:.01,s:1});
  refs.dots=G.specks(150,.034);k.group.add(refs.dots);return refs},{scale:o.scale||SC});
 const u=g.userData,r=refs,c=new T.Color(),white=new T.Color('#fff'),M=new T.Matrix4(),rnd=Rig.rng(3),S=Array.from({length:150},(_,i)=>[i/150,rnd()*TAU,Math.sqrt(rnd())]);let time=0,way=1,at=.27,strong=1,rig=null;const now={liquid:105,coil:45};
 function step(dt){time+=dt*(.1+.12*strong);r.piston.position.x=at;let w=0;for(const [s,f,q] of S){const e=(s+time)%1,go=way>0?e:1-e,x=-2.6+go*5.2,in0=x>at-.5&&x<at+.62;let R=.17,k=1;if(way>0){if(in0)R=.03;else if(x>at+.62)R=.03+Math.min(.14,(x-at-.62)*.5);else if(x>-1)R=.36*Math.max(.12,1-Math.max(0,(x+.95)/.7)*.9);if(in0&&s*150%3>1)k=0}else{if(in0){R=.415;k=.8}else if(x>-1&&x<.7)R=.36}
   const y=in0&&way<0?Math.cos(f)*R:Math.cos(f)*R*q,z=-Math.abs(Math.sin(f))*R*(in0&&way<0?1:q)-.01;k*=Math.min(1,e*14,(1-e)*14);Rig.heat(way>0?(x>at+.5?now.coil:now.liquid):now.liquid,c).lerp(white,way>0&&x>at+.5?.5:.12);M.makeScale(k,k,k).setPosition(x,y,z);r.dots.setMatrixAt(w,M);r.dots.setColorAt(w++,c)}r.dots.instanceMatrix.needsUpdate=r.dots.instanceColor.needsUpdate=true}
 Object.assign(u,{now,flow(d,ms=700){way=d;const a=at,b=d>0?.27:-.46;if(!rig){at=b;step(0);return Promise.resolve()}return rig.go(ms,t=>{at=a+(b-a)*t})},strength(v){strong=v},attach(R){rig=R;R.tick(step);step(0);return g}});step(0);return g};
})();
