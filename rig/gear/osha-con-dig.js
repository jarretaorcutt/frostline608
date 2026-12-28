/* Rig gear: a yard between a garage and a street, where a trench goes in: soil on a table, slopes, a box, timber shores, a footing, a pump, three bridges and a morning check. For course/play/con-dig.js. Inches in, feet out.
   const g=Rig.Gear.dgSite(), S=g.userData, P=Rig.place(rig,'dgSite');  S.ground(P) pours the soil, once the place is there.
   Ground is y 0. The work strip is x -300..300 and z -480..0. The ground in front of it is the place's piece 'front': hide it when S.cut() is true and you look at the trench in section.
   S.set({...})   leave out what does not change
     scene    'mark' paint and flags before the dig  'table'  'trench'  'cross' a trench from left to right with three bridges
     open     1 in 'mark': the hole dug by hand, with the old pipe held up
     table    'soil' three clods  'plans' four papers      read  0 the thumb cards, 1 the letters A, B, C
     x,d,w,r,v,L  the trench: middle, depth, width at the bottom, how far each side is cut back, height of the straight part at the bottom, length, all in inches
     soil     'A' 'B' 'C' the color of the ground      type  null, or what the big board says: '?' 'A' 'B' 'C'
     plan     null, or the width in feet between the two stakes for the top edges
     box      0, or the height of the trench box in inches      band  1 its top 18 inches are yellow      ladder, pipe  1 they are there
     shore    null, or how many levels of the timber shores are out: 0..3      fill  inches of soil put back
     garage   1 the footing shows in the cut      pin  1 the piers under it
     truck    null, or how far the dump truck has driven, in inches      bars  1 barricades along the street      crumbs  1 loose soil in the bottom
     heap     null or [x,z]      ditch  1 a ditch on the right      pump  1 with its hoses      hose  [x,y,z] in feet, the end of the hose      wet  inches of water      flow  1 it runs out
     only     1 in 'cross': just the good bridge
     check    null, or how many lines of the sheet are ticked: 0..4      rim, meter  1 they are there      gate  null, 0 closed, 1 open
     a,b,e    [x,z,turn] in inches and radians, or null: three people
   Rig.places.dgSite   the garage, the street and the yard around it */
(function(){
'use strict';
const T=THREE,Rig=window.Rig,PI=Math.PI,{form,V,pile,rng,clamp,mix}=Rig,G=Rig.Gear||(Rig.Gear={}),P=Rig.prints||(Rig.prints={}),{lampSet,pileMat}=Rig._place;
const HINGE=[150,44],PIN=58,X0=-300,X1=300,FX=900,ZB=-480,BOT=-150,DIRT='#937a58',SOILS={A:[[0,-7,'#6a5138'],[-7,-50,'#94603f'],[-50,BOT,'#7f4d33']],B:[[0,-7,'#6a5138'],[-7,-50,'#9a744c'],[-50,BOT,'#835e3d']],C:[[0,-7,'#7a6244'],[-7,-50,'#bd9a63'],[-50,BOT,'#ab8751']]};

/* ---------- prints ---------- */
const font=(g,px,w=800)=>{g.font=`${w} ${px}px Inter,Arial,sans-serif`};
const page=(w,h,draw,bg='#f4f2ea',o={roughness:.7})=>Rig.print(w,h,(g,W,H)=>{g.fillStyle=bg;g.fillRect(0,0,W,H);g.textBaseline='middle';g.textAlign='center';draw(g,W,H);g.textAlign='left';g.textBaseline='alphabetic'},o);
const fitted=(g,t,x,y,s,w,k=900)=>{do{font(g,s,k);s-=3}while(g.measureText(t).width>w);g.fillText(t,x,y)};
const board=(top,bg,fg,list,W=900,H=640)=>page(W,H,(g,w,h)=>{g.fillStyle=bg;g.fillRect(0,0,w,h*.3);g.fillStyle=fg;fitted(g,top,w/2,h*.16,h*.21,w-40);g.fillStyle='#14181b';list.forEach((t,i)=>fitted(g,t,w/2,h*.36+(i+.5)*h*.6/list.length,h*.6/list.length*.82,w-50))});
P.dgCard=(a,b)=>page(720,380,(g,w)=>{g.fillStyle='#17303f';g.fillRect(0,0,w,86);g.fillStyle='#fff';font(g,52,900);g.fillText('THUMB TEST',w/2,46);g.fillStyle='#14181b';fitted(g,a,w/2,172,92,w-40);fitted(g,b,w/2,290,76,w-40,700)});
P.dgLetter=(t,s)=>page(720,380,(g,w,h)=>{g.fillStyle='#fff';font(g,250,900);g.fillText(t,170,h/2+12);fitted(g,s[0],480,120,84,430);fitted(g,s[1],480,220,60,430,700);fitted(g,s[2],480,300,60,430,700)},{A:'#1f7a4d',B:'#b8720e',C:'#b3261c'}[t]);
P.dgType=t=>page(1000,560,(g,w,h)=>{g.fillStyle='#17303f';g.fillRect(0,0,w,130);g.fillStyle='#fff';font(g,88,900);g.fillText('SOIL TYPE',w/2,70);g.fillStyle={A:'#1f7a4d',B:'#b8720e',C:'#b3261c'}[t]||'#14181b';font(g,390,900);g.fillText(t,w/2,364)});
P.dgFlag=(t,c)=>page(360,240,(g,w,h)=>{g.fillStyle='#fff';fitted(g,t,w/2,h/2+4,150,w-30)},c);
P.dgStake=t=>page(240,240,(g,w,h)=>{g.fillStyle='#fff';fitted(g,t,w/2,h/2+4,120,w-20)},'#b3261c');
P.dgBelow=()=>page(640,300,(g,w)=>{g.fillStyle='#14181b';fitted(g,'BOTTOM',w/2,96,110,w-40);fitted(g,'4 feet wide',w/2,212,90,w-40,700)});
P.dgKeep=()=>board('DANGER','#cf2318','#fff',['KEEP OUT','until it is checked']);
P.dgOpen=()=>board('CHECKED','#1f7a4d','#fff',['TODAY, 6:50','Signed']);
P.dgSheet=n=>page(880,1120,(g,w)=>{g.fillStyle='#17303f';g.fillRect(0,0,w,190);g.fillStyle='#fff';fitted(g,'TRENCH CHECK',w/2,72,110,w-60);fitted(g,'today, before work',w/2,150,60,w-60,700);['The ground around it','The box','Air and water below','Open it'].forEach((t,i)=>{const y=310+i*215;g.lineWidth=12;g.strokeStyle='#14181b';g.strokeRect(50,y-52,104,104);if(i<n){g.strokeStyle='#1f7a4d';g.lineWidth=24;g.beginPath();g.moveTo(66,y-2);g.lineTo(96,y+34);g.lineTo(150,y-62);g.stroke()}g.fillStyle='#14181b';g.textAlign='left';let s=78;do{font(g,s,800);s-=3}while(g.measureText(t).width>w-240);g.fillText(t,196,y+4);g.textAlign='center'})});
const paper=(top,col,lines,extra)=>page(680,880,(g,w,h)=>{g.fillStyle='#cfc8b4';g.fillRect(0,0,w,h);g.fillStyle=col;g.fillRect(0,0,w,150);g.fillStyle='#fff';fitted(g,top,w/2,92,92,w-40);g.fillStyle='#14181b';lines.forEach(([t,s,k],i)=>fitted(g,t,w/2,250+i*92,s,w-60,k));extra?.(g,w,h)});
const pit=(g,x,y,w,h,flat,c)=>{g.fillStyle=c;g.beginPath();g.moveTo(x,y);g.lineTo(x+flat,y+h);g.lineTo(x+w-flat,y+h);g.lineTo(x+w,y);g.lineTo(x+w+40,y);g.lineTo(x+w+40,y+h+36);g.lineTo(x-40,y+h+36);g.lineTo(x-40,y);g.fill()};
P.dgDoc=n=>[()=>paper('SOIL TABLE','#1f5f9a',[['Slopes for A, B, C',62,800],['Up to 20 feet deep',70,900]],g=>pit(g,130,480,420,230,130,'#a98556')),
 ()=>paper('BOX DATA SHEET','#2f7d4c',[['From the maker',58,700],['Up to 16 feet deep',70,900]],g=>{pit(g,220,480,240,240,0,'#a98556');g.fillStyle='#2f7d4c';g.fillRect(224,470,22,250);g.fillRect(434,470,22,250);g.fillStyle='#e8b21d';for(const y of [520,650])g.fillRect(246,y,188,20)}),
 ()=>paper('PLAN FOR THIS DIG','#17303f',[['24 feet deep',84,900],['Professional engineer',56,800]],(g,w)=>{pit(g,90,470,330,270,0,'#a98556');g.fillStyle='#5a6b74';for(const x of [94,404])g.fillRect(x,460,14,280);for(const y of [500,580,660])g.fillRect(108,y,296,14);g.strokeStyle='#b3261c';g.fillStyle='#b3261c';g.lineWidth=10;g.beginPath();g.arc(550,640,96,0,7);g.stroke();g.lineWidth=4;g.beginPath();g.arc(550,640,78,0,7);g.stroke();font(g,54,900);g.fillText('P.E.',550,624);font(g,28,800);g.fillText('APPROVED',550,672)}),
 ()=>paper('CREW NOTE','#7a5a1e',[['“We dug one this',60,700],['deep last year.',60,700],['Same way, please.”',60,700]],g=>{g.strokeStyle='#8b979d';g.lineWidth=5;for(let i=0;i<4;i++){g.beginPath();g.moveTo(70,590+i*66);g.lineTo(610,590+i*66);g.stroke()}})][n]();
P.dgRod=()=>page(240,1920,(g,w)=>{for(let f=0;f<10;f++){g.fillStyle=f%2?'#f6f3e8':'#f0bd22';g.fillRect(0,f*192,w,192);g.fillStyle='#14181b';g.fillRect(0,f*192+184,w,8);font(g,140,900);g.fillText(f+1,w/2,f*192+100)}});
P.dgSite=()=>board('BUILDING SITE','#f0b23c','#14181b',['HARD HAT, GLASSES','AND VEST'],1000,560);

Object.assign(Rig.PARTS,{
 dgGround:['Ground','Cut open here, so you can see inside.'],dgGas:['Gas flags','The gas company set them.'],dgWater:['Water flags','The water company set them.'],dgPaint:['White lines','Where the new trench will go.'],dgLid:['Old iron lid','No flag, no paint, and nobody knows it.'],dgDigger:['Excavator','Parked, bucket down.'],dgOld:['Old pipe','It was not on any plan. Straps hold it up now.'],dgBeam:['Beam and straps','They carry the pipe while the hole is open.'],
 dgTable:['Table','Set up next to the dig.'],dgClodA:['Red clod','Hard and tight.'],dgClodB:['Brown clod','Firm, but it gives.'],dgClodC:['Yellow clod','Sandy. It falls apart.'],
 dgDoc1:['Soil table','From the back of the trench rule.'],dgDoc2:['Box data sheet','It came with the trench box.'],dgDoc3:['Plan with a stamp','Drawn for this dig.'],dgDoc4:['Crew note','Handwritten.'],
 dgType:['Soil board','What the competent person wrote down.'],dgPlan:['Stakes and lines','Where the top edges will be.'],dgBottom:['Bottom of the trench','4 feet wide.'],
 dgBox:['Trench box','Two steel walls with pipes between them.'],dgLadder:['Ladder','The way in and the way out.'],dgPipe:['New pipe','The reason for the trench.'],dgRod:['Depth marks','One number for each foot down.'],
 dgLow:['Lowest braces','Right above the soil.'],dgMid:['Middle braces','Halfway up.'],dgTop:['Top braces','Just below the edge.'],dgBoards:['Upright boards','They lie against the soil.'],dgFill:['Soil put back','It holds the walls from inside.'],
 dgFoot:['Footing','The concrete the garage stands on.'],dgStem:['Garage foundation','It goes on below the ground.'],dgPins:['New piers','They carry the garage down to deeper ground.'],dgPin:['New piers','They carry the garage down to deeper ground.'],dgTruck:['Dump truck','Loaded trucks pass here all day.'],dgBars:['Barricades','Between the street and the trench.'],dgCrumbs:['Loose soil','It was not there an hour ago.'],
 dgHeap:['Dirt pile','What came out of the trench.'],dgPump:['Pump','Stands well back, so its exhaust stays out of the trench.'],dgHose:['End of the hose','This is where the water comes out.'],dgWet:['Water','In the bottom of the trench.'],
 dgPlank:['One plank','12 inches wide.'],dgDeck:['Deck with no rails','3 feet wide.'],dgBridge:['Deck with rails','3 feet wide, with rails on both sides.'],dgShield:['Trench boxes','They hold the soil off whoever works down there.'],
 dgRim:['Ground around the trench','The white line runs 2 feet back from the edge.'],dgMeter:['Gas meter','Hangs on a cord, so nobody has to go down with it.'],dgGate:['Barrier','Closes the way to the ladder.'],dgSheet:['Check sheet','One line for each look.'],
 dgA:['Pipe layer',''],dgB:['Laborer',''],dgE:['Competent person','']});
/* ---------- small tools for building ---------- */
/** A board from corner to corner. */
const B=(k,m,x0,x1,y0,y1,z0,z1,o)=>k.box(m,x1-x0,y1-y0,z1-z0,(x0+x1)/2,(y0+y1)/2,(z0+z1)/2,{r:.12,s:1,...o});
const PINE=['wood',{color:'#cfa46c'}],YEL=['paint',{color:'#e8b21d',rough:.45}],DIGY=['paint',{color:'#dc9a17',rough:.42}],DARK=['paint',{color:'#2f383e'}],RED=['paint',{color:'#b7301f',rough:.45}],BLK=['plastic',{color:'#17191c'}],TIRE=['rubber',{color:'#1f2224'}],STEEL=['paint',{color:'#8b979d',rough:.45}],PANE=['enamel',{color:'#20303a',rough:.12}];
/** Something a finger can hit and the eye cannot see. */
const GHOST=new T.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false});
const CRACK=new T.MeshBasicMaterial({color:'#160e07'}),WATER=new T.MeshStandardMaterial({color:'#5f7470',roughness:.12,envMapIntensity:.8});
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
  const h=k.at(0,PIN,-.1,[o.look?.[1]||0,o.look?.[0]||0,0]);HAT(h,o.hat||'#f1f0ea');GLASSES(h);}));return man};

/* ---------- soil ---------- */
const EARTH={is:'soil',bev:0,mottle:.42};
/** Loose dirt, about as wide as it is told, with clods. */
const heap=(S,x,z,rx,rz,h,seed,o={})=>{const r=rng(seed),n=34,m=9,ph=Array.from({length:4},()=>r()*6.28),pos=[],idx=[];for(let j=0;j<=m;j++)for(let i=0;i<n;i++){const t=j/m,a=i/n*2*PI,w=1+.07*Math.sin(a*3+ph[0])+.05*Math.sin(a*7+ph[1])+.03*(r()-.5);pos.push(Math.cos(a)*rx*t*w,h*(1-t)*(1+.25*t)*(1+.05*Math.sin(a*2+ph[2]))+(j&&j<m?(r()-.5)*h*.06:0)-(j===m?1:0),Math.sin(a)*rz*t*w)}for(let j=0;j<m;j++)for(let i=0;i<n;i++){const a=j*n+i,b=j*n+(i+1)%n,c=a+n,d=b+n;idx.push(a,b,c,b,d,c)}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();const c=o.color||'#6e4e2f';S.add(g,c,{...EARTH,bump:.8},x,o.y||0,z);
 for(let i=0;i<(o.clods??60);i++){const a=r()*6.28,t=Math.pow(r(),.5)*1.02,s=(.6+r()*r()*3.4)*(o.size||1);S.add(new T.IcosahedronGeometry(s,0),['#7a5a39','#94714a','#6b4d31'][i%3],{...EARTH,vary:.1},x+Math.cos(a)*rx*t,(o.y||0)+Math.max(0,h*(1-t)*(1+.25*t))+s*.2,z+Math.sin(a)*rz*t,[r()*3,r()*3,r()*3])}};
/** An excavator that stands still. */
const DIGGER=t=>{for(const e of [-1,1]){t.plate(['paint',{color:'#23282b',rough:.8}],[[-78,8,8],[-66,0,10],[66,0,10],[78,8,8],[76,28,10],[62,35,10],[-62,35,10],[-76,28,10]],23,e*47,0,0,{rot:[0,PI/2,0],bevel:.8});for(let i=0;i<19;i++)for(const y of [.4,35])B(t,['paint',{color:'#3a4146',rough:.7}],e*47-12.4,e*47+12.4,y-.9,y+.9,-64+i*7,-64+i*7+4.4,{r:.2});for(const z of [-60,60])t.cyl(STEEL,9,24.4,e*47,17,z,{axis:'x',seg:28});for(let i=0;i<5;i++)t.cyl(STEEL,5,24.2,e*47,10,-40+i*20,{axis:'x',seg:20})}B(t,DARK,-38,38,14,30,-42,42,{r:2});t.cyl(DARK,30,10,0,35,0,{seg:44});
 const h=t.at(0,40,0),d=h,w=h;B(d,DARK,-50,50,0,8,-60,54,{r:1.5});B(d,DIGY,-50,50,8,50,-62,-6,{r:3,s:3});B(d,DIGY,14,50,8,34,-6,50,{r:3,s:3});for(let i=0;i<6;i++)B(d,BLK,50,50.5,20+i*4,22+i*4,-52,-18,{r:.1});d.cyl(DARK,2.4,16,34,56,-44,{seg:16});B(d,BLK,-40,-6,50,51,-54,-20,{r:.2});
 {const pts=[];for(let i=0;i<=16;i++){const a=mix(-.52,.52,i/16);pts.push([Math.sin(a)*106,-Math.cos(a)*106])}pts.push([51,-62],[-51,-62]);const geo=new T.ExtrudeGeometry(new T.Shape(pts.map(p=>new T.Vector2(p[0],p[1]))),{depth:42,bevelEnabled:true,bevelSize:1.6,bevelThickness:1.6,bevelSegments:3});geo.rotateX(PI/2);w.add(geo,['paint',{color:'#30383d',rough:.55}],0,46,0);for(let i=0;i<7;i++)w.box(i%2?['paint',{color:'#1a1d1f'}]:YEL,11.6,6,1,(i-3)*12,36,-Math.sqrt(107.8**2-((i-3)*12)**2),{r:.1,rot:[0,-Math.asin((i-3)*12/107.8)*-1*-1,0]})}
 const c=h.at(-31,8,24);B(c,DIGY,-18,18,0,20,-28,28,{r:2});B(c,PANE,-17,17,19,58,-26.6,26.6,{r:1.5});for(const x of [-17,17])for(const z of [-26.4,26.4])B(c,DIGY,x-1.6,x+1.6,18,60,z-1.6,z+1.6,{r:.6});B(c,DIGY,-19,19,58,63,-29,29,{r:2});for(const x of [-17.2,17.2])B(c,DIGY,x-1,x+1,18,60,-3,-1,{r:.3});
 const bm=h.at(8,-9.2,0,[.04,0,0]);bm.plate(DIGY,[[40,14,5],[54,10,5],[132,118,18],[232,92,5],[234,102,4],[128,142,22]],14,0,0,0,{rot:[0,-PI/2,0],bevel:1});bm.plate(DIGY,[[222,118,4],[236,120,4],[246,92,4],[232,8,3],[222,8,3],[226,86,4]],12,0,0,0,{rot:[0,-PI/2,0],bevel:1});for(const e of [-1,1]){bm.tube(DARK,[[e*10,16,58],[e*10,70,96]],3.2,{seg:14});bm.tube('chrome',[[e*10,70,96],[e*10,108,122]],1.9,{seg:12})}bm.tube(DARK,[[0,146,140],[0,132,190]],3.2,{seg:14});bm.tube('chrome',[[0,132,190],[0,119,230]],1.8,{seg:12});
 bm.plate(['paint',{color:'#3a4146',rough:.6}],[[222,12,3],[238,12,3],[242,-6,8],[226,-28,8],[206,-30,1],[204,-26,1],[212,-6,8]],36,0,0,0,{rot:[0,-PI/2,0],bevel:.6});for(let i=0;i<5;i++)B(bm,STEEL,-16+i*8-1.6,-16+i*8+1.6,-31,-27,198,208,{r:.4});};
/** A dump truck. Its nose points to -x. */
const TRUCK=t=>{const wh=['paint',{color:'#e9e7de',rough:.35}];for(const z of [-16,16]){B(t,DARK,-176,152,32,42,z-2.4,z+2.4,{r:.5})}for(const x of [-60,0,60,140])B(t,DARK,x-3,x+3,33,41,-15,15,{r:.4});for(const e of [-1,1]){wheel(t,20,12,-140,20,e*34);for(const x of [58,106]){wheel(t,20,11,x,20,e*30);wheel(t,20,11,x,20,e*43)}}
   for(const x of [58,106])t.cyl(DARK,4,70,x,20,0,{axis:'z',seg:16});t.cyl(DARK,3.4,64,-140,20,0,{axis:'z',seg:16});B(t,wh,-122,-84,40,106,-40,40,{r:3,s:3});B(t,wh,-190,-120,42,72,-36,36,{r:5,s:3});t.box(PANE,1.6,30,68,-123,88,0,{r:.8,rot:[0,0,-.1]});for(const e of [-1,1]){B(t,PANE,-116,-92,76,98,e*40.2-.5,e*40.2+.5,{r:.4});B(t,wh,-160,-118,38,44,e*36-7,e*36+7,{r:2});B(t,BLK,-100,-95,68,70,e*40.6-.5,e*40.6+.5,{r:.2});t.box(['lens',{color:'#f6f3dc'}],2.4,7,9,-190,56,e*27,{r:1})}B(t,DARK,-193,-189,28,40,-38,38,{r:1});for(let i=0;i<5;i++)B(t,'chrome',-191.4,-190,48+i*4,50+i*4,-17,17,{r:.3});B(t,['aluminum'],-78,-50,22,36,20,38,{r:2});
 const b=t.at(HINGE[0],HINGE[1],0),m=b,bc=['paint',{color:'#2f5f8a',rough:.5}];B(m,bc,-226,8,0,4,-44,44,{r:.5});for(const z of [-44,42]){B(m,bc,-226,6,4,46,z,z+2.4,{r:.4});for(let i=0;i<8;i++)B(m,['paint',{color:'#274f74'}],-220+i*31,-215+i*31,2,46,z<0?z-2:z+2,z<0?z:z+4.4,{r:.3});B(m,bc,-228,8,45,49,z-1.2,z+3.6,{r:.6})}B(m,bc,-228,-225,2,62,-44,44,{r:.4});B(m,bc,-270,-225,60,63,-44,44,{r:.6});for(const z of [-16,16])B(m,DARK,-200,0,-4,0,z-2.4,z+2.4,{r:.3});const tg=b.at(0,0,0);B(tg,bc,7,10,5,46,-42,42,{r:.4});for(const z of [-26,0,26])B(tg,['paint',{color:'#274f74'}],10,12,6,45,z-2,z+2,{r:.3});};
const flatOn=S=>(x0,x1,z0,z1,y,c=DIRT,k)=>x1-x0>.01&&z1-z0>.01&&S.quad([x0,y,z1],[x1,y,z1],[x1,y,z0],[x0,y,z0],c,{...EARTH,k});
/** How far a side leans back at height y. The lowest v inches stand straight. */
const lean=(t,y)=>{const s=t.d-(t.v||0);return t.r&&s>.5?t.r*Math.max(0,1+y/s):0};
const steps=(t)=>t.v&&t.v<t.d-.5?[-(t.d-t.v),-t.d]:[-t.d];
/** The work strip with its trenches, each {x,w,d,r,v,L}, from left to right. All of them start at the cut, z 0. */
const strip=(S,list,BAND)=>{const flat=flatOn(S),r=rng(7),holes=list.filter(t=>t.d>=.5);
 let at=X0;for(const t of holes){const a=t.x-t.w/2,b=t.x+t.w/2,{d,L,r:R}=t;flat(at,a-R,ZB,0,0);flat(a-R,b+R,ZB,-L-R,0);at=b+R;
  const ao=y=>.5+.45*(1+y/d),ys=[...new Set([0,...BAND.map(q=>q[1]).filter(y=>y>-d+.01),...steps(t)])].sort((p,q)=>q-p);
  for(let i=0;i<ys.length-1;i++){const p=ys[i],q=ys[i+1],c=BAND.find(e=>e[1]<=q+.01&&e[0]>=p-.01)[2],o=lean(t,p),u=lean(t,q),f={...EARTH,bump:.9,k:[ao(q),ao(q),ao(p),ao(p)]};
   S.quad([a-u,q,0],[a-u,q,-L-u],[a-o,p,-L-o],[a-o,p,0],c,f);S.quad([b+u,q,-L-u],[b+u,q,0],[b+o,p,0],[b+o,p,-L-o],c,f);S.quad([a-u,q,-L-u],[b+u,q,-L-u],[b+o,p,-L-o],[a-o,p,-L-o],c,f)}
  flat(a,b,-L,0,-d,BAND[2][2],[.7,.7,.55,.55]);
  for(let i=0;i<46;i++){const y=-d*(.06+.9*r()),z=-L*r(),s=r()<.5?-1:1,e=.7+r()*2;S.add(new T.IcosahedronGeometry(e,0),[BAND[2][2],BAND[1][2],'#8d8578'][i%3],EARTH,t.x+s*(t.w/2+lean(t,y)+e*.35),y,z,[r()*3,r()*3,0])}}
 flat(at,X1,ZB,0,0);
 /* the cut face */const face=(p,q,c)=>{let u=[-FX,-FX];const f={...EARTH,bump:.35,mottle:.3};for(const t of holes.filter(t=>-t.d<=q+.01)){const E=(y,s)=>t.x+s*(t.w/2+lean(t,y));S.quad([u[1],q,0],[E(q,-1),q,0],[E(p,-1),p,0],[u[0],p,0],c,f);u=[E(p,1),E(q,1)]}S.quad([u[1],q,0],[FX,q,0],[FX,p,0],[u[0],p,0],c,f)};
 for(const [p,q,c] of BAND){const ys=[p,...[...new Set(holes.flatMap(steps))].filter(y=>y<p-.01&&y>q+.01).sort((a,b)=>b-a),q];for(let i=0;i<ys.length-1;i++)face(ys[i],ys[i+1],c)}
 for(let i=0;i<190;i++){const x=mix(-460,460,r()),y=-9-r()*134;if(holes.some(t=>y>-t.d-3&&Math.abs(x-t.x)<t.w/2+lean(t,y)+4)||x<-300&&y>-44)continue;S.add(new T.IcosahedronGeometry(.8+r()*r()*3,0).scale(1.3,.8,.3),['#a08e78','#6b4d31','#8f7f6b','#b59a72'][i%4],{is:'concrete',bev:0},x,y,.1,[0,0,r()*3])}
 for(let i=0;i<150;i++){const x=mix(X0,X1,r()),z=ZB*r();if(holes.some(t=>Math.abs(x-t.x)<t.w/2+t.r+3&&z>-t.L-t.r-3))continue;S.add(new T.IcosahedronGeometry(.5+r()*r()*2.2,0),['#7d6546','#a48a64','#6f5a40'][i%3],EARTH,x,.1,z,[r()*3,r()*3,0])}};
/** A trench from left to right, with ground on both sides of it. */
const CROSS={z0:-150,z1:-98,d:84},cross=(S,BAND)=>{const flat=flatOn(S),{z0,z1,d}=CROSS,r=rng(12);flat(X0,X1,z1,0,0);flat(X0,X1,ZB,z0,0);flat(X0,X1,z0,z1,-d,BAND[2][2],[.4,.4,.4,.4]);
 for(const [p,q,c] of [[0,-7,BAND[0][2]],[-7,-50,BAND[1][2]],[-50,-d,BAND[2][2]]]){const k=y=>.4+.5*(1+y/d),f={...EARTH,bump:.9,k:[k(q),k(q),k(p),k(p)]};S.quad([X0,q,z0],[X1,q,z0],[X1,p,z0],[X0,p,z0],c,f);S.quad([X1,q,z1],[X0,q,z1],[X0,p,z1],[X1,p,z1],c,f);S.quad([X0,q,z1],[X0,q,z0],[X0,p,z0],[X0,p,z1],c,f);S.quad([X1,q,z0],[X1,q,z1],[X1,p,z1],[X1,p,z0],c,f)}
 for(let i=0;i<150;i++){const x=mix(X0,X1,r()),z=ZB*r();if(z<z1+4&&z>z0-4)continue;S.add(new T.IcosahedronGeometry(.5+r()*r()*2.2,0),['#7d6546','#a48a64','#6f5a40'][i%3],EARTH,x,.1,z,[r()*3,r()*3,0])}};
/** A lump of soil with a thumb hole on the side that looks at you. */
const clod=(R,o)=>{const n=64,m=48,r=rng(o.seed),ph=Array.from({length:9},()=>r()*6.28),pos=[],idx=[],up=V(0,.72,.7).normalize(),ax=V(1,0,0),ay=up.clone().cross(ax).negate(),p=V();
 for(let j=0;j<=m;j++)for(let i=0;i<n;i++){const th=PI*Math.pow(j/m,1.9),f=i/n*2*PI;p.copy(up).multiplyScalar(Math.cos(th)).addScaledVector(ax,Math.sin(th)*Math.cos(f)).addScaledVector(ay,Math.sin(th)*Math.sin(f));const q=p.clone();
  let k=1+o.lump*(Math.sin(q.x*3.1+ph[0])*Math.sin(q.y*2.7+ph[1])+.6*Math.sin(q.z*5.3+ph[2])*Math.sin(q.x*4.4+ph[3])+.35*Math.sin(q.y*9+ph[4])*Math.sin(q.x*8+ph[5]))+o.grit*(r()-.5)*Math.min(1,th*2);const s=th*R,h=o.hole*Math.exp(-Math.pow(s/o.thumb,4)),lip=.28*Math.min(1,o.hole)*Math.exp(-Math.pow((s-o.thumb*1.35)/.4,2));
  pos.push(q.x*(R*k-h+lip)*1.12,Math.max(-R*.62,q.y*(R*k-h+lip)*o.flat),q.z*(R*k-h+lip))}
 for(let j=0;j<m;j++)for(let i=0;i<n;i++){const a=j*n+i,b=j*n+(i+1)%n,c=a+n,d=b+n;idx.push(a,b,c,b,d,c)}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();return g};

/* ---------- the site ---------- */
G.dgSite=()=>{const R={},now={scene:'mark',open:0,table:'soil',read:0,x:0,d:60,w:48,r:0,v:0,L:220,soil:'B',type:null,plan:null,box:0,band:0,ladder:0,pipe:0,rod:0,shore:null,fill:0,garage:0,pin:0,truck:null,bars:0,crumbs:0,heap:null,ditch:0,pump:0,hose:null,wet:0,flow:0,only:0,check:null,rim:0,meter:0,gate:null,a:null,b:null,e:null};
 const keep=q=>{q.group.userData.keep=true;return q.group},SC={};
 const g=Rig.gear((k,part)=>{
  const scene=n=>{const q=k.at(0,0,0);SC[n]=keep(q);return q};
  /* paint and flags before the dig */
  {const s=scene('mark'),W=['paint',{color:'#f3f2ec',rough:.8}],pl=s.part('dgPaint');R.lines=keep(pl);for(const x of [-20,20])for(let i=0;i<13;i++)B(pl,W,x-1.6,x+1.6,.1,.5,-446+i*32,-424+i*32,{r:.1});B(pl,W,-20,20,.1,.5,-448,-444.8,{r:.1});
   const row=(n,t,c,z,xs)=>{const q=s.part(n);for(const x of xs){q.cyl('steel',.35,30,x,15,z,{seg:8});q.box(['plastic',{color:c}],15,10,.3,x+7.8,25,z,{r:.05,s:1});q.print(P.dgFlag(t,c),14.4,9.6,x+7.8,25,z+.25);B(q,['paint',{color:c,rough:.8}],x-14,x+14,.1,.5,z-1.6,z+1.6,{r:.1})}};
   row('dgWater','WATER','#1f66b0',-205,[-190,-110,-42,40,112,186]);row('dgGas','GAS','#c79a00',-330,[-190,-110,-42,40,112]);
   const l=s.part('dgLid',-66,0,-96),IR=['castIron',{color:'#7a4a2e'}];R.lid=keep(l);l.lathe(IR,[[0,2.2],[7.4,2.2,.3],[7.6,1.3],[9.4,1.3,.3],[9.8,0]],0,0,0,{seg:40});for(let i=0;i<5;i++)B(l,['castIron',{color:'#5d3622'}],-5.6+i*2.6,-4.4+i*2.6,2.1,2.7,-4.6,4.6,{r:.1});l.cyl(DARK,.9,.5,0,2.6,6,{seg:12});l.cyl(['paint',{color:'#8d8c86'}],13,.8,0,.2,0,{seg:36});
   const o=s.part('dgOld');R.old=keep(o);o.cyl(['castIron',{color:'#6d4630'}],4,150,0,-29,-70,{axis:'x',seg:26});for(const x of [-9,9])o.sleeve(['castIron',{color:'#5d3a27'}],5,5,1,x*2,-29,-70,{axis:'x',seg:26});
   const b=s.part('dgBeam');R.beam=keep(b);B(b,PINE,-62,62,3.4,9,-73,-67,{r:.3});for(const x of [-52,52])B(b,PINE,x-3,x+3,0,3.4,-82,-58,{r:.2});for(const x of [-11,11])b.tube(['cloth',{color:'#e07a1f'}],[[x,9.4,-73.4],[x,9.4,-66.6],[x,-20,-64.8],[x,-33.4,-66],[x,-33.4,-74],[x,-20,-75.2],[x,9.4,-73.4]],.7,{bend:2,seg:8})}

  /* the digger, bucket on the ground */
  {const s=k.at(228,0,-330,[0,2.5,0]);R.digger=keep(s);const d=s.part('dgDigger');R.dig=d;DIGGER(d)}

  /* a table for soil and for papers */
  {const s=scene('table'),t=s.part('dgTable',0,0,-70);B(t,PINE,-52,52,33,34.4,-18,18,{r:.3});for(const x of [-44,44])for(const z of [-14,14])t.tube(STEEL,[[x,0,z*1.1],[x*.94,33,z]],1,{seg:10});for(const x of [-43,43])t.cyl(STEEL,.8,28,x,9,0,{axis:'z',seg:10});
   const so=s.at(0,34.4,-70);R.tsoil=keep(so);const tray=(q,x)=>{q.box(['aluminum'],27,.6,22,x,.3,-3,{r:.2});for(const z of [-13.6,7.6])q.box(['aluminum'],27,1.8,.6,x,.9,z,{r:.1});for(const e of [-13.2,13.2])q.box(['aluminum'],.6,1.8,21,x+e,.9,-3,{r:.1})};
   R.clods={};for(const [n,x,c1,c2,ls] of [['B',-32,'It goes in.','You have to push.',['firm','more than ½ ton','less than 1½']],['C',0,'It slides in deep.','Easy.',['weakest','½ ton or less','each square foot']],['A',32,'Only a dent.','Pushed very hard.',['strongest','1½ tons or more','each square foot']]]){const q=so.part('dgClod'+n);tray(q,x);R.clods[n]=q.group;for(const [i,m] of [[0,P.dgCard(c1,c2)],[1,P.dgLetter(n,ls)]]){const c=q.at(x,-16,19.4,[-.1,0,0]);keep(c);(R.cards||(R.cards=[[],[]]))[i].push(c.group);c.print(m,28,14.8,0,7,.4)}q.at(x,-16,19.4,[-.1,0,0]).box(['paper',{color:'#f4f2ea'}],28.4,15.2,.3,0,7,.1,{r:.05,s:1})}
   const pp=s.at(0,34.4,-70);R.tplans=keep(pp);[0,1,2,3].forEach((n,i)=>{const q=pp.part('dgDoc'+(n+1),-37.5+i*25,.3,0,[0,[.05,-.03,.02,-.06][i],0]);q.print(P.dgDoc(n),23,29.8,0,.1,0,[-PI/2,0,0]);for(const x of [-9.6,9.6])q.box(['concrete',{color:'#8d8578'}],2.6,1.3,2,x,.6,-15.2,{r:.5})})}

  /* everything that can stand in and around a trench. The whole group moves with it. */
  {const s=scene('trench'),gr=['paint',{color:'#2f7d4c',rough:.5}];R.tr=s.group;
   const bx=s.part('dgBox');R.box=keep(bx);for(const [z0,z1] of [[-110,-4],[-218,-112]]){for(const e of [-1,1]){B(bx,gr,e*24.5-1.4,e*24.5+1.4,0,96,z0,z1,{r:.4});for(let i=0;i<5;i++)B(bx,['paint',{color:'#276a40'}],e*22.9-.7,e*22.9+.7,10+i*17,14+i*17,z0+3,z1-3,{r:.2});for(const z of [z0+6,z1-6])for(const y of [84])bx.sleeve(DARK,3.6,5,.8,e*21.1,y,z,{axis:'x',seg:20})}for(const z of [z0+6,z1-6])bx.cyl(YEL,2.5,43,0,84,z,{axis:'x',seg:20})}
   const bd=s.part('dgBox');R.band=keep(bd);for(const [z0,z1] of [[-110,-4],[-218,-112]])for(const e of [-1,1])B(bd,YEL,e*24.5-1.7,e*24.5+1.7,78,96.2,z0-.2,z1+.2,{r:.3});
   const p=s.part('dgPipe');R.pipe=keep(p);p.cyl(['plastic',{color:'#3f8f5a',rough:.4}],3.2,190,0,3.4,-104,{axis:'z',seg:22});for(const z of [-50,-150])p.sleeve(['plastic',{color:'#357a4c',rough:.4}],3.9,6,.8,0,3.4,z,{axis:'z',seg:22});
   const l=s.part('dgLadder');R.ladder=keep(l);ladder(l,118);
   const rod=s.part('dgRod');R.rod=keep(rod);rod.print(P.dgRod(),15,120,0,-60,1.4);B(rod,PINE,-8.2,8.2,-120.6,.6,.2,1.2,{r:.2});
   /* stakes and lines for the top edges */
   R.stakes=[-1,1].map(e=>{const q=s.part('dgPlan');keep(q);q.box(PINE,3,44,3,0,21,-3,{r:.2});q.print(P.dgStake('TOP'),13,13,0,36,-.6);q.box(['paint',{color:'#b3261c'}],13.6,13.6,.8,0,36,-1.2,{r:.2});for(let i=0;i<7;i++)B(q,['paint',{color:'#f3f2ec',rough:.8}],-1.8,1.8,.1,.6,-232+i*32,-210+i*32,{r:.1});return q.group});
   const bt=s.part('dgBottom');R.bottom=keep(bt);for(const x of [-24,24])for(let i=0;i<7;i++)B(bt,['paint',{color:'#1f66b0',rough:.8}],x-1.4,x+1.4,.1,.6,-226+i*32,-210+i*32,{r:.1});bt.print(P.dgBelow(),44,20.6,0,1,-14,[-PI/2+.35,0,0]);
   /* timber shores: three levels */
   {const W=['wood',{color:'#c2935a'}],q=s.part('dgBoards');R.boards=keep(q);for(let i=0;i<9;i++)for(const e of [-1,1])B(q,W,e*20.9-.9-(e>0?0:0),e*20.9+.9-(e>0?0:0),0,104,-14-i*24,-2.6-i*24,{r:.2});R.levels=[['dgLow',18],['dgMid',50],['dgTop',82]].map(([n,y])=>{const b=s.part(n,0,y,0);keep(b);for(const e of [-1,1])B(b,['wood',{color:'#a97a45'}],e*17-2.9,e*17+2.9,-3,3,-208,-1.6,{r:.3});for(const z of [-12,-76,-140,-200]){b.cyl(['paint',{color:'#d8502a',rough:.45}],2.3,26,0,0,z,{axis:'x',seg:20});for(const e of [-1,1])b.cyl(STEEL,3.6,1.2,e*13.4,0,z,{axis:'x',seg:20});b.cyl(STEEL,1.5,8,5,0,z+2.6,{axis:'y',seg:10})}return b.group});R.fill=keep(s.part('dgFill'))}
   /* a big board behind the trench */
   const ty=s.part('dgType');R.type=keep(ty);for(const x of [-34,34])B(ty,PINE,x-1.8,x+1.8,0,84,-3.6,0,{r:.2});B(ty,PINE,-41,41,36,84,-.2,1,{r:.3});R.types={};for(const t of ['?','A','B','C']){const m=ty.at(0,0,0);R.types[t]=keep(m);m.print(P.dgType(t),80,44.8,0,60,1.3)}
   R.crumbs=keep(s.part('dgCrumbs'));R.heap=keep(s.part('dgHeap'));
   const w=s.part('dgWet');R.water=keep(w);w.box(WATER,100,1,1,0,-.5,0,{r:.02,s:1});
   /* the pump: it stands 7 feet back */
   {const q=s.part('dgPump',112,0,-128);R.pump=keep(q);for(const z of [-9,9])B(q,DARK,-20,20,0,2,z-1.4,z+1.4,{r:.4});for(const x of [-19,19])q.tube(DARK,[[x,1,-9],[x,24,-9],[x,24,9],[x,1,9]],1,{bend:3,seg:10});for(const z of [-9,9])q.cyl(DARK,1,38,0,24,z,{axis:'x',seg:10});q.box(['paint',{color:'#d8502a',rough:.4}],17,13,14,8,10,0,{r:1.6,s:3});q.box(BLK,14,3,11,8,18,0,{r:.8});q.lathe(['castIron',{color:'#4c5a63'}],[[0,5],[6,5,1],[8,3,1],[8,-3,1],[6,-5,1],[0,-5]],-9,10,0,{axis:'x',seg:32});q.cyl(DARK,2.4,6,-15.4,10,0,{axis:'x',seg:18});q.cyl(DARK,2.4,6,-9,19,0,{seg:18});
    const h=s.part('dgPump');R.suck=keep(h);h.tube(['plastic',{color:'#3a7d52'}],[[96,10,-128],[70,5,-130],[44,14,-132],[26,14,-132],[17,4,-132],[15,-30,-132],[12,-68,-132]],2.3,{soft:true,steps:36,seg:14});h.cyl(DARK,3,7,12,-68,-132,{seg:16});R.line=keep(s.part('dgPump'))}
   /* the morning check */
   {const q=s.part('dgRim'),W=['paint',{color:'#f3f2ec',rough:.8}];R.rim=keep(q);for(const e of [-1,1]){for(let i=0;i<8;i++)B(q,W,e*50-1.7,e*50+1.7,.1,.6,-246+i*31,-220+i*31,{r:.1});q.box(GHOST,26,2,240,e*39,1,-122)}for(let i=0;i<3;i++)B(q,W,-44+i*31,-18+i*31,.1,.6,-246,-242.6,{r:.1});
    const po=s.part('dgMeter');R.meter=keep(po);for(const [x,z] of [[-34,-70],[34,-70],[0,-108]])po.tube(STEEL,[[x,0,z],[0,62,-82]],1.1,{seg:10});po.cyl(DARK,2.6,3,0,62,-82,{seg:20});po.cyl(['cloth',{color:'#f0ede0'}],.35,94,0,14,-82,{seg:8});po.box(YEL,8,11,5,0,-38,-82,{r:.9});po.box(BLK,8.8,2,5.6,0,-43.4,-82,{r:.6});po.box(['paint',{color:'#1c2a22'}],6,4.4,.3,0,-35.6,-79.4,{r:.1});
    const gt=s.part('dgGate',0,0,-262);R.gate=keep(gt);const c=gt.at(0,0,0);R.gate0=keep(c);barricade(c,58,P.dgKeep());const o=gt.at(64,0,-22,[0,-.9,0]);R.gate1=keep(o);barricade(o,58,P.dgOpen());
    const sh=s.part('dgSheet',94,0,-56);R.sheet=keep(sh);for(const x of [-20,20])B(sh,PINE,x-1.4,x+1.4,0,74,-4,-1.4,{r:.2});B(sh,PINE,-24,24,18,78,-1.4,0,{r:.3});R.ticks=[0,1,2,3,4].map(n=>{const m=sh.at(0,0,0);m.print(P.dgSheet(n),44,56,0,48,.3);return keep(m)})}
   /* barricades along the street */
   {const q=k.at(0,0,0),b=q.part('dgBars');R.bars=keep(b);for(const z of [-40,-112,-184,-256])barricade(b.at(308,0,z,[0,PI/2,0]),58)}}

  /* the footing of the garage, where the ground is cut */
  {const f=k.part('dgFoot'),c=['concrete',{color:'#b7b5ae'}];R.foot=keep(f);const f2=k.part('dgStem');R.foot2=keep(f2);B(f2,c,-640,-316,-28,8,-6,.9,{r:.3});for(const [q,a,b] of [[f,-368,-306],[f2,-650,-368]])B(q,c,a,b,-36,-28,-9,1.4,{r:.1});const p=k.part('dgPin'),p2=k.part('dgPins');R.pin=keep(p);R.pin2=keep(p2);for(const [p1,x] of [[p,-322],[p2,-404],[p2,-486]])B(p1,['concrete',{color:'#cfcdc5'}],x-15,x+15,-88,-36,-8,1.8,{r:.4})}

  /* the dump truck on the street */
  {const q=k.part('dgTruck',404,1,0,[0,-PI/2,0]);R.truck=keep(q);TRUCK(q)}

  /* three bridges over a trench */
  {const s=scene('cross'),{z0,z1,d}=CROSS,gr=['paint',{color:'#2f7d4c',rough:.5}],m=s.part('dgShield',0,-d,0);for(const [a,b] of [[-296,-72],[-70,70],[72,296]]){for(const z of [z0+3,z1-3])B(m,gr,a,b,0,d+3,z-1.4,z+1.4,{r:.4});for(const x of [a+8,b-8])m.cyl(YEL,2.5,CROSS.z1-CROSS.z0-7,x,d-16,(z0+z1)/2,{axis:'z',seg:20})}m.cyl(['plastic',{color:'#3f8f5a',rough:.4}],3.2,580,0,3.4,(z0+z1)/2,{axis:'x',seg:20});
   const Z0=z0-26,Z1=z1+26,y=10.4,rest=q=>{for(const z of [Z0+7,Z1-7])B(q,PINE,-22,22,0,7.6,z-5,z+5,{r:.3})};
   const a=s.part('dgPlank',-140,0,0);for(const z of [Z0+7,Z1-7])B(a,PINE,-12,12,0,7.6,z-5,z+5,{r:.3});B(a,PINE,-6,6,7.6,9.2,Z0,Z1,{r:.2});
   const deck=q=>{rest(q);for(const x of [-16,0,16])B(q,PINE,x-1.6,x+1.6,7.6,y,Z0+1,Z1-1,{r:.2});for(let i=0;i<13;i++)B(q,PINE,-19,19,y,y+1.5,Z0+i*8+.2,Z0+i*8+7.8,{r:.2})};
   const b=s.part('dgDeck',0,0,0);deck(b);const c=s.part('dgBridge',140,0,0);deck(c);const top=y+1.5;for(const e of [-1,1]){for(const z of [Z0+3,(Z0+Z1)/2,Z1-3])B(c,YEL,e*20.6-1.5,e*20.6+1.5,y-3,top+42,z-1.7,z+1.7,{r:.2});for(const h of [40.4,20])B(c,YEL,e*18.4-.7,e*18.4+.7,top+h-1.7,top+h+1.7,Z0,Z1,{r:.2});B(c,PINE,e*18.2-.7,e*18.2+.7,top,top+4,Z0,Z1,{r:.2})}R.bad=[a.group,b.group];for(const q of [a,b,c])keep(q)}
 },{});
 const S=g.userData;S.refs=R;S.now=now;
 const loose=(name,build)=>{const o=new T.Group();o.name=name;o.userData.part=name;o.userData.keep=true;o.add(Rig.gear(build));g.add(o);return o};
 R.nozzle=loose('dgHose',k=>{k.cyl(['aluminum'],3.1,9,0,4,0,{axis:'z',seg:24});k.sleeve(DARK,3.7,3,.9,0,4,4,{axis:'z',seg:24});k.box(YEL,9,1.6,3,0,.8,0,{r:.3})});
 {const st=Rig.gear(k=>k.tube(['glass',{color:'#8a7a55',clear:.35,rough:.15}],[[0,4,4],[0,3,10],[0,-8,16]],2.2,{soft:true,steps:14,seg:12}));R.jet=st;R.nozzle.add(st)}
 const man=(n,o)=>{const m=worker(n,o);g.add(m);return m};
 R.a=man('dgA',{color:'#4a5c6e',vest:'#e8701c',hat:'#e8b21d',skin:'#d9b08c',hair:'#7a4526',cut:'tail',fine:.45});R.b=man('dgB',{color:'#6b4a3a',vest:'#c9e01f',hat:'#f1f0ea',skin:'#5b3a28',hair:'#17120f',cut:'short',look:[-.2,.05],fine:.45});R.e=man('dgE',{color:'#3f566b',vest:'#c9e01f',hat:'#2b6f8a',skin:'#a87450',hair:'#1d1713',cut:'bun',pose:'hips',look:[.1,.1],fine:.45});

 /* soil. Poured when the place has given its lamps. */
 let mat=null,poured='',earth=null;const pourTo=(o,make,seed=9)=>{const p=pile(seed);make(p);const m=p.mesh(()=>mat);m.castShadow=true;if(o)o.add(m);return m};
 S.ground=place=>{mat=pileMat(place.L);earth=new T.Group();earth.name='dgGround';earth.userData.part='dgGround';earth.userData.keep=true;earth.scale.setScalar(1/12);g.add(earth);
  pourTo(R.heap,p=>heap(p,0,0,44,70,36,21,{clods:90}));pourTo(R.crumbs,p=>{heap(p,0,0,8,26,7,33,{clods:40,color:'#80492f',size:.9})});
  pourTo(R.fill,p=>p.box(-21.9,21.9,0,1,-216,.3,'#86643f',{...EARTH}),4);{const p=pile(5),r=p.r;for(let i=0;i<120;i++)p.add(new T.IcosahedronGeometry(.8+r()*2,0),['#7a5a39','#94714a','#6b4d31'][i%3],{...EARTH,vary:.1},(r()-.5)*36,.2,-4-r()*204,[r()*3,r()*3,0]);R.fillTop=p.mesh(()=>mat);R.fill.add(R.fillTop)}
  const dark=(x,y,z,R0,f)=>(X,Y,Z)=>clamp((Math.hypot((X-x)/1.12,(Y-y)/f,Z-z)/R0-.4)*2.4,.2,1);
  for(const [n,x,c,o] of [['B',-32,'#8f6a42',{seed:5,lump:.075,grit:.03,hole:1.7,thumb:1,flat:.86}],['C',0,'#c9a566',{seed:9,lump:.05,grit:.1,hole:4.6,thumb:1.05,flat:.7}],['A',32,'#94502f',{seed:3,lump:.1,grit:.012,hole:.5,thumb:1,flat:.92}]])pourTo(R.clods[n],p=>{p.add(clod(7.4,o),c,{...EARTH,bump:n==='A'?.25:.7,mottle:n==='A'?.25:.5,shade:dark(x,5.2,-3,7.4,o.flat)},x,5.2,-3);const r=p.r,N=n==='C'?70:n==='B'?16:5;for(let i=0;i<N;i++){const a=r()*6.28,q=7+r()*4.6;p.add(new T.IcosahedronGeometry(.16+r()*r()*.6,0),c,{...EARTH,vary:.15},x+Math.cos(a)*q,.8,-3+Math.sin(a)*q*.8,[r()*3,r()*3,0])}},6);
  poured='';S.set()};
 S.cut=()=>now.scene==='trench'||now.scene==='mark'&&!!now.open;
 /** Draw the loose hose from the pump to its end. */
 S.pull=()=>{const p=R.nozzle.position,a=V(103,22,-128),e=V(p.x*12,p.y*12+4,p.z*12-4),m=a.clone().lerp(e,.5);m.y=2.6;const pts=[a,V(103,30,-126),V(mix(103,e.x,.25),4,mix(-128,e.z,.12)),V(m.x,2.6,m.z),V(mix(m.x,e.x,.7),2.6,Math.min(e.z-10,mix(m.z,e.z,.6))),V(e.x,Math.max(2.6,e.y),e.z-6),e];for(const c of R.line.children.slice()){R.line.remove(c);c.geometry.dispose()}const q=new T.Mesh(form.tube(pts,2.3,{soft:true,steps:46,seg:12,caps:false}),Rig.skin('plastic',{color:'#2f6db3'}));q.castShadow=true;R.line.add(q)};
 S.set=(v={})=>{Object.assign(now,v);const n=now,is=q=>n.scene===q,X=n.x;for(const q in SC)SC[q].visible=q===n.scene;R.tr.position.x=X;
  if(mat){const list=is('trench')?[{x:X,w:n.w,d:n.d,r:n.r,v:n.v,L:n.L},...(n.ditch?[{x:262,w:14,d:14,r:12,v:0,L:460}]:[])]:is('mark')&&n.open?[{x:0,w:44,d:48,r:0,v:0,L:120}]:[],key=n.scene+n.soil+JSON.stringify(list)+S.cut();if(key!==poured){poured=key;for(const m of earth.children)m.geometry.dispose();earth.clear();const m=pourTo(earth,p=>is('cross')?cross(p,SOILS[n.soil]):strip(p,list,SOILS[n.soil]),7);m.userData.loose=true}}
  R.digger.visible=is('mark')||is('table');R.foot2.visible=R.foot.visible=!!n.garage;R.pin2.visible=R.pin.visible=!!n.pin;R.truck.visible=n.truck!==null;if(n.truck!==null)R.truck.position.z=-200-n.truck;R.bars.visible=!!n.bars;
  if(is('mark')){R.old.visible=R.beam.visible=!!n.open;R.lines.visible=!n.open}
  if(is('table')){R.tsoil.visible=n.table==='soil';R.tplans.visible=!R.tsoil.visible;R.cards.forEach((l,i)=>{for(const c of l)c.visible=i===(n.read?1:0)})}
  if(is('cross'))for(const q of R.bad)q.visible=!n.only;
  if(is('trench')){const e=n.w/2+n.r;R.box.visible=!!n.box;R.box.position.y=R.band.position.y=-n.d;R.box.scale.y=R.band.scale.y=(n.box||96)/96;R.band.visible=!!(n.box&&n.band);R.pipe.visible=!!n.pipe;R.pipe.position.y=-n.d;R.ladder.visible=!!n.ladder;{const f=(n.d+6)/4;R.ladder.position.set(0,-n.d,-n.L+4+f);R.ladder.rotation.x=-Math.atan2(f,n.d+6)}
   R.rod.visible=!!n.rod;R.rod.position.set(e+16,0,0);
   R.stakes.forEach((q,i)=>{q.visible=n.plan!==null;q.position.x=(i?1:-1)*(n.plan||0)*6});R.bottom.visible=n.plan!==null&&n.d<.5;
   const sh=n.shore!==null;R.boards.visible=sh&&n.shore<3;R.boards.position.y=-n.d;R.levels.forEach((q,i)=>{q.visible=sh&&n.shore<=i;q.position.y=-n.d+[18,50,82][i]});R.fill.visible=n.fill>0;R.fill.position.y=-n.d;if(R.fillTop){R.fill.children[0].scale.y=Math.max(.5,n.fill);R.fillTop.position.y=n.fill}
   R.type.visible=n.type!==null;R.type.position.set(0,0,-n.L-n.r-26);for(const t in R.types)R.types[t].visible=t===n.type;
   R.crumbs.visible=!!n.crumbs;R.crumbs.position.set(n.w/2-7,-n.d,-60);R.heap.visible=!!n.heap;if(n.heap)R.heap.position.set(n.heap[0],0,n.heap[1]);
   R.water.visible=n.wet>0;R.water.position.set(0,-n.d+n.wet,-n.L/2);R.water.scale.set((n.w-.6)/100,Math.max(.1,n.wet-.1),n.L-1);
   R.pump.visible=R.suck.visible=R.line.visible=!!n.pump;R.rim.visible=!!n.rim;R.meter.visible=!!n.meter;R.gate.visible=n.gate!==null;R.gate0.visible=!n.gate;R.gate1.visible=!!n.gate;R.sheet.visible=n.check!==null;R.ticks.forEach((q,i)=>q.visible=i===n.check)}
  R.nozzle.visible=is('trench')&&!!n.hose;R.jet.visible=!!n.flow;if(n.hose){R.nozzle.position.set(...n.hose);if(n.pump)S.pull()}
  for(const q of ['a','b','e']){R[q].visible=!!n[q];if(n[q]){R[q].position.set(n[q][0]/12,0,n[q][1]/12);R[q].rotation.y=n[q][2]}}
  return S};
 S.set();return g};

/* ---------- the garage, the street and the yard ---------- */
const hills=()=>{const W=2048,Hh=512,c=document.createElement('canvas');c.width=W;c.height=Hh;const g=c.getContext('2d'),r=rng(77),Y=d=>Hh-(d+6)/40.1*Hh,ridge=(lo,hi,n,color,seed)=>{const q=rng(seed),a=Array.from({length:6},(_,i)=>[2+i*n,q()*6.28,1/(1+i*.9)]);g.fillStyle=color;g.beginPath();g.moveTo(0,Hh);for(let x=0;x<=W;x+=3){let v=0,s=0;for(const [f,p,k] of a){v+=k*Math.abs(Math.sin(x/W*PI*f+p));s+=k}g.lineTo(x,Y(lo+(hi-lo)*v/s))}g.lineTo(W,Hh);g.fill()};
 ridge(1.2,6.4,1.5,'#a6b6c1',15);ridge(.8,4.2,2.6,'#8f9d92',19);ridge(.5,2.6,3.4,'#7f8a69',24);for(let i=0;i<240;i++){const x=r()*W,s=5+r()*13;g.fillStyle=['#55694a','#64764f','#4c5f45'][i%3];g.beginPath();g.arc(x,Y(.2+r()*.6),s,0,7);g.fill()}
 const h=g.createLinearGradient(0,Y(2.2),0,Y(-.3));h.addColorStop(0,'rgba(170,160,140,0)');h.addColorStop(1,'rgba(166,154,132,1)');g.fillStyle=h;g.fillRect(0,Y(2.2),W,Hh);g.fillStyle='#a69a84';g.fillRect(0,Y(-.3),W,Hh);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=T.MirroredRepeatWrapping;t.anisotropy=8;t.minFilter=T.LinearMipmapLinearFilter;return t};
Rig.places.dgSite=()=>{
 const L=lampSet(),root=new T.Group(),Pl={L,pieces:[],group:root,night:.5,look:{...Rig.LOOKS.desert,sky:'#5b93c6',haze:'#bccbd3',under:'#9a8a70',skyline:hills()}};root.scale.setScalar(1/12);const F=n=>n/12;
 L.uHub.value.set(F(40),F(330),F(-120));L.uPool.value.set(30,100,.72);L.uDeep.value.set(80,430);L.uHaze.value.set('#a69a84');
 const piece=(name,box,...m)=>{const q=new T.Group();q.name=name;for(const x of m)q.add(x);root.add(q);Pl.pieces.push({name,g:q,box,k:0,want:0})},mat=()=>pileMat(L),far=5000,GRASS='#8a8f5c',TAR='#55585a',CURB='#b9b7af';
 const flat=(S,x0,x1,z0,z1,y=0,c=DIRT)=>S.quad([x0,y,z1],[x1,y,z1],[x1,y,z0],[x0,y,z0],c,EARTH);
 const street=(S,z0,z1)=>{S.box(330,620,-6,.7,z0,z1,TAR,{is:'concrete',bev:0,mottle:.12,bump:.2});for(const x of [322,620])S.box(x,x+8,-8,5,z0,z1,CURB,{is:'concrete',bev:.5});const n=Math.min(40,Math.floor((z1-z0)/120));for(let i=0;i<n;i++)S.box(472.5,477.5,.6,1,z1-90-i*120,z1-20-i*120,'#e3b341',{is:'paint',bev:0})};
 {const S=pile(31);flat(S,-far,X0,-far,0);flat(S,X1,330,-far,0);flat(S,X0,X1,-far,ZB);flat(S,620,far,-far,0,0,GRASS);street(S,-far,0);
  /* the pit in front of the cut, only seen while the front is away */for(const [p,q,c] of SOILS.B){const f={...EARTH,bump:.35,mottle:.3};S.quad([-900,q,1100],[-900,q,0],[-900,p,0],[-900,p,1100],c,f);S.quad([900,q,0],[900,q,1100],[900,p,1100],[900,p,0],c,f);S.quad([900,q,1100],[-900,q,1100],[-900,p,1100],[900,p,1100],c,f)}flat(S,-900,900,0,1100,BOT,'#6b5a45');flat(S,-far,-900,0,far);flat(S,900,far,0,far,0,GRASS);flat(S,-900,900,1100,far);
  piece('ground',null,S.mesh(mat))}
 {const S=pile(32),r=S.r;flat(S,-900,330,0,1100);flat(S,620,900,0,1100,0,GRASS);street(S,0,1100);for(let i=0;i<150;i++)S.add(new T.IcosahedronGeometry(.6+r()*r()*2.4,0),['#7d6546','#a48a64','#6f5a40'][i%3],EARTH,mix(-420,310,r()),.1,r()*420,[r()*3,r()*3,0]);piece('front',null,S.mesh(mat))}
 /* the garage next door */
 {const S=pile(51),x0=-640,x1=-318,z0=-300,z1=-6,wall='#b9c4bd',trim='#f0eee6',mx=(x0+x1)/2;S.box(x0,x1,8,118,z0,z1,wall,{is:'paint',bev:.4});for(let y=16;y<118;y+=9){S.box(x0-.4,x1+.5,y,y+.8,z0-.4,z1+.5,'#9aa69e',{is:'paint',bev:0})}for(const x of [x0,x1-5])S.box(x-.8,x+5.8,8,118,z1-5,z1+1,trim,{is:'paint',bev:.2});S.box(x1-5,x1+.9,8,118,z0-1,z0+5,trim,{is:'paint',bev:.2});
  S.box(mx-98,mx+98,8,96,z1,z1+1.4,trim,{is:'paint',bev:.3});for(let i=0;i<4;i++)for(let j=0;j<4;j++)S.box(mx-92+j*46,mx-50+j*46,11+i*21,29+i*21,z1+1.3,z1+2.2,'#dcd9ce',{is:'paint',bev:.4});
  S.box(x1-.2,x1+1.6,46,86,-190,-140,trim,{is:'paint',bev:.3});S.box(x1+1.2,x1+2,50,82,-186,-144,'#2a3a44',{is:'plastic',rough:.15,bev:.1});
  const e=22,h=196,roof=(s)=>{const a=[s<0?x0-e:x1+e,118-e*.48],b=[mx,h];S.quad(...(s<0?[[a[0],a[1],z1+e],[b[0],b[1],z1+e],[b[0],b[1],z0-e],[a[0],a[1],z0-e]]:[[b[0],b[1],z1+e],[a[0],a[1],z1+e],[a[0],a[1],z0-e],[b[0],b[1],z0-e]]),'#5d5650',{is:'concrete',mottle:.3,bump:.6});S.quad(...(s<0?[[a[0],a[1]-5,z1+e],[b[0],b[1]-5,z1+e],[b[0],b[1],z1+e],[a[0],a[1],z1+e]]:[[b[0],b[1]-5,z1+e],[a[0],a[1]-5,z1+e],[a[0],a[1],z1+e],[b[0],b[1],z1+e]]),trim,{is:'paint'})};roof(-1);roof(1);S.box(x1+e-2,x1+e,102,108,z0-e,z1+e,trim,{is:'paint',bev:.3});
  for(const [z,s] of [[z1,1],[z0,-1]]){const A=[x0,117,z],Bq=[x1,117,z],C=[mx,h-8,z];s>0?S.quad(A,Bq,C,C,wall,{is:'paint'}):S.quad(Bq,A,C,C,wall,{is:'paint'})}
  piece('garage',null,S.mesh(mat))}
 /* houses over the street */
 {const S=pile(61);[[820,-160,'#c9b79a','#6b4f42'],[840,-640,'#a9b7c4','#4c545c'],[820,-1120,'#c4a28f','#5d5650']].forEach(([x,z,c,rf])=>{S.box(x,x+320,0,130,z-280,z,c,{is:'paint',bev:.5});for(const q of [-230,-90])S.box(x-1.5,x+.2,44,96,z+q,z+q+46,'#2a3a44',{is:'plastic',rough:.2,bev:.2});S.box(x-2,x+.2,2,84,z-160,z-122,'#7a3b2c',{is:'paint',bev:.3});const m=z-140;S.quad([x-24,120,z+24],[x+344,120,z+24],[x+344,220,m],[x-24,220,m],rf,{is:'concrete',mottle:.3});S.quad([x-24,220,m],[x+344,220,m],[x+344,120,z-304],[x-24,120,z-304],rf,{is:'concrete',mottle:.3});S.quad([x,128,z-280],[x,128,z],[x,214,m],[x,214,m],c,{is:'paint'})});piece('homes',null,S.mesh(mat))}
 {const S=pile(37),run=(ax,az,bx,bz)=>{const n=Math.round(Math.hypot(bx-ax,bz-az)/120);for(let i=0;i<n;i++){const a=[mix(ax,bx,i/n),mix(az,bz,i/n)],b=[mix(ax,bx,(i+1)/n),mix(az,bz,(i+1)/n)];S.rod(a[0],38,a[1],1.4,78,'y','#a9b2b6',{is:'metal',seg:8});for(const y of [6,40,74])S.pipe([[a[0],y,a[1]],[b[0],y,b[1]]],.8,'#a9b2b6',{is:'metal',seg:6});for(let j=1;j<12;j++){const f=j/12,x=mix(a[0],b[0],f),z=mix(a[1],b[1],f);S.box(x-.16,x+.16,6,74,z-.16,z+.16,'#9aa4a8',{is:'metal',bev:0})}S.box(a[0]-9,a[0]+9,0,5,a[1]-5,a[1]+5,'#b9b4a8',{is:'concrete',bev:.5})}};run(-900,-1000,300,-1000);piece('fence',null,S.mesh(mat))}
 /* a flatbed with a trench box on it, a trailer, a toilet, pipe and dirt */
 {const S=pile(41),y=44,G2='#2f7d4c';S.box(-10,250,36,y,-800,-712,'#6d5a3f',{is:'woodX',bev:.4});S.box(-10,250,28,36,-776,-736,'#2f383e',{is:'coat',bev:.4});S.box(256,330,24,112,-800,-712,'#d8dbd7',{is:'coat',bev:3});S.box(272,326,72,102,-712.5,-711,'#26333c',{is:'plastic',rough:.2,bev:.2});S.box(326,372,24,66,-796,-716,'#d8dbd7',{is:'coat',bev:3});for(const x of [30,82,340])for(const z of [-788,-722])S.rod(x,20,z,20,14,'z','#1f2224',{is:'plastic',seg:22});
  for(const z of [-792,-730])S.box(20,216,y,y+84,z,z+4,G2,{is:'coat',bev:.4});for(const x of [34,202])for(const h of [14,68])S.rod(x,y+h,-759,3,60,'z','#e8b21d',{is:'coat',seg:14});for(let i=0;i<5;i++)S.box(24,212,y+8+i*16,y+11+i*16,-726,-724.6,'#276a40',{is:'coat',bev:.2});
  S.box(-560,-300,22,122,-860,-764,'#c3c7c2',{is:'paint',bev:1});S.box(-566,-294,122,128,-866,-758,'#8d979b',{is:'coat',bev:.6});for(const x of [-520,-390])S.box(x,x+54,62,98,-764,-762.6,'#26333c',{is:'plastic',rough:.2,bev:.1});S.box(-450,-414,24,102,-764,-762.4,'#5c6f79',{is:'coat',bev:.2});S.box(-462,-402,0,22,-764,-726,'#7d7565',{is:'woodX',bev:.3});for(const x of [-540,-320])S.box(x-8,x+8,0,22,-850,-774,'#77736a',{is:'concrete',bev:.3});
  S.box(-240,-196,2,92,-780,-736,'#2f6f9c',{is:'plastic',bev:1.4});S.box(-242,-194,92,98,-782,-734,'#d8ddde',{is:'plastic',bev:2});S.box(-236,-200,10,86,-736,-734.6,'#3a7fae',{is:'plastic',bev:.4});for(const x of [-214])S.box(x-20,x+20,0,2,-778,-738,'#26333c',{is:'plastic',bev:.2});
  for(let i=0;i<7;i++)S.rod(-120+(i%4)*8+(i>3?4:0),4+(i>3?7:0),-640,3.7,150,'z','#3f8f5a',{is:'plastic',seg:12});for(const z of [-690,-590])S.box(-128,-88,-.5,.6,z-2,z+2,'#8a6a42',{is:'woodX',bev:.1});piece('yard',null,S.mesh(mat))}
 {const Q=pile(43),r=Q.r;for(const [x,z,h] of [[-1040,-1160,230],[-420,-1300,210],[120,-1260,240],[720,-1500,220],[1250,-420,210],[-1200,-400,220],[720,-420,150],[730,-900,160]]){Q.rod(x,h*.3,z,4,h*.6,'y','#6b5642',{is:'wood',seg:9,r2:2.6});for(let i=0;i<7;i++){const a=r()*6.28,q=r()*34,s=32+r()*24;Q.add(new T.IcosahedronGeometry(s*h/220,2),['#56713f','#617c47','#4b6538'][i%3],{is:'fluff',bump:.6,vary:.1},x+Math.cos(a)*q,h*.72+(r()-.4)*52,z+Math.sin(a)*q)}}piece('trees',null,Q.mesh(mat))}
 {const m=new T.Mesh(new T.PlaneGeometry(82,46),P.dgSite());m.position.set(-60,46,-996);root.add(m)}
 return Pl};
})();
