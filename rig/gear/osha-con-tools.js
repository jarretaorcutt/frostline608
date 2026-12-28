/* Rig gear: a tool area on a building site. A tool table with a gang box, a circular saw, a table saw, two nail guns, a compressor, a bench of power tools, a powder-actuated station, a jack and a generator. For course/play/con-tools.js. Inches in, feet out. Comes after people and place.
   const g=Rig.Gear.ctSite(), S=g.userData;
   +z faces you. The stations stand in a row from left (x 0) to right.
   S.set({...})   leave out what does not change
     table   'gang' 'pry' 'own' 'round'   what lies on the tool table
     drill   [x,z,turn]   where the drill with the cut cord lies     tag 0..1 a red tag on it     bin 0..1 the lid of the lockbox is shut
     pry     0..1 the form board comes up
     gopen   0..1 the lower guard of the circular saw is up     wedge 0..1 the wooden wedge is pulled out
     spread  [x,y,z] of the loose spreader     hood 0..1 the hood of the table saw is down     feed 0..1 the board goes through
     shots   0..1 nails from the two guns     bore  hose inside diameter in inches     clip 0..1 pins in the couplings
     hand    0..1 the button of the drill is locked on (step 8)
     pat     'bench' or 'wall'     pin 0..1     lift 0..1 the jack goes up     capOn 0..1     crib 0..3 rows     plankAt [x,y,z]
     engine  0..1 it runs     pour 0..1 the fuel can tips     folk {name:[x,z,turn]}
   S.spots(), S.plank, S.spreader    for the two things a student carries.   Rig.places.ctSite   the site around it */
(function(){
'use strict';
const T=THREE,Rig=window.Rig,PI=Math.PI,{form,V,pile,rng,clamp,mix}=Rig,G=Rig.Gear||(Rig.Gear={}),P=Rig.prints||(Rig.prints={}),{lampSet,pileMat}=Rig._place;
const X={tab:0,saw:200,ts:370,nail:540,air:720,sw:920,pat:1100,jack:1290,fuel:1460},TOP=34;
const F=n=>n/12;

/* ---------- prints ---------- */
const font=(g,px,w=800)=>{g.font=`${w} ${px}px Inter,Arial,sans-serif`};
const card=(w,h,bg,list,more)=>Rig.print(w,h,g=>{g.fillStyle=bg;g.fillRect(0,0,w,h);more?.(g,w,h);g.textAlign='center';g.textBaseline='middle';for(const [t,y,s,c='#14181b',k=800] of list){g.fillStyle=c;font(g,s,k);g.fillText(t,w/2,y,w-24)}g.textAlign='left';g.textBaseline='alphabetic'},{roughness:.7});
const band=(y,h,c)=>(g,w)=>{g.fillStyle=c;g.fillRect(0,y,w,h)};
const WHITE='#f7f5ee',INK='#14181b',RED='#c3241b';

Object.assign(Rig.PARTS,{
 ctGang:['Gang box','The crew’s steel tool box.'],ctChisel:['Left chisel','The end you strike has spread out like a mushroom.'],ctChiselOk:['Middle chisel','The end you strike is clean and beveled.'],
 ctHammer:['Right hammer','Look along the wooden handle.'],ctHammerOk:['Left hammer','Tight head, whole handle.'],ctWrench:['Right wrench','Look at the jaws.'],ctWrenchOk:['Left wrench','The jaws are square and true.'],
 ctDrill:['Electric drill','Follow the cord.'],ctScrew:['Flat screwdriver','It is made to turn slotted screws.'],ctPryChisel:['Cold chisel','It is made to cut metal when you strike it.'],ctPry:['Flat pry bar','It is made to lift boards and pull nails.'],ctForm:['Form board','Nailed down, and it has to come off.'],
 ctTags:['Red tags','They say “Do not use”.'],ctBin:['Lockbox for bad tools','Out of reach until somebody repairs or replaces them.'],ctSpare:['Spare drill','Checked, with a whole cord.'],ctTable:['Tool table','Where you lay tools out to check them.'],
 ctSaw:['Circular saw','A handheld saw with a round blade.'],ctWedge:['Wooden wedge','Somebody jammed it in the guard.'],ctLower:['Lower guard','It should swing back over the teeth on its own.'],ctUpper:['Upper guard','It covers the top of the blade all the time.'],ctBlade:['Saw blade','Sharp teeth. It keeps spinning after you let go.'],ctShoe:['Base plate','The flat plate that rides on the wood.'],ctHorse:['Sawhorses','They hold the work.'],
 ctTable5:['Table saw','The blade sticks up through the table.'],ctHood:['Blade hood','It rides on top of the wood and covers the teeth.'],ctSpread:['Spreader','A thin steel blade. It keeps the cut open so the wood cannot pinch.'],ctStick:['Push stick','It moves the wood, so your fingers do not.'],ctFence:['Fence','It guides the board.'],
 ctSeq:['Nail gun, full sequential trigger','Push the tip to the wood first, then pull the trigger. One nail each time.'],ctBump:['Nail gun, contact trigger','Hold the trigger, and every bump of the tip can fire a nail.'],ctStud:['Stud wall','Where the nails go.'],
 ctComp:['Air compressor','It makes the air.'],ctHose:['Air hose','It carries the air to the tool.'],ctValve:['Safety device','It cuts the flow if the hose breaks.'],ctHammerAir:['Chipping hammer','An air tool that strikes hard.'],ctClip:['Clip on the coupling','It holds the joint so it cannot pop apart.'],ctBore:['Hose end','The number is the space inside.'],
 ctCirc:['Circular saw','A handheld saw with a round blade.'],ctDrill8:['Drill','For holes and screws.'],ctJig:['Small jigsaw','Its thin blade is no wider than a quarter inch at the shank.'],ctChain:['Chain saw','A chain of teeth.'],ctRack:['Tool bench','Four tools, four kinds of switch.'],
 ctCard:['Training card','It shows that this worker was trained on this tool.'],ctPat:['Powder-actuated tool','A small charge drives a steel pin.'],ctLoads:['Loads','The small cartridges that fire the tool.'],ctConc:['Solid concrete','A pin can hold here.'],ctTile:['Glazed tile','Hard and brittle. It can shatter.'],ctDrywall:['Drywall','Soft. A pin can go right through.'],
 ctJack:['Bottle jack','Its rated load is marked on it.'],ctPlank:['Wood block','A wide, solid piece.'],ctCapBlock:['Wood on the cap','So steel does not sit on steel.'],ctCrib:['Cribbing','Stacked blocks that hold the load if the jack gives way.'],ctBeam:['Steel beam','Heavy. It must not slip.'],
 ctGen:['Generator','Runs on gasoline.'],ctSwitch:['Engine switch','Turns the engine off.'],ctCan:['Safety can','A metal fuel can with a lid that springs shut.'],ctExt:['Fire extinguisher','Ready, close by.'],
 ctMan:['Worker','Hard hat, safety glasses and bright vest.']});

/* ---------- people ---------- */
const LIME=['cloth',{color:'#c6e61a',rough:.55}],ORANGE=['cloth',{color:'#ff6a13',rough:.55}],SILVER=['gloss',{color:'#dfe6ea',rough:.3}];
/** Skin peeled off the shirt, a little fatter. */
const peel=(body,cloth,want,grow)=>{const pos=[],nor=[];body.updateMatrixWorld(true);const inv=body.children[0].matrixWorld.clone().invert(),a=V(),n=V(),m=new T.Matrix4(),nm=new T.Matrix3();body.traverse(o=>{if(!o.isMesh||o.material!==cloth)return;const g=o.geometry,p=g.attributes.position,q=g.attributes.normal,ix=g.index;m.copy(inv).multiply(o.matrixWorld);nm.getNormalMatrix(m);for(let i=0;i<(ix?ix.count:p.count);i+=3){const t=[0,1,2].map(j=>ix?ix.getX(i+j):i+j),v=t.map(j=>a.fromBufferAttribute(p,j).applyMatrix4(m).toArray());if(!v.every(want))continue;t.forEach((j,e)=>{const d=n.fromBufferAttribute(q,j).applyMatrix3(nm).normalize().toArray();pos.push(v[e][0]+d[0]*grow,v[e][1]+d[1]*grow,v[e][2]+d[2]*grow);nor.push(...d)})}});
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(pos.length/3*2),2));g.setIndex(Array.from({length:pos.length/3},(_,i)=>i));return g};
const person=(o={})=>{const m=new T.Group();m.name='ctMan';m.userData.part='ctMan';m.userData.keep=true;const {hat='#f2c230',...q}=o,body=G.person({pants:'#38424b',sit:false,pose:'stand',cut:'short',fine:.35,...q});m.add(body);
 m.add(Rig.gear(k=>{const cloth=Rig.skin('cloth',{color:q.color});
  const mid=(lo,hi,side=7.2)=>v=>v[1]>lo&&v[1]<hi&&Math.abs(v[0])<side-clamp((v[1]-46)/9,0,1)*1.6&&v[2]<6.4&&!(v[2]>0&&v[1]>49&&Math.abs(v[0])<(v[1]-49)*.34);
  k.add(peel(body,cloth,mid(36,59.5),.28),LIME);for(const y of [39.4,44]){k.add(peel(body,cloth,mid(y,y+2.4),.38),ORANGE);k.add(peel(body,cloth,mid(y+.6,y+1.8),.46),SILVER)}
  const h=['gloss',{color:hat}],blk=['plastic',{color:'#1b2024'}];
  k.lathe(h,[[0,69.9],[2.6,69.5,1],[4.9,66.4,1.4],[5.2,63.9],[0,63.9]],0,0,-.3,{seg:28});k.cyl(h,5.9,.4,0,63.9,.4,{seg:28,bevel:.15});
  for(const e of [-1,1]){k.box(['glass',{color:'#bfe0ea',clear:.4}],2.1,1.35,.14,e*1.32,62.95,5.1,{r:.05});k.box(blk,2.3,.28,.24,e*1.32,63.65,5.1,{r:.08});k.box(blk,.2,.3,5,e*3.05,63.5,2.6,{r:.05})}}));
 return m};

/* ---------- pieces used more than once ---------- */
const STEEL=['paint',{color:'#9aa4aa',rough:.3,metal:.6}],DARK=['paint',{color:'#2b3238'}],YEL=['paint',{color:'#f2b51d',rough:.45}],ORG=['paint',{color:'#e2661b',rough:.45}],REDP=['paint',{color:'#b92d1f',rough:.45}],BLK=['rubber',{color:'#1b1f22'}],PINE=['wood',{color:'#d2a86c'}],PINE2=['wood',{color:'#b98c52'}],GRN=['paint',{color:'#2f7d4a'}],CORD=['rubber',{color:'#e8751a',rough:.5}];
/** A drill on its side: nose toward -x, grip toward +z. cut: the cord is split open. */
const drill=(k,cut,color=YEL)=>{const m=color;k.cyl(m,2.6,8,0,2.6,0,{axis:'x',seg:20,bevel:.7});k.cyl(DARK,1.9,2,-4.9,2.6,0,{axis:'x',seg:18});k.cyl('chrome',.95,2.2,-7,2.6,0,{axis:'x',seg:14});k.cyl('steel',.28,3.4,-9.6,2.6,0,{axis:'x',seg:8});
 k.box(m,3.4,3.6,6.6,1.4,1.9,4.5,{r:1,rot:[0,.18,0]});k.box(DARK,4.6,3.8,3.2,2.3,1.95,8.8,{r:.8,rot:[0,.18,0]});k.box(REDP,1,1.3,1.6,-.6,2.2,3.6,{r:.3});
 if(cut){k.tube(CORD,[[2.8,.8,10.2],[5.2,.6,12.6],[7.6,.6,11.6],[8.4,.6,9]],.6,{soft:true,steps:20,seg:8});k.tube(CORD,[[9.3,.6,5.4],[9.6,.6,1],[7,.6,-4],[9,.6,-9],[14,.6,-10]],.6,{soft:true,steps:28,seg:8});
  for(const [dx,dy,dz] of [[0,0,0],[.55,.3,.1],[-.5,.25,0]]){k.tube('copper',[[8.4+dx*.4,.7,9],[8.7+dx,1+dy,7.6+dz],[8.9+dx*1.6,.8+dy,6.6]],.16,{soft:true,steps:8,seg:5});k.tube('copper',[[9.3+dx*.4,.7,5.4],[9+dx,.9+dy,6.2]],.16,{seg:5})}
  k.tube(['rubber',{color:'#f5f1e6'}],[[8.4,.65,9.1],[8.55,.75,8.2]],.42,{seg:8});k.tube(['rubber',{color:'#f5f1e6'}],[[9.3,.65,5.3],[9.15,.75,6.0]],.42,{seg:8})}
 else k.tube(CORD,[[2.8,.8,10.2],[6,.6,13],[9.6,.6,9],[9.6,.6,1],[7,.6,-4],[9,.6,-9],[14,.6,-10]],.6,{soft:true,steps:40,seg:8})};
/** A circular saw seen from its blade side. The arbor is at 0,0. Flat parts stand in the x y plane. */
const circBase=(k,o={})=>{k.box(STEEL,19,.5,7,1.5,-3,-1.8,{r:.15});/* motor and handle, behind the blade */
 k.cyl(o.color||ORG,3.1,5,.3,.4,-4.6,{axis:'z',seg:26,bevel:.6});k.cyl(DARK,2.2,2.4,.3,.4,-8.2,{axis:'z',seg:22});
 k.tube(o.color||ORG,[[-3.6,2.6,-3],[-6.6,6.6,-3],[-3,9,-3],[2,8,-3],[3.4,4.4,-3]],1.05,{soft:true,steps:24,seg:10});k.tube(BLK,[[-5.4,7.4,-3],[-1.5,9,-3]],1.3,{seg:10});k.box(REDP,1.2,1.6,1,-3.4,7,-3,{r:.3})};
const teeth=(R,n=28)=>{const p=[];for(let i=0;i<n;i++){const a=i/n*PI*2;p.push([Math.cos(a)*R,Math.sin(a)*R]);p.push([Math.cos(a+PI/n*.9)*(R-.75),Math.sin(a+PI/n*.9)*(R-.75)])}return p};
const arc=(r0,r1,a0,a1,n=20)=>{const p=[];for(let i=0;i<=n;i++){const a=a0+(a1-a0)*i/n;p.push([Math.cos(a)*r1,Math.sin(a)*r1])}for(let i=n;i>=0;i--){const a=a0+(a1-a0)*i/n;p.push([Math.cos(a)*r0,Math.sin(a)*r0])}return p};
const horse=(k,x,z,h=30)=>{const q=k.part('ctHorse',x,0,z);q.box(PINE,4,3.5,26,0,h-1.8,0,{r:.2});for(const dz of [-10,10])for(const s of [-1,1])q.box(PINE2,1.8,h-1,3,s*4.4,h/2-1,dz,{r:.2,rot:[0,0,s*.19]})};
const worktop=(k,x,w,d,top=TOP,m=PINE)=>{k.box(m,w,1.6,d,x,top-.8,0,{r:.25});for(const sx of [-1,1])for(const sz of [-1,1])k.box(PINE2,3.5,top-1.6,3.5,x+sx*(w/2-4),(top-1.6)/2,sz*(d/2-4),{r:.2})};

G.ctSite=()=>{const R={},keep=(q,n)=>{q.group.userData.keep=true;if(n)R[n]=q.group;return q};
 const now={table:'gang',drill:[40,0,0],tag:0,bin:0,pry:0,gopen:1,wedge:0,spread:[X.ts+14,TOP+2.2,13],hood:0,feed:0,shots:0,bore:.375,clip:0,hand:0,pat:'bench',pin:0,lift:0,capOn:0,crib:0,plankAt:[X.jack+18,.9,16],engine:1,pour:0,folk:{}};
 const g=Rig.gear((k,part)=>{
  /* ---------- the tool table and the gang box ---------- */
  {worktop(k,X.tab,112,34,TOP);k.box(['cloth',{color:'#314a52',rough:.9}],106,.3,29,X.tab,TOP+.1,0,{r:.1});
   const gb=part('ctGang',X.tab-12,0,-38);const gbm=['paint',{color:'#d9721e',rough:.55}];gb.box(gbm,62,27,22,0,16,0,{r:1.2});gb.box(DARK,64,3,24,0,2,0,{r:.6});gb.box(DARK,56,1,17,0,29.6,0,{r:.2});const lid=gb.at(0,30,-11,[-.3,0,0]);lid.box(gbm,62,22,2,0,11,0,{r:.9});lid.print(card(720,200,'#d9721e',[['GANG BOX',106,128,WHITE,900]]),40,11,0,11,1.1);gb.box('chrome',5,2,1,-18,25,11.4,{r:.3});gb.box('chrome',5,2,1,18,25,11.4,{r:.3})}
  const set=(n)=>{const q=k.at(0,TOP+.35,0);q.group.userData.keep=true;R[n]=q.group;return q};
  const gang=set('setGang');
  const tool=(q,name,x,z=0,rot=0)=>{const p=q.part(name,X.tab+x,0,z,[0,rot,0]);keep(p);return p};
  /* chisels: the struck end toward -z */
  const chisel=(p,bad)=>{p.cyl(['paint',{color:'#56646d',rough:.35,metal:.55}],1.15,16,0,1.15,0,{axis:'z',seg:6});p.plate('chrome',[[-1.5,0],[1.5,0],[1.9,3.4],[-1.9,3.4]],.55,0,1,7.6,{rot:[PI/2,0,0]});
   if(bad){p.cyl(['paint',{color:'#7d5a48',rough:.5,metal:.4}],2.7,.9,0,1.5,-8.4,{axis:'z',seg:14,bevel:.4});for(let i=0;i<9;i++){const a=i/9*PI*2;p.ball(['paint',{color:'#8a624c',rough:.5,metal:.4}],.75,Math.cos(a)*2.4,1.5+Math.sin(a)*1.6,-8.2+(i%3)*.5,{seg:8})}}
   else{p.cyl('chrome',.75,1.2,0,1.15,-8.5,{axis:'z',seg:12,r2:1.15,bevel:.1})}};
  chisel(tool(gang,'ctChisel',-43,0),true);chisel(tool(gang,'ctChiselOk',-1,0),false);
  const hammer=(p,bad)=>{p.cyl(PINE,.95,17,0,1,1.5,{axis:'z',seg:12,bevel:.3});p.box(DARK,2.5,2.4,8.6,0,1.3,-8.2,{r:.5,rot:[0,PI/2,0]});p.cyl('chrome',1.35,1.2,-4.6,1.3,-8.2,{axis:'x',seg:14});
   if(bad){const c=['plastic',{color:'#2a1608'}];[[-.25,-4.5,.28],[.2,-2.2,-.3],[-.2,.2,.28],[.22,2.6,-.3],[-.15,5,.2]].forEach(([x,z,r])=>p.box(c,.55,.3,3.1,x,1.98,z,{r:.05,rot:[0,r,0]}));p.box(PINE2,.55,.45,5.5,-1.3,2.1,1.5,{r:.1,rot:[.14,-.22,0]})}};
  hammer(tool(gang,'ctHammerOk',-29,0),false);hammer(tool(gang,'ctHammer',-15,0),true);
  const wrench=(p,bad)=>{const m=['paint',{color:'#aab4ba',rough:.25,metal:.75}];p.box(m,2.2,.9,13,0,.55,2.5,{r:.3});p.cyl(m,2,.9,0,.55,9,{seg:18});p.cyl(DARK,.9,1,0,.55,9,{seg:14});
   p.cyl(m,2.4,.9,0,.55,-4.6,{seg:20});const jaw=(s,open,a)=>p.box(m,1.5,.9,5.2,s*open,.56,-8.4,{r:.3,rot:[0,s*a,0]});bad?(jaw(-1,2.9,.42),jaw(1,1.7,-.04)):(jaw(-1,1.55,0),jaw(1,1.55,0))};
  wrench(tool(gang,'ctWrenchOk',13,0),false);wrench(tool(gang,'ctWrench',28,0),true);
  /* the drill with the cut cord, the spare and the lockbox */
  {const p=keep(part('ctDrill',40,TOP+.35,0),'drill');drill(p,true);const t=keep(p.at(-1,5.4,0),'tagOn');t.box(['paper',{color:RED}],5.6,.12,7.4,0,0,-.5,{r:.05,rot:[0,.2,0]});t.print(card(280,360,RED,[['DO NOT',110,62,WHITE,900],['USE',196,84,WHITE,900],['cut cord',296,44,WHITE]]),5.4,7,0,.12,-.5,[-PI/2,0,.2])}
  const pry=set('setPry');
  {const f=keep(pry.part('ctForm',X.tab-28,0,0),'formG');f.box(PINE2,30,3.5,7,0,1.8,0,{r:.3});const up=keep(f.at(-13,3.6,0),'formUp');up.box(PINE,30,1.6,9,13,.8,0,{r:.25});for(const x of [3,13,23])up.cyl(DARK,.55,.4,x,1.75,0,{seg:8});
   const s=tool(pry,'ctScrew',0,0);s.cyl(['gloss',{color:'#2b6ea8'}],1.25,7,0,1.3,5,{axis:'z',seg:10,bevel:.6});s.cyl('chrome',.45,11,0,1.3,-4,{axis:'z',seg:8});s.box('chrome',1.4,.35,1.6,0,1.3,-10,{r:.1});
   chisel(tool(pry,'ctPryChisel',15,0),false);
   const b=tool(pry,'ctPry',31,0);R.pryBar=b.group;b.box(['paint',{color:'#1d4f8f',rough:.35}],2.8,.8,18,0,.5,0,{r:.25});b.box(['paint',{color:'#1d4f8f'}],2.8,.8,4.4,0,1.6,-10.3,{r:.25,rot:[.6,0,0]});b.box('chrome',3,.4,2,0,2.8,-12.2,{r:.1,rot:[.6,0,0]});b.box('chrome',3,.5,2.4,0,.4,10,{r:.1})}
  const round=set('setRound');
  {const tg=tool(round,'ctTags',-20,0);for(let i=0;i<4;i++)tg.box(['paper',{color:i%2?'#a81e16':RED}],9,.3,12,i*.3,.2+i*.32,i*.2,{r:.1,rot:[0,.1-i*.05,0]});tg.print(card(280,360,RED,[['DANGER',70,62,WHITE,900],['DO NOT',170,62,WHITE,900],['USE',260,84,WHITE,900]]),8.6,11.4,.9,1.55,.6,[-PI/2,0,-.05]);
   const bin=tool(round,'ctBin',5,-1);const rm=REDP;bin.box(rm,26,1,18,0,.5,0,{r:.2});for(const s of [-1,1]){bin.box(rm,26,9,1,0,5,s*8.5,{r:.3});bin.box(rm,1,9,18,s*12.5,5,0,{r:.3})}bin.print(card(720,190,'#b92d1f',[['OUT OF SERVICE',100,86,WHITE,900]]),23,6.2,0,5,9.1);
   const lid=keep(bin.at(0,9.6,-8.6,[-1.9,0,0]),'binLid');lid.box(rm,26,1,18,0,0,8.8,{r:.3});lid.box('chrome',3,1.4,2,0,.6,17,{r:.3});
   const sp=tool(round,'ctSpare',34,1);drill(sp,false,GRN)}
  /* ---------- circular saw on two sawhorses ---------- */
  {horse(k,X.saw-22,0,34);horse(k,X.saw+40,0,34);
   k.box(PINE,40,3.5,9,X.saw+22,35.8,-2,{r:.3});/* the saw rests on the board, its blade out past the end */
   const s=part('ctSaw',X.saw,40.6,0);const q=keep(s);circBase(q);
   const bl=keep(s.part('ctBlade',0,0,0));bl.plate(['paint',{color:'#c8cfd3',rough:.22,metal:.8}],teeth(6.4),.18,0,0,0);bl.cyl(DARK,1.4,.6,0,0,.1,{axis:'z',seg:18});bl.cyl('chrome',.55,.9,0,0,.2,{axis:'z',seg:6});
   const up=keep(s.part('ctUpper',0,0,0));up.plate(ORG,arc(2.2,7.2,.04,PI-.04),.6,0,0,1.6);up.plate(ORG,arc(6.6,7.2,.04,PI-.04),2.4,0,0,.6);
   const lo=keep(s.part('ctLower',0,0,0),'lower');lo.plate(['paint',{color:'#8f9ca3',rough:.35,metal:.5}],arc(2.4,6.95,PI+.08,PI*2-.08),.3,0,0,.75);lo.plate(DARK,arc(6.5,7,PI+.08,PI*2-.08),1.2,0,0,.35);lo.box(DARK,1.8,1,1,-5.9,-.7,1.1,{r:.3});
   const w=keep(s.part('ctWedge',0,0,0),'wedge');w.plate(['wood',{color:'#f0d29a'}],[[-9.6,1.6],[-4.4,-.3],[-4,.9],[-8.8,4]],1.2,0,0,2.3);
   keep(s.part('ctShoe',0,-3,3.2));s.box(STEEL,6,.5,4,7.4,-3,1.6,{r:.1})}
  /* ---------- table saw ---------- */
  {const t=part('ctTable5',X.ts,0,0);const top=TOP;t.box(['paint',{color:'#b9c1c5',rough:.28,metal:.65}],56,1.6,28,0,top-.8,0,{r:.2});t.box(ORG,36,13,20,0,top-8.2,0,{r:1.2});for(const sx of [-1,1])for(const sz of [-1,1])t.tube(DARK,[[sx*14,top-14,sz*8],[sx*19,.4,sz*12]],.9,{seg:8});
   t.box(DARK,14,.12,1,1,top+.02,0,{r:.02});const fe=t.part('ctFence',0,top,-9);fe.box(['paint',{color:'#6b7880',metal:.5}],56,2.6,1.4,0,1.4,0,{r:.3});
   const bl=t.part('ctBlade',0,top,0);bl.plate(['paint',{color:'#d5dbde',rough:.2,metal:.8}],arc(1,5.6,0,PI,24).concat([]),.16,0,0,0);for(let i=1;i<12;i++){const a=i/12*PI;bl.box('chrome',.8,1,.22,Math.cos(a)*5.7,Math.sin(a)*5.7,0,{r:.04,rot:[0,0,a-.9]})}
   const hd=keep(t.part('ctHood',0,top,0),'hood');hd.box(['glass',{color:'#ffd24a',clear:.34,rough:.05}],14,4.4,3.6,0,5.4,0,{r:1});hd.box(YEL,14.2,.6,3.8,0,7.8,0,{r:.2});hd.box(YEL,.6,4.4,3.8,7,5.4,0,{r:.15});hd.tube(DARK,[[6,8,0],[9,13,-6],[9,13,-13],[9,1,-13]],.7,{bend:2,seg:8});
   const st=keep(part('ctStick',X.ts-24,top,8),'stick');st.plate(ORG,[[-7,1.6],[5,1.6],[5,0],[6.4,0],[6.4,3.4],[-2,3.6],[-5.4,6.4],[-9,5.2]],1,0,0,0);
   const bd=keep(t.at(-19,top,0),'board');bd.box(PINE,16,1.5,7.6,0,.75,0,{r:.2})}
  {const sp=keep(part('ctSpread',...now.spread),'spread');sp.plate(['paint',{color:'#dfe5e8',rough:.25,metal:.75}],[[-1,-2],[1.4,-2],[1.4,4.4,1],[-.4,4.8,1],[-1.7,1.5]],.3,0,0,0);for(const s of [-1,1])sp.plate(REDP,[[-.2,-.6],[2.2,.6],[1.8,1.5],[-.2,.8]],.2,0,0,s*.45)}
  /* ---------- two nail guns on a bench, a stud wall behind ---------- */
  {worktop(k,X.nail,64,26,TOP);const w=part('ctStud',X.nail,0,-26);w.box(PINE,74,1.6,3.5,0,.8,0);w.box(PINE,74,1.6,3.5,0,62,0);for(let x=-36;x<=36;x+=18)w.box(PINE2,1.6,60,3.5,x,31.4,0,{r:.15});
   const gun=(name,x,c,lines,trig)=>{const p=keep(part(name,X.nail+x,TOP+.2,2),name);const m=c;p.cyl(m,3.4,10,0,11,0,{axis:'x',seg:22,bevel:1});p.cyl(DARK,3,1.6,-5.6,11,0,{axis:'x',seg:20});p.box(m,3.4,3.6,2.8,3.4,8.4,0,{r:.6});p.tube(BLK,[[1,9,0],[3.5,5,0],[5.5,2.2,0],[9,1.6,0]],1.35,{soft:true,steps:16,seg:10});
    p.box(DARK,2,6,2,-3.6,5.6,0,{r:.4});p.box('chrome',.7,3,.9,-3.6,1.6,0,{r:.2});p.box(DARK,12,2.2,1.6,3,4,0,{r:.3,rot:[0,0,.36]});p.box(trig,1.3,2.6,1.2,1.1,7.6,0,{r:.4,rot:[0,0,.3]});
    p.print(card(520,230,WHITE,lines,band(0,12,INK)),12.6,5.6,-1,2.9,10.4,[-.3,0,0])};
   gun('ctSeq',-15,GRN,[['ONE AT A TIME',80,66,INK,900],['full sequential',166,54,INK,700]],REDP);gun('ctBump',15,ORG,[['BUMP FIRE',80,72,INK,900],['contact trigger',166,54,INK,700]],REDP);
   for(const [n,x] of [['nailsA',-15],['nailsB',15]]){const q=keep(k.at(X.nail+x-9,TOP+.3,5),n);for(let i=0;i<3;i++){const a=q.at(-i*3.2,0,6);a.group.userData.keep=true;a.cyl('chrome',.22,3,0,.3,0,{axis:'x',seg:6});a.cyl('chrome',.55,.25,1.5,.3,0,{axis:'x',seg:8})}}}
  /* ---------- compressor, hose, chipping hammer ---------- */
  {const c=part('ctComp',X.air-40,0,0);c.cyl(REDP,9,32,0,14,0,{axis:'x',seg:28,bevel:3});c.box(DARK,16,9,11,-3,27,0,{r:1.4});c.cyl('chrome',3.4,5,7,28,0,{axis:'y',seg:18});for(const x of [-12,12])for(const z of [-7,7])c.cyl(BLK,3.6,2.4,x,3.6,z,{axis:'z',seg:18});c.cyl('brass',1,5,14,23,9,{axis:'z',seg:12});c.cyl('chrome',2,1,-12,25,6,{axis:'z',seg:18});
   const v=keep(part('ctValve',X.air-24,24,13),'valve');v.cyl(['paint',{color:'#ffd21e',rough:.35}],2.6,6.4,0,0,0,{axis:'x',seg:18,bevel:.6});v.cyl('chrome',2.9,.8,-3,0,0,{axis:'x',seg:8});v.cyl('chrome',2.9,.8,3,0,0,{axis:'x',seg:8});v.print(card(360,150,'#ffd21e',[['SAFETY VALVE',78,44,INK,900]]),5.4,2.2,0,0,2.7);
   const h=keep(part('ctHose',0,0,0),'hose');const m=new T.Mesh(new T.BoxGeometry(.01,.01,.01),Rig.skin('rubber',{color:'#c43a20',rough:.55}));m.castShadow=true;h.group.add(m);R.hoseMesh=m;
   k.box(['concrete',{color:'#b4b4ad'}],26,9,18,X.air+38,4.5,3,{r:.5});
   const hm=part('ctHammerAir',X.air+34,9,4);hm.cyl(YEL,2.8,13,0,11,0,{seg:18,bevel:.7});hm.cyl(DARK,1.9,4,0,3,0,{seg:14});hm.cyl('steel',.75,5,0,.8,0,{seg:6,r2:.95});hm.tube(BLK,[[-2,17,0],[-2,21,0],[3.4,21,0],[3.4,14,0]],1.1,{bend:1.4,seg:10});hm.cyl('brass',1.1,3,-4,15,0,{axis:'x',seg:10});
   const cl=keep(part('ctClip',0,0,0),'clips');for(const [x,y,z] of [[X.air-18,24,13],[X.air+27,24,4]]){cl.ring(['gloss',{color:'#1f7fe0'}],1.9,.34,x,y,z,{rot:[0,0,PI/2],seg:20});cl.tube(['gloss',{color:'#1f7fe0'}],[[x,y+1.8,z],[x+1.6,y+3.4,z],[x+2.8,y+2,z]],.3,{soft:true,steps:10,seg:6})}
   k.tube('brass',[[X.air-27,23,8],[X.air-24,24,13],[X.air-19,24,13]],1.1,{bend:2,seg:10});k.cyl('brass',1.3,3,X.air+27,24,4,{axis:'x',seg:12})}
  /* ---------- four power tools ---------- */
  {const b=part('ctRack',X.sw,0,0);worktop(b,0,104,28,TOP);
   const c=b.part('ctCirc',-36,TOP+4.4,0);const cs=c.at(0,0,0);cs.group.scale.setScalar(.85);circBase(cs,{color:YEL});cs.plate(['paint',{color:'#c8cfd3',metal:.8}],teeth(5.6),.18,0,0,0);cs.plate(YEL,arc(1.6,6.2,.04,PI-.04),.6,0,0,1.2);cs.plate(STEEL,arc(2,6,PI+.08,PI*2-.08),.4,0,0,.6);
   const d=b.part('ctDrill8',-10,TOP,-1);drill(d,false,['paint',{color:'#1f6fbf',rough:.45}]);
   const j=b.part('ctJig',13,TOP,0);j.box('steel',8,.4,3.4,0,.3,0,{r:.1});j.box(GRN,6,3.4,3,0,2.2,0,{r:1});j.tube(GRN,[[-2.6,3.4,0],[-2.6,7,0],[2,7.4,0],[3,3.4,0]],.9,{bend:1.6,seg:10});j.box('chrome',.35,3.2,.1,-4.2,.2,1.9,{r:.02});j.box(REDP,1,1.2,1,-.8,6,0,{r:.3});
   const s=b.part('ctChain',37,TOP,0);s.box(ORG,9,6,5,3,3.2,0,{r:1.4});s.plate(['paint',{color:'#c8cfd3',metal:.8}],[[-14,-1.3,1.3],[0,-2],[0,2],[-14,1.3,1.3]],.5,0,3,0);for(let x=-13.6;x<-1;x+=1.4)for(const s2 of [-1,1])s.box(DARK,.7,.6,.6,x,3+s2*(1.55+(x+14)*.045),0,{r:.08});s.tube(BLK,[[1,6,0],[2,10.6,0],[7,9.6,0],[7.6,5,0]],.8,{bend:2,seg:8});s.tube(BLK,[[-1,6,2.6],[-1,9,0],[-1,6,-2.6]],.6,{bend:1.6,seg:8})}
  /* ---------- powder-actuated station ---------- */
  {const w=X.pat;
   const cw=part('ctConc',w+4,0,-22);cw.box(['concrete',{color:'#9a9d99'}],34,74,8,0,37,0,{r:.4});for(const x of [-9,9])for(const y of [22,56])cw.cyl(DARK,.8,.5,x,y,4.1,{axis:'z',seg:10});cw.print(card(560,150,'#dddcd4',[['CONCRETE',78,96,INK,900]]),19,5,0,67,4.2);
   const tw=part('ctTile',w-34,0,-22);tw.box(['concrete',{color:'#8d8d86'}],34,74,6,0,37,-1,{r:.3});for(let i=0;i<4;i++)for(let j=0;j<9;j++)tw.box(['gloss',{color:(i+j)%2?'#cfe6ec':'#e8f4f6',rough:.12}],8,7.8,.7,-12.6+i*8.4,5+j*8.1,2.3,{r:.2});tw.print(card(560,150,'#f7f5ee',[['GLAZED TILE',78,84,INK,900]]),19,5,0,67,2.8);
   const dw=part('ctDrywall',w+42,0,-22);for(const x of [-15,0,15])dw.box(PINE2,1.6,74,3.5,x,37,-2,{r:.15});dw.box(['paper',{color:'#d9d3c2'}],34,70,.6,0,37,.1,{r:.1});dw.print(card(560,150,'#d9d3c2',[['DRYWALL',78,96,INK,900]]),19,5,0,67,.6);
   worktop(k,w-8,58,22,TOP);
   const c=keep(part('ctCard',w-27,TOP+.3,3));const cf=c.at(0,4.7,0,[-.35,0,0]);cf.box(['paper',{color:WHITE}],13,9.2,.25,0,0,-.2,{r:.1});cf.print(card(520,360,WHITE,[['TRAINED',106,88,'#1f6b3f',900],['A. Osei',206,62,INK,700],['for this exact tool',290,46,INK,700]],band(0,44,'#1f6b3f')),12.6,8.8,0,0,0);
   const pt=keep(part('ctPat',w-8,TOP+.3,3),'pat');pt.cyl(YEL,2.1,9,0,2.2,0,{axis:'x',seg:16,bevel:.4});pt.cyl('chrome',1,5,6.6,2.2,0,{axis:'x',seg:12});pt.box('steel',1,4.6,4.6,8.8,2.2,0,{r:.2});pt.box(DARK,3.6,2.4,7,-1.8,1.4,4,{r:.8,rot:[0,-.25,0]});pt.box(REDP,.8,1,1.4,.2,1.6,2.6,{r:.2});pt.cyl(DARK,2.3,2,-5,2.2,0,{axis:'x',seg:16});
   const l=keep(part('ctLoads',w+12,TOP+.3,4));l.box(DARK,12,.6,3,0,.3,0,{r:.2});for(let i=0;i<8;i++){l.cyl('brass',.55,2,-4.9+i*1.4,1.1,0,{axis:'z',seg:10});l.cyl(REDP,.56,.5,-4.9+i*1.4,1.1,1,{axis:'z',seg:10})}
   const pin=keep(part('ctConc',w+4,48,-17.6),'pinned');pin.cyl('chrome',.7,1.4,0,0,0,{axis:'z',seg:10});pin.cyl('galv',1.4,.3,0,0,.2,{axis:'z',seg:16})}
  /* ---------- a jack under a beam ---------- */
  {const j=X.jack;
   k.box(['cloth',{color:'#75593c',rough:1}],150,.5,104,j-14,.05,6,{r:.2});for(const [x,z,r] of [[-70,40,2.2],[-52,-34,1.7],[-24,34,1.5],[8,44,2.4],[34,-22,1.8],[44,30,1.4],[-8,-38,2],[50,6,1.6]])k.ball(['cloth',{color:'#64492f',rough:1}],r,j-14+x,.6,z,{seg:8});
   k.box(PINE2,8,10,14,j-42,5,0,{r:.4});
   const b=keep(part('ctBeam',j-42,13.6,0),'beam');const bm=['paint',{color:'#8b4030',rough:.6}];b.box(bm,66,1,8,31,3.2,0,{r:.15});b.box(bm,66,6,1,31,0,0,{r:.1});b.box(bm,66,1,8,31,-3.2,0,{r:.15});
   const jk=keep(part('ctJack',j,0,0),'jack');jk.box(DARK,7,1,7,0,.5,0,{r:.3});jk.cyl(REDP,2.7,6,0,4,0,{seg:20,bevel:.5});const ram=keep(jk.at(0,0,0),'ram');ram.cyl('chrome',1.2,7,0,5,0,{seg:14});ram.cyl(DARK,2,.8,0,8.6,0,{seg:14});jk.box(DARK,1.6,4,1.6,3.4,3,0,{r:.3});jk.tube(DARK,[[3.6,4,0],[10,7,6]],.5,{seg:8});jk.print(card(300,120,WHITE,[['3 TON',64,80,INK,900]]),4.4,1.8,0,4.4,2.8);
   const cap=keep(part('ctCapBlock',j,0,0),'cap');cap.box(PINE,8,1.6,8,0,.8,0,{r:.2});
   const pl=keep(part('ctPlank',...now.plankAt),'plank');pl.box(PINE,15,1.8,13,0,0,0,{r:.25});pl.box(PINE2,15,.1,.3,0,.95,-2,{r:.02});pl.box(PINE2,15,.1,.3,0,.95,3,{r:.02});
   R.cribs=[];for(let i=0;i<3;i++){const q=keep(part('ctCrib',j-13,0,0));R.cribs.push(q.group);const y=1.7+i*3.4;if(i%2)for(const z of [-3.4,3.4])q.box(PINE,12,3.4,3.4,0,y,z,{r:.25});else for(const x of [-3.4,3.4])q.box(PINE2,3.4,3.4,12,x,y,0,{r:.25})}}
  /* ---------- generator and fuel ---------- */
  {const f=X.fuel;
   const gn=keep(part('ctGen',f-14,0,0),'gen');gn.tube(DARK,[[-17,2,-9],[-17,24,-9],[17,24,-9],[17,2,-9]],.9,{bend:2,seg:8});gn.tube(DARK,[[-17,2,9],[-17,24,9],[17,24,9],[17,2,9]],.9,{bend:2,seg:8});for(const x of [-17,17])gn.tube(DARK,[[x,2,-9],[x,2,9]],.9,{seg:8});
   gn.box(['paint',{color:'#d8a21a'}],30,7,17,0,20,0,{r:2});gn.cyl(DARK,1.8,1.2,-6,24.2,0,{seg:16});gn.box(['metal',{color:'#777f83'}],15,13,14,-6,9,0,{r:1.4});gn.cyl(DARK,6,3,-6,10,8,{axis:'z',seg:20});gn.box(REDP,11,11,14,9,8.6,0,{r:1});gn.box(DARK,8,7,.5,9,9,7.3,{r:.3});
   const sw=keep(part('ctSwitch',f-14+9,9,8),'sw');sw.cyl(REDP,2.1,.8,0,0,0,{axis:'z',seg:18});const lever=keep(sw.at(0,0,.6),'lever');lever.box(DARK,.9,3,.8,0,1,0,{r:.3});
   R.puffs=[0,1,2].map(i=>{const q=keep(gn.at(-21-i*3.4,10+i*2.6,2));q.ball(['glass',{color:'#c9ced2',clear:.3}],1.8+i*.7,0,0,0,{seg:12});return q.group});
   const can=keep(part('ctCan',f+22,0,6),'can');const cm=REDP;can.cyl(cm,6,13,0,7,0,{seg:24,bevel:1});can.cyl('galv',6.2,.6,0,1,0,{seg:24});can.cyl('galv',6.2,.6,0,13,0,{seg:24});can.cyl('brass',1.8,2,-2,14.4,0,{seg:14});can.tube(BLK,[[1,13.4,0],[2,18,0],[5,17.4,0],[5,13.4,0]],.6,{bend:1.6,seg:8});can.tube('galv',[[-2,14.8,0],[-5.4,17.4,0],[-9,17,0]],.8,{bend:1.4,seg:10});can.print(card(360,200,'#f2d02a',[['FLAMMABLE',66,56,INK,900],['GASOLINE',140,56,INK,900]]),7.6,4.2,0,7,6.1);
   const ex=part('ctExt',f+44,0,-8);ex.cyl(REDP,4.2,19,0,10,0,{seg:22,bevel:1.6});ex.cyl('chrome',1.2,3,0,21,0,{seg:12});ex.tube(BLK,[[0,22,0],[3.6,21,0],[4.6,12,2]],.6,{soft:true,steps:14,seg:8});ex.box(DARK,4,.8,1,1,23,0,{r:.2})}
 },{});
 const S=g.userData;g.updateMatrixWorld(true);g.attach(R.spread);g.attach(R.plank);S.refs=R;S.now=now;S.plank=R.plank;S.spreader=R.spread;S.pat=R.pat;
 const patHome=R.pat.position.clone();
 /* ---------- people ---------- */
 const men={
  dario:person({color:'#3f6fa0',skin:'#a9744d',hair:'#1d1613'}),
  lena:person({color:'#8a4b7a',skin:'#d9b08c',hair:'#6a3e22',cut:'tail',hat:'#f4f4ee'}),
  hana:person({color:'#3f7d6a',skin:'#c58f6c',hair:'#15100d',cut:'bob'}),
  amara:person({color:'#b4532a',skin:'#6b432c',hair:'#15100d',cut:'bun',hat:'#2f6db3'}),
  joao:person({color:'#5f6b45',skin:'#b98a63',hair:'#2b2019',cut:'curly',hat:'#f4f4ee',pose:'hips'}),
  sven:person({color:'#7a6a9a',skin:'#e0bc9a',hair:'#9c7b4a'})};
 for(const n in men){g.add(men[n])}S.men=men;
 S.spots={front:[(X.ts-10)/12,(TOP+2)/12,.15],behind:[(X.ts+9)/12,(TOP+2)/12,0],beside:[(X.ts+4)/12,(TOP+4)/12,-9/12]};
 S.jackSpots={under:[X.jack/12,.9/12,0],top:[(X.jack-6)/12,20/12,0],side:[(X.jack+22)/12,.9/12,-14/12]};
 const hoseAt=()=>{const r=.35+now.bore*1.9,pts=[[X.air-22,24,13],[X.air-13,21,13],[X.air-6,4,16],[X.air+10,3,20],[X.air+19,5,15],[X.air+22,20,6],[X.air+28,24,4],[X.air+31,24,4]];R.hoseMesh.geometry.dispose();R.hoseMesh.geometry=form.tube(pts,r,{soft:true,steps:70,seg:12})};
 let boreWas=-1;
 S.set=(v={})=>{Object.assign(now,v);
  for(const [n,o] of [['gang',R.setGang],['pry',R.setPry],['round',R.setRound]])o.visible=now.table===n;R.drill.visible=now.table!=='pry'&&!(now.table==='round'&&now.bin>.9);
  R.drill.position.set((X.tab+now.drill[0])/12*12,TOP+.35+(now.drill[3]||0),now.drill[1]);R.drill.rotation.y=now.drill[2]||0;R.tagOn.visible=now.tag>.02;R.tagOn.position.y=5.4+(1-now.tag)*9;
  R.binLid.rotation.x=mix(-1.9,0,now.bin);R.formUp.rotation.z=now.pry*.5;R.pryBar.position.set(mix(X.tab+31,X.tab-12,now.pry),mix(0,1.2,now.pry),0);R.pryBar.rotation.set(0,mix(0,PI/2,now.pry),0);
  R.lower.rotation.z=-now.gopen*2.55;R.wedge.visible=now.wedge<.99;R.wedge.position.set(-now.wedge*7,-now.wedge*8.6,now.wedge*3);
  R.spread.position.set(...now.spread.map(F));R.hood.position.y=TOP+(1-now.hood)*7;R.board.position.x=mix(-19,14,now.feed);R.stick.position.set(mix(X.ts-24,X.ts-7,now.feed),mix(TOP,TOP+1.5,clamp(now.feed*6,0,1)),mix(8,1,clamp(now.feed*5,0,1)));
  R.nailsA.children.forEach((c,i)=>c.visible=i===0&&now.shots>.3);R.nailsB.children.forEach((c,i)=>c.visible=now.shots>.3+i*.3);R.ctSeq.position.y=TOP+.2;R.ctBump.position.y=TOP+.2+Math.abs(Math.sin(now.shots*PI*3))*3;
  if(now.bore!==boreWas){boreWas=now.bore;hoseAt()}R.valve.visible=now.bore>.5;R.clips.visible=now.clip>.02;
  if(now.pat==='wall'){R.pat.position.set(X.pat+4,45.8,-8.2);R.pat.rotation.set(0,PI/2,0)}else{R.pat.position.copy(patHome);R.pat.rotation.set(0,0,0)}
  R.pinned.visible=now.pin>.5;
  const onP=now.plankAt[0]===X.jack&&now.plankAt[2]===0,base=onP?1.8:0;R.plank.position.set(...now.plankAt.map(F));R.jack.position.y=base;R.jack.rotation.z=onP?0:-.07;
  const ang=now.lift*.09,under=13.6-3.7+Math.sin(ang)*42;R.beam.rotation.z=ang;
  const capOn=now.capOn>.5;R.cap.visible=capOn;const top=under-(capOn?1.6:0),ramTop=9;R.ram.position.y=Math.max(0,top-base-ramTop);R.cap.position.set(X.jack,top,0);
  R.cribs.forEach((c,i)=>c.visible=now.crib>i+.5);
  R.lever.rotation.z=mix(.9,-.9,now.engine);R.puffs.forEach(p=>p.visible=now.engine>.5);
  R.can.rotation.z=now.pour*.85;R.can.position.set(X.fuel+22-now.pour*26,now.pour*25,6-now.pour*6);
  for(const n in men){const p=now.folk[n];men[n].visible=!!p;if(p){men[n].position.set(p[0]/12,0,p[1]/12);men[n].rotation.y=p[2]||0}}
  return S};
 S.set();return g};

/* ---------- the site ---------- */
Rig.places.ctSite=()=>{
 const L=lampSet(),root=new T.Group(),Pl={L,pieces:[],group:root,night:.5,look:{...Rig.LOOKS.desert,sky:'#6f9cc4',haze:'#b9c6cc',floor:null,shade:.7,under:'#8f7a5c'}};root.scale.setScalar(1/12);
 L.uHub.value.set(F(720),F(1100),F(0));L.uPool.value.set(60,200,.75);L.uDeep.value.set(60,200);L.uHaze.value.set('#b9c6cc');
 const piece=(name,box,...m)=>{const q=new T.Group();q.name=name;for(const x of m)q.add(x);root.add(q);Pl.pieces.push({name,g:q,box,k:0,want:0});return q},mat=()=>pileMat(L);
 const X0=-260,X1=1700;
 {const S=pile(3),r=S.r;for(let x=X0;x<X1;x+=140)for(let z=-60;z<110;z+=85)S.box(x+.3,x+139.7,-6,-.05,z+.3,Math.min(z+84.7,110),'#a5a49c',{is:'concrete',vary:.05,bev:.3});
  S.box(-2000,3600,-9,-.6,-1400,2600,'#9c8059',{is:'soil',bev:0});for(let i=0;i<600;i++){const x=X0+r()*(X1-X0),z=r()<.5?-70-r()*150:112+r()*160;S.box(x,x+1+r()*4,-1,.2+r()*1.1,z,z+1+r()*4,['#8a6d48','#b09468','#77603f'][r()*3|0],{is:'soil',bev:.3})}piece('ground',null,S.mesh(mat))}
 /* a house frame going up, far enough back to stay behind every station */
 {const S=pile(7),z=-118,w={is:'wood',vary:.08,bev:.2};for(let x0=X0+20;x0<X1;x0+=260){S.box(x0,x0+190,0,1.6,z,z+3.5,'#c99b62',{is:'woodX'});S.box(x0,x0+190,94,97,z,z+3.5,'#c99b62',{is:'woodX'});for(let x=x0;x<=x0+188;x+=23.5)S.box(x,x+1.8,1.6,94,z,z+3.5,'#d4a76d',w);S.box(x0,x0+48,1.6,94,z-1,z,'#b48a54',{is:'wood',mottle:.6,vary:.06});S.box(x0+140,x0+188,1.6,48,z-1,z,'#b48a54',{is:'wood',mottle:.6})
   for(let x=x0;x<=x0+188;x+=23.5)S.box(x,x+1.8,97,104,z-90,z+3,'#c39660',{is:'woodZ',vary:.08})}
  piece('frame',[X0,X1,0,106,-210,-114],S.mesh(mat))}
 {const S=pile(9);for(let x=X0;x<X1;x+=110){S.rod(x,26,-250,1.4,52,'y','#8d969a',{is:'metal',seg:8});}for(let y=12;y<=48;y+=12)S.box(X0,X1,y,y+.5,-250.3,-249.7,'#aab2b5',{is:'metal',bev:0});S.box(X0,X1,28,40,-249.6,-249.2,'#d5631c',{is:'plastic',bev:0});
  for(let x=X0+80,i=0;x<X1;x+=330,i++){S.box(x,x+60,0,4,-192,-160,'#7d5d38',{is:'wood'});for(let k=0;k<4;k++)S.box(x+1,x+59,4+k*4,7.6+k*4,-190+k,-164-k,'#cfa46c',{is:'woodX',vary:.1})}piece('back',null,S.mesh(mat))}
 return Pl};
})();
