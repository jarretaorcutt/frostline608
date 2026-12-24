/* Rig gear: plumbing that the water machines share. Everything is in inches, for use inside Rig.gear or a group scaled to feet.
   const W=Rig.Gear.water;
   W.pipe(k,'copper',pts,r)            pipe with a fitting at every corner        W.flow(group,pts,r,{t0,t1})  water moving inside it
   W.body({ri,rf,y0,y1})               the water in a tank, in layers that show their temperature. set(layers), stir, rise
   W.flames(list,{h})                  burner flames, needs rig/fire.js. set({on,bad})               W.stream(pts,r)              falling water. set({on,t})
   W.expansion(k,part,name,x,y,z)      an expansion tank cut open. set(gallons)   W.ballValve, W.gauge         with parts that turn */
(function(){
'use strict';
const T=THREE,Rig=window.Rig,PI=Math.PI,{form,V}=Rig,G=Rig.Gear||(Rig.Gear={}),P=Rig.prints||(Rig.prints={}),U=Rig.clock,W=G.water||(G.water={});
const live=(m,o={})=>{m.userData={keep:true,flow:true,ghost:true,loose:true,...o};m.raycast=()=>{};return m},TONE='\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';
/* The same color scale the rest of the rig uses, as a strip a shader can read. */
let strip=null;const ramp=()=>{if(strip)return strip;const n=256,d=new Uint8Array(n*4),c=new T.Color();for(let i=0;i<n;i++){Rig.heat(i/(n-1)*230,c);d.set([c.r,c.g,c.b,1].map(v=>Math.round(Math.min(1,v)*255)),i*4)}strip=new T.DataTexture(d,n,1);strip.minFilter=strip.magFilter=T.LinearFilter;strip.needsUpdate=true;return strip};
const NOISE=`float h1(vec2 p){p=fract(p*vec2(127.1,311.7));p+=dot(p,p+34.5);return fract(p.x*p.y);}float nz(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1.,0.)),f.x),mix(h1(i+vec2(0.,1.)),h1(i+1.),f.x),f.y);}`;

/* What makes colored water look like water and not like paint or a heating bar: soft light at several depths that slides past itself as you move, bubbles with a bright rim, a darker heart, and glass at the edge.
   wLook(c,p,d,edge,go): c the temperature color, p the point in inches, d the way you look at it (in the same space), edge 0 in the middle to 1 at the wall, go how far the water has moved. */
const WATER=NOISE+`
float wNet(vec2 q){float a=nz(q*1.05),b=nz(q*vec2(2.1,1.7)+a*1.6);float w=1.-abs(nz(q*vec2(1.1,.8)+b*.6)-nz(q*vec2(.9,1.1)-a*.7));return .04+.27*w*w*smoothstep(.35,1.,w);}/* soft folds of light. A sharper line here reads as cracked glass */
vec4 wBub(vec2 q,float keep){vec2 i=floor(q),f=fract(q)-.5;float r=h1(i+3.7);if(r>keep)return vec4(0.);vec2 o=(vec2(h1(i+1.3),h1(i+8.1))-.5)*.55;float s=.10+.20*h1(i+5.9),l=length(f-o)/s;if(l>1.)return vec4(0.);float rim=smoothstep(.45,.92,l)*(1.-smoothstep(.92,1.,l)),spark=smoothstep(.34,.0,length((f-o)/s-vec2(-.34,.40)));return vec4(vec3(rim*.75+spark*1.15+.10),1.);}
vec3 wLook(vec3 c,vec3 p,vec3 d,float edge,vec3 go,float busy){
 vec2 way=d.xy/max(.35,abs(d.z));vec3 pale=mix(c,vec3(1.),.58);
 vec2 q0=vec2(p.x+p.z*.35,p.y),q1=q0+way*2.2,q2=q0+way*5.5;
 float n0=wNet(q0*vec2(.85,.42)-vec2(go.x,go.y)*.42),n1=wNet(q1*vec2(.62,.30)-vec2(go.x+3.,go.y*.8+7.)*.3),deep=nz(q2*vec2(.34,.22)-vec2(go.x,go.y*.6)*.2);
 vec3 o=c*(.20+.34*deep)+c*n1*.34+pale*n0*.40;
 vec4 b0=wBub(vec2(q0.x,q0.y-go.y)*2.3,busy*.34),b1=wBub(vec2(q1.x+5.,q1.y-go.y*.72)*1.7,busy*.30),b2=wBub(vec2(q2.x+9.,q2.y-go.y*.5)*1.3,busy*.26);
 o+=pale*(b2.rgb*.30+b1.rgb*.55)+mix(pale,vec3(1.),.5)*b0.rgb*.95;
 o*=1.-.42*smoothstep(.62,.98,edge);o+=pale*.55*smoothstep(.10,.0,abs(edge-.80))*(.55+.45*deep);
 return o;}
`;

/* ---------- pipe ---------- */
/** Pipe with real fittings: an elbow cup over each corner, and a collar where you ask for one. */
W.pipe=(k,mat,pts,r,o={})=>{
 const b=o.bend??r*1.5,fat=o.fat??1.17,Q=pts.map(p=>V(...p));k.tube(mat,pts,r,{bend:b,seg:o.seg||16,caps:o.caps});
 if(o.fit!==false)for(let i=1;i<Q.length-1;i++){const a=Q[i-1].clone().sub(Q[i]),c=Q[i+1].clone().sub(Q[i]),l=b+r*1.7;if(a.length()<l||c.length()<l)continue;const A=Q[i].clone().addScaledVector(a.normalize(),l),C=Q[i].clone().addScaledVector(c.normalize(),l);k.add(form.tube([A,Q[i],C],r*fat,{bend:b,seg:o.seg||16}),o.fitMat||mat);
  for(const [p,d] of [[A,a],[C,c]]){const m=k.add(form.sleeve(r*(fat+.06),r*.7,r*.2,{seg:18}),o.fitMat||mat);m.position.copy(p);m.quaternion.setFromUnitVectors(V(0,1,0),d)}}
 return k};
/** A tee or coupling body at a point on a run. `way` is the direction of the branch, if there is one. */
W.tee=(k,mat,x,y,z,r,axis='y',way)=>{k.cyl(mat,r*1.2,r*5,x,y,z,{axis,seg:18,bevel:r*.12});for(const s of [-1,1]){const d={x:[s,0,0],y:[0,s,0],z:[0,0,s]}[axis];k.cyl(mat,r*1.32,r*.8,x+d[0]*r*2.3,y+d[1]*r*2.3,z+d[2]*r*2.3,{axis,seg:18,bevel:r*.1})}
 if(way){const [a,b,c]=way,ax=a?'x':b?'y':'z';k.cyl(mat,r*1.2,r*2.6,x+a*r*1.6,y+b*r*1.6,z+c*r*1.6,{axis:ax,seg:18,bevel:r*.1});k.cyl(mat,r*1.32,r*.8,x+a*r*2.7,y+b*r*2.7,z+c*r*2.7,{axis:ax,seg:18,bevel:r*.1})}return k};
W.union=(k,mat,x,y,z,r,axis='y')=>{k.cyl(mat,r*1.75,r*1.5,x,y,z,{axis,seg:8,bevel:r*.12});for(const s of [-1,1]){const d={x:[s,0,0],y:[0,s,0],z:[0,0,s]}[axis];k.cyl(mat,r*1.35,r*1.3,x+d[0]*r*1.3,y+d[1]*r*1.3,z+d[2]*r*1.3,{axis,seg:6,bevel:r*.1})}return k};
/** Two-hole strap that holds a pipe to a wall behind it. */
W.strap=(k,x,y,z,r,axis='y')=>{const up=axis==='y',e=r*1.12+.28;k.add(new T.TorusGeometry(r*1.12,.09,6,16,PI),'galv',x,y,z,up?[PI/2,0,0]:[0,PI/2,PI/2]);for(const s of [-1,1]){k.box('galv',up?.62:.55,up?.55:.62,.07,x+(up?s*e:0),y+(up?0:s*e),z-r+.06,{r:.02,s:1});k.add(form.screw(.11),'steel',x+(up?s*e:0),y+(up?0:s*e),z-r+.09,[PI/2,0,0])}};
W.flow=(host,pts,r,o={})=>{const g=form.tube(pts,r*.84,{bend:o.bend??r*1.5,seg:o.seg||10,caps:false}),f=Rig.flow(g,{r:o.scale||r,length:g.userData.length,q0:0,q1:0,t0:60,t1:60,speed:0,...o});f.visible=false;host.add(f);return f};

/* ---------- the water in a tank ---------- */
/** Two skins: the far wall of water, which you see the colors on, and a thin near one that catches light like the side of a full glass. */
W.body=({ri=8.2,rf=2.05,y0=13,y1=55.5,dome=1.4,n=16,motes=300}={})=>{
 const data=new Uint8Array(n*4).fill(255),lay=new T.DataTexture(data,1,n);lay.minFilter=lay.magFilter=T.LinearFilter;lay.needsUpdate=true;
 const u={ramp:{value:ramp()},lay:{value:lay},rigT:U,y0:{value:y0},y1:{value:y1+dome},stir:{value:0},rise:{value:0},lift:{value:0},spin:{value:0},show:{value:1},px:{value:1}};
 const vs='varying vec3 vO,vN,vE;void main(){vO=position;vN=normalMatrix*normal;vec4 p=modelViewMatrix*vec4(position,1.);vE=-p.xyz;gl_Position=projectionMatrix*p;}';
 const head=`uniform sampler2D ramp,lay;uniform float rigT,y0,y1,stir,rise,show;varying vec3 vO,vN,vE;${NOISE}
 vec3 tint(float t){return texture2D(ramp,vec2(clamp(t/230.,.002,.998),.5)).rgb;}
 void main(){float h=(vO.y-y0)/(y1-y0),an=atan(vO.x,vO.z)*2.6,r=length(vO.xz);vec2 q=vec2(an+r*.2,vO.y*.17-rigT*.32*rise);
  float w=nz(q*1.1+vec2(rigT*.05,0.))-.5,w2=nz(q*vec2(2.6,3.1)-vec2(0.,rigT*(.10+.55*stir)))-.5,t=texture2D(lay,vec2(.5,clamp(h+(w*.07+w2*.045)*(.35+stir*.8+rise),.02,.98))).r*255.;
  vec3 c=tint(t);float f=abs(dot(normalize(vN),normalize(vE)));float ca=nz(vec2(an*2.3+w2*1.6,vO.y*.42+rigT*.16)),cb=nz(vec2(an*2.9-w*2.,vO.y*.36-rigT*.13)),net=.55*pow(1.-abs(ca-cb),3.6);`;
 const back=new T.ShaderMaterial({uniforms:u,side:T.BackSide,vertexShader:vs,fragmentShader:head+`vec3 k=c*(.30+.62*f)+c*net*.30+vec3(1.)*net*.05;gl_FragColor=vec4(k*show,1.);${TONE}}`});
 const front=new T.ShaderMaterial({uniforms:u,side:T.FrontSide,transparent:true,depthWrite:false,vertexShader:vs,fragmentShader:head+`float e=pow(1.-f,2.4);gl_FragColor=vec4(mix(c,vec3(1.),.28*e)*(1.+net*.7),(.10+.05*net+.62*e)*show);${TONE}}`});
 const g=form.lathe([[rf,y1+dome],[ri-2.2,y1+dome*.62,2],[ri,y1-.5,1.2],[ri,y0+.2,.5],[ri-1.6,y0+.35,.6],[rf,y0+dome]],{seg:72,fresh:true,steps:5}),group=new T.Group(),a=live(new T.Mesh(g,back)),b=live(new T.Mesh(g,front));b.renderOrder=5;a.renderOrder=-1;group.add(a,b);group.userData={keep:true};
 // Specks that ride the current: up beside the hot flue, across the top, and down the cooler wall.
 const pos=new Float32Array(motes*3),d=new Float32Array(motes*4),rnd=Rig.rng(12);for(let i=0;i<motes;i++)d.set([Math.sqrt(rnd())*.94+.03,rnd()*PI*2,rnd()*PI*2,rnd()],i*4);const pg=new T.BufferGeometry();pg.setAttribute('position',new T.BufferAttribute(pos,3));pg.setAttribute('d',new T.BufferAttribute(d,4));
 const pm=new T.ShaderMaterial({uniforms:{...u,ri:{value:ri-.25},rf:{value:rf+.2}},transparent:true,depthWrite:false,blending:T.AdditiveBlending,vertexShader:`attribute vec4 d;uniform sampler2D ramp,lay;uniform float ri,rf,y0,y1,spin,lift,rigT,show;varying vec4 c;void main(){float f=d.y+spin*(.75+.5*d.w),s=.5+.5*d.x*cos(f),e=.5-.5*d.x*sin(f);e=fract(e+lift*(.85+.3*d.w));float r=mix(rf,ri,s),a=d.z+sin(f*.5+d.w*9.)*.25;
  vec3 p=vec3(sin(a)*r,mix(y0+1.,y1-1.4,e),cos(a)*r);vec4 q=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*q;float t=texture2D(lay,vec2(.5,e)).r*255.;c=vec4(mix(texture2D(ramp,vec2(t/230.,.5)).rgb,vec3(1.),.55),smoothstep(0.,.05,e)*(1.-smoothstep(.95,1.,e))*show);gl_PointSize=clamp((.028+.022*d.w)*projectionMatrix[1][1]*420./-q.z,1.,7.);}`,
  fragmentShader:`varying vec4 c;void main(){float r=length(gl_PointCoord-.5)*2.;if(r>1.)discard;gl_FragColor=vec4(c.rgb,c.a*.6*pow(1.-r,1.4));${TONE}}`});
 const m=live(new T.Points(pg,pm),{shell:true});m.frustumCulled=false;m.renderOrder=6;group.add(m);
 group.userData.set=t=>{for(let i=0;i<n;i++)data[i*4]=Math.max(0,Math.min(255,Math.round(t[Math.min(t.length-1,Math.floor(i/n*t.length))])));lay.needsUpdate=true};
 group.userData.move=(dt,stir,rise)=>{u.stir.value+=(stir-u.stir.value)*Math.min(1,dt*2);u.rise.value+=(rise-u.rise.value)*Math.min(1,dt*3);u.spin.value+=dt*u.stir.value*1.1;u.lift.value+=dt*u.rise.value*.12};group.userData.u=u;return group};

/* ---------- fire ---------- */
/** Flames standing on a list of ports [x,y,z,size], drawn by Rig.flames in rig/fire.js. Blue and steady when the air is right. `bad` makes them long, soft and yellow. */
W.flames=(list,o={})=>{const h=(o.h||1.7)*1.25,r=(o.r||.3)*2.6,m=Rig.flames(list.map(p=>({at:p.slice(0,3),len:h*(p[3]||1),wide:r*(p[3]||1)})),{bright:o.bright??.8});m.userData.set=v=>{m.set({on:v.on,rich:v.bad});return m};return m};

/* ---------- water in the open ---------- */
/** A stream along a path. It breaks up a little on the way down, and it shows the color of its temperature. */
W.stream=(pts,r,o={})=>{
 const g=form.tube(pts,s=>r*(1-.22*Math.min(1,s/14)),{soft:o.soft!==false,steps:26,seg:12,caps:false}),u={rigT:U,on:{value:1},c:{value:new T.Color('#bfe6ff')},L:{value:g.userData.length}};
 const m=live(new T.Mesh(g,new T.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,side:T.DoubleSide,vertexShader:`uniform float rigT,L;varying vec2 k;varying vec3 n,e;${NOISE}void main(){k=uv;float s=uv.x/L,w=nz(vec2(uv.x*.9-rigT*9.,uv.y*5.))-.5;vec3 p=position+normal*w*${(r*.75).toFixed(3)}*smoothstep(.1,1.,s);vec4 q=modelViewMatrix*vec4(p,1.);e=-q.xyz;n=normalMatrix*normal;gl_Position=projectionMatrix*q;}`,
  fragmentShader:`uniform float rigT,on,L;uniform vec3 c;varying vec2 k;varying vec3 n,e;${NOISE}void main(){float f=abs(dot(normalize(n),normalize(e))),a=nz(vec2(k.x*.55-rigT*7.,k.y*9.)),b=nz(vec2(k.x*1.9-rigT*13.,k.y*16.)),glint=pow(max(a*b,0.)*1.9,3.),rim=pow(1.-f,1.7);if(k.x/L>on)discard;
   gl_FragColor=vec4(c*(.35+.5*a)+vec3(.9,.97,1.)*(glint*.8+rim*.55),clamp(.30+.5*rim+.5*glint+.2*a,0.,.92));${TONE}}`})),{shell:true});m.renderOrder=7;m.visible=false;
 m.userData.set=v=>{if(v.on!==undefined){u.on.value=v.on;m.visible=v.on>.01}if(v.t!==undefined)Rig.heat(v.t,u.c.value).lerp(new T.Color('#e4f5ff'),.45);return m};return m};

/** Separate drops along a path: round in front, a short thin tail behind, nothing in between. */
const dense=(S,gap)=>{const out=[S[0]];for(let i=1;i<S.length;i++){const a=S[i-1],b=S[i],n=Math.max(1,Math.ceil((b.d-a.d)/gap));for(let k=1;k<=n;k++)out.push(k===n?b:{p:a.p.clone().lerp(b.p,k/n),t:a.t.clone().lerp(b.t,k/n).normalize(),d:a.d+(b.d-a.d)*k/n})}return out};
W.drip=(pts,r,o={})=>{
 const g=form.tube(dense(form.route(pts,o.bend||1),o.step||.22),()=>1,{seg:10,caps:false}),u={rigT:U,on:{value:0},c:{value:new T.Color('#bfe6ff')},L:{value:g.userData.length},gap:{value:o.gap||5},go:{value:o.speed||16}};
 const m=live(new T.Mesh(g,new T.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,vertexShader:`uniform float rigT,L,on,gap,go;varying vec3 n,e;varying float b;float h(float x){return fract(sin(x*127.1)*43758.5);}void main(){float x=uv.x-rigT*go,i=floor(x/gap),f=x-i*gap-gap*(.3+.4*h(i)),l=.55+.5*h(i+4.);b=f>0.?sqrt(max(0.,1.-f*f/(l*l*.55))):pow(max(0.,1.+f/(l*2.4)),1.6);float w=${(r).toFixed(3)}*b*(.62+.4*h(i+9.))*on;vec3 p=position-normal*(1.-w);vec4 q=modelViewMatrix*vec4(p,1.);e=-q.xyz;n=normalMatrix*normal;gl_Position=projectionMatrix*q;}`,
  fragmentShader:`uniform vec3 c;varying vec3 n,e;varying float b;void main(){vec3 N=normalize(n);float f=abs(dot(N,normalize(e)));gl_FragColor=vec4(mix(c,vec3(1.),.35)*(.5+.5*f)+vec3(1.)*pow(max(0.,dot(N,normalize(vec3(-.4,.7,.6)))),18.)*1.4+c*pow(1.-f,2.),smoothstep(.02,.3,b)*(.5+.4*pow(1.-f,1.5)));${TONE}}`})),{shell:true});m.renderOrder=7;m.visible=false;
 m.userData.set=v=>{if(v.on!==undefined){u.on.value=v.on;m.visible=v.on>.01}if(v.t!==undefined)Rig.heat(v.t,u.c.value).lerp(new T.Color('#dff2fc'),.8);return m};return m};
/** A dark, shiny wet spot on a floor. It spreads as `on` goes from 0 to 1. */
W.puddle=(R,o={})=>{const g=new T.CircleGeometry(1,72).rotateX(-PI/2),p=g.attributes.position;for(let i=1;i<p.count;i++){const a=(i-1)/72*PI*2,k=R*(1+.13*Math.sin(a*3+1)+.08*Math.sin(a*5+2.4)+.05*Math.sin(a*9));p.setXYZ(i,Math.cos(a)*k,0,Math.sin(a)*k*(o.flat||.72))}const m=live(new T.Mesh(g,new T.MeshStandardMaterial({color:'#0a1116',roughness:.03,metalness:0,transparent:true,opacity:.72,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,envMapIntensity:1.6})),{shell:true});m.receiveShadow=true;m.visible=false;m.userData.set=v=>{m.visible=v>.02;m.scale.setScalar(.25+.75*Math.min(1,v))};return m};
/** Clear, colored water in a small vessel you can see into. Whatever stands in it still shows. */
W.clear=(pts,o={})=>{
 const g=form.lathe(pts,{seg:40,fresh:true,steps:4}),u={rigT:U,c:{value:new T.Color('#4cc4f2')},go:{value:0}},vs='varying vec3 o,n,e,d;void main(){o=position;d=position-(inverse(modelViewMatrix)*vec4(0.,0.,0.,1.)).xyz;vec4 p=modelViewMatrix*vec4(position,1.);e=-p.xyz;n=normalMatrix*normal;gl_Position=projectionMatrix*p;}',head=`uniform vec3 c;uniform float rigT,go;varying vec3 o,n,e,d;${WATER}void main(){float f=abs(dot(normalize(n),normalize(e)));vec3 q=vec3(o.x*2.2,o.y*2.2,o.z*2.2);`;
 const mk=(side,body)=>live(new T.Mesh(g,new T.ShaderMaterial({uniforms:u,side,transparent:true,depthWrite:false,vertexShader:vs,fragmentShader:head+body+TONE+'}'}))),back=mk(T.BackSide,'gl_FragColor=vec4(c*(.30+.34*f),.72);'),front=mk(T.FrontSide,'float net=wNet(q.xy*vec2(.8,.5)-vec2(go*2.,rigT*.1)),rim=pow(1.-f,2.);gl_FragColor=vec4(mix(c,vec3(1.),.35)*(.55+.6*net+.5*rim),.16+.30*net+.5*rim);');back.renderOrder=3;front.renderOrder=5;const k=new T.Group();k.userData={keep:true};k.add(back,front);
 k.userData.set=v=>{if(v.t!==undefined)Rig.heat(v.t,u.c.value);if(v.go!==undefined)u.go.value=v.go;return k};return k};
/** Round bubbles that cling to something: a list of points, each with its size. */
W.cling=(list,o={})=>{const u={on:{value:0},rigT:U},m=live(new T.InstancedMesh(new T.SphereGeometry(1,14,10),new T.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,vertexShader:'uniform float on,rigT;varying vec3 n,e;void main(){float k=fract(sin(float(gl_InstanceID)*12.9)*437.5),z=on*clamp(fract(rigT*(.10+.12*k)+k)*1.6,0.,1.);vec4 q=modelViewMatrix*instanceMatrix*vec4(position*z,1.);e=-q.xyz;n=normalMatrix*normal;gl_Position=projectionMatrix*q;}',fragmentShader:`varying vec3 n,e;void main(){vec3 N=normalize(n);float f=abs(dot(N,normalize(e)));gl_FragColor=vec4(vec3(1.)*(.7+pow(max(0.,dot(N,normalize(vec3(-.4,.7,.6)))),12.)),.14+.8*pow(1.-f,1.6)+.8*pow(max(0.,dot(N,normalize(vec3(-.4,.7,.6)))),12.));${TONE}}`}),list.length),{shell:true}),M=new T.Matrix4();list.forEach(([x,y,z,r],i)=>m.setMatrixAt(i,M.makeScale(r,r,r).setPosition(x,y,z)));m.renderOrder=6;m.frustumCulled=false;m.visible=false;m.userData.set=v=>{u.on.value=v;m.visible=v>.02};return m};

/* ---------- expansion tank ---------- */
P.exTank=(size,charge)=>Rig.print(420,300,(g,w,h)=>{g.fillStyle='#f3f5f4';g.fillRect(0,0,w,h);g.fillStyle='#1c5f9e';g.fillRect(0,0,w,34);g.fillStyle='#14191d';g.font='900 78px Inter,Arial,sans-serif';g.fillText(charge,26,132);g.font='700 44px Inter,Arial,sans-serif';g.fillText(size,28,200);g.strokeStyle='#14191d';g.lineWidth=7;g.beginPath();g.arc(330,206,58,0,7);g.stroke();g.fillStyle='#39b6ea';g.beginPath();g.arc(330,206,54,PI,0);g.fill();g.lineWidth=9;g.beginPath();g.moveTo(272,206);g.quadraticCurveTo(330,236,388,206);g.stroke()});
/** A steel tank with a rubber diaphragm. Water comes in at the pipe end and pushes it into the air. It hangs below its pipe; `up` stands it above. */
W.expansion=(k,part,name,x,y,z,o={})=>{
 const R=o.R||4,H=o.H||12.5,s=o.up?-1:1,turn=o.face||0,open=1.95,ex=part(name,x,y,z,o.up?[PI,0,0]:undefined),a0=turn+open/2,arc=PI*2-open,c=o.color||'#9fb2bd',ri=R-.13,yc=-1.3-H/2,top=-1.5,bot=-1.3-H+.2,dome=H*.2;
 const out=[[0,top+.2],[R*.55,top+.05,R*.3],[R,top-dome,R*.45],[R,bot+dome,R*.45],[R*.55,bot-.05,R*.3],[0,bot-.2]],inn=[[0,bot],[R*.53,bot+.12,R*.3],[ri,bot+dome,R*.42],[ri,top-dome,R*.42],[R*.53,top-.1,R*.3],[0,top]];
 ex.lathe(['paint',{color:c}],out,0,0,0,{seg:48,from:a0,arc,steps:6});ex.lathe(['paint',{color:'#5d6a72',rough:.6}],inn,0,0,0,{seg:48,from:a0,arc,steps:6});for(const f of [a0,a0+arc])ex.add(form.section([...out,...inn],f),['steel',{side:T.DoubleSide}]);
 ex.ring(['paint',{color:c}],R+.02,.13,0,yc,0,{thin:8});ex.cyl('steel',.62,1.6,0,-.75,0,{seg:20});ex.cyl('steel',.86,.5,0,-1.45,0,{seg:6,bevel:.05});ex.cyl('brass',.2,.7,0,bot-.45,0,{seg:12});ex.cyl(['plastic',{color:'#15181a'}],.27,.5,0,bot-.85,0,{seg:14,bevel:.08});
 const lab=new T.CylinderGeometry(R+.015,R+.015,3.1,24,1,true,a0+.35,4.4/R);ex.add(lab,P.exTank(o.size||'2 GAL',o.charge||'60 PSI'),0,yc-2.3+(o.up?0:0),0);
 // The diaphragm, the water on one side of it and the air on the other
 const rubber=new T.Mesh(form.lathe([[0,0],[1,0]],{fresh:true}),Rig.skin('rubber',{color:'#1b1e21',rough:.55,side:T.DoubleSide})),wet=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{rigT:U,c:{value:new T.Color('#4cc4f2')},R:{value:ri}},vertexShader:'varying vec3 o,n,e,d;void main(){o=position;d=position-(inverse(modelViewMatrix)*vec4(0.,0.,0.,1.)).xyz;vec4 p=modelViewMatrix*vec4(position,1.);e=-p.xyz;n=normalMatrix*normal;gl_Position=projectionMatrix*p;}',fragmentShader:`uniform vec3 c;uniform float rigT,R;varying vec3 o,n,e,d;${WATER}void main(){float f=abs(dot(normalize(n),normalize(e)));vec3 k=wLook(c,vec3(o.x,o.y,o.z),normalize(d),0.,vec3(rigT*.10,rigT*.16,0.),.22);float rim=pow(1.-f,2.2);gl_FragColor=vec4(k*1.35+c*.10+mix(c,vec3(1.),.6)*rim*.55,.86+.12*rim);${TONE}}`}),water=live(new T.Mesh(rubber.geometry,wet)),N=54,ap=new Float32Array(N*3),rnd=Rig.rng(4),seed=Array.from({length:N},()=>[Math.sqrt(rnd()),rnd()*PI*2,rnd()]);
 rubber.userData={keep:true};water.renderOrder=4;const ag=new T.BufferGeometry();ag.setAttribute('position',new T.BufferAttribute(ap,3));const air=live(new T.Points(ag,new T.PointsMaterial({color:'#dff1fa',size:.035,transparent:true,opacity:.85,depthWrite:false})),{shell:true});ex.group.add(rubber,water,air);ex.group.userData.keep=true;
 const reach=H/2-dome*.62-.35,edge=yc,at=r=>1-Math.pow(r/ri,2);let was=-9;
 /** 0 is all air. 1 is as far as the diaphragm goes. */
 const set=f=>{f=Math.max(0,Math.min(1,f));if(Math.abs(f-was)<.002)return;was=f;const A=reach*(1-2*f)*.96,row=[];for(let i=0;i<=9;i++){const r=ri*(1-i/9);row.push([r,edge+A*Math.pow(at(r),.72)])}
  const old=rubber.geometry;rubber.geometry=form.lathe(row.slice().reverse(),{seg:40,fresh:true,steps:1});old.dispose();
  water.geometry!==old&&water.geometry.dispose();water.geometry=form.lathe([[0,top-.12],[R*.5,top-.22,R*.3],[ri-.06,top-dome,R*.4],[ri-.06,edge],...row.slice(1,-1).map(([r,y])=>[Math.max(.01,r-.06),y+.09]),[0,row.at(-1)[1]+.09]],{seg:36,fresh:true,steps:4});
  seed.forEach(([q,an,v],i)=>{const r=q*(ri-.5),hi=edge+A*Math.pow(at(r),.72)-.25,lo=bot+dome*Math.pow(r/ri,2.4)+.25,yy=lo+(hi-lo)*v;ap.set([Math.sin(an)*r,yy,Math.cos(an)*r],i*3)});ag.attributes.position.needsUpdate=true};
 set(o.fill||0);ex.group.userData.set=set;ex.group.userData.warm=t=>Rig.heat(t,wet.uniforms.c.value);ex.group.userData.eye=[0,yc,0];return ex};

/* ---------- valves and gauges ---------- */
/** Room for a finger. A box nobody sees that belongs to the part it is in, so a small valve is as easy to tap as a big one. It sits on the layer the stage uses for things that can be tapped but not seen. */
const NOINK=new T.MeshBasicMaterial({visible:false});
W.pad=(k,w,h,d,x=0,y=0,z=0)=>{const m=new T.Mesh(new T.BoxGeometry(w,h,d),NOINK);m.position.set(x,y,z);m.layers.set(25);m.userData={keep:true,flow:true,loose:true};k.group.add(m);return m};
/** A brass ball valve on a run along `axis`. userData.handle is its lever: in line with the pipe is open, a quarter turn across it is shut. */
W.ballValve=(k,part,name,x,y,z,r,axis='y',o={})=>{const b=part(name,x,y,z,axis==='x'?[0,0,-PI/2]:axis==='z'?[PI/2,0,0]:undefined);if(o.turn)b.group.rotation.y+=o.turn;b.cyl(o.mat||'brass',r*1.75,r*3.4,0,0,0,{seg:28,bevel:r*.5});for(const s of [-1,1])b.cyl(o.mat||'brass',r*1.62,r*1.5,0,s*r*2.3,0,{seg:6,bevel:r*.1});b.cyl(o.mat||'brass',r*.75,r*1.6,0,0,r*1.9,{axis:'z',seg:16});
 const h=b.at(0,0,r*2.7);h.group.userData.keep=true;b.group.userData.handle=h.group;b.group.userData.eye=[0,r*1.6,r*2.7];h.cyl('steel',r*.45,r*.5,0,0,0,{axis:'z',seg:6,bevel:.03});h.box('steel',r*1.5,r*4.4,.13,0,r*1.5,r*.12,{r:.05});h.box(['rubber',{color:o.color||'#c8322b',rough:.5}],r*1.75,r*4.6,.32,0,r*4.6,r*.14,{r:.14});W.pad(b,3.6,6.4,4,0,1,.9);return b};
/** A round gauge face. `red` marks a limit, `green` a normal range. */
P.face=(max,step,unit,o={})=>Rig.print(512,512,(g,w)=>{const c=w/2,R=w*.47,ang=v=>-1.25*PI+PI*1.5*v/max;g.fillStyle='#fbfcfa';g.beginPath();g.arc(c,c,w/2,0,7);g.fill();g.textAlign='center';g.textBaseline='middle';
 if(o.green){g.strokeStyle='#2ba36a';g.lineWidth=20;g.beginPath();g.arc(c,c,R-12,ang(o.green[0]),ang(o.green[1]));g.stroke()}if(o.red!==undefined){g.strokeStyle='#d8261c';g.lineWidth=20;g.beginPath();g.arc(c,c,R-12,ang(o.red),ang(max));g.stroke()}
 for(let v=0;v<=max+1e-6;v+=step/5){const big=Math.abs(v/step-Math.round(v/step))<1e-6,f=ang(v);g.strokeStyle='#15191c';g.lineWidth=big?6:3;g.beginPath();g.moveTo(c+Math.cos(f)*(R-22),c+Math.sin(f)*(R-22));g.lineTo(c+Math.cos(f)*(R-(big?56:40)),c+Math.sin(f)*(R-(big?56:40)));g.stroke();if(big){g.fillStyle='#111';g.font='700 38px Inter,Arial,sans-serif';g.fillText(Math.round(v),c+Math.cos(f)*(R-88),c+Math.sin(f)*(R-88))}}
 g.fillStyle='#111';g.font='800 34px Inter,Arial,sans-serif';g.fillText(unit,c,c+86);g.textAlign='left';g.textBaseline='alphabetic'},{roughness:.5});
W.gauge=(k,part,name,x,y,z,o={})=>{const r=o.r||1.35,max=o.max||200,q=part(name,x,y,z,o.rot);q.cyl(['enamel',{color:'#17191c'}],r,.75,0,0,0,{axis:'z',seg:40,bevel:.1});q.add(new T.TorusGeometry(r*.965,.08,8,44),'chrome',0,0,.36);q.add(new T.CircleGeometry(r*.93,44),P.face(max,o.step||50,o.unit||'psi',o),0,0,.386).castShadow=false;if(o.stem!==false){q.cyl('brass',.22,.9,0,-r-.35,0,{seg:14});q.cyl('brass',.36,.42,0,-r-.45,0,{seg:6,bevel:.04})}
 const nd=q.at(0,0,.45);nd.group.userData.keep=true;nd.add(form.plate([[-.05*r,-.26*r],[.05*r,-.26*r],[.014*r,.76*r],[-.014*r,.76*r]],.03,{bevel:0}),['plastic',{color:'#d8261c'}]);nd.cyl('chrome',.09*r,.1,0,0,.02,{axis:'z',seg:14});q.cyl('glass',r*.93,.04,0,0,.6,{axis:'z',seg:40});
 q.group.userData.set=v=>{nd.group.rotation.z=.75*PI-PI*1.5*Math.max(0,Math.min(1.03,v/max))};q.group.userData.set(0);return q};
Object.assign(W,{live,ramp,NOISE,WATER,TONE});
Object.assign(Rig.PARTS=Rig.PARTS||{},{expansionTank:['Expansion tank','A cushion of air behind a rubber diaphragm. Water that grows as it warms pushes in here instead of raising the pressure.']});
})();
