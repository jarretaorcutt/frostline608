/* Rig gear: a gas water heater at work in a basement. Needs tank, flow, gear/plumbing and gear/waterheater, and gear/heatpumpheater for kind 'hp'.
   const s=Rig.Gear.waterRoom();  rig.add(s.group);  s.attach(rig);
   s.open(true)      a third of the jacket fades away and the water shows, colored by temperature.   s.xray(true)   pipes, flue and vent turn to glass.
   s.breeze(true)    the hot gas going up, and the room air that joins it at the draft hood.
   s.set({...},ms)   changes conditions over time. s.now holds every reading. What you can set:
     tap 0 to 3 gallons a minute at the tub    used   gallons drawn since the tank was full of hot water      dial, cold   °F
     warm   the whole tank at one temperature, heated from 50 °F with every tap shut, so the water has grown      exTank   1 the expansion tank is there
     fire, pilot, yellow   0 to 1              baffle, dip, capped, mix   on or off      vent   1 a hot tap stands open to let air in       anode, rust, sediment   0 new, 1 at its worst
     fan   0 to 1, an exhaust fan that pulls on the room       smoke   1 a smoking match in hand (S.match), 2 held at the draft hood      leak   1 shows a gas leak
     kind   'gas', or 'hp' to stand a heat pump water heater in the same place      room   air temperature around it      hp   1 the heat pump is running
   s.run(minutes,ms) lets tank time go by with the live model in rig/tank.js: tap, thermostat, burner, pressure. */
(function(){
'use strict';
const T=THREE,Rig=window.Rig,PI=Math.PI,D=PI/180,{form,V}=Rig,G=Rig.Gear,W=G.water,P=Rig.prints,K=Rig.tank,Z=G.heaterSize,{R,RI,FL,AV,AR,AD,MID}=Z,r34=.4375,BACK=-15.05;
const at=(a,r,y)=>[Math.sin(a)*r,y,Math.cos(a)*r],clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),mix=(a,b,t)=>a+(b-a)*t;

/* ---------- the room and its pipes, in inches from the middle of the heater ---------- */
const VALVE=[-8.571,14.6,7.789],DROP=[-14.2,14.6,3.993],TEE=66.6;
const RUN={cold:[[67,75,BACK],[4,75,BACK],[4,75,0],[4,61.6,0]],branch:[[4,TEE,0],[15.5,TEE,0],[15.5,63.6,0]],hot:[[-4,61.6,0],[-4,67.5,0],[-4,67.5,BACK],[-4,80.5,BACK],[36,80.5,BACK],[36,52.4,BACK]],coldDrop:[[44,75,BACK],[44,43,BACK]],mixed:[[36,47.6,BACK],[36,43,BACK]],vent:[[0,61.4,0],[0,73.2,0],[-47,75.1,-8.5]],gas:[DROP,[DROP[0],86,DROP[2]],[DROP[0],86,BACK],[67,86,BACK]]};
G.basement=()=>Rig.gear((k,part)=>{
 const refs={},iron=['enamel',{color:'#24282b',rough:.52}],cu='copper';
 const wl=part('basementWall');wl.box(['block',{color:'#8e989c'}],126,92,7.6,4,46,-20.8);wl.box(['wood',{color:'#c79f68'}],126,1.5,7.4,4,92.75,-20.8,{r:.08});for(const x of [-30,20,51])wl.box(['wood',{color:'#b98e58'}],3.5,90.4,1.5,x,46.7,-16.25,{r:.08});wl.box(['wood',{color:'#a67f4c'}],107.5,1.5,1.5,13.2,.75,-16.25,{r:.08});
 const dr=part('floorDrain',-14,0,-6.6);dr.cyl('castIron',2.3,.22,0,.1,0,{seg:36,bevel:.06});for(let i=-2;i<=2;i++)dr.box(['plastic',{color:'#0c0e10'}],.32,.05,3.4-Math.abs(i)*.6,i*.72,.215,0,{r:.02,s:1});
 // Chimney, with its front cut away above the vent so you can see the liner
 const ch=part('chimney'),br=['block',{color:'#a59c90'}],clay=['block',{color:'#c67c50'}];ch.box(br,17,66,17,-49.5,33,-8.5,{r:.12});ch.box(br,17,34,3.8,-49.5,83,-15.1,{r:.12});ch.box(br,3.8,34,13.2,-56.1,83,-6.6,{r:.12});ch.add(form.plate(form.rect(13.2,34),3.8,{holes:[[1.9,-8,2.5]],bevel:.08}),br,-42.9,83,-6.6,[0,PI/2,0]);
 ch.box(clay,9.4,33.6,.7,-49.5,83,-12.8,{r:.1});ch.box(clay,.7,33.6,9.6,-53.9,83,-8,{r:.1});ch.add(form.plate(form.rect(9.6,33.6),.7,{holes:[[.5,-8,2.2]],bevel:.05}),clay,-45.1,83,-8,[0,PI/2,0]);ch.box(clay,9.4,.7,9.6,-49.5,66.4,-8,{r:.1});ch.group.userData.eye=[-49.5,80,-2];
 // Courses of brick, each half a brick over from the one below, a little proud of the mortar. A round collar closes the hole around the vent.
 {const TONE=['#8c4634','#7d3d2f','#99523c'],lay=TONE.map(()=>[]),rnd=Rig.rng(31),H=2.68,put=(x,y,z,l,turn)=>lay[Math.floor(rnd()*3)].push([x,y,z,0,turn?PI/2:0,0,l/7.6,1,1]),row=(from,to,odd,f)=>{let a=from,first=true;while(a<to-.6){const l=Math.min(first&&odd?3.8:7.6,to-a);f(a+l/2,l);a+=l+.42;first=false}};
  for(let i=0;i<37;i++){const y=1.5+i*H,low=y+1.2<66;row(-16.9,-.1,i%2,(z,l)=>{if(Math.hypot(Math.max(0,Math.abs(z+8.5)-l/2),Math.max(0,Math.abs(y-75)-1.13))>2.9)put(-41.55,y,z,l,1)});row(-16.9,-.1,i%2,(z,l)=>put(-57.45,y,z,l,1));if(low)row(-57.9,-41.1,i%2,(x,l)=>put(x,y,-.55,l,0));else{put(-56.1,y,-.55,3.5,0);put(-42.9,y,-.55,3.5,0)}}
  TONE.forEach((c,i)=>ch.many(['brick',{color:c}],form.box(7.6,2.26,1.5,.1,1),lay[i]));ch.lathe('galv',[[2.05,.5],[3.7,.5,.1],[3.7,.3],[2.05,.3]],-41.2,75,-8.5,{axis:'x',seg:48})}
 // Vent pipe: 4 inch, screwed at each joint, climbing all the way
 const ve=part('vent');ve.add(form.tube(RUN.vent,2,{bend:4.4,seg:32,caps:false,steps:4}),['galv',{side:T.DoubleSide}]);
 {const st=form.route(RUN.vent,4.4,4),up=V(0,1,0),L=st.at(-1).d;for(const d of [.5,6.6,st[2].d,(st[2].d+st[3].d)/2,st[3].d+.1,L*.52,L*.72,L-4.2]){const i=Math.max(1,st.findIndex(s=>s.d>=d)),a=st[i-1],b=st[i],t=clamp((d-a.d)/Math.max(1e-6,b.d-a.d),0,1),p=a.p.clone().lerp(b.p,t),m=ve.add(form.sleeve(2.09,.42,.1,{seg:32}),'galv');m.position.copy(p);m.quaternion.setFromUnitVectors(up,b.t)}for(const [x,z] of [[2.1,.4],[-1.2,1.75],[.8,1.95]])ve.add(form.screw(.13),'steel',x,66.6,z,[PI/2,0,-Math.atan2(x,z)]);}
 ve.group.userData.eye=[-14,74,0];
 // Gas: black steel pipe down to a tee, a leg below it that catches dirt, a union, then the valve
 const gp=part('gasPipe');W.pipe(gp,iron,RUN.gas,.42,{bend:.55,fat:1.3});{const s=gp.at(...VALVE,[0,AV,0]);s.cyl(iron,.42,3.2,-1.4,0,0,{axis:'x',seg:18});s.cyl(iron,.42,2.4,-5.4,0,0,{axis:'x',seg:18})}W.tee(gp,iron,DROP[0],DROP[1],DROP[2],.42,'y');for(const x of [2,40])W.strap(gp,x,86,BACK,.42,'x');
 const un=part('gasUnion',...VALVE,[0,AV,0]);W.union(un,iron,-3.5,0,0,.42,'x');un.group.userData.eye=[-3.5,0,.6];
 const dl=part('dripLeg',DROP[0],0,DROP[2]);dl.cyl(iron,.42,5,0,11.2,0,{seg:18});dl.cyl(iron,.62,1.1,0,8.5,0,{seg:18,bevel:.12});dl.group.userData.eye=[0,10,.5];
 const gc=W.ballValve(k,part,'gasCock',DROP[0],46,DROP[2],.42,'y',{color:'#f0b400',turn:-.35});refs.gasCock=gc.group.userData.handle;
 // Cold in: from the street through a check valve, down past a shutoff and a tee for the expansion tank
 const cl=part('coldLine');W.pipe(cl,cu,RUN.cold,r34);W.pipe(cl,cu,RUN.branch,r34);W.tee(cl,cu,4,TEE,0,r34,'y',[1,0,0]);W.tee(cl,cu,44,75,BACK,r34,'x',[0,-1,0]);W.pipe(cl,cu,RUN.coldDrop,r34);W.union(cl,'brass',4,63.8,0,r34);W.tee(cl,cu,9.6,TEE,0,r34,'x',[0,1,0]);refs.plug=cl.cyl(cu,.62,1.1,15.5,63.6,0,{seg:20,bevel:.16});refs.plug.userData.keep=true;for(const x of [20,51])W.strap(cl,x,75,BACK,r34,'x');cl.group.userData.eye=[4,70,.5];
 const cs=W.ballValve(k,part,'coldShutoff',4,71,0,r34,'y',{color:'#2f7fd6'});refs.coldShutoff=cs.group.userData.handle;
 const cv=part('checkValve',58,75,BACK);cv.lathe('brass',[[0,1.9],[.62,1.85,.1],[1.02,.9,.4],[1.02,-.9,.4],[.62,-1.85,.1],[0,-1.9]],0,0,0,{seg:30,axis:'x'});cv.cyl('brass',.72,.9,0,1,0,{seg:6,bevel:.06});for(const s of [-1,1])cv.cyl('brass',.72,.8,s*1.9,0,0,{axis:'x',seg:6,bevel:.06});cv.plate(['plastic',{color:'#15191c'}],[[-.8,-.1],[.25,-.1],[.25,-.32],[.85,.02],[.25,.36],[.25,.14],[-.8,.14]],.04,0,0,1.06,{bevel:0,rot:[0,0,PI]});
 refs.expansion=W.expansion(k,part,'expansionTank',15.5,64.2,0,{face:.42,size:'2 GAL',charge:'60 PSI',color:'#7fa6bf'}).group;k.box('galv',.2,.9,.2,15.5,65,-.6);
 refs.gauge=W.gauge(k,part,'houseGauge',9.6,70.6,0,{r:1.75,max:200,step:50,red:150,green:[40,80],unit:'psi'}).group;
 // Hot out, to a mixing valve right at the tub
 const hl=part('hotLine');W.pipe(hl,cu,RUN.hot,r34);W.union(hl,'brass',-4,63.8,0,r34);W.pipe(hl,cu,RUN.mixed,r34);for(const x of [16,33.2])W.strap(hl,x,80.5,BACK,r34,'x');W.strap(hl,-4,74,BACK,r34);hl.group.userData.eye=[-4,66,.5];
 const mv=part('mixValve',36,50,BACK);mv.lathe('brass',[[0,2.4],[.62,2.35,.08],[.62,1.5,.05],[1.15,1.2,.25],[1.15,-1.2,.25],[.62,-1.5,.05],[.62,-2.35,.08],[0,-2.4]],0,0,0,{seg:30});mv.cyl('brass',.62,2.6,1.7,0,0,{axis:'x',seg:20,bevel:.06});mv.cyl(['plastic',{color:'#22282c'}],.85,1.1,0,0,1.5,{axis:'z',seg:20,bevel:.12});for(const [x,y,c] of [[0,1.95,'#d8392e'],[2.4,0,'#2f7fd6']])mv.cyl(['plastic',{color:c}],.68,.28,x,y,0,{axis:x?'x':'y',seg:20,bevel:.03});mv.tube(cu,[[2.9,0,0],[8,0,0]],r34,{bend:.6});W.tee(mv,cu,8,0,0,r34,'y');
 // Laundry tub and its faucet
 const tb=part('tub',40,0,-5),wh=['gloss',{color:'#e9edee',rough:.28}];for(const s of [-1,1]){tb.box(wh,.7,14,21,s*11.2,26.6,0,{r:.3});tb.box(wh,22,14,.7,0,26.6,s*10.2,{r:.3});tb.box(wh,1.7,.9,22.6,s*11.3,33.7,0,{r:.4,s:3});tb.box(wh,23.6,.9,1.7,0,33.7,s*10.6,{r:.4,s:3})}tb.box(wh,22.4,.8,20.6,0,20,0,{r:.3});for(const x of [-1,1])for(const z of [-1,1])tb.cyl('galv',.62,20,x*9.8,10,z*8.6,{r2:.75,seg:16});tb.cyl('chrome',1.6,.14,0,20.5,1.5,{seg:28});tb.tube(['plastic',{color:'#eef0ee'}],[[0,19.7,1.5],[0,9.2,1.5],[0,9.2,-1.9],[0,13,-1.9],[0,13,-12]],.8,{bend:1.5,seg:20});tb.cyl(['plastic',{color:'#e2e5e2'}],1.12,.9,0,17.2,1.5,{seg:20});tb.cyl(['plastic',{color:'#e2e5e2'}],1.12,.9,0,11.6,-1.9,{seg:20});tb.cyl('chrome',1.9,.2,0,13,-11.7,{axis:'z',seg:28});tb.group.userData.eye=[0,30,2];
 const fa=part('faucet',40,43,BACK);fa.box('chrome',9.6,1.3,1.6,0,0,.8,{r:.5,s:3});for(const s of [-1,1])fa.cyl('chrome',.95,.5,s*4,0,-.1,{axis:'z',seg:24});fa.tube('chrome',[[0,.2,1.2],[0,4.8,3.2],[0,5.2,6.6],[0,-1,8]],.42,{bend:1.9,seg:18});fa.cyl('chrome',.55,.7,0,-1.2,8.05,{seg:20,bevel:.08});refs.taps=[-1,1].map(s=>{const t=fa.part(s<0?'hotTap':'coldTap',s*4,.75,.8);t.cyl('chrome',.42,.8,0,.2,0,{seg:18});t.box('chrome',.55,.32,2.7,0,.75,1,{r:.15,s:3});t.cyl(['plastic',{color:s<0?'#d8392e':'#2f7fd6'}],.3,.1,0,.95,0,{seg:18});return t.group});
 // Exhaust fan in the wall
 const ex=part('exhaustFan',62,56,-16.4);for(const s of [-1,1]){ex.box('galv',13,1.1,1.6,0,s*6,0,{r:.15});ex.box('galv',1.1,13,1.6,s*6,0,0,{r:.15})}ex.box(['plastic',{color:'#0b0d0f'}],11,11,.2,0,0,-.7,{r:.05,s:1});ex.box('steel',11,.5,.3,0,0,.55,{r:.1});ex.cyl('steel',1.4,1.6,0,0,.2,{axis:'z',seg:24});const bl=ex.at(0,0,-.2);bl.group.userData.keep=true;bl.add(form.propeller(4.9,.9,4,{root:32,tip:22,chord:.8,thick:.08}),'aluminum',0,0,0,[PI/2,0,0]);refs.fan=bl.group;
 return refs});

/** A long match that has just been blown out. Its tip is at the middle of the group, so where you put it is where it smokes. */
G.smokeMatch=()=>{const g=Rig.gear((k,part)=>{const m=part('smokeMatch');m.cyl(['wood',{color:'#d8b27a'}],.2,11,3.8,-.7,3.8,{rot:[PI/2-.13,0,-PI/4],seg:8});m.ball(['plastic',{color:'#2a1c16',rough:.9}],.36,0,0,0,{seg:12});m.ball(['plastic',{color:'#ff7a3a',glow:'#ff5a1c'}],.13,-.08,.1,-.08,{seg:10});m.group.userData.eye=[2.4,-.4,2.4]});const p=Rig.puff({at:[0,.02,0],n:34,rise:1.15,wide:.16,size:.1,color:'#eef4f7',life:2.8,alpha:.75});g.add(p);g.userData.smoke=p;return g};

Object.assign(Rig.PARTS,{
 basementWall:['Basement wall','The pipes are strapped to it.'],floorDrain:['Floor drain','Water from the pan and the relief valve goes here.'],chimney:['Chimney','Hot gas is lighter than cool air, so it rises and pulls more up behind it. That pull is the draft.'],
 gasPipe:['Gas pipe','Black steel pipe that brings natural gas.'],gasUnion:['Gas union','A joint that comes apart for service. Test it with soap solution. Bubbles mean a leak.'],dripLeg:['Drip leg','A dead end that catches dirt and water before they reach the gas valve.'],gasCock:['Gas shutoff','In line with the pipe is open. Across the pipe is closed.'],
 coldLine:['Cold water line','Street water on its way to the heater.'],coldShutoff:['Cold water shutoff','In line with the pipe is open. Across the pipe is closed.'],checkValve:['Check valve','Lets water in from the street and does not let it go back. That makes the house a closed system.'],
 houseGauge:['Pressure gauge','House water pressure. The relief valve opens at 150 psi, where the red starts.'],hotLine:['Hot water line','Hot water leaves from the very top of the tank.'],mixValve:['Mixing valve','Blends cold into very hot water so what comes out of the tap will not burn anyone.'],tub:['Laundry tub','Hot water ends up here.'],faucet:['Faucet','Open the hot side and cold water moves into the heater at the same moment.'],hotTap:['Hot handle','Opens the hot side.'],coldTap:['Cold handle','Opens the cold side.'],
 exhaustFan:['Exhaust fan','Blows air out of the room. The same amount has to come in from somewhere, and it may come down the chimney.'],smokeMatch:['Smoking match','Its smoke shows which way the air moves.']
});

/* ---------- everything together, alive ---------- */
G.waterRoom=(o={})=>{
 const BASE={kind:'gas',tap:0,used:0,dial:120,cold:55,warm:null,layers:null,exTank:1,house:60,fire:0,pilot:1,yellow:0,baffle:1,dip:1,capped:0,mix:0,vent:0,anode:0,rust:0,sediment:0,boil:0,fan:0,smoke:0,leak:0,gas:1,water:1,room:70,hp:1,flush:0,minutes:0};
 const group=new T.Group(),heater=G.gasHeater(o),room=G.basement(o),H=heater.userData.refs,M=room.userData.refs,inch=g=>g.children[0],hi=inch(heater),ri=inch(room);const match=G.smokeMatch();match.visible=false;group.add(room,heater,match);
 const S={group,heater,room,match,state:{...BASE,...(o.state||{})},BASE,opened:false,xrayed:false,airy:false,shown:null,flows:{}},ears=[];let rig=null,blow=null;
 /* ---------- water ---------- */
 const water=W.body({ri:RI-.06,rf:FL+.05,y0:13,y1:Z.Y1});hi.add(water);water.visible=false;
 const F=(key,host,pts,r,opt)=>{const f=W.flow(host,pts,r,opt);(S.flows[key]||(S.flows[key]=[])).push(f);return f};
 F('cold',ri,RUN.cold,r34);F('grow',ri,RUN.branch,r34);F('coldDrop',ri,RUN.coldDrop,r34);F('hot',ri,RUN.hot,r34);F('mixed',ri,RUN.mixed,r34);F('dip',hi,[[4,61.6,0],[4,20.4,0]],.4);F('hotOut',hi,[[-4,55.8,0],[-4,61.6,0]],.4);F('discharge',hi,[at(AR,R+1.75,50.6),at(AR,R+1.75,5.2)],.4);F('gas',ri,[...RUN.gas].reverse(),.4);
 const cold=W.stream([at(MID,0,0),[0,-1,0]].map(()=>[4,20.6,0]).slice(0,1).concat([[4,18.6,.2],[5,15.6,1.2],[6.6,14.2,3]]),.36);hi.add(cold);
 const pour=W.stream([[40,41.6,BACK+8.05],[40,37,BACK+8.1],[40,20.6,BACK+8.2]],.34),pool=W.live(new T.Mesh(new T.CircleGeometry(3.4,40).rotateX(-PI/2),new T.MeshStandardMaterial({color:'#bfe6ff',transparent:true,opacity:.42,roughness:.08,depthWrite:false})),{shell:true});pool.position.set(40,20.62,BACK+8.2);pool.visible=false;ri.add(pour,pool);
 const [ex,ey,ez]=H.reliefEnd,drip=W.stream([[ex,ey,ez],[ex,ey-2,ez],[ex+.1,.28,ez+.1]],.36),wet=W.live(new T.Mesh(new T.CircleGeometry(3.7,56).rotateX(-PI/2),new T.MeshStandardMaterial({color:'#9fd0ea',transparent:true,opacity:.4,roughness:.05,depthWrite:false})),{shell:true});wet.position.set(ex+.4,.26,ez-.6);wet.visible=false;hi.add(drip,wet);
 const steam=Rig.puff({at:[ex,2,ez],n:46,rise:15,wide:5,size:.3,color:'#e6f1f7',life:2.6,alpha:.3});steam.visible=false;hi.add(steam);
 const flush=W.stream([H.drainEnd,[H.drainEnd[0]*1.04,10,H.drainEnd[2]*1.04],[H.drainEnd[0]*1.06,.8,H.drainEnd[2]*1.06]],.42);hi.add(flush);
 const boil=Rig.puff({at:[0,13.6,0],n:150,rise:26,wide:9,size:.024,color:'#eefaff',life:1.5,alpha:.95,bubble:true});{const p=boil.geometry.attributes.position,q=Rig.rng(5);for(let i=0;i<p.count;i++){const [x,,z]=at(q()*PI*2,3+q()*4.4,0);p.setXYZ(i,x*.8,13.7+q()*.5,z*.8)}}boil.visible=false;hi.add(boil);
 /* ---------- fire and gas ---------- */
 const flames=W.flames(H.ports,{h:2.1,r:.34}),pilot=W.flames([[...at(AV+.62,4.7,7.72),.62]],{h:1.5,r:.26});hi.add(flames,pilot);
 const glow=new T.PointLight('#5f8dff',0,3,1.6);glow.position.set(0,8.6,0);hi.add(glow);
 const leak=Rig.puff({at:[VALVE[0]-2.9,14.9,VALVE[2]-1.6],n:34,rise:11,wide:7,size:.2,color:'#e8d36a',life:3,alpha:.34});leak.visible=false;ri.add(leak);
 /* ---------- hot gas and room air ---------- */
 const ft=p=>p.map(q=>q.map(v=>v/12));
 function air(){if(blow)return;const B=(pts,o)=>{const q=ft(pts),b=Rig.breeze({from:q[0],to:q.at(-1),via:q.slice(1,-1),...o});b.visible=false;group.add(b);return b};
  blow={up:B([[0,7.6,0],[0,14,0],[0,30,0],[0,50,0],[0,64,0],[0,71,-.3],[-4,73.4,-.8],[-24,74.2,-4.4],[-44,75,-8]],{wide:.23,high:.23,n:16,seed:2,size:.02,turn:.3,alpha:.95}),stack:B([[-49.5,71,-8],[-49.5,84,-8],[-49.5,106,-8],[-47,132,-9]],{wide:.42,high:.4,n:12,seed:4,size:.13,turn:.4,alpha:.3}),
   under:[-60,10,70].map((a,i)=>B([at((a-10)*D,24,2.2),at(a*D,13,1.2),at(a*D,6,1.2),at(a*D,2.4,4.8)],{wide:.6,high:.08,n:5,seed:9+i,size:.045,turn:.8})),
   join:[20,110,200,290].map((a,i)=>B([at(a*D,13,58.6),at(a*D,6.5,59.1),at(a*D,3,59.7),at(a*D,1,62),[0,68,0]],{wide:.24,high:.1,n:5,seed:20+i,size:.04,turn:.7})),
   spill:[20,80,140,200,260,320].map((a,i)=>B([[0,66,0],at(a*D,1.4,61),at(a*D,3.4,59.6),at(a*D,7,60.4),at(a*D,13,65),at((a+14)*D,20,72)],{wide:.24,high:.16,n:6,seed:40+i,size:.06,turn:.9})),
   fall:B([[-49.5,106,-8],[-49.5,84,-8],[-47,75.2,-8.2],[-24,74.2,-4.4],[-4,73.4,-.8],[0,71,-.3],[0,63,0]],{wide:.23,high:.23,n:12,seed:6,size:.022,turn:.9}),
   suck:B([[30,40,30],[46,52,8],[60,56,-8],[62,56,-15]],{wide:1.6,high:1.6,n:14,seed:7,size:.06,turn:.9}),
   smokeIn:B([[3.7,59.5,3.7],[3,59.8,3],[2.2,60.1,2.2],[.9,61.6,.9],[0,66,0],[0,71,-.3]],{wide:.05,high:.05,n:7,seed:61,size:.045,turn:.9,alpha:1}),smokeOut:B([[3.7,59.5,3.7],[5.2,60.2,5.4],[8,62.6,8.6],[12,68.6,12.4],[15,78,15.4]],{wide:.12,high:.1,n:8,seed:62,size:.075,turn:.9,alpha:1})};
  if(S.shown)gusts(S.shown)}
 function gusts(n){if(!blow)return;const f=n.fire,d=n.draft,on=S.airy||n.smoke>1.5,see=(b,v)=>[].concat(b).forEach(q=>q.visible=v),go=(b,v)=>[].concat(b).forEach(q=>q.set(v));
  const up=d>.02,full=S.airy&&n.kind!=='hp';see(blow.up,full&&f>.05&&up);see(blow.stack,full&&up&&(f>.05||n.fan<.05));see(blow.under,full&&f>.05);see(blow.join,full&&up);see(blow.spill,on&&!up&&f>.05);see(blow.fall,on&&!up);see(blow.suck,on&&n.fan>.04);see(blow.smokeIn,n.smoke>1.5&&up);see(blow.smokeOut,n.smoke>1.5&&!up);
  go(blow.up,{t0:230,t1:n.baffle?150:205,speed:(n.baffle?1:2.1)*(.35+.65*Math.abs(d))});go(blow.stack,{t0:n.baffle?104:150,t1:n.baffle?92:120,speed:.25+.75*d*f});go(blow.under,{t0:n.room,t1:n.room+8,speed:.8*f});go(blow.join,{t0:n.room,t1:105,speed:.3+1.1*Math.max(0,d)});go(blow.spill,{t0:200,t1:130,speed:.3+.9*Math.abs(d)});go(blow.fall,{t0:48,t1:62,speed:.4+.8*Math.abs(d)});go(blow.suck,{t0:n.room,t1:n.room,speed:.3+1.4*n.fan});go(blow.smokeIn,{t0:76,t1:80,speed:.35+1.2*Math.max(0,d)});go(blow.smokeOut,{t0:76,t1:80,speed:.4+.7*Math.abs(d)})}
 /* ---------- what follows from the conditions ---------- */
 function work(s){
  let t=s.layers;if(!t){if(s.warm!==null)t=new Array(K.N).fill(s.warm);else t=K.drawn(s.used,{hot:s.dial,cold:s.cold});if(!s.dip&&s.tap>0)t=t.map((v,i)=>i<K.N-5?s.dial:mix(s.dial,s.cold,.12+.32*Math.min(1,(i-(K.N-6))/3)))}
  const out=t[K.N-1],mean=K.mean(t),grown=s.warm===null?0:Math.max(0,K.grow(38,50,s.warm)),free=s.exTank?K.cushion(2,s.house,grown):s.house+grown/.0008,hot=out>=209.9,high=free>=150,relief=!s.capped&&(hot||high)?1:0,psi=s.capped?free:Math.min(150,free),tapT=s.mix?Math.min(out,120):out,draft=clamp(1-1.9*s.fan,-1,1),h=s.kind==='hp'?K.heatPump({room:s.room,water:Math.max(60,mean)}):{cop:0,heat:0,air:0,watts:0,leaving:s.room};
  return{...s,cop:h.cop,watts:s.hp?h.watts:0,heatIn:s.hp?h.heat:0,fromAir:s.hp?h.air:0,leaving:s.hp?h.leaving:s.room,layers:t,out,mean,bottom:t[0],top:out,grown,psi,relief,tapT,draft,flow:s.tap,left:Math.max(0,38-s.used),burnText:K.burnText(tapT),tankBurn:K.burnText(out),germs:K.germs(s.used||s.warm!==null?mean:out),gone:s.anode*100,fanPct:s.fan*100}}
 /* ---------- the heat pump heater that can stand in its place ---------- */
 let hp=null;const GASONLY=['vent','gasPipe','gasUnion','dripLeg','gasCock'];
 function hybrid(){if(hp||!G.heatPumpHeater)return hp;const Q=G.hybridSize,g=G.heatPumpHeater(o),r=g.userData.refs,h=inch(g),w=W.body({ri:Q.RI-.06,rf:.04,y0:4.4,y1:Q.Y1,dome:1.2,motes:240}),run=(path,rad,opt={})=>{const geo=form.tube(path,rad,{seg:opt.seg||8,caps:false,bend:opt.bend??.6}),f=Rig.flow(geo,{r:opt.scale||rad*1.4,length:geo.userData.length,coil:opt.coil});h.add(f);return f},R4=r.runs;
  h.add(w);const f={condenser:run(R4.condenser,.24,{coil:true,scale:.42}),hot:run(R4.hot,.15,{bend:.7}),liq:run(R4.liq,.13),mixd:run(R4.mixd,.11,{bend:.5}),suc:run(R4.suc,.2,{bend:.8})},q=ft([at(Q.AE,34,46),at(Q.AE,19,53),at(Q.AE,9,54),at(Q.AE,2,54.4),at(130*D,8,54.4),at(130*D,18,55),at(128*D,30,58)]),b=Rig.breeze({from:q[0],to:q.at(-1),via:q.slice(1,-1),wide:.85,high:.8,n:20,seed:14,size:.06,turn:.47,shape:s=>s<.2?1.25-s:s>.75?.75+(s-.75)*2:.85});
  g.add(b);group.add(g);hp={g,w,f,b,fan:r.fan,cut:'hpCut'};rig?.settle?.();return hp}
 function paintHybrid(n){
  const on=n.kind==='hp';if(on)hybrid();if(!hp)return;hp.g.visible=on;if(!on)return;hp.w.userData.set(n.layers);hp.w.visible=S.opened;const sp=n.hp?1:0,wet=n.mean,cond=wet+15,ev=n.room-24;for(const k in hp.f)hp.f[k].visible=S.xrayed||S.opened&&k==='condenser';
  hp.f.hot.set({t0:cond+55,t1:cond+50,q0:1,q1:1,speed:sp});hp.f.condenser.set({t0:cond+50,t1:cond-4,q0:1,q1:0,speed:sp});hp.f.liq.set({t0:cond-4,t1:cond-6,q0:0,q1:0,speed:sp*.8});hp.f.mixd.set({t0:ev,t1:ev,q0:.25,q1:.25,speed:sp});hp.f.suc.set({t0:ev+8,t1:ev+10,q0:1,q1:1,speed:sp});hp.b.visible=S.airy&&sp>0;hp.b.set({t0:n.room,t1:Math.max(20,n.leaving-6),speed:sp*1.1})}
 S.now=work(S.state);
 function paint(n){
  const gasKind=n.kind!=='hp';heater.visible=gasKind;for(const p of GASONLY){const g=room.getObjectByName(p);if(g)g.visible=gasKind}paintHybrid(n);
  water.userData.set(n.layers);const lit=n.gas?n.fire:0;flames.userData.set({on:lit,bad:n.yellow});pilot.userData.set({on:n.gas&&n.pilot?1:0,bad:n.yellow*.6});glow.color.set(n.yellow>.5?'#ffa345':'#5f8dff');glow.intensity=lit*2.2+(n.gas&&n.pilot?.12:0);
  H.rod.userData.set(n.anode);H.spots.forEach((m,i)=>m.scale.setScalar(Math.max(.001,clamp(n.rust*1.7-i*.06,0,1))));H.bed.scale.y=Math.max(.001,n.sediment);H.bed.visible=n.sediment>.01;boil.visible=n.boil>.05&&S.opened;boil.set({alpha:.95*n.boil});
  H.dip.whole.visible=!!n.dip;H.dip.snap.visible=!n.dip;H.dial.rotation.z=-(clamp(n.dial,80,165)-120)*1.75*D;
  M.expansion.visible=!!n.exTank;M.plug.visible=!n.exTank;M.expansion.userData.set(n.grown/2);M.expansion.userData.warm(mix(62,n.mean,.25));M.gauge.userData.set(n.psi);
  const run=n.tap/3,cut=n.water?1:0;for(const [k,v] of Object.entries({cold:{t0:n.cold,t1:n.cold,speed:run*.9},grow:{t0:n.cold+8,t1:n.cold+8,speed:n.grown>.01?.12:0},coldDrop:{t0:n.cold,t1:n.cold,speed:n.mix?run*.5:0},hot:{t0:n.out,t1:n.out-1,speed:run*.9},mixed:{t0:n.tapT,t1:n.tapT,speed:run*.9},dip:{t0:n.cold,t1:n.dip?n.cold+3:n.cold,speed:n.dip?run*.9:0},hotOut:{t0:n.out,t1:n.out,speed:run*.9},discharge:{t0:Math.max(150,n.out),t1:Math.max(140,n.out-20),speed:n.relief*1.4},gas:{t0:88,t1:88,speed:lit*.5}}))for(const f of S.flows[k])f.set({q0:k==='gas'?1:0,q1:k==='gas'?1:0,...v});
  cold.userData.set({on:run>.02&&n.dip&&S.opened?1:0,t:n.cold});pour.userData.set({on:run>.02?1:0,t:n.tapT});pool.visible=run>.02;if(pool.visible)pool.material.color.copy(Rig.heat(n.tapT)).lerp(new T.Color('#dff2fc'),.5);M.taps[0].rotation.y=-Math.max(run,n.vent)*1.1;
  drip.userData.set({on:n.relief,t:Math.max(150,n.out)});wet.visible=n.relief>.02;steam.visible=n.relief>.4&&n.out>150;H.lever.rotation.x=-n.relief*.42;H.cap.visible=!!n.capped;flush.userData.set({on:n.flush,t:n.bottom});H.drain.rotation.y=n.flush*2.6;
  leak.visible=n.leak>.02;leak.set({alpha:.34*n.leak});match.visible=n.smoke>.5;match.userData.smoke.visible=n.smoke<1.5;M.gasCock.rotation.z=n.gas?0:PI/2;M.coldShutoff.rotation.z=n.water?0:PI/2;for(const k in S.flows)for(const f of S.flows[k])f.visible=S.xrayed&&(k!=='gas'||gasKind)&&(k!=='discharge'||n.relief>.02)&&(k!=='grow'||!!n.exTank)&&(k!=='dip'||!!n.dip);gusts(n);if(n.smoke>.5||S.airy)air();rig?.shade()}
 S.hood=[3.7/12,59.4/12,3.7/12];H.lever=heater.getObjectByName('reliefLever');H.cap=heater.getObjectByName('cap');H.drain=heater.getObjectByName('drainHandle');
 /** Change conditions. Everything glides to its new place over `ms`, so you can watch cause and effect. */
 S.set=(v={},ms=900)=>{const st=S.state,fresh=v.kind==='hp'&&!hp;Object.assign(st,v);if(fresh&&hybrid()&&rig){if(S.xrayed)rig.glass(HYB,true,0,true);if(S.opened)rig.glass(['hpCut','hpShroud'],true,0).then(()=>rig.show('hpCut',false))}if(('used'in v||'dial'in v||'dip'in v||'tap'in v)&&!('layers'in v))st.layers=null;if('used'in v&&!('warm'in v))st.warm=null;const next=work(st),from=S.shown||S.now;S.now=next;const keys=Object.keys(next).filter(k=>typeof next[k]==='number'&&typeof from[k]==='number'),show=t=>{const m={...next};for(const k of keys)m[k]=mix(from[k],next[k],t);m.layers=next.layers.map((q,i)=>mix(from.layers[i],q,t));m.burnText=K.burnText(m.tapT);m.tankBurn=K.burnText(m.out);m.germs=K.germs(m.mean);S.shown=m;paint(m);for(const f of ears)f(m,t)};S._go=(S._go||0)+1;const id=S._go;if(!rig||ms<=0){show(1);return Promise.resolve(next)}return rig.go(ms,t=>{if(id===S._go)show(t)}).then(()=>next)};
 /** Let time go by. The live tank decides when the burner comes on. */
 S.run=(minutes,ms=4000,opt={})=>{const st=S.state,tank=K.make({set:st.dial,cold:st.cold,tap:st.tap,room:st.room,t:S.now.layers,sediment:st.sediment,dip:!!st.dip,gas:!!st.gas,tank:st.exTank?2:0,...opt});let done=0;S._go=(S._go||0)+1;const id=S._go;return rig.go(ms,t=>{if(id!==S._go)return;const want=minutes*60*t;K.step(tank,Math.max(0,want-done));done=want;st.layers=tank.t.slice();st.fire=tank.firing?1:0;st.minutes=want/60;S.now=work(st);S.shown=S.now;paint(S.now);for(const f of ears)f(S.now,t)},'line').then(()=>S.now)};
 S.on=(k,f)=>{ears.push(f);return()=>ears.splice(ears.indexOf(f),1)};
 const GLASS=['coldLine','hotLine','heatTraps','reliefPipe','flue','vent','draftHood','gasPipe'],HYB=['hpCondenser','hpLines'];
 S.only=keys=>{for(const k in S.flows)for(const f of S.flows[k])f.set({lit:!keys||keys.includes(k)?1:.12})};
 S.xray=(on=true,ms=700)=>{S.xrayed=on;if(S.shown)paint(S.shown);return rig.glass(hp?[...GLASS,...HYB]:GLASS,on,ms,true)};
 S.open=(on=true,ms=700)=>{S.opened=on;water.visible=on;const cut=hp?['cutaway','hpCut']:['cutaway'];if(!on)rig.show(cut,true);if(S.shown)paint(S.shown);return rig.glass(hp?[...cut,'burnerDoor','hpShroud']:[...cut,'burnerDoor'],on,ms).then(()=>{if(S.opened)rig.show(cut,false)})};
 S.breeze=(on=true)=>{S.airy=on;if(on)air();if(S.shown)gusts(S.shown)};
 S.attach=r=>{rig=r;S.rig=r;let spin=0;r.tick(dt=>{const n=S.shown||S.now;water.userData.move(dt,n.tap/3*.8+n.fire*.35+n.relief*.6,n.fire*n.gas);spin+=(n.fan-spin)*Math.min(1,dt*2);M.fan.rotation.z-=dt*spin*16;if(hp?.g.visible){hp.w.userData.move(dt,n.tap/3*.8+.3*n.hp,.12*n.hp);hp.fan.rotation.z-=dt*13*n.hp}});S.set({},0);return S};
 return S};
})();
