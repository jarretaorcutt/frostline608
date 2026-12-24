/* Frostline 608, the town. Last file of the city: the living picture. /city.js (the small one at the root) brings it, draws the words and the cards, and decides what a tap does.

   town=await City.mount({only,must,rest,front,why})  builds the town in small steps. rest() is asked between two steps and decides when to go on. front() gives the box it is for.
                                              Gives null where the still picture is the better one, and says why(): 'none' no WebGL,
                                              'slow' the chip needs too long for one picture, 'busy' the processor needs too long. must: build it anyway (tests and pictures)
   await town.join(box,{before,eye,calm,check,quit,...})  puts it into a box, right over the still picture and on the very same camera. check: time a few pictures first, false if they take too long.
                                              quit(why) is called later if the town turns out to be too slow after all, or if the graphics chip gives up
   town.look(place,{side,up,small},ms)        flies to a place, or back to the whole town (null). side, up: how much of the box a card covers, so the place stands in the free part
   town.path({now,next,done,door,lot})        the student's path: the lit street, the light where they are, the outline of the next place, more lit windows where they have finished
   town.point(x,y,z)                          where a point of the town falls in the box
   town.flying                                'glide' (the first small move), 'fly', or nothing
   town.pause(on), town.leave()               a town that is put away keeps its memory and comes back at once
   town.frame(q)                              one finished picture, now (for still pictures and tests) */
(function(){
'use strict';
const C=window.City,L=window.CityLight,{T,PI,V,clamp,mix,ease,high,CUT,PATH,ARM,STOPS,K,WALLS,Pen,along}=C.parts,{VERT,THINGS,NP}=C.gl,RAD=PI/180;
const ID=C.ID={town:0,trade:1,library:2,main:3,kitchen:4,house:5,fault:6,service:7,school:8,hospital:9,shop:10,cold:11,data:12,sub:13,mine:14,homes:15};
/* The part of the town that lamps can light. */
const AREA={x0:-1290,z0:-1230,w:2380,d:2380};
/* Every early way out of the shader hands its color to one last step, so the same code works with and without the finishing pass. */
const END=`\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}`;
const wrap=s=>s.replace('void main(){','vec4 paint(){').replace(/gl_FragColor=([^;]+);return;/g,'return $1;').replace(/gl_FragColor=([^;]+);\s*\}\s*$/,'return $1;}')+`\nvoid main(){gl_FragColor=paint();${s.includes('bayer()')?'/* Chain link, moving air and the path let light through. Without edge smoothing that is done with a fine pattern of dots. */if(uAA<.5&&gl_FragColor.a<.99){if(gl_FragColor.a<bayer())discard;gl_FragColor.a=1.;}':''}${END}`;

/* ---------- named views. yaw 0 looks north, pitch is how far down. The two full views live in /city.js. ---------- */
const VIEWS=C.views={top:{x:30,y:0,z:-250,yaw:0,pitch:89,dist:4300,fov:34},
 mine:{x:-44,y:222,z:-850,yaw:-20,pitch:10,dist:915,fov:38,rise:.06},yard:{x:-10,y:440,z:-920,yaw:-22,pitch:20,dist:330,fov:40},street:{x:-246,y:12,z:514,yaw:-44,pitch:7,dist:118,fov:46},
 // The sun goes down in the west-north-west, so the close views look that way: warm sky at one side, blue at the other, the place in front of it. rise slides the picture down to make room for the sky.
 trade:{x:0,y:8,z:20,yaw:20,pitch:15,dist:540,fov:42,rise:.23},hospital:{x:-521,y:22,z:-334,yaw:52,pitch:12,dist:300,fov:42,rise:.10,phone:1.8},school:{x:-600,y:10,z:98,yaw:48,pitch:11,dist:250,fov:42,rise:.12},library:{x:-258,y:14,z:60,yaw:34,pitch:11,dist:185,fov:42,rise:.12},
 sub:{x:742,y:22,z:-338,yaw:134,pitch:5,dist:142,fov:42,rise:.08},data:{x:510,y:12,z:-318,yaw:50,pitch:8,dist:190,fov:42,rise:.11},cold:{x:690,y:8,z:40,yaw:44,pitch:12,dist:330,fov:42,rise:.12},shop:{x:446,y:11,z:-81,yaw:-17,pitch:8,dist:136,fov:42,rise:.11},
 kitchen:{x:212,y:10,z:170,yaw:36,pitch:16,dist:120,fov:42,rise:.12},service:{x:310,y:7,z:184,yaw:46,pitch:7,dist:55,fov:42,rise:.10},house:{x:-342,y:6,z:624,yaw:-15,pitch:7,dist:80,fov:42,rise:.14},fault:{x:-262,y:6,z:500,yaw:24,pitch:11,dist:115,fov:42,rise:.12},
 // Main Street looks west into the sunset from the north side, because the shopfronts face north.
 main:{x:-20,y:8,z:262,yaw:118,pitch:13,dist:185,fov:44}};
/* On an upright phone the free part of the picture is almost square. The low view would cut the school's wing off there, so it is seen from higher up. */
const TALL={trade:{x:0,y:8,z:14,yaw:-26,pitch:32,dist:560,fov:36},hospital:{x:-505,y:22,z:-352,yaw:52,pitch:20,dist:300,fov:42,rise:.06,phone:2.1},house:{x:-342,y:6,z:624,yaw:-15,pitch:7,dist:80,fov:42,rise:.24},fault:{x:-254,y:6,z:508,yaw:-12,pitch:14,dist:110,fov:42,rise:.2},shop:{x:446,y:11,z:-81,yaw:-17,pitch:8,dist:136,fov:42,rise:.21},
 school:{x:-610,y:8,z:105,yaw:42,pitch:13,dist:330,fov:42,rise:.12},sub:{x:757,y:22,z:-350,yaw:130,pitch:7,dist:105,fov:42,rise:.16},data:{x:540,y:12,z:-318,yaw:44,pitch:10,dist:170,fov:42,rise:.12}};
const soft=(frag,vert,uniforms,order)=>{const m=new T.Mesh(vert[0],new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,vertexShader:vert[1],fragmentShader:frag+END}));m.frustumCulled=false;m.renderOrder=order;return m};

const LONG=150;   // milliseconds for one picture
async function open(o){
 const no=why=>{o.why?.(why);return null},rest=o.rest||(()=>new Promise(r=>setTimeout(r,0)));
 let renderer;try{renderer=new T.WebGLRenderer({antialias:!Rig.able,powerPreference:'high-performance'})}catch{return no('none')}
 const gl=renderer.getContext(),drop=why=>{renderer.dispose();renderer.forceContextLoss?.();return no(why)};
 // Reading the shader logs back makes the page wait for the graphics chip. Tests still read them.
 renderer.debug.checkShaderErrors=!!o.must;
 const t0=performance.now(),canvas=renderer.domElement,scene=new T.Scene(),cam=new T.PerspectiveCamera(32,1,10,9000);L.film(renderer);const post=Rig.finish(renderer);L.finish(post);canvas.className='city-canvas';canvas.setAttribute('aria-hidden','true');renderer.shadowMap.enabled=false;scene.background=new T.Color('#08131d');
 const [N1,N2]=Rig.noise(),W=Object.values(WALLS),v4=i=>W.map(w=>new T.Vector4(w[i],w[i+1],w[i+2],w[i+3])),black=new T.DataTexture(new Uint8Array(4),1,1);black.needsUpdate=true;
 const U=Object.assign(L.uniforms({noise:N1,cut:CUT}),{uPx:{value:1},uReach:{value:2600},uAA:{value:1},tPool:{value:black},tHead:{value:black},tN2:{value:N2},uArea:{value:new T.Vector4(AREA.x0,AREA.z0,1/AREA.w,1/AREA.d)},uRoute:{value:new T.Vector4()},uLit:{value:new Array(NP).fill(1)},uHot:{value:new Array(NP).fill(0)},
  wA:{value:v4(0)},wB:{value:v4(4)},wC:{value:v4(8)},seg:{value:[]},nSeg:{value:0},uPlaceT:{value:0}}),S=C.seg();U.nSeg.value=S.length;U.seg.value=Array.from({length:28},(_,i)=>new T.Vector4(...(S[i]||[0,0,0,0])));
 const paint=(defines={})=>new T.ShaderMaterial({uniforms:U,defines,vertexShader:VERT,fragmentShader:wrap(THINGS),side:T.DoubleSide,alphaToCoverage:true}),mat=paint(),few=paint({FEW:1}),rock=paint({FEW:1,ROCK:1});   // the same paint three times: for the town, for the cars on the move, and for the cut mountain. Each leaves out what it never needs, because a first visit waits for all of it

 /* the eye. side and rise slide the picture without turning the camera, so walls stay upright. */
 const at={x:0,y:0,z:0,yaw:0,pitch:30,dist:2000,fov:40,rise:0,side:0},NUM=['x','y','z','pitch','fov','rise','side'];let box=null,j={},W0=2,H0=2,raf=0,dead=false,clock=3.2,last=0,flight=null,kind='',busy=0,slow=20,jams=0,chain=false,ratio=1,weak=false,ready=false,live=0,tock=0,late=false,spent=0;const RQ=new URLSearchParams(location.search).get('rigq'),hold=RQ!==null?+RQ:null;
 /* How sharp the living picture may be: the rules every page shares, rig/pace.js. The town has one look, so only sharpness goes. There are two sets, because a resting town needs 30 pictures a second and one that moves needs 60: it may be sharp at rest and still fly smoothly. */
 const best=()=>Math.min(devicePixelRatio||1,1.5),rungs=()=>{const b=best(),l=[1,.85,.7].filter(k=>k*b>.8);l.push(Math.min(1,.8/b));return{rungs:l.map(k=>[1,k]),top:weak?l.length-1:0,area:W0*H0}},rules={rest:Rig.pace(rungs(),{hold:hold!==null}),move:Rig.pace(rungs(),{hold:hold!==null})},fences=[];
 /** Pictures the chip has not finished yet. Two at most, so a slow one lags by a picture and not by a minute. */
 const caughtUp=()=>{while(fences.length&&gl.getSyncParameter(fences[0],gl.SYNC_STATUS)!==gl.UNSIGNALED)gl.deleteSync(fences.shift());return fences.length<2};
 const hereU={uT:U.uT,at:{value:V()},k:{value:1}};let ask={},pointed=null,want=1,close=false;
 /* build. One pen, one mesh, one draw for every place. Fences of all places share one more. */
 const book=C.book(),net=new Pen(),world=new T.Group(),sums={};net.book=book;scene.add(world);
 const pen=id=>{const p=new Pen();p.id=id;p.book=book;p.net=net;return p},put=(p,name)=>{if(!p.i.length)return;const m=p.mesh(mat);m.name=name;world.add(m);sums[name]=p.i.length/3;
  // Rock and tunnels are drawn after the rest, with a shader of their own.
  const g=m.geometry,at=g.index.array,k=g.attributes.aK,a=[],b=[];for(let i=0;i<at.length;i+=3){const q=k.getX(at[i])+.5|0;(q===K.rock||q===K.drift?b:a).push(at[i],at[i+1],at[i+2])}
  if(b.length){at.set(a);at.set(b,a.length);g.clearGroups();if(a.length)g.addGroup(0,a.length,0);g.addGroup(a.length,b.length,1);m.material=[mat,rock]}};
 // A piece of the town may be written as a function that stops for a breath now and then (function*, yield). Everything runs through here.
 const go=async it=>{if(it?.next)for(;;){const s=it.next();await rest();if(s.done)return s.value}await rest();return it};
 rest.again?.();const ground=await go(C.land.mesh(U,wrap));world.add(ground);
 {const p=pen(0);await go(C.land.streets(p));await go(C.land.edges(p));put(p,'streets')}
 // Does this processor take too long for a piece? How long the chip takes is measured in join().
 if(!o.must&&rest.long>2)return drop('busy');
 // The big shader needs seconds on a first visit. It and its two smaller sisters are ordered now and made beside the building of the town.
 {const g=new T.PlaneGeometry(1,1),l=[new T.InstancedMesh(g,few,1),new T.Mesh(g,rock)];scene.add(...l);warm();scene.remove(...l);
  // The finishing step goes through its paces once without drawing, so its small shaders are ordered as well.
  if(post){const draw=renderer.render;size(1,o.front?.()||{clientWidth:4,clientHeight:4});post.level=1;post.samples=2;renderer.render=(s,c)=>{renderer.compile(s,c)};try{post.render(new T.Scene(),cam,1)}catch{}finally{renderer.render=draw;renderer.setRenderTarget(null)}}}
 {const q=pen(0);await go(C.life.wild(q));put(q,'life')}
 for(const id in C.place)if(ID[id]!==undefined&&(!o.only||o.only.includes(id))){const p=pen(ID[id]);await go(C.place[id](p));put(p,id)}
 put(net,'fences');
 // The path lies just above the street and follows the land up to the mine.
 const way=along(PATH,10),rp=new Pen(),total=rp.band(way,7.5,1.0,'#ffb547',K.route),D=[0];for(let i=1;i<way.length;i++)D.push(D[i-1]+Math.hypot(way[i][0]-way[i-1][0],way[i][1]-way[i-1][1]));
 const stops={};for(const [id,x,z] of STOPS){let b=1e9;way.forEach((p,i)=>{const d=Math.hypot(p[0]-x,p[1]-z);if(d<b-.01){b=d;stops[id]=D[i]}})}stops.mine=total;stops.gate=D[way.findIndex(p=>p[1]<-560)];
 // The arm to the school's door is lit together with the last stretch before the crossing.
 const arm=along(ARM,10),al=arm.reduce((s,p,i)=>i?s+Math.hypot(p[0]-arm[i-1][0],p[1]-arm[i-1][1]):0,0);rp.band(arm,7.5,1.0,'#ffb547',K.route,{from:stops.trade-al});
 const route=rp.mesh(mat);route.name='path';route.renderOrder=2;world.add(route);
 world.add(window.CityBorrow?.trees?CityBorrow.trees(book,U):C.life.trees(book,mat));
 {const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(book.wire,3));const w=new T.LineSegments(g,new T.LineBasicMaterial({color:new T.Color(.10,.12,.15),transparent:true,opacity:.5}));w.frustumCulled=false;w.name='wires';world.add(w)}
 await rest();
 // Light on the ground, painted once. The street that is lit for the student throws a little of its own.
 const glow=upto=>{const p=[...book.pool,...book.dark.map(d=>({...d,dark:1}))];for(let i=0;i<way.length;i+=2)if(D[i]<=upto)p.push({x:way[i][0],z:way[i][1],soft:30,c:[1,.55,.2],k:.05});if(stops.trade<=upto)for(let i=2;i<arm.length;i+=2)p.push({x:arm[i][0],z:arm[i][1],soft:30,c:[1,.55,.2],k:.05});U.tPool.value=L.pools(renderer,p,AREA,2048,1,U.tPool.value.target)};let lit=null;const shine=v=>{if(v!==lit)glow(lit=v)};shine(stops.trade);await rest();U.tHead.value=L.pools(renderer,book.head,AREA,1024,8);
 const far=[];C.life.far(far);world.add(L.lamps([...book.halo,...far],U),L.plume(book.plume.map(([x,y,z,s,k])=>[x,y,z,s*.085,Math.min(1,k*.8)]),U),L.sky(U));await rest();
 const riders=C.life.riders(world,few,U);

 /* the light that says where you are, and the outline of the place that is pointed at */
 const flat='uniform vec3 at;varying vec2 q;void main(){q=position.xz;gl_Position=projectionMatrix*viewMatrix*vec4(at+vec3(position.x,0.,position.z)*30.+vec3(0.,1.6,0.),1.);}';
 const beam=soft('varying vec2 q;uniform float uT,k;void main(){float x=abs(q.x),y=q.y,w=mix(.20,.72,y);float a=exp(-pow(x/w,2.)*2.6)*pow(1.-y,1.5)*smoothstep(1.,.7,x),c=exp(-pow(x/(w*.28),2.))*pow(1.-y,2.4);gl_FragColor=vec4((vec3(.30,.82,1.)*a*.5+vec3(.75,.95,1.)*c*.55)*k*(.94+.06*sin(uT*1.6)),1.);',[new T.PlaneGeometry(1,1).translate(0,.5,0),'uniform vec3 at;varying vec2 q;void main(){q=vec2(position.x*2.,position.y);vec3 r=normalize(vec3(viewMatrix[0][0],0.,viewMatrix[2][0]));gl_Position=projectionMatrix*viewMatrix*vec4(at+r*position.x*46.+vec3(0.,position.y*250.,0.),1.);}'],hereU,7);
 const ring=soft('varying vec2 q;uniform float uT,k;void main(){float r=length(q),w=fwidth(r),p=fract(uT*.28);float d=smoothstep(.30+w,.30-w,r),ed=smoothstep(.36+w,.36-w,r)*smoothstep(.30-w,.30+w,r),pu=smoothstep(.03+w,0.,abs(r-mix(.36,.97,p)))*(1.-p);gl_FragColor=vec4((vec3(.10,.72,.95)*d*1.5+vec3(1.3)*ed+vec3(.25,.75,.95)*(pu*.8+.18*(1.-smoothstep(.3,1.,r))))*k,1.);',[new T.PlaneGeometry(2,2).rotateX(-PI/2),flat],hereU,6);
 const lotU={uT:U.uT,uPx:U.uPx,r:{value:new T.Vector4(0,0,1,1)},ink:{value:new T.Color(1,.62,.20)},k:{value:0}},lot=soft('uniform vec4 r;uniform vec3 ink;uniform float k,uT,uPx;varying vec2 w;void main(){vec2 h=(r.zw-r.xy)*.5,q=abs(w-(r.xy+r.zw)*.5)-h+12.;float d=length(max(q,0.))+min(max(q.x,q.y),0.)-12.,f=max(fwidth(w.x),fwidth(w.y))*.9*uPx,b=.72+.28*sin(uT*1.7);float ln=1.-smoothstep(max(.35,f*.45),max(.35,f*.45)+f*.8,abs(d)),in1=smoothstep(2.,-2.,d);gl_FragColor=vec4(ink*k*(ln*.30*b+in1*.014*b+exp(-abs(d)/7.)*.012*b),1.);',[new T.PlaneGeometry(1,1).rotateX(-PI/2),'uniform vec4 r;varying vec2 w;void main(){w=mix(r.xy-20.,r.zw+20.,position.xz+.5);gl_Position=projectionMatrix*viewMatrix*vec4(w.x,.75,w.y,1.);}'],lotU,3);
 beam.name='you are here';ring.name='you are here, ring';lot.name='outline';world.add(beam,ring,lot);
 const outline=()=>{const id=pointed||ask.next,l=id&&id!=='mine'&&id!==close&&ask.lot?.(id);if(l){lotU.r.value.set(l[0]+3,l[2]+3,l[1]-3,l[3]-3);lotU.k.value=pointed||at.dist>900?1:0}else lotU.k.value=0;lot.visible=lotU.k.value>0};

 function eye(){const y=at.yaw*RAD,p=at.pitch*RAD,c=Math.cos(p),up=at.pitch>88;cam.fov=at.fov;cam.aspect=W0/H0;cam.near=clamp(at.dist*.05,1.5,160);cam.far=at.dist*3+6400;cam.up.set(up?-Math.sin(y):0,up?0:1,up?-Math.cos(y):0);cam.position.set(at.x+Math.sin(y)*c*at.dist,at.y+Math.sin(p)*at.dist,at.z+Math.cos(y)*c*at.dist);cam.lookAt(at.x,at.y,at.z);cam.updateProjectionMatrix();L.eye(U,cam,at.dist,at.rise);hereU.k.value=want*clamp(close?(at.dist-1200)/500:(at.dist-620)/480,0,1);if(at.side){cam.projectionMatrix.elements[8]=at.side;cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert()}cam.updateMatrixWorld()}
 function size(r,b=box){if(!b)return;W0=Math.max(2,b.clientWidth);H0=Math.max(2,b.clientHeight);ratio=r;renderer.setPixelRatio(r);renderer.setSize(W0,H0,false);U.uPx.value=Math.max(1,r*.8)}
 function draw(q){eye();U.uAA.value=post&&!(q>0)?0:1;if(post&&q>0){post.level=q>1?2:1;post.samples=q>2?4:2;post.render(scene,cam,clamp(at.dist*.0085,2.2,22))}else{renderer.setRenderTarget(null);renderer.render(scene,cam)}j.frame?.()}
 /* All shaders at once and beside the page's own work, where the browser can do that. They are made for the picture of the finishing step, so that is what has to be set while they are ordered. */
 async function warm(){const rt=post&&new T.WebGLRenderTarget(4,4,{type:T.HalfFloatType}),t0=performance.now();let all=null;try{renderer.setRenderTarget(rt||null);all=renderer.compile(scene,cam)}catch{}renderer.setRenderTarget(null);rt?.dispose();
  // What has left the stage in the meantime is not waited for.
  while(all?.size&&!dead&&!gl.isContextLost()&&performance.now()-t0<8000){for(const m of all){const p=renderer.properties.get(m).currentProgram;if(!p||p.isReady())all.delete(m)}if(all.size)await new Promise(r=>setTimeout(r,10))}}
 /** Milliseconds for one picture, from the order until the chip is done with it. The page goes on in the meantime. The first picture does not count, it carries all the preparations. */
 async function time(){let best=1e9;for(let i=0;i<3;i++){if(document.hidden)return 0;const t=performance.now();eye();draw(1);const s=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);gl.flush();while(!gl.isContextLost()&&gl.clientWaitSync(s,0,0)===gl.TIMEOUT_EXPIRED&&performance.now()-t<3000)await new Promise(r=>setTimeout(r,3));gl.deleteSync(s);const d=performance.now()-t;if(i)best=Math.min(best,d);if(i&&best<LONG*.5)break}return best}
 const wake=on=>{if(!raf&&ready&&!dead&&box&&!town.paused&&hold!==-2){chain=on===true;raf=requestAnimationFrame(tick)}};
 function tick(now){raf=0;if(dead||!box||town.paused)return;const gap=now-last,dt=Math.min(.1,gap/1000||0),on=chain,t0=performance.now(),free=caughtUp(),waits=fences.length>0;
  // Steam and lamps are fine with 30 pictures a second. Only a flight or a hand on the map gets every one of them.
  const quick=flight||now<busy,mine=quick?rules.move:rules.rest;if(on&&tock)for(const k in rules)rules[k].screen(now-tock,waits);tock=now;if(waits)late=true;
  if(!free||!quick&&gap<30&&!j.calm){wake(on);return}last=now;if(!j.calm){L.frame(U,clock+=dt);riders(clock)}flight?.(now);
  // A new size empties the picture, so it comes before the drawing.
  if(hold===null){const to=best()*mine.at[1];if(Math.abs(to-ratio)>.001)size(to)}
  if(on&&hold===null&&gap<6000){slow=slow*.85+Math.min(gap,900)*.15;jams=gap>400?jams+gap:0;mine.frame(gap,now,{late,page:spent,aim:quick?0:34});
   // If the smallest picture is still far too much, the still one comes back: it is just as good and it answers at once.
   if(!j.must&&(jams>1300&&now-live>4000||mine.stuck&&slow>LONG)){j.quit?.('slow');return}}late=false;
  if(!document.hidden){draw(hold??1);const f=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);if(f){fences.push(f);gl.flush()}}spent=performance.now()-t0;if(!j.calm||flight||now<busy)wake(true)}
 const count=()=>{let tri=0,dr=0;world.traverse(m=>{if(!m.visible||!m.geometry||!(m.isMesh||m.isLineSegments))return;dr++;const g=m.geometry,n=(g.index?g.index.count:g.attributes.position.count)/3*(m.isInstancedMesh?m.count:g.isInstancedBufferGeometry?g.instanceCount:1);if(m.isMesh)tri+=n});return{draws:dr,triangles:Math.round(tri),ms:Math.round(town.ms||0)}};
 const full=()=>({side:0,...j.eye(W0,H0)});
 const town={scene,cam,renderer,uniforms:U,at,sums,route:{length:total,stops},count,wake,hand(){busy=performance.now()+400;flight=null;town.moved=true;wake()},get running(){return!j.calm&&!town.paused&&hold!==-2},get flying(){return flight?kind:''},get lost(){return dead||gl.isContextLost()},calm(v){j.calm=v;if(v)flight=null;if(box&&v&&ready&&hold===null)draw(1);wake()},
  async join(b,o){box=b;j=o;ready=false;town.moved=false;slow=20;jams=tock=0;late=false;fences.length=0;for(const k in rules)rules[k].start();if(o.before)b.insertBefore(canvas,o.before);else b.append(canvas);size(hold===-2?1:best());for(const k in rules)rules[k].fit(rungs());Object.assign(at,{side:0,...(o.from||full())});signs(o.words||{});L.frame(U,clock);riders(clock);eye();if(hold===-2)return true;
   if(o.check){await warm();if(box!==b)return true;const ms=await time();if(ms>LONG&&ratio>.8&&box===b){size(.8);weak=true;for(const k in rules)rules[k].fit(rungs());if(await time()>LONG)return false}else if(ms>LONG)return false;if(box!==b)return true}
   draw(1);ready=true;live=performance.now();wake();requestAnimationFrame(()=>{if(box===b)b.classList.add('city-live')});return true},
  leave(){cancelAnimationFrame(raf);raf=0;flight=null;ground2?.remove();ground2=null;canvas.remove();box?.classList.remove('city-live');box=null;j={}},
  // One finished picture. second: show the town at that moment of its clock, for a check or a film made picture by picture.
  frame(q=2,second){if(dead||!box)return null;if(second!==undefined){L.frame(U,clock=second);riders(clock)}size(Math.min(devicePixelRatio||1,q>2?2:1.5));draw(q);renderer.getContext().finish?.();town.ms=performance.now()-t0;canvas.style.transition='none';box.classList.add('city-live');return count()},
  view(to,ms=0,how='fly'){to={rise:0,side:0,...to};if(ms<=0||j.calm){flight=null;Object.assign(at,to);if(hold===null&&j.calm&&ready&&box)draw(1);wake();return Promise.resolve(true)}const a={...at};to.yaw=a.yaw+((((to.yaw-a.yaw)%360)+540)%360-180);kind=how;return new Promise(res=>{const s=performance.now(),go=Math.hypot(to.x-a.x,to.z-a.z),lift=clamp(go/Math.max(a.dist,to.dist)*.35,0,.6);flight=now=>{const t=clamp((now-s)/ms,0,1),e=ease(t);for(const k of NUM)at[k]=mix(a[k],to[k],e);at.yaw=mix(a.yaw,to.yaw,e);at.dist=Math.exp(mix(Math.log(a.dist),Math.log(to.dist),e)+Math.sin(e*PI)*lift*.5);if(t>=1){flight=null;outline();res(true)}};wake()})},
  look(id,{side=0,up=0,small=W0<720}={},ms=0,how){town.moved=false;side=clamp(side,0,.6);up=clamp(up,0,.6);const A=W0/H0*(1-side)/(1-up),v=id&&(A<1.2&&TALL[id]||VIEWS[id]);close=v?id:'';outline();if(!v)return town.view(full(),ms,how);const k=clamp((id==='mine'?1.62:small&&v.phone||1.5)/A,1,3.4),t=Math.tan(v.fov*RAD/2);return town.view({...v,dist:v.dist*k*(1+up*.35),side,rise:(v.rise||0)*(1-up)-up*t},ms)},
  where(){return[at.x,at.y,at.z,at.yaw,at.pitch,at.dist,at.fov,at.rise,at.side].map(v=>v.toFixed(3)).join()},
  point(x,y,z){const p=V(x,y,z).project(cam);return{x:(p.x*.5+.5)*W0,y:(.5-p.y*.5)*H0,on:p.z<1&&Math.abs(p.x)<1.02&&Math.abs(p.y)<1.02,z:p.z}},
  path(p){ask=p;const on=id=>stops[id]??-1,upto=Math.max(0,on(p.now),...(p.done||[]).map(on)),d=p.door?.(p.now);if(d)hereU.at.value.set(d[0],high(d[0],d[1]),d[1]);U.uRoute.value.x=upto;U.uRoute.value.y=on(p.next);U.uRoute.value.z=stops.gate;shine(upto);for(const k in ID)U.uLit.value[ID[k]]=k===p.now?1.7:(p.done||[]).includes(k)?1.5:1;outline();wake()},
  beam(k){want=k;wake()},bare(){want=0;route.visible=lot.visible=false;shine(-1)},point_at(id){pointed=id;outline();wake()},pause(v=true){if(!!town.paused===v)return;town.paused=v;if(v){cancelAnimationFrame(raf);raf=0}else{last=performance.now();tock=0;wake()}},resize(){size(ratio);for(const k in rules)rules[k].fit(rungs());if(j.calm&&ready&&hold===null)draw(1);wake()},paint(used,id){ground2?.paint(used,id)},
  dispose(){dead=true;town.leave();for(const t of [U.tPool,U.tHead])t.value.target?.dispose();world.traverse(m=>m.geometry?.dispose());mat.dispose();few.dispose();rock.dispose();renderer.dispose();renderer.forceContextLoss?.()}};
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();if(!dead)j.quit?.('lost')});

 /* ---------- what is written on the ground and on the walls: street names, signs, the scale ---------- */
 let ground2=null;
 function signs(W){
  const el=(c,h)=>{const e=document.createElement('div');e.className=c;e.innerHTML=h;return e},sign=(c,t)=>{const e=el(c,'');e.textContent=t;return e},lay=el('city-lay','');lay.setAttribute('aria-hidden','true');box.insertBefore(lay,j.before||null);
  const streets=C.names.map(([t,x,z,dx,dz,em,rank,k])=>{const e=sign('city-street'+(k?' city-'+k:''),t);lay.append(e);return{e,x,z,dx,dz,em,rank,w:0}}),boards=C.boards.filter(b=>W.signs?.[b[1]]).map(([id,k,m,d,h,c,band])=>{const e=sign('city-board',W.signs[k]);e.style.color=c;if(band)e.style.cssText+=`;background:${band};padding:.24em .8em .2em`;lay.append(e);return{e,id,m,d,h,w:0}});
  const key=W.feet?el('city-key',`<div><span class="city-ft"></span><div class="city-rule"></div></div>${W.north?`<svg viewBox="0 0 26 34"><g class="city-n"><path d="M13 9 L18 27 L13 23.4 L8 27Z" fill="#edf6fb"/><path d="M13 9 L13 23.4 L8 27Z" fill="#7f98a8"/></g><text x="13" y="7" text-anchor="middle" font-size="8.5" font-weight="700" fill="#edf6fb"></text></svg>`:''}`):null;if(key){if(W.north)key.querySelector('text').textContent=W.north;lay.append(key)}
  document.fonts?.ready.then(()=>{for(const s of [...streets,...boards])s.w=0;wake()});
  const over=(a,b)=>a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y,pt=town.point;
  ground2={remove(){lay.remove()},paint(used,open){const w=W0,small=j.small?.()??w<720;used=[...used];
   for(const s of [...streets].sort((a,b)=>b.rank-a.rank)){const {e}=s;if(!s.w){e.style.display='';s.w=e.offsetWidth;s.h=e.offsetHeight}const y=high(s.x,s.z)+1.5,l=Math.hypot(s.dx,s.dz)||1;let tx=s.dx/l,tz=s.dz/l;const c=pt(s.x,y,s.z),q=pt(s.x+tx*20,y,s.z+tz*20);if(!c.on||small){e.style.display='none';continue}if(q.x<c.x-1||(Math.abs(q.x-c.x)<=1&&q.y>c.y)){tx=-tx;tz=-tz}const ux=tz,uz=-tx,u=pt(s.x+ux*10,y,s.z+uz*10),al=Math.hypot(q.x-c.x,q.y-c.y)/20,up=Math.hypot(u.x-c.x,u.y-c.y)/10,lean=Math.abs((q.x-c.x)*(u.x-c.x)+(q.y-c.y)*(u.y-c.y))/(al*up*200||1),em=clamp(17/Math.max(al,up),3,s.em),px=em*Math.sqrt(al*up),L1=s.w*em/64;
    if(px<(s.rank<2?13:9)||em*up*Math.sqrt(1-lean*lean)<6.5||em*al*.55<4||lean>.86){e.style.display='none';continue}const f=(a,b)=>pt(s.x+tx*L1*a+ux*em*b*.62,y,s.z+tz*L1*a+uz*em*b*.62),Q=[f(-.5,.8),f(.5,.8),f(.5,-.8),f(-.5,-.8)];if(Q.some(v=>v.z>=1)){e.style.display='none';continue}const xs=Q.map(v=>v.x),ys=Q.map(v=>v.y),bb={x:Math.min(...xs)+3,y:Math.min(...ys)+3,w:Math.max(...xs)-Math.min(...xs)-6,h:Math.max(...ys)-Math.min(...ys)-6};if(bb.x<2||bb.y<2||bb.x+bb.w>box.clientWidth-2||bb.y+bb.h>box.clientHeight-2||used.some(v=>over(v,bb))){e.style.display='none';continue}used.push(bb);e.style.display='';e.style.transform=`matrix3d(${onto(s.w,s.h,Q).map(v=>v.toFixed(12)).join(',')})`}
   for(const b of boards){const {e,m,d}=b;if(!b.w){e.style.display='';b.w=e.offsetWidth;b.h2=e.offsetHeight}if(b.id!==open||at.dist>1100){e.style.display='none';continue}const l=b.w*b.h/64,f=(a,u)=>pt(m[0]+d[0]*l*a,m[1]+b.h*b.h2/64*u,m[2]+d[2]*l*a),Q=[f(-.5,.5),f(.5,.5),f(.5,-.5),f(-.5,-.5)];if(Q.some(v=>v.z>=1)||Q[1].x-Q[0].x<14){e.style.display='none';continue}e.style.display='';e.style.transform=`matrix3d(${onto(b.w,b.h2,Q).map(v=>v.toFixed(12)).join(',')})`}
   if(key){const a=pt(at.x,0,at.z),b2=pt(at.x+100*Math.cos(at.yaw*RAD),0,at.z-100*Math.sin(at.yaw*RAD)),ppf=Math.hypot(b2.x-a.x,b2.y-a.y)/100,n=[25,50,100,200,500,1000].find(v=>v*ppf>44)||1000;key.querySelector('.city-ft').textContent=W.feet.replace('{n}',n.toLocaleString());key.querySelector('.city-rule').style.width=Math.round(n*ppf)+'px';key.querySelector('.city-n')?.setAttribute('transform',`rotate(${at.yaw.toFixed(1)} 13 18)`)}}}}
 hands(town,()=>j);return town}

/* Signs on buildings: place, word, middle, reading direction, letter height in feet, color, and a plain band behind it where the wall is busy. */
C.boards=[['hospital','emergency',[-682,18,-255.8],[1,0,0],4.1,'#fff'],['hospital','emergency',[-710.2,18,-278],[0,0,1],4.1,'#fff'],['hospital','hospital',[-644,5.1,-219.2],[1,0,0],2.7,'#0d2a36'],['cold','grocery',[765,18.6,79.7],[1,0,0],4.4,'#5a3a12'],['trade','trade',[11,39.5,118],[1,0,0],4.1,'#fff3dc']];
/* Lay a w by h box onto four points of the screen. */
function onto(w,h,[a,b,c,d]){const dx1=b.x-c.x,dx2=d.x-c.x,sx=a.x-b.x+c.x-d.x,dy1=b.y-c.y,dy2=d.y-c.y,sy=a.y-b.y+c.y-d.y,z=dx1*dy2-dx2*dy1,g=(sx*dy2-dx2*sy)/z,k=(dx1*sy-sx*dy1)/z;return[(b.x-a.x+g*b.x)/w,(b.y-a.y+g*b.y)/w,0,g/w,(d.x-a.x+k*d.x)/h,(d.y-a.y+k*d.y)/h,0,k/h,0,0,1,0,a.x,a.y,0,1]}

/** Tap a place. Drag to move, pinch (or Ctrl and wheel) to zoom, two fingers or the right button to turn. A plain wheel and a swipe up or down still scroll the page. */
function hands(town,j){
 const c=town.renderer.domElement,at=town.at,/* The nearer the eye, the farther it may go. From far away the town never leaves the picture. */keep=()=>{const h=j().eye(c.clientWidth||2,c.clientHeight||2),f=clamp((at.dist-500)/1600,0,1),in1=(v,a,b,m,d,e)=>clamp(v,mix(a,m-d,f),mix(b,m+e,f));at.dist=clamp(at.dist,120,Math.max(h.dist*1.12,900));at.x=in1(at.x,-760,860,h.x,330,330);at.z=in1(at.z,-960,600,h.z,430,250);at.pitch=clamp(at.pitch,9,89)};const P=new Map();let moved=0,two=null,name=null;
 const pan=(dx,dy)=>{const k=2*at.dist*Math.tan(at.fov*RAD/2)/c.clientHeight,y=at.yaw*RAD,f=dy*k/Math.max(.35,Math.sin(at.pitch*RAD));at.x-=Math.cos(y)*dx*k+Math.sin(y)*f;at.z-=-Math.sin(y)*dx*k+Math.cos(y)*f;keep();town.hand()},spot=e=>{const r=c.getBoundingClientRect();return j().pick?.(e.clientX-r.left,e.clientY-r.top)};
 // A drag may start on a name too. id: whose name it is, so a tap on it still opens that place.
 const down=(e,id=null)=>{try{c.setPointerCapture(e.pointerId)}catch{return}P.set(e.pointerId,[e.clientX,e.clientY]);if(P.size===1){moved=0;name=id}two=null};town.grab=down;c.addEventListener('pointerdown',e=>down(e));
 c.addEventListener('pointermove',e=>{const p=P.get(e.pointerId);if(!p){if(e.pointerType==='mouse'){const id=spot(e);c.style.cursor=id?'pointer':'';j().hover?.(id||null)}return}const dx=e.clientX-p[0],dy=e.clientY-p[1];moved+=Math.abs(dx)+Math.abs(dy);if(moved<5)return;p[0]=e.clientX;p[1]=e.clientY;if(P.size===2){const [a,b]=[...P.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]),f=Math.atan2(b[1]-a[1],b[0]-a[0]);if(two){at.dist*=two[0]/d;at.yaw+=(f-two[1])/RAD;keep()}two=[d,f];pan(dx/2,dy/2)}else if(e.buttons&2||e.shiftKey){at.yaw-=dx*.25;at.pitch+=dy*.2;keep();town.hand()}else pan(dx,dy)});
 const up=e=>{if(!P.delete(e.pointerId))return;two=null;if(moved<5&&e.type==='pointerup'&&!e.button){const id=name||spot(e);if(id)j().open?.(id)}};c.addEventListener('pointerup',up);c.addEventListener('pointercancel',up);c.addEventListener('pointerleave',()=>j().hover?.(null));c.addEventListener('contextmenu',e=>e.preventDefault());
 c.addEventListener('wheel',e=>{if(!e.ctrlKey&&!e.metaKey)return;e.preventDefault();at.dist*=Math.exp(e.deltaY*.0022);keep();town.hand()},{passive:false})}

C.mount=(o={})=>open(o);
})();
