/* Inside the data center: what the eye cannot see. Streaks that follow the air through the hall, and a heat camera.
   Both use the temperatures of the design. The small differences from one server to the next are drawn in, because real racks have them. */
(function(){
'use strict';
const T=typeof THREE==='undefined'?null:THREE,Rig=window.Rig,In=window.Inside,W=window.InsideWorlds&&window.InsideWorlds.data;if(!T||!In||!W||!In.parts.floor)return;
const Z=In.dataZones=In.dataZones||{},HF=W.HF,K=64,hash=In.parts.hash,mix=(a,b,t)=>a+(b-a)*t,clamp=(v,a,b)=>v<a?a:v>b?b:v;

/* ---------- moving air ---------- */
/** The ways air takes through the hall. Each is a list of [x,y,z,heat], heat 0 as it leaves the floor and 1 behind the servers.
    With open aisles some hot air slips back over the racks. How much comes from the design: it is what makes the air at the servers warmer than the air from the floor. */
function ways(d,o){
 const list=[],back=d.wrap?0:clamp((o.inlet-d.supply)/Math.max(1,o.hot-d.supply),0,.9),at=[-24,-14.4,-4.8,4.8,14.4,24];
 W.COLD.forEach((c,q)=>[-1,1].forEach(s=>{for(let i=0;i<14;i++){
  const n=q*40+(s>0?20:0)+i,x=(i-6.5)*3.05+(hash(n,1)-.5)*2.2,h=.7+hash(n,2)*5.6,j=x+(hash(n,3)-.5)*.8,e=Math.abs(x)<5?(hash(n,4)<.5?-1:1):Math.sign(x),hot=c+s*7.7,cz=at.reduce((a,b)=>Math.abs(b-hot)<Math.abs(a-hot)?b:a),up=HF+11+hash(n,5)*2.4,w=back*.5;
  list.push([[x,HF-1,c+s*(.6+hash(n,6)*.8),0],[x,HF+h*.5,c+s*1.05,w*.5],[j,HF+h,c+s*2.1,w],[j,HF+h+.05,c+s*5.9,1],[j+e*.4,HF+h+(8-h)*.45,hot,1],[j+e*2.4,HF+9.8,hot+(hash(n,7)-.5)*1.5,1],[mix(j,e*36,.45),up,mix(hot,cz,.5),1],[e*35,up,cz+(hash(n,8)-.5)*3,1],[e*41,HF+10.2,cz,1],[e*42,HF+7.1,cz,1]]);
  if(hash(n,9)<back*1.6)list.push([[j,HF+6-hash(n,2)*2,c+s*5.9,1],[j+.3,HF+7,c+s*7.1,1],[j+.5,HF+8.5,c+s*5.2,.9],[j+.6,HF+8.4,c+s*3,.75],[j+.5,HF+6.7,c+s*1.4,.55],[j+.4,HF+5.6,c+s*2.2,.5]])}}));return list}
const VERT=`attribute vec4 seed;uniform sampler2D path;uniform float t,show;varying float a,h,v;
 vec4 P(float s){float x=clamp(s,0.,1.)*${K-1}.,i=floor(x);int r=int(seed.x);return mix(texelFetch(path,ivec2(int(i),r),0),texelFetch(path,ivec2(int(min(i+1.,${K-1}.)),r),0),x-i);}
 void main(){float s=fract(seed.y+t*seed.w/seed.z)*1.08-.02+(uv.x-1.)*4.2/seed.z;vec4 p=P(s),q=P(s+.01);h=p.w;vec4 e=viewMatrix*vec4(p.xyz,1.),f=viewMatrix*vec4(q.xyz,1.);vec2 g=f.xy/max(.1,-f.z)-e.xy/max(.1,-e.z);g=length(g)>1e-6?normalize(g):vec2(1.,0.);
 e.xy+=vec2(-g.y,g.x)*(uv.y-.5)*max(.075,-e.z*.0042);v=uv.y*2.-1.;a=uv.x*uv.x*smoothstep(0.,.03,s)*smoothstep(1.,.97,s)*show*smoothstep(.6,2.,-e.z);gl_Position=projectionMatrix*e;}`,
 FRAG=`varying float a,h,v;void main(){float k=a*(1.-v*v);if(k<.004)discard;gl_FragColor=vec4(mix(vec3(.12,.55,1.),vec3(1.,.27,.05),smoothstep(0.,1.,h))*2.1*k,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`;
Z.air={key:(d,o)=>[d.wrap,Math.round((o.inlet-d.supply)/3)].join(),make(z,d,o){
 const L=ways(d,o),px=new Float32Array(K*L.length*4),len=[];
 L.forEach((w,r)=>{const c=new T.CatmullRomCurve3(w.map(p=>new T.Vector3(p[0],p[1],p[2])),false,'centripetal'),n=w.length-1;len.push(c.getLength());for(let i=0;i<K;i++){const u=i/(K-1),t=c.getUtoTmapping(u),p=c.getPoint(t),j=Math.min(n-1,Math.floor(t*n)),k=(r*K+i)*4;px[k]=p.x;px[k+1]=p.y;px[k+2]=p.z;px[k+3]=mix(w[j][3],w[j+1][3],t*n-j)}});
 const tex=new T.DataTexture(px,K,L.length,T.RGBAFormat,T.FloatType);tex.needsUpdate=true;const each=9,b=new T.PlaneGeometry(1,1,6,1),g=new T.InstancedBufferGeometry(),S=new Float32Array(L.length*each*4);g.index=b.index;g.attributes.position=b.attributes.position;g.attributes.uv=b.attributes.uv;
 for(let i=0;i<L.length*each;i++){const r=i%L.length;S.set([r,((i/L.length|0)+hash(i,31)*.8)/each,len[r],6+hash(i,32)*2],i*4)}g.setAttribute('seed',new T.InstancedBufferAttribute(S,4));g.instanceCount=L.length*each;
 const u={path:{value:tex},t:{value:20},show:{value:0}},m=new T.Mesh(g,new T.ShaderMaterial({uniforms:u,vertexShader:VERT,fragmentShader:FRAG,transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide}));m.frustumCulled=false;m.layers.set(1);m.userData.keep=true;m.visible=false;m.renderOrder=5;z.g.add(m);
 let go=1;z.tick(dt=>{const s=z.N.st,want=s.air?1:0;go+=((s.still?0:1)-go)*Math.min(1,dt*1.5);u.t.value+=dt*go;u.show.value+=(want-u.show.value)*(dt>0?Math.min(1,dt*4):1);m.visible=u.show.value>.01})}};

/* ---------- the heat camera ---------- */
const U={supply:{value:75},inlet:{value:80},hot:{value:100},mixed:{value:90},lo:{value:70},hi:{value:110},gap:{value:new T.Vector4(0,0,0,0)}};
/** Surface temperature in the hall, worked out from where a surface is. pointed() does a short version of the same sum for the number in the middle. */
const heatMat=new T.ShaderMaterial({uniforms:U,side:T.DoubleSide,vertexShader:`varying vec3 w,n;void main(){vec4 p=vec4(position,1.);vec3 m=normal;
 #ifdef USE_INSTANCING
 p=instanceMatrix*p;m=mat3(instanceMatrix)*m;
 #endif
 p=modelMatrix*p;w=p.xyz;n=mat3(modelMatrix)*m;gl_Position=projectionMatrix*viewMatrix*p;}`,
 fragmentShader:`varying vec3 w,n;uniform float supply,inlet,hot,mixed,lo,hi;uniform vec4 gap;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
 void main(){vec3 m=normalize(n);if(!gl_FrontFacing)m=-m;float y=w.y-${HF.toFixed(2)},a=abs(mod(w.z+8.,16.)-8.),in1=smoothstep(24.6,22.6,abs(w.x))*smoothstep(31.,29.,abs(w.z));
 float cold=mix(supply,inlet,smoothstep(.1,4.5,y)),t=mix(cold,hot,smoothstep(2.5,5.6,a));vec2 id=vec2(floor(w.x/2.7+.5),floor(y/.583))+floor((w.z+30.)/8.)*7.;float r=h(id),rk=step(2.1,a)*step(a,5.95)*step(0.,y)*step(y,7.05);
 t+=rk*(step(4.8,a)*(r-.35)*13.+step(a,3.2)*(r-.4)*3.5);t=mix(mixed+smoothstep(7.,16.,y)*1.5,t,in1*(1.-smoothstep(7.,8.4,y)));
 float side=smoothstep(38.,40.,abs(w.x));t=mix(t,mix(supply,mixed,smoothstep(1.2,5.6,y)),side);if(m.y>.8&&y<.3)t=mix(t,mix(supply,t,.55),1.-in1*step(a,2.4));
 vec3 g=(w-gap.xyz)*vec3(.8,.75,.42);t+=gap.w*(hot-inlet)*.95*exp(-dot(g,g));
 float k=clamp((t-lo)/(hi-lo),0.,1.);vec3 c=vec3(sqrt(k),k*k*k,max(0.,sin(6.2832*k)))*.96+.02;vec3 v=normalize(cameraPosition-w);c*=.8+.2*dot(m,normalize(vec3(.35,.85,.4)));c*=1.-.32*pow(1.-abs(dot(m,v)),3.);gl_FragColor=vec4(c,1.);}`});
/** The air temperature where the visitor points: walk along the look until something solid is there. */
function pointed(N){
 const e=N.walk.eye,c=Math.cos(e.pitch),d=[-Math.sin(e.yaw)*c,Math.sin(e.pitch),-Math.cos(e.yaw)*c],R=N.o,g=N.d;for(let s=.6;s<90;s+=.3){const x=e.x+d[0]*s,y=e.y+d[1]*s-HF,z=e.z+d[2]*s,a=Math.abs(((z+8)%16+16)%16-8);
  if(y<0)return a<2.4&&Math.abs(x)<23?g.supply:Math.abs(z)<30?mix(g.supply,U.mixed.value,.55):null;if(y>16||Math.abs(z)>30)return U.mixed.value+1;if(Math.abs(x)>40)return y<3?g.supply:U.mixed.value;if(Math.abs(x)<23&&y<7&&a>2.2&&a<5.8)return a>4?R.hot:R.inlet}return null}
function heat(N,on){
 const st=N.st;st.heat=on;const o=N.o,d=N.d;let e=In.box.querySelector('.in-scale');if(!on){N.over=null;e?.remove();N.shade=true;return}
 U.supply.value=d.supply;U.inlet.value=o.inlet;U.hot.value=o.hot;U.mixed.value=W.airAt(d,o,30,8,0,{id:'hall'});U.lo.value=d.supply-7;U.hi.value=o.hot+9;const g=N.walk.place.thing.gap;U.gap.value.set(...(g?g.at:[0,0,0]),st.gap?1:0);N.over=heatMat;
 if(!e){e=document.createElement('div');e.className='in-scale';In.box.querySelector('.in-free').append(e)}e.innerHTML=`<b>${Math.round(U.hi.value)}°F</b><i></i><b>${Math.round(U.lo.value)}°F</b>`}
In.dataSight={
 tools:[{id:'air',when:N=>!!N.room&&N.room.id==='hall',name:()=>'See the air',on:N=>!!N.st.air,press(N){N.st.air=!N.st.air;if(N.st.air&&N.st.heat)heat(N,false);if(N.st.air)N.walk.say(N.d.wrap?'Blue streaks leave the floor, turn orange behind the servers, and go back to the air handlers along the ceiling.':'Blue streaks leave the floor and turn orange behind the servers. With open aisles, some hot air slips back over the racks.')}},
  {id:'heat',when:N=>!!N.room&&N.room.id==='hall',name:()=>'Heat camera',on:N=>!!N.st.heat,press(N){if(!N.st.heat&&N.st.air)N.st.air=false;heat(N,!N.st.heat);if(N.st.heat)N.walk.say(`Heat camera on. The fronts of the servers are near ${Math.round(N.o.inlet)} degrees and the backs near ${Math.round(N.o.hot)}.`)}}],
 /** Run again when the design or the state changed. */
 again(N){if(N.st.heat)heat(N,true)},leave(N){if(N.st.heat)heat(N,false)},
 meters(N){if(!N.st.heat)return[];const t=pointed(N);return t===null?[]:[['Where you look',Math.round(t)+'°F',t>N.o.inlet+6?'warm':'cold']]}};
})();
