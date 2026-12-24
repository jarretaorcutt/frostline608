/* Inside the gold mine, part 3: air you can see light in, and the lamp on your hat.
   Smoke and dust throw light back at the eye. So while a visitor is in the mine, every lit surface also adds up the light scattered between it and the eye:
   from the cap lamp, from the three nearest lamps, and from the general glow. The numbers sit in one list, HZ, that all materials share.
   The change to the shared shader text is put back when the visitor leaves. Other buildings never see it, because only the mine has a spot light and that alone gives its own programs. */
(function(){
'use strict';
const T=typeof THREE==='undefined'?null:THREE,In=window.Inside,W=window.InsideWorlds&&window.InsideWorlds.mine;if(!T||!In||!W)return;
const M=In.mine||(In.mine={zones:{}}),C=T.ShaderChunk,clamp=(v,a,b)=>v<a?a:v>b?b:v,mix=(a,b,t)=>a+(b-a)*t;
/* 0 haze in the drifts, 1 smoke in the dead end, 2 how far out clean air has pushed it (z), 3 how soft that edge is, 4 to 6 color, 7 time,
   8 glow of the haze itself, 9 soot in the air behind the machines, 10 haze in the shaft, 11 share of smoke left behind the edge, all per foot,
   12 how much of the cap lamp the air throws back, 13 the same for the other lamps, 14 the brightest the air may get, 15 the same inside smoke.
   Clean air keeps color 4 to 6. Smoke from a blast is brown gray, and the share of it along the line of sight sets the mix. */
const HZ=new Float32Array(16);HZ.set([0,0,-99,6,1,1,1,0,0,0,0,0,1,1,.1,.1]);
for(const k of ['physical','standard','basic'])if(T.ShaderLib[k])T.ShaderLib[k].uniforms.hz={value:HZ};
const LY=W.LY.toFixed(1),FN=`uniform float hz[16];
/* How thick the air is at a point. y: the share of that which is blasting smoke. */
vec2 hazeAt(vec3 p){
 vec3 q=p*vec3(.21,.34,.21);float t=hz[7],w=sin(q.x+1.7*sin(q.y*1.3+t*.16)+1.3*sin(q.z*.9-t*.11))*cos(q.z*1.1+1.5*sin(q.x*.8+t*.07)+q.y);
 float under=step(p.y,-420.),deadend=(1.-smoothstep(1.,9.,p.z))*smoothstep(4.,7.,p.x)*(1.-smoothstep(21.,25.,p.x)),front=mix(hz[11],1.,smoothstep(hz[2]-hz[3],hz[2]+hz[3],p.z+w*2.2));
 float down=smoothstep(8.,26.,p.x)*(1.-deadend);
 float clean=(under*(hz[0]+hz[9]*(down+deadend*.6))+(1.-under)*hz[10])*(1.+.35*w),smoke=under*hz[1]*deadend*front*max(0.,1.+.55*w);
 return vec2(clean+smoke,smoke);}
`;
const PARS=`#ifdef USE_FOG
 uniform vec3 fogColor;varying float vFogDepth;uniform float fogNear;uniform float fogFar;
 ${FN}
#endif`;
const FRAG=`#ifdef USE_FOG
#ifdef STANDARD
if(hz[7]>0.){
 vec3 hv=-vViewPosition;float hD=max(length(hv),.8);hv/=hD;vec3 hw=(vec4(hv,0.)*viewMatrix).xyz;
 // Nine looks along the line of sight, close together near the eye.
 float hs=log(hD/.6)/9.,tau=0.,burnt=0.;vec3 air=vec3(0.);
 for(int i=0;i<9;i++){float t=.6*exp(hs*(float(i)+.5)),d=t*hs;vec2 th=hazeAt(cameraPosition+hw*t);float s=th.x;tau+=s*d;burnt+=th.y*d;
  #if NUM_SPOT_LIGHTS > 0
  vec3 q=hv*t-spotLights[0].position;float r2=dot(q,q);air+=spotLights[0].color*(getSpotAttenuation(spotLights[0].coneCos,spotLights[0].penumbraCos,dot(-q,spotLights[0].direction)/sqrt(r2))*s*d/(r2+1.)*exp(-tau)*hz[12]);
  #endif
 }
 #if NUM_POINT_LIGHTS > 0
 for(int i=0;i<NUM_POINT_LIGHTS;i++){vec3 L=pointLights[i].position;float far=pointLights[i].distance;if(far>0.){float b=dot(L,hv),h=sqrt(max(dot(L,L)-b*b,.12)),win=clamp(1.-h/far,0.,1.);
  if(win>0.){float s=hazeAt(cameraPosition+(vec4(L,0.)*viewMatrix).xyz).x;air+=pointLights[i].color*((atan((hD-b)/h)+atan(b/h))/h*s*win*win*exp(-tau*clamp(b/hD,0.,1.))*hz[13]);}}}
 #endif
 // Light in the air levels off at a ceiling, so it never turns the picture white.
 float keep=exp(-tau),sm=clamp(burnt/max(tau,1e-4)*(1.-exp(-burnt*3.)),0.,1.),top=mix(hz[14],hz[15],sm);vec3 dyed=mix(vec3(hz[4],hz[5],hz[6]),vec3(.86,.67,.47),sm);air=air*.1+mix(hz[8],hz[8]*13.,sm)*(1.-keep);air*=top/(top+max(air.r,max(air.g,air.b)));gl_FragColor.rgb=gl_FragColor.rgb*keep+air*dyed;
}else gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,smoothstep(fogNear,fogFar,vFogDepth));
#else
if(hz[7]>0.&&hz[8]>=0.){float keep=exp(-hazeAt(cameraPosition).x*vFogDepth);gl_FragColor.rgb=gl_FragColor.rgb*keep+hz[8]*(1.-keep)*vec3(hz[4],hz[5],hz[6]);}
gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,smoothstep(fogNear,fogFar,vFogDepth));
#endif
#endif`;
/* A cap lamp has a hot middle and a wide weak edge. It fades slower with distance than a real one, because eyes in the dark open up for what is far and a screen cannot. */
const BEAM='float a=1.-angleCosine;return smoothstep(coneCosine,penumbraCosine,angleCosine)*(.13+.55*smoothstep(.036,.01,a)+.26*exp(-a*9.));';

let was=null,cap=null;const aim={yaw:0,pitch:0,on:0,set:false},shot={t:0,x:1e9,y:0,z:0,yaw:0,pitch:0},hyp=Math.hypot;
/** Turn it on for this visit. Has to run before the first picture is drawn. */
function start(){
 if(was)return;was={p:C.fog_pars_fragment,f:C.fog_fragment,l:C.lights_pars_begin};C.fog_pars_fragment=PARS;C.fog_fragment=FRAG;C.lights_pars_begin=was.l.replace('return smoothstep( coneCosine, penumbraCosine, angleCosine );',BEAM);
 const g=In.gl;if(!g)return;if(!cap){cap=new T.SpotLight('#e9f1ff',0,0,1.12,1,1.25);cap.castShadow=true;const s=cap.shadow;s.mapSize.set(1024,1024);s.camera.near=.45;s.camera.far=46;s.bias=-.0009;s.normalBias=.05;s.radius=1.6;s.focus=.78;s.autoUpdate=false}
 shot.t=0;shot.x=1e9;g.scene.add(cap,cap.target);aim.set=false}
function stop(){if(!was)return;C.fog_pars_fragment=was.p;C.fog_fragment=was.f;C.lights_pars_begin=was.l;was=null;HZ[7]=0;if(cap)cap.parent?.remove(cap,cap.target);if(In.gl)In.gl.sun.shadow.autoUpdate=true}
const turn=(a,b)=>{let d=(b-a)%(2*Math.PI);if(d>Math.PI)d-=2*Math.PI;if(d<-Math.PI)d+=2*Math.PI;return d};
/** The lamp follows the head a moment late, the way a hat does. power 0 is off. */
function lamp(e,dt,power){
 if(!cap)return;const k=aim.set&&dt>0?1-Math.exp(-dt*11):1;aim.yaw+=turn(aim.yaw,e.yaw)*k;aim.pitch+=(e.pitch-aim.pitch)*k;aim.on=dt>0?mix(aim.on,power,1-Math.exp(-dt*14)):power;aim.set=true;
 const y=aim.yaw,p=aim.pitch-.035,c=Math.cos(p),dx=-Math.sin(y)*c,dy=Math.sin(p),dz=-Math.cos(y)*c,rx=Math.cos(y),rz=-Math.sin(y);
 cap.position.set(e.x+rx*.8,e.y+.62,e.z+rz*.8);cap.target.position.set(e.x+dx*26,e.y+.1+dy*26,e.z+dz*26);cap.intensity=aim.on;cap.target.updateMatrixWorld();if(M.uB)M.uB.value.set(dx,dy,dz,power>0?aim.on/power:0);
 // What the lamp throws a shadow of is drawn again only when the lamp has moved, and at most every second frame. The sun's own shadows are left alone meanwhile.
 const g=In.gl,s=cap.shadow,on=power>0&&(g.level>0||g.level<-1);g.sun.shadow.autoUpdate=!(power>0);s.intensity=on?1:0;if(!on&&s.map)return;const q=cap.position;shot.t++;
 if(!s.map||shot.t>1&&(hyp(q.x-shot.x,q.y-shot.y,q.z-shot.z)>.05||Math.abs(turn(shot.yaw,y))+Math.abs(p-shot.pitch)>.04||shot.t>14&&dt>0)){Object.assign(shot,{t:0,x:q.x,y:q.y,z:q.z,yaw:y,pitch:p});s.needsUpdate=true;g.R.shadowMap.needsUpdate=true}}
Object.assign(M,{HZ,hazeOn:start,hazeOff:stop,capLamp:lamp,HAZE:FN,get cap(){return cap}});
})();
