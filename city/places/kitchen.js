/* The restaurant. Center (212, 170), faces south, 60 x 50 x 12. The roof is the lesson: grease fan at the back edge on its hinged curb with a guard rail,
   makeup air 20 ft to its west and upwind, two dining units in front, the walk-in's condensing unit on the ground behind.
   Opens: system.html#kitchen. */
(function(){
'use strict';
const C=window.City,{T,PI,V,mix,clamp,smooth,rng,fbm,vn,high,K,WI,Pen,along,CUT,DUMP,rgb}=C.parts,{STEEL,DARK,PALE,CONC,WARM,LED,COOL}=C.tone,{home,fine,parking,SKIN,TILE,HP,GRASS,LAWN,PAVE,ASPH,WALK,YARD,EARTH}=C.kit;let B;
/** Upblast grease fan: a 4 ft curb with hinges on the side away from the edge, so the fan tips back onto the roof, a round spun bowl that blows up and away from the roof, the motor under a dome in the middle, a spout into a grease box. */
function greaseFan(p,x,y,z){p.at(x,z,0,()=>{
 p.box(0,0,0,4,1.5,4,'#6f7a7e');p.box(0,1.5,0,4.5,.3,4.5,'#c3cbcb');for(const q of [-1.1,1.1])p.pipe([[q-.5,1.62,2.35],[q+.5,1.62,2.35]],.17,'#d9dfdf',{seg:6});p.box(0,1.8,0,3.9,.5,3.9,'#b4bdbe');
 p.cyl(0,2.3,0,1.35,.7,'#aab4b5',{seg:16,cap:false});p.cyl(0,2.9,0,1.5,1.7,'#cbd3d3',{r2:2.35,seg:20,cap:false});p.cyl(0,4.6,0,2.35,.22,'#e4e9e8',{seg:20,r2:2.5,cap:false});p.cyl(0,4.5,0,2.15,.05,'#2a3033',{seg:20});p.cyl(0,3.5,0,1.05,1.9,'#b9c2c3',{seg:14});p.cyl(0,5.4,0,1.05,.45,'#d5dbdb',{seg:14,r2:.25});for(let i=0;i<4;i++){const a=i*HP+.5;p.bar([Math.cos(a),4.75,Math.sin(a)],[Math.cos(a)*2.3,4.75,Math.sin(a)*2.3],.16,'#dfe5e4')}
 p.pipe([[1.6,2.5,.6],[2.5,2.3,.6]],.16,'#8a7a55',{seg:5});p.box(3,1.3,.6,1.1,.95,1.7,'#59646a',{topc:'#2f2a20'});p.box(3,0,.6,.5,1.3,.5,'#6c777b');
 p.box(-2.7,1.9,1.2,.5,1.2,.8,'#c9d0d0');p.pipe([[-2.7,1.9,1.2],[-2.7,.35,1.2],[-2.7,.35,3.6],[-2.7,0,3.6]],.09,'#2a3033',{seg:4});p.cyl(-2.7,0,3.6,.34,.3,'#6c777b',{seg:7});
 // The chain that keeps the open fan from falling all the way: slack while it is shut.
 p.bar([2.05,1.95,-1.3],[2.2,.5,-.7],.07,'#dfe5e5');p.bar([2.2,.5,-.7],[2.03,1.2,-.1],.07,'#dfe5e5')},y)}
/** Remote condensing unit for the walk-in: a low case with a coil, a fan behind its guard, receiver, a rain hood, on a pad. */
function walkin(p,x,z){p.at(x,z,0,()=>{p.box(0,0,0,5.4,.4,4.4,'#8d9392');p.box(0,.75,0,4,2.7,3,'#aeb7b8',{topc:'#8f9a9c'});for(const a of [-1.8,1.8])p.box(a,.4,0,.3,.35,3,'#59646a');p.box(-2.06,.95,0,.12,2.3,2.6,'#59646a',{wall:K.louver,seed:0});p.box(0,3.45,0,4.7,.18,3.7,'#c9d0d0');p.at(0,-1.52,PI,()=>{const n=12;for(let i=0;i<n;i++){const a=i/n*2*PI,b=(i+1)/n*2*PI;p.tri([0,2.1,.04],[Math.cos(a)*1.05,2.1+Math.sin(a)*1.05,.04],[Math.cos(b)*1.05,2.1+Math.sin(b)*1.05,.04],[0,0,1],'#20272a')}for(let i=0;i<4;i++){const a=i*PI/4;p.bar([Math.cos(a)*1.05,2.1+Math.sin(a)*1.05,.1],[-Math.cos(a)*1.05,2.1-Math.sin(a)*1.05,.1],.07,'#c9d0d0')}});
 // Two lines to the wall behind the walk-in, the fat one in black insulation. Disconnect on the wall.
 p.pipe([[1.2,1.5,1.5],[1.2,1.5,2.6],[1.2,3.4,2.6],[1.2,3.4,6.05]],.2,B.INS,{seg:6});p.pipe([[1.8,1.2,1.5],[1.8,1.2,2.6],[1.8,2.9,2.6],[1.8,2.9,6.05]],.1,B.CU,{seg:5});p.box(-1.4,3.6,5.8,1,1.5,.5,'#c9d0d0');p.box(-.8,4.1,5.75,.16,.6,.2,B.RED);p.pipe([[-1.4,3.6,5.8],[-1.4,1.9,5.6],[-1.4,1.7,1.5]],.09,'#2a3033',{seg:4});p.shadeBox(0,0,4,3,3)})}
function kitchen(kt){
 kt.at(212,170,0,()=>{const P=kt;P.flat(-38,-52,30,25,.09,'#4b5255',K.lot,{seed:3});P.flat(-30,25,30,37,.12,'#8a8a83',K.lot,{seed:3});P.shadeBox(0,0,60,50,15);
  P.block(0,0,0,60,12,50,'#a4523a',{wall:{all:WI.brick,w:WI.home},seed:7,par:2,capc:'#e0d6c2',roofc:'#666d70'});P.box(0,0,0,60.7,1.8,50.7,'#7f776a',{skip:'s'});
  // The front: glass between brick piers, a door in its frame, striped awnings, a string of small lamps over the tables outside.
  P.box(0,.2,25.3,56.4,11.4,.6,'#2e3535',{wall:{all:0,s:WI.shop},seed:7,skip:'nt'});P.box(0,0,25.6,54,1.4,.7,'#d9cfb9',{skip:'n'});for(const x of [-28.6,-14.3,0,14.3,28.6])P.box(x,0,25.7,2.4,11.6,1.4,'#8d4431',{skip:'n'});P.box(0,11,25.8,60.4,1.1,1.8,'#e0d6c2',{skip:'n'});
  for(const [a,b] of [[-27.4,-15.5],[-13.1,-1.2],[1.2,13.1],[15.5,27.4]]){const n=5,w=(b-a)/n;for(let i=0;i<n;i++){const x=a+i*w,k=i%2?'#ece3cd':'#b23b2a';P.quad([x,8.3,31],[x+w,8.3,31],[x+w,10.9,26.4],[x,10.9,26.4],[0,.87,.49],k,0,{U:0,W:0});P.quad([x,7.6,31],[x+w,7.6,31],[x+w,8.3,31],[x,8.3,31],[0,0,1],k,0,{U:0,W:0})}}
  P.box(7.2,.2,26.1,3.8,7.4,.3,'#ffcf92',{wall:K.glow,g:70,skip:'nt'});for(const q of [-2,2])P.box(7.2+q,.2,26.2,.35,7.7,.7,'#20272a',{skip:'n'});
  for(const [x,c,d] of [[-22,'#5b88a0','#c97a4a'],[-10,'#b04a3c','#7f9a63'],[21,'#d2c05a','#5b88a0']]){P.cyl(x,0,33.6,.16,2.6,'#4a5459',{seg:5});P.cyl(x,2.6,33.6,1.6,.16,'#e9e2d2',{seg:10});P.cyl(x,2.76,33.6,.16,.4,'#ffd79a',{seg:5,k:K.glow,g:240});for(const [q,e] of [[-1,c],[1,d]]){P.box(x+q*2.5,0,33.6,1.3,1.5,1.3,'#5c4330');P.person(x+q*2.5,33.6,e,-.95)}}
  for(const x of [-29,-10,10,29])P.bar([x,0,36.4],[x,9.4,36.4],.2,'#2b3236');for(let i=0;i<12;i++){const x=-27+i*4.9,t=((x+29)%19.4)/19.4,y=9.2-3.4*t*(1-t);P.box(x,y,36.4,.34,.4,.34,'#ffe0a8',{wall:K.glow,top:K.glow,g:250});P.halo(x,y+.2,36.4,2.6,WARM,.55)}for(const [a,b] of [[-29,-10],[-10,10],[10,29]])P.wire([a,9.3,36.4],[b,9.3,36.4],.9,6);P.person(9.4,30,'#2b3236',.12);
  P.glowAt(0,31,28,[1,.60,.30],1.35,{w:54,d:8});
  // The roof. Grease fan and makeup unit both stand within 10 ft of an edge, so one 42 inch rail guards both. The makeup unit is to the west with its hood into the wind.
  greaseFan(P,0,12,-21);B.rail(P,[[-29.2,-9],[-29.2,-23.8],[8,-23.8],[8,-18]],12,3.5,B.YEL,5);P.plume(0,17.6,-21,5,.6,[.66,.60,.54]);
  P.makeup(-19,12,-15,11,6,4.2,0);B.unit(P,-13,12,8,.69,-4);B.unit(P,14,12,6,.69,-4);
  B.meter(P,-30,6,-HP,14,12);B.main(P,[[-27,13,7.3],[-27,13,-4],[11.8,13,-4]],.22);P.pipe([[-21.6,13,-4],[-21.6,13,-11],[-21.6,14.6,-11],[-21.6,14.6,-12]],.17,B.GAS,{seg:5});P.box(-21.6,13.7,-11,.5,.3,.8,B.RED);
  B.vent(P,22,12,-14);B.vent(P,-8,12,18);B.vent(P,25,12,-6);B.drain(P,0,12,2);B.drain(P,25,12,18);B.hatch(P,21,12,-20);
  // Behind: the walk-in's unit, the kitchen door, trash and fryer oil behind a wall, open to the lot where the truck comes.
  walkin(P,22,-31);B.door(P,8,-25,PI,{lite:1,r:20,k:1.1,c:'#6b3f33'});P.person(12.4,-29.5,'#e8e8e2');for(const [x,z,w,d] of [[-27.6,-40,.8,10],[-16,-34.7,24,.8],[-4.4,-40,.8,10]])P.box(x,0,z,w,6,d,'#8c7a66',{wall:WI.brick,topc:'#d0c7b3'});P.box(-20,.4,-40,8,4.6,5,'#3f5a4a');P.box(-20,5,-40,8.3,.3,5.3,'#2b3a32');P.box(-9.5,.3,-41,4.4,3.6,3.2,'#4a3f33');P.box(-9.5,3.9,-41,4.6,.25,3.4,'#7d6a4c');P.pipe([[-9.5,4.1,-41],[-9.5,5,-41]],.35,'#8d979a',{seg:7});
  P.pipe([[28.8,11.4,-25.3],[28.8,.4,-25.5]],.24,'#e0d6c2',{seg:5});P.box(-30.4,3,-8,.6,2.2,1.6,'#aab4b6');P.pipe([[-30.4,5.2,-8],[-30.4,13,-8]],.14,'#9aa5a8',{seg:5})})}
C.place.kitchen=p=>{B=C.bits;kitchen(p)};
})();
