/* Rig gear: water heaters. Needs rig/tank.js, rig/flow.js and rig/gear/plumbing.js.
   Rig.Gear.gasHeater()        a 40 gallon class atmospheric gas heater, 19 inches across and 58 1/2 high to the top of the jacket, in its drain pan
   Rig.Gear.waterRoom()        that heater in a basement, piped, gassed and vented, with a laundry tub to run water into. It gives back a live system:
     s.open(true) lifts a third of the jacket off and shows the water.  s.xray(true) turns the pipes to glass.  s.breeze(true) shows the hot gas and the air.
     s.set({tap:3,dial:140,anode:.6,...}) changes things over time.      s.run(seconds,ms) lets tank time go by while you watch.  s.now holds every reading.
   Heights follow a common 40 gallon tall model: gas connection 14 1/4, side relief valve 52 1/4, vent 61 1/2, water connections 8 inches apart. */
(function(){
'use strict';
const T=THREE,Rig=window.Rig,PI=Math.PI,D=PI/180,{form,V}=Rig,G=Rig.Gear||(Rig.Gear={}),W=G.water,P=Rig.prints||(Rig.prints={}),K=Rig.tank;
const font=(g,px,w=600)=>{g.font=`${w} ${px}px Inter,Arial,sans-serif`},lines=(g,L,x,y,step)=>L.forEach((t,i)=>g.fillText(t,x,y+i*step));

/* ---------- labels ---------- */
P.heaterPlate=()=>Rig.print(720,520,(g,w,h)=>{g.fillStyle='#e9ecec';g.fillRect(0,0,w,h);g.strokeStyle='#22282c';g.lineWidth=5;g.strokeRect(12,12,w-24,h-24);g.fillStyle='#14191d';font(g,40,800);g.fillText('GAS WATER HEATER',36,70);
 [['MODEL','FL608-40G'],['CAPACITY','40 GAL CLASS'],['GAS','NATURAL'],['INPUT','36,000 BTU/HR'],['RECOVERY, 90°F RISE','36.4 GAL/HR'],['WORKING PRESSURE','150 PSI']].forEach(([a,b],i)=>{const y=126+i*62;g.fillStyle='#4d565c';font(g,26,600);g.fillText(a,36,y);g.fillStyle='#0d1114';font(g,32,800);g.fillText(b,372,y);g.fillStyle='#98a1a6';g.fillRect(36,y+17,w-72,2)})},{roughness:.4,metalness:.25});
P.scald=()=>Rig.print(520,660,(g,w,h)=>{g.fillStyle='#fff';g.fillRect(0,0,w,h);g.fillStyle='#d4231c';g.fillRect(0,0,w,104);g.fillStyle='#fff';font(g,60,900);g.fillText('⚠ HOT WATER',30,74);g.fillStyle='#14191d';font(g,31,700);g.fillText('It can burn before you react.',26,152);font(g,27,600);g.fillText('Water',34,206);g.fillText('Deep burn in about',214,206);[['120°F','5 minutes'],['130°F','30 seconds'],['140°F','6 seconds'],['150°F','2 seconds']].forEach(([a,b],i)=>{const y=262+i*66;g.fillStyle=['#fff0c9','#ffdca3','#ffbf83','#ff9a78'][i];g.fillRect(24,y-42,w-48,58);g.fillStyle='#14191d';font(g,36,800);g.fillText(a,36,y);g.fillText(b,214,y)});g.fillStyle='#14191d';font(g,25,600);lines(g,['Feel the water before you bathe','a child. Children burn faster.'],26,552,36)});
P.gasLabel=()=>Rig.print(640,560,(g,w,h)=>{g.fillStyle='#fdf6d8';g.fillRect(0,0,w,h);g.fillStyle='#f0b400';g.fillRect(0,0,w,86);g.fillStyle='#111';font(g,44,900);g.fillText('IF YOU SMELL GAS',30,59);font(g,31,700);lines(g,['•  Do not light anything.','•  Do not touch a switch.','•  Do not use a phone inside.','•  Leave the building.','•  Call the gas company','    from outside. If they do not','    answer, call the fire department.'],30,146,56)});
P.dialRing=()=>Rig.print(512,512,(g,w)=>{const c=w/2;g.fillStyle='#1c2023';g.beginPath();g.arc(c,c,c,0,7);g.fill();g.textAlign='center';g.textBaseline='middle';g.fillStyle='#fff';[['HOT',-128],['▲',-92],['A',-52],['B',-14],['C',24],['VERY',58],['HOT',80]].forEach(([t,a])=>{const f=a*D-PI/2+.9;font(g,t.length>2?34:46,800);g.save();g.translate(c+Math.cos(f)*c*.83,c+Math.sin(f)*c*.83);g.rotate(f+PI/2);g.fillText(t,0,0);g.restore()});g.textAlign='left';g.textBaseline='alphabetic'},{roughness:.5});
P.valveFace=()=>Rig.print(420,150,(g,w,h)=>{g.fillStyle='#22272b';g.fillRect(0,0,w,h);g.fillStyle='#e8eef1';font(g,34,800);g.fillText('GAS CONTROL',22,52);font(g,25,600);g.fillText('OFF  ·  PILOT  ·  ON',22,104)});
P.badge=()=>Rig.print(720,200,(g,w,h)=>{g.fillStyle='#1d2a34';g.fillRect(0,0,w,h);g.fillStyle='#55eafa';g.fillRect(0,h-14,w,14);g.fillStyle='#fff';font(g,88,900);g.fillText('FROSTLINE 40',36,124)},{roughness:.35});
P.trpTag=()=>Rig.print(300,220,(g,w,h)=>{g.fillStyle='#d9dde0';g.fillRect(0,0,w,h);g.fillStyle='#14191d';font(g,30,800);lines(g,['RELIEF VALVE','150 PSI','210°F','TEST EACH YEAR'],20,48,48)},{metalness:.6,roughness:.4});
P.arrestor=()=>Rig.print(512,512,(g,w)=>{g.fillStyle='#8d969c';g.fillRect(0,0,w,w);g.fillStyle='#22282c';for(let y=0;y<36;y++)for(let x=0;x<36;x++){g.beginPath();g.arc(8+x*14.2+(y%2)*7,8+y*14.2,3.6,0,7);g.fill()}},{metalness:.6,roughness:.5});

/* ---------- pieces with their own shape ---------- */
/** A strip of steel with a twist in it. */
function twist(w,h,turns,thick=.07){const n=Math.round(turns*18),pos=[],nor=[],uv=[],idx=[];for(const s of [1,-1]){const at=pos.length/3;for(let i=0;i<=n;i++){const y=h*i/n,f=turns*2*PI*i/n,c=Math.cos(f),z=Math.sin(f);for(const e of [-1,-.33,.33,1]){const wide=w/2*(Math.abs(e)>.9&&i%9<2?.86:1);pos.push(c*e*wide-z*s*thick/2,y,z*e*wide+c*s*thick/2);nor.push(-z*s,0,c*s);uv.push(i/n,e)}}for(let i=0;i<n;i++)for(let j=0;j<3;j++){const a=at+i*4+j,b=a+4;s>0?idx.push(a,a+1,b,a+1,b+1,b):idx.push(a,b,a+1,a+1,b,b+1)}}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);return g}
/** The anode rod. set(0) is new. set(1) is a bare wire with crumbs on it. The metal goes unevenly, the way it does in a tank. */
function rod(len,r,core){const A=16,N=88,g=new T.CylinderGeometry(1,1,len,A,N,false),p=g.attributes.position,base=p.array.slice(),rnd=Rig.rng(31),lump=Array.from({length:40},()=>[rnd()*len,rnd()*PI*2,.6+rnd()*2.4,.35+rnd()*.9]);
 const m=new T.Mesh(g,Rig.skin('lead',{color:'#c3c7ca',metal:.55,rough:.5,grain:[16,.5,.2,.3]}));m.castShadow=true;m.userData.keep=true;let was=-1;
 m.userData.set=k=>{if(Math.abs(k-was)<.004)return;was=k;for(let i=0;i<p.count;i++){const x=base[i*3],y=base[i*3+1]+len/2,z=base[i*3+2],q=Math.hypot(x,z);if(q<.01){p.setXYZ(i,0,base[i*3+1],0);continue}const f=Math.atan2(x,z);let bite=.12*Math.sin(y*1.7+f*2)+.1*Math.sin(y*4.3-f*3);for(const [ly,lf,lw,ld] of lump){const df=Math.atan2(Math.sin(f-lf),Math.cos(f-lf));bite+=ld*Math.exp(-(((y-ly)/lw)**2)-(df/1.3)**2)}
   const rr=Math.max(core,r*(1-Math.min(1,k*(1.02+bite*1.25*Math.min(1,k*3)))));p.setXYZ(i,x/q*rr,base[i*3+1],z/q*rr)}p.needsUpdate=true;g.computeVertexNormals()};m.userData.set(0);return m}
/** A label that wraps around the jacket. `a` is the angle of its middle. */
const wrap=(k,mat,r,w,h,a,y)=>{const t=w/r,o=k.add(new T.CylinderGeometry(r,r,h,Math.max(4,Math.round(t*20)),1,true,a-t/2,t),mat,0,y,0);o.castShadow=false;return o};

/* ---------- the gas heater ---------- */
const R=9.5,RT=8.46,RI=8.24,FL=2,Y1=55.2,TOP=58.5,C0=-8*D,C1=112*D,CUT=C1-C0,MID=(C0+C1)/2,AV=-34*D,AR=-100*D,AD=-15*D;
G.heaterSize={R,RT,RI,FL,Y1,TOP,C0,C1,MID,AV,AR,AD};
const at=(a,r,y)=>[Math.sin(a)*r,y,Math.cos(a)*r];
const HEAD=[[FL+.03,57],[RT-2.2,56.55,2],[RT,Y1-.4,1.2]],FOAM=[[RT,11.4],[R-.08,11.4],[R-.08,TOP-.42],[FL+.1,TOP-.42],[FL+.1,57.02],[RT-2.2,56.57,2],[RT,Y1-.4,1.2]],STEEL=[...HEAD,[RT,11.4],[RI,11.4],[RI,Y1-.5,1.1],[RT-2.35,56.33,1.9],[FL+.03,56.78]],FLOORS=[[RI,12.88],[RI-1.5,12.72,.6],[FL,14.02],[FL,14.22],[RI-1.5,12.92,.6],[RI,13.08]],SKIN=[[R-.08,1.2],[R+.02,1.2],[R+.02,TOP],[R-.08,TOP]];
/** The jacket, foam and tank between two angles, with the cut faces that show their thickness. */
function wedge(jk,fo,tk,from,arc,paint,trim,lining){
 const o={from,arc,seg:96};jk.lathe(paint,[[R,TOP-1],[R,3]],0,0,0,o);jk.lathe(trim,[[FL+1.15,TOP-.38],[R-.8,TOP-.38,.2],[R-.6,TOP+.02,.12],[R+.05,TOP+.02,.16],[R+.05,TOP-1.15,.04],[R,TOP-1.2]],0,0,0,o);jk.lathe(trim,[[R,3.15],[R+.05,3.1,.04],[R+.05,1.1,.15],[R-1.2,1]],0,0,0,o);
 tk.lathe('steel',[...HEAD,[RT,11.4]],0,0,0,o);tk.lathe(lining,[[FL,14.24],[RI-1.5,12.94,.6],[RI,13.12,.3],[RI,Y1-.5,1.1],[RT-2.35,56.31,1.9],[FL,56.76]],0,0,0,o);tk.lathe(['steel',{color:'#7d7468',rough:.6}],[[RI,11.4],[RI,12.88],[RI-1.5,12.72,.6],[FL,14.02]],0,0,0,o);
 for(const f of [from,from+arc]){jk.add(form.section(SKIN,f),['steel',{side:T.DoubleSide,color:'#c9ced1'}]);fo.add(form.section(FOAM,f),['plastic',{side:T.DoubleSide,color:'#efe0b2',rough:.96}]);tk.add(form.section(STEEL,f),['steel',{side:T.DoubleSide,color:'#aeb7be'}]);tk.add(form.section(FLOORS,f),['steel',{side:T.DoubleSide,color:'#aeb7be'}])}}
G.gasHeater=(o={})=>Rig.gear((k,part)=>{
 const refs={},paint=['paint',{color:o.color||'#d5d8d4'}],trim=['paint',{color:'#4a545b',rough:.5}],lining=['gloss',{color:'#33648f',rough:.3}],black=['plastic',{color:'#22272b'}];
 // Drain pan, with its own drain
 const pan=part('heaterPan');pan.lathe('aluminum',[[0,.55],[12.5,.55,.35],[12.72,2.95,.05],[13.05,3.05,.08],[13.1,2.8],[12.92,2.7],[12.8,.4,.3],[0,.4]],0,0,0,{seg:72});W.pipe(pan,['plastic',{color:'#eef0ee'}],[[0,1.5,-12.4],[0,1.5,-14.4],[0,.35,-14.4]],.55,{bend:.6});pan.group.userData.eye=[9,2.6,9];
 for(let i=0;i<3;i++){const [x,,z]=at(i*120*D+20*D,7.6,0);k.cyl('steel',.7,.6,x,.85,z)}

 // Jacket, foam, tank. A third of it is a piece of its own that lifts away.
 const jk=part('jacket'),fo=part('foam'),tk=part('tank'),cu=part('cutaway');wedge(jk,fo,tk,C1,PI*2-CUT,paint,trim,lining);wedge(cu,cu,cu,C0,CUT,paint,trim,lining);jk.group.userData.eye=at(-55*D,R,34);fo.group.userData.eye=at(C1,9,38);tk.group.userData.eye=at(C1,RI,30);
 wrap(cu,P.badge(),R+.03,6.6,1.83,52*D,48);wrap(cu,P.scald(),R+.03,3.9,4.95,34*D,36);wrap(jk,P.heaterPlate(),R+.03,5.4,3.9,-62*D,33);wrap(jk,P.gasLabel(),R+.03,4.8,4.2,-62*D,26.6);
 // Combustion chamber: a blanket-lined room under the tank, with a flame arrestor in its floor
 const ch=part('chamber');ch.lathe(['media',{color:'#57534d'}],[[0,2.9],[8.25,2.9,.3],[8.25,12.4]],0,0,0,{from:C1,arc:PI*2-CUT,seg:72});ch.lathe(['steel',{color:'#6c757b'}],[[0,2.86],[R-.2,2.86],[R-.2,1.6]],0,0,0,{seg:72});const ap=ch.add(new T.CircleGeometry(6.4,48).rotateX(-PI/2),P.arrestor(),0,2.96,0);ap.castShadow=false;ch.group.userData.eye=[3,8,3];

 // Flue and the twisted baffle in it
 const fl=part('flue');fl.lathe(['gloss',{color:'#b3b8b8',rough:.36}],[[FL,TOP+.35],[FL,14.5,.4],[FL+.75,13.75,.3]],0,0,0,{seg:40});fl.lathe(['steel',{color:'#5a5149',rough:.7}],[[FL-.1,12.9],[FL-.1,TOP+.35]],0,0,0,{seg:40});fl.lathe('steel',[[FL-.1,TOP+.35],[FL,TOP+.35]],0,0,0,{seg:40});fl.group.userData.eye=[1.4,36,1.4];
 const ba=part('flueBaffle',0,14.5,0);ba.add(twist(3.45,43.2,3.4),['steel',{color:'#8f7a66',rough:.5,side:T.DoubleSide}]);ba.group.userData.eye=[0,20,0];ba.group.userData.out=[0,46,0];

 // Water connections
 const nips=part('heatTraps');for(const [x,c] of [[4,'#2f7fd6'],[-4,'#d8392e']]){nips.sleeve('galv',.525,5.2,.12,x,59,0,{seg:22});nips.cyl(['plastic',{color:c}],.55,.42,x,59.2,0,{seg:22,bevel:.02});nips.lathe('steel',[[.5,TOP],[1,TOP-.05,.1],[1.05,TOP-.4]],x,0,0,{seg:22})}nips.group.userData.eye=[4,60,0];
 const dt=part('dipTube',4,0,0),pvc=['plastic',{color:'#ece7d6',rough:.4}],whole=dt.at(),snap=dt.at();whole.sleeve(pvc,.43,37,.08,0,38.8,0,{seg:20});for(const d of [whole,snap])d.lathe(pvc,[[.35,57.5],[.62,57.4,.05],[.62,57,.05],[.43,56.8]],0,0,0,{seg:20});whole.cyl(['plastic',{color:'#15191c'}],.1,.03,Math.sin(MID)*.43,51,Math.cos(MID)*.43,{rot:[PI/2,0,-MID]});
 // The same tube after it snaps: a stub at the top, and the rest leaning where it fell
 snap.sleeve(pvc,.43,4.6,.08,0,55,0,{seg:20});snap.cyl(pvc,.43,.5,.05,52.6,0,{seg:7,rot:[.25,0,.3],bevel:.02});const fell=snap.at(.4,14.1,.6,[.075,0,-.115]);fell.sleeve(pvc,.43,31,.08,0,15.6,0,{seg:20});fell.cyl(pvc,.42,.5,0,31.2,0,{seg:7,rot:[-.3,0,.25],bevel:.02});
 whole.group.userData.keep=snap.group.userData.keep=true;snap.group.visible=false;refs.dip={whole:whole.group,snap:snap.group};dt.group.userData.eye=[0,30,.4];
 // The anode, screwed in from the top in a boss of its own
 const an=part('anode',...at(19*D,5.5,0));an.lathe('steel',[[0,.55],[.6,.55,.06],[.62,.05,.05],[.62,0],[0,0]],0,TOP-.35,0,{seg:6,steps:1});an.cyl('steel',.42,1.9,0,57.2,0,{seg:18});refs.rod=rod(38.5,.43,.09);refs.rod.position.y=36.9;an.group.add(refs.rod);an.group.userData.eye=[0,40,.4];an.group.userData.out=[0,44,0];
 // Rust that starts where the glass lining has a flaw
 const ru=part('rust'),spots=[];const rs=Rig.rng(6);for(let i=0;i<11;i++){const a=(178+rs()*96)*D,y=16+rs()*37,s=.35+rs()*.75,pts=Array.from({length:9},(_,j)=>{const f=j/9*PI*2,q=s*(.6+rs()*.6);return[Math.cos(f)*q,Math.sin(f)*q*1.25,.1]}),m=ru.plate(['rock',{color:i%3?'#a2481d':'#7c3516',rough:1}],pts,.05,...at(a,RI-.24,y),{rot:[0,a+PI,0],bevel:.02});m.userData.keep=true;m.scale.setScalar(.001);spots.push(m)}refs.spots=spots;ru.group.userData.eye=at(225*D,RI-.3,34);
 // Sediment: a bed of grit on the tank floor
 const sd=part('sediment'),bed=(()=>{const g=new T.RingGeometry(FL+.3,RI-.25,64,14).rotateX(-PI/2),p=g.attributes.position,r2=Rig.rng(3),L=Array.from({length:26},()=>[r2()*PI*2,2.6+r2()*5.4,.7+r2()*1.6,r2()]);for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),q=Math.hypot(x,z);let y=.55+.35*Math.sin(x*1.9)*Math.cos(z*2.3);for(const [a,rr,w,h] of L)y+=h*Math.exp(-((x-Math.sin(a)*rr)**2+(z-Math.cos(a)*rr)**2)/w/w);p.setY(i,y*.62*Math.min(1,(q-FL-.2)*1.4)*Math.min(1,(RI-.1-q)*2.2)+.02)}g.computeVertexNormals();return g})();
 const bd=sd.add(bed,['concrete',{color:'#cbb78e',rough:1,grain:[9,1.1,.1,.5],dirt:[0,0,.5,2.2],side:T.DoubleSide}],0,13,0);bd.userData.keep=true;bd.scale.y=.001;refs.bed=bd;sd.group.userData.eye=[4,14.4,4];

 // Gas control valve, thermostat probe, burner and pilot
 const gv=part('gasValve',...at(AV,R,14.6),[0,AV,0]);gv.box(black,4.3,4.1,2.7,0,0,1.75,{r:.35});gv.box(['plastic',{color:'#343b40'}],4.5,.5,2.9,0,1.55,1.75,{r:.18});gv.cyl('steel',.62,.8,0,-.2,.2,{axis:'z',seg:8});gv.print(P.valveFace(),2.7,.96,0,1.35,3.215);gv.cyl('steel',.62,.7,-2.4,0,1.75,{axis:'x',seg:8,bevel:.06});gv.cyl('brass',.42,.5,.1,-2.2,1.75,{seg:6,bevel:.05});
 for(const [x,r,m] of [[-.9,.11,'aluminum'],[.95,.09,'copper']])gv.cyl('brass',r*2.2,.35,x,-2.15,1.75,{seg:6,bevel:.03});const kn=gv.part('gasKnob',-.95,2.05,1.75);kn.lathe(['plastic',{color:'#15181b'}],[[0,.75],[.75,.72,.1],[.85,.1,.08],[.85,0],[0,0]],0,0,0,{seg:18,steps:2});kn.box(['plastic',{color:'#f1f3f3'}],.12,.06,.7,0,.76,.3,{r:.02});gv.cyl(['plastic',{color:'#c8322b'}],.42,.55,.75,2.3,1.75,{seg:20,bevel:.08});gv.group.userData.eye=[0,0,3.1];
 gv.add(new T.CircleGeometry(1.5,40),P.dialRing(),0,-.55,3.125).castShadow=false;const di=gv.part('dial',0,-.55,3.14);di.lathe(['plastic',{color:'#c8322b',rough:.35}],[[0,.62],[.82,.58,.12],[.98,.1,.08],[.98,0]],0,0,0,{seg:22,steps:2,axis:'z'});di.box(['plastic',{color:'#fff'}],.13,.62,.06,0,.52,.62,{r:.02});refs.dial=di.group;
 const th=part('thermostat',...at(AV,R,14.6),[0,AV,0]);th.cyl('brass',.4,.9,0,-.2,-1.1,{axis:'z',seg:18});th.cyl('copper',.34,6,0,-.2,-4.1,{axis:'z',seg:18,bevel:.16});W.pad(th,1.5,2,6,0,-.2,-4);th.group.userData.eye=[0,-.2,-6.8];
 const feed=part('gasTube',...at(AV,R,0),[0,AV,0]);feed.tube('aluminum',[[.1,12.2,1.75],[.1,8.2,1.75],[.1,6.3,1.2],[.1,6.3,-2.8]],.26,{bend:1.1});feed.tube('aluminum',[[-.9,12.3,1.75],[-.9,7.4,1.5],[-.9,7.2,-4.3]],.1,{bend:.8});feed.wire('copper',[[.95,12.3,1.75],[1.05,9.6,1.7],[.9,7.5,1.1],[.8,7.3,-1.5],[-.1,7.4,-4.4]],.075);
 const door=part('burnerDoor');{const s=8.4/R;door.lathe(['steel',{color:'#8f999f'}],[[R+.09,10.4],[R+.09,3.7]],0,0,0,{from:AV-s/2,arc:s,seg:96});for(const e of [-1,1])for(const y of [4.3,9.8]){const [x,,z]=at(AV+e*s*.45,R+.1,0);door.add(form.screw(.2),'steel',x,y,z,[PI/2,0,-(AV+e*s*.45)])}const sg=door.at(...at(AV+.22,R+.08,8.4),[0,AV+.22,0]);sg.cyl('chrome',.62,.16,0,0,.06,{axis:'z',seg:26});sg.cyl(['smoked',{color:'#20303a',clear:.75}],.46,.06,0,0,.13,{axis:'z',seg:24})}door.group.userData.eye=at(AV,R,6);
 const bu=part('burner');bu.lathe(['steel',{color:'#9aa2a7',rough:.42}],[[0,7.15],[1.7,7.12,.3],[2.9,6.8,.5],[4.2,6.55,.3],[4.25,6.15,.12],[2.8,5.75,.6],[.85,5.35,.2],[.85,5]],0,0,0,{seg:56});for(let i=0;i<28;i++){const a=i/28*PI*2;bu.box(['steel',{color:'#1d2124'}],.12,.05,.62,...at(a,3.55,6.72),{rot:[.12,a,0],r:.01,s:1})}
 {const c=Math.cos(AV),s=Math.sin(AV);bu.tube(['steel',{color:'#9aa2a7',rough:.42}],[[0,5.4,0],[s*2.2,5.35,c*2.2],[s*6.4,6.3,c*6.4]],.72,{bend:1.4,seg:18});bu.cyl('steel',.86,.5,s*6.3,6.3,c*6.3,{rot:[PI/2,0,-AV],seg:24})}for(let i=0;i<3;i++){const a=(i*120+60)*D;bu.box('steel',.5,3,.09,...at(a,3.1,4.4),{rot:[0,a,0],r:.02,s:1})}bu.group.userData.eye=[2,7,2];
 const pi=part('pilot',...at(AV+.62,4.7,7.2),[0,AV+.62,0]);pi.box('steel',.5,.5,.4,0,-.1,0,{r:.06});pi.cyl('steel',.16,.7,0,-.4,.05);pi.cyl('copper',.11,.85,.42,.12,0,{seg:12});pi.group.userData.eye=[0,.2,0];
 refs.ports=[...Array.from({length:28},(_,i)=>{const [x,,z]=at(i/28*PI*2,4.05,0);return[x,6.5,z,1]}),...Array.from({length:14},(_,i)=>{const [x,,z]=at(i/14*PI*2+.1,2.35,0);return[x,6.95,z,.85]})];

 // Draft hood on four legs. Room air can slip in under it.
 const dh=part('draftHood');dh.lathe('galv',[[FL+.02,61.6],[FL+.02,60.95,.25],[3.45,59.95,.3],[3.45,59.5]],0,0,0,{seg:48});dh.lathe(['galv',{color:'#8f989e'}],[[3.38,59.5],[3.38,59.9,.3],[FL-.06,60.95,.25],[FL-.06,61.6]],0,0,0,{seg:48});for(let i=0;i<4;i++){const a=(i*90+45)*D;dh.box('galv',.55,1.45,.07,...at(a,3.42,59.05),{rot:[0,a,0],r:.02,s:1});dh.box('galv',.55,.07,.7,...at(a,3.7,58.22),{rot:[0,a,0],r:.02,s:1});const [x,,z]=at(a,3.85,0);dh.add(form.screw(.14),'steel',x,58.26,z)}dh.group.userData.eye=[1.6,59.6,3];

 // Temperature and pressure relief valve, with its pipe down to the pan
 const rv=part('relief',...at(AR,R,52.25),[0,AR,0]);rv.cyl('brass',.53,1.9,0,0,.1,{axis:'z',seg:20});rv.cyl('brass',.8,.55,0,0,.85,{axis:'z',seg:8,bevel:.06});rv.lathe('brass',[[0,2.5],[.55,2.45,.12],[.62,1.7,.05],[.86,1.55,.08],[.92,-.8,.2],[.72,-1.1,.05],[.72,-1.75,.05],[.55,-1.75]],0,0,1.75,{seg:30});rv.cyl('brass',.86,.5,0,-1.45,1.75,{seg:8,bevel:.05});rv.cyl('copper',.2,5.6,0,0,-3.6,{axis:'z',seg:14,bevel:.1});
 const lv=rv.part('reliefLever',0,2.5,1.75);lv.box('steel',.62,.09,2.1,0,.28,.7,{r:.03});lv.box('steel',.62,.5,.09,0,.06,-.3,{r:.03});lv.cyl('steel',.1,.8,0,.1,-.05,{axis:'x',seg:10});const tg=rv.at(.95,-.6,2.1,[0,.5,.12]);tg.wire('steel',[[-.3,.75,0],[-.05,.55,.05],[.1,.38,.02]],.03);tg.print(P.trpTag(),1.25,.92,.1,-.1,.02);tg.box('aluminum',1.25,.92,.03,.1,-.1,-.01,{r:.01,s:1});rv.group.userData.eye=[0,.4,2.4];
 const rp=part('reliefPipe',...at(AR,R+1.75,0));rp.cyl('brass',.6,.8,0,50.35,0,{seg:20,bevel:.05});rp.sleeve('copper',.4375,45.2,.06,0,27.8,0,{seg:22});rp.group.userData.eye=[0,14,0];refs.reliefEnd=at(AR,R+1.75,5.2);
 const cp=part('cap',...at(AR,R+1.75,4.95));cp.lathe(['plastic',{color:'#d8261c'}],[[0,1],[.62,1,.06],[.82,.35,.12],[.82,-.8,.16],[0,-.8]],0,0,0,{seg:28});cp.ring(['plastic',{color:'#b01c14'}],.82,.05,0,.1,0,{thin:6});cp.group.visible=false;
 W.pad(cp,3,3.4,3);
 // Drain valve near the bottom, where the sediment is
 const dv=part('drainValve',...at(AD,R,14.6),[0,AD,0]);dv.cyl('brass',.53,1.6,0,0,.5,{axis:'z',seg:20});dv.cyl('brass',.75,.42,0,0,.35,{axis:'z',seg:6,bevel:.05});dv.lathe('brass',[[0,.9],[.62,.86,.15],[.72,-.7,.2],[0,-.75]],0,0,1.6,{seg:24});dv.tube('brass',[[0,0,1.6],[0,-.25,2.5],[0,-1.5,3.1]],.5,{bend:.7});dv.helix('brass',.55,.09,5,.045,0,-1.32,3.02,{rot:[-.45,0,0]});const hn=dv.part('drainHandle',0,1.35,1.6);hn.cyl('brass',.16,.9,0,-.25,0,{seg:12});hn.lathe(['plastic',{color:'#c8322b'}],[[0,.22],[.7,.2,.08],[.82,0,.06],[.7,-.16,.08],[0,-.18]],0,.1,0,{seg:10,steps:2});W.pad(dv,3.4,4.2,4.4,0,.2,1.9);dv.group.userData.eye=[0,.2,2];refs.drainEnd=[Math.sin(AD)*(R+3.1),13,Math.cos(AD)*(R+3.1)];
 return refs},o.gear);

Object.assign(Rig.PARTS=Rig.PARTS||{},{
 jacket:['Jacket','A thin painted steel skin over the foam. The tank is inside it.'],cutaway:['Jacket','A thin painted steel skin over the foam. The tank is inside it.'],foam:['Foam insulation','Keeps the heat in the water between uses.'],
 tank:['Glass-lined steel tank','Steel holds the pressure. A baked-on glass lining keeps water off the steel.'],flue:['Flue','A steel pipe up the middle of the tank. Hot gas goes up it and heats the water around it.'],
 flueBaffle:['Flue baffle','A twisted strip that stirs the hot gas and holds it back, so more heat gets into the water.'],dipTube:['Dip tube','Carries cold water down to the bottom, so it does not mix with the hot water on top.'],
 heatTraps:['Heat trap nipples','A loose ball or flap inside stops hot water from drifting up into the pipes when nobody is using any.'],anode:['Anode rod','A rod of magnesium or aluminum. It corrodes so the steel tank does not.'],
 rust:['Rust','Where the glass lining has a flaw, bare steel meets water.'],sediment:['Sediment','Minerals and grit that settle out of the water. The layer keeps the burner’s heat away from the water.'],
 gasValve:['Gas control valve','Feels the water temperature and sends gas to the burner. It shuts the gas off if the pilot goes out.'],gasKnob:['Gas knob','Off, pilot or on.'],dial:['Temperature dial','Sets how hot the water gets.'],thermostat:['Thermostat probe','Sits in the water near the bottom and feels when cold water comes in.'],
 gasTube:['Burner, pilot and thermocouple lines','Gas goes to the burner and pilot. The thermocouple proves the pilot is lit.'],burnerDoor:['Burner access door','Sealed, with a sight glass. Look at the flame through it. Do not run the burner with it off.'],
 burner:['Main burner','Mixes gas with air and burns it under the tank. A healthy flame is blue and steady.'],pilot:['Pilot','A small flame that lights the main burner.'],chamber:['Combustion chamber','Room air comes in through the flame arrestor in its floor.'],
 draftHood:['Draft hood','A gap that lets room air join the hot gas, so wind in the chimney cannot blow the flame out. This is where you test the draft.'],vent:['Vent pipe','Carries the burned gas outside. It has to climb the whole way.'],
 relief:['Temperature and pressure relief valve','Opens at 210°F or 150 psi, whichever comes first.'],reliefLever:['Test lever','Lift it to check that the valve opens and shuts.'],reliefPipe:['Relief valve pipe','Brings hot water down to where it cannot burn anyone. It is never capped, plugged or valved.'],cap:['Cap on the relief pipe','This must come off once the tank is cool. It blocks the last protection the tank has.'],
 drainValve:['Drain valve','Hook a hose here to flush sediment out of the bottom.'],drainHandle:['Drain valve handle','Turn it left to open.'],heaterPan:['Drain pan','Catches a leak and carries it to a drain.']
});
})();
