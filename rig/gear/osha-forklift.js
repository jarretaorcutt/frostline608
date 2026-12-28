/* Rig gear: a warehouse with a loading dock, an electric forklift, a trailer, a ramp, a charging corner and a blind corner. For course/play/forklift.js. Inches in, feet out. Comes after people and place.
   const g=Rig.Gear.fkSite(), S=g.userData;
   +z faces you. The dock wall is on the left at x -430, and the yard behind it lies 48 inches lower. The floor runs to the right up to x 1400.
   S.set({...})   leave out what does not change
     truck     [x,z,turn] or null. Turn 0 looks to the left, PI to the right        slope  1 the truck follows the ramp outside the dock wall
     lift      how high the forks are       tilt   the mast leans back, in degrees        nose   0..1 it tips forward       lean  0..1 it tips to its side
     load      null boxes tall crate cage pallet                  long   length of the crate
     driver    null front back               ghost  1 the body is taken off        hood  0..1 the battery cover is open
     faults    1 three things are wrong with the truck            tag    1 the red tag hangs on the wheel       wrench 1 a wrench lies on the battery      plug  1 it is charging
     dot       [x,z] in inches from the front axle, where the weight comes down, or null     tri  0 off, 1 green, 2 red      cg  1 a ball shows how high the weight sits
     show      list: people ramp dock bench lamp corner arrows
     chocks jacks pins mirror      0..1 or 0/1
     a b c     [x,z,turn,y] or null, three workers          role   part name each of them goes by
     stick     0 none, 1 the stickers on the training boards
   S.dot S.rail    the two things a student can carry, in feet          Rig.places.fkHouse   the building and the yard */
(function(){
'use strict';
const T=THREE,Rig=window.Rig,PI=Math.PI,{form,V,pile,rng,clamp,mix}=Rig,G=Rig.Gear||(Rig.Gear={}),P=Rig.prints||(Rig.prints={}),{lampSet,pileMat}=Rig._place;
const DOCK=-430,LOW=-48,RAMPZ=235,LAND=190,RUN=384,CX=1150,BACK=-300,CHG=[330,-190],WHO=[553,615,677];
const F=n=>n/12;

/* ---------- prints ---------- */
const font=(g,px,w=800)=>{g.font=`${w} ${px}px Inter,Arial,sans-serif`};
const page=(w,h,draw,bg='#f4f2ea',o={roughness:.7})=>Rig.print(w,h,(g,W,H)=>{if(bg){g.fillStyle=bg;g.fillRect(0,0,W,H)}g.textBaseline='alphabetic';g.textAlign='center';draw(g,W,H);g.textAlign='left'},o);
P.fkVest=()=>Rig.print(1024,512,(g,w,h)=>{
 for(const back of [0,1]){g.save();g.translate(back*512,0);const X=x=>(x+9)/18*512,Y=y=>512-(y-34)/26*512;
  g.beginPath();g.moveTo(X(-8.6),Y(34));g.lineTo(X(-8.6),Y(45));g.quadraticCurveTo(X(-5.6),Y(47),X(-5.3),Y(56));g.lineTo(X(-5),Y(60));if(back)g.lineTo(X(5),Y(60));else{g.lineTo(X(-2.6),Y(60));g.lineTo(X(0),Y(49));g.lineTo(X(2.6),Y(60));g.lineTo(X(5),Y(60))}g.lineTo(X(5.3),Y(56));g.quadraticCurveTo(X(5.6),Y(47),X(8.6),Y(45));g.lineTo(X(8.6),Y(34));g.closePath();g.save();g.clip();
  g.fillStyle='#c9ee12';g.fillRect(0,0,512,512);const bar=(x,y,W,H,v)=>{g.fillStyle='#ff6a13';g.fillRect(x,y,W,H);g.fillStyle='#eef2f4';v?g.fillRect(x+W*.2,y,W*.6,H):g.fillRect(x,y+H*.2,W,H*.6)};
  for(const s of [-1,1])bar(X(s*4)-26,0,52,Y(41.6),1);bar(0,Y(43.6),512,Y(40.4)-Y(43.6));if(!back){g.fillStyle='#4d5a12';g.fillRect(X(0)-3,Y(50),6,400)}g.restore();g.restore()}},{alphaTest:.5,side:T.DoubleSide,roughness:.6,emissive:new T.Color('#c9ee12'),emissiveIntensity:.09});

P.fkPlate=()=>page(720,460,(g,w)=>{g.fillStyle='#14181b';g.fillRect(0,0,w,92);g.fillStyle='#f2c230';font(g,62,900);g.fillText('CAPACITY',w/2,68);g.fillStyle='#14181b';font(g,134,900);g.fillText('3,000 lb',w/2,222);font(g,52,800);g.fillText('load center 24 in.',w/2,300);font(g,38,700);g.fillText('Electric. Forks 42 in.',w/2,366);g.fillText('Sample plate',w/2,424)},'#d9dcda',{roughness:.45});
P.fkWeight=()=>page(620,300,(g,w)=>{g.fillStyle='#14181b';font(g,126,900);g.fillText('2,400 lb',w/2,194)},'#f4f1e6',{roughness:.9});
P.fkTagRed=()=>page(300,460,(g,w)=>{g.fillStyle='#fff';font(g,74,900);['DO','NOT','DRIVE'].forEach((t,i)=>g.fillText(t,w/2,130+i*92));font(g,38,700);g.fillText('Fork, leak, tire',w/2,420)},'#c8241b');
P.fkBoard=(name,a,b)=>page(900,520,(g,w)=>{g.fillStyle='#1d3b52';g.fillRect(0,0,w,130);g.fillStyle='#fff';font(g,96,900);g.fillText(name,w/2,100);g.textAlign='left';g.fillStyle='#14181b';font(g,54,900);g.fillText('Training',40,210);g.fillText('Test drive',40,370);font(g,62,600);g.fillText(a,40,286);g.fillText(b,40,448)},'#fbfaf5');
P.fkSticker=ok=>page(700,150,(g,w)=>{g.fillStyle='#fff';font(g,96,900);g.fillText(ok?'MAY DRIVE':'NOT YET',w/2,110)},ok?'#1b7a48':'#b3541a');
P.fkHead=()=>page(1800,150,(g,w)=>{g.fillStyle='#14181b';font(g,100,900);g.fillText('WHO MAY DRIVE THE FORKLIFT',w/2,112)},'#f2c230');
P.fkExit=()=>Rig.print(660,300,(g,w,h)=>{g.fillStyle='#fdfdf6';g.fillRect(0,0,w,h);g.fillStyle='#1b7a48';font(g,230,900);g.textAlign='center';g.textBaseline='middle';g.fillText('EXIT',w/2,h/2+12);g.textAlign='left';g.textBaseline='alphabetic'},{lit:false});
P.fkSmoke=()=>page(700,560,(g,w)=>{g.fillStyle='#c8241b';g.fillRect(0,0,w,170);g.fillStyle='#fff';font(g,120,900);g.fillText('DANGER',w/2,130);g.fillStyle='#14181b';font(g,88,900);g.fillText('NO SMOKING',w/2,300);font(g,58,800);g.fillText('No flames, no sparks',w/2,390);g.fillText('Battery charging',w/2,470)},'#f8f6ee');
P.fkWashSign=()=>page(560,420,(g,w)=>{g.fillStyle='#fff';font(g,104,900);g.fillText('EYE',w/2,170);g.fillText('WASH',w/2,290)},'#1b7a48');
P.fkCharge=()=>page(520,300,(g,w)=>{g.fillStyle='#7df0b0';font(g,120,900);g.fillText('48 V',w/2,140);font(g,60,800);g.fillText('CHARGER',w/2,232)},'#10201a',{lit:false});
P.fkStopLine=()=>page(900,240,(g,w)=>{g.fillStyle='#fff';font(g,190,900);g.fillText('STOP',w/2,188)},'#c8241b',{roughness:.8});
P.fkHornSign=()=>page(700,520,(g,w)=>{g.fillStyle='#14181b';g.fillRect(0,0,w,140);g.fillStyle='#f2c230';font(g,98,900);g.fillText('SLOW',w/2,104);g.fillStyle='#14181b';font(g,112,900);g.fillText('SOUND',w/2,290);g.fillText('HORN',w/2,420)},'#f2c230');
P.fkArrow=(t,col)=>page(640,320,(g,w,h)=>{g.fillStyle=col;g.beginPath();g.moveTo(10,h/2);g.lineTo(210,14);g.lineTo(210,86);g.lineTo(w-14,86);g.lineTo(w-14,h-86);g.lineTo(210,h-86);g.lineTo(210,h-14);g.closePath();g.fill();g.fillStyle='#fff';g.textBaseline='middle';font(g,170,900);g.fillText(t,w*.6,h/2+10)},null,{alphaTest:.5,roughness:.8,side:T.DoubleSide});
P.fkBox=()=>page(300,220,(g,w)=>{g.fillStyle='#5f4526';font(g,46,800);g.fillText('PIPE',w/2,92);g.fillText('FITTINGS',w/2,150)},null,{alphaTest:.4,roughness:.9});

Object.assign(Rig.PARTS,{
 fkBody:['Truck body','The heavy back end balances the load.'],fkMast:['Mast','The tower that the forks climb.'],fkForks:['Forks','They go under the load.'],fkGuardTop:['Overhead guard','Stops small falling things. It cannot hold back a full load.'],fkWheels:['Front wheels','They carry most of the load. If the truck tips forward, it tips over these.'],fkRear:['Back wheels','These steer.'],
 fkCrack:['Crack in the fork','Right at the bend, where the fork works hardest.'],fkLeak:['Oil on the floor','It drips from the lift cylinder.'],fkTire:['Torn back tire','A piece is missing.'],fkPlateD:['Data plate','What the truck may lift, and how far out the middle of the load may be.'],fkWheelS:['Steering wheel and horn','The horn works.'],fkSeat:['Seat','With a seat belt.'],fkLamps:['Lights','Both work.'],fkRedTag:['Red tag','Nobody drives it.'],
 fkLoad:['Load','What the truck carries.'],fkCrate:['Crate','2,400 pounds. The weight sits in the middle of its length.'],fkMid:['Middle of the load','Half of the weight is on each side of this mark.'],fkDriver:['Driver','Trained, tested and on the list.'],
 fkDot:['Weight','The spot on the floor right below the middle of all the weight, truck and load together.'],fkTri:['Triangle','The truck stands on three points: the two front wheels, and the pin in the middle of the back axle.'],fkCg:['Middle of the weight','Truck and load together. It climbs when the load climbs.'],
 fkAmina:['Amina','Trained here. Test drive 14 months ago.'],fkTomasz:['Tomasz','Took an online class last week.'],fkDuc:['Duc','Trained here. Test drive 4 years ago.'],
 fkRamp:['Ramp','It drops 4 feet from the dock to the yard.'],fkArrowF:['Arrow A','The way the forks point.'],fkArrowB:['Arrow B','The way the back of the truck points.'],
 fkTrailer:['Trailer','Parked at the dock. The tractor drove away.'],fkTWheels:['Trailer wheels','Nothing holds them yet.'],fkTNose:['Front end of the trailer','It rests on two thin legs.'],fkDPlate:['Dock plate','The steel bridge between the dock and the trailer.'],fkTFloor:['Trailer floor','It has to carry the forklift and the load.'],fkTDoor:['Dock door','Wide open.'],fkChock:['Wheel chocks','Wedges that keep the trailer from rolling.'],fkJack:['Jack stands','They hold up the front end.'],
 fkUnder:['Person under the forks','Took a shortcut.'],fkRider:['Person on the step','Wants a ride to the other end.'],fkBenchMan:['Person at the bench','Nowhere to go if the truck keeps coming.'],fkBench:['Work bench','It does not move.'],fkWalk:['Walkway','Marked, and only for people.'],
 fkCage:['Work platform','A steel cage made to go on forks.'],fkPin:['Chain and hook','It ties the platform to the truck.'],fkStop:['Stop button','She can shut off the truck from up there.'],fkRoof:['Roof of the platform','Steel mesh.'],fkGate:['Gate','It swings inward and latches.'],fkRails:['Rails','Rails on every side.'],fkLamp:['Ceiling light','It needs a new lamp. The power is off and locked out.'],fkNadia:['Amina','She wants to change the lamp.'],
 fkBattery:['Battery','Heavy, and full of acid.'],fkWrench:['Wrench','Steel, lying across the top of the battery.'],fkHood:['Battery cover','Open, so heat and gas can get out.'],fkCaps:['Vent caps','They let gas out and keep the acid in.'],fkCharger:['Charger','Behind a steel post, so no truck can hit it.'],fkWash:['Eyewash','Clean water for eyes and skin, right here.'],fkFan:['Fan','Pulls the gas out of the building.'],fkSmokeSign:['Sign','No smoking and no flames.'],fkGear:['Apron and face shield','For work with battery acid.'],
 fkRailT:['Guard rail','A steel rail that sends people the safe way.'],fkCorner:['Blind corner','The driver and the walker cannot see each other.'],fkExitDoor:['Exit door','The way out. It stays clear.'],fkMirror:['Mirror','Shows what is around the corner.'],fkCross:['Marked crossing','Both can see each other here.'],fkWalker:['Amina','On foot today, on her way out.']});

/* ---------- people ---------- */
const DK=['plastic',{color:'#17191c',rough:.35}];
const HEAD={
 glasses(k){const z=.3;k.lathe(['glass',{color:'#cfe9f0',clear:.3,rough:.03}],[[4.3,6.25,.05],[4.36,5.2],[4.28,4.15,.05],[4.18,4.15],[4.26,5.2],[4.2,6.25]],0,0,z,{from:-1.5,arc:3,seg:40});k.lathe(DK,[[4.22,6.5,.05],[4.44,6.5,.05],[4.44,6.2,.05],[4.22,6.2,.05],[4.22,6.5]],0,0,z,{from:-1.52,arc:3.04,seg:40});for(const s of [-1,1])k.tube(DK,[[s*4.3,5.9,.2],[s*3.9,5.8,-1.2],[s*3.5,5.5,-2.4],[s*3.3,4.4,-3]],.2,{bend:.8,seg:6})},
 hat(k,color){const m=['gloss',{color,rough:.3}],a=(p)=>k.lathe(m,p,0,0,-.3,{seg:30}).scale.set(1,1,1.16);a([[0,12.7],[2.4,12.2,1.4],[4.3,10,1.4],[4.75,7.1],[4.55,7.1],[0,7.3]]);a([[4.6,7.35,.05],[5.25,7.15,.1],[5.2,6.95,.05],[4.6,7]]);k.plate(m,[[-3.4,0,.6],[-2.6,2.1,1.2],[2.6,2.1,1.2],[3.4,0,.6]],.22,0,7.05,4.6,{rot:[PI/2-.12,0,0],bevel:.06});for(const x of [-1.1,1.1])k.tube(m,[[x,11.9,2.6],[x,12.6,0],[x,11.9,-3.2]],.22,{soft:true,steps:10,seg:6})}};
/** Skin peeled off a figure, a little fatter. f gives back the uv of a corner, or null where it is not wanted. */
const peel=(body,want,grow,uvOf)=>{const pos=[],nor=[],uv=[];body.updateMatrixWorld(true);const inv=body.children[0].matrixWorld.clone().invert(),a=V(),n=V(),m=new T.Matrix4(),nm=new T.Matrix3();body.traverse(o=>{if(!o.isMesh)return;const g=o.geometry,p=g.attributes.position,q=g.attributes.normal,ix=g.index;m.copy(inv).multiply(o.matrixWorld);nm.getNormalMatrix(m);for(let i=0;i<(ix?ix.count:p.count);i+=3){const t=[0,1,2].map(j=>ix?ix.getX(i+j):i+j),v=t.map(j=>a.fromBufferAttribute(p,j).applyMatrix4(m).toArray());if(!v.every(w=>want(w,o.material)))continue;const N=t.map(j=>n.fromBufferAttribute(q,j).applyMatrix3(nm).normalize().toArray()),back=N[0][2]+N[1][2]+N[2][2]<0;v.forEach((w,e)=>{const d=N[e];pos.push(w[0]+d[0]*grow,w[1]+d[1]*grow,w[2]+d[2]*grow);nor.push(...d);uv.push(...(uvOf?uvOf(w,back):[w[0]/12,w[1]/12]))})}});
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(Array.from({length:pos.length/3},(_,i)=>i));return g};

let vestMat=null;
/** Somebody at work: hard hat, glasses, vest. look turns the head. */
const figure=(o={})=>{const man=new T.Group(),sit=!!o.sit,hip=sit?19.6:35.6,low=hip-35.6,shirt=o.color||'#3d5a73',skin=o.skin||'#c9966f',look=o.look||0;man.userData.keep=true;vestMat=vestMat||P.fkVest();
 const cloth=Rig.skin('cloth',{color:shirt}),b=G.person({color:shirt,pants:o.pants||'#39424b',skin,hair:o.hair||'#33261d',cut:o.cut||'short',sit,pose:o.pose||'stand',look:[look,0],fine:o.fine||.45});b.userData.keep=true;man.add(b);
 const vest=peel(b,(v,m)=>{const y=v[1]-low;return m===cloth&&y>34.5&&y<59.5&&Math.abs(v[0])<7.3-clamp((y-46)/9,0,1)*1.6&&v[2]<6.4},.3,(v,back)=>[((v[0]*(back?-1:1)+9)/18+(back?1:0))/2,(v[1]-low-34)/26]),w=Rig.gear(k=>{k.add(vest,vestMat,0,0,0)});w.userData.keep=true;b.add(w);
 man.add(Rig.gear(k=>{const h=k.at(0,hip+22.4,-.1,[0,look,0]);HEAD.glasses(h);HEAD.hat(h,o.hat||'#f2c230')}));man.at=v=>{man.visible=!!v;if(v){man.position.set(F(v[0]),F(v[3]||0),F(v[1]));man.rotation.y=v[2]||0}};return man};

/* ---------- pieces ---------- */
const YEL=['paint',{color:'#e8b021'}],ORG=['paint',{color:'#d9741a',rough:.42}],DARK=['paint',{color:'#2c3338'}],GREY=['paint',{color:'#7f888d'}],PINE=['wood',{color:'#c99e64'}],CARD=['paper',{color:'#c2965f'}],CARD2=['paper',{color:'#b58a55'}],BLUE=['paint',{color:'#2f5f96'}],HAZ=['paint',{color:'#f2c230',rough:.5}],RUB=['rubber',{color:'#1b1e20'}];
const OIL=new T.MeshStandardMaterial({color:'#2b1807',roughness:.22,metalness:0});
const cone=(k,x,z)=>{const q=k.at(x,0,z);q.box(['rubber',{color:'#1d2022'}],14,1.2,14,0,.6,0,{r:.3});q.lathe(['plastic',{color:'#ee5a1b',rough:.5}],[[0,29],[1.4,28.6,.4],[5.2,1.2],[0,1.2]],0,0,0,{seg:18});q.lathe(['plastic',{color:'#f4f4f0',rough:.4}],[[2.25,24],[3.15,17.6]],0,0,0,{seg:18})};
/** A wheel on its side, the outer face toward s. */
const wheel=(k,x,y,z,r,w,s,hub='#d8d8d2')=>{const q=k.at(x,y,z,[s*PI/2,0,0]);q.lathe(RUB,[[r*.6,w/2],[r*.93,w/2,.7],[r,w*.36,.6],[r,-w*.36,.6],[r*.93,-w/2,.7],[r*.6,-w/2]],0,0,0,{seg:32});q.lathe(['paint',{color:hub}],[[0,w*.3],[r*.24,w*.34,.3],[r*.28,w*.1],[r*.5,w*.14],[r*.61,w*.48,.2],[r*.61,-w*.4],[0,-w*.4]],0,0,0,{seg:28});for(let i=0;i<5;i++)q.cyl('steel',r*.055,.8,Math.cos(i*PI*.4)*r*.4,w*.2,Math.sin(i*PI*.4)*r*.4,{seg:6,bevel:0});return q};
/** A wooden pallet that forks fit into. Its near edge is at 0 and it runs toward -x. The blade of the fork is at y 0 to 2. */
const pallet=(q,L=48,W=40)=>{for(const z of [-W/2+1.8,0,W/2-1.8])q.box(PINE,L,3.4,1.8,-L/2,.6,z,{r:.1});for(let i=0;i<7;i++)q.box(PINE,L/7-1.1,.8,W,-(i+.5)*L/7,2.7,0,{r:.1});for(const x of [-3,-L/2,-L+3])q.box(PINE,4.4,.8,W,x,-1.4,0,{r:.1})};
const boxes=(q,rows,mat)=>{for(let y=0;y<rows;y++)for(const x of [-12.2,-35.8])for(const z of [-9.9,9.9]){q.box((y+(x<-20)+(z>0))%2?CARD:CARD2,23.2,13.6,19.4,x,3.2+6.9+y*13.9,z,{r:.2});q.box(['paper',{color:'#e0c48c'}],23.4,13.8,2,x,3.2+6.9+y*13.9,z,{r:.1});if(z>0&&!((y+(x<-20))%2))q.print(mat,13,9.5,x,3.2+6.2+y*13.9,19.7)}};

/** The same kit with fewer triangles: a small rounding gets a plain box, a larger one a single step. */
const lite=k=>({...k,box:(m,w,h,d,x,y,z,o={})=>(o.r??0)<=.3?k.add(new T.BoxGeometry(w,h,d),m,x,y,z,o.rot):k.box(m,w,h,d,x,y,z,{...o,s:o.s?2:1}),cyl:(m,r,h,x,y,z,o={})=>k.cyl(m,r,h,x,y,z,{steps:1,...o,seg:o.seg||(r>4?28:16)}),lathe:(m,p,x,y,z,o={})=>k.lathe(m,p,x,y,z,{steps:2,...o}),at:(...a)=>lite(k.at(...a)),part:(...a)=>lite(k.part(...a))});

G.fkSite=()=>{const R={show:{}};
 const g=Rig.gear(kit=>{const k=lite(kit),part=k.part;
  const keep=(q,id)=>{q.group.userData.keep=true;if(id)R.show[id]=[...(R.show[id]||[]),q.group];return q},boxMat=P.fkBox();

  /* ---- the truck. 0 is the floor under the front axle, and it looks toward -x. ---- */
  {const o=keep(k.at());R.root=o.group;const pt=keep(o.at());R.pitch=pt.group;const ya=keep(pt.at());R.yaw=ya.group;
   /* the triangle and the dot stay on the floor when the truck leans */
   R.floorAt=keep(ya.at()).group;
   const np=keep(ya.at());R.nose=np.group;const lp=keep(np.at(0,0,19));R.lean=lp.group;const t=keep(lp.at(0,0,-19));
   const b=keep(t.part('fkBody'));R.bodyG=b.group;
   b.box(DARK,34,8,24,18,11,0,{r:.8});b.box(DARK,30,6,20,48,12,0,{r:.6});b.box(DARK,26,2,36,18,14.4,0,{r:.4});b.box(['rubber',{color:'#24282b'}],20,.4,30,19,15.6,0,{r:.1});
   b.plate(ORG,[[2,15,1],[14,15,1],[13,41,2],[7,43,2],[3,40,2]],34,0,0,0,{bevel:.6});b.box(DK,8,3,30,9.6,42.4,0,{r:1.2});for(const s of [-1,1]){b.box(ORG,22,2,8.4,0,21,s*17,{r:.8});b.box(ORG,2,6,8.4,10.4,18,s*17,{r:.6});b.box(DARK,20,1.6,6.4,20,10.6,s*20,{r:.4});b.box(DARK,2,6,4,24,13,s*19,{r:.3})}
   b.plate(ORG,[[61,10,2],[79,10,5],[81,26,6],[78,43,6],[62,45,2]],39,0,0,0,{bevel:2.4,segs:3});b.box(DARK,1,10,24,80.4,26,0,{r:.4});b.cyl('steel',1.6,8,81,14,0,{seg:14});
   /* battery cover with the seat on it */
   const h=keep(b.at(62,29,0));R.hood=h.group;const hp=h.part('fkHood');hp.box(ORG,33,2.4,36,-17,.4,0,{r:.8});for(const s of [-1,1])hp.box(ORG,33,12.4,1.4,-17,-6.6,s*17.2,{r:.4});hp.box(ORG,1.4,12.4,34,-33,-6.6,0,{r:.4});
   const st=h.part('fkSeat');st.box(['cloth',{color:'#24292d'}],19,4,20,-19,3.6,0,{r:1.6});st.box(['cloth',{color:'#24292d'}],4.4,22,19,-7.4,15,0,{r:1.8,rot:[0,0,-.12]});for(const s of [-1,1])st.box(DK,5,2.4,1.6,-13,6.4,s*9.4,{r:.4});st.tube(['cloth',{color:'#c8451f'}],[[-14,5,10.2],[-18,6.6,8],[-20,6.4,0],[-18,6.6,-8],[-14,5,-10.2]],.55,{bend:2,seg:6});
   const pl=h.part('fkPlateD',-16,-6.4,18.1);pl.box(DARK,15,10,.4,0,0,0,{r:.2});pl.print(P.fkPlate(),14,9,0,0,.3);
   /* the battery */
   const bt=keep(b.part('fkBattery'));R.batt=bt.group;bt.box(['paint',{color:'#4b5a63'}],28,14,31,46,20,0,{r:.5});for(let i=0;i<4;i++)for(let j=0;j<3;j++)bt.box(['plastic',{color:'#23282c'}],6.2,1,9.4,36+i*6.8,27.3,-10+j*10,{r:.2});for(let i=0;i<4;i++)for(let j=0;j<3;j++)for(const s of [-1,1])bt.cyl('lead',.7,1,36+i*6.8+s*1.8,28.2,-10+j*10+3.4,{seg:12});for(let j=0;j<3;j++)for(let i=0;i<3;i++)bt.box('lead',3.4,.5,1.2,39.4+i*6.8,28.7,-10+j*10+3.4,{r:.1});
   const cp=keep(b.part('fkCaps'));R.caps=cp.group;for(let i=0;i<4;i++)for(let j=0;j<3;j++)cp.cyl(['plastic',{color:'#e9c22c'}],1.3,1.3,36+i*6.8,28.4,-10+j*10-1.4,{seg:18});
   const wr=keep(b.part('fkWrench',45,29.4,3,[0,.35,0]));R.wrench=wr.group;wr.box('chrome',16,.7,1.8,0,.2,0,{r:.3});for(const s of [-1,1]){wr.ring('chrome',1.7,.62,s*8.8,.2,0,{thin:7,seg:20})}
   /* wheel, column, levers */
   const sw=b.part('fkWheelS');sw.tube(DK,[[10,40,0],[21,43,0]],1.3,{seg:10});const sq=sw.at(22,44,0,[0,0,-.55]);sq.ring(DK,7,.65,0,0,0,{thin:8,seg:30});for(let i=0;i<3;i++)sq.box(DK,6.4,.6,1.2,Math.cos(i*2.09)*3.4,0,-Math.sin(i*2.09)*3.4,{r:.2,rot:[0,i*2.09,0]});sq.cyl(HAZ,1.9,1.2,0,.5,0,{seg:20});for(const z of [8,10.6,13.2]){b.cyl('steel',.4,7,13,46,-z,{seg:8});b.ball(DK,1,13,50,-z,{seg:12})}
   /* overhead guard */
   const og=keep(b.part('fkGuardTop'));R.og=og.group;for(const s of [-1,1]){og.tube(DARK,[[6,40,s*16],[13,84,s*18],[60,86,s*19],[67,42,s*19]],1.5,{bend:5,seg:10})}for(let i=0;i<9;i++)og.box(DARK,1.4,1.6,37,16+i*5.4,85.4,0,{r:.3});og.cyl(['plastic',{color:'#f08a1c'}],2.2,3.4,64,88.4,0,{seg:18});
   const la=b.part('fkLamps');for(const s of [-1,1]){la.box(DK,3,5,5.4,8.8,66,s*19,{r:.8});la.cyl(['glass',{color:'#fff6da',clear:.85}],2,.6,7,66,s*19,{axis:'x',seg:20})}
   /* wheels */
   const fw=t.part('fkWheels');for(const s of [-1,1])wheel(fw,0,9.5,s*17,9.5,7,s,'#e6e4da');fw.cyl('steel',2.4,28,0,9.5,0,{axis:'z',seg:16});
   const rw=t.part('fkRear');wheel(rw,50,8,-16,8,5.6,-1,'#e6e4da');rw.box('castIron',5,4.4,26,50,8,0,{r:1});rw.cyl('chrome',2.2,8,50,10,0,{seg:18});const gd=keep(rw.at());R.goodTire=gd.group;wheel(gd,50,8,16,8,5.6,1,'#e6e4da');
   const bd=keep(t.part('fkTire'));R.badTire=bd.group;{const q=bd.at(50,8,16,[PI/2,0,0]);q.lathe(RUB,[[4.8,2.8],[6.6,2.8,.4],[6.6,-2.8,.4],[4.8,-2.8]],0,0,0,{seg:32});q.lathe(RUB,[[6.4,2.8],[7.5,2.8,.6],[8,2,.5],[8,-2,.5],[7.5,-2.8,.6],[6.4,-2.8]],0,0,0,{seg:40,from:.95,arc:PI*2-.95});q.lathe(['paint',{color:'#e6e4da'}],[[0,1.7],[1.9,1.9,.3],[2.2,.6],[4,.8],[4.9,2.7,.2],[4.9,-2.2],[0,-2.2]],0,0,0,{seg:28});for(let i=0;i<5;i++)q.cyl('steel',.44,.8,Math.cos(i*PI*.4)*3.2,1.1,Math.sin(i*PI*.4)*3.2,{seg:6,bevel:0});const r=rng(4);for(let i=0;i<9;i++){const f=.03+i*.115;q.box(RUB,1.2+r(),.9+r()*1.4,1.6,Math.sin(f)*6.7,(r()-.5)*4,Math.cos(f)*6.7,{r:.2,rot:[r(),f,r()]})}for(const f of [-.02,.98])q.box(['rubber',{color:'#4a4f52'}],1.5,5,.35,Math.sin(f)*7.2,0,Math.cos(f)*7.2,{r:.05,rot:[0,f,0]})}

   /* mast, carriage, forks. Everything that leans back hangs on R.mast. */
   const m=keep(t.at(-3,8,0));R.mast=m.group;const ma=m.part('fkMast');for(const s of [-1,1]){ma.box(DARK,4.4,78,2.4,-2.4,36,s*10.6,{r:.3});ma.cyl('chrome',1,60,1,34,s*7.4,{seg:14});ma.cyl(DARK,1.6,40,1,18,s*7.4,{seg:14})}for(const y of [2,74])ma.box(DARK,3,4,20,.4,y,0,{r:.5});
   const inn=keep(ma.at());R.inner=inn.group;for(const s of [-1,1])inn.box(['steel',{color:'#6f7a80'}],3.4,76,2,-3,35,s*7.8,{r:.3});for(const y of [4,71])inn.box(['steel',{color:'#6f7a80'}],2.4,3.4,15,-3,y,0,{r:.4});
   const c=keep(m.at(-6,-8,0));R.carr=c.group;const f=c.part('fkForks');for(const y of [6,20])f.box(DARK,2.2,3.6,38,-1.4,y,0,{r:.4});for(const s of [-1,1]){f.box(DARK,2,18,2.6,-1.4,13,s*18,{r:.3})}for(let i=-3;i<=3;i++)f.box(DARK,1.2,26,1.2,-1.4,34,i*5.9,{r:.2});f.box(DARK,1.8,2,37,-1.4,47,0,{r:.4});for(const s of [-1,1]){f.box('chrome',.6,40,.8,.2,44,s*3,{r:.1})}
   for(const s of [-1,1])f.plate(['steel',{color:'#3c4449',rough:.5}],[[-3,23,.3],[-5.2,23,.3],[-5.2,2.2,.8],[-47,1.2,.2],[-47,.4,.2],[-4,0,1.6],[-3,1,.6]],4.6,0,0,s*9,{bevel:.12});
   const ck=keep(f.part('fkCrack'));R.crack=ck.group;{const z=11.42,d=['enamel',{color:'#0a0b0c',rough:1}],r=['paint',{color:'#a8481c',rough:1}];const pts=[[-5.3,4.4],[-4.7,3.6],[-4.9,2.9],[-4,2.2],[-4.1,1.4],[-3.3,.7]];for(let i=1;i<pts.length;i++){const [a,b2]=[pts[i-1],pts[i]],L=Math.hypot(b2[0]-a[0],b2[1]-a[1]);ck.box(r,L+.4,1.1,.05,(a[0]+b2[0])/2,(a[1]+b2[1])/2,z,{r:.01,rot:[0,0,Math.atan2(b2[1]-a[1],b2[0]-a[0])]});ck.box(d,L+.2,.5,.06,(a[0]+b2[0])/2,(a[1]+b2[1])/2,z+.03,{r:.01,rot:[0,0,Math.atan2(b2[1]-a[1],b2[0]-a[0])]})}ck.box(d,.12,.5,4.6,-5.26,4.4,9,{r:.01});ck.box(r,.1,1,4.6,-5.22,4.4,9,{r:.01})}
   /* what it carries. Near edge at the face of the forks. */
   const L=keep(c.at(-5.2,1.4,0));R.load=L.group;const pa=keep(L.part('fkLoad'));R.pal=pa.group;pallet(pa);const bx=keep(L.part('fkLoad'));R.boxes=bx.group;boxes(bx,3,boxMat);const tl=keep(L.part('fkLoad'));R.tall=tl.group;for(const x of [-12.2,-35.8])for(const z of [-9.9,9.9])for(let y=3;y<6;y++)tl.box((y+(x<-20)+(z>0))%2?CARD:CARD2,23.2,13.6,19.4,x,10.1+y*13.9,z,{r:.2});
   const cr=keep(L.part('fkCrate'));R.crate=cr.group;for(const z of [-16,16])cr.box(PINE,48,4,3.4,-24,.4,z,{r:.2});cr.box(['wood',{color:'#b98d55'}],48,32,38,-24,18.6,0,{r:.2});for(const s of [-1,1])for(const y of [5,18.6,32.4])cr.box(PINE,48.4,3.6,1,-24,y,s*19.4,{r:.15});
   const ce=keep(L.at());R.crateEnd=ce.group;ce.part('fkCrate').box(PINE,1,31,39,0,18.6,0,{r:.15});
   const cm=keep(L.part('fkMid'));R.mid=cm.group;cm.print(P.fkWeight(),17,8,0,25,20.1);{const q=cm.at(0,12.4,20.05);for(let i=0;i<4;i++)q.add(new T.CircleGeometry(4.6,16,i*PI/2,PI/2),['enamel',{color:i%2?'#14181b':'#f2c230'}],0,0,.1);q.ring(['enamel',{color:'#14181b'}],4.6,.3,0,0,.1,{rot:[PI/2,0,0],thin:5,seg:36})}
   /* the platform */
   const cg=keep(L.at());R.cage=cg.group;const ca=cg.part('fkCage'),mesh=['paint',{color:'#5d676d'}];ca.box(YEL,46,2,46,-24,3.4,0,{r:.3});for(const z of [-9,9])ca.box(YEL,44,4,7,-24,.6,z,{r:.2});for(const x of [-1.6,-46.4])for(const z of [-22,22])ca.box(YEL,2,84,2,x,46,z,{r:.3});const ra=cg.part('fkRails');for(const y of [25,45]){for(const z of [-22,22])ra.box(YEL,44,2,1.6,-24,y,z,{r:.3});ra.box(YEL,1.6,2,44,-1.6,y,0,{r:.3})}for(const z of [-22,22])ra.box(YEL,44,4,.6,-24,6.6,z,{r:.1});ra.box(YEL,.6,4,44,-1.6,6.6,0,{r:.1});for(let i=1;i<8;i++)ra.box(mesh,.4,80,.4,-1.4,46,-22+i*5.5,{r:0});for(let i=1;i<10;i++)ra.box(mesh,.4,.4,44,-1.4,10+i*8,0,{r:0});
   const ga=cg.part('fkGate');for(const y of [25,45])ga.box(HAZ,1.6,2,42,-46.4,y,0,{r:.3});ga.box(HAZ,1.6,22,2,-46.4,35,-20,{r:.3});ga.box(HAZ,1.6,22,2,-46.4,35,20,{r:.3});ga.box('steel',2,4,2.4,-46.8,45,17,{r:.3});ga.box(HAZ,.6,4,42,-46.4,6.6,0,{r:.1});
   const rf=cg.part('fkRoof');for(const z of [-22,22])rf.box(YEL,46.8,2,2,-24,88,z,{r:.3});for(const x of [-1.6,-46.4])rf.box(YEL,2,2,44,x,88,0,{r:.3});for(let i=1;i<9;i++)rf.box(mesh,.7,.7,44,-1.6-i*5,88.2,0,{r:0});for(let i=1;i<9;i++)rf.box(mesh,44,.7,.7,-24,88.2,-22+i*4.9,{r:0});
   const sp=cg.part('fkStop',-9,45,24.4);sp.box(HAZ,7,9,3.4,0,0,0,{r:.8});sp.cyl(DK,2.8,.8,0,1,1.8,{axis:'z',seg:24});sp.cyl(['plastic',{color:'#d3231b',rough:.35}],2.4,1.8,0,1,2.8,{axis:'z',seg:28,bevel:.5});sp.wire(DK,[[3,-4,0],[6,-12,1],[8,-22,2],[9,-32,1]],.35,{steps:16});
   const pn=cg.part('fkPin');for(const s of [-1,1]){const z=s*20.6;for(let i=0;i<9;i++){const u=i/8,x=mix(-6,3.6,u),y=mix(13,10+4,u)-3.4*4*u*(1-u);pn.ring(['paint',{color:'#d8261c'}],1.05,.36,x,y,z,{rot:i%2?[PI/2,0,0]:[0,0,0],thin:6,seg:14})}pn.cyl(['paint',{color:'#d8261c'}],1.7,2,-6.4,13,z,{axis:'z',seg:18});pn.cyl('steel',1.3,2.4,-6.4,13,z,{axis:'z',seg:6})}
   for(const s of [-1,1])ca.box(YEL,3,14,2.4,-3,10,s*20.6,{r:.3});
   /* drivers sit here */
   R.seat=keep(t.at(43,15.4,0,[0,-PI/2,0])).group;R.deck=keep(L.at(-24,4.4,2)).group;
   const tg=keep(t.part('fkRedTag',22,40,8.4));R.tag=tg.group;tg.box(['paper',{color:'#c8241b'}],9,14,.12,0,-7,0,{r:.02});tg.print(P.fkTagRed(),8.8,13.6,0,-7,.12);tg.wire('steel',[[0,-.6,.1],[-1,2.4,-1],[.4,4,-3],[0,-.6,.1]],.12);
   /* oil under the mast */
   const lk=keep(t.part('fkLeak'));R.leak=lk.group;{const r=rng(12),pts=[];for(let i=0;i<18;i++){const a=i/18*PI*2,q=8.4+r()*3.6+(Math.abs(Math.sin(a*1.5))*4);pts.push([Math.cos(a)*q*1.35,Math.sin(a)*q,2.4])}lk.plate(OIL,pts,.12,-16,.1,23,{rot:[-PI/2,0,0],bevel:.05});for(const [x,z,s] of [[-34,22,2.2],[-3,34,1.7],[-24,38,1.4]])lk.cyl(OIL,s,.14,x,.1,z,{seg:16,bevel:.03});for(const [y,q] of [[44,.5],[36,.8],[27,.6]])lk.lathe(OIL,[[0,q*2.6],[q*.5,q*1.2],[q,0,.2],[0,-q]],-8.2,y,12.2,{seg:10});lk.box(OIL,.5,38,1.4,-7.9,30,11.6,{r:.1})}}

  /* charging cable, kept apart so it can be plugged in */
  {const w=keep(part('fkCharger'));R.cable=w.group;w.wire(DK,[[CHG[0]+88,46,-291],[CHG[0]+92,18,-272],[CHG[0]+96,30,-232],[CHG[0]+72,50,-206],[CHG[0]+60,38,CHG[1]-10],[CHG[0]+56,31,CHG[1]-6]],.95,{steps:44,seg:8});w.box(['plastic',{color:'#d3231b'}],5,3.4,4,CHG[0]+56,30.6,CHG[1]-5,{r:.5})}
  {const c=part('fkCharger',CHG[0]+88,0,-293);c.box(['paint',{color:'#3f6f8f'}],26,34,12,0,58,0,{r:1});c.print(P.fkCharge(),18,10.4,0,64,6.2);for(let i=0;i<5;i++)c.box(DARK,18,.8,.4,0,46+i*2.2,6.2,{r:.1});for(const x of [-24,24]){c.cyl(HAZ,2.8,42,x,21,16,{seg:18});c.cyl(DARK,2.9,4,x,30,16,{seg:18})}
   const s=part('fkSmokeSign',CHG[0]+34,84,-299);s.box(GREY,35,28.4,.8,0,0,0,{r:.3});s.print(P.fkSmoke(),34,27.2,0,0,.6);
   const w=part('fkWash',CHG[0]-50,0,-284);w.cyl(['paint',{color:'#2f8f5b'}],1.6,36,0,18,-6,{seg:14});w.cyl(['paint',{color:'#2f8f5b'}],6,1.4,0,.8,-6,{seg:20});w.lathe(['stainless'],[[7,40,.3],[6.6,40,.3],[4,36.6,2],[0,36],[0,35.4],[4.4,36,2],[7,39.6]],0,0,0,{seg:28});for(const x of [-2.4,2.4]){w.cyl(['plastic',{color:'#f2c230'}],1.1,2,x,41,0,{seg:14})}w.box(HAZ,5,7,.6,9,41,0,{r:.4});w.tube(['paint',{color:'#2f8f5b'}],[[0,36,-6],[0,60,-6],[0,60,-15]],1.1,{bend:2,seg:8});w.box(GREY,19,14.8,.6,0,72,-14.8,{r:.2});w.print(P.fkWashSign(),18,13.6,0,72,-14.3);
   const n=part('fkFan',CHG[0]+40,134,-298);n.box(GREY,34,34,4,0,0,0,{r:.6});n.cyl(DK,14.4,1,0,0,2.4,{axis:'z',seg:30});n.add(form.propeller(13.4,2.4,5,{thick:.3}),'aluminum',0,0,3,[PI/2,0,0]);for(const r of [5,9.6,14.2])n.ring(['powder',{color:'#c7ccca'}],r,.26,0,0,4.6,{rot:[PI/2,0,0],thin:5,seg:28});for(let i=0;i<4;i++)n.box(['powder',{color:'#c7ccca'}],28,.5,.5,0,0,4.6,{r:0,rot:[0,0,i*PI/4]});
   const a=part('fkGear',CHG[0]-10,0,-296);a.box(PINE,30,3,1.6,0,66,-2,{r:.2});for(const x of [-8,8])a.tube('steel',[[x,66,-1],[x,66,2],[x,68,3]],.4,{bend:.8,seg:6});a.plate(['cloth',{color:'#26566b'}],[[-6,0,1],[-9,-10,2],[-11,-38,2],[11,-38,2],[9,-10,2],[6,0,1]],.8,-8,63,2,{bevel:.2});a.tube(['cloth',{color:'#26566b'}],[[-13,63,2],[-8,67.4,2.6],[-3,63,2]],.4,{bend:1.5,seg:6});a.lathe(['glass',{color:'#e2f3f7',clear:.3,rough:.03}],[[6,63],[6.2,57],[5.8,52.6,.1],[5.7,52.6],[6.1,57],[5.9,63]],10,0,0,{from:-1.2,arc:2.4,seg:30});a.lathe(['plastic',{color:'#2b6cb0'}],[[5.8,66,.3],[6.3,65.6,.2],[6.3,62.8,.2],[5.8,62.8],[5.8,66]],10,0,0,{from:-1.5,arc:3,seg:30})}

  /* ---- the board with the drivers ---- */
  {const hd=keep(k.at(),'people');hd.box(GREY,182,16,1,WHO[1],134,-299,{r:.3});hd.print(P.fkHead(),180,15,WHO[1],134,-298.3);R.who=[];R.stick=[];[['fkTomasz','TOMASZ','Online class, last week','None yet',0],['fkAmina','AMINA','Trained here','14 months ago',1],['fkDuc','DUC','Trained here','4 years ago',0]].forEach(([n,name,a,b,ok],i)=>{const p=keep(part(n),'people');R.who.push(p.group);p.box(GREY,58,34.6,1,WHO[i],104,-299,{r:.3});p.print(P.fkBoard(name,a,b),57,33,WHO[i],104,-298.3);const s=keep(p.at(WHO[i],81.4,-298.4));R.stick.push(s.group);s.print(P.fkSticker(ok),45,9.6,0,0,.6)})}

  /* ---- the ramp ---- */
  {const r=keep(part('fkRamp'),'ramp'),con=['concrete',{color:'#a9a9a1'}],E=DOCK-LAND;r.box(con,LAND+2,-LOW,214,DOCK-LAND/2+1,LOW/2-.2,RAMPZ,{r:.2});r.plate(con,[[E,-.2],[E-RUN,LOW],[E-RUN,LOW-4],[E,LOW-4]],110,0,0,RAMPZ,{bevel:.2});const a=Math.atan2(-LOW,RUN),L=Math.hypot(RUN,LOW);
   for(const s of [-1,1]){r.box(HAZ,L,8,4,E-RUN/2,LOW/2+4,RAMPZ+s*53,{r:.5,rot:[0,0,a]});for(let i=0;i<=5;i++){const x=E-6-i*72;r.box(HAZ,2.4,42,2.4,x,LOW*(E-x)/RUN+22,RAMPZ+s*53,{r:.3})}for(const y of [22,42])r.box(HAZ,362*L/RUN,2.6,2.6,E-6-180,LOW*186/RUN+y,RAMPZ+s*53,{r:.4,rot:[0,0,a]});
    /* the flat part at the top */
    r.box(HAZ,LAND,8,3,DOCK-LAND/2,4,RAMPZ+s*105,{r:.4});r.box(HAZ,3,8,53,E+1.5,4,RAMPZ+s*80,{r:.4});for(const y of [22,42]){r.box(HAZ,LAND-8,2.6,2.6,DOCK-LAND/2-2,y,RAMPZ+s*105,{r:.4});r.box(HAZ,2.6,2.6,53,E+1.5,y,RAMPZ+s*79,{r:.4})}for(const x of [E+1.5,DOCK-LAND/2,DOCK-12])r.box(HAZ,2.4,42,2.4,x,22,RAMPZ+s*105,{r:.3})}
   for(let i=0;i<20;i++){const x=E-10-i*19;r.box(['concrete',{color:'#8c8c85'}],1.6,.5,96,x,LOW*(E-x)/RUN+.1,RAMPZ,{r:.1,rot:[0,0,a]})}}

  /* ---- the trailer. Its floor is level with the dock. The side toward you is glass. ---- */
  {const t=keep(k.at(),'dock'),x1=DOCK-7,x0=x1-330,mid=(x0+x1)/2,L=x1-x0,w=['paint',{color:'#d5dad9'}],a=t.part('fkTrailer');a.box(DARK,L,5,30,mid,-8,0,{r:.4});for(let i=0;i<14;i++)a.box(DARK,3,4,92,x0+12+i*24,-4.4,0,{r:.1});a.box(w,L,104,1.6,mid,53,-49,{r:.2});a.box(w,L,1.6,100,mid,105,0,{r:.3});a.box(w,1.6,106,100,x0,52,0,{r:.3});for(const y of [0,104])a.box('aluminum',L,4,2,mid,y,49.6,{r:.3});for(const x of [x0+1,x1-1])a.box('aluminum',3,104,3,x,52,48.6,{r:.3});a.box(['glass',{color:'#cfe3ea',clear:.1,rough:.04}],L,100,.4,mid,53,49.4,{r:.02});for(let i=1;i<9;i++)a.box(['aluminum'],1.2,100,1,x0+i*36.6,53,49.4,{r:0});
   for(let i=0;i<3;i++)for(const z of [-1])a.box(i%2?CARD:CARD2,40,40,40,x0+26+i*0,24+i*0,z*26,{r:.3});a.box(CARD2,40,40,44,x0+26,24,22,{r:.3});a.box(CARD,40,34,40,x0+26,62,-26,{r:.3});
   const fl=t.part('fkTFloor');for(let i=0;i<8;i++)fl.box(['wood',{color:i%2?'#a57a4a':'#b1854f'}],L-4,1.8,11.8,mid,-1,-42+i*12,{r:.12});
   const wh=t.part('fkTWheels');for(const x of [x1-52,x1-96])for(const s of [-1,1]){wheel(wh,x,LOW+20,s*39,20,10,s,'#c9ccc9');wh.cyl(['castIron'],5,60,x,LOW+20,0,{axis:'z',seg:16})}wh.box(DARK,80,8,40,x1-74,-14,0,{r:.6});for(const s of [-1,1])wh.box(RUB,1,20,22,x1-27,LOW+20,s*38,{r:.2});
   const n=t.part('fkTNose');for(const s of [-1,1]){n.box(DARK,6,20,6,x0+66,-20,s*30,{r:.4});n.box('steel',4.4,24,4.4,x0+66,LOW+15,s*30,{r:.3});n.box(DARK,12,1.6,12,x0+66,LOW+1.2,s*30,{r:.3});n.tube(DARK,[[x0+66,-12,s*30],[x0+92,-9,s*20]],1.4,{seg:8})}n.box(DARK,4,4,60,x0+66,-24,0,{r:.4});n.box('steel',64,2,60,x0+40,-10.6,0,{r:.3});n.cyl('steel',1.8,7,x0+36,-14,0,{seg:14});n.box(w,1,14,40,x0-1.4,20,0,{r:.2});
   const ch=keep(t.part('fkChock'));R.chock=ch.group;for(const s of [-1,1])ch.plate(HAZ,[[0,0,.3],[15,0,.3],[13,10,1.6],[9,12,1.6]],10,x1-96-30.6,LOW,s*39,{bevel:.3});
   const jk=keep(t.part('fkJack'));R.jack=jk.group;for(const s of [-1,1]){const x=x0+16,z=s*33;jk.box(ORG,20,1.6,20,x,LOW+.8,z,{r:.4});for(const [dx,dz] of [[-8,-8],[8,-8],[-8,8],[8,8]])jk.tube(ORG,[[x+dx,LOW+1.4,z+dz],[x+dx*.25,LOW+26,z+dz*.25]],1.1,{seg:8});jk.cyl('steel',2,18,x,LOW+27,z,{seg:16});jk.box(ORG,14,1.6,14,x,LOW+36.6,z,{r:.4})}
   const dp=keep(t.part('fkDPlate'));R.plate=dp.group;dp.box(['paint',{color:'#8a979f',rough:.4}],56,1.2,76,x1+4,1.1,0,{r:.2});for(const s of [-1,1])dp.box(HAZ,56,4,1.4,x1+4,2.6,s*37.6,{r:.3});for(let i=0;i<9;i++)dp.box('steel',1,.3,68,x1-18+i*5.6,1.8,0,{r:.05});for(const s of [-1,1])for(const x of [x1-12,x1+20])dp.ring('steel',1.6,.4,x,2.6,s*30,{rot:[0,0,PI/2],thin:6,seg:16});
   const pi=keep(t.part('fkDPlate'));R.pins=pi.group;for(const s of [-1,1]){pi.cyl(['paint',{color:'#d8261c'}],1.6,8,x1+22,4,s*24,{seg:14});pi.box(['paint',{color:'#d8261c'}],8,2,2,x1+22,8,s*24,{r:.4})}}

  /* ---- bench and the people in the wrong place ---- */
  {const b=keep(part('fkBench',-250,0,-60),'bench');b.box(PINE,34,3,84,0,34,0,{r:.3});for(const x of [-14,14])for(const z of [-38,38])b.box(DARK,3,33,3,x,16.5,z,{r:.2});b.box(DARK,28,2,76,0,10,0,{r:.2});b.box(['paint',{color:'#b3322a'}],16,10,24,-6,40.6,-22,{r:.8});b.box('castIron',9,7,12,8,39,24,{r:1});b.box('castIron',14,4,5,8,44,24,{r:.8})}

  /* ---- the light that needs a lamp ---- */
  {const l=keep(part('fkLamp',34,0,-20),'lamp');l.cyl(DARK,.8,72,0,212,0,{seg:8});l.cyl(DARK,5,9,0,174,0,{seg:22});l.lathe(['aluminum'],[[4.4,172],[11,158,3],[11.6,156],[10.8,156],[4,171]],0,0,0,{seg:30});l.ball(['glass',{color:'#8b8f8c',clear:.7}],4,0,161,0,{seg:18})}

  /* ---- arrows on the floor for step 7 ---- */
  {for(const [n,t,x,turn] of [['fkArrowF','A',-106,0],['fkArrowB','B',128,PI]]){const a=keep(part(n,x,.4,-62),'arrows');a.print(P.fkArrow(t,'#12659b'),72,36,0,0,0,turn?[-PI/2,0,0]:[-PI/2,0,0]);if(turn){a.group.rotation.y=PI}}}

  /* ---- the blind corner ---- */
  {const c=keep(part('fkCross'),'corner');for(let i=0;i<6;i++)c.box(['paint',{color:'#f4f4ee',rough:.8}],46,.3,9,CX+100,.35,-38-i*18,{r:.1});
   const d=keep(part('fkExitDoor',CX+100,0,-298),'corner');d.box(DARK,48,90,2,0,45,0,{r:.3});d.box(['paint',{color:'#5b7f8c'}],42,86,2,0,43.6,1,{r:.4});d.box(['stainless'],34,3.4,3,0,40,4,{r:.8});d.box(['glass',{color:'#9fc4cf',clear:.6}],10,24,.6,10,64,2.4,{r:.1});d.box(DK,34,16,3,0,102,1,{r:.4});d.print(P.fkExit(),31,14,0,102,2.8);
   const m=keep(part('fkMirror',CX-28,118,-18),'corner');R.mirror=m.group;m.tube('steel',[[-10,0,14],[0,0,6],[0,0,0]],.9,{bend:2,seg:8});m.lathe(['chrome'],[[0,5],[8,3.6,4],[13,0,.5],[12.6,-.6],[0,-.6]],0,0,0,{rot:[.6,0,-1.25],seg:34});m.ring(['plastic',{color:'#ee5a1b'}],13,.8,0,0,0,{rot:[.6,0,-1.25],thin:7,seg:36});
   const s=keep(k.at(),'corner');R.lines=s.group;s.box(['paint',{color:'#c8241b',rough:.8}],46,.3,12,CX+100,.4,-22,{r:.05});s.print(P.fkStopLine(),44,11.4,CX+100,.62,-22,[-PI/2,0,0]);s.box(['paint',{color:'#c8241b',rough:.8}],8,.3,96,CX+18,.4,-84,{r:.05});s.print(P.fkHornSign(),30,22,CX-34+.7,72,6,[0,PI/2,0]);s.box(GREY,.8,23,31,CX-34,72,6,{r:.2})}
 });
 const S=g.userData;S.refs=R;

 /* the glass side of the trailer lets a finger through */
 for(const t of R.show.dock)t.traverse(m=>{if(m.isMesh&&[].concat(m.material).some(q=>q.transparent||q.transmission)){m.userData.ghost=true;m.raycast=()=>{}}});

 /* people */
 const boxG=n=>{const o=new T.Group();o.name=n;if(n)o.userData.part=n;o.userData.keep=true;return o};
 const drv={front:figure({sit:1,pose:'table',color:'#3f6b52',skin:'#dcae88',hair:'#6a4a2a',cut:'tail',hat:'#e2701c'}),back:figure({sit:1,pose:'table',look:1.75,color:'#3f6b52',skin:'#dcae88',hair:'#6a4a2a',cut:'tail',hat:'#e2701c'})},dg=boxG('fkDriver');for(const n in drv){drv[n].scale.setScalar(12);dg.add(drv[n])}R.seat.add(dg);
 const men=[figure({color:'#6a5a3c',skin:'#e6bb98',hair:'#8a6a3c',hat:'#2b6cb0'}),figure({color:'#46586a',skin:'#8d5a3c',hair:'#17110d',cut:'bun',hat:'#ffffff',pose:'hips'}),figure({color:'#5a5f66',pants:'#4a4336',skin:'#cf9f74',hair:'#1a1512',hat:'#f2c230'})];
 /** Which name each of them goes by: the group they stand in carries it. */
 const role={};for(const n of ['fkTomasz','fkAmina','fkDuc'])role[n]=R.who[['fkTomasz','fkAmina','fkDuc'].indexOf(n)];for(const n of ['fkUnder','fkRider','fkBenchMan','fkNadia','fkWalker']){role[n]=boxG(n);g.add(role[n])}

 /* what lies on the floor */
 const flat=(name,shape,color,op=.5)=>{const o=boxG(name),m=new T.Mesh(shape,new T.MeshBasicMaterial({color,transparent:true,opacity:op,depthWrite:false,side:T.DoubleSide}));m.renderOrder=3;o.add(m);o.mat=m.material;return o};
 const triS=new T.Shape([[0,17],[0,-17],[50,0]].map(([x,z])=>new T.Vector2(x,-z))),tri=flat('fkTri',new T.ShapeGeometry(triS).rotateX(-PI/2),'#12a350',.86);tri.position.y=.5;R.floorAt.add(tri);{const e=form.tube([[0,0,17],[0,0,-17],[50,0,0],[0,0,17]],.7,{bend:.1,seg:6}),m=new T.Mesh(e,new T.MeshBasicMaterial({color:'#0c5a2e'}));m.position.y=.4;tri.add(m);tri.edge=m.material}
 const dot=Rig.gear(k=>{k.cyl(['enamel',{color:'#f2c230'}],3.6,.5,0,.9,0,{seg:30});k.ring(['enamel',{color:'#14181b'}],3.6,.5,0,1.1,0,{thin:7,seg:30});k.cyl(['enamel',{color:'#14181b'}],.35,34,0,17,0,{seg:8});for(let i=0;i<8;i++)k.add(new T.SphereGeometry(4.6,12,8,(i%4)*PI/2,PI/2,i>3?PI/2:0,PI/2),['enamel',{color:(i+(i>3))%2?'#14181b':'#f2c230'}],0,36,0)});dot.name='fkDot';dot.userData.part='fkDot';dot.userData.keep=true;g.add(dot);S.dot=dot;
 const ball=boxG('fkCg');for(let i=0;i<8;i++){const m=new T.Mesh(new T.SphereGeometry(4.6,12,8,(i%4)*PI/2,PI/2,i>3?PI/2:0,PI/2),new T.MeshBasicMaterial({color:(i+(i>3))%2?'#14181b':'#ffd23c',depthTest:false,transparent:true}));m.renderOrder=9;ball.add(m)}R.floorAt.add(ball);
 const rail=Rig.gear(k=>{const y=['paint',{color:'#f2c230',rough:.5}];for(const x of [-46,0,46]){k.box(y,4,42,4,x,21,0,{r:.4});k.box(y,9,1,9,x,.5,0,{r:.2})}for(const h of [16,36])k.box(y,104,8,2.4,0,h,2.6,{r:.6});for(const x of [-34,-12,12,34])k.box(['paint',{color:'#14181b'}],8,8.1,.3,x,36,4,{r:0,rot:[0,0,0]})});rail.name='fkRailT';rail.userData.part='fkRailT';rail.userData.keep=true;g.add(rail);S.rail=rail;

 const ghosts=[];R.bodyG.traverse(m=>{if(!m.isMesh)return;let p=m;while(p&&p!==R.hood&&p!==R.batt&&p!==R.caps)p=p.parent;ghosts.push(m)});
 const now=S.now={truck:[0,-60,0],slope:0,lift:4,tilt:4,nose:0,lean:0,load:'boxes',long:48,driver:null,ghost:0,hood:0,faults:0,tag:0,wrench:0,plug:0,dot:null,tri:0,cg:0,show:[],chocks:0,jacks:0,pins:0,mirror:0,a:null,b:null,c:null,role:['fkTomasz','fkAmina','fkDuc'],stick:0,rail:null,railOn:0,dotOn:0};
 let glassy=0;
 const roadAt=x=>x>=DOCK-LAND?0:Math.max(LOW,(x-DOCK+LAND)*-LOW/RUN);
 S.set=(v={})=>{Object.assign(now,v);
  for(const n in R.show)for(const o of R.show[n])o.visible=now.show.includes(n);
  R.root.visible=!!now.truck;if(now.truck){const [x,z,turn]=now.truck;R.root.position.set(x,0,z);R.yaw.rotation.y=turn;R.pitch.rotation.z=0;if(now.slope){const s=-Math.cos(turn),xr=x-s*50,y0=roadAt(x),y1=roadAt(xr);R.root.position.y=y0;R.pitch.rotation.z=Math.atan2((y0-y1)*Math.sign(s||1),50)}}
  R.nose.rotation.z=now.nose*.17;R.lean.rotation.x=now.lean*.16;R.mast.rotation.z=-now.tilt*PI/180;
  R.carr.position.y=now.lift-8;R.inner.position.y=Math.max(0,now.lift-48);
  const L=now.load;R.pal.visible=L==='boxes'||L==='tall'||L==='pallet';R.boxes.visible=L==='boxes'||L==='tall';R.tall.visible=L==='tall';R.crate.visible=R.crateEnd.visible=R.mid.visible=L==='crate';R.cage.visible=L==='cage';R.crate.scale.x=now.long/48;R.crateEnd.position.x=-now.long;R.mid.position.x=-now.long/2;
  dg.visible=!!now.driver;drv.front.visible=now.driver==='front';drv.back.visible=now.driver==='back';
  if(!!now.ghost!==!!glassy){glassy=now.ghost;for(const m of ghosts)m.visible=!glassy}
  R.hood.rotation.z=-now.hood*1.25;R.batt.visible=R.caps.visible=now.hood>.02;R.wrench.visible=!!now.wrench&&now.hood>.02;R.cable.visible=!!now.plug;
  R.crack.visible=R.leak.visible=R.badTire.visible=!!now.faults;R.goodTire.visible=!now.faults;R.tag.visible=!!now.tag;
  tri.visible=!!now.tri;tri.mat.color.set(now.tri===2?'#e02a1c':'#1fae5c');tri.edge.color.set(now.tri===2?'#7a0f08':'#0c5a2e');
  dot.visible=!!now.dotOn;if(now.dot)dot.position.set(F(now.truck[0]+now.dot[0]),0,F(now.truck[1]+now.dot[1]));
  ball.visible=!!now.cg;ball.position.set(19,21+now.lift/4,0);
  R.chock.visible=now.chocks>.02;R.chock.position.set(-(1-now.chocks)*46,0,0);R.jack.visible=now.jacks>.02;R.jack.position.set(-(1-now.jacks)*60,0,0);R.pins.visible=now.pins>.02;R.pins.position.y=(1-now.pins)*16;
  R.mirror.visible=R.lines.visible=now.show.includes('corner')&&!!now.mirror;for(const s of R.stick)s.visible=!!now.stick;
  rail.visible=!!now.railOn;if(now.rail){rail.position.set(F(now.rail[0]),0,F(now.rail[1]));rail.rotation.y=now.rail[2]||0}
  for(const n in role)if(!n.match(/Tomasz|Amina|Duc/))role[n].visible=false;
  ['a','b','c'].forEach((q,i)=>{const m=men[i],home=q==='b'&&now.onDeck?R.deck:role[now.role[i]];if(m.parent!==home)home.add(m);const inside=home===R.deck||/Tomasz|Amina|Duc/.test(now.role[i])&&home!==R.deck;m.scale.setScalar(inside?12:1);m.at(now[q]);if(home===R.deck){m.position.set(0,0,0);m.rotation.y=PI/2+.25;m.visible=true}else if(inside&&now[q])m.position.multiplyScalar(12);if(home!==R.deck&&!inside)home.visible=!!now[q]});
  return S};
 S.tick=()=>false;S.quiet=()=>{};S.set();return g};

/* ---------- the building around it ---------- */
const hills=()=>{const W=2048,H=512,c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d'),r=rng(41),Y=d=>H-(d+6)/40.1*H,ridge=(lo,hi,n,color,seed)=>{const q=rng(seed),a=Array.from({length:6},(_,i)=>[2+i*n,q()*6.28,1/(1+i*.8)]);g.fillStyle=color;g.beginPath();g.moveTo(0,H);for(let x=0;x<=W;x+=3){let v=0,s=0;for(const [f,p,k] of a){v+=k*Math.abs(Math.sin(x/W*PI*f+p));s+=k}g.lineTo(x,Y(lo+(hi-lo)*v/s))}g.lineTo(W,H);g.fill()};
 ridge(1.4,7,1.8,'#aab8c4',25);ridge(.8,4.6,2.7,'#8f9d95',29);for(let i=0;i<90;i++){g.fillStyle=['#b3b2ac','#a29f98','#c3bfb5'][r()*3|0];g.fillRect(r()*W,Y(.6+r()*1.8),20+r()*50,H)}g.fillStyle='#84898a';g.fillRect(0,Y(.1),W,H);
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=T.MirroredRepeatWrapping;t.anisotropy=8;t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;return t};
Rig.places=Rig.places||{};
Rig.places.fkHouse=rig=>{
 const L=lampSet(),root=new T.Group(),Pl={L,pieces:[],group:root,night:.5,look:{...Rig.LOOKS.desert,sky:'#5b93c6',haze:'#c3d1d8',under:'#7f8486',skyline:hills()}};root.scale.setScalar(1/12);
 L.uHub.value.set(40,95,0);L.uPool.value.set(60,160,.75);L.uDeep.value.set(110,520);L.uHaze.value.set('#a3a8a8');
 const piece=(name,b,...m)=>{const q=new T.Group();q.name=name;for(const x of m)q.add(x);root.add(q);Pl.pieces.push({name,g:q,box:b,k:0,want:0});return q},mat=()=>pileMat(L),con={is:'concrete',bev:.2},W={is:'paint',bev:.1},H=250,XR=1400,ZF=520;
 {const S=pile(31);for(let x=DOCK;x<XR;x+=122)for(let z=BACK;z<ZF;z+=117)S.box(x+.3,Math.min(x+121.7,XR),-5,0,z+.3,z+116.7,'#8b9190',{...con,vary:.035});
  /* lanes: a green way for people, yellow lines beside the truck aisle */
  const g='#2f7f56',y='#e2b32c',lane=(x0,x1,z0,z1,c)=>S.box(x0,x1,.02,.16,z0,z1,c,{is:'paint',bev:0,mottle:.2});lane(DOCK+20,CX-330,84,128,g);for(const z of [81,128])lane(DOCK+20,CX-330,z,z+3,'#eef0ea');for(const z of [-150,20])lane(DOCK+20,CX-300,z,z+4,y);
  lane(CX-24,CX+24,-8,400,g);lane(CX+24,CX+124,-8,34,g);lane(CX+76,CX+124,-296,-142,g);for(const [a,b] of [[-14,-10],[-144,-140]])lane(CX-300,b===-10?CX+72:CX+72,a,b,y);for(const [a,b] of [[-14,-10],[-144,-140]])lane(CX+128,XR,a,b,y);
  /* dock edge */
  S.box(DOCK-5,DOCK,LOW,0,BACK,ZF,'#9b9c96',con);S.box(DOCK-1,DOCK+4,-.4,.2,-62,62,'#e2b32c',{is:'paint',bev:0});for(const z of [-62,50])S.box(DOCK-13,DOCK-5,-26,-6,z,z+12,'#1f2224',{is:'plastic',bev:.8});
  S.box(-4000,DOCK-5,LOW-8,LOW,-4000,4000,'#63686a',{is:'concrete',mottle:.45,bev:0});S.box(DOCK-5,4000,LOW-8,LOW,ZF,4000,'#63686a',{is:'concrete',mottle:.45,bev:0});S.box(DOCK-5,4000,LOW-8,LOW,-4000,BACK-7,'#7f8a70',{is:'soil',bev:0});S.box(XR,4000,LOW-8,LOW,BACK-7,ZF,'#7f8a70',{is:'soil',bev:0});S.box(DOCK,XR,LOW,-5,ZF-4,ZF,'#9b9c96',con);
  for(const z of [-72,72])S.box(DOCK-420,DOCK-20,LOW,LOW+.4,z-2,z+2,'#e8e8e0',{is:'paint',bev:0});for(let i=0;i<5;i++)S.box(-1060-i*120,-1056-i*120,LOW,LOW+.3,-300,-80,'#dfe2dd',{is:'paint',bev:0});piece('ground',null,S.mesh(mat))}
 const up='#c9cec6',low='#5f7f8c',out='#a9b0ac';
 {const S=pile(32),b=(x0,x1,y0,y1)=>{S.box(x0,x1,y0,Math.min(y1,44),BACK-4,BACK,low,W);S.box(x0,x1,44,y1,BACK-4,BACK,up,W)};b(DOCK-6,XR,0,H);S.box(DOCK-6,XR,LOW,H,BACK-8,BACK-4,out,W);S.box(DOCK,XR,44,46.4,BACK-.1,BACK+.5,'#e0b23a',W);for(const x of [-300,-56,188,500,744,988,1330])S.box(x-4,x+4,0,H,BACK,BACK+5,'#7f8d90',{is:'coat',bev:.4});piece('back',null,S.mesh(mat))}
 {const S=pile(33),doors=[[-62,62],[RAMPZ-52,RAMPZ+52]],w=(z0,z1,y0,y1)=>{if(y0<44)S.box(DOCK-4,DOCK,y0,44,z0,z1,low,W);S.box(DOCK-4,DOCK,Math.max(44,y0),y1,z0,z1,up,W);S.box(DOCK-8,DOCK-4,y0,y1,z0,z1,out,W)};w(BACK-7,-62,0,H);w(62,RAMPZ-52,0,H);w(RAMPZ+52,ZF,0,H);for(const [a,b] of doors){w(a,b,116,H);for(const z of [a,b])S.box(DOCK-10,DOCK+1.5,0,118,z-2.4,z+2.4,'#e0b23a',{is:'coat',bev:.4});S.box(DOCK-10,DOCK+1.5,116,120,a,b,'#e0b23a',{is:'coat',bev:.4})}piece('left',null,S.mesh(mat))}
 {const S=pile(35);S.box(DOCK-14,XR+10,H+10,H+15,BACK-10,ZF,'#98a19f',{is:'paint',bev:.2});for(let x=DOCK+60;x<XR;x+=122){S.box(x-2.4,x+2.4,H-6,H-3,BACK,ZF,'#5d6a70',{is:'metal',bev:.2});S.box(x-2.4,x+2.4,H+8,H+10,BACK,ZF,'#5d6a70',{is:'metal',bev:.2});for(let z=BACK+8;z<ZF;z+=30)S.box(x-.6,x+.6,H-4,H+9,z,z+2,'#5d6a70',{is:'metal',bev:0})}for(let x=DOCK+121;x<XR;x+=244)for(const z of [-200,60]){S.box(x-30,x+30,H-14,H-9,z-6,z+6,'#cfd3d0',{is:'coat',bev:.3});S.box(x-28,x+28,H-14.6,H-14,z-5,z+5,'#fffbe8',{is:'glow',glow:2.4,bev:.05})}piece('roof',null,S.mesh(mat))}
 /* racks with goods */
 const rack=(S,x0,n,z0,z1,lv,seed)=>{const r=rng(seed),x1=x0+n*108;for(let i=0;i<=n;i++)for(const z of [z0,z1]){S.box(x0+i*108-2,x0+i*108+2,0,lv*52+16,z-1.6,z+1.6,'#2f5f96',{is:'coat',bev:.3});if(z===z0)for(let y=8;y<lv*52;y+=26)S.box(x0+i*108-1,x0+i*108+1,y,y+1.6,z0,z1,'#2f5f96',{is:'coat',bev:0})}for(let l=1;l<=lv;l++)for(const z of [z0,z1])S.box(x0,x1,l*52-5,l*52,z-1.4,z+1.4,'#e0701c',{is:'coat',bev:.3});
  for(let i=0;i<n;i++)for(let l=0;l<=lv-1+1;l++)for(const h of [0,1]){if(l>lv||r()<.12)continue;const x=x0+i*108+5+h*50,y=l*52,c=['#c2965f','#b58a55','#cda56e','#7b8d96','#a8794a'][r()*5|0],t=22+r()*20;S.box(x,x+47,y,y+5,z0+1,z1-1,'#b98f5a',{is:'wood',bev:.1});if(r()<.75){for(const a of [0,1])S.box(x+1+a*23,x+22.6+a*23,y+5,y+5+t,z0+2,z1-2,c,{is:'paper',bev:.3,vary:.07})}else for(const a of [0,1])S.rod(x+12+a*23,y+5+t/2,(z0+z1)/2,10.6,t,'y',['#35607a','#7d8b3a','#9a4a34'][r()*3|0],{is:'coat',seg:18})}};
 {const S=pile(36);rack(S,-262,4,-284,-242,3,7);rack(S,800,3,-284,-242,3,19);piece('racks',null,S.mesh(mat))}
 {const S=pile(38);rack(S,CX-34-324,3,-16,26,2,23);piece('rackB',null,S.mesh(mat));}
 {const S=pile(39);for(const [x,z,n] of [[-380,-262,7],[-330,-262,4]])for(let i=0;i<n;i++){S.box(x-20,x+20,i*5.2,i*5.2+1,z-24,z+24,'#bd9259',{is:'wood',bev:.1,vary:.06});for(const u of [-18,0,18])S.box(x+u-1.4,x+u+1.4,i*5.2+1,i*5.2+4.4,z-24,z+24,'#b0854e',{is:'wood',bev:0});S.box(x-20,x+20,i*5.2+4.4,i*5.2+5.2,z-24,z+24,'#c79c62',{is:'wood',bev:.1,vary:.06})}S.box(770,776,0,40,-296,-292,'#c0402c',{is:'coat',bev:1});piece('pallets',null,S.mesh(mat))}
 {const B=pile(37),shop=(x0,x1,z0,z1,h,c)=>{B.box(x0,x1,LOW,h,z0,z1,c,{is:'paint',bev:.5});B.box(x0-3,x1+3,h,h+5,z0-3,z1+3,'#d5d3cb',{is:'coat',bev:.4});for(let x=x0+24;x<x1-60;x+=90)B.box(x,x+56,h*.4,h*.4+50,z1-.6,z1+1,'#2b3a44',{is:'plastic',rough:.2,bev:.1})};shop(-2300,-1500,-1300,-800,170,'#a99d8c');shop(-1300,-560,-1600,-1100,150,'#93a09f');shop(-2600,-1900,-300,300,150,'#9d8a80');shop(-300,600,-1700,-1200,190,'#b49b7d');
  const r=B.r;for(const [x,z,h] of [[-1420,-520,190],[-1560,120,170],[-900,-760,180],[-640,-700,170],[-1700,560,190]]){B.rod(x,LOW+h*.3,z,3.4,h*.6,'y','#6b5642',{is:'wood',seg:9,r2:2.4});for(let i=0;i<8;i++){const a=r()*6.28,q=r()*30,s=26+r()*20;B.add(new T.IcosahedronGeometry(s,2),['#56713f','#617c47','#4b6538'][i%3],{is:'fluff',bump:.6,vary:.1},x+Math.cos(a)*q,LOW+h*.72+(r()-.4)*46,z+Math.sin(a)*q)}}piece('neighbors',null,B.mesh(mat))}
 const eye=rig.cam.position;Pl.when={back:()=>!(eye.z<F(BACK)),left:v=>!(eye.x<F(DOCK)&&v.x>F(DOCK)),roof:v=>eye.y<F(H-14)&&eye.z<F(ZF-30)&&eye.x>F(DOCK)&&eye.x<F(XR)};
 return Pl};
})();
