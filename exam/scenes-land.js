/* Section 608 practice exam: the small round world that the ozone layer hangs over. A slice of it, from the sea floor up to the first stars.
   const w=X.land();              everything is in feet, the ground is about .4 high and the ozone layer hangs at w.OZ
   w.group                        what goes on the stage. w.light is the daylight that belongs to it, for rig.light().
   w.polar(true)                  Antarctica instead of the yard and the field
   w.ozone.gap(x,reach,open)      thin the layer around x, open 0 to 1
   w.rays.show(k)                 ultraviolet light, k 0 to 1. A beam stops in the layer unless the layer is thin where it goes through. w.rays.all(k) lets every second one through.
   w.rain(on)  w.salt(on)  w.freon(on)     rain, salt from the sea that comes back with it, and R-12 that keeps going up
   w.tick(dt)                     moves what needs moving
   Heights are not to scale. The land is about two hundred times too big for the sky above it. */
(function(){
'use strict';
if(typeof THREE==='undefined')return;
const X=window.ExamScenes,Rig=window.Rig,T=THREE,G=Rig.Gear,PI=Math.PI,{clamp,mix}=X.board,{sin,cos,max,min,abs}=Math,V3=(...a)=>new T.Vector3(...a),C=c=>new T.Color(c),smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)};
const OZ=4.15,FRONT=1.9,BACK=-5.2,SIDE=7.6,SEA=.37,SUN=[-.9,6.05],SLANT=.2;
Object.assign(Rig.PARTS,{ozone:['Ozone layer','A thin haze of ozone high in the stratosphere. It stops most of the sun’s harmful ultraviolet light.'],cloud:['Rain cloud','Rain washes out anything that dissolves in water.'],sea:['The sea','Puts salt into the air. The chlorine in it dissolves, so rain brings it back down.'],field:['Farm crops','Strong ultraviolet light cuts the harvest.'],cooler:['Old R-12 cooler','What leaks out of it does not dissolve in rain and does not break down on the way up.'],folk:['People','Skin and eyes take the first damage.'],house:['House','The people in it live under the ozone layer, like everyone.'],probePlane:['Research plane','In 1987 planes like this one flew into the thin ozone with instruments on board.'],r12:['R-12 molecule','One carbon, two chlorine and two fluorine atoms.']});

/* ---------- the ground ---------- */
/** The world bends away behind and to the sides, so its own edge is the horizon. */
const bend=(x,z)=>{const b=max(0,-z-.2);return-.011*x*x-.03*b*b},shore=z=>-1.62+.16*sin(z*1.7+.4)+.07*sin(z*4.9),bumps=(x,z)=>sin(x*1.9+z*1.3)*.5+sin(x*4.7-z*3.1)*.25+sin(x*9.1+z*7.7)*.12;
const ground=(x,z)=>{const land=smooth(-.4,.22,x-shore(z)),back=max(0,-z-1);return.42+bend(x,z)-.44*(1-land)+land*(.014*bumps(x*2,z*2)+.5*smooth(.3,3.4,back)*(.42+.3*sin(x*1.15+.9)+.18*sin(x*2.7+z*.8)))};
const loose=m=>{m.userData.loose=true;m.raycast=()=>{};m.castShadow=false;return m},HAZE=C('#b4d3ea');
function earth(){
 const nx=152,nz=66,pos=[],day=[],ice=[],idx=[],c=C(0),put=(l,q)=>l.push(q.r,q.g,q.b),SAND=C('#d9c493'),WET=C('#8d8260'),GRASS=C('#5b9443'),GRASS2=C('#86b255'),SOIL=C('#7d5f36'),WOOD=C('#3c7143'),SNOW=C('#d9e6ef'),BLUE=C('#a9cfe4');
 for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){const x=mix(-SIDE,SIDE,i/nx),z=mix(FRONT,BACK,j/nz),y=ground(x,z),d=x-shore(z),n=bumps(x*3.1+2,z*3.3)*.5+.5,far=smooth(1.4,4.8,-z);pos.push(x,y,z);
  if(d<0)c.copy(SAND).lerp(WET,smooth(0,-.3,d));else{c.copy(SAND).lerp(GRASS,smooth(.1,.3,d)).lerp(GRASS2,smooth(.2,.5,d)*n*.7);c.lerp(WOOD,smooth(1.6,3,-z)*.75);if(x>1.55&&z>-1.55)c.lerp(SOIL,smooth(1.55,1.72,x)*smooth(-1.55,-1.4,z))}put(day,c.lerp(HAZE,far*.72));
  c.copy(d<0?BLUE:SNOW);if(d>=0)c.lerp(BLUE,smooth(.25,0,d)*.8+n*.16);put(ice,c.lerp(HAZE,far*.5))}
 for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const a=j*(nx+1)+i;idx.push(a,a+1,a+nx+1,a+1,a+nx+2,a+nx+1)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));const days=new T.Float32BufferAttribute(day,3),ices=new T.Float32BufferAttribute(ice,3);g.setAttribute('color',days);g.setIndex(idx);g.computeVertexNormals();
 const top=loose(new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,roughness:.95})));top.receiveShadow=true;
 // Where the slice is cut: turf, soil, clay and rock
 const D=[0,.03,.13,.36,.8,2.6],E=['#6a9a4a','#3f2d1c','#5a4028','#87643d','#6f665c','#3f4247'],I=['#ffffff','#e3f2fa','#bfe0f0','#93c4dc','#6ba3c1','#3c6a86'],cp=[],cd=[],ci=[],cx=[];
 for(let i=0;i<=nx;i++){const x=mix(-SIDE,SIDE,i/nx),y=ground(x,FRONT),dry=x>shore(FRONT);D.forEach((d,k)=>{const w=k>1&&k<5?.04*bumps(x*1.6+k*3,k*2):0;cp.push(x,y-d-w,FRONT);put(cd,c.set(dry||k>1?E[k]:'#b79f6d').multiplyScalar(.94+.12*bumps(x*7,k*5)));put(ci,c.set(I[k]))})}
 const m=D.length;for(let i=0;i<nx;i++)for(let k=0;k<m-1;k++){const a=i*m+k;cx.push(a,a+1,a+m,a+m,a+1,a+m+1)}
 const h=new T.BufferGeometry();h.setAttribute('position',new T.Float32BufferAttribute(cp,3));const cutD=new T.Float32BufferAttribute(cd,3),cutI=new T.Float32BufferAttribute(ci,3);h.setAttribute('color',cutD);h.setIndex(cx);h.computeVertexNormals();const cut=loose(new T.Mesh(h,new T.MeshStandardMaterial({vertexColors:true,roughness:1,side:T.DoubleSide})));cut.receiveShadow=true;
 return{list:[top,cut],polar(on){g.setAttribute('color',on?ices:days);h.setAttribute('color',on?cutI:cutD)}}}

/* ---------- water ---------- */
function water(){
 const nx=64,nz=60,pos=[],idx=[],X1=-1.05;for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){const x=mix(-SIDE,X1,i/nx),z=mix(FRONT,BACK,j/nz);pos.push(x,SEA+bend(x,z),z)}for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const a=j*(nx+1)+i;idx.push(a,a+1,a+nx+1,a+1,a+nx+2,a+nx+1)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();
 const mat=new T.MeshStandardMaterial({color:'#1b6fae',roughness:.17,metalness:.05});
 mat.onBeforeCompile=q=>{q.uniforms.rigT=Rig.clock;const W='uniform float rigT;float wv(vec2 p){return sin(p.x*5.2+rigT*1.5)*.5+sin(p.y*6.3+p.x*2.1-rigT*1.1)*.35+sin(p.x*13.+p.y*9.+rigT*2.6)*.16;}\n';
  q.vertexShader=W+q.vertexShader.replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\n{vec2 p=position.xz;float a=wv(p),e=.04;objectNormal=normalize(objectNormal+vec3(a-wv(p+vec2(e,0.)),0.,a-wv(p+vec2(0.,e)))*.4);}').replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed.y+=wv(position.xz)*.012*smoothstep(1.95,1.5,position.z);')};
 const top=loose(new T.Mesh(g,mat));top.receiveShadow=true;
 // The cut side of the sea
 const p=[],c=[],ix=[],q=C(0),n=60;for(let i=0;i<=n;i++){const x=mix(-SIDE,X1,i/n),y=SEA+bend(x,FRONT),b=min(y,ground(x,FRONT));for(let k=0;k<=3;k++){p.push(x,mix(y,b,k/3),FRONT+.004);q.set('#57b7e4').lerp(C('#0c3f68'),k/3*.95);c.push(q.r,q.g,q.b)}}for(let i=0;i<n;i++)for(let k=0;k<3;k++){const a=i*4+k;ix.push(a,a+1,a+4,a+4,a+1,a+5)}
 const f=new T.BufferGeometry();f.setAttribute('position',new T.Float32BufferAttribute(p,3));f.setAttribute('color',new T.Float32BufferAttribute(c,3));f.setIndex(ix);const face=loose(new T.Mesh(f,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})));return{list:[top,face],top}}

/* ---------- what grows and stands on it ---------- */
/** Copies of one shape. spots: [x,y,z,scale,turn,color] */
function many(geo,mat,spots,tall=1){const m=new T.InstancedMesh(geo,mat,spots.length),M=new T.Matrix4,Q=new T.Quaternion,E=new T.Euler,c=C(0);spots.forEach(([x,y,z,s=1,r=0,col],i)=>{m.setMatrixAt(i,M.compose(V3(x,y,z),Q.setFromEuler(E.set(0,r,0)),V3(s,s*tall,s)));if(col)m.setColorAt(i,c.set(col))});m.castShadow=m.receiveShadow=true;m.raycast=()=>{};m.userData.loose=true;return m}
const shaded=(geo,low,high)=>{geo.computeBoundingBox();const {min:a,max:b}=geo.boundingBox,P=geo.attributes.position,c=[];for(let i=0;i<P.count;i++){const v=mix(low,high,(P.getY(i)-a.y)/(b.y-a.y));c.push(v,v,v)}geo.setAttribute('color',new T.Float32BufferAttribute(c,3));return geo};
function trees(){
 const r=Rig.rng(21),leaf=new T.IcosahedronGeometry(1,3),P=leaf.attributes.position;for(let i=0;i<P.count;i++){const x=P.getX(i),y=P.getY(i),z=P.getZ(i),k=1+.13*sin(x*5+y*3)*sin(z*5-y*4)+.06*sin(x*11+z*9);P.setXYZ(i,x*k,y*k*.92,z*k)}leaf.computeVertexNormals();shaded(leaf,.42,1.12);
 const at=[[-1.02,-2.05,1],[.62,-2.35,1.12],[1.18,-1.95,.86],[-.05,-2.75,.9],[1.5,-2.8,1]];for(let i=0;i<34;i++){const x=mix(-1.1,7,r()),z=mix(-2.7,-4.9,r());at.push([x,z,mix(.42,.7,r())])}
 const crown=[],trunk=[];for(const [x,z,s] of at){if(x<shore(z)+.35)continue;const y=ground(x,z),far=smooth(1.6,4.8,-z),c=C(['#4d8c3e','#5f9a45','#3f7d3c'][Math.floor(r()*3)]).lerp(HAZE,far*.62);trunk.push([x,y,z,s,r()*6,C('#6a4a30').lerp(HAZE,far*.6)]);for(const [a,b,d,q] of [[0,.62,0,.29],[.17,.5,.07,.21],[-.17,.47,-.04,.2],[.02,.46,.15,.2]])crown.push([x+a*s,y+b*s,z+d*s,q*s,r()*6,c])}
 return[many(leaf,new T.MeshStandardMaterial({vertexColors:true,roughness:.95}),crown),many(new T.CylinderGeometry(.03,.05,.5,8).translate(0,.25,0),new T.MeshStandardMaterial({roughness:.95}),trunk)]}
function wheat(){
 const r=Rig.rng(5),ear=shaded(new T.SphereGeometry(.021,6,5).scale(1,3.4,1).translate(0,.36,0),.9,1.15),stem=shaded(new T.CylinderGeometry(.006,.01,.32,4,1,true).translate(0,.16,0),.4,.95),mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.8,side:T.DoubleSide}),spots=[];
 for(let x=1.76;x<6.4;x+=.108)for(let z=FRONT-.06;z>-1.42;z-=.098){const a=x+(r()-.5)*.07,b=min(FRONT-.02,z+(r()-.5)*.07);spots.push([a,ground(a,b)-.01,b,mix(.8,1.12,r()),r()*6,C('#e3b548').lerp(C(r()<.5?'#c9932f':'#f0cc6a'),r()*.7)])}
 // They lean a little, all with the wind.
 const lean=m=>{const M=new T.Matrix4,q=new T.Matrix4;for(let i=0;i<m.count;i++){m.getMatrixAt(i,M);const [x,,z]=spots[i],w=.1+.09*sin(x*2.2+z*1.4);q.makeShear?.(0,0,0,0,0,0);M.elements[4]+=w*M.elements[5];m.setMatrixAt(i,M)}return m};return[lean(many(ear,mat,spots)),lean(many(stem,mat,spots))]}
const house=()=>Rig.gear((k,part)=>{const h=part('house'),WALL=['paint',{color:'#e9e2d0',rough:.8}],ROOF=['cloth',{color:'#7d3f33',rough:.9}],GLASS=['gloss',{color:'#33546b'}],TRIM=['paint',{color:'#f7f5ee',rough:.7}];
 h.box(WALL,15,7,9,0,3.5,0,{r:.1});h.plate(WALL,[[-4.5,0],[4.5,0],[0,4.6]],.3,7.35,7,0,{bevel:0,rot:[0,PI/2,0]});h.plate(WALL,[[-4.5,0],[4.5,0],[0,4.6]],.3,-7.35,7,0,{bevel:0,rot:[0,PI/2,0]});
 for(const s of [-1,1])h.box(ROOF,16.4,.45,7.1,0,9.25,s*2.52,{r:.1,rot:[s*.797,0,0]});h.box(['cloth',{color:'#8d4a3b',rough:.9}],1.5,4.4,1.5,4.2,11,-1.2,{r:.08});h.box(TRIM,1.8,.35,1.8,4.2,13.2,-1.2,{r:.05});
 h.box(TRIM,2.9,5.1,.25,-1.4,2.6,4.55,{r:.05});h.box(['paint',{color:'#2f6f86'}],2.3,4.6,.3,-1.4,2.4,4.62,{r:.05});for(const x of [-5.2,2.6,5.6]){h.box(TRIM,2.5,2.7,.25,x,4,4.55,{r:.05});h.box(GLASS,2,2.2,.3,x,4,4.6,{r:.04})}h.box(TRIM,3.6,.4,1.6,-1.4,.2,5.2,{r:.05})});
/** A tired old drinks cooler, person high. */
const cooler=()=>Rig.gear((k,part)=>{const h=part('cooler'),RED=['enamel',{color:'#b8402f',rough:.4,dirt:[.15,.1,0,0]}],DARK=['powder',{color:'#20272b'}];h.box(RED,5.4,7.7,4.6,0,4.25,0,{r:.5});h.box(DARK,5,.5,4.2,0,.3,0,{r:.1});h.box(['glass',{clear:.25,color:'#9ec6d6'}],4.2,4.6,.2,0,5,2.36,{r:.1});h.box(['paint',{color:'#eef4f5'}],3.9,4.3,.1,0,5,2.27,{r:.05});for(const y of [3.7,5.1,6.5]){h.box('steel',3.8,.12,.3,0,y-.6,2.34,{r:.02});for(let i=0;i<5;i++)h.cyl(['smoked',{color:i%2?'#2f7a44':'#9a5a24',clear:.6}],.26,1,-1.5+i*.75,y,2.34,{seg:10})}
 h.box('chrome',.24,2.4,.4,2.3,4.6,2.6,{r:.08});for(let i=0;i<4;i++)h.box(DARK,3.6,.14,.12,0,1+i*.32,2.34,{r:.02});h.box(['paint',{color:'#f2ead2'}],4,.9,.12,0,7.6,2.3,{r:.05})});
/** People stand about two thirds of a foot high here. */
function folk(){const g=new T.Group();g.name=g.userData.part='folk';for(const [x,z,s,turn,o] of [[.36,.92,.112,.25,{color:'#2f7bbd',pants:'#3a4450',cut:'short',pose:'hips'}],[.82,.7,.106,-.3,{color:'#d9742b',pants:'#4a5a6a',cut:'bob',hair:'#5a3a22',skin:'#8d5b3e'}],[.62,1.22,.074,.05,{color:'#e2b93a',pants:'#35506a',cut:'curly',hair:'#2a1c14',skin:'#a97450'}]]){const p=G.person({fine:.25,sit:false,...o});p.position.set(x,ground(x,z)-.004,z);p.scale.setScalar(s);p.rotation.y=turn;g.add(p)}return g}
const fish=()=>{const g=new T.Group(),shape=new T.Shape();shape.moveTo(.1,0);shape.quadraticCurveTo(.03,.048,-.05,.006);shape.lineTo(-.095,.036);shape.lineTo(-.082,0);shape.lineTo(-.095,-.036);shape.lineTo(-.05,-.006);shape.quadraticCurveTo(.03,-.048,.1,0);const geo=new T.ShapeGeometry(shape);for(const [x,y,s,c] of [[-2.35,.15,1,'#ffd27a'],[-2.72,.2,.8,'#f6f2e2'],[-3.3,.12,1.15,'#ff9d5c'],[-3.95,.16,.85,'#f6f2e2'],[-4.5,.08,1,'#ffd27a'],[-2.95,.05,.7,'#f6f2e2']]){const m=loose(new T.Mesh(geo,new T.MeshBasicMaterial({color:c,side:T.DoubleSide})));m.position.set(x,y+bend(x,FRONT),FRONT+.012);m.scale.setScalar(s);m.userData.x=x;g.add(m)}return g};

/* ---------- the sky ---------- */
/** The color goes by how high a line of sight is where it passes over the slice, so a height keeps its color from every side. */
const backdrop=()=>{const u={rigT:Rig.clock,rigA:{value:Rig.noise()[0]},sun:{value:new T.Vector2(...SUN)}};const m=loose(new T.Mesh(new T.PlaneGeometry(120,70),new T.ShaderMaterial({uniforms:u,depthWrite:false,vertexShader:'varying vec3 p;void main(){vec4 q=modelMatrix*vec4(position,1.);p=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}',fragmentShader:`uniform float rigT;uniform sampler2D rigA;uniform vec2 sun;varying vec3 p;
float h(vec2 q){return fract(sin(dot(q,vec2(12.9898,78.233)))*43758.5453);}
void main(){vec3 rd=normalize(p-cameraPosition);vec2 s=(cameraPosition+rd*(cameraPosition.z/max(.05,-rd.z))).xy;float y=s.y;
 vec3 c=mix(vec3(.80,.90,.96),vec3(.30,.57,.86),smoothstep(.7,2.,y));c=mix(c,vec3(.055,.24,.62),smoothstep(1.7,3.3,y));c=mix(c,vec3(.008,.055,.24),smoothstep(3.,4.5,y));c=mix(c,vec3(.0012,.005,.03),smoothstep(4.2,6.,y));
 float n=texture2D(rigA,vec2(s.x*.05+rigT*.0016,s.y*.16)).b*.6+texture2D(rigA,vec2(s.x*.13-rigT*.002,s.y*.42+.3)).b*.4;c=mix(c,vec3(1.),smoothstep(.52,.78,n)*smoothstep(.8,1.3,y)*smoothstep(3.1,2.,y)*.6);
 vec2 g=s*7.,id=floor(g),f=fract(g)-.5,j=vec2(h(id),h(id+7.3))-.5;float st=step(.82,h(id+3.1))*smoothstep(.075,.0,length(f-j*.7))*(.6+.4*sin(rigT*1.3+h(id)*40.));c+=vec3(.85,.92,1.)*st*smoothstep(4.5,5.7,y)*.9;
 float d=length(s-sun);c+=vec3(1.,.86,.55)*(.34*exp(-d*1.5)+.5*exp(-d*d*3.2));c=mix(c,vec3(1.,.97,.86)*1.6,smoothstep(.33,.29,d));
 gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`})));m.position.set(0,2,-14);m.renderOrder=-9;return m};
/** A cloud, added up along each line of sight. balls: [x,y,z,r] in feet from its middle. */
function cloud(balls,[w,h,d]){
 const n=balls.length,u={rigT:Rig.clock,rigA:{value:Rig.noise()[0]},b:{value:balls.map(q=>new T.Vector4(...q))},wet:{value:0},o:{value:V3()}};
 const m=loose(new T.Mesh(new T.BoxGeometry(w,h,d),new T.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,side:T.BackSide,vertexShader:'uniform vec3 o;varying vec3 p;void main(){vec4 q=modelMatrix*vec4(position,1.);p=q.xyz-o;gl_Position=projectionMatrix*viewMatrix*q;}',fragmentShader:`uniform float rigT,wet;uniform sampler2D rigA;uniform vec4 b[${n}];uniform vec3 o;varying vec3 p;
float dens(vec3 q){float d=9.;for(int i=0;i<${n};i++)d=min(d,length((q-b[i].xyz)*vec3(1.,1.18,1.))-b[i].w);if(d>.2)return 0.;float n=texture2D(rigA,q.xy*.31+vec2(rigT*.004,q.z*.2)).b+texture2D(rigA,q.zy*.36+vec2(.3-rigT*.003,q.x*.17)).b;n+=.5*texture2D(rigA,q.xy*.9+q.z*.5).b;return clamp((-d+(n-1.28)*.34)*7.,0.,1.);}
void main(){vec3 ro=cameraPosition-o,rd=normalize(p-ro),H=vec3(${(w/2).toFixed(3)},${(h/2).toFixed(3)},${(d/2).toFixed(3)});vec3 a=(-H-ro)/rd,c=(H-ro)/rd,mn=min(a,c),mx=max(a,c);float t0=max(max(mn.x,mn.y),max(mn.z,0.)),t1=min(mx.x,min(mx.y,mx.z));if(t1<=t0)discard;
 float dt=(t1-t0)/26.,j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));vec4 s=vec4(0.);
 for(int i=0;i<26;i++){vec3 q=ro+rd*(t0+(float(i)+j)*dt);float v=dens(q);if(v<.01)continue;float l=exp(-1.7*(dens(q+vec3(-.05,.13,.06))+dens(q+vec3(-.1,.27,.12))));float e=1.-exp(-v*dt*11.);vec3 k=mix(vec3(.40,.50,.62),vec3(1.12,1.09,1.04),l)*mix(1.,.55,wet);k*=.86+.3*smoothstep(-.3,.25,q.y);s.rgb+=(1.-s.a)*e*k;s.a+=(1.-s.a)*e;if(s.a>.97)break;}
 if(s.a<.01)discard;gl_FragColor=vec4(s.rgb/s.a,s.a);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`})));m.renderOrder=7;m.u=u;return m}

/* ---------- light and rain ---------- */
/** Cards that always face you. Each has numbers of its own in `a` and `b`. */
const cards=(n,vs,fs,u,add=true)=>{const g=new T.InstancedBufferGeometry(),q=new T.PlaneGeometry(1,1);g.index=q.index;g.attributes.position=q.attributes.position;const a=new T.InstancedBufferAttribute(new Float32Array(n*4),4),b=new T.InstancedBufferAttribute(new Float32Array(n*4),4);g.setAttribute('a',a);g.setAttribute('b',b);g.instanceCount=n;const m=loose(new T.Mesh(g,new T.ShaderMaterial({uniforms:{rigT:Rig.clock,...u},transparent:true,depthWrite:false,blending:add?T.AdditiveBlending:T.NormalBlending,side:T.DoubleSide,vertexShader:'attribute vec4 a,b;uniform float rigT;varying vec2 c;varying vec4 k;varying float s;'+vs,fragmentShader:'uniform float rigT;varying vec2 c;varying vec4 k;varying float s;'+fs})));m.frustumCulled=false;m.renderOrder=8;m.a=a;m.b=b;return m};
const TOP=7.4;
function rays(gapAt){
 const n=19,see={value:0},hits=[],r=Rig.rng(9),
  // a: where it lands and its own beat. b: how far it gets through the layer, and its width
  beam=cards(n,`uniform float see;void main(){c=position.xy;k=b;vec3 A=vec3(a.x-${SLANT}*(${TOP}-a.y),${TOP},a.z),B=a.xyz,p=mix(B,A,position.y+.5),w=normalize(cross(A-B,cameraPosition-p));s=p.y;k.z=a.w;gl_Position=projectionMatrix*viewMatrix*vec4(p+w*position.x*b.y,1.);}`,
   `uniform float see;void main(){float w=fract(s*.62+rigT*.75+k.z),d=smoothstep(0.,.55,w)*smoothstep(1.,.93,w),x=abs(c.x)*2.,g=exp(-x*x*9.)+.35*exp(-x*x*2.2);float t=mix(k.x,1.,smoothstep(${(OZ-.12).toFixed(2)},${(OZ+.34).toFixed(2)},s));float v=min(1.,g*(.3+.8*d))*t*see*smoothstep(${TOP},${TOP-1.2},s);if(v<.004)discard;gl_FragColor=vec4(mix(vec3(.30,.07,.95),vec3(.72,.42,1.),g*d),v);
 #include <colorspace_fragment>
}`,{see},false),
  glow=cards(n*2,`uniform float see;void main(){c=position.xy*2.;k=b;vec4 q=viewMatrix*vec4(a.xyz,1.);q.xy+=position.xy*a.w;s=0.;gl_Position=projectionMatrix*q;}`,`uniform float see;void main(){float d=length(c),v=(exp(-d*d*5.)+.5*smoothstep(.12,.0,abs(d-.35-.5*fract(rigT*.55+k.y)))*(1.-fract(rigT*.55+k.y))*k.z)*k.x*see*smoothstep(1.,.8,d);if(v<.004)discard;gl_FragColor=vec4(mix(vec3(.55,.2,1.),vec3(1.,.8,1.),exp(-d*d*12.))*1.4,v);
 #include <colorspace_fragment>
}`,{see});
 for(let i=0;i<n;i++){const x=-5.6+i*.64+(r()-.5)*.16,z=.55+(r()-.5)*.5;hits.push({x,z,y:max(ground(x,z),x<shore(z)?SEA+bend(x,z):-9)+.02,cross:x-SLANT*(OZ-.45)})}
 let every=0;const lay=()=>{hits.forEach((h,i)=>{const o=clamp(gapAt(h.cross)*1.25-.12)*(every?i%2?1:.0:1),go=max(o,every&&i%2?every:0);h.go=go;beam.a.setXYZW(i,h.x,h.y,h.z,(i*.37)%1);beam.b.setXYZW(i,go,.13,0,0);glow.a.setXYZW(i,h.cross,OZ+.12,h.z,.42);glow.b.setXYZW(i,(1-go)*.62,(i*.31)%1,0,0);glow.a.setXYZW(n+i,h.x,h.y+.03,h.z,.62);glow.b.setXYZW(n+i,go,(i*.23)%1,1,0)});for(const q of [beam.a,beam.b,glow.a,glow.b])q.needsUpdate=true};lay();
 return{list:[beam,glow],hits,lay,show(v){see.value=v;beam.visible=glow.visible=v>.01},all(v){every=v;lay()}}}
function rainfall([x0,x1],top){const n=190,r=Rig.rng(3),see={value:0},m=cards(n,'uniform float see;void main(){c=position.xy;k=b;float f=fract(rigT*b.x+a.w);vec4 q=viewMatrix*vec4(a.x,mix(a.y,a.z,f),b.w,1.);q.xy+=position.xy*vec2(.017,.17);s=smoothstep(0.,.12,f)*smoothstep(1.,.94,f);gl_Position=projectionMatrix*q;}','uniform float see;void main(){float v=(1.-abs(c.x)*2.)*(.5-c.y)*s*see;if(v<.01)discard;gl_FragColor=vec4(.10,.27,.55,v);\n#include <colorspace_fragment>\n}',{see},false);for(let i=0;i<n;i++){const x=mix(x0,x1,r());m.a.setXYZW(i,x,top+(r()-.5)*.12,SEA+bend(x,0),r());m.b.setXYZW(i,mix(.75,1.05,r()),0,0,mix(-.35,.5,r()))}m.show=v=>{see.value=v;m.visible=v>.01};m.show(0);return m}

/* ---------- the research plane ---------- */
const plane=()=>Rig.gear((k,part)=>{const h=part('probePlane'),WHITE=['paint',{color:'#eef2f4',rough:.4}],BLUE=['paint',{color:'#1f5fa8'}];h.lathe(WHITE,[[0,8.6],[.3,7.9,.2],[.62,5.4,.6],[.68,-1,.6],[.34,-6.6,.4],[0,-7.2]],0,0,0,{seg:28,axis:'x'});h.box(['gloss',{color:'#1c2a36'}],2.2,.5,.66,5.2,.44,0,{r:.22});h.box(BLUE,9.4,.16,1.3,.4,.02,0,{r:.05});
 for(const s of [-1,1]){h.plate(WHITE,[[-1.5,0],[1.5,0],[.5,11.5],[-.5,11.5]],.2,-.2,.2,s*.4,{rot:[s*PI/2,0,0],bevel:.05});h.lathe(WHITE,[[0,1.9],[.3,1.5,.2],[.34,-1,.2],[0,-1.7]],.2,.02,s*5.4,{seg:18,axis:'x'});h.plate(WHITE,[[-.8,0],[.7,0],[.1,3.3],[-.6,3.3]],.12,-6.2,.35,s*.1,{rot:[s*PI/2,0,0],bevel:.03})}h.plate(BLUE,[[-1.2,0],[1,0],[-.4,2.7],[-1.5,2.7]],.16,-6.1,.3,0,{bevel:.03})});

X.land=()=>{
 const g=new T.Group(),yard=new T.Group(),pole=new T.Group(),E=earth(),S=water(),flat=(list,p=g)=>{for(const m of list)p.add(m)};let polar=false;
 flat([backdrop(),...E.list,...S.list]);const fishes=fish();g.add(fishes,yard,pole);pole.visible=false;
 flat(trees(),yard);const field=new T.Group();field.name=field.userData.part='field';flat(wheat(),field);yard.add(field);const hs=house();hs.position.set(-.28,ground(-.28,-1.5),-1.5);hs.rotation.y=.12;const co=cooler();co.position.set(-.82,ground(-.82,.35)+.01,.35);co.rotation.y=.18;const fk=folk();yard.add(hs,co,fk);
 // Ice: bergs in the water and ridges on the land
 const berg=new T.IcosahedronGeometry(1,1),bp=berg.attributes.position,br=Rig.rng(8),seen=new Map;for(let i=0;i<bp.count;i++){const k=[bp.getX(i),bp.getY(i),bp.getZ(i)].map(v=>v.toFixed(2)).join();if(!seen.has(k))seen.set(k,.75+br()*.5);const s=seen.get(k);bp.setXYZ(i,bp.getX(i)*s,bp.getY(i)*s*.62,bp.getZ(i)*s)}berg.computeVertexNormals();
 pole.add(many(berg,new T.MeshStandardMaterial({color:'#eaf6fc',roughness:.35,flatShading:true}),[[-2.6,.38,.6,.34,.4],[-3.9,.3,-.6,.46,1.9],[-4.9,.2,.7,.3,3],[-2.4,.33,-1.6,.26,1],[1.2,.5,-1.4,.42,.2],[2.6,.46,-.9,.52,2.4],[3.9,.36,.1,.4,.9],[.1,.46,-.4,.24,2]]));
 const layer=X.haze({size:[17,1.25,5.4],color:'#4b6dff',tip:'#cbb0ff',thick:.55,low:.4,top:.62,grain:1.25,drift:.005,side:.05});layer.name=layer.userData.part='ozone';layer.position.set(0,OZ,-.5);loose(layer);g.add(layer);let gx=0,reach=1,open=0;const gapAt=x=>open*(1-smooth(reach*.3,reach,abs(x-gx)));
 const cl=new T.Group();cl.name=cl.userData.part='cloud';const cm=cloud([[-.62,-.05,0,.3],[-.25,.06,.04,.38],[.18,.08,-.04,.35],[.56,-.04,.03,.27],[0,-.12,.14,.34],[-.88,-.12,-.02,.17],[.86,-.12,.02,.16]],[2.5,1.15,1.1]);cl.add(cm);cl.position.set(-2.62,2.42,.05);cm.u.o.value.copy(cl.position);g.add(cl);
 const R=rays(gapAt),drops=rainfall([-3.45,-1.85],2.16);flat([...R.list,drops]);R.show(0);
 // Salt goes up from the sea and comes back with the rain. R-12 goes up from the cooler and nothing brings it back.
 const salt=many(new T.BoxGeometry(.055,.055,.055),new T.MeshStandardMaterial({color:'#ffffff',emissive:'#ffffff',emissiveIntensity:.55}),Array.from({length:30},()=>[0,-9,0]));salt.frustumCulled=false;g.add(salt);salt.visible=false;const M=new T.Matrix4,Q=new T.Quaternion,U=new T.Euler;let time=0,gas=[],going=false;
 const w={group:g,OZ,SLANT,ground,yard,field,folk:fk,cooler:co,cloud:cl,ozone:layer,rays:R,fishes,
  light:{sky:'#0b2a55',haze:'#9cc6ea',env:.8,exposure:1,key:['#fff0d2',3.7,-.5,1.05,.75],rim:['#bcdcff',.7,.9,.5,-.8],hemi:['#cfe6fb','#6b7a55',1],floor:null,mirror:0,panels:[['#eaf5ff',2.6,0,9,0,16,16],['#fff3da',14,-5,8,5,2.4,2.4],['#d5e9f7',1.4,-9,2,0,14,8],['#d5e9f7',1.4,9,2,0,14,8],['#d5e9f7',1.4,0,2,9,14,8],['#a9cdf0',1.6,0,2,-9,14,8],['#7f8a78',.6,0,-6,0,18,18]]},
  polar(on){if(on===polar)return;polar=on;yard.visible=!on;pole.visible=on;fishes.visible=!on;E.polar(on);S.top.material.color.set(on?'#164e78':'#1b6fae')},
  /** The molecules that ride up from the cooler. */
  riders(list){gas=list},
  freon(on){going=on;for(const m of gas)m.visible=on},salt(on){salt.visible=on},rain(on){drops.show(on?1:0);cm.u.wet.value=on?1:0},
  tick(dt){time+=dt;fishes.children.forEach((f,i)=>{const q=sin(time*.35+i*1.9);f.position.x=f.userData.x+q*.12;f.scale.x=abs(f.scale.x)*(cos(time*.35+i*1.9)<0?-1:1)});
   if(salt.visible){for(let i=0;i<30;i++){const s=(time*.085+i/30)%1,x=-3.4+(i*.618%1)*1.5,z=.1+(i*.37%1)*.5,y=s<.55?mix(SEA,2.3,s/.55):mix(2.2,SEA-.05,(s-.55)/.45);salt.setMatrixAt(i,s>.5&&s<.6?M.makeScale(0,0,0):M.compose(V3(x+(s>.55?.1:.12*sin(s*14+i)),y,z),Q.setFromEuler(U.set(time*1.3+i,time+i*2,0)),V3(1,1,1)))}salt.instanceMatrix.needsUpdate=true}
   if(going)gas.forEach((m,i)=>{const s=(time*.055+i/gas.length)%1;m.position.set(-.82+.75*s+.1*sin(s*9+i),mix(1,OZ-.05,s),.45);m.rotation.set(time*.5+i,time*.7+i*2,0);m.scale.setScalar(.36*smooth(0,.07,s)*smooth(1,.95,s)+.001)})}};
 layer.gap=(x,r=1.4,o=1)=>{gx=x;reach=r;open=o;layer.u.gap.value.set(x,-.2,r,o);R.lay()};
 w.plane=()=>{const p=plane();p.scale.setScalar(1.35);g.add(p);return p};return w};
})();
