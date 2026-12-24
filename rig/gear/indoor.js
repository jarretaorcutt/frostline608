/* Rig gear: an upflow air handler, about 3 tons, in inches. Return air comes in at the bottom, goes up through the filter, the A-coil and the blower, and leaves at the top.
   Rig.Gear.indoor({meter:'orifice'}) swaps the expansion valve for a fixed orifice. refs.runs holds the pipe paths so refrigerant can be shown inside them.
   Parts: airCabinet, coilDoor, blowerDoor, filter, evaporator, drainPan, txv, bulb, distributor, suctionHeader, blower, blowerWheel, controls, supplyDuct, returnBox. */
(function(){
'use strict';
const T=THREE,Rig=window.Rig,PI=Math.PI,{form,V}=Rig,G=Rig.Gear||(Rig.Gear={}),P=Rig.prints||(Rig.prints={}),H=G.bits||(G.bits={});
P.filter=()=>Rig.print(700,60,(g,w,h)=>{g.fillStyle='#e9e4d4';g.fillRect(0,0,w,h);g.fillStyle='#2a5d3a';g.font='800 30px Inter,Arial,sans-serif';g.fillText('20×20×1   MERV 8   AIR FLOW ▲ ▲ ▲ ▲ ▲ ▲',16,41)});

/** Thermostatic expansion valve. Liquid comes in at -x, the mix leaves at +x, the powerhead is on top. */
H.txv=k=>{
 k.cyl('brass',.56,2.1,0,0,0,{bevel:.08,seg:28});k.cyl('brass',.72,.5,0,-.95,0,{seg:6,bevel:.05});k.cyl('brass',.5,.4,0,-1.3,0,{bevel:.1});
 k.cyl('brass',.34,1.7,-1.05,-.2,0,{axis:'x'});k.cyl('brass',.52,.55,-1.75,-.2,0,{axis:'x',seg:6,bevel:.05});k.cyl('brass',.36,1.7,1.05,-.2,0,{axis:'x'});k.cyl('brass',.54,.55,1.72,-.2,0,{axis:'x',seg:6,bevel:.05});
 k.cyl('brass',.4,.5,0,1.25,0);k.lathe('steel',[[0,.62],[.5,.6,.2],[1.28,.24,.16],[1.34,.05,.05],[1.28,-.12,.1],[.4,-.3,.1],[0,-.3]],0,1.78,0,{seg:40});k.cyl('brass',.12,.4,.0,2.5,0);
 k.cyl('brass',.16,.9,.35,.2,-.7,{axis:'z'})};
/** A squirrel cage blower wheel, axle along x. */
form.cage=(R,w,n=44)=>{const L=[];const blade=form.plate([[0,0],[R*.17,R*.035,.1],[R*.2,R*.1],[R*.17,R*.055,.1],[0,R*.02]],w,{bevel:0,steps:3});for(let i=0;i<n;i++){const f=i/n*PI*2;L.push([blade,new T.Matrix4().makeRotationZ(f).multiply(new T.Matrix4().makeTranslation(R*.8,0,0))])}
 for(const z of [-w/2,w/2])L.push([new T.TorusGeometry(R*.99,R*.018,6,56),new T.Matrix4().makeTranslation(0,0,z)]);L.push([new T.CylinderGeometry(R*.97,R*.97,.06,56).rotateX(PI/2),new T.Matrix4()]);return form.merge(L).rotateY(PI/2)};

const W=21,D=22,X=W/2,Z=D/2,ZF=Z-1.15,VX=-5.4,VY=20.6;   // ZF: how far forward the pipes of the coil run. VX, VY: where the metering device sits
/** What belongs to an expansion valve on the pipe that leaves the coil. The vapor runs to the left here, so it meets the bulb first and the equalizer line after it.
    The bulb lies along the front of the pipe, a little under the middle: at 4 o'clock, where oil in the bottom of the pipe cannot fool it. */
function bulbLines(k,part){const y=33.1,z=ZF-.42,by=y-.37,bz=z+.64,b=part('bulb',-2.2,by,bz);b.cyl('copper',.3,3,0,0,0,{axis:'x',bevel:.14});
 for(const x of [-.9,.9])b.add(new T.TorusGeometry(.62,.06,6,28).scale(1.22,.78,1).rotateY(PI/2).rotateX(PI/6),'steel',x,.22,-.38);
 k.wire('copper',[[VX,VY+2.7,ZF-.6],[VX-.2,VY+4.4,ZF-.3],[VX+.6,28,ZF+.4],[VX-1.3,30.6,ZF+.5],[VX-.7,by-.1,bz+.1],[-3.6,by,bz]],.05,{seg:6,steps:40});k.at(VX+.6,26.2,ZF+.3).add(form.helix(.62,.16,3,.05),'copper',0,0,0,[PI/2,0,0]);
 k.wire('copper',[[VX+.35,VY+.2,ZF-1.7],[VX+.1,VY+2.4,ZF-1.9],[VX-1.6,28,ZF-1.7],[-7.2,31,ZF-1.2],[-7.2,y-.2,ZF-.66]],.07,{seg:6,steps:30});k.cyl('brass',.14,.4,-7.2,y-.5,ZF-.66,{bevel:.03})}
/** The same valve with its bulb and lines as a machine of its own, in inches, for a coil that shows one metering device after the other. Add it to the air handler's inside: ind.children[0]. */
G.txvKit=()=>Rig.gear((k,part)=>{H.txv(part('txv',VX,VY,ZF-.6));bulbLines(k,part)},{scale:1});
G.indoor=(o={})=>Rig.gear((k,part)=>{
 const skin=['paint',{color:'#8d979c'}],inner='galv',refs={runs:{}};
 // Return box and filter rack
 const ret=part('returnBox');ret.box(inner,W,.12,D,0,.2,0,{r:.03,s:1});ret.box(inner,W,11.8,.12,0,6,-Z,{r:.03,s:1});ret.box(inner,.12,11.8,D,X,6,0,{r:.03,s:1});ret.box(inner,W,11.8,.12,0,6,Z,{r:.03,s:1});for(const y of [.4,11.6])ret.box(inner,.3,.8,D,-X,y,0,{r:.04,s:1});for(const z of [-Z+.5,Z-.5])ret.box(inner,.3,11.8,1,-X,6,z,{r:.04,s:1});
 const fl=part('filter',0,13,0);fl.group.userData.out=[0,0,24];fl.box('paper',19.6,1,20.4,0,0,0,{r:.06});const pleat=[];for(let i=0;i<30;i++)pleat.push([-9+i*.62,0,0]);
 fl.many(['media',{color:'#dfe6e8'}],form.plate([[-.31,-.36],[0,.36],[.31,-.36],[.27,-.36],[0,.28],[-.27,-.36]],18.8,{bevel:0}),pleat);fl.box('paper',18,.08,.5,0,.5,-4.5);fl.box('paper',18,.08,.5,0,.5,4.5);fl.box('paper',.5,.08,18,-4.5,.5,0);fl.box('paper',.5,.08,18,4.5,.5,0);fl.print(P.filter(),16,.9,0,0,10.23);
 refs.pleats='filter';
 for(const s of [-1,1])k.box(inner,.7,.1,D-1,s*(X-.5),12.35,0,{r:.02,s:1});

 // Cabinet: three insulated sides, four corner rails, a divider
 const cab=part('airCabinet');for(const s of [-1,1]){cab.box(skin,.14,39.6,D,s*X,32.2,0,{r:.05});cab.box('foil',.4,38.8,D-1,s*(X-.3),32.2,0,{r:.04,s:1})}cab.box(skin,W,39.6,.14,0,32.2,-Z,{r:.05});cab.box('foil',W-1,38.8,.4,0,32.2,-Z+.3,{r:.04,s:1});
 for(const s of [-1,1])cab.box(skin,1.1,39.6,.5,s*(X-.5),32.2,Z-.2,{r:.08});for(const y of [12.6,34.4,51.8])cab.box(skin,W,1,.5,0,y,Z-.2,{r:.08});
 const door=(name,y,h)=>{const p=part(name,0,y,Z+.12);p.group.userData.out=[0,0,20];p.box(skin,W-.3,h,.22,0,0,0,{r:.1});p.box(skin,W-3,h-3,.1,0,0,.14,{r:.05});p.box('plastic',4.4,.9,.5,0,h/2-1.7,.3,{r:.2});for(const x of [-1,1])for(const q of [-1,1])p.add(form.screw(.17),'steel',x*(X-.8),q*(h/2-.7),.12,'z');return p};
 door('coilDoor',23.5,20.6);door('blowerDoor',43.1,16.2);

 // Drain pan and drain
 const pan=part('drainPan',0,15,0);pan.group.userData.eye=[7.4,.4,Z+1.9];pan.add(form.plate(form.rect(W-1.4,D-1.6,1),.2,{bevel:.06,holes:[form.rect(8,14,.6)]}),['plastic',{color:'#23282b'}],0,0,0,[PI/2,0,0]);
 for(const [w,d,x,z] of [[W-1.4,.2,0,Z-.9],[W-1.4,.2,0,-Z+.9],[.2,D-1.6,X-.8,0],[.2,D-1.6,-X+.8,0],[8.2,.2,0,7],[8.2,.2,0,-7],[.2,14,4.1,0],[.2,14,-4.1,0]])pan.box(['plastic',{color:'#23282b'}],w,1.5,d,x,.7,z,{r:.05,s:1});
 pan.cyl(['plastic',{color:'#e8ecec'}],.55,2.4,7.4,.4,Z+.2,{axis:'z'});pan.tube(['plastic',{color:'#e8ecec'}],[[7.4,.4,Z+1.2],[7.4,.4,Z+2.6],[7.4,-3.2,Z+2.6],[9.4,-3.2,Z+2.6],[9.4,-1.2,Z+2.6],[13,-1.2,Z+2.6],[13,-14.6,Z+2.6]],.5,{bend:.55});for(const p of [[7.4,-3.2],[9.4,-3.2],[9.4,-1.2]])pan.ball(['plastic',{color:'#dfe5e5'}],.66,p[0],p[1],Z+2.6);

 // A-coil: two slabs that lean together. Tubes run front to back, so the bends face you.
 const ev=part('evaporator',0,16.4,0);ev.group.userData.eye=[0,9,Z-2];const len=17.6,th=2.5,lean=.4,dep=16.6,rows=14,gap=len/rows;refs.runs.evap=[];
 for(const s of [-1,1]){const slab=ev.at(s*4.35,8.1,0,[0,0,s*lean]);slab.box(['fins',{axis:'z',pitch:150}],th,len,dep,0,0,0,{r:.02,s:1});for(const z of [-dep/2,dep/2])slab.box('galv',th+.5,len+.5,.08,0,0,z,{r:.02,s:1});
  const U=[];for(let c=0;c<3;c++)for(let i=0;i<rows/2;i++)for(const e of [1,-1]){const y=-len/2+gap*(2*i+1+(e<0?0:0))+(c%2?gap*.5:0)-(e<0?gap:0);if(y-gap/2<-len/2||y+gap/2>len/2)continue;U.push([(c-1)*.82,y,e*(dep/2+.03),0,e>0?PI:0,0])}slab.many('copper',form.ubend(gap,.17),U.map(u=>[u[0],u[1],u[2],0,u[4]?0:PI,0]));
  // One path that snakes through the slab, for the flow
  const P2=[];for(let i=0;i<rows;i++){const y=-len/2+gap*(i+.5),a=i%2?-1:1;P2.push([0,y,a*dep/2],[0,y,-a*dep/2])}const c=Math.cos(s*lean),n=Math.sin(s*lean);refs.runs.evap.push(P2.map(([x,y,z])=>[s*4.35+x*c-y*n,16.4+8.1+x*n+y*c,z]))}
 ev.add(form.plate([[-1.2,0],[1.2,0],[1.2,.2],[-1.2,.2]],dep+.3,{bevel:.02}),'galv',0,16.9,0);ev.add(form.plate([[-7.4,.4],[7.4,.4],[.9,16.4],[-.9,16.4]],.06,{bevel:0}),'galv',0,0,-dep/2-.4);

 // Liquid in, valve, distributor, feeders
 const zf=Z-1.15,lx=-X-.2,runs=refs.runs;
 const lq=part('coilLiquidStub');runs.liquidIn=[[lx-2,18.4,8.2],[-9,18.4,8.2],[-9,20.4,8.2],[-9,20.4,zf-.6],[-8.6,20.4,zf-.6],[-7.2,20.4,zf-.6]];lq.tube('copper',runs.liquidIn.filter((_,i)=>i!==4),.1875,{bend:.55});
 const vx=-5.4,vy=20.6,tx=part(o.meter==='orifice'?'orifice':'txv',vx,vy,zf-.6);
 if(o.meter==='orifice'){tx.cyl('brass',.5,2.6,0,-.2,0,{axis:'x'});tx.cyl('brass',.68,.8,-.3,-.2,0,{axis:'x',seg:6,bevel:.05});tx.cyl('brass',.66,.7,.8,-.2,0,{axis:'x',seg:6,bevel:.05})}else H.txv(tx);
 const ds=part('distributor'),dx=vx+2.9,dy=vy-.2,dz=zf-.6,cone=[[0,.9],[.5,.9,.1],[.56,.4],[.28,-.7],[0,-.7]];ds.group.userData.eye=[dx,dy,dz];ds.lathe('brass',cone,dx,dy,dz,{seg:28,axis:'-x'});runs.feeders=[];
 for(const s of [-1,1])for(let i=0;i<3;i++){const y=[-6.2,-.6,5][i],c=Math.cos(s*lean),n=Math.sin(s*lean),ex=s*4.35-y*n-s*.82*c*0,ey=16.4+8.1+y*c,a=[vx+3.7,vy-.2+(i-1)*.2,zf-.6+s*.15],p=[a,[vx+4.5,vy-.2+(i-1)*.5+s*.3,zf-.5+i*.1],[ex*.6+(vx+4)*.4,(ey+vy)/2+(s>0?1:-.4),zf-.15+i*.12],[ex,ey,dep/2+.55],[ex,ey,dep/2]];runs.feeders.push(p);ds.wire('copper',p,.1,{steps:26,seg:8})}

 // Suction header and line out
 const sh=part('suctionHeader');const hx=8.4;for(const s of [-1,1])for(let i=0;i<2;i++){const y=[-3.4,3][i],c=Math.cos(s*lean),n=Math.sin(s*lean),ex=s*4.35-y*n+.7*c,ey=16.4+8.1+y*c+.7*n;sh.tube('copper',[[ex,ey,dep/2],[ex,ey,zf+.5+(s<0?.5:0)],[hx,ey+(s<0?.8:0),zf+.5+(s<0?.5:0)]],.21,{bend:.5})}
 sh.cyl('copper',.44,14.6,hx,25.6,zf+.6,{bevel:.1});runs.suctionOut=[[hx,31.6,zf+.6],[hx,33,zf+.6],[hx,33.1,zf-.7],[-7.2,33.1,zf-.7],[-9.2,33.1,zf-.7],[-9.2,26.4,zf-.7],[-9.2,26.4,5.4],[lx-2,26.4,5.4]];
 sh.tube('copper',[[hx,31.6,zf+.6],[hx,33.1,zf-.7],[-9.2,33.1,zf-.7],[-9.2,26.4,zf-.7],[-9.2,26.4,5.4],[lx-2,26.4,5.4]].map((p,i)=>i===1?[hx,33.1,zf+.0]:p),.4375,{bend:1.1});runs.suctionOut=[[hx,31.6,zf+.6],[hx,33.1,zf],[-9.2,33.1,zf-.7],[-9.2,26.4,zf-.7],[-9.2,26.4,5.4],[lx-2,26.4,5.4]];
 if(o.meter!=='orifice')bulbLines(k,part);
 // Blower deck, housing, wheel and motor
 k.box(inner,W-.6,.12,D-.8,0,34.2,0,{r:.03,s:1});
 const bw=part('blower',0,43.6,-.6);bw.group.userData.eye=[0,0,4];const R0=7.2,sp=[];for(let i=0;i<=40;i++){const f=i/40,a=-PI*.5+f*PI*1.5,r=6.1+f*2.4;sp.push([Math.cos(a)*r*1.0,Math.sin(a)*r])}
 const shell=[...sp.map(([a,b])=>[-a,b]),[-1.0+0,8.4],[8.5,8.4],[8.5,2]];const side=(x)=>bw.add(form.plate(shell.map(([a,b])=>[a,b]),.09,{bevel:.02,holes:[[0,0,4.7]]}),inner,x,0,0,[0,PI/2,0]);side(-5.4);side(5.4);
 const wrap=[];for(const [a,b] of sp)wrap.push([-a,b]);for(let i=0;i<wrap.length-1;i++){const [a,b]=wrap[i],[c,d]=wrap[i+1],l=Math.hypot(c-a,d-b);bw.box(inner,10.8,.08,l*1.06,0,(b+d)/2,-(a+c)/2,{r:.01,s:1,rot:[Math.atan2(d-b,c-a),0,0]})}
 for(const x of [-5.45,5.45])bw.add(new T.TorusGeometry(4.75,.22,8,48).rotateY(PI/2),inner,x,0,0);
 const wheel=part('blowerWheel',0,43.6,-.6);wheel.group.userData.spin=1;wheel.add(form.cage(5.2,10),['steel',{color:'#aeb6bb',side:T.DoubleSide}]);wheel.cyl('steel',.25,13,0,0,0,{axis:'x'});
 const mo=part('blowerMotor',0,43.6,-.6);mo.lathe('enamel',[[0,2.6],[1,2.55,.3],[2.6,2.2,.4],[2.7,1.8,.1],[2.7,-1.8,.1],[2.6,-2.2,.4],[1,-2.55,.3],[0,-2.6]],7.2,0,0,{seg:36,axis:'x'});for(let i=0;i<3;i++){const f=i*2.094+.5;mo.box('steel',.1,.7,3.6,5.7,Math.cos(f)*3.6,Math.sin(f)*3.6,{r:.02,s:1,rot:[f,0,0]})}
 // Controls: transformer, board, float switch wire
 const ct=part('controls',-6.4,46.6,Z-2.4);ct.box(inner,6.4,7.4,.1,0,0,-.4,{r:.03,s:1});ct.box(['plastic',{color:'#1d6b46',rough:.6}],4.4,3.4,.1,-.4,1.6,0,{r:.04});for(let i=0;i<4;i++)ct.box(['plastic',{color:i%2?'#1b1d20':'#d9dde0'}],.8,.7,.6,-1.8+i*.95,2.4,.3,{r:.05});for(let i=0;i<7;i++)ct.box('brass',.22,.24,.3,-2.1+i*.42,.35,.2,{r:.03,s:1});ct.cyl('aluminum',.3,.8,1.2,1.2,.4,{axis:'z'});
 ct.box('steel',2.3,2,1.7,-.9,-2.1,.7,{r:.08});ct.box(['plastic',{color:'#c9a24b'}],1.5,2.3,1.4,-.9,-2.1,.7,{r:.12});for(const [c,x] of [['#c33',-1.9],['#c9b23a',-1.4],['#2f8f4a',-.9],['#e8e8e8',-.4],['#3a78c9',.1]])ct.wire(['rubber',{color:c,rough:.5}],[[x,.3,.4],[x+.2,-.9,.9],[x*.2+1.7,-1.5,.95],[2.3+x*.06,-2.5,.5],[2.4+x*.06,-2.95,.1],[2.4+x*.06,-2.95,-.42]],.06);ct.ring('rubber',.3,.09,2.35,-2.95,-.34,{axis:'z',seg:24});ct.cyl(['plastic',{color:'#0c0e10'}],.27,.03,2.35,-2.95,-.335,{axis:'z'});
 // Supply plenum
 const su=part('supplyDuct',0,52,0);for(const s of [-1,1]){su.box(inner,.1,14,D-1.6,s*(X-.8),7.2,0,{r:.02,s:1});su.box(inner,W-1.6,14,.1,0,7.2,s*(Z-.8),{r:.02,s:1})}for(const y of [.4,14])for(const s of [-1,1]){su.box(inner,1,.3,D-1,s*(X-.6),y,0,{r:.03,s:1});su.box(inner,W-1,.3,1,0,y,s*(Z-.6),{r:.03,s:1})}
 return refs});
})();
