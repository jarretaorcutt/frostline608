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
  const p1=[[-58,26,-34],[-40,20,2],[-28.5,6,6]],p2=[[-27.2,6,6],[-27.2,9.9,6],[-1.5,9.9,6.8],[-1.5,4,6.8]],p3=[[-27.2,9.9,6.8],[-27.2,9.9,18.8],[-3,2.6,18.9],[-1.6,1.6,23]];
  pw.box(-27.2,3.4,6,.5,3.2,1.6,'#9aa9b2',.5);pw.box(-2.6,1.6,18.6,1,1.5,.4,'#9aa9b2',.4);pw.pipe(p1,.08,C.pow,8);pw.pipe(p2,.09,C.pow,.6);pw.pipe(p3,.09,C.pow,.6);
  if(fire)pw.pipe([[28.6,.6,14],[28.6,.6,18.8],[3.6,.6,18.8],[2.6,.6,8],[1,1.2,6.6]],.13,'#ff9d3c',.6);
  bake(v);if(o.fire>0)v.add(vapor('air',[[2.2,15.6,5.2,1.1,11,3.4,.9]],26));

  const sc=cold?C.cold:C.warm,run=()=>b.live.run,air=x=>()=>b.live.run*x*clamp(b.live.air/1200,.35,1.6);
  for(const [x,z] of regs)b.flow('air',[[0,5,6],[0,y,6],[0,y,-.9],[x,y,-.9],[x,y,z],[x,8,z],[x+(x>0?-1.5:1.5),1.6,z+(z>0?-2:2)]],{c:sc,n:34,size:.26,wide:.34,v:air(9)});
  b.flow('air',[[14,3,0],[14,10.1,1.5],[-2.6,10.1,1.5],[-2.6,10.1,6],[-2.6,1.2,6],[0,1.2,6],[0,4,6]],{c:C.back,n:30,size:.24,wide:.3,v:air(8)});b.flow('air',[[-8,3,1.5],[-8,10.1,1.5],[-2.6,10.1,1.5]],{c:C.back,n:7,size:.28,v:air(7)});
  const rev=hp&&!cold,ok=()=>o.mode==='heat'&&!(o.main>0)?0:run()*6;
  b.flow('refrig',rev?[...s1].reverse():s1,{c:rev?C.gas:C.suck,n:13,pipe:.2,bend:.8,v:ok});b.flow('refrig',rev?s2:[...s2].reverse(),{c:C.liq,n:13,pipe:.11,bend:.7,v:ok});
  b.flow('controls',w1,{c:C.sig,n:3,pipe:.09,bend:.5,v:()=>10});b.flow('controls',w2,{c:C.sig,n:3,pipe:.09,bend:.5,v:()=>10});
  b.flow('power',p1,{c:PALE,n:6,pipe:.12,bend:8,v:()=>16});b.flow('power',p2,{c:PALE,n:5,pipe:.11,bend:.6,v:()=>16});b.flow('power',p3,{c:PALE,n:7,pipe:.11,bend:.6,v:()=>run()*16});if(cold)b.flow('water',drip,{c:'#7cc4ff',n:8,pipe:.11,bend:.5,v:()=>run()*1.6});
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
const labels=new Map(),panel=(()=>{let g;return()=>g||(g=new T.BoxGeometry(3.6,.15,14).rotateZ(.5).translate(0,2.4,0))})(),well=(()=>{let g;return()=>g||(g=new T.CylinderGeometry(.9,1,1.4,10).translate(0,.7,0))})();
/** A few words floating over the ground. One material per text, so a redraw reuses it. */
function label(g,layer,text,x,y,z,s=1){
 let m=labels.get(layer+text);
 if(!m){const c=document.createElement('canvas');c.width=512;c.height=96;const q=c.getContext('2d');q.font='600 42px system-ui,sans-serif';q.textAlign='center';q.textBaseline='middle';q.fillStyle='rgba(12,24,32,.7)';q.fillRect(0,8,512,80);q.fillStyle='#e9f4fa';q.fillText(text,256,50);
  m=new T.SpriteMaterial({map:new T.CanvasTexture(c),transparent:true,depthWrite:false});m.userData={layer,full:1};labels.set(layer+text,m);(byLayer[layer]||(byLayer[layer]=[])).push(m)}
 const o=new T.Sprite(m);o.scale.set(40*s,7.5*s,1);o.position.set(x,y,z);g.add(o)
}
/** A battery container: a white box with a green stripe. */
const cont=(k,x,z,l=10,w=3.4)=>{k.box(x,0,z,l,3.4,w,'#d9e3e8',.4);k.box(x,3.4,z,l,.25,w,'#5f7380');k.box(x,.9,z+w/2+.03,l*.7,1.8,.06,'#33a87c')};
function extras(b,d,o,{v,w,p,dry,gnd}){
 const eq=kit(v,'equip'),H=dry?7:gnd?4:15,hot='#ff8a3a',wv=()=>o.tons>1?12+o.gpm/90:0;
 if(d.wall){   // 1.5 times as tall as what it hides
  const h=H*1.5,m='#7d95a3';eq.box(-126,0,0,.8,h,98,m,.3);for(const z of [-49,49])eq.box(-112,0,z,28,h,.8,m,.3);
  if(d.liquid){const hh=7*.9*1.5;eq.box(5,0,78,92,hh,.8,m,.3);for(const x of [-41,51])eq.box(x,0,67,.8,hh,22,m,.3)}
 }
 if(gnd){   // well heads in the yard, a pump skid, and two mains
  E.pumps(v,-110,41,2);const heads=[],runs=[];for(let r=0;r<9;r++){runs.push([-113,.3,-36+r*8,0,16,1,1]);for(let c=0;c<3;c++)heads.push([-121+c*8,0,-36+r*8])}
  many(v,well(),mat('equip','#6e8794'),heads);many(v,geo('BoxGeometry',1,.4,.4),mat('water',C.cws),runs);
  const up=[[-91,15,20],[-100,15,20],[-100,.9,20],[-100,.9,41],[-109,.9,41],[-109,.9,-38]],dn=[[-107,.9,-38],[-107,.9,45],[-98.5,.9,45],[-98.5,15,22],[-91,15,22]];
  w.pipe(up,.4,C.cws,3);w.pipe(dn,.4,C.cwr,3);b.flow('water',up,{c:'#54eaa6',n:16,pipe:.4,v:wv});b.flow('water',dn,{c:C.cwr,n:16,pipe:.4,v:wv})
 }
 if(d.solar>0){   // rows of panels east of the generators. The drawing stops at 14 rows; the label gives the real size.
  const rows=Math.max(1,Math.round(d.solar/60*14)),list=[],cx=160+(rows-1)*2.3;for(let i=0;i<rows;i++)for(let j=0;j<7;j++)list.push([160+i*4.6,0,-48+j*16]);
  eq.box(cx,-1,0,rows*4.6+6,.3,116,'#1d2c28');many(v,panel(),mat('power','#1d3f6e',{roughness:.3,metalness:.5,emissive:'#12315c',emissiveIntensity:.35}),list);
  label(v,'power',`Real field: ${Math.round(o.acres)} acres`,cx,16,0,1.8)
 }
 if(d.store>0)for(let i=0;i<d.store;i++)cont(p,106+(i%4)*11,26+Math.floor(i/4)*6);
 if(d.reuse!=='none'){   // a heat pump skid in the yard, then a main buried at street level
  eq.box(-108,0,-45,12,6,5,'#b5651d',.4);eq.cyl(-108,6,-45,1.6,.6,'#9fb2ba');w.pipe([[-91,15,-40],[-91,15,-45],[-104,15,-45],[-104,6,-45]],.45,hot);
  const to=d.reuse==='school'?[[-112,-.3,-45],[-131,-.3,-45],[-131,-.3,-20],[-215,-.3,-20]]:[[-112,-.3,-45],[-133,-.3,-45],[-133,-.3,190],[-200,-.3,190]];
  w.pipe(to,.55,hot,4);if(o.reuse>1)b.flow('water',to,{c:'#ffc58a',n:16,pipe:.55,v:()=>10});
  label(v,'water',d.reuse==='school'?'Heat main to the school':'Heat main to 500 homes',d.reuse==='school'?-150:-160,5,d.reuse==='school'?-20:190,1.3)
 }
 // Rings on the ground where the yard's sound falls to 55 and 45 dBA. Six dB less each time the distance doubles.
 const home=M.SITE[d.site],ring=kit(v,'air');
 for(const [L,c] of [[55,'#ffd23f'],[45,'#3fc6ff']]){
  const r=clamp(home*Math.pow(10,(o.dbaHome-L)/20),12,2500),t=1+r*.006;
  ring.put(new T.RingGeometry(r,r+t,128).rotateX(-PI/2),mat('air',c,{basic:1,opacity:.3,depthWrite:false,side:T.DoubleSide}),-110,-.9,0);
  label(v,'air',`${L} dBA`,-110,3,-r-t,Math.max(1,r/260))
 }
}

/* ---------- data center ---------- */
function data(b){
 const W=196,D=96,H=20,q=kit(b.fixed,'shell'),rows=[-20,-12,-4,4,12,20],cold=[-16,0,16];
 q.box(0,-1,0,W+2,1,D+2,C.slab,.3);q.box(-111,-1,0,24,.9,D,'#2a3d48',.2);q.box(122,-1,0,48,.9,D,'#2a3d48',.2);
 for(const [x,z,w,d] of [[-46,0,.5,D-1],[46,0,.5,D-1],[0,-30,92,.5],[0,30,92,.5],[72,0,52,.5]])q.box(x,0,z,w,6,d,C.wallIn,.22);
 q.box(0,0,0,91,1.6,59,'#2c414e',.3);const tiles=[];for(let x=-44;x<=44;x+=4)tiles.push([x,1.63,0,0,.06,1,58]);for(let z=-28;z<=28;z+=4)tiles.push([0,1.63,z,0,90,1,.06]);bake(b.fixed);many(b.fixed,geo('BoxGeometry',1,.02,1),mat('shell','#456173'),tiles);
 b.low=new T.Group();b.root.add(b.low);shell(b,b.root,{w:W,d:D,h:H,win:[{side:2,at:[60,76,90],w:9,head:10}]});
 const R=kit(b.roof,'roof');R.box(0,H,0,W+2,1,D+2,'#33495a',.6);for(let i=0;i<6;i++)R.box(-70+i*28,H+1,-20,9,3,9,'#46606e',.4);bake(b.roof);
 const racks=[],lamps=[];rows.forEach((z,r)=>{const n=r===0||r===5?16:17,face=[-20,-4,12].includes(z)?1:-1;for(let i=0;i<n;i++){const x=(i-(n-1)/2)*2.7;racks.push([x,5.15,z]);for(let j=0;j<9;j++)lamps.push([x,2.25+j*.72,z+face*1.83])}});
 many(b.low,geo('BoxGeometry',2.45,7,3.6),mat('racks','#2c3c47',{roughness:.35,metalness:.4}),racks);many(b.low,geo('BoxGeometry',2.2,.14,3.2),mat('racks','#7f98a6'),racks.map(p=>[p[0],8.7,p[2]]));b.leds=many(b.low,geo('BoxGeometry',2,.12,.06),mat('racks','#63f0ff',{emissive:'#2fd8f4',emissiveIntensity:3.2,move:'led'}),lamps);b.leds.castShadow=false;
 for(const z of cold)floorPlate(b,b.low,0,1.68,z,47,4.3,0);for(const z of [-24.4,-8,8,24.4])floorPlate(b,b.low,0,1.68,z,47,4.3,1);
 b.level=open=>{b.roof.position.y=open*70;b.roof.visible=open<.98};

 b.make=(d,o)=>{
  const puffs=[],v=b.vars,e=kit(v,'equip'),a=kit(v,'air'),w=kit(v,'water'),c=kit(v,'controls'),p=kit(v,'power'),sh=kit(v,'shell'),dry=d.reject==='dry'||d.reject==='adia',gnd=d.reject==='ground',hot=tint(clamp(o.hot-4,84,98)),crah=[];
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
   const m=Math.max(n,3),ts=Math.min(.95,84/m/10.5);for(let i=0;i<n;i++){const z=-42+(i+.5)*84/m;if(!gnd){E.tower(b,v,-113,z,ts,i<need);w.pipe([[-91,15,z],[-104,15,z],[-104,9*ts,z],[-110,9*ts,z]],.5,C.cws);if(i<need){puffs.push([-113,12.2*ts,z,9*ts,46*ts,9,WET(o)]);for(const [a,q,sx,sz] of [[0,1,4*ts,.15],[1,0,.15,4*ts]])b.flow('water',[[-113+a*4.75*ts,8.6*ts,z+q*4.75*ts],[-113+a*4.75*ts,1.4,z+q*4.75*ts]],{c:'#8fe6ff',n:18,size:.5,spread:[sx,0,sz],v:()=>15})}}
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
  if(!dry&&!gnd)b.flow('water',[[-110,9,20],[-104,15,20],[-91,15,20],[-91,15,-30],[TW,15,-30],[TW,15,30]],{c:'#54eaa6',n:20,pipe:.9,bend:2.6,v:wv});
  if(d.liquid){for(const z of rows)b.flow('water',[[27,9.8,z],[-23,9.8,z],[-23,10.6,z+.8],[28.5,10.6,z+.8]],{c:C.cwr,c2:C.hot,at:.5,n:16,pipe:.34,v:()=>16});b.flow('water',[[28.5,10.6,0],[28.5,17,22],[28.5,17,56],[28.5,8,62]],{c:C.hot,n:10,pipe:.72,v:()=>16})}
  for(const z of rows)b.flow('power',[[50,16,-38],[50,16,z],[-22,16,z],[-22,9,z]],{c:PALE,n:12,pipe:.3,v:()=>30});b.flow('power',grid,{c:PALE,n:7,pipe:.3,bend:10,v:()=>34});b.flow('power',[[138,9,-32],[138,15,-38],[54,15,-38]],{c:PALE,n:10,pipe:.44,bend:2,v:()=>34});
  for(const z of cold)b.flow('controls',[[-18,5.4,z],[-18,17.4,z],[40,17.4,z],[40,17.4,z*1.5],[40.4,9,z*1.5]],{c:C.sig,n:5,pipe:.2,v:()=>26});b.flow('controls',[[40,17.4,-24],[-70,17.4,-30],[-70,9,-28]],{c:C.sig,n:4,pipe:.22,bend:3,v:()=>30});
  for(const z of rows)for(const x of [-15,0,15])b.arrow([x,10,z],[0,1,0],clamp(3+o.perRack*.32,4,15),true,'#ff6b3d')
 };
 const sRows=()=>Math.max(1,Math.round(b.d.solar/60*14)),airy=()=>b.d.reject==='dry'||b.d.reject==='adia';
 b.pins=[['chiller',()=>airy()?[-112,7,-30]:[b.d.n>5?-59.5:-70,7,b.d.n>3?-32:-28],'equip refrig'],['tower',()=>airy()||b.d.reject==='ground'?null:[-113,14,-10],'equip water'],['crah',()=>[42,9.4,14],'equip air'],['racks',()=>[3,9,20],'equip heat'],['aisle',()=>[-12,5,16],'air heat'],['floor',()=>[20,2,0],'air'],['headers',()=>[10,13,-28],'water'],['cdu',()=>b.d.liquid?[33,9,15]:null,'equip water'],['probe',()=>[18,6,17.6],'controls'],['ups',()=>[62,7.4,-18],'power'],['gen',()=>[116,10,12],'power'],
  ['solar',()=>b.d.solar>0?[160+(sRows()-1)*2.3,7,0]:null,'power equip'],['battery',()=>b.d.store>0?[120,7,32]:b.d.backup==='batt'?[116,6,-10]:null,'power equip'],['wall',()=>b.d.wall?[-126,b.d.reject==='ground'?7:b.d.reject==='tower'?17:12,-20]:null,'equip air'],['heatmain',()=>b.d.reuse!=='none'?[-108,8,-45]:null,'water heat'],['wells',()=>b.d.reject==='ground'?[-113,4,0]:null,'equip water']]
}

/* ---------- the town around them ---------- */
/** A round shape with bumps, for leaves. */
function leafy(r,detail){const g=new T.IcosahedronGeometry(r,detail),p=g.attributes.position,v=new T.Vector3();for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).divideScalar(r);const k=1+.11*Math.sin(v.x*7+v.y*5)*Math.sin(v.z*8-v.y*4)+.07*Math.sin(v.x*13-v.z*11);p.setXYZ(i,v.x*r*k,v.y*r*k,v.z*r*k)}g.computeVertexNormals();return g}
function town(){
 const g=new T.Group(),k=kit(g,'town'),homes=[],roofs=[],lit=[],trees=[],dash=[],tm=(c,o)=>mat('town',c,o);const STREET=[-170,135,578,1010];let seed=7;const rnd=()=>(seed=seed*16807%2147483647)/2147483647;
 const road=(x,z,w,d)=>k.box(x,-1.35,z,w,.3,d,'#1b2c38');road(420,-150,2300,30);road(420,160,2300,30);for(const x of STREET)road(x,5,30,280);for(const x of STREET)road(x,-560,26,790);for(const x of STREET)road(x,600,26,850);
 for(const z of [-150,160])for(let x=-700;x<1560;x+=26)dash.push([x,-1.02,z,0,10,1,.5]);many(g,geo('BoxGeometry',1,.05,1),tm('#9db4c0'),dash);
 const free=(x,z)=>!(Math.abs(x)<85&&Math.abs(z-12)<78)&&!(x>160&&x<552&&z>-150&&z<52)&&!(x>606&&x<980&&z>-150&&z<90)&&Math.abs(z+150)>24&&Math.abs(z-160)>24&&!STREET.some(r=>Math.abs(x-r)<32);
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
 bake(g);return g
}
window.SystemBuildings={town,list:[
 {key:'house',build:house,at:[0,0],box:[-34,34,-1,13,-21,29],yaw:.62,tilt:.74},
 {key:'school',build:school,at:[300,-60],box:[-106,212,-1,100,-54,56],yaw:.5,tilt:.5},
 {key:'data',build:data,at:[765,-40],box:[-122,205,-1,20,-52,60],yaw:.5,tilt:.72}]};
})();
