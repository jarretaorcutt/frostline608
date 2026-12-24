/* Rig gear: equipment for the mildly flammable A2L refrigerants, in inches unless it says feet.
   Rig.Gear.gasCylinder({a2l:true,gas:'R-454B'})   a disposable refrigerant cylinder. a2l:false gives the R-410A kind: right-hand threads and a disc that bursts once.
                                                Parts take a prefix, a2l or a1: a2lCylinder, a2lLabel, a2lBand, a2lValve, a2lPort, a2lRelief.  a1Disc in place of the relief valve.
                                                userData.set({tilt,full,lift}) leans it over (degrees), fills it (0 to 1) and opens the relief valve (0 to 1).
   Rig.Gear.hoseNut({left:true})                the nut that goes on the port. userData.set(0..1) threads it on, turning the right way for its hand.
   Rig.Gear.casedCoil()                         a coil in its case, with the leak sensor low on the coil and its board beside it. Needs gear/outdoor and gear/indoor.
                                                Parts: coilCase, coilCover, a2lSensor, a2lBoard, a2lTest, a2lPlug, redSuction, redLiquid, and the coil parts of the air handler.
                                                userData.set({state:'ok'|'leak'|'fault',press:0..1,plug:0..1})
   Rig.Gear.a2lPlate()                          a piece of cabinet with the data plate, the fire warning and a red marked service port.
   Prints: Rig.prints.a2lPlate, fireWarn, gasLabel. Drawn for teaching. The wording of the warnings follows 40 CFR 82 subpart G, Appendix W. */
(function(){
'use strict';
const T=THREE,Rig=window.Rig,PI=Math.PI,{form,V}=Rig,G=Rig.Gear||(Rig.Gear={}),P=Rig.prints||(Rig.prints={}),H=G.bits||(G.bits={});
const BR=['brass',{grain:[7,.005,.1,.08],rough:.27}];   // machined brass, smooth enough to look at from an inch away
const AIM=.35,RED='#d3122b',GRAY='#a9b1a8';   // PMS 185 for the marks, and the one light gray green all cylinders share
const font=(g,px,w=600)=>{g.font=`${w} ${px}px Inter,Arial,sans-serif`};

/* ---------- symbols and labels ---------- */
/** The flame used on every one of these signs. x, y is the middle of a square s wide. */
function flame(g,x,y,s,ink,paper){
 const p=(...c)=>c.map((v,i)=>(i%2?y:x)+(v-.5)*s);g.fillStyle=ink;g.beginPath();g.moveTo(...p(.5,.88));for(const c of [[.2,.88,.09,.7,.15,.52],[.18,.42,.25,.38,.23,.25],[.33,.31,.37,.4,.35,.49],[.45,.38,.46,.18,.39,0],[.6,.09,.69,.28,.63,.45],[.69,.42,.72,.35,.71,.26],[.82,.37,.91,.52,.87,.67],[.83,.82,.7,.88,.5,.88]])g.bezierCurveTo(...p(...c));g.fill();
 g.fillStyle=paper;g.beginPath();g.moveTo(...p(.51,.83));for(const c of [[.38,.83,.33,.74,.37,.64],[.4,.57,.47,.54,.47,.43],[.57,.51,.68,.61,.65,.72],[.63,.79,.58,.83,.51,.83]])g.bezierCurveTo(...p(...c));g.fill();g.fillStyle=ink;g.fillRect(x-.38*s,y+.44*s,.76*s,.08*s)}
const diamond=(g,x,y,r,fill,edge,w)=>{g.beginPath();g.moveTo(x,y-r);g.lineTo(x+r,y);g.lineTo(x,y+r);g.lineTo(x-r,y);g.closePath();g.fillStyle=fill;g.fill();if(edge){g.strokeStyle=edge;g.lineWidth=w;g.lineJoin='miter';g.stroke()}};
/** On equipment: a flame in a red diamond, with the safety class under it. */
const mark=(g,x,y,r)=>{diamond(g,x,y,r,'#fff',RED,r*.13);flame(g,x,y-r*.06,r*.92,'#111','#fff');g.fillStyle='#111';g.textAlign='center';font(g,r*.5,900);g.fillText('A2L',x,y+r*1.46);g.textAlign='left'};
/** On a package that travels: the shipping diamond. */
const placard=(g,x,y,r,ok)=>{const c=ok?'#1d8a4c':'#cf1f2b';diamond(g,x,y,r,c,'#fff',r*.05);diamond(g,x,y,r*.88,c,'#fff',r*.03);g.textAlign='center';g.fillStyle='#fff';if(ok){g.fillRect(x-r*.13,y-r*.6,r*.26,r*.42);g.fillRect(x-r*.05,y-r*.7,r*.1,r*.12)}else flame(g,x,y-r*.36,r*.62,'#fff',c);
 font(g,r*(ok?.17:.2),900);g.fillStyle='#fff';g.fillText(ok?'NON-FLAMMABLE':'FLAMMABLE',x,y+r*.15);g.fillText('GAS',x,y+r*.36);font(g,r*.3,900);g.fillText('2',x,y+r*.72);g.textAlign='left'};
P.gasLabel=(o={})=>Rig.print(1500,860,(g,w,h)=>{
 const f=o.a2l,c=f?RED:'#c86a86';g.fillStyle='#f7f8f5';g.fillRect(0,0,w,h);g.fillStyle=c;g.fillRect(0,0,w,46);g.fillRect(0,h-46,w,46);g.fillStyle='#14181b';font(g,210,900);g.fillText(o.gas,60,258);font(g,58,800);g.fillText('REFRIGERANT',68,340);
 g.fillStyle=c;g.fillRect(68,372,f?300:240,92);g.fillStyle='#fff';font(g,74,900);g.fillText(f?'A2L':'A1',92,444);g.fillStyle='#14181b';font(g,40,800);g.fillText(f?'MILDLY FLAMMABLE':'NO FLAME SPREAD',f?392:332,432);
 font(g,34,600);(f?['DANGER. Flammable gas under pressure.','Keep away from heat, sparks and open flame.','LEFT-HAND THREADS. Use new equipment only.','UN 3161  LIQUEFIED GAS, FLAMMABLE, N.O.S.','(difluoromethane, 2,3,3,3-tetrafluoropropene)']:['WARNING. Gas under pressure.','May explode if heated.','RIGHT-HAND THREADS.','UN 3163  LIQUEFIED GAS, N.O.S.','(pentafluoroethane, difluoromethane)']).forEach((t,i)=>g.fillText(t,68,530+i*48));
 font(g,46,900);g.textAlign='right';g.fillText(`NET WT ${o.lb} LB`,w-60,h-78);g.textAlign='left';placard(g,w-290,300,220,!f)},{roughness:.5});
P.a2lPlate=(o={})=>Rig.print(1200,900,(g,w,h)=>{
 g.fillStyle='#d9dde0';g.fillRect(0,0,w,h);g.strokeStyle='#23292e';g.lineWidth=6;g.strokeRect(16,16,w-32,h-32);g.fillStyle='#161b1f';font(g,50,800);g.fillText(o.title||'AIR HANDLER WITH COIL',48,92);
 const rows=[['MODEL','FL608-A36'],['SERIAL','608 0002'],['REFRIGERANT',o.gas||'R-454B'],['SAFETY CLASS','A2L'],['TOTAL CHARGE',o.charge||'8 LB 0 OZ'],['MIN ROOM AREA',o.area||'120 SQ FT'],['DESIGN PRESSURE','LOW 250   HIGH 500 PSIG'],['VOLTS  208/230','PH 1   HZ 60'],['MIN CIRCUIT AMPS','6.4'],['MAX FUSE OR BREAKER','15 AMP']];
 rows.forEach(([a,b],i)=>{const y=164+i*68,big=i===2||i===3;g.fillStyle=big?'#fff':'transparent';if(big)g.fillRect(40,y-44,800,64);g.fillStyle='#4a5359';font(g,30,600);g.fillText(a,52,y);g.fillStyle='#0d1114';font(g,big?46:36,big?900:700);g.fillText(b,430,y+(big?4:0));g.fillStyle='#8f989e';g.fillRect(48,y+21,i<6?790:w-96,2)});mark(g,1010,300,138)},{roughness:.36,metalness:.35});
/** The same plate with only the lines a tech looks for first, large enough to read from across a bench. */
P.a2lPlateBig=(o={})=>Rig.print(1200,900,(g,w,h)=>{
 g.fillStyle='#d9dde0';g.fillRect(0,0,w,h);g.strokeStyle='#23292e';g.lineWidth=6;g.strokeRect(16,16,w-32,h-32);g.fillStyle='#161b1f';font(g,58,800);g.fillText(o.title||'AIR HANDLER WITH COIL',48,100);
 g.fillStyle='#fff';g.fillRect(40,136,w-80,300);g.fillStyle='#4a5359';font(g,62,800);g.fillText('REFRIGERANT',68,214);g.fillStyle='#0d1114';font(g,206,900);g.fillText(o.gas||'R-454B',62,398);mark(g,1016,256,122);
 [['TOTAL CHARGE',o.charge||'8 LB 0 OZ'],['MIN ROOM AREA',o.area||'120 SQ FT'],['MAX FUSE OR BREAKER','15 AMP']].forEach(([a,b],i)=>{const y=540+i*124;g.fillStyle='#4a5359';font(g,46,700);g.fillText(a,56,y);g.fillStyle='#0d1114';font(g,76,800);g.textAlign='right';g.fillText(b,w-60,y+6);g.textAlign='left';g.fillStyle='#8f989e';g.fillRect(48,y+36,w-96,3)})},{roughness:.36,metalness:.35});
P.fireWarn=()=>Rig.print(1200,430,(g,w,h)=>{g.fillStyle='#fff';g.fillRect(0,0,w,h);g.fillStyle='#f5811f';g.fillRect(0,0,w,104);g.fillStyle='#111';font(g,72,900);g.fillText('⚠ WARNING',40,78);font(g,46,900);g.fillText('RISK OF FIRE',560,72);g.fillStyle='#111';font(g,43,700);['Flammable Refrigerant Used.','To Be Repaired Only By','Trained Service Personnel.','Do Not Puncture Refrigerant Tubing.'].forEach((t,i)=>g.fillText(t,40,172+i*64));mark(g,1056,214,92)},{roughness:.5});

/* ---------- threads ---------- */
/** A 1/4 inch male flare port along +z: 7/16 inch across, 20 threads to the inch. Left-hand threads climb the other way, and you can see it. */
H.flare=(k,left,x=0,y=0,z=0)=>{const s=k.at(x,y,z,[PI/2,0,0]);s.cyl(BR,.33,.2,0,-.1,0,{seg:6,bevel:.03});s.lathe(BR,[[.1,.36],[.11,.46,.01],[.175,.4,.01],[.2,.36],[.196,0],[0,0]],0,0,0,{seg:32});s.cyl(['plastic',{color:'#0b0d0e'}],.1,.02,0,.445,0,{seg:20});
 const t=s.add(form.helix(.198,.05,6.4,.021,{steps:30}),BR,0,.02,0);if(!left)t.scale.z=-1;return s};
/** The matching nut, along +z, with a length of hose behind it if you ask for one. `v` runs from 0, just touching, to 1, tight. */
G.hoseNut=(o={})=>{const left=o.left!==false,g=Rig.gear((k,part)=>{const n=part(o.name||'hoseNut');n.group.userData.keep=true;const s=n.at(0,0,0,[PI/2,0,0]);
  s.lathe(BR,[[.215,0],[.215,.62,.02],[.36,.62,.05],[.4,.5],[.4,.04,.04],[.215,0]],0,0,0,{seg:6,steps:2});s.cyl(BR,.31,.5,0,.86,0,{seg:28});for(let i=0;i<22;i++){const a=i/22*PI*2;s.box(BR,.03,.42,.05,Math.sin(a)*.315,.86,Math.cos(a)*.315,{r:.008,s:1,rot:[0,a,0]})}
  s.cyl(['rubber',{color:o.color||'#e07b1f',rough:.45}],.2,.5,0,1.32,0,{seg:20});if(left)s.cyl(['gloss',{color:RED}],.404,.07,0,.27,0,{seg:6,bevel:.01});let tail=null;if(o.tail){const h=k.at(0,0,0);h.group.userData.keep=true;h.tube(['rubber',{color:o.color||'#e07b1f',rough:.45}],o.tail,.2,{bend:1.8});tail=h.group}return{nut:n.group,tail}}),{nut,tail}=g.userData.refs;
 g.userData.set=v=>{nut.position.z=(1-v)*.46-.02;if(tail)tail.position.z=nut.position.z;nut.rotation.z=(left?1:-1)*v*PI*2*3};g.userData.set(0);return g};

/* ---------- cylinder ---------- */
/* Liquid inside a clear cylinder. It stays level however the cylinder leans: anything above the line is thrown away, and the far wall you then see is painted as the surface. */
const LIQ=`varying vec3 w,n;uniform float line;uniform vec3 c;void main(){if(w.y>line)discard;float f=pow(1.-abs(dot(normalize(n),normalize(cameraPosition-w))),1.6);vec3 k=gl_FrontFacing?c*(.5+.85*f)+vec3(.12)*smoothstep(.05,0.,line-w.y):mix(c,vec3(1.),.42)*(.9+.12*sin(w.x*22.+w.z*17.));gl_FragColor=vec4(k,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`;
G.gasCylinder=(o={})=>{
 const f=o.a2l!==false,id=o.name||(f?'a2l':'a1'),R=4.7,gas=o.gas||(f?'R-454B':'R-410A'),shell=[[0,13.4],[1.1,13.3,.4],[3.5,12.75,1.6],[R,11,1.6],[R,1.5,1.5],[3.7,.42,.6],[0,.5]],skin=['paint',{color:GRAY,rough:.36}],refs={};
 const g=Rig.gear((k,part)=>{
  const c=part(id+'Cylinder');refs.body=c.group;c.lathe(skin,shell,0,0,0,{seg:64,steps:9});c.lathe(skin,[[R-.02,6.6,.04],[R+.075,6.56,.05],[R+.075,6.42,.05],[R-.02,6.38]],0,0,0,{from:1.25,arc:PI*2-2.5,seg:72,steps:3});c.sleeve(skin,3.9,.55,.12,0,.3,0,{seg:48});
  // Carrying handle: two rolled steel bands spot welded to the shoulder, open front and back.
  for(const s of [-1,1]){const a0=s*PI/2-.94,band=(y0,y1,from,arc)=>{const pr=[[3.95,y1,.03],[3.95,y0,.03],[3.83,y0,.03],[3.83,y1,.03]];c.lathe(skin,[...pr,pr[0]],0,0,0,{from,arc,seg:80});for(const a of [from,from+arc])c.add(form.section(pr,a),[skin[0],{...skin[1],side:T.DoubleSide}])};
   band(11.95,13.5,a0,1.88);band(13.4,15.9,a0,.4);band(13.4,15.9,a0+1.48,.4);const L=[];for(let i=0;i<=26;i++){const a=a0+1.88*i/26;L.push([Math.sin(a)*3.89,15.95,Math.cos(a)*3.89])}c.tube(skin,L,.2,{bend:.1,seg:12});for(let i=0;i<4;i++){const a=a0+.3+i*.43;c.cyl(skin,.16,.03,Math.sin(a)*3.96,12.4,Math.cos(a)*3.96,{rot:[PI/2,0,-a],seg:14})}}
  // Paint band on the shoulder, laid along the shell's own curve
  if(f){const L=form.trace(shell,{steps:9}).filter(p=>p.y>10.4&&p.y<12.35&&p.x>3.4).map(p=>[p.x+p.nx*.014,p.y+p.ny*.014]);c.part(id+'Band').lathe(['gloss',{color:RED,rough:.34}],L,0,0,0,{seg:72})}
  c.part(id+'Label').lathe(P.gasLabel({a2l:f,gas,lb:o.lb||(f?20:25)}),[[R+.02,10],[R+.02,3.4]],0,0,0,{from:-1.22,arc:2.44,seg:56});
  // Valve: brass body, black hand wheel, one port that points out through the front of the handle
  const v=c.part(id+'Valve',0,13.2,0,[0,AIM,0]);v.lathe(BR,[[0,2.05],[.3,2.05,.05],[.3,1.75],[.47,1.7,.05],[.47,.62,.05],[.62,.5,.03],[.62,.1],[.78,0],[0,0]],0,0,0,{seg:36});v.cyl(BR,.62,.34,0,.3,0,{seg:6,bevel:.04});v.cyl(BR,.26,.7,0,1.18,.5,{axis:'z'});
  const kn=[];for(let i=0;i<8;i++){const a=i/8*PI*2;kn.push([Math.cos(a)*.98,Math.sin(a)*.98,.16],[Math.cos(a+PI/8)*.84,Math.sin(a+PI/8)*.84,.12])}v.plate(['plastic',{color:'#17191b',rough:.5}],kn,.42,0,2.3,0,{rot:[PI/2,0,0],bevel:.1,segs:3});v.cyl('steel',.14,.12,0,2.52,0,{seg:6,bevel:.02});
  const p=c.part(id+'Port',Math.sin(AIM)*.86,14.38,Math.cos(AIM)*.86,[0,AIM,0]);H.flare(p,f);refs.port=p.group;
  const cap=c.at(1.9,13.25,.2,[.1,0,-.5]);cap.cyl(['plastic',{color:'#1b1e20'}],.3,.5,0,.25,0,{seg:24});c.wire(['plastic',{color:'#1b1e20'}],[[1.98,13.5,.2],[1.75,14.1,.25],[1.1,14.42,.2],[.45,14.3,.1]],.035);
  // What lets pressure out. A2L: a spring valve that closes again. A1: a thin metal disc that opens once.
  if(f){const r=c.part(id+'Relief',-2.05,12.98,.7,[.1,0,.16]);r.cyl(BR,.52,.42,0,.16,0,{seg:6,bevel:.04});r.cyl(BR,.4,.5,0,.6,0,{seg:28});for(let i=0;i<6;i++){const a=i/6*PI*2;r.cyl(['plastic',{color:'#0c0e0f'}],.07,.03,Math.sin(a)*.39,.66,Math.cos(a)*.39,{rot:[PI/2,0,-a],seg:12})}
    const s=r.at(0,.86,0);s.group.userData.keep=true;s.lathe(['chrome',{rough:.24}],[[0,.36],[.26,.34,.08],[.34,.2,.05],[.34,0],[0,0]],0,0,0,{seg:28});refs.lift=s.group;r.helix('steel',.2,.06,6,.026,0,.62,0)}
  else{const r=c.part(id+'Disc',-2.05,12.98,.7,[.1,0,.16]);r.cyl(BR,.56,.34,0,.12,0,{seg:6,bevel:.04});r.lathe(BR,[[.27,.46],[.44,.46,.04],[.46,.28],[.27,.28]],0,0,0,{seg:30});r.lathe('aluminum',[[0,.37],[.16,.35,.05],[.28,.31]],0,0,0,{seg:24})}
  return refs});
 // Liquid
 const inner=form.lathe([[0,13.1],[1,13,.4],[3.4,12.5,1.5],[R-.14,10.9,1.5],[R-.14,1.6,1.4],[3.6,.6,.6],[0,.66]].map(p=>p.map(v=>v/12)),{seg:56,steps:7,fresh:true}),u={line:{value:0},c:{value:new T.Color(o.liquid||'#7fc4d6')}},m=new T.Mesh(inner,new T.ShaderMaterial({side:T.DoubleSide,uniforms:u,vertexShader:'varying vec3 w,n;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;n=mat3(modelMatrix)*normal;gl_Position=projectionMatrix*viewMatrix*p;}',fragmentShader:LIQ}));
 m.userData={keep:true,flow:true,ghost:true,loose:true};m.raycast=()=>{};
 // Where the surface sits for any lean: sort a cloud of points in the tank by height and count up to how full it is.
 const rnd=Rig.rng(3),pts=[];while(pts.length<2400){const p=[(rnd()*2-1)*R,.6+rnd()*12.4,(rnd()*2-1)*R],r=Math.hypot(p[0],p[2]),lim=p[1]>10.9?Math.sqrt(Math.max(0,1-((p[1]-10.9)/2.3)**2))*(R-.2):R-.14;if(r<lim)pts.push(V(p[0]/12,p[1]/12,p[2]/12))}
 const lean=new T.Group(),out=new T.Group(),st={tilt:0,full:o.full??.8,lift:0},q=V(),d=out.userData;lean.add(g,m);out.add(lean);d.refs=refs;d.liquid=m;d.state=st;
 const level=()=>{out.updateMatrixWorld(true);const h=pts.map(p=>q.copy(p).applyMatrix4(lean.matrixWorld).y).sort((a,b)=>a-b);u.line.value=st.full<=0?-9:h[Math.min(h.length-1,Math.floor(st.full*h.length))]};
 d.set=v=>{Object.assign(st,v);const a=st.tilt*PI/180;lean.rotation.z=a;lean.position.y=(Math.abs(Math.sin(a))*R+Math.max(0,-Math.cos(a))*16.15)/12;if(refs.lift)refs.lift.position.y=.86+st.lift*.17;level()};d.set({});
 /** Put something on the port, facing out. It leans with the cylinder. */
 d.mount=(x,off=.03)=>{const e=.86/12+off;x.position.set(Math.sin(AIM)*e,14.38/12,Math.cos(AIM)*e);x.rotation.y=AIM;lean.add(x);return x};return out};

/* ---------- the plate and the red mark ---------- */
/** Red paint an inch each way from where the circuit gets opened. */
H.redMark=(p,path,r)=>p.tube(['gloss',{color:RED,rough:.36}],path,r+.022,{bend:.6});
G.a2lPlate=(o={})=>Rig.gear((k,part)=>{
 const cab=part('plateCabinet');cab.box(['paint',{color:'#8d979c'}],17,16,.8,0,8.4,0,{r:.18});cab.box(['paint',{color:'#8d979c'}],16.2,.5,1.4,0,.5,-.2,{r:.1});
 const pl=part('a2lPlate',-2.6,11,.43);pl.print((o.big?P.a2lPlateBig:P.a2lPlate)(o),10,7.5,0,0,0);for(const s of [-1,1])for(const q of [-1,1])pl.cyl('aluminum',.1,.07,s*4.75,q*3.5,.02,{axis:'z',seg:14});
 const w=part('fireWarn',-2.6,4.2,.43);w.print(P.fireWarn(),10,3.58,0,0,0);
 const s=part('redPort',5.6,6.6,0);s.tube('copper',[[0,-5.2,.1],[0,-5.2,1.6],[0,5.4,1.6],[0,5.4,.1]],.4375,{bend:1});for(const y of [-5.2,5.4])s.ring(['rubber',{color:'#101214'}],.56,.15,0,y,.46,{axis:'z'});   // out of the panel and back in
 {const c=s.at(0,-2.75,2.05);c.box(['plastic',{color:'#17191c',rough:.5}],1.9,1.25,.9,0,0,.35,{r:.16});c.box(['plastic',{color:'#d8a312',rough:.45}],1.5,.9,.7,0,0,-.35,{r:.12});c.print(Rig.print(320,180,(g,w,h)=>{g.fillStyle='#cfe0cf';g.fillRect(0,0,w,h);g.fillStyle='#10181a';g.textAlign='center';g.font='800 118px Inter,Arial,sans-serif';g.fillText('55°F',w/2,132)},{roughness:.4}),1.55,.87,0,0,.812)}   // clamp thermometer on the bare line
 H.redMark(s,[[0,-1.6,1.6],[0,2.2,1.6]],.4375);s.tube(['gloss',{color:RED,rough:.36}],[[0,.3,2],[0,.3,2.75]],.16);H.flare(s,false,0,.3,2.9);
 for(const y of [-4.1,4.2]){s.box('galv',1.7,.36,.1,0,y,1.1,{r:.04});s.add(new T.TorusGeometry(.5,.07,8,30,PI),'galv',0,y,1.6,[PI/2,0,0])}
 return{}});

/* ---------- the leak sensor and its board ---------- */
const BLK=['plastic',{color:'#1b1f22',rough:.5}],WHT=['plastic',{color:'#eef1f0',rough:.45}],HOLE=['plastic',{color:'#090b0c',rough:.7}],LOOM=['#d23b2f','#17191b','#e9ecec','#2f9a52'];
P.sensorTag=()=>Rig.print(420,250,(g,w,h)=>{g.fillStyle='#fff';g.fillRect(0,0,w,h);g.fillStyle=RED;g.fillRect(0,0,w,56);g.fillStyle='#fff';font(g,38,900);g.fillText('A2L SENSOR',22,42);g.fillStyle='#14181b';font(g,34,700);g.fillText('Do not paint,',22,112);g.fillText('cover or move.',22,154);font(g,28,600);g.fillText('R-454B  R-32',22,214)},{roughness:.5});
P.leakBoard=()=>Rig.print(1120,880,(g,w,h)=>{
 g.fillStyle='#12573a';g.fillRect(0,0,w,h);const r=Rig.rng(12);g.strokeStyle='#1d7a53';g.lineCap='round';g.lineJoin='round';
 for(let i=0;i<46;i++){g.lineWidth=i%5?5:12;let x=60+r()*(w-120),y=60+r()*(h-120);g.beginPath();g.moveTo(x,y);for(let j=0;j<4;j++){const d=40+r()*150;if(j%2)x+=r()<.5?d:-d;else y+=r()<.5?d:-d;x=Math.max(30,Math.min(w-30,x));y=Math.max(30,Math.min(h-30,y));g.lineTo(x,y)}g.stroke();g.fillStyle='#c9a24a';g.beginPath();g.arc(x,y,8,0,7);g.fill();g.fillStyle='#0c3524';g.beginPath();g.arc(x,y,3.4,0,7);g.fill()}
 g.fillStyle='#eef6ef';font(g,40,800);g.fillText('LEAK CONTROL',44,66);font(g,27,700);for(const [s,x,y] of [['K1 COMPRESSOR',70,322],['K2 BLOWER',356,322],['SENSOR',842,76],['TEST',860,592],['STATUS',640,322],['FUSE 3A',868,836]])g.fillText(s,x,y);font(g,34,800);'R C W Y G'.split(' ').forEach((s,i)=>g.fillText(s,112+i*124,690));g.strokeStyle='#eef6ef';g.lineWidth=3;g.strokeRect(60,96,250,196);g.strokeRect(340,96,250,196);g.strokeRect(820,96,240,170);g.strokeRect(12,12,w-24,h-24)},{roughness:.42});
/** A refrigerant sensor on its bracket: a vented pod with a four-wire plug. It faces +z, and it belongs low on the coil, where a leak collects. */
H.leakSensor=p=>{
 p.box('galv',3.3,2,.07,0,.1,-.42,{r:.05,s:1});p.box('galv',3.3,.07,.9,0,1.1,-.84,{r:.02,s:1});for(const x of [-1.45,1.45])p.add(form.screw(.13),'steel',x,.8,-.38,'z');
 p.box(BLK,2.6,1.5,.76,0,0,0,{r:.17,s:3});p.cyl(WHT,.55,.3,-.62,0,.44,{axis:'z',bevel:.09,seg:40});p.many(HOLE,form.box(.075,.62,.05,.02,1),[-.3,-.15,0,.15,.3].map(x=>[-.62+x,0,.585]));p.print(P.sensorTag(),1.12,.66,.6,.28,.386);
 p.box(WHT,.86,.42,.36,.6,-.42,.42,{r:.05});LOOM.forEach((c,i)=>p.wire(['rubber',{color:c,rough:.5}],[[.32+i*.19,-.42,.58],[.32+i*.19,-.5,.85],[.6+i*.12,-.95,.8],[1.2,-1.25+i*.05,.4]],.045,{steps:12}))};
/** Its control board, 5.6 by 4.4 inches, facing +z. Gives back what moves and lights: led, button, plug. */
/** A shape you can tap but not see, for a part smaller than a fingertip. */
H.touch=(k,w,h,d,x,y,z)=>{const m=k.add(new T.BoxGeometry(w,h,d),new T.MeshBasicMaterial({visible:false}),x,y,z);m.castShadow=m.receiveShadow=false;m.userData.keep=true;return m};
H.leakBoard=(p,sub)=>{
 const led=new T.MeshStandardMaterial({color:'#1f9c55',emissive:'#2bff86',emissiveIntensity:1.6,roughness:.3});
 p.box('galv',6.6,5.4,.08,0,0,-.42,{r:.05,s:1});for(const x of [-2.6,2.6])for(const y of [-2,2])p.cyl(WHT,.13,.36,x,y,-.2,{axis:'z',seg:12});p.box(['plastic',{color:'#0e4a31',rough:.5}],5.6,4.4,.07,0,0,0,{r:.06});p.print(P.leakBoard(),5.56,4.36,0,0,.04);
 for(const x of [-1.88,-.48]){p.box(['plastic',{color:'#1b5fb4',rough:.35}],1.08,.82,.74,x,1.23,.4,{r:.05});p.box(WHT,.7,.34,.02,x,1.3,.78,{r:.02,s:1})}
 p.box(['plastic',{color:'#1a7d44',rough:.4}],3.24,.46,.5,-1.15,-1.62,.28,{r:.04});for(let i=0;i<5;i++){p.cyl('steel',.13,.06,-2.39+i*.62,-1.56,.54,{axis:'z',seg:18});p.box(HOLE,.18,.035,.02,-2.39+i*.62,-1.56,.575,{r:.008,s:1,rot:[0,0,i*.7]});p.box(HOLE,.26,.14,.02,-2.39+i*.62,-1.78,.532,{r:.03,s:1})}
 p.box(BLK,.92,.3,.3,1.94,-1.62,.18,{r:.04});p.box(['plastic',{color:'#8b52cf',rough:.3}],.74,.44,.2,1.94,-1.5,.44,{r:.06});p.box(BLK,.8,.8,.1,-.2,-.42,.09,{r:.03});for(const s of [-1,1])for(let i=0;i<7;i++){p.box('steel',.045,.1,.03,-.2-.3+i*.1,-.42+s*.44,.06,{r:.01,s:1});p.box('steel',.1,.045,.03,-.2+s*.44,-.72+i*.1,.06,{r:.01,s:1})}
 for(const [x,y,r,h] of [[-1.7,-.5,.26,.62],[-2.35,-.4,.19,.45]]){p.cyl(['plastic',{color:'#23365e',rough:.35}],r,h,x,y,h/2+.04,{axis:'z',seg:26,bevel:.04});p.cyl('aluminum',r*.86,.02,x,y,h+.045,{axis:'z',seg:26})}
 const r=Rig.rng(4);p.many(['plastic',{color:'#c9b48c',rough:.5}],form.box(.16,.08,.06,.01,1),Array.from({length:22},()=>[.55+r()*.85,-1.2+r()*1.2,.07,0,0,r()<.5?0:PI/2]));
 p.cyl(BLK,.13,.05,.68,.5,.06,{axis:'z',seg:24});p.lathe(led,[[0,.2],[.05,.185,.05],[.09,.12,.02],[.09,0],[0,0]],.68,.5,.07,{seg:20,axis:'z'});
 const b=(sub||p.part)('a2lTest',1.94,-.34,.06);b.box(WHT,.66,.66,.18,0,0,.08,{r:.05});H.touch(b,1.5,1.5,.5,.05,-.05,.3);const cap=b.at(0,0,.26);cap.group.userData.keep=true;cap.cyl(['plastic',{color:'#e2472f',rough:.35}],.22,.2,0,0,0,{axis:'z',bevel:.04,seg:28});
 p.box(WHT,1.02,.5,.34,1.94,1.42,.2,{r:.04});const plug=(sub||p.part)('a2lPlug',1.94,1.42,.36);plug.group.userData.keep=true;plug.box(WHT,.86,.38,.42,0,0,.2,{r:.05});plug.box(WHT,.3,.12,.3,0,.24,.2,{r:.03});LOOM.forEach((c,i)=>plug.wire(['rubber',{color:c,rough:.5}],[[-.27+i*.18,0,.38],[-.27+i*.18,0,.62],[-.1+i*.16,.55,.9],[.3+i*.05,1.2,.66]],.045,{steps:12}));
 return{led,button:cap.group,plug:plug.group}};
/** Everything a board can show. state is ok, leak or fault. Colors and flash codes differ by maker. */
H.boardSet=(r,v)=>{if(v.state){const c={ok:['#1f9c55','#2bff86'],leak:['#c0140c','#ff1408'],fault:['#b3761c','#ffae22']}[v.state];r.led.color.set(c[0]);r.led.emissive.set(c[1])}if(v.press!==undefined)r.button.position.z=.26-.1*v.press;if(v.plug!==undefined){r.plug.position.z=.36+(1-v.plug)*.75;r.plug.position.y=1.42+(1-v.plug)*.5}if(v.glow!==undefined)r.led.emissiveIntensity=v.glow};

/* ---------- a cased coil, as it sits on top of a furnace ---------- */
/** Look a named part up inside a machine. */
const find=(g,n)=>{let r=null;g.traverse(o=>{if(!r&&o.userData.part===n)r=o});return r};
G.casedCoil=(o={})=>{
 const X=10.5,Z=11,lo=14.2,hi=35.4,mid=(lo+hi)/2,H0=hi-lo,skin=['paint',{color:'#8d979c'}],ah=G.indoor(o),out=Rig.gear((k,part)=>{
  const c=part('coilCase');for(const s of [-1,1]){c.box(skin,.14,H0,Z*2,s*X,mid,0,{r:.05});c.box('foil',.4,H0-.8,Z*2-1,s*(X-.3),mid,0,{r:.04,s:1})}c.box(skin,X*2,H0,.14,0,mid,-Z,{r:.05});c.box('foil',X*2-1,H0-.8,.4,0,mid,-Z+.3,{r:.04,s:1});
  for(const y of [lo+.2,hi-.2]){for(const s of [-1,1]){c.box('galv',1.1,.12,Z*2-.3,s*(X-.6),y,0,{r:.03,s:1});c.box('galv',X*2-.3,.12,1.1,0,y,s*(Z-.6),{r:.03,s:1})}}for(const s of [-1,1])c.box(skin,1.1,H0,.4,s*(X-.5),mid,Z-.2,{r:.08});for(const y of [lo+.5,hi-.5])c.box(skin,X*2,1,.4,0,y,Z-.2,{r:.08});
  const d=part('coilCover',0,mid,Z+.12);d.group.userData.out=[0,0,20];d.box(skin,X*2-.3,H0-.3,.22,0,0,0,{r:.1});d.box(skin,X*2-3,H0-3,.1,0,0,.14,{r:.05});for(const x of [-1,1])for(const q of [-1,1])d.add(form.screw(.17),'steel',x*(X-.8),q*(H0/2-.8),.12,'z');const pl=d.part('a2lPlate',-1.4,3.4,.2);pl.print(P.a2lPlate({title:'CASED COIL',...o}),10,7.5,0,0,0);const w=d.part('fireWarn',-1.4,-3.4,.2);w.print(P.fireWarn(),10,3.58,0,0,0);
  // Where the lines come through, with the red marks an inch each way from the joints
  for(const [y,z,r] of [[18.4,8.2,.1875],[26.4,5.4,.4375]]){c.sleeve(['rubber',{color:'#101214'}],r+.42,.5,.4,-X-.1,y,z,{axis:'x'});const m=part(r<.3?'redLiquid':'redSuction');m.tube(['gloss',{color:RED,rough:.36}],[[-X-.5,y,z],[-X-2.3,y,z]],r+.022);m.tube('copper',[[-X-2.2,y,z],[-X-5.5,y,z]],r);m.sleeve('copper',r+.05,.9,.05,-X-1.6,y,z,{axis:'x'})}
  // The two small tubes the valve needs, as in the air handler
  const vx=-5.4,vy=20.6,zf=Z-1.15;k.wire('copper',[[vx,vy+2.7,zf-.6],[vx-.2,vy+4.4,zf-.3],[vx+.6,28,zf+.3],[vx-1.2,31.4,zf+.1],[vx-.6,33.9,zf-.2],[-3.6,33.75,zf-.55]],.05,{seg:6,steps:36});k.wire('copper',[[vx+.35,vy+.2,zf-1.7],[vx+2,24,zf-1.4],[3,32,zf-1.5],[5.2,33.1,zf-.9]],.07,{seg:6,steps:26});
  // The top of the furnace it stands on
  const f=part('furnaceTop');f.box(skin,X*2,lo-1.2,Z*2,0,lo/2+.4,0,{r:.12});f.box(BLK,X*2-1.2,1,Z*2-1.2,0,.5,0,{r:.1});f.box(skin,X*2-1.4,lo-3,.14,0,lo/2+.5,Z+.05,{r:.06});f.many(HOLE,form.box(1.7,.16,.06,.04,1),Array.from({length:27},(_,i)=>[(i%9-4)*2.05,5+Math.floor(i/9)*.62,Z+.12]));
  const s=part('a2lSensor',5.3,17.7,9.9);H.leakSensor(s);
  const b=part('a2lBoard',X+3.7,mid+3.2,Z-2.2);b.box(skin,7.2,6.2,.1,0,0,-.62,{r:.06,s:1});for(const q of [-1,1]){b.box(skin,.1,6.2,2,q*3.55,0,.36,{r:.04,s:1});b.box(skin,7.2,.1,2,0,q*3.05,.36,{r:.04,s:1})}const refs=H.leakBoard(b,k.part&&((n,...a)=>b.part(n,...a)));
  k.wire(BLK,[[6.5,16.45,10.3],[8.6,16.6,10.2],[9.5,18.6,9.9],[9.7,22,9.8],[9.8,25,9.8],[10.8,27.2,10],[11,29.4,9.9],[11.7,30.65,9.75],[13.6,30.8,9.7],[16.3,30.72,9.72]],.15,{steps:70,seg:8});c.sleeve(['rubber',{color:'#101214'}],.42,.4,.26,X+.05,26.8,10,{axis:'x'});
  return refs}),root=out.children[0];
 for(const n of ['evaporator','drainPan','txv','orifice','distributor','suctionHeader','coilLiquidStub','bulb']){const q=find(ah,n);if(q)root.add(q)}
  out.userData.set=v=>H.boardSet(out.userData.refs,v);return out};

/* ---------- hand tools for opening a line ---------- */
/** A tubing cutter. Its origin is the middle of the pipe, and the pipe runs along x. */
G.a2lCutter=()=>Rig.gear((k,part)=>{const p=part('pipeCutter'),C=['enamel',{color:'#b3261d',rough:.35}];p.group.userData.keep=true;
 p.add(form.plate([[-1.5,-1.35,.2],[1,-1.35,.2],[1,-.78],[-.62,-.78,.1],[-.62,.92,.1],[1,.92],[1,1.5,.2],[-1.5,1.5,.2]],.86,{bevel:.09,segs:3}),C,0,0,0,[0,-PI/2,0]);
 for(const z of [-.12,.62]){p.cyl('steel',.3,.98,0,-.72,z,{axis:'x',bevel:.05,seg:28});p.cyl(HOLE,.1,1,0,-.72,z,{axis:'x',seg:14})}p.cyl(['chrome',{rough:.2}],.4,.07,0,.82,.24,{axis:'x',seg:36});p.box('steel',.6,.5,.6,0,1.12,.24,{r:.08});p.cyl('steel',.22,1.5,0,1.9,.24,{seg:20});p.lathe(['plastic',{color:'#1a1d20',rough:.45}],[[0,.5],[.62,.46,.1],[.74,.3,.06],[.74,-.3,.06],[.62,-.46,.1],[0,-.5]],0,2.95,.24,{seg:12,steps:2});return{}});
/** A brazing torch. Its origin is the tip of the flame, which points down and forward. userData.set({lit:0..1}) */
G.a2lTorch=()=>{const g=Rig.gear((k,part)=>{const p=part('torch');p.group.userData.keep=true;p.tube('copper',[[0,1.9,.55],[0,3.4,1],[0,5.4,2.6],[0,7.2,5]],.16,{bend:2});p.cyl(BR,.26,.7,0,1.98,.58,{rot:[-.29,0,0]});p.tube(BR,[[0,7.1,4.86],[0,11.6,10.9]],.42);for(const s of [-1,1]){p.cyl(BR,.2,1,s*.6,9,7.4,{axis:'x'});p.cyl(['plastic',{color:s<0?'#1f7a45':'#c5281f'}],.42,.36,s*1.2,9,7.4,{axis:'x',seg:12,bevel:.05});p.tube(['rubber',{color:s<0?'#1f7a45':'#c5281f',rough:.5}],[[s*.28,11.5,10.8],[s*.4,12.8,12.6],[s*.9,11.6,15]],.26,{bend:1.6})}return{}}),soft=(c,o)=>new T.MeshBasicMaterial({color:c,transparent:true,opacity:o,blending:T.AdditiveBlending,depthWrite:false}),fire=new T.Group();
 for(const [r,h,c,o] of [[.2,2,'#3f7dff',.5],[.08,.8,'#dff2ff',.95]]){const m=new T.Mesh(form.lathe([[0,-h*.94],[r*.7,-h*.4,r],[r,-h*.1,r*.4],[r*.6,0],[0,0]],{seg:18}),soft(c,o));m.position.set(0,1.62,.47);m.rotation.x=-.29;m.userData={keep:true,flow:true,ghost:true,loose:true};m.raycast=()=>{};m.renderOrder=6;fire.add(m)}fire.scale.setScalar(1/12);g.add(fire);g.userData.set=v=>{fire.visible=v.lit>.02;fire.children.forEach(m=>m.scale.setScalar(Math.max(.01,v.lit)))};g.userData.set({lit:0});return g};
/** Turn a machine built from many named parts into one thing to point at. */
G.asOne=(g,name)=>{g.traverse(o=>{if(o.userData.part)delete o.userData.part});g.name=g.userData.part=name;return g};
/** The label on a recovery cylinder that may hold a flammable refrigerant. Laid out like the ordinary one in service.js, so the two can be compared side by side. */
P.a2lTank=()=>Rig.print(1500,760,(g,w,h)=>{
 g.fillStyle='#f4f4ef';g.fillRect(0,0,w,h);g.fillStyle='#f3ac05';g.fillRect(0,0,w,168);g.fillStyle='#14171a';font(g,104,900);g.fillText('RECOVERY CYLINDER',46,120);font(g,50,800);g.fillText('For recovered A2L refrigerant only. One kind to a cylinder.',46,240);
 g.fillStyle='#c62820';g.fillRect(46,276,1010,104);g.fillStyle='#fff';font(g,60,900);g.fillText('DO NOT FILL PAST 80 PERCENT',72,349);
 g.fillStyle='#14171a';font(g,42,700);['DANGER. Flammable gas under pressure.','Left-hand threads. Use the right adapter.','Weigh it on a scale while you fill it.','Keep it below 125 °F, away from flames.'].forEach((s,i)=>{g.beginPath();g.arc(62,432+i*62,9,0,7);g.fill();g.fillText(s,92,447+i*62)});
 placard(g,1282,470,236);g.fillStyle='#14171a';g.textAlign='center';font(g,40,900);g.fillText('UN 3161',1282,746);g.textAlign='left'},{roughness:.42});
/** A recovery cylinder that may take a flammable refrigerant: the ordinary one with its own label and a red band around the shoulder. */
G.a2lRecovery=(o={})=>{const was=P.tank,R=o.size===50?6:4.55,y=o.size===50?10.7:9.3;P.tank=P.a2lTank;let m;try{m=G.cylinder(o)}finally{P.tank=was}m.add(Rig.gear(k=>{k.lathe(['gloss',{color:RED,rough:.34}],[[R+.2,y+.55],[R+.2,y-.55]],0,0,0,{seg:64});return{}}));return m};
/** A steel toolbox with a sloped lid. Its flat top is 9.6 inches off the floor. */
G.toolbox=()=>Rig.gear((k,part)=>{const p=part('toolbox'),C=['enamel',{color:'#a82420',rough:.32}],D=['enamel',{color:'#8c1c19',rough:.36}],S=['chrome',{rough:.22}],B=['plastic',{color:'#17191c',rough:.6}];p.group.userData.keep=true;
 p.box(C,19,6.1,8.6,0,3.35,0,{r:.32});p.box(D,19.3,.34,8.9,0,6.2,0,{r:.15});p.box(B,18.2,.3,7.8,0,.15,0,{r:.1});for(const y of [2.1,4.5])for(const s of [-1,1])p.box(D,14.6,.16,.14,0,y,s*4.32,{r:.06});
 p.add(form.plate([[-4.42,0,.1],[4.42,0,.1],[4.42,1.25,.3],[2.5,2.95,.35],[-2.5,2.95,.35],[-4.42,1.25,.3]],19.1,{bevel:.12,segs:3}),C,0,6.45,0,[0,PI/2,0]);
 p.box(B,14.4,.14,3.5,0,9.42,0,{r:.06});p.tube(S,[[-3.5,9.4,0],[-3.5,11,0],[3.5,11,0],[3.5,9.4,0]],.2,{bend:.7});p.cyl(B,.42,4.4,0,11,0,{axis:'x',bevel:.12});for(const s of [-3.5,3.5])p.box(S,1.1,.24,1.1,s,9.52,0,{r:.08});
 for(const s of [-6.1,6.1]){p.box(S,1.5,1.5,.2,s,7.2,4.5,{r:.08});p.box(S,1.7,1.25,.24,s,5.35,4.4,{r:.08});p.box(S,1,2.1,.16,s,6.35,4.66,{r:.07});p.cyl(S,.13,1.5,s,7.2,4.66,{axis:'x'})}
 for(const s of [-1,1]){p.tube(S,[[s*9.5,4.6,-1.9],[s*10.3,4.4,-1.9],[s*10.3,4.4,1.9],[s*9.5,4.6,1.9]],.16,{bend:.5});p.box(S,.16,1.1,1,s*9.56,4.6,-1.9,{r:.05});p.box(S,.16,1.1,1,s*9.56,4.6,1.9,{r:.05})}return{}});
Object.assign(Rig.PARTS=Rig.PARTS||{},{
 a2lCylinder:['A2L refrigerant cylinder','Light gray like all the others. The red band, the label and the left-hand threads set it apart.'],a1Cylinder:['R-410A cylinder','The same light gray. No red band, and ordinary right-hand threads.'],
 a2lLabel:['Cylinder label','The refrigerant, the safety class and the flammable gas diamond. Read this, not the color.'],a1Label:['Cylinder label','The refrigerant, the safety class and a green diamond for gas that does not burn.'],a2lBand:['Red band','Marks a flammable gas from across the room.'],
 a2lValve:['Cylinder valve','Turn the hand wheel to open it.'],a1Valve:['Cylinder valve','Turn the hand wheel to open it.'],a2lPort:['Left-hand threads','Turn the nut to the left to tighten it.'],a1Port:['Right-hand threads','Turn the nut to the right to tighten it.'],
 a2lRelief:['Spring relief valve','Opens when the pressure gets too high, then closes again.'],a1Disc:['Rupture disc','A thin metal disc. It bursts once and the whole cylinder empties.'],hoseNut:['Hose nut','A groove or red ring marks a left-hand nut.'],
 a2lPlate:['Data plate','The refrigerant, the safety class, the charge and the smallest room allowed.'],fireWarn:['Fire warning','A flammable refrigerant is inside. Trained service people only.'],redPort:['Red marked port','Red paint an inch each way tells the next tech a flammable refrigerant is behind it.'],plateCabinet:['Cabinet side','Where the labels go.'],
 a2lSensor:['Refrigerant leak sensor','Sits low at the coil, where a leak collects.'],a2lBoard:['Leak control board','Listens to the sensor. In a leak it stops the compressor and starts the blower.'],a2lTest:['Test button','Acts out a leak so you can watch the equipment respond.'],a2lPlug:['Sensor plug','Pull it out and the board treats it as a leak.'],
 coilCase:['Coil case','Insulated box that holds the coil on top of a furnace.'],coilCover:['Coil cover','Comes off for service. It carries the data plate.'],furnaceTop:['Top of the furnace','Its blower pushes air up through the coil.'],redSuction:['Suction connection, marked red','A brazed joint. Red marks show it holds a flammable refrigerant.'],redLiquid:['Liquid connection, marked red','A brazed joint. Red marks show it holds a flammable refrigerant.'],
 toolbox:['Toolbox','Your cutter and torch.'],pipeCutter:['Tubing cutter','Opens a line with no flame and no spark.'],torch:['Brazing torch','A flame hot enough to light an A2L. It comes out last.']});
})();
