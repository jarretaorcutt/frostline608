/* Rig gear: a whole split system. Outdoor unit, line set through a cut-away house wall, indoor unit, and the refrigerant and air that move through them.
   const s=Rig.Gear.split({meter:'txv'});  rig.add(s.group);  s.attach(rig);
   s.set({outdoor:105,charge:.8});         change a condition. The live model in rig/cycle.js works out the rest, and s.now holds every reading.
   s.open(true)                            panels off, so you can see in.   s.xray(true)  pipes and coils turn to glass and the refrigerant shows.
   s.breeze(true)                          show the air. 'house' or 'yard' shows one side only.   s.on('change',f)  called whenever readings move. */
(function(){
'use strict';
const T=THREE,Rig=window.Rig,{form,V}=Rig,G=Rig.Gear,OX=-55,IX=36;
G.lineset=(o={})=>Rig.gear((k,part)=>{
 // Drawn in whole-scene inches, so the ends meet both units.
 const refs={runs:{}},sx=OX+17.25,yb=26.4,lx=IX-10.5-2.2,runs=refs.runs;
 runs.suction=[[lx+.4,yb,5.4],[4,yb,5.4],[4,8,5.4],[4,8,7.5],[sx-.2,8,7.5]];runs.liquid=[[sx-.1,5.7,10.2],[8,5.7,10.2],[8,18.4,10.2],[8,18.4,8.2],[lx+.4,18.4,8.2]];
 const su=part('lineSuction');su.group.userData.eye=[sx+1.4,8,7.5];su.tube('copper',runs.suction,.4375,{bend:2.2});su.tube(['foam',{color:'#17191b'}],[[lx-1.4,yb,5.4],...runs.suction.slice(1,4),[sx+3.2,8,7.5]],.86,{bend:2.2,seg:20});
 const li=part('lineLiquid');li.group.userData.eye=[8,13,10.2];li.tube('copper',runs.liquid,.1875,{bend:1.5});
 // Filter drier on the liquid line, by the coil
 const dr=part('drier',13.6,18.4,8.2);dr.lathe('enamel',[[0,2.9],[.34,2.9,.05],[.36,2.3,.1],[1.2,1.8,.5],[1.24,-1.8,.5],[.36,-2.3,.1],[.34,-2.9,.05],[0,-2.9]],0,0,0,{seg:36,axis:'x'});const lab=new T.CylinderGeometry(1.255,1.255,2.6,36,1,true,-1.3,2.6);lab.rotateZ(Math.PI/2);lab.rotateX(0);dr.add(new T.CylinderGeometry(1.255,1.255,2.7,40,1,true),['plastic',{color:'#1d4f91',rough:.5}],0,0,0,'x');dr.print(Rig.prints.drier(),2.5,.92,0,.1,1.262);
 for(const s of [-1,1])dr.cyl('brass',.4,.6,s*2.7,0,0,{axis:'x',seg:6,bevel:.05});
 // House wall, cut open the way a builder's drawing shows it. A concrete footing wall carries the framing, and each layer stops short of the one behind it:
 // lap siding, house wrap, sheathing board, 2x4 studs with batts, drywall. The lines go through the concrete in sleeves, sealed with putty.
 const w=part('wall',-9,0,0),d=34,holes=[[7.5,8,1.3],[10.2,5.7,.7]],pine=['wood',{color:'#d3ab74'}],cut=(m,t,x,y0,y1,o={})=>w.add(form.plate(form.rect(d,y1-y0,0,0,(y1-y0)/2),t,{bevel:.02,...o}),m,x,y0,0,[0,Math.PI/2,0]);
 cut('concrete',5.7,.45,0,11,{bevel:.12,holes:holes.map(([z,y,r])=>[-z,y,r])});w.box('galv',1.5,.12,d,-2.8,11.06,0,{r:.03,s:1});
 cut('osb',.5,-2.43,11.2,55.4);cut(['paper',{color:'#dfe4e6'}],.03,-2.7,11.2,52.6);cut('drywall',.5,1.65,11.2,57.4);
 const board=form.plate([[0,0,.05],[.4,0],[.84,8.1],[.52,8.1,.04]],d,{bevel:.02,segs:1});for(let i=0;i<5;i++)w.add(board,['paint',{color:'#5a6d77',rough:.62,coat:[.08,.5]}],-3.3,11.3+i*7,0);
 for(let i=1;i<5;i++)w.box(['paint',{color:'#26323a',rough:.9}],.05,.2,d-.02,-2.86,11.2+i*7,0,{r:0,s:1});
 w.box(['wood',{color:'#93926a'}],3.5,1.5,d,-.4,12,0,{r:.05,s:1});for(const z of [-9,7])w.box(pine,3.5,45.2,1.5,-.4,35.4,z,{r:.05,s:1});for(const [a,b] of [[-17,-9.8],[-8.2,6.2],[7.8,17]])w.box('insulation',3.2,43.4,b-a-.1,-.45,34.6,(a+b)/2,{r:.35});
 for(const [z,y,r] of holes){w.add(form.sleeve(r+.02,6.5,.14),['plastic',{color:'#dfe4e4'}],.45,y,z,'x');const line=r>1?.86:.19;for(const x of [-2.55,3.45])w.add(form.sleeve(r-.1,.5,r-.1-line,{bevel:.08}),['rubber',{color:'#6d7376',rough:.95}],x,y,z,'x')}
 // Thermostat cable, strapped along the big line on its way out to the unit
 const ty=.98,tw=k.wire(['plastic',{color:'#7a4a2e'}],[[lx-1.2,yb+ty,5.4],[6.2,yb+ty,5.4],[4.9,yb+ty-.2,5.2],[4.1,yb-1,4.42],[4,17,4.42],[4,9.8,4.6],[3.3,8+ty,6.6],[0,8+ty,7.5],[-14,8+ty,7.5],[sx+4,8+ty,7.5],[sx+1.6,9.6,9.1],[sx-.6,11.95,9.3],[sx-2.9,12,9.3]],.11,{steps:120,seg:6});tw.userData.keep=true;tw.raycast=()=>{};
 return refs});

G.split=(o={})=>{
 const group=new T.Group(),out=G.outdoor(o),ind=G.indoor(o),line=o.line===false?null:G.lineset(o);out.position.x=OX/12;ind.position.x=IX/12;group.add(out,ind);if(line)group.add(line);
 const ears=[],state={...Rig.cycle.BASE,meter:o.meter||'txv',outdoor:95,indoor:75,wet:63,...(o.state||{})},S={group,out,ind,line,state,now:Rig.cycle.run(state),shown:null,flows:{},xrayed:false,opened:false};let rig=null,blow=null,speed=1;
 /* ---------- refrigerant paths, in each unit's own inches ---------- */
 const inch=g=>g.children[0],pipe=(host,key,pts,r,opt={})=>{const geo=form.tube(pts,r*.86,{bend:opt.bend??1,seg:opt.seg||10,caps:false,...(opt.soft?{soft:true,steps:28}:{})}),f=Rig.flow(geo,{r,coil:opt.coil,length:geo.userData.length});f.visible=false;inch(host).add(f);(S.flows[key]||(S.flows[key]=[])).push(f);return f};
 {const y0=5.2,cyp=6.1,czp=-1.6,cxp=-1.2,ch=24.8,cz=12.4,vy=10.2,hx=13;
  pipe(out,'discharge',[[cxp+1.4,cyp+15.6,czp+.9],[cxp+1.4,cyp+18.6,czp+.9],[cxp+1.4,cyp+18.6,6.2],[3.95,cyp+18.6,6.2],[3.95,cyp+18.6,cz],[3.95,y0+ch-1,cz],[3,y0+ch-1,cz]],.25,{bend:1.1});
  const st=out.userData.refs.coil,rows=12,pts=[];let run=0,prev=null;for(let i=0;i<rows;i++){const y=y0+.2+ch*(1-(i+.5)/rows),L=i%2?[...st].reverse():st;for(const q of L){const p=V(q.p.x,y,q.p.z);if(prev)run+=p.distanceTo(prev);const t=q.t.clone().multiplyScalar(i%2?-1:1);pts.push({p,t,d:run});prev=p}}S.condPath=pts.map(q=>q.p);
  const g=form.tube(pts,.34,{seg:7,caps:false}),f=Rig.flow(g,{r:.5,coil:true,length:run});f.visible=false;inch(out).add(f);S.flows.condenser=[f];
  pipe(out,'liquidOut',[[3,y0+1.4,cz],[5,y0+1.4,cz],[5,y0+1.4,10.2],[hx-3,y0+1.4,10.2],[hx-3,vy-2.9,10.2],[15,vy-2.9,10.2],[15,vy-4.5,10.2],[17.35,vy-4.5,10.2]],.1875,{bend:.7});
  pipe(out,'suctionBack',[[17.25,vy-2.2,7.5],[15.05,vy-2.2,7.5],[15.05,vy,7.5],[7.6,vy,7.5],[7.6,vy+2.6,7.5],[7.6,vy+2.6,czp],[7.6,cyp+5.2,czp],[cxp+3.2,cyp+5.2,czp]],.4375,{bend:1.1})}
 if(line){pipe(line,'liquidLine',line.userData.refs.runs.liquid,.1875,{bend:1.5});pipe(line,'suctionLine',line.userData.refs.runs.suction,.4375,{bend:2.2})}
 {const r=ind.userData.refs.runs;pipe(ind,'liquidIn',r.liquidIn.filter((_,i)=>i!==4),.1875,{bend:.55});for(const p of r.feeders)pipe(ind,'feeders',p,.12,{soft:true,seg:7});for(const p of r.evap)pipe(ind,'evaporator',p,.3,{bend:.6,coil:true,seg:7});pipe(ind,'suctionOut',r.suctionOut,.4375,{bend:1.1})}
 /** How far along each coil the change of state ends. More superheat means the liquid ran out sooner. More subcooling means the coil holds more liquid. */
 S.ends=n=>({evaporator:n.superheat>1?1-Math.min(.78,.012*n.superheat):1,condenser:n.trueSubcool>1?1-Math.min(.6,.012*n.trueSubcool):1});
 /** A place inside a coil, 0 at its inlet and 1 at its outlet: {at:[x,y,z] in feet, t in °F, q vapor share}. side picks the slab of the A-coil. */
 S.along=(coil,s,side=0)=>{const n=S.shown||S.now,e=S.ends(n)[coil],ev=coil==='evaporator',host=ev?ind:out,L=S._paths||(S._paths={}),key=coil+side,p=L[key]||(L[key]=(()=>{const pts=(ev?ind.userData.refs.runs.evap[side].map(q=>V(...(q.isVector3?q.toArray():q))):S.condPath),d=[0];for(let i=1;i<pts.length;i++)d.push(d[i-1]+pts[i].distanceTo(pts[i-1]));return{pts,d}})()),want=Math.max(0,Math.min(1,s))*p.d.at(-1);let i=1;while(i<p.d.length-1&&p.d[i]<want)i++;const at=p.pts[i-1].clone().lerp(p.pts[i],(want-p.d[i-1])/Math.max(1e-6,p.d[i]-p.d[i-1])).divideScalar(12).add(host.position);
  const a=ev?0:.12,hold=ev?n.evap:n.cond,t=s<a?n.discharge-8+(hold-n.discharge+8)*s/a:s>e?hold+((ev?n.suctionT:n.liquidT)-hold)*(s-e)/Math.max(.001,1-e):hold,k=Math.max(0,Math.min(1,(s-a)/Math.max(.001,e-a)));return{at:at.toArray(),t,q:ev?n.quality+((n.superheat>1?1:.9)-n.quality)*k:1-k}};
 /** Paint the refrigerant with the readings. */
 function paint(n){
  const go=n.on?Math.max(.12,n.flow)*speed:0,F=(k,v)=>S.flows[k]?.forEach(f=>f.set({speed:go,...v})),sl=n.superheat>1?1:.9,liq=n.flash>.02?n.flash*.5:0,ends=S.ends(n);
  if(!n.on){for(const k in S.flows)F(k,{t0:n.evap,t1:n.evap,q0:/liquid|cond/.test(k)?.1:1,q1:/liquid|cond/.test(k)?.1:1,speed:0});return}
  F('discharge',{t0:n.discharge,t1:n.discharge-8,q0:1,q1:1});F('condenser',{t0:n.discharge-8,t1:n.liquidT,tm:n.cond,sa:.12,sb:ends.condenser,q0:1,q1:liq});F('liquidOut',{t0:n.liquidT,t1:n.liquidT,q0:liq,q1:liq});F('liquidLine',{t0:n.liquidT,t1:n.liquidT-n.drierDrop,q0:liq,q1:liq});F('liquidIn',{t0:n.liquidT-n.drierDrop,t1:n.liquidT-n.drierDrop,q0:liq,q1:liq});
  F('feeders',{t0:n.evap,t1:n.evap,q0:n.quality,q1:n.quality});F('evaporator',{t0:n.evap,t1:n.suctionT,tm:n.evap,sa:0,sb:ends.evaporator,q0:n.quality,q1:sl});F('suctionOut',{t0:n.suctionT,t1:n.suctionT,q0:sl,q1:sl});F('suctionLine',{t0:n.suctionT,t1:n.suctionT+2,q0:sl,q1:sl});F('suctionBack',{t0:n.suctionT+2,t1:n.suctionT+4,q0:sl,q1:sl})}
 /** Change conditions. Readings glide to the new place over `ms`, so you can watch cause and effect. */
 S.set=(v={},ms=900)=>{Object.assign(state,v);const next=Rig.cycle.run(state),from=S.shown||S.now;S.now=next;const keys=Object.keys(next).filter(k=>typeof next[k]==='number'),show=t=>{const m={...next};for(const k of keys)if(typeof from[k]==='number')m[k]=from[k]+(next[k]-from[k])*t;S.shown=m;paint(m);air(m);for(const f of ears)f(m,t)};S._go=(S._go||0)+1;const id=S._go;if(!rig||ms<=0){show(1);return Promise.resolve(next)}return rig.go(ms,t=>{if(id===S._go)show(t)}).then(()=>next)};
 function air(n){if(!blow)return;const f=n.on?1:0;blow.cond.forEach(b=>b.set({t0:state.outdoor,t1:Math.min(170,state.outdoor+Math.min(60,(n.btuh+n.watts*3.4)/(1.08*2800*Math.max(.12,state.condAir)))),speed:f*Math.max(.25,state.condAir)}));blow.house.set({t0:state.indoor,t1:n.supply,speed:f*Math.max(.25,state.air)})}
 /** Frost on the indoor coil and on the pipes around it, 0 to 1. It starts where the cold mix comes in and grows. */
 let rime=null;S.ice=v=>{if(!rime){if(!(v>.01))return;const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d'),r=Rig.rng(12);for(let i=0;i<2600;i++){const x=r()*256,y=r()*256,s=2+r()*r()*13,q=214+r()*41|0;g.fillStyle=`rgba(${q-10},${q-2},255,${.1+r()*.3})`;for(const [a,b] of [[0,0],[-256,0],[0,-256]]){g.beginPath();g.ellipse(x+a,y+b,s,s*(.4+r()*.6),r()*3,0,7);g.fill()}}
   const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;const m=new T.MeshStandardMaterial({map:t,color:'#f2f9ff',roughness:.8,alphaTest:.5,side:T.DoubleSide,emissive:'#5d7f95',emissiveIntensity:.35}),solid=new T.MeshStandardMaterial({color:'#eef7ff',roughness:.9,transparent:true,emissive:'#5d7f95',emissiveIntensity:.3}),G2=new T.Group(),R=ind.userData.refs.runs,add=q=>{q.userData.keep=true;q.castShadow=false;G2.add(q);return q};
   for(const s of [-1,1]){const g=new T.BoxGeometry(3,17.8,16.9,8,24,20),p=g.attributes.position,k=Rig.rng(s+7),w=Array.from({length:90},()=>[(k()-.5)*3,(k()-.5)*18,(k()-.5)*17,.8+k()*1.6,k()*.45]);for(let i=0;i<p.count;i++){let z=0;const a=[p.getX(i),p.getY(i),p.getZ(i)];for(const [x,y,q,d,h] of w){const e=((a[0]-x)**2+(a[1]-y)**2+(a[2]-q)**2)/(d*d);if(e<4)z+=h*Math.exp(-e*1.5)}const l=Math.abs(a[0])>1.4?[Math.sign(a[0]),0]:Math.abs(a[2])>8.3?[0,Math.sign(a[2])]:[0,0];p.setXYZ(i,a[0]+l[0]*z,a[1],a[2]+l[1]*z)}const uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*2.3+s*.31,uv.getY(i)*2.3);g.computeVertexNormals();const q=add(new T.Mesh(g,m));q.position.set(s*4.35,24.5,0);q.rotation.z=s*.4}
   for(const p of R.feeders)add(new T.Mesh(form.tube(p.map(a=>V(...a)),.2,{soft:true,steps:26,seg:8}),solid));const e=add(new T.Mesh(new T.SphereGeometry(1,20,14),solid));e.position.set(-2.5,20.4,9.25);e.scale.set(1.25,.85,.85);G2.userData.part='frost';G2.userData.keep=true;inch(ind).add(G2);rime={g:G2,m,solid}}
  rime.g.visible=v>.01;rime.m.alphaTest=1-.72*Math.min(1,v);rime.solid.opacity=Math.min(1,v*1.6)*.92;rig?.shade?.()};
 /** Every reading if these settings were different. The machine itself stays as it is. */
 S.what=v=>Rig.cycle.run({...state,...v});
 S.on=(k,f)=>{ears.push(f);return()=>ears.splice(ears.indexOf(f),1)};S.speed=v=>{speed=v;paint(S.shown||S.now)};
 const PIPES=['dischargeLine','suctionLine','liquidLine','coil','coilLiquidStub','distributor','suctionHeader','evaporator',...(line?['lineSuction','lineLiquid']:[])],COVERS=['top','cabinet','louverLeft','louverRight','louverFront','louverBack','panel','electrical','airCabinet','coilDoor','blowerDoor','returnBox','supplyDuct'];
 /** Light only some runs of refrigerant and dim the rest. No list lights them all. */
 let alone=null;const seen=()=>{for(const k in S.flows)for(const f of S.flows[k])f.visible=S.xrayed&&(!alone||alone.includes(k))};
 /** Light up some runs and dim the others. With 'alone' in the list the others are not drawn at all, for a pipe that stands behind them. */
 S.only=keys=>{alone=keys?.includes('alone')?keys:null;for(const k in S.flows)for(const f of S.flows[k])f.set({lit:!keys||keys.includes(k)?1:.1});seen()};
 S.pipes=PIPES;S.covers=COVERS;
 S.xray=(on=true,ms=700)=>{S.xrayed=on;seen();return rig.glass(PIPES,on,ms,true)};
 S.open=(on=true,ms=700)=>{S.opened=on;rig.glass(['wall','suctionValve','liquidValve'].slice(0,1),on,ms);return rig.glass(COVERS,on,ms)};
 S.breeze=(on=true)=>{if(!blow&&on){const y=1.55,cx=OX/12,ix=IX/12;blow={cond:[[-1,0],[1,0],[0,-1],[0,1]].map(([x,z],i)=>Rig.breeze({from:[cx+x*3.1,y,z*3.1],via:[[cx+x*1.15,y,z*1.15],[cx+x*.45,2.7,z*.45]],to:[cx+x*.9,4.5,z*.9],wide:1.5,high:1.9,n:9,seed:3+i,turn:.36,alpha:.34,damp:.4,shape:s=>s<.35?1:1-.5*Math.min(1,(s-.35)*4)})),house:Rig.breeze({from:[ix-3.4,.5,0],via:[[ix-1.2,.5,0],[ix-.2,.75,0],[ix,1.6,0],[ix,3.4,0]],to:[ix,6.3,0],wide:1.3,high:1.2,n:20,seed:8,turn:.5})};group.add(...blow.cond,blow.house);air(S.shown||S.now)}
  if(blow){for(const b of blow.cond)b.visible=!!on&&on!=='house';blow.house.visible=!!on&&on!=='yard'}};
 S.attach=r=>{rig=r;S.rig=r;const spin=[];group.traverse(p=>p.userData.spin&&spin.push(p));let v=1;r.tick(dt=>{const want=state.on?1:0;v+=(want-v)*Math.min(1,dt*1.4);for(const p of spin)p.name==='blowerWheel'?p.rotation.x-=dt*15*v*Math.max(.1,state.air):p.rotation.y+=dt*13*v*Math.max(.1,state.condAir)});S.set({},0);return S};
 paint(S.now);return S};
})();
