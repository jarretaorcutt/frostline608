/* Rig gear: a supply shed and yard next to a building that is going up: racks and an aisle, bags, pipe, slings, a chain on a bench, a gantry with a hoist, two decks and a trash chute. For course/play/move-it.js. Inches in, feet out. Comes after people and place.
   const g=Rig.Gear.miYard(), S=g.userData;
   +z faces you. The shed is on the left (x -760 to 300, floor at 0), the building on the right (x 420 to 1060, decks at 144 and 288).
   S.set({...})   leave out what does not change
     show      what is there besides the racks, the bench, the gantry and the building: aisle bags pipe skid crate dry
     clear     0 things in the aisle, 1 it is clear        patch  1 the hole in the floor is filled
     fence     1 a line around the leaning bags            old    how many layers of the old stack are left, 0..13. The new stacks grow by the same number
     sheets    how many boards lie in the first stack      rest   how many lie in the second one
     box4      1 the pallet a student carries is there     zones  1 the floor where nothing may be stored is red
     water     0..1 in the tank          legs  1 the sling is on the skid      hx  how far the hook is from the middle of the skid      up  how high the load hangs      gx  how far it has moved along the beam
     angle     of the crate's sling, in degrees            junk   0 three slings on the board, 1 two of them are in the red bin
     gauge     1 the wear gauge is there                   red    1 a tag on the bad chain
     wedge     1 wedges along the pipe                     cut    0..1 the strap springs open      spots  1 letters on the floor
     drop      0..1 scrap on its way down the chute
     you, mate, third   [x,z,turn,height] or null          pose, matePose  stand table chin        wear   list: glasses hat vest gloves shield
   S.box, S.gaugeTool    what a student carries, in feet   Rig.places.miShed   the shed and the yard around it */
(function(){
'use strict';
const T=THREE,Rig=window.Rig,PI=Math.PI,{form,V,pile,rng,clamp,mix}=Rig,G=Rig.Gear||(Rig.Gear={}),P=Rig.prints||(Rig.prints={}),{lampSet,pileMat}=Rig._place;
const AX=-600,BAG=[-380,-170],PIPE=[-400,-80],BOARD=-250,BENCH=[-120,-258],GX=90,GZ=-90,SKID=GX-80,D2=144,D3=288,HANG=142,BY=8;
const F=n=>n/12;

/* ---------- prints ---------- */
const font=(g,px,w=800)=>{g.font=`${w} ${px}px Inter,Arial,sans-serif`};
const page=(w,h,draw,bg='#f4f2ea',o={roughness:.7})=>Rig.print(w,h,(g,W,H)=>{if(bg){g.fillStyle=bg;g.fillRect(0,0,W,H)}g.textBaseline='alphabetic';g.textAlign='center';draw(g,W,H);g.textAlign='left'},o);
P.miVest=()=>Rig.print(1024,512,(g,w,h)=>{
 for(const back of [0,1]){g.save();g.translate(back*512,0);const X=x=>(x+9)/18*512,Y=y=>512-(y-34)/26*512;
  g.beginPath();g.moveTo(X(-8.6),Y(34));g.lineTo(X(-8.6),Y(45));g.quadraticCurveTo(X(-5.6),Y(47),X(-5.3),Y(56));g.lineTo(X(-5),Y(60));if(back)g.lineTo(X(5),Y(60));else{g.lineTo(X(-2.6),Y(60));g.lineTo(X(0),Y(49));g.lineTo(X(2.6),Y(60));g.lineTo(X(5),Y(60))}g.lineTo(X(5.3),Y(56));g.quadraticCurveTo(X(5.6),Y(47),X(8.6),Y(45));g.lineTo(X(8.6),Y(34));g.closePath();g.save();g.clip();
  g.fillStyle='#c9ee12';g.fillRect(0,0,512,512);const bar=(x,y,W,H,v)=>{g.fillStyle='#ff6a13';g.fillRect(x,y,W,H);g.fillStyle='#eef2f4';v?g.fillRect(x+W*.2,y,W*.6,H):g.fillRect(x,y+H*.2,W,H*.6)};
  for(const s of [-1,1])bar(X(s*4)-26,0,52,Y(41.6),1);bar(0,Y(43.6),512,Y(40.4)-Y(43.6));if(!back){g.fillStyle='#4d5a12';g.fillRect(X(0)-3,Y(50),6,400)}g.restore();g.restore()}},{alphaTest:.5,side:T.DoubleSide,roughness:.6,emissive:new T.Color('#c9ee12'),emissiveIntensity:.09});
const lines=(w,h,bg,ink,list,o)=>()=>page(w,h,(g,W,H)=>{for(const [t,px,y,c,wt] of list){g.fillStyle=c||ink;font(g,px,wt||900);g.fillText(t,W/2,y)}},bg,o);
Object.assign(P,{
 miFloor:lines(900,560,'#f6f5ee','#14181b',[['FLOOR LOAD LIMIT',78,118],['50',250,350],['POUNDS PER SQUARE FOOT',52,470]]),
 miSheet:lines(720,260,'#fbfaf4','#14181b',[['BOARD 4 ft × 8 ft',74,100],['48 lb each sheet',80,206]]),
 miTag:lines(620,460,'#f4c92c','#14181b',[['PUMP, MOTOR,',66,90],['EMPTY TANK',66,166],['1,050 lb',138,330],['SHIPPING WEIGHT',46,420]]),
 miBase:lines(900,170,null,'#ffffff',[['STEEL BASE  250 lb',78,112]],{alphaTest:.4,roughness:.8}),
 miWater:lines(460,560,'#eef4f6','#12406b',[['TANK',72,88],['60 gallons',62,170],['Water when full',50,280],['500 lb',118,410],['Look at the glass',42,510]]),
 miTon:lines(900,190,null,'#14181b',[['2 TON',170,152]],{alphaTest:.4,roughness:.7}),
 miHoist:lines(420,300,'#ffffff','#14181b',[['HOIST',64,82],['Lifts up to',46,150],['4,000 lb',86,246]]),
 miRopeTag:lines(420,520,'#dfe3e4','#14181b',[['WIRE ROPE',58,74],['1/2 in',50,138],['Straight up',42,216],['3,600 lb',66,282],['Choker',42,346],['2,700 lb',66,412],['Sample tag',34,482,'#4a5358',600]]),
 miTape:lines(420,170,'#efe9d2','#1f3f8f',[['good for',58,66],['2 tons',78,140]]),
 miCrate:lines(900,330,null,'#1d1a16',[['VALVES',130,140],['2,000 lb',140,286]],{alphaTest:.4,roughness:.9}),
 miChainTag:lines(420,300,'#d9dddf','#14181b',[['1/2 in  GRADE 80',46,64],['12,000 lb',74,150],['REACH 3 ft',46,214],['Sample tag',34,270,'#4a5358',600]]),
 miMin:lines(420,150,null,'#14181b',[['MIN 25/64',80,104]],{alphaTest:.4,roughness:.6}),
 miRed:lines(300,460,'#c8241b','#ffffff',[['DO',78,130],['NOT',78,220],['USE',78,310],['Chain sling',44,410]]),
 miOut:lines(900,220,'#c8241b','#ffffff',[['OUT OF USE',140,162]]),
 miGood:lines(900,150,'#1b7a48','#ffffff',[['SLINGS',110,114]]),
 miLand:lines(900,520,null,'#ffffff',[['LAND',220,250],['HERE',220,450]],{alphaTest:.4,roughness:.8}),
 miClear:lines(900,230,'#f2c230','#14181b',[['CLEARANCE 9 ft 6 in',74,142]]),
 miDanger:lines(900,520,'#ffffff','#14181b',[['FALLING',130,290],['MATERIAL',130,430]]),
 miTile:lines(420,260,'#efe6d2','#5a3b1c',[['FLOOR TILE',62,110],['HEAVY',74,200]]),
 miExit:lines(420,120,'#1b8a50','#ffffff',[['EXIT',104,98]])});
{const d=P.miDanger;P.miDanger=()=>page(900,520,(g,w)=>{g.fillStyle='#c8241b';g.fillRect(0,0,w,160);g.fillStyle='#fff';font(g,130,900);g.fillText('DANGER',w/2,128);g.fillStyle='#14181b';font(g,130,900);g.fillText('FALLING',w/2,310);g.fillText('MATERIAL',w/2,450)},'#ffffff')}
P.miLetter=t=>page(256,256,(g,w)=>{g.fillStyle='#ffffff';g.beginPath();g.arc(w/2,w/2,126,0,7);g.fill();g.fillStyle='#12406b';g.beginPath();g.arc(w/2,w/2,108,0,7);g.fill();g.fillStyle='#fff';g.textBaseline='middle';font(g,150,900);g.fillText(t,w/2,w/2+8)},null,{alphaTest:.5,roughness:.8});

Object.assign(Rig.PARTS,{
 miWrap:['Loose strap and plastic wrap','It catches a foot or a wheel.'],miPallet:['Pallet in the aisle','It takes up half of the way.'],miHole:['Broken floor','A wheel drops in, and the load tips.'],miRack:['Rack','Steel posts and beams. The heavy boxes are on the bottom.'],miLine:['Yellow line','It shows where the aisle is.'],miJack:['Pallet jack','Parked next to the aisle, forks down.'],miClear:['Clearance sign','It tells how high a load may be here.'],miCone:['Cones','They keep people away from the hole until it is fixed.'],
 miBags:['Leaning stack of bags','Thirteen layers, all laid the same way.'],miNew:['New stack','Low, and each layer crosses the one below.'],miFence:['Line around it','It keeps people out of the place where bags could land.'],
 miPipes:['Bundle of pipe','Only the steel straps hold it together.'],miStrap:['Steel strap','It is under tension.'],miWedge:['Wedges','They stop the pipe from rolling.'],miA:['Spot A','Right in front of the strap.'],miB:['Spot B','At the end of the pipe, to the side of the strap.'],miC:['Spot C','In front of the middle of the pipe.'],miCutter:['Strap cutter','Long handles keep your hands away.'],
 miDry:['Stack of board','Sheets for walls, 4 feet by 8 feet.'],miFloor:['Floor load sign','It tells how much each square foot of this floor may hold.'],miSheet:['Label on the board','It tells what one sheet weighs.'],miBldg:['New building','Two decks are up. The rest is still to come.'],miHoistway:['Hoistway','A hole through the floor where the material hoist goes up.'],miRail:['Guardrail','It stops people. A stack that tips goes over it.'],miBox:['Pallet of tile','Heavy boxes.'],miZone:['Nothing is stored here','6 feet around the hoistway, 10 feet along the open side.'],
 miTag:['Shipping tag','The weight as it left the factory.'],miBase:['Steel base','Its weight is painted on it.'],miWater:['Tank','The glass on the front shows how much water is in it.'],miMotor:['Pump and motor','Solid iron and copper, all at this end.'],miSkid:['Pump on a base','A pump, a motor and a tank on one steel base.'],miDrain:['Drain hose','It goes to the floor drain.'],
 miGantry:['Gantry','A steel frame on wheels. The hoist hangs from it.'],miHoist:['Hoist','Its label says how much it can lift. It does not say what your load weighs.'],miHook:['Hook','A latch keeps the sling on it.'],miSling:['Sling','Steel rope that ties the load to the hook.'],miCtl:['Hoist control','The buttons for up and down.'],miPath:['Path and landing spot','The way the load goes, and the place where it lands.'],miCrate:['Crate of valves','2,000 pounds.'],
 miRopeA:['Sling with a printed tag','Pressed steel sleeves at both ends.'],miRopeB:['Sling with an empty wire','Something used to hang on that wire.'],miRopeC:['Sling with bolted clips','Its ends are held by clips, and it has a note in pen.'],miBoard:['Sling board','Slings hang here, off the floor.'],miBin:['Red bin','For gear that nobody may use.'],
 miBench:['Work bench','A clean place to look things over.'],miChain:['Chain sling','Steel links, a ring at one end and a hook at the other.'],miThin:['Thin link','It has been worn down where the links rub.'],miBolt:['Bolt','Somebody put it in where a link used to be.'],miChainTag:['Chain tag','Size, grade, how much it holds, and how long it is.'],miRedTag:['Red tag','Do not use.'],miGauge:['Wear gauge','The slot is as wide as the thinnest link that is allowed.'],
 miOver:['Way A','Over the rail.'],miChute:['Way B','A chute that is closed on all sides.'],miTrough:['Way C','An open slide made of boards.'],miBinBig:['Dumpster','The scrap lands here.'],miGate:['Barricade','It keeps people away from the place where scrap comes down.'],miScrap:['Scrap','Boards and broken block from today.'],
 miYou:['You','You lead this crew today.'],miMate:['Coworker','Hard hat, glasses and vest.'],miThird:['Coworker','Hard hat, glasses and vest.']});

/* ---------- people ---------- */
const DK=['plastic',{color:'#17191c',rough:.35}];
const HEAD={
 glasses(k){const z=.3;k.lathe(['glass',{color:'#cfe9f0',clear:.3,rough:.03}],[[4.3,6.25,.05],[4.36,5.2],[4.28,4.15,.05],[4.18,4.15],[4.26,5.2],[4.2,6.25]],0,0,z,{from:-1.5,arc:3,seg:40});k.lathe(DK,[[4.22,6.5,.05],[4.44,6.5,.05],[4.44,6.2,.05],[4.22,6.2,.05],[4.22,6.5]],0,0,z,{from:-1.52,arc:3.04,seg:40});for(const s of [-1,1])k.tube(DK,[[s*4.3,5.9,.2],[s*3.9,5.8,-1.2],[s*3.5,5.5,-2.4],[s*3.3,4.4,-3]],.2,{bend:.8,seg:6})},
 hat(k,color){const m=['gloss',{color,rough:.3}],a=(p)=>k.lathe(m,p,0,0,-.3,{seg:30}).scale.set(1,1,1.16);a([[0,12.7],[2.4,12.2,1.4],[4.3,10,1.4],[4.75,7.1],[4.55,7.1],[0,7.3]]);a([[4.6,7.35,.05],[5.25,7.15,.1],[5.2,6.95,.05],[4.6,7]]);k.plate(m,[[-3.4,0,.6],[-2.6,2.1,1.2],[2.6,2.1,1.2],[3.4,0,.6]],.22,0,7.05,4.6,{rot:[PI/2-.12,0,0],bevel:.06});for(const x of [-1.1,1.1])k.tube(m,[[x,11.9,2.6],[x,12.6,0],[x,11.9,-3.2]],.22,{soft:true,steps:10,seg:6})},
 shield(k){const m=['plastic',{color:'#2b6cb0',rough:.4}];for(const s of [-1,1])k.cyl(DK,.8,.7,s*5.1,7.9,0,{axis:'x',seg:16});k.lathe(m,[[5.9,8.9,.2],[6.4,8.7,.2],[6.4,7.3,.15],[5.9,7.3,.1],[5.9,8.9]],0,0,.3,{from:-1.42,arc:2.84,seg:40});k.lathe(['glass',{color:'#e2f3f7',clear:.16,rough:.03}],[[6.22,7.5],[6.3,3],[6.1,-1,.1],[6,-1],[6.2,3],[6.12,7.5]],0,0,.3,{from:-1.12,arc:2.24,seg:44})},
 muffs(k){const m=['plastic',{color:'#c8322a',rough:.4}];for(const s of [-1,1]){k.cyl(m,1.95,1.3,s*4.9,4.5,-.2,{axis:'x',seg:22,bevel:.45});k.cyl(['rubber',{color:'#1c2023'}],2.05,.9,s*3.95,4.5,-.2,{axis:'x',seg:22,bevel:.35});k.box(m,.5,3.4,1.2,s*5.3,6.6,-.2,{r:.2})}}};
/** Skin peeled off a figure, a little fatter. f gives back the uv of a corner, or null where it is not wanted. */
const peel=(body,want,grow,uvOf)=>{const pos=[],nor=[],uv=[];body.updateMatrixWorld(true);const inv=body.children[0].matrixWorld.clone().invert(),a=V(),n=V(),m=new T.Matrix4(),nm=new T.Matrix3();body.traverse(o=>{if(!o.isMesh)return;const g=o.geometry,p=g.attributes.position,q=g.attributes.normal,ix=g.index;m.copy(inv).multiply(o.matrixWorld);nm.getNormalMatrix(m);for(let i=0;i<(ix?ix.count:p.count);i+=3){const t=[0,1,2].map(j=>ix?ix.getX(i+j):i+j),v=t.map(j=>a.fromBufferAttribute(p,j).applyMatrix4(m).toArray());if(!v.every(w=>want(w,o.material)))continue;const N=t.map(j=>n.fromBufferAttribute(q,j).applyMatrix3(nm).normalize().toArray()),back=N[0][2]+N[1][2]+N[2][2]<0;v.forEach((w,e)=>{const d=N[e];pos.push(w[0]+d[0]*grow,w[1]+d[1]*grow,w[2]+d[2]*grow);nor.push(...d);uv.push(...(uvOf?uvOf(w,back):[w[0]/12,w[1]/12]))})}});
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(Array.from({length:pos.length/3},(_,i)=>i));return g};
let vestMat=null;
/** Somebody on the site. dress(pose, what they wear) */
const figure=(name,o={})=>{
 const man=new T.Group(),R={man,body:{},vest:{},glove:{},on:{}},sit=!!o.sit,hip=sit?19.6:35.6,low=hip-35.6,shirt=o.color||'#3d5a73',skin=o.skin||'#c9966f';man.name=name;man.userData.part=name;man.userData.keep=true;vestMat=vestMat||P.miVest();
 const cloth=Rig.skin('cloth',{color:shirt}),bare=Rig.skin('skinTone',{color:skin});
 for(const p of o.poses||['stand']){const b=G.person({color:shirt,pants:o.pants||'#39424b',skin,hair:o.hair||'#33261d',cut:o.cut||'short',sit,pose:p,look:[0,0],fine:o.fine||.6});b.userData.keep=true;man.add(b);R.body[p]=b;
  const hands=peel(b,(v,m)=>m===bare&&v[1]-low<52,.16),vest=peel(b,(v,m)=>{const y=v[1]-low;return m===cloth&&y>34.5&&y<59.5&&Math.abs(v[0])<7.3-clamp((y-46)/9,0,1)*1.6&&v[2]<6.4},.3,(v,back)=>[((v[0]*(back?-1:1)+9)/18+(back?1:0))/2,(v[1]-low-34)/26]);
  const add=(to,geo,mat)=>{const w=Rig.gear(k=>{k.add(geo,mat,0,0,0)});w.userData.keep=true;b.add(w);to[p]=w};add(R.vest,vest,vestMat);add(R.glove,hands,['cloth',{color:'#d8b36a',rough:.8}])}
 const wear=Rig.gear(k=>{const h=k.at(0,hip+22.4,-.1);h.group.userData.keep=true;for(const id of ['glasses','hat',...(o.full?['shield','muffs']:[])]){const q=h.at();q.group.userData.keep=true;HEAD[id](q,o.hat||'#f2c230');R.on[id]=q.group}});man.add(wear);
 R.dress=(pose,list)=>{for(const p in R.body)R.body[p].visible=p===pose;for(const p in R.vest){R.vest[p].visible=list.includes('vest');R.glove[p].visible=list.includes('gloves')}for(const id in R.on)R.on[id].visible=list.includes(id)};
 R.at=v=>{man.visible=!!v;if(v){man.position.set(F(v[0]),F(v[3]||0),F(v[1]));man.rotation.y=v[2]||0}};R.dress((o.poses||['stand'])[0],['glasses','hat','vest','gloves']);return R};

/* ---------- pieces ---------- */
const cone=(k,x,z,s=1)=>{const q=k.at(x,0,z);q.group.scale.setScalar(s);q.box(['rubber',{color:'#1d2022'}],14,1.2,14,0,.6,0,{r:.3});q.lathe(['plastic',{color:'#ee5a1b',rough:.5}],[[0,29],[1.4,28.6,.4],[5.2,1.2],[0,1.2]],0,0,0,{seg:18});q.lathe(['plastic',{color:'#f4f4f0',rough:.4}],[[2.25,24],[3.15,17.6]],0,0,0,{seg:18})};
const setTube=(mesh,pts,r,o={})=>{mesh.geometry.dispose();mesh.geometry=form.tube(pts,r,{seg:6,...o})};
/** The same kit with fewer triangles: a small rounding gets a plain box, a larger one a single step. */
const lite=k=>({...k,box:(m,w,h,d,x,y,z,o={})=>(o.r??0)<=.3?k.add(new T.BoxGeometry(w,h,d),m,x,y,z,o.rot):k.box(m,w,h,d,x,y,z,{...o,s:o.s?2:1}),cyl:(m,r,h,x,y,z,o={})=>k.cyl(m,r,h,x,y,z,{steps:1,...o,seg:o.seg||(r>4?28:16)}),lathe:(m,p,x,y,z,o={})=>k.lathe(m,p,x,y,z,{steps:2,...o}),at:(...a)=>lite(k.at(...a)),part:(...a)=>lite(k.part(...a))});
const KRAFT=['paper',{color:'#b98d5b'}],PINE=['wood',{color:'#c99e64'}],STEEL=['steel',{color:'#8f999e'}],DARK=['paint',{color:'#2f363b'}],YEL=['paint',{color:'#e8b021'}],ORANGE=['paint',{color:'#d9601f'}],BLUE=['paint',{color:'#2b5f92'}],CON=['concrete',{color:'#7c807d'}];
/** A wooden pallet, 5.5 high. */
const pallet=(k,w=48,d=40)=>{for(const z of [-d/2+2,0,d/2-2])k.box(PINE,w,3.6,3,0,2.6,z,{r:.1});for(let i=0;i<6;i++)k.box(PINE,6,.8,d,-w/2+3+i*(w-6)/5,4.9,0,{r:.1});for(const x of [-w/2+3,0,w/2-3])k.box(PINE,6,.8,d,x,.4,0,{r:.1})};
/** Cartons on a pallet: nx by nz, n layers. */
const cartons=(k,nx,nz,n,h,c=KRAFT,w=46,d=38)=>{for(let y=0;y<n;y++)for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){const a=w/nx,b=d/nz,x=-w/2+a*(i+.5),z=-d/2+b*(j+.5),t=5.4+h*(y+.5);k.box(c,a-.5,h-.4,b-.5,x,t,z,{r:.1});if(j===nz-1)k.box(['paper',{color:'#d8c39a'}],a-.5,1.6,.1,x,t,z+b/2-.22,{r:.01})}};
const LAY=[[[-12,-12,0],[12,-12,0],[-16,8,1],[0,8,1],[16,8,1]],[[-12,12,0],[12,12,0],[-16,-8,1],[0,-8,1],[16,-8,1]]],OLD=13;
/** One layer of five bags. flip turns the layer around, so its joints lie across the joints below. */
const layer=(k,flip,seed)=>{const r=rng(seed);for(const [x,z,t] of LAY[flip?1:0]){k.box(['paper',{color:['#cdbb95','#c6b38b','#d3c29e'][r()*3|0]}],23.6,5,15.6,x,2.5,z,{r:1.7,rot:[0,(t?PI/2:0)+(r()-.5)*.05,0]});if(t?(flip?z<0:z>0):0)continue}for(const [x,z,t] of LAY[flip?1:0])if(z>0)k.box(['paper',{color:'#a03a2c'}],t?9:16,2,.1,x,2.6,t?z+11.9:z+7.9,{r:.01})};
const rail=(q,pts,y)=>{for(let i=0;i<pts.length;i++){q.box(YEL,2,43,2,pts[i][0],y+21.5,pts[i][1],{r:.2});if(!i)continue;const [a,b]=pts[i-1],[x,z]=pts[i],l=Math.hypot(x-a,z-b),t=-Math.atan2(z-b,x-a);for(const [h,s] of [[42,3.2],[21,3.2],[2.4,4.6]])q.box(YEL,l,s,1.4,(a+x)/2,y+h,(b+z)/2,{r:.2,rot:[0,t,0]})}};
const cut3=(a,b,n)=>Array.from({length:n+1},(_,i)=>a+(b-a)*i/n);

G.miYard=()=>{const R={show:{}};
 const g=Rig.gear(kit=>{const k=lite(kit),part=k.part,keep=(q,id)=>{q.group.userData.keep=true;if(id)R.show[id]=[...(R.show[id]||[]),q.group];return q};

  /* the aisle: a rack on each side */
  {const q=part('miRack');for(const s of [-1,1]){const x=AX+s*77;for(const z of [-282,-150,-18])for(const u of [-20,20]){q.box(BLUE,3.4,128,3.4,x+u,64,z,{r:.2});q.box(DARK,6,.6,6,x+u,.3,z,{r:.1})}for(const z of [-282,-150,-18])for(const y of [22,70,112])q.box(BLUE,38,2,1.4,x,y,z,{r:.1});
    for(const y of [50,100])for(const [a,b] of [[-280,-152],[-148,-20]]){for(const u of [-20,20])q.box(ORANGE,2.4,5,b-a,x+u,y,(a+b)/2,{r:.2});q.box(PINE,37,.8,b-a-2,x,y+2.9,(a+b)/2,{r:.1})}
    for(const [z,y,n,h] of [[-84,0,3,12],[-216,0,2,15],[-84,53.4,2,11],[-216,53.4,3,10],[-84,103.4,1,14],[-216,103.4,2,9]]){const p=q.at(x,y,z,[0,PI/2,0]);p.group.scale.set(1,1,.92);pallet(p,y?44:48);if(y){cartons(p,3,2,n,h,s*z>0?['paper',{color:'#c8a271'}]:KRAFT,42,37)}else if(s<0){for(let i=0;i<2;i++)for(let j=0;j<2;j++)p.cyl(['paint',{color:['#51636d','#8c3a30'][(i+j)%2]}],9.2,30,-12+i*24,20.6,-9.6+j*19,{seg:20,bevel:1})}else{for(let i=0;i<5;i++)p.box(['castIron',{color:'#4c5357'}],8,h*n*.8,34,-19+i*9.5,5.4+h*n*.4,0,{r:.8})}}
    const e=part('miRack',x-s*28,0,-6);e.cyl(YEL,3.2,36,0,18,0,{seg:16});e.cyl(DARK,3.3,4,0,26,0,{seg:16})}
   const l=part('miLine');for(const s of [-1,1])l.box(['paint',{color:'#e6b41e',rough:.7}],4,.3,410,AX+s*48,.16,-85,{r:.02});
   const c=part('miClear',AX,122,-10);c.print(P.miClear(),76,19.4,0,8,1);c.box(DARK,80,2.4,1.6,0,19,0,{r:.2});c.box(YEL,78,20.6,.8,0,8,.4,{r:.1});for(const s of [-1,1])c.box(DARK,2,16,2,s*66,14,0,{r:.1});c.box(DARK,136,2,2,0,21,0,{r:.1});
   const j=part('miJack',AX-92,0,72,[0,0,0]);for(const s of [-1,1]){j.box(['paint',{color:'#c8322a'}],6.4,2.4,46,s*10.6,3.8,-26,{r:.6});j.cyl(['rubber',{color:'#1b1e20'}],1.6,4,s*10.6,1.7,-44,{axis:'x',seg:14})}j.box(['paint',{color:'#c8322a'}],22,16,8,0,10,0,{r:1.4});j.cyl(['rubber',{color:'#1b1e20'}],4,3,-4,4,6,{axis:'x',seg:20});j.cyl(['rubber',{color:'#1b1e20'}],4,3,4,4,6,{axis:'x',seg:20});j.cyl(DARK,1.3,38,0,33,9,{rot:[.18,0,0],seg:12});j.tube(DARK,[[-7,58,13],[-6,50,12],[0,48,11.6],[6,50,12],[7,58,13],[-7,58,13]],.9,{bend:2,seg:8});
   /* what is in the way */
   const w=keep(part('miWrap',AX-4,0,64),'aisle');R.wrap=w.group;const r=rng(4);for(let i=0;i<4;i++){const R0=9+r()*9,x=(r()-.5)*18,z=(r()-.5)*16,p=[];for(let a=0;a<=9;a++){const f=a/9*(5.4+r());p.push([x+Math.cos(f)*R0*(1+.2*r()),.6+r()*(i?3.6:1),z+Math.sin(f)*R0*.7])}w.tube(['plastic',{color:i%2?'#1d5fa8':'#202428'}],p,.5,{soft:true,steps:40,seg:5}).scale.set(1,1,1)}
   const crush=(R0,sx,sd,x,z)=>{const q=new T.IcosahedronGeometry(R0,3),a=q.attributes.position,u=rng(sd),W=Array.from({length:7},()=>[u()*2-1,u()*2-1,u()*2-1,u()*6]);for(let i=0;i<a.count;i++){const X=a.getX(i)/R0,Y=a.getY(i)/R0,Z=a.getZ(i)/R0;let s=0;for(const [p,q2,r2,f] of W)s+=Math.abs(Math.sin((X*p+Y*q2+Z*r2)*5+f));s=.62+s/7*.6;a.setXYZ(i,X*R0*s*sx,Math.max(-R0*.3,Y*R0*s*.5),Z*R0*s)}q.computeVertexNormals();w.add(q,['plastic',{color:'#b9d3dd',rough:.18}],x,R0*.3,z)};crush(11,1.5,5,15,4);crush(8,1.2,9,-18,-7);
   const p=keep(part('miPallet',AX+21,0,-58,[0,.16,0]),'aisle');R.pal=p.group;pallet(p);cartons(p,2,2,3,11,['paper',{color:'#c0935c'}]);
   const h=keep(part('miHole',AX-19,0,-150));R.hole=h.group;h.plate(['concrete',{color:'#2c2f2f'}],[[-17,-12],[-6,-21],[9,-18],[18,-6],[15,11],[4,20],[-9,17],[-19,5]],.5,0,.1,0,{rot:[-PI/2,0,0],bevel:.05});for(let i=0;i<16;i++){const f=i/16*6.28,s=1.6+r()*3;h.box(['concrete',{color:i%2?'#9b9e99':'#83878a'}],s*1.5,s*.7,s,Math.cos(f)*17+r()*3,.5,Math.sin(f)*18+r()*3,{r:.2,rot:[r()*.4,r()*6,r()*.4]})}
   const f=keep(k.at(AX-19,0,-150));R.patch=f.group;f.box(['concrete',{color:'#c2c4bf'}],46,.4,48,0,.12,0,{r:.1});const co=keep(part('miCone',AX-19,0,-150));R.cones=co.group;for(const [x,z] of [[-22,26],[22,26],[-22,-26],[22,-26]])cone(co,x,z,.8)}

  /* the leaning bags, and the two new stacks */
  {const b=keep(part('miBags',...[BAG[0],0,BAG[1]]),'bags');R.bags=b.group;pallet(b);R.old=[];for(let i=0;i<OLD;i++){const u=i/OLD,q=keep(b.at(Math.pow(u,1.7)*15,5.4+i*4.75,Math.sin(i*2)*.5,[0,0,-u*.075]));layer(q,0,i+3);R.old.push(q.group)}
   R.fresh=[];for(const [x,n,a] of [[-62,7,0],[62,6,7]]){const s=keep(part('miNew',BAG[0]+x,0,BAG[1]-8),'bags');R.fresh.push([s.group,-1]);pallet(s);for(let i=0;i<n;i++){const q=keep(s.at(0,5.4+i*4.75,0));layer(q,i%2,i+40+a);R.fresh.push([q.group,a+i])}}
   const f=keep(part('miFence',BAG[0],0,BAG[1]),'bags');R.fence=f.group;const pts=[[-112,-60],[-112,20],[-84,84],[0,104],[84,84],[112,20],[112,-60]];pts.forEach(([x,z],i)=>{f.lathe(['rubber',{color:'#2a2e31'}],[[0,2.6],[7,2.2,.6],[9,.4,.3],[0,0]],x,0,z,{seg:16});f.cyl(YEL,1,38,x,20,z,{seg:10});if(i){const [a,c]=pts[i-1];f.tube(['plastic',{color:'#d8261c'}],[[a,36,c],[(a+x)/2,32,(c+z)/2],[x,36,z]],.9,{soft:true,steps:10,seg:6})}})}

  /* the bundle of pipe */
  {const q=keep(k.at(PIPE[0],0,PIPE[1]),'pipe'),b=q.part('miPipes'),y0=14,r=2.25,m=['galv',{color:'#b4bcbf'}];for(const x of [-44,44]){for(const y of [3.4,10.4])b.box(PINE,6,6.8,52,x,y,0,{r:.3})}R.pipes=[];for(let t=0;t<3;t++)for(let i=0;i<5-t;i++)b.sleeve(m,r,120,.3,0,y0+r+t*r*1.732,(i-(4-t)/2)*r*2,{axis:'x',seg:14});
   const top=y0+2*r+2*r*1.732,low=y0,hw=5*r,tw=3*r,band=['paint',{color:'#1d4f9a',rough:.35}],B=.26;
   R.band={x:32,path:[[low-.2,0],[low-.2,hw*.92],[low+2.2,hw+.3],[top-1.6,tw+.4],[top+.2,tw*.8],[top+.2,0]]};
   const s2=q.part('miStrap');const s3=s2.at(-32,0,0);s3.tube(band,[...R.band.path.map(([y,z])=>[0,y,z]),...R.band.path.slice(1,-1).reverse().map(([y,z])=>[0,y,-z]),[0,low-.2,0]],B,{bend:.7,seg:6}).scale.set(4.2,1,1);
   const s=keep(q.part('miStrap',32,0,0));R.straps=[0,1].map(i=>{const o=s.add(new T.BufferGeometry(),band,0,0,0);o.userData.keep=true;o.scale.x=4.2;return o});
   const w=keep(q.part('miWedge'));R.wedge=w.group;for(const x of [-44,44])for(const e of [-1,1])w.plate(YEL,[[0,0,.2],[9,0,.2],[0,6,.4]],5.4,x,y0,e*(hw+.2),{rot:[0,e>0?-PI/2:PI/2,0],bevel:.2});
   R.spot={};for(const [n,t,x,z] of [['miA','A',32,46],['miB','B',84,2],['miC','C',-14,46]]){const e=keep(q.part(n,x,0,z));R.spot[n]=e.group;e.print(P.miLetter(t),21,21,0,.5,0,[-PI/2,0,0])}}

  /* the board with the slings, and the red bin */
  {const q=part('miBoard',BOARD,0,-296);q.box(['osb',{color:'#a98a5e'}],124,78,1.4,0,75,-1.6,{r:.2});q.box(PINE,128,3,3,0,115,-.6,{r:.3});q.print(P.miGood(),44,7.4,0,107,.2);
   const rope=['steel',{color:'#7d868b'}],sleeve=['galv',{color:'#c8ced1'}],eye=(s,y,d,w=3.1,l=10)=>s.tube(rope,[[-.3,y-d*l,0],[-w,y-d*l*.46,0],[-w*.7,y-d*1.2,0],[0,y,0],[w*.7,y-d*1.2,0],[w,y-d*l*.46,0],[.3,y-d*l,0]],.52,{soft:true,steps:28,seg:8});R.ropes={};
   for(const [n,x] of [['miRopeA',-36],['miRopeB',0],['miRopeC',36]]){q.cyl(STEEL,1,6,x,100,2.6,{axis:'z',seg:14});q.cyl(STEEL,1.6,.8,x,100,5.6,{axis:'z',seg:14});const s=keep(q.part(n,x,0,2.6));R.ropes[n]=s.group;eye(s,101.6,1);eye(s,46,-1);s.tube(rope,[[0,91.6,0],[.4,80,.2],[-.4,68,.2],[0,56,0]],.52,{soft:true,steps:16,seg:8});
    if(n==='miRopeC'){for(const [y,d] of [[91,-1],[56,1]])for(let i=0;i<2;i++){const v=y+d*i*4.4;s.box(STEEL,3.4,1.4,1.5,0,v,.2,{r:.25});s.tube(STEEL,[[-1.1,v,1.8],[-1.1,v,-1],[1.1,v,-1],[1.1,v,1.8]],.3,{bend:.9,seg:6});for(const u of [-1.1,1.1])s.cyl(STEEL,.62,.7,u,v,1.3,{axis:'z',seg:6,bevel:.05})}for(const [y,d] of [[82,-1],[65,1]])s.tube(rope,[[.9,y-d*8,0],[1,y,0],[1.9,y+d*2.4,.5]],.45,{soft:true,steps:8,seg:6});s.print(P.miTape(),13,5.3,4.6,74,1.1,[0,0,-.08]);s.box(['paper',{color:'#efe9d2'}],13.2,5.5,.08,4.6,74,1,{r:.01,rot:[0,0,-.08]})}
    else{for(const [y,l] of [[89,6],[58.6,6]])s.lathe(sleeve,[[0,l/2],[.95,l/2,.2],[1.15,0],[.95,-l/2,.2],[0,-l/2]],0,y,0,{seg:18});if(n==='miRopeA'){s.wire('steel',[[.6,84,.3],[3,83,.6],[4,81.2,.8]],.13,{steps:8});s.box('aluminum',11.4,14.2,.16,5,74,.9,{r:.05});s.print(P.miRopeTag(),11,13.6,5,74,1.02)}else s.wire('steel',[[.6,84,.3],[2.6,83.4,.8],[3.6,81,1],[2.6,79.4,.9],[1.4,80.4,.9],[1.5,82.4,.7]],.16,{steps:18})}}
   const b=part('miBin',BOARD+6,0,-268);const red=['plastic',{color:'#b8281d',rough:.5}];b.box(red,66,1.4,34,0,1,0,{r:.3});for(const s of [-1,1]){b.box(red,66,20,1.4,0,11,s*16.4,{r:.4});b.box(red,1.4,20,34,s*32.4,11,0,{r:.4})}b.print(P.miOut(),54,13.2,0,11,17.3);
   const c=keep(part('miBin',BOARD+6,18,-268));R.junk=c.group;for(const [x,R0] of [[-13,12],[13,11]])for(let i=0;i<3;i++)c.ring(rope,R0-i*.5,.52,x,i*1.1,0,{thin:6,seg:36,rot:[.06*i,0,.05*(i-1)]});c.print(P.miTape(),13,5.3,22,4,4,[-.7,0,.2])}

  /* the bench, and the chain on it */
  {const b=part('miBench',BENCH[0],0,BENCH[1]);b.box(PINE,104,3,38,0,33,0,{r:.3});for(const x of [-46,46])for(const z of [-15,15])b.box(PINE,4,32,4,x,16,z,{r:.3});b.box(PINE,92,3,3,0,12,-15,{r:.2});b.box(['paint',{color:'#5b7680'}],100,.3,34,0,34.6,0,{r:.1});
   b.box(['paint',{color:'#3a4247'}],20,9,10,36,39.4,-9,{r:.8});b.box('chrome',7,1,1.4,36,41,-3.6,{r:.3});b.cyl(['paint',{color:'#c8322a'}],3.4,9,-40,39.4,-9,{seg:20,bevel:.4});b.cyl(DARK,3.5,1,-40,44.2,-9,{seg:20});
   const c=b.part('miChain',0,35.9,2),m=['steel',{color:'#6d7579'}],link=(q,x,t,o={})=>{const r=o.r||.26,l=(o.l||2.6)/2,w=.86;const p=[];for(let i=0;i<=20;i++){const f=i/20*PI*2,cx=Math.cos(f),s=Math.sin(f);p.push([x+Math.sign(cx)*Math.max(0,l-w)+cx*w*.98,t?0:s*w,t?s*w:0])}q.tube(o.m||m,p,r,{steps:1,bend:.3,seg:8,caps:false})};
   c.ring(m,2.9,.42,-20.4,0,0,{thin:9,seg:36});for(let i=0;i<22;i++){const x=-16.6+i*1.62;if(i===10)continue;link(c,x,i%2)}
   const th=b.part('miThin',0,35.9,2);link(th,-16.6+10*1.62,0,{r:.165,l:3,m:['chrome',{color:'#e9eef0'}]});
   const bo=b.part('miBolt',18.04,35.9,2);bo.cyl(['stainless',{color:'#d5b04a'}],.3,2.9,0,.35,0,{seg:14});bo.cyl(['stainless',{color:'#d5b04a'}],.62,.45,0,1.5,0,{seg:6,bevel:.05});bo.cyl(['stainless',{color:'#d5b04a'}],.62,.42,0,-.6,0,{seg:6,bevel:.05});
   const h=b.part('miChain',17.32,36.75,2).at(0,0,0,[0,0,-.085]);h.ring(['paint',{color:'#c8261c'}],1.2,.42,1.2,0,0,{thin:8,seg:24});h.tube(['paint',{color:'#c8261c'}],[[2.2,0,0],[4.2,0,0],[7,0,2.5],[10.4,0,2],[11.6,0,-.7],[10,0,-3],[7.4,0,-2.7]],.62,{soft:true,steps:30,seg:10});h.box('stainless',3.6,.7,.3,6.2,0,-.9,{r:.1,rot:[0,.55,0]});
   const t=b.part('miChainTag',-20.6,35,9.4);t.box('aluminum',9.4,.2,6.8,0,.1,0,{r:.05});t.print(P.miChainTag(),9,6.4,0,.24,0,[-PI/2,0,0]);t.wire('steel',[[0,.2,-3],[.4,.7,-4.6],[0,.3,-5.6]],.12,{steps:8});
   const d=keep(b.part('miRedTag',20.2,34.9,9.6,[0,-.1,0]));R.redTag=d.group;d.box(['paper',{color:'#c8241b'}],6,.1,9.2,0,0,0,{r:.02});d.print(P.miRed(),5.8,9,0,.09,0,[-PI/2,0,0]);d.wire('steel',[[0,.2,-4.4],[.3,.8,-5.6],[-.2,1.6,-7.3]],.09)}

  /* the gantry and its hoist */
  {const q=part('miGantry',GX,0,GZ);for(const s of [-1,1]){const x=s*156;for(const e of [-1,1]){q.tube(YEL,[[x,8,e*46],[x,198,e*8]],3.2,{seg:12});q.cyl(['rubber',{color:'#1b1e20'}],4,2.6,x,4,e*46,{axis:'x',seg:20});q.box(DARK,4.4,3,5,x,8.4,e*46,{r:.5});q.box(['paint',{color:'#c8322a'}],1.2,1.4,5,x+2.6*s,7.6,e*46+3,{r:.3})}q.box(YEL,5,5,88,x,20,0,{r:.6});q.box(YEL,5,5,46,x,110,0,{r:.6});q.box(YEL,12,3,24,x,199,0,{r:.5});for(const e of [-1,1])q.tube(YEL,[[x-s*2,150,0],[x-s*34,199,0]],1.8,{seg:8})}
   q.box(YEL,340,1.4,9,0,201.4,0,{r:.2});q.box(YEL,340,10,1.2,0,207,0,{r:.1});q.box(YEL,340,1.4,9,0,212.6,0,{r:.2});for(const s of [-1,1])q.box(DARK,1.2,8,8,s*166,207,0,{r:.2});q.print(P.miTon(),40,8.4,74,207,.8);q.print(P.miTon(),40,8.4,-74,207,.8);
   const t=keep(k.at(GX,200,GZ));R.trolley=t.group;const h=t.part('miHoist');for(const x of [-5,5]){for(const z of [-5.6,5.6]){h.cyl(DARK,2.4,1.2,x,3.4,z*.55,{axis:'z',seg:16})}}for(const z of [-5.4,5.4])h.box(DARK,16,9,1,0,.6,z,{r:.4});h.box(DARK,5,5,8,0,-5,0,{r:.5});h.box(['paint',{color:'#c8322a'}],24,12,13,0,-12.6,0,{r:2.4,s:3});h.cyl(DARK,5.6,8,-15,-12.6,0,{axis:'x',seg:22,bevel:1});h.print(P.miHoist(),14,10,1.4,-12.6,6.7);
   const c=keep(t.at(0,-18,0));R.fall=c.group;for(const s of [-1,1])c.cyl(['steel',{color:'#59636a'}],.55,1,s*1.2,-.5,0,{seg:8,bevel:0});
   const p=keep(k.at());R.cordAt=p.group;R.cord=p.add(new T.BufferGeometry(),['rubber',{color:'#1c2023'}],0,0,0);R.cord.userData.keep=true;const ct=keep(p.part('miCtl'));R.ctl=ct.group;ct.box(['plastic',{color:'#e8b021'}],3.6,11,3.2,0,0,0,{r:.9,s:2});ct.cyl(['plastic',{color:'#1b7a48'}],1,.8,0,2.8,1.7,{axis:'z',seg:16});ct.cyl(['plastic',{color:'#22282c'}],1,.8,0,0,1.7,{axis:'z',seg:16});ct.cyl(['plastic',{color:'#c8241b'}],1.2,1,0,-3,1.8,{axis:'z',seg:16});
   /* what hangs. 0 is where the sling sits in the hook. */
   const H=keep(k.at());R.hook=H.group;const hk=H.part('miHook');hk.box(['paint',{color:'#c8322a'}],6.4,8,5.4,0,11.4,0,{r:1.6,s:3});hk.cyl(STEEL,1.2,4,0,6,0,{seg:12});hk.tube(STEEL,[[0,5,0],[2.8,2.6,0],[3.2,-.6,0],[.4,-2.7,0],[-2.6,-1,0],[-3,1.2,0]],.95,{soft:true,steps:24,seg:10});hk.box('stainless',.5,4.6,1.3,-1.7,2.8,0,{r:.15,rot:[0,0,-.5]});
   const L=keep(H.at());R.legs=L.group;const ls=keep(L.part('miSling'));R.legM=[Rig.skin('steel',{color:'#77818a'}),Rig.skin('paint',{color:'#1f9d57'}),Rig.skin('paint',{color:'#d8261c'})];ls.ring(STEEL,2.2,.5,0,-1.4,0,{rot:[PI/2,0,0],thin:8,seg:26});R.leg=[0,1,2,3].map(()=>{const o=ls.add(new T.BufferGeometry(),['steel',{color:'#77818a'}],0,0,0);o.userData.keep=true;return o});
   const tg=keep(ls.at());R.legTag=tg.group;tg.box('aluminum',7,8.6,.2,0,0,0,{r:.05});tg.print(P.miRopeTag(),6.8,8.4,0,0,.14);
   /* the pump on its base. 0 is the middle, on the floor under it. */
   const S=keep(H.at());R.skid=S.group;const b=S.part('miBase'),nav=['paint',{color:'#2c4a63'}];for(const z of [-16,16])b.box(nav,72,6,3,0,3,z,{r:.4});for(const x of [-34.5,-10,14,34.5])b.box(nav,3,5.4,30,x,3,0,{r:.3});b.box(nav,70,.7,32,0,5.9,0,{r:.1});b.print(P.miBase(),44,8.3*.62,0,3,17.7);for(const x of [-34,34])for(const z of [-16,16])b.ring(STEEL,1.6,.45,x,7.6,z,{rot:[PI/2,0,0],thin:7,seg:20});
   const mo=S.part('miMotor'),gr=['paint',{color:'#3f7f74'}];mo.cyl(gr,8.4,20,-12,16.6,0,{axis:'x',seg:30,bevel:1.4});for(let i=0;i<9;i++)mo.ring(gr,8.6,.42,-20+i*2,16.6,0,{axis:'x',rot:[0,0,PI/2],thin:5,seg:28});mo.box(gr,18,3,14,-12,7.6,0,{r:.5});mo.box(gr,7,6,4,-12,18,9.6,{r:.8});mo.cyl(STEEL,1.4,8,-25,16.6,0,{axis:'x',seg:14});mo.cyl(['paint',{color:'#2b5f92'}],10,8,-29,17,0,{axis:'x',seg:32,bevel:1.6});mo.cyl(['paint',{color:'#2b5f92'}],5,9,-29,29,0,{seg:22,bevel:.6});mo.cyl(['paint',{color:'#2b5f92'}],6.6,1.4,-29,33.6,0,{seg:24});mo.box(['paint',{color:'#2b5f92'}],9,8,12,-29,9.4,0,{r:.8});
   mo.tube(['paint',{color:'#5b8a9c'}],[[-29,34,0],[-29,40,0],[6,40,0],[12,40,0]],1.7,{bend:3,seg:12});
   const tk=S.part('miWater'),wh=['paint',{color:'#d9ddd8'}];tk.lathe(wh,[[0,46],[7,45,3],[11,41,3],[11,12,1],[9.4,10],[0,10]],21,0,0,{seg:36});for(const a of [.6,2.5,4.4])tk.box(DARK,2.4,5,2.4,21+Math.sin(a)*8.4,8.4,Math.cos(a)*8.4,{r:.3});tk.print(P.miWater(),14.6,17.8,18.6,27,11.4).scale.set(1,1,1);tk.box(['paper',{color:'#eef4f6'}],15,18.2,.4,18.6,27,11.1,{r:.05});
   tk.cyl(['glass',{color:'#dff1f6',clear:.4,rough:.05}],1.1,28,29.6,27,8.8,{seg:16});for(const y of [12.6,41.4])tk.cyl('brass',1.4,2,29.6,y,8.8,{seg:14});const wl=keep(tk.at(29.6,13,8.8));R.level=wl.group;wl.cyl(['plastic',{color:'#1f7fd0',rough:.2}],.86,1,0,.5,0,{seg:14,bevel:0});
   const tag=S.part('miTag',-13,24.6,13.4,[-.12,0,0]);tag.box(['paint',{color:'#f4c92c'}],19,14.2,.3,0,0,0,{r:.1});tag.print(P.miTag(),18.4,13.6,0,0,.2);tag.wire('steel',[[-6,7,0],[-4,10,-3],[-2,8.6,-5]],.14);
   /* the crate */
   const C=keep(H.at());R.crate=C.group;const cr=C.part('miCrate');cr.box(PINE,74,27,38,0,17,0,{r:.3});for(const z of [-19.6,19.6]){for(const y of [5,29])cr.box(['wood',{color:'#a87d48'}],76,4.4,1.4,0,y,z,{r:.2});for(const x of [-35.6,35.6])cr.box(['wood',{color:'#a87d48'}],4.4,28,1.4,x,17,z,{r:.2})}for(const x of [-34,34]){cr.box(DARK,3,28,41,x,16.8,0,{r:.2});cr.box(DARK,3,1.6,41,x,31,0,{r:.2});cr.ring(STEEL,2.2,.6,x,33.4,0,{rot:[PI/2,0,0],thin:8,seg:22})}for(const x of [-26,0,26])cr.box(PINE,5,4,40,x,1.6,0,{r:.2});cr.print(P.miCrate(),46,17,0,17,19.3);
   const ar=keep(H.at());R.arc=ar.group;R.arcM=[0,1].map(()=>{const o=ar.add(new T.BufferGeometry(),['paint',{color:'#12406b'}],0,0,0);o.userData.keep=true;return o})}
  /* blocks under the load, the landing spot, the hose */
  {const b=keep(k.at(SKID,0,GZ));R.blocks=b.group;for(const x of [-26,26])b.box(PINE,7,7.6,44,x,3.8,0,{r:.3});
   const p=keep(part('miPath'),'skid');R.path=p.group;const gn=['paint',{color:'#1b8a50',rough:.8}];const px=GX+92;for(const s of [-1,1]){p.box(gn,100,.4,4,px,.2,GZ+s*30,{r:.02});p.box(gn,4,.4,60,px+s*48,.2,GZ,{r:.02})}p.box(['paint',{color:'#2f9c62',rough:.8}],92,.24,56,px,.12,GZ,{r:.02});p.print(P.miLand(),42,24.2,px,.6,GZ+1,[-PI/2,0,0]);for(let i=0;i<4;i++)p.plate(['paint',{color:'#f2f3ee',rough:.8}],[[-6,-9],[2,-9],[9,0],[2,9],[-6,9],[1,0]],.3,GX-24+i*18,.2,GZ+34,{rot:[-PI/2,0,0],bevel:.02});
   for(const x of [px-26,px+26])p.box(PINE,7,3.4,44,x,1.7,GZ,{r:.3});
   const h=keep(part('miDrain'),'skid');R.hose=h.group;h.tube(['rubber',{color:'#2b7a4b'}],[[SKID+21,BY+11,GZ+11],[SKID+22,BY+8,GZ+17],[SKID+34,3,GZ+24],[SKID+42,1.2,GZ+32],[SKID+40,1.2,GZ+42],[SKID+30,1.4,GZ+46]],.9,{soft:true,steps:40,seg:8});h.box(DARK,16,.5,16,SKID+24,.2,GZ+46,{r:.1});for(let i=0;i<5;i++)h.box(STEEL,14,.4,1,SKID+24,.6,GZ+40+i*3,{r:.05})}

  /* the building: two decks */
  {const q=part('miBldg'),X0=420,X1=780,X2=1060,Z0=-440,Z1=-80,H0=640,H1=730,Q0=-400,Q1=-310;
   const slab=(a,b,c,d,y)=>q.box(CON,b-a,8,d-c,(a+b)/2,y-4,(c+d)/2,{r:.2});slab(X0,H0,Z0,Z1,D2);slab(H1,X1,Z0,Z1,D2);slab(H0,H1,Z0,Q0,D2);slab(H0,H1,Q1,Z1,D2);slab(X1,X2,Z0,Z1,D2);slab(X1,X2,Z0,Z1,D3);
   for(const z of [-88,-260,-432]){for(const x of [428,772])q.box(CON,14,x>700?D3-5:D2-5,14,x,(x>700?D3-8:D2-8)/2-1,z,{r:.3});q.box(CON,14,D3-5,14,X2-8,(D3-8)/2-1,z,{r:.3})}
   const bl=['block',{color:'#a9aca9'}];q.box(bl,7.6,104,Z1-Z0,X0+4,D2+52,(Z0+Z1)/2,{r:.1});q.box(bl,X1-X0-14,104,7.6,(X0+X1)/2-4,D2+52,Z0+4,{r:.1});q.box(bl,X2-X1-28,136,7.6,(X1+X2)/2,D2+68,Z0+4,{r:.1});for(const y of [D2+103])q.box(CON,8.6,3,Z1-Z0,X0+4,y,(Z0+Z1)/2,{r:.2});
   /* mortar lines */
   {const m=['concrete',{color:'#7f8380'}];for(let y=D2+16;y<D2+104;y+=16){q.box(m,X1-X0-16,.5,.3,(X0+X1)/2-4,y,Z0+8,{r:.01});q.box(m,.3,.5,Z1-Z0,X0+8,y,(Z0+Z1)/2,{r:.01})}for(let x=X0+40;x<X1-10;x+=32)q.box(m,.5,100,.3,x,D2+50,Z0+8,{r:.01})}
   const r=part('miRail');rail(r,cut3(434,X1,4).map(x=>[x,Z1-4]),D2);rail(r,cut3(X1,X2-3,3).map(x=>[x,Z1-4]),D2);rail(r,cut3(X1+4,X2-3,3).map(x=>[x,Z1-4]),D3);rail(r,cut3(Z1-4,Z0+4,3).map(z=>[X2-3,z]),D3);rail(r,cut3(Z1-4,Z0+4,3).map(z=>[X1+4,z]),D3);rail(r,cut3(Z1-4,Z0+4,3).map(z=>[X2-3,z]),D2);
   const h=part('miHoistway');rail(h,[[H0-3,Q1+3],[H1+3,Q1+3],[H1+3,Q0-3],[H0-3,Q0-3],[H0-3,Q1+3]],D2);for(const x of [H0+22,H1-22])h.box(ORANGE,4,360,4,x,177,Q0+18,{r:.3});for(let y=20;y<350;y+=34)h.box(ORANGE,48,2,2,(H0+H1)/2,y,Q0+18,{r:.2});h.box(DARK,84,4,70,(H0+H1)/2,2,(Q0+Q1)/2+4,{r:.4});
   const s=part('miFloor',560,D2+66,Z0+9.4);s.box(DARK,82,51,1,0,0,-.6,{r:.3});s.print(P.miFloor(),80,49.8,0,0,.1);
   /* what is stored on the lower deck */
   const d=keep(k.at(0,D2,0),'dry');for(const [n,x,z] of [['sheets',500,-250],['rest',500,-338]]){const e=keep(d.part('miDry',x,0,z));for(const u of [-40,-13,13,40])e.box(PINE,3.6,3.4,46,u,1.7,0,{r:.2});const many=e.many(['drywall',{color:'#c9b795'}],form.box(96,.46,48,.03,1),Array.from({length:70},(_,i)=>[(i%5-2)*.14,3.7+i*.5,(i%3-1)*.16]));many.userData.keep=true;R[n]=[e.group,many]}
   const lb=keep(d.part('miSheet',500,0,-225.4));R.label=lb.group;lb.box(['paper',{color:'#fbfaf4'}],25,9.2,.1,0,0,0,{r:.01});lb.print(P.miSheet(),24.4,8.8,0,0,.12);
   /* the three ways down */
   const o=part('miOver',834,D3,Z1);o.print(P.miLetter('A'),30,30,0,24,1.4);const c=part('miChute',920,0,Z1+22);for(let y=66;y<D3-10;y+=31)c.lathe(YEL,[[13.6,31,.3],[14.4,30,.3],[12,0,.3],[11.2,0,.3],[13.6,30]],0,y,0,{seg:26});for(const s of [-1,1])for(let y=94;y<D3;y+=31)c.box(DARK,2,3,2,s*14.4,y,0,{r:.3});c.tube(YEL,[[0,D3-6,0],[0,D3+22,-4],[0,D3+44,-14]],14.6,{seg:22,bend:10,caps:false});c.box(YEL,36,4,6,0,D3+45,-15,{r:.6});c.box(DARK,42,4,4,0,D3+38,-22,{r:.4});c.print(P.miLetter('B'),30,30,0,D3+18,14.8);
   {const t=part('miTrough'),a=[Z1+2,D3+6],b=[Z1+58,72],l=Math.hypot(b[0]-a[0],b[1]-a[1]),f=Math.atan2(b[0]-a[0],a[1]-b[1]),w=t.at(1012,(a[1]+b[1])/2,(a[0]+b[0])/2,[-f,0,0]);w.box(PINE,30,l,1.4,0,0,0,{r:.2});for(const s of [-1,1])w.box(PINE,1.4,l,9,s*14.6,0,4,{r:.2});for(const y of [-.3,.05,.4])w.box(PINE,34,4,3,0,l*y,-2,{r:.2});t.print(P.miLetter('C'),30,30,1012,D3+24,Z1+3.4)}
   const bin=part('miBinBig');const gn=['paint',{color:'#3f6a45'}];bin.box(gn,210,3,92,966,2,Z1+48,{r:.4});for(const z of [Z1+3,Z1+93])bin.box(gn,210,58,3,966,30,z,{r:.4});for(const x of [861,1071])bin.box(gn,3,58,92,x,30,Z1+48,{r:.4});for(let x=884;x<1070;x+=27)bin.box(gn,4,52,4,x,30,Z1+96,{r:.4});bin.box(gn,216,4,5,966,58,Z1+94,{r:.5});const rr=rng(6);for(let i=0;i<26;i++)bin.box(i%3?PINE:CON,10+rr()*22,2.4,4+rr()*4,880+rr()*170,22+rr()*14,Z1+14+rr()*66,{r:.2,rot:[(rr()-.5)*.8,rr()*3,(rr()-.5)*.8]});
   const gt=part('miGate'),or=['paint',{color:'#ee6a1f'}],wt=['paint',{color:'#eceae2'}];const run=(x0,z0,x1,z1)=>{const l=Math.hypot(x1-x0,z1-z0),t=-Math.atan2(z1-z0,x1-x0),q=gt.at((x0+x1)/2,0,(z0+z1)/2,[0,t,0]);for(const [y,h] of [[42,8],[26,8],[10,6]])for(let i=0;i<Math.round(l/20);i++)q.box(i%2?wt:or,l/Math.round(l/20)-.1,h,1.4,-l/2+(i+.5)*l/Math.round(l/20),y,0,{r:.05});for(const u of [-1,0,1]){q.box(PINE,3,48,3,u*(l/2-2),23,-1.8,{r:.2});q.box(PINE,3,3,22,u*(l/2-2),1.4,-1.8,{r:.2})}};run(778,Z1+182,1150,Z1+182);run(778,Z1+4,778,Z1+180);run(1150,Z1+4,1150,Z1+180);gt.print(P.miDanger(),52,30,900,30,Z1+184);
   const sc=part('miScrap',850,D3,-170);for(let i=0;i<16;i++)sc.box(i%3?PINE:CON,14+rr()*24,2.6,4+rr()*4,(rr()-.5)*34,1.6+Math.floor(i/4)*2.8,(rr()-.5)*30,{r:.2,rot:[(rr()-.5)*.14,rr()*3,(rr()-.5)*.14]});
   R.bits=[0,1,2,3,4,5].map(i=>{const e=keep(k.at());e.box(i%2?PINE:CON,13,2.4,5,0,0,0,{r:.2});return e.group})}
 });
 const S=g.userData;S.refs=R;

 /* people */
 const you=figure('miYou',{color:'#3d5a73',poses:['stand','table'],full:1,fine:.6,hat:'#ffffff'}),mate=figure('miMate',{color:'#6b4a3a',pants:'#4a4336',skin:'#7d4e33',hair:'#17110d',cut:'bun',poses:['stand','chin'],hat:'#f2c230',fine:.5}),third=figure('miThird',{color:'#5a5f66',skin:'#e0b08c',hair:'#6a4a2a',cut:'tail',poses:['stand','table'],hat:'#2b6cb0',fine:.45});
 for(const f of [you,mate,third])g.add(f.man);
 {const c=Rig.gear(kit=>{const k=lite(kit);for(const s of [-1,1]){k.tube(['paint',{color:'#c8322a'}],[[s*6,45,13],[s*3.4,40,20],[s*.7,35,29]],.7,{soft:true,seg:8});k.tube(DARK,[[s*7,46.4,10.6],[s*6,45,13]],1.1,{seg:8})}k.box(DARK,3,3.4,3,0,34.4,30,{r:.5});for(const s of [-1,1])k.box(STEEL,.7,2,5,s*.7,33.4,33,{r:.2,rot:[.2,0,0]})});c.name='miCutter';c.userData.part='miCutter';c.userData.keep=true;you.man.add(c);R.cutter=c}

 /* red floor where nothing may be stored */
 const zone=new T.Group();zone.name='miZone';zone.userData.part='miZone';zone.userData.keep=true;{const m=new T.MeshBasicMaterial({color:'#d3180c',transparent:true,opacity:.46,depthWrite:false}),sh=(x0,x1,z0,z1,h)=>{const s=new T.Shape([[x0,z0],[x1,z0],[x1,z1],[x0,z1]].map(([x,z])=>new T.Vector2(F(x),-F(z))));if(h)s.holes.push(new T.Path([[h[0],h[2]],[h[0],h[3]],[h[1],h[3]],[h[1],h[2]]].map(([x,z])=>new T.Vector2(F(x),-F(z)))));return s},q=new T.Mesh(new T.ShapeGeometry([sh(434,778,-200,-86),sh(568,778,-431,-238,[640,730,-400,-310])]).rotateX(-PI/2),m);q.position.y=F(D2+.6);q.renderOrder=3;zone.add(q)}g.add(zone);

 /* what a student carries */
 const tool=(name,f)=>{const o=Rig.gear(kit=>f(lite(kit)));o.name=name;o.userData.part=name;o.userData.keep=true;g.add(o);return o};
 S.box=tool('miBox',k=>{pallet(k);cartons(k,3,2,4,8,['paper',{color:'#c79b63'}]);k.print(P.miTile(),18,11,0,22,19.4)});
 S.gaugeTool=tool('miGauge',k=>{const m=['aluminum'];k.plate(['paint',{color:'#f2c230'}],[[-3.6,0,.4],[-.21,0,.05],[-.21,1.8,.2],[.21,1.8,.2],[.21,0,.05],[3.6,0,.4],[3.6,4.4,.6],[-3.6,4.4,.6]],.3,0,0,0,{rot:[-PI/2,0,0],bevel:.05});k.print(P.miMin(),6,2.1,0,.2,-3.1,[-PI/2,0,0]);k.print(P.miMin(),6,2.1,0,-.2,-3.1,[PI/2,0,PI])});

 const ALL=['glasses','hat','vest','gloves'],now=S.now={show:[],clear:0,patch:0,fence:0,old:OLD,sheets:60,rest:0,box4:0,zones:0,water:1,legs:0,hx:0,up:0,gx:0,angle:30,junk:0,gauge:0,red:0,wedge:0,cut:0,spots:0,drop:0,you:null,mate:null,third:null,pose:'stand',matePose:'stand',thirdPose:'stand',wear:ALL,pull:0};
 const v3=(...a)=>V(...a);
 const strap=u=>{const b=R.band,x=0;if(u<.02){const p=[...b.path.map(([y,z])=>v3(x,y,z)),...b.path.slice(1,-1).reverse().map(([y,z])=>v3(x,y,-z)),v3(x,b.path[0][0],0)];setTube(R.straps[0],p,.26,{bend:.7});R.straps[1].visible=false;return}
  R.straps[1].visible=true;const a=ease2(u);for(const s of [1,-1]){const base=[v3(x,13.8,0),v3(x,13.8,s*10.4)],len=26,p=[...base];let y=13.8,z=s*10.4,f=mix(1.35,.1,a);for(let i=0;i<9;i++){f+=mix(.02,i<5?.24:-.1,a);const st=len/9;z+=s*Math.cos(f)*st*mix(.5,1,a);y+=Math.sin(f)*st*mix(1,.8,a);p.push(v3(x+i*.05*a,Math.max(.6,y-a*i*1.1),z))}setTube(R.straps[s>0?0:1],p,.26,{soft:true,steps:26})}};
 const ease2=t=>1-(1-t)*(1-t);
 const lift=()=>{const has=n=>now.show.includes(n),skid=has('skid'),crate=has('crate');let hx=0,hy,x,rot=0;
  if(crate){const a=now.angle*PI/180,rise=34*Math.tan(a);x=GX;hy=BY+4+35+rise;R.crate.position.set(0,BY+4-hy,0);const pull=now.pull||2;R.leg.forEach((m,i)=>{m.visible=i<2;if(i<2){setTube(m,[v3(0,-2.4,0),v3((i?1:-1)*34,-rise,0)],.62,{seg:8});m.material=R.legM[pull]}});
   const pts=[];for(let i=0;i<=12;i++){const f=a*i/12;pts.push(v3(34-Math.cos(f)*17,-rise+Math.sin(f)*17,1.4))}setTube(R.arcM[0],pts,.5,{soft:true,steps:16});setTube(R.arcM[1],[v3(34,-rise,1.4),v3(10,-rise,1.4)],.34)}
  else{hx=now.legs?now.hx:0;x=SKID+now.gx+(now.legs?hx:0);hy=BY+HANG+now.up;const cg=-14;rot=now.legs&&now.up>.5?Math.atan2(hx-cg,HANG-14)*clamp(now.up/6,0,1):0;R.leg.forEach((m,i)=>{m.visible=!!now.legs;m.material=R.legM[0];if(now.legs)setTube(m,[v3(0,-2.4,0),v3((i&1?1:-1)*34-hx,8-HANG,(i&2?1:-1)*16)],.5,{seg:7})})}
  R.arc.visible=crate;R.crate.visible=crate;R.skid.visible=skid;R.legs.visible=crate||skid&&!!now.legs;R.hook.position.set(x,hy,GZ);R.hook.rotation.z=rot;
  if(!now.legs&&skid){/* the load stands on its blocks and the hook waits above it */R.hook.position.y=BY+HANG+14;R.skid.position.set(SKID-x,-HANG-14,0)}else R.skid.position.set(-hx,-HANG,0);
  if(!skid&&!crate)R.hook.position.set(GX,150,GZ);const X=R.hook.position.x,Y=R.hook.position.y;R.trolley.position.x=X;R.fall.scale.y=Math.max(1,182-(Y+15));R.legTag.visible=skid&&!!now.legs;R.legTag.position.set(8,-16,2);R.legTag.rotation.y=.2;
  const h=now.you&&now.pose==='table'&&(skid||crate),p=h?[now.you[0]+Math.sin(now.you[2])*15.5,47,now.you[1]+Math.cos(now.you[2])*15.5]:[X-54,66,GZ+30];R.ctl.position.set(...p);R.cord.visible=true;setTube(R.cord,[v3(X-14,186,GZ+4),v3(mix(X-14,p[0],.4),150,mix(GZ+4,p[2],.5)),v3(p[0],100,p[2]),v3(p[0],p[1]+5,p[2])],.5,{soft:true,steps:28});
  R.blocks.visible=skid||crate;R.blocks.position.x=crate?GX:SKID};
 const junkAt=[920,-170];
 S.set=(v={})=>{Object.assign(now,v);const has=n=>now.show.includes(n);for(const n in R.show)for(const o of R.show[n])o.visible=has(n);
  if(has('aisle')){R.wrap.visible=R.pal.visible=!now.clear}R.hole.visible=!now.patch;R.patch.visible=!!now.patch;R.cones.visible=!!now.clear&&!now.patch;
  if(has('bags')){R.fence.visible=!!now.fence;const n=Math.round(now.old);R.bags.visible=n>0;R.old.forEach((o,i)=>o.visible=i<n);for(const [o,i] of R.fresh)o.visible=i<0?n<OLD:i<OLD-n}
  for(const n of ['sheets','rest']){const c=Math.round(now[n]);R[n][0].visible=has('dry')&&c>0;R[n][1].count=c}R.label.visible=has('dry');R.label.position.y=clamp(3.5+now.sheets*.25,8,40);
  S.box.visible=!!now.box4;S.gaugeTool.visible=!!now.gauge;zone.visible=!!now.zones;R.level.scale.y=Math.max(.02,now.water*27);R.redTag.visible=!!now.red;
  R.ropes.miRopeB.visible=R.ropes.miRopeC.visible=!now.junk;R.junk.visible=!!now.junk;R.wedge.visible=!!now.wedge;if(has('pipe'))strap(now.cut);for(const n in R.spot)R.spot[n].visible=!!now.spots;
  R.path.visible=has('skid')&&!!now.legs;R.hose.visible=has('skid')&&!now.legs;lift();
  R.bits.forEach((b,i)=>{const u=now.drop*1.9-i*.18;b.visible=now.drop>.001&&u>0&&u<1;if(!b.visible)return;if(u<.45){const t=u/.45;b.position.set(920+(i%3-1)*5,D3+52+Math.sin(t*PI)*16-t*12,mix(-150,Z(t),t))}else if(u<.72)b.visible=false;else{const t=(u-.72)/.28;b.position.set(920+(i%3-1)*6*t,mix(64,34,t),-58+t*8)}b.rotation.set(u*4+i,i*1.3,u*3)});
  you.at(now.you);you.dress(now.pose,now.wear);R.cutter.visible=now.pose==='table'&&has('pipe');mate.at(now.mate);mate.dress(now.matePose,ALL);third.at(now.third);third.dress(now.thirdPose,ALL);return S};
 const Z=()=>-96;
 S.tick=()=>false;S.set();return g};

/* ---------- the shed and the yard ---------- */
const canvas=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return[c,c.getContext('2d')]};
/** Low hills and a town far off, on a clear morning. It covers half the way around and is mirrored for the rest. */
const skyline=()=>{const W=2048,H=512,[c,g]=canvas(W,H),r=rng(77),Y=d=>H-(d+6)/40.1*H,ridge=(lo,hi,n,color,seed)=>{const q=rng(seed),a=Array.from({length:6},(_,i)=>[2+i*n,q()*6.28,1/(1+i*.8)]);g.fillStyle=color;g.beginPath();g.moveTo(0,H);for(let x=0;x<=W;x+=3){let v=0,s=0;for(const [f,p,k] of a){v+=k*Math.abs(Math.sin(x/W*PI*f+p));s+=k}g.lineTo(x,Y(lo+(hi-lo)*v/s))}g.lineTo(W,H);g.fill()};
 ridge(1.2,7.4,1.9,'#a9b7c4',15);ridge(.8,5,2.6,'#94a096',19);for(let i=0;i<120;i++){const x=r()*W,h=.8+r()*2.4,w=16+r()*44;g.fillStyle=['#b3b2ac','#a29f98','#c3bfb5','#8d9094'][r()*4|0];g.fillRect(x,Y(h),w,H)}for(let i=0;i<200;i++){const x=r()*W,s=6+r()*12;g.fillStyle=['#566b4b','#647850','#4d6146'][r()*3|0];g.beginPath();g.arc(x,Y(.3+r()*.5),s,0,7);g.fill()}
 {const h=g.createLinearGradient(0,Y(2.2),0,Y(-.3));h.addColorStop(0,'rgba(178,170,152,0)');h.addColorStop(1,'rgba(172,160,138,1)');g.fillStyle=h;g.fillRect(0,Y(2.2),W,H);g.fillStyle='#ac9f8a';g.fillRect(0,Y(-.3),W,H)}
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=T.MirroredRepeatWrapping;t.anisotropy=8;t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;return t};
Rig.places.miShed=()=>{
 const L=lampSet(),root=new T.Group(),Pl={L,pieces:[],group:root,night:.5,look:{...Rig.LOOKS.desert,sky:'#5b97c4',haze:'#c6d2d6',under:'#8f8672',skyline:skyline()}};root.scale.setScalar(1/12);
 L.uHub.value.set(F(150),F(950),F(-100));L.uPool.value.set(60,160,.8);L.uDeep.value.set(110,520);L.uHaze.value.set('#aea591');
 const lamp=(i,x,y,z,color,k,fade)=>{L.uLp.value[i].set(F(x),F(y),F(z),fade);const c=new T.Color(color).multiplyScalar(k);L.uLc.value[i].set(c.r,c.g,c.b)};lamp(0,-600,240,-100,'#fff1d8',.9,.02);lamp(1,-330,240,-120,'#fff1d8',.9,.02);lamp(2,-60,240,-120,'#fff1d8',.9,.02);lamp(3,200,240,-120,'#fff1d8',.9,.02);
 const piece=(name,box,...m)=>{const q=new T.Group();q.name=name;for(const x of m)q.add(x);root.add(q);Pl.pieces.push({name,g:q,box,k:0,want:0})},mat=()=>pileMat(L),dirt={is:'soil',bev:0},con={is:'concrete',bev:.12},foot=(x,y)=>.74+.26*clamp(y/30,0,1);
 const X0=-760,X1=300,ZB=-306,ZF=150,H=262;
 {const S=pile(11),r=S.r;for(let x=X0;x<X1;x+=106)for(let z=ZB;z<ZF;z+=114)S.box(x+.15,x+105.85,-8,0,z+.15,z+113.85,'#7b827f',{...con,vary:.04});
  S.box(X1,2200,-12,-3,-1600,1600,'#9b8463',dirt);S.box(-2200,X0,-12,-3,-1600,1600,'#9b8463',dirt);S.box(X0,X1,-12,-3,ZF,1600,'#8b8272',{is:'soil',bev:0,mottle:.35});S.box(X0,X1,-12,-3,-1600,ZB,'#9b8463',dirt);S.box(-6000,6000,-20,-12,-6000,6000,'#a7966f',dirt);
  for(let i=0;i<120;i++){const x=320+r()*900,z=-60+r()*600,s=1+r()*2.2;S.box(x,x+s*1.6,-3,-3+s*.7,z,z+s,'#94836a',{is:'concrete',bev:.4,vary:.12})}piece('ground',null,S.mesh(mat))}
 /* back wall, side walls: painted steel over a block foot */
 {const S=pile(5);S.box(X0,X1,0,40,ZB-8,ZB,'#8b918f',{is:'paint',bev:0,shade:foot});S.box(X0,X1,40,42,ZB-8,ZB+.6,'#5d686d',{is:'coat',bev:.2});S.box(X0,X1,42,H,ZB-8,ZB-1,'#b9c1bd',{is:'coat',bev:0});for(let x=X0+6;x<X1;x+=12)S.box(x,x+3,42,H,ZB-1,ZB,'#c3cbc7',{is:'coat',bev:.2});
  for(let x=X0+2;x<=X1;x+=176)S.box(x-4,x+4,0,H,ZB,ZB+7,'#7d898e',{is:'coat',bev:.4});
  for(const x of [-672,-496,-320,-144,32,208]){S.box(x-50,x+50,176,226,ZB-.6,ZB+1.4,'#5b676d',{is:'coat',bev:.3});S.quad([x-46,180,ZB+1.6],[x+46,180,ZB+1.6],[x+46,222,ZB+1.6],[x-46,222,ZB+1.6],'#d3e4ee',{is:'glow',glow:.9});for(const u of [-15,15])S.box(x+u-1,x+u+1,180,222,ZB+1.4,ZB+2.4,'#5b676d',{is:'coat',bev:.1})}
  /* door, extinguisher */
  S.box(20,68,0,88,ZB,ZB+2,'#3f4c53',{is:'coat',bev:.2});S.box(24,64,1,84,ZB+1,ZB+3,'#7b8d96',{is:'coat',bev:.3});S.box(28,60,38,41,ZB+3,ZB+5.4,'#c3c9cc',{is:'metal',bev:.3});S.rod(86,44,ZB+5,3.2,17,'y','#b52a20',{is:'coat',seg:18,bevel:1.2});S.rod(86,54,ZB+5,1,3,'y','#1d2023',{seg:9});
  /* coils of duct metal in a cradle, along the back */
  for(const x of [-442,-404]){S.box(x-16,x+16,0,5,ZB+20,ZB+24,'#8a6a42',{is:'wood',bev:.2});S.box(x-16,x+16,0,5,ZB+46,ZB+50,'#8a6a42',{is:'wood',bev:.2});S.rod(x,22,ZB+35,20,24,'x','#aeb7bb',{is:'metal',seg:36,bevel:.5});S.rod(x,22,ZB+35,8,24.6,'x','#3a4247',{is:'plastic',seg:22})}
  /* shelves with small parts on the right */
  const r=S.r;for(const x of [150,214])for(const b of [2,19])S.box(x,x+2,0,82,ZB+b,ZB+b+2,'#4f5d65',{is:'coat',bev:.1});for(let y=8;y<82;y+=24){S.box(150,216,y,y+1.6,ZB+1,ZB+22,'#66757d',{is:'coat',bev:.1});for(let x=154;x<206;x+=13)S.box(x,x+11,y+1.6,y+9+r()*7,ZB+4,ZB+19,['#33586e','#8c3a30','#58636a','#7a6a3c'][(r()*4)|0],{is:'plastic',bev:.5})}
  piece('back',null,S.mesh(mat));const m=new T.Mesh(new T.PlaneGeometry(30,8.6),P.miExit());m.position.set(44,97,ZB+2.4);root.add(m)}
 for(const [n,x,s] of [['left',X0,-1],['right',X1,1]]){const S=pile(7);S.box(x,x+s*8,-3,40,ZB-8,s>0?-150:ZF,'#8b918f',{is:'paint',bev:0,shade:foot});S.box(x+s,x+s*8,40,H,ZB-8,s>0?-150:ZF,'#b9c1bd',{is:'coat',bev:0});for(let z=ZB+4;z<(s>0?-154:ZF);z+=12)S.box(x,x+s,42,H,z,z+3,'#c3cbc7',{is:'coat',bev:.1});piece(n,[Math.min(x,x+s*8),Math.max(x,x+s*8),0,H,ZB,s>0?-150:ZF],S.mesh(mat))}
 {const S=pile(9);S.box(X0-10,X1+10,H,H+6,ZB-12,ZF+16,'#8d989c',{is:'coat',bev:.3});for(let x=X0+40;x<X1;x+=132)S.box(x-3,x+3,H-14,H,ZB,ZF,'#6d787d',{is:'coat',bev:.3});S.box(X0,X1,H-20,H,ZF-4,ZF+4,'#6d787d',{is:'coat',bev:.4});for(const x of [-600,-330,-60,200])S.box(x-30,x+30,H-17,H-14.4,-124,-112,'#fff6e2',{is:'glow',glow:1,bev:.2});piece('roof',[X0-10,X1+10,H-20,H+6,ZB-12,ZF+16],S.mesh(mat))}
 {const S=pile(9);for(const x of [X0+4,X1-4])S.box(x-5,x+5,0,H,ZF-5,ZF+5,'#7d898e',{is:'coat',bev:.4});piece('posts',[X0,X1,0,H,ZF-5,ZF+5],S.mesh(mat))}
 /* the yard: fence, office, a truckload of lumber, trees and neighbors */
 {const S=pile(5),cl={is:'paper',bev:0,grain:[2,.3,2]};for(let x=310;x<1700;x+=110){S.rod(x,42,-640,1.4,90,'y','#9aa3a7',{is:'metal',seg:9});S.box(x+2,x+108,2,78,-640.6,-639.4,'#3f7a5c',{...cl,vary:.05})}for(let z=-640;z<900;z+=110){S.rod(1500,42,z,1.4,90,'y','#9aa3a7',{is:'metal',seg:9});S.box(1499.4,1500.6,2,78,z+2,z+108,'#3f7a5c',{...cl,vary:.05})}
  S.box(1170,1420,18,112,-600,-510,'#dcd9cc',{is:'coat',bev:.8});S.box(1166,1424,112,117,-604,-506,'#8d979b',{is:'coat',bev:.5});for(const x of [1190,1330])S.box(x,x+50,56,88,-510,-508.6,'#26333c',{is:'plastic',rough:.2,bev:.1});S.box(1262,1298,20,94,-510,-508,'#6d7f88',{is:'coat',bev:.3});S.box(1256,1304,-3,16,-508,-478,'#a27a4b',{is:'wood',bev:.2});for(const x of [1180,1400])S.box(x,x+10,-3,18,-590,-520,'#5a5f62',con);
  for(let t=0;t<5;t++)for(let i=0;i<5;i++)S.box(1200+i*9,1208.6+i*9,3+t*4,6.6+t*4,-420,-280,['#cfa566','#c59a5a','#dab27a'][(t+i)%3],{is:'woodZ',bev:.2});for(const z of [-404,-350,-296])S.box(1198,1246,-3,3,z,z+4,'#a87d48',{is:'wood',bev:.2});piece('yard',null,S.mesh(mat))}
 {const B=pile(17),shop=(x0,x1,z0,z1,h,c)=>{B.box(x0,x1,-6,h,z0,z1,c,{is:'paint',bev:.5});B.box(x0-4,x1+4,h,h+6,z0-4,z1+4,'#d5d3cb',{is:'coat',bev:.4});for(let y=44;y<h-40;y+=100)for(let x=x0+26;x<x1-60;x+=92)B.box(x,x+54,y,y+50,z1-.4,z1+1,'#26333c',{is:'plastic',rough:.2,bev:.1})};
  shop(340,980,-1700,-1200,300,'#b0705a');shop(1080,1700,-1800,-1300,230,'#c2ac88');shop(1900,2400,-1500,-700,260,'#97a3a5');shop(-700,200,-1700,-1250,240,'#b9a48b');piece('neighbors',null,B.mesh(mat));
  const Q=pile(23),r=Q.r;for(const [x,z,h] of [[420,-860,220],[760,-920,190],[1180,-800,230],[1640,-420,200],[1660,120,210],[1620,-860,190]]){Q.rod(x,h*.3,z,3.6,h*.6,'y','#6b5642',{is:'wood',seg:9,r2:2.4});for(let i=0;i<8;i++){const a=r()*6.28,q=r()*32,s=28+r()*22;Q.add(new T.IcosahedronGeometry(s,2),['#56713f','#617c47','#4b6538'][i%3],{is:'fluff',bump:.6,vary:.1},x+Math.cos(a)*q,h*.72+(r()-.4)*48,z+Math.sin(a)*q)}}piece('trees',null,Q.mesh(mat))}
 return Pl};
})();
