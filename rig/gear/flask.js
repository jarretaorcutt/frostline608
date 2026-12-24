/* Rig gear: a glass pressure vessel on a stand, with a gauge on top, a thermometer and refrigerant inside, drawn as balls. Built in inches, comes back in feet.
   const f=Rig.Gear.flask();
   f.userData.set({level:0..1 liquid, temp:°F, seen:true the display shows the temperature, mix:[shares in the liquid], vap:[shares in the vapor], air:0..1, boil:0..1, dew:0..1, thick:0..1 how much vapor, tube:true a water tube runs through, ice:0..1})
   f.userData.colors(['#..'])      one color for each part of a blend
   f.userData.gauge(psia,max)      the needle, and the top of the scale in psig
   f.userData.tick(dt)
   Part names: flaskGlass flaskGauge flaskThermo vaporOut liquidOut waterTube. Balls are far too big, of course. */
(function(){
'use strict';
const T=THREE,Rig=window.Rig,G=Rig.Gear||(Rig.Gear={}),{mix}=Rig,clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),PI=Math.PI,Y0=5.5,Y1=18.5,R0=3,N=230,V=110,AIR='#ffc759',DARK=['powder',{color:'#1f272c'}],STL=['stainless',{streak:[0,0,0,0],grain:[3,.002,.05,.03],rough:.23}];
Object.assign(Rig.PARTS,{flaskGlass:['Glass vessel','Refrigerant sealed inside. Liquid lies at the bottom and vapor fills the rest.'],flaskGauge:['Pressure gauge','Reads the push of everything in the vapor space. Below zero it reads inches of mercury vacuum.'],flaskThermo:['Thermometer','The temperature of what is inside.'],vaporOut:['Vapor valve','Opens at the top, so vapor comes out.'],liquidOut:['Liquid valve','Opens at the bottom, so liquid comes out.'],waterTube:['Water tube','Copper on a real chiller. Here it is glass, so you can see the water.']});
const inkOf=(g,px,w=800)=>{g.font=`${w} ${px}px Inter,"Segoe UI",Arial,sans-serif`},turnOf=(v,max)=>v<0?.18*(1+v/14.7):.18+.82*Math.min(1.02,v/max);
G.flask=()=>{
 const R={},now={level:.5,temp:70,seen:true,mix:[1],vap:null,air:0,boil:0,dew:0,thick:.4,tube:false,ice:0};let max=400,needle=0,to=0,colors=['#7fd0f5'];
 const m=Rig.gear((k,part)=>{
  k.box(DARK,15,1,11,0,.5,0,{r:.3});for(const x of [-6.6,6.6])for(const z of [-4.6,4.6])k.cyl('rubber',.7,.5,x,-.1,z);
  for(const a of [.6,2.5,3.8,5.6])k.cyl(STL,.42,4,Math.cos(a)*3.4,2.8,Math.sin(a)*3.4);for(const y of [Y0-.45,Y1+.45])k.cyl(STL,4.7,.9,0,y,0,{bevel:.12,seg:56});
  for(let i=0;i<6;i++){const a=i*PI/3+PI/6,x=Math.cos(a)*4.15,z=Math.sin(a)*4.15;k.cyl(STL,.17,Y1-Y0+2.6,x,(Y0+Y1)/2,z);for(const y of [Y0-1.1,Y1+1.1])k.cyl(STL,.36,.4,x,y,z,{seg:6})}
  const gl=part('flaskGlass');gl.sleeve(['glass',{clear:.08,rough:.03}],R0+.32,Y1-Y0,.3,0,(Y0+Y1)/2,0,{seg:64});
  // The gauge
  k.cyl('brass',.42,2.2,0,Y1+1.9,0);const g=part('flaskGauge',0,Y1+6.1,0);g.lathe(DARK,[[0,.7],[3.5,.7,.1],[3.6,-.7,.3],[0,-.7]],0,0,0,{axis:'z',seg:64});g.lathe('chrome',[[3.2,.86],[3.62,.86,.1],[3.62,.5],[3.2,.5]],0,0,0,{axis:'z',seg:64});
  R.dial=Rig.print(760,760,(c,w)=>{const o=w/2;c.fillStyle='#f3f6f2';c.beginPath();c.arc(o,o,o,0,7);c.fill();const A=v=>-.75*PI-PI/2+1.5*PI*turnOf(v,max)+0;
   const tick=(v,a,b,l,col)=>{const f=A(v);c.strokeStyle=col;c.lineWidth=l;c.beginPath();c.moveTo(o+Math.cos(f)*a,o+Math.sin(f)*a);c.lineTo(o+Math.cos(f)*b,o+Math.sin(f)*b);c.stroke()},word=(t,v,r,px,col)=>{const f=A(v);inkOf(c,px);c.fillStyle=col;c.fillText(t,o+Math.cos(f)*r,o+Math.sin(f)*r)};c.textAlign='center';c.textBaseline='middle';
   for(const h of [30,20,10]){const v=-h/2.036;tick(v,o-24,o-66,7,'#1d6b45');word(h,v,o-104,44,'#1d6b45')}const st=max/4;for(let v=0;v<=max+1;v+=st/5)tick(v,o-24,o-46,4,'#15191c');for(let v=0;v<=max+1;v+=st){tick(v,o-24,o-70,8,'#15191c');word(Math.round(v),v,o-112,52,'#111')}
   c.fillStyle='#111';inkOf(c,46);c.fillText('psig',o,o+150);c.fillStyle='#1d6b45';inkOf(c,30,700);c.fillText('green: in. Hg vacuum',o,o+262)},{roughness:.55});g.add(new T.CircleGeometry(3.25,64),R.dial,0,0,.72).castShadow=false;
  const nd=g.at(0,0,.8);nd.group.userData.keep=true;nd.box(['paint',{color:'#c3271b'}],.16,2.7,.06,0,1.05,0,{r:.02});nd.box(['paint',{color:'#c3271b'}],.3,.8,.06,0,-.4,0,{r:.02});g.cyl('chrome',.3,.2,0,0,.88,{axis:'z'});R.needle=nd.group;
  // Thermometer
  const t=part('flaskThermo',7.3,11.6,1.2);t.box(DARK,4.6,3.2,1,0,0,0,{r:.35});R.read=Rig.print(460,300,(c,w,h)=>{c.fillStyle='#08161c';c.fillRect(0,0,w,h);c.textAlign='center';c.textBaseline='middle';inkOf(c,150);c.fillStyle='#8ff0c0';c.fillText(now.seen?Math.round(now.temp)+'°F':'––',w/2,h/2+8)},{roughness:.4});R.read.emissive=new T.Color('#fff');R.read.emissiveMap=R.read.map;R.read.emissiveIntensity=1.1;t.print(R.read,4.1,2.67,0,0,.52);t.cyl(DARK,.3,9.6,0,-6.2,-.2);t.tube('steel',[[-1.6,-.9,0],[-3,-1.6,-.6],[-4.6,-1.6,-1]],.14,{bend:1});
  // Valves
  const vo=part('vaporOut',-2.3,Y1+.9,0);vo.tube('brass',[[0,0,0],[0,1.5,0],[-3.3,1.5,0]],.34,{bend:.7});vo.cyl('brass',.62,1.1,-1.8,1.5,0,{axis:'x',seg:6});vo.box(['paint',{color:'#2467c9'}],2.1,.24,.5,-1.8,2.4,0,{r:.1});vo.cyl('brass',.2,.8,-1.8,2,0);
  const lo=part('liquidOut',2.3,Y0-.9,0);lo.tube('brass',[[0,0,0],[0,-1.6,0],[4.2,-1.6,0]],.34,{bend:.7});lo.cyl('brass',.62,1.1,2.6,-1.6,0,{axis:'x',seg:6});lo.box(['paint',{color:'#c3271b'}],2.1,.24,.5,2.6,-.7,0,{r:.1});lo.cyl('brass',.2,.8,2.6,-1.1,0);
  const w=part('waterTube',0,Y0+2.3,0);w.group.userData.keep=true;w.sleeve('glass',.86,13.4,.1,0,0,0,{axis:'x',seg:28});for(const x of [-6.9,6.9]){w.cyl('brass',1.05,.9,x,0,0,{axis:'x',seg:6});w.cyl('copper',.7,2,x*1.18,0,0,{axis:'x'})}
  R.water=new T.MeshStandardMaterial({color:'#2f86d6',roughness:.1,transparent:true,opacity:.75,emissive:'#0d4a86',emissiveIntensity:.5});const wm=w.cyl(R.water,.72,13.2,0,0,0,{axis:'x'});wm.castShadow=false;R.tube=w.group});
 const S=1/12,add=(geo,mat,order)=>{const q=new T.Mesh(geo,mat);q.renderOrder=order;q.userData.loose=true;m.add(q);return q};
 R.body=new T.MeshStandardMaterial({color:'#58b8e8',roughness:.08,transparent:true,opacity:.34,depthWrite:false,emissive:'#1b6d9c',emissiveIntensity:.45});R.liquid=add(new T.CylinderGeometry((R0-.03)*S,(R0-.03)*S,1,56).translate(0,.5,0),R.body,4);R.top=add(new T.CircleGeometry((R0-.04)*S,56).rotateX(-PI/2),new T.MeshStandardMaterial({color:'#bfe8fb',roughness:.05,transparent:true,opacity:.42,depthWrite:false,side:T.DoubleSide}),5);
 const bub=Rig.puff({at:[0,0,0],n:60,rise:.4,wide:.3,size:.05,color:'#ffffff',alpha:.95,life:1.1,bubble:true});bub.visible=false;m.add(bub);
 // The balls: the first N are liquid, the next V are vapor, the rest are air.
 const A=26,all=N+V+A,balls=new T.InstancedMesh(new T.SphereGeometry(.2*S,14,10),new T.MeshStandardMaterial({roughness:.35,emissive:'#ffffff',emissiveIntensity:0}),all),rnd=Rig.rng(17),B=[],M=new T.Matrix4,Q=new T.Quaternion,P=new T.Vector3,Z=new T.Vector3,tint=new T.Color,hue=[];balls.frustumCulled=false;balls.userData.loose=true;m.add(balls);
 for(let i=0;i<all;i++){const a=rnd()*6.283,r=Math.sqrt(rnd())*(R0-.3),u=rnd(),d=[rnd()-.5,rnd()-.5,rnd()-.5],l=Math.hypot(...d)||1;B.push({x:Math.cos(a)*r,z:Math.sin(a)*r,y:mix(Y0+4,Y1-.3,u),u,k:(i*.618034)%1,ph:rnd()*6.28,vx:d[0]/l,vy:d[1]/l,vz:d[2]/l,s:0});balls.setColorAt(i,tint.set('#fff'))}
 const drops=new T.InstancedMesh(new T.SphereGeometry(.16*S,10,8),new T.MeshStandardMaterial({color:'#d7f1fd',roughness:.05,transparent:true,opacity:.8}),70),D=[];drops.userData.loose=true;drops.frustumCulled=false;m.add(drops);for(let i=0;i<70;i++)D.push([rnd()*6.283,mix(Y0+.4,Y1-.6,rnd()),.5+rnd()]);
 let time=0,shown=-1;const kind=(k,mixes)=>{let s=0;for(let i=0;i<mixes.length;i++){s+=mixes[i];if(k<s)return i}return mixes.length-1};
 m.userData.tick=dt=>{
  dt=Math.min(dt,.05);time+=dt;const surf=Y0+(Y1-Y0)*now.level,heat=.7+Math.max(0,now.temp)/90,sum=v=>{const t=v.reduce((a,b)=>a+b,0)||1;return v.map(x=>x/t)},L=sum(now.mix),Vp=sum(now.vap||now.mix),nl=Math.round(N*now.level),nv=Math.round((V-14)*clamp(now.thick)*(1-now.level))+(now.level<1?10:0),na=Math.round(A*now.air);
  for(let i=0;i<all;i++){const b=B[i],liq=i<N,air=i>=N+V,on=liq?i<nl:air?i-N-V<na:i-N<nv;b.s+=((on?1:0)-b.s)*Math.min(1,dt*7);
   if(b.s<.02){Z.setScalar(0);balls.setMatrixAt(i,M.compose(P.set(0,0,0),Q,Z));if(!liq){b.y=surf+.4;}continue}
   if(liq)P.set(b.x+Math.sin(time*2.1*heat+b.ph)*.13,Y0+.2+b.u*Math.max(.01,surf-Y0-.4)+Math.sin(time*2.7*heat+b.ph*2)*.11,b.z+Math.cos(time*1.9*heat+b.ph)*.13);
   else{const v=(air?6:7)*heat*dt;b.x+=b.vx*v;b.y+=b.vy*v;b.z+=b.vz*v;const r=Math.hypot(b.x,b.z),lim=R0-.2;if(r>lim){const nx=b.x/r,nz=b.z/r,d=b.vx*nx+b.vz*nz;if(d>0){b.vx-=2*d*nx;b.vz-=2*d*nz}b.x=nx*lim;b.z=nz*lim}if(b.y>Y1-.2){b.y=Y1-.2;b.vy=-Math.abs(b.vy)}if(b.y<surf+.22){b.y=surf+.22;b.vy=Math.abs(b.vy)}P.set(b.x,b.y,b.z)}
   Z.setScalar(b.s);balls.setMatrixAt(i,M.compose(P.multiplyScalar(S),Q,Z));const c=air?AIR:colors[kind(b.k,liq?L:Vp)]||colors[0];if(hue[i]!==c){hue[i]=c;balls.setColorAt(i,tint.set(c));balls.instanceColor.needsUpdate=true}}
  balls.instanceMatrix.needsUpdate=true;
  R.liquid.visible=R.top.visible=now.level>.004;R.liquid.position.y=Y0*S;R.liquid.scale.y=Math.max(.001,(surf-Y0)*S);R.top.position.y=surf*S;bub.visible=now.boil>.02&&now.level>.01;bub.position.y=(Y0+.2)*S;bub.set({rise:Math.max(.02,(surf-Y0-.3)*S),alpha:.95*now.boil});
  if(now.dew!==shown){shown=now.dew;for(let i=0;i<70;i++){const [a,y,s]=D[i],v=clamp(now.dew*1.6-i/70*.6)*s*.8;Z.set(v,v,v);drops.setMatrixAt(i,M.compose(P.set(Math.cos(a)*(R0-.06)*S,y*S,Math.sin(a)*(R0-.06)*S),Q,Z))}drops.instanceMatrix.needsUpdate=true;drops.visible=now.dew>.01}
  needle+=(to-needle)*Math.min(1,dt*9);R.needle.rotation.z=-(-.75*PI+1.5*PI*turnOf(needle,max));return needle};
 m.userData.set=(v={})=>{const t=Math.round(now.temp),s=now.seen;Object.assign(now,v);if(Math.round(now.temp)!==t||now.seen!==s)R.read.userData.redraw();R.tube.visible=now.tube;R.water.color.set('#2f86d6').lerp(tint.set('#f2fbff'),now.ice);R.water.opacity=mix(.75,1,now.ice);R.water.emissive.set('#0d4a86').lerp(tint.set('#9fc4d6'),now.ice*.6);return now};
 m.userData.gauge=(psia,top)=>{to=clamp(psia-14.7,-14.7,1e4);if(top&&top!==max){max=top;R.dial.userData.redraw()}return to};m.userData.colors=c=>{colors=c;hue.length=0};
 m.userData.jump=()=>{needle=to;for(const b of B)b.s=0;for(let i=0;i<12;i++)m.userData.tick(.05)};m.userData.refs=R;m.userData.now=now;m.userData.surface=()=>(Y0+(Y1-Y0)*now.level)*S;m.userData.set();return m};
})();
