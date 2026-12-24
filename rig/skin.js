/* The rig, part 1: materials that look like the real thing.

   Rig.skin('copper')                      a shared material, made once
   Rig.skin('paint',{color:'#c9ccc6'})     the same recipe in another color
   Rig.skin('fins',{axis:'x',pitch:240})   a pattern that runs along the part's own x axis, 240 fins to the foot.
                                          Axis 'u' follows the shape instead: pitch is then per unit of its uv.x.

   Rig.skin('wood',{color:'#c9a06a'})      wood is cut from a solid block: rings, fine lines along the long side, rings on the ends.
                                          rig/form.js tells it which way each board runs, so there is nothing to set.

   Fine detail (spangle, brush marks, pores, dust) is worked out from the part's own position in feet, so there are no
   picture files to load, nothing stretches, and nothing swims when a part moves. */
(function(){
'use strict';
const T=THREE,Rig=window.Rig||(window.Rig={});

/* ---------- two small tiles of noise, made once in the page ---------- */
const N=256;
function rng(seed){let a=seed>>>0;return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
/** Smooth noise that tiles: a grid of p by p random heights. */
function layer(p,seed,py=p){
 const r=rng(seed),g=Float32Array.from({length:p*py},r),s=t=>t*t*(3-2*t);
 return(x,y)=>{const fx=x/N*p,fy=y/N*py,i=Math.floor(fx),j=Math.floor(fy),u=s(fx-i),v=s(fy-j),q=(a,b)=>g[((b%py)+py)%py*p+((a%p)+p)%p];
  return(q(i,j)*(1-u)+q(i+1,j)*u)*(1-v)+(q(i,j+1)*(1-u)+q(i+1,j+1)*u)*v}}
function field(list){const h=new Float32Array(N*N);let sum=0;for(const [,k] of list)sum+=k;
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){let v=0;for(const [f,k] of list)v+=f(x,y)*k;h[y*N+x]=v/sum}
 let lo=1,hi=0;for(const v of h){if(v<lo)lo=v;if(v>hi)hi=v}for(let i=0;i<h.length;i++)h[i]=(h[i]-lo)/(hi-lo);return h}
const byte=v=>Math.max(0,Math.min(255,Math.round(v*255)));
function tile(data){const t=new T.DataTexture(data,N,N,T.RGBAFormat);t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=8;t.needsUpdate=true;return t}
let tiles=null;
function noise(){
 if(tiles)return tiles;
 // Tile A. Red and green: slope of a fine grain. Blue: a slow cloud. Alpha: crystals, one shade to a cell.
 const fine=field([[layer(32,1),1],[layer(64,2),.7],[layer(128,3),.45]]),slow=field([[layer(4,4),1],[layer(9,5),.6],[layer(21,6),.35],[layer(47,7),.18]]);
 const r=rng(8),C=15,pt=[];for(let j=0;j<C;j++)for(let i=0;i<C;i++)pt.push([(i+.1+.8*r())*N/C,(j+.1+.8*r())*N/C,r()]);
 const a=new Uint8Array(N*N*4),at=(h,x,y)=>h[((y+N)%N)*N+(x+N)%N];
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){const o=(y*N+x)*4;
  a[o]=byte(.5+(at(fine,x+1,y)-at(fine,x-1,y))*1.6);a[o+1]=byte(.5+(at(fine,x,y+1)-at(fine,x,y-1))*1.6);a[o+2]=byte(at(slow,x,y));
  let best=1e9,id=0;const ci=Math.floor(x/N*C),cj=Math.floor(y/N*C);
  for(let j=-1;j<2;j++)for(let i=-1;i<2;i++){const q=pt[((cj+j+C)%C)*C+(ci+i+C)%C],dx=q[0]+(ci+i<0?-N:ci+i>=C?N:0)-x,dy=q[1]+(cj+j<0?-N:cj+j>=C?N:0)-y,d=dx*dx+dy*dy*1.5;if(d<best){best=d;id=q[2]}}
  a[o+3]=byte(id)}
 // Tile B. Red: long scratches. Green: their slope. Blue: pores. Alpha: scuffs.
 const line=field([[layer(5,11,128),1],[layer(9,12,256),.9],[layer(3,13,40),.5]]),pore=field([[layer(90,14),1],[layer(128,15),.8]]),scuff=field([[layer(12,16),1],[layer(30,17),.8],[layer(70,18),.6]]);
 const b=new Uint8Array(N*N*4);for(let y=0;y<N;y++)for(let x=0;x<N;x++){const o=(y*N+x)*4;b[o]=byte(at(line,x,y));b[o+1]=byte(.5+(at(line,x,y+1)-at(line,x,y-1))*.9);b[o+2]=byte(at(pore,x,y));b[o+3]=byte(Math.pow(at(scuff,x,y),3))}
 return tiles=[tile(a),tile(b)]}

/* ---------- the shared shader detail ---------- */
const U={rigT:{value:0}};   // one clock for everything that moves
const PF=`varying vec3 vP,vN3;varying vec2 vU3;uniform sampler2D rigA,rigB;uniform vec4 kG,kS,kF,kD;uniform mat3 normalMatrix;uniform float rigT;
float rigL;
/* One noise tile laid on from three sides. Most faces look one way, so a side that counts for almost nothing is not read. k: tiles per foot, o: a shift, w: how much each side counts.
   A read inside an if has to be told how fine to look: rigL is how much of a foot one dot of the picture covers. */
vec4 rigTri(sampler2D t,float k,float o,vec3 w){vec4 r=vec4(0.);vec3 p=vP*k+o;float l=rigL+log2(k);if(w.x>0.)r+=w.x*textureLod(t,p.zy,l);if(w.y>0.)r+=w.y*textureLod(t,p.xz,l);if(w.z>0.)r+=w.z*textureLod(t,p.xy,l);return r;}
vec3 rigOff;float rigRough,rigShade;`;
/* kG: grain size (tiles per foot), bump, roughness change, shade change
   kS: spangle, brush strength, brush axis 0 x 1 y 2 z, brush size
   kF: fins per foot (0 none), axis, depth, dark gap
   kD: dust on flat tops, scuffs, pores, pore size */
const LOOK=`{
 vec3 w=pow(abs(vN3),vec3(6.));w=max(w/max(w.x+w.y+w.z,1e-4)-.025,0.);w/=max(w.x+w.y+w.z,1e-4);{vec3 X=dFdx(vP),Y=dFdy(vP);float p=dot(X,X),q=dot(Y,Y);rigL=.5*log2(max(max(p,q)*.16,min(p,q))+1e-12)+8.;}
 vec4 ax=vec4(.5),ay=ax,az=ax;vec3 g=vP*kG.x;float l=rigL+log2(kG.x);if(w.x>0.)ax=textureLod(rigA,g.zy,l);if(w.y>0.)ay=textureLod(rigA,g.xz,l);if(w.z>0.)az=textureLod(rigA,g.xy,l);vec4 a=ax*w.x+ay*w.y+az*w.z;vec4 s=rigTri(rigA,kG.x*.13,.37,w);
 vec2 dx=(ax.rg-.5)*w.x,dy=(ay.rg-.5)*w.y,dz=(az.rg-.5)*w.z;
 rigOff=(vec3(0.,dx.y,dx.x)+vec3(dy.x,0.,dy.y)+vec3(dz.x,dz.y,0.))*kG.y;
 rigRough=(s.b-.5)*kG.z+(a.b-.5)*kG.z*.5;rigShade=1.+(s.b-.5)*kG.w+(a.b-.5)*kG.w*.4;
 if(kS.x>.4){float c=rigTri(rigA,1.35,0.,w).a;rigShade*=1.+(c-.5)*kS.x;rigRough+=(c-.5)*kS.x*.35;}
 else if(kS.x>0.){float c=rigTri(rigA,4.2,0.,w).a-.5;rigShade*=1.+c*kS.x;rigRough-=c*kS.x*.3;rigOff+=vec3(.8,-.6,.7)*c*kS.x*.03;}   // zinc: small crystals, each tipped its own way, so they catch the light in turn. The big chips above are for pressed wood
 if(kS.y>0.){vec3 q=kS.z<.5?vP:kS.z<1.5?vP.yzx:vP.zxy;vec3 n=kS.z<.5?vN3:kS.z<1.5?vN3.yzx:vN3.zxy;float side=step(abs(n.y),abs(n.z));float at=mix(q.z,q.y,side)*kS.w,thin=1.-smoothstep(-1.5,1.6,rigL+log2(kS.w));vec4 b=textureLod(rigB,vec2(q.x*kS.w*.12,at),max(0.,rigL+log2(kS.w)-1.));b.rg=mix(vec2(.5),b.rg,thin);   // the grain fades out before it gets finer than a dot of the picture
  rigRough+=(b.r-.5)*kS.y*.26;rigShade*=1.+(b.r-.5)*kS.y*.14;float g=(b.g-.5)*kS.y*.2;vec3 o=mix(vec3(0.,0.,g),vec3(0.,g,0.),side);rigOff+=kS.z<.5?o:kS.z<1.5?o.zxy:o.yzx;}
 if(kD.z>0.){float p=rigTri(rigB,kD.w,0.,w).b;rigShade*=mix(1.,smoothstep(.15,.62,p),kD.z);rigRough+=(.5-p)*kD.z*.2;}
 if(kD.y>0.){float p=rigTri(rigB,.9,.21,w).a;rigRough+=p*kD.y;rigShade*=1.+p*kD.y*.3;}
}`;
const FINS=`if(kF.x>0.){float u=(kF.y<.5?vP.x:kF.y<1.5?vP.y:kF.y<2.5?vP.z:vU3.x)*kF.x,fw=fwidth(u),w=max(fw*1.5,.16),z=kF.z+.11,a=u-w*.5,b=u+w*.5,h=.5-z*.5,k=1.-smoothstep(.3,.62,fw),lit=1.-((floor(b)-floor(a))*z+clamp(fract(b)-h,0.,z)-clamp(fract(a)-h,0.,z))/w;
 diffuseColor.rgb*=mix(1.-kF.w*.55,mix(1.-kF.w,1.08,lit),k);vec3 ax=kF.y<.5?vec3(1.,0.,0.):kF.y<1.5?vec3(0.,1.,0.):vec3(0.,0.,1.);rigOff+=ax*clamp((fract(u)-.5)*6.,-1.,1.)*(1.-lit)*.7*(1.-smoothstep(.06,.2,fw));}`;
/* Wood, as if each board was sawn from a tree. vB is the place inside the board in feet, with x along the board and the heart of the tree at zero.
   kW: how dark the rings are, rings per foot, how strong the fine lines are, how much darker the sawn ends are. */
const WOOD=`{
 vec3 p=vB,bn=normalize(cross(dFdx(p),dFdy(p)));float end=smoothstep(.55,.85,abs(bn.x));vec2 q=abs(bn.y)>abs(bn.z)?p.xz:p.xy;
 float bow=texture2D(rigA,vec2(p.x*.07,.3)).b-.5,wob=texture2D(rigA,vec2(p.x*.3,p.y*.7+p.z*.6)).b-.5,tone=texture2D(rigA,vec2(p.x*.05+.1,p.y*.31+p.z*.17)).b-.5;
 float u=(length(p.yz+vec2(bow*.16+p.x*.004,bow*.07))+wob*.022)*kW.y,fw=fwidth(u),f=fract(u),late=smoothstep(.2,.9,f)*(1.-smoothstep(.92,1.,f));late=mix(.38,late,1.-smoothstep(.25,.8,fw));
 float fib=texture2D(rigB,vec2(q.x*.13,q.y*2.1)).b*.6+texture2D(rigB,vec2(q.x*.3+.4,q.y*5.3)).b*.4-.5,pit=texture2D(rigB,p.yz*5.).b-.5;
 diffuseColor.rgb*=mix(vec3(1.05),vec3(.83,.68,.52),late*kW.x*(1.+end*.35))*(1.+tone*.34);
 rigShade*=mix(1.+fib*kW.z,(1.+pit*.4)*kW.w,end);rigRough+=(.38-late)*.1-fib*.12+end*.22;rigLine=(texture2D(rigB,vec2(q.x*.2,q.y*1.5)).g-.5)*(1.-end)*.1;rigAt=q.y;
}`;
/* Glass wool and other batts: thousands of fine threads that cross, on a surface that is only a little uneven. */
const WOOL=`{
 vec3 w=abs(vN3);vec2 q=w.x>w.y&&w.x>w.z?vP.zy:w.y>w.z?vP.xz:vP.xy;float f=0.;for(int i=0;i<4;i++){float t=float(i)*.79+.25+(texture2D(rigA,q*.9).b-.5)*1.4;f+=texture2D(rigB,mat2(cos(t),sin(t),-sin(t),cos(t))*q*kW.y+float(i)*.27).r;}
 f=f*.25-.5;float loft=texture2D(rigA,q*.8+.3).b-.5;rigShade*=(1.+f*kW.x)*(1.+loft*kW.z);
}`;
/* Metal shows only what it mirrors, and the rooms here are mostly dark. So metal alone also sees a pale band all around at eye height, a warm wall on one side and a cool one on the other, as in a photo studio. It dims with the room's own reflections. */
const FILL=`#if defined(USE_ENVMAP)&&defined(RE_IndirectSpecular)
 if(metalnessFactor>.3){vec3 R=inverseTransformDirection(reflect(-geometryViewDir,normal),viewMatrix);float s=.16+material.roughness*.7,h=(R.y-.16)/(s+.12),warm=smoothstep(.62-s,.86+s*.4,dot(R,vec3(-.77,.21,.6))),cool=smoothstep(.6-s,.9+s*.4,dot(R,vec3(.83,.17,-.53)));
  radiance+=(vec3(.2,.215,.23)*exp(-h*h)+vec3(.7,.55,.4)*warm+vec3(.27,.38,.5)*cool)*envMapIntensity*metalnessFactor;}
#endif`;
/** Add the detail to any lit material. Materials share one program for each kind of base material. */
function detail(m,k){
 const [A,B]=noise(),u={rigA:{value:A},rigB:{value:B},kG:{value:new T.Vector4(...k.grain)},kS:{value:new T.Vector4(...k.streak)},kF:{value:new T.Vector4(...k.fins)},kD:{value:new T.Vector4(...k.dirt)}},own=k.wood||k.wool;if(own)u.kW={value:new T.Vector4(...own)};if(k.board)m.defines={...m.defines,RIG_BOARD:1};
 m.userData.skin=u;
 m.onBeforeCompile=s=>{
  Object.assign(s.uniforms,u,U);
  s.vertexShader='varying vec3 vP,vN3;varying vec2 vU3;\n'+(k.wood?'varying vec3 vB;\n#ifdef RIG_BOARD\nattribute vec3 aW;\n#endif\nuniform vec4 kS;\n':'')+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
  {float k=length(modelMatrix[0].xyz);vec3 q=position,n=normal;
  #ifdef USE_INSTANCING
  q=(instanceMatrix*vec4(position,1.)).xyz;n=mat3(instanceMatrix)*normal;
  #endif
  vP=q*k;vN3=normalize(n);vU3=uv;${k.wood?`
  #ifdef RIG_BOARD
  vB=aW*k;
  #ifdef USE_INSTANCING
  vB+=fract(instanceMatrix[3].yzx*.137+instanceMatrix[3].xxy*.071)*vec3(9.,.12,.12);
  #endif
  #else
  vB=(kS.z<.5?vP:kS.z<1.5?vP.yzx:vP.zxy)+vec3(3.,.29,.17);
  #endif
`:''}}`);
  s.fragmentShader=PF+'\n'+(own?'uniform vec4 kW;\n':'')+(k.wood?'varying vec3 vB;float rigLine,rigAt;\n':'')+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n'+LOOK+FINS+(k.wood?WOOD:k.wool?WOOL:'')+'\ndiffuseColor.rgb*=rigShade;')
   .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor+rigRough,.045,1.);')
   .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>\nnormal=normalize(normal-normalMatrix*rigOff*(gl_FrontFacing?1.:-1.));${k.wood?`
   {vec3 X=dFdx(vViewPosition),Y=dFdy(vViewPosition),R=cross(Y,normal),S=cross(normal,X);vec3 g=dFdx(rigAt)*R+dFdy(rigAt)*S;normal=normalize(normal+normalize(g*sign(dot(X,R))+1e-9)*rigLine*(1.-smoothstep(.002,.008,fwidth(rigAt))));}`:''}
   if(kD.x>0.){float up=smoothstep(.55,.95,normalize(vN3).y)*kD.x*(.55+.9*texture2D(rigA,vP.xz*.6).b);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.36,.33,.29),up*.5);roughnessFactor=mix(roughnessFactor,.95,up*.7);}`)
   .replace('#include <lights_fragment_maps>',`#include <lights_fragment_maps>\n${FILL}`);
 };
 m.customProgramCacheKey=()=>'rig1'+(k.wood?'wood':k.wool?'wool':'');return m}

/* ---------- the recipes ----------
   color, metal, rough, then any of: coat [clearcoat, its roughness], grain, streak, fins, dirt, and any material setting. */
const BOOK={
 // metals
 copper:{color:'#d98a5f',metal:1,rough:.24,grain:[5,.008,.16,.2],dirt:[0,.18,0,0]},
 oldCopper:{color:'#a5603c',metal:.92,rough:.42,grain:[6,.09,.3,.55],dirt:[.2,.3,0,0]},
 brass:{color:'#dcb055',metal:1,rough:.25,grain:[8,.009,.12,.1],dirt:[0,.15,0,0]},
 chrome:{color:'#e6eaee',metal:1,rough:.07,grain:[4,.01,.05,.03]},
 steel:{color:'#aeb6bd',metal:1,rough:.34,grain:[7,.012,.12,.1],streak:[0,.5,0,14],dirt:[0,.15,0,0]},
 stainless:{color:'#cbd0d5',metal:1,rough:.27,grain:[4,.004,.08,.06],streak:[0,.9,0,20]},
 galv:{color:'#bcc5cb',metal:.86,rough:.38,grain:[4,.004,.05,.02],streak:[.14,0,0,0],dirt:[.14,.05,0,0]},
 aluminum:{color:'#d4d9dd',metal:.96,rough:.34,grain:[6,.012,.12,.08],streak:[0,.13,0,22]},
 castIron:{color:'#5a5d60',metal:.65,rough:.62,grain:[14,.5,.2,.3],dirt:[.2,0,.18,3]},
 lead:{color:'#7d848b',metal:.8,rough:.55,grain:[8,.2,.2,.25]},
 // painted and coated
 paint:{color:'#c4c8c4',metal:0,rough:.42,grain:[22,.03,.1,.05],dirt:[.25,.12,0,0],coat:[.25,.35]},
 powder:{color:'#2b333a',metal:0,rough:.55,grain:[34,.09,.12,.06],dirt:[.3,.1,0,0]},
 enamel:{color:'#0d1014',metal:0,rough:.3,grain:[16,.1,.12,.1],coat:[.6,.18],dirt:[.35,.12,0,0]},
 gloss:{color:'#d8251c',metal:0,rough:.22,grain:[18,.04,.06,.04],coat:[.8,.08]},
 // soft and molded
 plastic:{color:'#23282d',metal:0,rough:.46,grain:[30,.05,.1,.05]},
 rubber:{color:'#15181b',metal:0,rough:.86,grain:[26,.09,.1,.12]},
 foam:{color:'#17191c',metal:0,rough:.95,grain:[20,.5,.05,.25],dirt:[.25,0,.35,2.6]},
 insulation:{color:'#d9b765',metal:0,rough:1,grain:[2.2,.13,0,.1],wool:[1.5,3.4,.34,0]},
 foil:{color:'#dfe4e8',metal:1,rough:.3,grain:[3.2,.55,.18,.08]},
 paper:{color:'#e9e6dc',metal:0,rough:.95,grain:[24,.24,.05,.05]},
 media:{color:'#e6ebee',metal:0,rough:1,grain:[16,.6,0,.08],dirt:[0,0,.16,3]},
 dirty:{color:'#8d8579',metal:0,rough:1,grain:[9,.7,0,.7],dirt:[0,0,.5,2]},
 // fins on a coil
 fins:{color:'#c3c8cb',metal:.3,rough:.46,grain:[3,.012,.12,.1],fin:{axis:'x',pitch:168,open:.42,dark:.78}},
 blueFins:{color:'#4f86b8',metal:.55,rough:.42,grain:[3,.012,.12,.1],fin:{axis:'x',pitch:168,open:.42,dark:.78}},
 // glass and liquids
 glass:{color:'#ffffff',metal:0,rough:.04,clear:.16,grain:[1,0,0,0]},
 lens:{color:'#ffffff',metal:0,rough:.12,clear:.045,grain:[1,0,0,0],envMapIntensity:.35},
 smoked:{color:'#4a5a66',metal:0,rough:.08,clear:.42,grain:[1,0,0,0]},
 // rooms
 concrete:{color:'#8f9497',metal:0,rough:.88,grain:[3,.035,.14,.26],dirt:[0,0,.2,1.6]},
 floor:{color:'#28323a',metal:0,rough:.5,grain:[2.4,.08,.35,.35],dirt:[0,.22,0,0]},
 block:{color:'#a8adb0',metal:0,rough:.93,grain:[7,.09,.1,.2],dirt:[0,0,.35,1.6]},
 drywall:{color:'#d9dcdc',metal:0,rough:.93,grain:[16,.16,.04,.04]},
 wood:{color:'#a4794c',metal:0,rough:.62,grain:[4,.02,.1,.06],wood:[.62,84,.42,.8]},
 osb:{color:'#b8925c',metal:0,rough:.78,grain:[9,.06,.12,.22],streak:[.55,0,0,0]},
 brick:{color:'#8c4a37',metal:0,rough:.92,grain:[9,.22,.1,.35],dirt:[0,0,.3,2]},
 soil:{color:'#4d3b2c',metal:0,rough:1,grain:[5,1.3,0,.6],dirt:[0,0,.4,1.4]},
 rock:{color:'#6d625a',metal:0,rough:.96,grain:[1.6,1.5,.1,.6],dirt:[0,0,.35,.8]},
 skinTone:{color:'#c58f6c',metal:0,rough:.6,grain:[20,.05,.05,.04]},
 cloth:{color:'#2f4a66',metal:0,rough:.95,grain:[40,.5,0,.1]}
};
const AX={x:0,y:1,z:2,u:3},made=new Map();
/** A material by name. Anything in `o` overrides the recipe: color, metal, rough, coat, grain, streak, dirt, fin, axis (for brush marks or fins), pitch, glow, or any Three.js material setting. */
function skin(name,o={}){
 if(name&&name.isMaterial)return name;
 const key=name+JSON.stringify(o);if(made.has(key))return made.get(key);
 const {color,metal=0,rough=.5,coat,clear,grain=[8,.1,.1,.1],streak=[0,0,0,0],dirt=[0,0,0,0],fin,glow,axis,pitch,wood,wool,board,...rest}={...(BOOK[name]||BOOK.paint),...o};
 const c={color:new T.Color(color),metalness:metal,roughness:rough,envMapIntensity:1,...rest};
 if(clear!==undefined)Object.assign(c,{transparent:true,opacity:clear,depthWrite:false,side:T.DoubleSide});
 if(glow!==undefined)Object.assign(c,{emissive:new T.Color(glow===true?color:glow),emissiveIntensity:rest.emissiveIntensity??2.2});
 const m=coat?new T.MeshPhysicalMaterial({...c,clearcoat:coat[0],clearcoatRoughness:coat[1]}):new T.MeshStandardMaterial(c);
 const f=fin?{...fin,...(axis?{axis}:{}),...(pitch?{pitch}:{})}:null,s=wood?[0,0,0,0]:streak.slice();if(axis&&!f)s[2]=AX[axis];
 detail(m,{grain,streak:s,dirt,wood,wool,board,fins:f?[f.pitch,AX[f.axis],f.open,f.dark]:[0,0,0,0]});
 if(clear!==undefined)rim(m);
 // rig/form.js asks for this copy once it has worked out which way a board runs.
 if(wood&&!board){m.userData.board=()=>skin(name,{...o,board:true});m.userData.along=axis?AX[axis]:undefined}
 m.name=name;made.set(key,m);return m}
/** Glass shows most at its edges, where you look along it. */
function rim(m){const was=m.onBeforeCompile;m.onBeforeCompile=s=>{was(s);s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`{float e=pow(1.-abs(dot(normalize(vViewPosition),normal)),2.6);diffuseColor.a=clamp(diffuseColor.a+e*.62,0.,1.);outgoingLight+=vec3(.55,.8,.95)*e*.16;}\n#include <opaque_fragment>`)};m.customProgramCacheKey=()=>'rig1glass';return m}

/** A flat print: a label, a data plate, a gauge face. `draw(g,w,h)` paints it. Size is in pixels; use about 300 for each inch you will see up close. */
function print(w,h,draw,o={}){
 const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d'),t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;
 const again=()=>{g.clearRect(0,0,w,h);draw(g,w,h);t.needsUpdate=true};again();document.fonts?.ready?.then(again);
 const {lit=true,...rest}=o,m=lit?new T.MeshStandardMaterial({map:t,roughness:.45,metalness:0,...rest}):new T.MeshBasicMaterial({map:t,...rest});m.userData.redraw=again;m.userData.canvas=c;return m}

Object.assign(Rig,{skin,skins:BOOK,print,clock:U.rigT,noise,rng});
})();
