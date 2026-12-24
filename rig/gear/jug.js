/* Rig gear: a disposable refrigerant cylinder, the kind a supply house sells. Built in inches, comes back in feet.
   const j=Rig.Gear.jug({name:'R-410A',flammable:false,cut:false});   j.userData.set({fill:.03}) moves the liquid in a cut one.
   j.userData.top is the height of the handle in feet. Part name: jug. */
(function(){
'use strict';
const T=THREE,Rig=window.Rig,G=Rig.Gear||(Rig.Gear={}),PI=Math.PI,R=4.7,Y0=.5,Y1=14.2,DOME=2.5;
const label=(name,hot)=>Rig.print(1024,520,(g,w,h)=>{
 g.fillStyle='#f6f5ef';g.fillRect(0,0,w,h);g.fillStyle=hot?'#b3261e':'#17485e';g.fillRect(0,0,w,92);g.fillStyle='#fff';g.textAlign='center';g.textBaseline='middle';g.font='700 44px Inter,Arial,sans-serif';g.fillText(hot?'FLAMMABLE REFRIGERANT':'REFRIGERANT',w/2,48);
 let px=210;do{px-=6;g.font=`800 ${px}px Inter,Arial,sans-serif`}while(g.measureText(name).width>w-90);g.fillStyle='#12181c';g.fillText(name,w/2,250);
 g.font='600 36px Inter,Arial,sans-serif';g.fillStyle='#37434b';g.fillText('Disposable cylinder. Never refill it.',w/2,408);g.fillRect(70,452,w-140,3);g.textAlign='left';g.textBaseline='alphabetic'},{roughness:.55});
G.jug=(o={})=>{
 const paint=['paint',{color:o.color||'#b7b8ae',rough:.42,coat:[.3,.3]}],both=['paint',{...paint[1],side:T.DoubleSide}],arc=(c,a,b,n=9)=>Array.from({length:n+1},(_,i)=>{const f=a+(b-a)*i/n;return[Math.max(0,Math.sin(f)*R),c+Math.cos(f)*DOME]}),wall=[...arc(Y1-DOME,0,PI/2),...arc(Y0+DOME,PI/2,PI)],W=2.1;
 const m=Rig.gear((k,part)=>{
  const refs={},b=part('jug');b.lathe(paint,wall,0,0,0,o.cut?{seg:56,from:W/2,arc:PI*2-W}:{seg:56});
  if(o.cut){const p=b.lathe('glass',wall,0,0,0,{seg:40,from:-W/2,arc:W});p.renderOrder=5;
   // The liquid is the inside of the shell with a flat top.
   const l=b.at(0,0,0);l.group.userData.keep=true;refs.liquid=l;refs.ink=new T.MeshStandardMaterial({color:'#6fc6e6',roughness:.08,transparent:true,opacity:.62,depthWrite:false,emissive:'#1d6f92',emissiveIntensity:.35})}
  b.ring(paint,R+.02,.1,0,8.9,0,{thin:8,seg:56});b.ring(paint,R*.72,.2,0,.28,0,{thin:8,seg:48});
  // The collar with its two hand holes, and the valve inside it.
  const cy=Y1-.55;for(const s of [0,PI]){const c=b.at(0,0,0,[0,s,0]);for(const a of [-.95,.95])c.add(new T.CylinderGeometry(2.9,2.9,3.1,14,1,true,a-.25,.5),both,0,cy+1.55,0);c.add(new T.CylinderGeometry(2.9,2.9,.75,28,1,true,-1.2,2.4),both,0,cy+2.75,0)}
  b.ring(paint,2.9,.13,0,cy+3.12,0,{thin:8,seg:48});b.cyl('brass',.55,1.9,0,Y1+.7,0,{bevel:.08});b.cyl('brass',.3,1.2,.75,Y1+1.1,0,{axis:'x'});b.lathe(['plastic',{color:'#1d2226'}],[[0,.4],[1,.34,.1],[1.05,-.2,.1],[0,-.3]],0,Y1+2,0,{seg:9});
  // Flammable refrigerants carry a red band on the shoulder.
  if(o.flammable)b.add(new T.CylinderGeometry(R*.985,R+.03,.9,56,1,true),['paint',{color:'#b3261e',side:T.DoubleSide,rough:.4}],0,Y1-DOME+.45,0);
  if(o.name){const lw=7.4/R;b.add(new T.CylinderGeometry(R+.025,R+.025,3.9,40,1,true,(o.cut?PI:0)-lw/2,lw),label(o.name,o.flammable),0,6.2,0).castShadow=false}
  return refs});
 const r=m.userData.refs;m.userData.top=(Y1+3.2)/12;m.userData.r=R/12;
 m.userData.set=({fill=0}={})=>{if(!r.liquid)return;const g=r.liquid.group;while(g.children.length){g.children[0].geometry.dispose();g.remove(g.children[0])}if(fill<=0)return;
  const q=R-.12,d=DOME-.1,c0=Y0+DOME,half=y=>y<c0?q*Math.sqrt(Math.max(0,1-((c0-y)/d)**2)):y>Y1-DOME?q*Math.sqrt(Math.max(0,1-((y-Y1+DOME)/d)**2)):q,N=80,lo=Y0+.1,hi=Y1-.1,v=[0];for(let i=1;i<=N;i++)v.push(v[i-1]+half(lo+(hi-lo)*(i-.5)/N)**2);let i=1;while(i<N&&v[i]<fill*v[N])i++;
  const y=lo+(hi-lo)*i/N,pts=[[0,y]];for(let n=0;n<=16;n++){const h=y+(lo-y)*n/16;pts.push([half(h),h])}const s=new T.Mesh(new T.LatheGeometry(pts.map(p=>new T.Vector2(Math.max(.001,p[0]),p[1])).reverse(),48),r.ink);s.renderOrder=3;g.add(s);m.userData.level=y/12};
 return m};
})();
