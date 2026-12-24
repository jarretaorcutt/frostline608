/* Rig gear: the rest of the recovery bench. Inches in, feet out. Load it after gear/service.js, whose fittings, gauges and prints it uses.
   gauges()        a brass two-valve gauge set. set({low,high}) in psig, vacuum as minus inches of mercury; knob('low'|'high',0..1). ports low, mid, high. Parts lowKnob, highKnob, lowGauge, highGauge.
   houseWall()     a length of siding with the unit's disconnect, pulled and locked out. Parts wall, disconnect.
   workSlab()      the concrete the tools stand on, a corner board for the house wall, a nail for the gauges, and the lock and tag on the disconnect. Goes with rig/place.js. Part disconnect.
   benchLines(o)   suction and liquid lines from the outdoor unit to the wall, with a flare gap for the drier. nuts(0..1) backs both nuts off. Parts lineSuction, lineLiquid, flareNuts (nutUnit, nutHouse).
   flareDrier(o)   a 3/8 flare filter drier along x, flow toward +x. caps(on) puts its shipping caps on. Part name: o.name.
   freshCylinder() a 25 lb cylinder of new R-410A with one valve. valve(0..1). port. Parts freshBody, freshValve.
   safety()        glasses, gloves and the tool box they sit on. Parts glasses, gloves, toolBox. */
(function(){
'use strict';
const T=THREE,Rig=window.Rig,PI=Math.PI,{form,V}=Rig,G=Rig.Gear||(Rig.Gear={}),H=G.bits,P=Rig.prints;
const {spin,hexGeo,fluted,facing,flare,gauge}=H,STL=['steel',{streak:[0,0,0,0],rough:.3}],BRS=['brass',{rough:.3}],BLUE='#1f62c9',RED='#cf2a24',CEN='Inter,Arial,sans-serif',ft=v=>v.clone().multiplyScalar(1/12);
const font=(g,px,w=700)=>{g.font=`${w} ${px}px ${CEN}`};

/* ---------- gauge set ---------- */
/** A knob with six lobes, turning on x. */
const lobes=(()=>{let g=null;return()=>{if(g)return g;const p=[];for(let i=0;i<72;i++){const f=i/72*PI*2,r=.93+.14*Math.cos(f*6);p.push([Math.cos(f)*r,Math.sin(f)*r,.02])}return g=form.plate(p,.95,{bevel:.2,segs:3,steps:1}).clone().rotateY(PI/2)}})();
G.gauges=()=>{const refs={};const m=Rig.gear((k,part)=>{
 k.box(BRS,6.4,1.15,1.15,0,0,0,{r:.18});k.add(form.plate(form.rect(1.7,1.7,.42),1.45,{bevel:.1,steps:4}),BRS,0,.05,0);k.cyl('chrome',.52,.12,0,.05,.72,{axis:'z',bevel:.03,seg:28});k.add(new T.CircleGeometry(.4,28),['glass',{color:'#e9d9a0',clear:.55,rough:.05}],0,.05,.79);
 for(const [s,n,c,o] of [[-1,'low',BLUE,{max:500,step:100,minor:4,vac:true,tint:BLUE,name:'LOW',num:46}],[1,'high',RED,{max:800,step:100,minor:4,tint:RED,name:'HIGH',num:42}]]){
  const x=s*2.05,g=part(n+'Gauge',x,3.45,.1);k.cyl('brass',.3,1.5,x,1.1,0);k.add(hexGeo(.46,.4),'brass',x,1.05,0);
  // A ribbed rubber boot keeps the case from cracking when it hits the slab.
  g.add(new T.TorusGeometry(1.86,.36,14,60),['rubber',{color:c,rough:.55}],0,0,.12);for(let i=0;i<34;i++){const f=i/34*PI*2;g.box(['rubber',{color:c,rough:.55}],.13,.3,.66,Math.sin(f)*2.09,Math.cos(f)*2.09,.04,{r:.06,s:1,rot:[0,0,-f]})}
  refs[n]=gauge(g.at(0,0,.3),1.6,{...o,deep:.75,case:['enamel',{color:'#191c1f'}],rim:['enamel',{color:'#202428'}]});
  const kb=part(n+'Knob',s*3.2,0,0);kb.cyl('brass',.3,.7,s*.25,0,0,{axis:'x'});kb.cyl(STL,.17,.7,s*.7,0,0,{axis:'x'});const t=kb.at(s*1.3,0,0);t.group.userData.keep=true;t.add(lobes(),['plastic',{color:c,rough:.38}]);t.cyl(['plastic',{color:'#f2f2ee'}],.3,.05,s*.5,0,0,{axis:'x',seg:20});t.box(['plastic',{color:c}],.06,.42,.1,s*.53,0,0,{r:.01,s:1});refs[n+'Knob']=t.group}
 for(const [x,n] of [[-2.05,'low'],[0,'mid'],[2.05,'high']]){const f=k.at(x,-.5,0,[PI,0,0]);f.cyl('brass',.34,.7,0,.2,0);f.add(hexGeo(.5,.36),'brass',0,.32,0);const g=f.at(0,.45,0);flare(g,.24,.9);refs[n+'Port']=V(x,-1.85,0)}
 k.tube(['brass',{rough:.32}],[[0,.7,-.25],[0,6.9,-.25],[.85,7.4,-.25],[.95,8.5,-.25],[0,9.2,-.25],[-.85,8.6,-.25],[-.72,7.95,-.25]],.13,{bend:.62,seg:12});return refs}),R=m.userData.refs,now={low:0,high:0};
 m.userData.set=v=>{Object.assign(now,v);R.low.userData.to(now.low);R.high.userData.to(Math.max(0,now.high));return now};m.userData.knob=(n,v)=>{R[n+'Knob'].rotation.x=v*PI*3};
 m.userData.now=now;m.userData.ports={low:ft(R.lowPort),mid:ft(R.midPort),high:ft(R.highPort)};m.userData.ways={low:V(0,-1,0),mid:V(0,-1,0),high:V(0,-1,0)};m.userData.set({});return m};

/* ---------- the wall and its disconnect ---------- */
P.lockout=()=>Rig.print(300,460,(g,w,h)=>{g.fillStyle='#fdfdfb';g.fillRect(0,0,w,h);g.fillStyle='#c9201b';g.fillRect(0,0,w,130);g.fillStyle='#fff';g.textAlign='center';font(g,62,900);g.fillText('DANGER',w/2,90);g.fillStyle='#15181b';font(g,46,900);g.fillText('LOCKED',w/2,200);g.fillText('OUT',w/2,250);font(g,32,700);g.fillText('Do not turn on',w/2,310);g.strokeStyle='#8b9196';g.lineWidth=3;for(const y of [360,410]){g.beginPath();g.moveTo(26,y);g.lineTo(w-26,y);g.stroke()}g.textAlign='left'},{roughness:.55});
P.disco=()=>Rig.print(420,150,(g,w,h)=>{g.fillStyle='#e8eaeb';g.fillRect(0,0,w,h);g.fillStyle='#15181b';g.textAlign='center';font(g,52,900);g.fillText('AC DISCONNECT',w/2,66);font(g,34,700);g.fillText('60 A  240 V',w/2,116);g.textAlign='left'},{roughness:.5});
G.houseWall=(o={})=>{const w=o.w||122,h=o.h||60;return Rig.gear((k,part)=>{
 const a=part('wall'),lap=5.6,n=Math.floor(h/lap),skin=['paint',{color:o.color||'#6d7c86',rough:.62}];a.box(['wood',{color:'#b48a58'}],w,h-.4,3.6,0,h/2,-2.4,{r:.06,s:1});
 for(let i=0;i<n;i++)a.box(skin,w+.3,lap+.55,.62,0,4+(i+.5)*lap,.02,{r:.08,s:1,rot:[-.062,0,0]});a.box('block',w,4.4,1.5,0,2.2,-.25,{r:.1,s:1});a.box(['paint',{color:'#dfe3e4'}],w+.6,1.1,4.6,0,h+.1,-1.9,{r:.12});for(const s of [-1,1])a.box(['paint',{color:'#dfe3e4'}],1.3,h-4,4.9,s*w/2,h/2+2,-1.9,{r:.12});
 // The disconnect: pulled, locked and tagged.
 const d=part('disconnect',o.at?.[0]??-13,o.at?.[1]??42,.4);d.box(['powder',{color:'#8b9296'}],6,9.4,3.6,0,0,1.8,{r:.3});d.box(['powder',{color:'#969da1'}],5.5,8.8,.3,0,.1,3.7,{r:.2});d.print(P.disco(),3.9,1.4,0,2.9,3.87);d.box(['plastic',{color:'#c9201b'}],1.1,.7,.9,0,-4.5,3.5,{r:.12});d.wire(STL,[[-.28,-4.9,3.6],[-.28,-5.5,3.6],[0,-5.8,3.6],[.28,-5.5,3.6],[.28,-4.9,3.6]],.07);d.box(['paint',{color:RED,rough:.35}],1.25,1.2,.6,0,-6.2,3.6,{r:.14});d.cyl(STL,.12,.05,0,-6.3,3.92,{axis:'z'});const tg=d.at(1.6,-5.7,3.95,[0,0,.12]);tg.print(P.lockout(),2.3,3.5,0,-1.2,.05);
 d.tube(['plastic',{color:'#7d8488',rough:.7}],[[-1.8,-4.6,1.8],[-1.8,-14,1.8],[-6,-20,3.4],[-9.5,-21,8]],.55,{bend:3,seg:16})})};

/* ---------- what the job adds to the yard of rig/place.js ---------- */
G.workSlab=()=>Rig.gear((k,part)=>{
 const c=['concrete',{color:'#8f908b'}],white=['paint',{color:'#cfccc2'}];k.box(c,81,4,52.5,28,-2,10.6,{r:.4,s:2});k.box(c,33,2.4,33,-31.2,-1.2,0,{r:.3,s:2});
 // The cut end of the wall gets a corner board, so the house does not just stop.
 k.box(white,4.6,95,.9,67.9,56.6,-21.5,{r:.1});k.box(white,.9,95,6.4,70.5,56.6,-24.6,{r:.1});k.cyl(STL,.13,3.7,24,33.94,-20.2,{axis:'z'});
 // An outdoor outlet under a rain cover. The cords of the recovery machine and the vacuum pump go up into it.
 k.box(['powder',{color:'#8f979b'}],4.4,6.6,1.6,32.5,16,-20.4,{r:.3});k.box(['powder',{color:'#a3abaf'}],4,5.9,1.9,32.5,16.2,-18.9,{r:.5});k.box(['powder',{color:'#7d868b'}],2.2,.34,.3,32.5,18.4,-17.9,{r:.1});k.tube(['plastic',{color:'#7d8488',rough:.7}],[[32.5,19,-20.4],[32.5,40,-20.4]],.42,{bend:1,seg:14});
 // The yard's disconnect is at x 61. It is pulled, so it wears a lock and a tag.
 const d=part('disconnect',61,40.1,-17.9);d.box('steel',5.3,8.6,.04,0,3.7,-.5,{r:.02,s:1});d.wire(STL,[[-.28,.2,0],[-.28,-.6,0],[0,-.9,0],[.28,-.6,0],[.28,.2,0]],.07);d.box(['paint',{color:RED,rough:.35}],1.25,1.2,.6,0,-1.3,0,{r:.14});d.cyl(STL,.12,.05,0,-1.4,.32,{axis:'z'});const tg=d.at(1.7,-.8,.35,[0,0,.12]);tg.print(P.lockout(),2.3,3.5,0,-1.2,.05)});

/* ---------- lines from the unit to the wall ---------- */
const GAP=3.72;   // half the space between the two flares, inches
G.benchLines=(o={})=>{const u=(o.unit||0)*12,z0=(o.wall??-1.75)*12,c=o.drier||[1,14,10.2],sx=u+17.25,refs={};const m=Rig.gear((k,part)=>{
 const su=part('lineSuction'),zs=z0-(o.foot||0),S=[[sx-.2,8,7.5],[14,8,7.5],[14,8,zs]];su.tube('copper',S,.4375,{bend:2});su.tube(['foam',{color:'#17191b'}],[[sx+1.2,8,7.5],[14,8,7.5],[14,8,zs]],.86,{bend:2.2,seg:20});
 const li=part('lineLiquid'),L=[[sx-.1,5.7,c[2]],[sx+3.4,5.7,c[2]],[sx+3.4,c[1],c[2]],[c[0]-GAP-.2,c[1],c[2]]],M=[[c[0]+GAP+.2,c[1],c[2]],[10.5,c[1],c[2]],[10.5,c[1],z0]];li.tube('copper',L,.1875,{bend:1.3});li.tube('copper',M,.1875,{bend:1.3});
 for(const [x,y,r,z] of [[14,8,1.5,zs+.35],[10.5,c[1],1,z0+.35]])k.cyl(['plastic',{color:'#dfe4e4'}],r,.35,x,y,z,{axis:'z',bevel:.1,seg:30});
 // The flared ends of the copper. The nuts cover them until they are backed off.
 for(const s of [-1,1]){const f=li.at(c[0]+s*(GAP+.2),c[1],c[2],[0,0,s*PI/2]);f.lathe('copper',[[.12,-.02],[.285,.14],[.315,.12],[.2,-.05]],0,0,0,{seg:28});f.cyl(['plastic',{color:'#140d09'}],.125,.012,0,.004,0)}
 // Line clamps on a short strut hold the liquid line steady at the drier.
 const nuts=part('flareNuts');for(const s of [-1,1]){const n=nuts.at(c[0]+s*(GAP+.12),c[1],c[2],[0,0,s*PI/2]);n.group.userData.keep=true;n.group.userData.part=s<0?'nutUnit':'nutHouse';n.add(hexGeo(.44,.78),'brass',0,-.1,0);n.lathe('brass',[[0,-.45],[.36,-.45,.08],[.27,-.85,.1],[.2,-1.1,.04],[0,-1.1]],0,0,0,{seg:22});refs[s<0?'nutL':'nutR']=n.group}
 return refs}),R=m.userData.refs,x0=[R.nutL.position.x,R.nutR.position.x];
 /** 0 is tight, 1 is backed off along the tube. */
 m.userData.nuts=v=>{R.nutL.position.x=x0[0]-v*.95;R.nutR.position.x=x0[1]+v*.95;return m};m.userData.at=V(c[0]/12,c[1]/12,c[2]/12);return m};

/* ---------- filter drier ---------- */
P.flow=()=>Rig.print(1024,300,(g,w,h)=>{g.fillStyle='#1d4f91';g.fillRect(0,0,w,h);g.fillStyle='#fff';font(g,74,900);g.fillText('FILTER DRIER',40,96);font(g,38,700);g.fillText('Liquid line   3/8 SAE flare   R-410A',40,150);g.beginPath();g.moveTo(40,196);g.lineTo(820,196);g.lineTo(820,168);g.lineTo(980,222);g.lineTo(820,276);g.lineTo(820,248);g.lineTo(40,248);g.closePath();g.fill();g.fillStyle='#1d4f91';font(g,48,900);g.fillText('FLOW',360,239)},{roughness:.4});
G.flareDrier=(o={})=>{const refs={},R=1.3;const m=Rig.gear((k,part)=>{
 const d=part(o.name||'drier');d.add(spin([[0,2.62],[.42,2.62],[.46,2.5],[.74,2.36],[1.08,2.14],[1.26,1.86],[R,1.6],[R,-1.6],[1.26,-1.86],[1.08,-2.14],[.74,-2.36],[.46,-2.5],[.42,-2.62],[0,-2.62]],{seg:52,crease:40}),['enamel',{color:o.used?'#77706a':'#e3e5e2',rough:o.used?.6:.3}],0,0,0,'x');
 for(const s of [-1,1]){const f=d.at(s*2.55,0,0,[0,0,-s*PI/2]);f.cyl('brass',.34,.3,0,.05,0);flare(f,.2,1.15);const c=d.at(s*2.62,0,0,[0,0,-s*PI/2]);c.group.userData.keep=true;c.add(fluted(.34,.95,12,.08),['plastic',{color:'#e6b422'}],0,.7,0);refs[s<0?'capL':'capR']=c.group}
 const lab=new T.CylinderGeometry(R+.012,R+.012,2.9,40,1,true,-1.25,2.5);lab.rotateZ(PI/2);const pr=d.at(0,0,0);const uv=lab.attributes.uv,ps=lab.attributes.position;for(let i=0;i<uv.count;i++){const x=ps.getX(i),f=Math.atan2(ps.getY(i),ps.getZ(i));uv.setXY(i,(x+1.45)/2.9,f/1.05+.42)}pr.add(lab,P.flow());return refs});
 m.userData.caps=on=>{m.userData.refs.capL.visible=m.userData.refs.capR.visible=on;return m};m.userData.caps(!!o.caps);return m};

/* ---------- a cylinder of new refrigerant ---------- */
P.fresh=()=>Rig.print(1400,620,(g,w,h)=>{g.fillStyle='#f6f6f2';g.fillRect(0,0,w,h);g.fillStyle='#22586e';g.fillRect(0,0,w,26);g.fillRect(0,h-26,w,26);g.fillStyle='#14181b';font(g,190,900);g.fillText('R-410A',60,236);font(g,60,800);g.fillText('New refrigerant   25 lb net',64,326);font(g,42,600);['Charge as liquid. This cylinder has no dip tube:','turn it over to get liquid out.','Throwaway cylinder. Never refill it.'].forEach((t,i)=>g.fillText(t,64,404+i*58));g.save();g.translate(1190,250);g.rotate(PI/4);g.fillStyle='#1b8a47';g.fillRect(-130,-130,260,260);g.strokeStyle='#fff';g.lineWidth=7;g.strokeRect(-114,-114,228,228);g.restore();g.fillStyle='#fff';g.textAlign='center';font(g,26,800);g.fillText('NON-FLAMMABLE',1190,252);g.fillText('GAS',1190,284);font(g,42,900);g.fillText('2',1190,366);g.textAlign='left'},{roughness:.42});
G.freshCylinder=()=>{const refs={},R=4.7;const m=Rig.gear((k,part)=>{
 const b=part('freshBody'),sk=['enamel',{color:'#b8b799',rough:.36}],prof=[[0,13.4],[1.1,13.35]];for(let i=0;i<=9;i++){const f=i/9*PI/2;prof.push([1.1+(R-1.1)*Math.sin(f),10.6+2.75*Math.cos(f)])}for(let i=0;i<=9;i++){const f=i/9*PI/2;prof.push([R*Math.cos(f*.86)+(i===9?0:0),3.1-2.6*Math.sin(f)])}prof.push([0,.5]);
 b.add(spin(prof,{seg:60,crease:30}),sk);b.add(new T.TorusGeometry(R+.01,.07,8,60),sk,0,6.7,0,'x');b.cyl(sk,3.6,.9,0,.45,0,{seg:48,bevel:.15});
 // The carry collar: two handles stamped from one ring.
 for(const s of [-1,1])b.add(H.bend(form.plate(form.rect(7.6,3.6,.8,0,1.8),.09,{bevel:.03,steps:4,holes:[form.rect(4.2,1.3,.6,0,2.3)]}),3.3),sk,0,12.4,0,[0,s>0?0:PI,0]);
 const lb=new T.CylinderGeometry(R+.02,R+.02,5.4,60,1,true,-1.32,2.64);b.add(lb,P.fresh(),0,7.4,0).castShadow=false;b.cyl('brass',.55,1.1,0,13.7,0);b.box('brass',.95,1.1,.95,0,14.5,0,{r:.16});const p=b.at(0,14.5,.4,[PI/2,0,0]);flare(p,.2,1);refs.port=V(0,14.5,1.42);
 const v=part('freshValve',0,15.05,0);v.cyl('brass',.2,.5,0,.2,0);const w=v.at(0,.62,0);w.group.userData.keep=true;w.add(fluted(.92,.4,9,.16),['plastic',{color:'#23282c',rough:.45}]);w.box(['plastic',{color:'#e8e8e4'}],.1,.05,.5,0,.2,.45,{r:.01,s:1});refs.wheel=w.group;return refs}),r=m.userData.refs;
 m.userData.valve=v=>{r.wheel.rotation.y=v*PI*3;return m};m.userData.ports={out:ft(r.port)};m.userData.ways={out:V(0,0,1)};m.userData.tall=15.9/12;return m};

/* ---------- glasses, gloves, tool box ---------- */
/** One finger of a glove: a soft, slightly bent sleeve. */
const finger=(k,mat,pts,r)=>{const S=form.route(pts,.6,5);k.add(form.tube(S,r,{seg:14,caps:false}),mat);k.ball(mat,r,...pts.at(-1),{seg:14});k.ball(mat,r,...pts[0],{seg:14})};
function glove(k,flip){const hide=['cloth',{color:'#c99a55'}],cuff=['cloth',{color:'#3d5a72'}],s=flip?-1:1;
 k.add(form.plate([[-1.7,-1.9,.5],[1.7,-1.9,.5],[1.85,1.5,.6],[-1.75,1.6,.6]],1,{bevel:.42,segs:4,steps:4}),hide,0,.62,0,[-PI/2,0,0]);
 [[-1.32,3.2,.42],[-.45,3.75,.45],[.45,3.6,.45],[1.3,2.95,.4]].forEach(([x,l,r],i)=>finger(k,hide,[[x*s,.62,-1.3],[x*s*1.05,.78,-1.3-l*.5],[x*s*1.12,.5,-1.3-l*.98]],r));finger(k,hide,[[1.45*s,.6,.9],[2.35*s,.7,-.3],[2.62*s,.52,-1.5]],.46);
 k.add(form.plate([[-1.55,0,.2],[1.55,0,.2],[2.05,3.1,.35],[-2.05,3.1,.35]],1.05,{bevel:.3,segs:3,steps:3}),cuff,0,.62,1.75,[PI/2,0,0]);k.box(hide,3.5,1.2,.26,0,.62,1.95,{r:.12})}
G.safety=()=>Rig.gear((k,part)=>{
 const b=part('toolBox');b.box(['plastic',{color:'#1d2124',rough:.55}],19,8,9.4,0,4.1,0,{r:.7});b.box(['plastic',{color:'#f3ac05',rough:.4}],19.4,1.2,9.8,0,8.5,0,{r:.42});b.box(['plastic',{color:'#24292d',rough:.55}],17.6,.5,8.2,0,9.1,0,{r:.2});for(const s of [-1,1]){b.box(STL,1.5,1.9,.2,s*6,7.7,4.85,{r:.08});b.box(['plastic',{color:'#f3ac05'}],1.1,.9,.22,s*6,7.1,4.98,{r:.08})}
 const g=part('glasses',-4.4,9.35,1),fr=['plastic',{color:'#17191c',rough:.35}],lens=['glass',{color:'#dff1f6',clear:.22,rough:.03}];
 for(const s of [-1,1]){g.add(H.bend(form.plate(form.rect(2.5,1.75,.62,s*1.42,0),.09,{bevel:.03,steps:6}),4.2),lens,0,1.08,-4.05);g.add(H.bend(form.plate(form.rect(2.78,.34,.16,s*1.42,.86),.24,{bevel:.08,steps:3}),4.22),fr,0,1.08,-4.05);g.tube(fr,[[s*2.62,1.86,-.72],[s*2.9,1.8,-1.5],[s*2.82,1.72,-5],[s*2.7,.5,-6.3]],.14,{bend:.7,seg:10});g.tube(fr,[[s*.28,1.5,.16],[s*.55,.9,-.1],[s*.62,.45,-.25]],.09,{bend:.3,seg:8})}
 const l=part('gloves',4.4,9.35,.6);const a=l.at(-1.4,0,.4,[0,.22,0]),c=l.at(2,.45,-.2,[0,-.3,.05]);glove(a,false);glove(c,true)});
})();
