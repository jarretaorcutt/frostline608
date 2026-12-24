/* The house of the lessons. Center (-338, 608). Its front faces the street (north), so we look into its yard: patio, condensing unit on a pad, line set, disconnect.
   Opens: system.html#house.

   City.yard.hero draws the house itself, 56 x 36, one floor, ridge at 17 ft, one chimney. The house with the fault (fault.js) is the same house, turned around. */
(function(){
'use strict';
const C=window.City,{T,PI,V,mix,clamp,smooth,rng,fbm,vn,high,K,WI,Pen,along,CUT,DUMP,rgb}=C.parts,{STEEL,DARK,PALE,CONC,WARM,LED,COOL}=C.tone,{home,fine,parking,SKIN,TILE,HP,GRASS,LAWN,PAVE,ASPH,WALK,YARD,EARTH}=C.kit;
const NO={U:0,W:0},W=56,D=36,H=9.8,RISE=7.2;
/** The outdoor unit as a tech meets it. You stand on the wall, out is how far its middle is from the wall. Panel, plate and valves face you. */
function unitFine(p,x,out){const {TRIM}=C.yard,w=3,c='#b3bdbb',zf=out+w/2,b=out-w/2;p.shadeBox(x,out,4,4,4);
 p.box(x,0,out,4.4,.4,4.4,'#a3a7a4');p.box(x,.4,out,w,.35,w,'#59646a');p.box(x,.75,out,w-.16,2.5,w-.16,'#7d8986',{wall:K.louver,seed:0,skip:'t'});for(const a of [-1,1])for(const e of [-1,1])p.box(x+a*(w/2-.17),.4,out+e*(w/2-.17),.36,3,.36,c);p.box(x,3.3,out,w+.12,.22,w+.12,c);
 // The corner with the wiring behind it, a plate, a rib or two across the coil guard.
 p.box(x+w/2-.55,.75,zf-.02,.95,2.5,.14,'#c5cdca');p.box(x+w/2-.55,2.5,zf+.06,.5,.4,.05,'#e9ecea');for(const y of [1.4,2.1,2.8])p.box(x-.4,y,zf,1.9,.07,.08,c);for(const y of [1.4,2.1,2.8])p.box(x-w/2,y,out,.08,.07,w-.4,c);
 p.cyl(x,3.5,out,1.28,.34,'#8f9a99',{seg:18,cap:false});p.disc(x,3.8,out,1.26,'#2a3338',K.fan,{seg:18,seed:2});p.cyl(x,3.82,out,.32,.1,'#59646a',{seg:10});
 // Two lines: the big one wrapped in black, the small one bare copper, each on its brass valve. The white cover hides them on the wall.
 p.box(x-2.9,1.3,.22,.7,7.3,.46,TRIM);p.pipe([[x-3,1.5,.35],[x-3,.7,.9],[x-.95,.7,b-.5],[x-.95,1,b-.1],[x-.95,1,b+.1]],.2,'#14171a',{seg:7});p.pipe([[x-2.7,1.4,.35],[x-2.7,.95,.8],[x-.4,.95,b-.5],[x-.4,1.35,b-.1],[x-.4,1.35,b+.1]],.08,'#c4703f',{seg:5});p.box(x-.95,.85,b-.12,.42,.42,.4,'#c79a45');p.box(x-.4,1.2,b-.12,.32,.32,.36,'#c79a45');
 // The disconnect in sight of the unit, its whip, and the drain from the coil indoors.
 p.box(x+2.4,3.9,.3,1.05,1.7,.55,'#aeb6b7');p.box(x+2.4,4.1,.6,.8,1.3,.06,'#c3caca');p.box(x+3,4.5,.32,.14,.6,.24,'#b5352a');p.bar([x+2.4,5.6,.25],[x+2.4,8.6,.25],.13,'#8f999b');p.pipe([[x+2.4,3.9,.35],[x+2.4,1.2,.6],[x+1.5,.7,1.6],[x+1.1,1.3,b]],.11,'#6f7a7e',{seg:5});p.pipe([[x-4.2,1.3,0],[x-4.2,1.3,.5],[x-4.2,.25,.5],[x-4.2,.25,1.1]],.1,'#e6e8e2',{seg:5});
 p.box(x+.6,8.2,.4,.5,.8,.6,'#ffe2b4',{wall:K.glow,top:K.glow,g:235});p.halo(x+.6,8.4,1.3,6,WARM,.9);p.glowAt(x,out,17,WARM,2)}
/** A gutter along an eave with a downspout at one end. */
const gutter=(p,x0,x1,z,y,s,end)=>{p.box((x0+x1)/2,y-.5,z,Math.abs(x1-x0),.5,.5,'#e3e1d8');p.bars([[end,y-.4,z],[end,y-1.2,z-s*1.5],[end,1,z-s*1.5]],.32,'#d3d1c7');p.box(end,0,z-s*.6,.5,.3,2.2,'#8d8f8a')};
function hero(p,o){const Y=C.yard,{on,win,door,face,TRIM}=Y,{c,t}=o,X=W/2,Z=D/2;let mast=null;
 p.shadeBox(0,0,W+2,D+2,17);p.box(0,0,0,W+.8,1,D+.8,'#7e7468',{wall:WI.brick,skip:'t'});Y.walls(p,0,1,0,W,H-1,D,c,'boards');p.gable(0,H,0,W,D,RISE,t,{gc:c,trim:TRIM,over:1.9,seed:5});p.quad([-X-1,H-.9,-Z-1.86],[X+1,H-.9,-Z-1.86],[X+1,H-.9,Z+1.86],[-X-1,H-.9,Z+1.86],[0,-1,0],'#a19d91',0,NO);
 // The shingles end an inch above the gutter and an inch and a half out over it. The boards under the eave stay clear of both.
 gutter(p,-X-1,X+1,Z+2.03,H-.8,1,X-.4);gutter(p,-X-1,X+1,-Z-2.03,H-.8,-1,-X+.4);p.bar([-X-1,H+RISE+.05,0],[X+1,H+RISE+.05,0],.5,'#3b3f43');
 for(const s of [-1,1])p.at(s*X,0,s*HP,()=>{p.box(0,H+2.2,.1,3,2.6,.25,TRIM,{skip:'t'});p.box(0,H+2.5,.2,2.4,2,.25,'#b9b4a6',{wall:K.louver,seed:0,skip:'t'})});
 // One chimney, a plumbing vent, the double wall flue of the furnace with its cap.
 p.box(16,H,-5,3.4,RISE+3.4,3.4,'#7d4f3f',{wall:WI.brick});p.box(16,H+RISE+3.4,-5,4.1,.5,4.1,'#a39b89');p.cyl(16,H+RISE+3.9,-5,.7,1.1,'#8a5a48',{seg:8,r2:.6});p.box(16,H+4.6,-3.2,3.8,.2,.8,'#8d9698');p.cyl(-18,H+2.6,-9,.7,.7,'#565f62',{seg:8,r2:.4});p.cyl(-18,H+3,-9,.26,3,'#c7ccca',{seg:7});p.cyl(-4,H+4.6,-6,1,.8,'#7e898a',{seg:9,r2:.6});p.cyl(-4,H+5,-6,.5,4.6,'#aeb6b7',{seg:9});p.cyl(-4,H+9.4,-6,.85,.7,'#8d9698',{seg:9,r2:.4});
 // The front: a porch 30 ft long, four posts, a rail, two steps, the door in its frame.
 on(p,W,D,'front',0,()=>{win(p,-15.6,3.4,4.6,4.9,o.sd[0],{shut:o.door});win(p,4,3.4,4.6,4.9,o.sd[1],{shut:o.door});win(p,19.4,3,7.6,5.2,o.sd[2],{shut:o.door});door(p,-6,1.15,o.door,1,1);
  p.box(-6,0,4,30,1.1,8,'#8b8d88',{topc:'#9a968b'});p.box(-6,0,8.7,7,.55,1.6,'#9a9b96');for(const x of [-20.4,-10.6,-1.4,8.4]){p.box(x,1.1,7.3,.75,7.2,.75,TRIM,{skip:'t'});p.box(x,1.1,7.3,1.15,.9,1.15,TRIM);p.box(x,7.7,7.3,1.15,.5,1.15,TRIM)}for(const [a,b] of [[-20.4,-10.6],[-1.4,8.4]]){for(const y of [1.5,3.9])p.box((a+b)/2,y,7.3,b-a,.22,.3,TRIM);for(let i=1;i<10;i++)p.quad([mix(a,b,i/10)-.1,1.6,7.36],[mix(a,b,i/10)+.1,1.6,7.36],[mix(a,b,i/10)+.1,3.95,7.36],[mix(a,b,i/10)-.1,3.95,7.36],[0,0,1],TRIM,0,NO)}
  p.box(-6,8.1,7.3,30.6,.7,.7,TRIM);face(p,[-22.2,8.5,8.9],[10.2,8.5,8.9],[10.2,11.4,-.2],[-22.2,11.4,-.2],t,K.shingle,{seed:5});face(p,[-22.2,8.1,8.9],[10.2,8.1,8.9],[10.2,8.5,8.9],[-22.2,8.5,8.9],TRIM,0,NO);p.quad([-21.6,8.75,.2],[9.6,8.75,.2],[9.6,8.3,8.6],[-21.6,8.3,8.6],[0,-1,0],'#d8c9a8',0,NO);p.box(-6,8.1,4,1,.4,1,'#ffe6bd',{under:1,wall:K.glow,g:235});
  p.halo(-6,6.9,6,o.porch?7:5,WARM,o.porch?.9:.5);p.glowAt(-6,6,o.porch?30:20,WARM,o.porch?2.1:1,{w:18,d:3});for(const x of [-13,-17]){p.box(x,1.1,3,1.9,1.5,1.9,'#6b5138');p.box(x,2.6,2.2,1.9,1.9,.25,'#6b5138')}p.cyl(1.4,1.1,6,.6,1,'#8a4a34',{seg:8,r2:.8});p.shrub(1.4,6,.62,1.9,'#5f7a48');p.box(-6,1.12,1.6,3.6,.08,2,'#59482f')});
 // Both ends and the back.
 on(p,W,D,'left',-6,()=>win(p,0,3.6,3.8,4.6,o.sd[3]));on(p,W,D,'right',4,()=>win(p,0,3.6,4.4,4.6,o.sd[4]));on(p,W,D,'right',-10,()=>win(p,0,3.6,3.4,4.6,o.sd[5]));
 on(p,W,D,'back',0,()=>{win(p,8,4.4,4,3.6,o.sd[6]);win(p,20.6,3.4,4.6,4.8,o.sd[7]);
  // A sliding door to the patio, the room bright behind it.
  p.box(-14,1,.2,9.4,7.6,.4,TRIM,{skip:'t'});const q=[[-18.2,1.3,.55,1.3],[-9.8,1.3,8,1.3],[-9.8,8.2,8,10.4],[-18.2,8.2,.55,10.4]].map(v=>p.v(v[0],v[1],.45,0,0,1,rgb('#e9e4d6'),1,v[2]+.36,v[3],9.9,11,WI.hall,o.sd[8],0));p.i.push(q[0],q[1],q[2],q[0],q[2],q[3]);for(const x of [-18.2,-14,-9.8])p.box(x,1.2,.5,.34,7,.3,'#e9e6dc',{skip:'t'});p.box(-14,0,1.6,9.6,.8,2.8,'#8b8d88');p.glowAt(-14,7,17,WARM,1.25,{w:8,d:2});p.box(-19.4,6.4,.4,.5,.9,.5,'#ffdca0',{wall:K.glow,top:K.glow,g:225});p.halo(-19.4,6.8,1.2,5,WARM,.6)});
 // Meters at the back corner of the end that looks at the street light, then the drop to the pole.
 on(p,W,D,o.meters||'right',o.meters==='left'?-12:-15,()=>{mast=Y.electric(p,0,H+3.4,1);Y.gas(p,o.meters==='left'?4:-3.4)});
 return mast}
C.yard.hero=hero;C.yard.unitFine=unitFine;
function house(p){let mast;p.at(-338,608,PI,()=>{const Y=C.yard;
 p.flat(-56,-56,56,37.9,.06,LAWN,K.lot,{seed:1});mast=hero(p,{c:'#cfc7b2',t:'#4a525a',door:'#a8452f',sd:[4,7,12,3,9,14,21,5,2],meters:'left'});
 // The yard side, toward us. The unit stands clear of the wall on its pad, 6 ft from it, nothing within 2 ft.
 C.yard.on(p,W,D,'back',0,()=>unitFine(p,0,6));
 p.flat(4,-34,25,-18,.12,'#87857c',K.lot,{seed:3});p.flat(25,-24,56,-20.6,.11,'#87857c',K.lot,{seed:3});Y.table(p,17,-28);Y.grill(p,7.4,-21.5);p.at(21.2,-24.6,2.6,()=>p.person(0,0,'#2b8f9f'));p.at(9.8,-24.1,-2.3,()=>p.person(0,0,'#c97a4a'));
 // String lights, hung higher than anybody's head.
 for(const [x,z] of [[9.4,-33.6],[24.6,-33.6]])p.bar([x,0,z],[x,10,z],.22,'#4a4038');for(let i=0;i<7;i++){const a=i/7,b=(i+1)/7,m=(a+b)/2,h=q=>9.8-6*q*(1-q)*.6,x=9.4+15.2*m,y=h(m)-.5;p.bar([9.4+15.2*a,h(a),-33.6],[9.4+15.2*b,h(b),-33.6],.07,'#3a3a36');p.box(x,y,-33.6,.28,.42,.28,'#ffd890',{wall:K.glow,top:K.glow,g:235});p.halo(x,y+.2,-33.6,1.9,WARM,.5)}p.glowAt(14.5,-32,15,WARM,.9,{w:16,d:2});
 // Low lights along the walk, a lamp over the shed's door.
 for(const x of [28,35,42,49]){p.box(x,.1,-19.9,.3,.9,.3,'#ffdca0',{wall:K.glow,top:K.glow,g:190});p.halo(x,.8,-19.9,1.6,WARM,.4);p.glowAt(x,-21.4,6,WARM,.55)}
 Y.shed(p,-36,-36,PI-.35,'#8a4a34');p.at(-36,-36,PI-.35,()=>{p.box(0,6.3,3.9,.7,.5,.7,'#ffe2b4',{wall:K.glow,under:1,g:235});p.halo(0,6.3,4.4,4,WARM,.6);p.glowAt(0,8,15,WARM,1.1)});Y.swing(p,-20,-42,.25);
 // A child on the swing.
 p.at(-20,-42,.25,()=>{const x=-2.2,c='#c33a4a',s='#b98f72';p.cyl(x,1.75,.1,.36,1.25,c,{seg:7,r2:.44});p.cyl(x,3.05,.1,.3,.34,s,{seg:7,r2:.36});p.cyl(x,3.38,.1,.38,.3,'#3a2a1f',{seg:7,r2:.16});for(const e of [-1,1]){p.bar([x+e*.2,1.85,.1],[x+e*.22,1.85,1.15],.32,'#2f4a6b');p.bar([x+e*.22,1.85,1.15],[x+e*.22,1.0,1.75],.26,'#2f4a6b');p.bar([x+e*.42,2.85,.1],[x+e*.7,3.3,.15],.2,c)}});Y.bed(p,36,-42,13,4);Y.bed(p,36,-49,13,4);Y.dog(p,42,-26,2.7);p.tree(-46,-20,1.15);p.tree(50,-51,.72);p.tree(26,34,.7);
 Y.wood(p,-54,-14,-54,-55);Y.wood(p,54,-14,54,-55);Y.wood(p,-54,-14,-28,-14);Y.wood(p,54,-14,44,-14);p.fence([[-54,-55],[54,-55]],4);
 // The street side: walk, drive, mailbox, bins.
 p.flat(-7.8,27,-4.2,45.6,.11,'#7d7b73',K.lot,{seed:3});p.flat(32,-6,43.6,46.4,.11,'#6b6d69',K.lot,{seed:3});p.car(37.8,14,-HP,'#4f6b7d');Y.hoop(p,37.8,-7.4,0);Y.mail(p,-1.6,44);Y.bins(p,30,0);for(let i=0;i<9;i++)p.shrub(i<4?-24+i*3-(i>0?.6:0):12+(i-4)*3.1,20.4+(i<4?7.8:0),.9+.2*(i%2))});
 const P=C.poles?.south;if(P&&mast)C.yard.drop(p,P[2],mast)}
C.place.house=p=>house(p);
})();
