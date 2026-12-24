/* Rig gear: the control compartment of a small package unit, opened up and wired for real. Inches in, feet out.

   const b=Rig.Gear.controls();  rig.add(b.group);  b.attach(rig);
   b.set({call:true,water:.8,open:['float']})   change anything rig/circuit.js understands. The contactor, motors, switches, wires and meter follow.
   b.s                      the solved circuit right now: b.s.volts('R','C')
   b.lead('red','R',ms)     put a probe on a terminal; null puts it away.   b.mode('volts'|'ohms')   what the meter is set to
   b.home([x,y,z],yaw,pitch) hang the meter somewhere, in inches. null hides it.   b.reading()   {text,unit,v}, what it shows now
   b.clamp('w16')           close the amp clamp around a wire, or ['w1','w2'] for both at once, or null.   b.gripAt('w16')   where that is.   b.noteAt('w16')   {at,dx,dy} for a label
   b.grab('red',rest)       that probe as a tool for a drag step: turn:(k,t)=>t.userData.touch(k), move:t=>t.userData.pull().   b.grabClamp(rest) the same for the clamp
   b.points(true,only)      let terminals be tapped. Terminal T is the part 't_T'.   b.at('R')   where it is, in feet
   b.on(f)                  f(b.s) runs after every change
   b.show(['w12'])          light wires in one plain color, power or not.   b.only([...]) keep these bright and dim the rest
   b.lock(true)             hang the lock and tag.   b.tagsOn(false)   hide the wire numbers
   b.xray(true)             turn the motor shells and the capacitor to glass
   b.outlet                 the service outlet beside the unit: 't_VH' and 't_VN', always live, for proving a meter

   Every wire is a part named by its number in rig/circuit.js, w1 to w22. A wire lights up only while it carries current, in its own insulation color.
   A wire that is live but carries nothing stays dark. Use the meter. Every point joined by plain wire carries the same number tag.
   Sizes: 40 amp frame two-pole contactor, 40 VA open-frame transformer, 2 inch round dual capacitor, 60 amp pull-out disconnect. */
(function(){
'use strict';
const T=THREE,Rig=window.Rig,PI=Math.PI,{form,V,clamp,mix}=Rig,G=Rig.Gear||(Rig.Gear={}),P=Rig.prints||(Rig.prints={}),C=Rig.circuit;
const font=(g,px,w=700)=>{g.font=`${w} ${px}px Inter,Arial,sans-serif`},INK={black:'#17191c',red:'#c8322a',orange:'#e47a1c',blue:'#2b62c9',yellow:'#e8bd1e',green:'#2f9c4a',purple:'#7d48ad',white:'#e9ebe8',brown:'#7c4c2a'};
const BAKE=['plastic',{color:'#1b1e21',rough:.52}],CUT=['paint',{color:'#c33a2c',rough:.5}],PAINT=['paint',{color:'#b9beba'}],PLATE=['galv',{color:'#c9d0d4'}],BACKP=['paint',{color:'#c4cbce',rough:.5}],LAM=['steel',{color:'#8f979d',rough:.45,fin:{axis:'y',pitch:300,open:.35,dark:.5}}],WOUND={rough:.34,fin:{axis:'z',pitch:330,open:.4,dark:.55}},CLEAR=['glass',{clear:.13}];

/* ---------- where every terminal is, in inches ---------- */
const AT={DL1:[-14.5,26.4,4.75],DL2:[-11.9,26.4,4.75],DT1:[-14.5,20.9,4.75],DT2:[-11.9,20.9,4.75],
 L1:[-.92,24,2.62],L2:[.92,24,2.62],T1:[-.92,20,2.62],T2:[.92,20,2.62],A1:[1.95,21.6,.85],A2:[-1.95,21.6,.85],
 XP1:[-4.75,25.7,1.4],XP2:[-4.75,26.5,1.4],XR:[-7,24.55,1.3],XC:[-5.4,24.55,1.3],
 R:[-7.4,21.2,.98],G:[-6.7,21.2,.98],Y:[-6,21.2,.98],W:[-5.3,21.2,.98],C:[-4.6,21.2,.98],
 KC:[4.9,20.35,2.05],KH:[5.45,20.35,1.15],KF:[4.35,20.35,1.15],H1:[-3.25,12.1,1.5],H2:[-1.55,12.1,1.5],P1:[1.15,12.1,1.5],P2:[2.85,12.1,1.5],
 F1:[-12.05,11,3.4],F2:[-10.55,11,3.4],tR:[-24.5,24.75,3.95],tW:[-23.7,24.75,3.95],tY:[-22.9,24.75,3.95],tG:[-22.1,24.75,3.95],tC:[-21.3,24.75,3.95],
 MC:[12.3,13.75,1.55],MS:[11.5,12.4,1.55],MR:[13.1,12.4,1.55],BK:[9.9,26.3,-1.9],WH:[10.5,26.3,-1.9],BN:[11.1,26.3,-1.9],GND:[5.9,6.9,.75],VH:[-22.62,12.15,3.42],VN:[-23.18,12.15,3.42]};
/* The way each wire runs. Line wires sit in front, control wires lie on the plate. */
const RUN={
 w1:[[-14.5,20.7,4.75],[-14.5,18.95,4.75],[-14.5,18.95,1.35],[-3.8,18.95,1.35],[-3.8,25.3,1.35],[-.92,25.3,1.35],[-.92,25.3,2.7],[-.92,24.2,2.7]],
 w2:[[-11.9,20.7,4.75],[-11.9,18.5,4.75],[-11.9,18.5,1.35],[-2.4,18.5,1.35],[-2.4,24.9,1.35],[.92,24.9,1.35],[.92,24.9,2.7],[.92,24.2,2.7]],
 w3:[[-1.18,24.1,2.75],[-1.18,25.7,2.75],[-1.18,25.7,1.75],[-3.6,25.7,1.75],[-4.6,25.7,1.4]],w4:[[.66,24.1,2.75],[.66,26.5,2.75],[.66,26.5,1.75],[-3.6,26.5,1.75],[-4.6,26.5,1.4]],
 w5:[[-7,24.6,1.3],[-7,23.3,1.2],[-7.92,22.6,1.05],[-7.92,21.75,1.02],[-7.4,21.3,1.02]],w6:[[-5.4,24.6,1.3],[-5.4,23.3,1.2],[-4.08,22.6,1.05],[-4.08,21.75,1.02],[-4.6,21.3,1.02]],
 w7:[[-7.4,21.05,1.02],[-7.4,20.25,.5],[-9.3,20.25,.5],[-16.4,19.2,.9],[-18.1,19.2,3.3],[-24.5,19.2,3.3],[-24.5,24.2,3.5],[-24.5,24.6,3.9]],
 w9:[[-22.1,24.6,3.9],[-22.1,24.2,3.5],[-22.1,19.8,3.3],[-18.1,19.8,3.3],[-16.4,19.8,.9],[-9.3,19.95,.5],[-6.7,19.95,.5],[-6.7,21.05,1.02]],
 w8:[[-22.9,24.6,3.9],[-22.9,24.2,3.5],[-22.9,19.5,3.3],[-18.1,19.5,3.3],[-16.4,19.5,.9],[-9.3,19.65,.5],[-6.12,19.65,.5],[-6.12,21.05,1.02]],
 w10:[[-4.72,21.05,1.02],[-4.72,19.35,.5],[-9.3,19.35,.5],[-16.4,20.1,.9],[-18.1,20.1,3.3],[-21.3,20.1,3.3],[-21.3,24.2,3.5],[-21.3,24.6,3.9]],
 w11:[[-5.86,21.05,1.02],[-5.86,20.2,.85],[-5.86,17.9,.85],[-5.86,17.2,1.35],[-5.86,13.6,1.35],[-7.4,13.6,1.35],[-8.6,13.25,3.4],[-10.3,13.25,3.4],[-12.05,13.25,3.4],[-12.05,11.2,3.4]],
 w12:[[-10.55,11.2,3.4],[-10.55,12.6,3.4],[-10.2,12.95,2.55],[-8.7,12.95,2.55],[-7.6,13.1,1.5],[-3.25,13.1,1.5],[-3.25,12.3,1.5]],
 w13:[[-1.55,12.3,1.5],[-1.55,13.1,1.5],[1.15,13.1,1.5],[1.15,12.3,1.5]],w14:[[2.85,12.3,1.5],[2.85,13.4,1.5],[2.85,14.4,.85],[2.85,21.6,.85],[2.15,21.6,.85]],
 w15:[[-2.15,21.6,.85],[-3.5,21.6,.7],[-3.5,20.45,.7],[-4.48,20.45,.8],[-4.48,21.05,1.02]],
 w16:[[-.92,19.8,2.7],[-.92,14.75,2.3],[9.2,14.75,2.3],[12.3,14.9,1.9],[12.3,13.95,1.7]],w17:[[.92,19.8,2.7],[.92,14.3,2.3],[9.2,14.3,2.6],[14.3,14.2,2.6],[14.3,12.4,2],[13.3,12.4,1.7]],
 w18:[[1.18,19.9,2.75],[1.18,18.3,2.75],[3.2,18.3,2.75],[3.2,21.1,2.6],[4.9,21.1,2.3],[4.9,20.5,2.05]],w19:[[5.45,20.5,1.15],[5.45,21,1.15],[6.7,21,1.15],[6.7,13.8,1.35],[10.3,13.8,1.6],[10.3,12.4,1.7],[11.3,12.4,1.7]],
 w20:[[-1.18,19.9,2.75],[-1.18,17.6,3.05],[6.9,17.6,3.05],[6.9,25.4,2.2],[9.9,25.4,-.7],[9.9,26.2,-1.8]],w21:[[5.12,20.5,2.1],[5.12,21.7,2.1],[7.3,21.7,1.7],[7.3,25,1.3],[10.5,25,-.7],[10.5,26.2,-1.8]],
 w22:[[11.1,26.2,-1.8],[11.1,24.6,-.7],[7.7,24.6,.9],[7.7,22.2,.9],[4.35,22.2,1.15],[4.35,20.5,1.15]]};
/** Which way the current is drawn: out from the hot side and back to the common. */
const BACK=new Set(['w2','w4','w6','w10','w17','w18','w19','w21']);
/** Where two wires run close enough together for one set of jaws. */
const PAIR={'w1,w2':.42};
/** A clear stretch of each wire where a clamp can close, as a share of its length, and which way the clamp hangs. */
/* Where a wire's number label reads best: a point on the wire in inches, and which way the label hangs off it in pixels. */
const NOTE={w11:[-5.86,15.7,1.35,-30,13],w12:[-5.4,13.1,1.5,0,41],w13:[-.2,13.1,1.5,0,-14],w14:[2.85,13.5,1.5,31,27],w16:[11.4,14.86,2.05,0,-14]};
const GRIP={w1:.605,w2:.68,w5:.4,w11:.3,w14:.76,w15:.5,w16:.19,w17:.19,w18:.45,w19:.55,w20:.52,w21:.5,w22:.5};

/* ---------- printed things ---------- */
const NUMS=[...new Set(Object.values(C.TERMINALS).map(t=>t[0]))].filter(n=>n);
/** Number tags all share one picture, so they draw in one go. */
P.numbers=()=>Rig.print(512,512,(g,w)=>{g.clearRect(0,0,w,w);NUMS.forEach((n,i)=>{const x=(i%4)*128,y=Math.floor(i/4)*128;g.fillStyle='#fdfdf8';g.beginPath();g.roundRect(x+4,y+14,120,100,20);g.fill();g.strokeStyle='#15191c';g.lineWidth=6;g.stroke();g.fillStyle='#101417';font(g,74,800);g.textAlign='center';g.textBaseline='middle';g.fillText(n,x+64,y+68)})},{transparent:true,alphaTest:.5,roughness:.6});
const tagGeo=(n,w)=>{const i=NUMS.indexOf(n),g=new T.PlaneGeometry(w,w),u=g.attributes.uv;for(let k=0;k<4;k++)u.setXY(k,(i%4+u.getX(k))/4,1-(Math.floor(i/4)+1-u.getY(k))/4);return g};
const tr=s=>typeof window.T==='function'?window.T(s):s;// Spanish, when it is on
const words=(w,h,bg,list,o)=>Rig.print(w,h,(g)=>{g.fillStyle=bg;g.fillRect(0,0,w,h);for(const [t,x,y,px,col,wt,al] of list){g.fillStyle=col||'#14181b';font(g,px,wt||800);g.textAlign=al||'center';g.textBaseline='middle';g.fillText(tr(t),x,y)}},o);
P.xfmr=()=>words(420,240,'#f3f4ee',[['CONTROL TRANSFORMER',210,40,32],['PRI 240 V   60 Hz',210,96,34],['SEC 24 V   40 VA',210,146,38],['CLASS 2',210,200,30,'#9b2f22']]);
P.dualCap=()=>words(620,420,'#eef1f2',[['45 + 5 µF ±6%',310,92,66],['440 VAC   60 Hz',310,172,50],['DUAL RUN CAPACITOR',310,250,40,'#1c57a5'],['Discharge before you touch it',310,330,36,'#a32a20',700]]);
P.warnBox=()=>words(560,240,'#fff',[['⚠  240 V INSIDE',280,56,54,'#b3261e'],['Pull the disconnect. Lock it.',280,132,36,'#111',650],['Test before you touch.',280,186,36,'#111',650]]);
/** The paper stuck inside the unit. It is the same drawing as the board in rig/gear/ladder.js, line for line, without the float switch that somebody added later. */
P.schematic=()=>Rig.print(1040,760,(g,w,h)=>{const k=19.6,X=x=>10+x*k,Q=y=>h-52-y*k,ink='#15191c';g.fillStyle='#f6f7f4';g.fillRect(0,0,w,h);g.strokeStyle=g.fillStyle=ink;g.lineWidth=3.5;g.lineJoin=g.lineCap='round';
 const t=(s,x,y,px=22,al='center')=>{font(g,px,700);g.textAlign=al;g.textBaseline='middle';g.fillText(tr(s),X(x),Q(y))},line=(...p)=>{g.beginPath();p.forEach(([x,y],i)=>i?g.lineTo(X(x),Q(y)):g.moveTo(X(x),Q(y)));g.stroke()},ring=(x,y,r,s)=>{g.beginPath();g.arc(X(x),Q(y),r*k,0,7);g.stroke();t(s,x,y,s.length>3?20:24)},gap=(x,y,s)=>{for(const d of [-.9,.9])line([x+d,y-1.3],[x+d,y+1.3]);t(s,x,y+2.2)},cap=(y,s)=>{line([31.7,y-1.3],[31.7,y+1.3]);g.beginPath();g.arc(X(34.4),Q(y),2*k,PI*.8,PI*1.2);g.stroke();t(s,32.1,y+2)},dot=(x,y)=>{g.beginPath();g.arc(X(x),Q(y),5.5,0,7);g.fill()};
 line([4.5,30.6],[4.5,13.6],[21.2,13.6]);line([47.5,30.6],[47.5,13.6],[28.8,13.6]);line([4.5,27],[8.6,27]);line([10.4,27],[22.8,27]);line([27.2,27],[41.6,27]);line([43.4,27],[47.5,27]);line([14,27],[14,20],[23.1,20]);line([26.9,20],[36,20],[36,27]);line([25,24.8],[25,23.2],[31.7,23.2]);line([32.4,23.2],[36,23.2]);line([25,18.1],[25,16.4],[31.7,16.4]);line([32.4,16.4],[36,16.4],[36,20]);
 line([21.2,11.2],[4.5,11.2],[4.5,2.9],[8.6,2.9]);line([10.4,2.9],[27.2,2.9]);line([30.4,2.9],[47.5,2.9],[47.5,11.2],[28.8,11.2]);line([4.5,7.2],[8.6,7.2]);line([10.4,7.2],[21.2,7.2]);line([24.2,7.2],[27.8,7.2]);line([30.8,7.2],[38.8,7.2]);line([42.2,7.2],[47.5,7.2]);
 for(const [y,s] of [[13.6,1],[11.2,-1]])for(let i=0;i<5;i++){g.beginPath();g.arc(X(21.96+i*1.52),Q(y),.76*k,0,PI,s<0);g.stroke()}
 gap(9.5,27,'CC');gap(42.5,27,'CC');gap(9.5,7.2,'Y');gap(9.5,2.9,'G');ring(25,27,2.2,'COMP');ring(25,20,1.9,'FAN');ring(40.5,7.2,1.7,'CC');ring(28.8,2.9,1.6,'IFR');cap(23.2,'45 µF');cap(16.4,'5 µF');
 for(const [x,s,low] of [[22.7,'HPS'],[29.3,'LPS',1]]){dot(x-1.5,7.2);dot(x+1.5,7.2);line([x-1.5,7.2],[x+1.5,low?6.85:7.55]);line([x+.2,low?7:7.3],[x+.2,5.6]);g.beginPath();g.arc(X(x+.2),Q(4.9),.8*k,PI,0);g.closePath();g.stroke();t(s,x,9.3)}
 for(const [x,y] of [[4.5,27],[47.5,27],[14,27],[36,27],[36,23.2],[36,20],[4.5,7.2],[47.5,7.2]])dot(x,y);for(const [n,x,y] of [[3,5.6,20.4],[4,46.4,20.4],[5,18.4,28],[6,38.8,28],[7,27.6,24.1],[8,27.6,17.3],[10,5.8,9.4],[11,15.8,8.1],[13,26,8.1],[14,34.8,8.1],[15,46.2,9.4],[16,18.8,3.8]])t(n,x,y,19);
 t('L1',3,29.8,30);t('L2',49,29.8,30);t('R',3,10.4,30);t('C',49,10.4,30);t('WIRING DIAGRAM',26,33.6,34);t('240 V',26,31,24);t('24 V',12,12.4,22);t('40 VA',33,12.4,22);t('DRAWN AT REST, NO POWER',26,-.6,20)},{roughness:.8});
P.lockTag=()=>words(300,520,'#fbfbf6',[['DANGER',150,82,62,'#fff'],['DO NOT',150,190,56],['TURN ON',150,250,56],['Someone is',150,350,34,'#111',650],['working on this',150,394,34,'#111',650]]);

/* ---------- light on a wire: a faint rim outside the insulation, and small lights that travel along it while current flows ---------- */
const GLOWF=`uniform float rigT,on,go,back,lit,hi;uniform vec3 col;varying vec2 u;varying vec3 n,e;varying float k;void main(){
 // d is how far across the sleeve we are: 0 down the middle, 1 at the edge. The wire fills the middle out to k and stays bare, so its own color shows.
 float f=abs(dot(normalize(n),normalize(e))),d=sqrt(max(0.,1.-f*f)),out1=smoothstep(k*.92,k*1.15+.02,d),rim=out1*pow(1.-d,1.3);
 // The lights: short, round, one every two and a half inches or so.
 float s=(fract((back>.5?-u.x:u.x)*.4-rigT*go*1.05)-.5)/.4,r=length(vec2(s*2.6,d*.9)),bead=step(.01,go)*exp(-r*r*9.),glow=step(.01,go)*exp(-r*r*2.6)*(1.-d);
 vec3 warm=mix(vec3(1.,.56,.08),vec3(1.,.95,.78)*1.35,smoothstep(.25,.9,bead));
 float a=max(lit*on,hi),run=clamp(bead*.95+glow*.45,0.,1.),still=mix(rim*.34,max(rim*1.5,.1*(1.-out1)),hi);
 vec3 c=mix(mix(col,vec3(.3,.95,1.)*1.2,hi),warm,run/(run+still+.001));gl_FragColor=vec4(c,a*clamp(max(run*step(.01,on),still),0.,1.));
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`;
/* rad is the sleeve's radius and core is how much of it the wire fills. From far off the sleeve swells a little, so a thin wire still shows its light. */
const glowInk=(back,core=.5,rad=0)=>new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{rigT:Rig.clock,on:{value:0},go:{value:0},lit:{value:1},hi:{value:0},back:{value:back?1:0},core:{value:core},rad:{value:rad},col:{value:new T.Color('#ffb63d')}},vertexShader:'uniform float core,rad,hi;varying vec2 u;varying vec3 n,e;varying float k;void main(){u=uv;vec4 p=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);float R=rad*length(modelViewMatrix[0].xyz),x=rad>0.?max(0.,-p.z*mix(.0021,.0034,hi)-R):0.;p.xyz+=n*x;k=R>0.?core*R/(R+x):core;e=-p.xyz;gl_Position=projectionMatrix*p;}',fragmentShader:GLOWF});
/* What each insulation color looks like lit up. */
const SHINE={black:'#9fb0bd',red:'#ff5545',orange:'#ff9d42',blue:'#5b92ff',yellow:'#ffdc45',green:'#4fdd78',purple:'#b583f2',white:'#ffffff',brown:'#d59058'};
/** Give a mesh another shape for taps only. Nothing extra is drawn. */
G.tapShape=(m,geo)=>{const f=new T.Mesh(geo);m.raycast=function(ray,hits){f.matrixWorld.copy(this.matrixWorld);const a=[];T.Mesh.prototype.raycast.call(f,ray,a);for(const h of a){h.object=this;hits.push(h)}};return m};
/** Make a thin line easy to tap: anywhere within about 18 pixels of it counts, a fingertip, however far the camera is. lines: lists of points in the mesh's own space. Checks that look a set distance, like the ones that hide labels, still use its true shape. */
const near=new T.Ray(),back1=new T.Matrix4(),onRay=V(),onLine=V();
G.easyTap=(m,lines,least=.3,wide=.0145)=>{m.raycast=function(ray,hits){if(ray.far!==Infinity)return T.Mesh.prototype.raycast.call(this,ray,hits);near.copy(ray.ray).applyMatrix4(back1.copy(this.matrixWorld).invert());const k=this.matrixWorld.getMaxScaleOnAxis();let best=null;for(const S of lines)for(let i=0;i<S.length-1;i++){const d=Math.sqrt(near.distanceSqToSegment(S[i],S[i+1],onRay,onLine)),t=onRay.distanceTo(near.origin);if(d<Math.max(least,t*wide)&&(!best||d/t<best.a))best={a:d/t,t,p:onLine.clone()}}if(best)hits.push({distance:best.t*k+best.a*4,point:best.p.applyMatrix4(this.matrixWorld),object:this})};return m};
/** A wire that can glow and is easy to tap. Any gear can use it: k is a kit, name the part, color a name from the list above. */
G.wire=(k,name,color,pts,r,o={})=>{const w=k.part(name),geo=form.tube(pts,r,{bend:o.bend??.42,seg:9,steps:5,soft:o.soft});w.add(geo,['rubber',{color:INK[color]||color,rough:.42}]);const S=geo.userData.path,m=new T.Mesh(form.tube(S,o.fat||r*2.1,{seg:10,caps:false}),glowInk(o.back,r/(o.fat||r*2.1),o.fat||r*2.1));m.userData.keep=true;m.castShadow=false;m.renderOrder=3;m.material.uniforms.col.value.set(SHINE[color]||color);G.easyTap(m,[S.map(q=>q.p)]);w.group.add(m);w.group.userData.path=S;w.group.userData.wire=m.material.uniforms;return w.group};
/** A wire lights up only while it carries current, in its own color. Line voltage is the stronger light. A wire that is live and carries nothing looks dead, the same as it does on the job. Only a meter can tell. */
const setGlow=(g,volts,amps,low)=>{const u=g.userData.wire,on=amps>.02;u.on.value=on?low?.7:1:0;u.go.value=on?low?.42+amps*.36:.62+amps*.03:0};

/* ---------- small hardware ---------- */
const invisible=new T.MeshBasicMaterial({colorWrite:false,depthWrite:false,transparent:true,opacity:0});
/** Crimped spade on a tab, or a screw with a ring terminal under it. */
const tab=(k,x,y,z,color,rot)=>{const s=k.at(x,y,z,rot);s.box('brass',.25,.42,.045,0,0,0,{r:.01,s:1});s.box(['plastic',{color}],.3,.4,.16,0,.34,0,{r:.05})};
const lug=(k,x,y,z,o={})=>{k.box('brass',.66,.54,.12,x,y,z-.1,{r:.02,s:1});k.add(form.screw(.2),'steel',x,y,z-.04,'z');k.box(['steel',{rough:.4}],.2,.035,.03,x,y,z+.09,{r:0,s:1})};
/** Two posts and a copper blade, the same picture as the switch on a drawing. The blade is hinged on the left. */
function blade(k,part,x,y,z,w,name){for(const s of [-1,1])k.cyl('brass',.1,.34,x+s*w/2,y,z,{axis:'z'});k.cyl('chrome',.075,.05,x+w/2,y+.09,z,{});const b=k.at(x-w/2,y+.13,z);b.group.userData.keep=true;b.group.name=name;b.box('copper',w+.12,.055,.2,w/2,0,0,{r:.02,s:1});b.cyl('chrome',.075,.05,w,-.045,0);return b.group}

/* ---------- the contactor, cut open ----------
   Its coil sits at the back. When 24 volts reach it, the iron face is pulled in and carries two copper bars onto the contacts. */
G.contactor=(k,part,o={})=>{
 const R={};k.box('steel',2.3,4.7,.12,0,0,.06,{r:.04});for(const y of [-2.1,2.1])k.add(form.screw(.16),'steel',0,y,.12,'z');
 k.box(BAKE,3.5,3.9,.4,0,0,.32,{r:.06});
 // Terminal decks, top and bottom. The right front is cut away, and the cut faces are painted red like a shop cutaway.
 for(const s of [-1,1]){k.box(BAKE,3.5,.98,1.85,0,s*1.46,1.44,{r:.07});k.box(BAKE,.14,.98,.5,0,s*1.46,2.6,{r:.03});for(const x of [-1.68,1.68])k.box(BAKE,.14,.98,.5,x,s*1.46,2.6,{r:.03});k.box(CUT,1.72,.03,1.85,.86,s*.965,1.44,{r:0,s:1})}
 k.box(BAKE,.16,1.94,2,-1.67,0,1.5,{r:.04});k.box(BAKE,1.72,1.94,.14,-.86,0,2.78,{r:.05});k.box(CUT,.03,1.94,.14,.01,0,2.78,{r:0,s:1});k.box(CUT,.16,1.94,.02,-1.67,0,2.51,{r:0,s:1});
 for(const s of [-1,1])for(const x of [-.92,.92]){lug(k,x,s*2,2.72);k.box('copper',.36,.95,.07,x,s*1.12,2.4,{r:.02,s:1});k.cyl('chrome',.16,.08,x,s*.74,2.47,{axis:'z'});for(const d of [-.13,.13])k.box('brass',.045,.3,.24,x+d*2.1,s*2.42,2.55,{r:.01,s:1})}
 // Iron, coil and springs
 k.box(LAM,2.3,1.05,.3,0,0,.68,{r:.03,s:1});for(const x of [-.98,.98])k.box(LAM,.32,1.05,.86,x,0,1.2,{r:.03,s:1});k.box(LAM,.5,.86,.86,0,0,1.2,{r:.03,s:1});
 const c=part('coilK');c.box(['plastic',{color:'#e9e3cf'}],1.62,1.66,.07,0,0,.87,{r:.05});c.box(['plastic',{color:'#e9e3cf'}],1.62,1.66,.07,0,0,1.55,{r:.05});const wind=new T.Mesh(form.box(1.5,1.52,.62,.24),Rig.skin('copper',WOUND).clone());R.wind=wind;wind.material.onBeforeCompile=Rig.skin('copper',WOUND).onBeforeCompile;wind.material.customProgramCacheKey=()=>'rig1';wind.material.emissive=new T.Color('#ff9a2a');wind.material.emissiveIntensity=0;wind.position.set(0,0,1.21);wind.userData.keep=true;wind.castShadow=wind.receiveShadow=true;c.group.add(wind);
 for(const s of [-1,1]){k.box('brass',.5,.25,.05,s*1.85,-.4,.55,{r:.01,s:1});k.box('brass',.36,.05,.24,s*1.7,-.4,.55,{r:.01,s:1});k.helix('steel',.15,.1,8,.028,s*1.32,.72,1.1,{axis:'z'})}
 const p=part('plunger');p.group.userData.keep=true;R.plunger=p.group;p.box(LAM,2.3,1.05,.3,0,0,2,{r:.03,s:1});for(const x of [-.98,0,.98])p.box(LAM,x?.32:.5,x?1.05:.86,.14,x,0,1.84,{r:.02,s:1});
 p.box(['plastic',{color:'#e9e3cf'}],2.5,.62,.3,0,0,2.32,{r:.05});p.box(['plastic',{color:'#d9402f'}],.62,.5,.34,.42,0,2.62,{r:.06});for(const x of [-.92,.92]){p.box('copper',.4,1.95,.09,x,0,2.74,{r:.03,s:1});for(const s of [-1,1])p.cyl('chrome',.16,.08,x,s*.74,2.66,{axis:'z'});p.box(['steel',{rough:.3}],.3,.3,.05,x,0,2.82,{r:.02,s:1})}
 R.travel=.15;return R};

/* ---------- a round dual run capacitor. C in front, HERM right, FAN left ---------- */
G.dualCap=(k,o={})=>{
 k.lathe('aluminum',[[0,4],[.98,4,.16],[1.05,3.84,.04],[1.05,3.74,.04],[1,3.68],[1,.02,.12],[0,.02]],0,0,0,{seg:44});k.add(new T.CylinderGeometry(1.008,1.008,2,44,1,true,-1.4,2.8),P.dualCap(),0,1.85,0);k.cyl(['plastic',{color:'#24282b'}],.86,.06,0,4.03,0,{seg:36});
 for(const [x,z,n,t] of [[0,.5,4,'C'],[.55,-.38,3,'HERM'],[-.55,-.38,2,'FAN']]){for(let i=0;i<n;i++)k.box('brass',.045,.38,.24,x+(i-(n-1)/2)*.13,4.24,z,{r:.01,s:1});k.print(words(200,80,'#24282b',[[t,100,42,58,'#fff']],{roughness:.6}),t==='C'?.3:.42,.15,x,4.065,z+(t==='C'?.24:.2),[-PI/2,0,0])}};

/* ---------- probes and the amp clamp ---------- */
/** A test probe. Its tip is at the origin and the handle runs along +z. */
const probe=color=>Rig.gear(k=>{k.cyl('chrome',.045,.75,0,0,.37,{axis:'z',bevel:.02});k.cyl(['plastic',{color}],.1,.5,0,0,.85,{axis:'z',bevel:.03});k.lathe(['rubber',{color,rough:.55}],[[0,3.9],[.17,3.9,.08],[.25,2.6,.3],[.25,.65,.1],[.36,.55,.05],[.36,.4,.05],[.17,.3,.05],[0,.3]],0,0,.85,{seg:18,axis:'z'});for(let i=0;i<4;i++)k.ring(['rubber',{color:'#101214'}],.252,.022,0,0,1.8+i*.28,{axis:'z',thin:6,seg:18})});
/** A clamp meter. The origin is the middle of the jaws. They close in the xy plane, so the wire passes through along z. The body hangs down -y with its screen facing +z. */
const clampOn=()=>{const lcd=screen(360,170),dark=['plastic',{color:'#1b1e20'}],refs={},P0=[.34,-1.72],arc=(rx,ry,a,b,n)=>Array.from({length:n+1},(_,i)=>{const f=(a+(b-a)*i/n)*PI/180;return[Math.cos(f)*rx,Math.sin(f)*ry]});
 const jaw=[...arc(1.28,1.36,89,-40,14),[1.02,-1.25,.25],[.82,-2.4,.1],[.02,-2.4,.02],[.02,-1.02,.06],...arc(.72,.8,-86,89,16)];
 const g=Rig.gear((k,part)=>{const c=part('ampClamp');c.box(['plastic',{color:'#e0a016'}],2.1,4.6,1.15,0,-4.5,0,{r:.34});c.box(dark,1.8,4.2,1.22,0,-4.6,0,{r:.28});c.box(['plastic',{color:'#c8342b'}],2.5,.24,1.32,0,-2.42,0,{r:.1});c.print(lcd.m,1.45,.69,0,-5.4,.63);c.cyl(['plastic',{color:'#33393d'}],.5,.24,0,-4.1,.66,{axis:'z'});c.box(['plastic',{color:'#f2f4f4'}],.07,.4,.05,0,-3.95,.79,{r:.02});c.print(words(240,70,'#1b1e21',[['A ~',120,38,52,'#fff']],{roughness:.6}),.6,.17,0,-3.42,.62);
  for(const s of [-1,1]){const j=c.at(s*P0[0],P0[1],0);j.group.userData.keep=true;refs[s<0?'l':'r']=j.group;const pts=jaw.map(([x,y,q])=>[s*(x-P0[0]),y-P0[1],q||0]);j.plate(dark,s<0?pts.reverse():pts,.6,0,0,0,{bevel:.09})}});
 g.userData.jaws=v=>{refs.l.rotation.z=v*.27;refs.r.rotation.z=-v*.27};g.userData.lcd=lcd;return g};
const screen=(w,h)=>{let a='',b='';const m=Rig.print(w,h,(g,W,H)=>{g.fillStyle='#b9c8b0';g.fillRect(0,0,W,H);g.fillStyle='#10160f';g.textAlign='right';g.textBaseline='alphabetic';g.font=`800 ${H*.62}px "DM Mono",Menlo,monospace`;g.fillText(a,W*.78,H*.72);g.textAlign='left';font(g,H*.24);g.fillText(b,W*.8,H*.72)},{roughness:.3,emissive:'#6f8a66',emissiveIntensity:.25});return{m,set(x,y=''){if(x===a&&y===b)return;a=x;b=y;m.userData.redraw?.()}}};

/* ---------- a meter with two probes, for any machine ----------
   b is the machine. It needs b.leads {red,black} and b.rig. spot(t) gives a terminal in the group's own feet, read() runs whenever something lands or lifts.
   Adds b.home, b.lead and b.grab, the way the header of this file describes them. floor is how high the bench top is, in feet, so the cords lie on it. */
G.probes=(b,group,spot,read,floor=-1)=>{
 const meter=G.meter();meter.traverse(m=>{if(m.isMesh)m.castShadow=true});meter.userData.part='meter';group.add(meter);meter.visible=false;
 const tips={red:probe('#cc2b24'),black:probe('#1a1d20')},cords={};for(const c in tips){tips[c].userData.part=c+'Probe';tips[c].visible=false;group.add(tips[c]);cords[c]=new T.Mesh(new T.BufferGeometry(),Rig.skin('rubber',{color:c==='red'?'#b3261f':'#141619',rough:.5}));cords[c].castShadow=true;cords[c].visible=false;cords[c].userData.loose=cords[c].userData.ghost=true;cords[c].raycast=()=>{};group.add(cords[c])}
 /** Which way a probe leans, so the two never cross and never hide the point. */
 const lean={red:V(.55,-.42,1).normalize(),black:V(-.55,-.42,1).normalize()},apart=(c,p)=>{const q=c==='red'?'black':'red';if(!tips[q].visible||!b.leads[q])return false;const x=spot(b.leads[q]).x;return c==='red'?p.x<x-.004:p.x>x+.004},aim=(c,p)=>{const d=lean[c].clone();if(p&&apart(c,p))d.x*=-1;if(p&&p.y+d.y*.41<floor+.02){d.y=.4;d.normalize()}return d};// over a bench the handle tips up when there is no room under it
 const put1=(c,p,dir)=>{const o=tips[c];o.position.copy(p);if(dir)o.quaternion.setFromUnitVectors(V(0,0,1),dir);cord(c)};
 function cord(c){const o=tips[c],m=cords[c];if(!o.visible){m.visible=false;return}m.visible=meter.visible;const a=V(0,0,.38).applyQuaternion(o.quaternion).add(o.position),d=V(0,0,1).applyQuaternion(o.quaternion),j=V(c==='red'?.075:0,-.208,.09).applyQuaternion(meter.quaternion).add(meter.position),out=V(0,-.05,.16).applyQuaternion(meter.quaternion);const far=a.distanceTo(j),mid=a.clone().lerp(j,.5);mid.z=Math.max(a.z,j.z)+.1;mid.y=Math.min(a.y,j.y)-.1-.12*Math.min(1,far);const rest=mid.y<floor,low=k=>{const p=a.clone().lerp(j,k);p.y=floor+.012;p.z=mid.z+.05*Math.sin(k*PI);return p};const geo=form.tube([a,a.clone().addScaledVector(d,.1),...(rest?[low(.3),low(.55),low(.8)]:[mid]),j.clone().add(out),j],.0095,{soft:true,steps:rest?46:34,seg:6});m.geometry.dispose();m.geometry=geo}
 /** When one probe lands, the other leans out of its way. */
 const other=c=>{const q=c==='red'?'black':'red';if(tips[q].visible&&b.leads[q])put1(q,tips[q].position,aim(q,tips[q].position))};
 /** Hang the meter somewhere, in inches. Yaw and pitch turn its face to you. */
 b.home=(p,yaw=0,pitch=0)=>{meter.visible=!!p;if(p){meter.position.set(...p).multiplyScalar(1/12);meter.rotation.set(-pitch*PI/180,yaw*PI/180,0,'YXZ')}for(const c in tips)cord(c);b.rig?.shade();return b};
 /** Put a probe on a terminal. It goes there; the meter reads once it lands. No terminal puts it away. */
 b.lead=(c,t,ms=520)=>{const o=tips[c],first=!o.visible,id=o.userData.run=(o.userData.run||0)+1;if(!t){b.leads[c]=null;o.visible=cords[c].visible=false;read();return Promise.resolve()}const to=spot(t),dir=aim(c,to),from=first?to.clone().addScaledVector(dir,.45):o.position.clone();b.leads[c]=null;o.visible=true;o.quaternion.setFromUnitVectors(V(0,0,1),dir);read();
  const end=()=>{if(o.userData.run!==id)return;b.leads[c]=t;put1(c,to,aim(c,to));other(c);read()};if(!b.rig||ms<=0||b.rig.calm){end();return Promise.resolve()}
  return b.rig.go(ms,k=>{if(o.userData.run===id)put1(c,from.clone().lerp(to,k).addScaledVector(dir,Math.sin(k*PI)*.14))}).then(end)};
 /** For a drag step: the probe itself, ready for rig/hands.js. touch says which terminal it is on, pull keeps its cord tied. */
 b.grab=(c,rest)=>{const o=tips[c];o.userData.run=(o.userData.run||0)+1;o.visible=true;if(rest)o.position.set(...rest).multiplyScalar(1/12);const turn=p=>o.quaternion.setFromUnitVectors(V(0,0,1),aim(c,p));turn(o.position);b.leads[c]=null;cord(c);read();o.userData.touch=t=>{b.leads[c]=t;turn(t?spot(t):o.position);other(c);read()};o.userData.pull=()=>cord(c);return o};
 return{meter,tips,cord}};

/* ---------- the whole thing ---------- */
G.controls=(o={})=>{
 const refs={wires:{},blades:{}},lcd={room:78,set:74,call:false,on:true};
 const face=Rig.print(640,300,(g,w,h)=>{g.fillStyle=lcd.on?'#c3d6c4':'#8b968c';g.fillRect(0,0,w,h);if(!lcd.on)return;g.fillStyle='#10201a';g.textBaseline='alphabetic';g.textAlign='left';font(g,190,700);g.fillText(lcd.room+'°',34,212);font(g,40,700);g.fillText('SET',400,82);font(g,92,700);g.fillText(lcd.set+'°',396,172);font(g,40,800);g.fillText(lcd.call?'❄ COOLING':'COOL',396,250)},{roughness:.35,emissive:'#7fa98d',emissiveIntensity:.35});
 const g=Rig.gear((k,part)=>{
  /* cabinet */
  const cab=part('cabinet');cab.box('concrete',42,2,24,0,1,-3.6,{r:.25});for(const [x,z] of [[0,5.2],[0,-12.2]])cab.box(PAINT,34.4,1.1,.7,x,2.5,z,{r:.08});for(const x of [-17,17])cab.box(PAINT,.3,30,17.4,x,17,-3.5,{r:.06});cab.box(PAINT,34.4,30,.3,0,17,-12.2,{r:.06});cab.box(PLATE,34,.2,17.4,0,3.1,-3.5,{r:.04});
  for(const x of [-16.6,16.6])cab.box(PAINT,1,30,.3,x,17,5.2,{r:.05});cab.box(PAINT,34.2,.9,.3,0,31.4,5.2,{r:.05});cab.box(PAINT,34.2,.8,.3,0,3.5,5.2,{r:.05});
  cab.add(form.plate(form.rect(34.8,18.2,.8),.2,{holes:[[10.5,1.1,6.9]],bevel:.05,curve:24}),PAINT,0,32.1,-3.5,[PI/2,0,0]);cab.lathe(PAINT,[[6.9,.1],[6.65,0,.3],[6.5,-1.9],[6.6,-1.9],[6.75,-.1]],10.5,32.1,-4.6,{seg:48});
  for(const r of [1.6,2.7,3.8,4.9,6,6.9])cab.ring(['powder',{color:'#22272b'}],r,.055,10.5,32.35+.5*(1-r*r/52),-4.6,{thin:5,seg:44});for(let i=0;i<10;i++){const f=i/10*PI*2;cab.tube(['powder',{color:'#22272b'}],[[1.3,.62],[4.4,.44],[7,.1]].map(([r,y])=>[10.5+Math.cos(f)*r,32.3+y-.1,-4.6+Math.sin(f)*r]),.06,{seg:5,soft:true,steps:5})}
  // Left end: a solid panel with the disconnect on it, and the drain pan bay under it.
  cab.box(PAINT,7.2,15.4,.25,-13.2,23.4,3.1,{r:.08});cab.box(BACKP,.12,12.6,8.4,-9.45,9.6,1,{r:.03,s:1});cab.box(BACKP,7.4,.12,8.4,-13.1,15.6,-1,{r:.03,s:1});cab.box(BACKP,7.4,12.5,.12,-13.1,9.4,-3.4,{r:.03,s:1});for(const [x,y,z] of [[-9.45,13.25,3.4],[-9.45,12.95,2.55]])cab.ring('rubber',.17,.07,x,y,z,{axis:'x',thin:8,seg:16});
  cab.box(['rubber',{color:'#17191b'}],.52,1.65,1.1,-17,19.65,1.95,{r:.2});
  /* control plate */
  const pl=part('electrical');pl.group.userData.eye=[-1,20,1];pl.box(BACKP,16.2,26.2,.12,-1.15,17.6,-.06,{r:.04});pl.box(BACKP,16.2,.12,1.6,-1.15,30.6,.8,{r:.03,s:1});for(const [x,y] of [[-8.8,30],[6.4,30],[-8.8,5.2],[6.4,5.2]])pl.add(form.screw(.17),'steel',x,y,0,'z');
  pl.print(P.schematic(),4.7,3.43,-6.05,9.35,.02);pl.print(P.warnBox(),3.5,1.5,4.7,24.3,.02);
  const gl=part('groundLug');gl.box('brass',.62,.5,.42,5.9,6.9,.22,{r:.05});gl.add(form.screw(.2),['steel',{color:'#3f9c55'}],5.9,7.15,.24);gl.cyl(['plastic',{color:INK.green}],.12,.5,5.9,6.4,.24);for(const [x,y] of [[-14.5,18.95],[-11.9,18.5],[-10.65,18.05]])gl.ring('rubber',.17,.07,x,y,3.27,{axis:'z',thin:8,seg:16});gl.tube(['rubber',{color:INK.green}],[[5.9,6.3,.24],[5.9,5.75,.2],[-8.85,5.75,.2],[-8.85,18.05,.2],[-8.85,18.05,1],[-10.65,18.05,1],[-10.65,18.05,4.35],[-10.65,21.7,4.35]],.09,{bend:.35,seg:9});for(const [x,y,up] of [[1,5.75],[-5,5.75],[-8.85,9,1],[-8.85,15,1]]){gl.box('steel',up?.42:.16,up?.16:.42,.05,x+(up?.08:0),y+(up?0:.08),.3,{r:.02,s:1});gl.cyl('steel',.07,.06,x+(up?.21:0),y+(up?0:.21),.04,{axis:'z'})};

  /* disconnect with its pull-out */
  const d=part('disconnect');const dx=-13.2,dy=23.6,dz=3.24,box=['paint',{color:'#8d959a'}];d.box(box,6,9.2,.1,dx,dy,dz+.05,{r:.03,s:1});for(const s of [-1,1]){d.box(box,.1,9.2,2.7,dx+s*2.95,dy,dz+1.4,{r:.03,s:1});d.box(box,6,.1,2.7,dx,dy+s*4.55,dz+1.4,{r:.03,s:1})}
  d.box(BAKE,5.1,7.4,.7,dx,dy,dz+.55,{r:.08});d.box(BAKE,.16,7.2,.9,dx,dy,dz+1.2,{r:.03});d.print(words(200,60,'#1b1e21',[['LOAD',100,32,40,'#dfe6e9']],{roughness:.6}),1.23,.37,dx,dy-3.8,dz+.92);
  for(const n of ['DL1','DL2','DT1','DT2']){const [x,y,z]=AT[n],s=n[1]==='L'?1:-1;d.box('aluminum',.72,.95,.62,x,y,z-.42,{r:.07});d.add(form.screw(.22),'steel',x,y,z-.12,'z');for(const e of [-.12,.12])d.box('copper',.42,.8,.07,x,y-s*1.1,z-.4+e,{r:.02,s:1})}
  // The lid hangs on a pin at the top edge. Open it stands up behind the hinge, shut it covers everything and its tab lines up with the one on the box, so one lock holds both.
  const ld=d.at(dx,dy+4.72,dz+2.86);ld.group.userData.keep=true;refs.lid=ld.group;ld.box(box,6.3,9.5,.1,0,-4.75,0,{r:.04});for(const x of [-3.1,3.1])ld.box(box,.09,9.5,.5,x,-4.75,-.24,{r:.02,s:1});ld.box(box,6.3,.09,.5,0,-9.46,-.24,{r:.02,s:1});ld.cyl('steel',.09,6.3,0,0,0,{axis:'x'});
  ld.print(words(1000,620,'#f7f4ec',[['⚠  DANGER',500,90,96,'#b3261e'],['LINE SIDE STAYS LIVE',500,240,74,'#16191c'],['WITH THIS PULLED',500,340,74,'#16191c'],['60 A   240 V AC',500,520,58,'#16191c',650]],{roughness:.6}),4.6,2.85,0,-4.4,-.056,[0,PI,PI]);ld.print(words(700,300,'#8d959a',[['AC DISCONNECT',350,100,76,'#20262a'],['240 V',350,210,70,'#20262a']],{roughness:.6}),3.6,1.54,0,-3.4,.056);
  for(const [q,y,z,x] of [[ld,-9.75,.1,.07],[d.at(dx,dy+4.72,dz+2.86),-9.75,.1,-.07]]){q.add(new T.TorusGeometry(.3,.09,8,22),'steel',x,y,z+.2,[0,PI/2,0]);q.box('steel',.1,.34,.62,x,y+.28,z-.16,{r:.02,s:1})}
  const rail=d.at(dx+2.55,dy-1.2,dz+.95);rail.box('brass',.3,1.5,.3,0,0,0,{r:.04});for(const y of [-.45,.05,.5])rail.add(form.screw(.13),['steel',{color:'#3f9c55'}],0,y,.16,'z');
  for(const [x,c] of [[-14.5,INK.black],[-11.9,INK.red]])d.tube(['rubber',{color:c}],[[x,26.8,4.7],[x,27.55,4.7],[dx+(x-dx)*.3,27.55,4.4],[dx+(x-dx)*.3,27.55,3.1]],.11,{bend:.4,seg:9});d.ring('rubber',.62,.12,dx,27.55,dz+.12,{axis:'z',thin:8,seg:24});
  d.cyl(['steel',{rough:.55,fin:{axis:'x',pitch:62,open:.4,dark:.5}}],.62,2.3,-17.8,27.55,1.2,{axis:'x'});d.cyl('steel',.8,.3,-17.22,27.55,1.2,{axis:'x',seg:6});d.cyl('steel',.9,.16,-18.55,27.55,1.2,{axis:'x'});// from the house
  const po=part('pullout',dx,dy,dz+1.75);po.group.userData.keep=true;refs.pull=po.group;po.box(BAKE,4.2,2.7,.75,0,0,0,{r:.14});po.box(BAKE,1,2.3,.5,0,0,.9,{r:.16});for(const y of [-.85,.85])po.box(BAKE,1,.42,.95,0,y,.6,{r:.12});for(const x of [-1.3,1.3])for(const s of [-1,1])po.box('copper',.4,1.5,.13,x,s*1.5,-.35,{r:.03,s:1});po.print(words(200,90,'#1b1e21',[['ON',100,48,64,'#dfe6e9']],{roughness:.6}),.8,.36,-1.35,.95,.385);po.print(words(200,90,'#1b1e21',[['OFF',100,48,64,'#dfe6e9']],{roughness:.6}),.8,.36,1.35,-.95,.385,[0,0,PI]);
  const lk=part('lockTag',dx,dy-5.03,dz+3.16);refs.lock=lk.group;lk.box('gloss',1.4,1.2,.6,0,-1.62,0,{r:.12});lk.tube('chrome',[[-.42,-1.1,0],[-.42,.06,0],[.42,.06,0],[.42,-1.1,0]],.12,{bend:.4});lk.cyl('brass',.17,.04,0,-1.72,.31,{axis:'z'});
  lk.tube(['plastic',{color:'#e9e9e2'}],[[.42,-.62,.1],[.75,-.8,.24],[1.35,-1.22,.24]],.035,{soft:true,seg:6});const tg=lk.at(1.75,-2.6,.2,[0,0,-.06]);tg.box(['plastic',{color:'#fbfbf6'}],1.76,3.05,.04,0,0,0,{r:.1,s:2});tg.print(P.lockTag(),1.7,2.95,0,0,.024);tg.ring('brass',.13,.04,-.2,1.36,.03,{axis:'z',thin:6,seg:16});

  /* transformer */
  const x=part('transformer');const tx=-6.2,ty=26.2;x.box('steel',3.2,.1,1.1,tx,24.95,.7,{r:.03,s:1});x.box(LAM,2.7,2.2,1,tx,ty,1.25,{r:.04,s:1});x.box(['paper',{color:'#d9c48e'}],1.55,1.32,2.1,tx,ty,1.3,{r:.16});const hot=x.box(['copper',{...WOUND,fin:{axis:'y',pitch:260,open:.4,dark:.55}}],1.5,.5,2.13,tx,ty-.36,1.3,{r:.14});hot.userData.keep=true;{const q=hot.material,c=refs.hot=q.clone();c.onBeforeCompile=q.onBeforeCompile;c.customProgramCacheKey=q.customProgramCacheKey;c.emissive=new T.Color('#ff3408');c.emissiveIntensity=0;hot.material=c}for(const sx of [-1,1])x.add(form.screw(.14),'steel',tx+sx*1.35,24.95,1,'y');x.print(P.xfmr(),1.45,.83,tx,ty+.2,2.365);
  for(const [n,c] of [['XP1','black'],['XP2','orange']]){const [a,b,z]=AT[n];x.wire(['rubber',{color:INK[c]}],[[a+.02,b,z],[-5.2,b,z],[-5.5,ty,1.9]],.075,{steps:10});x.lathe(['plastic',{color:'#d8a21c'}],[[0,.35],[.12,.33,.05],[.19,-.3,.05],[0,-.32]],a+.1,b,z,{seg:12,axis:'x'})}for(const [n,c] of [['XR','red'],['XC','blue']]){const [a,b,z]=AT[n];x.wire(['rubber',{color:INK[c]}],[[a,b+.02,z],[a,25.1,1.7],[tx+(a-tx)*.4,25.6,2]],.075,{steps:10});x.lathe(['plastic',{color:'#d8a21c'}],[[0,.3],[.19,.28,.05],[.12,-.33,.05],[0,-.35]],a,b,z,{seg:12})}
  /* Six zone dampers to hang on the transformer, small ones: a round duct, a blade and a 24 volt motor. Only there when a lesson says how many are on: b.set({dampers:0}) to 6 */
  const dm=part('dampers');refs.dampers=dm.group;refs.vanes=[];refs.lamps=[];dm.group.visible=false;const lamp=Rig.skin('plastic',{color:'#49e08a',emissive:'#2fd67a',emissiveIntensity:1.6}),feed=(c,pts)=>G.wire(dm,'dampers',c,pts,.062,{bend:.25});
  refs.feed=[feed('red',[[-7.4,21.3,1.1],[-7.75,21.6,1.25],[-8.55,22.2,.9],[-8.55,27.5,.42],[3.6,27.5,.42]]),feed('blue',[[-4.6,21.35,1.08],[-4.8,22.35,1.1],[-3.1,22.95,.42],[-3.1,27.2,.42],[4.2,27.2,.42]])];dm.tube(['rubber',{color:INK.blue}],[[-7.4,27.2,.42],[-3.1,27.2,.42]],.062,{seg:8});
  for(let i=0;i<6;i++){const X=-7.6+i*2.3,Y=29.42;dm.sleeve(['galv',{rough:.5}],.98,1.05,.07,X,Y,.78,{axis:'z',seg:40});dm.box(['plastic',{color:'#353c42'}],1.36,.66,.86,X,28.12,.74,{r:.1});dm.print(words(260,90,'#353c42',[['24 V   8 VA',130,48,44,'#f0f3f2']],{roughness:.6}),1.02,.35,X-.1,28.12,1.175);for(const [d,c,b] of [[-.3,'red',27.5],[.3,'blue',27.2]])dm.tube(['rubber',{color:INK[c]}],[[X+d,b,.42],[X+d,27.84,.5]],.06,{seg:8});
   const v=dm.at(X,Y,.78);v.group.userData.keep=true;refs.vanes.push(v.group);v.cyl(['paint',{color:'#dfe5e6',rough:.6}],.88,.06,0,0,0,{axis:'z',seg:36,bevel:.02});v.cyl('steel',.07,2,0,0,0,{});const l=dm.ball(lamp,.085,X+.53,28.12,1.17);l.userData.keep=true;l.visible=false;refs.lamps.push(l)}
  /* low-voltage strip */
  const st=part('lvStrip');st.box(BAKE,3.9,1.15,.62,-6,21.2,.32,{r:.05});for(let i=0;i<6;i++)st.box(BAKE,.07,1.1,.36,-7.75+i*.7,21.2,.78,{r:.02,s:1});for(const n of 'RGYWC')lug(st.at(...AT[n].slice(0,2),0),0,0,.82);st.print(words(900,120,'#f7f7f1',[...'RGYWC'].map((t,i)=>[t,95+i*177.5,64,96,{R:'#c22',G:'#1b7a35',Y:'#a67c00',W:'#333',C:'#1d4fae'}[t]]),{roughness:.6}),3.6,.44,-6,22.02,.36);
  /* contactor, capacitor */
  const kq=part('contactor',0,22,0);const K=G.contactor(kq,(n)=>{const q=kq.part(n);return q});Object.assign(refs,{plunger:K.plunger,wind:K.wind,travel:K.travel});
  const cp=part('capacitor',4.9,15.9,1.55);G.dualCap(cp);cp.ring('steel',1.06,.05,0,.6,0,{thin:6,seg:36});cp.box('steel',.5,.5,.06,-1.15,.6,-1.4,{r:.02,s:1});cp.box('steel',2.4,.1,1.9,0,-.05,-.3,{r:.03,s:1});
  /* pressure switches on their ports */
  for(const [n,px,c,t] of [['hps',-2.4,'#c8362b','HIGH'],['lps',2,'#2f6fd0','LOW']]){const q=part(n);q.tube('copper',[[px,4.2,1.5],[px,8,1.5]],.16);q.cyl('brass',.42,.5,px,8.2,1.5,{seg:6,bevel:.05});q.cyl('steel',.72,.9,px,8.9,1.5,{seg:28});q.lathe(['plastic',{color:c}],[[0,.32],[.92,.32,.08],[.98,-.2,.08],[.72,-.3],[0,-.3]],px,9.6,1.5,{seg:28});q.print(words(180,70,c,[[t,90,38,50,'#fff']],{roughness:.5}),.9,.35,px,9.62,2.49);
   q.box(BAKE,2.2,.2,1.1,px,10.02,1.5,{r:.05});for(const s of [-1,1]){q.box('brass',.2,1.9,.05,px+s*.85,11.05,1.5,{r:.02,s:1})}refs.blades[n]=blade(q,part,px,10.75,1.5,1.7,n);const sh=q.box(CLEAR,2.3,1.35,1.2,px,10.78,1.5,{r:.12});sh.userData.keep=true;sh.renderOrder=5}
  /* the copper: discharge from the top of the shell, suction into its side. Each switch reads the pressure through a thin tube that is brazed into its line. */
  const dl=part('dischargeLine'),sl=part('suctionLine');dl.tube('copper',[[11.2,17.5,-2.4],[11.2,19.1,-2.4],[8.05,19.1,-1.2],[8.05,3.62,-1.2],[8.05,3.62,-3],[-6.5,3.62,-3],[-6.5,8,-3]],.25,{bend:.8,seg:14});dl.cyl('copper',.34,.5,11.2,17.75,-2.4);dl.tube('copper',[[-2.4,4.3,1.5],[-2.4,3.95,1.5],[-2.4,3.95,-3]],.14,{bend:.3,seg:9});dl.cyl('copper',.33,.8,-2.4,3.62,-3,{axis:'x'});
  sl.tube('copper',[[9.4,8.2,-3.4],[7.75,8.2,-3.4],[7.75,4.05,-4.8],[-7.5,4.05,-4.8],[-7.5,8,-4.8]],.38,{bend:.9,seg:16});sl.cyl('copper',.47,.5,9.1,8.2,-3.4,{axis:'x'});sl.tube('copper',[[2,4.3,1.5],[2,4.22,1.5],[2,4.22,-4.8]],.14,{bend:.05,seg:9});sl.cyl('copper',.46,.8,2,4.05,-4.8,{axis:'x'});
  /* drain pan and float switch */
  const pan=part('drainPan');const px=-13.2,wet=['plastic',{color:'#30363a'}];pan.box(wet,6.9,.16,7.2,px,5,.9,{r:.05});for(const s of [-1,1])pan.box(wet,.14,2.7,7.2,px+s*3.4,6.3,.9,{r:.04});pan.box(wet,6.9,2.7,.14,px,6.3,-2.7,{r:.04});const fr=pan.box(['glass',{clear:.2}],6.9,2.7,.1,px,6.3,4.5,{r:.03});fr.userData.keep=true;fr.renderOrder=6;pan.cyl(['plastic',{color:'#eceff0'}],.5,1.6,-16.9,5.75,1.2,{axis:'x'});pan.cyl(['plastic',{color:'#eceff0'}],.66,.7,-17.7,5.75,1.2,{axis:'x'});pan.tube(['plastic',{color:'#eceff0'}],[[-17.6,5.75,1.2],[-18.6,5.75,1.2],[-18.6,2.6,1.2]],.5,{bend:.6,seg:18});
  const ev=part('evaporator');ev.box(['fins',{axis:'x',pitch:150}],6.4,5.4,2.2,px,11.6,-1.2,{r:.03,s:1,rot:[-.28,0,0]});for(let i=0;i<4;i++)ev.tube('copper',[[-16.3,9.6+i*1.25,-.35-i*.33],[-16.75,9.6+i*1.25,-.35-i*.33],[-16.75,10.2+i*1.25,-.55-i*.33],[-16.3,10.2+i*1.25,-.55-i*.33]],.19,{bend:.28,seg:9});
  const w=new T.Mesh(new T.BoxGeometry(6.6,1,7),new T.MeshPhysicalMaterial({color:'#4aa3c7',transparent:true,opacity:.5,roughness:.06,metalness:0,clearcoat:1,clearcoatRoughness:.05,depthWrite:false}));w.userData.keep=true;w.renderOrder=4;w.position.set(px,5.1,.9);pan.group.add(w);refs.water=w;
  const f=part('floatSwitch');f.box(BAKE,2.1,.2,1.1,-11.3,8.95,3.4,{r:.05});f.box('galv',.1,2.6,.9,-9.62,8.6,3.4,{r:.03,s:1});f.box('galv',.8,.1,.9,-9.95,8.85,3.4,{r:.03,s:1});for(const s of [-1,1])f.box('brass',.2,1.9,.05,-11.3+s*.75,9.95,3.4,{r:.02,s:1});refs.blades.float=blade(f,part,-11.3,9.7,3.4,1.5,'float');const fs=f.box(CLEAR,2.2,1.35,1.2,-11.3,9.72,3.4,{r:.12});fs.userData.keep=true;fs.renderOrder=5;
  const fl=f.at(-11.3,0,3.4);fl.group.userData.keep=true;refs.float=fl.group;fl.cyl('stainless',.075,3.3,.35,8,0);fl.lathe(['plastic',{color:'#f08a1d'}],[[0,.45],[.62,.42,.14],[.66,-.36,.14],[0,-.42]],.35,6.35,0,{seg:28});fl.cyl('stainless',.14,.08,.35,9.62,0);
  /* thermostat on a piece of wall, with the service outlet below it */
  const wa=part('wall');wa.box('drywall',8.6,34,.5,-22.9,17,2.7,{r:.03,s:1});wa.box(['paint',{color:'#f2f1ea'}],8.6,3.4,.45,-22.9,1.9,3.15,{r:.1});wa.box(['wood',{color:'#c9ab7a'}],8.6,34,.45,-22.9,17,-1.2,{r:.02,s:1});for(let i=0;i<8;i++)wa.box(['paint',{color:'#8fa0a6'}],8.6,4.35,.3,-22.9,2.2+i*4.24,-1.6,{r:.05,rot:[-.05,0,0]});for(const s of [-1,1])wa.box(['wood',{color:'#d6b27c'}],1.5,34,3.4,-22.9+s*3.3,17,.75,{r:.05,s:1});wa.box(['wood',{color:'#d6b27c'}],8.6,1.5,3.4,-22.9,.75,.75,{r:.05,s:1});wa.box(['wood',{color:'#d6b27c'}],8.6,1.5,3.4,-22.9,33.25,.75,{r:.05,s:1});for(const y of [20.9,22.6])wa.box(['plastic',{color:'#e6e2d6'}],4.6,.16,.12,-22.9,y,3.36,{r:.04,s:1});
  const th=part('thermostat'),white=['plastic',{color:'#eef0ee',rough:.5}];th.box(white,5.6,5.4,.5,-22.9,26.6,3.2,{r:.16});th.box(white,5.6,2.9,1,-22.9,27.85,3.6,{r:.2});th.add(new T.PlaneGeometry(3.5,1.64),face,-23.5,27.95,4.115).castShadow=false;for(const y of [28.35,27.55])th.box(['plastic',{color:'#cfd4d2'}],.7,.5,.1,-20.95,y,4.12,{r:.08});
  for(const [n,t] of [['tR','R'],['tW','W'],['tY','Y'],['tG','G'],['tC','C']]){const [a,b,z]=AT[n];th.box(BAKE,.62,.7,.3,a,b,z-.34,{r:.04});lug(th.at(a,b,0,[0,0,0]),0,0,z-.08)}th.print(words(900,120,'#eef0ee',['R','W','Y','G','C'].map((t,i)=>[t,130+i*160,64,92,'#23282b']),{roughness:.6}),4.5,.6,-22.9,25.42,3.46);refs.blades.stat=blade(th,part,-23.7,26.02,3.75,1.6,'stat');
  const ou=part('outlet');ou.box(['plastic',{color:'#eceeec'}],2.8,4.5,.22,-22.9,11.8,3.05,{r:.12});for(const y of [12.75,10.85]){ou.box(['plastic',{color:'#f7f8f6'}],1.35,1.35,.12,-22.9,y,3.2,{r:.3});ou.box(BAKE,.08,.34,.02,-22.62,y+.1,3.265,{r:0,s:1});ou.box(BAKE,.08,.42,.02,-23.18,y+.1,3.265,{r:0,s:1});ou.cyl(BAKE,.11,.02,-22.9,y-.3,3.265,{axis:'z',bevel:0})}ou.add(form.screw(.1),'steel',-22.9,11.8,3.16,'z');AT.VH=[-22.62,12.85,3.3];AT.VN=[-23.18,12.85,3.3];

  /* compressor, terminal cover off */
  const co=part('compressor',12.3,3.3,-2.6);co.group.userData.eye=[0,8,2];for(let i=0;i<4;i++){const q=i*PI/2+PI/4;co.cyl('rubber',.55,.6,Math.cos(q)*3.9,.2,Math.sin(q)*3.9)}co.lathe('enamel',[[0,14.6],[1.4,14.5,1.1],[3.05,13.4,1],[3.15,12.1],[3.25,12.06,.03],[3.25,11.7,.03],[3.13,11.64],[3.13,2.3],[3.25,2.26,.03],[3.25,1.9,.03],[3.13,1.8],[2.9,.9,.8],[2,.6,.4],[0,.6]],0,0,0,{seg:52,steps:6});co.add(new T.CylinderGeometry(3.15,3.15,2.6,44,1,true,.35,1.3),P.scroll?P.scroll():words(400,250,'#f3f4f1',[['SCROLL COMPRESSOR',200,60,34]]),0,6.2,0);
  co.box(['enamel',{coat:[.2,.4]}],3.5,3.5,1.3,0,9.4,3.1,{r:.2});co.box(['plastic',{color:'#0c0e10'}],2.9,2.9,.1,0,9.4,3.74,{r:.1});for(const [n,t] of [['MC','C'],['MS','S'],['MR','R']]){const [a,b,z]=AT[n];const q=co.at(a-12.3,b-3.3,z+2.6);q.cyl(['plastic',{color:'#7a2f28'}],.3,.14,0,0,-.33,{axis:'z'});q.cyl('steel',.1,.62,0,0,-.1,{axis:'z'});q.box('brass',.26,.4,.05,0,0,.16,{r:.01,s:1});q.print(words(100,100,'#0c0e10',[[t,50,54,84,'#fff']],{roughness:.7}),.34,.34,n==='MC'?-.5:n==='MS'?-.02:.02,n==='MC'?.02:-.52,-.26)}
  /* fan and its motor, shaft up */
  const mo=part('fanMotor',10.5,25.1,-4.6);mo.lathe('enamel',[[0,4.5],[.9,4.45,.3],[2.4,4.15,.4],[2.55,3.7,.1],[2.55,.7,.1],[2.4,.2,.4],[1,0,.3],[0,0]],0,0,0,{seg:44});for(let i=0;i<8;i++){const q=i/8*PI*2;mo.box('enamel',.1,2.6,.14,Math.cos(q)*2.57,2.2,Math.sin(q)*2.57,{r:.03,s:1,rot:[0,-q,0]})}mo.cyl('steel',.22,2.6,0,5.4,0);mo.cyl('rubber',.36,.3,0,1.2,2.55,{axis:'z'});for(const q of [.8,2.4,3.9,5.5])mo.tube(['powder',{color:'#22272b'}],[[Math.sin(q)*2.4,.5,Math.cos(q)*2.4],[Math.sin(q)*4.4,.3,Math.cos(q)*4.4],[Math.sin(q)*6.3,5.3,Math.cos(q)*6.3]],.1,{bend:1,seg:6});
  const fn=part('fan',10.5,30.35,-4.6);refs.fan=fn.group;fn.group.userData.keep=true;fn.add(form.propeller(6.2,1.3,3,{root:36,tip:22,chord:1,sweep:.4,camber:.08,thick:.07}),['aluminum',{side:T.DoubleSide}]);fn.lathe('aluminum',[[0,.35],[1,.32,.12],[1.5,.05,.08],[1.5,-.05,.08],[.5,-.2,.08],[.5,-.7,.05],[0,-.7]],0,0,0,{seg:30});

  /* what shows when the shells turn to glass: iron, two windings each, the rotor, and the scrolls */
  refs.insides=[];const inner=(p,x,y,z,R,H,scroll)=>{const q=part(p,x,y,z);refs.insides.push(q.group);q.group.visible=false;q.sleeve(LAM,R,H,R*.42,0,0,0,{seg:40});for(const e of [-1,1]){q.sleeve(['copper',{color:'#c9692e',rough:.35}],R*.94,H*.2,R*.3,0,e*H*.6,0,{seg:36});q.sleeve(['copper',{color:'#e6b069',rough:.35}],R*.64,H*.25,R*.12,0,e*H*.62,0,{seg:32})}q.cyl('aluminum',R*.54,H*1.06,0,0,0,{seg:36,bevel:.05});q.cyl('steel',R*.13,H*(scroll?1.8:1.7),0,H*(scroll?.33:.1),0,{});if(scroll){const y=H*1.16;q.cyl('castIron',R*.98,.5,0,y,0,{seg:40,bevel:.08});for(const e of [0,1]){const pts=[];for(let i=0;i<=60;i++){const a=i/60*PI*4.2+e*PI,r=.32+i/60*1.75;pts.push([Math.cos(a)*r,y+.42,Math.sin(a)*r])}q.tube([e?'steel':'castIron',{rough:.4}],pts,.15,{soft:true,steps:90,seg:6})}}};
  inner('compMotor',12.3,8.3,-2.6,2.78,3.4,true);inner('fanInside',10.5,27.3,-4.6,2.2,1.9,false);

  /* wires */
  for(const id in C.WIRES){const [a,b,color]=C.WIRES[id],line=C.TERMINALS[a][0]<9;refs.wires[id]=G.wire(k,id,color,RUN[id],line&&!['w3','w4'].includes(id)?.105:.075,{back:BACK.has(id),bend:.38})}
  // Ends: spades on tabs
  for(const [t,color,rot] of [['A1','yellow',[0,0,-PI/2]],['A2','blue',[0,0,PI/2]],['H1','yellow'],['H2','yellow'],['P1','yellow'],['P2','yellow'],['F1','yellow'],['F2','yellow'],['KC','purple'],['KH','blue'],['KF','brown'],['MC','black'],['MS','blue',[0,0,PI/2]],['MR','red',[0,0,-PI/2]]]){const [x1,y1,z1]=AT[t];tab(k,x1,y1,z1,INK[color],rot)}
  /* number tags: one mesh */
  const off={DL1:[-.75,0],DL2:[.75,0],DT1:[-.75,0],DT2:[.75,0],L1:[-.52,.46],L2:[.52,.46],T1:[-.52,-.46],T2:[.52,-.46],KC:[-.02,-.62,.3],KH:[.55,.34],KF:[-.55,.34],R:[0,-.62,.22],G:[0,-.62,.22],Y:[.02,-.62,.22],W:[0,-.62,.22],C:[0,-.62,.22],tR:[0,-.6],tW:[0,-.6],tY:[0,-.6],tG:[0,-.6],tC:[0,-.6],F1:[-.5,.3],F2:[.5,.3],H1:[-.5,.34],H2:[.5,.34],P1:[-.5,.34],P2:[.5,.34],A1:[.35,.45,.2],A2:[-1.15,.4,.7],MC:[.58,-.12],MS:[-.62,.34],MR:[.62,.34],XP1:[.3,-.3,.15],XP2:[.3,.3,.15],XR:[-.42,-.1,.1],XC:[.42,-.1,.1]};
  const list=[];for(const t in off){const [a,b,z]=AT[t],[u,v,q=.12]=off[t];list.push([tagGeo(C.TERMINALS[t]?.[0]??17,.42),new T.Matrix4().makeTranslation(a+u,b+v,z+q)])}const tags=new T.Mesh(form.merge(list),P.numbers());tags.userData.keep=true;tags.userData.ghost=true;tags.renderOrder=2;k.group.add(tags);refs.tags=tags;
  /* a round target on every terminal, only there while you are probing */
  refs.points={};for(const t in AT){const q=new T.Group();q.name=q.userData.part='t_'+t;q.position.set(...AT[t]);q.visible=false;const m=new T.Mesh(new T.SphereGeometry(['R','G','Y','W','C','KC','KH','KF','BK','WH','BN','VH','VN'].includes(t)?.33:.42,16,10),invisible);m.userData.keep=true;m.castShadow=false;q.add(m);k.group.add(q);refs.points[t]=q}
  return refs});

 /* ---------- bringing it to life ---------- */
 const inch=g.children[0],group=new T.Group(),state={...C.BASE},ears=[],goal={plunger:0,stat:1,float:0,hps:0,lps:0,rise:0,pull:0,fan:0,shake:0,glow:0,hot:0,lid:0,d0:0,d1:0,d2:0,d3:0,d4:0,d5:0},cur={...goal};group.add(g);refs.lock.visible=false;
 const jaws=clampOn();jaws.visible=false;group.add(jaws);
 const b={group,refs,state,s:C.run(state),cur,INK,leads:{red:null,black:null},setting:'volts',clamped:null,rig:null,opened:false,xrayed:false,airy:false,get now(){return b.s},get shown(){return b.s}};
 const spot=t=>V(...AT[t]).multiplyScalar(1/12);b.at=t=>spot(t).applyMatrix4(group.matrixWorld);
 const {meter}=G.probes(b,group,spot,()=>read());meter.position.set(.52,.82,.6);
 b.mode=m=>{b.setting=m;meter.userData.dial(m);read();return b};meter.userData.dial('volts');
 /** What the meter shows right now. */
 b.reading=()=>{if(b.setting==='off')return{text:'',unit:'',v:null,idle:true};const {red,black}=b.leads,om=b.setting==='ohms';if(!red||!black)return{text:om?'OL':'0.0',unit:om?'Ω':'V~',v:null,idle:true};const out=[red,black].filter(t=>t==='VH'||t==='VN');if(out.length===2)return om?{text:'LIVE',unit:'Ω',v:NaN}:{text:red===black?'0.0':'120.0',unit:'V~',v:120};if(out.length)return{text:om?'OL':'0.0',unit:om?'Ω':'V~',v:0};return b.s.say(b.setting,red,black)};
 function read(){const r=b.reading();meter.userData.set(r.text,r.unit);if(jaws.visible)jaws.userData.lcd.set(b.clamped?b.s.say('amps',b.clamped).text:'0.0','A');b.rig?.wake();for(const f of ears)f(b.s)}
 /** The point a given distance along a wire, and the point on a wire nearest to another. */
 const along=(S,d)=>{let i=1;while(i<S.length-1&&S[i].d<d)i++;const a=S[i-1],q=S[i];return{p:a.p.clone().lerp(q.p,clamp((d-a.d)/(q.d-a.d||1),0,1)),t:q.p.clone().sub(a.p).normalize()}},beside=(S,p)=>{let best=null;const l=new T.Line3(),o=V();for(let i=1;i<S.length;i++){l.set(S[i-1].p,S[i].p).closestPointToPoint(p,true,o);const d=o.distanceTo(p);if(!best||d<best.d)best={d,p:o.clone()}}return best.p};
 /** Where a clamp would close: one wire, or two side by side. The jaws lean on the wire, so the wire still runs through them, the body hangs down and out, and the screen faces you. */
 const hold=w=>{const ids=[].concat(w),S=refs.wires[ids[0]].userData.path,at=along(S,S.at(-1).d*(ids.length>1?PAIR[ids.join()]:GRIP[ids[0]]??.5)),mid=at.p.clone();for(const n of ids.slice(1))mid.add(beside(refs.wires[n].userData.path,at.p));
  const run=at.t;if(Math.abs(run.y)>.7?run.y<0:run.x>0)run.negate();const see=V(0,.42,.907);see.addScaledVector(run,-see.dot(run));if(see.length()<.2)see.copy(run);const z=run.multiplyScalar(.6).addScaledVector(see.normalize(),.8).normalize(),y=V(0,.907,-.42);y.addScaledVector(z,-y.dot(z)).normalize();
  return{at:mid.multiplyScalar(1/ids.length/12),y,turn:new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(y.clone().cross(z),y,z))}};
 b.gripAt=w=>hold(w).at;
 b.noteAt=w=>{const q=NOTE[w];return q?{at:V(q[0],q[1],q[2]).multiplyScalar(1/12),dx:q[3],dy:q[4]}:{at:b.gripAt(w),dx:0,dy:-14}};
 b.clamp=(w,ms=600)=>{const id=jaws.userData.run=(jaws.userData.run||0)+1;b.clamped=null;if(!w){jaws.visible=false;read();return Promise.resolve()}const h=hold(w),from=jaws.visible?jaws.position.clone():h.at.clone().addScaledVector(h.y,-.45),q0=jaws.visible?jaws.quaternion.clone():h.turn;jaws.visible=true;
  const end=()=>{if(jaws.userData.run!==id)return;jaws.position.copy(h.at);jaws.quaternion.copy(h.turn);jaws.userData.jaws(0);b.clamped=w;read()};if(!b.rig||b.rig.calm||ms<=0){end();return Promise.resolve()}
  return b.rig.go(ms,t=>{if(jaws.userData.run!==id)return;const k=Math.min(1,t*1.35);jaws.position.lerpVectors(from,h.at,k);jaws.quaternion.slerpQuaternions(q0,h.turn,k);jaws.userData.jaws(t<.74?Math.min(1,t*4):Math.max(0,1-(t-.74)*3.9))}).then(end)};
 /** The clamp for a drag step. The names of its spots are wires: 'w16', or 'w1,w2' for both at once. */
 b.grabClamp=rest=>{jaws.userData.run=(jaws.userData.run||0)+1;jaws.visible=true;b.clamped=null;jaws.position.set(...rest).multiplyScalar(1/12);const flat=new T.Quaternion();jaws.quaternion.copy(flat);jaws.userData.jaws(1);read();jaws.userData.touch=n=>{const h=n&&hold(n.split(','));jaws.quaternion.copy(h?h.turn:flat);jaws.userData.jaws(h?0:1);b.clamped=n?n.split(','):null;read()};return jaws};
 b.points=(on=true,only)=>{for(const t in refs.points)refs.points[t].visible=on&&(!only||only.includes(t));return b};
 b.tagsOn=v=>{refs.tags.visible=v;b.rig?.wake()};
 b.on=(k,f=k)=>{ears.push(f);return()=>ears.splice(ears.indexOf(f),1)};

 function aims(){const s=b.s,m=s.shut;Object.assign(goal,{plunger:s.pulled?1:0,stat:m.stat?0:1,float:m.float?0:1,hps:m.hps?0:1,lps:m.lps?0:1,rise:state.water,pull:state.disconnect?0:1,fan:s.fan.rpm/1075,shake:s.comp.state==='locked'||s.fan.state==='locked'?1:0,glow:s.coil>10&&!s.gone.has('coil')?1:0,hot:clamp((s.volts('R','C')*s.amps('w5')-41)/9,0,1)});const on6=state.dampers||0,live=s.volts('R','C')>18;refs.dampers.visible=state.dampers!=null;for(let i=0;i<6;i++){goal['d'+i]=live&&i<on6?1:0;refs.lamps[i].visible=live&&i<on6}for(const f of refs.feed)setGlow(f,24,live?on6*s.volts('R','C')/72:0,true);
  for(const id in refs.wires){const q=s.wire(id);setGlow(refs.wires[id],q.volts,q.amps,q.low)}const on=s.volts('tR','tC')>15;if(lcd.call!==!!state.call||lcd.on!==on||lcd.room!==(state.room??78)||lcd.set!==(state.setpoint??74)){Object.assign(lcd,{call:!!state.call,on,room:state.room??78,set:state.setpoint??74});face.userData.redraw?.()}}
 const put=()=>{refs.plunger.position.z=-cur.plunger*refs.travel;for(const [n,k] of [['stat',.36],['hps',.36],['lps',.36],['float',.4]])refs.blades[n].rotation.z=cur[n]*k;const y=5.12+cur.rise*2.25;refs.water.scale.y=Math.max(.02,y-5.05);refs.water.position.y=5.05+refs.water.scale.y/2;refs.water.visible=cur.rise>.01;refs.float.position.y=Math.max(0,y-6.12);refs.wind.material.emissiveIntensity=cur.glow*.35;refs.hot.emissiveIntensity=cur.hot*1.5;refs.vanes.forEach((v,i)=>v.rotation.y=cur['d'+i]*1.45);
  const p=cur.pull,out=Math.min(1,p*2.2),over=Math.max(0,p*2.2-1)/1.2;const side=Math.min(1,over*2),up=Math.max(0,over*2-1);refs.pull.position.set(-13.2+side*7.4,23.6+Math.sin(over*PI/2)*9.35,4.99+out*3.4-up*5.6);refs.pull.rotation.x=-over*PI/2;refs.pull.rotation.z=over*.3;refs.lid.rotation.x=-(1-cur.lid)*2.95;refs.lid.visible=o.lid!==false||cur.lid>.01;refs.lock.visible=!!state.locked&&cur.lid>.985};
 /** Change the state. Things move there by themselves; with motion off, or 0 ms, they jump. */
 b.set=(v={},ms=900)=>{Object.assign(state,v);if('dampers' in v)state.va=(v.dampers||0)*8;b.s=C.run(state);aims();if(ms===0||!b.rig||b.rig.paused||b.rig.calm){Object.assign(cur,goal);put()}b.rig?.shade();read();return b.s};
 /** Light only these wires. The rest go dim. No list lights them all. */
 b.only=list=>{for(const id in refs.wires)refs.wires[id].userData.wire.lit.value=!list||list.includes(id)?1:.07;b.rig?.wake()};
 /** Light these wires in one plain color, power or not. For showing where a line on a drawing lives. */
 b.show=list=>{for(const id in refs.wires)refs.wires[id].userData.wire.hi.value=list?.includes(id)?1:0;b.rig?.wake()};
 b.lock=v=>{state.locked=v;goal.lid=v?1:0;if(!b.rig||b.rig.calm||b.rig.paused){cur.lid=goal.lid}put();b.rig?.shade()};
 b.open=()=>{};
 /** See inside: the compressor, the fan motor and the capacitor turn to glass. */
 b.xray=(on=true,ms=700)=>{b.xrayed=on;refs.insides.forEach(o=>o.visible=on||o.userData.always);return b.rig.glass(['compressor','fanMotor','capacitor'],on,ms,true)};
 let air=null;b.breeze=(on=true)=>{if(!air&&on){const x=10.5/12,z=-4.6/12;air=[[-1,.2],[1,-.1],[-.3,-1],[.4,1]].map(([a,c],i)=>Rig.breeze({from:[x+a*1.9,1.5,z+c*1.9],via:[[x+a*.55,1.6,z+c*.55],[x+a*.3,2.6,z+c*.3]],to:[x+a*.5,4.6,z+c*.5],wide:.55,high:1,n:7,seed:i*7+3,t0:95,t1:112}));for(const a of air)group.add(a)}if(air)for(const a of air)a.visible=on;b.airy=on;blow()};
 const blow=()=>air?.forEach(a=>a.set({speed:Math.max(.02,b.s.fan.rpm/1075)}));
 b.attach=rig=>{b.rig=rig;rig.tick((dt,time)=>{let moving=false;for(const k in goal){const d=goal[k]-cur[k];if(!d)continue;if(Math.abs(d)<(k==='lid'?.012:.002)){cur[k]=goal[k];moving=true;continue}moving=true;cur[k]+=d*Math.min(1,dt*{plunger:26,stat:12,hps:12,lps:12,float:9,rise:2.4,pull:2.6,lid:3.4,fan:goal.fan?1.6:.8,shake:20,glow:10,hot:1.6}[k]||5)}if(moving){put();rig.shade();blow()}refs.fan.rotation.y+=dt*16*cur.fan;inch.position.x=cur.shake>.01?Math.sin(time*95)*.012*cur.shake:0});b.on(()=>blow());b.set({},0);return b};
 b.set({},0);b.AT=AT;return b};

/* ---------- names ---------- */
Rig.PARTS=Object.assign(Rig.PARTS||{},{
 disconnect:['Disconnect','Cuts the power at the unit. The top lugs stay live until the breaker is off.'],pullout:['Pull-out','Two copper blades on a handle. Pull it and both legs are open.'],lockTag:['Lock and tag','Your lock. Nobody turns this back on but you.'],
 transformer:['Control transformer','Turns 240 volts into 24 volts for the controls.'],dampers:['Zone dampers','Each one has a small 24 volt motor that opens its blade. It draws 8 VA.'],lvStrip:['Low-voltage strip','Where the thermostat wires land: R, G, Y, W and C.'],thermostat:['Thermostat','A set of switches. It joins R to Y when the house needs cooling.'],
 coilK:['Contactor coil','Copper wire around iron. 24 volts makes it a magnet.'],plunger:['Contactor plunger','The iron face and the copper bars it carries. The coil pulls it in.'],
 hps:['High-pressure switch','Opens if head pressure gets too high. It protects the compressor.'],lps:['Low-pressure switch','Opens if suction pressure gets too low.'],floatSwitch:['Float switch','Opens when water backs up in the drain pan, before it can spill.'],
 outlet:['Service outlet','A 120 volt outlet by the unit. A good place to prove a meter.'],groundLug:['Ground lug','Bonds the cabinet to earth for safety. It is not the 24 volt common.'],
 meter:['Meter','Set it before you touch anything: volts, ohms or amps.'],redProbe:['Red probe','The one you move.'],blackProbe:['Black probe','Often left on the common.'],ampClamp:['Amp clamp','Reads the current in whatever its jaws close around.']});
const COLOR=w=>C.WIRES[w][2],SHORT=t=>C.TERMINALS[t][2].replace(/ on the low-voltage strip/,' on the strip').replace(/^./,c=>c.toLowerCase());
for(const w in C.WIRES){const [a,b]=C.WIRES[w];Rig.PARTS[w]=[`${COLOR(w)[0].toUpperCase()+COLOR(w).slice(1)} wire, number ${C.TERMINALS[a][0]}`,`From the ${SHORT(a)} to the ${SHORT(b)}.`]}
for(const t in AT){const q=C.TERMINALS[t];Rig.PARTS['t_'+t]=q?[q[2],q[0]?`Wire number ${q[0]}.`:'Bare metal, tied to earth.']:t==='VH'?['Outlet, hot side','120 volts to neutral.']:t==='VN'?['Outlet, neutral side','The return.']:['Thermostat W','Heat. Not used for cooling.']}
Object.assign(G,{controlsAt:AT,controlsRun:RUN,setGlow,glowInk,INK,SHINE,wireTag:tagGeo});
})();
