/* Inside the hospital, part 4: the anteroom, the isolation room and the protective room. Smoke here goes where the model says the air goes. */
(function(){
'use strict';
const T=typeof THREE==='undefined'?null:THREE,Rig=window.Rig,In=window.Inside,H=In&&In.hosp;if(!T||!H)return;
const {C,W,lay,sheet,dress,panels,screen,smoke,sink,mix}=H,Z=H.zones,P=In.parts,F=Rig.form,write=In.write,PI=Math.PI,still=P.still,n0=v=>Math.round(v).toLocaleString('en-US'),K=SystemModel.HOSPITAL;
/** A sealed, painted ceiling. Rooms that must hold a pressure do not get loose tiles. */
const gyp=(z,b,y)=>still(z.k.add(new T.PlaneGeometry(b[1]-b[0],b[3]-b[2]).rotateX(PI/2),['drywall',{color:'#eceae4'}],(b[0]+b[1])/2,y,(b[2]+b[3])/2));H.gyp=gyp;
/** Move something when a switch in N.st changes. get(d,o,st) gives 0 to 1, put(v) places it. */
function glide(z,get,put,sec=.9){let now=null;z.live((d,o,st)=>{const to=+get(d,o,st)||0;if(now===null){now=to;put(to);return}if(to===now)return;const from=now;now=to;z.N.run(sec,f=>put(mix(from,to,f)))})}H.glide=glide;
/** A tissue that lifts and sticks to a grille. */
function tissue(z,x,y,q,key,rot=[PI/2,0,0]){const g=new T.PlaneGeometry(.75,.75,8,8),p=g.attributes.position,home=p.array.slice(),m=new T.Mesh(g,new T.MeshStandardMaterial({color:'#ffffff',roughness:.95,side:T.DoubleSide}));m.position.set(x,y,q);m.rotation.set(...rot);m.userData.keep=true;z.g.add(m);z.tick((dt,t)=>{if(!m.visible)return;for(let i=0;i<p.count;i++){const a=home[i*3],b=home[i*3+1],e=Math.max(0,Math.hypot(a,b)-.12);p.setZ(i,e*(.16+.1*Math.sin(t*17+a*9)*Math.sin(t*13+b*8)))}p.needsUpdate=true;g.computeVertexNormals()});z.live((d,o,st)=>{m.visible=!!st[key]});return m}H.tissue=tissue;

/* ---------- anteroom ---------- */
Z.ante={make(z){
 const k=z.k,b=W.AT.ante,y=8.8;sheet(z,b,0,'#c4ccc8','#c9834f',.5);gyp(z,b,y);panels(z,[[-1.6,-27.7]],{y,power:24});dress(z,b,{rail:false});
 // The sink with a sensor tap, a mirror, soap and towels.
 const s=k.at(-6.95,0,-27.5,[0,PI/2,0]);s.box(C.white,2.1,.16,1.4,0,2.9,.72,{r:.05});s.box(['enamel',{color:'#dfe4e4'}],1.5,.5,1,0,2.7,.74,{r:.18,s:3});s.box(C.dark,1.25,.02,.75,0,2.985,.76,{r:.01});s.tube('chrome',[[0,2.95,.2],[0,3.75,.2],[0,3.85,.55],[0,3.6,.72]],.045,{bend:.18,seg:10});s.box(['chrome',{}],2.1,2.6,.04,0,5.1,.04,{r:.02});for(const e of [-.85,.85])s.box(C.white,.42,.85,.36,e*1.7,4.3,.2,{r:.06});s.cyl('chrome',.07,1,0,2.2,.5);
 // Shelves with gowns, gloves and respirators.
 const h=k.at(3.4,0,-28.2,[0,-PI/2,0]);for(const e of [-2.3,2.3])h.box('stainless',.08,6.6,1.1,e,3.3,0,{r:.01});for(let i=0;i<4;i++)h.box('stainless',4.7,.06,1.1,0,.9+i*1.7,0,{r:.01});const gown=['cloth',{color:'#e7c84f'}];for(let i=0;i<5;i++)h.box(gown,.8,.34+P.hash(i)*.12,.85,-1.85+i*.92,1.12+(i%2)*.02,0,{r:.08,s:2});for(let i=0;i<6;i++)h.box(['paper',{color:i%2?'#6b93bd':'#8f7cc0'}],.7,.42,.5,-1.9+i*.76,2.84,.1,{r:.02});
 const m=new T.Group(),mk=H.kit(m);m.userData.keep=true;for(let i=0;i<5;i++){const c=mk.at(-1.7+i*.85,0,.12,[0,0,0]);c.lathe(['cloth',{color:'#f2f3f1'}],[[0,.3],[.16,.26,.08],[.3,.08,.05],[.31,0]],0,0,0);c.tube(['rubber',{color:'#d9b13f'}],[[-.3,.02,0],[-.36,-.02,-.34],[.36,-.02,-.34],[.3,.02,0]],.012,{bend:.1,seg:5});c.box('aluminum',.16,.03,.02,0,.22,.19,{r:.005})}m.position.set(3.4,4.42,-28.2);m.rotation.y=-PI/2;z.g.add(m);z.hot('gown',m);
 z.sign(2.6,.7,2.72,6.75,-28.2,(g,w,c)=>{g.fillStyle='#f4c51d';g.fillRect(0,0,w,c);write(g,'Gown, gloves, respirator',w/2,c*.34,c*.3,'#16222a',{at:.5,max:w*.92});write(g,'Check the seal before you go in',w/2,c*.72,c*.2,'#16222a',{at:.5,max:w*.92})},{rot:[0,-PI/2,0]});
 H.pmon(z,2.1,4.9,-24.77,[0,PI,0],(d,o)=>({pa:o.dpAii,ok:o.dpAii<=-W.LIM,name:'ROOM 1'}));P.sign(z,2.3,.8,-1,7.75,-24.78,[0,PI,0],'PATIENT ROOM','Let the first door close',{edge:'#ff9a5c',px:130});H.gel(z,-3.7,4,-24.78,[0,PI,0]);
 k.cyl(['plastic',{color:'#b9442f'}],.6,2.4,1.4,1.2,-30.2,{r2:.72});k.cyl(C.dark,.76,.08,1.4,2.44,-30.2);H.diffuser(z,1.6,y-.01,-26.4,1.6);H.grille(z,1.8,1,-4.2,y-.03,-29.6,[PI/2,0,0]);
 // The air crosses this little room from one door to the other. Amber if it comes out of the patient's room.
 {const s=()=>H.crack(z.N.o.dpAii);H.flow(z,{n:18,life:11,src:(p,i)=>{const a=s();if(!a){p[1]=-9;return}p[0]=(a>0?-4:-1)+(H.rnd()-.5)*3.6;p[1]=.06+H.rnd()*.08;p[2]=a>0?-30.85:-24.65},fresh:()=>s()<0?1:0,vel:(p,t,v)=>{const a=s();H.leak(v,p,-4,-31,1.85,a);H.leak(v,p,-1,-24.5,1.85,a);v[2]+=Math.sign(a)*.34;v[0]+=((a>0?-1:-4)-p[0])*.24;v[1]+=t<3?.34-p[1]*.12:-.2},gone:p=>p[1]<-.05||p[2]>-24.53||p[2]<-30.97})}
 H.wand(z,-1.4,-25.36,'under','under');const S=smoke(z,{n:300,life:4.6,rate:80,size:[.05,.5],alpha:.62,ahead:.12,turb:.08,src:p=>{p[0]=-1.4+(Math.random()-.5)*.05;p[1]=.34;p[2]=-24.84},vel:(p,t,v)=>{const s=H.crack(z.N.st.dark?0:z.N.o.dpAii);H.leak(v,p,-1,-24.5,1.85,s);if(!s){v[1]+=.42*Math.exp(-t*.5);v[2]-=.12}else if(s<0){v[1]+=t*.07;v[2]-=.1}},gone:p=>p[1]<-.05||p[2]>-24.3});z.live((d,o,st)=>S.set(!!st.under))}};

/* ---------- isolation room ---------- */
const GR=[-4,8.95,-12.7];   // the exhaust grille over the head of the bed
/** The air in the isolation room: in under the door, across the floor, over the bed and out. When the room pushes, the other way. Slow parts are sped up so you can see them. */
function isoAir(p,t,v){
 const N=In.now,o=N.o,pa=N.st.dark?0:o.dpAii,s=H.crack(pa),q=N.o.flows.aii/2/60;H.leak(v,p,-1,-24.5,1.85,s);
 if(s>0||pa<-.3){const r=sink(v,p,GR,q*2.6,.7),k=.42*Math.min(1,r/4);v[0]+=(GR[0]-p[0])/r*k;v[1]+=(GR[1]-p[1])/r*k*.62+.05;v[2]+=(GR[2]-p[2])/r*k}
 else if(s<0){const x=-1-p[0],w=-24.4-p[2],r=Math.hypot(x,w)+.4;v[0]+=x/r*.42;v[2]+=w/r*.42;v[1]+=(p[1]>1.2?-.22:-.05);sink(v,p,GR,q*.5,.8)}
 else{v[1]+=.12*Math.exp(-t*.2);sink(v,p,GR,q*.4,.8)}
 if(p[1]<.1&&v[1]<0)v[1]=0;const b=[-5.9,-2.1,-18.8];if(p[0]>b[0]&&p[0]<b[1]&&p[2]>b[2]&&p[1]<2.7&&p[2]<-11)v[1]+=1.1}
H.isoAir=isoAir;
Z.iso={paper:1024,make(z){
 const k=z.k,b=W.AT.iso,y=9;sheet(z,b,0,'#c9d0cc','#c9834f',.6);gyp(z,b,y);panels(z,[[-8.4,-18.4],[1,-16.4]],{y,power:26});dress(z,b,{rail:false});
 H.bed(z,-4,0,-14.9,0,{dummy:1});H.headwall(z,-4,0,-11.32,[0,PI,0],{w:7,monitor:false});k.box('aluminum',.12,.12,.9,-.9,6.6,-11.8,{r:.03});screen(z,1.9,1.25,-.9,6.5,-12.3,[0,PI-.35,0],H.vitals,{px:120});
 const cab=k.at(-10.7,0,-12.2,[0,PI,0]);cab.box(C.wood,2.1,3.2,1.9,0,1.6,0,{r:.05});cab.box(C.white,2.3,.12,2.1,0,3.26,0,{r:.04});for(let i=0;i<3;i++)cab.box('aluminum',.9,.05,.08,0,.7+i,.98,{r:.02});cab.lathe(['plastic',{color:'#9fc4d2',rough:.25}],[[0,.85],[.28,.8,.06],[.34,0,.03],[0,0]],-.4,3.32,.1);
 k.cyl('chrome',.045,6.4,-6.6,3.3,-13,{seg:12});for(let i=0;i<5;i++){const a=i*PI*.4;k.tube('chrome',[[-6.6,.35,-13],[-6.6+Math.cos(a)*.9,.18,-13+Math.sin(a)*.9]],.04,{seg:6})}k.box(['glass',{clear:.45,color:'#dff1f5'}],.42,.72,.12,-6.4,6,-13,{r:.05});k.box(C.gray,.5,.75,.4,-6.6,4.3,-12.8,{r:.05});
 // The exhaust grille above the head of the bed, the supply by the door, and a dummy door to the toilet.
 H.grille(z,2.2,2.2,GR[0],y-.03,GR[2],[PI/2,0,0]);z.sign(1.5,.34,GR[0],y-.05,GR[2]-1.45,(g,w,h)=>{g.fillStyle='#d6561c';g.fillRect(0,0,w,h);write(g,'EXHAUST',w/2,h*.54,h*.62,'#fff',{at:.5,weight:800})},{rot:[PI/2,0,PI]});H.diffuser(z,1.4,y-.01,-21.8,2);
 const tl=k.at(-9.6,0,-24.24);tl.box('aluminum',3.6,7.2,.1,0,3.6,0,{r:.02});tl.box(['wood',{color:'#9a7750',axis:'y'}],3.2,6.9,.08,0,3.46,.05,{r:.02});tl.box('stainless',.4,.08,.14,1.2,3.3,.14,{r:.03});P.sign(z,1.3,.5,-9.6,5.4,-24.13,undefined,'TOILET','',{px:120});
 screen(z,3,1.75,3.68,6.4,-15,[0,-PI/2,0],(g,w,h)=>{const N=z.N,c=N.st.clock,m=c?c.min:0,left=c?Math.exp(-N.d.achAii*m/60)*100:100,tot=K.clear999(N.d.achAii);g.fillStyle='#0b1b25';g.fillRect(0,0,w,h);write(g,'Clearing the air',w*.05,h*.13,h*.1,'#9fe6f5');write(g,c?n0(m)+' min':'ready',w*.05,h*.42,h*.3,'#fff',{weight:800});write(g,c?(left<10?left.toFixed(1):n0(left))+'% of the haze left':'Use the haze machine',w*.05,h*.68,h*.1,'#cfe0e8');g.fillStyle='#1f3a49';g.fillRect(w*.05,h*.8,w*.9,h*.08);g.fillStyle=left<=.11?'#59f08c':'#ffb84d';g.fillRect(w*.05,h*.8,w*.9*Math.min(1,m/tot),h*.08);write(g,N.d.achAii+' air changes an hour',w*.95,h*.13,h*.085,'#a9c6d4',{at:1})},{px:110,live:true});
 // The haze machine.
 const g=new T.Group(),q=H.kit(g);g.userData.keep=true;for(let i=0;i<3;i++){const a=i*PI*2/3;q.tube(C.dark,[[0,1.6,0],[Math.cos(a)*.75,.03,Math.sin(a)*.75]],.045,{seg:7})}q.cyl('aluminum',.06,2,0,2,0);q.box(C.dark,1.1,.62,.72,0,3.3,0,{r:.07});q.cyl('chrome',.13,.18,-.6,3.34,0,{axis:'x'});q.tube(C.dark,[[-.3,3.6,0],[-.2,3.95,0],[.2,3.95,0],[.3,3.6,0]],.05,{bend:.12,seg:7});g.position.set(2.6,0,-21.4);z.g.add(g);z.hot('clear',g);
 tissue(z,GR[0]+.25,y-.14,GR[2],'grille');
 // The air itself, always on show. Blue comes from the ceiling and from under the door. Amber has been past the patient, and it must leave by the grille, never by the door.
 {const s=()=>H.crack(z.N.o.dpAii),kind=i=>{const m=i%6;return m<2?0:m<4?(s()>0?1:0):2};
 H.flow(z,{n:54,life:22,src:(p,i)=>{const m=kind(i),R=H.rnd,a=R()*6.3;if(m===0){p[0]=1.4+Math.cos(a)*(.3+R()*.5);p[1]=y-.2;p[2]=-21.8+Math.sin(a)*(.3+R()*.5)}else if(m===1){p[0]=-1+(R()-.5)*3.5;p[1]=.05+R()*.08;p[2]=-24.35}else{p[0]=-4+(R()-.5)*1.5;p[1]=3.5+R()*.7;p[2]=-13+(R()-.5)*1.5}},fresh:(p,i)=>kind(i)===2?1:0,
  vel:(p,t,v,q,now,i)=>{isoAir(p,t,v);if(kind(i)===0){const j=Math.exp(-t*.42);v[0]=v[0]*(1-j)-(q-.2)*.8*j;v[2]=v[2]*(1-j)+q*.5*j;v[1]=v[1]*(1-j)-1.75*j}},taint:p=>Math.abs(p[0]+4)<1.7&&p[2]>-17.5&&p[1]>2.3&&p[1]<6.4,gone:p=>Math.hypot(p[0]-GR[0],p[1]-GR[1],p[2]-GR[2])<.45||p[1]>8.93||p[2]<-24.45})}
 // Smoke that came in under the door.
 const S=smoke(z,{n:420,life:15,rate:30,size:[.12,1.1],alpha:.5,ahead:.55,turb:.16,speed:1.25,src:p=>{p[0]=-1.4+(Math.random()-.5)*.9;p[1]=.03+Math.random()*.05;p[2]=-24.3},vel:isoAir,gone:p=>Math.hypot(p[0]-GR[0],p[1]-GR[1],p[2]-GR[2])<.5||p[1]>8.93||p[2]<-24.45&&p[1]>.3||p[2]<-24.7});
 z.live((d,o,st)=>S.set(!!(st.under||st.smoke)&&o.dpAii<-.3&&!st.dark));
 // One cough, and a room full of haze.
 const A=smoke(z,{n:170,life:13,size:[.12,1.5],alpha:.6,turb:.2,speed:1.25,src:p=>{p[0]=-4+(Math.random()-.5)*.1;p[1]=3.62+Math.random()*.1;p[2]=-12.95},vel:(p,t,v)=>{const j=3.4*Math.exp(-t*2.1);v[1]+=j*.6;v[2]-=j;v[0]+=(p[0]+4)*j*.6;isoAir(p,t,v)},gone:p=>Math.hypot(p[0]-GR[0],p[1]-GR[1],p[2]-GR[2])<.55||p[1]>8.93||p[2]<-24.9});
 z.N.cough=()=>A.burst(110);
 const B=smoke(z,{n:230,life:1e6,size:[2.4,2.4],alpha:.32,turb:.3,src:p=>{p[0]=mix(-11,3,Math.random());p[1]=mix(.6,8.4,Math.random());p[2]=mix(-23.6,-12,Math.random())},vel:(p,t,v)=>{isoAir(p,t,v);v[0]*=.35;v[1]*=.35;v[2]*=.35;if(p[0]<-11.2)v[0]+=.5;if(p[0]>3.2)v[0]-=.5;if(p[1]>8.3)v[1]-=.5;if(p[1]<.5)v[1]+=.5;if(p[2]<-23.8)v[2]+=.5;if(p[2]>-11.8)v[2]-=.5}});
 z.N.haze=()=>{const N=z.N;B.clear();B.burst(230);const c=N.st.clock={min:0};let shown=-1;const tot=K.clear999(N.d.achAii),end=tot*1.04;N.jobs.add(dt=>{if(N.st.clock!==c)return false;c.min+=dt*2*(N.calm()?6:1);B.mesh.material.uniforms.ink.value.setRGB(.86,.9,.94);B.alpha=.32*Math.exp(-N.d.achAii*c.min/60);const m=Math.floor(c.min);if(m!==shown){shown=m;z.paper.paint(true)}if(c.min>=end){B.clear();c.min=tot;z.paper.paint(true);N.note(`${n0(tot)} minutes. 99.9% of the haze is gone. In a real room, ask infection control before you go in.`,'good');setTimeout(()=>N.st.clock===c&&N.note(''),6500);return false}})}}};

/* ---------- protective room ---------- */
/** Air here falls out of the HEPA box over the bed, spreads at the floor and leaves by the door and the grille beside it. */
function peAir(p,t,v){const N=In.now,s=N.st.dark?0:H.crack(N.o.dpPe),in4=Math.abs(p[0]+26)<2.6&&p[2]>-20.4&&p[2]<-12;H.leak(v,p,-26,-31,1.85,s);if(in4&&p[1]>2.8)v[1]-=.62;else{const x=-26-p[0],w=-30.6-p[2],r=Math.hypot(x,w)+.5;v[2]+=w/r*.4;v[0]+=x/r*.12+(p[0]+26)*.05;v[1]-=p[1]>1?.08:0}}
H.peAir=peAir;
Z.pe={paper:1024,key:d=>String(d.peh),make(z,d){
 const k=z.k,b=W.AT.pe,y=9.6;sheet(z,b,0,'#c8d2d4','#4f9cc0',.6);gyp(z,b,y);panels(z,[[-32.4,-22.4],[-19.6,-22.4],[-32.4,-14.6],[-19.6,-14.6]],{y,power:26,every:2});dress(z,b,{});
 H.bed(z,-26,0,-14.9,0,{});H.headwall(z,-26,0,-11.32,[0,PI,0],{w:7,monitor:false});k.box('aluminum',.12,.12,.9,-22.8,6.6,-11.8,{r:.03});screen(z,1.9,1.25,-22.8,6.5,-12.3,[0,PI-.35,0],H.vitals,{px:120});
 const cab=k.at(-34.4,0,-13.1,[0,PI/2,0]);cab.box(C.wood,3.6,3.2,2.4,0,1.6,0,{r:.05});cab.box(C.white,3.8,.12,2.6,0,3.26,0,{r:.04});for(const e of [-.9,.9])for(let i=0;i<3;i++)cab.box('aluminum',.7,.05,.08,e,.7+i,1.24,{r:.02});H.seats(z,-17.5,0,-13,PI*1.28,1,'#6f8f9c');
 // The filter box over the bed. When there is none, the frame is empty and one plain outlet does the work.
 const g=new T.Group(),q=H.kit(g),X=-26,Q=-16.2;g.userData.keep=true;const frame=['aluminum',{color:'#cfd6d9'}];for(const s of [-1,1]){q.box(frame,.24,1.1,8.5,s*2.5,-.44,0,{r:.03});q.box(frame,5.2,1.1,.24,0,-.44,s*4.13,{r:.03})}
 if(d.peh){for(const a of [-1,1])for(const c of [-1,0,1]){q.box(['paper',{color:'#fbfcfa'}],2.2,.5,2.55,a*1.18,-.62,c*2.7,{r:.02});const at=[];for(let i=0;i<20;i++)at.push([a*1.18,-.89,c*2.7-1.2+i*.126]);q.many(['paper',{color:'#e6eef2'}],new T.BoxGeometry(2.1,.05,.035),at)}q.box(frame,.16,.3,8.1,0,-.82,0,{r:.02});for(const c of [-1.35,1.35])q.box(frame,4.9,.3,.16,0,-.82,c,{r:.02})}else q.box(C.dark,4.8,.05,8.1,0,-.06,0);
 g.position.set(X,y,Q);z.g.add(g);z.hot('hepa',g);for(const s of [-1,1])z.sign(3.6,.5,X+s*2.63,y-.44,Q,(c,w,h)=>{c.fillStyle=d.peh?'#1f7a4d':'#8d3027';c.fillRect(0,0,w,h);write(c,d.peh?'HEPA  99.97%':'NO HEPA FITTED',w/2,h*.54,h*.62,'#fff',{at:.5,weight:800})},{rot:[0,s*PI/2,0],px:110});z.sign(3.6,.5,X,y-.44,Q-4.27,(c,w,h)=>{c.fillStyle=d.peh?'#1f7a4d':'#8d3027';c.fillRect(0,0,w,h);write(c,d.peh?'HEPA  99.97%':'NO HEPA FITTED',w/2,h*.54,h*.62,'#fff',{at:.5,weight:800})},{rot:[0,PI,0],px:110});
 if(!d.peh)H.diffuser(z,-31.4,y-.01,-18.2,2);H.grille(z,2.6,1.4,-30.4,1.6,-30.7,undefined);z.sign(1.5,.3,-30.4,2.55,-30.7,(c,w,h)=>{c.fillStyle='#f2f4f2';c.fillRect(0,0,w,h);write(c,'Air out, by the door',w/2,h*.54,h*.6,'#17465a',{at:.5,max:w*.94})});
 const box=new T.Group();box.userData.keep=true;z.g.add(box);H.control({...z,k:H.kit(box),g:box,N:z.N,sign:z.sign},-22.4,4.8,-30.72,undefined,d2=>d2.pPe);z.hot('pepanel',box);H.pmon(z,-20.6,4.8,-30.72,undefined,(d2,o)=>({pa:o.dpPe,ok:o.dpPe>=W.LIM,name:'PROTECTIVE'}));
 // The air, always on show: down out of the filter box, over the bed, along the floor and out at the door.
 H.flow(z,{n:60,life:18,src:p=>{const R=H.rnd;if(z.N.d.peh){p[0]=X+(R()-.5)*4.6;p[1]=y-1.05;p[2]=Q+(R()-.5)*7.8}else{const a=R()*6.3;p[0]=-31.4+Math.cos(a)*.8;p[1]=y-.2;p[2]=-18.2+Math.sin(a)*.8}},vel:(p,t,v)=>{peAir(p,t,v);if(!z.N.d.peh&&t<4)v[1]-=.9*Math.exp(-t*.5);if(p[1]<.12&&v[1]<0)v[1]=.05;const b=Math.abs(p[0]-X)<1.7&&p[2]>-18.6&&p[1]<3.1;if(b){v[0]+=Math.sign(p[0]-X||1)*.9;v[1]=Math.max(v[1],.02)}},taint:p=>Math.abs(p[0]-X)<1.8&&p[2]>-17.5&&p[1]<4.6,gone:p=>p[2]<-30.95||p[2]>-11.1||Math.hypot(p[0]+30.4,p[1]-1.6,p[2]+30.7)<.6});
 // The light sheet: a lamp on a stand, a thin fan of light over the bed, and the dust that shows in it.
 const l=new T.Group(),lk=H.kit(l);l.userData.keep=true;for(let i=0;i<3;i++){const a=i*PI*2/3+.5;lk.tube(C.dark,[[0,1.8,0],[Math.cos(a)*.8,.03,Math.sin(a)*.8]],.045,{seg:7})}lk.cyl('aluminum',.06,2.2,0,2.4,0);lk.box(C.dark,1,.55,.6,0,3.8,0,{r:.06});lk.box(['plastic',{color:'#7dfcc0',glow:'#4dffb0',emissiveIntensity:3}],.03,.3,.05,-.51,3.8,0);l.position.set(-20.4,0,-16.4);z.g.add(l);z.hot('count',l);
 const fan=new T.BufferGeometry();fan.setAttribute('position',new T.Float32BufferAttribute([-20.95,3.8,-16.4,-35.7,y-.05,-16.4,-35.7,.05,-16.4],3));const sheetM=new T.Mesh(fan,new T.MeshBasicMaterial({color:new T.Color(.012,.075,.05),transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide}));sheetM.userData.keep=true;sheetM.castShadow=false;z.g.add(sheetM);
 const D=smoke(z,{n:620,life:9,rate:90,size:[.022,.03],alpha:1,turb:.1,ink:[.7,3,2],order:7,ahead:1,src:p=>{let x;do{x=mix(-35.4,-21.6,Math.random())}while(z.N.d.peh&&Math.abs(x+26)<3&&Math.random()<.985);const h=(-20.95-x)/14.75;p[0]=x;p[1]=mix(Math.max(.1,3.8-h*3.7),Math.min(9.4,3.8+h*5.6),Math.random());p[2]=-16.4+(Math.random()-.5)*.06},vel:(p,t,v)=>{const q=[p[0],p[1],p[2]];peAir(q,t,v);v[0]*=.35;v[1]*=.35;v[2]=0}});
 z.live((d2,o,st)=>{D.set(!!st.beam);sheetM.visible=!!st.beam})}};
})();
