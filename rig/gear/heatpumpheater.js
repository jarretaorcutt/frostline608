/* Rig gear: a heat pump water heater. Needs rig/tank.js, rig/flow.js and rig/gear/plumbing.js.
   Rig.Gear.heatPumpHeater()   a 50 gallon class tank, 22 1/4 inches across and 61 3/4 high, with a small heat pump on top.
   Room air goes in at the front left, over the evaporator, through the fan and out the back right. The condenser is a copper coil wound around the tank, under the foam.
   refs.runs holds the refrigerant paths, so a system can fill them. Rig.Gear.waterRoom uses it when kind is 'hp'. */
(function(){
'use strict';
const T=THREE,Rig=window.Rig,PI=Math.PI,D=PI/180,{form,V}=Rig,G=Rig.Gear||(Rig.Gear={}),W=G.water,P=Rig.prints||(Rig.prints={});
const R=11.1,RT=9.3,RI=9.12,Y0=4.6,Y1=44.6,HEAD=47,TOP=61.6,C0=2*D,C1=104*D,AE=-50*D,AC=50*D,AR=-100*D;
G.hybridSize={R,RT,RI,Y0,Y1,HEAD,TOP,C0,C1,AE,AC,AR};
const at=(a,r,y)=>[Math.sin(a)*r,y,Math.cos(a)*r];
P.hybrid=()=>Rig.print(760,220,(g,w,h)=>{g.fillStyle='#20282e';g.fillRect(0,0,w,h);g.fillStyle='#6fe3a1';g.fillRect(0,h-14,w,14);g.fillStyle='#fff';g.font='900 74px Inter,Arial,sans-serif';g.fillText('HEAT PUMP 50',34,98);g.font='600 38px Inter,Arial,sans-serif';g.fillStyle='#b9d4c6';g.fillText('Water heater',36,160)},{roughness:.35});
P.hybridFace=()=>{const m=Rig.print(520,300,(g,w,h)=>{g.fillStyle='#0b1114';g.fillRect(0,0,w,h);g.fillStyle='#7df0b2';g.font='800 118px Inter,Arial,sans-serif';g.fillText('120°F',44,150);g.font='600 36px Inter,Arial,sans-serif';g.fillStyle='#b8d9c8';g.fillText('HEAT PUMP ONLY',48,222);g.fillStyle='#2c6b4c';for(let i=0;i<4;i++)g.fillRect(48+i*106,250,92,16)},{roughness:.25});m.emissive=new T.Color('#ffffff');m.emissiveMap=m.map;m.emissiveIntensity=.55;return m};
G.heatPumpHeater=(o={})=>Rig.gear((k,part)=>{
 const refs={runs:{}},paint=['paint',{color:'#dde1e0'}],dark=['plastic',{color:'#2a3238',rough:.5}],lining=['gloss',{color:'#33648f',rough:.3}],cu='copper',arc=PI*2-(C1-C0);
 // The tank half: jacket, foam and glass-lined steel, with a slice that lifts away
 const DOME=[[0,46.3],[RT-2,45.9,2.4],[RT,Y1-.4,1.2],[RT,5],[RT-2,3.3,2],[0,3]],IN=[[0,3.2],[RI-1.9,3.5,1.9],[RI,5.1,1],[RI,Y1-.5,1.1],[RI-1.9,45.65,2.2],[0,46.05]],STEEL=[...DOME,...IN],FOAM=[[RT,1.4],[R-.08,1.4],[R-.08,HEAD-.2],[RT-2,HEAD-.2],[RT-2,45.95],[RT,Y1-.4,1.2]];
 const jk=part('hpJacket'),tk=part('hpTank'),cu2=part('hpCut'),wedge=(a,b,f0,f)=>{const q={from:f0,arc:f,seg:96};a.lathe(paint,[[R,HEAD],[R,1.6]],0,0,0,q);a.lathe(dark,[[R+.05,2.4],[R+.05,.6,.15],[R-1.4,.55]],0,0,0,q);b.lathe('steel',DOME,0,0,0,q);b.lathe(lining,IN,0,0,0,q);for(const e of [f0,f0+f]){a.add(form.section(FOAM,e),['plastic',{side:T.DoubleSide,color:'#efe0b2',rough:.96}]);a.add(form.section([[R-.08,1.6],[R+.02,1.6],[R+.02,HEAD],[R-.08,HEAD]],e),['steel',{side:T.DoubleSide,color:'#c9ced1'}]);b.add(form.section(STEEL,e),['steel',{side:T.DoubleSide,color:'#aeb7be'}])}};
 wedge(jk,tk,C1,arc);wedge(cu2,cu2,C0,C1-C0);jk.group.userData.eye=at(-60*D,R,28);tk.group.userData.eye=at(C1,RI,24);
 {const w=6.4,t=w/R,m=jk.add(new T.CylinderGeometry(R+.03,R+.03,1.85,20,1,true,-32*D-t/2,t),P.hybrid(),0,41.5,0);m.castShadow=false}
 // Condenser: the hot refrigerant runs around and around the tank and gives its heat to the water through the steel
 const co=part('hpCondenser'),turns=9.4,H0=41,H1=9,N=Math.round(turns*30),pts=[];for(let i=0;i<=N;i++){const f=i/N,a=AC+.75-f*turns*PI*2;pts.push(V(...at(a,RT+.36,H0+(H1-H0)*f)))}
 let d=0;const S=pts.map((p,i)=>{const t=pts[Math.min(N,i+1)].clone().sub(pts[Math.max(0,i-1)]).normalize();if(i)d+=p.distanceTo(pts[i-1]);return{p,t,d}});co.add(form.tube(S,.3,{seg:9}),cu);refs.runs.condenser=S;const a0=AC+.75,a1=AC+.75-turns*PI*2;co.group.userData.eye=at(48*D,RT+.4,30);
 // Water: cold goes in through a dip tube, hot leaves from the top
 const wt=part('hpPipes');for(const [x,c] of [[4,'#2f7fd6'],[-4,'#d8392e']]){wt.sleeve('galv',.525,16.6,.12,x,53.3,0,{seg:20});wt.cyl(['plastic',{color:c}],.56,.42,x,59.6,0,{seg:20,bevel:.02})}const dt=part('hpDipTube',4,0,0);dt.sleeve(['plastic',{color:'#ece7d6',rough:.4}],.43,36,.08,0,27.4,0,{seg:18});dt.group.userData.eye=[0,20,.4];
 // Two electric elements for days when the heat pump cannot keep up
 const el=part('hpElements');for(const y of [15,33]){const q=el.at(...at(-24*D,RI,y),[0,-24*D,0]);q.tube(['steel',{color:'#6f5a4b',rough:.55}],[[-.5,0,1],[-.5,0,-10.4],[.5,0,-10.4],[.5,0,1]],.16,{bend:.5,seg:10});q.cyl('steel',1.05,.5,0,0,R-RI+.1,{axis:'z',seg:6});q.box(['paint',{color:'#cfd4d3'}],4.6,5.4,.32,0,0,R-RI+.28,{r:.12});for(const s of [-1,1])q.add(form.screw(.14),'steel',0,s*2.3,R-RI+.44,[PI/2,0,0])}el.group.userData.eye=at(-24*D,R,33);
 // The heat pump deck and its cover
 const dk=part('hpDeck');dk.lathe(dark,[[0,HEAD+.35],[R-.2,HEAD+.35,.15],[R-.2,HEAD-.3]],0,0,0,{seg:72});dk.cyl('steel',R-.5,.08,0,HEAD+.42,0,{seg:64});
 const sh=part('hpShroud'),gap=[[AE-34*D,AE+34*D],[130*D-30*D,130*D+30*D]];{const y0=HEAD+.4,y1=TOP-1,ends=[[gap[0][1],gap[1][0]],[gap[1][1],gap[0][0]+PI*2]];for(const [a,b] of ends)sh.lathe(dark,[[R,y1],[R,y0]],0,0,0,{from:a,arc:b-a,seg:84});sh.lathe(dark,[[0,TOP],[R-.7,TOP-.12,.8],[R+.05,TOP-1.4,.2],[R,TOP-1.5]],0,0,0,{seg:84});for(const [a,b] of gap){for(let i=0;i<9;i++)sh.lathe(dark,[[R+.02,y0+.9+i*1.42],[R+.02,y0+.45+i*1.42]],0,0,0,{from:a,arc:b-a,seg:84});for(let i=1;i<6;i++)sh.box(dark,.22,y1-y0,.18,...at(a+(b-a)*i/6,R-.06,(y0+y1)/2),{rot:[0,a+(b-a)*i/6,0],r:.03,s:1})}}sh.group.userData.eye=at(20*D,R,54);
 const pn=part('hpPanel',...at(8*D,R+.12,54.6),[0,8*D,0]);pn.box(['gloss',{color:'#15191c'}],5.4,3.4,.4,0,0,0,{r:.18});pn.print(P.hybridFace(),4.7,2.72,0,0,.215);
 // Evaporator, fan, compressor, expansion valve
 const ev=part('hpCoil',...at(AE,7.65,54),[0,AE,0]);ev.box('fins',10.6,11,1.7,0,0,0,{r:.04,s:1});for(const s of [-1,1])ev.box('galv',.12,11.4,2,s*5.36,0,0,{r:.02,s:1});const bends=[];for(let i=0;i<6;i++){const y=4.6-i*1.84;for(const s of [-1,1])bends.push([s*5.42,y+(s>0?0:-.92)+(s>0?0:0),0,0,s>0?0:PI,PI/2])}ev.many(cu,new T.TorusGeometry(.46,.16,8,14,PI),bends.filter(b=>Math.abs(b[1])<5.2).map(([x,y,z,a,b])=>[x,y,z,0,0,x>0?-PI/2:PI/2]));ev.group.userData.eye=[0,0,.9];
 const fn=part('hpFan',...at(AE,4.95,54),[0,AE,0]);fn.add(form.plate(form.rect(10.4,11),.12,{holes:[[0,0,4.7]],curve:14,bevel:.02}),dark);fn.add(form.sleeve(4.7,1.1,.1,{seg:48}),dark,0,0,-.4,'z');const bl=fn.at(0,0,-.35);bl.group.userData.keep=true;bl.add(form.propeller(4.4,1.05,5,{root:34,tip:24,chord:.86,thick:.07}),['plastic',{color:'#c9d2d6'}],0,0,0,[PI/2,0,0]);bl.cyl('steel',1.1,1.1,0,0,0,{axis:'z',seg:24});refs.fan=bl.group;
 const cp=part('hpCompressor',...at(AC,6.3,HEAD+.5));cp.lathe('enamel',[[0,9.6],[1.4,9.4,.6],[2.6,8.1,1.2],[2.66,1.6,.8],[1.9,.5,.5],[0,.45]],0,0,0,{seg:44});cp.ring('enamel',2.66,.09,0,6.9,0);cp.cyl(['plastic',{color:'#15191c'}],.95,.8,0,9.7,0,{seg:22,bevel:.15});for(let i=0;i<3;i++){const [x,,z]=at(i*120*D,2.7,0);cp.cyl('rubber',.45,.8,x,.35,z,{seg:14});cp.box('steel',1,.1,.8,x*.9,.72,z*.9,{rot:[0,i*120*D,0],r:.02,s:1})}cp.group.userData.eye=[0,5,2.6];
 const xv=part('hpValve',1.6,HEAD+4.3,7.7);xv.lathe('brass',[[0,1.15],[.42,1.1,.1],[.55,.3,.08],[.55,-.5,.1],[.3,-1,.1],[0,-1]],0,0,0,{seg:22});xv.cyl(['plastic',{color:'#1c4f8a'}],.62,.95,0,1.25,0,{seg:24,bevel:.1});xv.group.userData.eye=[0,.2,.6];
 // Refrigerant lines
 const ln=part('hpLines'),C=at(AC,6.3,0),hot=[[C[0]+.4,HEAD+10,C[2]+.6],[C[0]+.4,HEAD+11.6,C[2]+.6],[C[0]+3.3,HEAD+11.6,C[2]+.6],[C[0]+3.3,HEAD+1.2,C[2]+.6],at(a0,RT+.36,HEAD+1.2),at(a0,RT+.36,H0)],
  liq=[at(a1,RT+.36,H1),at(a1,RT+.36,H1+1.6),at(-12*D,R-1.1,H1+1.6),at(-12*D,R-1.1,HEAD+2.2),[1.6,HEAD+2.2,7.7],[1.6,HEAD+3.4,7.7]],E=at(AE+.62,8.6,0),mixd=[[1.6,HEAD+4.3,7.7],[-.4,HEAD+4.3,7.9],[E[0]+.2,HEAD+3.4,E[2]]],suc=[[E[0]+.2,HEAD+11.6,E[2]],[-.6,HEAD+11.6,8.2],[C[0]-1.2,HEAD+11.6,C[2]+1.2],[C[0]-1.2,HEAD+9.2,C[2]+1.2]];
 ln.tube(cu,hot,.19,{bend:.7});ln.tube(cu,liq,.17,{bend:.6});ln.tube(cu,mixd,.14,{bend:.5});ln.tube(cu,suc,.25,{bend:.8});Object.assign(refs.runs,{hot,liq,mixd,suc});ln.group.userData.eye=[2,HEAD+10,8];
 // Water that the cold coil takes out of the air
 const dr=part('hpDrain');dr.box(dark,11.4,.9,3.2,...at(AE,7.5,HEAD+1),{rot:[0,AE,0],r:.15});dr.tube(['plastic',{color:'#eef0ee'}],[at(AE-.5,8.2,HEAD+.9),at(AE-.5,R+.9,HEAD+.9),at(AE-.5,R+.9,3.2)],.34,{bend:.8});dr.group.userData.eye=at(AE-.5,R+.9,30);
 // Relief valve and its pipe, the same as any other tank
 const rv=part('hpRelief',...at(AR,R,41),[0,AR,0]);rv.cyl('brass',.53,1.9,0,0,.1,{axis:'z',seg:20});rv.lathe('brass',[[0,2.5],[.55,2.45,.12],[.62,1.7,.05],[.86,1.55,.08],[.92,-.8,.2],[.72,-1.1,.05],[.72,-1.75,.05],[.55,-1.75]],0,0,1.75,{seg:28});rv.box('steel',.62,.09,2.1,0,2.78,2.45,{r:.03});rv.sleeve(cu,.4375,33.6,.06,0,-18.6,1.75,{seg:20});rv.group.userData.eye=[0,.4,2.4];
 const pan=part('hpPan');pan.lathe('aluminum',[[0,.5],[12.9,.5,.35],[13.1,2.6,.05],[13.4,2.7,.08],[13.45,2.45],[13.28,2.35],[13.15,.35,.3],[0,.35]],0,0,0,{seg:72});
 return refs},o.gear);

Object.assign(Rig.PARTS=Rig.PARTS||{},{
 hpJacket:['Jacket','Painted steel over thick foam.'],hpCut:['Jacket','Painted steel over thick foam.'],hpTank:['Glass-lined steel tank','The same kind of tank a gas heater has, with no flue up the middle.'],
 hpCondenser:['Condenser coil','Copper tube wound around the tank. Hot refrigerant gives its heat to the water through the steel.'],hpCoil:['Evaporator coil','Cold refrigerant boils in here and soaks up heat from the room air.'],hpFan:['Fan','Pulls room air through the evaporator.'],
 hpCompressor:['Compressor','Squeezes the refrigerant so it gets hotter than the water. This is where the electricity goes.'],hpValve:['Expansion valve','Drops the pressure, so the refrigerant turns cold again.'],hpLines:['Refrigerant lines','Join the four parts into one loop.'],hpShroud:['Cover','Keep its grilles clear. The heat pump needs room air.'],hpPanel:['Control panel','Sets the temperature and the mode.'],
 hpElements:['Electric elements','Backup heat for busy days. They make 1 unit of heat from each unit of electricity.'],hpDrain:['Condensate pan and drain','The cold coil takes water out of the air. It has to go to a drain.'],hpDeck:['Heat pump deck','Holds the heat pump on top of the tank.'],hpPipes:['Water connections','Blue is cold in. Red is hot out.'],hpDipTube:['Dip tube','Carries cold water to the bottom.'],hpRelief:['Temperature and pressure relief valve','Opens at 210°F or 150 psi. Every tank needs one, whatever heats it.'],hpPan:['Drain pan','Catches a leak and carries it to a drain.']
});
})();
