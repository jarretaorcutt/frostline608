/* Inside: pictures for a reader. The Go deeper panel (system/deeper.js) tells the story, and this turns the building to it.
   The camera can leave the visitor's eyes for a raised view, names float over things, rings lie on the ground,
   and a design can be shown without changing the visitor's own. Closing the panel puts everything back.

   A building takes part by adding these to its definition (Inside.add):
     deeper:{stopId:'place' or ['place','place']}      which chapters belong to a stop. The places are the ones Deeper.for() knows.
     show:(N,{key,tab,where})=>spec or null            the picture for one part of a chapter. tab is 'try' while the visitor tries things. Runs again when the design changes.
       {stop:'lot'                                      where the visitor stands
        shot:{at:[x,y,z],look:[x,y,z],fov,reach}        a raised camera instead of the visitor's eyes. reach: how many feet the shadows cover
        peek:{wall:true}                                a design to show here. N.own keeps the visitor's: {d,o}
        night,T,st:{test:true}                          night or day, the outdoor temperature, and state to set while it is on
        marks:[{at:[x,y,z],text,more,tone}]             names over things. tone: good, warn or bad
        rings:{at:[x,z],list:[{r,color}],wave,edge}     circles on the ground, in feet
        say}                                            what the picture shows, in words
     tries:{key:{ids:['site','quiet'],text,read:N=>[[label,value,tone]]}}    what "Try it" offers in here

   Inside.read(key) opens a chapter in the building the visitor is in. Inside.read(null) opens the list of questions. */
(function(){
'use strict';
const T=typeof THREE==='undefined'?null:THREE,In=window.Inside;if(!In)return;
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])),clamp=(v,a,b)=>v<a?a:v>b?b:v,smooth=t=>t*t*(3-2*t),D=()=>window.Deeper;
let R=null;   // the reader: {N,home,spec,q,dp,side,trying,rings}

/* ---------- beside the reading ---------- */
/** The reading lies over the settings on a wide page and over part of the picture on a small one. The picture keeps what is left. */
const host=()=>getComputedStyle(In.box).position==='fixed'?In.box:document.querySelector('.app')||In.box;
function beside(){
 const f=In.box.querySelector('.in-free'),e=R&&R.side;In.box.classList.toggle('deep',!!e);f.style.right=f.style.bottom='';if(!e||!e.isConnected)return;
 const a=In.box.getBoundingClientRect(),p=e.offsetParent?e.offsetParent.getBoundingClientRect():{left:0,top:0},x=p.left+e.offsetLeft,y=p.top+e.offsetTop;if(y>a.top+30)f.style.bottom=Math.max(0,a.bottom-y)+'px';else f.style.right=Math.max(0,a.right-x)+'px'}
addEventListener('resize',()=>R&&beside());

/* ---------- which chapters belong here ---------- */
const chapters=(def,stop)=>!def.deeper||!D()?[]:[].concat(def.deeper[stop]||[]).flatMap(w=>D().for(w));
/** The buttons under a stop's card. */
function buttons(N,stop){const L=chapters(N.def,stop);return L.length?`<div class="in-deep"><h3>Go deeper</h3>${L.map(c=>`<button type="button" data-deeper="${esc(c.key)}">${esc(c.title)}</button>`).join('')}</div>`:''}

/* ---------- the raised camera ---------- */
/** An eye for the camera. Dragging still turns it, and taking a step puts the visitor back on their feet. */
function shot(N,s){
 const b=N.walk.body,[x,y,z]=s.at,dx=s.look[0]-x,dy=s.look[1]-y,dz=s.look[2]-z,yaw=Math.atan2(-dx,-dz),pitch=Math.atan2(dy,Math.hypot(dx,dz)),y0=b.yaw,p0=b.pitch,x0=b.x,z0=b.z;let t=0;
 return{reach:s.reach||120,look:s.look,eye(dt){
  if(Math.hypot(b.x-x0,b.z-z0)>.8){N.shot=null;N.shade=true;return N.walk.eye}
  t=N.calm()?1:Math.min(1,t+dt/7);const k=N.calm()?0:smooth(t)*.07,a=In.gl.cam.aspect,f=(s.fov||48)*Math.PI/360,fov=2*Math.atan(Math.tan(f)*Math.max(1,1.25/a))*180/Math.PI;
  return{x:x+dx*k,y:y+dy*k,z:z+dz*k,yaw:yaw+b.yaw-y0,pitch:clamp(pitch+b.pitch-p0,-1.5,1.2),fov:Math.min(fov,96),moving:t<1}}}}

/* ---------- names over things ---------- */
let marks=[];
function setMarks(list){
 const box=In.box.querySelector('.in-marks');box.innerHTML='';marks=(list||[]).filter(Boolean).map(m=>{const e=document.createElement('div');e.className='in-mark '+(m.tone||'');e.innerHTML=`<span><b>${esc(m.text)}</b>${m.more?`<small>${esc(m.more)}</small>`:''}</span><i></i>`;box.append(e);return{e,s:e.firstChild,i:e.lastChild,p:new T.Vector3(...m.at),w:0,h:0,v:new T.Vector3()}})}
/** After each frame: put every name over its thing. A name that would cover another one moves up, and its line grows. */
function placeMarks(){
 if(!marks.length)return;const g=In.gl,W=g.W,H=g.H,on=[];
 for(const m of marks){if(!m.w){m.w=m.s.offsetWidth;m.h=m.s.offsetHeight}m.v.copy(m.p).project(g.cam);m.x=(m.v.x*.5+.5)*W;m.y=(.5-m.v.y*.5)*H;const show=m.v.z<1&&m.x>-30&&m.x<W+30&&m.y>10&&m.y<H+30;m.e.style.visibility=show?'visible':'hidden';if(show)on.push(m)}
 on.sort((a,b)=>b.y-a.y);const put=[];
 for(const m of on){const cx=clamp(m.x,m.w/2+8,Math.max(m.w/2+8,W-m.w/2-8));let up=26;for(let i=0;i<14;i++){const y1=m.y-up,y0=y1-m.h;if(put.some(q=>Math.abs(q.cx-cx)<(q.w+m.w)/2+6&&y0<q.y1+5&&y1>q.y0-5))up+=14;else break}up=Math.max(14,Math.min(up,m.y-m.h-6));put.push({cx,w:m.w,y0:m.y-up-m.h,y1:m.y-up});
  m.s.style.transform=`translate(${(cx-m.w/2).toFixed(1)}px,${(m.y-up-m.h).toFixed(1)}px)`;m.i.style.transform=`translate(${clamp(m.x,8,W-8).toFixed(1)}px,${(m.y-up).toFixed(1)}px)`;m.i.style.height=up+'px'}}

/* ---------- rings on the ground ---------- */
const RING=`varying vec2 q;uniform float rr[6],t,wave,edge;uniform vec3 cc[6];uniform int n;
void main(){float r=length(q),w=fwidth(r)*1.4+.5,a=0.;vec3 c=cc[0];
 for(int i=0;i<6;i++){if(i>=n)break;if(r<rr[i]&&(i==0||r>=rr[i-1])){c=cc[i];a=.13;}float l=1.-smoothstep(w*.5,w*1.6+.4,abs(r-rr[i]));if(l>a){c=mix(c,cc[i],l);a=max(a,l);}}
 float s=wave*smoothstep(.55,1.,sin(r*.105-t*3.2))*.42*exp(-r/900.);if(r<edge)a=max(a,s+a*(1.-s));
 gl_FragColor=vec4(c*1.15,a);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`;
function setRings(N,s){
 if(R&&R.rings){In.gl.scene.remove(R.rings);R.rings.geometry.dispose();R.rings.material.dispose();R.rings=null}if(!R||!s||!s.list.length)return;
 const L=[...s.list].sort((a,b)=>a.r-b.r).slice(0,6),big=Math.max(...L.map(q=>q.r),s.edge||0)*1.02+20,g=new T.PlaneGeometry(big*2,big*2);g.rotateX(-Math.PI/2);
 const u={rr:{value:Array.from({length:6},(_,i)=>L[i]?L[i].r:0)},cc:{value:Array.from({length:6},(_,i)=>new T.Color(L[i]?L[i].color:'#fff'))},n:{value:L.length},t:In.clock,wave:{value:N.calm()?0:s.wave||0},edge:{value:s.edge||big}};
 const m=new T.Mesh(g,new T.ShaderMaterial({uniforms:u,vertexShader:'varying vec2 q;void main(){q=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:RING,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-8}));
 m.position.set(s.at[0],.32,s.at[1]);m.layers.set(1);m.renderOrder=3;In.gl.scene.add(m);R.rings=m}

/* ---------- one picture ---------- */
/** A quick dip to dark covers a jump, so nobody watches a wall go by. */
function dip(far,f){
 const e=In.box.querySelector('.in-dip'),N=R.N;if(!far||N.calm())return f();
 e.classList.add('on');clearTimeout(R.wait);R.wait=setTimeout(()=>{if(!R||In.now!==N)return e.classList.remove('on');f();requestAnimationFrame(()=>requestAnimationFrame(()=>setTimeout(()=>e.classList.remove('on'),60)))},170)}
const same=(a,b)=>JSON.stringify(a||null)===JSON.stringify(b||null);
let busy=false;
function apply(q){
 const N=R.N,ask=()=>N.def.show(N,q)||{};busy=true;
 try{
  let s=ask();if(!same(s.peek,N.peeked))N.peek(s.peek||null);const T1=Math.round(s.T??R.home.T);if(T1!==Math.round(N.o.T??N.T))N.weather(T1,true);
  for(const k of R.keys)if(!(s.st&&k in s.st))N.st[k]=R.home.st[k];R.keys=Object.keys(s.st||{});Object.assign(N.st,s.st||{});if(!!s.night!==!!N.st.night)N.night(!!s.night);s=ask();
  const stop=N.walk.place.stop[s.stop||R.home.stop];if(stop&&(!R.spec||R.spec.stop!==s.stop||!same(R.spec.shot,s.shot)))N.walk.put(stop);
  if(!R.spec||!same(R.spec.shot,s.shot)||!N.shot&&s.shot)N.shot=s.shot?shot(N,s.shot):null;
  R.spec=s;In.refresh();setMarks(s.marks);setRings(N,s.rings);N.shade=true;if(s.say&&s.say!==R.said){R.said=s.say;N.walk.say('In the picture: '+s.say)}
 }finally{busy=false}N.wake()}
function picture(q){
 if(!R||!q.key)return;const N=R.N;R.q=q;const s=N.def.show&&N.def.show(N,q);if(!s)return;
 dip(!R.spec||R.spec.stop!==s.stop||!same(R.spec.shot,s.shot)||!!s.night!==!!N.st.night||!same(s.peek,N.peeked),()=>apply(q));address(q.key)}
/** The design changed while a picture was up. */
function again(){if(!R||busy||!R.spec||!R.q)return;const q=R.q;busy=true;try{const s=R.N.def.show(R.N,q)||{};if(!same(R.spec.shot,s.shot)&&s.shot)R.N.shot=shot(R.N,s.shot);R.spec=s;setMarks(s.marks);setRings(R.N,s.rings)}finally{busy=false}}
const address=key=>{try{history.replaceState(null,'',`#${R.N.kind}?inside=${R.home.stop}${key?'&deeper='+key:''}`)}catch{}};

/* ---------- opening and closing ---------- */
const put=e=>{if(R.try&&R.try!==e)R.try.remove();R.try=null;R.side=e;beside()},clean=()=>{In.box.querySelector('.in-dip').classList.remove('on');put(null);setMarks([])};
function read(key){
 const N=In.now;if(!N||!N.walk||!D()||!N.def.show)return false;
 if(!R){const b=N.walk.body,at=N.walk.at;R={N,spec:null,keys:[],home:{stop:at?at.id:N.def.start,body:{x:b.x,z:b.z,y:b.g,yaw:b.yaw,pitch:b.pitch},T:Math.round(N.o.T??N.T),st:{...N.st},night:!!N.st.night}};N.walk.stop();N.redo=again}
 R.trying=null;R.dp=D().open(key,{host:host(),onshow:picture,ontry:N.def.tries?(ids,k)=>tryIt(k):undefined,onclose:()=>{if(R&&!R.trying)finish()}});put(R.dp.el);return true}
/** Back to where the visitor was, with their own design. */
function finish(){
 if(!R)return;const N=R.N,h=R.home,tried=R.tried;clearTimeout(R.wait);clean();setRings(N,null);N.redo=null;N.shot=null;R=null;if(In.now!==N)return;
 for(const k of Object.keys(N.st))if(!(k in h.st))delete N.st[k];Object.assign(N.st,h.st);N.peek(null);if(!tried&&h.T!==Math.round(N.o.T??N.T))N.weather(h.T,true);N.night(h.night);N.walk.put(h.body);N.shade=true;
 try{history.replaceState(null,'',`#${N.kind}?inside=${h.stop}`)}catch{}N.walk.focus();N.wake()}
/** The building is closing with a chapter open. */
function drop(){if(!R)return;clearTimeout(R.wait);R.trying='x';D()?.now?.close();clean();setRings(R.N,null);R=null}

/* ---------- Try it ---------- */
function field(c,v){
 const show=c.show||(x=>x);if(c.flag)return`<label class="in-flag"><input type="checkbox" name="${c.id}"${v?' checked':''}><span>${esc(c.label)}</span></label>`;
 if(c.pick)return`<fieldset><legend>${esc(c.label)}</legend>${c.pick.map(([a,b])=>`<label><input type="radio" name="t-${c.id}" value="${esc(a)}"${a===v?' checked':''}><span>${esc(b)}</span></label>`).join('')}</fieldset>`;
 const L=c.list,at=L?L.indexOf(v):v;return`<div class="in-slide"><label for="t-${c.id}">${esc(c.label)}</label><output>${esc(show(v))}</output><input id="t-${c.id}" name="${c.id}" type="range" min="${L?0:c.min}" max="${L?L.length-1:c.max}" step="${L?1:c.step}" value="${at}" aria-valuetext="${esc(show(v))}"></div>`}
function tryIt(key){
 const N=R.N,t=N.def.tries[key],box=document.createElement('section');if(!t)return;box.className='in-try';box.setAttribute('aria-label','Try it');R.trying=key;R.tried=true;R.dp?.close();N.peek(null);
 const all=()=>window.SystemContent.B[N.kind].controls(N.d),pick=()=>t.ids.map(id=>all().find(c=>c.id===id)).filter(Boolean),tell=()=>{box.querySelector('dl').innerHTML=(t.read?t.read(N):[]).map(([a,b,c])=>`<div class="${c||''}"><dt>${esc(a)}</dt><dd>${esc(b)}</dd></div>`).join('')};
 box.innerHTML=`<h2 tabindex="-1">Try it</h2><p>${esc(t.text)}</p><form>${pick().map(c=>field(c,N.d[c.id])).join('')}</form><dl aria-live="polite"></dl><div class="in-row"><button type="button" class="in-back">Keep reading</button><button type="button" class="in-done">Done</button></div>`;
 host().append(box);put(box);R.try=box;tell();
 box.oninput=e=>{const el=e.target,id=el.name.replace(/^t-/,''),c=pick().find(c=>c.id===id);if(!c)return;const v=c.flag?el.checked:c.list?c.list[+el.value]:c.pick?c.pick.find(p=>String(p[0])===el.value)[0]:+el.value;N.design({[id]:v});if(el.type==='range'){const s=c.show?c.show(v):v;el.previousElementSibling.textContent=s;el.setAttribute('aria-valuetext',s)}tell()};
 box.querySelector('form').onsubmit=e=>e.preventDefault();box.querySelector('.in-back').onclick=()=>read(key);box.querySelector('.in-done').onclick=finish;box.onkeydown=e=>{e.stopPropagation();if(e.key==='Escape'){e.preventDefault();finish()}};box.querySelector('h2').focus({preventScroll:true});
 picture({key,tab:'try',where:null})}

Object.assign(In,{read,chapters,deepButtons:buttons,placeMarks,dropReader:drop});Object.defineProperty(In,'reader',{get:()=>R});
})();
