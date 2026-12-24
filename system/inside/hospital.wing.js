/* Inside the hospital, part 3: the shell and the front of the building, the lobby and the front hall with its doors. */
(function(){
'use strict';
const T=typeof THREE==='undefined'?null:THREE,Rig=window.Rig,In=window.Inside,H=In&&In.hosp;if(!T||!H)return;
const {C,W,lay,sheet,sun,dress,panels,screen}=H,Z=H.zones,P=In.parts,F=Rig.form,write=In.write,PI=Math.PI,still=P.still,UP=W.UP,ROOF=W.ROOF;

/* ---------- the shell ---------- */
const HALLW=[-28,-8,20],WINS=[...HALLW.map(x=>({at:[x,-46],along:'x',w:10,h:6.6,y:2.3,bars:2})),{at:[35.2,-46],along:'x',w:11.6,h:9.7,y:.5,bars:3},{at:[63,-46],along:'x',w:15,h:9.7,y:.5,bars:4},...[-90,-60].map(x=>({at:[x,-46],along:'x',w:8,h:2.8,y:5.8,bars:2})),{at:[-78,-31],along:'x',w:7.2,h:3.1,y:4.3,bars:1},{at:[40.2,34],along:'x',w:12,h:6.2,y:UP+2.3,bars:3}];
H.WINS=WINS;
Z.walls={make(z){H.shell(z,z.N.walk.place,WINS,['pane','shaft','pent','casing','bank','lip'])}};

/** A rectangle of facing with holes cut in it. */
function facing(k,m,x0,x1,y0,y1,q,t,holes=[]){let l=[[x0,x1,y0,y1]];for(const h of holes)l=l.flatMap(r=>{const a=Math.max(r[0],h[0]),b=Math.min(r[1],h[1]),c=Math.max(r[2],h[2]),d=Math.min(r[3],h[3]);if(a>=b||c>=d)return[r];return[[r[0],a,r[2],r[3]],[b,r[1],r[2],r[3]],[a,b,r[2],c],[a,b,d,r[3]]].filter(p=>p[1]-p[0]>.01&&p[3]-p[2]>.01)});for(const [a,b,c,d] of l)still(k.add(new T.BoxGeometry(b-a,d-c,t),m,(a+b)/2,(c+d)/2,q))}
H.facing=facing;

/* ---------- outside: the front of the building, its canopy, the drive and the lawn ---------- */
Z.site={paper:1024,make(z){
 const k=z.k,m1=['brick',{color:'#a5673f'}],m2=['paint',{color:'#e3e6e3',rough:.55,coat:undefined}],m3=['paint',{color:'#2f5d6b',coat:undefined}],hole=[-108.4,108.4,-46.5,46.5];
 P.floor(z,'lawn',-420,420,-420,420,-.06,[hole,[-420,420,-90,-70]]);P.floor(z,'road',-420,420,-90,-70,-.05);P.floor(z,'walk',30,66,-70,-46.5,-.04,[],1);P.floor(z,'walk',-112,120,-70,-64.4,-.045,[[30,66,-70,-64]],1);
 for(const q of [-69.9,-90.1])k.box('concrete',840,.5,.5,0,-.02,q,{r:.04});for(let x=-200;x<200;x+=16)still(k.box(['paint',{color:'#e8e6dc',coat:undefined}],8,.02,.35,x,-.036,-80,{r:.004}));
 // Brick below, light panels above, and a dark band at the roof.
 const cut=WINS.filter(w=>w.at[1]===-46).map(w=>[w.at[0]-w.w/2,w.at[0]+w.w/2,w.y,w.y+w.h]);cut.push([42.6,53.4,-1,9.4]);facing(k,m1,-108.5,108.5,-.1,13.4,-46.58,.36,cut);
 const up=[-90,-70,-50,-30,-10,10,30,50,70,90],hi=up.map(x=>[x-5,x+5,17.2,23.4]);facing(k,m2,-108.5,108.5,13.4,27.6,-46.52,.24,hi);still(k.many(['smoked',{clear:undefined,color:'#223844',rough:.07,metal:.25}],new T.BoxGeometry(10,6.2,.08),up.map(x=>[x,20.3,-46.44])));
 const bars=[];for(const x of up)for(const i of [-5,-1.7,1.7,5])bars.push([x+i,20.3,-46.6]);k.many(['aluminum',{color:'#aab4b9'}],new T.BoxGeometry(.18,6.3,.34),bars);k.box(['aluminum',{color:'#aab4b9'}],217.4,.5,.6,0,13.5,-46.7,{r:.05});k.box(m3,217.8,1.5,.7,0,28.1,-46.7,{r:.05});k.box(m2,217,2.6,.5,0,30.1,-46.4,{r:.04});k.box('aluminum',217.6,.16,.9,0,31.5,-46.3,{r:.03});
 // The canopy, so nobody waits in the rain.
 k.box(m3,28,1.3,18.6,48,12.3,-55.9,{r:.12});k.box(m2,27,.12,17.8,48,11.6,-55.9,{r:.02});for(const x of [36.4,59.6])for(const q of [-63.6])k.cyl('stainless',.36,11.6,x,5.8,q,{seg:24});for(const x of [40,48,56])for(const q of [-61,-55,-49.6])k.box(H.lens,1.5,.06,1.5,x,11.52,q,{r:.02});
 z.sign(15,1,48,12.32,-65.24,(g,w,h)=>{g.fillStyle='#2f5d6b';g.fillRect(0,0,w,h);write(g,'MAIN ENTRANCE',w/2,h*.54,h*.7,'#f4fbff',{at:.5,weight:800})},{rot:[0,PI,0],px:56});
 z.sign(34,3.4,-20,25.6,-46.68,(g,w,h)=>{g.fillStyle='#e3e6e3';g.fillRect(0,0,w,h);write(g,'FROSTLINE HOSPITAL',w/2,h*.54,h*.86,'#1d4a58',{at:.5,weight:800,max:w*.98})},{rot:[0,PI,0],px:26});
 z.sign(6.4,3.6,31.6,4.4,-62,(g,w,h)=>{g.fillStyle='#17465a';g.fillRect(0,0,w,h);write(g,'Opens next week',w/2,h*.34,h*.2,'#fff',{at:.5});write(g,'Today is test day.',w/2,h*.6,h*.13,'#bfe9f5',{at:.5});write(g,'Come in and try the rooms.',w/2,h*.79,h*.1,'#bfe9f5',{at:.5})},{rot:[0,PI,0],px:70});for(const x of [28.8,34.4])k.box('aluminum',.2,6,.2,x,3,-61.8,{r:.03});k.box('aluminum',6.6,3.8,.14,31.6,4.4,-61.9,{r:.03});
 k.many('stainless',F.cyl(.26,3,.04),[39,42.6,53.4,57].map(x=>[x,1.5,-67.4]));k.box('concrete',216,1,1.6,0,.2,-47.4,{r:.06});
 const hedge=[];for(let i=0;i<58;i++){const x=-105+i*3.65;if(x>26&&x<72)continue;hedge.push([x,.9,-49.6+P.hash(i)*.5,0,P.hash(i,2)*6,0,1.7+P.hash(i,3)*.5,1.2+P.hash(i,4)*.6,1.5])}k.many(['cloth',{color:'#466237',rough:1,grain:[2.4,2,.2,.8]}],new T.IcosahedronGeometry(1,2),hedge);
 P.trees(z,[[-92,-58,.8],[-58,-60,.95],[-26,-58,.8],[8,-60,.9],[92,-60,.95],[118,-54,1.1],[-130,-50,1.2],[-150,-110,1.4],[-96,-116,1.3],[-40,-112,1.2],[14,-118,1.4],[70,-112,1.3],[128,-116,1.5],[180,-100,1.4],[-60,92,1.4],[-14,84,1.2],[24,96,1.5],[52,80,1.1],[78,102,1.5],[112,88,1.3],[40,140,1.7],[4,150,1.6],[86,150,1.7]]);
 k.box(['foam',{color:'#7b7f80',rough:.95}],60,.3,11.6,40,UP+.1,40.4,{r:.02});k.box(m2,60,1.6,.6,40,UP+.8,46,{r:.05})}};

/* ---------- lobby ---------- */
/** The pressure map: a plan of the ground floor with an arrow at each door that points the way air leaks. */
function plan(g,w,h){
 const N=In.now,o=N.o,sx=w/196,ox=v=>(v+112)*sx,oz=v=>h*.2+(v+47)*sx*1.32,R=(n,b,c,t)=>{g.fillStyle=c;g.fillRect(ox(b[0]),oz(b[2]),(b[1]-b[0])*sx,(b[3]-b[2])*sx*1.32);g.strokeStyle='#e8f3f8';g.lineWidth=w*.0032;g.strokeRect(ox(b[0]),oz(b[2]),(b[1]-b[0])*sx,(b[3]-b[2])*sx*1.32);if(n)write(g,n,ox((b[0]+b[1])/2),oz(b[3]-3.4),w*(t||.019),'#fff',{at:.5,max:(b[1]-b[0])*sx*.94})};
 g.fillStyle='#0d2633';g.fillRect(0,0,w,h);write(g,'Which way does the air leak?',w*.025,h*.085,h*.078,'#fff');const col=(v,want)=>want>0?(v>=2.5?'#1f7a4d':'#8d3027'):v<=-2.5?'#1f7a4d':'#8d3027';
 R('',W.AT.surg,'#21475a');R('',W.AT.hall,'#2a566b');R('Lobby',[28,72,-46,-13],'#2a566b',.024);R('Operating 1',[-102,-72,-31,-1],col(o.dpOr,1));R('Operating 2',[-70,-40,-31,-1],col(o.dpOr,1));R('Protective',[-36,-16,-31,-11],col(o.dpPe,1),.017);R('Isolation 1',[-12,4,-31,-11],col(o.dpAii,-1),.016);R('Isolation 2',[8,24,-31,-11],col(o.dpAii,-1),.016);write(g,'Hall',ox(-2),oz(-40),w*.022,'#cfe6f0',{at:.5});write(g,'Surgery',ox(-73),oz(-40),w*.022,'#cfe6f0',{at:.5});
 for(const [x,v] of [[-87,o.dpOr],[-55,o.dpOr],[-26,o.dpPe],[-4,o.dpAii],[16,o.dpAii]]){const s=Math.abs(v)<.3?0:v>0?-1:1,y0=oz(-31),l=h*.085;g.strokeStyle=g.fillStyle=s?'#ffd35c':'#ff9a8c';g.lineWidth=w*.008;g.beginPath();if(!s){g.moveTo(ox(x)-l*.4,y0);g.lineTo(ox(x)+l*.4,y0);g.stroke()}else{g.moveTo(ox(x),y0-s*l*.8);g.lineTo(ox(x),y0+s*l*.35);g.stroke();g.beginPath();g.moveTo(ox(x),y0+s*l*.95);g.lineTo(ox(x)-l*.4,y0+s*l*.2);g.lineTo(ox(x)+l*.4,y0+s*l*.2);g.fill()}write(g,W.inw(v),ox(x)+w*.014,oz(-35.6),w*.0165,'#ffe9ad')}
 write(g,'Green passes the standard. Red does not. The numbers are inches of water, room against hall.',w*.025,h*.945,h*.043,'#a9c6d4')}
Z.lobby={paper:2048,make(z){
 const k=z.k,b=W.AT.lobby;lay(z,'#cdc8bd',28,72,-46,-13,0,{kind:'lobby',shine:.72,rough:.2});lay(z,'#6f8c90',42.2,53.8,-45.8,-37.2,.004,{kind:'carpet',shine:0,rough:1,lift:1});for(const q of [-37,-24.4])lay(z,'#9a7b56',30,70,q,q+.5,0,{lift:2,shine:.6});
 P.ceiling(z,28,72,-46,-13,11.4,{color:'#e6e7e3'});panels(z,[[34,-41],[34,-33],[34,-25],[34,-17],[62,-41],[62,-33],[62,-25],[62,-17],[48,-31],[48,-41.4]],{y:11.4,every:1,power:30,keep:i=>i%4===0});
 // A lowered wood ceiling over the desk, with warm lights in it.
 k.box(C.wood,16.6,.5,7.4,48,9.9,-22,{r:.05});const slat=[];for(let i=0;i<26;i++)slat.push([48-8+i*.64,9.52,-22]);k.many(C.wood,new T.BoxGeometry(.2,.42,7.2),slat);k.many('galv',new T.CylinderGeometry(.02,.02,1.3,5),[[41,10.8,-25],[55,10.8,-25],[41,10.8,-19],[55,10.8,-19]]);for(const x of [43.6,48,52.4])k.box(H.warm,.34,.05,5.6,x,9.42,-22,{r:.02});z.lamp(48,6.5,-24.6,{power:11,color:'#ffdfb4',far:18,dim:()=>z.N.st.dim??1});
 // The desk: wood front, stone top, a line of light under its edge.
 k.box(C.wood,14,3.3,.36,48,1.66,-23.4,{r:.05});for(const s of [-1,1])k.box(C.wood,.36,3.3,2.8,48+s*6.82,1.66,-22,{r:.05});const top=['concrete',{color:'#e9e9e4',rough:.22}];k.box(top,14.6,.18,1.5,48,3.44,-23.2,{r:.06});k.box(top,13.4,.12,1.8,48,2.5,-21.7,{r:.04});k.box(H.lens,13.6,.05,.06,48,.1,-23.62);k.box(['plastic',{color:'#2f6f7d'}],14.02,.24,.37,48,2.98,-23.41,{r:.02});
 P.monitor(z,50.6,2.56,-21.7,0,1.9,(g,a,c)=>{g.fillStyle='#0c2230';g.fillRect(0,0,a,c);write(g,'Test day',a*.06,c*.16,c*.12,'#9fe6f5')},{live:false});P.chair(z,47.4,0,-19.4,0,'#2d4a52');
 z.sign(1.7,1.05,42.6,3.98,-23.4,(g,a,c)=>{g.fillStyle='#fff';g.fillRect(0,0,a,c);write(g,'Test day',a/2,c*.24,c*.2,'#17465a',{at:.5});write(g,'Please take a smoke pencil',a/2,c*.52,c*.12,'#22343e',{at:.5,max:a*.94});write(g,'and try every door.',a/2,c*.72,c*.12,'#22343e',{at:.5})},{rot:[-.18,PI,0],px:150});
 // The smoke pencil in its stand.
 const g=new T.Group(),q=H.kit(g);g.userData.keep=true;q.box(C.dark,.9,.16,.6,0,.08,0,{r:.05});q.cyl(C.white,.075,.95,.12,.56,0,{bevel:.02});q.cyl(['plastic',{color:'#e08b2e'}],.078,.22,.12,.86,0);q.cyl(C.dark,.03,.12,.12,1.08,0);g.position.set(45,3.53,-23.2);g.rotation.z=.16;z.g.add(g);z.hot('pencil',g);z.live((d,o,st)=>{q.group.children.forEach((m,i)=>{if(i)m.visible=!st.pencil})});
 // Seats by the windows, plants, a rug.
 H.seats(z,65.8,0,-17.8,PI,4);H.seats(z,70.1,0,-33,PI*1.5,5,'#7d6f8d');H.seats(z,31.4,0,-18.5,PI/2,3);H.plant(z,66.5,0,-43,6,1.1);H.plant(z,32,0,-43.6,6,1.1);
 // The elevator wall in wood, with a second elevator that is not in use yet.
 facing(k,C.wood,50,70,.1,9.7,-13.32,.16,[[53.4,58.6,-1,7.3]]);const steel=k.at(66.4,0,-13.42,[0,PI,0]);steel.box('stainless',4.4,7,.1,0,3.5,.06,{r:.02});steel.box(C.dark,.05,7,.12,0,3.5,.065);for(const s of [-1,1])steel.box('stainless',.42,7.2,.3,s*2.33,3.6,.1,{r:.03});steel.box('stainless',5.1,.46,.3,0,7.24,.1,{r:.03});
 for(const [x,t] of [[56,'1'],[66.4,'1']])z.sign(1.1,.5,x,7.94,-13.46,(g2,a,c)=>{g2.fillStyle='#0b1216';g2.fillRect(0,0,a,c);write(g2,t,a/2,c*.54,c*.8,'#ffb45a',{at:.5,mono:true})},{rot:[0,PI,0],mat:'glow'});
 const call=k.at(59.2,4.1,-13.44,[0,PI,0]);call.box('stainless',.46,1,.05,0,0,0,{r:.02});call.cyl(H.lens,.09,.05,0,.14,.04,{axis:'z'});P.sign(z,3.2,.72,61.2,8.9,-13.44,[0,PI,0],'ELEVATORS','Patient rooms and roof');
 z.sign(15,1.9,41,7.2,-13.3,(g2,a,c)=>{g2.clearRect(0,0,a,c);write(g2,'Welcome',0,c*.56,c*.95,'#2f6f7d',{weight:750})},{rot:[0,PI,0],px:40,mat:'decal'});
 // The pressure map on the west wall, by the way into the hall.
 k.box('aluminum',.1,4.9,8,28.31,5.4,-23.6,{r:.03});const map=z.sign(7.7,4.6,28.4,5.4,-23.6,plan,{rot:[0,PI/2,0],mat:'glow',px:110,live:true});z.hot('map',map);
 // The glass entry: two pairs of doors with a mat between.
 for(const x of [42,54])P.pane(z,{at:[x,-41.4],along:'z',w:8.6,h:9.3,y:0,bars:2});for(const x of [43,53])P.pane(z,{at:[x,-37],along:'x',w:1.9,h:9.3,y:0,bars:1});k.box('aluminum',12,.3,.6,48,9.25,-37,{r:.03});k.box('aluminum',8,.9,.2,48,8.75,-37,{r:.03});still(k.box(C.white,12,.1,9,48,9.42,-41.5));k.box(H.lens,4,.05,2,48,9.36,-41.5);
 dress(z,b,{wain:0,rail:false});P.exit(z,48,10.4,-37.4,[0,0,0]);P.extinguisher(z,71.6,2.4,-24,[0,-PI/2,0],'A B C');H.gel(z,54.4,4,-36.7,[0,0,0]);sun(z,63,-45.6,15,{sill:.5,head:10.2});sun(z,35.2,-45.6,11.6,{sill:.5,head:10.2});
 P.sign(z,5.4,1,28.32,9.4,-28.6,[0,PI/2,0],'\u2190  FRONT HALL','Isolation, protective care, surgery')}};

/* ---------- the front hall ---------- */
/** Air near the crack under a door. s is the leak in feet a second, plus into the room (+z). Pulls in on one side, blows along the floor on the other. */
function leak(v,p,x0,z0,half,s){
 const dz=p[2]-z0,side=dz*Math.sign(s||1),e=Math.max(0,Math.abs(p[0]-x0)-half),m=Math.abs(s),y=Math.max(0,p[1]);if(m<.05)return;
 if(side<0){const r=Math.hypot(dz,y,e)+.1,a=m*.42/r;v[2]+=-dz/r*a;v[1]+=-y/r*a*1.1;v[0]+=-Math.sign(p[0]-x0)*e/r*a}
 else{const h=.2+side*.12,a=m*1.25/Math.sqrt(1+side*2.4)*Math.exp(-(y*y)/(h*h)*.6)*Math.exp(-e*1.5);v[2]+=Math.sign(s)*a;v[1]+=a*.05;v[0]+=(p[0]-x0)*.09*a}}
/** Feet a second at the crack, slowed so the eye can follow it. */
const crack=pa=>Math.abs(pa)<.3?0:-Math.sign(pa)*(1.1+Math.min(3.2,Math.sqrt(Math.abs(pa))*1.15));
H.leak=leak;H.crack=crack;
/** A smoke pencil on a low stand, held at the foot of a door. */
function wand(z,x,q,id,key){const g=new T.Group(),k=H.kit(g);g.userData.keep=true;k.cyl(C.dark,.3,.05,0,.025,0,{seg:20});k.cyl('stainless',.02,.5,0,.27,0);k.cyl(C.white,.05,.62,0,.34,.2,{axis:'z'});k.cyl(['plastic',{color:'#e08b2e'}],.052,.14,0,.34,.44,{axis:'z'});g.position.set(x,0,q);z.g.add(g);z.live((d,o,st)=>{g.visible=!!st[key]});return g}
H.wand=wand;

Z.hall={paper:2048,key:()=>'',make(z){
 const k=z.k,b=W.AT.hall,y=9.6;sheet(z,b,0,'#cfcbc0','#5f8b90',.8);lay(z,'#b98f62',-37.2,27.2,-39.05,-38.35,0,{lift:2});P.ceiling(z,-38,28,-46,-31,y,{color:'#e6e7e3'});
 const row=[];for(let i=0;i<8;i++)row.push([-34+i*8,-38.6]);panels(z,row,{y,every:1,power:30,keep:i=>i%4===1});dress(z,b,{});for(const x of HALLW)sun(z,x,-45.6,10);
 // Doors and what hangs beside them.
 const plate=(x,a,c,edge)=>P.sign(z,2.5,.86,x,5.6,-31.32,[0,PI,0],a,c,{edge,px:120}),blade=(x,a,edge)=>{k.box('aluminum',.08,.9,1.9,x,8.1,-32.4,{r:.02});for(const s of [-1,1])z.sign(1.8,.8,x+s*.046,8.1,-32.4,(g,w,h)=>{g.fillStyle='#14222d';g.fillRect(0,0,w,h);g.fillStyle=edge;g.fillRect(0,h*.86,w,h*.14);write(g,a,w/2,h*.45,h*.4,'#fff',{at:.5,max:w*.9})},{rot:[0,s*PI/2,0],px:100})};
 plate(-8.4,'ISOLATION 1','Air must pull in','#ff9a5c');blade(-6.6,'ISOLATION 1','#ff9a5c');plate(12.2,'ISOLATION 2','Sealed for opening day','#ff9a5c');blade(13.4,'ISOLATION 2','#ff9a5c');plate(-30.4,'PROTECTIVE','Air must push out','#7fd6ff');blade(-28.6,'PROTECTIVE','#7fd6ff');
 H.pmon(z,-.8,4.9,-31.27,[0,PI,0],(d,o)=>({pa:o.dpAii,ok:o.dpAii<=-W.LIM,name:'ISOLATION 1'}));H.pmon(z,19.4,4.9,-31.27,[0,PI,0],(d,o)=>({pa:o.dpAii,ok:o.dpAii<=-W.LIM,name:'ISOLATION 2'}));H.pmon(z,-22.6,4.9,-31.27,[0,PI,0],(d,o)=>({pa:o.dpPe,ok:o.dpPe>=W.LIM,name:'PROTECTIVE'}));
 const box=new T.Group();box.userData.keep=true;z.g.add(box);{const t={...z,k:H.kit(box),g:box,N:z.N,sign:z.sign};H.control(t,2.2,4.8,-31.27,[0,PI,0],d=>d.pAii)}z.hot('panel',box);
 z.sign(1.5,.36,2.2,5.62,-31.27,(g,w,h)=>{g.fillStyle='#f1f4f2';g.fillRect(0,0,w,h);write(g,'Test day control',w/2,h*.54,h*.44,'#17465a',{at:.5,max:w*.92})},{rot:[0,PI,0]});
 for(const x of [-7,13.2,-27.9+4.6])H.gel(z,x,3.9,-31.28,[0,PI,0]);
 // The test cart: a laptop, a radio, a spare smoke pencil.
 H.cart(z,6.3,0,-32.3,PI,{w:2.5,h:3.3,d:1.8,color:'#d7dcd8',front:'#e08b2e',n:3});const lap=k.at(5.6,3.24,-32.2,[0,PI,0]);lap.box('aluminum',1.15,.05,.8,0,.03,0,{r:.02});lap.box('aluminum',1.15,.78,.04,0,.42,-.42,{r:.02,rot:[-.2,0,0]});z.sign(1.05,.68,0,.42,-.395,(g,w,h)=>{const o=z.N.o;g.fillStyle='#0c2230';g.fillRect(0,0,w,h);write(g,'Test list',w*.06,h*.14,h*.13,'#9fe6f5');[['Isolation pulls in',o.dpAii<=-W.LIM],['Protective pushes',o.dpPe>=W.LIM],['Surgery pushes',o.dpOr>=W.LIM]].forEach(([t,ok],i)=>{write(g,t,w*.06,h*(.38+i*.2),h*.12,'#e4eff4');write(g,ok?'pass':'fail',w*.94,h*(.38+i*.2),h*.12,ok?'#59f08c':'#ff8a7a',{at:1})})},{to:lap,rot:[-.2,0,0],mat:'glow',px:170,live:true});
 const r=new T.Group(),rk=H.kit(r);r.userData.keep=true;rk.box(C.dark,.3,.72,.2,0,.36,0,{r:.05});rk.cyl(C.dark,.03,.5,-.09,.94,0);rk.box(['plastic',{color:'#e08b2e'}],.2,.14,.02,0,.52,-.105,{r:.01});rk.cyl(C.dark,.05,.09,.08,.76,0);r.position.set(6.9,3.24,-32.6);r.rotation.y=.2;z.g.add(r);z.hot('drill',r);
 // Benches in the sun, a crash cart, a linen cart, the far doors.
 for(const x of [-28,-8,20]){k.box(C.wood,6,.22,1.8,x,1.5,-44.6,{r:.05});k.box(['cloth',{color:'#6f98a0'}],5.8,.26,1.7,x,1.72,-44.6,{r:.1,s:3});for(const s of [-1,1])k.box('aluminum',.18,1.4,1.5,x+s*2.6,.7,-44.6,{r:.03})}H.plant(z,1.6,0,-44.2,5.4);H.plant(z,-18,0,-44.2,5.4);
 H.cart(z,-35.8,0,-32.1,PI,{w:2.2,h:3.9,d:1.7,color:'#b03a30',n:5});P.sign(z,6.6,1.1,-37.7,8.6,-38.5,[0,PI/2,0],'SURGERY','Clean scrubs, hat and mask past these doors',{edge:'#8fd7c0',px:90});P.exit(z,27,9,-38.5,[0,PI/2,0]);P.exit(z,-35.4,9,-38.5,[0,PI/2,0]);P.extinguisher(z,-13.9,2.2,-31.3,[0,PI,0],'A B C');
 const dots=[];for(let i=0;i<8;i++)dots.push([-30+i*8,y-.06,-34.6]);k.many(C.white,F.cyl(.2,.12,.03),dots);z.sign(1.1,1.1,-13.9,7.6,-31.3,(g,w,h)=>{g.fillStyle='#f6f7f5';g.beginPath();g.arc(w/2,h/2,w/2,0,7);g.fill();g.strokeStyle='#1d2a33';g.lineWidth=w*.03;for(let i=0;i<12;i++){const a=i*PI/6;g.beginPath();g.moveTo(w/2+Math.cos(a)*w*.4,h/2+Math.sin(a)*w*.4);g.lineTo(w/2+Math.cos(a)*w*.46,h/2+Math.sin(a)*w*.46);g.stroke()}g.lineWidth=w*.045;g.beginPath();g.moveTo(w/2,h/2);g.lineTo(w*.32,h*.4);g.moveTo(w/2,h/2);g.lineTo(w*.62,h*.16);g.stroke()},{rot:[0,PI,0]});
 // The air at the shut doors, always on show: into the isolation rooms, out of the protective room. Amber where a patient's air gets out.
 {const at=[-4,16,-26],s=i=>H.crack(i%3<2?z.N.o.dpAii:z.N.o.dpPe);H.flow(z,{n:36,life:6,src:(p,i)=>H.crackSrc(p,at[i%3],-31,1.8,s(i)),fresh:(p,i)=>i%3<2&&s(i)<0?1:0,vel:(p,t,v,q,now,i)=>{H.leak(v,p,at[i%3],-31,1.85,s(i));v[1]+=.1*Math.exp(-t*.3)+(s(i)<0?t*.05:0);v[0]+=.05},gone:p=>p[1]<-.05||p[2]>-31.03})}
 // The smoke test at the isolation door.
 wand(z,-4,-31.86,'smoke','smoke');const S=H.smoke(z,{n:260,life:5.5,rate:58,size:[.05,.55],alpha:.62,ahead:.12,turb:.1,src:p=>{p[0]=-4+(Math.random()-.5)*.05;p[1]=.34+(Math.random()-.5)*.03;p[2]=-31.34},vel:(p,t,v)=>{const s=crack(z.N.st.dark?0:z.N.o.dpAii);leak(v,p,-4,-31,1.85,s);if(!s){v[1]+=.42*Math.exp(-t*.5);v[2]-=.12;v[0]+=.1}else if(s<0){v[1]+=t*.07;v[2]-=.1}},gone:p=>p[1]<-.05||p[2]>-31.02&&p[1]>.24&&p[2]<-30.9||p[2]>-30.2});z.live((d,o,st)=>S.set(!!st.smoke))}};
})();
