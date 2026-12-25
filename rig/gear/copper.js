/* Rig gear: the tubing bench. Copper here really changes shape as you work it. Inches in, feet out. Needs gear/service first.

   const b=Rig.Gear.tubingBench();   rig.add(b); b.userData.attach(rig);
   Everything on it is a named part in one space measured in inches, so a tool can be carried anywhere:
   b.userData.pose('cutter',{x,y,z,rx,ry,rz})      put it there now. b.userData.pose('cutter') puts it back where it rests.
   b.userData.tween('cutter',{...},{lift:2})       a function of 0 to 1 for c.go(ms, f)
   b.userData.set({...})                           the state of the work; leave out what does not change:
     cut 0..1       how deep the cutter has gone. 1 is through.
     end {neck,burr,flare,len,lean,swage,crush}    the worked end of the short piece
     bend {r,turn}  the practice bend: radius in inches and degrees. Too tight and it flattens, then kinks.
     lever 0..180   the lever bender, and the tube in it
     screw 0..1     the yoke: down to the copper by .4, flare finished at 1. punch 0..1 does the same with the swaging punch in it
     torque ft-lb   the wrench turns, its screen reads, and the joint squeezes
     psi, leak {a,b,c} 0..1, soap 0..1             the test stand
   Real sizes: 5/8 inch refrigeration tube is 0.625 outside with a 0.035 wall. Its flare nut thread is 7/8-14.
   flareWidth(len) gives the width of the finished flare for a length of tube laid over the cone. */
(function(){
'use strict';
const T=THREE,Rig=window.Rig,PI=Math.PI,RAD=PI/180,{form,V,mix,clamp}=Rig,G=Rig.Gear||(Rig.Gear={}),H=G.bits,P=Rig.prints||(Rig.prints={});
const R=.3125,WALL=.035,TOP=34,step=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)},SANS='Inter,Arial,sans-serif',font=(g,px,w=700)=>{g.font=`${w} ${px}px ${SANS}`};
const BLK=['plastic',{color:'#191c1f',rough:.5}],STL=['steel',{color:'#c2c9cf',streak:[0,0,0,0],rough:.27,grain:[8,.006,.07,.07],dirt:[0,.06,0,0]}],RED=['plastic',{color:'#c8302a',rough:.36}],YEL=['paint',{color:'#f3ac05',rough:.36,coat:[.45,.24]}],BLUE=['paint',{color:'#1f5fae',rough:.4,coat:[.4,.25]}],CUTFACE=['brass',{color:'#f0cf7e',rough:.5,side:T.DoubleSide,grain:[8,.006,.06,.06]}];
// New copper and brass, clean enough to look at from a few inches away
const CU=['copper',{color:'#e39a70',rough:.27,grain:[6,.006,.1,.1],dirt:[0,.05,0,0]}],BRS=['brass',{rough:.27,grain:[8,.007,.08,.07],dirt:[0,.05,0,0]}],BARS=['steel',{color:'#cfd5da',rough:.32,grain:[7,.008,.08,.06],streak:[0,.06,0,16],dirt:[0,.04,0,0]}];

/* ---------- metal that can be squeezed, leaned on or cut open ---------- */
/** Faces spun around y. Each row is one smooth face, listed up the outside, over the rim and down the inside. A point is [radius,height], and either may be a function of the angle, so a face can be a hexagon, sit crooked or have a crack in it. */
function turned(rows,A,geo){
 const n=A.length,full=Math.abs(A[n-1]-A[0]-PI*2)<1e-4,val=(v,f)=>typeof v==='function'?v(f):v;let count=0,quads=0;for(const L of rows){count+=L.length*n;quads+=(L.length-1)*(n-1)}
 const fresh=!geo;if(fresh){geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(new Float32Array(count*3),3));geo.setAttribute('normal',new T.BufferAttribute(new Float32Array(count*3),3));geo.setAttribute('uv',new T.BufferAttribute(new Float32Array(count*2),2))}
 const pos=geo.attributes.position.array,nor=geo.attributes.normal.array,uv=geo.attributes.uv.array,idx=fresh?new Uint32Array(quads*6):null;let o=0,q=0;
 for(const L of rows){const m=L.length,at=o;
  for(let j=0;j<n;j++){const f=A[j],s=Math.sin(f),c=Math.cos(f);for(let i=0;i<m;i++){const r=val(L[i][0],f),k=(at+j*m+i)*3;pos[k]=r*s;pos[k+1]=val(L[i][1],f);pos[k+2]=r*c;uv[(at+j*m+i)*2]=j/(n-1);uv[(at+j*m+i)*2+1]=i/(m-1)}}
  for(let j=0;j<n;j++){const a=j===0?(full?n-2:0):Math.abs(A[j]-A[j-1])<1e-7?j:j-1,b=j===n-1?(full?1:n-1):Math.abs(A[j+1]-A[j])<1e-7?j:j+1;
   for(let i=0;i<m;i++){const p=(at+a*m+i)*3,r=(at+b*m+i)*3,u=(at+j*m+Math.max(0,i-1))*3,w=(at+j*m+Math.min(m-1,i+1))*3,ax=pos[r]-pos[p],ay=pos[r+1]-pos[p+1],az=pos[r+2]-pos[p+2],bx=pos[w]-pos[u],by=pos[w+1]-pos[u+1],bz=pos[w+2]-pos[u+2];
    let x=ay*bz-az*by,y=az*bx-ax*bz,z=ax*by-ay*bx;const l=Math.hypot(x,y,z)||1,k=(at+j*m+i)*3;nor[k]=x/l;nor[k+1]=y/l;nor[k+2]=z/l}}
  if(fresh)for(let j=0;j<n-1;j++)for(let i=0;i<m-1;i++){const a=at+j*m+i,b=a+m;idx.set([a,b,b+1,a,b+1,a+1],q);q+=6}
  o+=m*n}
 if(fresh)geo.setIndex(new T.BufferAttribute(idx,1));else{geo.attributes.position.needsUpdate=geo.attributes.normal.needsUpdate=true}
 geo.computeBoundingSphere();geo.boundingBox=null;return geo}
const round=(seg=48,from=0,arc=PI*2)=>Array.from({length:seg+1},(_,i)=>from+arc*i/seg);
/** Angles for a hexagon: each corner is listed twice so it stays sharp. */
const hexAngles=(from=0,arc=PI*2,per=6)=>{const L=[],w=PI/3;for(let i=0;i<Math.round(arc/w*per)+1;i++){const f=from+i*w/per;L.push(f);if(i&&i<Math.round(arc/w*per)&&i%per===0)L.push(f)}return L};
const hexR=af=>f=>af/2/Math.cos(((f%(PI/3))+PI/3)%(PI/3)-PI/6);
/** Thread as a run of small ridges, listed from y0 to y1. */
const thread=(r,y0,y1,n,d=.022)=>{const L=[];for(let i=0;i<n;i++)L.push([r-d,mix(y0,y1,i/n)],[r,mix(y0,y1,(i+.5)/n)]);L.push([r-d,y1]);return L};
H.turned=turned;H.round=round;
/** Moving named parts about. `rest` says where each one lies when it is not in use: [x,y,z,rx,ry,rz] in inches and radians. */
H.mover=(root,rest,also={})=>{
 const named={};root.traverse(x=>{if(x.userData.part)named[x.userData.part]=x});for(const k in also)named[k]=named[also[k]];
 const pose=(n,p)=>{const g=named[n],r=rest[n]||[0,0,0,0,0,0];p=p||{};g.position.set(p.x??r[0],p.y??r[1],p.z??r[2]);g.rotation.set(p.rx??r[3],p.ry??r[4],p.rz??r[5]);return g};
 const tween=(n,p,c={})=>{const g=named[n],a=g.position.clone(),qa=g.quaternion.clone();pose(n,p);const b=g.position.clone(),qb=g.quaternion.clone();g.position.copy(a);g.quaternion.copy(qa);const lift=c.lift??Math.min(3,a.distanceTo(b)*.18);return t=>{g.position.lerpVectors(a,b,t);g.position.y+=Math.sin(t*PI)*lift;g.quaternion.slerpQuaternions(qa,qb,t)}};
 /** Where a tool goes so its +y points along `dir` from `at`, with its +x as near to `side` as it can be. */
 const aim=(at,dir,side)=>{const y=V(...dir).normalize(),x=V(...side);x.addScaledVector(y,-x.dot(y)).normalize();const z=x.clone().cross(y),e=new T.Euler().setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,z));return{x:at[0],y:at[1],z:at[2],rx:e.x,ry:e.y,rz:e.z}};
 return{named,pose,tween,aim}};

/* ---------- one end of a copper tube ---------- */
/** y runs along the tube and the worked end is up, at y=0 before it is formed. `cracks` are [angle, half width, depth 0..1]. `gap` is the room left inside a swage. */
G.copper=(o={})=>{
 const L=o.long||10,Z=1.25,N=42,cracks=o.cracks||[],from=o.from||0,arc=o.arc||PI*2,cut=arc<PI*2-.01,A=round(o.seg||60,from,arc);
 for(const [a,w] of cracks)for(const k of [-1,-.55,-.2,-.04,.04,.2,.55,1])A.push(a+k*w);A.sort((a,b)=>a-b);
 const st={neck:0,burr:0,flare:0,len:.101,lean:0,swage:0,crush:0},S=Array.from({length:N+1},(_,i)=>Z*(1-Math.pow(1-i/N,1.75)));
 const wob=f=>1+.07*Math.sin(f*2+1)+.03*Math.sin(f*5+2.2);   // a wheel cutter rolls one smooth lip inward, a little higher on one side
 /** The outside line and the wall at a distance along the tube. */
 let X=[],Y=[],AL=[];const M=90;
 const work=()=>{X=[];Y=[];AL=[];let x=0,y=-Z;const hinge=Z-st.len;for(let i=0;i<=M;i++){const s=Z*1.06*i/M,al=45*RAD*st.flare*step(hinge-.03,hinge+.035,s);if(i){const d=Z*1.06/M;x+=Math.sin(al)*d;y+=Math.cos(al)*d}X.push(x);Y.push(y);AL.push(al)}};
 const at=s=>{const t=clamp(s/(Z*1.06)*M,0,M-.001),i=Math.floor(t),k=t-i,al=mix(AL[i],AL[i+1],k),over=st.swage>0?(WALL+(o.gap??.005))*step(Z-st.swage-.13,Z-st.swage-.01,s):0,nk=st.neck*WALL*Math.pow(clamp((s-(Z-.05))/.05,0,1),1.4);
  const thin=1-(.16*st.flare+.45*st.crush)*clamp((s-(Z-st.len))/st.len,0,1)-(st.swage>0?.1*step(Z-st.swage-.13,Z-st.swage,s):0);return{r:R+mix(X[i],X[i+1],k)+over-nk,y:mix(Y[i],Y[i+1],k),al,w:WALL*thin}};
 const stop=f=>{let e=Z+st.lean*.05*Math.cos(f)*Math.max(st.flare,.001);for(const [a,w,d] of cracks)e-=st.flare*st.len*d*Math.max(0,1-Math.abs(f-a)/w);return e};
 const memo=new Map(),spot=(i,f)=>{const k=i+'_'+f;let v=memo.get(k);if(!v){v=at(S[i]*stop(f)/Z);memo.set(k,v)}return v};
 const burr=(i,f)=>st.burr*.07*Math.pow(clamp((S[i]-(Z-.06))/.06,0,1),1.5)*wob(f),low=st.low||0;
 const rows=()=>{const out=S.map((_,i)=>[f=>spot(i,f).r,f=>spot(i,f).y]),inn=S.map((_,i)=>[f=>{const p=spot(i,f);return p.r-p.w*Math.cos(p.al)-burr(i,f)},f=>{const p=spot(i,f);return p.y+p.w*Math.sin(p.al)-burr(i,f)*.35}]);
  return[[[R-WALL,-L],[R,-L]],[[R,-L],[R,mix(-L,-Z,.5)],...out],[out[N],inn[N]],[...inn.slice().reverse(),[R-WALL,mix(-L,-Z,.5)],[R-WALL,-L]]]};
 const mesh=new T.Mesh(undefined,Rig.skin(...(o.skin||CU)));mesh.castShadow=mesh.receiveShadow=true;mesh.userData.keep=true;let face=null;if(cut){face=new T.Mesh(new T.BufferGeometry(),Rig.skin('copper',{color:'#f4b896',rough:.5,side:T.DoubleSide,grain:[6,.004,.05,.05],dirt:[0,0,0,0]}));face.userData.keep=true;mesh.add(face)}
 mesh.userData.set=(v={})=>{Object.assign(st,v);memo.clear();work();const Q=rows(),had=mesh.geometry.attributes.position;if(had)turned(Q,A,mesh.geometry);else mesh.geometry=turned(Q,A);
  if(face){const p=[],x=[],n=S.length;for(const f of [A[0],A.at(-1)]){const b=p.length/3,O=Q[1],I=Q[3].slice().reverse(),g=v=>typeof v==='function'?v(f):v;O.forEach((q,i)=>{for(const [r,y] of [q,I[i]])p.push(g(r)*Math.sin(f),g(y),g(r)*Math.cos(f));if(i)x.push(b+i*2-2,b+i*2-1,b+i*2,b+i*2,b+i*2-1,b+i*2+1)})}face.geometry.setAttribute('position',new T.Float32BufferAttribute(p,3));face.geometry.setIndex(x);face.geometry.computeVertexNormals();face.geometry.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(p.length/3*2),2));face.geometry.computeBoundingSphere()}
  return mesh};
 mesh.userData.state=st;return mesh.userData.set(o.state||{})};
G.copper.width=len=>2*(R+Math.SQRT1_2*len);

/* ---------- a bend that can go wrong ---------- */
/** A tube that runs along x, then turns up through `turn` degrees at radius `r`. It keeps its length. Under five times its own width, bent by hand, it flattens; much under, it kinks. */
function bendTube(long,o={}){
 const mesh=new T.Mesh(new T.BufferGeometry(),Rig.skin(...CU)),N=96,K=22;mesh.castShadow=mesh.receiveShadow=true;mesh.userData.keep=true;const pos=new Float32Array((N+1)*(K+1)*3),nor=new Float32Array(pos.length),uv=new Float32Array((N+1)*(K+1)*2),idx=[];for(let i=0;i<N;i++)for(let j=0;j<K;j++){const a=i*(K+1)+j,b=a+K+1;idx.push(a,b,a+1,b,b+1,a+1)}
 const g=mesh.geometry;g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('normal',new T.BufferAttribute(nor,3));g.setAttribute('uv',new T.BufferAttribute(uv,2));g.setIndex(idx);
 const caps=[0,1].map(()=>{const c=new T.Mesh(once('ringface',()=>new T.RingGeometry(R-WALL,R,28)),Rig.skin('copper',{side:T.DoubleSide}));c.userData.keep=true;mesh.add(c);const d=new T.Mesh(once('holeface',()=>new T.CircleGeometry(R-WALL,24)),Rig.skin('plastic',{color:'#120c08',rough:.95,side:T.DoubleSide}));d.userData.keep=true;c.add(d);return c});
 mesh.userData.set=({r=5,turn=90,held=false,lead=o.lead??long*.42})=>{
  const th=turn*RAD,al=r*th,D=2*R,tight=held?0:clamp((5-r/D)/3,0,1),mid=lead+al/2,line=s=>{if(s<=lead)return[s,0,0];if(s<lead+al){const f=(s-lead)/r;return[lead+r*Math.sin(f),r*(1-Math.cos(f)),f]}const e=s-lead-al;return[lead+r*Math.sin(th)+Math.cos(th)*e,r*(1-Math.cos(th))+Math.sin(th)*e,th]};
  for(let i=0;i<=N;i++){const s=long*i/N,[x,y,f]=line(s),nx=-Math.sin(f),ny=Math.cos(f),in01=al>0?step(lead-.5,lead+.4,s)*(1-step(lead+al-.4,lead+al+.5,s)):0,fold=tight*Math.exp(-(((s-mid)/(D*(1.5-tight*.75)))**2))*Math.min(1,turn/60),oval=tight*.3*in01*Math.min(1,turn/60);
   for(let j=0;j<=K;j++){const a=j/K*PI*2,c=Math.cos(a),z=Math.sin(a),squash=c>0?1-oval-fold*fold*1.05:1-oval*.9-fold*.42,wide=1+oval*.42+fold*.36,u=R*c*squash,k=(i*(K+1)+j)*3;pos[k]=x+nx*u;pos[k+1]=y+ny*u;pos[k+2]=R*z*wide;uv[(i*(K+1)+j)*2]=s}}
  g.computeVertexNormals();for(let i=0;i<=N;i++){const a=i*(K+1)*3,b=a+K*3;for(let q=0;q<3;q++){const m=nor[a+q]+nor[b+q];nor[a+q]=nor[b+q]=m}const l=Math.hypot(nor[a],nor[a+1],nor[a+2])||1;for(let q=0;q<3;q++)nor[a+q]=nor[b+q]=nor[a+q]/l}
  g.attributes.position.needsUpdate=g.attributes.normal.needsUpdate=true;g.computeBoundingSphere();g.computeBoundingBox();
  const [x1,y1,f1]=line(long);caps[0].position.set(-.002,0,0);caps[0].rotation.set(0,-PI/2,0);caps[1].position.set(x1+Math.cos(f1)*.002,y1+Math.sin(f1)*.002,0);caps[1].rotation.set(-PI/2,0,0);caps[1].quaternion.setFromUnitVectors(V(0,0,1),V(Math.cos(f1),Math.sin(f1),0));
  mesh.userData.tight=tight;return mesh};
 return mesh.userData.set({})}
const cache=new Map();function once(k,f){if(!cache.has(k))cache.set(k,f());return cache.get(k)}
/** How a hand bend looks at a radius, in a word. */
G.bendWord=r=>{const k=r/(2*R);return k>=4.99?'Round':k>=3.4?'Flattening':'Kinked'};

/* ---------- soap bubbles ---------- */
/** Bubbles that swell at a leak, hang there and pop. `leak` 0 shows only a wet film. Built around y, in inches. */
function foam(n=34,seed=3){
 const rnd=Rig.rng(seed),d=[],m=new T.InstancedMesh(new T.SphereGeometry(1,18,12),new T.ShaderMaterial({transparent:true,depthWrite:false,vertexShader:'varying vec3 n,e,w;void main(){vec4 p=modelViewMatrix*instanceMatrix*vec4(position,1.);e=-p.xyz;n=normalMatrix*mat3(instanceMatrix)*normal;w=normal;gl_Position=projectionMatrix*p;}',
  fragmentShader:`varying vec3 n,e,w;void main(){vec3 N=normalize(n),E=normalize(e);float f=1.-abs(dot(N,E));vec3 film=.5+.5*cos(6.283*(vec3(0.,.33,.67)+f*1.7+w.y*.35));float hi=pow(max(dot(reflect(-E,N),normalize(vec3(-.4,.8,.5))),0.),60.);gl_FragColor=vec4(mix(vec3(.93,.97,1.),film,.16)*(.72+f*.7)+hi*2.2,.3+pow(f,1.8)*.6+hi);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  }`}),n);m.userData={keep:true,flow:true,loose:true,shell:true};m.raycast=()=>{};m.frustumCulled=false;m.renderOrder=9;
 for(let i=0;i<n;i++)d.push({a:rnd()*PI*2,y:(rnd()-.35)*.34,s:.05+rnd()*rnd()*.2,t:rnd(),v:.16+rnd()*.34});const q=new T.Object3D();let leak=0,wet=0;
 m.userData.set=(l,w=1)=>{const was=leak+wet*10;leak=l;wet=w;m.visible=wet>0;if(m.visible&&was!==leak+wet*10)draw(0)};m.userData.tick=dt=>{if(m.visible&&leak>.01)draw(dt)};   // where nothing leaks, a few small bubbles just sit there
 const draw=dt=>{d.forEach((b,i)=>{b.t+=dt*b.v*(.5+leak);if(b.t>1){b.t=0;b.a=rnd()*PI*2;b.y=(rnd()-.35)*.34}const k=b.t<.93?Math.pow(b.t/.93,.6):0,s=b.s*k*(.35+.85*leak)*(i<n*(.25+.75*leak)?1:0)*wet,r=.36+s*.8;q.position.set(Math.sin(b.a)*r,b.y+s*.3,Math.cos(b.a)*r);q.scale.setScalar(Math.max(1e-5,s));q.updateMatrix();m.setMatrixAt(i,q.matrix)});m.instanceMatrix.needsUpdate=true};for(let i=0;i<n;i++)m.setMatrixAt(i,q.matrix.makeScale(1e-5,1e-5,1e-5));m.userData.set(0,0);return m}

/* ---------- prints ---------- */
P.flareCard=()=>Rig.print(900,640,(g,w,h)=>{g.fillStyle='#f6f5ef';g.fillRect(0,0,w,h);g.fillStyle='#1f5fae';g.fillRect(0,0,w,116);g.fillStyle='#fff';font(g,56,900);g.fillText('FLARE NUT CHART',34,78);g.fillStyle='#14171a';font(g,32,600);g.fillText('From the unit’s own manual. Every maker prints one.',34,170);
 const row=(y,a,b,c,big)=>{font(g,big?46:32,big?800:700);g.fillStyle=big?'#14171a':'#4b5962';g.fillText(a,34,y);g.fillText(b,270,y);g.fillText(c,600,y);g.fillStyle='#c9ccc6';g.fillRect(34,y+22,w-68,3)};row(240,'TUBE','FLARE WIDTH','TORQUE');row(330,'3/8 in','.504 to .520','24 to 31 ft-lb',1);g.fillStyle='#ffe9a8';g.fillRect(20,366,w-40,98);row(430,'5/8 in','.760 to .776','50 to 60 ft-lb',1);
 g.fillStyle='#14171a';font(g,30,600);g.fillText('Hold the fitting with a second wrench.',34,530);g.fillText('A leaking flare gets cut off and made again.',34,576)},{roughness:.7});
P.barMarks=L=>Rig.print(2400,46,(g,w,h)=>{g.fillStyle='rgba(12,14,16,.95)';font(g,42,900);g.textAlign='center';for(const [x,t] of L)g.fillText(t,(x+4.4)/8.8*w,37);g.textAlign='left'},{transparent:true,depthWrite:false,roughness:.4,polygonOffset:true,polygonOffsetFactor:-2});
P.soap=()=>Rig.print(640,420,(g,w,h)=>{g.fillStyle='#0f63b8';g.fillRect(0,0,w,h);g.fillStyle='#fff';font(g,92,900);g.fillText('BUBBLES',34,128);font(g,44,700);g.fillText('Leak detector liquid',36,196);font(g,34,600);g.fillText('Watch each joint for a few minutes.',36,262);g.strokeStyle='rgba(255,255,255,.75)';g.lineWidth=6;for(const [x,y,r] of [[470,340,44],[545,300,26],[400,360,22],[570,372,30]]){g.beginPath();g.arc(x,y,r,0,7);g.stroke()}},{roughness:.3});
P.degrees=()=>Rig.print(1024,128,(g,w,h)=>{g.fillStyle='rgba(8,10,12,.9)';g.textAlign='center';for(let i=0;i<=12;i++){const x=w*(i+.5)/13;g.fillRect(x-2,0,4,i%3?30:52);if(i%3===0){font(g,42,900);g.fillText(i*15,x,100)}}g.textAlign='left'},{transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,roughness:.4});

/* ---------- the bench ---------- */
/* Holes in the flaring bar, by where they sit along it: tube radius and its name. */
const HOLES=[[2.9,.3125,'5/8'],[1.62,.25,'1/2'],[.6,.1875,'3/8'],[-.28,.1563,'5/16'],[-1.04,.125,'1/4'],[-1.7,.0938,'3/16']],SEAT=.0565;
const BAR={x:12.6,y:TOP+5.2,z:14.6},HX=BAR.x+2.9;   // where the bar sits in the vise, and the hole for 5/8 tube
const RUN={x:-5,y:TOP+5.6,z:-1.5};                  // where the cut is made
const JOINT={a:[23.4,TOP+6.4],b:[27.2,TOP+6.4],c:[31,TOP+6.4],z:-5.1};  // three flare fittings on the test stand, facing you
const FH=1.42;                                      // how far a fitting's nose stands out of the block
const REST={cutter:[-19.4,TOP+.86,9.2,0,.45,PI/2],reamer:[-15.4,TOP+.74,7.4,-PI/2,0,-.12],nut:[-11.4,TOP+.14,10.4,0,.3,0],yoke:[-6.6,TOP+1.41,8.4,0,.5,0],punch:[-2.6,TOP+.56,7.2,PI/2,0,.2],torque:[-2.4,TOP+.72,4.2,PI/2,0,-PI/2],backup:[-6.4,TOP+.3,2,PI/2,0,-PI/2],caliper:[-1.6,TOP+.24,12.4,PI/2,0,0],soap:[20,TOP,3.4,0,-.3,0],hammer:[2.6,TOP+.62,1.6,PI/2,0,-.12],mate:[HX,BAR.y+9,BAR.z,PI,0,0],work:[RUN.x,RUN.y,RUN.z,0,0,PI/2]};

G.tubingBench=(o={})=>{
 const m=Rig.gear((k,part)=>{const refs={};
  /* the bench itself */
  const b=part('benchTop');b.group.userData.eye=[0,TOP,10];b.box(['wood',{color:'#b78a56',streak:[0,.5,0,2.6]}],72,1.9,27,0,TOP-.95,0,{r:.22});for(let i=-8;i<=8;i++)b.box(['wood',{color:'#6d4c2b'}],72.02,.02,.045,0,TOP+.001,i*1.6,{r:0});
  const mt=['powder',{color:'#39444d'}];for(const x of [-33,33])for(const z of [-11,11]){b.box(mt,2,31.6,2,x,16.3,z,{r:.16});b.cyl('rubber',1.3,.7,x,.35,z)}for(const z of [-11,11])b.box(mt,64,2.4,1.4,0,30.6,z,{r:.14});for(const x of [-33,33])b.box(mt,1.4,2.4,20,x,30.6,0,{r:.14});b.box(mt,64,.8,21,0,8.4,0,{r:.1});for(const x of [-33,33])b.box(mt,1.4,1.6,20,x,8.4,0,{r:.14});
  b.box(['rubber',{color:'#20262b'}],27,.14,13.4,-8.6,TOP+.07,6.6,{r:.06});
  // Two drawers under the left end, and a back board that holds the chart
  const dr=b.at(-22,25.6,1);dr.box(['powder',{color:'#8f2a22'}],19,7.6,22,0,0,0,{r:.2});for(const y of [-1.9,1.9]){dr.box(['powder',{color:'#a83027'}],18,3.4,.5,0,y,11.1,{r:.12});dr.box('aluminum',11,.5,.6,0,y+1.1,11.5,{r:.12})}
  b.box(['powder',{color:'#2f3942'}],72,21,.7,0,TOP+10.5,-13.6,{r:.12});const dots=[];for(let x=-34;x<=34;x+=2)for(let y=3;y<=19;y+=2)dots.push([x,TOP+y,-13.24]);b.many(['plastic',{color:'#0c0f12',rough:.95}],once('peg',()=>new T.CircleGeometry(.14,8)),dots);
  const cd=part('flareCard',13.4,TOP+11.8,-13);cd.box(['aluminum'],12.6,9.1,.16,0,0,0,{r:.06});cd.print(P.flareCard(),12.2,8.7,0,0,.1);for(const x of [-5.9,5.9])cd.cyl(STL,.16,.2,x,4.2,.12,{axis:'z'});
  // Things a bench like this has on its board
  const hang=(x,y,f)=>{b.cyl(STL,.12,1.1,x,y,-12.8,{axis:'z'});f(b.at(x,y,-12.5))};hang(-8,TOP+17,q=>{q.tube(RED,[[-.9,-8,0],[-.35,-3.6,0],[-.3,-1,0]],.34,{bend:3});q.tube(RED,[[.9,-8,0],[.35,-3.6,0],[.3,-1,0]],.34,{bend:3});q.box(STL,1.5,2.2,.5,0,.2,0,{r:.3})});hang(-3.4,TOP+17,q=>{q.ring(YEL,1.7,.42,0,-1.7,0,{axis:'z'});q.ring(YEL,1.45,.3,0,-1.7,0,{axis:'z'})});
  hang(-14,TOP+17,q=>{q.box(STL,.9,9,.12,0,-4.2,0,{r:.03});q.box(BLK,1.2,3.2,.5,0,-9.6,0,{r:.2})});hang(.8,TOP+17,q=>{q.wire(['cloth',{color:'#c8d2d8'}],[[0,.3,.2],[-1.4,-1.4,.3],[-1.6,-4,.5],[-.8,-6.2,.3],[0,-6.8,.2],[.8,-6.2,.3],[1.6,-4,.5],[1.4,-1.4,.3],[0,.3,.2]],.11)});

  /* the coil, and the run that is being cut */
  const co=part('coil');co.group.userData.eye=[-24,TOP+2,-4.6];const cx=-24.4,cz=-4.6;
  // Lay the coil flat, one ring inside the next, then bring the end up to the stands.
  const flat=[];for(let i=0;i<=170;i++){const t=i/170,a=-t*3*PI*2+PI/2,r=5.6+t*2.5;flat.push(V(cx+Math.cos(a)*r,TOP+.34,cz+Math.sin(a)*r))}
  const e=flat.at(-1);co.tube(CU,[...flat,V(e.x+3,TOP+.5,e.z),V(e.x+6.6,TOP+1.6,e.z-.7),V(-14.4,TOP+3.7,1),V(-11.9,RUN.y-.4,-.8),V(-9.6,RUN.y,RUN.z),V(-7.2,RUN.y,RUN.z),V(-6.2,RUN.y,RUN.z)],R,{soft:true,steps:300,seg:16,caps:false});
  refs.supply=G.copper({long:1.3});refs.supply.position.set(RUN.x,RUN.y,RUN.z);refs.supply.rotation.z=-PI/2;co.group.add(refs.supply);
  const st=part('tubeStand');st.group.userData.eye=[-3,TOP+3,-1.5];for(const x of [-9,.6]){st.box(['powder',{color:'#39444d'}],2.4,.34,4.4,x,TOP+.17,RUN.z,{r:.08});st.box(['powder',{color:'#39444d'}],.9,4.4,1.1,x,TOP+2.4,RUN.z,{r:.1});st.plate(BLK,[[-1,-.7,.1],[1,-.7,.1],[1,.62,.12],[0,-.32,.12],[-1,.62,.12]],.9,x,TOP+5.4,RUN.z,{axis:[0,PI/2,0],bevel:.06})}

  /* the short piece: everything after the cut happens to this */
  const wk=part('work',...REST.work.slice(0,3),REST.work.slice(3));refs.work=G.copper({long:10,seg:100});wk.group.add(refs.work);wk.group.userData.eye=[0,-2,0];const cap=wk.part('endCap',0,-10,0);cap.lathe(['plastic',{color:'#f0b400',rough:.5}],[[.27,.42],[.33,.42],[.37,.36,.03],[.37,-.1,.05],[.42,-.12,.04],[.42,-.24,.05],[0,-.24]],0,0,0,{seg:28});

  /* tubing cutter: the tube runs through it along x */
  const c=part('cutter',...REST.cutter.slice(0,3),REST.cutter.slice(3)),body=['paint',{color:'#c22b22',rough:.34,coat:[.4,.2]}];c.group.userData.eye=[0,1,0];
  for(const x of [-.36,.36])c.plate(body,[[-.62,-1.05,.3],[.62,-1.05,.3],[.7,-.2,.3],[.34,.1,.2],[.36,2.5,.2],[-.36,2.5,.2],[-.95,2.2,.4],[-1.05,.4,.5],[-.86,-.5,.4]],.2,x,0,0,{axis:[0,PI/2,0],bevel:.06,steps:5});c.box(body,.6,.5,1.3,0,2.35,0,{r:.14});c.box(body,.6,2.4,.34,0,1.1,.82,{r:.12});
  for(const z of [-.29,.29]){c.cyl(STL,.2,.5,0,-(Math.sqrt((R+.2)**2-.29**2)),z,{axis:'x',bevel:.03});c.cyl(STL,.08,.98,0,-(Math.sqrt((R+.2)**2-.29**2)),z,{axis:'x'})}
  const cr=c.at(0,0,0);cr.group.userData.keep=true;cr.lathe(['steel',{rough:.16,streak:[0,0,0,0]}],[[0,.07],[.13,.07,.01],[.14,.035],[.3,.02],[.37,0],[.3,-.02],[.14,-.035],[.13,-.07,.01],[0,-.07]],0,R+.37,0,{axis:'x',seg:40,steps:1});cr.box(STL,.46,.8,.56,0,1.18,0,{r:.08});for(const x of [-.19,.19])cr.plate(STL,[[-.24,-.5,.2],[.24,-.5,.2],[.24,.4,0],[-.24,.4,0]],.08,x,R+.67,0,{axis:[0,PI/2,0],bevel:.02});cr.cyl('brass',.07,.6,0,R+.37,0,{axis:'x'});refs.wheel=cr.group;
  const kn=c.at(0,0,0);kn.group.userData.keep=true;kn.cyl(STL,.16,2.1,0,2.6,0);kn.add(H.fluted(.62,1.35,12,.12),BLK,0,4.1,0);kn.cyl(STL,.3,.3,0,3.3,0);refs.knob=kn.group;

  /* reamer: cone up */
  const rm=part('reamer',...REST.reamer.slice(0,3),REST.reamer.slice(3));rm.group.userData.eye=[0,-1.4,0];rm.add(once('reamcone',()=>turned([[[0,.62],[f=>.13+.012*Math.sign(Math.sin(f*6)),.42],[f=>.44*(1-.13*Math.max(0,Math.sin(f*6))),-.34],[f=>.44*(1-.13*Math.max(0,Math.sin(f*6))),-.5],[.2,-.66]].map(q=>q).reverse()],round(96))),['steel',{rough:.22,streak:[0,0,0,0]}]);rm.cyl(STL,.19,1,0,-1,0);rm.cyl('brass',.3,.3,0,-1.4,0);rm.add(H.fluted(.5,3.4,10,.12),['plastic',{color:'#1d6fc0',rough:.4}],0,-3.1,0);rm.cyl(BLK,.4,.3,0,-4.9,0);

  /* flare nuts: whole, and cut open to show the seat */
  const NUT=(from,arc)=>{const A=hexAngles(from,arc,5),r=hexR(1.142);return turned([[[f=>r(f)*.93,0],[f=>r(f),.07],[f=>r(f),.88],[f=>r(f)*.93,.95]],[[f=>r(f)*.93,.95],[.44,.96],[.33,.96]],[[.33,.96],[.32,.94],[.32,.71],[.4,.63]],[[.4,.63],...thread(.4375,.6,.04,7).map(([a,y])=>[.4375+.4375-a,y]),[.46,0]],[[.46,0],[f=>r(f)*.93,0]]],A)};
  const NUTSEC=[[.571,.07],[.571,.88],[.53,.95],[.33,.96],[.32,.94],[.32,.71],[.4,.63],[.44,.58],[.44,.03],[.46,0],[.53,0]],BR=BRS;
  const nutOf=(g,name)=>{const n=g.part(name);n.add(once('nut',()=>NUT(0,PI*2)),BR);return n.group};
  refs.nut=nutOf(k,'flareNut');refs.nut.userData.eye=[0,.5,0];

  /* flaring bar in the vise */
  const br=part('flareBar',BAR.x,BAR.y,BAR.z);br.group.userData.eye=[2,0,0];const notch=(grow,side)=>{const L=[[-4.4,side*.56,.12]];const hs=HOLES.slice().reverse();L.push([-4.4,side*.006]);for(const [x,r] of hs){const q=r+grow,n=10;for(let i=0;i<=n;i++){const a=PI-PI*i/n;L.push([x+Math.cos(a)*q,side*Math.max(.006,Math.sin(a)*q)])}}L.push([4.4,side*.006],[4.4,side*.56,.12]);return L},bar=BARS;
  for(const s of [-1,1]){br.plate(bar,notch(0,s),.9-SEAT,0,-(.9+SEAT)/2,0,{axis:[PI/2,0,0],bevel:.0});br.plate(bar,notch(SEAT,s),SEAT,0,-SEAT/2,0,{axis:[PI/2,0,0],bevel:.0})}for(const [x,r] of HOLES)br.add(once('seat'+r,()=>turned([[[r+SEAT,0],[r,-SEAT],[r-.004,-SEAT-.05]]],round(36))),['steel',{rough:.2,side:T.DoubleSide,streak:[0,0,0,0]}],x,.0005,0);
  br.print(P.barMarks(HOLES.map(h=>[h[0],h[2]])),8.8,.169,0,.004,.468,[-PI/2,0,0]);br.cyl(STL,.2,1.7,3.92,-.45,0,{axis:'z'});br.cyl(BRS,.3,.3,3.92,-.45,.78,{axis:'z'});br.plate(BRS,[[-.95,-.12,.1],[-.2,-.2,.1],[.2,-.2,.1],[.95,-.12,.1],[.95,.34,.2],[.45,.3,.2],[.2,.2,.1],[-.2,.2,.1],[-.45,.3,.2],[-.95,.34,.2]],.24,3.92,-.45,1,{bevel:.06});

  /* yoke: its screw moves on its own */
  const y=part('yoke',...REST.yoke.slice(0,3),REST.yoke.slice(3));y.group.userData.eye=[0,1.4,0];y.plate(BLUE,[[-1.12,-1.27,.2],[-.44,-1.27,.12],[-.44,-.92,.05],[-.63,-.92,.05],[-.63,1.6,.5],[.63,1.6,.5],[.63,-.92,.05],[.44,-.92,.05],[.44,-1.27,.12],[1.12,-1.27,.2],[1.12,1.9,.5],[.6,2.5,.3],[-.6,2.5,.3],[-1.12,1.9,.5]],.86,0,0,0,{axis:[0,PI/2,0],bevel:.12,segs:3,steps:6});y.cyl(BLUE,.5,.5,0,2.6,0,{bevel:.1});
  const sc=y.part('yokeScrew',0,.8,0);sc.group.userData.eye=[0,3.6,0];sc.add(once('ys',()=>H.spin([[.0,3.4],[.2,3.4],...thread(.215,3.3,.62,26,.03).map(q=>q),[.18,.6],[0,.6]],{seg:20,crease:20})),STL);sc.cyl(STL,.15,3.9,0,3.62,0,{axis:'x'});for(const x of [-1.95,1.95])sc.ball(STL,.22,x,3.62,0,{seg:16});sc.cyl(STL,.3,.5,0,3.62,0);refs.screw=sc.group;
  const cn=sc.at(0,0,0);cn.group.userData.keep=true;cn.lathe(['steel',{rough:.12,streak:[0,0,0,0]}],[[.2,.8],[.44,.74,.05],[.46,.5,.03],[.44,.44],[0,0]],0,0,0,{seg:44,steps:2});refs.cone=cn.group;
  const pu=part('swagePunch',...REST.punch.slice(0,3),REST.punch.slice(3));pu.group.userData.eye=[0,1.6,0];pu.lathe(['steel',{rough:.14,streak:[0,0,0,0]}],[[0,3.6],[.3,3.6,.08],[.3,1.55,.04],[.42,1.5,.06],[.42,1.32,.06],[.3165,1.28,.02],[.3165,.46,.02],[.272,.34,.03],[.272,.08,.06],[.2,0,.04],[0,0]],0,0,0,{seg:40});

  /* vise, bolted to the front edge */
  const v=part('vise',BAR.x-3,TOP,8.6),vb=['paint',{color:'#2d5f86',rough:.42,dirt:[.3,.3,0,0]}];v.group.userData.eye=[0,3,3];v.lathe(vb,[[0,.9],[2.5,.9,.2],[2.9,.6,.2],[2.9,0,.05],[0,0]],0,0,0,{seg:40});for(const a of [0,2.1,4.2])v.add(form.bolt(.3),STL,Math.sin(a)*2.3,.86,Math.cos(a)*2.3);v.box(vb,3.3,3.1,4.6,0,2.3,.4,{r:.6});v.box(vb,4.5,1.9,1.6,0,4.7,4.72,{r:.34});v.box(vb,2,1.5,9,0,2.5,4.6,{r:.35});v.box(vb,4.5,3.4,1.5,0,4,7.28,{r:.36});v.box(vb,2.6,2.4,1.5,0,2.6,7.4,{r:.4});
  for(const z of [5.4,6.6])v.box(['steel',{streak:[0,.2,0,30],rough:.42}],4.4,1.1,.26,0,5.05,z+(z>6?-.02:.02),{r:.04});v.cyl(STL,.42,1.4,0,2.5,9.4,{axis:'z'});v.cyl(STL,.66,.8,0,2.5,9.9,{axis:'z',bevel:.1});v.cyl(STL,.19,7,0,2.5,9.95,{rot:[0,0,.5]});for(const s of [-1,1])v.ball(STL,.32,-Math.sin(.5)*3.5*s,2.5+Math.cos(.5)*3.5*s,9.95,{seg:16});v.box(vb,2.8,.9,2.6,0,3.9,-1.7,{r:.3});

  /* lever bender, its fixed handle in a post on the bench */
  const BX=-27,BY=TOP+9.4,BZ=8.8,BR_=2.25,bn=part('bender',BX,BY,BZ);bn.group.userData.eye=[0,0,0];
  const wheel=[[0,.52],[BR_+.06,.52,.06],[BR_+.06,.4,.02],[BR_-.1,.27],[BR_-.24,.12],[BR_-.29,0],[BR_-.24,-.12],[BR_-.1,-.27],[BR_+.06,-.4,.02],[BR_+.06,-.52,.06],[0,-.52]];bn.lathe(['aluminum',{color:'#c9ced2',rough:.36}],wheel,0,0,0,{axis:'z',seg:72});bn.cyl(STL,.5,1.3,0,0,0,{axis:'z',bevel:.08});
  bn.add(new T.CylinderGeometry(BR_-.35,BR_-.35,.01,8,1),'aluminum',0,0,0,'z');const deg=bn.at(0,0,.53);for(let i=0;i<=12;i++){const a=-PI/2+i*15*RAD;deg.box(['plastic',{color:'#101316'}],.05,i%3?.28:.46,.02,Math.cos(a)*(BR_-.24),Math.sin(a)*(BR_-.24),0,{r:0,rot:[0,0,a-PI/2]})}
  for(const [i,t] of [[0,'0'],[3,'45'],[6,'90'],[9,'135'],[12,'180']]){const a=-PI/2+i*15*RAD;deg.print(once('deg'+t,()=>Rig.print(160,96,(g,w,h)=>{g.fillStyle='#101316';font(g,78,900);g.textAlign='center';g.fillText(t,w/2,76);g.textAlign='left'},{transparent:true,depthWrite:false,roughness:.4})),.62,.37,Math.cos(a)*(BR_-.78),Math.sin(a)*(BR_-.78),.012)}
  // Fixed handle, the hook that holds the tube, and the post
  bn.tube(RED,[[-1.2,.6,0],[-3.2,2.4,0],[-9.4,5.4,0]],.42,{bend:2.4,seg:16});bn.box('aluminum',2.6,1.5,.9,-1.2,.7,0,{r:.3});bn.box('aluminum',.9,1.1,1.1,-1.55,-BR_-.15,0,{r:.18});bn.box('aluminum',.5,1.7,.3,-1.55,-BR_+.55,.62,{r:.1});
  const ps=part('benderPost');ps.group.userData.eye=[BX,TOP+4,BZ-1.4];ps.box(['powder',{color:'#39444d'}],5.4,.4,5,BX,TOP+.2,BZ-1.2,{r:.1});ps.cyl(['powder',{color:'#39444d'}],.6,9.3,BX,TOP+4.7,BZ-1.25);ps.cyl(['powder',{color:'#39444d'}],.82,1.2,BX,BY,BZ-1.25,{axis:'z'});for(const x of [-2,2])for(const z of [-1.9,1.9])ps.add(form.bolt(.2),STL,BX+x,TOP+.38,BZ-1.2+z);
  // The lever: turns about the wheel's center and rolls the tube around it
  const lv=part('benderLever',BX,BY,BZ);lv.group.userData.eye=[4,-2.2,0];lv.box('aluminum',.8,3.4,.24,0,-1.4,.72,{r:.14});lv.box('aluminum',.8,3.4,.24,0,-1.4,-.72,{r:.14});lv.box('aluminum',2.6,.8,1.24,.9,-BR_-R-.42,0,{r:.18});lv.tube(RED,[[1.6,-BR_-R-.5,0],[3.4,-BR_-R-.9,0],[10.4,-BR_-R-1.2,0]],.42,{bend:2,seg:16});refs.lever=lv.group;
  refs.levered=bendTube(11,{lead:3.4});const lt=part('leverTube',BX-3.4,BY-BR_,BZ);lt.group.add(refs.levered);refs.leverTube=lt.group;
  /* the piece you bend by hand */
  const hb=part('handBend',-8,TOP+8,11);refs.hand=bendTube(15,{lead:5});hb.group.add(refs.hand);refs.fan=new T.Mesh(new T.RingGeometry(.03,1,48,1,-PI/2,PI/2),new T.MeshBasicMaterial({color:'#49d7ff',transparent:true,opacity:.2,side:T.DoubleSide,depthWrite:false}));refs.fan.userData={keep:true,loose:true,ghost:true};refs.fan.raycast=()=>{};refs.fan.renderOrder=5;hb.group.add(refs.fan);const hub=hb.at();hub.group.userData.keep=true;hub.ball(['plastic',{color:'#49d7ff',glow:'#49d7ff',emissiveIntensity:.8}],.11,0,0,0,{seg:16});refs.hub=hub.group;refs.handBend=hb.group;

  /* test stand: a brass block on a post, three fittings facing you, a gauge and a hose port */
  const ts=part('testStand'),J=JOINT;ts.group.userData.eye=[27.2,TOP+7,J.z];ts.box(['powder',{color:'#39444d'}],14,.5,6,27.2,TOP+.25,J.z-.8,{r:.12});for(const x of [-4.6,4.6])ts.box(['powder',{color:'#39444d'}],1,5.6,1,27.2+x,TOP+3,J.z-.8,{r:.12});ts.box(BRS,12,1.7,1.7,27.2,TOP+6.4,J.z-.85,{r:.16});for(const x of [-4.6,4.6])ts.add(form.bolt(.2),STL,27.2+x,TOP+6.4,J.z+.0,'z');
  ts.cyl(BRS,.28,1.4,27.2,TOP+7.8,J.z-.85);ts.add(H.hexGeo(.46,.5),BRS,27.2,TOP+7.7,J.z-.85);const gq=ts.part('testGauge',27.2,TOP+10.1,J.z-.4);refs.gauge=H.gauge(gq,1.9,{max:400,step:100,tint:'#30383e',name:'TEST',num:48,deep:.9});
  const pt=ts.at(33.2,TOP+6.4,J.z-.85,[0,0,-PI/2]);H.flare(pt,.22,.95);refs.port=V(33.2+1.05,TOP+6.4,J.z-.85);const bv=ts.part('bleed',21.2,TOP+6.4,J.z-.85,[0,0,PI/2]);bv.cyl(BRS,.26,.9,0,.4,0);bv.cyl(BLK,.5,.4,0,1,0,{bevel:.08});
  const FIT=(from,arc)=>{const A=hexAngles(from,arc,5),r=hexR(1),y0=FH;return turned([[[f=>r(f),0],[f=>r(f),.42],[f=>r(f)*.94,.47]],[[f=>r(f)*.94,.47],[.4,.48]],[[.4,.48],...thread(.4375,.5,y0-.2,8),[.4155,y0-.17],[.41,y0-.14]],[[.41,y0-.14],[.27,y0]],[[.27,y0],[.215,y0],[.205,y0-.01]],[[.205,y0-.01],[.205,-.1]]],A)},FITSEC=[[.5,0],[.5,.42],[.47,.47],[.4,.48],[.4155,.5],[.4155,FH-.17],[.41,FH-.14],[.27,FH],[.215,FH],[.205,FH-.01],[.205,0]];
  refs.joint={};for(const n of ['a','b','c']){const [x,yy]=J[n],j=part('joint'+n.toUpperCase(),x,yy,J.z,[PI/2,0,0]);j.group.userData.eye=[0,1.5,0];const w=j.at();w.group.userData.keep=true;w.add(once('fit',()=>FIT(0,PI*2)),BR);
   const q=j.at();q.group.userData.keep=true;q.group.visible=false;q.add(once('fitcut',()=>FIT(PI*1.5,PI*1.5)),BR);for(const a of [PI*1.5,PI])q.add(form.section(FITSEC,a),CUTFACE);
   // Each joint has its own tube and nut. The middle one waits for yours.
   const nt=j.part('nut'+n.toUpperCase(),0,FH-.701,0),whole=nt.at();whole.group.userData.keep=true;whole.add(once('nut',()=>NUT(0,PI*2)),BR);const nc=nt.at();nc.group.userData.keep=true;nc.group.visible=false;nc.add(once('nutcut',()=>NUT(PI*1.5,PI*1.5)),BR);for(const a of [PI*1.5,PI])nc.add(form.section(NUTSEC,a),CUTFACE);
   const tb=j.part('tube'+n.toUpperCase(),0,FH-.094,0,[PI,0,0]),long=n==='b'?10:6.2,bad=n==='c',state={flare:1,len:.101,burr:bad?.9:0,lean:bad?.35:0},cu=G.copper({long,state,cracks:bad?[[1.95,.2,.9]]:[]}),cc=G.copper({long,state,from:0,arc:PI*1.5,seg:46});cc.visible=false;tb.group.add(cu,cc);tb.lathe(BRS,[[0,.4],[.42,.4,.06],[.42,-.5,.06],[.33,-.5]],0,-long,0,{seg:24,rot:[PI,0,0]});
   const f=foam(n==='c'?46:22,n.charCodeAt(0));f.position.set(0,FH+.27,0);j.group.add(f);refs.joint[n]={group:j.group,whole:[w.group,whole.group,cu],cut:[q.group,nc.group,cc],nut:nt.group,tube:tb.group,foam:f}}

  /* wrenches */
  const jaw=(af,t)=>{const h=af/2+.012;return form.plate([[-h,1.05,.1],[-h,-.42,.16],[h,-.42,.16],[h,1.05,.1],[h+.42,.86,.22],[h+.66,.2,.5],[h+.4,-.72,.4],[.5,-1.35,.5],[.44,-2.5,.05],[-.44,-2.5,.05],[-.5,-1.35,.5],[-h-.4,-.72,.4],[-h-.66,.2,.5],[-h-.42,.86,.22]],t,{bevel:.07,segs:3,steps:6})};
  const tq=part('torqueWrench',...REST.torque.slice(0,3),REST.torque.slice(3)),chr=['chrome',{rough:.13}];tq.group.userData.eye=[0,-7,0];const heads=[tq.add(once('jaw29',()=>jaw(1.142,.42)),chr)];tq.cyl(chr,.4,2,0,-3.2,0,{seg:28});
  const sm=H.lcd(420,250,(g,w,h,s)=>{H.digits(g,(s.v||0).toFixed(0),w-120,58,140);g.fillStyle='#11180f';font(g,40,800);g.fillText('ft-lb',w-108,196)},{glow:.7});refs.torque=sm;tq.box(BLK,1.9,3.3,1.15,0,-5.2,0,{r:.34});tq.box(['plastic',{color:'#07090a'}],1.5,1.2,.06,0,-4.8,.57,{r:.05});tq.print(sm.m,1.34,.8,0,-4.8,.61);for(const [x,q] of [[-.42,'#d7392f'],[.42,'#2b7dd6']])tq.box(['plastic',{color:q}],.5,.36,.12,x,-6.05,.58,{r:.06});
  tq.cyl(chr,.38,4.4,0,-8.6,0,{seg:28});tq.add(H.fluted(.55,5,16,.07),BLK,0,-12.6,0);tq.cyl(RED,.5,.5,0,-15.2,0,{bevel:.12});
  const bk=part('backupWrench',...REST.backup.slice(0,3),REST.backup.slice(3));bk.group.userData.eye=[0,-4,0];heads.push(bk.add(once('jaw25',()=>jaw(1,.3)),chr));bk.plate(chr,[[-.42,-2.4,0],[.42,-2.4,0],[.34,-7.4,0],[-.34,-7.4,0]],.24,0,0,0,{bevel:.06});bk.plate(chr,Array.from({length:16},(_,i)=>[Math.cos(i*PI/8)*.92,-8.1+Math.sin(i*PI/8)*.92]),.34,0,0,0,{bevel:.08,holes:[[0,-8.1,.5]]});

  const clear=Rig.skin('glass',{color:'#a8d8f5',clear:.16});for(const h of heads)h.userData.keep=true;refs.heads=on=>{for(const h of heads){h.userData.mine||(h.userData.mine=h.material);h.material=on?clear:h.userData.mine;h.castShadow=!on;h.renderOrder=on?8:0}};
  /* digital caliper: jaws open along x, measuring what stands between them */
  const cs=H.lcd(420,170,(g,w,h,s)=>{H.digits(g,(s.v||0).toFixed(3),w-78,34,100);g.fillStyle='#11180f';font(g,36,800);g.fillText('in',w-62,132)},{glow:.7});refs.caliper=cs;const cl=part('caliper',...REST.caliper.slice(0,3),REST.caliper.slice(3)),sst=['stainless',{rough:.3}];cl.group.userData.eye=[2,1.6,0];
  cl.box(sst,8.4,.62,.14,3.6,1.9,0,{r:.03});cl.plate(sst,[[-1.1,2.3,.1],[0,2.3,.05],[0,0,.02],[-.16,-.1,.05],[-.6,1.2,.3],[-1.1,1.55,.1]],.16,0,0,0,{bevel:.02});const sl=cl.at(0,0,0);sl.group.userData.keep=true;sl.plate(sst,[[1.1,2.3,.1],[0,2.3,.05],[0,0,.02],[.16,-.1,.05],[.6,1.2,.3],[1.1,1.55,.1]],.16,0,0,0,{bevel:.02});sl.box(BLK,2.7,1.25,.5,1.75,1.9,.12,{r:.12});sl.print(cs.m,1.9,.77,1.62,1.95,.385);sl.cyl(STL,.16,.4,2.9,1.2,0,{axis:'z'});refs.slide=sl.group;
  /* soap */
  const so=part('soap',...REST.soap.slice(0,3),REST.soap.slice(3));so.lathe(['glass',{color:'#3f97e6',clear:.5,rough:.12}],[[0,5.2],[.55,5.2,.1],[.6,4.7,.1],[1.42,4.1,.5],[1.5,3.6,.2],[1.5,.14,.14],[0,0]],0,0,0,{seg:40});so.add(new T.CylinderGeometry(1.515,1.515,2,40,1,true,-1.05,2.1),P.soap(),0,2.1,0).castShadow=false;so.add(H.fluted(.72,.8,16,.07),BLK,0,5.5,0);so.cyl(STL,.05,3.4,0,3.4,0);so.cyl(['cloth',{color:'#e9edf0'}],.24,.7,0,1.6,0);so.group.userData.eye=[0,3,0];
  /* three finished flares to judge */
  const rk=part('flareRack',12.4,TOP,-4.4);rk.group.userData.eye=[0,3,0];rk.box(['wood',{color:'#8d6238'}],8.4,1,2.2,0,.5,0,{r:.14});
  for(const [n,x,st,cr] of [['flareCrack',-2.7,{flare:1,len:.106},[[.35,.16,.95],[2.3,.13,.7]]],['flareGood',0,{flare:1,len:.101},[]],['flareLean',2.7,{flare:1,len:.088,lean:1.15,burr:.5},[]]]){const q=rk.part(n,x,4.2,0);q.group.userData.eye=[0,-.2,0];q.group.add(G.copper({long:3.6,state:st,cracks:cr}))}
  /* what the flare will be, shown before it is made */
  refs.ghost=G.copper({long:.5,skin:['glass',{color:'#7fe9ff',clear:.34}],state:{flare:1}});refs.ghost.traverse(x=>{const g=x.geometry,p=g?.attributes.position,ix=g?.index;if(!ix)return;const keep=[];for(let i=0;i<ix.count;i+=3){const t=[0,1,2].map(j=>ix.getX(i+j));if(t.every(v=>p.getY(v)>-.09))keep.push(...t)}g.setIndex(keep)});refs.ghost.userData.loose=true;   // only the top of it, or it would fight with the copper below the bar
  refs.ghost.castShadow=false;refs.ghost.raycast=()=>{};refs.ghost.renderOrder=6;refs.ghost.visible=false;refs.ghost.position.set(BAR.x+2.9,BAR.y,BAR.z);k.group.add(refs.ghost);
  refs.band=new T.Mesh(turned([[[.38,.002],[.388,.002]],[[.388,.002],[.388,.075]],[[.388,.075],[.38,.075]],[[.38,.075],[.38,.002]]],round(72)),Rig.skin('glass',{color:'#4dff9b',clear:.34,glow:'#1fbf68',emissiveIntensity:.9}));refs.band.userData={keep:true,loose:true,ghost:true};refs.band.raycast=()=>{};refs.band.castShadow=false;refs.band.renderOrder=7;refs.band.visible=false;refs.band.position.copy(refs.ghost.position);k.group.add(refs.band);
  /* a hammer for the swaging punch, and the tube that will fit the swage */
  const hm=part('hammer',...REST.hammer.slice(0,3),REST.hammer.slice(3));hm.group.userData.eye=[0,0,0];hm.lathe(STL,[[0,1.5],[.42,1.42,.2],[.56,1.1,.2],[.5,.7,.1],[.42,.6,.05],[.42,-.7,.05],[.54,-.85,.1],[.54,-1.4,.12],[0,-1.4]],0,0,0,{seg:32});hm.tube(['wood',{color:'#b98a52'}],[[.1,0,0],[4,0,0],[11,0,0]],d=>.3+.12*step(5,10,d),{seg:16});
  const mt2=part('mate',HX,BAR.y+9,BAR.z,[PI,0,0]);mt2.group.add(G.copper({long:5,state:{neck:.25}}));
  /* chips that fall while you ream */
  const ch=new T.InstancedMesh(form.box(.07,.012,.03,.004,1),Rig.skin('copper'),26);ch.userData.keep=true;ch.userData.loose=true;ch.visible=false;ch.frustumCulled=false;k.group.add(ch);refs.chips=ch;return refs});

 /* ---------- working it ---------- */
 const U=m.userData.refs,{named,pose,tween}=H.mover(m.children[0],REST,{punch:'swagePunch',torque:'torqueWrench',backup:'backupWrench',nut:'flareNut'});
 const now={cut:0,end:{},bend:null,lever:0,screw:0,punch:0,torque:0,psi:0,leak:{a:0,b:0,c:0},soap:0,caliper:.625};
 /** Where the yoke's cone tip is, above the finished top of an unformed tube end. */
 const TIP=t=>t<.4?mix(1.05,-(R-WALL),t/.4):mix(-(R-WALL),-(R-WALL)-.088,(t-.4)/.6);
 const set=(v={})=>{Object.assign(now,v,{leak:{...now.leak,...v.leak}});
  if('cut'in v){const c=v.cut,s={neck:Math.min(1,c),burr:clamp(c*1.4-.4,0,1),flare:0,swage:0,lean:0,crush:0};U.supply.userData.set(s);U.work.userData.set(s);U.wheel.position.y=mix(.32,-WALL,Math.min(1,c*1.0+(c>0?.0:0)));U.knob.position.y=mix(.32,-WALL,c);U.knob.rotation.y=-c*PI*3}
  if(v.end)U.work.userData.set(v.end);
  if('screw'in v){U.screw.position.y=TIP(v.screw)+(v.top??0);U.screw.rotation.y=-v.screw*PI*5;U.work.userData.set({flare:clamp((v.screw-.4)/.6,0,1)})}
  if(v.bend){U.hand.userData.set(v.bend);const r=v.bend.r;U.fan.position.set(5,r,0);U.fan.scale.setScalar(Math.max(.05,r-R));U.hub.position.set(5,r,0)}
  if('lever'in v){U.lever.rotation.z=v.lever*RAD;U.levered.userData.set({r:2.25,turn:Math.max(.01,v.lever),held:true})}
  if('torque'in v){U.torque.set({v:Math.round(v.torque)});const j=U.joint.b,q=clamp(v.torque/50,0,1),over=clamp((v.torque-60)/30,0,1);j.nut.position.y=FH-.701+(1-q)*.03-over*.006;for(const x of [j.whole[2],j.cut[2]])x.userData.set({crush:over})}
  if('caliper'in v){U.slide.position.x=v.caliper;U.caliper.set({v:v.caliper})}
  if('psi'in v)U.gauge.userData.to(v.psi);for(const n of ['a','b','c'])U.joint[n].foam.userData.set(now.leak[n]*clamp(now.psi/40,0,1),now.soap);return now};
 /** Cut a joint open, or close it. */
 const slice=(n,on)=>{const j=U.joint[n];for(const x of j.whole)x.visible=!on;for(const x of j.cut)x.visible=on;if(n==='b')U.heads(on)};
 const seen=(list,on)=>{for(const n of [].concat(list))named[n].visible=on};
 /** Chips: t from 0 to 1 falls from the end of the work, which points down. */
 const rnd=Rig.rng(11),CH=Array.from({length:26},()=>[rnd(),(rnd()-.5)*.5,(rnd()-.5)*.5,rnd()*6]),dm=new T.Object3D();
 const chips=(t,x,y,z)=>{U.chips.visible=t>0&&t<1;CH.forEach(([a,px,pz,s],i)=>{const q=clamp((t-a*.6)/.4,0,1),h=q*q*(y-TOP-.02);dm.position.set(x+px*(.5+q),y-h,z+pz*(.5+q));dm.rotation.set(s+q*9*(q<1?1:0),s*2,s);dm.scale.setScalar(q>0?1:1e-4);dm.updateMatrix();U.chips.setMatrixAt(i,dm.matrix)});U.chips.instanceMatrix.needsUpdate=true};
 const ft=(x,y,z)=>[x/12,y/12,z/12];
 Object.assign(m.userData,{refs:U,named,pose,tween,set,now,slice,show:seen,chips,ft,REST,BAR,HX,RUN,JOINT,FH,TOP,SEAT,TIP,width:G.copper.width,port:U.port.clone().multiplyScalar(1/12),
  tick(dt){for(const n of ['a','b','c'])U.joint[n].foam.userData.tick(dt)},attach(rig){rig.tick(dt=>{m.userData.tick(dt)})}});
 set({cut:0,lever:0,bend:{r:5,turn:0},caliper:0,psi:0,torque:0,screw:0});seen(['handBend','mate'],false);for(const n in REST)pose(n);return m};

Object.assign(Rig.PARTS=Rig.PARTS||{},{
 n2Body:['Nitrogen cylinder','Dry, and it will not burn. A full one holds 2,000 psi or more, so always use a regulator. In a closed room it can push out the air you breathe.'],n2Valve:['Nitrogen cylinder valve','Open it slowly, standing to one side.'],n2Reg:['Nitrogen regulator','Brings more than 2,000 psi down to the pressure you set.'],n2Screw:['Regulator screw','Turn it in for more pressure. Back it out before you open the cylinder.'],n2Stand:['Cylinder base','Keeps the cylinder from tipping.'],
 oxBody:['Oxygen cylinder','For the torch only. Never for pressure testing.'],oxValve:['Oxygen cylinder valve','Never let oil or grease touch it.'],oxReg:['Oxygen regulator','For the torch only. Never for pressure testing.'],oxScrew:['Oxygen regulator screw','Sets the pressure going to the torch.'],oxStand:['Cylinder base','Keeps the cylinder from tipping.'],
 benchTop:['Workbench','A clean bench keeps grit out of the tube.'],flareCard:['Flare nut chart','Flare width and torque for each tube size, from the unit’s own manual.'],
 coil:['Soft copper coil','Refrigeration tube, sold clean, dry and capped. Soft enough to bend and flare.'],tubeStand:['Tube rest','Holds the tube straight while you cut.'],
 flareRack:['Three finished flares','One of them will hold. Two will leak.'],flareCrack:['Left flare','Split at the edge. The copper was stretched too far or worked too hard.'],flareGood:['Middle flare','Smooth, even all the way around, no splits.'],flareLean:['Right flare','Wider on one side. The tube was not cut square, or it sat crooked in the bar.'],hammer:['Hammer','Drives the swaging punch.'],mate:['Second tube','Slips into the swage, ready to braze.'],
 work:['Copper tube','5/8 inch refrigeration tube. The name is the outside diameter.'],endCap:['End cap','Keeps air, water and dirt out. Put one on every open end.'],
 cutter:['Tubing cutter','A sharp wheel rolls around the tube and cuts it square, without filings.'],reamer:['Reamer','Scrapes off the burr the cutter leaves inside.'],
 flareNut:['Flare nut','Pulls the flare tight against the fitting. It has to go on before you make the flare.'],flareBar:['Flaring bar','Clamps the tube. The edge of each hole is cut to 45 degrees.'],
 yoke:['Flaring yoke','Hooks under the bar and drives the cone straight down.'],yokeScrew:['Yoke screw and cone','Turn the handle and the cone spreads the copper.'],swagePunch:['Swaging punch','Stretches the end of a tube so another one fits inside it.'],
 vise:['Bench vise','Holds the bar so both hands are free.'],bender:['Lever bender','Its grooved wheel holds the tube round while it bends.'],benderLever:['Bender lever','Pull it around. The marks on the wheel show the angle.'],benderPost:['Bender post','Holds the bender on the bench.'],leverTube:['Tube in the bender','Bent around a wheel, so it stays round.'],handBend:['Tube bent by hand','No tool to hold it round. Keep the radius wide.'],
 testStand:['Test block','Three flare fittings with one gauge.'],testGauge:['Test gauge','If the reading falls and the temperature has not, there is a leak.'],bleed:['Bleed valve','Lets the pressure out before you take anything apart.'],
 jointA:['Left joint','A finished flare joint.'],jointB:['Middle joint','Your flare goes here.'],jointC:['Right joint','A finished flare joint.'],nutA:['Left joint','A finished flare joint.'],nutB:['Middle joint','Your flare nut.'],nutC:['Right joint','A finished flare joint.'],tubeA:['Left joint','A finished flare joint.'],tubeB:['Middle joint','Your tube.'],tubeC:['Right joint','A finished flare joint.'],
 torqueWrench:['Torque wrench','Tells you how hard you are pulling.'],backupWrench:['Backup wrench','Holds the fitting still so the tube does not twist.'],caliper:['Caliper','Measures the outside of the tube or the width of a flare.'],soap:['Leak bubbles','A soapy liquid. Gas coming out blows bubbles in it.']
});
})();
