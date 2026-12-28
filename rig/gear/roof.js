/* Rig gear: a shop with a flat roof, and what it takes to work up there. For course/play/ladders-and-roofs.js. Inches in, feet out.
   const g=Rig.Gear.roofJob(), S=g.userData;
   The front wall faces +z at z 0. The roof is 144 inches up and runs back from there, so -z is how far you stand from the edge.
   S.set({...})   leave out what does not change
     x,foot      where the ladder stands: along the wall, and how far its feet are from the wall, in feet
     crate       1 the ladder stands on a crate, 0 the crate is gone and the feet are on the walk
     past        how far the side rails go past the edge of the roof, in feet, measured straight up. null leaves the ladder at its short length
     bad         the bent rung is on this ladder       tagged  the red tag hangs on it      ladder  0 it is away, 1 it is here
     tied        a strap holds the top                 cage    0..1 the guard comes down over the skylight
     line        how far the front of the warning line is from the edge, in feet. null takes the line away
     rope        how long the rope of the worker is, in feet. null: nobody is up there
     bag         [x,y,z] where the tool bag is         hoist   a rope runs from the edge to the bag
     zones     1 colors the roof by its distance from the edge
     cones       0..1 cones and tape on the walk below
   S.gap()       feet from the top of the ladder to the nearest wire
   Rig.places.street   the street, the hills and the sky around it */
(function(){
'use strict';
const T=THREE,Rig=window.Rig,PI=Math.PI,{form,V,pile,rng,clamp,mix}=Rig,G=Rig.Gear||(Rig.Gear={}),P=Rig.prints||(Rig.prints={}),{lampSet,pileMat}=Rig._place;
const H=144,X0=-130,X1=330,BACK=-340,WIRE=[-190,222],UNIT=[70,-144],SKY=[-52,-78],FAN=[217,-36],HOOK=[190,-144],SHORT=170;

/* ---------- prints ---------- */
const font=(g,px,w=800)=>{g.font=`${w} ${px}px Inter,Arial,sans-serif`};
P.dangerTag=()=>Rig.print(420,720,(g,w,h)=>{g.fillStyle='#f6f4ee';g.fillRect(0,0,w,h);g.fillStyle='#14181b';g.fillRect(0,96,w,170);g.fillStyle='#cf2318';g.beginPath();g.ellipse(w/2,181,190,70,0,0,7);g.fill();g.strokeStyle='#fff';g.lineWidth=8;g.stroke();g.textAlign='center';g.textBaseline='middle';g.fillStyle='#fff';font(g,68,900);g.fillText('DANGER',w/2,184);g.fillStyle='#14181b';font(g,92,900);g.fillText('DO NOT',w/2,390);g.fillText('USE',w/2,492);font(g,38,700);g.fillText('Bent rung',w/2,610);g.textAlign='left';g.textBaseline='alphabetic'},{roughness:.7});
P.ladderLabel=()=>Rig.print(200,620,(g,w,h)=>{g.fillStyle='#f3f1ea';g.fillRect(0,0,w,h);g.fillStyle='#d8261c';g.fillRect(0,0,w,110);g.textAlign='center';g.fillStyle='#fff';font(g,44,900);g.fillText('DANGER',w/2,72);g.strokeStyle='#14181b';g.lineWidth=12;g.beginPath();g.moveTo(150,170);g.lineTo(150,560);g.moveTo(60,560);g.lineTo(150,190);g.moveTo(30,560);g.lineTo(170,560);g.stroke();g.textAlign='left'},{roughness:.6});
P.shopSign=()=>Rig.print(1200,220,(g,w,h)=>{g.fillStyle='#1d3440';g.fillRect(0,0,w,h);g.fillStyle='#f0b23c';g.fillRect(0,h-16,w,16);g.fillStyle='#fff';g.textAlign='center';g.textBaseline='middle';font(g,120,900);g.fillText('CORNER BAKERY',w/2,h/2-6);g.textAlign='left';g.textBaseline='alphabetic'},{roughness:.5});

Object.assign(Rig.PARTS,{
 powerLine:['Power line','Bare wire, live all the time. Stay 10 feet away, and keep the ladder 10 feet away too.'],pole:['Power pole','Carries the lines down the street.'],
 ladderRails:['Side rails','The long sides of the ladder. These are fiberglass, which does not carry current the way metal does.'],rung:['Rung','You step here. It should be straight, tight and clean.'],rungBent:['Bent rung','It has been overloaded or dropped on. It can let go under you.'],ladderFeet:['Feet','They swivel, so the rubber sits flat.'],rungLock:['Rung lock','Hooks over a rung and holds the upper section where you set it.'],
 ladderTie:['Strap at the top','Keeps the ladder from sliding sideways.'],dangerTag:['Danger tag','Tells the next person before they climb.'],crate:['Crate','A box is not a base. It tips, slides or breaks.'],
 shopWall:['Wall','12 feet up to the roof.'],shopDoor:['Shop door','People walk in and out all day.'],roofDeck:['Flat roof','No wall around the edge.'],roofEdge:['Roof edge','12 feet above the walk.'],
 roofUnit:['Rooftop unit','The reason you came up. Its front is 10 feet from the edge.'],skylight:['Skylight','Lets light in. OSHA counts it as a hole in the roof.'],skyCage:['Skylight guard','A steel cage that carries a person who falls on it.'],roofHatch:['Roof hatch','Steel, and shut.'],exhaustFan:['Exhaust fan','It stands 3 feet from the edge.'],
 warnLine:['Warning line','A rope with flags, 34 to 39 inches up. It stops nobody. It tells you where you are.'],anchor:['Anchor','Bolted to the steel of the building, and rated to hold a person.'],tether:['Rope','Ties you to the anchor, short enough that you cannot reach the edge.'],reachRing:['How far you can get','The rope lets you walk this far, and no farther.'],worker:['You','Harness on, hooked at the back.'],
 zoneNear:['Under 6 feet','Something has to stop you: a rail, a net or a rope.'],zoneMid:['6 feet and more','A warning line can do it, if the job is short and rare.'],
 toolBag:['Tool bag','15 pounds of tools.'],hoistRope:['Hand line','Brings the tools up after you.'],cones:['Cones and tape','Keep people out from under the work.']});

G.roofJob=()=>{const R={};const g=Rig.gear((k,part)=>{
 const dark=['paint',{color:'#3a444b'}],coping=['paint',{color:'#d9dcd8',rough:.5}],white=['paint',{color:'#c6cac5',rough:.85}],hazard=['paint',{color:'#f2c230',rough:.5}];
 /* the shop. The long strips are cut so every face keeps its fine detail. */
 const w=part('shopWall');w.box(['paint',{color:'#c9a987',rough:.9}],X1-X0,H-34,10,(X0+X1)/2,34+(H-34)/2-3,-5.2,{r:.2});w.box(['block',{color:'#8f7a68'}],X1-X0+2,34,11.4,(X0+X1)/2,17,-4.9,{r:.2});w.box(['paint',{color:'#efe6d6'}],X1-X0+2,2.4,12.4,(X0+X1)/2,35,-4.6,{r:.3});
 w.box(['paint',{color:'#c9a987',rough:.9}],10,H-4,-BACK-12,X0+5,(H-4)/2,BACK/2-4,{r:.2});w.box(['paint',{color:'#c9a987',rough:.9}],10,H-4,-BACK-12,X1-5,(H-4)/2,BACK/2-4,{r:.2});
 for(const [x,W] of [[-74,64],[262,92]]){w.box(dark,W+5,59,2,x,74,.4,{r:.3});w.box(['glass',{color:'#23313a'}],W,54,1,x,74,1.3,{r:.1});w.box(['enamel',{color:'#16212a',rough:.12}],W,54,.6,x,74,1.1,{r:.1});w.box(dark,2,54,1.6,x,74,1.8,{r:.2});w.box(['paint',{color:'#efe6d6'}],W+10,3,5,x,43.4,1.6,{r:.4})}
 w.print(P.shopSign(),118,21.6,160,122,.6);
 const d=part('shopDoor',160,0,0);d.box(dark,48,92,2,0,46,.3,{r:.3});d.box(['paint',{color:'#8a3b2c'}],42,86,2,0,44,1,{r:.4});d.box(['enamel',{color:'#16212a',rough:.12}],30,46,.6,0,58,2.2,{r:.2});d.box('stainless',1.4,14,2.4,16.5,42,3,{r:.5});d.box(['paint',{color:'#7c8a90'}],60,1.6,34,0,.8,20,{r:.4});
 const roof=part('roofDeck');const N=8;for(let i=0;i<N;i++){const a=mix(X0,X1,i/N),b=mix(X0,X1,(i+1)/N);roof.box(white,b-a+.4,4,-BACK-8,(a+b)/2,H-2,BACK/2-4,{r:.05,s:1})}for(let i=1;i<N;i++)roof.box(['paint',{color:'#b4b9b4',rough:.85}],3,.12,-BACK-10,mix(X0,X1,i/N),H+.04,BACK/2-4,{r:.02,s:1});
 const e=part('roofEdge');e.box(coping,X1-X0+6,5,3,(X0+X1)/2,H-1.6,.4,{r:.5});e.box(coping,X1-X0+6,1.2,9,(X0+X1)/2,H+.5,-3,{r:.3});for(const x of [X0-1,X1+1])e.box(coping,4,3.4,-BACK,x,H-.8,BACK/2,{r:.4});e.box(coping,X1-X0+6,3.4,4,(X0+X1)/2,H-.8,BACK-2,{r:.4});

 /* the rooftop unit, 82 by 45 */
 {const u=part('roofUnit',UNIT[0],H,UNIT[1]),c=['paint',{color:'#b9bfbc'}],y=9,h=40;for(const z of [-20,20])u.box('galv',80,9,2.4,0,4.5,z,{r:.2});for(const x of [-38,38])u.box('galv',2.4,9,40,x,4.5,0,{r:.2});u.box(['enamel',{color:'#12171a'}],78,h-9,40,0,y+h/2-3,0,{r:.1});u.box(c,82,2,45,0,y+.6,0,{r:.3});
  for(const [x,W] of [[-31.4,18],[-12.4,18.6]]){u.box(c,W,h-3,1.2,x,y+h/2,21.6,{r:.35});for(const q of [y+9,y+h-9])u.box(['plastic',{color:'#20262b'}],1.2,3.4,.9,x+W/2-2,q,22.5,{r:.2})}for(const x of [-41.2,-2.2,41.2])u.box(c,1.8,h-1,2,x,y+h/2,21.4,{r:.3});
  u.box(['fins',{pitch:150}],41,h-5,1,19.6,y+h/2,20.8,{r:.05});for(let i=0;i<10;i++)u.cyl(['powder',{color:'#6e787e'}],.16,h-5,1+i*4.2,y+h/2,22,{seg:4});for(let i=0;i<4;i++)u.cyl(['powder',{color:'#6e787e'}],.16,41,19.6,y+6+i*8.6,22.1,{axis:'x',seg:4});
  u.box(['fins',{axis:'z',pitch:150}],1,h-5,38,40.8,y+h/2,0,{r:.05});u.box(c,82,h-3,1.2,0,y+h/2,-21.6,{r:.3});u.box(c,1.2,h-3,40,-41,y+h/2,0,{r:.3});u.box(c,84,1.8,46,0,y+h,0,{r:.4});
  for(const x of [9,30]){u.cyl(['enamel',{color:'#0f1316'}],9.2,.5,x,y+h+1,0,{seg:36});u.add(form.propeller(8.4,1.8,4,{thick:.15}),'aluminum',x,y+h+1.5,0);u.cyl('steel',1.8,1.2,x,y+h+1.9,0,{seg:12});for(const r of [3.4,6.2,9.1])u.ring(['powder',{color:'#20262b'}],r,.13,x,y+h+2.9,0,{thin:4,seg:28});for(let i=0;i<4;i++)u.cyl(['powder',{color:'#20262b'}],.12,18.4,x,y+h+2.8,0,{rot:[PI/2,0,i*PI/4],seg:4})}
  u.tube(['paint',{color:'#d9b43a'}],[[-36,y+6,22],[-36,y+6,27],[-36,1.4,27],[-36,1.4,60],[-90,1.4,60]],.7,{bend:1.6});u.print(P.warn?P.warn():['paper',{color:'#f2c230'}],4.6,3.3,-12.4,y+h-12,22.3)}
 /* the skylight, and the cage that belongs over it */
 {const s=part('skylight',SKY[0],H,SKY[1]);s.box(['paint',{color:'#cfd3d0'}],50,7,50,0,3.5,0,{r:.4});s.box(['enamel',{color:'#8fb0bd',rough:.2}],45,.6,45,0,7.2,0,{r:.1});s.box('aluminum',50.6,1.4,50.6,0,7,0,{r:.3});
  const n=20,pos=[],idx=[];for(let j=0;j<=n;j++)for(let i=0;i<=n;i++){const u=i/n*2-1,v=j/n*2-1;pos.push(u*22.6,7.6+7*Math.pow((1-u*u)*(1-v*v),.42),v*22.6)}for(let j=0;j<n;j++)for(let i=0;i<n;i++){const a=j*(n+1)+i,b=a+n+1;idx.push(a,b,a+1,a+1,b,b+1)}const q=new T.BufferGeometry();q.setAttribute('position',new T.Float32BufferAttribute(pos,3));q.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(pos.length/3*2),2));q.setIndex(idx);q.computeVertexNormals();s.add(q,['gloss',{color:'#dfe9ea',rough:.16}]);
  const c=part('skyCage',SKY[0],H,SKY[1]);c.group.userData.keep=true;R.cage=c.group;const y=['paint',{color:'#f2b81f',rough:.4}];for(const a of [-28,28]){c.box(y,58,2,2,0,18,a,{r:.3});c.box(y,2,2,58,a,18,0,{r:.3});for(const b of [-28,28])c.box(y,2,18,2,a,9,b,{r:.3})}for(let i=-6;i<=6;i++){c.cyl(y,.42,56,i*4.2,18.4,0,{axis:'z',seg:8});c.cyl(y,.42,56,0,18,i*4.2,{axis:'x',seg:8})}for(const a of [-28,28])for(const b of [-28,28])c.box(y,7,.8,7,a,.4,b,{r:.2})}
 {const h=part('roofHatch',-84,H,-214);h.box('galv',38,12,38,0,6,0,{r:.4});h.box(['paint',{color:'#8e979b'}],42,3,42,0,13,0,{r:.8});h.box('steel',8,1.2,1.4,0,13.4,21.6,{r:.3})}
 {const f=part('exhaustFan',FAN[0],H,FAN[1]);f.box('galv',22,9,22,0,4.5,0,{r:.3});f.lathe('aluminum',[[0,26],[7,25,2],[13,18,2],[14,12,1],[12.6,11],[12.6,9.6],[0,9.6]],0,0,0,{seg:36})}
 /* the anchor */
 {const a=part('anchor',HOOK[0],H,HOOK[1]);a.box('galv',13,.8,13,0,.4,0,{r:.2});a.bolts('steel',[[-5,.8,-5],[5,.8,-5],[-5,.8,5],[5,.8,5]],.55);a.cyl(['paint',{color:'#d8261c'}],1.6,15,0,8,0,{seg:20});a.ring('steel',2.1,.5,0,17.4,0,{rot:[PI/2,0,0],thin:12,seg:30})}

 /* the lines along the street, and their pole */
 {const p=part('pole',WIRE[0],0,-330);p.cyl(['wood',{color:'#6d5440'}],5.4,262,0,131,0,{r2:4.2,seg:18});p.box(['wood',{color:'#6d5440'}],70,5,4.4,0,WIRE[1]-4,0,{r:.3});const q=p.at(0,0,470);q.cyl(['wood',{color:'#6d5440'}],5.4,262,0,131,0,{r2:4.2,seg:18});q.box(['wood',{color:'#6d5440'}],70,5,4.4,0,WIRE[1]-4,0,{r:.3});q.lathe(['paint',{color:'#8d979b'}],[[0,196],[9,195,1.5],[9,166,1.5],[0,165]],0,0,13,{seg:28});for(const z of [0,470])for(const x of [-30,0,30])p.lathe(['gloss',{color:'#5a3426'}],[[0,6.4],[1.6,6],[1.4,4.6],[3,4],[3,3],[1.5,2.6],[3,2],[3,1],[1,0],[0,0]],x,WIRE[1]-1.4,z,{seg:16});
  const l=part('powerLine',WIRE[0],0,0);for(const x of [-30,0,30]){const at=z=>{const u=(z+330)/470,s=u-Math.floor(u);return WIRE[1]+4.6-22*s*(1-s)};const pts=[];for(let z=-800;z<=610;z+=23.5)pts.push([x,at(z),z]);l.wire(['powder',{color:'#1a1d20'}],pts,.62,{steps:90})}}

 /* the ladder. It is built standing up at zero, its feet on the ground, and leaned by S.set. */
 {const L=k.at(0,0,0);L.group.userData.keep=true;R.ladder=L.group;const rail=['paint',{color:'#e2701c',rough:.45}],al='aluminum',J=L.part,rails=J('ladderRails');for(const s of [-1,1])rails.box(rail,1.3,166,3.2,s*8.6,86,0,{r:.25});rails.print(P.ladderLabel(),1.9,6,9.28,62,0,[0,PI/2,0]);
  const r=J('rung');for(let y=12;y<=156;y+=12)if(y!==48)r.cyl(al,.72,17,0,y,0,{axis:'x',seg:16});
  const b=J('rungBent');R.bent=b.at(0,48,0);R.good=b.at(0,48,0);R.bent.group.userData.keep=R.good.group.userData.keep=true;R.bent.tube(al,[[-8.4,0,0],[-4.6,-.5,.1],[-1,-3.6,.9],[1.4,-3.8,1],[4.8,-.6,.2],[8.4,0,0]],.72,{soft:true,steps:30,seg:14});R.bent.tube(['enamel',{color:'#2a2d30',rough:.8}],[[-1.5,-3.05,1.25],[.2,-3.2,1.45],[2,-3.1,1.3]],.3,{soft:true,steps:10,seg:8});R.good.cyl(al,.72,17,0,0,0,{axis:'x',seg:16});
  const f=J('ladderFeet');R.feet=[];for(const s of [-1,1]){const q=f.at(s*8.6,2.2,0);q.group.userData.keep=true;R.feet.push(q.group);q.box(al,2.6,3.4,2,0,.2,0,{r:.4});q.box(al,3,.6,5.4,0,-1.5,.3,{r:.2});q.box('rubber',3.2,.7,5.8,0,-1.95,.3,{r:.15});q.bolts('steel',[[s*1.3,.5,0,s>0?'x':'-x']],.4)}
  const y=L.at(0,0,2.6);y.group.userData.keep=true;R.fly=y.group;const yr=y.part('ladderRails');for(const s of [-1,1]){yr.box(rail,1.2,164,2.8,s*7,82,0,{r:.25});yr.box(['rubber'],1.5,1.6,3,s*7,163.6,0,{r:.4})}const rr=y.part('rung');for(let q=6;q<=156;q+=12)rr.cyl(al,.7,14,0,q,0,{axis:'x',seg:16});const lk=y.part('rungLock');for(const s of [-1,1])lk.box(['paint',{color:'#30373c'}],1.2,6,2.6,s*5.6,8.4,-1.4,{r:.4});
  L.wire(['cloth',{color:'#e9e4d2'}],[[2.4,152,1.2],[2.4,80,1.6],[2.2,20,1.5],[2.4,14,1.4]],.24);
  const t=J('dangerTag',0,43,2.4);t.group.userData.keep=true;R.tag=t.group;t.box(['paper',{color:'#f6f4ee'}],4.8,8.2,.08,0,-4.4,0,{r:.02,s:1});t.print(P.dangerTag(),4.8,8.2,0,-4.4,.08);t.wire('steel',[[0,-.8,.05],[-.6,.8,-.6],[0,1.6,-1.4],[.6,.8,-.6],[0,-.8,.05]],.06)}
 {const t=part('ladderTie');t.group.userData.keep=true;R.tie=t.group;for(const s of [-1,1])t.tube(['cloth',{color:'#2b67b8'}],[[s*7.6,H+7,2],[s*13,H+3,-8],[s*17,H+1.6,-24]],.5,{soft:true,steps:16,seg:8});for(const s of [-1,1]){t.box('galv',6,.6,6,s*17,H+.3,-25,{r:.2});t.ring('steel',1.2,.3,s*17,H+1.6,-24.6,{rot:[PI/2,0,0],thin:8,seg:20})}}
 {const c=part('crate',0,0,0);c.group.userData.keep=true;R.crate=c.group;const m=['plastic',{color:'#2c6db0',rough:.5}];for(const y of [.8,11.2])for(const z of [-9,9])c.box(m,26,1.6,1.4,0,y,z,{r:.3});for(const y of [.8,11.2])for(const x of [-12.3,12.3])c.box(m,1.4,1.6,19,x,y,0,{r:.3});for(const z of [-9,9])for(let i=0;i<9;i++)c.box(m,1.5,10,1,-12+i*3,6,z,{r:.2});for(const x of [-12.3,12.3])for(let i=0;i<6;i++)c.box(m,1,10,1.5,x,6,-7.5+i*3,{r:.2});for(let i=0;i<9;i++)c.box(m,1.5,1,18,-12+i*3,11.4,0,{r:.2})}

 /* the warning line: four posts, rope and flags. The front moves. */
 {const l=part('warnLine');l.group.userData.keep=true;R.line=l.group;const [a,b]=[-4,214],zb=-186,M=105,post=q=>{q.lathe(['rubber',{color:'#2a2e31'}],[[0,2.6],[7,2.2,.6],[9,.4,.3],[0,0]],0,0,0,{seg:28});q.cyl(hazard,.8,38.5,0,20.5,0,{seg:14});q.ball(hazard,1.1,0,40,0,{seg:14})};
  const front=l.at(0,H,0);front.group.userData.keep=true;R.front=front.group;const rope=['cloth',{color:'#e8a317'}],flag=(q,x,y,z,turn)=>q.plate(['cloth',{color:'#e5341f'}],[[-2.6,0],[2.6,0],[0,-7]],.1,x,y,z,{rot:[0,turn,0],bevel:0});
  for(const x of [a,M,b])post(front.at(x,0,0));for(const [u,v] of [[a,M],[M,b]]){const P=[];for(let i=0;i<=12;i++){const t=i/12;P.push([mix(u,v,t),37.6-1.9*4*t*(1-t),0])}front.wire(rope,P,.24);for(let i=1;i<7;i++){const t=i/7;flag(front,mix(u,v,t),37.4-1.9*4*t*(1-t),0,0)}}
  for(const x of [a,b])post(l.at(x,H,zb));{const P=[];for(let i=0;i<=16;i++){const t=i/16;P.push([mix(a,b,t),H+37.6-2.2*4*t*(1-t),zb])}l.wire(rope,P,.24);for(let i=1;i<12;i++){const t=i/12;flag(l,mix(a,b,t),H+37.4-2.2*4*t*(1-t),zb,0)}}
  R.sides=[a,b].map(x=>{const s=l.at(x,H,zb);s.group.userData.keep=true;const P=[];for(let i=0;i<=12;i++){const t=i/12;P.push([0,37.6-2*4*t*(1-t),t*100])}s.wire(rope,P,.24);const fl=[];for(let i=1;i<7;i++){const q=s.at(0,0,i/7*100);q.group.userData.keep=true;flag(q,0,37.4-2*4*(i/7)*(1-i/7),0,PI/2);fl.push(q.group)}return{g:s.group,fl}})}

 /* the bag, its rope, and the cones on the walk */
 {const b=part('toolBag');b.group.userData.keep=true;R.bag=b.group;const c=['cloth',{color:'#3b4247'}],o=['cloth',{color:'#e07a1f'}];b.box(c,17,9.5,9,0,4.9,0,{r:1.4,s:4});b.box(o,17.4,1.6,9.4,0,1.6,0,{r:.6});for(const s of [-1,1]){b.tube(o,[[-4.6,8,s*3.6],[-4,14,s*1.6],[4,14,s*1.6],[4.6,8,s*3.6]],.55,{bend:2.4,seg:10});b.box(c,5.4,5,1.4,s*4.4,4.6,4.9,{r:.5})}b.cyl(['plastic',{color:'#c8322a'}],.7,5,-3,11.4,1,{rot:[0,0,.2]});b.cyl(['plastic',{color:'#2f6db3'}],.7,5,1.4,11.6,-.6,{rot:[.15,0,-.1]});b.box('steel',1.3,6,.5,4.4,11.4,1,{r:.15,rot:[0,0,-.24]})}
 {const h=part('hoistRope');h.group.userData.keep=true;R.hoist=h.group;h.cyl(['cloth',{color:'#efe8cf'}],.32,1,0,.5,0,{seg:8,bevel:0})}
 {const c=part('cones');c.group.userData.keep=true;R.cones=c.group;for(const [x,z] of [[112,14],[112,74],[236,74],[236,14]]){const q=c.at(x,0,z);q.box(['rubber',{color:'#1d2022'}],14,1.2,14,0,.6,0,{r:.3});q.lathe(['plastic',{color:'#ee5a1b',rough:.5}],[[0,29],[1.4,28.6,.4],[5.2,1.2],[0,1.2]],0,0,0,{seg:26});q.lathe(['plastic',{color:'#f4f4f0',rough:.4}],[[2.05,24],[2.95,17.6]],.0,0,0,{seg:26});q.sleeve(['plastic',{color:'#f4f4f0',rough:.4}],2.9,5,.5,0,20,0,{seg:26})}
  for(const [p,q] of [[[112,14],[112,74]],[[112,74],[236,74]],[[236,74],[236,14]]])c.tube(hazard,[[p[0],26.6,p[1]],[(p[0]+q[0])/2,24.4,(p[1]+q[1])/2],[q[0],26.6,q[1]]],.75,{soft:true,steps:14,seg:6})}
 },{});
 const root=g.children[0],S=g.userData;S.refs=R;

 /* the worker, in a harness and a hard hat, on a rope. */
 const man=new T.Group();man.name='worker';man.userData.part='worker';man.userData.keep=true;{const p=G.person({color:'#d9e021',pants:'#39424b',sit:false,pose:'stand',cut:'short',fine:.7});man.add(p);
  const gear=Rig.gear(k=>{const s=['cloth',{color:'#1f5fae'}],D='steel',o=.35;for(const q of [-1,1]){k.tube(s,[[q*3.4,56.6,3.4],[q*3.9,58.2,0],[q*2.6,54.6,-4.4],[0,49,-4.9],[-q*4.2,41.6,-4.7]],.62,{soft:true,steps:28,seg:8});k.tube(s,[[q*3.4,56.6,3.4],[q*3.7,49,4.6],[q*4,41.4,4.9]],.62,{soft:true,steps:18,seg:8})}k.tube(s,[[-3.8,49.8,4.75],[3.8,49.8,4.75]],.6,{seg:8});
   k.tube(s,Array.from({length:21},(_,i)=>{const f=i/20*PI*2;return[Math.sin(f)*6.7,39.8,Math.cos(f)*5.2]}),.75,{soft:true,steps:40,seg:8});k.box(['plastic',{color:'#20262b'}],2.6,3,.7,0,49.4,-5.3,{r:.2});k.ring(D,1.2,.26,0,51.2,-5.9,{rot:[PI/2,0,0],thin:8,seg:22});
   k.lathe(['gloss',{color:'#f4f4ee'}],[[0,69.4],[2.4,69,1],[4.6,66,1.4],[4.9,63.4],[0,63.4]],0,0,-.2,{seg:36});k.cyl(['gloss',{color:'#f4f4ee'}],5.6,.4,0,63.4,.5,{seg:36,bevel:.15})});man.add(gear);man.userData.dring=V(0,51.2/12,-6.2/12)}
 g.add(man);
 /* the rope, and the ground it lets you reach */
 const tether=new T.Group();tether.name='tether';tether.userData.part='tether';tether.userData.keep=true;g.add(tether);let ropeMesh=null;const ropeMat=Rig.skin('cloth',{color:'#d8261c'});
 const ring=new T.Group();ring.name='reachRing';ring.userData.part='reachRing';ring.userData.keep=true;const face=new T.Mesh(new T.CircleGeometry(1,72).rotateX(-PI/2),new T.MeshBasicMaterial({color:'#2fb56b',transparent:true,opacity:.3,depthWrite:false})),rim=new T.Mesh(new T.TorusGeometry(1,.012,6,96).rotateX(PI/2),new T.MeshBasicMaterial({color:'#1c8f4d'}));ring.add(face,rim);ring.position.set(HOOK[0]/12,H/12+.03,HOOK[1]/12);g.add(ring);

 /* how far from the edge: red under 6 feet, yellow from there on */
 const zone=(name,out,inn,color)=>{const q=(d,r)=>{const p=[[X0+d,d],[X1-d,d],[X1-d,-BACK-d],[X0+d,-BACK-d]].map(([x,z])=>new T.Vector2(x/12,z/12));return r?p.reverse():p},s=new T.Shape(q(out));if(inn)s.holes.push(new T.Path(q(inn,true)));const m=new T.Mesh(new T.ShapeGeometry(s).rotateX(-PI/2),new T.MeshBasicMaterial({color,transparent:true,opacity:.72,depthWrite:false})),o=new T.Group();o.name=name;o.userData.part=name;o.userData.keep=true;o.position.y=H/12+.02;o.add(m);o.visible=false;g.add(o);return o},near=zone('zoneNear',5,72,'#c41508'),mid=zone('zoneMid',72,0,'#d99a00');
 const now=S.now={zones:0,x:-112,foot:3,crate:0,past:null,bad:0,tagged:0,ladder:1,tied:0,cage:0,line:null,rope:null,bag:[96,0,34],hoist:0,cones:0};
 /** The ladder: where it leans and how far it is pulled out. */
 const lean=()=>{const y0=now.crate*12.4,d=now.foot*12,up=H-y0,f=Math.atan2(d,up),run=Math.hypot(d,up);R.ladder.position.set(now.x,y0+.2+(1-now.ladder)*0,d+3.4);R.ladder.rotation.set(-f,0,0);R.fly.position.y=now.past===null?SHORT-164:Math.max(6,run+now.past*12/Math.cos(f)-164);for(const q of R.feet)q.rotation.x=f;return{f,run}};
 S.gap=()=>{R.ladder.updateWorldMatrix(true,true);const p=R.fly.localToWorld(V(0,164,0)),near=V((WIRE[0]+30)/12,0,p.z),u=((p.z*12+330)/470),s=u-Math.floor(u);near.y=(WIRE[1]+4.6-22*s*(1-s))/12;return p.distanceTo(near)};
 S.set=(v={})=>{Object.assign(now,v);lean();
  R.ladder.visible=now.ladder>.5;R.bent.group.visible=!!now.bad;R.good.group.visible=!now.bad;R.tag.visible=!!now.tagged;R.tie.visible=!!now.tied;R.tie.position.x=now.x;
  R.crate.visible=now.crate>.02||!!now.crateOut;R.crate.position.set(now.x+(now.crateOut||0),0,now.foot*12+3.4);
  R.cage.visible=now.cage>.01;R.cage.position.y=H+(1-now.cage)*70;
  R.line.visible=now.line!==null;if(now.line!==null){const z=-now.line*12,n=(z+186)/100;R.front.position.z=z;for(const s of R.sides){s.g.scale.z=n;for(const q of s.fl)q.scale.z=1/n}}
  R.bag.position.set(...now.bag);R.hoist.visible=!!now.hoist;if(now.hoist){const y=now.bag[1]+13.6;R.hoist.position.set(now.bag[0],y,now.bag[2]);R.hoist.scale.y=Math.max(1,H+30-y)}
  near.visible=mid.visible=!!now.zones;
  R.cones.visible=now.cones>.01;R.cones.scale.setScalar(Math.max(.01,now.cones));
  const on=now.rope!==null;man.visible=tether.visible=ring.visible=on;if(on){const L=now.rope,edge=12,z=Math.min(L,edge-.35),over=L>10.01,bad=over?'#d8372a':'#2fb56b';man.position.set(HOOK[0]/12-.0,H/12,HOOK[1]/12+z);ring.scale.set(L,1,L);face.material.color.set(bad);rim.material.color.set(over?'#a81f15':'#1c8f4d');
   const a=V(HOOK[0]/12,(H+17.4)/12,HOOK[1]/12),b=man.position.clone().add(man.userData.dring),slack=Math.max(0,L-z)*.5+.05,m=a.clone().lerp(b,.5);m.y=Math.max(H/12+.06,m.y-slack);const geo=form.tube([a,m,b],.035,{soft:true,steps:26,seg:8});if(ropeMesh){ropeMesh.geometry.dispose();ropeMesh.geometry=geo}else{ropeMesh=new T.Mesh(geo,ropeMat);ropeMesh.castShadow=true;tether.add(ropeMesh)}}
  return S};
 S.root=root;S.set();return g};

/* ---------- the street around it ---------- */
const canvas=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return[c,c.getContext('2d')]};
/** Dry hills on a clear morning. It covers half the way around and is mirrored for the rest. */
const hills=()=>{const W=2048,Hh=512,[c,g]=canvas(W,Hh),r=rng(41),Y=d=>Hh-(d+6)/40.1*Hh,ridge=(lo,hi,n,color,seed)=>{const q=rng(seed),a=Array.from({length:6},(_,i)=>[2+i*n,q()*6.28,1/(1+i*.9)]);g.fillStyle=color;g.beginPath();g.moveTo(0,Hh);for(let x=0;x<=W;x+=3){let v=0,s=0;for(const [f,p,k] of a){v+=k*Math.abs(Math.sin(x/W*PI*f+p));s+=k}g.lineTo(x,Y(lo+(hi-lo)*v/s))}g.lineTo(W,Hh);g.fill()};
 ridge(1.4,8.6,1.7,'#a7b3c0',5);ridge(.9,6,2.3,'#93998f',9);ridge(.6,3.6,3.1,'#8c8468',14);
 for(let i=0;i<150;i++){const x=r()*W,h=.5+r()*1.7,w=14+r()*46;g.fillStyle=['#b9b1a3','#a39a8c','#c8c0b2','#8f8b84'][r()*4|0];g.fillRect(x,Y(h),w,Hh)}for(let i=0;i<220;i++){const x=r()*W,s=5+r()*12;g.fillStyle=['#55694a','#64764f','#4c5f45'][r()*3|0];g.beginPath();g.arc(x,Y(.25+r()*.5),s,0,7);g.fill()}
 {const h=g.createLinearGradient(0,Y(2.4),0,Y(-.3));h.addColorStop(0,'rgba(176,184,186,0)');h.addColorStop(1,'rgba(168,170,166,1)');g.fillStyle=h;g.fillRect(0,Y(2.4),W,Hh);g.fillStyle='#a8aaa6';g.fillRect(0,Y(-.3),W,Hh)}
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=T.MirroredRepeatWrapping;t.anisotropy=8;t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;return t};
Rig.places.street=(rig,o)=>{
 const L=lampSet(),root=new T.Group(),Pl={L,pieces:[],group:root,night:.5,look:{...Rig.LOOKS.desert,sky:'#4a86c0',haze:'#b9cbd6',under:'#8f8f8a',skyline:hills()}};root.scale.setScalar(1/12);const F=n=>n/12;
 L.uHub.value.set(F(100),F(230),F(-100));L.uPool.value.set(24,90,.7);L.uDeep.value.set(70,420);L.uHaze.value.set('#a8aaa6');
 const piece=(name,box,...m)=>{const q=new T.Group();q.name=name;for(const x of m)q.add(x);root.add(q);Pl.pieces.push({name,g:q,box,k:0,want:0});return q},mat=()=>pileMat(L),S=pile(11),r=S.r,con={is:'concrete',bev:.3};
 /* the walk in front of the shop, the curb and the street */
 for(let x=-600;x<900;x+=60)S.box(x+.4,x+59.6,-6,0,-40,104,'#a9aaa5',{...con,vary:.05});S.box(-3000,3000,-7,-1,104,112,'#9a9b97',con);S.box(-3000,-600,-6,0,-40,104,'#a9aaa5',con);S.box(900,3000,-6,0,-40,104,'#a9aaa5',con);
 S.box(-4000,4000,-14,-7,112,560,'#5b5e60',{is:'concrete',mottle:.5,bev:0});for(let x=-2000;x<2000;x+=160)S.box(x,x+70,-7,-6.8,330,336,'#d8b13c',{is:'paint',bev:0});S.box(-3000,3000,-7,-1,560,700,'#a4a5a0',con);S.box(-5000,5000,-15,-7.4,-5000,-30,'#a08f73',{is:'soil',bev:0});S.box(-5000,5000,-15,-7.2,700,5000,'#a08f73',{is:'soil',bev:0});
 piece('ground',null,S.mesh(mat));
 /* the neighbors: plain, low, and far enough not to take over */
 const B=pile(17);const shop=(x0,x1,z0,z1,h,c)=>{B.box(x0,x1,-6,h,z0,z1,c,{is:'paint',bev:.5});B.box(x0-3,x1+3,h,h+5,z0-3,z1+3,'#d5d3cb',{is:'coat',bev:.4});for(let x=x0+24;x<x1-60;x+=88)for(const [z,s] of [[z1,1],[z0,-1]])B.box(x,x+56,40,96,z-.6,z+s*1,'#26333c',{is:'plastic',rough:.2,bev:.1})};
 shop(-1100,-330,-420,-30,150,'#b9a48b');shop(520,1200,-420,-30,176,'#9d8a80');shop(-900,-160,1700,2080,190,'#a9977f');shop(-60,640,1700,2080,150,'#8f9a9b');shop(760,1500,1700,2080,210,'#b49b7d');shop(-700,-100,-1300,-900,170,'#a99d8c');shop(20,760,-1240,-900,140,'#c0ac92');
 piece('neighbors',null,B.mesh(mat));
 const Q=pile(23);for(const [x,z,h] of [[-560,-40,170],[640,86,150],[980,86,160],[-250,-620,210],[420,-560,200]]){Q.rod(x,h*.3,z,3.4,h*.6,'y','#6b5642',{is:'wood',seg:9,r2:2.4});for(let i=0;i<9;i++){const a=r()*6.28,q=r()*30,s=26+r()*20;Q.add(new T.IcosahedronGeometry(s,2),['#56713f','#617c47','#4b6538'][i%3],{is:'fluff',bump:.6,vary:.1},x+Math.cos(a)*q,h*.72+(r()-.4)*46,z+Math.sin(a)*q)}}
 piece('trees',null,Q.mesh(mat));
 return Pl};
})();
