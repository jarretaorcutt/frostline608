/* Rig gear: what you add to the duct system in ducts.js to talk about clean air, in inches.
   const f=Rig.Gear.cleanAir(S);        S is the duct system, already attached. Adds a stand with five filters, an outdoor air duct with a damper, a table with people and two meters.
   f.load('m13')                        that filter slides into the rack and the old one goes back to the stand. kinds are in Rig.air.FILTERS
   f.turn(1)                            hold the loaded filter in front of the rack, 0 the wrong way around, 1 the right way. f.push() slides it in.
   f.specks(true)                       dust, mold and smoke in the air, drawn far bigger than life. f.only(2) shows one size.
   f.short(1)                           a filter one inch too short for the rack, so some air goes around it
   f.fresh(.5)                          opens the outdoor air damper halfway. f.now has cfm, each and co2.
   f.toss()                             the loaded filter goes into the trash bin instead of back on the stand. f.bin(true) shows the bin. f.door(false) leaves the rack open.
   f.people(6)                          how many people sit at the table
   Needs rig/gear/people.js and rig/gear/ducts.js. */
(function(){
'use strict';
const T=THREE,Rig=window.Rig,PI=Math.PI,{form,V}=Rig,A=Rig.air,G=Rig.Gear||(Rig.Gear={}),P=Rig.prints||(Rig.prints={});
const KIND=['glass','m8','m11','m13','m13deep'],NAME={glass:'fGlass',m8:'fM8',m11:'fM11',m13:'fM13',m13deep:'fDeep'};
Object.assign(Rig.PARTS=Rig.PARTS||{},{
 fGlass:['Flat fiberglass filter','Spun glass you can see through. It catches lint and keeps the coil from clogging, and not much else.'],fM8:['MERV 8 filter','Pleated. Catches most dust and mold spores.'],fM11:['MERV 11 filter','Pleated, with tighter media. Catches most fine dust too.'],fM13:['MERV 13 filter, 1 inch','Catches at least half of the smoke-size specks. It is harder to pull air through.'],fDeep:['MERV 13 filter, 4 inch','The same rating with much more media folded inside.'],
 filterStand:['Filter stand','Five filters to try, from coarse to fine.'],freshDuct:['Outdoor air duct','Brings air from outside to the return side, where the blower pulls it in.'],freshDamper:['Outdoor air damper','Sets how much outdoor air comes in.'],freshHandle:['Outdoor air damper handle','In line with the duct is open. Across it is closed.'],freshHood:['Outdoor air hood','Keeps out rain and birds. It should be far from car exhaust and flue pipes.'],outWall:['Outside wall','Cut away so you can see both sides.'],
 person:['Person','Breathes in oxygen and breathes out carbon dioxide.'],trashBin:['Trash bin','A loaded filter goes in here, in a bag, so its dust stays put.'],table:['Meeting table','Six people have been in here all morning.'],co2Meter:['Carbon dioxide meter','Reads parts per million. It climbs when a room gets too little outdoor air.'],coAlarm:['Carbon monoxide alarm','Sounds when a burning appliance or an engine puts carbon monoxide in the air.']});

/* ---------- specks ---------- */
/** Three sizes of speck riding the air through the filter: 0 is 3 to 10 microns, 1 is 1 to 3, 2 is smoke. A caught speck stays on the face of the filter for a while. */
G.specks=(o={})=>{
 const n=o.n||560,q=new T.PlaneGeometry(1,1),g=new T.InstancedBufferGeometry(),rnd=Rig.rng(9),a=[],b=[];g.index=q.index;g.setAttribute('position',q.attributes.position);g.setAttribute('uv',q.attributes.uv);
 for(let i=0;i<n;i++){const c=i%10;a.push(rnd()*2-1,rnd()*2-1,rnd(),c<3?0:c<6?1:2);b.push(rnd(),rnd(),rnd(),rnd())}g.setAttribute('a',new T.InstancedBufferAttribute(new Float32Array(a),4));g.setAttribute('b',new T.InstancedBufferAttribute(new Float32Array(b),4));g.instanceCount=n;
 const u={e:{value:new T.Vector3()},vis:{value:new T.Vector3(1,1,1)},share:{value:0},phase:{value:0},deep:{value:.6},top:{value:0},rigT:Rig.clock,al:{value:1}};
 const m=new T.Mesh(g,new T.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,
  vertexShader:`attribute vec4 a,b;uniform vec3 e,vis;uniform float share,phase,deep,top,rigT;varying vec2 u,v;varying float k,c,sp;
   void main(){u=uv*2.-1.;c=a.w;sp=b.z;const float X0=-33.5,XF=-13.75,X1=-6.5,H=9.6,D=9.6;
    float s=fract(a.z+phase*(.85+.3*b.w)),x=mix(X0,X1,s),want=c<.5?e.x:c<1.5?e.y:e.z,on=c<.5?vis.x:c<1.5?vis.y:vis.z;bool around=b.y<share,got=!around&&b.x<want;
    float y=a.x*H,z=a.y*D;
    if(got&&x>XF-deep){x=XF-deep-.1*b.w;}
    else{y+=.4*sin(rigT*1.3+b.z*40.);z+=.4*cos(rigT*1.1+b.w*40.);if(around){float r=smoothstep(XF-11.,XF-1.2,x)*(1.-smoothstep(XF+1.2,XF+8.,x));y=mix(y,10.-top*.5,r);}}
    k=on*smoothstep(0.,.05,s)*(1.-smoothstep(got?.86:.93,1.,s));float size=(c<.5?.74:c<1.5?.42:.25)*(.75+.5*b.w),f=b.z*6.28+(got?0.:rigT*(b.w-.5)*2.);
    vec4 p=modelViewMatrix*vec4(x,y+17.,z,1.);mat2 M=mat2(cos(f),-sin(f),sin(f),cos(f));v=M*u;p.xy+=v*size/12.;gl_Position=projectionMatrix*p;}`,
  fragmentShader:`uniform float al;varying vec2 u,v;varying float k,c,sp;void main(){float r=length(u),f=atan(u.y,u.x),d;vec3 q;
    if(c<.5){float w=.7+.13*pow(abs(sin(f*8.+sp*20.)),.7);d=smoothstep(w,w-.09,r);/* a ball with short spikes, lit from above on the left */float h=min(1.,r/.8);vec3 N=vec3(v/.8,sqrt(max(0.,1.-h*h)));float L=max(0.,dot(normalize(N),normalize(vec3(-.45,.75,.6)))),s=.5+.5*sin(u.x*23.+sp*9.)*sin(u.y*23.+sp*5.);q=vec3(1.,.68,.2)*(.3+.85*L)*(.8+.28*s);}
    else if(c<1.5){float w=.72+.13*sin(f*3.+sp*9.)+.07*sin(f*5.-sp*30.);d=smoothstep(w,w-.18,r);float h=min(1.,r/.85);vec3 N=vec3(v/.85,sqrt(max(0.,1.-h*h)));q=vec3(.45,.86,.46)*(.36+.8*max(0.,dot(normalize(N),normalize(vec3(-.45,.75,.6)))));}
    else{d=smoothstep(1.,.25,r);q=vec3(.86,.88,1.);}
    if(d*k<.02)discard;gl_FragColor=vec4(q,d*k*al);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`}));
 m.userData={keep:true,ghost:true,loose:true,shell:true};m.raycast=()=>{};m.frustumCulled=false;m.renderOrder=9;
 m.set=v=>{if(v.e)u.e.value.set(...v.e);if(v.share!==undefined)u.share.value=v.share;if(v.deep)u.deep.value=v.deep;if(v.top!==undefined)u.top.value=v.top;if(v.only!==undefined)u.vis.value.set(...(v.only===null?[1,1,1]:[0,1,2].map(i=>i===v.only?1:.04)));return m};m.step=(dt,speed)=>{u.phase.value+=dt*.15*speed/287};return m};
/** Breath in a room, drawn as a haze that thickens with carbon dioxide. Real carbon dioxide has no color. */
G.haze=(x,y,z,w,h,d,n=520)=>{const q=new T.PlaneGeometry(1,1),g=new T.InstancedBufferGeometry(),r=Rig.rng(31),a=[];g.index=q.index;g.setAttribute('position',q.attributes.position);g.setAttribute('uv',q.attributes.uv);for(let i=0;i<n;i++)a.push(x+(r()-.5)*w,y+(r()-.5)*h,z+(r()-.5)*d,r());g.setAttribute('a',new T.InstancedBufferAttribute(new Float32Array(a),4));g.instanceCount=n;
 const u={much:{value:0},rigT:Rig.clock},m=new T.Mesh(g,new T.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,vertexShader:'attribute vec4 a;uniform float much,rigT;varying vec2 u;varying float k;void main(){u=uv*2.-1.;k=smoothstep(a.w-.08,a.w+.08,much*1.1);vec3 p=a.xyz+vec3(sin(rigT*.5+a.w*50.),cos(rigT*.4+a.w*90.),sin(rigT*.45+a.w*70.))*3.;vec4 q=modelViewMatrix*vec4(p,1.);q.xy+=u*(1.+a.w)*.075;gl_Position=projectionMatrix*q;}',
  fragmentShader:'varying vec2 u;varying float k;void main(){float d=smoothstep(1.,.1,length(u))*k*.5;if(d<.01)discard;gl_FragColor=vec4(.78,.62,.95,d);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'}));m.userData={keep:true,ghost:true,loose:true,shell:true};m.raycast=()=>{};m.frustumCulled=false;m.renderOrder=9;m.set=v=>{u.much.value=v;return m};return m};

/* ---------- prints ---------- */
const face=(g,px,w=700)=>{g.font=`${w} ${px}px Inter,Arial,sans-serif`};
P.merv=(big,small,c)=>Rig.print(420,190,(g,w,h)=>{g.fillStyle='#f4f5f2';g.fillRect(0,0,w,h);g.fillStyle=c;g.fillRect(0,0,w,16);g.fillStyle='#14202a';g.textAlign='center';let px=78;face(g,px,800);px*=Math.min(1,(w-30)/g.measureText(big).width);face(g,px,800);g.fillText(big,w/2,104);face(g,40,600);g.fillStyle='#4c5d68';g.fillText(small,w/2,162);g.textAlign='left'},{roughness:.55});

/* ---------- the fixed things ---------- */
const SLOT=[-81,-74,-67,-60,-51.5],COLOR=['#5fa6cf','#6fbf73','#e0b43a','#e0703a','#b6503f'],DY=57,WALL=-104,BACK=-20,BIN=[-50,29];   // the stand sits back a little, so it never blocks the rack
const place=()=>Rig.gear((k,part)=>{const refs={};
 const st=part('filterStand',0,0,BACK);st.box('wood',42,1.6,25,-66.5,1.8,0,{r:.3});st.box('powder',43,1.2,1.4,-66.5,1.4,12.6,{r:.2});for(const x of [-87,-46]){st.box('powder',1.2,26,1.2,x,14,-11,{r:.2});st.box('powder',1.2,7,1.2,x,5,11,{r:.2})}st.box('powder',42,1.2,1.2,-66.5,26.6,-11,{r:.2});for(const x of [-84.5,-77.5,-70.5,-63.5,-56.5,-46.5])st.box('powder',.5,3.4,23,x,4.2,0,{r:.15,s:1});
 KIND.forEach((n,i)=>st.print(P.merv(n==='glass'?'MERV 1–4':'MERV '+A.FILTERS[n].merv,A.FILTERS[n].deep>1?'4 inch':n==='glass'?'flat, 1 inch':'1 inch',COLOR[i]),i===4?7.4:6.2,2.8,SLOT[i]-(i===4?0:0),3.1,13.36));
 // a cut piece of outside wall with the air hood on it
 const wl=part('outWall');wl.box(['wood',{color:'#b99a72'}],3.6,86,3.6,WALL,43,-20,{r:.1,s:1});wl.box(['wood',{color:'#b99a72'}],3.6,86,3.6,WALL,43,20,{r:.1,s:1});for(const y of [1.8,84.2])wl.box(['wood',{color:'#b99a72'}],3.6,3.6,43.6,WALL,y,0,{r:.1,s:1});wl.box('insulation',3.3,79,36,WALL,43,0,{r:.2,s:1});wl.add(form.plate(form.rect(43.6,86,.1),.5,{bevel:.05,holes:[[0,14,4.4]]}),'drywall',WALL+2.1,43,0,[0,PI/2,0]);
 for(let i=0;i<14;i++)wl.box(['paint',{color:'#8fa3ad'}],.6,6.5,43.6,WALL-2.2,3.4+i*6.1,0,{r:.08,s:1,rot:[0,0,-.055]});
 const hd=part('freshHood',WALL-2.6,DY,0);hd.add(form.plate(form.rect(13,13,.5),.3,{holes:[[0,0,3.7]],bevel:.08}),['paint',{color:'#e7eaea'}],0,0,0,[0,PI/2,0]);hd.add(form.plate([[0,5.5],[-6.4,1],[-6.4,-3.4],[0,-3.4]],11,{bevel:.1}),['paint',{color:'#dfe3e3'}],0,0,0);for(let i=-4;i<=4;i++)hd.box('steel',.06,.06,10.4,-1-Math.abs(i)*.1+i*.5-1.2,-3.5,0,{r:.01,s:1});for(let i=0;i<9;i++)hd.box('steel',5.4,.06,.06,-3.2,-3.5,-4.8+i*1.2,{r:.01,s:1});
 const fd=part('freshDuct');fd.cyl(['foil',{color:'#cfd6d8',rough:.42,grain:[5,.3,.15,.08]}],4.7,40,-78,DY,0,{axis:'x',seg:36});fd.add(form.sleeve(3.5,68.4,.05,{seg:36}).rotateZ(PI/2),['galv',{color:'#dbe1e4',metal:.6,rough:.44,side:T.DoubleSide}],-68,DY,0);for(const x of [-98,-58,-46.4,-34.3])fd.ring(['galv',{color:'#aebac2'}],3.62,.16,x,DY,0,{axis:'x',seg:36,thin:6});fd.ring(['plastic',{color:'#1c2226'}],4.72,.2,-58.2,DY,0,{axis:'x',seg:36,thin:6});
 const da=part('freshDamper',-46.5,DY,0);da.group.userData.eye=[0,0,4];da.box(['galv',{color:'#b9c3c9'}],3.2,1.9,.12,-.5,0,3.62,{r:.1,s:1});const h=part('freshHandle',-46.5,DY,0);h.group.userData.keep=true;h.group.userData.eye=[1,0,4.6];h.group.userData.rest0={z:PI/2};refs.handle=h.group;h.add(form.lathe([[0,.05],[3.36,.05,.04],[3.36,-.05,.04],[0,-.05]],{seg:36}),['galv',{color:'#dfe5e8'}],0,0,0);h.cyl('steel',.19,8.4,0,0,.3,{axis:'z'});h.box(['gloss',{color:'#e0a21b'}],4.4,.62,.16,1.3,0,4.2,{r:.07});h.cyl('brass',.42,.34,0,0,4.4,{axis:'z',seg:6,bevel:.06});
 // a trash bin with a liner, wide enough for a 20 inch filter
 const bn=part('trashBin',BIN[0],0,BIN[1]),BP=['plastic',{color:'#5b666d',rough:.55}],BL=['plastic',{color:'#15181a',rough:.32}];for(const s of [-1,1]){bn.box(BP,.35,17,24,s*5.4,8.7,0,{r:.1,s:1});bn.box(BP,11,17,.35,0,8.7,s*12,{r:.1,s:1});bn.box(BL,.5,2.6,24.6,s*5.5,16.4,0,{r:.2,s:1});bn.box(BL,11.4,2.6,.5,0,16.4,s*12.15,{r:.2,s:1});bn.box(BL,.12,14,23.4,s*5.1,9.6,0,{r:.04,s:1})}bn.box(BL,10.6,.3,23.6,0,1,0,{r:.1,s:1});
 // the table and the two meters
 const tb=part('table',62,0,54);tb.box(['wood',{color:'#7a5638'}],80,1.4,28,0,28.6,0,{r:.5});for(const s of [-1,1]){tb.box('powder',2,26.5,2,s*30,14.6,0,{r:.2});tb.box('powder',2,1.6,23,s*30,1,0,{r:.3})}for(const [x,z] of [[-35,8],[-14,-5],[33,8]]){tb.cyl(['plastic',{color:'#eef0ef'}],1.5,3.4,x,31,z,{bevel:.2,seg:20})}for(const [x,z,r] of [[-24,3,.1],[25,3,-.2],[11,-6,.15]])tb.box('paper',8.5,.2,11,x,29.4,z,{r:.03,s:1,rot:[0,r,0]});
 return refs});

/* ---------- put together ---------- */
G.cleanAir=S=>{
 const rig=S.rig,grp=new T.Group(),base=place(),refs=base.userData.refs,inch=S.box.children[0],f={group:grp,loaded:'m8',onSpecks:false,inRoom:true,open:0,count:6,gap:0},it={},ears=[];grp.add(base);S.group.add(grp);let specks=null,haze=null,wind=null,way=1;
 /* the open slot left above a filter that is too short */
 const slot=new T.Mesh(new T.PlaneGeometry(20/12,1),new T.MeshBasicMaterial({color:'#ffb545',transparent:true,opacity:.85,side:T.DoubleSide,depthWrite:false}));slot.userData={keep:true,ghost:true,loose:true,flow:true};slot.raycast=()=>{};slot.rotation.y=PI/2;slot.renderOrder=5;slot.visible=false;grp.add(slot);
 KIND.forEach((n,i)=>{const F=A.FILTERS[n],g=Rig.gear(k=>G.pleated(k,{kind:n,deep:F.deep,size:`20×20×${F.deep}`}));g.userData.part=g.name=NAME[n];g.position.set(SLOT[i]/12,14.6/12,BACK/12);it[n]={g,home:g.position.clone(),refs:g.userData.refs};grp.add(g)});
 const meter=(()=>{const s=P.lcd(480,240,{back:'#c9d8c6'}),g=Rig.gear(k=>{k.box(['plastic',{color:'#f1f3f2'}],6.4,4.6,1.4,0,2.7,0,{r:.5,rot:[-.2,0,0]});k.print(s.m,4.9,2.45,0,2.95,.78,[-.2,0,0]);k.box(['plastic',{color:'#f1f3f2'}],4,.6,2.6,0,.35,-.4,{r:.2})});g.userData.part=g.name='co2Meter';g.position.set(62/12,29.3/12,62/12);grp.add(g);return s})();
 const alarm=Rig.gear(k=>{k.lathe(['plastic',{color:'#f3f4f2'}],[[0,1.5],[2,1.45,.3],[2.6,.9,.3],[2.7,0],[0,0]],0,0,0,{axis:'z',seg:40});for(let i=0;i<5;i++)k.box(['plastic',{color:'#9aa3a6'}],2.2-Math.abs(i-2)*.4,.12,.1,0,-.6-i*.26,1.5,{r:.03,s:1});k.cyl(['plastic',{color:'#ff3b2f',emissive:'#ff2211',emissiveIntensity:.3}],.2,.14,0,.85,1.5,{axis:'z',seg:16});k.add(new T.TorusGeometry(2.72,.17,10,48),['plastic',{color:'#7a1812',emissive:'#ff2211',emissiveIntensity:.05}],0,0,.5);k.print(Rig.print(360,90,(g,w,h)=>{g.fillStyle='#f3f4f2';g.fillRect(0,0,w,h);g.fillStyle='#a3231a';face(g,50,800);g.textAlign='center';g.fillText('CO ALARM',w/2,62);g.textAlign='left'},{roughness:.5}),2.6,.65,0,.2,1.53)});alarm.userData.part=alarm.name='coAlarm';alarm.position.set(36/12,57.4/12,15/12);alarm.scale.multiplyScalar(1.25);grp.add(alarm);
 const WHO=[['#5b7f95','#d9b08c','#3b2c22',-29,-19,0,'short','table',[.35,.05],[0,.06]],['#a0654f','#8a5a3c','#17120f',-10,-19,0,'bun','write',[.05,.28],[0,.13]],['#6f8a66','#e4bf9f','#7a5a3a',10,-19,0,'bob','chin',[-.3,0],[.05,.08]],['#7a6c93','#c08a62','#20160f',29,-19,0,'curly','fold',[-.45,-.03],[-.03,.03]],['#b28f4a','#6f4a34','#120d0a',-47,0,PI/2,'part','cup',[.3,.04],[0,.05]],['#66727c','#e8c7a8','#a9a39a',47,0,-PI/2,'tail','fold',[-.3,.06],[0,.02]]];
 const folk=WHO.map(([color,skin,hair,x,z,r,cut,pose,look,lean])=>{const g=G.person({color,skin,hair,cut,pose,look,lean});g.userData.part=g.name='person';g.position.set((62+x)/12,0,(54+z)/12);g.rotation.y=r;grp.add(g);return g});
 const tint=new T.Color('#5d5347'),rackAt=V(-13.75/12,17/12,0),seatOf=n=>n==='m13deep'?V(-15.1/12,17/12,0):rackAt;   // the leaving side of every filter stops at the same rail, so a deep one reaches back toward the return
 /** Everything the bench works out, on top of what the duct system already knows. */
 const figure=(n=S.shown||S.now)=>{const cfm=170*f.open*Math.sqrt(Math.max(0,-n.before)/.05),F=A.filter({kind:f.loaded,cfm:n.cfm,dirt:n.dirt,gap:n.gap});return{...F,fresh:cfm,each:f.count?cfm/f.count:0,co2:A.co2(f.count,cfm+14)}};
 const show=n=>{f.now=figure(n);const L=it[f.loaded];L.refs.media.color.copy(L.refs.clean).lerp(tint,Math.min(1,n.dirt)*.86);refs.handle.rotation.z=(1-f.open)*PI/2;meter.set(String(Math.round(f.now.co2/10)*10),'ppm','CARBON DIOXIDE');haze?.set(Math.min(1,(f.now.co2-420)/3600));
  if(specks){const F=A.FILTERS[f.loaded],least=[.12,.05,.02];specks.set({e:F.e.map((v,i)=>v===null?least[i]*(f.loaded==='glass'?1:1.6):v/100).reverse(),share:n.gap?Math.max(.05,f.now.share):0,deep:F.deep>1?F.deep*.43+1.5:F.deep*.43+.15,top:f.gap})}
  if(wind)wind.set({speeds:[{o:f.now.fresh/.267+30}],flows:[1],go:f.now.fresh>4?1:0,temps:[f.outT??75,f.outT??75]});for(const e of ears)e(f.now)};
 S.on('change',show);f.on=e=>ears.push(e);
 const seat=(n,k,y=0)=>{const g=it[n].g;g.position.copy(seatOf(n));g.position.z=(1-k)*28/12;g.rotation.y=y};
 /** Take the old filter out, put this one in. */
 f.load=(n,ms=1500)=>{const old=f.loaded,go=(t,g,a,b,back)=>{const p=back?1-t:t,mid=V(b.x,b.y,28/12),up=V(a.x,a.y+.5,28/12);g.position.copy(p<.3?a.clone().lerp(up,p/.3):p<.7?up.clone().lerp(mid,(p-.3)/.4):mid.lerp(b,(p-.7)/.3))};f.loaded=n;way=1;slot.visible=false;for(const k of KIND){it[k].g.rotation.y=0;it[k].g.scale.y=1;if(k!==n&&k!==old){it[k].g.position.copy(it[k].home);it[k].refs.media.color.copy(it[k].refs.clean)}}f.gap=0;const tossed=f.tossed===old&&old!==n;f.tossed=null;
  const end=()=>{if(old!==n&&!(tossed&&ms>0))it[old].g.position.copy(it[old].home);seat(n,1);rig.show('filterDoor',f.closed);rig.shade()},p=S.set({filter:n,gap:0},ms);if(ms<=0||old===n){end();show(S.now);return Promise.resolve(p)}rig.show('filterDoor',false);return rig.go(ms,t=>{if(f.loaded!==n)return;if(!tossed)go(Math.min(1,t*1.8),it[old].g,it[old].home,seatOf(old),true);go(Math.max(0,(t-.35)/.65),it[n].g,it[n].home,seatOf(n))}).then(()=>{if(f.loaded===n)end()})};
 /** The door of the rack. It stays off only while a filter goes in or out, or when a step wants it open. */
 f.closed=true;f.door=on=>{f.closed=on;rig.show('filterDoor',on)};f.bin=on=>rig.show('trashBin',on);
 f.toss=(ms=1300)=>{const n=f.loaded,g=it[n].g,a=seatOf(n),out=V(a.x,a.y,30/12),top=V(BIN[0]/12,30/12,BIN[1]/12),rest=V(BIN[0]/12,11.6/12,BIN[1]/12);f.tossed=n;return rig.go(ms,t=>{if(f.tossed!==n&&t<1)return;g.position.copy(t<.35?a.clone().lerp(out,t/.35):t<.7?out.clone().lerp(top,(t-.35)/.35):top.clone().lerp(rest,(t-.7)/.3))}).then(()=>rig.shade())};
 /** The filter in your hands, in front of the rack. */
 f.turn=k=>{way=k;const g=it[f.loaded].g;g.position.copy(seatOf(f.loaded));g.position.z=27/12;g.rotation.y=PI*(1-k);rig.shade()};f.push=(ms=900)=>rig.go(ms,t=>{const g=it[f.loaded].g;g.position.z=(1-t)*27/12});f.pivot=()=>{const g=it[f.loaded].g;g.userData.rest0={y:PI};return g.name};
 f.short=(inch,ms=0)=>{f.gap=inch;slot.visible=inch>.01;slot.scale.y=Math.max(.001,inch/12);slot.position.set(rackAt.x,(27-inch/2)/12,0);const g=it[f.loaded].g;g.scale.y=(20-inch)/20;g.position.y=(17-inch/2)/12;return S.set({gap:20*inch},ms)};
 f.specks=on=>{f.onSpecks=on;if(on&&!specks){specks=G.specks();inch.add(specks);show(S.shown||S.now)}if(specks)specks.visible=on};f.only=i=>specks?.set({only:i});
 f.fresh=(k,ms=0)=>{const a=f.open;if(ms<=0){f.open=k;show(S.shown||S.now);rig.shade();return Promise.resolve()}return rig.go(ms,t=>{f.open=a+(k-a)*t;show(S.shown||S.now)})};
 f.people=n=>{f.count=n;folk.forEach((g,i)=>g.visible=f.inRoom&&i<n);show(S.shown||S.now);rig.shade()};
 f.haze=on=>{if(on&&!haze){haze=G.haze(62,40,46,112,46,66);inch.add(haze);show(S.shown||S.now)}if(haze)haze.visible=on};
 f.wind=on=>{if(on&&!wind){const s=(x,k='o',y=DY)=>({p:[x,y,0],u:[0,2.6,0],v:[0,0,2.6],k,t:0});wind=G.wind([[{...s(-128),u:[0,7,0],v:[0,0,9]},{...s(-114,'o',DY-7),u:[2,2,0]},s(-106,'o',DY-1),s(-98),s(-70),s(-46),s(-36),{...s(-30,'o',DY-6),u:[2.4,0,0]},{...s(-30,'o',40),u:[2.6,0,0]}]],{n:90,size:.026,tail:.3});inch.add(wind);show(S.shown||S.now)}if(wind)wind.visible=on};
 f.room=on=>{f.inRoom=on;folk.forEach((g,i)=>g.visible=on&&i<f.count);rig.show('table',on);rig.show('co2Meter',on);if(haze)haze.visible=on;rig.shade()};
 rig.tick(dt=>{const n=S.shown||S.now;if(specks?.visible)specks.step(dt,n.v.filter);if(wind?.visible)wind.step(dt)});
 rig.show('filter',false);seat('m8',1);S.freshParts=['freshDuct'];f.bin(false);grp.updateMatrixWorld(true);show(S.now);f.item=n=>it[n].g;f.parts=NAME;return f};
})();
