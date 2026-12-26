/* Rig gear: one air conditioner and the five sets of tools that fix it, all on one slab. It borrows its machines from service, bench, outdoor and fridge,
   and its numbers from bench/model.js, so a cylinder swells and a vacuum behaves as they do on the recovery bench.
   const m=Rig.Gear.recoveryJob(); rig.add(m); rig.add(m.userData.micron); m.userData.attach(rig);
   m.userData.set({
     kind:'split'|'fridge'       the outdoor unit, or a sealed refrigerator in its place
     hose:null|'feed'|'gas'|'vac'|'charge'   which hose is on: recovery machine, nitrogen, pump or new refrigerant
     from:'liquid'|'suction'     the valve the recovery hose is on
     bare:true                   service ports with their caps on and no core tools
     t:0..18, wait:0..10         minutes the recovery machine has run, then minutes it has been off
     net, temp                   pounds in the recovery cylinder and its temperature, when you want to set them yourself. `warm` 0..1 is the sun on it
     run:0|1                     recovery machine on          ounces:0..5   what has come out of the refrigerator
     screw:0..1, psi             nitrogen regulator and what it sends out    leak:0..1  soap bubbles growing on the drier's right flare
     pump:0|1, microns, atPump   the vacuum
     wet:0..1, boil:0..1         water lying in the piece of pipe you can see into. show it with pipe:true
     trace:-1|0..10              minutes drawn on the three standing tests, -1 hides them
     given:0..8                  pounds weighed in from the new cylinder, which stands on the scale while hose is 'charge'
     oil:0..1                    the oil in the compressor, foaming     iso:0..1  valve at the core tool })
   m.userData.now has every value, plus psi, lb, full, head. m.userData.spots() gives the two places the micron gauge can go. */
(function(){
'use strict';
const T=THREE,Rig=window.Rig,G=Rig.Gear,H=G.bits,M=window.Bench.model,PI=Math.PI,{clamp,mix}=Rig,V=(x,y,z)=>new T.Vector3(x/12,y/12,z/12),FONT='Inter,Arial,sans-serif',font=(g,px,w=700)=>{g.font=`${w} ${px}px ${FONT}`};
const AT={unit:[-31.2,0,0],drier:[1,14,10.2],pump:[21,0,24],mac:[42,0,20],scale:[61,0,12],n2:[36,0,-8],fresh:[56,0,-7],fridge:[-30,0,-3],g:[-58,24.5,13],pipe:[-1,7.4,31]},PORT={suction:[-16.15,10.3,8.97],liquid:[-16.25,7.4,11.49]},SEAT=[AT.scale[0],2.25,AT.scale[2]],START=12.4,WC=47.7,TARE=28.7;

/* What happens minute by minute, worked out once. */
const RUN=(()=>{const s=M.system({lb:6.875,amb:80}),c=M.cylinder({lb:START}),list=[];const add=r=>list.push({psi:M.gauge(M.systemP(s)).n,lb:c.lb,T:c.T,head:M.psig(M.cylinderP(c)),liquid:!!r?.liquid});add({liquid:true});for(let i=0;i<180;i++)add(M.recover(s,c,{on:true,out:true,cores:false,from:M.inside(s).liquid>.02?'liquid':'vapor'},.1));return list})();
const BACK=(()=>{const s=M.system({lb:6.875,amb:80}),c=M.cylinder({lb:START});for(let i=0;i<118;i++)M.recover(s,c,{on:true,out:true,cores:false,from:M.inside(s).liquid>.02?'liquid':'vapor'},.1);const o=[];for(let i=0;i<=20;i++){o.push(M.gauge(M.systemP(s)).n);M.settle(s,.5)}return o})();
/* Three systems with the pump shut off: tight and dry, wet, and leaking. */
const TEST=[['A',{dry:330,vapor:50,held:.006}],['B',{dry:180,vapor:270,held:.106}],['C',{dry:330,vapor:90,held:.008,leak:255}]].map(([k,o])=>({k,list:M.stand(M.system({lb:0,inOil:0,amb:80,...o}),10)}));
const at=(l,i)=>{i=clamp(i,0,l.length-1);const a=Math.floor(i),b=Math.min(l.length-1,a+1);return mix(l[a],l[b],i-a)};

Object.assign(Rig.PARTS=Rig.PARTS||{},{recShell:['Recovery machine','Pulls refrigerant out of a system and pushes it into the cylinder.'],recPanel:['Recovery machine','Pulls refrigerant out of a system and pushes it into the cylinder.'],recLow:['Inlet gauge','The pressure in the system, where the refrigerant comes from.'],recHigh:['Outlet gauge','The pressure the machine is pushing against.'],
 tankBody:['Recovery cylinder','Gray with a yellow top. Made to be refilled, one kind of refrigerant at a time.'],tankTag:['Cylinder tag','WC is the pounds of water it could hold. TW is its weight empty.'],tankVapor:['Vapor valve','Opens to the top of the cylinder.'],tankLiquid:['Liquid valve','Its tube reaches the bottom.'],scalePad:['Refrigerant scale','Weight is the only honest way to know how much is inside.'],scaleRemote:['Scale handset','Shows the weight.'],
 n2Body:['Dry nitrogen','For pressure testing. It has no water in it and does not react.'],n2Reg:['Regulator','Brings about 2,000 psi in the tank down to what the system can take.'],n2Screw:['Regulator screw','In raises the pressure. Out lowers it.'],n2Valve:['Nitrogen tank valve','Back the regulator screw out first. Stand to one side and open it slowly.'],
 pumpValve:['Pump valve','Shuts the pump off from its hose.'],pumpBody:['Vacuum pump','Takes out air, and boils water away by lowering the pressure.'],pumpSwitch:['Pump switch','Turns the pump on and off.'],micron:['Micron gauge','Reads deep vacuum. The open air is 760,000 microns.'],freshBody:['New refrigerant','R-410A for this unit.'],freshValve:['Cylinder valve','Upright gives vapor. Upside down gives liquid.'],
 drier:['Filter drier','Catches water, acid and dirt. A new one goes in any time the system is opened.'],flareNuts:['Flare nuts','Hold the drier in the line.'],coreBody:['Core tool','Holds the service port shut while hoses come and go.'],coreValve:['Core tool valve','Shut it and the system is sealed off from the hose.'],coreBody2:['Core tool, liquid side','Holds the service port shut while hoses come and go.'],coreValve2:['Core tool valve, liquid side','Shut it and the liquid side is sealed off.'],
 hoseFeed:['Recovery hose','From the system to the recovery machine.'],hoseLow:['Low side hose','From the valve on the process tube to the gauge set.'],hoseHigh:['High side hose','From the valve before the drier to the gauge set.'],lowGauge:['Low side gauge','Reads the side that feeds the compressor.'],highGauge:['High side gauge','Reads the side the compressor pushes into.'],lowKnob:['Blue valve','Opens the low side to the middle hose.'],highKnob:['Red valve','Opens the high side to the middle hose.'],hoseOut:['Outlet hose','From the machine to the cylinder.'],hoseGas:['Nitrogen hose','From the regulator to the system.'],hoseVac:['Vacuum hose','Half an inch across inside. A wide, short hose is what makes a pump fast.'],hoseCharge:['Charging hose','From the new cylinder to the liquid side.'],
 wetPipe:['A look inside the pipe','One low spot in the line, cut open and drawn large. Water got in while it was open.'],water:['Water','Left in the pipe, it makes acid and freezes in the expansion device.'],oil:['Compressor oil','Refrigerant soaks into it, then comes back out slowly.'],
 chartA:['Standing test A','Pressure for ten minutes after the pump is shut off.'],chartB:['Standing test B','Pressure for ten minutes after the pump is shut off.'],chartC:['Standing test C','Pressure for ten minutes after the pump is shut off.'],lineSuction:['Suction line','The big insulated line. It carries cool vapor back to the compressor.'],lineLiquid:['Liquid line','The small bare line. It carries liquid to the house.'],wall:['House wall','The other half of this system is on the far side.'],disconnect:['Disconnect','Pulled and locked, so nobody can turn the unit on.']});

/** One standing test on paper: ten minutes across, 3,000 microns up. */
const paper=(k,list)=>H.lcd(720,540,(g,w,h,st)=>{const X=t=>104+t/10*(w-140),Y=v=>h-78-clamp(v,0,3000)/3000*(h-168);g.fillStyle='#14202a';font(g,64,900);g.fillText(k,34,68);font(g,30,700);g.fillText('Pump shut off, microns',104,58);g.textAlign='right';font(g,26,700);for(const v of [0,1000,2000,3000]){g.fillStyle='#5b666d';g.fillText(v.toLocaleString('en-US'),92,Y(v)+9);g.fillStyle='#d3d8d7';g.fillRect(104,Y(v)-1,w-140,2)}g.textAlign='center';g.fillStyle='#5b666d';for(const t of [0,5,10])g.fillText(t?`${t} min`:'0',X(t)-(t===10?22:0),h-36);g.textAlign='left';
 g.strokeStyle='#2f8f5a';g.lineWidth=5;g.setLineDash([16,12]);g.beginPath();g.moveTo(104,Y(500));g.lineTo(w-36,Y(500));g.stroke();g.setLineDash([]);
 const m=st.t??0;g.strokeStyle='#1f62c9';g.lineWidth=11;g.lineJoin=g.lineCap='round';g.beginPath();for(let i=0;i<=m*2+1e-6;i+=.25){const v=at(list.map(p=>p.m),i);i?g.lineTo(X(i/2),Y(v)):g.moveTo(X(0),Y(v));if(v>3000)break}g.stroke()},{a:'#fbfbf6',b:'#f0f1ea'});

/** A kitchen wall and floor, for the refrigerator. That job is not in the yard. */
const kitchen=()=>Rig.gear((k,part)=>{const p=part('kitchen');p.box(['paint',{color:'#aab4b0',rough:.8}],420,120,1,14,60,-21.6);p.box(['paint',{color:'#e6e8e4',rough:.6}],420,4.4,.7,14,2.2,-20.9,{r:.12});p.box(['paint',{color:'#7d776c',rough:.55}],420,.6,190,14,-.32,60)});
/** A stand to hang the gauge set on, beside the refrigerator. */
const stand=()=>Rig.gear(k=>{const D=['powder',{color:'#22282c'}];k.cyl(D,6,.7,0,.35,-5,{bevel:.2,seg:44});k.cyl('steel',.4,35,0,17.8,-5,{seg:18});k.cyl(D,.6,.7,0,35.2,-5,{bevel:.15,seg:18});k.cyl('steel',.13,5.4,0,33.44,-2.5,{axis:'z'});k.cyl(D,.75,1.2,0,33.44,-5,{seg:18})});
/** The side yard from rig/place.js. It builds the house wall beside the unit. Here that wall is behind the job, so the whole place turns a quarter, and its lamps turn with it. The recovery bench stands the same way. */
const yard=rig=>{const P=Rig.place?.(rig,'yard',{unit:[-14,4],wall:21.7,cut:70,inside:false});if(!P)return null;const L=P.L,low=1.9/12,turn=new T.Group,was=[L.uHub.value.clone(),L.uWin.value.clone(),...L.uLp.value.map(v=>v.clone())];
 const set=on=>{const [h,w,...p]=was;L.uHub.value.copy(h);L.uWin.value.copy(w);L.uLp.value.forEach((v,i)=>v.copy(p[i]));if(!on)return;L.uHub.value.set(h.z,h.y,-h.x);L.uWin.value.x=-99;for(const v of L.uLp.value)v.set(v.z,v.y-low,-v.x,v.w)};
 turn.name='place';turn.rotation.y=PI/2;turn.position.y=-low;turn.add(P.group);turn.userData.place=P;rig.scenery(turn);for(const q of P.pieces)if(q.box){const [a,b,c,d,e,f]=q.box;q.box=[e,f,c,d,-b,q.name==='wall'?-a-4:-a]}
 const around=rig.look.around;if(around)rig.look.around=(r,k)=>{set(false);const t=around(r,k);set(true);return t};set(true);P.hide('whip');return turn};
G.recoveryJob=()=>{
 const m=new T.Group(),W={},U=n=>W[n].userData,put=(k,g,p,ry=0)=>{g.position.copy(V(...p));g.rotation.y=ry;W[k]=g;m.add(g);return g};
 put('unit',G.outdoor(),AT.unit);put('slab',G.workSlab(),[0,0,0]);put('kitchen',kitchen(),[0,0,0]);put('lines',G.benchLines({unit:-2.6,wall:-1.8,foot:.9,drier:AT.drier}),[0,0,0]);put('drier',G.flareDrier({used:false}),AT.drier);
 put('mac',G.machine({cord:[[.4,-2.42,-3.6],[-.4,-2.42,-14],[-1.5,-2.42,-26],[-4,-2.5,-28.6],[-8,-4.1,-30.6],[-11.8,-3.9,-31.8],[-12.3,2,-31.9],[-12.4,10.6,-31.6]]}),AT.mac);put('scale',G.scale({unit:'lb'}),AT.scale);put('tank',G.cylinder({cut:true}),SEAT,-.12);put('n2',G.nitrogen(),AT.n2);put('pump',G.pump({cord:[[-8.4,.4,-3.2],[-6.5,.18,-9],[2,.18,-16],[6,.18,-28],[7,.18,-38],[8.6,-1.4,-41],[11,-1.4,-42.4],[11.5,6,-42.6],[11.6,13.3,-42.2]]}),AT.pump);put('fresh',G.freshCylinder(),AT.fresh);put('fridge',G.fridge(),AT.fridge);put('g',G.gauges(),AT.g);put('stand',stand(),[AT.g[0],0,AT.g[2]]);
 for(const k of ['suction','liquid']){const t=put('core_'+k,G.coreTool(),PORT[k]);t.rotation.z=k==='suction'?PI/2:0;if(k==='liquid')t.traverse(x=>{if(/^core/.test(x.userData.part||''))x.userData.part+='2'})}
 const caps=[];W.unit.traverse(x=>{if(x.isMesh&&['2f6fd0','c8362b'].includes(x.material?.color?.getHexString?.()))caps.push(x)});
 /* The compressor is dead, so nothing pushes refrigerant from one side to the other. Both sides are tapped, and the gauge set joins them. */
 U('fridge').set({run:0,pierce:1,high:true,cap:false,oil:.6});for(const n of ['low','high'])U('g').knob(n,1);
 const refs={};
 /* The oil in the bottom of the compressor, a cut-open length of pipe, and three sheets of paper on the wall. */
 const extra=Rig.gear((k,part)=>{
  const o=part('oil',AT.unit[0]-1.2,6.1,AT.unit[2]-1.6);o.group.userData.keep=true;refs.oil=o.group;refs.oilInk=new T.MeshStandardMaterial({color:'#d9962a',roughness:.15,transparent:true,opacity:.8,emissive:'#6a4206',emissiveIntensity:.6,depthWrite:false});o.lathe(refs.oilInk,[[0,3.6],[3.3,3.6],[3.3,2.2],[2.9,1.1],[2,.8],[0,.8]],0,0,0,{seg:44});
  const p=part('wetPipe',...AT.pipe);p.group.userData.keep=true;refs.pipe=p.group;const R=2.5,L=8.6;p.lathe(['copper',{side:T.DoubleSide,rough:.3}],[[R-.16,-L],[R,-L],[R,L],[R-.16,L],[R-.16,-L]],0,0,0,{axis:'x',seg:72,from:PI*.02,arc:PI*1.02});
  for(const s of [-1,1]){p.sleeve('copper',R+.1,1.5,.26,s*(L+.6),0,0,{axis:'x',seg:56});p.box(['powder',{color:'#22282c'}],.8,7.4-R,2.4,s*(L+.6),-(7.4+R)/2,0,{r:.1});p.box(['powder',{color:'#22282c'}],2.6,.5,6,s*(L+.6),-7.15,0,{r:.12})}
  const w=p.part('water',0,-R+.17,0);w.group.userData.keep=true;refs.water=w.group;refs.waterInk=new T.MeshPhysicalMaterial({color:'#5db4e4',roughness:.06,metalness:0,transparent:true,opacity:.7,clearcoat:1,emissive:'#0d3c57',emissiveIntensity:.35,depthWrite:false});
  const dp=1.15,rr=R-.17,half=Math.acos((rr-dp)/rr),sh=new T.Shape();for(let i=0;i<=28;i++){const a=-PI/2-half+i/28*2*half,x=Math.cos(a)*rr,y=Math.sin(a)*rr+rr;i?sh.lineTo(x,y):sh.moveTo(x,y)}const wg=new T.ExtrudeGeometry(sh,{depth:2*L,bevelEnabled:false,curveSegments:1});wg.translate(0,0,-L);wg.rotateY(PI/2);w.add(wg,refs.waterInk);
  TEST.forEach(({k:n,list},i)=>{const c=part('chart'+n,-23.5+i*24,45,-19.6);c.group.userData.keep=true;c.box(['wood',{color:'#3a2c1e'}],21.6,16.6,.5,0,0,-.1,{r:.12});const s=paper(n,list);refs['c'+n]={s,g:c.group};c.print(s.m,20.6,15.45,0,0,.2)});
  return refs});m.add(extra);
 /* Bubbles: refrigerant leaving the oil, steam leaving the water, soap on a flare. */
 const pearl=new T.MeshPhysicalMaterial({color:'#eef8ff',roughness:.05,transparent:true,opacity:.6,clearcoat:1,depthWrite:false}),bead=new T.SphereGeometry(1,12,9),swarm=(n,parent)=>{const g=new T.InstancedMesh(bead,pearl,n);g.instanceMatrix.array.fill(0);g.frustumCulled=false;g.userData.loose=true;g.raycast=()=>{};g.renderOrder=7;parent.add(g);return g},foam=swarm(46,refs.oil),boil=swarm(54,refs.pipe),soap=swarm(16,m),dummy=new T.Object3D,rnd=i=>(Math.sin(i*127.1)*43758.5453)%1,r01=i=>Math.abs(rnd(i));
 const micron=G.micron();micron.position.copy(V(6,0,30));m.userData.micron=micron;
 /* Small controls get a larger touch shape, never drawn. Parts keep their own inches. */
 const unseen=new T.MeshBasicMaterial({visible:false}),named={};m.traverse(x=>{if(x.userData.part&&!named[x.userData.part])named[x.userData.part]=x});
 const touch=(n,r,y=0,z=0)=>{if(!named[n])return;const b=new T.Mesh(new T.SphereGeometry(r,12,8),unseen);b.position.set(0,y,z);b.userData.loose=true;b.castShadow=b.receiveShadow=false;named[n].add(b)};m.userData.named=named;
 m.updateMatrixWorld(true);
 const spot=(k,p)=>W[k].localToWorld(U(k).ports[p].clone()),way=(k,p)=>U(k).ways[p].clone().applyQuaternion(W[k].getWorldQuaternion(new T.Quaternion)),via=l=>l.map(p=>V(...p));
 const UP=[0,1,0],FEED={liquid:[[-15,1.6,28],[0,.4,34],[24,.4,35.6],[36,.7,33.4]],suction:[[-15,3.6,27],[0,.4,34],[24,.4,35.6],[36,.7,33.4]],fridge:[[-57.6,9,18],[-52,.6,26],[-34,.4,33],[-10,.4,37],[12,.4,39],[34,.6,35]]};
 const lines={feed:G.line(spot('core_liquid','back'),spot('mac','in'),{name:'hoseFeed',color:'#e7b008'}),out:G.line(spot('mac','out'),spot('tank','vapor'),{name:'hoseOut',color:'#6b747b',wa:way('mac','out'),wb:way('tank','vapor'),via:via([[48,.8,34],[55,3,31]])}),
  gas:G.line(spot('core_suction','back'),spot('n2','out'),{name:'hoseGas',color:'#e7b008',wa:way('core_suction','back'),wb:way('n2','out'),via:via([[-12,2.2,26],[6,.5,17],[24,.5,9],[46,5,4],[49,16,-6]])}),
  vac:G.line(spot('core_suction','back'),spot('pump','in'),{name:'hoseVac',color:'#3a4650',bore:'1/2',wa:way('core_suction','back'),wb:way('pump','in'),via:via([[-13,4,26],[-2,.7,24],[8,1.2,30],[17,6,35]])}),
  charge:G.line(spot('core_liquid','back'),V(SEAT[0],SEAT[1]+15.9-14.5,SEAT[2]+1.42),{name:'hoseCharge',color:'#cf2a24',wa:way('core_liquid','back'),wb:[0,0,1],via:via([[-15,1.4,28],[2,.4,34],[34,.4,35.4],[54,.8,31]])})};
 const F=(k,p)=>W.fridge.position.clone().add(U('fridge').ports[p]);for(const [k,color,path] of [['low','#1f62c9',[[-60,13,18],[-54,8.6,22],[-45,8.6,19],[-39.4,11.6,11]]],['high','#cf2a24',[[-55,17.4,17],[-51,16,17.5],[-47.4,18.4,12.6]]]])lines[k]=G.line(spot('g',k),F(k,k),{name:'hose'+k[0].toUpperCase()+k.slice(1),color,wa:way('g',k),wb:UP,via:via(path)});for(const k in lines)m.add(lines[k]);
 const feed=()=>{const f=now.kind==='fridge'?'fridge':now.from,a=f==='fridge'?spot('g','mid'):spot('core_'+f,'back');if(feed.was===f)return;feed.was=f;lines.feed.reach(a,spot('mac','in'),{wa:f==='fridge'?way('g','mid'):way('core_'+f,'back'),wb:way('mac','in'),via:via(FEED[f])})};

 const now=m.userData.now={},BASE={kind:'split',hose:null,from:'liquid',bare:false,t:0,wait:0,net:null,temp:null,warm:0,run:0,ounces:0,screw:0,psi:null,leak:0,pump:0,microns:760000,atPump:null,wet:1,boil:0,pipe:false,trace:-1,given:0,oil:0,iso:1},seen={low:0,head:0,lb:0,out:0};
 m.userData.BASE=BASE;
 function set(v={}){Object.assign(now,v);
  const split=now.kind==='split',ch=now.hose==='charge',fr=RUN[Math.round(clamp(now.t,0,18)*10)];
  for(const k of ['unit','lines','drier','slab'])W[k].visible=split;W.fridge.visible=W.kitchen.visible=W.g.visible=W.stand.visible=!split;for(const k of ['n2','pump','fresh'])W[k].visible=split;if(m.userData.place)m.userData.place.visible=split;for(const k of ['suction','liquid']){const g=W['core_'+k];g.visible=split&&!now.bare;g.userData.set({valve:k==='suction'?now.iso:1,rod:0,core:false,tool:false,cap:!((now.hose==='feed'&&now.from===k)||(k==='suction'?now.hose==='gas'||now.hose==='vac':now.hose==='charge'))})}for(const c of caps)c.visible=now.bare||!split;
  for(const k in lines)lines[k].visible=k==='out'?now.hose==='feed':now.hose===k;for(const k of ['low','high'])lines[k].visible=!split&&now.hose==='feed';if(now.hose==='feed')feed();
  // Recovery
  const sys=now.wait>0?at(BACK,now.wait*2):fr.psi,net=now.net??(split?fr.lb:START+now.ounces/16),T0=now.temp??(split?fr.T:80),c=M.cylinder({lb:net,T:T0});now.sys=split?sys:mix(70,-8,Math.pow(now.ounces/5,.7));now.lb=net;now.cyl=T0;now.full=net/(WC*M.SG)*G.cylinder.swell(T0);now.head=M.psig(M.cylinderP(c));
  const on=now.run>0&&now.hose==='feed',liq=split&&fr.liquid;U('mac').set({on,input:now.hose==='feed'?'recover':'closed',output:now.hose==='feed'?1:0});lines.feed.flow({on,q:liq?.12:1,temp:liq?70:48,speed:1.4});lines.out.flow({on,q:liq?.3:1,temp:liq?96:120,speed:1.4});if(!split){U('g').set({low:now.sys,high:now.sys});for(const k of ['low','high'])lines[k].flow({on,q:1,temp:70,speed:-1.1})}
  W.tank.position.copy(ch?V(AT.fresh[0],0,AT.fresh[2]+4):V(...SEAT));U('tank').set({fill:net/(WC*M.SG),temp:T0,vapor:now.hose==='feed'?1:0,liquid:0,tag:split?'R-410A':'R-134a',net,stir:on?1:0});
  // Warm liquid would blend to a muddy brown here. It stays blue, so you can see it swell and take up the last of the room.
  U('tank').refs?.ink?.c.value.set('#7fd0ea');
  // Nitrogen
  const p=now.psi??now.screw*320;now.gas=p;U('n2').set({tank:2000,out:now.hose==='gas'?p:0,valve:now.hose==='gas'?1:0,screw:now.screw});lines.gas.flow({on:now.hose==='gas'&&now.flowing,q:1,temp:75,speed:-1.2});soap.visible=split&&now.leak>0;
  // Vacuum
  U('pump').set({on:!!now.pump,valve:now.pump?1:0,oil:0,ballast:0});lines.vac.flow({on:!!now.pump&&now.iso>.1,q:1,temp:75,speed:1.5});micron.userData.set({microns:now.gaugeAt==='pump'?now.atPump??now.microns:now.microns,trend:now.trend||''});now.boils=M.boils(now.microns);
  refs.pipe.visible=!!now.pipe;refs.water.visible=now.wet>.01;refs.water.scale.set(1,Math.max(.02,now.wet),Math.pow(Math.max(.02,now.wet),.5));boil.visible=!!now.pipe&&now.boil>0&&now.wet>.01;
  for(const {k} of TEST){refs['c'+k].g.visible=now.trace>=0;if(now.trace>=0)refs['c'+k].s.set({t:Math.round(now.trace*20)/20})}
  // Charge
  const f=W.fresh;f.position.copy(ch?V(SEAT[0],SEAT[1]+15.9,SEAT[2]):V(...AT.fresh));f.rotation.z=ch?PI:0;U('fresh').valve(ch&&now.given>0?1:0);lines.charge.flow({on:ch&&!!now.flowing,q:.06,temp:78,speed:-1.4});
  now.scale=ch?-now.given:split?net+TARE:now.ounces;U('scale').set({lb:ch?-Math.round(now.given*20)/20:split?net+TARE:now.ounces/16,unit:split?'lb':'oz',note:split&&!ch?'GROSS':'NET'});
  refs.oil.visible=split&&now.oil>0;foam.visible=refs.oil.visible;U('mac').set({low:now.hose==='feed'?now.sys:0,high:now.hose==='feed'?now.head:0});if(Rig.calm?.())m.userData.tick?.(0);return now}
 let clock=0;
 m.userData.tick=dt=>{clock+=dt;if(W.mac.visible)U('mac').tick(dt,clock);U('pump').tick(dt,clock);if(!W.fridge.visible===false)U('fridge').tick(dt);
  if(foam.visible)for(let i=0;i<foam.count;i++){const s=r01(i+3),f=(clock*(.16+.2*s)+r01(i*7))%1,a=i*2.4,r=Math.sqrt(r01(i*3+1))*2.7;dummy.position.set(Math.cos(a)*r/1,.9+f*(2.7+3.2*now.oil*s),Math.sin(a)*r);dummy.scale.setScalar((.1+.16*s)*(now.oil>.02?Math.min(1,now.oil*1.4):0)*Math.sin(PI*clamp(f*1.02,0,1)));dummy.updateMatrix();foam.setMatrixAt(i,dummy.matrix)}foam.instanceMatrix.needsUpdate=true;
  if(boil.visible){for(let i=0;i<boil.count;i++){const s=r01(i+11),f=(clock*(.5+.7*s)+r01(i*5))%1,top=-2.33+1.15*now.wet;dummy.position.set((r01(i*3)-.5)*16,mix(-2.25,top+.9*f*now.boil,f),(r01(i*9)-.5)*2.2*Math.sqrt(now.wet));dummy.scale.setScalar((.07+.15*s)*now.boil*(f<.8?.4+.8*f:5*(1-f)));dummy.updateMatrix();boil.setMatrixAt(i,dummy.matrix)}boil.instanceMatrix.needsUpdate=true}
  if(soap.visible){for(let i=0;i<soap.count;i++){const s=r01(i+2),a=i*2.4,grow=(clock*.35+s)%1;dummy.position.copy(V(AT.drier[0]+3.9+(r01(i*3)-.5)*1.2,AT.drier[1]+Math.cos(a)*(.5+.3*grow*now.leak),AT.drier[2]+Math.sin(a)*(.5+.3*grow*now.leak)));dummy.scale.setScalar((.05+.34*grow*s*now.leak)/12);dummy.updateMatrix();soap.setMatrixAt(i,dummy.matrix)}soap.instanceMatrix.needsUpdate=true}};
 for(const g of [foam,boil])g.scale.setScalar(1);
 touch('coreValve',2);touch('pumpSwitch',2);touch('drier',4.4);touch('n2Screw',1.8);touch('liquidValve',1.6);
 m.userData.set=set;m.userData.spots=()=>({system:spot('core_suction','side'),pump:V(AT.pump[0]+.95,AT.pump[1]+11.8,AT.pump[2]-.6)});m.userData.W=W;m.userData.refs=refs;m.userData.RUN=RUN;m.userData.AT=AT;m.userData.boils=M.boils;m.userData.capacity=M.capacity;
 m.userData.at=(x,y,z)=>[x/12,y/12,z/12];m.userData.attach=rig=>{m.userData.place=yard(rig);rig.tick(dt=>m.userData.tick(dt))};set({...BASE});return m};
})();
