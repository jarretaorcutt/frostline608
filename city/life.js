/* Frostline 608, the town. File 4 of the city: what lives and moves. Trees, brush, the water tank, traffic, the lights of the next town.

   City.life.wild(pen)          the water tank, the lamps on the highway, and where every tree and bush grows (into pen.book)
   City.life.trees(book,mat)    all trees as four instanced meshes
   City.life.riders(world,mat,U)  everything that drives, on the highway and in town, with its lights; gives back a function of time
   City.life.far(list)          the lights of the next town, added to a list of lamps

   Rules: cottonwoods only along the creek. Short round juniper and pinyon on the slopes. No trees by the helipad or under the wires.
   The wind comes from the south-west, so everything that blows leans to the north-east. */
(function(){
'use strict';
const C=window.City,{T,PI,V,mix,clamp,smooth,rng,fbm,high,natural,K,WI,Pen,along,CUT,rgb}=C.parts,{WARM,LED}=C.tone,HP=PI/2;
function* wild(p){
 const tx=330,tz=-628,ty=high(tx,tz);p.at(tx,tz,0,()=>{const R=35,H=27;p.disc(0,.6,0,46,'#5a5145',K.lot,{seg:36,seed:2});p.cyl(0,1,0,R,H,'#c3cbca',{seg:44,cap:false});for(const y of [9.6,18.4])p.cyl(0,y,0,R+.16,.5,'#a3adae',{seg:44,cap:false});p.cyl(0,1+H,0,R+.7,.9,'#a3adae',{seg:44,cap:false});p.cyl(0,1.9+H,0,R+.7,4.6,'#aeb7b6',{seg:44,r2:1.6});p.box(0,H+6,0,3,1.6,3,'#8d989c');
  for(const q of [-.8,.8])p.bar([R+.8,1,q],[R+.8,H+3,q],.24,'#8d989c');for(let i=0;i<18;i++)p.bar([R+.8,2+i*1.5,-.8],[R+.8,2+i*1.5,.8],.16,'#8d989c');p.pipe([[-8,2.4,R-1],[-8,2.4,R+8],[-8,-6,R+14]],1.3,'#8d989c');
  // The site's snowflake, painted on the side that faces the town.
  const f0=PI*.86,F=(a,y)=>{const t=f0+a/R;return[Math.sin(t)*-(R+.3),15+y,-Math.cos(t)*(R+.3)]};for(let i=0;i<6;i++){const g=i/6*2*PI+PI/6,d=(r,o)=>F(Math.cos(g+o)*r,Math.sin(g+o)*r);p.bar(F(0,0),d(10.4,0),1.15,'#2aa3bb');p.bar(d(6,0),d(9.2,.36),.95,'#2aa3bb');p.bar(d(6,0),d(9.2,-.36),.95,'#2aa3bb')}},ty);p.book.dark.push({x:tx,z:tz,w:74,d:74,r:0,soft:22,k:.6});p.glowAt(tx-14,tz+40,46,LED,.5);
 yield;// The lamps along the highway. What drives there is further down, in riders().
 for(let z=-380;z<700;z+=150)p.lamp(z%300?934:826,z,z%300?-HP:HP,{h:34,arm:12,k:.75,r:84});
 for(const x of [420,520,620,720,800,-60,60,160,260])p.lamp(x,-176,PI,{k:.8});for(const x of [-900,-1010,-1120])p.lamp(x,mix(228,276,(-x-780)/400),0,{k:.7});for(const x of [-760,-890,-1010])p.lamp(x,-180-(x<-880?(-x-880)*.13:0),PI,{k:.6});
 const r=rng(71),
 // Is this spot more than m feet away from a line? Asked a few hundred thousand times, so each line is kept as plain numbers and most of it is ruled out by a look at its ends.
 flat=new Map(),far=(x,z,l,m)=>{let q=flat.get(l);if(!q){q=new Float64Array(l.length*2);l.forEach((p,i)=>{q[i*2]=p[0];q[i*2+1]=p[1]});flat.set(l,q)}for(let i=2;i<q.length;i+=2){const ax=q[i-2],az=q[i-1],bx=q[i],bz=q[i+1];if(x<ax-m&&x<bx-m||x>ax+m&&x>bx+m||z<az-m&&z<bz-m||z>az+m&&z>bz+m)continue;const dx=bx-ax,dz=bz-az,t=clamp(((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz),0,1);if(Math.hypot(x-ax-dx*t,z-az-dz*t)<m)return false}return true},gate=C.streets.find(s=>s.n==='Mine Gate Road').q,hw=C.streets.find(s=>s.t===2).q,paved=C.streets.filter(s=>s.t<2);
 /* Places where something stands or a crew keeps the ground clear: the poles, the substation, the mine yard. */
 const POLES=[[671,-302],[670,-404],[656,-380],[612,-478],[520,-512],[440,-545],[404,-620],[386,-742],[318,-862],[218,-990],[115,-1003],[20,-1003],[-45,-1003],...[728,614,500,362,190,40,-110].map(x=>[x,-240])],clear=(x,z)=>!(x>676&&x<830&&z>-404&&z<-264)&&POLES.every(([a,b])=>Math.hypot(x-a,z-b)>15);
 const ok=(x,z,m=16)=>!(x>-412&&x<352&&z<-816&&z>-1096)&&!(Math.hypot(x-tx,z-tz)<62)&&Math.hypot(x+920,z+400)>150&&clear(x,z)&&far(x,z,gate,m+10)&&far(x,z,hw,m+44)&&far(x,z,C.creek,18)&&Math.abs(high(x,z)-natural(x,z))<9;
 for(let i=0,n=0;i<6400&&n<1000;i++){if(i%200===199)yield;const x=-1700+r()*3300,z=-455-r()*1700,h=high(x,z);if(h<10||!ok(x,z))continue;const d=fbm(x/170+4,z/170,3)*.9+smooth(60,420,h)*.3;if(r()>smooth(.44,.78,d))continue;p.tree(x,z,.8+r()*1.0,'pine',1);n++}
 yield;const cr=C.creek;for(let i=0;i<cr.length;i++){const [x,z]=cr[i];if(Math.abs(z-230)<48||Math.abs(z+200)<44||Math.abs(z-385)<24||Math.abs(z-548)<26||Math.hypot(x+920,z+400)<260||z<-1100)continue;const up=z<-500;for(const s of [-1,1])if(r()<(up?.20:.42)){const a=cr[Math.max(0,i-1)],b=cr[Math.min(cr.length-1,i+1)],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,o=(up?12+r()*52:18+r()*12)*s,X=x-(b[1]-a[1])/l*o,Z=z+(b[0]-a[0])/l*o;if(X>-388&&X<-322&&Z>-180&&Z<205&&s<0&&X<-378)continue;const S=.75+r()*.6;if(X>-450&&X<-358&&Z>-438&&Z<-290)continue;p.tree(X,Z,S,'cotton',1)}}
 for(let i=0,n=0;i<6400&&n<900;i++){if(i%200===199)yield;const x=-1700+r()*3200,z=-640+r()*1500,town=(x>-1240&&x<834&&z>-450&&z<770)&&!(x>-280&&x<260&&z<-226)&&!(x<-440&&x>-560&&z>262&&z<380);if(town||!ok(x,z,6)||(x>990&&x<1040)||!paved.every(s=>far(x,z,s.p,s.w/2+9)))continue;const s=.7+r()*1.1;if(far(x,z,C.parts.RAIL,18))p.tree(x,z,s,'sage',1);n++}
 yield;for(const [x,z,s] of [[-470,300,1],[-520,330,1.1],[-600,300,.9],[-690,340,1],[-660,420,1.1],[-760,300,.9],[-740,470,1],[-600,470,.95],[-500,390,1],[-540,620,1.1],[-470,640,1],[-20,-300,.9],[30,-330,1],[90,-290,.8],[-120,-330,1],[-230,-280,1],[-60,-420,1.05],[120,-400,.95]])if(clear(x,z))p.tree(x,z,s,'yard',1)}
function blob(p,x,y,z,r,sy,c,detail,seed){const g=new T.IcosahedronGeometry(1,detail),q=g.attributes.position,rr=rng(seed),o=rr()*9;const at=[];for(let i=0;i<q.count;i++){const a=q.getX(i),b=q.getY(i),e=q.getZ(i),k=1+.20*Math.sin(a*5+o)*Math.sin(b*6-o)+.12*Math.sin(e*9+a*4);at.push([a*k,b*k,e*k])}for(let i=0;i<q.count;i+=3){const A=at[i],B=at[i+1],D=at[i+2];const id=[A,B,D].map(v=>p.v(x+v[0]*r,y+v[1]*r*sy,z+v[2]*r,v[0],v[1],v[2],c,1,0,0,0,0,K.leaf,0,0));p.i.push(...id)}}
function trees(book,mat){
 const G=new T.Group(),make=(list,draw,tint)=>{if(!list.length)return;const p=new Pen();draw(p);const g=p.mesh(mat).geometry,m=new T.InstancedMesh(g,mat,list.length),o=new T.Object3D(),r=rng(5),c=new T.Color();list.forEach(([x,y,z,s],i)=>{o.position.set(x,y-.3,z);o.rotation.set(0,r()*6.3,0);o.scale.set(s*(.9+r()*.25),s*(.85+r()*.4),s*(.9+r()*.25));o.updateMatrix();m.setMatrixAt(i,o.matrix);const k=tint(r);m.setColorAt(i,c.setRGB(...k))});m.layers.enable(1);m.frustumCulled=false;G.add(m)};
 make(book.cotton,p=>{p.cyl(0,0,0,.9,9,'#34373a',{seg:6,r2:.5,cap:false});blob(p,0,17.4,0,8.6,1.08,[86,98,58],2,3);blob(p,4.6,12.6,3.2,6,.9,[78,92,54],1,7);blob(p,-5,13.4,-2.4,5.8,.92,[92,102,60],1,9);blob(p,1.4,12.8,-5,5.2,.9,[80,94,54],1,31)},r=>{const w=r();return w>.72?[1.35,1.08,.62]:[.9+r()*.25,.92+r()*.2,.85]});
 make(book.yard,p=>{p.cyl(0,0,0,.8,8,'#34373a',{seg:6,r2:.45,cap:false});blob(p,0,13.6,0,7.6,1.02,[66,84,56],2,13);blob(p,-4,11.4,2.4,5,.9,[68,86,56],1,19);blob(p,3.2,11,-2.6,5.2,.9,[62,80,52],1,17)},r=>{const w=r();return w>.86?[1.36,1.0,.66]:[.82+r()*.3,.88+r()*.24,.84]});
 // Juniper and pinyon: short, round, dark.
 make(book.pine,p=>blob(p,0,5.2,0,6.2,.98,[62,78,58],1,21),r=>[.72+r()*.4,.8+r()*.32,.78+r()*.24]);
 make(book.sage,p=>blob(p,0,1.5,0,3.1,.62,[92,98,84],0,4),r=>[.7+r()*.5,.72+r()*.45,.7+r()*.4]);return G}
/** The next town, a long way down the valley: a few streets of lights and nothing to tap. They lie in rows on the valley floor with a soft glow over them. The mist hides the ground there, and loose dots looked like fireflies. */
function far(list){const r=rng(9),X=2650,Z=-1325,put=(u,v,h,s,k,c)=>{const x=X+u*.98-v*.2,z=Z+u*.2+v*.98;list.push([x,Math.max(0,C.parts.drawn(x,z)[0])+h,z,s,...c.map(q=>q*k)])};
 for(let row=-2;row<=2;row++){const L=205-Math.abs(row)*34;for(let u=-L;u<=L;u+=23)if(r()>.16+.5*Math.abs(u)/L)put(u+(r()-.5)*7,row*44+(r()-.5)*5,9,row?2.5:3.5,.55+r()*.6,r()<.8?WARM:[.86,.92,1])}
 for(let u=-160;u<=160;u+=32)put(u,0,4,130-Math.abs(u)*.3,.0085,[1,.62,.30])}
/** What drives. On the highway each lane has one speed and its cars keep their distance, so nobody ever drives through anybody, and every pair of lights sits on a car. North on the east side, south on the west side, trucks in the outer lanes.
    In town the service van and three cars go around one loop, a quarter of it apart. They keep right. A loop ends where it starts, a lane ends where the hills hide it. */
function riders(world,mat,U={}){const L=window.CityLight,{hwyY}=C.parts,all=[],kinds={},
 BODY={van:{f:10.5,b:10.3,w:2.65,h:3.36,r:4.3,s:3.45},car:{f:7.7,b:7.8,w:2.27,h:2.29,r:2.85,s:3.1},suv:{f:7.9,b:8,w:2.4,h:2.78,r:3.3,s:3.2},pickup:{f:8.35,b:8.65,w:2.5,h:3.04,r:3.25,s:3.25},truck:{f:34.6,b:33.3,w:3,h:4.05,r:4.05,s:4.2}},
 add=(kind,c,at)=>{const n=kind+c;(kinds[n]=kinds[n]||{kind,c,list:[]}).list.push(all.length);all.push({kind,at,b:BODY[kind]})},
 // A route as evenly spaced points: at(d) gives the place d feet along it, ahead(d) also where the nose points. Front and back are looked up apart, so a car turns with the bend.
 route=(q,round)=>{const D=[0];for(let i=1;i<q.length;i++)D.push(D[i-1]+Math.hypot(q[i][0]-q[i-1][0],q[i][1]-q[i-1][1]));const len=D[D.length-1],n=Math.round(len/4),P=[];let i=1;for(let k=0;k<=n;k++){const d=len*k/n;while(i<D.length-1&&D[i]<d)i++;const f=(d-D[i-1])/(D[i]-D[i-1]||1);P.push([mix(q[i-1][0],q[i][0],f),mix(q[i-1][1],q[i][1],f)])}
  const at=d=>{let u=d/len;u=(round?(u%1+1)%1:clamp(u,0,1))*n;const j=Math.min(n-1,u|0),f=u-j;return[mix(P[j][0],P[j+1][0],f),mix(P[j][1],P[j+1][1],f)]};return{len,at,ahead(d,r=6){const a=at(d-r),b=at(d+r),l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,m=at(d);return[...m,(b[0]-a[0])/l,(b[1]-a[1])/l]}}};
 // The loop. Smoothing cuts a corner by a quarter of the whole street, so every corner gets two points of its own, 36 ft away. Without them the van drives through yards and houses.
 const tight=p=>p.flatMap((c,i)=>{const at=o=>{const k=Math.min(.5,36/Math.hypot(o[0]-c[0],o[1]-c[1]));return[mix(c[0],o[0],k),mix(c[1],o[1],k)]};return i&&i<p.length-1?[at(p[i-1]),c,at(p[i+1])]:[c]}),
 loop=route(along(tight([[-176,330],[-176,239],[354,239],[354,-209],[-412,-209],[-412,239],[-194,239],[-194,555],[354,555],[354,378],[-176,378],[-176,330]]),8,4),1);
 [['van',''],['car','#c9cdcc'],['pickup','#2f4a5f'],['suv','#8a3b34']].forEach(([k,c],i)=>add(k,c,t=>{const [x,z,u,w]=loop.ahead(150+loop.len*i/4+t*30);return[x,.22,z,u,w,0]}));
 // The highway. The numbers say where on the road (z) a car is in a still picture. Each lane: feet right of the middle, feet in a second, its cars.
 const mid=route(C.streets.find(s=>s.t===2).q.filter(p=>p[1]>-2300&&p[1]<1500)),still=3.2,S='#c9cdcc',G='#7f8a90',B='#2f4a5f',R='#8a3b34',
 lane=(dir,off,v,list)=>{for(const [z,c,k=c===B?'pickup':c===G?'suv':'car'] of list){const d0=(1500-z)*dir;add(k,c,t=>{const L0=mid.len,s=(((d0+(t-still)*v)%L0)+L0)%L0,d=dir>0?s:L0-s,[x,Z,ux,uz]=mid.ahead(d,20),X=x-uz*off*dir,W=Z+ux*off*dir,up=-.05*clamp((-430-W)/24,0,1),h=hwyY(W);return[X,.24+h+Math.min(1.3,h*.02),W,ux*dir,uz*dir,up*uz*dir]})}};
 lane(1,18.6,66,[[205,S],[-52,R],[-470,G],[640,B],[1080,S],[-900,S],[-1420,R],[-1900,G]]);
 lane(1,35.6,56,[[-215,'#3f5f74','truck'],[395,G],[60,B],[860,R],[-640,S],[1290,G],[-1180,'#7d2f2a','truck'],[-1750,S]]);
 lane(-1,18.6,66,[[-28,S],[-350,R],[330,G],[700,S],[-820,B],[1200,R],[-1330,S],[-1980,G]]);
 lane(-1,35.6,56,[[92,'#7d2f2a','truck'],[-170,G],[-560,B],[540,R],[960,S],[-1060,S],[-1600,'#3f5f74','truck']]);
 const o=new T.Object3D(),lamps=L.traffic(all.length,U),fans=L.beams(all.length,U),M=Object.values(kinds).map(({kind,c,list})=>{const p=new Pen();p.id=0;p.book=C.book();p.net=new Pen();const b=BODY[kind];p.flat(-b.b-.3,-b.s,b.f+.3,b.s,.1,'#0b0e13',0);kind==='van'?p.van(0,0,0,1):p[kind](0,0,0,c,1);const m=new T.InstancedMesh(p.mesh(mat).geometry,mat,list.length);m.frustumCulled=false;m.instanceMatrix.setUsage(T.DynamicDrawUsage);m.name='driving '+kind;world.add(m);list.forEach((j,i)=>{all[j].m=m;all[j].i=i});return m});world.add(lamps.mesh,fans.mesh);
 const tick=t=>{all.forEach((v,i)=>{const [x,y,z,ux,uz,up]=v.at(t),a=Math.atan2(-uz,ux),b=v.b;Object.assign(v,{x,z,a});o.position.set(x,y,z);o.rotation.set(0,a,Math.atan(up),'YZX');o.updateMatrix();v.m.setMatrixAt(v.i,o.matrix);lamps.set(i,x,y,z,a,up,b);fans.set(i,x+ux*(b.f-7),y+up*(b.f-7),z+uz*(b.f-7),a,1,Math.atan(up))});for(const m of M)m.instanceMatrix.needsUpdate=true};tick.all=all;return tick}
C.life={wild,trees,far,riders};
})();
