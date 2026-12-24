/* The rig, part 10: a place to stand. Scenery that goes around a machine, so it stands somewhere real and not in the dark.

   Rig.place(rig,'yard');                   the side of a house at dusk. One line, after the machine is on the stage.
   Rig.place(rig,'desert');                 a desert yard in the afternoon for gear/evaporative.js, and an equipment room for the absorption machine.
   Rig.place(rig,'shop',{floor:-36});       a shop in the evening for bench work, fitted around whatever is on the stage. floor: the thing stands on a table top, and the floor is this far below.
   Rig.place(rig,'basement');               block walls, a small high window and the joists of the house overhead, for gear that lives downstairs.
   Rig.place(rig,'kitchen');                a restaurant kitchen after closing, and the lot behind it, for gear/walkin.js.
   Rig.place(rig,'yard',{unit:[-55,0],wall:-12.3,cut:17,inside:true});    or say where things are, in inches. It finds them by their part names if you do not.
     unit    middle of the outdoor unit, x and z            wall    the outer face of the house wall, to the right of the unit
     cut     where the house is sliced open, facing you      inside  also build the room behind that wall, for the air handler

   Scenery is only a backdrop. Nobody can tap it, it never blocks a tap or counts when a view is framed, and whatever comes between you
   and the machine fades away. It steps back into the dark while anything on the machine is glass, as in See inside.
   P=Rig.place(...) gives back P.quiet(0..1), P.hide('fenceBack',true), P.pieces, P.cost() and P.remove().

   Every fixed thing is poured into a few big meshes. Each shape carries its own color, shine and grain, so a whole house wall is one drawing call. */
(function(){
'use strict';
const T=THREE,Rig=window.Rig,{form,V,clamp,mix,rng}=Rig,PI=Math.PI,LOOKS=Rig.LOOKS,PLACES={};

/* ---------- the light and air every piece shares ---------- */
/* uHub: middle of what you came to see, and in y how far it stretches to each side. uPool: the light on the machine reaches this far, then falls to z. uDeep: where the evening haze starts and ends.
   uLp, uLc: four small lamps, place with fade, then color. uWin: a lit window at x, from z to z. uWy: its sill, its head, and the lamp in the room behind it. */
const AIR=`uniform vec3 uHub,uPool,uHaze,uWc;uniform vec2 uDeep;uniform vec4 uLp[4],uWin,uWy;uniform vec3 uLc[4];uniform float uDim;
float rigFar(vec3 p){vec2 q=p.xz-uHub.xz;q.x=max(abs(q.x)-uHub.y,0.);return length(q);}
float rigPool(vec3 p){return mix(uPool.z,1.,1.-smoothstep(uPool.x,uPool.y,rigFar(p)));}
vec3 rigLamps(vec3 p,vec3 n){vec3 s=vec3(0.);
 for(int i=0;i<4;i++){vec3 d=uLp[i].xyz-p;float k=dot(d,d);s+=uLc[i]*(max(dot(n,d)*inversesqrt(k+1e-4),0.)*.86+.14)/(1.+k*uLp[i].w);}
 // The window throws its own shape across the yard, softer the farther it goes.
 float gap=uWin.x-p.x;if(gap>.02){vec3 S=vec3(uWin.x+uWy.z,uWy.w,(uWin.y+uWin.z)*.5);float t=gap/(S.x-p.x);vec3 h=mix(p,S,t);float b=.05+.05*gap,m=(uWin.y+uWin.z)*.5;
  float a=smoothstep(uWin.y-b,uWin.y+b,h.z)*(1.-smoothstep(uWin.z-b,uWin.z+b,h.z))*smoothstep(uWy.x-b,uWy.x+b,h.y)*(1.-smoothstep(uWy.y-b,uWy.y+b,h.y));a*=1.-.6*(1.-smoothstep(.03+b*.3,.09+b,abs(h.y-(uWy.x+uWy.y)*.5)));
  vec3 d=S-p;s+=uWc*a*(max(dot(n,normalize(d)),0.)*.8+.2)/(1.+dot(d,d)*.018);}
 return s;}
vec3 rigAir(vec3 c,vec3 p){float f=smoothstep(uDeep.x,uDeep.y,rigFar(p));c=mix(c,uHaze,f);return mix(c,c*vec3(.17,.2,.27)+vec3(.001,.002,.004),uDim);}
`,DITHER='fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))';
const lampSet=()=>({uHub:{value:V()},uPool:{value:V(5,15,.3)},uHaze:{value:new T.Color('#24394a')},uWc:{value:V()},uDeep:{value:new T.Vector2(16,46)},uLp:{value:[0,1,2,3].map(()=>new T.Vector4(0,-50,0,1))},uLc:{value:[0,1,2,3].map(()=>V())},uWin:{value:new T.Vector4(-99,0,0,0)},uWy:{value:new T.Vector4(0,0,4,6)},uDim:{value:0},rigT:Rig.clock});
/* The parts of a shader every piece needs: where each point is in the world, and which way it faces. */
const WHERE='varying vec3 vW,vNw;',WORLD=`{vec4 q=vec4(transformed,1.);vec3 n=normal;
 #ifdef USE_INSTANCING
 q=instanceMatrix*q;n=mat3(instanceMatrix)*n;
 #endif
 vW=(modelMatrix*q).xyz;vNw=normalize(mat3(modelMatrix)*n);}`;
/** Teach a lit material about this place. `f` may add to the shader before it is built. */
function dress(m,L,f,key){
 const gone={value:0};m.userData.gone=gone;
 m.onBeforeCompile=s=>{Object.assign(s.uniforms,L,{uGone:gone});
  s.vertexShader=WHERE+'\n'+s.vertexShader.replace('#include <project_vertex>',WORLD+'\n#include <project_vertex>');
  s.fragmentShader=WHERE+'uniform float uGone;\n'+AIR+s.fragmentShader.replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>\nif(uGone>0.&&${DITHER}<uGone)discard;`)
   .replace('#include <lights_fragment_begin>','#include <lights_fragment_begin>\n{float k=rigPool(vW);reflectedLight.directDiffuse*=k;reflectedLight.directSpecular*=k;}')
   .replace('#include <opaque_fragment>','outgoingLight+=diffuseColor.rgb*rigLamps(vW,rigN);outgoingLight=rigAir(outgoingLight,vW);\n#include <opaque_fragment>')
   .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\nvec3 rigN=vNw;');
  f?.(s)};
 m.customProgramCacheKey=()=>'place'+key;return m}
/** The plain picture's version: all the light is worked out at the corners. */
const PLAINLIGHT=`vec3 plainLight(vec3 p,vec3 n){float k=rigPool(p);return (vec3(.2,.27,.34)*(.75+.25*n.y)+vec3(1.,.93,.84)*.62*max(dot(n,normalize(vec3(-.62,1.2,.75))),0.)*k)+rigLamps(p,n)*.8;}`;
const plainMat=(L,vert,frag,o={})=>new T.ShaderMaterial({uniforms:{...L,uGone:{value:0},...(o.uniforms||{})},side:o.side||T.FrontSide,vertexShader:AIR+PLAINLIGHT+vert,fragmentShader:'uniform float uGone;\n'+frag.replace('void main(){',`void main(){if(uGone>0.&&${DITHER}<uGone)discard;`)});
const OUT='\nif(!all(lessThan(abs(gl_FragColor.rgb),vec3(6e4))))gl_FragColor.rgb=vec3(0.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';

/* ---------- a pile: many things poured into one mesh ---------- */
const col=new T.Color(),p3=V(),q3=V();
/** Colors and finishes used all over a place: [color, {rough, metal, bump, mottle, grain}]. grain is noise tiles per foot along x, y and z, so a low number stretches it into wood grain. */
const FINISH={
 paint:{rough:.62,mottle:.07,grain:[.5,3,.5],bump:.06},trim:{rough:.5,mottle:.05,grain:[1,1,1],bump:.03},concrete:{rough:.92,mottle:.34,grain:[1.7,1.7,1.7],bump:.32},
 wood:{rough:.86,mottle:.42,grain:[5,.32,5],bump:.3},woodX:{rough:.82,mottle:.34,grain:[.32,5,5],bump:.22},woodZ:{rough:.82,mottle:.34,grain:[5,5,.32],bump:.22},
 metal:{rough:.42,metal:.75,mottle:.08,grain:[2,2,2],bump:.03},coat:{rough:.46,mottle:.05,grain:[3,3,3],bump:.03},plastic:{rough:.5,mottle:.04,grain:[3,3,3],bump:.02},
 paper:{rough:.95,mottle:.12,grain:[1,1,1],bump:.08},fluff:{rough:1,mottle:.5,grain:[5,5,5],bump:.9},glow:{rough:.6,glow:1,mottle:0},soil:{rough:1,mottle:.5,grain:[2,2,2],bump:.6}
};
function pile(seed=3){
 const P=[],N=[],C=[],M=[],G=[],I=[],r=rng(seed),st=[new T.Matrix4()];
 const fin=o=>{const f=typeof o==='string'?FINISH[o]:{...(FINISH[o?.is]||{}),...o};return{rough:.8,metal:0,glow:0,bump:0,mottle:0,grain:[1,1,1],...f}};
 const S={r,
  /** One corner: place, way it faces, color as three numbers, finish. */
  v(p,n,c,f,k=1){const m=st.at(-1);p3.set(p[0],p[1],p[2]).applyMatrix4(m);q3.set(n[0],n[1],n[2]).transformDirection(m);if(f.shade)k*=f.shade(p3.x,p3.y,p3.z);P.push(p3.x,p3.y,p3.z);N.push(q3.x,q3.y,q3.z);C.push(c.r*k,c.g*k,c.b*k);M.push(f.rough,f.metal,f.glow,f.bump);G.push(f.grain[0],f.grain[1],f.grain[2],f.mottle);return P.length/3-1},
  tri(a,b,c){I.push(a,b,c)},
  tint(color,vary=0){const c=col.set(color).clone();if(vary){const k=1+(r()-.5)*2*vary;c.r*=k*(1+(r()-.5)*vary*.5);c.g*=k;c.b*=k*(1+(r()-.5)*vary*.6)}return c},
  /** Four corners going around counterclockwise as you look at the face. */
  quad(a,b,c,d,color,o){const f=fin(o),t=color.isColor?color:S.tint(color,f.vary),u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],w=[d[0]-a[0],d[1]-a[1],d[2]-a[2]],n=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]],l=Math.hypot(...n)||1;const m=n.map(x=>x/l),i=[a,b,c,d].map((p,j)=>S.v(p,m,t,f,f.k?.[j]??1));I.push(i[0],i[1],i[2],i[0],i[2],i[3]);return S},
  /** A box from corner to corner. Its edges are cut back and shaded round, for 44 triangles. */
  box(x0,x1,y0,y1,z0,z1,color,o){
   const f=fin(o),t=color.isColor?color:S.tint(color,f.vary),lo=[Math.min(x0,x1),Math.min(y0,y1),Math.min(z0,z1)],hi=[Math.max(x0,x1),Math.max(y0,y1),Math.max(z0,z1)],b=Math.min(f.bev??.12,(hi[0]-lo[0])*.3,(hi[1]-lo[1])*.3,(hi[2]-lo[2])*.3),id={};
   for(let a=0;a<3;a++)for(const s of [0,1]){const n=[0,0,0];n[a]=s?1:-1;const u=(a+1)%3,w=(a+2)%3;for(const i of [0,1])for(const j of [0,1]){const p=[0,0,0];p[a]=s?hi[a]:lo[a];p[u]=i?hi[u]-b:lo[u]+b;p[w]=j?hi[w]-b:lo[w]+b;id[a+''+s+i+j]=S.v(p,n,t,f)}}
   const c=(a,s,i,j)=>id[a+''+s+i+j],Q=(p,q,x,y)=>I.push(p,q,x,p,x,y);
   for(let a=0;a<3;a++)for(const s of [0,1]){const q=[c(a,s,0,0),c(a,s,1,0),c(a,s,1,1),c(a,s,0,1)];if(!s)q.reverse();Q(...q)}
   if(b>0){// Along each edge, join the two faces that meet there.
    for(let a=0;a<3;a++){const u=(a+1)%3;for(const s of [0,1])for(const t2 of [0,1]){// face a side s meets face u side t2; the edge runs along w
      const A=j=>c(a,s,t2,j),B=j=>c(u,t2,j,s),q=[A(0),B(0),B(1),A(1)];if((s^t2)===0)Q(...q);else Q(...q.reverse())}}
    for(const x of [0,1])for(const y of [0,1])for(const z of [0,1]){const q=[c(0,x,y,z),c(1,y,z,x),c(2,z,x,y)];(x+y+z)%2?I.push(q[0],q[1],q[2]):I.push(q[0],q[2],q[1])}}
   return S},
  /** Any shape from rig/form.js. */
  add(geo,color,o,x=0,y=0,z=0,rot){const f=fin(o),t=S.tint(color,f.vary),m=new T.Matrix4().compose(V(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(...(rot||[0,0,0]))),V(1,1,1));st.push(st.at(-1).clone().multiply(m));const p=geo.attributes.position,n=geo.attributes.normal,at=P.length/3;for(let i=0;i<p.count;i++)S.v([p.getX(i),p.getY(i),p.getZ(i)],[n.getX(i),n.getY(i),n.getZ(i)],t,f);const g=geo.index;for(let i=0;i<(g?g.count:p.count);i++)I.push(at+(g?g.getX(i):i));st.pop();return S},
  rod(x,y,z,rad,len,axis,color,o={}){return S.add(form.cyl(rad,len,{seg:o.seg||14,bevel:o.bevel??Math.min(.1,rad*.2),steps:1,r2:o.r2}),color,o,x,y,z,axis==='x'?[0,0,-PI/2]:axis==='z'?[PI/2,0,0]:[0,0,0])},
  pipe(pts,rad,color,o={}){return S.add(form.tube(pts,rad,{bend:o.bend??1.5,seg:o.seg||10,steps:o.steps||4,soft:o.soft,caps:false}),color,o)},
  /** Work from another origin for a while: S.at([x,y,z],turn,()=>{...}). turn is about y, in radians. */
  at(p,turn,f){const m=new T.Matrix4().makeRotationY(turn||0).setPosition(p[0],p[1],p[2]);st.push(st.at(-1).clone().multiply(m));f();st.pop();return S},
  mesh(mats){const g=new T.BufferGeometry(),A=(k,a,n)=>g.setAttribute(k,new T.Float32BufferAttribute(a,n));A('position',P,3);A('normal',N,3);A('color',C,3);A('aM',M,4);A('aG',G,4);g.setIndex(I);const m=new T.Mesh(g,mats());m.receiveShadow=true;m.name='pile';return m}};
 return S}
/** The one material every pile uses. */
function pileMat(L){
 const [A]=Rig.noise(),m=dress(new T.MeshStandardMaterial({vertexColors:true,roughness:1,metalness:1,envMapIntensity:.8}),L,s=>{s.uniforms.rigA={value:A};
  s.vertexShader='attribute vec4 aM,aG;varying vec4 vM,vG;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvM=aM;vG=aG;');
  s.fragmentShader='varying vec4 vM,vG;uniform sampler2D rigA;vec3 rigB;float rigF;\n'+s.fragmentShader
   .replace('#include <color_fragment>',`#include <color_fragment>
   {vec3 q=vW*vG.xyz,a=abs(vNw);float ax=step(a.y,a.x)*step(a.z,a.x),ay=(1.-ax)*step(a.z,a.y);vec2 u=ax>.5?q.zy:ay>.5?q.xz:q.xy;vec4 t=texture2D(rigA,u),r=texture2D(rigA,u*.19+.37);
   rigF=(r.b-.5)+(t.b-.5)*.7;diffuseColor.rgb*=max(.1,1.+rigF*vG.w);vec2 g=(t.rg-.5)*vM.w;rigB=ax>.5?vec3(0.,g.y,g.x):ay>.5?vec3(g.x,0.,g.y):vec3(g.x,g.y,0.);}`)
   .replace('#include <roughnessmap_fragment>','float roughnessFactor=clamp(vM.x+rigF*.25,.06,1.);').replace('#include <metalnessmap_fragment>','float metalnessFactor=vM.y;')
   .replace('vec3 rigN=vNw;','normal=normalize(normal-mat3(viewMatrix)*rigB);vec3 rigN=normalize(vNw-rigB);').replace('#include <emissivemap_fragment>','totalEmissiveRadiance=diffuseColor.rgb*vM.z*(1.-.62*uDim);')},'pile');
 m.userData.plain=plainMat(L,`attribute vec3 color;attribute vec4 aM;varying vec3 vC;void main(){vec4 w=modelMatrix*vec4(position,1.);vec3 n=normalize(mat3(modelMatrix)*normal);vC=rigAir(color*plainLight(w.xyz,n)+color*aM.z*.8,w.xyz);gl_Position=projectionMatrix*viewMatrix*w;}`,`varying vec3 vC;void main(){gl_FragColor=vec4(vC,1.);${OUT}}`);
 return m}

/* ---------- pictures painted in the page, so there is nothing to load ---------- */
const canvas=(w,h=w)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return[c,c.getContext('2d',{willReadFrequently:true})]},small=()=>Math.min(screen.width||1000,screen.height||1000)<700||(navigator.hardwareConcurrency||4)<4;
const memo=new Map(),once=(k,f)=>{if(!memo.has(k))memo.set(k,f());return memo.get(k)};
function tex(src,o={}){const t=src.data?new T.DataTexture(src.data,src.width,src.height,T.RGBAFormat):new T.CanvasTexture(src);t.colorSpace=o.raw?T.NoColorSpace:T.SRGBColorSpace;t.anisotropy=8;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;if(o.tile)t.wrapS=t.wrapT=T.RepeatWrapping;t.needsUpdate=true;return t}
/** Crushed stone from above, three feet to a tile: a picture of its color, and one of its slope and height. */
const gravel=()=>once('gravel',()=>{
 const N=small()?512:1024,r=rng(21),[a,ga]=canvas(N),[b,gb]=canvas(N),inch=N/36,list=[],tones=['#8b867e','#98918a','#7b7a7a','#a29a8d','#74716d','#8d7f70','#aca395','#7f8386','#6b6866','#978674','#908f8c'];
 ga.fillStyle='#4b463f';ga.fillRect(0,0,N,N);gb.fillStyle='#000';gb.fillRect(0,0,N,N);
 for(let i=0;i<5200;i++)list.push([r()*N,r()*N,(.24+Math.pow(r(),1.7)*.5)*inch,r()]);list.sort((p,q)=>p[3]-q[3]);
 for(const [x,y,s,h] of list){
  const k=6+(r()*3|0),turn=r()*6.28,flat=.62+r()*.38,ca=Math.cos(turn),sa=Math.sin(turn),pts=[];for(let i=0;i<k;i++){const f=(i+(r()-.5)*.55)/k*6.283,q=s*(.84+r()*.3),u=Math.cos(f)*q,v=Math.sin(f)*q*flat;pts.push([u*ca-v*sa,u*sa+v*ca])}
  const tone=col.set(tones[r()*tones.length|0]).multiplyScalar(.8+r()*.36).getStyle(),lean=r()*6.28,lx=Math.cos(lean)*s,ly=Math.sin(lean)*s,g0=.42+h*.38,L=v=>{const q=Math.max(0,Math.min(255,v*255))|0;return`rgb(${q},${q},${q})`};
  for(const dx of [0,x<s*1.3?N:x>N-s*1.3?-N:null])for(const dy of [0,y<s*1.3?N:y>N-s*1.3?-N:null]){if(dx===null||dy===null)continue;
   const path=(g,z)=>{g.beginPath();pts.forEach(([u,v],i)=>i?g.lineTo(x+dx+u*z,y+dy+v*z):g.moveTo(x+dx+u*z,y+dy+v*z));g.closePath()};
   path(ga,1.1);ga.fillStyle='rgba(38,33,28,.42)';ga.fill();path(ga,.96);ga.fillStyle=tone;ga.fill();
   path(gb,1);gb.fillStyle=L(g0*.55);gb.fill();const gr=gb.createLinearGradient(x+dx-lx,y+dy-ly,x+dx+lx,y+dy+ly);gr.addColorStop(0,L(g0-.13));gr.addColorStop(1,L(g0+.13));path(gb,.76);gb.fillStyle=gr;gb.fill()}}
 const A=ga.getImageData(0,0,N,N),B=gb.getImageData(0,0,N,N).data,H=new Float32Array(N*N),K=new Float32Array(N*N);for(let i=0;i<N*N;i++)H[i]=B[i*4]/255;
 // One soft pass, so edges are worn round and not cut with a knife.
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){const u=(y+N-1)%N*N,d=(y+1)%N*N,m=y*N,l=(x+N-1)%N,q=(x+1)%N;K[m+x]=(H[m+x]*4+(H[m+l]+H[m+q]+H[u+x]+H[d+x])*2+H[u+l]+H[u+q]+H[d+l]+H[d+q])/16}
 const O=new Uint8Array(N*N*4),D=A.data;for(let y=0;y<N;y++)for(let x=0;x<N;x++){const i=y*N+x,h=K[i],sx=K[y*N+(x+1)%N]-K[y*N+(x+N-1)%N],sy=K[(y+1)%N*N+x]-K[(y+N-1)%N*N+x],k=.52+.48*Math.min(1,h*1.75),j=i*4;D[j]*=k;D[j+1]*=k;D[j+2]*=k;O[j]=Math.max(0,Math.min(255,128+sx*330));O[j+1]=Math.max(0,Math.min(255,128+sy*330));O[j+2]=h*255;O[j+3]=255}
 return{map:tex({data:new Uint8Array(D.buffer),width:N,height:N},{tile:true}),slope:tex({data:O,width:N,height:N},{tile:true,raw:true})}});
/** Mown grass from above, three feet to a tile. */
const turf=()=>once('turf',()=>{const N=512,r=rng(5),[c,g]=canvas(N);g.fillStyle='#27311f';g.fillRect(0,0,N,N);for(let i=0;i<9000;i++){const x=r()*N,y=r()*N,f=r()*6.28,l=8+r()*20,t=r();g.strokeStyle=col.setHSL(.21+r()*.085+(r()<.1?-.07:0),.2+r()*.17,.085+t*.135).getStyle();g.lineWidth=1+r()*1.3;for(const dx of [0,-N,N])for(const dy of [0,-N,N]){if((dx&&Math.abs(x+dx-N/2)>N/2+30)||(dy&&Math.abs(y+dy-N/2)>N/2+30))continue;g.beginPath();g.moveTo(x+dx,y+dy);g.quadraticCurveTo(x+dx+Math.cos(f)*l*.5+(r()-.5)*5,y+dy+Math.sin(f)*l*.5,x+dx+Math.cos(f)*l,y+dy+Math.sin(f)*l);g.stroke()}}return tex(c,{tile:true})});
/** Cut-outs keep a leaf color past their edge, or they get a dark rim when they are far away. */
function cutout(c,g,fill){const w=c.width,h=c.height,d=g.getImageData(0,0,w,h),k=col.set(fill).convertLinearToSRGB?[...hex(fill)]:[60,80,40];for(let i=0;i<d.data.length;i+=4)if(d.data[i+3]<70){d.data[i]=k[0];d.data[i+1]=k[1];d.data[i+2]=k[2]}const f=new Uint8Array(w*h*4);for(let y=0;y<h;y++)f.set(d.data.subarray((h-1-y)*w*4,(h-y)*w*4),y*w*4);return tex({data:f,width:w,height:h})}
const hex=s=>{const n=parseInt(s.slice(1),16);return[n>>16,n>>8&255,n&255]};
const blades=()=>once('blades',()=>{const r=rng(9),[c,g]=canvas(256,128);for(let i=0;i<34;i++){const x=10+r()*236,b=(r()-.5)*46,h=52+r()*70,w=2.6+r()*2.6,gr=g.createLinearGradient(0,128,0,128-h),q=.24+r()*.07;gr.addColorStop(0,col.setHSL(q-.03,.24,.1).getStyle());gr.addColorStop(1,col.setHSL(q-.02,.24+r()*.12,.25+r()*.14).getStyle());g.fillStyle=gr;g.beginPath();g.moveTo(x-w,128);g.quadraticCurveTo(x-w*.6+b*.3,128-h*.55,x+b,128-h);g.quadraticCurveTo(x+w*.8+b*.3,128-h*.5,x+w,128);g.fill()}return cutout(c,g,'#46523a')});
const leaves=()=>once('leaves',()=>{const r=rng(14),[c,g]=canvas(256);g.strokeStyle='#3b3324';g.lineWidth=2.4;for(let i=0;i<7;i++){const f=i/7*6.28+r();g.beginPath();g.moveTo(128,128);g.lineTo(128+Math.cos(f)*78,128+Math.sin(f)*78);g.stroke()}
 for(let i=0;i<64;i++){const f=r()*6.28,d=Math.sqrt(r())*98,x=128+Math.cos(f)*d,y=128+Math.sin(f)*d,a=f+(r()-.5)*2,l=15+r()*13,w=l*.36;g.save();g.translate(x,y);g.rotate(a);const gr=g.createLinearGradient(0,-w,0,w),q=.25+r()*.07,s=.24+r()*.16,v=.13+r()*.13;gr.addColorStop(0,col.setHSL(q,s,v*1.5).getStyle());gr.addColorStop(.5,col.setHSL(q,s,v).getStyle());gr.addColorStop(1,col.setHSL(q,s,v*.72).getStyle());g.fillStyle=gr;g.beginPath();g.moveTo(-l,0);g.quadraticCurveTo(0,-w*1.7,l,0);g.quadraticCurveTo(0,w*1.7,-l,0);g.fill();g.strokeStyle='rgba(190,205,140,.22)';g.lineWidth=1;g.beginPath();g.moveTo(-l,0);g.lineTo(l,0);g.stroke();g.restore()}return cutout(c,g,'#33461f')});
/** Rooftops and trees past the fence, painted soft and dark against the last light. It covers half the way around and is mirrored for the rest. */
const skyline=()=>once('skyline',()=>{
 const W=2048,H=512,r=rng(33),[c,g]=canvas(W,H),Y=deg=>H-(deg+6)/40.1*H,D=d=>d/40.1*H,blob=(x,y,s,t,q=1.25)=>{g.fillStyle=t;g.beginPath();g.ellipse(x,y,s*q,s,0,0,7);g.fill()};
 // From a yard you see over the fence by a few degrees at most, so what counts is right above the horizon: far trees close to the color of the air, with the last light behind them.
 for(const [hi,tone,t2,n,a,b] of [[1.5,'#50697b','#577183',420,.013,.041],[1,'#33495a','#3a5162',380,.021,.057]]){g.fillStyle=tone;for(let x=0;x<=W;x+=4){const h=.15+(Math.sin(x*a)*.5+.5)*hi*.55+(Math.sin(x*b+2)*.5+.5)*hi*.3;g.fillRect(x,Y(h),4,H)}for(let i=0;i<n;i++){const x=r()*W,h=.15+(Math.sin(x*a)*.5+.5)*hi*.55+(Math.sin(x*b+2)*.5+.5)*hi*.3;blob(x,Y(h*(.55+r()*.5)),D(.22+r()*.34),i%3?tone:t2)}}
 // Neighbors, lamps on
 for(const [x,w,h,rf] of [[330,150,2.5,1.9],[1120,178,2.2,1.7],[1720,136,2.7,1.8]]){g.fillStyle='#25384a';g.fillRect(x,Y(h),w,H);g.beginPath();g.moveTo(x-9,Y(h));g.lineTo(x+w*.24,Y(h+rf));g.lineTo(x+w*.76,Y(h+rf));g.lineTo(x+w+9,Y(h));g.closePath();g.fillStyle='#1c2c3a';g.fill();g.fillRect(x+w*.62,Y(h+rf+.7),9,D(1.2));for(const [u,v,q,z,t] of [[.12,1.9,.12,1,'#ffcf8c'],[.36,1.9,.12,1,'#e8a662'],[.7,1.9,.18,1,'#ffd79c']]){g.fillStyle=t;g.fillRect(x+w*u,Y(v),w*q,D(z));g.fillStyle='#25384a';g.fillRect(x+w*(u+q/2)-.7,Y(v),1.4,D(z));g.fillRect(x+w*u,Y(v-z/2)-.7,w*q,1.4)}}
 // Nearer trees: trunks, then hundreds of dabs of leaves with sky between them, lighter on the side of the sunset
 for(const [x,h,w] of [[70,11,56],[215,6.5,40],[610,13,72],[700,8,44],[930,6,36],[1000,9,48],[1440,12,68],[1530,7,42],[1960,10,58]]){
  g.strokeStyle='#1d3140';g.lineWidth=3;g.beginPath();g.moveTo(x,H);g.lineTo(x+3,Y(h*.55));g.stroke();for(let i=0;i<7;i++){g.lineWidth=2.4;g.beginPath();g.moveTo(x+2,Y(h*(.22+i*.06)));g.lineTo(x+(r()-.5)*w*1.4,Y(h*(.5+r()*.42)));g.stroke()}
  const cl=[];for(let i=0;i<26;i++){const f=r()*6.28,d=Math.pow(r(),.6);cl.push([Math.cos(f)*d,Math.sin(f)*d,.5+r()*.5])}cl.sort((a,b)=>a[2]-b[2]);
  for(const [u,v,q] of cl){const cx=x+u*w*(.8+.2*Math.sin(v*5+x)),cy=Y(h*.52)-v*D(h*.5),R=(5+w*.13)*(.7+q*.5);for(let i=0;i<54;i++){const f=r()*6.28,d=Math.sqrt(r()),a=Math.cos(f)*d,b=Math.sin(f)*d,lit=clamp(.42-(u*.35+a*.5)+(v*.3+b*.55)+(r()-.5)*.5,0,1)*q;g.fillStyle=col.setHSL(.55-.2*lit,.26+.1*lit,.06+lit*.12).getStyle();g.beginPath();g.ellipse(cx+a*R*1.25,cy-b*R,1+r()*2.2,.8+r()*1.3,r()*3,0,7);g.fill()}}}
 // Paint it once sharp and once soft, so the soft copy never fades out at the edge where the picture repeats.
 const [q,z]=canvas(W,H);z.drawImage(c,0,0);try{z.filter='blur(1.1px)'}catch{}z.drawImage(c,0,0);z.filter='none';const lo=z.createLinearGradient(0,Y(.2),0,Y(-3));lo.addColorStop(0,'rgba(44,62,76,0)');lo.addColorStop(1,'rgba(34,50,62,1)');z.fillStyle=lo;z.fillRect(0,Y(.2),W,H);const t=tex(q);t.wrapS=T.MirroredRepeatWrapping;return t});

/* ---------- ground, leaves and grass ---------- */
/** Leaves out every triangle of a flat sheet that lies wholly inside x0 to x1, z0 to z1, because another sheet covers it there. Ground fills the picture, and painting it twice costs twice. */
const hole=(g,x0,x1,z0,z1)=>{const p=g.attributes.position,I=g.index.array,out=[],h=i=>p.getX(i)>=x0&&p.getX(i)<=x1&&p.getZ(i)>=z0&&p.getZ(i)<=z1;for(let i=0;i<I.length;i+=3)if(!(h(I[i])&&h(I[i+1])&&h(I[i+2])))out.push(I[i],I[i+1],I[i+2]);g.setIndex(out);return g};
/** Flat ground under a tiled picture. Its corners carry a shade, so it darkens under things and at the foot of walls. */
function ground(L,pic,o={}){
 const slope=o.slope,m=dress(new T.MeshLambertMaterial({map:pic,vertexColors:true}),L,s=>{s.uniforms.rigA={value:Rig.noise()[0]};if(slope)s.uniforms.uSlope={value:slope};
  s.fragmentShader='uniform sampler2D rigA'+(slope?',uSlope':'')+';\n'+s.fragmentShader.replace('#include <map_fragment>',`vec2 gu=vW.xz/${(o.tile||3).toFixed(2)};vec4 gc=texture2D(map,gu);float big=texture2D(rigA,vW.xz*.061).b*.6+texture2D(rigA,vW.xz*.23+.4).b*.4;
   gc.rgb*=${o.patch||'mix(.72,1.22,big)'};diffuseColor.rgb*=gc.rgb;`)
   .replace('vec3 rigN=vNw;',slope?`vec4 gs=texture2D(uSlope,gu);vec3 gn=normalize(vec3(-(gs.r-.502)*2.6,1.,-(gs.g-.502)*2.6));normal=normalize(mat3(viewMatrix)*gn);vec3 rigN=gn;`:'vec3 rigN=vNw;').replace('#include <lights_fragment_end>',`#include <lights_fragment_end>\nreflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(${(o.sky||[.98,1.02,1.18]).map(x=>x.toFixed(3)).join()});`)},'ground'+(slope?1:0)+(o.patch||''));
 m.userData.plain=plainMat(L,'attribute vec3 color;varying vec3 vC,vQ;varying vec2 u;void main(){vec4 w=modelMatrix*vec4(position,1.);u=w.xz/'+(o.tile||3).toFixed(2)+';vC=color*plainLight(w.xyz,vec3(0.,1.,0.));vQ=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}','varying vec3 vC,vQ;varying vec2 u;uniform sampler2D map;\n'+AIR+`void main(){gl_FragColor=vec4(rigAir(texture2D(map,u).rgb*vC,vQ),1.);${OUT}}`,{uniforms:{map:{value:pic}}});return m}
/** A flat grid from x0 to x1 and z0 to z1. shade(x,z) darkens each corner. */
function sheet(x0,x1,z0,z1,nx,nz,y,shade){const P=[],N=[],C=[],I=[];for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){const x=mix(x0,x1,typeof nx==='number'?i/nx:0),z=mix(z0,z1,j/nz),k=shade?shade(x,z):1;P.push(x,y,z);N.push(0,1,0);C.push(k,k,k)}for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const a=j*(nx+1)+i,b=a+nx+1;I.push(a,b,a+1,a+1,b,b+1)}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setAttribute('color',new T.Float32BufferAttribute(C,3));g.setIndex(I);return g}
/** Leaves and grass: one flat card drawn many times. Each one carries the way it faces the light, and how deep in the shade it sits. */
function cards(L,pic,list,o={}){
 // In mixed order, because a slow machine draws only the first part of the list and no plant may lose all its leaves.
 const mixed=rng(5);for(let i=list.length-1;i>0;i--){const j=mixed()*(i+1)|0;[list[i],list[j]]=[list[j],list[i]]}
 const w=1,g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([-.5,0,0,.5,0,0,.5,1,0,-.5,1,0],3));g.setAttribute('normal',new T.Float32BufferAttribute([0,1,0,0,1,0,0,1,0,0,1,0],3));g.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,1,1,0,1],2));g.setIndex([0,1,2,0,2,3]);
 const f=new Float32Array(list.length*4),m=dress(new T.MeshStandardMaterial({map:pic,alphaTest:.42,side:T.DoubleSide,roughness:.9,metalness:0,envMapIntensity:.7}),L,s=>{
  s.vertexShader='attribute vec4 aF;varying float vK;uniform float rigT;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>\nvK=aF.w*mix(${o.root??.45},1.,uv.y);`).replace(WORLD,`{vec4 q=instanceMatrix*vec4(transformed,1.);q.xz+=vec2(sin(rigT*1.1+q.x*.05+q.z*.03),cos(rigT*.9+q.z*.06))*${(o.sway??.25).toFixed(2)}*uv.y;vW=(modelMatrix*q).xyz;vNw=normalize(aF.xyz);}`);
  s.vertexShader=s.vertexShader.replace('#include <project_vertex>','vec4 mvPosition=viewMatrix*vec4(vW,1.);gl_Position=projectionMatrix*mvPosition;');
  s.fragmentShader='varying float vK;\n'+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.rgb*=vK;').replace('vec3 rigN=vNw;','normal=normalize(mat3(viewMatrix)*vNw);vec3 rigN=normalize(vNw);')},'card'+(o.root??.45)+(o.sway??.25));
 m.userData.plain=plainMat(L,'attribute vec4 aF;varying vec3 vC;varying vec2 u;void main(){vec4 w=modelMatrix*(instanceMatrix*vec4(position,1.));u=uv;vec3 c=vec3(1.);\n#ifdef USE_INSTANCING_COLOR\nc=instanceColor;\n#endif\nvC=c*aF.w*mix(.45,1.,uv.y)*plainLight(w.xyz,normalize(aF.xyz));gl_Position=projectionMatrix*viewMatrix*w;}',`varying vec3 vC;varying vec2 u;uniform sampler2D map;void main(){vec4 t=texture2D(map,u);if(t.a<.42)discard;gl_FragColor=vec4(t.rgb*vC,1.);${OUT}}`,{uniforms:{map:{value:pic}},side:T.DoubleSide});
 const M=new T.InstancedMesh(g,m,list.length),d=new T.Object3D(),c=new T.Color();list.forEach((q,i)=>{d.position.set(q.x,q.y,q.z);d.rotation.set(q.lean||0,q.turn||0,q.roll||0,'YXZ');d.scale.set(q.w,q.h,1);d.updateMatrix();M.setMatrixAt(i,d.matrix);f.set([q.n[0],q.n[1],q.n[2],q.k??1],i*4);M.setColorAt(i,q.c?c.setRGB(...q.c):c.setRGB(1,1,1))});
 g.setAttribute('aF',new T.InstancedBufferAttribute(f,4));M.receiveShadow=true;M.frustumCulled=false;M.userData.full=list.length;M.userData.keep=o.keep;return M}
/** A clump of leaves: cards all over a lumpy ball, each one facing out. */
function bush(r,list,x,z,R,H,n,tone=[1,1,1],y0=0){for(let i=0;i<n;i++){const t=Math.pow(r(),.86),v=(t-.4)/.62,f=r()*6.283,q=Math.sqrt(Math.max(.02,1-v*v)),lump=.82+.2*Math.sin(f*3+x)+.12*Math.sin(f*5+v*4),d=.62+.4*Math.pow(r(),.5),nx=Math.cos(f)*q,nz=Math.sin(f)*q,px=x+nx*R*lump*d,py=y0+Math.max(.09,t*(.7+.3*d))*H,pz=z+nz*R*lump*d,s=(R*.3+2.6)*(.8+r()*.5),k=(.3+.7*Math.pow(t,.8))*(.5+.5*(d-.62)/.4)*(.85+r()*.3);
 list.push({x:px,y:Math.max(y0-s*.12,py-s*.5),z:pz,w:s,h:s,turn:Math.atan2(nx,nz)+(r()-.5)*1.5,lean:-Math.max(-.25,v)*.9+(r()-.5)*.6,roll:(r()-.5)*2.6,n:[nx*.8,Math.max(.1,v)+.35,nz*.8],k,c:tone.map(t=>t*(.86+r()*.28))})}}
/** The shade inside a bush. */
function heart(S,x,z,R,H){const g=new T.SphereGeometry(1,11,8),p=g.attributes.position;for(let i=0;i<p.count;i++){const a=p.getX(i),b=p.getY(i),c=p.getZ(i),k=.86+.16*Math.sin(a*5+x)+.13*Math.sin(b*6+c*4+z);p.setXYZ(i,a*k*R*.46,b*k*H*.32,c*k*R*.46)}g.computeVertexNormals();S.add(g,'#3a4f2e',{rough:1,grain:[9,9,9],mottle:1.1},x,H*.36,z);S.rod(x,H*.12,z,.7,H*.3,'y','#3b3024',{is:'wood',seg:6})}

/* ---------- carpentry ---------- */
/** Lap siding on a wall that faces -x. Each board leans out at the foot and shades the one below it. Boards are cut to real lengths, so the joints never line up. */
function siding(S,x,za,zb,y0,y1,color,lap=7){
 for(let y=y0;y<y1-.4;y+=lap){const top=Math.min(y+lap,y1),mid=Math.max(y+.2,top-1.25);let z=za,cut=za-14-S.r()*90;
  while(z>zb+.1){const e=Math.max(zb,cut),c=S.tint(color,.055),k=1-.34*Math.max(0,1-(y-y0)/20),at=q=>x+.46*(q-y)/lap,F={is:'paint'};
   S.quad([x,y,e],[x,y,z],[at(mid),mid,z],[at(mid),mid,e],c,{...F,k:[k,k,1,1]});S.quad([at(mid),mid,e],[at(mid),mid,z],[at(top),top,z],[at(top),top,e],c,{...F,k:[1,1,.4,.4]});if(e>zb)S.quad([x-.015,y,e-.07],[x-.015,y,e+.07],[at(mid)-.015,mid,e+.07],[at(mid)-.015,mid,e-.07],c,{...F,k:[.5,.5,.6,.6]});
   S.quad([x+.5,y,e],[x+.5,y,z],[x,y,z],[x,y,e],c,{...F,k:[.12,.12,.3,.3]});z=e;cut=e-60-S.r()*84}}}
/** A privacy fence of dog-eared boards from a to b, [x,z] each. The good side faces left as you walk from a to b. */
function fence(S,a,b,tall=72){
 const L=Math.hypot(b[0]-a[0],b[1]-a[1]),turn=Math.atan2(-(b[1]-a[1]),b[0]-a[0]),n=Math.floor(L/5.68),r=S.r;
 S.at([a[0],0,a[1]],turn,()=>{for(let i=0;i<n;i++){const x=i*5.68+.1,w=5.5,h=tall+(r()-.5)*.9,z=(r()-.5)*.22,g=r(),c=S.tint(g<.5?'#8a8076':g<.8?'#7b746d':'#958674',.13),F='wood',lean=(r()-.5)*.12;
  S.quad([x,-1,z],[x+w,-1,z],[x+w+lean,16,z],[x+lean,16,z],c,{is:F,k:[.34,.34,.92,.92]});S.quad([x+lean,16,z],[x+w+lean,16,z],[x+w+lean,h-1.4,z],[x+lean,h-1.4,z],c,{is:F,k:[.92,.92,1.06,1.06]});S.quad([x+lean,h-1.4,z],[x+w+lean,h-1.4,z],[x+w-1.4+lean,h,z],[x+1.4+lean,h,z],c,F);
  S.quad([x+w+lean,0,z],[x+w,0,z-.6],[x+w+lean,h-1.4,z-.6],[x+w+lean,h-1.4,z],c,{is:F,k:[.3,.2,.4,.5]});S.quad([x+lean,0,z-.6],[x+lean,0,z],[x+lean,h-1.4,z],[x+lean,h-1.4,z-.6],c,{is:F,k:[.2,.3,.5,.4]});S.quad([x+1.4+lean,h,z],[x+w-1.4+lean,h,z],[x+w-1.4+lean,h,z-.6],[x+1.4+lean,h,z-.6],c,{is:F,k:[1.1,1.1,1,1]});
  S.quad([x+w,-1,z-.65],[x,-1,z-.65],[x+lean,h-1.4,z-.65],[x+w+lean,h-1.4,z-.65],c,{is:F,k:[.4,.4,.8,.8]})}
  for(const y of [9,37,64])S.box(0,L,y,y+3.5,-2.3,-.75,'#7b7167',{is:'woodX',bev:.2});for(let x=0;x<=L+1;x+=Math.max(60,L/Math.round(L/95)))S.box(x-1.75,x+1.75,-1,tall+3,-5.9,-2.4,'#7d7368',{is:'wood',bev:.25})})}
/** An open stud wall that faces +z, from x0 to x1: studs at 16 inches, plates, and the back of the next room's drywall between them. */
function studs(S,x0,x1,z,tall,o={}){
 const pine={is:'wood',vary:.09,bev:.16},shade=(x,y)=>.5+.5*Math.min(1,(y+2)/26)*(1-.45*clamp((y-tall+30)/44,0,1));
 S.quad([x0,1.4,z-3.6],[x1,1.4,z-3.6],[x1,tall,z-3.6],[x0,tall,z-3.6],'#8f8778',{is:'paper',k:[.4,.4,.55,.55]});for(let x=x0+48.75;x<x1;x+=48)S.box(x-.12,x+.12,1.5,tall-3,z-3.62,z-3.55,'#c9c0ad',{is:'paper',k:.5,bev:0});
 S.box(x0,x1,0,1.5,z-3.5,z,'#8d8f68',{is:'woodX',bev:.14,shade});S.box(x0,x1,tall-1.5,tall,z-3.5,z,'#c79d68',{is:'woodX',bev:.14,shade});S.box(x0,x1,tall-3,tall-1.55,z-3.5,z,'#c1965f',{is:'woodX',bev:.14,shade});
 const at=[x0+.75];for(let x=x0+16;x<x1-2;x+=16)at.push(x);at.push(x1-.75);for(const x of at)S.box(x-.75,x+.75,1.5,tall-3,z-3.5,z,'#c89f6b',{...pine,shade});return at}

/* ---------- what hangs on the wall ---------- */
/** The electric meter, the outdoor disconnect, an outlet for whoever works on the unit, and the lantern. The wall faces -x at x=X. */
function fixtures(S,X,{zd,zm,zl}){
 const coat={is:'coat',bev:.22},gray='#8b9396',bronze={is:'metal',rough:.5,metal:.5,bev:.12},shade=(x,y)=>1;
 // Meter socket: a 200 amp box, its cover, the ring that holds the meter, and the pipe that brings power up out of the ground
 S.box(X-4.3,X+.2,52,67.5,zm-5.6,zm+5.6,gray,coat);S.box(X-4.75,X-4.2,52.6,66.9,zm-5.1,zm+5.1,'#969ea1',coat);S.rod(X-5,60,zm,3.75,.9,'x','#b9c0c3',{is:'metal',rough:.3,seg:30});S.rod(X-6.6,60,zm,2.9,3,'x','#5b6266',{is:'plastic',seg:26});S.box(X-5.1,X-4.7,53,54,zm-.6,zm+.6,'#c9b04a',{is:'metal',bev:.05});
 S.rod(X-2.3,25.6,zm,1.44,53.2,'y','#8f9698',{is:'plastic',seg:16});S.rod(X-2.3,49.6,zm,1.9,4.8,'y','#8a9193',{is:'plastic',seg:16});S.rod(X-2.3,51.8,zm,1.75,.9,'y','#9aa1a3',{is:'plastic',seg:16});for(const y of [18,40])S.box(X-3.9,X-.1,y,y+1.1,zm-2.6,zm+2.6,'#a9b0b2',{is:'metal',bev:.1});
 // Disconnect: a pull-out in a raintight box, with a lid that lifts
 S.box(X-3.1,X-.05,41,49.4,zd-2.6,zd+2.6,'#a3abad',coat);S.box(X-3.55,X-3,41.2,49.9,zd-2.75,zd+2.75,'#aeb6b8',{...coat,bev:.18});S.box(X-3.7,X-.2,49.3,50.1,zd-2.8,zd+2.8,'#b4bbbd',{...coat,bev:.2});S.box(X-3.95,X-3.5,41.5,42.5,zd-.5,zd+.5,'#7b8386',{is:'metal',bev:.08});
 // Outlet in a cover that shuts over a cord
 S.box(X-2.9,X-.05,17.5,23.6,zm+9.3,zm+12.9,'#7e878a',{is:'plastic',bev:.4});S.box(X-1,X-.02,17,24.1,zm+8.9,zm+13.3,'#8f989b',{is:'plastic',bev:.3});
 // Lantern
 S.box(X-1,X+.1,66,76,zl-2.4,zl+2.4,'#2c2621',bronze);S.pipe([[X-.8,73.5,zl],[X-3,73.5,zl],[X-3,78.6,zl],[X-6.9,78.6,zl],[X-6.9,76.6,zl]],.42,'#2c2621',{...bronze,bend:1.8,seg:8});
 const lx=X-6.9;S.add(form.lathe([[0,77.3],[.7,77,.2],[3.6,74.6,.15],[3.6,74.2,.1],[0,74.2]],{seg:4,steps:1,from:PI/4}),'#2c2621',bronze,lx,0,zl);S.box(lx-2.3,lx+2.3,64.6,65.3,zl-2.3,zl+2.3,'#2c2621',bronze);for(const a of [-1,1])for(const b of [-1,1])S.box(lx+a*2.2-.18,lx+a*2.2+.18,65,74.3,zl+b*2.2-.18,zl+b*2.2+.18,'#2c2621',bronze);
 S.box(lx-1.95,lx+1.95,65.3,74.2,zl-1.95,zl+1.95,'#ffc682',{is:'glow',glow:1.5,bev:.05,shade:(x,y)=>.45+.75*Math.exp(-Math.pow((y-69.4)/2.4,2))});S.rod(lx,69.4,zl,2.05,3.4,'y','#ffe2b4',{is:'glow',glow:3.6,seg:12})}
/** The flexible raintight whip from the disconnect to the unit. It leaves the box, lies along the ground out of the way, and comes up over the pipes. */
function whip(S,a,b,uz){
 const g='#4e565a',nut={is:'metal',rough:.4},[x,y,z]=b,p=[[a[0],a[1]-1,a[2]],[a[0]-.1,a[1]-9,a[2]+.1],[a[0]-.6,17,a[2]+.6],[a[0]-3.4,5.4,a[2]+4],[a[0]-9.5,1.9,a[2]+12],[mix(a[0],x,.62),2.2,mix(a[2],z,.55)],[x+9.4,7.6,z-7.2],[x+5.6,13,z-1.9],[x+2.2,y,z]];
 S.pipe(p,.52,g,{is:'plastic',rough:.6,soft:true,steps:64,seg:9});S.rod(a[0],a[1]-.1,a[2],.86,1.1,'y','#9aa2a5',{...nut,seg:8});S.rod(a[0],a[1]-1.1,a[2],.72,1,'y','#6f777b',{is:'plastic',seg:14});
 S.rod(x+.45,y,z,.9,.9,'x','#9aa2a5',{...nut,seg:8});S.rod(x+1.5,y,z,.72,1.4,'x','#6f777b',{is:'plastic',seg:14});S.box(a[0]-.9,a[0]+1.8,29.6,30.5,a[2]-1.5,a[2]+1.5,'#a9b0b2',{is:'metal',bev:.1})}
/** Everything with print on it, cut from one picture: the meter's face and the disconnect's label. */
function signs(L,X,zd,zm){
 const pic=once('signs',()=>{const [c,g]=canvas(512,256),f=(px,w=600)=>g.font=`${w} ${px}px Inter,Arial,sans-serif`;g.fillStyle='#cfd4d4';g.fillRect(0,0,512,256);
  g.fillStyle='#d9dcda';g.fillRect(0,0,256,256);g.fillStyle='#9aa39b';g.fillRect(58,56,140,52);g.strokeStyle='#5c655f';g.lineWidth=3;g.strokeRect(58,56,140,52);g.fillStyle='#1c241f';g.font='700 38px "Courier New",monospace';g.textAlign='center';g.fillText('60847',122,95);f(11,700);g.fillText('kWh',180,98);
  f(15,800);g.fillText('WATTHOUR METER',128,136);f(12,600);g.fillText('CL 200   240 V   3 W   60 Hz',128,156);g.fillText('FM 2S   Kh 7.2',128,174);g.fillStyle='#111';for(let i=0;i<44;i++)if((i*7919)%5>1)g.fillRect(84+i*2,186,1.4,22);
  g.fillStyle='#e8eaea';g.fillRect(262,0,250,256);g.fillStyle='#b5231b';g.fillRect(262,0,250,64);g.fillStyle='#fff';f(38,900);g.fillText('A/C',387,46);g.fillStyle='#15191b';f(30,900);g.fillText('DISCONNECT',387,102);f(19,700);g.fillText('60 A   240 V AC',387,136);f(17,600);g.fillText('Lift cover. Pull straight out.',387,170);g.fillText('Test before you touch.',387,194);return tex(c)});
 const P=[],U=[],N=[],I=[],q=(x,y0,y1,z0,z1,u0,u1,v0,v1)=>{const k=P.length/3;P.push(x,y0,z0,x,y0,z1,x,y1,z1,x,y1,z0);U.push(u0,v0,u1,v0,u1,v1,u0,v1);for(let i=0;i<4;i++)N.push(-1,0,0);I.push(k,k+1,k+2,k,k+2,k+3)};
 q(X-8.14,57.4,62.6,zm-2.6,zm+2.6,0,.5,0,1);q(X-3.58,43.6,48.4,zd-2.3,zd+2.3,.515,1,.13,1);
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));g.setIndex(I);
 const m=dress(new T.MeshStandardMaterial({map:pic,roughness:.6}),L,null,'sign');m.userData.plain=plainMat(L,'varying vec3 vC;varying vec2 u;void main(){vec4 w=modelMatrix*vec4(position,1.);u=uv;vC=plainLight(w.xyz,vec3(-1.,0.,0.));gl_Position=projectionMatrix*viewMatrix*w;}',`varying vec3 vC;varying vec2 u;uniform sampler2D map;void main(){gl_FragColor=vec4(texture2D(map,u).rgb*vC,1.);${OUT}}`,{uniforms:{map:{value:pic}}});return new T.Mesh(g,m)}

/* ---------- inside ---------- */
/** A sealed concrete floor. Slow clouds, saw cuts, and a shade at each corner of the grid for what stands on it. */
function slab(L,o={}){
 const lines=o.lines||[0,0,8,8],m=dress(new T.MeshStandardMaterial({color:o.color||'#6f7274',roughness:.5,metalness:0,vertexColors:true,envMapIntensity:.55}),L,s=>{s.uniforms.rigA={value:Rig.noise()[0]};s.fragmentShader='uniform sampler2D rigA;float rigC;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
  {float a=texture2D(rigA,vW.xz*.052+.2).b,b=texture2D(rigA,vW.xz*.23+.3).b,c=texture2D(rigA,vW.zx*1.3).b,d=texture2D(rigA,vW.xz*6.).b;rigC=a*.45+b*.33+c*.22;vec2 j=abs(fract((vW.xz-vec2(${lines[0].toFixed(2)},${lines[1].toFixed(2)}))/vec2(${lines[2].toFixed(2)},${lines[3].toFixed(2)})+.5)-.5)*vec2(${lines[2].toFixed(2)},${lines[3].toFixed(2)}),w=fwidth(vW.xz);
  float cut=1.-min(smoothstep(.006,.008+w.x*1.4,j.x),smoothstep(.006,.008+w.y*1.4,j.y));diffuseColor.rgb*=(.66+rigC*.68)*(.94+d*.12)*(1.-cut*.55);}`).replace('#include <roughnessmap_fragment>','float roughnessFactor=clamp(.3+rigC*.5,.05,1.);')},'slab'+lines);
 m.userData.plain=plainMat(L,'attribute vec3 color;varying vec3 vC,vQ;void main(){vec4 w=modelMatrix*vec4(position,1.);vC=color*plainLight(w.xyz,vec3(0.,1.,0.));vQ=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',`varying vec3 vC,vQ;uniform sampler2D rigA;uniform vec3 tint;\n${AIR}void main(){float c=texture2D(rigA,vQ.xz*.052+.2).b*.6+texture2D(rigA,vQ.xz*.23+.3).b*.4;gl_FragColor=vec4(rigAir(tint*vC*(.66+c*.68),vQ),1.);${OUT}}`,{uniforms:{rigA:{value:Rig.noise()[0]},tint:{value:new T.Color(o.color||'#6f7274')}}});return m}
/** The room behind the wall: open framing, a sealed floor with a drain, a light, and the switch that shuts the air handler off. */
function room(piece,mat,L,{X,cut,at,lamp,back,front}){
 const x0=X+5.3,ix=at?at[0]:x0+43,iz=at?at[1]:0,x1=Math.max(x0+112,ix+68),zb=back+3.5,D=[ix+13,iz+13.6],d=(x,z,cx,cz,hx,hz)=>Math.hypot(Math.max(0,Math.abs(x-cx)-hx),Math.max(0,Math.abs(z-cz)-hz)),S=pile(17),r=S.r;
 const floor=new T.Mesh(sheet(x0-.5,x1,zb-3.6,front,54,50,.06,(x,z)=>(at?1-.7*Math.exp(-d(x,z,ix,iz,10.5,11)/3.2):1)*(1-.55*Math.exp(-(z-zb)/5))*(1-.45*Math.exp(-(x-x0)/4)*(z<cut?1:0))*(1-.45*Math.exp(-(x1-x)/5))*(at?1-.3*Math.exp(-Math.hypot(x-D[0],z-D[1])/5):1)),slab(L,{lines:[(ix-24)/12,(iz+30)/12,8,8]}));floor.receiveShadow=true;
 const posts=studs(S,x0,x1,zb,96);
 // The far wall is boarded and painted.
 S.quad([x1,0,front-20],[x1,0,zb],[x1,96,zb],[x1,96,front-20],'#8d9290',{is:'paper',k:[.45,.4,.7,.8]});S.box(x1-.6,x1+.1,.1,4.6,zb,front-20,'#b9b8b0',{is:'trim',bev:.12});
 // Where the outer wall was cut away, its foot stays: concrete, plate and board, so you can read what was there.
 S.box(X+.9,X+6.6,-3,.55,cut+.1,front,'#9a9c98',{is:'concrete',bev:.12});
 if(at){
  // Drain
  S.rod(D[0],.12,D[1],3.1,.3,'y','#9da3a5',{is:'metal',rough:.38,seg:26,bevel:.1});for(const [q,n] of [[1.05,6],[2.15,12]])for(let i=0;i<n;i++){const f=i/n*PI*2+q;S.rod(D[0]+Math.cos(f)*q,.25,D[1]+Math.sin(f)*q,.26,.1,'y','#0b0d0e',{is:'plastic',seg:7,bevel:0})}
  // Service switch on a stud beside the unit, its cable, and the flexible metal conduit to the cabinet
  const sx=posts.reduce((a,b)=>Math.abs(b-(ix+20))<Math.abs(a-(ix+20))?b:a)+2.1,cable={is:'plastic',seg:6,steps:3};S.box(sx-1.2,sx+1.2,45.5,49.7,zb-2.6,zb+.1,'#5b7fa6',{is:'plastic',bev:.15});S.box(sx-1.5,sx+1.5,45.1,50.1,zb,zb+.35,'#b8382c',{is:'plastic',bev:.12});S.box(sx-.22,sx+.22,47.1,48.1,zb+.3,zb+.75,'#e8e4d8',{is:'plastic',bev:.05});
  S.pipe([[sx-.7,49.6,zb-1.6],[sx-.7,60,zb-1.7],[sx-1.25,64,zb-1.7],[sx-1.25,92.8,zb-1.7]],.2,'#d8c23c',cable);for(const y of [56,72,88])S.box(sx-1.7,sx-.7,y,y+.25,zb-2,zb-1.4,'#c4c8ca',{is:'metal',bev:.03});
  S.pipe([[sx,45.4,zb-1.2],[sx,40,zb-.8],[sx-1,33.5,zb+4],[ix+15.5,34.5,iz-6],[ix+12.4,38.5,iz-3.5],[ix+10.6,38.6,iz-3.5]],.42,'#a7aeb2',{is:'metal',rough:.42,soft:true,steps:44,seg:8});S.rod(ix+11,38.6,iz-3.5,.7,.9,'x','#c4c9cc',{is:'metal',seg:8});
  // Caged light on the wall
  const wx=posts.reduce((a,b)=>Math.abs(b-(ix+36))<Math.abs(a-(ix+36))?b:a),wy=71,dark={is:'metal',rough:.5};S.rod(wx,wy,zb+.5,2.3,1,'z','#8c9496',{...dark,seg:20});S.add(form.lathe([[0,6.4],[1.1,6.1,.7],[1.75,4.4,1],[1.75,1.2],[0,1.2]],{seg:16}),'#ffd9a2',{is:'glow',glow:3.3},wx,wy,zb,[PI/2,0,0]);for(let i=0;i<4;i++){const f=i*PI/2+PI/4,a=Math.cos(f),b=Math.sin(f);S.pipe([[wx+a*2.1,wy+b*2.1,zb+1],[wx+a*2.1,wy+b*2.1,zb+5.4],[wx,wy,zb+7.2]],.1,'#767e81',{...dark,seg:5,bend:1.6})}S.add(new T.TorusGeometry(2.1,.1,5,20),'#767e81',dark,wx,wy,zb+3.6);S.pipe([[wx,wy+2.2,zb+.5],[wx,92.8,zb+.5]],.42,'#a7aeb2',{is:'metal',seg:8});lamp(3,wx,wy,zb+9,'#ffc88c',2.4,.34);
  // Spare filters in their sleeves, leaning on the studs
  for(const [x,z,t,c] of [[ix+45,zb+2.5,.1,'#a98a62'],[ix+46.4,zb+4.6,.15,'#b3946c'],[ix+44.6,zb+6.9,.2,'#a78558']])S.add(form.box(20,20,1.05,.08,1),c,{is:'paper',shade:(x,y)=>.5+.5*Math.min(1,(y+1)/9)},x,10.1,z,[-t,0,(r()-.5)*.02])}
 piece('room',[x0,x1,0,96,zb-4,zb],S.mesh(mat),floor)}

/** What metal sees when it looks around: this place, and two big soft lights just out of the picture. */
/* It is taken a hair off the middle of the machine: a corner of the ground exactly in line with the camera can come out as not a number, and that would turn every lit thing black. */
function surround(renderer,look,P,at){
 const s=new T.Scene(),pm=new T.PMREMGenerator(renderer),g=P.group,home=g.parent,dome=P.rig.dome,sky=dome.parent,L=P.L,v=at,was=[],dim=L.uDim.value,move=k=>{L.uHub.value.x-=k*v[0];L.uHub.value.z-=k*v[2];for(const q of L.uLp.value){q.x-=k*v[0];q.y-=k*v[1];q.z-=k*v[2]}const a=L.uWin.value,b=L.uWy.value;a.x-=k*v[0];a.y-=k*v[2];a.z-=k*v[2];b.x-=k*v[1];b.y-=k*v[1];b.w-=k*v[1]};
 // The camera that takes this picture always stands at zero, so the place moves to it, lamps and all.
 L.uDim.value=0;move(1);g.position.set(-v[0],-v[1],-v[2]);s.add(dome,g);g.traverse(m=>{const p=m.material?.userData.plain;if(p){was.push([m,m.material]);m.material=p}else if(m.isMesh){was.push([m,m.material]);m.visible=false}});
 const soft=[];for(const [c,i,x,y,z,w,h] of look.boxes||[]){const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.ShaderMaterial({side:T.DoubleSide,uniforms:{c:{value:new T.Color(c).multiplyScalar(i)}},vertexShader:'varying vec2 q;void main(){q=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform vec3 c;varying vec2 q;void main(){vec2 e=smoothstep(1.,.62,abs(q));gl_FragColor=vec4(c*e.x*e.y,1.);}',transparent:true,blending:T.AdditiveBlending,depthWrite:false,depthTest:false}));m.position.set(x,y,z);m.lookAt(0,0,0);m.renderOrder=5;s.add(m);soft.push(m)}
 const t=pm.fromScene(s,.012,.05,90).texture;pm.dispose();for(const m of soft){m.geometry.dispose();m.material.dispose()}
 for(const [m,q] of was){m.material=q;m.visible=true}move(-1);L.uDim.value=dim;g.position.set(0,0,0);home?.add(g);sky.add(dome);return t}

/* ---------- the yard ---------- */
/* What the light does: a cool evening all around, one soft bright light on the machine as if you had set up a work lamp, and warm light from the house. */
LOOKS.dusk={sky:'#1c3a60',haze:'#8aa3b4',sun:['#ff8f52',-.72,-.7,1],env:.74,exposure:1.08,key:['#fff0de',2.75,-.62,1.2,.75],rim:['#ffb066',1.25,1,.42,-.62],hemi:['#86b2e0','#2c2d2a',.62],floor:null,mirror:0,far:30,panels:LOOKS.studio.panels,boxes:[['#f4f8ff',7,0,8,1.5,8,5],['#ffe6c6',5.5,-8.5,3,3,2.6,9],['#dfefff',2,2,3.5,9,9,2.4],['#ffffff',3,-3,5,-8.5,7,1.2]]};
PLACES.yard=(rig,o)=>{
 const [ux,uz]=o.unit,X=o.wall,cut=o.cut,zA=o.slice,zB=zA-117,L=lampSet(),mat=()=>pileMat(L),F=n=>n/12,warm=new T.Color('#ffb469'),P={L,pieces:[],look:{...LOOKS.dusk,skyline:skyline(),around:(r,k)=>surround(r,k,P,[ux/12+.0137,1.6,uz/12+.0171])}},root=new T.Group();root.scale.setScalar(1/12);
 /** One piece: a mesh or two, and the box it fills, so it can step out of the way. */
 const piece=(name,box,...m)=>{const g=new T.Group();g.name=name;for(const x of m)if(x)g.add(x);root.add(g);P.pieces.push({name,g,box,k:0,want:0});return g};
 const bed={x0:ux-36,x1:X+.9,z0:uz-53,z1:uz+66},pad=19,dBox=(x,z,cx,cz,hx,hz)=>Math.hypot(Math.max(0,Math.abs(x-cx)-hx),Math.max(0,Math.abs(z-cz)-hz));
 /* the light */
 L.uHub.value.set(F(o.inside?(ux+o.inside[0])/2:ux+8),o.inside?F(o.inside[0]-ux)/2-1:0,F(uz));L.uPool.value.set(4.6,13.5,.16);L.uDeep.value.set(13,52);L.uHaze.value.set('#2a4156');
 const lamp=(i,x,y,z,color,k,fade)=>{L.uLp.value[i].set(F(x),F(y),F(z),fade);const c=new T.Color(color).multiplyScalar(k);L.uLc.value[i].set(c.r,c.g,c.b)};
 const winA=zA-57,winB=zA-94,zl=zA-45,path=[[bed.x0-5,uz-60],[bed.x0-5,uz+58]];
 lamp(0,X-7,71,zl,'#ffb062',2.1,.42);path.forEach(([x,z],i)=>lamp(1+i,x,12.5,z,'#ffb76e',1.15,.8));
 L.uWin.value.set(F(X+.5),F(winB),F(winA),1);L.uWy.value.set(F(24),F(82),4.2,6.4);{const c=warm.clone().multiplyScalar(5.2);L.uWc.value.set(c.r,c.g,c.b)}

 /* ---------- the ground ---------- */
 {// Lawn out to where the haze takes it, denser near the machine so the shade under things is smooth.
  const g=new T.CircleGeometry(1,64,0,PI*2).rotateX(-PI/2),far=sheet(-760,760,-760,760,16,16,-.45,()=>.62);
  const lawn=new T.Mesh(hole(sheet(ux-190,bed.x1+4,uz-150,uz+150,46,46,-.35,(x,z)=>.95*(.5+.5*Math.min(1,dBox(x,z,ux,uz,0,0)/60))*(1-.5*Math.exp(-Math.max(0,z-(uz-141))/9))),bed.x0,bed.x1,bed.z0,bed.z1),ground(L,turf()));lawn.receiveShadow=true;
  const out=new T.Mesh(far,lawn.material);out.position.set(ux,-.35,uz);out.receiveShadow=false;
  const G=gravel(),rock=new T.Mesh(sheet(bed.x0,bed.x1,bed.z0,bed.z1,46,52,.12,(x,z)=>(1-.72*Math.exp(-dBox(x,z,ux,uz,pad,pad)/2.6))*(1-.62*Math.exp(-(bed.x1-x)/4.5)*(z<cut+2?1:0))*(1-.4*Math.exp(-Math.min(x-bed.x0,z-bed.z0,bed.z1-z)/2.4))),ground(L,G.map,{slope:G.slope,patch:'mix(.7,1.26,big)',rough:.9}));rock.receiveShadow=true;g.dispose();
  piece('ground',null,out,lawn,rock)}
 {// Loose stones that stand up from the bed where you look closest, and grass
  const r=rng(77),geo=new T.SphereGeometry(1,7,4),q=geo.attributes.position,k=new Map();for(let i=0;i<q.count;i++){const id=[q.getX(i),q.getY(i),q.getZ(i)].map(v=>v.toFixed(2)).join();if(!k.has(id))k.set(id,.78+r()*.42);const f=k.get(id);q.setXYZ(i,q.getX(i)*f,q.getY(i)*f,q.getZ(i)*f)}geo.computeVertexNormals();
  {const c=new Float32Array(q.count*3).fill(1),a=new Float32Array(q.count*4),b=new Float32Array(q.count*4);for(let i=0;i<q.count;i++){a.set([.88,0,0,.25],i*4);b.set([5,5,5,.3],i*4)}geo.setAttribute('color',new T.BufferAttribute(c,3));geo.setAttribute('aM',new T.BufferAttribute(a,4));geo.setAttribute('aG',new T.BufferAttribute(b,4))}
  const n=o.lean?160:430,m=new T.InstancedMesh(geo,pileMat(L),n),d=new T.Object3D(),tone=['#8e8a83','#a59e92','#757679','#b5ac9d','#6a6866','#938373','#aaa79f','#7d838a'];let i=0;while(i<n){const near=r()<.62,x=near?mix(ux+18,X-1,r()):mix(bed.x0+2,bed.x1-2,r()),z=near?mix(uz-24,uz+46,Math.pow(r(),.8)):mix(bed.z0+2,bed.z1-2,r());if(dBox(x,z,ux,uz,pad+.3,pad+.3)<.2)continue;const s=.24+Math.pow(r(),2.2)*.46;d.position.set(x,.1+s*.22,z);d.rotation.set(r()*3,r()*6,r()*3);d.scale.set(s*(1+r()*.6),s*(.62+r()*.4),s*(.85+r()*.5));d.updateMatrix();m.setMatrixAt(i,d.matrix);const f=.75+r()*.45,e=1-.5*Math.exp(-dBox(x,z,ux,uz,pad,pad)/2);m.setColorAt(i,col.set(tone[r()*8|0]).multiplyScalar(f*e));i++}
  m.receiveShadow=true;m.frustumCulled=false;m.userData.full=n;m.userData.extra=true;
  const list=[],zones=[[ux-172,bed.x0-3.5,uz-138,uz+78,.62],[bed.x0-4,X-2,uz-138,bed.z0-3.5,.2],[ux-150,X-4,bed.z1+3.5,bed.z1+46,.18]],N=o.lean?900:2700;for(const [x0,x1,z0,z1,p] of zones)for(let j=0;j<N*p;j++){const x=mix(x0,x1,r()),z=mix(z0,z1,r()),h=1.5+r()*1.4,e=clamp(Math.min(x-ux+176,z-(uz-142))/14,.45,1);list.push({x,y:-.5,z,w:4+r()*2.2,h,turn:r()*6.28,lean:(r()-.5)*.5,n:[(r()-.5)*.3,1,(r()-.5)*.3],k:(.8+r()*.42)*e,c:[.9+r()*.3,.95+r()*.16,.85+r()*.2]})}for(let i=list.length;i-->1;){const j=r()*(i+1)|0;[list[i],list[j]]=[list[j],list[i]]}
  // Taller tufts where a mower cannot reach: along the timbers and the fence
  for(let j=0;j<(o.lean?60:190);j++){const side=r(),x=side<.45?bed.x0-3.6-r()*1.6:side<.8?mix(bed.x0,X-6,r()):ux-174+r()*6,z=side<.45?mix(bed.z0,bed.z1,r()):side<.8?bed.z0-3.4-r()*1.6:mix(uz-130,uz+70,r());list.push({x,y:-.5,z,w:5+r()*2,h:3.4+r()*2.6,turn:r()*6.28,lean:(r()-.5)*.6,n:[(r()-.5)*.4,1,(r()-.5)*.4],k:.7+r()*.3,c:[1,1,.86]})}
  const turfs=cards(L,blades(),list,{root:.52,sway:.3});turfs.userData.extra=true;piece('loose',null,m,turfs)}
 {// Timbers around the bed, and two low lamps
  const S=pile(11),t={is:'woodX',vary:.1,bev:.45},t2={is:'woodZ',vary:.1,bev:.45},c='#6d5b45';for(let z=bed.z0-3.5;z<bed.z1;z+=48)S.box(bed.x0-3.5,bed.x0,-2,1.5+S.r()*.25,z+.1,Math.min(bed.z1+3.5,z+47.9),c,t2);for(let x=bed.x0;x<X;x+=48){S.box(x+.1,Math.min(x+47.9,X+1),-2,1.5+S.r()*.25,bed.z0-3.5,bed.z0,c,t);S.box(x+.1,Math.min(x+47.9,X+.8),-2,1.5+S.r()*.25,bed.z1,bed.z1+3.5,c,t)}
  for(const [x,z] of path){const dark={is:'metal',rough:.5,metal:.55};S.rod(x,5.5,z,.38,13,'y','#23211d',dark);S.rod(x,12.2,z,1.15,1.9,'y','#ffc07a',{is:'glow',glow:4.2,seg:14});S.add(form.lathe([[0,15.4],[.5,15.3,.2],[3.3,13.7,.2],[3.2,13.35,.1],[1.2,13.5],[0,13.6]],{seg:22,steps:2}),'#2b2822',dark,x,0,z);S.rod(x,11.1,z,1.35,.3,'y','#2b2822',dark)}
  piece('edging',null,S.mesh(mat))}

 /* ---------- the house wall ---------- */
 {const S=pile(5),blue='#5a6d77',white='#dedbd0',foot=(x,y)=>.42+.58*clamp((y+1)/9,0,1);
  S.box(X+.9,X+6.6,-5,11,zB,zA,'#8b8d8a',{is:'concrete',bev:.2,shade:foot});S.quad([X+.9,-1,zB],[X+.9,-1,zA],[X+.9,4,zA],[X+.9,4,zB],'#7d7c76',{is:'concrete',k:[.3,.3,.9,.9]});S.box(X-.25,X+1.2,10.9,11.25,zB,zA,'#b9bdbd',{is:'metal',bev:.05});
  // Siding stops at the window trim
  const wl=winB-4.2,wh=winA+4.2;siding(S,X,zA,wh,11.3,107,blue);siding(S,X,wl,zB+4.6,11.3,107,blue);siding(S,X,wh,wl,11.3,18.3,blue);siding(S,X,wh,wl,87.2,107,blue);
  // Sheathing, framing and drywall show where the wall is sliced
  const around=(x0,x1,y0,y1,z1,c,f)=>{S.box(x0,x1,y0,y1,winA+1,z1,c,f);S.box(x0,x1,y0,y1,zB,winB-1,c,f);S.box(x0,x1,y0,22.4,winB-1,winA+1,c,f);S.box(x0,x1,83.4,y1,winB-1,winA+1,c,f)};around(X+.62,X+1.12,11,107,zA-.02,'#b28a58',{is:'wood',bev:0});S.box(X+1.15,X+4.65,11,107,zA-1.5,zA-.01,'#c89f6b',{is:'wood',bev:.05});around(X+4.7,X+5.2,.2,96,zA,'#c9c7c0',{is:'paper',bev:.03,shade:(x,y,z)=>.55+.45*clamp(y/20,0,1)});S.box(X+1.15,X+4.65,11,12.5,zB,zA,'#8d8f68',{is:'woodZ'});
  // Corner boards, frieze, eave and gutter
  const T1={is:'trim',bev:.14};S.box(X-.35,X+.7,11.1,107,zB-.4,zB+4.6,white,T1);S.box(X-.35,X+5.2,11.1,107,zB-1.1,zB-.05,white,T1);S.box(X-.25,X+.7,100.5,107,zB,zA,white,T1);
  // Window: casing, sill, frame, two sashes
  for(const z of [winA,winB-4.2])S.box(X-.45,X+.8,22,86.4,z,z+4.2,white,T1);S.box(X-.6,X+.8,82.2,87.2,winB-5,winA+5,white,T1);S.box(X-1.7,X+1.4,21.4,23.4,winB-5.4,winA+5.4,white,T1);S.box(X-.5,X+.6,18.3,21.4,winB-4.2,winA+4.2,white,T1);
  const sash=(y0,y1,x)=>{for(const z of [winA-2.1,winB])S.box(x,x+1.1,y0,y1,z,z+2.1,white,T1);for(const y of [y0,y1-2.1])S.box(x,x+1.1,y,y+2.1,winB,winA,white,T1);S.box(x+.35,x+.75,y0,y1,(winA+winB)/2-.4,(winA+winB)/2+.4,white,T1)};sash(23.4,54,X+1.6);sash(52.4,82.2,X+.5);
  // The room behind it: warm walls, a picture, a lamp on a table, and sheer curtains that catch its light
  const Z=(winA+winB)/2,R0=winB-26,R1=winA+22,G={is:'glow',glow:2.1},wallc='#eab070',xx=X+62,lampZ=Z-9;S.quad([xx,0,R0],[xx,0,R1],[xx,100,R1],[xx,100,R0],wallc,{...G,k:[.4,.35,.8,1]});S.quad([X+5.4,0,R0],[xx,0,R0],[xx,100,R0],[X+5.4,100,R0],wallc,{...G,k:[.5,.6,1.1,.9]});S.quad([xx,0,R1],[X+5.4,0,R1],[X+5.4,100,R1],[xx,100,R1],wallc,{...G,k:[.35,.2,.45,.6]});S.quad([X+5.4,96,R0],[xx,96,R0],[xx,96,R1],[X+5.4,96,R1],'#fbdcae',{...G,k:[.8,1,.8,.6]});S.quad([X+5.4,14,R1],[xx,14,R1],[xx,14,R0],[X+5.4,14,R0],'#7a512f',{...G,k:[.6,.5,.7,.6]});
  S.box(xx-1.4,xx-.6,52,76,Z-14,Z+4,'#5a3a22',{is:'glow',glow:.8});S.box(xx-1.6,xx-1.3,54,74,Z-12,Z+2,'#c9c3a8',{is:'glow',glow:1.3});S.add(form.lathe([[3.4,12],[6.6,0],[6.3,0],[3.2,12]],{seg:18}),'#fff0cf',{is:'glow',glow:5},X+26,46,lampZ);S.rod(X+26,38,lampZ,1.4,14,'y','#8a5a34',{is:'glow',glow:.7});S.box(X+17,X+37,30,31.5,lampZ-13,lampZ+13,'#7a4c2a',{is:'glow',glow:1.1});
  for(const [z0,d] of [[winB-2,1],[winA+2,-1]])for(let i=0;i<8;i++){const a=z0+d*i*1.45,b=a+d*1.45,p=[X+5.6+(i%2)*1.5,X+5.6+((i+1)%2)*1.5],lo=Math.min(a,b),hi=Math.max(a,b),pl=d>0?p[0]:p[1],ph=d>0?p[1]:p[0],e=(i%2)^(d>0?0:1);S.quad([pl,20,lo],[ph,20,hi],[ph,88,hi],[pl,88,lo],'#ffe3b6',{is:'glow',glow:2.5,k:e?[.38,.62,.95,.6]:[.62,.38,.6,.95]})}
  // Gutter and downspout, with a splash block to carry the water away
  const g=form.plate([[0,0],[2.6,0,.4],[4.9,2.2,.6],[4.9,3.6,.2],[5.3,3.7],[5.3,4.6,.1],[4.6,4.6],[4.6,4],[.1,4],[0,4.4]],zA-zB+10,{bevel:0,steps:3});S.add(g,white,{is:'trim',rough:.42},X-.3,103.6,(zA+zB)/2-5,[0,PI,0]);S.box(X-1.2,X+.8,102,108.4,zB-10,zA,white,T1);
  const dz=zB+7,ds={is:'trim',rough:.42,bev:.4};S.box(X-2.9,X-.4,9,96,dz-1.6,dz+1.6,white,ds);S.at([X-1.6,97,dz],0,()=>{S.add(form.box(2.5,9,3.2,.35,1),white,ds,-1.4,4,0,[0,0,.42])});S.add(form.box(2.5,10,3.2,.35,1),white,ds,X-5,5.6,dz,[0,0,-1.02]);for(const y of [30,72])S.box(X-3.1,X-.2,y,y+1.3,dz-1.8,dz+1.8,white,ds);S.add(form.plate([[-13,-3.6,.6],[13,-5,.6],[13,5,.6],[-13,3.6,.6]],2,{bevel:.3}),'#8f918d',{is:'concrete'},X-19,.7,dz,[-PI/2,0,PI]);
  fixtures(S,X,{zd:zA-9,zm:zA-28,zl});
  const wall=S.mesh(mat);
  // Glass: the window and the dome of the meter
  const gl=form.merge([[new T.PlaneGeometry(winA-winB-4,58),new T.Matrix4().makeRotationY(-PI/2).setPosition(X+1.5,52.8,Z)],[form.lathe([[0,3.1],[1.8,3,.9],[3.1,2,1],[3.25,0]],{seg:26}),new T.Matrix4().makeRotationZ(PI/2).setPosition(X-5.6,60,zA-28)]]),glass=new T.Mesh(gl,new T.MeshStandardMaterial({color:'#dfeef8',transparent:true,opacity:.13,roughness:.06,metalness:.2,depthWrite:false,envMapIntensity:1.5}));
  piece('wall',[X-3,X+5.4,0,108,zB,zA-1],wall,glass,signs(L,X,zA-9,zA-28));{const W=pile(6);whip(W,[X-1.7,40.6,zA-9],o.entry,uz);piece('whip',null,W.mesh(mat))}
  // What the corner of the house hides
  const E=pile(2);E.box(X+5.3,X+190,-3,.05,zB-2,zA-24,'#3a2c20',{is:'woodX',bev:0});E.box(X+5.3,X+190,0,107,zB-1,zB,'#1c242b',{is:'paper',bev:0});piece('house',[X+7,X+190,0,108,zB-2,zB+2],E.mesh(mat))}

 /* ---------- the fence and what grows along it ---------- */
 {const zf=uz-168,xl=ux-178,r=rng(41),S=pile(8);fence(S,[xl,zf],[X+44,zf]);const list=[];for(const [x,R,H,n,t] of [[ux-150,17,30,74,[.78,.95,.8]],[ux-112,14,22,56,[1.05,1.05,.7]],[ux-74,19,34,84,[.72,.92,.82]],[ux-33,14,21,56,[1.1,1.02,.66]],[ux+6,18,31,78,[.8,.98,.78]]]){const z=zf+20+r()*6;bush(r,list,x,z,R,H,o.lean?n:n*2.2|0,t);heart(S,x,z,R,H)}
  S.box(xl+2,X+20,-1,.6,zf+2,zf+40,'#5a4535',{is:'soil',bev:.5,shade:(x,y,z)=>.55+.45*clamp((z-zf)/30,0,1)});piece('fenceBack',[xl,X+44,0,75,zf-6,zf+34],S.mesh(mat),cards(L,leaves(),list,{root:.8,sway:.5,keep:true}));
  const S2=pile(9),l2=[];fence(S2,[xl,uz+150],[xl,zf]);for(const [z,R,H,n,t] of [[uz-96,15,25,60,[.8,1,.8]],[uz-40,18,33,78,[.74,.93,.84]],[uz+22,14,20,54,[1.08,1.04,.68]],[uz+74,17,29,70,[.8,.96,.8]]]){const x=xl+19+r()*5;bush(r,l2,x,z,R,H,o.lean?n:n*2.2|0,t);heart(S2,x,z,R,H)}S2.box(xl+2,xl+36,-1,.6,zf+20,uz+130,'#5a4535',{is:'soil',bev:.5,shade:x=>.55+.45*clamp((x-xl)/30,0,1)});piece('fenceLeft',[xl-6,xl+33,0,75,zf,uz+150],S2.mesh(mat),cards(L,leaves(),l2,{root:.8,sway:.5,keep:true}))}
 room(piece,mat,L,{X,cut,at:o.inside,lamp,back:zA-24,front:bed.z1+3.5});
 P.group=root;return P};

/* ---------- what the other places start from ---------- */
const F=n=>n/12;
/** hub: [x,z,half its length] of what you came to see, in inches. pool: how far its light reaches and where that ends, in feet, and what is left out there. deep: where the haze starts and ends. night: how dark it gets while something is glass. */
function begin(look,o){
 const L=lampSet(),root=new T.Group(),P={L,pieces:[],group:root,when:{},night:o.night??.7};root.scale.setScalar(1/12);P.look={...look,around:(r,k)=>globe(r,k,P)};
 L.uHub.value.set(F(o.hub[0]),F(o.hub[2]),F(o.hub[1]));L.uPool.value.set(...o.pool);L.uDeep.value.set(...o.deep);L.uHaze.value.set(o.haze);
 const piece=(name,box,...m)=>{const g=new T.Group();g.name=name;for(const x of m)if(x)g.add(x);root.add(g);P.pieces.push({name,g,box,k:0,want:0});return g};
 const lamp=(i,x,y,z,color,k,fade)=>{L.uLp.value[i].set(F(x),F(y),F(z),fade);const c=new T.Color(color).multiplyScalar(k);L.uLc.value[i].set(c.r,c.g,c.b)};
 return{P,L,piece,lamp,mat:()=>pileMat(L)}}
/** What shiny things reflect here: the sky, a ground, and a few big soft lights. */
function globe(renderer,look,P){
 const s=new T.Scene(),pm=new T.PMREMGenerator(renderer),dome=P.rig.dome,home=dome.parent,u=dome.material.uniforms.dim,was=u.value,own=[];u.value=0;s.add(dome);
 const put=(m,x,y,z,k)=>{m.position.set(x,y,z);m.renderOrder=k;s.add(m);own.push(m);return m};put(new T.Mesh(new T.CircleGeometry(40,40).rotateX(-PI/2),new T.MeshBasicMaterial({color:look.under||'#20262c'})),0,-1.8,0,1);
 for(const [c,i,x,y,z,w,h] of look.boxes||[])put(new T.Mesh(new T.PlaneGeometry(w,h),new T.ShaderMaterial({side:T.DoubleSide,uniforms:{c:{value:new T.Color(c).multiplyScalar(i)}},vertexShader:'varying vec2 q;void main(){q=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform vec3 c;varying vec2 q;void main(){vec2 e=smoothstep(1.,.62,abs(q));gl_FragColor=vec4(c*e.x*e.y,1.);}',transparent:true,blending:T.AdditiveBlending,depthWrite:false,depthTest:false})),x,y,z,5).lookAt(0,0,0);
 const t=pm.fromScene(s,.012,.05,90).texture;pm.dispose();for(const m of own){m.geometry.dispose();m.material.dispose()}u.value=was;home?.add(dome);return t}
/** The picture for a machine with no graphics chip: one tone, lit at the corners. */
const flatly=(L,m,tone)=>{m.userData.plain=plainMat(L,`attribute vec3 color;varying vec3 vC;void main(){vec4 w=modelMatrix*vec4(position,1.);vec3 n=normalize(mat3(modelMatrix)*normal);vC=rigAir(color*${tone}*plainLight(w.xyz,n),w.xyz);gl_Position=projectionMatrix*viewMatrix*w;}`,`varying vec3 vC;void main(){gl_FragColor=vec4(vC,1.);${OUT}}`);return m};
/** Bare ground worked out in the shader. It is dull all over, so it gets the plain matte light and a fixed share of sky (`sky`): on a wide view that halves its cost. `body` sets gC (color), gR (how dull) and gN (slope along x and z) from p, the place in feet. */
const F2=x=>x.toFixed(3);
const land=(L,key,body,tone,sky=[.82,1.03,1.4])=>flatly(L,dress(new T.MeshLambertMaterial({vertexColors:true}),L,s=>{s.uniforms.rigA={value:Rig.noise()[0]};
 s.fragmentShader='uniform sampler2D rigA;vec3 gC;float gR;vec2 gN;\n'+s.fragmentShader.replace('#include <map_fragment>',`{vec2 p=vW.xz;gC=vec3(.1);gR=.95;gN=vec2(0.);${body}}diffuseColor.rgb=gC;`)
  .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>\nreflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(${sky.map(F2).join()});`).replace('vec3 rigN=vNw;','vec3 rigN=normalize(vec3(-gN.x,1.,-gN.y));normal=normalize(mat3(viewMatrix)*rigN);')},'land'+key),tone);
/** Block laid in half bond and painted over, its color taken from each corner. long and tall are one block, in feet. From far away it settles into one tone, so it never shimmers. */
const masonry=(L,o={})=>flatly(L,dress(new T.MeshStandardMaterial({vertexColors:true,roughness:o.rough||.78,metalness:0,envMapIntensity:.5}),L,s=>{s.uniforms.rigA={value:Rig.noise()[0]};
 s.fragmentShader='uniform sampler2D rigA;vec2 bT;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
  {vec2 p=vec2(abs(vNw.x)>.6?vW.z:vW.x,abs(vNw.y)>.6?vW.z:vW.y),b=p/vec2(${(o.long||1.3333).toFixed(4)},${(o.tall||.6667).toFixed(4)});b.x+=mod(floor(b.y),2.)*${(o.bond??.5).toFixed(2)};vec2 i=floor(b),f=fract(b),w=fwidth(b),e=min(f,1.-f);float near=1.-smoothstep(.12,.5,max(w.x,w.y));
  float m=min(smoothstep(.008,.02+w.x,e.x),smoothstep(.016,.04+w.y,e.y)),h=fract(sin(dot(i,vec2(12.98,78.23)))*43758.5),big=texture2D(rigA,p*.06).b,fine=texture2D(rigA,p*1.7).b;bT=(step(.5,f)*2.-1.)*(1.-smoothstep(vec2(.012,.024),vec2(.03,.06),e))*near;
  diffuseColor.rgb*=mix(1.,1.+(h-.5)*${(o.vary??.12).toFixed(2)},near)*(.86+.28*big)*(.92+.16*fine)*mix(1.,mix(${(o.joint??.62).toFixed(2)},1.,m),near);}`)
  .replace('vec3 rigN=vNw;','vec3 rigN=normalize(vNw+(abs(vNw.x)>.6?vec3(0.,bT.y,bT.x):abs(vNw.y)>.6?vec3(bT.x,0.,bT.y):vec3(bT.x,bT.y,0.))*.12);normal=normalize(mat3(viewMatrix)*rigN);')},'block'+[o.long,o.tall,o.bond,o.vary,o.joint]),'1.');
/** A piece of wall from a to b, [x,z] each, facing left as you walk. It is cut into a grid so lamps show on it in the plain picture too. shade(along 0 to 1, height) darkens it. */
function panel(S,a,b,y0,y1,color,o={}){
 const nx=o.nx||Math.max(1,Math.round(Math.hypot(b[0]-a[0],b[1]-a[1])/48)),ny=o.ny||Math.max(1,Math.round((y1-y0)/36)),c=S.tint(color),k=o.shade||(()=>1),P=(i,j)=>[mix(a[0],b[0],i/nx),mix(y0,y1,j/ny),mix(a[1],b[1],i/nx)],K=(i,j)=>k(i/nx,mix(y0,y1,j/ny));
 for(let j=0;j<ny;j++)for(let i=0;i<nx;i++)S.quad(P(i,j),P(i+1,j),P(i+1,j+1),P(i,j+1),c,{is:o.is||'paint',k:[K(i,j),K(i+1,j),K(i+1,j+1),K(i,j+1)]})}
/** Darker toward the floor, the ceiling and the two corners, the way a real room is. */
const cozy=(h,k=.45)=>(u,y)=>(1-k*.6*Math.exp(-y/9))*(1-k*smooth(h*.45,h,y))*(1-k*.7*(Math.exp(-u*9)+Math.exp(-(1-u)*9))),smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};

/* ---------- a desert yard in the afternoon, 105 degrees ---------- */
/** Table mountains and far hills in the same colors as the picture behind the cooler house's window. Half the way around, mirrored for the rest.
    Each range is drawn in thin upright strips: rough on top, lit from the left where the sun stands, a cliff above and a slope of rubble below. */
const mesas=()=>once('mesas',()=>{
 const W=4096,H=512,r=rng(61),[c,g]=canvas(W,H),Y=deg=>H-(deg+6)/40.1*H,D=W/180,N=W/2;
 // Rough lines made by halving, the same every time: rough 0 is smooth, 1 is broken.
 const wild=(rough,first=64)=>{const a=new Float32Array(N+1);for(let i=0;i<=N;i+=first)a[i]=r()-.5;for(let d=first/2,k=rough;d>=1;d/=2,k*=rough)for(let i=d;i<N;i+=2*d)a[i]=(a[i-d]+a[i+d])/2+(r()-.5)*k;return a};
 const rgb=(q,k)=>`rgb(${q.map(v=>Math.round(clamp(v*k,0,255))).join()})`;
 /** high(i): how many degrees it stands up in strip i, and how many of them are bare rock: 0 for a round hill. */
 const range=(rock,rubble,base,high,side,fold)=>{const cut=wild(.86,32),line=wild(.6,128);for(let i=0;i<N;i++){
  const [h,bare]=high(i),sun=clamp((high(Math.min(N-1,i+4))[0]-high(Math.max(0,i-4))[0])*side,-.22,.14),x=i*2,top=Y(base+h),foot=Y(base+h-bare+line[i]*.1*bare);
  g.fillStyle=rgb(rubble,.99+sun*.8+fold[i]);g.fillRect(x,top,2,H);
  if(bare>.1){g.fillStyle=rgb(rock,.97+sun+cut[i]*.28);g.fillRect(x,top,2,foot-top);for(const [at,k] of [[.12,.88],[.3,1.07],[.46,.9],[.7,1.05]]){g.fillStyle=rgb(rock,k+cut[i]*.2);g.fillRect(x,top+(foot-top)*at+line[i]*2.4,2,1+(foot-top)*.05)}}}},soft=(a,k,n=5)=>a.map((v,i)=>{let q=0;for(let j=-n;j<=n;j++)q+=a[clamp(i+j,0,N)];return q/(2*n+1)*k});
 // The air is thick with heat near the ground: pale there, and each range paler than the one before it.
 {const s=g.createLinearGradient(0,Y(6.5),0,Y(.5));s.addColorStop(0,'rgba(222,214,196,0)');s.addColorStop(1,'rgba(220,206,180,.85)');g.fillStyle=s;g.fillRect(0,Y(6.5),W,H)}
 for(let i=0;i<9;i++){const x=r()*W,y=Y(13+r()*13);for(let j=0;j<14;j++){g.fillStyle=`rgba(255,250,240,${.02+r()*.03})`;g.beginPath();g.ellipse(x+(r()-.5)*430,y+(r()-.5)*9,120+r()*180,2+r()*5,0,0,7);g.fill()}}
 // The far range: long ridges with peaks of different height.
 {const a=wild(.52,256),b=wild(.6,64);range([143,144,156],[146,146,160],.5,i=>[Math.max(.5,1.9+a[i]*2.6+b[i]*.75),0],1.5,soft(wild(.6,32),.07,9))}
 // Table mountains: middle, half width at the foot and height in degrees. The top is nearly flat, the cliff nearly straight, the slope below it lies at 30 degrees or so.
 {const rim=wild(.62,32),bay=wild(.8,32),list=[[9,6.5,2.3],[21,3,1.5],[38,8.5,2.9],[49,2.2,1.8],[63,5,2.1],[80,9.5,2.6],[93,2.6,2.2],[107,7,3],[121,3.4,1.6],[136,8,2.5],[149,2.4,2],[164,8.5,2.8],[176,3,1.7]];
  range([169,131,114],[172,142,122],.35,i=>{const d=i*2/D;let h=.32+rim[i]*.16,bare=0;for(const [m,w,t] of list){const e=w-Math.abs(d-m)+bay[i]*.8,up=clamp((e-t*.9)*3.4,0,1)*t*.44,all=Math.min(Math.max(e,0)*.62,t*.56)+up+rim[i]*.16;if(e>0&&all>h){h=all;bare=up}}return[h,bare]},1.2,soft(wild(.7,16),.1,3))}
 // Low brown hills in front of them
 {const a=wild(.5,128),b=wild(.62,32);range([163,122,94],[166,127,98],.02,i=>[Math.max(.12,.5+a[i]*.8+b[i]*.2),0],1,soft(wild(.6,32),.1,6))}
 {const h=g.createLinearGradient(0,Y(2.3),0,Y(-.2));h.addColorStop(0,'rgba(196,170,138,0)');h.addColorStop(.55,'rgba(194,166,132,.42)');h.addColorStop(1,'rgba(185,154,117,1)');g.fillStyle=h;g.fillRect(0,Y(2.3),W,Y(-.2)-Y(2.3)+1);g.fillStyle='#b99a75';g.fillRect(0,Y(-.2),W,H)}
 const t=tex(c);t.wrapS=T.MirroredRepeatWrapping;return t});
/** A saguaro: a ribbed trunk, and arms that leave it sideways and turn up. */
function saguaro(S,x,z,h,R,arms,turn=0){
 const rib=(len,rad)=>{const g=new T.CylinderGeometry(1,1,1,26,8),p=g.attributes.position;for(let i=0;i<p.count;i++){const a=Math.atan2(p.getZ(i),p.getX(i)),y=p.getY(i)+.5,q=Math.hypot(p.getX(i),p.getZ(i)),k=rad*(.86+.14*Math.cos(a*13))*(y>.93?Math.sqrt(Math.max(0,1-Math.pow((y-.93)/.07,2)*.86)):.9+.1*Math.sin(y*2.6));p.setXYZ(i,Math.cos(a)*q*k,y*len,Math.sin(a)*q*k)}g.computeVertexNormals();return g},f={rough:.8,mottle:.3,grain:[3,.6,3],bump:.2,shade:(a,y)=>.62+.38*clamp(y/40,0,1)},c='#66774f';
 S.at([x,0,z],turn,()=>{S.add(rib(h,R),c,f,0,-2,0);for(const [side,y,out,up] of arms){S.pipe([[side*R*.5,y,0],[side*(R+out),y+2,0],[side*(R+out),y+out*.9,0]],R*.58,c,{...f,bend:out*.6,seg:12,steps:5});S.add(rib(up,R*.62),c,f,side*(R+out),y+out*.6,0)}})}
LOOKS.desert={sky:'#3f7ab5',haze:'#a9c1cf',env:.8,exposure:.98,key:['#fff0d2',3.3,-.62,1.35,.75],rim:['#ffe2ba',.7,.9,.5,-.8],hemi:['#bcd6ea','#a98a66',.75],floor:null,mirror:0,far:64,under:'#b08d68',panels:LOOKS.day.panels,
 boxes:[['#fff6e6',7,-5,8.5,4,5,4],['#eaf4ff',2.2,0,9,0,14,14]]};
PLACES.desert=(rig,o)=>{
 const {P,L,piece,lamp,mat}=begin({...LOOKS.desert,skyline:mesas()},{hub:[30,-10,60],pool:[9,42,.6],deep:[50,330],haze:'#b99a75',night:.62}),G=-1.1,r=rng(19),back=-250;
 const sand=land(L,'sand',`vec2 q=mat2(.79,.61,-.61,.79)*p;float n0=texture2D(rigA,p*.013).b,n1=texture2D(rigA,q*.09+.3).b,n3=texture2D(rigA,q*2.3).b;vec4 t=texture2D(rigA,q*.31);float n2=t.b*.75+n3*.25;
  float d=length(p-vec2(2.,0.)),near=1.-smoothstep(20.,70.,d);gC=mix(vec3(.33,.215,.125),vec3(.5,.355,.225),n0*.5+n1*.5);gC*=(.84+.32*n2)*mix(1.,.86+.28*n3,near);gC=mix(gC,vec3(.3,.25,.2),smoothstep(.72,.86,n2*.6+n3*.4)*near*.5);gN=(t.rg-.5)*.34*near;`,'vec3(.42,.29,.18)');
 const spots=[],under=(x,z)=>{let k=(1-.4*Math.exp(-Math.abs(z-back+4)/9)*(x>-300&&x<560?1:0));for(const [a,b,R] of spots)k*=1-.42*Math.exp(-Math.pow(Math.hypot(x-a-R*.4,z-b+R*.4)/R,2));return k};
 // Creosote and bursage: gray-green, knee to chest high, each with bare ground around it. None stands where you stand to work.
 const brush=[],S=pile(31),far=o.lean?46:90;for(let i=0;i<far;i++){const a=r()*6.283,d=mix(330,2500,Math.pow(r(),1.4)),x=30+Math.cos(a)*d,z=Math.sin(a)*d*(Math.sin(a)>0?1:.9);if(z>back-50&&z<560&&Math.abs(x-30)<560)continue;const R=16+r()*20,H=20+r()*28;spots.push([x,z,R]);bush(r,brush,x,z,R,H,d<900?24:11,r()<.6?[1.5,1.45,.95]:[1.75,1.65,1.4],G)}
 for(const [x,z,R,H] of [[-226,-196,20,34],[-170,-222,13,20],[214,-214,17,27],[330,-206,22,36]]){spots.push([x,z,R]);bush(r,brush,x,z,R,H,44,[1.5,1.42,.95],G)}
 const near=new T.Mesh(sheet(-900,1000,-900,800,58,54,G,under),sand),out=new T.Mesh(hole(sheet(-5600,5600,-5600,5600,28,28,G-1.2,()=>1),-900,1000,-900,800),sand);near.receiveShadow=true;piece('ground',null,out,near);piece('brush',null,cards(L,leaves(),brush,{root:.75,sway:.4,keep:true}));
 for(const [x,z,h,R,arms,t] of [[-420,-560,190,9,[[-1,84,15,62],[1,104,13,44]],.3],[300,-1700,156,8,[[1,66,14,54],[-1,84,12,34]],-.2],[760,-430,150,8,[],0],[-1050,-420,210,10,[[1,90,16,70]],.8],[-760,520,180,9,[[-1,80,15,56]],0],[1150,420,200,9,[[1,86,16,60]],.5]])saguaro(S,x,z,h,R,arms,t);
 // River rock along the foot of the yard wall
 for(let i=0;i<70;i++){const x=mix(-290,540,r()),q=2+r()*3.6;S.add(new T.IcosahedronGeometry(q,1).scale(1.25,.7,1),['#a89680','#8f8272','#b9a68c','#9a7f68'][i%4],{is:'soil',bump:.25,vary:.1},x,G+q*.25,back+13+r()*20,[r(),r()*6,0])}
 piece('far',null,S.mesh(mat));
 // A low wall of tan block with a flat cap, as most desert yards have
 const W=pile(4),C=pile(5),tan='#b79a78',wall=(x0,x1,z0,z1)=>{W.box(x0,x1,G-4,50,z0,z1,tan,{bev:0,shade:(x,y)=>.62+.38*smooth(0,26,y)})};wall(-306,560,back-6,back+2);wall(-306,-298,back,120);C.box(-309,563,50,52.6,back-8,back+4,'#c3aa8a',{is:'concrete',bev:.4});C.box(-311,-296,50,52.6,back,123,'#c3aa8a',{is:'concrete',bev:.4});
 piece('yardWall',[-311,563,0,53,back-8,back+4],W.mesh(()=>masonry(L,{joint:.7,vary:.2})),C.mesh(mat));
 /* The absorption machine does not stand in a yard. When you go to it, a plain equipment room is there in place of the desert. */
 const inRoom=v=>v.x>13.4;for(const k of ['ground','brush','far','yardWall'])P.when[k]=v=>!inRoom(v);
 {const x0=92,x1=452,z0=-86,h=236,B=pile(8),Q=pile(9),low='#63747d',high='#8f9694',sh=cozy(h,.5);for(const [a,b] of [[[x0,z0],[x1,z0]],[[x0,150],[x0,z0]],[[x1,z0],[x1,150]]]){panel(B,a,b,-4,48,low,{shade:sh});panel(B,a,b,48,h,high,{shade:sh})}
  Q.quad([x0,48,z0+.1],[x1,48,z0+.1],[x1,50.4,z0+.1],[x0,50.4,z0+.1],'#c29a45',{is:'paint',k:[.8,.8,.8,.8]});Q.at([0,-4,0],0,()=>roomBits(Q,{x0,x1,z:z0,h,door:x0+58,panel:x1-84}));
  const f=new T.Mesh(sheet(x0,x1,z0,150,30,20,-4,(x,z)=>(1-.5*Math.exp(-(z-z0)/9))*(1-.4*Math.exp(-(x-x0)/9))*(1-.4*Math.exp(-(x1-x)/9))*(1-.3*Math.exp(-Math.pow(Math.hypot((x-262)/70,z/44),4)))),slab(L,{color:'#74797a',lines:[F(200),F(60),10,10]}));f.receiveShadow=true;piece('room',null,B.mesh(()=>masonry(L,{joint:.8,vary:.06})),Q.mesh(mat),f);P.when.room=inRoom;P.tick=(v,rig)=>{const k=inRoom(v)?2.1:P.look.key[1];if(rig.key.intensity!==k)rig.key.intensity=k};lamp(0,200,150,40,'#fff0d8',1.2,.03);lamp(1,350,150,40,'#fff0d8',1.2,.03)}
 return P};
/** Small familiar things on the back wall of an equipment room, so you can tell how big the machine is: a door, conduit to a panel, an extinguisher. The wall faces +z at z. */
function roomBits(S,{x0,x1,z,h,door,panel:px,ext=door+34}){
 const coat={is:'coat',bev:.3},steel={is:'metal',rough:.45,bev:.12},pipe={is:'metal',rough:.45,seg:8,bend:3};
 if(door!=null){S.box(door-20.4,door+20.4,.2,84.4,z,z+2,'#4a565e',{...coat,rough:.5});S.box(door-18,door+18,.8,82,z+1.2,z+2.8,'#76868f',coat);S.box(door+10.6,door+13.6,38,41,z+2.8,z+4.8,'#c9cfd1',steel);S.box(door+5.6,door+13.6,39.2,40.2,z+4.4,z+5.4,'#c9cfd1',steel);S.box(door-17,door+17,1,10,z+2.8,z+3,'#a9b0b3',steel);
  S.rod(ext,44,z+4,3.2,16.5,'y','#a92a20',{is:'coat',seg:18,bevel:1.3});S.rod(ext,53.6,z+4,1,3,'y','#1d2023',{seg:9});S.box(ext-2,ext+2.4,54.6,56,z+2.6,z+7.6,'#1d2023',{is:'plastic',bev:.3});S.pipe([[ext,54.6,z+4],[ext+4.2,53,z+5],[ext+4.4,40,z+5]],.42,'#1d2023',{bend:2,seg:6})}
 if(px!=null){S.box(px-10,px+10,44,78,z,z+5,'#8f999d',coat);S.box(px-9,px+9,45,77,z+5,z+5.6,'#9ca6aa',coat);S.box(px+5.6,px+7,59,63,z+5.6,z+6.6,'#30373b',steel);for(let i=0;i<4;i++)S.pipe([[px-6+i*4,78,z+2.4],[px-6+i*4,h-30-i*4,z+2.4],[x0+4,h-30-i*4,z+2.4]],.62,'#a4adb1',pipe)}}

/* ---------- a shop at the end of the day ---------- */
/** How far the machine on this stage reaches, in inches. */
function reach(rig){const b=new T.Box3(),t=new T.Box3();rig.world.updateMatrixWorld(true);rig.world.traverse(m=>{if(!m.isMesh||!m.geometry||m.userData.shell||m.userData.loose)return;if(!m.geometry.boundingBox)m.geometry.computeBoundingBox();if(m.isInstancedMesh){m.computeBoundingBox();t.copy(m.boundingBox)}else t.copy(m.geometry.boundingBox);b.union(t.applyMatrix4(m.matrixWorld))});return{x0:b.min.x*12,x1:b.max.x*12,y0:b.min.y*12,y1:b.max.y*12,z0:b.min.z*12,z1:b.max.z*12}}
/** The tools on a wall, each one flat against it at x, y. They are plain on purpose: you know what they are, and you look at the bench. */
const HANG={
 wrench(S,x,y,l,c='#8d969a'){const w=l*.075;S.add(form.plate([[-w*.7,0,w*.6],[w*.7,0,w*.6],[w*.62,l*.8,w],[w*2.1,l*.9,w*.4],[w*1.5,l,w*.3],[w*.62,l*.9,w*.2],[-w*.62,l*.9,w*.2],[-w*1.5,l*1.01,w*.3],[-w*2.1,l*.89,w*.4],[-w*.62,l*.8,w]],.45,{bevel:.06,steps:2}),c,{is:'metal',rough:.4},x,y,0)},
 pipeWrench(S,x,y,l){S.box(x-.55,x+.55,y,y+l*.72,0,.9,'#7c2f27',{is:'coat',bev:.25});S.box(x-1.5,x+.6,y+l*.7,y+l*.8,0,1,'#6d2a23',{is:'coat',bev:.2});S.box(x-.4,x+.35,y+l*.78,y+l,.1,.8,'#7d868a',{is:'metal',bev:.1});S.box(x-2.4,x+.35,y+l*.93,y+l,.1,.8,'#7d868a',{is:'metal',bev:.15})},
 hammer(S,x,y,l){S.rod(x,y+l*.45,.5,.55,l*.9,'y','#8a6a45',{is:'wood',seg:9,r2:.42});S.box(x-2,x+1.4,y+l*.88,y+l,.05,1.05,'#6d767a',{is:'metal',bev:.25});S.pipe([[x+1.2,y+l*.95,.5],[x+2.8,y+l*.93,.5],[x+3.7,y+l*.84,.5]],.32,'#6d767a',{is:'metal',bend:1,seg:7})},
 driver(S,x,y,l,c){S.rod(x,y+l*.82,.6,.6,l*.36,'y',c,{is:'plastic',seg:9,bevel:.2});S.rod(x,y+l*.32,.6,.17,l*.64,'y','#a4adb1',{is:'metal',seg:7})},
 pliers(S,x,y,l,c){for(const d of [-1,1]){S.pipe([[x+d*1.3,y,.4],[x+d*1.35,y+l*.35,.4],[x+d*.3,y+l*.68,.4]],.36,c,{is:'plastic',bend:2.4,seg:7});S.box(x+(d>0?.05:-.75),x+(d>0?.75:-.05),y+l*.66,y+l,.1,.75,'#7d868a',{is:'metal',bev:.12})}},
 level(S,x,y,l){S.box(x,x+l,y,y+2.3,0,.9,'#a08a3a',{is:'coat',bev:.12});for(const t of [.12,.5,.88])S.box(x+l*t-1,x+l*t+1,y+.5,y+1.8,.8,1,'#3d4a36',{is:'plastic',bev:.05})},
 saw(S,x,y,l){S.pipe([[x,y,.5],[x,y+3.6,.5],[x+l,y+3.6,.5],[x+l,y,.5]],.28,'#3f4a50',{is:'metal',bend:.7,seg:7});S.box(x,x+l,y,y+.45,.45,.55,'#a7afb3',{is:'metal',bev:0});S.box(x-3.2,x-.2,y-1.4,y+3.6,.1,1,'#30383d',{is:'plastic',bev:.35})},
 hose(S,x,y,R,c,n=3){for(let i=0;i<n;i++)S.add(new T.TorusGeometry(R-i*.28,.34,6,26),c,{is:'plastic',rough:.55},x,y,.45+i*.62);S.rod(x,y+R-.6,.9,.3,1.8,'z','#8d969a',{is:'metal',seg:7})},
 bender(S,x,y){S.add(new T.TorusGeometry(2.6,.5,7,20,PI*1.15),'#8d969a',{is:'metal'},x,y+11,.7);for(const d of [0,1])S.pipe([[x-2.4+d*1.2,y+10.6,.7],[x-2.4+d*3.6,y,.7]],.36,d?'#7c2f27':'#8d969a',{is:'metal',seg:7})}};
/** A board of tools, w wide and h high, with its lower left corner at x, y on a wall that faces +z at z. */
function toolBoard(S,x,y,z,w,h){
 S.at([x,y,z],0,()=>{S.box(0,w,0,h,0,.6,'#3a464d',{is:'coat',rough:.62,bev:.12});for(let i=1;i<w/2-.5;i+=2)for(let j=1;j<h/2-.5;j+=2)S.quad([i*2-.14,j*2-.14,.62],[i*2+.14,j*2-.14,.62],[i*2+.14,j*2+.14,.62],[i*2-.14,j*2+.14,.62],'#141a1e',{is:'coat'});
  S.at([0,0,.7],0,()=>{const H=HANG,t=h-3;let u=5;for(const l of [15,13,11.4,10,8.8,7.8]){H.wrench(S,u,t-l*1.05,l);u+=3.5}u+=2;for(const l of [18,14]){H.pipeWrench(S,u,t-l,l);u+=5}if(u+14<w){H.hammer(S,u+1,t-13,13);u+=7.4;for(const [l,c] of [[10,'#7c2f27'],[9,'#36566e'],[8.4,'#7c2f27'],[7.6,'#36566e'],[7,'#8a7434']]){if(u>w-3)break;H.driver(S,u,t-l*1.05,l,c);u+=2.5}}
   if(w>58)H.hose(S,w-9.5,t-7,6.2,'#8a7434');H.level(S,4,h*.41,Math.min(24,w*.4));u=4+Math.min(24,w*.4)+8;H.saw(S,u,h*.4,11);u+=17;if(u+8<w)H.bender(S,u+4,h*.3);let q=5;for(const [l,c] of [[8.4,'#7c2f27'],[7.6,'#36566e'],[8,'#2c3438'],[7.2,'#7c2f27']]){H.pliers(S,q,3,l,c);q+=5.2}if(w>50){H.hose(S,q+7,9,5.2,'#36566e',2);H.hose(S,q+20,9,5.2,'#7c2f27',2)}})})}
/** A rolling steel tool chest against the wall. */
function chest(S,x,z,w=30,h=40,c='#445059'){S.box(x,x+w,5,h,z,z+18,c,{is:'coat',bev:.4});S.box(x-.4,x+w+.4,h,h+1.2,z-.2,z+18.4,'#2c3439',{is:'plastic',rough:.7,bev:.3});let y=6.4;for(const t of [9.6,7.4,5.4,4.4,3.4]){if(y+t>h-.6)break;S.box(x+1,x+w-1,y,y+t-.5,z+18,z+18.6,'#4d5a64',{is:'coat',bev:.18});S.box(x+3,x+w-3,y+t-1.7,y+t-1.1,z+18.5,z+19.3,'#98a1a5',{is:'metal',bev:.1});y+=t}for(const a of [3,w-3])for(const b of [3,15])S.rod(x+a,2.5,z+b,2.5,1.4,'x','#1b2023',{is:'plastic',seg:14})}
/** Open steel shelves with parts bins and cans on them. Nothing on them can burn, because people braze in here. */
function shelves(S,x,z,w=42,h=76,r=S.r){for(const a of [0,w-1.4])for(const b of [0,14.6])S.box(x+a,x+a+1.4,0,h,z+b,z+b+1.4,'#56626a',{is:'coat',bev:.1});
 for(let y=7,n=0;y<h;y+=17,n++){S.box(x,x+w,y,y+1.3,z,z+16,'#66727a',{is:'coat',bev:.12});if(y>h-12)break;let u=x+2.2;while(u<x+w-7){if(n%2===0){const v=7.6;S.box(u,u+v-.8,y+1.3,y+7,z+3,z+14.4,['#3c566a','#50606a','#6c3a33','#3c566a'][r()*4|0],{is:'plastic',bev:.3,shade:(a,b)=>.7+.3*clamp((b-y)/6,0,1)});S.box(u+1.4,u+v-2.2,y+3.4,y+5.2,z+14.4,z+14.6,'#b9bab2',{is:'plastic',bev:.03});u+=v}else{const R=2.4+r()*1.3,hh=6+r()*4;S.rod(u+R,y+1.3+hh/2,z+8,R,hh,'y',['#7f898d','#6d777c','#8a7a4c','#566a60'][r()*4|0],{is:'metal',rough:.5,seg:16,bevel:.2});u+=R*2+1.2+r()*2}}}}
LOOKS.shopEvening={sky:'#141c25',haze:'#2b343b',env:.68,exposure:1.06,key:['#fff0de',2.85,-.62,1.2,.75],rim:['#ffb87a',1.05,1,.42,-.5],hemi:['#a9c0d2','#2f2e2c',.5],shade:.62,floor:null,mirror:0,under:'#24292c',panels:LOOKS.studio.panels,
 boxes:[['#f4f8ff',7,0,8,1.5,8,5],['#ffe6c6',5.5,-8.5,3,3,2.6,9],['#ffc994',3,8.5,2.5,-3,2.6,7],['#dfefff',2,2,3.5,9,9,2.4],['#ffffff',3,-3,5,-8.5,7,1.2]]};
/** o.back: the wall behind the bench. o.floor: how far below the bench the floor is, for a thing that stands on a table top at zero; then a bench top comes with it. o.bare: a plain wall with no board of tools. */
PLACES.shop=(rig,o)=>{
 const B=reach(rig),fy=o.floor||0,cx=(B.x0+B.x1)/2,half=(B.x1-B.x0)/2,zb=o.back??B.z0-5,x0=B.x0-96,x1=B.x1+92,h=152+fy,zf=Math.max(230,B.z1+190),{P,L,piece,lamp,mat}=begin(LOOKS.shopEvening,{hub:[cx,(B.z0+B.z1)/2,half*.7],pool:[3.8,12,.42],deep:[14,60],haze:'#242c32',night:.6}),sh=cozy(h,.42);
 const up=f=>S=>S.at([0,fy,0],0,()=>f(S)),wall=(name,a,b,box)=>{const M=pile(6),low='#61727a',high='#8a908d';panel(M,a,b,fy,fy+52,low,{shade:(u,y)=>sh(u,y-fy)});panel(M,a,b,fy+52,fy+h,high,{shade:(u,y)=>sh(u,y-fy)});return M.mesh(()=>masonry(L,{joint:.82,vary:.05}))};
 /* the light: one tube over the bench, and the sun going down through the windows in the big door on the right */
 lamp(0,cx,fy+128,zb+34,'#ffeed6',1.15,.05);lamp(1,B.x1+50,fy+112,zb+30,'#ffd9ad',.75,.06);
 const d0=zb+8,d1=d0+108;L.uWin.value.set(F(x1-1),F(d0+8),F(d1-8),1);L.uWy.value.set(F(fy+44),F(fy+66),13,F(fy+74));{const c=new T.Color('#ff9a52').multiplyScalar(13);L.uWc.value.set(c.r,c.g,c.b)}
 {const flo=new T.Mesh(sheet(x0,x1,zb,zf,44,40,fy,(x,z)=>(1-.45*Math.exp(-(z-zb)/9))*(1-.35*Math.exp(-(x-x0)/9))*(1-.35*Math.exp(-(x1-x)/9))*(fy?1:1-.34*Math.exp(-Math.pow(Math.max(Math.abs(x-cx)/(half+6),Math.abs(z-(B.z0+B.z1)/2)/((B.z1-B.z0)/2+8)),6)))),slab(L,{color:'#686c6c',lines:[F(cx+40),F(zb+70),10,10]}));flo.receiveShadow=true;piece('floor',null,flo)}
 {// The back wall, and what stands and hangs on it on both sides of the bench
  const S=pile(23),bx=o.board??B.x1-6,bw=Math.min(72,x1-bx-10);S.at([0,fy,0],0,()=>{S.box(x0,x1,0,4,zb,zb+.6,'#39434a',{is:'plastic',bev:.1});if(!o.bare){toolBoard(S,bx,50,zb,bw,42);chest(S,bx+bw*.5-2,zb+1.5)}shelves(S,x0+14,zb+1,44,76);
   S.box(x0,x1,h-16,h-14.4,zb+2,zb+3.6,'#8d969a',{is:'metal',bev:.2});for(let x=x0+30;x<x1;x+=64)S.box(x,x+1.4,h-17,h-13.6,zb,zb+4,'#7f888c',{is:'metal',bev:.1});
   for(const x of [cx-half*.5-14,B.x1+34]){S.pipe([[x,h-15,zb+1.6],[x,47,zb+1.6]],.5,'#8d969a',{is:'metal',seg:8});S.box(x-1.6,x+1.6,42,47,zb,zb+2.2,'#8d969a',{is:'metal',bev:.2});S.box(x-1.1,x+1.1,42.5,46.5,zb+2.1,zb+2.5,'#cfd0c8',{is:'plastic',bev:.05})}});
  piece('back',[x0,x1,fy,fy+h,zb-5,zb],wall('back',[x0,zb],[x1,zb]),S.mesh(mat))}
 piece('left',[x0-6,x0,fy,fy+h,zb,zf],wall('left',[x0,zf],[x0,zb]));
 {// The big door: steel slats, a row of windows with the sunset in them, its rails and its chain
  const S=pile(9),X=x1;S.at([0,fy,0],0,()=>{S.box(X-1.4,X+.5,0,112,d0,d1,'#6b757a',{is:'coat',bev:.1});for(let y=3;y<110;y+=4){if(y>42&&y<68)continue;S.rod(X-1.6,y,(d0+d1)/2,.75,d1-d0,'z','#76818a',{is:'coat',seg:6,bevel:0})}for(let i=0;i<4;i++){const a=d0+8+i*23.4,b=a+20;S.quad([X-1.6,45,a],[X-1.6,45,b],[X-1.6,65,b],[X-1.6,65,a],'#ff9d5c',{is:'glow',glow:1.9,k:[1.1,1.1,.62,.62]})}
   for(const z of [d0-3,d1])S.box(X-4,X,0,118,z,z+3,'#59646a',{is:'metal',bev:.2});S.rod(X-10,122,(d0+d1)/2,8,d1-d0+8,'z','#5f6a70',{is:'coat',seg:20});S.box(X-3,X-2,0,3,d0,d1,'#20262a',{is:'plastic',bev:.2})});
  piece('right',[x1-2,x1+6,fy,fy+h,zb,zf],wall('right',[x1,zb],[x1,zf]),S.mesh(mat))}
 if(fy){// A steel welding table under a thing that stands on a table top. It can hold a ton
  const S=pile(14),q=o.top||[B.x0-14,B.x1+14,B.z0-5,B.z1+14],st={is:'coat',bev:.2};S.box(q[0],q[1],-1.1,-.06,q[2],q[3],'#5d676c',{is:'metal',rough:.62,metal:.45,mottle:.25,bev:.1});S.box(q[0]+3,q[1]-3,-6,-1.1,q[2]+2,q[3]-2,'#3f4a50',st);for(const x of [q[0]+4,(q[0]+q[1])/2-2,q[1]-8])for(const z of [q[2]+3,q[3]-7])S.box(x,x+4,fy,-6,z,z+4,'#3f4a50',st);S.box(q[0]+5,q[1]-5,fy+9,fy+10.2,q[2]+4,q[3]-4,'#59646a',st);piece('benchUnder',null,S.mesh(mat))}
 return P};

/* ---------- a basement ---------- */
LOOKS.basement={...LOOKS.shopEvening,sky:'#1d2529',haze:'#20282d',key:['#fff1de',2.6,-.5,1.2,.95],rim:['#ffc58e',.8,1,.42,-.5],hemi:['#b9c9d4','#2c2b29',.6],shade:.6};
/** Painted block behind and beside the machine, a small window up at the ground outside, a steel post, stairs, and the floor of the house overhead. o.back: the wall behind. o.window, o.stairs, o.post: where they are, in inches along x. */
PLACES.basement=(rig,o)=>{
 const B=reach(rig),cx=(B.x0+B.x1)/2,half=(B.x1-B.x0)/2,zb=o.back??B.z0-3,x0=o.left??B.x0-104,x1=o.right??B.x1+96,h=104,zf=Math.max(210,B.z1+170),{P,L,piece,lamp,mat}=begin({...LOOKS.basement,...(o.light||{})},{hub:[cx,(B.z0+B.z1)/2,half*.72],pool:[3.4,11,.28],deep:[14,56],haze:'#1f272c',night:.6}),sh=cozy(h,.5);
 const wall=(a,b)=>{const M=pile(6);panel(M,a,b,-.5,h,'#8b9391',{shade:(u,y)=>sh(u,y)*(.8+.2*smooth(2,30,y))});return M.mesh(()=>masonry(L,{joint:.78,vary:.08}))},wx=o.window??B.x1+30,px=o.post??B.x0-34,sx=o.stairs??x1-46;
 lamp(0,cx+half*.4,96,zb+46,'#ffdfb2',1.15,.06);lamp(1,wx,82,zb+16,'#ff9d5e',.95,.22);lamp(2,B.x0-60,92,zb+60,'#ffdfb2',.5,.08);
 {const flo=new T.Mesh(sheet(x0,x1,zb,zf,44,40,0,(x,z)=>(1-.5*Math.exp(-(z-zb)/7))*(1-.4*Math.exp(-(x-x0)/9))*(1-.4*Math.exp(-(x1-x)/9))*(1-.32*Math.exp(-Math.pow(Math.max(Math.abs(x-cx)/(half+6),Math.abs(z-(B.z0+B.z1)/2)/((B.z1-B.z0)/2+8)),6)))),slab(L,{color:'#64696a',lines:[F(cx-30),F(zb+80),12,12]}));flo.position.y=o.floor??-.12;flo.receiveShadow=true;piece('floor',null,flo)}
 {const S=pile(15),r=S.r;
  // The window: a steel frame in a hole in the block, with the end of the day outside
  S.box(wx-17.5,wx+17.5,74,92,zb-.2,zb+.9,'#5c666b',{is:'coat',bev:.2});S.quad([wx-15.5,76,zb+1],[wx+15.5,76,zb+1],[wx+15.5,90,zb+1],[wx-15.5,90,zb+1],'#ff9c62',{is:'glow',glow:1.25,k:[1.15,1.15,.5,.5]});S.box(wx-.6,wx+.6,75,91,zb+.9,zb+1.7,'#5c666b',{is:'coat',bev:.1});S.box(wx-19,wx+19,72,74,zb,zb+3.6,'#8d9290',{is:'concrete',bev:.2});for(let i=0;i<9;i++)S.quad([wx-15+i*3.3,76,zb+1.06],[wx-14.5+i*3.3,76,zb+1.06],[wx-14+i*3.3+r()*1.4,79+r()*3,zb+1.06],[wx-14.2+i*3.3+r()*1.4,79+r()*3,zb+1.06],'#2a2a22',{is:'coat'});
  // A cove of mortar at the foot of the wall, a sill plate on top of it
  S.box(x0,x1,-.2,2,zb,zb+1.1,'#737a79',{is:'concrete',bev:.5});S.box(x0,x1,h-7,h-5.4,zb-1,zb+5,'#8a7350',{is:'woodX',bev:.1});
  // Steel shelves, and a run of conduit to an outlet
  if(!o.bare)shelves(S,x0+16,zb+2,42,72);{const x=B.x0-16;S.pipe([[x,h-6,zb+1.4],[x,48,zb+1.4]],.5,'#8a9296',{is:'metal',seg:8});S.box(x-1.6,x+1.6,43,48,zb,zb+2.2,'#8d969a',{is:'metal',bev:.2});S.box(x-1.1,x+1.1,43.5,47.5,zb+2.1,zb+2.5,'#cfd0c8',{is:'plastic',bev:.05})}
  piece('back',[x0,x1,0,h,zb-5,zb],wall([x0,zb],[x1,zb]),S.mesh(mat))}
 piece('left',[x0-6,x0,0,h,zb,zf],wall([x0,zf],[x0,zb]));piece('right',[x1,x1+6,0,h,zb,zf],wall([x1,zb],[x1,zf]));
 {// Stairs up along the right wall, open under the treads, and a steel post that carries the beam
  const S=pile(16),w={is:'woodX',vary:.07,bev:.2};for(let i=0;i<11;i++){const y=8+i*8.6,z=zb+128-i*10.4;S.box(sx,sx+36,y-1.4,y,z-10.6,z,'#7d6646',w)}for(const x of [sx-1.6,sx+36])S.at([x,0,0],0,()=>{const a=zb+130,b=zb+14;S.quad([0,-1,a],[0,96,b],[0,106,b],[0,9,a],'#6d583c',{is:'wood'});S.quad([1.6,-1,b+116],[1.6,9,b+116],[1.6,106,b],[1.6,96,b],'#6d583c',{is:'wood'});S.quad([0,9,a],[0,106,b],[1.6,106,b],[1.6,9,a],'#7d6646',{is:'wood'})});
  if(o.stairs!==false)piece('stairs',[sx-4,sx+40,0,h,zb,zb+132],S.mesh(mat));
  const Q=pile(17);Q.rod(px,h/2-6,zb+26,1.75,h-12,'y','#59453f',{is:'coat',seg:16});Q.box(px-3.5,px+3.5,h-13,h-12.4,zb+20,zb+32,'#59453f',{is:'coat',bev:.1});Q.box(px-4,px+4,0,.5,zb+22,zb+30,'#59453f',{is:'coat',bev:.1});piece('post',[px-3,px+3,0,h-12,zb+22,zb+30],Q.mesh(mat))}
 {// The floor of the house overhead: joists, the boards on them, and the beam
  const S=pile(18),j={is:'woodZ',vary:.08,bev:0,shade:(x,y,z)=>.75};for(let x=x0+8;x<x1;x+=16)S.box(x,x+1.5,h-6,h+4,zb,zf-40,'#7f6846',j);S.quad([x0,h+4,zb],[x1,h+4,zb],[x1,h+4,zf-40],[x0,h+4,zf-40],'#6b563a',{is:'woodX',k:[.6,.6,.35,.35]});S.box(x0,x1,h-12,h-3,zb+22,zb+30,'#4a3b36',{is:'coat',bev:.2});piece('joists',[x0,x1,h-13,h+6,zb,zf],S.mesh(mat))}
 return P};

/* ---------- a restaurant kitchen after closing, for the walk-in ---------- */
LOOKS.kitchen={...LOOKS.shopEvening,sky:'#16283f',haze:'#4a5b69',env:.72,key:['#fff5e8',2.8,-.62,1.2,.75],rim:['#c6dcee',1,1,.42,-.6],hemi:['#bcd2e2','#33383c',.6],shade:.75,under:'#39434a',
 boxes:[['#f4f8ff',7,0,8,1.5,8,5],['#eef4fa',5.5,-8.5,3,3,2.6,9],['#dfefff',4,8.5,2.5,-3,2.6,7],['#dfefff',2.4,2,3.5,9,9,2.4],['#ffffff',3,-3,5,-8.5,7,1.2]]};
PLACES.kitchen=(rig,o)=>{
 const {P,L,piece,lamp,mat}=begin({...LOOKS.kitchen,skyline:skyline()},{hub:[-20,0,70],pool:[5,17,.26],deep:[24,90],haze:'#2a3947',night:.6}),x0=-342,x1=46,zb=-62,zf=290,h=186,all=cozy(h,.5),sh=(u,y)=>all(Math.min(u,.6),y);
 lamp(0,-226,78,zb+26,'#ffd6a0',1.8,.16);lamp(1,-40,112,-20,'#ffeed8',.75,.05);lamp(2,150,112,-150,'#ffd3a2',1.5,.07);lamp(3,-300,112,120,'#ffe6c4',.55,.05);
 // Quarry tile inside, a concrete walk and blacktop outside
 {const S=pile(3),W=(a,b,c,d)=>{const nx=10,nz=8;for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){const u0=mix(a,b,i/nx),u1=mix(a,b,(i+1)/nx),v0=mix(c,d,j/nz),v1=mix(c,d,(j+1)/nz),k=(x,z)=>(1-.45*Math.exp(-(z-zb)/12))*(1-.4*Math.exp(-(x-x0)/12));S.quad([u0,-.4,v1],[u1,-.4,v1],[u1,-.4,v0],[u0,-.4,v0],'#4f433e',{is:'concrete',k:[k(u0,v1),k(u1,v1),k(u1,v0),k(u0,v0)]})}};W(x0,x1-4,zb,zf);
  const tar=land(L,'lot',`float n0=texture2D(rigA,p*.05).b,n1=texture2D(rigA,p*.4).b,n3=texture2D(rigA,p*5.).b;gC=vec3(.06,.063,.068)*(.7+.6*n0)*(.8+.4*n1)*(.75+.5*n3);gR=.86;vec4 t=texture2D(rigA,p*2.3);gN=(t.rg-.5)*.5;`,'vec3(.07,.073,.08)',[.5,.56,.64]),lot=new T.Mesh(sheet(x1-4,900,-420,560,26,26,-1.2,(x,z)=>1-.5*Math.exp(-Math.max(0,x-x1)/8)),tar);lot.receiveShadow=true;
  const tile=S.mesh(()=>masonry(L,{long:.5,tall:.5,bond:0,joint:.6,vary:.16,rough:.55}));piece('floor',null,tile,lot)}
 {// Back wall: white tile to shoulder height, paint above, and the cooking line in front of it
  const M=pile(6),S=pile(27);panel(M,[x0,zb],[x1-6,zb],0,60,'#a7aba6',{shade:(u,y)=>sh(u,y)});panel(S,[x0,zb],[x1-6,zb],60,h,'#8c8a84',{shade:(u,y)=>sh(u,y)});S.box(x0,x1-6,59.6,61.2,zb,zb+.7,'#4d5a60',{is:'coat',bev:.1});S.box(x0,x1-6,0,5,zb,zb+.6,'#54362d',{is:'coat',bev:.1});
  const st={is:'metal',rough:.36,metal:.7,bev:.25},dk={is:'coat',bev:.2},c='#8f989c';
  // Range with a hood over it, one lamp left on
  S.box(-262,-190,6,35,zb+2,zb+32,'#767f83',st);S.box(-263,-189,35,36.4,zb+1,zb+33,'#2b3135',{is:'metal',rough:.6,bev:.2});for(const x of [-252,-228])S.box(x-10,x+10,10,28,zb+32,zb+33,'#3a4246',dk);for(let i=0;i<6;i++)S.rod(-256+i*12,32,zb+33.2,1.1,1.4,'z','#22282b',{is:'plastic',seg:12});for(let i=0;i<3;i++)S.rod(-250+i*24,36.8,zb+17,7,.7,'y','#1b1f22',{is:'metal',rough:.7,seg:18});
  S.rod(-250,41.4,zb+17,6.4,8.6,'y',c,{...st,seg:22});S.at([-226,0,zb+8],0,()=>{S.quad([-44,82,34],[44,82,34],[44,100,0],[-44,100,0],c,st);S.box(-44,44,77,82,-4,34,c,st);S.quad([-40,76.9,-2],[40,76.9,-2],[40,76.9,32],[-40,76.9,32],'#ffd9a4',{is:'glow',glow:1.4})});
  // A steel table with pans under it, and pots on a rail
  S.box(-178,-118,33.6,35,zb+2,zb+30,c,st);S.box(-175,-121,10,11,zb+4,zb+28,'#7b8488',st);for(const x of [-175,-122.5])for(const z of [zb+4,zb+26.5])S.rod(x,17,z,.8,34,'y',c,{is:'metal',seg:9});for(let i=0;i<3;i++)S.box(-172+i*17,-158+i*17,11,16+i%2*3,zb+6,zb+26,'#7d868a',st);S.rod(-148,66,zb+4,.4,56,'x',c,{is:'metal',seg:7});for(let i=0;i<4;i++){const R=5.4-i*.6;S.rod(-168+i*13,58-R,zb+2.4,R,1.8,'z',i%2?'#5f686c':c,{is:'metal',rough:.4,seg:18});S.box(-168.5+i*13,-167.5+i*13,57,65.6,zb+2,zb+2.6,c,{is:'metal',bev:.05})}
  // A hand sink by the door to the yard, and a mop hook
  S.box(-332,-312,30,37,zb,zb+16,c,st);S.pipe([[-322,37,zb+3],[-322,46,zb+3],[-322,46,zb+9],[-322,43,zb+9]],.45,c,{is:'metal',seg:8,bend:1.6});S.box(-328,-316,48,62,zb,zb+4,'#c3c4bd',{is:'plastic',bev:.4});
  piece('back',[x0,x1-6,0,h,zb-5,zb+2],M.mesh(()=>masonry(L,{long:.5,tall:.5,bond:0,joint:.72,vary:.07,rough:.4})),S.mesh(mat))}
 {const M=pile(7);panel(M,[x0,zf],[x0,zb],0,60,'#a7aba6',{shade:(u,y)=>sh(u,y)});panel(M,[x0,zf],[x0,zb],60,h,'#8c8a84',{shade:(u,y)=>sh(u,y)});piece('left',[x0-6,x0,0,h,zb,zf],M.mesh(()=>masonry(L,{long:.5,tall:.5,bond:0,joint:.72,vary:.07,rough:.4})))}
 {// Out back: the building's own block wall goes on behind the box, and across the lot a fence of block and a lamp
  const M=pile(8),S=pile(9);panel(M,[46.2,-48],[46.2,-190],-1,120,'#8f8b81',{shade:(u,y)=>.6+.4*smooth(0,30,y)});M.box(46,620,-2,74,-206,-198,'#77756e',{bev:0,shade:(x,y)=>.55+.45*smooth(0,34,y)});S.box(44,622,74,77,-208,-196,'#8b8983',{is:'concrete',bev:.4});
  S.rod(150,58,-192,1.6,118,'y','#30373c',{is:'metal',seg:10});S.pipe([[150,114,-192],[150,122,-192],[150,122,-168]],1.1,'#30373c',{is:'metal',bend:5,seg:8});S.box(144,156,117,121,-176,-156,'#30373c',{is:'metal',bev:1});S.quad([146,116.9,-174],[154,116.9,-174],[154,116.9,-158],[146,116.9,-158],'#ffd9a2',{is:'glow',glow:4});
  // Bollards keep delivery trucks off the machine
  for(const z of [44,-44])S.rod(126,20,z,2.8,42,'y','#6b6242',{is:'coat',seg:16,bevel:1.2});piece('yard',[46,622,0,78,-208,-196],M.mesh(()=>masonry(L,{joint:.68,vary:.16})),S.mesh(mat))}
 return P};

/* ---------- the one call ---------- */
/** Put the machine on this stage somewhere real. Give back a handle: quiet, hide, pieces, remove. */
Rig.place=(rig,name='yard',o={})=>{
 const make=PLACES[name];if(!rig||!make)return null;rig.setting?.userData.place?.remove();
 // Find the machine by its parts, in inches.
 const find=n=>{const b=rig.part(n)?rig.boxOf(n):null;return b&&!b.isEmpty()?{x0:b.min.x*12,x1:b.max.x*12,y1:b.max.y*12,z0:b.min.z*12,z1:b.max.z*12,x:(b.min.x+b.max.x)*6,z:(b.min.z+b.max.z)*6}:null},cab=find('cabinet'),wall=find('wall'),air=find('airCabinet'),unit=o.unit||(cab?[cab.x,cab.z]:[0,0]),half=cab?(cab.x1-cab.x0)/2:14.5;
 const X=o.wall??(wall?wall.x0:unit[0]+half+28),cut=o.cut??(wall?wall.z1:unit[1]+17),P=make(rig,{...o,unit,wall:X,cut,slice:o.slice??(wall?wall.z0:cut),inside:o.inside===false?null:Array.isArray(o.inside)?o.inside:air?[air.x,air.z]:null,entry:o.entry||[unit[0]+half,14.2,unit[1]+10.9],lean:o.lean??small()});
 P.rig=rig;P.group.userData.place=P;P.group.name='place';rig.light(P.look);rig.scenery(P.group);
 /* Step aside: five lines of sight from your eye to what you are looking at. A piece that any of them runs into fades away. */
 const eye=V(),aim=V(),right=V(),up=V(),d=V(),forced=new Set;const night=P.night??1,when=P.when||{};let dim=0,ask=0,glass=rig.clear?night:0,last='';
 const hits=(b,p,q)=>{let a=0,z=1;for(const [lo,hi,s,e] of [[b[0],b[1],p.x,q.x],[b[2],b[3],p.y,q.y],[b[4],b[5],p.z,q.z]]){const w=e-s;if(Math.abs(w)<1e-6){if(s<lo||s>hi)return false;continue}let m=(lo-s)/w,n=(hi-s)/w;if(m>n)[m,n]=[n,m];a=Math.max(a,m);z=Math.min(z,n);if(a>z)return false}return a<.97};
 const look=()=>{const v=rig.view();P.tick?.(v,rig);eye.copy(rig.cam.position).multiplyScalar(12);right.setFromMatrixColumn(rig.cam.matrixWorld,0);up.setFromMatrixColumn(rig.cam.matrixWorld,1);const s=v.dist*12*.15;
  for(const p of P.pieces){p.want=forced.has(p.name)||(when[p.name]&&!when[p.name](v))?1:0;if(p.want||!p.box)continue;for(const [a,b] of [[0,0],[1.5,0],[-1.5,0],[0,1],[0,-.8]]){aim.set(v.x*12,v.y*12,v.z*12).addScaledVector(right,a*s).addScaledVector(up,b*s);if(hits(p.box,eye,aim)){p.want=1;break}}}};
 const paint=p=>{p.g.visible=p.k<.995;p.g.traverse(m=>{const q=m.material;if(!q)return;const rich=q.userData.rich||q;if(rich.userData.gone)rich.userData.gone.value=p.k;const pl=rich.userData.plain;if(pl)pl.uniforms.uGone.value=p.k;if(rich.transparent&&!rich.userData.gone){rich.userData.full??=rich.opacity;rich.opacity=rich.userData.full*(1-p.k)}})};
 const extra=[];P.group.traverse(m=>m.isInstancedMesh&&extra.push(m));
 const off=[rig.on('frame',dt=>{look();let busy=false;for(const p of P.pieces)if(p.k!==p.want){const k=rig.calm?p.want:p.k+(p.want-p.k)*(1-Math.exp(-dt*7));p.k=Math.abs(k-p.want)<.012?p.want:k;paint(p);if(p.k!==p.want)busy=true}
   const w=Math.max(ask,glass);if(dim!==w){dim=rig.calm||Math.abs(dim-w)<.01?w:dim+(w-dim)*(1-Math.exp(-dt*5));P.L.uDim.value=dim;rig.dome.material.uniforms.dim.value=dim;if(dim!==w)busy=true}
   const lv=rig.level;if(lv!==last){last=lv;for(const m of extra)m.count=Math.round(m.userData.full*(lv>=2?1:m.userData.keep?(lv>=0?1:.75):lv>=0?.7:.42))}if(busy)rig.wake(80)}),rig.on('clear',n=>{glass=n?night:0;rig.wake(400)})];
 /** 0 is the whole place, 1 is almost dark. */
 P.quiet=(v=1)=>{ask=v;rig.wake(400)};
 P.hide=(n,on=true)=>{for(const k of [].concat(n))on?forced.add(k):forced.delete(k);rig.wake(400)};
 /** Meshes and triangles this place adds to every frame. */
 P.cost=()=>{let n=0,t=0;P.group.traverse(m=>{if(m.isMesh){n++;const g=m.geometry;t+=(g.index?g.index.count:g.attributes.position.count)/3*(m.isInstancedMesh?m.count:1)}});return{meshes:n,triangles:Math.round(t)}};
 P.remove=()=>{for(const f of off)f();rig.scenery(null);rig.dome.material.uniforms.dim.value=0;P.group.traverse(m=>{m.geometry?.dispose();m.material?.dispose?.()})};
 rig.wake(400);return P};
Object.assign(Rig,{places:PLACES,pile,_place:{AIR,dress,plainMat,plainLight:PLAINLIGHT,lampSet,pileMat,FINISH,OUT,DITHER}});
})();
