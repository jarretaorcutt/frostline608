/* Rig gear: a three-level building going up, and every way up it has: a site trailer, a wood stair, a steel pan stair, ladders of four kinds and a row of house fronts. For course/play/con-stairs.js. Inches in, feet out. Comes after people and place.
   const g=Rig.Gear.csSite(), S=g.userData;
   +z faces you. The building: x -20 to 440, z 0 (front) back to -200, floors at 0, 120 and 240 inches. The third floor is only over the right part, x 200 on.
   The wood stair climbs from x -170 to -20 on the left, the pan stair from x 250 to 400 in front on the right. The trailer stands at x -470 to -290, the house fronts at x 500 to 830.
   S.set({...})   leave out what does not change
     trailer   how high its floor is, in inches        steps  1 the steps with their landing stand at its door        tape  1 a tape measure stands there
     ladders   null, 'three' (single cleat, factory made, double cleat), 'double' or 'swap' (the one with the broken rung, and what you need to deal with it)
     lanes     1 the signs UP and DOWN hang on the double ladder
     tag       1 the red tag is on the bad ladder     out  0..1 the bad ladder has gone to the red rack     fresh  1 the good ladder stands in its place
     homes     1 the four-step stair of the houses has its rails
     rail      height of the top rail on the near side of the wood stair, in inches, or null for no rails at all        gauge  1 a tape stands beside it
     odd       1 one tread of the wood stair sits an inch too high, and cards tell the height of every step
     pans      'full' every pan has its board, 'mixed' the first four are all different
     stepl     null, 'lean' (closed, against the wall), 'open' or 'door' (open, in front of the door)       boots  [x,y,z] or null
     door      0..1 how far it stands open     fence  1 both barriers are up
     cleat     null, or the space from cleat to cleat on the ladder that is being built
     plan      1 the board, the rails, the crew and the chain for the first day      chain  1 it hangs across the stair
     crew      list of who stands around: 'yard', 'wall', 'door', 'build', 'talk', 'trailer'
   S.boots      the boots a student can carry, in feet          Rig.places.csSite   the site around it */
(function(){
'use strict';
const T=THREE,Rig=window.Rig,PI=Math.PI,{form,V,pile,rng,clamp,mix}=Rig,G=Rig.Gear||(Rig.Gear={}),P=Rig.prints||(Rig.prints={}),{lampSet,pileMat}=Rig._place;
const F2=120,F3=240,XL=-20,XR=440,ZB=-200,X3=200,WX=-170,PX=250,WALL=-110,PIN=58,RISE=7.5,RUN=10,LEAN=Math.atan2(30,F2);

/* ---------- prints ---------- */
const font=(g,px,w=800)=>{g.font=`${w} ${px}px Inter,Arial,sans-serif`};
const page=(w,h,draw,bg='#f4f2ea',o={roughness:.7})=>Rig.print(w,h,(g,W,H)=>{g.fillStyle=bg;g.fillRect(0,0,W,H);g.textBaseline='alphabetic';g.textAlign='left';draw(g,W,H);g.textAlign='left';g.textBaseline='alphabetic'},o);
const card=(t,bg,c='#fff',W=520,H=260)=>page(W,H,(g,w,h)=>{const l=[].concat(t);g.textAlign='center';g.fillStyle=c;let s=Math.min(220,h/l.length*.82);do{font(g,s,900);s-=3}while(Math.max(...l.map(q=>g.measureText(q).width))>w-40);l.forEach((q,i)=>g.fillText(q,w/2,h/2+(i-(l.length-1)/2)*s*1.16+s*.36))},bg);
/** A tape measure that stands up: n inches, a number every 6. */
const tape=n=>page(150,n*20,(g,w,h)=>{for(let i=0;i<=n;i++){g.fillStyle='#14181b';g.fillRect(0,h-i*20-1,i%6?26:52,i%6?2:6)}g.textAlign='center';for(let i=6;i<n;i+=6){font(g,66,900);g.fillText(i,100,h-i*20+23)}},'#f3c63a');
/** The same lying down, for the ladder on the sawhorses. */
const ruler=n=>page(n*16,112,(g,w,h)=>{for(let i=0;i<=n;i++){g.fillStyle='#14181b';g.fillRect(i*16-1,0,i%12?2:6,i%2?14:i%12?24:34)}g.textAlign='center';for(let i=12;i<n;i+=12){font(g,84,900);g.fillText(i,i*16,101)}},'#f3c63a');
P.csPlan=()=>page(900,900,(g,w)=>{g.fillStyle='#1f5f9a';g.fillRect(0,0,w,170);g.fillStyle='#fff';g.textAlign='center';font(g,84,900);g.fillText('WAY UP: MONDAY',w/2,120);g.fillStyle='#14181b';font(g,84,800);[['Electric','9'],['Drywall','12'],['Plumbing','6']].forEach(([a,b],i)=>{g.textAlign='left';g.fillText(a,70,300+i*120);g.textAlign='right';g.fillText(b,w-80,300+i*120)});g.fillRect(60,585,w-120,8);font(g,96,900);g.textAlign='left';g.fillText('People',70,700);g.textAlign='right';g.fillText('27',w-80,700);g.textAlign='center';font(g,62,800);g.fillStyle='#1b6b3f';g.fillText('One stair, rails both sides',w/2,820)});
P.csCaution=()=>page(900,620,(g,w)=>{g.fillStyle='#f0b23c';g.fillRect(0,0,w,170);g.fillStyle='#14181b';g.textAlign='center';font(g,120,900);g.fillText('CAUTION',w/2,128);font(g,88,900);['HARD HAT, GLASSES','AND VEST','PAST THIS POINT'].forEach((t,i)=>g.fillText(t,w/2,290+i*112))});

Object.assign(Rig.PARTS,{
 csTrailer:['Site trailer','The office. It stands on blocks.'],csDoor:['Trailer door','It swings out, toward you.'],csSteps:['Steps with a landing','Two steps, and room to stand while the door swings.'],csTape:['Tape measure','Inches above the ground.'],
 csSingle:['Single cleat ladder','Built on the site: two side rails, and one row of cleats.'],csFactory:['Factory-made ladder','Two rails, one row of rungs.'],csDouble:['Double cleat ladder','Built on the site: three rails, so there are two lanes.'],csLanes:['Up and down signs','One lane for each direction.'],csGate:['Gate','Closes the gap in the guardrail when nobody climbs.'],
 csTwo:['Stair with two steps','14 inches up.'],csThree:['Stair with three steps','21 inches up.'],csFour:['Stair with four steps','28 inches up.'],csHomes:['House fronts','Each door sits a bit higher, because the ground slopes.'],csHomeRail:['New rails','A rail on each open side.'],
 csWood:['Wood stair','The way to the second floor until the building has its own stairs.'],csRail:['Stair rail','Top rail and midrail along the open side.'],csGauge:['Tape measure','It stands on a step, right at the front edge.'],
 csT1:['First step','The card tells how high it is above the one below.'],csT2:['Second step','The card tells how high it is above the one below.'],csT3:['Third step','The card tells how high it is above the one below.'],csT4:['Fourth step','The card tells how high it is above the one below.'],csT5:['Fifth step','The card tells how high it is above the one below.'],csT6:['Sixth step','The card tells how high it is above the one below.'],csT7:['Seventh step','The card tells how high it is above the one below.'],csNums:['Cards','How high each step is, measured from the one below.'],
 csPans:['Steel pan stair','Each step is a steel pan. The concrete comes later.'],csPanEmpty:['Empty pan','A steel edge stands up in front, right where your toe goes.'],csPanThin:['Pan with a thin board','The board lies on the bottom of the pan.'],csPanFull:['Pan with a thick board','The board fills the pan.'],csPanHalf:['Pan with a short board','It covers one half of the step.'],
 csStepL:['Stepladder','It stands by itself when it is open and locked.'],csSpread:['Spreaders','Metal arms that lock the front and the back apart.'],csBoots:['Boots','Put them where your feet may go.'],csWall:['Drywall','It needs mud on the joints up high.'],
 csHallDoor:['Hallway door','It opens toward the ladder.'],csLamp:['Light over the door','It needs its wires.'],csFence:['Barriers','They keep people away from the ladder, on both sides of the door.'],
 csBuild:['Ladder on the sawhorses','Three rails. The cleats go on next.'],csCleats:['Cleats','The pieces you step on.'],csLong:['Tape measure','Inches from the foot of the ladder.'],csSaw:['Sawhorses','They hold the work at a good height.'],
 csBad:['Ladder with a broken rung','A forklift backed into it.'],csTag:['Red tags','They say “Do not use”.'],csRack:['Red rack','For what is out of use until somebody fixes it.'],csGood:['Checked ladder','Green tag, and every rung is whole.'],csFresh:['Checked ladder in place','Green tag, tied at the top.'],csDuct:['Duct tape','Good for a duct.'],csStick:['Stick and screws','A piece of scrap wood.'],
 csPlanBoard:['Plan board','How many people go up on Monday.'],csBundle:['Rails and posts','Cut and ready for the wood stair.'],csTalk:['Competent person and crew','The one with the clipboard can spot what is wrong, and has the power to fix it.'],csChain:['Chain with a sign','The stair is closed until this comes down.'],
 csMan:['Worker','Hard hat, glasses and vest.'],csFrame:['Building','Three levels, concrete floors on columns.'],csEdge:['Guardrails','At every open edge, on every floor.'],csInner:['Ladder to the third floor','Tied at the top, and 3 feet past the floor.']});

/* ---------- small tools for building ---------- */
/** A board from corner to corner. */
const B=(k,m,x0,x1,y0,y1,z0,z1,o)=>k.box(m,x1-x0,y1-y0,z1-z0,(x0+x1)/2,(y0+y1)/2,(z0+z1)/2,{r:.12,s:1,...o});
const PINE=['wood',{color:'#cfa46c'}],PINE2=['wood',{color:'#bd8f58'}],OAK=['wood',{color:'#a97a45'}],OSB=['osb',{color:'#b98f57'}],YEL=['paint',{color:'#e8b21d',rough:.45}],DARK=['paint',{color:'#2f383e'}],RED=['paint',{color:'#b5301f',rough:.5}],GREEN=['paint',{color:'#1f7a48',rough:.5}],CONC=['concrete',{color:'#a2a39e'}],ORANGE=['paint',{color:'#d9691c',rough:.5}],OXIDE=['paint',{color:'#8b4030',rough:.6}];
const GHOST=new T.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false});
const keep=q=>{q.group.userData.keep=true;return q};
/** A pair of boots that points toward +z, heels at 0. */
const boots=k=>{for(const s of [-1,1]){const q=k.at(s*2.9,0,0,[0,s*.1,0]);q.box(['rubber',{color:'#15181b'}],4,1,11.4,0,.5,0,{r:.4,s:2});q.add(form.box(3.7,3,6.6,1.2,4),['paint',{color:'#8a5a30',rough:.7}],0,2.1,2.2);q.box(['paint',{color:'#8a5a30',rough:.7}],3.7,8.4,5,0,5,-2.9,{r:1.1,s:3});for(let i=0;i<4;i++)q.tube(['cloth',{color:'#e0c26a'}],[[-1.1,3.6+i*.9,1.1-i*.55],[1.1,3.9+i*.9,1-i*.55]],.14,{seg:5})}};
/** A guardrail on a floor, from a to b along x (or along z when turn is set), at height y. */
const guard=(k,a,b,y,at,turn)=>{const q=turn?k.at(at,y,0,[0,-PI/2,0]):k.at(0,y,at),n=Math.max(1,Math.ceil((b-a)/84));for(let i=0;i<=n;i++){const x=mix(a+2,b-2,i/n);B(q,PINE,x-1.7,x+1.7,0,43,-1.6,0);B(q,PINE2,x-3.4,x+3.4,0,1.4,-4.5,2.6)}for(const [h,t] of [[42,3.5],[22.7,3.5],[4.6,4.6]])B(q,YEL,a,b,h-t,h,0,1.4)};
/** A ladder as it leans on an edge that is 120 inches up. Give it to a kit that stands at its foot. */
const factory=(k,L=162,skip=-1)=>{for(const s of [-1,1]){k.box(ORANGE,1.3,L,3.2,s*8.6,L/2,0,{r:.2,s:1});k.box('rubber',2.8,1,5.4,s*8.6,.2,.4,{r:.15,s:1});k.box(['paint',{color:'#f4f2ea'}],.1,9,2.6,s*9.3,66,0,{r:.02,s:1})}for(let y=12;y<L-4;y+=12)if(y!==skip)k.cyl('aluminum',.75,17,0,y,0,{axis:'x',seg:12})};
const jobmade=(k,xs,L=160)=>{for(const x of xs)k.box(PINE2,1.6,L,3.5,x,L/2,0,{r:.1,s:1});const w=xs.at(-1)-xs[0]+3;for(let y=12;y<L-3;y+=12){k.box(PINE,w,3.5,1.5,(xs[0]+xs.at(-1))/2,y,2.5,{r:.1,s:1});for(const x of xs)for(const e of [.8,-.8])k.box('steel',.5,.5,.12,x,y+e,3.26,{r:.01,s:1})}};
const tie=(k,x,w)=>{for(const s of [-1,1]){k.tube(['cloth',{color:'#2b67b8'}],[[x+s*w,F2-3,2.8],[x+s*(w+4),F2-4,3],[x+s*(w+4.4),F2-5,.5]],.6,{seg:8});k.box('steel',3,4,.6,x+s*(w+4.4),F2-5,.3,{r:.1,s:1})}};

/* ---------- somebody dressed for a site ---------- */
/** Skin peeled off a figure: every triangle in the place asked for, a little fatter. */
const peel=(body,want,grow)=>{const pos=[],nor=[],uv=[];body.updateMatrixWorld(true);const inv=body.children[0].matrixWorld.clone().invert(),a=V(),n=V(),m=new T.Matrix4(),nm=new T.Matrix3();body.traverse(o=>{if(!o.isMesh)return;const g=o.geometry,p=g.attributes.position,q=g.attributes.normal,ix=g.index;m.copy(inv).multiply(o.matrixWorld);nm.getNormalMatrix(m);for(let i=0;i<(ix?ix.count:p.count);i+=3){const t=[0,1,2].map(j=>ix?ix.getX(i+j):i+j),v=t.map(j=>a.fromBufferAttribute(p,j).applyMatrix4(m).toArray());if(!v.every(w=>want(w,o.material)))continue;t.forEach((j,e)=>{n.fromBufferAttribute(q,j).applyMatrix3(nm).normalize();pos.push(v[e][0]+n.x*grow,v[e][1]+n.y*grow,v[e][2]+n.z*grow);nor.push(n.x,n.y,n.z);uv.push(v[e][0]/12,v[e][1]/12)})}});
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(Array.from({length:pos.length/3},(_,i)=>i));return g};
const HAT=(k,color)=>{const m=['gloss',{color,rough:.3}];k.lathe(m,[[0,12.7],[2.4,12.2,1.4],[4.3,10,1.4],[4.75,7.1],[4.55,7.1]],0,0,-.3,{seg:30}).scale.set(1,1,1.16);k.lathe(m,[[4.6,7.35,.05],[5.25,7.15,.1],[5.2,6.95,.05],[4.6,7]],0,0,-.3,{seg:30}).scale.set(1,1,1.16);k.plate(m,[[-3.4,0,.6],[-2.6,2.1,1.2],[2.6,2.1,1.2],[3.4,0,.6]],.22,0,7.05,4.6,{rot:[PI/2-.12,0,0],bevel:.05});for(const x of [-1.1,1.1])k.tube(m,[[x,11.9,2.6],[x,12.6,0],[x,11.9,-3.2]],.22,{soft:true,steps:10,seg:6})};
const GLASSES=k=>{const d=['plastic',{color:'#17191c',rough:.35}];k.lathe(['glass',{color:'#cfe9f0',clear:.34,rough:.03}],[[4.3,6.25,.05],[4.36,5.2],[4.28,4.15,.05],[4.18,4.15],[4.26,5.2],[4.2,6.25]],0,0,.3,{from:-1.5,arc:3,seg:40});k.lathe(d,[[4.22,6.5,.05],[4.44,6.5,.05],[4.44,6.2,.05],[4.22,6.2,.05],[4.22,6.5]],0,0,.3,{from:-1.52,arc:3.04,seg:40});for(const s of [-1,1])k.tube(d,[[s*4.3,5.9,.2],[s*3.9,5.8,-1.2],[s*3.5,5.5,-2.4],[s*3.3,4.4,-3]],.17,{bend:.8,seg:6})};
const worker=(o={})=>{const man=new T.Group(),shirt=o.color||'#3f566b',name=o.part||'csMan';man.name=name;man.userData.part=name;man.userData.keep=true;
 const b=G.person({color:shirt,pants:o.pants||'#3b4048',skin:o.skin||'#a87450',hair:o.hair||'#2d231c',cut:o.cut||'short',sit:false,pose:o.pose||'stand',look:o.look||[0,0],fine:o.fine||.34});man.add(b);const cloth=Rig.skin('cloth',{color:shirt});
 const vest=v=>v[1]>38&&v[1]<57.2&&Math.abs(v[0])<6.6;man.add(Rig.gear(k=>{k.add(peel(b,(v,m)=>m===cloth&&vest(v),.2),['cloth',{color:o.vest||'#c9e01f'}]);k.add(peel(b,(v,m)=>m===cloth&&vest(v)&&v[1]>42&&v[1]<45.6,.3),['gloss',{color:'#dfe3e4',rough:.3}]);
  const h=k.at(0,PIN,-.1,[o.look?.[1]||0,o.look?.[0]||0,0]);HAT(h,o.hat||'#f1f0ea');GLASSES(h);
  if(o.clip){const c=k.at(8.8,38.4,6.2,[-.95,-.25,0]);c.box(['wood',{color:'#8a5f35'}],9,12,.4,0,2,0,{r:.2,s:1});c.box(['paper',{color:'#f4f2ea'}],8,10.4,.1,0,1.4,.3,{r:.02,s:1});c.box('steel',3.4,1,.5,0,7.4,.4,{r:.15,s:1});for(let i=0;i<6;i++)c.box(DARK,5.6,.35,.05,0,5-i*1.5,.38,{r:.01,s:1})}}));
 const s=o.tall||1;man.scale.set(s*(o.wide||1),s,s*(o.wide||1));man.position.set(o.at[0]/12,(o.at[2]||0)/12,o.at[1]/12);man.rotation.y=o.turn||0;return man};

/* ---------- the building and every way up ---------- */
G.csSite=()=>{const R={};
 const g=Rig.gear((k,part)=>{
  /* the frame: slabs, columns, a block wall at the back */
  {const f=part('csFrame'),wall=['block',{color:'#a59f93'}];B(f,CONC,XL-4,XR+4,-6,.6,ZB-4,4,{r:.3});B(f,CONC,XL,XR,F2-8,F2,ZB,0,{r:.2});B(f,CONC,X3-6,XR,F3-8,F3,ZB,0,{r:.2});
   for(const x of [-10,X3+4,430])for(const z of [-10,ZB+10]){B(f,CONC,x-7,x+7,.6,F2-8,z-7,z+7,{r:.5});if(x>0)B(f,CONC,x-7,x+7,F2,F3-8,z-7,z+7,{r:.5})}
   B(f,wall,XL,XR,.6,F2-8,ZB-6,ZB,{r:.1});B(f,wall,XL,XR,F2,F2+100,ZB-6,ZB,{r:.1});const mortar=['paint',{color:'#857f74',rough:.95}];for(let y=16;y<F2+100;y+=16)if(y<110||y>124)B(f,mortar,XL,XR,y-.25,y+.25,ZB,ZB+.12,{r:.01});
   /* things that wait on the ground floor */for(let i=0;i<3;i++)B(f,['paper',{color:['#d5d1c4','#cbc6b8','#d5d1c4'][i]}],60,156,5+i*5,9.6+i*5,-150,-102,{r:.1});for(const x of [70,140])B(f,PINE2,x,x+5,.6,5,-150,-102);for(let i=0;i<5;i++)f.cyl(['plastic',{color:'#e7e3d6'}],2.2,120,330,3+(i>2?4:0),-130+i%3*5+(i>2?2.4:0),{axis:'x',seg:14})}
  /* guardrails at every open edge */
  {const e=part('csEdge');for(const [a,b] of [[XL,14],[46,76],[108,128],[190,402],[438,XR]])if(b-a>6)guard(e,a,b,F2,-4.4);guard(e,ZB+2,-74,F2,XL+4.4,true);guard(e,-34,-2,F2,XL+4.4,true);guard(e,ZB+2,-2,F2,XR-3,true);guard(e,X3-4,XR,F3,-4.4);guard(e,X3-4,XR,F3,ZB+4);guard(e,ZB+2,-2,F3,XR-3,true);guard(e,ZB+2,-177,F3,X3-1,true);guard(e,-143,-2,F3,X3-1,true);
   const q=part('csGate');for(const [a,b] of [[14,46],[76,108],[128,190]])for(const y of [21,41]){q.cyl(RED,.8,b-a,(a+b)/2,F2+y,-4.4,{axis:'x',seg:10});for(const x of [a+1,b-1])q.cyl(RED,.8,21,x,F2+31,-4.4,{seg:10})}
   const g3=part('csGate');for(const y of [21,41])g3.cyl(RED,.8,34,X3-1,F3+y,-160,{axis:'z',seg:10})}
  /* the ladder from the second to the third floor */
  {const l=part('csInner',X3-36.5,F2+.4,-160,[0,-PI/2,0]).at(0,0,0,[-LEAN,0,0]);factory(l);const t=part('csInner');for(const s of [-1,1])t.box(['cloth',{color:'#2b67b8'}],7,2,.6,X3-6,F3-4,-160+s*8.6,{r:.1,s:1})}

  /* the wood stair on the left: 16 risers of 7 1/2 inches */
  {const w=part('csWood'),z0=-72,z1=-36,n=16;const saw=[[0,0]];for(let i=1;i<n;i++)saw.push([(i-1)*RUN,i*RISE-1.5],[i*RUN,i*RISE-1.5]);saw.push([(n-1)*RUN,F2-1],[(n-1)*RUN,F2-16],[15,0]);for(const z of [z0+1,(z0+z1)/2,z1-1])w.plate(PINE2,saw,1.6,WX,0,z,{bevel:.05});
   for(let i=1;i<=n;i++)B(w,['wood',{color:'#d6b07a'}],WX+(i-1)*RUN,WX+(i-1)*RUN+.7,(i-1)*RISE,i*RISE-1.5,z0+.3,z1-.3);
   for(const x of [WX+92,WX+138])for(const z of [z0+3,z1-3])B(w,PINE,x-1.7,x+1.7,0,(x-WX-15)*104/135+5,z-1.7,z+1.7);B(w,CONC,WX-26,WX+16,-1,.3,z0-6,z1+6,{r:.1});
   for(let i=1;i<n;i++){const p=i<8?keep(part('csT'+i)):w,q=i<8?keep(p.at()):p;if(i<8)R['t'+i]=q.group;B(q,['wood',{color:'#c79558'}],WX+(i-1)*RUN-1,WX+i*RUN+.2,i*RISE-1.5,i*RISE,z0-1.2,z1+1.2)}
   const sh=keep(part('csT5'));R.shim=sh.group;for(const z of [z0+1,(z0+z1)/2,z1-1])B(sh,['wood',{color:'#7a5227'}],WX+40,WX+50,5*RISE-1.5,5*RISE-.5,z-1.4,z+1.4);
   const c=keep(part('csNums'));R.nums=c.group;['7 ½','7 ⅜','7 ⅝','7 ½','8 ½','6 ½','7 ½'].forEach((t,i)=>c.print(card(t,'#f7f5ee','#14181b',360,220),8.4,5.1,WX+i*RUN+4.4,(i+1)*RISE-4.6,z1+.05));
   /* its rails. Heights are measured up from the front edge of a step */
   const s=RISE/RUN,line=x=>RISE+(x-WX)*s,far=keep(part('csRail'));R.railFar=far.group;const post=(q,x,z)=>{B(q,PINE,x-1.7,x+1.7,line(x)-15,line(x)+45,z-.8,z+.8);q.bolts('steel',[[x,line(x)-10,z+.8,'z'],[x,line(x)-5,z+.8,'z']],.35)},bar=(q,z,h,m=YEL)=>q.tube(m,[[WX-6,line(WX-6)+h-.9,z],[XL+.5,line(XL+.5)+h-.9,z]],.95,{seg:14});
   const at=[WX-2.4,WX+72,WX+146];for(const x of at)post(far,x,z0-.9);bar(far,z0+.9,36.5,'galv');bar(far,z0+.9,18.2,'galv');
   const near=keep(part('csRail'));R.railNear=near.group;for(const x of at)post(near,x,z1+.9);for(const n2 of ['top','mid']){const b=keep(near.at());R[n2]=b.group;bar(b,z1+2.6,0)}
   const t=keep(part('csGauge'));R.gauge=t.group;const gx=WX+90;t.box(YEL,6.4,48,.5,gx+3.2,10*RISE+24,z1+4,{r:.05,s:1});t.print(tape(48),6.4,48,gx+3.2,10*RISE+24,z1+4.3);B(t,['paint',{color:'#cf2318'}],gx-1,gx+12,10*RISE-.1,10*RISE+.4,z1+1.4,z1+4.6)}

  /* the pan stair in front on the right, with its landing */
  {const m=OXIDE,z0=8,z1=44,n=16,w=part('csPans'),L=(n-1)*RUN;for(const z of [z0,z1])w.plate(m,[[-4,0],[-4,7],[0,12],[L+2,F2+3.4],[L+2,F2-10],[8,0]],1.4,PX,0,z,{bevel:.05});
   const nm={1:'csPanThin',2:'csPanEmpty',3:'csPanFull',4:'csPanHalf'},wood=['wood',{color:'#d0a263'}];const all=keep(part('csPans'));R.allPans=all.group;const mx=keep(k.at());R.mixed=mx.group;
   for(let i=1;i<=n;i++){const x=PX+(i-1)*RUN,y=i*RISE;if(i<n){const p=nm[i]?part(nm[i]):w;B(p,m,x,x+RUN,y-3.2,y-2.9,z0+.6,z1-.6,{r:.03});B(p,m,x-.5,x,y-RISE+(i>1?0:-7),y,z0+.6,z1-.6,{r:.04});p.add(new T.BoxGeometry(RUN,1.4,z1-z0-2),GHOST,x+RUN/2,y-.9,(z0+z1)/2).castShadow=false;
     const full=(q,za,zb,h,m2=wood)=>B(q,m2,x+.15,x+RUN-.65,y-2.9,y-2.9+h,za,zb,{r:.08});if(i===3)full(part('csPanFull'),z0+.8,z1-.8,2.95);else full(all,z0+.8,z1-.8,2.95);if(i===1)full(mx.part('csPanThin'),z0+.8,z1-.8,.75,['wood',{color:'#b98a52'}]);if(i===4)full(mx.part('csPanHalf'),z0+.8,z0+18,2.95)}else B(w,m,x-.5,x,y-RISE,y-.2,z0+.6,z1-.6,{r:.04})}
   const rail=(q,z)=>{for(const h of [36.5,18.2])q.tube(YEL,[[PX-3,RISE-2.2+h-.8,z],[PX+L,F2+h-.8,z]],.85,{seg:12});for(const x of [PX+2,PX+50,PX+100,PX+L-3])q.cyl(YEL,.85,40,x,RISE+(x-PX)*.75+17,z,{seg:10})};rail(w,z0-.4);rail(w,z1+.4);
   /* landing */const X=PX+L;B(w,m,X,XR,F2-7,F2-.4,z0-7.6,z1+3,{r:.2});B(w,CONC,X,XR,F2-.4,F2,z0-7.6,z1+3,{r:.05});for(const [x,z] of [[X+4,z1],[XR-4,z1]]){B(w,DARK,x-2,x+2,.6,F2-7,z-2,z+2);B(w,CONC,x-8,x+8,-1,1.4,z-8,z+8)}
   guard(w,X+.5,XR,F2,z1+1);guard(w,1,z1+2,F2,XR-3,true)}

  /* the ladders at the front edge */
  {R.lad={};const stand=(name,key,x,make)=>{const q=keep(part(name,x,.4,33.5,[-LEAN,0,0]));R.lad[key]=q.group;make(q);return q};
   stand('csSingle','single',30,q=>jobmade(q,[-9,9]));stand('csFactory','factory',92,q=>factory(q));stand('csDouble','double',159,q=>{jobmade(q,[-23,0,23]);const l=keep(q.part('csLanes'));R.lanes=l.group;for(const [t,c,x] of [['UP','#1b6b3f',-11.6],['DOWN','#1f5f9a',11.6]]){l.box(['paint',{color:c}],19,11,.4,x,90,4,{r:.1,s:1});l.print(card(t,c,'#fff',380,220),19,11,x,90,4.3)}});
   const ties=(key,x,w,n)=>{const t=keep(part(n));R.lad['t'+key]=t.group;tie(t,x,w)};ties('single',30,9,'csSingle');ties('factory',92,8.6,'csFactory');ties('double',159,23,'csDouble');
   /* the one with the broken rung */
   const b=keep(part('csBad'));R.bad=b.group;factory(b,162,60);for(const [s,a] of [[-1,-.55],[1,.75]]){const c=b.at(s*7.9,60,0,[0,0,a]);c.cyl('aluminum',.75,7.4,-s*3.5,0,0,{axis:'x',seg:12});for(let i=0;i<4;i++)c.box('aluminum',1.4,.22,.3,-s*7.6,-.45+i*.3,(i%2-.5)*.5,{r:.03,s:1,rot:[0,0,(i-1.5)*.25]})}for(const s of [-1,1])b.box(['paint',{color:'#5b2a10',rough:.9}],1.5,4,3.4,s*8.6,60,0,{r:.1,s:1});
   const tg=keep(b.at(0,0,0));R.tag=tg.group;const redtag=(q,x,y,z,s=1)=>{q.box(RED,9*s,14*s,.25,x,y,z,{r:.05,s:1});q.print(card(['DO','NOT','USE'],'#b3261c','#fff',360,560),9*s,14*s,x,y,z+.16);q.wire('steel',[[x,y+7*s,z],[x,y+10*s,z-.6]],.14)};redtag(tg,0,62,3.2,1.25);tg.wire('steel',[[-1,72,2],[0,73.6,0],[1,72,2]],.2);
   const f=keep(part('csFresh'));R.fresh=f.group;factory(f);for(const s of [1]){f.box(GREEN,6,8,.25,s*8.6,58,2.4,{r:.05,s:1});f.print(card('OK','#1f7a48','#fff',300,400),6,8,s*8.6,58,2.56)}
   const kit=keep(k.at());R.swap=kit.group;const p=kit.part('csTag',34,0,52);B(p,PINE,-1.7,1.7,0,66,-2,-.4);B(p,PINE2,-9,9,0,3,-9,6);B(p,OSB,-13,13,40,68,-.4,.4);for(const x of [-6.5,6.5]){p.cyl('steel',.3,3,x,64,1.4,{axis:'z',seg:8});redtag(p,x,52,1.8,.95)}
   const c=kit.at(138,0,54);B(c,['wood',{color:'#9d7340'}],-15,15,0,22,-9,9,{r:.3});for(const y of [5,12,19])B(c,OAK,-15.3,15.3,y-1.6,y+1.6,9,9.6);c.part('csDuct',-7,25,0).sleeve(['cloth',{color:'#9aa3a8'}],4.6,3.8,2.2,0,-1,0,{seg:30});const st=c.part('csStick',6.5,23.2,0);st.box(PINE,12,1.5,3.4,0,-.4,-2,{r:.1,s:1,rot:[0,.2,0]});for(let i=0;i<4;i++)st.cyl('steel',.28,3.4,-3+i*2.4,-.9,3.2+(i%2),{rot:[PI/2,0,i*.6],seg:8});
   const r=kit.part('csRack');for(const x of [188,298]){B(r,RED,x-1.5,x+1.5,0,3,58,84);for(const z of [61,79])B(r,RED,x-1.5,x+1.5,3,29,z-1.5,z+1.5);B(r,RED,x-1.5,x+1.5,3,5.6,61,79)}for(const x of [222,258])B(r,RED,x-1,x+1,26,46,59.5,61);r.box(['paint',{color:'#b3261c'}],48,15,.5,240,40,61.4,{r:.1,s:1});r.print(card('OUT OF USE','#b3261c','#fff',960,300),48,15,240,40,61.7);
   const w=keep(kit.part('csGood'));R.wait=w.group;for(const x of [46,150]){B(w,GREEN,x-1.5,x+1.5,0,17,102,105);B(w,GREEN,x-1.5,x+1.5,0,17,127,130);B(w,GREEN,x-1.5,x+1.5,14,17,102,130);B(w,GREEN,x-1.5,x+1.5,0,2.4,98,134)}const h=w.at(18,18.8,116,[-PI/2,0,-PI/2]);factory(h);w.box(GREEN,17,9,.3,98,21,126.4,{r:.05,s:1});w.print(card('CHECKED','#1f7a48','#fff',560,300),17,9,98,21,126.7)}

  /* the second floor: a wall with a door */
  {const w=part('csWall'),board=['paper',{color:'#cfcabb'}],mud=['paper',{color:'#ebe7dc'}],top=F2+96,x0=XL+8,D=[100,136];for(const [a,b] of [[x0,D[0]-2],[D[1]+2,190]]){B(w,board,a,b,F2+.4,top,WALL-4.6,WALL,{r:.05});B(w,PINE2,a,b,top,top+1.6,WALL-4.6,WALL)}B(w,board,D[0]-2,D[1]+2,F2+82,top,WALL-4.6,WALL,{r:.05});B(w,PINE2,D[0]-2,D[1]+2,top,top+1.6,WALL-4.6,WALL);
   for(const x of [36,84,164])B(w,mud,x-3,x+3,F2+.6,F2+(x===36?52:94),WALL,WALL+.12,{r:.02});B(w,mud,x0,D[0]-3,F2+46,F2+51,WALL,WALL+.12,{r:.02});for(let x=x0+12;x<190;x+=16)if(x<D[0]-4||x>D[1]+4)for(let y=8;y<96;y+=16)w.cyl(mud,.8,.1,x,F2+y,WALL+.1,{axis:'z',seg:10});
   for(const x of [D[0]-2,D[1]])B(w,['paint',{color:'#5d6f79'}],x,x+2,F2,F2+82,WALL-5.4,WALL+.8);B(w,['paint',{color:'#5d6f79'}],D[0]-2,D[1]+2,F2+80,F2+82,WALL-5.4,WALL+.8);
   const d=keep(part('csHallDoor',D[1],F2+.6,WALL+.2));R.door=d.group;B(d,['paint',{color:'#8c4a2f',rough:.55}],-35.6,0,0,79,-1.8,0,{r:.1});B(d,['glass',{color:'#bcd6dd',clear:.4,rough:.05}],-30,-22,42,68,-.2,.3);for(const z of [.9])d.box('steel',1.4,5,1.2,-32.4,37,z,{r:.3,s:1});d.box(['paint',{color:'#f3c63a'}],14,6,.1,-14,58,.1,{r:.02,s:1});d.print(card('HALLWAY','#f3c63a','#14181b',560,240),14,6,-14,58,.17);
   const e=part('csLamp',118,F2+90,WALL+1.4);e.box(['plastic',{color:'#5f6a70'}],18,7,2,0,0,0,{r:.4,s:2});e.box(['plastic',{color:'#fbf6e4',rough:.3}],15,4.6,2.4,0,0,1.4,{r:.8,s:3});for(const [i,c] of [[0,'#1d1f22'],[1,'#f0f0ea'],[2,'#2f8a46']])e.wire(['plastic',{color:c}],[[7+i*.4,-3,0],[11+i,-6-i,1.6],[10+i*1.6,-10-i,1.2]],.22,{steps:10,seg:6});
   /* mud, a pan, and a lamp on a stand */const u=part('csWall',88,F2,-84);u.cyl(['plastic',{color:'#e9e4d6'}],6,14,0,7,0,{r2:6.6,seg:26});u.cyl(mud,5.6,.4,0,13.7,0,{seg:26});
   /* two barriers, one on each side of the door */
   const f=keep(part('csFence'));R.fence=f.group;const bar=(z,t,s=1)=>{const q=f.at(118,F2,z,[0,s<0?PI:0,0]);for(const x of [-33,33]){B(q,DARK,x-1,x+1,0,42,-1,1);B(q,DARK,x-1.4,x+1.4,0,1.6,-11,11)}for(const y of [38,18])B(q,['paint',{color:'#f0b23c'}],-36,36,y-7,y,1,1.8);for(let i=0;i<8;i++)q.box(['paint',{color:'#14181b'}],4,6.6,.1,-31+i*9,14.5,1.9,{r:.02,s:1,rot:[0,0,-.5]});q.print(card(t,'#f0b23c','#14181b',1100,130),64,6.8,0,34.5,1.9)};bar(-20,'LADDER IN USE. GO AROUND');bar(-150,'DOOR BLOCKED. GO AROUND',-1)}

  /* the stepladder: 6 feet, a step every foot */
  {const q=keep(k.at());R.sl=q.group;const y=['paint',{color:'#2f74b5',rough:.45}],H=72,front=keep(q.part('csStepL',0,H,0));R.slF=front.group;const back=keep(q.part('csStepL',0,H,-1.6));R.slK=back.group;const w=h=>mix(11,7.4,h/H);
   for(const s of [-1,1]){front.tube(y,[[s*w(0),-H,0],[s*w(H),0,0]],1.15,{seg:8});front.box('rubber',3,1.4,3.6,s*w(0),-H+.6,0,{r:.2,s:1});back.tube(y,[[s*(w(0)-.4),-H,0],[s*(w(H)-.4),-1,0]],.95,{seg:8});back.box('rubber',2.6,1.4,3,s*(w(0)-.4),-H+.6,0,{r:.2,s:1})}
   R.slSteps=[];for(let h=12;h<=60;h+=12){const s=keep(front.at(0,h-H,0));R.slSteps.push(s.group);s.box('aluminum',2*w(h)-.6,1.1,4,0,-.6,-.4,{r:.15,s:1});for(const e of [-1.4,-.4,.6])s.box(['aluminum',{color:'#9aa2a8'}],2*w(h)-2,.12,.35,0,0,e,{r:.02,s:1})}for(let h=14;h<=62;h+=16)back.cyl('aluminum',.5,2*w(h)-1,0,h-H,0,{axis:'x',seg:8});
   const c=keep(q.part('csStepL',0,H+1,-1));R.slCap=c.group;c.box(['plastic',{color:'#e2641a'}],17,2.4,7.4,0,0,0,{r:.5,s:2});
   const sp=keep(q.part('csSpread'));R.slSp=sp.group;for(const s of [-1,1])sp.box('steel',.4,1.4,20.5,s*9.6,33,-.5,{r:.1,s:1})}

  /* a ladder that is being built */
  {const q=keep(k.at(18,0,96));R.build=q.group;const s=q.part('csSaw');for(const x of [30,140]){B(s,OAK,x-1.8,x+1.8,26,29.6,-34,34);for(const z of [-28,28])for(const e of [-1,1])s.tube(OAK,[[x+e*9,0,z+Math.sign(z)*3],[x,27,z]],1.4,{seg:6})}
   const l=q.part('csBuild');for(const z of [-23,0,23])B(l,PINE2,0,168,29.6,33.1,z-.8,z+.8);const t=q.part('csLong');B(t,YEL,0,168,26,33.4,24.4,24.9);t.print(ruler(168),168,7,84,29.7,25.05);
   R.cleats=[];for(let i=0;i<20;i++){const c=keep(q.part('csCleats'));R.cleats.push(c.group);B(c,['wood',{color:'#dcb57d'}],-1.75,1.75,33.1,34.6,-24,24);for(const z of [-23,0,23])for(const e of [.8,-.8])c.box('steel',.5,.12,.5,e,34.62,z,{r:.01,s:1})}
   /* nails, a hammer and a square on a crate */const b=q.at(196,0,6);B(b,['wood',{color:'#9d7340'}],-12,12,0,20,-10,10,{r:.3});for(const y of [5,12,18])B(b,OAK,-12.3,12.3,y-1.6,y+1.6,10,10.6);b.cyl(['wood',{color:'#c08a4a'}],.7,12,-2,21,3,{axis:'x',seg:10});b.box('steel',2,2,4.6,4.6,21,3,{r:.3,s:1});b.box(['paint',{color:'#2a5c8c'}],8,4,5,-4,22,-4,{r:.2,s:1})}

  /* the site trailer, its blocks and its steps */
  {const X=[-470,-290],Z=[-150,-34],dx=[-396,-364],t=keep(part('csTrailer'));R.trailer=t.group;const body=['paint',{color:'#b9c4c4',rough:.6}];B(t,body,X[0],X[1],-.2,96,Z[0],Z[1],{r:.8});B(t,DARK,X[0]+2,X[1]-2,-6,-.2,Z[0]+3,Z[1]-3,{r:.2});B(t,['paint',{color:'#7d898c'}],X[0]-4,X[1]+4,96,101,Z[0]-4,Z[1]+4,{r:.6});for(let x=X[0]+12;x<X[1];x+=12)if(x<dx[0]-5||x>dx[1]+5)B(t,['paint',{color:'#a5b1b2',rough:.6}],x-.3,x+.3,1,95,Z[1],Z[1]+.3,{r:.02});
   for(const x of [-452,-344]){B(t,['paint',{color:'#eceae2'}],x-2,x+34,44,78,Z[1],Z[1]+1.2);B(t,['enamel',{color:'#23323c',rough:.15}],x,x+32,46,76,Z[1]+1,Z[1]+1.6)}
   const d=t.part('csDoor');B(d,['paint',{color:'#eceae2'}],dx[0]-2.6,dx[1]+2.6,0,82,Z[1],Z[1]+1);B(d,['paint',{color:'#3c6277'}],dx[0],dx[1],.4,80,Z[1]+.8,Z[1]+2);B(d,['enamel',{color:'#23323c',rough:.15}],dx[0]+9,dx[1]-9,48,70,Z[1]+1.8,Z[1]+2.3);d.box('steel',1.2,4.6,1.4,dx[1]-4,37,Z[1]+2.8,{r:.3,s:1});B(d,['paint',{color:'#cf2318'}],dx[0]-3,dx[1]+16,-.9,.3,Z[1]+.6,Z[1]+3);
   t.print(card('SITE OFFICE','#1f5f9a','#fff',900,180),50,10,-435,88,Z[1]+.5);
   R.piers=[];for(const x of [X[0]+16,-424,-338,X[1]-16])for(const z of [Z[1]-10,Z[0]+10]){const p=keep(part('csTrailer',x,0,z));R.piers.push(p.group);B(p,['block',{color:'#9fa09c'}],-8,8,0,1,-8,8,{r:.002})}
   const q=keep(part('csTape'));R.tape=q.group;B(q,YEL,-355,-347.5,0,42,Z[1]+5,Z[1]+5.6);B(q,PINE2,-360,-342,0,1.4,Z[1]+1,Z[1]+12);q.print(tape(42),7.5,42,-351.2,21,Z[1]+5.75);
   const s=keep(part('csSteps')),a=-404,b=-356,z=Z[1]+3,h=19;R.steps=s.group;B(s,['wood',{color:'#c79558'}],a,b,h-1.5,h,z,z+54);for(const x of [a,b-1.6])B(s,PINE2,x,x+1.6,h-9,h-1.5,z,z+54);B(s,PINE2,a,b,h-9.5,h-1.5,z+52.6,z+54);for(const x of [a+2,b-5.4])for(const y of [z+1,z+49])B(s,PINE,x,x+3.4,0,h-1.5,y,y+3.4);B(s,['wood',{color:'#c79558'}],a+1,b-1,8,9.5,z+53,z+65);for(const x of [a+1,b-2.6])B(s,PINE2,x,x+1.6,0,8,z+54,z+64.4);
   for(const x of [a+.2,b-1.8]){for(const y of [z+2,z+48])B(s,PINE,x,x+1.6,h-8,h+43,y,y+3.4);for(const y of [42,22.7])B(s,YEL,x+(x===a+.2?1.6:-1.4),x+(x===a+.2?3:0),h+y-3.5,h+y,z,z+53)}}

  /* three house fronts, each door a bit higher */
  {const x0=500,x1=830,z=-70,wrap=['paint',{color:'#9db4bf',rough:.85}],f=part('csHomes'),U=[[555,21,3,'csThree'],[665,28,4,'csFour'],[775,14,2,'csTwo']];B(f,CONC,x0,x1,-2,1.2,z-90,z+2);let x=x0;for(const [c,h] of [...U,[x1+20,0]]){B(f,wrap,x,c-20,1,150,z-5,z,{r:.1});if(c>x1)break;B(f,wrap,c-20,c+20,h+82,150,z-5,z,{r:.1});B(f,CONC,c-20,c+20,1,h-1.4,z-5,z,{r:.1});B(f,OSB,c-20,c+20,h-1.4,h,z-70,z+.2,{r:.05});B(f,['paint',{color:'#3b3a36'}],c-20,c+20,h,h+82,z-71,z-70);for(const e of [c-20.8,c+20])B(f,['paint',{color:'#54504a'}],e,e+.8,h,h+82,z-70,z-5);for(const e of [c-22,c+20])B(f,PINE,e,e+2,h,h+84,z-5,z+1);B(f,PINE,c-22,c+22,h+82,h+84,z-5,z+1);x=c+20}
   B(f,PINE2,x0,x1,150,154,z-6,z+1);for(const c of [610,720]){B(f,['paint',{color:'#e7e3d8'}],c-17,c+17,58,104,z,z+1.2);B(f,['enamel',{color:'#23323c',rough:.15}],c-15,c+15,60,102,z+1,z+1.5);B(f,['paint',{color:'#e7e3d8'}],c-.8,c+.8,60,102,z+1.4,z+2)}for(const y of [44,118])B(f,['paint',{color:'#4d7f9c',rough:.6}],x0,x1,y,y+2,z-.02,z+.12,{r:.02});
   /* the roof line */f.plate(['paint',{color:'#8aa3b0',rough:.85}],[[x0,154],[x1,154],[(x0+x1)/2,212]],4,0,0,z-3,{bevel:.05});const a=Math.atan2(58,165),L=176;for(const s of [-1,1])f.box(['paint',{color:'#4b5359',rough:.95}],L,3,96,(x0+x1)/2+s*84,184,z-40,{r:.2,s:1,rot:[0,0,-s*a]});
   for(const [c,h,n,name] of U){const s=part(name),R7=7,D=11,pts=[[0,0]];/* it climbs toward the wall */for(let i=1;i<n;i++)pts.push([(i-1)*D,i*R7-1.5],[i*D,i*R7-1.5]);pts.push([(n-1)*D,h-1.6],[(n-1)*D,0]);const q=s.at(c,0,z+1+(n-1)*D,[0,PI/2,0]);for(const e of [-18,0,18])q.plate(PINE2,pts,1.6,0,0,e,{bevel:.05});for(let i=1;i<=n;i++){B(q,['wood',{color:'#d6b07a'}],(i-1)*D,(i-1)*D+.7,(i-1)*R7,i*R7-1.5,-18.6,18.6);if(i<n)B(q,['wood',{color:'#c79558'}],(i-1)*D-1,i*D+.1,i*R7-1.5,i*R7,-20,20)}
    s.box(['paint',{color:'#f3c63a'}],19,8,.4,c+(h>21?54:36),h>21?14:12,z+.8,{r:.05,s:1});s.print(card(`${h} in up`,'#f3c63a','#14181b',600,250),19,8,c+(h>21?54:36),h>21?14:12,z+1.05);
    if(n===4){const r=keep(part('csHomeRail'));R.homeRail=r.group;const u=r.at(c,0,z+1+(n-1)*D,[0,PI/2,0]);for(const e of [-20.8,20.8]){for(const x of [1.5,31])B(u,PINE,x-1.7,x+1.7,R7+x*R7/D-10,R7+x*R7/D+38,e-.8,e+.8);for(const y of [36.5,18.2])u.tube(YEL,[[-2,R7-2*R7/D+y-.9,e+Math.sign(e)*-1.7],[33,h+y-.9,e+Math.sign(e)*-1.7]],.95,{seg:12})}}}}

  /* the first day: the board, the rails, the chain */
  {const q=keep(k.at());R.plan=q.group;const p=q.part('csPlanBoard',26,0,40,[0,-.25,0]);for(const x of [-21,21])B(p,PINE2,x-1.7,x+1.7,0,92,-3,-1);B(p,['paint',{color:'#d8d5ca'}],-26,26,38,92,-1,.4,{r:.2});p.print(P.csPlan(),50,50,0,65,.6);
   const b=keep(q.part('csBundle',-112,0,22));R.bundle=b.group;for(const x of [-28,28]){B(b,OAK,x-1.8,x+1.8,13,16.4,-14,14);for(const z of [-11,11])B(b,OAK,x-1.8,x+1.8,0,13,z-1.8,z+1.8)}for(let i=0;i<4;i++)b.cyl(YEL,.95,92,0,17.4,-9+i*3.2,{axis:'x',seg:12});for(let i=0;i<5;i++)B(b,PINE,-26,34,16.4+(i>2?1.7:0),18+(i>2?1.7:0),4+(i%3)*3.7-1.7,4+(i%3)*3.7+1.7);
   const c=keep(k.part('csChain',WX-6,0,0));R.chain=c.group;for(const z of [-75,-33]){B(c,YEL,-1.6,1.6,0,42,z-1.6,z+1.6);B(c,DARK,-7,7,0,1.4,z-7,z+7)}for(let i=0;i<20;i++){const f=i/19*2-1;c.ring(['paint',{color:'#cf2318'}],1.25,.36,0,30+f*f*8,-54+f*19.6,{thin:6,seg:10,axis:i%2?'x':'z'})}
   const s=c.at(-1.6,28,-54,[0,-.75,0]);s.box(['paint',{color:'#b3261c'}],27,13,.4,0,0,0,{r:.05,s:1});s.print(card(['CLOSED'],'#b3261c','#fff',640,300),27,13,0,0,.26)}
 },{});
 const S=g.userData;S.refs=R;

 /* who is on the site */
 const WHO={
  yard:[{at:[232,92],turn:-1,skin:'#8a5a3c',hair:'#1d1713',cut:'tail',color:'#6d4236',hat:'#2f6db3',vest:'#e8701c'},{at:[262,72],turn:-1.2,skin:'#e3bd9a',hair:'#8a5a2e',color:'#44596b',wide:1.1,tall:1.04}],
  trailer:[{at:[-304,6],turn:-.7,skin:'#5f3f2c',hair:'#17120f',cut:'bun',color:'#50654c',hat:'#e8b21d',pose:'hips'}],
  wall:[{at:[72,-72,F2],turn:-.45,skin:'#d2a27c',hair:'#33261d',cut:'curly',color:'#7a5a86',hat:'#f1f0ea',look:[-.3,0]}],
  door:[{at:[166,-62,F2],turn:-.7,skin:'#b98358',hair:'#1f1814',cut:'bob',color:'#2f5f6b',hat:'#d8452a',look:[-.2,.05],pose:'hips'}],
  build:[{at:[176,52],turn:-.15,skin:'#a06c48',hair:'#241a14',color:'#5c5346',hat:'#e8b21d',wide:1.12,look:[-.35,.25]}],
  talk:[{at:[-52,24],turn:-.75,skin:'#7a5138',hair:'#17120f',cut:'bun',color:'#3f566b',hat:'#f1f0ea',clip:true,part:'csTalk',fine:.4},{at:[-84,62],turn:2.2,skin:'#e0b792',hair:'#6b4326',cut:'tail',color:'#7a3f36',hat:'#2f6db3',vest:'#e8701c',part:'csTalk'},{at:[-44,74],turn:3.3,skin:'#c08d63',hair:'#1f1814',color:'#56604a',hat:'#e8b21d',wide:1.12,tall:.97,part:'csTalk'}]};
 const crew={};for(const w in WHO)crew[w]=WHO[w].map(o=>{const m=worker(o);g.add(m);return m});
 const feet=Rig.gear(k=>{const q=k.at(0,0,0,[0,PI,0]);boots(q)});feet.name='csBoots';feet.userData.part='csBoots';feet.userData.keep=true;g.add(feet);S.boots=feet;
 const now=S.now={trailer:8,steps:0,tape:0,ladders:'double',lanes:0,tag:0,out:0,fresh:0,homes:1,rail:36.5,gauge:0,odd:0,pans:'full',stepl:null,boots:null,door:0,fence:0,cleat:null,plan:0,chain:0,crew:['yard']};
 /** Where the stepladder stands, and a place on its step h inches up, in feet. */
 const AT={lean:[40,-88],open:[40,-60],door:[112,-46]},FA=Math.asin(18/72),KA=Math.asin(17/72);
 S.step=(h,m='open')=>[AT[m][0]/12,(F2+h+(h>70?2.2:0))/12,(AT[m][1]+18*(1-h/72)+(h>70?-1:0))/12];
 S.set=(v={})=>{Object.assign(now,v);const n=now,h=n.trailer;
  R.trailer.position.y=h;for(const p of R.piers)p.scale.y=Math.max(1,h-5.9);R.steps.visible=!!n.steps;R.tape.visible=!!n.tape;
  const l=n.ladders;R.lad.single.visible=R.lad.tsingle.visible=l==='three';R.lad.factory.visible=l==='three';R.lad.tfactory.visible=l==='three'||l==='swap'&&(!!n.fresh||n.out<.01);R.lad.double.visible=R.lad.tdouble.visible=l==='three'||l==='double';R.lanes.visible=!!n.lanes;
  R.swap.visible=l==='swap';R.bad.visible=l==='swap';R.tag.visible=!!n.tag;R.fresh.visible=l==='swap'&&!!n.fresh;R.wait.visible=!n.fresh;{const e=n.out;R.bad.position.set(mix(92,162,e),mix(.4,15.4,e)+Math.sin(e*PI)*30,mix(33.5,70,e)+Math.sin(e*PI)*26);R.bad.rotation.set(mix(-LEAN,0,e),0,-e*PI/2);R.tag.position.set(e>.5?62:0,e>.5?62:0,0);R.tag.rotation.z=e>.5?PI/2:0}R.fresh.position.set(92,.4,33.5);R.fresh.rotation.set(-LEAN,0,0);
  R.homeRail.visible=!!n.homes;
  R.railFar.visible=R.railNear.visible=n.rail!==null;if(n.rail!==null){R.top.position.y=n.rail;R.mid.position.y=n.rail/2}R.gauge.visible=!!n.gauge;
  R.nums.visible=!!n.odd;R.shim.visible=!!n.odd;R.t5.position.y=n.odd?1:0;R.t2.position.y=n.odd?-.125:0;
  R.allPans.visible=n.pans==='full';R.mixed.visible=n.pans==='mixed';
  R.sl.visible=!!n.stepl;if(n.stepl){const [x,z]=AT[n.stepl],shut=n.stepl==='lean';R.sl.position.set(x,F2,z);R.sl.rotation.x=shut?-Math.asin(18/73):0;R.slF.rotation.x=shut?0:-FA;R.slK.rotation.x=shut?0:KA;const q=shut?0:FA;for(const s of R.slSteps)s.rotation.x=q;R.slSp.visible=!shut;const drop=shut?0:72*(1-Math.cos(FA));R.slF.position.y=R.slK.position.y=72-drop;R.slCap.position.y=73-drop}
  feet.visible=!!n.boots;if(n.boots)feet.position.set(...n.boots);
  R.door.rotation.y=n.door*1.45;R.fence.visible=!!n.fence;
  R.build.visible=n.cleat!==null;if(n.cleat!==null)R.cleats.forEach((c,i)=>{const x=(i+1)*n.cleat;c.visible=x<166;c.position.x=x});
  R.plan.visible=!!n.plan;R.bundle.visible=n.rail===null;R.chain.visible=!!n.chain;
  for(const w in crew)for(const m of crew[w])m.visible=n.crew.includes(w);
  return S};
 S.set();return g};

/* ---------- the site around it ---------- */
const canvas=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return[c,c.getContext('2d')]};
/** Hills and a low town on a clear day. It covers half the way around and is mirrored for the rest. */
const hills=()=>{const W=2048,Hh=512,[c,g]=canvas(W,Hh),r=rng(77),Y=d=>Hh-(d+6)/40.1*Hh,ridge=(lo,hi,n,color,seed)=>{const q=rng(seed),a=Array.from({length:6},(_,i)=>[2+i*n,q()*6.28,1/(1+i*.9)]);g.fillStyle=color;g.beginPath();g.moveTo(0,Hh);for(let x=0;x<=W;x+=3){let v=0,s=0;for(const [f,p,k] of a){v+=k*Math.abs(Math.sin(x/W*PI*f+p));s+=k}g.lineTo(x,Y(lo+(hi-lo)*v/s))}g.lineTo(W,Hh);g.fill()};
 ridge(1.2,7.4,1.9,'#a4b4c4',8);ridge(.8,4.8,2.6,'#8f9c93',12);ridge(.5,2.8,3.4,'#7f8768',21);for(let i=0;i<110;i++){const x=r()*W,h=.5+r()*1.4,w=14+r()*40;g.fillStyle=['#b5aea2','#a29a90','#c2bbae','#8f8b84'][r()*4|0];g.fillRect(x,Y(h),w,Hh)}for(let i=0;i<260;i++){const x=r()*W,s=5+r()*11;g.fillStyle=['#55694a','#64764f','#4c5f45'][r()*3|0];g.beginPath();g.arc(x,Y(.25+r()*.5),s,0,7);g.fill()}
 {const h=g.createLinearGradient(0,Y(2),0,Y(-.3));h.addColorStop(0,'rgba(172,164,146,0)');h.addColorStop(1,'rgba(166,154,132,1)');g.fillStyle=h;g.fillRect(0,Y(2),W,Hh);g.fillStyle='#a69a84';g.fillRect(0,Y(-.3),W,Hh)}
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=T.MirroredRepeatWrapping;t.anisotropy=8;t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;return t};
Rig.places.csSite=()=>{
 const L=lampSet(),root=new T.Group(),Pl={L,pieces:[],group:root,night:.5,look:{...Rig.LOOKS.desert,sky:'#5b93c6',haze:'#bccbd3',under:'#9a8a70',skyline:hills()}};root.scale.setScalar(1/12);const F=n=>n/12;
 L.uHub.value.set(F(180),F(680),F(-60));L.uPool.value.set(26,95,.72);L.uDeep.value.set(80,430);L.uHaze.value.set('#a69a84');
 const piece=(name,box,...m)=>{const q=new T.Group();q.name=name;for(const x of m)q.add(x);root.add(q);Pl.pieces.push({name,g:q,box,k:0,want:0})},mat=()=>pileMat(L);
 {const S=pile(51),dirt={is:'soil',bev:0,mottle:.42};S.box(-5000,5000,-12,-.2,-5000,5000,'#8d7657',dirt);S.box(-5000,5000,-.6,.02,230,470,'#8a867d',{is:'concrete',bev:0,mottle:.5});for(const z of [280,304,366,390])S.box(-3000,3000,-.2,.1,z,z+9,'#716e68',{is:'concrete',bev:0,mottle:.5});
  for(const [x,z,s] of [[-640,-360,84],[960,-460,110],[1040,-380,70]]){const g=new T.SphereGeometry(s,30,16),p=g.attributes.position;for(let i=0;i<p.count;i++){const X=p.getX(i),Y=p.getY(i),Z=p.getZ(i),d=Math.hypot(X,Z)/s,h=s*.72*Math.pow(Math.max(0,1-d),.9)*(1+.1*Math.sin(X*.11+s)*Math.cos(Z*.13));p.setXYZ(i,X,Y<0?-2:h,Z)}g.computeVertexNormals();S.add(g,'#7c6345',dirt,x,0,z)}piece('ground',null,S.mesh(mat))}
 {const S=pile(57);const run=(x0,z0,x1,z1)=>{const n=Math.round(Math.hypot(x1-x0,z1-z0)/118);for(let i=0;i<n;i++){const a=[mix(x0,x1,i/n),mix(z0,z1,i/n)],b=[mix(x0,x1,(i+1)/n),mix(z0,z1,(i+1)/n)];S.rod(a[0],38,a[1],1.4,78,'y','#a9b2b6',{is:'metal',seg:8});for(const y of [6,40,74])S.pipe([[a[0],y,a[1]],[b[0],y,b[1]]],.8,'#a9b2b6',{is:'metal',seg:6});for(let j=1;j<12;j++){const f=j/12,x=mix(a[0],b[0],f),z=mix(a[1],b[1],f);S.box(x-.16,x+.16,6,74,z-.16,z+.16,'#9aa4a8',{is:'metal',bev:0})}S.box(a[0]-10,a[0]+10,0,5,a[1]-5,a[1]+5,'#b9b4a8',{is:'concrete',bev:.5})}};run(-820,-560,1180,-560);run(-820,-560,-820,190);run(1180,-560,1180,190);piece('fence',null,S.mesh(mat))}
 {const S=pile(61);/* a toilet, a dumpster, lumber, block and rebar, and a telehandler */
  S.box(-600,-556,2,92,-300,-256,'#2f6f9c',{is:'plastic',bev:1.4});S.box(-602,-554,92,98,-302,-254,'#d8ddde',{is:'plastic',bev:2});S.box(-596,-560,10,86,-256,-254.6,'#3a7fae',{is:'plastic',bev:.4});
  S.box(-260,-110,8,62,-420,-340,'#7a3d2c',{is:'coat',bev:.8});for(let x=-250;x<-110;x+=24)S.box(x,x+5,8,62,-340,-336,'#693324',{is:'coat',bev:.3});S.box(-264,-106,62,66,-424,-336,'#693324',{is:'coat',bev:.4});
  for(let i=0;i<5;i++)for(let j=0;j<8;j++)S.box(-700+j*7.6,-693+j*7.6,6+i*7,12+i*7,-130,10,'#c79a62',{is:'woodZ',bev:.2,vary:.12});for(const z of [-110,-10])S.box(-704,-636,0,6,z,z+5,'#8a6a42',{is:'woodX',bev:.2});
  for(let i=0;i<4;i++)for(let j=0;j<4;j++)for(let q=0;q<3;q++)S.box(900+j*16.4,915.6+j*16.4,6+i*8,13.6+i*8,-110+q*9,-102+q*9,'#a3a4a0',{is:'concrete',bev:.4,vary:.07});S.box(896,970,0,6,-112,-80,'#8a6a42',{is:'woodX',bev:.2});
  const o={is:'coat',bev:1.2};S.at([-470,0,20],0,()=>{S.box(-60,90,26,52,-470,-410,'#d7831a',o);S.box(-10,40,52,100,-466,-430,'#d7831a',o);S.box(-6,36,60,94,-430,-428.6,'#26333c',{is:'plastic',rough:.2,bev:.1});for(const x of [-34,66])for(const z of [-474,-406])S.rod(x,20,z,20,14,'z','#22272a',{is:'plastic',seg:22});S.pipe([[70,64,-416],[-120,74,-416]],7,'#c5761a',{is:'coat',seg:8})});
  piece('yard',null,S.mesh(mat))}
 {const Q=pile(63),r=Q.r;for(const [x,z,h] of [[-960,-740,230],[-300,-960,210],[380,-900,250],[900,-820,220],[1420,-420,210],[-1160,-200,220]]){Q.rod(x,h*.3,z,4,h*.6,'y','#6b5642',{is:'wood',seg:9,r2:2.6});for(let i=0;i<8;i++){const a=r()*6.28,q=r()*34,s=32+r()*24;Q.add(new T.IcosahedronGeometry(s,2),['#56713f','#617c47','#4b6538'][i%3],{is:'fluff',bump:.6,vary:.1},x+Math.cos(a)*q,h*.72+(r()-.4)*52,z+Math.sin(a)*q)}}piece('trees',null,Q.mesh(mat))}
 {const m=new T.Mesh(new T.PlaneGeometry(74,51),P.csCaution());m.position.set(-560,44,-556);root.add(m)}
 return Pl};
})();
