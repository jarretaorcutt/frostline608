/* Rig gear: a job at the edge of a road. A dump truck, a ride-on roller, a skid steer, cones, signs, two flaggers, a tire cage and a built-up edge. For course/play/con-road.js. Inches in, feet out. Comes after people and place.
   const g=Rig.Gear.rdSite(), S=g.userData;
   +z faces you. The public road runs from left to right between z 110 and 398: the lane next to the site goes left, the lane next to you goes right. The site is behind it. Gate 1 is on the right (x 740), gate 2 on the left (x -780).
   S.set({...})   leave out what does not change
     truck     [x,z,turn] the middle of the dump truck, or null. Turn 0 looks left.   drive  null, or 0..1 on its way in by gate 1 and out by gate 2
     bad       1 the truck has three faults, and two spots that only look bad         mei  [x,z,turn], 'ride' in the second seat of the truck, or null
     brake     1 the driver steps on the brake: one lamp shines, one does not
     arrows    1 the one-way road is painted on the ground      board  1 three plans on a board
     roller    [x,z,turn,y] or null     rops 0..1 the frame is folded back or up     pin 0..1     belt 0..1     op 1 somebody sits on it     tip 0..1 it lies on its side     safe 1 the space under the frame is green
     steer     [x,z,turn] or null, the skid steer      bucket  how high the bottom of its bucket is, in inches      kofi 'seat', [x,z,turn] or null      brk 1 its parking brake lever is up
     flag      [x,z,turn] or null, the flagger      paddle 'stop' or 'slow'      luis [x,z,turn] or null      flag2 1 there is a flagger at the far end
     taper     null, or how long the row of cones is that closes the lane, in feet      lane 1 the cones along the work space, 2 with a gap at the hole      stack 1 a pile of cones      kit 1 two warning signs that are not set up yet      ahead 1 the warning signs are up
     cars      a list of up to two: [x,z,turn]      night 1 lamps and stripes shine
     pick5     1 a cone, a tape and a barricade to choose from      barr 1 barricades with lamps around the roller, 2 around the hole
     signs     1 three signs to choose from       post  null, or danger caution safe: what hangs at the hole      plate 1 a steel plate lies over the hole
     cage      1 the tire shop      wheelAt [x,y,z] in feet, where the wheel stands       air 0..1 the hose is on      throwZone 1 where a ring would fly
     edge      1 the lead's line and the red strip at the edge      crack 0..1 the ground gives way      gate 0..1 gate 1 is open
   S.wheel, S.flagger   what a student carries, in feet     Rig.places.rdRoad   the place around it */
(function(){
'use strict';
const T=THREE,Rig=window.Rig,PI=Math.PI,{form,V,pile,rng,clamp,mix}=Rig,G=Rig.Gear||(Rig.Gear={}),P=Rig.prints||(Rig.prints={}),{lampSet,pileMat}=Rig._place;
const F=n=>n/12,HOLE=[-60,60,126,240],LANE=[182,326],G1=740,G2=-780,CAGE=[-420,-210],EDGE=[-200,48],TAP0=300;

/* ---------- prints ---------- */
const font=(g,px,w=800)=>{g.font=`${w} ${px}px Inter,Arial,sans-serif`};
const page=(w,h,draw,bg='#f4f2ea',o={roughness:.7})=>Rig.print(w,h,(g,W,H)=>{if(bg){g.fillStyle=bg;g.fillRect(0,0,W,H)}g.textBaseline='alphabetic';g.textAlign='center';draw(g,W,H);g.textAlign='left'},o);
P.rdVest=()=>Rig.print(1024,512,(g)=>{
 for(const back of [0,1]){g.save();g.translate(back*512,0);const X=x=>(x+9)/18*512,Y=y=>512-(y-34)/26*512;
  g.beginPath();g.moveTo(X(-8.6),Y(34));g.lineTo(X(-8.6),Y(45));g.quadraticCurveTo(X(-5.6),Y(47),X(-5.3),Y(56));g.lineTo(X(-5),Y(60));if(back)g.lineTo(X(5),Y(60));else{g.lineTo(X(-2.6),Y(60));g.lineTo(X(0),Y(49));g.lineTo(X(2.6),Y(60));g.lineTo(X(5),Y(60))}g.lineTo(X(5.3),Y(56));g.quadraticCurveTo(X(5.6),Y(47),X(8.6),Y(45));g.lineTo(X(8.6),Y(34));g.closePath();g.save();g.clip();
  g.fillStyle='#c9ee12';g.fillRect(0,0,512,512);const bar=(x,y,W,H,v)=>{g.fillStyle='#ff6a13';g.fillRect(x,y,W,H);g.fillStyle='#eef2f4';v?g.fillRect(x+W*.2,y,W*.6,H):g.fillRect(x,y+H*.2,W,H*.6)};
  for(const s of [-1,1])bar(X(s*4)-26,0,52,Y(41.6),1);bar(0,Y(43.6),512,Y(40.4)-Y(43.6));if(!back){g.fillStyle='#4d5a12';g.fillRect(X(0)-3,Y(50),6,400)}g.restore();g.restore()}},{alphaTest:.5,side:T.DoubleSide,roughness:.6,emissive:new T.Color('#c9ee12'),emissiveIntensity:.09});
/** The site from above, with the way of the trucks. a: one gate. b: in here, out there. c: the crew walks through the trucks. */
P.rdPlan=k=>page(900,820,(g,w)=>{
 g.fillStyle='#e3d3b0';g.fillRect(24,110,852,540);g.fillStyle='#8c9094';g.fillRect(24,680,852,116);g.setLineDash([34,26]);g.strokeStyle='#f3d25a';g.lineWidth=7;g.beginPath();g.moveTo(24,738);g.lineTo(876,738);g.stroke();g.setLineDash([]);
 g.strokeStyle='#c9571c';g.lineWidth=10;const fence=(a,b)=>{g.beginPath();g.moveTo(a,662);g.lineTo(b,662);g.stroke()};if(k==='a'){fence(24,360);fence(540,876)}else{fence(24,70);fence(230,670);fence(830,876)}
 g.fillStyle='#8a6845';g.beginPath();g.arc(450,390,84,0,7);g.fill();g.fillStyle='#fff';font(g,34,800);g.fillText('DIRT',450,402);
 const office=k==='c'?[380,130]:[250,560];g.fillStyle='#3f5f78';g.fillRect(office[0],office[1],140,70);g.fillStyle='#fff';font(g,28,800);g.fillText('OFFICE',office[0]+70,office[1]+45);
 const line=(pts,c,dash)=>{g.strokeStyle=c;g.fillStyle=c;g.lineWidth=20;g.lineJoin='round';g.lineCap=dash?'butt':'round';g.setLineDash(dash||[]);g.beginPath();pts.forEach((p,i)=>i?g.lineTo(...p):g.moveTo(...p));g.stroke();g.setLineDash([])},head=(x,y,a,c,s=40)=>{g.save();g.translate(x,y);g.rotate(a);g.fillStyle=c;g.beginPath();g.moveTo(s,0);g.lineTo(-s*.6,-s*.8);g.lineTo(-s*.6,s*.8);g.fill();g.restore()};
 const go='#17834a',bk='#d8261c',foot='#1b62b8';
 if(k==='a'){line([[490,740],[490,560],[620,520],[700,440]],go);head(716,424,-.8,go);line([[700,380],[640,330],[590,350]],bk,[26,14]);head(560,366,2.7,bk);line([[650,270],[760,240],[790,330]],bk,[26,14]);head(794,366,1.5,bk);line([[410,660],[410,520]],go);head(410,700,PI/2,go);dots([[120,600],[220,480],[360,330],[520,250],[640,200]])}
 else{line([[750,740],[750,300],[680,220],[230,220],[150,300],[150,650]],go);head(150,690,PI/2,go);head(450,220,PI,go);head(750,470,-PI/2,go)}
 function dots(p){g.fillStyle=foot;for(let i=1;i<p.length;i++){const n=Math.round(Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1])/34);for(let j=0;j<=n;j++){g.beginPath();g.arc(mix(p[i-1][0],p[i][0],j/n),mix(p[i-1][1],p[i][1],j/n),10,0,7);g.fill()}}}
 if(k==='b')dots([[260,520],[330,480],[600,560],[640,600]]);if(k==='c'){dots([[60,560],[250,380],[330,200],[400,190]]);dots([[520,190],[660,300],[850,420]])}
 g.fillStyle='#14181b';font(g,74,900);g.textAlign='left';g.fillText({a:'A',b:'B',c:'C'}[k],32,82);font(g,42,800);g.fillText({a:'One gate',b:'Two gates',c:'Two gates'}[k],110,78)},'#fbfaf4');
P.rdKey=()=>page(1800,150,(g)=>{const it=[['#17834a','Truck drives ahead',0],['#d8261c','Truck backs up',1],['#1b62b8','Crew on foot',2]];g.textAlign='left';font(g,42,800);it.forEach(([c,t,i])=>{const x=[40,660,1240][i];g.fillStyle=c;if(i===2)for(let j=0;j<4;j++){g.beginPath();g.arc(x+j*28,75,11,0,7);g.fill()}else if(i){g.fillRect(x,64,36,22);g.fillRect(x+52,64,36,22)}else g.fillRect(x,64,90,22);g.fillStyle='#14181b';g.fillText(t,x+112,94)})},'#fbfaf4');
P.rdSign=k=>page(800,640,(g,w)=>{
 if(k==='danger'){g.fillStyle='#14181b';g.fillRect(0,0,w,640);g.fillStyle='#fff';g.fillRect(14,230,w-28,396);g.fillStyle='#c8141b';g.fillRect(14,14,w-28,216);g.fillStyle='#fff';font(g,152,900);g.fillText('DANGER',w/2,176)}
 if(k==='caution'){g.fillStyle='#f5c518';g.fillRect(0,0,w,640);g.fillStyle='#14181b';g.fillRect(14,14,w-28,216);g.fillStyle='#f5c518';font(g,140,900);g.fillText('CAUTION',w/2,172)}
 if(k==='safe'){g.fillStyle='#fff';g.fillRect(0,0,w,640);g.fillStyle='#157a45';g.fillRect(14,14,w-28,216);g.fillStyle='#fff';font(g,96,900);g.fillText('SAFETY FIRST',w/2,156)}
 g.fillStyle='#14181b';font(g,128,900);g.fillText('OPEN',w/2,400);g.fillText('HOLE',w/2,550)},'#fff');
P.rdPaddle=k=>page(512,512,(g,w)=>{const c=w/2,oct=(r,m)=>{g.fillStyle=m;g.beginPath();for(let i=0;i<8;i++){const a=PI/8+i*PI/4;g.lineTo(c+Math.cos(a)*r,c+Math.sin(a)*r)}g.fill()};g.textBaseline='middle';if(k==='stop'){oct(270,'#fff');oct(248,'#c8141b');g.fillStyle='#fff'}else{oct(270,'#14181b');oct(250,'#f47a1c');g.fillStyle='#14181b'}font(g,k==='stop'?164:152,900);g.fillText(k==='stop'?'STOP':'SLOW',c,c+8)},null,{alphaTest:.5,roughness:.55});
P.rdDiamond=lines=>page(512,512,(g,w)=>{g.save();g.translate(w/2,w/2);g.rotate(PI/4);g.fillStyle='#f47a1c';g.fillRect(-176,-176,352,352);g.lineWidth=9;g.strokeStyle='#14181b';g.strokeRect(-163,-163,326,326);g.restore();g.fillStyle='#14181b';font(g,lines[3]||72,900);const n=lines.filter(x=>typeof x==='string');n.forEach((t,i)=>g.fillText(t,w/2,w/2+26+(i-(n.length-1)/2)*76))},null,{alphaTest:.5,side:T.DoubleSide,roughness:.6});
P.rdGate=(t,s,c)=>page(720,360,(g,w)=>{g.fillStyle='#fff';font(g,150,900);g.fillText(t,w/2,170);font(g,92,800);g.fillText(s,w/2,300)},c);
P.rdStripe=()=>page(1024,128,(g,w,h)=>{g.fillStyle='#ee5a1b';for(let x=-h;x<w+h;x+=128){g.beginPath();g.moveTo(x,h);g.lineTo(x+64,h);g.lineTo(x+64+h,0);g.lineTo(x+h,0);g.fill()}},'#f6f6f2',{roughness:.45,emissive:new T.Color('#ffffff'),emissiveIntensity:0});
P.rdCrack=()=>page(512,512,(g,w)=>{const r=rng(4);g.strokeStyle='rgba(255,255,255,.96)';g.lineCap='round';for(let i=0;i<11;i++){let a=i*.57+r()*.3,x=300,y=290;g.lineWidth=8;g.beginPath();g.moveTo(x,y);for(let j=0;j<5;j++){x+=Math.cos(a)*(22+r()*26);y+=Math.sin(a)*(20+r()*20);a+=(r()-.5)*.7;g.lineTo(x,y)}g.stroke()}g.lineWidth=6;for(const q of [34,72]){g.beginPath();for(let i=0;i<=12;i++){const a=i/12*6.28,z=q*(.85+r()*.3);g.lineTo(300+Math.cos(a)*z,290+Math.sin(a)*z)}g.stroke()}g.fillStyle='#fff';g.beginPath();g.arc(300,290,12,0,7);g.fill()},null,{transparent:true,roughness:.3,side:T.DoubleSide,depthWrite:false});
P.rdWarn=()=>page(560,330,(g,w)=>{g.fillStyle='#14181b';g.fillRect(0,0,w,104);g.fillStyle='#f5c518';font(g,74,900);g.fillText('WARNING',w/2,80);g.fillStyle='#14181b';font(g,54,800);g.fillText('Fasten belt.',w/2,180);g.fillText('Do not jump.',w/2,256)},'#f5c518');

Object.assign(Rig.PARTS,{
 rdPlanA:['Plan A','One gate for everything.'],rdPlanB:['Plan B','In by one gate, out by the other.'],rdPlanC:['Plan C','In by one gate, out by the other. The office is in the back.'],rdBoard:['Plan board','Three ways to run this site.'],rdArrows:['One-way road','Trucks only go this way.'],
 rdTruck:['Dump truck','It hauls dirt off the site.'],rdDriver:['Tomás, driver','Drives the dump truck.'],rdLamp:['Left headlight','The glass is smashed, and the bulb is gone.'],rdGlass:['Windshield','A crack runs across the driver’s side.'],rdTire:['Rear tire','A deep cut. You can see the cords inside.'],rdMud:['Mud on the door','It washes off.'],rdDent:['Dent in the bed','Old, and only on the outside.'],rdStop:['Brake lights','Two red lamps at the back.'],rdSeat:['Second seat','A real seat with a belt.'],
 rdRoller:['Roller','It presses dirt and asphalt flat. It is top-heavy.'],rdFrame:['Rollover frame','A steel frame that holds the machine off you if it tips.'],rdPin:['Frame lock','A steel pin that keeps the frame up.'],rdBelt:['Seat belt','It keeps you inside the frame.'],rdSafe:['Space under the frame','It stays open when the machine lies on its side.'],rdPriya:['Priya, roller operator','Trained on this roller.'],rdDrum:['Steel drum','Smooth and very heavy.'],rdLabel:['Warning label','It is about the belt.'],
 rdSteer:['Skid steer','A small loader. Its arms go up on both sides of the seat.'],rdBucket:['Bucket','It carries dirt. It has no seat and no belt.'],rdKofi:['Kofi, skid steer operator','Trained on this machine.'],rdBrake:['Parking brake','It holds the machine when nobody is in it.'],rdMei:['Mei, laborer','Has to get to the far end of the site.'],rdMei2:['Mei in the second seat','A real seat, with a belt.'],
 rdFlagger:['Amina, flagger','Trained to stop and slow cars.'],rdPaddle:['Paddle','STOP on one side, SLOW on the other.'],rdLuis:['Luis, laborer','Sets cones and signs.'],rdCar:['Car','A driver on the way to work.'],rdFlag2:['Second flagger','At the other end of the closed lane.'],
 rdCones:['Row of cones','It leads the cars out of the closed lane, a little at a time.'],rdLane:['Cones beside the work','They keep the cars in the open lane.'],rdStack:['Stack of cones','Not set up yet.'],rdKit:['Warning signs in a pile','They lean there and are not set up yet.'],rdAhead:['Warning signs','ROAD WORK AHEAD, and the sign that a flagger is coming.'],rdHole:['Hole in the road','3 feet deep, for a water line.'],rdPlate:['Steel plate','It covers the hole.'],
 rdCone1:['Plain cone','Orange plastic. No white bands and no light.'],rdTape:['Yellow tape','Thin plastic between two sticks.'],rdBarr:['Barricade with lamps','Striped boards that shine back, and two lamps that blink.'],rdBarrs:['Barricades','Lamps and stripes on every side that a car could come from.'],
 rdDanger:['Danger sign','Red on top, black around the edge, white below.'],rdCaution:['Caution sign','Yellow, with a black top.'],rdFirst:['Safety sign','White, with a green top.'],rdPost:['Sign stand','It stands right at the hole.'],
 rdCage:['Tire cage','Thick steel bars that catch flying parts.'],rdWheel:['Truck wheel','The rim has a loose steel ring that locks the tire on.'],rdRing:['Lock ring','Air pressure pushes on it from inside.'],rdComp:['Compressor','It makes the air.'],rdHose:['Air hose','Long, with a clip that holds on by itself.'],rdThrow:['Where a ring could fly','Straight out from the side of the wheel.'],
 rdEdge:['Edge of the fill','The ground is soft here, with nothing beside it.'],rdLine:['The lead’s line','4 feet from the edge today.'],rdCrack:['Ground that gives way','A crack along the edge.'],rdGate:['Gate 1','Trucks come in here.'],rdPile:['Pile of dirt','The trucks take it away.']});

/* ---------- people ---------- */
const DK=['plastic',{color:'#17191c',rough:.35}];
const HEAD={
 glasses(k){const z=.3;k.lathe(['glass',{color:'#cfe9f0',clear:.3,rough:.03}],[[4.3,6.25,.05],[4.36,5.2],[4.28,4.15,.05],[4.18,4.15],[4.26,5.2],[4.2,6.25]],0,0,z,{from:-1.5,arc:3,seg:24});k.lathe(DK,[[4.22,6.5,.05],[4.44,6.5,.05],[4.44,6.2,.05],[4.22,6.2,.05],[4.22,6.5]],0,0,z,{from:-1.52,arc:3.04,seg:24});for(const s of [-1,1])k.tube(DK,[[s*4.3,5.9,.2],[s*3.9,5.8,-1.2],[s*3.5,5.5,-2.4],[s*3.3,4.4,-3]],.2,{bend:.8,seg:5})},
 hat(k,color){const m=['gloss',{color,rough:.3}],a=(p)=>k.lathe(m,p,0,0,-.3,{seg:24}).scale.set(1,1,1.16);a([[0,12.7],[2.4,12.2,1.4],[4.3,10,1.4],[4.75,7.1],[4.55,7.1],[0,7.3]]);a([[4.6,7.35,.05],[5.25,7.15,.1],[5.2,6.95,.05],[4.6,7]]);k.plate(m,[[-3.4,0,.6],[-2.6,2.1,1.2],[2.6,2.1,1.2],[3.4,0,.6]],.22,0,7.05,4.6,{rot:[PI/2-.12,0,0],bevel:.06});for(const x of [-1.1,1.1])k.tube(m,[[x,11.9,2.6],[x,12.6,0],[x,11.9,-3.2]],.22,{soft:true,steps:8,seg:5})}};
/** Skin peeled off a figure, a little fatter. uvOf gives the uv of a corner. */
const peel=(body,want,grow,uvOf)=>{const pos=[],nor=[],uv=[];body.updateMatrixWorld(true);const inv=body.children[0].matrixWorld.clone().invert(),a=V(),n=V(),m=new T.Matrix4(),nm=new T.Matrix3();body.traverse(o=>{if(!o.isMesh)return;const g=o.geometry,p=g.attributes.position,q=g.attributes.normal,ix=g.index;m.copy(inv).multiply(o.matrixWorld);nm.getNormalMatrix(m);for(let i=0;i<(ix?ix.count:p.count);i+=3){const t=[0,1,2].map(j=>ix?ix.getX(i+j):i+j),v=t.map(j=>a.fromBufferAttribute(p,j).applyMatrix4(m).toArray());if(!v.every(w=>want(w,o.material)))continue;const N=t.map(j=>n.fromBufferAttribute(q,j).applyMatrix3(nm).normalize().toArray()),back=N[0][2]+N[1][2]+N[2][2]<0;v.forEach((w,e)=>{const d=N[e];pos.push(w[0]+d[0]*grow,w[1]+d[1]*grow,w[2]+d[2]*grow);nor.push(...d);uv.push(...(uvOf?uvOf(w,back):[w[0]/12,w[1]/12]))})}});
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(Array.from({length:pos.length/3},(_,i)=>i));return g};
/** Take triangles away from a mesh, by where their corners are in inches. */
const trim=(body,drop)=>{body.updateMatrixWorld(true);const inv=body.children[0].matrixWorld.clone().invert(),a=V(),m=new T.Matrix4();body.traverse(o=>{if(!o.isMesh||!o.geometry.index)return;m.copy(inv).multiply(o.matrixWorld);const p=o.geometry.attributes.position,ix=o.geometry.index,out=[];for(let i=0;i<ix.count;i+=3){const t=[0,1,2].map(j=>ix.getX(i+j));if(!t.some(j=>drop(a.fromBufferAttribute(p,j).applyMatrix4(m).toArray(),o.material)))out.push(...t)}if(out.length<ix.count){o.geometry=o.geometry.clone();o.geometry.setIndex(out)}})};
let vestMat=null;
const GLOVE=['cloth',{color:'#d8b36a',rough:.8}];
/** An arm from the shoulder over the elbow to the wrist, and an open hand that points along up, with its palm facing you. */
const arm=(k,shirt,s,el,wr,up,flat)=>{const m=['cloth',{color:shirt}],sh=[s*6.3,53.2,-.1],soft=(a,b,r,q)=>{const d=V(...b).sub(V(...a)),l=d.length(),h=k.at(...a);h.group.quaternion.setFromUnitVectors(V(0,1,0),d.normalize());h.lathe(m,[[0,-r*.9],[r*.75,-r*.7,r*.5],[r,0],[q,l],[0,l+q*.7]],0,0,0,{seg:14})};soft(sh,el,2.35,1.8);soft(el,wr,1.85,1.35);
 const h=k.at(...wr);h.group.quaternion.setFromUnitVectors(V(0,1,0),V(...up).normalize());if(flat!==undefined)h.group.rotateY(flat);h.lathe(GLOVE,[[1.3,-1.4],[1.75,-1.2,.2],[1.5,1],[1.2,1.4],[0,1.4]],0,0,0,{seg:12});h.box(GLOVE,3.5,3.8,1.3,0,2.7,0,{r:.6,s:3});for(let i=0;i<4;i++)h.box(GLOVE,1.02,3.4-Math.abs(i-1.6)*.35,1.1,-1.38+i*.92,5.4,0,{r:.42,s:2});h.box(GLOVE,.95,2.8,1,s*2.3,3.2,.2,{r:.45,s:2,rot:[0,0,-s*.6]})};
/** Somebody on the site. */
const figure=(name,o={})=>{
 const man=new T.Group(),R={man,body:{},arms:{}},sit=!!o.sit,hip=sit?19.6:35.6,low=hip-35.6,shirt=o.color||'#3d5a73',skin=o.skin||'#c9966f',pants=o.pants||'#39424b',hair=o.hair||'#33261d';man.name=name;man.userData.part=name;man.userData.keep=true;vestMat=vestMat||P.rdVest();
 const cloth=Rig.skin('cloth',{color:shirt}),bare=Rig.skin('skinTone',{color:skin});
 for(const p of o.poses||[sit?'lap':'stand']){const b=G.person({color:shirt,pants,skin,hair,cut:o.cut||'short',sit,pose:p,look:o.look||[0,0],fine:o.fine||.4});b.userData.keep=true;man.add(b);R.body[p]=b;
  if(sit){const ok=new Set([cloth,bare,Rig.skin('cloth',{color:pants}),Rig.skin('plastic',{color:'#1c2023',rough:.6}),Rig.skin('cloth',{color:hair,rough:.7})]);b.traverse(m=>{if(m.isMesh&&!ok.has(m.material))m.visible=false})}
  if(o.flag)trim(b,(v,m)=>(m===bare&&v[1]<52)||(m===cloth&&Math.abs(v[0])>6.9&&v[1]<54));
  const vest=peel(b,(v,m)=>{const y=v[1]-low;return m===cloth&&y>34.5&&y<59.5&&Math.abs(v[0])<7.3-clamp((y-46)/9,0,1)*1.6&&v[2]<6.4},.3,(v,back)=>[((v[0]*(back?-1:1)+9)/18+(back?1:0))/2,(v[1]-low-34)/26]);
  const w=Rig.gear(k=>{k.add(vest,vestMat,0,0,0);if(!o.flag)k.add(peel(b,(v,m)=>m===bare&&v[1]-low<52,.16),GLOVE,0,0,0)});w.userData.keep=true;b.add(w)}
 if(o.flag){const mk=(id,f)=>{const q=Rig.gear(f);q.userData.keep=true;man.add(q);R.arms[id]=q};
  mk('hold',k=>{arm(k,shirt,-1,[-17,51.6,2],[-26,51.8,7],[-.2,.1,1],0)});
  mk('stop',k=>{arm(k,shirt,1,[14.6,50.4,3.6],[15.6,59.8,7.4],[.02,1,.06])});
  mk('slow',k=>{arm(k,shirt,1,[11.4,44.8,3.6],[7,46.6,12.8],[-.75,.25,.7])});
  const p=Rig.gear(k=>{const q=k.at(-27.6,0,11);q.group.userData.keep=true;R.turn=q.group;q.cyl(['wood',{color:'#d8c7a2'}],.7,93,0,46.5,0,{seg:10});q.cyl('steel',10.8*.98,.22,0,84,0,{axis:'z',seg:8,bevel:0,rot:null}).rotation.set(PI/2,PI/8,0);q.print(P.rdPaddle('stop'),24,24,0,84,.9);q.print(P.rdPaddle('slow'),24,24,0,84,-.9,[0,PI,0])});p.name='rdPaddle';p.userData.part='rdPaddle';p.userData.keep=true;man.add(p);
  R.show=v=>{R.arms.stop.visible=v==='stop';R.arms.slow.visible=v!=='stop';R.turn.rotation.y=v==='stop'?0:PI};R.show('stop')}
 const wear=Rig.gear(k=>{const h=k.at(0,hip+22.4,-.1);h.group.userData.keep=true;const q=h.at();if(o.look)q.group.rotation.y=o.look[0];HEAD.glasses(q);HEAD.hat(q,o.hat||'#f2c230')});man.add(wear);
 R.pose=p=>{for(const q in R.body)R.body[q].visible=q===p};R.pose((o.poses||[sit?'lap':'stand'])[0]);
 R.at=v=>{man.visible=!!v;if(v){man.position.set(F(v[0]),F(v[3]||0),F(v[1]));man.rotation.y=v[2]||0}};return R};

/* ---------- pieces ---------- */
const cone=(k,x,z,s=1,plain)=>{const q=k.at(x,0,z);q.group.scale.setScalar(s);q.box(['rubber',{color:'#1d2022'}],14,1.2,14,0,.6,0,{r:.2});q.lathe(['plastic',{color:'#ee5a1b',rough:.5}],[[0,29],[1.4,28.6],[5.2,1.2],[0,1.2]],0,0,0,{seg:14});if(!plain)for(const [a,b,c,d] of [[2.02,25.4,3.02,19.4],[3.4,17.2,4.08,13.2]])q.lathe(['plastic',{color:'#f7f7f3',rough:.35}],[[a,a===2.02?25.4:17.2],[c,d]],0,0,0,{seg:14});return q};
const wheel=(k,x,y,z,r,w,hub='#d8d8d2')=>{for(const s of [-1,1]){const q=k.at(x,y,z*s,[s*PI/2,0,0]);q.lathe(['rubber',{color:'#1b1e20'}],[[r*.56,w/2],[r*.9,w/2,1.2],[r,w*.36,1],[r,-w*.36,1],[r*.9,-w/2,1.2],[r*.56,-w/2]],0,0,0,{seg:24});q.lathe(['paint',{color:hub}],[[0,w*.3],[r*.2,w*.32,.4],[r*.24,w*.1],[r*.5,w*.16],[r*.57,w*.5,.2],[r*.57,-w*.4],[0,-w*.4]],0,0,0,{seg:18})}};
const cabin=(k,m,x0,x1,y0,y1,w,o={})=>{const t=3,mid=(x0+x1)/2,L=x1-x0;for(const x of [x0+t/2,x1-t/2])for(const z of [-w/2+t/2,w/2-t/2])k.box(m,t,y1-y0,t,x,(y0+y1)/2,z,{r:.3});k.box(m,L+4,3.4,w+3,mid,y1+1.4,0,{r:.8});if(o.bare)return;const g=['glass',{color:'#bfe0ea',clear:.15,rough:.03}];for(const s of [-1,1])k.box(g,L-t*2,y1-y0,.3,mid,(y0+y1)/2,s*(w/2-1),{r:.05});for(const x of [x0+1,x1-1])k.box(g,.3,y1-y0,w-t*2,x,(y0+y1)/2,0,{r:.05})};
const lite=k=>({...k,box:(m,w,h,d,x,y,z,o={})=>(o.r??0)<=.3?k.add(new T.BoxGeometry(w,h,d),m,x,y,z,o.rot):k.box(m,w,h,d,x,y,z,{...o,s:o.s?2:1}),cyl:(m,r,h,x,y,z,o={})=>k.cyl(m,r,h,x,y,z,{steps:1,...o,seg:o.seg||(r>4?26:14)}),lathe:(m,p,x,y,z,o={})=>k.lathe(m,p,x,y,z,{steps:2,...o}),at:(...a)=>lite(k.at(...a)),part:(...a)=>lite(k.part(...a))});
const flatMat=(color,op=.45)=>new T.MeshBasicMaterial({color,transparent:true,opacity:op,depthWrite:false,side:T.DoubleSide});

/** The way of the trucks: in from the right, around the pile, out to the left. */
const WAY=new T.CatmullRomCurve3([[1240,182],[980,182],[800,150],[742,20],[736,-180],[640,-420],[400,-560],[0,-590],[-400,-560],[-660,-430],[-768,-200],[-782,10],[-860,150],[-1040,182],[-1260,182]].map(([x,z])=>V(x,0,z)));WAY.arcLengthDivisions=400;
const onWay=t=>{const p=WAY.getPointAt(clamp(t,0,1)),d=WAY.getTangentAt(clamp(t,0,1));return[p.x,p.z,Math.atan2(d.z,-d.x)]};

G.rdSite=()=>{const R={},lampG=[];
 const g=Rig.gear(kit=>{const k=lite(kit),part=k.part,keep=q=>{q.group.userData.keep=true;return q};
  const dark=['paint',{color:'#2f363b'}],grey=['paint',{color:'#8b9296'}],yel=['paint',{color:'#e8b021'}],hazard=['paint',{color:'#f2c230',rough:.5}],pine=['wood',{color:'#c99e64'}],white=['paint',{color:'#eeeee8'}],red=['paint',{color:'#d3271b'}];

  /* ----- the board with three plans ----- */
  {const b=keep(k.at(-300,0,-60));R.board=b.group;const q=b.part('rdBoard');q.box(['osb'],152,66,1,0,62,-1.2,{r:.2});for(const x of [-70,70]){q.box(pine,3.4,96,3.4,x,48,-3.6,{r:.2});q.box(pine,3,3,44,x,1.6,0,{r:.2})}q.print(P.rdKey(),110,9.2,0,34.6,-.55);['a','b','c'].forEach((n,i)=>{const s=b.part('rdPlan'+n.toUpperCase(),(i-1)*49,66,-.4);s.box(['paper',{color:'#fbfaf4'}],47,42.8,.3,0,0,0,{r:.05});s.print(P.rdPlan(n),46.6,42.4,0,0,.2)})}

  /* ----- the dump truck. 0 is its middle, and it looks toward -x. ----- */
  {const t=keep(k.at());R.truck=t.group;const m=keep(t.at(150,0,0)),blue=['paint',{color:'#2d628f'}],bed=['paint',{color:'#7b858a'}],a=m.part('rdTruck');a.box(dark,268,9,34,-142,33,0,{r:.6});wheel(a,-243,20,37,20,12);wheel(a,-104,20,36,20,20);wheel(a,-58,20,36,20,20);
   a.box(blue,54,30,66,-268,54,0,{r:4,s:3});a.box(blue,58,32,82,-222,56,0,{r:2,s:2});a.box(dark,3,16,78,-297,34,0,{r:1});a.box('chrome',2,22,34,-295.6,56,0,{r:.5});for(const z of [-28,28]){a.cyl(dark,5.2,1.4,-295.8,50,z,{axis:'x',seg:18});a.box(blue,44,5,16,-243,43,z*1.42,{r:1.6})}cabin(a,blue,-250,-196,72,106,80);a.box(dark,26,10,30,-214,50,54*0+40,{r:.3}).visible=false;a.cyl('chrome',3,74,-190,76,-38,{seg:14});a.box(dark,20,5,64,-236,74,0,{r:1.4});a.ring(dark,7.5,.7,-232,80,19,{rot:[0,0,-1],thin:6,seg:20});
   for(const s of [-1,1]){a.box(dark,.5,30,.5,-250,57,s*41.2,{r:.1});a.box(dark,.5,30,.5,-196,57,s*41.2,{r:.1});a.box('chrome',6,1.4,1,-203,64,s*41.8,{r:.3});a.box(dark,24,2,9,-222,30,s*42,{r:.3})}
   a.box(bed,184,4,92,-94,48,0,{r:.4});for(const s of [-1,1]){a.box(bed,184,42,3,-94,70,s*45,{r:.4});for(let i=0;i<7;i++)a.box(bed,4,40,4,-176+i*28,70,s*48,{r:.4});a.box(bed,188,4,6,-94,92,s*46,{r:.6})}a.box(bed,4,60,92,-185,78,0,{r:.6});a.box(bed,58,3.4,92,-212,109,0,{r:.8});a.add(form.plate([[-92,0],[92,0],[70,20,14],[20,30,18],[-30,26,18],[-74,14,10]],80,{bevel:3}),['soil',{color:'#8a6b4c'}],-96,74,0);
   a.box(bed,4,42,90,-3,70,0,{r:.5});for(const z of [-30,0,30])a.box(bed,2.6,40,5,.2,70,z,{r:.4});a.box(dark,5,9,88,-7,36,0,{r:.6});for(const s of [-1,1])a.box(['rubber',{color:'#1b1e20'}],1,24,24,-22,18,s*36,{r:.2});
   for(const s of [-1,1]){a.tube(dark,[[-250,96,s*41],[-254,98,s*54],[-254,72,s*54],[-250,74,s*41]],.8,{bend:2,seg:6});a.box(dark,3.4,20,10,-253,85,s*56,{r:1.2});a.box('chrome',.6,17,8,-251,85,s*56,{r:.3})}
   const seat=m.part('rdSeat',-214,0,-18);for(const z of [0,36]){const q=z?a.at(-214,0,18):seat;q.box(['cloth',{color:'#4c555b'}],19,6,18,1,54.6,0,{r:2,s:2});q.box(['cloth',{color:'#4c555b'}],5,28,18,11,70,0,{r:2,s:2})}
   for(const s of [-1,1]){const l=new T.MeshStandardMaterial({color:'#8e1a14',emissive:new T.Color('#ff2a18'),emissiveIntensity:0,roughness:.35}),q=m.part('rdStop');q.add(new T.BoxGeometry(1.4,6,11),l,-4+0,36,s*34).position.x=-3.9;R['stop'+s]=l}
   const good=keep(m.at());R.good=good.group;const lamp=(q,z)=>q.cyl(['glass',{color:'#fff6da',clear:.8}],4.4,1.6,-296.6,50,z,{axis:'x',seg:18});lamp(a,-28);lamp(good,28);
   const bad=keep(m.at());R.bad=bad.group;{const q=bad.part('rdLamp',-296.6,50,28);q.cyl(['enamel',{color:'#0c0f11'}],4.5,.5,0,0,0,{axis:'x',seg:18});q.ring('chrome',4.7,.5,-.4,0,0,{axis:'x',thin:6,seg:20});for(const [y,z,a1] of [[2.6,-2.4,.4],[-2.8,1.6,2],[2,3,4],[-2,-3,1.2]])q.plate(['glass',{color:'#eef7fa',clear:.75}],[[-1.7,-1.2],[1.5,-.8],[.2,1.9]],.2,-.7,y,z,{rot:[a1,-PI/2,0],bevel:.02});q.tube(['rubber',{color:'#d3271b'}],[[-.4,-1,0],[-2.2,-3.4,.6],[-1.6,-6.6,1.4]],.3,{soft:true,steps:10,seg:5});
    const w=bad.part('rdGlass',-250.6,89,12);w.print(P.rdCrack(),44,33,-.3,0,0,[0,-PI/2,0]);
    const c=bad.part('rdTire',-58,20,47);const cut=[[-9,8.6],[-5,11.8],[1,13],[7,11.4],[10.4,8],[6,9.4],[0,10.6],[-5,9.8]];c.plate(['enamel',{color:'#0a0b0c'}],cut.map(p=>[p[0],p[1]]),.8,0,2,-.6,{bevel:.1});for(let i=0;i<9;i++)c.cyl(['cloth',{color:'#e9e1cc'}],.24,2.6,-7.4+i*1.95,13.2+Math.sin(i/8*PI)*1.3-.4,-.1,{rot:[0,0,.3-i*.08],seg:5});c.plate(['rubber',{color:'#34393c'}],[[-9,7.8],[0,9.6],[8,8],[4,5.6],[-4,5.2]],.8,0,1.4,.1,{rot:[-.35,0,0],bevel:.2});
    const d=bad.part('rdMud',-223,55,41.6),r=rng(12);for(let i=0;i<26;i++){const s=1+r()*4.4,x=-20+r()*40,y=-14+r()*r()*20;d.cyl(['soil',{color:i%3?'#7a5c3c':'#6b4f33'}],s,.4,x,y,0,{axis:'z',seg:9}).scale.set(1,1,.7)}
    const e=bad.part('rdDent',-134,72,47.6);e.ball(['paint',{color:'#5c666b'}],8.4,0,0,-1.4,{seg:16}).scale.set(1.25,.62,.1);e.ball(['paint',{color:'#525c61'}],4.6,1.4,-.8,-.5,{seg:14}).scale.set(1.2,.6,.1);for(let i=0;i<4;i++)e.box(['paint',{color:'#a9563a'}],9-i*1.4,.5,.3,1+i,-3+i*1.8,.6,{r:.05,rot:[0,0,.3]})}
   R.tSeat=[m.at(-216,36,18,[0,-PI/2,0]).group,m.at(-216,36,-18,[0,-PI/2,0]).group];for(const q of R.tSeat)q.userData.keep=true;
   const bl=keep(m.at());R.meiBelt=bl.group;bl.tube(['cloth',{color:'#e8611c'}],[[-209,86,-26],[-222,76,-18],[-224,63,-11]],1,{soft:true,steps:12,seg:6});bl.tube(['cloth',{color:'#e8611c'}],[[-216,60,-27],[-227,61,-18],[-216,60,-9]],1,{soft:true,steps:12,seg:6})}

  /* ----- the roller. It looks toward -x. ----- */
  {const o=keep(k.at());R.roller=o.group;const b=keep(o.at());R.rollTip=b.group;const w=keep(b.at());R.rollBody=w.group;const y=['paint',{color:'#e6a817'}],a=w.part('rdRoller'),d=w.part('rdDrum');
   d.cyl(['steel',{color:'#9aa2a6',rough:.4}],24,66,-52,24,0,{axis:'z',seg:44,bevel:.6});for(const s of [-1,1]){d.cyl(dark,19,.6,-52,24,s*33,{axis:'z',seg:32});a.box(y,64,9,4,-46,27,s*36.4,{r:.8});a.cyl(dark,6,5,-52,24,s*35,{axis:'z',seg:20});a.box(y,5,30,4,-16,36,s*36.4,{r:.6})}a.box(y,6,12,76,-81,27,0,{r:1});a.box(y,8,20,72,-14,34,0,{r:1});
   a.cyl(dark,6,24,-6,30,0,{seg:20});wheel(a,50,24,27,24,15,'#e6a817');a.box(dark,84,12,34,34,30,0,{r:1});a.box(y,52,25,48,62,52,0,{r:4,s:3});for(let i=0;i<5;i++)a.box(dark,.6,13,2.4,88.2,52,-12+i*6,{r:.1});a.cyl('chrome',2,16,74,70,-14,{seg:12});a.box(dark,38,3,56,6,38,0,{r:.6});for(const s of [-1,1]){a.box(y,10,2,12,-4,24,s*31,{r:.4});a.tube(dark,[[-12,39,s*27],[-12,56,s*27],[4,56,s*27]],1,{bend:3,seg:7})}
   a.box(dark,14,8,18,14,43,0,{r:1});a.box(['plastic',{color:'#22272b',rough:.6}],17,5,19,13,49,0,{r:1.6,s:2});a.box(['plastic',{color:'#22272b',rough:.6}],5,20,19,23,59,0,{r:1.6,s:2,rot:[0,0,-.12]});a.box(dark,7,24,14,-13,50,0,{r:1.2});a.box(dark,9,3,22,-14,63,0,{r:.8,rot:[0,0,.3]});a.ring(dark,7,.8,-7,65,0,{rot:[0,0,-.62],thin:7,seg:22});
   w.part('rdLabel',50,56,24.3).print(P.rdWarn(),20,11.8,0,0,.1);
   for(const s of [-1,1]){a.box(y,5,24,5,30,52,s*27,{r:.6});a.box(dark,7,7,6.4,30,63,s*27,{r:.8})}
   const f=keep(w.part('rdFrame',30,63,0));R.frame=f.group;for(const s of [-1,1])f.box(y,4.4,38,4.4,0,18,s*27,{r:.6});f.box(y,4.4,4.4,58.4,0,37,0,{r:.6});f.box(y,3.4,3.4,52,0,20,0,{r:.4});f.cyl(['glass',{color:'#ff9d1e',clear:.75}],3,4.4,0,41.6,18,{seg:14});
   const p=keep(w.part('rdPin'));R.pin=p.group;p.cyl(red,1.5,13,0,0,0,{axis:'z',seg:12});p.ring(red,3,.6,0,0,7.4,{axis:'x',thin:6,seg:18});const c=w.at();for(let i=0;i<4;i++)c.ring('steel',1,.24,33.6+i*.3,58-i*1.7,31,{rot:[i%2?PI/2:0,0,i%2?0:PI/2],thin:5,seg:10});
   const org=['cloth',{color:'#f0641a'}],u=keep(w.part('rdBelt')),q=keep(w.part('rdBelt'));R.beltOff=u.group;R.beltOn=q.group;for(const s of [-1,1]){u.tube(org,[[17,51,s*9.6],[12,53,s*11],[6,48,s*12.4],[4,40,s*13]],1.3,{soft:true,steps:16,seg:7});u.box('chrome',2.8,4,1,4,38.6,s*13,{r:.4})}q.tube(org,[[18,50.5,-10],[9,57,-9.4],[2.6,58.4,-4],[2.2,58.4,0],[2.6,58.4,4],[9,57,9.4],[18,50.5,10]],1.3,{soft:true,steps:30,seg:7});q.box('chrome',1.6,3.8,4.4,1.2,58.4,0,{r:.5});
   const s=keep(w.part('rdSafe'));R.safe=s.group;const sm=new T.MeshBasicMaterial({color:'#1fbf6b',transparent:true,opacity:.4,depthWrite:false});s.add(new T.BoxGeometry(34,46,34),sm,8,76,0);R.rSeat=keep(w.at(14,33.4,0,[0,-PI/2,0])).group}

  /* ----- the skid steer. It looks toward -x. ----- */
  {const o=keep(k.at());R.steer=o.group;const y=['paint',{color:'#e8761c'}],a=o.part('rdSteer');for(const x of [-24,26])wheel(a,x,16,29,16,12,'#e6e2d6');a.box(y,82,24,42,4,29,0,{r:2,s:2});a.box(dark,74,8,44,2,15,0,{r:1});a.box(y,28,34,44,40,50,0,{r:4,s:3});for(let i=0;i<5;i++)a.box(dark,.6,16,3,54.4,50,-12+i*6,{r:.1});
   a.box(dark,3,46,3,-22,62,-16,{r:.4});a.box(dark,3,46,3,-22,62,16,{r:.4});for(const s of [-1,1]){a.box(dark,3,46,3,22,62,s*16,{r:.4});a.box(dark,44,3,3,0,42,s*16,{r:.4});for(let i=0;i<6;i++)a.box(dark,.9,40,.9,-15+i*6,63,s*16,{r:.1});for(let i=0;i<3;i++)a.box(dark,40,.9,.9,0,52+i*10,s*16,{r:.1})}a.box(dark,48,3.4,37,0,86,0,{r:1});a.box(['plastic',{color:'#22272b'}],17,6,18,8,42,0,{r:1.6,s:2});a.box(['plastic',{color:'#22272b'}],5,22,18,18,55,0,{r:1.6,s:2});for(const s of [-1,1])a.tube(dark,[[-8,40,s*11],[-10,54,s*11]],1,{seg:7});
   for(const s of [-1,1]){a.box(y,12,44,5,46,50,s*25,{r:1});a.box(dark,18,1.6,8,-34,24,s*12,{r:.3})}
   const br=keep(o.part('rdBrake',-12,42,15));R.brk=br.group;br.box(red,1.6,12,1.6,0,6,0,{r:.4});br.ball(red,1.9,0,12,0,{seg:12});
   const arm=keep(o.at(46,68,0));R.arm=arm.group;const m=arm.part('rdSteer');for(const s of [-1,1]){m.tube(y,[[0,0,s*25],[-66,-6,s*25],[-92,-22,s*25],[-104,-54,s*25]],3.6,{bend:10,seg:8});m.tube('chrome',[[-12,-28,s*25],[-40,-6,s*25]],1.7,{seg:8})}m.box(y,5,7,54,-94,-28,0,{r:.8});
   const bk=keep(arm.at(-104,-54,0));R.buck=bk.group;const u=bk.part('rdBucket'),steel=['paint',{color:'#5c5f60'}],prof=[[-38,-13.4,.3],[-4,-13.6,5],[2,12,3],[-12,20,.4],[-14,18,.4],[-2,10,2],[-7,-11,3],[-38,-12.2,.3]];u.plate(steel,prof,68,0,0,0,{bevel:.2});for(const s of [-1,1])u.plate(['paint',{color:'#6c7071'}],[[-37,-13.2,.3],[-4,-13.4,5],[2,12,3],[-13,19,1]],1.6,0,0,s*34,{bevel:.2});
   R.kSeat=keep(o.at(8,26,0,[0,-PI/2,0])).group}

  /* ----- cones ----- */
  {R.tap=[];const w=keep(part('rdCones'));R.taper=w.group;for(let i=0;i<12;i++){const q=keep(cone(w,0,0,1.25));R.tap.push(q.group)}
   const cg=new T.BufferGeometry();cg.setAttribute('position',new T.Float32BufferAttribute(new Float32Array(18),3));cg.setAttribute('normal',new T.Float32BufferAttribute([0,1,0,0,1,0,0,1,0,0,1,0,0,1,0,0,1,0],3));cg.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(12),2));const cm=new T.Mesh(cg,flatMat('#ff7a1a',.34));cm.frustumCulled=false;cm.userData.loose=true;w.group.add(cm);R.shut=cm;
   const l=keep(part('rdLane'));R.lane=l.group;R.gap=[];for(let i=0;i<6;i++){const q=cone(l,TAP0-60-i*120,247,1.25);if(i>0&&i<4){q.group.userData.keep=true;R.gap.push(q.group)}}for(let i=0;i<4;i++)cone(l,-420-i*230,246-i*42,1.25);
   const s=keep(part('rdStack',930,0,70));R.stack=s.group;for(const [x,z,n] of [[0,0,6],[20,4,5]])for(let i=0;i<n;i++)cone(s,x,z,1.25).group.position.y=i*5.4;
   const f=keep(part('rdKit',1012,0,58));R.kit=f.group;for(const [x,z,t] of [[0,0,['ROAD','WORK','AHEAD']],[17,9,['BE','PREPARED','TO STOP',62]]]){const q=f.at(x,0,z,[-.22,0,0]);q.print(P.rdDiamond(t),50,50,0,25,.6);q.box('galv',1.6,40,1.6,0,24,-1.2,{r:.2})}
   const h=keep(part('rdAhead'));R.ahead=h.group;for(const [x,t] of [[1510,['ROAD','WORK','AHEAD']],[1350,['BE','PREPARED','TO STOP',62]]]){const q=h.at(x,0,78,[0,PI/2,0]);q.box('galv',2,40,1,0,20,-1,{r:.2});q.print(P.rdDiamond(t),50,50,0,58,.6);for(const s of [-1,1])q.box('galv',2,2,36,s*13,1,0,{r:.2,rot:[0,s*.4,0]});q.box(dark,14,1,14,0,.6,0,{r:.2})}}

  /* ----- the hole: boards around it, a sign stand, the signs to choose from ----- */
  {const p=keep(part('rdPlate'));R.plate=p.group;p.box(['steel',{color:'#6d6a66',rough:.6}],150,1.4,132,0,1,183,{r:.3});for(let i=0;i<6;i++)for(let j=0;j<5;j++)p.box(['steel',{color:'#7f7c78'}],7,.3,1.4,-60+i*24,1.8,135+j*24,{r:.05,rot:[0,(i+j)%2?.8:-.8,0]});
   const st=keep(part('rdPost',0,0,270*0+112));R.post=st.group;for(const x of [-17,17])st.box('galv',1.6,62,1.6,x,31,0,{r:.2});for(const y of [30,61])st.box('galv',36,1.6,1.6,0,y,0,{r:.2});for(const x of [-17,17])st.box('galv',1.6,1.6,28,x,.9,0,{r:.2});
   R.posted={};for(const n of ['danger','caution','safe']){const q=keep(st.at(0,46,1.4));q.box('aluminum',38,30.4,.5,0,0,-.4,{r:.1});q.print(P.rdSign(n),38,30.4,0,0,.1);R.posted[n]=q.group}
   const c=keep(k.at(0,0,0));R.signs=c.group;[['rdCaution','caution'],['rdFirst','safe'],['rdDanger','danger']].forEach(([n,t],i)=>{const q=c.part(n,-160+0,0,0);q.group.position.set(-52+i*52,0,268);q.box(pine,2.4,2.4,16,-14,18,-5,{r:.2});q.box(pine,2.4,2.4,16,14,18,-5,{r:.2});for(const x of [-14,14]){q.box(pine,2.4,46,2.4,x,23,-1.6,{r:.2,rot:[-.16,0,0]});q.box(pine,2.4,42,2.4,x,20,-11,{r:.2,rot:[.3,0,0]})}const f=q.at(0,34,.6,[-.16,0,0]);f.box('aluminum',44,35.2,.5,0,0,0,{r:.1});f.print(P.rdSign(t),44,35.2,0,0,.4)})}

  /* ----- night: what to choose from, and the barricades ----- */
  {const stripe=P.rdStripe();stripe.emissiveMap=stripe.map;R.stripe=stripe;const barr=(q)=>{for(const x of [-26,26]){q.box(white,2,44,2,x,22,4,{r:.2,rot:[-.16,0,0]});q.box(white,2,44,2,x,22,-4,{r:.2,rot:[.16,0,0]})}for(const [y,z] of [[36,2.6],[22,4.9]])for(const s of [-1,1]){const b=q.at(0,y,s*z,[-s*.16,s<0?PI:0,0]);b.box(white,58,8,.8,0,0,0,{r:.1});b.print(stripe,57.6,7.4,0,0,.6)}for(const x of [-20,20]){q.box(['paint',{color:'#2b2f32'}],6,5,4,x,45.6,0,{r:.6});const l=new T.MeshStandardMaterial({color:'#ffb02a',emissive:new T.Color('#ff9a10'),emissiveIntensity:0,roughness:.3,transparent:true});q.add(form.cyl(3.6,2.6,{seg:18,bevel:.3}),l,x,51.6,0,[PI/2,0,0]).renderOrder=60;lampG.push(l)}};
   const c=keep(k.at(0,0,0));R.pick5=c.group;const p=c.part('rdCone1',170,0,150);cone(p,0,0,1.1,1);const t=c.part('rdTape',262,0,150);for(const x of [-28,28]){t.box(pine,1.6,40,1.6,x,20,0,{r:.1});t.box(pine,12,1.4,12,x,.8,0,{r:.1})}t.tube(['plastic',{color:'#f5d21a'}],[[-28,35,0],[-10,31.6,.4],[12,31.2,-.3],[28,35,0]],1,{soft:true,steps:16,seg:6}).scale.set(1,1,.3);const b=c.part('rdBarr',362,0,150);barr(b);
   const n=keep(part('rdBarrs'));R.barrs=n.group;for(const [x,z,a] of [[240,122,0],[330,122,0],[405,96,-.9],[160,96,.9]])barr(n.at(x,0,z,[0,a,0]))}

  /* ----- the tire shop: a mat, a cage, a compressor, a wheel ----- */
  {const c=keep(k.at(CAGE[0],0,CAGE[1]));R.shop=c.group;const m=c.part('rdComp',118,0,-26);m.cyl(['paint',{color:'#b52a20'}],10,42,0,18,0,{axis:'x',seg:28,bevel:4});for(const x of [-14,14])m.box(dark,3,8,16,x,4,0,{r:.5});m.box(dark,24,3,14,0,29,0,{r:.6});m.cyl(['paint',{color:'#3a4247'}],6,13,-5,36,0,{axis:'x',seg:20,bevel:1});m.box('aluminum',9,13,9,9,37,0,{r:1.2});
   k.group;c.box(['rubber',{color:'#3a3f42'}],330,.8,150,-6,.4,10,{r:.2});const b=c.part('rdCage');for(const s of [-1,1])b.box(hazard,60,5,5,0,4,s*16,{r:.5});for(const x of [-26,26])b.box(hazard,5,5,36,x,4,0,{r:.5});for(let i=0;i<5;i++){const x=-24+i*12;b.tube(hazard,[[x,5,-16],[x,56,-16],[x,56,16],[x,5,16]],2.1,{bend:9,seg:9})}for(const s of [-1,1]){b.box(hazard,56,3.4,1.4,0,30,s*18.2,{r:.3});b.box(hazard,56,3.4,1.4,0,52,s*17,{r:.3})}
   const z=keep(c.part('rdThrow'));R.throwZone=z.group;for(const s of [-1,1]){const q=new T.Mesh(new T.PlaneGeometry(46,110),flatMat('#d3180c',.42));q.rotation.x=-PI/2;q.position.set(0,1.2,s*74);z.group.add(q)}
   R.hose=keep(c.part('rdHose'));}

  /* ----- the edge of the fill: the red strip, the line, the crack ----- */
  {const e=keep(k.at(0,EDGE[1],EDGE[0]));R.edge=e.group;const s=e.part('rdEdge');const q=new T.Mesh(new T.PlaneGeometry(660,48),flatMat('#d3180c',.4));q.rotation.x=-PI/2;q.position.set(1330,.7,-24);s.group.add(q);const l=e.part('rdLine');l.box(['paint',{color:'#ffffff',rough:.8}],660,.5,3.4,1330,.7,-49,{r:.05});for(let i=0;i<5;i++){l.box(pine,1.6,34,1.6,1030+i*150,17,-49,{r:.1});l.box(['plastic',{color:'#ff5a13'}],12,8,.4,1036+i*150,30,-49,{r:.05})}
   const c=keep(k.part('rdCrack',0,EDGE[1],EDGE[0]));R.crack=c.group;const r=rng(9),pts=[];for(let i=0;i<=16;i++)pts.push([1170+i*18,.5,-15-r()*10-Math.sin(i/16*PI)*9]);c.tube(['enamel',{color:'#17100a',rough:1}],pts,2,{seg:5}).scale.set(1,.2,1);for(let i=0;i<26;i++){const s2=2+r()*5;c.box(['soil',{color:'#7a5f41'}],s2*1.5,s2,s2,1190+r()*250,-6-r()*36,14+r()*56,{r:.3,rot:[r()*3,r()*3,0]})}}

  /* ----- one-way arrows on the ground ----- */
  {const a=keep(part('rdArrows'));R.arrows=a.group;const m=new T.MeshBasicMaterial({color:'#18a558',side:T.DoubleSide});for(let i=0;i<22;i++){const [x,z,h]=onWay(.1+i/21*.8),s=new T.Shape([[-34,0],[0,-26],[0,-10],[34,-10],[34,10],[0,10],[0,26]].map(p=>new T.Vector2(...p))),q=new T.Mesh(new T.ShapeGeometry(s),m);q.rotation.set(-PI/2,0,0);const h2=new T.Group();h2.position.set(x,1.2,z);h2.rotation.y=h;h2.add(q);a.group.add(h2)}}

  /* ----- gates ----- */
  for(const [n,x,s,c] of [['GATE 1',G1,'TRUCKS IN','#17834a'],['GATE 2',G2,'TRUCKS OUT','#c8141b']]){const q=k.at(x,0,44);for(const e of [-1,1]){q.box(hazard,5,72,5,e*126,36,0,{r:.6});q.box(['concrete'],18,6,18,e*126,3,0,{r:.6})}const b=q.at(-148,0,14);b.box('galv',2,60,2,0,30,-1.4,{r:.2});b.print(P.rdGate(n,s,c),44,22,0,60,.2);b.box('aluminum',44,22,.5,0,60,-.3,{r:.1});if(n==='GATE 1'){const t=keep(q.part('rdGate',122,0,0));R.gate=t.group;for(const y of [14,48])t.box(hazard,240,3,3,-120,y,0,{r:.4});for(let i=0;i<=6;i++)t.box(hazard,2.4,36,2.4,-4-i*38.6,31,0,{r:.3})}}

  /* ----- cars ----- */
  R.cars=[['#a8322b',1],['#e2e4e2',0]].map(([c],i)=>{const q=keep(k.part('rdCar',1500+i*240*0-i*2300,0,LANE[i]));q.plate(['gloss',{color:c}],[[-92,12,3],[-94,30,6],[-54,37,8],[-30,56,9],[36,56,9],[64,38,8],[92,34,6],[92,12,3]],66,0,0,0,{bevel:4});q.plate(['glass',{color:'#1d2a33',clear:.95,rough:.1}],[[-47,38,3],[-27,53,6],[33,53,6],[54,38,3]],67.2,0,0,0,{bevel:1});{const w=q.at(-42.9,47.2,0,[0,0,-.9]);w.plate(['glass',{color:'#1d2a33',clear:.95,rough:.1}],[[-28,-12,2],[28,-12,2],[24,9,3],[-24,9,3]],.8,0,0,0,{rot:[0,-PI/2,0],bevel:.1})}for(const x of [-58,58])wheel(q,x,13,29,13,9);for(const s of [-1,1]){const l=new T.MeshStandardMaterial({color:'#fff6dd',emissive:new T.Color('#fff0c8'),emissiveIntensity:0,roughness:.3});q.add(new T.BoxGeometry(2,6,13),l,-93.6,27,s*23);q.box(['plastic',{color:'#b3201a'}],2,6,12,92.6,28,s*24,{r:.4});(R.head=R.head||[]).push(l)}q.box(dark,2,5,40,-94,17,0,{r:.4});
   const bm=keep(q.at());(R.beam=R.beam||[]).push(bm.group);for(const s of [-1,1]){const w=new T.Shape([[-96,s*23-5],[-430,s*30-64],[-470,s*30],[-430,s*30+64],[-96,s*23+5]].map(p=>new T.Vector2(...p))),f=new T.Mesh(new T.ShapeGeometry(w),new T.MeshBasicMaterial({color:'#ffeeb8',transparent:true,opacity:.24,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending}));f.rotation.x=-PI/2;f.position.y=1.5;f.renderOrder=55;f.userData.loose=true;bm.group.add(f)}return q.group});
 });
 const S=g.userData;S.refs=R;

 /* ----- the wheel a student carries: a tire on a rim with a lock ring ----- */
 const tire=Rig.gear(k0=>{const k=lite(k0),q=k.at(0,20,0,[PI/2,0,0]);q.lathe(['rubber',{color:'#1b1e20'}],[[11.4,4.6],[17.6,5,1.4],[20,3.4,1],[20,-3.4,1],[17.6,-5,1.4],[11.4,-4.6]],0,0,0,{seg:40});for(let i=0;i<26;i++)q.box(['rubber',{color:'#24282a'}],1,7,1.2,Math.cos(i*.2417)*20,0,Math.sin(i*.2417)*20,{r:.05,rot:[0,-i*.2417,0]});q.lathe(['paint',{color:'#d9d5c6'}],[[4.6,-1],[8,-1.4,.6],[10.4,2],[11.6,4.4,.3],[11.6,-4.4,.3],[4.6,-2]],0,0,0,{seg:32});for(let i=0;i<6;i++)q.cyl(['enamel',{color:'#101315'}],1.1,.3,Math.cos(i*PI/3)*6.8,-.9,Math.sin(i*PI/3)*6.8,{seg:12})});
 {const r=Rig.gear(k=>{const q=k.at(0,20,5,[PI/2,0,0]);q.ring(['paint',{color:'#d3271b',rough:.4}],11.7,.85,0,0,0,{thin:9,seg:44});const c=k.at(-7.6,29.6,5.6);c.cyl('brass',.42,3,0,0,0,{axis:'z',seg:8})});r.name='rdRing';r.userData.part='rdRing';r.userData.keep=true;tire.add(r)}
 tire.name='rdWheel';tire.userData.part='rdWheel';tire.userData.keep=true;g.add(tire);S.wheel=tire;

 /* ----- people ----- */
 const amina=figure('rdFlagger',{color:'#46525c',skin:'#9a6642',hair:'#1c1512',cut:'bun',flag:1,fine:.6,hat:'#ff7a1a'}),two=figure('rdFlag2',{color:'#5d4a3a',skin:'#e3b893',flag:1,fine:.25,hat:'#ff7a1a'}),luis=figure('rdLuis',{color:'#7a3f35',skin:'#c08a5c',hair:'#1a1410',fine:.45,poses:['stand','table'],hat:'#f2c230'}),mei=figure('rdMei',{color:'#3f6a6e',skin:'#e6bd95',hair:'#14100e',cut:'bob',fine:.5,hat:'#2b6cb0'}),kofi=figure('rdKofi',{color:'#5a5f66',skin:'#6f4730',hair:'#120d0a',fine:.5,hat:'#ffffff'}),
  priya=figure('rdPriya',{color:'#6a4668',skin:'#a87048',hair:'#15100d',cut:'tail',sit:1,fine:.5,hat:'#f2c230'}),kofiS=figure('rdKofi',{color:'#5a5f66',skin:'#6f4730',hair:'#120d0a',sit:1,fine:.4,hat:'#ffffff'}),tomas=figure('rdDriver',{color:'#47586a',skin:'#c9966f',sit:1,fine:.3,hat:'#ffffff'}),meiS=figure('rdMei2',{color:'#3f6a6e',skin:'#e6bd95',hair:'#14100e',cut:'bob',sit:1,fine:.35,hat:'#2b6cb0'});
 for(const f of [amina,two,luis,mei,kofi])g.add(f.man);for(const [f,h] of [[priya,R.rSeat],[kofiS,R.kSeat],[tomas,R.tSeat[0]],[meiS,R.tSeat[1]]]){f.man.scale.setScalar(12);h.add(f.man)}
 {const bag=Rig.gear(k=>{k.box(['cloth',{color:'#8a5a2b'}],13,8,7,14,34*0+26,3,{r:2,s:3});k.tube(['cloth',{color:'#5e3c1c'}],[[9.6,29,3],[9.6,34.6,3],[13,35.6,3],[18.4,34.6,3],[18.4,29,3]],.6,{bend:2,seg:6})});bag.userData.keep=true;bag.position.x=F(-5);mei.man.add(bag)}
 S.flagger=amina.man;S.folk={amina,two,luis,mei,kofi};

 const now=S.now={truck:null,drive:null,bad:0,brake:0,mei:null,arrows:0,board:0,roller:null,rops:1,pin:1,belt:0,op:0,tip:0,safe:0,steer:null,bucket:0,kofi:null,brk:1,flag:null,paddle:'stop',luis:null,luisPose:'stand',flag2:0,taper:null,lane:0,stack:0,kit:0,ahead:0,cars:[],night:0,pick5:0,barr:0,signs:0,post:null,plate:0,cage:0,wheelAt:null,air:0,throwZone:0,edge:0,crack:0,gate:0};
 const ARM=Math.hypot(104,54),A0=Math.asin(-54/ARM),PINY=68-54;   // the pin of the bucket when it lies on the ground
 const hose=new T.Mesh(new T.BufferGeometry(),Rig.skin('rubber',{color:'#d33a2a'}));hose.castShadow=true;hose.frustumCulled=false;R.hose.group.add(hose);let hosed='';
 S.onWay=onWay;S.CAGE=CAGE;
 S.set=(v={})=>{Object.assign(now,v);const n=now,on=(o,b)=>{o.visible=!!b};
  on(R.board,n.board);on(R.arrows,n.arrows);
  const t=n.drive!==null?onWay(n.drive):n.truck;on(R.truck,t);if(t){R.truck.position.set(t[0],0,t[1]);R.truck.rotation.y=t[2]||0}
  on(R.bad,n.bad);on(R.good,!n.bad);R['stop1'].emissiveIntensity=n.brake?2.4:0;R['stop-1'].emissiveIntensity=n.brake===2?2.4:0;
  meiS.man.visible=R.meiBelt.visible=n.mei==='ride';mei.at(Array.isArray(n.mei)?n.mei:null);
  on(R.roller,n.roller);if(n.roller){const [x,z,a,y=0]=n.roller;R.roller.position.set(x,y,z);R.roller.rotation.y=a||0}
  R.frame.rotation.z=-(1-n.rops)*1.5;R.pin.position.set(mix(33.6,30,n.pin),mix(50,63,n.pin),mix(31,27,n.pin));R.pin.rotation.set(mix(PI/2,0,n.pin),0,0);R.beltOff.visible=!n.belt;R.beltOn.visible=!!n.belt;priya.man.visible=!!n.op;R.safe.visible=!!n.safe;
  {const a=n.tip*(PI/2+.055);R.rollTip.position.z=38;R.rollBody.position.z=-38;R.rollTip.rotation.x=a;R.rollTip.position.y=Math.sin(Math.min(1,n.tip)*PI)*1.5}
  on(R.steer,n.steer);if(n.steer){R.steer.position.set(n.steer[0],0,n.steer[1]);R.steer.rotation.y=n.steer[2]||0}
  {const y=PINY+n.bucket,d=Math.asin(clamp((y-68)/ARM,-1,.98))-A0;R.arm.rotation.z=-d;R.buck.rotation.z=d}R.brk.rotation.z=n.brk?0:1.1;
  kofiS.man.visible=n.kofi==='seat';kofi.at(Array.isArray(n.kofi)?n.kofi:null);
  amina.at(n.flag);amina.show(n.paddle);two.at(n.flag2?[-1080,424,-PI/2]:null);two.show(n.flag2===2?'slow':'stop');luis.at(n.luis);luis.pose(n.luisPose);
  on(R.taper,n.taper!==null);if(n.taper!==null){const L=n.taper*12,c=n.taper<4?1:Math.round(n.taper/20)+1,A=R.shut.geometry.attributes.position;[[60,116],[60,247],[TAP0,247],[60,116],[TAP0,247],[TAP0+L,116]].forEach((q,i)=>A.setXYZ(i,q[0],1.3,q[1]));A.needsUpdate=true;R.tap.forEach((q,i)=>{q.visible=i<c;const u=c>1?i/(c-1):0;q.position.set(TAP0+L*u,0,mix(247,116,u))})}
  on(R.lane,n.lane);R.gap.forEach(q=>q.visible=n.lane!==2);on(R.stack,n.stack);on(R.kit,n.kit);on(R.ahead,n.ahead);
  R.cars.forEach((q,i)=>{const c=n.cars[i];q.visible=!!c;if(c){q.position.set(c[0],0,c[1]);q.rotation.y=c[2]||0}});for(const l of R.head)l.emissiveIntensity=n.night?3:0;for(const b of R.beam)b.visible=!!n.night;R.stripe.emissiveIntensity=n.night*.5;S.blink(now.phase||0);
  on(R.pick5,n.pick5);on(R.barrs,n.barr);R.barrs.position.set(n.barr===2?-283:0,0,n.barr===2?132:0);on(R.signs,n.signs);on(R.post,n.post!==null);for(const q in R.posted)R.posted[q].visible=n.post===q;on(R.plate,n.plate);
  on(R.shop,n.cage);tire.visible=!!n.wheelAt;if(n.wheelAt){tire.position.set(...n.wheelAt);tire.rotation.set(0,0,0)}on(R.throwZone,n.throwZone);R.hose.group.visible=n.air>.02;
  if(n.air>.02){const key=n.air.toFixed(2);if(key!==hosed){hosed=key;const w=[-7.6,30.8,8],p=[[106,34,-24],[110,10,20],[96,2,34],[78,30,16],[66,40,12],[46,16,30],[10,22,30],w].map(q=>V(...q));hose.geometry.dispose();hose.geometry=form.tube(p,.65,{soft:true,steps:70,seg:7})}}
  on(R.edge,n.edge);on(R.crack,n.crack>.02);R.crack.scale.set(1,1,1);R.gate.rotation.y=-n.gate*1.5;
  return S};
 /** The lamps of the barricades blink at night. */
 S.blink=p=>{now.phase=p;lampG.forEach((l,i)=>l.emissiveIntensity=now.night?((p+i)%2?3.4:.25):0)};
 S.set();return g};

/* ---------- the place around it ---------- */
const skyline=()=>{const W=2048,H=512,c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d'),r=rng(41),Y=d=>H-(d+6)/40.1*H,ridge=(lo,hi,n,color,seed)=>{const q=rng(seed),a=Array.from({length:6},(_,i)=>[2+i*n,q()*6.28,1/(1+i*.8)]);g.fillStyle=color;g.beginPath();g.moveTo(0,H);for(let x=0;x<=W;x+=3){let v=0,s=0;for(const [f,p,k] of a){v+=k*Math.abs(Math.sin(x/W*PI*f+p));s+=k}g.lineTo(x,Y(lo+(hi-lo)*v/s))}g.lineTo(W,H);g.fill()};
 ridge(1.4,8.2,1.7,'#a4b3c2',25);ridge(.9,5,2.3,'#8f9c94',31);ridge(.5,2.6,3.6,'#84906c',12);for(let i=0;i<220;i++){const x=r()*W,s=5+r()*12;g.fillStyle=['#566b4b','#647850','#4d6146'][r()*3|0];g.beginPath();g.arc(x,Y(.2+r()*.5),s,0,7);g.fill()}
 const h=g.createLinearGradient(0,Y(2),0,Y(-.3));h.addColorStop(0,'rgba(168,164,140,0)');h.addColorStop(1,'rgba(160,154,126,1)');g.fillStyle=h;g.fillRect(0,Y(2),W,H);g.fillStyle='#a09a7e';g.fillRect(0,Y(-.3),W,H);
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=T.MirroredRepeatWrapping;t.anisotropy=8;t.minFilter=T.LinearMipmapLinearFilter;return t};
Rig.places.rdRoad=()=>{
 const L=lampSet(),root=new T.Group(),Pl={L,pieces:[],group:root,night:.5,look:{...Rig.LOOKS.desert,sky:'#4f8fc8',haze:'#c3d2da',under:'#8f8a72',skyline:skyline()}};root.scale.setScalar(1/12);
 L.uHub.value.set(F(300),F(1100),F(0));L.uPool.value.set(70,190,.8);L.uDeep.value.set(130,520);L.uHaze.value.set('#a7a288');
 const piece=(name,box,...m)=>{const q=new T.Group();q.name=name;for(const x of m)q.add(x);root.add(q);Pl.pieces.push({name,g:q,box,k:0,want:0})},mat=()=>pileMat(L),dirt={is:'soil',bev:0},con={is:'concrete',bev:.3},grass={is:'soil',bev:0,mottle:.6},tar={is:'concrete',bev:0,mottle:.3};
 {const S=pile(11),r=S.r,[hx0,hx1,hz0,hz1]=HOLE,GR='#7f8557',DI='#a08763';
  for(let x=-1120;x<1960;x+=140)for(let z=-1000;z<60;z+=212)S.box(x,x+140,-8,0,z,z+212,DI,{...dirt,vary:.045});
  S.box(-9000,9000,-8,.1,60,110,'#a39a88',{is:'concrete',bev:0,mottle:.5});S.box(-9000,9000,-8,.1,398,446,'#a39a88',{is:'concrete',bev:0,mottle:.5});
  const road='#54585b';S.box(-9000,hx0,-8,.3,110,398,road,tar);S.box(hx1,9000,-8,.3,110,398,road,tar);S.box(hx0,hx1,-8,.3,110,hz0,road,tar);S.box(hx0,hx1,-8,.3,hz1,398,road,tar);
  for(const z of [114,391])S.box(-9000,9000,.3,.5,z,z+4,'#e9e9e2',{is:'paint',bev:0});for(let x=-4800;x<5400;x+=240)S.box(x,x+120,.3,.5,252,256,'#ecc23c',{is:'paint',bev:0});
  /* the hole: its walls and its floor, and a pipe */
  const so='#7b6244';S.box(hx0-3,hx0,-38,-1,hz0-3,hz1+3,so,dirt);S.box(hx1,hx1+3,-38,-1,hz0-3,hz1+3,so,dirt);S.box(hx0,hx1,-38,-1,hz0-3,hz0,so,dirt);S.box(hx0,hx1,-38,-1,hz1,hz1+3,so,dirt);S.box(hx0,hx1,-40,-36,hz0,hz1,'#6b5338',dirt);S.rod(0,-30,182,4,118,'x','#2f7fc0',{is:'plastic',seg:16});for(let i=0;i<26;i++){const s=2+r()*4;S.box(hx0+4+r()*108,hx0+8+s+r()*104,-36,-36+s,hz0+4+r()*96,hz0+8+s+r()*96,'#7f6648',dirt)}
  S.box(-9000,9000,-14,-.6,446,7000,GR,grass);S.box(-9000,-1120,-14,-.6,-7000,60,GR,grass);S.box(1960,9000,-14,-.6,-7000,60,GR,grass);S.box(-1120,1960,-14,-.6,-7000,-1000,GR,grass);
  for(let i=0;i<190;i++){const x=-1080+r()*2100,z=-960+r()*1000,s=1+r()*2.6;S.box(x,x+s*1.6,0,s*.7,z,z+s,'#93836a',{is:'concrete',bev:.4,vary:.12})}
  for(let i=0;i<150;i++){const x=-1500+r()*3600,z=460+r()*900,s=4+r()*7;S.add(new T.ConeGeometry(s*.5,s,5),['#7a8a4c','#8d9152','#6b7a42'][i%3],{is:'fluff',bump:.3},x,s*.4-.6,z)}
  /* wheel tracks along the one-way road */
  for(let i=0;i<120;i++){const [x,z,h]=onWay(.17+i/119*.66);for(const e of [-26,26])S.at([x,0,z],h,()=>S.box(-12,12,.05,.4,e-7,e+7,'#87704f',{is:'soil',bev:0}))}
  piece('ground',null,S.mesh(mat))}
 /* the fill: a flat top 4 feet up, and a side that falls away toward the road */
 {const S=pile(13),r=S.r;S.add(form.plate([[760,-2],[760,48],[200,48,3],[126,-2]],680,{bevel:0}),'#9a7d57',{is:'soil',bump:.5},1330,0,0,[0,PI/2,0]);for(let i=0;i<90;i++){const x=1000+r()*660,u=r(),s=1.5+r()*3.4;S.box(x,x+s*1.4,46-u*46,46-u*46+s,-198+u*70,-198+u*70+s,'#8a6f4c',{...dirt,vary:.12})}for(let i=0;i<34;i++)S.box(1000+i*19.6,1012+i*19.6,48,48.3,-420,-270,'#8d724e',{is:'soil',bev:0});piece('fill',null,S.mesh(mat))}
 /* a low orange fence beside the road, with an opening at each gate */
 const fence=(name,a,b,z)=>{const S=pile(5);for(let x=a;x<=b;x+=96){S.rod(x,24,z,1.3,48,'y','#5b6266',{is:'metal',seg:7});if(x<b)S.box(x,Math.min(b,x+96),6,44,z-.4,z+.4,'#ee7a34',{is:'plastic',bev:0,mottle:.16,grain:[3,3,3]})}piece(name,[a,b,0,48,z-2,z+2],S.mesh(mat))};
 fence('fenceMid',G2+130,G1-130-20,40);fence('fenceLeft',-1110,G2-134-38,40);
 {const S=pile(6);for(let x=-1100;x<1900;x+=120){S.rod(x,36,-980,1.4,72,'y','#8e979b',{is:'metal',seg:7});S.box(x+2,x+118,4,68,-980.6,-979.4,'#4b7f63',{is:'paper',bev:0,grain:[2,.3,2],vary:.05})}piece('fenceBack',null,S.mesh(mat))}
 /* office, toilet, dirt pile, pipes, a building that is going up */
 {const S=pile(9);S.box(-620,-340,22,116,-900,-810,'#dcd9cc',{is:'coat',bev:.8});S.box(-624,-336,116,121,-904,-806,'#8d979b',{is:'coat',bev:.5});for(const x of [-590,-490,-390])S.box(x,x+34,62,92,-810,-808.6,'#26333c',{is:'plastic',rough:.2,bev:.1});S.box(-540,-504,24,98,-810,-808,'#6d7f88',{is:'coat',bev:.3});S.box(-546,-498,0,20,-808,-778,'#a27a4b',{is:'wood',bev:.2});for(const x of [-606,-360])S.box(x,x+10,0,22,-890,-820,'#5a5f62',con);
  S.box(-230,-184,0,88,-900,-854,'#2f6f9f',{is:'plastic',bev:2});S.box(-233,-181,88,94,-903,-851,'#e8e8e2',{is:'plastic',bev:1.6});S.box(-224,-190,6,80,-854,-852.6,'#3d82b5',{is:'plastic',bev:.4});
  S.add(form.lathe([[0,104],[52,82,26],[150,14,40],[190,0],[0,0]],{seg:30}),'#967a55',{is:'soil',bump:.9},20,-1,-300);const r=rng(3);for(let i=0;i<80;i++){const a=r()*6.28,q=60+r()*140,s=3+r()*7,y=Math.max(0,92-q*.62);S.box(20+Math.cos(a)*q,20+Math.cos(a)*q+s,y-2,y+s*.7,-300+Math.sin(a)*q,-300+Math.sin(a)*q+s,'#8b704c',{...dirt,vary:.12})}
  for(let i=0;i<9;i++)S.rod(330+(i%5)*11+(i>4?5:0),5+(i>4?9:0),-880,5,180,'z','#2f7fc0',{is:'plastic',seg:12});
  const w={is:'wood',bev:.2,vary:.1},wx={is:'woodX',bev:.2,vary:.1},c='#cfa46c',x0=80,x1=300;for(const z of [-930,-740]){for(let x=x0;x<=x1;x+=22)S.box(x,x+3,6,112,z,z+5,c,w);S.box(x0,x1+3,6,9,z,z+5,c,wx);S.box(x0,x1+3,109,115,z,z+5,c,wx)}for(const x of [x0,x1])for(let z=-930;z<-740;z+=22)S.box(x,x+4,6,112,z,z+3,c,w);S.box(x0-6,x1+8,-1,6,-936,-730,'#aeaca4',{is:'concrete',bev:.6});
  piece('camp',null,S.mesh(mat))}
 {const B=pile(17),shop=(x0,x1,z0,z1,h,c)=>{B.box(x0,x1,-6,h,z0,z1,c,{is:'paint',bev:.5});B.box(x0-4,x1+4,h,h+6,z0-4,z1+4,'#d5d3cb',{is:'coat',bev:.4});for(let y=44;y<h-40;y+=100)for(let x=x0+26;x<x1-60;x+=92)B.box(x,x+54,y,y+50,z1-.4,z1+1,'#26333c',{is:'plastic',rough:.2,bev:.1})};shop(-1500,-900,-1900,-1500,230,'#b0705a');shop(-500,120,-2100,-1650,250,'#b9a48b');shop(500,1100,-1950,-1560,210,'#97a3a5');shop(1500,2100,-1900,-1450,240,'#c2ac88');
  /* poles and a wire on the far side of the site, away from the machines */for(let x=-2400;x<3200;x+=800)B.rod(x,170,-1180,6,350,'y','#6d5a45',{is:'wood',seg:9,r2:4.4});piece('town',null,B.mesh(mat));
  const Q=pile(23),r=Q.r;for(const [x,z,h] of [[-1350,-700,210],[-1300,-240,190],[-820,-1260,220],[330,-1300,200],[980,-1180,230],[1900,-1040,210],[2180,-420,220],[2500,-900,230]]){Q.rod(x,h*.3,z,3.6,h*.6,'y','#6b5642',{is:'wood',seg:8,r2:2.4});for(let i=0;i<8;i++){const a=r()*6.28,q=r()*32,s=28+r()*22;Q.add(new T.IcosahedronGeometry(s,2),['#56713f','#617c47','#4b6538'][i%3],{is:'fluff',bump:.6,vary:.1},x+Math.cos(a)*q,h*.72+(r()-.4)*48,z+Math.sin(a)*q)}}piece('trees',null,Q.mesh(mat))}
 return Pl};
})();
