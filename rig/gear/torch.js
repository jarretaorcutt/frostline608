/* Rig gear: the brazing station. A torch with a flame you can adjust, a joint that heats, fills and scales, and everything that keeps the shop from burning down.
   Inches in, feet out. Needs gear/service and gear/copper first. Leave it at the origin, because the hoses follow the torch in world space.

   const t=Rig.Gear.brazing();   rig.add(t); t.userData.attach(rig);
   t.userData.pose('torch',{...}), tween and aim work as they do on the tubing bench.
   t.userData.set({...})   leave out what does not change:
     fuel 0..1, ox 0..1.4       the two torch valves. ox 1 is a neutral flame, less is too much fuel, more is too much oxygen
     valves {ac,ox} 0..1        the cylinder valves. psi {ac,ox} is the pressure set at each regulator
     heat                       the joint in °F. It starts to show red near 1,000
     fill 0..1, scale 0..1      filler in the joint, and black scale inside the tube
     open true|false            cut the joint open. purge 0..1 nitrogen moving through it
     line                       psig left in the pipe. capped false | true: a push-on plug in its far end | 'brass': a brass cap that holds pressure
     chain, cloth 0..1          chain across the cylinders, fire cloth over the wall
     minutes, ember 0..1        the clock, and the wall smoldering
     green 0..1, haze 0..1      refrigerant in the flame, and what it turns into
   Sizes: a 40 cubic foot acetylene cylinder is about 6 inches across and 23 tall with its valve. */
(function(){
'use strict';
const T=THREE,Rig=window.Rig,PI=Math.PI,{form,V,mix,clamp}=Rig,G=Rig.Gear||(Rig.Gear={}),H=G.bits,P=Rig.prints||(Rig.prints={});
const R=.3125,TOP=34,step=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)},SANS='Inter,Arial,sans-serif',font=(g,px,w=700)=>{g.font=`${w} ${px}px ${SANS}`};
const BLK=['plastic',{color:'#191c1f',rough:.5}],STL=['steel',{color:'#c2c9cf',streak:[0,0,0,0],rough:.27,grain:[8,.006,.07,.07],dirt:[0,.06,0,0]}],BRS=['brass',{rough:.27,grain:[8,.007,.08,.07],dirt:[0,.05,0,0]}],CU=['copper',{color:'#e39a70',rough:.27,grain:[6,.006,.1,.1],dirt:[0,.05,0,0]}],RED=['paint',{color:'#b7251f',rough:.35,coat:[.4,.2]}],GRN=['paint',{color:'#1c7a40',rough:.35,coat:[.4,.2]}],DARK=['powder',{color:'#39444d'}];
const cache=new Map(),once=(k,f)=>{if(!cache.has(k))cache.set(k,f());return cache.get(k)};

/* ---------- the flame ---------- */
/* Four shells of light, one inside the next. Each is a unit shape that gets stretched, so the flame can change length and color while it burns. */
const shell=(shape,c0,c1,o)=>{
 const L=[];for(let i=0;i<=26;i++){const u=i/26;L.push(new T.Vector2(Math.max(1e-4,shape(u)),u))}
 const u={rigT:Rig.clock,len:{value:1},wid:{value:1},amp:{value:o.amp},a:{value:0},soft:{value:o.soft},fade:{value:new T.Vector2(o.from??.02,o.to??.4)},c0:{value:new T.Color(c0)},c1:{value:new T.Color(c1)}};
 const m=new T.Mesh(new T.LatheGeometry(L,30),new T.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  vertexShader:'uniform float rigT,len,wid,amp;varying vec3 n,e;varying float u;void main(){u=uv.y;float w=amp*u*u;vec3 p=vec3(position.x*wid,position.y*len,position.z*wid);p.x+=(sin(rigT*23.+u*7.)+.5*sin(rigT*41.+u*13.))*w;p.z+=cos(rigT*19.+u*9.)*w;n=normalMatrix*normalize(vec3(normal.x/wid,normal.y/len,normal.z/wid));vec4 q=modelViewMatrix*vec4(p,1.);e=-q.xyz;gl_Position=projectionMatrix*q;}',
  fragmentShader:'uniform vec3 c0,c1;uniform float a,soft;uniform vec2 fade;varying vec3 n,e;varying float u;void main(){float d=abs(dot(normalize(n),normalize(e))),k=pow(d,soft)*smoothstep(0.,fade.x,u)*(1.-smoothstep(fade.y,1.,u));gl_FragColor=vec4(mix(c0,c1,u),a*k);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'}));
 m.userData={keep:true,flow:true,loose:true,shell:true,ghost:true};m.raycast=()=>{};m.renderOrder=9;m.frustumCulled=false;m.u=u;return m};
/** Burns along +y from where it is put, in inches. */
G.flame=()=>{
 const g=new T.Group(),plume=u=>(.3+.7*step(0,.26,u))*Math.pow(1-u,.7),cone=u=>1-Math.pow(u,1.8),soot=shell(plume,'#ffc65a','#ff5a12',{amp:.42,soft:1.3,to:.35}),env=shell(plume,'#3f6bff','#7a5cff',{amp:.13,soft:1.9,to:.2}),feather=shell(cone,'#cfffe6','#7fe0c8',{amp:.03,soft:1.2,from:.01,to:.5}),core=shell(cone,'#f4fbff','#9fd0ff',{amp:.006,soft:.55,from:.01,to:.9}),light=new T.PointLight('#8fb4ff',0,4,2),now={fuel:0,ox:0,green:0},A=new T.Color,B=new T.Color;light.position.set(0,-1.8,3);/* off to the side: in the flame it would sit on the copper and burn it white */g.add(soot,env,feather,core,light);g.userData={keep:true,loose:true,flow:true};
 g.userData.set=(v={})=>{Object.assign(now,v);const {fuel:f,ox:x,green:q}=now,on=f>.02;g.visible=on;if(!on){light.intensity=0;return now}
  const c=x<=1?.56:mix(.56,.34,(x-1)/.4),w=x<=1?.115:mix(.115,.075,(x-1)/.4);
  soot.u.a.value=.95*f*(1-step(.1,.42,x));soot.u.len.value=mix(3.5,9,f)*(1-.4*step(0,.4,x));soot.u.wid.value=mix(.5,1.15,f);
  env.u.a.value=.62*step(.1,.45,x);env.u.len.value=(x<1?mix(8,5,step(.4,1,x)):mix(5,3.4,step(1,1.4,x)))*mix(.7,1,f);env.u.wid.value=x<1?mix(.8,.5,step(.4,1,x)):mix(.5,.36,step(1,1.4,x));
  env.u.c0.value.copy(A.set('#ff9a4c')).lerp(B.set('#3f6bff'),step(.45,1,x)).lerp(B.set('#23ff6a'),q);env.u.c1.value.copy(A.set('#ff6a2a')).lerp(B.set('#6f5cff'),step(.5,1.1,x)).lerp(B.set('#12d85a'),q);
  feather.u.a.value=.9*step(.28,.5,x)*(1-step(.95,1.005,x));feather.u.len.value=c*(1.05+4.6*clamp((1-x)/.62,0,1));feather.u.wid.value=w*(1.1+1.1*clamp((1-x)/.62,0,1));
  core.u.a.value=1.5*step(.22,.45,x);core.u.len.value=c;core.u.wid.value=w;light.color.copy(A.set('#ff9a3c')).lerp(B.set('#8fb4ff'),step(.2,.8,x)).lerp(B.set('#3cff86'),q);light.intensity=.6*(.5+.5*step(.2,.8,x))*f;return now};
 return g.userData.set({}),g};
/** What a welder would call the flame. */
G.flameWord=x=>x<.12?'Fuel only':x<.94?'Too much fuel':x<=1.07?'Neutral':'Too much oxygen';

/* ---------- metal hot enough to glow ---------- */
function glow(profile,from=0,arc=PI*2){
 const u={heat:{value:70},wide:{value:1.3}},m=new T.Mesh(new T.LatheGeometry(profile.map(p=>new T.Vector2(...p)),44,from,arc),new T.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,vertexShader:'varying float y;varying vec3 n,e;void main(){y=position.y;n=normalMatrix*normal;vec4 q=modelViewMatrix*vec4(position,1.);e=-q.xyz;gl_Position=projectionMatrix*q;}',
  fragmentShader:'uniform float heat,wide;varying float y;varying vec3 n,e;void main(){float t=heat*exp(-pow((y+.2)/(wide*2.1),2.)),k=smoothstep(880.,1750.,t);vec3 c=mix(vec3(.55,.03,.0),mix(vec3(1.,.16,.02),vec3(1.,.55,.18),smoothstep(.4,1.,k)),smoothstep(0.,.4,k));gl_FragColor=vec4(c*(.75+.25*abs(dot(normalize(n),normalize(e)))),k*1.5);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'}));
 m.userData={keep:true,flow:true,loose:true,shell:true,ghost:true};m.raycast=()=>{};m.renderOrder=5;m.to=t=>{u.heat.value=t;m.visible=t>800};m.to(70);return m}

/* ---------- prints ---------- */
P.acetylene=()=>Rig.print(1100,620,(g,w,h)=>{g.fillStyle='#f5f5f1';g.fillRect(0,0,w,h);g.fillStyle='#8f1d22';g.fillRect(0,0,w,190);g.fillStyle='#fff';font(g,142,900);g.fillText('ACETYLENE',38,144);g.fillStyle='#14171a';font(g,50,800);g.fillText('DISSOLVED   UN 1001',40,262);font(g,38,600);['Burns and can explode.','Never use it above 15 psig.','Keep it upright.'].forEach((s,i)=>g.fillText(s,40,336+i*56));
 g.save();g.translate(950,430);g.rotate(PI/4);g.fillStyle='#d8272b';g.fillRect(-92,-92,184,184);g.strokeStyle='#fff';g.lineWidth=5;g.strokeRect(-80,-80,160,160);g.restore();g.fillStyle='#fff';g.textAlign='center';font(g,22,900);g.fillText('FLAMMABLE',950,430);g.fillText('GAS',950,455);font(g,32,900);g.fillText('2',950,506);g.textAlign='left';font(g,34,800);g.fillStyle='#14171a';g.fillText('Read the label, not the color.',40,h-34)});
P.arrest=c=>Rig.print(320,150,(g,w,h)=>{g.fillStyle=c;g.fillRect(0,0,w,h);g.fillStyle='#fff';font(g,36,900);g.textAlign='center';g.fillText('FLASHBACK',w/2,50);g.fillText('ARRESTOR',w/2,90);font(g,40,900);g.fillText('↓',w/2,136);g.textAlign='left'});
P.solvent=()=>Rig.print(640,820,(g,w,h)=>{g.fillStyle='#e9b41c';g.fillRect(0,0,w,h);g.fillStyle='#c4211c';g.fillRect(0,0,w,250);g.fillStyle='#fff';font(g,104,900);g.textAlign='center';g.fillText('SOLVENT',w/2,164);g.fillStyle='#14171a';font(g,66,900);g.fillText('DANGER',w/2,350);font(g,50,800);g.fillText('Flammable liquid',w/2,424);g.fillText('and vapor',w/2,482);g.save();g.translate(w/2,640);g.rotate(PI/4);g.fillStyle='#fff';g.fillRect(-86,-86,172,172);g.strokeStyle='#c4211c';g.lineWidth=14;g.strokeRect(-86,-86,172,172);g.restore();g.fillStyle='#14171a';g.beginPath();g.moveTo(w/2,570);g.bezierCurveTo(w/2+70,650,w/2+44,700,w/2,704);g.bezierCurveTo(w/2-48,700,w/2-56,650,w/2-18,622);g.closePath();g.fill();g.textAlign='left'});
P.abc=()=>Rig.print(720,760,(g,w,h)=>{g.fillStyle='#f3f3ee';g.fillRect(0,0,w,h);g.fillStyle='#c4211c';g.fillRect(0,0,w,150);g.fillStyle='#fff';font(g,74,900);g.textAlign='center';g.fillText('FIRE EXTINGUISHER',w/2,104,w-50);g.fillStyle='#14171a';font(g,150,900);g.fillText('A  B  C',w/2,310);font(g,42,700);['1. Pull the pin','2. Aim at the base','3. Squeeze the lever','4. Sweep side to side'].forEach((s,i)=>g.fillText(s,w/2,420+i*72));g.textAlign='left'});
P.clock=()=>Rig.print(512,512,(g,w)=>{const c=w/2;g.fillStyle='#fbfbf7';g.beginPath();g.arc(c,c,c,0,7);g.fill();g.fillStyle='#14171a';g.textAlign='center';g.textBaseline='middle';for(let i=0;i<60;i++){const a=i*PI/30-PI/2,l=i%5?12:30;g.save();g.translate(c+Math.cos(a)*c*.93,c+Math.sin(a)*c*.93);g.rotate(a);g.fillRect(-l,-(i%5?2:4),l,i%5?4:8);g.restore()}font(g,52,800);for(let i=1;i<=12;i++){const a=i*PI/6-PI/2;g.fillText(i,c+Math.cos(a)*c*.73,c+Math.sin(a)*c*.73)}g.textAlign='left';g.textBaseline='alphabetic'},{roughness:.5});
/** Black flakes with bare copper showing between them, thickest near the heat. */
P.scale=()=>{const m=Rig.print(512,512,(g,w,h)=>{const r=Rig.rng(5);g.clearRect(0,0,w,h);const f=g.createLinearGradient(0,0,0,h);f.addColorStop(0,'rgba(14,12,12,0)');f.addColorStop(.3,'rgba(14,12,12,.93)');f.addColorStop(.72,'rgba(14,12,12,.93)');f.addColorStop(1,'rgba(14,12,12,0)');g.fillStyle=f;g.fillRect(0,0,w,h);for(let i=0;i<520;i++){const y=h*(.1+.8*r()),k=1-Math.abs(y/h-.5)*1.7;g.fillStyle=r()<.5?`rgba(70,58,54,${.6*k})`:`rgba(5,4,4,${.9*k})`;g.beginPath();const x=r()*w,s=5+r()*17;for(let j=0;j<6;j++){const a=j*PI/3+r();g.lineTo(x+Math.cos(a)*s,y+Math.sin(a)*s*.7)}g.fill()}},{transparent:true,roughness:.95,side:T.DoubleSide,depthWrite:false});return m};

/* ---------- the station ---------- */
const JX=2,JY=44,CART=[36,4,1],AC=[31.4,4,1],OX=[41,4,1],CUT=1.95;
const REST={torch:[11.5,35.6,-3,-PI/2,0,0],rod:[-12,TOP+.16,10.4,0,0,PI/2],goggles:[-7,TOP+1.13,7.6,-.5,.25,0],gloves:[-1.5,TOP+.2,8.2,0,.3,0],striker:[5,TOP+.3,8.8,0,-.5,0],solvent:[-14.5,TOP,4.6,0,.35,0],carton:[-4,0,18.5,0,-.3,0],extinguisher:[15.5,0,16.5,0,-.2,0]};

/** A fuel gas nut: a groove runs around its corners, which marks a left-hand thread. */
const notched=(p,r,h,y)=>{const a=h*.39;for(const s of [-1,1])p.add(H.hexGeo(r,a),BRS,0,y+s*(h-a)/2,0);p.cyl(['brass',{color:'#8a6a34'}],r*.875,h-2*a+.04,0,y,0,{seg:28})};
G.brazing=(o={})=>{
 const m=Rig.gear((k,part)=>{const refs={};
  /* steel table */
  const tb=part('brazeTable');tb.group.userData.eye=[0,TOP,9];tb.box(['steel',{color:'#8b949b',rough:.42,streak:[0,.12,0,14]}],40,.5,24,0,TOP-.25,0,{r:.08});for(const x of [-18,18])for(const z of [-10,10]){tb.box(DARK,1.8,33.2,1.8,x,17,z,{r:.12});tb.cyl('rubber',1.2,.6,x,.3,z)}for(const z of [-10,10])tb.box(DARK,34.4,2,1.2,0,32.4,z,{r:.1});for(const x of [-18,18])tb.box(DARK,1.2,2,18.4,x,32.4,0,{r:.1});tb.box(DARK,36,.6,20,0,9,0,{r:.1});
  tb.box(['brick',{color:'#e5cf9f'}],9,2.5,4.5,14.4,TOP+1.25,-3.2,{r:.14});

  /* wall behind, open studs */
  const wl=part('woodWall'),wd=['wood',{color:'#c9a068',streak:[0,.3,0,2]}];wl.group.userData.eye=[-15,58,-13];wl.box(['wood',{color:'#b98d58',streak:[0,.22,0,1.4]}],56,76,.5,0,38,-16.6);for(const x of [-27.2,-13.6,0,13.6,27.2])wl.box(wd,1.5,71.5,3.5,x,37.2,-14.6,{r:.08});for(const y of [.75,73.7,75.2])wl.box(wd,56,1.5,3.5,0,y,-14.6,{r:.08});
  const em=wl.at(13.6,45,-12.83);em.group.userData.keep=true;const spot=(w,h,stops)=>Rig.print(256,256,(g,W)=>{const r=g.createRadialGradient(W/2,W/2,4,W/2,W/2,W/2);for(const [t,c] of stops)r.addColorStop(t,c);g.fillStyle=r;g.fillRect(0,0,W,W)},{transparent:true,depthWrite:false,roughness:1});
  refs.char=em.print(spot(1,1,[[0,'rgba(8,5,3,1)'],[.45,'rgba(20,12,7,.95)'],[.8,'rgba(60,34,16,.5)'],[1,'rgba(60,34,16,0)']]),1.48,5.4,0,0,.01);refs.ember=new T.Mesh(new T.PlaneGeometry(1.3,3),new T.ShaderMaterial({uniforms:{rigT:Rig.clock,a:{value:0}},transparent:true,depthWrite:false,blending:T.AdditiveBlending,vertexShader:'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform float rigT,a;varying vec2 u;void main(){float n=sin(u.x*9.+sin(u.y*6.+rigT*.9))*sin(u.y*11.-rigT*.7)*.5+.5,r=1.-smoothstep(.1,1.,length(u)),k=r*(.35+.65*n);gl_FragColor=vec4(mix(vec3(1.,.12,.0),vec3(1.,.62,.15),k),a*k*1.7);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'}));refs.ember.userData={keep:true,flow:true,shell:true,loose:true};refs.ember.raycast=()=>{};refs.ember.position.z=.03;em.group.add(refs.ember);
  /* fire cloth on a rail */
  const cl=part('heatCloth',2,68,-11.6);cl.group.userData.eye=[-9,-8,.4];cl.cyl(STL,.4,31,0,0,0,{axis:'x'});for(const x of [-13,13])cl.box(STL,.5,.5,2.6,x,0,-1.2,{r:.05});const cg=new T.PlaneGeometry(28,34,56,30),cp=cg.attributes.position;for(let i=0;i<cp.count;i++){const x=cp.getX(i),y=cp.getY(i);cp.setZ(i,(Math.sin(x*.62)*.42+Math.sin(x*1.37+y*.05)*.2)*(.5+.5*(17-y)/34));cp.setY(i,y-17)}cg.computeVertexNormals();const cm=new T.Mesh(cg,Rig.skin('cloth',{color:'#2b2e30',side:T.DoubleSide,rough:.95}));cm.castShadow=cm.receiveShadow=true;cm.userData.keep=true;cl.group.add(cm);refs.cloth=cm;
  /* clock */
  const ck=part('clock',20.4,60,-12.6);ck.cyl(BLK,5.4,1,0,0,0,{axis:'z',bevel:.2,seg:56});ck.add(once('ckf',()=>new T.CircleGeometry(4.9,56)),P.clock(),0,0,.52);for(const [n,l,w] of [['hour',2.7,.3],['minute',4,.2]]){const h=ck.at(0,0,n==='hour'?.6:.68);h.group.userData.keep=true;h.box(BLK,w,l,.05,0,l/2-.4,0,{r:.02});refs[n]=h.group}ck.cyl(RED,.24,.2,0,0,.72,{axis:'z'});
  /* fume arm: a duct with a wide mouth that sits beside the work */
  const hd=part('hood');hd.group.userData.eye=[-12,60,-4];const duct=['plastic',{color:'#59646c',rough:.6}];hd.tube(duct,[[-25,82,-9],[-25,64,-8,7],[-11,57.5,-3.4]],2.5,{bend:7,seg:26});const mouth=hd.at(-10.6,57.3,-3.2);mouth.group.quaternion.setFromUnitVectors(V(0,1,0),V(.86,-.42,.3).normalize());mouth.lathe(['powder',{color:'#e0872b'}],[[2.6,0],[2.8,.6,.2],[5.6,4.6,.6],[5.8,5,.1],[5.5,5,.05],[2.5,.7,.2]],0,0,0,{seg:52});refs.mouth=V(-6.6,55.4,-1.8);

  /* the pipe being worked on */
  const ln=part('line');ln.group.userData.eye=[-1.5,37.2,0];ln.tube(CU,[[-8.3,37.2,0],[JX,37.2,0,1.1],[JX,39,0]],R,{seg:24});ln.add(H.hexGeo(.62,.8),BRS,-8.6,37.2,0,'x');const inl=ln.at(-8.9,37.2,0,[0,0,PI/2]);H.flare(inl,.24,.95);refs.inlet=V(-9.95,37.2,0);
  ln.cyl(BRS,.5,1.5,-4,37.2,0,{axis:'x',bevel:.08});ln.cyl(BRS,.28,2,-4,38.2,0);ln.add(H.hexGeo(.42,.4),BRS,-4,39,0);ln.tube(CU,[[JX,51.8,0],[JX,54.4,0,1.1],[10.4,54.4,0]],R,{seg:24});
  const mo=G.copper({long:2});mo.position.set(12.3,54.4,0);mo.rotation.z=-PI/2;ln.group.add(mo);const lg=part('lineGauge',-4,41,.5);refs.line=H.gauge(lg,1.75,{max:200,step:50,tint:'#30383e',name:'LINE',num:52,deep:.8});
  const cap=part('outCap',12.3,54.4,0,[0,0,-PI/2]);refs.capBrass=[cap.cyl('brass',.56,.8,0,-.34,0,{seg:6,bevel:.05}),cap.cyl('brass',.46,.34,0,.2,0,{bevel:.12}),cap.cyl('brass',.44,.4,0,-.9,0,{bevel:.04})];refs.capPlug=cap.lathe(['plastic',{color:'#f0b400',rough:.5}],[[0,.3],[.42,.3,.08],[.42,-.7,.05],[.33,-.7]],0,0,0,{seg:28});refs.cap=cap.group;
  const sd=part('lineStand');sd.group.userData.eye=[JX,TOP+2,-3];sd.box(DARK,7,.5,6,JX,TOP+.25,-2.4,{r:.12});sd.cyl(DARK,.5,17.6,JX,TOP+9,-3.4);for(const y of [39.9,50.6]){sd.box(STL,.7,.7,3.1,JX,y,-1.75,{r:.1});sd.sleeve(BLK,R+.24,.8,.23,JX,y,0,{bevel:.03});sd.cyl(BRS,.3,.5,JX+.72,y,-3.4,{axis:'x'})}

  /* the joint itself, whole and cut open. y=0 is the lip of the cup */
  const j=part('joint',JX,JY,0);j.group.userData.eye=[0,-.2,0];const half=CUT/2,cup={swage:.625},lower=(c)=>G.copper({long:5.4,seg:64,gap:.024,state:cup,...c}),upper=c=>{const u=G.copper({long:8.6,seg:64,...c});u.rotation.x=PI;u.position.y=-.625;return u},prof=[[R+.012,4.6],[R+.012,.04],[.375,0],[.375,-.66],[R+.012,-.86],[R+.012,-4.2]];
  refs.whole=[lower(),upper(),glow(prof)];refs.cut=[lower({from:half,arc:PI*2-CUT}),upper({from:PI+half,arc:PI*2-CUT}),glow(prof,half,PI*2-CUT)];refs.hot=[refs.whole[2],refs.cut[2]];
  // What happens on the inside wall
  const inR=R-.0385,wall=new T.CylinderGeometry(inR,inR,5,40,1,true,half,PI*2-CUT);refs.scale=new T.Mesh(wall,P.scale());refs.scale.position.y=-.2;refs.scale.userData={keep:true,shell:true};refs.scale.raycast=()=>{};refs.scale.renderOrder=3;refs.inHot=glow([[inR-.004,2.6],[inR-.004,-3]],half,PI*2-CUT);refs.hot.push(refs.inHot);
  refs.stream=new T.InstancedMesh(new T.SphereGeometry(1,10,8),new T.MeshBasicMaterial({color:'#8fe6ff',transparent:true,opacity:.75,depthWrite:false}),26);refs.stream.userData={keep:true,flow:true,loose:true,shell:true};refs.stream.raycast=()=>{};refs.stream.frustumCulled=false;refs.stream.renderOrder=4;
  // Filler: a bright collar at the lip, and the same metal drawn down the gap where the cut shows it
  const FILL=['brass',{color:'#f3e3b4',rough:.16,grain:[8,.002,.02,.02],dirt:[0,0,0,0]}],fil=(from,arc)=>{const f=new T.Mesh(H.turned([[[R,.085],[R+.022,.036],[R+.066,.004],[R+.07,-.012],[R+.03,-.02]]],H.round(56,from,arc)),Rig.skin(...FILL));f.castShadow=true;f.userData.keep=true;return f};refs.whole.push(fil(0,PI*2));refs.cut.push(fil(half,PI*2-CUT));refs.collar=[refs.whole[3],refs.cut[3]];
  refs.gap=[half,-half].map(a=>{const s=new T.Mesh(new T.PlaneGeometry(.026,1),Rig.skin(FILL[0],{...FILL[1],side:T.DoubleSide}));s.userData.keep=true;s.geometry.translate(0,-.5,0);const h=new T.Group();h.rotation.y=a-PI/2;s.position.set(R+.012,0,a>0?-.0025:.0025);h.add(s);refs.cut.push(h);return s});
  j.group.add(...refs.whole,...refs.cut,refs.scale,refs.inHot,refs.stream);

  /* torch: the flame starts at its tip and points along +y */
  const tc=part('torch',...REST.torch.slice(0,3),REST.torch.slice(3)),ax=Math.atan2(.8,.6);tc.group.userData.eye=[3.4,-4.6,0];tc.tube(CU,[[0,-.32,0],[0,-3.1,0,1.3],[4.4,-6.4,0]],.15,{seg:18});tc.lathe(CU,[[.05,0],[.13,0,.03],[.17,-.5,.03],[.17,-.8]],0,0,0,{seg:24});tc.add(new T.CircleGeometry(.05,16),['plastic',{color:'#080605'}],0,.002,0,[-PI/2,0,0]);
  const hn=tc.at(4.4,-6.4,0,[0,0,ax]);hn.add(H.hexGeo(.46,.6),BRS,0,0,0);hn.lathe(BRS,[[.2,.6],[.36,.3,.08],[.4,-.7,.08],[.47,-.9,.06],[.47,-1.1]],0,0,0,{seg:30});hn.add(H.fluted(.52,4.6,18,.06),['aluminum',{color:'#c9ced2',rough:.36}],0,-3.4,0);hn.box(BRS,1.35,1.5,.95,0,-6.3,0,{r:.16});for(const x of [-.36,.36]){hn.cyl(BRS,.2,.9,x,-7.4,0);hn.add(H.hexGeo(.27,.34),BRS,x,-7.6,0)}
  const kn=hn.part('torchValves',0,-6.3,0);kn.group.userData.eye=[0,0,.4];for(const [n,x,c] of [['ac',-1,RED],['ox',1,GRN]]){const q=kn.at(x,0,0);q.group.userData.keep=true;q.cyl(STL,.1,.6,-Math.sign(x)*.2,0,0,{axis:'x'});q.add(H.fluted(.4,.42,12,.14),c,Math.sign(x)*.14,0,0,'x');refs[n+'Knob']=q.group;const e=new T.Object3D;e.position.set(x*.36,-7.75,0);hn.group.add(e);refs[n+'End']=e}
  refs.flame=G.flame();tc.group.add(refs.flame);

  /* filler rod: its tip is at 0 and the rod runs back along -y */
  const rd=part('rod',...REST.rod.slice(0,3),REST.rod.slice(3));rd.group.userData.eye=[0,-6,0];const stick=rd.at();stick.group.userData.keep=true;stick.box(['copper',{color:'#d8a27a',rough:.34,grain:[6,.006,.08,.08]}],.125,18,.06,0,-9,0,{r:.015});refs.stick=stick.group;
  const bead=new T.Mesh(new T.SphereGeometry(.09,18,14),Rig.skin(...FILL));bead.userData.keep=true;bead.visible=false;rd.group.add(bead);refs.bead=bead;

  /* cart, two wheels, chain */
  const ct=part('cart'),cp2=['powder',{color:'#c23a22'}],[cx,cy,cz]=CART;ct.group.userData.eye=[cx,43,-4];ct.box(cp2,20.4,.35,9.4,cx,cy-.18,cz,{r:.1});for(const z of [-4.6,4.6])ct.box(cp2,20.4,1.3,.25,cx,cy+.4,cz+z,{r:.05});for(const x of [cx-5.4,cx+5.4]){ct.tube(cp2,[[x,cy-.1,cz-4.4],[x,42,cz-4.4,3],[x,46,cz-9]],.52,{seg:18});ct.cyl('rubber',.66,4.6,x,45.1,cz-7.9,{rot:[-.85,0,0]})}for(const y of [cy+7,cy+15.4]){ct.box(cp2,21,1.6,.3,cx,y,cz-4.3,{r:.05});for(const x of [cx-10.3,cx+10.3])ct.box(cp2,.3,1.6,4.2,x,y,cz-2.3,{r:.05})}
  for(const s of [-1,1]){const x=cx+s*12;ct.add(new T.TorusGeometry(4.1,.95,14,44),'rubber',x,5.05,cz-6,'z').rotation.set(0,PI/2,0);ct.cyl(['powder',{color:'#d9dde0'}],3.3,.8,x,5.05,cz-6,{axis:'x',bevel:.2})}ct.cyl(STL,.4,25,cx,5.05,cz-6,{axis:'x'});
  const ch=part('chain');ch.group.userData.eye=[cx-10.4,cy+14,cz];const N=52,links=new T.InstancedMesh(once('link',()=>{const g=new T.TorusGeometry(.24,.062,8,18);g.scale(1,1.5,1);return g}),Rig.skin(...STL),N);links.castShadow=true;links.frustumCulled=false;links.userData.keep=true;ch.group.add(links);refs.links=links;ch.box(STL,.5,1.1,.25,cx-10.6,cy+15.4,cz,{r:.05});ch.box(STL,.5,1.1,.25,cx+10.6,cy+15.4,cz,{r:.05});

  /* acetylene cylinder */
  const [ax0,ay,az]=AC,ab=part('acBody',ax0,ay,az),mar=['paint',{color:'#6d2026',rough:.36,coat:[.4,.25]}],AR=3.1;ab.group.userData.eye=[0,9,0];ab.lathe(mar,[[0,19.4],[1.5,19.35,.3],[AR,17.2,1.4],[AR,.4,.4],[2.6,0,.1],[0,.3]],0,0,0,{seg:60,steps:8});ab.add(new T.CylinderGeometry(AR+.012,AR+.012,3.7,44,1,true,-1.06,2.12),P.acetylene(),0,8.6,0).castShadow=false;ab.lathe(STL,[[1.05,.5],[1.2,.44,.05],[1.2,-.4,.05],[1,-.5]],0,19.4,0,{seg:32});ab.lathe(BRS,[[0,2.4],[.42,2.4,.08],[.42,1.7,.05],[.6,1.6,.05],[.6,.6,.05],[.74,.5,.05],[.74,0]],0,19.7,0,{seg:30});ab.cyl(BRS,.42,1,-.6,21,0,{axis:'x'});
  const ky=part('acKey',ax0,ay+22.2,az);ky.group.userData.eye=[0,.9,0];ky.box(STL,.3,.7,.3,0,.2,0,{r:.03});ky.cyl(STL,.3,.9,0,.75,0,{bevel:.06});ky.box(STL,3.1,.36,.42,0,1.2,0,{r:.12});refs.acKey=ky.group;
  const rg=part('acReg',ax0-1.1,ay+21,az);rg.group.userData.eye=[-2.7,0,1.4];const nut=rg.at(-.4,0,0,[0,0,PI/2]);nut.group.userData.keep=true;notched(nut,.74,1,0);refs.acNut=nut.group;rg.cyl(BRS,.26,1.3,-1.2,0,0,{axis:'x'});rg.cyl(BRS,1.08,1.1,-2.7,0,0,{axis:'z',bevel:.16,seg:44});rg.lathe(RED,[[0,2.1],[.5,2.05,.18],[.6,1.15,.2],[1.02,.56,.16],[1.02,.42]],-2.7,0,.05,{seg:40,axis:'z'});
  const sw=rg.part('acScrew',-2.7,0,2.15);sw.cyl(STL,.17,1.3,0,0,.35,{axis:'z'});sw.cyl(STL,.13,2.1,0,0,.95,{axis:'x'});for(const s of [-1,1])sw.ball(STL,.19,s*1.05,0,.95,{seg:14});refs.acScrew=sw.group;
  for(const [n,x,max,st,nm] of [['acTank',-1.9,400,100,'TANK'],['acOut',-3.75,30,10,'HOSE']]){const s=rg.at(x,0,0,[0,0,n==='acTank'?-.3:.3]);s.cyl(BRS,.2,1.1,0,1.1,0);s.add(H.hexGeo(.32,.3),BRS,0,1.45,0);const q=rg.at(x+(n==='acTank'?.72:-.66),2.68,.1);refs[n]=H.gauge(q,1.1,{max,step:st,minor:5,tint:n==='acTank'?'#30383e':'#c47a00',name:nm,deep:.55,rim:'brass',case:'brass',num:48});if(n==='acOut'){const z=new T.Mesh(new T.RingGeometry(.86,1.03,40,1,-PI*.25,PI*.75),new T.MeshBasicMaterial({color:'#e02a24',transparent:true,opacity:.85}));z.position.z=.06;z.userData.keep=true;z.raycast=()=>{};q.group.add(z)}}
  rg.cyl(BRS,.3,.8,-2.7,-1.35,0);const arrest=(p,c,ink,left)=>{left?notched(p,.5,.62,-.2):p.add(H.hexGeo(.44,.5),BRS,0,-.2,0);p.lathe(c,[[.34,-.4],[.62,-.55,.1],[.62,-2.5,.1],[.34,-2.65]],0,0,0,{seg:36});p.add(new T.CylinderGeometry(.63,.63,.78,30,1,true,-1.05,2.1),P.arrest(ink),0,-1.5,0).castShadow=false;p.cyl(BRS,.24,.8,0,-2.9,0);left?notched(p,.42,.5,-3.1):p.add(H.hexGeo(.34,.34),BRS,0,-3.1,0)};
  const aa=part('acArrest',ax0-3.8,ay+19.2,az);aa.group.userData.eye=[0,-1.5,.6];arrest(aa,RED,'#8f1d22',true);refs.acOutAt=V(ax0-3.8,ay+19.2-3.3,az);
  const oa=part('oxArrest',0,0,0);oa.group.userData.eye=[0,-1.5,.6];arrest(oa,GRN,'#14572d');refs.oxArrest=oa.group;

  /* things to wear and light with */
  const gg=part('goggles',...REST.goggles.slice(0,3),REST.goggles.slice(3)),rub=['rubber',{color:'#2a3136'}];gg.group.userData.eye=[0,0,.4];for(const x of [-1.15,1.15]){gg.lathe(rub,[[.86,.35],[1,.3,.06],[1.02,-.4,.1],[.94,-.5],[.86,-.4]],x,0,0,{axis:'z',seg:36});gg.cyl(['glass',{color:'#1f5a3c',clear:.72,rough:.04}],.88,.1,x,0,.24,{axis:'z'});gg.print(once('shade3',()=>Rig.print(96,96,(g,w)=>{g.fillStyle='rgba(255,255,255,.86)';font(g,70,900);g.textAlign='center';g.fillText('3',w/2,72);g.textAlign='left'},{transparent:true,depthWrite:false})),.34,.34,x+.44,-.5,.31)}gg.tube(rub,[[-.4,.2,-.05],[0,.34,.05],[.4,.2,-.05]],.13,{soft:true});gg.wire(['cloth',{color:'#15191c'}],[[-2.1,0,-.2],[-2.9,-.05,-1.6],[-1.6,.75,-3.2],[1.6,.75,-3.2],[2.9,-.05,-1.6],[2.1,0,-.2]],.17);
  const gv=part('gloves',...REST.gloves.slice(0,3),REST.gloves.slice(3)),hand=[[-1.7,-5,.3],[1.7,-5,.3],[1.55,-1,.6],[2.9,.5,.5],[2.5,1.3,.45],[1.45,.7,.5],[1.5,4,.42],[.8,4.1,.42],[.72,1.8,.1],[.62,4.7,.4],[-.1,4.7,.4],[-.14,1.8,.1],[-.3,4.4,.4],[-.98,4.3,.4],[-.95,1.6,.1],[-1.2,3.4,.36],[-1.8,3.2,.36],[-1.72,0,.6]],hide=['cloth',{color:'#a8793f',rough:.88}];gv.plate(hide,hand,.5,0,.1,0,{rot:[-PI/2,0,0],bevel:.2,segs:3,steps:5});gv.plate(hide,hand.map(([x,y,r])=>[-x,y,r]).reverse(),.5,1.9,.55,-.8,{rot:[-PI/2,.06,.5],bevel:.2,segs:3,steps:5});
  const sk=part('striker',...REST.striker.slice(0,3),REST.striker.slice(3));sk.group.userData.eye=[0,.4,0];sk.wire(STL,[[1.1,.1,0],[-3.4,.05,.75],[-4.2,.05,0],[-3.4,.05,-.75],[1.1,.35,0]],.075);sk.lathe(STL,[[.62,.5],[.66,.5],[.66,-.1,.1],[.1,-.2],[.1,-.14],[.6,-.04,.08]],1.7,.14,0,{seg:32});sk.box(['plastic',{color:'#2b2f33'}],.4,.16,.24,1.7,.22,0,{r:.03});
  const so=part('solvent',...REST.solvent.slice(0,3),REST.solvent.slice(3));so.group.userData.eye=[0,5,1.5];so.box(['paint',{color:'#e9b41c',rough:.3}],6.6,8.6,3.8,0,4.35,0,{r:.4});so.print(P.solvent(),6,7.7,0,4.3,1.912);so.cyl(STL,.75,.4,1.9,8.85,0);so.cyl(RED,.62,.7,1.9,9.3,0,{bevel:.08});so.wire(STL,[[-2.6,8.6,0],[-2.4,9.7,0],[-.4,9.7,0],[-.2,8.6,0]],.11);
  const bx=part('carton',...REST.carton.slice(0,3),REST.carton.slice(3)),card=['paper',{color:'#b98a56',rough:.9}];bx.group.userData.eye=[0,8,6];for(const [w,d,x,z] of [[14,.25,0,5.4],[14,.25,0,-5.4],[.25,10.6,7,0],[.25,10.6,-7,0]])bx.box(card,w,9.6,d,x,4.9,z,{r:.03});bx.box(card,14,.25,10.8,0,.2,0,{r:.03});for(const s of [-1,1]){bx.box(card,14,.16,5,0,10.6,s*7.3,{r:.03,rot:[s*.62,0,0]});bx.box(card,5,.16,10.4,s*9,10.7,0,{r:.03,rot:[0,0,s*.5]})}const rn=Rig.rng(8);bx.many(['paper',{color:'#e6dcc6',side:T.DoubleSide}],once('shred',()=>new T.PlaneGeometry(2.6,.28,6,1)),Array.from({length:110},()=>[(rn()-.5)*12,7.4+rn()*3.2,(rn()-.5)*9,rn()*6,rn()*6,rn()*6]));
  const ex=part('extinguisher',...REST.extinguisher.slice(0,3),REST.extinguisher.slice(3));ex.group.userData.eye=[0,10,2];ex.lathe(['paint',{color:'#cf1f1b',rough:.26,coat:[.6,.16]}],[[0,16.4],[1,16.3,.3],[2.55,14.4,1.5],[2.55,.3,.3],[2.3,0,.1],[0,.2]],0,0,0,{seg:52,steps:8});ex.add(new T.CylinderGeometry(2.565,2.565,5.6,40,1,true,-1,2),P.abc(),0,7.6,0).castShadow=false;ex.cyl(BRS,.8,1.2,0,16.9,0,{bevel:.1});ex.box(BLK,1.1,1.4,1.6,0,17.9,0,{r:.2});ex.box(BLK,.7,.3,4.6,0,18.5,1.6,{r:.12,rot:[.1,0,0]});ex.box(BLK,.7,.26,4.4,0,19.6,1.4,{r:.12,rot:[-.22,0,0]});ex.ring('chrome',.5,.07,.75,18.9,.4,{axis:'x'});ex.cyl('chrome',.62,.3,-.62,17.9,.2,{axis:'x'});ex.tube(BLK,[[.5,17.6,-.6],[2.6,17.4,-.8,1.2],[3.1,14,-.2,1.2],[2.95,8,.2]],.36,{bend:1.2,seg:14});ex.cyl(BLK,.5,2.4,2.95,7.2,.2,{r2:.36});ex.box(['cloth',{color:'#15181a'}],6.2,.5,.2,.2,9.9,-.2,{r:.05});
  return refs});

 /* ---------- cylinders and hoses from the service cart ---------- */
 const U=m.userData.refs,ox=U.ox=G.nitrogen({gas:'oxygen',stand:false}),n2=U.n2=G.nitrogen(),yaw=-.62;ox.position.set(OX[0]/12,OX[1]/12,OX[2]/12);ox.rotation.y=yaw;n2.position.set(-31/12,0,1/12);m.add(ox,n2);
 const oq=ox.userData.ports.out.clone().applyAxisAngle(V(0,1,0),yaw).add(ox.position),oa=U.oxArrest;oa.position.copy(oq).multiplyScalar(12);oa.rotation.set(0,yaw,PI/2,'YXZ');oa.updateMatrix();
 const oxWay=V(1,0,0).applyAxisAngle(V(0,1,0),yaw),oxPort=oq.clone().addScaledVector(oxWay,3.3/12),acPort=U.acOutAt.clone().multiplyScalar(1/12);
 // Both hoses run down, over the floor and up past the end of the table, so nothing hangs across the gauges.
 const way=l=>l.map(p=>V(...p).multiplyScalar(1/12)),AC_WAY=[[27.7,10,3.4],[27.2,4.6,7.4],[26,.5,9.5],[24.4,3,9],[23.6,16,8],[23.4,29,7.4],[21.9,35.6,7]],OX_WAY=[[52,16,10.5],[51.6,4,13],[47,.5,15.4],[38,.5,13.6],[29,.5,13],[25.4,3,11.2],[24.6,16,9.8],[24.4,29,9],[22.4,35.9,8.6]];
 const line=(a,b,c)=>{const l=G.line(a,b,c);m.add(l);return l};U.acHose=line(acPort,acPort.clone().add(V(-1,-.5,.2)),{color:'#b3241f',name:'acHose',bore:'3/8',wa:[0,-1,0],via:way(AC_WAY)});U.oxHose=line(oxPort,oxPort.clone().add(V(-1,-.5,.2)),{color:'#1d7d43',name:'oxHose',bore:'3/8',wa:oxWay.toArray(),via:way(OX_WAY)});U.purge=line(n2.userData.ports.out.clone().add(n2.position),U.inlet.clone().multiplyScalar(1/12),{color:'#d8a21c',name:'purgeHose',wa:[1,0,0],wb:[-1,0,0],pull:.45,sag:.12});
 U.smoke=Rig.puff({at:[13.6/12,46/12,-12.4/12],color:'#c9ced2',n:34,rise:1.7,wide:.16,size:.13,alpha:0,life:3.4});U.haze=Rig.puff({at:[JX/12,(JY+2)/12,.05],color:'#cfe45a',n:46,rise:1.1,wide:.5,size:.24,alpha:0,life:3});U.fume=Rig.puff({at:[JX/12,(JY+1)/12,0],color:'#dfe7ea',n:20,rise:1.2,wide:.12,size:.08,alpha:0,life:2.2});m.add(U.smoke,U.haze,U.fume);

 const {named,pose,tween,aim}=H.mover(m,REST);
 /* Some controls are small from across the room, so a tap near one counts. The touch shapes are never drawn. */
 const unseen=new T.MeshBasicMaterial({visible:false}),touch=(name,r,y=0,z=0)=>{const b=new T.Mesh(new T.SphereGeometry(r,12,8),unseen);b.position.set(0,y,z);b.userData.loose=true;b.castShadow=b.receiveShadow=false;named[name].add(b)};
 touch('lineGauge',3.4);touch('torchValves',2.1);touch('acKey',2.2,1);touch('acScrew',1.7,0,.7);touch('outCap',1.6);
 /** The hoses follow the torch. */
 const hoses=()=>{const t=named.torch;t.updateWorldMatrix(true,true);const q=new T.Quaternion;for(const n of ['ac','ox']){const e=U[n+'End'];U[n+'Hose'].reach(n==='ac'?acPort:oxPort,e.getWorldPosition(V()),{wb:V(0,-1,0).applyQuaternion(e.getWorldQuaternion(q)).toArray()})}};
 const move=(n,p,c)=>{const f=tween(n,p,c);return n==='torch'?t=>{f(t);hoses()}:f},put=(n,p)=>{const g=pose(n,p);if(n==='torch')hoses();return g};

 /* the chain: hanging from its hook, or across the front of both cylinders */
 const [cx,cy,cz]=CART,A=V(cx-10.7,cy+15,cz+.1),over=new T.CatmullRomCurve3([A,V(cx-9.6,cy+14.6,cz+2.4),V(AC[0],cy+14.3,cz+3.4),V(cx,cy+13.9,cz+2.5),V(OX[0],cy+14.3,cz+3.85),V(cx+9.9,cy+14.6,cz+2.4),V(cx+10.7,cy+15,cz+.1)]).getSpacedPoints(51),hang=over.map((_,i)=>{const d=i*.52,y=A.y-.5-d,f=.3;return y>f?V(A.x-.25,y,A.z+.3+Math.sin(d*.4)*.05):V(A.x-.25-Math.min(3,(f-y)*.35),f,A.z+.3+(f-y)*.5)}),lk=new T.Object3D,q1=V(),q2=V();
 const chain=t=>{for(let i=0;i<52;i++){const w=clamp(t*1.5-i/51*.5,0,1),at=j=>q2.lerpVectors(hang[j],over[j],w);lk.position.copy(at(i));q1.copy(at(Math.min(51,i+1)));const back=at(Math.max(0,i-1)).clone();lk.up.set(0,.1,1);lk.quaternion.setFromUnitVectors(V(0,1,0),q1.sub(back).normalize());lk.rotateY(i%2?PI/2:0);lk.updateMatrix();U.links.setMatrixAt(i,lk.matrix)}U.links.instanceMatrix.needsUpdate=true};

 const now={fuel:0,ox:0,green:0,valves:{ac:0,ox:0},psi:{ac:0,ox:0},heat:70,fill:0,scale:0,open:false,purge:0,line:0,capped:false,chain:1,cloth:1,minutes:0,ember:0,char:0,haze:0};
 const set=(v={})=>{Object.assign(now,v,{valves:{...now.valves,...v.valves},psi:{...now.psi,...v.psi}});
  if('fuel'in v||'ox'in v||'green'in v){U.flame.userData.set({fuel:now.fuel,ox:now.ox,green:now.green});U.acKnob.rotation.x=-now.fuel*PI*1.4;U.oxKnob.rotation.x=now.ox*PI*1.4}
  U.acKey.rotation.y=now.valves.ac*PI*1.5;U.acTank.userData.to(now.valves.ac>.02?235:0);U.acOut.userData.to(now.valves.ac>.02?now.psi.ac:0);U.acScrew.rotation.z=-now.psi.ac/15*PI*3;U.acScrew.position.z=2.15-Math.min(.34,now.psi.ac/15*.2);ox.userData.set({valve:now.valves.ox,out:now.valves.ox>.02?now.psi.ox:0,screw:now.psi.ox/60});
  for(const g of U.hot)g.to(now.heat);U.inHot.visible=now.open&&now.heat>800;
  const op=now.open;for(const x of U.whole)x.visible=!op;for(const x of U.cut)x.visible=op;for(const g of U.hot)if(now.heat<=800)g.visible=false;for(const c of U.collar){c.scale.set(1,Math.max(.01,now.fill),1);if(now.fill<.03)c.visible=false}for(const s of U.gap){s.scale.y=Math.max(.001,.6*now.fill);s.visible=now.fill>.02}
  U.scale.visible=op&&now.scale>.01;U.scale.material.opacity=clamp(now.scale,0,1);U.stream.visible=op&&now.purge>.02;U.line.userData.to(now.line);U.cap.visible=!!now.capped;U.capPlug.visible=now.capped!=='brass';for(const q of U.capBrass)q.visible=now.capped==='brass';
  if('chain'in v||!set.once)chain(now.chain);U.cloth.scale.y=mix(.05,1,now.cloth);U.minute.rotation.z=-now.minutes/60*PI*2;U.hour.rotation.z=-(10+now.minutes/60)/12*PI*2;if(U.stream.visible)drops(0);
  U.char.material.opacity=clamp(now.char,0,1);U.char.visible=now.char>.02;U.ember.material.uniforms.a.value=step(.35,1,now.ember);U.smoke.set({on:now.ember>.02,alpha:.5*step(0,.4,now.ember)});U.haze.set({on:now.haze>.02,alpha:.42*now.haze});set.once=1;return now};
 /* nitrogen going by, drawn as small bright drops */
 const d=new T.Object3D,rn=Rig.rng(4),S=Array.from({length:26},()=>[rn(),rn()*PI*2,.05+rn()*.13,.7+rn()*.6]);let run=0;
 const drops=dt=>{run+=dt*now.purge;S.forEach(([a,f,r,s],i)=>{const u=(a+run*.55*s)%1;d.position.set(Math.sin(f)*r,mix(-3.6,3.6,u),Math.cos(f)*r);const e=Math.sin(u*PI);d.scale.set(.013*e,.075*e,.013*e);d.updateMatrix();U.stream.setMatrixAt(i,d.matrix)});U.stream.instanceMatrix.needsUpdate=true},tick=dt=>{if(U.stream.visible)drops(dt)};
 Object.assign(m.userData,{refs:U,named,pose:put,tween:move,aim,set,now,REST,JOINT:[JX,JY,0],TOP,hoses,show:(l,on)=>{for(const n of [].concat(l))named[n].visible=on},
  /** Where the torch goes to heat the joint: its tip `gap` inches off the tube, `up` inches from the lip. */
  heatAt:(up=0,gap=.7,yaw=.5)=>{const d=[-Math.cos(yaw),.1,-Math.sin(yaw)];return aim([JX-d[0]*(R+gap),JY+up-d[1]*(R+gap),-d[2]*(R+gap)],d,[.2,-1,.35])},
  /** Where the filler rod goes: its tip on the lip, from the left. */
  feedAt:(back=0)=>aim([JX-R-.03-back,JY+.05+back*.35,.12+back*.2],[1,-.3,-.25],[0,0,1]),tick,attach(rig){rig.tick(tick)}});
 put('torch');for(const n in REST)pose(n);hoses();set({});return m};

Object.assign(Rig.PARTS=Rig.PARTS||{},{
 brazeTable:['Steel table','Will not burn. Never braze on a wooden bench.'],woodWall:['Wood wall','It burns, and you cannot move it. Shield it.'],heatCloth:['Fire cloth','Shields what you cannot move away.'],clock:['Clock','The fire watch starts when the last flame goes out.'],hood:['Fume arm','Pulls smoke and gas away from your face.'],
 line:['Refrigerant line','The pipe you are about to braze.'],lineGauge:['Line gauge','Shows what is still in the pipe.'],outCap:['End cap','It closes the far end. Take it off before you flow nitrogen, so the gas has a way out.'],lineStand:['Pipe stand','Holds the pipe still while it cools.'],joint:['Brazed joint','One tube inside the other. Filler metal is drawn into the thin gap between them.'],
 torch:['Torch','Mixes fuel gas and oxygen, and burns them at the tip.'],torchValves:['Torch valves','Red is fuel, green is oxygen.'],rod:['Filler rod','Melts between 1,190 and 1,480 degrees, long before copper does.'],
 cart:['Cylinder cart','Keeps both cylinders upright.'],chain:['Safety chain','Holds the cylinders so they cannot fall and break a valve.'],acBody:['Acetylene cylinder','Fuel gas. Keep it upright, and never use it above 15 psig.'],acKey:['Acetylene cylinder valve','Open it a turn and a half at most, and leave the wrench on it.'],acReg:['Acetylene regulator','Red zone starts at 15 psig.'],acScrew:['Acetylene regulator screw','Sets the hose pressure. Back it out when you are done.'],acArrest:['Fuel flashback arrestor','Stops a flame that runs back up the hose.'],oxArrest:['Oxygen flashback arrestor','Stops a flame that runs back up the hose.'],acHose:['Fuel hose','Red. Its fittings have left-hand threads.'],oxHose:['Oxygen hose','Green. Its fittings have right-hand threads.'],purgeHose:['Nitrogen hose','Feeds a slow flow through the pipe while you braze.'],
 goggles:['Goggles','Shade 3 or darker for torch brazing.'],gloves:['Leather gloves','The pipe stays hot long after it stops glowing.'],striker:['Striker','A flint lighter made for torches.'],solvent:['Can of solvent','Its vapor can travel to a flame and catch.'],carton:['Box of packing paper','It burns.'],extinguisher:['Fire extinguisher','Within reach before you light anything.']
});
})();
