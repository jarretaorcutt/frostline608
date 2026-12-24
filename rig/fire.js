/* The rig: gas flames, steam and smoke, and heat that crosses a gap as light. All of it lights itself, and none of it can be tapped.

   const f=Rig.flames([{at:[0,5,0],dir:[0,1,0],len:2,wide:.5},...]);   one flame for each port, in the space of whatever you add it to
   f.set({on:0..1,rich:0..1,lift:0..1});     how high, how short of air (0 clean blue, 1 lazy yellow), and how far it stands off the port
   const s=Rig.plume({at:[0,0,0],dir:[0,1,0],len:8,wide:3,n:60,gap:.1});   steam or smoke. gap is the clear part before it turns white
   s.set({on:0..1,color:'#fff',len,push});   amount, and how fast it is thrown
   const r=Rig.rays({from:[[x,y,z],...],to:[[x,y,z],...]}); r.set({on:0..1});   dashes that fly straight, for radiant heat */
(function(){
'use strict';
const T=THREE,Rig=window.Rig,V=Rig.V,U=Rig.clock,GHOST={keep:true,flow:true,ghost:true,loose:true,shell:true};
const mute=(m,o)=>{m.userData={...GHOST};m.raycast=()=>{};m.frustumCulled=false;m.renderOrder=o;return m};
const END='\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}';

/* ---------- flames ---------- */
/* A clean gas flame has a sharp blue cone where the gas meets the air it came with, inside a pale outer cone that burns the rest.
   The cone is a thin burning skin with unburned gas inside, so it is brightest along its edge and at its tip, and clear in the middle.
   Short of air, the cone grows long and soft and the tips turn orange. Starved, the soot glows yellow and the flame is tall and lazy. */
Rig.flames=(list,o={})=>{
 const g=new T.InstancedBufferGeometry(),a=[],d=[],s=[];list.forEach((f,i)=>{a.push(...f.at);d.push(...V(...(f.dir||[0,1,0])).normalize().toArray());s.push(f.len||1,f.wide||.4,(i*.618)%1,f.delay||0)});
 g.setAttribute('position',new T.Float32BufferAttribute([-1,0,0,1,0,0,1,1,0,-1,1,0],3));g.setIndex([0,1,2,0,2,3]);g.setAttribute('a',new T.InstancedBufferAttribute(new Float32Array(a),3));g.setAttribute('d',new T.InstancedBufferAttribute(new Float32Array(d),3));g.setAttribute('s',new T.InstancedBufferAttribute(new Float32Array(s),4));g.instanceCount=list.length;
 const u={rigT:U,rigA:{value:Rig.noise()[0]},on:{value:0},rich:{value:0},lift:{value:0},k:{value:o.bright??1}};
 const m=new T.Mesh(g,new T.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,
  vertexShader:`attribute vec3 a,d;attribute vec4 s;uniform float rigT,on,rich,lift;varying vec2 q;varying float seed,end,up;
  void main(){float l=clamp((on-s.w*.6)/(1.-s.w*.6+.001),0.,1.);seed=s.z;up=l;float beat=1.+(.05+.12*rich)*sin(rigT*(19.-11.*rich)+s.z*40.)+(.03+.1*rich)*sin(rigT*(31.-17.*rich)+s.z*17.);
   float k=length(modelViewMatrix[0].xyz),len=s.x*l*beat*(1.+rich*.75)*k,w=s.y*(.62+.38*l)*(1.+rich*.5)*k;vec4 p=modelViewMatrix*vec4(a+d*s.x*lift*.16,1.);vec3 ax=normalize((modelViewMatrix*vec4(d,0.)).xyz),e=normalize(-p.xyz),side=normalize(cross(ax,e)+vec3(1e-4,0.,0.));
   // Seen from the end, a flame is a round glow and not a line.
   end=smoothstep(.72,.97,abs(dot(ax,e)));vec3 along=normalize(cross(e,side));if(dot(along,ax)<0.)along=-along;
   // A clean flame is slim and pointed, so its card is too: less of the picture to work out.
   float px=position.x*mix(1.,mix(.72,.40,position.y),(1.-end)*(1.-smoothstep(.0,.25,rich)));q=vec2(px,position.y);
   vec3 a1=p.xyz+ax*len*position.y+side*px*w,b1=p.xyz+ax*len*.4+side*px*w*.8+along*(position.y*2.-1.)*w*.8;p.xyz=mix(a1,b1,end);gl_Position=projectionMatrix*p;}`,
  fragmentShader:`uniform sampler2D rigA;uniform float rigT,rich,k;varying vec2 q;varying float seed,end,up;float hump(float x){x=max(0.,1.-x*x*.4);return x*x;}
  void main(){if(up<.01)discard;float y=q.y,n=texture2D(rigA,vec2(seed*3.1+q.x*.05,y*.45-rigT*(1.5-.7*rich)+seed)).b-.5,x=q.x+n*(.18+1.1*rich)*y;
   float L=.44+.16*min(rich*2.,1.),y1=y/L,c=clamp(1.-y1,0.,1.),wi=.33*sqrt(c)*(1.-.18*y1*y1)+.012,e=abs(x),in1=smoothstep(wi+.045,wi-.03,e)*smoothstep(1.04,.95,y1),skin=hump((e-wi+.035)*(17.-9.*min(rich*2.,1.)))*smoothstep(1.06,.96,y1),tip=hump((y1-.90)*5.5)*hump(e*9.);
   float W=(.40+.26*smoothstep(0.,.34,y))*pow(max(1.-pow(y,1.7),0.),.8),veil=smoothstep(W,W*.35,e)*(1.-smoothstep(.35,1.,y))*smoothstep(0.,.10,y),hem=hump((e-W*.80)*8.)*(1.-smoothstep(.25,.9,y))*smoothstep(0.,.10,y);
   vec3 blue=(vec3(.10,.62,1.75)*skin*.78+vec3(.22,.95,1.9)*tip*.75+vec3(.03,.28,.95)*in1*.62)*(.35+.65*smoothstep(0.,.10,y))+vec3(.13,.20,.86)*veil*.34+vec3(.16,.16,.70)*hem*.13;
   // The first sign of too little air: orange at the tips
   blue+=vec3(1.5,.52,.10)*smoothstep(.10,.40,rich)*smoothstep(W*.8,0.,e)*smoothstep(.40,.72,y)*(1.-smoothstep(.72,1.,y))*.9;
   float w2=.62*pow(max(1.-y,0.),.6)*smoothstep(-.05,.22,y),b2=smoothstep(w2,w2*.1,e+n*.3);vec3 gold=mix(vec3(1.9,1.0,.24),vec3(1.35,.32,.05),smoothstep(.25,.9,y+e*.5))*b2*(.55+.45*smoothstep(.05,.35,y))*(1.-smoothstep(.68,1.,y))+vec3(.08,.26,1.)*smoothstep(.26,.0,y)*smoothstep(.5,.1,e)*.6*smoothstep(0.,.05,y);
   vec3 c1=mix(blue,gold,smoothstep(.40,.90,rich));float r=length(vec2(q.x,q.y*2.-1.));vec3 c2=mix(vec3(.16,.6,1.9)*(exp(-pow((r-.42)*7.,2.))+.35*smoothstep(1.,.1,r)),vec3(2.,.9,.2)*smoothstep(1.,.1,r),smoothstep(.30,.90,rich));
   gl_FragColor=vec4(mix(c1,c2,end)*k*smoothstep(0.,.15,up),1.);${END}`}));
 mute(m,6);m.set=v=>{for(const p of ['on','rich','lift'])if(v[p]!==undefined)u[p].value=v[p];if(v.bright!==undefined)u.k.value=v.bright;m.visible=u.on.value>.004;return m};m.now=()=>u.on.value;return m.set(o)};

/* ---------- steam and smoke ---------- */
Rig.plume=(o={})=>{
 const {at=[0,0,0],dir=[0,1,0],n=70,seed=3}=o,rnd=Rig.rng(seed),d=V(...dir).normalize(),pos=[],s=[];for(let i=0;i<n;i++){pos.push(0,0,0);s.push((i+rnd()*.7)/n,rnd()*6.283,.35+rnd()*.65,rnd())}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('s',new T.Float32BufferAttribute(s,4));
 const u={rigT:U,rigA:{value:Rig.noise()[0]},vh:{value:800},at:{value:V(...at)},dir:{value:d},len:{value:o.len??6},wide:{value:o.wide??2.4},big:{value:o.size??1.5},gap:{value:o.gap??.06},life:{value:o.life??2.6},on:{value:1},push:{value:o.push??0},a:{value:o.alpha??.3},c:{value:new T.Color(o.color||'#e9f2f7')},rise:{value:o.rise??.35}};
 const m=new T.Points(g,new T.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,vertexShader:`attribute vec4 s;uniform float rigT,vh,len,wide,big,life,on,push,rise,gap;uniform vec3 at,dir;varying float k,r,show;varying vec2 sp;
  void main(){float f=fract(rigT/life*(.8+.4*s.w)+s.x),z=mix(f,1.-pow(1.-f,3.),push);k=f;show=step(s.w*.999,on)*smoothstep(gap,gap+.12,z);vec3 a=normalize(abs(dir.y)<.9?cross(dir,vec3(0.,1.,0.)):vec3(1.,0.,0.)),b=cross(dir,a);
   float w=wide*(.1+.9*pow(z,.8))*.5*s.z;vec3 p=at+dir*len*z+(a*cos(s.y+f*1.7)+b*sin(s.y+f*1.7))*w;p.y+=rise*len*z*z;r=s.y;sp=vec2(cos(s.y),sin(s.y));vec4 q=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*q;gl_PointSize=min(900.,big*(.28+1.1*pow(z,.7))*length(modelViewMatrix[0].xyz)*projectionMatrix[1][1]*vh*.5/-q.z);if(show<.01)gl_Position=vec4(2.,2.,2.,1.);}`,
  fragmentShader:`uniform sampler2D rigA;uniform vec3 c;uniform float a,rigT;varying float k,r,show;varying vec2 sp;
  void main(){vec2 p=gl_PointCoord*2.-1.;p.y=-p.y;float d=length(p);if(d>1.)discard;vec2 q=vec2(p.x*sp.x-p.y*sp.y,p.x*sp.y+p.y*sp.x);float n=texture2D(rigA,q*.16+r+k*.1).b*.62+texture2D(rigA,q*.37-r).b*.38,m=smoothstep(1.,.15,d+(.5-n)*1.5);
   // Lit from above, with a soft dark belly
   float l=.62+.38*smoothstep(-.8,.7,p.y+(n-.5)*1.4);gl_FragColor=vec4(c*l,a*m*show*(1.-smoothstep(.45,1.,k)));${END}`}));
 mute(m,8);Rig.dots(m,u);m.set=v=>{for(const p of ['on','len','wide','push','life','gap','rise'])if(v[p]!==undefined)u[p].value=v[p];if(v.size!==undefined)u.big.value=v.size;if(v.alpha!==undefined)u.a.value=v.alpha;if(v.color)u.c.value.set(v.color);if(v.at)u.at.value.set(...v.at);if(v.dir)u.dir.value.set(...v.dir).normalize();m.visible=u.on.value>.004;return m};return m.set({on:o.on??0})};

/* ---------- heat as light ---------- */
Rig.rays=(o={})=>{
 const {from,to,n=26,seed=4}=o,rnd=Rig.rng(seed),pos=[],way=[],d=[],idx=[],pick=l=>l[Math.floor(rnd()*l.length)],S=14;
 for(let k=0;k<n;k++){const a=V(...pick(from)),b=V(...pick(to)),t=b.clone().sub(a),ph=rnd(),at=pos.length/3,up=V(0,1,0).cross(t).normalize().cross(t).normalize();for(let i=0;i<=S;i++){const f=i/S,p=a.clone().addScaledVector(t,f).addScaledVector(up,Math.sin(f*t.length()*(o.wave??3.2))*(o.amp??.06));for(const e of [-1,1]){pos.push(...p.toArray());way.push(...t.toArray());d.push(f,e,ph)}if(i<S){const c=at+i*2;idx.push(c,c+1,c+2,c+1,c+3,c+2)}}}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('way',new T.Float32BufferAttribute(way,3));g.setAttribute('d',new T.Float32BufferAttribute(d,3));g.setIndex(idx);
 const u={rigT:U,on:{value:0},w:{value:o.size??.006},c:{value:new T.Color(o.color||'#ff7a35')}};
 const m=new T.Mesh(g,new T.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,vertexShader:'attribute vec3 way,d;uniform float w;varying vec3 k;void main(){k=d;vec4 p=modelViewMatrix*vec4(position,1.);vec3 t=normalize((modelViewMatrix*vec4(way,0.)).xyz);p.xyz+=normalize(cross(t,normalize(p.xyz)))*d.y*w;gl_Position=projectionMatrix*p;}',
  fragmentShader:`uniform float rigT,on;uniform vec3 c;varying vec3 k;void main(){float s=fract(k.x*.9-rigT*.9-k.z),t=smoothstep(0.,.1,s)*(1.-smoothstep(.22,.4,s)),e=1.-k.y*k.y;gl_FragColor=vec4(c*1.7,t*e*on*smoothstep(0.,.12,k.x)*(1.-smoothstep(.9,1.,k.x)));${END}`}));
 mute(m,7);m.set=v=>{if(v.on!==undefined)u.on.value=v.on;m.visible=u.on.value>.004;return m};return m.set({on:o.on??0})};
})();
