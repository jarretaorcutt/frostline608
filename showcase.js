/* The moving stage on the home page and the simulator's title screen.
   Each machine is one picture plus a depth map. The shader traces a moving camera through that depth, draws the
   machine as a blueprint, then sweeps it into full color. Without WebGL 2 it falls back to fading pictures. */
(function(){
'use strict';
const VERT='#version 300 es\nin vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
const FRAG=`#version 300 es
precision highp float;
uniform sampler2D imgA,depA,imgB,depB;
uniform vec4 boxA,boxB;       // left, top, width, height of each picture on the canvas, in pixels
uniform vec2 size;
uniform vec3 camA,camB,bg;   // sideways, up, push in
uniform vec4 phase;          // color A, color B, blend to B, blueprint drawn
uniform float side;
out vec4 ink;
const float PIVOT=.62;
vec2 at(vec2 uv,vec3 cam,float d){float k=d-PIVOT;return vec2(.54,.5)+(uv-vec2(.54,.5))*(1.-cam.z*k)-cam.xy*k;}
float lum(vec3 c){return dot(c,vec3(.3,.59,.11));}
vec3 shade(sampler2D img,sampler2D dep,vec2 uv,vec3 cam,float color,float drawn){
 float d=1.,s=1./22.,hit=0.;
 for(int i=0;i<23;i++){hit=texture(dep,at(uv,cam,d)).r;if(hit>=d)break;d-=s;}
 float lo=d,hi=min(d+s,1.);
 for(int i=0;i<5;i++){float m=(lo+hi)*.5;if(texture(dep,at(uv,cam,m)).r>=m)lo=m;else hi=m;}
 vec2 q=at(uv,cam,lo);d=lo;
 vec3 c=texture(img,q).rgb;
 float order=clamp(d*.86+q.x*.14,0.,1.);
 if(color<1.||drawn<1.){
  vec2 e=vec2(1.15/1672.,1.15/941.);
  float l=lum(texture(img,q-vec2(e.x,0.)).rgb),r=lum(texture(img,q+vec2(e.x,0.)).rgb),u=lum(texture(img,q-vec2(0.,e.y)).rgb),b=lum(texture(img,q+vec2(0.,e.y)).rgb);
  float edge=smoothstep(.035,.3,length(vec2(r-l,b-u))*1.7);
  float f=d*34.,rings=1.-smoothstep(0.,1.6,abs(fract(f-.5)-.5)/max(fwidth(f),.0001));
  vec3 plan=bg*.9+vec3(.02,.07,.1)*lum(c)*2.+vec3(.3,.9,1.)*edge*.95+vec3(.1,.5,.62)*rings*.2*smoothstep(.02,.2,d);
  float w=.11,n=drawn*(1.+w*2.)-w;
  plan=mix(plan,bg,smoothstep(n-w,n+.012,order));
  plan+=vec3(.35,.95,1.)*exp(-pow((order-n)/.016,2.))*(.16+edge)*step(.001,drawn)*step(drawn,.999);
  float m=color*(1.+w*2.)-w;
  vec3 lit=c+vec3(.35,.95,1.)*exp(-pow((order-m)/.02,2.))*(.28+edge*1.2)*step(color,.999);
  c=mix(lit,plan,smoothstep(m-w*.5,m+.01,order));
  c+=vec3(.35,.95,1.)*exp(-pow((order-m)/.012,2.))*.35*step(.001,color)*step(color,.999);
 }
 float fade=smoothstep(0.,side,q.x)*smoothstep(1.02,.9,q.x)*smoothstep(-.01,.12,q.y)*smoothstep(1.01,.82,q.y);
 return mix(bg,c,fade);
}
void main(){
 vec2 px=vec2(gl_FragCoord.x,size.y-gl_FragCoord.y),a=(px-boxA.xy)/boxA.zw,b=(px-boxB.xy)/boxB.zw;
 vec3 c=bg;
 if(phase.z<1.)c=shade(imgA,depA,a,camA,phase.x,1.);
 if(phase.z>0.)c=mix(c,shade(imgB,depB,b,camB,phase.y,phase.w),phase.z);
 float g=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))));
 ink=vec4(c+(g-.5)/255.,1.);
}`;
const ease=t=>t<0?0:t>1?1:t*t*(3-2*t),clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const HOLD=5200,SWAP=2500,INTRO=2700,PIVOT=.62;

function Showcase(host,o){
 const scenes=o.scenes,still=()=>(o.still&&o.still())||matchMedia('(prefers-reduced-motion:reduce)').matches;
 const pics=scenes.map((s,i)=>{const im=new Image();im.alt='';im.draggable=false;im.decoding='async';im.fetchPriority=i===(o.start||0)?'high':'low';im.src=s.src;im.className=s.live?'showLive':'showPic';host.append(im);return im});
 const canvas=document.createElement('canvas');canvas.className='showGl';canvas.setAttribute('aria-hidden','true');host.append(canvas);
 const pins=document.createElement('div');pins.className='showPins';pins.setAttribute('aria-hidden','true');host.append(pins);
 let gl=null,loc={},tex=[],depthPx=[],now=o.start||0,was=-1,t0=-1e9,born=[],mode='idle',playing=!!o.auto,held=false,seen=true,raf=0,W=0,H=0,box=[],scale=1,slow=0,last=0,aim=[0,0],lean=[0,0],live=null,marks=[],paused=0,pausedAt=0;

 function start(){
  gl=canvas.getContext('webgl2',{alpha:false,antialias:false,powerPreference:'high-performance'});if(!gl)return;
  const sh=(k,src)=>{const s=gl.createShader(k);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s};
  const pr=gl.createProgram();gl.attachShader(pr,sh(gl.VERTEX_SHADER,VERT));gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,FRAG));gl.linkProgram(pr);if(!gl.getProgramParameter(pr,gl.LINK_STATUS))throw Error('link');
  gl.useProgram(pr);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
  const a=gl.getAttribLocation(pr,'p');gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);
  for(const n of ['imgA','depA','imgB','depB','boxA','boxB','size','camA','camB','bg','phase','side'])loc[n]=gl.getUniformLocation(pr,n);
  ['imgA','depA','imgB','depB'].forEach((n,i)=>gl.uniform1i(loc[n],i));
  const c=(o.bg||'#08131d').match(/\w\w/g).map(v=>parseInt(v,16)/255);gl.uniform3f(loc.bg,...c)
 }
 const load=im=>{const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,im);for(const [k,v] of [[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR]])gl.texParameteri(gl.TEXTURE_2D,k,v);return t};
 let ramp='';     // pictures without a measured depth get a plain floor: far at the top, near at the bottom
 const flatDepth=()=>{if(!ramp){const c=document.createElement('canvas');c.width=8;c.height=64;const x=c.getContext('2d'),g=x.createLinearGradient(0,0,0,64);g.addColorStop(0,'#3a3a3a');g.addColorStop(1,'#a8a8a8');x.fillStyle=g;x.fillRect(0,0,8,64);ramp=c.toDataURL()}return ramp};
 const depthOf=s=>(typeof SHOWCASE_DEPTH!=='undefined'&&SHOWCASE_DEPTH[s.id])||flatDepth();
 async function fetchScene(i){
  const s=scenes[i];await pics[i].decode().catch(()=>{});
  if(!gl||s.live||tex[i])return;
  try{
   const d=new Image();d.src=depthOf(s);await d.decode();if(!gl||tex[i])return;
   const c=document.createElement('canvas');c.width=209;c.height=118;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(d,0,0,209,118);depthPx[i]=x.getImageData(0,0,209,118).data;
   gl.activeTexture(gl.TEXTURE7);tex[i]=[load(pics[i]),load(d)];
   if(i===now)wake()             // With motion off the loop has already stopped, and it stopped before there was anything to draw.
  }catch(e){flat()}              // Pages opened straight from a folder may not hand pictures to WebGL.
 }
 function flat(){gl=null;canvas.remove();host.classList.add('flat')}
 const nearness=(i,x,y)=>depthPx[i]?depthPx[i][(Math.round(clamp(y,0,1)*117)*209+Math.round(clamp(x,0,1)*208))*4]/255:PIVOT;

 function layout(){
  W=host.clientWidth;H=host.clientHeight;if(!W||!H)return;
  const f=o.frame?o.frame(W,H):{x:.7,y:.5,zoom:1.1};
  box=scenes.map(s=>{const h=f.zoom*H*(s.zoom||1),w=h*1.7768,c=s.center||.54;return[f.x*W-c*w,f.y*H-.5*h,w,h,f.side??.2]});
  const r=Math.min(devicePixelRatio||1,1.5)*scale;
  if(gl){canvas.width=Math.round(W*r);canvas.height=Math.round(H*r);gl.viewport(0,0,canvas.width,canvas.height)}
 }
 const camera=(i,t)=>{
  if(still())return[0,0,0];
  const a=(t-(born[i]||0))/(HOLD+SWAP)*Math.PI,k=o.move||1;
  return[(-Math.cos(a)*.062+lean[0]*.03)*k,(Math.sin(a*.8)*.018-.006+lean[1]*.016)*k,(.02+.07*(1-Math.cos(a*.5)))*k]
 };
 function pinUp(i){
  const bx=box[i]||[0,0,W,H],small=W<720?.5:1;pins.textContent='';
  marks=(scenes[i].pins||[]).map(([name,x,y,dx,dy],n)=>{
   dx*=small;dy*=small;const at=bx[0]+x/100*bx[2],long=Math.abs(dx)+name.length*(small<1?6.6:7.6)+34;if(dx>0&&at+long>W)dx=-dx;else if(dx<0&&at-long<0)dx=-dx;
   const e=document.createElement('span');e.className='pin'+(dx<0?' left':'');e.style.setProperty('--dx',Math.abs(dx)+'px');e.style.setProperty('--dy',dy+'px');e.style.setProperty('--n',n);e.innerHTML='<i></i><svg><path/></svg><b></b>';e.querySelector('b').textContent=name;
   e.querySelector('path').setAttribute('d',`M${dx<0?-8:8} 0L${dx*.4} 0L${dx*.7} ${dy}L${dx} ${dy}`);pins.append(e);return{e,x:x/100,y:y/100,d:nearness(i,x/100,y/100)}})
 }
 function placePins(cam){
  const bx=box[now];if(!bx)return;
  for(const m of marks){const k=m.d-PIVOT,z=1-cam[2]*k,x=.54+(m.x-.54+cam[0]*k)/z,y=.5+(m.y-.5+cam[1]*k)/z;m.e.style.transform=`translate(${(bx[0]+x*bx[2]).toFixed(1)}px,${(bx[1]+y*bx[3]).toFixed(1)}px)`}
 }
 function draw(t){
  const s=scenes[now],age=t-t0;let p=[1,1,1,1];
  if(mode==='intro'){p=[1,ease((age-1150)/1450),1,ease(age/1300)];if(age>INTRO)mode='hold'}
  else if(mode==='swap'){p=[1-ease(age/900),ease((age-1250)/1250),ease((age-850)/450),1];if(s.live)p=[1-ease(age/900),0,0,1];if(age>SWAP)mode='hold'}
  if(gl&&!(s.live&&mode==='hold')){
   const a=was>=0&&tex[was]?was:now,b=s.live?a:now;
   if(tex[a]&&tex[b]&&box[a]){
    const r=canvas.width/W,bind=(u,x)=>{gl.activeTexture(gl.TEXTURE0+u);gl.bindTexture(gl.TEXTURE_2D,x)};
    bind(0,tex[a][0]);bind(1,tex[a][1]);bind(2,tex[b][0]);bind(3,tex[b][1]);
    gl.uniform4f(loc.boxA,...box[a].slice(0,4).map(v=>v*r));gl.uniform4f(loc.boxB,...box[b].slice(0,4).map(v=>v*r));gl.uniform2f(loc.size,canvas.width,canvas.height);gl.uniform1f(loc.side,box[b][4]);
    gl.uniform3f(loc.camA,...camera(a,t));gl.uniform3f(loc.camB,...camera(b,t));gl.uniform4f(loc.phase,...p);gl.drawArrays(gl.TRIANGLES,0,3)
   }
  }
  const show=mode==='hold'||mode==='swap'&&age>1900||mode==='intro'&&age>2100;
  if(show&&!pins.classList.contains('on')&&!s.live){pinUp(now);placePins(camera(now,t));void pins.offsetWidth;pins.classList.add('on')}
  if(marks.length)placePins(gl?camera(now,t):[0,0,0]);
  if(s.live&&live&&!still())live.frame((t-(born[now]||t))/1000,lean);
 }
 const clock=()=>performance.now()-paused;
 function loop(){
  raf=0;if(!seen||document.hidden)return;
  const t=clock(),real=performance.now();
  lean[0]+=(aim[0]-lean[0])*.05;lean[1]+=(aim[1]-lean[1])*.05;
  draw(t);
  if(last&&gl&&mode!=='idle'){const ms=real-last;slow=slow*.95+ms*.05;if(slow>30&&scale>.55&&t-t0>1500){scale*=.75;slow=16;layout()}}
  last=real;
  const span=(mode==='intro'?INTRO:0)+(was<0?INTRO:SWAP)+HOLD+(scenes[now].hold||0)-(mode==='intro'?INTRO:0),part=clamp((t-t0)/span,0,1);
  if(o.tick)o.tick(now,playing&&!still()?part:0);
  if(playing&&!held&&!still()&&mode==='hold'&&part>=1){const n=(now+1)%scenes.length;if(gl?tex[n]||scenes[n].live:pics[n].complete)go(n)}
  if(!still()||mode!=='hold')raf=requestAnimationFrame(loop)
 }
 const wake=()=>{last=0;if(!raf)raf=requestAnimationFrame(loop)};
 function classes(){pics.forEach((p,i)=>p.classList.toggle('on',i===now));host.classList.toggle('live',!!scenes[now].live)}
 function go(i,user){
  i=(i+scenes.length)%scenes.length;if(i===now&&mode!=='idle')return;
  const t=clock(),fromLive=scenes[now].live;was=fromLive?-1:now;now=i;t0=t;born[i]=t;
  mode=still()?'hold':fromLive?'intro':'swap';pins.classList.remove('on');marks=[];classes();
  if(o.pick)o.pick(i,!!user);wake()
 }
 host.parentElement.addEventListener('pointermove',e=>{if(e.pointerType==='touch')return;const b=host.getBoundingClientRect();aim=[((e.clientX-b.left)/b.width-.5)*2,((e.clientY-b.top)/b.height-.5)*2]});
 new ResizeObserver(()=>{layout();wake()}).observe(host);
 new IntersectionObserver(e=>{const v=e[0].isIntersecting;if(v===seen)return;seen=v;if(v){if(pausedAt)paused+=performance.now()-pausedAt;pausedAt=0;wake()}else pausedAt=performance.now()}).observe(host);
 document.addEventListener('visibilitychange',()=>{if(document.hidden){if(!pausedAt)pausedAt=performance.now()}else if(seen){if(pausedAt)paused+=performance.now()-pausedAt;pausedAt=0;wake()}});
 // A laptop that sleeps or a busy graphics driver can drop the context. Show pictures until it comes back.
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();gl=null;tex=[];host.classList.add('flat')});
 canvas.addEventListener('webglcontextrestored',async()=>{try{start();for(let k=0;k<scenes.length;k++)await fetchScene((now+k)%scenes.length);if(gl){host.classList.remove('flat');layout();wake()}}catch{flat()}});
 try{start()}catch(e){console.warn('Showcase uses plain pictures:',e.message);flat()}
 if(!gl)flat();
 classes();layout();
 const first=fetchScene(now);
 const ready=first.then(()=>{host.classList.add('ready');(async()=>{for(let k=1;k<scenes.length;k++)await fetchScene((now+k)%scenes.length)})()});
 return{
  ready,pics,go,next:d=>go(now+d,true),now:()=>now,playing:()=>playing,
  /** Draw the first machine. Skipping the intro lands on the finished picture. */
  open(quick){t0=clock()-(quick||still()?INTRO:0);born[now]=clock();was=-1;mode=quick||still()?'hold':'intro';if(o.pick)o.pick(now,false);wake()},
  play(v){playing=v;if(v&&mode==='hold')t0=clock()-SWAP;wake()},
  hold(v){held=v},
  /** A live 3D view for the scene marked live. frame(seconds, lean) draws it. */
  live(v){live=v;host.classList.add('hasLive')}
 }
}
window.Showcase=Showcase
})();
