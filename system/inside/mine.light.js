/* Inside the gold mine, part 3b: the lamps that hang underground, and the light they leave on the rock.
   Only three lamps at a time can be real lights, and down a long tunnel you would see them switch on and off. So the light of every lamp that stays put
   is worked out once, while the rock is being built, and kept in the rock: how much, what color, and from which side.
   The cap lamp, the headlights and the lamp in the cage move, so those stay real lights. */
(function(){
'use strict';
const T=typeof THREE==='undefined'?null:THREE,Rig=window.Rig,In=window.Inside,W=window.InsideWorlds&&window.InsideWorlds.mine;if(!T||!In||!W)return;
const M=In.mine||(In.mine={zones:{}}),LY=W.LY,SX=W.SX,PI=Math.PI,hyp=Math.hypot,clamp=(v,a,b)=>v<a?a:v>b?b:v,mix=(a,b,t)=>a+(b-a)*t,ease=(a,b,v)=>{const t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t)},mid=x=>W.mid('drift',x);

/* ---------- where the lamps hang ---------- */
const GAPS=[[5,22.5],[43,57.5]];   // the openings on the right-hand wall, where the lamp cord climbs to the back
const climb=x=>Math.max(...GAPS.map(([a,b])=>ease(a-7,a-1.5,x)*(1-ease(b+1.5,b+7,x))));
/** A place on the lamp cord, x feet along the drift. */
const cord=(x,down=0)=>{const u=climb(x),p=M.beside(x,5.3-1.5*u);return[p[0],LY+mix(9.3,10.9,u)-down,p[1]]};
const BULBS=[-62,-42,-22,-2,31,66,84],AMBER='#ffc07a',COOL='#dfeaff';
let list=null;
/** Every lamp that stays put. far ends in .5 for these: that is how the rock knows it already has this light and skips the real one. */
function lamps(){
 if(list)return list;const l=[],add=(zone,x,y,z,color,power,far)=>l.push({zone,x,y,z,power,far:far+.5,color,c:new T.Color(color)});
 for(const x of BULBS)add('drift',...cord(x,.62),AMBER,x===66?150:125,46);
 add('drift',14.5,LY+10.5,15.6,COOL,250,54);                                                    // the work light at the corner
 add('drift',50,LY+9.6,mid(50)+5.7,'#45ff8a',46,24);                                            // green, over the way to the refuge
 add('station',SX-6,LY+14.9,10,'#eef4ff',210,46);add('station',SX+6.4,LY+14.9,2.5,'#eef4ff',210,46);add('station',SX,LY+10.7,W.EDGE-1.4,'#ffd9a0',120,30);
 add('heading',W.mid('heading',-14.6,1)-4.6,LY+8.9,-14.6,'#ffc07a',64,34);                       // a lamp by the fan starter
 add('heading',W.mid('heading',-45.4,1)-4.5,LY+8.9,-45.4,'#ffc588',78,34);                       // a lamp over the meters by the face
 // The loader's work lamps. The back one puts a warm pool on the floor and up the left wall, so you see how far away the machine is.
 const q=W.layout({hp:1000,depth:0}).fleet[0];add('heading',q.x-3.4,LY+5.2,q.z+15.2,'#ffcf94',112,38);add('heading',q.x-1,LY+6,q.z-15.5,'#ffd6a0',96,36);
 add('refuge',50,LY+8.9,30,'#ffe2b8',62,26);add('refuge',50,LY+8.9,41,'#ffe2b8',62,26);
 add('raise',89,LY+10.4,27.5,'#edf4ff',80,32);
 return list=l}
/** Hand the lamps of one zone to the engine, so they also light the machines and glow in the haze. */
const hang=(z,on)=>lamps().filter(l=>l.zone===on).map(l=>z.lamp(l.x,l.y,l.z,{color:l.color,power:l.power,far:l.far}));

/* ---------- what each spot of rock gets ---------- */
/* Seen from above on a 2 ft grid: feet from the nearest tunnel's side wall. Light goes where the tunnels go, not through the rock between them. */
const GX=-132,GZ=-74,GW=130,GH=68,GS=2;let grid=null;
function wide(x,z){
 if(!grid){grid=new Float32Array(GW*GH);for(let k=0;k<GH;k++)for(let i=0;i<GW;i++){let d=9;for(const t of W.TUN)d=Math.min(d,W.gap(t,GX+i*GS,GZ+k*GS));grid[k*GW+i]=d}}
 const a=clamp((x-GX)/GS,0,GW-1.01),b=clamp((z-GZ)/GS,0,GH-1.01),i=a|0,k=b|0,u=a-i,v=b-k,o=k*GW+i;return mix(mix(grid[o],grid[o+1],u),mix(grid[o+GW],grid[o+GW+1],u),v)}
function sees(x,z,X,Z){
 const l=hyp(X-x,Z-z),n=Math.ceil(l/2.4);let v=1;for(let i=1;i<n;i++){const s=l*i/n,g=wide(x+(X-x)*i/n,z+(Z-z)*i/n)-2.3*Math.max(0,1-Math.min(s,l-s)/4.5);if(g>1)return 0;if(g>-.4)v=Math.min(v,1-ease(-.4,1,g))}return v}
const TUBE=9.35,NEAR=[.5,1,1.8,3,4.6];
/** Lamp light for a list of points. y counts from the floor of the level. inside(x,y,z) is more than zero in rock; it is only asked within 5 ft. soft: cloth lets some light through.
    Gives two lists: the light itself, and which way it mostly comes from (short when it comes from all around). */
function bake(pos,nor,inside,soft=0){
 const n=pos.length/3,lit=new Float32Array(n*3),from=new Float32Array(n*3);let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(let i=0;i<n;i++){const x=pos[i*3],z=pos[i*3+2];if(x<x0)x0=x;if(x>x1)x1=x;if(z<z0)z0=z;if(z>z1)z1=z}
 const R=76,all=lamps().filter(l=>hyp(Math.max(x0-l.x,0,l.x-x1),Math.max(z0-l.z,0,l.z-z1))<R).map(l=>({...l,y:l.y-LY}));if(!all.length)return{lit,from};
 for(let i=0;i<n;i++){
  const x=pos[i*3],y=pos[i*3+1],z=pos[i*3+2],a=nor[i*3],b=nor[i*3+1],c=nor[i*3+2];let r=0,g=0,h=0,u=0,v=0,w=0,sum=0,cz=null;
  for(const l of all){
   const X=l.x-x,Y=l.y-y,Z=l.z-z,d2=X*X+Y*Y+Z*Z;if(d2>R*R)continue;const see=sees(x,z,l.x,l.z);if(see<.01)continue;const d=Math.sqrt(d2),win=1-(d/R)**4;let nl=(a*X+b*Y+c*Z)/d;nl=soft?Math.max(0,(nl+soft)/(1+soft)):nl;
   let e=0;if(nl>0){let s=1;if(inside&&d>1)for(const t of NEAR){if(t>d-.6)break;const q=inside(x+a*.2+X/d*t,y+b*.2+Y/d*t,z+c*.2+Z/d*t);s=Math.min(s,clamp(.5-q/(.18+.16*t),0,1))}
    // The big tube hangs in the way of the lamps on the other side.
    if(!soft&&s>0&&l.zone==='drift'&&x>-37&&x<6){if(cz===null)cz=mid(x);if(z<cz+1)for(let k=1;k<9;k++){const t=k/9;s=Math.min(s,clamp(.35+(hyp(z+Z*t-cz+1.2,y+Y*t-TUBE)-1.85)/.8,.12,1))}}
    e=nl*s*l.power/Math.max(d2,2.2)}
   // A little comes back off the rock all around a lamp.
   const back=l.power*.03/(d2+34),q=(e+back)*win*see;r+=l.c.r*q;g+=l.c.g*q;h+=l.c.b*q;const p=e*win*see;u+=X/d*p;v+=Y/d*p;w+=Z/d*p;sum+=q}
  if(sum>0){lit[i*3]=r;lit[i*3+1]=g;lit[i*3+2]=h;from[i*3]=u/sum;from[i*3+1]=v/sum;from[i*3+2]=w/sum}}
 return{lit,from}}
/* The same in the shader. Put GLOW after the lights are added up. It needs wn (the way the surface faces, in the mine), n0 (the same without the fine grain) and vV (toward the eye). */
const GLOW=`{float gl0=length(vD);if(gl0>.001){vec3 D=vD/gl0;float a0=max(dot(n0,D),.16),a1=max(dot(wn,D),0.);vec3 E=vE*mix(1.,min(a1/a0,2.6),min(gl0*1.1,1.));reflectedLight.directDiffuse+=E*BRDF_Lambert(diffuseColor.rgb);
  float ra=max(roughnessFactor*roughnessFactor,.03),ex=2./(ra*ra)-2.,hn=max(dot(wn,normalize(vV+D)),0.);reflectedLight.directSpecular+=vE*a1*(.04*(ex+8.)*.0398*pow(hn,ex))*min(gl0*1.4,1.);}
  else reflectedLight.directDiffuse+=vE*BRDF_Lambert(diffuseColor.rgb);}`;
/* The stock text for lamps, with one change: a lamp whose reach ends in .5 is already in the rock. */
const REAL=()=>T.ShaderChunk.lights_fragment_begin.replace('getPointLightInfo( pointLight, geometryPosition, directLight );','getPointLightInfo( pointLight, geometryPosition, directLight );\n\t\tif(fract(pointLight.distance)>.25)directLight.color=vec3(0.);');

/* ---------- the string of lamps ---------- */
const HOT=['plastic',{color:'#fff',rough:.5,glow:'#ffc27a',emissiveIntensity:9}];
function string(z){
 const k=z.k,pts=[];for(let x=-68;x<=92;x+=1.25)pts.push(cord(x,.3*Math.sin(((x+62)/10%1+1)%1*PI)));k.wire(['rubber',{color:'#1c1d20'}],pts,.045,{seg:5,steps:260});
 const hooks=[],cages=[],caps=[],bulbs=[];for(let x=-62;x<92;x+=10){const p=cord(x);hooks.push([p[0],p[1]+.45,p[2]])}k.many('steel',new T.CylinderGeometry(.018,.018,.9,5),hooks);
 for(const x of BULBS){const p=cord(x);caps.push([p[0],p[1]-.24,p[2]]);bulbs.push([p[0],p[1]-.6,p[2]]);for(let i=0;i<4;i++){const a=i*PI/2;cages.push([p[0]+Math.cos(a)*.2,p[1]-.62,p[2]+Math.sin(a)*.2])}}
 k.many(['plastic',{color:'#d8841f'}],new T.CylinderGeometry(.09,.13,.36,12),caps);k.many(HOT,new T.SphereGeometry(.145,14,10).scale(1,1.3,1),bulbs).castShadow=false;k.many('galv',new T.CylinderGeometry(.012,.012,.62,4),cages);
 k.many('galv',new T.TorusGeometry(.2,.013,5,18).rotateX(PI/2),bulbs.flatMap(b=>[[b[0],b[1]+.2,b[2]],[b[0],b[1]-.12,b[2]],[b[0],b[1]-.32,b[2]]]));
 // A soft glow round each one, so the far lamps still read as lamps.
 z.g.add(halos(lamps().filter(l=>l.zone==='drift').map(l=>[l.x,l.y+(l.color===AMBER?.02:0),l.z,l.color===COOL?1.5:1.1,l.c])))}
/** Soft glows. list: [x,y,z,size,color]. */
function halos(list){
 const n=list.length,g=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(2,2)),at=new Float32Array(n*4),ink=new Float32Array(n*3);list.forEach((p,i)=>{at.set(p.slice(0,4),i*4);ink.set([p[4].r,p[4].g,p[4].b],i*3)});g.setAttribute('at',new T.InstancedBufferAttribute(at,4));g.setAttribute('ink',new T.InstancedBufferAttribute(ink,3));g.instanceCount=n;
 const m=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,vertexShader:'attribute vec4 at;attribute vec3 ink;varying vec2 q;varying vec3 c;void main(){vec4 p=viewMatrix*vec4(at.xyz,1.);float d=-p.z;q=position.xy;c=ink*smoothstep(.8,4.,d)*exp(-d*.006);p.xyz*=1.-min(.4,.3/max(d,.4));p.xy+=position.xy*at.w*(.7+.014*d);gl_Position=projectionMatrix*p;}',
  fragmentShader:'varying vec2 q;varying vec3 c;void main(){float r=dot(q,q),k=(exp(-r*5.)*.16+exp(-r*42.)*.9)*smoothstep(1.,.55,r);gl_FragColor=vec4(c*k,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'});
 const o=new T.Mesh(g,m);o.frustumCulled=false;o.renderOrder=5;o.userData.keep=true;o.castShadow=false;return o}

/* ---------- reflectors ---------- */
/* They send light straight back where it came from. So they only light up when your own lamp is on them. */
const uB={value:new T.Vector4()};   // which way the lamp points, and how bright it is, 0 to 1
/** list: [x,y,z,nx,ny,nz,size,color]. */
function mirrors(list){
 const n=list.length,g=new T.InstancedBufferGeometry().copy(new T.CircleGeometry(1,20)),at=new Float32Array(n*4),nn=new Float32Array(n*3),ink=new Float32Array(n*3),c=new T.Color();list.forEach((p,i)=>{at.set([p[0],p[1],p[2],p[6]],i*4);nn.set(p.slice(3,6),i*3);c.set(p[7]);ink.set([c.r,c.g,c.b],i*3)});
 for(const [k,a,s] of [['at',at,4],['nn',nn,3],['ink',ink,3]])g.setAttribute(k,new T.InstancedBufferAttribute(a,s));g.instanceCount=n;
 const m=new T.ShaderMaterial({side:T.DoubleSide,uniforms:{uB},vertexShader:`attribute vec4 at;attribute vec3 nn,ink;uniform vec4 uB;varying vec2 q;varying vec3 c;varying float k;void main(){
   vec3 n=normalize(nn),s=normalize(cross(n,abs(n.y)>.9?vec3(1.,0.,0.):vec3(0.,1.,0.))),t=cross(s,n);vec3 w=at.xyz+(s*position.x+t*position.y)*at.w;vec3 e=cameraPosition-at.xyz;float d=length(e);q=position.xy;c=ink;
   float a=1.-dot(-e/d,uB.xyz),beam=.05+smoothstep(.09,.01,a)*.95;k=uB.w*beam*smoothstep(0.,.35,abs(dot(e/d,n)))*min(1.,1600./(d*d))*4.5;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
  fragmentShader:'varying vec2 q;varying vec3 c;varying float k;void main(){float r=length(q);vec2 h=fract(q*4.)-.5;float cell=.72+.28*smoothstep(.5,.2,max(abs(h.x),abs(h.y)));vec3 o=r>.86?vec3(.012):c*(.02+k*cell);gl_FragColor=vec4(o,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'});
 const o=new T.Mesh(g,m);o.frustumCulled=false;o.userData.keep=true;o.castShadow=false;return o}
const GREEN='#19ff62',RED='#ff2412';
/** Green ones lead to the way out. Red ones mark the corners of the dead end. */
function markers(z){
 const l=[];for(let x=-56;x<92;x+=9){if(climb(x)>.25)continue;const c=mid(x),d=M.reach(x,5.4,c,0,0,1,12);if(d<9)l.push([x,LY+5.4,c+d-.1,-.45,0,-1,.17,GREEN])}
 for(const [x,s] of [[5.2,-1],[23.6,-1]])for(const y of [3.4,5.6,7.8]){const c=mid(x),d=M.reach(x,y,c,0,0,s,12);if(d<9)l.push([x,LY+y,c+s*(d-.1),x<14?-.5:.5,0,1,.17,RED])}
 for(const v of [-12,-24,-36])for(const s of [-1,1]){const c=W.mid('heading',v,1),d=M.reach(c,6.4,v,s,0,0,12);if(d<9)l.push([c+s*(d-.1),LY+6.4,v,-s,0,.6,.15,RED])}
 for(const y of [4.4,6.6])for(const q of [3.4,16.6])l.push([SX-16.7,LY+y,q,1,0,0,.2,RED]);
 z.g.add(mirrors(l))}
Object.assign(M,{lamps,hang,bake,GLOW,REAL,string,markers,mirrors,halos,cord,uB,HOTBULB:HOT});
})();
