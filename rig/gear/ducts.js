/* Rig gear: a training rig for moving air, in inches. Room air goes in at the return grille on the left, down, through the filter, the blower and the coil, along a trunk and out of four registers.
   const s=Rig.Gear.ducts();  rig.add(s.group);  s.attach(rig);
   s.set({dirt:.6,d1:.5});          change a condition: dirt, speed, filter, gap, d1 to d4 (dampers, 1 open), motor. rig/air.js works out the rest and s.now holds every reading.
   s.open(true) cabinets to glass   s.xray(true) ducts to glass   s.breeze(true) show the air   s.on('change',f) whenever readings move
   s.press(true) draw static pressure on the walls
   s.probe('low','after')           put a static probe in a test hole: before, after, blower, coil. null hangs it up. s.meter() is what the manometer shows.
   s.hood(0)                        hold the flow hood on a register, 0 to 3. null puts it away.
   Rig.Gear.wind(...)               streaks of air that ride along paths at the true speed of the air. rig/gear/house.js uses it too.
   Sizes: 17.5 by 22 by 30 blower cabinet, cased A-coil, 20 by 20 filter, 18 by 8 trunk down to 9 by 8, 8 inch round branches, 12 by 6 registers. */
(function(){
'use strict';
const T=THREE,Rig=window.Rig,PI=Math.PI,{form,V}=Rig,A=Rig.air,G=Rig.Gear||(Rig.Gear={}),P=Rig.prints||(Rig.prints={});
Object.assign(Rig.PARTS=Rig.PARTS||{},{
 returnGrille:['Return grille','Room air starts its trip back to the blower here.'],returnDrop:['Return duct','Carries room air down to the filter. The blower pulls on it, so its pressure is below the room.'],
 filterDoor:['Filter door','Closes the front of the rack. Its gasket keeps air from slipping around the filter.'],
 filterRack:['Filter rack','Holds the filter square in the air stream. Any gap around the filter lets dirty air slip past.'],
 blowerCab:['Blower cabinet','Holds the blower. Everything outside this box is something the blower has to push or pull against.'],
 blowerSwitch:['Blower switch','Shuts the blower off. To work inside, lock out the breaker too and prove it dead.'],
 lint:['Lint on the coil','Dust that got past the filter and stuck to the wet fins.'],
 collar:['Supply collar','Joins the blower cabinet to the coil box. The highest pressure in the system is right here.'],coilCase:['Coil box','Sheet metal around the cooling coil.'],
 plenum:['Supply plenum','A big box where the air slows down and spreads out before it turns into the trunk.'],trunk:['Trunk duct','The main line. It carries the air for every room.'],reducer:['Reducer','Half the air has already left, so the duct gets smaller to keep the rest moving.'],
 flex:['Flexible duct','Quick to install. Long, sagging or crushed runs cost a lot of airflow.'],stand:['Support stand','Holds the trunk up.'],lines:['Refrigerant lines','To and from the outdoor unit.'],drain:['Condensate drain','Carries away the water the coil takes out of the air.'],
 holeBefore:['Test hole before the filter','Pressure here has only the return duct behind it.'],holeAfter:['Test hole after the filter','The last spot before the blower. The deepest suction is here.'],holeBlower:['Test hole after the blower','Between the blower and the coil. The highest pressure is here.'],holeCoil:['Test hole after the coil','In the plenum. The coil has already used up some of the pressure.'],
 manometer:['Digital manometer','Reads the difference between two pressures, in inches of water.'],probeLow:['Static probe, return side','The tip faces into the air, and small holes around it feel only static pressure.'],probeHigh:['Static probe, supply side','The tip faces into the air, and small holes around it feel only static pressure.'],
 hood:['Flow hood','Catches all the air from a register and reads it in cubic feet per minute.']});
A.ROOMS.forEach((r,i)=>Object.assign(Rig.PARTS,{['branch'+(i+1)]:[`${r.name} branch`,'An 8 inch round pipe that feeds one room.'],['damper'+(i+1)]:[`${r.name} damper`,'A round blade in the pipe. The handle points the way the blade does: in line is open, across is closed.'],['handle'+(i+1)]:[`${r.name} damper handle`,'It points the way the blade does. In line with the pipe is open. Across the pipe is closed.'],['register'+(i+1)]:[`${r.name} register`,'Spreads the air into the room.']}));

/* ---------- prints ---------- */
const face=(g,px,w=600)=>{g.font=`${w} ${px}px Inter,Arial,sans-serif`};
P.blowerTable=()=>Rig.print(900,620,(g,w,h)=>{g.fillStyle='#f4f5f2';g.fillRect(0,0,w,h);g.fillStyle='#15202a';g.fillRect(0,0,w,84);g.fillStyle='#fff';face(g,44,800);g.fillText('BLOWER TABLE',30,58);face(g,28,600);g.textAlign='right';g.fillText('airflow in cfm',w-30,56);g.textAlign='left';
 const cols=[.2,.3,.4,.5,.6,.7,.8],rows=[['High',1],['Medium',.87],['Low',.75]];g.fillStyle='#15202a';face(g,29,700);g.fillText('External static pressure, inches of water',30,132);
 cols.forEach((p,i)=>{face(g,34,800);g.fillText('0.'+Math.round(p*10),215+i*96,188)});g.fillRect(30,204,w-60,4);
 rows.forEach(([n,s],j)=>{const y=262+j*76;if(j%2===0){g.fillStyle='#e2e7e6';g.fillRect(30,y-44,w-60,62)}g.fillStyle='#15202a';face(g,33,800);g.fillText(n,40,y);face(g,33,600);A.table(s,cols).forEach(([,q],i)=>g.fillText(q>300?Math.round(q/5)*5:'—',206+i*96,y))});
 face(g,27,600);g.fillStyle='#8c1d18';['Tested with no filter and no coil. So measure right','before and right after this cabinet. Rated at 0.5.'].forEach((t,i)=>g.fillText(t,30,500+i*38));},{roughness:.45});
const tag=(t,sub)=>Rig.print(640,150,(g,w,h)=>{g.fillStyle='#f3f5f4';g.fillRect(0,0,w,h);g.fillStyle='#0f2a3a';g.fillRect(0,0,16,h);let px=sub?62:74;face(g,px,800);px*=Math.min(1,(w-70)/g.measureText(t).width);face(g,px,800);g.textBaseline='middle';g.fillText(t,44,sub?54:h/2+4);if(sub){face(g,36,600);g.fillStyle='#4a6070';g.fillText(sub,44,112)}g.textBaseline='alphabetic'},{roughness:.5});
/** The number beside a test hole. */
P.port=n=>Rig.print(320,150,(g,w,h)=>{g.fillStyle='#f6f7f4';g.fillRect(0,0,w,h);g.fillStyle='#15202a';face(g,124,800);g.textAlign='center';g.textBaseline='middle';g.fillText(String(n),236,h/2+8);g.textAlign='left';g.textBaseline='alphabetic'},{roughness:.5});
/** The edge of a filter. Drawn to be turned a quarter turn, so the arrows cross the thin side and point the way the air goes. */
P.edge=(merv,size,wide=1)=>Rig.print(1500,66*wide,(g,w,h)=>{g.fillStyle='#e8e3d3';g.fillRect(0,0,w,h);g.fillStyle='#1d4f86';const k=Math.min(1.4,wide),s=wide*.8,half=20*.8+8*s;let x=40;face(g,40*k,800);const word=t=>{g.fillText(t,x,h/2+14*k);x+=g.measureText(t).width+30},arrow=()=>{x+=half;g.save();g.translate(x,h/2);g.beginPath();for(const [a,b] of [[0,-27*s],[half,-3*s],[8*s,-3*s],[8*s,27*s],[-8*s,27*s],[-8*s,-3*s],[-half,-3*s]])g.lineTo(a,b);g.fill();g.restore();x+=half+14};
 word(`${size}  MERV ${merv}`);arrow();if(wide>1){x+=10;word('CHANGE AT 0.50 IN.')}else arrow();x+=16;if(wide===1)word('AIR FLOW');while(x+2*half<w-20)arrow()},{roughness:.8});
/** A liquid crystal screen: one big number, a unit, and a line above. */
P.lcd=(w,h,o={})=>{let a='',b='',c='';const m=Rig.print(w,h,(g,W,H)=>{g.fillStyle=o.back||'#bccbb4';g.fillRect(0,0,W,H);g.fillStyle='#0f160e';g.textAlign='right';g.font=`800 ${H*.56}px "DM Mono",Menlo,monospace`;g.fillText(a,W*.735,H*.84);g.textAlign='left';face(g,H*.13,800);g.fillText(b,W*.755,H*.84);face(g,H*.17,800);g.fillText(c,W*.05,H*.22)},{roughness:.35});m.emissiveMap=m.map;m.emissive=new T.Color('#ffffff');m.emissiveIntensity=.34;return{m,set(x,y='',z=''){if(x===a&&y===b&&z===c)return;a=x;b=y;c=z;m.userData.redraw()}}};
/** A bright screen with up to three numbers side by side: [big, small, color]. */
P.airPanel=(title,w=960,h=400)=>{let v=[];const m=Rig.print(w,h,(g)=>{g.fillStyle='#08111a';g.fillRect(0,0,w,h);g.fillStyle='#8fb4c6';face(g,46,700);g.fillText(title,36,66);face(g,146,800);const room=(w-40)/Math.max(1,v.length),px=146*Math.min(1,...v.map(([a])=>(room-34)/(g.measureText(a).width||1)));v.forEach(([a,b,c],i)=>{const x=36+i*room;g.fillStyle=c||'#fff';face(g,px,800);g.fillText(a,x,236);g.fillStyle='#a9c0cc';face(g,44,600);g.fillText(b,x+4,320)})},{roughness:.4});m.emissiveMap=m.map;m.emissive=new T.Color('#ffffff');m.emissiveIntensity=.62;return{m,set(...x){if(JSON.stringify(x)===JSON.stringify(v))return;v=x;m.userData.redraw()}}};

/* ---------- sheet metal ---------- */
const QUIET={metal:.4,rough:.4,grain:[4,.012,.05,.03],streak:[.08,0,0,0],dirt:[.03,.02,0,0]},TIN=['galv',{...QUIET,color:'#dfe5e8',side:T.DoubleSide}],CLEAT=['galv',{...QUIET,color:'#b9c3c9'}],PIPE=['galv',{...QUIET,color:'#dbe1e4',metal:.6,side:T.DoubleSide}],PAINT=['paint',{color:'#a7b2b8'}],WHITE=['paint',{color:'#e6e9e6'}],LINER=['plastic',{color:'#a3abad',rough:.7}],MASTIC=['plastic',{color:'#8f979b',rough:.8}],PVC=['plastic',{color:'#e8ecec'}];
/** A sheet with a cross break: the shallow X that keeps flat duct from drumming. It faces +z. */
const sheet=(w,h,rise=.28)=>{const c=[0,0,rise],q=[[-w/2,-h/2,0],[w/2,-h/2,0],[w/2,h/2,0],[-w/2,h/2,0]],pos=[],nor=[],uv=[];for(let i=0;i<4;i++){const a=q[i],b=q[(i+1)%4],n=V(...b).sub(V(...a)).cross(V(...c).sub(V(...a))).normalize();for(const p of [a,b,c]){pos.push(...p);nor.push(n.x,n.y,n.z);uv.push(p[0]/w+.5,p[1]/h+.5)}}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex([...Array(12).keys()]);return g};
form.sheet=sheet;
/** Duct walls around a center, by outside size. `skip` leaves sides open. */
const walls=(k,x,y,z,w,h,d,skip='',m=TIN)=>{const on=s=>!skip.includes(s);if(on('F'))k.add(sheet(w,h),m,x,y,z+d/2);if(on('K'))k.add(sheet(w,h),m,x,y,z-d/2,[0,PI,0]);if(on('R'))k.add(sheet(d,h),m,x+w/2,y,z,[0,PI/2,0]);if(on('L'))k.add(sheet(d,h),m,x-w/2,y,z,[0,-PI/2,0]);if(on('T'))k.add(sheet(w,d),m,x,y+h/2,z,[-PI/2,0,0]);if(on('B'))k.add(sheet(w,d),m,x,y-h/2,z,[PI/2,0,0])};
/** The slip and drive joint between two lengths of duct: a flat frame around it. axis is the way the air goes. */
const joint=(k,axis,x,y,z,a,b,wide=1.1)=>{const t=.16,o={r:.05,s:1};if(axis==='x'){for(const s of [-1,1]){k.box(CLEAT,wide,t,b+.3,x,y+s*(a/2+.04),z,o);k.box(CLEAT,wide*.8,a+.7,t,x,y,z+s*(b/2+.05),o)}}else{for(const s of [-1,1]){k.box(CLEAT,t,wide,b+.3,x+s*(a/2+.04),y,z,o);k.box(CLEAT,a+.7,wide*.8,t,x,y,z+s*(b/2+.05),o)}}};
/** A duct that changes size along x. */
const taper=(l,h0,d0,h1,d1)=>{const p=(x,h,d)=>[[x,h/2,d/2],[x,-h/2,d/2],[x,-h/2,-d/2],[x,h/2,-d/2]],a=p(-l/2,h0,d0),b=p(l/2,h1,d1),pos=[],nor=[],uv=[],idx=[];for(let i=0;i<4;i++){const j=(i+1)%4,q=[a[i],a[j],b[j],b[i]],n=V(...q[1]).sub(V(...q[0])).cross(V(...q[3]).sub(V(...q[0]))).normalize(),k=pos.length/3;for(const r of q){pos.push(...r);nor.push(n.x,n.y,n.z);uv.push(0,0)}idx.push(k,k+1,k+2,k,k+2,k+3)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);return g};
/** Round at one end, square at the other, running along z. */
const boot=(r,w,h,l,n=40)=>{const pos=[],idx=[];for(let j=0;j<=n;j++){const f=j/n*PI*2,c=Math.cos(f),s=Math.sin(f),q=Math.min(w/2/Math.max(1e-6,Math.abs(c)),h/2/Math.max(1e-6,Math.abs(s)));for(let i=0;i<=5;i++){const t=i/5,e=t*t*(3-2*t);pos.push(c*(r+(q-r)*e),s*(r+(q-r)*e),l*t)}}for(let j=0;j<n;j++)for(let i=0;i<5;i++){const a=j*6+i,b=a+6;idx.push(a,b,a+1,b,b+1,a+1)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(pos.length/3*2),2));return g};
/** Round pipe with the bead and crimp at each joint and the lock seam down the back. */
const pipe=(k,x,z,y0,y1,r=4)=>{k.add(form.sleeve(r,Math.abs(y1-y0),.04,{seg:36}),PIPE,x,(y0+y1)/2,z);k.box(CLEAT,.3,Math.abs(y1-y0),.1,x,(y0+y1)/2,z-r-.02,{r:.03,s:1});for(const y of [y0,y1])k.ring(CLEAT,r+.03,.09,x,y,z,{seg:40,thin:6})};
/** A material of its own, so one part can get dirty without the rest. */
const own=(name,o)=>{const a=Rig.skin(name,o),m=a.clone();m.onBeforeCompile=a.onBeforeCompile;m.customProgramCacheKey=a.customProgramCacheKey;m.userData={...a.userData};return m};
const cage=(R,w,n=40)=>{if(form.cage)return form.cage(R,w,n);const L=[],b=form.plate([[0,0],[R*.17,R*.035,.1],[R*.2,R*.1],[R*.17,R*.055,.1],[0,R*.02]],w,{bevel:0,steps:3});for(let i=0;i<n;i++)L.push([b,new T.Matrix4().makeRotationZ(i/n*PI*2).multiply(new T.Matrix4().makeTranslation(R*.8,0,0))]);for(const z of [-w/2,w/2])L.push([new T.TorusGeometry(R*.99,R*.018,6,56),new T.Matrix4().makeTranslation(0,0,z)]);L.push([new T.CylinderGeometry(R*.97,R*.97,.06,56).rotateX(PI/2),new T.Matrix4()]);return form.merge(L).rotateY(PI/2)};
/** A mat of lint: soft and flat, thicker in some places, with a ragged rim. It lies in x y and stands up toward +z. */
const felt=(w,h,seed)=>{const r=Rig.rng(seed),N=46,M=46,g=new T.PlaneGeometry(h,w,N,M),p=g.attributes.position,W=Array.from({length:7},()=>[.7+r()*2.2,.7+r()*2.2,r()*6.28,.4+r()*.6]);for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),e=Math.min(1,Math.min(h/2-Math.abs(x),w/2-Math.abs(y))/.9);let b=0;for(const [a,c,f,k] of W)b+=k*Math.sin(x*a+f)*Math.sin(y*c+f*2);p.setXYZ(i,x*(1-.02*r()),y*(1-.02*r()),e*(.42+.1*b+.34*r()*r()))}g.computeVertexNormals();return g};
/** A pleated filter, or a flat fiberglass one. It stands in the y z plane and air goes toward +x. Gives back what changes when it gets dirty. */
G.pleated=(k,o={})=>{const {s=20,deep=1,kind='m8',size='20×20×1'}=o,F=A.FILTERS[kind],n=kind==='glass'?0:deep>1?26:34,frame=['paper',{color:kind==='glass'?'#c9b48c':'#e7e1cf'}],t=deep*.86,tint={glass:'#7fb4d6',m8:'#eef1f0',m11:'#e4ecf2',m13:'#f6f4ec',m13deep:'#f6f4ec'}[kind],media=own('media',{color:tint,side:T.DoubleSide});
 for(const e of [-1,1]){k.box(frame,t,.5,s,0,e*(s/2-.25),0,{r:.04,s:1});k.box(frame,t,s,.5,0,0,e*(s/2-.25),{r:.04,s:1})}
 if(n){const w=(s-1)/n,z=[];for(let i=0;i<n;i++)z.push([0,0,-(s-1)/2+w*(i+.5)]);const v=form.plate([[-w/2,-t*.42],[0,t*.42],[w/2,-t*.42],[w/2-.07,-t*.42],[0,t*.42-.12],[-w/2+.07,-t*.42]],s-1,{bevel:0});v.applyMatrix4(new T.Matrix4().set(0,1,0,0,0,0,1,0,1,0,0,0,0,0,0,1));k.many(media,v,z)}else k.box(media,t*.7,s-1,s-1,0,0,0,{r:.05,s:1});
 // The wire on the leaving side holds the pleats up against the air
 const wire=[];for(let i=1;i<10;i++){wire.push([t*.5,-s/2+i*s/10,0,0,0,0,1,1,1]);}k.many('steel',form.box(.045,.045,s-1,.01,1),wire);k.many('steel',form.box(.045,s-1,.045,.01,1),wire.map(q=>[t*.5+.03,0,q[1]]));
 for(const y of [-s/6,s/6])k.box(frame,.05,.7,s-.6,-t*.5,y,0,{r:.01,s:1});const wide=deep>1?3:1,edge=P.edge(F.merv,size,wide);for(const e of [1,-1])k.print(edge,s-1,.8*wide,0,0,e*(s/2+.012),e>0?[0,0,-PI/2]:[0,PI,PI/2]);return{media,clean:new T.Color(tint)}};

/* ---------- where things are, in inches ---------- */
const X=[25,47,81,102],YT=67,YR=30,ZR=13,HOLES={before:[-23.5,17,11.3,PI/2],after:[-10.75,17,11.1,PI/2],blower:[4.5,33.5,10.65,0],coil:[-4.2,61.5,10.15,0]};   // x, y, z, and which way the probe tip turns to face the air
const FLEX=[[102,49,0],[102.5,40,-1],[110,32,-7],[123,32,-9],[132,22,-7],[124,9.5,-4],[111,8,-2],[103.5,15,-1],[102,24,1],[102,30,6.5]];
function machine(){return Rig.gear((k,part)=>{
 const refs={dampers:[],plugs:{}};
 /* return side */
 const rd=part('returnDrop');rd.group.userData.eye=[-30,42,11];walls(rd,-30,68,0,22,22,22,'F');walls(rd,-30,43.5,0,8,27,22,'TB');walls(rd,-26,17,0,16.4,24,22,'R');joint(rd,'y',-30,56.8,0,8.2,22);joint(rd,'y',-30,30.2,0,8.2,22);joint(rd,'x',-18.4,17,0,24,22,.9);
 for(const s of [-1,1])rd.box(CLEAT,.9,22,.9,-30+s*10.6,68,10.7,{r:.05,s:1});
 for(const [x,y] of [[-37,3.2],[-20.5,3.2]])for(const z of [-9,9])rd.box('powder',1.6,3.6,1.6,x+2,y-1.2,z,{r:.1});
 const sw=part('blowerSwitch',-30,31.4,11.2);sw.box('galv',5,7.6,.5,0,.7,0,{r:.2});sw.box(['paint',{color:'#dfe3e2'}],4.6,7.2,.2,0,.7,.32,{r:.25});sw.print(Rig.print(460,150,(g,w,h)=>{g.fillStyle='#dfe3e2';g.fillRect(0,0,w,h);g.fillStyle='#17232c';face(g,86,800);g.textAlign='center';g.fillText('BLOWER',w/2,104);g.textAlign='left'},{roughness:.5}),4.1,1.34,0,3.36,.44);sw.box(['plastic',{color:'#f7f8f7'}],1.7,3.2,.3,0,-.1,.5,{r:.12});const tg=sw.at(0,0,.5);tg.group.userData.keep=true;refs.toggle=tg.group;tg.box(['plastic',{color:'#c8281e'}],.46,.95,.8,0,0,.2,{r:.1});tg.group.rotation.x=-.45;
 const gr=part('returnGrille',-30,68,11.2);gr.add(form.plate(form.rect(22.4,22.4,.5),.3,{holes:[form.rect(19.6,19.6,.2)],bevel:.12}),WHITE,0,0,0);const lv=[];for(let i=0;i<34;i++)lv.push([0,-9.6+i*.58,-.35,.75,0,0]);gr.many(WHITE,form.box(19.7,.05,.85,.02,1),lv);for(const x of [-6.6,0,6.6])gr.box(WHITE,.12,19.6,.7,x,0,-.5,{r:.02,s:1});for(const x of [-1,1])for(const y of [-1,1])gr.add(form.screw(.2),WHITE,x*10.4,y*10.4,.15,'z');
 /* filter rack: open at the front so the filter slides out */
 const fr=part('filterRack');for(const s of [-1,1]){fr.box(CLEAT,5.2,.14,22,-15.2,17+s*11.2,0,{r:.03,s:1});fr.box(CLEAT,.7,.7,22,-14.9,17+s*10.6,0,{r:.04,s:1});fr.box(CLEAT,.7,.7,22,-12.6,17+s*10.6,0,{r:.04,s:1});fr.box(CLEAT,5.2,.6,.6,-15.2,17+s*11,10.8,{r:.05,s:1})}fr.box(CLEAT,5.2,22.4,.14,-15.2,17,-11,{r:.03,s:1});walls(fr,-10.7,17,0,3.9,21.6,21.6,'LR');joint(fr,'x',-12.4,17,0,21.6,21.6,.5);joint(fr,'x',-8.95,17,0,21.6,21.6,.5);
 const fd=part('filterDoor',-15.2,17,11.35);fd.group.userData.out=[0,0,14];fd.add(sheet(5.4,22.6,.2),TIN,0,0,.1);fd.box('foam',4.9,.4,.3,0,10.8,-.08,{r:.1,s:1});fd.box('foam',4.9,.4,.3,0,-10.8,-.08,{r:.1,s:1});for(const e of [-1,1])fd.box(CLEAT,.4,22.6,.34,e*2.6,0,0,{r:.06,s:1});for(const y of [-9.4,9.4]){fd.cyl('brass',.42,.5,0,y,.42,{axis:'z',seg:8,bevel:.08})}fd.print(tag('FILTER','20×20×1, arrow toward blower'),4.3,1.01,0,3.4,.36);fd.tube('powder',[[0,-2.4,.3],[0,-2.4,1.1],[0,1.2,1.1],[0,1.2,.3]],.2,{bend:.4,seg:10});
 const fl=part('filter',-13.75,17,0);fl.group.userData.out=[0,0,26];refs.filter=G.pleated(fl);
 /* blower cabinet */
 const cb=part('blowerCab');for(const [x,y,z,w,h,d] of [[8.7,17,0,.12,30,22],[0,17,-10.95,17.5,30,.12]]){cb.box(PAINT,w,h,d,x,y,z,{r:.04,s:1});cb.box(LINER,w>1?16.6:.3,29,w>1?.3:21,x-(w>1?0:.25),y,z+(w>1?.25:0),{r:.04,s:1})}
 cb.add(form.plate(form.rect(22,30,.1),.12,{bevel:.03,holes:[form.rect(20.6,20.6,.2)]}),PAINT,-8.7,17,0,[0,PI/2,0]);cb.box(PAINT,17.5,.14,22,0,2,0,{r:.04,s:1});cb.add(form.plate(form.rect(17.5,22,.1),.12,{bevel:.03,holes:[form.rect(15.4,19,.3)]}),PAINT,0,32,0,[PI/2,0,0]);
 for(const s of [-1,1])cb.box(PAINT,1,30,.5,s*8.2,17,10.75,{r:.08});for(const y of [2.6,31.4])cb.box(PAINT,17.5,1.1,.5,0,y,10.75,{r:.08});for(const x of [-7,7])for(const z of [-9,9])cb.cyl('rubber',1,1.7,x,.95,z,{seg:18});
 cb.add(form.plate(form.rect(16.8,21,.1),.12,{bevel:.02,holes:[form.rect(10.2,8.6,.2,0,2.6)]}),'galv',0,25,0,[PI/2,0,0]);
 const dr=part('blowerDoor',0,17,11.1);dr.group.userData.out=[0,0,22];dr.box(PAINT,15.4,27.6,.24,0,0,0,{r:.1});dr.box(PAINT,14,26,.12,0,0,.14,{r:.06});for(const x of [-4.6,4.6]){dr.box('plastic',2.6,.8,.5,x,12.2,.3,{r:.2})}for(const x of [-1,1])for(const y of [-1,1])dr.add(form.screw(.18),'steel',x*7.1,y*13.2,.16,'z');dr.print(P.blowerTable(),10.6,7.3,0,5.6,.22);dr.print(tag('MODULAR BLOWER','2 tons  800 cfm at 0.5'),7.4,1.74,0,-9.8,.22);
 /* blower: housing, wheel, motor */
 const bw=part('blower',0,16,-.6);bw.group.userData.eye=[4,0,3];const q=.93,sp=[];for(let i=0;i<=44;i++){const f=i/44,a=-PI*.5+f*PI*1.5,r=(6.1+f*2.4)*q;sp.push([-Math.cos(a)*r,Math.sin(a)*r])}
 const shell=[...sp,[-.4,9],[8.5*q,9],[8.5*q,2]];for(const x of [-4.7,4.7]){bw.add(form.plate(shell,.09,{bevel:.02,holes:[[0,0,4.5]]}),'galv',x,0,0,[0,PI/2,0]);bw.add(new T.TorusGeometry(4.55,.24,8,48).rotateY(PI/2),'galv',x*1.01,0,0)}
 for(let i=0;i<sp.length-1;i++){const [a,b]=sp[i],[c,d]=sp[i+1],l=Math.hypot(c-a,d-b);bw.box('galv',9.4,.08,l*1.08,0,(b+d)/2,-(a+c)/2,{r:.01,s:1,rot:[Math.atan2(d-b,c-a),0,0]})}bw.box('galv',9.4,7,.08,0,5.5,-8.5*q,{r:.01,s:1});
 const wh=part('blowerWheel',0,16,-.6);wh.group.userData.spin=1;wh.add(cage(4.9,8.8),['steel',{color:'#b6bec3',side:T.DoubleSide}]);wh.cyl('steel',.25,11.6,0,0,0,{axis:'x'});
 const mo=part('blowerMotor',0,16,-.6);mo.lathe('enamel',[[0,1.9],[1,1.85,.3],[2.3,1.6,.4],[2.4,1.2,.1],[2.4,-1.6,.1],[2.3,-1.9,.4],[1,-2.1,.3],[0,-2.1]],5.4,0,0,{seg:36,axis:'x'});for(let i=0;i<3;i++){const f=i*2.094+.5;mo.box('steel',.12,3.1,.7,4.9,Math.cos(f)*3.6,Math.sin(f)*3.6,{r:.02,s:1,rot:[f,0,0]})}
 k.wire(['rubber',{color:'#c9b23a',rough:.5}],[[6.6,15,1.5],[7.4,17,4],[7.2,21,7.5],[6.4,24.6,8.4]],.08);k.wire(['rubber',{color:'#b5372e',rough:.5}],[[6.6,14.8,1.8],[7.6,16.6,4.6],[7.5,21,8],[6.7,24.6,8.8]],.08);
 /* collar, coil box, coil */
 const co=part('collar');walls(co,0,33.6,0,17,3.2,21,'TB');joint(co,'y',0,32.2,0,17,21,.6);joint(co,'y',0,35,0,17,21,.6);
 const cs=part('coilCase');for(const s of [-1,1]){cs.box(PAINT,.12,22,21,s*8.7,46.2,0,{r:.04,s:1});cs.box(LINER,.3,21,20,s*8.45,46.2,0,{r:.04,s:1});cs.box(PAINT,1,22,.5,s*8.2,46.2,10.25,{r:.08})}cs.box(PAINT,17.5,22,.12,0,46.2,-10.45,{r:.04,s:1});cs.box(LINER,16.6,21,.3,0,46.2,-10.2,{r:.04,s:1});for(const y of [35.6,56.8])cs.box(PAINT,17.5,1,.5,0,y,10.25,{r:.08});
 const cd=part('coilDoor',0,46.2,10.6);cd.group.userData.out=[0,0,20];cd.box(PAINT,15.4,20,.24,0,0,0,{r:.1});cd.box(PAINT,14,18.4,.12,0,0,.14,{r:.06});for(const [x,y,r] of [[5.4,3.4,1.05],[5.4,.6,.62],[3.2,-8.4,.8]])cd.cyl('rubber',r,.4,x,y,.2,{axis:'z',seg:24});cd.print(tag('COOLING COIL','Air goes up through it'),6.6,1.55,-2.6,6.6,.22);
 const ev=part('evaporator',0,37,0);ev.group.userData.eye=[0,9,8];const len=15.6,lean=.36,dep=16.4,rows=12,gap=len/rows,fin=refs.fin=own('fins',{axis:'z',pitch:150});refs.finClean=fin.color.clone();for(const s of [-1,1]){const b=ev.at(s*3.7,8.6,0,[0,0,s*lean]);b.box(fin,2.3,len,dep,0,0,0,{r:.02,s:1});for(const z of [-dep/2,dep/2])b.box('galv',2.8,len+.4,.08,0,0,z,{r:.02,s:1});const U=[];for(let c=0;c<3;c++)for(let i=0;i<rows/2;i++)for(const e of [1,-1]){const y=-len/2+gap*(2*i+1)+(c%2?gap*.5:0)-(e<0?gap:0);if(y-gap/2<-len/2||y+gap/2>len/2)continue;U.push([(c-1)*.74,y,e*(dep/2+.04),e>0?0:PI,0,PI/2])}b.many('copper',new T.TorusGeometry(gap/2,.17,7,12,PI).applyMatrix4(new T.Matrix4().set(0,0,1,0,1,0,0,0,0,1,0,0,0,0,0,1)),U.map(u=>[u[0],u[1],u[2],0,u[3],0]))}
 /* The cold line leaves from a header on each slab, and the liquid comes in through a small metering body with one thin tube for each circuit */
 for(const s of [-1,1]){const b=ev.at(s*3.7,8.6,0,[0,0,s*lean]);b.tube('copper',[[s*.74,-6.6,9.25],[s*.74,s>0?5.2:-1.6,9.25]],.36,{seg:14});for(const y of s>0?[-5.2,-1.3,2.6]:[-5.2,-2.6])b.tube('copper',[[s*.74,y,9.2],[s*.74,y,8.2]],.19,{seg:10})}
 ev.tube('copper',[[-6.2,2.55,9.25],[-6.2,1.75,9.25],[6.2,1.75,9.25],[6.2,2.55,9.25]],.3,{bend:.5,seg:12});
 ev.cyl('brass',.42,1.1,5.4,9.3,9.3,{seg:6,bevel:.06});ev.cyl('brass',.3,.7,5.4,10.1,9.3,{seg:18,bevel:.05});for(const [x,y] of [[4.2,8.1],[1.2,14.2],[-2.2,12.2]])ev.tube('copper',[[5.4,10.3,9.3],[5.0+x*.02,11.2+(y-8)*.35,9.85],[x+.8,y+.4,9.6],[x,y,8.3]],.08,{soft:true,seg:7});
 ev.add(form.plate([[-1.1,0],[1.1,0],[1.1,.2],[-1.1,.2]],dep+.3,{bevel:.02}),'galv',0,15.9,0);
 const tri=form.plate([[-5.3,1.2],[5.3,1.2],[.5,15.6],[-.5,15.6]],.1,{bevel:.02});ev.add(tri,'glass',0,0,dep/2+.02);ev.add(tri,'galv',0,0,-dep/2-.02);
 const lint=part('lint',0,37,0);lint.group.userData.keep=true;refs.lint=lint.group;for(const s of [-1,1])lint.at(s*3.7,8.6,0,[0,0,s*lean]).add(felt(len-.5,dep-.3,s+7),['cloth',{color:'#77716a',rough:1,side:T.DoubleSide}],-s*1.16,0,0,[0,-s*PI/2,0]);lint.group.visible=false;
 const pn=part('drainPan',0,36.6,0);const PB=['plastic',{color:'#23282b'}];pn.add(form.plate(form.rect(16.4,19.6,.8),.2,{bevel:.06,holes:[form.rect(6.4,14,.6)]}),PB,0,0,0,[PI/2,0,0]);for(const [w,d,x,z] of [[16.4,.2,0,9.7],[16.4,.2,0,-9.7],[.2,19.6,8.1,0],[.2,19.6,-8.1,0],[6.6,.2,0,7],[6.6,.2,0,-7],[.2,14,3.3,0],[.2,14,-3.3,0]])pn.box(PB,w,1.5,d,x,.7,z,{r:.05,s:1});
 /* lines and drain go around the right side */
 const ln=part('lines');ln.tube('copper',[[5.4,46.8,9.3],[5.4,46.8,14],[11.6,46.8,14],[11.6,46.8,-15],[11.6,2,-15]],.1875,{bend:1.4});ln.tube('copper',[[2.98,49.6,9.25],[5.4,49.6,9.25],[5.4,49.6,12.2]],.4375,{bend:.9});ln.tube('foam',[[5.4,49.6,11.4],[5.4,49.6,15.6],[13.4,49.6,15.6],[13.4,49.6,-17],[13.4,2,-17]],.86,{bend:2.2,seg:18});
 const dn=part('drain');dn.tube(PVC,[[3.2,37.8,9],[3.2,37.8,13],[10.6,37.8,13],[10.6,33.6,13],[12.6,33.6,13],[12.6,36,13],[14.8,36,13],[14.8,1.2,13]],.52,{bend:.6});for(const [x,y] of [[10.6,37.8],[10.6,33.6],[12.6,33.6],[12.6,36],[14.8,36]])dn.ball(PVC,.68,x,y,13,{seg:14});
 /* plenum and trunk */
 const pl=part('plenum');walls(pl,0,67,0,17,20,20,'B');joint(pl,'y',0,57.4,0,17,20);const tr=part('trunk');tr.group.userData.eye=[34,67,9];for(const [a,b] of [[8.6,33],[33,57]])walls(tr,(a+b)/2,YT,0,b-a,8,18,'LR');joint(tr,'x',9.1,YT,0,8,18);joint(tr,'x',33,YT,0,8,18);joint(tr,'x',57,YT,0,8,18);
 const rc=part('reducer');rc.add(taper(9,8,18,8,9),TIN,61.5,YT,0);joint(rc,'x',66,YT,0,8,9);for(const [a,b] of [[66,91],[91,112]])walls(tr,(a+b)/2,YT,0,b-a,8,9,b>111?'L':'LR');joint(tr,'x',91,YT,0,8,9);joint(tr,'x',111.8,YT,0,8,9,.7);
 A.ROOMS.forEach((r,i)=>{const x=X[i],d=i>1?9:18;tr.print(tag(r.name.toUpperCase()),9.4,2.2,x,YT,d/2+.34)});
 /* stand */
 const st=part('stand');for(const x of [36,91.5]){const w=x>60?9:14;for(const s of [-1,1]){st.box('galv',1.6,60.6,1.6,x,31.5,s*w,{r:.1,s:1});st.box('galv',1.6,1.6,14,x,1.2,s*(w-1),{r:.1,s:1});for(let i=0;i<14;i++)st.box(['plastic',{color:'#20272c'}],.6,1.1,.06,x,5+i*4.1,s*w+.8,{r:.1,s:1})}st.box('galv',1.6,1.6,w*2+3,x,62,0,{r:.1,s:1})}
 /* four branches */
 A.ROOMS.forEach((r,i)=>{const x=X[i],n=i+1,b=part('branch'+n);b.group.userData.eye=[x,41,4];b.add(form.lathe([[5.3,0],[4.05,.9,.4],[4.05,3]],{seg:36}),PIPE,x,YT-4-3,0,[0,0,0]);b.ring(MASTIC,4.5,.34,x,YT-4.2,0,{seg:36,thin:8});pipe(b,x,0,60.4,49);
  if(i<3){pipe(b,x,0,49,39);b.tube(PIPE,[[x,39.4,0],[x,YR,0],[x,YR,8]],4.02,{bend:7,seg:32,steps:12,caps:false});for(let j=0;j<=4;j++){const f=j/4*PI/2;b.ring(CLEAT,4.06,.1,x,YR+7-Math.sin(f)*7,7-Math.cos(f)*7,{seg:36,thin:6,rot:[f,0,0]})}}
  b.add(boot(4.02,12,6,4.6),PIPE,x,YR,8);
  if(i===3){const fx=part('flex');fx.group.userData.eye=[122,20,-2];const S=form.sweep(FLEX,300),t=form.tube(S,d=>5.1+.2*Math.sin(d*PI),{seg:20});t.computeVertexNormals();fx.add(t,['foil',{color:'#c3cace',rough:.4,grain:[5,.3,.15,.08]}]);for(const [y,z,rot] of [[48.6,0,0],[YR,6.4,PI/2]])fx.ring(['plastic',{color:'#1c2226'}],5.2,.26,102,y,z,{seg:36,thin:6,rot:[rot,0,0]})}
  // Damper: a blade on a rod, and a handle on the front that turns with it
  const d=part('damper'+n,x,54.5,0);d.group.userData.eye=[0,0,5];d.box(CLEAT,1.9,3.2,.12,0,-.5,4.12,{r:.1,s:1});const turn=part('handle'+n,x,54.5,0);turn.group.userData.eye=[0,1,5];turn.group.userData.keep=true;turn.group.userData.rest0={z:PI/2};refs.dampers.push(turn.group);turn.add(form.lathe([[0,.05],[3.86,.05,.04],[3.86,-.05,.04],[0,-.05]],{seg:36}),['galv',{color:'#dfe5e8'}],0,0,0,[0,0,PI/2]);turn.cyl('steel',.19,9.6,0,0,.3,{axis:'z'});turn.box(['gloss',{color:'#e0a21b'}],.62,4.4,.16,0,1.3,4.75,{r:.07});turn.cyl('brass',.42,.34,0,0,4.94,{axis:'z',seg:6,bevel:.06});
  const g=part('register'+n,x,YR,ZR);g.add(form.plate(form.rect(14.2,8.2,.5),.28,{holes:[form.rect(12,6,.15)],bevel:.12}),WHITE,0,0,-.2);const v=[];for(let j=0;j<23;j++)v.push([-5.7+j*.518,0,-.42,0,(j-11)*.05,0]);g.many(WHITE,form.box(.055,5.96,.62,.02,1),v);g.box(WHITE,12,.1,.5,0,0,-.7,{r:.02,s:1});for(const s of [-1,1])g.add(form.screw(.2),WHITE,s*6.55,0,-.06,'z')});
 /* test holes with their plugs */
 [['holeBefore','before'],['holeAfter','after'],['holeBlower','blower'],['holeCoil','coil']].forEach(([n,h],i)=>{const [x,y,z]=HOLES[h],p=part(n,x,y,z);p.print(P.port(i+1),3.2,1.5,.8,0,.03);const q=p.at(0,0,0);q.group.userData.keep=true;refs.plugs[h]=q.group;q.lathe(['plastic',{color:'#e5542b',rough:.5}],[[0,.34],[.5,.3,.12],[.62,.06,.05],[.62,-.04],[0,-.04]],0,0,.04,{seg:28,axis:'z'});p.ring('steel',.72,.07,0,0,.04,{axis:'z',seg:28,thin:6})});
 return refs})}

/* ---------- instruments ---------- */
G.manometer=()=>{const s=P.lcd(520,250),g=Rig.gear(k=>{k.box(['plastic',{color:'#1b2024'}],3.9,7.6,1.5,0,0,0,{r:.42});k.box(['plastic',{color:'#e3a521'}],3.5,7.2,1.5,0,0,.07,{r:.4});k.box(['plastic',{color:'#14181b'}],3.1,2.1,.2,0,1.9,.78,{r:.16});k.print(s.m,2.75,1.32,0,1.9,.89);for(const [x,y,w,c] of [[-.95,-.2,.8,'#cf3a2a'],[0,-.2,.8,'#3c464d'],[.95,-.2,.8,'#3c464d'],[-.95,-1.2,.8,'#3c464d'],[0,-1.2,.8,'#3c464d'],[.95,-1.2,.8,'#3c464d']])k.box(['plastic',{color:c}],w,.6,.2,x,y,.82,{r:.12});
  k.print(tag('STATIC PRESSURE'),2.6,.6,0,-2.5,.835);for(const [x,c] of [[-.95,'#2467c9'],[.95,'#cf2f28']]){k.cyl('chrome',.17,.9,x,4.1,0,{bevel:.05});k.cyl('chrome',.23,.16,x,4.3,0);k.cyl(['plastic',{color:c}],.36,.2,x,3.85,0)}});g.userData.set=s.set;s.set('0.00','in. w.c.');g.userData.ports={low:V(-.95/12,4.5/12,0),high:V(.95/12,4.5/12,0)};return g};
/** A static pressure tip: a magnet that holds to the duct, a steel tube through the hole, and a tip that turns to face the air. */
G.staticTip=c=>Rig.gear(k=>{k.lathe(['plastic',{color:c}],[[0,.5],[.42,.5,.1],[.62,.3,.1],[.62,0,.05],[0,0]],0,0,0,{seg:28,axis:'z'});k.tube('chrome',[[0,0,1.2],[0,0,-3.4],[0,-1.75,-3.4]],.13,{bend:.7,seg:12});k.cyl('chrome',.2,.18,0,0,.95,{axis:'z'});k.lathe('chrome',[[0,.3],[.1,.18,.05],[.13,0],[0,0]],0,-1.75,-3.4,{seg:14,axis:'-y'});for(let i=0;i<4;i++)k.cyl(['plastic',{color:'#111'}],.03,.29,0,-1.3,-3.4,{rot:[PI/2,i*PI/4,0],seg:8})});
/** A flow hood: a cloth cone that catches the air, and a meter with two handles. It is held against a register that faces +z. */
G.flowHood=()=>{const s=P.lcd(560,280,{back:'#c4d3c0'}),cone=(a,b,l)=>taper(l,a,a,b,b);const g=Rig.gear(k=>{k.add(cone(16.5,10,15),['cloth',{color:'#2d6a8f',side:T.DoubleSide}],0,0,7.6,[0,-PI/2,0]);for(const [x,y] of [[-1,-1],[1,-1],[1,1],[-1,1]])k.tube('aluminum',[[x*8.2,y*8.2,.2],[x*5,y*5,15]],.16,{seg:8});for(const s of [-1,1]){k.box('foam',17.2,.7,.7,0,s*8.3,.1,{r:.2});k.box('foam',.7,17.2,.7,s*8.3,0,.1,{r:.2})}
  k.box(['plastic',{color:'#20272c'}],10.8,10.8,3.4,0,0,16.6,{r:.5});k.box(['plastic',{color:'#e6e9e8'}],9.4,5.8,1.2,0,1.3,18.6,{r:.3});k.box(['plastic',{color:'#12171a'}],7.2,3.9,.2,0,1.5,19.22,{r:.14});k.print(s.m,6.5,3.25,0,1.5,19.34);for(let i=0;i<4;i++)k.box(['plastic',{color:i?'#4b565d':'#2d9c5e'}],1.1,.7,.24,-2.4+i*1.6,-1,19.24,{r:.14});for(const s of [-1,1])k.tube('rubber',[[s*5.2,-3.6,17],[s*7.8,-3.6,17.4],[s*7.8,3.6,17.4],[s*5.2,3.6,17]],.5,{bend:1.4,seg:12})});g.userData.set=s.set;s.set('0','cfm');return g};
/** Soft tubing between two moving ends, in feet. */
const tubing=(c,r=.012,lift=.13)=>{const g=new T.Group(),mat=Rig.skin('rubber',{color:c,rough:.4});let m=null;g.reach=(a,b,out)=>{const d=a.distanceTo(b),side=b.x>a.x?1:-1,mid=a.clone().lerp(b,.5);mid.y=Math.min(a.y-.2,b.y)-.04-d*.1;mid.z=Math.max(a.z,b.z)+.1+d*.03;mid.x+=side*.1;const geo=form.tube([a,a.clone().add(V(0,lift*.7,0)),a.clone().add(V(side*.16,lift,.05)),a.clone().add(V(side*.34,lift-.16,.1)),mid,b.clone().addScaledVector(out,.3).lerp(mid,.12),b.clone().addScaledVector(out,.1),b],r,{soft:true,steps:54,seg:8});if(m){m.geometry.dispose();m.geometry=geo}else{m=new T.Mesh(geo,mat);m.castShadow=g.shade!==false;g.add(m)}};g.dim=on=>{g.shade=!on;if(m)m.castShadow=!on};return g};

/* ---------- air you can see ---------- */
/** Streaks that ride along paths. Every path is a list of stations {p:[x,y,z],u:[..],v:[..],k,t}: the middle of the duct, half its width and half its height as vectors, a name for the speed there, and 0 or 1 for the two temperatures.
    set({speeds:[{k:fpm}...],flows:[...],temps:[t0,t1],go}) and step(dt) keep it moving. A streak covers the same time everywhere, so it is long where the air is quick and short where it is slow. */
G.wind=(paths,o={})=>{const N=112,M=240,R=paths.length,n=o.n||340,E=6,rnd=Rig.rng(o.seed||4),data=new Float32Array(N*R*3*4),tex=new T.DataTexture(data,N,R*3,T.RGBAFormat,T.FloatType);tex.minFilter=tex.magFilter=T.NearestFilter;
 const dense=paths.map(S=>{const c=new T.CatmullRomCurve3(S.map(s=>V(...s.p)),false,'centripetal'),out=[],L=S.length-1;let last=null,run=0;for(let i=0;i<=M;i++){const f=i/M*L,j=Math.min(L-1,Math.floor(f)),t=f-j,p=c.getPoint(i/M),mixv=k=>S[j][k].map((a,q)=>a+(S[j+1][k][q]-a)*t);if(last)run+=p.distanceTo(last);last=p;out.push({p,d:run,u:mixv('u'),v:mixv('v'),j,t,warm:S[j].t+(S[j+1].t-S[j].t)*t})}return out});
 const pos=[],a=[],e=[],idx=[];for(let i=0;i<n;i++){const d=[rnd()*2-1,rnd()*2-1,rnd(),rnd()],at=a.length/4;for(let j=0;j<=E;j++)for(const s of [-1,1]){pos.push(0,0,0);a.push(...d);e.push(j/E,s)}for(let j=0;j<E;j++){const q=at+j*2;idx.push(q,q+1,q+2,q+1,q+3,q+2)}}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('d',new T.Float32BufferAttribute(a,4));g.setAttribute('e',new T.Float32BufferAttribute(e,2));g.setIndex(idx);
 const pad=v=>[...v,...Array(8)].slice(0,8).map(x=>x??0),ramp=Rig.flow(form.cyl(1,1),{}).material.uniforms.ramp,u={way:{value:tex},ramp,ph:{value:pad([])},len:{value:pad([])},cum:{value:pad([])},w:{value:o.size||.016},a:{value:o.alpha??.8},t0:{value:75},t1:{value:75},go:{value:1}};
 const m=new T.Mesh(g,new T.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,defines:{N:N+'.',R},
  vertexShader:`attribute vec4 d;attribute vec2 e;uniform highp sampler2D way;uniform float ph[8],len[8],cum[8],w,t0,t1,go;varying vec4 k;
   vec4 at(float s,int r){float f=clamp(s*(N-1.),0.,N-1.001),i=floor(f);return mix(texelFetch(way,ivec2(int(i),r),0),texelFetch(way,ivec2(int(i)+1,r),0),f-i);}
   vec4 spot(float s,int p){vec4 c=at(s,p*3);return vec4(c.xyz+at(s,p*3+1).xyz*d.x+at(s,p*3+2).xyz*d.y,c.w);}
   void main(){int p=0;for(int i=0;i<R;i++){if(d.w>=cum[i])p=i+1;}if(p>=R)p=R-1;float s=fract(ph[p]+d.z),q=s-e.x*len[p];vec4 a=spot(max(q,0.),p),b=spot(min(max(q,0.)+.006,1.),p),c=spot(max(max(q,0.)-.006,0.),p);
    vec4 m=modelViewMatrix*vec4(a.xyz,1.);vec3 t=(modelViewMatrix*vec4(b.xyz-c.xyz,0.)).xyz;t/=max(length(t),1e-5);vec3 y=cross(t,normalize(m.xyz));y/=max(length(y),1e-4);m.xyz+=y*e.y*w*2.3*(1.-.55*e.x);k=vec4(e.x,e.y,mix(t0,t1,a.w),step(0.,q)*smoothstep(0.,.05,s)*(1.-smoothstep(.93,1.,s))*step(.01,go));gl_Position=projectionMatrix*m;}`,
  fragmentShader:`uniform sampler2D ramp;uniform float a;varying vec4 k;void main(){// Room air is haze, as in Rig.breeze: only warm and cold air take a color
   vec3 c=mix(vec3(.74,.84,.88),texture2D(ramp,vec2(clamp(k.z/230.,.002,.998),.5)).rgb,smoothstep(3.,22.,abs(k.z-74.)));gl_FragColor=vec4(c,a*k.w*smoothstep(0.,.22,k.x)*(1.-k.x)*pow(1.-k.y*k.y,2.)*.95);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
  }`}));
 m.userData={keep:true,flow:true,ghost:true,loose:true,shell:true};m.raycast=()=>{};m.frustumCulled=false;m.renderOrder=8;const life=paths.map(()=>1),scale=o.slow||.3;   // slowed to about a third so an eye can follow it
 m.set=v=>{if(v.temps){u.t0.value=v.temps[0];u.t1.value=v.temps[1]}if(v.go!==undefined)u.go.value=v.go;if(v.alpha!==undefined)u.a.value=v.alpha;
  if(v.speeds){const per=o.perFoot||12;dense.forEach((S,r)=>{const W=v.speeds[r],K=paths[r],sp=s=>{const a=W[K[s.j].k]??300,b=W[K[s.j+1].k]??300;return Math.max(25,a+(b-a)*s.t)*per/60*scale};let t=0;const T0=[0];for(let i=1;i<S.length;i++){t+=(S[i].d-S[i-1].d)/((sp(S[i])+sp(S[i-1]))/2);T0.push(t)}life[r]=t;let i=0;for(let c=0;c<N;c++){const want=c/(N-1)*t;while(i<S.length-2&&T0[i+1]<want)i++;const f=Math.min(1,(want-T0[i])/Math.max(1e-6,T0[i+1]-T0[i])),A0=S[i],B0=S[i+1],l=(a,b)=>a+(b-a)*f,row=q=>(q*N+c)*4;
     data.set([l(A0.p.x,B0.p.x),l(A0.p.y,B0.p.y),l(A0.p.z,B0.p.z),l(A0.warm,B0.warm)],row(r*3));data.set([...A0.u.map((q,z)=>l(q,B0.u[z])),0],row(r*3+1));data.set([...A0.v.map((q,z)=>l(q,B0.v[z])),0],row(r*3+2))}u.len.value[r]=(o.tail||.16)/t});tex.needsUpdate=true}
  if(v.flows){const w=v.flows.map((q,i)=>Math.max(0,q)*life[i]),sum=w.reduce((a,b)=>a+b,0)||1;let c=0;w.forEach((q,i)=>u.cum.value[i]=c+=q/sum)}return m};
 m.step=dt=>{for(let r=0;r<R;r++)u.ph.value[r]=(u.ph.value[r]+dt*u.go.value/life[r])%1};return m};

/* ---------- pressure you can see ---------- */
/** The duct walls drawn again: pushed out where the air pushes, pulled in where the blower pulls. Much more than real walls move. Each box is [x,y,z,w,h,d, which reading]. */
const SHOW=['before','after','blower','coil','trunk','small'],BOXES=[[-30,68,0,22,22,22,0],[-30,43.5,0,8,27,22,0],[-26,17,0,16.4,24,22,0],[-11,17,0,3.9,21.6,21.6,1],[0,17,0,17.5,30,22,1],[0,33.6,0,17,3.2,21,2],[0,40,0,17.5,9.6,21,2],[0,51,0,17.5,12,21,3],[0,67,0,17,20,20,3],[33,67,0,48,8,18,4],[89,67,0,46,8,9,5]];
G.squeeze=()=>{const pos=[],nor=[],uv=[],w=[],id=[],idx=[],N=14,face=(o,u,v,n,a,b,key)=>{const at=pos.length/3,m=Math.max(1,Math.round(a/22)),q=Math.max(1,Math.round(b/22));for(let j=0;j<=N;j++)for(let i=0;i<=N*m;i++){const s=i/(N*m),t=j/N;pos.push(...o.map((c,k)=>c+u[k]*(s-.5)*a+v[k]*(t-.5)*b));nor.push(...n);uv.push(s*a,t*b);w.push(Math.abs(Math.sin(s*m*PI)*Math.sin(t*q*PI))**.8);id.push(key)}const W=N*m+1;for(let j=0;j<N;j++)for(let i=0;i<N*m;i++){const p=at+j*W+i;idx.push(p,p+1,p+W+1,p,p+W+1,p+W)}};
 for(const [x,y,z,W,H,D,k] of BOXES){for(const s of [-1,1]){face([x,y,z+s*D/2],[s,0,0],[0,1,0],[0,0,s],W,H,k);if(W>30||k<1||x===0)face([x,y+s*H/2,z],[1,0,0],[0,0,-s],[0,s,0],W,D,k);if(W<30)face([x+s*W/2,y,z],[0,0,-s],[0,1,0],[s,0,0],D,H,k)}}
 const soft=(G,k,per)=>{const at=pos.length/3,P=G.attributes.position,N=G.attributes.normal,U=G.attributes.uv,I=G.index;for(let i=0;i<P.count;i++){pos.push(P.getX(i),P.getY(i),P.getZ(i));nor.push(N.getX(i),N.getY(i),N.getZ(i));uv.push(U.getX(i)*per[0],U.getY(i)*per[1]);w.push(.35);id.push(k)}for(let i=0;i<I.count;i++)idx.push(at+I.getX(i))};
 X.forEach((x,i)=>{const p=new T.CylinderGeometry(4.12,4.12,i<3?21:14,28,8,true);p.translate(x,i<3?49.5:55.5,0);soft(p,i<2?4:5,[24.75,22]);if(i<3){const e=new T.TorusGeometry(8.6,4.12,14,12,PI/2);e.rotateY(PI/2);e.rotateX(PI/2);e.translate(x,39,8.6);soft(e,i<2?4:5,[13.75,24.75])}else{const t=form.tube(form.sweep(FLEX,140),5.35,{seg:20});if(!t.index)t.setIndex([...Array(t.attributes.position.count).keys()]);t.computeVertexNormals();soft(t,5,[93.5,33])}});
 const g=new T.BufferGeometry();for(const [n,a,c] of [['position',pos,3],['normal',nor,3],['uv',uv,2],['w',w,1],['id',id,1]])g.setAttribute(n,new T.Float32BufferAttribute(a,c));g.setIndex(idx);
 const u={p:{value:[0,0,0,0,0,0]},on:{value:0},rigT:Rig.clock},m=new T.Mesh(g,new T.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,side:T.DoubleSide,
  vertexShader:'attribute float w,id;uniform float p[6],on,rigT;varying vec2 q;varying vec3 n,e;varying float s;void main(){s=p[int(id+.5)]*on;float d=s*13.;d=6.*d/(6.+abs(d));vec4 m=modelViewMatrix*vec4(position+normal*w*d*(1.+.07*sin(rigT*3.2)),1.);q=uv;n=normalMatrix*normal;e=-m.xyz;gl_Position=projectionMatrix*m;}',
  fragmentShader:`uniform float on;varying vec2 q;varying vec3 n,e;varying float s;void main(){float k=clamp(abs(s)/.4,0.,1.),f=1.-abs(dot(normalize(n),normalize(e)));vec2 g=abs(fract(q/2.75-.5)-.5)*2.75,l=fwidth(q)*1.1;float line=max(1.-smoothstep(0.,l.x,g.x),1.-smoothstep(0.,l.y,g.y));vec3 c=s<0.?mix(vec3(.30,.62,1.),vec3(.04,.22,1.),k):mix(vec3(1.,.66,.42),vec3(1.,.13,.06),k);
   gl_FragColor=vec4(c*(.75+line*.9),on*(.1+.34*k+f*.16+line*(.16+.3*k)));
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
  }`}));m.userData={keep:true,ghost:true,loose:true,shell:true};m.raycast=()=>{};m.renderOrder=7;m.set=(n,on)=>{SHOW.forEach((k,i)=>u.p.value[i]=n[k]);if(on!==undefined)u.on.value=on;return m};return m};

/* ---------- the whole system ---------- */
const st=(p,u,v,k,t=0)=>({p,u,v,k,t}),R2=x=>Math.round(x*100)/100;
/** The way air goes to one register. */
function pathTo(i){const x=X[i],small=i>1,S=[st([-30,66,52],[9,0,0],[0,9,0],'room'),st([-30,67,30],[9,0,0],[0,9,0],'room'),st([-30,67,11],[8.6,0,0],[0,8.6,0],'filter'),st([-30,60,1],[6,0,0],[0,2,8],'rtn'),st([-30,46,0],[3.3,0,0],[0,0,9.6],'rtn'),st([-30,32,0],[3.3,0,0],[0,0,9.6],'rtn'),st([-27,20,0],[2,4,0],[0,0,9.4],'rtn'),st([-19,17,0],[0,8.8,0],[0,0,9],'filter'),st([-13,17,0],[0,8.8,0],[0,0,9],'filter'),st([-8,16.6,0],[0,5,0],[0,0,6],'rtn'),st([-2,16,-1],[0,2.6,0],[1,0,2.6],'blower'),st([1,22,-4],[3.6,0,0],[0,0,2.4],'blower'),st([0,28,-2],[4.6,0,0],[0,0,5],'blower'),st([0,34,0],[7,0,0],[0,0,8.4],'plenum'),st([0,42,0],[7,0,0],[0,0,8],'plenum'),st([0,51,0],[7.4,0,0],[0,0,8.4],'plenum',1),st([1,60,0],[7,0,0],[0,0,8.4],'plenum',1),st([7,YT-1,0],[2,3,0],[0,0,8.2],'trunk',1),st([16,YT,0],[0,3.3,0],[0,0,8.2],'trunk',1)];
 if(i>0)S.push(st([X[0]+6,YT,0],[0,3.3,0],[0,0,8.2],'trunk',1));if(small)S.push(st([X[1],YT,0],[0,3.3,0],[0,0,8.2],'half',1),st([57,YT,0],[0,3.3,0],[0,0,8.2],'half',1),st([66,YT,0],[0,3.3,0],[0,0,3.8],'small',1));if(i===3)S.push(st([X[2]+4,YT,0],[0,3.3,0],[0,0,3.8],'small',1));
 S.push(st([x-5,YT-.5,0],[0,3.1,0],[0,0,3.6],i===3?'last':small?'small':'trunk',1),st([x-.6,YT-5,0],[2.8,1,0],[0,0,3.2],'branch',1),st([x,56,0],[3.2,0,0],[0,0,3.2],'branch',1));
 if(i<3)S.push(st([x,46,0],[3.2,0,0],[0,0,3.2],'branch',1),st([x,37,.4],[3.2,0,0],[0,-.6,3.2],'branch',1),st([x,YR+1.4,5],[3.2,0,0],[0,2.6,1.8],'branch',1));else for(const p of FLEX.slice(0,-1))S.push(st(p,[2.4,1.2,1.4],[1.2,-1.2,2.4],'branch',1));
 S.push(st([x,YR,9],[3.4,0,0],[0,3,0],'branch',1),st([x,YR,ZR],[5.4,0,0],[0,2.6,0],'register',1),st([x,YR-1,30],[8,0,0],[0,5,0],'throw',1),st([x,YR-3,56],[13,0,0],[0,9,0],'room',1));return S}
G.ducts=(o={})=>{
 const group=new T.Group(),box=machine(),refs=box.userData.refs,inch=box.children[0],ears=[],state={...A.BASE,dampers:[1,1,1,1],...(o.state||{})},S={group,box,state,now:A.run(state),shown:null,opened:false,xrayed:false,airy:false,hoodOn:null,pressed:false,at:{low:null,high:null}};group.add(box);let rig=null,air=null,skinP=null;
 /* instruments, in feet */
 const meter=G.manometer(),low=G.staticTip('#2467c9'),high=G.staticTip('#cf2f28'),hood=G.flowHood(),hoses={low:tubing('#2f6fd0',.012,.19),high:tubing('#c8362b')},tips={low,high};meter.position.set(-30/12,43/12,11.95/12);meter.scale.setScalar(1.25);group.add(meter);
 for(const [g,n] of [[meter,'manometer'],[low,'probeLow'],[high,'probeHigh'],[hood,'hood']])g.userData.part=n,g.name=n;for(const n of ['low','high']){group.add(tips[n],hoses[n]);hoses[n].userData.part=n==='low'?'probeLow':'probeHigh'}hood.visible=false;group.add(hood);
 const port=n=>meter.localToWorld(meter.userData.ports[n].clone()),rest={low:[V(-33.4/12,33.5/12,12/12),PI],high:[V(-26.6/12,33.5/12,12/12),PI]},spot=h=>{const [x,y,z,r]=HOLES[h];return[V(x/12,y/12,(z+.1)/12),r===PI/2?-PI/2:0]};
 const lay=n=>{const t=tips[n];meter.updateWorldMatrix(true,true);const end=t.position.clone().add(V(0,0,.1));hoses[n].reach(port(n),end,V(0,0,1))};
 /** A hole with a probe in it has no plug. */
 const plugs=()=>{for(const k in HOLES)refs.plugs[k].visible=!Object.values(S.at).includes(k)};
 S.probe=(n,hole,ms=900)=>{const t=tips[n],[p,r]=hole?spot(hole):rest[n],from=t.position.clone(),r0=t.rotation.z;S.at[n]=null;plugs();const put=k=>{t.position.lerpVectors(from,p,k);t.position.z+=Math.sin(k*PI)*.55;t.rotation.z=r0+(r-r0)*k;lay(n)};
  const end=()=>{S.at[n]=hole||null;plugs();show()};if(!rig||ms<=0){put(1);end();return Promise.resolve()}return rig.go(ms,put).then(()=>{put(1);end()})};
 /** Put a probe in a hole at once, as the hand carries it there. */
 S.seat=(n,hole)=>{const t=tips[n],h=hole||null;t.rotation.z=(h?spot(h):rest[n])[1];S.at[n]=h;plugs();show()};
 /** A place step for rig/play.js: which probe, where it can go, and what follows it. */
 S.hand=(n,o)=>{const other=()=>S.at[n==='low'?'high':'low'];return{tool:()=>tips[n],spots:()=>Object.fromEntries(Object.keys(HOLES).filter(k=>k!==other()).map(k=>[k,spot(k)[0].toArray()])),names:{before:'Before the filter',after:'After the filter, before the blower',blower:'After the blower, before the coil',coil:'After the coil'},turn:k=>S.seat(n,k),move:()=>lay(n),grip:n==='low'?'Blue probe':'Red probe',...o}};
 /** What the manometer shows: supply side less return side. A probe hanging in the room reads zero. Each side is rounded first, so the two readings a student adds up always match the total. */
 S.meter=(n=S.shown||S.now)=>(S.at.high?R2(n[S.at.high]):0)-(S.at.low?R2(n[S.at.low]):0);
 S.hood=(i,ms=700)=>{S.hoodOn=i;if(i===null){hood.visible=false;rig?.shade();return Promise.resolve()}const to=V(X[i]/12,YR/12,(ZR+.3)/12),from=hood.visible?hood.position.clone():to.clone().add(V(0,0,3));hood.visible=true;const put=k=>{hood.position.lerpVectors(from,to,k);hood.position.z+=Math.sin(k*PI)*.5};show();if(!rig||ms<=0){put(1);return Promise.resolve()}return rig.go(ms,put).then(()=>put(1))};
 /* paint everything from one set of readings */
 const speeds=n=>[0,1,2,3].map(i=>({room:160,filter:n.v.filter,rtn:n.v.rtn,blower:n.cfm/(10*8.6/144),plenum:n.v.plenum,trunk:n.v.trunk,half:(n.rooms[2]+n.rooms[3])/A.sqft(18,8),small:n.v.small,last:n.rooms[3]/A.sqft(9,8),branch:n.v.branch[i],register:n.v.register[i],throw:n.v.register[i]*.5}));
 const DUST=new T.Color('#5d5347'),LINT=new T.Color('#6b5a42');
 function show(n=S.shown||S.now){S.shown=n;refs.dampers.forEach((d,i)=>d.rotation.z=(1-n.dampers[i])*PI/2);refs.filter.media.color.copy(refs.filter.clean).lerp(DUST,Math.min(1,n.dirt)*.86);refs.fin.color.copy(refs.finClean).lerp(LINT,Math.min(1,n.coilDirt)*.9);refs.lint.visible=n.coilDirt>.04;refs.toggle.rotation.x=n.speed>.02?-.45:.45;skinP?.set(n);const m=S.meter(n);meter.userData.set(Math.abs(m)<.005?'0.00':m.toFixed(2),'in. w.c.','');if(S.hoodOn!==null)hood.userData.set(String(Math.round(n.rooms[S.hoodOn])),'cfm',A.ROOMS[S.hoodOn].name);
  if(air){air.set({speeds:speeds(n),flows:n.rooms,temps:n.cool?[75,55]:[75,75],go:n.cfm>5?1:0})}for(const f of ears)f(n)}
 S.refresh=()=>show();
 const NUM=['speed','dirt','gap','coilDirt','crush','hold'];let turn=0;
 const change=v=>{const next={...state,dampers:state.dampers.slice()};for(const k in v){const d=/^d([1-4])$/.exec(k);if(d)next.dampers[d[1]-1]=v[k];else if(k==='dampers')next.dampers=v[k].slice();else next[k]=v[k]}return next};
 /** Every reading if these settings were different. The machine itself stays as it is. */
 S.what=v=>{const s=change(v);return{...A.run(s),cool:s.cool}};
 for(const i of [1,2,3,4])Object.defineProperty(state,'d'+i,{get:()=>state.dampers[i-1]});   // one damper by name, the way set() takes it
 /** Change conditions. The inputs glide and the system is solved again at every step, so every reading on the way is a real one. */
 S.set=(v={},ms=900)=>{const next=change(v),
  from={...S.live||state,dampers:(S.live||state).dampers.slice()};Object.assign(state,next);S.now={...A.run(next),cool:next.cool};const id=++turn,step=t=>{const s={...next,dampers:next.dampers.map((d,i)=>from.dampers[i]+(d-from.dampers[i])*t)};for(const k of NUM)if(typeof from[k]==='number'&&typeof next[k]==='number')s[k]=from[k]+(next[k]-from[k])*t;S.live=s;show(t>=1?S.now:{...A.run(s),cool:next.cool})};
  if(!rig||ms<=0){step(1);return Promise.resolve(S.now)}return rig.go(ms,t=>{if(id===turn)step(t)}).then(()=>S.now)};
 S.on=(k,f)=>{ears.push(f);return()=>ears.splice(ears.indexOf(f),1)};S.only=()=>{};
 const DUCT=['returnDrop','plenum','trunk','reducer','branch1','branch2','branch3','branch4','flex','collar'],CASE=['blowerCab','blowerDoor','coilCase','coilDoor','filterRack','filterDoor'];S.ductParts=DUCT;S.caseParts=CASE;
 /* A student can move on while the sides are still turning to glass. The change then finishes at once, so no wall is left half clear. */
 const clear=(list,on,ms,same)=>rig.glass(list,on,ms,true).then(()=>{if(ms>0&&same())rig.glass(list,on,0,true)});
 S.xray=(on=true,ms=700)=>{S.xrayed=on;return clear(DUCT,on,ms,()=>S.xrayed===on)};S.open=(on=true,ms=700)=>{S.opened=on;return clear(CASE,on,ms,()=>S.opened===on)};
 S.breeze=(on=true)=>{S.airy=on;if(!air&&on){air=G.wind([0,1,2,3].map(pathTo),{n:640,size:.03,tail:.2});inch.add(air);S.air=air;show()}if(air)air.visible=on};
 /** Draw static pressure on the walls. Turn the ducts to glass first. */
 S.press=(on=true,ms=700)=>{S.pressed=on;if(!skinP){if(!on)return Promise.resolve();skinP=G.squeeze();inch.add(skinP)}skinP.visible=true;return rig.go(ms,t=>skinP.set(S.shown||S.now,on?t:1-t)).then(()=>{if(S.pressed===on)skinP.set(S.shown||S.now,on?1:0);skinP.visible=S.pressed;rig.shade()})};
 /** Hoses without a shadow, for a step where the student reads something behind them. */
 S.quiet=on=>{hoses.low.dim(on);hoses.high.dim(on);rig?.shade()};/** The meter, its probes and hoses, all at once. */
 S.kit=on=>{for(const g of [meter,low,high,hoses.low,hoses.high])g.visible=on;rig?.shade()};S.tips=tips;S.lay=lay;
 S.attach=r=>{rig=r;S.rig=r;const wheel=r.part('blowerWheel');r.tick(dt=>{const n=S.shown||S.now;wheel.rotation.x-=dt*13*n.speed;if(air?.visible)air.step(dt)});for(const n of ['low','high']){const [p,z]=rest[n];tips[n].position.copy(p);tips[n].rotation.z=z;lay(n)}S.set({},0);return S};
 S.X=X;S.HOLES=HOLES;return S};
})();
