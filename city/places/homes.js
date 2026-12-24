/* The streets of houses that nobody opens. No two alike side by side: four roof shapes, three wall materials, porches, garages, yards. Every one has its condensing unit on the ground,
   with two lines and a disconnect, never on the roof. They stay plain and a little darker than the places a student goes to.

   City.yard: the pieces of a house. house.js and fault.js build with them too. A house stands around 0,0 with its front to local +z. */
(function(){
'use strict';
const C=window.City,{T,PI,V,mix,clamp,smooth,rng,fbm,vn,high,K,WI,Pen,along,CUT,DUMP,rgb}=C.parts,{STEEL,DARK,PALE,CONC,WARM,LED,COOL}=C.tone,{home,fine,parking,SKIN,TILE,HP,GRASS,LAWN,PAVE,ASPH,WALK,YARD,EARTH}=C.kit;
const NO={U:0,W:0},TRIM='#d9d4c6',LINE='#15181a',COPPER='#b9683a';
const facing=(a,b,d)=>{const e=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],f=[d[0]-a[0],d[1]-a[1],d[2]-a[2]],n=[e[1]*f[2]-e[2]*f[1],e[2]*f[0]-e[0]*f[2],e[0]*f[1]-e[1]*f[0]],l=Math.hypot(...n)||1;return n.map(v=>v/l)};
const face=(p,a,b,c,d,col,k=0,o)=>p.quad(a,b,c,d,facing(a,b,d),col,k,o);
/** Stand on a wall: s is the side of a w by d house (front, back, left, right), t runs along it. f draws with local +z going out of the wall. */
const on=(p,w,d,s,t,f)=>s==='front'?p.at(t,d/2,0,f):s==='back'?p.at(t,-d/2,PI,f):s==='left'?p.at(-w/2,t,-HP,f):p.at(w/2,t,HP,f);
/** Four walls. kind: boards, brick, stucco. Boards run level, with no windows of their own. */
function walls(p,x,y,z,w,h,d,c,kind,plain){const k=kind==='brick'?WI.brick:kind==='stucco'?WI.stucco:WI.home,o=kind==='brick'||kind==='stucco'?{}:{U:0};p.at(x,z,0,()=>{const X=w/2,Z=d/2;for(const [a,b,n] of [[[-X,Z],[X,Z],[0,0,1]],[[X,Z],[X,-Z],[1,0,0]],[[X,-Z],[-X,-Z],[0,0,-1]],[[-X,-Z],[-X,Z],[-1,0,0]]])p.quad([a[0],0,a[1]],[b[0],0,b[1]],[b[0],h,b[1]],[a[0],h,a[1]],n,c,k,o);if(kind==='boards'&&!plain)for(const a of [-1,1])for(const b of [-1,1])p.box(a*X,0,b*Z,.7,h,.7,TRIM,{skip:'t'+(a>0?'w':'e')+(b>0?'n':'s')})},y)}
/** One window with a real room behind it, on the wall you stand on. w and h are feet, y is its sill. seed picks whether somebody is home. o: dark, shut (color of the shutters). */
function win(p,x,y,w,h,seed,o={}){const e=.14,X=w/2+.42,b=y-.4,t=y+h+.42;
 if(o.dark){p.quad([x-X,b,e],[x+X,b,e],[x+X,t,e],[x-X,t,e],[0,0,1],TRIM,0,NO);p.quad([x-w/2,y,e+.05],[x+w/2,y,e+.05],[x+w/2,y+h,e+.05],[x-w/2,y+h,e+.05],[0,0,1],'#27343c',K.glass,NO)}
 else{const c=rgb(TRIM),q=[[x-X,b,4.28,2.58],[x+X,b,9.32,2.58],[x+X,t,9.32,7.82],[x-X,t,4.28,7.82]].map(v=>p.v(v[0],v[1],e,0,0,1,c,1,v[2],v[3],13.6,9.6,WI.home,seed,0));p.i.push(q[0],q[1],q[2],q[0],q[2],q[3])}
 p.box(x,y-.6,.3,w+1.2,.3,.6,TRIM,{skip:'nwe'});p.box(x,y+h+.3,.25,w+1.1,.4,.45,TRIM,{skip:'nwe'});if(o.shut)for(const s of [-1,1])p.box(x+s*(w/2+1.05),y-.2,.16,1.15,h+.5,.2,o.shut,{skip:'tn'})}
/** A front door set back in its frame, a lamp beside it. */
function door(p,x,y,c,lamp=1,side=1){p.quad([x-1.6,y,.1],[x+1.6,y,.1],[x+1.6,y+6.9,.1],[x-1.6,y+6.9,.1],[0,0,1],c,0,{});for(const s of [-1,1])p.box(x+s*1.9,y,.35,.6,7.2,.7,TRIM,{skip:'t'});p.box(x,y+6.9,.4,5,.55,.8,TRIM);p.quad([x-.95,y+4.4,.16],[x+.95,y+4.4,.16],[x+.95,y+6.2,.16],[x-.95,y+6.2,.16],[0,0,1],'#ffcf96',lamp?K.glow:K.glass,{...NO,g:lamp?46:0});p.box(x+1.2*side,y+3.2,.2,.2,.4,.2,'#d6b25a');
 if(lamp){p.box(x+2.9*side,y+5.6,.35,.45,.9,.45,'#ffdca0',{wall:K.glow,top:K.glow,g:235});p.halo(x+2.9*side,y+6,1,4.5,WARM,.6)}}
/** Meters. Electric: the box, a mast through the eave, the drop to the pole. Gas: a riser, the regulator, the meter. */
function electric(p,x,h=13,pole,low){p.box(x,4.2,.35,1.3,2.6,.6,'#9aa4a6',{skip:'n'});if(!low)p.cyl(x,5.3,.5,.55,.5,'#c9d2d4',{seg:8});p.bar([x,6.8,.4],[x,h,.4],.28,'#8f999b');p.box(x,h,.55,.5,.5,.8,'#8f999b');if(pole){const [X,Z]=p.w(x,.8);return[X,h+.2,Z]}}
function gas(p,x,low){if(low){p.box(x+.2,1.5,.75,1.2,1.7,.9,'#a4aeb0',{skip:'n'});p.bar([x-.7,0,.7],[x-.7,3,.7],.24,'#8f999b');p.bar([x+1.1,2.9,.6],[x+1.1,2.9,-.1],.24,'#8f999b');return}p.pipe([[x-.9,0,.7],[x-.9,2.6,.7],[x-.3,2.6,.7]],.12,'#8f999b',{seg:5});p.cyl(x-.9,1.6,.7,.38,.35,'#a9b2b3',{seg:7});p.box(x+.2,1.7,.75,1.2,1.5,.9,'#a4aeb0');p.pipe([[x+.8,2.8,.7],[x+1.3,2.8,.7],[x+1.3,3.6,.7],[x+1.3,3.6,0]],.12,'#8f999b',{seg:5})}
/** The outdoor unit by a wall: pad, unit, the cover that hides the lines, the two lines, disconnect and whip. Stand on the wall. */
function unit(p,x,out=4,o={}){p.condenser(x,0,out,o.s||1,0);p.shadeBox(x,out,3.4,3.4,3.4);const b=out-1.45,y=o.y||8.2;p.box(x-2.5,1.2,.2,.62,y-1.2,.4,'#cfd0c8');p.pipe([[x-2.6,1.4,.3],[x-2.6,.75,.7],[x-1.1,.75,b]],.17,LINE,{seg:5});p.pipe([[x-2.3,1.3,.3],[x-2.3,.95,.6],[x-.75,.95,b]],.07,COPPER,{seg:4});p.box(x+2.3,3.9,.3,.95,1.5,.5,'#aab2b3');p.box(x+2.85,4.4,.3,.12,.5,.2,'#b5352a');p.pipe([[x+2.3,3.9,.3],[x+2.3,1.5,.4],[x+1.1,1.1,b]],.09,'#8f999b',{seg:4})}
/** A hip roof: slopes on all four sides. y is the top of the wall, h the rise. */
function hip(p,x,y,z,w,d,h,c,o={}){const e=1.7,X=w/2+e,Z=d/2+e,s=h/(Math.min(w,d)/2),b=y-e*s,long=w>=d,r=Math.abs(w-d)/2,P=long?[-r,y+h,0]:[0,y+h,r],Q=long?[r,y+h,0]:[0,y+h,-r],A=[-X,b,Z],B=[X,b,Z],E=[X,b,-Z],F=[-X,b,-Z],t={seed:o.seed||0},k=o.k??K.shingle;
 p.at(x,z,0,()=>{if(long){face(p,A,B,Q,P,c,k,t);face(p,E,F,P,Q,c,k,t);face(p,B,E,Q,Q,c,k,t);face(p,F,A,P,P,c,k,t)}else{face(p,A,B,P,P,c,k,t);face(p,E,F,Q,Q,c,k,t);face(p,B,E,Q,P,c,k,t);face(p,F,A,P,Q,c,k,t)}
  for(const [a,g] of [[A,B],[B,E],[E,F],[F,A]])face(p,[a[0],b-.6,a[2]],[g[0],b-.6,g[2]],g,a,o.trim||TRIM,0,NO);p.quad([-X,b-.6,-Z],[X,b-.6,-Z],[X,b-.6,Z],[-X,b-.6,Z],[0,-1,0],'#8d897d',0,NO)})}
/** A wooden pole on a back lot line: one high wire on top, the low wires to the houses under it. Gives back the spot a house is fed from. can: a transformer hangs on it. */
function pole(p,x,z,rot=0,can){p.cyl(x,0,z,.62,35,'#5b4636',{seg:7,r2:.42});p.at(x,z,rot,()=>{p.cyl(0,35,0,.22,.9,'#9fb0b6',{seg:6});p.box(0,25.1,.5,.3,.5,.6,'#9fb0b6');if(can){p.cyl(1.3,24.4,0,.95,3.4,'#8c999b',{seg:10});p.cyl(1.3,27.8,.3,.18,.8,'#b7a08b',{seg:5})}});return[x,25.4,z]}
const poleWires=(p,a,b)=>{p.wire([a[0],35.8,a[2]],[b[0],35.8,b[2]],2.6,8);p.wire([a[0],25.4,a[2]],[b[0],25.4,b[2]],2.4,8)};
const drop=(p,a,b)=>{const m=p.m;p.m=[1,0,0,0,0];p.wire(a,b,1.6,7);p.m=m};
/* ---- things in a yard ---- */
const wood=(p,x0,z0,x1,z1,h=5.4,c='#6e5a46')=>{const l=Math.hypot(x1-x0,z1-z0);p.box((x0+x1)/2,0,(z0+z1)/2,l,h,.3,c,{rot:Math.atan2(z0-z1,x1-x0),wall:1,top:0,topc:'#8a7259'})};
const dog=(p,x,z,rot)=>p.at(x,z,rot,()=>{p.box(0,0,0,3.4,2.5,3.8,'#8a4a34',{skip:'t'});p.gable(0,2.5,0,3.8,3.4,1.5,'#4d5358',{rot:HP,gc:'#8a4a34',over:.5,end:.4});p.quad([-.75,.1,1.93],[.75,.1,1.93],[.75,2.1,1.93],[-.75,2.1,1.93],[0,0,1],'#15110e',0,NO)});
const pile=(p,x,z,rot)=>p.at(x,z,rot,()=>{p.box(0,.4,0,7.4,3,1.7,'#7a5b3d',{wall:K.louver,seed:3,topc:'#8b6b4a'});for(let i=0;i<7;i++)for(let r=0;r<3;r++)p.quad([-3.3+i*1.02,.55+r*.95,.88],[-2.6+i*1.02,.55+r*.95,.88],[-2.6+i*1.02,1.3+r*.95,.88],[-3.3+i*1.02,1.3+r*.95,.88],[0,0,1],(i+r)%3?'#b08a5c':'#94704a',0,NO);for(const q of [-3.9,3.9])p.bar([q,0,0],[q,4.6,0],.35,'#5a4735');p.box(0,4.4,0,9,.2,3,'#5c6468',{wall:0})});
const shed=(p,x,z,rot,c='#7d6a58')=>p.at(x,z,rot,()=>{p.shadeBox(0,0,9,7,8);p.box(0,0,0,9,6.6,7,c,{wall:1,skip:'t'});p.gable(0,6.6,0,9,7,2.4,'#565d61',{gc:c,over:.7,end:.6});p.box(0,.2,3.6,3.6,5.8,.2,'#d1cbbb')});
const grill=(p,x,z)=>{p.cyl(x,2.1,z,1,.7,'#1d2124',{seg:10,r2:1.15,cap:false});p.cyl(x,2.8,z,1.15,.7,'#2a2f33',{seg:10,r2:.4});for(const [a,b] of [[-.7,-.4],[.7,-.4],[0,.8]])p.bar([x+a,0,z+b],[x+a*.5,2.3,z+b*.5],.14,'#8b9397')};
const table=(p,x,z)=>{p.cyl(x,2.3,z,2.1,.2,'#8a7a63',{seg:12});p.cyl(x,0,z,.25,2.3,'#4a5054',{seg:6});for(let i=0;i<4;i++){const a=i*HP+.5,X=x+Math.sin(a)*3.4,Z=z+Math.cos(a)*3.4;p.at(X,Z,a,()=>{p.box(0,1.4,0,1.5,.2,1.5,'#59666c');p.box(0,1.6,.7,1.5,1.5,.15,'#59666c');p.box(0,0,0,.2,1.4,1.2,'#3a4246',{skip:'t'})})}};
const swing=(p,x,z,rot)=>p.at(x,z,rot,()=>{for(const q of [-5,5])for(const s of [-1,1])p.bar([q,0,s*2.6],[q,7.6,0],.3,'#a8412f');p.bar([-5.4,7.6,0],[5.4,7.6,0],.32,'#d3d7d5');for(const q of [-2.2,1.6]){for(const e of [-.7,.7])p.bar([q+e,7.5,0],[q+e,1.7,.3],.08,'#c4cacb');p.box(q,1.5,.3,1.8,.15,.8,'#2f6b8a')}});
const bins=(p,x,z)=>{for(const [q,c] of [[0,'#2f4a3a'],[2.6,'#2f4358']]){p.box(x+q,.2,z,2,3.3,2.1,c)}};
const mail=(p,x,z)=>{p.bar([x,0,z],[x,3.4,z],.3,'#6b5138');p.box(x,3.3,z,.8,.9,1.7,'#39464d');p.box(x+.45,3.8,z,.1,.6,.2,'#c33a22')};
const bed=(p,x,z,w,d)=>{p.box(x,0,z,w,1.1,d,'#7d6044',{topc:'#4a3a2a'});for(let i=0;i<Math.floor(w/2.4);i++)p.shrub(x-w/2+1.4+i*2.4,z,.62+.14*(i%3),1,['#4d6340','#5f7a48','#6f7a3c'][i%3])};
const hoop=(p,x,z,rot)=>p.at(x,z,rot,()=>{p.bar([0,0,0],[0,9,0],.4,'#59646a');p.bar([0,9,0],[0,10,1.6],.35,'#59646a');p.box(0,8.8,1.8,4.6,3,.2,'#dfe3e1');p.cyl(0,9.2,2.8,.8,.1,'#d2571c',{seg:8,cap:false})});
/* ---- a whole house. b: which one of the list below. curb: from its middle to the pavement ---- */
const BOOK=[
 {w:46,d:30,kind:'boards',c:'#b8aa92',t:'#5f5851',door:'#7c3a2a',roof:'gable',porch:'full',car:1},
 {w:42,d:30,kind:'stucco',c:'#c2a583',t:'#8a5a45',door:'#2f4d63',roof:'hip',porch:'box',car:2},
 {w:48,d:30,kind:'brick',c:'#8f5f4c',t:'#4f545b',door:'#dfdccd',roof:'cross',porch:'side',car:0},
 {w:44,d:28,kind:'boards',c:'#8296a0',t:'#474d54',door:'#b0702c',roof:'cross',porch:'full',car:1},
 {w:44,d:32,kind:'stucco',c:'#d2c6ac',t:'#6a5647',door:'#40583f',roof:'ell',porch:'box',car:1},
 {w:40,d:28,kind:'brick',c:'#a27a5d',t:'#5b5f60',door:'#23353f',roof:'gable',porch:'small',car:3},
 {w:46,d:28,kind:'boards',c:'#7f8f7a',t:'#544c46',door:'#e0d8c4',roof:'hip',porch:'full',car:3},
 {w:42,d:31,kind:'boards',c:'#d0ccbf',t:'#5a3f38',door:'#6d2f36',roof:'cross',porch:'side',car:2},
 {w:48,d:29,kind:'brick',c:'#6f4d44',t:'#3f4449',door:'#c9a24a',roof:'hip',porch:'small',car:1},
 {w:40,d:33,kind:'stucco',c:'#a9977d',t:'#7a5242',door:'#365a62',roof:'gable',porch:'box',car:0}];
const PAINT=['#7f8a90','#8a3b34','#2f4a5f','#c9cdcc','#4b5a4a','#b0a58f'];
function dwell(p,x,z,rot,b,o){const {w,d,kind,c,t}=BOOK[b],m=o.flip?-1:1,H=9.6,s=o.seed,f=d/2,curb=o.curb||40,B=BOOK[b],lit=o.lit!==0;let out=null;
 p.at(x,z,rot,()=>{p.shadeBox(0,0,w+2,d+2,15);p.box(0,0,0,w+.7,.8,d+.7,'#75797a',{skip:'t'});walls(p,0,.8,0,w,H-.8,d,c,kind);if(kind==='stucco')p.box(0,.8,0,w+.4,2,d+.4,'#8d8371',{skip:'t'});
  const rise=B.roof==='hip'||B.roof==='ell'?d*.29:d*.27,wx=-m*w*.28,ww=w*.36,wl=6.5;
  if(B.roof==='gable'||B.roof==='cross'){p.gable(0,H,0,w,d,rise,t,{gc:c,trim:TRIM,seed:s});for(const q of [-1,1])p.at(q*(w/2),0,q*HP,()=>p.box(0,H+rise*.42,.08,2,2.2,.2,'#cfcabb',{wall:K.louver,seed:2,skip:'t'}))}else hip(p,0,H,0,w,d,rise,t,{seed:s});
  // The wing that comes forward has its own roof and a wide window.
  if(B.roof==='cross'||B.roof==='ell'){walls(p,wx,.8,f+wl/2,ww,H-.8,wl,c,kind);p.box(wx,0,f+wl/2,ww+.7,.8,wl+.7,'#75797a',{skip:'t'});if(B.roof==='cross')p.gable(wx,H,f+wl-(f+wl)/2,f+wl,ww,ww*.3,t,{rot:HP,gc:c,trim:TRIM,seed:s});else hip(p,wx,H,(f+wl)/2,ww,f+wl,ww*.29,t,{seed:s});p.at(wx,f+wl,0,()=>win(p,0,2.6,6.4,5,s*3+1))}
  else p.at(-m*w*.30,f,0,()=>win(p,0,3.1,4.6,4.6,s*3+1,{shut:kind!=='stucco'?B.door:0,dark:!lit}));
  const wl0=B.roof==='cross'||B.roof==='ell';on(p,w,d,'front',m*w*.33,()=>win(p,0,3.1,5,4.6,s*3+2,{shut:kind==='boards'?B.door:0}));
  for(const [q,y,W] of [[-.32,3.4,4],[.02,4.4,2.6],[.33,3.1,4.8]])on(p,w,d,'back',q*w,()=>win(p,0,y,W,8-y,s*3+Math.round(q*9)+9,{dark:(s+W)%3<.8}));for(const e of ['left','right'])on(p,w,d,e,-d*.2,()=>win(p,0,3.3,3.6,4.4,s*5+e.length,{dark:s%2}));
  // The way in.
  const D=m*w*.08,step='#8d8f8a';on(p,w,d,'front',D,()=>{door(p,0,.9,B.door,lit,m);
   const pw=B.porch==='full'?w*.56:B.porch==='small'?8:B.porch==='side'?w*.30:11,px=B.porch==='full'?m*w*.10:0,pd=B.porch==='small'?4.6:7;p.box(px,0,pd/2,pw,.85,pd,step);p.box(px*0,0,pd+.7,5,.45,1.5,step);
   if(B.porch==='box'||B.porch==='small'){for(const q of [-1,1])p.box(q*(pw/2-.6),.85,pd-.6,.7,H-2.5,.7,TRIM,{skip:'t'});p.gable(0,H-1.7,(pd-1)/2+.4,pd+1,pw,2.8,t,{rot:HP,gc:c,trim:TRIM,over:.8,seed:s})}
   else{const n=B.porch==='full'?4:2;for(let i=0;i<n;i++)p.box(px-pw/2+.6+i*(pw-1.2)/(n-1),.85,pd-.5,.55,H-2.6,.55,TRIM,{skip:'t'});face(p,[px-pw/2-.8,H-1.9,pd+.7],[px+pw/2+.8,H-1.9,pd+.7],[px+pw/2+.8,H+.5,-.3],[px-pw/2-.8,H+.5,-.3],t,K.shingle,{seed:s});p.box(px,H-2.5,pd+.5,pw+1.6,.65,.4,TRIM);if(B.porch==='full')for(const i of [0,2]){const a=px-pw/2+.6+i*(pw-1.2)/3,g=(pw-1.2)/3;p.box(a+g/2,3.1,pd-.5,g,.25,.3,TRIM);p.box(a+g/2,1.3,pd-.5,g,1.8,.1,'#c9c4b6',{wall:1,top:0})}}
   if(lit)p.glowAt(0,6,20,WARM,1.0);p.flat(-1.7,pd+1.4,1.7,curb-f,.125,'#7d7b73',K.lot,{seed:3})});
  // One garage, two, a carport, or only a drive.
  const G=B.car,gx=m*(w/2+(G===2?11.5:8.5)),gw=G===2?22:16;if(G===1||G===2){p.shadeBox(gx,0,gw,22,11);walls(p,gx,0,1,gw,9,22,c,kind,1);p.gable(gx,9,1,22,gw,gw*.27,t,{rot:HP,gc:c,trim:TRIM,seed:s});p.box(gx,.1,12.2,gw-3.4,7.4,.4,'#cfcabd',{wall:K.louver,seed:14});p.box(gx,7.4,12.4,gw-2.4,.5,.6,TRIM);p.box(gx+m*(gw/2-1),6.9,12.4,.4,.7,.5,'#ffdca0',{wall:K.glow,g:lit?200:0})}
  else if(G===3){p.shadeBox(gx,2,15,20,8);for(const a of [-6.4,6.4])for(const e of [-7,11])p.box(gx+a,0,e,.6,8.2,.6,TRIM,{skip:'t'});p.box(gx,8.2,2,15.4,.7,21,t,{under:1,topc:t})}
  const dw=G?gw-1:10,dz=G===3?-8:G?12.4:f-10;p.flat(gx-dw/2,dz,gx+dw/2,curb+.4,.125,'#6b6d69',K.lot,{seed:3});if(o.auto!==undefined)p.car(gx+(G===2?-4.6:0),G===3?2:G?22:f+2,o.auto%2?HP:-HP,PAINT[o.auto%6]);
  // Chimney with a cap, a plumbing vent, the flue of the furnace.
  p.box(m*w*.20,H,-d*.16,2.8,rise+2.6,3,kind==='brick'?c:'#7d5140',{wall:WI.brick});p.box(m*w*.20,H+rise+2.6,-d*.16,3.4,.4,3.6,'#a39b89');p.cyl(-m*w*.10,H+rise*.45,-d*.18,.3,rise*.55+1.8,'#c7ccca',{seg:5});p.cyl(-m*w*.24,H+rise*.5,-d*.14,.42,rise*.5+2.4,'#a9b1b2',{seg:6,cap:false});p.cyl(-m*w*.24,H+rise+2.5,-d*.14,.75,.5,'#8d9698',{seg:6,r2:.3});
  // The unit stands beside the house or behind it, two lines and a disconnect at the wall.
  if(o.unit==='side')on(p,w,d,m>0?'left':'right',-2,()=>unit(p,0,4));else on(p,w,d,'back',m*w*.16,()=>unit(p,0,4));
  on(p,w,d,m>0?'left':'right',m*(-d*.36),()=>{out=electric(p,0,H+4.4,1,1)});on(p,w,d,m>0?'left':'right',m*(-d*.36)+3.4*m,()=>gas(p,0,1));
  // The yard.
  const zb=-f;switch(o.yard){case 'dog':dog(p,-m*w*.36,zb-6.4,.5);wood(p,-w/2-9,zb-10.4,w/2+9,zb-10.4);break;case 'pile':pile(p,-m*w*.30,zb-1.6,PI);p.flat(-m*w*.02,zb-9.6,-m*w*.02+m*13,zb,.1,'#77756e',K.lot,{seed:3});grill(p,m*w*.24,zb-7);break;case 'shed':shed(p,-m*w*.36,zb-6.3,PI);break;case 'swing':swing(p,-m*w*.28,zb-6.6,.12);break;case 'patio':p.flat(-m*w*.42,zb-9.8,-m*w*.04,zb,.1,'#77756e',K.lot,{seed:3});table(p,-m*w*.24,zb-5.6);p.glowAt(-m*w*.24,zb-5,13,WARM,.55);break;case 'bed':bed(p,-m*w*.3,zb-4.6,11,3);bed(p,-m*w*.3,zb-8.8,11,3)}
  if(o.fence){wood(p,-w/2-9,zb-15,-w/2-9,f-4,5.2,o.fence);wood(p,-w/2-9,f-4,-w/2,f-4,5.2,o.fence)}bins(p,m*(w/2+(G===2?24:G?18:3)),-4);mail(p,D+4,curb-1.6);for(let i=0;i<3;i++)p.shrub(m*(w*.24+i*3),f+2.2+(B.porch==='full'?6.4:0),.85+.15*(i%2))});
 return out}
C.yard={face,on,walls,win,door,electric,gas,unit,hip,pole,poleWires,drop,wood,dog,pile,shed,grill,table,swing,bins,mail,bed,hoop,dwell,BOOK,TRIM};
function* homes(p){
 const r=rng(33),Y=['dog','pile','patio','shed','swing','bed',''];let n=0;const feed=[];
 const put=(x,z,rot,b,curb,o={})=>{n++;const e=dwell(p,x,z,rot,b,{curb,seed:n,flip:n%2,unit:n%3===1?'side':'back',yard:Y[n%7],lit:n%4===2?0:1,...(n%3===1?{auto:n}:{}),...o});feed.push([x,z,e])};
 // Front to the south, toward Juniper Street, then the two rows back to back, then the row south of Cottonwood Lane.
 yield;put(-256,320,0,3,51);put(162,320,0,0,51);put(262,320,0,7,51);
 for(const [x,b] of [[-338,1],[-124,2],[-40,4],[44,8],[126,3],[206,9],[292,0]]){yield;put(x,446,PI,b,47)}put(-246,438,PI,6,39,{yard:'',unit:'side'});
 for(const [x,b] of [[-362,8],[-126,7],[-44,5],[40,1],[122,6],[204,0],[290,4]]){yield;put(x,498,0,b,36,{auto:undefined,yard:n%2?'dog':''})}
 for(const [x,b] of [[-440,5],[-236,2],[-124,9],[-40,0],[46,3],[128,8],[210,1],[296,6]]){yield;put(x,602,PI,b,40,{unit:'back'})}
 // The poles stand on the line between the back yards. Each house has its own drop.
 yield;const line=(z,xs)=>{const P=xs.map((x,i)=>pole(p,x,z,0,i%2));for(let i=1;i<P.length;i++)poleWires(p,P[i-1],P[i]);for(const [q,g] of [[0,-1],[xs.length-1,1]])p.wire([xs[q],31,z],[xs[q]+g*13,0,z],0,1);return P},A=line(472.4,[-392,-300,-213.5,-84,2,84,166,248,326]),B=line(664,[-480,-390,-290,-213.5,-82,4,88,170,252,326]);
 C.poles={mid:A,south:B};for(const [x,z,e] of feed){if(!e||z<400)continue;const L=z<520?A:B;let q=L[0];for(const s of L)if(Math.abs(s[0]-e[0])<Math.abs(q[0]-e[0]))q=s;drop(p,q,e)}
 yield;for(const [x,z,s,k] of [[-300,340,.9],[-214,350,.7],[118,346,.8],[212,350,.75],[308,346,.9],[-296,412,.8],[-206,414,.95],[-82,414,.85],[2,412,.7],[86,414,.9],[166,412,.75],[250,414,.85],[-318,520,.7],[-86,522,.6],[-2,520,.75],[82,522,.65],[164,520,.7],[248,522,.6],[-398,574,.8],[-82,576,.85],[4,574,.7],[88,576,.9],[170,574,.75],[254,576,.85],[-470,650,.9],[-262,640,1],[-150,640,.9],[-82,632,.7],[2,640,1],[90,636,.8],[168,642,1],[256,634,.8],[330,640,.9]])p.tree(x,z,s);
 yield;for(const [z,a,b] of [[385,-380,330],[548,-470,330]])for(let x=a;x<b;x+=96)if(Math.abs(x+185)>24&&Math.abs(x-345)>24)p.lamp(x===-278&&z===548?-210:x+20,z+17,PI,{h:19,k:.8,r:58});for(const z of [300,340,430,490,600])p.lamp(-164,z,-HP,{h:19,k:.75,r:56});for(const z of [-120,-40,40,130])p.lamp(-206,z,HP,{h:21,k:.6,r:54});for(const z of [-140,-60,30,120,300,420,500])p.lamp(324,z,HP,{h:21,k:.6,r:54});}
C.place.homes=p=>homes(p);
})();
