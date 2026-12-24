/* Frostline 608, the town. File 3 of the city: the ground. Hills, the opening the mine is seen through, the creek, streets, street names, the path.

   City.parts.drawn(x,z)     the same ground as it is drawn, in flat triangles, and how steep it is there. Trees, poles and towers on the hills stand on it.
   City.parts.high(x,z)      height of the ground anywhere. The town lies flat at 0 (z from -442 to the south), so nothing there has to be fitted to a slope.
   City.parts.CUT            where the hill is cut open for the mine
   City.land.mesh(uniforms)  the ground as one mesh, with the last sun worked out per point
   City.land.streets(pen)    blocks, pavements, curbs, asphalt, creek, bridges, crossings
   City.land.edges(pen)      hay fields, farm road, creek meadow, the rail line beside the highway
   City.names                street names. The places and their lots are in /city.js at the root

   Positions and grades come from the checked plan (menu/city/PLAN-checked.md). */
(function(){
'use strict';
const C=window.City,{T,PI,V,clamp,mix,smooth,vn,fbm,rng,rgb,K,Pen,along}=C.parts;
/** The same color, a step lighter. Lots have to stand out from the open land in the dusk. */
const up=(c,k=1.22)=>'#'+rgb(c).map(v=>Math.min(255,Math.round(v*k)).toString(16).padStart(2,'0')).join('');
const ridge=(x,y)=>{let s=0,a=.55,n=0;for(let i=0;i<4;i++){const q=1-Math.abs(vn(x,y)*2-1);s+=q*q*a;n+=a;x=x*2.07+9.2;y=y*2.07+3.3;a*=.48}return s/n},smax=(a,b,k)=>{const h=Math.max(k-Math.abs(a-b),0)/k;return Math.max(a,b)+h*h*k*.25};

/** The face of the cut looks south at z, from x0 to x1. pad is the graded yard on top, floor the ground at its foot. */
const CUT={x0:-392,x1:268,z:-830,floor:4,pad:430,deep:190},MID=(CUT.x0+CUT.x1)/2,HALF=(CUT.x1-CUT.x0)/2;
/* The highway leaves through a gap in the hills and climbs 5 ft in 100, no more. */
const HWY=[[-440,880],[-690,926],[-940,996],[-1200,1056],[-1460,1078],[-1720,1084],[-2900,1084]],hwyX=z=>{if(z>-440)return 880;let i=1;while(i<HWY.length-1&&z<HWY[i][0])i++;const a=HWY[i-1],b=HWY[i];return mix(a[1],b[1],clamp((z-a[0])/(b[0]-a[0]),0,1))},hwyY=z=>Math.max(0,-442-z)*.05;
/* The mine's gate road goes up in legs. Its height is spread evenly over its length, so the grade is the same everywhere: about 1 in 4 on this squeezed map (a real one is about 1 in 10). */
const GATE=(()=>{const p=[[884,-600],[838,-600],[480,-600],[458,-611],[450,-630],[458,-649],[480,-660],[662,-690],[686,-703],[694,-722],[686,-741],[662,-752],[440,-790],[418,-802],[410,-821],[418,-841],[440,-852],[640,-880],[664,-892],[672,-910],[664,-928],[640,-940],[340,-930],[215,-912]],d=[0];for(let i=1;i<p.length;i++)d.push(d[i-1]+Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]));const L=d[d.length-1];return p.map((q,i)=>[...q,mix(hwyY(-600),CUT.pad,clamp((d[i]-46)/(L-60),0,1))])})();
/* The railroad comes up beside the highway, outside the pole line, and bends off to the east. A train needs a wide bend: this one has a radius of about 1,000 ft. */
const RAIL=[[1066,1900],[1066,1400],...Array.from({length:10},(_,i)=>[2116-1050*Math.cos(i*PI/18),1120-1050*Math.sin(i*PI/18)]),[2700,66],[4200,50]];
const HAUL=[[-10,-898],[30,-893],[90,-895],[160,-903],[210,-932],[252,-986],[284,-1012],[300,-1036]];
const DUMP={x:300,z:-1040,r:45},TANK=[330,-628];let bed=null;

function wild(x,z){
 if(z>-441&&x>-1150&&x<1090&&z<760)return 0;
 const far0=Math.max(smooth(-1700,-3000,z),smooth(1900,3000,Math.abs(x))),q=mix(ridge(x/760+3.1,z/760+.4),.12+.95*fbm(x/820+3.1,z/820+.4,2),far0),b=fbm(x/230,z/230)-.5,r=Math.max(0,-z-442)*.5,far=smooth(-1500,-3000,z);
 let h=(1-Math.exp(-r/470))*(260+430*q+far*(140*q-30))+b*96*Math.min(1,r/130);
 const e=Math.max(0,Math.min(x-1230,-z-60)),e2=1-Math.exp(-e*.42/430);h=mix(Math.max(h,e2*(190+430*q)+b*70*Math.min(1,e/160)),18,1-smooth(420,900,Math.hypot((x-2500)*.8,(z+1150)*1.3)));
 const w=Math.max(0,Math.min(-x-1420,60-z))*.3;h=Math.max(h,(1-Math.exp(-w/300))*(130+300*q));
 // Low swells where nobody has built, so the open land is not a table. Flat along the roads that leave town.
 const o=Math.max(smooth(0,240,-1500-x),smooth(0,260,z-920),smooth(0,220,x-1180))*smooth(110,300,Math.abs(x-945))*(z>800?smooth(50,190,Math.abs(x+185))*smooth(50,190,Math.abs(x-345)):1)*(x<-1400?smooth(40,170,Math.abs(z-548))*smooth(40,170,Math.abs(z-300+(x+1500)*.075)):1);if(o>0)h+=o*52*smooth(.36,.74,fbm(x/300+2.2,z/250+5.1,3));
 if(h>0&&x>980&&z>-260){let d=1e9;for(let i=1;i<RAIL.length;i++){const a=RAIL[i-1],b=RAIL[i],dx=b[0]-a[0],dz=b[1]-a[1],t=clamp(((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz),0,1);d=Math.min(d,Math.hypot(x-a[0]-dx*t,z-a[1]-dz*t))}h*=smooth(70,260,d)}
 return Math.max(0,h)}
/* The mine stands on a broad shoulder of the hill. It falls off quickly toward the creek and slowly toward the gate road. */
function shoulder(x,z){const d=x-MID,a=Math.abs(d),e=Math.max(0,a-HALF),v=CUT.z-z,n=fbm(x/118+3,z/118+8,3)-.5,back=v>0?1:smooth(0,1,clamp(1+v/388+n*.34*smooth(0,40,-v),0,1));
 let t=Math.max(0,CUT.pad-e*(d<0?.62:.36)+n*(d<0?120:70)*smooth(8,190,e))*back;if(v>CUT.deep)t+=Math.min(12,(v-CUT.deep)*.10)*(1-smooth(240,560,a));t-=back*(1-back)*4*44*ridge(x/130+5,z/240)*smooth(30,130,e);return t}
function raw(x,z){let h=wild(x,z);const v=CUT.z-z,a=Math.abs(x-MID);
 if(a<1250&&v>-400&&v<900){const on=v>2&&v<CUT.deep-4&&a<HALF+2;h=on?CUT.pad:smax(h,shoulder(x,z),46)}
 return h}
function graded(x,z){let h=raw(x,z);
 // Waste rock: a flat top at the height of the yard, and sides at the 36 degrees where loose rock comes to rest.
 {const d=Math.hypot(x-DUMP.x,z-DUMP.z);if(d<520&&z<-846){const t=CUT.pad-Math.max(0,d-DUMP.r)*.7265;h=Math.max(h,t)}
  // The haul road runs level from the crusher to the top of the dump, so the hill behind the yard is cut back along it.
  if(h>CUT.pad&&x>-90&&x<420&&z<-840&&z>-1160){let e=Math.max(0,d-DUMP.r+17);for(let i=1;i<HAUL.length;i++){const a=HAUL[i-1],b=HAUL[i],dx=b[0]-a[0],dz=b[1]-a[1],t=clamp(((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz),0,1);e=Math.min(e,Math.hypot(x-a[0]-dx*t,z-a[1]-dz*t))}h=mix(CUT.pad,h,smooth(20,58,e))}}
 if(x>140&&x<960&&z<-440&&z>-1080){let d=1e9,W=0,Y=0;for(let i=1;i<GATE.length;i++){const p=GATE[i-1],q=GATE[i],dx=q[0]-p[0],dz=q[1]-p[1],t=clamp(((x-p[0])*dx+(z-p[1])*dz)/(dx*dx+dz*dz),0,1),e=Math.hypot(x-p[0]-dx*t,z-p[1]-dz*t),w=1/(e*e*e*e+60);if(e<d)d=e;W+=w;Y+=w*mix(p[2],q[2],t)}Y/=W;h=mix(Y,h,smooth(18,30+Math.abs(Y-h)*1.55,d))}
 if(z<-430&&x>600){const d=Math.abs(x-hwyX(z)),y=hwyY(z);if(d<330)h=mix(y,h,smooth(58,Math.min(230,70+Math.abs(h-y)*1.25),d))}
 return h}
/* The opening is taken out last, so nothing fills it again. It widens toward us like the mouth of a quarry, with torn sides. Just behind the face the ground stays low too, so the tunnels have room. */
function opened(x,z){let h=graded(x,z);const v=CUT.z-z,a=Math.abs(x-MID);if(v<64&&v>-420&&a<620){const o=Math.max(0,-v),tear=fbm(x/46+1,v/38,3)-.5,L=x<MID,W=HALF+(L?o*.46:-24*smooth(40,150,o))+tear*(L?82:44)*smooth(0,46,o),k=v>0?(1-smooth(HALF-36,HALF-6,a))*(1-smooth(41,62,v)):1-smooth(W-10,W+30+o*(L?.46:.14),a);h=mix(h,Math.min(h,CUT.floor+Math.max(0,smooth(W-96,W,a)*(12+tear*44))*smooth(0,30,o)),k)}
 // The town's water tank keeps its level shelf, 99 ft above the streets.
 const t=Math.hypot(x-TANK[0],z-TANK[1]);if(t<100)h=mix(99,h,smooth(46,88,t));return h}
/** Height of the ground, in feet. */
function high(x,z){let h=opened(x,z);if(h>.5&&x<-240&&z<-420&&x>-1500){if(!bed)dig();for(const b of bed){const d=Math.hypot(x-b[0],z-b[1]);if(d<150)h=Math.min(h,b[2]+Math.max(0,d-16)*.8)}}return h}

/* ---------- the creek comes out of the hills beside the mine and leaves to the south-west ---------- */
const CREEK=[[-1390,-1700],[-1330,-1500],[-1190,-1240],[-1050,-1000],[-900,-790],[-720,-610],[-530,-500],[-340,-466],[-318,-330],[-338,-230],[-352,-120],[-346,0],[-356,110],[-346,230],[-372,320],[-432,400],[-500,470],[-568,548],[-640,640],[-760,740],[-900,860],[-1060,1040],[-1180,1260],[-1360,1480]],creek=along(CREEK,14,3);
function dig(){let y=1e9;bed=creek.filter(p=>p[1]<-430).map(([x,z])=>{y=Math.min(y,Math.max(0,graded(x,z)-2));return[x,z,y]})}

/* ---------- streets. t: 0 a quiet street, 1 the main road, 2 the highway, 3 dirt. They run on past the edge of every picture, a road that stops in a field looks cut off ---------- */
const ROADS=[
 {n:'Main Street',w:46,t:1,p:[[-1900,330],[-1500,300],[-1080,262],[-780,233],[-600,230],[880,230]]},
 {n:'Hospital Drive',w:40,t:1,p:[[-1312,283],[-1318,150],[-1318,-60],[-1292,-180],[-1200,-240],[-1100,-232],[-880,-203],[-700,-200],[880,-200]]},
 {n:'Center Street',w:34,t:0,p:[[-185,1900],[-185,-200]]},
 {n:'School Street',w:32,t:0,p:[[-405,230],[-405,-200]]},
 {n:'Mill Street',w:34,t:0,p:[[345,1900],[345,-200]]},
 {n:'Juniper Street',w:28,t:0,p:[[-405,385],[345,385]]},
 {n:'Cottonwood Lane',w:28,t:0,p:[[-1900,548],[345,548]]},
 {n:'Farm road',w:16,t:3,p:[[362,548],[640,548],[836,520]]},{n:'Farm road',w:14,t:3,p:[[-1010,-208],[-1022,-60],[-1010,80],[-1000,240]]},
 {n:'Highway 608',w:92,t:2,p:[[880,1900],[880,-440],...HWY.slice(1).map(p=>[p[1],p[0]])]},
 {n:'Mine Gate Road',w:24,t:3,p:GATE.map(p=>[p[0],p[1]])}];
/** The path: house, trade school, school, hospital, data center, mine. It only ever runs on real streets. */
const PATH=[[-332,548],[-185,548],[-185,230],[-405,230],[-405,-208],[-590,-208],[-590,-191],[-396,-191],[440,-200],[880,-200],[880,-440],[909,-600],...GATE.map(p=>[p[0],p[1]])];
/** The arm of the path that ends at the trade school's front door. The way to the next place goes on from the crossing. */
const ARM=[[-185,230],[11,230],[11,165]];
const STOPS=[['house',-332,548],['trade',-185,230],['school',-405,60],['hospital',-590,-200],['data',440,-200],['mine',215,-912]];

/* Street names: text, middle x and z, reading direction, tallest letter in feet, rank. They lie on the ground like paint on a map. */
C.names=[['Main Street',470,230,1,0,44,3],['Main Street',-930,250,1,-.09,46,1],['Hospital Drive',20,-200,1,0,40,3],['Center Street',-185,-95,0,-1,34,2],['Mill Street',345,40,0,-1,34,2],['School Street',-405,40,0,-1,30,1],['Cottonwood Lane',70,548,1,0,32,2],['Juniper Street',40,385,1,0,30,1],['Highway 608',880,440,0,-1,64,2],['Highway 608',880,-20,0,-1,64,1],['Mine Gate Road',650,-600,1,0,34,1],['Frost Creek',-545,520,.70,-.71,30,1,'water']];

const BRIDGE=[[-346,230,46],[-346,-200,40],[-408,385,28],[-568,548,28]];
function* streets(p){
 const f=(a,b,c,d,y,col,s=0,o={})=>p.flat(a,b,c,d,y,up(col),K.lot,{seed:s,...o});
 // Blocks, tinted by what they are for, the way an atlas does it.
 f(-168,-180,328,207,.03,'#3a4446');f(-389,-180,-202,207,.03,'#303d35');f(-792,-180,-421,207,.03,'#323f37');f(362,-180,834,207,.03,'#3a4044');f(-790,-440,-366,-220,.03,'#36444a');f(272,-440,834,-220,.03,'#343b3f');
 f(-389,253,-202,371,.03,'#343d36');f(-168,253,328,371,.03,'#393f3f');f(-389,399,-202,534,.03,'#343d36');f(-168,399,328,534,.03,'#343d36');f(-470,562,-202,700,.03,'#323b33');f(-168,562,328,700,.03,'#323b33');
 const S=ROADS.map(r=>({...r,q:along(r.p,r.t===3?11:30,r.t===2?3:r.t===1&&r.p.length>2?2:0)}));C.streets=S;C.creek=creek;
 // The creek first: wet grass, a stony bed, a narrow line of water in it. Streets cross it on bridges.
 yield;const cw=w=>t=>w*mix(.2,1,smooth(0,.10,t));const wet=creek.filter(q=>q[1]>-505);p.band(wet,cw(30),.045,'#33442f',K.lot,{seed:0});p.band(wet,cw(14),.085,'#5d5a50',K.lot,{seed:2});p.band(wet,cw(5.5),.16,'#1f3c49',K.water);
 yield;for(const r of S)if(r.t<2)p.band(r.q,r.w/2+8,.06,'#50585b',K.lot,{seed:3});
 for(const r of S){yield;p.band(r.q,r.w/2+(r.t===3?1.6:1.1),r.t===3?.55:.10+r.t*.006,r.t===3?'#6a5b48':r.t===2?'#83817a':'#737c80',K.paint);}
 for(const r of [...S].sort((a,b)=>a.t===3?-1:a.t-b.t)){yield;p.band(r.q,r.w/2,r.t===3?.7:.18+r.t*.03,r.t===3?(r.n==='Mine Gate Road'?'#94826a':'#6d6050'):'#2f353a',r.t===3?K.lot:K.road,{seed:r.t===3?0:r.t});}
 // The mine's gate road is dirt: two darker wheel tracks, a ridge of dirt on the side where it falls away, and a lamp at three of its bends. No paint.
 yield;{const G=S.find(r=>r.n==='Mine Gate Road').q,off=(i,d)=>{const a=G[Math.max(0,i-1)],b=G[Math.min(G.length-1,i+1)],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1;return[G[i][0]-(b[1]-a[1])/l*d,G[i][1]+(b[0]-a[0])/l*d]};for(const d of [-6.4,-2.6,2.6,6.4])p.band(G.map((q,i)=>off(i,d)),1,.85,'#7c6b55',K.lot,{seed:0});
  let last=null;for(let i=0;i<G.length;i++){const l=off(i,26),r=off(i,-26),d=high(...l)<high(...r)?12.6:-12.6,q=off(i,d),y=high(...q),now=[q[0],y+1.1,q[1],d];if(last&&last[3]===d)p.bar(last.slice(0,3),now.slice(0,3),2.7,'#83735c');last=now}
  for(const [x,z] of [[434,-630],[710,-722],[394,-821]])p.lamp(x,z,0,{h:20,arm:0,k:.5,r:46,y:high(x,z)})}
 yield;for(const [x,z,w] of BRIDGE){p.box(x,.1,z,66,.35,w,'#2f353a',{wall:0,top:K.road,seed:0});for(const s of [-1,1])p.box(x,0,z+s*(w/2+1),66,3.4,1.1,'#8d9694',{wall:0})}
 // Zebra crossings where people walk.
 yield;for(const [x,z,w,d] of [[-185,230,34,46],[-405,230,32,46],[345,230,34,46],[-185,-200,34,40],[345,-200,34,40]])for(const s of [-1,1]){for(let i=0;i<7;i++){const q=(i-3)*(w/7.6);p.flat(x+q-.9,z+s*(d/2+4)-3.6,x+q+.9,z+s*(d/2+4)+3.6,.27,'#a3abad',K.paint)}for(let i=0;i<8;i++){const q=(i-3.5)*(d/8.8);p.flat(x+s*(w/2+4)-3.6,z+q-.9,x+s*(w/2+4)+3.6,z+q+.9,.27,'#a3abad',K.paint)}}}

/* ---------- what lies around a town like this: hay fields, wet grass along the water, and the railroad beside the highway ---------- */
function edges(p){
 const f=(a,b,c,d,col,s)=>p.flat(a,b,c,d,.045,up(col,1.3),K.lot,{seed:s});
 f(380,262,590,528,'#3d4c2d',1);f(606,262,828,500,'#4d4130',5);f(380,570,640,760,'#57492f',5);p.poly([[656,562],[828,538],[828,760],[656,760]],.045,up('#3a4a2c',1.3),K.lot,{seed:1});
 f(-1230,-190,-1040,60,'#4d4130',5);f(-1230,80,-1040,222,'#3d4c2d',1);f(-990,-160,-812,-20,'#3b4a2d',1);f(-990,0,-812,196,'#57492f',5);f(-1230,-420,-1010,-262,'#3d4c2d',1);
 // Round bales left on the stubble.
 for(const [x,z] of [[420,604],[476,640],[540,600],[590,664],[446,700],[520,716],[-966,40],[-900,84],[-850,30],[-930,140],[-862,152]])p.at(x,z,x%3,()=>{const n=9,r=2.7,w=2.4;for(let j=0;j<n;j++){const a=j/n*2*PI,b=(j+1)/n*2*PI;p.quad([Math.cos(a)*r,r+Math.sin(a)*r,w],[Math.cos(a)*r,r+Math.sin(a)*r,-w],[Math.cos(b)*r,r+Math.sin(b)*r,-w],[Math.cos(b)*r,r+Math.sin(b)*r,w],[Math.cos(a),Math.sin(a),0],'#a08a54',0);for(const s of [1,-1])p.tri([0,r,w*s],[Math.cos(a)*r,r+Math.sin(a)*r,w*s],[Math.cos(b)*r,r+Math.sin(b)*r,w*s],[0,0,s],'#8a7748',0)}p.shadeBox(0,0,5,5,4)});
 // The railroad: ballast, ties, two rails. A train climbs 1 or 2 ft in 100 at most, so it does not take the highway's gap. It bends away to the east and stays in the valley.
 const R=along(RAIL,40,2);p.band(R,10,.5,'#55524c',K.lot,{seed:2});p.band(R,4.6,.9,'#3b322a',K.lot,{seed:0});for(const s of [-2.35,2.35])p.band(R.map(q=>[q[0]+s,q[1]]),.32,1.5,'#8d959a',K.seam);
 // The pole line comes close to the highway where the hills begin and goes through the gap with it, until the hill hides both.
 const at=z=>hwyX(z)+mix(154,70,smooth(-240,-1150,z));for(let z=1500;z>-1750;z-=150){const x=at(z),y=Math.max(0,high(x,z)),x2=at(z+150),y2=Math.max(0,high(x2,z+150));p.bar([x,Math.min(y,drawn(x,z)[0])-1,z],[x,y+30,z],.8,'#5d4f41');p.bar([x-4,y+28,z],[x+4,y+28,z],.45,'#5d4f41');if(z<1500)for(const q of [-3.4,3.4])p.wire([x2+q,y2+28.6,z+150],[x+q,y+28.6,z],4,6)}}

/* ---------- the ground as one mesh ---------- */
/* The corners of its triangles: close together at the town and the mine, far apart at the horizon. */
let NET=null;const grid=()=>{if(NET)return NET;const line=(a,b,steps,must=[])=>{const o=[];let v=a;while(v<b){o.push(v);let s=1e9;for(const [f,t,q] of steps)if(v>=f&&v<t)s=Math.min(s,q);v+=s}o.push(b);for(const m of must)if(!o.includes(m))o.push(m);return o.sort((p,q)=>p-q)};
 const xs=line(-5200,6200,[[-9999,9999,150],[-1900,2300,50],[-1100,1150,25],[-600,740,14]]),zs=line(-6000,2300,[[-9999,9999,160],[-3000,-400,52],[-1900,-440,26],[-1130,-560,13],[-440,2400,80]],[-442,CUT.z]);return NET={xs,zs,nx:xs.length,nz:zs.length,y:new Float32Array(xs.length*zs.length).fill(NaN)}};
const corner=(k,j)=>{const g=grid(),i=j*g.nx+k;if(isNaN(g.y[i])){const y=high(g.xs[k],g.zs[j]);g.y[i]=y-1.3*(1-smooth(0,9,y))}return g.y[i]};   // a little under the lots, so it never shows through them
/** The ground as you see it: [height, rise per foot]. Between two corners a triangle can lie many feet off the exact height, so whatever stands on a slope stands on this. */
function drawn(x,z){const {xs,zs}=grid(),cell=(l,v)=>{let a=0,b=l.length-2;while(a<b){const m=(a+b+1)>>1;if(l[m]<=v)a=m;else b=m-1}return a},k=cell(xs,x),j=cell(zs,z),dx=xs[k+1]-xs[k],dz=zs[j+1]-zs[j],f=(x-xs[k])/dx,g=(z-zs[j])/dz,b=corner(k+1,j),c=corner(k,j+1);
 if(f+g<1){const a=corner(k,j);return[a+(b-a)*f+(c-a)*g,Math.hypot((b-a)/dx,(c-a)/dz)]}const d=corner(k+1,j+1);return[d+(c-d)*(1-f)+(b-d)*(1-g),Math.hypot((d-c)/dx,(d-b)/dz)]}
function* mesh(uniforms,wrap){
 const {xs,zs,nx,nz}=grid(),n=nx*nz,pos=new Float32Array(n*3),nor=new Float32Array(n*3),aH=new Float32Array(n*3),idx=[];
 for(let j=0,i=0;j<nz;j++){if(j%9===8)yield;for(let k=0;k<nx;k++,i++){pos[i*3]=xs[k];pos[i*3+1]=corner(k,j);pos[i*3+2]=zs[j]}}
 // A coarse copy to look along: does this point still see the sun?
 const G=150,gx=-3000,gz=-4600,gw=6400,gd=5400,H=new Float32Array(G*G);for(let j=0;j<G;j++)for(let i=0;i<G;i++)H[j*G+i]=opened(gx+gw*i/(G-1),gz+gd*j/(G-1));
 const at=(x,z)=>{const a=clamp((x-gx)/gw,0,.9999)*(G-1),b=clamp((z-gz)/gd,0,.9999)*(G-1),i=a|0,j=b|0,f=a-i,g=b-j;return(H[j*G+i]*(1-f)+H[j*G+i+1]*f)*(1-g)+(H[j*G+G+i]*(1-f)+H[j*G+G+i+1]*f)*g},shut=(x,z,y)=>{if(z>-300)return 1;let m=0;for(let i=0;i<6;i++)m+=Math.max(0,at(x+Math.cos(i*1.047)*84,z+Math.sin(i*1.047)*84)-y);return clamp(1.04-m/6/150,.34,1)},s0=uniforms.uSun.value,l0=Math.hypot(s0.x,s0.z),sx=s0.x/l0,sz=s0.z/l0,rise=s0.y/l0*.62,U0=uniforms.uLine.value;
 for(let j=0,i=0;j<nz;j++){if(j%9===8)yield;for(let k=0;k<nx;k++,i++){const x=xs[k],z=zs[j],y=pos[i*3+1],l=Math.max(0,k-1),r=Math.min(nx-1,k+1),u=Math.max(0,j-1),d=Math.min(nz-1,j+1),a=(pos[(j*nx+l)*3+1]-pos[(j*nx+r)*3+1])/(xs[r]-xs[l]),b=(pos[(u*nx+k)*3+1]-pos[(d*nx+k)*3+1])/(zs[d]-zs[u]),q=1/Math.hypot(a,1,b);nor[i*3]=a*q;nor[i*3+1]=q;nor[i*3+2]=b*q;
  let s=smooth(U0-24,U0+70,y-(x*sx+z*sz)*.055);for(let t=60;s>.01&&t<2200;t*=1.16)s=Math.min(s,smooth(-16,26,y+8+t*rise-at(x+sx*t,z+sz*t)));
  aH[i*3]=y+12*fbm(x/520+7,z/520,3)+Math.max(0,-z)*.008+2;aH[i*3+1]=s;aH[i*3+2]=shut(x,z,y);if(j<nz-1&&k<nx-1)idx.push(i,i+nx,i+1,i+1,i+nx,i+nx+1)}}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('normal',new T.BufferAttribute(nor,3));g.setAttribute('aH',new T.BufferAttribute(aH,3));g.setIndex(new T.BufferAttribute(new Uint32Array(idx),1));
 const m=new T.Mesh(g,new T.ShaderMaterial({uniforms,vertexShader:C.gl.LANDV,fragmentShader:wrap(C.gl.LAND)}));m.frustumCulled=false;m.name='land';return m}

Object.assign(C.parts,{ridge,high,drawn,natural:raw,RAIL,CUT,GATE,TANK,DUMP,ROADS,PATH,ARM,STOPS,hwyX,hwyY});C.land={mesh,streets,edges};
})();
