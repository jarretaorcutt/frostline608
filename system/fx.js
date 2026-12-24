/* Design the System: glow, contact shadows, vapor, weather and the living street.
   Everything here moves on one clock (SystemKit.U.time), so pausing the clock pauses all of it. */
(function(){
'use strict';
const T=THREE,{U,mat,geo,many,live,byLayer}=SystemKit;
const FULL='varying vec2 v;void main(){v=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}';

/** True where the browser can draw bright colors off screen. The effects smooth edges themselves. */
const able=(()=>{try{const g=document.createElement('canvas').getContext('webgl2'),ok=!!g?.getExtension('EXT_color_buffer_float');g?.getExtension('WEBGL_lose_context')?.loseContext();return ok}catch{return false}})();
/** Draw the scene in high range, then add contact shadow and glow. Returns null where the browser cannot. */
function pipeline(renderer){
 if(!able)return null;renderer.getContext().getExtension('EXT_color_buffer_float');
 const tri=new T.BufferGeometry();tri.setAttribute('position',new T.BufferAttribute(new Float32Array([-1,-1,0,3,-1,0,-1,3,0]),3));
 const quad=new T.Mesh(tri),flat=new T.Scene(),eye=new T.Camera();quad.frustumCulled=false;flat.add(quad);
 const pass=(frag,uniforms,o={})=>new T.ShaderMaterial({vertexShader:FULL,fragmentShader:'varying vec2 v;\n'+frag,uniforms:Object.fromEntries(Object.entries(uniforms).map(([k,x])=>[k,{value:x}])),depthTest:false,depthWrite:false,toneMapped:false,...o});
 const down=pass(`uniform sampler2D t;uniform vec2 px;uniform float first;
vec3 s(vec2 o){vec3 c=min(texture2D(t,v+o*px).rgb,vec3(24.));if(first>.5){float l=max(c.r,max(c.g,c.b));c*=smoothstep(.75,1.9,l);c/=1.+l*.16;}return c;}
void main(){gl_FragColor=vec4(s(vec2(0.))*.25+(s(vec2(-1.,-1.))+s(vec2(1.,-1.))+s(vec2(-1.,1.))+s(vec2(1.,1.)))*.125+(s(vec2(-2.,0.))+s(vec2(2.,0.))+s(vec2(0.,-2.))+s(vec2(0.,2.)))*.0625,1.);}`,{t:null,px:new T.Vector2(),first:0});
 const up=pass(`uniform sampler2D t;uniform vec2 px;uniform float k;
void main(){vec3 c=texture2D(t,v).rgb*4.;for(int i=-1;i<2;i++)for(int j=-1;j<2;j++)if(i!=0||j!=0)c+=texture2D(t,v+vec2(i,j)*px).rgb*(i==0||j==0?2.:1.);gl_FragColor=vec4(c/16.*k,1.);}`,{t:null,px:new T.Vector2(),k:1},{blending:T.AdditiveBlending,transparent:true});
 const ao=pass(`uniform sampler2D d;uniform mat4 inv;uniform vec2 px;uniform float rad,scale;
vec3 P(vec2 u){vec4 q=inv*vec4(vec3(u,textureLod(d,u,0.).x)*2.-1.,1.);return q.xyz/q.w;}
void main(){
 if(texture2D(d,v).x>.99999){gl_FragColor=vec4(1.);return;}
 vec3 p=P(v),a=P(v+vec2(px.x,0.))-p,b=p-P(v-vec2(px.x,0.)),c=P(v+vec2(0.,px.y))-p,e=p-P(v-vec2(0.,px.y));
 vec3 n=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(e.z)?c:e));
 float turn=6.2832*fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))),sum=0.;
 for(int i=0;i<12;i++){float r=sqrt((float(i)+.5)/12.),th=turn+float(i)*2.39996;vec2 o=vec2(cos(th),sin(th))*r*rad*scale/-p.z;o.x*=px.x/px.y;
  vec3 w=P(v+o)-p;float l=dot(w,w);sum+=max(0.,dot(w,n)-.0012*-p.z)*step(l,rad*rad*4.)/(l+rad*rad*.02);}
 gl_FragColor=vec4(vec3(clamp(1.-sum*rad*.13,.0,1.)),1.);}`,{d:null,inv:new T.Matrix4(),px:new T.Vector2(),rad:2,scale:1});
 const soft=pass(`uniform sampler2D t;uniform vec2 px;void main(){float s=0.;for(int i=-2;i<2;i++)for(int j=-2;j<2;j++)s+=texture2D(t,v+(vec2(i,j)+.5)*px).r;gl_FragColor=vec4(vec3(s/16.),1.);}`,{t:null,px:new T.Vector2()});
 const last=pass(`uniform sampler2D t,g,a;uniform float glow,shade;
void main(){vec3 c=texture2D(t,v).rgb;float l=max(c.r,max(c.g,c.b)),k=mix(1.,texture2D(a,v).r,shade);c*=mix(vec3(k*.8,k*.88,k)*.25+k*.75,vec3(1.),smoothstep(.7,1.6,l));
 c+=texture2D(g,v).rgb*glow;vec2 q=v-.5;c*=1.-.42*smoothstep(.18,.62,dot(q,q)*1.5);
 gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 gl_FragColor.rgb+=(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)/255.;}`,{t:null,g:null,a:null,glow:.16,shade:.9},{toneMapped:true});
 const make=(w,h,o={})=>new T.WebGLRenderTarget(w,h,{type:T.HalfFloatType,depthBuffer:false,...o}),white=new T.DataTexture(new Uint8Array([255,255,255,255]),1,1);white.needsUpdate=true;
 let full=null,mips=[],A=null,A2=null,W=0,H=0;const size=new T.Vector2();
 const drop=()=>{full?.depthTexture?.dispose();for(const r of [full,A,A2,...mips])r?.dispose()};
 function fitTo(){
  renderer.getDrawingBufferSize(size);if(size.x===W&&size.y===H)return;W=size.x;H=size.y;drop();
  full=make(W,H,{samples:4,depthBuffer:true,depthTexture:new T.DepthTexture(W,H)});mips=[];let w=W,h=H;for(let i=0;i<6;i++){w=Math.max(2,w>>1);h=Math.max(2,h>>1);mips.push(make(w,h))}
  A=make(Math.max(2,W>>1),Math.max(2,H>>1),{type:T.UnsignedByteType});A2=A.clone()}
 const draw=(m,to)=>{quad.material=m;renderer.setRenderTarget(to);renderer.render(flat,eye)};
 const P={level:2,render(scene,cam,reach){
  fitTo();const auto=renderer.autoClear;renderer.setRenderTarget(full);renderer.render(scene,cam);renderer.shadowMap.needsUpdate=false;
  if(P.level>1){const u=ao.uniforms;u.d.value=full.depthTexture;u.inv.value.copy(cam.projectionMatrixInverse);u.px.value.set(1/W,1/H);u.rad.value=reach;u.scale.value=cam.projectionMatrix.elements[5]*.5;draw(ao,A);soft.uniforms.t.value=A.texture;soft.uniforms.px.value.set(1/A.width,1/A.height);draw(soft,A2)}
  let from=full;mips.forEach((m,i)=>{down.uniforms.t.value=from.texture;down.uniforms.px.value.set(1/from.width,1/from.height);down.uniforms.first.value=i?0:1;draw(down,m);from=m});
  renderer.autoClear=false;for(let i=mips.length-1;i>0;i--){up.uniforms.t.value=mips[i].texture;up.uniforms.px.value.set(1/mips[i].width,1/mips[i].height);up.uniforms.k.value=.92;draw(up,mips[i-1])}renderer.autoClear=auto;
  const u=last.uniforms;u.t.value=full.texture;u.g.value=mips[0].texture;u.a.value=P.level>1?A2.texture:white;draw(last,null)
 }};
 return P
}

/* ---------- vapor ---------- */
const WARM='uniform float uT,opacity;';
/** Soft puffs that rise, spread and lean with the wind. Each source is x, y, z, width, height, feet per second and strength. */
function vapor(layer,list,each=34){
 const n=list.length*each,g=new T.InstancedBufferGeometry(),a=new Float32Array(n*4),b=new Float32Array(n*4),base=geo('PlaneGeometry',1,1);g.index=base.index;g.setAttribute('position',base.attributes.position);g.setAttribute('uv',base.attributes.uv);g.instanceCount=n;
 list.forEach(([x,y,z,w,h,v,k],i)=>{for(let j=0;j<each;j++){const q=i*each+j,t=Math.random()*6.283,r=Math.sqrt(Math.random())*w*.32;a.set([x+Math.cos(t)*r,y,z+Math.sin(t)*r,(j+Math.random())/each],q*4);b.set([w,h,v,k],q*4)}});
 g.setAttribute('aO',new T.InstancedBufferAttribute(a,4));g.setAttribute('aS',new T.InstancedBufferAttribute(b,4));
 const key='vapor'+layer;let m=vapor[key];
 if(!m){m=vapor[key]=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uT:U.time,opacity:{value:1}},
  vertexShader:WARM+`attribute vec4 aO,aS;varying vec2 q;varying float k,h;
void main(){float u=fract(aO.w+uT*aS.z/aS.y),r=aO.w*41.;vec3 p=aO.xyz;p.y+=u*aS.y;p.x+=aS.y*.32*u*u+sin(r+uT*.7+u*4.)*aS.x*.16*u;p.z+=cos(r*1.7+uT*.5+u*3.)*aS.x*.16*u-aS.y*.1*u*u;
 vec4 c=modelViewMatrix*vec4(p,1.);float t=r+u*1.4,z=aS.x*(.42+1.5*u);c.xy+=mat2(cos(t),sin(t),-sin(t),cos(t))*position.xy*z;gl_Position=projectionMatrix*c;q=uv*2.-1.;h=u;k=smoothstep(0.,.1,u)*pow(1.-u,1.6)*aS.w;}`,
  fragmentShader:WARM+`varying vec2 q;varying float k,h;void main(){float d=1.-dot(q,q);if(d<0.)discard;float w=.72+.28*sin(q.x*5.+h*9.)*sin(q.y*4.-h*7.);gl_FragColor=vec4(mix(vec3(.62,.74,.84),vec3(1.05,.98,.9),.5+.5*q.y)*.85,d*d*w*k*opacity*.34);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`});m.onBeforeRender=()=>{m.uniforms.opacity.value=m.opacity;m.uniformsNeedUpdate=true};m.userData={layer,full:.99,depth:false};(byLayer[layer]||(byLayer[layer]=[])).push(m)}
 const o=new T.Mesh(g,m);o.frustumCulled=false;o.renderOrder=4;o.userData={own:true,keep:true};return o
}

/* ---------- weather ---------- */
/** Snow in a box around the building on show. It stays out of the open rooms. */
function snow(){
 const n=1500,g=new T.BufferGeometry(),p=new Float32Array(n*3);for(let i=0;i<n*3;i++)p[i]=Math.random();g.setAttribute('position',new T.BufferAttribute(p,3));
 const m=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uT:U.time,at:{value:new T.Vector3()},box:{value:new T.Vector3(1,1,1)},keep:{value:new T.Vector4()},top:{value:0},k:{value:0},px:{value:1}},
  vertexShader:`uniform float uT,top,k,px;uniform vec3 at,box;uniform vec4 keep;varying float a;
void main(){vec3 s=position,p;p.y=fract(s.y-uT*(.05+.04*s.x));p.x=fract(s.x+uT*.012+sin(uT*.6+s.z*40.)*.006);p.z=fract(s.z+cos(uT*.5+s.x*37.)*.006);vec3 w=at+(p-vec3(.5,0.,.5))*box;
 float in_=step(keep.x,w.x)*step(w.x,keep.y)*step(keep.z,w.z)*step(w.z,keep.w)*step(w.y,top);a=k*(1.-in_)*smoothstep(0.,.04,p.y)*smoothstep(1.,.9,p.y)*step(s.x*.999,.25+k);
 vec4 c=modelViewMatrix*vec4(w,1.);gl_Position=projectionMatrix*c;gl_PointSize=px*(1.1+1.6*s.z);}`,
  fragmentShader:`varying float a;void main(){float d=1.-length(gl_PointCoord*2.-1.);if(d<0.||a<.01)discard;gl_FragColor=vec4(vec3(.95,1.,1.08),d*a*.85);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`});
 const o=new T.Points(g,m);o.frustumCulled=false;o.renderOrder=5;o.visible=false;return o
}

/* ---------- cars ---------- */
/** Body, glass and wheels, each cut from a side profile. The car points along x. */
const CAR=(()=>{
 const cut=(pts,wide,bevel)=>{const s=new T.Shape();s.moveTo(...pts[0]);for(const p of pts.slice(1))p.length>2?s.quadraticCurveTo(...p):s.lineTo(...p);return new T.ExtrudeGeometry(s,{depth:wide-bevel*2,bevelThickness:bevel,bevelSize:bevel,bevelSegments:2,curveSegments:5}).translate(0,0,-wide/2+bevel)};
 const body=cut([[-7.2,-.6],[-7.3,1.1],[-7.2,1.9,-6.2,2],[-3.6,2.1],[3.2,2],[6.3,1.6],[7.3,1.3,7.3,.5],[7.2,-.6]],6.2,.3),glass=cut([[-5.4,2.1],[-3.7,3.9],[-3.3,4.2,-2.6,4.2],[.6,4.2],[1.2,4.2,1.8,3.8],[3.6,2.1]],5.2,.35);
 const round=new T.CylinderGeometry(1.25,1.25,.9,16).rotateX(Math.PI/2).toNonIndexed(),at=[[-4.5,-2.8],[-4.5,2.8],[4.5,-2.8],[4.5,2.8]].map(([x,z])=>round.clone().translate(x,-.7,z)),wheels=new T.BufferGeometry();
 for(const k of ['position','normal']){const n=round.attributes[k].array.length,f=new Float32Array(n*4);at.forEach((g,i)=>f.set(g.attributes[k].array,n*i));wheels.setAttribute(k,new T.BufferAttribute(f,3))}
 return{body,glass,wheels}})();
const PAINT=['#c9d6de','#2c4f70','#8c3330','#465563','#97a3ab','#1f7a86','#c0913b','#eef2f4'];
/** Three instanced meshes for a list of cars. */
function cars3(g,n){
 const none=Array.from({length:n},()=>[0,0,0]),o=[many(g,CAR.body,mat('town','#ffffff',{roughness:.26,metalness:.5}),none),many(g,CAR.glass,mat('town','#101d27',{roughness:.08,metalness:.55}),none),many(g,CAR.wheels,mat('town','#0b1116',{roughness:.8}),none)];
 for(let i=0;i<n;i++)o[0].setColorAt(i,new T.Color(PAINT[(i*5+(i>>1))%8]));return o}

/* ---------- street lamps and traffic ---------- */
function street(){
 const g=new T.Group(),lamps=[],X=[-700,1560];
 for(let x=X[0];x<X[1];x+=105){lamps.push([x,-133.5,1],[x+52,-166.5,-1],[x,176.5,-1],[x+52,143.5,1])}
 for(const x of [-170,135,578,1010])for(const z of [-85,-15,60,120])lamps.push([x+17,z,0]);
 many(g,geo('CylinderGeometry',.18,.3,21,6),mat('town','#3c505c'),lamps.map(p=>[p[0],9.4,p[1]]));
 many(g,geo('BoxGeometry',1.5,.4,2.4),mat('town','#ffe3b0',{emissive:'#ffc67a',emissiveIntensity:4.5}),lamps.map(p=>[p[0],19.8,p[1]])).castShadow=false;
 const glow=(color,power)=>new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{c:{value:new T.Color(color).multiplyScalar(power)}},vertexShader:'varying vec2 q;void main(){q=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}',
  fragmentShader:'uniform vec3 c;varying vec2 q;void main(){float d=max(0.,1.-length(q));gl_FragColor=vec4(c*d*d,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'});
 const disc=geo('PlaneGeometry',1,1).clone().rotateX(-Math.PI/2),pool=many(g,disc,Object.assign(glow('#ffb869',.34),{userData:{full:0}}),lamps.map(p=>[p[0],-.95,p[1],0,66,1,66]));pool.receiveShadow=false;pool.renderOrder=1;

 // Cars keep to the right and hold one speed in each lane.
 const lanes=[[-157.5,1,44],[-142.5,-1,38],[152.5,-1,42],[167.5,1,36]],cars=[],span=X[1]-X[0];let n=0;
 for(const [z,dir,v] of lanes)for(let s=0,i=0;s<span-60;s+=120+((i*97+n*31)%7)*38,i++)cars.push({z,dir,v,s,n:n++});
 const shells=cars3(g,cars.length),m=(shape,k)=>{const o=many(g,shape,k,cars.map(()=>[0,0,0]));o.castShadow=k.userData.full>=.95;return o};
 const front=m(geo('BoxGeometry',.3,.7,4.8),mat('town','#fff6e2',{emissive:'#fff0cf',emissiveIntensity:7})),back=m(geo('BoxGeometry',.3,.6,5.2),mat('town','#ff5a45',{emissive:'#ff2a17',emissiveIntensity:4})),beam=m(disc,Object.assign(glow('#ffe9c4',.5),{userData:{full:0}}));
 front.castShadow=back.castShadow=false;beam.renderOrder=1;
 const M=new T.Matrix4(),put=(o,i,x,y,z,sx=1,sz=1)=>{M.makeScale(sx,1,sz).setPosition(x,y,z);o.setMatrixAt(i,M)};
 function move(t){
  cars.forEach((c,i)=>{const p=((c.s+t*c.v)%span+span)%span,x=c.dir>0?X[0]+p:X[1]-p,d=c.dir,z=c.z;for(const o of shells)put(o,i,x,.95,z,d,d);put(front,i,x+d*7.5,1.9,z);put(back,i,x-d*7.5,2.2,z);put(beam,i,x+d*27,-.9,z,44,17)});
  for(const o of [...shells,front,back,beam])o.instanceMatrix.needsUpdate=true}
 move(0);return{group:g,move}
}

/** A ring and a beam that mark one part. */
function beacon(){
 const g=new T.Group(),c=new T.Color('#ff6a55'),m=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,uniforms:{uT:U.time,c:{value:c},k:{value:0}},
  vertexShader:'varying vec2 q;void main(){q=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`uniform float uT,k;uniform vec3 c;varying vec2 q;void main(){gl_FragColor=vec4(c*k*pow(max(0.,1.-q.y),2.2)*(.75+.25*sin(uT*3.)),1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}`});
 const beam=new T.Mesh(new T.CylinderGeometry(.5,.5,14,28,1,true),m),rings=[0,1,2].map(()=>{const r=new T.Mesh(geo('TorusGeometry',1,.045,8,48),new T.MeshBasicMaterial({color:c,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));r.rotation.x=Math.PI/2;g.add(r);return r});beam.position.y=7;g.add(beam);g.visible=false;g.renderOrder=6;
 return{group:g,set(color){c.set(color);for(const r of rings)r.material.color.copy(c).multiplyScalar(2.4)},
  frame(t,k){m.uniforms.k.value=k*1.3;rings.forEach((r,i)=>{const u=(t*.55+i/3)%1;r.scale.setScalar(.5+u*3.2);r.material.opacity=k*(1-u)*(1-u)})}}
}

/** Parked cars: x, z and 1 to turn them nose in. */
function parked(g,list){const M=new T.Matrix4();for(const o of cars3(g,list.length))list.forEach((p,i)=>o.setMatrixAt(i,M.makeRotationY(p[2]?Math.PI/2*(i%3?1:-1):0).setPosition(p[0],.95,p[1])))}
/* ---------- shaders ahead of time ---------- */
/** Order the shaders of everything under these groups, a few at a time so the page stays alive, and wait until the chip has them. The chip builds them side by side. Without this each one is built when it is first needed, one after the other, and the page stands still for it.
    finish: draws the finishing steps; it goes through its paces once without drawing. alive: false stops it. Eight seconds are the most. Gives true when it got to the end. */
async function ahead(R,groups,cam,scene,{alive=()=>true,finish=null}={}){
 const list=[],seen=new Set(),t0=performance.now(),nap=ms=>new Promise(r=>setTimeout(r,ms)),aim=new T.WebGLRenderTarget(4,4,{type:T.HalfFloatType});
 const put=f=>{const was=R.getRenderTarget();try{R.setRenderTarget(aim);f()}catch{}R.setRenderTarget(was)};
 for(const q of groups)q.traverse(o=>{if(!o.material)return;const k=[].concat(o.material).map(m=>m.id)+'|'+!!o.isInstancedMesh+!!o.instanceColor+!!o.receiveShadow+Object.keys(o.geometry.attributes);if(!seen.has(k)){seen.add(k);list.push(o)}});
 if(finish)put(()=>{const draw=R.render;R.render=(s,c)=>{R.compile(s,c)};try{finish()}finally{R.render=draw}});
 while(list.length&&alive()){const t=performance.now();put(()=>{while(list.length&&performance.now()-t<12){const o=list.pop();R.compile({traverse:f=>f(o),traverseVisible(){}},cam,scene)}});await nap(0)}
 // Every program is asked, because a pane of glass has two: its back and its front.
 while(alive()&&performance.now()-t0<8000&&!R.info.programs.every(p=>p.isReady()))await nap(10);
 // The first look at a finished shader takes some milliseconds as well.
 for(const p of [...R.info.programs]){if(!alive())break;if(met.has(p)||!p.usedTimes)continue;met.add(p);const t=performance.now();p.getUniforms();p.getAttributes();if(performance.now()-t>3)await nap(0)}
 aim.dispose();return alive()}
const met=new WeakSet();

window.SystemFX={ahead,able,parked,pipeline,vapor,snow,street,beacon};
})();
