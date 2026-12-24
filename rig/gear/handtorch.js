/* Rig gear: a hand torch and a pair of safety goggles. Inches in, feet out. Load it after gear/torch.js and gear/service.js.
   handTorch()   a propane bottle with a burner tube that points left and down. set({fuel:0..1}) lights it. userData.tip is where the flame starts, in feet. Part name: handTorch.
   goggles()     clear lens, soft frame, side vents and a strap, looking along +z. Part name: coldGoggles. */
(function(){
'use strict';
const T=THREE,Rig=window.Rig,G=Rig.Gear||(Rig.Gear={}),{form,V}=Rig,H=G.bits,PI=Math.PI,LEAN=.86;
G.handTorch=()=>{
 let fire=null;const TIP=[-6.4,12.6,0],m=Rig.gear((k,part)=>{
  const b=part('handTorch'),blue=['paint',{color:'#1d5fae',rough:.35,coat:[.4,.25]}],brass=['brass',{rough:.3}];
  b.lathe(blue,[[.5,10.5],[.55,10.2,.3],[1.4,8.6,1],[1.4,.2,.2],[1.28,0,.12],[1.1,.35,.1],[0,.35]],0,0,0,{seg:44});
  b.print(Rig.print(700,420,(g,w,h)=>{g.fillStyle='#f4f3ec';g.fillRect(0,0,w,h);g.fillStyle='#c8322a';g.fillRect(0,0,w,110);g.fillStyle='#fff';g.textAlign='center';g.textBaseline='middle';g.font='800 74px Inter,Arial,sans-serif';g.fillText('PROPANE',w/2,58);g.fillStyle='#1b2227';g.font='700 44px Inter,Arial,sans-serif';g.fillText('Flammable gas',w/2,196);g.font='600 34px Inter,Arial,sans-serif';g.fillText('Keep under 120°F',w/2,268)},{roughness:.5}),2.2,1.32,0,4.6,1.42);
  b.cyl(brass,.62,.9,0,10.9,0,{seg:6,bevel:.08});b.cyl(brass,.46,1.3,0,11.9,0,{seg:28});b.cyl(brass,.24,1.1,.8,11.9,0,{axis:'x',seg:18});b.cyl(['plastic',{color:'#c8322a'}],.62,.5,1.5,11.9,0,{axis:'x',seg:8,bevel:.12});
  b.tube(brass,[[0,12.4,0],[0,14.7,0],[-2.3,14.5,0]],.2,{bend:1.1,seg:14});b.tube(['stainless',{streak:[0,0,0,0],rough:.26}],[[-2.1,14.6,0],TIP],.38,{seg:20,caps:false});b.tube(['stainless',{streak:[0,0,0,0],color:'#8d8f97',rough:.34}],[[-5.3,13.11,0],TIP],.46,{seg:20,caps:false})});
 if(G.flame){fire=G.flame();fire.position.set(...TIP).multiplyScalar(1/12);fire.scale.setScalar(1/12*1.15);fire.rotation.z=2.005;const lamp=fire.children.find(o=>o.isLight);if(lamp)fire.remove(lamp);m.add(fire)}   // no lamp: a new light makes every material start over
 m.userData.tip=V(...TIP).multiplyScalar(1/12);m.userData.set=({fuel=0}={})=>{fire?.userData.set({fuel,ox:fuel>.05?.92:0})};m.userData.set();return m};
G.goggles=()=>Rig.gear((k,part)=>{
 const g=part('coldGoggles'),soft=['rubber',{color:'#9db9c3',rough:.4}],R=3.7,out=[[-3.35,-1.5,1],[-1.1,-1.55,.5],[-.55,-.75,.5],[.55,-.75,.5],[1.1,-1.55,.5],[3.35,-1.5,1],[3.35,1.5,1],[-3.35,1.5,1]],hole=[[-2.9,-1.05,.75],[-1.35,-1.1,.4],[-.75,-.3,.4],[.75,-.3,.4],[1.35,-1.1,.4],[2.9,-1.05,.75],[2.9,1.05,.75],[-2.9,1.05,.75]];
 g.add(H.bend(form.plate(out,1.3,{bevel:.28,segs:3,steps:10,holes:[hole]}),R),soft,0,0,-R-.65);
 g.add(H.bend(form.plate([[-3.05,-1.2,.85],[-1.25,-1.25,.4],[-.65,-.45,.4],[.65,-.45,.4],[1.25,-1.25,.4],[3.05,-1.2,.85],[3.05,1.2,.85],[-3.05,1.2,.85]],.1,{bevel:.03,steps:10}),R+.5),['glass',{color:'#e4f5fb',clear:.14,rough:.03}],0,0,-R-.6);
 for(const s of [-1,1])for(const x of [.9,2.1])g.cyl(['plastic',{color:'#e8edee'}],.3,.34,s*x,1.62,-.75-x*x*.13,{seg:18,bevel:.08});
 const band=new T.CylinderGeometry(1,1,1.05,44,1,true,PI/2+.12,PI*1.5-.02-.12*2-PI/2);band.scale(3.5,1,4.4);g.add(band,['cloth',{color:'#262d31',side:T.DoubleSide}],0,.1,-3)});
Object.assign(Rig.PARTS,{handTorch:['Hand torch','Never use a flame on a refrigerant cylinder. The pressure climbs faster than you can react.'],coldGoggles:['Safety goggles','They seal around your eyes. Liquid refrigerant can blind you.'],coldGloves:['Insulated gloves','Liquid refrigerant freezes skin in seconds.']});
})();
