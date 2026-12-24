/* Rig gear: one pound of water in a thick glass pressure vessel, on a gas burner, with a vacuum pump. Inches in, feet out.
   const s=Rig.Gear.vessel(); rig.add(s.group); s.attach(rig);
   s.set({heat:200,flame:1},4000)       glide to new conditions; rig/water.js works out the rest. s.now holds every reading, s.shown what is on the picture.
   s.set({vent:0})  s.set({flame:0,vacuum:29.4})  s.set({fluid:'R-410A',psig:118,air:75})
   s.breeze(true)                       show the air that carries heat to or from the glass
   s.ways('touch'|'flow'|'light'|null)  show one way heat travels
   Needs rig/water.js, rig/fire.js, gear/tools.js (gauge face) and gear/service.js (vacuum pump and hose).

   Sizes are of a real tie-rod sight vessel: 5 inch glass with a half inch wall, 8 1/2 inches tall, between two steel flanges.
   A pound of water stands 2.2 inches deep in it. The glass is drawn by following each line of sight through the wall and the water,
   which is why the water fills the glass from edge to edge and the ice looks bigger below the surface. It does in life, too. */
(function(){
'use strict';
const T=THREE,Rig=window.Rig,PI=Math.PI,{form,V,mix,clamp}=Rig,G=Rig.Gear||(Rig.Gear={}),P=Rig.prints||(Rig.prints={}),W=Rig.water;
const R1=2.5,R0=2,YB=8.2,YT=16.9,BORE=PI*R0*R0,LB=27.7/BORE,SANS='Inter,Arial,sans-serif',font=(g,px,w=700)=>{g.font=`${w} ${px}px ${SANS}`};
const STL=['stainless',{streak:[0,0,0,0],grain:[3,.002,.05,.03],rough:.23}],BLK=['enamel',{color:'#15181b'}],BRZ=['brass',{color:'#c08a45',rough:.34}];

/* ---------- glass and what is in it ---------- */
const sharedU=()=>({lv:{value:YB},boil:{value:0},big:{value:1},frost:{value:0},dew:{value:0},fog:{value:0},warm:{value:0},rigA:{value:Rig.noise()[0]},rigB:{value:Rig.noise()[1]},rigT:Rig.clock});
const SKY=`vec3 sky(vec3 d,float r){
#ifdef USE_ENVMAP
 return textureCubeUV(envMap,envMapRotation*d,r).rgb*envMapIntensity;
#else
 return vec3(.06);
#endif
}
// Two tall strip lights, one on each side. They draw the bright lines that make glass look like glass.
vec3 strips(vec3 d){float a=atan(d.x,d.z),h=smoothstep(.8,.35,abs(d.y-.05));return vec3(1.,1.06,1.12)*h*(1.5*exp(-pow((a+1.42)*11.,2.))+.8*exp(-pow((a-1.95)*15.,2.)));}
`;
/** Water in a round glass works as a lens: it spreads what is inside sideways. */
const LENS=`uniform float lv;vec3 lens(vec3 p){vec3 c=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz;vec2 f=normalize(c.xz),r=vec2(f.y,-f.x);p.xz+=r*dot(p.xz,r)*.25*smoothstep(lv+.05,lv-.08,p.y)*smoothstep(${(YB-.3).toFixed(2)},${YB.toFixed(2)},p.y);return p;}
`;
const PLACE=`vec4 mvPosition=vec4(transformed,1.);
#ifdef USE_INSTANCING
mvPosition=instanceMatrix*mvPosition;
#endif
mvPosition.xyz=lens(mvPosition.xyz);vL=mvPosition.xyz;
mvPosition=modelViewMatrix*mvPosition;gl_Position=projectionMatrix*mvPosition;`;
const patch=(m,u,key,f)=>{m.onBeforeCompile=s=>{Object.assign(s.uniforms,u);f(s)};m.customProgramCacheKey=()=>'vessel-'+key;return m};

function glassSkin(u){const m=new T.MeshStandardMaterial({color:'#e2f4fb',roughness:.05,metalness:0,transparent:true,opacity:.16,depthWrite:false});
 return patch(m,u,'glass',s=>{
  s.vertexShader='varying vec3 vL,vC;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvL=position;vC=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz;');
  s.fragmentShader='varying vec3 vL,vC;uniform float lv,frost,dew,fog,warm,rigT,boil;uniform sampler2D rigA,rigB;\n'+s.fragmentShader.replace('void main() {',SKY+`
// Where a line meets a cylinder around y: the near side, or the far side
float wall(vec3 p,vec3 d,float r,float far){float a=dot(d.xz,d.xz),b=dot(p.xz,d.xz),h=b*b-a*(dot(p.xz,p.xz)-r*r);return h<0.?-1.:(-b+far*sqrt(h))/a;}
vec3 up(vec3 p){return normalize(vec3(p.x,0.,p.z));}
// Beads of water, one to a square, each its own size
vec4 drops(vec2 p,float k){vec2 i=floor(p),f=fract(p)-.5;float r=fract(sin(dot(i,vec2(127.1,311.7)))*43758.5),s=.12+.27*fract(r*53.7);vec2 q=(f-(vec2(fract(r*17.3),fract(r*29.1))-.5)*.4)/s;q.y*=.88;float d=length(q);return vec4(q,step(d,1.)*step(r,k*.8),d);}
vec3 leave(vec3 p,vec3 d,float n){float e=wall(p,d,${R1.toFixed(2)},1.);vec3 q=p+d*max(e,0.),m=-up(q),x=refract(d,m,n);return dot(x,x)<.5?reflect(d,m):x;}
void main() {`).replace('#include <opaque_fragment>',`{
 vec3 d=normalize(vL-vC),n=up(vL);vec2 skin=vec2(atan(vL.x,vL.z)*2.5,vL.y);
 // Drops on the outside bend the light a little
 float wetGlass=dew*smoothstep(lv+4.,lv+.8,vL.y);vec4 dr=drops(skin*vec2(6.2,5.4),wetGlass);if(dr.z>0.)n=normalize(n+vec3(n.z,0.,-n.x)*dr.x*.75+vec3(0.,dr.y*.75,0.));
 float F=.04+.96*pow(1.-max(dot(-d,n),0.),5.),cover,wet=0.;vec3 col,t=refract(d,n,.68),rr=reflect(d,n),mir=sky(rr,.04)+strips(rr)*5.;float s=wall(vL,t,${R0.toFixed(2)},-1.);
 if(s<0.){col=sky(leave(vL,t,1.47),.06);cover=.55;}
 else{vec3 q=vL+t*s,m=up(q);bool w=q.y<lv;float ni=w?1.333:1.;vec3 o=refract(t,m,1.47/ni);
  // Past a certain angle the bore turns into a mirror. That is the bright band down each side of an empty tube.
  if(dot(o,o)<.5){col=sky(leave(q,reflect(t,m),1.47),.05)*1.15;cover=.66;}
  else{float e=wall(q,o,${R0.toFixed(2)},1.),stop=o.y<0.?((w?${YB.toFixed(2)}:max(lv,${YB.toFixed(2)}))-q.y)/o.y:1e3;
   if(w)wet=min(e,stop);
   if(stop<e){col=vec3(0.);cover=0.;}
   else{vec3 q2=q+o*e,g=refract(o,-up(q2),ni/1.47);vec3 go=leave(q2,g,1.47);col=sky(go,.06)+strips(go)*(w?.5:.2);cover=w?.46:.1;}}
  // The waterline curls up where it meets the glass
  float ln=smoothstep(.075,.0,abs(q.y-lv))*step(8.25,lv)*(1.-.85*min(1.,boil*1.6));col+=vec3(.42,.62,.7)*ln;cover=max(cover,ln*.5);}
 // Water takes a little red out of the light, and the flame lights it from below
 float ab=1.-exp(-wet*.13);vec3 lit=sky(vec3(0.,1.,0.),.9)*.5+.02;col=mix(col,vec3(.1,.36,.46)*lit*1.5+vec3(.012,.055,.075),ab*.8);cover=mix(cover,max(cover,.42),ab);
 col+=vec3(.05,.16,.4)*warm*ab*exp(-(vL.y-${YB.toFixed(2)})*1.1);
 // Inside: a fog of fine drops where steam meets cooler glass, with clear tracks where they ran together
 float up1=smoothstep(lv+.1,lv+.7,vL.y),run=texture2D(rigB,vec2(skin.y*.03,skin.x*.22)).r,mist=fog*up1*(.35+.65*texture2D(rigA,skin*.2).b)*smoothstep(.2,.55,run+.2);
 // Outside: frost crystals on glass colder than freezing
 vec4 ic=texture2D(rigA,skin*.8),ic2=texture2D(rigA,skin*.21+.3);float fr=frost*(1.-.75*smoothstep(12.5,16.,vL.y))*smoothstep(.15,.75,ic2.b+frost*.55-.1)*(.45+.55*ic.a);
 vec3 white=sky(n,1.)*.95+sky(vec3(0.,1.,0.),1.)*.35+reflectedLight.directDiffuse*.5;
 vec3 sum=mir*F+col*cover*(1.-F)+reflectedLight.directSpecular*.6;float al=clamp(F+cover*(1.-F),0.,1.);
 float milk=clamp(mist*.42+fr*.8+wetGlass*.2*(.5+.8*texture2D(rigA,skin*.45).b),0.,.92);sum=mix(sum,white,milk);al=max(al,milk);
 // Each bead has a spark on top and light gathered along its lower edge
 if(dr.z>0.){float sp=smoothstep(.42,.05,length(dr.xy-vec2(-.3,.42))),low=smoothstep(.45,.95,dr.w)*smoothstep(.2,-.7,dr.y);sum=sum*.92+vec3(.95,1.,1.05)*(sp*.5+low*.22)*(lit*3.+.12);al=clamp(al+.05+sp*.42+low*.2,0.,1.);}
 al=max(al,.02);outgoingLight=sum/al;diffuseColor.a=al;}
#include <opaque_fragment>`)})}

/** The top of the water: ripples at a simmer, heaving at a full boil. */
function surfaceSkin(u){const m=new T.MeshStandardMaterial({color:'#9fd6ea',roughness:.04,metalness:0,transparent:true,opacity:.45,depthWrite:false,side:T.DoubleSide});
 const H=`uniform float lv,boil,rigT;uniform sampler2D rigA;float heave(vec2 p){float t=rigT,s=0.;s+=(texture2D(rigA,p*.105+vec2(t*.31,-t*.17)).b-.5)*.75;s+=(texture2D(rigA,p*.2+vec2(-t*.42,t*.36)).b-.5)*.42;return s*boil+sin(p.x*3.1+t*2.1)*sin(p.y*2.7-t*1.7)*.006;}
`;
 return patch(m,u,'top',s=>{s.vertexShader=H+'varying vec3 vL,vC;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nfloat edge=1.-smoothstep(1.7,2.,length(position.xz));transformed.y+=heave(position.xz)*(.35+.65*edge);vL=transformed;vC=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz;');
  s.fragmentShader=H+'varying vec3 vL,vC;\n'+s.fragmentShader.replace('void main() {',SKY+'void main() {').replace('#include <opaque_fragment>',`{
 vec3 d=normalize(vL-vC);vec2 p=vL.xz;float e=.05,h0=heave(p);vec3 n=normalize(vec3(h0-heave(p+vec2(e,0.)),e,h0-heave(p+vec2(0.,e))));if(dot(n,d)>0.)n=-n;
 float F=.02+.98*pow(1.-max(dot(-d,n),0.),5.),r=length(p),men=smoothstep(1.8,1.97,r);vec3 mir=sky(reflect(d,n),.05),foam=vec3(.75,.88,.94)*(sky(vec3(0.,1.,0.),1.)*1.6+.05);
 // Bubbles breaking turn a hard boil white
 float wh=boil*smoothstep(.52,.8,texture2D(rigA,p*.33+vec2(rigT*.13,-rigT*.21)).b+h0*.8)*.75;vec3 sum=mir*F+vec3(.05,.18,.24)*.12+foam*(wh*.6+men*.22);float al=clamp(F+.14+wh*.6+men*.3,0.,1.);
 outgoingLight=sum/al;diffuseColor.a=al;}
#include <opaque_fragment>`)})}

/** Ice: clear at the edges, cloudy at the heart, and wet once it starts to melt. */
function iceSkin(u,block){const m=new T.MeshStandardMaterial({color:'#e6f5fb',roughness:.2,metalness:0});
 return patch(m,u,block?'iceblock':'ice',s=>{s.vertexShader='varying vec3 vL,vC,vO,vD;uniform float melt;\n'+LENS+s.vertexShader.replace('#include <begin_vertex>',`vec3 transformed=mix(position,normalize(position)*.6,melt*.55);transformed*=1.+.05*sin(position.y*5.+position.x*4.)*melt;vO=transformed;
#ifdef USE_INSTANCING
 mat4 cubeM=modelMatrix*instanceMatrix;
#else
 mat4 cubeM=modelMatrix;
#endif
 vD=(inverse(cubeM)*vec4(cameraPosition,1.)).xyz;vC=cameraPosition;`).replace('#include <project_vertex>',PLACE);
  s.fragmentShader='varying vec3 vL,vC,vO,vD;uniform float melt,frost,rigT;uniform sampler2D rigA,rigB;\n'+s.fragmentShader.replace('void main() {',SKY+'void main() {').replace('#include <opaque_fragment>',`{
 vec3 wn=inverseTransformDirection(normal,viewMatrix),wd=inverseTransformDirection(normalize(-vViewPosition),viewMatrix);vec2 g=vO.xy+vO.zx;wn=normalize(wn+(texture2D(rigA,g*.6).rgb-.5)*mix(.9,.35,melt));
 float F=.03+.97*pow(1.-max(dot(-wd,wn),0.),5.);vec3 inn=refract(wd,wn,.76),clear=mix(sky(inn,.08),sky(reflect(inn,-wn),.2),.35)*vec3(.8,.94,1.)+vec3(.01,.03,.04);
 // Walk a short way in and count the trapped air
 vec3 od=normalize(vO-vD),q=vO;float den=0.;for(int i=0;i<6;i++){q+=od*.14;${block?'float b=1.-smoothstep(.05,.66,length(q*vec3(1.1,.62,1.1))+.5*(texture2D(rigA,vec2(q.x*1.5+q.z*1.1,q.y*.22)).b-.5));den+=b*(.1+1.1*smoothstep(.3,.75,texture2D(rigA,vec2(q.x*2.6-q.z*1.9,q.y*.4)).b));':'float b=1.-smoothstep(.12,.46,length(q*vec3(1.,.86,1.)));den+=b*(.35+.9*texture2D(rigA,q.xy*.9+q.z*.7).b);'}}
 den=clamp(den*.27,0.,.72);den=max(den,frost*(.45+.5*texture2D(rigA,g*1.7).a));float edge=pow(1.-max(dot(-wd,wn),0.),2.);vec3 white=outgoingLight*vec3(.94,1.,1.03);clear=clear*.6+white*(vec3(.27,.4,.46)+vec3(.2,.26,.28)*edge);
 vec3 sum=mix(clear,white*1.05,den)+sky(reflect(wd,wn),mix(.25,.05,melt))*F;
 outgoingLight=sum;}
#include <opaque_fragment>`)})}
/** Anything else that stands in the water and has to bend with it. */
const wetSkin=(name,o,u)=>{const m=Rig.skin(name,o).clone(),was=Rig.skin(name,o).onBeforeCompile;m.onBeforeCompile=s=>{was(s);Object.assign(s.uniforms,{lv:u.lv});s.vertexShader=LENS+'vec3 vL;\n'+s.vertexShader.replace('#include <project_vertex>',PLACE)};m.customProgramCacheKey=()=>'vessel-wet';return m};

/** Bubbles rise from a few dozen spots on the hot plate, grow as they go, and break at the top. */
function bubbles(u,n=520){
 const rnd=Rig.rng(12),pos=[],s=[],e=[],spots=Array.from({length:34},()=>{const r=Math.sqrt(rnd())*1.82,f=rnd()*6.283;return[Math.cos(f)*r,Math.sin(f)*r]});
 for(let i=0;i<n;i++){const [x,z]=spots[Math.floor(rnd()*spots.length)],j=.05+.25*rnd()*rnd();pos.push(x+(rnd()-.5)*j,0,z+(rnd()-.5)*j);s.push(rnd(),.7+rnd()*.7,rnd()*rnd(),(i+.5)/n);e.push(rnd()*6.28)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('s',new T.Float32BufferAttribute(s,4));g.setAttribute('e',new T.Float32BufferAttribute(e,1));
 const q={...u,vh:{value:800},amount:{value:0},speed:{value:1},deep:{value:0}};
 const m=new T.Points(g,new T.ShaderMaterial({uniforms:q,transparent:true,depthWrite:false,vertexShader:LENS+`attribute vec4 s;attribute float e;uniform float rigT,vh,amount,speed,big,deep,boil;varying float a;
 void main(){float k=fract(rigT*speed*s.y+s.x),y0=mix(${(YB+.05).toFixed(2)},max(${(YB+.05).toFixed(2)},lv-.5),deep*(.4+.6*s.z)),y=mix(y0,lv+boil*.12,k*(.6+.4*k));float r=(.035+.12*s.z)*big*(.35+.75*sqrt(k));vec3 p=vec3(position.x,y,position.z);
  p.xz+=vec2(sin(k*9.+e),cos(k*8.+e*2.))*.09*k*(1.+big*.3);float R=length(p.xz),lim=1.93-r;if(R>lim)p.xz*=lim/R;a=step(s.w,amount)*smoothstep(0.,.05,k)*(1.-smoothstep(.95,1.,k));
  p=lens(p);vec4 v=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;gl_PointSize=max(1.5,2.*r*length(modelViewMatrix[0].xyz)*projectionMatrix[1][1]*vh*.5/-v.z);if(a<.01)gl_Position=vec4(2.,2.,2.,1.);}`,
 fragmentShader:`varying float a;uniform float warm;void main(){vec2 p=gl_PointCoord*2.-1.;p.y=-p.y;float r=length(p);if(r>1.)discard;float z=sqrt(1.-r*r);vec3 n=vec3(p,z);
  // Light inside water cannot get into air at a slant, so the rim of a bubble is a mirror and its middle is clear
  float rim=smoothstep(.5,.92,r)*(1.-smoothstep(.95,1.,r)),top=pow(max(dot(n,normalize(vec3(-.45,.75,.5))),0.),26.),low=pow(max(dot(n,normalize(vec3(.35,-.75,.45))),0.),9.);
  vec3 c=mix(vec3(.12,.27,.34),vec3(.82,.95,1.),smoothstep(-.5,.9,p.y))*rim*1.1+vec3(1.7)*top+vec3(.42,.72,.86)*low*.7+vec3(.1,.3,.9)*warm*low*.5;gl_FragColor=vec4(c/max(.12+rim*.7+top+low*.4,.001),a*clamp(.1+rim*.7+top+low*.4,0.,1.));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`}));
 m.userData={keep:true,flow:true,ghost:true,loose:true,shell:true};m.raycast=()=>{};m.frustumCulled=false;m.renderOrder=4;Rig.dots(m,q);
 m.set=v=>{for(const k in v)if(q[k])q[k].value=v[k];m.visible=q.amount.value>.001;return m};return m.set({})}

/* ---------- printed faces ---------- */
const LO=-40,HI=300,SC=8.8/(HI-LO),Y0=8.5;
P.thermo=()=>Rig.print(480,1960,(g,w,h)=>{
 g.fillStyle='#f7f8f4';g.fillRect(0,0,w,h);const y=t=>h-(t-LO)*SC/9.8*h-.5/9.8*h,m=w/2;g.fillStyle='#d3dad9';g.fillRect(m-46,24,92,h-48);g.textBaseline='middle';
 for(let t=LO;t<=HI;t+=5){const big=t%20===0,mid=t%10===0,l=big?46:mid?32:20;g.fillStyle='#14191d';for(const e of [1,-1])g.fillRect(e>0?m+54:m-54-l,y(t)-(big?3:1.5),l,big?6:3);if(big&&t!==HI&&t!==220){font(g,58,800);g.textAlign=t%40===0?'left':'right';g.fillText(t,m+(t%40===0?110:-110),y(t))}}
 for(const [t,c,q] of [[32,'#1f7fd6','32'],[212,'#d6452c','212']]){g.fillStyle=c;g.fillRect(m+54,y(t)-4,60,8);g.fillRect(m-114,y(t)-4,60,8);font(g,58,900);g.textAlign='right';g.fillText(q,m-122,y(t))}g.textAlign='left';font(g,62,900);g.fillStyle='#14191d';g.fillText('°F',m+110,50)},{roughness:.5});
/** Vacuum below zero, pressure above, on one face. */
P.compound=()=>Rig.print(640,640,(g,w)=>{
 const c=w/2,R=w*.47,f=p=>-1.25*PI+1.5*PI*(p+W.ATM)/(30+W.ATM);g.fillStyle='#fbfcfa';g.beginPath();g.arc(c,c,c,0,7);g.fill();g.textAlign='center';g.textBaseline='middle';const arc=(a,b,col,l=22,r=R-10)=>{g.strokeStyle=col;g.lineWidth=l;g.beginPath();g.arc(c,c,r,f(a),f(b));g.stroke()};arc(-W.ATM,0,'#2f7fd0');arc(0,15,'#2c9a63');arc(15,30,'#d23a2c');
 const tick=(p,a,b,l)=>{const t=f(p);g.strokeStyle='#15191c';g.lineWidth=l;g.beginPath();g.moveTo(c+Math.cos(t)*a,c+Math.sin(t)*a);g.lineTo(c+Math.cos(t)*b,c+Math.sin(t)*b);g.stroke()},num=(p,s,col)=>{const t=f(p);g.fillStyle=col;font(g,40,800);g.fillText(s,c+Math.cos(t)*(R-92),c+Math.sin(t)*(R-92))};
 for(let v=2;v<30;v+=2)tick(-v*W.INHG,R-22,R-40,3);for(const v of [30,20,10]){tick(-Math.min(v,29.92)*W.INHG,R-22,R-58,6);num(-Math.min(v,29.92)*W.INHG,v,'#1d62ac')}for(let v=1;v<30;v++)tick(v,R-22,R-40,3);for(let v=0;v<=30;v+=5){tick(v,R-22,R-58,6);num(v,v,'#14191d')}
 g.fillStyle='#1d62ac';font(g,27,800);g.fillText('in. Hg vacuum',c-88,c+82);g.fillStyle='#14191d';g.fillText('psig',c+110,c+82);font(g,24,700);g.fillStyle='#5b666d';g.fillText('0 = the air around us',c,w-92)},{roughness:.5});
P.level=()=>Rig.print(420,470,(g,w,h)=>{g.clearRect(0,0,w,h);g.fillStyle='rgba(255,255,255,.9)';g.textBaseline='middle';const y=l=>h-l*LB/2.6*h;for(const [l,s] of [[1,'1 lb'],[.75,'¾'],[.5,'½'],[.25,'¼']]){g.fillRect(10,y(l)-3,l===1?150:90,6);font(g,l===1?64:50,800);g.fillText(s,l===1?176:116,y(l))}for(let l=.05;l<1;l+=.05)g.fillRect(10,y(l)-1.5,44,3)},{transparent:true,depthWrite:false,lit:false});
P.reliefTag=(set=15)=>Rig.print(420,250,(g,w,h)=>{g.fillStyle='#e9ebea';g.fillRect(0,0,w,h);g.fillStyle='#b6231b';g.fillRect(0,0,w,66);g.fillStyle='#fff';font(g,42,900);g.textAlign='center';g.fillText('RELIEF VALVE',w/2,48);g.fillStyle='#15191c';font(g,64,900);g.fillText(`SET ${set} PSI`,w/2,136);font(g,30,700);g.fillText('Do not plug or cap',w/2,196)},{roughness:.4,metalness:.3});

/* ---------- the chart screen ---------- */
/** Draws the heating curve as it happens, or the boiling line once pressure is what changes. */
function chart(){
 let s={mode:'heat',n:W.run({}),span:200};const CW=960,CH=600,A='#ffb454',L='#49dcf5',X0=96,X1=CW-34,Y1=112,YB0=CH-78;
 const m=Rig.print(CW,CH,(g,w,h)=>{const n=s.n;g.fillStyle='#071521';g.fillRect(0,0,w,h);g.textBaseline='alphabetic';g.textAlign='left';
  const line=(x,y,x2,y2,c,l=2,d=[])=>{g.strokeStyle=c;g.lineWidth=l;g.setLineDash(d);g.beginPath();g.moveTo(x,y);g.lineTo(x2,y2);g.stroke();g.setLineDash([])},t=(q,x,y,p,c,a='left',k=700)=>{font(g,p,k);g.fillStyle=c;g.textAlign=a;g.fillText(q,x,y)};
  if(s.mode==='heat'){const top=260,y=v=>YB0-(v+10)/(top+10)*(YB0-Y1),x=v=>X0+v/s.span*(X1-X0),H=n.heat;t(`${n.temp.toFixed(0)}°F`,X0,70,64,'#fff','left',800);t(`${Math.round(H).toLocaleString('en-US')} Btu added`,X1,68,42,'#cfe6f0','right',700);
   for(const v of [32,212]){line(X0,y(v),X1,y(v),'#24485c',2,[8,8]);t(v,X0-12,y(v)+10,30,'#9fc3d3','right')}for(const v of [0,100])t(v,X0-12,y(v)+10,26,'#5f8496','right');const st=[25,50,100,200,400].find(q=>s.span/q<=7)||400;for(let v=st;v<=s.span;v+=st){line(x(v),YB0,x(v),YB0+9,'#4a7488',2);t(v,x(v),YB0+40,26,'#7fa3b3','center')}line(X0,Y1-10,X0,YB0,'#3d6577',3);line(X0,YB0,X1,YB0,'#3d6577',3);t('Btu',X1,YB0+68,26,'#7fa3b3','right');
   const K=[[0,0],[W.WARM,32],[W.MELTED,32],[W.BOILS,212],[W.DRY,212],[W.DRY+200,212+200/.48]];g.lineCap='round';g.lineWidth=9;for(let i=0;i<K.length-1;i++){const [a,p]=K[i],[b,q]=K[i+1];if(H<=a)break;const e=Math.min(H,b);g.strokeStyle=i%2?L:A;g.beginPath();g.moveTo(x(a),y(p));g.lineTo(x(e),y(p+(q-p)*(e-a)/(b-a)));g.stroke()}
   if(H>40)t('melting',x(Math.min(88,(16+Math.min(H,160))/2)),y(32)-20,30,L,s.span>700?'left':'center');if(H>420)t('boiling',x((340+Math.min(H,1310))/2),y(212)-20,32,L,'center');
   g.fillStyle='#fff';g.beginPath();g.arc(x(H),y(Math.min(255,n.temp)),11,0,7);g.fill()}
  else{const lx=p=>Math.log(p),a=lx(.075),b=lx(620),x=p=>X0+(lx(p)-a)/(b-a)*(X1-X0),y=v=>YB0-(v+60)/330*(YB0-Y1),ref=n.fluid!=='water';t(`Boils at ${n.boilsAt.toFixed(0)}°F`,X0,70,58,'#fff','left',800);t(n.psig<-.05?`${n.inHg.toFixed(1)} in. Hg vacuum`:`${n.psig.toFixed(0)} psig`,X1,68,42,'#cfe6f0','right');
   for(const v of [0,100,200])t(v,X0-12,y(v)+9,26,'#7fa3b3','right');for(const [p,q] of [[.0886,'vacuum'],[W.ATM,'0 psig'],[132.7,'118'],[332.7,'318']]){line(x(p),Y1-6,x(p),YB0,'#1b3b4c',2);t(q,x(p),YB0+38,26,'#7fa3b3',p<1?'left':'center')}line(X0,Y1-10,X0,YB0,'#3d6577',3);line(X0,YB0,X1,YB0,'#3d6577',3);
   const curve=(f,p0,p1,c,l)=>{g.strokeStyle=c;g.lineWidth=l;g.beginPath();for(let i=0;i<=40;i++){const p=Math.exp(lx(p0)+(lx(p1)-lx(p0))*i/40);i?g.lineTo(x(p),y(f(p))):g.moveTo(x(p),y(f(p)))}g.stroke()};curve(W.tsat,.0886,62,ref?'#2b6076':L,ref?5:9);t('water',x(1.6),y(W.tsat(1.6))-26,32,ref?'#4f8398':L,'right');
   if(Rig.cycle){curve(p=>Rig.cycle.tsat(p-W.ATM),26,600,ref?'#ff8fb0':'#5d3a4b',ref?9:4);if(ref)t('R-410A',x(150),y(Rig.cycle.tsat(135))+56,34,'#ff8fb0','left')}
   const px=x(n.psia),py=y(clamp(n.boilsAt,-58,262));line(px,py,px,YB0,'#ffffff66',2,[6,6]);line(X0,py,px,py,'#ffffff66',2,[6,6]);g.fillStyle='#fff';g.beginPath();g.arc(px,py,12,0,7);g.fill()}},{lit:false});
 m.userData.show=v=>{Object.assign(s,v);m.userData.redraw()};return m}

/* ---------- the machine ---------- */
const PX=16.5,PZ=-2.6;   // where the pump stands
G.vessel=(o={})=>{
 const U=sharedU(),melt={value:0},glassM=glassSkin(U),topM=surfaceSkin(U),iceM=iceSkin({...U,melt}),wetM=wetSkin('chrome',{rough:.16},U),screen=chart(),ghost=new T.MeshBasicMaterial({colorWrite:false,depthWrite:false,transparent:true,opacity:0});
 const bodyM=new T.MeshStandardMaterial({color:'#6fbfdc',roughness:.2,transparent:true,opacity:.42,depthWrite:false});bodyM.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>','diffuseColor.a=.0;\n#include <opaque_fragment>')};bodyM.customProgramCacheKey=()=>'vessel-body';
 const freezeM=new T.MeshStandardMaterial({color:'#eaf5fa',roughness:.32,transparent:true,opacity:0,depthWrite:true}),frz={value:0};patch(freezeM,{rigA:Rig.noise?{value:Rig.noise()[0]}:null,frz},'freeze',s=>{s.vertexShader='varying vec3 vF;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvF=position;transformed.y+=step(.5,position.y)*.05*sin(position.x*4.+1.)*sin(position.z*5.);');s.fragmentShader='varying vec3 vF;uniform sampler2D rigA;uniform float frz;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
 vec2 w=vF.y>.78?vF.xz*.16:vec2(atan(vF.x,vF.z)*.32,vF.y*.36);float big=texture2D(rigA,w).b,fine=texture2D(rigA,w*4.3+.4).b,r1=abs(texture2D(rigA,w*.8+.17).b-.5),crack=1.-smoothstep(.0,.022,r1),edge=smoothstep(.0,.35,abs(vF.y-.5));
 diffuseColor.rgb=mix(vec3(.55,.76,.86),vec3(.93,.98,1.),clamp(smoothstep(.3,.7,big)*.7+fine*.35,0.,1.))+crack*.25;
 diffuseColor.a=smoothstep(0.,.18,frz*1.25-(1.-frz)*(big*.9+(1.-edge)*.25))*mix(.82,.97,big);`)});
 const hotM=new T.MeshStandardMaterial({color:'#6d6a68',metalness:.9,roughness:.42,emissive:'#ff5a1c',emissiveIntensity:0});
 const m=Rig.gear((k,part)=>{const refs={},hex=(q,mat,r,h,x,y,z,axis='y')=>q.cyl(mat,r,h,x,y,z,{seg:6,bevel:.05,axis});
  // Bench: a maple block with a steel edge
  const bn=part('bench');['#a9794a','#b88754','#a06f42','#b18050','#a87647'].forEach((c,i)=>bn.box(['wood',{color:c,rough:.5}],43,1.36,3.36,2.2,.74,-6.8+i*3.4,{r:.05}));bn.box(['powder',{color:'#1d2226'}],43.4,.34,17.4,2.2,.2,0,{r:.08});
  // Four long rods hold it all: legs below, clamps for the glass above
  const rd=part('tieRods');rd.group.userData.eye=[2.9,12.5,1.67];const ROD=[60,120,240,300].map(a=>a*PI/180);for(const f of ROD){const x=Math.sin(f)*3.35,z=Math.cos(f)*3.35;rd.cyl(STL,.25,17.7,x,10.35,z,{seg:18,bevel:.06});rd.cyl('rubber',.55,.35,x,1.6,z,{bevel:.08});rd.cyl(STL,.42,.16,x,1.86,z);
   for(const [y,h] of [[6.92,.42],[8.42,.4],[16.74,.4],[18.16,.44]]){hex(rd,STL,.46,h,x,y,z);rd.cyl(STL,.56,.08,x,y<7.5||y>17&&y<17.5?y+h/2+.02:y>18?y-h/2-.02:y<9?y-h/2:y+h/2,z,{seg:24,bevel:.02})}rd.lathe(STL,[[0,.36],[.2,.32,.12],[.3,.04,.1],[.3,0]],x,18.38,z,{seg:18})}
  // Bottom flange: the plate the flame heats
  const bp=part('basePlate');bp.group.userData.eye=[0,7.6,3.7];bp.lathe(STL,[[0,8.2],[2.62,8.2,.03],[2.62,8.06,.03],[3.98,8.06,.12],[3.98,7.16,.12],[3,7.16],[3,7.22],[0,7.22]],0,0,0,{seg:72});const hot=bp.cyl(hotM,2.98,.05,0,7.18,0,{bevel:.01,seg:48});hot.userData.keep=true;for(let i=0;i<12;i++){const f=i/12*PI*2+.13;if(ROD.some(a=>Math.abs(Math.atan2(Math.sin(f-a),Math.cos(f-a)))<.22))continue;bp.cyl('powder',.1,.03,Math.sin(f)*3.62,8.07,Math.cos(f)*3.62,{seg:12,bevel:.01})}
  bp.add(form.sleeve(2.56,.14,.62),['rubber',{color:'#0f1113'}],0,8.27,0);refs.hot=hotM;
  // Lid and its gasket
  const ld=part('lid');ld.group.userData.eye=[0,17.4,3.7];ld.lathe(STL,[[0,18.1],[1.5,18.1,.1],[1.6,17.95,.05],[3.98,17.95,.12],[3.98,17.02,.12],[2.62,17.02,.03],[2.62,16.9,.03],[0,16.9]],0,0,0,{seg:72});ld.add(form.sleeve(2.56,.14,.62),['rubber',{color:'#0f1113'}],0,16.83,0);
  // Brass tree: gauge on the left, vent straight up, relief on the right
  const tr=part('header');tr.group.userData.eye=[0,19.4,.4];tr.cyl('brass',.4,1.6,0,18.8,0);hex(tr,'brass',.62,.42,0,18.34,0);tr.cyl('brass',.52,1.7,0,20,0,{bevel:.12});tr.cyl('brass',.44,2.5,0,20,0,{axis:'x',bevel:.12});for(const x of [-1.2,1.2])hex(tr,'brass',.56,.34,x,20,0,'x');hex(tr,'brass',.56,.34,0,20.86,0);
  // Pigtail: a loop that keeps water between live steam and the gauge
  const L=[[-1.2,20,0],[-1.9,20,0]];for(let i=0;i<=20;i++){const f=-PI/2-i/20*PI*2.5;L.push([-2.72+Math.cos(f)*.62,20.62+Math.sin(f)*.62,.03+i/20*.52])}L.push([-3.34,21.2,.55]);tr.tube('brass',L,.15,{soft:true,steps:70,seg:12});
  const ga=part('gauge',-3.34,23.5,.55);ga.group.userData.eye=[0,0,.7];hex(ga,'brass',.34,.5,0,-2.36,0);ga.cyl('brass',.2,.4,0,-2.1,0);ga.lathe(BLK,[[0,-.62],[1.7,-.62,.25],[2.1,-.3,.2],[2.16,.34,.06],[1.9,.4]],0,0,0,{axis:'z',seg:64});ga.add(new T.TorusGeometry(2.08,.15,12,72),'brass',0,0,.4);
  const face=(mat,n)=>{const q=ga.add(new T.CircleGeometry(1.98,64),mat,0,0,.37);q.castShadow=false;q.userData.keep=true;refs[n]=q};face(P.compound(),'faceW');face(P.dial(500,50,'#c65f86',[-20,0,20,40,60,80,100,120],'R-410A'),'faceR');
  const nd=ga.at(0,0,.46);nd.group.userData.keep=true;nd.add(form.plate([[-.1,-.62],[.1,-.62],[.07,.1],[.03,1.55],[-.03,1.55],[-.07,.1]],.05,{bevel:0}),['plastic',{color:'#111417'}]);nd.cyl('brass',.16,.1,0,0,.02,{axis:'z'});refs.needle=nd.group;ga.cyl(['glass',{clear:.03}],2,.05,0,0,.54,{axis:'z',seg:56});
  // Vent: a globe valve with its wheel toward you, open to the air on top
  const vb=part('ventBody',0,21.75,0);hex(vb,'brass',.5,.42,0,-.6,0);vb.lathe('brass',[[0,.62],[.36,.62,.05],[.46,.42,.1],[.68,.2,.25],[.68,-.2,.25],[.46,-.42,.1],[.36,-.6,.05],[0,-.6]],0,0,0,{seg:32});vb.cyl('brass',.42,.5,0,0,.72,{axis:'z'});hex(vb,'brass',.44,.32,0,0,1.02,'z');hex(vb,'brass',.5,.36,0,.72,0);vb.lathe('brass',[[.2,2],[.33,2,.04],[.33,.86,.05],[0,.86]],0,0,0,{seg:28});vb.cyl('powder',.21,.04,0,1.98,0,{seg:20,bevel:.01});
  const vw=part('ventValve',0,21.75,1.86);vw.cyl('steel',.13,.9,0,0,-.3,{axis:'z'});const RD=['gloss',{color:'#c3261d',rough:.3}];vw.add(new T.TorusGeometry(.92,.12,12,56),RD,0,0,0);for(let i=0;i<5;i++){const f=i/5*PI*2+.3;vw.cyl(RD,.085,.8,Math.sin(f)*.5,Math.cos(f)*.5,0,{rot:[0,0,-f],seg:10})}vw.cyl(RD,.24,.24,0,0,.02,{axis:'z'});hex(vw,'brass',.14,.14,0,0,.18,'z');vw.group.scale.setScalar(1.4);const pad=vw.add(new T.CircleGeometry(1.35,24),ghost,0,0,.2);pad.castShadow=false;pad.userData.loose=true;refs.wheel=vw.group;
  // Relief valve and the pipe that takes its steam somewhere safe
  tr.tube('brass',[[1.2,20,0],[2.6,20,0],[2.6,20.7,0]],.3,{bend:.42});const rv=part('reliefValve',2.6,20.8,0);rv.group.userData.eye=[0,1.8,.5];hex(rv,BRZ,.56,.5,0,.1,0);rv.lathe(BRZ,[[0,4.05],[.34,4.05,.08],[.4,3.5,.06],[.58,3.4,.1],[.58,1.95,.08],[.78,1.86,.1],[.8,.72,.3],[.46,.36,.1],[0,.36]],0,0,0,{seg:36});hex(rv,BRZ,.68,.26,0,1.95,0);rv.cyl(BRZ,.42,1,.8,1.15,0,{axis:'x'});hex(rv,BRZ,.54,.32,1.32,1.15,0,'x');
  const lev=rv.at(0,4.15,0);lev.group.userData.keep=true;lev.add(form.plate([[-.18,-.16,.1],[1.75,-.02,.12],[1.75,.2,.1],[-.18,.16,.1]],.32,{bevel:.04}),'steel',0,0,0);lev.cyl('steel',.09,.6,0,0,0,{axis:'z'});refs.lever=lev.group;refs.tags=[15,600].map(p=>{const t=rv.print(P.reliefTag(p),1.02,.61,0,2.74,.6);t.userData.keep=true;return t});
  const rp=part('reliefPipe');rp.group.userData.eye=[5.2,12,-.4];rp.tube('copper',[[4.05,21.95,0],[5.2,21.95,0],[5.2,21.95,-.4],[5.2,3.5,-.4]].filter((_,i)=>i!==2),.31,{bend:.7,seg:18});rp.cyl('copper',.38,.6,4.3,21.95,0,{axis:'x',bevel:.03});rp.cyl('copper',.38,.6,5.2,20.9,-.04,{bevel:.03});for(const y of [17.4])rp.box('steel',1.5,.22,.5,4.55,y,-.3,{r:.05});rp.lathe('galv',[[0,1.5],[.98,1.5,.05],[1.3,4.02],[1.38,4.06,.04],[1.36,4.14,.03],[1.24,4.1],[.94,1.62],[0,1.6]],5.2,0,-.4,{seg:48});refs.spout=[5.2,3.9,-.4];
  // Thermometer. Its bulb sits in the water.
  const th=part('thermometer',-6.2,0,0);th.group.userData.eye=[0,13,.4];th.box(BLK,2.8,10.5,.55,0,12.9,-.12,{r:.16});th.print(P.thermo(),2.4,9.8,0,12.9,.165);th.cyl('brass',.3,.5,0,7.6,0);th.tube('brass',[[0,7.5,0],[.6,7.5,0],[2.4,7.5,0]],.16,{seg:12});hex(th,'brass',.34,.36,2,7.5,0,'x');
  th.cyl(['glass',{clear:.16}],.21,9.3,0,12.95,.33,{seg:20,bevel:.08});const col=th.cyl(['gloss',{color:'#e8170c',emissive:'#c4140a',emissiveIntensity:.75}],.15,1,0,.5,0,{seg:12,bevel:.01}),cg=th.at(0,8.35,.33);cg.group.userData.keep=true;cg.group.add(col);refs.column=cg.group;for(const y of [8,17.9])th.box('brass',.7,.22,.4,0,y,.26,{r:.05});
  for(const y of [7.95,17.85])for(const x of [-1.2,1.2])th.add(form.screw(.09),'steel',x,y,.165,'z');
  // The well inside
  k.cyl(wetM,.14,1.15,-1.35,8.72,.1,{bevel:.12,seg:16});
  // Gas burner: cast iron head, mixing tube with an air shutter, brass jet and a valve
  const bu=part('burner');bu.group.userData.eye=[0,4.6,1.6];bu.lathe('castIron',[[0,4.86],[.72,4.86,.1],[.92,5.06,.08],[2.12,5.06,.14],[2.3,4.82,.1],[2.08,4.3,.3],[1.2,4.05,.3],[.6,3.6,.2],[.5,2.3,.1],[0,2.3]],0,0,0,{seg:56});
  const holes=[];for(let i=0;i<24;i++){const f=i/24*PI*2;holes.push([Math.sin(f)*1.84,5.06,Math.cos(f)*1.84])}for(let i=0;i<14;i++){const f=i/14*PI*2;holes.push([Math.sin(f)*1.24,5.06,Math.cos(f)*1.24])}bu.many(['powder',{color:'#050505'}],form.cyl(.085,.05,{seg:10,bevel:.01}),holes);
  bu.tube('castIron',[[0,3.2,0],[0,2.75,0],[-4.7,2.75,0]],.44,{bend:.8,seg:20});bu.lathe('castIron',[[.5,-.55],[.78,.35,.2],[.7,.42],[.4,-.5]],-5,2.75,0,{axis:'x',seg:32});bu.cyl('steel',.8,.1,-5.55,2.75,0,{axis:'x',seg:32,bevel:.02});for(let i=0;i<4;i++){const f=i*PI/2+.6;bu.cyl('powder',.17,.02,-5.61,2.75+Math.sin(f)*.45,Math.cos(f)*.45,{axis:'x',seg:14,bevel:0})}
  for(const x of [-3.1])bu.box('castIron',.3,1.05,.8,x,2,0,{r:.08});hex(bu,'brass',.34,.6,-5.9,2.75,0,'x');bu.box('brass',1.15,.9,.9,-6.8,2.75,0,{r:.2});bu.cyl('brass',.3,.6,-6.8,2.75,.62,{axis:'z'});hex(bu,'brass',.32,.5,-7.6,2.75,0,'x');bu.box('steel',.5,1,.9,-6.8,1.95,0,{r:.06});
  const kn=part('burnerKnob',-6.8,2.75,1.15);kn.lathe(['plastic',{color:'#c3261d',rough:.36}],[[0,.5],[.72,.46,.1],[.86,.2,.1],[.86,-.05,.06],[0,-.05]],0,0,0,{axis:'z',seg:40});kn.box(['plastic',{color:'#f3f4f2'}],.12,.62,.06,0,.42,.5,{r:.02,s:1});kn.box(['plastic',{color:'#a81e16'}],.26,1.5,.3,0,0,.5,{r:.08});refs.knob=kn.group;
  // Bench gas tap and its hose
  const gt=part('gasTap',-10.2,1.5,-5.2);gt.cyl('brass',.8,.2,0,.06,0);gt.cyl('brass',.32,2.4,0,1.2,0);gt.cyl('brass',.36,1.1,0,2.2,.2,{axis:'z'});for(let i=0;i<4;i++)gt.lathe('brass',[[0,.16],[.24,.16,.05],[.3,-.12,.04],[0,-.12]],0,2.2,.9+i*.24,{axis:'z',seg:18});gt.box(['plastic',{color:'#e2b31c'}],.34,.22,1.7,0,2.86,.15,{r:.08});
  gt.wire(['rubber',{color:'#c9762c',rough:.55}],[[0,2.2,1.6],[0,1.9,3],[.2,.6,4.4],[1.1,.24,5],[2.1,.9,5.15],[2.6,1.25,5.2],[3,1.25,5.2]],.24,{seg:14,steps:60});
  // The chart
  const lg=part('chart',-14.6,1.5,-3.2,[0,.3,0]);lg.group.userData.eye=[0,6.6,.5];lg.box(BLK,6,.4,3.6,0,.2,0,{r:.14});lg.cyl('steel',.3,3.2,0,1.8,-.5);const sc=lg.at(0,6.7,0,[-.12,0,0]);sc.box(BLK,11.6,7.7,.7,0,0,0,{r:.3});sc.box(['plastic',{color:'#0a0d10'}],11,7,.1,0,0,.34,{r:.12});sc.print(screen,10.56,6.6,0,0,.4);sc.cyl(['plastic',{color:'#49dcf5',emissive:'#1b8ea3',emissiveIntensity:1}],.08,.04,5.2,-3.62,.36,{axis:'z',seg:12});
  lg.wire('rubber',[[4.6,3.6,-.5],[6.4,2.2,.2],[7.2,.6,1.5],[8,.3,2.6],[8.8,2,3],[9,5.6,3]],.09);
  // Light mill: four vanes, black on one side, in a bulb with nearly all the air taken out
  const lm=part('lightMill',6.7,1.5,5.8);lm.group.userData.eye=[0,5,0];lm.lathe(BLK,[[0,.5],[.9,.42,.2],[1.3,.12,.1],[1.3,0]],0,0,0,{seg:40});lm.lathe(['glass',{clear:.05}],[[0,6.62],[.1,6.56],...Array.from({length:22},(_,i)=>{const a=.09+i/21*2.86;return[Math.sin(a)*1.5,4.96+Math.cos(a)*1.5]}),[.24,3.2],[.22,1.2,.2],[.55,.6,.1],[.6,.45]],0,0,0,{seg:48});lm.cyl('steel',.03,4.2,0,2.7,0,{seg:8});
  const ml=lm.at(0,4.86,0);ml.group.userData.keep=true;ml.lathe(['glass',{clear:.4}],[[0,.22],[.1,.16,.06],[.12,-.1],[.08,-.1]],0,0,0,{seg:14});for(let i=0;i<4;i++){const q=ml.at(0,0,0,[0,i*PI/2,0]);q.cyl('steel',.018,.62,.4,0,0,{axis:'x',seg:6});q.box(['powder',{color:'#060606',rough:.95}],.62,.62,.014,.82,0,.009,{r:0,s:1,rot:[0,0,PI/4]});q.box('chrome',.62,.62,.014,.82,0,-.009,{r:0,s:1,rot:[0,0,PI/4]})}refs.mill=ml.group;
  // Vacuum tap on the lid
  const vt=part('vacTap');vt.group.userData.eye=[4.6,17.5,1.9];const t2=vt.at(0,17.48,0,[0,-.42,0]);t2.cyl('brass',.3,1,4.3,0,0,{axis:'x'});hex(t2,'brass',.46,.3,4.12,0,0,'x');t2.box('brass',.95,.86,.86,5.1,0,0,{r:.2});t2.cyl(STL,.16,.3,5.1,.52,0);const vl=t2.at(5.1,.7,0);vl.group.userData.keep=true;vl.box(['plastic',{color:'#1f62c9',rough:.35}],1.9,.16,.44,.7,0,0,{r:.07});refs.vac=vl.group;t2.cyl('brass',.26,.7,5.85,0,0,{axis:'x'});
  // Ice, water, the space above, and the glass
  const ic=part('ice');const cubes=new T.InstancedMesh(form.box(1.25,1.25,1.25,.24,4),iceM,16);cubes.castShadow=true;cubes.receiveShadow=true;cubes.userData.loose=true;ic.group.add(cubes);refs.ice=cubes;
  const wa=part('water');wa.group.userData.eye=[0,9.1,2.5];const body=wa.cyl(bodyM,2.44,1,0,.5,0,{bevel:.02,seg:48}),bg=wa.at(0,YB,0);bg.group.userData.keep=true;bg.group.add(body);body.renderOrder=2;body.castShadow=false;refs.body=bg.group;const disc=new T.RingGeometry(0,1.995,56,10).rotateX(-PI/2),top=wa.add(disc,topM,0,0,0);top.userData={keep:true,ghost:true,loose:true};top.raycast=()=>{};top.renderOrder=3;top.castShadow=false;refs.top=top;
  const slab=wa.add(new T.LatheGeometry([[0,1],[.5,.99],[1,.955],[1.5,.9],[1.86,.83],[1.965,.76],[1.965,0],[0,0]].reverse().map(p=>new T.Vector2(...p)),64),freezeM,0,YB,0);slab.userData={keep:true,loose:true};slab.castShadow=false;slab.visible=false;slab.renderOrder=1;refs.slab=slab;
  const sp=part('steam');const air=sp.cyl(ghost,2.4,1,0,.5,0,{bevel:.02,seg:36}),ag=sp.at(0,YB,0);ag.group.userData.keep=true;ag.group.add(air);air.castShadow=false;refs.air=ag.group;
  const gl=part('glass');const tube=gl.add(new T.CylinderGeometry(R1,R1,YT-YB-.2,96,24,true).translate(0,(YT+YB)/2,0),glassM);tube.userData={keep:true,ghost:true};tube.renderOrder=5;tube.castShadow=false;const lab=gl.add(new T.CylinderGeometry(R1+.012,R1+.012,2.6,18,1,true,.42,.84).translate(0,YB+1.3,0),P.level());lab.renderOrder=6;lab.castShadow=false;lab.userData={keep:true,ghost:true};
  return refs});
 const R=m.userData.refs,inch=m.children[0],group=new T.Group();group.add(m);
 /* ---------- things that move on their own ---------- */
 const ports=[];for(let i=0;i<24;i++){const f=i/24*PI*2;ports.push({at:[Math.sin(f)*1.84,5.07,Math.cos(f)*1.84],dir:[Math.sin(f)*.16,1,Math.cos(f)*.16],len:2.1,wide:.4})}for(let i=0;i<14;i++){const f=i/14*PI*2;ports.push({at:[Math.sin(f)*1.24,5.07,Math.cos(f)*1.24],dir:[Math.sin(f)*.06,1,Math.cos(f)*.06],len:1.75,wide:.36})}
 const fire=Rig.flames(ports,{bright:.3}),fizz=bubbles(U),steam=Rig.plume({at:[0,23.75,0],dir:[0,1,0],len:9,wide:4.4,size:3.1,gap:.09,alpha:.34,n:80,life:2.4,push:.45}),jet=Rig.plume({at:R.spout,dir:[0,-1,0],len:4.4,wide:9,size:3.4,gap:.05,alpha:.42,n:90,life:.9,push:.85,rise:.3,seed:8}),lamp=new T.PointLight('#5b8cff',0,2.2,1.6);lamp.position.set(0,5.9,0);inch.add(fire,fizz,steam,jet,lamp);
 const pump=G.pump();pump.traverse(x=>{if(x.userData.part){delete x.userData.part}});pump.userData.part='vacPump';pump.userData.eye=[0,.5,0];pump.position.set(PX/12,1.42/12,PZ/12);group.add(pump);const tapEnd=[6.2*Math.cos(.42)/12,17.48/12,6.2*Math.sin(.42)/12],hose=G.line(tapEnd,pump.userData.ports.in.clone().add(pump.position),{wa:[Math.cos(.42),-.1,Math.sin(.42)],wb:[0,0,1],bore:'3/8',color:'#20262b',sag:.1,pull:.5});hose.userData.part='vacHose';group.add(hose);
 /* ---------- where each cube sits ---------- */
 const rnd=Rig.rng(21),cube=Array.from({length:16},(_,i)=>{const l=Math.floor(i/4),q=i%4,f=l*.62+q*PI/2+PI/4+(rnd()-.5)*.12;return{l,q,x:Math.sin(f)*.96,z:Math.cos(f)*.96,ry:f-PI/4+(rnd()-.5)*.3,rx:(rnd()-.5)*(.1+l*.07),rz:(rnd()-.5)*(.1+l*.07),s:.93+rnd()*.1,ph:rnd()*6.28}}),dummy=new T.Object3D();
 const state={...W.BASE,flame:0},live={...state},ears=[],S={group,state,now:W.run(state),shown:null,opened:false,xrayed:false,airy:false,parts:R};let rig=null,go=0,drawn=0,due=false,relief=0,popT=0,mill=0,winds=null,spanNow=200,way=null,millOn=false;
 let depth=0;
 /** Stack the ice in four columns. Each cube rests on the one below, and the pile floats once the water is deep enough. */
 function setIce(f,time){
  const vol=l=>clamp(f*2.2-(3-l)*.4,0,1),h=[0,0,0,0],sizes=cube.map(c=>Math.cbrt(vol(c.l))*c.s);cube.forEach((c,i)=>h[c.q]+=sizes[i]*1.27);const H=(h[0]+h[1]+h[2]+h[3])/4,melted=(1-f)*LB*S._lb,solid=30.2*f/BORE;
  const pack=H>.01?clamp(solid/H,.05,.62):.05,rest=melted/(1-pack);depth=f<=0?melted:rest<.917*H?rest:melted+.917*solid;const lift=Math.max(0,depth-.917*H),y=[lift,lift,lift,lift];
  cube.forEach((c,i)=>{const s=sizes[i],half=s*.635,loose=clamp(lift*1.4,0,1);y[c.q]+=half;const bob=loose*Math.sin(time*1.3+c.ph)*.05,out=mix(1,1.12,loose);dummy.position.set(c.x*out*mix(.8,1,Math.min(1,s))+Math.sin(time*.4+c.ph)*.1*loose,YB+.02+y[c.q]+bob,c.z*out*mix(.8,1,Math.min(1,s))+Math.cos(time*.35+c.ph)*.1*loose);dummy.rotation.set(c.rx+bob*1.6,c.ry+loose*Math.sin(time*.3+c.ph)*.5,c.rz+bob);dummy.scale.setScalar(Math.max(.0001,s));dummy.updateMatrix();R.ice.setMatrixAt(i,dummy.matrix);y[c.q]+=half});
  R.ice.instanceMatrix.needsUpdate=true;R.ice.boundingSphere=null;R.ice.boundingBox=null;R.ice.visible=f>.002}
 S._lb=1;
 function paint(n,time=rig?rig.time:0){
  const ref=n.fluid!=='water',frozen=n.state==='freezing'?n.ice:0;S._lb=1-(n.gone||0);const f=frozen>0?0:n.ice;setIce(f,time);frz.value=frozen;if(ref)depth=.6+4.6*n.liquid;else if(frozen>0)depth=LB*S._lb;
  const boil=n.boil||0;U.lv.value=YB+Math.max(.001,depth)+(f>0?0:boil*.16);U.boil.value=boil*(frozen?.5:1);U.big.value=ref?.8:n.psia<4?2.5:1;melt.value=f>0?1-f*.75-(n.temp<31.9?.25:0):1;melt.value=clamp(n.temp<31.9?0:.25+.75*(1-f),0,1);
  U.frost.value=ref?clamp((30-n.temp)/45,0,1):n.fluid==='water'&&f>0?clamp((32-n.temp)/30,0,1)*.8:frozen*.16;U.dew.value=ref?clamp((58-n.temp)/20,0,1)*clamp((n.temp-24)/10,0,1):clamp((58-n.temp)/26,0,1)*(n.temp>31?1:.2);
  U.fog.value=ref?(n.rain||0)*.9:n.vacuum>0?0:clamp((n.temp-150)/62,0,1)*(1-.6*Math.min(1,Math.max(0,n.psig)/8));U.warm.value=n.flame;
  R.slab.visible=frozen>.01;R.slab.scale.y=Math.max(.01,(LB*S._lb)*(1+.13*frozen));R.body.scale.y=Math.max(.001,U.lv.value-YB);R.body.visible=depth>.02;R.top.position.y=U.lv.value;R.top.visible=depth>.03&&frozen<.9;R.air.position.y=U.lv.value;R.air.scale.y=Math.max(.01,YT-U.lv.value);
  const sim=n.simmer||0;fizz.set({amount:boil>0?.22+.78*boil:sim*.1,speed:n.psia<4?.8:.75+.5*boil,deep:n.psia<4||ref?1:0});
  fire.set({on:n.flame});lamp.intensity=n.flame*1.6;R.hot.emissiveIntensity=n.flame*.55;R.knob.rotation.z=-n.flame*PI*.75;steam.set({on:clamp(n.steam||0,0,1)});
  R.column.scale.y=Math.max(.05,(clamp(n.temp,LO,HI)-LO)*SC+Y0-8.35);R.needle.rotation.z=ref?-(-.75*PI+1.5*PI*clamp(n.psig/500,0,1)):-(-.75*PI+1.5*PI*clamp((n.psig+W.ATM)/(30+W.ATM),0,1.02));R.needle.scale.y=ref?.46:1;R.faceW.visible=!ref;R.faceR.visible=ref;R.tags[0].visible=!ref;R.tags[1].visible=ref;
  R.wheel.rotation.z=S.held?R.wheel.rotation.z:-(1-n.vent)*PI*3;R.vac.rotation.y=n.vacuum>0?0:PI/2;relief=n.relief||0;if(pump.userData.now.on!==n.vacuum>0)pump.userData.set({on:n.vacuum>0,valve:n.vacuum>0?1:0});
  due=true;if(rig&&(rig.calm||rig.paused))plot(drawn+1)}
 /** The screen is redrawn a few times a second while things move, and at once when motion is off. */
 function plot(time){if(!due||time-drawn<.07&&drawn<=time)return;due=false;drawn=time;const n=S.shown||S.now,pt=S.chart?S.chart==='pt':n.fluid!=='water'||n.vacuum>0||n.vent<1&&n.flame>0;spanNow=Math.max(200,Math.min(1420,n.heat*1.12));screen.userData.show({mode:pt?'pt':'heat',n,span:spanNow})}
 /** Change conditions. They glide there, and everything else follows from them. */
 S.set=(v={},ms=900)=>{Object.assign(state,v);S.now=W.run(state);const id=++go,from={},nums=Object.keys(state).filter(k=>typeof state[k]==='number');for(const k in state)if(typeof state[k]!=='number')live[k]=state[k];for(const k of nums)from[k]=typeof live[k]==='number'?live[k]:state[k];
  const show=t=>{for(const k of nums)live[k]=from[k]+(state[k]-from[k])*t;if(t>=1)Object.assign(live,state);const n=S.shown=W.run(live);paint(n);for(const f of ears)f(n,t)};if(!rig||ms<=0){show(1);return Promise.resolve(S.now)}return rig.go(ms,t=>{if(id===go)show(t)},ms>2400?'line':undefined).then(()=>S.now)};
 /** Every reading if these settings were different. The machine itself stays as it is. */
 S.what=v=>W.run({...state,...v});
 S.on=(k,f)=>{ears.push(f);return()=>ears.splice(ears.indexOf(f),1)};S.only=()=>{};S.xray=(on=true)=>{S.xrayed=on};S.open=(on=true,ms=700)=>{S.opened=on;return rig?rig.glass(['lid','basePlate','burner','tieRods','header'],on,ms):Promise.resolve()};
 /* ---------- heat on the move ---------- */
 function makeWinds(){const u=1/12,ring=[0,1,2,3,4,5].map(i=>i/6*PI*2+.4),B=(o)=>{const b=Rig.breeze({size:.02,...o});b.visible=false;group.add(b);return b},at=(f,r,y)=>[Math.sin(f)*r*u,y*u,Math.cos(f)*r*u];
  winds={hot:ring.map((f,i)=>B({from:at(f,2,5.6),via:[at(f,4.3,6.9),at(f,4.1,9),at(f,3.4,14)],to:at(f,4.6,21),wide:1.6*u,high:.5*u,n:5,seed:2+i,t0:215,t1:100,turn:.6,alpha:.6})),
   room:ring.map((f,i)=>B({from:at(f,15,14.5),via:[at(f,8,14),at(f,3.6,12.6),at(f,3.1,10)],to:at(f,9,3),wide:2.4*u,high:1.8*u,n:5,seed:12+i,t0:78,t1:48,turn:.55,alpha:.62})),
   out:ring.map((f,i)=>B({from:at(f,14,5),via:[at(f,7,6.5),at(f,3.3,9),at(f,3.2,13)],to:at(f,7,24),wide:2.4*u,high:1.6*u,n:5,seed:22+i,t0:88,t1:112,turn:.45,alpha:.3})),
   roll:ring.map((f,i)=>B({size:.011,from:at(f,.35,YB+.15),via:[at(f,.4,YB+1.3),at(f,1,YB+2),at(f,1.75,YB+1.75),at(f,1.8,YB+.7)],to:at(f,.7,YB+.12),wide:.42*u,high:.24*u,n:4,seed:32+i,t0:170,t1:70,turn:.5,alpha:.85}))};
  const near=[];for(let i=0;i<14;i++){const f=.3+i/14*1.5;near.push([Math.sin(f)*2.1,5.2+(i%3)*.5,Math.cos(f)*2.1])}winds.light=Rig.rays({from:near,to:[[6,6.9,6],[6.2,6.2,5.6],[6.5,5.8,6.4],[6.3,6.6,5.3],[6.7,7,5.8]],n:34,size:.0045,amp:.13,wave:4});inch.add(winds.light);
  const under=[],over=[];for(let i=0;i<22;i++){const f=i*2.4,r=.5+1.9*((i*.618)%1);under.push([Math.sin(f)*r,6.6,Math.cos(f)*r]);over.push([Math.sin(f)*r,8.5,Math.cos(f)*r])}winds.touch=new T.Group();under.forEach((p,i)=>{const q=Rig.rays({from:[p],to:[over[i]],n:1,size:.011,amp:0,seed:i+1,color:'#ff9a3d'});winds.touch.add(q)});winds.touch.userData={keep:true};inch.add(winds.touch)}
 const wind=k=>{if(!winds){if(!k)return;makeWinds()}const show=(l,on)=>{for(const b of l)b.visible=on};show(winds.hot,k==='hot');show(winds.room,k==='room');show(winds.out,k==='out');show(winds.roll,way==='flow'||k==='hot'&&(S.shown||S.now).state==='water');winds.light.set({on:way==='light'?1:0});for(const q of winds.touch.children)q.set({on:way==='touch'?1:0})};
 S.breeze=(on=true)=>{S.airy=on;const n=S.shown||S.now;wind(!on?null:n.flame>0?'hot':n.fluid!=='water'&&n.gap<0?'out':'room')};
 S.ways=k=>{way=k||null;wind(S.airy?'hot':null);if(rig)rig.glass('basePlate',k==='touch',500)};
 S.attach=r=>{rig=r;S.rig=r;r.tick((dt,time)=>{pump.userData.tick(dt,time);const n=S.shown||S.now;mill+=(((n.flame>0?1:0)*(way==='light'?1.5:1))-mill)*Math.min(1,dt*.8);R.mill.rotation.y-=dt*mill*7;
   if(n.ice>0&&n.state==='melting')setIce(n.ice,time);
   // It pops, blows down, shuts, and builds again
   if(relief>0){popT=(popT+dt)%2.6;const blow=popT<1.15,p=blow?W.RELIEF-(W.RELIEF-W.RESEAT)*popT/1.15:W.RESEAT+(W.RELIEF-W.RESEAT)*(popT-1.15)/1.45;jet.set({on:blow?1:0});R.lever.rotation.z=blow?.12+Math.sin(time*70)*.02:0;R.needle.rotation.z=-(-.75*PI+1.5*PI*(p+W.ATM)/(30+W.ATM))}else if(popT){popT=0;jet.set({on:0});R.lever.rotation.z=0}
   plot(time)});S.set({},0);return S};
 paint(S.now);screen.userData.show({mode:'heat',n:S.now,span:200});S.pump=pump;S.screen=screen;return S};
/** A one ton block of ice, 39 inches on a side, in a steel pan. set(0..1) is the share still frozen. */
G.iceTon=()=>{
 const U=sharedU(),melt={value:.1};U.lv.value=-1e3;U.frost.value=.12;const skin=iceSkin({...U,melt},true),edge=39.25,g=Rig.gear((k,part)=>{const refs={},p=part('iceTon');p.group.userData.eye=[0,20,0];
  p.add(form.plate(form.rect(50,50,2.4),.3,{bevel:.08}),['steel',{color:'#6f7d85',rough:.6}],0,2.2,0,[PI/2,0,0]);for(const [w,d,x,z] of [[50,.3,0,24.8],[50,.3,0,-24.8],[.3,50,24.8,0],[.3,50,-24.8,0]])p.box('galv',w,2.6,d,x,3.3,z,{r:.1});for(const x of [-18,0,18])p.box(['wood',{color:'#a77b48'}],5,1.9,48,x,1,0,{r:.1});
  const b=new T.Mesh(form.box(1.25,1.25,1.25,.09,4),skin);b.castShadow=b.receiveShadow=true;b.userData.keep=true;p.group.add(b);refs.block=b;const w=p.add(form.plate(form.rect(49,49,2.2),.02,{bevel:0}),['glass',{color:'#4f9fbd',clear:.5,rough:.03}],0,2.6,0,[PI/2,0,0]);w.userData.keep=true;refs.pool=w;return refs}),R=g.userData.refs;
 g.userData.set=f=>{const s=Math.cbrt(Math.max(0,f)),e=edge/1.25;R.block.visible=f>.004;R.block.scale.set(e*mix(s,1,.12)*Math.min(1,f*9),Math.max(.01,e*s*mix(s,1,.1)),e*mix(s,1,.12)*Math.min(1,f*9));R.block.position.y=2.4+R.block.scale.y*.625;melt.value=.1+.75*(1-f);R.pool.position.y=2.42+1.9*(1-f)};g.userData.set(1);return g};
Object.assign(Rig.PARTS=Rig.PARTS||{},{
 bench:['Bench','A solid place to work.'],tieRods:['Tie rods','Four steel rods. They stand the vessel up and clamp the glass between the two flanges.'],
 basePlate:['Base plate','Steel. The flame heats the bottom of it, and the metal passes the heat up to the water by touch.'],
 lid:['Lid','Steel, with a gasket. It is what lets the vessel hold pressure or a vacuum.'],header:['Brass fittings','They join the gauge, the vent and the relief valve to the lid.'],
 gauge:['Pressure gauge','Reads the push inside compared with the air outside. Zero means the same as the room.'],
 ventBody:['Vent valve','Open, steam leaves as fast as it is made. Shut, pressure builds.'],ventValve:['Vent valve','Open, steam leaves as fast as it is made. Shut, pressure builds.'],
 reliefValve:['Relief valve','Opens by itself at the pressure on its tag, before the glass is in danger. Never plug it, cap it or tie it down.'],reliefPipe:['Relief pipe','Carries hot steam down to a place where it cannot burn anyone.'],
 thermometer:['Thermometer','Its bulb sits in the water. Red fluid climbs as it warms.'],burner:['Gas burner','Mixes gas with air and burns it with a clean blue flame.'],burnerKnob:['Burner valve','Sets how much gas gets through, so it sets how fast heat goes in.'],gasTap:['Gas tap','Shuts off gas to the bench.'],
 chart:['Chart','Draws temperature against the heat you have put in.'],lightMill:['Light mill','Four vanes in a bulb with almost no air. The black sides soak up more light and heat, and it turns.'],
 vacPump:['Vacuum pump','Pulls air and vapor out of the vessel, so the pressure inside drops.'],vacTap:['Vacuum tap','Opens the vessel to the pump.'],vacHose:['Vacuum hose','Stiff enough that it will not be crushed when the air is gone from inside.'],
 ice:['Ice','Sixteen cubes, one pound in all.'],water:['Water','One pound. That is about a pint.'],steam:['Space above the water','Air at first. Once the water boils, steam pushes the air out.'],glass:['Glass','Half an inch thick.'],
 iceTon:['One ton of ice','2,000 pounds. Melting it takes 288,000 Btu.']});
})();
