/* Rig gear: somewhere for the three big machines to stand. Load it after place.js, then call Rig.place(rig,NAME) once the machine is on the stage.

   Rig.place(rig,'city')      a plant room and its tower yard, with downtown behind them as the lights come on. For gear/chiller.js.

   The rules are the ones in rig/place.js: scenery is only a backdrop, nobody can tap it, and what comes between you and the machine fades away.
   Places are in inches, the same as the machine. Every fixed thing is poured into a few big meshes. */
(function(){
'use strict';
const T=THREE,Rig=window.Rig,PI=Math.PI,{form,V,mix,clamp,pile,rng}=Rig,{dress,lampSet,pileMat,plainMat,OUT}=Rig._place,F=n=>n/12;
const canvas=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return[c,c.getContext('2d')]},memo=new Map(),once=(k,f)=>{if(!memo.has(k))memo.set(k,f());return memo.get(k)};
const small=()=>Math.min(screen.width||1000,screen.height||1000)<700||(navigator.hardwareConcurrency||4)<4;

/* ---------- what every place starts from ---------- */
/** hub: [x,z,half its length] of what you came to see. pool: how far its light reaches, where it ends, what is left out there. deep: where the haze starts and ends, in feet. */
function stage(look,o){
 const L=lampSet(),root=new T.Group(),P={L,pieces:[],group:root};root.scale.setScalar(1/12);P.look={...look,around:(r,k)=>globe(r,k,P)};
 L.uHub.value.set(F(o.hub[0]),F(o.hub[2]),F(o.hub[1]));L.uPool.value.set(...o.pool);L.uDeep.value.set(...o.deep);L.uHaze.value.set(o.haze);
 /** One piece: a mesh or two, and the box it fills, so it can step out of the way. */
 const piece=(name,box,...m)=>{const g=new T.Group();g.name=name;for(const x of m)if(x)g.add(x);root.add(g);P.pieces.push({name,g,box,k:0,want:0});return g};
 const lamp=(i,x,y,z,color,k,fade)=>{L.uLp.value[i].set(F(x),F(y),F(z),fade);const c=new T.Color(color).multiplyScalar(k);L.uLc.value[i].set(c.r,c.g,c.b)};
 return{P,L,piece,lamp,mat:()=>pileMat(L)}}
/** What shiny things reflect: the sky, the skyline, a ground, and a few soft lights. */
function globe(renderer,look,P){
 const s=new T.Scene(),pm=new T.PMREMGenerator(renderer),dome=P.rig.dome,home=dome.parent,u=dome.material.uniforms.dim,was=u.value,own=[];u.value=0;s.add(dome);
 const put=(m,x,y,z,k)=>{m.position.set(x,y,z);m.renderOrder=k;s.add(m);own.push(m);return m};put(new T.Mesh(new T.CircleGeometry(40,40).rotateX(-PI/2),new T.MeshBasicMaterial({color:look.under||'#20262c'})),0,-1.8,0,1);
 for(const [c,i,x,y,z,w,h] of look.boxes||[])put(new T.Mesh(new T.PlaneGeometry(w,h),new T.ShaderMaterial({side:T.DoubleSide,uniforms:{c:{value:new T.Color(c).multiplyScalar(i)}},vertexShader:'varying vec2 q;void main(){q=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform vec3 c;varying vec2 q;void main(){vec2 e=smoothstep(1.,.62,abs(q));gl_FragColor=vec4(c*e.x*e.y,1.);}',transparent:true,blending:T.AdditiveBlending,depthWrite:false,depthTest:false})),x,y,z,5).lookAt(0,0,0);
 const t=pm.fromScene(s,.012,.05,90).texture;pm.dispose();for(const m of own){m.geometry.dispose();m.material.dispose()}u.value=was;home?.add(dome);return t}
/** The picture for a machine with no graphics chip: one tone, lit at the corners. */
const flatly=(L,m,tone)=>{m.userData.plain=plainMat(L,`attribute vec3 color;varying vec3 vC;void main(){vec4 w=modelMatrix*vec4(position,1.);vec3 n=normalize(mat3(modelMatrix)*normal);vC=rigAir(color*${tone}*plainLight(w.xyz,n),w.xyz);gl_Position=projectionMatrix*viewMatrix*w;}`,`varying vec3 vC;void main(){gl_FragColor=vec4(vC,1.);${OUT}}`);return m};
/** Ground worked out in the shader. `body` sets gC (color), gR (how dull) and gN (slope along x and z) from p, the place in feet. */
function land(L,key,body,more={}){
 return flatly(L,dress(new T.MeshStandardMaterial({roughness:1,metalness:0,vertexColors:true,envMapIntensity:more.shine??.9}),L,s=>{s.uniforms.rigA={value:Rig.noise()[0]};Object.assign(s.uniforms,more.uniforms||{});
  s.fragmentShader='uniform sampler2D rigA;'+(more.head||'')+'vec3 gC;float gR;vec2 gN;\n'+s.fragmentShader.replace('#include <map_fragment>',`{vec2 p=vW.xz;gC=vec3(.1);gR=.9;gN=vec2(0.);${body}}diffuseColor.rgb=gC;`)
   .replace('#include <roughnessmap_fragment>','float roughnessFactor=clamp(gR,.04,1.);').replace('#include <lights_fragment_end>','#include <lights_fragment_end>\nreflectedLight.directSpecular*=.06;').replace('vec3 rigN=vNw;','vec3 rigN=normalize(vec3(-gN.x,1.,-gN.y));normal=normalize(mat3(viewMatrix)*rigN);')},'land'+key),more.plain||'vec3(.13,.135,.145)')}
/** Brick laid in half bond, its color taken from each corner. From far away it settles into one tone, so it never shimmers. */
const bricks=(L,o={})=>flatly(L,dress(new T.MeshStandardMaterial({vertexColors:true,roughness:.9,metalness:0,envMapIntensity:.6}),L,s=>{s.uniforms.rigA={value:Rig.noise()[0]};
 s.fragmentShader='uniform sampler2D rigA;vec2 bT;float bM;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
  {vec2 p=vec2(abs(vNw.x)>.6?vW.z:vW.x,abs(vNw.y)>.6?vW.z:vW.y),b=p/vec2(${(o.long||.6667).toFixed(4)},${(o.tall||.2222).toFixed(4)});b.x+=mod(floor(b.y),2.)*.5;vec2 i=floor(b),f=fract(b),w=fwidth(b),e=min(f,1.-f);float near=1.-smoothstep(.2,.8,max(w.x,w.y));
  float m=min(smoothstep(.018,.03+w.x,e.x),smoothstep(.05,.085+w.y,e.y)),h=fract(sin(dot(i,vec2(12.98,78.23)))*43758.5),big=texture2D(rigA,p*.06).b,fine=texture2D(rigA,p*2.1).b;bM=mix(1.,m,near);bT=(step(.5,f)*2.-1.)*(1.-smoothstep(vec2(.03,.08),vec2(.09,.2),e))*near;
  diffuseColor.rgb*=mix(1.,.62+.62*h,near*.8)*(.72+.56*big)*(.8+.4*fine);diffuseColor.rgb=mix(diffuseColor.rgb*.35+vec3(${o.joint||'.10,.095,.09'}),diffuseColor.rgb,bM);}`)
  .replace('vec3 rigN=vNw;','vec3 rigN=normalize(vNw+(abs(vNw.x)>.6?vec3(0.,bT.y,bT.x):abs(vNw.y)>.6?vec3(bT.x,0.,bT.y):vec3(bT.x,bT.y,0.))*.3);normal=normalize(mat3(viewMatrix)*rigN);')},'brick'+(o.long||0)+(o.tall||0)+(o.joint||'')),'.8');
/** Eight rooms seen through a window at the end of the day: two dark, six with the lights on. */
const offices=()=>once('offices',()=>{const N=256,[c,g]=canvas(N*4,N*2),r=rng(8),q=(a,b,d,e,f,h,i,j,col)=>{g.fillStyle=col;g.beginPath();g.moveTo(a,b);g.lineTo(d,e);g.lineTo(f,h);g.lineTo(i,j);g.fill()};
 for(let n=0;n<8;n++){const x=n%4*N,y=(n/4|0)*N;g.save();g.beginPath();g.rect(x,y,N,N);g.clip();g.translate(x,y);
  if(n>5){const s=g.createLinearGradient(0,0,0,N);s.addColorStop(0,'#2a3a50');s.addColorStop(.6,'#1a2433');s.addColorStop(1,'#10161f');g.fillStyle=s;g.fillRect(0,0,N,N);g.fillStyle='rgba(255,190,130,.10)';g.fillRect(0,N*.5,N,N*.16);g.restore();continue}
  const warm=['#f1d9ab','#eadfc6','#f3cf95','#e6e4d6','#efd3a0','#e9d9b8'][n],L0=70+r()*30,R0=186+r()*30,T0=84+r()*14,B0=186;
  q(0,0,N,0,R0,T0,L0,T0,'#cdbd9c');q(0,0,L0,T0,L0,B0,0,N,'#b39a72');q(N,0,N,N,R0,B0,R0,T0,'#a88f68');q(0,N,L0,B0,R0,B0,N,N,'#5d4a37');g.fillStyle=warm;g.fillRect(L0,T0,R0-L0,B0-T0);const v=g.createLinearGradient(0,T0,0,B0);v.addColorStop(0,'rgba(255,244,214,.55)');v.addColorStop(1,'rgba(90,60,30,.35)');g.fillStyle=v;g.fillRect(L0,T0,R0-L0,B0-T0);
  // Lights in the ceiling, running away from you
  for(const u of [.22,.62])for(const [a,b] of [[.08,.3],[.45,.62],[.74,.86]]){const at=(k,s)=>[mix(mix(0,N,s),mix(L0,R0,s),k),mix(0,T0,k)],p1=at(a,u),p2=at(a,u+.16),p3=at(b,u+.16),p4=at(b,u);q(...p1,...p2,...p3,...p4,'#fffbea')}
  if(n%3===0){g.fillStyle='#7d8f97';g.fillRect(L0+12,T0+22,46,30);g.fillStyle='#e9eee9';g.fillRect(L0+15,T0+25,40,24)}else if(n%3===1){g.fillStyle='#6a4a30';g.fillRect(R0-40,T0+18,26,B0-T0-18);g.fillStyle='#8a6748';g.fillRect(R0-37,T0+21,20,B0-T0-24)}else{for(let i=0;i<3;i++){g.fillStyle=['#8c4b3a','#4c6b75','#b08a4a'][i];g.fillRect(L0+12+i*28,T0+24,20,26)}}
  // Desks, screens and a person or two, as shapes against the light
  const desk=(dx,w,h)=>{g.fillStyle='#3a2d22';g.fillRect(dx,N-h,w,h);g.fillStyle='#1c2024';g.fillRect(dx+w*.3,N-h-26,34,22);g.fillStyle='#a9cfe6';g.fillRect(dx+w*.3+2,N-h-24,30,18);g.fillStyle='#1c2024';g.fillRect(dx+w*.3+14,N-h-5,6,5)};desk(-8+r()*30,104,34);desk(140+r()*24,110,30);
  if(n%2===0){const px=104+r()*40;g.fillStyle='#2b2622';g.beginPath();g.ellipse(px,N-86,11,13,0,0,7);g.fill();g.beginPath();g.moveTo(px-26,N);g.quadraticCurveTo(px-27,N-70,px,N-72);g.quadraticCurveTo(px+27,N-70,px+26,N);g.fill()}
  if(n===1||n===4){g.fillStyle='#2f4a30';for(let i=0;i<9;i++){g.save();g.translate(30,N-30);g.rotate(-1.2+i*.3);g.beginPath();g.ellipse(0,-34,7,34,0,0,7);g.fill();g.restore()}}
  if(n===2||n===5){const d=n===2?.55:.3;for(let i=0;i<N*d;i+=7){g.fillStyle='rgba(238,226,198,.86)';g.fillRect(0,i,N,4.6);g.fillStyle='rgba(60,48,34,.5)';g.fillRect(0,i+4.6,N,1.2)}}
  g.restore()}
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t});
/** Panes of glass with a room behind each one. put(a,b,c,d,cell,bright): corners counterclockwise, then which room (6 and 7 are dark) and how bright. */
function panes(L){const P_=[],N=[],U=[],C=[],I=[];return{put(a,b,c,d,cell,k=1){const at=P_.length/3,x=cell%4/4,y=1-((cell/4|0)+1)/2,e=.004,u=V(b[0]-a[0],b[1]-a[1],b[2]-a[2]).cross(V(d[0]-a[0],d[1]-a[1],d[2]-a[2])).normalize();P_.push(...a,...b,...c,...d);for(let i=0;i<4;i++){N.push(u.x,u.y,u.z);C.push(k,k,k)}U.push(x+e,y+e,x+.25-e,y+e,x+.25-e,y+.5-e,x+e,y+.5-e);I.push(at,at+1,at+2,at,at+2,at+3)},
 mesh(){const g=new T.BufferGeometry(),pic=offices(),A=(k,a,n)=>g.setAttribute(k,new T.Float32BufferAttribute(a,n));A('position',P_,3);A('normal',N,3);A('uv',U,2);A('color',C,3);g.setIndex(I);const m=dress(new T.MeshStandardMaterial({color:'#0b0f14',roughness:.12,metalness:0,vertexColors:true,emissive:'#fff',emissiveMap:pic,envMapIntensity:.55}),L,s=>{s.fragmentShader=s.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance*=vColor;')},'pane');
  m.userData.plain=plainMat(L,'attribute vec3 color;varying vec3 vC,vQ;varying vec2 u;void main(){vec4 w=modelMatrix*vec4(position,1.);u=uv;vC=color;vQ=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}','varying vec3 vC,vQ;varying vec2 u;uniform sampler2D map;\n'+Rig._place.AIR+`void main(){gl_FragColor=vec4(rigAir(texture2D(map,u).rgb*vC,vQ),1.);${OUT}}`,{uniforms:{map:{value:pic}}});return new T.Mesh(g,m)}}}
/** A flat grid. shade(x,z) darkens each corner. */
function flat(x0,x1,z0,z1,nx,nz,y,shade){const P=[],N=[],C=[],I=[];for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){const x=mix(x0,x1,i/nx),z=mix(z0,z1,j/nz),k=shade?shade(x,z):1;P.push(x,y,z);N.push(0,1,0);C.push(k,k,k)}for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const a=j*(nx+1)+i,b=a+nx+1;I.push(a,b,a+1,a+1,b,b+1)}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setAttribute('color',new T.Float32BufferAttribute(C,3));g.setIndex(I);return g}
const off=(x,z,cx,cz,hx,hz)=>Math.hypot(Math.max(0,Math.abs(x-cx)-hx),Math.max(0,Math.abs(z-cz)-hz));
function sky(c){const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=T.RepeatWrapping;t.anisotropy=8;t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;return t}
/** A picture for half the way around, that meets itself at both ends. deg and up are in degrees; draw(x,y) is called again past each edge. */
function half(W,H){const [c,g]=canvas(W,H),X=d=>d/180*W,Y=d=>H-(d+6)/40.1*H,wrap=(x,w,f)=>{for(const q of [0,-W,W])if(x+q+w>-40&&x+q-w<W+40)f(x+q)};return{c,g,X,Y,wrap}}

/* ---------- downtown, after sunset ---------- */
const downtown=()=>once('downtown',()=>{
 const W=small()?2048:4096,H=W/4,{c,g,X,Y,wrap}=half(W,H),r=rng(52),k=W/4096,px=n=>Math.max(1,n*k);
 const lit=['#ffdca4','#ffe9c8','#ffcf8a','#d9e8f6','#fff3dc'],pick=a=>a[r()*a.length|0];
 /** One tower: a dark body, a lighter edge toward the sunset, and floors of windows, some of them dark. */
 const tower=(deg,w,h,body,edge,share,glow)=>{const x=X(deg),ww=X(w),top=Y(h),cols=Math.max(3,Math.round(w*(2.6+r()*2))),rows=Math.max(5,Math.round(h*(2.6+r()))),cw=ww/cols,rh=(Y(0)-top)/rows,seed=[];for(let i=0;i<rows*cols;i++)seed.push([r(),r(),r()]);const night=[];for(let i=0;i<rows;i++)night.push(r()<.14?.95:r()<.2?.06:share);
  const crown=r(),mast=r();
  wrap(x,ww,q=>{const a=q-ww/2;g.fillStyle=body;g.fillRect(a,top,ww,H);if(crown<.34){g.fillRect(a+ww*.2,top-rh*2.4,ww*.6,rh*2.5);if(mast<.6){g.fillRect(q-px(1.5),top-rh*2.4-X(.9),px(3),X(.9));g.fillStyle='#ff4a36';g.beginPath();g.arc(q,top-rh*2.4-X(.9),px(4.2),0,7);g.fill()}}else if(crown<.5&&w<2.1&&h>5){g.beginPath();g.moveTo(a,top+1);g.lineTo(q,top-ww*.55);g.lineTo(a+ww,top+1);g.fill()}
   const s=g.createLinearGradient(a,0,a+ww,0);s.addColorStop(0,'rgba(0,0,0,.22)');s.addColorStop(.7,'rgba(0,0,0,0)');s.addColorStop(1,edge);g.fillStyle=s;g.fillRect(a,top,ww,H);
   for(let j=1;j<rows;j++)for(let i=0;i<cols;i++){const [u,v,t]=seed[j*cols+i];if(u>night[j])continue;g.globalAlpha=glow*(.45+.55*v);g.fillStyle=lit[t*5|0];g.fillRect(a+i*cw+cw*.18,top+j*rh+rh*.22,cw*.64,rh*.5)}g.globalAlpha=1;if(crown>.86){g.globalAlpha=glow*.9;g.fillStyle='#bfe2ff';g.fillRect(a,top,ww,px(5));g.globalAlpha=1}})};
 const row=(n,lo,hi,wl,wh,bodies,edge,share,glow,tall)=>{let d=0;const step=180/n;for(let i=0;i<n;i++){d=i*step+(r()-.5)*step*.7;const m=tall?tall(d):1;tower(d,mix(wl,wh,r()),mix(lo,hi,Math.pow(r(),1.5))*m,pick(bodies),edge,share,glow)}};
 // Three rows, near ones darker. The tall ones bunch up in two places, the way a downtown does.
 const bunch=d=>{const f=c=>Math.exp(-Math.pow((((d-c+270)%180)-90)/15,2));return .55+.75*f(171)+.6*f(12)+.35*f(70)+.4*f(118)};
 row(64,1.2,4.6,1.2,2.6,['#5a6b80','#637388','#54657b'],'rgba(255,176,120,.2)',.2,.5,bunch);
 {const h=g.createLinearGradient(0,Y(9),0,Y(0));h.addColorStop(0,'rgba(122,132,150,0)');h.addColorStop(1,'rgba(150,140,140,.55)');g.globalCompositeOperation='source-atop';g.fillStyle=h;g.fillRect(0,0,W,H);g.globalCompositeOperation='source-over'}
 row(42,1.8,9.6,1.4,3,['#2f3e51','#36465a','#2a394c','#3d4858'],'rgba(255,170,112,.26)',.34,.9,bunch);
 row(40,.8,2.9,2.2,5.2,['#1b2633','#202c3a','#182330'],'rgba(255,170,112,.12)',.3,1,()=>1);
 {const h=g.createLinearGradient(0,Y(2.2),0,Y(-5));h.addColorStop(0,'rgba(40,50,62,0)');h.addColorStop(.5,'rgba(38,48,60,.7)');h.addColorStop(1,'rgba(34,43,54,1)');g.fillStyle=h;g.fillRect(0,Y(2.2),W,H)}
 return sky(c)});

/* ---------- a plant room, its tower yard, and the city behind ---------- */
Rig.LOOKS.evening={sky:'#0f2444',haze:'#6f88a6',sun:['#ff9a55',.42,-.9,.8],env:.7,exposure:1.07,key:['#fff0de',2.85,-.62,1.2,.75],rim:['#ffb27a',1.05,.7,.5,-1],hemi:['#9dbbdc','#33363a',.62],floor:null,mirror:0,far:64,under:'#23292f',panels:Rig.LOOKS.studio.panels,
 boxes:[['#f4f8ff',7,0,8,1.5,8,5],['#ffe6c6',5.5,-8.5,3,3,2.6,9],['#dfefff',2,2,3.5,9,9,2.4],['#ffffff',3,-3,5,-8.5,7,1.2]]};
Rig.places.city=(rig,o)=>{
 const {P,L,piece,lamp,mat}=stage({...Rig.LOOKS.evening,skyline:downtown()},{hub:[0,0,150],pool:[9,30,.2],deep:[34,170],haze:'#3a4654'}),G0=-1.3;
 lamp(0,52,214,70,'#ffbe7a',2.4,.03);lamp(1,-98,132,20,'#fff1dc',1.25,.035);lamp(2,330,226,-210,'#ffc98c',2.6,.022);lamp(3,-420,120,86,'#ffbe7a',1.7,.05);
 /* ---------- the ground: damp asphalt, puddles where the tower drips ---------- */
 const under=(x,z)=>(1-.62*Math.exp(-off(x,z,154,0,92,78)/16))*(1-.5*Math.exp(-off(x,z,-97,-10,146,76)/14));
 const tar=land(L,'tar',`float n0=texture2D(rigA,p*.031).b,n1=texture2D(rigA,p*.17+.3).b,n2=texture2D(rigA,p*.9).b,n3=texture2D(rigA,p*5.3).b,sp=texture2D(rigA,p*2.9).a;
  float near=1.-smoothstep(5.,16.,length(p-uWet)),h=n0*.62+n1*.38+near*.1,damp=smoothstep(.44,.6,h),w=smoothstep(.605,.65,h+(n2-.5)*.02),crack=1.-smoothstep(.0,.011,abs(n1-.52+(n2-.5)*.05));
  gC=vec3(.072,.075,.081)*(.7+.6*n0)*(.74+.52*n3)*(.86+.28*n2)+step(.985,sp)*.04;gC*=(1.-crack*.5)*(1.-.34*damp);vec4 t=texture2D(rigA,p*2.3);gN=(t.rg-.5)*.5*(1.-w);gR=mix(mix(.92,.62,damp),.05,w);gC*=mix(1.,.5,w);`,{head:'uniform vec2 uWet;',uniforms:{uWet:{value:new T.Vector2(F(150),F(96))}},shine:1.1});
 const near=new T.Mesh(flat(-460,520,-330,420,49,38,G0,under),tar),far=new T.Mesh(flat(-1900,1900,-1900,1500,10,10,G0-.4,()=>.8),tar);near.receiveShadow=true;piece('ground',null,far,near);
 {// Worn yellow lines keep cars off the tower. A curb, and a storm drain.
  const S=pile(4),y=G0+.07,worn={rough:.8,mottle:1.1,grain:[1.4,1.4,1.4]},Y0='#c9982b',line=(x0,z0,x1,z1,w=4)=>{const dx=x1-x0,dz=z1-z0,l=Math.hypot(dx,dz),a=dz/l*w/2,b=-dx/l*w/2;S.quad([x0+a,y,z0+b],[x0-a,y,z0-b],[x1-a,y,z1-b],[x1+a,y,z1+b],Y0,worn)};
  line(58,122,286,122);line(286,122,286,-120);line(58,170,300,170);for(let x=66;x<296;x+=26)line(x,168,x+34,124,3.4);
  S.box(206,238,G0-1,G0+.25,132,156,'#23272a',{is:'metal',rough:.6,bev:.05});for(let i=0;i<10;i++)S.box(208+i*2.9,209.5+i*2.9,G0,G0+.5,133.5,154.5,'#4a4f52',{is:'metal',rough:.5,bev:.05});
  S.box(-1200,1200,G0,G0+6,-306,-300,'#7f8586',{is:'concrete',bev:.6});S.box(-1200,1200,G0,G0+5.4,-420,-306,'#6d7374',{is:'concrete',bev:.2});piece('lines',null,S.mesh(mat))}
 /* ---------- the block across the street ---------- */
 {const S=pile(21),W=pile(22),K=panes(L),r=S.r;
  const block=(x0,x1,z,h,tone,floors,cols,share,shop,brick)=>{const body=brick?W:S,f=brick?{bev:0}:{is:'concrete',mottle:.2,bev:.3};body.box(x0,x1,G0,h,z-220,z,tone,{...f,shade:(x,y)=>.6+.4*clamp(y/140,0,1)});S.box(x0-3,x1+3,h-3,h+9,z-222,z+3,'#6d6a63',{is:'concrete',bev:.4});const y0=shop?124:22,fh=(h-y0-10)/floors,cw=(x1-x0-20)/cols;
   for(let j=0;j<floors;j++)for(let i=0;i<cols;i++){const a=x0+10+i*cw+cw*.17,b=a+cw*.66,c=y0+j*fh+fh*.18,d=c+fh*.64,on=r()<share;K.put([a,c,z+.5],[b,c,z+.5],[b,d,z+.5],[a,d,z+.5],on?r()*6|0:6+(r()*2|0),on?.42+r()*.3:.8);S.box((a+b)/2-.9,(a+b)/2+.9,c,d,z+.5,z+1.4,'#1d252d',{bev:0});S.box(a-2,b+2,c-3,c,z,z+3,'#837f76',{is:'concrete',bev:0})}
   if(shop){const n=Math.round((x1-x0)/60);for(let i=0;i<n;i++)K.put([mix(x0+12,x1-12,i/n)+2,12,z+.5],[mix(x0+12,x1-12,(i+1)/n)-2,12,z+.5],[mix(x0+12,x1-12,(i+1)/n)-2,94,z+.5],[mix(x0+12,x1-12,i/n)+2,94,z+.5],[0,3,1,4,3][i%5],.95);for(let i=0;i<=n;i++){const x=mix(x0+12,x1-12,i/n);S.box(x-2,x+2,2,98,z+.5,z+2.6,'#20272d',{bev:0})}for(let i=0,q=14;i<q;i++){const a=mix(x0+8,x1-8,i/q),b=mix(x0+8,x1-8,(i+1)/q);S.quad([a,98,z+34],[b,98,z+34],[b,118,z],[a,118,z],shop[i%2],{is:'paper'});S.quad([a,92,z+34],[b,92,z+34],[b,98,z+34],[a,98,z+34],shop[i%2],{is:'paper'})}}
   for(let i=0;i<3;i++){const x=mix(x0+30,x1-60,r());S.box(x,x+40+r()*24,h+8,h+30+r()*14,z-120,z-70,'#535c62',{is:'coat',bev:1})}};
  block(-1060,-640,-640,330,'#7d5344',4,9,.4,null,1);block(-610,-250,-660,250,'#6a625a',3,8,.5,['#8a3b32','#d9cfbc']);block(-220,110,-650,420,'#46525d',6,9,.42);block(150,520,-640,285,'#8a5d48',3,8,.5,['#2f5d56','#dcd3bf'],1);block(560,960,-660,520,'#4a5560',8,9,.4);
  // A water tank on legs on the tallest roof near you
  const tx=-60,ty=430,tz=-760;for(const [a,b] of [[-26,-26],[26,-26],[-26,26],[26,26]])S.rod(tx+a,ty+30,tz+b,2.4,62,'y','#2c2a28',{seg:6,bevel:0});S.rod(tx,ty+92,tz,40,64,'y','#5a4636',{is:'wood',seg:22});S.add(form.lathe([[0,28],[43,0],[0,0]],{seg:22}),'#332c27',{is:'metal',rough:.7},tx,ty+124,tz);piece('across',null,S.mesh(mat),W.mesh(()=>bricks(L)),K.mesh())}
 {// Street lights, and a mesh fence behind the tower
  const S=pile(6),pole='#30373c',lampAt=(x,z,h)=>{S.rod(x,h/2,z,3,h,'y',pole,{is:'metal',r2:2,seg:10});S.pipe([[x,h-2,z],[x,h+8,z],[x,h+8,z+44]],1.6,pole,{is:'metal',bend:7});S.box(x-6,x+6,h+4,h+9,z+34,z+62,pole,{is:'metal',bev:1.4});S.quad([x-5,h+3.8,z+36],[x+5,h+3.8,z+36],[x+5,h+3.8,z+60],[x-5,h+3.8,z+60],'#ffe2b4',{is:'glow',glow:5});S.box(x-8,x+8,G0,8,z-8,z+8,'#8b8f8e',{is:'concrete',bev:.8})};lampAt(330,-262,226);lampAt(-330,-330,226);lampAt(-60,-330,226);
  for(let x=52;x<=620;x+=94.6){S.rod(x,48,-196,1.4,98,'y','#8c959a',{is:'metal',seg:10});S.add(new T.SphereGeometry(1.9,10,6),'#8c959a',{is:'metal'},x,98,-196)}S.rod(336,94,-196,.9,568,'x','#8c959a',{is:'metal',seg:8});S.rod(336,3,-196,.5,568,'x','#8c959a',{is:'metal',seg:6});
  const [c,g]=canvas(128,128);g.strokeStyle='#c4ccd0';g.lineWidth=7;for(const s of [-1,1]){g.beginPath();for(const d of [-128,0,128]){g.moveTo(64+d-s*64-s*8,-8);g.lineTo(64+d+s*64+s*8,136)}g.stroke()}const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(568/7,92/7);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;const net=new T.Mesh(new T.PlaneGeometry(568,92),new T.MeshStandardMaterial({map:t,transparent:true,depthWrite:false,side:T.DoubleSide,roughness:.5,metalness:.4,opacity:.8}));net.position.set(336,49,-196);piece('fence',[52,620,0,98,-202,-190],S.mesh(mat),net)}
 /* ---------- the rest of the building, to the left of the cut, and its roof ---------- */
 {const S=pile(12),W=pile(14),K=panes(L),r=S.r,brick='#a06a55',x0=-900,x1=-243,z=40,shade=(x,y)=>.5+.5*clamp(y/70,0,1),B={bev:0};
  W.box(x0,x1,G0,146,z-10,z,brick,{...B,shade});S.box(x0,x1,146,162,z-10,z+1.4,'#a2a7a8',{is:'concrete',bev:.4});W.box(x0,x1,162,180,z-10,z,brick,B);W.box(x0,x1,244,300,z-10,z,brick,B);S.box(x0-2,x1,298,304,z-13,z+3,'#8f979b',{is:'metal',bev:.5});S.box(x0,x1,G0,14,z-.2,z+1.2,'#8b8f8e',{is:'concrete',bev:.4,shade:(x,y)=>.55+.45*clamp(y/12,0,1)});
  // Upstairs, a band of windows with people still at work
  for(let i=0,n=9;i<n;i++){const a=mix(x0+20,x1-10,i/n)+4,b=mix(x0+20,x1-10,(i+1)/n)-4,m=(a+b)/2,cell=[3,6,0,2,4,7,1,5,0][i];W.box(a-8,a,180,244,z-10,z,brick,B);K.put([a,180,z-7],[b,180,z-7],[b,244,z-7],[a,244,z-7],cell,.9);S.box(m-1,m+1,180,244,z-7,z-4,'#30383e',{is:'metal',bev:.1});for(const y of [180,242.6])S.box(a,b,y,y+1.4,z-7,z-4,'#30383e',{is:'metal',bev:.1});S.box(a-1,b+1,177,180.4,z-9,z+1.6,'#a2a7a8',{is:'concrete',bev:.3});S.box(a-1,b+1,244,249,z-1,z+.5,'#a2a7a8',{is:'concrete',bev:.2})}W.box(x1-14,x1,180,244,z-10,z,brick,B);
  // Down here, a steel double door with a lamp over it, and an air louver
  const dx=-420;S.box(dx-40,dx+40,G0,90,z-1,z+1.6,'#39444b',{is:'metal',rough:.5,bev:.3});for(const s of [-1,1]){S.box(dx+(s<0?-37:1),dx+(s<0?-1:37),1,86,z+1.4,z+2.4,'#5f7079',{is:'coat',bev:.3});S.box(dx+s*5-1,dx+s*5+1,36,48,z+2.4,z+4.2,'#c4cacc',{is:'metal',bev:.3})}
  S.box(dx-7,dx+7,102,112,z,z+9,'#2c3237',{is:'metal',bev:1});S.quad([dx-6,101.9,z+1],[dx-6,101.9,z+8.6],[dx+6,101.9,z+8.6],[dx+6,101.9,z+1],'#ffe0ae',{is:'glow',glow:6});
  S.box(-346,-268,30,102,z-1,z+1,'#2a3136',{is:'metal',bev:.3});for(let i=0;i<14;i++)S.box(-344,-270,32+i*5,34.4+i*5,z,z+2.6,'#7e888d',{is:'metal',rough:.5,bev:.2});piece('facade',[x0,x1,0,304,z-12,z+10],S.mesh(mat),W.mesh(()=>bricks(L)),K.mesh());
  const R=pile(13);R.box(-243,48,268,284,25,34,'#8b9092',{is:'concrete',bev:.4});R.box(-245,50,284,287,23,36,'#9aa3a7',{is:'metal',bev:.4});for(const [x,k] of [[-150,.8],[-96,.8]]){R.box(x-16*k,x+16*k,268,282,-40-16*k,-40+16*k,'#6c757a',{is:'metal',bev:.6});R.add(form.lathe([[0,36],[14,34,3],[22,24,2],[22,21,.4],[14,21],[14,12],[0,12]],{seg:22,steps:2}),'#858e93',{is:'metal',rough:.75,metal:.4},x,270+4*k,-40)}piece('roof',[-245,50,268,320,-70,38],R.mesh(mat))}
 /* ---------- the plant room's own things: small and familiar, so you can tell how big the machine is ---------- */
 {const S=pile(30),zw=-79.6,steel={is:'metal',rough:.45,bev:.12},gray='#99a3a8',paint={is:'coat',bev:.4},b=(x0,x1,y0,y1,z0,z1,c,f)=>S.box(x0,x1,y0,y1,z0,z1,c,f||paint);
  // Painted wainscot with a stripe
  S.quad([-235.8,.6,zw],[40,.6,zw],[40,46,zw],[-235.8,46,zw],'#6f8390',{is:'paint',mottle:.12});S.quad([-235.8,46,zw+.02],[40,46,zw+.02],[40,48.4,zw+.02],[-235.8,48.4,zw+.02],'#d2a33a',{is:'paint'});S.quad([-235.8,.6,34],[-235.8,.6,zw],[-235.8,46,zw],[-235.8,46,34],'#6f8390',{is:'paint',mottle:.12});S.quad([-235.7,46,34],[-235.7,46,zw],[-235.7,48.4,zw],[-235.7,48.4,34],'#d2a33a',{is:'paint'});
  // A door you know the size of: 3 feet by 6 foot 8
  b(-222.4,-181.6,.6,84.4,zw,zw+2.2,'#39464f',{is:'metal',rough:.5,bev:.2});b(-220,-184,.8,82,zw+1.4,zw+3,'#8296a1');b(-214,-206,50,74,zw+3,zw+3.3,'#1b252d',{rough:.1,metal:.3,bev:.1});b(-190,-186,38,41,zw+3,zw+5.4,'#d0d5d7',steel);b(-196,-187,39.6,40.8,zw+4.6,zw+5.6,'#d0d5d7',steel);b(-219,-185,1,11,zw+3,zw+3.2,'#c2c9cc',steel);
  b(-212,-192,89,97,zw,zw+3,'#f2f0ea',paint);
  // Cable tray under the ceiling, with cables in it
  for(const z of [-71,-53])b(-236,40,126,130,z-.3,z+.3,gray,steel);for(let x=-232;x<40;x+=12)b(x,x+1,126.4,127.2,-71,-53,gray,steel);for(let x=-220;x<40;x+=60){b(x,x+1.6,122.6,125.8,-75,-49,gray,steel);for(const z of [-74,-50])S.rod(x+.8,136,z,.3,26,'y','#b9c1c5',{is:'metal',seg:6,bevel:0})}
  [['#1c2024',-68.6,1],['#1c2024',-66.2,1.1],['#c96a2b',-63.6,.8],['#1c2024',-61.4,.9],['#5b6469',-59.2,.8],['#1c2024',-56.6,1.2]].forEach(([c,z,q],i)=>S.pipe([[-236,127.4+q,z],[-150+i*9,127.6+q,z+.6],[-60-i*7,127.4+q,z-.5],[40,127.4+q,z]],q,c,{is:'plastic',bend:20,seg:8,steps:3}));
  // Conduits down to a control cabinet and a disconnect switch
  for(let i=0;i<4;i++)S.pipe([[-14+i*4,126,-71],[-14+i*4,122,zw+2],[-14+i*4,97,zw+2]],.8,'#b7c0c4',{is:'metal',bend:3,seg:8});S.pipe([[20,126,-71],[20,122,zw+2],[20,88,zw+2]],.8,'#b7c0c4',{is:'metal',bend:3,seg:8});
  b(-20,8,58,97,zw,zw+9,'#a9b3b7');b(-18.6,6.6,59.4,95.6,zw+9,zw+9.6,'#b6c0c4');b(3,4.6,74,80,zw+9.6,zw+11,'#2a3136',steel);['#59e08a','#59e08a','#ffb54a'].forEach((c,i)=>S.rod(-14+i*4,90,zw+9.8,.8,.8,'z',c,{is:'glow',glow:3,seg:12}));b(13,27,60,88,zw,zw+7,'#a9b3b7');b(27,29,66,76,zw+2,zw+5,'#c62f22',{is:'plastic',bev:.4});
  // Fire extinguisher on its hook
  S.rod(-168,44,zw+4,3.3,17,'y','#c3271d',{is:'coat',seg:20,bevel:1.4});S.rod(-168,54,zw+4,1.1,3,'y','#1d2023',{seg:10});b(-170,-165.6,55,56.6,zw+2.6,zw+8,'#1d2023',{is:'plastic',bev:.3});S.pipe([[-168,55,zw+4],[-163.6,54,zw+5],[-163.4,40,zw+5]],.45,'#1d2023',{bend:2,seg:6});b(-173,-163,62,72,zw,zw+.4,'#c3271d',paint);{const w='#f6f2ea',q={bev:.05};b(-169.6,-166.4,63.4,69,zw+.4,zw+.5,w,q);b(-168.6,-167.4,69,70.2,zw+.4,zw+.5,w,q);b(-168.4,-164.6,70,70.7,zw+.4,zw+.5,w,q);b(-165.4,-164.7,66.6,70.4,zw+.4,zw+.5,w,q)}
  // Yellow line around the machine, a floor drain
  for(const [x0,x1,z0,z1] of [[-216,2,56,59],[-216,-213,-60,56],[-1,2,46,56]])S.quad([x0,.62,z1],[x1,.62,z1],[x1,.62,z0],[x0,.62,z0],'#d2a33a',{rough:.6,mottle:.5,grain:[1.5,1.5,1.5]});
  S.rod(-24,.7,70,5,.5,'y','#565d61',{is:'metal',seg:22});for(let i=0;i<5;i++)b(-28+i*1.8,-27.2+i*1.8,.9,1.1,67,73,'#15191c',{bev:0});
  piece('room',null,S.mesh(mat));}
 {// The word over the door, lit
  const t=Rig.print(256,104,(g,w,h)=>{g.fillStyle='#fbf8f0';g.fillRect(0,0,w,h);g.fillStyle='#d3261b';g.font='900 82px Inter,Arial,sans-serif';g.textAlign='center';g.fillText('EXIT',w/2,82);g.textAlign='left'},{emissive:'#ffffff',emissiveIntensity:.5}),m=new T.Mesh(new T.PlaneGeometry(18.6,7.4),t);t.emissiveMap=t.map;m.position.set(-202,93,-76.4);piece('exit',null,m)}
 return P};
})();
