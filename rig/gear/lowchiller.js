/* Rig gear: a low-pressure centrifugal water chiller, cut open, about 12 feet long. Built in inches, comes back in feet.
   const c=Rig.Gear.lowChiller();
   c.userData.set({level:0..1 liquid in the evaporator, oil:0..1, heat:0..1 oil heater, run:'0:12' purge run time, lift:0..1 compressor, tube:true one tube lit, drum:true, disc:0 whole..1 burst})
   Part names: evapShell condShell evapTubes condTubes oneTube chCompressor chMotor chSuction chDischarge purge purgeDrum ruptureDisc ventPipe oilSump oilDrain chargeValve waterBox waterDrain drum. */
(function(){
'use strict';
const T=THREE,Rig=window.Rig,G=Rig.Gear||(Rig.Gear={}),{form,clamp}=Rig,PI=Math.PI,RAD=PI/180,L=124,E={y:27,z:8,r:19},C={y:63,z:-15,r:14.5},O={y:14,z:39,r:8,x:-40,l:30};
const STL=['stainless',{streak:[0,0,0,0],grain:[3,.002,.05,.03],rough:.23}],PAINT=['enamel',{color:'#7d9194'}],DARK=['powder',{color:'#23292d'}],IRON=['castIron',{color:'#4c565c'}],PIPE=['paint',{color:'#3f5963'}];
Object.assign(Rig.PARTS,{
 evapShell:['Evaporator','Refrigerant boils here and takes heat out of the water in the tubes. On a low-pressure chiller it runs in a vacuum.'],condShell:['Condenser','Hot vapor turns to liquid here and gives its heat to the tower water in the tubes.'],
 evapTubes:['Evaporator tubes','The building’s water runs inside. Refrigerant boils around the outside.'],condTubes:['Condenser tubes','Water from the cooling tower runs inside and carries the heat away.'],oneTube:['One tube','Water inside, refrigerant outside. Only this thin copper wall keeps them apart.'],
 chCompressor:['Centrifugal compressor','A fast wheel flings the vapor outward and squeezes it.'],chMotor:['Compressor motor','Turns the wheel.'],chSuction:['Suction pipe','Carries vapor from the evaporator to the compressor.'],chDischarge:['Discharge pipe','Carries hot vapor from the compressor to the condenser.'],
 purge:['Purge unit','Takes out air that leaks in, and sends the refrigerant back.'],purgeDrum:['Purge drum','A cold coil in here turns refrigerant back to liquid. Air will not condense, so it is let out.'],ruptureDisc:['Rupture disc','A thin disc that bursts at 15 psig, so the shell does not.'],ventPipe:['Vent pipe','Carries refrigerant from the rupture disc to the outdoors.'],
 oilSump:['Oil sump','Holds the compressor’s oil. A heater keeps refrigerant from soaking into it.'],oilDrain:['Oil drain','Where the oil comes out.'],chargeValve:['Charging valve','Low on the evaporator. Refrigerant goes in here.'],waterBox:['Water box','The cap on the end of the shell. Water turns around in it and goes back through the tubes.'],waterDrain:['Water box drain','Lets the water out. A leaking tube shows up here.'],drum:['Refrigerant drum','R-123 is sold in drums, because it is a liquid near room temperature.']});
/** A shell lying along x with a window in its front. `mid` and `wide` say where the window is, in degrees up from level. */
function shell(k,s,mid,wide,len=L){
 const b=k.at(0,s.y,s.z),w=s.r>10?.8:.4;b.lathe(PAINT,[[s.r,len/2],[s.r,-len/2],[s.r-w,-len/2],[s.r-w,len/2]],0,0,0,{seg:72,from:(-mid+wide/2)*RAD,arc:PI*2-wide*RAD,axis:'x'});
 for(const e of [mid-wide/2,mid+wide/2]){const a=e*RAD;b.box(['steel',{rough:.5}],len,w+.1,.35,0,Math.sin(a)*(s.r-w/2),Math.cos(a)*(s.r-w/2),{r:.05,s:1,rot:[PI/2-a,0,0]})}
 return b}
/** Liquid lying in a shell, filled to a share of its height. */
function pool(k,s,len,ink){const grp=k.at(0,s.y,s.z).group;grp.userData.keep=true;let was=-1;return f=>{
 f=clamp(f,0,1);if(Math.abs(f-was)<.004)return;was=f;while(grp.children.length){grp.children[0].geometry.dispose();grp.remove(grp.children[0])}if(f<=.004)return;
 const r=s.r-1,y=-r+2*r*f,a=Math.asin(clamp(y/r,-1,1)),P=[];for(let i=0;i<=36;i++){const t=a-i/36*(PI+2*a);P.push(new T.Vector2(Math.cos(t)*r,Math.sin(t)*r))}
 const m=new T.Mesh(new T.ExtrudeGeometry(new T.Shape(P),{depth:len,bevelEnabled:false}).rotateY(PI/2).translate(-len/2,0,0),ink);m.renderOrder=4;m.userData.loose=true;grp.add(m)}}
const wet=(color,glow,o=.42)=>new T.MeshStandardMaterial({color,roughness:.1,transparent:true,opacity:o,depthWrite:false,emissive:glow,emissiveIntensity:.35,side:T.DoubleSide});
G.lowChiller=()=>{
 const now={level:.44,oil:.55,heat:0,run:'0:12',lift:0,tube:false,drum:false,disc:0};let read=null;
 const m=Rig.gear((k,part)=>{
  const R={};
  // The two shells, their tubes and the plates that hold them.
  const ev=part('evapShell'),co=part('condShell');for(const [p,s,mid,wide] of [[ev,E,14,118],[co,C,20,120]]){shell(p,s,mid,wide);for(const x of [-1,1]){p.cyl(PAINT,s.r+1.7,1.6,x*L/2,s.y,s.z,{axis:'x',bevel:.2,seg:64});p.cyl(PAINT,s.r+1.7,1.3,x*(L/2+1.7),s.y,s.z,{axis:'x',bevel:.2,seg:64})}
   p.many('steel',form.cyl(.62,1.1,{seg:6,bevel:.08}),[-1,1].flatMap(x=>Array.from({length:22},(_,i)=>[x*(L/2+2.7),s.y+Math.sin(i/22*PI*2)*(s.r+.75),s.z+Math.cos(i/22*PI*2)*(s.r+.75),0,0,PI/2])))}
  const rows=(s,lo,hi)=>{const out=[];for(let y=lo,i=0;y<=hi;y+=2.5,i++)for(let z=-s.r+(i%2)*1.4;z<s.r;z+=2.8)if(Math.hypot(y,z)<s.r-2)out.push([0,s.y+y,s.z+z,0,0,PI/2]);return out},rod=form.cyl(.55,L-.4,{seg:9,bevel:0});
  part('evapTubes').many('copper',rod,rows(E,-E.r*.84,E.r*.02));part('condTubes').many('copper',rod,rows(C,-C.r*.74,C.r*.34));
  // One tube on its own, to follow from end to end.
  const one=part('oneTube');one.group.userData.keep=true;R.lit=new T.MeshStandardMaterial({color:'#c77b4a',roughness:.35,metalness:.6,emissive:'#ffae2e',emissiveIntensity:0});one.add(form.cyl(.72,L-.2,{seg:14,bevel:0}),R.lit,0,E.y+2.4,E.z+13.4,'x');
  for(let x=-40;x<=40;x+=40)for(const s of [E,C])k.box(['steel',{rough:.5,color:'#8d979c'}],.5,s.r*1.06,s.r*1.5,x,s.y-s.r*.3,s.z-s.r*.12,{r:.1,s:1});
  // Water boxes on both ends, with the pipes for the water on the right.
  const wb=part('waterBox');for(const s of [E,C])for(const x of [-1,1])wb.lathe(PIPE,[[0,8.6],[s.r*.55,8],[s.r+.4,5.2,1.5],[s.r+.4,0]],x*(L/2+2.4),s.y,s.z,{seg:56,axis:x>0?'x':'-x'});
  for(const s of [E,C])for(const u of [-1,1]){const y=s.y+u*s.r*.46,z=s.z+s.r;wb.cyl(PIPE,s.r*.2,9,L/2+6.4,y,z+1,{axis:'z'});wb.cyl(PIPE,s.r*.31,1.2,L/2+6.4,y,z+5.6,{axis:'z'})}
  const wd=part('waterDrain',L/2+6.4,E.y-E.r-.4,E.z+5);wd.cyl('brass',.8,3,0,-1,0);wd.cyl('brass',1.1,1.5,0,-2.2,0,{seg:6});wd.cyl('brass',.6,2.4,0,-2.4,1.8,{axis:'z'});wd.box(['plastic',{color:'#1f62c9'}],.7,.4,3,0,-.4,1.6,{r:.15});
  for(const x of [-1,1]){k.box(DARK,5,10,31,x*(L/2-9),4.6,E.z,{r:.4});k.box(DARK,5,C.y-C.r+1,13,x*(L/2-15),(C.y-C.r+1)/2,C.z-6,{r:.4})}
  // The compressor: motor, scroll, and the pipes in and out.
  const cp=part('chCompressor',-16,81,10);cp.group.userData.keep=true;R.comp=cp.group;cp.add(new T.TorusGeometry(9.4,5,22,60).rotateY(PI/2),IRON);cp.cyl(IRON,10,8.6,0,0,0,{axis:'x',bevel:.8,seg:52});cp.cyl(IRON,6.8,1.5,6.6,0,0,{axis:'x'});cp.many('steel',form.cyl(.45,.9,{seg:6,bevel:.05}),Array.from({length:14},(_,i)=>[4.7,Math.sin(i/14*PI*2)*8.6,Math.cos(i/14*PI*2)*8.6,0,0,PI/2]));
  const mo=cp.part('chMotor',-20.5,0,0);mo.cyl(['enamel',{color:'#5f767b'}],10.6,30,0,0,0,{axis:'x',bevel:1.4,seg:56});for(let x=-10;x<=10;x+=5)mo.ring(['enamel',{color:'#5f767b'}],10.6,.35,x,0,0,{axis:'x',thin:6,seg:52});mo.box(DARK,10,6.4,9,0,13,0,{r:.5});
  for(const x of [-44,-28])k.box(PAINT,3,26,15,x,E.y+E.r+11.6,10,{r:.3});
  const su=part('chSuction');su.tube(PAINT,[[17,E.y+E.r-2,10],[17,81,10],[-8.6,81,10]],5.4,{bend:10,seg:28});su.cyl(PAINT,7.4,1.3,17,E.y+E.r+2.4,10);su.cyl(PAINT,7,1.3,-8.8,81,10,{axis:'x'});
  part('chDischarge').tube(PAINT,[[-16,93,10],[-16,102,10],[-16,102,C.z],[-16,C.y+C.r-2,C.z]],4,{bend:7,seg:24});
  // The purge: a small cooling unit on the highest point of the condenser.
  const py=C.y+C.r,pu=part('purge',38,py,C.z);pu.box(['paint',{color:'#d8d4c4'}],19,20,13,0,14,0,{r:.7});for(const x of [-7,7])pu.box(DARK,1.4,5,10,x,2.4,0,{r:.2});for(let i=0;i<6;i++)pu.box(DARK,7,.5,.2,-4.4,7.4+i*1.1,6.5,{r:.1});read=Rig.print(520,210,(g,w,h)=>{g.fillStyle='#0b1a14';g.fillRect(0,0,w,h);g.fillStyle='#7df0a8';g.textAlign='center';g.font='700 34px Inter,Arial,sans-serif';g.fillText('RUN TIME TODAY',w/2,54);g.font='800 116px ui-monospace,Menlo,monospace';g.fillText(now.run,w/2,170);g.textAlign='left'},{lit:false});pu.print(read,14,5.7,0,19.6,6.6);
  const pd=part('purgeDrum',20,py+15,C.z+2);pd.cyl(STL,4.9,1.3,0,9,0);pd.cyl(STL,4.9,1.3,0,-9,0);pd.cyl('glass',4.5,17,0,0,0,{seg:36});pd.helix('copper',2.5,1.7,7,.36,0,-3,0);pd.tube('copper',[[0,-9.6,0],[0,-16.4,0]],.6);pd.tube('copper',[[3.2,-9.4,0],[3.2,-12.4,0],[6,-12.4,0],[6,-15,0]],.4,{bend:.9});pd.tube('copper',[[0,9.6,0],[0,24,0],[0,24,5]],.5,{bend:1.6});pd.tube('copper',[[4,5,0],[9,5,0]],.4);
  // The rupture disc between two flanges, and its pipe to the outdoors.
  const rx=50,ry=E.y+E.r-.6,rd=part('ruptureDisc',rx,ry,10);rd.cyl(PAINT,3.4,4,0,1.8,0);rd.cyl(STL,5.4,1.2,0,4.2,0);rd.cyl('glass',3.7,8,0,8.8,0,{seg:36});rd.cyl(STL,5.4,1.2,0,13.4,0);for(let i=0;i<6;i++)rd.cyl(STL,.35,9.4,Math.cos(i*PI/3)*4.7,8.8,Math.sin(i*PI/3)*4.7);
  const dm=new T.MeshStandardMaterial({color:'#e9a23a',roughness:.35,metalness:.55,side:T.DoubleSide});const whole=rd.at(0,7.6,0);whole.group.userData.keep=true;whole.lathe(dm,[[0,1.1],[1.7,.9,1],[3.4,0]],0,0,0,{seg:40});R.whole=whole.group;const torn=rd.at(0,7.6,0);torn.group.userData.keep=true;for(let i=0;i<6;i++){const q=torn.at(0,0,0,[0,i*PI/3,0]);q.plate(dm,[[-1.7,0],[1.7,0],[0,3.1]],.08,0,0,3.2,{bevel:0,rot:[-.25,0,0]})}torn.group.visible=false;R.torn=torn.group;
  const vp=part('ventPipe',rx,ry,10);vp.cyl('galv',2.9,118,0,73,0,{seg:28});vp.lathe('galv',[[0,3.4],[7.4,0],[7.2,-.5],[0,2.6]],0,137,0,{seg:32});for(let i=0;i<3;i++)vp.cyl('galv',.25,6,Math.cos(i*2.1)*3,134.6,Math.sin(i*2.1)*3);
  const rf=k.at(rx,152,8);rf.box('concrete',58,5,46,0,0,0,{r:.2});rf.box(['rubber',{color:'#3b4247'}],58,.7,46,0,2.8,0,{r:.1});rf.lathe('galv',[[3,5],[3.6,4.4],[7,.4]],0,2.8,2,{seg:28});
  // The oil sump, with its heater and drain.
  const os=part('oilSump');shell(os,O,24,150,O.l);os.group.children.at(-1).position.x=O.x;const box=k.at(O.x,0,0);for(const x of [-1,1]){os.cyl(PAINT,O.r+.6,1,O.x+x*O.l/2,O.y,O.z,{axis:'x',seg:40});os.box(DARK,2,O.y-4,11,O.x+x*(O.l/2-3),(O.y-4)/2-.2,O.z,{r:.2})}
  R.hot=new T.MeshStandardMaterial({color:'#8b5a3c',roughness:.4,metalness:.5,emissive:'#ff5a1e',emissiveIntensity:0});os.add(form.cyl(.55,O.l-4,{seg:12,bevel:.1}),R.hot,O.x,O.y-3.6,O.z,'x').userData.keep=true;os.tube(PAINT,[[O.x-6,O.y+O.r-1,O.z],[O.x-6,60,O.z-4],[O.x-6,72,18]],1.2,{bend:4});
  const od=part('oilDrain',O.x+O.l/2+1,O.y-4.8,O.z);od.cyl('brass',.7,3.6,1.4,0,0,{axis:'x'});od.cyl('brass',1.1,1.4,2.8,0,0,{axis:'x',seg:6});od.box(['plastic',{color:'#c62a22'}],2.8,.4,.7,2.6,1.5,0,{r:.15});od.tube('copper',[[3.6,0,0],[8.6,0,0],[8.6,-2.6,0]],.5,{bend:1.4});const can=od.at(8.6,-9.1,0);can.sleeve('glass',4.4,7.6,.2,0,3.8,0,{seg:32});can.cyl('glass',4.4,.3,0,.15,0);const cl=can.at(0,.35,0);cl.group.userData.keep=true;cl.add(new T.CylinderGeometry(4.1,4.1,1,32).translate(0,.5,0),wet('#d79a2b','#7a4c08',.8));cl.group.scale.y=.01;R.can=cl.group;
  R.oil=pool(box,O,O.l-1.4,wet('#d79a2b','#7a4c08',.6));R.level=pool(k,E,L-1.6,wet('#5dbfe4','#17607f'));pool(k,C,L-1.6,wet('#8fd0e6','#1c5b78'))(.1);
  // The charging valve, low on the evaporator, and a drum to feed it.
  const cv=part('chargeValve',24,0,0);cv.tube('copper',[[0,E.y-E.r+1,E.z],[0,5.4,E.z],[0,5.4,31]],1.1,{bend:2});cv.cyl('brass',1.7,3.4,0,5.4,31,{axis:'z'});cv.cyl('brass',.6,2.6,0,7.6,31);cv.lathe(['plastic',{color:'#c62a22'}],[[0,.5],[1.8,.4,.2],[1.9,-.3,.2],[0,-.4]],0,9.2,31,{seg:8});
  const dr=part('drum',50,0,52);dr.group.userData.keep=true;dr.cyl(['paint',{color:'#8f9a96'}],10.4,29,0,14.6,0,{bevel:.5,seg:48});for(const y of [9.6,19.6])dr.ring(['paint',{color:'#8f9a96'}],10.5,.45,0,y,0,{thin:8,seg:48});dr.cyl('brass',1,2.4,-5,30,0);dr.tube(['rubber',{color:'#23282c'}],[[-5,30.6,0],[-5,38,0],[-15,34,-4],[-26,9,-14],[-26,5.4,-18.6]],.75,{soft:true,bend:5});const lb=new T.CylinderGeometry(10.46,10.46,8,30,1,true,-.62,1.24);dr.add(lb,Rig.print(900,560,(g,w,h)=>{g.fillStyle='#f6f5ef';g.fillRect(0,0,w,h);g.fillStyle='#17485e';g.fillRect(0,0,w,120);g.fillStyle='#fff';g.textAlign='center';g.font='700 60px Inter,Arial,sans-serif';g.fillText('REFRIGERANT',w/2,82);g.fillStyle='#12181c';g.font='800 230px Inter,Arial,sans-serif';g.fillText('R-123',w/2,390);g.textAlign='left'}),0,14.6,0);R.drum=dr.group;
  return R});
 const R=m.userData.refs;m.userData.now=now;m.userData.shells={E:{y:E.y/12,z:E.z/12,r:E.r/12},C:{y:C.y/12,z:C.z/12,r:C.r/12},O:{x:O.x/12,y:O.y/12,z:O.z/12,r:O.r/12},L:L/12};
 m.userData.set=(v={})=>{const run=now.run;Object.assign(now,v);R.level(now.level);R.oil(now.oil);R.hot.emissiveIntensity=now.heat*1.6;R.comp.position.y=81+now.lift*24;R.lit.emissiveIntensity=now.tube?1.25:0;R.drum.visible=!!now.drum;R.whole.visible=now.disc<.5;R.torn.visible=now.disc>=.5;R.can.scale.y=Math.max(.01,(.55-now.oil)*13);if(now.run!==run)read.userData.redraw();return now};
 m.userData.set();return m};
})();
