/* Rig gear for a training lab, part 3: safety equipment, storage, doors and walls. Inches, front toward +z.
   Wall pieces are built with their back at the wall, so z runs from minus half the depth. */
(function(){
'use strict';
const T=THREE,Rig=window.Rig,PI=Math.PI,Lab=Rig.Lab,{make,ports,prints,bits:B,colors:C,SS,say,plain}=Lab,{form}=Rig;
const ink=['plastic',C.ink],white=['paint','#e8ebeb'],frame=['powder',C.navy];

/* ---------- eyewash and shower, 2.5 x 2 x 7.5 ft ---------- */
make.eyewash=(k,o)=>{
 const h=+(o.height||38),ada=o.model==='ada',y=['gloss',C.yellow],g=['gloss',C.green],z=-7;
 k.cyl(['castIron','#c79a1c'],4.6,1,-6,.5,z,{seg:20});k.rod(y,1.1,85,-6,42.5,z,{seg:12});k.tube(y,[[-6,84,z],[-6,86.4,z],[-6,86.4,6]],1,{bend:2.4,seg:10});
 k.lathe(y,[[1.4,5.6],[1.6,3.6,.3],[5.4,1.6,1.6],[5.6,.1,.2],[0,.2]],-6,80.6,6,{seg:24});k.cyl(SS,5,.2,-6,80.6,6,{seg:22});
 // Pull rod with its triangle
 k.rod(SS,.22,24,2.2,73,z+4);k.tube(SS,[[2.2,61,z+4],[-.8,56,z+4],[5.2,56,z+4],[2.2,61,z+4]],.3,{seg:6,bend:.5});k.rod(SS,.4,8,-2,84.8,z+4,{axis:'x'});
 // Bowl, two soft jets with covers, push paddle
 const bz=ada?3:1.6;k.tube(y,[[-6,h-7,z],[3,h-7,z],[3,h-7,bz],[3,h-4,bz]],.9,{bend:1.6,seg:8});k.lathe(SS,[[0,-3.6],[2,-3.5,.6],[6.6,-.4,1.4],[7,0,.2],[6.7,.1,.1],[6.2,-.3,1.4],[1.8,-3,.6],[0,-3]],3,h-.2,bz,{seg:28});
 for(const q of [-2.3,2.3]){k.rod('brass',.5,2.4,3+q,h-1.2,bz);k.lathe(g,[[0,1.5],[1.2,1.3,.5],[1.3,.1],[0,.1]],3+q,h,bz,{seg:14})}
 k.box(y,4.6,5.4,.5,11.4,h-1.6,bz+2.6,{r:.3,rot:[-.3,0,0]});k.rod('steel',.35,5,9.6,h-3.4,bz+.6,{axis:'x'});k.fine.print('push',3.8,3.8,11.4,h-1.5,bz+2.95,[-.3,0,0]);
 k.tube(['galv'],[[3,h-7.4,bz-1.6],[3,2.4,bz-1.6],[3,2.4,z-4]],.9,{bend:2,seg:8});
 k.box(['plastic','#0f7a45'],14,14,.3,4,102,-11.7,{r:.1});k.print('eyewash',13.4,13.4,4,102,-11.5);if(ada){k.box(['plastic','#1c63b8'],6,6,.3,-9.4,h+16,-11.7,{r:.1});k.print('wheel',5.6,5.6,-9.4,h+16,-11.5)}
};

/* ---------- extinguisher, 1 x .5 x 4 ft ---------- */
make.extinguisher=(k,o)=>{
 const t=o.type||'abc',co=t==='co2',w=t==='water',c=w?SS:['gloss',C.red],r=w?3.4:co?2.7:2.6,H=w?20:co?17:15.4,y=46-H-3.4,z=.4;
 k.bit(['steel',{rough:.45}],2,10,.4,0,y+H*.66,-2.7);k.lathe(c,[[0,H],[r*.5,H-.2,.6],[r,H-2.2,2],[r,.8,.5],[r*.86,0,.3],[0,.1]],0,y,z,{seg:22,steps:3});k.rod('steel',.7,1.6,0,y+H+.6,z);k.box(co||w?ink:'steel',1.1,.5,5.2,0,y+H+2.6,z+.9,{r:.15,rot:[-.2,0,0]});k.box(co||w?ink:'steel',1.1,.5,4.6,0,y+H+1.4,z+1,{r:.15});
 if(!co)k.cyl('brass',.75,.5,-1.1,y+H+1,z+.6,{axis:'z',seg:12});k.fine.ring('steel',.6,.08,1,y+H+2,z,{axis:'x',seg:12});
 if(co){k.wire(ink,[[.9,y+H+1,z],[3,y+H-2,z+.4],[3.2,y+H-7,z+.6]],.4);k.lathe(ink,[[.7,0],[1.9,-7.4,.4],[1.6,-7.4],[.5,0]],3.2,y+H-6.6,z+.7,{seg:14})}else{k.wire(ink,[[.8,y+H+1,z],[3.4,y+H,z+.6],[3.3,y+H*.5,z+1],[2.6,y+H*.3,z+1]],.36);k.rod(ink,.45,2.6,2.6,y+H*.3-1,z+1)}
 k.wrap(w?'extWater':co?'extCO2':'extABC',r+.04,H*.5,0,y+H*.42,z,2);k.box(['plastic','#c5281c'],8,10,.2,0,66,-2.85,{r:.06});k.print('extSign',7.7,9.6,0,66,-2.7);
};

/* ---------- horn and strobe with a pull station, 7.5 ft ---------- */
make.alarm=(k,o)=>{
 k.box(['gloss',C.red],5,6.6,2,0,88,-1.9,{r:.35});for(let i=0;i<4;i++)k.fine.bit(['enamel','#4d0f0a'],3.2,.3,.2,0,86+i*.7,-.86);
 if((o.signal||'both')==='both'){k.box(['glass',{clear:.35}],3.6,2.2,1.5,0,89.6,-.4,{r:.3});k.lamp('#fffaf0',2.6,1.1,.3,0,89.6,-.6,1.5)}k.fine.print('fire',3.4,.8,0,91,-.86);
 k.rod('steel',.42,40,0,68,-2.3);k.box(['gloss',C.red],4.8,5.2,2,0,45,-1.9,{r:.3});k.box(['paint','#f3f4f2'],3,1.1,1.1,0,44.6,-.6,{r:.2});k.print('pull',4,1.3,0,46.7,-.87);
};

/* ---------- gas monitor: a display at eye height and a sensor near the floor ---------- */
make.monitor=k=>{
 k.box(['plastic','#d9dedf'],8,10,3,0,59,-1.4,{r:.5});k.print('gasScreen',6.2,3.6,0,61,.12);for(const [x,c] of [[-2.2,'#46e08a'],[0,'#5a4a1c'],[2.2,'#4d1712']])k.lamp(c,.8,.8,.2,x,57.4,.14,c==='#46e08a'?2.4:1);k.fine.print('gasTag2',6,1.5,0,55.4,.12);
 k.rod('steel',.4,36,2.6,36,-2.4);k.box(['plastic','#d9dedf'],4,5,2.4,2.6,16,-1.6,{r:.4});k.cyl(['steel',{rough:.45}],1.1,1,2.6,12.9,-1.4,{seg:14});k.fine.print('sensor',3.4,1.4,2.6,16.6,-.38);
 k.lathe(['smoked',{color:'#d98b12',clear:.75}],[[0,3.4],[1.5,3,.8],[1.6,0],[0,0]],0,64.2,-1.4,{seg:14});
};

/* ---------- wall shut-off ---------- */
make.shutoff=(k,o)=>{const y=+(o.height||42);k.rod('steel',.4,96-y,0,(96+y)/2,-2.58);k.box(['paint','#8c969b'],6,8,1.6,0,y,-2.2,{r:.3});B.stop(k,0,y,-.7);k.box(['plastic',C.red],10,8,.2,0,y+14,-2.06,{r:.06});k.print('shutSign',9.6,7.6,0,y+14,-1.94)};

/* ---------- electrical panel, 30 in wide, 6 ft to the top ---------- */
make.panel=k=>{
 const g=['paint','#8b959a'];k.box(g,30,58,5.4,0,43,-.3,{r:.35});k.box(['paint','#98a2a6'],27.6,55.4,.5,0,43,2.5,{r:.2});k.box(['paint','#a3acb0'],19,40,.5,0,45,2.9,{r:.2});k.box('chrome',1.1,3.4,.7,7.8,45,3.3,{r:.2});for(const q of [28,62])k.fine.rod('steel',.4,3,-9.6,q,3.1);
 k.print('panelTag',7,4.6,0,58,3.17);k.print('arc',7,5,0,33.4,3.17);for(const x of [-9,-3,4,10])k.rod('steel',x===4?1.1:.75,40,x,92,-1);for(const x of [-9,-3,4,10])k.fine.cyl('steel',x===4?1.5:1.1,.8,x,72.6,-1,{seg:10});
};

/* ---------- fire-rated barrier: painted block, 5 ft high ---------- */
make.barrier=k=>{const c=['block','#b8bfc1'];k.bit(['block','#8f979a'],71.6,59,5.2,0,29.5,0);for(let r=0;r<7;r++)for(let i=0;i<5;i++){const off=r%2,x=off?-36+7.8+i*15.7-(i===0?-3.9:i===4?3.9:0)-7.8+3.9:-28.2+i*15.7-(i===4?3.9:0),w=(off&&(i===0||i===4))||(!off&&i===4)?7.4:15.3;if(Math.abs(x)+w/2>36.1)continue;k.bit(c,w,7.6,5.8,x,4+r*8,0)}k.box(['concrete','#a2a9ab'],72,2.4,6,0,58.8,0,{r:.3});for(const s of [1,-1])k.print('barrierTag',12,5,18,46,s*2.96,s<0?[0,PI,0]:0)};

/* ---------- spill and first-aid ---------- */
make.firstaid=k=>{
 k.box(white,15,17,5.4,0,56,-6.2,{r:.6});k.print('firstAid',12,12,0,56,-3.46);k.fine.rod('steel',.3,3,5.8,49.2,-3.3,{axis:'x'});
 k.lathe(['plastic',{color:C.yellow,rough:.4}],[[0,28],[8.4,27.8,.6],[8.6,25.6,.3],[8.1,25.4],[7.7,1,.6],[0,.4]],0,0,0,{seg:26});k.wrap('spill',8.02,12,0,14.6,0,1.9);k.tube('steel',[[-8.4,22,0],[-9.6,22,4],[-8.4,22,7]],.25,{seg:6});
};

/* ---------- recovery cart, 2 x 3 x 3.5 ft ---------- */
make.recovery=k=>{
 const c=['powder',C.navy];k.box(c,21,1.4,33,0,6,0,{r:.3});k.box(c,21,1.2,16,0,22,-7.4,{r:.3});for(const x of [-9.8,9.8]){k.tube(c,[[x,6,14.6],[x,6,-15.4],[x,41,-15.4]],.65,{bend:2.4,seg:8});k.rod(c,.6,17,x,14.4,.2);k.cyl('rubber',4.2,1.8,x*1.02,4.2,-12.4,{axis:'x',seg:20,bevel:.4});k.cyl('steel',1.7,2,x*1.02,4.2,-12.4,{axis:'x',seg:12});k.cyl('rubber',2.2,1.2,x*.92,2.2,12.6,{axis:'x',seg:14})}
 k.tube(c,[[-9.8,40,-15.4],[-9.8,41.4,-15.4],[9.8,41.4,-15.4],[9.8,40,-15.4]],.65,{bend:1.4,seg:8});for(const x of [-5,5])k.rod(['rubber'],.95,5,x,41.4,-15.4,{axis:'x',seg:10});
 // The machine: yellow shell, black bumpers, two gauges and two valves
 const m=k.at(0,22.6,-7.4);m.box(['gloss',C.yellow],15.4,11,11.6,0,6.4,0,{r:1.2});for(const x of [-7.6,7.6])m.box(['rubber','#1b2024'],2,12,12.4,x,6.3,0,{r:.8});m.box(['plastic','#20262b'],12,8.6,.6,0,6.6,5.9,{r:.3});m.tube(['rubber','#1b2024'],[[-5.4,11.8,0],[-5.4,14.6,0],[5.4,14.6,0],[5.4,11.8,0]],.7,{bend:1.4,seg:8});
 for(const [x,n,q] of [[-3,'gaugeLow',C.blue],[3,'gaugeHigh',C.red]]){m.cyl('enamel',1.6,.9,x,8.6,6.4,{axis:'z',seg:20,bevel:.1});m.print(n,2.8,2.8,x,8.6,6.9);m.cyl(['plastic',q],.85,1.1,x,4.6,6.7,{axis:'z',seg:10});m.rod('brass',.4,1.6,x*1.5,3.4,6.8,{axis:'z'})}m.fine.print('recoverTag',8.4,2.1,0,1.7,5.84);
 // Tank on its scale
 k.box(['plastic','#2a3238'],13,1.8,13,0,7.6,5,{r:.4});k.box(SS,11.6,.4,11.6,0,8.6,5,{r:.1});k.fine.lamp('#a8e6b0',3,1,.2,0,7.7,11.55,1.2);B.recovery(k,0,8.7,5,.2);
 k.wire(['rubber',{color:C.yellow,rough:.6}],[[4.5,26,-.4],[8,24,6],[6,30,8],[1.3,26.7,5]],.28);k.wire(['rubber',{color:C.blue,rough:.6}],[[-4.5,26,-.4],[-9.6,20,2],[-9.4,12,-4],[-6,8,-11]],.28);k.wire(['rubber',{color:C.red,rough:.6}],[[-1.3,26.7,5],[-6,31,2],[-10.6,26,-3],[-10.6,14,-10]],.28);
};

/* ---------- flammable cabinet, 3.5 x 1.5 x 5.5 ft ---------- */
make.flammable=(k,o)=>{
 const y=['gloss',{color:'#f2b200',rough:.32}];for(const x of [-19,19])for(const z of [-7,7])k.rod('steel',1,2,x,1,z);k.box(y,42,63.4,17,0,33.8,-.4,{r:.4});for(const s of [-1,1])k.box(y,20.2,58.6,.9,s*10.25,33.8,8.4,{r:.25});k.bit(['enamel','#5e4300'],.4,58,.3,0,33.8,8.8);
 k.box(['enamel','#111'],1.4,5,1,1.6,36,9.2,{r:.2});k.cyl('chrome',.5,.4,1.6,34.6,9.8,{axis:'z',seg:10});for(const s of [-1,1])for(const q of [14,34,54])k.fine.rod(y,.55,4,s*20.6,q,8.6);k.print('flammable',36,14,0,50,8.9);k.fine.print('gal'+(o.size||'45'),7,3.6,-14,10,8.9);for(const s of [-1,1])k.fine.cyl('brass',1.5,.6,s*21,60,2,{axis:'x',seg:12});
};

/* ---------- high-pressure cylinders, chained upright ---------- */
const rack=(k,sign)=>{const c=['powder','#4a565e'];k.box(c,30,1.4,18,0,.7,0,{r:.2});for(const x of [-14,14])k.box(c,1.6,44,1.6,x,22.6,-8,{r:.2});for(const q of [16,40])k.box(c,30,1.6,1,0,q,-8.3,{r:.15});for(const q of [16.6,39.4])k.fine.wire(['steel',{rough:.45}],[[-14,q,-7],[-13.6,q-.8,6],[-7,q-1.2,8.4],[7,q-1.2,8.4],[13.6,q-.8,6],[14,q,-7]],.26,{steps:18});k.box(['plastic','#f2f3f1'],15,10,.2,0,51,-8.4,{r:.06});k.print(sign,14.6,9.6,0,51,-8.26)};
make.oxygen=k=>{rack(k,'oxygenSign');[[-9.8,-3.3],[-3.3,3.4],[3.3,-3.3],[9.8,3.4]].forEach(([x,z],i)=>B.bottle(k,x,z,52,4.2,'#1f8a4c','oxygen',(i-1.5)*.2))};
make.fuelgas=k=>{rack(k,'fuelSign');[[-9.6,-3],[-3.2,3.4],[3.2,-3],[9.6,3.4]].forEach(([x,z],i)=>B.bottle(k,x,z,42,4.3,'#8f2a23','acetylene',(i-1.5)*.2))};

/* ---------- refrigerant cage, 4 x 2 x 4 ft ---------- */
make.refrigerant=k=>{
 const c=['powder','#3d4a53'];for(const x of [-23,23])for(const z of [-11,11])k.box(c,1.6,47,1.6,x,23.5,z,{r:.2});for(const q of [3,24,47])for(const [w,d,x,z] of [[46,1.2,0,11],[46,1.2,0,-11],[1.2,22,23,0],[1.2,22,-23,0]])k.box(c,w,1.2,d,x,q,z,{r:.15});for(const q of [3.4,24.4])k.bit(['steel',{rough:.45}],45,.3,21,0,q,0);
 mesh(k,45,43,0,25.4,11.3);mesh(k,45,43,0,25.4,-11.3);for(const s of [-1,1])mesh(k,21,43,s*23.3,25.4,0,[0,PI/2,0]);k.box(c,1.2,43,1.4,0,25.4,11.4,{r:.1});k.box('brass',2,2.6,.9,1.6,26,12.2,{r:.2});
 [['r410a',0],['r32',.2],['r454b',-.2],['r134a',.1]].forEach(([l,t],i)=>B.cylinder(k,-16.6+i*11,24.6,0,l,{turn:t,knob:l==='r410a'||l==='r134a'?'#2f6d43':'#b3372c'}));for(const [x,t] of [[-15,.1],[-1,-.1],[13,.2]])B.recovery(k,x,3.6,0,t);
 k.box(['plastic','#f2f3f1'],18,5,.2,-11,43,11.8,{r:.05});k.print('refSign',17.6,4.7,-11,43,11.95);
};
/** Woven wire: a see-through sheet with the wires drawn on it. */
function mesh(k,w,h,x,y,z,rot,pitch=2){const g=new T.PlaneGeometry(w,h),u=g.attributes.uv;for(let i=0;i<4;i++)u.setXY(i,u.getX(i)*w/pitch,u.getY(i)*h/pitch);k.add(g,'@wire',x,y,z,rot)}
Lab.mesh=mesh;

/* ---------- shelving, 8 x 2 x 7 ft ---------- */
make.shelf=(k,o)=>{
 const c=['powder','#3f6379'],hold=o.holds||'metal';for(const x of [-47,0,47])for(const z of [-11,11])k.box(c,2,84,1.8,x,42,z,{r:.15});const Y=[5,27,48,64];for(const y of Y){k.box(['galv'],93,1.6,22,0,y,0,{r:.15});for(const z of [-11.2,11.2])k.box(['paint','#e08a24'],94,2.6,.9,0,y-.4,z,{r:.12})}
 const R=Rig.rng(7);
 if(hold==='cardboard'){for(const y of Y.slice(0,3))for(let i=0;i<5;i++){const w=15+R()*2.4,h=9+R()*8,x=-37+i*18.6;k.box(['paper',['#b98d5c','#c49a68','#ac7f50'][i%3]],w,h,18,x,y+.8+h/2,R()-.5,{r:.2});k.bit(['paper','#d9c39c'],2,.1,18.1,x,y+.9+h,0);k.fine.bit(['paper','#f3f2ec'],5,3.4,.2,x-3,y+3+h*.4,9.7)}for(let i=0;i<9;i++)k.bit(['media','#eef2f3'],1.9,18,20,-40+i*2.3,Y[3]+9.8,0);for(let i=0;i<9;i++)k.bit(['paper','#3e7fa6'],2,18.4,.6,-40+i*2.3,Y[3]+9.8,10.2);k.box(['paper','#b98d5c'],30,14,18,22,Y[3]+7.8,0,{r:.2})}
 else if(hold==='oil'){for(const y of Y.slice(0,3))for(let i=0;i<7;i++){const x=-41+i*13.4,c2=['#1f4e6e','#8c2f28','#d9dde0','#c78a1e'][(i+Y.indexOf(y))%4];if((i+Y.indexOf(y))%3===0){k.lathe(['paint',c2],[[0,14],[5.2,14,.3],[5.4,13.4],[5.4,.6],[5.2,0,.2],[0,0]],x,y+.8,0,{seg:18});k.fine.wrap('oil',5.45,7,x,y+7.6,0,1.6)}else{k.box(['plastic',c2],6.2,10.4,4,x,y+6,2,{r:.7});k.rod(['plastic','#1c2126'],.9,1,x-1.4,y+11.7,2);k.box(['plastic',c2],6.2,10.4,4,x+.4,y+6,-4.4,{r:.7});k.rod(['plastic','#1c2126'],.9,1,x-1,y+11.7,-4.4)}}k.lathe(['paint','#d9dde0'],[[0,13],[6.2,13,.3],[6,.4],[0,0]],-30,Y[3]+.8,0,{seg:20});k.fine.wrap('oil',6.25,7,-30,Y[3]+7.8,0,1.6)}
 else{Y.slice(0,3).forEach((y,r)=>{for(let i=0;i<6;i++){const x=-39+i*15.6,c2=[C.blue,C.yellow,'#c0452f','#5d6a73'][(i+r)%4],b=k.at(x,y+.8,1);b.bit(['plastic',c2],13.4,.6,18,0,.4,0);for(const s of [-1,1])b.bit(['plastic',c2],.6,7.4,18,s*6.5,3.7,0);b.bit(['plastic',c2],13,7.4,.6,0,3.7,-8.8);b.box(['plastic',c2],13.6,4.4,.8,0,2.2,8.9,{r:.25});b.fine.bit(['paper','#f3f2ec'],5,1.8,.1,0,2.4,9.4);
   const m=['copper','brass','galv'][(i+r)%3];for(let q=0;q<5;q++)b.rod(m,1+R()*.7,3+R()*3,-4.4+R()*8.8,4.4+R()*1.6,-5+R()*10,{rot:[R()*3,R()*3,R()*3],seg:8})}});for(let i=0;i<7;i++)k.rod(i%3?'copper':'galv',.8,88,0,Y[3]+1.7+Math.floor(i/4)*1.4,-4+(i%4)*2.1,{axis:'x',seg:8});B.roll(k,-30,Y[3]+.8,4,7);B.roll(k,-30,Y[3]+2.4,4,7);k.box(['paint','#5d6a73'],14,9,12,28,Y[3]+5.3,2,{r:.4})}
};

/* ---------- tool crib, 10 x 6 x 8 ft ---------- */
make.crib=k=>{
 const c=['powder','#3d4a53'],W=59,D=35;for(const x of [-W,-19,19,W])k.box(c,2,96,2,x,48,D,{r:.2});for(const x of [-W,0,W])k.box(c,2,96,2,x,48,-D,{r:.2});for(const x of [-W,W])k.box(c,2,96,2,x,48,0,{r:.2});for(const q of [1.2,95])for(const [w,d,x,z] of [[118,2,0,-D],[2,70,W,0],[2,70,-W,0]])k.box(c,w,2,d,x,q,z,{r:.15});k.box(c,118,2,2,0,95,D,{r:.15});for(const s of [-1,1]){k.box(c,40,2,2,s*39,1.2,D,{r:.15});k.box(c,40,1.6,1.6,s*39,44,D,{r:.15})}
 for(const s of [-1,1]){mesh(k,38,92,s*39,48,D);mesh(k,68,92,s*W,48,0,[0,PI/2,0])}mesh(k,116,92,0,48,-D);
 // Sliding gate, half open, with a lock
 k.box(c,1.6,88,1.4,-15,46,D+2.4,{r:.1});k.box(c,1.6,88,1.4,-53,46,D+2.4,{r:.1});for(const q of [3,46,89])k.box(c,38,1.6,1.4,-34,q,D+2.4,{r:.1});mesh(k,37,86,-34,46,D+2.4);k.box('brass',2.2,2.8,1,-14,42,D+3.6,{r:.3});
 // Inside: cabinets, a pegboard of tools, a shelf of cases
 for(const x of [-40,-14,14]){k.box(['gloss','#28566e'],24,40,18,x,21,-D+11,{r:.4});for(let i=0;i<5;i++){k.box(['gloss','#326c8a'],22.6,6.6,.6,x,6+i*7.4,-D+20.2,{r:.15});k.fine.box('chrome',14,.7,.7,x,8+i*7.4,-D+20.9,{r:.2})}}k.box(['wood',{color:C.maple}],82,1.4,20,-13,41.8,-D+11,{r:.2});
 k.bit(['wood',{color:'#a98863',streak:[0,.4,0,3]}],100,34,.6,0,68,-D+2.2);const t=k.at(0,68,-D+2.8);
 for(let i=0;i<7;i++){const x=-44+i*6;t.box('chrome',1,9+i*.8,.3,x,2,0,{r:.1});t.ring('chrome',1.2,.35,x,7.4+i*.4,0,{axis:'z',seg:12,thin:5})}for(let i=0;i<5;i++){const x=4+i*4.4;t.rod('steel',.28,8,x,0,0);t.rod(['plastic',[C.red,C.blue,C.yellow][i%3]],.75,4.4,x,6,0)}for(let i=0;i<3;i++)t.bit(['steel',{rough:.45}],14,.5,.3,34,-9+i*5,0);for(let i=0;i<3;i++)t.ring(['gloss',[C.cyan,C.yellow,C.red][i]],3.2,.5,-40+i*11,-9,.4,{axis:'z',seg:18});
 for(const y of [20,48,74])k.box('galv',18,1,52,W-11,y,-4,{r:.1});for(const [y,c2] of [[20.5,C.yellow],[48.5,C.red],[74.5,'#24566e']])for(let i=0;i<3;i++)k.box(['plastic',c2],13,9,13,W-11,y+4.6,-20+i*16,{r:.7});
 B.pump(k,-46,42.5,-D+10,1.2);B.toolbox(k,-14,42.5,-D+10,0);k.print('cribSign',26,6.5,38,86,D+1.3);
};

/* ---------- hand sink, 2 x 2 x 3 ft ---------- */
make.sink=k=>{
 const s=SS;k.box(s,22,1,20,0,33.6,-1.6,{r:.2});k.box(s,22,8,1,0,38,-11.4,{r:.2});for(const x of [-10.4,10.4])k.box(s,1.2,7.4,20,x,30.4,-1.6,{r:.2});k.box(s,22,7.4,1.2,0,30.4,7.8,{r:.2});k.box(s,20,1,18,0,27.4,-1.6,{r:.2});k.box(['stainless',{metal:.62,rough:.46,color:'#8d979d'}],17,.5,14,0,33.9,-.6,{r:.2});
 k.tube('chrome',[[0,36,-10.6],[0,45,-10.6],[0,45,-3],[0,41.6,-3]],.55,{bend:2.6,seg:10});for(const [q,c] of [[-4,C.blue],[4,C.red]]){k.cyl('chrome',.8,1.4,q,38.6,-10.4,{axis:'z',seg:10});k.fine.bit(['plastic',c],.7,.7,.3,q,38.6,-9.6)}
 k.tube('chrome',[[0,27,-1],[0,19,-1],[0,17,-3],[0,19,-6],[0,19,-11.6]],.8,{bend:1.8,seg:8});k.box(white,11,14,5,-3,62,-9.3,{r:.8});k.bit(['paper','#f4f4f0'],8,3,.2,-3,53.8,-8);k.box(white,4.4,8,4,9.4,55,-9.8,{r:.6});k.fine.print('wash',8,4,-3,64,-6.76);
};

/* ---------- doors ---------- */
make.door=(k,o)=>{
 const leaf=o.leaf||'36',two=leaf==='72',w=two?72:leaf==='32'?30:36,H=84,f=['paint','#33505f'],out=o.use!=='room',z=-6;
 for(const s of [-1,1])k.box(f,2.4,H+2,7,s*(w/2+1.2),(H+2)/2,z,{r:.2});k.box(f,w+4.8,2.4,7,0,H+1.4,z,{r:.2});
 for(const s of two?[-1,1]:[1]){const x=two?s*18:0,lw=(two?36:w)-.5,d=k.at(x,0,z+1.4),out2=['paint',out?'#2c7f95':'#6e7f88'];d.box(out2,lw,H-1,1.75,0,(H-1)/2+.6,0,{r:.15});d.box(SS,lw-3,10,.2,0,6.6,1,{r:.05});
  const gx=two?-s*8:lw/2-8;d.box(['enamel','#0d1216'],7.4,28,2,gx,60,0,{r:.1});d.box('smoked',5.6,26,2.1,gx,60,0,{r:.05});
  if(out){d.box(SS,lw-7,2.4,1.6,0,40,1.8,{r:.4});d.box(['plastic','#1b2126'],lw-15,1.4,1.1,0,40,3,{r:.4})}else{d.cyl(SS,1.4,.4,lw/2-3,38,1.1,{axis:'z',seg:14});d.rod(SS,.45,4.4,lw/2-5,38,2.6,{axis:'x'})}
  d.fine.box('aluminum',9,2.4,2.4,two?s*8:-lw/2+7,H-4,2,{r:.3});d.fine.bit('aluminum',10,.4,1,two?s*2:-lw/2+15,H-2.4,3)}
 if(out){k.box(['plastic','#e9ecec'],13,8,2.4,0,H+11,-1.4,{r:.3});k.print('exit',12,7,0,H+11,-.12);k.lamp('#19c46a',12,.3,2,0,H+6.9,-1.4,2)}else k.print('room',8,3.2,two?0:0,H+7,-2.9);
 if(o.use==='main'){k.box(['plastic','#1c63b8'],7,7,.2,w/2+8,58,-2.88,{r:.06});k.print('wheel',6.6,6.6,w/2+8,58,-2.76)}
};

/* ---------- partition ---------- */
make.wall=(k,o)=>{const w=+(o.len||10)*12;k.box(['drywall','#e3e6e5'],w,106,5.2,0,54,0,{r:.1});for(const s of [-1,1])k.bit(['rubber','#2b353c'],w,4,.4,0,2,s*2.75);k.box(['aluminum'],w,.8,5.8,0,107.4,0,{r:.1});for(const s of [-1,1])k.bit(['paint',C.navy],w,1.4,.1,0,44,s*2.64)};

/* ---------- printed labels ---------- */
prints.wheel={px:[160,160],draw(g,w){g.fillStyle='#1c63b8';g.fillRect(0,0,w,w);g.strokeStyle=g.fillStyle='#fff';g.lineWidth=11;g.lineCap=g.lineJoin='round';g.beginPath();g.arc(68,34,11,0,7);g.fill();g.beginPath();g.moveTo(68,54);g.lineTo(70,90);g.lineTo(102,90);g.lineTo(118,124);g.stroke();g.beginPath();g.moveTo(70,68);g.lineTo(96,68);g.stroke();g.beginPath();g.arc(74,104,32,-2.5,-.1,true);g.stroke()}};
prints.push={px:[96,96],draw(g,w,h){g.fillStyle='#f0b01c';g.fillRect(0,0,w,h);say(g,'PUSH',w/2,58,32,{c:'#14191d',a:'center',w:900})}};
prints.eyewash={px:[256,256],draw(g,w,h){g.fillStyle='#0f7a45';g.fillRect(0,0,w,h);g.strokeStyle='#fff';g.fillStyle='#fff';g.lineWidth=7;g.beginPath();g.ellipse(128,84,58,30,0,0,7);g.stroke();g.beginPath();g.arc(128,84,17,0,7);g.fill();for(const x of [98,128,158]){g.beginPath();g.moveTo(x,160);g.lineTo(x,126);g.stroke()}say(g,'EYE WASH',128,204,34,{c:'#fff',a:'center',w:900});say(g,'+ SHOWER',128,238,26,{a:'center',w:900})}};
const ext=(n,t,s,c)=>prints[n]={px:[192,192],draw(g,w,h){g.fillStyle=c;g.fillRect(0,0,w,h);say(g,t,w/2,58,42,{c:'#14191d',a:'center',w:900,max:180});say(g,s,w/2,92,20,{a:'center',w:700,max:180});g.fillStyle='#14191d';for(let i=0;i<3;i++)g.fillRect(14+i*58,116,48,48);say(g,'PULL',38,146,15,{c:'#fff',a:'center'});say(g,'AIM',96,146,15,{a:'center'});say(g,'SQUEEZE',154,146,10,{a:'center'})}};
ext('extABC','A B C','DRY CHEMICAL','#f2f3f1');ext('extCO2','B C','CARBON DIOXIDE','#f2f3f1');ext('extWater','A','WATER','#d9e6ee');
prints.extSign={px:[192,240],draw(g,w,h){g.fillStyle='#c5281c';g.fillRect(0,0,w,h);say(g,'FIRE',w/2,48,42,{c:'#fff',a:'center',w:900});say(g,'EXTINGUISHER',w/2,78,22,{a:'center',w:900,max:176});g.fillRect(84,98,24,66);g.beginPath();g.moveTo(52,158);g.lineTo(140,158);g.lineTo(96,216);g.fill()}};
prints.fire={px:[160,40],draw(g,w,h){g.fillStyle='#cf3527';g.fillRect(0,0,w,h);say(g,'FIRE',w/2,32,32,{c:'#fff',a:'center',w:900})}};
prints.pull={px:[192,64],draw(g,w,h){g.fillStyle='#cf3527';g.fillRect(0,0,w,h);say(g,'PULL DOWN',w/2,42,30,{c:'#fff',a:'center',w:900})}};
prints.gasScreen={px:[256,150],draw(g,w,h){g.fillStyle='#07131b';g.fillRect(0,0,w,h);say(g,'ROOM AIR',14,30,20,{c:'#8fd8ea',w:700});say(g,'0 ppm',14,84,48,{c:'#46e08a',w:800});say(g,'O₂ 20.9%',14,126,24,{c:'#eafaff',w:700});say(g,'OK',w-16,126,28,{c:'#46e08a',a:'right',w:900})}};
prints.gasTag2={px:[256,64],draw(g,w,h){g.fillStyle='#d9dedf';g.fillRect(0,0,w,h);say(g,'GAS MONITOR',w/2,42,29,{c:'#14191d',a:'center',w:900})}};
prints.sensor={px:[128,52],draw(g,w,h){g.fillStyle='#d9dedf';g.fillRect(0,0,w,h);say(g,'SENSOR',w/2,36,25,{c:'#14191d',a:'center',w:900})}};
prints.shutSign={px:[320,253],draw(g,w,h){g.fillStyle='#cf3527';g.fillRect(0,0,w,h);say(g,'EMERGENCY',w/2,66,46,{c:'#fff',a:'center',w:900});say(g,'SHUT-OFF',w/2,116,46,{a:'center',w:900});g.fillRect(20,140,w-40,90);say(g,'Push to cut gas',w/2,178,28,{c:'#14191d',a:'center',w:700});say(g,'and power here',w/2,212,28,{a:'center',w:700})}};
prints.panelTag={px:[256,168],draw(g,w,h){plain('#eef0ef','#14191d')(g,w,h);say(g,'LAB PANEL',w/2,60,36,{c:'#14191d',a:'center',w:900});say(g,'120/208 V  3 PH',w/2,100,25,{a:'center',w:700});say(g,'KEEP 3 FT CLEAR',w/2,138,24,{a:'center',w:800})}};
prints.arc={px:[256,183],draw(g,w,h){g.fillStyle='#fff';g.fillRect(0,0,w,h);g.fillStyle='#f28a1e';g.fillRect(0,0,w,54);say(g,'⚠ WARNING',w/2,40,33,{c:'#14191d',a:'center',w:900});say(g,'Arc flash and',w/2,92,26,{a:'center',w:800});say(g,'shock hazard',w/2,124,26,{a:'center',w:800});say(g,'Proper PPE required',w/2,160,19,{a:'center',w:600})}};
prints.barrierTag={px:[256,107],draw(g,w,h){plain('#f4f6f4','#cf3527')(g,w,h);say(g,'FIRE BARRIER',w/2,48,30,{c:'#cf3527',a:'center',w:900});say(g,'½ hour, 5 ft high',w/2,82,22,{c:'#14191d',a:'center',w:700})}};
prints.firstAid={px:[192,192],draw(g,w,h){g.fillStyle='#e8ebeb';g.fillRect(0,0,w,h);g.fillStyle='#1d8a50';g.fillRect(76,22,40,112);g.fillRect(40,58,112,40);say(g,'FIRST AID',w/2,172,28,{a:'center',w:900})}};
prints.spill={px:[256,192],draw(g,w,h){g.fillStyle='#f0b01c';g.fillRect(0,0,w,h);g.fillStyle='#14191d';g.fillRect(0,18,w,86);say(g,'SPILL KIT',w/2,80,48,{c:'#f0b01c',a:'center',w:900});say(g,'Gloves and glasses first',w/2,142,20,{c:'#14191d',a:'center',w:700});say(g,'Oil, coil cleaner, solvent',w/2,170,17,{a:'center',w:600})}};
prints.recoverTag={px:[256,64],draw(g,w,h){g.fillStyle='#14191d';g.fillRect(0,0,w,h);say(g,'RECOVERY UNIT',w/2,42,29,{c:'#f0b01c',a:'center',w:900})}};
prints.flammable={px:[512,199],draw(g,w,h){g.fillStyle='#f2b200';g.fillRect(0,0,w,h);say(g,'FLAMMABLE',w/2,92,82,{c:'#c5281c',a:'center',w:900,max:490});say(g,'KEEP FIRE AWAY',w/2,162,52,{a:'center',w:900,max:490})}};
for(const n of ['45','60','90'])prints['gal'+n]={px:[128,66],draw(g,w,h){g.fillStyle='#f4f6f4';g.fillRect(0,0,w,h);say(g,n+' GAL',w/2,46,34,{c:'#14191d',a:'center',w:900})}};
const gas=(n,t,c,s)=>prints[n]={px:[256,190],draw(g,w,h){g.fillStyle='#f4f6f4';g.fillRect(0,0,w,h);g.fillStyle=c;g.fillRect(0,0,w,64);say(g,t,w/2,47,38,{c:'#fff',a:'center',w:900,max:236});say(g,s,w/2,106,25,{c:'#14191d',a:'center',w:800});say(g,'Keep upright. Cap on',w/2,142,20,{a:'center',w:600});say(g,'when it is not in use.',w/2,168,20,{a:'center',w:600})}};
gas('oxygen','OXYGEN','#1f8a4c','UN1072  OXIDIZER');gas('acetylene','ACETYLENE','#8f2a23','UN1001  FLAMMABLE');gas('nitrogen','NITROGEN','#39434a','UN1066  NON-FLAMMABLE');
const sign=(n,a,b,c)=>prints[n]={px:[300,197],draw(g,w,h){plain('#f4f6f4','#cf3527')(g,w,h);g.fillStyle='#cf3527';g.fillRect(8,8,w-16,56);say(g,'DANGER',w/2,50,42,{c:'#fff',a:'center',w:900});say(g,a,w/2,102,30,{c:'#14191d',a:'center',w:900,max:276});say(g,b,w/2,136,24,{a:'center',w:800,max:276});say(g,c,w/2,168,24,{a:'center',w:800,max:276})}};
sign('oxygenSign','OXYGEN','NO SMOKING','NO OPEN FLAMES');sign('fuelSign','FLAMMABLE GAS','NO SMOKING','NO OPEN FLAMES');
prints.refSign={px:[384,103],draw(g,w,h){plain('#f4f6f4','#14191d')(g,w,h);say(g,'REFRIGERANT',w/2,48,36,{c:'#14191d',a:'center',w:900});say(g,'New above. Recovered below.',w/2,82,23,{a:'center',w:700})}};
prints.oil={px:[192,140],draw(g,w,h){g.fillStyle='#f4f6f4';g.fillRect(0,0,w,h);g.fillStyle='#c78a1e';g.fillRect(0,0,w,40);say(g,'POE OIL',w/2,88,38,{c:'#14191d',a:'center',w:900});say(g,'Keep sealed',w/2,120,20,{a:'center',w:700})}};
prints.cribSign={px:[384,96],draw(g,w,h){g.fillStyle='#1c3d52';g.fillRect(0,0,w,h);say(g,'TOOL CRIB',w/2,62,50,{c:'#eafaff',a:'center',w:900})}};
prints.wash={px:[160,80],draw(g,w,h){g.fillStyle='#e8ebeb';g.fillRect(0,0,w,h);say(g,'WASH',w/2,34,26,{c:'#2468b4',a:'center',w:900});say(g,'YOUR HANDS',w/2,62,20,{a:'center',w:800})}};
prints.exit={px:[320,187],draw(g,w,h){g.fillStyle='#f6faf7';g.fillRect(0,0,w,h);say(g,'EXIT',w/2,136,122,{c:'#0c9a4c',a:'center',w:900,max:296})}};
prints.room={px:[256,102],draw(g,w,h){g.fillStyle='#1c3d52';g.fillRect(0,0,w,h);say(g,'NOT AN EXIT',w/2,64,34,{c:'#fff',a:'center',w:900})}};
})();
