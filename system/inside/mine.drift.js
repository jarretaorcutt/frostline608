/* Inside the gold mine, part 5: the drift. Rock, road, bolts and mesh, the pipes and cables on the walls, the lamps, and the fan with its long tube.
   The fan hangs upwind of the dead end and the tube runs over your head and around the corner. */
(function(){
'use strict';
const T=typeof THREE==='undefined'?null:THREE,Rig=window.Rig,In=window.Inside,W=window.InsideWorlds&&window.InsideWorlds.mine;if(!T||!In||!In.parts||!W)return;
const M=In.mine||(In.mine={zones:{}}),P=In.parts,write=In.write,PI=Math.PI,F=Rig.form,LY=W.LY,clamp=(v,a,b)=>v<a?a:v>b?b:v,mix=(a,b,t)=>a+(b-a)*t,ease=(a,b,v)=>{const t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t)},hyp=Math.hypot,mid=x=>W.mid('drift',x);
const tn=id=>M.TU.find(t=>t.id===id);

/* ---------- rock and road, in two halves so neither takes long ---------- */
const rockHalf=west=>({key:d=>String(d.depth),*make(z,d,o){
 const m=M.stuff('wall');
 for(const [a,b] of M.blocks()){if((a*M.CELL<-20)!==west)continue;const q=M.block(a,b,M.N);if(!q)continue;const r=new T.Mesh(M.shape(q),m);r.position.y=LY;r.receiveShadow=true;r.castShadow=true;r.userData.keep=true;z.g.add(r);yield}
 for(const q of M.roads(west)){yield;if(!q||(q.pos[0]<-20)!==west)continue;const r=new T.Mesh(M.shape(q),M.stuff('road'));r.position.y=LY;r.receiveShadow=true;r.castShadow=false;r.userData.keep=true;z.g.add(r)}rubble(z,west)}});
M.zones.rockA=rockHalf(true);M.zones.rockB=rockHalf(false);
/** Broken rock that has rolled to the foot of the walls, where no wheel goes. */
let chips=null;
function rubble(z,west){
 if(!chips)chips=[0,1].map(s=>{const g=new T.IcosahedronGeometry(1,0),p=g.attributes.position,by=new Map();for(let j=0;j<p.count;j++){const k=[p.getX(j),p.getY(j),p.getZ(j)].map(v=>v.toFixed(2)).join();if(!by.has(k))by.set(k,.62+.66*M.RND[(by.size*53+s*771)%4096]);const f=by.get(k);p.setXYZ(j,p.getX(j)*f,p.getY(j)*f*.8,p.getZ(j)*f)}g.computeVertexNormals();return g});
 const l=[[],[]],R=i=>M.RND[(i%4096+4096)%4096];let n=0;for(const [id,a,b,up] of [['drift',-70,95,0],['heading',-61,3,1],['bay',24,50,1]])for(let v=a;v<b;v+=.5)for(const s of [-1,1]){
  n+=3;const c=W.mid(id,v,up),x=up?c:v,q=up?v:c;if((x<-20)!==west||R(n)<.3)continue;const d=M.reach(x,.6,q,up?s:0,0,up?0:s,12);if(d>8.6)continue;const r=R(n+1),e=.09+.5*Math.pow(R(n+2),2.6),o=d-e*.5-1.7*r*r,X=up?x+s*o:x+r*.4,Q=up?q+r*.4:q+s*o;l[n%2].push([X,LY+M.road(X,Q)+e*.32,Q,R(n+7)*6,R(n+8)*6,R(n+9)*6,e])}
 l.forEach((p,s)=>{for(let i=0;i<p.length;i+=280)z.k.many(['rock',{color:'#6a6158',rough:.97}],chips[s],p.slice(i,i+280)).castShadow=false})}

/* ---------- bolts and mesh ---------- */
M.zones.holds={*make(z){
 const here=[];   // the few plates by the place where you can look at them
 const run=(id,from,to,low)=>{const rows=M.skinGrid(tn(id),from,to,1,low),s=new T.Mesh(M.sheet(rows),M.mesh());s.position.y=LY;s.userData.keep=true;s.renderOrder=2;s.castShadow=false;s.receiveShadow=true;z.g.add(s);z.tick(()=>{s.visible=!In.gl||In.gl.level>=0});   // the plain picture cannot draw see-through wire
  const l=[];for(let i=2;i<rows.length;i+=4)for(let j=(i>>2)%2?1:3;j<rows[i].length;j+=4){const q=rows[i][j];if(q.cut)continue;const p=M.put(q);(id==='drift'&&Math.abs(p[0]+33)<3.4&&p[1]>3&&p[1]<10.4&&p[2]<mid(-33)?here:l).push([p[0],p[1]+LY,p[2],-q.nx,-q.ny,-q.nz])}M.bolts(z,l)};
 for(const q of [['drift',14,112,4.4],['drift',112,192,4.4],['heading',4,W.BULK-W.STOP-13.4+.4,3.6],['bay',6,37,4.4],['stub',4,20,4.4]]){run(...q);yield}if(here.length)z.hot('bolts',M.bolts(z,here));
 // The station and the refuge are sprayed all over. Only the plates show.
 const l=[];for(const [id,a,b] of [['station',2,27],['refuge',10,32]]){const rows=M.skinGrid(tn(id),a,b,1.25,6);for(let i=1;i<rows.length;i+=4)for(let j=(i>>2)%2?1:3;j<rows[i].length;j+=4){const q=rows[i][j];if(!q.cut){const p=M.put(q,.12);l.push([p[0],p[1]+LY,p[2],-q.nx,-q.ny,-q.nz])}}}M.bolts(z,l)}};

/* ---------- things that follow a tunnel ---------- */
/** A point beside the center line of the drift: s feet to the right as you walk in from the shaft. */
function beside(x,s){const e=.6,dz=(mid(x+e)-mid(x-e))/(2*e),l=hyp(1,dz);return[x-dz/l*s,mid(x)+s/l]}
/** Pipes and cables step up to the back where another tunnel opens on their side. */
const up=(x,gaps)=>Math.max(...gaps.map(([a,b])=>ease(a-7,a-1.5,x)*(1-ease(b+1.5,b+7,x))));
function lines(z){
 const S=[[5,22.5],[43,57.5]],N=[[5.5,23]],path=(from,to,s,y,gaps,step=4,sag=0)=>{const p=[];for(let x=from;x<=to+.01;x+=step){const u=up(x,gaps),q=beside(x,s-Math.sign(s)*u*1.5);p.push([q[0],LY+mix(y,10.5,u)-(sag?sag*Math.sin(((x-from)/8%1)*PI):0),q[1]])}return p};
 const pipe=(c,r,s,y)=>z.k.tube(['paint',{color:c,rough:.55,coat:undefined,dirt:[.5,.3,.3,1.3]}],path(-66,94,s,y,S),r,{soft:true,seg:10,steps:90});
 pipe('#b9962c',.27,6.15,7.7);pipe('#3f6f8f',.2,6.35,7.1);pipe('#6b6f70',.24,6.3,6.45);
 const clamps=[],hooks=[];for(let x=-64;x<94;x+=8){const u=up(x,S),q=beside(x,6.5-u*1.5),y=mix(7,10.5,u);clamps.push([q[0],LY+y+.1,q[1]])}
 z.k.many(M.DARK,F.box(.14,2.1,.7,.02),clamps);for(let x=-62;x<94;x+=20){const q=beside(x,6.15-up(x,S)*1.5);hooks.push([q[0],LY+mix(7.7,10.5,up(x,S)),q[1],0,0,PI/2])}z.k.many(M.DARK,new T.CylinderGeometry(.42,.42,.22,14),hooks);
 // Cables sag between hangers. The thin one with a yellow stripe is the radio line that leaks on purpose.
 const cab=(c,r,s,y,sag)=>z.k.wire(['rubber',{color:c,rough:.55}],path(-68,94,s,y,N,1.6,sag),r,{seg:6,steps:230});cab('#151719',.12,-6.2,8.5,.34);cab('#17191b',.1,-6.3,8.2,.42);cab('#a4521a',.075,-6.25,7.95,.3);cab('#c9a52b',.045,-6.05,7.7,.22);
 const at=[];for(let x=-68;x<94;x+=8){const u=up(x,N),q=beside(x,-6.45+u*1.5);at.push([q[0],LY+mix(8.35,10.6,u),q[1]])}z.k.many('galv',F.box(.12,1.3,.5,.02),at)}

/* ---------- the tube ---------- */
/* Limp it hangs like a wet sheet. Air fills it from the fan end, so a round front runs down its length. uF.x: how far the front has come, in feet. */
const uF={value:new T.Vector4(-9,0,0,0)};
function cloth(){
 const m=new T.MeshStandardMaterial({color:'#e3aa30',roughness:.6,metalness:0,side:T.DoubleSide});
 m.onBeforeCompile=s=>{s.uniforms.uF=uF;s.uniforms.rigA={value:Rig.noise()[0]};s.vertexShader='attribute vec3 limp,limpN,lit;varying vec2 vB;varying float vF;varying vec3 vE;uniform vec4 uF;\n'+s.vertexShader.replace('#include <beginnormal_vertex>',`float full=1.-smoothstep(uF.x-5.,uF.x+1.,uv.x);full*=uF.y;vF=full;vB=uv;vE=lit;vec3 objectNormal=normalize(mix(limpN,normal,full));`)
  .replace('#include <begin_vertex>','vec3 transformed=mix(limp,position,full);transformed+=normal*full*(.012*sin(uv.x*3.1+uF.z*9.)+.02*sin(uv.x*.7-uF.z*6.));transformed.z+=(1.-full)*.05*sin(uv.x*.9+uF.z*1.3);');
  s.fragmentShader='varying vec2 vB;varying float vF;varying vec3 vE;uniform sampler2D rigA;\n'+s.fragmentShader.replace('#include <lights_fragment_begin>',M.REAL()).replace('#include <lights_fragment_end>','#include <lights_fragment_end>\nreflectedLight.directDiffuse+=vE*BRDF_Lambert(diffuseColor.rgb);').replace('#include <color_fragment>',`#include <color_fragment>
   float rib=abs(fract(vB.x/1.5)-.5),fw=fwidth(vB.x/1.5);diffuseColor.rgb*=mix(1.,.62,smoothstep(.03+fw,.03,rib)*step(fw,.3));float dirt=texture2D(rigA,vB*vec2(.06,.31)).b;diffuseColor.rgb*=.7+.44*dirt;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.2,.16,.12),smoothstep(.52,.78,texture2D(rigA,vB*vec2(.021,.12)+.4).b)*.42);
   // Arrows printed low on both sides show which way the air goes.
   float au=fract(vB.x/9.)*9.-4.5,av=min(abs(vB.y-.86),abs(vB.y-.64))*11.6,aw=fwidth(vB.x)*.7+.004,body=smoothstep(aw,-aw,max(abs(av)-.17,max(-1.7-au,au-.55))),tip=smoothstep(aw,-aw,max(max(.5-au,au-1.7),av-(1.7-au)*.6));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.02,.05,.12),max(body,tip)*.86);if(!gl_FrontFacing)diffuseColor.rgb*=.35;`)
   .replace('#include <normal_fragment_maps>',`{float a=vB.y*6.2832;vec2 g=(texture2D(rigA,vB*vec2(.18,.9)).rg-.5)*(1.9-1.3*vF);normal=normalize(normal+vec3(g.x,g.y,0.)*.8);}`)};
 m.customProgramCacheKey=()=>'mine-bag';return m}
/** The path the tube takes: points a foot apart. */
function bagPath(L){const c=new T.CatmullRomCurve3(L.bag.map(p=>new T.Vector3(p[0],LY+L.hang,p[1])),false,'centripetal'),len=c.getLength(),n=Math.round(len);return{len,at:u=>c.getPointAt(clamp(u/len,0,1)),dir:u=>c.getTangentAt(clamp(u/len,0,1)),n}}
function bag(z,L){
 const B=bagPath(L),R=1.85,seg=22,pos=[],nor=[],limp=[],ln=[],uv=[],idx=[];
 for(let i=0;i<=B.n;i++){const u=i/B.n*B.len,p=B.at(u),t=B.dir(u),sx=-t.z,sz=t.x,l=hyp(sx,sz),wob=.16*Math.sin(u*.83)+.1*Math.sin(u*2.1);
  for(let j=0;j<=seg;j++){const a=j/seg*2*PI,c=Math.cos(a),s=Math.sin(a),X=sx/l,Z=sz/l;pos.push(p.x+X*c*R,p.y+s*R,p.z+Z*c*R);nor.push(X*c,s,Z*c);
   // Limp: hung from its top seam, two loose sides close together, a wavy hem.
   const h=(1-s)/2,wide=(.1+.34*Math.sin(h*PI*.9+.2))*(1+.35*Math.sin(u*1.3+h*4)),drop=h*(3.1+.25*Math.sin(u*.61)),w=c*wide+wob*h;limp.push(p.x+X*w,p.y+R-drop,p.z+Z*w);ln.push(X*Math.sign(c||1),.12,Z*Math.sign(c||1));uv.push(u,j/seg)}}
 for(let i=0;i<B.n;i++)for(let j=0;j<seg;j++){const a=i*(seg+1)+j,b=a+seg+1;idx.push(a,a+1,b,b,a+1,b+1)}
 const g=new T.BufferGeometry();for(const [n,l,s] of [['position',pos,3],['normal',nor,3],['limp',limp,3],['limpN',ln,3],['uv',uv,2]])g.setAttribute(n,new T.Float32BufferAttribute(l,s));g.setAttribute('lit',new T.BufferAttribute(M.bake(pos.map((v,i)=>i%3===1?v-LY:v),nor,null,.45).lit,3));g.setIndex(idx);g.computeBoundingSphere();
 const m=new T.Mesh(g,cloth());m.userData.keep=true;m.castShadow=true;m.receiveShadow=true;z.g.add(m);
 // The steel rope it hangs from, with a hook every two feet and a hanger to the back.
 const pts=[];for(let u=0;u<=B.len;u+=3){const p=B.at(u);pts.push([p.x,p.y+R+.22,p.z])}z.k.wire('steel',pts,.03,{seg:5});const hook=[],hang=[];for(let u=1;u<B.len;u+=2){const p=B.at(u);hook.push([p.x,p.y+R+.1,p.z]);if((u-1)%8===0)hang.push([p.x,p.y+R+1.1,p.z])}z.k.many('steel',new T.CylinderGeometry(.025,.025,.26,5),hook);z.k.many('steel',new T.CylinderGeometry(.03,.03,1.9,5),hang);
 return B}

/* ---------- the fan ---------- */
function fan(z,L){
 const a=Math.atan2(-(mid(-38)-mid(-46)),8),k=z.k.at(L.fan.x,LY+L.hang,L.fan.z,[0,a,0]),c=['paint',{color:'#3e6c86',rough:.5,coat:undefined,dirt:[.55,.35,.3,1.3]}],R=1.9;
 k.sleeve(c,R,5.4,.09,0,0,0,{axis:'x',seg:40});for(const x of [-2.7,-.9,.9,2.7])k.sleeve(c,R+.17,.16,.24,x,0,0,{axis:'x',seg:40,bevel:.02});k.lathe(c,[[R-.05,0],[R+.02,.35,.1],[R+.32,.8,.12],[R+.4,.86],[R+.26,.8,.1],[R-.1,.3,.1],[R-.1,0]],-2.7,0,0,{axis:'-x',seg:40});
 for(let i=0;i<6;i++)k.ring('galv',.32+i*.34,.022,-3.5,0,0,{axis:'x',seg:28,thin:6});for(let i=0;i<4;i++)k.box('galv',.05,R*2.1,.05,-3.5,0,0,{rot:[i*PI/4,0,0]});
 k.cyl(M.DARK,.62,2.6,.7,0,0,{axis:'x',bevel:.1});for(let i=0;i<5;i++){const b=i/5*2*PI;k.box(M.DARK,.5,R-.5,.08,1.5,Math.cos(b)*(R+.5)/2,Math.sin(b)*(R+.5)/2,{rot:[b,0,0]})}
 k.box(['paint',{color:'#8d9294',rough:.5}],1.1,.9,.6,.6,.2,R+.42,{r:.05});k.lathe(M.DARK,[[R-.06,0],[R-.06,.4],[1.8,1.5],[1.84,1.5],[R+.03,.5,.05],[R,0]],2.7,0,0,{axis:'x',seg:36});
 for(const x of [-2,2])for(const s of [-1,1])k.wire('steel',[[x,R*.86,s*1.05],[x,R+1.2,s*1.25]],.04,{seg:5});
 const hub=new T.Group();hub.userData.keep=true;hub.position.set(-1.25,0,0);k.group.add(hub);const h=Rig.kit(hub);h.add(F.propeller(R-.14,.62,8,{hub:.6}),['aluminum',{color:'#aeb4b6'}],0,0,0,[0,0,PI/2]);h.lathe('aluminum',[[0,.75],[.3,.62,.1],[.55,.25,.1],[.6,0],[0,0]],0,0,0,{axis:'-x',seg:24});return hub}

/* ---------- the drift ---------- */
M.zones.drift={paper:1024,key:(d,o)=>[d.spot,d.vod,d.hp,d.diesel,Math.round(o.face/2e4)].join(),make(z,d,o,st){
 const N=z.N,L=W.layout(d),k=z.k;const own=(x,q,turn)=>{const c=k.at(x,LY,q,[0,turn||0,0]);c.group.userData.keep=true;return c};   // each machine stays its own piece, so one that is out of sight costs nothing
 for(const m of L.fleet){if(m.kind==='truck')M.truck(z,own(m.x,m.z,m.turn),d.diesel);if(m.kind==='pickup')M.pickup(z,own(m.x,m.z,m.turn))}M.jumbo(z,own(L.jumbo.x,L.jumbo.z));lines(z);const B=bag(z,L),hub=fan(z,L);M.bagLine=B;
 // A cord of warm lamps along the right wall, far apart, and one cool work light at the corner. Between them it is as dark as it looks.
 M.hang(z,'drift');M.string(z);M.markers(z);k.box(M.STEEL,3.3,.22,.5,14.5,LY+11,15.6,{r:.05});const wl=k.box(M.WHITE,3.05,.08,.34,14.5,LY+10.88,15.6,{r:.03});wl.castShadow=false;for(const q of [-1.2,1.2])k.cyl('steel',.03,1.5,14.5+q,LY+11.8,15.6);
 // The green light over the way to the refuge.
 const gx=50,gz=mid(50)+6.1;k.box(M.DARK,1,.3,.6,gx,LY+10.2,gz,{r:.05});const gl=k.box(['plastic',{color:'#123',glow:'#2dff7a',emissiveIntensity:5}],.8,.34,.44,gx,LY+9.95,gz,{r:.08});gl.castShadow=false;
 P.sign(z,4.4,1.3,40.6,LY+7,mid(40.6)+5.7,[0,PI,0],'REFUGE CHAMBER','25 ft ahead, on your right',{color:'#1d6b3c',edge:'#aef5c2',ink2:'#dcf5e4',px:80});
 // The board at the corner.
 const wx=4.3,wz=mid(4.3)-5.2;P.label(z,3,2.4,wx,LY+6.2,wz,[0,.35,0],'danger',['DEAD END','FAN MUST RUN'],{px:110});k.box(M.STEEL,3.2,2.6,.06,wx-.02,LY+6.2,wz-.05,{r:.01,rot:[0,.35,0]});
 // A steel probe hangs beside its hole.
 const px=-42,pz=mid(px)+6.5,pr=new T.Group();pr.userData.keep=true;pr.position.set(px,LY+4.5,pz);z.g.add(pr);const q=Rig.kit(pr);q.cyl('steel',.045,3.6,0,0,-.9,{axis:'z',seg:10});q.box(M.YEL,.62,.86,.3,0,-.1,-2.85,{r:.06});q.wire('rubber',[[0,0,-2.6],[0,-.1,-2.7]],.05);const scr=z.sign(.5,.34,0,.1,-3.01,(g,w,h)=>{g.fillStyle='#0c1410';g.fillRect(0,0,w,h);write(g,Math.round(M.probeT??90)+'°F',w/2,h*.55,h*.62,'#7dffb0',{at:.5,weight:800,max:w*.92})},{to:q,rot:[0,PI,0],mat:'glow',px:180,live:true});
 k.cyl(M.DARK,.11,.5,px,LY+4.5,pz+.1,{axis:'z',seg:14});k.ring(['gloss',{color:'#e6e3d6'}],.3,.035,px,LY+4.5,pz-.32,{axis:'z',seg:24});z.hot('probe',pr);M.probe=t=>{pr.position.z=pz-.4+2.9*t};M.probe(st.probe?1:0);
 // A loose slab, and the long bar that brings it down.
 const lx=-23,[ax,az]=beside(lx,5.6),ly=8.1,back=M.reach(ax,ly,az,0,.3,.95,4),slabG=new T.Group();slabG.userData.keep=true;z.g.add(slabG);const sg=new T.BoxGeometry(3.1,.62,2.1,5,1,4),sp=sg.attributes.position;for(let i=0;i<sp.count;i++){const n=M.facet(sp.getX(i)*1.1+3,sp.getY(i)*2,sp.getZ(i)*1.2);sp.setXYZ(i,sp.getX(i)*(.8+.4*n),sp.getY(i)*(.6+.9*n),sp.getZ(i)*(.78+.44*M.facet(sp.getX(i)*1.4,2,sp.getZ(i)*.9)))}sg.computeVertexNormals();Rig.kit(slabG).add(sg,['rock',{color:'#5a534b'}],0,0,0);z.hot('bar',slabG);
 const home=[ax,LY+ly+.25,az+Math.min(1.4,back)*.7],rest=[ax-.4,LY+.42,az-1.6];M.loose=(was,t)=>{if(was===0){slabG.position.set(home[0],home[1]+Math.sin(t*34)*.03*(1-t),home[2]);slabG.rotation.set(-1.02+Math.sin(t*40)*.02*(1-t),0,.1);return}const q=Math.min(1,t*1.35),f=q*q;slabG.position.set(mix(home[0],rest[0],q),mix(home[1],rest[1],f)+(t>.75?Math.sin((t-.75)*4*PI)*.12:0),mix(home[2],rest[2],q));slabG.rotation.set(mix(-1.02,.08,q),.5*q,mix(.1,-.06,q))};M.loose(st.bar>1?1:0,1);
 const [bx,bz]=beside(-20.4,6);k.tube(['aluminum',{color:'#c4c8c6'}],[[bx,LY+.1,bz-1.1],[bx+.2,LY+8.4,bz+.5]],.06,{seg:8});k.cyl('steel',.05,.9,bx+.21,LY+8.8,bz+.58,{rot:[.18,0,-.02],seg:8});
 // A tag reader, when tags run the fan.
 if(d.vod){const rx=-57,rz=mid(rx)-5.6,b=k.at(rx,LY+8.6,rz);b.box(['plastic',{color:'#d9dcda'}],1.1,1.4,.4,0,0,0,{r:.1});b.box(['plastic',{color:'#7de8ff',glow:'#55e6ff',emissiveIntensity:3}],.5,.08,.05,0,-.42,.22,{r:.02});for(const s of [-1,1])b.cyl('plastic',.05,1.5,s*.42,1.2,0);z.hot('reader',b.group);P.label(z,1.5,1,rx,LY+7,rz+.1,undefined,'notice',['TAG READER'],{px:100})}
 if(d.spot)cooler(z);M.drafts.drift(z,d,o);
 let turn=0;z.tick(dt=>{const s=M.fanSpeed||0;turn+=dt*s*26;hub.rotation.x=turn})}};
/** The spot cooler: a coil and a fan in a box, with chilled water in and out. */
function cooler(z){
 const x=-50,q=mid(x)+5,k=z.k.at(x,LY+5.2,q,[0,.06,0]);k.box(M.STEEL,6.4,.3,2.6,0,-2.1,0,{r:.04});for(const s of [-1,1])k.box(M.STEEL,.3,3,.3,s*2.9,-3.6,0,{r:.03});k.box(['paint',{color:'#a9b4b4',rough:.5,dirt:[.5,.3,.3,1.2]}],3.2,3.8,2.5,-1,0,0,{r:.06});k.box(['fins',{axis:'z'}],.2,3.3,2.2,-2.66,0,0);k.sleeve(['paint',{color:'#a9b4b4',rough:.5}],1.4,1.7,.08,1.4,0,0,{axis:'x',seg:32});k.ring('galv',1.3,.05,2.3,0,0,{axis:'x'});
 P.pipe(z,[[x-1.4,LY+7.1,q+.6],[x-1.4,LY+8.8,q+.9],[-64,LY+8.8,mid(-64)+5.9]],.2,'chs');P.pipe(z,[[x-.6,LY+7.1,q+.6],[x-.6,LY+9.3,q+.9],[-64,LY+9.3,mid(-64)+5.9]],.2,'chr');z.hot('spot',k.group)}
Object.assign(M,{beside,uF,bagPath});
})();
