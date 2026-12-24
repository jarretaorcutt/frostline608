/* Rig gear for a training lab, part 5: a mini-split trainer, a refrigeration trainer, a motors and controls trainer, and a whiteboard.
   Inches, front toward +z. The carts are the size makers sell them: about 64 by 31 by 76 in for a system trainer, 34.5 by 18 by 77.5 in for a controls trainer. */
(function(){
'use strict';
const Rig=window.Rig,PI=Math.PI,Lab=Rig.Lab,{make,prints,bits:B,colors:C,SS,say}=Lab,{form}=Rig;
const frame=['powder',C.navy],ink=['plastic',C.ink],pale=['paint','#e6e9e5'],shell=['gloss','#eef1ef'],foam=['foam','#23282c'],grey=['paint','#8c969b'];
/** An open steel cart on four casters with two posts. */
const cart=(k,w,d,h,z)=>{
 for(const x of [-1,1]){for(const q of [-1,1]){const s=k.at(x*(w/2-3),0,q*(d/2-2.4));s.cyl('rubber',1.9,1.2,0,1.9,0,{axis:'x',seg:14});s.bit('steel',1.9,1.7,2.2,0,3.5,0)}k.box(frame,2.4,2.4,d-2,x*(w/2-3),5.2,0,{r:.2});k.box(frame,2.2,h-6,2.2,x*(w/2-1.2),h/2+3,z,{r:.2})}
 for(const q of [-1,1])k.box(frame,w-6,2.2,2,0,5.2,q*(d/2-2.4),{r:.2});k.box(frame,w,2.2,2.2,0,h-1.1,z,{r:.2})};
/** A round wire guard with a fan turning behind it, facing +z. */
const guard=(k,r,x,y,z,speed=16)=>{
 k.cyl(['enamel','#14181b'],r+.5,.5,x,y,z-1.6,{axis:'z',seg:30});const f=k.spin('fan',[x,y,z-1],'z',speed);f.add(form.propeller(r*.88,Math.min(2,r*.2),3,{thick:.14}),['plastic','#59646b'],0,0,0,[PI/2,0,0]);f.cyl(ink,r*.16,1.2,0,0,.3,{axis:'z',seg:12});
 for(let i=1;i<=4;i++)k.ring(['powder','#cdd3d1'],r*i/4,.1,x,y,z+.5,{axis:'z',thin:4,seg:26});for(let i=0;i<8;i++)k.rod(['powder','#cdd3d1'],.1,r*2,x,y,z+.45,{rot:[0,0,i*PI/8],seg:4})};
/** A dial on a panel with its fitting. */
const dial=(k,x,y,z,name)=>{k.cyl('enamel',2.1,1.1,x,y,z+.5,{axis:'z',seg:24,bevel:.12});k.print(name,3.7,3.7,x,y,z+1.12);k.rod('brass',.4,2,x,y-2.6,z+.4)};

/* ---------- mini-split trainer, 5.5 x 2.5 x 6.5 ft ---------- */
make.minisplit=k=>{
 cart(k,66,30,78,-5);k.box(pale,61.4,45,1.1,0,53,-5,{r:.1});k.box(['wood','#c39a63'],61,1.6,2.6,0,40,-6.8);for(const x of [-15,0,15])k.bit(['wood','#c39a63'],1.5,43,3,x,53,-7.2);
 // Indoor head: rounded case, open louver, set point lights
 k.box(shell,33,11.6,8.6,-11,67,-.2,{r:1.9});k.bit(['enamel','#1a2024'],27.6,2.2,3.2,-11,62.1,2.4,[-.5,0,0]);k.box(shell,28,.5,3.2,-11,60.8,3.6,{r:.15,rot:[.62,0,0]});for(let i=0;i<7;i++)k.fine.bit(['paint','#c6ccca'],30,.25,.5,-11,72.9,-3+i*.95);k.fine.lamp('#59e08c',.9,.3,.1,1.4,64.4,4.12,2.2);k.fine.lamp('#4db6ff',.3,.3,.1,.2,64.4,4.12,2.2);
 // Line cover, down to the outdoor unit
 k.box(shell,3.4,3.2,2.8,7.4,66,-3,{r:.4});k.box(shell,3,32,2.4,14.5,49.6,-3.2,{r:.35});k.box(shell,9,3,2.4,11,65.9,-3.2,{r:.35});
 // Outdoor unit on the deck
 k.box('galv',62,.8,26,0,6.8,0,{r:.15});for(const x of [1.6,24.6])k.box(grey,2,1.8,12,x,8,3,{r:.2});k.box(['paint','#dde1dd'],33,24,12.4,13,21,3,{r:.9});guard(k,9.4,8,21.4,9.6);k.box(['paint','#d2d7d3'],1,23,12,24.6,21,3.1,{r:.2});for(let i=0;i<9;i++)k.fine.bit(['enamel','#2a3136'],7,.35,.2,23.4,14+i*1.3,9.25);
 for(const [y,r,c] of [[18,.5,C.red],[14.6,.72,C.blue]]){k.rod('brass',r,2.6,30.4,y,1.6,{axis:'x'});k.fine.cyl('brass',r*1.3,.9,31.6,y,1.6,{axis:'x',seg:6});k.tube(r>.6?foam:'copper',[[29.4,y,1.6],[29.4,y+13+r*6,-.5],[14.5+(r>.6?.7:-.7),y+13+r*6,-3.2],[14.5+(r>.6?.7:-.7),36,-3.2]],r>.6?.8:.32,{bend:1.8,seg:8});k.fine.ring(['plastic',c],r+.42,.16,30.2,y,1.6,{axis:'x',seg:12})}
 // Disconnect, whip, remote, drain jug, gauges on a hook
 k.box(grey,5.4,8.2,3.2,-24,48,-2.8,{r:.3});k.fine.bit(['gloss',C.red],1,2.6,1,-20.8,48.6,-2);k.tube(['plastic','#4f5a60'],[[-24,44,-3],[-24,33,-3],[-20,12,-6],[-4,12,-4],[-2.4,14,-.6]],.52,{bend:4,seg:8});
 k.fine.box(shell,2.2,6.4,.9,22.4,60,-3.9,{r:.3});k.fine.bit(['enamel','#8ba08c'],1.5,1.7,.1,22.4,61.6,-3.42);k.tube(['plastic',{color:'#dfe6e8',rough:.3}],[[-25.4,62,-3],[-26.8,57,-3.4],[-26.8,22,-3],[-22.5,17.6,4]],.36,{bend:2,seg:7});k.lathe(['plastic',{color:'#d8e4ea',rough:.25}],[[1.2,10.6],[1.4,9.6],[4,8.4,1.2],[4.2,.6,.5],[0,0]],-22.4,7.4,5,{seg:18});
 // Set up to pull a vacuum. A mini-split has one service port, on the larger valve, so the red hose stays on its hook.
 B.pump(k,-10.6,7.2,5);k.fine.rod('steel',.2,2.4,-6,56,-3.4,{axis:'z'});B.manifold(k.at(-6,51.6,-2.6),[[[3,-11.6,2.4],[17,-15.6,3],[31,-14.4,3.6],[38,-19.6,5.6],[38.4,-31.6,8],[36.9,-37,7.5]],[[-1.4,-20,4],[-2.2,-34,7.4],[-1.2,-38.6,7.6]],[[4,-13,1.4],[6.4,-15.4,1.6],[8,-10,1.2],[6.2,.6,.4]]]);k.fine.rod('brass',.42,2.8,30.9,14.6,3.4,{axis:'z'});k.print('miniTag',26,3.4,4,76.9,-3.86)};
prints.miniTag={px:[416,54],draw(g,w,h){g.fillStyle='#0f2a39';g.fillRect(0,0,w,h);say(g,'MINI-SPLIT HEAT PUMP TRAINER',w/2,37,25,{c:'#eaf4f8',a:'center',w:800,max:w-16})}};

/* ---------- refrigeration trainer, 5.5 x 2.5 x 6.5 ft ---------- */
make.coldtrainer=k=>{
 cart(k,66,30,78,-7);k.box('galv',62,.8,26,0,6.8,0,{r:.15});k.box(pale,32,46,1.1,-15.6,53,-7,{r:.1});
 // Condensing unit on the deck: coil, fan, compressor, receiver
 k.box(['fins',{pitch:160}],22,15,2.6,-17,15.6,-9,{r:.1});for(const y of [8.2,23])k.box('galv',23,.5,4,-17,y,-8.6);guard(k,6.6,-17,15.6,-5,20);
 k.lathe(['enamel','#15191c'],[[0,13.4],[3.4,13.1,1],[5.4,10.6,2.2],[5.7,5.4],[5.1,1.2,1.6],[0,.9]],0,7,2,{seg:26});k.box(['paint','#2a3237'],13.4,.5,13.4,0,7.45,2,{r:.12});for(const a of [.5,2.6,4.7])k.cyl('rubber',.9,1,Math.cos(a)*6,7.6,2+Math.sin(a)*6,{seg:8});k.box(['plastic','#2b3338'],3.4,3.2,2.2,-1.4,15.4,7.2,{r:.4});
 k.lathe(['enamel','#1a2024'],[[0,8],[2.4,7.4,1.4],[3,5.6],[3,-5.6],[2.4,-7.4,1.4],[0,-8]],-18,11.4,8.4,{axis:'x',seg:20});for(const x of [-22,-14])k.bit('steel',1,2.2,4,x,8.2,8.4);
 // Reach-in box with a glass front, a coil and a fan inside
 const x=17,y=48;k.box(frame,2.2,71,2.2,1.2,41.6,-7.2,{r:.2});for(const q of [4.4,29.6]){k.box(frame,1.8,2,18,q,27.8,.4,{r:.2});k.tube(frame,[[q,27,3],[q,19.4,-6.6]],.7,{seg:6})}k.box(SS,29,38,1,x,y,-9.5,{r:.1});for(const q of [-14,14])k.box(SS,1.4,38,21,x+q,y,.4,{r:.2});for(const q of [-18.4,18.4])k.box(SS,29,1.4,21,x,y+q,.4,{r:.2});k.bit(['plastic','#eef3f4'],26.4,35.4,.3,x,y,-8.7);
 k.box(['fins',{pitch:120}],20,7,6,x,y+12.4,-4,{r:.1});k.box(['paint','#dfe5e5'],21.4,.5,7,x,y+8.6,-3.8);k.fine.bit(['frost'],19.6,6.4,.1,x,y+12.4,-.92);guard(k,2.9,x+6,y+12.4,.2,26);k.lamp('#eaf6ff',18,.5,.8,x,y+17,4,1.5);
 for(const q of [-13,-3])k.box('steel',26,.3,14,x,y+q,0);[['#3f7f46',-9],['#3f7f46',-5.6],['#a5452f',-2.2],['#a5452f',1.2],['#c9a227',4.6],['#c9a227',8]].forEach(([c,q],i)=>k.lathe(['plastic',{color:c,rough:.2}],[[0,8.4],[.7,8.4],[.8,6.6],[1.4,5,.8],[1.4,.2,.2],[0,.1]],x+q,y-2.8-(i%2)*10,1+(i%3),{seg:12}));
 k.box(['glass'],25,34.4,.4,x,y,10.6,{r:.1});for(const q of [-13.2,13.2])k.box(SS,1.6,37,1.2,x+q,y,10.8,{r:.2});for(const q of [-17.7,17.7])k.box(SS,28,1.6,1.2,x,y+q,10.8,{r:.2});k.rod('steel',.5,12,x-11.4,y,12.6);for(const q of [-5,5])k.rod('steel',.3,1.6,x-11.4,y+q,11.8,{axis:'z',seg:6});
 // Refrigerant line, in the order it flows: discharge, liquid line with drier, sight glass and solenoid, expansion valve, suction
 const z=-5.2;k.tube('copper',[[2,20.6,2],[2,25,2],[-5.6,25,-6],[-5.6,20,-8.4]],.36,{bend:1.6,seg:8});k.tube('copper',[[-28,11,-9],[-29.6,11,-4],[-29.6,11.4,8.4],[-26,11.4,8.4]],.3,{bend:1.4,seg:8});
 k.tube('copper',[[-11,14.4,8.4],[-9.4,14.4,3],[-9.4,28,z],[-26,28,z],[-26,64,z],[2.4,64,z]],.3,{bend:1.8,seg:8});
 k.lathe(['paint','#2f5f8f'],[[.3,4],[1.5,3,.8],[1.5,-3,.8],[.3,-4]],-26,39,z,{seg:18});k.fine.print('drier',2.4,2.6,-26,39,z+1.54);k.cyl('brass',1.3,1.6,-26,48,z+.2,{axis:'z',seg:18});k.fine.cyl(['plastic',{color:'#57c26a',rough:.2}],.75,.2,-26,48,z+1.1,{axis:'z',seg:16});k.box(['plastic','#22292e'],2.6,3,2.6,-26,55.6,z+1.4,{r:.3});k.rod('brass',.7,2,-26,53,z);
 k.rod('brass',.8,3.2,3.6,64,z,{axis:'x'});k.lathe('brass',[[0,2.6],[1.7,2.4,.3],[1.7,1.8,.3],[.7,1.4],[.7,0]],3.6,64.6,z,{seg:16});k.wire('copper',[[3.6,67.2,z],[1,70,z+.6],[-2,66,z+.8],[-1.6,58.6,z+.6]],.1,{steps:14});k.rod('copper',.45,2.6,-1.6,57.4,z+1.1);
 k.tube(foam,[[2.6,59,z],[-2.6,59,z],[-2.6,30,z],[-2.6,23,1.6],[-1.6,19.4,2]],.72,{bend:1.8,seg:10});
 dial(k,-19.4,69.6,-6.4,'gaugeHigh');dial(k,-10,69.6,-6.4,'gaugeLow');k.fine.wire('copper',[[-19.4,66.4,z],[-22,65,z+.4],[-26,63,z+.2]],.12,{steps:10});k.fine.wire('copper',[[-10,66.4,z],[-7,60,z+.6],[-2.8,54,z+.6]],.12,{steps:10});
 k.box(['paint','#c9ced0'],7,5,2.6,-14.4,43,-5.2,{r:.3});k.fine.bit(ink,5.4,.5,.2,-14.4,44.2,-3.86);k.fine.bit(ink,5.4,.5,.2,-14.4,42.4,-3.86);k.print('hiSide',8,2.4,-17.4,34,-6.4);k.print('loSide',8,2.4,-8,34,-6.4);k.print('coldTag',26,3.4,0,76.9,-5.86)};
const side=(name,text,c)=>prints[name]={px:[160,48],draw(g,w,h){g.fillStyle=c;g.fillRect(0,0,w,h);say(g,text,w/2,34,27,{c:'#fff',a:'center',w:900})}};side('hiSide','HIGH SIDE','#b93426');side('loSide','LOW SIDE','#2468b4');
prints.drier={px:[96,104],draw(g,w,h){g.fillStyle='#f3f5f2';g.fillRect(0,0,w,h);say(g,'FILTER',w/2,38,22,{c:'#14191d',a:'center',w:900});say(g,'DRIER',w/2,64,22,{a:'center',w:900});g.fillStyle='#b93426';g.beginPath();g.moveTo(48,74);g.lineTo(34,95);g.lineTo(62,95);g.fill()}};
prints.coldTag={px:[416,54],draw(g,w,h){g.fillStyle='#0f2a39';g.fillRect(0,0,w,h);say(g,'REFRIGERATION TRAINER',w/2,38,28,{c:'#eaf4f8',a:'center',w:800,max:w-16})}};

/* ---------- motors and controls trainer, 3 x 1.5 x 6.5 ft ---------- */
make.controls=k=>{
 cart(k,36,18,78,-3);k.box(['wood',C.maple],33.6,1.3,15.6,0,30,.4,{r:.2});k.box(pale,32.4,42,1,0,54.4,-3,{r:.1});
 // On the shelf: a blower motor with its capacitor, and a motor with its module
 k.lathe(['enamel','#1d2327'],[[0,4.2],[3,4,.8],[3.5,2.8],[3.5,-2.8],[3,-4,.8],[0,-4.2]],-9,34.8,3,{axis:'x',seg:26});k.rod('steel',.32,4,-3.2,34.8,3,{axis:'x'});for(const q of [-11,-7])k.bit('steel',.8,1.2,6,q,31.2,3);const f=k.spin('fan',[-2,34.8,3],'x',14);f.cyl('aluminum',1.6,.8,0,0,0,{axis:'x',seg:20});
 k.lathe(['paint','#aeb7ba'],[[0,4],[3,3.9,.4],[3.2,3],[3.2,-2.4],[3.2,-4.4],[0,-4.4]],7.6,34.4,3,{axis:'x',seg:26});k.box(ink,3,5,5,13.6,34.2,3,{r:.5});k.rod('steel',.32,3,2.2,34.4,3,{axis:'x'});
 // On the panel
 const z=-2.4;k.box(['paint','#33475a'],4.6,4.2,3.4,-11,70,z+1.6,{r:.2});k.box(['steel',{color:'#c9a36a'}],3,3,3.8,-11,70,z+1.7,{r:.2});k.box(['plastic','#2c3439'],4.4,5,3.4,-3.6,70,z+1.6,{r:.3});for(const q of [-1.3,1.3]){k.fine.cyl('brass',.4,.4,-3.6+q,72,z+3.4,{axis:'z',seg:8});k.fine.cyl('brass',.4,.4,-3.6+q,68,z+3.4,{axis:'z',seg:8})}
 k.box(['plastic',{color:'#d8dfe0',rough:.3}],2.4,3,2.2,3,70.4,z+1,{r:.2});k.lathe('aluminum',[[0,5.2],[1.4,5.1,.2],[1.5,4.8],[1.5,.2],[0,0]],8.4,67.4,z+1.8,{seg:18});k.box(shell,4.4,4.4,1,12.6,69.4,z+.4,{r:.6});k.fine.bit(['enamel','#94ab96'],2.8,1.6,.1,12.6,70.2,z+.94);
 for(const [x,c] of [[-12,'#3ddc7a'],[-8.6,'#ffb52e'],[-5.2,'#ff5442']]){k.cyl('steel',.95,.5,x,60.6,z+.3,{axis:'z',seg:16});k.rod(['@glow',{color:c,power:1.6}],.68,.5,x,60.6,z+.7,{axis:'z',seg:14})}for(let i=0;i<4;i++){const x=1+i*3.6;k.fine.box(ink,1.8,2.6,.5,x,60.6,z+.3,{r:.2});k.fine.box(['plastic',i%2?C.red:'#e9ecea'],.7,1.2,.8,x,60.9+(i%2?-.4:.4),z+.7,{r:.15})}
 for(const y of [53.4,46.8]){k.box(['plastic','#e4dfcf'],26,1.7,.9,0,y,z+.4,{r:.15});for(let i=0;i<12;i++)k.fine.cyl('brass',.34,.3,-12.1+i*2.2,y,z+.95,{axis:'z',seg:7})}
 const hue=['#c9302a','#e8c21c','#3d9a4a','#e9ebe8','#2f6fc0','#d9771e'];[[-11,68,-12.1,53.4],[-3.6,68,-7.7,53.4],[-2.3,68,-3.3,53.4],[3,69,1.1,53.4],[8.4,67.6,5.5,53.4],[12.6,67.4,9.9,53.4],[-9.9,53.4,-5.5,46.8],[-1.1,53.4,3.3,46.8],[7.7,53.4,12.1,46.8]].forEach(([a,b,c,d],i)=>k.wire(['plastic',hue[i%6]],[[a,b,z+1],[a+(c-a)*.2,b-(b-d)*.35,z+2.2],[c-(c-a)*.1,d+(b-d)*.3,z+2.3],[c,d+.3,z+1.1]],.15,{steps:12}));
 for(const [i,x] of [[0,-8.6],[4,-6.6],[1,8.4],[3,10.4]])k.wire(['plastic',hue[i]],[[x,46.6,z+1],[x,43,z+2.6],[x+(i%2?.6:-.6),39.6,1.4],[x+(i%2?-.2:-1),37.2,2.6]],.15,{steps:12});
 k.print('controlTag',22,2.9,0,76.9,-1.86);k.print('ladder',11,7.4,.9,41.4,z+.12)};
prints.controlTag={px:[352,48],draw(g,w,h){g.fillStyle='#0f2a39';g.fillRect(0,0,w,h);say(g,'MOTORS AND CONTROLS',w/2,34,25,{c:'#eaf4f8',a:'center',w:800,max:w-16})}};
// A short ladder diagram: thermostat, contactor coil, then the motor on its own rung.
prints.ladder={px:[330,222],draw(g,w,h){g.fillStyle='#fbfcfa';g.fillRect(0,0,w,h);g.strokeStyle='#16313f';g.lineWidth=4;const l=(...p)=>{g.beginPath();g.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);g.stroke()},o=(x,y,t)=>{g.beginPath();g.arc(x,y,21,0,7);g.stroke();say(g,t,x,y+8,20,{c:'#16313f',a:'center',w:800})};
 l(26,16,26,206);l(304,16,304,206);l(26,62,92,62);l(92,44,92,80);l(116,44,116,80);l(116,62,196,62);o(218,62,'CC');l(240,62,304,62);l(26,158,92,158);l(92,140,92,176);l(116,140,116,176);l(116,158,196,158);o(218,158,'M');l(240,158,304,158);say(g,'TSTAT',104,32,18,{a:'center',w:700});say(g,'CC',104,128,18,{a:'center',w:700})}};

/* ---------- whiteboard, 8 x 4 ft, with the cycle drawn on it ---------- */
make.whiteboard=k=>{
 k.box(['paint','#c3cacc'],96,48,1,0,60,-1.3,{r:.25});k.print('board',93.6,45.6,0,60,-.76);k.box(['paint','#c3cacc'],94,.7,2.4,0,35.6,.1,{r:.2});for(const [x,c] of [[-20,'#1d1f22'],[-13,'#c0392b'],[-6,'#2468b4'],[1,'#2e8b57']])k.fine.rod(['plastic',c],.34,5,x,36.3,.5,{axis:'x',seg:8});k.box(['cloth','#3a4650'],5,1.6,2,14,36.8,.4,{r:.3})};
prints.board={px:[930,450],draw(g,w,h){
 g.fillStyle='#fafcfb';g.fillRect(0,0,w,h);const pen=(c,l=5)=>{g.strokeStyle=c;g.lineWidth=l;g.lineCap=g.lineJoin='round'},box=(x,y,a,b)=>{g.beginPath();g.moveTo(x+4,y);g.lineTo(x+a,y+3);g.lineTo(x+a-3,y+b);g.lineTo(x,y+b-2);g.closePath();g.stroke()},go=(c,...p)=>{pen(c,6);g.beginPath();g.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);g.stroke();const n=p.length,a=Math.atan2(p[n-1]-p[n-3],p[n-2]-p[n-4]);g.beginPath();for(const s of [-.5,.5]){g.moveTo(p[n-2],p[n-1]);g.lineTo(p[n-2]-Math.cos(a+s)*20,p[n-1]-Math.sin(a+s)*20)}g.stroke()};
 say(g,'The refrigeration cycle',40,54,34,{c:'#1d1f22',w:700});pen('#1d1f22');box(190,92,190,62);box(190,330,190,62);g.beginPath();g.arc(478,240,42,0,7);g.stroke();g.beginPath();g.moveTo(72,214);g.lineTo(122,268);g.lineTo(72,268);g.lineTo(122,214);g.closePath();g.stroke();
 for(const [t,x,y] of [['Condenser',285,131],['Evaporator',285,370],['Compressor',478,310],['TXV',97,302]])say(g,t,x,y,26,{c:'#1d1f22',a:'center',w:700});
 go('#c0392b',478,196,478,122,386,122);go('#c0392b',186,122,97,122,97,206);go('#2468b4',97,312,97,361,184,361);go('#2468b4',384,361,478,361,478,326);
 say(g,'High side',420,92,22,{c:'#c0392b',a:'left',w:700});say(g,'Low side',420,404,22,{c:'#2468b4',a:'left',w:700});
 g.fillStyle='#1d1f22';say(g,'Superheat',590,130,30,{c:'#2468b4',a:'left',w:800});say(g,'suction line temp',590,166,24,{c:'#1d1f22',a:'left',w:600});say(g,'minus evaporator saturation',590,196,24,{c:'#1d1f22',a:'left',w:600,max:300});say(g,'Subcooling',590,268,30,{c:'#c0392b',a:'left',w:800});say(g,'condenser saturation',590,304,24,{c:'#1d1f22',a:'left',w:600});say(g,'minus liquid line temp',590,334,24,{c:'#1d1f22',a:'left',w:600});pen('#2e8b57',5);g.strokeRect(572,92,330,262);say(g,'Safety glasses on',590,412,28,{c:'#2e8b57',a:'left',w:700})}};
})();
