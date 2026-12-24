/* Rig gear: a residential condensing unit, about 3 tons, built piece by piece in inches.
   Rig.Gear.outdoor({hp:true}) adds a reversing valve and an accumulator. Named parts can be lit, turned to glass or lifted off.
   Sizes follow common 3-ton units: 29 inch square cabinet, 22 inch fan, one-row coil on three and a half sides, 3/8 liquid and 3/4 suction service valves. */
(function(){
'use strict';
const T=THREE,Rig=window.Rig,PI=Math.PI,{form,V}=Rig,G=Rig.Gear||(Rig.Gear={});
const P=Rig.prints||(Rig.prints={});

/* ---------- printed labels ---------- */
const font=(g,px,w=600,f='Inter,Arial,sans-serif')=>{g.font=`${w} ${px}px ${f}`};
/** What the plate says stays on the label, so a page can change it: Object.assign(m.userData.plate,{ref:'R-22'});m.userData.redraw(). */
P.plate=()=>{const says={ref:'R-410A',press:'HIGH 450   LOW 250 PSIG'},m=Rig.print(720,540,(g,w,h)=>{
 g.fillStyle='#d6dadc';g.fillRect(0,0,w,h);g.strokeStyle='#23292e';g.lineWidth=5;g.strokeRect(12,12,w-24,h-24);g.fillStyle='#161b1f';font(g,33,800);g.fillText('SPLIT SYSTEM CONDENSING UNIT',36,66,w-72);
 const rows=[['MODEL','FL608-036'],['SERIAL','608 0001'],['REFRIGERANT',says.ref],['FACTORY CHARGE','6 LB 8 OZ'],['VOLTS  208/230','PH 1   HZ 60'],['COMPRESSOR','RLA 16.7   LRA 79'],['FAN MOTOR','FLA 1.1   1/6 HP'],['MIN CIRCUIT AMPS','22.0'],['MAX FUSE OR BREAKER','35 AMP'],['DESIGN PRESSURE',says.press]];
 rows.forEach(([a,b],i)=>{const y=112+i*42;g.fillStyle='#4a5359';font(g,23,600);g.fillText(a,36,y,300);g.fillStyle='#0d1114';font(g,25,700);g.fillText(b,350,y,w-386);g.fillStyle='#8f989e';g.fillRect(36,y+11,w-72,1.5)})},{roughness:.36,metalness:.35});m.userData.plate=says;return m};
P.warn=()=>Rig.print(420,300,(g,w,h)=>{g.fillStyle='#fff';g.fillRect(0,0,w,h);g.fillStyle='#f5811f';g.fillRect(0,0,w,76);g.fillStyle='#111';font(g,50,900);g.fillText('⚠ WARNING',66,56);font(g,25,700);['ELECTRICAL SHOCK HAZARD','Turn off all power before','you open this panel.','The capacitor can hold a','charge after power is off.'].forEach((t,i)=>{font(g,i?24:27,i?500:800);g.fillText(t,24,120+i*38)})});
P.cap=()=>Rig.print(512,360,(g,w,h)=>{g.fillStyle='#eef1f2';g.fillRect(0,0,w,h);g.fillStyle='#1c57a5';g.fillRect(0,0,w,14);g.fillRect(0,h-14,w,14);g.fillStyle='#14191d';font(g,62,900);g.fillText('45 + 5 µF',34,96);font(g,44,800);g.fillText('440 VAC  60 Hz',34,158);font(g,30,600);g.fillText('Dual run capacitor',34,212);g.fillText('Tolerance ±6%',34,254);g.fillText('Protected  10,000 AFC',34,296)});
/** The paper behind the service panel. It is the same circuit as the board in controls.js: C and R of the motors go to the line, the capacitor sits between R and S, and 24 volts from the house pull the contactor in. */
P.diagram=()=>Rig.print(900,640,(g,w,h)=>{
 const ink='#15191c',bg='#f6f7f4';g.fillStyle=bg;g.fillRect(0,0,w,h);g.strokeStyle=g.fillStyle=ink;g.lineWidth=3;g.lineJoin='round';
 const t=(s,x,y,p=22,al='center')=>{g.fillStyle=ink;g.textAlign=al;font(g,p,700);g.fillText(s,x,y);g.textAlign='left'},line=(...p)=>{g.beginPath();p.forEach((q,i)=>i?g.lineTo(...q):g.moveTo(...q));g.stroke()},dot=(x,y)=>{g.beginPath();g.arc(x,y,5,0,7);g.fill()};
 const gap=(x,y,s)=>{g.fillStyle=bg;g.fillRect(x-13,y-4,26,8);for(const d of [-14,14])line([x+d,y-18],[x+d,y+18]);t(s,x,y-26,20)},load=(x,y,r,s)=>{g.beginPath();g.arc(x,y,r,0,7);g.fillStyle=bg;g.fill();g.stroke();t(s,x,y+8,s.length>3?20:22)};
 const plates=(x,y,s)=>{g.fillStyle=bg;g.fillRect(x-7,y-4,14,8);line([x-8,y-20],[x-8,y+20]);g.beginPath();g.arc(x+44,y,38,PI*.84,PI*1.16);g.stroke();t(s,x,y+42,20)};
 t('WIRING DIAGRAM',28,46,30,'left');t('208/230 V',450,86,22);t('L1',70,86,24);t('L2',830,86,24);line([70,100],[70,350]);line([830,100],[830,350]);
 // Compressor and fan: each motor has C to one line, R to the other, and its capacitor between R and S.
 line([70,150],[830,150]);load(420,150,42,'COMP');t('C',364,140,20);t('R',476,140,20);line([420,192],[420,216],[660,216],[660,150]);plates(550,216,'45 µF');t('S',404,212,20);dot(660,150);
 line([220,150],[220,290],[660,290],[660,216]);dot(220,150);load(420,290,36,'FAN');t('C',368,280,20);t('R',470,280,20);line([420,326],[420,350],[660,350],[660,290]);plates(550,350,'5 µF');t('S',404,346,20);dot(660,290);dot(660,216);
 gap(145,150,'CC');gap(745,150,'CC');
 // 24 volts, on its own two wires from the house
 line([110,500],[790,500]);for(const [x,s] of [[110,'Y'],[790,'C']]){g.beginPath();g.arc(x,500,11,0,7);g.fillStyle=bg;g.fill();g.stroke();t(s,x,480,24)}t('24 V FROM INDOOR UNIT',450,440,22);
 for(const [x,s] of [[270,'HPS'],[410,'LPS']]){g.fillStyle=bg;g.fillRect(x-24,496,48,8);g.fillStyle=ink;dot(x-25,500);dot(x+25,500);line([x-25,500],[x+26,s==='HPS'?495:505]);t(s,x,536,20)}load(620,500,30,'CC');
 t('CC  CONTACTOR     HPS, LPS  PRESSURE SWITCHES',28,588,19,'left');t('SHOWN CHARGED, AT REST, POWER OFF',28,616,19,'left')},{roughness:.8});
P.scroll=()=>Rig.print(520,320,(g,w,h)=>{g.fillStyle='#f3f4f1';g.fillRect(0,0,w,h);g.fillStyle='#1a1f23';font(g,42,900);g.fillText('SCROLL COMPRESSOR',24,60);font(g,28,600);['R-410A   POE OIL 42 OZ','208/230 V  1 PH  60 HZ','RLA 16.7   LRA 79','C   S   R   ← TERMINALS','THERMALLY PROTECTED'].forEach((t,i)=>g.fillText(t,24,112+i*40))});
P.drier=()=>Rig.print(600,220,(g,w,h)=>{g.fillStyle='#1d4f91';g.fillRect(0,0,w,h);g.fillStyle='#fff';font(g,56,900);g.fillText('FILTER DRIER',30,80);font(g,64,900);g.fillText('FLOW  ➜',30,160);font(g,26,600);g.fillText('Liquid line  3/8 ODF  UL',30,202)});

/* ---------- the coil: a fin pack that bends around the corners ---------- */
/** A band `thick` deep and `tall` high that follows a flat path of [x,z]. uv.x runs along the path in inches, so the fin lines stay upright. */
function finPack(path,thick,tall,round){
 const S=form.route(path.map(([x,z])=>[x,0,z]),round,10),pos=[],nor=[],uv=[],idx=[],add=(pts,n)=>{const a=pos.length/3;for(const [p,u] of pts){pos.push(...p);nor.push(...n);uv.push(...u)}idx.push(a,a+1,a+2,a,a+2,a+3)};
 for(let i=0;i<S.length-1;i++){const a=S[i],b=S[i+1],na=V(-a.t.z,0,a.t.x),nb=V(-b.t.z,0,b.t.x);
  for(const s of [1,-1]){const at=pos.length/3;for(const [q,n] of [[a,na],[b,nb]])for(const y of [0,tall]){pos.push(q.p.x+n.x*s*thick/2,y,q.p.z+n.z*s*thick/2);nor.push(n.x*s,0,n.z*s);uv.push(q.d,y/tall)}s>0?idx.push(at,at+1,at+2,at+1,at+3,at+2):idx.push(at,at+2,at+1,at+1,at+2,at+3)}
  for(const [y,up] of [[tall,1],[0,-1]]){const w=[[a,na,1],[b,nb,1],[b,nb,-1],[a,na,-1]].map(([q,n,s])=>[[q.p.x+n.x*s*thick/2,y,q.p.z+n.z*s*thick/2],[q.d,s]]);add(up>0?w:w.reverse(),[0,up,0])}}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.userData.path=S;return g}
form.finPack=finPack;
/** Hairpin bends at the end of a coil: half rings between tube rows. */
const ubend=(gap,r)=>{const n=10,S=[];let d=0;for(let i=0;i<=n;i++){const f=PI*i/n,p=V(0,-Math.cos(f)*gap/2,Math.sin(f)*gap/2),t=V(0,Math.sin(f),Math.cos(f));if(i)d+=p.distanceTo(S[i-1].p);S.push({p,t,d})}return form.tube(S,r,{seg:8,caps:false})};
form.ubend=ubend;

/* ---------- small hardware shared by many machines ---------- */
const H=G.bits||(G.bits={});
/** A brass service valve: body, stem cap, gauge port with its cap, and a flare or sweat stub. It stands with the line going down -x and the port facing +z. */
H.serviceValve=(k,big)=>{const r=big?.62:.44;
 k.lathe('brass',[[0,1.5],[r*.72,1.5,.08],[r*.72,.85,.05],[r*1.18,.7,.06],[r*1.18,-.75,.06],[r*.8,-.95,.06],[0,-.95]],0,0,0,{seg:28});
 k.lathe('brass',[[0,1.05],[r*.98,1.05,.12],[r*.98,.1,.05],[0,.1]],0,1.42,0,{seg:6,steps:1});// stem cap
 k.cyl('brass',r*.62,1.3,-r-.45,0,0,{axis:'x'});k.cyl('brass',r*.92,.62,-r-.85,0,0,{axis:'x',seg:6,bevel:.05});
 k.cyl('brass',.2,.9,0,.1,r+.4,{axis:'z'});k.cyl('brass',.27,.3,0,.1,r+.42,{axis:'z',seg:6,bevel:.03});return k.cyl(['plastic',{color:big?'#2f6fd0':'#c8362b'}],.3,.55,0,.1,r+.98,{axis:'z',bevel:.1,seg:18})};
/** A crimp-on spade terminal at the end of a wire. */
H.spade=(k,x,y,z,color='#c7393a',rot)=>{const s=k.at(x,y,z,rot);s.cyl(['plastic',{color}],.12,.42,0,.3,0,{seg:10,bevel:.03});s.box('brass',.24,.4,.04,0,-.04,0,{r:.01,s:1})};
/** A two-pole contactor with a 24 volt coil. The plunger is a part of its own so it can pull in. */
H.contactor=(k,part)=>{
 k.box(['plastic',{color:'#1a1d20'}],2.7,2.3,1.5,0,0,.75,{r:.1});k.box(['plastic',{color:'#e8e4d6'}],2.9,1.25,1,0,0,1.7,{r:.08});
 for(const x of [-.82,.82])for(const y of [-1,1]){k.box('brass',.62,.5,.1,x,y*.98,1.62,{r:.02,s:1});k.add(form.screw(.17),'steel',x,y*.98,1.67,'z')}
 k.box('steel',1.1,2.5,.1,0,0,.04,{r:.02,s:1});const p=part('plunger',0,0,2.2);p.box(['plastic',{color:'#c9402f'}],.9,.5,.34,0,0,.08,{r:.05});p.userData={};
 for(const x of [-1.42,1.42])k.box('brass',.05,.3,.5,x,-.5,.8,{r:.01,s:1})};
/** An oval dual run capacitor: C on top, HERM and FAN. */
H.dualCap=(k)=>{k.lathe('aluminum',[[0,3.9],[1,3.9,.22],[1.06,3.66,.04],[1,3.56,.03],[1,0,.12],[0,0]],0,0,0,{seg:40});const lab=new T.CylinderGeometry(1.012,1.012,2.2,40,1,true,-1.15,2.3);k.add(lab,P.cap(),0,1.75,0);
 for(const [a,n] of [[0,2],[2.2,3],[4.1,3]]){const s=k.at(Math.sin(a)*.5,3.9,Math.cos(a)*.5);s.cyl(['plastic',{color:'#2a2d30'}],.2,.14,0,.06,0,{seg:14});for(let i=0;i<n;i++)s.box('brass',.05,.36,.22,(i-(n-1)/2)*.13,.28,0,{r:.01,s:1})}};

/* ---------- the unit ---------- */
const W=29,C=W/2;
G.outdoor=(o={})=>Rig.gear((k,part)=>{
 const paint=['paint',{color:o.color||'#b9beba'}],dark=['powder',{color:'#22272b'}],refs={};
 // Pad and base pan
 k.box('concrete',38,3,38,0,1.5,0,{r:.3});
 const base=k.at(0,3,0);for(const x of [-10,10])for(const z of [-10,10])base.cyl('rubber',1.3,.9,x,.45,z);
 base.add(form.plate(form.rect(W,W,2.2),1.5,{bevel:.18,steps:6}),paint,0,1.6,0,[PI/2,0,0]);
 base.add(form.plate(form.rect(W-2.2,W-2.2,1.6),.16,{bevel:.05,steps:5}),['paint',{color:'#a6aca8'}],0,2.34,0,[PI/2,0,0]);
 for(const [x,z,w] of [[-7,0,.5],[7,0,.5]])base.box(['paint',{color:'#a6aca8'}],w,.18,18,x,2.42,z,{r:.08});
 const y0=5.2,tall=28.2;

 // Corner posts
 const cab=part('cabinet',0,y0,0);cab.group.userData.out=[0,34,0];
 const L=[[C,-C+2.6],[C,-C,2.1],[C-2.6,-C],[C-2.6,-C+.12],[C-.12,-C+.12,2],[C-.12,-C+2.6]];
 for(let i=0;i<4;i++)cab.add(form.plate(L.map(([x,y,r])=>[x,y,r||0]),tall,{bevel:.02,steps:6}),paint,0,tall/2,0,[PI/2,0,i*PI/2]);
 // Top panel with a rolled fan opening
 const top=part('top',0,y0+tall,0);top.group.userData.out=[0,30,0];
 top.add(form.plate(form.rect(W+.3,W+.3,2.3),.18,{holes:[[0,0,11.6]],bevel:.05,curve:40,steps:6}),paint,0,.1,0,[PI/2,0,0]);
 for(const [w,d,x,z] of [[W-4.4,.12,0,C],[W-4.4,.12,0,-C],[.12,W-4.4,C,0],[.12,W-4.4,-C,0]])top.box(paint,w,1.5,d,x,-.66,z,{r:.04,s:1});
 for(let i=0;i<4;i++){const f=i*PI/2+PI/4,R=C-2.2;top.add(new T.TorusGeometry(2.25,.06,6,12,PI/2).rotateX(PI/2),paint,Math.cos(f)*R*1.02,-.9,Math.sin(f)*R*1.02,[0,-i*PI/2,0])}
 top.lathe(paint,[[11.6,.16],[11.25,.05,.4],[11.05,-1.2,.3],[11.05,-3],[11.2,-3],[11.2,-1.2,.3],[11.4,0]],0,0,0,{seg:64});
 for(const x of [-1,1])for(const z of [-1,1])top.add(form.screw(.2),'steel',x*(C-1.6),.18,z*(C-1.6));
 // Wire guard: rings and spokes, domed a little
 const rise=r=>.55+1.05*(1-Math.pow(r/11.9,2));for(const r of [2.7,3.7,4.7,5.7,6.7,7.7,8.7,9.7,10.7,11.7])top.ring(dark,r,.075,0,rise(r),0,{thin:6,seg:64});
 for(let i=0;i<16;i++){const f=i/16*PI*2,c=Math.cos(f),s=Math.sin(f);top.tube(dark,[2.4,5,8,11.9].map(r=>[c*r,rise(r)-.12,s*r]),.09,{seg:6,soft:true,steps:6})}
 top.lathe(paint,[[0,.42],[2.2,.4,.2],[2.75,.1,.1],[2.75,-.12]],0,1.55,0,{seg:40});

 // Louvered sides. The front right quarter is the service panel.
 const slat=form.plate([[0,0],[.1,.02],[.62,.62,.3],[.66,1.18,.1],[.58,1.2],[.54,.68,.3],[0,.1]],1,{bevel:0,steps:4});
 const rows=17,pitch=(tall-2.2)/rows,side=(name,turn,x0,x1,cols,out)=>{const p=part(name,0,y0,0,[0,turn,0]);p.group.userData.out=out;const list=[],w=(x1-x0)/cols;
  for(let c=0;c<cols;c++)for(let i=0;i<rows;i++)list.push([x0+w*(c+.5),1.15+i*pitch,C-.72,0,PI/2,0,1,1,w-.62]);p.many(paint,slat,list);
  for(let c=0;c<=cols;c++)p.box(paint,.72,tall-.3,.16,x0+w*c,tall/2,C-.1,{r:.05,s:1});for(const y of [.55,tall-.55])p.box(paint,x1-x0,1.1,.16,(x0+x1)/2,y,C-.1,{r:.05,s:1});
  for(const y of [.6,tall/2,tall-.6])for(const x of [x0+.1,x1-.1])p.add(form.screw(.15),'steel',x,y,C-.02,'z');return p};
 side('louverLeft',-PI/2,-C+2.3,C-2.3,4,[-16,0,0]);side('louverBack',PI,-C+2.3,C-2.3,4,[0,0,-16]);side('louverRight',PI/2,-C+2.3,C-2.3,4,[16,0,0]);side('louverFront',0,-C+2.3,3.4,3,[0,0,18]);
 const door=part('panel',0,y0,0);door.group.userData.out=[10,0,24];door.box(paint,C-2.3-3.5,tall-.3,.2,(C-2.3+3.5)/2,tall/2,C-.08,{r:.08});door.box(paint,C-2.3-4.6,.9,.3,(C-2.3+3.5)/2,tall-3,C+.02,{r:.12});
 for(const y of [1,tall-1])door.add(form.screw(.17),'steel',4.2,y,C+.03,'z');door.print(P.plate(),6.3,4.72,8.1,tall-8,C+.035);door.print(P.warn(),4.4,3.14,8.1,tall-14.4,C+.035);

 // Coil: one row, 7/8 deep, around three sides and part of the front
 const cz=C-2.1,cx=C-2.1,path=[[3,cz],[-cx,cz],[-cx,-cz],[cx,-cz],[cx,cz-6]],coil=part('coil',0,y0+.2,0),ch=tall-3.4;coil.group.userData.eye=[-cx,ch/2,0];
 const pack=form.finPack(path,.87,ch,4.2);refs.coil=pack.userData.path;coil.add(pack,['fins',{axis:'u',pitch:7,color:'#c3ccd3'}]);
 const rowsT=24,gap=ch/rowsT;for(const [x,z,ax] of [[3.12,cz,0],[cx,cz-5.88,1]]){coil.box('galv',ax?1.5:.08,ch+.5,ax?.08:1.5,x,ch/2,z,{r:.02,s:1});
  coil.many('copper',form.ubend(gap,.19),Array.from({length:rowsT/2},(_,i)=>[x+(ax?0:.04),gap*(2*i+1),z+(ax?.04:0),0,ax?0:PI/2,0]))}
 // Bare tube shows between the fins and the end plate
 const run=S=>S.map(q=>({p:q.p.clone(),t:q.t.clone(),d:q.d}));for(let i=0;i<rowsT;i++){const S=run(pack.userData.path);for(const q of S)q.p.y=gap*(i+.5);coil.add(form.tube([S[0],S[1]].map((q,j)=>({p:q.p.clone().addScaledVector(q.t,j?-S[1].d+.2:-.2),t:q.t,d:q.d})),.19,{seg:8}),'copper')}

 // Compressor
 const comp=part('compressor',-1.2,y0+.9,-1.6);comp.group.userData.eye=[0,8,0];
 for(let i=0;i<4;i++){const f=i*PI/2+PI/4,s=comp.at(Math.cos(f)*4.7,0,Math.sin(f)*4.7);s.cyl('rubber',.62,.7,0,.2,0);s.add(form.bolt(.26),'steel',0,.72,0)}
 comp.add(form.plate([[-4,-4,1],[4,-4,1],[4,4,1],[-4,4,1]].map(([x,y,r])=>[x*1.05,y*1.05,r]),.2,{bevel:.05}),'enamel',0,.62,0,[PI/2,0,0]);
 comp.lathe('enamel',[[0,15.6],[1.6,15.5,1.2],[3.42,14.3,1.1],[3.52,12.9],[3.62,12.86,.03],[3.62,12.5,.03],[3.5,12.44],[3.5,2.6],[3.62,2.56,.03],[3.62,2.2,.03],[3.5,2.1],[3.2,1,.9],[2.2,.7,.4],[0,.7]],0,0,0,{seg:56,steps:6});
 comp.ring('enamel',3.56,.09,0,12.68,0,{thin:8,seg:56});comp.add(new T.CylinderGeometry(3.525,3.525,3.1,48,1,true,-.72,1.44),P.scroll(),0,9.4,0);
 const box=part('terminals',-1.2+2.55,y0+.9+10.6,-1.6+2.55,[0,PI/4,0]);box.group.userData.out=[3,1,3];box.box(['plastic',{color:'#1b1e21'}],2.9,3.1,1.7,0,0,.5,{r:.28});box.cyl('steel',.14,.4,0,0,1.4,{axis:'z'});
 comp.ring(['steel',{rough:.5}],3.62,.2,0,3.4,0,{thin:6,seg:48});// crankcase heater
 comp.cyl('copper',.5,1.5,3.9,5.2,0,{axis:'x',bevel:.03});comp.cyl('steel',.72,.4,3.55,5.2,0,{axis:'x'});comp.cyl('copper',.3,1.3,1.4,15.7,.9,{bevel:.03});comp.cyl('steel',.46,.4,1.4,15.2,.9);

 // Pipes. Every joint has a silver-brazed fillet.
 const cxp=-1.2,cyp=y0+.9,czp=-1.6,joint=(q,x,y,z,r,axis)=>q.lathe(['brass',{color:'#cdb98a',rough:.42}],[[r*1.02,.34],[r*1.3,.1,.05],[r*1.3,-.1,.05],[r*1.02,-.34]],x,y,z,{seg:20,axis});
 const vy=y0+5,suc=part('suctionLine'),dis=part('dischargeLine'),liq=part('liquidLine'),hx=C-1.5;dis.group.userData.eye=[cxp+1.4,cyp+18.6,5];suc.group.userData.eye=[7.6,vy+2.6,1.5];
 suc.tube('copper',o.hp?[[cxp+4.5,cyp+5.2,czp],[cxp+6.4,cyp+5.2,czp],[cxp+6.4,cyp+3.2,czp],[cxp+6.4,cyp+3.2,czp+2]]:[[cxp+4.5,cyp+5.2,czp],[7.6,cyp+5.2,czp],[7.6,vy+2.6,czp],[7.6,vy+2.6,7.5],[7.6,vy,7.5],[hx-1.4,vy,7.5]],.4375,{bend:1.5});joint(suc,cxp+4.4,cyp+5.2,czp,.4375,'x');joint(suc,hx-1.6,vy,7.5,.4375,'x');
 dis.tube('copper',[[cxp+1.4,cyp+16.2,czp+.9],[cxp+1.4,cyp+18.6,czp+.9],[cxp+1.4,cyp+18.6,6.2],[3.95,cyp+18.6,6.2],[3.95,cyp+18.6,cz],[3.95,y0+ch-1,cz],[3.2,y0+ch-1,cz]],.25,{bend:1.1});joint(dis,cxp+1.4,cyp+16.3,czp+.9,.25);joint(dis,3.4,y0+ch-1,cz,.25,'x');
 liq.tube('copper',[[3.2,y0+1.4,cz],[5,y0+1.4,cz],[5,y0+1.4,10.2],[hx-3,y0+1.4,10.2],[hx-3,vy-2.9,10.2],[hx-1.2,vy-2.9,10.2]],.1875,{bend:.8});joint(liq,3.6,y0+1.4,cz,.1875,'x');
 // Pressure switches on capillary stubs
 for(const [q,x,y,z,c] of [[dis,cxp+1.4,cyp+18.6,3,'#c8362b'],[suc,7.6,vy+2.6,3.4,'#2f6fd0']]){q.cyl('copper',.1,.9,x,y+.6,z,{bevel:.01});q.cyl('brass',.34,.42,x,y+1.2,z,{seg:6,bevel:.04});q.cyl('steel',.42,.55,x,y+1.65,z);q.cyl(['plastic',{color:c}],.3,.5,x,y+2.15,z)}

 // Service valves on their bracket, outside the cabinet
 const brk=k.at(C+.03,vy-.9,8.8);brk.box(paint,.14,8,6.8,0,0,0,{r:.06});for(const y of [-3.6,3.6])for(const z of [-3,3])brk.add(form.screw(.15),'steel',.08,y,z,'x');
 brk.lathe('rubber',[[.3,.2],[.42,.14,.04],[.42,-.06],[.2,-.06],[.2,.2]],.1,2.7,.5,{seg:22,axis:'x'});// the control cable comes in through a rubber bushing
 const sv=part('suctionValve',C+.55,vy,7.5),lv=part('liquidValve',C+.45,vy-2.9,10.2);H.serviceValve(sv.at(0,0,0),true);H.serviceValve(lv.at(0,0,0),false);
 // Lines leaving for the house
 sv.tube('copper',[[0,-.9,0],[0,-2.2,0],[2.2,-2.2,0]],.4375,{bend:1.1});lv.tube('copper',[[0,-.9,0],[0,-1.6,0],[2.4,-1.6,0]],.1875,{bend:.6});

 // Fan and motor hang from the guard
 const mot=part('fanMotor',0,y0+tall-2.2,0);for(let i=0;i<4;i++){const f=i*PI/2+PI/8;mot.tube(dark,[[Math.cos(f)*2.4,2.3,Math.sin(f)*2.4],[Math.cos(f)*2.4,.2,Math.sin(f)*2.4]],.09,{seg:6})}
 mot.lathe('enamel',[[0,1.4],[1.2,1.35,.3],[2.62,1,.4],[2.75,.4,.1],[2.75,-3.6,.1],[2.62,-4.2,.4],[1.1,-4.5,.3],[0,-4.5]],0,0,0,{seg:44});for(let i=0;i<10;i++){const f=i/10*PI*2;mot.box('enamel',.1,3.2,.16,Math.cos(f)*2.78,-1.6,Math.sin(f)*2.78,{r:.03,s:1,rot:[0,-f,0]})}
 mot.cyl('steel',.25,1.8,0,-5.1,0);
 const fan=part('fan',0,y0+tall-7.4,0);fan.group.userData.spin=1;fan.add(form.propeller(10.7,2.1,3,{root:34,tip:20,chord:1.02,sweep:.42,camber:.08,thick:.09}),['aluminum',{side:T.DoubleSide}]);fan.lathe('aluminum',[[0,.55],[1.5,.5,.2],[2.5,.1,.1],[2.5,-.1,.1],[.7,-.3,.1],[.7,-.9,.05],[0,-.9]],0,0,0,{seg:36});for(let i=0;i<9;i++){const f=i/9*PI*2;fan.add(form.bolt(.12),'steel',Math.cos(f)*1.95,.36,Math.sin(f)*1.95)}
 fan.box('steel',.2,.2,.5,.8,-.7,0,{r:.04});

 // Electrical compartment behind the service panel
 const e=part('electrical',0,y0,0);e.group.userData.eye=[7.8,tall-9.5,C-3];
 e.box('galv',.1,tall-5,8.6,4.55,tall/2+2.2,C-4.9,{r:.03,s:1});e.box('galv',7.45,tall-13,.1,8.27,tall/2+6,C-5.6,{r:.03,s:1});e.box('galv',7.45,.1,5,8.27,12.4,C-3.2,{r:.03,s:1});
 const con=part('contactor',6.2,y0+tall-7,C-5.5);H.contactor(con,(n,x,y,z)=>{const q=con.at(x,y,z);q.group.name=n;q.group.userData.keep=true;refs.plunger=q.group;return q});
 const cap=part('capacitor',10.4,y0+tall-10.4,C-4.1);H.dualCap(cap);cap.add(new T.TorusGeometry(1.07,.05,6,36).rotateX(PI/2),'steel',0,1.9,0);cap.box('steel',.6,.5,.06,0,1.9,-1.2,{r:.02,s:1});
 e.print(P.diagram(),6.2,4.4,8.2,tall-18,C-5.52);e.box('brass',1.1,.5,.4,10.8,13.2,C-4,{r:.05});e.add(form.screw(.2),'steel',10.8,13.45,C-4);
 // Wires: line in, compressor (C S R), fan motor
 const wx=6.2,wy=tall-7,wz=C-3.8,wires=e;const wr=(c,...p)=>wires.wire(['rubber',{color:c,rough:.5}],p,.085);
 wr('#d8b21f',[wx-.82,wy-1,wz],[wx-1.6,wy-3,wz+.2],[wx-1.6,13.4,wz],[4.4,12,C-5],[2.6,12.4,3]);wr('#c33',[10,tall-6.2,C-4],[9.4,tall-5,C-3.6],[7.6,tall-11.6,C-3.6],[4.6,12.8,C-4.6],[2.7,12.2,3.2]);
 wr('#2b55c4',[11,tall-6.2,C-4.3],[11.4,tall-4.6,C-4],[9.6,tall-3.4,C-4.4],[5,tall-3,C-5],[1.4,tall-3.4,3]);wr('#1a1a1a',[wx-.82,wy+1,wz],[wx-1.4,wy+2.6,wz],[4.6,wy+3.4,C-5],[1.6,tall-3.2,2.6]);wr('#1a1a1a',[wx+.82,wy+1,wz],[wx+1.4,wy+2.4,wz],[10.8,tall-4.8,C-3.6],[10.5,tall-6.2,C-3.6]);
 for(const [x,c] of [[-.82,'#111'],[.82,'#c33']])wr(c,[wx+x,wy-1,wz],[wx+x*1.3,wy-3.4,wz+.4],[9+x,13.8,C-2.6],[C-1.6,10+x*.4,C-3.2],[C+.4,9+x*.3,10.9]);
 wr('#c9b23a',[wx-1.42,wy-.5,wz-.9],[wx-2.2,wy-2.5,wz-.4],[5.4,14,C-4.4],[C-1.8,9.4,C-4],[C+.1,6.8,9.25]);wr('#3a78c9',[wx+1.42,wy-.5,wz-.9],[wx+2,wy-2.2,wz-.6],[7,14,C-4.2],[C-1.8,9,C-4.2],[C+.1,6.8,9.35]);

 if(o.hp){// Reversing valve and accumulator
  const rv=part('reversingValve',3.4,cyp+15.4,-6);rv.cyl('brass',.86,5.4,0,0,0,{axis:'x',bevel:.12,seg:30});rv.cyl('copper',.25,1.2,0,1.3,0);for(const x of [-1.4,0,1.4])rv.cyl('copper',.42,1.3,x,-1.4,0);rv.cyl('enamel',.72,1.5,0,.2,1.5,{axis:'z'});rv.cyl('brass',.3,1.4,0,.2,.9,{axis:'z'});
  for(const s of [-1,1])rv.tube('copper',[[s*2.8,.3,0],[s*3.2,.3,.6],[s*1.2,.6,1.3],[0,.5,1.2]],.06,{seg:6,soft:true});
  const ac=part('accumulator',6.2,y0+.9,-6.4);ac.lathe('enamel',[[0,11],[1.2,10.9,.8],[2.45,10,.8],[2.5,1.2,.9],[1.2,.3,.5],[0,.3]],0,0,0,{seg:40});for(const x of [-1,1])ac.cyl('copper',.44,1.4,x,11.4,0)}
 return refs});
})();
