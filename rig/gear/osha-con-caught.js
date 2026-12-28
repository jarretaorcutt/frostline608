/* Rig gear: a building site with a trench, a digger, a dump truck, a mixer and a block wall. For course/play/con-caught.js. Inches in, feet out.
   const g=Rig.Gear.caughtSite(), S=g.userData, P=Rig.place(rig,'caughtSite');  S.ground(P) pours the soil, once the place is there.
   Ground is y 0. The work strip is x -300..300 and z -480..0. The ground in front of it is the place's piece 'front': hide it when S.cut() is true and you look at the trench in section.
   S.set({...})   leave out what does not change
     scene    'scale' a beam scale  'trench'  'four' trenches side by side  'long' a trench along x  'swing' the digger  'truck'  'mixer'  'wall'
     dirt     cubic feet in the box on the scale
     d,w,r,L  the trench: depth, width at the bottom, how far each side is cut back, length, all in inches
     box      1 the trench box is in      rod  1 the depth marks and the arrow      ladder  1 a ladder at the back of the box
     heap     null, or feet from the edge to the dirt pile, 0..1 heapK is how big it is      tape  1 a ruler from the edge to the pile      flag  [x,y,z] in feet
     signs    1 crack, bulge, fallen soil and water      rain  1 water in the bottom      crack  1 the crack alone      keep  1 the KEEP OUT barrier
     meter    feet the gas meter hangs below the edge, null: none      blow  1 the blower      air  0..1 how well the trench is aired out
     lad      feet from the left end to the ladder in the long trench
     swing    where the digger points, in radians      bar  [x,y,z] in feet, the loose barricade      ring  1 barricades all around
     up       degrees the dump body is raised      prop  0..1 the body prop      key  1 the key is out
     run      1 the mixer turns      guard  0..1 the belt guard goes on      off  1 the tag on its switch
     zone     feet from the wall to the line      brace  1 the braces      fall  0..1 a shadow of the wall goes down to the ground
     dana,mate  [x,z,turn] in inches and radians, or null
   Rig.places.caughtSite   the site around it */
(function(){
'use strict';
const T=THREE,Rig=window.Rig,PI=Math.PI,{form,V,pile,rng,clamp,mix}=Rig,G=Rig.Gear||(Rig.Gear={}),P=Rig.prints||(Rig.prints={}),{lampSet,pileMat}=Rig._place;
const PIN=58,X0=-300,X1=300,ZB=-480,BOT=-150,DIG=[-70,-190],WALLX=56,BW=-292,HINGE=[150,44,-200],DIRT='#937a58',BAND=[[0,-7,'#6a5138'],[-7,-50,'#9a744c'],[-50,BOT,'#835e3d']];

/* ---------- prints ---------- */
const font=(g,px,w=800)=>{g.font=`${w} ${px}px Inter,Arial,sans-serif`};
const page=(w,h,draw,bg='#f4f2ea',o={roughness:.7})=>Rig.print(w,h,(g,W,H)=>{g.fillStyle=bg;g.fillRect(0,0,W,H);g.textBaseline='middle';g.textAlign='center';draw(g,W,H);g.textAlign='left';g.textBaseline='alphabetic'},o);
const board=(top,bg,fg,list,W=900,H=640)=>page(W,H,(g,w,h)=>{g.fillStyle=bg;g.fillRect(0,0,w,h*.3);g.fillStyle=fg;font(g,h*.21,900);g.fillText(top,w/2,h*.16);g.fillStyle='#14181b';list.forEach((t,i)=>{let s=h*.6/list.length*.82;do{font(g,s,900);s-=3}while(g.measureText(t).width>w-50);g.fillText(t,w/2,h*.36+(i+.5)*h*.6/list.length)})});
P.ctRod=()=>page(240,1920,(g,w)=>{for(let f=0;f<10;f++){g.fillStyle=f%2?'#f6f3e8':'#f0bd22';g.fillRect(0,f*192,w,192);g.fillStyle='#14181b';g.fillRect(0,f*192+184,w,8);font(g,140,900);g.fillText(f+1,w/2,f*192+100)}});
P.ctKeep=()=>board('DANGER','#cf2318','#fff',['KEEP OUT','of the trench']);
P.ctZone=()=>board('KEEP OUT','#cf2318','#fff',['LIMITED','ACCESS ZONE','Wall crew only']);
P.ctYard=()=>page(420,420,(g,w)=>{g.fillStyle='#14181b';font(g,190,900);g.fillText('1',w/2,130);font(g,56,900);g.fillText('CUBIC YARD',w/2,262);font(g,50,700);g.fillText('3 x 3 x 3 feet',w/2,340)});
P.ctMeter=()=>page(300,300,(g,w)=>{g.fillStyle='#1c2a22';g.fillRect(30,40,240,140);g.fillStyle='#9ef0b2';font(g,100,900);g.fillText('O2',w/2,116);g.fillStyle='#14181b';font(g,44,900);g.fillText('GAS METER',w/2,232)},'#e8b21d');
P.ctTape=()=>page(960,120,(g,w,h)=>{for(let i=0;i<=48;i++){g.fillStyle='#14181b';g.fillRect(i*20-1,0,i%12?2:6,i%12?30:h)}for(let i=1;i<=4;i++){font(g,76,900);g.fillStyle='#b3261c';g.fillText(i,i*240-50,76)}},'#f3c63a');
P.ctTag=()=>page(420,640,(g,w)=>{g.fillStyle='#cf2318';g.fillRect(0,40,w,150);g.fillStyle='#fff';font(g,84,900);g.fillText('DANGER',w/2,118);g.fillStyle='#14181b';font(g,92,900);g.fillText('DO NOT',w/2,300);g.fillText('START',w/2,410);font(g,46,700);g.fillText('Guard is off',w/2,550)});
P.ctClip=()=>page(300,400,(g,w)=>{g.fillStyle='#17303f';g.fillRect(0,0,w,70);g.fillStyle='#fff';font(g,38,900);g.fillText('TRENCH CHECK',w/2,37);for(let i=0;i<5;i++){g.strokeStyle='#14181b';g.lineWidth=5;g.strokeRect(24,100+i*56,34,34);g.fillStyle='#6b757a';g.fillRect(76,110+i*56,190,12)}});
P.ctSite=()=>board('BUILDING SITE','#f0b23c','#14181b',['HARD HAT, GLASSES','AND VEST'],1000,560);
P.ctSpot=t=>page(200,200,g=>{g.fillStyle='#fff';font(g,150,900);g.fillText(t,100,108)},'#1f5f9a');

Object.assign(Rig.PARTS,{
 ctScale:['Beam scale','It tips to the heavy side.'],ctCrate:['Box of dirt','3 feet wide and 3 feet deep, front to back.'],ctCar:['Small car','About 3,000 pounds.'],
 ctGround:['Ground','Cut open here, so you can see inside.'],ctRod:['Depth marks','One number for each foot down.'],ctArrow:['Bottom of the trench','This is how deep it is now.'],ctBox:['Trench box','Two steel walls with pipes between them. If the soil comes, the steel takes it.'],ctLadder:['Ladder','The way in and the way out.'],ctPipe:['New drain pipe','The reason for the trench.'],
 ctSloped:['Trench with sloped sides','Cut back on both sides, 9 feet at the top for 6 feet of depth.'],ctShored:['Trench with shores','Aluminum rails and pumps push against both sides.'],ctBoxed:['Trench with a box','Two steel walls with pipes between them.'],ctBare:['Trench with bare sides','Straight up and down, 6 feet deep.'],
 ctSpotA:['Work spot A','2 feet from the left end.'],ctSpotB:['Work spot B','2 feet from the right end.'],ctWay:['The way to the ladder','Green is 25 feet or less.'],
 ctFlag:['Flag','Tells the operator where the pile starts.'],ctHeap:['Dirt pile','What came out of the trench. Also called spoil.'],ctTape:['Ruler','From the edge to the pile.'],
 ctCrack:['Crack along the edge','The ground is starting to pull away.'],ctBulge:['Bulge in the wall','The soil is pushing out.'],ctFallen:['Fallen soil','It came off the wall.'],ctWater:['Water in the bottom','It softens the foot of the walls.'],ctKeep:['Barrier','Nobody goes past it.'],
 ctMeter:['Gas meter','Hangs on a cord, so nobody has to go down with it.'],ctPole:['Pole and cord','Holds the meter over the trench.'],ctBlower:['Blower','Pushes fresh air down to the bottom. It runs on a battery, so it makes no exhaust.'],
 ctDana:['Dana','The competent person for this trench.'],ctMate:['Pipe layer','Waits up here.'],
 ctDigger:['Excavator','It digs in front, and its back end swings around.'],ctTail:['Counterweight','The heavy back end. It swings out past the tracks.'],ctTracks:['Tracks','They stand still while the top turns.'],ctCab:['Cab','The operator sits here and faces the bucket.'],ctBucket:['Bucket','It digs, and it swings too.'],ctFixed:['Concrete wall','It does not give way.'],ctBar:['Barricade','Closes the way in.'],ctRing:['Barricades','All around the part that swings.'],
 ctTruck:['Dump truck','Parked, brake set, body empty.'],ctBed:['Dump body','Thousands of pounds of steel.'],ctRam:['Lift cylinder','Oil pressure pushes the body up.'],ctProp:['Body prop','A steel leg, built onto the frame.'],ctChock:['Wheel chocks','Keep the truck from rolling.'],ctGate:['Tailgate','Swings open at the back.'],ctKey:['Key','Out of the truck, and with the person who works under it.'],
 ctMixer:['Mortar mixer','A drum with paddles that turn.'],ctBelt:['Belt and pulleys','They run from the engine to the drum.'],ctGrate:['Grate over the drum','Mortar falls through. An arm does not.'],ctGuard:['Belt guard','Somebody took it off and left it here.'],ctSwitch:['Stop switch','Shuts the engine off.'],ctTire:['Tire','Rolls the mixer around the site.'],ctBags:['Bags of mortar','Dry and stacked low.'],ctDrum:['Drum','The paddles are inside.'],
 ctWall:['Block wall','Going up to 10 feet. The mortar is still fresh.'],ctScaffold:['Scaffold','The masons work on this side.'],ctLine:['The line','Only the crew that builds the wall goes past it.'],ctBrace:['Wall braces','Hold the wall until the building does.'],ctFall:['Where the wall can land','']});

/* ---------- small tools for building ---------- */
/** A board from corner to corner. */
const B=(k,m,x0,x1,y0,y1,z0,z1,o)=>k.box(m,x1-x0,y1-y0,z1-z0,(x0+x1)/2,(y0+y1)/2,(z0+z1)/2,{r:.12,s:1,...o});
const PINE=['wood',{color:'#cfa46c'}],YEL=['paint',{color:'#e8b21d',rough:.45}],DIGY=['paint',{color:'#dc9a17',rough:.42}],DARK=['paint',{color:'#2f383e'}],RED=['paint',{color:'#b7301f',rough:.45}],BLK=['plastic',{color:'#17191c'}],TIRE=['rubber',{color:'#1f2224'}],STEEL=['paint',{color:'#8b979d',rough:.45}],PANE=['enamel',{color:'#20303a',rough:.12}];
/** Something a finger can hit and the eye cannot see. */
const GHOST=new T.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false});
const CRACK=new T.MeshBasicMaterial({color:'#160e07'}),WATER=new T.MeshStandardMaterial({color:'#54431f',roughness:.16,envMapIntensity:.55});
const tint=(color,opacity)=>new T.MeshBasicMaterial({color,transparent:true,opacity,depthWrite:false,side:T.DoubleSide});
const wheel=(k,R,w,x,y,z,axis='z',c='#c9cfd1')=>{const q=k.at(x,y,z,axis==='z'?[PI/2,0,0]:[0,0,PI/2]);q.lathe(TIRE,[[0,w/2],[R*.62,w/2],[R*.94,w/2,1.4],[R,w/2-1.4,1],[R,1.4-w/2,1],[R*.94,-w/2,1.4],[0,-w/2]],0,0,0,{seg:32});q.lathe(['paint',{color:c,rough:.4}],[[0,w/2+.5],[R*.2,w/2+.5,.4],[R*.3,w/2-.2],[R*.55,w/2+.1,.3],[R*.6,w/2+.3,.2],[R*.6,-w/2-.3],[0,-w/2-.3]],0,0,0,{seg:28})};
const ladder=(k,len,w=17)=>{const c=['paint',{color:'#e2701c',rough:.45}];for(const s of [-1,1]){B(k,c,s*w/2-.65,s*w/2+.65,0,len,-1.5,1.5,{r:.25});B(k,['rubber'],s*w/2-1.3,s*w/2+1.3,-.2,1.2,-2.4,2.4,{r:.3})}for(let y=12;y<len-3;y+=12)k.cyl('aluminum',.7,w,0,y,0,{axis:'x',seg:12})};
/** Striped barricade, 58 inches wide. */
const barricade=(k,W=58,sign)=>{const n=Math.round(W/8);for(const s of [-1,1])for(const t of [-1,1])k.tube(['paint',{color:'#d7dbd8',rough:.5}],[[s*(W/2-6),41,t*1.2],[s*(W/2-6),0,t*11]],.9,{seg:8});for(const [y,h] of [[35,9],[19,8]]){B(k,['paint',{color:'#f3f2ec',rough:.5}],-W/2,W/2,y-h/2,y+h/2,1.6,2.8,{r:.2});for(let i=0;i<n;i++){const x=-W/2+4+i*(W-4)/n;k.plate(['paint',{color:'#e8591c',rough:.5}],[[x-2,-h/2+.3],[x+2,-h/2+.3],[x+5,h/2-.3],[x+1,h/2-.3]],.2,0,y,2.95,{bevel:0})}}if(sign){k.print(sign,30,21.4,0,52.6,2.9);B(k,['paint',{color:'#d7dbd8'}],-15.6,15.6,41.5,63.7,1.6,2.75,{r:.2})}};


/* ---------- somebody dressed for a site ---------- */
/** Skin peeled off a figure: every triangle in the place asked for, a little fatter. */
const peel=(body,want,grow)=>{const pos=[],nor=[],uv=[];body.updateMatrixWorld(true);const inv=body.children[0].matrixWorld.clone().invert(),a=V(),n=V(),m=new T.Matrix4(),nm=new T.Matrix3();body.traverse(o=>{if(!o.isMesh)return;const g=o.geometry,p=g.attributes.position,q=g.attributes.normal,ix=g.index;m.copy(inv).multiply(o.matrixWorld);nm.getNormalMatrix(m);for(let i=0;i<(ix?ix.count:p.count);i+=3){const t=[0,1,2].map(j=>ix?ix.getX(i+j):i+j),v=t.map(j=>a.fromBufferAttribute(p,j).applyMatrix4(m).toArray());if(!v.every(w=>want(w,o.material)))continue;t.forEach((j,e)=>{n.fromBufferAttribute(q,j).applyMatrix3(nm).normalize();pos.push(v[e][0]+n.x*grow,v[e][1]+n.y*grow,v[e][2]+n.z*grow);nor.push(n.x,n.y,n.z);uv.push(v[e][0]/12,v[e][1]/12)})}});
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(Array.from({length:pos.length/3},(_,i)=>i));return g};
const HAT=(k,color)=>{const m=['gloss',{color,rough:.3}];k.lathe(m,[[0,12.7],[2.4,12.2,1.4],[4.3,10,1.4],[4.75,7.1],[4.55,7.1]],0,0,-.3,{seg:30}).scale.set(1,1,1.16);k.lathe(m,[[4.6,7.35,.05],[5.25,7.15,.1],[5.2,6.95,.05],[4.6,7]],0,0,-.3,{seg:30}).scale.set(1,1,1.16);k.plate(m,[[-3.4,0,.6],[-2.6,2.1,1.2],[2.6,2.1,1.2],[3.4,0,.6]],.22,0,7.05,4.6,{rot:[PI/2-.12,0,0],bevel:.05});for(const x of [-1.1,1.1])k.tube(m,[[x,11.9,2.6],[x,12.6,0],[x,11.9,-3.2]],.22,{soft:true,steps:10,seg:6})};
const GLASSES=k=>{const d=['plastic',{color:'#17191c',rough:.35}];k.lathe(['glass',{color:'#cfe9f0',clear:.34,rough:.03}],[[4.3,6.25,.05],[4.36,5.2],[4.28,4.15,.05],[4.18,4.15],[4.26,5.2],[4.2,6.25]],0,0,.3,{from:-1.5,arc:3,seg:40});k.lathe(d,[[4.22,6.5,.05],[4.44,6.5,.05],[4.44,6.2,.05],[4.22,6.2,.05],[4.22,6.5]],0,0,.3,{from:-1.52,arc:3.04,seg:40});for(const s of [-1,1])k.tube(d,[[s*4.3,5.9,.2],[s*3.9,5.8,-1.2],[s*3.5,5.5,-2.4],[s*3.3,4.4,-3]],.17,{bend:.8,seg:6})};
const worker=(name,o={})=>{const man=new T.Group(),shirt=o.color||'#3f566b';man.name=name;man.userData.part=name;man.userData.keep=true;
 const b=G.person({color:shirt,pants:o.pants||'#3b4048',skin:o.skin||'#a87450',hair:o.hair||'#2d231c',cut:o.cut||'short',sit:false,pose:o.pose||'stand',look:o.look||[0,0],fine:o.fine||.6});man.add(b);const cloth=Rig.skin('cloth',{color:shirt}),meshes=[];b.updateMatrixWorld(true);b.traverse(m=>m.isMesh&&m.material!==Rig.skin('skinTone',{color:o.skin||'#a87450'})&&meshes.push(m));
 const vest=v=>v[1]>38&&v[1]<57.2&&Math.abs(v[0])<6.6;man.add(Rig.gear(k=>{k.add(peel(b,(v,m)=>m===cloth&&vest(v),.2),['cloth',{color:o.vest||'#c9e01f'}]);k.add(peel(b,(v,m)=>m===cloth&&vest(v)&&v[1]>42&&v[1]<45.6,.3),['gloss',{color:'#dfe3e4',rough:.3}]);
  const h=k.at(0,PIN,-.1,[o.look?.[1]||0,o.look?.[0]||0,0]);HAT(h,o.hat||'#f1f0ea');GLASSES(h);if(o.harness)man.userData.dring=harness(k,meshes,{off:.42})}));return man};


/* ---------- soil ---------- */
const EARTH={is:'soil',bev:0,mottle:.42};
/** Loose dirt, about as wide as it is told, with clods. */
const heap=(S,x,z,rx,rz,h,seed,o={})=>{const r=rng(seed),n=34,m=9,ph=Array.from({length:4},()=>r()*6.28),pos=[],idx=[];for(let j=0;j<=m;j++)for(let i=0;i<n;i++){const t=j/m,a=i/n*2*PI,w=1+.07*Math.sin(a*3+ph[0])+.05*Math.sin(a*7+ph[1])+.03*(r()-.5);pos.push(Math.cos(a)*rx*t*w,h*(1-t)*(1+.25*t)*(1+.05*Math.sin(a*2+ph[2]))+(j&&j<m?(r()-.5)*h*.06:0)-(j===m?1:0),Math.sin(a)*rz*t*w)}for(let j=0;j<m;j++)for(let i=0;i<n;i++){const a=j*n+i,b=j*n+(i+1)%n,c=a+n,d=b+n;idx.push(a,b,c,b,d,c)}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();const c=o.color||'#6e4e2f';S.add(g,c,{...EARTH,bump:.8},x,o.y||0,z);
 for(let i=0;i<(o.clods??60);i++){const a=r()*6.28,t=Math.pow(r(),.5)*1.02,s=(.6+r()*r()*3.4)*(o.size||1);S.add(new T.IcosahedronGeometry(s,0),['#7a5a39','#94714a','#6b4d31'][i%3],{...EARTH,vary:.1},x+Math.cos(a)*rx*t,(o.y||0)+Math.max(0,h*(1-t)*(1+.25*t))+s*.2,z+Math.sin(a)*rz*t,[r()*3,r()*3,r()*3])}};
/** The work strip with its trenches, each {x,w,d,r,L}, from left to right. All of them start at the cut, z 0. */
const strip=(S,list)=>{const flat=(x0,x1,z0,z1,y,c=DIRT,k)=>x1-x0>.01&&z1-z0>.01&&S.quad([x0,y,z1],[x1,y,z1],[x1,y,z0],[x0,y,z0],c,{...EARTH,k}),r=rng(7);
 let at=X0;for(const t of list){const a=t.x-t.w/2,b=t.x+t.w/2,{d,L,r:R}=t;flat(at,a-R,ZB,0,0);flat(a-R,b+R,ZB,-L-R,0);at=b+R;if(d<.5){flat(a-R,b+R,-L-R,0,0);continue}
  const out=y=>R*(1+y/d),ao=y=>.5+.45*(1+y/d),ys=[0,...BAND.map(q=>q[1]).filter(y=>y>-d),-d];
  for(let i=0;i<ys.length-1;i++){const p=ys[i],q=ys[i+1],c=BAND.find(e=>e[1]<=q+.01&&e[0]>=p-.01)[2],o=out(p),u=out(q),f={...EARTH,bump:.9,k:[ao(q),ao(q),ao(p),ao(p)]};
   S.quad([a-u,q,0],[a-u,q,-L-u],[a-o,p,-L-o],[a-o,p,0],c,f);S.quad([b+u,q,-L-u],[b+u,q,0],[b+o,p,0],[b+o,p,-L-o],c,f);S.quad([a-u,q,-L-u],[b+u,q,-L-u],[b+o,p,-L-o],[a-o,p,-L-o],c,f)}
  flat(a,b,-L,0,-d,'#6e5034',[.62,.62,.5,.5]);
  /* spade marks and stones in the sides */for(let i=0;i<46;i++){const y=-d*(.06+.9*r()),z=-L*r(),s=r()<.5?-1:1,e=.7+r()*2;S.add(new T.IcosahedronGeometry(e,0),['#7a5a39','#a58359','#8d8578'][i%3],EARTH,t.x+s*(t.w/2+out(y)+e*.35),y,z,[r()*3,r()*3,0])}}
 flat(at,X1,ZB,0,0);
 /* the cut face */const cuts=y=>list.filter(t=>t.d>=.5&&-t.d<y-.01),face=(p,q,c)=>{const l=cuts(p).filter(t=>-t.d<=q+.01),E=(t,y,s)=>t.x+s*(t.w/2+t.r*Math.max(0,1+y/t.d));let u=[X0,X0];const f={...EARTH,bump:.35,mottle:.3};for(const t of l){S.quad([u[1],q,0],[E(t,q,-1),q,0],[E(t,p,-1),p,0],[u[0],p,0],c,f);u=[E(t,p,1),E(t,q,1)]}S.quad([u[1],q,0],[X1,q,0],[X1,p,0],[u[0],p,0],c,f)};
 for(const [p,q,c] of BAND){const ys=[p,...[...new Set(list.map(t=>-t.d))].filter(y=>y<p-.01&&y>q+.01).sort((a,b)=>b-a),q];for(let i=0;i<ys.length-1;i++)face(ys[i],ys[i+1],c)}
 for(let i=0;i<150;i++){const x=mix(X0,X1,r()),y=-4-r()*140;if(list.some(t=>y>-t.d-3&&Math.abs(x-t.x)<t.w/2+t.r*Math.max(0,1+y/t.d)+4))continue;S.add(new T.IcosahedronGeometry(.8+r()*r()*3,0).scale(1.3,.8,.3),['#a08e78','#6b4d31','#8f7f6b','#b59a72'][i%4],{is:'concrete',bev:0},x,y,.1,[0,0,r()*3])}
 /* loose bits on top */for(let i=0;i<150;i++){const x=mix(X0,X1,r()),z=ZB*r();if(list.some(t=>t.d>=.5&&Math.abs(x-t.x)<t.w/2+t.r+3&&z>-t.L-t.r-3))continue;S.add(new T.IcosahedronGeometry(.5+r()*r()*2.2,0),['#7d6546','#a48a64','#6f5a40'][i%3],EARTH,x,.1,z,[r()*3,r()*3,0])}};
const FOUR=[{x:-222,w:38,d:72,r:0,L:220},{x:-66,w:34,d:72,r:108,L:200},{x:92,w:38,d:72,r:0,L:220},{x:168,w:52,d:72,r:0,L:220}],LONG=[{x:0,w:480,d:48,r:0,L:38}];

/* ---------- the site ---------- */
G.caughtSite=()=>{const R={},now={scene:'trench',dirt:3,d:60,w:36,r:0,L:300,box:0,rod:0,ladder:0,heap:null,heapK:1,tape:0,flag:null,signs:0,rain:0,crack:0,keep:0,meter:null,blow:0,air:0,lad:2,swing:PI,bar:null,ring:0,up:38,prop:0,key:0,run:0,guard:0,off:0,zone:4,brace:0,fall:0,dana:null,mate:null};
 const keep=q=>{q.group.userData.keep=true;return q.group},SC={};
 const g=Rig.gear((k,part)=>{
  const scene=n=>{const q=k.at(0,0,0);SC[n]=keep(q);return q};
  /* a beam scale with a small car */
  {const s=scene('scale'),b=s.part('ctScale',0,0,-170);for(const z of [-26,26])b.plate(STEEL,[[-26,0,1],[26,0,1],[5,34,3],[-5,34,3]],4,0,0,z,{bevel:.3});b.cyl(DARK,3.4,66,0,30,0,{axis:'z',seg:24});B(b,DARK,-34,34,0,3,-34,34,{r:.5});
   const t=s.at(0,30,-170);R.beam=keep(t);const m=t.part('ctScale');for(const z of [-22,22]){B(m,YEL,-250,250,2,12,z-3,z+3,{r:.6});B(m,YEL,-250,250,2,3.4,z-6,z+6,{r:.3})}for(const x of [-240,-172,-120,-60,0,60,120,180,240])B(m,DARK,x-3,x+3,3,9,-19,19,{r:.3});B(m,['aluminum'],-190,-110,12,14,-36,36,{r:.4});B(m,['aluminum'],56,246,12,14,-36,36,{r:.4});
   const c=t.part('ctCrate',-150,14,0);const W=PINE;for(const z of [-19]){for(let i=0;i<6;i++)B(c,W,-19.5,19.5,i*8+.2,i*8+7.8,z-1.4,z,{r:.2})}for(const x of [-19.5,18])for(let i=0;i<6;i++)B(c,W,x,x+1.5,i*8+.2,i*8+7.8,-19,19,{r:.2});B(c,W,-19.5,19.5,-.2,1,-19,19,{r:.2});for(const x of [-20.6,18.8])for(const z of [-20.4,18.8])B(c,W,x,x+2,0,49,z,z+2,{r:.2});B(c,W,-19.5,19.5,40,48,18,19.4,{r:.2});c.print(P.ctYard(),15,15,28,11,19.8);B(c,W,19.5,36,2,19.6,18.4,19.6,{r:.2});
   R.dirt=keep(t.at(-150,15,0));R.dirt.name='ctCrate';R.dirt.userData.part='ctCrate';
   const a=t.part('ctCar',151,14,0),paint=['gloss',{color:'#2f6db3',rough:.25}];
   a.plate(paint,[[-82,12,3],[82,12,3],[84,24,5],[80,33,6],[44,37,5],[-70,38,6],[-83,33,5]],60,0,0,0,{bevel:3,holes:[[-52,13,14.5],[52,13,14.5]]});a.plate(paint,[[-66,36,4],[36,35,4],[12,57,9],[-46,57,9]],52,0,0,0,{bevel:3});for(const z of [-26.6,26.6])a.plate(PANE,[[-55,38.4,2],[-19,38.4,1],[-19,53.4,1],[-41,53.4,5]],1,0,0,z*1.02,{bevel:.1}),a.plate(PANE,[[-15,38.4,1],[27,38,2],[9,53.4,5],[-15,53.4,1]],1,0,0,z*1.02,{bevel:.1});
   a.box(PANE,1.4,24,44,25.6,46.6,0,{r:.3,rot:[0,0,.83]});for(const s of [-1,1]){for(const x of [-52,52])wheel(a,12.6,8,x,12.6,s*27);a.box(['lens',{color:'#f6f3dc'}],3,5,11,81,27,s*21,{r:1});a.box(RED,3,6,9,-81.4,29,s*22,{r:1});a.box(BLK,34,.5,.6,-2,30,s*32.6,{r:.1})}a.box(DARK,140,5,54,0,12,0,{r:1})}

  /* the trench box, its ladder, the marks and all that can lie around a trench */
  {const s=scene('trench'),bx=s.part('ctBox');R.box=keep(bx);const gr=['paint',{color:'#2f7d4c',rough:.5}],shield=(q,z0,z1,W,H=78)=>{for(const e of [-1,1]){B(q,gr,e*W/2-1.4,e*W/2+1.4,0,H,z0,z1,{r:.4});for(let i=0;i<4;i++)B(q,['paint',{color:'#276a40'}],e*(W/2-1.6)-.7,e*(W/2-1.6)+.7,10+i*20,14+i*20,z0+3,z1-3,{r:.2});for(const z of [z0+6,z1-6]){for(const y of [H-9])q.sleeve(DARK,3.6,5,.8,e*(W/2-3.4),y,z,{axis:'x',seg:20})}}for(const z of [z0+6,z1-6])q.cyl(YEL,2.5,W-6,0,H-9,z,{axis:'x',seg:20})};
   R.shield=shield;shield(bx,-150,-4,49);shield(bx,-297,-152,49);B(bx,gr,-23,23,0,78,-298.6,-296,{r:.3});
   const p=s.part('ctPipe');R.pipe=keep(p);p.cyl(['plastic',{color:'#3f8f5a',rough:.4}],3.2,250,0,3.4,-172,{axis:'z',seg:22});for(const z of [-60,-180])p.sleeve(['plastic',{color:'#357a4c',rough:.4}],3.9,6,.8,0,3.4,z,{axis:'z',seg:22});
   const l=s.part('ctLadder');R.ladder=keep(l);ladder(l,118);
   const rod=s.part('ctRod');R.rod=keep(rod);rod.print(P.ctRod(),15,120,0,-60,1.4);B(rod,PINE,-8.2,8.2,-120.6,.6,.2,1.2,{r:.2});const ar=s.part('ctArrow');R.arrow=keep(ar);ar.plate(RED,[[-13,0],[2,-6,.6],[2,6,.6]],1.4,0,0,2,{bevel:.2});B(ar,RED,0,26,-1.5,1.5,1.3,2.7,{r:.3});
   const tp=s.part('ctTape');R.tape=keep(tp);tp.print(P.ctTape(),48,6,24,.9,0,[-PI/2,0,0]);B(tp,YEL,0,48,.1,.8,-3,3,{r:.1});
   const kp=s.part('ctKeep');R.keep=keep(kp);barricade(kp,58,P.ctKeep());
   /* signs of trouble */
   const cr=s.part('ctCrack');R.crack=keep(cr);{const r=rng(5),line=(x0,z0,z1,w,h)=>{const pts=[];let x=x0;for(let z=z0;z>z1;z-=5+r()*5){x+=(r()-.5)*5;x+=(x0-x)*.25;pts.push([x,z])}const L=[],Q=[];pts.forEach(([x,z],i)=>{const e=w*Math.sin(PI*(i+.6)/(pts.length+.4))*(.6+r()*.7)+.15;L.push([x-e,z]);Q.unshift([x+e,z])});const sh=new T.Shape([...L,...Q].map(([x,z])=>new T.Vector2(x,-z))),geo=new T.ShapeGeometry(sh);geo.rotateX(-PI/2);cr.add(geo,CRACK,0,h,0)};line(13,0,-190,1.5,.12);line(16,-30,-84,.6,.13);line(9,-110,-150,.5,.13);
    /* where it runs down the cut face */const f=[[12,0],[15,0],[14.2,-12],[12,-22],[13,-34],[11.6,-33],[10.8,-21],[12.4,-11]];cr.add(new T.ShapeGeometry(new T.Shape(f.map(([x,y])=>new T.Vector2(x,y)))),CRACK,0,0,.6)}
   const wt=s.part('ctWater');R.water=keep(wt);wt.box(WATER,100,.5,1,0,0,0,{r:.05,s:1});
   R.bulge=keep(s.part('ctBulge'));R.fallen=keep(s.part('ctFallen'));R.heap=keep(s.part('ctHeap'));
   /* the air test */
   const po=s.part('ctPole');R.pole=keep(po);for(const [x,z] of [[-34,-40],[34,-40],[0,-86]])po.tube(STEEL,[[x,0,z],[0,62,-56]],1.1,{seg:10});po.cyl(DARK,2.6,3,0,62,-56,{seg:20});const cd=s.part('ctPole');R.cord=keep(cd);cd.cyl(['cloth',{color:'#f0ede0'}],.3,1,0,-.5,0,{seg:8,bevel:0});
   const me=s.part('ctMeter');R.meter=keep(me);me.box(YEL,7,10,4,0,-5,0,{r:.9});me.box(BLK,7.8,2,4.6,0,-10,0,{r:.6});me.print(P.ctMeter(),6.2,6.2,0,-4.6,2.1);me.ring('steel',1,.25,0,.8,0,{rot:[PI/2,0,0],thin:8,seg:20});R.alarm=new T.MeshStandardMaterial({color:'#2a0906',emissive:'#ff2a12',emissiveIntensity:0});me.cyl(R.alarm,1.1,1.2,0,.4,1.4,{seg:16});
   const bl=s.part('ctBlower');R.blower=keep(bl);bl.box(YEL,24,3,20,74,1.5,-96,{r:.5});bl.cyl(YEL,11,16,74,14,-96,{axis:'x',seg:36});bl.ring(DARK,11,1,82.4,14,-96,{axis:'x',seg:36});for(const r of [3,6,9])bl.ring(DARK,r,.3,82.6,14,-96,{axis:'x',thin:5,seg:28});for(let i=0;i<4;i++)bl.box(DARK,.6,20,.6,82.6,14,-96,{r:.1,rot:[i*PI/4,0,0]});bl.box(BLK,14,6,9,74,28,-96,{r:1});bl.box(['paint',{color:'#2fb56b'}],5,2,.3,74,28.6,-91.4,{r:.2});R.duct=keep(s.part('ctBlower'))}

  /* four trenches: shores, slope, bare, box */
  {const s=scene('four');const sh=s.part('ctShored',-222,-72,0);for(const z of [-10,-70,-130,-190]){for(const e of [-1,1]){B(sh,['osb',{color:'#b98f57'}],e*18.4-.5,e*18.4+.5,6,72,z-22,z+22>-1?-1:z+22,{r:.1});B(sh,'aluminum',e*16.6-1.2,e*16.6+1.2,3,78,z-4,z+4,{r:.4})}for(const y of [18,56]){sh.cyl('aluminum',2,30,0,y,z,{axis:'x',seg:20});sh.cyl(['paint',{color:'#d8502a'}],2.7,12,0,y,z,{axis:'x',seg:20})}}
   const sl=s.part('ctSloped');sl.box(GHOST,220,70,4,-66,-34,3);const bb=s.part('ctBare');bb.box(GHOST,38,72,60,92,-36,-28);R.ghosts=[sl.group,bb.group];
   const bo=s.part('ctBoxed',168,-72,0);R.shield(bo,-150,-4,49);R.shield(bo,-218,-152,49);for(const [x,w] of [[-222,0],[-66,0],[92,0],[168,0]]){const q=s.part('ctPipe');q.cyl(['plastic',{color:'#3f8f5a',rough:.4}],3.2,190,x+w,-68.4,-105,{axis:'z',seg:20})}}

  /* a long trench, 4 feet deep, seen from the side */
  {const s=scene('long'),p=s.part('ctPipe');p.cyl(['plastic',{color:'#3f8f5a',rough:.4}],3.2,470,0,-44.4,-28,{axis:'x',seg:22});for(const x of [-120,0,120])p.sleeve(['plastic',{color:'#357a4c',rough:.4}],3.9,6,.8,x,-44.4,-28,{axis:'x',seg:22});
   for(const [n,t,x] of [['ctSpotA','A',-216],['ctSpotB','B',216]]){const q=s.part(n,x,-48,-14);B(q,['wood',{color:'#cfa46c'}],-1.6,1.6,47,70,-34,-32,{r:.2});q.box(['paint',{color:'#1f5f9a'}],32,32,1.4,0,80,-32,{r:1});q.print(P.ctSpot(t),29,29,0,80,-31.2);q.box(['cloth',{color:'#e07a1f'}],18,10,9,0,5,2,{r:1.6});q.tube(['cloth',{color:'#2f383e'}],[[-6,9,2],[-5,15,2],[5,15,2],[6,9,2]],.6,{bend:2,seg:8})}
   const l=s.part('ctLadder');R.lad=keep(l);ladder(l,88);l.group.position.set(0,-48,-24);l.group.rotation.x=-Math.atan2(13,48);
   R.ways=[-216,216].map(x=>{const q=s.part('ctWay',x,-46.6,-6);keep(q);const m=new T.MeshStandardMaterial({color:'#2fb56b',roughness:.6});q.box(m,1,3,7,.5,0,0,{r:.05,s:1});return{g:q.group,m,x}})}

  /* the digger beside a concrete wall */
  {const s=scene('swing'),t=s.part('ctTracks',DIG[0],0,DIG[1]);for(const e of [-1,1]){t.plate(['paint',{color:'#23282b',rough:.8}],[[-78,8,8],[-66,0,10],[66,0,10],[78,8,8],[76,28,10],[62,35,10],[-62,35,10],[-76,28,10]],23,e*47,0,0,{rot:[0,PI/2,0],bevel:.8});for(let i=0;i<19;i++)for(const y of [.4,35])B(t,['paint',{color:'#3a4146',rough:.7}],e*47-12.4,e*47+12.4,y-.9,y+.9,-64+i*7,-64+i*7+4.4,{r:.2});for(const z of [-60,60])t.cyl(STEEL,9,24.4,e*47,17,z,{axis:'x',seg:28});for(let i=0;i<5;i++)t.cyl(STEEL,5,24.2,e*47,10,-40+i*20,{axis:'x',seg:20})}B(t,DARK,-38,38,14,30,-42,42,{r:2});t.cyl(DARK,30,10,0,35,0,{seg:44});
   const h=s.at(DIG[0],40,DIG[1]);R.house=keep(h);const d=h.part('ctDigger');B(d,DARK,-50,50,0,8,-60,54,{r:1.5});B(d,DIGY,-50,50,8,50,-62,-6,{r:3,s:3});B(d,DIGY,14,50,8,34,-6,50,{r:3,s:3});for(let i=0;i<6;i++)B(d,BLK,50,50.5,20+i*4,22+i*4,-52,-18,{r:.1});d.cyl(DARK,2.4,16,34,56,-44,{seg:16});B(d,BLK,-40,-6,50,51,-54,-20,{r:.2});
   const w=h.part('ctTail');{const pts=[];for(let i=0;i<=16;i++){const a=mix(-.52,.52,i/16);pts.push([Math.sin(a)*106,-Math.cos(a)*106])}pts.push([51,-62],[-51,-62]);const geo=new T.ExtrudeGeometry(new T.Shape(pts.map(p=>new T.Vector2(p[0],p[1]))),{depth:42,bevelEnabled:true,bevelSize:1.6,bevelThickness:1.6,bevelSegments:3});geo.rotateX(PI/2);w.add(geo,['paint',{color:'#30383d',rough:.55}],0,46,0);for(let i=0;i<7;i++)w.box(i%2?['paint',{color:'#1a1d1f'}]:YEL,11.6,6,1,(i-3)*12,36,-Math.sqrt(107.8**2-((i-3)*12)**2),{r:.1,rot:[0,-Math.asin((i-3)*12/107.8)*-1*-1,0]})}
   const c=h.part('ctCab',-31,8,24);B(c,DIGY,-18,18,0,20,-28,28,{r:2});B(c,PANE,-17,17,19,58,-26.6,26.6,{r:1.5});for(const x of [-17,17])for(const z of [-26.4,26.4])B(c,DIGY,x-1.6,x+1.6,18,60,z-1.6,z+1.6,{r:.6});B(c,DIGY,-19,19,58,63,-29,29,{r:2});for(const x of [-17.2,17.2])B(c,DIGY,x-1,x+1,18,60,-3,-1,{r:.3});
   const bm=h.part('ctBucket',8,0,0);bm.plate(DIGY,[[40,14,5],[54,10,5],[132,118,18],[232,92,5],[234,102,4],[128,142,22]],14,0,0,0,{rot:[0,-PI/2,0],bevel:1});bm.plate(DIGY,[[222,118,4],[236,120,4],[246,92,4],[232,8,3],[222,8,3],[226,86,4]],12,0,0,0,{rot:[0,-PI/2,0],bevel:1});for(const e of [-1,1]){bm.tube(DARK,[[e*10,16,58],[e*10,70,96]],3.2,{seg:14});bm.tube('chrome',[[e*10,70,96],[e*10,108,122]],1.9,{seg:12})}bm.tube(DARK,[[0,146,140],[0,132,190]],3.2,{seg:14});bm.tube('chrome',[[0,132,190],[0,119,230]],1.8,{seg:12});
   bm.plate(['paint',{color:'#3a4146',rough:.6}],[[222,12,3],[238,12,3],[242,-6,8],[226,-28,8],[206,-30,1],[204,-26,1],[212,-6,8]],36,0,0,0,{rot:[0,-PI/2,0],bevel:.6});for(let i=0;i<5;i++)B(bm,STEEL,-16+i*8-1.6,-16+i*8+1.6,-31,-27,198,208,{r:.4});
   const fx=s.part('ctFixed');for(let i=0;i<3;i++)B(fx,['concrete',{color:'#a9aaa5'}],WALLX,WALLX+12,0,88,-420+i*120,-420+(i+1)*120-.5,{r:.4});for(let i=0;i<6;i++)for(const y of [22,66])for(const x of [WALLX-.05])fx.cyl(['paint',{color:'#6f716d'}],1,.3,x,y,-400+i*62,{axis:'x',seg:14});B(fx,['concrete',{color:'#9b9c97'}],WALLX-8,WALLX+20,0,5,-422,-58,{r:.4});
   const rg=s.part('ctRing');R.ring=keep(rg);for(const [x,z,t] of [[22,-428,PI],[-40,-26,0],[-112,-26,0],[-196,-70,-.9],[-216,-300,-1.57],[-216,-228,-1.57],[-216,-156,-1.57]])barricade(rg.at(x,0,z,[0,t,0]),62)}

  /* the dump truck */
  {const s=scene('truck'),[hx,hy,hz]=HINGE,t=s.part('ctTruck',0,0,hz),wh=['paint',{color:'#e9e7de',rough:.35}];for(const z of [-16,16]){B(t,DARK,-176,152,32,42,z-2.4,z+2.4,{r:.5})}for(const x of [-60,0,60,140])B(t,DARK,x-3,x+3,33,41,-15,15,{r:.4});for(const e of [-1,1]){wheel(t,20,12,-140,20,e*34);for(const x of [58,106]){wheel(t,20,11,x,20,e*30);wheel(t,20,11,x,20,e*43)}}
   for(const x of [58,106])t.cyl(DARK,4,70,x,20,0,{axis:'z',seg:16});t.cyl(DARK,3.4,64,-140,20,0,{axis:'z',seg:16});B(t,wh,-122,-84,40,106,-40,40,{r:3,s:3});B(t,wh,-190,-120,42,72,-36,36,{r:5,s:3});t.box(PANE,1.6,30,68,-123,88,0,{r:.8,rot:[0,0,-.1]});for(const e of [-1,1]){B(t,PANE,-116,-92,76,98,e*40.2-.5,e*40.2+.5,{r:.4});B(t,wh,-160,-118,38,44,e*36-7,e*36+7,{r:2});B(t,BLK,-100,-95,68,70,e*40.6-.5,e*40.6+.5,{r:.2});t.box(['lens',{color:'#f6f3dc'}],2.4,7,9,-190,56,e*27,{r:1})}B(t,DARK,-193,-189,28,40,-38,38,{r:1});for(let i=0;i<5;i++)B(t,'chrome',-191.4,-190,48+i*4,50+i*4,-17,17,{r:.3});B(t,['aluminum'],-78,-50,22,36,20,38,{r:2});
   const b=s.at(hx,hy,hz);R.bed=keep(b);const m=b.part('ctBed'),bc=['paint',{color:'#a83a26',rough:.5}];B(m,bc,-226,8,0,4,-44,44,{r:.5});for(const z of [-44,42]){B(m,bc,-226,6,4,46,z,z+2.4,{r:.4});for(let i=0;i<8;i++)B(m,['paint',{color:'#8f2f1f'}],-220+i*31,-215+i*31,2,46,z<0?z-2:z+2,z<0?z:z+4.4,{r:.3});B(m,bc,-228,8,45,49,z-1.2,z+3.6,{r:.6})}B(m,bc,-228,-225,2,62,-44,44,{r:.4});B(m,bc,-270,-225,60,63,-44,44,{r:.6});for(const z of [-16,16])B(m,DARK,-200,0,-4,0,z-2.4,z+2.4,{r:.3});const tg=b.part('ctGate');B(tg,bc,7,10,5,46,-42,42,{r:.4});for(const z of [-26,0,26])B(tg,['paint',{color:'#8f2f1f'}],10,12,6,45,z-2,z+2,{r:.3});
   R.ram=[keep(s.part('ctRam',10,40,hz)),keep(s.part('ctRam'))];
   const pp=s.part('ctProp',71,42,hz+24);R.prop=keep(pp);B(pp,YEL,-2.4,2.4,0,50,-2,2,{r:.5});B(pp,YEL,-5,5,49,53,-4,4,{r:.6});pp.cyl(STEEL,3,8,0,0,-2,{axis:'z',seg:20});
   const ch=s.part('ctChock');for(const [x,e] of [[-162,1],[-118,-1]])for(const z of [36,-36])ch.plate(YEL,[[-8,0,.6],[8,0,.6],[7*e,9,1]],11,x,0,hz+z,{bevel:.4});
   const ky=s.part('ctKey',-104,58,hz+46);R.key=keep(ky);ky.ring(BLK,2.2,.8,0,2,0,{rot:[PI/2,0,0],seg:24});B(ky,'brass',-.8,.8,-7,0,-.4,.4,{r:.1});ky.box(RED,6,9,.6,5,-4,0,{r:.5});ky.wire('steel',[[1,1,0],[4,1,0],[5,0,0]],.2)}

  /* the mortar mixer */
  {const s=scene('mixer'),Z=-150,t=s.part('ctMixer',0,0,Z),bl=['paint',{color:'#2b6f8a',rough:.45}];for(const z of [-20,20]){B(t,DARK,-40,52,20,24,z-2,z+2,{r:.4});for(const x of [-34,48])B(t,DARK,x-2,x+2,z<0||x>0?0:0,22,z-2,z+2,{r:.4})}for(const x of [-34,8,48])B(t,DARK,x-2,x+2,20,24,-20,20,{r:.4});for(const x of [-30,24])t.plate(bl,[[-16,0,1],[16,0,1],[9,25,4],[-9,25,4]],3,x,22,0,{rot:[0,PI/2,0],bevel:.3});t.tube(DARK,[[-40,22,0],[-84,20,0],[-96,16,0]],2.2,{bend:6,seg:12});t.cyl(DARK,2,16,-84,10,0,{seg:14});B(t,bl,28,50,24,44,-18,17,{r:1.4,s:2});t.cyl(DARK,3,12,44,49,-8,{seg:18});
   const tr=s.part('ctTire',0,0,Z);for(const e of [-1,1])wheel(tr,13,7,6,13,e*30,'z','#e9e7de');
   const d=s.part('ctDrum',-4,50,Z);d.lathe(bl,[[0,24],[17,24,2],[19,20,2],[19,-20,2],[17,-24,2],[0,-24]],0,0,0,{axis:'x',seg:48});for(const x of [-14,14])d.ring(DARK,19.2,.7,x,0,0,{axis:'x',seg:48});d.cyl(DARK,2.6,58,2,0,0,{axis:'x',seg:20});B(d,bl,-19,19,13,25,-14,14,{r:.6});B(d,['paint',{color:'#8d8c86',rough:.9}],-17.4,17.4,24.6,25.1,-12.4,12.4,{r:.1});d.tube(YEL,[[-28,0,16],[-34,2,24],[-34,18,30]],1.1,{bend:4,seg:10});
   const gr=s.part('ctGrate',-4,76.4,Z);for(let i=0;i<8;i++)gr.cyl(YEL,.55,29,-17.5+i*5,0,0,{axis:'z',seg:8});for(const z of [-14,-5,5,14])gr.cyl(YEL,.55,38,0,0,z,{axis:'x',seg:8});
   const b=s.part('ctBelt',39,0,Z+20);R.pul=[[50,10],[29,4.4]].map(([y,r])=>{const q=b.at(0,y,0);keep(q);q.lathe(['castIron',{color:'#6b7479'}],[[0,1.6],[r*.3,1.6,.3],[r*.4,.8],[r*.8,.8],[r*.86,1.5,.2],[r,1.5,.3],[r-.8,0],[r,-1.5,.3],[0,-1.5]],0,0,0,{axis:'z',seg:36});for(let i=0;i<4;i++)q.box(['paint',{color:'#d8dcda'}],r*.12+.3,r*.6,.5,Math.sin(i*PI/2)*r*.55,Math.cos(i*PI/2)*r*.55,1.2,{r:.1,rot:[0,0,-i*PI/2]});return q.group});
   {const a=Math.asin((10-4.4)/21),pts=[];for(let i=0;i<=14;i++){const f=mix(PI+a,-a,i/14);pts.push([Math.cos(f)*9.8,50+Math.sin(f)*9.8,0])}for(let i=0;i<=10;i++){const f=mix(-a,-PI+a,i/10);pts.push([Math.cos(f)*4.2,29+Math.sin(f)*4.2,0])}pts.push(pts[0].slice());b.tube(BLK,pts,.95,{soft:false,seg:8})}
   const gd=s.part('ctGuard');R.guard=keep(gd);gd.plate(YEL,[[-8.5,-18,7],[8.5,-18,7],[14,22,11],[-14,22,11]],7,0,0,0,{bevel:.6});for(let i=0;i<5;i++)B(gd,DARK,-6,6,-8+i*4,-6.6+i*4,3.6,4,{r:.1});gd.bolts('steel',[[-10,10,3.8,'z'],[10,10,3.8,'z'],[0,-14.6,3.8,'z']],.8);
   const sw=s.part('ctSwitch',30.4,39,Z+18);B(sw,YEL,-3,3,-3.4,3.4,-1,1,{r:.4});sw.cyl(RED,2,1.6,0,0,1.6,{axis:'z',seg:24});const tg=s.part('ctSwitch',30,33.6,Z+20.4);R.mtag=keep(tg);tg.print(P.ctTag(),6.2,9.4,0,-4.7,.1);tg.box(['paper',{color:'#f4f2ea'}],6.2,9.4,.1,0,-4.7,0,{r:.02,s:1});
   const bg=s.part('ctBags',-96,0,Z-62);B(bg,PINE,-22,22,0,5,-18,18,{r:.3});for(let i=0;i<3;i++)for(const x of [-10.6,10.6])bg.box(['paper',{color:i%2?'#c9b48c':'#bfa97f'}],20,6,32,x,8.4+i*6,0,{r:2.4,s:3});}

  /* the block wall and its scaffold */
  {const s=scene('wall'),w=s.part('ctWall'),r=rng(3),list=[];for(let j=0;j<11;j++)for(let i=0;i<19;i++){const x=-152+i*16+(j%2?8:0);if(x>152)continue;list.push([x,4+j*8,BW-4,0,0,0])}w.many(['concrete',{color:'#a8a6a0'}],form.box(15.6,7.6,7.6,.25,1),list);B(w,['concrete',{color:'#8c8a83'}],-158,150,.5,87.4,BW-7.2,BW-.8,{r:.1});B(w,['concrete',{color:'#9b9c97'}],-168,168,-4,1,BW-16,BW+8,{r:.4});void r;
   const c=s.part('ctScaffold');for(const x of [-150,-66,18,102,150])for(const z of [BW-24,BW-72]){c.cyl(STEEL,1.1,z<BW-40?112:70,x,z<BW-40?56:35,z,{seg:12});B(c,STEEL,x-3,x+3,0,.8,z-3,z+3,{r:.1})}for(const x of [-150,-66,18,102,150])for(const y of [20,44,66])c.cyl(STEEL,.9,48,x,y,BW-48,{axis:'z',seg:10});for(let i=0;i<5;i++)B(c,PINE,-158,158,67,68.8,BW-71+i*9.6,BW-62+i*9.6,{r:.2});for(const y of [90,110])c.cyl(STEEL,1,304,0,y,BW-72,{axis:'x',seg:10});B(c,PINE,-154,154,69,73,BW-72.8,BW-71.4,{r:.2});for(const x of [-150,150])for(const y of [90,110])c.cyl(STEEL,1,48,x,y,BW-48,{axis:'z',seg:10});for(const x of [-150,150])c.cyl(STEEL,1.1,44,x,91,BW-24,{seg:12});
   for(let i=0;i<3;i++)for(let j=0;j<2;j++)B(c,['concrete',{color:'#a8a6a0'}],-90+i*17,-74.5+i*17,69+j*8,76.6+j*8,BW-64,BW-56.4,{r:.3});
   const b=s.part('ctBrace');R.brace=keep(b);for(const x of [-110,-36,38,112]){b.tube(YEL,[[x,68,BW+1.4],[x,2,BW+52]],1.7,{seg:12});b.box(STEEL,9,11,1.2,x,68,BW+.6,{r:.3});b.box(STEEL,10,1.4,12,x,.9,BW+54,{r:.3});b.cyl(DARK,1,6,x-3,3,BW+56,{seg:10})}
   const l=s.part('ctLine');R.line=keep(l);const post=(q,x,z)=>{q.lathe(TIRE,[[0,2.6],[7,2.2,.6],[9,.4,.3],[0,0]],x,0,z,{seg:24});q.cyl(['paint',{color:'#e8591c',rough:.5}],1,42,x,22,z,{seg:14})},rope=['paint',{color:'#cf2318',rough:.5}];const fr=l.at(0,0,0);R.front=keep(fr);for(const x of [-170,-57,57,170])post(fr,x,0);for(const [a,e] of [[-170,-57],[-57,57],[57,170]])fr.tube(rope,[[a,38,0],[(a+e)/2,36,0],[e,38,0]],.8,{soft:true,steps:12,seg:8});fr.print(P.ctZone(),38,27,0,27,1.4);B(fr,['paint',{color:'#f4f2ea'}],-19.4,19.4,13,41,.1,1.2,{r:.3});
   R.side=[-170,170].map(x=>{const q=l.at(x,0,BW);keep(q);q.cyl(rope,.8,1,0,38,.5,{axis:'z',seg:8,bevel:0});return q.group});for(const x of [-170,170])post(l,x,BW+2);
   const f=s.part('ctFall',0,0,BW);R.fall=keep(f);R.fallMat=tint('#d8372a',.34);const pl=new T.Mesh(new T.PlaneGeometry(300,120),R.fallMat);pl.position.y=60;f.group.add(pl);const fl=s.part('ctFall',0,.6,BW);R.floor=keep(fl);R.floorMat=tint('#d8372a',.22);const pm=new T.Mesh(new T.PlaneGeometry(340,1).rotateX(-PI/2),R.floorMat);pm.position.z=.5;fl.group.add(pm)}
 },{});
 const S=g.userData;S.refs=R;S.now=now;
 const loose=(name,build)=>{const o=new T.Group();o.name=name;o.userData.part=name;o.userData.keep=true;o.add(Rig.gear(build));g.add(o);return o};
 R.flag=loose('ctFlag',k=>{k.cyl(PINE,.7,40,0,20,0,{seg:10});k.plate(['cloth',{color:'#e8451c'}],[[0,0],[17,-6],[0,-12]],.4,.4,39,0,{bevel:0});k.cyl(DARK,5,.6,0,.3,0,{seg:24})});
 R.bar=loose('ctBar',k=>barricade(k,58));
 /* two people */
 const man=(n,o)=>{const m=worker(n,o);g.add(m);return m};
 R.dana=man('ctDana',{color:'#4a5c6e',vest:'#e8701c',hat:'#f1f0ea',skin:'#8d5b3e',cut:'bun',pose:'hips',fine:.6});R.mate=man('ctMate',{color:'#6b4a3a',vest:'#c9e01f',hat:'#e8b21d',skin:'#d9b08c',cut:'short',look:[.2,.1],fine:.5});
 {const c=Rig.gear(k=>{const q=k.at(13,40,3,[-.5,.5,.1]);q.box(['plastic',{color:'#6b4a2e'}],9,12,.4,0,0,0,{r:.3});q.print(P.ctClip(),8,10.6,0,-.2,.3);q.box('steel',4,1.2,.8,0,5.6,.3,{r:.2})});R.dana.add(c);c.visible=false}
 /* soil. Poured when the place has given its lamps. */
 let mat=null,poured='',earth=null;const pourTo=(o,make,seed=9)=>{const p=pile(seed);make(p);const m=p.mesh(()=>mat);m.castShadow=true;if(o)o.add(m);return m};
 S.ground=place=>{mat=pileMat(place.L);earth=new T.Group();earth.name='ctGround';earth.userData.part='ctGround';earth.userData.keep=true;earth.scale.setScalar(1/12);g.add(earth);
  pourTo(R.heap,p=>heap(p,0,0,50,56,38,21,{clods:90}));
  pourTo(R.bulge,p=>{const q=new T.SphereGeometry(1,24,16).scale(13,17,34),a=q.attributes.position,r=rng(4);for(let i=0;i<a.count;i++){const f=1+.1*Math.sin(a.getX(i)*.9+a.getZ(i)*.3)+.06*Math.sin(a.getY(i)*.8);a.setXYZ(i,a.getX(i)*f,a.getY(i)*f,a.getZ(i)*f)}q.computeVertexNormals();p.add(q,'#a07a50',{...EARTH,bump:.9});for(let i=0;i<14;i++)p.add(new T.IcosahedronGeometry(1+r()*1.6,0),'#7a5a39',EARTH,9+r()*3,-12+r()*22,-22+r()*44)});
  pourTo(R.fallen,p=>heap(p,0,0,11,30,13,33,{clods:46,color:'#80592f',size:1.1}));
  pourTo(R.dirt,p=>heap(p,0,0,18.4,18.2,1,8,{clods:0}),2);R.dirt.clear();{const p=pile(4);p.box(-18,18,0,1,-18.6,18,'#86643f',{...EARTH});R.fill=p.mesh(()=>mat);R.dirt.add(R.fill);const q=pile(5);const r=q.r;for(let i=0;i<90;i++){const s=.7+r()*1.8;q.add(new T.IcosahedronGeometry(s,0),['#7a5a39','#94714a','#6b4d31'][i%3],{...EARTH,vary:.1},(r()-.5)*33,.2,(r()-.5)*33,[r()*3,r()*3,0])}R.crumbs=q.mesh(()=>mat);R.dirt.add(R.crumbs)}
  poured='';S.set()};
 S.cut=()=>['trench','four','long'].includes(now.scene);
 S.oxygen=()=>{const d=Math.max(0,(now.meter??0)-1),low=20.9-.6*d;return Math.round(mix(low,20.9,now.air)*10)/10};
 S.gaps=()=>[Math.abs(now.lad-2),Math.abs(38-now.lad)];
 const ramTo=(q,a,b,r,m)=>{q.clear();const l=new T.Mesh(form.tube([V(...a),V(...b)],r,{seg:18}),Rig.skin(...m));l.castShadow=true;q.add(l)};
 S.set=(v={})=>{Object.assign(now,v);const n=now,is=q=>n.scene===q;for(const q in SC)SC[q].visible=q===n.scene;
  if(mat){const list=is('trench')?[{x:0,w:n.w,d:n.d,r:n.r,L:n.L}]:is('four')?FOUR:is('long')?LONG:[],key=JSON.stringify(list);if(key!==poured){poured=key;for(const m of earth.children)m.geometry.dispose();earth.clear();const m=pourTo(earth,p=>strip(p,list),7);m.userData.loose=true}}
  if(is('scale')){R.beam.rotation.z=clamp((27-n.dirt)/27,-1,1)*-.075;if(R.fill){R.fill.scale.y=Math.max(.5,n.dirt*1.333);R.crumbs.position.y=R.fill.scale.y}}
  if(is('trench')){const e=n.w/2+n.r;R.box.visible=!!n.box;R.box.position.y=-n.d;R.pipe.visible=!!n.box;R.pipe.position.y=-n.d;R.ladder.visible=!!n.ladder;{const f=(n.d+6)/4;R.ladder.position.set(0,-n.d,-294+f);R.ladder.rotation.x=-Math.atan2(f,n.d+6)}
   R.rod.visible=R.arrow.visible=!!n.rod;R.rod.position.set(e+16,0,0);R.arrow.position.set(e+38,-n.d,0);
   R.heap.visible=n.heap!==null&&n.heapK>.02;if(n.heap!==null){R.heap.position.set(e+n.heap*12+50*Math.max(.05,n.heapK),0,-68);R.heap.scale.setScalar(Math.max(.05,n.heapK))}R.tape.visible=!!n.tape;R.tape.position.set(e,.2,-54);
   R.keep.visible=!!n.keep;R.keep.position.set(0,0,-n.L-n.r-40);if(n.keep===2)R.keep.position.set(-e-46,0,-70);
   R.crack.visible=!!(n.signs||n.crack);R.crack.position.x=e;R.bulge.visible=R.fallen.visible=!!n.signs;R.water.visible=!!(n.signs||n.rain);R.bulge.position.set(-n.w/2-3,-n.d*.52,-52);R.fallen.position.set(n.w/2-9,-n.d,-66);R.water.position.set(0,-n.d+2.4,-n.L/2);R.water.scale.set((n.w-.6)/100,1,n.L-1);
   const on=n.meter!==null;R.meter.visible=R.pole.visible=R.cord.visible=on;if(on){const y=6-n.meter*12;R.meter.position.set(0,y,-56);R.cord.position.set(0,62,-56);R.cord.scale.y=Math.max(1,61-y);R.alarm.emissiveIntensity=S.oxygen()<19.5?3:0}
   R.blower.visible=R.duct.visible=!!n.blow;if(n.blow&&!R.duct.children.length){const m=new T.Mesh(form.tube([V(63,14,-96),V(44,20,-98),V(24,17,-104),V(12,4,-108),V(9,-20,-110),V(8,-50,-110)],6,{soft:true,steps:50,seg:22,caps:false}),new T.MeshStandardMaterial({color:'#e9b319',roughness:.7,side:T.DoubleSide}));m.castShadow=true;R.duct.add(m);for(let i=0;i<14;i++){const c=new T.Mesh(new T.TorusGeometry(6.1,.35,6,28),Rig.skin('plastic',{color:'#17191c'})),t=i/13,curve=new T.CatmullRomCurve3([V(63,14,-96),V(44,20,-98),V(24,17,-104),V(12,4,-108),V(9,-20,-110),V(8,-50,-110)]);c.position.copy(curve.getPointAt(t));c.lookAt(c.position.clone().add(curve.getTangentAt(t)));R.duct.add(c)}}}
  if(is('long')){const x=-240+n.lad*12;R.lad.position.x=x;for(const w of R.ways){const l=x-w.x,ok=Math.abs(l)<=300.1;w.g.scale.x=Math.abs(l)<1?.01:l;w.m.color.set(ok?'#2fb56b':'#d8372a')}}
  if(is('swing')){R.house.rotation.y=n.swing;R.ring.visible=!!n.ring}
  if(is('truck')){const a=n.up*PI/180;R.bed.rotation.z=-a;R.prop.rotation.z=(1-n.prop)*PI/2*.985;R.key.visible=!!n.key;const s=126,p=[HINGE[0]-s*Math.cos(a),HINGE[1]+s*Math.sin(a)-2,HINGE[2]],b=[6,38,HINGE[2]],m=[mix(b[0],p[0],.52),mix(b[1],p[1],.52),p[2]];R.ram[0].position.set(0,0,0);ramTo(R.ram[0],b,m,5.2,DARK);ramTo(R.ram[1],m,p,3.4,['chrome',{}])}
  if(is('mixer')){R.guard.position.set(mix(82,39,n.guard),mix(18.4,41,n.guard)+Math.sin(n.guard*PI)*14,mix(-118,-126.5,n.guard));R.guard.rotation.set(-.35*(1-n.guard),-.2*(1-n.guard),0);R.mtag.visible=!!n.off}
  if(is('wall')){const z=n.zone*12;R.front.position.z=BW+z;for(const q of R.side)q.scale.z=z;R.floor.scale.z=z;R.brace.visible=!!n.brace;R.fall.visible=n.fall>0;R.fall.rotation.x=n.fall*PI/2*.995}
  R.flag.visible=!!n.flag;if(n.flag)R.flag.position.set(...n.flag);R.bar.visible=!!n.bar;if(n.bar)R.bar.position.set(...n.bar);
  for(const q of ['dana','mate']){R[q].visible=!!n[q];if(n[q]){R[q].position.set(n[q][0]/12,0,n[q][1]/12);R[q].rotation.y=n[q][2]}}
  return S};
 S.spin=t=>{if(now.scene!=='mixer'||!now.run)return false;R.pul[0].rotation.z=-t*5;R.pul[1].rotation.z=-t*5*10/4.4;return true};
 S.set();return g};

/* ---------- the site around it ---------- */
const hills=()=>{const W=2048,Hh=512,c=document.createElement('canvas');c.width=W;c.height=Hh;const g=c.getContext('2d'),r=rng(77),Y=d=>Hh-(d+6)/40.1*Hh,ridge=(lo,hi,n,color,seed)=>{const q=rng(seed),a=Array.from({length:6},(_,i)=>[2+i*n,q()*6.28,1/(1+i*.9)]);g.fillStyle=color;g.beginPath();g.moveTo(0,Hh);for(let x=0;x<=W;x+=3){let v=0,s=0;for(const [f,p,k] of a){v+=k*Math.abs(Math.sin(x/W*PI*f+p));s+=k}g.lineTo(x,Y(lo+(hi-lo)*v/s))}g.lineTo(W,Hh);g.fill()};
 ridge(1.2,6.4,1.5,'#a6b6c1',15);ridge(.8,4.2,2.6,'#8f9d92',19);ridge(.5,2.6,3.4,'#7f8a69',24);for(let i=0;i<240;i++){const x=r()*W,s=5+r()*13;g.fillStyle=['#55694a','#64764f','#4c5f45'][i%3];g.beginPath();g.arc(x,Y(.2+r()*.6),s,0,7);g.fill()}
 const h=g.createLinearGradient(0,Y(2.2),0,Y(-.3));h.addColorStop(0,'rgba(170,160,140,0)');h.addColorStop(1,'rgba(166,154,132,1)');g.fillStyle=h;g.fillRect(0,Y(2.2),W,Hh);g.fillStyle='#a69a84';g.fillRect(0,Y(-.3),W,Hh);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=T.MirroredRepeatWrapping;t.anisotropy=8;t.minFilter=T.LinearMipmapLinearFilter;return t};
Rig.places.caughtSite=()=>{
 const L=lampSet(),root=new T.Group(),Pl={L,pieces:[],group:root,night:.5,look:{...Rig.LOOKS.desert,sky:'#5b93c6',haze:'#bccbd3',under:'#9a8a70',skyline:hills()}};root.scale.setScalar(1/12);const F=n=>n/12;
 L.uHub.value.set(F(40),F(330),F(-120));L.uPool.value.set(30,100,.72);L.uDeep.value.set(80,430);L.uHaze.value.set('#a69a84');
 const piece=(name,box,...m)=>{const q=new T.Group();q.name=name;for(const x of m)q.add(x);root.add(q);Pl.pieces.push({name,g:q,box,k:0,want:0})},mat=()=>pileMat(L);
 {const S=pile(31),far=5000,flat=(x0,x1,z0,z1,y=0,c=DIRT)=>S.quad([x0,y,z1],[x1,y,z1],[x1,y,z0],[x0,y,z0],c,EARTH);flat(-far,X0,-far,0);flat(X1,far,-far,0);flat(X0,X1,-far,ZB);flat(-far,-900,0,far);flat(900,far,0,far);flat(-900,900,1100,far);
  /* the pit in front of the cut, only seen while the front is away */for(const [p,q,c] of BAND){const f={...EARTH,bump:.35,mottle:.3};S.quad([-900,q,0],[X0,q,0],[X0,p,0],[-900,p,0],c,f);S.quad([X1,q,0],[900,q,0],[900,p,0],[X1,p,0],c,f);S.quad([-900,q,1100],[-900,q,0],[-900,p,0],[-900,p,1100],c,f);S.quad([900,q,0],[900,q,1100],[900,p,1100],[900,p,0],c,f);S.quad([900,q,1100],[-900,q,1100],[-900,p,1100],[900,p,1100],c,f)}flat(-900,900,0,1100,BOT,'#6b5a45');
  piece('ground',null,S.mesh(mat))}
 {const S=pile(32),r=S.r;S.quad([-900,0,1100],[900,0,1100],[900,0,0],[-900,0,0],DIRT,EARTH);for(let i=0;i<160;i++)S.add(new T.IcosahedronGeometry(.6+r()*r()*2.4,0),['#7d6546','#a48a64','#6f5a40'][i%3],EARTH,mix(-420,420,r()),.1,r()*420,[r()*3,r()*3,0]);for(const z of [214,300])for(let i=0;i<80;i++)S.box(-900+i*22.5,-884+i*22.5,-.3,.35,z,z+15,'#7f694b',{...EARTH});piece('front',null,S.mesh(mat))}
 /* the new building: a slab, a framed first floor and roof trusses */
 {const S=pile(51),x0=-240,x1=420,z0=-900,z1=-620,w={is:'wood',bev:.2,vary:.1},wx={is:'woodX',bev:.2,vary:.1},c='#cfa46c';S.box(x0-6,x1+6,-6,6,z0-6,z1+6,'#aeaca4',{is:'concrete',bev:.6});
  for(const z of [z1,z0]){for(let x=x0;x<=x1;x+=22)S.box(x,x+3,6,112,z-4,z+1.5,c,w);S.box(x0,x1+3,6,9,z-4,z+1.5,c,wx);S.box(x0,x1+3,109,115,z-4,z+1.5,c,wx);for(let x=x0;x<x1;x+=22)S.box(x+3,x+22,60,62.8,z-3,z+1,c,wx)}for(const x of [x0,x1])for(let z=z0;z<=z1;z+=22)S.box(x-1,x+4,6,112,z,z+3,c,w);
  S.box(x0+2,x0+178,6,112,z1+1.6,z1+2.6,'#b98f57',{is:'wood',mottle:.2,bev:.1});for(const x of [x0+61,x0+120])S.box(x-.4,x+.4,6,112,z1+2.6,z1+2.9,'#8a6a42',{is:'wood',bev:0});
  const mz=(z0+z1)/2;for(let x=x0;x<=x1;x+=33){for(const s of [-1,1])S.pipe([[x+1.5,113,mz+s*158],[x+1.5,196,mz]],2.4,c,{...w,seg:4});S.box(x,x+3,113,117,z0-6,z1+8,c,{is:'woodZ',bev:.2,vary:.1});for(const s of [-1,1])S.pipe([[x+1.5,116,mz+s*52],[x+1.5,168,mz+s*52]],1.7,c,{...w,seg:4});S.pipe([[x+1.5,116,mz],[x+1.5,194,mz]],1.7,c,{...w,seg:4})}for(const s of [-1,1])S.box(x0-10,x1+14,130,133,mz+s*120-1,mz+s*120+3,c,wx);
  piece('house',null,S.mesh(mat))}
 {const S=pile(37),run=(ax,az,bx,bz)=>{const n=Math.round(Math.hypot(bx-ax,bz-az)/120);for(let i=0;i<n;i++){const a=[mix(ax,bx,i/n),mix(az,bz,i/n)],b=[mix(ax,bx,(i+1)/n),mix(az,bz,(i+1)/n)];S.rod(a[0],38,a[1],1.4,78,'y','#a9b2b6',{is:'metal',seg:8});for(const y of [6,40,74])S.pipe([[a[0],y,a[1]],[b[0],y,b[1]]],.8,'#a9b2b6',{is:'metal',seg:6});for(let j=1;j<12;j++){const f=j/12,x=mix(a[0],b[0],f),z=mix(a[1],b[1],f);S.box(x-.16,x+.16,6,74,z-.16,z+.16,'#9aa4a8',{is:'metal',bev:0})}S.box(a[0]-9,a[0]+9,0,5,a[1]-5,a[1]+5,'#b9b4a8',{is:'concrete',bev:.5})}};run(-900,-1000,1000,-1000);run(-900,-1000,-900,160);run(1000,-1000,1000,160);piece('fence',null,S.mesh(mat))}
 {const S=pile(41);S.box(-760,-500,22,122,-860,-764,'#c3c7c2',{is:'paint',bev:1});S.box(-766,-494,122,128,-866,-758,'#8d979b',{is:'coat',bev:.6});for(const x of [-720,-590])S.box(x,x+54,62,98,-764,-762.6,'#26333c',{is:'plastic',rough:.2,bev:.1});S.box(-650,-614,24,102,-764,-762.4,'#5c6f79',{is:'coat',bev:.2});S.box(-662,-602,0,22,-764,-726,'#7d7565',{is:'woodX',bev:.3});for(const x of [-740,-520])S.box(x-8,x+8,0,22,-850,-774,'#77736a',{is:'concrete',bev:.3});
  S.box(-440,-396,2,92,-780,-736,'#2f6f9c',{is:'plastic',bev:1.4});S.box(-442,-394,92,98,-782,-734,'#d8ddde',{is:'plastic',bev:2});S.box(-436,-400,10,86,-736,-734.6,'#3a7fae',{is:'plastic',bev:.4});
  S.box(620,790,8,66,-720,-630,'#356a4c',{is:'coat',bev:.8});for(let x=630;x<790;x+=24)S.box(x,x+5,8,66,-630,-626,'#2d5a41',{is:'coat',bev:.3});
  for(let i=0;i<4;i++)for(let j=0;j<8;j++)S.box(-520+j*7.6,-513+j*7.6,6+i*7,12+i*7,-560,-410,c1(i),{is:'woodZ',bev:.2,vary:.12});for(const z of [-540,-430])S.box(-524,-456,0,6,z,z+5,'#8a6a42',{is:'woodX',bev:.2});for(let i=0;i<4;i++)for(let j=0;j<4;j++)for(let q=0;q<3;q++)S.box(470+j*16.4,485.6+j*16.4,6+i*8,13.6+i*8,-440+q*9,-432+q*9,'#a3a4a0',{is:'concrete',bev:.4,vary:.07});S.box(466,540,0,6,-442,-410,'#8a6a42',{is:'woodX',bev:.2});
  for(let i=0;i<7;i++)S.rod(600+(i%4)*8+(i>3?4:0),4+(i>3?7:0),-420,3.7,150,'z','#3f8f5a',{is:'plastic',seg:12});heap(S,-640,-420,95,80,64,61,{clods:50,size:1.6});heap(S,760,-380,110,90,72,62,{clods:50,size:1.6});piece('yard',null,S.mesh(mat))}
 {const Q=pile(43),r=Q.r;for(const [x,z,h] of [[-1040,-1160,230],[-420,-1300,210],[180,-1260,240],[860,-1200,220],[1250,-620,210],[-1200,-400,220]]){Q.rod(x,h*.3,z,4,h*.6,'y','#6b5642',{is:'wood',seg:9,r2:2.6});for(let i=0;i<8;i++){const a=r()*6.28,q=r()*34,s=32+r()*24;Q.add(new T.IcosahedronGeometry(s,2),['#56713f','#617c47','#4b6538'][i%3],{is:'fluff',bump:.6,vary:.1},x+Math.cos(a)*q,h*.72+(r()-.4)*52,z+Math.sin(a)*q)}}piece('trees',null,Q.mesh(mat))}
 {const m=new T.Mesh(new T.PlaneGeometry(82,46),P.ctSite());m.position.set(-300,46,-996);root.add(m)}
 return Pl};
const c1=i=>['#c79a62','#cfa46c','#bd8f58','#c79a62'][i];
})();
