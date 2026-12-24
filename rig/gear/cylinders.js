/* Rig gear: the counter of a refrigeration supply house. Six new cylinders, molecule models, test tubes, a boiling blend and a live pressure chart.
   Inches in, feet out. Needs cycle, flow, gear/service, gear/copper and gear/a2l first. The cylinders are Rig.Gear.gasCylinder with their own labels.
   const s=Rig.Gear.supplyHouse();   rig.add(s); s.userData.attach(rig);
   s.userData.set({...}) any of
     old:0..1        the paint colors used before 2020 come back
     burn:{a1,a2l,a3} how far the flame has climbed in each test tube, 0 to 1. A spark shows while it is above 0 and under .04
     eat:0..7        how many ozone molecules the chlorine atom has taken apart. It leaves the big model at 0+
     swap:0..1       the big model with its chlorine (0) or with hydrogen in that place (1)
     odp:0..1        red columns beside the three small models rise to their ozone numbers
     co2:lb          the balloon holds that much carbon dioxide, to the scale of the little house
     at:'floor'|'bench', temp:°F, full:0..1, tip:degrees     the R-410A cylinder, its gauge and the dot on the chart
     probe:0..1, tube:'blend'|'one'   the thermometer on the glass tubes. now.tubeT is what it reads
     used:true       the last cylinder in the row of A1 gases is a refilled one with tape on it
   s.userData.show(list,on)   zones: molBig, molRow, tubes, glide, house
   Rig.GAS holds what each label says. The numbers are EPA's. */
(function(){
'use strict';
const T=THREE,Rig=window.Rig,PI=Math.PI,{form,clamp,mix}=Rig,G=Rig.Gear||(Rig.Gear={}),H=G.bits,P=Rig.prints||(Rig.prints={}),V=(x,y,z)=>new T.Vector3(x,y,z),RED='#d3122b';
const font=(g,px,w=700)=>{g.font=`${w} ${px}px Inter,Arial,sans-serif`},step=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};

/* ---------- what the labels say ---------- */
const GAS=Rig.GAS={
 r22:{name:'R-22',cls:'A1',kind:'HCFC',odp:.055,gwp:1810,un:'UN 1018',is:'Chlorodifluoromethane',old:'#86c980'},
 r410:{name:'R-410A',cls:'A1',kind:'HFC blend',odp:0,gwp:2088,un:'UN 3163',is:'R-32 and R-125',old:'#e2889b'},
 r404:{name:'R-404A',cls:'A1',kind:'HFC blend',odp:0,gwp:3922,un:'UN 3337',is:'R-125, R-143a and R-134a',old:'#f08a2f'},
 r32:{name:'R-32',cls:'A2L',kind:'HFC',odp:0,gwp:675,un:'UN 3252',is:'Difluoromethane'},
 r454:{name:'R-454B',cls:'A2L',kind:'HFC and HFO blend',odp:0,gwp:465,un:'UN 3161',is:'R-32 and R-1234yf'},
 r290:{name:'R-290',cls:'A3',kind:'Propane',odp:0,gwp:3,un:'UN 1978',is:'Propane'}};
const ROW={r22:-46,r410:-33,r404:-20,r32:-7,r454:6,r290:19},RZ=16,DECK=4,TOP=40,BENCH=[46,TOP,-3],GREEN='#a9b1a8';
const SAYS={A1:'No flame spread',A2L:'Burns slowly',A3:'Burns easily'};
/* Pressure over temperature for the chart, psig every 10 °F from 0. R-410A comes from the site's own chart. */
const R22=[24,33,43,55,69,84,102,121,144,168,196,226,260,297],R134=[6,12,18,26,35,45,57,71,87,104,124,146,171,199];

const flameIcon=(g,x,y,s,ink)=>{const p=(...c)=>c.map((v,i)=>(i%2?y:x)+(v-.5)*s);g.fillStyle=ink;g.beginPath();g.moveTo(...p(.5,.95));for(const c of [[.18,.95,.05,.74,.14,.52],[.18,.42,.25,.38,.23,.25],[.33,.31,.37,.4,.35,.49],[.45,.38,.46,.18,.39,0],[.6,.09,.69,.28,.63,.45],[.69,.42,.72,.35,.71,.26],[.84,.37,.95,.52,.89,.7],[.84,.88,.7,.95,.5,.95]])g.bezierCurveTo(...p(...c));g.fill()};
/** The label on a new cylinder. */
P.drum=id=>Rig.print(1180,680,(g,w,h)=>{const q=GAS[id],hot=q.cls!=='A1',c=hot?RED:'#23546b';g.textBaseline='alphabetic';g.fillStyle='#f7f8f5';g.fillRect(0,0,w,h);g.fillStyle=c;g.fillRect(0,0,w,40);g.fillRect(0,h-34,w,34);
 g.fillStyle='#14181b';font(g,166,900);g.fillText(q.name,44,204);font(g,42,800);g.fillText('REFRIGERANT',54,264);const bw=q.cls.length>2?222:162;g.fillStyle=c;g.fillRect(54,290,bw,78);g.fillStyle='#fff';font(g,62,900);g.fillText(q.cls,76,351);g.fillStyle='#14181b';font(g,38,800);g.fillText(SAYS[q.cls],bw+80,343);
 font(g,28,600);[`${q.un}   ${q.is}`,'Contents under pressure. Keep below 125 °F.'+(q.cls==='A2L'?' Left-hand threads.':''),'DO NOT REFILL. Federal law forbids','transportation if refilled.'].forEach((t,i)=>g.fillText(t,54,428+i*43));
 const x=w-168,y=230,r=138;for(const [k,f] of [[1,c],[.9,'#fff'],[.86,c]]){g.beginPath();g.moveTo(x,y-r*k);g.lineTo(x+r*k,y);g.lineTo(x,y+r*k);g.lineTo(x-r*k,y);g.closePath();g.fillStyle=f==='#23546b'?'#1d8a4c':f;g.fill()}
 g.textAlign='center';if(hot)flameIcon(g,x,y-50,82,'#fff');else{g.fillStyle='#fff';g.fillRect(x-17,y-84,34,60);g.fillRect(x-7,y-98,14,16)}g.fillStyle='#fff';font(g,24,900);g.fillText(hot?'FLAMMABLE':'NON-FLAMMABLE',x,y+22);g.fillText('GAS',x,y+48);font(g,40,900);g.fillText('2',x,y+98);g.textAlign='left'},{roughness:.5});
/** Masking tape on a cylinder somebody filled again. */
P.taped=()=>Rig.print(1180,680,(g,w,h)=>{g.clearRect(0,0,w,h);g.save();g.translate(w/2,h*.44);g.rotate(-.035);g.fillStyle='#e6d6a4';g.fillRect(-430,-108,860,216);g.fillStyle='rgba(120,96,40,.14)';for(let i=0;i<34;i++)g.fillRect(-430+i*26,-108,3,216);g.fillStyle='#1b2a6b';g.textAlign='center';g.font='700 132px "Segoe Print","Bradley Hand","Comic Sans MS",cursive';g.fillText('used 410',0,46);g.restore();g.textAlign='left'},{transparent:true,roughness:.85});
/** The card on the deck in front of a cylinder. */
P.shelfCard=id=>Rig.print(620,250,(g,w,h)=>{const q=GAS[id],c=q.cls==='A1'?'#23546b':RED;g.textBaseline='alphabetic';g.fillStyle='#fbfbf7';g.fillRect(0,0,w,h);g.fillStyle=c;g.fillRect(0,0,16,h);g.fillStyle='#12171a';font(g,78,900);g.fillText(q.name,40,88);font(g,34,700);g.fillStyle='#4a545b';g.fillText(q.kind,42,138);
 g.fillStyle=c;g.fillRect(42,166,q.cls.length>2?112:84,56);g.fillStyle='#fff';font(g,42,900);g.fillText(q.cls,54,210);g.fillStyle='#4a545b';font(g,30,700);g.textAlign='right';g.fillText('Ozone harm',w-26,44);g.fillText('Warming',w-26,142);g.fillStyle='#12171a';font(g,56,900);g.fillText(q.odp||'0',w-26,98);font(g,64,900);g.fillText(q.gwp.toLocaleString('en-US'),w-26,204);g.textAlign='left'},{roughness:.6});
/** The safety groups of ASHRAE Standard 34. */
P.groups=()=>Rig.print(900,760,(g,w,h)=>{g.textBaseline='alphabetic';g.fillStyle='#f8f8f3';g.fillRect(0,0,w,h);g.fillStyle='#14202a';g.fillRect(0,0,w,110);g.fillStyle='#fff';font(g,56,900);g.fillText('SAFETY GROUPS',40,76);
 const X=[330,610],R=[['3','Burns easily','A3','B3','#d3122b'],['2','Burns','A2','B2','#e2622a'],['2L','Burns slowly','A2L','B2L','#eba23a'],['1','No flame spread','A1','B1','#3d8f5b']];R.forEach(([,t,a,b,c],i)=>{const y=140+i*122;g.fillStyle='#26323a';font(g,32,700);g.fillText(t,40,y+66);[a,b].forEach((k,j)=>{g.fillStyle=c;g.fillRect(X[j],y,250,106);g.fillStyle='#fff';font(g,60,900);g.textAlign='center';g.fillText(k,X[j]+125,y+76);g.textAlign='left'})});
 g.fillStyle='#26323a';font(g,30,700);g.textAlign='center';g.fillText('Lower toxicity',X[0]+125,672);g.fillText('Higher toxicity',X[1]+125,672);font(g,26,600);g.fillText('ASHRAE Standard 34',w/2,730);g.textAlign='left'},{roughness:.6});
P.supplySign=()=>Rig.print(1400,170,(g,w,h)=>{g.fillStyle='#0f2430';g.fillRect(0,0,w,h);g.fillStyle='#eaf6fb';g.textBaseline='middle';font(g,92,900);g.fillText('REFRIGERANTS',46,h/2+5);g.fillStyle='#53d3ea';font(g,46,800);g.textAlign='right';g.fillText('EPA card required',w-46,h/2+5);g.textAlign='left';g.textBaseline='alphabetic'},{roughness:.5});

/* ---------- molecules ---------- */
/* Bond lengths and ball sizes keep their real proportions, except that the balls are smaller so you can see the sticks. */
const ATOM={C:{r:.6,bond:0,color:'#2b3136',ink:'#fff'},H:{r:.4,bond:1.09,color:'#f4f6f6',ink:'#3a444b'},F:{r:.54,bond:1.35,color:'#cdea77',ink:'#2d4312'},Cl:{r:.84,bond:1.76,color:'#1d9c48',ink:'#fff'},O:{r:.52,bond:1.28,color:'#d9382f',ink:'#fff'}},once=form.once||((k,f)=>f());
const skinOf={},ballSkin=e=>skinOf[e]||(skinOf[e]=Rig.print(512,256,(g,w,h)=>{const a=ATOM[e];g.fillStyle=a.color;g.fillRect(0,0,w,h);g.fillStyle=a.ink;g.textAlign='center';g.textBaseline='middle';font(g,e.length>1?74:82,900);for(const u of [.25,.583,.917])g.fillText(e,u*w,h/2+3);g.textAlign='left';g.textBaseline='alphabetic'},{roughness:.26}));
/** One atom as its own part, `s` inches to the angstrom. */
const atom=(p,e,s,x=0,y=0,z=0)=>p.ball(ballSkin(e),ATOM[e].r*s,x,y,z,{seg:32});
/** An atom on its own, in feet, to drag about. */
G.atom=(e,s=2,name)=>Rig.gear((k,part)=>{const p=part(name||'atom'+e);atom(p,e,s)});
/* four bonds pointing to the corners of a tetrahedron: one up, three down and out */
const DIRS=[[0,1,0],...[110,350,230].map(a=>[Math.cos(a*PI/180)*.943,-.333,Math.sin(a*PI/180)*.943])];
const stick=(p,s,d,len,r=.13)=>p.tube(['plastic',{color:'#9aa4aa',rough:.35}],[[0,0,0],d.map(v=>v*len*s)],r*s,{seg:16});

/* ---------- the machine ---------- */
G.supplyHouse=()=>{
 const LAM=['paint',{color:'#46545d',rough:.5}],DARK=['powder',{color:'#1d2327'}],WOOD=['wood',{color:'#b98d5c'}],STEEL=['steel',{streak:[0,0,0,0],rough:.34}],GLASS=['glass',{clear:.16,rough:.05}],WHT=['plastic',{color:'#e9ecea',rough:.5}];
 const m=Rig.gear((k,part)=>{
  const refs={small:[],odp:[],o3:[],stick:[],bigAt:[]};
  /* the room */
  const wl=part('wall');wl.box(['paint',{color:'#6f808a',rough:.75}],132,98,1,0,49,-22.6);wl.many(['paint',{color:'#5c6c76',rough:.8}],new T.BoxGeometry(132,.5,.2),Array.from({length:24},(_,i)=>[0,42+i*2.3,-22.02]));wl.box(STEEL,132,.6,.5,0,98.2,-22.3);
  wl.print(P.supplySign(),44,5.4,-37,93.4,-21.9);const ps=part('groupsChart',-37,75,-21.85);ps.print(P.groups(),31,26.2,0,0,.06);ps.box(DARK,32,27.2,.3,0,0,-.1,{r:.1});
  const ct=part('counter');ct.box(LAM,116,34.4,24,0,20.8,-8);ct.box(DARK,113,3.6,22,0,1.8,-9);ct.box(WOOD,122,1.7,30,0,TOP-.85,-7,{r:.4,s:3});for(let i=0;i<5;i++)ct.box(['paint',{color:'#53636d',rough:.5}],21.6,29,.4,-46+i*23,20.6,4.1,{r:.14});
  /* the deck the cylinders stand on */
  const dk=part('deck');dk.box(['paint',{color:'#2a343a',rough:.55}],98,DECK-.3,15.5,-4,(DECK-.3)/2,RZ+.4,{r:.2});dk.box(['rubber',{color:'#14181b'}],97,.3,14.6,-4,DECK-.15,RZ+.2);
  for(const id in GAS){const c=part('card'+id.slice(1),ROW[id],2.05,RZ+8.34);c.print(P.shelfCard(id),9.2,3.71,0,0,.04);c.box(DARK,9.5,4,.1,0,0,-.03,{r:.04})}
  /* a can for car air conditioning */
  const cn=part('can134',33,TOP,3.4);cn.lathe('aluminum',[[0,0],[1.28,0,.1],[1.31,.2],[1.31,4.5,.05],[1.18,4.72,.1],[.62,5.1,.2],[.5,5.35,.05],[0,5.35]].reverse(),0,0,0,{seg:44});cn.add(once('canwrap',()=>new T.CylinderGeometry(1.325,1.325,3.9,44,1,true,-PI,2*PI)),Rig.print(1024,480,(g,w,h)=>{g.fillStyle='#0b62a8';g.fillRect(0,0,w,h);g.fillStyle='#fff';g.fillRect(0,h*.62,w,h*.2);for(const x of [171,512,853]){g.textAlign='center';g.fillStyle='#fff';font(g,76,900);g.fillText('R-134a',x,112);font(g,38,800);g.fillText('CAR A/C',x,176);font(g,29,800);g.fillText('Net weight 12 oz',x,232);g.fillStyle='#0b3558';font(g,29,800);g.fillText('Self-sealing valve',x,355)}g.textAlign='left'},{roughness:.4,metalness:.3}),0,2.45,0);cn.cyl('brass',.34,.7,0,5.6,0,{seg:20,bevel:.06});cn.cyl(['plastic',{color:'#1a1e21'}],.5,.36,0,6.05,0,{seg:20,bevel:.08});

  /* three test tubes: the same spark in each */
  const tb=part('tubes');tb.box(['wood',{color:'#6d4a2c'}],30,2,7,-10,TOP+1,-4,{r:.3,s:3});refs.tube={};
  [['a1','R-410A','A1','#23546b',-19],['a2l','R-454B','A2L',RED,-10],['a3','R-290','A3',RED,-1]].forEach(([id,gas,cls,c,x])=>{const t=part('tube'+id.toUpperCase(),x,TOP+2,-4);t.group.userData.eye=[0,9,0];t.sleeve(GLASS,1.35,18,.07,0,9.2,0,{seg:40}).renderOrder=6;t.sleeve('brass',1.55,.9,.24,0,.45,0,{seg:40});t.sleeve('brass',1.5,.4,.16,0,18.2,0,{seg:40});
   for(const s of [-1,1]){t.tube(STEEL,[[s*1.2,.9,0],[s*.5,1.3,0],[s*.12,1.5,0]],.05,{seg:10,bend:.1})}t.cyl(['plastic',{color:RED,rough:.35}],.5,.4,2.4,.15,1.6,{bevel:.1,seg:24});
   t.print(Rig.print(300,190,(g,w,h)=>{g.fillStyle='#fbfbf7';g.fillRect(0,0,w,h);g.fillStyle=c;g.fillRect(0,104,w,86);g.textAlign='center';g.fillStyle='#12171a';font(g,72,900);g.fillText(gas,w/2,78);g.fillStyle='#fff';font(g,70,900);g.fillText(cls,w/2,172);g.textAlign='left'},{roughness:.6}),4.4,2.8,0,-.6,3.66,[-.12,0,0]);
   const fl=t.at(0,0,0);fl.group.userData.keep=true;refs.tube[id]={g:fl.group,x}});

  /* molecule models: one big one, and three small ones to compare */
  const S=2.15,bx=-42,by=56,bz=-3,big=part('molBig',bx,by,bz);big.cyl(STEEL,.22,by-TOP-1.1,0,-(by-TOP)/2+.2,0,{seg:20});big.cyl(DARK,3.4,1,0,-(by-TOP)+.5,0,{bevel:.2,seg:48});refs.S=S;refs.big=[bx,by,bz];
  const bigAtom=(n,e,d)=>{const L=ATOM[e].bond*S,p=big.part(n,d[0]*L,d[1]*L,d[2]*L);atom(p,e,S);return p.group};atom(big.part('atomC'),'C',S);
  DIRS.forEach((d,i)=>{const g=big.at(0,0,0);g.group.userData.keep=true;stick(g,S,d,ATOM[['Cl','H','F','F'][i]].bond);refs.stick.push(g.group);refs.bigAt.push(d)});
  refs.Cl=bigAtom('atomCl','Cl',DIRS[0]);refs.H=bigAtom('atomH','H',DIRS[1]);refs.F=bigAtom('atomF','F',DIRS[2]);refs.F2=bigAtom('atomF2','F',DIRS[3]);
  const o3=big.part('ozone'),q=117*PI/360;[[-6.5,11.5,2],[-1.5,14.5,-1],[4.5,12,1.5],[9.5,15,-1.5],[13,10.5,1],[18,13.5,-1],[22,10,1.5]].forEach(([x,y,z],i)=>{const g=o3.at(x,y,z,[i*.7,i*1.3,i*.9]),L=ATOM.O.bond*1.5;g.group.userData.keep=true;const a=g.at(0,0,0),b=g.at(-Math.sin(q)*L,-Math.cos(q)*L,0),c=g.at(Math.sin(q)*L,-Math.cos(q)*L,0);for(const u of [a,b,c]){u.group.userData.keep=true;u.ball(ballSkin('O'),ATOM.O.r*1.5,0,0,0,{seg:20})}refs.o3.push({g:g.group,rest:[x,y,z],a:a.group,b:b.group,c:c.group,end:c.group.position.clone()})});
  const row=part('molRow');[['mol12','R-12',['Cl','Cl','F','F'],'CFC',1],['mol22','R-22',['Cl','H','F','F'],'HCFC',.055],['mol32','R-32',['H','H','F','F'],'HFC',0]].forEach(([n,t,E,kind,odp],i)=>{const s=1.28,x=-52+i*11.5,p=part(n,x,TOP+7.6,-3);p.cyl(STEEL,.14,6,0,-4.2,0,{seg:16});p.cyl(DARK,2.6,.7,0,-7.25,0,{bevel:.16,seg:44});atom(p,'C',s);E.forEach((e,j)=>{const d=DIRS[j],L=ATOM[e].bond*s;stick(p,s,d,ATOM[e].bond);atom(p,e,s,d[0]*L,d[1]*L,d[2]*L)});
   p.print(Rig.print(300,170,(g,w,h)=>{g.fillStyle='#fbfbf7';g.fillRect(0,0,w,h);g.textAlign='center';g.fillStyle='#12171a';font(g,78,900);g.fillText(t,w/2,82);g.fillStyle='#4a545b';font(g,48,800);g.fillText(kind,w/2,144);g.textAlign='left'},{roughness:.6}),4.2,2.38,0,-6.3,3,[-.2,0,0]);refs.small.push(p.group);
   const u=row.at(x+4.4,TOP,-5.4);u.sleeve(GLASS,.75,12.2,.06,0,6.4,0,{seg:28}).renderOrder=6;u.cyl(DARK,1.05,.4,0,.2,0,{bevel:.1,seg:32});const f=u.at(0,.42,0);f.group.userData.keep=true;f.cyl(['plastic',{color:'#e0352b',rough:.3}],.64,12,0,6,0,{seg:28});refs.odp.push({g:f.group,v:odp})});

  /* one house, and the carbon dioxide of one leak, to the same scale: .13 inch to the foot */
  const hs=part('house',19,TOP,-3);hs.box(['paint',{color:'#5f8f52',rough:.95}],25,.5,12,0,.25,0,{r:.2});hs.box(['paint',{color:'#4b5257',rough:.9}],25,.06,2.6,0,.53,4.2);hs.box(['paint',{color:'#d8cfbf',rough:.8}],4,2.3,3.2,-8.2,1.65,-1.2,{r:.04});hs.plate(['paint',{color:'#7a3f34',rough:.85}],[[-2.4,0],[2.4,0],[0,1.7]],3.7,-8.2,2.78,-1.2,{bevel:.03});hs.box(['paint',{color:'#8b5a3c'}],.42,1,.06,-8.2,1,.43);for(const x of [-9.4,-7])hs.box(['glass',{color:'#9fc4d6',clear:.8}],.62,.6,.06,x,1.75,.43);hs.box(['brick',{color:'#8d4a3a'}],.42,1.1,.42,-7,4.2,-1.6);
  const car=hs.part('carToy',-8.6,.58,4.2);car.plate(['paint',{color:'#2f74c0',rough:.3,coat:[.7,.12]}],[[-.98,.16],[-.95,.4,.08],[-.6,.46,.06],[-.32,.74,.08],[.36,.74,.08],[.64,.46,.06],[.95,.42,.08],[1,.16,.05]],.74,0,0,0,{bevel:.05});for(const x of [-.58,.58])for(const z of [-.36,.36])car.cyl('rubber',.17,.12,x,.17,z,{axis:'z',seg:20});for(const [x,z] of [[-5,-3.6],[-11.4,-3.8]]){hs.cyl(['wood',{color:'#5a3f28'}],.1,.8,x,.9,z,{seg:10});hs.ball(['paint',{color:'#39713d',rough:.95}],.85,x,1.9,z,{seg:16})}
  const bl=hs.part('balloon',3.4,.5,-1);bl.group.userData.keep=true;refs.balloon=bl.group;const bg=new T.Mesh(new T.SphereGeometry(1,48,32),Rig.skin('glass',{color:'#ffb347',clear:.34,rough:.12}));bg.renderOrder=5;bl.group.add(bg);
  // A dashed ring as big as the balloon of one car driven for a year, 10,141 pounds
  const cg=hs.part('carRing',3.4,.5+3.6,-1),dash=new T.MeshBasicMaterial({color:'#ffd27a',toneMapped:false});cg.group.userData.keep=true;for(let i=0;i<20;i++){const a=new T.Mesh(once('dash',()=>new T.TorusGeometry(3.6,.05,6,8,PI*2/20*.6)),dash);a.rotation.z=i*PI/10;a.userData.loose=true;cg.group.add(a)}

  /* a blend and a single gas boiling in glass tubes */
  const gd=part('glide',-10,TOP,-4);for(const x of [-16.5,16.5]){gd.box(DARK,1.2,17,1.6,x,8.5,-1.6,{r:.2});gd.box(DARK,4,.6,6,x,.3,-.6,{r:.2})}refs.glass={};
  for(const [id,y,t] of [['blend',13,'R-407C, a blend, at 70 psig'],['one',6.4,'R-22, one gas, at 70 psig']]){const u=gd.part(id==='blend'?'tubeBlend':'tubeOne',0,y,0);u.sleeve(GLASS,1.25,33,.07,0,0,0,{axis:'x',seg:36}).renderOrder=6;for(const x of [-16.6,16.6])u.cyl('brass',1.42,1.1,x,0,0,{axis:'x',bevel:.1,seg:36});u.print(Rig.print(900,96,(g,w,h)=>{g.fillStyle='#fbfbf7';g.fillRect(0,0,w,h);g.fillStyle='#12171a';font(g,52,800);g.textBaseline='middle';g.fillText(t,26,h/2+3);g.textBaseline='alphabetic'},{roughness:.6}),15,1.6,-7.6,-2.3,.7);refs.glass[id]={g:u.group,y}}
  const pb=gd.part('probe',-15,13,0);pb.group.userData.keep=true;refs.probe=pb.group;pb.sleeve('chrome',1.42,.7,.12,0,0,0,{axis:'x',seg:36});pb.box(['plastic',{color:'#e7b008',rough:.45}],4.2,2.6,.9,0,3,.4,{r:.3,s:3});pb.box(['plastic',{color:'#1b1f22'}],1,1.2,.6,0,1.6,.4,{r:.1});const scr=H.lcd(300,170,(g,w,h,st)=>{g.fillStyle='#11180f';font(g,104,900);g.textAlign='right';g.fillText((st.t??34).toFixed(0),w-86,122);font(g,48,800);g.fillText('°F',w-22,86);g.textAlign='left'});refs.screen=scr;pb.print(scr.m,3.2,1.8,0,3,.87);

  /* the chart on the wall, drawn again whenever the cylinder changes */
  const ch=part('ptChart',24,75.5,-21.8);ch.box(DARK,41,31,.4,0,0,-.12,{r:.12});const X=t=>150+t/130*980,Y=p=>800-p/500*650;
  const curve=(g,L,c,w)=>{g.strokeStyle=c;g.lineWidth=w;g.lineJoin='round';g.beginPath();L.forEach(([t,p],i)=>i?g.lineTo(X(t),Y(p)):g.moveTo(X(t),Y(p)));g.stroke()},ten=a=>a.map((p,i)=>[i*10,p]),r410=Array.from({length:14},(_,i)=>[i*10,Rig.cycle.psat(i*10)]).concat([[132,Rig.cycle.psat(132)]]);
  const pl=H.lcd(1200,900,(g,w,h,st)=>{g.fillStyle='#14202a';font(g,50,900);g.fillText('Pressure follows temperature',46,72);g.strokeStyle='#cfd5d4';g.lineWidth=2;g.fillStyle='#39464e';font(g,28,700);g.textAlign='right';for(let p=0;p<=500;p+=100){g.beginPath();g.moveTo(X(0),Y(p));g.lineTo(X(130),Y(p));g.stroke();g.fillText(p,X(0)-14,Y(p)+10)}g.textAlign='center';for(let t=0;t<=120;t+=20){g.beginPath();g.moveTo(X(t),Y(0));g.lineTo(X(t),Y(500));g.stroke();g.fillText(t+'°',X(t),Y(0)+40)}font(g,28,800);g.fillText('Temperature, °F',X(65),876);g.save();g.translate(46,Y(250));g.rotate(-PI/2);g.fillText('Pressure, psig',0,0);g.restore();g.textAlign='left';
   curve(g,ten(R134),'#2f7fc4',7);curve(g,ten(R22),'#3d9a48',7);curve(g,r410.filter(a=>a[1]<=500),'#c8405f',11);font(g,34,900);g.fillStyle='#c8405f';g.fillText('R-410A',X(76),Y(355));g.fillStyle='#3d9a48';g.fillText('R-22',X(112),Y(292));g.fillStyle='#2f7fc4';g.fillText('R-134a',X(108),Y(108));
   if(st.t!==undefined){const x=X(st.t),y=Y(Math.min(500,st.p));g.strokeStyle='#14202a';g.lineWidth=5;g.setLineDash([14,12]);g.beginPath();g.moveTo(X(0),y);g.lineTo(x,y);g.lineTo(x,Y(0));g.stroke();g.setLineDash([]);g.fillStyle='#ffb000';g.beginPath();g.arc(x,y,20,0,7);g.fill();g.lineWidth=6;g.stroke();g.fillStyle='#14202a';font(g,40,900);const tx=Math.min(x+30,880);g.fillText(`${Math.round(st.t)} °F, ${Math.round(st.p)} psig`,st.t>70?x-370:tx,y-32)}},{a:'#fafaf5',b:'#f1f1ea'});refs.chart=pl;ch.print(pl.m,40,30,0,0,.12);
  return refs});
 const U=m.userData.refs;

 /* ---------- the cylinders ---------- */
 const C=U.cyl={};for(const id in GAS){const q=GAS[id],n='c'+id.slice(1),c=C[id]=G.gasCylinder({a2l:q.cls!=='A1',gas:q.name,name:n,full:.8}),own=Rig.skin('paint',{color:GREEN,rough:.36,name:n});
  c.traverse(x=>{if(x.isMesh&&x.userData.part===undefined){let p=x;while(p&&!p.userData.part)p=p.parent;if(p?.userData.part===n+'Label'){x.material=P.drum(id);U[n+'Label']=x}}});
  // Paint that belongs to this cylinder alone, so its old color can come and go
  if(q.old){const was=new Set;c.traverse(x=>{if(!x.isMesh)return;let p=x;while(p&&!p.userData.part)p=p.parent;if(p?.userData.part!==n+'Cylinder')return;const h=x.material.color?.getHexString?.();if(h===new T.Color(GREEN).getHexString()){was.add(x);x.material=x.material.side===T.DoubleSide?Rig.skin('paint',{color:GREEN,rough:.36,name:n,side:T.DoubleSide}):own}});c.userData.skins=[...new Set([...was].map(x=>x.material))]}
  c.position.set(ROW[id]/12,DECK/12,RZ/12);m.add(c)}
 U.taped=null;
 const tip=U.tip=new T.Group(),mid=7.9;tip.userData={part:'tip',keep:true};tip.add(C.r410);C.r410.position.set(0,-mid/12,0);m.add(tip);
 /* a gauge on the R-410A cylinder's port */
 const gz=Rig.gear((k,part)=>{const refs={},p=part('cylGauge');p.group.userData.eye=[0,2.6,1.4];const s=p.at(0,0,0,[PI/2,0,0]);s.add(H.hexGeo(.36,.6),'brass',0,.34,0);p.cyl('brass',.2,1.5,0,0,1,{axis:'z'});p.cyl('brass',.34,.7,0,0,1.55,{seg:24,bevel:.08});p.cyl('brass',.17,1.4,0,.8,1.55);const q=p.at(0,2.9,1.62,[0,-.35,0]);refs.g=H.gauge(q,1.7,{max:500,step:100,minor:5,tint:'#a5283f',name:'R-410A',deep:.8,rim:'chrome',case:'chrome',num:42});return refs});
 C.r410.userData.mount(gz);U.gauge=gz;
 const rec=U.rec=G.cylinder({size:30,name:'rec'});rec.position.set(36/12,DECK/12,RZ/12);m.add(rec);rec.userData.set({fill:.3,temp:70});

 /* ---------- flames in the tubes ---------- */
 const FV='varying vec3 p,n,e;void main(){p=position;vec4 w=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);e=normalize(-w.xyz);gl_Position=projectionMatrix*w;}',FF='uniform vec3 ink,core;uniform float t,on;varying vec3 p,n,e;void main(){float f=pow(1.-abs(dot(normalize(n),normalize(e))),1.4),w=.82+.18*sin(t*9.+p.x*5.+p.z*7.);gl_FragColor=vec4(mix(ink,core,f)*(.45+1.5*f)*w*on,1.);}';
 const cap=[];for(let i=0;i<=16;i++){const r=1.24*Math.sin(i/16*PI/2);cap.push(new T.Vector2(Math.max(.001,r),1.25*Math.cos(i/16*PI/2)))}const capG=new T.LatheGeometry(cap,36),glowG=new T.CylinderGeometry(1.2,1.2,1,28,1,true),clock=Rig.clock||{value:0};
 for(const [id,ink,core] of [['a1','#000000','#000000'],['a2l','#5a63ff','#ffb36a'],['a3','#2f7bff','#bfe3ff']]){const b=U.tube[id],mt=()=>new T.ShaderMaterial({uniforms:{ink:{value:new T.Color(ink)},core:{value:new T.Color(core)},t:clock,on:{value:1}},vertexShader:FV,fragmentShader:FF,transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide});
  b.cap=new T.Mesh(capG,mt());b.glow=new T.Mesh(glowG,mt());b.spark=new T.Mesh(new T.SphereGeometry(.16,12,8),new T.MeshBasicMaterial({color:'#e9f4ff'}));b.spark.position.y=1.5;b.light=new T.PointLight(id==='a3'?'#8fc4ff':'#ffb978',0,2.2,1.6);b.g.add(b.cap,b.glow,b.spark,b.light);for(const x of [b.cap,b.glow,b.spark]){x.renderOrder=5;x.castShadow=false;x.raycast=()=>{}}}

 /* ---------- drops in the glass tubes ---------- */
 const rn=Rig.rng(11),N=150,drop=new T.IcosahedronGeometry(.21,1),INK={light:'#3fb6e6',heavy:'#f2a13b',one:'#6cc36a'};
 const fillTube=(id,kinds)=>{const L=[],mesh=new T.InstancedMesh(drop,Rig.skin('plastic',{color:'#ffffff',rough:.25,name:'drops'}),N),c=new T.Color;for(let i=0;i<N;i++){const heavy=kinds&&rn()<.52,u=rn(),s=!kinds?u:heavy?1-Math.pow(u,1.75):Math.pow(u,1.75);L.push([rn(),rn(),rn(),.04+.92*s,.8+rn()*.4]);mesh.setColorAt(i,c.set(kinds?heavy?INK.heavy:INK.light:INK.one))}mesh.castShadow=false;mesh.raycast=()=>{};mesh.frustumCulled=false;U.glass[id].g.add(mesh);U.glass[id].drops=mesh;U.glass[id].list=L};
 fillTube('blend',true);fillTube('one',false);
 /* The liquid itself: a pool that gets shallower to the right, and takes on the color of what is left in it. */
 for(const id of ['blend','one']){const n=60,k=14,R=1.17,p=[],c=[],ix=[],a=new T.Color(id==='one'?INK.one:INK.light),b=new T.Color(id==='one'?INK.one:INK.heavy),q=new T.Color;
  for(let i=0;i<=n;i++){const u=i/n,lv=Math.max(-.999,mix(.5,-1.02,u)),h=Math.acos(-lv);q.copy(a).lerp(b,step(.1,.85,u));for(let j=0;j<=k;j++){const f=-h+2*h*j/k;p.push((u-.5)*31.2,-Math.cos(f)*R,Math.sin(f)*R);c.push(q.r,q.g,q.b)}p.push((u-.5)*31.2,lv*R,Math.sin(h)*R,(u-.5)*31.2,lv*R,-Math.sin(h)*R);const w=q.clone().lerp(new T.Color('#fff'),.35);c.push(w.r,w.g,w.b,w.r,w.g,w.b)}
  const m1=k+3;for(let i=0;i<n;i++){for(let j=0;j<k;j++){const o=i*m1+j;ix.push(o,o+m1,o+1,o+1,o+m1,o+m1+1)}const o=i*m1+k+1;ix.push(o,o+m1,o+1,o+1,o+m1,o+m1+1)}
  const g=new T.BufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute(p.map(v=>v/12),3));g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.setIndex(ix);g.computeVertexNormals();const pool=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,roughness:.12,transparent:true,opacity:.62,side:T.DoubleSide,depthWrite:false}));pool.renderOrder=4;pool.userData={loose:true,keep:true};pool.raycast=()=>{};U.glass[id].g.add(pool)}
 const o=new T.Object3D;let flow=0;
 const pour=id=>{const g=U.glass[id],W=15.6;g.list.forEach(([a,b,c,s,z],i)=>{const u=(a+flow)%1,v=step(s-.015,s+.05,u),lv=mix(.62,-1.02,u),yl=mix(-1,Math.max(-.98,lv),b),yv=mix(Math.max(-.95,lv+.08),1,b),y=mix(yl,yv,v)*.8,w=Math.sqrt(Math.max(0,1-y*y))*.8,end=step(0,.03,u)*(1-step(.97,1,u));o.position.set((u-.5)*2*W,y*1.18,(c*2-1)*w*1.18);o.scale.setScalar(z*mix(1,.62,v)*end+.001);o.updateMatrix();g.drops.setMatrixAt(i,o.matrix)});g.drops.instanceMatrix.needsUpdate=true};

 /* ---------- how things stand ---------- */
 const named={};m.traverse(x=>{if(x.userData.part&&!named[x.userData.part])named[x.userData.part]=x});
 const now={old:0,burn:{a1:0,a2l:0,a3:0},eat:0,swap:0,odp:0,co2:0,at:'floor',temp:70,full:.8,tip:0,probe:0,tube:'blend',used:false,gauge:true,till:false,psi:201,tubeT:34};
 const gray=new T.Color(GREEN),tint=new T.Color,glide=[33.6,34.5,35.6,36.6,37.7,38.9,40,41.2,42.3,43.4,44.5],bond=(e,i)=>DIRS[i].map(v=>v*ATOM[e].bond*U.S),q0=V(),q1=V();
 const set=(v={})=>{Object.assign(now,v,{burn:{...now.burn,...v.burn}});
  if('old'in v)for(const id in C)for(const s of C[id].userData.skins||[])s.color.copy(gray).lerp(tint.set(GAS[id].old),now.old);
  if('burn'in v||!set.once)for(const id in U.tube){const b=U.tube[id],t=now.burn[id],y=mix(1.4,17.4,t),lit=id!=='a1'&&t>.03&&t<1;b.spark.visible=t>0&&(id==='a1'||t<.05);b.cap.visible=b.glow.visible=lit;b.cap.position.y=y-.6;b.cap.scale.setScalar(Math.min(1,.2+t*8));b.glow.scale.set(1,Math.max(.01,y-1.2),1);b.glow.position.y=1.2+(y-1.2)/2;b.glow.material.uniforms.on.value=id==='a3'?.42:.2;b.light.intensity=lit?(id==='a3'?3.4:1.3):b.spark.visible?.8:0;b.light.position.y=y}
  if('eat'in v||'swap'in v||!set.once){const e=now.eat,home=q0.set(...bond('Cl',0)),n=U.o3.length,i=Math.min(n-1,Math.floor(e)),f=e-i;U.Cl.visible=now.swap<.5;
   if(e<=0)U.Cl.position.copy(home);else{const a=i?q1.set(...U.o3[i-1].rest):q1.copy(home);U.Cl.position.copy(a).lerp(tint2.set(...U.o3[i].rest),step(0,.62,f));if(e>=n)U.Cl.position.set(...U.o3[n-1].rest)}
   U.o3.forEach((x,j)=>{const t=clamp(e-j-.55,0,1);x.g.position.set(x.rest[0]+t*(j%2?1.8:-1.6),x.rest[1]+t*2.6,x.rest[2]+t*(j%3-1));x.c.position.copy(x.end).multiplyScalar(1+t*2.4);x.c.scale.setScalar(Math.max(.001,1-step(.25,.9,t)));const s=1-.72*step(.55,1,clamp((e-j-1.2)/1.6,0,1));x.g.scale.setScalar(Math.max(.001,s))});
   U.stick[0].scale.setScalar(now.swap<.5?1:ATOM.H.bond/ATOM.Cl.bond)}
  if('odp'in v||!set.once)U.odp.forEach(x=>{x.g.scale.y=Math.max(.0005,x.v*now.odp);x.g.visible=x.v*now.odp>.002});
  if('co2'in v||!set.once){const r=Math.cbrt(6*now.co2*8.74/PI)/2*.13;U.balloon.scale.setScalar(Math.max(.001,r));U.balloon.position.y=.5+r;U.balloon.visible=r>.05}
  if('temp'in v||'full'in v||'at'in v||'tip'in v||!set.once){const b=now.at==='bench',a=now.tip*PI/180,lift=Math.abs(Math.cos(a))*mid+Math.abs(Math.sin(a))*4.75;now.psi=now.full<=0?now.gas??0:Rig.cycle.psat(now.temp);tip.position.set((b?BENCH[0]:ROW.r410)/12,((b?BENCH[1]:DECK)+lift)/12,(b?BENCH[2]:RZ)/12);tip.rotation.z=a;tip.updateMatrixWorld(true);const y=C.r410.position.y;C.r410.userData.set({full:clamp(now.full*(1+(now.temp-70)*.0024),0,.97)});C.r410.position.y=y;gz.visible=b&&now.gauge;gz.userData.refs.g.userData.to(now.psi);U.chart.set(b?{t:now.temp,p:now.psi}:{t:undefined})}
  // For the question who can buy what, one more cylinder stands on the counter
  if('till'in v||!set.once)C.r454.position.set((now.till?21:ROW.r454)/12,(now.till?TOP:DECK)/12,(now.till?-3:RZ)/12);
  if('probe'in v||'tube'in v||!set.once){const s=clamp(now.probe,0,1);U.probe.position.set(mix(-15,15,s),U.glass[now.tube].y,0);const i=Math.min(9,Math.floor(s*10));now.tubeT=now.tube==='one'?41:mix(glide[i],glide[i+1],s*10-i);U.screen.set({t:now.tubeT})}
  if('used'in v||!set.once){const l=U.c404Label;if(now.used&&!U.taped)U.taped=P.taped();if(!U.cleanLabel)U.cleanLabel=l.material;l.material=now.used?U.taped:U.cleanLabel;named.card404.visible=!now.used}
  set.once=1;return now};
 const tint2=V();
 const seen=x=>{while(x){if(!x.visible)return false;x=x.parent}return true};
 const tick=dt=>{if(named.glide.visible&&seen(named.glide)){flow=(flow+dt*.05)%1;pour('blend');pour('one')}for(const id in U.tube)U.tube[id].spark.scale.setScalar(.7+Math.random()*.7)};
 const A=U.big;
 Object.assign(m.userData,{refs:U,named,set,now,tick,GAS,ROW,BENCH,TOP,
  show:(l,on)=>{for(const n of [].concat(l)){named[n].visible=on;if(n==='molRow')for(const g of U.small)g.visible=on;if(n==='tubes')for(const id in U.tube)named['tube'+id.toUpperCase()].visible=on}},
  /** Where each atom of the big model sits, in feet, so another atom can be dragged there. */
  atomAt:(i,e)=>{const d=bond(e,i);return[(A[0]+d[0])/12,(A[1]+d[1])/12,(A[2]+d[2])/12]},SCALE:U.S,attach(rig){rig.tick(tick)}});
 set({});pour('blend');pour('one');return m};

/* ---------- names ---------- */
const NAMES={wall:['Wall','The back of the store.'],counter:['Counter','Where you show your EPA card.'],deck:['Deck','Keeps the cylinders upright and dry.'],groupsChart:['Safety group chart','Letter for toxicity, number for fire.'],ptChart:['Pressure chart','Shows the pressure a refrigerant has at each temperature.'],
 can134:['Small can','12 ounces of R-134a for a car, with a valve that seals itself.'],tubes:['Test tubes','Each holds a gas mixed with air, and a spark.'],tubeA1:['R-410A tube','Class A1.'],tubeA2L:['R-454B tube','Class A2L.'],tubeA3:['R-290 tube','Class A3. R-290 is propane.'],
 molBig:['Molecule model','A model of one R-22 molecule.'],atomC:['Carbon','Holds the molecule together.'],atomCl:['Chlorine','The atom that harms ozone.'],atomF:['Fluorine','Makes the molecule steady and hard to burn.'],atomF2:['Fluorine','Makes the molecule steady and hard to burn.'],atomH:['Hydrogen','Helps the molecule break down sooner. More of it means it can burn.'],atomNew:['Hydrogen atom','The smallest atom there is.'],ozone:['Ozone','Three oxygen atoms. High up, it blocks the sun’s ultraviolet light.'],
 molRow:['Three molecules','One of each family.'],mol12:['R-12, a CFC','Chlorine, fluorine and carbon.'],mol22:['R-22, an HCFC','Hydrogen, chlorine, fluorine and carbon.'],mol32:['R-32, an HFC','Hydrogen, fluorine and carbon. No chlorine.'],
 house:['Model house','A 30 foot wide house, to set the scale.'],carToy:['Model car','A car to the same scale.'],carRing:['One car, one year','The carbon dioxide an average car gives off in a year.'],balloon:['Carbon dioxide balloon','How much carbon dioxide would warm the planet as much as the leak.'],
 glide:['Glass tubes','Refrigerant boils from left to right.'],tubeBlend:['Blend in a glass tube','R-407C: R-32, R-125 and R-134a together.'],tubeOne:['One gas in a glass tube','R-22 by itself.'],probe:['Thermometer','Reads the temperature where you put it.'],tip:['R-410A cylinder','A 25 pound disposable cylinder.'],cylGauge:['Pressure gauge','Reads the pressure in the cylinder.'],
 recBody:['Recovery cylinder','Gray with a yellow top. This is the kind you may fill again.'],recCollar:['Recovery cylinder collar','Guards the valves. The stamped numbers are on it.'],recTag:['Recovery cylinder tag','Says which used refrigerant is inside.'],recLiquid:['Recovery cylinder liquid valve','Its tube reaches the bottom.'],recVapor:['Recovery cylinder vapor valve','Opens at the top.']};
for(const id in GAS){const q=GAS[id],n=id.slice(1);Object.assign(NAMES,{['c'+n+'Cylinder']:[q.name+' cylinder','A disposable cylinder. Never refill it.'],['c'+n+'Label']:[q.name+' label','Says what is inside and how it can hurt you.'],['c'+n+'Valve']:[q.name+' valve','Opens and closes the cylinder.'],['c'+n+'Port']:[q.name+' port',q.cls==='A1'?'Right-hand threads.':'Left-hand threads.'],['c'+n+'Band']:[q.name+' red band','Means flammable.'],['c'+n+'Relief']:[q.name+' relief valve','Lets pressure out if it gets too high, then shuts again.'],['c'+n+'Disc']:[q.name+' relief disc','Bursts once if the pressure gets too high.'],['card'+n]:[q.name+' card',`Class ${q.cls}. Ozone harm ${q.odp}. Warming number ${q.gwp.toLocaleString('en-US')}.`]})}
Object.assign(Rig.PARTS=Rig.PARTS||{},NAMES);
})();
