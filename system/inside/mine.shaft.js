/* Inside the gold mine, part 4: the shaft, the cage that rides in it, and the station at the bottom.
   500 ft of shaft are drawn. The rock, the steel and the pipes are one 40 ft length, and four copies of it keep moving along with the cage.
   A lit station slides past for every 500 ft of real depth, because the counter covers the real depth of the design. */
(function(){
'use strict';
const T=typeof THREE==='undefined'?null:THREE,Rig=window.Rig,In=window.Inside,W=window.InsideWorlds&&window.InsideWorlds.mine;if(!T||!In||!In.parts||!W)return;
const M=In.mine||(In.mine={zones:{}}),P=In.parts,write=In.write,PI=Math.PI,F=Rig.form,clamp=(v,a,b)=>v<a?a:v>b?b:v,mix=(a,b,t)=>a+(b-a)*t,ease=t=>t*t*(3-2*t),n0=v=>Math.round(v).toLocaleString('en-US');
const {SX,SZ,SR,LY,EDGE,GATE}=W,SEG=40,NSEG=13;
const STEEL=['paint',{color:'#666a68',rough:.6,coat:undefined,dirt:[.6,.25,.25,1.2]}],RUST=['castIron',{color:'#5d4a3c',metal:.35,rough:.78}],YEL=['paint',{color:'#d9a520',rough:.5,coat:undefined,dirt:[.5,.3,.25,1.4]}],DARK=['castIron',{color:'#33322f'}],CONC=['concrete',{color:'#7d7b74',dirt:[0,0,.45,.8]}];
/** A lamp for a wet place: a cast guard, a bright lens. dir points where it shines. */
const BULB=['plastic',{color:'#fff',rough:.5,glow:'#fff1d6',emissiveIntensity:7}],WHITE=['plastic',{color:'#fff',rough:.5,glow:'#eaf3ff',emissiveIntensity:6}];
function flood(z,x,y,q,o={}){const k=z.k.at(x,y,q,o.rot);k.box(STEEL,1.5,.34,.95,0,.1,0,{r:.06});const l=k.box(o.warm?BULB:WHITE,1.26,.07,.7,0,-.1,0,{r:.03});l.castShadow=false;for(const s of [-1,1])k.box('galv',.05,.5,.1,s*.8,.24,0,{r:.01});return o.lamp===false?null:z.lamp(x,y-.5,q,{power:o.power||120,far:o.far||44,color:o.warm?'#ffe6bf':'#eef4ff',dim:o.dim})}
Object.assign(M,{flood,STEEL,RUST,YEL,DARK,CONC,BULB,WHITE});

/* ---------- one length of shaft wall ---------- */
let ring=null;
function wall(){
 if(ring)return ring;const na=80,ny=52,r=(a,y)=>{const x=Math.cos(a)*10,z=Math.sin(a)*10,f=v=>10+1.35*M.facet(x/4.6+2,v/3,z/4.6)+.5*M.facet(x/1.9,v/1.3+5,z/1.9)-.5,w=ease(clamp((y+SEG)/7,0,1));return f(y)*w+f(y+SEG)*(1-w)},pos=[],nor=[],rk=[],idx=[],pt=(a,y)=>{const q=r(a,y);return new T.Vector3(Math.cos(a)*q,y,Math.sin(a)*q)},u=new T.Vector3(),v=new T.Vector3();
 for(let j=0;j<=ny;j++)for(let i=0;i<=na;i++){const a=i/na*2*PI,y=-j/ny*SEG,p=pt(a,y);u.subVectors(pt(a+.02,y),pt(a-.02,y));v.subVectors(pt(a,y+.2),pt(a,y-.2));u.cross(v).normalize();if(u.x*Math.cos(a)+u.z*Math.sin(a)>0)u.negate();pos.push(p.x,p.y,p.z);nor.push(u.x,u.y,u.z);const d=Math.hypot(p.x,p.z);rk.push(0,clamp(1.55-(d-9.6)*.62,.3,1),M.cloud(Math.cos(a)*2+4,y/60+2,Math.sin(a)*2)>.6?.9:.3)}
 for(let j=0;j<ny;j++)for(let i=0;i<na;i++){const a=j*(na+1)+i,b=a+1,c=a+na+1,d=c+1;idx.push(c,d,b,c,b,a)}
 return ring=M.shape({pos,nor,rk,idx})}
/** What hangs in the shaft, for one length. Origin on the shaft's center line, at the top. */
function steel(k){
 k.sleeve(CONC,10.9,1.5,1.7,0,-.6,0,{seg:44});
 const beam=(l,x,y,z,ry)=>{const b=k.at(x,y,z,[0,ry,0]);b.box(RUST,l,.07,.5,0,.28,0,{r:.01});b.box(RUST,l,.07,.5,0,-.28,0,{r:.01});b.box(RUST,l,.52,.06,0,0,0,{r:.01})};
 for(let i=0;i<4;i++){const y=-5-i*10;beam(18.4,0,y,4.2,0);for(const s of [-1,1])beam(12.6,s*5.05,y,-2.1,PI/2);for(const s of [-1,1])k.box(DARK,.5,.5,.16,s*4.72,y,0,{r:.03})}
 for(const s of [-1,1]){k.box(['steel',{color:'#8f9294',rough:.42}],.34,SEG,.5,s*4.5,-SEG/2,0,{r:.03});k.box(['steel',{color:'#8f9294',rough:.42}],.3,SEG,.4,s*3.4,-SEG/2,4.7,{r:.03})}
 const run=(m,r,a,R,n)=>{const x=Math.cos(a)*R,z=Math.sin(a)*R;k.cyl(m,r,SEG,x,-SEG/2,z,{seg:14});for(let i=0;i<n;i++){const y=-(i+.5)*SEG/n;k.cyl(m,r+.16,.16,x,y+.1,z,{seg:16,bevel:.02});k.cyl(m,r+.16,.16,x,y-.1,z,{seg:16,bevel:.02});k.box(DARK,.16,.2,1.5,x+Math.cos(a)*.7,y-3,z+Math.sin(a)*.7,{r:.02,rot:[0,-a+PI/2,0]})}};
 run(['paint',{color:'#b9962c',rough:.55,coat:undefined,dirt:[.5,.3,.3,1.2]}],.34,-2.26,8.5,2);run(['paint',{color:'#3f6f8f',rough:.55,coat:undefined,dirt:[.5,.3,.3,1.2]}],.26,-2.46,8.7,2);run('galv',.2,-.72,8.8,2);
 for(let i=0;i<4;i++)k.cyl(['rubber',{color:i?'#1a1c1e':'#a85a1c'}],.085,SEG,Math.cos(-.9+i*.035)*8.9,-SEG/2,Math.sin(-.9+i*.035)*8.9,{seg:8});
 for(let i=0;i<3;i++)k.box('galv',.1,.12,1.5,Math.cos(-.86)*9.1,-7-i*13,Math.sin(-.86)*9.1,{r:.01,rot:[0,.86+PI/2,0]})}

/* ---------- the cage ---------- */
const amber='#ffb347',cell=(g,x,w,h,name,val,c)=>{write(g,name,x+w*.06,h*.24,h*.2,'#c98f3c',{max:w*.88});write(g,val,x+w*.06,h*.64,h*.5,c||amber,{max:w*.88,weight:800})};
/** The board over the gate. It reads the real depth, and the air and rock at that depth. */
function board(N){return(g,w,h)=>{g.fillStyle='#0b0a08';g.fillRect(0,0,w,h);const y=N.walk?N.walk.place.lift.cage.y:0,ft=W.deep(N.d,y),a=W.shaftAir(N.d,N.o,ft),q=w/3.4;cell(g,0,q*1.2,h,'DEPTH',n0(ft)+' ft');cell(g,q*1.2,q*1.1,h,'AIR',Math.round(a.db)+'°F',a.db>=95?'#ff7a45':amber);cell(g,q*2.3,q*1.1,h,'ROCK',Math.round(a.rock)+'°F',a.rock>=95?'#ff7a45':amber);g.strokeStyle='#5a4520';g.lineWidth=h*.03;for(const x of [q*1.2,q*2.3]){g.beginPath();g.moveTo(x,h*.12);g.lineTo(x,h*.88);g.stroke()}}}
function cage(z){
 const g=new T.Group(),k=Rig.kit(g),N=z.N;g.userData.keep=true;g.position.set(SX,0,31);z.g.add(g);
 const plate=['steel',{color:'#8b8f90',rough:.5,metal:.8,dirt:[.3,.4,.3,1.6]}],post=STEEL;
 k.box(plate,8,.16,6.2,0,-.08,0,{r:.02});for(let i=0;i<13;i++)k.box(plate,7.8,.03,.05,0,.012,-2.9+i*.48,{r:.005});for(const s of [-1,1])k.box(post,8.1,.5,.24,0,-.4,s*2.9,{r:.03});
 for(const a of [-1,1])for(const b of [-1,1])k.box(post,.3,8.7,.3,a*3.9,4.2,b*2.95,{r:.03});
 // Sides and back: plate below, open mesh above, a yellow rail at hand height.
 for(const s of [-1,1]){k.box(plate,.08,3.3,5.6,s*3.95,1.75,0,{r:.01});for(let i=0;i<5;i++)k.box(post,.14,3.3,.12,s*3.88,1.75,-2.2+i*1.1,{r:.02});k.box(post,.2,.2,5.8,s*3.9,3.5,0,{r:.03});k.box(post,.16,.16,5.8,s*3.9,5.8,0,{r:.03});P.chain(k,5.7,4.6,s*3.92,5.85,0,[0,PI/2,0]);k.tube(YEL,[[s*3.62,3.9,-2.6],[s*3.62,3.9,2.4]],.075);for(const q of [-2.5,0,2.3])k.box(YEL,.3,.1,.1,s*3.76,3.9,q,{r:.02})}
 k.box(plate,7.6,3.3,.08,0,1.75,3,{r:.01});k.box(post,7.8,.2,.2,0,3.5,2.95,{r:.03});P.chain(k,7.6,4.6,0,5.85,2.97);k.tube(YEL,[[-3.5,3.9,2.7],[3.5,3.9,2.7]],.075);
 // Front: a narrow panel each side, the opening, and the board on the beam over it.
 for(const s of [-1,1]){k.box(plate,1.1,3.3,.08,s*3.3,1.75,-3,{r:.01});P.chain(k,1.1,4.4,s*3.3,5.75,-2.98);k.box(post,.2,7.9,.24,s*2.78,3.95,-2.98,{r:.03})}
 k.box(post,8,.36,.3,0,7.92,-2.95,{r:.03});k.box(['enamel',{color:'#15161a'}],4.9,.98,.22,0,7.16,-2.72,{r:.05});z.sign(4.66,.78,0,7.16,-2.6,board(N),{to:k,mat:'glow',live:true,px:110});
 // Roof with a hatch, the rope and the arms that bite the guides if the rope lets go.
 for(let i=0;i<5;i++)k.box(post,8,.2,.16,0,8.55,-2.9+i*1.45,{r:.02});k.box(plate,8.1,.07,3,0,8.7,1.55,{r:.01});P.chain(k,8,3,0,8.62,-1.5,[PI/2,0,0]);k.box(post,.4,.6,6.2,0,9,0,{r:.05});k.cyl(DARK,.3,1.6,0,10,0,{bevel:.05});k.cyl(['steel',{color:'#6f7376',rough:.5}],.075,170,0,95,0,{seg:8});
 for(const s of [-1,1])for(const y of [.4,8.2]){k.box(DARK,.5,.7,.9,s*4.2,y,0,{r:.05})}
 // The lamp, the bell and the rules.
 k.box(DARK,1.3,.2,.5,0,8.36,1.9,{r:.06});const len=k.box(BULB,1.05,.09,.34,0,8.22,1.9,{r:.03});len.castShadow=false;
 const bell=k.at(3.72,4.7,-1),bx=new T.Group();bell.group.add(bx);const b=Rig.kit(bx);b.box(YEL,.26,.95,.7,0,0,0,{r:.05});b.cyl(['gloss',{color:'#c92a1f'}],.12,.1,-.17,.14,0,{axis:'x'});b.cyl('chrome',.17,.05,-.14,.14,0,{axis:'x'});b.box('plastic',.02,.3,.5,-.14,-.24,0,{r:.01});k.wire('rubber',[[3.8,5.1,-1],[3.85,6.2,-1.05],[3.88,8.3,-1]],.04);z.hot('down',bx);z.hot('up',bx);
 P.label(z,.86,.62,-3.84,5.1,-.3,[0,PI/2,0],'caution',['KEEP HANDS','INSIDE'],{to:k,px:150});
 // The gate slides up out of the way at a landing.
 const gate=new T.Group();gate.userData.keep=true;gate.position.set(0,0,-3.12);g.add(gate);const q=Rig.kit(gate);for(const y of [.35,3.4,6.3])q.box(YEL,5.5,.16,.1,0,y,0,{r:.02});for(const x of [-2.7,2.7])q.box(YEL,.16,6.1,.1,x,3.3,0,{r:.02});for(let i=1;i<12;i++)q.cyl('galv',.035,5.9,-2.7+i*.45,3.3,0,{seg:6});
 for(const s of [-1,1]){k.box(DARK,1.1,.3,.5,s*2.6,8.5,-3.4,{r:.05,rot:[.5,0,0]});const f=k.box(BULB,.9,.08,.36,s*2.6,8.36,-3.5,{r:.03,rot:[.5,0,0]});f.castShadow=false}
 const lamp=z.lamp(SX,8,32.4,{power:26,color:'#ffe2b4',far:15}),front=z.lamp(SX,8,26.6,{power:110,color:'#ffdcae',far:26});let up=1;
 return{g,move(y,dt,going){g.position.y=y;lamp.y=y+7.6;front.y=y+8.3;const to=going?0:1;up=dt?clamp(up+(to-up>0?1:-1)*dt*1.1*(Math.abs(to-up)>.01?1:0),0,1):to;gate.position.y=ease(up)*5.7}}}

/* ---------- the shaft ---------- */
M.zones.shaft={paper:512,key:d=>String(d.depth),make(z,d,o){
 const N=z.N,gap=250000/d.depth;
 // Four lengths that follow the cage: rock with one turn each, so no two look the same, and the steel, which never turns.
 const rock=new T.InstancedMesh(wall(),M.stuff('shaft'),4);rock.castShadow=false;rock.receiveShadow=true;z.g.add(rock);const set=P.copies(z,[[0,0,0],[0,0,0],[0,0,0],[0,0,0]],steel),m=new T.Matrix4(),r=new T.Matrix4(),own=set.map(q=>{const b=new T.Matrix4();q.getMatrixAt(0,b);return b});let was=-9;
 const lay=i=>{for(let j=0;j<4;j++){const s=i-1+j,on=s>=0&&s<NSEG;m.makeTranslation(SX,on?-s*SEG:-9000,SZ);set.forEach((q,n)=>q.setMatrixAt(j,r.multiplyMatrices(m,own[n])));rock.setMatrixAt(j,m.multiply(r.makeRotationY(on?Math.floor(M.RND[s*7+3]*8)*PI/4*(s%2?1:-1):0)))}for(const q of [rock,...set]){q.instanceMatrix.needsUpdate=true;q.computeBoundingSphere()}};
 // The stations on the way down: a lit hole in the wall, a gate, and its depth on a board.
 const ys=[];for(let i=1;i*500<d.depth-1;i++)ys.push([-i*gap,i*500]);
 if(ys.length)P.copies(z,ys.map(q=>[SX,q[0],0]),k=>{const c=['concrete',{color:'#8b877d',dirt:[0,0,.6,.7]}];k.box(c,14,.4,14,0,-.2,15.6,{r:.05});for(const s of [-1,1])k.box(c,.8,11.6,14,s*5.9,5.6,15.6,{r:.1});k.box(c,14,.8,14,0,11.2,15.6,{r:.1});k.box(['rock',{color:'#4a4540'}],13,12,.6,0,5.6,8.8,{r:.1});for(const s of [-1,1])k.box(STEEL,.4,10.6,.4,s*5.1,5.3,21.9,{r:.03});k.box(STEEL,10.6,.4,.4,0,10.5,21.9,{r:.03});
  for(const y of [.6,3.7,7])k.box(YEL,5.6,.18,.12,0,y,21.7,{r:.02});for(let i=0;i<9;i++)k.cyl('galv',.04,6.6,-2.6+i*.65,3.7,21.7,{seg:6});for(const s of [-1,1]){k.box(YEL,.2,7.2,.2,s*2.8,3.6,21.7,{r:.02});P.chain(k,2.1,7,s*3.95,3.6,21.7)}k.box(STEEL,3,.3,1,0,10.3,17,{r:.05});const l=k.box(BULB,2.7,.08,.7,0,10.12,17,{r:.03});l.castShadow=false;k.box(STEEL,3.6,1.1,.12,0,8.9,21.8,{r:.03})},{shadow:false});
 for(const [y,ft] of ys)z.sign(3.4,.92,SX,y+8.9,21.9,(g,w,h)=>{g.fillStyle='#e9e7dd';g.fillRect(0,0,w,h);write(g,n0(ft)+' LEVEL',w/2,h*.55,h*.62,'#1b2024',{at:.5,max:w*.92,weight:850})},{px:40,rot:[0,0,0]});
 // A depth board on the wall every 100 ft of real depth, right where riders look through the gate.
 const boards=[],each=gap/5;for(let i=1;i*100<d.depth-20;i++)if(i%5)boards.push([-i*each,i*100]);
 if(boards.length){const x=SX-2.2,q=22.4;z.k.many(STEEL,F.box(.12,.12,2.6,.01),boards.flatMap(b=>[[x-.8,b[0]+.3,q-1.35],[x+.8,b[0]+.3,q-1.35]]));z.k.many(['paint',{color:'#e8e4d2',rough:.6,coat:undefined,dirt:[.5,.3,.3,1.2]}],F.box(2.3,1.02,.07,.01),boards.map(b=>[x,b[0],q-.05]));
  for(const [y,ft] of boards)z.sign(2.16,.9,x,y,q+.002,(g,w,h)=>{g.fillStyle='#e8e4d2';g.fillRect(0,0,w,h);g.fillStyle='#d9a520';g.fillRect(0,0,w,h*.13);g.fillRect(0,h*.87,w,h*.13);write(g,n0(ft),w/2,h*.53,h*.66,'#17191b',{at:.5,max:w*.9,weight:850})},{px:44})}
 const pass=ys.length?z.lamp(SX,ys[0][0]+9,18.5,{power:150,color:'#ffe6bf',far:30}):null;
 const c=cage(z);let t=0,seen='';
 z.tick(dt=>{if(!N.walk)return;const l=N.walk.place.lift.cage,e=N.walk.eye.y;c.move(l.y,dt,l.to!==null);
  // The plain picture cannot cut the opening for a station out of the rock, so there the rock is left out while the cage stands still.
  const yard=!!(N.room&&N.room.out);rock.visible=!yard&&(!In.gl||In.gl.level!==-1||l.to!==null);for(const q of set)q.visible=!yard;   // from the yard nobody can see down the hole
  const i=clamp(Math.floor(-e/SEG),0,NSEG-1);if(i!==was)lay(was=i);
  if(pass){let b=ys[0];for(const q of ys)if(Math.abs(q[0]+5-e)<Math.abs(b[0]+5-e))b=q;pass.y=b[0]+9}
  t-=dt;const now=String(Math.round(W.deep(d,l.y)/5));if(now!==seen&&(t<=0||l.to===null)){seen=now;t=.09;z.paper.paint(true)}});lay(0)}};

/* ---------- the station ---------- */
M.zones.station={paper:1024,key:(d,o,st)=>[d.depth,d.cool>0,d.vod].join(),make(z,d,o){
 const k=z.k,y=LY,face=EDGE-.02,air=W.shaftAir(d,o,d.depth);
 P.floor(z,'slab',SX-15,SX+15,3.4,EDGE+.1,y+.02);
 // The wall between the station and the hole: concrete, a steel frame, and mesh you can look through.
 for(const s of [-1,1]){k.box(CONC,4.6,17.5,1.8,SX+s*12.1,y+8.4,EDGE+.9,{r:.12});k.box(STEEL,.6,12,.6,SX+s*4.9,y+6,EDGE+.4,{r:.04});k.box(STEEL,.4,12,.4,SX+s*9.6,y+6,EDGE+.4,{r:.04});P.chain(k,4.5,7.6,SX+s*7.25,y+3.9,EDGE+.3);for(const h of [.25,3.8,7.7])k.box(STEEL,4.6,.2,.2,SX+s*7.25,y+h,EDGE+.3,{r:.02})}
 k.box(CONC,29,6.2,1.8,SX,y+15,EDGE+.9,{r:.12});k.box(STEEL,20,.8,.7,SX,y+11.8,EDGE+.35,{r:.04});for(let i=0;i<8;i++)k.box(['paint',{color:i%2?'#1c1d1f':'#e0ad1e',rough:.6,coat:undefined}],1.35,.5,.06,SX-4.75+i*1.357,y+11.35,EDGE-.04,{r:.01});
 // The plate between the edge and the cage.
 k.box(['steel',{color:'#7f8486',rough:.55,metal:.7}],8.2,.2,6.6,SX,y-.08,EDGE+3.2,{r:.02});for(const s of [-1,1]){for(const h of [1.8,3.6])k.tube(YEL,[[SX+s*4.1,y+h,EDGE],[SX+s*4.1,y+h,GATE]],.07);for(const q of [EDGE+.6,EDGE+3,GATE-.3])k.cyl(YEL,.07,3.6,SX+s*4.1,y+1.8,q)}
 z.sign(9.4,1.6,SX,y+13.6,face-.02,(g,w,h)=>{g.fillStyle='#dfdccf';g.fillRect(0,0,w,h);g.fillStyle='#1d3d5c';g.fillRect(0,h*.86,w,h*.14);write(g,n0(d.depth)+' LEVEL',w/2,h*.45,h*.66,'#1b2430',{at:.5,weight:850})},{rot:[0,PI,0],px:70});
 // Two dial thermometers on the pier: here, and what it was at the top.
 const tx=SX-11.8,q=z.k.at(tx,y+5.2,face-.06,[0,PI,0]);q.box(['aluminum',{color:'#d8d6cc'}],2.7,2.5,.08,0,0,.02,{r:.03});const top=W.shaftAir(d,o,0);
 for(const [i,v,n] of [[-1,top.db,'TOP'],[1,air.db,'HERE']])z.sign(1.14,1.14,i*.64,-.12,.075,(g,w,h)=>{g.fillStyle='#fbfaf4';g.beginPath();g.arc(w/2,h/2,w/2-1,0,7);g.fill();g.strokeStyle='#20262b';g.lineWidth=w*.012;for(let j=0;j<=20;j++){const a=(-225+j*13.5)*PI/180;g.beginPath();g.moveTo(w/2+Math.cos(a)*w*(j%5?.4:.35),h/2+Math.sin(a)*w*(j%5?.4:.35));g.lineTo(w/2+Math.cos(a)*w*.45,h/2+Math.sin(a)*w*.45);g.stroke()}const a=(-225+clamp((v-20)/120,0,1)*270)*PI/180;g.strokeStyle='#c22d20';g.lineWidth=w*.035;g.beginPath();g.moveTo(w/2,h/2);g.lineTo(w/2+Math.cos(a)*w*.36,h/2+Math.sin(a)*w*.36);g.stroke();write(g,Math.round(v)+'°F',w/2,h*.76,h*.17,'#14181b',{at:.5})},{to:q,px:150}),z.sign(1.1,.3,i*.64,.78,.075,(g,w,h)=>{g.fillStyle='#d8d6cc';g.fillRect(0,0,w,h);write(g,n,w/2,h*.55,h*.8,'#22303a',{at:.5})},{to:q,px:110});z.sign(2.4,.3,0,-1,.075,(g,w,h)=>{g.fillStyle='#d8d6cc';g.fillRect(0,0,w,h);write(g,'INTAKE AIR',w/2,h*.55,h*.74,'#22303a',{at:.5})},{to:q,px:110});z.hot('squeeze',q.group);
 // The phone.
 const p=z.k.at(SX+11.6,y+4.8,face-.05,[0,PI,0]);p.box(['paint',{color:'#c8551e',rough:.5}],1.1,1.5,.5,0,0,.25,{r:.08});p.box('plastic',.34,1.02,.24,-.24,.06,.6,{r:.1});for(let i=0;i<12;i++)p.box('chrome',.13,.09,.05,.14+(i%3)*.17,.24-Math.floor(i/3)*.16,.51,{r:.02});p.wire('rubber',[[-.24,-.5,.6],[-.2,-1,.66],[.1,-1.1,.5],[.2,-.7,.4]],.035);z.sign(1.5,.4,0,1.06,.06,(g,w,h)=>{g.fillStyle='#fff';g.fillRect(0,0,w,h);write(g,'MINE PHONE',w/2,h*.55,h*.62,'#b5391b',{at:.5,max:w*.92})},{to:p,px:150});z.hot('phone',p.group);
 // Lamps on the back, and a row of small ones round the wall.
 for(const [a,b] of [[-6,6],[6.4,-1.5]])flood(z,SX+a,y+15.4,b+4,{lamp:false});flood(z,SX,y+11.2,EDGE-1.4,{lamp:false,warm:true});M.hang(z,'station');
 // Work gear along the walls.
 const drum=(x,c,q2)=>{k.lathe(['paint',{color:c,rough:.5,dirt:[.4,.3,.3,1.5]}],[[0,2.9],[.95,2.9,.05],[.95,2],[1,1.95],[.95,1.9],[.95,1.05],[1,1],[.95,.95],[.95,0,.05],[0,0]],x,y+.04,q2)};drum(SX+11.3,'#2c5a86',2);drum(SX+11.5,'#2c5a86',4.3);drum(SX+9.6,'#8f2d21',2.6);
 const pal=k.at(SX-9.6,y+.02,-1.6,[0,.22,0]);for(let i=0;i<5;i++)pal.box(['wood',{color:'#7b6446'}],4.6,.1,.62,0,.5,-1.6+i*.8,{r:.02});for(const s of [-1,0,1])pal.box(['wood',{color:'#6d583d'}],.34,.42,4,s*2.1,.22,0,{r:.02});for(let i=0;i<14;i++)pal.cyl(RUST,.06,8,-.7+(i%7)*.22,.62+Math.floor(i/7)*.14,0,{axis:'z',seg:6});
 for(let i=0;i<4;i++)pal.box('galv',1.4,.05,1.4,1.4,.62+i*.07,-.6+i*.06,{r:.01});
 P.extinguisher(z,SX+12.3,y+1.6,-1.9,[0,-PI/2,0],'Dry chemical');
 z.k.box(['paint',{color:'#2d7a45',rough:.5}],.5,2.2,3.4,SX+12.1,y+2.7,19.3,{r:.08});z.sign(3,1.1,SX+11.83,y+3.1,19.3,(g,w,h)=>{g.fillStyle='#2d7a45';g.fillRect(0,0,w,h);write(g,'STRETCHER',w/2,h*.36,h*.36,'#fff',{at:.5,max:w*.9});write(g,'FIRST AID',w/2,h*.74,h*.26,'#dff3e4',{at:.5,max:w*.9})},{rot:[0,-PI/2,0],px:80});
 // The old drift: no air in there, so nobody goes in.
 k.box(YEL,.2,.2,13,W.SX-16.9,y+3.4,10,{r:.03});for(const q2 of [4.6,10,15.4])k.cyl(YEL,.13,4.2,SX-16.9,y+2.1,q2);P.chain(k,13,4,SX-16.9,y+2.1,10,[0,PI/2,0]);P.label(z,3.6,2.2,SX-16.7,y+4.6,10,[0,PI/2,0],'danger',['NO AIR PAST HERE','KEEP OUT'],{px:110});
 // The arrow everybody looks for.
 P.sign(z,3.4,.95,SX+12.55,y+6.6,1.2,[0,-PI/2,0],'SECOND WAY OUT','Follow the air. Ladders at the raise.',{color:'#1d5b36',edge:'#a9f0bd',ink2:'#d9f2e0',px:90})}};

/** The gates at the two landings. Everything else gets the shared door. */
const plain=P.door;
P.door=d=>{
 if(d.skin!=='shaft'&&d.skin!=='refuge')return plain(d);const g=new T.Group(),k=Rig.kit(g),w=d.w,h=d.h,leaf=new T.Group(),c=Rig.kit(leaf);g.name='door '+d.id;leaf.userData.keep=true;g.add(leaf);
 if(d.skin==='shaft'){for(const s of [-1,1])k.box(STEEL,.34,h+.8,.34,s*(w/2+.12),(h+.8)/2,0,{r:.03});k.box(STEEL,w+.6,.4,.4,0,h+.7,0,{r:.03});for(const y of [.3,h*.5,h-.1])c.box(YEL,w,.2,.12,0,y,0,{r:.02});for(const x of [-w/2+.1,0,w/2-.1])c.box(YEL,.2,h-.2,.12,x,h/2+.1,0,{r:.02});for(let i=0;i<9;i++)c.cyl('galv',.04,h-.4,-w/2+.35+i*(w-.7)/8,h/2+.1,0,{seg:6});Rig.fuse(g);return{g,set(o){leaf.position.y=o*(h-.5)}}}
 // The refuge: a thick steel door with a wheel, hung on one side.
 const m=['paint',{color:'#2f7d4a',rough:.45}];leaf.position.set(-w/2+.1,0,0);for(const s of [-1,1])k.box(STEEL,.4,h+.5,1.2,s*(w/2+.12),h/2+.2,0,{r:.05});k.box(STEEL,w+.9,.4,1.2,0,h+.25,0,{r:.05});c.box(m,w-.16,h-.2,.3,w/2-.08,h/2+.05,0,{r:.05});for(const y of [1.1,3.4,5.6])c.box(m,w-.5,.22,.42,w/2-.08,y,0,{r:.04});c.box(['glass',{clear:.3}],.7,.7,.36,w/2,5,0,{r:.05});for(const e of [-1,1]){c.ring(YEL,.42,.05,w/2+.5,3.4,e*.42,{axis:'z',seg:24});for(let i=0;i<3;i++)c.box(YEL,.8,.05,.05,w/2+.5,3.4,e*.42,{rot:[0,0,i*PI/3],r:.01});c.cyl('chrome',.07,.4,w/2+.5,3.4,e*.28,{axis:'z'})}for(const y of [1.2,5.4])c.cyl(DARK,.1,.7,0,y,.12);
 Rig.fuse(g);return{g,set(o,side){leaf.rotation.y=-side*o*1.5}}};
})();
