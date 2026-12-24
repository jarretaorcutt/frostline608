/* The rig, part 6: things that move inside and through the machines.

   const f=Rig.flow(geometry,{t0:170,t1:110,q0:1,q1:0,speed:1});    refrigerant inside a pipe. The geometry is a form.tube, a little thinner than the pipe.
   f.set({t0,t1,q0,q1,speed});         temperatures in °F at both ends, and quality: 1 all vapor, 0 all liquid, between is a boiling mix
   f.set({tm,sa,sb});                  in a coil: the one temperature it holds while it changes state, and where along the run (0 to 1) that starts and ends
   Rig.heat(temp)                      the color for a temperature, the same everywhere: deep blue cold, pale aqua at room temperature, red hot
   Rig.breeze({from,to,wide,high,t0,t1,n})   moving air, as wide soft veils that change color as the air warms or cools. set({speed,t0,t1})
                                             Near room temperature air is nearly white. damp:0..1 makes it whiter still, for air full of water
   Rig.puff({at,color,n,rise})         smoke or bubbles that rise from one point

   Everything here is lit by itself, so it glows a little and reads through glass. Color carries temperature and texture carries state, so it does not depend on color alone. */
(function(){
'use strict';
const T=THREE,Rig=window.Rig,V=Rig.V,U=Rig.clock;
const STOPS=[[0,'#5a3dff'],[25,'#2f62ff'],[45,'#1f9dff'],[60,'#3fd0f5'],[75,'#98e2da'],[95,'#ffd27a'],[115,'#ff9a3d'],[145,'#ff5a2b'],[180,'#ff2a1f'],[230,'#ff2050']].map(([t,c])=>[t,new T.Color(c)]);
const heat=(t,to=new T.Color())=>{if(t<=STOPS[0][0])return to.copy(STOPS[0][1]);for(let i=1;i<STOPS.length;i++)if(t<=STOPS[i][0]){const [a,c]=STOPS[i-1],[b,d]=STOPS[i];return to.copy(c).lerp(d,(t-a)/(b-a))}return to.copy(STOPS.at(-1)[1])};
const strip=(()=>{let t=null;return()=>{if(t)return t;const n=256,d=new Uint8Array(n*4),c=new T.Color();for(let i=0;i<n;i++){heat(i/(n-1)*230,c);const s=[c.r,c.g,c.b];for(let k=0;k<3;k++)d[i*4+k]=Math.round(Math.min(1,s[k])*255);d[i*4+3]=255}t=new T.DataTexture(d,n,1);t.minFilter=t.magFilter=T.LinearFilter;t.needsUpdate=true;return t}})();

/** Two small pictures the shaders read instead of working things out dot by dot, made once in the page.
    soft: red and green are two slow clouds that tile. spots: round bubbles, 12 along and 6 around. Red the bright rim, green the window mirrored in it, blue the round itself, alpha a number of its own for each one. */
const once=f=>{let t=null;return()=>t||(t=f())},soft=once(()=>{const N=128,d=new Uint8Array(N*N*4),cloud=(seed,list)=>{const G=list.map(([p,k],i)=>{const r=Rig.rng(seed+i);return[p,k,Float32Array.from({length:p*p},r)]}),h=new Float32Array(N*N),e=t=>t*t*(3-2*t);let lo=9,hi=-9;for(let y=0;y<N;y++)for(let x=0;x<N;x++){let v=0;for(const [p,k,g] of G){const a=x/N*p,b=y/N*p,i=a|0,j=b|0,u=e(a-i),w=e(b-j),q=(m,n)=>g[(n%p)*p+m%p];v+=k*((q(i,j)*(1-u)+q(i+1,j)*u)*(1-w)+(q(i,j+1)*(1-u)+q(i+1,j+1)*u)*w)}h[y*N+x]=v;lo=Math.min(lo,v);hi=Math.max(hi,v)}return h.map(v=>(v-lo)/(hi-lo))},A=cloud(4,[[4,1],[9,.6],[21,.35]]),B=cloud(31,[[7,1],[16,.7],[32,.4]]);for(let i=0;i<N*N;i++)d.set([A[i]*255,B[i]*255,0,255],i*4);
 const t=new T.DataTexture(d,N,N);t.wrapS=t.wrapT=T.RepeatWrapping;t.minFilter=t.magFilter=T.LinearFilter;t.needsUpdate=true;return t}),
spots=once(()=>{const X=512,Y=256,d=new Uint8Array(X*Y*4),r=Rig.rng(17),C=Array.from({length:72},()=>[r(),r()-.5,r()-.5,.15+.28*r()]),ss=(a,b,v)=>{v=Math.max(0,Math.min(1,(v-a)/(b-a)));return v*v*(3-2*v)};for(let y=0;y<Y;y++)for(let x=0;x<X;x++){const a=x/X*12,b=y/Y*6,[id,ox,oy,s]=C[(b|0)*12+(a|0)],fx=(a%1-.5-ox*(1-2*s))/s,fy=(b%1-.5-oy*(1-2*s))/s,l=Math.hypot(fx,fy);d.set([255*ss(.5,.86,l)*(1-ss(.90,1,l)),255*(1-ss(.05,.36,Math.hypot(fx+.3,fy-.32))),255*(1-ss(.9,1,l)),255*id],(y*X+x)*4)}
 const t=new T.DataTexture(d,X,Y);t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapNearestFilter;t.generateMipmaps=true;t.needsUpdate=true;return t});
const END='\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}',box=new T.Vector2();
/** Dots on the screen for each unit at arm's length, so soft dots keep their real size in any window. The material needs a uniform vh. */
Rig.dots=(m,u)=>{m.onBeforeRender=r=>{const t=r.getRenderTarget();u.vh.value=t?t.height:r.getDrawingBufferSize(box).y;m.material.uniformsNeedUpdate=true};return m};

/* ---------- refrigerant ---------- */
/* L is the length of the run in the same units as uv.x. Liquid is a solid bright body with slow streaks. Vapor is thin, with quick sparks. A mix is liquid full of bubbles. */
/* The pipe is drawn as if you could look into it. For every dot of the picture the line of sight is followed through the round inside of the tube:
   liquid lies at the bottom, clear and full of color, and its top is a bright line. Vapor is the hollow part above it, dark in the middle, with thin wisps that run by.
   Seen from far off a pipe is only a few dots wide and single bubbles would blur to nothing. There the bubbles run together into long white ones, as they do in a real coil, so boiling can be told from dry vapor across the room.
   So the level tells how much of it is still liquid, by weight. In a pipe that stands up there is no level, and the liquid climbs the wall in patches.
   Bubbles are only ever inside liquid. Where vapor turns back to liquid there are no bubbles, but beads on the bare wall. */
const FLOWF=`uniform sampler2D ramp,soft,spots;uniform float L,t0,t1,q0,q1,dir,a,R,flat0,lit,tm,sa,sb,ph,beat;varying vec2 u;varying vec3 n,e,w;
void main(){
 float s=clamp(u.x/L,0.,1.),t=mix(t0,t1,s);
 // Boiling and condensing happen in the middle of a coil, with a little sensible heat at each end.
 float q=clamp(mix(q0,q1,flat0>.5?smoothstep(.06,.9,s):s),0.,1.),end=-1.;
 // With tm set, the change of state runs from sa to sb and holds that one temperature. Past sb the refrigerant warms or cools again.
 if(tm>-900.){q=clamp(mix(q0,q1,clamp((s-sa)/max(.001,sb-sa),0.,1.)),0.,1.);t=s<sa?mix(t0,tm,s/max(.001,sa)):s>sb?mix(tm,t1,(s-sb)/max(.001,1.-sb)):tm;float at=dir<0.?sa:sb,qe=dir<0.?q0:q1;if(at>.015&&at<.985&&(qe<.03||qe>.97))end=abs(u.x-at*L)/R;}
 vec3 c=texture2D(ramp,vec2(clamp(t/230.,.002,.998),.5)).rgb;
 float x=u.x/R,liq=1.-q,px=fwidth(x),near=1.-smoothstep(.10,.30,px),far=smoothstep(.10,.18,px),mixd=smoothstep(0.,.03,liq)*smoothstep(0.,.02,q);
 // The line of sight, seen in the round of the pipe. b: how squarely it meets the wall. The way through is 2b long.
 vec3 A=normalize(w),N=n-A*dot(n,A),D=-normalize(e),up=viewMatrix[1].xyz;N=normalize(N);D-=A*dot(D,A);D/=max(length(D),.05);float b=clamp(-dot(N,D),0.,1.),steep=smoothstep(.55,.92,abs(dot(A,up)));up-=A*dot(up,A);
 vec2 slow=texture2D(soft,vec2(x*.021-ph*.021,u.y*2.+.13)).rg;float fast=texture2D(soft,vec2(x*.019-ph*.057,u.y+.51)).r;
 // Height on the wall, -1 to 1, and where the top of the liquid is
 float hi=mix(dot(N,up),(slow.r-.5)*2.2+(slow.g-.5)*1.1,steep),dh=dot(D,up)*(1.-steep),lev=mix(-1.16,1.16,liq)+(slow.r-.5)*.62*mixd*(1.-steep*.7),aa=max(fwidth(hi),.03),wet=1.-smoothstep(lev-aa,lev+aa,hi);
 float cut=(lev-hi)/(abs(dh)<.001?.001:dh),way=2.*b,deep=mix(cut>0.&&cut<way&&dh<0.?way-cut:0.,cut>0.&&dh>0.?min(cut,way):way,wet),top=(1.-wet)*step(0.,cut)*step(cut,way)*step(dh,0.);
 // Liquid: the longer the way through it, the fuller the color. Slow soft bands show how fast it moves.
 vec3 full=mix(c*c*.42+c*.06,c*.88,smoothstep(0.,1.7,deep))*(.80-.20*far+(.40+.32*far)*slow.r)+c*.14*b*b*b*b;
 // Vapor: the wall takes a tint, the middle stays dark, and wisps run by three times as fast.
 float wisp=smoothstep(.42,.90,fast);vec3 thin=c*(.10+.46*(1.-b)*(1.-b)+(.42+.5*far)*wisp*(.35+.65*b))+vec3(.03+.05*far)*wisp;
 vec3 col=mix(thin,full,max(wet,top*(.55+.3*smoothstep(0.,1.,deep))));
 // The top of the liquid
 float line=(hi-lev)/(.13+aa*1.6);line=max(0.,1.-line*line);col+=mix(c,vec3(1.),.5)*mixd*(line*line*.55*(1.-steep*.6)*(1.-.75*far)+top*.06);
 // A pipe with one state in it, or one too far off for single bubbles, skips this.
 // Which way it runs counts: a heat pump sends it through the same coil backward, and what boiled there now condenses.
 {float boil=step(0.,(q1-q0)*dir),on=near*mixd;vec2 p=vec2((x-ph*mix(.35,1.,boil))*.0796,u.y),gx=dFdx(p),gy=dFdy(p);if(on>.004){vec4 g=textureGrad(spots,p,gx,gy),k=textureGrad(spots,p*2.+vec2(.31,0.),gx*2.,gy*2.);
  float in1=wet*on*boil*smoothstep(-.02,.10,lev-hi+steep),in2=(1.-wet)*on*(1.-boil);vec2 have=vec2(step(g.a,.2+.8*smoothstep(0.,.35,q)),step(k.a,.12+.7*smoothstep(0.,.2,q)))*in1;float bead=step(k.a,.15+.7*smoothstep(0.,.25,liq))*in2;
  // Bubbles let you look through to the back of the pipe. Beads are small lenses of liquid.
  col=mix(col,thin*.8+c*.34+vec3(.03),min(1.,g.b*have.x+k.b*have.y)*.62);col+=mix(c,vec3(1.),.4)*(g.r*have.x+k.r*have.y)*.62+vec3(.8)*(g.g*have.x+k.g*have.y);
  col=mix(col,c*(.62+.5*k.r),k.b*bead*.85)+vec3(.95)*k.g*bead;}
  // From far off: long white bubbles, round in front and thin behind, each of its own length. So they show the way too.
  if(far*boil*mixd*wet>.004){float X=(x-ph)*(px<.5?.2:.08),f=fract(X),f1=dir<0.?1.-f:f,l=.34+.46*fract(sin(floor(X)*12.9898)*43758.5);col=mix(col,c*.38+vec3(.66),far*boil*mixd*wet*smoothstep(0.,l,f1)*(1.-smoothstep(l,l+.12,f1))*.92);}}
 // A window high up in the room, mirrored in the wet wall
 col+=vec3(.10,.115,.125)*smoothstep(.62,.80,dot(N,normalize(vec3(-.25,.86,.45))))*(.4+.6*wet);
 // The last drop, or the place where the last vapor has gone
 if(end>=0.)col+=mix(c,vec3(1.),.72)*(pow(max(0.,1.-end*.5),2.)*(1.+.35*beat)+.10*max(0.,1.-end*.22));
 gl_FragColor=vec4(col*1.22*lit,a);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`;
/** Which way the pipe runs at every corner of its skin. A geometry that is no form.tube gets one straight answer, along its longest side. */
function lay(geo){if(geo.attributes.way)return;const S=geo.userData.path,uv=geo.attributes.uv,n=uv.count,w=new Float32Array(n*3);if(S?.length>1){let m=1;while(m<n&&uv.getY(m)>uv.getY(m-1))m++;for(let i=0;i<n;i++){const r=Math.floor(i/m),k=r<S.length?r:i<(n+S.length*m)/2?0:S.length-1;S[k].t.toArray(w,i*3)}}
 else{geo.computeBoundingBox();const d=geo.boundingBox.getSize(V(0,0,0)).toArray(),k=d.indexOf(Math.max(...d));for(let i=0;i<n;i++)w[i*3+k]=1}geo.setAttribute('way',new T.BufferAttribute(w,3))}
Rig.flow=(geo,o={})=>{
 lay(geo);
 const u={ramp:{value:strip()},soft:{value:soft()},spots:{value:spots()},ph:{value:0},beat:{value:0},L:{value:o.length||geo.userData.length||1},t0:{value:90},t1:{value:90},q0:{value:1},q1:{value:1},dir:{value:1},a:{value:1},R:{value:o.r||.3},flat0:{value:o.coil?1:0},lit:{value:1},tm:{value:-999},sa:{value:0},sb:{value:1}};let go=1,was=null;
 const m=new T.Mesh(geo,new T.ShaderMaterial({uniforms:u,transparent:false,vertexShader:'attribute vec3 way;varying vec2 u;varying vec3 n,e,w;void main(){u=uv;vec4 p=modelViewMatrix*vec4(position,1.);e=-p.xyz;n=normalMatrix*normal;w=mat3(modelViewMatrix)*way;gl_Position=projectionMatrix*p;}',fragmentShader:FLOWF}));
 m.userData={keep:true,flow:true,ghost:true,loose:true};m.raycast=()=>{};
 // How far it has moved, added up as it goes, so a change of speed never makes it jump. Vapor takes far more room than the liquid it came from, so it runs faster.
 m.onBeforeRender=()=>{const t=U.value;if(was!==t){u.ph.value=((was===null?t*go*5:u.ph.value+(t-was)*go*5)%4000+4000)%4000;was=t;u.beat.value=Math.sin(t*3)}m.material.uniformsNeedUpdate=true};
 m.set=v=>{for(const k of ['t0','t1','q0','q1','tm','sa','sb'])if(v[k]!==undefined)u[k].value=v[k];if(v.speed!==undefined){go=v.speed;u.dir.value=go<0?-1:1}if(v.lit!==undefined)u.lit.value=v.lit;return m};return m.set(o)};

/* ---------- moving air ---------- */
Rig.breeze=(o={})=>{
 const {from=[0,0,0],to=[0,3,0],wide=2,high=2,via=[],size=.085}=o,n=Math.max(3,Math.ceil((o.n||14)*.5)),rnd=Rig.rng(o.seed||5),a=V(...from),b=V(...to),pts=[a,...via.map(p=>V(...p)),b],curve=new T.CatmullRomCurve3(pts,false,'centripetal');
 const S=46,pos=[],nxt=[],data=[],idx=[],F=[];
 /* Which way is sideways at each point. Where a path turns steep that answer used to jump, and every ribbon kinked. So on those paths the first direction is carried along, and turned slowly to end where it would have. */
 {let kinds=0;for(let i=0;i<=S;i++){const p=curve.getPoint(i/S),t=curve.getTangent(i/S),steep=Math.abs(t.y)>.8;kinds|=steep?1:2;F.push({p,t,side:steep?V(1,0,0):V(0,1,0).cross(t).normalize()})}
  if(kinds===3){const flat=(v,t)=>v.addScaledVector(t,-v.dot(t)).normalize(),c=F[0].side.clone(),got=F.map(f=>flat(c,f.t).clone()),e=F[S].t,w=flat(F[S].side.clone(),e);let q=Math.atan2(got[S].clone().cross(w).dot(e),got[S].dot(w));if(q>Math.PI/2)q-=Math.PI;if(q<-Math.PI/2)q+=Math.PI;
   F.forEach((f,i)=>{const s=i/S;f.side=got[i].applyAxisAngle(f.t,q*s*s*(3-2*s))})}
  for(const f of F)f.up=f.t.clone().cross(f.side).normalize()}
 for(let k=0;k<n;k++){const oy=(rnd()-.5)*high,ox=(rnd()-.5)*wide,ph=rnd(),am=.03+rnd()*.05,fr=1.5+rnd()*2,at=pos.length/3,P=[];
  for(let i=0;i<=S;i++){const s=i/S,{p,side,up}=F[i],taper=typeof o.shape==='function'?o.shape(s):1;P.push(p.clone().addScaledVector(side,(ox+Math.sin(s*6*fr+k)*am)*taper).addScaledVector(up,(oy+Math.cos(s*5*fr+k*2)*am)*taper))}
  // The length of `way` tells how tight the bend is: 1 when the veil has room to turn, less when it is wider than the bend and would fold over itself.
  const fat=.7+.5*((k*7)%5)/5;for(let i=0;i<=S;i++){const p=P[i],q=P[Math.min(S,i+2)],r=P[Math.max(0,i-2)],w=q.clone().sub(r),far=w.length(),bend=i&&i<S?q.clone().sub(p).angleTo(p.clone().sub(r)):0,room=Math.max(.05,Math.min(1,far/2/Math.max(1e-4,bend)/(size*4*fat*(.55+1.05*i/S))));w.multiplyScalar(room/Math.max(1e-6,far));for(const e of [-1,1]){pos.push(p.x,p.y,p.z);nxt.push(w.x,w.y,w.z);data.push(i/S,e,ph,fat)}if(i<S){const c=at+i*2;idx.push(c,c+1,c+2,c+1,c+3,c+2)}}}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('way',new T.Float32BufferAttribute(nxt,3));g.setAttribute('d',new T.Float32BufferAttribute(data,4));g.setIndex(idx);
 const u={ramp:{value:strip()},soft:{value:soft()},rigT:U,t0:{value:80},t1:{value:80},go:{value:1},a:{value:o.alpha??.75},w:{value:size},turn:{value:o.turn??.5},damp:{value:o.damp??0},run:{value:curve.getLength()/size/300}};
 const m=new T.Mesh(g,new T.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,
  vertexShader:`attribute vec3 way;attribute vec4 d;uniform float w,t0,t1,turn,damp,go;uniform sampler2D ramp;varying vec4 k,c;void main(){k=d;float T=mix(t0,t1,smoothstep(turn-.18,turn+.18,d.x));
   c=vec4(mix(vec3(.74,.84,.88),texture2D(ramp,vec2(clamp(T/230.,.002,.998),.5)).rgb,(.22+.66*(T<74.?smoothstep(3.,18.,74.-T):smoothstep(3.,30.,T-74.)))*(1.-.75*damp)),smoothstep(0.,.22,d.x)*(1.-smoothstep(.56,1.,d.x))*step(.01,go));vec4 p=modelViewMatrix*vec4(position,1.);vec3 t=normalize((modelViewMatrix*vec4(way,0.)).xyz),s=cross(t,normalize(p.xyz));float side=length(s);s/=max(side,1e-4);
   // Air that comes straight at you has no side to show, so it thins out there.
   float room=length(way);c.a*=smoothstep(.10,.50,side)*(.2+.8*smoothstep(.1,.8,room));p.xyz+=s*d.y*w*4.*d.w*(.55+1.05*d.x)*(.35+.65*room);gl_Position=projectionMatrix*p;}`,
  /* A veil and not a wire: wide, thin at both sides, denser here and there where the flow bunches up. The bunches travel with a round front and a long tail, so they show the way and the speed.
     Warm and cold air take their color, cold air sooner: supply air at 55°F has to look cold at one glance. Air near room temperature stays almost white, the way haze looks. */
  fragmentShader:`uniform sampler2D soft;uniform float rigT,go,a,run;varying vec4 k,c;
  void main(){float s=fract(k.x*1.35-rigT*go*.42*k.w-k.z),tail=.16+.84*smoothstep(0.,.62,s)*(1.-smoothstep(.70,1.,s)),e=1.-k.y*k.y;
   float n=texture2D(soft,vec2(k.x*run-rigT*go*.42*k.w*run*.74+k.z*3.1,k.y*.11+k.z*7.3)).r,m=texture2D(soft,vec2(k.x*run*1.4-rigT*go*.42*k.w*run*1.04+k.z,k.y*.14+k.z*2.7)).g,body=e*(.16*e+1.15*smoothstep(.36,.74,n*.55+m*.45));
   gl_FragColor=vec4(c.rgb,a*tail*body*c.a*.80);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
   gl_FragColor.rgb*=gl_FragColor.a;gl_FragColor.a*=.62;
  }`}));
 m.userData={keep:true,flow:true,ghost:true,loose:true,shell:true};m.raycast=()=>{};m.renderOrder=7;m.frustumCulled=false;
 m.set=v=>{for(const k of ['t0','t1','turn'])if(v[k]!==undefined)u[k].value=v[k];if(v.speed!==undefined)u.go.value=v.speed;if(v.alpha!==undefined)u.a.value=v.alpha;if(v.damp!==undefined)u.damp.value=v.damp;return m};return m.set(o)};

/* ---------- smoke, steam and bubbles ---------- */
Rig.puff=(o={})=>{
 const {at=[0,0,0],n=40,rise=1.6,wide=.5,size=.18,color='#cfe0ea',life=2.4}=o,rnd=Rig.rng(o.seed||9),pos=new Float32Array(n*3),d=new Float32Array(n*4);for(let i=0;i<n;i++){pos.set(at,i*3);d.set([rnd(),rnd()*6.28,.4+rnd()*.6,.6+rnd()*.8],i*4)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('d',new T.BufferAttribute(d,4));const u={rigT:U,rise:{value:rise},wide:{value:wide},vh:{value:800},rigA:{value:Rig.noise()[0]},size:{value:size},c:{value:new T.Color(color)},a:{value:o.alpha??.35},go:{value:1},life:{value:life}};
 const m=new T.Points(g,new T.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,vertexShader:'attribute vec4 d;uniform float rigT,rise,wide,size,life,go,vh;varying float k;varying vec2 r2;void main(){r2=vec2(cos(d.y*3.),sin(d.y*3.));k=fract(rigT/life*d.w+d.x);vec3 p=position+vec3(cos(d.y+k*2.)*wide*k*d.z,k*rise,sin(d.y+k*2.)*wide*k*d.z);vec4 q=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*q;gl_PointSize=go*size*(.4+k*1.2)*projectionMatrix[1][1]*vh*.75/-q.z;}',
  // Smoke: a ragged ball, lighter on top and darker below. A bubble: a clear middle, a bright rim, and a window mirrored in it.
  fragmentShader:o.bubble?`uniform vec3 c;uniform float a;varying float k;varying vec2 r2;void main(){vec2 p=gl_PointCoord*2.-1.;float r=length(p);if(r>1.)discard;float rim=smoothstep(.55,.90,r)*(1.-smoothstep(.93,1.,r)),hi=smoothstep(.34,.06,length(p-vec2(-.32,-.36))),low=smoothstep(.5,.1,length(p-vec2(.30,.42)))*.35;
   gl_FragColor=vec4(c*(.45+.55*smoothstep(.7,-.9,p.y))+hi,a*clamp(rim*.85+hi+low+.07,0.,1.)*smoothstep(0.,.12,k)*(1.-smoothstep(.86,1.,k)));${END}`
  :`uniform sampler2D rigA;uniform vec3 c;uniform float a;varying float k;varying vec2 r2;void main(){vec2 p=gl_PointCoord*2.-1.;float r=length(p);if(r>1.)discard;vec2 q=vec2(p.x*r2.x-p.y*r2.y,p.x*r2.y+p.y*r2.x);float n=texture2D(rigA,q*.15+r2*1.7+k*.12).b*.65+texture2D(rigA,q*.36-r2).b*.35,m=smoothstep(1.,.1,r+(.5-n)*1.35);
   gl_FragColor=vec4(c*(.74+.30*smoothstep(.8,-.7,p.y+(.5-n)*1.3)),a*m*smoothstep(0.,.12,k)*(1.-k));${END}`}));
 Rig.dots(m,u);m.userData={keep:true,flow:true,ghost:true,loose:true,shell:true};m.raycast=()=>{};m.frustumCulled=false;m.renderOrder=8;m.set=v=>{if(v.on!==undefined)u.go.value=v.on?1:0;if(v.rise!==undefined)u.rise.value=v.rise;if(v.alpha!==undefined)u.a.value=v.alpha;return m};return m};
Object.assign(Rig,{heat});
})();
