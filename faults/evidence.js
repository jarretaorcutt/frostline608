/* Find the fault, the things a tech sees and handles: a packed filter pulled out of its slot, lint between the louvers, an oily joint, a clamp on each side of the drier, and the recovery cylinder with its machine.
   const E=Rig.faults.evidence(rig,sys,H);
   E.set({filter:1,condenser:1,oil:1},ms)   how bad each one is, 0 to 1.        E.pull(1,ms)  the filter out of its slot and tipped up, so the side the air hits shows. 0 puts it back.
   E.swap(ms)                               the dirty filter goes away and a clean one goes in.
   E.drier(true)                            a clamp on the pipe on each side of the drier. E.sides holds the two spots.
   E.recover(true); E.took(lb)              the recovery cylinder on the scale and the machine beside it, and what the scale has taken in.
   E.renew('drier',ms)                      the old part comes out toward you and a new one goes in. */
(()=>{
'use strict';
if(!window.Rig?.faults)return;
const T=THREE,{form,V}=Rig,G=Rig.Gear,PI=Math.PI,ease=t=>t*t*(3-2*t);
/** Dust as thick as felt: soft gray-brown clumps with hairs in it. `holes` lets it break up at the edges. */
function felt(seed,holes,thin){const c=document.createElement('canvas');c.width=c.height=512;const g=c.getContext('2d'),r=Rig.rng(seed);if(!holes){g.fillStyle='#a29a8c';g.fillRect(0,0,512,512)}
 for(let i=0;i<(thin?170:holes?1900:3600);i++){const s=5+r()*r()*(holes?20:30),q=(holes?138:124)+r()*66,x=r()*512,y=r()*512;g.fillStyle=`rgba(${q|0},${q*.93|0},${q*.82|0},${thin?.22:holes?.3:.16})`;for(const [dx,dy] of [[0,0],[-512,0],[0,-512]]){g.beginPath();g.ellipse(x+dx,y+dy,s,s*(.35+r()*.5),r()*3,0,7);g.fill()}}
 g.lineWidth=1.1;for(let i=0;i<(thin?1500:900);i++){const x=r()*512,y=r()*512,q=178+r()*60;g.strokeStyle=`rgba(${q|0},${q*.96|0},${q*.88|0},.5)`;g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+r()*40-20,y+r()*40-20,x+r()*56-28,y+r()*56-28);g.stroke()}
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;return t}
/** A lumpy sheet in inches, standing in x and y and facing +z. */
function sheet(w,h,deep,seed,ribs){const nx=Math.round(w*4),ny=Math.round(h*2),g=new T.PlaneGeometry(w,h,nx,ny),p=g.attributes.position,r=Rig.rng(seed),L=Array.from({length:Math.round(w*h/3)},()=>[(r()-.5)*w,(r()-.5)*h,.4+r()*1.3,r()*deep]);
 for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i);let z=ribs?Math.cos(x/.62*PI*2)*.09:0;for(const [a,b,s,k] of L){const d=((x-a)**2+(y-b)**2)/(s*s);if(d<4)z+=k*Math.exp(-d*1.6)}p.setZ(i,z)}g.computeVertexNormals();return g}

Rig.faults.evidence=(rig,sys,H)=>{
 const k={filter:0,condenser:0,oil:0},own=(m,n,to)=>{m.userData.part=n;m.userData.keep=true;to.add(m);return m};
 // The filter. Air comes up through it, so the dust sits on the underside.
 const slot=rig.part('filter'),home=slot.position.clone(),dirt=new T.MeshStandardMaterial({map:felt(5),roughness:1});dirt.map.repeat.set(1.6,1.6);
 const pad=own(new T.Mesh(sheet(18.9,19.7,.26,8,true),dirt),'filterDirt',slot);pad.rotation.x=PI/2;pad.position.y=-.56;pad.castShadow=false;let out=0;
 const lay=(u,x=0)=>{out=u;const a=ease(Math.min(1,u/.7)),b=ease(Math.max(0,(u-.45)/.55));slot.position.set(home.x+x,home.y+b*4,home.z+a*25);slot.rotation.x=-1.12*b;rig.shade()};
 // Lint and grass between the louvers, on the sides you can walk around.
 const mat=new T.MeshStandardMaterial({map:felt(21,true),color:'#97928a',roughness:1,transparent:true,side:T.DoubleSide}),lint=[];mat.map.repeat.set(1.5,1.5);const tuft=mat.clone();tuft.map=felt(33,true,true);tuft.depthWrite=false;
 for(const n of ['louverLeft','louverFront','louverBack']){const p=rig.part(n);if(!p)continue;const b=new T.Box3();p.updateWorldMatrix(true,true);const inv=p.matrixWorld.clone().invert();p.traverse(q=>{if(q.isMesh&&q.geometry){q.geometry.computeBoundingBox();if(q.geometry.boundingBox&&!q.isInstancedMesh)b.union(q.geometry.boundingBox.clone().applyMatrix4(q.matrixWorld).applyMatrix4(inv))}});
  const s=b.getSize(V()),m=b.getCenter(V());for(const [d,seed,ink] of [[.6,3,mat],[.16,11,tuft]]){const q=own(new T.Mesh(sheet(s.x-1,s.y-2,.2,seed),ink),'coilDirt',p);q.position.set(m.x,m.y,b.max.z-d);lint.push(q)}}
 // The oily joint: a thin uneven film with dust in it, and one drop. It takes the place of the plain stain.
 const c=document.createElement('canvas');c.width=512;c.height=128;{const g=c.getContext('2d'),r=Rig.rng(6);for(let i=0;i<420;i++){const u=(r()+r()+r())/3,x=u*512,s=6+r()*16;g.fillStyle=`rgba(${34+r()*22|0},${20+r()*12|0},${8+r()*6|0},.55)`;g.beginPath();g.ellipse(x,r()*128,s*1.5,s*.7,0,0,7);g.fill()}for(let i=0;i<260;i++){g.fillStyle=`rgba(${120+r()*50|0},${108+r()*40|0},${88+r()*30|0},.4)`;const u=(r()+r())/2;g.fillRect(u*512,r()*128,1+r()*4,1+r()*2)}}
 const tx=new T.CanvasTexture(c);tx.colorSpace=T.SRGBColorSpace;tx.wrapT=T.RepeatWrapping;tx.center.set(.5,.5);const film=new T.MeshStandardMaterial({map:tx,roughness:.38,alphaTest:.5}),bead=new T.MeshStandardMaterial({color:'#2a1808',roughness:.08,transparent:true}),oil=own(new T.Group(),'leak',rig.world);
 {const s=V(-3,.475,.85),a=new T.Mesh(new T.CylinderGeometry(.0205,.0205,.36,24,1,true),film);a.geometry.rotateZ(PI/2);{const u=a.geometry.attributes.uv,p=a.geometry.attributes.position;for(let i=0;i<u.count;i++)u.setXY(i,(p.getX(i)+.18)/.36,Math.atan2(p.getZ(i),p.getY(i))/PI/2+.5)}a.position.copy(s);const d=new T.Mesh(new T.SphereGeometry(.011,18,14),bead);d.scale.set(1,1.5,1);d.position.set(s.x+.02,s.y-.03,s.z);for(const q of [a,d]){q.userData.keep=true;q.userData.part='leak';oil.add(q)}}
 for(const q of rig.world.children)if(q!==oil&&q.userData.part==='leak')for(const m of q.children)m.scale.setScalar(.0001);
 // One clamp on each side of the drier
 const box=rig.boxOf('drier'),mid=box.getCenter(V()),w=(box.max.x-box.min.x)/2+.11,sides=[V(mid.x-w,mid.y,mid.z),V(mid.x+w,mid.y,mid.z)],pair=sides.map((p,i)=>{const q=G.clamp({color:i?'#2f7fe0':'#f0861d'});q.position.copy(p);q.visible=false;q.userData.part='drier';rig.add(q);return q});
 // The recovery cylinder is gray with a yellow top. A throwaway one must never be filled again.
 let R=null;const kit=()=>{if(R)return R;const pad=H.scale,at=pad.localToWorld(pad.userData.ports.pad.clone()),tank=G.cylinder({size:30}),m=G.machine({cord:[[1.6,-2.42,-3.6],[9,-2.42,-6],[24,-2.42,-14]]});tank.position.copy(at);tank.rotation.y=.35;m.position.set(at.x+1.55,0,at.z+.25);m.rotation.y=.12;for(const [q,n] of [[tank,'recTank'],[m,'recMachine']]){q.traverse(x=>{if(x!==q)delete x.userData.part});q.userData.part=n;rig.add(q);q.updateMatrixWorld(true)}
  const g=H.gauges,p=(o,x)=>o.localToWorld(x.clone()),a=G.hose(p(g,g.userData.ports.mid),p(m,m.userData.ports.in),'#e2b21f',{a:[0,-.16,.03],b:[0,0,.2],sag:.1}),b=G.hose(p(m,m.userData.ports.out),p(tank,tank.userData.ports.vapor),'#e2b21f',{a:[0,0,.2],b:tank.userData.ways.vapor.clone().applyAxisAngle(V(0,1,0),.35).multiplyScalar(.16).toArray(),sag:.12});for(const q of [a,b]){q.userData.part='gauges';rig.add(q)}return R={tank,m,all:[tank,m,a,b]}};
 rig.on('frame',(dt,t)=>{if(R?.m.visible)R.m.userData.tick(Math.min(.05,dt||0),t||0)});
 const show=()=>{pad.visible=k.filter>.01;for(const q of lint)q.visible=k.condenser>.01;mat.opacity=tuft.opacity=k.condenser;film.alphaTest=.5+(1-k.oil)*.5;bead.opacity=k.oil;oil.visible=k.oil>.01;rig.shade()};show();
 return{sides,get out(){return out},
  set(v,ms=0){const a={...k};return rig.go(ms,t=>{for(const n in v)k[n]=a[n]+(v[n]-a[n])*t;show()})},
  pull(to,ms=0){const a=out;return rig.go(ms,t=>lay(a+(to-a)*t))},
  async swap(ms=900){await this.pull(1,out>.98?0:ms);await rig.go(ms,t=>lay(1,-34*ease(t)));k.filter=0;show();await rig.go(ms,t=>lay(1,-34*(1-ease(t))));await this.pull(0,ms*1.3)},
  drier(on){for(const q of pair)q.visible=!!on;rig.shade()},
  recover(on){if(!on&&!R)return;const r=kit();for(const q of r.all)q.visible=!!on;H.scale.visible=!!on;H.jug.visible=false;r.m.userData.set({on:!!on,input:on?'recover':'closed',output:on?1:0,low:on?60:0,high:on?180:0});if(on)this.took(0);rig.shade()},
  took(lb){H.scale.userData.set({lb,unit:'lboz',note:'NET'});kit().tank.userData.set({tag:'R-410A',net:Math.round(lb*10)/10,vapor:1})},
  async renew(n,ms=700){const p=rig.part(n);if(!p)return;const z=p.position.z,far=n==='compressor'?34:n==='drier'?7:9;await rig.go(ms,t=>{p.position.z=z+far*ease(t);rig.shade()});p.visible=false;rig.shade();await rig.go(ms*.6,()=>{});p.visible=true;await rig.go(ms,t=>{p.position.z=z+far*(1-ease(t));rig.shade()});p.position.z=z}}};
Object.assign(Rig.PARTS=Rig.PARTS||{},{recTank:['Recovery cylinder','Gray with a yellow top. Made to be filled again and again, up to 80 percent.'],recMachine:['Recovery machine','Pulls refrigerant out of the system and pushes it into the cylinder.']});
})();
