/* The service shop, home of the van. Center (286, 170), faces south, 70 x 50 x 16. The roll-up door is open and the van stands in its bay, nose out.
   Its one idea: the charge goes into the cylinder, not into the air. The wide door to Mill Street is open too, and there it happens: an outdoor unit hooked up to gauges, recovery machine
   and a gray and yellow cylinder on its scale, and a window unit on the bench behind it.
   Opens: simulator.html. */
(function(){
'use strict';
const C=window.City,{T,PI,V,mix,clamp,smooth,rng,fbm,vn,high,K,WI,Pen,along,CUT,DUMP,rgb}=C.parts,{STEEL,DARK,PALE,CONC,WARM,LED,COOL}=C.tone,{home,fine,parking,SKIN,TILE,HP,GRASS,LAWN,PAVE,ASPH,WALK,YARD,EARTH}=C.kit;let B;
/** The recovery job at the side door. Low side blue, high side red, yellow from the gauges to the machine and on into the cylinder on its scale. */
function job(P){const y=.25,BLUE='#2f7fd0',RED='#d2382c',BR='#c79a45';
 P.box(29.4,y,13.4,4.6,.5,4.6,'#8a6844');P.condenser(29.4,y+.5,13.4,1.12,0);P.shadeBox(29.4,13.4,4,4,3);P.box(28.6,y+1.7,11.4,.42,.42,.5,BR);P.box(29.9,y+1.35,11.4,.34,.34,.5,BR);
 // The steel table with the gauges on their stand and the recovery machine.
 P.box(29.2,3,6.2,8,.25,2.8,'#aab4b6');P.box(29.2,1,6.2,7.4,.14,2.4,'#6c777b');for(const a of [-3.7,3.7])for(const b of [-1.1,1.1])P.bar([29.2+a,y,6.2+b],[29.2+a,3,6.2+b],.24,'#5d686c');P.shadeBox(29.2,6.2,8,3,3);
 P.bar([27.2,3.2,5.9],[27.2,5.9,5.9],.13,'#7b868a');P.box(27.2,4.6,6.1,1.7,.42,.34,'#c8b06a');for(const [q,c] of [[-.48,BLUE],[.48,RED]])B.dial(P,27.2+q,5.35,6.15,.44,c);
 P.box(31,3.25,6.3,2,1.45,1.35,'#d2622a',{topc:'#23292c'});P.bar([30.3,4.95,6.3],[31.7,4.95,6.3],.16,'#23292c');for(const q of [-.55,.05])B.dial(P,31+q,4.15,7,.26,q<0?BLUE:RED);P.box(31.7,3.6,7,.3,.5,.06,'#2f8f5a',{wall:K.glow,g:90});
 // The cylinder: gray, yellow shoulders, liquid and vapor valve on top. It stands on the scale, the display on the table.
 P.box(33,y,9.4,1.9,.22,1.9,'#23292c');B.recovery(P,33,y+.22,9.4);P.box(33,y+2.4,9.4,.5,.24,.2,BR);P.box(29.4,3.25,7,.9,.4,.3,'#23292c');P.box(29.4,3.3,7.17,.7,.26,.04,'#8be3c8',{wall:K.glow,g:120});
 P.pipe([[28.6,y+1.9,11.2],[28,1.7,10.2],[26.9,3.3,8],[26.8,4.55,6.4]],.1,BLUE,{seg:5});P.pipe([[29.9,y+1.5,11.2],[29.2,1.2,10],[27.9,3.2,8],[27.7,4.55,6.4]],.1,RED,{seg:5});P.pipe([[27.2,4.5,6.4],[27.9,3.5,7.3],[29.4,3.5,7.6],[30.2,3.9,7.1]],.1,B.YEL,{seg:5});P.pipe([[31.8,3.7,7],[32.6,3.3,7.9],[33.1,3.2,8.7],[33.1,y+2.6,9.3]],.1,B.YEL,{seg:5});
 P.at(27.9,9.4,1.2,()=>P.person(0,0,'#2f8fa3',y));
 // Behind them the bench: a window unit with its side curtains, a small recovery machine and its own cylinder, a wall of tools.
 P.box(25.4,3,-7,14.4,.3,3,'#b98f5c');P.box(25.4,y,-7.4,13.8,2.7,2,'#59646a');P.box(25.4,4,-8.7,14,5,.14,'#cfd5d2');for(const [x,h,w,c] of [[19.6,6.6,.3,'#c9622b'],[20.6,6.3,.3,'#2f7fd0'],[21.7,6.8,.5,'#59646a'],[27.6,6.4,.3,'#d2382c'],[28.7,6.7,.9,'#59646a'],[30.2,6.5,.3,'#c9622b'],[31.2,6.6,.4,'#59646a']])P.box(x,h,-8.55,w,1.7,.16,c);
 P.box(23.8,3.3,-6.8,2.7,1.75,2,'#e3e4dd');P.box(23.5,3.55,-5.78,1.9,1.3,.08,'#a9b1ae',{wall:K.louver,seed:0,skip:'nt'});P.box(24.75,3.55,-5.78,.5,1.3,.08,'#59646a',{skip:'nt'});for(const s of [-1,1])P.box(23.8+s*1.85,3.4,-6.4,1,1.5,.14,'#c9cdc6',{wall:1});
 P.box(27.2,3.3,-6.6,1.5,1.1,1,'#2c6f93',{topc:'#23292c'});for(const q of [-.3,.3])B.dial(P,27.2+q,4,-6.08,.22,q<0?BLUE:RED);P.box(29.8,3.3,-6.4,1.5,.2,1.5,'#23292c');B.recovery(P,29.8,3.5,-6.4);P.pipe([[25,4,-5.7],[25.8,3.5,-5.2],[26.6,3.8,-6]],.09,B.YEL,{seg:4});P.pipe([[27.9,3.8,-6],[28.7,3.5,-5.4],[29.6,5.6,-5.9],[29.8,5.7,-6.3]],.09,B.YEL,{seg:4});
 P.at(25.2,-3.7,1.45,()=>P.person(0,0,'#c97a4a',y))}
function service(sv){
 sv.at(286,170,0,()=>{const P=sv,c='#6d858d',D0=3.5,D1=22;P.flat(-35,-52,38,36,.07,'#4b5255',K.lot,{seed:3});P.shadeBox(0,0,70,52,17);P.block(0,0,0,70,16,50,c,{wall:{all:WI.ribbed},skip:'se',seed:8,par:2,capc:'#d3dada',roofc:'#646c6f'});P.box(0,0,-25.15,70.6,2,.3,'#8e9290');P.box(-35.15,0,0,.3,2,50.6,'#8e9290');
  // The side to Mill Street: a door 18.5 wide and 12.5 high. No step anywhere, the van and the carts roll in and out.
  for(const [a,b,y] of [[-25,D0,0],[D1,25,0],[D0,D1,12.5]]){P.quad([35,y,b],[35,y,a],[35,18,a],[35,18,b],[1,0,0],c,WI.ribbed,{seed:8});if(!y)P.box(35.15,0,(a+b)/2,.3,2,b-a,'#8e9290')}
  // The front wall around a door 17 wide and 13 high, center 12, and a window into the same bay.
  for(const [a,b,y,h] of [[-35,3.5,0,18],[20.5,24.2,0,18],[31.4,35,0,18],[24.2,31.4,0,4.4],[24.2,31.4,10,18],[3.5,20.5,13,18]])P.quad([a,y,25],[b,y,25],[b,h,25],[a,h,25],[0,0,1],c,WI.ribbed,{seed:8});
  for(const x of [24.2,26.6,29,31.4])P.bar([x,4.4,25],[x,10,25],x>25&&x<31?.22:.5,'#d3dada');for(const y of [4.4,10])P.bar([24,y,25],[31.6,y,25],.5,'#d3dada');P.box(27.8,4,25.5,8,.35,1.1,'#d3dada',{skip:'n'});for(const [a,b] of [[-35,3],[21,35]])P.box((a+b)/2,0,25.1,b-a,2,.7,'#8e9290',{skip:'n'});
  // One room behind both doors, 34 ft deep: the van, shelves of parts, the recovery job.
  const x0=1,x1=34.7,z0=-9,z1=24.8,H=14.5,wl='#8f8471';P.flat(x0,z0,x1,z1,.25,'#8d8a80',K.lot,{seed:3});P.quad([x0,.25,z0],[x1,.25,z0],[x1,H,z0],[x0,H,z0],[0,0,1],wl,0);P.quad([x0,.25,z0],[x0,.25,z1],[x0,H,z1],[x0,H,z0],[1,0,0],wl,0);for(const [a,b,y] of [[z0,D0,.25],[D1,z1,.25],[D0,D1,12.5]])P.quad([x1,y,a],[x1,y,b],[x1,H,b],[x1,H,a],[-1,0,0],wl,0);P.quad([x0,H,z0],[x1,H,z0],[x1,H,z1],[x0,H,z1],[0,-1,0],'#8f8a80',K.glow,{g:13});
  for(let i=0;i<4;i++){P.box(9.6,1+i*2.6,-7.8,15,.2,2.2,'#6c777b');for(let j=0;j<4;j++)if((i*3+j*5)%4)P.box(4+j*3.8,1.2+i*2.6,-7.8,2.6,1.6,1.7,['#b98f5c','#c9622b','#2c6f93','#d9d3c4'][(i+j*3)%4])}for(const z of [0,12])for(const x of [9,27])P.box(x,H-1,z,13,.3,1,'#fff0d2',{under:1,wall:K.glow,g:230});for(const [x,z] of [[27,4],[9,4]])P.glowAt(x,z,12,[1,.80,.55],.62,{w:16,d:24});P.van(12,17.6,-HP,0);P.at(4.9,21.4,-.7,()=>P.person(0,0,'#2f8fa3',.25));job(P);
  // The side door: frame, the curtain rolled up in its housing, a lamp, the concrete that leads in, two posts.
  for(const z of [D0-.5,D1+.5])P.box(35.4,0,z,.9,13.4,1.2,'#d3dada');P.box(35.9,12.5,(D0+D1)/2,2.2,2,D1-D0+2.4,'#aab4b7',{wall:1});P.box(35.3,12.1,(D0+D1)/2,.5,.35,D1-D0,B.YEL);P.flat(34.7,D0,42.2,D1,.125,'#7d7f7b',K.lot,{seed:3});for(const z of [D0-1.4,D1+1.4])B.post(P,37.2,z);P.box(35.9,15.6,(D0+D1)/2,1,.6,2,'#ffe2b0',{wall:K.glow,g:220});P.halo(37,15.7,(D0+D1)/2,6,WARM,.5);P.glowAt(41,(D0+D1)/2,20,[1,.76,.48],.6,{w:6,d:14});P.box(35.4,13.4,-11.6,.8,2.2,26.2,'#2b8f9f');P.box(35.4,13.4,24.5,.8,2.2,2.2,'#2b8f9f');
  for(const x of [2.9,21.1])P.box(x,0,25.4,1.2,14,.9,'#d3dada',{skip:'n'});P.box(12,13,25.9,19.4,2.2,2.2,'#aab4b7',{wall:1,skip:'n'});P.box(12,12.6,25.2,17,.35,.5,B.YEL);for(const x of [1.6,22.4])B.post(P,x,27.6);P.flat(2,25,22,37,.11,'#7d7f7b',K.lot,{seed:3});P.glowAt(12,31,24,[1,.76,.46],.75,{w:16,d:10});P.box(12,16,25.8,2,.6,1,'#ffe2b0',{wall:K.glow,g:220,skip:'n'});P.halo(12,16,26.8,6,WARM,.5);
  // Office: window with a room behind it, a glass door, the shop's stripe over both. Wrench and drop stand for the trade, no words.
  P.box(-20,.2,25.3,29.6,11.4,.7,'#2e3535',{wall:{all:0,s:WI.shop},seed:3,skip:'nt'});P.box(-20.4,0,25.6,28.6,1.6,.7,'#8e9290',{skip:'n'});for(const x of [-34.4,-20,-7.2])P.box(x,0,25.6,.8,10.4,1.1,'#d3dada',{skip:'n'});P.box(-20,9.8,25.6,22.6,.6,1.1,'#d3dada',{skip:'n'});B.door(P,-2.2,25,0,{lite:2,c:'#2b8f9f',r:16,k:1});P.box(-15.9,13.4,25.5,37.2,2.2,.8,'#2b8f9f',{skip:'n'});P.box(28.7,13.4,25.5,13.8,2.2,.8,'#2b8f9f',{skip:'n'});P.box(-20,10.4,28.2,29,.4,5.8,'#d3dada',{under:1});P.box(-20,10.5,31.2,29,.24,.2,'#ffe2ae',{wall:K.glow,g:200});P.glowAt(-20,31,20,WARM,.8,{w:20,d:4});
  // Roof: one packaged unit, one exhaust fan, gas from the meter on the east wall.
  B.meter(P,35,-6,HP,18,16);B.main(P,[[32,17,-7.3],[32,17,-15],[-16,17,-15]],.2);B.unit(P,-14,16,-4,.62,-15);P.upblast(20,16,-6,.85);B.drain(P,2,16,10);B.drain(P,-28,16,-18);B.vent(P,-26,16,8);B.hatch(P,6,16,-19);B.ladder(P,12,-25,PI,18);
  // Behind: cylinders locked up in the open air, a rack of pipe and steel, a back door.
  B.cage(P,-28,-30,8,4,7,[[-2.8,-.6,'#3f7d53','#3f7d53'],[-1.4,-.6,'#2d3538'],[0,-.6,'#2d3538'],[1.6,-.6,'#8a9294',B.YEL],[2.9,-.6,'#8a9294',B.YEL]]);
  for(const x of [-9.5,0,9.5]){P.bar([x,0,-31.4],[x,5,-31.4],.35,'#59646a');for(const y of [1.6,3.2,4.7])P.bar([x,y,-31.4],[x,y,-28.8],.26,'#59646a')}for(const [y,z,r,k] of [[1.85,-29.3,.16,B.CU],[1.85,-29.8,.16,B.CU],[1.85,-30.3,.12,B.CU],[3.5,-29.4,.24,'#8d979a'],[3.5,-30.1,.24,'#8d979a'],[4.95,-29.4,.2,'#2f3437'],[4.95,-30,.2,'#2f3437'],[4.95,-30.6,.2,B.GAS]])P.pipe([[-10.5,y,z],[10.4,y,z]],r,k,{seg:5});
  B.door(P,20,-25,PI,{lite:1,r:18,k:1});P.person(-16,-31,'#5b88a0');P.shadeBox(0,-30,21,3,4)})}
C.place.service=p=>{B=C.bits;service(p)};
})();
