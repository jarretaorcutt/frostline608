/* Inside the hospital, part 2: the pieces its rooms share. Sheet floors, wall panels and hand rails, ceiling lights, doors, beds, carts, grilles, screens,
   and smoke that goes where the air goes. Each piece takes z, the zone being built (see core.js). Feet everywhere. The list is at the bottom. */
(function(){
'use strict';
const T=typeof THREE==='undefined'?null:THREE,Rig=window.Rig,In=window.Inside,W=window.InsideWorlds&&window.InsideWorlds.hospital;if(!T||!Rig||!Rig.kit||!In||!In.parts||!W)return;
const P=In.parts,F=Rig.form,write=In.write,still=P.still,PI=Math.PI,clamp=(v,a,b)=>v<a?a:v>b?b:v,mix=(a,b,t)=>a+(b-a)*t;
/* Colors of the building. Few on purpose: each new one is another draw. */
const C={wall:['drywall',{color:'#e7e6de'}],panel:['plastic',{color:'#c8d2cd',rough:.55}],base:['rubber',{color:'#6d7a7c',rough:.6}],wood:['wood',{color:'#c39a68',axis:'x'}],white:['enamel',{color:'#eef1ef'}],gray:['plastic',{color:'#8e999d',rough:.5}],dark:['plastic',{color:'#2a3238',rough:.5}],sheet:['cloth',{color:'#eceeea'}],blue:['cloth',{color:'#7fa3b0'}],steel:'stainless'};

/* ---------- few draws ---------- */
/* Every plain color in a room is a spot on one small sheet of colors, so a hundred plastic, painted and rubber parts are one draw. */
const CELL=32,ink=new Uint8Array(CELL*CELL*4).fill(255),sheetT=new T.DataTexture(ink,CELL,CELL),spots=new Map();sheetT.colorSpace=T.SRGBColorSpace;sheetT.needsUpdate=true;
function spot(c){const id=c.getHexString();if(!spots.has(id)){const i=spots.size%(CELL*CELL);spots.set(id,[(i%CELL+.5)/CELL,((i/CELL|0)+.5)/CELL]);const n=parseInt(id,16);ink.set([n>>16,n>>8&255,n&255,255],i*4);sheetT.needsUpdate=true}return spots.get(id)}
const KIND={plastic:'hard',paint:'hard',enamel:'hard',powder:'hard',gloss:'hard',rubber:'soft',foam:'soft',paper:'soft',cloth:'soft',media:'soft',aluminum:'metal',steel:'metal',galv:'metal',stainless:'bright',chrome:'bright'},BASE={hard:['plastic',{color:'#ffffff',rough:.41}],soft:['cloth',{color:'#ffffff',rough:.92}],metal:['aluminum',{color:'#ffffff'}],bright:['stainless',{color:'#ffffff',rough:.24}]},pots=new Map();
function pot(kind,cast){const id=kind+cast;if(!pots.has(id)){const m=Rig.skin(...BASE[kind]),q=m.clone();q.onBeforeCompile=m.onBeforeCompile;q.customProgramCacheKey=m.customProgramCacheKey;q.map=sheetT;q.name='pot '+id;pots.set(id,q)}return pots.get(id)}
/** Run over a finished room: plain parts get the shared sheet, and small sets of copies become plain parts. */
function pool(root){
 const all=[];root.traverse(m=>{if(m.isMesh)all.push(m)});
 for(let m of all){const a=m.material;if(!a||Array.isArray(a)||!a.isMeshStandardMaterial)continue;
  if(m.isInstancedMesh&&!m.userData.keep){const t=(m.geometry.index?m.geometry.index.count:m.geometry.attributes.position.count)/3*m.count;if(t<5200){const l=[];for(let i=0;i<m.count;i++){const q=new T.Matrix4();m.getMatrixAt(i,q);l.push([m.geometry,q])}const n=new T.Mesh(F.merge(l),a);n.position.copy(m.position);n.quaternion.copy(m.quaternion);n.scale.copy(m.scale);n.castShadow=m.castShadow;n.receiveShadow=true;m.parent.add(n);m.parent.remove(m);m.dispose();m=n}}
  const k=KIND[a.name];if(!k||a.map||a.transparent||a.alphaMap||m.isInstancedMesh||a.emissive.r+a.emissive.g+a.emissive.b>.001||a.side!==T.FrontSide)continue;const [u,v]=spot(a.color),g=m.geometry.clone(),n=g.attributes.position.count,w=new Float32Array(n*2);for(let i=0;i<n;i++){w[i*2]=u;w[i*2+1]=v}g.setAttribute('uv',new T.BufferAttribute(w,2));m.geometry=g;m.material=pot(k,m.castShadow)}
 return root}
const kit=In.kit;

/* ---------- floors ---------- */
const vin=new Map();
/** Sheet floor: a color of its own, and how much of the room it shows. lift is for a strip that lies on another floor. */
function vinyl(color,{shine=.6,rough=.26,lift=0,kind='slab'}={}){
 const id=[color,shine,rough,lift,kind].join();if(vin.has(id))return vin.get(id);const b=P.floorMat(kind,lift),m=b.clone();m.color.set(color);m.roughness=rough;
 m.onBeforeCompile=s=>{b.onBeforeCompile(s);s.fragmentShader=s.fragmentShader.replace(/(\.045\+)[\d.]+(\*f)/,`$1${shine.toFixed(3)}$2`).replace('seam*0.4500','seam*0.1500')};m.customProgramCacheKey=()=>b.customProgramCacheKey()+shine;vin.set(id,m);return m}
function lay(z,color,x0,x1,z0,z1,y=0,o={}){const m=still(new T.Mesh(new T.PlaneGeometry(x1-x0,z1-z0).rotateX(-PI/2),vinyl(color,o)));m.position.set((x0+x1)/2,y,(z0+z1)/2);z.g.add(m);return m}
/** A floor with a colored edge, the way sheet floors are cut in. */
function sheet(z,b,y,color,edge,w=.75){lay(z,color,b[0],b[1],b[2],b[3],y);const o={lift:2};if(!edge)return;lay(z,edge,b[0],b[1],b[2],b[2]+w,y,o);lay(z,edge,b[0],b[1],b[3]-w,b[3],y,o);lay(z,edge,b[0],b[0]+w,b[2]+w,b[3]-w,y,o);lay(z,edge,b[1]-w,b[1],b[2]+w,b[3]-w,y,o)}
/** Sun through a window, lying on the floor. The bars of the window show in it. */
let sunTex=null;
function sun(z,x,q,w,o={}){
 if(!sunTex){const c=document.createElement('canvas');c.width=256;c.height=128;const g=c.getContext('2d');g.fillStyle='#000';g.fillRect(0,0,256,128);g.filter='blur(3px)';g.fillStyle='#fff';for(let i=0;i<2;i++)g.fillRect(12+i*118,12,108,104);sunTex=new T.CanvasTexture(c);sunTex.colorSpace=T.SRGBColorSpace}
 const y=(o.y||0)+.012,a=o.sill||2.3,b=o.head||8.9,dx=.62,dz=o.dz||.78,g=new T.BufferGeometry(),p=[];for(const [u,v] of [[0,1],[1,1],[1,0],[0,0]]){const h=v?a:b;p.push(x-w/2+u*w+h*dx,y,q+h*dz)}
 g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute([0,1,1,1,1,0,0,0],2));g.setAttribute('normal',new T.Float32BufferAttribute([0,1,0,0,1,0,0,1,0,0,1,0],3));g.setIndex([0,2,1,0,3,2]);
 if(!sun.m)sun.m=new T.MeshBasicMaterial({map:sunTex,color:new T.Color(.62,.5,.34),blending:T.AdditiveBlending,transparent:true,depthWrite:false,side:T.DoubleSide});const m=new T.Mesh(g,sun.m);m.castShadow=false;z.g.add(m);return m}

/* ---------- walls ---------- */
/** Dress the walls of a room: a tough panel up to `wain`, a rubber base, and a hand rail. Follows the wall pieces, so doors stay clear. */
function dress(z,b,{y=0,wain=3,rail=true,panel=C.panel,base=C.base,wood=C.wood,skip=()=>false}={}){
 const k=z.k,put=(l,h,t,m,cx,cy,cz,X,r)=>still(k.add(r?F.box(X?l:t,h,X?t:l,r):new T.BoxGeometry(X?l:t,h,X?t:l),m,cx,cy,cz)),hold=[];
 for(const q of z.N.walk.place.bits){if(q.seg||q.skin&&q.skin!=='white'||Math.abs(q.y0-y)>.02||q.y1-q.y0<3)continue;const X=q.x1-q.x0>q.z1-q.z0,c=X?(q.z0+q.z1)/2:(q.x0+q.x1)/2,[lo,hi,A,B]=X?[b[2],b[3],b[0],b[1]]:[b[0],b[1],b[2],b[3]];
  const s=Math.abs(c-lo)<.6?1:Math.abs(c-hi)<.6?-1:0;if(!s)continue;const f=s>0?(X?q.z1:q.x1):(X?q.z0:q.x0),u=Math.max(X?q.x0:q.z0,A),v=Math.min(X?q.x1:q.z1,B),l=v-u,m=(u+v)/2;if(l<.12||skip(m,f,X,s))continue;const at=(o,h)=>X?[m,h,f+s*o]:[f+s*o,h,m];
  if(wain){let r=[[u,v,y,y+wain]];for(const w of In.hosp.WINS||[]){if((w.along==='x')!==X||Math.abs((X?w.at[1]:w.at[0])-c)>.7)continue;const o=X?w.at[0]:w.at[1],a=o-w.w/2,e=o+w.w/2,t=w.y+w.h;r=r.flatMap(p=>{const f=Math.max(p[0],a),g=Math.min(p[1],e),d=Math.max(p[2],w.y),j=Math.min(p[3],t);return f>=g||d>=j?[p]:[[p[0],f,p[2],p[3]],[g,p[1],p[2],p[3]],[f,g,p[2],d],[f,g,j,p[3]]].filter(q=>q[1]-q[0]>.02&&q[3]-q[2]>.02)})}
   for(const [a,e,lo2,hi2] of r){const n=(a+e)/2,h=(lo2+hi2)/2;put(e-a,hi2-lo2,.05,panel,...(X?[n,h,f+s*.025]:[f+s*.025,h,n]),X)}}
  if(base)put(l,.36,.05,base,...at(.055,y+.18),X);
  if(rail&&l>1.4){const e=l-.3;put(e,.42,.1,wood,...at(.27,y+2.94),X,.045);put(e,.1,.09,'aluminum',...at(.2,y+2.76),X);const n=Math.max(2,Math.round(e/4)+1);for(let i=0;i<n;i++){const w=u+.4+i*(l-.8)/(n-1);hold.push(X?[w,y+2.9,f+s*.13]:[f+s*.13,y+2.9,w])}}}
 if(hold.length)still(k.many('aluminum',new T.BoxGeometry(.16,.2,.2),hold))}

/** A soft shade on the floor under a thing. Rooms lit from all over the ceiling have these and no hard shadows. */
let shade=null;
function soft(z,x,y,q,w,l,a=.42,turn=0){if(!shade){const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');g.filter='blur(13px)';g.fillStyle='#fff';g.fillRect(27,27,74,74);const t=new T.CanvasTexture(c);shade=t}
 const m=new T.Mesh(new T.PlaneGeometry(w*1.72,l*1.72).rotateX(-PI/2),Rig.skin('plastic',{color:'#0a1418',rough:1,alphaMap:shade,transparent:true,opacity:a,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-8,envMapIntensity:0,name:'shade'+a}));m.position.set(x,y+.012,q);m.rotation.y=turn;m.userData.keep=true;m.castShadow=false;m.renderOrder=1;z.g.add(m);return m}

/* ---------- light ---------- */
const lens=Rig.skin('plastic',{color:'#ffffff',rough:.6,glow:'#fff7ec',emissiveIntensity:1.75}),spare=Rig.skin('plastic',{color:'#fffdf8',rough:.6,glow:'#ffeed2',emissiveIntensity:1.75}),warm=Rig.skin('plastic',{color:'#fff3e0',rough:.6,glow:'#ffd9a6',emissiveIntensity:.9});   // warm: low light set in wood
/** Flat lights that lie in the ceiling grid. list: [x,z]. Every third stays on when the power fails. o.y is the ceiling. */
function panels(z,list,o={}){
 const {w=2,l=4,y,every=1,power=26,far=24,color='#fff4e6',keep=i=>i%3===0}=o,k=z.k,put=(m,g,a,d)=>a.length&&still(k.many(m,g,a.map(p=>[p[0],y-d,p[1]])));
 put(['paint',{color:'#e9ecec',coat:undefined}],F.box(w,.07,l,.02),list,.03);put(lens,new T.BoxGeometry(w-.26,.03,l-.26),list.filter((_,i)=>!keep(i)),.075);put(spare,new T.BoxGeometry(w-.26,.03,l-.26),list.filter((_,i)=>keep(i)),.075);
 list.forEach((p,i)=>{if(i%every===0)z.lamp(p[0],y-.5,p[1],{power,far,color,dim:()=>keep(i)?z.N.st.keep??1:z.N.st.dim??1})})}
/** Lights for a power cut: v is the normal circuit, e the few on emergency power. */
const dim=(v,e=1)=>{lens.emissiveIntensity=1.75*v+.012;spare.emissiveIntensity=1.75*e+.012;warm.emissiveIntensity=.9*v+.008};

/** What you see from an upstairs window: sky, a town, trees. A painted picture that stands some way behind the glass, so it moves as you walk. The horizon is level with your eyes. */
let town=null;
function view(z,x,y,q,rot,w=44,h=24){
 if(!town){const c=document.createElement('canvas');c.width=1536;c.height=840;const g=c.getContext('2d'),W2=1536,H2=840,hz=H2*.5,R=P.hash;let l=g.createLinearGradient(0,0,0,hz);l.addColorStop(0,'#6ea7da');l.addColorStop(.7,'#bcd8ec');l.addColorStop(1,'#eef3f3');g.fillStyle=l;g.fillRect(0,0,W2,hz+4);
  g.filter='blur(9px)';for(let i=0;i<46;i++){const cx=R(i,1)*W2,cy=hz*(.12+R(i>>2,2)*.62)+R(i,3)*26,r=26+R(i,4)*70;g.fillStyle=`rgba(255,255,255,${.12+R(i,5)*.22})`;g.beginPath();g.ellipse((i>>2)*133+R(i,1)*170,cy,r*1.7,r*.42,0,0,7);g.fill()}
  g.filter='blur(3px)';for(const [k,col,a] of [[0,'#a9bfca',34],[1,'#8fa9ad',22]]){g.fillStyle=col;g.beginPath();g.moveTo(0,hz+6);for(let i=0;i<=48;i++)g.lineTo(i*32,hz-a*(.35+.65*Math.abs(Math.sin(i*.23+k*2)*Math.cos(i*.11+k))));g.lineTo(W2,hz+6);g.fill()}
  l=g.createLinearGradient(0,hz,0,H2);l.addColorStop(0,'#8fa88a');l.addColorStop(.3,'#6f9160');l.addColorStop(1,'#58784c');g.filter='none';g.fillStyle=l;g.fillRect(0,hz,W2,H2-hz);
  // Houses and low blocks, then rows of trees that get larger as they come nearer, then a street and a car park.
  for(let i=0;i<26;i++){const X=i*61+R(i,11)*30,bw=30+R(i,12)*46,bh=16+R(i,13)*40,by=hz+8+R(i,14)*10;g.fillStyle=['#cbbca8','#b9a79a','#d6d2c8','#a9b2b8','#c4a58d'][i%5];g.fillRect(X,by-bh,bw,bh);g.fillStyle=['#7b5a4c','#5e6870','#8a8f92'][i%3];if(i%3)g.fillRect(X-2,by-bh-5,bw+4,6);else{g.beginPath();g.moveTo(X-4,by-bh);g.lineTo(X+bw/2,by-bh-15);g.lineTo(X+bw+4,by-bh);g.fill()}g.fillStyle='rgba(50,66,80,.65)';for(let a=5;a<bw-7;a+=11)for(let b=7;b<bh-8;b+=12)g.fillRect(X+a,by-bh+b,5,6)}
  for(const [n,y0,s,cols] of [[90,14,9,['#5d7c55','#6b8b5e','#51704d']],[60,40,17,['#4e6f45','#5f8350','#466541']],[34,96,34,['#476a3c','#567c45','#3d5e36']]])for(let i=0;i<n;i++){const X=(i+R(i,n))*W2/n,Y=hz+y0+R(i,n+1)*y0*.3;for(let j=0;j<5;j++){g.fillStyle=cols[(i+j)%3];g.globalAlpha=.9;g.beginPath();g.arc(X+(R(i,j+20)-.5)*s*1.5,Y-(j*.34)*s-(R(i,j+30))*s*.3,s*(.75-j*.07),0,7);g.fill()}g.globalAlpha=1}
  g.fillStyle='#7d8385';g.beginPath();g.moveTo(0,hz+150);g.lineTo(W2,hz+122);g.lineTo(W2,hz+178);g.lineTo(0,hz+212);g.fill();g.strokeStyle='#e8e4d4';g.lineWidth=3;g.setLineDash([26,20]);g.beginPath();g.moveTo(0,hz+181);g.lineTo(W2,hz+150);g.stroke();g.setLineDash([]);
  for(let i=0;i<15;i++){const X=i*104+R(i,41)*40,Y=hz+240+R(i%3,42)*20;g.fillStyle='rgba(20,30,28,.3)';g.fillRect(X-2,Y+17,62,8);g.fillStyle=['#c9ced1','#33516b','#8d2f2a','#e6e6e2','#4a5256'][i%5];g.beginPath();g.roundRect(X,Y,58,19,7);g.fill();g.beginPath();g.roundRect(X+12,Y-11,34,14,6);g.fill();g.fillStyle='#26333c';g.fillRect(X+16,Y-8,26,8)}
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;town=new T.MeshBasicMaterial({map:t,color:new T.Color(1.35,1.35,1.35)})}
 const m=new T.Mesh(new T.PlaneGeometry(w,h),town);m.position.set(x,y,q);m.rotation.set(...rot);m.userData.keep=true;z.g.add(m);return m}

/* ---------- grilles ---------- */
/** Air outlet in a ceiling, two feet square: square cones, one inside the other. */
function diffuser(z,x,y,q,s=2,o={}){const k=z.k.at(x,y,q,o.rot),m=o.skin||C.white,at=[];k.box(m,s,.06,s,0,-.02,0,{r:.01});for(let i=0;i<4;i++){const r=s/2-.1-i*s*.115,h=-.1-(3-i)*.012;for(let j=0;j<4;j++){const a=j*PI/2;at.push([Math.sin(a)*r,h,Math.cos(a)*r,0,a,0,r*2])}}const b=new T.BoxGeometry(1,.025,.17).rotateX(.62);k.many(m,b,at);k.box(C.dark,s*.86,.01,s*.86,0,-.052,0)}
/** Return or exhaust grille: a frame and slats. Local +z faces the room. */
function grille(z,w,h,x,y,q,rot,o={}){const k=z.k.at(x,y,q,rot),m=o.skin||C.white,n=Math.max(4,Math.round(h/.16)),at=[];for(const s of [-1,1]){k.box(m,.12,h,.09,s*(w/2-.06),0,.03,{r:.015});k.box(m,w,.12,.09,0,s*(h/2-.06),.03,{r:.015})}k.box(C.dark,w-.12,h-.12,.01,0,0,0);for(let i=0;i<n;i++)at.push([0,-h/2+.12+(i+.5)*(h-.24)/n,.035]);k.many(m,new T.BoxGeometry(w-.2,.018,.1).rotateX(.7),at);return k}

/* ---------- screens ---------- */
/** A thin screen on a wall or an arm. Local +z faces the reader. */
function screen(z,w,h,x,y,q,rot,draw,o={}){const k=z.k.at(x,y,q,rot);k.box(o.case||C.dark,w+.1,h+.1,.12,0,0,-.065,{r:.03});return z.sign(w,h,0,0,.002,draw,{to:k,mat:'glow',px:o.px||110,live:o.live})}
/** The small screen beside a door that watches room pressure. get(d,o,st) gives {pa,ok,name}. */
function pmon(z,x,y,q,rot,get){const k=z.k.at(x,y,q,rot);k.box(C.white,.92,1.24,.16,0,0,.06,{r:.05});k.box(C.dark,.72,.72,.02,0,.16,.142,{r:.01});
 const s=z.sign(.66,.66,0,.16,.158,(g,w,h)=>{const N=z.N,v=get(N.d,N.o,N.st),ok=v.ok&&!N.st.horn&&!N.st.dark;g.fillStyle=N.st.dark?'#10161a':ok?'#0f7a45':'#b3261c';g.fillRect(0,0,w,h);if(N.st.dark){write(g,'ON BATTERY',w/2,h*.5,h*.12,'#ffb84d',{at:.5});return}write(g,v.name,w/2,h*.14,h*.12,'#fff',{at:.5,max:w*.92});write(g,W.inw(v.pa).replace(' in.',''),w/2,h*.47,h*.27,'#fff',{at:.5,weight:800,max:w*.94});write(g,'inch of water',w/2,h*.67,h*.1,'#e9f6ee',{at:.5});write(g,ok?'NORMAL':'ALARM',w/2,h*.86,h*.16,'#fff',{at:.5,weight:850})},{to:k,mat:'glow',px:200,live:true});
 for(const e of [-1,0,1])k.cyl(C.gray,.075,.04,e*.22,-.42,.15,{axis:'z',seg:12});return s}
/** A wall control with an arrow that shows which way the room leaks. set(d) gives 'pos', 'neu' or 'neg'. */
function control(z,x,y,q,rot,set){const k=z.k.at(x,y,q,rot);k.box(C.white,.8,1.1,.18,0,0,.08,{r:.05});z.sign(.66,.52,0,.2,.176,(g,w,h)=>{const s=set(z.N.d);g.fillStyle='#10222e';g.fillRect(0,0,w,h);write(g,'ROOM',w*.24,h*.24,h*.17,'#cfe3ee',{at:.5});write(g,'HALL',w*.78,h*.24,h*.17,'#cfe3ee',{at:.5});g.strokeStyle=g.fillStyle=s==='neu'?'#ffb84d':'#66e3a4';g.lineWidth=h*.09;g.beginPath();const y0=h*.64;if(s==='neu'){g.moveTo(w*.3,y0);g.lineTo(w*.7,y0);g.stroke();return}const a=s==='pos'?w*.2:w*.8,b=s==='pos'?w*.8:w*.2,e=Math.sign(b-a);g.moveTo(a,y0);g.lineTo(b-e*w*.1,y0);g.stroke();g.beginPath();g.moveTo(b,y0);g.lineTo(b-e*w*.16,y0-h*.16);g.lineTo(b-e*w*.16,y0+h*.16);g.fill()},{to:k,mat:'glow',px:200,live:true});for(const e of [-1,1])k.box(C.gray,.24,.16,.05,e*.17,-.32,.175,{r:.03})}

/* ---------- furniture ---------- */
/** A hospital bed. The head end is at local +z. */
function bed(z,x,y,q,turn=0,o={}){
 const k=z.k.at(x,y,q,[0,turn,0]),up=o.up??.52,m=C.gray,w=['plastic',{color:'#dfe4e3',rough:.4}],at=[];
 k.box(m,2.1,.2,5.6,0,.68,-.1,{r:.05});for(const s of [-1,1])for(const e of [-1,1]){k.cyl(C.dark,.22,.13,s*1.08,.22,e*2.6-.1,{axis:'x',bevel:.03,seg:18});k.box(m,.2,.36,.3,s*1.08,.5,e*2.6-.1,{r:.05})}for(const e of [-1.3,1.1])k.box(m,.42,1.1,.42,0,1.25,e,{r:.06});
 k.box(w,3,.16,4.3,0,1.86,-1.3,{r:.05});k.box(C.sheet,2.9,.5,4.35,0,2.18,-1.32,{r:.16,s:3});if(o.blanket!==false){k.box(C.blue,3.06,.16,3,0,2.42,-1.85,{r:.07,s:3});k.box(C.blue,.09,.5,3,1.52,2.2,-1.85,{r:.03});k.box(C.blue,.09,.5,3,-1.52,2.2,-1.85,{r:.03})}
 const h=k.at(0,1.86,.86,[-up,0,0]);h.box(w,3,.16,2.7,0,0,1.35,{r:.05});h.box(C.sheet,2.9,.5,2.72,0,.32,1.32,{r:.16,s:3});h.box(C.sheet,2,.42,1.15,0,.72,2.02,{r:.19,s:4});
 const rail=[[-.95,0,.2],[.95,0,.2],[.8,1.05,.28],[-.8,1.05,.28]],hole=[[[-.62,.42,.1],[-.1,.42,.1],[-.1,.82,.1],[-.55,.82,.1]],[[.1,.42,.1],[.62,.42,.1],[.55,.82,.1],[.1,.82,.1]]];for(const s of [-1,1])for(const e of [-1.35,1.5]){k.plate(w,rail,.1,s*1.68,1.72+(e>0?.25:0),e,{rot:[0,PI/2,0],holes:hole,bevel:.02});k.box(m,.12,.5,.5,s*1.6,1.6,e,{r:.03})}
 const end=[[-1.6,0,.15],[1.6,0,.15],[1.5,1.6,.4],[-1.5,1.6,.4]];k.plate(w,end,.13,0,1.55,3.5,{bevel:.03});k.plate(w,end.map(p=>[p[0],p[1]*.8,p[2]]),.13,0,1.3,-3.62,{bevel:.03});k.box(C.wood,2.3,.7,.03,0,2.4,3.41,{r:.02});k.box(C.wood,2.3,.55,.03,0,2,-3.71,{r:.02});
 if(o.dummy){const s=['plastic',{color:'#c9a184',rough:.55}],d=h;d.ball(s,.36,0,1.2,1.92,{seg:22});d.cyl(s,.17,.4,0,.98,1.5,{axis:'z'});d.box(['cloth',{color:'#a9c6cf'}],1.45,.62,1.7,0,.74,.6,{r:.28,s:4});for(const e of [-1,1]){k.box(['cloth',{color:'#a9c6cf'}],.36,.36,1.1,e*.86,2.72,.5,{r:.16,s:3});k.box(s,.27,.25,1,e*.84,2.62,-.45,{r:.11,s:3})}d.ball(C.dark,.05,-.12,1.36,2.2,{seg:8});d.ball(C.dark,.05,.12,1.36,2.2,{seg:8});d.box(['plastic',{color:'#7a4b3a'}],.18,.04,.03,0,1.22,2.28-.02,{r:.01})}
 return k}
/** The wall behind a bed: wood panel, gas outlets, red outlets on emergency power, a reading light and a monitor. Local +z faces the bed. */
function headwall(z,x,y,q,rot,o={}){
 const w=o.w||7,k=z.k.at(x,y,q,rot);k.box(C.wood,w,4.4,.16,0,4.1,.06,{r:.02});k.box('aluminum',w,.86,.3,0,4.5,.18,{r:.04});k.box(lens,w*.56,.05,.12,0,4.96,.24);k.box('aluminum',w*.6,.1,.22,0,5.02,.24,{r:.03});
 [['OXYGEN','#3f8f4a','#fff'],['VACUUM','#f1f3f1','#1c2b36'],['AIR','#e8c63a','#1c2b36'],['VACUUM','#f1f3f1','#1c2b36'],['OXYGEN','#3f8f4a','#fff']].forEach(([t,c,i],n)=>{const X=-w*.36+(n>2?w*.42:0)+n*.56;z.sign(.44,.5,X,4.52,.334,(g,W2,H)=>{g.fillStyle=c;g.fillRect(0,0,W2,H);write(g,t,W2/2,H*.18,H*.17,i,{at:.5,max:W2*.9})},{to:k,px:120});k.cyl('chrome',.1,.09,X,4.43,.36,{axis:'z',bevel:.02,seg:16});k.cyl(C.dark,.045,.02,X,4.43,.41,{axis:'z',seg:12})});
 k.cyl(['plastic',{color:'#46a457'}],.08,.28,-w*.36,4.16,.44);k.cyl(['glass',{clear:.3}],.09,.52,-w*.36,4.56,.52);k.wire(['rubber',{color:'#7fc08d'}],[[-w*.36,4.02,.46],[-w*.33,3.2,.5],[-w*.2,2.9,.8],[-.6,3.3,1.2]],.03);
 for(const [X,c] of [[.05,'#b3271e'],[.55,'#b3271e'],[w*.42,'#eceeea']]){k.box(['plastic',{color:c}],.38,.56,.05,X,4.5,.345,{r:.02});for(const e of [-.13,.13])k.box(C.dark,.17,.1,.01,X,4.5+e,.372)}
 if(o.monitor!==false){k.box('aluminum',.14,.14,.9,w*.34,6.2,.5,{r:.04})}
 return k}
/** What a bedside monitor shows. Practice numbers for a practice dummy. */
function vitals(g,w,h){g.fillStyle='#071016';g.fillRect(0,0,w,h);const line=(y,c,f)=>{g.strokeStyle=c;g.lineWidth=h*.012;g.beginPath();for(let i=0;i<=120;i++){const u=i/120,v=f(u*6%1);i?g.lineTo(w*(.03+u*.62),h*(y-v*.12)):g.moveTo(w*.03,h*(y-v*.12))}g.stroke()};
 line(.26,'#59f08c',u=>u<.1?Math.sin(u*31)*.12:u<.16?-.1:u<.2?1:u<.24?-.25:u<.45?Math.sin((u-.24)*15)*.2:0);line(.52,'#5ccff5',u=>Math.sin(u*PI)*.8*(1-u*.5));line(.78,'#f3df57',u=>Math.sin(u*PI)*.6);
 [['72','#59f08c',.22,'HEART'],['98','#5ccff5',.48,'OXYGEN %'],['14','#f3df57',.74,'BREATHS']].forEach(([t,c,y,n])=>{write(g,n,w*.7,h*(y-.12),h*.055,c,{weight:600});write(g,t,w*.7,h*y,h*.17,c,{weight:800})});write(g,'PRACTICE MODE',w*.03,h*.94,h*.055,'#8fa3ae')}
/** A cart on wheels with drawers. The drawers face local +z. */
function cart(z,x,y,q,turn,o={}){const {w=2,h=3,d=1.6,color='#c6d3d6',n=4,top='stainless'}=o,k=z.k.at(x,y,q,[0,turn,0]),m=['paint',{color,rough:.4}];k.box(m,w,h-.6,d,0,(h-.6)/2+.45,0,{r:.05});for(let i=0;i<n;i++){const e=(h-.72)/n,Y=.52+(i+.5)*e;k.box(['paint',{color:o.front||color,rough:.35}],w-.12,e-.05,.04,0,Y,d/2+.02,{r:.015});k.box('aluminum',w*.5,.05,.07,0,Y+e*.28,d/2+.07,{r:.02})}k.box(top,w+.08,.07,d+.08,0,h-.11,0,{r:.025});k.tube('stainless',[[-w/2-.02,h-.5,-d*.3],[-w/2-.3,h-.3,-d*.3],[-w/2-.3,h-.3,d*.3],[-w/2-.02,h-.5,d*.3]],.045,{bend:.12,seg:8});
 for(const a of [-1,1])for(const b of [-1,1])k.cyl(C.dark,.2,.12,a*(w/2-.18),.2,b*(d/2-.2),{axis:'x',bevel:.03,seg:16});return k}
/** Hand gel by a door. */
function gel(z,x,y,q,rot){const k=z.k.at(x,y,q,rot);k.box(C.white,.42,.86,.34,0,0,.16,{r:.08,s:3});k.box(['plastic',{color:'#9fd4e3',rough:.2}],.26,.34,.02,0,.06,.335,{r:.01});k.box(C.gray,.46,.05,.42,0,-.62,.2,{r:.02})}
/** Three boxes of gloves in a rack. */
function gloves(z,x,y,q,rot){const k=z.k.at(x,y,q,rot);k.box('aluminum',.95,1.5,.05,0,0,.02,{r:.01});['#5b8fc0','#7d6bb0','#5b8fc0'].forEach((c,i)=>{k.box(['paper',{color:c}],.86,.42,.36,0,-.5+i*.5,.22,{r:.02});k.box(C.white,.4,.1,.02,0,-.5+i*.5,.405,{r:.01})})}
/** A row of seats with wood arms. */
function seats(z,x,y,q,turn,n,color='#5f8790'){const k=z.k.at(x,y,q,[0,turn,0]),w=2.1;k.box('aluminum',n*w,.12,.2,0,1,.1,{r:.03});for(let i=0;i<n;i++){const X=(i-(n-1)/2)*w;k.box(['cloth',{color}],w-.22,.32,1.8,X,1.42,.1,{r:.12,s:3});k.box(['cloth',{color}],w-.22,1.7,.26,X,2.4,-.8,{r:.11,s:3,rot:[-.16,0,0]})}for(let i=0;i<=n;i++){const X=(i-n/2)*w;k.box(C.wood,.14,.1,1.7,X,2.2,.1,{r:.04});k.box('aluminum',.1,2.1,.12,X,1.1,.75,{r:.02});k.box('aluminum',.1,2.1,.12,X,1.1,-.6,{r:.02})}return k}
/** A potted plant with long leaves. */
function plant(z,x,y,q,h=5.5,s=1){const k=z.k,g=[];k.lathe(['plastic',{color:'#d9d6cd',rough:.7}],[[0,0],[.75*s,0,.05],[1.1*s,1.7,.06],[.98*s,1.7],[.9*s,1.5],[0,1.5]],x,y,q);for(let i=0;i<26;i++){const a=i*2.4,l=h*(.5+.5*P.hash(i,3))*.72,b=.35+P.hash(i,5)*.6,L=F.box(.34,.02,l,.008);const p=L.attributes.position;for(let j=0;j<p.count;j++){const t=p.getZ(j)/l+.5,w=Math.sin(PI*Math.min(1,t*.94+.04));p.setXYZ(j,p.getX(j)*w,p.getY(j)+Math.sin(t*1.9)*l*.52*(1.2-b*.5),t*l*b)}L.computeVertexNormals();g.push([L,new T.Matrix4().makeRotationY(a).setPosition(x+Math.sin(a)*.12,y+1.4+P.hash(i,2)*.8,q+Math.cos(a)*.12)])}k.add(F.merge(g),['cloth',{color:'#41683e',rough:.7}],0,0,0)}

/* ---------- smoke ---------- */
const VS=`attribute vec4 at;attribute vec3 xt;varying vec2 q;varying vec3 s;varying float f;void main(){vec4 c=viewMatrix*vec4(at.xyz,1.);float a=cos(xt.z),b=sin(xt.z);q=position.xy;c.xy+=mat2(a,b,-b,a)*position.xy*at.w;s=xt;f=smoothstep(.35,1.5,-c.z);gl_Position=projectionMatrix*c;}`,
 FS=`varying vec2 q;varying vec3 s;varying float f;uniform sampler2D n;uniform vec3 ink;void main(){float l=length(q);if(l>1.)discard;float g=texture2D(n,q*.13+vec2(s.x,s.x*1.7)).b*.62+texture2D(n,q*.37+vec2(s.x*2.3,s.x)).b*.38;float a=(1.-l*l)*(1.-l*l)*smoothstep(.26,.7,g+(1.-l)*.22)*s.y*f;if(a<.003)discard;gl_FragColor=vec4(ink*(.78+.44*g),a);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`;
/* Flow lines: the path the air takes, a ribbon at least two pixels wide with soft pulses that move along it at the speed of the air. Clean air is blue. It turns amber once it has passed somebody. */
const LVS=`attribute vec3 dir;attribute vec4 xt;uniform float H;varying vec3 s;varying float e;varying float f;void main(){vec4 A=projectionMatrix*viewMatrix*vec4(position,1.),B=projectionMatrix*viewMatrix*vec4(position+dir*.15,1.);vec2 k=vec2(projectionMatrix[1][1]/projectionMatrix[0][0],1.),t=(B.xy/max(B.w,.05)-A.xy/max(A.w,.05))*k;t/=max(length(t),1e-6);e=sign(xt.w);float w=max(.013*projectionMatrix[1][1]*H*.5/max(A.w,.05),1.2);A.xy+=vec2(-t.y,t.x)/k*w*2./H*A.w*e;s=xt.xyz;f=abs(xt.w)*smoothstep(.7,2.6,A.w)*step(.05,B.w);gl_Position=A;}`,
 LFS=`varying vec3 s;varying float e;varying float f;uniform vec3 ink;uniform vec3 used;uniform float t;uniform float k;uniform float P;void main(){float u=fract((s.x-t)/P+s.z),h=u*u*u*(1.-smoothstep(.93,1.,u)),a=(1.-e*e*e*e)*(.2+.8*h)*f*k;if(a<.004)discard;gl_FragColor=vec4(mix(ink,used,s.y),a);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`;
/** Smoke made of soft puffs. Each one is carried by vel(p,t,v,seed,now,i), so it shows the air the room really has.
    n: most at once. life: seconds. rate: a second. size: [new,old] in feet. src(p,i): where one starts. vel: fills v with feet a second. gone(p): true takes it away.
    Gives {on,burst(n,src),clear()}. With motion turned off it is run ahead and stands still, so the picture still shows where the air goes. */
function smoke(z,o){
 const n=o.n||160,life=o.life||5,[a0,a1]=o.size||[.08,.5],q=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(2,2)),at=new Float32Array(n*4),xt=new Float32Array(n*3),A=new T.InstancedBufferAttribute(at,4),X=new T.InstancedBufferAttribute(xt,3),pos=new Float32Array(n*3),age=new Float32Array(n).fill(1e9),old=new Float32Array(n),seed=new Float32Array(n),own=new Array(n),p=[0,0,0],v=[0,0,0];
 A.setUsage(T.DynamicDrawUsage);X.setUsage(T.DynamicDrawUsage);q.setAttribute('at',A);q.setAttribute('xt',X);q.instanceCount=n;   // copy() takes this from the plain square, which has none, and then nothing at all is drawn
 const m=new T.Mesh(q,new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{n:{value:Rig.noise()[0]},ink:{value:new T.Color(...(o.ink||[.86,.9,.94]))}},vertexShader:VS,fragmentShader:FS}));m.frustumCulled=false;m.renderOrder=o.order||6;m.userData.keep=true;m.visible=false;z.g.add(m);
 const S={on:false,mesh:m,alpha:o.alpha??.5,rate:o.rate||30,live:0,t:0,owe:0,clear(){age.fill(1e9);S.live=0;put()},burst(k,src,l){for(let i=0;i<n&&k>0;i++)if(age[i]>=old[i]){born(i,src||o.src,l);k--}S.live=1;if(z.N.calm())settle(.6)}};
 const born=(i,src,l)=>{seed[i]=Math.random();p[0]=p[1]=p[2]=0;src(p,i,S.t);pos.set(p,i*3);age[i]=0;old[i]=(l||life)*(.75+Math.random()*.5);own[i]=0};
 const go=dt=>{S.t+=dt;if(S.on){S.owe+=S.rate*dt;for(let i=0;i<n&&S.owe>=1;i++)if(age[i]>=old[i]){born(i,o.src);S.owe-=1}S.owe=Math.min(S.owe,1)}
  let c=0;for(let i=0;i<n;i++){if(age[i]>=old[i])continue;c++;age[i]+=dt;const j=i*3;p[0]=pos[j];p[1]=pos[j+1];p[2]=pos[j+2];v[0]=v[1]=v[2]=0;o.vel(p,age[i],v,seed[i],S.t);const u=o.turb??.12,s=seed[i]*40,w=S.t*1.3;pos[j]+=(v[0]+u*Math.sin(p[1]*2.3+s+w))*dt;pos[j+1]+=(v[1]+u*.7*Math.sin(p[2]*2.1+s*1.3+w*.9))*dt;pos[j+2]+=(v[2]+u*Math.cos(p[0]*2.2+s*.7+w*1.1))*dt;if(o.gone&&o.gone(p,age[i]))age[i]=1e9}S.live=c};
 const put=()=>{for(let i=0;i<n;i++){const u=age[i]/old[i],j=i*4,g=i*3;if(!(u<1)){at[j+3]=0;xt[g+1]=0;continue}at[j]=pos[g];at[j+1]=pos[g+1];at[j+2]=pos[g+2];at[j+3]=mix(a0,a1,Math.sqrt(u))*(.8+seed[i]*.4);xt[g]=seed[i];xt[g+1]=S.alpha*Math.min(1,u*9)*(1-u)*(o.fade?o.fade(pos,g,u):1);xt[g+2]=seed[i]*6.3+age[i]*(seed[i]-.5)*.7}A.needsUpdate=X.needsUpdate=true;m.visible=S.live>0};
 const settle=(k=1)=>{for(let i=0,e=Math.min(life*k,15)*16;i<e;i++)go(1/16);put()};   // 15 seconds are the most: haze that stays for good has a life without end
 S.set=on=>{if(on===S.on)return;S.on=on;if(on&&(z.N.calm()||o.ahead))settle(z.N.calm()?1.1:o.ahead);if(!on&&z.N.calm())S.clear()};
 z.tick(dt=>{if(!S.on&&!S.live)return;if(dt)go(dt*(o.speed||1));put()});return S}
/* The same lines every time, so they do not jump when they are drawn again. */
let dice=1;const rnd=()=>(dice=dice*16807%2147483647)/2147483647;
/** The air of a room, on show all the time unless the visitor turns it off. Follows vel() from n starting points and draws the paths.
    src, vel, gone: as for smoke. taint(p,i): true where the air gets used, so the line turns amber. fresh(p,i): 1 when it starts out used. every: seconds between pulses. */
function flow(z,o){
 const n=o.n||40,H=.08,max=Math.ceil((o.life||12)/H),q=new T.BufferGeometry(),u={t:{value:7},H:{value:700},k:{value:o.alpha??.85},P:{value:o.every||2.6},ink:{value:new T.Color(.05,.34,.86)},used:{value:new T.Color(1,.38,.03)}},m=new T.Mesh(q,new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:u,vertexShader:LVS,fragmentShader:LFS}));let was=null;
 m.frustumCulled=false;m.renderOrder=5;m.userData.keep=true;m.visible=false;z.g.add(m);
 const trace=()=>{const pos=[],dir=[],xt=[],id=[],p=[0,0,0],v=[0,0,0];dice=o.dice||4711;
  for(let i=0;i<n;i++){p[0]=p[1]=p[2]=0;o.src(p,i);const seed=rnd(),l=[];let used=o.fresh?o.fresh(p,i):0,own=used>0,last=null;
   for(let j=0,t=0;j<max;j++,t+=H){if(o.gone&&o.gone(p,t))break;if(own)used=Math.min(1,used+H*.9);else if(o.taint&&o.taint(p,i))own=true;if(!last||Math.hypot(p[0]-last[0],p[1]-last[1],p[2]-last[2])>.15)l.push(last=[p[0],p[1],p[2],t,used]);v[0]=v[1]=v[2]=0;o.vel(p,t,v,seed,0,i);for(let a=0;a<3;a++)p[a]+=v[a]*H}
   if(l.length<5)continue;for(let k=0;k<4;k++)for(let a=0;a<3;a++){let b=l[0][a];for(let j=1;j<l.length-1;j++){const c=l[j][a];l[j][a]=(b+2*c+l[j+1][a])/4;b=c}}
   const L=l.length,at=pos.length/3;for(let j=0;j<L;j++){const c=l[j],a=l[Math.max(0,j-1)],b=l[Math.min(L-1,j+1)],r=Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2])||1,e=Math.max(.002,Math.min(1,j/5,(L-1-j)/6));for(const s of [-1,1]){pos.push(c[0],c[1],c[2]);dir.push((b[0]-a[0])/r,(b[1]-a[1])/r,(b[2]-a[2])/r);xt.push(c[3],c[4],seed,s*e)}if(j)id.push(at+j*2-2,at+j*2-1,at+j*2,at+j*2-1,at+j*2+1,at+j*2)}}
  q.dispose();q.setAttribute('position',new T.Float32BufferAttribute(pos,3));q.setAttribute('dir',new T.Float32BufferAttribute(dir,3));q.setAttribute('xt',new T.Float32BufferAttribute(xt,4));q.setIndex(id);m.userData.none=!id.length;m.visible=!!id.length};
 z.live((d,r,st)=>{const on=!st.noair&&!st.dark;if(!on){m.visible=false;return}const s=[r.dpAii.toFixed(1),r.dpPe.toFixed(1),r.dpOr.toFixed(1),Math.round(r.flows.or/40),Math.round(r.flows.aii/20),d.peh,!!st.ret,!!st.lamp].join();if(s===was){m.visible=!m.userData.none;return}const again=was!==null;was=s;trace();if(again)setTimeout(()=>{if(m.parent&&In.now===z.N&&m.visible)trace()},1750)});   // once more when the lamp or the cart has come to rest
 z.tick(dt=>{if(!m.visible)return;u.t.value+=dt;u.H.value=In.gl.H||700});return{mesh:m,trace}}
/** Where a stroke starts when it leaves or enters by the crack under a door. s is the leak (see leak). side is -1 for a room on the hall side of the door. Off the map when nothing leaks. */
function crackSrc(p,x,q,half,s,side=-1){
 if(!s){p[1]=-9;return}const R=rnd;if(s*side<0){const a=(R()-.5)*2.7,r=.8+R()*3.4;p[0]=x+Math.sin(a)*r*1.15;p[1]=.08+R()*R()*1.9;p[2]=q+side*(.15+Math.cos(a)*r)}else{p[0]=x+(R()-.5)*2*half;p[1]=.05+R()*.08;p[2]=q+side*.12}}
/** Air drawn to a grille: speed falls with the square of the distance, as it does in a real room. Adds to v. */
function sink(v,p,g,q,near=.6){const x=g[0]-p[0],y=g[1]-p[1],w=g[2]-p[2],r=Math.max(near,Math.hypot(x,y,w)),s=q/(2*PI*r*r);v[0]+=x/r*s;v[1]+=y/r*s;v[2]+=w/r*s;return r}

/* ---------- doors ---------- */
const old=P.door,frame=(k,m,w,h,t)=>{for(const s of [-1,1])k.box(m,.22,h,t,s*(w/2-.01),h/2,0,{r:.025});k.box(m,w+.22,.22,t,0,h+.02,0,{r:.025})};
const OWN={
 entry:d=>old({...d,skin:'glass'}),care:d=>old({...d,skin:'wood'}),
 /** Two swinging leaves with tall windows and push plates. */
 pair(d){const g=new T.Group(),k=kit(g),{w,h}=d,lw=w/2-.13,lh=h-.14,m=['paint',{color:d.tint||'#4d7f92',rough:.45}],leaf=[];g.name='door '+d.id;frame(k,['aluminum',{color:'#5f6d75'}],w,h,.62);
  for(const s of [-1,1]){const l=new T.Group();l.userData.keep=true;l.position.x=s*(w/2-.11);g.add(l);const c=kit(l),X=-s*lw/2,W2=Math.min(1.3,lw*.42),H2=2.9,yb=3.5;c.box(m,lw,yb,.15,X,yb/2+.04,0,{r:.015});c.box(m,lw,lh-yb-H2,.15,X,(lh+yb+H2)/2+.04,0,{r:.015});for(const e of [-1,1])c.box(m,(lw-W2)/2,H2+.02,.15,X+e*(lw+W2)/4,yb+H2/2+.04,0,{r:.012});c.box(['glass',{clear:.12}],W2,H2,.05,X,yb+H2/2+.04,0).castShadow=false;
   for(const e of [-1,1]){c.box('stainless',lw-.1,1.1,.02,X,.62,e*.086,{r:.005});c.box('stainless',.42,1.4,.02,X-s*(lw/2-.36),4,e*.086,{r:.01})}leaf.push([l,s])}
  pool(g);Rig.fuse(g);return{g,set(o,side){for(const [l,s] of leaf)l.rotation.y=side*s*o*1.5}}},
 /** Elevator doors: two steel leaves that part in the middle. */
 lift(d){const g=new T.Group(),k=kit(g),{w,h}=d,leaf=[];g.name='door '+d.id;for(const s of [-1,1])k.box('stainless',.42,h+.2,.72,s*(w/2+.13),h/2+.1,0,{r:.03});k.box('stainless',w+.68,.46,.72,0,h+.22,0,{r:.03});k.box('aluminum',w,.03,.5,0,.012,0);
  for(const s of [-1,1]){const l=new T.Group();l.userData.keep=true;g.add(l);kit(l).box('stainless',w/2,h-.03,.09,0,h/2,0,{r:.012});leaf.push([l,s])}
  pool(g);Rig.fuse(g);const set=o=>{for(const [l,s] of leaf)l.position.x=s*(w/4+o*(w/2-.1))};set(0);return{g,set}},
 /** A thick, sealed door in the wall of an air handler, with a round window and two handles. */
 hatch(d){const g=new T.Group(),k=kit(g),{w,h}=d,l=new T.Group(),m=['enamel',{color:'#e6eae9'}],e2=w-.3;g.name='door '+d.id;frame(k,'aluminum',w,h,.46);k.box(C.dark,w-.1,.05,.3,0,.03,0);l.userData.keep=true;l.position.set(-w/2+.15,0,0);g.add(l);const c=kit(l);
  c.box(m,e2,h-.2,.24,e2/2,h/2,0,{r:.03});c.box(C.dark,e2-.06,h-.26,.28,e2/2,h/2,0,{r:.02});c.box(m,e2-.2,h-.4,.32,e2/2,h/2,0,{r:.03});for(const s of [-1,1]){c.cyl('aluminum',.5,.06,e2/2,h*.76,s*.17,{axis:'z',bevel:.02,seg:28});c.cyl(['glass',{clear:.5,color:'#27343c',rough:.08}],.41,.03,e2/2,h*.76,s*.195,{axis:'z',seg:28});for(const y of [h*.3,h*.56]){c.box(C.dark,.62,.13,.09,e2-.34,y,s*.27,{r:.04,rot:[0,0,s*.5]});c.cyl('aluminum',.09,.14,e2-.16,y,s*.2,{axis:'z',seg:14})}}
  pool(g);Rig.fuse(g);return{g,set(o,side){l.rotation.y=-side*o*1.55}}}};
P.door=d=>OWN[d.skin]?OWN[d.skin](d):old(d);

/* ---------- the walls of the whole building ---------- */
const OUT=['paint',{color:'#b7c0c5',rough:.5,coat:undefined}];
/** Every wall piece, with its windows cut in. skip: skins that somebody else draws. */
function shell(z,pl,wins,skip){const k=z.k;for(const b of pl.bits){if(b.seg||skip.includes(b.skin))continue;const X=b.x1-b.x0>b.z1-b.z0,c=X?(b.z0+b.z1)/2:(b.x0+b.x1)/2,t=X?b.z1-b.z0:b.x1-b.x0;let l=[[X?b.x0:b.z0,X?b.x1:b.z1,b.y0,b.y1]];
  for(const w of wins){if((w.along==='x')!==X||Math.abs((X?w.at[1]:w.at[0])-c)>.4)continue;const m=X?w.at[0]:w.at[1],a=m-w.w/2,e=m+w.w/2,y=w.y,u=w.y+w.h;l=l.flatMap(p=>{const f=Math.max(p[0],a),r=Math.min(p[1],e),d=Math.max(p[2],y),h=Math.min(p[3],u);if(f>=r||d>=h)return[p];return[[p[0],f,p[2],p[3]],[r,p[1],p[2],p[3]],[f,r,p[2],d],[f,r,h,p[3]]].filter(q=>q[1]-q[0]>.004&&q[3]-q[2]>.004)})}
  for(const [a,e,lo,hi] of l)still(k.add(new T.BoxGeometry(X?e-a:t,hi-lo,X?t:e-a),b.skin==='out'?OUT:C.wall,X?(a+e)/2:c,(lo+hi)/2,X?c:(a+e)/2))}
 for(const w of wins)P.pane(z,w)}

In.hosp={C,W,kit,pool,shell,vinyl,lay,sheet,sun,dress,panels,dim,lens,spare,warm,view,diffuser,grille,screen,pmon,control,bed,headwall,vitals,cart,gel,gloves,seats,plant,smoke,flow,rnd,crackSrc,soft,sink,frame,zones:{},clamp,mix};
})();
