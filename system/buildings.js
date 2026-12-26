/* Design the System: the house, the school and the data center.
   Each one has fixed walls, a make() that redraws the equipment for the current design, moving dots for every flow, and labels. */
(function(){
'use strict';
const T=THREE,PI=Math.PI,{C,mat,geo,kit,bake,empty,many,tint,shell,E,live,byLayer}=SystemKit,{vapor}=SystemFX,M=SystemModel,clamp=M.clamp;
const SUP=()=>mat('air','#a9d8ee',{opacity:.46,roughness:.35,metalness:.3,depthWrite:false}),RET=()=>mat('air','#8593a8',{opacity:.42,roughness:.4,metalness:.3,depthWrite:false});
const glow=(layer,c,e,i)=>mat(layer,c,{emissive:e,emissiveIntensity:i}),SIG=()=>glow('controls','#eaffb0',C.sig,.8),GRILLE='#dbeaf1',PALE='#ffdc62',HEATED='#ff8550';
function floorPlate(b,into,x,y,z,w,d,hot){
 const m=new T.MeshStandardMaterial({color:'#1c5058',roughness:.8,emissive:'#1c5058',emissiveIntensity:.2}),o=new T.Mesh(new T.PlaneGeometry(w,d),live(m,'floor'));
 o.rotation.x=-PI/2;o.position.set(x,y,z);o.receiveShadow=true;o.userData={keep:true,hot};into.add(o);b.rooms.push(o)
}
/** People: a body and a head in one shape. Clothes are colored one by one. */
const FOLK=(()=>{const a=new T.CapsuleGeometry(.6,1.5,2,8),b=new T.SphereGeometry(.5,8,6).translate(0,2.05,0),n=[a,b].map(g=>g.toNonIndexed()),o=new T.BufferGeometry();for(const k of ['position','normal']){const u=n.map(g=>g.attributes[k].array),f=new Float32Array(u[0].length+u[1].length);f.set(u[0]);f.set(u[1],u[0].length);o.setAttribute(k,new T.BufferAttribute(f,3))}return o})();
const SHIRTS=['#ff9d6b','#59c3e8','#f2c84b','#7fd08b','#d987b8','#e8edf0','#6f8fe0','#ef6f5e'].map(c=>new T.Color(c)),folk=(g,list)=>{const o=many(g,FOLK,mat('people','#ffffff',{move:'folk',emissive:'#ff9a5c',emissiveIntensity:.06,roughness:.75}),list);list.forEach((p,i)=>o.setColorAt(i,SHIRTS[(i*5+(i>>2))%8]));return o};
const WET=o=>clamp((104-o.T)/55,.3,1);   // Vapor shows more as the air outside cools.
const parts=o=>Math.max(1,o.load.parts.reduce((n,x)=>n+Math.abs(x[1]),0));

/* ---------- house ---------- */
function house(b){
 const W=56,D=36,s=b.fixed,q=kit(s,'shell');
 q.box(0,-1,0,W+1.4,1.02,D+1.4,C.slab,.3);q.box(-7,-.9,26,26,.8,14,'#2a3d48',.2);
 for(const [x0,x1,z0,z1] of [[-28,-4,-18,0],[-28,-4,0,18],[-4,12,-18,-2],[3,15.5,2,18],[12,28,-18,-2],[15.5,28,2,18]])floorPlate(b,s,(x0+x1)/2,.06,(z0+z1)/2,x1-x0,z1-z0);
 q.box(12,0,0,32,.05,4,'#3a4f5b');q.box(-.5,0,6,7,.05,8,'#3a4f5b');q.box(-.5,0,14,7,.05,8,'#46616c');
 for(const [x0,z0,x1,z1] of [[-4,-18,-4,-6],[-4,3,-4,18],[-4,-2,1,-2],[4.5,-2,20,-2],[23,-2,28,-2],[12,-18,12,-2],[-4,2,-2.6,2],[1,2,6,2],[9,2,18,2],[21,2,28,2],[3,2,3,18],[15.5,2,15.5,18],[-4,10,3,10],[-28,0,-18,0]]){const v=x0===x1,L=Math.hypot(x1-x0,z1-z0);q.box((x0+x1)/2,0,(z0+z1)/2,v?.4:L,4.2,v?L:.4,C.wallIn,.2)}
 // Enough furniture to show the scale.
 const f=(x,z,w,d,h,m=C.soft)=>q.box(x,.06,z,w,h,d,m,.14);
 f(-20,-13.5,9,3.2,1.4);f(-20,-14.8,9,.9,2.8);f(-13,-9,3,5,1.1,C.wood);f(-26.6,-6,1.6,7,1.8,C.wood);f(-16,16.4,20,2.4,3,'#6f8894');f(-26.6,10,2.2,9,3,'#6f8894');f(-15,8,6,3.4,2.5,C.wood);
 for(const i of [-1,1])for(const j of [-1,1])f(-15+i*1.7,8+j*2.6,1.3,1.3,1.6);
 f(7,-14,5,2.4,2.5,C.wood);f(7,-11.4,1.6,1.6,1.8);for(const [x,z] of [[9.2,12],[22,12]]){f(x,z,5,6.6,1.7,'#5f7887');f(x,z+3,5,.6,3,C.wood)}
 f(20,-12.5,6.4,6.8,1.8,'#5f7887');f(20,-16.2,6.4,.6,3.4,C.wood);f(1.4,14,2.6,5,1.7,C.white);f(-2.8,16.6,1.6,1.8,1.5,C.white);
 for(const [x,z,h] of [[-26.4,-12.6,4.6],[-5.6,16.2,3.6],[24.6,-16.2,3.4],[5,12,3.4],[25.6,15.6,3.4]]){q.cyl(x,.06,z,.12,h,'#2c3d48');q.cyl(x,h,z,.75,1,mat('shell','#ffe2b4',{emissive:'#ffb766',emissiveIntensity:3.4}),.5)}bake(s);
 folk(s,[[-21.5,2.2,-13],[-17.6,2.2,-13.2],[-12.2,2.3,6.6],[7,2,-11.2]]);
 shell(b,b.root,{w:W,d:D,h:9,win:[{side:0,at:[-21,-11,4,20],w:6},{side:1,at:[-10,10],w:5},{side:2,at:[-20,-9,9,22],w:5.5},{side:3,at:[-9,9],w:6}]});
 const R=kit(b.roof,'roof'),sh=new T.Shape();sh.moveTo(-D/2-2,0);sh.lineTo(0,8.4);sh.lineTo(D/2+2,0);sh.lineTo(-D/2-2,0);
 const rg=new T.ExtrudeGeometry(sh,{depth:W+3,bevelEnabled:false});rg.rotateY(PI/2);rg.translate(-W/2-1.5,0,0);R.put(rg,'#33495a',0,9,0);R.edge(rg,0,9,0,.55);R.box(14,14,7,2.2,5,2.2,'#6d5a50');bake(b.roof);
 b.level=open=>{b.roof.position.y=open*30;b.roof.visible=open<.98};

 b.make=(d,o)=>{
  const v=b.vars,e=kit(v,'equip'),a=kit(v,'air'),rf=kit(v,'refrig'),wt=kit(v,'water'),ct=kit(v,'controls'),pw=kit(v,'power');
  const size=.82+d.tons*.075,hp=M.pumps(d),fire=M.gas(d),cold=o.mode!=='heat',sup=SUP(),ret=RET(),y=10.9;
  E.condenser(b,v,0,23.6,size);if(hp)e.box(0,.1,23.6,2.6*size+1.3,.3,2.6*size+1.3,'#9fb4c0');
  // Furnace or air handler, with the cooling coil on top.
  e.box(0,0,6,2,4.2,2.6,'#8ea5b1',.5);e.box(0,1,7.32,1.5,1.4,.06,'#2b3d48');
  if(fire){for(const i of [-.45,-.15,.15,.45])e.box(i,1.2,7.36,.12,.5,.04,glow('equip','#59a8ff','#3b8cff',o.fire>0?2.4:.1));e.pipe([[.7,3.6,5.2],[2.2,3.6,5.2],[2.2,15.5,5.2]],.22,'#e8eef1')}
  else for(let i=0;i<4;i++)e.box(0,1.2+i*.26,7.36,1.2,.06,.04,glow('equip','#ff8f5a','#ff5a2a',o.strip>0?2.2:.05));
  e.box(0,4.2,6,2,2.2,2.6,'#6f8894',.5);e.box(0,4.6,7.33,1.3,1.4,.05,mat('equip',C.copper,{metalness:.5}));
  // Supply in the attic above the hall, a branch to every room, one return.
  const tw={small:1.15,mid:1.65,big:2.1}[d.duct],th={small:.8,mid:1.05,big:1.3}[d.duct],regs=[[-16,-10],[-16,10],[5,-10],[9,10],[20,-10],[22,10]];
  a.duct([[0,6.4,6],[0,y,6]],1.7,th,sup);a.duct([[0,y,6],[0,y,-.9]],tw,th,sup);a.duct([[-23,y,-.9],[24,y,-.9]],tw,th,sup);
  for(const [x,z] of regs){a.pipe([[x,y,-.9],[x,y,z],[x,9,z]],.42,sup,1);a.box(x,8.7,z,2.4,.3,1.6,GRILLE,.4)}
  a.duct([[14,10.1,1.5],[-2.6,10.1,1.5],[-2.6,10.1,6],[-2.6,1.2,6],[-1,1.2,6]],1.35,.95,ret);a.duct([[-8,10.1,1.5],[-2.6,10.1,1.5]],1.2,.95,ret);for(const x of [14,-8])a.box(x,9.4,1.5,3,.5,2,'#8ea0b5',.4);
  const s1=[[.5,5.6,7.2],[.5,9.4,7.2],[.5,9.4,19.2],[.5,1.6,19.2],[.5,1.6,22.6]],s2=[[1.05,5.2,7.2],[1.05,9.1,7.2],[1.05,9.1,18.7],[1.05,1.2,18.7],[1.05,1.2,22.6]];
  rf.pipe(s1,.2,hp&&!cold?C.gas:C.suck,.8);rf.pipe(s2,.1,C.liq,.7);
  const drip=[[-.6,4.5,7.3],[-.6,.5,8.2],[-.6,.5,18.8],[-2.4,.3,19.6]];wt.pipe(drip,.1,C.chs,.5);
  const w1=[[11.4,5,-1.5],[11.4,9.7,-1.5],[1.4,9.7,.4],[1.4,5,5]],w2=[[1.4,9.7,5],[1.7,9.7,19],[1.7,2,19],[1.5,2,22.6]];
  ct.box(11.4,4.4,-1.6,.9,.7,.14,SIG());ct.pipe(w1,.06,C.sig,.5);ct.pipe(w2,.06,C.sig,.5);
  const p1=[[-30,23.2,31],[-29.7,18.8,24.7],[-29.3,15.3,18.5],[-29,13,12.2],[-28.7,11.8,6],[-28.7,6.4,6]],p2=[[-27.2,6,6],[-27.2,9.9,6],[-1.5,9.9,6.8],[-1.5,4,6.8]],p3=[[-27.2,9.9,6.8],[-27.2,9.9,18.8],[-3,2.6,18.9],[-1.6,1.6,23]];
  // The wire from the street hangs on a pole with a transformer, and comes down the wall to the meter.
  pw.cyl(-30,0,31,.42,24.6,'#8a6c50',.3,10);pw.box(-30,22.6,31,5,.4,.35,'#7a5f46');pw.cyl(-29.1,18.2,31,.62,2.2,'#a9bac3');pw.cyl(-28.7,6.2,6,.13,5.8,'#9aa9b2',.13,10);
  pw.box(-27.2,3.4,6,.5,3.2,1.6,'#9aa9b2',.5);pw.box(-2.6,1.6,18.6,1,1.5,.4,'#9aa9b2',.4);pw.pipe(p1,.08,C.pow,2);pw.pipe(p2,.09,C.pow,.6);pw.pipe(p3,.09,C.pow,.6);
  if(fire)pw.pipe([[28.6,.6,14],[28.6,.6,18.8],[3.6,.6,18.8],[2.6,.6,8],[1,1.2,6.6]],.13,'#ff9d3c',.6);
  bake(v);if(o.fire>0)v.add(vapor('air',[[2.2,15.6,5.2,1.1,11,3.4,.9]],26));

  const sc=cold?C.cold:C.warm,run=()=>b.live.run,air=x=>()=>b.live.run*x*clamp(b.live.air/1200,.35,1.6);
  for(const [x,z] of regs)b.flow('air',[[0,5,6],[0,y,6],[0,y,-.9],[x,y,-.9],[x,y,z],[x,8,z],[x+(x>0?-1.5:1.5),1.6,z+(z>0?-2:2)]],{c:sc,n:34,size:.26,wide:.34,v:air(9)});
  b.flow('air',[[14,3,0],[14,10.1,1.5],[-2.6,10.1,1.5],[-2.6,10.1,6],[-2.6,1.2,6],[0,1.2,6],[0,4,6]],{c:C.back,n:30,size:.24,wide:.3,v:air(8)});b.flow('air',[[-8,3,1.5],[-8,10.1,1.5],[-2.6,10.1,1.5]],{c:C.back,n:7,size:.28,v:air(7)});
  const rev=hp&&!cold,ok=()=>o.mode==='heat'&&!(o.main>0)?0:run()*6;
  b.flow('refrig',rev?[...s1].reverse():s1,{c:rev?C.gas:C.suck,n:13,pipe:.2,bend:.8,v:ok});b.flow('refrig',rev?s2:[...s2].reverse(),{c:C.liq,n:13,pipe:.11,bend:.7,v:ok});
  b.flow('controls',w1,{c:C.sig,n:3,pipe:.09,bend:.5,v:()=>10});b.flow('controls',w2,{c:C.sig,n:3,pipe:.09,bend:.5,v:()=>10});
  b.flow('power',p1,{c:PALE,n:6,pipe:.12,bend:2,v:()=>16});b.flow('power',p2,{c:PALE,n:5,pipe:.11,bend:.6,v:()=>16});b.flow('power',p3,{c:PALE,n:7,pipe:.11,bend:.6,v:()=>run()*16});if(cold)b.flow('water',drip,{c:'#7cc4ff',n:8,pipe:.11,bend:.5,v:()=>run()*1.6});
  // What the outdoor unit does to the air around it: hot in summer, colder than outside in winter.
  if(cold||rev)b.flow('air',[[0,3.4,23.6],[0,10.5,23.6]],{c:cold?HEATED:'#8fd8ff',n:16,size:.34,spread:[.9,.2,.9],v:()=>ok()*1.5});
  // Heat arrows, sized by their share of the load.
  const P=Object.fromEntries(o.load.parts.map(x=>[x[0].split(' ')[0],x[1]])),tot=parts(o),out=o.mode==='heat';
  const ar=(p,dir,k)=>b.arrow(p,dir,clamp(Math.sqrt(Math.abs(P[k]||0)/tot)*9,1.2,7),out,out?'#ff9a4d':'#ff6b3d');
  ar([-30,5,-4],[-1,0,0],'Walls');ar([30,5,5],[1,0,0],'Walls');for(const x of [-20,9,22])ar([x,5,20],[0,0,1],'Windows');for(const x of [-11,16])ar([x,11.5,-12],[0,1,0],'Roof');ar([-28,1.5,20],[-.5,0,.8],'Air');if(!out)ar([-15,6,-8],[0,-1,0],'People')
 };
 b.pins=[['furnace',()=>[0,3.2,7.4],'equip'],['coil',()=>[.4,6,7.4],'equip refrig'],['outdoor',()=>[0,3.4,24.4],'equip refrig heat'],['trunk',()=>[14,11.4,-.9],'air'],['register',()=>[22,9,10],'air heat'],['return',()=>[-8,9.9,1.5],'air'],['lineset',()=>[.8,9.3,15],'refrig'],['drain',()=>[-.6,.6,15],'water'],['stat',()=>[11.4,5,-1.4],'controls'],['panel',()=>[-27,5.4,6.2],'power']]
}

/* ---------- school ---------- */
function school(b){
 const W=204,D=100,H=14,bay=34,desks=[];kit(b.fixed,'shell').box(0,-1,0,W+2,1,D+2,C.slab,.3);
 b.floors=[0,1].map(i=>{
  const g=new T.Group(),s=new T.Group();b.root.add(g);g.add(s);const k=kit(s,'shell');if(i)k.box(0,-.9,0,W+1,.9,D+1,'#2a3d49',.45);k.box(0,0,0,W,.06,20,'#3a4f5b');
  for(const z of [-1,1]){
   k.box(0,0,z*10,W,5,.5,C.wallIn,.2);
   for(let c=0;c<6;c++){
    const x=(c-2.5)*bay;if(c)k.box(x-bay/2,0,z*30,.5,5,40,C.wallIn,.16);floorPlate(b,s,x,.08,z*30,bay-.6,39.4);k.box(x,1.6,z*10.5,14,3.6,.3,glow('shell','#dff2ff','#8fd0ff',.9));k.box(x+9,0,z*14.4,4,2.6,2,C.wood);
    for(let r=0;r<5;r++)for(let t=0;t<6;t++)desks.push([i,x-12.5+t*5,z*(19+r*6),z])
   }
  }
  bake(s);shell(b,g,{w:W,d:D,h:H,win:[0,2].map(side=>({side,at:Array.from({length:12},(_,n)=>(n-5.5)*17),w:11,head:9})).concat([1,3].map(side=>({side,at:[-30,0,30],w:9,head:9})))});
  return g
 });
 const here=i=>desks.filter(p=>p[0]===i);
 b.floors.forEach((g,i)=>many(g,geo('BoxGeometry',2.6,.25,1.7),mat('shell','#a58a68'),here(i).map(p=>[p[1],2.4,p[2]])));
 b.people=b.floors.map((g,i)=>{const s=here(i),mixed=s.map((p,n)=>[(n*7919)%s.length,p]).sort((p,q)=>p[0]-q[0]).map(x=>x[1]);return folk(g,mixed.map(p=>[p[1],1.95,p[2]+p[3]*2.1]))});
 const R=kit(b.roof,'deck'),lip=mat('deck','#8197a6',{opacity:.5});R.box(0,0,0,W+2,.7,D+2,mat('deck','#3b5362',{opacity:.6,depthWrite:false}),.7);for(const q of [-1,1]){R.box(0,.7,q*(D/2+.7),W+2,2,.5,lip);R.box(q*(W/2+.7),.7,0,.5,2,D+2,lip)}bake(b.roof);
 b.top=new T.Group();b.rise=new T.Group();b.root.add(b.top,b.rise);b.fl=b.floors.map(g=>{const q=new T.Group();g.add(q);return q});
 const Y=[()=>0,()=>H+b.open*30,()=>2*H+b.open*60];
 b.level=()=>{
  b.floors[1].position.y=Y[1]();b.roof.position.y=b.top.position.y=Y[2]();const on=b.open>.02;b.rise.visible=on;b.fl.forEach(g=>g.visible=on);b.people.forEach(p=>p.visible=on);
  for(const r of b.rise.children){const u=r.userData;if(!u.to)continue;const top=u.to();r.scale.y=Math.max(.01,top-u.from);r.position.y=(u.from+top)/2}
 };

 b.make=(d,o)=>{
  const v=b.vars,tp=b.top;empty(tp);empty(b.rise);b.fl.forEach(empty);
  const rtu=d.plant==='rtu',wc=d.plant==='water',cold=o.mode!=='heat',sup=SUP(),ret=RET(),ahu=[-50,50],UX=W/2+6,PX=150,r=.85,roof=y=>()=>Y[2]()+y;
  const shafts=rtu?Array.from({length:d.n},(_,i)=>(i+.5)*W/d.n-W/2):ahu.map(x=>x+20),side=i=>i%2?-18:18;b.plant=!rtu;
  b.fl.forEach(g=>{
   const a=kit(g,'air'),e=kit(g,'controls'),p=kit(g,'power');a.duct([[-96,11.4,-3],[96,11.4,-3]],4,2.4,sup);a.duct([[-96,11.4,4.4],[96,11.4,4.4]],3.4,2,ret);
   for(const z of [-1,1])for(let i=0;i<6;i++){
    const x=(i-2.5)*bay;a.duct([[x,11.6,-3],[x,11.6,z*34]],1.7,1.1,sup,.35);a.box(x,10.6,z*14,3,2,3.6,'#9fb7c4',.5);for(const j of [22,34])a.box(x,10.6,z*j,3.4,.4,3.4,GRILLE,.4);
    e.box(x+6,4.6,z*10.5,.8,1,.4,SIG());e.pipe([[x+6,5.4,z*10.5],[x+6,12.6,z*10.5],[x+1.4,12.6,z*13]],.13,C.sig,1)
   }
   e.pipe([[-96,13.1,7.6],[100,13.1,7.6]],.16,C.sig);p.pipe([[-96,13,-8.4],[99,13,-8.4]],.28,C.pow);for(const x of [-70,0,70]){p.box(x,2.6,-9.2,3.4,5,.8,'#9aa9b2',.5);p.pipe([[x,7.4,-9],[x,13,-8.6]],.16,C.pow)}bake(g)
  });
  // Up on the roof, and the shafts that feed each floor.
  if(rtu)shafts.forEach((x,i)=>{E.rooftop(b,tp,x,.7,side(i),clamp(.95+d.size/70,1,1.9),i<o.on||o.heat>0);kit(tp,'air').duct([[x,1.2,side(i)],[x,1.2,-3]],4,1.6,sup)});else for(const x of ahu)E.airHandler(tp,x,.7,-2);
  const rise=(x,z,shape,m,from,to,line)=>{const g=new T.Group();g.add(new T.Mesh(shape,m));if(line)g.add(new T.LineSegments(new T.EdgesGeometry(shape),mat('air','#e6faff',{line:1,opacity:.5,depthWrite:false})));g.position.set(x,0,z);g.userData={from,to};b.rise.add(g)};
  for(const x of shafts){rise(x,-3,geo('BoxGeometry',4.6,1,4.6),sup,11,roof(1),1);rise(x-7,4.4,geo('BoxGeometry',4,1,4),ret,11,roof(1),1)}

  if(!rtu){
   const puffs=[],sh=kit(v,'shell'),e=kit(v,'equip'),w=kit(v,'water'),n=d.n,s=clamp(.62+d.size/260,.7,1.35),zs=i=>-26+(i+.5)*50/Math.max(n,2),tx=PX+44;
   sh.box(PX,-1,0,46,1,76,C.slab,.35);sh.box(PX,0,-38,46,15,.6,C.wall,.3);sh.box(PX-23,0,-24,.6,15,28,C.wall,.3);sh.box(PX-23,0,12,.6,3,44,C.wall,.3);sh.box(PX,0,38,46,3,.6,C.wall,.3);sh.box(PX+23,0,0,.6,3,76,C.wall,.3);
   w.pipe([[PX-15,9.5,-30],[PX-15,9.5,32]],r,C.chs);w.pipe([[PX-15,12,-30],[PX-15,12,32]],r,C.chr);E.pumps(v,PX-9,wc?27:18,2);
   e.box(PX+15,0,-31,11,7,7,'#b4573f',.4);e.cyl(PX+18,7,-31,1.1,14,'#9fb2ba');e.box(PX+10,1.5,-27.3,3.2,3,.3,glow('equip','#3a2a24','#ff6a2a',o.heat?2.2:.05));w.pipe([[PX+9,6,-31],[PX-17.5,6,-31],[PX-17.5,7.2,-31],[PX-17.5,7.2,2]],.5,C.hot);
   if(wc){
    const ts=clamp({small:.8,mid:1,big:1.22}[d.tower]*Math.sqrt(d.size/90),.75,1.7);sh.box(tx,-1,0,26,1,76,'#2a3d48',.3);w.pipe([[PX+14,9.5,-28],[PX+14,9.5,28]],r,C.cws);w.pipe([[PX+17,12,-28],[PX+17,12,28]],r,C.cwr);
    for(let i=0;i<n;i++){
     const z=zs(i),zt=-30+(i+.5)*60/Math.max(n,2),x0=PX+2-6*s,x1=PX+2+6*s,on=i<o.on;E.chiller(b,v,PX+2,z,s,on);E.tower(b,v,tx,zt,ts,on);
     w.pipe([[x0-1,2.4,z-1.6*s],[PX-12,2.4,z-1.6*s],[PX-12,9.5,z-1.6*s],[PX-15,9.5,z-1.6*s]],.5,C.chs);w.pipe([[x0-1,3.6,z-1.2*s],[PX-10.6,3.6,z-1.2*s],[PX-10.6,12,z-1.2*s],[PX-15,12,z-1.2*s]],.5,C.chr);
     w.pipe([[PX+14,9.5,zt],[PX+28,9.5,zt],[PX+28,2,zt],[tx-4,2,zt]],.55,C.cws);w.pipe([[PX+17,12,zt+2],[PX+31,12,zt+2],[PX+31,10*ts,zt+2],[tx-3,10*ts,zt+2]],.55,C.cwr);
     w.pipe([[x1,3,z+1.3*s],[PX+14,3,z+1.3*s],[PX+14,9.5,z+1.3*s]],.5,C.cws);w.pipe([[x1,4.4,z+1.5*s],[PX+17,4.4,z+1.5*s],[PX+17,12,z+1.5*s]],.5,C.cwr);if(!on)continue;
     b.flow('water',[[tx-4,2,zt],[PX+28,2,zt],[PX+28,9.5,zt],[PX+14,9.5,zt],[PX+14,9.5,z+1.3*s],[PX+14,3,z+1.3*s],[x1,3,z+1.3*s]],{c:'#54eaa6',n:11,pipe:.55,v:()=>14});
     b.flow('water',[[x1,4.4,z+1.5*s],[PX+17,4.4,z+1.5*s],[PX+17,12,z+1.5*s],[PX+17,12,zt+2],[PX+31,12,zt+2],[PX+31,10*ts,zt+2],[tx-3,10*ts,zt+2]],{c:C.cwr,n:11,pipe:.55,v:()=>14});puffs.push([tx,12.2*ts,zt,9*ts,44*ts,9,WET(o)]);for(const [a,q,sx,sz] of [[0,1,4*ts,.15],[1,0,.15,4*ts]])b.flow('water',[[tx+a*4.75*ts,8.6*ts,zt+q*4.75*ts],[tx+a*4.75*ts,1.4,zt+q*4.75*ts]],{c:'#8fe6ff',n:20,size:.5,spread:[sx,0,sz],v:()=>15});
     const c=PX+2;b.flow('refrig',[[c-5*s,5*s,z-1.3*s],[c-3*s,5.4*s,z],[c-2*s,5.4*s,z+1.3*s],[c+4*s,3.4*s,z+1.3*s],[c+4*s,3*s,z-1.3*s],[c-5*s,3*s,z-1.3*s]],{c:C.suck,n:14,size:1,v:()=>9})
    }
   }else{sh.box(tx,-1,0,44,1,76,'#2a3d48',.3);for(let i=0;i<n;i++){const x=tx-15+(i%3)*15,z=i<3?-19:17;E.aircooled(b,v,x,z,clamp(.75+d.size/300,.8,1.25),i<o.on);if(i<o.on)b.flow('air',[[x,7.4,z],[x,24,z]],{c:HEATED,n:22,size:.9,spread:[2.6,.4,8],v:()=>13});w.pipe([[x,1.6,z-11],[x,1.6,-34],[PX-15,9.5,-30]],.4,C.chs,3)}}
   // Out of the plant, up the end wall and over to the air handlers.
   for(const [x,y,z,rr,c] of [[PX-15,9.5,-6,r,C.chs],[PX-15,12,-3,r,C.chr],[PX-17.5,7.2,1,.5,C.hot]]){w.pipe([[x,y,z],[UX,y,z]],rr,c);rise(UX,z,geo('CylinderGeometry',rr,rr,1,10),mat('water',c),y,roof(4))}
   if(o.heat)puffs.push([PX+18,21.4,-31,3,30,7,.9]);if(puffs.length)v.add(vapor('water',puffs));
   const tw=kit(tp,'water');for(const [z,c,rr,zz] of [[-6,C.chs,r,9.5],[-3,C.chr,r,11.6],[1,C.hot,.5,13.6]]){tw.pipe([[UX,4,z],[UX,4,zz],[-60,4,zz]],rr,c,2);for(const x of ahu)tw.pipe([[x-9,4,zz],[x-9,4,3.4]],rr*.7,c,1)}
   const go=()=>o.tons?4+16*clamp(o.tons/60,0,1):0;
   for(const x of ahu){b.flow('water',()=>[[PX-15,9.5,-20],[PX-15,9.5,-6],[UX,9.5,-6],[UX,Y[2]()+4,-6],[UX,Y[2]()+4,9.5],[x-9,Y[2]()+4,9.5],[x-9,Y[2]()+4,4]],{c:'#74b2ff',n:24,pipe:.85,bend:2,v:go});b.flow('water',()=>[[x-8,Y[2]()+4,4],[x-8,Y[2]()+4,11.6],[UX,Y[2]()+4,11.6],[UX,Y[2]()+4,-3],[UX,12,-3],[PX-15,12,-3],[PX-15,12,20]],{c:C.chr,n:24,pipe:.85,bend:2,v:go})}
   const p=kit(v,'power'),t=kit(v,'controls'),p1=[[PX-20,7,-34],[PX-20,13.6,-34],[PX+20,13.6,-34],[PX+20,13.6,20]],t1=[[100,13.1,7.6],[PX-19,14.4,-20],[PX+3,14.4,-20],[PX+3,8,-20]];
   p.box(PX-20,0,-34,4,7,2.6,'#9aa9b2',.5);p.pipe(p1,.3,C.pow);p.pipe([[PX-20,13.6,-34],[100,13,-8.4]],.3,C.pow,3);b.flow('power',p1,{c:PALE,n:9,pipe:.34,v:()=>26});t.box(PX-19,4,-20,.6,3,4,SIG());t.pipe(t1,.16,C.sig,3);b.flow('controls',t1,{c:C.sig,n:5,pipe:.22,bend:3,v:()=>26})
  }
  bake(v);bake(tp);

  const sc=cold?C.cold:C.warm,af=x=>()=>x*clamp(b.live.air/28000,.35,1.1),near=x=>shafts.reduce((p,c)=>Math.abs(c-x)<Math.abs(p-x)?c:p);
  for(const fi of [0,1]){
   for(const z of [-1,1])for(let i=0;i<6;i++){const x=(i-2.5)*bay,sx=near(x);b.flow('air',()=>[[sx,Y[2]()+1,-3],[sx,Y[fi]()+11.4,-3],[x,Y[fi]()+11.5,-3],[x,Y[fi]()+11.5,z*34],[x,Y[fi]()+10,z*34],[x+3,Y[fi]()+3,z*36]],{c:sc,n:34,size:.75,wide:.6,v:af(24)})}
   for(const sx of shafts)b.flow('air',()=>[[sx-30,Y[fi]()+6,4.4],[sx-28,Y[fi]()+11.4,4.4],[sx-7,Y[fi]()+11.4,4.4],[sx-7,Y[2]()+2,4.4]],{c:C.back,n:22,size:.7,wide:.8,v:af(22)});
   b.flow('controls',()=>[[-96,Y[fi]()+13.1,7.6],[100,Y[fi]()+13.1,7.6]],{c:C.sig,n:8,pipe:.22,v:()=>34});b.flow('power',()=>[[99,Y[fi]()+13,-8.4],[-96,Y[fi]()+13,-8.4]],{c:PALE,n:10,pipe:.32,v:()=>34})
  }
  // Outdoor air comes in at the roof. More of it when the economizer opens.
  const share=clamp(o.oaNow/o.cfm,.05,1);for(const [x,z] of rtu?shafts.map((x,i)=>[x+9,side(i)]):ahu.map(x=>[x-20,-2]))b.flow('air',()=>[[x+(rtu?26:-30),Y[2]()+12,z],[x+(rtu?6:-6),Y[2]()+5,z],[x,Y[2]()+4.5,z]],{c:'#a8ffd9',n:Math.round(5+share*24),size:1.05,wide:2.2,v:()=>10+share*16});
  if(rtu)shafts.forEach((x,i)=>{if(i<o.on)b.flow('air',()=>[[x-3,Y[2]()+7,side(i)],[x-3,Y[2]()+20,side(i)]],{c:HEATED,n:14,size:.8,spread:[4,.4,1.4],v:()=>12});if(i<o.on)b.flow('refrig',()=>{const y=Y[2](),z=side(i);return[[x-4,y+3,z+2],[x+3,y+3,z+2],[x+3,y+5,z-2],[x-4,y+5,z-2],[x-4,y+3,z+2]]},{c:C.suck,n:10,size:.9,v:()=>8})});
  b.people.forEach(p=>{p.count=Math.min(360,Math.round(d.kids/2))});
  const tot=parts(o),A=(i,p,dir,size=1)=>{const q=o.load.parts[i][1],out=q<0;b.arrow(p,dir,clamp(Math.sqrt(Math.abs(q)/tot)*30,5,24)*size,out,out?'#ff9a4d':'#ff6b3d')};
  for(const x of [-60,0,60])A(1,[x,()=>Y[1]()+7,D/2+3],[0,0,1]);for(const x of shafts.slice(0,4))A(0,[x-26,()=>Y[2]()+6,-2],[0,1,0]);for(const x of [-34,34])A(3,[x,()=>Y[0]()+6,30],[0,-1,0],.6);for(const x of [-70,40])A(2,[x,()=>Y[1]()+6,-30],[0,-1,0],.6)
 };
 const rt=()=>b.d.plant==='rtu',first=()=>-W/2+W/b.d.n/2;
 b.pins=[['chiller',()=>rt()?[first(),Y[2]()+8,18]:b.d.plant==='water'?[152,8,-12]:[180,8,-19],'equip refrig'],['tower',()=>b.d.plant==='water'?[194,14,-14]:null,'equip water'],['ahu',()=>rt()?null:[-50,Y[2]()+9,3],'equip air'],['intake',()=>rt()?[first()+12,Y[2]()+5,18]:[-70,Y[2]()+5,-2],'air heat'],['vav',()=>[-51,Y[1]()+12.8,14],'air controls'],['pumps',()=>rt()?null:[141,4,b.d.plant==='water'?28:19],'water'],['boiler',()=>rt()?null:[165,7,-27],'equip water'],['main',()=>[72,Y[1]()+12.8,-3],'air'],['sensor',()=>[57,Y[0]()+6,10.6],'controls'],['class',()=>[-17,Y[0]()+3,34],'heat'],['panel',()=>rt()?[-70,Y[1]()+7,-9]:[130,7,-34],'power']]
}


/* ---------- the neighbor choices: solar, batteries, sound wall and rings, heat main, well field ---------- */
const frame=(()=>{let g;return()=>g||(g=new T.BoxGeometry(3.9,.1,14.3).rotateZ(.5).translate(0,2.3,0))})(),panel=(()=>{let g;return()=>g||(g=new T.BoxGeometry(3.6,.15,14).rotateZ(.5).translate(0,2.4,0))})(),well=(()=>{let g;return()=>g||(g=new T.CylinderGeometry(.9,1,1.4,10).translate(0,.7,0))})();
/** A few words floating over the ground. The page draws them as real text over the picture, so they stay sharp at every size; here is only the spot. front: the side they can be read from. */
function label(g,layer,text,x,y,z,s=1,col='#e9f4fa',front=null){
 const o=new T.Object3D();o.userData.tag={layer,text,s,col,front};o.position.set(x,y,z);g.add(o)
}
/** A flat disc of light with a soft inside and a thin bright rim that stays a couple of pixels wide at any distance. One material per kind; each mesh sets its own radius. */
const discs=new Map();
function disc(layer,key,c,g){
 const id=layer+key;let m=discs.get(id);
 if(!m){
  m=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,uniforms:{uT:SystemKit.U.time,r:{value:50},s:{value:100},k:{value:1},c:{value:new T.Color(c).multiplyScalar(1.7)},g:{value:new T.Color(g)}},
   vertexShader:'uniform float s;varying vec2 q;void main(){q=position.xy*s;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:`uniform float uT,r,k;uniform vec3 c,g;varying vec2 q;
void main(){float d=length(q),w=max(fwidth(d)*1.4,r*.003),edge=1.-smoothstep(0.,w,abs(d-r)),a=atan(q.y,q.x),sh=.78+.22*sin(a*clamp(r/26.,5.,90.)-uT*.7);
 float into=clamp((r-d)/(r*.18+5.),0.,1.),soft=d<r?pow(1.-into,2.2)*.5+.04:exp(-(d-r)/(r*.025+2.))*.22;
 gl_FragColor=vec4((c*edge*sh+g*soft)*k,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`});
  m.userData={layer,full:.99,depth:false};(byLayer[layer]||(byLayer[layer]=[])).push(m);discs.set(id,m)
 }
 return(grp,r,x,z,y=-.9)=>{const half=r*1.25+24,o=new T.Mesh(geo('PlaneGeometry',1,1),m);o.scale.set(half*2,half*2,1);o.rotation.x=-PI/2;o.position.set(x,y,z);o.renderOrder=1;o.frustumCulled=false;o.userData={keep:true};
  o.onBeforeRender=(a,b,c2,d,mm)=>{mm.uniforms.r.value=r;mm.uniforms.s.value=half*2;mm.uniforms.k.value=mm.opacity;mm.uniformsNeedUpdate=true};grp.add(o);return o}
}
const ringMat={55:disc('air','55','#ffb52e','#ff9a1f'),45:disc('air','45','#46e58c','#2fcf78'),home:disc('town','home','#ffd9a0','#ffb866')};
/** A battery container: a white box with a door, a green stripe and a row of status lights. */
const cont=(k,x,z,l=10,w=3.4)=>{
 k.box(x,0,z,l,3.4,w,'#d9e3e8',.4);k.box(x,3.4,z,l,.25,w,'#5f7380');k.box(x,.9,z+w/2+.03,l*.7,1.8,.06,'#33a87c');
 const f=z+w/2+.05,dx=x+l*.36;k.box(dx,.2,f,3.4,3,.08,'#aebcc4',.35);k.box(dx,.2,f+.01,.08,3,.08,'#5f7380');k.box(dx-1,1.4,f+.06,.14,.9,.1,'#5f7380');k.box(dx+1,1.4,f+.06,.14,.9,.1,'#5f7380');
 const on=glow('power','#9dffc4','#3dff9a',2.4),warn=glow('power','#ffe38a','#ffc233',2.2);for(let i=0;i<6;i++)k.box(x-l*.4+i*l*.13,3.05,f+.03,l*.07,.16,.06,i===5?warn:on)
};
const home=(()=>{let g;return()=>g||(g=(()=>{const sh=new T.Shape();sh.moveTo(-.5,0);sh.lineTo(0,1);sh.lineTo(.5,0);const r=new T.ExtrudeGeometry(sh,{depth:1,bevelEnabled:false});r.rotateY(PI/2);r.translate(-.5,0,0);return r})())})();
/** From the yard toward the nearest home: southwest, over open ground, in the camera's view. */
const YARD=[-110,0],DIR=[-.25,.968],spot=(t,s=0)=>[YARD[0]+DIR[0]*t+DIR[1]*s,YARD[1]+DIR[1]*t-DIR[0]*s];
/** The nearest home, 150 ft away if that is the choice, or a dashed line and arrow pointing the way if it is farther. */
function neighbor(v,d,tags,Y=YARD){
 const ft=M.siteFt(d),near=ft<=150,k=kit(v,'town'),[ux,uz]=DIR,spot=(t,s=0)=>[Y[0]+DIR[0]*t+DIR[1]*s,Y[1]+DIR[1]*t-DIR[0]*s],name=`Nearest home · ${ft.toLocaleString('en-US')} ft`,warm='#ffd9a0',dashes=[],ry=Math.atan2(-uz,ux);
 for(let t=ft>=150?58:16;t<(near?ft>=150?124:ft-18:110);t+=9){const [x,z]=spot(t+2);dashes.push([x,-.7,z,ry])}
 many(v,geo('BoxGeometry',5,.12,.5),mat('town',warm,{basic:1}),dashes).castShadow=false;
 if(near){
  const [x,z]=spot(ft),P=mat('town','#ffe0a8',{basic:1});if(!P.userData.hot){P.color.multiplyScalar(1.9);P.userData.hot=1}
  many(v,geo('BoxGeometry',1,1,1),mat('town','#58788e'),[[x,3.5,z,0,40,9,28]]);many(v,home(),mat('town','#2f4a5e'),[[x,8,z,0,43,9,32]]);
  const win=[];for(let i=0;i<4;i++){win.push([x-14+i*9.2,4,z+14.1,0,4,3.4,1]);if(i<3)win.push([x+20.1,4,z-9+i*9,PI/2,4,3.4,1])}many(v,geo('BoxGeometry',1,1,.2),P,win).castShadow=false;
  ringMat.home(v,ft<100?22:30,x,z,-.85);k.cyl(x,15,z,.18,10,warm);k.put(geo('ConeGeometry',2.6,6,12),mat('town',warm,{emissive:'#ffb866',emissiveIntensity:2.4}),x,28,z).rotation.x=PI;
  label(tags,'town',name,x,37,z,Y===YARD?2.6:1.3,'#ffd9a0')
 }else{
  const [x,z]=spot(124),a=k.put(geo('ConeGeometry',4.2,12,16),mat('town',warm,{emissive:'#ffb866',emissiveIntensity:1.5}),x,1.8,z);a.quaternion.setFromUnitVectors(V3(0,1,0),V3(ux,0,uz));
  const [bx,bz]=spot(111);k.put(geo('CylinderGeometry',1.1,1.1,9,10),mat('town',warm,{emissive:'#ffb866',emissiveIntensity:2}),bx,1.8,bz).quaternion.copy(a.quaternion);
  label(tags,'town',name,x,24,z,Y===YARD?2.6:1.3,'#ffd9a0')
 }
}
const V3=(x,y,z)=>new T.Vector3(x,y,z);
function extras(b,d,o,{v,w,p,dry,gnd}){
 const eq=kit(v,'equip'),tags=b.tags=new T.Group(),H=dry?7:gnd?4:15,hot='#ff8a3a',wv=()=>o.tons>1?12+o.gpm/90:0;v.add(tags);
 if(d.wall){   // 1.5 times as tall as what it hides: dark acoustic panels between posts, so the yard still shows through
  const h=H*1.5,hh=7*.9*1.5,P=mat('equip','#1b3342',{opacity:.3,emissive:'#2c7391',emissiveIntensity:.8,roughness:.15,metalness:.4,depthWrite:false}),rail=mat('equip','#9cc4d6',{emissive:'#5fb7d9',emissiveIntensity:.9}),posts=[];
  const run=(x0,z0,x1,z1,hi)=>{const L=Math.hypot(x1-x0,z1-z0),n=Math.max(1,Math.round(L/12)),along=x0===x1;
   for(let i=0;i<=n;i++)posts.push([x0+(x1-x0)*i/n,hi/2,z0+(z1-z0)*i/n,0,1,hi,1]);
   const mx=(x0+x1)/2,mz=(z0+z1)/2;eq.box(mx,0,mz,along?.4:L,hi,along?L:.4,P);
   for(const y of [hi-.35,hi*.5])eq.box(mx,y,mz,along?.55:L,y>hi/2?.35:.18,along?L:.55,rail)};
  run(-126,-49,-126,49,h);run(-126,-49,-98,-49,h);run(-126,49,-98,49,h);
  if(d.liquid){run(-41,78,51,78,hh);run(-41,56,-41,78,hh);run(51,56,51,78,hh)}
  many(v,geo('BoxGeometry',.9,1,.9),mat('equip','#6d8796',{metalness:.5}),posts)
 }
 if(gnd){   // well heads in the yard, a pump skid, and two mains
  E.pumps(v,-110,41,2);const heads=[],runs=[];for(let r=0;r<9;r++){runs.push([-113,.3,-36+r*8,0,16,1,1]);for(let c=0;c<3;c++)heads.push([-121+c*8,0,-36+r*8])}
  many(v,well(),mat('equip','#6e8794'),heads);many(v,geo('BoxGeometry',1,.4,.4),mat('water',C.cws),runs);
  const up=[[-91,15,20],[-100,15,20],[-100,.9,20],[-100,.9,41],[-109,.9,41],[-109,.9,-38]],dn=[[-107,.9,-38],[-107,.9,45],[-98.5,.9,45],[-98.5,15,22],[-91,15,22]];
  w.pipe(up,.4,C.cws,3);w.pipe(dn,.4,C.cwr,3);b.flow('water',up,{c:'#54eaa6',n:16,pipe:.4,v:wv});b.flow('water',dn,{c:C.cwr,n:16,pipe:.4,v:wv})
 }
 if(d.solar>0){   // rows of panels east of the generators, each with a frame, posts and a rail. The drawing stops at 14 rows; the label gives the real size.
  const rows=Math.max(1,Math.round(d.solar/60*14)),list=[],posts=[],rails=[],cx=160+(rows-1)*2.3;
  for(let i=0;i<rows;i++){const x=160+i*4.6;rails.push([x,1.2,0]);for(let j=0;j<7;j++){const z=-48+j*16;list.push([x,0,z]);for(const q of [-5.2,5.2])posts.push([x,.8,z+q])}}
  eq.box(cx,-1,0,rows*4.6+6,.3,116,'#1d2c28');
  many(v,panel(),mat('power','#1b3f73',{roughness:.16,metalness:.75,emissive:'#0f3a78',emissiveIntensity:.5,move:'glint'}),list);
  many(v,frame(),mat('power','#9fb2ba',{roughness:.4,metalness:.7}),list);
  many(v,geo('BoxGeometry',.3,.3,115),mat('power','#52646f'),rails);many(v,geo('BoxGeometry',.35,1.6,.35),mat('power','#52646f'),posts);
  // The inverter pad at the front edge of the field, with a cable on to the yard.
  const pz=66,px=cx;eq.box(px,-.7,pz,22,.7,10,'#3a4d59',.3);
  for(let i=0;i<3;i++){eq.box(px-6+i*6,0,pz,4,5,2.4,'#c9d6de',.4);eq.box(px-6+i*6,3.2,pz+1.25,2.4,.35,.06,glow('power','#9dffc4','#3dff9a',2.4))}eq.box(px+8.5,0,pz,3.2,4,3.6,'#7e949f',.4);
  p.pipe([[px-11,.2,pz],[146,.2,pz],[146,.2,44]],.25,'#ffd23f',2);
  label(tags,'power',`Real field: ${Math.round(o.acres)} acres`,cx-24,12,pz+12,2.3)
 }
 if(d.store>0)for(let i=0;i<d.store;i++)cont(p,106+(i%4)*11,26+Math.floor(i/4)*6);
 if(d.backup==='batt')for(const z of [-32,-10,12]){   // a faint flow from the battery containers up and over to the switchgear
  const path=[[116,3.7,z],[116,10.8,z],[96,10.8,z],[96,10.8,-20],[90.5,10.8,-20],[90.5,7.2,-20]];
  p.pipe(path,.11,mat('power','#ffd23f',{opacity:.35,emissive:'#ffd23f',emissiveIntensity:.5,depthWrite:false}),2);b.flow('power',path,{c:'#ffe27a',n:7,pipe:.11,bend:2,v:()=>16})
 }
 if(d.reuse!=='none'){   // a heat pump skid in the yard, then a main buried at street level
  eq.box(-108,0,-45,12,6,5,'#b5651d',.4);eq.cyl(-108,6,-45,1.6,.6,'#9fb2ba');w.pipe([[-91,15,-40],[-91,15,-45],[-104,15,-45],[-104,6,-45]],.45,hot);
  const sch=d.reuse==='school',to=sch?[[-112,-.3,-45],[-131,-.3,-45],[-131,-.3,-64],[-240,-.3,-64],[-240,3,-64],[-243,3,-64]]:[[-112,-.3,-45],[-133,-.3,-45],[-133,-.3,70],[-156,-.3,70]];
  w.pipe(to,.55,hot,4);const flow=pts=>{if(o.reuse>1)b.flow('water',pts,{c:'#ffc58a',n:Math.round(clamp(pts.reduce((s,q,i)=>s+(i?Math.hypot(q[0]-pts[i-1][0],q[2]-pts[i-1][2]):0),0)/9,16,36)),pipe:.55,v:()=>10})};
  if(sch){   // on to the school's boiler, through a glowing heat exchanger
   const X=-248,Z=-64,out=[[X,6,Z],[X,17.5,Z],[-303,17.5,Z],[-303,17.5,-51],[-303,7.1,-51]],HOT=glow('water','#ffb27a','#ff7a30',2.3),COOL=glow('water','#a8e8ff','#36b8f0',1.8);
   eq.box(X,-.7,Z,16,.7,9,'#2a3d48',.3);eq.box(X,0,Z,12,5.2,5.2,'#8ea5b1',.5);for(let i=0;i<7;i++)eq.box(X-4.8+i*1.6,.4,Z+2.65,.5,4.2,.08,i<4?HOT:COOL);eq.box(X+3,5.2,Z,5,.5,5.6,'#5f7380');
   eq.box(X+6.5,0,Z,1.4,6.2,1.4,HOT);w.pipe(out,.5,hot,3);flow(to.concat([[X,3,Z]]));flow(out);
   label(tags,'water','Heat exchanger → school boiler',X,15,Z-8,2.4,'#ffb27a')
  }else{   // the end of the main: a valve pit and a capped stub "to 500 homes"
   const [x,z]=[-148,70];eq.box(x,-.9,z,9,1,9,'#26343d',.4);eq.box(x,.1,z,7,.35,7,'#3d5461');eq.rod(x,1.3,z,.9,.5,'#ff6b4f','y').rotation.set(0,0,0);eq.ring(x,1.6,z,1.5,.2,'#ff6b4f');eq.rod(x,.9,z,.15,2.2,'#9fb2ba','y').rotation.set(0,0,0);
   eq.rod(-156,.3,70,1.05,.6,'#b9cad4','x');flow(to);
   label(tags,'water','To 500 homes →',-182,9,70,2.4,'#ffb27a')
  }
  if(sch)label(tags,'water','Heat main to the school',-190,5,-64+10,2.2)
 }
 // Rings on the ground where the yard's sound falls to 55 and 45 dBA, soft inside with a thin edge. Six dB less each time the distance doubles.
 const near=M.SITE[d.site];
 [[55,'#ffb52e',0],[45,'#46e58c',1]].forEach(([L,c,i])=>{
  const r=clamp(near*Math.pow(10,(o.dbaHome-L)/20),12,2500),x=-110-clamp(r,50,74),z=i?22:-22;
  ringMat[L](v,r,-110,0);label(tags,'air',`${L} dBA`,x,9,z,2.6,c)
 });
 neighbor(v,d,tags)
}

/* ---------- power from far away, and the river ----------
   Each source in d.offsite is drawn once, far to the north of the data center, with a power line to the tie-in tower. They live in b.far, which is redrawn only when the far-away
   choices change, so moving other sliders stays quick. Rotors and the dots on the lines move from b.turn and b.tick, which the scene runs on the shared clock. */
const SPEC={wind:{sc:1,th:0,w:d=>(Math.ceil(clamp(Math.ceil(d.offsite.wind/5),1,10)/2)-1)*56+100},hydro:{sc:.9,th:0,w:()=>290},solar_far:{sc:1.05,th:PI/2,w:()=>260},nuclear:{sc:1,th:0,w:()=>240},smr:{sc:1.15,th:0,w:()=>160},geo:{sc:1.1,th:0,w:()=>180},gas:{sc:1.1,th:0,w:()=>190}};
const TALL={wind:125,nuclear:170,gas:125,hydro:70,geo:70,solar_far:40,smr:70},BAND=-385,GAP=26;
const tieOf=d=>d.scale==='block'?[-170,-92]:[190,-72],mwOf=(d,id)=>d.offsite[id]||0;
const farIds=d=>(d.scale==='garage'?[]:M.OFFSITE.filter(id=>mwOf(d,id)>0));
/** Where each plant stands: side by side in a row north of the town's last houses, packed together so the picture stays close. They only move when a source is switched on or off. */
function farLayout(d){
 const ids=farIds(d),out={},tot=ids.reduce((n,id)=>n+SPEC[id].w(d)+GAP,-GAP);let x=60-tot/2;
 for(const id of ids){const w=SPEC[id].w(d);out[id]={...SPEC[id],x:x+w/2,z:BAND,w};x+=w+GAP}
 return out}
/** The ground the plants cover, for framing: x0, x1, tallest, z0, z1 around the data center's origin. */
function farBox(d){
 const ids=farIds(d);if(!ids.length)return null;const L=farLayout(d),[tx,tz]=tieOf(d);let x0=tx,x1=tx;
 for(const id of ids){x0=Math.min(x0,L[id].x-L[id].w/2);x1=Math.max(x1,L[id].x+L[id].w/2)}
 return[x0,x1,Math.max(...ids.map(i=>TALL[i]*SPEC[i].sc)),BAND-75,tz]}
const mw1=v=>v<10&&v%1?v.toFixed(1):n0(v);
/** Water that moves along its length on the shared clock. One material for each kind, so the page keeps a few. */
const streams=new Map();
function stream(layer,kind){
 const key=layer+kind;let m=streams.get(key);if(m)return m;const SPEED={lake:.12,tail:.8,spill:2.6,river:1};
 m=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{uT:SystemKit.U.time,opacity:{value:1},cool:{value:new T.Color('#1d73ad')},lite:{value:new T.Color('#9fe0ff')},warm:{value:new T.Color('#ffa24f')},speed:{value:SPEED[kind]??1},heat:{value:0},x0:{value:0}},
  vertexShader:'varying vec2 q;varying float vx;void main(){q=uv;vx=position.x;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`uniform float uT,opacity,speed,heat,x0;uniform vec3 cool,lite,warm;varying vec2 q;varying float vx;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+1.),f.x),f.y);}
void main(){vec2 p=vec2(q.x-uT*speed,q.y*6.);float s=n(p*vec2(.9,1.))*.6+n(p*vec2(2.4,3.2)+7.)*.4,r=smoothstep(.55,.8,s);
 vec3 c=mix(cool,lite,r*.5+s*.18);float e=smoothstep(0.,.1,q.y)*smoothstep(1.,.9,q.y);
 float hot=heat*step(x0,vx)*exp(-(vx-x0)/120.)*(1.-q.y*.6)*smoothstep(0.,10.,vx-x0);hot=smoothstep(.12,.55,hot);c=mix(c,warm*(.75+.5*r),clamp(hot,0.,.95));c+=lite*r*.22;
 gl_FragColor=vec4(c*1.15,(.8+.18*r)*e*opacity);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`});
 m.onBeforeRender=()=>{m.uniforms.opacity.value=m.opacity;m.uniformsNeedUpdate=true};
 m.userData={layer,full:.92,depth:false};(byLayer[layer]||(byLayer[layer]=[])).push(m);streams.set(key,m);return m}
/** A flat strip of water through points [x, z], with width w and the length along it in the texture. */
function ribbon(g,pts,w,y,m,order=2){
 const pos=[],uv=[],idx=[];let acc=0;
 pts.forEach((p,i)=>{const a=pts[Math.max(0,i-1)],c=pts[Math.min(pts.length-1,i+1)],dx=c[0]-a[0],dz=c[1]-a[1],L=Math.hypot(dx,dz)||1,nx=-dz/L,nz=dx/L,hw=(Array.isArray(w)?w[i]:w)/2;
  if(i)acc+=Math.hypot(p[0]-pts[i-1][0],p[1]-pts[i-1][1]);pos.push(p[0]+nx*hw,y,p[1]+nz*hw,p[0]-nx*hw,y,p[1]-nz*hw);uv.push(acc/60,0,acc/60,1);
  if(i){const k=(i-1)*2;idx.push(k,k+2,k+1,k+1,k+2,k+3)}});
 const r=new T.BufferGeometry();r.setAttribute('position',new T.Float32BufferAttribute(pos,3));r.setAttribute('uv',new T.Float32BufferAttribute(uv,2));r.setIndex(idx);
 const o=new T.Mesh(r,m);o.renderOrder=order;o.frustumCulled=false;o.userData={keep:true,own:true};g.add(o);return o}
/** A sheet of water for a lake or a spillway, w long and d wide, sloping down toward +x by an angle. */
function sheet(g,x,y,z,w,d,m,slope=0,order=2){
 const h=new T.Group(),p=new T.PlaneGeometry(1,1),u=p.attributes.uv;for(let i=0;i<u.count;i++)u.setX(i,u.getX(i)*w/60);
 const o=new T.Mesh(p,m);o.scale.set(w,d,1);o.rotation.x=-PI/2;o.renderOrder=order;o.frustumCulled=false;o.userData.own=true;h.add(o);h.position.set(x,y,z);h.rotation.z=-slope;h.userData.keep=true;g.add(h);return h}

/** One shared way to bring power in: poles, a glowing line with a little sag, and dots that run toward the tie-in tower. Call it with the data center's b, a group, and two points [x, y, z]. */
function powerLine(b,g,a,c,{n:dots=0}={}){
 const L=Math.hypot(c[0]-a[0],c[2]-a[2]),spans=Math.max(2,Math.round(L/80)),poles=[],arms=[],pts=[],H=30;
 for(let i=0;i<=spans;i++){
  const t=i/spans,x=a[0]+(c[0]-a[0])*t,z=a[2]+(c[2]-a[2])*t,top=i===0?a[1]:i===spans?c[1]:H;
  if(i&&i<spans){poles.push([x,-1+(top+1)/2,z,0,1,top+1,1]);arms.push([x,top-1.2,z,Math.atan2(c[0]-a[0],c[2]-a[2]),1,1,1])}
  pts.push(V3(x,top,z));
  if(i<spans){const t2=(i+1)/spans,x2=a[0]+(c[0]-a[0])*t2,z2=a[2]+(c[2]-a[2])*t2,top2=i+1===spans?c[1]:H;for(let j=1;j<=5;j++){const u=j/6;pts.push(V3(x+(x2-x)*u,top+(top2-top)*u-3.2*4*u*(1-u),z+(z2-z)*u))}}
 }
 many(g,geo('CylinderGeometry',.5,.85,1,6),mat('power','#4a5f6b',{roughness:.7}),poles);
 many(g,geo('BoxGeometry',9,.7,.7),mat('power','#4a5f6b',{roughness:.7}),arms);
 const curve=new T.CatmullRomCurve3(pts,false,'catmullrom',.1),tube=new T.Mesh(new T.TubeGeometry(curve,pts.length*2,.55,5,false),mat('power','#ffd23f',{emissive:'#ffcf3a',emissiveIntensity:1.5,roughness:.4}));g.add(tube);
 // Dots: each one rides the line toward the tie-in tower.
 const N=dots||Math.round(clamp(L/22,10,40)),dm=new T.InstancedMesh(geo('SphereGeometry',.5,6,6),mat('power','#ffffff',{basic:1,toneMapped:false}),N),pp=curve.getSpacedPoints(120),M4=new T.Matrix4(),col=new T.Color('#ffe27a').multiplyScalar(3.4);
 dm.frustumCulled=false;dm.renderOrder=3;dm.userData={keep:true,own:true};for(let i=0;i<N;i++)dm.setColorAt(i,col);g.add(dm);
 b.tick.push(t=>{for(let i=0;i<N;i++){const u=(i/N+t*38/L)%1,k=u*(pp.length-1),j=Math.floor(k),p=pp[j],q=pp[Math.min(j+1,pp.length-1)],f=k-j,e=clamp(Math.min(u,1-u)*10,0,1)*3.2;M4.makeScale(e,e,e).setPosition(p.x+(q.x-p.x)*f,p.y+(q.y-p.y)*f+.2,p.z+(q.z-p.z)*f);dm.setMatrixAt(i,M4)}dm.instanceMatrix.needsUpdate=true})
}
/** The tie-in tower at the data center: a gantry, a transformer and a fence, where every line ends. */
function tieIn(g,[x,z]){
 const k=kit(g,'power'),M2=mat('power','#8aa0ab',{roughness:.5,metalness:.5});
 k.box(x,-1,z,34,.5,24,'#26363f',.3);
 for(const q of [-13,13]){k.box(x+q,0,z,1.6,46,1.6,'#6f8793',.4);k.box(x+q,10,z,2.6,.5,2.6,'#6f8793');k.box(x+q,24,z,2.6,.5,2.6,'#6f8793')}
 k.box(x,40,z,32,1.2,1.6,'#6f8793',.4);for(const q of [-9,0,9])k.rod(x+q,36.5,z,.5,6,'#c9d6de','y').rotation.set(0,0,0);
 for(const q of [-8,8]){k.box(x+q,0,z+6,6,7,4,'#9aa9b2',.5);k.box(x+q,7,z+6,5,.8,3,'#5f7380')}
 for(const [a,w,d] of [[z-12,34,.3],[z+12,34,.3]])k.box(x,0,a,w,3,d,'#8fa5b1',.2)
 for(const [a,w,d] of [[x-17,.3,24],[x+17,.3,24]])k.box(a,0,z,w,3,d,'#8fa5b1',.2)
}
/** A cylinder-shaped dome: a short drum and a half sphere. */
const dome=(k,x,z,r,h,m)=>{k.cyl(x,0,z,r,h,m,r,28);const o=k.put(geo('SphereGeometry',r,28,12,0,PI*2,0,PI/2),m,x,h,z);return o};
const BLADE=(()=>{let g;return()=>g||(g=(()=>{const sh=new T.Shape();sh.moveTo(-1.9,0);sh.lineTo(1.7,0);sh.lineTo(.5,43);sh.lineTo(-.2,43);sh.closePath();return new T.ExtrudeGeometry(sh,{depth:.7,bevelEnabled:false}).translate(0,0,-.35)})())})();
const WIN=()=>glow('power','#ffe2a8','#ffc67a',2.6),RED=()=>glow('power','#ff8a7a','#ff3a2a',3.2);
/** A row of lit windows along a wall facing +z, and a red light for anything tall. */
const windows=(k,x0,x1,y,z,h=3,step=7)=>{for(let x=x0;x<=x1;x+=step)k.box(x,y,z+.05,3.6,h,.12,WIN())};
const beacon=(k,x,y,z)=>k.box(x,y,z,1.5,1.5,1.5,RED());
/** One plant, drawn around its own origin. Returns where the line leaves it and how high to float the label. */
const PLANT={
 solar_far(b,g,d,m){
  const rows=clamp(Math.round(m/120*16),2,16),cols=10,list=[],posts=[],k=kit(g,'power'),sx=2.1;
  for(let i=0;i<rows;i++)for(let j=0;j<cols;j++){const x=-rows*5+i*10,z=-cols*18+j*34;list.push([x,0,z,0,sx*.9,sx,sx*.9]);posts.push([x,1,z+14,0,1,2,1],[x,1,z-14,0,1,2,1])}
  k.box(0,-1.2,0,rows*10+16,.3,cols*34+16,'#1d2c28');
  many(g,panel(),mat('power','#1b3f73',{roughness:.16,metalness:.75,emissive:'#0f3a78',emissiveIntensity:.5,move:'glint'}),list);many(g,frame(),mat('power','#9fb2ba',{roughness:.4,metalness:.7}),list);
  many(g,geo('BoxGeometry',.5,2.4,.5),mat('power','#52646f'),posts);
  const px=rows*5+16;k.box(px,-.6,0,22,.7,34,'#3a4d59',.3);for(let i=-1;i<=1;i++){k.box(px,0,i*10,5,6,3.4,'#c9d6de',.4);k.box(px,4,i*10+1.8,3,.5,.06,glow('power','#9dffc4','#3dff9a',2.4))}
  k.box(px+9,0,0,4,7,4,'#7e949f',.4);
  return{port:[px+9,14,0],top:46}},
 wind(b,g,d,m){
  const n=clamp(Math.ceil(m/5),1,10),per=Math.ceil(n/2),tw=[],nac=[],sp=56,H=94,bm=mat('power','#eef3f6',{roughness:.4}),W=(per-1)*sp+100;
  kit(g,'town').put(geo('IcosahedronGeometry',1,2),mat('town','#1c3b35',{roughness:1,flatShading:true}),0,-1,0).scale.set(W*.62,16,86);
  for(let i=0;i<n;i++){
   const r=i%2,c=Math.floor(i/2),x=-(per-1)*sp/2+c*sp+r*sp*.3,z=(r?26:-22)+Math.sin(c*1.7)*6;tw.push([x,0,z]);nac.push([x,H,z,.5]);
   const yaw=new T.Group(),rot=new T.Group();yaw.position.set(x,H,z);yaw.rotation.y=.5;rot.position.set(0,0,10);rot.userData.keep=true;yaw.userData.keep=true;
   for(let j=0;j<3;j++){const f=new T.Group(),bl=new T.Mesh(BLADE(),bm);bl.position.y=3;f.add(bl);f.rotation.z=j*2*PI/3;rot.add(f)}
   const hub=new T.Mesh(geo('SphereGeometry',3.4,10,8),bm);rot.add(hub);rot.rotation.z=i*1.1;yaw.add(rot);g.add(yaw);b.turn.push({o:rot,rate:.8+(i%3)*.1,axis:'z'})}
  many(g,new T.CylinderGeometry(1.6,2.7,H,10).translate(0,H/2,0),mat('power','#e6edf1',{roughness:.5}),tw);
  many(g,geo('BoxGeometry',6,6,17),mat('power','#d3dde3',{roughness:.5}),nac);many(g,geo('BoxGeometry',1.4,1.4,1.4),RED(),nac.map(q=>[q[0],H+4.4,q[2]-5]));
  const k=kit(g,'power');k.box(W/2+24,0,0,22,.5,26,'#26363f',.3);k.box(W/2+24,0,0,5,8,4,'#9aa9b2',.5);k.pipe([[-W/2+18,.5,4],[W/2+20,.5,4]],.3,'#ffd23f',2);
  return{port:[W/2+24,16,0],top:H+44}},
 geo(b,g,d,m){
  const k=kit(g,'power'),p=kit(g,'water'),n=clamp(Math.ceil(m/20),1,4),puffs=[];
  k.box(0,-1,0,150,.4,104,'#1d2c28');k.box(-18,0,6,58,18,26,'#9eb1ba',.4);k.box(-18,18,6,60,2.2,28,'#4d6676',.4);k.box(-4,18,6,1,1,1,'#9eb1ba');
  for(let i=0;i<n;i++){const x=22+i*17;k.cyl(x,0,-26,6.4,24,'#cfd9de',5.2);k.cyl(x,24,-26,5.2,2,'#7e949f',5.6);k.box(x,0,-42,12,5,4,'#7e949f',.4);puffs.push([x,26,-26,15,66,8,.85])}
  for(const q of [-1,1])k.box(-18+q*17,18.5,6,14,4.4,10,'#7e949f',.4);
  // The pipe field: wellheads on the hill, silver insulated lines to the plant.
  const heads=[[-62,-34],[-86,14],[-60,44],[-100,-22],[-92,40]];
  for(const [x,z] of heads){k.cyl(x,0,z,1.8,3.2,'#d8e0e5',1.2);k.box(x,3,z,2.4,1.2,2.4,'#ff8a3a');p.pipe([[x,2.2,z],[-52,2.2,z],[-52,2.2,6],[-47,2.2,6]],.85,mat('water','#d4dde2',{metalness:.7,roughness:.35}),4);puffs.push([x,3.4,z,5,16,6,.55])}
  g.add(vapor('power',puffs,22));
  k.box(30,0,26,24,8,14,'#9aa9b2',.4);k.box(46,0,26,5,7,5,'#c9d6de',.4);
  windows(k,-40,2,10,19);beacon(k,22,27,-26);
  return{port:[44,16,38],top:72,turb:0}},
 nuclear(b,g,d,m){
  const k=kit(g,'power'),C0=mat('power','#c8d2d8',{roughness:.7}),puffs=[],tw=m>=30?2:1;
  k.box(0,-1,0,230,.4,130,'#1d2c28');
  // The cooling towers: a hyperbola turned about its axis.
  const prof=[];for(let i=0;i<=16;i++){const y=i/16*130,r=Math.sqrt(27.5**2+.0935*(y-95)**2);prof.push(new T.Vector2(r,y))}
  const lathe=new T.LatheGeometry(prof,40);
  for(let i=0;i<tw;i++){const x=-70-i*58,z=i?-34:0;const o=new T.Mesh(lathe,mat('power','#d6dde1',{roughness:.8,side:T.DoubleSide}));o.position.set(x,0,z);g.add(o);k.ring(x,130,z,29.5,.7,'#8da2ad');puffs.push([x,128,z,52,130,7.5,1])}
  // Containment and the turbine hall.
  dome(k,20,-8,19,40,C0);k.cyl(20,0,-8,19.8,3,'#8da2ad');k.box(42,0,-8,24,20,30,'#9eb1ba',.4);k.box(-4,0,34,80,24,28,'#a9b9c2',.4);k.box(-4,24,34,82,2,30,'#4d6676',.4);k.cyl(-24,24,34,2.6,16,'#7e949f');
  for(const q of [-1,1])k.cyl(60,0,q*20,3.4,28,'#d6dde1');
  k.box(86,0,22,30,.5,34,'#26363f',.3);for(let i=0;i<3;i++){k.box(80+i*8,0,14,5,8,4,'#9aa9b2',.5);k.box(80+i*8,0,30,5,8,4,'#9aa9b2',.5)}
  g.add(vapor('power',puffs,40));
  windows(k,-36,28,12,48);beacon(k,-70,131,0);
  return{port:[92,18,22],top:150}},
 smr(b,g,d,m){
  const k=kit(g,'power'),C0=mat('power','#cfd8dd',{roughness:.7}),n=clamp(Math.ceil(m/12),1,5),puffs=[];
  k.box(0,-1,0,130,.4,80,'#1d2c28');
  for(let i=0;i<n;i++){const x=-44+i*20;dome(k,x,-6,7.6,22,C0);k.cyl(x,0,-6,8.1,2,'#8da2ad')}
  k.box(0,0,22,100,14,22,'#a9b9c2',.4);k.box(0,14,22,102,1.6,24,'#4d6676',.4);
  const prof=[];for(let i=0;i<=12;i++){const y=i/12*52,r=Math.sqrt(11**2+.0935*(y-38)**2*.62);prof.push(new T.Vector2(r,y))}
  const o=new T.Mesh(new T.LatheGeometry(prof,28),mat('power','#d6dde1',{roughness:.8,side:T.DoubleSide}));o.position.set(-66,0,22);g.add(o);puffs.push([-66,50,22,22,52,6,.9]);g.add(vapor('power',puffs,30));
  k.box(62,0,22,24,.5,28,'#26363f',.3);k.box(62,0,22,5,7,4,'#9aa9b2',.5);
  windows(k,-40,40,7,33,2.4,8);beacon(k,-66,53,22);
  return{port:[66,16,22],top:70}},
 hydro(b,g,d,m){
  const k=kit(g,'power'),K=kit(g,'town'),H=mat('town','#1e4038',{roughness:1,flatShading:true}),s=clamp(.8+m/150,.8,1.15),dam=mat('power','#c8d2d8',{roughness:.8}),tailW=stream('water','tail'),lake=stream('water','lake');
  // The valley: two hills, a lake behind the wall, and a river below it.
  for(const q of [-1,1])K.put(geo('IcosahedronGeometry',1,2),H,-20,-4,q*128).scale.set(140,64,58);
  K.put(geo('IcosahedronGeometry',1,2),H,-150,-8,0).scale.set(50,26,150);
  sheet(g,-85,39*s,0,140,200,lake);
  // A curved wall of concrete across the valley, with three gates and the white water that spills through them.
  const seg=11,Lw=170;for(let i=0;i<seg;i++){const z=-Lw/2+(i+.5)*Lw/seg,o=new T.Mesh(geo('BoxGeometry',14,44*s,Lw/seg+.8),dam);o.position.set(-14*(1-(z/(Lw/2))**2),22*s,z);o.rotation.y=Math.atan(28*z/(Lw/2)**2);g.add(o)}
  k.box(-14,44*s,0,3,1.2,Lw-8,'#6f8793',.3);
  for(const z of [-18,0,18])k.box(-6.4,28*s,z,1.6,10*s,9,'#33495a',.4);
  sheet(g,10,17*s,0,2*Math.hypot(30,34*s)/2,36,stream('water','spill'),Math.atan2(34*s,30),3);
  const pow=kit(g,'power');pow.box(34,0,-34,38,16,22,'#a9b9c2',.4);pow.box(34,16,-34,40,1.6,24,'#4d6676',.4);
  for(const z of [-40,-34,-28])k.pipe([[-8,36*s,z],[10,32*s,z],[22,10,z],[30,8,z]],1.8,mat('power','#7e949f',{metalness:.6}),4);
  ribbon(g,[[14,0],[50,0],[90,8],[130,-2]],[22,34,30,28],-.9,tailW);
  pow.box(76,0,-52,26,.5,30,'#26363f',.3);pow.box(76,0,-52,5,8,4,'#9aa9b2',.5);
  windows(k,22,46,8,-22.9,3,8);for(let z=-76;z<=76;z+=19)beacon(k,-14-14*(1-(z/85)**2),44.8*s,z);
  return{port:[76,16,-52],top:80}},
 gas(b,g,d,m){
  const k=kit(g,'power'),puffs=[];
  k.box(0,-1,0,170,.4,100,'#1d2c28');
  k.box(-20,0,0,70,22,26,'#a9b9c2',.4);k.box(-20,22,0,72,2,28,'#4d6676',.4);for(const x of [-40,-20,0])k.cyl(x,24,-4,3.6,9,'#7e949f');
  k.box(26,0,0,28,36,16,'#8aa0ab',.4);k.cyl(48,0,0,4.6,112,'#c4cfd6',3.2);k.ring(48,112,0,3.4,.5,'#ff6b4f');puffs.push([48,114,0,10,60,8,.26]);g.add(vapor('power',puffs,22));
  for(const z of [-34,-12])k.cyl(-60,0,z,13,20,'#cfd9de',13);k.pipe([[-90,.6,-34],[-72,.6,-34],[-72,.6,-12],[-60,.6,-12]],1,mat('power','#ffb04a',{metalness:.4}),4);
  k.box(66,0,26,28,.5,34,'#26363f',.3);k.box(66,0,26,5,8,4,'#9aa9b2',.5);
  windows(k,-52,10,11,13);beacon(k,48,115,0);
  return{port:[70,16,26],top:120}}};
/** Draw the far-away sources for this design. Redrawn only when they change. */
function farWorld(b,d){
 const key=JSON.stringify([d.scale,d.offsite]);if(b.farKey===key)return;b.farKey=key;
 if(b.far){b.root.remove(b.far);b.far.traverse(o=>{if(o.userData.own)o.geometry.dispose()})}
 b.turn=[];b.tick=[];b.far=null;b.farPins={};
 const ids=farIds(d);if(!ids.length)return;const L=farLayout(d);
 const far=b.far=new T.Group(),tie=tieOf(d),blk=d.scale==='block',top=[tie[0],blk?40:44,tie[1]],tg=new T.Group(),lines=new T.Group();b.root.add(far);far.add(tg,lines);tieIn(tg,tie);bake(tg);
 if(blk){const p=kit(tg,'power');p.pipe([[tie[0],3,tie[1]+6],[tie[0],3,-71]],.3,'#ffd23f',2)}
 ids.forEach((id,i)=>{
  const {x,z,sc,th}=L[id],pg=new T.Group();pg.position.set(x,0,z);pg.scale.setScalar(sc);pg.rotation.y=th;far.add(pg);const m=mwOf(d,id),r=PLANT[id](b,pg,d,m),acres=m*M.SOURCES.find(q=>q.id===id).acres;bake(pg);
  label(pg,'power',`${X_NAME[id]} · ${mw1(m)} MW · ${acres<10?acres.toFixed(1):n0(acres)} acres`,0,r.top+14,0,5/sc);b.farPins[id]=[x,r.top*sc*.5,z];
  const [px,py,pz]=r.port,c=Math.cos(th),s=Math.sin(th);
  powerLine(b,lines,[x+sc*(px*c+pz*s),py*sc,z+sc*(-px*s+pz*c)],[top[0]+(i-ids.length/2)*2.4,top[1]-1,top[2]+7])
 });
 bake(lines)
}
const X_NAME={solar_far:'Solar farm',wind:'Wind farm',geo:'Geothermal plant',nuclear:'Nuclear plant',smr:'Small reactors',hydro:'Hydro dam',gas:'Gas plant'};

/* ---------- the river: a channel along the site, an intake, a pump house and an outfall ---------- */
/** The bank walls and a portal where the water goes under the road. */
function portal(k,x,z,turn){
 const a=turn?[0,1]:[1,0];   // which way the water runs: along x or along z
 k.box(x,-1,z,turn?26:7,6.4,turn?7:26,'#9aa9b2',.4);k.box(x,-.6,z,turn?18:7.2,4.2,turn?7.2:18,'#05090c')
}
function riverWorld(b,d){
 const on=d.reject==='river'&&d.scale!=='garage',key=JSON.stringify([on,d.scale,d.rise]);if(b.rivKey===key)return;b.rivKey=key;
 if(b.riv){b.root.remove(b.riv);b.riv.traverse(o=>{if(o.userData.own)o.geometry.dispose()})}b.riv=null;b.riverAt=null;b.riverPath=null;if(!on)return;
 const g=b.riv=new T.Group(),k=kit(g,'town'),eq=kit(g,'equip'),w=kit(g,'water'),m=stream('water','river'),blk=d.scale==='block';b.root.add(g);
 m.uniforms.heat.value=clamp(d.rise/10,.25,1);
 // Along the south edge of the hall's block, in front of its parking, or down the east side of the module's lot. It passes under the roads at both ends.
 const WID=22,BK=WID/2+2.4,A=blk?[-92,-94]:[-118,156],Z=blk?[-92,104]:[230,156],N=26,pts=[],lenx=Z[0]-A[0],lenz=Z[1]-A[1],cx=(A[0]+Z[0])/2,cz=(A[1]+Z[1])/2;
 for(let i=0;i<=N;i++){const t=i/N,s=Math.sin(t*PI*3)*2.4;pts.push(blk?[A[0]+s,A[1]+lenz*t]:[A[0]+lenx*t,A[1]+s])}
 const xo=blk?0:-34;m.uniforms.x0.value=blk?-9999:xo;
 k.box(blk?cx:cx,-1.34,blk?cz:cz,blk?WID+16:lenx+4,.2,blk?lenz+4:WID+16,mat('town','#17362f',{roughness:1}));
 ribbon(g,pts,WID,-.95,m);
 for(const q of [-1,1]){const x=blk?cx+q*BK:cx,z=blk?cz:cz+q*BK;k.box(x,-1,z,blk?1.6:lenx,2.4,blk?lenz:1.6,'#8fa5b1',.25)}
 if(blk){portal(k,-92,A[1]-1,true);portal(k,-92,Z[1]+1,true)}else{portal(k,A[0]-2,A[1],false);portal(k,Z[0]+2,Z[1],false)}
 // The pump house, with a stack and lit windows on the side that faces you.
 const [px,pz]=blk?[-108,-4]:[-104,126];
 eq.box(px,-1,pz,26,.5,16,'#2a3d48',.3);eq.box(px,0,pz,20,10,11,'#8ea5b1',.5);eq.box(px,10,pz,21,1.4,12,'#4d6676',.4);for(const q of [-6,0,6])eq.box(px+q,3,pz+5.55,3.4,3.6,.1,glow('equip','#63f0ff','#36dcf4',1.2));
 for(const q of [-5,5])eq.rod(px+q,12,pz,1.4,4,'#9db4bb','y');
 // The intake on the bank upstream of the outfall.
 const ix=blk?-92:-110,iz=blk?-60:A[1]-BK+1,ox=blk?-92:xo,oz=blk?20:A[1]-BK+1,pt=blk?1:-1;
 for(const [x,z] of [[ix,iz],[ox,oz]]){eq.box(x,-1,z,blk?5:8,3.4,blk?8:5,'#b9cad4',.35)}
 for(let i=0;i<5;i++)eq.box(blk?ix-pt*3:ix-3+i*1.5,.6,blk?iz-3+i*1.5:iz-pt*2.8,blk?.15:.2,2.6,blk?.2:.15,'#2c3c47');
 eq.rod(blk?ox-3:ox,1.2,blk?oz:oz-2.8,1,.8,'#d6a46e',blk?'x':'z');
 // Pipes: river in, warm water out. The header's ends at the hall are the same in every design.
 const cws='#25b57a',cwr='#ff9d5c';
 const sup=blk?[[ix,.2,iz],[ix,.2,pz-4],[px+10.6,.2,pz-4],[px+10.6,4,pz-4]]:[[ix,.2,iz],[ix,.2,pz+9],[px-6,4,pz+9],[px-6,4,pz+5.6],[px-8,8,pz-5.6],[px-8,12,pz-12],[-91,15,pz-14],[-91,15,40]];
 const back=blk?[[px+10.6,3,pz+4],[px+14,.2,pz+4],[ox,.2,pz+4],[ox,.2,oz]]:[[-79,15,40],[-79,15,pz-18],[-60,6,pz-16],[ox,.2,pz+8],[ox,.2,oz]];
 w.pipe(sup,.7,cws,2);w.pipe(back,.7,cwr,2);
 if(blk){w.pipe([[px-9,.2,pz+2],[-186,.2,pz+2],[-186,.2,-56],[-186,3,-60]],.8,cws,3);w.pipe([[px-9,.2,pz+6],[-183,.2,pz+6],[-183,.2,-56],[-183,3,-60]],.8,cwr,3)}
 b.riverAt={pump:[px,12,pz],blk};b.riverPath={sup,back};
 label(g,'water','Pump house',px+(blk?-4:36),blk?26:14,pz+(blk?0:-2),1.8,'#9fe0ff');label(g,'water',`Outfall · ${d.rise}°F warmer`,ox+(blk?0:42),14,oz-(blk?0:8),1.8,'#ffb27a');
 bake(g)
}
/** The dots in the river pipes move with the design, so they are made again with each redraw of the hall. */
function riverFlows(b,d,o){
 if(!b.riverPath)return;const v=()=>o.tons>1?8+o.riverGpm/2600:0,P=b.riverPath;
 b.flow('water',P.sup,{c:'#54eaa6',n:Math.round(clamp(P.sup.length*5,12,26)),pipe:.7,bend:2,v});b.flow('water',P.back,{c:'#ffc58a',n:14,pipe:.7,bend:2,v})
}
const joinFar=(v,f)=>[Math.min(v[0],f[0]),Math.max(v[1],f[1]),v[2],Math.max(v[3],Math.min(f[2],110)),Math.min(v[4],f[3]),Math.max(v[5],f[4])];
/* ---------- a rack in a garage, and a module next to the school ----------
   Both replace the hall: the hall's building is hidden and the lot is drawn again at the size of a house or a shipping container. */
const BLK=[-190,-66],n0=v=>Math.round(v).toLocaleString('en-US'),GAR={unit:[-26,5],tank:[-26,18.5],win:[-56,5],roof:[8,17]},TILT=Math.atan2(8,17);
const pane=(c='#ffe0a8',k=1.9)=>{const m=mat('town',c,{basic:1});if(!m.userData.hot){m.color.multiplyScalar(k);m.userData.hot=1}return m};
const slab=(()=>{let g;return()=>g||(g=new T.BoxGeometry(3.7,.14,5).rotateX(TILT))})(),slabFrame=(()=>{let g;return()=>g||(g=new T.BoxGeometry(3.95,.1,5.25).rotateX(TILT))})();
const BOX1=()=>geo('BoxGeometry',1,1,1);
/** A town house: walls, gable roof and lit windows on the faces the camera sees. */
function townHouse(v,x,z,w,d,wall,roof,front,side){
 many(v,BOX1(),mat('town',wall),[[x,3.5,z,0,w,9,d]]);many(v,home(),mat('town',roof),[[x,8,z,0,w+3,8,d+4]]);
 const P=pane(),win=[];for(const q of front)win.push([x+q,4,z+d/2+.1,0,4,3.4,1]);for(const q of side)win.push([x+w/2+.1,4,z+q,PI/2,4,3.4,1]);
 many(v,geo('BoxGeometry',1,1,.2),P,win).castShadow=false
}
/** Round trees, the same as the town's. */
function trees(v,list){
 const crown=leafy(7,2);crown.scale(1,1.25,1);crown.translate(0,11,0);
 many(v,crown,mat('town','#235650',{roughness:.95,flatShading:true,move:'tree'}),list);many(v,new T.CylinderGeometry(.6,.9,6,6).translate(0,1.6,0),mat('town','#3d3a38'),list)
}
/** Translucent panels with glowing rims, like the sound wall. */
const glass=(op=.2)=>mat('shell','#7fd0e8',{opacity:op,emissive:'#2c7391',emissiveIntensity:.8,roughness:.15,metalness:.4,depthWrite:false}),RIM=()=>mat('shell','#9cc4d6',{emissive:'#5fb7d9',emissiveIntensity:.9});
function garage(b,d,o){
 const v=b.vars,eq=kit(v,'equip'),a=kit(v,'air'),w=kit(v,'water'),rf=kit(v,'refrig'),p=kit(v,'power'),sh=kit(v,'shell'),tw=kit(v,'town'),tags=b.tags=new T.Group(),evap=d.reject==='evap',warm='#ffd9a0',[ux,uz]=GAR.unit,[tx,tz]=GAR.tank,hot='#ff8a3a';
 v.add(tags);
 // The lot: lawn, a driveway, our house with its garage, and the neighbor's house to the west.
 tw.box(-18,-1.36,10,188,.3,100,mat('town','#17362f',{roughness:1}));tw.box(-9,-1.3,40,27,.3,40,'#1d2f3b');tw.box(-9,-1.25,58,30,.3,3,'#3a4d59');tw.box(30,-1.28,24,3.4,.3,12,'#3a4d59');
 townHouse(v,30,0,52,30,'#7a9bb0','#34506a',[12,24,38,49],[-6,6]);tw.box(31,0,15.12,4,6.4,.3,'#243847');tw.box(47,8.5,-6,3,10,3,'#5a463e');
 townHouse(v,-78,0,44,28,'#58788e','#2f4a5e',[-12,0,12],[-6]);
 trees(v,[[-45,-1,-27,1,.9,1,.9],[18,-1,-30,2,1,1.1,1],[68,-1,-24,3,.95,1,.95],[75,-1,24,4,.9,1,.9],[-104,-1,22,5,1,1.1,1],[-108,-1,-24,6,.9,1,.9],[-48,-1,36,7,.8,.9,.8]]);
 // The garage: a slab, translucent walls and roof, an open front with the door rolled up.
 sh.box(-9,-1,0,27,1,31,mat('shell','#2a3d48',{emissive:'#ffcf8a',emissiveIntensity:.1}),.3);
 const P=glass(),R=RIM();
 sh.box(-9,0,-15,26,9,.3,P,.4);sh.box(-22,0,0,.3,9,30,P,.4);sh.box(-22,8.7,0,.5,.4,30.4,R);sh.box(-9,8.7,-15,26.4,.4,.5,R);
 for(const x of [-21.4,3.4])sh.box(x,0,15,1.4,9,1,'#6f8fa3',.3);sh.box(-9,7.2,15,24,1.8,1,'#6f8fa3',.3);sh.box(-9,6.7,14.2,22.4,.45,1.6,'#9fb2ba',.4);
 many(v,home(),mat('shell','#7fd0e8',{opacity:.06,emissive:'#2c7391',emissiveIntensity:.35,roughness:.2,depthWrite:false,side:T.DoubleSide}),[[-9,8,0,0,29,8,34]]).castShadow=false;
 for(const z of [-17,17])sh.box(-9,7.8,z,29,.3,.4,R);sh.box(-9,15.8,0,29,.3,.4,R);
 // Inside: the racks, 1 to 3 as the load grows, with blinking lights; the panel, a bench and shelves.
 // Standing just inside the open door, facing it: each rack has a front door of glowing server faces, a cable tray on top and warm air behind.
 const nr=Math.min(3,Math.ceil(d.it/3.4)),RZ=5,racks=[],cells=[],doors=[],trim=[],spill=[];
 for(let i=0;i<nr;i++){const x=-16+i*3.4;racks.push([x,3.5,RZ]);doors.push([x,3.45,RZ+1.83,0,2.2,6.5,.08]);for(let j=0;j<15;j++)for(const c of [-.5,.5])cells.push([x+c,.55+j*.4,RZ+1.9,0,.82,.26,.05]);trim.push([x,7.35,RZ,0,2.2,.3,.9]);spill.push([x,.04,RZ+3.4,0,2.8,.05,4.6])}
 many(v,BOX1(),mat('racks','#46606f',{roughness:.35,metalness:.4}),racks.map(q=>[q[0],q[1],q[2],0,2.45,7,3.6]));many(v,BOX1(),mat('racks','#0d161c',{roughness:.5,metalness:.3}),doors);
 many(v,BOX1(),mat('racks','#63f0ff',{emissive:'#2fd8f4',emissiveIntensity:5,move:'led'}),cells).castShadow=false;
 many(v,BOX1(),mat('racks','#63f0ff',{opacity:.28,emissive:'#2fd8f4',emissiveIntensity:1.4,depthWrite:false}),spill).castShadow=false;
 const tw0=-16-1.4,tw1=-16+(nr-1)*3.4+1.4,tl=tw1-tw0;many(v,BOX1(),mat('racks','#9aa9b3',{roughness:.5,metalness:.6}),[[(tw0+tw1)/2,7.55,RZ,0,tl,.14,1.1],[(tw0+tw1)/2,7.8,RZ-.5,0,tl,.4,.1],[(tw0+tw1)/2,7.8,RZ+.5,0,tl,.4,.1]]);
 many(v,BOX1(),mat('racks','#ffb066',{opacity:.3,emissive:'#ff8a3a',emissiveIntensity:1.6,depthWrite:false,roughness:.4}),[[(tw0+tw1)/2,3.5,RZ-2.2,0,tl+1,6.8,.3]]).castShadow=false;
 eq.box(-4,0,-13.6,7,3,2.2,'#6d5a50',.3);eq.box(-4,3,-13.6,7.4,.3,2.6,'#8d7257');eq.box(-19.5,0,-9,2,5,.9,'#6d5a50',.2);eq.box(-19.5,2.5,-9,2,.2,.9,'#8d7257');eq.box(-19.5,0,-3,2,5,.9,'#6d5a50',.2);
 const wire=mat('power','#ffd23f',{emissive:'#ffd23f',emissiveIntensity:.6});
 p.box(1.6,2.6,-14.5,3.2,4.4,.6,'#aeb9c0',.4);p.box(1.6,4.5,-14.15,2.2,2.2,.08,'#7e949f');for(let i=0;i<6;i++)p.box(.6+(i%2)*2,2.9+Math.floor(i/2)*.55,-14.12,.7,.3,.06,i===5&&d.circuit==='120-15'&&o.kw*1000>o.circuitW?glow('power','#ff8a6a','#ff4a2a',2.4):glow('power','#9dffc4','#3dff9a',2));
 const feed=[[1.6,2.4,-14],[1.6,.5,-13.9],[-7.6,.5,-13.9],[-7.6,.5,RZ-1.9]];p.pipe(feed,.16,wire,.8);
 // The battery on the wall: one unit for each 4 hours.
 for(let i=0;i<Math.ceil(d.store/4);i++){const x=-4.2-i*2.9;p.box(x,2,-14.55,2.5,4.2,.7,'#e7eef1',.4);p.box(x,2.5,-14.18,2.5,.3,.08,glow('power','#9dffc4','#3dff9a',2.4));p.box(x,3.5,-14.18,.5,.5,.08,glow('power','#9dffc4','#3dff9a',2.4))}
 // Roof solar on the sunny half: 2.5 panels for each kW, but never more than the roof holds.
 const cap=Math.floor(M.ROOF/(M.PVFT2/2.5)),want=Math.round(d.solar*2.5),n=Math.min(cap,want),pv=[],fr=[],cs=Math.cos(TILT),sn=Math.sin(TILT);
 for(let i=0;i<n;i++){const col=i%13,row=Math.floor(i/13),u=3.4+row*5.4,x=6.5+col*4,y=16-u*sn,z=u*cs;pv.push([x,y+.13*cs,z+.13*sn]);fr.push([x,y+.05*cs,z+.05*sn])}
 if(n){many(v,slabFrame(),mat('power','#9fb2ba',{roughness:.4,metalness:.7}),fr);many(v,slab(),mat('power','#1b3f73',{roughness:.16,metalness:.75,emissive:'#0f3a78',emissiveIntensity:.5,move:'glint'}),pv)}
 if(n){   // inverter on the front wall, then a cable through the open door to the panel
  const dc=[[6.5,10.2,12.9],[6.5,8.2,16.4],[6.5,5.6,15.5],[6.5,4.6,15.45]];p.pipe(dc,.14,wire,.6);p.box(6.5,2.2,15.2,2.6,2.8,.7,'#c9d6de',.4);p.box(6.5,3.8,15.58,1.6,.3,.06,glow('power','#9dffc4','#3dff9a',2.4));
  const ac=[[6.5,1.8,15.1],[2.4,.45,13.6],[-2.6,.45,13.6],[-2.6,.45,-13.2],[1.6,.5,-13.9]];p.pipe(ac,.14,wire,.9);b.flow('power',[...dc,[6.5,1.8,15.1],[2.4,.45,13.6],[-2.6,.45,13.6],[-2.6,.45,-13.2],[1.6,.5,-13.9]],{c:PALE,n:12,pipe:.14,bend:.8,v:()=>9})
 }
 if(want)label(tags,'power',n<want?`Roof full: ${n0(n/2.5)} of ${d.solar} kW fit`:`Roof solar · ${d.solar} kW`,31,21,4,.78,n<want?'#ffb27a':'#e9f4fa');
 b.flow('power',[[-3.6,.5,-13.9],[-3.6,.5,-13.2],[-7.6,.5,-13.2],[-7.6,.5,RZ-1.9]],{c:PALE,n:3,pipe:.14,bend:.5,v:()=>7});
 // Cooling outside the wall: a mini-split outdoor unit, or an evaporative cooler with a rain tank.
 const lamp=glow('equip','#63f0ff','#36dcf4',1.2);
 if(!evap){
  E.condenser(b,v,ux,uz,1.2);eq.box(-21.4,6.2,2,.9,1.1,3.6,'#e9f0f3',.3);eq.box(-20.92,6.4,2,.06,.18,2.6,lamp);
  const ls=[[-21.8,7,2.4],[-23.4,7,2.4],[-23.4,2.6,4.2],[-25,2.2,uz]],ls2=[[-21.8,6.6,1.6],[-23.9,6.6,1.6],[-23.9,2.2,3.6],[-25.4,1.9,uz-.6]];
  rf.pipe(ls,.22,C.suck,.7);rf.pipe(ls2,.12,C.liq,.6);b.flow('refrig',[...ls].reverse(),{c:C.suck,n:9,pipe:.22,bend:.7,v:()=>o.on?8:0});b.flow('refrig',ls2,{c:C.liq,n:6,pipe:.12,bend:.6,v:()=>o.on?8:0});
  if(o.on)b.flow('air',[[ux,3.6,uz],[ux,12,uz]],{c:HEATED,n:14,size:.4,spread:[.8,.2,.8],v:()=>10})
 }else{
  eq.box(ux,0,uz,4.4,4.8,4.4,'#7f99a6',.5);for(let i=0;i<7;i++)eq.box(ux,.9+i*.5,uz+2.25,3.8,.14,.1,'#3a505d');eq.box(ux,4.8,uz,4.8,.35,4.8,'#5f7380',.4);E.fan(b,v,ux,5.45,uz,1.5,5,o.on?4:0);
  a.duct([[ux+2.2,3.4,uz],[-19,3.4,uz]],1.9,1.5,SUP());b.flow('air',[[ux+2.2,3.4,uz],[-17.5,3.4,uz],[-15,2.4,uz-4]],{c:C.cold,n:12,size:.4,wide:.5,v:()=>o.on?9:0});
  // The rain tank: the downspout from the gutter fills it, and a pipe sends the water to the pads.
  const full=d.rain?.86:.07,tank=mat('water','#7fc2ee',{opacity:.3,emissive:'#2a6fa8',emissiveIntensity:.6,roughness:.15,depthWrite:false});
  w.cyl(tx,0,tz,2.9,7.6,tank,2.9,28);w.cyl(tx,.1,tz,2.7,7.2*full,mat('water','#2f8fd8',{emissive:'#1f6fb8',emissiveIntensity:1.1,roughness:.3}),2.7,28);for(const y of [0,7.6])w.ring(tx,y+.1,tz,2.9,.14,'#9cc4d6');
  const gut=mat('shell','#9fb2ba',{metalness:.6});sh.box(-9,7.55,17.2,29,.55,.6,gut);
  const down=[[-23.3,8,17.2],[-23.3,7.1,17.2],[-23.3,7.1,tz],[tx,7.1,tz]],feed2=[[tx,1.3,tz-2.9],[tx,1.3,uz+2.4]];
  w.pipe(down,.24,gut,.8);w.pipe(feed2,.2,C.chs,.7);w.cyl(tx+2.6,.4,tz+1,.25,1.6,'#9fb2ba');
  if(d.rain)b.flow('water',[[-23.3,8.4,17.2],[-23.3,7.1,17.2],[-23.3,7.1,tz],[tx,6.9,tz],[tx,3,tz]],{c:'#8fe6ff',n:10,pipe:.24,bend:.8,v:()=>o.T<70?2:6});
  b.flow('water',feed2,{c:'#6fb4ff',n:8,pipe:.2,bend:.7,v:()=>o.water>0?5:0});
 }
 // The rack's heat into the house when the house can use it: a sealed coil behind the racks and two thin water pipes through the shared wall. Garage air stays in the garage.
 if(d.reuse==='house'){
  const cx=(tw0+tw1)/2,cz=RZ-3.1,out=mat('water','#ff9a55',{emissive:'#ff7a30',emissiveIntensity:1.1,roughness:.3}),home2=mat('water','#ffd9b8',{emissive:'#b5764a',emissiveIntensity:.5,roughness:.3});
  w.box(cx,1,cz,tl+.4,5.4,.45,mat('water','#7d6a5c',{roughness:.45,metalness:.6}),.4);for(let i=0;i<7;i++)w.box(cx,1.35+i*.76,cz-.27,tl,.16,.12,i<4?out:home2);
  const go=[[cx+tl/2,6,cz],[cx+tl/2,8.2,cz],[cx+tl/2,8.2,-6],[7,8.2,-6]],back=[[7,7.5,-7],[cx-tl/2,7.5,-7],[cx-tl/2,7.5,cz],[cx-tl/2,6,cz]];
  w.pipe(go,.24,out,.8);w.pipe(back,.24,home2,.8);
  const warmWin=pane('#ffb066',2.3);many(v,geo('BoxGeometry',1,1,.2),warmWin,[[12,4,15.2,0,5.2,3.8,1],[12,4,-15.2,0,5.2,3.8,1]]).castShadow=false;
  if(o.reuse>0){b.flow('water',go,{c:'#ff8a3a',n:12,pipe:.24,bend:.8,v:()=>6});b.flow('water',back,{c:'#ffd9b8',n:12,pipe:.24,bend:.8,v:()=>6})}
  label(tags,'heat','Heat to the house',20,13,-26,.78,'#ffb27a')
 }
 b.flow('air',[[-12.6,8.4,RZ-1],[-12.6,13,RZ-2]],{c:HEATED,n:12,size:.45,spread:[1.2,.3,1],v:()=>7});
 // The neighbor's window, 30 ft from the outdoor unit, and the sound rings around the unit.
 const [wx,wz]=GAR.win,dash=[];for(let x=ux-5;x>wx+3;x-=7)dash.push([x,-.7,wz,0,4,1,1]);
 many(v,geo('BoxGeometry',1,.12,.5),mat('town',warm,{basic:1}),dash).castShadow=false;
 many(v,geo('BoxGeometry',1,1,.2),pane('#ffd9a0',2.6),[[wx+.1,4.2,wz,PI/2,5.4,4.4,1]]).castShadow=false;
 ringMat.home(v,10,wx,wz,-.85);tw.cyl(wx-.4,8,wz,.15,9,warm);tw.put(geo('ConeGeometry',2,5,12),mat('town',warm,{emissive:'#ffb866',emissiveIntensity:2.4}),wx-.4,22,wz).rotation.x=PI;
 label(tags,'town',`Neighbor’s window · 30 ft · ${n0(o.neighborDba)} dBA`,wx+15,12,wz-6,.8,warm);   // low and close to the window, so it stays below the building buttons on screen
 for(const [L,c,i] of [[55,'#ffb52e',0],[45,'#46e58c',1]]){const r=clamp(30*Math.pow(10,(o.neighborDba-L)/20),i?6:0,200);if(r>=5){ringMat[L](v,r,ux,uz);label(tags,'air',`${L} dBA`,ux+(i?-.5:.5)*r-2,7,uz+r*.8+3+i*3,.65,c)}}
 bake(v)
}
function block(b,d,o){
 const v=b.vars,eq=kit(v,'equip'),w=kit(v,'water'),p=kit(v,'power'),tw=kit(v,'town'),tags=b.tags=new T.Group(),F=M.fill(d),n=F.n,hot='#ff8a3a',[mx,mz]=BLK,puffs=[];v.add(tags);
 // The lot beside the school: pavement under the module, a fence line, trees.
 tw.box(-182,-1.3,-43,139,.3,126,mat('town','#16302e',{roughness:1}));tw.box(-190,-1.25,-66,58,.3,28,'#1d2f3b');tw.box(-190,-1.2,-40,6,.3,24,'#3a4d59');
 trees(v,[[-118,-1,-92,1,.9,1,.9],[-132,-1,-6,2,1,1.1,1],[-246,-1,0,3,.9,1,.9],[-280,-1,-20,4,1,1.1,1]]);
 // The module: a 40 ft shipping container with a door at one end, grilles and status lights.
 const C0=mat('shell','#4a82a2',{roughness:.5,metalness:.3}),ribs=[];for(let x=-209;x<-170;x+=1.6)ribs.push([x,4.3,mz+4.08,0,.5,8.2,.16]);
 eq.box(mx,0,mz,40,8.6,8,C0,.35);many(v,BOX1(),mat('shell','#2c566f'),ribs);
 for(const x of [-203,-190,-177])eq.box(x,1.6,mz+4.1,8,5,.12,'#18242d',.5);
 const on=glow('power','#9dffc4','#3dff9a',2.4),warn=glow('power','#ffe38a','#ffc233',2.2);for(let i=0;i<7;i++)eq.box(-208+i*2.2,7.2,mz+4.15,1.4,.3,.08,i===6?warn:on);
 eq.box(-169.9,.5,mz,.2,7.4,6.6,'#9fb2ba',.4);eq.box(-169.7,.5,mz-.3,.12,7.4,.14,'#33a87c');
 // Dry coolers on the roof, one for each 150 kW and a spare, with warm air rising off the running ones.
 const s=Math.min(.85,36/n/20);
 for(let i=0;i<(d.reject==='river'?0:n);i++){const cx=mx-20+(i+.5)*40/n,g=new T.Group(),run=i<n-1;g.position.set(cx,8.6,mz);g.rotation.y=PI/2;v.add(g);E.aircooled(b,g,0,0,s,run,'#5b93a6');
  if(run){b.flow('air',[[cx,8.6+5.6*s,mz],[cx,8.6+5.6*s+15,mz]],{c:HEATED,n:16,size:.8,spread:[2.2,.4,2.2],v:()=>13});if(d.reject==='adia'&&o.T>=80)puffs.push([cx,8.6+5.4*s,mz,5,11,6,.4])}}
 if(d.reject==='river')riverFlows(b,d,o);
 // Heat for the school: a heat pump skid, a buried main and a heat exchanger at the school's wall (the hall's polish).
 if(d.reuse==='school'){
  const hotc='#ff8a3a',X=-248,Z=mz,HOT=glow('water','#ffb27a','#ff7a30',2.3),COOL=glow('water','#a8e8ff','#36b8f0',1.8);
  eq.box(-228,0,Z,12,6,5,'#b5651d',.4);eq.cyl(-228,6,Z,1.6,.6,'#9fb2ba');w.pipe([[-210,4,Z],[-216,4,Z],[-224,4,Z],[-224,6,Z]],.45,hotc);
  const to=[[-234,-.3,Z],[-243,-.3,Z],[-243,3,Z]],out=[[X,6,Z],[X,17.5,Z],[-303,17.5,Z],[-303,17.5,-51],[-303,7.1,-51]];
  w.pipe(to,.55,hotc,3);eq.box(X,-.7,Z,16,.7,9,'#2a3d48',.3);eq.box(X,0,Z,12,5.2,5.2,'#8ea5b1',.5);for(let i=0;i<7;i++)eq.box(X-4.8+i*1.6,.4,Z+2.65,.5,4.2,.08,i<4?HOT:COOL);eq.box(X+3,5.2,Z,5,.5,5.6,'#5f7380');eq.box(X+6.5,0,Z,1.4,6.2,1.4,HOT);w.pipe(out,.5,hotc,3);
  if(o.reuse>1){const f=pts=>b.flow('water',pts,{c:'#ffc58a',n:Math.round(clamp(pts.reduce((q,r,i)=>q+(i?Math.hypot(r[0]-pts[i-1][0],r[2]-pts[i-1][2]):0),0)/9,10,30)),pipe:.5,v:()=>10});f([[-210,4,Z],[-224,4,Z],[-224,6,Z]]);f(to.concat([[X,3,Z]]));f(out)}
  label(tags,'water','Heat main → school boiler',-262,14,Z-12,1.5,'#ffb27a')
 }
 // A sound wall between the module and the nearest home, see-through like the hall's.
 if(d.wall){const P=glass(.3),R=RIM(),h=16;for(const [x0,z0,x1,z1] of [[-218,-44,-162,-44],[-162,-44,-162,-88]]){const L=Math.hypot(x1-x0,z1-z0),al=x0===x1,mx2=(x0+x1)/2,mz2=(z0+z1)/2;eq.box(mx2,0,mz2,al?.4:L,h,al?L:.4,P);eq.box(mx2,h-.3,mz2,al?.55:L,.35,al?L:.55,R)}}
 // Solar rows and battery containers east of the module.
 if(d.solar>0){
  const rows=clamp(Math.round(d.solar/2*10),1,10),list=[],posts=[],cx=-150+(rows-1)*2.3;for(let i=0;i<rows;i++){const x=-150+i*4.6;for(let j=0;j<4;j++){const z=-96+j*16;list.push([x,0,z]);for(const q of [-5.2,5.2])posts.push([x,.8,z+q])}}
  eq.box(cx,-1,-72,rows*4.6+6,.3,68,'#1d2c28');many(v,panel(),mat('power','#1b3f73',{roughness:.16,metalness:.75,emissive:'#0f3a78',emissiveIntensity:.5,move:'glint'}),list);many(v,frame(),mat('power','#9fb2ba',{roughness:.4,metalness:.7}),list);many(v,geo('BoxGeometry',.35,1.6,.35),mat('power','#52646f'),posts);
  p.pipe([[-152,.3,-66],[-169,.3,-66]],.25,'#ffd23f',2);label(tags,'power',`Real field: ${n0(o.acres)} acres`,cx,12,-44,1.5)
 }
 for(let i=0;i<Math.ceil(d.store/4);i++)cont(p,-140+i*11,-22);
 if(d.backup!=='batt')eq.box(-170,0,-30,16,7,8,'#b89a45',.4);
 // Sound rings and the nearest home, measured from the module.
 const near=M.siteFt(d);
 for(const [L,c,i] of [[55,'#ffb52e',0],[45,'#46e58c',1]]){const r=clamp(near*Math.pow(10,(o.dbaHome-L)/20),12,2500);ringMat[L](v,r,mx,mz);label(tags,'air',`${L} dBA`,mx-clamp(r,50,74),9,mz+(i?24:-24),1.4,c)}
 neighbor(v,d,tags,BLK);
 bake(v);if(puffs.length)v.add(vapor('water',puffs))
}

/* ---------- data center ---------- */
function data(b){
 const W=196,D=96,H=20,q=kit(b.fixed,'shell'),rows=[-20,-12,-4,4,12,20],cold=[-16,0,16];
 q.box(0,-1,0,W+2,1,D+2,C.slab,.3);q.box(-111,-1,0,24,.9,D,'#2a3d48',.2);q.box(122,-1,0,48,.9,D,'#2a3d48',.2);
 for(const [x,z,w,d] of [[-46,0,.5,D-1],[46,0,.5,D-1],[0,-30,92,.5],[0,30,92,.5],[72,0,52,.5]])q.box(x,0,z,w,6,d,C.wallIn,.22);
 q.box(0,0,0,91,1.6,59,'#2c414e',.3);const tiles=[];for(let x=-44;x<=44;x+=4)tiles.push([x,1.63,0,0,.06,1,58]);for(let z=-28;z<=28;z+=4)tiles.push([0,1.63,z,0,90,1,.06]);bake(b.fixed);many(b.fixed,geo('BoxGeometry',1,.02,1),mat('shell','#456173'),tiles);
 b.low=new T.Group();b.hallG=new T.Group();b.root.add(b.low,b.hallG);shell(b,b.hallG,{w:W,d:D,h:H,win:[{side:2,at:[60,76,90],w:9,head:10}]});
 const R=kit(b.roof,'roof');R.box(0,H,0,W+2,1,D+2,'#33495a',.6);for(let i=0;i<6;i++)R.box(-70+i*28,H+1,-20,9,3,9,'#46606e',.4);bake(b.roof);
 const racks=[],lamps=[];rows.forEach((z,r)=>{const n=r===0||r===5?16:17,face=[-20,-4,12].includes(z)?1:-1;for(let i=0;i<n;i++){const x=(i-(n-1)/2)*2.7;racks.push([x,5.15,z]);for(let j=0;j<9;j++)lamps.push([x,2.25+j*.72,z+face*1.83])}});
 many(b.low,geo('BoxGeometry',2.45,7,3.6),mat('racks','#2c3c47',{roughness:.35,metalness:.4}),racks);many(b.low,geo('BoxGeometry',2.2,.14,3.2),mat('racks','#7f98a6'),racks.map(p=>[p[0],8.7,p[2]]));b.leds=many(b.low,geo('BoxGeometry',2,.12,.06),mat('racks','#63f0ff',{emissive:'#2fd8f4',emissiveIntensity:3.2,move:'led'}),lamps);b.leds.castShadow=false;
 for(const z of cold)floorPlate(b,b.low,0,1.68,z,47,4.3,0);for(const z of [-24.4,-8,8,24.4])floorPlate(b,b.low,0,1.68,z,47,4.3,1);
 b.level=open=>{b.roof.position.y=open*70;b.roof.visible=b.hall!==false&&open<.98};
 /* What the camera frames: the building, plus the nearest home, the heat main and the sound wall when the design has them. */
 b.view=()=>{const d=b.d,[x0,x1,y0,y1,z0,z1]=b.box;if(!d)return[x0,x1,y0,y1,z0,z1];
  if(d.scale==='garage')return[-60,4,y0,11,-13,19];
  const far=farBox(M.fill(d));
  if(d.scale==='block'){const ft=M.siteFt(d),east=d.solar>0?-150+(clamp(Math.round(d.solar/2*10),1,10)-1)*4.6+8:-124,v=[-296,Math.max(-124,d.reject==='river'?-80:east),y0,24,-100,ft<=50?2:ft<=150?46:30];return far?joinFar(v,far):v}
  const v=[Math.min(x0,d.reuse==='school'?-262:-208),x1,y0,y1,Math.min(z0,d.reuse==='school'?-76:z0),Math.max(z1,d.site==='town'?168:150,d.reuse==='district'?112:0)];return far?joinFar(v,far):v};
 /** What the camera frames when plants are on: the site, and each plant's near edge, so the whole town does not shrink to a dot. */
 b.farBox=()=>{const f=b.d&&farBox(M.fill(b.d));return f?[f[0]+b.at[0],f[1]+b.at[0],0,Math.min(f[2],110),f[3]+b.at[1],f[4]+b.at[1]]:null};

 /** The ground the light and the glow of the ground cover: the hall's lot, or the house, or the module and the school's wall. */
 b.lit=()=>{const d=b.d;return d&&d.scale==='garage'?[-108,64,-1,24,-24,36]:d&&d.scale==='block'?[-306,-110,-1,26,-110,60]:b.box};
 b.make=(d,o)=>{
  const F0=M.fill(d);farWorld(b,F0);riverWorld(b,F0);
  const hall=!d.scale||d.scale==='hall';b.hall=hall;for(const g of [b.fixed,b.low,b.hallG])g.visible=hall;b.roof.visible=hall&&b.open<.98;
  if(!hall)return d.scale==='garage'?garage(b,d,o):block(b,d,o);
  const puffs=[],v=b.vars,e=kit(v,'equip'),a=kit(v,'air'),w=kit(v,'water'),c=kit(v,'controls'),p=kit(v,'power'),sh=kit(v,'shell'),dry=d.reject==='dry'||d.reject==='adia',gnd=d.reject==='ground',riv=d.reject==='river',hot=tint(clamp(o.hot-4,84,98)),crah=[];
  // Air handlers along both ends push cold air under the floor.
  for(const s of [-1,1])for(let i=0;i<6;i++){const z=-24+i*9.6;crah.push([s,z]);e.box(s*42,1.6,z,3.6,7.4,7.4,'#8ea5b1',.5);e.box(s*40.15,5.6,z,.1,2.6,6.2,C.mid);e.box(s*40.1,3,z+2,.1,1,1.6,glow('equip','#63f0ff','#36dcf4',1))}
  const tile=mat('air',C.cold,{emissive:C.cold,emissiveIntensity:.5,opacity:.75});for(const z of cold)for(let i=0;i<17;i++)a.box((i-8)*2.7,1.66,z,2.2,.06,3.4,tile);
  if(d.wrap){const m=mat('air','#9fe9ff',{opacity:.2,depthWrite:false,roughness:.1});for(const z of cold){a.box(0,8.7,z,46.5,.2,4.5,m,.8);for(const s of [-1,1])a.box(s*23.2,1.65,z,.2,7.1,4.5,m,.8)}}

  // The plant: chillers inside with towers, or air-cooled machines in the yard.
  const n=d.n,two=n>5,per=two?Math.ceil(n/2):n,r=.9,cs=clamp(1.06-per*.055,.74,.95),pos=i=>[!two?-70:i<per?-59.5:-82,-42+(i%per+.5)*84/Math.max(per,3)],CH=dry?-92:two?-73:-61,CR=dry?-88:CH+1.8,TW=two?-91:-79,need=Math.ceil(o.tons/M.DC.unit-1e-6);
  if(dry){
   for(let i=0;i<n;i++){const x=i<per?-112:-121,z=-42+(i%per+.5)*84/Math.max(per,4),s=Math.min(.8,84/Math.max(per,4)/23);E.aircooled(b,v,x,z,s,i<Math.max(o.on,0));if(i<o.on)b.flow('air',[[x,7,z],[x,24,z]],{c:HEATED,n:20,size:.9,spread:[2.4,.4,7*s],v:()=>13});w.pipe([[x,2,z],[-92,2,z],[-92,12,z]],.45,C.chs);if(d.reject==='adia'&&o.T>=80&&i<o.on)puffs.push([x,6.6*s,z,5,11,6,.4])}
   w.pipe([[-92,12,-40],[-92,12,40]],r,C.chs);w.pipe([[-88,15,-40],[-88,15,40]],r,C.chr);w.pipe([[-92,12,-28],[-50,12,-28]],r,C.chs);w.pipe([[-88,15,-26],[-50,15,-26]],r,C.chr);E.pumps(v,-66,-8,4)
  }else{
   for(let i=0;i<n;i++){const [x,z]=pos(i);E.chiller(b,v,x,z,cs,i<o.on);w.pipe([[x+6*cs,3,z],[x+9,3,z],[x+9,12,z]],.45,C.chs);w.pipe([[x-6*cs,3,z],[x-9,3,z],[x-9,15,z]],.45,C.cws)}
   for(const x of two?[-50.5,-73]:[-61]){w.pipe([[x,12,-40],[x,12,40]],r,C.chs);w.pipe([[x+1.8,15,-40],[x+1.8,15,40]],r,C.chr)}for(const x of two?[-68.5,-91]:[-79])w.pipe([[x,15,-40],[x,15,40]],r,C.cws);w.pipe([[CH,12,-28],[-48,12,-28]],r,C.chs);w.pipe([[CH+1.8,15,-26],[-48,15,-26]],r,C.chr);if(!two)w.pipe([[-79,15,-30],[-91,15,-30]],r,C.cws);w.pipe([[-91,15,-40],[-91,15,40]],r,C.cws);
   const m=Math.max(n,3),ts=Math.min(.95,84/m/10.5);for(let i=0;i<n;i++){const z=-42+(i+.5)*84/m;if(!gnd&&!riv){E.tower(b,v,-113,z,ts,i<need);w.pipe([[-91,15,z],[-104,15,z],[-104,9*ts,z],[-110,9*ts,z]],.5,C.cws);if(i<need){puffs.push([-113,12.2*ts,z,9*ts,46*ts,9,WET(o)]);for(const [a,q,sx,sz] of [[0,1,4*ts,.15],[1,0,.15,4*ts]])b.flow('water',[[-113+a*4.75*ts,8.6*ts,z+q*4.75*ts],[-113+a*4.75*ts,1.4,z+q*4.75*ts]],{c:'#8fe6ff',n:18,size:.5,spread:[sx,0,sz],v:()=>15})}}
    const [x,zc]=pos(i),k=cs;if(i<o.on)b.flow('refrig',[[x-5*k,5*k,zc-1.3*k],[x-3*k,5.4*k,zc],[x-2*k,5.4*k,zc+1.3*k],[x+4*k,3.4*k,zc+1.3*k],[x+4*k,3*k,zc-1.3*k],[x-5*k,3*k,zc-1.3*k]],{c:C.suck,n:14,size:.95,v:()=>9})}
  }
  w.pipe([[-50,12,-28],[42,12,-28]],r,C.chs);w.pipe([[-50,15,-26],[44,15,-26]],r,C.chr);for(const s of [-1,1]){w.pipe([[s*42,12,-28],[s*42,12,25]],r*.85,C.chs);w.pipe([[s*44,15,-26],[s*44,15,25]],r*.85,C.chr)}
  for(const [s,z] of crah){w.pipe([[s*42,12,z-1],[s*42,9,z-1]],.35,C.chs);w.pipe([[s*44,15,z+1],[s*43.4,15,z+1],[s*43.4,9,z+1]],.35,C.chr)}
  if(d.liquid){   // a second, warmer loop that goes straight to the chips
   for(const z of rows){w.pipe([[-24,9.8,z],[27,9.8,z]],.32,C.cwr);w.pipe([[-24,10.6,z+.8],[28.5,10.6,z+.8]],.32,C.hot)}w.pipe([[27,9.8,-22],[27,9.8,22]],.6,C.cwr);w.pipe([[28.5,10.6,-22],[28.5,10.6,22]],.6,C.hot);for(const z of [-15,-5,5,15])e.box(33,1.6,z,4,7,5,'#2f7f9a',.6);
   w.pipe([[28.5,10.6,22],[28.5,17,22],[28.5,17,56],[28.5,8,62]],.7,C.hot);w.pipe([[27,9.8,20],[25,17.8,22],[25,17.8,56],[25,6,62]],.7,C.cwr);sh.box(5,-1,66,92,.9,20,'#2a3d48',.2);for(let i=0;i<4;i++){const g=new T.Group();g.position.set(-28+i*22,0,66);g.rotation.y=PI/2;v.add(g);E.aircooled(b,g,0,0,.9,true,'#5b93a6')}
  }
  // Power: transformers, switchgear, batteries, and generators waiting outside.
  for(let i=0;i<5;i++){const x=54+i*8.5;p.box(x,0,-38,6.4,8,4,'#9aa9b2',.5);p.box(x,5.6,-35.95,2,1,.1,glow('power',C.pow,C.pow,1.1));p.box(x,0,-20,6.4,7,4,'#6e8794',.5)}for(let i=0;i<4;i++)for(const z of [8,18,28,38])p.box(56+i*10,0,z,8,6.4,3,'#3f5a68',.4);
  for(let i=0;i<3;i++){const z=-32+i*22;if(d.backup==='batt'){for(const q of [-3.4,3.4])cont(p,116,z+q,14,3.4);continue}p.box(116,0,z,22,9,10,'#b89a45',.5);p.box(116,9,z,16,1.4,7,'#6b6148');p.cyl(124,9,z,.8,5,'#9fb2ba');p.box(138,0,z,8,7,7,'#7e949f',.5);for(const j of [-2,0,2])p.cyl(138,7,z+j,.4,2.4,'#c9a890')}
  extras(b,d,o,{v,w,p,dry,gnd});
  const grid=[[190,44,-72],[160,34,-50],[138,10,-32]];p.pipe(grid,.22,C.pow,10);p.pipe([[138,9,-32],[138,15,-38],[54,15,-38]],.4,C.pow,2);p.pipe([[54,15,-38],[50,16,-38],[50,16,22]],.4,C.pow);for(const z of rows)p.pipe([[50,16,z],[-22,16,z],[-22,9,z]],.26,C.pow);
  for(const z of cold){for(const x of [-18,0,18])c.box(x,5,z>0?z+1.9:z-1.9,.5,.5,.2,SIG());c.pipe([[-18,5.4,z],[-18,17.4,z],[40,17.4,z]],.14,C.sig)}c.pipe([[40,17.4,-24],[40,17.4,24]],.14,C.sig);for(const [s,z] of crah)if(s>0)c.pipe([[40,17.4,z],[40.4,9,z]],.12,C.sig);c.pipe([[40,17.4,-24],[-70,17.4,-30],[-70,9,-28]],.16,C.sig,3);
  bake(v);if(puffs.length)v.add(vapor('water',puffs));

  for(const [s,z] of crah){
   const row=cold.reduce((m,k)=>Math.abs(k-z)<Math.abs(m-z)?k:m),g=z>row?1:-1;
   for(const t of [.25,.7]){const x=s*(40-t*38);b.flow('air',[[s*42,4,z],[s*42,.9,z],[x,.9,row],[x,2.6,row],[x,4+t*3,row],[x,4+t*3,row+g*4],[x,5,row+g*8],[x,12.4,row+g*8],[s*42,13.4,z],[s*42,9,z]],{c:C.cold,c2:hot,at:.5,n:34,size:.55,wide:1.1,v:()=>22})}
   const x=s*(8+Math.abs(z)*.4);if(!d.wrap)b.flow('air',[[x,6,row+g*7.6],[x,10.4,row+g*5],[x,10,row],[x,5,row]],{c:hot,n:10,size:.55,wide:1,v:()=>9})
  }
  const wv=()=>o.tons>1?12+o.gpm/90:0;for(const s of [-1,1]){b.flow('water',[[CH,12,0],[CH,12,-28],[s*42,12,-28],[s*42,12,25]],{c:'#74b2ff',n:22,pipe:.88,bend:2.6,v:wv});b.flow('water',[[s*44,15,25],[s*44,15,-26],[CR,15,-26],[CR,15,10]],{c:C.chr,n:22,pipe:.88,bend:2.6,v:wv})}
  if(riv)riverFlows(b,d,o);
  if(!dry&&!gnd&&!riv)b.flow('water',[[-110,9,20],[-104,15,20],[-91,15,20],[-91,15,-30],[TW,15,-30],[TW,15,30]],{c:'#54eaa6',n:20,pipe:.9,bend:2.6,v:wv});
  if(d.liquid){for(const z of rows)b.flow('water',[[27,9.8,z],[-23,9.8,z],[-23,10.6,z+.8],[28.5,10.6,z+.8]],{c:C.cwr,c2:C.hot,at:.5,n:16,pipe:.34,v:()=>16});b.flow('water',[[28.5,10.6,0],[28.5,17,22],[28.5,17,56],[28.5,8,62]],{c:C.hot,n:10,pipe:.72,v:()=>16})}
  for(const z of rows)b.flow('power',[[50,16,-38],[50,16,z],[-22,16,z],[-22,9,z]],{c:PALE,n:12,pipe:.3,v:()=>30});b.flow('power',grid,{c:PALE,n:7,pipe:.3,bend:10,v:()=>34});b.flow('power',[[138,9,-32],[138,15,-38],[54,15,-38]],{c:PALE,n:10,pipe:.44,bend:2,v:()=>34});
  for(const z of cold)b.flow('controls',[[-18,5.4,z],[-18,17.4,z],[40,17.4,z],[40,17.4,z*1.5],[40.4,9,z*1.5]],{c:C.sig,n:5,pipe:.2,v:()=>26});b.flow('controls',[[40,17.4,-24],[-70,17.4,-30],[-70,9,-28]],{c:C.sig,n:4,pipe:.22,bend:3,v:()=>30});
  for(const z of rows)for(const x of [-15,0,15])b.arrow([x,10,z],[0,1,0],clamp(3+o.perRack*.32,4,15),true,'#ff6b3d')
 };
 const sRows=()=>Math.max(1,Math.round(b.d.solar/60*14)),airy=()=>b.d.reject==='dry'||b.d.reject==='adia';
 const hallPins=[['chiller',()=>airy()?[-112,7,-30]:[b.d.n>5?-59.5:-70,7,b.d.n>3?-32:-28],'equip refrig'],['tower',()=>airy()||b.d.reject==='ground'||b.d.reject==='river'?null:[-113,14,-10],'equip water'],['crah',()=>[42,9.4,14],'equip air'],['racks',()=>[3,9,20],'equip heat'],['aisle',()=>[-12,5,16],'air heat'],['floor',()=>[20,2,0],'air'],['headers',()=>[10,13,-28],'water'],['cdu',()=>b.d.liquid?[33,9,15]:null,'equip water'],['probe',()=>[18,6,17.6],'controls'],['ups',()=>[62,7.4,-18],'power'],['gen',()=>[116,10,12],'power'],
  ['solar',()=>b.d.solar>0?[160+(sRows()-1)*2.3,7,0]:null,'power equip'],['battery',()=>b.d.store>0?[120,7,32]:b.d.backup==='batt'?[116,6,-10]:null,'power equip'],['wall',()=>b.d.wall?[-126,b.d.reject==='ground'?7:b.d.reject==='tower'?17:12,-20]:null,'equip air'],['heatmain',()=>b.d.reuse!=='none'?[-108,8,-45]:null,'water heat'],['wells',()=>b.d.reject==='ground'?[-113,4,0]:null,'equip water']];
 // Each size has its own parts. A pin that returns null is not in this design.
 const at=k=>()=>b.d&&(b.d.scale||'hall')===k,gate=(k,f)=>()=>at(k)()?f():null,solarRows=()=>clamp(Math.round(b.d.solar/2*10),1,10);
 b.pins=[...hallPins.filter(q=>!['solar','battery','wall','heatmain'].includes(q[0])).map(([id,f,t])=>[id,gate('hall',f),t]),
  ['rack',gate('garage',()=>[-12.6,8.2,5]),'equip heat'],['outdoor',gate('garage',()=>[-26,b.d.reject==='evap'?7.4:4.6,5]),'equip refrig heat'],['tank',gate('garage',()=>b.d.reject==='evap'?[-26,8.8,18.5]:null),'water'],
  ['solar',()=>{const k=b.d&&b.d.scale||'hall';return b.d.solar>0?k==='garage'?[30,15,8]:k==='block'?[-150+(solarRows()-1)*2.3,7,-72]:hallPins[11][1]():null},'power equip'],
  ['power',gate('garage',()=>[1.6,5.8,-14.2]),'power controls'],['pipe',gate('garage',()=>b.d.reuse==='house'?[12,7.4,15.6]:null),'water heat'],
  ['battery',()=>{const k=b.d&&b.d.scale||'hall';return k==='garage'?b.d.store>0?[-5.5,5.2,-14.2]:null:k==='block'?b.d.store>0?[-135,5,-22]:null:hallPins[12][1]()},'power equip'],
  ['module',gate('block',()=>[-196,9.4,-62]),'equip heat'],['coolers',gate('block',()=>[-190,15,-66]),'equip air'],
  ['heatmain',()=>{const k=b.d&&b.d.scale||'hall';return k==='block'?b.d.reuse==='school'?[-228,8,-66]:null:k==='hall'&&b.d.reuse!=='none'?[-108,8,-45]:null},'water heat'],
  ['wall',()=>{const k=b.d&&b.d.scale||'hall';return k==='block'?b.d.wall?[-162,16,-66]:null:k==='hall'?hallPins[13][1]():null},'equip air'],
  ['river',()=>b.d&&b.d.reject==='river'&&b.riverAt?b.riverAt.pump:null,'water equip'],
  ...M.OFFSITE.map(id=>[id,()=>b.farPins&&b.d&&b.d.offsite&&b.d.offsite[id]>0?b.farPins[id]||null:null,'power'])]

}

/* ---------- the town around them ---------- */
/** A round shape with bumps, for leaves. */
function leafy(r,detail){const g=new T.IcosahedronGeometry(r,detail),p=g.attributes.position,v=new T.Vector3();for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).divideScalar(r);const k=1+.11*Math.sin(v.x*7+v.y*5)*Math.sin(v.z*8-v.y*4)+.07*Math.sin(v.x*13-v.z*11);p.setXYZ(i,v.x*r*k,v.y*r*k,v.z*r*k)}g.computeVertexNormals();return g}
/** Lots of the industrial park, south of the z=160 road: world centre and local box. Homes, trees and cars stay out of them. */
const PARK=[['kitchen',[-20,300],[-60,60,-1,25,-45,45]],['hospital',[356,330],[-120,120,-1,45,-70,70]],['cold',[794,320],[-130,130,-1,35,-70,70]],['shop',[-380,310],[-110,110,-1,35,-60,60]],['mine',[1260,360],[-160,160,-60,70,-90,90]]];
const inPark=(x,z,m=15)=>PARK.some(([,[ax,az],b])=>x>ax+b[0]-m&&x<ax+b[1]+m&&z>az+b[4]-m&&z<az+b[5]+m);
function town(){
 const g=new T.Group(),k=kit(g,'town'),homes=[],roofs=[],lit=[],trees=[],dash=[],tm=(c,o)=>mat('town',c,o);const STREET=[-170,135,578,1010];let seed=7;const rnd=()=>(seed=seed*16807%2147483647)/2147483647;
 const road=(x,z,w,d)=>k.box(x,-1.35,z,w,.3,d,'#1b2c38');road(420,-150,2300,30);road(420,160,2300,30);for(const x of STREET)road(x,5,30,280);for(const x of STREET)road(x,-560,26,790);for(const x of STREET)road(x,600,26,850);
 for(const z of [-150,160])for(let x=-700;x<1560;x+=26)dash.push([x,-1.02,z,0,10,1,.5]);many(g,geo('BoxGeometry',1,.05,1),tm('#9db4c0'),dash);
 const free=(x,z)=>!inPark(x,z)&&!(Math.abs(x)<85&&Math.abs(z-12)<78)&&!(x>160&&x<552&&z>-150&&z<52)&&!(x>606&&x<980&&z>-150&&z<90)&&Math.abs(z+150)>24&&Math.abs(z-160)>24&&!STREET.some(r=>Math.abs(x-r)<32);
 for(let x=-640;x<1420;x+=84)for(const z of [-300,-224,-100,-14,72,228,304]){
  const px=x+rnd()*18,pz=z+rnd()*8;if(![-34,0,34].every(q=>free(px+q,pz)))continue;const w=40+rnd()*14,d=28+rnd()*8;homes.push([px,3.5,pz,0,w,9,d]);roofs.push([px,8,pz,0,w+3,7+rnd()*3,d+4]);
  for(let i=0;i<4;i++)if(rnd()>.3)lit.push([px-w/2+w*(i+.6)/4.3,4,pz+d/2+.1,0,4,3.4,1])
 }
 const sh=new T.Shape();sh.moveTo(-.5,0);sh.lineTo(0,1);sh.lineTo(.5,0);const rg=new T.ExtrudeGeometry(sh,{depth:1,bevelEnabled:false});rg.rotateY(PI/2);rg.translate(-.5,0,0);
 const PANE=tm('#ffd694',{basic:1});PANE.color.set('#ffc98a').multiplyScalar(1.9);
 many(g,geo('BoxGeometry',1,1,1),tm('#3c5265'),homes);many(g,rg,tm('#2a3d4d'),roofs);many(g,geo('BoxGeometry',1,1,.2),PANE,lit).castShadow=false;
 for(let i=0;i<560;i++){const x=-660+rnd()*2100,z=-420+rnd()*800;if(free(x,z)&&!homes.some(h=>Math.abs(h[0]-x)<h[4]/2+7&&Math.abs(h[2]-z)<h[6]/2+7)){const s=.7+rnd()*.8;trees.push([x,0,z,rnd()*6,s,s*(.9+rnd()*.5),s])}}
 for(const x of [630,750,870,960]){k.cyl(x,-1,-112,.8,46,'#41545f',.5,8);k.box(x,40,-112,1,1,18,'#41545f')}for(const q of [-7,0,7])k.pipe([[560,44,-112+q],[690,34,-112+q],[870,41,-112+q],[1010,44,-112+q]],.12,'#6b808c',40);
 // The house lot, and parking for the school and the data center.
 const lawn=tm('#17362f',{roughness:1}),paved=tm('#1d2f3b',{roughness:.95}),line=tm('#8fa5b1'),lot=[[-43,14,0],[-43,38,1]],bush=[];
 k.box(0,-1.36,6,128,.3,92,lawn);k.box(-43,-1.3,62,15,.36,110,paved);k.box(-3,-1.25,56,5,.3,46,'#3a4d59');k.box(-36,-1,107,.5,5,.5,'#8f7a60');k.box(-36,3.4,107,1.6,1.5,2.6,'#c9d6de');
 for(const [x,z,s] of [[44,-26,.95],[52,8,1.15],[-58,-28,1.1],[-60,20,.8],[40,40,.8],[12,-34,.9],[-22,-36,1],[56,38,.9]])trees.push([x,-1,z,x,s,s*1.1,s]);
 for(let i=0;i<9;i++){bush.push([-26+i*6.6,.3,-21.5,i,1.5,1.2,1.2]);if(i<3)bush.push([31.5,.3,-14+i*9,i,1.2,1.2,1.5])}for(const x of [12,19,26])bush.push([x,.2,21.8,x,1.3,1,1.1]);
 const rows=(x0,n,z,far)=>{k.box(x0+n*4.6-4.6,-1.3,z,n*9.2+10,.34,far?66:30,paved);for(const q of far?[z-20,z+20]:[z])for(let i=0;i<=n;i++){k.box(x0-4.6+i*9.2,-1.1,q,.35,.06,18,line);if(i<n&&rnd()>.3)lot.push([x0+i*9.2,q+(rnd()-.5)*1.6,1])}};
 rows(206,20,26,0);rows(676,15,72,0);
 for(let i=0;i<7;i++)trees.push([208+i*29,-1,48,i,.62,.8,.62]);for(const x of [418,446,474])trees.push([x,-1,2,x,.7,.8,.7]);
 const crown=leafy(7,2);crown.scale(1,1.25,1);crown.translate(0,11,0);many(g,crown,tm('#235650',{roughness:.95,flatShading:true,move:'tree'}),trees);many(g,new T.CylinderGeometry(.6,.9,6,6).translate(0,1.6,0),tm('#3d3a38'),trees);
 many(g,leafy(1.6,2),tm('#2a5f4c',{roughness:.95,flatShading:true}),bush);SystemFX.parked(g,lot);
 for(const [,[x,z],b] of PARK){const top=z+b[4],len=top-175;k.box(x,-1.3,175+len/2,16,.34,len,paved)}   // a short drive from the road into each lot
 bake(g);return g
}
/** What a building file in system/park/ needs to draw itself the same way the first three are drawn. */
const lib={T,PI,C,mat,geo,kit,bake,empty,many,tint,shell,E,live,byLayer,vapor,M,clamp,SUP,RET,glow,SIG,GRILLE,PALE,HEATED,label,disc,floorPlate,FOLK,windows,beacon,sheet,ribbon,cont,trees,townHouse,glass,RIM,pane,powerLine,leafy,home,BOX1,V3,dome,WIN,RED,stream,portal,n0};
window.SystemBuildings={lib,town,list:[
 {key:'house',build:house,at:[0,0],box:[-34,34,-1,13,-21,29],yaw:.62,tilt:.74},
 {key:'school',build:school,at:[300,-60],box:[-106,212,-1,100,-54,56],yaw:.5,tilt:.5},
 {key:'data',build:data,at:[765,-40],box:[-122,205,-1,20,-52,60],yaw:.5,tilt:.72}]};
})();
