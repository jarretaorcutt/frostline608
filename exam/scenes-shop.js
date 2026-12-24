/* Section 608 practice exam: the shop. A quiet back wall for the boards and tables, so they stand in a room and not in the dark.
   X.shop(rig,{back,bench}) puts it up and gives back remove(). `back` is how far behind the middle the wall stands, in feet.
   plant:true makes it a machine room: bare walls, big water pipes and an electrical panel.
   bench:true sets the machine on a bench top in the middle of the shop, for things you would never stand on a floor.
   It is scenery: nobody can tap it, and it never counts when a view is framed. The wall is one picture that fades out at its ends. */
(function(){
'use strict';
if(typeof THREE==='undefined')return;
const X=window.ExamScenes,Rig=window.Rig,T=THREE,PI=Math.PI,W=384,H=138,BAND=48;
/** Painted concrete block: dark to waist height, a stripe, then light. */
const block=color=>Rig.print(2048,736,(g,w,h)=>{
 const s=w/W,r=Rig.rng(11),bw=16*s,bh=8*s;g.fillStyle='#39454b';g.fillRect(0,0,w,h);
 for(let j=0;j*8<H;j++)for(let i=-1;i<=W/16;i++){const x=(i+(j%2?.5:0))*bw,y=h-(j+1)*bh,k=1+(r()-.5)*.1,c=((j+1)*8<=BAND?[66,94,106]:[116,128,133]).map(v=>Math.round(v*k));
  g.fillStyle=`rgb(${c})`;g.fillRect(x+1,y+1,bw-2,bh-2);g.fillStyle='rgba(255,255,255,.12)';g.fillRect(x+1,y+1,bw-2,1.4);g.fillStyle='rgba(0,0,0,.26)';g.fillRect(x+1,y+bh-2.6,bw-2,1.8)}
 g.fillStyle='#b98a35';g.fillRect(0,h-(BAND+1.6)*s,w,1.6*s);
 // Scuffs low down, where carts and boots reach.
 for(let i=0;i<46;i++){g.strokeStyle=`rgba(12,18,22,${.06+r()*.12})`;g.lineWidth=1+r()*2;const x=r()*w,y=h-r()*20*s;g.beginPath();g.moveTo(x,y);g.lineTo(x+(r()-.5)*90,y+(r()-.5)*7);g.stroke()}
 // The lamp overhead lights the middle. The ends go back into the dark.
 const f=g.createRadialGradient(w/2,h*.22,h*.12,w/2,h*.42,w*.47);f.addColorStop(0,'rgba(0,0,0,0)');f.addColorStop(1,'rgba(4,8,12,.74)');g.fillStyle=f;g.fillRect(0,0,w,h);
 g.globalCompositeOperation='destination-in';for(const [x0,y0,x1,y1] of [[0,0,w*.24,0],[w,0,w*.76,0],[0,0,0,h*.34]]){const e=g.createLinearGradient(x0,y0,x1,y1);e.addColorStop(0,'rgba(0,0,0,0)');e.addColorStop(1,'#000');g.fillStyle=e;g.fillRect(0,0,w,h)}g.globalCompositeOperation='source-over'},{transparent:true,roughness:.9,color});
const holes=()=>Rig.print(1024,614,(g,w,h)=>{g.fillStyle='#7d6243';g.fillRect(0,0,w,h);const s=w/70;g.fillStyle='#2c2116';for(let x=1;x<70;x++)for(let y=1;y<42;y++){g.beginPath();g.arc(x*s,y*s,1.9,0,7);g.fill()}},{roughness:.85});
/** A row of plain tools on hooks. */
function tools(k,x,y){
 const STL=['steel',{rough:.4}],RED=['plastic',{color:'#8f2b22'}];
 k.box(['wood',{color:'#5f4a33'}],72,44,.7,x,y,.6,{r:.2});k.print(holes(),70,42,x,y,.97);
 // Open wrenches, big to small
 for(let i=0;i<6;i++){const l=15-i*1.7,q=k.at(x-31+i*4.1,y+17-l/2,1.6);q.box(STL,1.15-i*.07,l-2,.28,0,0,0,{r:.1});for(const e of [-1,1]){q.sleeve(STL,1.15-i*.09,.34,.42-i*.03,0,e*(l/2-.4),0,{axis:'z',seg:20});q.box(['wood',{color:'#7d6243'}],.8-i*.05,1,.5,0,e*(l/2+.5),0,{r:0})}}
 // Hoses, coiled
 for(const [i,c] of ['#274f8c','#8c2a22','#a9862a'].entries()){const q=k.at(x+2+i*12.4,y+8,2);for(let j=0;j<3;j++)q.add(new T.TorusGeometry(4.9-j*.42,.24,8,40),['rubber',{color:c,rough:.6}],0,-j*.3,j*.34)}
 // Two pipe wrenches and a level
 for(const e of [0,1]){const q=k.at(x-26+e*13,y-9,1.8,[0,0,e?.12:-.08]);q.box(RED,1.7,14,.8,0,-1,0,{r:.3});q.box(STL,1.5,5.4,.9,.5,7.4,0,{r:.15});q.box(STL,3.2,1.3,.9,1,9.6,0,{r:.15});q.cyl(STL,1.05,.95,0,5.2,0,{seg:18})}
 k.box(['plastic',{color:'#a88a2c'}],27,2.4,1.1,x+17,y-9,1.7,{r:.2});for(const e of [-9,0,9])k.cyl(['gloss',{color:'#93b73f'}],.75,.3,x+17+e,y-9,2.3,{axis:'z',seg:20});
 k.box(STL,20,3.2,.16,x+19,y-15.5,1.4,{r:.1});k.box(RED,5.4,4.4,1,x+31,y-15.4,1.7,{r:.6})}
/** An outdoor unit the way it stands on a job. Its two lines run on into the house wall, and a hose lands on the service port itself.
    wall and back are inches from the middle of the unit: where the wall stands, and where the lines run when tools stand in front of them.
    port('suction'|'liquid') is where a hose ends, always pointing to the front. bare(name,on) takes the plastic cap off. */
X.onUnit=(unit,{wall=42.5,back}={})=>{
 const V=(...a)=>new T.Vector3(...a),part=n=>{let r;unit.traverse(o=>{if(o.userData.part===n&&!r&&o.isGroup)r=o});return r},spot={suction:[part('suctionValve'),.62,'2f6fd0'],liquid:[part('liquidValve'),.44,'c8362b']},caps={};for(const k in spot){caps[k]=[];spot[k][0].traverse(m=>{if(m.isMesh&&m.material?.color?.getHexString?.()===spot[k][2])caps[k].push(m)})}
 const lines=Rig.gear((k,p)=>{const x=wall+2,y=1.5,su=p('lineSuction'),li=p('lineLiquid'),run=(h,z,d)=>back===undefined?[[17.1,h,z],[x,h,z]]:[[17.1,h,z],[22+d,h,z],[22+d,y,z],[22+d,y,back+d*2],[wall-6+d,y,back+d*2],[wall-6+d,8+d,back+d*2],[x,8+d,back+d*2]],A=run(8,7.5,0),B=run(5.7,10.2,1.6);
  su.tube('copper',A,.4375,{bend:1.8});su.tube(['foam',{color:'#17191b'}],[[18.6,8,7.5],...A.slice(1)],.86,{bend:2,seg:18});li.tube('copper',B,.1875,{bend:1.3});
  for(const [P,r] of [[A,1.5],[B,.8]]){const e=P[P.length-1];k.cyl(['plastic',{color:'#dfe4e4'}],r,.4,wall+.75,e[1],e[2],{axis:'x',bevel:.1,seg:28})}});
 unit.add(lines);
 return{lines,port(k){const [g,r]=spot[k];g.updateWorldMatrix(true,false);return g.localToWorld(V(0,.1,r+.6))},bare(k,on=true){for(const m of caps[k])m.visible=!on}}};
X.shop=(rig,{back=4.7,x=0,bench=false,plant=false}={})=>{
 const g=new T.Group(),DARK=['powder',{color:'#263238'}],m=Rig.gear(k=>{
  k.print(block(bench?'#5f6c74':'#a7b0b4'),W,H,0,H/2,0).castShadow=false;
  if(plant){// Two insulated water pipes on hangers, a panel with its conduit, and a yellow line that keeps the floor clear
   for(const [y,c,z] of [[112,'#3f7ea6',13],[92,'#4d6f86',13]]){k.cyl(['cloth',{color:'#87918f',rough:.8}],5.6,330,0,y,z,{axis:'x',seg:36});for(const x1 of [-132,-66,0,66,132]){k.cyl(['paint',{color:c}],5.75,5,x1+20,y,z,{axis:'x',seg:36});k.box('steel',1.2,.4,13,x1,y+6,z-5.4,{r:.05});k.cyl('steel',.35,H-y-6,x1,(H+y)/2+3,z,{seg:8})}}
   k.box(['paint',{color:'#6d777b'}],34,52,9,-124,48,4.6,{r:.5});k.box(['paint',{color:'#7b868a'}],30,48,.6,-124,48,9.3,{r:.3});k.box(['plastic',{color:'#1a1d20'}],2,5,1.4,-111,50,10,{r:.3});k.box(['plastic',{color:'#d8a53a'}],9,5,.2,-124,64,9.7,{r:.05});k.cyl('galv',1.1,58,-124,103,4.6,{seg:16});
   return{}}
  // A steel bench with drawers and a wood top, along the wall
  k.box(['wood',{color:'#7a5a38'}],190,2,25,-6,35,13,{r:.3});k.box(DARK,184,3,22,-6,1.5,12.6,{r:.2});for(let i=0;i<5;i++){const x0=-6-184/2+18.4+i*36.8;k.box(['paint',{color:'#2f4650'}],36,31,22,x0,18.4,12.4,{r:.3});for(const [y,h] of i%2?[[28.4,8.6],[19.2,8.6],[8.6,11]]:[[28.4,8.6],[13.6,19.6]]){k.box(['paint',{color:'#39545f'}],33.6,h,.7,x0,y,23.7,{r:.25});k.cyl('steel',.32,9,x0,y+h/2-1.7,24.7,{axis:'x',seg:12})}}
  // A bench vise and a box of rags, to make it a bench somebody uses
  k.cyl(['castIron'],2.6,3,74,37.5,18,{bevel:.2});k.box(['paint',{color:'#36525d'}],4.6,4.2,10,74,41,17,{r:.5});for(const z of [21.4,24.6])k.box('steel',5.6,2.6,1,74,43.2,z,{r:.15});k.cyl('steel',.42,9,74,40.4,29,{axis:'x',seg:12});
  tools(k,-66,82);
  // Shelf on the right
  k.box(['wood',{color:'#6d5236'}],78,1.5,12,70,72,7,{r:.2});for(const x1 of [40,70,100])k.box('steel',1.2,8,.5,x1,67,1.2,{r:.1});
  const box=['paper',{color:'#8a6c46'}];for(const [x1,w,h,d] of [[40,12,9,9],[53,10,13,9],[53.6,8,5,7]].slice(0,2))k.box(box,w,h,d,x1,72.8+h/2,7,{r:.12});k.box(['paper',{color:'#8d989d'}],17,6,9,70,75.8,7,{r:.12});k.box(['paper',{color:'#39545f'}],14,5,8.6,70.5,81.3,7,{r:.12});
  // Conduit up the wall to a switch, and the lamp over the bench
  k.cyl('galv',.42,86,128,95,.9,{seg:12});k.box('galv',4.4,7,2,128,50,1,{r:.3});k.box(['plastic',{color:'#d6d4cb'}],3.8,6.2,.3,128,50,2.1,{r:.2});k.box(['plastic',{color:'#f1efe6'}],.7,1.5,.7,128,50,2.5,{r:.1});
  k.box(['powder',{color:'#c8cdcd'}],100,3,7,0,131,16,{r:.6});const lamp=k.cyl(new T.MeshBasicMaterial({color:'#fff3d6'}),.9,94,0,129,16,{axis:'x',seg:12});lamp.castShadow=false;return{}});
 m.position.set(x,0,-back);g.add(m);
 // Three bottles on the shelf
 if(Rig.Gear.jug&&!plant)for(const [i,name] of ['R-22','R-134a'].entries()){const j=Rig.Gear.jug({name});j.scale.setScalar(.92);j.position.set(x+(86+i*11.6)/12,72.8/12,-back+.6);g.add(j)}
 g.traverse(o=>{if(o.isMesh)o.castShadow=false});
 if(bench){// The room drops until the bench top is where the floor was.
  g.position.y=-3;const b=Rig.gear(k=>{for(const [i,c] of ['#8d6540','#9a7049','#865f3b','#96693f'].entries())k.box(['wood',{color:c,rough:.5}],118,2.2,7.9,0,34.9,-12+i*8,{r:.06});k.box(['powder',{color:'#1d2226'}],118.6,.5,32.4,0,33.6,0,{r:.1});k.box(['paint',{color:'#2f4650'}],108,28,26,0,19.4,0,{r:.4});return{}});b.traverse(o=>{if(o.isMesh)o.castShadow=false});g.add(b);if(rig.floor)rig.floor.mesh.visible=false}
 // From behind, the room would be in the way.
 const off=rig.on?.('frame',()=>{g.visible=rig.cam.position.z>1.9-back});
 rig.scenery(g);return{group:g,remove(){off?.();rig.scenery(null);if(rig.floor)rig.floor.mesh.visible=true}}};
})();
