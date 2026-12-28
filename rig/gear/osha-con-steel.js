/* Rig gear: a two-bay steel frame going up beside a crane, from bare piers to a floor that other trades may walk on. For course/play/con-steel.js. Inches in, feet out. Comes after people and place.
   const g=Rig.Gear.stSite(), S=g.userData;
   +z faces you. Columns stand at x -264, 0 and 264, and at z 0 (front) and -240 (back). The left bay has a floor 12 feet up. The roof of both bays is 24 feet up. The crane stands behind on the right.
   S.set({...})   leave out what does not change
     table     1 the table with the five papers stands in front        piers  1 the three piers of the stair tower are there       pier1  null, or how high the first tower column hangs above its pier, in inches (0 it stands)     nuts  1 its nuts are on
     frame     0 bare piers, 1 columns and beams                        beamR  1 the front roof beam of the right bay is up         bolts  0..4 bolts in its left end        away  null, 0..1 the slings of that beam: 0 they hold it, 1 the hook is gone
     jL jR     joists of the roof, left and right                       brL brR  1 their bridging is in, tied to the beams at both ends
     floor     1 joists and deck of the left floor                      roofL  1 deck on the left roof      roofR  0..7 sheets on the right roof
     lineL lineR  1 a lifeline above the front roof beam                 tree   null, or how many beams hang below one another     lift  1 a beam hangs over the yard on the right
     bundle    null, [x,y,z] a bundle of deck, in inches                slings 1 the bundle hangs on the hook
     edgeL     1 the wires around the left roof
     edgeR     1 the same around the right roof
     zone      1 the control line on the roof                           spots  1 the letters A, B, C on the ground    bar  1 the barrier around the steel
     mark      1 the duct opening is only drawn on the floor            duct   1 it is cut, and the duct stands in it    cover  1 a marked cover lies on the floor
     wire      null, or how tight the wire at the front edge of the floor is, 0..1     sides  1 the wires on the other edges     tape  1 the measuring stick beside it     tag  1 the green tag hangs on it
     board     1 the board with the sign-off stands at the front        spiral 1 a piece of round duct lies on the floor
     hook      null, [x,y,z] the empty hook of the crane                 who    {Amina:[x,y,z,turn],...}       tie  {Teo:[x,y,z]} where the line of somebody is hooked
   S.low()     the lowest point of the wire above the floor, in inches     S.bundle  the bundle a student can carry, in feet      Rig.places.stYard   the yard around it */
(function(){
'use strict';
const T=THREE,Rig=window.Rig,PI=Math.PI,{form,V,pile,rng,clamp,mix}=Rig,G=Rig.Gear||(Rig.Gear={}),P=Rig.prints||(Rig.prints={}),{lampSet,pileMat}=Rig._place;
const XA=-264,XB=0,XC=264,ZB=-240,L1=144,D1=148.6,RF=288,RT=290.5,DR=292.6,PIN=58,JZ=[-48,-96,-144,-192],SHEET=264/7,CRANE=[440,-600],TOWER=[-66,0,66],TZ=150,HOLE=[-149,-115,-142,-98];

/* ---------- prints ---------- */
const font=(g,px,w=800)=>{g.font=`${w} ${px}px Inter,Arial,sans-serif`};
const page=(w,h,draw,bg='#f4f2ea',o={roughness:.7})=>Rig.print(w,h,(g,W,H)=>{g.fillStyle=bg;g.fillRect(0,0,W,H);g.textBaseline='alphabetic';g.textAlign='left';draw(g,W,H);g.textAlign='left';g.textBaseline='alphabetic'},o);
const lines=(g,list,x,y,step)=>{for(const t of list){g.fillText(t,x,y);y+=step}};
const card=(t,bg,c='#fff',W=520,H=260)=>page(W,H,(g,w,h)=>{const l=[].concat(t);g.textAlign='center';g.fillStyle=c;let s=Math.min(170,h/l.length*.8);do{font(g,s,900);s-=3}while(Math.max(...l.map(q=>g.measureText(q).width))>w-40);l.forEach((q,i)=>g.fillText(q,w/2,h/2+(i-(l.length-1)/2)*s*1.16+s*.36))},bg);

const paper=(head,color,rows,big)=>page(640,820,(g,w,h)=>{g.fillStyle=color;g.fillRect(0,0,w,170);g.fillStyle='#fff';g.textAlign='center';let s=84;const l=[].concat(head);do{font(g,s,900);s-=2}while(Math.max(...l.map(t=>g.measureText(t).width))>w-40);l.forEach((t,i)=>g.fillText(t,w/2,l.length>1?72+i*76:112));g.textAlign='left';g.fillStyle='#14181b';rows.forEach((t,i)=>{let q=58;do{font(g,q,700);q-=2}while(g.measureText(t).width>w-64);g.fillText(t,32,250+i*82)});if(big){g.textAlign='center';let q=100;do{font(g,q,900);q-=2}while(g.measureText(big).width>w-60);g.fillStyle=color;g.fillText(big,w/2,h-120)}},'#bdb9ad',{roughness:1});
P.stConcrete=()=>paper(['CONCRETE','TEST'],'#1f5f9a',['Footings of the frame','Planned: 4,000 psi','Reached: 3,200 psi','To: the steel crew'],'80 PERCENT');
P.stBoltNote=()=>paper(['ANCHOR BOLTS','REPAIR'],'#1b6b3f',['Column 5: one bolt','replaced','Approved by the','design engineer'],'DONE');
P.stSlip=()=>paper('DELIVERY','#6b4a8a',['Beams: 14','Joists: 12','Deck: 4 bundles','Bolts: 6 kegs'],'RECEIVED');
P.stPark=()=>paper('PARKING','#7a5a2a',['Crews: north lot','Trucks: gate 2','No cars on','the crane pad'],'FROM MONDAY');
P.stColor=()=>paper(['PAINT','COLORS'],'#a43a5a',['Columns: gray','Rails: yellow','Doors: blue'],'FOR SPRING');
P.stBoard=()=>page(760,900,(g,w,h)=>{g.fillStyle='#1b6b3f';g.fillRect(0,0,w,190);g.fillStyle='#fff';g.textAlign='center';font(g,92,900);g.fillText('FLOOR 2',w/2,88);font(g,48,900);g.fillText('OPEN TO OTHER TRADES',w/2,160);g.textAlign='left';g.fillStyle='#14181b';font(g,46,800);lines(g,['Edge wire stays up','Checked and accepted','by the general contractor','Today, 6:40 AM'],44,300,104);font(g,64,900);g.fillStyle='#1f5f9a';g.fillText('R. Okafor',44,760);font(g,30,600);g.fillStyle='#14181b';g.fillText('Training sample',44,860)});
P.stRuler=()=>page(150,1080,(g,w,h)=>{g.fillStyle='#14181b';for(let i=0;i<=54;i++)g.fillRect(0,h-i*20-1,i%6?28:52,i%6?3:6);for(let i=6;i<54;i+=6){font(g,64,900);g.fillStyle=i===42?'#b3261c':'#14181b';g.fillText(i,58,h-i*20+23)}g.fillStyle='rgba(27,140,70,.35)';g.fillRect(0,h-45*20,w,120)},'#f3c63a');
P.stSpray=()=>Rig.print(900,1080,(g,w,h)=>{g.clearRect(0,0,w,h);g.strokeStyle='#e2501a';g.lineWidth=34;g.strokeRect(24,24,w-48,h-48);g.fillStyle='#e2501a';g.textAlign='center';font(g,210,900);g.fillText('DUCT',w/2,430);font(g,120,900);g.fillText('CUT ON',w/2,640);g.fillText('THURSDAY',w/2,790);g.textAlign='left'},{transparent:true,roughness:.8});
P.stHole=()=>page(900,900,(g,w,h)=>{g.fillStyle='#fff';g.textAlign='center';font(g,300,900);g.fillText('HOLE',w/2,430);font(g,96,900);g.fillText('DO NOT MOVE',w/2,640)},'#d9541e');
P.stLetter=t=>Rig.print(400,400,(g,w,h)=>{g.clearRect(0,0,w,h);g.fillStyle='#f4f4ee';g.beginPath();g.arc(w/2,h/2,190,0,7);g.fill();g.lineWidth=16;g.strokeStyle='#1f5f9a';g.stroke();g.fillStyle='#14181b';g.textAlign='center';font(g,270,900);g.fillText(t,w/2,h/2+98);g.textAlign='left'},{transparent:true,roughness:.8});
P.stNum=t=>card(t,'#f3c63a','#14181b',200,200);
P.stSign=()=>page(900,620,(g,w)=>{g.fillStyle='#b3261c';g.fillRect(0,0,w,170);g.fillStyle='#fff';g.textAlign='center';font(g,120,900);g.fillText('DANGER',w/2,128);g.fillStyle='#14181b';font(g,88,900);lines(g,['STEEL WORK','OVERHEAD','KEEP OUT'],w/2,290,112)});

Object.assign(Rig.PARTS,{
 stConcrete:['Concrete test','It says how strong the footings are by now.'],stBoltNote:['Anchor bolt note','It says which bolts were fixed, and who approved it.'],stSlip:['Delivery slip','What came on the truck.'],stPark:['Parking plan','Where crews and trucks stop.'],stColor:['Paint colors','For next spring.'],stTable:['Table','The papers of this morning.'],
 stPier1:['Pier 1','Four straight anchor bolts.'],stPier2:['Pier 2','Count the bolts.'],stPier3:['Pier 3','One of its bolts has been worked on.'],stTowerCol:['Tower column','Its base plate has four holes.'],stFoot:['Footing','Concrete in the ground, with anchor bolts in it.'],
 stCol:['Column','It holds up everything above.'],stBeam:['Beam','Solid steel, bolted at both ends.'],stNewBeam:['New beam','It hangs on the crane until its ends are bolted.'],stBolts:['Bolts','They go through the plate and the beam.'],stPlate:['Plate on the column','Four holes for four bolts.'],stSling:['Slings','They hold the beam on the hook.'],stHook:['Crane hook','The latch keeps the slings on it.'],stCrane:['Crane','It stands on its legs, with cones around the part that swings.'],
 stTree:['Beams on one lift','Each beam hangs on its own line. Ironworkers call this a Christmas tree.'],stLift:['Beam on the hook','It is on its way to the frame.'],
 stAmina:['Amina','Connector. Puts the steel together as the crane brings it.'],stTeo:['Teo','Bolts up. Comes after the connectors and fills the holes with bolts.'],stKofi:['Kofi','Welder.'],stLuka:['Luka','Deck layer.'],stMei:['Mei','Heating and cooling. Hangs duct.'],stSam:['Sam','Electrician.'],stTie:['Line to an anchor','It stops a fall.'],stLife:['Lifeline','A cable between two posts, made to hook on to.'],
 stJoist:['Joists','Light steel trusses. They hold up the deck.'],stBridge:['Bridging','The yellow bars. They keep the joists from rolling over.'],stDeck:['Metal deck','Ribbed steel sheets, fastened to the joists.'],stBundle:['Bundle of deck','Steel sheets, held by bands. It can weigh thousands of pounds.'],
 stZone:['Control line','It marks the deck zone. Only the deck crew goes past it.'],stA:['Spot A','Inside the right bay.'],stB:['Spot B','On the way from the steel pile to the frame.'],stC:['Spot C','Out front.'],stBar:['Barrier','It keeps other crews away from the steel.'],
 stMark:['Mark on the deck','Orange paint. The deck under it is whole.'],stDuct:['Duct','It fills the opening.'],stCover:['Cover on a hole','Strong, screwed down and marked.'],stSpiral:['Round duct','Waiting to be hung.'],
 stWire:['Wire at the edge','A cable at the height of your hips, with a second one halfway.'],stBuckle:['Turnbuckle','Turn it, and the wire gets tighter.'],stRuler:['Measuring stick','Inches above the floor. The green part is 39 to 45.'],stTag:['Green tag','Somebody has checked the wire.'],stBoard:['Board at the front','What is open today, and who says so.'],stLadder:['Ladder','The way up. It goes 3 feet past the floor, and its top is tied.'],stGate:['Gate','It closes the gap at the ladder.'],stPile:['Steel on the ground','Beams on wood blocks, so slings fit under them.']});

/* ---------- small tools for building ---------- */
/** A flat strap of webbing along points that lie on a body, each with the way out of it. w may be a function of the way along, 0 to 1. */
const band=(list,w=1.7,t=.17,o={})=>{
 const p=list.filter(Boolean),c=new T.CatmullRomCurve3(p.map(q=>q.p),!!o.closed,'centripetal'),n=o.steps||p.length*6,pos=[],nor=[],uv=[],idx=[],W=typeof w==='function'?w:()=>w,m=p.length-(o.closed?0:1);
 for(let i=0;i<=n;i++){const u=i/n,at=c.getPoint(u),d=c.getTangent(u),e=u*m,a=Math.min(p.length-1,Math.floor(e)),f=e-a,N=p[a%p.length].n.clone().lerp(p[(a+1)%p.length].n,f);N.addScaledVector(d,-N.dot(d)).normalize();const s=d.clone().cross(N),h=W(u)/2,A=at.clone().addScaledVector(s,-h),D=at.clone().addScaledVector(s,h),up=q=>q.clone().addScaledVector(N,t);
  for(const [q,z] of [[up(A),N],[up(D),N],[up(D),s],[D,s],[D,N.clone().negate()],[A,N.clone().negate()],[A,s.clone().negate()],[up(A),s.clone().negate()]]){pos.push(q.x,q.y,q.z);nor.push(z.x,z.y,z.z);uv.push(u*5,0)}}
 for(let i=0;i<n;i++)for(let j=0;j<8;j+=2){const a=i*8+j,b=a+8;idx.push(a,b,a+1,a+1,b,b+1)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);
 /* turn every face the way its normals point */const v=j=>V(pos[j*3],pos[j*3+1],pos[j*3+2]);for(let i=0;i<idx.length;i+=3){const a=v(idx[i]),x=v(idx[i+1]).sub(a).cross(v(idx[i+2]).sub(a)),k=idx[i]*3;if(x.x*nor[k]+x.y*nor[k+1]+x.z*nor[k+2]<0){const q=idx[i+1];idx[i+1]=idx[i+2];idx[i+2]=q}}g.setIndex(idx);return g};
/** Where a ray from outside first meets a body, in inches, a little off its skin. */
const feeler=(meshes,off)=>{const ray=new T.Raycaster();return(o,d,wide=7)=>{ray.set(V(...o).divideScalar(12),V(...d).normalize());const h=ray.intersectObjects(meshes,false).find(q=>Math.abs(q.point.x*12)<wide);if(!h)return null;const n=h.face.normal.clone().transformDirection(h.object.matrixWorld);return{p:h.point.clone().multiplyScalar(12).addScaledVector(n,off),n}}};
/** A steel D, flat side down. bent: it has been pulled out of shape. */
const dring=(k,x,y,z,bent)=>{const a=k.at(x,y,z,[bent?.35:.18,0,0]),p=bent?[[-1.5,-.1,0],[-1.75,.9,.1],[-1.2,1.9,-.5],[-.2,1.75,-1.2],[.55,2.5,-1.1],[1.25,1.3,-.35],[1.5,-.1,0]]:[[-1.5,-.1,0],[-1.6,1,0],[-1.1,2.2,0],[0,2.7,0],[1.1,2.2,0],[1.6,1,0],[1.5,-.1,0]];a.tube('steel',p,.27,{soft:true,steps:30,seg:9});a.cyl('steel',.27,3.1,0,-.1,0,{axis:'x',seg:9})};
/** A snaphook that hangs from its eye. gate: 0 shut and locked, 1 stuck open. */
const snap=(k,gate=0,s=1.35)=>{const h=k.at();h.group.scale.setScalar(s);h.ring('steel',.62,.22,0,-.1,0,{axis:'z',thin:8,seg:20});h.tube('steel',[[0,-.7,0],[-.35,-1.2,0],[-1,-2,0],[-1.1,-3.3,0],[-.45,-4.35,0],[.45,-4.3,0],[.95,-3.6,0],[.98,-3.3,0]],.27,{soft:true,steps:30,seg:9});h.tube('steel',[[0,-.7,0],[.35,-1.15,0],[.5,-1.5,0]],.3,{soft:true,steps:8,seg:9});
 const q=h.at(.5,-1.5,0,[0,0,gate?-.95:0]);q.tube(gate?['steel',{color:'#b06a3a',rough:.6}]:'steel',[[0,0,0],[.25,-.9,0],[.45,-1.85,0]],.22,{seg:9});q.box(['paint',{color:gate?'#7a4b2c':'#c8322a'}],.45,.9,.7,.32,-.5,0,{r:.12,s:1});return h};
const STRAP=['cloth',{color:'#e0701a'}],SEAT=['cloth',{color:'#2c3338'}];
/** A full body harness on whatever `meshes` are. o.part gives names to its pieces, o.bad puts two faults in, o.off is how far it stands off. */
const harness=(k,meshes,o={})=>{
 const at=feeler(meshes,o.off??.12),Fr=(x,y)=>at([x,y,30],[0,0,-1]),Bk=(x,y)=>at([x,y,-30],[0,0,1]),Up=(x,z)=>at([x,90,z],[0,-1,0]),pt=(n)=>o.part?k.part(n):k,web=pt('falWeb'),add=(q,l,w,m=STRAP,e)=>q.add(band(l,w,.17,e),m,0,0,0);
 for(const s of [-1,1]){add(web,[Bk(s*.5,51.2),Bk(s*1.9,53.2),Bk(s*2.9,54.8),Up(s*3.4,-1.6),Up(s*3.7,.2),Up(s*3.7,1.8),Fr(s*3.7,53.5),Fr(s*3.7,50),Fr(s*3.9,45),Fr(s*4.1,39.5)],1.7);
  const low=[Bk(s*.5,50.4),Bk(s*1.6,47.8),Bk(s*2.8,44.8),Bk(s*3.9,41.8),Bk(s*4.6,39)];if(o.part&&s>0){const c=k.part('falCut');add(c,low,u=>o.bad&&u>.4&&u<.56?1.7-1.35*Math.sin((u-.4)/.16*PI):1.7);if(o.bad){const m=low[2];for(let i=0;i<13;i++){const a=i/12*2-1;c.wire(['cloth',{color:'#f6e9b8'}],[[m.p.x+.1-a*.35,m.p.y+a*.75,m.p.z-.12],[m.p.x+.8+.3*Math.sin(i*2.3),m.p.y+a*1.05+.15*Math.sin(i*5),m.p.z-.42-.25*Math.sin(i*3.7)]],.07,{steps:3,seg:4})}}}else add(web,low,1.7);
  const L=[];for(let i=0;i<14;i++){const f=i/14*PI*2,c=Math.cos(f),q=Math.sin(f);L.push({p:V(s*3.35+c*3.5,31.6+s*c*1.9,.6+q*3.5),n:V(c,0,q)})}add(web,L,1.7,STRAP,{closed:true,steps:44});
  add(web,[Fr(s*4.1,40),{p:V(s*4,36,4.7),n:V(0,0,1)},{p:V(s*3.6,32,4.15),n:V(0,0,1)}],1.6);add(web,[Bk(s*4.6,39.4),{p:V(s*4.4,36,-4.1),n:V(0,0,-1)},{p:V(s*3.9,32,-2.95),n:V(0,0,-1)}],1.6);
  const b=pt('falWeb'),m=Fr(s*3.8,46.4);b.box('steel',2.3,1.7,.32,m.p.x,m.p.y,m.p.z+.2,{r:.1,s:1});b.ring('steel',1,.2,s*6.6,38.6,.3,{rot:[0,0,PI/2],thin:7,seg:18})}
 add(web,[-3.7,-1.9,0,1.9,3.7].map(x=>Fr(x,50.4)),1.6);{const b=Fr(0,50.4);web.box('steel',2,2,.4,0,b.p.y,b.p.z+.25,{r:.12,s:1})}
 {const l=[];for(let i=0;i<18;i++){const f=i/18*PI*2;l.push(at([Math.cos(f)*30,39,Math.sin(f)*30],[-Math.cos(f),0,-Math.sin(f)],6.9))}add(web,l,2,SEAT,{closed:true,steps:60})}
 const d=Bk(0,51),r=pt('falDring');r.box(['plastic',{color:'#1d2226'}],3.4,2.8,.34,0,50.8,d.p.z-.2,{r:.12,s:1});dring(r,0,50.9,d.p.z-.62,o.bad);
 if(o.part){const q=Bk(-2.9,44.8),b=k.part('falLabel');b.box(['paper',{color:'#f4f2ea'}],2.5,3.3,.1,-1.9,46.4,Bk(-1.9,46.4).p.z-.55,{r:.02,s:1});b.print(P.falLabel(),2.5,3.3,-1.9,46.4,Bk(-1.9,46.4).p.z-.62,[0,PI,0]);void q}
 return[0,52.9,d.p.z-1]};

const RED=['paint',{color:'#93412c',rough:.62}],RED2=['paint',{color:'#7d3626',rough:.62}],GRAY=['paint',{color:'#5f7482',rough:.55}],YEL=['paint',{color:'#e8b21d',rough:.45}],DARK=['paint',{color:'#2f363b'}],ORG=['paint',{color:'#e2601f',rough:.5}],PINE=['wood',{color:'#c99e64'}],CON=['concrete',{color:'#a3a39c'}],BOLT=['steel',{color:'#c9ced1'}],CABLE=['steel',{color:'#9aa4aa'}];
/** The same kit with fewer triangles: a small rounding gets a plain box. */
const lite=k=>({...k,box:(m,w,h,d,x,y,z,o={})=>(o.r??0)<=.3?k.add(new T.BoxGeometry(w,h,d),m,x,y,z,o.rot):k.box(m,w,h,d,x,y,z,{...o,s:o.s?2:1}),cyl:(m,r,h,x,y,z,o={})=>k.cyl(m,r,h,x,y,z,{steps:1,...o,seg:o.seg||(r>4?26:14)}),lathe:(m,p,x,y,z,o={})=>k.lathe(m,p,x,y,z,{steps:2,...o}),at:(...a)=>lite(k.at(...a)),part:(...a)=>lite(k.part(...a))});
const B=(k,m,x0,x1,y0,y1,z0,z1,o)=>k.box(m,x1-x0,y1-y0,z1-z0,(x0+x1)/2,(y0+y1)/2,(z0+z1)/2,o);
/** An I beam. ax x: it runs from a to b along x, with its middle at z=c. ax z: along z, with its middle at x=c. top is its upper face. */
const IB=(k,m,a,b,top,d,w,c,ax='x',t=.8)=>{const q=ax==='x'?(y0,y1,h)=>B(k,m,a,b,y0,y1,c-h,c+h):(y0,y1,h)=>B(k,m,c-h,c+h,y0,y1,a,b);q(top-t,top,w/2);q(top-d,top-d+t,w/2);q(top-d+t,top-t,.3)};
/** A wide flange column. Its flanges face left and right. */
const COL=(k,m,x,z,y0,y1)=>{for(const s of [-1,1])B(k,m,x+s*6-(s>0?.9:0),x+s*6+(s>0?0:.9),y0,y1,z-5,z+5);B(k,m,x-5.1,x+5.1,y0,y1,z-.35,z+.35)};
/** A joist from a to b along x. */
const JOIST=(k,a,b,y,z)=>{const m=GRAY;for(const s of [-1,1]){B(k,m,a,b,y-.35,y,z+s*.4,z+s*1.9);B(k,m,a,b,y-1.9,y,z+s*.4,z+s*.7);B(k,m,a+16,b-16,y-16,y-15.6,z+s*.4,z+s*1.9);B(k,m,a+16,b-16,y-16,y-14.4,z+s*.4,z+s*.7)}for(const x of [a,b])B(k,m,x===a?a:b-5,x===a?a+5:b,y-2.5,y-.3,z-2,z+2);
 const n=Math.round((b-a-32)/22),p=[[a+4,y-1.6,z]];for(let i=0;i<=n;i++){p.push([a+16+(b-a-32)*i/n,y-15.2,z]);if(i<n)p.push([a+16+(b-a-32)*(i+.5)/n,y-1.2,z])}p.push([b-4,y-1.6,z]);for(let i=1;i<p.length;i++){const [u,v]=[p[i-1],p[i]],dx=v[0]-u[0],dy=v[1]-u[1];k.box(m,Math.hypot(dx,dy),.7,.7,(u[0]+v[0])/2,(u[1]+v[1])/2,z,{rot:[0,0,Math.atan2(dy,dx)]})}};
/** Bridging between the joists: crossed bars, from the front beam to the back beam. */
const BRIDGE=(k,x,y)=>{const Z=[-1.5,...JZ,ZB+1.5];for(let i=1;i<Z.length;i++){const a=Z[i-1],b=Z[i],l=Math.hypot(b-a,12.5),f=Math.atan2(12.5,b-a);for(const s of [-1,1])k.box(YEL,1.1,1.1,l,x+s*.6,y-8.4,(a+b)/2,{rot:[s*f,0,0]})}for(const z of JZ)for(const v of [2.2,14.6])k.cyl(BOLT,.8,2.8,x,y-v,z,{axis:'x',seg:6,bevel:0});for(const z of [-1.5,ZB+1.5])B(k,YEL,x-2,x+2,y-16,y-1,z-.5,z+.5)};
/** One sheet of deck, x0 to x0+w, z0 (front) to z1 (back), on top of y. */
const DECK=(k,x0,w,z0,z1,y)=>{const m='galv';B(k,m,x0,x0+w,y,y+.3,z1,z0);const n=Math.max(1,Math.round(w/6.28)),p=w/n;for(let i=0;i<n;i++)B(k,m,x0+i*p+1.2,x0+(i+1)*p-1.2,y+.3,y+2.1,z1,z0)};
const NUT=(k,x,y,z,s=1.1)=>{k.cyl(BOLT,s*1.7,.35,x,y+.17,z,{seg:14,bevel:0});k.cyl(BOLT,s*1.15,1.1,x,y+.9,z,{seg:6,bevel:.08})};
/** A ladder that leans against an edge at height y1, its foot out by a quarter. It runs along its own -z, up to the edge at z=0. */
const LADDER=(k,y1)=>{const out=y1/4,a=Math.atan2(out,y1),L=Math.hypot(out,y1)+38,q=k.at(0,0,out,[-a,0,0]);for(const s of [-1,1]){q.box(ORG,1.3,L,3.2,s*8.4,L/2,0,{r:.2});q.box('rubber',2.8,1,5.4,s*8.4,.2,.4)}for(let y=12;y<L-34;y+=12)q.cyl('aluminum',.75,16.6,0,y,0,{axis:'x',seg:8});for(const s of [-1,1])k.tube(['cloth',{color:'#2b67b8'}],[[s*8.2,y1-3,2.6],[s*13,y1-4,3],[s*13,y1-5,-2]],.7,{seg:6})};
const cone=(k,x,z,s=1)=>{const q=k.at(x,0,z);q.group.scale.setScalar(s);q.box(['rubber',{color:'#1d2022'}],14,1.2,14,0,.6,0);q.lathe(['plastic',{color:'#ee5a1b',rough:.5}],[[0,29],[1.4,28.6,.4],[5.2,1.2],[0,1.2]],0,0,0,{seg:14});q.lathe(['plastic',{color:'#f4f4f0',rough:.4}],[[2.25,24],[3.15,17.6]],0,0,0,{seg:14})};
const wheel=(k,x,y,z,r,w,hub='#d8d8d2')=>{for(const s of [-1,1]){const q=k.at(x,y,z*s,[s*PI/2,0,0]);q.lathe(['rubber',{color:'#1b1e20'}],[[r*.56,w/2],[r*.9,w/2,1.2],[r,w*.36,1],[r,-w*.36,1],[r*.9,-w/2,1.2],[r*.56,-w/2]],0,0,0,{seg:22});q.lathe(['paint',{color:hub}],[[0,w*.3],[r*.2,w*.32,.4],[r*.24,w*.1],[r*.5,w*.16],[r*.57,w*.5,.2],[r*.57,-w*.4],[0,-w*.4]],0,0,0,{seg:18})}};
const cabin=(k,m,x0,x1,y0,y1,w)=>{const t=3,mid=(x0+x1)/2,L=x1-x0;for(const x of [x0+t/2,x1-t/2])for(const z of [-w/2+t/2,w/2-t/2])k.box(m,t,y1-y0,t,x,(y0+y1)/2,z);k.box(m,L+4,3.4,w+3,mid,y1+1.4,0,{r:1});const g=['glass',{color:'#bfe0ea',clear:.17,rough:.03}];for(const s of [-1,1])k.box(g,L-t*2,y1-y0,.3,mid,(y0+y1)/2,s*(w/2-1));for(const x of [x0+1,x1-1])k.box(g,.3,y1-y0,w-t*2,x,(y0+y1)/2,0)};
/** The block and hook of the crane. Its middle hangs at 0. */
const HOOK=k=>{k.box(YEL,11,17,7,0,8,0,{r:2,s:3});k.cyl('steel',6,8,0,10,0,{axis:'z',seg:20});k.tube(['paint',{color:'#d8261c'}],[[0,0,0],[0,-5,0],[4.4,-9,0],[3.6,-14,0],[-1,-15.6,0],[-4.4,-12.6,0],[-4,-9.6,0]],1.35,{soft:true,steps:22,seg:9});k.box('steel',.7,6.6,1.6,-2.4,-8.2,0,{rot:[0,0,-.5]})};
const WEB=['cloth',{color:'#7a3fa0'}];

/* ---------- somebody dressed for the iron ---------- */
/** Skin peeled off a figure: every triangle in the place asked for, a little fatter. */
const peel=(body,want,grow)=>{const pos=[],nor=[],uv=[];body.updateMatrixWorld(true);const inv=body.children[0].matrixWorld.clone().invert(),a=V(),n=V(),m=new T.Matrix4(),nm=new T.Matrix3();body.traverse(o=>{if(!o.isMesh)return;const g=o.geometry,p=g.attributes.position,q=g.attributes.normal,ix=g.index;m.copy(inv).multiply(o.matrixWorld);nm.getNormalMatrix(m);for(let i=0;i<(ix?ix.count:p.count);i+=3){const t=[0,1,2].map(j=>ix?ix.getX(i+j):i+j),v=t.map(j=>a.fromBufferAttribute(p,j).applyMatrix4(m).toArray());if(!v.every(w=>want(w,o.material)))continue;t.forEach((j,e)=>{n.fromBufferAttribute(q,j).applyMatrix3(nm).normalize();pos.push(v[e][0]+n.x*grow,v[e][1]+n.y*grow,v[e][2]+n.z*grow);nor.push(n.x,n.y,n.z);uv.push(v[e][0]/12,v[e][1]/12)})}});
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(Array.from({length:pos.length/3},(_,i)=>i));return g};
const HAT=(k,color)=>{const m=['gloss',{color,rough:.3}];k.lathe(m,[[0,12.7],[2.4,12.2,1.4],[4.3,10,1.4],[4.75,7.1],[4.55,7.1]],0,0,-.3,{seg:30}).scale.set(1,1,1.16);k.lathe(m,[[4.6,7.35,.05],[5.25,7.15,.1],[5.2,6.95,.05],[4.6,7]],0,0,-.3,{seg:30}).scale.set(1,1,1.16);k.plate(m,[[-3.4,0,.6],[-2.6,2.1,1.2],[2.6,2.1,1.2],[3.4,0,.6]],.22,0,7.05,4.6,{rot:[PI/2-.12,0,0],bevel:.05});for(const x of [-1.1,1.1])k.tube(m,[[x,11.9,2.6],[x,12.6,0],[x,11.9,-3.2]],.22,{soft:true,steps:10,seg:6})};
const GLASSES=k=>{const d=['plastic',{color:'#17191c',rough:.35}];k.lathe(['glass',{color:'#cfe9f0',clear:.34,rough:.03}],[[4.3,6.25,.05],[4.36,5.2],[4.28,4.15,.05],[4.18,4.15],[4.26,5.2],[4.2,6.25]],0,0,.3,{from:-1.5,arc:3,seg:40});k.lathe(d,[[4.22,6.5,.05],[4.44,6.5,.05],[4.44,6.2,.05],[4.22,6.2,.05],[4.22,6.5]],0,0,.3,{from:-1.52,arc:3.04,seg:40});for(const s of [-1,1])k.tube(d,[[s*4.3,5.9,.2],[s*3.9,5.8,-1.2],[s*3.5,5.5,-2.4],[s*3.3,4.4,-3]],.17,{bend:.8,seg:6})};
const worker=(name,o={})=>{const man=new T.Group(),shirt=o.color||'#3f566b';man.name=name;man.userData.part=name;man.userData.keep=true;
 const b=G.person({color:shirt,pants:o.pants||'#3b4048',skin:o.skin||'#a87450',hair:o.hair||'#2d231c',cut:o.cut||'short',sit:false,pose:o.pose||'stand',look:o.look||[0,0],fine:o.fine||.6});man.add(b);const cloth=Rig.skin('cloth',{color:shirt}),meshes=[];b.updateMatrixWorld(true);b.traverse(m=>m.isMesh&&m.material!==Rig.skin('skinTone',{color:o.skin||'#a87450'})&&meshes.push(m));
 const vest=v=>v[1]>38&&v[1]<57.2&&Math.abs(v[0])<6.6;man.add(Rig.gear(k=>{k.add(peel(b,(v,m)=>m===cloth&&vest(v),.2),['cloth',{color:o.vest||'#c9e01f'}]);k.add(peel(b,(v,m)=>m===cloth&&vest(v)&&v[1]>42&&v[1]<45.6,.3),['gloss',{color:'#dfe3e4',rough:.3}]);
  const h=k.at(0,PIN,-.1,[o.look?.[1]||0,o.look?.[0]||0,0]);HAT(h,o.hat||'#f1f0ea');GLASSES(h);if(o.harness)man.userData.dring=harness(k,meshes,{off:.42})}));if(o.harness){const d=man.userData.dring,r=Rig.gear(k=>{k.tube(STRAP,[[d[0],d[1]-1,d[2]],[4,46,d[2]-1.6],[8.2,41,-3],[7.6,38.4,.6]],.6,{soft:true,steps:16,seg:6});const h=k.at(7.6,38.6,1,[.5,0,.3]);h.group.scale.setScalar(.8);snap(h,0,1)});r.userData.keep=true;man.add(r);man.userData.rest=r}return man};


G.stSite=()=>{const R={};const keep=(q,n)=>{q.group.userData.keep=true;if(n)R[n]=q.group;return q};
 const g=Rig.gear(kit=>{const k=lite(kit),part=k.part;
  /* footings of the frame, always there */
  {const f=part('stFoot');for(const x of [XA,XB,XC])for(const z of [0,ZB]){B(f,CON,x-17,x+17,-4,5,z-17,z+17);for(const a of [-1,1])for(const b of [-1,1])f.cyl(BOLT,.65,5,x+a*8.5,7.2,z+b*7,{seg:8,bevel:0})}}
  /* the table with the papers */
  {const t=keep(part('stTable',0,0,TZ),'table');for(const x of [-42,42])for(const s of [-1,1])t.box(PINE,3,38,1.8,x,17.6,s*9,{rot:[s*.3,0,0]});for(const x of [-42,42])B(t,PINE,x-1.8,x+1.8,33,36,-16,16);B(t,PINE,-58,58,36,37.4,-20,20);
   ['stSlip','stConcrete','stColor','stBoltNote','stPark'].forEach((n,i)=>{const p=t.part(n,-44+i*22,37.5,1+(i%2?1.5:-1),[0,[.05,-.04,.06,-.05,.03][i],0]);B(p,['paper',{color:'#f4f2ea'}],-9.3,9.3,0,.25,-11.9,11.9);p.print(P[n](),18.2,23.4,0,.3,0,[-PI/2,0,0])});for(const [x,z] of [[-53,-14],[53,-14]])t.cyl(BOLT,1.7,1.4,x,38.2,z,{seg:6,bevel:.1})}
  /* the three piers of the stair tower */
  {const all=keep(k.at(0,0,TZ),'piers');TOWER.forEach((x,i)=>{const p=all.part('stPier'+(i+1),x,0,0);B(p,CON,-15,15,-4,13,-15,15,{r:.6});p.print(P.stNum(String(i+1)),8,8,0,6.2,15.7);
    for(const a of [-1,1])for(const b of [-1,1]){const X=a*9,Z=b*9,bad=a>0&&b>0;if(i===1&&bad){p.cyl(['steel',{color:'#8a5a3c'}],.95,.9,X,13.3,Z,{seg:12,bevel:0,rot:[.2,0,.1]});p.cyl(['paint',{color:'#8f8f88'}],2.6,.12,X,13.05,Z,{seg:14,bevel:0});continue}
     if(i===2&&bad){p.cyl(BOLT,.95,3.4,X,14.7,Z,{seg:12,bevel:0});const w=p.at(X+.5,16.4,Z,[.05,0,-.13]);w.ball(['steel',{color:'#4b4f58',rough:.7}],1.75,0,0,0,{seg:12});w.cyl(['steel',{color:'#b0713f',rough:.7}],.95,7.4,0,4,0,{seg:12,bevel:.1});continue}
     p.cyl(BOLT,.95,8.4,X,17.2,Z,{seg:12,bevel:.12});if(i!==1||!bad)p.cyl(BOLT,1.7,1.1,X,14.6,Z,{seg:6,bevel:.08})}
    if(i===2){const t=p.at(9.6,19,9.9);t.box(['paper',{color:'#f4d03a'}],7,4.4,.1,3.4,-1.2,1.3,{rot:[0,.15,.06]});t.print(card(['WELDED','ON'],'#f4d03a','#14181b',420,260),6.8,4.2,3.4,-1.2,1.42,[0,.15,.06])}});
   const c=keep(all.part('stTowerCol',TOWER[0],15.2,0),'towerCol');B(c,RED2,-12,12,0,1.2,-12,12);COL(c,RED,0,0,1.2,150);const n=keep(c.at(),'nuts');for(const a of [-1,1])for(const b of [-1,1])NUT(n,a*9,1.2,b*9,1.25);const s=keep(c.at(),'towerSling');for(const a of [-1,1])s.tube(WEB,[[a*5.4,146,0],[0,196,0]],.8,{seg:6});s.cyl('steel',.9,18,0,146,0,{axis:'x',seg:10});R.towerTop=196}
  /* columns and beams */
  {const f=keep(k.at(),'frame'),c=f.part('stCol');for(const x of [XA,XB,XC])for(const z of [0,ZB]){B(c,RED2,x-11,x+11,6.6,7.8,z-10,z+10);COL(c,RED2,x,z,7.8,RT+4);for(const a of [-1,1])for(const b of [-1,1])NUT(c,x+a*8.5,7.8,z+b*7,.8)}
   const b=f.part('stBeam'),tabs=(x,s,y,z)=>{B(b,RED2,s>0?x+6:x-11.5,s>0?x+11.5:x-6,y-15.6,y-2.6,z+.3,z+.8);for(let i=0;i<4;i++)b.cyl(BOLT,.8,.8,x+s*9,y-4.3-i*3.2,z+1.1,{axis:'z',seg:6,bevel:0})};
   for(const z of [0,ZB]){IB(b,RED,XA+6.6,XB-6.6,L1+2.5,18,7.5,z);IB(b,RED,XA+6.6,XB-6.6,RT,18,7.5,z);for(const y of [L1+2.5,RT]){tabs(XA,1,y,z);tabs(XB,-1,y,z)}}IB(b,RED,XB+6.6,XC-6.6,RT,18,7.5,ZB);tabs(XB,1,RT,ZB);tabs(XC,-1,RT,ZB);
   for(const x of [XA,XB])IB(b,RED2,ZB+.4,-.4,L1,20,8,x,'z');for(const x of [XA,XB,XC])IB(b,RED2,ZB+.4,-.4,RF,20,8,x,'z');
   /* cables that keep the frame square until all bolts are in */const w=f.part('stBeam');for(const [a,c2] of [[[XB+8,12,ZB+7],[XC-8,RF-24,ZB+7]],[[XC-8,12,ZB+7],[XB+8,RF-24,ZB+7]],[[XA,12,ZB+8],[XA,L1-24,-8]],[[XA,12,-8],[XA,L1-24,ZB+8]]])w.tube(CABLE,[a,c2],.45,{seg:5})}
  /* the front roof beam of the right bay, and the bolts at its left end */
  {const n=keep(part('stNewBeam'),'beamR');IB(n,RED,XB+6.7,XC-6.6,RT,18,7.5,0);const p=keep(part('stPlate'),'plate');B(p,RED2,XB+6,XB+12.4,RT-16,RT-2.4,.35,.95);for(let i=0;i<4;i++)p.cyl(['paint',{color:'#120d0b',rough:1}],.95,.1,XB+9.2,RT-4.4-i*3.3,.98,{axis:'z',seg:14,bevel:0});
   B(p,RED2,XC-12.4,XC-6,RT-16,RT-2.4,.35,.95);for(let i=0;i<2;i++)p.cyl(BOLT,1.05,1,XC-9.2,RT-4.4-i*3.3,1.4,{axis:'z',seg:6,bevel:.08});
   for(let i=0;i<4;i++){const b=keep(part('stBolts',XB+9.2,RT-4.4-[0,2,1,3][i]*3.3,.95),'bolt'+i);b.cyl(BOLT,1.5,.25,0,0,.12,{axis:'z',seg:16,bevel:0});b.cyl(BOLT,1.12,.9,0,0,.6,{axis:'z',seg:6,bevel:.1});b.cyl(BOLT,.6,1.7,0,0,.9,{axis:'z',seg:10,bevel:.1})}}
  /* lifelines on posts above the front roof beams */
  for(const [n,a,b] of [['lineL',XA+30,XB-52],['lineR',XB+34,XC-24]]){const l=keep(part('stLife'),n);for(const x of [a,b]){l.cyl(YEL,1.2,46,x,RT+22,-9,{seg:10});B(l,YEL,x-3,x+3,RT-1.2,RT+1,-11,2);l.ring('steel',1.3,.35,x,RT+44,-9,{axis:'z',thin:6,seg:12})}l.tube(CABLE,[[a,RT+44,-9],[(a+b)/2,RT+42.6,-9],[b,RT+44,-9]],.45,{soft:true,steps:10,seg:6})}
  /* joists and bridging */
  for(const [n,a,b] of [['jL',XA,XB],['jR',XB,XC]]){const j=keep(part('stJoist'),n);for(const z of JZ)JOIST(j,a+1.2,b-1.2,RT,z);const r=keep(part('stBridge'),n==='jL'?'brL':'brR');BRIDGE(r,a+88,RT);BRIDGE(r,a+176,RT)}
  /* the floor of the left bay */
  {const f=keep(k.at(),'floor'),j=f.part('stJoist');for(const z of JZ)JOIST(j,XA+1.2,XB-1.2,L1+2.5,z);const r=f.part('stBridge');BRIDGE(r,XA+88,L1+2.5);BRIDGE(r,XA+176,L1+2.5);const d=f.part('stDeck');for(let i=0;i<7;i++)if(i!==3)DECK(d,XA+i*SHEET,SHEET,3,ZB-3,L1+2.5);const w=keep(d.at(),'whole'),c=keep(d.at(),'cut');DECK(w,XA+3*SHEET,SHEET,3,ZB-3,L1+2.5);DECK(c,XA+3*SHEET,SHEET,3,HOLE[3],L1+2.5);DECK(c,XA+3*SHEET,SHEET,HOLE[2],ZB-3,L1+2.5)}
  {const d=keep(part('stDeck'),'roofL');for(let i=0;i<7;i++)DECK(d,XA+i*SHEET,SHEET,3,ZB-3,RT)}
  for(let i=0;i<7;i++){const d=keep(part('stDeck'),'sheet'+i);DECK(d,XB+i*SHEET,SHEET,3,ZB-3,RT)}
  /* what is on the floor */
  {const m=keep(part('stMark'),'mark');m.print(P.stSpray(),HOLE[1]-HOLE[0],HOLE[3]-HOLE[2],(HOLE[0]+HOLE[1])/2,D1+.35,(HOLE[2]+HOLE[3])/2,[-PI/2,0,0]);
   const d=keep(part('stDuct'),'duct'),[a,b,c,e]=HOLE;for(const [u,v,w,x] of [[a,b,c-3,c+.4],[a,b,e-.4,e+3],[a-3,a+.4,c-3,e+3],[b-.4,b+3,c-3,e+3]])B(d,GRAY,u,v,D1-1,D1+2.2,w,x);B(d,'galv',a+2,b-2,L1-34,D1+58,c+2,e-2);for(const y of [D1+20,D1+57])B(d,['steel',{color:'#b9c1c5'}],a+.6,b-.6,y-1,y+1,c+.6,e-.6);B(d,['cloth',{color:'#c9ced1'}],a+1.6,b-1.6,D1+58,D1+58.6,c+1.6,e-1.6);for(const y of [D1+12,D1+40]){d.box('galv',b-a-6,.5,.5,(a+b)/2,y,e-1.7,{rot:[0,0,.55]})}
   const v=keep(part('stCover',-168,D1,-62),'cover');v.box(['wood',{color:'#c99a5b'}],54,1.1,54,0,.6,0);v.print(P.stHole(),50,50,0,1.2,0,[-PI/2,0,0]);v.bolts('steel',[[-25,1.2,-25],[25,1.2,-25],[-25,1.2,25],[25,1.2,25]],.7);
   const s=keep(part('stSpiral',-96,D1+8.2,-64),'spiral');s.cyl('galv',8,64,0,0,0,{axis:'x',seg:26,bevel:0});for(let i=0;i<9;i++)s.ring('galv',8.05,.28,-28+i*7,0,0,{axis:'x',thin:5,seg:26});for(const x of [-20,20])for(const z of [-9,9])B(s,PINE,x-2,x+2,-8.2,-4.4,z-2.4,z+2.4)}
  /* the edge of the floor: wires on the other sides, posts, gate and ladder */
  {const w=keep(part('stWire'),'sides');for(const y of [21,42.5]){w.tube(CABLE,[[XA+5,D1+y,ZB],[XB-5,D1+y,ZB]],.45,{seg:6});for(const [a,b] of [[ZB+4,-116],[-76,-4]])w.tube(CABLE,[[XA,D1+y,a],[XA,D1+y,b]],.45,{seg:6});w.tube(CABLE,[[XB,D1+y,ZB+4],[XB,D1+y,-4]],.45,{seg:6});for(let i=1;i<5;i++){B(w,ORG,XA+i*52-1.6,XA+i*52+1.6,D1+y-4.5,D1+y+.6,ZB-.3,ZB+.3);for(const x of [XA,XB])if(x===XB||i!==2&&i!==3)B(w,ORG,x-.3,x+.3,D1+y-4.5,D1+y+.6,-i*48-1.6,-i*48+1.6)}}
   for(const z of [-116,-76]){w.cyl(YEL,1.3,46,XA,D1+22,z,{seg:10})}const gt=w.part('stGate');for(const y of [21,41])gt.cyl(YEL,.8,38,XA,D1+y,-96,{axis:'z',seg:8});
   const l=keep(part('stLadder',XA-4,0,-96,[0,-PI/2,0]),'ladder');LADDER(l,D1)}
  /* the wires around the left roof */
  {const w=keep(part('stWire'),'edgeL');for(const x of [XA,XB])for(const z of [0,ZB])B(w,YEL,x-1.5,x+1.5,RT+4,DR+45,z-1.5,z+1.5);for(const y of [21,42.5]){for(const z of [0,ZB]){w.tube(CABLE,[[XA,DR+y,z],[XB,DR+y,z]],.45,{seg:6});for(let i=1;i<5;i++)B(w,ORG,XA+i*52-1.6,XA+i*52+1.6,DR+y-4.5,DR+y+.6,z-.3,z+.3)}w.tube(CABLE,[[XA,DR+y,ZB],[XA,DR+y,0]],.45,{seg:6});for(let i=1;i<5;i++)B(w,ORG,XA-.3,XA+.3,DR+y-4.5,DR+y+.6,-i*48-1.6,-i*48+1.6)}for(const x of [XA+88,XA+176])for(const z of [0,ZB])w.cyl(YEL,1.2,45,x,DR+22,z,{seg:8});for(const z of [-80,-160])w.cyl(YEL,1.2,45,XA,DR+22,z,{seg:8})}
  {const w=keep(part('stWire'),'edgeR');for(const z of [0,ZB])B(w,YEL,XC-1.5,XC+1.5,RT+4,DR+45,z-1.5,z+1.5);for(const y of [21,42.5]){for(const z of [0,ZB]){w.tube(CABLE,[[XB,DR+y,z],[XC,DR+y,z]],.45,{seg:6});for(let i=1;i<5;i++)B(w,ORG,XB+i*52-1.6,XB+i*52+1.6,DR+y-4.5,DR+y+.6,z-.3,z+.3)}w.tube(CABLE,[[XC,DR+y,ZB],[XC,DR+y,0]],.45,{seg:6});for(let i=1;i<5;i++)B(w,ORG,XC-.3,XC+.3,DR+y-4.5,DR+y+.6,-i*48-1.6,-i*48+1.6)}for(const x of [XB+88,XB+176])for(const z of [0,ZB])w.cyl(YEL,1.2,45,x,DR+22,z,{seg:8});for(const z of [-80,-160])w.cyl(YEL,1.2,45,XC,DR+22,z,{seg:8})}
  /* the turnbuckle on the front wire, the measuring stick, the tag */
  {const e=keep(k.at(),'edge');const b=keep(e.part('stBuckle',XA+44,D1+43.4,0),'buckle');for(const s of [-1,1])b.cyl(ORG,1.05,17,0,s*2.1,0,{axis:'x',seg:10});for(const s of [-1,1]){b.box(ORG,3.2,5.6,2.6,s*8.4,0,0,{r:.6,s:1});b.cyl('steel',.85,8,s*12.6,0,0,{axis:'x',seg:10})}
   const t=keep(part('stRuler',-126,D1,5.4),'tape');B(t,YEL,-3.9,3.9,-3,54,-1,0);t.print(P.stRuler(),7.5,54,0,27,.06);const q=keep(part('stTag',XB-62,D1+42,1.2),'tag');q.box(['paint',{color:'#1b8a4c'}],15,10,.3,0,-8.5,0);q.print(card(['CHECKED','TODAY'],'#1b8a4c','#fff',480,320),15,10,0,-8.5,.2);for(const s of [-1,1])q.wire('steel',[[s*5,-3.6,0],[s*5,.6,-1]],.2)}
  /* the control line on the roof */
  {const z=keep(part('stZone',10,DR,0),'zone');for(const u of [-6,-118,-232]){z.cyl(DARK,6.5,1.4,0,.7,u,{seg:18});z.cyl(YEL,.9,42,0,21,u,{seg:10})}z.tube(['cloth',{color:'#d8261c'}],[[0,41,-6],[0,39.5,-62],[0,41,-118],[0,39.5,-175],[0,41,-232]],.6,{soft:true,steps:20,seg:6});for(const u of [-30,-62,-92,-144,-175,-206])z.box(ORG,.4,9,6,0,35,u)}
  /* letters and the barrier on the ground */
  {const s=keep(k.at(),'spots');for(const [n,t,x,z] of [['stA','A',130,-70],['stB','B',420,24],['stC','C',70,236]]){const q=s.part(n,x,0,z);q.cyl(['paint',{color:'#d9dad2'}],22,.6,0,.4,0,{seg:36,bevel:.1});q.print(P.stLetter(t),43,43,0,.85,0,[-PI/2,0,0])}
   const b=keep(part('stBar'),'bar'),L=[[XA-90,120],[-200,132],[-40,132],[120,132],[280,132],[440,132],[580,120]];L.forEach(([x,z],i)=>{b.cyl(DARK,9,2,x,1,z,{seg:18});b.cyl(ORG,1.3,42,x,22,z,{seg:10});b.cyl(['paint',{color:'#f4f4f0'}],1.4,7,x,32,z,{seg:10});if(i){const p=L[i-1];for(const y of [22,40])b.box(['plastic',{color:y>30?'#d8261c':'#f4d03a'}],Math.hypot(x-p[0],z-p[1]),3,.3,(x+p[0])/2,y,(z+p[1])/2,{rot:[0,-Math.atan2(z-p[1],x-p[0]),0]})}});b.box(['paint',{color:'#e6e6df'}],52,36,.6,200,46,133.4);b.print(P.stSign(),51,35,200,46,133.9)}
  /* the board at the front */
  {const b=keep(part('stBoard',-196,0,58,[0,.1,0]),'board');for(const x of [-21,21])B(b,PINE,x-1.7,x+1.7,0,84,-3,-1);B(b,PINE,-25,25,30,86,-1,.2);b.print(P.stBoard(),46,54.5,0,58,.5)}
  /* steel waiting on the ground */
  {const p=part('stPile');for(const x of [580,700,820])B(p,PINE,x-4,x+4,0,6,-16,90);for(let i=0;i<4;i++)IB(p,i%2?RED:RED2,556,846,24,18,7.5,i*24)}

  /* the crane */
  {const c=part('stCrane'),b=c.at(CRANE[0]-30,0,CRANE[1]),yel=YEL,dark=DARK;b.box(yel,280,20,84,0,48,0,{r:1.4});b.box(dark,270,9,56,0,35,0);for(const x of [-104,-58,64,108])wheel(b,x,21,38,21,15,'#e8b021');b.box(yel,52,30,84,-132,66,0,{r:3,s:3});cabin(b,yel,-154,-108,80,108,80);b.box(dark,3,12,84,-159,34,0);
   for(const x of [-20,130])for(const s of [-1,1]){b.box(yel,11,11,66,x,40,s*66,{r:.7});b.cyl('chrome',3.2,34,x,24,s*98,{seg:14});b.cyl(dark,8,2,x,8,s*98,{seg:20});b.box(PINE,28,6.6,28,x,3.4,s*98)}
   const u=keep(c.at(CRANE[0],58,CRANE[1]),'slew');u.cyl(dark,30,7,0,2,0,{seg:30});u.box(yel,118,16,74,-20,14,0,{r:1.5});u.box(['paint',{color:'#3a4247'}],36,38,82,-92,24,0,{r:2.6,s:3});u.box(yel,40,26,30,-46,34,-20,{r:2});u.box(yel,44,20,30,22,30,34,{r:1.5});const cb=u.at(0,0,34);cabin(cb,yel,0,44,38,72,30);R.cab=cb.group;
   const L=600,Q=keep(u.at(-34,46,-2),'boom');Q.box(yel,L*.42,21,17,L*.21,0,0,{r:1.4});Q.box(yel,L*.34,17,13.4,L*.55,0,0,{r:1.1});Q.box(yel,L*.3,13.4,10.4,L*.84,0,0,{r:1});for(const x of [.42,.72])Q.box(dark,5,24-x*7,20-x*7,L*x,0,0,{r:.6});Q.box(dark,14,20,9,L-3,1,0,{r:1});Q.cyl('steel',8,3,L+2,-4,0,{axis:'z',seg:22});for(const s of [-1.6,1.6])Q.cyl(['powder',{color:'#1c2023'}],.42,L-30,L/2+10,14,s,{axis:'x',seg:6,bevel:0});
   const r=keep(u.at(24,18,-2),'ram');r.cyl(dark,7.5,.55,0,.275,0,{seg:18,bevel:0});r.cyl('chrome',4.4,1,0,.5,0,{seg:14,bevel:0});
   for(const a of [100,135,170,205,240,270,305,340,15,50,75]){const f=a*PI/180;cone(c,CRANE[0]+Math.cos(f)*178,CRANE[1]-Math.sin(f)*166)}}
  {const h=keep(k.at(),'tip'),w=keep(h.at(),'rope');for(const s of [-1.4,1.4])w.cyl(['powder',{color:'#1c2023'}],.5,1,s,-.5,0,{seg:6,bevel:0});const d=keep(h.part('stHook'),'drop');HOOK(d);
   /* slings of the new beam */const s=keep(d.part('stSling'),'slings');for(const a of [-1,1]){s.tube(WEB,[[0,-14,0],[a*46,-96,0]],.8,{seg:6});for(const z of [-3.9,3.9])B(s,WEB,a*46-1.2,a*46+1.2,-115.4,-96,z-.2,z+.2);B(s,WEB,a*46-1.2,a*46+1.2,-96.6,-96,-4,4);B(s,WEB,a*46-1.2,a*46+1.2,-115.6,-115,-4,4)}
   /* up to seven beams, one below the other */R.tree=[];const t=keep(d.part('stTree',0,-14,0),'treeAll');t.ring('steel',3,.8,0,-2.5,0,{axis:'z',thin:7,seg:18});for(let i=0;i<7;i++){const q=keep(t.at());R.tree.push(q.group);const y=-56-i*84,x=(i-3)*3.2;IB(q,i%2?RED2:RED,-104,104,y,14,7,0);q.tube(CABLE,[[0,-4,3],[x,-30,5.4],[x,y+1,5.4]],.55,{bend:6,seg:6});for(const z of [-3.8,3.8])B(q,WEB,x-1.4,x+1.4,y-14.4,y+.6,z-.3,z+.3);B(q,WEB,x-1.4,x+1.4,y,y+.6,-4,6);B(q,WEB,x-1.4,x+1.4,y-14.6,y-14,-4,4)}
   const f=keep(d.part('stLift'),'lift');IB(f,RED,-110,110,-96,18,7.5,0);for(const a of [-1,1]){f.tube(WEB,[[0,-14,0],[a*46,-95,0]],.8,{seg:6});for(const z of [-3.9,3.9])B(f,WEB,a*46-1.2,a*46+1.2,-114.4,-95,z-.2,z+.2)}}
 },{});
 const S=g.userData;S.refs=R;

 /* the bundle of deck a student sets down. 0 is the middle of its lower side. */
 const bundle=Rig.gear(kit=>{const k=lite(kit);for(let i=0;i<11;i++){B(k,'galv',-17.5,17.5,i*1.25,i*1.25+.5,-80,80);if(i%2)for(let j=0;j<5;j++)B(k,'galv',-15.4+j*6.6,-11+j*6.6,i*1.25+.5,i*1.25+1.2,-80,80)}for(let j=0;j<5;j++)B(k,'galv',-15.4+j*6.6,-11+j*6.6,14,15.2,-80,80);for(const z of [-50,0,50]){B(k,DARK,-18,18,15.2,15.5,z-1,z+1);for(const s of [-1,1])B(k,DARK,s*17.8-.2,s*17.8+.2,0,15.5,z-1,z+1)}
  const s=k.at();s.group.userData.keep=true;R.bSling=s.group;for(const z of [-46,46])for(const a of [-1,1]){s.tube(WEB,[[a*18.4,-.4,z],[a*18.4,15.4,z],[0,74,0]],1,{seg:6,bend:2});B(s,WEB,Math.min(0,a*18.4),Math.max(0,a*18.4),-.7,0,z-1.6,z+1.6)}const h=s.at(0,88,0);HOOK(h);for(const a of [-1.4,1.4])h.cyl(['powder',{color:'#1c2023'}],.5,170,a,100,0,{seg:6,bevel:0})});bundle.name='stBundle';bundle.userData.part='stBundle';bundle.userData.keep=true;g.add(bundle);S.bundle=bundle;

 const crew={Amina:worker('stAmina',{harness:true,color:'#2f5d62',vest:'#e8701c',hat:'#f1f0ea',skin:'#7a4c33',hair:'#17110d',cut:'bun',look:[.15,.35],pose:'hips',fine:.4}),Teo:worker('stTeo',{harness:true,color:'#56604a',vest:'#c9e01f',hat:'#e8b21d',skin:'#c9966f',look:[-.2,.25],fine:.4}),Kofi:worker('stKofi',{harness:true,color:'#6b4a3a',vest:'#c9e01f',hat:'#2f6db3',skin:'#4f3324',hair:'#120d0a',look:[.2,.15],fine:.4}),
  Luka:worker('stLuka',{harness:true,color:'#7a3f36',vest:'#c9e01f',hat:'#c8322a',skin:'#e0b08c',hair:'#6a4a2a',cut:'part',fine:.4}),Mei:worker('stMei',{color:'#3f566b',vest:'#c9e01f',hat:'#3a9a5b',skin:'#d9b08c',hair:'#17130f',cut:'bob',pose:'hips',look:[.2,.05],fine:.4}),Sam:worker('stSam',{color:'#5a5f66',vest:'#e8701c',hat:'#f1f0ea',skin:'#a87450',look:[-.2,0],fine:.4})};
 for(const n in crew)g.add(crew[n]);
 {const op=G.person({color:'#4a4f55',pants:'#39424b',skin:'#8d5a3c',sit:true,pose:'lap',fine:.25});op.scale.setScalar(12*.9);op.position.set(18,20,0);op.rotation.y=PI/2;R.cab.add(op)}
 /* lines from a harness to an anchor, drawn new each time, and the wire at the edge */
 const loose=(name,mat)=>{const o=new T.Group();o.name=name;o.userData.part=name;o.userData.keep=true;const m=new T.Mesh(new T.BufferGeometry(),mat);m.castShadow=true;m.frustumCulled=false;o.add(m);g.add(o);return{o,m,draw(geo){m.geometry.dispose();m.geometry=geo}}},strap=Rig.skin(...STRAP),ties={Amina:loose('stTie',strap),Teo:loose('stTie',strap),Kofi:loose('stTie',strap),Luka:loose('stTie',strap)};
 const wires=[loose('stWire',Rig.skin(...CABLE)),loose('stWire',Rig.skin(...CABLE))],flags=new T.InstancedMesh(new T.BoxGeometry(3.4/12,5.4/12,.5/12),Rig.skin(...ORG),8);flags.userData.keep=true;flags.frustumCulled=false;g.add(flags);flags.name='stWire';flags.userData.part='stWire';
 const now=S.now={};
 S.low=()=>now.wire===null?0:mix(30,42,now.wire);
 /** How high the wire hangs at x, above the floor. h: 1 the top one, .5 the one halfway. */
 const wireY=(x,h)=>{const u=(x-XA)/(XB-XA),sag=43.4-S.low();return(43.4-sag*4*u*(1-u))*h};
 S.set=(v={})=>{Object.assign(now,v);const n=now;
  for(const k of ['table','piers','frame','beamR','jL','jR','brL','brR','floor','roofL','lineL','lineR','zone','spots','bar','mark','duct','cover','sides','edgeL','edgeR','tape','tag','board','spiral'])R[k].visible=!!n[k];
  R.plate.visible=!!n.beamR;for(let i=0;i<4;i++)R['bolt'+i].visible=!!n.beamR&&n.bolts>i;for(let i=0;i<7;i++)R['sheet'+i].visible=n.roofR>i;R.whole.visible=!n.duct;R.cut.visible=!!n.duct;R.ladder.visible=!!n.floor;
  R.towerCol.visible=n.pier1!==null;if(n.pier1!==null)R.towerCol.position.y=14.6+n.pier1;R.nuts.visible=!!n.nuts;R.towerSling.visible=!n.nuts;
  /* the crane and what hangs on it */
  let tip=[n.beamR&&n.away!==null?132:0,560,0],hy=430;const busy=n.away!==null&&n.beamR;R.slings.visible=!!busy;R.treeAll.visible=n.tree!==null;R.lift.visible=!!n.lift;
  if(busy){hy=RT+97+n.away*110}else if(n.tree!==null){tip=[520,800,-120];hy=690;R.tree.forEach((q,i)=>q.visible=i<n.tree)}else if(n.lift){tip=[420,620,24];hy=300}else if(n.pier1!==null&&!n.nuts){tip=[TOWER[0],520,TZ];hy=14.6+n.pier1+R.towerTop+13}else if(n.bundle&&n.slings){tip=null}else if(n.hook){tip=[n.hook[0],n.hook[1]+150,n.hook[2]];hy=n.hook[1]}else{tip=[330,560,-160];hy=430}
  R.tip.visible=!!tip;const tp=tip||[bundle.position.x*12,650,bundle.position.z*12];{R.tip.position.set(...tp);R.drop.position.y=hy-tp[1];R.rope.scale.y=Math.max(1,tp[1]-hy-16);const dx=tp[0]-CRANE[0],dz=tp[2]-CRANE[1],reach=Math.hypot(dx,dz)+34,rise=tp[1]-58-46,L=Math.hypot(reach,rise),a=Math.atan2(rise,reach);R.slew.rotation.y=-Math.atan2(dz,dx);R.boom.rotation.z=a;R.boom.scale.x=L/600;const px=-34+Math.cos(a)*L*.26-24,py=46+Math.sin(a)*L*.26-9-18;R.ram.rotation.z=Math.atan2(py,px)-PI/2;R.ram.scale.y=Math.hypot(px,py)}
  bundle.visible=!!n.bundle;if(n.bundle)bundle.position.set(...n.bundle.map(q=>q/12));R.bSling.visible=!!n.slings;
  /* people and their lines */
  for(const k in crew){const w=n.who[k],m=crew[k];m.visible=!!w;if(w){m.position.set(w[0]/12,w[1]/12,w[2]/12);m.rotation.y=w[3]||0;m.updateMatrixWorld(true)}const t=ties[k];if(t){const to=w&&n.tie[k];t.o.visible=!!to;if(m.userData.rest)m.userData.rest.visible=!to;if(to){const a=m.localToWorld(V(...m.userData.dring).divideScalar(12)),b=V(...to).divideScalar(12);g.worldToLocal(a);const mid=a.clone().lerp(b,.5);mid.y-=.5;t.draw(form.tube([a,mid,b],.05,{soft:true,steps:16,seg:7}))}}}
  /* the wire along the front edge of the floor */
  const on=n.wire!==null;R.edge.visible=on;flags.visible=on;wires.forEach((w,i)=>{w.o.visible=on;if(!on)return;const h=i?.5:1,p=[];for(let q=0;q<=20;q++){const x=mix(XA+5,XB-5,q/20);p.push(V(x/12,(D1+wireY(x,h))/12,0))}w.draw(form.tube(p,.045,{soft:true,steps:40,seg:7}))});
  if(on){R.buckle.position.y=D1+wireY(XA+44,1);const o=new T.Object3D();for(let i=0;i<8;i++){const x=XA+62+(i%4)*56,h=i>3?.5:1;o.position.set(x/12,(D1+wireY(x,h)-2.4)/12,0);o.updateMatrix();flags.setMatrixAt(i,o.matrix)}flags.instanceMatrix.needsUpdate=true;R.tag.position.y=D1+wireY(XB-62,1)}
  return S};
 S.ZERO={table:0,piers:0,pier1:null,nuts:0,frame:1,beamR:1,bolts:4,away:null,jL:0,jR:0,brL:0,brR:0,floor:0,roofL:0,roofR:0,lineL:0,lineR:0,tree:null,lift:0,bundle:null,slings:0,zone:0,spots:0,bar:0,mark:0,duct:0,cover:0,wire:null,sides:0,edgeL:0,edgeR:0,tape:0,tag:0,board:0,spiral:0,hook:null,who:{},tie:{}};
 S.set(S.ZERO);return g};

/* ---------- the yard around it ---------- */
const canvas=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return[c,c.getContext('2d')]};
/** Hills behind a low town, early on a clear day. It covers half the way around and is mirrored for the rest. */
const hills=()=>{const W=2048,Hh=512,[c,g]=canvas(W,Hh),r=rng(53),Y=d=>Hh-(d+6)/40.1*Hh,ridge=(lo,hi,n,color,seed)=>{const q=rng(seed),a=Array.from({length:6},(_,i)=>[2+i*n,q()*6.28,1/(1+i*.9)]);g.fillStyle=color;g.beginPath();g.moveTo(0,Hh);for(let x=0;x<=W;x+=3){let v=0,s=0;for(const [f,p,k] of a){v+=k*Math.abs(Math.sin(x/W*PI*f+p));s+=k}g.lineTo(x,Y(lo+(hi-lo)*v/s))}g.lineTo(W,Hh);g.fill()};
 ridge(1.4,6.6,1.7,'#b4bccb',18);ridge(.9,4.2,2.4,'#98a19f',42);for(let i=0;i<150;i++){const x=r()*W,h=.7+r()*2.1,w=16+r()*46;g.fillStyle=['#b9b2a6','#a69f95','#c6beb0','#929aa0','#9f8e80'][r()*5|0];g.fillRect(x,Y(h),w,Hh);g.fillStyle='rgba(60,72,84,.35)';for(let y=Y(h)+4;y<Y(.4);y+=6)for(let u=4;u<w-4;u+=7)g.fillRect(x+u,y,3,3)}for(let i=0;i<240;i++){const x=r()*W,s=5+r()*10;g.fillStyle=['#5a6d4f','#697a55','#506349'][r()*3|0];g.beginPath();g.arc(x,Y(.25+r()*.5),s,0,7);g.fill()}
 {const h=g.createLinearGradient(0,Y(2),0,Y(-.3));h.addColorStop(0,'rgba(172,166,152,0)');h.addColorStop(1,'rgba(162,152,134,1)');g.fillStyle=h;g.fillRect(0,Y(2),W,Hh);g.fillStyle='#a29886';g.fillRect(0,Y(-.3),W,Hh)}
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=T.MirroredRepeatWrapping;t.anisotropy=8;t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;return t};
Rig.places.stYard=()=>{
 const L=lampSet(),root=new T.Group(),Pl={L,pieces:[],group:root,night:.5,look:{...Rig.LOOKS.desert,sky:'#6a9cc9',haze:'#c6d0d4',under:'#94887a',skyline:hills()}};root.scale.setScalar(1/12);const F=n=>n/12;
 L.uHub.value.set(F(60),F(420),F(-100));L.uPool.value.set(34,110,.74);L.uDeep.value.set(95,440);L.uHaze.value.set('#a29886');
 const piece=(name,box,...m)=>{const q=new T.Group();q.name=name;for(const x of m)q.add(x);root.add(q);Pl.pieces.push({name,g:q,box,k:0,want:0})},mat=()=>pileMat(L);
 {const S=pile(31);S.box(-5000,5000,-12,-.2,-5000,5000,'#8b7760',{is:'soil',bev:0,mottle:.42});/* packed stone where the building goes, and the road for trucks */S.box(XA-110,XC+90,-.6,.05,ZB-90,110,'#99958a',{is:'concrete',bev:0,mottle:.5});S.box(CRANE[0]-250,CRANE[0]+260,-.6,.02,CRANE[1]-190,CRANE[1]+190,'#908b80',{is:'concrete',bev:0,mottle:.5});S.box(-5000,5000,-.6,.02,330,580,'#8c877c',{is:'concrete',bev:0,mottle:.5});for(const z of [386,412,474,500])S.box(-3000,3000,-.2,.1,z,z+9,'#76726a',{is:'concrete',bev:0,mottle:.5});
  for(const [x,z,s] of [[-760,-520,96],[-860,-450,70],[980,-560,110]]){const g=new T.SphereGeometry(s,28,14),p=g.attributes.position;for(let i=0;i<p.count;i++){const X=p.getX(i),Y=p.getY(i),Z=p.getZ(i),d=Math.hypot(X,Z)/s,h=s*.7*Math.pow(Math.max(0,1-d),.9)*(1+.1*Math.sin(X*.11+s)*Math.cos(Z*.13));p.setXYZ(i,X,Y<0?-2:h,Z)}g.computeVertexNormals();S.add(g,'#7a6549',{is:'soil',bev:0,mottle:.42},x,0,z)}
  piece('ground',null,S.mesh(mat))}
 {const S=pile(37);const run=(x0,z0,x1,z1)=>{const n=Math.round(Math.hypot(x1-x0,z1-z0)/130);for(let i=0;i<n;i++){const a=[mix(x0,x1,i/n),mix(z0,z1,i/n)],b=[mix(x0,x1,(i+1)/n),mix(z0,z1,(i+1)/n)];S.rod(a[0],38,a[1],1.4,78,'y','#a9b2b6',{is:'metal',seg:8});for(const y of [6,40,74])S.pipe([[a[0],y,a[1]],[b[0],y,b[1]]],.8,'#a9b2b6',{is:'metal',seg:6});for(let j=1;j<12;j++){const f=j/12,x=mix(a[0],b[0],f),z=mix(a[1],b[1],f);S.box(x-.16,x+.16,6,74,z-.16,z+.16,'#9aa4a8',{is:'metal',bev:0})}S.box(a[0]-10,a[0]+10,0,5,a[1]-5,a[1]+5,'#b9b4a8',{is:'concrete',bev:.5})}};run(-1000,-900,1150,-900);run(-1000,-900,-1000,300);run(1150,-900,1150,300);piece('fence',null,S.mesh(mat))}
 {const S=pile(41);/* the office trailer, a toilet, a dumpster, duct and pipe that wait for later */
  S.box(-800,-520,22,122,-800,-704,'#c3c7c2',{is:'paint',bev:1});S.box(-806,-514,122,128,-806,-698,'#8d979b',{is:'coat',bev:.6});for(const x of [-770,-620])S.box(x,x+54,62,98,-704,-702.6,'#26333c',{is:'plastic',rough:.2,bev:.1});S.box(-690,-654,24,102,-704,-702.4,'#5c6f79',{is:'coat',bev:.2});S.box(-700,-644,0,22,-704,-666,'#7d7565',{is:'woodX',bev:.3});for(const x of [-770,-540])S.box(x-8,x+8,0,22,-790,-714,'#77736a',{is:'concrete',bev:.3});
  S.box(-470,-426,2,92,-790,-746,'#2f6f9c',{is:'plastic',bev:1.4});S.box(-472,-424,92,98,-792,-744,'#d8ddde',{is:'plastic',bev:2});S.box(-466,-430,10,86,-746,-744.6,'#3a7fae',{is:'plastic',bev:.4});
  S.box(-930,-770,8,66,-250,-170,'#356a4c',{is:'coat',bev:.8});for(let x=-920;x<-770;x+=24)S.box(x,x+5,8,66,-170,-166,'#2d5a41',{is:'coat',bev:.3});S.box(-934,-766,66,70,-254,-166,'#2d5a41',{is:'coat',bev:.4});
  for(let i=0;i<3;i++)for(let j=0;j<4-i;j++)S.rod(-560+j*30+i*15,15+i*26,-330,14,150,'z','#b7bfc3',{is:'metal',seg:20});for(const z of [-390,-280])S.box(-580,-440,0,1.6,z,z+5,'#8a6a42',{is:'woodX',bev:.2});for(let i=0;i<9;i++)S.rod(800+(i%5)*8+(i>4?4:0),4+(i>4?7:0),-60,3.7,170,'z','#4d7f9c',{is:'plastic',seg:12});
  piece('yard',null,S.mesh(mat))}
 {const Q=pile(43),r=Q.r;for(const [x,z,h] of [[-1200,-1080,230],[-560,-1240,210],[120,-1200,240],[900,-1120,220],[1420,-620,210],[-1360,-300,220]]){Q.rod(x,h*.3,z,4,h*.6,'y','#6b5642',{is:'wood',seg:9,r2:2.6});for(let i=0;i<8;i++){const a=r()*6.28,q=r()*34,s=32+r()*24;Q.add(new T.IcosahedronGeometry(s,2),['#5b7445','#667f50','#4f683c'][i%3],{is:'fluff',bump:.6,vary:.1},x+Math.cos(a)*q,h*.72+(r()-.4)*52,z+Math.sin(a)*q)}}piece('trees',null,Q.mesh(mat))}
 return Pl};

})();
