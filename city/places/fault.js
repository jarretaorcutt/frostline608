/* The house with its porch light on. Somebody waits for a tech. Center (-262, 488), its front faces us, the van stands at the curb with its nose to the west, the way the traffic runs on that side.
   Opens: faults.html. The house itself is City.yard.hero in house.js. */
(function(){
'use strict';
const C=window.City,{T,PI,V,mix,clamp,smooth,rng,fbm,vn,high,K,WI,Pen,along,CUT,DUMP,rgb}=C.parts,{STEEL,DARK,PALE,CONC,WARM,LED,COOL}=C.tone,{home,fine,parking,SKIN,TILE,HP,GRASS,LAWN,PAVE,ASPH,WALK,YARD,EARTH}=C.kit;
const NO={U:0,W:0};
const cone=(p,x,z)=>{p.box(x,0,z,1.3,.16,1.3,'#2a2f33');p.cyl(x,.16,z,.46,2.1,'#e8641f',{seg:9,r2:.1});p.cyl(x,1.05,z,.31,.42,'#f1efe8',{seg:9,r2:.23,cap:false})};
function fault(p){let mast;p.at(-262,488,0,()=>{const Y=C.yard;
 p.flat(-59,-20,51.9,37.9,.06,LAWN,K.lot,{seed:1});mast=Y.hero(p,{c:'#93a3a4',t:'#574a48',door:'#2f6b72',porch:1,sd:[7,4,12,3,9,14,21,5,2],meters:'right'});
 // The unit beside the house in plain view, 6 ft off the wall, with its lines, valves and disconnect.
 Y.on(p,56,36,'left',-3,()=>Y.unitFine(p,0,6));
 // The owner stands in the light of the porch. The tech is on the way with a bag and a set of gauges.
 p.person(-2.6,21.6,'#c9a24a',1.1);p.person(-6.4,35,'#2b8f9f');p.box(-7.7,1.5,35.5,1.7,1,.8,'#b8452c');p.bar([-8.3,2.5,35.5],[-7.1,2.9,35.5],.12,'#22282a');
 p.flat(-8,27.4,-4,46,.11,'#858279',K.lot,{seed:3});p.flat(-8,42,32,46,.115,'#858279',K.lot,{seed:3});
 p.flat(40.2,-8,51.6,46.4,.11,'#6b6d69',K.lot,{seed:3});p.car(45.9,8,-HP,'#8a3b34');Y.mail(p,38.4,44.4);Y.bins(p,31.4,-6);Y.bed(p,-44,24,13,4);p.tree(-55,37,.62);p.tree(34.6,20,.75);for(let i=0;i<9;i++)p.shrub(i<4?-24+i*3-(i>0?.6:0):12+(i-4)*3.1,i<4?28.2:20.4,.9+.2*(i%2));Y.wood(p,-58,-19,-30,-19);Y.wood(p,30,-19,51.6,-19);Y.wood(p,-58,-19,-58,10);
 // The service van. Its side door on the curb side stands open and the light is on inside; two cones behind it.
 p.van(30,51,PI,1);p.at(30,51,PI,()=>{p.quad([-7.4,1.9,3.45],[-1.6,1.9,3.45],[-1.6,8.3,3.45],[-7.4,8.3,3.45],[0,0,1],'#ffe3b8',K.glow,{...NO,g:80});for(const y of [3.6,5.4,7])p.box(-4.5,y,3.5,5.6,.16,.1,'#5a656b');for(const [x,y,c] of [[-6.6,3.8,'#2f6b8a'],[-5.2,3.8,'#c9a24a'],[-3.4,3.8,'#a8412f'],[-6.2,5.6,'#59646a'],[-3.8,5.6,'#2f6b8a'],[-2.6,5.6,'#d9dcda']])p.box(x,y,3.52,.9,1.1,.12,c);p.box(-10.6,1.7,3.62,5.6,7,.16,'#dfe4e6')});
 p.glowAt(34.5,43,13,WARM,1.0);cone(p,43.4,49.4);cone(p,46.4,53.4);p.box(27.4,.15,44.6,2.2,1.2,1.1,'#b8452c');p.box(27.4,1.35,44.6,1.2,.25,.3,'#22282a');p.cyl(24.4,.15,44.2,.5,1.7,'#8fa9b4',{seg:10,r2:.45});p.cyl(24.4,1.85,44.2,.45,.4,'#8fa9b4',{seg:10,r2:.15})});
 const P=C.poles?.mid;if(P&&mast)C.yard.drop(p,P[2],mast)}
C.place.fault=p=>fault(p);
})();
