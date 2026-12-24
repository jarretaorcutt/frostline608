/* Can a finger reach what this step asks for? tests/play.py and tests/lesson_fit.py run this in the page, with the camera at rest and before the question is answered.
   It looks for the part itself, not for its box: it takes spots all over what is drawn of it and tries each one, so a thin chain or a part behind a cover is judged by what really shows.
   Gives back {kind, spot, bad, look}. spot: the best place to tap. bad: what is wrong, in words. look: a tap would count, but the student cannot see the part, because something solid stands in front of it. How far beside a part a tap still counts is up to rig/play.js, so a part may be a little smaller here than a finger. */
(()=>{
 const c=Rig.current,g=c.rig,t=c.api.task,s=c.L.stops[c.step],bad=[],look=[];if(!t||t.solved)return{bad,look};
 const cv=g.canvas,r=cv.getBoundingClientRect(),desk=matchMedia('(min-width:900px),(min-width:640px) and (max-height:500px)').matches,name=n=>Rig.PARTS?.[n]?.[0]||n,
  open=p=>!!p&&p[0]>=0&&p[1]>=0&&p[0]<innerWidth&&p[1]<innerHeight&&document.elementFromPoint(p[0],p[1])===cv,there=l=>g.sees(g.view(true),l).map(p=>p&&[p[0]+r.left,p[1]+r.top]),
  /** A piece counts as the thing it belongs to: the handle of a faucet is the faucet. */ of=(k,n)=>{for(let q=g.part(k);q;q=q.parent)if(q.userData.part===n)return true;return k===n},
  on=(p,n)=>{if(!open(p))return false;const h=g.hit({clientX:p[0],clientY:p[1]});return!!h&&(h.all||[h.name]).some(k=>of(k,n))},
  /** What stands in front of a part at this spot. Glass does not count. */ hides=(p,n)=>{const h=g.hit({clientX:p[0],clientY:p[1]});return h?.name&&!of(h.name,n)&&h.object.layers.isEnabled(0)&&h.all.indexOf(h.name)<h.all.findIndex(k=>of(k,n))?h.name:null};
 /** Spots spread over everything that is drawn of a part. */
 const over=n=>{
  const l=[],P=g.part(n),v=new THREE.Vector3,m4=new THREE.Matrix4,m5=new THREE.Matrix4;if(!P)return l;P.updateWorldMatrix(true,true);const all=[];P.traverseVisible(m=>{if(m.isMesh&&!m.userData.shell&&!m.userData.ghost&&m.geometry?.attributes.position)all.push(m)});
  for(const m of all){const a=m.geometry.attributes.position,ix=m.geometry.index,tri=Math.floor((ix?ix.count:a.count)/3),copies=m.isInstancedMesh?m.count:1,want=Math.max(8,Math.round(260/all.length)),step=Math.max(1,Math.floor(tri*copies/want));
   for(let k=0;k<tri*copies;k+=step){const f=k%tri,i=Math.floor(k/tri);v.set(0,0,0);for(let q=0;q<3;q++){const j=ix?ix.getX(f*3+q):f*3+q;v.x+=a.getX(j)/3;v.y+=a.getY(j)/3;v.z+=a.getZ(j)/3}if(m.isInstancedMesh){m.getMatrixAt(i,m5);m4.multiplyMatrices(m.matrixWorld,m5)}else m4.copy(m.matrixWorld);l.push(v.clone().applyMatrix4(m4))}}
  return there(l)};
 /** The best spot on a part, and how much of the part lies under a fingertip there: 25 places in a square, 24 pixels wide for a finger and 16 for a mouse. A thin chain or a coil full of gaps is easy to hit, a dot is not. */
 const pad=[];for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++)if(i||j)pad.push([i*(desk?4:6),j*(desk?4:6)]);
 const find=n=>{
  const seen=over(n).filter(Boolean),free=seen.filter(open),X=[],Y=[],wide=l=>l.length?Math.max(...l)-Math.min(...l):0;let best=null,most=0,tried=0,shut={},clear=0;for(let k=0;k<free.length&&tried<70;k+=Math.max(1,Math.floor(free.length/70))){tried++;const p=free[k];if(!on(p,n))continue;X.push(p[0]);Y.push(p[1]);const q=hides(p,n);if(q)shut[q]=(shut[q]||0)+1;else clear++;
   const got=1+pad.filter(([x,y])=>on([p[0]+x,p[1]+y],n)).length;if(got>most){most=got;best=p}if(most>=14)break}
  if(most&&most<3&&Math.max(wide(X),wide(Y))>(desk?24:36))most=3;   // a big thing made of thin tubes: a tap between two of them still counts
  return{n,most,spot:best,shut:clear?null:Object.keys(shut).sort((a,b)=>shut[b]-shut[a])[0],why:!seen.length?'is not drawn':!free.length?'lies outside the free part of the picture':!best?'is hidden behind something':`is too small: ${most} of 25 places under a fingertip`}};
 let spot=null;
 if(t.kind==='pick'||t.kind==='order'){
  const l=(t.walks?t.wanted():[].concat((s.pick||s.order).want)).map(n=>{/* a step that flies from part to part has only the next one in sight */const e=t.rings?.[n]&&there([g.middle(n)])[0];return open(e)?{n,most:25,spot:e}:find(n)});spot=(t.kind==='pick'?l.reduce((a,b)=>b.most>a.most?b:a):l[0]).spot;
  const no=l.filter(x=>x.most<3);if(t.kind==='order'?no.length:no.length===l.length)for(const x of no.slice(0,4))bad.push(`${name(x.n)} ${x.why}`);
  for(const x of t.kind==='order'?l:l.every(x=>x.shut)?l:[])if(x.shut)look.push(`${name(x.n)} stands behind ${name(x.shut)}`)}
 else if(t.kind==='turn'&&s.turn.part){
  spot=there([g.middle(s.turn.part)])[0];if(!open(spot)&&!find(s.turn.part).spot)bad.push(`${name(s.turn.part)}, the part to turn, cannot be reached`)}
 else if(t.kind==='place'){
  const at=t.places(),keys=Object.keys(at),p=there(keys.map(k=>at[k])),said=k=>s.place.names?.[k]||name(k);spot=there([t.tool.position])[0];
  if(!open(spot)){const b=t.box?.(),q=b&&there([b.getCenter(new THREE.Vector3)])[0];if(!open(q))bad.push('the thing to carry is out of reach')}
  p.forEach((q,i)=>{if(![[0,0],[11,0],[-11,0],[0,11],[0,-11]].every(([x,y])=>open(q&&[q[0]+x,q[1]+y])))bad.push(`the ring at ${said(keys[i])} is covered or outside the picture`);for(let j=0;j<i;j++)if(q&&p[j]&&Math.hypot(q[0]-p[j][0],q[1]-p[j][1])<24)bad.push(`the rings at ${said(keys[i])} and ${said(keys[j])} lie on top of each other`)})}
 return{kind:t.kind,spot,bad,look}})
