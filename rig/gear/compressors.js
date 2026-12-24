/* Rig gear: compressors cut open, so you can watch vapor get squeezed. Measured in inches, drawn about three and a half times life size.
   const s=Rig.Gear.scroll();  rig.add(s);  s.userData.attach(rig);
     A welded scroll compressor of about 3 tons with a window cut in the can. rig/squeeze.js holds the shapes: two involute wraps that touch and never cross.
     s.userData.set({suction,head,suctionT,discharge})  readings, for the colors.   s.userData.run(speed)  turns a second.   s.userData.go(turn)  by hand.
     s.userData.pocket(k)  a point in the middle of the pocket that started k turns ago, for a label.
   const r=Rig.Gear.recip();   rig.add(r);  r.userData.attach(rig);
     A bolted two-cylinder piston compressor cut down the middle: crankshaft, rods, pistons, valve plate and reed valves, with its motor in the same case.
     Same set, run and go. r.userData.wet(inches)  liquid lies on the first piston, and it will not squeeze. r.userData.snap()  the reed breaks. r.userData.mend()  puts it right. r.userData.at  what cylinder 1 is doing now.
   Cut faces are painted red, the way a shop paints a cutaway.
   Needs rig/squeeze.js and rig/flow.js first. */
(function(){
'use strict';
/** Object.assign would copy a getter's value once and freeze it, so hand the getters over whole. */
const give=(u,o)=>Object.defineProperties(u,Object.getOwnPropertyDescriptors(o));
const T=THREE,Rig=window.Rig,PI=Math.PI,TAU=PI*2,{form,V}=Rig,G=Rig.Gear||(Rig.Gear={}),P=Rig.prints||(Rig.prints={}),Q=Rig.squeeze,S=Q.scroll,SC=3.5/12,RAD=PI/180;
const CUT=['paint',{color:'#c42d22',rough:.55,coat:[.2,.5]}],BARE=['steel',{color:'#b4bdc4',rough:.42}],IRON=['castIron',{color:'#777d80'}],BLACK=['enamel',{color:'#14181c'}];
/** A pressed steel dome: flat on top, round at the shoulder. */
const dome=(r,y,h,n=16)=>Array.from({length:n+1},(_,i)=>{const f=i/n*PI/2;return[r*Math.pow(Math.sin(f),.82),y+h*Math.pow(Math.max(0,Math.cos(f)),.72)]});
Object.assign(Rig.PARTS=Rig.PARTS||{},{
 shell:['Compressor shell','Welded shut at the factory. The lower part is full of cool suction vapor, which also cools the motor.'],
 shellTop:['Top cap','Hot, high-pressure vapor collects under here before it leaves.'],
 separator:['Separator plate','Keeps the hot, high-pressure vapor above it apart from the cool suction vapor below.'],
 fixedPlate:['Top of the fixed scroll','Closes the pockets from above. The hole in the middle is the discharge port.'],
 fixedScroll:['Fixed scroll','Bolted down. It never moves.'],
 orbitScroll:['Orbiting scroll','Swings in a small circle without turning. That motion carries the pockets toward the middle.'],
 oldham:['Oldham ring','Its keys slide in slots. It lets the scroll swing around but not spin.'],
 crank:['Crankshaft','The motor turns it. The pin on top sits a little off center, and that is what makes the scroll orbit.'],
 bearingHousing:['Main bearing housing','Holds the top of the shaft and carries the orbiting scroll.'],
 stator:['Stator and windings','The still half of the motor. Copper windings make a magnetic field that turns.'],
 rotor:['Rotor','The half of the motor that turns. It is pressed onto the shaft.'],
 sump:['Oil sump','The shaft picks oil up from here and sends it to the bearings.'],
 suctionStub:['Suction connection','Cool, low-pressure vapor comes in here.'],dischargeStub:['Discharge connection','Hot, high-pressure vapor leaves here.'],
 lowerBearing:['Lower bearing','Holds the bottom of the shaft in line.']
});

/* ---------- shapes the kit does not have ---------- */
/** Points, normals and faces into a shape, with every face turned to look the way its normals do. */
function solid(pos,nor,idx){
 const g=new T.BufferGeometry(),a=V(),b=V(),c=V(),n=V();for(let i=0;i<idx.length;i+=3){a.fromArray(pos,idx[i]*3);b.fromArray(pos,idx[i+1]*3).sub(a);c.fromArray(pos,idx[i+2]*3).sub(a);n.fromArray(nor,idx[i]*3);if(b.cross(c).dot(n)<0){const t=idx[i+1];idx[i+1]=idx[i+2];idx[i+2]=t}}
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(pos.length/3*2),2));g.setIndex(idx);return g}
/** One scroll wrap standing on y=0. The scroll's own x and y lie flat: x stays x, y runs away from you. */
function wrap(tall,bevel=.022){
 const half=S.t/2,L=form.trace([[-half,0],[-half,tall,bevel],[half,tall,bevel],[half,0]],{steps:3}),R=L.filter(p=>p.x>=0),pos=[],nor=[],idx=[];
 const run=(rows,line)=>{const at=pos.length/3,m=line.length;for(const [c,d] of rows)for(const p of line){pos.push(c[0]+d[0]*p.x,p.y,-c[1]-d[1]*p.x);nor.push(d[0]*p.nx,p.ny,-d[1]*p.nx)}for(let i=0;i<rows.length-1;i++)for(let j=0;j<m-1;j++){const a=at+i*m+j,b=a+m;idx.push(a,b,a+1,b,b+1,a+1)}};
 const rows=[],n=170,side=f=>[Math.sin(f),-Math.cos(f)];for(let i=0;i<=n;i++){const f=S.start+(S.end-S.start)*Math.pow(i/n,.8);rows.push([S.mid(f),side(f)])}run(rows,L);
 for(const [f,e] of [[S.start,-1],[S.end,1]]){const c=S.mid(f),d=side(f),t=[Math.cos(f)*e,Math.sin(f)*e],end=[];for(let i=0;i<=10;i++){const u=i/10*PI;end.push([c,[d[0]*Math.cos(u)+t[0]*Math.sin(u),d[1]*Math.cos(u)+t[1]*Math.sin(u)]])}run(end,[{x:0,y:tall,nx:0,ny:1},...R])}
 return solid(pos,nor,idx)}
/** Part of a spun shape, with its two cut faces painted. `open` is the window in degrees, centered on `at` (0 faces you, 90 is right). */
function carve(k,mat,pts,open,o={}){const at=(o.at||0)*RAD,from=at+open/2*RAD,arc=TAU-open*RAD,q={from,arc,seg:o.seg||72,steps:o.steps};if(o.inside){k.lathe(mat,pts.slice(0,o.inside),0,0,0,q);k.lathe(BARE,[...pts.slice(o.inside),pts[0]],0,0,0,q)}else k.lathe(mat,[...pts,pts[0]],0,0,0,q);for(const f of [from,from+arc])k.add(form.section(pts,f),[o.cut?.[0]||CUT[0],{...(o.cut?.[1]||CUT[1]),side:T.DoubleSide}])}

/* ---------- gas you can see ----------
   The same number of specks stays in a pocket while the pocket shrinks, so you can see them crowd together. */
const specks=(n,r)=>{const m=new T.InstancedMesh(new T.IcosahedronGeometry(r,1),new T.MeshBasicMaterial({color:'#ffffff'}),n);m.userData={keep:true,flow:true,ghost:true,loose:true};m.raycast=()=>{};m.frustumCulled=false;m.instanceMatrix.setUsage(T.DynamicDrawUsage);m.setColorAt(0,new T.Color(1,1,1));return m};
const loose=m=>{m.userData={keep:true,flow:true,ghost:true,loose:true};m.raycast=()=>{};m.frustumCulled=false;return m};
G.specks=specks;
/** The color of vapor on its way from the suction side to the discharge side. Blue goes to red through violet, so no pocket ever looks like bare metal. how: 0 to 1. */
const MID=new T.Color('#8a55d8'),hue=(how,now,c)=>how<.5?Rig.heat(now.suctionT,c).lerp(MID,how*2):c.copy(MID).lerp(Rig.heat(now.discharge,new T.Color()),how*2-1);

/* ---------- the scroll compressor ---------- */
const R=3.29,W=.16,WIN=150,yF=11.75,yO=yF-S.tall;   // shell radius and wall, window, underside of the fixed scroll, floor of the orbiting one
G.scroll=(o={})=>{
 const refs={},g=Rig.gear((k,part)=>{
  // A low stand with a name plate
  k.box(['powder',{color:'#1d2429'}],10.4,1,10.4,0,.5,0,{r:.18});k.print(P.stand('SCROLL COMPRESSOR','Cut open. Shown about 3½ times life size.'),6.4,.62,0,.5,5.215);
  const feet=k.at(0,1,0);feet.add(form.plate(form.rect(8.4,8.4,1.3),.2,{bevel:.05,steps:5}),'enamel',0,.72,0,[PI/2,0,0]);for(const x of [-3.4,3.4])for(const z of [-3.4,3.4]){feet.cyl('rubber',.62,.7,x,.35,z);feet.add(form.bolt(.24),'steel',x,.82,z)}
  // Shell: a bowl that still holds its oil, then a can with a window in it
  const sh=part('shell');sh.group.userData.eye=[-2.6,7,-2];const low=3.6;
  sh.lathe(BLACK,[[R-W,low],[R,low],[R,2.9],[2.95,2.05,.7],[1.4,1.85,.5],[0,1.82]],0,0,0,{seg:72});sh.lathe(BARE,[[0,2],[1.3,2.02,.5],[2.8,2.2,.6],[R-W,3],[R-W,low]],0,0,0,{seg:72});sh.lathe(CUT,[[R-W,low+.012],[R,low+.012]],0,0,0,{seg:40,from:-WIN/2*RAD,arc:WIN*RAD});
  carve(sh,BLACK,[[R,12.95],[R,low],[R-W,low],[R-W,12.95]],WIN,{inside:2});sh.lathe(['steel',{rough:.6,color:'#4a5056'}],[[R+.02,12.72],[R+.17,12.62,.08],[R+.17,12.5,.08],[R+.02,12.42]],0,0,0,{seg:72,from:WIN/2*RAD,arc:TAU-WIN*RAD});
  const lab=new T.CylinderGeometry(R+.012,R+.012,2.5,30,1,true,WIN/2*RAD+.12,.98);sh.add(lab,P.scroll?.()||'paper',0,7.4,0);
  // Oil
  const oil=part('sump');oil.group.userData.eye=[0,2.6,2];oil.lathe(['glass',{color:'#b8740f',clear:.72,rough:.05}],[[0,3.02],[R-W-.02,3.02,.02],[R-W-.03,2.9],[2.7,2.32,.5],[0,2.12]],0,0,0,{seg:56});
  // Top cap and the plate that keeps the two pressures apart
  const top=part('shellTop');top.group.userData.eye=[-1,14.6,-1.6];const D1=dome(3.45,13.5,2.45),D2=dome(3.29,13.45,2.32).reverse();carve(top,BLACK,[...D1,[3.45,12.5],[3.3,12.5],...D2],WIN,{inside:D1.length+1});
  const sp=part('separator');sp.group.userData.eye=[-1.8,13.3,.2];carve(sp,BARE,[[.24,13.62],[.95,13.62,.06],[1.3,13.42,.2],[3.12,13.1,.2],[3.29,12.96],[3.29,12.8],[3.05,12.93,.2],[1.24,13.25,.2],[.9,13.44,.06],[.24,13.44]],WIN);
  // Fixed scroll. Its plate is a part of its own so it can turn to glass.
  const pl=part('fixedPlate');pl.group.userData.eye=[-1.4,12.1,.6];carve(pl,['steel',{color:'#46525d',metal:.6,rough:.5}],[[.2,13.32],[.86,13.32,.04],[.9,12.42,.08],[2.62,12.36,.05],[2.62,yF],[.2,yF]],WIN);pl.lathe('rubber',[[.62,13.42],[.84,13.42],[.84,13.3],[.62,13.3]],0,0,0,{seg:40,from:WIN/2*RAD,arc:TAU-WIN*RAD});
  for(const f of [100,150,210,260])pl.add(form.bolt(.13),'steel',2.32*Math.sin(f*RAD),12.36,2.32*Math.cos(f*RAD));
  const fx=part('fixedScroll');fx.group.userData.eye=[1.1,yF-.2,.6];const w=wrap(S.tall-.006);fx.add(w,['steel',{color:'#2e3841',metal:.5,rough:.5}],0,yF,0,[PI,0,0]).scale.z=-1;
  carve(fx,['steel',{color:'#46525d',metal:.6,rough:.5}],[[2.62,yF],[2.62,yO+.02],[2.05,yO+.02],[2.05,yF]],WIN);
  // Orbiting scroll: floor, wrap on top, bearing hub below
  const ob=part('orbitScroll');ob.group.userData.eye=[-.7,yO,1.4];refs.orbit=ob.group;const al=['aluminum',{color:'#8d99a3',metal:.55,rough:.45}];ob.lathe(al,[[0,yO],[2.0,yO,.03],[2.0,yO-.3,.03],[.72,yO-.32,.05],[.72,yO-1.15,.04],[.5,yO-1.15,.02],[.5,yO-.4],[0,yO-.4]],0,0,0,{seg:64});ob.add(w,al,0,yO,0,[0,PI,0]);
  // The ring that stops it from spinning
  const od=part('oldham');od.group.userData.eye=[0,yO-.4,2.2];refs.ring=od.group;const ry=yO-.42;od.lathe(['steel',{color:'#b98b3e',rough:.35}],[[2.02,ry+.09],[2.32,ry+.09,.02],[2.32,ry-.09,.02],[2.02,ry-.09],[2.02,ry+.09]],0,0,0,{seg:64});for(const s of [-1,1]){od.box(['steel',{color:'#b98b3e'}],.36,.3,.3,s*2.17,ry-.16,0,{r:.03});od.box(['steel',{color:'#b98b3e'}],.3,.34,.36,0,ry+.16,s*2.14,{r:.03})}
  // Main bearing housing
  const mb=part('bearingHousing');mb.group.userData.eye=[-2,9.4,.4];carve(mb,IRON,[[2.0,yO-.34],[3.12,yO-.34,.05],[3.12,9.35,.1],[2.6,9.1,.2],[1.25,8.75,.3],[1.1,8.15,.06],[.62,8.15],[.62,9.35],[.98,9.42,.04],[1.0,9.85],[1.98,9.85]],WIN);mb.lathe('brass',[[.61,9.34],[.61,8.17],[.5,8.17],[.5,9.34],[.61,9.34]],0,0,0,{seg:36,from:WIN/2*RAD,arc:TAU-WIN*RAD});
  // Shaft, crank pin and counterweights turn together
  const cr=part('crank');cr.group.userData.eye=[0,8,0];refs.crank=cr.group;cr.lathe(['steel',{color:'#c3cad0',rough:.2}],[[0,9.42],[.49,9.42,.02],[.49,7.9,.02],[.56,7.88],[.56,3.55,.04],[.44,3.5],[.44,2.42,.05],[.14,2.3],[.14,2.2],[0,2.2]],0,0,0,{seg:40});cr.cyl(['steel',{color:'#e4e9ed',rough:.14}],.4,1.15,S.orbit,9.84,0,{seg:32});
  const wt=form.plate([[-.55,-1.05,.1],[-1.55,-.95,.4],[-1.75,0,.6],[-1.55,.95,.4],[-.55,1.05,.1]],.46,{bevel:.04});cr.add(wt,IRON,0,7.76,0,[PI/2,0,0]);cr.box(IRON,.9,.44,1.2,-.5,7.76,0,{r:.06});
  // Motor
  const ys=4.35,ye=7,yc=(ys+ye)/2,h=ye-ys,ro=part('rotor');ro.group.userData.eye=[0,yc,1.4];refs.rotor=ro.group;ro.cyl(['steel',{color:'#737c84',rough:.45,fin:{axis:'y',pitch:62,open:.3,dark:.4}}],1.5,h,0,yc,0,{seg:56,bevel:.02});for(const s of [-1,1]){ro.lathe('aluminum',[[.6,.17],[1.46,.17,.04],[1.46,-.17,.04],[.6,-.17],[.6,.17]],0,yc+s*(h/2+.16),0,{seg:48});for(let i=0;i<10;i++){const f=i/10*TAU;ro.box('aluminum',.12,.24,.42,Math.sin(f)*1.18,yc+s*(h/2+.42),Math.cos(f)*1.18,{r:.03,s:1,rot:[0,f,0]})}}
  const st=part('stator');st.group.userData.eye=[-2.2,yc,1.4];const SW=104,lam=['steel',{color:'#98a2aa',rough:.42,fin:{axis:'y',pitch:62,open:.3,dark:.4}}],cu=['copper',{color:'#c8743f',rough:.3,grain:[30,.5,.2,.4]}];carve(st,lam,[[3.1,ye],[3.1,ys],[1.57,ys],[1.57,ye]],SW,{cut:['steel',{color:'#aab3ba',rough:.5}]});
  for(const s of [-1,1]){const y=s>0?ye:ys,q=s*.95;carve(st,cu,s>0?[[1.72,y+q,.25],[2.62,y+q,.3],[2.72,y],[1.62,y]]:[[1.62,y],[2.72,y],[2.62,y+q,.3],[1.72,y+q,.25]],SW,{cut:cu});const list=[],n=30;for(let i=0;i<n;i++){const f=(SW/2+5+(360-SW-10)*(i+.5)/n)*RAD;list.push([Math.sin(f)*2.17,y+q*.5,Math.cos(f)*2.17,0,f+PI/2,.42*(i%2?1:-1)])}st.many(cu,new T.TorusGeometry(.56,.075,6,16),list)}
  for(const f of [SW/2*RAD,-SW/2*RAD])for(const r of [1.92,2.34]){const b=st.box(cu,.34,h,.05,Math.sin(f)*r,yc,Math.cos(f)*r,{r:.01,s:1,rot:[0,f-PI/2,0]});b.castShadow=false}
  // Lower bearing on three arms
  const lb=part('lowerBearing');lb.group.userData.eye=[0,3.75,.8];lb.lathe(IRON,[[.46,3.95],[.82,3.95,.05],[.82,3.4,.05],[.46,3.4],[.46,3.95]],0,0,0,{seg:32});for(const f of [60,180,300])lb.box(IRON,.5,.26,2.4,Math.sin(f*RAD)*1.95,3.68,Math.cos(f*RAD)*1.95,{r:.05,rot:[0,f*RAD,0]});
  // Connections, and the wiring terminals at the back
  const su=part('suctionStub',-R,7.72,0);su.group.userData.eye=[-.8,0,0];su.cyl('steel',.62,.36,.02,0,0,{axis:'x'});su.sleeve('copper',.44,1.9,.06,-.8,0,0,{axis:'x'});
  const ds=part('dischargeStub',1.35,15.55,-1.1);ds.cyl('steel',.42,.3,0,.1,0);ds.sleeve('copper',.27,1.9,.05,0,.95,0);
  const tm=part('terminals',R*Math.sin(2.5),9.9,R*Math.cos(2.5),[0,2.5,0]);tm.box(['plastic',{color:'#1b1e21'}],2.2,2,1.1,0,0,.4,{r:.2});
  // Vapor: colored pockets, specks inside them, and specks on their way in and out
  const n=8*2*(N+1)+C+1,geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(new Float32Array(n*3),3).setUsage(T.DynamicDrawUsage));geo.setAttribute('color',new T.BufferAttribute(new Float32Array(n*3),3).setUsage(T.DynamicDrawUsage));
  const idx=[];for(let p=0;p<8;p++)for(let i=0;i<N;i++){const a=(p*(N+1)+i)*2;idx.push(a,a+1,a+2,a+1,a+3,a+2)}const c0=8*2*(N+1);for(let i=0;i<C;i++)idx.push(c0,c0+1+i,c0+1+(i+1)%C);geo.setIndex(idx);
  refs.gas=loose(new T.Mesh(geo,new T.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.86,side:T.DoubleSide,depthWrite:false})));refs.gas.renderOrder=4;k.group.add(refs.gas);
  refs.dots=specks(DOTS*8,.036);refs.way=specks(WAY*2,.05);k.group.add(refs.dots,refs.way);return refs},{scale:o.scale||SC});
 return drive(g,refs)};
const N=36,C=40,DOTS=40,WAY=90;
P.stand=(a,b)=>Rig.print(1300,126,(g,w,h)=>{g.fillStyle='#d9dee1';g.fillRect(0,0,w,h);g.fillStyle='#141a1e';g.textBaseline='middle';g.font='800 52px Inter,Arial,sans-serif';g.fillText(a,30,h/2+2);const x=60+g.measureText(a).width;g.font='500 36px Inter,Arial,sans-serif';g.fillText(b,x,h/2+3);g.textBaseline='alphabetic'},{roughness:.4,metalness:.3});

/** Everything that moves. Turn 0 is the moment the outer pockets are open widest. */
function drive(g,r){
 const now={suction:130,head:391,suctionT:55,discharge:170},u=g.userData,rnd=Rig.rng(11),pos=r.gas.geometry.attributes.position,col=r.gas.geometry.attributes.color,c=new T.Color(),M=new T.Matrix4(),white=new T.Color('#ffffff'),how=p=>Math.max(0,Math.min(1,(Math.log(p+14.7)-Math.log(now.suction+14.7))/(Math.log(now.head+14.7)-Math.log(now.suction+14.7)||1)));let turn=.3,speed=.32;
 const lp=p=>Math.log(p+14.7),temp=p=>now.suctionT+(now.discharge-now.suctionT)*Math.max(0,Math.min(1,(lp(p)-lp(now.suction))/(lp(now.head)-lp(now.suction)||1)));
 // Specks gather where the crescent is widest.
 const seeds=Array.from({length:DOTS},(_,i)=>{const f=(i+rnd())/DOTS;let s=f;for(let j=0;j<12;j++)s-=(s-Math.sin(TAU*s)/TAU-f)/Math.max(.25,1-Math.cos(TAU*s));return[Math.max(.02,Math.min(.98,s)),.16+.68*rnd(),.12+.76*rnd()]});
 const inWay=new T.CatmullRomCurve3([[-R-1.7,7.72,0],[-R-.4,7.72,0],[-2.92,7.9,.1],[-2.9,8.7,.5],[-2.86,9.7,.8],[-2.5,10.6,.9],[-2.0,11.2,.7],[-1.75,11.3,.3]].map(p=>V(...p))),outWay=new T.CatmullRomCurve3([[0,11.9,0],[0,12.6,0],[0,13.5,0],[.15,14.3,-.15],[.9,14.9,-.7],[1.35,15.4,-1.1],[1.35,16.3,-1.1],[1.35,17.5,-1.1]].map(p=>V(...p)));
 const ways=Array.from({length:WAY},(_,i)=>[i/WAY,(rnd()-.5),(rnd()-.5)]);
 function gas(){
  const list=S.pockets(turn,now.suction,now.head),P3=pos.array,C3=col.array,top=yF-.05;let d=0;
  const put=(i,p,y=top)=>{P3[i*3]=p[0];P3[i*3+1]=y;P3[i*3+2]=-p[1]},ink=(i,q)=>{C3[i*3]=q.r;C3[i*3+1]=q.g;C3[i*3+2]=q.b};
  for(let p=0;p<8;p++){const k=list[p],at=p*(N+1)*2;if(!k){for(let i=0;i<(N+1)*2;i++)put(at+i,[0,0],-50);for(let i=0;i<DOTS;i++){M.makeScale(0,0,0);r.dots.setMatrixAt(d++,M)}continue}
   hue(how(k.pressure),now,c);const glow=.75+.45*(k.pressure-now.suction)/Math.max(1,now.head-now.suction);c.multiplyScalar(glow);
   for(let i=0;i<=N;i++){const f=k.lo+(k.hi-k.lo)*i/N,[a,b]=S.walls(k.kind,f,turn);put(at+i*2,a);put(at+i*2+1,b);ink(at+i*2,c);ink(at+i*2+1,c)}
   c.lerp(white,.62);for(const [s,v,h] of seeds){const f=k.from+s*TAU;let x,z,y=yO+.06+h*(S.tall-.14),q=1;
    if(f>=S.inner){const [a,b]=S.walls(k.kind,f,turn);x=a[0]+(b[0]-a[0])*v;z=-a[1]-(b[1]-a[1])*v;q=Math.min(1,Math.hypot(a[0]-b[0],a[1]-b[1])/.085);if(f>S.end)q*=Math.max(0,1-(f-S.end)/1.6)}
    else{const m=Math.min(1,(S.inner-f)/2.6),[a,b]=S.walls(k.kind,S.inner,turn),e=1-m;x=(a[0]+b[0])/2*e+(v-.5)*.2*m;z=-(a[1]+b[1])/2*e+(h-.5)*.2*m;y+=(yF+.5-y)*m*m;q=m<1?1:0}
    M.makeScale(q,q,q).setPosition(x,y,z);r.dots.setMatrixAt(d,M);r.dots.setColorAt(d++,c)}}
  // The space around the discharge port
  const c0=8*2*(N+1),sh=S.shift(turn),ring=[];for(let i=0;i<C/2;i++)ring.push(S.fi(S.inner+(S.start-S.inner)*i/(C/2-1)));for(let i=0;i<C/2;i++)ring.push(S.oi(S.inner+(S.start-S.inner)*i/(C/2-1),turn));Rig.heat(now.discharge,c).multiplyScalar(1.2);put(c0,[sh[0]/2,sh[1]/2]);ink(c0,c);ring.forEach((p,i)=>{put(c0+1+i,p);ink(c0+1+i,c)});
  pos.needsUpdate=col.needsUpdate=true;r.dots.instanceMatrix.needsUpdate=true;r.dots.instanceColor.needsUpdate=true;
  let w=0;for(const [way,wide,t] of [[inWay,.34,now.suctionT],[outWay,.2,now.discharge]]){const gone=way===outWay&&r.out;Rig.heat(t,c).lerp(white,.45);for(const [s,a,b] of ways){const e=(s+turn*.23)%1,p=way.getPoint(e),q=gone?0:Math.min(1,e*9,(1-e)*9);M.makeScale(q,q,q).setPosition(p.x+a*wide,p.y+b*wide*.8,p.z+b*wide);r.way.setMatrixAt(w,M);r.way.setColorAt(w++,c)}}
  r.way.instanceMatrix.needsUpdate=true;r.way.instanceColor.needsUpdate=true}
 function pose(){const [x,y]=S.shift(turn);r.orbit.position.set(x,0,-y);r.ring.position.set(x,0,0);r.crank.rotation.y=r.rotor.rotation.y=S.push(turn);gas()}
 give(u,{now,set(v){Object.assign(now,v);gas()},go(t){turn=t;pose()},run(v){speed=v},get turn(){return turn},get speed(){return speed},
  /** The middle of a pocket, in feet on the stage. */
  pocket(k=1,kind=0){const lo=S.end-TAU*(k+((turn%1)+1)%1),f=Math.max(S.inner,lo+PI),[a,b]=S.walls(kind,f,turn);return r.gas.localToWorld(V((a[0]+b[0])/2,yF-.05,-(a[1]+b[1])/2))},
  pressure(k=1){const f=(((turn%1)+1)%1),p=S.pockets(turn,now.suction,now.head).find(q=>q.k===k&&q.kind===0);return p?p.pressure:now.head},
  /** One pocket all the way in. It starts to form at turn 0, closes at turn 1, and reaches the port a little over a turn later. */
  trip(t){const k=Math.floor(t+1e-6),q=S.pockets(turn,now.suction,now.head).find(q=>q.k===k&&q.kind===0);return{at:u.pocket(k),pressure:q?q.pressure:now.head,out:!q||q.state==='leaving'}},
  /** Lift the top out of the way so you can look straight down into the pockets. */
  lid(rig,off=true,ms=650){const list=['shellTop','separator','fixedPlate','dischargeStub'];if(!off)rig.show(list,true);r.out=off;gas();return rig.glass(list,off,ms).then(()=>{if(r.out===off&&off)rig.show(list,false)})},
  vapor(on=true){r.gas.visible=r.dots.visible=r.way.visible=on},
  attach(rig){rig.tick(dt=>{if(speed){turn+=dt*speed;pose()}});pose();return g}});pose();return g}

/* ---------- the reciprocating compressor ---------- */
Object.assign(Rig.PARTS,{
 case:['Crankcase','Cast iron. It holds the oil, the crankshaft and the cylinders. Bolts let a shop open it, unlike a welded can.'],
 piston:['Piston','Slides down to make room for vapor, then up to squeeze it.'],piston2:['Second piston','Half a turn behind the first one, so the pumping is smoother.'],
 rod:['Connecting rod','Joins the piston to the crankshaft and turns spinning into up and down.'],rod2:['Connecting rod','Joins the piston to the crankshaft and turns spinning into up and down.'],
 crankR:['Crankshaft','The motor turns it. Its two throws push the pistons up and pull them down.'],
 cylinder:['Cylinder','The round bore the piston slides in.'],valvePlate:['Valve plate','A steel plate with small ports in it. A reed covers each port.'],
 suckReed:['Suction reed','A thin strip of spring steel under the plate. It bends down to let vapor in, then snaps shut.'],suckReed2:['Suction reed','A thin strip of spring steel under the plate. It bends down to let vapor in, then snaps shut.'],
 blowReed:['Discharge reed','A thin strip of spring steel on top of the plate. It lifts when the cylinder pressure beats the pressure above it.'],blowReed2:['Discharge reed','A thin strip of spring steel on top of the plate. It lifts when the cylinder pressure beats the pressure above it.'],
 head:['Cylinder head','Walls inside keep cool suction vapor and hot discharge vapor apart.'],motorR:['Motor','Suction vapor passes over it on the way in and keeps it cool.'],
 suctionR:['Suction service valve','Cool, low-pressure vapor comes in here.'],dischargeR:['Discharge service valve','Hot, high-pressure vapor leaves here.'],oilR:['Oil','The turning crankshaft carries it to the bearings and cylinder walls.']
});
const K=Q.cyl,AX=4.2,BORE=.95,CROWN=.62,DECK=AX+K.THROW+K.ROD+CROWN+.03,PLATE=.3,X1=-2.6,X2=-.1,REED=1.12,DN=34;   // crank center, bore radius, crown above the pin, top of the block, plate, cylinders, reed length
/** A spring steel strip that can bend. Its fixed end is at x=0 and it reaches along +x. bend(lift) moves the tip. */
function reed(mat,from=0,to=1){
 const n=26,w=.27,h=.075,pos=[],nor=[],idx=[],at=[];for(const [y,q] of [[h/2,1],[-h/2,-1]]){const a=pos.length/3;for(let i=0;i<=n;i++){const s=from+(to-from)*i/n,ww=s>.62&&to===1?w*Math.sqrt(Math.max(.02,1-Math.pow((s-.62)/.39,2)*.9))*1.06:w*(s<.12?1.25:.92);for(const e of [-1,1]){pos.push(s*REED,y,e*ww);nor.push(0,q,0);at.push(s)}}for(let i=0;i<n;i++){const b=a+i*2;idx.push(b,b+1,b+2,b+1,b+3,b+2)}}
 // The edges, so it has a real thickness
 for(const e of [-1,1]){const a=pos.length/3;for(let i=0;i<=n;i++)for(const top of [0,1]){const q=(top?0:n*2+2)+i*2+(e>0?1:0);pos.push(pos[q*3],pos[q*3+1],pos[q*3+2]);nor.push(0,0,e);at.push(at[q])}for(let i=0;i<n;i++){const b=a+i*2;idx.push(b,b+1,b+2,b+1,b+3,b+2)}}
 const m=new T.Mesh(solid(pos,nor,idx),mat),base=Float32Array.from(m.geometry.attributes.position.array);m.castShadow=true;m.userData.keep=true;
 m.userData.bend=lift=>{const P2=m.geometry.attributes.position;for(let i=0;i<at.length;i++){const s=at[i];P2.array[i*3+1]=base[i*3+1]+lift*s*s*(3-s)/2}P2.needsUpdate=true;m.geometry.computeVertexNormals()};return m}
G.recip=(o={})=>{
 const refs={cyl:[]},g=Rig.gear((k0,part0)=>{
  k0.box(['powder',{color:'#46525b'}],17.4,1,8.6,1.6,.5,0,{r:.18});k0.print(P.stand('RECIPROCATING COMPRESSOR','Two cylinders, cut open.'),6.4,.62,-2.4,.5,4.315);
  const k=k0.at(0,1,0),part=k.part,iron=['castIron',{color:'#7f8c94',metal:.35}],red=CUT,gold=['paint',{color:'#e0ad38',rough:.5}],half=2.75,mz=-half/2,cx=[X1,X2];
  // Block: an outline cut at the middle, as deep as half the casting
  const cs=part('case');cs.group.userData.eye=[-4.75,3.2,0];const wall=[[-5,.9,.35],[1.7,.9,.1],[1.7,DECK],[X2+1.16,DECK],[X2+1.16,5.4,.15],[1.2,5.4,.3],[1.2,1.5,.35],[-4.5,1.5,.35],[-4.5,5.4,.3],[X1-1.16,5.4,.15],[X1-1.16,DECK],[-5,DECK]],mid=[[X1+1.16,5.4,.08],[X2-1.16,5.4,.08],[X2-1.16,DECK],[X1+1.16,DECK]];
  for(const p of [wall,mid]){cs.add(form.plate(p,half,{bevel:.01,steps:4}),iron,0,0,mz);cs.add(form.plate(p,.03,{bevel:.008,steps:4}),red,0,0,.012)}
  cs.box(iron,6.8,DECK-.9,.3,-1.65,(DECK+.9)/2,-half-.1,{r:.12});for(let i=0;i<5;i++)cs.box(iron,.18,DECK-2.6,.35,-4.4+i*1.35,4.9,-half-.35,{r:.05,s:1});for(const x of [-4.2,.9])cs.box(iron,1.1,.9,6.2,x,.45,-.1,{r:.12});
  cs.cyl('glass',.5,.1,-5.08,2.5,-.9,{axis:'x'});cs.ring('brass',.55,.08,-5.06,2.5,-.9,{axis:'x',seg:28});
  // Front bearing cover and main bearings
  cs.lathe(iron,[[0,.55],[1,.55,.12],[1.25,.3,.08],[1.9,.28,.06],[1.9,0],[0,0]],-5,AX,-.02,{axis:'-x',seg:40,from:0,arc:PI});for(const a of [30,90,150])cs.add(form.bolt(.17),'steel',-5.28,AX+Math.cos(a*RAD)*1.55,-Math.sin(a*RAD)*1.55,'-x');
  for(const x of [-4.75,1.45])cs.lathe('brass',[[.52,.27],[.7,.27],[.7,-.27],[.52,-.27],[.52,.27]],x,AX,0,{axis:'x',seg:32});
  // Cylinder liners, cut in half
  const cy=part('cylinder');cy.group.userData.eye=[X1,6.6,-.9];for(const x of cx){const q=cy.at(x,0,0);carve(q,['steel',{color:'#b9c1c7',rough:.24}],[[BORE,DECK-.01],[1.16,DECK-.01],[1.16,5.25],[BORE,5.25]],180,{cut:gold})}
  // Oil
  const ol=part('oilR');ol.box(['glass',{color:'#b8740f',clear:.7,rough:.05}],5.62,.86,half-.1,-1.65,1.95,mz-.02,{r:.03});
  // Crankshaft: two throws, half a turn apart
  const cr=part('crankR',0,AX,0);cr.group.userData.eye=[-1.35,0,0];refs.crank=cr.group;const sh=['steel',{color:'#c3cad0',rough:.2}],ww=iron;cr.cyl(sh,.5,1.3,-4.75,0,0,{axis:'x',seg:28});cr.cyl(sh,.5,7.2,4.6,0,0,{axis:'x',seg:28});cr.cyl(sh,.42,.62,(X1+X2)/2,0,0,{axis:'x',seg:24});
  cx.forEach((x,i)=>{const s=i?-1:1;cr.cyl(sh,.4,.95,x,s*K.THROW,0,{axis:'x',seg:26});for(const e of [-1,1]){const X=x+e*.62;cr.add(form.plate([[-.52,-1.25,.3],[.52,-1.25,.3],[.62,-.1,.2],[.46,1.02,.36],[-.46,1.02,.36],[-.62,-.1,.2]],.3,{bevel:.05}),ww,X,0,0,[0,PI/2,i?PI:0]);}});
  // Rods, pistons, reeds
  cx.forEach((x,i)=>{const n=i?'2':'',rd=part('rod'+n),q=rd;rd.lathe('aluminum',[[.44,.36],[.68,.36,.06],[.68,-.36,.06],[.44,-.36],[.44,.36]],0,0,0,{axis:'x',seg:32});rd.lathe('aluminum',[[.2,.3],[.38,.3,.05],[.38,-.3,.05],[.2,-.3],[.2,.3]],0,K.ROD,0,{axis:'x',seg:26});rd.add(form.plate([[-.36,.55],[.36,.55],[.2,2.82],[-.2,2.82]],.3,{bevel:.05}),'aluminum',0,0,0,[0,PI/2,0]);rd.add(form.plate([[-.2,.8],[.2,.8],[.1,2.6],[-.1,2.6]],.36,{bevel:.02}),['aluminum',{color:'#9aa4ab'}],0,0,0,[0,PI/2,0]);for(const z of [-.55,.55])rd.add(form.bolt(.11),'steel',0,-.36,z,'-y');q.group.position.x=x;
   const ps=part('piston'+n);ps.group.position.x=x;ps.group.userData.eye=[0,.3,.6];const al=['aluminum',{color:'#cfd6db',rough:.3}];ps.lathe(al,[[0,CROWN],[BORE-.02,CROWN,.03],[BORE-.02,.44],[BORE-.07,.44],[BORE-.07,.36],[BORE-.02,.36],[BORE-.02,.26],[BORE-.07,.26],[BORE-.07,.18],[BORE-.02,.18],[BORE-.02,-.62,.03],[BORE-.16,-.62],[BORE-.16,.1],[0,.12]],0,0,0,{seg:48});for(const y of [.4,.22])ps.lathe(['steel',{color:'#3d4348'}],[[BORE-.08,y+.035],[BORE-.005,y+.035],[BORE-.005,y-.035],[BORE-.08,y-.035]],0,0,0,{seg:48});ps.cyl('steel',.2,1.5,0,0,0,{axis:'x'});
   const e=i?-1:1,steel=Rig.skin('steel',{color:'#3f97ee',metal:.25,rough:.3,side:T.DoubleSide,emissive:'#1c5a9c',emissiveIntensity:.5}),mk=(nm,y,sx,px)=>{const p=part(nm+n,px,y,0);if(sx<0)p.group.rotation.y=PI;p.group.userData.eye=[REED*.6,0,0];const r=reed(steel),a=reed(steel,0,.45),b=reed(steel,.45,1);a.visible=false;b.position.x=-.72*REED;const tip=new T.Group();tip.userData={keep:true,bend:b.userData.bend,home:.72*REED};tip.position.x=.72*REED;tip.visible=false;tip.add(b);p.group.add(r,a,tip);p.box('steel',.16,.07,.5,.05,.02*(nm==='blowReed'?1:-1),0,{r:.01,s:1});p.add(form.bolt(.075),'steel',.05,nm==='blowReed'?.05:-.05,0,nm==='blowReed'?'y':'-y');return{group:p.group,whole:r,root:a,tip}};
   // Suction port toward the outside, discharge port toward the middle
   const suck=mk('suckReed',DECK-.05,e<0?1:-1,x+e*-.0+(e>0?.36:-.36)),blow=mk('blowReed',DECK+PLATE+.05,e>0?-1:1,x+(e>0?1.22:-1.22));
   refs.cyl.push({x,e,rod:rd.group,piston:ps.group,suck,blow,in:x-e*.5,out:x+e*.42})});
  // Valve plate, cut through its ports
  const vp=part('valvePlate');vp.group.userData.eye=[(X1+X2)/2,DECK+.15,.02];const ports=refs.cyl.flatMap(c=>[c.in,c.out]).sort((a,b)=>a-b),pr=.19,vm=['steel',{color:'#a7b0b7',rough:.3}];vp.box(vm,6.7,PLATE,half-.42,-1.65,DECK+PLATE/2,-(half-.42)/2-.36,{r:.02,s:1});let from=-5;for(const p of [...ports,null]){const to=p===null?1.7:p-pr;vp.box(vm,to-from,PLATE,.4,(to+from)/2,DECK+PLATE/2,-.18,{r:.02,s:1});vp.box(gold,to-from-.01,PLATE-.01,.03,(to+from)/2,DECK+PLATE/2,.012,{r:.005,s:1});from=p+pr}
  // Stops that keep the discharge reeds from bending too far
  for(const c of refs.cyl){c.stop=vp.add(form.tube([[0,0,0],[-c.e*.35,.16,0],[-c.e*.95,.62,0]],.045,{soft:true,seg:8}),['steel',{color:'#4c565e',rough:.5}],c.x+c.e*1.2,DECK+PLATE+.12,0);c.stop.scale.z=2.2;c.stop.userData.keep=true}
  // Head: suction rooms outside, discharge room in the middle
  const hd=part('head'),hy=DECK+PLATE,ht=hy+1.9,wx=[X1-.02,X2+.02],rooms=[[-4.62,wx[0]-.13],[wx[0]+.13,wx[1]-.13],[wx[1]+.13,1.32]];hd.group.userData.eye=[(X1+X2)/2,ht-.1,-.6];hd.group.userData.out=[0,4,0];
  const comb=[[-5,hy],[-5,ht-.3,.5],[-4.4,ht,.4],[1.1,ht,.4],[1.7,ht-.3,.5],[1.7,hy]];for(const [a,b] of rooms.slice().reverse())comb.push([b,hy],[b,ht-.42,.22],[a,ht-.42,.22],[a,hy]);hd.add(form.plate(comb,half-.3,{bevel:.01,steps:4}),iron,0,0,-(half-.3)/2);hd.add(form.plate(comb,.03,{bevel:.008,steps:4}),red,0,0,.012);hd.box(iron,6.7,ht-hy,.3,-1.65,(ht+hy)/2,-half+.18,{r:.1});
  for(let i=0;i<4;i++)for(const z of [-.6,-1.9])hd.add(form.bolt(.19),'steel',-4.72+i*2.05,i===0||i===3?ht-.32:ht,z);
  const dv=part('dischargeR',(X1+X2)/2,ht+.35,-1.15);dv.cyl('brass',.62,.7,0,-.1,0,{seg:6});dv.cyl('brass',.42,1.5,0,.7,0);dv.cyl('brass',.34,1.7,.6,.8,0,{axis:'x'});dv.cyl('brass',.3,.7,0,1.6,0,{seg:4});dv.sleeve('copper',.36,1.5,.05,2,.8,0,{axis:'x'});dv.cyl('brass',.2,.62,0,.8,.6,{axis:'z'});dv.cyl('brass',.27,.2,0,.8,.5,{axis:'z',seg:6});refs.high=V((X1+X2)/2,ht+1.15,-.24);
  // Motor in its own barrel
  const mt=part('motorR',0,AX,0);mt.group.userData.eye=[4.6,1.4,1];const tb=mt.at(0,0,0,[0,0,-PI/2]),MW=140,mo={at:-22};carve(tb,iron,[[3.05,7.7],[3.05,1.72],[2.78,1.72],[2.78,7.7]],MW,mo);const lam=['steel',{color:'#98a2aa',rough:.42,fin:{axis:'x',pitch:62,open:.3,dark:.4}}],cu=['copper',{color:'#c8743f',rough:.3,grain:[30,.5,.2,.4]}];
  carve(tb,lam,[[2.77,6],[2.77,3.3],[1.56,3.3],[1.56,6]],MW-26,{...mo,cut:['steel',{color:'#aab3ba',rough:.5}]});for(const [a,b] of [[6,6.8],[2.5,3.3]])carve(tb,cu,[[1.66,b,.2],[2.5,b,.25],[2.5,a,.2],[1.66,a,.2]],MW-26,{...mo,cut:cu});
  carve(tb,iron,[[0,9],[1.6,8.9,.6],[3.0,8.1,.5],[3.35,7.98,.1],[3.35,7.7],[2.78,7.7],[1.5,8.55,.6],[0,8.65]],MW,mo);for(let i=0;i<8;i++){const f=(MW/2-22+14+i*30)*RAD;tb.add(form.bolt(.17),'steel',Math.sin(f)*3.18,8,Math.cos(f)*3.18)}
  cr.cyl(['steel',{color:'#737c84',rough:.45,fin:{axis:'x',pitch:62,open:.3,dark:.4}}],1.49,2.7,4.65,0,0,{axis:'x',seg:52,bevel:.02});for(const x of [3.14,6.16])cr.lathe('aluminum',[[.5,.16],[1.45,.16,.04],[1.45,-.16,.04],[.5,-.16],[.5,.16]],x,0,0,{axis:'x',seg:44});
  const sv=part('suctionR',8.9,AX+1.3,-1.2);sv.cyl('brass',.75,.7,-.1,0,0,{axis:'x',seg:6});sv.cyl('brass',.5,1.5,.7,0,0,{axis:'x'});sv.cyl('brass',.4,1.6,.8,.75,0);sv.cyl('brass',.36,.7,1.6,0,0,{axis:'x',seg:4});sv.sleeve('copper',.46,1.6,.05,.8,2.1,0);
  const bx=part('terminalsR',4.7,AX+2.72,-1.4,[-.47,0,0]);bx.box(iron,1.6,.7,1.3,0,.2,0,{r:.1});bx.box(['paint',{color:'#3c464d'}],2.6,1.2,2,0,1.05,0,{r:.15});
  // Vapor
  refs.dots=specks(DN*2,.055);k.group.add(refs.dots);for(const c of refs.cyl){const m=loose(new T.Mesh(new T.PlaneGeometry(BORE*2-.03,1).translate(0,.5,-.02),new T.MeshBasicMaterial({color:'#fff',transparent:true,opacity:.5,side:T.DoubleSide,depthWrite:false})));m.renderOrder=4;m.position.x=c.x;k.group.add(m);c.gas=m;const l=loose(new T.Mesh(form.cyl(BORE-.02,1,{seg:36,bevel:.01}),Rig.skin('glass',{color:'#3f9fe8',clear:.72,rough:.03})));l.visible=false;l.position.x=c.x;k.group.add(l);c.liquid=l}
  refs.way=specks(WAY*3,.075);k.group.add(refs.way);return refs},{scale:o.scale||SC});
 return pump(g,refs)};

function pump(g,r){
 const now={suction:130,head:391,suctionT:55,discharge:170},u=g.userData,rnd=Rig.rng(7),c=new T.Color(),white=new T.Color('#fff'),M=new T.Matrix4(),lp=p=>Math.log(p+14.7),temp=p=>now.suctionT+(now.discharge-now.suctionT)*Math.max(0,Math.min(1,(lp(p)-lp(now.suction))/(lp(now.head)-lp(now.suction)||1)));
 const seeds=[0,1].map(()=>Array.from({length:DN},(_,i)=>[(i+.5)/DN,rnd()*2-1,rnd(),rnd()]));let turn=.08,speed=.3,broken=false,liquid=0,tip=null,least=0;
 const top=DECK+PLATE,ways=[[[9.7,8.6,-1.2],[9.7,5.6,-1.2],[8.4,5.4,-1.1],[7.3,6.4,-.5],[5,6.85,-.3],[2.6,6.6,-.9],[1.4,7.6,-1.6],[.9,top+.9,-1.2],[.6,top+.7,-.3]],[[9.7,8.6,-1.2],[9.7,5.6,-1.2],[8.4,5.4,-1.1],[6.5,6.7,-.7],[2,7,-1.9],[-1,top+.4,-2.1],[-3.4,top+1,-1.7],[-3.6,top+.7,-.3]],[[-1.35,top+.5,-.3],[-1.35,top+1.1,-.8],[-1.35,top+2.2,-1.15],[-1.2,top+3.05,-1.15],[1.4,top+3.05,-1.15]]].map(p=>new T.CatmullRomCurve3(p.map(q=>V(...q))));
 /** Where the broken piece ends up: flat on the plate, turned away from its stub. */
 const rest=()=>{const f=r.cyl[0].blow.tip;f.position.set(f.userData.home+.2,.03,.03);f.rotation.set(0,.75,.1);tip=null};
 const drift=Array.from({length:WAY},(_,i)=>[i/WAY,rnd()-.5,rnd()-.5]);
 function pose(){
  r.crank.rotation.x=turn*TAU;let d=0;
  r.cyl.forEach((q,i)=>{const t=turn+i*.5,s=Q.piston(t,{ps:now.suction,pd:now.head}),a=t*TAU,py=AX+K.THROW*Math.cos(a)+Math.sqrt(K.ROD**2-(K.THROW*Math.sin(a))**2),crown=py+CROWN,gap=Math.max(.012,DECK-crown);q.piston.position.y=py;q.rod.position.set(q.x,AX+K.THROW*Math.cos(a),K.THROW*Math.sin(a));q.rod.rotation.x=-Math.asin(K.THROW*Math.sin(a)/K.ROD);
   const hurt=broken&&i===0;let p=s.pressure;if(hurt)p=now.head;q.suck.whole.userData.bend(-Math.min(.36*(hurt?0:s.suck),Math.max(0,gap-.04)));const jam=i===0&&!hurt?Math.max(0,liquid-gap):0;q.blow.whole.userData.bend(.4*s.blow+2.4*jam);q.blow.root.userData.bend(1.5);if(i===0){q.stop.rotation.z=-2.2*jam-(broken?.42:0);u.at={...s,pressure:p,jam}}
   hue(Math.max(0,Math.min(1,(lp(p)-lp(now.suction))/(lp(now.head)-lp(now.suction)||1))),now,c);q.gas.material.color.copy(c).multiplyScalar(.7+.5*(p-now.suction)/Math.max(1,now.head-now.suction));q.gas.position.y=crown;q.gas.scale.y=gap;
   if(i===0&&liquid>0){q.liquid.visible=true;const h=Math.min(liquid,Math.max(.02,gap-.005));q.liquid.scale.set(1,h,1);q.liquid.position.y=crown+h/2}else q.liquid.visible=false;
   // How much of a full charge is in the cylinder now
   const keep=.13,x=s.part,open=1-Q.fresh(now.suction,now.head),vd=(1+K.CLEAR)/Math.pow((now.head+14.7)/(now.suction+14.7),1/1.14),m=hurt?.75:s.phase==='spread'?keep:s.phase==='intake'?keep+(1-keep)*Math.max(0,(x-open)/(1-open)):s.phase==='squeeze'?1:Math.max(keep,keep+(1-keep)*(s.volume-K.CLEAR)/(vd-K.CLEAR));
   c.lerp(white,.5);for(const [rank,sx,sy,sz] of seeds[i]){let X=q.x+sx*.8,Y=crown+.03+sy*Math.max(.01,gap-.06),Z=-sz*.75,k=gap<.12?.6:1;
    if(rank>m){const going=s.phase==='discharge',e=Math.min(1,(rank-m)/.3),px=going?q.out:q.in,dir=going?1:-1;if(s.phase==='intake'||going){if(going){X=px+sx*.13+q.e*e*.35;Y=top-.25+e*1.25;Z=-.1-sz*.3}else{X=px+sx*.13;Y=top-.35+e*1.1;Z=-.1-sz*.3}k=e>=1?0:1}else k=0}
    M.makeScale(k,k,k).setPosition(X,Y,Z);r.dots.setMatrixAt(d,M);r.dots.setColorAt(d++,c)}});
  r.dots.instanceMatrix.needsUpdate=r.dots.instanceColor.needsUpdate=true;let w=0;ways.forEach((way,i)=>{Rig.heat(i<2?now.suctionT:now.discharge,c).lerp(white,.22);for(const [s,a,b] of drift){const e=(s+turn*.12)%1,p=way.getPoint(e),k=Math.min(1,e*12,(1-e)*12)*(i<2?1:.9);M.makeScale(k,k,k).setPosition(p.x+a*.3,p.y+b*.3,p.z+(a+b)*.2);r.way.setMatrixAt(w,M);r.way.setColorAt(w++,c)}});r.way.instanceMatrix.needsUpdate=r.way.instanceColor.needsUpdate=true;
  if(tip){const f=r.cyl[0].blow.tip;tip.v-=9*least;f.position.y=Math.max(.03,f.position.y+tip.v*least);f.position.x=Math.min(f.userData.home+.2,f.position.x+.5*least);f.rotation.z+=9*least;if(f.position.y<=.03&&tip.v<0)rest()}}
 u.ports={high:r.high.clone().add(V(0,1,0)).multiplyScalar(SC)};
 give(u,{now,at:{},set(v){Object.assign(now,v);pose()},go(t){turn=t;pose()},run(v){speed=v},get turn(){return turn},get speed(){return speed},get broken(){return broken},
  vapor(on=true){r.dots.visible=r.way.visible=on;for(const q of r.cyl)q.gas.visible=on},
  /** Liquid lying on the first piston, in inches. On the way up it runs out of room, and u.at.jam says by how much. */
  wet(h){liquid=h;pose()},
  /** The discharge reed gives way. In a still picture the piece is already lying where it fell. */
  snap(still){if(broken)return;broken=true;liquid=0;const B=r.cyl[0].blow;B.whole.visible=false;B.root.visible=B.tip.visible=true;B.tip.userData.bend(.12);if(still)rest();else tip={v:3.2};pose()},
  mend(){broken=false;liquid=0;tip=null;const B=r.cyl[0].blow;B.whole.visible=true;B.root.visible=B.tip.visible=false;B.tip.position.set(B.tip.userData.home,0,0);B.tip.rotation.set(0,0,0);pose()},
  attach(rig){rig.tick(dt=>{least=dt;if(speed||tip){turn+=dt*speed;pose()}});pose();return g}});pose();return g}
})();
