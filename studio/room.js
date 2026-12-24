/* Lab Design Studio: the room around the equipment. Floor, walls that drop out of the way, ducts, lights and the ground outside.
   All sizes are in feet. The middle of the room is 0,0, east is +x and south is +z. */
(function(){
'use strict';
const T=THREE,E=StudioEngine,V=Rig.V,PI=Math.PI,mix=(a,b,t)=>a+(b-a)*t;
const SIDES={0:[0,-1],180:[0,1],90:[1,0],270:[-1,0]};
const paper=(w,h,draw,wrap)=>{const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;if(wrap)t.wrapS=t.wrapT=T.RepeatWrapping;return t};

let block=null,hatch={};
/** Painted concrete block, 8 by 16 inches, drawn once on a tile two courses high. */
function blocks(){return block||(block=paper(256,256,(g,w,h)=>{
 g.fillStyle='#ffffff';g.fillRect(0,0,w,h);const r=Rig.rng(5);for(let i=0;i<900;i++){g.fillStyle=`rgba(40,55,65,${r()*.05})`;g.fillRect(r()*w,r()*h,1+r()*3,1+r()*2)}
 for(let y=0;y<2;y++)for(let x=-1;x<2;x++){const a=x*w+(y?w/2:0),b=y*h/2;g.strokeStyle='rgba(30,45,55,.3)';g.lineWidth=5;g.strokeRect(a,b,w,h/2);g.strokeStyle='rgba(255,255,255,.8)';g.lineWidth=1.5;g.strokeRect(a+4,b+4,w-8,h/2-8)}},true))}
/** Diagonal floor paint for places that have to stay clear. */
function stripes(c){return hatch[c]||(hatch[c]=paper(128,128,(g,w)=>{g.strokeStyle=c;g.lineWidth=26;for(let i=-w;i<=2*w;i+=64){g.beginPath();g.moveTo(i,-4);g.lineTo(i+w+8,w+4);g.stroke()}},true))}

/** A wall panel with real thickness. The block pattern keeps its size however long the panel is. */
function panel(w,h,d,x,y,z,mat,tile=1.3333){
 const g=new T.BoxGeometry(w,h,d),u=g.attributes.uv,p=g.attributes.position,n=g.attributes.normal;
 for(let i=0;i<u.count;i++){const ax=Math.abs(n.getX(i))>.5;u.setXY(i,((ax?p.getZ(i)+z:p.getX(i)+x))/tile,(p.getY(i)+y)/tile)}
 const m=new T.Mesh(g,mat);m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;m.userData.ghost=true;m.userData.loose=true;return m}

/** The air outside: only the backdrop. The light in the room stays as it is. */
const AIR={sky:'#4d7896',haze:'#8fa6b3',sun:['#d9b48c',-.55,.62,.5]};
window.StudioRoom=function(rig){
 rig.dome.userData.look({...rig.look,...AIR});
 const home=new T.Group,mats={},L0={};rig.world.add(home);home.name='room';
 const paint=(c,o={})=>{const k=c+JSON.stringify(o);return mats[k]||(mats[k]=new T.MeshStandardMaterial({color:c,roughness:.82,metalness:0,envMapIntensity:.7,...o}))};
 // The stage floor is a mirror circle. Here it is cut to the shape of the room. Outside it lies a corner lot: a walk, a lawn, a sidewalk, a curb and two streets, all in one flat piece, so it costs one draw.
 const floor=rig.floor,yard=new T.Mesh(new T.CircleGeometry(1,64).rotateX(-PI/2),new T.ShaderMaterial({transparent:false,uniforms:{b:{value:new T.Color(AIR.haze)},s:{value:new T.Vector2(20,20)},R:{value:200},n:{value:Rig.noise()[0]}},
  vertexShader:'varying vec3 p;void main(){vec4 q=modelMatrix*vec4(position,1.);p=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}',
  fragmentShader:`uniform vec3 b;uniform vec2 s;uniform float R;uniform sampler2D n;varying vec3 p;float w;
   float on(float d){return 1.-smoothstep(-w,w,d);}   // 1 inside the edge, soft over one pixel
   float bar(float v,float half_){return on(abs(v)-half_)*min(1.,half_/w*1.4);}
   void main(){vec2 e=fwidth(p.xz);w=max(max(e.x,e.y),.01);float d=length(max(abs(p.xz)-s,0.));
   vec2 v=vec2(-p.x-s.x,p.z-s.y)-30.;float road=min(abs(v.x),abs(v.y))-14.,g1=texture2D(n,p.xz*.013).b,g2=texture2D(n,p.zx*.09).b;
   vec3 lawn=vec3(.05,.074,.032)*(.55+.55*g1+.5*g2),stone=vec3(.19,.205,.21)*(.8+.4*g2),tar=vec3(.034,.039,.045)*(.75+.5*g2);
   vec2 j=abs(fract(p.xz/5.)-.5)*5.;stone*=1.-.35*max(on(2.44-j.x),on(2.44-j.y))*(1.-smoothstep(.15,.6,w));
   vec3 c=mix(lawn,stone,max(on(d-4.),on(abs(road-4.6)-2.1)));
   c=mix(c,vec3(.3,.315,.32),on(road-.5));c=mix(c,tar,on(road));
   float clear_=step(18.,max(abs(v.x),abs(v.y))),k=max(bar(abs(v.x)-.3,.12),bar(abs(v.y)-.3,.12))*step(road,-13.);
   c=mix(c,vec3(.5,.33,.06),k*clear_);
   c*=mix(.45,1.,smoothstep(0.,6.,d));gl_FragColor=vec4(mix(c,b,smoothstep(R*.3,R*.92,length(p.xz))),1.);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
  }`}));yard.position.y=-.72;yard.renderOrder=-5;yard.userData.loose=yard.userData.ghost=true;yard.raycast=()=>{};rig.scene.add(yard);
 let walls=[],L=null,inside=false,upper=null,ceiling=null,ducts=null,box=null,down={0:0,90:0,180:0,270:0};
 const empty=g=>{for(const c of [...g.children]){g.remove(c);c.traverse(m=>{if(m.geometry&&!m.userData.keep)m.geometry.dispose()})}};

 function shell(){
  empty(home);walls=[];const {w,d,h}=L.room,t=.5,top=Math.min(h,10);
  // Floor, slab and a steel edge
  const g=new T.PlaneGeometry(w,d).rotateX(-PI/2);floor.mesh.geometry.dispose();floor.mesh.geometry=g;
  const slab=new T.Mesh(new T.BoxGeometry(w+2*t+.5,.7,d+2*t+.5),paint('#39454d',{roughness:.9}));slab.position.y=-.36;slab.receiveShadow=true;slab.userData.ghost=slab.userData.loose=true;home.add(slab);
  box=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshBasicMaterial({visible:false}));box.position.y=h/2;box.raycast=()=>{};box.userData.keep=false;box.userData.part='the-room';home.add(box);
  const white=paint('#cfd5d3',{map:blocks()}),navy=paint('#2c5268',{map:blocks()}),curb=paint('#b9c2c5'),cap=paint('#dfe4e3'),cy=paint('#23a9c3',{roughness:.5});
  for(const side of [0,90,180,270]){
   const v=side%180,len=v?d:w,[nx,nz]=SIDES[side],group=new T.Group,low=new T.Group;home.add(group,low);
   const doors=L.items.filter(i=>i.t==='door'&&i.r===side).map(i=>({c:(v?i.y:i.x)-len/2,w:E.props(i).w})).sort((a,b)=>a.c-b.c),off=(v?w:d)/2+t/2;
   const put=(to,a,b,y0,y1,mat,thick=t,push=0)=>{if(b-a<.02||y1-y0<.01)return;const m=(a+b)/2,l=b-a,o=off+push;to.add(v?panel(thick,y1-y0,l,nx*o,(y0+y1)/2,m,mat):panel(l,y1-y0,thick,m,(y0+y1)/2,nz*o,mat))};
   const full=inside?h:top,ends=v?0:t;let from=-len/2-ends;
   for(const q of [...doors,null]){
    const to=q?q.c-q.w/2:len/2+ends;put(group,from,to,0,4,navy);put(group,from,to,4,4.14,cy,t+.03);put(group,from,to,4.14,full,white);put(low,from,to,0,.55,curb);
    if(q){put(group,q.c-q.w/2,q.c+q.w/2,7.15,full,white);from=q.c+q.w/2}}
   put(group,-len/2-ends,len/2+ends,full,full+.12,cap,t+.12);
   walls.push({side,group,low,n:[nx,nz],k:down[side]})}
  sign(top);if(inside)deck();}

 /** Lettering on the longest free stretch of the north wall. Left out when there is no room for it. */
 let letters=null;
 function sign(top){
  letters=null;if(top<9)return;const tex=L0.sign||(L0.sign=paper(1024,96,(g,W,H)=>{g.clearRect(0,0,W,H);g.fillStyle='#1c3d52';g.font='800 70px Inter,Arial,sans-serif';g.textBaseline='middle';g.letterSpacing='6px';g.fillText('HVAC/R TRAINING LAB',8,H/2+4)}));
  letters=new T.Mesh(new T.PlaneGeometry(14.2,1.33),new T.MeshStandardMaterial({map:tex,transparent:true,roughness:.8}));letters.position.set(0,8.6,-L.room.d/2+.02);letters.userData.ghost=letters.userData.loose=true;walls.find(q=>q.side===0).group.add(letters)}
 function settleSign(){
  if(!letters)return;const w=L.room.w,taken=L.items.filter(i=>i.y<4.5&&(E.def(i).wall&&i.r===0||Rig.Lab.ports[i.t]||E.props(i).h>7.4)).map(i=>{const q=E.rect(i);return[q.x0-.9,q.x1+.9]}).sort((a,b)=>a[0]-b[0]);
  let from=1,best=[0,0];for(const [a,b] of [...taken,[w-1,w]]){if(a-from>best[1]-best[0])best=[from,a];from=Math.max(from,b)}
  const k=Math.min(1,(best[1]-best[0])/14.2);letters.visible=k>.55;letters.scale.setScalar(k);letters.position.x=(best[0]+best[1])/2-w/2}

 /** The underside of the roof, seen when you stand in the room. */
 function deck(){
  const {w,d,h}=L.room;ceiling=new T.Group;home.add(ceiling);const own=m=>{m.userData.ghost=m.userData.loose=true;return m};
  const rib=paper(64,8,(g,W,H)=>{const s=g.createLinearGradient(0,0,W,0);s.addColorStop(0,'#8e999f');s.addColorStop(.18,'#e2e8ea');s.addColorStop(.5,'#eef2f3');s.addColorStop(.82,'#e2e8ea');s.addColorStop(1,'#8e999f');g.fillStyle=s;g.fillRect(0,0,W,H)},true);rib.repeat.set(w/.75,1);
  const c=own(new T.Mesh(new T.PlaneGeometry(w,d).rotateX(PI/2),new T.MeshStandardMaterial({map:rib,roughness:.8,emissive:'#5d6a72',emissiveIntensity:.35})));c.position.y=h;ceiling.add(c);
  const n=Math.max(2,Math.round(d/8)),steel=paint('#5e6c75',{roughness:.6}),jo=own(new T.InstancedMesh(new T.BoxGeometry(w,.12,.35),steel,n*2)),wm=own(new T.InstancedMesh(new T.CylinderGeometry(.035,.035,1.5,5),steel,Math.min(900,n*Math.ceil(w/1.2)))),M=new T.Matrix4,q=new T.Quaternion;let k=0;
  for(let i=0;i<n;i++){const z=-d/2+(i+.5)*d/n;jo.setMatrixAt(i*2,M.makeTranslation(0,h-.12,z));jo.setMatrixAt(i*2+1,M.makeTranslation(0,h-1.25,z));for(let x=-w/2+.6;x<w/2&&k<wm.count;x+=1.2){q.setFromAxisAngle(V(0,0,1),k%2?.72:-.72);wm.setMatrixAt(k++,M.compose(V(x,h-.68,z),q,V(1,1,1)))}}
  wm.count=k;ceiling.add(jo,wm);
  const lamp=new T.MeshBasicMaterial({color:new T.Color('#f6fbff').multiplyScalar(2.6)}),row=Math.max(1,Math.round(d/14)),col=Math.max(1,Math.round(w/12)),li=own(new T.InstancedMesh(new T.BoxGeometry(6,.1,.5),lamp,row*col)),hs=own(new T.InstancedMesh(new T.BoxGeometry(6.2,.3,.7),paint('#eef1f1'),row*col));k=0;
  for(let i=0;i<col;i++)for(let j=0;j<row;j++){const x=-w/2+(i+.5)*w/col,z=-d/2+(j+.5)*d/row,y=Math.min(h-1.6,12.5);li.setMatrixAt(k,M.makeTranslation(x,y-.18,z));hs.setMatrixAt(k++,M.makeTranslation(x,y,z))}ceiling.add(li,hs)}

 /** One exhaust system: a riser from every hood, a branch to the trunk, and the trunk out through the west wall.
     Seen from above it is cut at the top of the walls, the way a model is, so it never hides the room. */
 function pipes(){
  if(ducts){home.remove(ducts);ducts.traverse(m=>m.geometry?.dispose())}ducts=new T.Group;home.add(ducts);const Lab=Rig.Lab,{w,d}=L.room,cut=!inside&&!whole,h=cut?Math.min(L.room.h,10):L.room.h,rows=new Map,list=[];
  for(const it of L.items){const f=Lab.ports[it.t];if(!f)continue;const o={};for(const [k,v] of Object.entries(E.choices(it)))o[k]=v.v;const a=-it.r*PI/180,c=Math.cos(a),s=Math.sin(a);
   for(const p of f(o)){const x=p.at[0]/12,z=p.at[2]/12,X=it.x-w/2+x*c+z*s,Z=it.y-d/2-x*s+z*c;
    if(p.kind==='exhaust'){const k=Math.round(Z/3);if(!rows.has(k))rows.set(k,[]);rows.get(k).push({X,Z,y:p.at[1]/12,r:p.r/12})}
    else if(p.kind==='flue')list.push(['galv',[[X,p.at[1]/12-.3,Z],[X,h+.2,Z]],p.r/12])
    else if(p.kind==='power')list.push(['powder',[[X,p.at[1]/12,Z],[X,h,Z]],.06])}}
  const Y=h-2.2,runs=[...rows.values()].sort((a,b)=>b.length-a.length),make=[];if(runs.length){
   const far=-w/2-.4;for(const run of runs){if(cut){for(const p of run)make.push([[[p.X,p.y,p.Z],[p.X,h,p.Z]],p.r]);continue}const z=run.reduce((s,p)=>s+p.Z,0)/run.length,end=Math.max(...run.map(p=>p.X)),R=Math.min(.95,.34+.12*run.length);make.push([[[far,Y,z],[end+.9,Y,z]],R]);
    for(const p of run)make.push([Math.abs(p.Z-z)<.35?[[p.X,p.y,p.Z],[p.X,Y,z]]:[[p.X,p.y,p.Z],[p.X,Y,p.Z],[p.X,Y,z]],p.r])}}
  const parts=[];for(const [path,r] of make){parts.push([Rig.form.tube(path,r,{seg:16,bend:Math.max(.5,r*1.4),steps:5}),new T.Matrix4]);
   // Spiral seams, so it reads as duct and not as pipe.
   for(let i=1;i<path.length;i++){const a=V(...path[i-1]),b=V(...path[i]),len=a.distanceTo(b),n=Math.floor(len/1.6),q=new T.Quaternion().setFromUnitVectors(V(0,1,0),b.clone().sub(a).normalize());for(let j=1;j<=n;j++)parts.push([ringOf(r),new T.Matrix4().compose(a.clone().lerp(b,(j-.4)/n),q,V(1,1,1))])}}
  if(parts.length){const m=new T.Mesh(Rig.form.merge(parts),Rig.skin('galv'));m.castShadow=true;ducts.add(m)}
  if(cut){const dark=paint('#0b1014');for(const [path,r] of make){const e=path[path.length-1],m=new T.Mesh(new T.CircleGeometry(r*.86,18).rotateX(-PI/2),dark);m.position.set(e[0],e[1]+.012,e[2]);ducts.add(m)}}
  for(const [skin,path,r] of list){const m=new T.Mesh(Rig.form.tube(path,r,{seg:8,bend:.2}),skin==='galv'?Rig.skin('galv'):paint('#8c999f',{roughness:.5}));m.castShadow=skin==='galv';ducts.add(m)}
  ducts.traverse(m=>{m.userData.ghost=m.userData.loose=true;m.raycast=()=>{}})}
 const rings=new Map,ringOf=r=>{if(!rings.has(r)){const g=new T.TorusGeometry(r+.006,.022,4,18).rotateX(PI/2);rings.set(r,g)}return rings.get(r)};

 /** Yellow and green paint around the panel, the eyewash and the exits. */
 function marks(){
  const {w,d}=L.room,g=new T.Group;home.add(g);
  const lay=(r,c,y=.012)=>{const W=r.x1-r.x0,D=r.y1-r.y0,t=stripes(c),q=new T.PlaneGeometry(W-.3,D-.3).rotateX(-PI/2),u=q.attributes.uv;for(let i=0;i<4;i++)u.setXY(i,u.getX(i)*W/2,u.getY(i)*D/2);
   const o={transparent:true,roughness:.7,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2},m=new T.Mesh(q,mats['h'+c]||(mats['h'+c]=new T.MeshStandardMaterial({map:t,opacity:.55,...o})));m.position.set((r.x0+r.x1)/2-w/2,y,(r.y0+r.y1)/2-d/2);g.add(m);
   const e=mats['e'+c]||(mats['e'+c]=new T.MeshStandardMaterial({color:c,...o}));for(const [a,b,x,z] of [[W,.16,0,-D/2+.08],[W,.16,0,D/2-.08],[.16,D,-W/2+.08,0],[.16,D,W/2-.08,0]]){const s=new T.Mesh(new T.PlaneGeometry(a,b).rotateX(-PI/2),e);s.position.set(m.position.x+x,y+.002,m.position.z+z);g.add(s)}};
  for(const i of L.items){if(i.t==='panel')lay(E.zone(i,3,Math.max(2.5,E.props(i).w)),'#f0b428');if(i.t==='eyewash')lay(E.zone(i,3,3),'#2fae74')}
  g.traverse(m=>{m.receiveShadow=true;m.userData.ghost=m.userData.loose=true;m.raycast=()=>{}});return g}

 let key='',paintKey='',spots=null,whole=false;
 const room={home,floor,
  /** Bring the room up to date with a layout. `walk` closes the ceiling. */
  build(layout,walk){
   L=layout;const {w,d,h}=L.room,k=[w,d,h,walk,L.items.filter(i=>i.t==='door').map(i=>[i.x,i.y,i.r,E.props(i).w])].join('|'),fresh=k!==key;inside=!!walk;
   if(fresh){key=k;paintKey='';ducts=null;shell()}
   const p=JSON.stringify(L.items.filter(i=>E.def(i).wall||Rig.Lab.ports[i.t]).map(i=>[i.t,i.x,i.y,i.r,i.o]));if(p!==paintKey){paintKey=p;if(spots){home.remove(spots);spots.traverse(m=>m.geometry?.dispose())}spots=marks();pipes();settleSign()}
   rig.settle();floor.mesh.scale.setScalar(1);floor.mesh.position.set(0,0,0);floor.u.R.value=4000;const R=Math.max(150,Math.hypot(w,d)*3);yard.scale.setScalar(R);yard.material.uniforms.R.value=R;yard.material.uniforms.s.value.set(w/2+.7,d/2+.7);
   rig.shade();return fresh},
  /** Let the walls between you and the room sink. Gives back true while they are still moving. */
  look(yaw,pitch,dt){
   const dx=Math.sin(yaw*PI/180),dz=Math.cos(yaw*PI/180);let busy=false;
   for(const q of walls){const near=!inside&&(q.n[0]*dx+q.n[1]*dz>-.04||pitch>74),to=near?1:0;if(Math.abs(to-q.k)>.002){q.k=Rig.calm()?to:mix(q.k,to,1-Math.exp(-dt*9));busy=true;if(Math.abs(to-q.k)<=.002)q.k=to}down[q.side]=q.k;q.group.scale.y=Math.max(.0001,1-q.k);q.group.visible=q.k<.985;q.low.visible=q.k>.02}
   return busy},
  /** Show the whole exhaust system, not only the cut ends. */
  overhead(on){if(whole!==on){whole=on;if(L)pipes()}},close(){home.removeFromParent();yard.removeFromParent()}};
 return room};
Object.assign(window.StudioRoom,{stripes,paper});
})();
