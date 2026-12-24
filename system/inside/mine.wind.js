/* Inside the gold mine, part 9: the air, drawn so you can follow it. Thin streaks run the way the air runs.
   Their color is the wet bulb of the air right there: blue is cool, pale yellow is the design limit, orange is too hot to work in.
   So a better design turns the same streaks bluer. Speeds follow the real ones, squeezed a little so the jet does not blur and the slow air still moves. */
(function(){
'use strict';
const T=typeof THREE==='undefined'?null:THREE,In=window.Inside,W=window.InsideWorlds&&window.InsideWorlds.mine;if(!T||!In||!W)return;
const M=In.mine||(In.mine={zones:{}}),LY=W.LY,PI=Math.PI,clamp=(v,a,b)=>v<a?a:v>b?b:v,mix=(a,b,t)=>a+(b-a)*t,R=i=>M.RND[(i%4096+4096)%4096],mid=x=>W.mid('drift',x),hx=z=>W.mid('heading',z,1);
/* uW: time, how hard the tube blows (0 to 1), how much air walks down the drift (0 to 1), shown or not. uT: wet bulb at the station, wet bulb at the face, smoke per foot, how far out clean air has come. */
const uW={value:new T.Vector4(0,0,1,1)},uT={value:new T.Vector4(65,85,0,99)};
let paint=null;
const mat=()=>paint||(paint=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,uniforms:{uW,uT},vertexShader:`
 attribute vec3 tan;attribute vec4 run;uniform vec4 uW,uT;varying vec3 c;varying float a,s,k;
 vec3 ink(float w){float t=clamp((w-62.)/28.,0.,1.);vec3 q=mix(vec3(.05,.3,1.),vec3(.16,.72,1.),smoothstep(0.,.32,t));q=mix(q,vec3(.86,.9,.66),smoothstep(.36,.68,t));q=mix(q,vec3(1.,.66,.24),smoothstep(.7,.84,t));return mix(q,vec3(1.,.34,.1),smoothstep(.86,1.,t));}
 void main(){vec3 e=cameraPosition-position;float d=length(e),tube=step(1.,run.w),seed=fract(run.w),thin=length(tan),w=max(.07,.0032*d)*(.55+.45*thin);vec3 q=position+normalize(cross(tan,e/d)+1e-5)*run.x*w;
  s=run.x;k=run.y/2.6+seed*7.-uW.x/2.6;c=ink(mix(uT.x,uT.y,run.z));float dirty=uT.z*step(uT.w,position.z)*step(position.z,6.);
  a=thin*mix(uW.z*.45,uW.y,tube)*uW.w*smoothstep(1.2,4.,d)*smoothstep(95.,45.,d)*min(1.,.1/w)*exp(-d*dirty)*(.55+.45*fract(seed*37.));gl_Position=projectionMatrix*viewMatrix*vec4(q,1.);}`,
 fragmentShader:`varying vec3 c;varying float a,s,k;void main(){float q=fract(k)/.62;if(q>1.||a<.004)discard;
  // Soft at both ends and both edges, with a fine line down the middle: a wisp, not a spark.
  float f=smoothstep(0.,.7,q)*smoothstep(1.,.78,q)*(exp(-s*s*4.5)*.3+exp(-s*s*60.)*.42)*(1.-s*s);gl_FragColor=vec4(c*(a*f),1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  }`}));
/** Ribbons along paths. Each path: {p:[[x,y over the floor,z,how warm 0 to 1,feet a second,how strong 1 to 0]...], n: pieces, tube: carried by the tube's fan}.
    The strength rides along as the length of the direction, so it costs nothing extra. */
function ribbons(paths){
 const pos=[],tan=[],run=[],idx=[],v=new T.Vector3(),t=new T.Vector3();paths.forEach((q,j)=>{
  const c=new T.CatmullRomCurve3(q.p.map(p=>new T.Vector3(p[0],p[1]+LY,p[2])),false,'centripetal'),n=q.n,m=q.p.length-1,o=pos.length/3;let tau=0,was=null;
  for(let i=0;i<=n;i++){const u=i/n;c.getPoint(u,v);c.getTangent(u,t);const f=u*m,g=Math.min(m-1,f|0),h=f-g,A=q.p[g],B=q.p[g+1];if(was)tau+=v.distanceTo(was)/mix(A[4],B[4],h);was=was||new T.Vector3();was.copy(v);
   t.multiplyScalar(Math.max(.02,mix(A[5]??1,B[5]??1,h)));for(const s of [-1,1]){pos.push(v.x,v.y,v.z);tan.push(t.x,t.y,t.z);run.push(s,tau,mix(A[3],B[3],h),(q.tube?1:0)+.001+.998*R(j*13+5))}
   if(i<n){const a=o+i*2;idx.push(a,a+1,a+2,a+2,a+1,a+3)}}});
 const g=new T.BufferGeometry();for(const [n,l,s] of [['position',pos,3],['tan',tan,3],['run',run,4]])g.setAttribute(n,new T.Float32BufferAttribute(l,s));g.setIndex(idx);
 const o=new T.Mesh(g,mat());o.frustumCulled=false;o.renderOrder=7;o.userData.keep=true;o.castShadow=false;return o}
/** Feet a second on the screen for a real speed in feet a minute. */
const pace=v=>2.9*Math.pow(Math.max(v,30)/60,.45);
/** Air on its way down the drift, and the part of it the fan pulls into the tube. */
function drift(z,d,o){
 const v=pace(W.windAt(d,o,{},0,LY+5,0,{id:'drift'})),paths=[],F=W.layout(d).fan;
 for(let i=0;i<34;i++){const s=(R(i*7)-.5)*10.6,y=1.6+8.6*R(i*7+1),p=[];for(let x=-74;x<=97;x+=9){const w=(R(i*7+x)-.5)*1.3,q=mid(x)+s*.92+w;p.push([x,y+(R(i*5+x*3)-.5)*1.1,q,W.warmed(x,q),v*(.8+.4*R(i*7+2))])}paths.push({p,n:120})}
 for(let i=0;i<14;i++){const a=R(i*9)*2*PI,r=Math.sqrt(R(i*9+1)),p=[];for(const [x,k] of [[-74,3.6],[-64,3.2],[-56,2.3],[-50,1.25],[F.x-3.2,.82],[F.x+1,.8]])p.push([x,mix(6,9.35,clamp((x+70)/20,0,1))+Math.sin(a)*r*1.8*Math.min(k,2.4),mix(mid(x),F.z,clamp((x+66)/16,0,1))+Math.cos(a)*r*1.8*k,W.warmed(x,mid(x)),x<-55?v:x<-48?v*1.6:v*2.4]);paths.push({p,n:36,tube:true})}
 z.g.add(ribbons(paths))}
/** Out of the tube, against the face, and back out along the walls. */
function deadEnd(z,d,o){
 const st={fan:true},J=W.TUBE,back=pace(o.fpm),paths=[],q0=W.windAt(d,o,st,J.x,LY+J.y,J.z-1,{id:'heading'}),jet=s=>pace(q0*Math.min(1,22/Math.max(s,1)));
 for(let i=0;i<32;i++){const a=(i+R(i*11))*2.39996,r=1.55*Math.sqrt(R(i*11+1)),c=Math.cos(a)*r,s=Math.sin(a)*r,side=c<0?-1:1,p=[],lift=R(i*11+2),out=R(i*11+3);
  p.push([J.x+c,J.y+s,J.z+.6,W.COOL,jet(1)],[J.x+1.2+c*1.2,J.y-1+s*1.15,J.z-10,W.COOL+.05,jet(10)],[J.x+2.6+c*1.9,Math.max(3.4,J.y-2.7+s*1.6),J.z-16.5,W.COOL+.2,jet(17)*.8,.5]);   // faint over the last few feet: the drill pattern is the lesson there
  const b=Math.atan2(s,c),y=clamp(5.9+Math.sin(b)*3.7,3.6,10);p.push([15.4+Math.cos(b)*4.9,Math.sin(b)>0?Math.max(y,9.2):y,-61.2,.85,back*1.7,.1],[hx(-56)+side*(5.2+.5*out),side>0?Math.max(y,4.4):Math.min(y,7),-56,.95,back*1.2,.35]);
  // Back along the walls: over the loader on the right, under the tube on the left. Warm air creeps up as it goes.
  for(let zz=-47,k=0;zz<=-3;zz+=11,k++){const over=side>0&&zz<-10;p.push([hx(zz)+side*(4.5+1.1*out)+(R(i*17+k)-.5)*.7,over?8.4+1.9*lift:side<0?clamp(2.2+4.2*lift+.35*k,1.6,7):clamp(4+4.5*lift,2,10),zz,1,back*(.85+.3*R(i*17+k+9))])}
  p.push([15+side*3,5+3.5*lift,5,1,back],[21,5.4+3.4*lift,11.5+side*1.5,1,back*1.2],[32,6+3.5*lift,14.4+side*3.4,1,back*1.5],[46,6+3.2*lift,14.2+side*4,1,back*1.7]);paths.push({p,n:104,tube:true})}
 z.g.add(ribbons(paths))}
Object.assign(M,{uW,uT,drafts:{drift,deadEnd},ribbons});
})();
