/* Rig gear: a tech's hookup for the live split system, and the clues a tech can see with the panels off. In feet, on the stage.
   const h=Rig.Gear.hookup(rig,sys);
   h.put({gauges:1,low:1,high:1,tank:1},900)   what is connected: the gauge set, the clamp on the suction line, the clamp on the liquid line, the cylinder on its scale. 0 takes it off.
   h.weigh(5.2)                                what the scale reads, in pounds.
   h.clampLow, h.spots                         for a step where the student places the clamp.   h.free(true) hands the clamp over to them.
   const k=Rig.Gear.clues(rig,sys);
   k.set({filter:1,condenser:.8,oil:1,foam:.5,frost:1},900)   how clogged, dirty, oily, bubbling or frosted each place is, 0 to 1.
   k.pull(1)                                   the filter comes out of its slot and tips up, so its dirty side shows.   k.swap()   it goes away and a clean one goes in.
   Needs rig/gear/tools.js, service.js and split.js first. */
(function(){
'use strict';
const T=THREE,Rig=window.Rig,PI=Math.PI,{form,V}=Rig,G=Rig.Gear,ease=t=>t<0?0:t>1?1:t*t*(3-2*t);
Object.assign(Rig.PARTS=Rig.PARTS||{},{gauges:['Gauge set','Blue reads the low side. Red reads the high side. The pink ring gives the boiling temperature.'],clampLow:['Suction line clamp','A thermometer that closes on the big pipe.'],clampHigh:['Liquid line clamp','A thermometer that closes on the small pipe.'],
 jug:['Refrigerant cylinder','Upside down, so liquid leaves it and not vapor.'],scale:['Refrigerant scale','Weighs the charge as it goes in or comes out.'],
 leak:['Oily stain','Refrigerant carries a little oil out with it. Dust sticks to the oil.'],filterDirt:['Air filter','Clogged with dust. Very little air gets through.'],coilDirt:['Dirt on the outdoor coil','Lint, grass and dust. It keeps outdoor air away from the fins.'],frost:['Frost','This spot is below freezing, so moisture from the air froze on it.']});
const loose=m=>{m.traverse(q=>{q.userData.loose=true});return m};

/** A throwaway refrigerant cylinder, turned upside down. It stands on its own collar. */
function jug(){return Rig.gear(k=>{
 const skin=['enamel',{color:'#b9b9ad',rough:.42}];k.lathe(skin,[[0,17.4],[2.4,17.3,.6],[4.75,15.6,1.6],[4.75,4.6,1.6],[2.6,2.9,.8],[0,2.8]],0,0,0,{seg:44});k.lathe(skin,[[3.5,18.1],[3.62,18.1],[3.62,16.6],[3.5,16.6],[3.5,18.1]],0,0,0,{seg:36});
 for(const a of [0,PI*2/3,PI*4/3])k.lathe(skin,[[3.3,3.9],[3.45,3.9],[3.45,0,.05],[3.3,0,.05],[3.3,3.9]],0,0,0,{seg:22,from:a+.32,arc:1.45});
 k.cyl('brass',.42,1.5,0,2.1,0);k.cyl('brass',.3,2.4,1.1,1.6,0,{axis:'x'});k.cyl(['plastic',{color:'#1f6fb5'}],.95,.42,0,.95,0,{seg:14});
 // The label is printed for a cylinder standing up, so it reads upside down now. Labels are painted again when the font loads, so put the pen back each time.
 const lab=Rig.print(760,380,(g,w,h)=>{g.save();g.translate(w,h);g.rotate(PI);g.fillStyle='#f3f3ee';g.fillRect(0,0,w,h);g.fillStyle='#14181a';g.textAlign='center';g.font='900 118px Inter,Arial,sans-serif';g.fillText('R-410A',w/2,136);g.font='700 40px Inter,Arial,sans-serif';g.fillText('THIS END UP: VAPOR',w/2,222);g.fillText('TURN OVER: LIQUID',w/2,280);g.font='600 27px Inter,Arial,sans-serif';g.fillText('WEAR GOGGLES AND INSULATED GLOVES',w/2,340);g.restore()},{roughness:.5});
 k.add(new T.CylinderGeometry(4.77,4.77,6.6,40,1,true,-1.35,2.7),lab,0,10.2,0)})}

G.hookup=(rig,sys)=>{
 rig.world.updateMatrixWorld(true);const port=(n,z)=>rig.part(n).localToWorld(V(0,.1,z)),box=new T.Box3().setFromObject(rig.part('cabinet')),X=box.max.x,Y=box.max.y,Z=box.max.z,own=(m,n)=>{m.userData.part=n;rig.add(m);return m};
 const slab=.25,spots={suction:[-3.03,.667,.625],foam:[-1.9,.667,.625],liquid:[-2.55,.475,.85]},at={low:V(...spots.suction),high:V(...spots.liquid),blue:port('suctionValve',1.75),red:port('liquidValve',1.55)};
 // The gauge set hangs by its hook from the louvers, clear of the data plate.
 const g=own(G.manifold(),'gauges'),A=own(G.clamp({color:'#2f7fe0'}),'clampLow'),B=own(G.clamp({color:'#e0442f',pipe:.1875}),'clampHigh');g.position.set(X-1.24,Y-.72,Z+.08);{const q=Rig.gear(k=>k.tube('steel',[[0,5.72,.12],[0,5.72,-1.7],[0,5,-1.7]],.09,{bend:.3}));q.userData.part='gauges';g.add(q)}g.updateMatrixWorld(true);
 // What is not in use yet: the clamps wait on the concrete pad, the hoses hang in a loop on the manifold.
 const rest={low:V(X-1.02,slab+.1,Z+.05),high:V(X-1.42,slab+.1,Z+.05),blue:g.localToWorld(g.userData.park.low.clone()),red:g.localToWorld(g.userData.park.high.clone())};
 const end=color=>own(Rig.gear(k=>{k.cyl('brass',.36,.95,0,0,0,{axis:'z',seg:6,bevel:.06});k.cyl('brass',.3,.6,0,0,.7,{axis:'z'});k.cyl(['rubber',{color}],.24,.8,0,0,1.2,{axis:'z'})}),'gauges'),blue=end('#2467c9'),red=end('#cf2f28'),from=k=>g.localToWorld(g.userData.ports[k].clone()),tail=q=>q.position.clone().add(V(0,0,.12)),way={a:[0,-.16,0],b:[0,0,.16],sag:.2};
 const hoseA=own(G.hose(from('low'),rest.blue,'#2467c9',way),'gauges'),hoseB=own(G.hose(from('high'),rest.red,'#cf2f28',way),'gauges');
 // Hoses hang down the front of the cabinet and come around the corner to the valves.
 const viaA=[[X-1.28,1.2,Z+.13],[X-.62,.72,Z+.24],[X+.1,.8,Z+.16]],viaB=[[X-.92,1,Z+.16],[X-.42,.42,Z+.24],[X+.1,.42,Z+.14]];
 // Cylinder and scale stand in the grass in front of the unit.
 const sc=own(G.scale(),'scale');sc.traverse(q=>{if(q!==sc)delete q.userData.part});sc.position.set(X-2.25,0,Z+1.05);sc.rotation.y=.22;sc.updateMatrixWorld(true);const pad=sc.localToWorld(sc.userData.ports.pad.clone()),can=own(jug(),'jug');can.position.copy(pad);can.rotation.y=.3;can.updateMatrixWorld(true);
 const hoseC=own(G.hose(from('mid'),can.localToWorld(V(2.5/12,1.6/12,0)),'#e2b21f',{a:[0,-.16,.02],b:[.18,.02,0],sag:.25}),'gauges');
 const k={gauges:0,low:0,high:0,tank:0},L={low:[A,()=>`<b>${Math.round(now().suctionT)}°F</b> suction line`,-46],high:[B,()=>`<b>${Math.round(now().liquidT)}°F</b> liquid line`,-70]},tags={};let free=false;const now=()=>sys.shown||sys.now;
 const label=n=>{const [q,html,dy]=L[n],on=k[n]>.98;if(on&&!tags[n])tags[n]=rig.tag(()=>q.position,'',{cls:'live',dy});if(!on&&tags[n]){tags[n].remove();tags[n]=null}tags[n]?.set(html())};
 const show=()=>{const m=now();g.userData.set({low:m.suction*ease(k.gauges*1.6-.6),high:m.head*ease(k.gauges*1.6-.6)});label('low');label('high')};
 function pose(){
  const u=k.gauges,m=Math.min(1,u*1.7);for(const q of [g,blue,red,hoseA,hoseB])q.visible=u>0;blue.position.lerpVectors(rest.blue,at.blue,m);red.position.lerpVectors(rest.red,at.red,m);if(u>0){const way=(n,v)=>g.userData.loop(n).map((p,i)=>p.lerp(V(...v[i]),m));hoseA.reach(from('low'),tail(blue),{via:way('low',viaA)});hoseB.reach(from('high'),tail(red),{via:way('high',viaB)})}
  for(const [q,n] of [[A,'low'],[B,'high']]){if(n==='low'&&free)continue;q.visible=k[n]>0;q.position.lerpVectors(rest[n],at[n],k[n]);q.position.y+=Math.sin(k[n]*PI)*.15}
  sc.visible=can.visible=k.tank>0;hoseC.visible=k.tank>0&&u>0;can.position.y=pad.y+(1-k.tank)*.25;show();rig.shade()}
 sys.on('change',show);sc.userData.set({lb:0,unit:'lboz',note:'NET'});
 const H={gauges:g,clampLow:A,clampHigh:B,scale:sc,jug:can,spots,k,
  put(v,ms=0){const a={...k},b={...k,...v};if(v.low!==undefined)free=false;return rig.go(ms,t=>{for(const n in k)k[n]=a[n]+(b[n]-a[n])*t;pose()})},
  free(on){free=on;if(on){k.low=0;A.visible=true;A.position.copy(rest.low);label('low')}},rest,weigh(lb){sc.userData.set({lb,unit:'lboz',note:'NET'})},
  /** The gauges can be told what to read, for a moment when the live model would jump. */
  read(low,high){g.userData.set({low,high})},pose};pose();return H};

/* ---------- what a tech can see ---------- */
/** Dust and lint: a cloudy picture with holes in it. */
let fluff=null;const dust=()=>fluff||(fluff=(()=>{const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d'),r=Rig.rng(9);for(let i=0;i<2600;i++){const a=.05+r()*.2,s=1+r()*r()*13,q=95+r()*70;g.fillStyle=`rgba(${q},${q*.93|0},${q*.8|0},${a})`;g.beginPath();g.ellipse(r()*256,r()*256,s,s*(.3+r()*.7),r()*3,0,7);g.fill()}g.lineWidth=.7;for(let i=0;i<420;i++){const x=r()*256,y=r()*256;g.strokeStyle=`rgba(${190+r()*40},${185+r()*40},${165+r()*40},.35)`;g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+r()*20-10,y+r()*20-10,x+r()*30-15,y+r()*30-15);g.stroke()}const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;return t})());
/** Dust as thick as felt: soft gray-brown clumps with hairs in it. */
let mat1=null;const felt=()=>mat1||(mat1=(()=>{const c=document.createElement('canvas');c.width=c.height=512;const g=c.getContext('2d'),r=Rig.rng(5);g.fillStyle='#a29a8c';g.fillRect(0,0,512,512);
 for(let i=0;i<3600;i++){const s=5+r()*r()*30,q=124+r()*66,x=r()*512,y=r()*512;g.fillStyle=`rgba(${q|0},${q*.93|0},${q*.82|0},.16)`;for(const [dx,dy] of [[0,0],[-512,0],[0,-512]]){g.beginPath();g.ellipse(x+dx,y+dy,s,s*(.35+r()*.5),r()*3,0,7);g.fill()}}
 g.lineWidth=1.1;for(let i=0;i<900;i++){const x=r()*512,y=r()*512,q=178+r()*60;g.strokeStyle=`rgba(${q|0},${q*.96|0},${q*.88|0},.5)`;g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+r()*40-20,y+r()*40-20,x+r()*56-28,y+r()*56-28);g.stroke()}
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;return t})());
/** A lumpy sheet in inches, standing in x and y and facing +z. It hangs a little lower in the middle. */
function sheet(w,h,deep,seed){const g=new T.PlaneGeometry(w,h,64,44),p=g.attributes.position,r=Rig.rng(seed),L=Array.from({length:120},()=>[(r()-.5)*w,(r()-.5)*h,.4+r()*1.3,r()*deep]);
 for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i);let z=.35*(1-(2*x/w)**2)*(1-(2*y/h)**2);for(const [a,b,s,k] of L){const d=((x-a)**2+(y-b)**2)/(s*s);if(d<4)z+=k*Math.exp(-d*1.6)}p.setZ(i,z)}g.computeVertexNormals();return g}
/** A picture that is only partly there, for wet film and spots. The edge is ragged and grows as alphaTest falls. */
const stain=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),Rig.rng(6),w,h);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t};
/** Soap bubbles: clear in the middle, a bright rim, and the sky in them. */
const SOAP=()=>new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{},vertexShader:'varying vec3 n,e;void main(){vec4 p=modelViewMatrix*instanceMatrix*vec4(position,1.);n=normalize(normalMatrix*mat3(instanceMatrix)*normal);e=normalize(-p.xyz);gl_Position=projectionMatrix*p;}',
 fragmentShader:'varying vec3 n,e;void main(){vec3 N=normalize(n);float d=max(0.,dot(N,normalize(e))),r=pow(1.-d,2.2),s=smoothstep(.93,.985,dot(N,normalize(vec3(-.45,.75,.5))))+.45*smoothstep(.95,.99,dot(N,normalize(vec3(.5,-.5,.7))));vec3 c=mix(vec3(.82,.93,1.),vec3(1.,.9,.97),.5+.5*sin(d*14.+N.y*3.));gl_FragColor=vec4(c*(.55+.5*r)+s,min(1.,.07+.62*r+s));\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'});
G.clues=(rig,sys)=>{
 rig.world.updateMatrixWorld(true);const k={filter:0,condenser:0,oil:0,foam:0,frost:0},mat=(rx,ry)=>{const t=dust().clone();t.needsUpdate=true;t.repeat.set(rx,ry);return new T.MeshStandardMaterial({map:t,transparent:true,opacity:0,roughness:1,depthWrite:false,side:T.DoubleSide})},own=(m,n,to)=>{m.userData.part=n;m.userData.keep=true;(to||rig.world).add(m);return m};
 // Filter: the air comes up through it, so the dust hangs on the underside. It rides in the filter's own space, in inches.
 const slot=rig.part('filter'),home=slot.position.clone(),grime=new T.MeshStandardMaterial({map:felt().clone(),roughness:1,side:T.DoubleSide});grime.map.repeat.set(1.6,1.6);grime.map.needsUpdate=true;const fd=own(new T.Mesh(sheet(19.4,20.2,.3,8),grime),'filterDirt',slot);fd.rotation.x=PI/2;fd.position.y=-.5;fd.castShadow=false;
 // The edge and the clean side go gray too, only thinner.
 const film=mat(2,2);film.opacity=.55;const fs=own(new T.Mesh(new T.BoxGeometry(19.75,1.06,20.55),[film,film,film,film,film,film]),'filterDirt',slot);fs.castShadow=false;
 let out=0;const lay=(u,x=0)=>{out=u;const a=ease(u/.7),b=ease((u-.45)/.55);slot.position.set(home.x+x,home.y+b*4,home.z+a*25);slot.rotation.x=-1.12*b;rig.shade()};
 // Condenser: lint on the outside of the fins, on the three sides you can walk around.
 const box=new T.Box3().setFromObject(rig.part('coil')),s=box.getSize(V()),m=box.getCenter(V()),lint=mat(3,3),cd=own(new T.Group(),'coilDirt');for(const [w,x,z,r] of [[s.z,box.min.x-.012,m.z,-PI/2],[s.x,m.x,box.min.z-.012,PI],[s.x*.55,box.min.x+s.x*.275,box.max.z+.012,0]]){const p=new T.Mesh(new T.PlaneGeometry(w*.96,s.y*.96),lint);p.position.set(x,m.y,z);p.rotation.y=r;p.userData.keep=true;cd.add(p)}
 // Leak: a thin uneven film of oil at the joint of the small pipe, with dust stuck in it, one drop, and the spot it made on the pad below.
 const spot=V(-3.14,.475,.85),lk=own(new T.Group(),'leak'),wet=stain(512,128,(g,r)=>{for(let i=0;i<420;i++){const u=(r()+r()+r())/3,s=6+r()*16;g.fillStyle=`rgba(${34+r()*22|0},${20+r()*12|0},${8+r()*6|0},.55)`;g.beginPath();g.ellipse(u*512,r()*128,s*1.5,s*.7,0,0,7);g.fill()}for(let i=0;i<340;i++){g.fillStyle=`rgba(${128+r()*50|0},${114+r()*40|0},${92+r()*30|0},.5)`;g.fillRect((r()+r())/2*512,r()*128,1+r()*4,1+r()*2)}});
 wet.wrapT=T.RepeatWrapping;const oil=new T.MeshStandardMaterial({map:wet,roughness:.3,alphaTest:.5}),bead=new T.MeshStandardMaterial({color:'#2a1808',roughness:.06,transparent:true}),blot=new T.MeshStandardMaterial({transparent:true,depthWrite:false,roughness:.22,polygonOffset:true,polygonOffsetFactor:-2,map:stain(256,256,(g,r)=>{for(let i=0;i<260;i++){const f=r()*6.3,d=(r()+r())*.5,s=8+r()*20*(1-d);g.fillStyle=`rgba(${30+r()*16|0},${20+r()*10|0},${10+r()*8|0},.16)`;g.beginPath();g.ellipse(128+Math.cos(f)*d*(84+18*Math.sin(f*3)),128+Math.sin(f)*d*(70+14*Math.cos(f*2)),s,s*.8,f,0,7);g.fill()}for(let i=0;i<9;i++){const f=r()*6.3,d=92+r()*26;g.fillStyle='rgba(34,24,14,.7)';g.beginPath();g.arc(128+Math.cos(f)*d,128+Math.sin(f)*d*.85,1.5+r()*3.5,0,7);g.fill()}})});
 {const tube=(R,w)=>{const g=new T.CylinderGeometry(R,R,w,24,1,true).rotateZ(PI/2),u=g.attributes.uv,p=g.attributes.position;for(let i=0;i<u.count;i++)u.setXY(i,(p.getX(i)+w/2)/w,Math.atan2(p.getZ(i),p.getY(i))/PI/2+.5);return g},a=new T.Mesh(tube(.0195,.3),oil),d=new T.Mesh(new T.SphereGeometry(.0105,18,14),bead),b=new T.Mesh(new T.PlaneGeometry(.27,.22).rotateX(-PI/2),blot);a.position.copy(spot).setX(spot.x+.03);d.scale.set(1,1.5,1);d.position.set(spot.x+.02,spot.y-.03,spot.z);b.position.set(spot.x+.005,.2525,spot.z);for(const q of [a,d,b]){q.userData.keep=true;q.userData.part='leak';lk.add(q)}}
 // Foam: soap bubbles that swell where the gas comes out, and pop.
 const r=Rig.rng(4),N=70,B=Array.from({length:N},()=>{const f=r()*PI*2,d=r();return{x:spot.x-.05+(r()+r())*.05,y:spot.y+Math.cos(f)*(.018+d*.02)+.006,z:spot.z+Math.sin(f)*(.018+d*.02),s:.005+r()*r()*.02,ph:r(),v:.18+r()*.3}}),foam=new T.InstancedMesh(new T.SphereGeometry(1,14,10),SOAP(),N),M=new T.Matrix4();foam.userData={keep:true,ghost:true};foam.frustumCulled=false;foam.renderOrder=4;rig.world.add(loose(foam));foam.raycast=()=>{};
 const blow=t=>{B.forEach((b,i)=>{const u=(b.ph+t*b.v)%1,s=Math.max(1e-5,b.s*Math.min(1,k.foam*1.4)*(u<.9?.35+.65*Math.sqrt(u/.9):0));M.makeScale(s,s,s).setPosition(b.x,b.y+s*.4,b.z);foam.setMatrixAt(i,M)});foam.instanceMatrix.needsUpdate=true};blow(.4);rig.on('frame',(dt,t)=>{if(foam.visible)blow(rig.calm?.4:t)});
 const pose=()=>{fd.visible=fs.visible=k.filter>.01;lint.opacity=Math.min(1,k.condenser*1.1);cd.visible=k.condenser>.01;oil.alphaTest=.5+(1-k.oil)*.5;bead.opacity=blot.opacity=k.oil;lk.visible=k.oil>.01;foam.visible=k.foam>.01;if(foam.visible)blow(.4);sys.ice?.(k.frost);rig.shade()};pose();
 return{k,spot,set(v,ms=0){const a={...k};if(!ms)lay(0);return rig.go(ms,t=>{for(const n in v)k[n]=a[n]+(v[n]-a[n])*t;pose()})},
  /** The filter comes out of its slot and tips up, so the side the air hits shows. 0 puts it back. */
  pull(to=1,ms=900){const a=out;return rig.go(ms,t=>lay(a+(to-a)*t))},
  async swap(ms=1000){if(out<.98)await this.pull(1,ms);await rig.go(ms,t=>lay(1,-34*ease(t)));k.filter=0;pose();await rig.go(ms,t=>lay(1,-34*(1-ease(t))));await this.pull(0,ms*1.3)}}};
})();
