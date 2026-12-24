/* The data center. Center (500, -334), faces south, 196 x 96 x 20. Cooling yard at the west end, power yard at the east end.
   What the site's own page says such a building needs can be read from outside: the chillers are inside, three cooling towers stand behind a wall that sends their sound up and away
   from the town, the generators are cased and only run when the power fails, and rain from the lot goes to a dry, stony basin first.
   Opens: system.html#data, and the walk inside. */
(function(){
'use strict';
const C=window.City,{T,PI,V,mix,clamp,smooth,rng,fbm,vn,high,K,WI,Pen,along,CUT,DUMP,rgb}=C.parts,{STEEL,DARK,PALE,CONC,WARM,LED,COOL}=C.tone,{HP}=C.kit;
const WHITE=[.84,.93,1],SUP='#3f86a8',RET='#79b4c4',GAL='#8d999d';
function data(p){p.at(500,-334,0,()=>{
 p.flat(-176,-84,168,112,.05,'#3b4346',K.lot,{seed:2});p.shadeBox(0,0,196,96,23);
 /* The hall: insulated wall panels, no windows, a concrete base, a drip edge and a pale cap. */
 p.block(0,0,0,196,20,96,'#939fa5',{wall:WI.panel,seed:16,capc:'#cfd7d9',roofc:'#7d868a'});p.box(0,0,0,197.2,2.2,97.2,'#6f7778',{topc:'#8a9293'});
 for(const [x,z,w,d] of [[0,48.3,196.8,.7],[0,-48.3,196.8,.7],[98.3,0,.7,97],[-98.3,0,.7,97]])p.box(x,18.6,z,w,.7,d,'#cfd7d9');
 for(let i=0;i<7;i++){const x=-94+i*21.6;if(x>46)continue;p.box(x,2.2,48.35,1,16.4,.5,'#7f8b91');p.box(x,1,48.9,1.4,1.6,1.2,'#6a7579')}
 // Wall lamps, each with its pool of light, and two plain steel doors with a step.
 for(const x of [-80,-44,-8,28]){p.box(x,14.6,48.9,2.4,.9,1.4,'#eaf6ff',{wall:K.glow,under:1,g:240});p.glowAt(x,55,24,WHITE,.85);p.halo(x,14.4,50,6,WHITE,.45)}
 for(const x of [-62,10]){p.box(x,.4,48.6,4.2,7.6,.5,'#5c6b72');p.box(x,0,51,6,.5,4,'#8d9293');p.box(x,8.2,49.6,5.4,.3,2.6,'#cfd7d9')}
 /* The front office: glass, a deep canopy on two posts, people going home. */
 p.box(76,0,51,48,15,6,'#a8b6bc',{wall:{all:WI.panel,s:WI.office},seed:3,topc:'#7d868a'});p.box(76,15,51,49,.8,7,'#cfd7d9');p.box(84,10.8,58.4,20,1,9.4,'#dfe5e5');p.quad([74.4,10.75,62.8],[93.6,10.75,62.8],[93.6,10.75,54.4],[74.4,10.75,54.4],[0,-1,0],'#fff2dc',K.glow,{g:90});for(const x of [75.4,92.6])p.box(x,0,62,.8,10.8,.8,'#cfd7d9');p.box(84,.1,54.3,7,8.6,.4,'#ffe7c2',{wall:K.glow,g:60});p.box(84,.1,54.6,.3,8.6,.3,'#40494d');
 p.flat(72,54,96,66,.2,'#7f8788',K.lot,{seed:3});p.glowAt(84,63,26,[1,.86,.64],.6,{w:18,d:4});p.halo(84,9.6,60,12,[1,.86,.62],.4);for(const [x,z,c] of [[80,66,'#4f7f93'],[82.6,68,'#8a3b34'],[88,72,'#c9cdcc']])p.person(x,z,c);
 /* Roof: six low outside-air boxes that keep the rooms a little above outside pressure. Nothing big up here: the chillers stand inside. */
 // They stand on the south side and start 68 ft from the towers: the wind carries the steam over the other half of the roof.
 for(let i=0;i<6;i++){const x=-34+i*23;p.box(x,20,24,10.2,.9,10.2,'#5d6669');p.box(x,20.9,24,9,2.4,9,'#a5b0b2',{wall:{all:1,w:K.louver},seed:2,topc:'#96a1a3'});p.at(0,24,0,()=>p.prof([[x-4.5,21.2],[x-6.3,21.2],[x-4.5,23.2]],7,'#97a2a4'));p.box(x+3,20,29.6,1,2.2,.7,'#cfd4d3')}
 for(let i=0;i<6;i++){p.box(-84+i*33,20,38,2.2,.5,2.2,'#4c5457');p.cyl(-60+i*26,20,8,.4,2.4,'#b9bfbf',{seg:7})}p.box(48,20,-20,7,2.6,5,'#7d8688',{topc:'#9aa5a7'});for(const s of [-1,1]){p.bar([90+s*.9,19,-48.9],[90+s*.9,26,-48.9],.2,'#d1b45a')}for(let i=0;i<13;i++)p.bar([89.1,1.5+i*1.7,-48.9],[90.9,1.5+i*1.7,-48.9],.16,'#d1b45a');for(const s of [-1,1])p.bar([90+s*.9,0,-48.9],[90+s*.9,19,-48.9],.2,'#d1b45a');

 /* West: the cooling yard. The wall is as high as the tops of the fans. It is open to the north and above, so the towers can breathe and the sound goes up. */
 p.flat(-150,-60,-98.8,53,.1,'#6d7576',K.lot,{seed:3});
 for(const z of [-28,0,28]){p.shadeBox(-113,z,11,11,15);for(const a of [-4.6,4.6])for(const b of [-4.6,4.6]){p.box(-113+a,0,z+b,1.8,.5,1.8,'#9a9c95');p.bar([-113+a,.4,z+b],[-113+a,4,z+b],.7,GAL)}for(const s of [-1,1]){p.bar([-118,3.7,z+s*4.6],[-108,3.7,z+s*4.6],.8,GAL);p.bar([-113+s*4.6,3.7,z-5],[-113+s*4.6,3.7,z+5],.8,GAL)}
  p.tower(-113,4,z,10,{h:10.7,plume:1.1});
  // Each tower: warm water comes in high on the header side, cool water leaves the basin low. A valve on every branch.
  p.pipe([[-102.6,13,z+2.6],[-107.6,13,z+2.6]],.62,RET,{seg:8});p.pipe([[-105,2.4,z-2.6],[-113,2.4,z-2.6],[-113,5,z-2.6]],.62,SUP,{seg:8});p.box(-104.8,12.1,z+2.6,.7,1.8,1.8,'#c4482f');p.box(-106.6,1.5,z-2.6,.7,1.8,1.8,'#c4482f')}
 // Two headers on stands, along the towers and into the west wall: one warm, one cool. Both ends are capped.
 for(const [x,y,c,za] of [[-102.6,13,RET,18],[-105,2.4,SUP,12]]){p.pipe([[x,y,-36],[x,y,36]],1.05,c,{seg:10});for(const s of [-1,1])p.pipe([[x,y,s*36],[x,y,s*36.8]],1.3,'#8fa1a8',{seg:10});for(const z of [-34,-14,14,34])if(y>5){p.bar([x,0,z],[x,y-1,z],.6,GAL)}else p.box(x,0,z,1.4,1.4,1.6,'#6d7779');for(const s of [0,1])p.pipe([[x,y,za-s*22-7],[-97.6,y,za-s*22-7]],.95,c,{seg:9})}
 p.box(-124,0,-52,8,7.4,5,'#aab4b6',{wall:{all:1,s:K.louver},seed:1,topc:'#8d979a'});p.pipe([[-119.8,2.4,-52],[-105,2.4,-52],[-105,2.4,-36]],.5,SUP,{seg:7});p.box(-112,0,-52,1.2,1.7,1.2,'#6d7779');
 const wall=(x,z,w,d)=>{p.box(x,0,z,w,16,d,'#98a19b',{wall:WI.panel,topc:'#c3cac5',seed:3});p.box(x,16,z,w+.5,.5,d+.5,'#c3cac5');p.box(x,0,z,w+1.2,1.1,d+1.2,'#6f7778')};wall(-134,0,1.4,108);wall(-117.3,54,33.4,1.4);for(let i=0;i<=8;i++)p.box(-135.2,0,-53+i*13.25,1,16.2,1,'#7f8983');p.shadeBox(-134,0,2,108,14);p.shadeBox(-117,54,33,2,12);
 // The yard is lit from the wall, low and inward.
 for(const z of [-40,-13,13,40]){p.box(-133,11,z,.9,.8,1.8,'#eaf6ff',{wall:K.glow,g:230});p.glowAt(-124,z,20,WHITE,.8)}p.person(-122,-14,'#e0862c');p.person(-121,-10.6,'#4f7f93');p.box(-120.4,0,-17,2.4,1.4,1.2,'#c4482f');

 /* East: the power yard. Three cased generators, each on its own fuel tank, stacks at the far end from the building. No smoke: they wait. */
 p.flat(99,-50,164,30,.09,'#6d7576',K.lot,{seed:3});
 for(const z of [-32,-10,12]){p.shadeBox(118,z,24,10,11);p.at(118,z,0,()=>{
   p.box(0,0,0,25,.7,12,'#8f928b');p.box(0,.7,0,22,2,9,'#454e52');p.box(0,2.7,0,22,7.6,9,'#b8b29a',{wall:{all:1,w:K.louver,e:K.louver},seed:5,topc:'#a59f88'});p.box(0,10.3,0,22.6,.35,9.6,'#8f8a76');
   for(const x of [-7.4,-3.2,1]){p.box(x,3.2,4.6,3.6,6.4,.16,'#a39d86');p.box(x+1.3,6,4.75,.3,1,.2,'#3c4448')}p.box(5.4,4.6,4.6,3,3.4,.2,'#2c3439');p.box(5.4,5.4,4.75,1.4,1,.1,'#7fe0a0',{wall:K.glow,g:90});
   p.box(-6.5,10.6,0,6,2.2,7.4,'#a59f88',{wall:K.louver,seed:2});p.box(8.8,10.6,0,3,1.4,3,'#6f6c60');p.cyl(8.8,12,0,.75,4.6,'#a9b2b4',{seg:10});p.cyl(8.8,16.3,0,1,.5,'#7f898c',{seg:10});p.box(10.4,1.2,4.7,1.2,1.4,.5,'#c2912f');p.pipe([[-10,2.6,3.4],[-10.4,3.8,4.9],[-10.4,6.6,4.9]],.14,'#8f999b',{seg:5})})}
 // Switchgear between them and the building: the box that picks street power or generators. Its back is on the wall and 5 ft stay free in front of the doors, so the cables cross under steel lids.
 p.box(100.3,0,-10,4.6,.6,54,'#8f928b');for(let i=0;i<7;i++)p.box(100.3,.6,-33+i*7.6,3.4,7.4,7,'#8fa39a',{wall:{all:1,e:0},seed:i,topc:'#7a8c84'});for(const z of [-32,-10,12]){p.flat(102.6,z-1.1,105.5,z+1.1,.17,'#828c8f',K.lot,{seed:3});p.box(99,14,z,2.6,1,2,'#9aa5a7');p.box(99.3,8,z,1,6.6,2,'#9aa5a7')}
 // Three transformers. Each has its own curb, a yellow post at each corner on the drive side, and cables in a trench with steel lids.
 for(const z of [-32,-10,12]){p.box(144,0,z,15,.7,12,'#9a9c95');p.box(144,.7,z,14,.35,11,'#565f62',{top:K.lot,seed:2});p.at(0,0,0,()=>p.transformer(144,z,.98,0),.5);p.shadeBox(144,z,10,10,8);p.flat(131,z-1.1,137,z+1.1,.16,'#8d979a',K.paint)}
 p.flat(132.4,-34,134.6,24,.17,'#828c8f',K.lot,{seed:3});p.flat(106,18.6,134.6,20.8,.17,'#828c8f',K.lot,{seed:3});for(const z of [-24,-2,20]){p.cyl(152.6,0,z+1,.45,3.6,'#d8b52e',{seg:7});p.cyl(152.6,0,z+5,.45,3.6,'#d8b52e',{seg:7})}
 // The line from the substation comes down this pole (sub.js brings the wires) and goes into the ground at the green switch box.
 p.box(150,0,-46,7,.6,6,'#9a9c95');p.box(150,.6,-46,6,5.4,4.6,'#4f7a63',{topc:'#5f8a73'});p.pipe([[156.4,.2,-44.6],[156.4,26,-44.6]],.32,'#8f999b',{seg:7});p.flat(150.6,-45.4,156.6,-43.8,.18,'#828c8f',K.lot,{seed:3});p.flat(147.6,-43,149.8,-38,.18,'#828c8f',K.lot,{seed:3});for(const z of [-21,1])p.lamp(160,z,-HP,{h:20,k:.6,r:46,c:[.92,.96,1],hex:'#eef6ff'});p.person(126,-20.6,'#e0862c');

 /* The lot: a 9 ft fence, a gate with a booth, cars in rows outside it, a walk that is lit. */
 p.fence([[-150,64],[52,64]],9);p.fence([[104,64],[165,64],[165,-66],[-150,-66],[-150,64]],9);p.box(102,0,60,6,.5,7,'#9a9c95');p.box(102,.5,60,5,7.6,6,'#aab4b6');p.box(102,4,60,5.1,3,6.1,'#ffdfae',{wall:K.glow,g:70});for(const a of [-2.5,0,2.5])for(const b of [-3,3])p.box(102+a,4,60+b,.35,3,.35,'#8d979a');p.box(102,8.1,60,6.4,.5,7.4,'#cfd7d9');p.glowAt(102,66,14,WARM,.5);
 for(const [a,b] of [[56,74]]){p.bar([a,3.4,64],[b,3.4,64],.5,'#e9c23a');p.box(a-.6,0,64,1.4,4.2,1.4,'#d8b52e');p.bar([b,0,64],[b,3.4,64],.4,'#7b868a')}
 const r=rng(17);p.flat(20,66,162,104,.08,'#30373b',K.lot,{seed:0});p.flat(26,84,154,102,.12,'#2b3136',K.lot,{seed:4,U:126,W:18});
 // Fourteen cars. Two stand at the chargers by the walk.
 const COL=['#7f8a90','#8a3b34','#2f4a5f','#c9cdcc','#4b5a4a','#a9b0b2','#3a3f44','#b0a58f'];[0,1,2,3,4,6,7,8,9,10,11,12,13].concat(5).forEach((i,n)=>{if(n<14)p.car(30.5+i*9,93,HP+(r()>.5?PI:0),COL[Math.floor(r()*8)],0,.1)});for(const x of [35,44]){p.box(x,0,103,1,4.4,.8,'#dfe5e5');p.box(x,3.2,102.55,.6,.6,.1,'#7fe0a0',{wall:K.glow,g:140})}
 for(const [x,z] of [[-60,80],[30,80],[-60,-60],[60,-60],[-146,-62],[-146,70]])p.lamp(x,z,x===-146?-HP*(z>0?1.3:.6):z>0?PI:0,{h:24,k:.8,r:66,c:[.92,.96,1],hex:'#eef6ff'});

 /* The storm basin. It is dry. Rain from the lot runs down a stone chute, drops its dirt here and leaves slowly by the grate at the low end. */
 const ring=(k,y)=>[[-240,-34],[-222,-47],[-200,-50],[-176,-46],[-160,-36],[-152,-20],[-151,-2],[-156,18],[-168,34],[-188,42],[-208,42],[-226,34],[-237,18],[-242,-8]].map(([x,z])=>[-196+(x+196)*k,y,-4+(z+4)*k]),L=[ring(1,.12),ring(.93,1.5),ring(.86,1.55),ring(.66,.35)],n=L[0].length;
 for(const [a,b,c] of [[0,1,'#5d6a50'],[1,2,'#6b765a'],[2,3,'#837e70']])for(let i=0;i<n;i++){const j=(i+1)%n,q=L[a][i],w=L[a][j],e=L[b][j],f=L[b][i],mx=(q[0]+w[0])/2+196,mz=(q[2]+w[2])/2+4,l=Math.hypot(mx,mz),s=a===0?1:a===2?-1:0;p.quad(q,w,e,f,[mx/l*.35*s,.93,mz/l*.35*s],c,K.lot,{seed:a===2?2:0})}
 p.poly(L[3].map(q=>[q[0],q[2]]),.36,'#6f6b60',K.lot,{seed:2});p.band([[-227,2],[-214,-8],[-199,-12],[-184,-10],[-168,-6]],2.6,.42,'#8a8475',K.lot,{seed:2,flat:1});
 {const g=rng(29),S=['#7d776a','#6b665a','#8a8476','#5f5b51'];for(let i=0;i<58;i++){const f=g()*2*PI,k=i<30?.70+g()*.14:g()*.66,x=-196+Math.cos(f)*44*k,z=-4+Math.sin(f)*45*k,s=.9+g()*(i<30?2.2:1.5);p.cyl(x,k>.66?.2+(k-.66)*5.6:.2,z,s*.85,s*.6,S[i%4],{seg:5,r2:s*.5})}for(let i=0;i<9;i++)p.at(-156+i*3.4-(i*2.2),-22+i*.6,g()*6,()=>p.box(0,0,0,2.4,.7,2,S[i%4]),.6)}
 p.box(-228,.2,2,5,3,5,'#a5a198');p.box(-228,3.2,2,4,.3,4,'#4b5357',{top:K.louver,seed:2});p.flat(-160,-26,-150,-20,.2,'#8d8a80',K.lot,{seed:2});for(const [x,z] of [[-246,-30],[-238,36],[-170,50],[-148,-44],[-214,-56]])p.tree(x,z,.8,'sage')})}
C.place.data=p=>data(p);
})();
