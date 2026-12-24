/* Section 608 practice exam: haze that fills a box, such as vapor on a floor or the ozone high up.
   const h=X.haze({size:[12,1,9],color:'#4f9cc0',tip:'#dff6ff',thick:.17,low:.02,top:.5,grain:.7,drift:.02});
   thick is how dense it is, a foot at a time. low and top are how much of the height the soft edges take. h.fit(w,h,d) changes the size, h.u.gap thins it around one spot:
   x, z, how far it reaches in feet, and how open it is, 0 to 1.
   The light is added up along each line of sight, so it has depth from every side and thin places look thin. */
(function(){
'use strict';
if(typeof THREE==='undefined')return;
const X=window.ExamScenes,Rig=window.Rig,T=THREE;
X.haze=({size=[1,1,1],color='#4f9cc0',tip='#dff6ff',thick=.17,low=.02,top=.5,grain=.7,drift=.02,side=.05}={})=>{
 const u={rigT:Rig.clock,rigA:{value:Rig.noise()[0]},c0:{value:new T.Color(color)},c1:{value:new T.Color(tip)},thick:{value:thick},edge:{value:new T.Vector3(low,top,side)},feel:{value:new T.Vector2(grain,drift)},gap:{value:new T.Vector4(0,0,1,0)}};
 const m=new T.Mesh(new T.BoxGeometry(1,1,1),new T.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,side:T.DoubleSide,
  vertexShader:'varying vec3 p,lo,hi;void main(){vec4 q=modelMatrix*vec4(position,1.);p=q.xyz;lo=(modelMatrix*vec4(-.5,-.5,-.5,1.)).xyz;hi=(modelMatrix*vec4(.5,.5,.5,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*q;}',
  fragmentShader:`uniform float rigT,thick;uniform sampler2D rigA;uniform vec3 c0,c1,edge;uniform vec2 feel;uniform vec4 gap;varying vec3 p,lo,hi;
void main(){vec3 ro=cameraPosition,rd=normalize(p-ro);bool within=all(greaterThan(ro,lo))&&all(lessThan(ro,hi));if(within==gl_FrontFacing)discard;
 vec3 a=(lo-ro)/rd,b=(hi-ro)/rd,mn=min(a,b),mx=max(a,b);float t0=max(max(mn.x,mn.y),max(mn.z,0.)),t1=min(mx.x,min(mx.y,mx.z));if(t1<=t0)discard;
 float dt=(t1-t0)/16.,j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));vec4 o=vec4(0.);
 for(int i=0;i<16;i++){vec3 q=ro+rd*(t0+(float(i)+j)*dt),s=(q-lo)/(hi-lo);
  float n=texture2D(rigA,q.xz*.045+vec2(rigT*feel.y*.4,0.)).b*.55+texture2D(rigA,vec2(q.x*.13-rigT*feel.y,q.z*.13+q.y*.21)).b*.45,w=(n-.5)*feel.x;
  float v=smoothstep(0.,edge.x,s.y)*(1.-smoothstep(1.-edge.y+w*.5,1.,s.y))*smoothstep(0.,edge.z,s.x)*smoothstep(1.,1.-edge.z,s.x)*smoothstep(0.,edge.z,s.z)*smoothstep(1.,1.-edge.z,s.z);
  v*=1.-gap.w*(1.-smoothstep(gap.z*.3,gap.z,length(vec2(q.x-gap.x,(q.z-gap.y)*.16))));
  float e=1.-exp(-v*(1.+w*1.7)*thick*dt);o.rgb+=(1.-o.a)*e*mix(c0,c1,clamp(n*.7+s.y*.4,0.,1.));o.a+=(1.-o.a)*e;}
 if(o.a<.004)discard;gl_FragColor=vec4(o.rgb/o.a,o.a);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`}));
 m.fit=(w,h,d)=>{m.scale.set(Math.max(.001,w),Math.max(.001,h),Math.max(.001,d));return m};m.u=u;m.castShadow=m.receiveShadow=false;m.renderOrder=6;return m.fit(...size)};
})();
