/* Rig gear: a clear test duct that shows what happens to the water in air, in inches. Air goes in at the left, past a heater, two thermometers and a cooling coil, and a fan at the right pulls it through.
   Under the coil are the drain pan, a clear trap, and a one gallon jar. A side table has a glass of ice water and three cold pipes.
   const s=Rig.Gear.coilbox();  rig.add(s.group);  s.attach(rig);
   s.set({db:75,rh:50,coil:45,heat:0,fan:1,air:1})  the air going in, how cold the metal is, what the heater adds in °F, fan on or off, airflow as a share of normal
   s.set({sock:0})                                  the sock on the wet thermometer is still dry, so both read the same
   s.set({pull:1,H:2,dry:0,none:0})                 how hard the fan pulls on the pan in inches of water, how far the trap outlet sits below the pan, an empty trap, a straight pipe
   s.vapor(true) water vapor drawn as blue dots   s.breeze(true) the air itself, warm to cool   s.rule(true) the two trap measurements
   s.hour(ms) one hour of water into the jar      s.level(1.8) water standing in the pan        s.table('pipes'|'glass'|'jars'|null) what is on the side table
   Needs rig/air.js for the numbers and G.wind and the screens from rig/gear/ducts.js.
   Sizes: 22 by 22 duct, 800 cfm. The coil's fins are an inch apart here so you can see between them. */
(function(){
'use strict';
const T=THREE,Rig=window.Rig,PI=Math.PI,{form,V}=Rig,A=Rig.air,G=Rig.Gear||(Rig.Gear={}),P=Rig.prints||(Rig.prints={}),clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),PIPES=[45,52,60];
Object.assign(Rig.PARTS=Rig.PARTS||{},{
 tunnel:['Test duct','Sheet metal on the back and clear plastic in front, so you can watch the air.'],cart:['Cart','Holds the test duct.'],mouth:['Air intake','Room air goes in here.'],
 heater:['Electric heater','Warms the air. It adds no water.'],dryBulb:['Dry thermometer','Reads the plain air temperature. That is called the dry bulb.'],wetBulb:['Thermometer in a wet sock','Water leaving the sock cools it. The drier the air, the more it cools.'],
 testCoil:['Cooling coil','Cold tubes run through thin metal fins, and air passes between them. The fins are spread apart here so you can see in.'],testPan:['Drain pan','Catches the water that runs off the coil.'],
 trap:['Trap','A dip in the drain that stays full of water, so air cannot get through.'],fillCap:['Fill opening','Lift the cap to pour water into the trap or to clean the line.'],drainEnd:['End of the drain','Water leaves here. Without a trap, air gets in here.'],jar:['One gallon jar','Catches the water so you can see how much there is.'],
 testFan:['Fan','It sits after the coil and pulls the air through. It pulls on the drain pan, too.'],meterIn:['Air meter, going in','Shows the air before the heater and the coil.'],meterOut:['Air meter, coming out','Shows the air after the coil.'],
 tankIn:['How full the air is, going in','The lid is the most water this air could hold. The blue is the water it has.'],tankOut:['How full the air is, coming out','The lid is the most water this air could hold. The blue is the water it has.'],
 coilMeter:['Coil thermometer','Shows how cold the metal is.'],pullGauge:['Pressure gauge','Shows how hard the fan pulls on the drain pan, in inches of water.'],
 sideTable:['Side table','It stands in the same room air that goes into the duct.'],iceGlass:['Glass of ice water','The outside of the glass is about as cold as the ice water in it.'],jarA:['Jar from house A','Water from one day.'],jarB:['Jar from house B','Water from one day.'],bottle:['Water bottle','For filling the trap.']});
for(const t of PIPES)Rig.PARTS['pipe'+t]=[`Pipe at ${t}°F`,'Carries cold water through the room.'];

/* ---------- prints ---------- */
const face=(g,px,w=700)=>{g.font=`${w} ${px}px Inter,Arial,sans-serif`};
P.degrees=(lo=40,hi=100)=>Rig.print(300,1160,(g,w,h)=>{g.fillStyle='#f7f8f5';g.fillRect(0,0,w,h);g.textAlign='right';g.textBaseline='middle';for(let t=lo;t<=hi;t+=2){const y=h-50-(t-lo)/(hi-lo)*(h-100),big=t%10===0;g.fillStyle='#17232c';g.fillRect(w/2+30,y-(big?3:1.5),big?64:36,big?6:3);if(big){face(g,56,800);g.fillText(t,w/2-26,y+2)}}g.textAlign='left';g.textBaseline='alphabetic'},{roughness:.6});
P.gallon=()=>Rig.print(200,1300,(g,w,h)=>{g.fillStyle='#fbfcfa';g.fillRect(0,0,w,h);g.textBaseline='middle';for(let i=0;i<=10;i++){const y=h-i/10*h*.96-20,big=i%2===0&&i;g.fillStyle='#17232c';g.fillRect(0,y-(big?6:3),big?66:36,big?12:6);if(big){face(g,i===8?64:52,800);g.fillText(i===8?'1':['','¼','½','¾','','1¼'][i/2],84,y);if(i===8){face(g,40,700);g.fillText('gal',122,y+4)}}}g.textBaseline='alphabetic'},{roughness:.5});
P.sign=(t,c='#0f2a3a',s='#fff')=>Rig.print(420,170,(g,w,h)=>{g.fillStyle=c;g.fillRect(0,0,w,h);g.fillStyle=s;g.textAlign='center';g.textBaseline='middle';let px=100;face(g,px,800);px*=Math.min(1,(w-40)/g.measureText(t).width);face(g,px,800);g.fillText(t,w/2,h/2+6);g.textAlign='left';g.textBaseline='alphabetic'},{roughness:.5});
P.pullDial=()=>Rig.print(520,520,(g,w,h)=>{g.fillStyle='#fdfdfb';g.fillRect(0,0,w,h);g.translate(w/2,h/2);g.fillStyle='#17232c';g.textAlign='center';g.textBaseline='middle';for(let i=0;i<=20;i++){const a=(-120+i*12)*PI/180,big=i%5===0;g.save();g.rotate(a);g.fillRect(-(big?4:2),-214,big?8:4,big?38:22);g.restore();if(big){face(g,50,800);g.fillText((i/10).toString(),Math.sin(a)*142,-Math.cos(a)*142)}}face(g,30,700);g.fillText('inches of water',0,96);g.setTransform(1,0,0,1,0,0);g.textAlign='left';g.textBaseline='alphabetic'},{roughness:.4});

/* ---------- water you can see ---------- */
const WATER=['glass',{color:'#3f9fe2',clear:.56,rough:.03}];
/** Drops on cold metal or glass. Each spot is [x,y,z,nx,nz,radius,floor]: where it sits, which way the surface faces, and how far it can run down. film 0 to 1 is how wet it is, run 0 to 1 how many of the drops grow heavy and slide. */
G.drops=spots=>{
 const q=new T.SphereGeometry(1,9,5,0,PI*2,0,PI/2).rotateX(PI/2),g=new T.InstancedBufferGeometry(),r=Rig.rng(spots.length+5),a=[],b=[];g.index=q.index;g.setAttribute('position',q.attributes.position);
 for(const [x,y,z,nx,nz,s,f] of spots){a.push(x,y,z,r());b.push(nx,nz,s,f)}g.setAttribute('a',new T.InstancedBufferAttribute(new Float32Array(a),4));g.setAttribute('b',new T.InstancedBufferAttribute(new Float32Array(b),4));g.instanceCount=spots.length;
 const u={film:{value:0},run:{value:0},phase:{value:0}},m=new T.Mesh(g,new T.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,
  vertexShader:`attribute vec4 a,b;uniform float film,run,phase;varying vec3 n,e;
   void main(){float s=a.w,on=smoothstep(s*.9,s*.9+.08,film),slides=step(fract(s*13.7),run),t=fract(fract(s*57.31)+phase*(.55+.9*fract(s*91.7)));t=mix(min(t,.7),t,slides);
    float grow=.3+.7*sqrt(smoothstep(0.,.7,t)),k=max(0.,(t-.72)/.28);k*=k;float R=b.z*on*(.5+.5*film)*grow*(1.-smoothstep(.96,1.,t)),l=min(1.,k*9.);
    vec3 o=vec3(b.x,0.,b.y),x=vec3(b.y,0.,-b.x),y=vec3(0.,1.,0.),q=position;q.y*=1.+l*(q.y>0.?1.5:.25);q.x*=1.-.14*l;
    vec3 p=a.xyz+(x*q.x+y*q.y+o*q.z*.62)*R;p.y-=k*(a.y-b.w);n=normalMatrix*(x*position.x+y*position.y+o*position.z*1.25);vec4 m=modelViewMatrix*vec4(p,1.);e=-m.xyz;gl_Position=projectionMatrix*m;}`,
  // A drop bends the light: dark along the top, bright along the bottom, with one sharp glint.
  fragmentShader:`varying vec3 n,e;void main(){vec3 N=normalize(n),E=normalize(e);float f=1.-max(0.,dot(N,E)),up=N.y*.5+.5;vec3 c=mix(vec3(.93,1.,1.),vec3(.1,.22,.32),smoothstep(.2,.95,up));float g=pow(max(dot(N,normalize(normalize(vec3(-.35,.8,.55))+E)),0.),70.);
    float al=max(mix(.3,.86,pow(f,1.3)),smoothstep(.5,.08,up)*.66);gl_FragColor=vec4(c+g*2.4,clamp(al+g,0.,1.));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`}));
 m.userData={keep:true,ghost:true,loose:true,shell:true};m.raycast=()=>{};m.frustumCulled=false;m.renderOrder=5;let want=0;
 m.film=(v,now)=>{want=v;if(now){u.film.value=v;m.userData.wet=v>.004?1:0;m.visible=v>.004&&!m.userData.off}};m.step=(dt,rate=0)=>{const f=u.film.value;u.film.value=f+clamp(want-f,-dt*.3,dt*.42);u.run.value=u.film.value>.3?clamp(rate*1.2,0,.9):0;u.phase.value+=dt*rate*.16;m.visible=u.film.value>.004};return m};
/** Water vapor, drawn as blue dots. The real thing cannot be seen. In a duct the dots ride along x, and a share of them stops at the coil. With no speed they drift about a room. */
G.vapor=(o={})=>{
 const {box:B,n=420,coil=null,seed=3}=o,q=new T.PlaneGeometry(1,1),g=new T.InstancedBufferGeometry(),r=Rig.rng(seed),a=[];g.index=q.index;g.setAttribute('position',q.attributes.position);g.setAttribute('uv',q.attributes.uv);for(let i=0;i<n;i++)a.push(r(),r(),r(),r());g.setAttribute('a',new T.InstancedBufferAttribute(new Float32Array(a),4));g.instanceCount=n;
 const u={lo:{value:V(B[0],B[2],B[4])},hi:{value:V(B[1],B[3],B[5])},ph:{value:0},much:{value:.5},pass:{value:1},cx:{value:coil??1e6},neck:{value:o.neck??1e6},rigT:Rig.clock},m=new T.Mesh(g,new T.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,
  vertexShader:`attribute vec4 a;uniform vec3 lo,hi;uniform float ph,much,pass,cx,neck,rigT;varying vec2 u;varying float k;void main(){u=uv*2.-1.;float s=fract(a.x+ph),w=fract(a.w*37.3);vec3 p=mix(lo,hi,vec3(s,a.y,a.z)),c=(lo+hi)*.5;p.yz+=.5*vec2(sin(rigT*1.1+a.w*60.),cos(rigT*.9+a.w*90.));p.yz=mix(p.yz,c.yz+(p.yz-c.yz)*.45,smoothstep(neck-7.,neck,p.x));
   k=smoothstep(a.w-.04,a.w+.04,much)*smoothstep(0.,.06,s)*(1.-smoothstep(.94,1.,s));if(w>pass)k*=1.-smoothstep(-.6,.6,p.x-cx-(a.y-.5)*8.);vec4 m=modelViewMatrix*vec4(p,1.);m.xy+=u*.021*(.8+.5*w);gl_Position=projectionMatrix*m;}`,
  fragmentShader:`varying vec2 u;varying float k;void main(){float r=length(u),d=smoothstep(1.,.55,r)*k;if(d<.02)discard;gl_FragColor=vec4(mix(vec3(.62,.88,1.),vec3(.12,.5,.95),smoothstep(.0,.95,r+u.y*-.25)),d*.86);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
  }`}));m.userData={keep:true,ghost:true,loose:true,shell:true};m.raycast=()=>{};m.frustumCulled=false;m.renderOrder=6;m.set=v=>{for(const k in v)u[k].value=v[k];return m};m.step=(dt,x=0)=>{u.ph.value=(u.ph.value+dt*x)%1};return m};
/** Frost that creeps over a flat face, w by h. ice 0 to 1. */
const frost=(w,h)=>{const u={ice:{value:0}},m=new T.Mesh(new T.PlaneGeometry(w,h),new T.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,side:T.DoubleSide,vertexShader:'varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`uniform float ice;varying vec2 p;float h(vec2 v){return fract(sin(dot(v,vec2(127.1,311.7)))*43758.5);}float n(vec2 v){vec2 i=floor(v),f=fract(v);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
  void main(){float b=n(p*.55)*.55+n(p*1.7)*.28+n(p*5.)*.17,g=n(p*14.)*.5+n(p*31.)*.5,t=1.02-ice*1.05,k=smoothstep(t,t+.2,b);if(k<.01)discard;gl_FragColor=vec4(mix(vec3(.72,.84,.92),vec3(1.),g),k*(.7+.3*g));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`}));m.userData={keep:true,ghost:true,loose:true,shell:true};m.raycast=()=>{};m.renderOrder=4;m.ice=v=>{u.ice.value=v;m.visible=v>.01};m.ice(0);return m};

/* ---------- where things are, in inches ---------- */
const Y0=36,Y1=58,YC=47,ZH=11,CX=5,TIN=['galv',{metal:.4,rough:.4,grain:[4,.012,.05,.03],streak:[.07,0,0,0],dirt:[.02,.02,0,0],color:'#dfe5e8',side:T.DoubleSide}],ALU=['aluminum',{color:'#c4ccd1'}],PVC=['plastic',{color:'#e8ecec'}],CLEAR=['glass',{color:'#e6f6fd',clear:.13}];
const FINS=Array.from({length:20},(_,i)=>-9.5+i),PAN=36.35,XA=6.5,XB=10.4,XC=14.2,ZP=14.6,YP=36.95,RP=.72,RW=.56;   // the pan outlet is at XA, YP. The trap hangs in front, at ZP.
const own=(name,o)=>{const a=Rig.skin(name,o),m=a.clone();m.onBeforeCompile=a.onBeforeCompile;m.customProgramCacheKey=a.customProgramCacheKey;m.userData={...a.userData};return m};
const TX=-66,TY=30,PY=i=>TY+3.7+i*4.9;                                                                     // the side table
/** A clear jar that holds a gallon at the 1 mark. Gives back the water, to stretch upward. */
const gallon=(k,x,y,z,label)=>{k.lathe(CLEAR,[[3.2,12.6,.1],[3.2,.3,.3],[0,0]],x,y,z,{seg:44});k.ring(CLEAR,3.2,.12,x,y+12.6,z,{seg:44});k.print(P.gallon(),1.5,9.75,x,y+5.05,z+3.26);if(label)k.print(P.sign(label),3.4,1.4,x,y+11.2,z+3.28);const w=k.at(x,y+.22,z);w.group.userData.keep=true;w.add(form.cyl(3.05,1,{seg:40,bevel:.01}),WATER,0,.5,0);return w.group};
const GAL=231/(PI*3.05*3.05);                                                           // inches of water for each gallon

function machine(){return Rig.gear((k,part)=>{const refs={pipes:{}};
 /* cart */
 const ct=part('cart');for(const x of [-40,40]){for(const z of [-10,19]){ct.box('powder',1.8,31.6,1.8,x,18.8,z,{r:.2});ct.cyl('rubber',1.55,1.1,x,1.6,z,{axis:'x',seg:24});ct.box('steel',1.6,1.4,1.6,x,3,z,{r:.2})}ct.box('powder',1.8,1.8,30.8,x,34.7,4.5,{r:.2})}
 for(const z of [-10,10.2])ct.box('powder',81.8,1.6,1.6,0,34.8,z,{r:.2});ct.box(['wood',{color:'#8f6b46'}],81,1.3,30.4,0,11,4.5,{r:.25});for(const z of [-10,19])ct.box('powder',81,1.6,1.4,0,9.8,z,{r:.2});
 /* the duct */
 const tn=part('tunnel');tn.box(TIN,88,.2,22,0,Y0-.1,0,{r:.03,s:1});tn.box(TIN,88,22,.2,0,YC,-ZH,{r:.03,s:1});for(const [y,z] of [[Y0,ZH],[Y1,ZH],[Y1,-ZH]])tn.box(ALU,88.6,1,1,0,y,z,{r:.12});for(const x of [-44,-11,12,25,44]){tn.box(ALU,.8,21,.6,x,YC,ZH+.1,{r:.1});tn.box(ALU,.8,.6,22,x,Y1+.1,0,{r:.1})}
 for(const x of [-37,-14,14,40])for(const y of [Y0,Y1])tn.add(form.screw(.2),'steel',x,y,ZH+.5,'z');
 const pane=(w,h,d,x,y,z)=>{const m=k.box(CLEAR,w,h,d,x,y,z,{r:.03,s:1});m.userData.keep=m.userData.ghost=true;m.raycast=()=>{};m.renderOrder=9;return m};refs.window=pane(88,21,.14,0,YC,ZH+.05);pane(88,.14,21,0,Y1,0);
 const mo=part('mouth');for(const s of [-1,1]){mo.box(TIN,5.5,.16,24.4,-46.5,YC+s*12.05,0,{r:.04,s:1,rot:[0,0,-s*.41]});mo.box(TIN,5.5,24.4,.16,-46.5,YC,s*12.05,{r:.04,s:1,rot:[0,s*.41,0]})}const W=[];for(let i=-9;i<=9;i++)W.push([-44.1,YC,i*1.15]);mo.many('steel',form.box(.06,22,.06,.01,1),W);mo.many('steel',form.box(.06,.06,22,.01,1),W.map(q=>[-44.15,YC+q[2],0]));
 /* heater */
 const ht=part('heater',-35,YC,0);ht.group.userData.eye=[0,0,8];for(const s of [-1,1]){ht.box(ALU,1.6,.9,21,0,s*10.3,0,{r:.08});ht.box(ALU,1.6,21,.9,0,0,s*10.3,{r:.08})}const hot=refs.hot=own('steel',{color:'#8b8178',rough:.55,emissive:new T.Color('#ff4a12'),emissiveIntensity:0}),wind=form.helix(.62,.62,31,.085,{steps:11,seg:5});for(const z of [-7.6,-3.8,0,3.8,7.6]){ht.add(wind,hot,0,-9.6,z);for(const y of [-9.8,9.8])ht.cyl(['plastic',{color:'#f0ece2',rough:.35}],.5,.7,0,y,z,{seg:14})}
 /* two thermometers in the same air */
 for(const [n,x] of [['dryBulb',-25],['wetBulb',-17.6]]){const t=part(n,x,0,5.4),wet=n==='wetBulb';t.group.userData.eye=[0,46.6,1];t.box(['wood',{color:'#c9a878'}],3.5,12.2,.3,0,47.1,-.35,{r:.12});t.print(P.degrees(),2.9,11.2,0,47,-.18);t.cyl(CLEAR,.3,12,0,46.8,.2,{seg:16,bevel:.1});for(const y of [42.6,51.8])t.box('steel',.9,.2,.5,0,y,.1,{r:.05});t.tube('steel',[[0,53,-.5],[0,57.6,-.5]],.12,{seg:8});
  t.ball(['gloss',{color:'#d02318'}],.52,0,40.7,.2,{seg:20});const c=t.at(0,41,.2);c.group.userData.keep=true;c.add(form.cyl(.17,1,{seg:12,bevel:.01}),['gloss',{color:'#d02318'}],0,.5,0);refs[n]=c.group;
  if(wet){const s=['cloth',{color:'#eef2f3'}];t.lathe(s,[[.36,1.7,.1],[.62,1.3,.2],[.7,.2,.4],[.55,-.6,.2],[.24,-1.2,.1],[.2,-3.4]],0,40.7,.2,{seg:20});t.lathe(CLEAR,[[.95,1.9,.05],[.95,.1,.1],[0,0]],0,36.5,.2,{seg:24});const q=t.at(0,36.62,.2);q.group.userData.keep=true;q.add(form.cyl(.86,1.2,{seg:24,bevel:.01}),WATER,0,.6,0);refs.cup=q.group}}
 /* the coil: fins stand parallel to the air, tubes run front to back */
 const cl=part('testCoil');cl.group.userData.eye=[0,48,10];const fin=refs.fin=own('aluminum',{color:'#d3dce0',rough:.34});refs.finClean=fin.color.clone();cl.many(fin,form.box(CX*2,18.6,.04,.01,1),FINS.map(z=>[0,48.2,z]));for(const y of [38.7,57.6])for(const s of [-1,1])cl.box('galv',CX*2+.8,.3,.8,0,y,s*9.9,{r:.05,s:1});
 const rows=8,gap=2.24,cols=[-4,-2,0,2,4],tb=[],U=[];for(const x of cols)for(let i=0;i<rows;i++)tb.push([x,40.3+i*gap,0]);cl.many('copper',form.cyl(.19,20.4,{seg:9,bevel:.01}).clone().rotateX(PI/2),tb);
 cols.forEach((x,c)=>{for(let i=0;i<rows-1;i++)for(const e of [1,-1])if((i+(e>0?0:1)+c)%2===0)U.push([x,40.3+(i+.5)*gap,e*10.2,e>0?0:PI,0,e>0?0:0])});cl.many('copper',new T.TorusGeometry(gap/2,.19,8,14,PI).applyMatrix4(new T.Matrix4().set(0,0,1,0,1,0,0,0,0,1,0,0,0,0,0,1)),U);
 cl.tube('copper',[[4,56.2,-10],[4,56.2,-13.4],[4,.4,-13.4]],.3,{bend:1.2});cl.tube('foam',[[2,56.2,-10],[2,56.2,-15],[2,.4,-15]],.8,{bend:1.6});ct.box('galv',7,.24,5,3,.14,-14.3,{r:.08});ct.ring('rubber',.9,.2,2,.32,-15,{seg:24});ct.ring('rubber',.4,.14,4,.32,-13.4,{seg:20});
 /* drain pan with a clear front lip. Its floor drops a third of an inch toward the outlet in front, so a little water lies only at that end. */
 const pn=part('testPan');pn.group.userData.eye=[2,37.2,10.4];const SS=['steel',{color:'#b9c2c7',rough:.3}];pn.box(['steel',{color:'#87929a',rough:.58}],18,.14,20.6,1,PAN+.1,0,{r:.04,s:1,rot:[.0165,0,0]});pn.box(SS,18,2.2,.14,1,PAN+1.05,-10.2,{r:.04,s:1});for(const x of [-8,10])pn.box(SS,.14,2.2,20.6,x,PAN+1.05,0,{r:.04,s:1});pn.box(CLEAR,18,2.2,.16,1,PAN+1.05,10.3,{r:.04,s:1});const pw=pn.at(1,PAN,10.15);pw.group.userData.keep=true;pw.add(form.box(17.7,1,20.3,.01,1),WATER,0,.5,-10.15);refs.panWater=pw.group;
 pn.cyl(PVC,.95,1.3,XA,YP,10.9,{axis:'z',seg:24});
 /* the fixed end of the drain, the fill opening, and the jar */
 const fc=part('fillCap',XA,39.3,ZP);fc.cyl(PVC,.98,1.1,0,0,0,{seg:28});fc.cyl(PVC,.7,.5,0,.7,0,{seg:4,bevel:.08});
 const de=part('drainEnd',XC,28.6,ZP);de.sleeve(PVC,.78,5.4,.12,0,0,0,{seg:28});de.cyl(PVC,.98,1.2,0,2.5,0,{seg:28});
 const jr=part('jar');refs.jar=gallon(jr,XC,11.7,ZP);
 /* the fan section: a wall with a round inlet, the wheel, the motor, and a guard at the end */
 const fn=part('testFan');fn.group.userData.eye=[31,YC,8];fn.add(form.plate(form.rect(21.8,21.8,.1),.16,{bevel:.03,holes:[[0,0,6]]}),TIN,25,YC,0,[0,PI/2,0]);fn.lathe('galv',[[7,0,.1],[6.2,.5,.6],[5.7,2.2,.6],[5.9,3.4],[5.8,3.4],[5.6,2.2,.6],[6.1,.5,.6],[7,-.1]],24.8,YC,0,{axis:'x',seg:48});
 const wh=fn.at(30.6,YC,0);wh.group.userData.keep=true;refs.wheel=wh.group;const cage=form.cage?form.cage(7.2,5,30):form.cyl(7.2,5);wh.add(cage,['steel',{color:'#aab4ba',side:T.DoubleSide}]);wh.cyl('steel',.4,9,2,0,0,{axis:'x'});wh.cyl(['gloss',{color:'#d9a021'}],1.5,.5,-.3,0,0,{axis:'x'});
 fn.lathe('enamel',[[0,3.6],[1.6,3.5,.4],[3.1,2.9,.5],[3.2,2.2,.1],[3.2,-2.2,.1],[3.1,-2.9,.5],[1.6,-3.5,.4],[0,-3.6]],37.6,YC,0,{seg:36,axis:'x'});fn.box('powder',7,.5,7,37.6,YC-3.5,0,{r:.1});for(const s of [-1,1])fn.box('powder',6,7,.5,37.6,YC-7.2,s*2.6,{r:.1});const gd=[];for(let i=-8;i<=8;i++)gd.push([44,YC,i*1.25]);fn.many('steel',form.box(.1,21.4,.1,.02,1),gd);for(const y of [-6,0,6])fn.box('steel',.14,.14,21.4,44.1,YC+y,0,{r:.02,s:1});
 /* what the student reads */
 for(const [n,t,x,w] of [['meterIn','AIR GOING IN',-26,15],['coilMeter','COIL',1,6.4],['meterOut','AIR COMING OUT',20,15]]){const p=part(n,x,62.6,8.6),s=refs[n]=n==='coilMeter'?P.airPanel(t,420,400):P.airPanel(t);p.box(['plastic',{color:'#1b2227'}],w+.7,6.9,.9,0,0,-.1,{r:.3,rot:[-.12,0,0]});p.print(s.m,w,6.2,0,0,.38,[-.12,0,0]);for(const e of [-1,1])p.cyl('chrome',.22,2.4,e*w*.3,-4,0,{seg:12})}
 for(const [n,x] of [['tankIn',-38],['tankOut',32.5]]){const p=part(n,x,58.6,6),w=p.at(0,1.1,0),l=p.at(0,1.1,0);p.cyl(['plastic',{color:'#1b2227'}],2.7,1,0,.5,0,{seg:40});p.sleeve(CLEAR,2.3,13,.1,0,7.6,0,{seg:44});w.group.userData.keep=l.group.userData.keep=true;w.add(form.cyl(2.14,1,{seg:40,bevel:.01}),WATER,0,.5,0);l.cyl(['plastic',{color:'#f4f5f2'}],2.16,.3,0,.15,0,{seg:40});l.ring(['gloss',{color:'#e5542b'}],2.14,.1,0,.05,0,{seg:40,thin:8});l.cyl('chrome',.14,1.2,0,.9,0,{seg:10});l.ball(['gloss',{color:'#e5542b'}],.42,0,1.6,0,{seg:16});refs[n]={water:w.group,lid:l.group}}
 const pg=part('pullGauge',18.5,42,12);pg.cyl('chrome',2.5,1.1,0,0,0,{axis:'z',seg:48,bevel:.2});pg.add(new T.CircleGeometry(2.14,56),P.pullDial(),0,0,.57);pg.add(form.lathe([[2.5,.5],[2.5,.95,.1],[2.12,.95,.1],[2.12,.5]],{seg:48}),'chrome',0,0,0,'z');const nd=pg.at(0,0,.72);nd.group.userData.keep=true;refs.needle=nd.group;nd.box(['gloss',{color:'#d02318'}],.12,1.7,.06,0,.6,0,{r:.02});nd.cyl('steel',.22,.16,0,0,0,{axis:'z',seg:14});pg.wire(['rubber',{color:'#2467c9',rough:.4}],[[0,-2.4,0],[-.6,-4.2,.2],[-5,-4.6,.1],[-7,-4.4,-.7]],.14,{steps:20,seg:8});
 /* side table */
 const st=part('sideTable');st.box(['wood',{color:'#a67c4f'}],27,1.3,22,TX,TY-.65,6,{r:.3});for(const x of [-12,12])for(const z of [-3.6,15.6]){st.box('powder',1.3,28.4,1.3,TX+x,14.4,z,{r:.15})}for(const z of [-3.6,15.6])st.box('powder',24,1.1,1.1,TX,27.8,z,{r:.12});
 const ig=part('iceGlass',TX,TY,8);ig.group.userData.eye=[0,3.4,0];ig.lathe(CLEAR,[[1.72,6.6,.06],[1.4,.12,.16],[0,0]],0,0,0,{seg:40});ig.cyl(CLEAR,1.38,.4,0,.24,0,{seg:40});ig.lathe(['glass',{color:'#bfe4f7',clear:.34,rough:.03}],[[0,5.7],[1.63,5.7],[1.39,.5],[0,.5]],0,0,0,{seg:40});for(const [x,y,z,r] of [[-.5,5.3,.3,.3],[.6,5.4,-.2,1.1],[.1,4.6,-.6,.6],[-.3,4.5,.7,2],[.7,4.4,.6,2.6]])ig.box(['glass',{color:'#f2fbff',clear:.24,rough:.05}],1.05,1,1,x,y,z,{r:.12,rot:[r,r*1.7,r*.6]});const pd=ig.at(0,0,0);pd.group.userData.keep=true;refs.puddle=pd.group;pd.lathe(['glass',{color:'#7d6a52',clear:.2,rough:.02}],[[0,.07],[1.9,.07,.05],[2.06,0]],0,.01,0,{seg:44});for(const [x,z,r] of [[2.5,.7,.24],[-2.2,1.5,.17],[2.25,-1.2,.13]])pd.lathe(['glass',{color:'#7d6a52',clear:.2,rough:.02}],[[0,.08],[r*.7,.06,.03],[r,0]],x,.01,z,{seg:20});
 PIPES.forEach((t,i)=>{const p=part('pipe'+t,TX,PY(i),6);p.group.userData.eye=[0,0,1];p.cyl(['copper',{color:'#f0b08a',metal:.7,rough:.28}],.5625,25,0,0,0,{axis:'x',seg:28});for(const s of [-1,1]){p.cyl('brass',1.05,.5,s*12.2,0,0,{axis:'x',seg:6,bevel:.08});p.cyl('brass',.74,.9,s*11.7,0,0,{axis:'x',seg:24,bevel:.05})}p.box(['plastic',{color:'#1b2227'}],4.4,2,.4,-8.4,1.75,.4,{r:.2});p.print(P.sign(t+'°F'),4,1.62,-8.4,1.75,.62);for(const s of [-1,1])p.box('steel',.5,.9,.1,-8.4+s*1.4,.55,.55,{r:.03,s:1});if(!i){const b=k.at(0,0,0);for(const s of [-1,1]){p.box('powder',.7,17,7,s*12.8,9.7-PY(0)+TY-1.1,0,{r:.15});p.box('powder',3.2,.5,8.4,s*12.4,.26-PY(0)+TY,0,{r:.12})}p.box(['plastic',{color:'#2a3238'}],22,.5,6.4,0,.3-PY(0)+TY,0,{r:.2})}});
 refs.jars={};for(const [n,x,l] of [['jarA',-7,'HOUSE A'],['jarB',7,'HOUSE B']]){const p=part(n,TX+x,TY,6);p.group.userData.eye=[0,6,2];refs.jars[n]=gallon(p,0,0,0,l)}
 return refs})}

/* ---------- the whole thing ---------- */
G.coilbox=()=>{
 const group=new T.Group(),box=machine(),refs=box.userData.refs,inch=box.children[0],ears=[],state={db:75,rh:50,coil:75,heat:0,fan:1,air:1,pull:1,H:2,dry:0,none:0,sock:1},NUM=['db','rh','coil','heat','fan','air','pull','H','sock'];group.add(box);let rig=null,wind=null,leak=null,live=null,turn=0,pan=.02,jarFull=0,ice=0;
 const S={group,box,state,now:null,shown:null,opened:false,xrayed:false,airy:false};
 /* the trap is drawn again whenever its shape or its water changes */
 const tr=new T.Group();tr.userData={part:'trap',keep:true};tr.name='trap';inch.add(tr);const mk=(m,o)=>{const x=new T.Mesh(new T.BufferGeometry(),Rig.skin(...m));x.renderOrder=o;tr.add(x);return x},tube=mk(CLEAR,8),wet=mk(['glass',{color:'#2f93e0',clear:.72,rough:.03}],3),rule=new T.Group();rule.userData={ghost:true};rule.visible=false;inch.add(rule);
 const YEL=Rig.skin('gloss',{color:'#ffce3a'}),bar=(w,h,x,y)=>{const m=new T.Mesh(form.box(Math.max(w,.13),Math.max(h,.13),.06,.01,1),YEL);m.position.set(x,y,ZP+.95);m.raycast=()=>{};rule.add(m)};
 const out=()=>YP-(live||state).H,low=()=>out()-(live||state).H/2-2*RW;
 /** The middle of the drain pipe from the pan to the jar. With no trap it only steps down. */
 const way=s=>s.none?[[XA,YP,11.4],[XA,YP,ZP],[XA,32.4,ZP],[XC,32.4,ZP],[XC,30.4,ZP]]:[[XA,YP,11.4],[XA,YP,ZP],[XA,low(),ZP],[XB,low(),ZP],[XB,out(),ZP],[XC,out(),ZP],[XC,30.4,ZP]];
 let was='';
 function plumb(n,force){
  const s=live||state,fan=n.pulls,ok=n.trap.ok,sealed=!s.none&&!s.dry&&(fan<.02||n.trap.state!=='open'&&n.trap.state!=='dry'),key=[s.H,s.none,s.dry,fan.toFixed(2),sealed,S.flows].join();if(key===was&&!force)return;const shape=[s.H,s.none].join();
  if(shape!==tube.userData.shape){tube.userData.shape=shape;const w=way(s),hubs=w.slice(1,-1).flatMap((p,i)=>[w[i],w[i+2]].map(q=>{const a=V(...p),d=V(...q).sub(a),l=d.length();d.normalize();const x=Math.min(l*.48,1.5);return[form.tube([a.clone().addScaledVector(d,x-.62),a.clone().addScaledVector(d,x)],RP+.13,{seg:18}),new T.Matrix4()]}));tube.geometry.dispose();tube.geometry=form.merge([[form.tube(w,RP,{bend:.95,seg:20,steps:7,caps:false}),new T.Matrix4()],[form.tube([[XA,YP,ZP],[XA,39,ZP]],RP,{seg:20,caps:false}),new T.Matrix4()],...hubs]);
   rule.clear();if(!s.none){const a=YP-RW,b=out()-RW,c=low()+RW,x=(XB+XC)/2,y=(XA+XB)/2;bar(7.4,.07,XA+3.6,a);bar(6.4,.07,XB+.6,b);bar(3.2,.07,y,c);bar(.09,a-b,x,(a+b)/2);bar(.09,b-c,y,(b+c)/2);for(const [p,q] of [[x,a-.14],[x,b+.14],[y,b-.14],[y,c+.14]])bar(.36,.12,p,q)}}
  was=key;const list=[];if(sealed){const inv=out()-RW,side=Math.min(YP-RW+.5,inv+fan),far=ok||fan<.02?out():inv-Math.max(0,fan-s.H)*.5;if(side>low()+.3)list.push(form.tube([[XA,side,ZP],[XA,low(),ZP],[XB,low(),ZP],[XB,Math.max(low()+.3,far-RW*.6),ZP]],RW,{bend:.95,seg:16}));if(S.flows)list.push(form.tube([[XB,out()-.3,ZP],[XC-.2,out()-.34,ZP],[XC,out()-1,ZP],[XC,26,ZP]],.2,{bend:.5,seg:8}))}else if(s.none&&S.flows)list.push(form.tube([[XA,YP-.3,11.4],[XA,YP-.3,ZP],[XA,32.1,ZP],[XC,32.1,ZP],[XC,26,ZP]],.2,{bend:.5,seg:8}));
  wet.geometry.dispose();wet.geometry=list.length?form.merge(list.map(g=>[g,new T.Matrix4()])):new T.BufferGeometry();wet.visible=!!list.length;
  const open=fan>.05&&!sealed;if(leak){inch.remove(leak);leak.geometry.dispose();leak=null}if(open){const q=way(s).slice().reverse(),st=(p,u,v,k='pipe')=>({p,u,v,k,t:0}),r=.36,S2=[st([XC,22.5,ZP+1.4],[1.6,0,0],[0,0,1.6],'slow'),st([XC,25.6,ZP],[r,0,0],[0,0,r])];q.slice(0,-1).forEach((p,i)=>{const c=q[i+1],a=V(...p),b=V(...c),d=b.clone().sub(a).normalize(),u=Math.abs(d.y)>.5?[r,0,0]:[0,r,0],m=a.clone().lerp(b,.5);S2.push(st(p,i?[r*.7,r*.7,0]:u,[0,0,r]),st(m.toArray(),u,[0,0,r]))});S2.push(st([XA,YP,11],[r,0,0],[0,r,0]),st([XA,39.6,7],[1.4,0,0],[0,0,1.6],'slow'),st([13,44,2],[0,2.6,0],[0,0,3],'slow'),st([25,YC,0],[0,3.6,0],[0,0,3.6],'slow'));leak=G.wind([S2],{n:150,size:.0075,tail:.3,alpha:.62,seed:9});leak.set({speeds:[{pipe:620,slow:260}],flows:[1],temps:[75,75],go:1});inch.add(leak)}}
 /* drops */
 const r=Rig.rng(12),some=(n,f)=>Array.from({length:n},f),drops=G.drops([...some(250,()=>[(r()-.5)*9.6,39.2+r()*18.1,9.54,0,1,.1+r()*.12,PAN+.4]),...some(420,()=>[-CX-.02,39.2+r()*18.1,FINS[Math.floor(r()*20)],-1,0,.08+r()*.08,PAN+.4])]);inch.add(drops);
 const round=(n,R0,y0,y1,x,z,R1=R0)=>some(n,()=>{const y=r(),a=r()*PI*2,R=R0+(R1-R0)*y;return[x+Math.sin(a)*R,y0+(y1-y0)*y,z+Math.cos(a)*R,Math.sin(a),Math.cos(a),.05+r()*.075,y0-.1]});
 const cold={iceGlass:[38,G.drops(round(210,1.42,TY+.4,TY+5.8,TX,8,1.68))]};/* On a level pipe the drops hang low, and the heavy ones let go. The coldest pipe is the lowest, so nothing falls on a dry one. */
 PIPES.forEach((t,i)=>cold['pipe'+t]=[t,G.drops(some(190,()=>{const a=-.35+r()*1.75,x=TX-11+r()*22;return[x,PY(i)-Math.sin(a)*.565,6+Math.cos(a)*.565,0,1,.07+r()*.085,PY(i)-(i?2.6:3)]}))]);for(const k in cold)inch.add(cold[k][1]);
 const iceF=frost(CX*2,18.6),iceU=frost(19.4,18.6);iceF.position.set(0,48.2,9.62);iceU.position.set(-CX-.1,48.2,0);iceU.rotation.y=-PI/2;inch.add(iceF,iceU);
 const falls=some(4,()=>{const m=new T.Mesh(form.lathe?form.lathe([[0,.34],[.1,.1,.1],[.17,-.1,.1],[0,-.22]],{seg:12}):new T.SphereGeometry(.16,10,8),Rig.skin('glass',{color:'#8fd0f5',clear:.8,rough:.03}));m.visible=false;m.raycast=()=>{};inch.add(m);return m});
 const dots=G.vapor({box:[-46,26,37,57,-9.6,9.6],n:460,coil:0,neck:25}),room=G.vapor({box:[-84,-47,29,66,-22,3],n:150,seed:8});dots.visible=room.visible=false;inch.add(dots,room);
 /* the numbers */
 const solve=s=>{const inn=A.moist(s.db,s.rh),warm=s.heat?A.state(s.db+s.heat,inn.w):inn,cfm=800*s.fan*s.air,c=A.coil({db:warm.db,rh:warm.rh,cfm:Math.max(1,cfm),surface:Math.min(s.coil,warm.db)}),pulls=s.pull*s.fan*s.fan,trap=A.trap({pull:Math.max(.001,pulls),H:s.H,water:s.dry?0:1,none:!!s.none}),runs=cfm>40;
  return{...s,cfm,in:inn,warm,out:runs?c.out:warm,wet:c.wet&&runs,gallons:runs?c.gallons:0,sensible:runs?c.sensible:0,latent:runs?c.latent:0,total:runs?c.total:0,shr:c.shr,frost:c.frost&&runs,dew:inn.dew,wb:warm.wb,trap,pulls,drains:pulls<.02||trap.ok}};
 const sweat=(dew,t)=>dew>t+.02?clamp(.3+(dew-t)/15,0,1):0,ink=t=>new T.Color('#8fc4ee').lerp(new T.Color('#d3dce0'),clamp((t-30)/45,0,1)),deg=v=>Math.round(v)+'°',tank=(t,a)=>{const k=11.6/160;t.water.scale.y=Math.max(.01,a.grains*k);t.lid.position.y=1.1+Math.min(12,A.holds(a.db)*7000*k)};
 function show(n=S.shown||S.now){S.shown=n;refs.meterIn.set([deg(n.in.db),'air, °F','#ffffff'],[Math.round(n.in.rh)+'%','humidity','#8fd6ff'],[deg(n.in.dew),'dew point','#ffd27a']);refs.meterOut.set([deg(n.out.db),'air, °F','#ffffff'],[Math.round(n.out.rh)+'%','humidity','#8fd6ff'],[deg(n.out.dew),'dew point','#ffd27a']);refs.coilMeter.set([deg(n.coil),'metal, °F',n.wet?'#8fd6ff':'#ffffff']);tank(refs.tankIn,n.in);tank(refs.tankOut,n.out);
  refs.dryBulb.scale.y=.45+(clamp(n.warm.db,40,100)-40)*.1783;refs.wetBulb.scale.y=.45+(clamp(n.warm.db+(n.wb-n.warm.db)*n.sock,40,100)-40)*.1783;refs.cup.scale.y=Math.max(.01,Math.min(1,n.sock*2));refs.cup.visible=n.sock>.02;refs.fin.color.copy(ink(n.coil));refs.hot.emissiveIntensity=n.heat/15*2.6;refs.needle.rotation.z=(120-clamp(n.pulls,0,2)*120)*PI/180;
  drops.film(n.wet&&!n.frost?sweat(n.warm.dew,n.coil):n.frost?.5:0);for(const k in cold){const d=cold[k][1];d.film(d.userData.hold?0:sweat(n.in.dew,cold[k][0]))}refs.puddle.visible=n.in.dew>40;dots.set({much:clamp(n.in.grains/118,0,1),pass:clamp(n.out.grains/Math.max(1,n.in.grains),0,1)});room.set({much:clamp(n.in.grains/118,0,1)});
  if(wind)wind.set({speeds:[{room:120,duct:n.cfm/3.36+20,neck:n.cfm/.7+20}],flows:[1],temps:[n.warm.db,n.out.db],go:n.cfm>20?1:0});S.flows=n.wet&&!n.frost&&n.drains&&pan>.06;plumb(n);if(rig?.paused)settle(n);for(const f of ears)f(n)}
 /** Change conditions. Numbers glide and are solved again on the way, so every reading is a real one. ms 0 also settles the drops. */
 S.set=(v={},ms=900)=>{const from={...(live||state)};Object.assign(state,v);S.now=solve(state);const id=++turn,step=t=>{const s={...state};for(const k of NUM)s[k]=from[k]+(state[k]-from[k])*t;live=t>=1?null:s;show(t>=1?S.now:solve(s))};if(!rig||ms<=0){for(const k in cold)cold[k][1].userData.hold=false;step(1);settle();return Promise.resolve(S.now)}return rig.go(ms,t=>{if(id===turn)step(t)}).then(()=>S.now)};
 /* Drops, ice and the water in the pan take time. This puts them where they are heading. A viewer who asked for less motion gets that at once, because nothing moves by itself there. */
 const settle=(n=S.now)=>{drops.film(n.wet&&!n.frost?sweat(n.warm.dew,n.coil):0,true);for(const k in cold){const d=cold[k][1];d.film(d.userData.hold?0:sweat(n.in.dew,cold[k][0]),true)}ice=n.frost?.75:0;pan=n.wet?(n.drains?.1:Math.max(pan,1.75)):.02;water()};
 const water=()=>{refs.panWater.scale.y=Math.max(.01,pan);refs.panWater.scale.z=clamp(pan/.34,.05,1);refs.panWater.visible=pan>.03;refs.jar.scale.y=Math.max(.01,jarFull*GAL);refs.jar.visible=jarFull>.004;iceF.ice(ice);iceU.ice(ice);const f=S.flows;if(f!==S.did){S.did=f;plumb(S.shown,true)}};
 /** Every reading if these settings were different. The machine itself stays as it is. */
 S.what=v=>solve({...state,...v});
 S.on=(k,f)=>{ears.push(f);return()=>ears.splice(ears.indexOf(f),1)};S.only=()=>{};S.level=v=>{pan=v;show();water()};S.jar=v=>{jarFull=v;water()};S.rule=on=>{rule.visible=on};
 /** One hour of water at the present rate, sped up. */
 S.hour=(ms=5000)=>{const g=S.now.gallons,a=jarFull;return rig.go(ms,t=>{jarFull=Math.min(1.25,a+g*t);water()})};
 S.open=(on=true)=>{S.opened=S.xrayed=on;refs.window.visible=!on;rig?.shade();return Promise.resolve()};S.xray=S.open;S.vapor=on=>{dots.visible=on;room.visible=on};
 S.breeze=(on=true)=>{S.airy=on;if(on&&!wind){const s=(x,h,k,t=0,y=YC)=>({p:[x,y,0],u:[0,h,0],v:[0,0,h*.95],k,t});wind=G.wind([[s(-70,17,'room'),s(-54,13,'room'),s(-44,9.8,'duct'),s(-20,9.8,'duct'),s(-5,9.4,'duct'),s(5,9.4,'duct',1),s(17,9.4,'duct',1),s(25.4,4.6,'neck',1),s(29,5.2,'neck',1),s(38,9,'duct',1),s(46,9.6,'duct',1),s(64,12,'room',1)]],{n:300,size:.03,tail:.24});inch.add(wind);show()}if(wind)wind.visible=on};
 /** What stands on the side table: 'glass', 'pipes', 'jars' or nothing. */
 S.table=(w=null)=>{const on=(n,k)=>{const p=n in cold?cold[n][1]:null;group.traverse(o=>{if(o.userData.part===n)o.visible=k});if(p){p.userData.off=!k;p.userData.hold=false;p.film(k?sweat(S.now.in.dew,cold[n][0]):0,true)}};on('iceGlass',w==='glass');for(const t of PIPES)on('pipe'+t,w==='pipes');for(const n of ['jarA','jarB'])on(n,w==='jars');group.traverse(o=>{if(o.userData.part==='sideTable')o.visible=!!w});rig?.shade()};
 /** Wipe a cold thing dry. The drops come back by themselves unless it is told to stay dry. */
 S.wipe=(n,stay)=>{const d=cold[n][1];d.film(0,true);d.userData.hold=!!stay;if(!stay)show()};
 S.fill=(a,b)=>{refs.jars.jarA.scale.y=a*GAL;refs.jars.jarB.scale.y=b*GAL};
 S.places={fillCap:[XA/12,40.2/12,ZP/12],jar:[XC/12,25/12,ZP/12],pan:[2/12,38.4/12,11.4/12]};S.trapAt=()=>({H:[(XB+XC)/24,(YP-RW-state.H/2)/12,ZP/12],J:[(XA+XB)/24,(out()-RW-state.H/4)/12,ZP/12]});
 S.attach=x=>{rig=S.rig=x;x.tick((dt,t)=>{const n=S.shown||S.now;refs.wheel.rotation.x-=dt*14*n.fan;const rate=n.wet&&!n.frost?clamp(n.gallons,0,1.6):0;drops.step(dt,rate);for(const k in cold){const d=cold[k][1];d.step(dt,clamp((n.in.dew-cold[k][0])/26,0,.6));if(d.userData.off)d.visible=false}
   if(dots.visible)dots.step(dt,n.cfm/800*.11);if(wind?.visible)wind.step(dt);leak?.step(dt);
   const goal=n.wet&&!n.frost?(n.drains?.1:1.75):n.drains?.02:pan,p0=pan;pan+=clamp(goal-pan,-dt*.45,dt*.16*(.4+rate));const i0=ice;ice+=clamp((n.frost?.95:0)-ice,-dt*.22,dt*.13);S.flows=n.drains&&(pan>.06&&(n.wet&&!n.frost||p0-pan>dt*.05));if(Math.abs(pan-p0)>1e-5||ice!==i0||S.flows!==S.did)water();
   falls.forEach((m,i)=>{m.visible=!!S.flows;if(!S.flows)return;const f=(t*1.5+i/4)%1,top=25.8,end=11.9+jarFull*GAL;m.position.set(XC,top-(top-end)*f*f,ZP)})});S.set({},0);S.table('glass');S.fill(1.04,.42);return S};
 return S};
/** A squeeze bottle of water, to carry to the trap. Its spout is at the origin. */
G.waterBottle=()=>{const g=Rig.gear(k=>{const b=k.at(-1.6,3.4,0,[0,0,-2.2]);b.lathe(['glass',{color:'#e9f6fb',clear:.3,rough:.12}],[[.35,2.6,.1],[.5,1.7,.3],[1.35,1.1,.4],[1.4,-3,.3],[0,-3.1]],0,0,0,{seg:32});b.cyl(WATER,1.28,3,0,-1.5,0,{seg:32});b.cyl(['gloss',{color:'#2467c9'}],.56,.7,0,2.7,0,{seg:20});b.tube(['plastic',{color:'#eef1f1'}],[[0,3,0],[0,4,0],[.7,4.7,0]],.14,{bend:.5,seg:10})});g.userData.part=g.name='bottle';return g};
})();
