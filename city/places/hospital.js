/* The hospital. Center of the front wing (-548, -302), faces south, 216 x 92 x 28: the wing you walk through on this site. Three floors of beds behind it, plant building at the right, helipad at (-372, -98) from the center.
   Opens: system.html#hospital, and the walk inside.

   City.deck: the pieces of a roof and of a wall that a tech looks for (pipes on blocks, ladder, disconnect, drain, hatch, walk pads, service door, air handler in sections). The school and the library use them too. */
(function(){
'use strict';
const C=window.City,{T,PI,V,mix,clamp,smooth,rng,fbm,vn,high,K,WI,Pen,along,CUT,DUMP,rgb}=C.parts,{STEEL,DARK,PALE,CONC,WARM,LED,COOL}=C.tone,{home,fine,parking,SKIN,TILE,HP,GRASS,LAWN,PAVE,ASPH,WALK,YARD,EARTH}=C.kit;
const NO={U:0,W:0},WHITE=[1,.93,.86],JACKET='#c3cac9',GAS='#d0a51e';
/* A flat piece on a wall. s 1 looks along +z, -1 along -z. */
const pane=(p,x,y,w,h,z,s,c,k=0,o=NO)=>s>0?p.quad([x-w/2,y,z],[x+w/2,y,z],[x+w/2,y+h,z],[x-w/2,y+h,z],[0,0,1],c,k,o):p.quad([x+w/2,y,z],[x-w/2,y,z],[x-w/2,y+h,z],[x+w/2,y+h,z],[0,0,-1],c,k,o);
/* The same, looking along +x or -x. */
const side=(p,x,y,w,h,z,s,c,k=0,o=NO)=>s>0?p.quad([x,y,z+w/2],[x,y,z-w/2],[x,y+h,z-w/2],[x,y+h,z+w/2],[1,0,0],c,k,o):p.quad([x,y,z-w/2],[x,y,z+w/2],[x,y+h,z+w/2],[x,y+h,z-w/2],[-1,0,0],c,k,o);
const D=C.deck={pane,side,
 /** A pipe that rests on blocks. y0 is the roof under it. */
 run(p,pts,r,c,y0,o={}){p.pipe(pts,r,c,{seg:o.seg||6});for(let i=1;i<pts.length;i++){const a=pts[i-1],b=pts[i],l=Math.hypot(b[0]-a[0],b[2]-a[2]);if(l<4||Math.abs(a[1]-b[1])>.3)continue;const n=Math.max(1,Math.round(l/9)),R=Math.atan2(a[2]-b[2],b[0]-a[0]),h=a[1]-r-y0;if(h<.05||h>4)continue;for(let j=0;j<n;j++){const t=(j+.5)/n;p.box(mix(a[0],b[0],t),y0,mix(a[2],b[2],t),.8,h,r*2+1.3,'#3b4042',{rot:R})}}},
 /** A fixed ladder with its rails above the edge. rot 0: you face north while you climb, the wall is at local -z. */
 ladder(p,x,z,y0,y1,rot=0,c='#c9a53c'){p.at(x,z,rot,()=>{for(const q of [-.75,.75]){p.bar([q,y0,0],[q,y1+3.2,0],.17,c);p.bar([q,y1+3.2,0],[q,y1+3.2,-2],.17,c);p.bar([q,y1+3.2,-2],[q,y1,-2],.17,c)}for(let y=y0+1.2;y<y1+.4;y+=1.2)pane(p,0,y,1.5,.16,.05,1,c);for(let y=y0+4;y<y1;y+=9)for(const q of [-.75,.75])p.bar([q,y,0],[q,y,-.8],.13,c)})},
 /** A disconnect on its post, red handle, with the conduit that feeds the machine. to: where the whip ends. */
 disco(p,x,y,z,rot=0,to){p.at(x,z,rot,()=>{p.box(0,0,0,.3,4,.3,'#6f7a7e');p.box(0,2,.28,1.2,1.9,.5,'#aab2b3');p.box(.68,2.7,.3,.16,.9,.24,'#b5352a');if(to)p.pipe([[0,2,.2],[0,.6,.2],to],.13,'#7e888b',{seg:5})},y)},
 drain(p,x,y,z){p.cyl(x,y,z,.95,.12,'#4a5255',{seg:10});p.cyl(x,y+.1,z,.55,.5,'#23292c',{seg:8,r2:.3})},
 hatch(p,x,y,z){p.box(x,y,z,3.4,1.3,3,'#6c7679');p.box(x,y+1.3,z,3.8,.35,3.4,'#a9b2b3');for(const [a,b] of [[-2.4,-2],[2.4,-2],[2.4,2],[-2.4,2]])p.bar([x+a,y,z+b],[x+a,y+3.6,z+b],.16,'#c9a53c');for(const h of [1.9,3.6]){p.bar([x-2.4,y+h,z-2],[x+2.4,y+h,z-2],.14,'#c9a53c');for(const q of [-2.4,2.4])p.bar([x+q,y+h,z-2],[x+q,y+h,z+2],.14,'#c9a53c')}},
 /** Walk pads, so nobody steps on the bare roof. */
 pads(p,x0,z0,x1,z1,y){const l=Math.hypot(x1-x0,z1-z0),n=Math.round(l/3.6),a=Math.abs(x1-x0)>Math.abs(z1-z0);for(let i=0;i<n;i++){const t=(i+.5)/n,X=mix(x0,x1,t),Z=mix(z0,z1,t);p.flat(X-(a?1.6:1.3),Z-(a?1.3:1.6),X+(a?1.6:1.3),Z+(a?1.3:1.6),y+.09,'#838b8c',0,NO)}},
 /** A small exhaust fan under its round hood. */
 mushroom(p,x,y,z,s=1){p.box(x,y,z,2.7*s,1.1*s,2.7*s,'#6c7679');p.cyl(x,y+1.1*s,z,1.2*s,.8*s,'#59636a',{seg:10,cap:false});p.cyl(x,y+1.6*s,z,1.95*s,.5*s,'#b4bdbc',{seg:12,cap:false});p.cyl(x,y+2.1*s,z,1.95*s,.8*s,'#c2cac9',{seg:12,r2:.7*s})},
 vent(p,x,y,z,h=2.6,r=.3){p.cyl(x,y,z,r*2.4,.5,'#565f62',{seg:8,r2:r*1.2});p.cyl(x,y+.3,z,r,h,'#b9bfbf',{seg:7})},
 /** A door in a wall: a frame that stands out, the leaf set back in it, a lamp above, light on the ground. local +z is outside. */
 door(p,x,z,rot,o={}){const w=o.w||3.4,h=o.h||7.2,y=o.y||0;p.at(x,z,rot,()=>{for(const q of [-1,1])p.box(q*(w/2+.3),0,.45,.6,h+.5,.9,o.trim||'#99a2a3');p.box(0,h,.55,w+1.9,.6,1.2,o.trim||'#99a2a3');if(o.glow)pane(p,0,.1,w,h-.1,.06,1,o.glow,K.glow,{...NO,g:o.g||46});else pane(p,0,.1,w,h-.1,.06,1,o.c||'#4c6a78',0,{});if(w>5||o.two)pane(p,0,.1,.16,h-.1,.1,1,'#2a3236');if(!o.glow)for(const q of w>5?[-.5,.5]:[.8])p.box(q,3,.1,.2,.9,.2,'#d6dada');
  if(o.lamp!==0){p.box(0,h+1.1,.35,1.1,.5,.7,'#ffe6c4',{wall:K.glow,top:K.glow,g:230});p.halo(0,h+1.2,1.4,o.y?5:7,WARM,.6);if(!o.y)p.glowAt(0,5,17,o.light||WARM,1.1)}},y)},
 /** Rain leaves the roof through the parapet into a head and a pipe down the wall. local +z is outside, the wall is at z 0. */
 scupper(p,x,z,rot,top){p.at(x,z,rot,()=>{pane(p,0,top-2,1.4,1,.05,1,'#1c2225');p.box(0,top-3.7,.55,1.7,1.6,1.1,'#8f9998');p.bar([0,.8,.5],[0,top-3.6,.5],.5,'#8f9998');p.box(0,0,.9,.6,.8,1.4,'#8f9998')})},
 /** A square duct through points, with a flange at every joint. */
 duct(p,pts,w,h,c='#a9b3b2'){for(let i=1;i<pts.length;i++){const a=pts[i-1],b=pts[i],dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2];if(Math.abs(dy)>.1){p.box(a[0],Math.min(a[1],b[1]),a[2],w,Math.abs(dy)+(i<pts.length-1?h/2:0),w,c);continue}const l=Math.hypot(dx,dz),R=Math.atan2(-dz,dx),n=Math.max(1,Math.round(l/5));p.box((a[0]+b[0])/2,a[1]-h/2,(a[2]+b[2])/2,l+w,h,w,c,{rot:R});for(let j=0;j<=n;j++)p.box(mix(a[0],b[0],j/n),a[1]-h/2-.12,mix(a[2],b[2],j/n),.22,h+.24,w+.24,'#7f8a8b',{rot:R})}},
 /** A packaged rooftop unit you can walk up to: curb, hood with its screen, access panels, gas valve, coil and two fans, disconnect, trap. The hood is at local -x, the service side at local +z.
     Its gas inlet is at local (-l*.08, 1.6, d/2+.7): bring a pipe there. */
 rtu(p,x,y,z,l=10,d=6,h=5,rot=0){p.at(x,z,rot,()=>{const c='#bac3c1',e=d/2,X=l*.18;p.box(0,0,0,l*.9,1,d*.86,'#4f595c');p.box(0,1,0,l,.35,d,'#6c7679');p.box(-l/2+(l/2+X)/2,1.35,0,l/2+X,h-1.35,d,c,{topc:'#a3adab'});p.box(-l/2+(l/2+X)/2,h,0,l/2+X+.3,.16,d+.3,'#cfd6d3');
  // Coil end: posts at the corners, fins between them, two fans in their rings.
  const w=l/2-X;p.box(X+w/2,1.35,0,w-.1,h-1.5,d-.16,'#7f8b89',{wall:K.louver,seed:0,skip:'t'});for(const b of [-1,1])p.box(l/2-.15,1.35,b*(e-.15),.3,h-1.4,.3,c);p.box(X+w/2,h-.2,0,w,.36,d,c);for(const b of [-.25,.25]){p.cyl(X+w/2,h+.16,b*d,d*.215,.35,'#96a09f',{seg:14,cap:false});p.disc(X+w/2,h+.42,b*d,d*.21,'#2a3338',K.fan,{seg:14,seed:b>0?1:3})}
  // Access panels with their handles, the gas section with its flue hood, a plate.
  for(const [a,g] of [[-l*.36,l*.2],[-l*.13,l*.2],[l*.08,l*.17]]){p.box(a,1.7,e+.05,g,h-2.2,.12,'#c8d0cd',{skip:'n'});p.box(a+g*.36,1.7+(h-2.2)*.42,e+.14,.14,.6,.14,'#2a3134')}p.box(-l*.08,2.9,e+.3,1.1,.9,.5,'#8d9796');pane(p,l*.08,3.4,.6,.4,e+.13,1,'#eef0ec');
  p.prof([[-l/2,h*.44],[-l/2-l*.2,h*.40],[-l/2-l*.2,h*.48],[-l/2,h*.92]],d*.84,'#aab4b2',{edge:{0:'#2b3336'}});p.box(l*.3,1.9,e+.18,.8,1.5,.45,'#97a1a3');p.box(l*.3+.5,2.5,e+.2,.13,.6,.2,'#b5352a');p.pipe([[l*.3,1.9,e+.2],[l*.3,.1,e+.2]],.1,'#7e888b',{seg:5});
  p.pipe([[l*.14,1.5,e],[l*.14,1.5,e+.4],[l*.14,.5,e+.4],[l*.14,.5,e+.9],[l*.14,.9,e+.9],[l*.14,.9,e+1.3],[l*.14,.15,e+1.3],[l*.14,.15,e+3]],.09,'#b87345',{seg:4});p.pipe([[-l*.08,1.6,e],[-l*.08,1.6,e+.7],[-l*.08,.5,e+.7]],.14,GAS,{seg:5});p.box(-l*.08,1.1,e+.7,.34,.34,.34,'#c33a22')},y)},
 /** An air handler in sections, on its base rail. The fresh air end is +x when dir is 1, -x when it is -1. The doors are always on the south.
     kinds, from the fresh air end: mix, filter, wheel, heat, cool, humid, fan, final, out. */
 ahu(p,x,y,z,o){const {l,d,h,kinds:q}=o,n=q.length,s=o.dir===-1?-1:1,w=l/n,f=s*d/2,e=s*.09;p.at(x,z,s>0?0:PI,()=>{
  p.box(0,0,0,l-.3,1,d-.9,'#465054');
  q.forEach((k,i)=>{const X=l/2-(i+.5)*w;p.box(X,1,0,w-.16,h-1,d,i%2?'#bcc5c3':'#afb8b6',{topc:'#9da7a5'});if(i)p.box(X+w/2,1,0,.26,h-.84,d+.3,'#828d8c');
   const dw=Math.min(2.7,w*.4),dh=(h-1)*.78;
   if(k!=='wheel'&&k!=='cool'){p.box(X-w*.14,1.6,f+e,dw,dh,.2,'#cdd4d1');p.box(X-w*.14+dw*.36,1.6+dh*.42,f+e*2.4,.18,.9,.18,'#2a3134');for(const g of [.14,.8])p.box(X-w*.14-dw*.5,1.6+dh*g,f+e*2,.3,.5,.2,'#6d777a')}
   if(k==='fan'||k==='final'||k==='humid')pane(p,X-w*.14-.2,1.6+dh*.62,.9,.9,f+e*2.4,s,'#ffd9a0',K.glow,{...NO,g:90});
   if(k==='filter'||k==='final'){p.box(X+w*.28,5,f+e,.75,.75,.3,'#e9ecea');pane(p,X+w*.28,5.3,.12,.35,f+e*2.6,s,'#8f2f25')}
   if(k==='heat'||k==='cool'){p.box(X,1.9,f+e,w*.62,h*.66,.2,'#a2acaa',{seed:3});for(const g of [-.22,0,.22])p.box(X+g*w,1.9,f+e*2,.16,h*.66,.2,'#879190')}
   if(k==='cool'){p.box(X,.9,f+s*.3,w*.7,.35,.8,'#6b7579');p.pipe([[X-w*.2,.95,f+s*.5],[X-w*.2,.3,f+s*.5],[X-w*.2,.3,f+s*1.2],[X-w*.2,.7,f+s*1.2],[X-w*.2,.7,f+s*1.7],[X-w*.2,.22,f+s*1.7],[X-w*.2,.22,f+s*(o.trap||6)]],.12,'#b87345',{seg:5})}
   if(k==='wheel')p.box(X,1.8,f+e,w*.72,h*.7,.2,'#a5afad');
   if(k==='fan'){p.box(X+w*.3,3,f+s*.3,1.3,2.1,.6,'#97a1a3');p.box(X+w*.3+.75,3.8,f+s*.3,.16,.9,.26,'#b5352a');p.pipe([[X+w*.3,3,f+s*.3],[X+w*.3,.4,f+s*.3],[X+w*.3,.4,f+s*1.4]],.13,'#7e888b',{seg:5})}
   if(k==='fan'||k==='mix'){p.box(X-w*.14,h-.9,f+s*.4,1.1,.35,.7,'#ffe9cc',{wall:K.glow,top:K.glow,g:235});p.halo(X-w*.14,h-1.2,f+s*1.6,5.5,WARM,.55)}
   if(k==='mix'){const E=l/2;side(p,E+.05,1.6,d*.86,h*.42,0,1,'#59646a',K.louver,{seed:6});p.prof([[E,h*.46],[E+3.6,h*.42],[E+3.6,h*.5],[E,h*.98]],d*.9,'#a9b2b0',{edge:{0:'#2b3336'}});for(const q of [-1,0,1])p.bar([E+.1,h*.18,q*d*.3],[E+3.3,h*.42,q*d*.3],.16,'#7d8786')}});
  p.box(0,h-.02,0,l+.3,.18,.3,'#8a9594')},y)}};
const KINDS9=['mix','filter','wheel','heat','cool','humid','fan','final','out'];
/** An ambulance, nose along local x, its back doors open and the light on inside. */
function ambulance(p,x,z,rot){p.at(x,z,rot,()=>{const w='#e9ecea',r='#c0281d';p.box(-3.6,2,0,13.4,7.6,7.9,w,{topc:'#dfe3e1'});p.box(-3.6,4.6,0,13.5,1,8,r,{skip:'t'});p.box(-3.6,3.9,0,13.5,.3,8,'#d9a92b',{skip:'t'});p.box(0,1.3,0,20,.9,6.4,'#262c2f');
  p.prof([[3,2],[11,2],[11.3,3.5],[10.4,4.9],[7.4,5.6],[5.2,8.3],[3,8.5]],7,w,{ek:{4:K.glass},edge:{4:'#18222a'}});for(const s of [1,-1]){pane(p,5.2,5.5,3,2,s*3.53,s,'#18222a',K.glass);pane(p,-.6,6.4,3.2,1.9,s*3.98,s,'#22303a',K.glass,{...NO,seed:1,g:120});pane(p,7.6,4.6,6.4,.9,s*3.52,s,r)}
  p.box(3.3,9,0,1.2,.8,6.4,'#e8402c',{wall:K.glow,top:K.glow,g:150});for(const b of [-3.2,3.2])p.box(-10,8.7,b,.5,.6,1,'#e8402c',{wall:K.glow,g:110});side(p,-10.35,2.3,6.4,6.3,0,-1,'#fff3df',K.glow,{...NO,g:120});for(const b of [-1,1])p.box(-11.9,2.2,b*3.7,3.2,6.6,.3,w);for(const b of [-2.4,2.4])side(p,11.34,2.7,1.2,.8,b,1,'#fff0d8',K.glow,{...NO,g:200});for(const a of [-7,7.6])for(const b of [-3.3,3.3])p.wheel(a,b,1.45,1)});p.shadeBox(x,z,22,8,9)}
/** The truck that fills the oxygen tank, nose along local x: a steel tank on its side with round heads, the pump and the hoses in a cabinet at the back. */
function tanker(p,x,z,rot){p.at(x,z,rot,()=>{p.box(-.6,2.3,0,27,.9,3,'#23292d');p.prof([[7.9,1.7],[14.3,1.7],[14.6,3.8],[13.7,5.2],[11.5,5.8],[10,9.1],[7.9,9.4]],7.6,'#e3e8ea',{ek:{4:K.glass},edge:{4:'#18222a'}});for(const s of [1,-1])pane(p,9.1,5.7,1.9,2.6,s*3.84,s,'#18222a',K.glass);
  const R=[[-12.9,.05],[-12.7,1.9],[-11.9,3.1],[-10.6,3.7],[4.6,3.7],[5.9,3.1],[6.7,1.9],[6.9,.05]],n=16,c=rgb('#e9eeee');let q=null;R.forEach(([X,r],i)=>{const a=R[Math.max(0,i-1)],b=R[Math.min(R.length-1,i+1)],l=Math.hypot(b[0]-a[0],b[1]-a[1]),nx=-(b[1]-a[1])/l,nr=(b[0]-a[0])/l,row=[];for(let j=0;j<=n;j++){const f=j/n*2*PI;row.push(p.v(X,7.1+Math.sin(f)*r,Math.cos(f)*r,nx,Math.sin(f)*nr,Math.cos(f)*nr,c,1,0,0,0,0,0,0,0))}if(q)for(let j=0;j<n;j++)p.i.push(q[j],row[j],row[j+1],q[j],row[j+1],q[j+1]);q=row});
  for(const s of [1,-1]){p.bar([-10.4,6.9,s*3.72],[4.4,6.9,s*3.72],.7,'#2f8f6b');pane(p,-3,4.7,1.1,1.1,s*3.6,s,'#e2b62c')}for(const X of [-8.6,2.8])p.box(X,3,0,1,2.2,5.4,'#59646a');p.bar([-10.4,10.95,0],[4.2,10.95,0],.5,'#b9c2c3');
  p.box(-14.2,2.7,0,2.6,5.2,7.2,'#cdd4d5',{topc:'#dfe4e4'});side(p,-15.54,3,6.2,4.4,0,-1,'#fff0d8',K.glow,{...NO,g:70});for(const b of [-1.9,0,1.9])p.box(-15.6,4.4,b,.3,.9,.9,['#c79a45','#8d979a','#b5352a'][Math.round(b/1.9)+1]);for(const s of [-1,1])p.box(-16.4,2.7,s*3.6,2,5,.16,'#dfe4e4');
  for(const [a,w] of [[11.2,1.1],[-4.6,2],[-8.9,2]])for(const b of [-3,3])p.wheel(a,b,1.55,w);for(const b of [-2.6,2.6])side(p,14.64,2.6,1.1,.8,b,1,'#fff0d8',K.glow,{...NO,g:60})});p.shadeBox(x,z,8,28,11)}
/** A stretcher with somebody under a blanket. */
function stretcher(p,x,z,rot){p.at(x,z,rot,()=>{p.box(0,2.4,0,6.6,.35,2.1,'#d9dcda');p.box(-.6,2.75,0,4.8,.7,1.6,'#5b88a0');p.box(2.5,2.75,0,1.3,.5,1.5,'#f0efe9');for(const a of [-2.4,2.4])for(const b of [-.8,.8])p.bar([a,.3,b],[a*.7,2.4,b],.16,'#8d979a')})}
function* hospital(p){const o=p.m;p.m=[1,0,-548,0,-302];
 /* ---- the ground: lawns, the drive, the ambulance court, concrete where the oxygen truck stands ---- */
 p.flat(-164,-136,186,78,.05,'#3d4546',K.lot,{seed:3});p.flat(-432,-172,-164,78,.05,LAWN,K.lot,{seed:1});p.flat(-108,46,186,80,.08,'#33393d',K.lot,{seed:0});p.flat(-262,2,-176,72,.1,'#33393d',K.lot,{seed:0});
 p.flat(-108,46.6,108,55.4,.13,'#6d7473',K.lot,{seed:3});for(const [a,b] of [[-14,8],[42,108],[-106,-76]])p.flat(a,50.4,b,54.6,.17,'#33442f',K.lot,{seed:1});
 /* ---- the front wing: panels with a fin at every joint, a shade over every window, a stone base, a metal cap ---- */
 yield;p.shadeBox(0,0,216,92,31);p.block(0,0,0,216,28,92,'#c9ccc6',{wall:WI.wing,seed:11,capc:'#dfe2df',roofc:'#687073'});
 for(let i=0;i<11;i++){const x=-100+i*20;if(x!==-80)p.box(x,3.2,46.45,.9,27.4,.9,'#dde1dd');if(i<10&&Math.abs(x+10+48)>26)p.box(x+10,9.5,47,8.4,.3,2,'#9ba6a8',{under:1});if(i<10)p.box(x+10,23.5,47,8.4,.3,2,'#9ba6a8',{under:1})}for(const z of [-40,-20,0,20,40])p.box(-108.45,3.2,z,.9,27.4,.9,'#dde1dd');
 for(const [a,b,w,d] of [[0,46.2,217.6,1.7],[0,-46.2,217.6,1.7],[-108.2,0,1.7,92],[108.2,0,1.7,92]])p.box(a,30.5,b,w,.5,d,'#e6e9e5');p.box(0,29.1,46.35,216.8,1.1,.6,'#2e93a6');p.box(-108.35,29.1,0,.6,1.1,92,'#2e93a6');p.box(0,13.4,46.2,216.6,.9,.4,'#9aa5a8');
 yield;p.box(0,0,46.25,216.4,3.2,.5,'#7e7a70');p.box(-108.2,0,-16,.5,3.2,60,'#7e7a70');for(const x of [-104,-20.6,46,104])D.scupper(p,x,46.1,0,30);for(const z of [-30,30])D.scupper(p,-108.1,z,-HP,30);
 // One lit mark on the wall. It is the same in every language.
 p.box(-80,17.4,46.7,8.6,8.6,1,'#1c4f96');pane(p,-80,17.8,7.8,7.8,47.25,1,'#2c6fd6',K.glow,{...NO,g:80});for(const q of [-1.8,1.8])pane(p,-80+q,19,1.2,5.4,47.35,1,'#ffffff',K.glow,{...NO,g:200});pane(p,-80,21.1,2.6,1.2,47.35,1,'#ffffff',K.glow,{...NO,g:200});p.halo(-80,21.7,49,13,[.45,.7,1],.4);
 /* ---- front door: a glass lobby, a covered drive in front of it ---- */
 yield;p.box(-48,0,51,50,13.6,10,'#b9c4c8',{wall:WI.hall,seed:3,topc:'#8a9396'});p.box(-48,13.4,51,51,.7,11,'#dfe2df');p.box(-48,0,57.6,13,10,3.4,'#59666c',{wall:{all:K.glass,s:0},g:60,topc:'#8a9396'});pane(p,-48,.3,11,8.6,59.34,1,'#ffd9a6',K.glow,{...NO,g:70});for(const q of [-5.5,-2.7,0,2.7,5.5])p.box(-48+q,.2,59.4,.28,9,.3,'#30393d');p.box(-48,8.9,59.5,12,.9,.6,'#30393d');
 p.box(-48,13.2,66,46,1.7,26,'#e4e7e4',{under:1});p.box(-48,14.9,66,44.6,.3,24.6,'#8a9396');p.box(-48,13.6,79.05,46.2,.5,.2,'#ffe0b4',{wall:K.glow,g:150});p.box(-71.05,13.6,66,.2,.5,26,'#ffe0b4',{wall:K.glow,g:150});
 for(const x of [-66,-30])for(const z of [58,76]){p.cyl(x,2.2,z,.8,11,'#cfd5d5',{seg:10,cap:false});p.box(x,0,z,2.6,2.3,2.6,'#7e7a70')}for(const x of [-60,-48,-36])for(const z of [61,72])p.box(x,12.9,z,3.4,.32,3.4,'#fff1da',{under:1,wall:K.glow,g:190,top:K.glow});p.quad([-70,13.12,54],[-26,13.12,54],[-26,13.12,78],[-70,13.12,78],[0,-1,0],'#ffe9cc',K.glow,{...NO,g:26});p.glowAt(-48,66,30,[1,.86,.66],1.35,{w:36,d:14});
 for(let i=0;i<7;i++)p.cyl(-68+i*6.6,0,62.6,.35,3,'#d3a72c',{seg:7});for(const x of [-86,-14])p.box(x,0,58,9,1.4,1.8,'#6b5138');p.car(-54,70.4,PI,'#c9cdcc',1);p.person(-44,62,'#5b88a0');p.person(-41.6,61,'#d9dcda');p.person(-52,60.8,'#8a5a6a');
 yield;p.box(24,0,46.6,30,10,1.4,'#b9c4c8',{wall:WI.hall,seed:9});p.box(24,10.4,49,34,1,7,'#e4e7e4',{under:1});p.box(24,10.2,49.4,26,.25,1.2,'#fff1da',{under:1,wall:K.glow,g:200});p.glowAt(24,54,18,[1,.9,.74],1,{w:26,d:2});
 for(const x of [-92,0,50,68,86,102]){p.glowAt(x,51,11,[1,.86,.64],1.3);p.box(x,.2,51,1.2,.5,1.2,'#fff0d0',{top:K.glow,wall:K.glow,g:240})}for(const x of [-98,-10,46,58,76,94])for(let i=0;i<3;i++)p.shrub(x+i*3.4,52.6,.95+.15*(i%2));for(const x of [62,82,100])p.tree(x,52.8,.5);
 p.car(-6,72,PI,'#2f4a5f',0);p.car(16,72,PI,'#8a3b34',0);
 /* ---- the ambulance court ---- */
 yield;p.box(-117,0,20,18,12.4,34,'#aeb8bb',{wall:WI.hall,seed:5,topc:'#8a9396'});D.door(p,-126.1,22,-HP,{w:9,h:8.6,glow:'#fff4e4',g:150,two:1,lamp:0});
 p.box(-134,13.6,24,56,1.9,44,'#e4e7e4');p.box(-134,15.5,24,54.6,.25,42.6,'#8a9396');for(const x of [-159,-138])for(const z of [5,43]){p.box(x,2.6,z,1.5,11,1.5,'#cfd5d5',{skip:'t'});p.box(x,0,z,2.6,2.7,2.6,'#d3a72c')}
 p.box(-134,15.5,45.6,56,4,.9,'#b3221b',{wall:K.glow,g:22});p.box(-161.6,15.5,24,.9,4,43.4,'#b3221b',{wall:K.glow,g:22});p.box(-134,15.5,46.12,54,.35,.1,'#fff2e4',{wall:K.glow,g:120});
 p.quad([-160,13.55,4],[-108,13.55,4],[-108,13.55,44],[-160,13.55,44],[0,-1,0],'#ffffff',K.glow,{...NO,g:44});for(const x of [-154,-143,-132])for(const z of [13,24,35])p.box(x,13.2,z,5,.36,1.2,'#ffffff',{under:1,wall:K.glow,g:220});
 yield;p.glowAt(-140,24,32,[1,.93,.86],1.45,{w:46,d:30});p.glowAt(-136,58,24,[1,.3,.2],.25,{w:44,d:2});ambulance(p,-146,24,PI);stretcher(p,-131,24,0);p.person(-127.6,22.6,'#d9dcda');p.person(-134,26.4,'#2f6b8a');p.person(-129.6,27.8,'#2f6b8a');
 p.flat(-176,2,-106,46,.12,'#5b6366',K.lot,{seed:3});const r=rng(8);parking(p,-256,8,8,{r,two:1,fill:.55,aisle:22});
 /* ---- the roof of the front wing, as in the walk ---- */
 const R=28;
 // The air handler: nine sections. Fresh air comes in at the east end, 73 ft from the isolation stack and upwind of nothing that smells.
 yield;D.ahu(p,-5,R,-15,{l:77,d:9,h:9,dir:1,kinds:KINDS9,trap:5});D.drain(p,-6.8,R,-4.6);
 // Supply air leaves at the west end and goes down its shaft. Return air comes up behind and enters the mixing box.
 D.duct(p,[[-43.6,R+5,-15],[-50,R+5,-15],[-50,R+1.2,-15]],4.4,4);p.box(-50,R,-15,6,1.2,6,'#4f595c');p.box(29,R,-26,6,1.2,6,'#4f595c');D.duct(p,[[29,R+1.2,-26],[29,R+5,-26],[29,R+5,-19.4]],3.8,3.6);
 // General exhaust goes up 35 ft away from the fresh air louver. The rule is 30.
 p.cyl(-2,R+9,-18,1.5,5,'#bac3c2',{seg:12,cap:false,r2:1.35});p.cyl(-2,R+9,-18,2.2,.5,'#7e8988',{seg:12});p.disc(-2,R+13.4,-18,1.35,'#14191b',0,{seg:12});
 // Isolation exhaust: fan, then a stack 10 ft high. Orange bands, three guy wires, no cap: the air must go straight up.
 yield;p.box(-36,R,4,8,.9,5,'#4f595c');p.at(-36,4,0,()=>{const a=[];for(let i=0;i<14;i++){const t=-i/14*2*PI;a.push([-1.9+Math.cos(t)*2.1,R+3.2+Math.sin(t)*2.1])}p.prof(a,2.6,'#9ba6a6');p.box(.55,R+3.2,0,2.4,2.1,2.6,'#9ba6a6');p.box(-2,R+.9,2.5,2.2,1.9,1.7,'#51606a');p.box(1.8,R,0,3.2,3.2,3,'#7e898a');p.cyl(.6,R+5.2,0,1.05,5.2,'#cbd2d2',{seg:12,cap:false});p.disc(.6,R+10.1,0,1,'#101416',0,{seg:12});for(const y of [6.2,8.2])p.cyl(.6,R+y,0,1.13,.8,'#e06a1c',{seg:12,cap:false});p.cyl(.6,R+9.2,0,1.2,.25,'#8d979a',{seg:12,cap:false});
  for(let i=0;i<3;i++){const t=i*2*PI/3+.5,X=.6+Math.sin(t)*8,Z=Math.cos(t)*8;p.wire([.6,R+9.2,0],[X,R+.7,Z],0,1);p.bar([.6+Math.sin(t)*1.1,R+9.2,Math.cos(t)*1.1],[X,R+.7,Z],.1,'#aeb8ba');p.box(X,R,Z,1.1,.7,1.1,'#4a5255')}});D.disco(p,-41.4,R,7.4,0,[2.2,.6,-1.6]);
 // Boiler and chiller, each with two insulated lines to the coils, on blocks behind the machine. The gas line comes up the north wall.
 p.box(50,R,-38,10,.7,6,'#4f595c');p.box(50,R+.7,-38,9,5.3,5,'#a8452f',{topc:'#8b3a29'});for(const q of [-2.6,1.4])p.box(50+q,R+1.2,-35.44,3.2,4.2,.16,'#b95540');p.box(53.6,R+2,-35.3,1.5,2.2,.5,'#2f3a40');pane(p,53.6,R+3.2,.9,.5,-35.02,1,'#7fe0c0',K.glow,{...NO,g:120});p.box(48,R+6,-38,3.4,.8,2.4,'#7f3021');p.cyl(52,R+6,-38.6,.75,14.6,'#b2babb',{seg:10,cap:false});p.cyl(52,R+20.2,-38.6,1.2,.9,'#8d979a',{seg:10,r2:.35});p.cyl(52,R+6,-38.6,1.2,.5,'#6c7679',{seg:10});p.cyl(52,R+15.4,-38.6,.95,.3,'#7d888a',{seg:10});
 // The flue ends 3 ft above the parapet of the beds behind it, so its gas does not wash against their windows. Three wires hold it. The boiler stands 5 ft from the edge, so there is a rail.
 for(const [x,z] of [[53.6,-31.6],[57.2,-43.2],[43.6,-41.4]]){p.wire([52,R+15.5,-38.6],[x,R+.7,z],0,1);p.bar([52+(x-52)*.12,R+15.5-14.8*.12,-38.6+(z+38.6)*.12],[x,R+.7,z],.09,'#aeb8ba');p.box(x,R,z,1,.7,1,'#4a5255')}C.bits?.rail(p,[[41.6,-41.6],[41.6,-44.9],[58.4,-44.9],[58.4,-40.6]],R,3.5,'#c9a53c',5.6);
 yield;D.run(p,[[60,.4,-46.9],[60,R+3.4,-46.9],[60,R+3.4,-44],[60,R+.9,-44],[60,R+.9,-37.4],[54.6,R+.9,-37.4]],.22,GAS,R,{seg:6});p.cyl(60,R+1.2,-42.4,.55,.5,'#8d979a',{seg:8});p.box(60,R+1,-40.2,.5,.8,.3,'#c33a22');
 p.fanbank(80,R,-32,15,7,5,4,{rows:2,legs:1.4,c:'#a7b1b1'});p.box(71.6,R+1.4,-32,1.8,4.8,6.4,'#949ea0',{wall:1});p.box(71.1,R+2.6,-30.6,.9,2.2,1.6,'#5a666b');side(p,70.62,R+3.4,.9,.6,-30.6,-1,'#7fe0c0',K.glow,{...NO,g:130});D.disco(p,69,R,-27,0,[2.4,.6,-3]);
 for(const [z,y,x1] of [[-31.4,1.5,-3.6],[-33.6,1.5,-6.6]]){const b=z<-32?-27:-24.8;D.run(p,[[71,R+y+1,z],[66-(z<-32?0:2),R+y+1,z],[66-(z<-32?0:2),R+y,z],[66-(z<-32?0:2),R+y,b],[x1,R+y,b],[x1,R+y+(z<-32?3.6:1.7),b],[x1,R+y+(z<-32?3.6:1.7),-19.4]],.52,JACKET,R,{seg:7})}
 for(const [z,x1,q] of [[-36.6,5,0],[-38.4,2.2,1]]){const b=-29-q*1.8;D.run(p,[[45.5,R+2+q*2,z],[42-q*1.6,R+2+q*2,z],[42-q*1.6,R+1.3,z],[42-q*1.6,R+1.3,b],[x1,R+1.3,b],[x1,R+4.6+q*1.6,b],[x1,R+4.6+q*1.6,-19.4]],.36,JACKET,R,{seg:6})}
 yield;for(const x of [60,34,16])for(const [z,c] of [[-24.8,'#3f8fc2'],[-27,'#3f8fc2']])p.cyl(x,R+.9,z,.62,1.2,c,{seg:8,cap:false});
 // Elevator house with its door, a ladder to its top, a lamp for whoever works up here.
 p.box(-56,R,9,9,12,9,'#bcc2bf',{wall:WI.panel,topc:'#8f979a',seed:4});p.box(-56,R+12,9,9.8,.5,9.8,'#dfe2df');D.door(p,-54.4,13.55,0,{w:3,h:6.8,y:R});p.box(-60.55,R+7.6,9,.2,2.4,4,'#6f7a7c',{wall:K.louver});D.ladder(p,-51.4+.7,7,R,R+12,HP);
 D.pads(p,-54.4,18.4,-54.4,-6,R);D.pads(p,-50,-6,36,-6,R);D.pads(p,40,-6,40,-24,R);D.pads(p,42,-24,88,-24,R);D.hatch(p,24,R,30);D.pads(p,24,25,24,-4,R);
 yield;for(const [x,z] of [[-90,-20],[62,18],[96,20]])D.mushroom(p,x,R,z);for(const [x,z] of [[-90,24],[-20,26],[80,4]])D.vent(p,x,R,z);for(const [x,z] of [[-98,2],[-20,38],[46,38],[100,38],[100,-14]])D.drain(p,x,R,z);p.person(-12,-7.4,'#c97a4a',R);p.person(44,-31,'#2b8f9f',R);
 /* ---- the link, then three floors of beds behind ---- */
 p.box(8,0,-50.5,20,14,9.5,'#b9c4c8',{wall:WI.hall,seed:5,topc:'#8a9396'});p.box(8,14,-50.5,20.6,.5,9.4,'#dfe2df');
 yield;p.shadeBox(8,-88,176,70,46);p.block(8,0,-88,176,42,66,'#b7beba',{wall:WI.beds,seed:12,capc:'#dfe2df',roofc:'#687073'});for(const [a,b,w,d] of [[8,-54.8,177.6,1.7],[8,-121.2,177.6,1.7],[-80.2,-88,1.7,66],[96.2,-88,1.7,66]])p.box(a,44.5,b,w,.5,d,'#e6e9e5');p.box(8,43,-54.7,176.6,1.1,.6,'#2e93a6');p.box(-80.35,43,-88,.6,1.1,66,'#2e93a6');
 for(let i=0;i<14;i++)p.box(-73.25+i*12.5,14,-54.7,.8,29,.8,'#d3d8d4');for(let i=0;i<13;i++)for(const y of [23.4,37.4])p.box(-67+i*12.5,y,-54,8.6,.3,1.9,'#8f9b9e',{under:1});for(const z of [-116,-102,-88,-74,-60])p.box(-80.4,0,z,.8,43,.8,'#d3d8d4');
 // Two air handlers, hoods to the west where the wind comes from. Exhaust fans stand at the far, downwind end.
 yield;for(const x of [-44,48])D.ahu(p,x,42,-92,{l:40,d:16,h:10,dir:-1,kinds:['mix','filter','cool','fan','out'],trap:4});for(const x of [-44,48]){p.box(x+24,42,-92,8,1.4,8,'#4f595c');D.duct(p,[[x+20,48,-92],[x+24,48,-92],[x+24,43.4,-92]],5.6,5)}
 p.box(4,42,-100,14,12,14,'#bcc2bf',{wall:WI.panel,topc:'#8f979a',seed:3});p.box(4,54,-100,14.8,.5,14.8,'#dfe2df');D.door(p,4,-92.95,0,{w:3,h:6.8,y:42});D.ladder(p,-3.7,-97,42,54,-HP);for(const z of [-66,-114])D.mushroom(p,88,42,z,1.2);for(const [x,z] of [[-70,-62],[8,-62],[84,-78]])D.drain(p,x,42,z);D.vent(p,-20,42,-112);D.vent(p,20,42,-66);D.pads(p,4,-90,4,-80,42);D.pads(p,-66,-79,66,-79,42);
 /* ---- the plant building: three towers, two stacks, a big louver, and the pipes that join them ---- */
 yield;p.shadeBox(142,-96,64,54,20);p.block(142,0,-96,64,18,54,'#8d7a68',{wall:{all:WI.brick,s:WI.shed},seed:6,par:1.6});p.box(142,0,-68.8,64.6,2.4,.6,'#6f6456');for(const [a,b,w,d] of [[142,-68.9,65.2,1.5],[142,-123.1,65.2,1.5],[109.9,-96,1.5,54],[174.1,-96,1.5,54]])p.box(a,19.2,b,w,.5,d,'#c9c4b6');
 p.box(142,1,-68.6,14.8,12.6,1.1,'#7b8688');pane(p,142,1.5,13.8,11.6,-68,1,'#a9b2b2',K.louver,{seed:14});for(const q of [-3.4,0,3.4])p.box(142+q,1.4,-67.95,.3,11.8,.3,'#6d7779');D.door(p,122,-68.9,0,{w:6.4,h:8,c:'#54707c'});D.scupper(p,112,-68.9,0,19);D.scupper(p,172,-68.9,0,19);
 for(const x of [126,142,158]){p.at(x,-108,0,()=>{for(const q of [-5,5])p.box(0,0,q,13,1.2,.8,'#525c5f')},18);p.tower(x,19.2,-108,12,{h:10.6,plume:.95});p.pipe([[x-2.4,22.4,-101.6],[x-2.4,22.4,-98.4],[x-2.4,20.6,-98.4]],.55,JACKET,{seg:7});p.pipe([[x+2.4,28,-101.6],[x+2.4,28,-96],[x+2.4,20.6,-96]],.55,JACKET,{seg:7})}
 yield;D.run(p,[[116,18.2,-98.4],[116,20.2,-98.4],[156.6,20.2,-98.4]],.85,JACKET,18,{seg:8});D.run(p,[[119,18.2,-96],[119,20.2,-96],[161.4,20.2,-96]],.85,JACKET,18,{seg:8});p.box(117.5,18,-97.2,6,1,5,'#4f595c');for(const [x,z] of [[121,-98.4],[124,-96]])p.cyl(x,19.3,z,1,1.8,z<-97?'#3f8fc2':'#c96a3a',{seg:8,cap:false});
 for(const z of [-80,-86]){p.cyl(168,18,z,2.6,1.4,'#6c7679',{seg:12,r2:1.8});p.cyl(168,18,z,1.6,26,'#aeb6b7',{seg:14,cap:false});p.disc(168,43.6,z,1.55,'#101416',0,{seg:12});for(const y of [27,36])p.cyl(168,y,z,1.72,.35,'#7d888a',{seg:14,cap:false})}for(const y of [27.2,36.2])p.bar([168,y,-81.6],[168,y,-84.4],.4,'#7d888a');D.ladder(p,174.9,-74,.4,18.6,HP);D.pads(p,122,-76,160,-76,18);
 /* ---- liquid oxygen: one white tank on four legs, five finned vaporizers, a fence, all on concrete, the open sky above ---- */
 p.flat(130,-52,174,16,.14,'#8b9190',K.lot,{seed:3});p.box(150,0,-34,28,.7,24,'#b3b8b5');p.fence([[156,-20],[168,-20],[168,-48],[134,-48],[134,-20],[146,-20]],7);for(const x of [146,156])p.bar([x,0,-20],[x,8,-20],.5,'#8d989c');
 // The gate stands open: the truck has backed up to it on the concrete, and its hose goes to the fill connection. Nobody parks between here and the street.
 yield;for(const [a,b] of [[146,141.4],[156,160.6]]){p.fence([[a,-19.6],[b,-15.6]],6.8);for(const y of [.6,3.8,6.8])p.bar([a,y,-19.6],[b,y,-15.6],.2,'#8d989c')}tanker(p,150.6,-1,-HP);p.pipe([[149.4,4.6,-17.2],[148,1.4,-20.6],[145.6,.95,-25],[143.6,1.6,-28],[143.4,3.7,-28.9]],.27,'#dfe9ee',{seg:6});p.person(145.4,-23.4,'#2f8f6b',.7);
 p.at(146,-36,0,()=>{p.cyl(0,4.6,0,3.2,1.8,'#dfe5e5',{seg:20,r2:4.9,cap:false});p.cyl(0,6.4,0,5,19.4,'#eef2f1',{seg:20,cap:false});p.cyl(0,25.8,0,5,2.6,'#eef2f1',{seg:20,r2:3.6,cap:false});p.cyl(0,28.4,0,3.6,1.6,'#e6ebeb',{seg:20,r2:.8});for(const y of [9.6,22.6])p.cyl(0,y,0,5.07,.3,'#c3cbcc',{seg:20,cap:false});for(const [a,b] of [[-1,-1],[1,-1],[-1,1],[1,1]]){p.box(a*3.2,.7,b*3.2,1.8,.25,1.8,'#7d888a');p.bar([a*3.2,.9,b*3.2],[a*3.2,7.6,b*3.2],.75,'#d5dbdb')}p.bars([[-3.2,2.4,3.2],[3.2,5.4,3.2]],.25,'#d5dbdb');
  p.box(0,2.6,4.9,3.4,2.8,1.3,'#a4aeb0');pane(p,-.8,3.8,1,1,5.58,1,'#f3f5f2',K.glow,{...NO,g:30});pane(p,.6,3.8,1,1,5.58,1,'#f3f5f2',K.glow,{...NO,g:30});p.pipe([[0,4.8,0],[0,2,0],[0,2,4.4]],.3,'#e9f1f3');p.pipe([[-2.6,2.2,4.6],[-2.6,2.2,7.2],[-2.6,3.4,7.2]],.28,'#cfd7d8');p.cyl(-2.6,3.4,7.2,.5,.7,'#c79a45',{seg:8});for(let y=9;y<25;y+=1.4)pane(p,0,y,1.3,.14,5.35,1,'#aeb7b8');for(const q of [-.65,.65])p.bar([q,8,5.3],[q,27,5.3],.14,'#aeb7b8')});
 p.pipe([[146,2.2,-39.4],[146,2.2,-43.6],[158.6,2.2,-43.6],[158.6,2.2,-41]],.26,'#eef5f7');for(let i=0;i<5;i++){const x=156+(i%2)*4.6+(i>3?0:0),z=-41.4+Math.floor(i/2)*4.8;p.at(x,z,0,()=>{for(const [a,b] of [[-.8,-.8],[.8,-.8],[.8,.8],[-.8,.8]])for(let j=0;j<3;j++){const t=j*PI/3,c=Math.cos(t)*.62,s=Math.sin(t)*.62;p.quad([a-c,1.6,b-s],[a+c,1.6,b+s],[a+c,13,b+s],[a-c,13,b-s],[s,0,-c],j?'#c4cdce':'#e2e9ea',0,{U:0,W:0,ao:1})}for(const y of [2.4,12.2])p.box(0,y,0,2.9,.3,2.9,'#8f9a9c');for(const [a,b] of [[-1.3,-1.3],[1.3,-1.3],[1.3,1.3],[-1.3,1.3]])p.bar([a,.7,b],[a,2.6,b],.24,'#8f9a9c')});if(i)p.pipe([[x,2,z],[156+((i-1)%2)*4.6,2,-41.4+Math.floor((i-1)/2)*4.8]],.18,'#eef5f7',{seg:5})}
 p.pipe([[156,13.4,-31.8],[156,14.2,-31.8],[163.6,14.2,-31.8],[163.6,.2,-31.8]],.2,'#7fb58a',{seg:5});p.box(163.6,3.4,-31.8,1.1,1.6,1,'#a4aeb0');p.lamp(128,-34,HP,{h:19,k:.7,r:50,arm:0});p.lamp(178,22,-HP,{h:21,k:.8,r:60});
 /* ---- the generator, in its case, behind its fence at the west end ---- */
 p.flat(-137,-46,-111,-10,.13,'#8b9190',K.lot,{seed:3});p.generator(-124,-28,HP);p.shadeBox(-124,-28,10,24,11);p.fence([[-137,-46],[-111,-46],[-111,-10],[-137,-10],[-137,-46]],8);p.box(-110,0,-30,2.2,6.4,4.4,'#8c999b');p.pipe([[-118.8,1,-30],[-111,1,-30]],.3,'#7e888b');
 /* ---- the helipad, out in the clear to the west: no tree, no wire, no lamp near it. The sock shows the wind from the south-west ---- */
 yield;p.at(-372,-98,0,()=>{p.flat(-50,-50,50,50,.1,'#3a463c',K.lot,{seed:1});p.flat(-29,-29,29,29,.15,'#5e6667',K.lot,{seed:0});p.flat(-25,-25,25,25,.22,'#868c8b',K.lot,{seed:3});p.ring(-24,-24,24,24,1,.28,'#dfe4e2',K.paint);
  // A red H on a white cross, and one ring of green lights.
  p.flat(-5,-15,5,15,.30,'#e9edeb',K.paint);p.flat(-15,-5,-5,5,.30,'#e9edeb',K.paint);p.flat(5,-5,15,5,.30,'#e9edeb',K.paint);for(const x of [-2.6,2.6])p.flat(x-.8,-5,x+.8,5,.36,'#c22a22',K.paint);p.flat(-1.8,-.8,1.8,.8,.36,'#c22a22',K.paint);
  for(let i=0;i<16;i++){const t=(i%4)/4*54-27,s=i>>2,[x,z]=[[t,-27],[27,t],[-t,27],[-27,-t]][s];p.cyl(x,.15,z,.7,.6,'#9dffb0',{k:K.glow,capk:K.glow,g:235,capg:235,seg:6});p.halo(x,1,z,4.4,[.35,1,.5],.5)}p.glowAt(0,0,20,[.45,1,.62],.42,{w:46,d:46});p.glowAt(0,0,34,[1,.93,.8],.5);
  // The way in for a patient, and the lit wind sock at the edge.
  p.flat(25,8,214,20,.12,'#7b8283',K.lot,{seed:3});p.flat(202,20,214,100,.12,'#7b8283',K.lot,{seed:3});for(const x of [50,90,130,170])for(const z of [6.4,21.6]){p.box(x,0,z,.6,1.7,.6,'#c9cfcd');p.box(x,1.7,z,.7,.4,.7,'#ffe2b0',{wall:K.glow,top:K.glow,g:220})}for(const x of [50,90,130,170])p.glowAt(x,14,12,WARM,.55);
  p.at(0,0,0,()=>{p.cyl(20,-3,-75,1.4,3.5,'#8b9190',{seg:10});p.cyl(20,.4,-75,.32,19.6,'#c8cfd0',{seg:7,r2:.2});p.halo(20,20.8,-75,4.5,[1,.93,.78],.5);p.bar([20,19.8,-75],[21.6,20.6,-76.2],.2,'#c8cfd0');p.box(21.6,20.5,-76.2,.8,.3,.8,'#ffe6c0',{wall:K.glow,top:K.glow,g:230});const a=[20.4,19.2,-75.3],b=[28.6,18.0,-81.4];for(let i=0;i<5;i++){const t=i/5,u=(i+1)/5,q=e=>[mix(a[0],b[0],e),mix(a[1],b[1],e),mix(a[2],b[2],e)];p.pipe([q(t),q(u)],1.45-.18*i,i%2?'#eee9de':'#e8641f',{seg:9})}},Math.max(0,high?.(-900,-475)||0))});
 for(const [x,z] of [[-86,64],[-8,64],[56,64],[112,64]])p.lamp(x,z+16,0,{h:21,k:.75,r:56});parking(p,139,46,5,{r,fill:.7});for(let i=0;i<4;i++)p.tree(44+i*18,60.5,.4);for(let i=0;i<8;i++)p.tree(-60+i*26,-131,.9,'pine');for(const x of [-196,-222,-248])p.tree(x,70.5,.42);p.m=o;
 for(const x of [-600,-480,-300,-250])p.lamp(x,-176,PI,{k:.75})}
C.place.hospital=p=>hospital(p);
})();
