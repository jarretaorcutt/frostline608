/* Inside the gold mine, the last part: which places see which, what happens when something is used, what the meters read, and the light.
   The rock is in mine.rock.js, the haze and the cap lamp in mine.haze.js, the rooms in the other mine.*.js files. Where everything stands and every word is in mine.world.js. */
(function(){
'use strict';
const In=window.Inside,W=window.InsideWorlds&&window.InsideWorlds.mine,M=In&&In.mine;if(!In||!W||!M||!M.stuff)return;
const PI=Math.PI,n0=v=>Math.round(v).toLocaleString('en-US'),deg=v=>Math.round(v)+'°F',clamp=(v,a,b)=>v<a?a:v>b?b:v,FS=()=>window.FrostSound,HZ=M.HZ,LY=W.LY,Z=M.zones;
const under=y=>y<-420;
/* This zone draws nothing. The engine always builds it first, so the haze is ready before anything else is. */
Z.walls={make(z){M.hazeOn()}};
const LEVEL=['rockA','rockB','holds','drift'];
/* The numbers that set how it looks down there, in one place. Haze is per foot. cap is the lamp on your hat. */
const LOOK=M.look={haze:.0011,humid:.0007,smoke:.07,soot:.0022,shaft:.0012,glow:.004,left:.03,edge:9,cap:104,beam:1.4,halo:1.1,most:.07,mostSmoke:.17,streak:.5,card:260,env:.26,hemi:.03,exposure:1.5,shade:.42,shadeSmoke:.1,bloom:.2,back:'#0a0b0d',near:30,far:190,reach:14};
let kept=null;   // how the picture was finished before a visitor went down

/* ---------- the air in the dead end ---------- */
/* fill: feet of tube that are full. push: how far out clean air has come, as a z. thick: smoke left, 0 to 1. soot: what the monitor reads. Everything runs sped up, about eight times. */
const air=M.air={fill:-9,round:0,push:-72,thick:1,soot:0,flow:0,fan:0,shown:-1,wait:0};
const BAG=62,FAR=22,FASTER=8;
/** jump: motion is turned off, so go straight to where things settle. */
function breathe(N,dt,jump){
 const st=N.st,o=N.o,h=W.heading(N.d,o),on=!!st.fan,a=air,go=(v,to,by)=>jump?to:v+clamp(to-v,-by*dt,by*dt);
 a.fan=go(a.fan,on?1:0,on?.6:.45);if(on){a.round=1;a.fill=go(a.fill,BAG+8,34)}else{a.round=go(a.round,0,.5);if(!a.round)a.fill=-9}
 const blowing=on&&a.fill>BAG;if(blowing){a.push=go(a.push,FAR,7+Math.min(6,h.q/9000));a.thick=go(a.thick,st.loader?.1*clamp(o.dpm/900,0,1):0,.075)}
 // With the fan off the engine fouls the air, and fumes still come out of the broken rock.
 else{const to=st.loader&&N.d.diesel!=='bev'?1:st.aired?.4:1;a.push=go(a.push,-72,on?0:3.2);if(a.push<-60||a.thick<to)a.thick=go(a.thick,to,st.loader?.09:.03)}
 if(blowing&&a.push>0)st.aired=true;
 const wash=h.q/W.HEAD.ft3*(blowing?1:.03),make=st.loader?o.dpm*h.q/W.HEAD.ft3:0;if(!jump)a.soot=clamp(a.soot+(make-wash*a.soot)*dt/60*FASTER,0,9999);else a.soot=st.loader?blowing?o.dpm:9999:0;
 M.soot=a.soot;a.flow+=dt*(blowing?.085:.0035);
 a.wait-=dt;const now=Math.round(a.soot/(a.soot>500?20:4));if(a.wait<=0&&now!==a.shown){a.shown=now;a.wait=.2;const z=N.zones.get('heading');if(z&&z.g.visible)z.paper.paint(true)}}

In.add('mine',{
 name:'gold mine',start:'front',into:'dry',sound:'mine',far:300,state:{},zones:Z,
 // A longer lens than the usual one on a wide screen: more tunnel, and drums near the edge do not lean. Phones keep the usual one.
 fov:a=>a>1.15?50:undefined,
 door:()=>({x:-101,y:6,z:-58,yaw:0,tilt:.12,dist:30}),above:e=>({x:clamp(e.x,-150,130),y:under(e.y)?-60:4,z:e.z,yaw:e.yaw,tilt:.3,dist:60}),
 world:(d,o,act,st)=>W.make(d,o,act,st),roomOf:g=>g.room,
 sees:{site:['site','dry','collar','shaft','cooler'],yard:['site','dry','collar','shaft','cooler'],dry:['dry','site'],collar:['collar','shaft','site'],cooler:['cooler','site'],
  ride:['shaft','station','collar','rockA','holds','drift'],station:['station','shaft','raise',...LEVEL],stub:['station',...LEVEL],drift:[...LEVEL,'station','heading','bulk','refuge:refuge','raise'],heading:[...LEVEL,'heading'],bay:[...LEVEL,'heading'],refuge:['rockB','holds','refuge','bulk','drift:refuge','raise:refuge'],raise:[...LEVEL,'raise','bulk']},
 parts:{headframe:'collar',shaft:'cage',level:'drift',face:'face',cooler:'cooler',chiller:'plant',crusher:'crusher',fan:'fan',refuge:'refuge',raise:'raise'},
 enter(N,room){const st=N.st;st.cage=()=>N.walk&&N.walk.place.lift.cage;if(room&&under(N.walk.body.g)&&!st.lamp){st.lamp=st.tag=st.rescuer=true;In.refresh()}},
 leave(){M.hazeOff();const fin=In.gl&&In.gl.post&&In.gl.post.uniforms;if(fin&&kept){fin.shade.value=kept.shade;fin.glow.value=kept.glow}},
 act(id,N){
  const st=N.st,l=N.walk.place.lift.cage,hear=M.hear||(()=>{});hear({tag:'tink',lamp:'clank',rescuer:'clank',loader:st.loader?'quit':N.d.diesel==='bev'?'electric':'diesel',valve:st.valve?'clank':'hiss',reg:'clank',down:'clank',up:'clank',probe:'drill',wet:'whir',auxctl:st.fan?'fanOff':'fan',slow:st.slow?'fan':'fanOff',sprays:N.d.cool>0?'clank':'hiss',bar:['tap','fall'][st.bar||0]}[id]);
  if(id==='tag'||id==='lamp'||id==='rescuer'||id==='loader'||id==='valve'||id==='reg'||id==='slow')st[id]=!st[id];
  if(id==='down'||id==='up'){const to=id==='down'?1:0;if(l.at===to)return'The cage is already here.';N.walk.ride('cage',to);
   // Turn to the gate, with the board near the top of the view. That is where the rock goes by.
   const b=N.walk.body,y=b.yaw-2*PI*Math.round(b.yaw/(2*PI)),p=b.pitch;N.run(1.3,t=>{const k=t*t*(3-2*t);b.yaw=y*(1-k);b.pitch=p+(.1-p)*k});return to?W.fall(N.d,N.o):''}   // on the way down the card says why the two numbers on the board differ
  if(id==='probe'){st.probe=!st.probe;const a=W.airAt(N.d,N.o,st,-42,LY+5,8,{id:'drift'}),hot=N.o.rockT,cool=(a.db+hot)/2;N.run(4.2,t=>{const u=st.probe?t:1-t;M.probe&&M.probe(u);M.probeT=cool+(hot-cool)*Math.pow(u,.8);N.zones.get('drift')?.paper.paint(true)});return}
  if(id==='bar'){const was=st.bar||0;st.bar=Math.min(2,was+1);if(was<2&&M.loose)N.run(was?1.1:.5,t=>M.loose(was,t));return}
  if(id==='wet'){st.spun=false;const live=()=>N.zones.get('heading')?.paper.paint(true);live();N.run(2.8,t=>M.spin&&M.spin(t*PI*16),()=>{st.spun=true;M.spin&&M.spin(0);live()});return}
  if(id==='auxctl')st.fan=!st.fan;
  if(id==='engine')return void N.design({diesel:{t2:'t4',t4:'bev',bev:'t2'}[N.d.diesel]});if(id==='sprays')return void N.design({cool:N.d.cool>0?0:W.TON});if(id==='vod')return void N.design({vod:!N.d.vod});if(id==='dust')return void N.design({dust:{none:'spray',spray:'bag',bag:'none'}[N.d.dust]})},
 meters(N,e,room){
  if(!room)return[];const a=W.airAt(N.d,N.o,N.st,e.x,e.y-5.3,e.z,room),v=W.windAt(N.d,N.o,N.st,e.x,e.y,e.z,room),out=[];if(a.ft>5)out.push(['Depth',n0(a.ft)+' ft']);out.push([room.out?'Outside':'Air here',deg(a.db),a.db>=95?'warm':'']);
  if(a.wb!==null&&!under(e.y)&&!room.out)out.push(['Wet bulb',deg(a.wb),a.wb<60?'cold':'']);if(a.rock&&a.ft>5)out.push(['Rock',deg(a.rock),a.rock>=95?'warm':'']);if(v!==null)out.push(['Air speed',v<20?'Still':n0(Math.round(v/10)*10)+' ft/min',v<20&&room.id!=='refuge'?'warm':'']);return out},
 /* The reading you carry with you: the wet bulb where you stand, against the two numbers miners go by, and what it means for a person. */
 bar(N,e,room){
  if(!room||!under(e.y)||room.id==='ride')return null;const a=W.airAt(N.d,N.o,N.st,e.x,e.y-5.3,e.z,room),v=room.id==='refuge'?null:W.windAt(N.d,N.o,N.st,e.x,e.y,e.z,room),p=W.person(a.wb,v);
  return{label:innerWidth<420?'Wet bulb':'Wet bulb here',value:a.wb,unit:'°F',min:60,max:100,marks:[[82,'Limit'],[90,'Stop']],tone:{good:'good',warm:'ok',slow:'loud',stop:'loud'}[p[0]],say:p[1]}},
 loud:(N,e,room)=>!room?null:room.out?62:{ride:84,station:72,drift:70,heading:N.st.fan?88:N.st.loader?95:58,refuge:40,cooler:80,dry:48}[room.id]||60,
 light:(N,room)=>{if(!room||room.out)return{};if(room.id==='dry')return{env:.8,exposure:1.05};if(room.id==='collar')return{env:.6,exposure:1.1};if(room.id==='cooler')return{env:.7};
  return{key:['#dfe9f5',0],hemi:['#aeb9c4','#4a4036',LOOK.hemi],env:LOOK.env,exposure:LOOK.exposure,reach:LOOK.reach,haze:[LOOK.back,LOOK.near,LOOK.far]}},
 shine:(N,r)=>!!r&&(r.id==='dry'||r.id==='cooler'),
 tick(N,dt,time){
  const e=N.walk.eye,y=e.y,room=N.room,out=!room||room.out||y>-6,d=N.d,o=N.o,st=N.st;
  // No sun reaches down here, so no time goes into its shadows. Back at the top they are drawn afresh.
  if(!out){N.shade=false;N.sx=e.x;N.sz=e.z;air.under=true}else if(air.under){air.under=false;N.shade=true}
  // The dead end is round a corner. From far along the drift nobody can see into it, so it is not drawn.
  const h=N.zones.get('heading');if(h&&N.shown)h.g.visible=N.shown.has('heading')&&!(room&&room.id==='drift'&&(e.x<-6||e.x>38));
  breathe(N,dt,N.calm());const a=air,wet=clamp((o.wb-80)/12,0,1);
  HZ[7]=out?0:1+time;HZ[0]=LOOK.haze+LOOK.humid*wet;HZ[1]=LOOK.smoke*a.thick;HZ[2]=a.push;HZ[3]=LOOK.edge;HZ[11]=LOOK.left;HZ[8]=LOOK.glow;HZ[9]=LOOK.soot*clamp(o.dpm/900,0,1.3);HZ[10]=LOOK.shaft;HZ[4]=1;HZ[5]=.985;HZ[6]=.95;HZ[12]=LOOK.beam;HZ[13]=LOOK.halo;HZ[14]=LOOK.most;HZ[15]=LOOK.mostSmoke;
  M.capLamp(e,dt,out||st.dark?0:LOOK.cap);
  M.uS.value.set(time,.34*a.thick,a.push,a.flow);const cap=M.cap;if(cap)M.uL.value.set(cap.position.x,cap.position.y,cap.position.z,cap.intensity/LOOK.cap*LOOK.card);
  // Contact shade is worked out after the haze, so in thick air it would draw dark lines on top of the smoke.
  const fin=In.gl&&In.gl.post&&In.gl.post.uniforms;if(fin){kept=kept||{shade:fin.shade.value,glow:fin.glow.value};const here=e.x>5&&e.x<24&&e.z<8?a.thick*clamp((e.z-a.push)/12,0,1):0;fin.shade.value=out?kept.shade:LOOK.shade+(LOOK.shadeSmoke-LOOK.shade)*here;fin.glow.value=out?kept.glow:LOOK.bloom}
  // Walk away from the cage and it comes along to your level by itself, so it is never on the wrong side of you.
  const l=N.walk.place.lift.cage,b=N.walk.body,want=under(b.g)?1:0,inside=b.x>l.box[0]-.5&&b.x<l.box[1]+.5&&b.z>l.box[2]-7&&b.z<l.box[3]+.5;if(l.to===null&&l.at!==want&&!inside){l.at=want;l.y=l.stops[want].y}
  const top=W.shaftAir(d,o,d.depth),blow=a.fan*clamp((a.fill-40)/22,0,1);M.uW.value.set(time,blow,(st.reg?.12:1)*(st.slow?.6:1),out||st.calmAir?0:LOOK.streak);M.uT.value.set(top.wb,o.wb,LOOK.smoke*a.thick*.8,a.push);
  M.uF.value.set(a.fill,a.round,time,0);M.rockU.rk.value.set(clamp((2600-N.d.depth)/2200,0,1),wet,250000/N.d.depth,0);M.fanSpeed=a.fan},
 tools:[{id:'air',name:N=>N.st.calmAir?'Show the air':'Hide the air',on:N=>!N.st.calmAir,when:N=>under(N.walk.body.g),press(N){N.st.calmAir=!N.st.calmAir}},{id:'dark',name:'Cap lamp off',on:N=>!!N.st.dark,when:N=>under(N.walk.body.g),press(N){N.st.dark=!N.st.dark}},{id:'sound',name:()=>FS()&&!FS().muted?'Sound on':'Sound off',on:()=>!!FS()&&!FS().muted,press(){FS()?.setMuted(!FS().muted)}}]});
})();
