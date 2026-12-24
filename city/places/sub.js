/* The town's substation. Center (752, -336). The big wires come through the gap in the hills and land on the tall steel frame. From there you can follow the power with your eye:
   frame, breaker, high bus, two transformers, low bus, breakers, and out on three wood pole lines: the town, the mine, the data center. Every wire starts and ends on something.
   Opens: data-center.html. */
(function(){
'use strict';
const C=window.City,{T,PI,V,mix,clamp,smooth,rng,fbm,vn,high,K,WI,Pen,along,CUT,DUMP,rgb}=C.parts,{STEEL,DARK,PALE,CONC,WARM,LED,COOL}=C.tone,{HP}=C.kit;
const S='#98a4aa',INS='#96603f',TUBE='#ccd5d8',WOOD='#5d4f41';
function sub(p){p.at(752,-336,0,()=>{
 // Crushed rock, no grass and no trees: it keeps feet dry and safe, and nothing here may burn.
 p.flat(-78,-84,66,84,.06,'#6a6c67',K.lot,{seed:2});p.flat(-4,60,24,116,.09,'#565c5d',K.lot,{seed:3});p.fence([[-76,82],[0,82]],9);p.fence([[20,82],[64,82],[64,-82],[-76,-82],[-76,82]],9);
 for(const [a,b] of [[0,9.6],[20,10.4]]){p.fence([[a,82],[b,82]],8.4);p.bar([a,0,82],[a,10,82],.7,S)}p.bar([0,4.2,82.2],[20,4.2,82.2],.3,'#e9c23a');
 const wires=(a,b,s=1.4)=>p.wire(a,b,s,5),post=(x,y,z,h,r=.42)=>{p.cyl(x,y,z,r,h,INS,{seg:7,r2:r*.6});p.cyl(x,y+h*.45,z,r*1.3,.3,INS,{seg:7})},
  // Porcelain with its sheds: a string between two points, thick enough to be seen as what it is.
  sheds=(a,b,r,n)=>{p.pipe([a,b],r*.52,INS,{seg:6});for(let i=0;i<n;i++){const t=(i+.6)/(n+.2),e=.17/n,q=k=>[0,1,2].map(j=>mix(a[j],b[j],k));p.pipe([q(t-e),q(t+e)],r,INS,{seg:8})}},lattice=(x,z,h,w=1.5)=>{for(const a of [-w,w])for(const b of [-w,w])p.bar([x+a,0,z+b],[x+a*.45,h,z+b*.45],.42,S);for(let i=0;i<7;i++){const a=w*(1-.55*i/7),b=w*(1-.55*(i+1)/7),y=h*i/7,Y=h*(i+1)/7;p.bar([x-a,y,z+a],[x+b,Y,z+b],.26,S);p.bar([x+a,y,z-a],[x+b,Y,z+b],.26,S)}p.box(x,0,z,4.6,1,4.6,'#94968f')};
 const vfan=(x,y,z,r,nx)=>{const q=[];for(let i=0;i<=12;i++){const f=i/12*2*PI;q.push(p.v(x,y+Math.cos(f)*r,z+Math.sin(f)*r,nx,0,0,rgb(DARK),1,Math.sin(f),Math.cos(f),1,1,K.fan,1,0))}const m=p.v(x,y,z,nx,0,0,rgb(DARK),1,0,0,1,1,K.fan,1,0);for(let i=0;i<12;i++)p.i.push(m,q[i],q[i+1])};
 /* The take-off frame: 108 ft wide, 46 high. Three wires land in its east bay on strings of insulators. The spikes catch lightning. */
 for(const x of [-62,-8,46]){lattice(x,-46,46,2);p.bar([x,46,-46],[x,60,-46],.34,S)}for(const [y,w] of [[46,.9],[42.6,.7]])for(const z of [-47,-45])p.bar([-62,y,z],[46,y,z],w,S);for(let i=0;i<18;i++){p.bar([-62+i*6,46-3.4*(i%2),-45],[-56+i*6,46-3.4*((i+1)%2),-45],.32,S)}
 p.box(-62,60,-46,1,1.5,1,'#ff2a18',{wall:K.blink,top:K.blink,g:60,seed:2});p.halo(-62,61,-46,9,[1,.12,.05],.6);
 const LAND=[1,19,37];for(const x of LAND){sheds([x,43,-47],[x,42,-51.4],.62,6);sheds([x,42.6,-46],[x,37.8,-45.6],.58,6);wires([x,42,-51.4],[x,37.8,-45.6],1.6)}
 /* A breaker: a steel tank per phase with two leaning bushings. It is the switch that can stop the whole flow. */
 const breaker=(x,z,s=1,rot=0)=>p.at(x,z,rot,()=>{p.box(0,0,0,11*s,.6,7*s,'#94968f');for(const a of [-4.4,4.4])p.bar([a*s,.6,0],[a*s,5*s,0],.6,S);p.bar([-5*s,5*s,0],[5*s,5*s,0],.7,S);p.box(-6.2*s,.8,0,2.2*s,5.4*s,3*s,'#a9b2b0',{wall:1});for(const a of [-3.4,0,3.4]){p.pipe([[a*s,6*s,-2.6*s],[a*s,6*s,2.6*s]],1.05*s,'#8f9c9e',{seg:9});for(const q of [-1,1]){sheds([a*s,6.8*s,q*1.6*s],[a*s,11.6*s,q*3.4*s],.5*s,5);p.bar([a*s,11.5*s,q*3.36*s],[a*s,12.4*s,q*3.7*s],.3*s,TUBE)}}});
 breaker(19,-37,1.25);for(let i=0;i<3;i++){const x=19+[-4.25,0,4.25][i];wires([LAND[i],37.8,-45.6],[x,15.4,-41.6],1)}
 /* Two buses on steel supports 28 ft high: three bright tubes each, on porcelain. */
 const bus=(z,xs,a,b)=>{for(const x of xs){for(const q of [-5.6,5.6]){p.bar([x,0,z+q],[x,22.6,z+q],.8,S);p.box(x,0,z+q,2.4,.8,2.4,'#94968f')}p.bar([x,22.6,z-8],[x,22.6,z+8],.95,S);p.bar([x,12,z-5.6],[x,22.4,z+5.6],.32,S);for(const q of [-6.6,0,6.6])post(x,23,z+q,4.6)}for(const q of [-6.6,0,6.6]){p.pipe([[a,28,z+q],[b,28,z+q]],.34,TUBE,{seg:6});for(const e of [a,b])p.box(e,27.5,z+q,.9,.9,.9,TUBE)}};
 bus(-19,[-56,-8,40],-58,42);bus(37,[-54,-8,36],-56,38);for(let i=0;i<3;i++)wires([19+[-4.25,0,4.25][i],15.4,-32.4],[19+[-4.25,0,4.25][i],28,-19+[-6.6,0,6.6][i]],.7);
 /* Two transformers, 30 ft of air between them, each in its own curb that can hold all of its oil. */
 const big=(x,z)=>p.at(x,z,0,()=>{p.shadeBox(0,0,22,14,15);for(const [a,b,w,d] of [[0,11.6,31,.9],[0,-11.6,31,.9],[15.1,0,.9,24],[-15.1,0,.9,24]])p.box(a,0,b,w,1.5,d,'#a5a79f');p.flat(-14.7,-11.2,14.7,11.2,.4,'#77766e',K.lot,{seed:2});p.box(0,.3,0,17,.9,11,'#94968f');
   p.box(0,1.2,0,13,8.8,7.6,'#93a1a4');p.box(0,10,0,13.8,.5,8.4,'#a3b0b2');for(const s of [-1,1])for(let i=0;i<5;i++)p.box(-5.2+i*2.6,1.6,s*3.95,.4,8,.4,'#83918f');
   // Radiators: thin plates full of oil. Fans at the outer ends push air through them.
   for(const s of [-1,1]){for(const y of [2.6,9])p.pipe([[s*6.5,y,-1],[s*7.4,y,-1]],.5,'#83918f',{seg:7});for(let i=0;i<7;i++)p.box(s*9,2,-4.2+i*1.4,3.6,7.6,.42,'#8a999b');p.box(s*9,9.5,0,1.2,.7,9.6,'#83918f');p.box(s*9,1.5,0,1.2,.6,9.6,'#83918f');for(const zz of [-2.4,2.4]){p.pipe([[s*10.9,5.6,zz],[s*11.5,5.6,zz]],2.1,'#9fabad',{seg:12});vfan(s*11.45,5.6,zz,2,s)}}
   p.pipe([[-5.4,14.4,-.4],[5.4,14.4,-.4]],1.35,'#a3b0b2',{seg:12});for(const s of [-1,1]){p.bar([s*4,10.4,-.4],[s*4,13.4,-.4],.5,'#83918f');p.disc(0,0,0,.01,'#83918f',0,{seg:3})}
   for(const a of [-4.4,0,4.4]){p.box(a,10.4,-2.9,1.5,1.2,1.5,'#83918f');p.cyl(a,11.6,-2.9,.62,6,INS,{seg:9,r2:.3});for(const h of [1.2,2.6,4])p.cyl(a,11.6+h,-2.9,.86-.07*h,.28,INS,{seg:9});p.cyl(a,17.6,-2.9,.2,.7,TUBE,{seg:6});p.cyl(a*.8,10.4,2.7,.5,3,INS,{seg:8,r2:.3});p.cyl(a*.8,13.4,2.7,.18,.6,TUBE,{seg:6})}
   p.box(4.6,1.2,4.7,2.6,5.6,1.5,'#b7bfbd');p.box(4.6,4.8,5.5,.8,.8,.1,'#7fe0a0',{wall:K.glow,g:110})});
 for(const x of [-34,18]){big(x,8);for(let i=0;i<3;i++){wires([x+[-4.4,0,4.4][i],18.2,5.1],[x+[-4.4,0,4.4][i],28,-19+[-6.6,0,6.6][i]],1);wires([x+[-3.52,0,3.52][i],13.9,10.7],[x+[-3.52,0,3.52][i],28,37+[-6.6,0,6.6][i]],1)}}
 /* One breaker for each line that leaves. */
 breaker(-23,57,.85);for(let i=0;i<3;i++){const x=-23+[-2.89,0,2.89][i];wires([x,10.5,53.9],[x,28,37+[-6.6,0,6.6][i]],.6)}
 for(const z of [25,49]){breaker(-65,z,.8,HP);for(let i=0;i<3;i++){const zz=z-[-2.72,0,2.72][i];wires([-62,9.9,zz],[-56,28,37+[6.6,0,-6.6][i]],.6)}}
 /* The control house: no windows to speak of, two wall-hung cooling units because relays do not like heat, and a trench with lids that carries its wires. */
 p.shadeBox(46,62,28,18,11);p.box(46,0,62,29,.8,19,'#94968f');p.box(46,.8,62,28,10.2,18,'#b0b1a4',{wall:{all:WI.panel,s:WI.shed},seed:1,skip:'t'});p.gable(46,11,62,28,18,2.4,'#7d888b',{k:K.seam,gc:'#b0b1a4',over:1});for(const z of [57,65]){p.box(31.2,2.6,z,1.7,6.8,3.4,'#c3cac8',{wall:{all:1,w:K.louver},seed:2});p.box(31.2,9.4,z,1.9,.3,3.6,'#a5aeac')}p.box(38,.8,71.2,3.6,7.4,.3,'#5c6b72');p.box(38,8.6,71.6,1.6,.6,1,'#ffe7c2',{wall:K.glow,g:230});p.halo(38,8.4,72.4,6,WARM,.6);p.glowAt(38,76,18,WARM,.8);p.flat(-62,49.6,34,52,.16,'#8b9396',K.lot,{seed:3});p.flat(-1,20,1.4,52,.16,'#8b9396',K.lot,{seed:3});
 for(const [x,z,r] of [[-70,-66,.8],[62,-24,-HP],[-70,70,2.3],[58,38,-2.2],[-8,24,PI]])p.lamp(x,z,r,{h:26,k:.75,r:64,c:[.92,.96,1],hex:'#eef6ff'});p.person(6,64,'#e0862c');p.person(9,61,'#e0862c');p.van?.(44,46,HP,0)});

 /* The big line over the hills: five steel towers, three wires and one thin wire on top that takes the lightning. */
 const T0=[753,789,771].map(x=>[x,42,-387.4]),L=[[792,-474,.2],[806,-690,.1],[850,-930,.25],[930,-1190,.3],[1030,-1480,.3]];let prev=T0,cap=[[798,60,-382]];for(const [x,z,r] of L){const y=high(x,z),n=p.pylon(x,z,96,r,y);p.hang(prev,n,prev===T0?4:16);const q=[[x,y+96,z]];p.hang(cap,q,prev===T0?3:12);prev=n;cap=q}
 /* Wood poles. The arms stand square to the line. */
 const dir=(a,b)=>{const l=Math.hypot(b[0]-a[0],b[1]-a[1])||1;return[(b[0]-a[0])/l,(b[1]-a[1])/l]},pole=(x,z,d,h=40,drop=0)=>{const y=Math.max(0,x<268&&z<-846&&z>-1016&&x>-392?CUT.pad:high(x,z)),ax=-d[1],az=d[0],Y=y+h-2.6-drop,q=[-4.6,0,4.6].map(k=>[x+ax*k,Y+(k?1.6:4.2-(drop?2.6:0)),z+az*k]);if(!drop)p.pipe([[x,Math.min(y,C.parts.drawn(x,z)[0])-1,z],[x,y+h,z]],.55,WOOD,{seg:6});p.bar([x-ax*5.4,Y,z-az*5.4],[x+ax*5.4,Y,z+az*5.4],.6,WOOD);for(const k of [-1,1])p.bar([x,Y-2.4,z],[x+ax*3*k,Y,z+az*3*k],.28,S);for(const e of q)p.cyl(e[0],e[1]-1.4,e[2],.32,1.4,INS,{seg:6});return q};
 const run=(from,pts,s=4.5,first)=>{let a=from;pts.forEach((q,i)=>{const b=pts[i+1],o=i?pts[i-1]:first||pts[1],d=b&&i?dir(o,b):b?dir(q,b):dir(o,q),n=pole(q[0],q[1],d,q[2]||40);if(a){const r=Math.hypot(a[0][0]-n[0][0],a[0][2]-n[0][2])>Math.hypot(a[0][0]-n[2][0],a[0][2]-n[2][2]);p.hang(a,r?[n[2],n[1],n[0]]:n,s)}a=n});return a};
 // West: one tall pole carries two lines. The upper one goes on to the mine, behind the mill. The lower one drops to the data center's switch box.
 const out=(z)=>[-1,0,1].map(k=>[752-68,10.2,-336+z+k*2.72]),P0=[671,-302,48],up=pole(P0[0],P0[1],[0,-1],48),low=pole(P0[0],P0[1],[0,-1],48,8);p.hang(out(25),up,.8);p.hang(out(49),low,.8);
 run(up,[[670,-404,46],[612,-478],[520,-512],[440,-545],[404,-620],[386,-742],[318,-862,46],[218,-990,44],[115,-1003],[20,-1003],[-45,-1003,34]],5,P0);
 {const q=[-54.4,-45,-35.6].map(x=>[x,CUT.pad+8.6,-985]),n=[-4.6,0,4.6].map(k=>[-45+k*0,CUT.pad+34-1+(k?0:2.6),-1003+k]);p.hang([[-45,CUT.pad+33,-1007.6],[-45,CUT.pad+35.6,-1003],[-45,CUT.pad+33,-998.4]],q,1.2)}
 {const n=pole(656.4,-380,[0,-1],32);p.hang(low,n,2.4);p.hang(n,[-1,0,1].map(k=>[656.4+k*.3,26.2,-378.6]),.3)}
 // South and west: the town. The last pole carries the wires down a pipe into the ground, as streets do.
 {const e=run([-1,0,1].map(k=>[752-23+k*2.89,10.5,-336+60.1]),[[728,-240],[671,-240],[500,-240],[362,-240],[190,-240],[40,-240],[-110,-240,38]],4,[728,-276]);p.pipe([[-110,0,-239.2],[-110,30,-239.2]],.3,'#8f999b',{seg:6});p.hang(e,[-1,0,1].map(k=>[-110+k*.3,30.2,-239.2]),.3);p.bar([-110.4,33,-240],[-128,0,-240],.16,'#8f999b')}}
C.place.sub=p=>sub(p);
})();
