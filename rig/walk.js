/* Rig.walk: stand inside a place, look around, walk, open doors, ride a lift and use things.
   Two halves. The first is plain math with no page and no 3D, so tests/walk.js can run it in Node. The second turns keys, mouse, touch and a few real
   buttons into steps and draws the small map. It never draws the picture: the host keeps its own renderer loop (Rig.finish makes a good last step), calls tick(seconds)
   before each frame and points its camera with pose(). system/inside/core.js is such a host. Nothing here knows what the place is. A place is plain data, in feet. x is east, z is south, y is up:

   eye     eye height, 5.3                     r       half the width of a person, .75
   rooms   [{id,name,box:[x0,x1,z0,z1],y,h,out,deck,map}]       where you are, for the map and for a screen reader
   floors  [{box,y} or {box,y:[a,b],along:'x'|'z'}]             where feet may go. The second kind is a ramp
   walls   [[x0,z0,x1,z1,{t,y,h,skin}]]                         straight walls. A door cuts its own gap. place().bits lists the pieces to draw
   solids  [{box,y:[a,b]} or {at:[x,z],r,y:[a,b]}]              machines, desks and posts
   doors   [{id,name,at:[x,z],along:'x'|'z',w,h,y,kind,auto,near,with:[ids],lock:()=>'why not'}]    open runs from 0 to 1. `with` doors never open together
   lifts   [{id,name,box,sec,stops:[{name,y,deck}]}]
   links   [{a:[x,z],from:'deck',b:[x,z],to:'deck'}]            where one deck meets another without a lift
   stops   [{id,name,at:[x,z],y,look:[x,y,z] or yaw,pitch,say}]    named places in the order of the tour
   things  [{id,name,verb,at:[x,y,z],reach,stand:[x,z],use(api),hide()}]   what a visitor can use. `verb` is the whole prompt: 'Lift the tile'

   Yaw 0 looks toward -z and grows to the left, the same as a three.js camera with rotation order YXZ. */
(function(){
'use strict';
const PI=Math.PI,clamp=(v,a,b)=>v<a?a:v>b?b:v,hyp=Math.hypot,mix=(a,b,t)=>a+(b-a)*t,ease=t=>t*t*(3-2*t);
/** The short way round from one heading to another. */
const turn=(a,b)=>{let d=(b-a)%(2*PI);return d>PI?d-2*PI:d<-PI?d+2*PI:d};
const inBox=(b,x,z,m=0)=>x>=b[0]-m&&x<=b[1]+m&&z>=b[2]-m&&z<=b[3]+m;
const facing=(yaw,pitch=0)=>{const c=Math.cos(pitch);return[-Math.sin(yaw)*c,Math.sin(pitch),-Math.cos(yaw)*c]};
/** The heading and tilt that look from one point to another. */
const toward=(x,y,z,p)=>{const dx=p[0]-x,dy=p[1]-y,dz=p[2]-z;return{yaw:Math.atan2(-dx,-dz),pitch:Math.atan2(dy,hyp(dx,dz)||1e-6)}};

/* ================================================================ the place ================================================================ */
const HASH=6,key=(i,j)=>i*4096+j;
/** Cut the doors out of a wall. Gives the solid pieces, and the piece over each door for whoever draws it. */
function cut(w,doors){
 const [x0,z0,x1,z1,o={}]=w,t=o.t??.5,y=o.y??0,h=o.h??10,alongX=Math.abs(z1-z0)<1e-6;
 if(!alongX&&Math.abs(x1-x0)>1e-6)return[{seg:[x0,z0,x1,z1],r:t/2,y0:y,y1:y+h,skin:o.skin}];
 const a=alongX?Math.min(x0,x1):Math.min(z0,z1),b=alongX?Math.max(x0,x1):Math.max(z0,z1),c=alongX?z0:x0,out=[];
 const bit=(p,q,y0,y1)=>{if(q-p>.01&&y1-y0>.01)out.push(alongX?{x0:p,x1:q,z0:c-t/2,z1:c+t/2,y0,y1,skin:o.skin,wall:1}:{x0:c-t/2,x1:c+t/2,z0:p,z1:q,y0,y1,skin:o.skin,wall:1})};
 let from=a;
 for(const d of doors.filter(d=>(d.along==='x')===alongX&&Math.abs((alongX?d.at[1]:d.at[0])-c)<.4+t/2&&(alongX?d.at[0]:d.at[1])>a&&(alongX?d.at[0]:d.at[1])<b&&d.y<y+h&&d.y+d.h>y).sort((p,q)=>(alongX?p.at[0]-q.at[0]:p.at[1]-q.at[1]))){
  const m=alongX?d.at[0]:d.at[1];bit(from,m-d.w/2,y,y+h);bit(m-d.w/2,m+d.w/2,d.y+d.h,y+h);if(d.y>y)bit(m-d.w/2,m+d.w/2,y,d.y);from=m+d.w/2}
 bit(from,b,y,y+h);return out}

/** Turn a description into something you can walk in. `old` hands over which doors stood open and where the lifts were, when a design changes. */
function place(spec,old){
 const P={eye:5.3,r:.75,step:.75,head:5.9,cell:1,decks:{},...spec};
 for(const k of ['rooms','floors','walls','solids','doors','lifts','links','stops','things'])P[k]=(spec[k]||[]).slice();
 P.doors=P.doors.map(d=>({w:3,h:7,y:0,kind:'swing',auto:true,sec:.7,near:4.5,hold:.7,along:'x',open:0,want:0,idle:9,...d}));
 P.lifts=P.lifts.map(l=>({sec:6,at:0,to:null,t:0,...l,y:l.stops[l.at||0].y}));
 if(old){for(const d of P.doors){const q=old.door[d.id];if(q){d.open=q.open;d.want=q.want}}for(const l of P.lifts){const q=old.lift[l.id];if(q){l.at=q.at;l.y=q.y}}}
 const by=l=>Object.fromEntries(l.map(q=>[q.id,q]));P.door=by(P.doors);P.lift=by(P.lifts);P.stop=by(P.stops);P.thing=by(P.things);P.room=by(P.rooms);
 P.bits=P.walls.flatMap(w=>cut(w,P.doors));
 const blocks=[...P.bits];
 for(const s of P.solids){const [y0,y1]=s.y||[0,8];blocks.push(s.at?{x:s.at[0],z:s.at[1],r:s.r,y0,y1}:{x0:s.box[0],x1:s.box[1],z0:s.box[2],z1:s.box[3],y0,y1})}
 for(const d of P.doors){const h=d.w/2,t=.12,[x,z]=d.at;blocks.push(d.along==='x'?{x0:x-h,x1:x+h,z0:z-t,z1:z+t,y0:d.y,y1:d.y+d.h,door:d}:{x0:x-t,x1:x+t,z0:z-h,z1:z+h,y0:d.y,y1:d.y+d.h,door:d})}
 for(const q of blocks){if(q.seg){const [a,b,c,d]=q.seg;q.ax0=Math.min(a,c)-q.r;q.ax1=Math.max(a,c)+q.r;q.az0=Math.min(b,d)-q.r;q.az1=Math.max(b,d)+q.r}else if(q.r!==undefined){q.ax0=q.x-q.r;q.ax1=q.x+q.r;q.az0=q.z-q.r;q.az1=q.z+q.r}else{q.ax0=q.x0;q.ax1=q.x1;q.az0=q.z0;q.az1=q.z1}}
 P.blocks=blocks;P.hash=new Map;const m=P.r+.1;
 for(const q of blocks)for(let i=Math.floor((q.ax0-m)/HASH);i<=Math.floor((q.ax1+m)/HASH);i++)for(let j=Math.floor((q.az0-m)/HASH);j<=Math.floor((q.az1+m)/HASH);j++){const k=key(i,j);P.hash.has(k)?P.hash.get(k).push(q):P.hash.set(k,[q])}
 P.nav={};return P}
const NONE=[],around=(P,x,z)=>P.hash.get(key(Math.floor(x/HASH),Math.floor(z/HASH)))||NONE;

/* ---------- floors ---------- */
const floorY=(f,x,z)=>{if(!Array.isArray(f.y))return f.y;const [x0,x1,z0,z1]=f.box,t=f.along==='z'?(z-z0)/(z1-z0):(x-x0)/(x1-x0);return mix(f.y[0],f.y[1],clamp(t,0,1))};
/** The floor under a point: the highest one a person standing at height `g` could step onto. Null when there is none. */
function floorAt(P,x,z,g){
 let best=null;
 for(const l of P.lifts)if(inBox(l.box,x,z)&&l.y<=g+P.step&&l.y>=g-1.4)return l.y;
 for(const f of P.floors)if(inBox(f.box,x,z)){const y=floorY(f,x,z);if(y<=g+P.step&&y>=g-1.4&&(best===null||y>best))best=y}
 return best}
/** The floor nearest to a height, for putting somebody down. */
function floorNear(P,x,z,y=0){let best=null;for(const f of P.floors)if(inBox(f.box,x,z)){const q=floorY(f,x,z);if(best===null||Math.abs(q-y)<Math.abs(best-y))best=q}for(const l of P.lifts)if(inBox(l.box,x,z)&&(best===null||Math.abs(l.y-y)<Math.abs(best-y)))best=l.y;return best}
const deckOf=(P,x,z,g)=>{let best=null,d=9;for(const f of P.floors)if(inBox(f.box,x,z)){const q=Math.abs(floorY(f,x,z)-g);if(q<d){d=q;best=f.deck||'main'}}if(best===null)for(const l of P.lifts)if(inBox(l.box,x,z)&&l.at!==null)best=l.stops[l.at].deck||'main';return best||'main'};
/** The room you stand in. The smallest one wins, so a cupboard inside a hall counts as the cupboard. */
function roomAt(P,x,z,g=0){let best=null,a=1e12;for(const r of P.rooms)if(inBox(r.box,x,z)&&g>=(r.y||0)-1.5&&g<(r.y||0)+(r.h||10)){const s=(r.box[1]-r.box[0])*(r.box[3]-r.box[2]);if(s<a){a=s;best=r}}return best}

/* ---------- a body ---------- */
function body(P,at){const b={x:0,z:0,g:0,y:0,yaw:0,pitch:0,vx:0,vz:0,vt:0,foot:0};if(at)put(P,b,at);return b}
/** Put a body at a stop or a point, at once. */
function put(P,b,s){
 const x=s.at?s.at[0]:s.x,z=s.at?s.at[1]:s.z,f=floorNear(P,x,z,s.y||0);b.x=x;b.z=z;b.g=b.y=f===null?s.y||0:f;b.vx=b.vz=b.vt=0;const l=aimOf(P,b,s);b.yaw=l.yaw;b.pitch=l.pitch;return b}
const aimOf=(P,b,s)=>s.look?toward(s.at?s.at[0]:b.x,b.g+P.eye,s.at?s.at[1]:b.z,s.look):{yaw:s.yaw??b.yaw,pitch:s.pitch??0};
/** Stand at a stop at once. A lift that serves it comes along first, and the look is worked out from the height the floor has then. */
function land(P,b,s){
 put(P,b,s);b.g=b.y=floorNear(P,s.at[0],s.at[1],s.y||0)??s.y??0;for(const l of P.lifts)if(inBox(l.box,b.x,b.z)){const i=l.stops.findIndex(q=>Math.abs(q.y-(s.y||0))<2);if(i>=0){l.at=i;l.to=null;l.y=l.stops[i].y;b.g=b.y=l.y}}
 const v=aimOf(P,b,s);b.yaw=v.yaw;b.pitch=v.pitch;return b}
/** How far a round person at x,z has to move to be clear of one block. */
function push(q,x,z,r){
 let cx,cz,rr=r;
 if(q.seg){const [a,b,c,d]=q.seg,ux=c-a,uz=d-b,t=clamp(((x-a)*ux+(z-b)*uz)/(ux*ux+uz*uz||1),0,1);cx=a+ux*t;cz=b+uz*t;rr=r+q.r}
 else if(q.r!==undefined){cx=q.x;cz=q.z;rr=r+q.r}
 else{cx=clamp(x,q.x0,q.x1);cz=clamp(z,q.z0,q.z1);
  if(cx===x&&cz===z){const l=x-q.x0,rt=q.x1-x,u=z-q.z0,d=q.z1-z,m=Math.min(l,rt,u,d);return m===l?[-l-r,0]:m===rt?[rt+r,0]:m===u?[0,-u-r]:[0,d+r]}}
 const dx=x-cx,dz=z-cz,d=hyp(dx,dz);if(d>=rr)return null;if(d<1e-6)return[rr,0];const k=(rr-d)/d;return[dx*k,dz*k]}
const tall=(P,q,g)=>q.y1>g+P.step&&q.y0<g+P.head,shut=q=>!q.door||q.door.open<.6;
/** One short move. Slides along what it touches. False when there is no way or no floor. */
function shove(P,b,dx,dz){
 let x=b.x+dx,z=b.z+dz;const ride=P.lifts.find(l=>l.to!==null&&inBox(l.box,b.x,b.z));
 if(ride){b.x=clamp(x,ride.box[0]+P.r,ride.box[1]-P.r);b.z=clamp(z,ride.box[2]+P.r,ride.box[3]-P.r);return true}
 for(let k=0;k<5;k++){let hit=0;for(const q of around(P,x,z))if(tall(P,q,b.g)&&shut(q)){const p=push(q,x,z,P.r);if(p){x+=p[0];z+=p[1];hit=Math.max(hit,hyp(p[0],p[1]))}}if(hit<1e-4)break;if(k===4&&hit>.05)return false}
 const f=floorAt(P,x,z,b.g);if(f===null)return false;b.x=x;b.z=z;b.g=f;return true}
const WALK=7,RUN=13;   // feet a second. A person walks at about 4.5; a big hall feels right a little quicker
/** Move a body for dt seconds. want: {f,s} from -1 to 1 along where it looks, or {vx,vz} in the world; turn, tilt, fast. */
function step(P,b,want,dt){
 const sp=want.fast?RUN:WALK;let wx,wz;
 if(want.vx!==undefined){wx=want.vx;wz=want.vz}
 else{let f=want.f||0,s=want.s||0;const n=hyp(f,s);if(n>1){f/=n;s/=n}const c=Math.cos(b.yaw),q=Math.sin(b.yaw);wx=(-q*f+c*s)*sp;wz=(-c*f-q*s)*sp}
 const k=1-Math.exp(-(wx||wz?9:13)*dt);b.vx+=(wx-b.vx)*k;b.vz+=(wz-b.vz)*k;if(hyp(b.vx,b.vz)<.02&&!wx&&!wz)b.vx=b.vz=0;
 b.vt+=((want.turn||0)*2.2-b.vt)*(1-Math.exp(-12*dt));if(Math.abs(b.vt)<.002)b.vt=0;b.yaw+=b.vt*dt;b.pitch=clamp(b.pitch+(want.tilt||0)*1.1*dt,-1.35,1.35);
 const x=b.x,z=b.z,d=hyp(b.vx,b.vz)*dt,n=Math.max(1,Math.ceil(d/(P.r*.5)));
 for(let i=0;i<n&&d>1e-6;i++){const dx=b.vx*dt/n,dz=b.vz*dt/n;if(!(shove(P,b,dx,dz)||shove(P,b,dx,0)||shove(P,b,0,dz)))break}
 const went=hyp(b.x-x,b.z-z);b.foot+=went;if(dt>0&&went<d*.2){b.vx*=.6;b.vz*=.6}   // walking into a wall kills the speed, so letting go of the wall does not fling you
 b.y+=clamp(b.g-b.y,-9*dt,7*dt);return went}

/* ---------- doors and lifts ---------- */
function gates(P,b,dt,ev){
 let moving=false;
 for(const d of P.doors){
  const far=hyp(b.x-d.at[0],b.z-d.at[1]),near=far<d.near&&Math.abs(b.g-d.y)<3,why=d.lock?d.lock():'',pair=(d.with||NONE).some(id=>P.door[id]&&P.door[id].open>.02),was=d.want;
  d.why=near?why||(pair&&d.open<.02?'Wait for the other door to close.':''):'';
  if(d.auto){if(near&&!d.why){d.want=1;d.idle=0}else if(!near||why){d.idle+=dt;if(d.idle>d.hold)d.want=0}}
  else if(d.want&&(pair&&d.open<.02||why))d.want=0;
  if(!d.want&&d.open>0&&far<P.r+.9&&Math.abs(b.g-d.y)<3)d.want=1;   // never shut on somebody
  const to=clamp(d.open+(d.want?dt:-dt)/d.sec,0,1);if(to!==d.open){d.open=to;moving=true}
  if(ev&&was!==d.want)ev('door',d)}
 for(const l of P.lifts)if(l.to!==null){
  moving=true;const on=inBox(l.box,b.x,b.z)&&Math.abs(b.g-l.y)<1.6,a=l.stops[l.at].y,z=l.stops[l.to].y;l.t=Math.min(1,l.t+dt/l.sec);l.y=mix(a,z,ease(l.t));if(on){b.g=b.y=l.y}
  if(l.t>=1){l.at=l.to;l.to=null;if(ev)ev('lift',l)}}
 return moving}
/** Send a lift to one of its stops. Says why when it cannot go. */
function ride(P,id,i){const l=P.lift[id];if(!l)return'There is no lift here.';if(l.to!==null)return'The lift is moving.';if(i===l.at)return'The lift is already here.';l.to=i;l.t=0;return''}

/* ---------- looking ---------- */
/** Does a straight line at a height meet a wall or a big solid? Doors count only when shut. */
function clear(P,ax,az,bx,bz,y,skip){
 for(const q of P.blocks){if(q===skip||q.y0>y||q.y1<y||q.door&&q.door.open>.6||q.seg)continue;const h=slab(q,ax,y,az,bx-ax,0,bz-az);if(h!==null&&h>.001&&h<.999)return false}return true}
/** Where a ray enters a block, as a share of its length. */
function slab(q,x,y,z,dx,dy,dz){
 let a=0,b=1e9;for(const [p,d,lo,hi] of [[x,dx,q.ax0,q.ax1],[y,dy,q.y0,q.y1],[z,dz,q.az0,q.az1]]){if(Math.abs(d)<1e-9){if(p<lo||p>hi)return null;continue}let s=(lo-p)/d,e=(hi-p)/d;if(s>e)[s,e]=[e,s];if(s>a)a=s;if(e<b)b=e;if(a>b)return null}return a}
/** What the eye would touch along a ray: a thing, a floor or something solid. */
function ray(P,x,y,z,d,max=200){
 let t=max,hit=null;
 for(const f of P.floors){const [x0,x1,z0,z1]=f.box;let s;if(!Array.isArray(f.y)){if(Math.abs(d[1])<1e-6)continue;s=(f.y-y)/d[1]}else{const zz=f.along==='z',k=(f.y[1]-f.y[0])/(zz?z1-z0:x1-x0),p=zz?z-z0:x-x0,v=zz?d[2]:d[0],q=d[1]-k*v;if(Math.abs(q)<1e-6)continue;s=(f.y[0]+k*p-y)/q}
  if(s>.05&&s<t&&inBox(f.box,x+d[0]*s,z+d[2]*s)){t=s;hit={kind:'floor'}}}
 for(const q of P.blocks){if(q.door&&q.door.open>.6)continue;const s=slab(q,x,y,z,d[0],d[1],d[2]);if(s!==null&&s>.05&&s<t){t=s;hit={kind:q.door?'door':'solid',door:q.door}}}
 let best=1e9;for(const g of P.things){if(g.hide&&g.hide())continue;const vx=g.at[0]-x,vy=g.at[1]-y,vz=g.at[2]-z,s=vx*d[0]+vy*d[1]+vz*d[2],r=(g.big||.9)+Math.max(0,s)*.02;if(s<.2||s>t+(g.big||.9)+1.2)continue;const off=hyp(vx-d[0]*s,vy-d[1]*s,vz-d[2]*s);if(off<r&&s+off<best){best=s+off;hit={kind:'thing',thing:g,t:s}}}
 if(!hit)return null;const s=hit.kind==='thing'?hit.t:t;return{...hit,t:s,x:x+d[0]*s,y:y+d[1]*s,z:z+d[2]*s}}
/** The one thing the prompt should offer: near enough, in view, and not behind a wall. */
function aim(P,b){
 const x=b.x,y=b.y+P.eye,z=b.z,d=facing(b.yaw,b.pitch);let best=null,low=1e9;
 for(const g of P.things){if(g.hide&&g.hide())continue;const vx=g.at[0]-x,vy=g.at[1]-y,vz=g.at[2]-z,l=hyp(vx,vy,vz)||1e-6;if(l>(g.reach||6))continue;
  const c=(vx*d[0]+vy*d[1]+vz*d[2])/l;if(c<(l<2.8?.35:.74))continue;const s=(1-c)*4+l*.07;if(s<low&&clear(P,x,z,mix(x,g.at[0],.86),mix(z,g.at[2],.86),Math.min(y,b.g+4.6))){low=s;best=g}}
 return best}

/* ---------- finding the way ---------- */
/** A grid of where a person fits on one deck: 0 no, 1 yes, 2 yes but close to a wall. Made once, when first needed. */
function grid(P,deck='main'){
 if(P.nav[deck])return P.nav[deck];
 const fl=P.floors.filter(f=>(f.deck||'main')===deck);for(const l of P.lifts)for(const s of l.stops)if((s.deck||'main')===deck)fl.push({box:l.box,y:s.y});
 if(!fl.length)return null;
 const c=(P.decks[deck]||{}).cell||P.cell,x0=Math.min(...fl.map(f=>f.box[0])),x1=Math.max(...fl.map(f=>f.box[1])),z0=Math.min(...fl.map(f=>f.box[2])),z1=Math.max(...fl.map(f=>f.box[3]));
 const w=Math.max(1,Math.round((x1-x0)/c)),h=Math.max(1,Math.round((z1-z0)/c)),m=new Uint8Array(w*h),y=new Float32Array(w*h).fill(NaN),cx=(x1-x0)/w,cz=(z1-z0)/h;
 for(const f of fl)for(let j=Math.max(0,Math.floor((f.box[2]-z0)/cz-.5));j<h;j++){const z=z0+(j+.5)*cz;if(z>f.box[3])break;if(z<f.box[2])continue;for(let i=Math.max(0,Math.floor((f.box[0]-x0)/cx-.5));i<w;i++){const x=x0+(i+.5)*cx;if(x>f.box[1])break;if(x<f.box[0])continue;const v=floorY(f,x,z),k=j*w+i;if(!(y[k]>=v)){y[k]=v;m[k]=1}}}
 // Only the cells a block could touch are tested, so an empty lot costs nothing.
 for(const q of P.blocks){if(q.door)continue;const r=P.r-.04,i0=Math.max(0,Math.floor((q.ax0-r-x0)/cx-.5)),i1=Math.min(w-1,Math.ceil((q.ax1+r-x0)/cx)),j0=Math.max(0,Math.floor((q.az0-r-z0)/cz-.5)),j1=Math.min(h-1,Math.ceil((q.az1+r-z0)/cz));for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const k=j*w+i;if(m[k]&&tall(P,q,y[k])&&push(q,x0+(i+.5)*cx,z0+(j+.5)*cz,r))m[k]=0}}
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){const k=j*w+i;if(m[k]===1&&(!i||!j||i===w-1||j===h-1||!m[k-1]||!m[k+1]||!m[k-w]||!m[k+w]))m[k]=2}
 return P.nav[deck]={deck,x0,z0,w,h,cx,cz,m,y}}
/** The nearest cell somebody can stand in. */
function snap(P,G,x,z,g,far=9){
 const i=Math.floor((x-G.x0)/G.cx),j=Math.floor((z-G.z0)/G.cz),R=Math.ceil(far/Math.min(G.cx,G.cz));let best=-1,low=1e9;
 for(let q=0;q<=R;q++){if(best>=0&&q*Math.min(G.cx,G.cz)>low+1)break;for(let b=-q;b<=q;b++)for(let a=-q;a<=q;a+=Math.abs(b)===q?1:2*q||1){const u=i+a,v=j+b;if(u<0||v<0||u>=G.w||v>=G.h)continue;const k=v*G.w+u;if(!G.m[k])continue;const d=hyp(G.x0+(u+.5)*G.cx-x,G.z0+(v+.5)*G.cz-z)+(g===undefined?0:Math.abs(G.y[k]-g)*3)+(G.m[k]===2?.15:0);if(d<low){low=d;best=k}}}
 return best}
/** A* over one deck, then pulled tight. Points are [x,z]. Null when there is no way. */
function route(P,G,from,to,g,yTo){
 const s=snap(P,G,from[0],from[1],g),e=snap(P,G,to[0],to[1],yTo);if(s<0||e<0)return null;const {w,h,m,y}=G,N=w*h,cost=new Float32Array(N).fill(1e9),back=new Int32Array(N).fill(-1),done=new Uint8Array(N),heap=[],rank=[];
 const ex=e%w,ez=(e/w)|0,guess=k=>{const a=Math.abs(k%w-ex),b=Math.abs(((k/w)|0)-ez);return Math.max(a,b)+.414*Math.min(a,b)};
 const add=(k,f)=>{let i=heap.length;heap.push(k);rank.push(f);while(i){const p=(i-1)>>1;if(rank[p]<=f)break;heap[i]=heap[p];rank[i]=rank[p];i=p}heap[i]=k;rank[i]=f};
 const take=()=>{const top=heap[0],k=heap.pop(),f=rank.pop(),n=heap.length;if(n){let i=0;for(;;){let c=2*i+1;if(c>=n)break;if(c+1<n&&rank[c+1]<rank[c])c++;if(rank[c]>=f)break;heap[i]=heap[c];rank[i]=rank[c];i=c}heap[i]=k;rank[i]=f}return top};
 cost[s]=0;add(s,guess(s));
 while(heap.length){const k=take();if(done[k])continue;done[k]=1;if(k===e)break;const i=k%w,j=(k/w)|0;
  for(let b=-1;b<=1;b++)for(let a=-1;a<=1;a++){if(!a&&!b)continue;const u=i+a,v=j+b;if(u<0||v<0||u>=w||v>=h)continue;const q=v*w+u;if(!m[q]||done[q]||Math.abs(y[q]-y[k])>P.step)continue;if(a&&b&&(!m[j*w+u]||!m[v*w+i]))continue;const c=cost[k]+(a&&b?1.414:1)*(m[q]===2?1.7:1);if(c<cost[q]-1e-4){cost[q]=c;back[q]=k;add(q,c+guess(q))}}}
 if(!done[e])return null;
 const cells=[];for(let k=e;k>=0;k=back[k])cells.push(k);cells.reverse();const at=k=>[G.x0+(k%w+.5)*G.cx,G.z0+(((k/w)|0)+.5)*G.cz];
 // Pull the string tight: skip every corner that a straight line can pass.
 const open=(a,b)=>{const ax=a%w,az=(a/w)|0,bx=b%w,bz=(b/w)|0,n=Math.ceil(hyp(bx-ax,bz-az)*2.5);let last=y[a];for(let i=1;i<=n;i++){const u=mix(ax,bx,i/n),v=mix(az,bz,i/n);for(const [p,q] of [[-.28,0],[.28,0],[0,-.28],[0,.28]]){const k=Math.round(v+q)*w+Math.round(u+p);if(!m[k]||Math.abs(y[k]-last)>P.step)return false}last=y[Math.round(v)*w+Math.round(u)]}return true};
 const out=[at(s)];for(let i=0;i<cells.length-1;){let j=Math.min(cells.length-1,i+90);while(j>i+1&&!open(cells[i],cells[j]))j--;out.push(at(cells[j]));i=j}
 const end=out[out.length-1];if(hyp(end[0]-to[0],end[1]-to[1])<Math.max(1.2,G.cx*1.6)&&fits(P,to[0],to[1],y[e]))out.push([to[0],to[1]]);out.shift();return out.length?out:[at(e)]}
/** Is there room to stand exactly here? */
const fits=(P,x,z,g)=>floorAt(P,x,z,g)!==null&&!around(P,x,z).some(q=>!q.door&&tall(P,q,g)&&push(q,x,z,P.r-.04));
/** The whole trip, across decks: a list of {walk:[points]} and {ride:lift id,to:stop number}. */
function trip(P,b,to,yTo){
 const A=deckOf(P,b.x,b.z,b.g),B=deckOf(P,to[0],to[1],yTo===undefined?floorNear(P,to[0],to[1],b.g)??0:yTo),here=[b.x,b.z];
 if(A===B){const G=grid(P,A),w=G&&route(P,G,here,to,b.g,yTo);return w&&[{walk:w}]}
 const edges=[];for(const l of P.links){edges.push({from:l.from,to:l.to,a:l.a,b:l.b},{from:l.to,to:l.from,a:l.b,b:l.a})}
 for(const l of P.lifts){const c=[(l.box[0]+l.box[1])/2,(l.box[2]+l.box[3])/2];l.stops.forEach((s,i)=>l.stops.forEach((e,j)=>{if(i!==j&&(s.deck||'main')!==(e.deck||'main'))edges.push({from:s.deck||'main',to:e.deck||'main',a:c,b:c,ride:l.id,stop:j,call:i})}))}
 let best=null;const look=(deck,at,seen,list,far)=>{if(best&&far>=best.far)return;if(deck===B){const f=far+hyp(at[0]-to[0],at[1]-to[1]);if(!best||f<best.far)best={far:f,list};return}for(const e of edges)if(e.from===deck&&!seen.includes(e.to))look(e.to,e.b,[...seen,e.to],[...list,e],far+hyp(at[0]-e.a[0],at[1]-e.a[1])+(e.ride?20:0))};
 look(A,here,[A],[],0);if(!best)return null;
 const legs=[];let at=here,g=b.g,deck=A;
 for(const e of best.list){const G=grid(P,deck),w=G&&route(P,G,at,e.a,g);if(!w)return null;if(e.ride)legs.push({ride:e.ride,to:e.call,call:1});legs.push({walk:w});if(e.ride){legs.push({ride:e.ride,to:e.stop});g=P.lift[e.ride].stops[e.stop].y}else g=floorNear(P,e.b[0],e.b[1],g)??g;at=e.b;deck=e.to}
 const G=grid(P,deck),w=G&&route(P,G,at,to,g,yTo);if(!w)return null;legs.push({walk:w});return legs}
const lengthOf=(b,legs)=>{let x=b.x,z=b.z,d=0;for(const l of legs)for(const p of l.walk||[]){d+=hyp(p[0]-x,p[1]-z);[x,z]=p}return d};
/** Take the next bit of a trip. Returns 'go', 'wait' (a door or a lift is in the way), 'stuck' or 'done'. w: {legs,i,k,slow}. */
function follow(P,b,w,dt){
 const L=w.legs[w.i];if(!L)return'done';
 if(L.ride){const l=P.lift[L.ride];if(l.at===L.to&&l.to===null){w.i++;w.k=0;return'go'}if(l.to===null)ride(P,L.ride,L.to);step(P,b,{vx:0,vz:0},dt);return'wait'}
 const p=L.walk[w.k];if(!p){w.i++;w.k=0;return w.legs[w.i]?'go':'done'}
 const dx=p[0]-b.x,dz=p[1]-b.z,d=hyp(dx,dz),last=w.k===L.walk.length-1;
 if(d<(last?.22:.8)){w.k++;w.off=0;return follow(P,b,w,0)}
 const sp=Math.min(w.fast||WALK,last&&!w.legs[w.i+1]?Math.max(1.1,d*3.2):99),went=step(P,b,{vx:dx/d*sp,vz:dz/d*sp},dt);
 const why=P.doors.find(q=>q.open<.6&&hyp(q.at[0]-b.x,q.at[1]-b.z)<q.near+.4&&(q.want||q.why||q.auto));
 w.off=went>sp*dt*.25||!dt?0:(w.off||0)+dt;if(w.off>(why?9:1.2))return'stuck';return w.off&&why?'wait':'go'}

const core={place,body,put,land,step,gates,ride,ray,aim,clear,grid,trip,follow,lengthOf,roomAt,floorAt,floorNear,deckOf,fits,facing,toward,turn,WALK,RUN};
if(typeof module!=='undefined'&&module.exports){module.exports=core;return}

/* ================================================================ hands, eyes and buttons ================================================================ */
const CSS=`.walk{position:absolute;inset:0;overflow:hidden;touch-action:none;outline:none;cursor:grab;user-select:none;-webkit-user-select:none}.walk.drag{cursor:grabbing}.walk.over{cursor:pointer}
.walk:focus-visible::after{content:"";position:absolute;inset:3px;border:3px solid #55eafa;border-radius:10px;pointer-events:none}
.walk-ui{position:absolute;inset:0;pointer-events:none;font:600 14px/1.35 inherit;font-family:inherit;color:#edf6fb}
.walk-ui button{pointer-events:auto;font:inherit;color:inherit;background:#0b1a26e6;border:1px solid #3a5f75;border-radius:10px;min-height:44px;padding:8px 14px;cursor:pointer}
.walk-ui button:hover{border-color:#55eafa}.walk-ui button:focus-visible{outline:3px solid #55eafa;outline-offset:2px}.walk-ui button[aria-disabled=true]{opacity:.55}
.walk-dot{position:absolute;left:50%;top:50%;width:6px;height:6px;margin:-3px;border-radius:50%;background:#edf6fbcc;box-shadow:0 0 0 1.5px #08131d99;transition:transform .15s}.walk-dot.on{transform:scale(2.2);background:#ffc759}
.walk-use{position:absolute;left:50%;bottom:84px;transform:translateX(-50%);display:flex;gap:10px;align-items:center;width:max-content;max-width:min(92%,30em);text-align:left;background:#ffc759!important;color:#0b1a26!important;border-color:#ffc759!important;box-shadow:0 6px 24px #0008}.walk-use[hidden]{display:none}
.walk-use kbd{font:700 12px/1 inherit;font-family:inherit;border:1.5px solid #0b1a2699;border-radius:5px;padding:4px 7px}
.walk-bar{position:absolute;left:50%;bottom:16px;transform:translateX(-50%);display:flex;gap:8px;align-items:stretch;max-width:96%}.walk-next{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:290px}.walk-next b{color:#55eafa;font-weight:700}
.walk-list{position:absolute;left:50%;bottom:72px;transform:translateX(-50%);width:min(94%,560px);max-height:min(60%,420px);overflow:auto;pointer-events:auto;background:#0b1a26;border:1px solid #3a5f75;border-radius:12px;padding:12px 14px;box-shadow:0 14px 40px #000a}.walk-list[hidden]{display:none}
.walk-list h3{margin:6px 0 8px;font-size:13px;font-weight:700;color:#a9c0cf}.walk-list ul{list-style:none;margin:0 0 10px;padding:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(168px,1fr));gap:6px}.walk-list button{width:100%;text-align:left;min-height:44px;padding:7px 11px}.walk-list button[aria-current=true]{border-color:#55eafa;color:#55eafa}
.walk-map{position:absolute;right:12px;top:12px;width:190px;height:136px;border-radius:10px;border:1px solid #3a5f75;background:#0b1a26d9;pointer-events:auto;cursor:pointer}.walk-map[hidden]{display:none}
.walk-stick{position:absolute;width:112px;height:112px;margin:-56px;border-radius:50%;border:2px solid #edf6fb66;background:#08131d55}.walk-stick i{position:absolute;left:50%;top:50%;width:46px;height:46px;margin:-23px;border-radius:50%;background:#edf6fbcc}.walk-stick[hidden]{display:none}
.walk-tip{position:absolute;left:50%;bottom:140px;transform:translateX(-50%);background:#0b1a26e6;border:1px solid #3a5f75;border-radius:10px;padding:8px 14px;max-width:min(88%,520px);text-align:center;transition:opacity .4s}.walk-tip.gone{opacity:0}
.walk-fade{position:absolute;inset:0;background:#08131d;opacity:0;transition:opacity .18s}.walk-fade.on{opacity:1}
.walk-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
@media(max-width:720px){.walk-tip{bottom:124px;width:calc(100% - 20px);max-width:none}.walk-map{width:112px;height:82px;right:8px;top:8px}.walk-bar{bottom:10px;gap:6px}.walk-next{max-width:46vw}.walk-use{bottom:70px}.walk-ui button{padding:8px 11px}.walk-list{bottom:62px}}
@media(pointer:coarse){.walk-use kbd{display:none}}   /* a phone has no E key */
@media(max-width:359px){.walk-ui .walk-use{font-size:13px;padding:8px 10px;max-width:calc(100% - 12px)}}
@media(prefers-reduced-motion:reduce){.walk-fade,.walk-tip,.walk-dot{transition:none}}`;
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])),val=(v,...a)=>typeof v==='function'?v(...a):v;
const touchy=()=>matchMedia('(pointer:coarse)').matches;

/** Start walking. o: {el, world, start, pose(p), wake(), calm(), fov, tip, on:{room,stop,use,near,say,foot,door,lift,leave}}.
    `el` is a positioned box over the picture. The host draws the picture: it is told the eye by pose({x,y,z,yaw,pitch,fov}) and calls tick(seconds) before each frame. */
function walk(o){
 if(!document.getElementById('rig-walk-css')){const s=document.createElement('style');s.id='rig-walk-css';s.textContent=CSS;document.head.append(s)}
 const on=o.on||{},calm=o.calm||(()=>matchMedia('(prefers-reduced-motion:reduce)').matches),wake=o.wake||(()=>{}),el=o.el;
 let P=place(o.world),b=body(P,P.stop[o.start]||P.stops[0]||{x:0,z:0}),W=null,near=null,room=null,at=P.stops.findIndex(s=>s.id===(o.start||(P.stops[0]||{}).id)),live=true,fov=typeof o.fov==='number'?o.fov:64,zoom=1,zoomTo=1,bob=0,look=null,after=null,dirty=true,lastFoot=0,tipT=0;
 const lens=()=>typeof o.fov==='function'?o.fov():fov;
 const keys=new Set,box=document.createElement('div'),ui=document.createElement('div');box.className='walk';ui.className='walk-ui';box.tabIndex=0;box.setAttribute('role','application');
 box.setAttribute('aria-label',o.label||'Walk around');box.setAttribute('aria-describedby','walk-how');
 ui.innerHTML=`<p id="walk-how" class="walk-sr">W A S D or the arrow keys walk and turn. Drag to look. E uses what is in front of you. N goes to the next stop and P to the last one. G opens the list of places. M hides the map.</p>
<div class="walk-fade"></div><div class="walk-dot" aria-hidden="true"></div><canvas class="walk-map" aria-hidden="true"></canvas><div class="walk-stick" hidden aria-hidden="true"><i></i></div><p class="walk-tip gone" aria-hidden="true"></p>
<button type="button" class="walk-use" hidden><kbd aria-hidden="true">E</kbd><span></span></button><div class="walk-list" id="walk-list" hidden></div>
<div class="walk-bar"><button type="button" class="walk-prev" aria-label="Last stop">&#8592;</button><button type="button" class="walk-next"></button><button type="button" class="walk-go" aria-expanded="false" aria-controls="walk-list">Places</button></div><p class="walk-sr" aria-live="polite" data-say></p>`;
 el.append(box,ui);const $=s=>ui.querySelector(s),use=$('.walk-use'),next=$('.walk-next'),list=$('.walk-list'),map=$('.walk-map'),dot=$('.walk-dot'),stick=$('.walk-stick'),tip=$('.walk-tip'),fade=$('.walk-fade'),sayEl=$('[data-say]');

 const say=t=>{if(!t)return;sayEl.textContent='';requestAnimationFrame(()=>sayEl.textContent=t);on.say&&on.say(t)};
 const hint=(t,sec=5)=>{tip.textContent=t;tip.classList.remove('gone');tipT=sec};
 const stopHere=()=>{W=null;after=null};
 const eye=()=>({x:b.x,y:b.y+P.eye+bob,z:b.z,yaw:b.yaw,pitch:b.pitch,fov:lens()*zoom});
 const tellNext=()=>{const n=P.stops.length;if(!n)return;const s=P.stops[(at+1)%n];next.innerHTML=`${at+1>=n?'Start again':'Next'}: <b>${esc(s.name)}</b>`;next.setAttribute('aria-label',`${at+1>=n?'Start again at':'Go to the next stop,'} ${s.name}`)};

 /* ---------- going places ---------- */
 const cutTo=f=>{if(calm()){f();wake();return}fade.classList.add('on');setTimeout(()=>{f();wake();requestAnimationFrame(()=>fade.classList.remove('on'))},190)};
 function arrive(s){const i=P.stops.indexOf(s);if(i>=0){at=i;tellNext()}say([s.name,val(s.say)].filter(Boolean).join('. '));on.stop&&on.stop(s);dirty=true}
 /** Go to a named place. how: 'walk' (the default), or 'cut' to be there at once. Resolves when you get there. */
 function visit(id,how){
  const s=typeof id==='string'?P.stop[id]:id;if(!s)return Promise.resolve(false);stopHere();shutList();
  return new Promise(done=>{
   const there=()=>{const l=aimOf(P,b,s);look={yaw:l.yaw,pitch:l.pitch,then:()=>{arrive(s);done(true)}};if(calm()){b.yaw=l.yaw;b.pitch=l.pitch;const f=look.then;look=null;f()}wake()};
   const jump=()=>cutTo(()=>{land(P,b,s);arrive(s);done(true)});
   if(how==='cut'||calm())return jump();
   const legs=trip(P,b,s.at,s.y);if(!legs)return jump();const far=lengthOf(b,legs);if(far>(o.far||260))return jump();
   W={legs,i:0,k:0,fast:clamp(far/9,WALK,15),turn:true};after=ok=>ok?there():jump();wake()})}
 /** Walk to a point on the floor. */
 function to(x,z,y,then){const legs=trip(P,b,[x,z],y);if(!legs)return false;stopHere();W={legs,i:0,k:0,fast:clamp(lengthOf(b,legs)/7,WALK,13),turn:true};after=then||null;wake();return true}
 /** Use a thing, walking up to it first when it is out of reach. */
 function reach(id){
  const g=typeof id==='string'?P.thing[id]:id;if(!g)return;shutList();
  const act=()=>{const l=toward(b.x,b.y+P.eye,b.z,g.at);look={yaw:l.yaw,pitch:clamp(l.pitch,-1.1,1.1)};if(calm()){b.yaw=look.yaw;b.pitch=look.pitch;look=null}doIt(g)};
  if(hyp(g.at[0]-b.x,g.at[2]-b.z)<=(g.reach||6)*.95&&clear(P,b.x,b.z,mix(b.x,g.at[0],.86),mix(b.z,g.at[2],.86),b.g+4.6)&&!g.far)return act();
  const s=g.stand||[g.at[0],g.at[2]],y=g.y;if(calm()){cutTo(()=>{const f=floorNear(P,s[0],s[1],y??b.g),G=grid(P,deckOf(P,s[0],s[1],f??0)),k=G?snap(P,G,s[0],s[1],f??undefined):-1;if(k>=0){b.x=G.x0+(k%G.w+.5)*G.cx;b.z=G.z0+(((k/G.w)|0)+.5)*G.cz;b.g=b.y=G.y[k]}act()});return}
  if(!to(s[0],s[1],y,()=>act()))act()}
 function doIt(g){const r=g.use?g.use(api,g):'';on.use&&on.use(g,r);if(typeof r==='string'&&r)say(r);near=null;dirty=true;wake()}
 const nextStop=d=>{const n=P.stops.length;if(n)visit(P.stops[((at<0&&d<0?0:at)+d+n)%n].id)};

 /* ---------- the list of places and things ---------- */
 function fillList(){
  const here=room,th=P.things.filter(g=>!(g.hide&&g.hide())&&(g.room?here&&g.room===here.id:here&&inBox(here.box,g.at[0],g.at[2],.6)&&Math.abs((here.y||0)-b.g)<4));
  list.innerHTML=(th.length?`<h3>Here, in the ${esc(here.name.toLowerCase())}</h3><ul>${th.map(g=>`<li><button type="button" data-thing="${esc(g.id)}">${esc(val(g.verb)||val(g.name))}</button></li>`).join('')}</ul>`:'')+`<h3>Go to</h3><ul>${P.stops.map((s,i)=>`<li><button type="button" data-stop="${esc(s.id)}"${i===at?' aria-current="true"':''}>${esc(s.name)}</button></li>`).join('')}</ul>`}
 const shutList=back=>{if(list.hidden)return;list.hidden=true;$('.walk-go').setAttribute('aria-expanded','false');if(back)$('.walk-go').focus()};
 const openList=()=>{if(!list.hidden)return shutList(true);fillList();list.hidden=false;$('.walk-go').setAttribute('aria-expanded','true');list.querySelector('button')?.focus()};
 ui.addEventListener('click',e=>{const t=e.target.closest('button');if(!t)return;if(t===use){if(near)doIt(near)}else if(t===next)nextStop(1);else if(t.classList.contains('walk-prev'))nextStop(-1);else if(t.classList.contains('walk-go'))openList();else if(t.dataset.stop){visit(t.dataset.stop);box.focus({preventScroll:true})}else if(t.dataset.thing){reach(t.dataset.thing);box.focus({preventScroll:true})}});

 /* ---------- keys ---------- */
 const MOVE={w:'f',arrowup:'f',s:'b',arrowdown:'b',a:'l',d:'r',arrowleft:'tl',arrowright:'tr',r:'up',pageup:'up',f:'down',pagedown:'down',shift:'fast'};
 function keydown(e){
  if(!live||e.altKey||e.ctrlKey||e.metaKey||/^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName))return;const k=e.key.toLowerCase(),button=e.target.tagName==='BUTTON',m=MOVE[k];
  if(m){if(list.contains(e.target)&&k.startsWith('arrow'))return;keys.add(m);if(m!=='fast'){stopHere();look=null;e.preventDefault()}wake();return}
  if(k==='e'||(k==='enter'||k===' ')&&!button){if(near)doIt(near);else hint('Nothing in reach. Walk up to something, or press N for the next stop.',3);wake()}
  else if(k==='n')nextStop(1);else if(k==='p')nextStop(-1);else if(k==='g')openList();else if(k==='m')map.hidden=!map.hidden;else if(k==='home'){look={yaw:b.yaw,pitch:0};wake()}
  else if(k==='escape'){if(!list.hidden)shutList(true);else if(document.pointerLockElement===box)document.exitPointerLock();else if(on.leave)on.leave();else return}
  else return;
  e.preventDefault();e.stopPropagation()}
 const keyup=e=>{const m=MOVE[e.key.toLowerCase()];if(m){keys.delete(m);wake()}},blur=()=>{keys.clear();endTouch()};
 el.addEventListener('keydown',keydown);addEventListener('keyup',keyup);addEventListener('blur',blur);

 /* ---------- mouse and touch: drag to look, tap to walk or use, left thumb to walk ---------- */
 const ptr=new Map;let thumb=null;
 const rayAt=e=>{const r=box.getBoundingClientRect(),u=(e.clientX-r.left)/r.width*2-1,v=1-(e.clientY-r.top)/r.height*2,t=Math.tan(lens()*zoom*PI/360),a=r.width/r.height,p=eye(),cx=Math.cos(p.yaw),sx=Math.sin(p.yaw),cp=Math.cos(p.pitch),sp=Math.sin(p.pitch);
  const X=u*t*a,Y=v*t,y1=Y*cp+sp,z1=Y*sp-cp,n=hyp(X,y1,z1);return ray(P,p.x,p.y,p.z,[(cx*X+sx*z1)/n,y1/n,(-sx*X+cx*z1)/n])};
 const endTouch=()=>{thumb=null;stick.hidden=true;ptr.clear();box.classList.remove('drag')};
 box.addEventListener('pointerdown',e=>{
  if(e.button)return;box.focus({preventScroll:true});shutList();const r=box.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top,p={x:e.clientX,y:e.clientY,x0:e.clientX,y0:e.clientY,t:performance.now(),far:0};
  if(e.pointerType==='touch'&&!thumb&&x<r.width*.42&&y>r.height*.3){p.thumb=true;thumb=p;p.u=p.v=0;stick.style.left=x+'px';stick.style.top=y+'px';stick.firstChild.style.transform=''}
  ptr.set(e.pointerId,p);try{box.setPointerCapture(e.pointerId)}catch{}});
 box.addEventListener('pointermove',e=>{
  const p=ptr.get(e.pointerId);
  if(document.pointerLockElement===box){b.yaw-=e.movementX*.0022*zoom;b.pitch=clamp(b.pitch-e.movementY*.0022*zoom,-1.35,1.35);look=null;wake();return}
  if(!p){if(e.pointerType==='mouse'){const h=rayAt(e);box.classList.toggle('over',!!h&&(h.kind==='thing'||h.kind==='floor'&&h.t<60))}return}
  const dx=e.clientX-p.x,dy=e.clientY-p.y;p.x=e.clientX;p.y=e.clientY;p.far+=Math.abs(dx)+Math.abs(dy);if(p.far<6)return;
  if(p.thumb){const u=clamp((p.x-p.x0)/46,-1,1),v=clamp((p.y-p.y0)/46,-1,1);p.u=u;p.v=v;stick.hidden=false;stick.firstChild.style.transform=`translate(${u*34}px,${v*34}px)`;stopHere();look=null}
  else{const k=e.pointerType==='touch'?.0058:.0042;b.yaw+=dx*k*zoom;b.pitch=clamp(b.pitch+dy*k*zoom,-1.35,1.35);look=null;if(W)W.turn=false;box.classList.add('drag')}
  wake()});
 const up=e=>{const p=ptr.get(e.pointerId);if(!p)return;ptr.delete(e.pointerId);if(p.thumb){thumb=null;stick.hidden=true}if(![...ptr.values()].some(q=>!q.thumb))box.classList.remove('drag');
  if(e.type==='pointerup'&&p.far<8&&performance.now()-p.t<450)tap(e);wake()};
 box.addEventListener('pointerup',up);box.addEventListener('pointercancel',up);
 function tap(e){
  const h=rayAt(e);if(!h)return;if(h.kind==='thing')return reach(h.thing);
  let x=h.x,z=h.z;if(h.kind!=='floor'){const d=hyp(x-b.x,z-b.z)||1;x-=(x-b.x)/d*(P.r+.5);z-=(z-b.z)/d*(P.r+.5)}
  if(!to(x,z,h.kind==='floor'?h.y:undefined))hint('There is no way to walk there.',2.5)}
 box.addEventListener('wheel',e=>{e.preventDefault();zoomTo=clamp(zoomTo*Math.exp(e.deltaY*.0012),.42,1);wake()},{passive:false});
 box.addEventListener('dblclick',e=>e.preventDefault());

 /* ---------- the map ---------- */
 let M=null;
 function drawMap(){
  if(map.hidden||!map.clientWidth)return;const dpr=Math.min(2,devicePixelRatio||1),w=map.clientWidth,h=map.clientHeight,deck=deckOf(P,b.x,b.z,b.g);if(map.width!==w*dpr){map.width=w*dpr;map.height=h*dpr}
  const rs=P.rooms.filter(r=>(r.deck||'main')===deck&&r.map!==false);if(!rs.length)return;const g=map.getContext('2d'),X0=Math.min(...rs.map(r=>r.box[0])),X1=Math.max(...rs.map(r=>r.box[1])),Z0=Math.min(...rs.map(r=>r.box[2])),Z1=Math.max(...rs.map(r=>r.box[3])),k=Math.min((w-16)/(X1-X0),(h-16)/(Z1-Z0)),ox=(w-(X1-X0)*k)/2-X0*k,oz=(h-(Z1-Z0)*k)/2-Z0*k;M={k,ox,oz};
  g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,w,h);const rect=(q,c)=>{g.fillStyle=c;g.fillRect(q[0]*k+ox,q[2]*k+oz,(q[1]-q[0])*k,(q[3]-q[2])*k)};
  for(const r of [...rs].sort((p,q)=>(q.out?1:0)-(p.out?1:0)))rect(r.box,r===room?'#2c6f86':r.out?'#12291f':'#173243');
  g.fillStyle='#5d7f92';for(const q of P.blocks)if(!q.door&&!q.wall&&!q.seg&&q.y1>b.g+P.step&&q.y0<b.g+5)g.fillRect(q.ax0*k+ox,q.az0*k+oz,Math.max(.7,(q.ax1-q.ax0)*k),Math.max(.7,(q.az1-q.az0)*k));
  g.fillStyle='#d5e4ec';for(const q of P.bits)if(q.y0<b.g+4&&q.y1>b.g+1&&!q.seg)g.fillRect(q.x0*k+ox,q.z0*k+oz,Math.max(1,(q.x1-q.x0)*k),Math.max(1,(q.z1-q.z0)*k));
  P.stops.forEach((s,i)=>{if(!inBox([X0,X1,Z0,Z1],s.at[0],s.at[1]))return;g.fillStyle=i===(at+1)%P.stops.length?'#ffc759':'#55eafa';g.beginPath();g.arc(s.at[0]*k+ox,s.at[1]*k+oz,i===(at+1)%P.stops.length?3:1.8,0,7);g.fill()});
  g.save();g.translate(clamp(b.x*k+ox,6,w-6),clamp(b.z*k+oz,6,h-6));g.rotate(-b.yaw);g.fillStyle='#fff';g.strokeStyle='#08131d';g.lineWidth=1.5;g.beginPath();g.moveTo(0,-7);g.lineTo(5,5);g.lineTo(0,2.5);g.lineTo(-5,5);g.closePath();g.stroke();g.fill();g.restore()}
 map.addEventListener('click',e=>{if(!M)return;const r=map.getBoundingClientRect(),x=(e.clientX-r.left-M.ox)/M.k,z=(e.clientY-r.top-M.oz)/M.k;if(!to(x,z))hint('There is no way to walk there.',2.5)});

 /* ---------- every frame ---------- */
 let mapT=0,seen='';
 function tick(dt){
  if(!live)return false;dt=Math.min(dt,.05);let busy=false;const has=k=>keys.has(k)?1:0;pad();
  const f=has('f')-has('b')+(thumb?-thumb.v:0)+padIn.f,s=has('r')-has('l')+(thumb?thumb.u:0)+padIn.s,t=has('tl')-has('tr')+padIn.t,u=has('up')-has('down')+padIn.u;
  if(W){busy=true;const r=follow(P,b,W,dt);if(W.turn&&hyp(b.vx,b.vz)>1.5){const y=turn(b.yaw,Math.atan2(-b.vx,-b.vz));b.yaw+=clamp(y,-1,1)*Math.min(1,dt*3.4);b.pitch+=(-.03-b.pitch)*Math.min(1,dt*2)}
   if(r==='done'||r==='stuck'){const g=after;W=null;after=null;g&&g(r==='done')}}
  else{const went=step(P,b,{f,s,turn:t,tilt:u,fast:has('fast')},dt);busy=went>1e-4||!!(f||s||t||u||b.vt)||b.vx!==0||b.vz!==0}
  if(Math.abs(b.g-b.y)>.001)busy=true;
  if(look&&!W){const dy=turn(b.yaw,look.yaw),dp=look.pitch-b.pitch,k=Math.min(1,dt*5.5);b.yaw+=dy*k;b.pitch+=dp*k;busy=true;if(Math.abs(dy)<.012&&Math.abs(dp)<.012){const g=look.then;look=null;g&&g()}}
  if(gates(P,b,dt,(k,q)=>{on[k]&&on[k](q);if(k==='lift')say(q.name+', '+q.stops[q.at].name)}))busy=true;
  if(Math.abs(zoomTo-zoom)>.001){zoom+=(zoomTo-zoom)*Math.min(1,dt*10);busy=true}
  const v=hyp(b.vx,b.vz);bob=calm()||v<.5?bob*Math.max(0,1-dt*8):Math.sin(b.foot*2.05)*.055*Math.min(1,v/WALK);
  if(b.foot-lastFoot>3.05&&v>1){lastFoot=b.foot;on.foot&&on.foot(b,P.floors.find(q=>inBox(q.box,b.x,b.z)&&Math.abs(floorY(q,b.x,b.z)-b.g)<.1))}
  const r=roomAt(P,b.x,b.z,b.g);if(r&&r!==room){const first=!room;room=r;on.room&&on.room(r);if(!first&&!W)say(r.name);dirty=true;if(!list.hidden)fillList()}
  const g=aim(P,b);if(g!==near||g&&seen!==val(g.verb)){near=g;seen=g?val(g.verb)||val(g.name):'';use.hidden=!g;dot.classList.toggle('on',!!g);if(g)use.lastChild.textContent=seen;on.near&&on.near(g)}
  const d=P.doors.find(q=>q.why&&hyp(q.at[0]-b.x,q.at[1]-b.z)<3.4);if(d&&d.said!==d.why){d.said=d.why;hint(d.why,3);say(d.why)}else for(const q of P.doors)if(!q.why)q.said='';
  if(tipT>0){tipT-=dt;busy=true;if(tipT<=0)tip.classList.add('gone')}
  mapT-=dt;if(busy&&mapT<=0||dirty){mapT=.08;dirty=false;drawMap()}
  o.pose(eye());return busy}
 // A game controller, when one is plugged in: left stick walks, right stick looks, A uses, the bumpers change stops.
 const padIn={f:0,s:0,t:0,u:0},was=[];
 function pad(){const g=navigator.getGamepads&&[...navigator.getGamepads()].find(q=>q&&q.connected);padIn.f=padIn.s=padIn.t=padIn.u=0;if(!g)return;const ax=i=>Math.abs(g.axes[i]||0)>.16?g.axes[i]:0;padIn.s=ax(0);padIn.f=-ax(1);padIn.t=-ax(2);padIn.u=-ax(3);if(padIn.f||padIn.s)stopHere();
  g.buttons.forEach((q,i)=>{if(q.pressed&&!was[i]){if(i===0&&near)doIt(near);if(i===5)nextStop(1);if(i===4)nextStop(-1);if(i===1&&on.leave)on.leave()}was[i]=q.pressed})}

 const api={
  el:box,ui,tick,visit,to,use:reach,say,hint,next:()=>nextStop(1),prev:()=>nextStop(-1),stop:stopHere,focus:()=>box.focus({preventScroll:true}),
  /** Swap in a changed place and stay where you are. */
  set(world){P=place(world,P);if(!fits(P,b.x,b.z,b.g)){const G=grid(P,deckOf(P,b.x,b.z,b.g)),k=G?snap(P,G,b.x,b.z,b.g,20):-1;if(k>=0){b.x=G.x0+(k%G.w+.5)*G.cx;b.z=G.z0+(((k/G.w)|0)+.5)*G.cz;b.g=b.y=G.y[k]}}stopHere();near=null;seen='';room=null;dirty=true;tellNext();if(!list.hidden)fillList();wake()},
  ride:(id,i)=>{const why=ride(P,id,i);if(why)say(why);else if(calm()){const l=P.lift[id];l.t=1}wake();return why},
  /** Be somewhere at once: {x,z,y,yaw,pitch} or {at,look}. */
  put:s=>{stopHere();look=null;put(P,b,s);dirty=true;wake()},
  lock:()=>box.requestPointerLock&&box.requestPointerLock(),pause:v=>{live=!v;keys.clear();if(v)stopHere()},
  get place(){return P},get body(){return b},get eye(){return eye()},get room(){return room},get at(){return P.stops[at]||null},get near(){return near},get busy(){return!!W||!!look},
  dispose(){live=false;removeEventListener('keyup',keyup);removeEventListener('blur',blur);el.removeEventListener('keydown',keydown);if(document.pointerLockElement===box)document.exitPointerLock();box.remove();ui.remove()}};
 tellNext();if(o.tip!==false)hint(o.tip||(touchy()?'Left thumb walks. Right thumb looks. Tap a spot to go there.':'Drag to look. W A S D or arrows to walk. Click a spot to go there. N for the next stop.'),7);
 return api}
walk.core=core;
const R=window.Rig=window.Rig||{};R.walk=walk;
})();
