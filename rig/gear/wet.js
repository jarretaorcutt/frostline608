/* Rig gear: frost, water and small live screens, for the cold room, the chiller plant and the evaporative cooler.

   Wet.frost(w,h,{pitch,thick})      frost on a face of a finned coil. It creeps out from each fin until the gaps close.  set({grow:0..1,melt:0..1})
                                     hollow and peak set its colors, so it can be a crust of minerals instead.
   Wet.pool(geometry,{color,chop})   water seen from above: a basin, a pan, a puddle.  set({alpha,chop})
   Wet.film(geometry,{wet,speed})    water running down a surface, in lanes that wander.  set({wet:0..1,speed})
   Wet.drops({at,fall,spread,n})     drops that fall and splash: spray from a nozzle, rain under tower fill, a drip off an edge.  set({on:0..1})
   Wet.ice(geometry)                 clear ice, for a drain that froze.
   Wet.plume({at,r,high,spread})     warm, damp air rising: a soft column that billows and ends in nothing.  set({go,alpha})
   Wet.touch(part,w,h,d,x,y,z)       a bigger place to tap for a small part. Nothing is drawn.
   Wet.screen(w,h,{ink,back})        a small lit display.  set('0.4','°F')
   Wet.wrap(points,R,pitch,r)        a heater cable wound around a pipe.

   Sizes are in whatever the parent measures in, so a machine built in inches passes inches. Everything here lights itself, so it looks the same on a slow machine. */
(function(){
'use strict';
const T=THREE,Rig=window.Rig,PI=Math.PI,{form,V}=Rig,U=Rig.clock,W=Rig.Wet={};
const END='\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}',tile=()=>({value:Rig.noise()[0]});
const own=(m,order)=>{m.userData={keep:true,flow:true,ghost:true,loose:true};m.raycast=()=>{};m.renderOrder=order;return m};
const knobs=(m,u)=>{m.set=v=>{for(const k in v)if(u[k])u[k].value=v[k]?.isColor||typeof v[k]==='number'?v[k]:new T.Color(v[k]);return m};return m};

/* ---------- a bigger place to tap ---------- */
/** Gives a small part a larger area to tap: a box in the part's own units. It is never drawn, never outlined, and never in the way of the parts around it. */
W.touch=(p,w,h,d,x=0,y=0,z=0)=>{const m=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshBasicMaterial());m.position.set(x,y,z);m.layers.set(25);m.layers.enable=()=>{};m.layers.disable=()=>{};m.userData={keep:true,loose:true,flow:true,touch:true};(p.group||p).add(m);return m};

/* ---------- warm, damp air ---------- */
/** Damp air rising: a soft column that billows, leans with the wind and ends in nothing. It turns to face you, so it has no edge from any side.
    at: middle of its foot. r: half its width there. high: how far it climbs. spread: how much wider it gets by the top. lean: [x,z] drift by the top.
    layers sit one behind the other, so it has depth. color is the warm foot, tip the white above it. tail: how soon it thins. set({go:0..1,alpha}) */
W.plume=(o={})=>{
 const {at=[0,0,0],r=1,high=4,spread=.9,lean=[0,0],layers=3,seed=4}=o,rnd=Rig.rng(seed),S=10,pos=[],k=[],idx=[];
 for(let l=0;l<layers;l++){const z=rnd()*7+l*1.7,off=layers>1?l/(layers-1)-.5:0;for(let i=0;i<=S;i++){for(const e of [-1,1]){pos.push(...at);k.push(e,i/S,z,off)}if(i<S){const c=pos.length/3-2;idx.push(c,c+1,c+2,c+1,c+3,c+2)}}}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('d',new T.Float32BufferAttribute(k,4));g.setIndex(idx);
 const u={tile:tile(),rigT:U,size:{value:new T.Vector3(r,high,spread)},lean:{value:new T.Vector2(...lean)},alpha:{value:o.alpha??.3},go:{value:1},color:{value:new T.Color(o.color||'#ffb584')},tip:{value:new T.Color(o.tip||'#e9f0f3')},shape:{value:new T.Vector4(o.foot??.1,o.tail??1.4,o.rate??1,o.warm??.42)}};
 const m=knobs(own(new T.Mesh(g,new T.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,side:T.DoubleSide,
  vertexShader:'attribute vec4 d;uniform vec3 size;uniform vec2 lean;varying vec4 k;void main(){k=d;float s=d.y;vec4 w=modelMatrix*vec4(position,1.);vec3 e=cameraPosition-w.xyz;e.y=0.;e=normalize(e);w.xyz+=vec3(lean.x*s*s,size.y*s,lean.y*s*s)+vec3(e.z,0.,-e.x)*d.x*size.x*1.7*(1.+size.z*s)+e*d.w*size.x*.9;gl_Position=projectionMatrix*viewMatrix*w;}',
  fragmentShader:`uniform sampler2D tile;uniform float rigT,go,alpha;uniform vec3 size,color,tip;uniform vec4 shape;varying vec4 k;float f(vec2 p){return texture2D(tile,p).b;}void main(){
   float s=k.y,wide=1.+size.z*s,t=rigT*shape.z*(.3+.7*go),x=k.x*1.7+(f(vec2(k.z*3.1,s*.2-t*.03))-.5)*1.1*s,h=size.y/size.x;
   vec2 q=vec2(x*wide,h*s-t*.72)*.088+k.z;q+=(vec2(f(q*.9+.31),f(q*.9+.77))-.5)*.16;
   float n=f(q)*.56+f(q*2.1+vec2(.17,-t*.021))*.29+f(q*4.3+vec2(.41,-t*.05))*.15,edge=1.-smoothstep(.34,1.1,abs(x)+(n-.5)*1.25);
   float a=alpha*edge*smoothstep(0.,shape.x,s)*pow(1.-s,shape.y)*smoothstep(.3,.68,n+.1*(1.-s))*clamp(go*3.,0.,1.);if(a<.003)discard;
   float lump=f(q+vec2(.012,.02))-f(q-vec2(.012,.02));gl_FragColor=vec4(mix(color,tip,smoothstep(0.,shape.w,s))*(.84+n*.26-lump*1.6),a);`+END})),7),u);m.frustumCulled=false;return m};

/* ---------- frost on fins ---------- */
W.frost=(w,h,o={})=>{
 const u={rigA:tile(),grow:{value:o.grow||0},melt:{value:0},thick:{value:o.thick??.5},pitch:{value:o.pitch||6},seed:{value:o.seed??.13},rigT:U,hollow:{value:new T.Vector3(...(o.hollow||[.40,.57,.78]))},peak:{value:new T.Vector3(...(o.peak||[1,1,1]))}};
 const big='uniform sampler2D rigA;uniform float grow,thick,seed;float big(vec2 p){return texture2D(rigA,p*.031+seed).b*.62+texture2D(rigA,p*.12+seed*2.).b*.38;}';
 const m=new T.Mesh(new T.PlaneGeometry(w,h,o.nx||72,o.ny||22),new T.ShaderMaterial({uniforms:u,transparent:true,side:T.DoubleSide,
  vertexShader:big+`varying vec2 q;varying vec3 e;varying mat3 tb;void main(){q=position.xy;float n=big(q),l=smoothstep(.25,1.15,grow*1.6-(1.-n)*.7);vec3 p=position;p.z+=thick*l*(.3+n*1.1);vec4 m=modelViewMatrix*vec4(p,1.);e=-m.xyz;tb=normalMatrix;gl_Position=projectionMatrix*m;}`,
  fragmentShader:big+`uniform vec3 hollow,peak;uniform float melt,pitch,rigT;varying vec2 q;varying vec3 e;varying mat3 tb;void main(){
   float n=big(q),fine=texture2D(rigA,q*.42).b,th=clamp(grow*1.62-(1.-n)*.62+(fine-.5)*.3*min(1.,grow*3.),0.,1.2)*step(.004,grow);
   float x=q.x*pitch,f=abs(fract(x)-.5)*2.,wd=fwidth(x),near=1.-smoothstep(.13,.40,wd),edge=1.-th;
   float hard=smoothstep(edge-.05-wd,edge+.12+wd,f),cover=mix(clamp(th*1.05,0.,1.),hard,near);if(cover<.012)discard;
   vec2 s=(texture2D(rigA,q*.12+seed).rg-.5)*1.5+(texture2D(rigA,q*.5).rg-.5)*1.1+(texture2D(rigA,q*1.9).rg-.5)*.7;s*=mix(1.,.35,melt);
   s.x+=(fract(x)-.5)*2.*near*(1.-smoothstep(.75,1.1,th))*.9;
   vec2 h=vec2(.42,0.);float full=smoothstep(.35,1.,th);s+=vec2(big(q+h.xy)-big(q-h.xy),big(q+h.yx)-big(q-h.yx))*7.5*full;
   vec3 N=normalize(tb*vec3(-s.x,-s.y,1.)),E=normalize(e);if(dot(N,E)<0.)N=-N;vec3 L=normalize((viewMatrix*vec4(-.35,.9,.55,0.)).xyz);
   float d=max(dot(N,L),0.),up=.5+.5*normalize((vec4(N,0.)*viewMatrix).xyz).y,ao=mix(.62,1.,clamp(mix(1.,f,near*(1.-th*.7))+.15,0.,1.))*mix(1.,mix(.66,1.06,smoothstep(.28,.72,n)),full);
   vec3 c=mix(hollow,peak,clamp(.08+.74*d+.20*up,0.,1.))*ao;
   float tw=step(.965,texture2D(rigA,q*1.35+floor(rigT*1.5)*.0).a)*pow(max(dot(N,normalize(L+E)),0.),14.);c+=tw*.55*(1.-melt);
   float wetL=pow(max(dot(N,normalize(L+E)),0.),60.)*melt;c=mix(c,c*vec3(.70,.82,.90),melt*.55)+wetL*.9;
   gl_FragColor=vec4(c*1.02,cover*mix(1.,.72,melt));`+END}));
 return knobs(own(m,5),u)};

/* ---------- water from above ---------- */
W.pool=(geo,o={})=>{
 const u={rigA:tile(),rigT:U,deep:{value:new T.Color(o.color||'#1c5564')},sky:{value:new T.Color(o.sky||'#d6ebf5')},alpha:{value:o.alpha??.74},chop:{value:o.chop??.4},k:{value:o.scale||1}};
 return knobs(own(new T.Mesh(geo,new T.ShaderMaterial({uniforms:u,transparent:true,side:T.DoubleSide,depthWrite:false,
  vertexShader:'varying vec3 w;void main(){vec4 q=modelMatrix*vec4(position,1.);w=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}',
  fragmentShader:`uniform sampler2D rigA;uniform float rigT,alpha,chop,k;uniform vec3 deep,sky;varying vec3 w;void main(){
   // Slow swells that slide over each other, with a fine shiver on top. The light they gather on the bottom is soft, and it moves.
   vec3 E=normalize(cameraPosition-w);vec2 q=w.xz*k,a=q*.17+rigT*vec2(.011,.007),b=q*.31-rigT*vec2(.009,.015);float h0=texture2D(rigA,a).b,h1=texture2D(rigA,b).b,far=1.-smoothstep(.02,.14,fwidth(q.x)+fwidth(q.y));
   vec2 s=(vec2(texture2D(rigA,a+vec2(.012,0.)).b-h0,texture2D(rigA,a+vec2(0.,.012)).b-h0)*3.4+vec2(texture2D(rigA,b+vec2(.012,0.)).b-h1,texture2D(rigA,b+vec2(0.,.012)).b-h1)*2.2+(texture2D(rigA,q*.8+rigT*vec2(.02,-.013)).rg-.5)*.22*far)*chop;
   vec3 N=normalize(vec3(s.x,1.,s.y));if(E.y<0.)N=-N;float c=max(dot(N,E),0.),F=.02+.98*pow(1.-c,5.);vec3 R=reflect(-E,N);
   vec3 up=mix(vec3(.05,.08,.10),sky,smoothstep(-.05,.9,abs(R.y)));float sp=pow(max(dot(R,normalize(vec3(-.4,1.35,.6))),0.),160.)*2.2;
   float ca=smoothstep(.12,.0,abs(h0-h1+s.x*.2))*.30+(h0+h1-1.)*.35;
   gl_FragColor=vec4(mix(deep*(.78+ca),up,F)+sp,clamp(mix(alpha,1.,F)+sp,0.,1.));`+END})),6),u)};

/* ---------- water running down a face ---------- */
W.film=(geo,o={})=>{
 const u={rigA:tile(),rigT:U,tint:{value:new T.Color(o.color||'#bfe3f2')},wet:{value:o.wet??1},speed:{value:o.speed??1},k:{value:o.scale||1},alpha:{value:o.alpha??.8}};
 return knobs(own(new T.Mesh(geo,new T.ShaderMaterial({uniforms:u,transparent:true,side:T.DoubleSide,depthWrite:false,
  vertexShader:'varying vec3 w,n;void main(){vec4 q=modelMatrix*vec4(position,1.);w=q.xyz;n=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*q;}',
  fragmentShader:`uniform sampler2D rigA;uniform float rigT,wet,speed,k,alpha;uniform vec3 tint;varying vec3 w,n;void main(){if(wet<.01)discard;
   vec3 E=normalize(cameraPosition-w),M=normalize(n);if(dot(M,E)<0.)M=-M;vec2 side=normalize(vec2(-M.z,M.x)+1e-4);float x=dot(w.xz,side)*k,y=w.y*k;
   // A thin clear sheet, with thicker lanes that wander and slide down. A lane shows by the light along its edges, not by a color of its own.
   float t=rigT*speed,bend=(texture2D(rigA,vec2(x*.10,y*.07)).b-.5)*.6;vec2 p=vec2((x+bend)*.74,y*.036+t*.055),p2=vec2((x+bend*.6)*1.9+.4,y*.085+t*.13),dx=vec2(.012,0.);
   float a=texture2D(rigA,p).b*.62+texture2D(rigA,p2).b*.38,b=texture2D(rigA,p+dx).b*.62+texture2D(rigA,p2+dx*1.4).b*.38,cut=.66-wet*.24,run=smoothstep(cut,cut+.24,a),g=clamp((smoothstep(cut,cut+.24,b)-run)*2.2,-1.,1.);
   vec3 N=normalize(M-vec3(side.x,0.,side.y)*g*.95+vec3(0.,.12,0.)*(a-.5));float c=max(dot(N,E),0.),F=.03+.97*pow(1.-c,4.);vec3 L=normalize(vec3(-.4,1.1,.8));float sp=pow(max(dot(reflect(-E,N),L),0.),26.)*1.1+max(-g,0.)*.22,dark=max(g,0.);
   gl_FragColor=vec4(tint*(.30+.30*run)*(1.-.65*dark)+F*.45+sp,clamp((run*.07+abs(g)*.44+F*.35+sp*.6)*alpha+wet*.02,0.,1.));`+END})),6),u)};

/* ---------- drops ---------- */
/** at: a list of points drops start from, or {box:[x0,x1,y,z0,z1]}. spread: half angle of the spray in degrees. Fast water is drawn as short soft streaks.
    dots: single drops for a close look. They fall, flatten and leave a ring where they land. Turned upside down (scale.y=-1) they rise, and then they are drawn as bubbles: a clear middle and a bright rim.
    haze: vapor instead of drops, soft and without an edge. */
W.drops=(o={})=>{
 const {n=160,fall=40,spread=0,speed=0,g=130,at=[[0,0,0]],size=.035,haze=false}=o,dots=o.dots||haze,rnd=Rig.rng(o.seed||21),pos=[],vel=[],d=[],e=[],idx=[],cone=spread*PI/180;
 for(let i=0;i<n;i++){let p;if(at.box){const [a,b,y,c,e]=at.box;p=[a+(b-a)*rnd(),y,c+(e-c)*rnd()]}else p=at[i%at.length];const th=cone*Math.sqrt(rnd()),ph=rnd()*PI*2,s=speed*(.75+rnd()*.5),v=[Math.sin(th)*Math.cos(ph)*s,-Math.cos(th)*s,Math.sin(th)*Math.sin(ph)*s],
  end=(v[1]+Math.sqrt(v[1]*v[1]+2*g*fall))/g,seed=rnd(),b=.5+rnd()*.5;for(let j=0;j<(dots?1:4);j++){pos.push(...p);vel.push(...v);d.push(seed,end,j>>1,b);e.push(j%2?1:-1)}if(!dots){const c=i*4;idx.push(c,c+1,c+2,c+1,c+3,c+2)}}
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('vel',new T.Float32BufferAttribute(vel,3));geo.setAttribute('d',new T.Float32BufferAttribute(d,4));if(!dots){geo.setAttribute('e',new T.Float32BufferAttribute(e,1));geo.setIndex(idx)}
 const u={rigT:U,vh:{value:800},g:{value:g},on:{value:o.on??1},size:{value:size},tint:{value:new T.Color(o.color||'#cfeaf8')},alpha:{value:o.alpha??.6},rate:{value:o.rate??.55},tail:{value:o.tail??.05}};
 const head='attribute vec3 vel;attribute vec4 d;uniform float rigT,g,on,size,rate,tail,vh;varying float a;';
 const vs=dots?head+`varying float land,up,dot1;void main(){float k=fract(rigT*rate/d.y+d.x);up=step(modelMatrix[1].y,0.);float at=mix(.93,1.,up),t=min(k/at,1.)*d.y;land=${haze?'0.':'smoothstep(at,1.,k)*(1.-up)'};vec3 p=position+vel*t-vec3(0.,.5*g*t*t,0.);
   a=d.w*step(d.x,on)*smoothstep(0.,.06,k)*${haze?'smoothstep(0.,.3,k)*(1.-smoothstep(.4,1.,k))':'(1.-land)'};vec4 q=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*q;gl_PointSize=max(1.5,size*${haze?'3.4*':''}d.w*(1.+land*2.6)*projectionMatrix[1][1]*vh*.75/-q.z);dot1=1.-smoothstep(4.,8.,gl_PointSize);}`
  :head+`attribute float e;varying vec2 k2;void main(){float k=fract(rigT*rate/d.y+d.x),t=max(0.,k*d.y-d.z*tail);vec3 p=position+vel*t-vec3(0.,.5*g*t*t,0.);vec4 q=modelViewMatrix*vec4(p,1.);vec3 way=mat3(modelViewMatrix)*(vel-vec3(0.,g*(t+.001),0.));
   // Never thinner than a dot of the screen. A streak that would be is drawn fainter instead.
   float w=size*.26*d.w,px=-q.z*1.5/(projectionMatrix[1][1]*vh),wide=max(w,px);q.xyz+=normalize(cross(way,q.xyz))*e*wide;k2=vec2(e,1.-d.z);a=d.w*step(d.x,on)*smoothstep(0.,.06,k)*(1.-smoothstep(.96,1.,k))*mix(1.,min(1.,w/px),.6);gl_Position=projectionMatrix*q;}`;
 const fs=haze?`uniform vec3 tint;uniform float alpha;varying float a,land,up;void main(){float r=length(gl_PointCoord-.5)*2.;if(r>1.||a<.01)discard;gl_FragColor=vec4(tint,a*alpha*(1.-r)*(1.-r));`
  :dots?`uniform vec3 tint;uniform float alpha;varying float a,land,up,dot1;void main(){vec2 p=gl_PointCoord*2.-1.;float r=length(p);if(r>1.||a<.01)discard;
   if(up>.5){float rim=smoothstep(.52,.88,r)*(1.-smoothstep(.93,1.,r)),hi=smoothstep(.34,.06,length(p-vec2(-.32,-.36))),low=smoothstep(.5,.1,length(p-vec2(.30,.42)))*.35;// Too small for a rim to show: a plain bright dot
    gl_FragColor=vec4(tint*mix(.45+.55*smoothstep(.7,-.9,p.y),1.1,dot1)+hi,a*alpha*max(clamp(rim*.85+hi+low+.07,0.,1.),dot1*(1.-r*r)));}
   else if(land>.01){float l=length(p*vec2(1.,3.2)),ring=smoothstep(.55,.8,l)*(1.-smoothstep(.85,1.,l));if(ring<.01)discard;gl_FragColor=vec4(tint+.15,a*alpha*ring);}
   else{// A drop turns the room upside down: the bright sky shows at its foot
    p.x/=.60+.12*p.y;r=length(p);if(r>1.)discard;float hi=smoothstep(.42,.05,length(p-vec2(-.28,-.38))),foot=smoothstep(.0,.9,p.y)*(1.-smoothstep(.75,1.,r)),rim=smoothstep(.6,1.,r);gl_FragColor=vec4(tint*(.34+.75*foot+.25*rim)+hi*1.1,a*alpha*clamp(.38+.45*foot+.40*rim+hi,0.,1.)*(1.-smoothstep(.9,1.,r)));}`
  :`uniform vec3 tint;uniform float alpha;varying float a;varying vec2 k2;void main(){if(a<.01)discard;float e=1.-k2.x*k2.x;gl_FragColor=vec4(tint*(.8+.45*k2.y*e),a*alpha*e*(.12+.88*k2.y*k2.y)*1.5);`;
 const mat=new T.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,side:T.DoubleSide,vertexShader:vs,fragmentShader:fs+END}),m=dots?new T.Points(geo,mat):new T.Mesh(geo,mat);m.frustumCulled=false;Rig.dots(m,u);return knobs(own(m,8),u)};

/* ---------- ice, screens, cable ---------- */
W.ice=geo=>{const m=new T.Mesh(geo,Rig.skin('glass',{color:'#d6efff',rough:.16,clear:.62,grain:[6,.5,.1,0]}));m.userData.keep=true;m.renderOrder=6;return m};
W.screen=(w,h,o={})=>{let a='',b='';const m=Rig.print(w,h,(g,X,Y)=>{g.fillStyle=o.back||'#0b1a16';g.fillRect(0,0,X,Y);g.fillStyle=o.ink||'#4dffb0';g.textAlign='right';g.textBaseline='middle';g.font=`800 ${Y*.62}px "DM Mono",Menlo,monospace`;g.fillText(a,X*(b?.76:.93),Y*.54);g.textAlign='left';g.font=`700 ${Y*.26}px Inter,Arial,sans-serif`;g.fillText(b,X*.79,Y*.56)},{lit:false,toneMapped:false});
 return{m,set(x,y=''){if(x===a&&y===b)return;a=x;b=y;m.userData.redraw()}}};
/** Stations for a cable wound around a pipe that follows `pts`. */
W.wrap=(pts,R,pitch,r,o={})=>{
 const S=form.route(pts,o.bend??1,8),L=S.at(-1).d,out=[],n=Math.ceil(L/pitch*10);let j=0,nor=Math.abs(S[0].t.y)<.9?V(0,1,0):V(1,0,0);nor.sub(S[0].t.clone().multiplyScalar(nor.dot(S[0].t))).normalize();const q=new T.Quaternion(),frames=S.map((s,i)=>{if(i){q.setFromUnitVectors(S[i-1].t,s.t);nor=nor.clone().applyQuaternion(q).normalize()}return nor.clone()});
 for(let i=0;i<=n;i++){const d=i/n*L;while(j<S.length-2&&S[j+1].d<d)j++;const a=S[j],b=S[j+1],f=Math.min(1,Math.max(0,(d-a.d)/Math.max(1e-6,b.d-a.d))),p=a.p.clone().lerp(b.p,f),t=a.t.clone().lerp(b.t,f).normalize(),m=frames[j].clone().lerp(frames[j+1],f).normalize(),c=t.clone().cross(m),w=d/pitch*PI*2;out.push(p.addScaledVector(m,Math.cos(w)*R).addScaledVector(c,Math.sin(w)*R))}
 return form.tube(out,r,{soft:true,steps:n,seg:6})};
})();
