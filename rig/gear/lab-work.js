/* Rig gear for a training lab, part 2: benches and the machines students work on. Inches, front toward +z.
   Sizes match the footprints in studio/data/catalog.json, and tests/studio_pieces.js holds them to it. */
(function(){
'use strict';
const T=THREE,Rig=window.Rig,PI=Math.PI,Lab=Rig.Lab,{make,ports,prints,bits:B,colors:C,SS,say,plain}=Lab,{form}=Rig;
const frame=['powder',C.navy],pan=['paint','#aab2b5'],ink=['plastic',C.ink];

/* ---------- team workstation, 8 x 4 ft ---------- */
make.station=(k,o)=>{
 const acc=o.bench==='accessible',low=o.bench==='low',H=acc?32:low?30:36,top=H-1.9;
 // Frame
 if(acc){// Two lifting columns and a crank, so the knee space stays open.
  for(const x of [-41,41]){k.box(frame,3.4,1.8,40,x,1.6,0);for(const z of [-18,18])k.rod('rubber',1,.8,x,.4,z);k.box(frame,3.6,top-14,5,x,(top-14)/2+2,0);k.box(SS,2.6,16,3.8,x,top-8.6,0,{r:.2});k.box(frame,3.2,1.6,38,x,top-.9,0)}
  k.box(frame,80,2.6,1.6,0,top-2,-3);k.fine.rod('steel',.4,6,30,top-3,24.6,{axis:'z'});k.fine.rod(ink,.7,3,30,top-4.6,27)}
 else{for(const x of [-45.5,0,45.5])for(const z of [-21.5,21.5])B.leg(k,x,z,top,2.2);for(const z of [-21.5,21.5])k.box(frame,93,2.4,1.4,0,top-1.6,z,{r:.15});for(const x of [-45.5,45.5])k.box(frame,1.4,2.4,43,x,top-1.6,0,{r:.15});
  if(low){k.box(['paint','#c9cfd1'],90,top-5,41,0,(top-5)/2+3.4,0,{r:.3});for(const z of [-1,1])for(let i=0;i<5;i++){k.box(['paint','#dfe3e4'],17.2,top-7,.7,-36+i*18,(top-5)/2+3.4,z*20.9,{r:.2});k.fine.rod('steel',.3,5,-36+i*18+6.4,top-7,z*21.7)}}
  else{k.box('galv',88,.9,38,0,9,0,{r:.2});B.pump(k.fine,-30,9.5,8,.25);B.toolbox(k,-6,9.5,-6,.12,'#28789a');B.cylinder(k,16,9.5,2,'r410a',{turn:.3});B.cylinder(k,27,9.5,-9,'r32',{turn:-.4,knob:'#b3372c'});B.recovery(k,37,9.5,8,.2)}}
 // Maple top with a steel edge, and a steel hot plate under the hood
 k.box(['wood',{color:C.maple,streak:[0,1.5,0,2.6]}],95.4,1.9,47.4,0,H-.95,0,{r:.25});k.bit('steel',96,1.3,.24,0,H-1,23.9);k.bit('steel',96,1.3,.24,0,H-1,-23.9);
 // Low raceway down the middle: outlets, gas cocks and a light strip. It stays low so a teacher can see across.
 k.box(['paint','#cfd5d7'],60,4.6,4,14,H+2.3,0,{r:.3});for(const s of [1,-1])for(const x of [-8,10,28])B.outlet(k.fine,x,H+2.3,s*2.1,s>0?0:PI);
 for(const [x,c] of [[-1,C.yellow],[1.6,C.green]])for(const s of [1,-1]){k.fine.rod('brass',.34,1.3,x+18,H+2.4,s*2.5,{axis:'z'});k.fine.bit(['plastic',c],.5,2.4,.4,x+18,H+2.8,s*3.2)}
 // Hood: a stainless canopy on two posts, over a steel plate with fire brick
 if(o.hood!=='no'){
  k.box('steel',29,.5,40,-31.5,H+.25,0,{r:.1});for(let i=0;i<6;i++)k.bit(['brick','#d9b888'],8.6,2.4,4.3,-36+(i%2)*9,H+1.7,-9+Math.floor(i/2)*4.6);
  for(const z of [-17,17])k.box(SS,1.4,80-H,1.4,-46,H+(80-H)/2,z,{r:.12});
  const L=68,Y=[[-46.6,L,-20],[-16.4,L,-20],[-16.4,L,20],[-46.6,L,20]];const g=canopy(30.2,40,8,12,6);k.add(g,SS,-31.5,L,0);for(const [w,d,x,z] of [[30.6,.5,-31.5,20],[30.6,.5,-31.5,-20],[.5,40,-46.6,0],[.5,40,-16.4,0]])k.box(SS,w,3.2,d,x,L-1.4,z,{r:.1});
  k.lamp('#fff4dc',20,.5,3,-31.5,L+1.2,0,1.5);k.cyl('galv',4.1,3,-31.5,L+13,0,{seg:20});
  k.fine.print('hoodTag',6,3,-16.1,L-1.2,8,[0,PI/2,0]);
  // Torch on its rest
  k.rod('steel',.4,5,-24,H+3,12);k.bit('steel',2.4,.3,1.4,-24,H+5.5,12);torch(k,-24,H+6.2,12,.4);hoses(k,[-22,H+3.4,11.6],[-14.6,H+.9,1.2])}
 // A small open refrigeration system, piped in copper
 coolBoard(k.at(31,H,-10));
 // Copper work, gauges, bender
 B.roll(k,8,H,13,7.2);k.rod('steel',.4,15,45,H+7.5,14);k.rod('steel',.3,5,43,H+14.6,14,{axis:'x'});B.manifold(k.at(41,H+11,14.6),[[-7,-10.6,2],[-1,-10.7,5],[5,-10.6,3]]);
 const v=k.fine;for(const [x,z,l,a] of [[24,15,12,.5],[26,17,9,.9]])v.rod('copper',.44,l,x,H+.5,z,{rot:[PI/2,0,a]});bender(v,20,H+.3,-16,.5);v.box(['paper','#f3f2ec'],8.5,.25,11,-3,H+.12,15,{r:.05,rot:[0,.12,0]});v.print('worksheet',8,10.4,-3,H+.27,15,[-PI/2,0,.12]);
 // Shut-off on a post at the corner
 if(o.shutoff!=='none'){const y=+o.shutoff;k.box('steel',1.4,y-H+2,1.4,45,H+(y-H+2)/2-.4,21.6,{r:.12});B.stop(k,45,y,22.6)}
 // Stools. The accessible bench keeps one side open.
 for(const z of [-1,1])for(const x of [-27.6,27.6])if(!(acc&&z===1&&x<0))B.stool(k,x,z*31.4,H-12);
};
ports.station=o=>[...(o.hood!=='no'?[{kind:'exhaust',at:[-31.5,82,0],r:4,cfm:500}]:[]),{kind:'power',at:[14,(o.bench==='accessible'?32:o.bench==='low'?30:36)+4.6,0]}];
/** A square hood that narrows to a round neck. Walls have a front and a back. */
const hoods=new Map;
function canopy(w,d,neck,h,n=6,off=0){const key=[w,d,neck,h,off].join();if(hoods.has(key))return hoods.get(key);
 const pos=[],nor=[],uv=[],idx=[],N=n*4,ringAt=t=>Array.from({length:N+1},(_,i)=>{const f=i/N*PI*2+PI/4,s=Math.abs(Math.cos(f))>Math.abs(Math.sin(f))?1/Math.abs(Math.cos(f)):1/Math.abs(Math.sin(f)),sq=[Math.cos(f)*s*w/2,Math.sin(f)*s*d/2],r=[Math.cos(f)*neck/2,Math.sin(f)*neck/2+off];return[sq[0]+(r[0]-sq[0])*t,h*t,sq[1]+(r[1]-sq[1])*t]});
 for(const side of [1,-1]){const a=ringAt(0),b=ringAt(1);for(let i=0;i<N;i++){const p=[a[i],a[i+1],b[i+1],b[i]],u=new T.Vector3(...p[1]).sub(new T.Vector3(...p[0])),v=new T.Vector3(...p[3]).sub(new T.Vector3(...p[0])),m=v.cross(u).normalize().multiplyScalar(side),at=pos.length/3;for(const q of p){pos.push(q[0]-m.x*(side<0?.12:0),q[1]-m.y*(side<0?.12:0),q[2]-m.z*(side<0?.12:0));nor.push(m.x,m.y,m.z);uv.push(0,0)}side>0?idx.push(at,at+2,at+1,at,at+3,at+2):idx.push(at,at+1,at+2,at,at+2,at+3)}}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);hoods.set(key,g);return g}
/** A brazing torch with its tip up and two hoses, green for oxygen and red for fuel. */
function torch(k,x,y,z,turn=0){const s=k.at(x,y,z,[0,turn,.5]);s.rod('brass',.55,7,0,0,0);s.cyl('chrome',.8,2,0,-4.2,0,{seg:12});s.tube('copper',[[0,3.4,0],[0,8,0],[2.8,10.6,0]],.22,{bend:2.2});for(const [q,c] of [[-1,C.green],[1,C.red]])s.cyl(['plastic',c],.6,.6,q,-4,0,{axis:'x',seg:8})}
/** Twin hoses that lie on the bench, green for oxygen and red for fuel. */
const hoses=(k,a,b)=>{for(const [q,c] of [[-.45,C.green],[.45,C.red]])k.wire(['rubber',{color:c,rough:.6}],[[a[0]+q,a[1],a[2]],[a[0]+q*3+2,a[1]-3.4,a[2]+1.6],[(a[0]+b[0])/2,b[1]-.2,(a[2]+b[2])/2+3+q*2],[b[0]-1.4,b[1],b[2]+1.4+q],[b[0]+q*2.6,b[1]+1.6,b[2]]],.24,{steps:14})};
function bender(k,x,y,z,turn){const s=k.at(x,y,z,[0,turn,0]);s.cyl('aluminum',2.6,.7,0,.5,0,{seg:18});s.rod('aluminum',.4,11,6,.6,0,{axis:'x'});s.rod('aluminum',.4,10,-2,.9,5.6,{rot:[PI/2,.3,0]});s.rod(['rubber',C.blue],.6,4,11,.6,0,{axis:'x'})}
/** A bench-top refrigeration circuit on a board: compressor, condenser and fan, filter drier, sight glass, expansion valve, evaporator. */
function coolBoard(k){
 k.box(['paint','#e4e7e6'],27,.8,20,0,.6,0,{r:.2});k.lathe('enamel',[[0,8.6],[2,8.4,1],[3.3,7,1],[3.3,1.6,.8],[2.2,1],[0,1]],-9,0,3,{seg:20,steps:3});k.box(ink,1.6,2,1.4,-5.6,4.6,3);
 k.box(['fins',{pitch:200}],10,8.6,1.5,-7,6.2,-7);k.box('galv',11,9.4,.5,-7,6.2,-5.9,{r:.1});const f=k.spin('fan',[-7,6.2,-4.6],'z',26);for(let i=0;i<4;i++)f.bit(['plastic','#d9dcdd'],1.5,3.3,.16,Math.sin(i*PI/2)*2.1,Math.cos(i*PI/2)*2.1,0,[0,.5,-i*PI/2]);k.fine.ring(ink,4,.14,-7,6.2,-4.2,{axis:'z',seg:20});
 k.box(['blueFins',{pitch:200}],1.5,9,11,10,6.6,-2);k.box('galv',.4,9.8,12,11,6.6,-2,{r:.1});
 k.tube('copper',[[-9,8.4,3],[-9,11.6,3],[-9,11.6,-6.4],[-11,11.6,-6.4],[-11,9,-6.4]],.24,{bend:1,seg:6});k.tube('copper',[[-2.4,3,-7],[1,3,-7],[1,3,5],[7,3,5],[7,3,-6],[9.6,3,-6]],.2,{bend:1.1,seg:6});k.tube('copper',[[10,10.6,2.6],[10,12,2.6],[3.6,12,2.6],[3.6,5.4,5.4],[-6,5.4,5.4]],.3,{bend:1.1,seg:6});
 k.lathe('copper',[[0,2.6],[.8,2.3,.4],[.8,-2.3,.4],[0,-2.6]],1,3,-1,{axis:'z',seg:12});k.fine.cyl('brass',.7,.5,3.4,3.3,5,{seg:12});k.fine.cyl('glass',.45,.6,3.4,3.5,5,{seg:12});k.box('brass',1.3,1.8,1.2,7,3.6,0,{r:.15});k.fine.cyl('steel',.9,.6,7,5,0,{seg:14})}

/* ---------- brazing bench, 6 x 2.5 ft ---------- */
make.brazing=(k,o)=>{
 const H=36;for(const x of [-34,34])for(const z of [-13,13])B.leg(k,x,z,H-4,2.4,['powder','#3a444b']);
 for(const z of [-13,13])k.box(['powder','#3a444b'],70,2,2,0,H-5,z,{r:.15});for(const x of [-34,34])k.box(['powder','#3a444b'],2,2,26,x,H-5,0,{r:.15});
 k.box('steel',72,.7,30,0,H-3.4,0,{r:.1});for(const z of [-14.8,14.8])k.bit('steel',72,3,.3,0,H-1.9,z);for(const x of [-35.8,35.8])k.bit('steel',.3,3,30,x,H-1.9,0);
 const tones=['#dcbf8e','#d2b17e','#e3c89b','#cda873'];for(let r=0;r<6;r++)for(let c=0;c<8;c++)k.bit(['brick',tones[(r*3+c*5)%4]],8.6,2.4,4.45,-31.4+c*8.97,H-1.8,-11.9+r*4.76);
 // Shelf: quench bucket, rod tubes, flux
 k.box('galv',66,.7,24,0,9,0,{r:.15});k.lathe('galv',[[5.4,10],[5.7,10,.1],[4.4,0,.3],[0,0]],-22,9.4,2,{seg:20});k.cyl(['plastic',{color:'#3f7f9c',rough:.15}],5.1,.3,-22,17.6,2,{seg:20});k.rod(['paper',C.yellow],1.1,20,6,10.6,-3,{axis:'x'});k.rod(['paper','#d9d4c6'],1.1,20,6,10.6,0,{axis:'x'});k.cyl(['plastic','#e6e2d5'],1.8,3,24,11,2,{seg:14});
 // Work: a copper joint held in a clamp stand
 k.rod('steel',.35,11,6,H+5.5,-2);k.bit('steel',4,.6,3,6,H,-2);k.rod('steel',.3,6,3.4,H+8,-2,{axis:'x'});k.tube('copper',[[.6,H+2.5,-2],[.6,H+14,-2]],.56,{seg:12});k.rod('copper',.72,1.6,.6,H+9.4,-2,{seg:12});
 torch(k,20,H+5,5,.5);k.rod('steel',.4,5,20,H+2,5);hoses(k,[21.8,H+3.2,4.6],[29,H+.6,-8]);k.fine.box(['cloth','#b98a3e'],7,1.2,5,-22,H+.4,6,{r:.5,rot:[0,.4,0]});
 // Regulators and hoses at the back rail
 for(const [x,c] of [[27,C.green],[31,C.red]]){k.cyl('brass',1.1,1.6,x,H+4,-11,{axis:'z',seg:14});k.fine.print(c===C.red?'gaugeHigh':'gaugeLow',2.2,2.2,x,H+6.2,-10);k.fine.cyl('brass',1.2,.7,x,H+6.2,-10.5,{axis:'z',seg:14});k.rod('brass',.35,3,x,H+2.2,-10.4)}
 // Slot hood: air is pulled across the work and away from the face
 if(o.exhaust!=='none'){
  k.box(SS,70,24,4.4,0,H+12,-12.6,{r:.2});for(let i=0;i<4;i++)k.bit(['plastic','#0b0f12'],64,1.5,.2,0,H+4+i*5.2,-10.34);for(const s of [-1,1])k.plate(SS,[[0,0],[13,0],[13,7,2],[4,24,2],[0,24]],.3,s*35,H,-12.6,{rot:[0,-PI/2,0]});
  k.add(canopy(64,4.2,10,11,6,2.9),SS,0,H+24,-12.6);k.cyl('galv',5.1,3,0,H+36.4,-9.7,{seg:22});k.fine.print('hoodTag',7,3.5,-28,H+21.8,-10.2)}
 if(o.shield==='yes'){// Flameproof panels on both ends and behind
  for(const s of [-1,1]){k.box(['powder','#3a444b'],1.2,62,1.2,s*35.3,33,14,{r:.1});k.box(['powder','#3a444b'],1.2,62,1.2,s*35.3,33,-14,{r:.1});k.box(['steel',{color:'#8f989e'}],.3,46,27,s*35.3,40,0,{r:.05})}k.box(['steel',{color:'#8f989e'}],70,46,.3,0,40,-14.7,{r:.05});k.print('shieldTag',9,5,-35.6,56,3,[0,-PI/2,0])}
 k.fine.print('hot',11,4.4,0,H-1.9,15.02);
};
ports.brazing=o=>o.exhaust!=='none'?[{kind:'exhaust',at:[0,73.4,-9.7],r:5,cfm:1000}]:[];
Lab.flame={brazing:[13.5,44,2]};

/** A sheet-metal lid with round openings, rolled edges and a dark well under each opening. */
function lid(k,skin,w,d,t,holes,x,y){k.plate(skin,form.rect(w,d,1.6),t,x,y,0,{holes,bevel:.3,steps:4,curve:20,rot:[PI/2,0,0]});for(const [hx,hz,r] of holes){k.lathe(skin,[[r+.5,.2],[r,.1,.2],[r-.1,-3.6]],x+hx,y+t/2,hz,{seg:28});k.lathe(['enamel','#0c0f11'],[[r,-5],[0,-5]],x+hx,y+t/2,hz,{seg:24});k.lathe(['enamel','#0c0f11'],[[r-.12,0],[r-.12,-5]],x+hx,y+t/2,hz,{seg:24,rot:[0,0,0]})}}
/* ---------- condensing unit trainer, 3 x 3 x 3 ft ---------- */
make.condenser=k=>{
 for(const x of [-14.5,14.5])for(const z of [-13,13]){k.cyl('rubber',1.9,1.2,x,1.9,z,{axis:'x',seg:14});k.bit('steel',1.8,1.6,2.2,x,3.6,z)}
 k.box(['powder',C.navy],34,1.8,32,0,5,0,{r:.3});const y=6,h=27.4,c=pan;
 k.bit(['enamel','#14181b'],25,h-7,25,0,y+h/2-2.5,0);
 for(let i=0;i<4;i++){const s=k.at(0,0,0,[0,i*PI/2,0]);s.box(c,2.6,h,2.6,13.2,y+h/2,13.2,{r:.7});if(i){s.box(['fins',{pitch:160}],22,h-3,.6,0,y+h/2,12.7,{r:.05});for(let j=0;j<15;j++)s.bit(c,23.4,.55,1.1,0,y+1.8+j*1.72,13.9,[.55,0,0])}else{s.box(c,13.4,h-1,.6,6,y+h/2,14.2,{r:.2});for(let j=0;j<15;j++)s.bit(c,11,.55,1.1,-7,y+1.8+j*1.72,13.9,[.55,0,0])}}
 lid(k,c,29,29,1.4,[[0,0,11.4]],0,y+h+.3);
 const f=k.spin('fan',[0,y+h-2.6,0],'y',18);f.add(form.propeller(10.4,2,3,{thick:.16}),'aluminum',0,0,0);f.cyl('steel',2,1.4,0,.3,0,{seg:14});
 for(const r of [3.2,5.2,7.2,9.2,11.2])k.ring(['powder','#20262b'],r,.12,0,y+h+1.5-.05*r,0,{thin:4,seg:28});for(let i=0;i<8;i++)k.rod(['powder','#20262b'],.12,23,0,y+h+1.05,0,{rot:[PI/2,0,i*PI/8],seg:4});
 const d=k.fine;d.print('unitPlate',5.6,4.2,8,y+h-7,14.53);d.print('warn',4,2.9,8,y+h-13,14.53);
 // Service valves, gauges on a post, disconnect
 for(const [x,r,c2] of [[4.6,.62,C.blue],[7.6,.44,C.red]]){k.rod('brass',r,2.4,x,y+4,15.2,{axis:'z'});k.cyl('brass',r*1.4,1.3,x,y+4,16,{axis:'z',seg:6});k.rod('brass',r,1.6,x,y+5.1,15.6);k.fine.cyl(['plastic',c2],r*.8,.5,x,y+6.1,15.6,{seg:8})}
 k.box(['paint','#8c969b'],5.6,8.4,3.4,-13,y+13,16,{r:.3});k.fine.bit(['gloss',C.red],1,2.4,1,-10,y+13.6,17.2);k.tube(['plastic','#5d676d'],[[-13,y+8.6,16],[-13,y+3,16],[-4,y+3,15.4]],.5,{bend:2});
 B.manifold(k.at(6,y+20,15.6,[0,0,0],.92),[[-1.4,-15.8,1.2],[7,-15,2],[1.8,-15.8,.8]]);
};
ports.condenser=()=>[{kind:'power',at:[-13,23,16]}];

/* ---------- gas furnace trainer, 2.5 x 2.5 x 5.5 ft ---------- */
make.furnace=k=>{
 for(const x of [-10,10])for(const z of [-12,12])k.cyl('rubber',1.7,1.2,x,1.7,z,{axis:'x',seg:14});k.box(['powder',C.navy],26,1.8,29,0,4.2,0,{r:.3});
 const y=5.2,h=34,c=['paint','#c3c9ca'];// Cabinet, open at the front so the parts show
 k.box(c,.7,h,27,-10.4,y+h/2,0,{r:.1});k.box(c,.7,h,27,10.4,y+h/2,0,{r:.1});k.box(c,21,h,.7,0,y+h/2,-13.4,{r:.1});for(const q of [.4,15,h-.4])k.box(c,20.4,.8,26,0,y+q,0,{r:.1});k.bit(['enamel','#0e1214'],19.6,h-2,.3,0,y+h/2,-12.8);
 // Blower
 k.lathe('galv',[[6.6,3.4],[7,3.4,.1],[7,-3.4,.1],[6.6,-3.4]],0,y+7.6,-1,{axis:'x',seg:24});const w=k.spin('fan',[0,y+7.6,-1],'x',30);for(let i=0;i<16;i++){const f=i/16*PI*2;w.bit('galv',6.2,.2,1.1,0,Math.cos(f)*5.4,Math.sin(f)*5.4,[f+.5,0,0])}k.cyl('enamel',2.4,4,0,y+7.6,-1,{axis:'x',seg:16});
 k.box(['plastic','#245a3b'],6,4.4,.4,5.4,y+10.6,9,{r:.05});for(let i=0;i<5;i++)k.fine.bit(ink,.8,.7,.6,3.4+i*1,y+10+(i%2)*1.5,9.4);k.fine.lamp('#46e08a',.4,.4,.2,7.6,y+12.2,9.3,2.4);
 // Burners, gas valve, inducer
 k.box(['steel',{color:'#8b9398'}],16,2.6,8,-1,y+18.6,5,{r:.2});for(let i=0;i<4;i++){k.rod('steel',1,8,-6.6+i*3.8,y+20.4,4,{axis:'z',seg:10});k.lamp('#4d8dff',.9,.9,3,-6.6+i*3.8,y+20.4,-1.6,1.7)}
 k.rod('steel',.5,15,-1,y+20.4,8.6,{axis:'x'});k.box(['paint','#8f989d'],4.4,3.4,3.4,5.6,y+17.2,9.4,{r:.3});k.fine.cyl(['plastic',C.red],.8,.7,5.6,y+19.3,9.4,{seg:10});k.tube(['paint','#d9b43a'],[[8,y+17.2,9.4],[14.2,y+17.2,9.4],[14.2,y+4,9.4]],.5,{bend:.8});k.rod('brass',.8,2,14.2,y+10,9.4);k.bit(['plastic',C.yellow],.4,2.6,.8,15.2,y+10,9.4);
 k.lathe('enamel',[[0,2],[4.2,2,.4],[4.2,-1.4,.4],[0,-1.4]],-2,y+27.6,7.4,{axis:'z',seg:22});k.cyl('steel',2,3,-2,y+27.6,10.4,{axis:'z',seg:14});for(let i=0;i<4;i++)k.tube('steel',[[-7+i*3.4,y+23,-2],[-7+i*3.4,y+31,-2],[-7+i*3.4,y+31,-9]],.9,{bend:2,seg:8});
 k.cyl(['galv'],2.1,h-22,-7.4,y+h-5,6,{seg:16});
 // Coil case on top, line set, filter rack
 const t=y+h;k.box(c,21,21,21.6,0,t+10.6,-2.2,{r:.25});k.box(['paint','#b3babc'],17,15,.5,1,t+10.6,8.8,{r:.15});k.box('galv',19,1.8,19.6,0,t+21.8,-2.2,{r:.1});k.tube(['foam','#23282c'],[[7,t+7,8.6],[7,t+7,12],[13,t+7,12],[13,t-8,12]],.95,{bend:1.8});k.tube('copper',[[4,t+4,8.6],[4,t+4,11],[12,t+4,11],[12,t-8,11]],.24,{bend:1.4,seg:6});
 k.rod('galv',2.1,24,-7.4,t+12,11.4,{seg:16});k.tube('galv',[[-7.4,t-1,6],[-7.4,t+3,6],[-7.4,t+6,11.4],[-7.4,t+10,11.4]],2.1,{bend:3,seg:14});
 k.box(['media','#dfe7ea'],.9,15,20,-11.4,y+8.4,0,{r:.1});k.bit(['paper','#3e7fa6'],1.1,15.8,.8,-11.4,y+8.4,10.2);const d=k.fine;d.print('unitPlate',4.8,3.6,5.2,t+14.6,9.1);d.print('gasTag',5,2,-3,y+15.1,13.2,[0,0,0]);
};
ports.furnace=()=>[{kind:'flue',at:[-7.4,63,11.4],r:2.1},{kind:'power',at:[10.6,40,-6]}];

/* ---------- packaged rooftop unit trainer, 7 x 4 x 4 ft ---------- */
make.rooftop=k=>{
 const c=['paint','#b9bfbc'],d=['paint','#a6adaa'],y=7,h=38;for(const z of [-20,20])k.box('galv',80,6,2.4,0,3,z,{r:.2});for(const x of [-38,0,38])k.box('galv',2.4,5,40,x,3,0,{r:.2});
 k.bit(['enamel','#12171a'],78,h-9,40,0,y+h/2-3.6,0);k.box(d,82,2,45,0,y+.6,0,{r:.3});
 // Walls: three doors on the front, a coil on the right half
 for(const [x,w] of [[-31.4,18],[-12.4,18.6]]){k.box(c,w,h-3,1.2,x,y+h/2,21.6,{r:.35});for(const q of [y+9,y+h-9]){k.fine.box(['plastic',C.ink],1.2,3.4,.9,x+w/2-2,q,22.5,{r:.2})}k.fine.bit(d,w-5,.5,.3,x,y+h/2,22.3)}
 for(const x of [-41.2,-2.2,41.2])k.box(c,1.8,h-1,2,x,y+h/2,21.4,{r:.3});
 k.box(['fins',{pitch:150}],41,h-5,1,19.6,y+h/2,20.8,{r:.05});for(let i=0;i<10;i++)k.fine.rod(['powder','#6e787e'],.16,h-5,1+i*4.2,y+h/2,22,{seg:4});for(let i=0;i<4;i++)k.fine.rod(['powder','#6e787e'],.16,41,19.6,y+6+i*8.6,22.1,{axis:'x',seg:4});
 k.box(['fins',{axis:'z',pitch:150}],1,h-5,38,40.8,y+h/2,0,{r:.05});k.box(c,82,h-3,1.2,0,y+h/2,-21.6,{r:.3});k.box(c,1.2,h-3,40,-41,y+h/2,0,{r:.3});
 // Outdoor air hood on the left end, with its bird screen
 k.plate(c,[[0,0],[7.4,-1,.6],[7.4,2.2,.6],[0,17]],30,-41.4,y+14,0,{rot:[0,PI,0]});
 // Lid and fans
 lid(k,c,84,46,1.6,[[9,0,9.3],[30,0,9.3]],0,y+h-.2);for(const x of [9,30]){const f=k.spin('fan'+x,[x,y+h-2.6,0],'y',16);f.add(form.propeller(8.6,1.8,4,{thick:.15}),'aluminum',0,0,0);f.cyl('steel',1.8,1.2,0,.2,0,{seg:12});for(const r of [3.4,6.2,9.1])k.ring(['powder','#20262b'],r,.12,x,y+h+1.2,0,{thin:4,seg:24});for(let i=0;i<4;i++)k.rod(['powder','#20262b'],.12,18.4,x,y+h+1.1,0,{rot:[PI/2,0,i*PI/4],seg:4})}
 k.box(c,10,5,3.6,-31,y+h-7,23.4,{r:.3});k.bit(['enamel','#0c0f11'],8,2.6,.3,-31,y+h-7.6,25.3);// flue hood
 const e=k.fine;e.print('unitPlate',6.6,5,-12.4,y+h-9,22.32);e.print('warn',4.6,3.3,-12.4,y+h-17,22.32);k.tube(['paint','#d9b43a'],[[-36,y+4,22],[-36,y+4,25],[-36,3,25]],.6,{bend:1});B.manifold(k.at(-2,y+27,24,[0,0,0],.9),[[2,-17,-1],[8,-18,1],[5,-17,-1]]);
};
ports.rooftop=()=>[{kind:'power',at:[-20,46,-14]}];

/* ---------- instructor station, 6 x 3 x 3.5 ft ---------- */
make.instructor=k=>{
 const H=36;for(const x of [-34.4,34.4])k.box(['wood',{color:'#7d5a3c'}],1.4,H-1.6,33,x,(H-1.6)/2,0,{r:.15});k.box(frame,68,24,1,0,21,-13,{r:.15});k.box(['wood',{color:C.maple}],72,1.6,36,0,H-.8,0,{r:.3});
 k.box(frame,17,H-6,30,24,(H-6)/2+1,0,{r:.25});for(let i=0;i<3;i++){k.box(['paint','#dfe3e4'],15.6,8,.6,24,7.4+i*9.2,15.3,{r:.15});k.fine.rod('steel',.3,6,24,9.8+i*9.2,16,{axis:'x'})}
 // Lectern riser, screen, camera, keyboard
 k.box(['wood',{color:'#7d5a3c'}],20,6,16,-22,H+3,-6,{r:.2});k.box(['wood',{color:C.maple}],22,1,18,-22,H+6.6,-5.6,{r:.2,rot:[.14,0,0]});k.fine.print('lesson',8,10.4,-22,H+7.4,-5.2,[-PI/2+.14,0,0]);
 k.box(ink,11,.7,8,4,H+.4,-8,{r:.2});k.rod(ink,.9,8,4,H+4,-9);k.box(ink,25,15,1.2,4,H+13,-8.6,{r:.3});k.print('screen',23.6,13.4,4,H+13,-7.95);k.box(ink,17,.7,5.6,3,H+.4,4,{r:.2});k.box(ink,2.6,1,4.2,15,H+.5,4,{r:.4});
 k.rod('steel',.4,12,-8,H+6,-12);k.box(ink,1.6,1.4,9,-8,H+12,-8,{r:.3});k.fine.lathe(['gloss',C.cyan],[[1.6,3.8],[1.7,3.8,.1],[1.6,0,.3],[0,0]],20,H,-9,{seg:16});
 B.stop(k,32,H+3,14);const s=k.at(0,0,31.6);s.lathe(['cloth','#26323b'],[[0,28],[8.4,27.6,1.4],[8.6,25.4,.8],[0,25]],0,0,0,{seg:22});s.box(['cloth','#26323b'],15,13,2,0,38,8,{r:.9,rot:[.1,0,0]});s.rod('steel',.7,8,0,34,8.6,{rot:[.1,0,0]});s.rod('steel',1.1,16,0,17,0);for(let i=0;i<5;i++){const f=i/5*PI*2;s.tube(ink,[[0,5,0],[Math.sin(f)*11,3.2,Math.cos(f)*11]],.8,{seg:6});s.ball('rubber',1.3,Math.sin(f)*11,1.3,Math.cos(f)*11,{seg:8})}s.ring('steel',7,.35,0,12,0,{seg:20,thin:5});
};
ports.instructor=()=>[{kind:'power',at:[10,30,-14]}];

/* ---------- team table, 6 x 4 x 2.5 ft ---------- */
make.table=k=>{
 k.box(['wood',{color:'#b88a58'}],71.4,1.4,47.4,0,29.3,0,{r:.5});k.bit(ink,71.8,.9,47.8,0,29.2,0);for(const x of [-31,31])for(const z of [-19,19])B.leg(k,x,z,28.6,2,['powder','#3f4b54']);for(const z of [-19,19])k.box(['powder','#3f4b54'],62,2,1.2,0,27,z,{r:.1});
 for(const x of [-24,0,24]){B.chair(k,x,29.6,PI);B.chair(k,x,-29.6,0)}B.chair(k,-41,0,PI/2);B.chair(k,41,0,-PI/2);
 const d=k.fine;for(const [x,z,r,c] of [[-22,12,.1,'#e8edef'],[4,13,-.15,'#2a7f98'],[22,-12,3.0,'#e8edef'],[-4,-13,3.3,'#c0452f']]){d.box(['paper',c],8.5,.5,11,x,30.3,z,{r:.08,rot:[0,r,0]})}
 d.box('aluminum',12.6,.5,8.8,-24,30.3,-10,{r:.1});d.box('aluminum',12.6,8.4,.4,-24,34.4,-5.6,{r:.1,rot:[.2,PI,0]});d.lathe(['gloss',C.cyan],[[1.5,3.6],[1.6,3.6,.1],[1.5,0,.3],[0,0]],12,30,-3,{seg:14});
 d.box('smoked',5.4,1.6,2.2,14,30.9,12,{r:.6,rot:[0,.4,0]});
};

/* ---------- printed labels ---------- */
prints.hoodTag={px:[256,128],draw(g,w,h){plain('#f4f6f4','#14191d')(g,w,h);say(g,'FUME HOOD',w/2,54,36,{c:'#14191d',a:'center',w:900});say(g,'Fan on before you light',w/2,92,19,{a:'center',w:700})}};
prints.hot={px:[320,128],draw(g,w,h){g.fillStyle='#f28a1e';g.fillRect(0,0,w,h);say(g,'HOT SURFACE',w/2,58,42,{c:'#14191d',a:'center',w:900});say(g,'Treat every joint as hot',w/2,100,23,{a:'center',w:700})}};
prints.shieldTag={px:[256,142],draw(g,w,h){g.fillStyle='#f28a1e';g.fillRect(0,0,w,h);say(g,'FLAMEPROOF',w/2,62,34,{c:'#14191d',a:'center',w:900});say(g,'SHIELD',w/2,102,34,{a:'center',w:900})}};
prints.warn={px:[256,184],draw(g,w,h){g.fillStyle='#fff';g.fillRect(0,0,w,h);g.fillStyle='#f28a1e';g.fillRect(0,0,w,50);say(g,'⚠ WARNING',w/2,37,31,{c:'#14191d',a:'center',w:900});say(g,'Electric shock',14,88,24,{w:800});say(g,'Lock out the power',14,120,20,{w:600});say(g,'before you open this.',14,146,20,{w:600})}};
prints.gasTag={px:[256,102],draw(g,w,h){g.fillStyle='#f0b01c';g.fillRect(0,0,w,h);say(g,'NATURAL GAS',w/2,64,34,{c:'#14191d',a:'center',w:900})}};
prints.unitPlate={px:[320,240],draw(g,w,h){plain('#d5dadc','#23292e')(g,w,h);say(g,'TRAINING UNIT',18,42,25,{c:'#14191d',w:900});['VOLTS  208/230','PH 1    HZ 60','LOCK OUT BEFORE','SERVICE','STUDENT USE ONLY'].forEach((t,i)=>say(g,t,18,82+i*32,20,{w:700}))}};
prints.worksheet={px:[200,260],draw(g,w,h){g.fillStyle='#fbfbf7';g.fillRect(0,0,w,h);say(g,'Superheat log',16,34,22,{c:'#1a2a35',w:800});g.fillStyle='#b8c4cb';for(let i=0;i<9;i++){g.fillRect(16,58+i*20,w-32,1.5)}for(const x of [80,128])g.fillRect(x,52,1.5,170);g.fillStyle='#2468b4';for(let i=0;i<6;i++){g.fillRect(90,66+i*20,20+i%3*6,3);g.fillRect(138,66+i*20,30-i%4*5,3)}}};
prints.lesson={px:[200,260],draw(g,w,h){g.fillStyle='#fbfbf7';g.fillRect(0,0,w,h);say(g,'Lab safety',16,36,24,{c:'#1a2a35',w:800});['Glasses on','Hood on','Know the shut-off','Two ways out'].forEach((t,i)=>{g.strokeStyle='#2468b4';g.lineWidth=2.5;g.strokeRect(16,62+i*42,16,16);say(g,t,42,77+i*42,18,{c:'#1a2a35',w:600})})}};
prints.screen={px:[512,290],draw(g,w,h){const s=g.createLinearGradient(0,0,0,h);s.addColorStop(0,'#0d2433');s.addColorStop(1,'#12384c');g.fillStyle=s;g.fillRect(0,0,w,h);say(g,'FROSTLINE',26,48,28,{c:'#eafaff',w:900});say(g,'Refrigeration circuit',26,80,20,{c:'#8fd8ea',w:600});g.lineWidth=9;g.lineJoin='round';g.strokeStyle='#ff7a55';g.strokeRect(110,130,290,110);g.strokeStyle='#4fc6f2';g.beginPath();g.moveTo(110,240);g.lineTo(110,130);g.lineTo(230,130);g.stroke();for(const [x,y,c] of [[84,160,'#4fc6f2'],[374,160,'#ff7a55'],[228,106,'#c9d6dd'],[228,216,'#f0b01c']]){g.fillStyle=c;g.fillRect(x,y,54,48)}}};
})();
