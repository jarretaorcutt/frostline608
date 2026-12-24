/* The trade school, the student's home. Center (6, 0), faces south. An L: classrooms along the street, the lab behind their right half, the training yard in the crook.
   Opens: lessons, lab design, the Section 608 practice exam, recovery bench, for teachers.
   Also in here: City.bits, the small parts a tech looks for (gas drop, meter set, roof hatch, ladder, drain, guard rail, back door, cylinders).
   main.js, kitchen.js, service.js and cold.js draw with them, so this file loads before those four. */
(function(){
'use strict';
const C=window.City,{T,PI,V,mix,clamp,smooth,rng,fbm,vn,high,K,WI,Pen,along,CUT,DUMP,rgb}=C.parts,{STEEL,DARK,PALE,CONC,WARM,LED,COOL}=C.tone,{home,fine,parking,SKIN,TILE,HP,GRASS,LAWN,PAVE,ASPH,WALK,YARD,EARTH}=C.kit;
const GAS='#c9a23a',CU='#c0703c',INS='#1f2427',BLUE='#2f7fb8',RED='#c23a2c',YEL='#dcb233';
const B=C.bits={GAS,CU,INS,BLUE,RED,YEL,
 /** Packaged rooftop unit with its gas drop: shutoff, drip leg, then into the heat section. gz is where the main line runs. The intake hood looks west, into the wind. */
 unit(p,x,y,z,s,gz,rot=0){p.rtu(x,y,z,s,rot);const q=gz<z?-1:1,e=z+q*3.6*s,t=e+q*.95,g=x-3.2*s*Math.cos(rot);
  p.pipe([[g,y+1,gz],[g,y+1,t],[g,y+2.5,t],[g,y+2.5,e]],.17,GAS,{seg:5});p.cyl(g,y+.15,t,.13,.8,GAS,{seg:5});p.box(g,y+1.6,t,.5,.3,.8,RED);p.cyl(x+4.6*s*Math.cos(rot),y,z+q*(3.6*s+.3),.1,1.7,'#d9dfdf',{seg:5});return p},
 /** A gas main on wood blocks, along a list of points one foot above the roof. */
 main(p,pts,r=.24){p.pipe(pts,r,GAS);for(let i=1;i<pts.length;i++){const a=pts[i-1],b=pts[i],l=Math.hypot(b[0]-a[0],b[2]-a[2]);if(Math.abs(a[1]-b[1])>.1||l<8)continue;const n=Math.floor(l/11);for(let j=0;j<n;j++){const t=(j+.5)/n;p.box(mix(a[0],b[0],t),a[1]-1,mix(a[2],b[2],t),1.2,.72,1.2,'#6e5a41')}}return p},
 vent(p,x,y,z,h=2.2,r=.26){p.cyl(x,y,z,r*2.4,.3,'#353d40',{seg:6});p.cyl(x,y,z,r,h,'#b9bfbf',{seg:6})},
 drain(p,x,y,z){p.disc(x,y+.06,z,1.6,'#454d50',0,{seg:10});p.cyl(x,y,z,.5,.45,'#23292c',{seg:7})},
 rail(p,pts,y,h=3.5,c=YEL,step=6){for(let i=1;i<pts.length;i++){const a=pts[i-1],b=pts[i],l=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.round(l/step));for(const k of [h,h*.52])p.bar([a[0],y+k,a[1]],[b[0],y+k,b[1]],.17,c);for(let j=i>1?1:0;j<=n;j++){const X=mix(a[0],b[0],j/n),Z=mix(a[1],b[1],j/n);p.bar([X,y,Z],[X,y+h,Z],.17,c)}}},
 hatch(p,x,y,z){p.box(x,y,z,3.4,1.1,4.2,'#8f9a9c');p.box(x,y+1.1,z,3.9,.35,4.7,'#bcc5c5');B.rail(p,[[x-2.7,z+3.2],[x-2.7,z-3.2],[x+2.7,z-3.2],[x+2.7,z+3.2]],y)},
 ladder(p,x,z,rot,y1,y0=0){p.at(x,z,rot,()=>{for(const q of [-.8,.8]){p.bar([q,y0,.8],[q,y1+3.4,.8],.2,'#a4afb1');for(const y of [y0+2,(y0+y1)/2,y1-1])p.bar([q,y,.8],[q,y,0],.14,'#a4afb1')}const n=Math.floor((y1-y0)/1.5);for(let i=1;i<=n;i++)p.bar([-.8,y0+i*1.5,.8],[.8,y0+i*1.5,.8],.13,'#a4afb1')})},
 post(p,x,z){p.cyl(x,0,z,.27,3.5,YEL,{seg:7})},
 /** A steel door set back in its frame: pad, hood, and a light that shines down on both. rot turns its outside. */
 door(p,x,z,rot=0,o={}){const w=o.w||3.5,h=o.h||7.2,f=o.f||'#8b9698';p.at(x,z,rot,()=>{p.box(0,0,2.3,w+2.6,.35,4.6,'#8b8f8c',{skip:'n'});for(const q of [-1,1])p.box(q*(w/2+.25),.35,.45,.5,h+.4,.9,f,{skip:'n'});p.box(0,.35+h,.45,w+1,.45,.9,f,{skip:'n'});
  p.box(0,.35,.06,w,h,.12,o.c||'#46545b',{skip:'nt'});if(o.lite)p.box(0,4.3,.16,w*(o.lite===2?.7:.36),o.lite===2?2.9:2,.08,'#ffd9a0',{wall:K.glow,g:110,skip:'nt'});p.box(w*.36,3.5,.22,.16,.6,.2,'#cdd5d6',{skip:'n'});
  if(o.hood!==0)p.box(0,h+1.9,1.8,w+2.4,.3,3.6,o.hc||'#5f6b70',{skip:'n'});p.box(0,h+1.2,.55,1.1,.5,.7,'#ffe2b0',{wall:K.glow,g:220,skip:'n'});p.glowAt(0,4.5,o.r||15,WARM,o.k??.85);p.halo(0,h+1.3,1.3,4,WARM,.45)},o.y||0)},
 /** Gas meter set: riser, regulator, meter, then up the wall to H, over the parapet, down to one foot above the roof at R. Two posts keep trucks off it. Ends at local (1.3, R+1, -run). */
 meter(p,x,z,rot,H,R,run=3){p.at(x,z,rot,()=>{p.pipe([[-1.4,0,1.7],[-1.4,3.5,1.7],[-.5,3.5,1.7]],.13,'#8f999b',{seg:5});p.cyl(-1.4,2.1,1.7,.44,.3,'#78848a',{seg:8});p.box(0,1.5,1.7,1.5,1.8,1.1,'#a3adad');p.box(0,2.5,2.28,.7,.5,.1,'#e4e9e8',{skip:'n'});
  p.pipe(H?[[.4,3.5,1.7],[1.3,3.5,1.7],[1.3,3.5,.35],[1.3,H+.5,.35],[1.3,H+.5,-1.5],[1.3,R+1,-1.5],[1.3,R+1,-run]]:[[.4,3.5,1.7],[1.3,3.5,1.7],[1.3,3.5,-.2]],.17,GAS,{seg:5});for(const q of [-2.8,3])B.post(p,q,3.7)})},
 /** A tall cylinder with its cap on. */
 bottle(p,x,z,c,top,y=0,h=4.7,r=.40){p.cyl(x,y,z,r,h*.86,c,{seg:8,cap:false});p.cyl(x,y+h*.86,z,r,h*.07,top||c,{seg:8,r2:r*.5,cap:false});p.cyl(x,y+h*.92,z,r*.45,h*.09,'#cdd3d3',{seg:6})},
 /** Recovery cylinder: gray, yellow shoulders. */
 recovery(p,x,y,z){p.cyl(x,y,z,.5,1.45,'#8a9294',{seg:9,cap:false});p.cyl(x,y+1.45,z,.5,.42,YEL,{seg:9,r2:.32});p.cyl(x,y+1.85,z,.34,.32,YEL,{seg:7,cap:false})},
 /** A cage with a roof and a locked gate. bottles: [[x,z,body,top]] from its middle. */
 cage(p,x,z,w,d,h,bottles,c='#8d979a'){p.box(x,0,z,w,.5,d,'#7a8182');for(const a of [-1,1])for(const b of [-1,1])p.bar([x+a*w/2,0,z+b*d/2],[x+a*w/2,h,z+b*d/2],.34,c);p.fence([[x-w/2,z-d/2],[x+w/2,z-d/2],[x+w/2,z+d/2],[x-w/2,z+d/2],[x-w/2,z-d/2]],h-.3);p.box(x,h,z,w+1.4,.3,d+1.4,c,{top:1});for(const [a,b,e,t] of bottles)B.bottle(p,x+a,z+b,e,t,.5);const k=bottles.map(q=>q[1]);for(const b of new Set(k)){const L=bottles.filter(q=>q[1]===b).map(q=>q[0]);p.bar([x+Math.min(...L)-.6,3.4,z+b+.46],[x+Math.max(...L)+.6,3.4,z+b+.46],.1,'#dfe5e5')}},
 dial(p,x,y,z,r,c){for(const [R,e,k] of [[r,c,0],[r*.76,'#f2f4f1',.03]]){const m=[x,y,z+k];for(let j=0;j<9;j++){const a=j/9*2*PI,b=(j+1)/9*2*PI;p.tri(m,[x+Math.cos(a)*R,y+Math.sin(a)*R,z+k],[x+Math.cos(b)*R,y+Math.sin(b)*R,z+k],[0,.1,.99],e)}}},
 /** A glazed roof light with a low ridge, lit from the room below. n: bars along it. */
 skylight(p,x,y,z,w,d,h,n,c='#ffbd70',g=36){p.at(x,z,0,()=>{p.box(0,0,0,w+1.6,1.6,d+1.6,'#929da0');const X=w/2,Z=d/2,l=Math.hypot(h,X);for(const q of [-1,1]){p.quad([q*X,1.6,Z],[q*X,1.6,-Z],[0,1.6+h,-Z],[0,1.6+h,Z],[q*h/l,X/l,0],c,K.glow,{g:g*(q<0?1:.8)});p.tri([-X,1.6,q*Z],[X,1.6,q*Z],[0,1.6+h,q*Z],[0,0,q],c,K.glow,{g:g*.85})}
  for(let i=0;i<=n;i++){const a=-Z+i*d/n;for(const q of [-1,1])p.bar([q*X,1.66,a],[0,1.7+h,a],.3,'#e3e9e8')}p.bar([0,1.72+h,-Z],[0,1.72+h,Z],.42,'#e3e9e8')},y)},
 seat(p,x,z,rot=0){p.at(x,z,rot,()=>{p.box(0,1.3,0,5.6,.24,1.5,'#8a6844');p.bar([-2.8,2.5,-.8],[2.8,2.5,-.8],.5,'#8a6844');for(const q of [-2.2,2.2])p.box(q,0,-.1,.3,2.7,1.5,'#3a4347')})},
 /** Somebody at work: a hard hat or a cap, a bag of tools beside them. */
 worker(p,x,z,c,o={}){p.person(x,z,c,o.y||0);if(o.hat)p.cyl(x,(o.y||0)+5.32,z,.5,.34,o.hat,{seg:8,r2:.3});if(o.bag){p.box(x+1.1,(o.y||0),z+.5,1.3,.8,.7,o.bag);p.bar([x+.6,(o.y||0)+1.1,z+.5],[x+1.6,(o.y||0)+1.1,z+.5],.12,'#22282b')}}
};

/* ---------- a recovery bench: a small outdoor unit, gauges, recovery machine, cylinder on a scale, vacuum pump, nitrogen. Hooked up the way it is done. ---------- */
function bench(p,x,z,i){p.at(x,z,0,()=>{
 p.flat(-12.4,-5.6,9.4,7.4,.12,'#767f80',K.lot,{seed:3});for(const [a,b,c,d] of [[-12.4,-5.6,9.4,-5.1],[-12.4,6.9,9.4,7.4],[-12.4,-5.1,-11.9,6.9],[8.9,-5.1,9.4,6.9]])p.flat(a,b,c,d,.15,YEL,0,{U:0,W:0});
 p.shadeBox(0,0,9,3.6,3);p.box(0,2.72,0,9,.3,3.4,'#b98f5c');p.box(0,.7,0,8.4,.14,3,'#6c777b');for(const a of [-4.2,4.2])for(const b of [-1.4,1.4])p.bar([a,0,b],[a,2.75,b],.28,'#5d686c');
 // Its own light: a bar on two posts over the bench.
 for(const q of [-4.3,4.3])p.bar([q,3,-1.6],[q,8.4,-1.6],.2,'#7b868a');p.box(0,3.02,-1.6,8.6,2.3,.14,'#cfd5d2');p.box(0,8.2,-1.2,8.9,.35,1,'#ffe9c8',{wall:K.glow,topc:'#8c979a',g:230,top:0});p.glowAt(0,1.6,17,[1,.84,.6],1.15,{w:12,d:4});p.halo(0,8.2,-.7,8,[1,.84,.6],.55);
 // The unit being emptied, with its two service valves facing the bench.
 p.box(-8.8,0,.2,4.6,.3,4.4,'#8d9392');p.condenser(-8.8,.05,.2,1.12,0);p.shadeBox(-8.8,.2,3.6,3.6,3);p.box(-7.05,.7,.9,.4,.9,1.1,'#7d898b');
 p.box(-1.5,3.02,.2,1.7,1.25,1.15,i%2?'#2c6f93':'#c9622b');p.box(-1.5,4.27,.2,1.2,.2,.3,'#1f262a');for(const q of [-.42,.42])B.dial(p,-1.5+q,3.85,.8,.27,q<0?BLUE:RED);
 p.bar([1.1,3,-.6],[1.1,5.3,-.6],.12,'#7b868a');p.box(1.1,4.35,-.45,1.5,.36,.3,'#c8b06a');for(const q of [-.42,.42])B.dial(p,1.1+q,4.98,-.42,.36,q<0?BLUE:RED);
 // Blue and red from the unit to the gauges, yellow from the gauges to the machine, one more from the machine to the cylinder.
 p.pipe([[-6.85,1.35,.7],[-5.6,1.5,2.2],[-3,3.3,1.9],[-.6,3.25,1.2],[.5,4.35,-.2]],.085,BLUE,{seg:4});p.pipe([[-6.85,1,1.2],[-5.4,1,2.7],[-2.6,3.2,2.2],[.2,3.25,1.4],[1.6,4.35,-.2]],.085,RED,{seg:4});p.pipe([[1.1,4.35,-.2],[.9,3.3,.8],[0,3.15,.9],[-.65,3.6,.5]],.085,YEL,{seg:4});p.pipe([[-.65,3.35,.2],[1.6,3.1,1.5],[4.4,2.95,1.9],[6.2,2.6,1.2]],.085,YEL,{seg:4});
 p.box(6.2,0,1,1.7,.24,1.7,'#2c3337');p.box(4.1,2.98,1.2,.9,.12,.6,'#2c3337');p.box(4.1,3.1,1.2,.6,.05,.3,'#8be3c8',{wall:K.glow,top:K.glow,g:60});B.recovery(p,6.2,.24,1);
 p.pipe([[2.9,3.45,.2],[4,3.45,.2]],.34,'#3f7d53',{seg:8});p.box(2.6,3.02,.2,.8,.75,.7,'#37694a');p.box(3.3,3.02,.2,1.7,.12,.7,'#23292c');
 B.bottle(p,5.4,-1.2,'#2d3538','#2d3538');p.cyl(5.4,4.55,-1.2,.1,.6,'#c8a24a',{seg:5});B.dial(p,5.75,4.95,-1,.2,'#c8a24a');p.bar([4.3,2.9,-1.2],[5.9,2.9,-1.2],.1,'#dfe5e5');
 const c=['#c97a4a','#5b88a0','#7f9a63'][i];p.person(-4.4,3.9,c);p.person(2.2,3.6,i===1?'#d2c05a':'#b04a3c');p.person(-10.6,4.4,'#8c96a0')})}

/* ---------- one stall of the yard: a whole split system on one slab, small enough to take apart in a morning ---------- */
function stall(p,x,z){p.box(x+1.5,0,z,8.4,.32,5,'#8a9190');p.shadeBox(x+1.3,z,7.6,4,3.4);p.condenser(x,.1,z,1.12,0);
 p.box(x+4.5,.32,z-.5,1.9,4.2,1.9,'#c0c8c7');p.box(x+4.5,.7,z+.48,1.4,1.3,.08,'#59646a',{wall:K.louver,seed:1,skip:'nt'});p.box(x+4.5,4.52,z-.5,1.2,.7,1.2,'#8f9a9c');
 p.pipe([[x+1.6,1,z-.9],[x+2.5,1,z-.9],[x+3.55,2.3,z-.9]],.17,INS,{seg:5});p.pipe([[x+1.6,.72,z-.45],[x+2.6,.72,z-.45],[x+3.55,1.9,z-.45]],.09,CU,{seg:4});
 p.bar([x+2.6,0,z+2],[x+2.6,5,z+2],.24,'#7b868a');p.box(x+2.6,3.3,z+2.2,.95,1.4,.5,'#c9d0d0');p.box(x+3.15,3.8,z+2.2,.16,.6,.22,RED);p.pipe([[x+2.6,3.3,z+2],[x+2.6,1.3,z+1.9],[x+1.65,1.3,z+1.1]],.09,'#2a3033',{seg:4})}

/* ---------- the glass hall. Its front is clear: the stair, the gallery and the people behind it are really there. x -26 to 36, z 35 to 117, 35 high ---------- */
function hall(p){const x0=-25.3,x1=35.3,f=117,b=85,W=x1-x0,wood='#cf8a4c',M='#2a3237';
 p.shadeBox(5,75,62,84,36);p.block(5,0,76,62,35,82,'#c3c6c2',{wall:{all:WI.hall},skip:'s',seed:2,par:1.8,roofc:'#596266',capc:'#dfe3e0'});
 p.flat(x0,b,x1,f,.35,'#b0926c',K.glow,{g:30});p.quad([x0,34.6,f],[x1,34.6,f],[x1,34.6,b],[x0,34.6,b],[0,-1,0],'#d9b98c',K.glow,{g:18});
 for(let i=0;i<8;i++)for(const fl of [0,1]){const a=x0+i*W/8,e=a+W/8,y=fl?14.4:.35,h=fl?20:13,d=(i*5+fl*3)%4;p.quad([a,y,b],[e,y,b],[e,y+h,b],[a,y+h,b],[0,0,1],wood,K.glow,{g:25+d*5-fl*6});if(i%2===fl&&!(fl&&i===3)){p.box((a+e)/2,y,b+.2,3.6,7.6,.3,'#6b4a30',{wall:K.glow,g:34,skip:'nt'});p.box((a+e)/2,y+4,b+.45,1.4,2.4,.1,'#ffe0b0',{wall:K.glow,g:62,skip:'nt'})}}
 for(const [x,n] of [[x0,1],[x1,-1]])p.quad([x,.35,b],[x,.35,f],[x,34.6,f],[x,34.6,b],[n,0,0],'#c4874f',K.glow,{g:n>0?24:17});
 // The gallery to both upper floors, the stair up to it.
 p.box(5,13.2,90.6,W,1.2,11,'#f0e0c6',{wall:K.glow,g:22,top:0,topc:'#9c8a72'});p.box(5,13.0,96.2,W,.24,.3,'#ffe2ae',{wall:K.glow,g:210});B.rail(p,[[x0,95.9],[9.6,95.9]],14.4,3.5,'#e8ecea',7);B.rail(p,[[17.4,95.9],[x1,95.9]],14.4,3.5,'#e8ecea',7);
 const n=16,s0=-14,run=1.46;for(let i=0;i<n;i++)p.box(s0+(i+.5)*run,(i+1)*.88-.05,99.4,run+.1,.34,5.8,'#e9d9bd',{wall:K.glow,top:K.glow,g:26});for(const z of [96.6,102.2]){p.bar([s0-.4,.5,z],[s0+n*run,14.2,z],.75,'#efe9dc',{});p.bar([s0,4.2,z],[s0+n*run,17.9,z],.2,'#f3f5f3');for(let i=0;i<=4;i++){const x=s0+i*n*run/4,y=.6+i*3.42;p.bar([x,y,z],[x,y+3.5,z],.16,'#e8ecea')}}
 p.box(13.5,13.2,99.4,7.6,1.2,6.6,'#f0e0c6',{wall:K.glow,g:22,topc:'#9c8a72',top:0});B.rail(p,[[9.6,102.6],[17.3,102.6],[17.3,96]],14.4,3.5,'#e8ecea',4);p.box(13.5,.35,101,1.1,13,1.1,'#e4ddcf');
 // On the wall of the upper floor, the cycle every lesson comes back to: red on the hot side, blue on the cold side.
 {const g=q=>[5+Math.cos(q)*7.3,22.6+Math.sin(q)*7.3,b+.32];for(let i=0;i<24;i++)p.tri([5,22.6,b+.32],g(i/24*2*PI),g((i+1)/24*2*PI),[0,0,1],'#1b2226')}
 for(let i=0;i<24;i++){const a=i/24*2*PI,e=(i+1)/24*2*PI,g=q=>[5+Math.cos(q)*5.2,22.6+Math.sin(q)*5.2,b+.5];p.bar(g(a),g(e),1.05,i<12?'#ff4a28':'#2496ff',{k:K.glow,g:44})}for(let i=0;i<4;i++){const a=i*HP;p.box(5+Math.cos(a)*5.2,21.6+Math.sin(a)*5.2,b+.7,2,2,.7,'#ffe9c8',{wall:K.glow,top:K.glow,g:50})}
 // A machine to look at, a desk, seats, lamps hanging from the roof.
 p.box(-19,.35,109,7,1.1,7,'#efe8da');p.condenser(-19,1.4,109,1.35,0);p.box(26,.35,107,10,3.4,2.4,'#8a6040',{topc:'#efe8da'});p.person(26,104.6,'#2f8fa3',.35);for(const [x,z] of [[-6,111],[4,111]])B.seat(p,x,z,PI);
 for(const [x,y,z] of [[-18,24,104],[-8,28,109],[3,25,105],[13,29,110],[23,24,104],[30,28,110]]){p.bar([x,34.6,z],[x,y+1.5,z],.12,'#3a4347');p.cyl(x,y,z,1.1,1.5,'#ffe6bd',{seg:8,r2:.7,k:K.glow,g:240});p.halo(x,y+.6,z,7,WARM,.42)}
 for(const [i,c] of [[3,'#c97a4a'],[4.6,'#5b88a0'],[8,'#b04a3c'],[12,'#d2c05a']])p.person(s0+(i+.5)*run,98+(i*7)%3,c,(Math.floor(i)+1)*.88+.29);for(const [x,c] of [[-16,'#7f9a63'],[-13.6,'#c97a4a'],[2,'#5b88a0'],[24,'#b04a3c'],[27,'#8c96a0']])p.person(x,93.4,c,14.4);for(const [x,z,c] of [[-13,107,'#5b88a0'],[-14,111.5,'#d2c05a'],[2,106.6,'#b04a3c'],[8,113,'#7f9a63'],[17,109,'#c97a4a'],[25,110.5,'#5b88a0'],[31,113,'#b9a27a']])p.person(x,z,c,.35);
 // The glass itself is only its frame. Stone at both ends, dark bars between.
 for(const x of [-25.2,35.2])p.box(x,0,117.3,1.8,42.3,1.6,'#d5d2c8');for(let i=1;i<9;i++)p.box(-26+i*62/9,.4,117.1,.42,34.8,1,M);for(const [y,h] of [[0,.9],[11.6,.5],[22.8,.45],[34.4,2.4]])p.box(5,y,117.1,60.6,h,1.1,y>30?'#d5d2c8':M);
 // The name stands above the glass, so it hides nothing behind it: a dark board between the two stone posts, on the edge of the roof. The words come from the page and lie on the board (C.boards in town.js).
 p.box(5,36.8,117.2,60.6,5.5,.9,'#15252d',{topc:'#33464f'});p.box(5,42.2,117.2,63.6,.7,2.1,'#d5d2c8',{under:1});p.box(5,36.7,117.85,59,.28,.4,'#ffe2ae',{wall:K.glow,g:150});for(const x of [-18,5,28])p.bar([x,35.2,110.5],[x,41.4,116.7],.35,'#59646a');
 B.skylight(p,5,35,72,26,40,5.4,7,'#ffbf74',44);B.drain(p,-19,35,60);B.drain(p,29,35,60);B.vent(p,28,35,44);
 // A canopy on two posts, doors under it.
 p.box(5,11.3,121.8,31,1,9.4,'#dde2e0',{under:1});p.box(5,11.05,126.3,31,.3,.4,'#ffe2ae',{wall:K.glow,g:220});for(const x of [-8.4,18.4])p.cyl(x,0,125,.45,11.4,'#aab4b7',{seg:8});for(const x of [0.3,9.7]){for(const q of [-3.1,0,3.1])p.box(x+q,.4,117.7,.3,8.4,.4,'#dfe5e4');p.box(x,8.8,117.7,6.5,.4,.4,'#dfe5e4');for(const q of [-.45,.45])p.box(x+q,3,118.1,.14,2.6,.2,'#dfe5e4')}
 p.glowAt(5,122,40,[1,.74,.44],1.35,{w:50,d:14});p.glowAt(5,101,26,[1,.8,.55],1.2,{w:54,d:26})}

/* ---------- behind the roll-up door: benches, units on them, students. 19 wide, 15 high, in the west wall ---------- */
function labroom(p){const x0=-19.6,x1=26,z0=-67,z1=-6,H=21;
 p.flat(x0,z0,x1,z1,.3,'#b09a7c',K.glow,{g:42});p.quad([x1,.3,z0],[x1,.3,z1],[x1,H,z1],[x1,H,z0],[-1,0,0],'#d69c62',K.glow,{g:36});p.quad([x0,.3,z0],[x1,.3,z0],[x1,H,z0],[x0,H,z0],[0,0,1],'#cf985f',K.glow,{g:30});p.quad([x0,.3,z1],[x1,.3,z1],[x1,H,z1],[x0,H,z1],[0,0,-1],'#c79058',K.glow,{g:24});p.quad([x0,H,z0],[x1,H,z0],[x1,H,z1],[x0,H,z1],[0,-1,0],'#8f8272',K.glow,{g:12});
 for(const z of [-54,-36,-18])p.box(2,H-1.6,z,34,.4,1.2,'#fff0d2',{wall:K.glow,g:250,under:0});
 for(const [x,z] of [[-7,-55],[-7,-36.5],[-7,-18],[9,-55],[9,-36.5],[9,-18]]){p.box(x,2.7,z,4,.3,10,'#b98f5c');for(const a of [-1.7,1.7])for(const b of [-4.6,4.6])p.bar([x+a,.3,z+b],[x+a,2.7,z+b],.28,'#5d686c');if(x<0){p.condenser(x,2.95,z-2.4,.95,0);p.box(x,3,z+2.6,1.5,1.2,1.6,'#2c6f93')}else p.box(x,3,z,2.4,4.6,2.2,'#c5cccb')}
 p.box(24.6,.3,-36,2.4,6,16,'#a93a2c');for(let i=0;i<4;i++)p.box(23.3,1.2+i*1.3,-36,.2,.14,15,'#e6b8a8',{skip:'e'});for(const [x,z,c] of [[-11,-52,'#c97a4a'],[-11.4,-37,'#5b88a0'],[-10.8,-33,'#d2c05a'],[-11,-20,'#7f9a63'],[-2.6,-39,'#b04a3c'],[-3,-57,'#5b88a0'],[4.6,-30,'#c97a4a']])p.person(x,z,c,.3);
 // The door: guides, the curtain rolled up in its housing, one last strip of it showing, a yellow edge.
 for(const z of [-46.1,-25.9])p.box(-20.6,0,z,1.6,16,1.3,'#c3cbcb');p.box(-21.2,15,-36,2.8,2.7,22,'#aab4b7',{wall:1});p.box(-20.4,13.9,-36,.4,1.3,19.2,'#8d989b',{wall:K.louver,seed:4});p.box(-20.6,13.7,-36,.7,.35,19.2,YEL);p.box(-21.3,0,-36,2.2,.32,19.4,'#c7b04a');for(const z of [-48.4,-23.6])B.post(p,-23,z);
 p.box(-20.9,19,-36,1,.6,3,'#ffe2b0',{wall:K.glow,g:230});p.halo(-22,19,-36,9,WARM,.5);p.glowAt(-40,-36,34,[1,.77,.47],1.9,{w:20,d:17})}

function* trade(p){
 const o=p.m;p.m=[1,0,6,0,0];
  p.flat(-168,-176,162,112,.05,'#41484a',K.lot,{seed:3});p.flat(-168,112,162,200,.05,LAWN,K.lot,{seed:1});p.flat(-26,108,36,202,.07,'#7b7c76',K.lot,{seed:3});p.flat(-168,148,162,155,.08,'#6a7071',K.lot,{seed:3});
  // Classrooms: two floors along the street, one rooftop unit for every two rooms. Brick on a stone base, a stone band at the upper floor.
  yield;for(const [x,w,sd] of [[-93,134,1],[98,124,8]]){p.shadeBox(x,75,w,70,31);p.block(x,0,75,w,28,70,'#97644c',{wall:WI.klass,seed:sd,capc:'#d6d2c4',roofc:'#5b6366'});p.box(x,0,75,w+.9,2.5,70.9,'#a29a89');p.box(x,13.3,75,w+.7,.9,70.7,'#c9c0ab');p.box(x,28.4,75,w+.6,.7,70.6,'#c9c0ab',{skip:'t'});
   for(const q of [-1,1])p.box(x+q*(w/2-1.4),0,110.35,.5,29,.5,'#7d6a58');for(const [a,b] of [[-.36,30],[.02,-14],[.36,30]])B.drain(p,x+a*w,28,75+b*.7)}
  yield;for(const x of [-138,-98,-58,64,100,136])B.unit(p,x,28,72,.8,57.3);for(const [x,z] of [[-118,92],[-78,92],[84,92],[118,92]])B.vent(p,x,28,z);
  B.meter(p,-160,56,-HP,30.6,28);B.main(p,[[-157,29,57.3],[-60.5,29,57.3]]);B.hatch(p,-78,28,96);B.hatch(p,82,28,96);
  B.door(p,-160,82,-HP,{lite:2,c:'#2f6f7d',w:6.4,h:7.6,r:22,k:1.1});B.door(p,-160,100,-HP,{lite:1});for(const [x,k] of [[-93,1],[98,1]])p.glowAt(x,116,22,[1,.8,.56],.42*k,{w:112,d:4});
  yield;hall(p);
  // The lab: one tall floor, big windows, four roof lights, and its roll-up door standing open to the yard.
  yield;p.shadeBox(70,-15,182,110,30);p.block(70,0,-15,180,27,110,'#7f8f96',{wall:WI.lab,skip:'w',seed:3,capc:'#d3d9d8',roofc:'#545d61'});
  for(const [a,b,y,k] of [[-70,-45.5,0,WI.lab],[-26.5,40,0,WI.lab],[-45.5,-26.5,15.2,WI.panel]])p.quad([-20,y,a],[-20,y,b],[-20,29.6,b],[-20,29.6,a],[-1,0,0],'#7f8f96',k,{seed:3});for(const [a,b] of [[-70,-47],[-25,40]])p.box(-20.2,0,(a+b)/2,.7,2.6,b-a,'#8e9290');p.box(70,0,-70.2,180.6,2.6,.8,'#8e9290');p.box(160.2,0,-15,.7,2.6,110,'#8e9290');
  yield;labroom(p);
  // A rail around every roof light: glass does not hold a person, and this is the roof where they learn that.
  yield;for(const x of [8,48,88,128]){B.skylight(p,x,27,2,14,62,4.6,9);B.rail(p,[[x-9,-31],[x+9,-31],[x+9,35],[x-9,35],[x-9,-31]],27,3.5,YEL,8.4)}
  B.meter(p,150,-70,PI,29.6,27);B.main(p,[[148.7,28,-67],[-2,28,-67]]);B.main(p,[[148.7,28,-67],[156.6,28,-67],[156.6,28,37.4],[156.6,31.4,37.4],[156.6,31.4,43],[156.6,29,43],[156.6,29,57.3],[61.5,29,57.3]]);
  yield;for(const x of [2,38,74])B.unit(p,x,27,-50,.8,-67);p.makeup(112,27,-52,16,8,5,0);p.pipe([[116,28,-67],[116,28,-57],[116,30,-57],[116,30,-56]],.17,GAS,{seg:5});p.box(116,28.9,-57,.5,.3,.8,RED);for(const x of [139,146,153])p.upblast(x,27,-58,.95);B.rail(p,[[134,-67.6],[158.3,-67.6],[158.3,-49]],27);
  for(const [x,z] of [[-10,-20],[28,-24],[68,-24],[108,-24],[148,-24]])B.drain(p,x,27,z);for(const x of [28,68,108])B.vent(p,x,27,26);B.hatch(p,24,27,-60);B.ladder(p,60,-70,PI,29.6);B.door(p,46,-70,PI,{lite:1});B.door(p,160,-40,HP,{lite:1});p.glowAt(170,-15,24,[1,.84,.62],.5,{w:4,d:96});
  // The testing room for the 608 exam: low, quiet, narrow windows, its own door.
  yield;p.shadeBox(-124,125,62,30,14);p.block(-124,0,125,62,14,30,'#cbc3b0',{wall:WI.narrow,seed:4,par:1.6,roofc:'#5b6467',capc:'#e2ddcf'});p.box(-124,0,125,62.8,2,30.8,'#8f8878');B.unit(p,-124,14,124,.5,112.6);p.pipe([[-122.4,29,108.6],[-122.4,31.4,108.6],[-122.4,31.4,111.2],[-122.4,15,111.2],[-122.4,15,112.6]],.17,GAS,{seg:5});p.pipe([[-122.4,29,57.3],[-122.4,29,108.6]],.17,GAS,{seg:5});B.drain(p,-104,14,130);B.door(p,-93,126,HP,{lite:2,c:'#2f6f7d',w:5,r:18});
  // The training yard: chain link, a gate to the north, sixteen systems in three rows, three recovery benches out front where everybody sees them.
  yield;p.flat(-163,-161,-21,39,.09,'#5b6262',K.lot,{seed:3});p.fence([[-21,-71],[-21,-162],[-88,-162]],8);p.fence([[-108,-162],[-164,-162],[-164,41],[-160,41]],8);p.fence([[-88,-162],[-85,-171.4]],8);p.fence([[-108,-162],[-111,-171.4]],8);p.flat(-110,-179,-86,-162,.1,'#555d5e',K.lot,{seed:3});
  yield;for(let j=0;j<3;j++)for(let i=0;i<6;i++)if(!(j===2&&i>3))stall(p,-153+i*19,-85+j*30);[[-120,-125],[-90,-125],[-60,-125]].forEach(([x,z],i)=>bench(p,x+1.5,z,i));
  const ox=[];for(let i=0;i<9;i++)ox.push([-8.4+i*2.1,-2.6,['#3f7d53','#2d3538','#3f7d53'][i%3],['#3f7d53','#2d3538','#3f7d53'][i%3]],[-8.4+i*2.1,1.6,['#2d3538','#8a9294'][i%2],i%2?YEL:'#2d3538']);B.cage(p,-52,-72,20,10,7,ox);B.cage(p,-35,-112,8,6,7,[[-2.6,-1,'#8f2f28','#8f2f28'],[-.9,-1,'#8f2f28','#8f2f28'],[.8,-1,'#8f2f28','#8f2f28'],[2.5,-1,'#8f2f28','#8f2f28']],'#a9554a');
  yield;for(const [x,z,c,h] of [[-146,-79,'#c97a4a'],[-143,-80,'#5b88a0'],[-108,-79,'#7f9a63'],[-88,-49,'#b04a3c'],[-85.5,-50,'#d2c05a'],[-127,-19,'#c97a4a'],[-70,-49,'#5b88a0'],[-42,-64,'#5b88a0',YEL]])B.worker(p,x,z,c,{hat:h,bag:'#3a4a58'});
  p.lamp(-161,-105,HP,{h:21,k:1,r:60});p.lamp(-161,-40,HP,{h:21,k:.95,r:58});p.lamp(-24,-150,-HP,{h:21,k:.9,r:54});p.lamp(-104,-104,0,{h:21,k:.95,r:60,arm:0});p.lamp(-66,-70,0,{h:21,k:.8,r:52,arm:0});p.lamp(-161,22,HP,{h:21,k:.7,r:48});
  // In front: the flag in the wind, the walk with planters, seats and people coming in.
  yield;p.flag(56,166,46,6.6);for(const x of [-148,-112,-76,80,112,142])p.tree(x,171+((x*7)%9),.85);for(const [x,z] of [[-20,146],[30,146],[-20,186],[30,186]])p.lamp(x,z,0,{h:13,arm:0,k:.72,r:42});
  for(const q of [-1,1])for(const z of [136,170]){const x=5+q*25;p.box(x,0,z,4.6,1.7,16,'#b3aa97',{topc:'#4a3f33'});p.box(x,1.5,z,3.9,1.5,15.2,'#5f7a48',{wall:K.leaf,top:K.leaf});p.box(x,1.5,z,3.2,1.2,14.6,'#33452c');B.seat(p,x-q*4.2,z,q*HP+PI)}
  for(const [x,z,c,b] of [[-4,131,'#c97a4a','#c9622b'],[0,133,'#5b88a0'],[11,140,'#7f9a63','#2c6f93'],[6,152,'#b04a3c'],[14,161,'#d2c05a','#3a4a58'],[-6,168,'#5b88a0'],[-3.4,169,'#c97a4a'],[9,182,'#7f9a63'],[2,194,'#b04a3c','#c9622b']])B.worker(p,x,z,c,{bag:b});
 p.m=o;
 // Students park to the east, staff behind the lab.
 yield;const r=rng(5);p.flat(180,-150,322,118,.07,'#2d3439',K.lot,{seed:0});parking(p,188,-52,14,{r,two:1,fill:.6});parking(p,188,44,14,{r,two:1,aisle:22,fill:.35});parking(p,188,-140,14,{r,fill:.3});for(const z of [-92,-6,86])for(const x of [215,287])p.lamp(x,z,0,{h:25,arm:0,r:66,k:.9});parking(p,2,-150,16,{r,fill:.5});p.lamp(74,-112,0,{h:24,arm:0,r:62,k:.7});for(let i=0;i<8;i++)if(i!==1)p.tree(-140+i*46,-172,.5)}
C.place.trade=p=>trade(p);
})();
