/* The A2L bench: everything the lesson "A2L refrigerants" looks at, set out along one shop bench.

   From left to right: a new unit's panel with a big three-scale gauge, three towers for the warming numbers, two cylinders, a clear box with a spark in it, four flame tubes, and an old R-410A condenser on the floor.
   const B=Rig.Gear.a2lBench();  rig.add(B.group);  B.attach(rig);  B.set({share:11.5},600)
   State: limit  the warming limit, 2500 to 600.   stack  0 towers put away, 1 built.   share  refrigerant in the box, percent of the air.   fire  how far the flame has spread in the box, inches.
          race   seconds since the tubes were lit, or -1 for not lit.   psig  the gauge.   tilt, full, lift  the A2L cylinder.   fullB  the R-410A cylinder.   nut  -1 to 1, the hose nut.
   Rig.boils(name,psig) is the vapor scale on the gauge: boiling point in °F. The numbers are the ones in course/course.js.
   Needs flow, gear/outdoor, gear/a2l. */
(function(){
'use strict';
const T=THREE,Rig=window.Rig,{form,V}=Rig,G=Rig.Gear||(Rig.Gear={}),P=Rig.prints||(Rig.prints={}),PI=Math.PI,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),mix=(a,b,t)=>a+(b-a)*t;
const font=(g,px,w=600)=>{g.font=`${w} ${px}px Inter,Arial,sans-serif`},BR=['brass',{rough:.27}],BLK=['plastic',{color:'#15181b',rough:.5}],TOP=34;   // inches from the floor to the bench top
/* Vapor pressure in psig every 2 °F from 32 to 60, from the Daikin and Goodman chart the written lesson uses. */
const VAP={'R-410A':[101.1,105.2,109.5,113.9,118.4,123,127.7,132.6,137.5,142.6,147.9,153.2,158.7,164.4,170.1],'R-32':[103.2,107.5,111.8,116.3,121,125.7,130.5,135.5,140.6,145.8,151.2,156.7,162.4,168.1,174],'R-454B':[91.8,95.6,99.5,103.6,107.7,112,116.3,120.8,125.4,130.1,134.9,139.8,144.9,150.1,155.4]};
Rig.vapor=VAP;Rig.boils=(r,p)=>{const a=VAP[r],k=a.findIndex(x=>x>=p),i=clamp(k<0?a.length-1:k,1,a.length-1);return 32+2*(i-1+(p-a[i-1])/(a[i]-a[i-1]))};
/** Warming number, and how fast a flame eats through still gas in inches a second. */
const GWP={'R-410A':2088,'R-32':675,'R-454B':465},SPEED={propane:18,32:2.6,454:2,410:0},RUN=20;Rig.a2lFacts={GWP,SPEED};

/* ---------- fire you can see through ---------- */
/* Drawn on the far walls of a box, or of a tube that lies along x. For each line of sight it works out how much unburned gas it passes and what it meets in the fire. In a tube the fire is a thin front with a fading glow behind it. In a box it is a ragged ball, looked into at ten depths. */
const fire=(lo,hi,o={})=>{const a=V(...lo),b=V(...hi),mid=a.clone().add(b).multiplyScalar(.5),size=b.clone().sub(a),u={rigT:Rig.clock,cloud:{value:Rig.noise()[0]},lo:{value:a},hi:{value:b},core:{value:V(...(o.core||[0,0,0]))},R:{value:0},pipe:{value:o.pipe||0},haze:{value:0},heat:{value:0},gas:{value:new T.Color(o.gas||'#7a5cff')},tip:{value:new T.Color(o.tip||'#7db8ff')},hot:{value:new T.Color(o.hot||'#ff8a3c')},grain:{value:o.grain||.5}};
 const m=new T.Mesh(new T.BoxGeometry(size.x,size.y,size.z).translate(mid.x,mid.y,mid.z),new T.ShaderMaterial({uniforms:u,side:T.BackSide,transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,
  vertexShader:'varying vec3 q,cam;void main(){q=position;cam=(inverse(modelViewMatrix)*vec4(0.,0.,0.,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`uniform sampler2D cloud;uniform vec3 lo,hi,core,gas,tip,hot;uniform float rigT,R,pipe,haze,heat,grain;varying vec3 q,cam;
  float puff(vec3 p){return texture2D(cloud,p.xz*.09+vec2(p.y*.13,rigT*.02)).b*.6+texture2D(cloud,p.xy*.17+vec2(.3+p.z*.11,-rigT*.03)).b*.4;}
  vec3 ember(float k){return mix(vec3(.42,.028,.002),mix(vec3(1.05,.2,.012),vec3(1.7,.85,.19),smoothstep(.5,1.,k)),smoothstep(0.,.55,k));}
  void main(){
   vec3 d=normalize(q-cam),iv=1./d,a=(lo-cam)*iv,b=(hi-cam)*iv,mn=min(a,b),mx=max(a,b);float s0=max(0.,max(mn.x,max(mn.y,mn.z))),s1=min(mx.x,min(mx.y,mx.z));
   if(pipe>0.){vec2 o=cam.yz-core.yz,e=d.yz;float A=dot(e,e),B=dot(o,e),C=dot(o,o)-pipe*pipe,D=B*B-A*C;if(D<0.)discard;D=sqrt(D);s0=max(s0,(-B-D)/A);s1=min(s1,(-B+D)/A);}
   if(s1<=s0)discard;
   float len=s1-s0,gone=0.,see=1.;vec3 e=vec3(0.);
   if(R>.01){vec3 o=cam-core;float B=dot(o,d);
    if(pipe>0.){float C=dot(o,o)-R*R,D=B*B-C,t=(core.x+R*.75-cam.x)*iv.x;gone=d.x>0.?clamp(t-s0,0.,len):clamp(s1-t,0.,len);
     if(D>0.){D=sqrt(D);for(int i=0;i<2;i++){float t=i==0?-B-D:-B+D;if(t<s0||t>s1)continue;vec3 p=cam+d*t,n=(p-core)/R;if(n.x<.15)continue;float f=smoothstep(.34,.68,puff(p*grain*2.3+vec3(0.,-rigT*.12,0.))),g=.17/max(.17,abs(dot(n,d))),k=smoothstep(.1,.5,n.x)*1.3;e+=(tip*(.25+.5*g)+hot*f*(.3+.9*g))*k;}}
     vec3 w=cam+d*(s0+s1)*.5;float ash=smoothstep(.3,.7,puff(w*grain*3.1+vec3(0.,-rigT*.2,0.)));e+=hot*smoothstep(-.02,.03,core.x+R*.6-w.x)*exp(-max(0.,core.x+R*.6-w.x)*7.)*len*(3.+5.*ash);}
    else{vec3 by=o-d*B;float near=length(by);vec3 way=by/max(near,1e-4);
     float rag=R*(1.+.3*smoothstep(.3,.95,near/R)*(puff(way*2.6+vec3(0.,-rigT*.25,0.))-.5)),D=rag*rag-near*near;
     if(D>0.){D=sqrt(D);float a0=max(s0,-B-D),a1=min(s1,-B+D);if(a1>a0){gone=a1-a0;float dt=gone/10.;
      for(int i=0;i<10;i++){vec3 p=cam+d*(a0+dt*(float(i)+.5));float r=length(p-core)/rag,n=puff(p*3.4+vec3(0.,-rigT*.9,0.)),k=smoothstep(.36,.74,n+.16*(1.-r)),den=1.-exp(-dt*(.8+15.*k));e+=see*den*ember(k);see*=1.-den;}}
      float rim=smoothstep(.5,.0,D/rag)*step(s0,-B)*step(-B,s1);e+=tip*rim*.85*see+tip*.05;}}}
   vec3 h=cam+d*(s0+len*.5);float al=1.-exp(-haze*(len-gone)*(.55+.9*puff(h*grain))),fa=(1.-see)*heat;
   gl_FragColor=vec4(gas*(.3+.75*puff(h*grain*1.7))*al*(1.-fa)+e*heat,1.-(1.-al)*(1.-fa));
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
  }`}));m.userData={keep:true,flow:true,ghost:true,loose:true,shell:true};m.raycast=()=>{};m.renderOrder=6;m.frustumCulled=false;
 m.set=v=>{for(const k of ['R','haze','heat'])if(v[k]!==undefined)u[k].value=v[k];if(v.x!==undefined)u.core.value.x=v.x;if(v.y!==undefined)u.core.value.y=v.y;m.visible=u.haze.value>.0005||u.heat.value>.01;return m};return m.set({})};

/* ---------- prints ---------- */
/** A print you can change: m is the material, set(...) draws it again. */
const live=(w,h,draw,o)=>{let v=[],last;const m=Rig.print(w,h,(g,w2,h2)=>draw(g,w2,h2,...v),o);return{m,set(...n){const k=n.join('|');if(k===last)return;last=k;v=n;m.userData.redraw()}}};
P.benchTag=(big,small,c='#14181b',ink='#fff')=>Rig.print(900,300,(g,w,h)=>{g.fillStyle=c;g.fillRect(0,0,w,h);g.strokeStyle='rgba(255,255,255,.35)';g.lineWidth=6;g.strokeRect(16,16,w-32,h-32);g.fillStyle=ink;g.textAlign='center';font(g,116,800);g.fillText(big,w/2,134,w-70);font(g,112,900);g.fillText(small,w/2,254,w-70);g.textAlign='left'},{roughness:.4});
/** A gauge face. 0 to 200 psig runs three quarters of the way around. */
const SWEEP=1.5*PI,at=p=>-.75*PI+SWEEP*p/200;   // clockwise from straight up
P.bigFace=()=>Rig.print(1400,1400,(g,w)=>{const c=w/2,ln=(a,r0,r1,wd,col)=>{g.strokeStyle=col;g.lineWidth=wd;g.beginPath();g.moveTo(c+Math.sin(a)*r0*c,c-Math.cos(a)*r0*c);g.lineTo(c+Math.sin(a)*r1*c,c-Math.cos(a)*r1*c);g.stroke()};g.fillStyle='#f5f5f0';g.fillRect(0,0,w,w);
 g.strokeStyle='#15181b';g.lineWidth=7;g.beginPath();g.arc(c,c,.955*c,-PI/2+at(0),-PI/2+at(200));g.stroke();for(let p=0;p<=200;p+=2)ln(at(p),p%10?.915:p%20?.89:.87,.955,p%10?3.5:p%20?7:10,'#15181b');g.fillStyle='#15181b';g.textAlign='center';g.textBaseline='middle';font(g,66,800);for(let p=0;p<=200;p+=20)g.fillText(p,c+Math.sin(at(p))*.795*c,c-Math.cos(at(p))*.795*c);
 font(g,50,900);g.fillText('psig',c,c+.8*c);g.textBaseline='alphabetic';g.textAlign='left'},{roughness:.55});
/** One refrigerant's boiling points, on a ring of their own. r0 and r1 are shares of the face. */
P.scaleRing=(name,color,r0,r1)=>Rig.print(1200,1200,(g,w)=>{const c=w/2,k=c/r1,ro=c,ri=r0*k;g.clearRect(0,0,w,w);g.fillStyle=color;g.beginPath();g.arc(c,c,ro-1,0,2*PI);g.closePath();g.moveTo(c+ri,c);g.arc(c,c,ri,0,2*PI);g.fill('evenodd');g.fillStyle='#fff';g.strokeStyle='#fff';const wide=ro-ri;
 // A line for every degree and a number every five. The numbers shrink on the inner rings, where they stand closer together.
 const v=VAP[name],small=Math.min(wide*.46,(ri+wide*.36)*.175);for(let t=32;t<=60;t++){const i=Math.min(13,(t-32)>>1),a=at(mix(v[i],v[i+1],(t-32)/2-i)),big=t%5===0,r=ro-wide*(big?.3:.17);g.lineWidth=big?8:3.5;g.beginPath();g.moveTo(c+Math.sin(a)*(ro-4),c-Math.cos(a)*(ro-4));g.lineTo(c+Math.sin(a)*r,c-Math.cos(a)*r);g.stroke();if(big){font(g,small,800);g.textAlign='center';g.textBaseline='middle';g.fillText(t,c+Math.sin(a)*(ri+wide*.36),c-Math.cos(a)*(ri+wide*.36))}}
 font(g,wide*.6,900);const s=name+'  °F',step=wide*.43/(ri+wide*.5);[...s].forEach((ch,i)=>{const a=-1.42+(i-(s.length-1)/2)*step;g.save();g.translate(c+Math.sin(a)*(ri+wide*.5),c-Math.cos(a)*(ri+wide*.5));g.rotate(a);g.fillText(ch,0,2);g.restore()});g.textBaseline='alphabetic';g.textAlign='left'},{transparent:true,roughness:.5});
P.serviceOnly=()=>Rig.print(1000,420,(g,w,h)=>{g.fillStyle='#ffd21f';g.fillRect(0,0,w,h);g.strokeStyle='#14181b';g.lineWidth=16;g.strokeRect(20,20,w-40,h-40);g.fillStyle='#14181b';g.textAlign='center';font(g,92,900);['FOR SERVICING','EXISTING EQUIPMENT','ONLY'].forEach((t,i)=>g.fillText(t,w/2,136+i*104,w-110));g.textAlign='left'},{roughness:.55});

/* ---------- the pieces ---------- */
const bench=()=>Rig.gear((k,part)=>{const p=part('shopBench'),ST=['powder',{color:'#2a3238',rough:.55}];p.box(['block',{color:'#c89d68'}],176,2.2,28,0,TOP-1.1,0,{r:.25});p.box(['wood',{color:'#a77b48'}],176,3.2,1.2,0,TOP-3.2,13.1,{r:.15});p.box(['wood',{color:'#a77b48'}],176,3.2,1.2,0,TOP-3.2,-13.1,{r:.15});
 for(const x of [-84,-28,28,84]){for(const z of [-11.4,11.4]){p.box(ST,2.4,TOP-2.4,2.4,x,(TOP-2.4)/2,z,{r:.2});p.cyl('rubber',1.7,.7,x,.35,z,{seg:20})}p.box(ST,2,2,20.6,x,8.6,0,{r:.2});p.box(ST,2,2,20.6,x,TOP-5,0,{r:.2})}p.box(['wood',{color:'#8f7550'}],170,.9,22,0,10.1,0,{r:.1});return{}});

/** Three towers. Each block is 100 on the warming scale, so R-410A needs 21 of them. */
const towers=()=>{const S=5.4,H=1.42,GAP=.1,rows=[['R-410A','tower410',-8.4],['R-32','tower32',0],['R-454B','tower454',8.4]],cool=new T.Color('#6fb7c9'),bad=new T.Color('#d2342b'),all=[];
 const g=Rig.gear((k,part)=>{const refs={};for(const [name,id,x] of rows){const t=part(id,x,TOP,0),n=GWP[name]/100,full=Math.floor(n),geo=form.box(S,H,S,.22,3);t.group.userData.eye=[0,Math.min(20,n*H*.6),3];t.box(BLK,7,.8,7.4,0,.4,0,{r:.18});t.print(P.benchTag(name,GWP[name].toLocaleString('en-US')),6.6,2.2,0,1.5,4.42,[-.599,0,0]);t.add(form.plate([[3.4,.05],[5.32,.05],[3.4,2.86]],6.8,{bevel:.03}),BLK,0,0,0,[0,-PI/2,0]);
   const m=t.many(['gloss',{color:'#ffffff',rough:.3}],geo,Array.from({length:full+1},(_,i)=>{const s=i<full?1:n-full;return[0,.8+i*(H+GAP)+H*s/2+.04,0,0,0,0,1,Math.max(.02,s),1]}));for(let i=0;i<=full;i++)m.setColorAt(i,cool);m.userData.keep=true;m.frustumCulled=false;all.push({m,n,full})}
  // The limit: a sheet of light that rides on a post
  const post=part('limitPost',-14.6,TOP,-2.6);post.cyl(BLK,1.9,.7,0,.35,0,{bevel:.12});post.cyl('chrome',.32,42,0,21.4,0,{bevel:.1});post.ball('chrome',.55,0,42.6,0,{seg:20});
  const L=part('limitSheet',0,TOP,0);L.group.userData.keep=true;refs.sheet=L.group;const glow=o=>new T.MeshBasicMaterial({color:'#4fe3ff',transparent:true,opacity:o,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending});const f=L.add(new T.PlaneGeometry(29,9.6),glow(.24),-.6,0,0,[-PI/2,0,0]);f.renderOrder=4;f.castShadow=false;for(const [w,d,x,z] of [[29,.12,-.6,4.8],[29,.12,-.6,-4.8],[.12,9.6,-15.1,0],[.12,9.6,13.9,0]]){const e=L.add(new T.BoxGeometry(w,.12,d),glow(.9),x,0,z);e.renderOrder=4;e.castShadow=false}
  L.box(BLK,1.9,1.5,1.9,-14.6,0,-2.6,{r:.25});L.cyl('chrome',.36,.9,-14.6,0,-1.4,{axis:'z'});refs.flag=live(700,300,(g2,w,h,n)=>{g2.fillStyle='#0c1c26';g2.fillRect(0,0,w,h);g2.strokeStyle='#4fe3ff';g2.lineWidth=12;g2.strokeRect(10,10,w-20,h-20);g2.fillStyle='#bfefff';g2.textAlign='center';font(g2,66,800);g2.fillText('LIMIT',w/2,96);g2.fillStyle='#fff';font(g2,150,900);g2.fillText(n||'',w/2,238);g2.textAlign='left'},{lit:false,toneMapped:false});L.print(refs.flag.m,7.6,3.26,-15.2,2.5,4.9);return refs});
 const R=g.userData.refs;let last=null;g.userData.set=(limit,stack=1)=>{g.visible=stack>0;const up=Math.ceil(stack*22);for(const a of all)a.m.count=Math.min(a.full+1,up);R.sheet.position.y=(TOP+.84+limit/100*(H+GAP));R.flag.set(Math.round(limit).toLocaleString('en-US'));if(limit===last)return;last=limit;for(const {m,n,full} of all){const over=n*100>limit;for(let i=0;i<=full;i++)m.setColorAt(i,over?bad:cool);m.instanceColor.needsUpdate=true}};g.userData.set(2500);return g};

/** A clear box with a spark in the middle and refrigerant let in a little at a time. */
const sparkBox=()=>{const W=19,HH=13,D=12,y0=TOP+3.1,cy=y0+5.2;let bolt,glow;const g=Rig.gear((k,part)=>{const b=part('sparkBox'),refs={};b.group.userData.eye=[0,cy,6];b.box(['wood',{color:'#4a2f1f'}],W+2.4,3,D+2.4,0,TOP+1.5,0,{r:.3});b.box(BLK,W+1,.3,D+1,0,y0-.05,0,{r:.08});
  const pane=['glass',{clear:.06,rough:.02}];for(const z of [-1,1])b.box(pane,W,HH,.18,0,y0+HH/2,z*D/2,{r:.03,s:1});for(const x of [-1,1])b.box(pane,.18,HH,D,x*W/2,y0+HH/2,0,{r:.03,s:1});b.box(pane,W,.18,D,0,y0+HH,0,{r:.03,s:1});
  for(const x of [-1,1])for(const z of [-1,1]){b.cyl(BR,.3,HH+.3,x*W/2,y0+HH/2,z*D/2,{seg:20});b.ball(BR,.46,x*W/2,y0+HH+.2,z*D/2,{seg:18})}for(const z of [-1,1])b.cyl(BR,.2,W,0,y0+HH+.05,z*D/2,{axis:'x',seg:14});for(const x of [-1,1])b.cyl(BR,.2,D,x*W/2,y0+HH+.05,0,{axis:'z',seg:14});
  const e=part('igniter');for(const s of [-1,1]){e.lathe(['enamel',{color:'#eef0ea',rough:.25}],[[0,1.7],[.34,1.7,.1],[.5,1.2,.1],[.38,.95,.1],[.52,.7,.1],[.4,.45,.1],[.55,.2,.1],[.55,-1.2,.05],[0,-1.2]],s*(W/2-.9),cy,0,{axis:'x',seg:24}).scale.x=s<0?1:-1;e.cyl('steel',.13,W/2-2.6,s*(W/4+.55),cy,0,{axis:'x',seg:14});e.ball('steel',.3,s*.62,cy,0,{seg:18});e.cyl(BR,.36,.8,s*(W/2+.5),cy,0,{axis:'x',seg:20})}
  // Gas comes in low at the back through a brass valve
  b.cyl(BR,.3,2,-W/2+2.4,y0+1.1,-D/2-1,{axis:'z'});b.cyl(BR,.62,1.1,-W/2+2.4,y0+1.1,-D/2-1.7,{});b.cyl(['plastic',{color:'#c5281f'}],.95,.34,-W/2+2.4,y0+2,-D/2-1.7,{seg:10,bevel:.1});
  refs.show=live(900,230,(g2,w,h,n,hot)=>{g2.fillStyle='#05090b';g2.fillRect(0,0,w,h);g2.fillStyle='#8fb4bd';font(g2,46,700);g2.fillText('R-454B IN THE AIR',34,68);g2.fillStyle=hot==='1'?'#ff8a3c':'#7fe9ff';g2.font='700 132px "DM Mono",Menlo,Consolas,monospace';g2.fillText(n||'',34,194);font(g2,60,800);g2.fillText('% by volume',430,186)},{lit:false,toneMapped:false});b.print(refs.show.m,8.2,2.1,0,TOP+1.55,D/2+1.22);return refs});
 const F=fire([-W/24+.012,y0/12+.01,-D/24+.012],[W/24-.012,(y0+HH)/12-.012,D/24-.012],{core:[0,cy/12,0],grain:1});g.add(F);
 const line=new T.BufferGeometry();line.setAttribute('position',new T.BufferAttribute(new Float32Array(9*3),3));bolt=new T.Line(line,new T.LineBasicMaterial({color:'#e9f4ff',transparent:true,blending:T.AdditiveBlending}));bolt.position.set(0,cy/12,0);bolt.frustumCulled=false;bolt.raycast=()=>{};bolt.userData={keep:true,flow:true,ghost:true,loose:true};
 glow=new T.Mesh(new T.SphereGeometry(.085,18,12),new T.MeshBasicMaterial({color:'#9cc6ff',transparent:true,opacity:.5,blending:T.AdditiveBlending,depthWrite:false}));glow.position.set(0,cy/12,0);glow.raycast=()=>{};glow.userData={keep:true,flow:true,ghost:true,loose:true};g.add(bolt,glow);
 const rnd=Rig.rng(5);g.userData.spark=on=>{const a=line.attributes.position;for(let i=0;i<9;i++){const t=i/8,w=Math.sin(t*PI)*.03;a.setXYZ(i,mix(-.032,.032,t),(rnd()-.5)*w*2,(rnd()-.5)*w*2)}a.needsUpdate=true;bolt.visible=glow.visible=on;glow.scale.setScalar(.7+rnd()*.6)};
 const R=g.userData.refs;g.userData.set=(share,inches)=>{const spent=clamp((inches-11)/3,0,1);R.show.set(share.toFixed(1),share>=11.5?'1':'0');F.set({haze:share*.034*(1-spent),R:inches/12,y:(cy+inches*.18)/12,heat:inches>.05?1-clamp((inches-10.5)/3.5,0,1):0})};g.userData.set(0,0);return g};

/** Four tubes of gas, lit at the left end. The flames run at the speed measured in the lab. */
const tubes=()=>{const r=1.25,rows=[['propane','tubePropane','PROPANE','A3','#a3201c'],['32','tube32','R-32','A2L','#23566b'],['454','tube454','R-454B','A2L','#23566b'],['410','tube410','R-410A','A1','#2d5a3c']],F={};
 const g=Rig.gear((k,part)=>{const s=part('tubeRack');for(const x of [-10.9,10.9]){s.box(BLK,1.5,19.6,3.4,x,TOP+9.8,0,{r:.25});s.box(BLK,2.6,.8,7,x,TOP+.4,0,{r:.2})}
  rows.forEach(([id,name,a,b,c],i)=>{const t=part(name,0,TOP+17.2-i*4.5,0);t.group.userData.eye=[0,0,2];t.add(form.sleeve(r,RUN+.6,.09,{seg:48}),['glass',{clear:.07,rough:.02}],0,0,0,'x');for(const x of [-1,1]){t.lathe(BR,[[0,.6],[1.45,.6,.12],[1.55,.4,.1],[1.55,-.5,.08],[0,-.5]],x*(RUN/2+.35),0,0,{axis:'x',seg:40})}t.cyl(BR,.22,1.2,RUN/2-1,r+.5,0,{seg:16});t.ball(BR,.34,RUN/2-1,r+1.1,0,{seg:16});t.cyl('steel',.09,.9,-RUN/2+.9,r+.3,0,{seg:12});t.cyl(['enamel',{color:'#eef0ea'}],.24,.6,-RUN/2+.9,r+.6,0,{seg:18});t.print(P.benchTag(a,b,c),7.5,2.5,-15.9,0,.62);t.box(BLK,7.8,2.8,.7,-15.9,0,.2,{r:.1});t.cyl(BLK,.3,2.4,-11.2,0,.1,{axis:'x'})});return{}});
 rows.forEach(([id],i)=>{const y=(TOP+17.2-i*4.5)/12,q=r/12-.009;F[id]=g.add(fire([-RUN/24,y-q,-q],[RUN/24,y+q,q],{core:[0,y,0],pipe:q,grain:2.2}))&&g.children.at(-1)});
 g.userData.set=sec=>{for(const [id] of rows){const d=sec<0?0:Math.min(RUN+3,SPEED[id]*sec),R=(r*1.12)/12,lit=sec>=0&&d>0,out=clamp((d-RUN)/2.4,0,1);F[id].set({haze:lit&&d>RUN?0:1.5,R:lit?R:0,x:(-RUN/2+d)/12-R,heat:lit?1-out:0})}};g.userData.set(-1);return g};

/** A gauge big enough to read across the shop. Three rings turn the same pressure into three boiling points. */
const gauge=()=>{const R=7.4,y=TOP+11.4,g=Rig.gear((k,part)=>{const b=part('bigGauge'),refs={rings:{}};b.group.userData.eye=[0,y,2];b.lathe(BLK,[[0,1.1],[4.6,1.1,.2],[5,.8,.2],[5,0],[0,0]],0,TOP,0,{seg:56});b.cyl('chrome',.55,4,0,TOP+2.9,-.5);b.lathe('chrome',[[R-.05,1.05],[R+.25,1.3,.12],[R+.62,1,.2],[R+.62,-.9,.3],[0,-.9]],0,y,0,{axis:'z',seg:96});b.cyl(BR,.5,2.2,0,y-R-1.2,0);
   b.add(new T.CircleGeometry(R,96),P.bigFace(),0,y,.3).castShadow=false;for(const [n,id,c,r0,r1] of [['R-454B','scale454','#1f7a4c',.55,.71],['R-32','scale32','#1d6f93',.385,.545],['R-410A','scale410','#a34a66',.22,.38]]){const q=part(id,0,y,.36);q.group.userData.keep=true;const m=q.add(new T.RingGeometry(r0*R,r1*R,96),P.scaleRing(n,c,r0,r1),0,0,0);m.castShadow=false;refs.rings[id]=m.material}
   const n=b.at(0,y,.62);n.group.userData.keep=true;n.add(form.plate([[-.13,-1.5],[.13,-1.5],[.045,R*.9],[-.045,R*.9]],.06,{bevel:0}),['gloss',{color:'#d3122b'}],0,0,0);n.cyl('chrome',.55,.34,0,0,.08,{axis:'z',bevel:.08});refs.needle=n.group;const gl=b.add(new T.CircleGeometry(R,72),['glass',{clear:.07,rough:.02}],0,y,1.02);gl.castShadow=false;gl.raycast=()=>{};return refs}),f=g.userData.refs;
 g.userData.set=p=>{f.needle.rotation.z=-at(p)};g.userData.only=id=>{for(const k in f.rings){f.rings[k].opacity=!id||k===id?1:.24}};g.userData.port=[0,(y-R-2.4)/12,0];g.userData.set(0);return g};

/* ---------- the bench ---------- */
G.a2lBench=(o={})=>{
 const group=new T.Group(),D={x:{unit:-6.15,gauge:-4.55,tower:-2.55,a2l:-.62,a1:.62,box:2.6,tubes:6.05,old:9.75}},put=(m,x,y=0,z=0,turn=0)=>{m.position.set(x,y,z);m.rotation.y=turn;group.add(m);return m},H=TOP/12;
 const st={limit:2500,stack:1,share:0,fire:0,spark:0,race:-1,psig:0,tilt:0,full:.78,lift:0,fullB:.78,nut:0,hose:0},B={group,state:st,at:D.x,top:H};let seen={...st},rig=null,job=0;
 put(bench(),.3);const tw=put(towers(),D.x.tower),bx=put(sparkBox(),D.x.box),tb=put(tubes(),D.x.tubes),ga=put(gauge(),D.x.gauge),A=put(G.gasCylinder({a2l:true}),D.x.a2l,H,.1),C=put(G.gasCylinder({a2l:false}),D.x.a1,H,.1);
 const un=put(G.a2lPlate({big:true}),D.x.unit,H,-.2,.3),old=put(G.outdoor(),D.x.old,0,.3,-.42),nut=G.hoseNut({left:true,tail:[[0,0,1.4],[0,0,3.2],[.4,-5.5,4.8],[1.6,-13.9,5.4],[7,-14.1,7.6]]});A.userData.mount(nut);
 // The gauge is hooked to the red port: a blue hose from the port to a fitting low on the gauge's stem
 const link=Rig.gear(k=>{const c=Math.cos(.3),s=Math.sin(.3),out=(x,y,z)=>[D.x.unit*12+x*c+z*s,TOP+y,-2.4-x*s+z*c],e=[D.x.gauge*12,TOP+3.2,-.5],P0=out(5.6,6.9,3.3),N=out(5.6,6.9,4.6);
  k.cyl(BR,.44,1.1,e[0],e[1],e[2]+.9,{axis:'z',seg:20});k.cyl(BR,.52,.6,e[0],e[1],e[2]+1.9,{axis:'z',seg:6});k.cyl(BR,.46,1.2,...out(5.6,6.9,3.7),{rot:[PI/2,0,-.3],seg:18});
  k.wire(['rubber',{color:'#2467c9',rough:.5}],[P0,N,out(6.3,5.4,6.4),out(9,1.4,7.6),[e[0]-3.4,TOP+.35,8],[e[0]-.3,TOP+.8,6.6],[e[0],e[1]-.4,e[2]+4],[e[0],e[1],e[2]+2.1]],.21,{steps:120,seg:12})});group.add(link);
 // An old cabinet has faded; its replacement has not
 const NEW=Rig.skin('paint',{color:'#b9beba'}),WORN=Rig.skin('paint',{color:'#a2967a',rough:.78}),wear=on=>old.traverse(m=>{if(m.isMesh&&(m.material===NEW||m.material===WORN))m.material=on?WORN:NEW});wear(true);
 // The sticker on a replacement condenser, on its front panel
 const tag=new T.Mesh(new T.PlaneGeometry(.92,.386),P.serviceOnly());tag.position.set(.66,1.02,1.475);tag.scale.setScalar(.82);tag.visible=false;tag.userData={keep:true,loose:true};old.add(tag);
 // Pressure leaving a cylinder
 const puff=(x)=>{const p=Rig.puff({at:[x-.19,H+1.17,.16],n:44,rise:1.15,wide:.42,size:.12,color:'#cfe9f4',alpha:.5,life:1.1});group.add(p);p.visible=false;return p},pa=puff(D.x.a2l),pb=puff(D.x.a1);
 // With clear steel the printed labels turn thin too, so they no longer hide the liquid behind them
 const words=[];for(const g of [A,C])g.traverse(m=>{if(m.isMesh&&/Label$/.test(m.parent?.userData.part||m.userData.part||'')){const t=m.material.clone();t.transparent=true;t.opacity=.24;t.depthWrite=false;words.push([m,m.material,t])}});
 Object.assign(B,{A,C,nut,old,tag,wear,unit:un,gauge:ga,puffs:[pa,pb],clear(on,ms=700){for(const [m,solid,thin] of words)m.material=on?thin:solid;return rig.glass(['a2lCylinder','a1Cylinder'],on,ms)},only:id=>ga.userData.only(id)});
 function show(s){seen=s;tw.userData.set(s.limit,s.stack);bx.userData.set(s.share,s.fire);tb.userData.set(s.race);ga.userData.set(s.psig);A.userData.set({tilt:s.tilt,full:s.full,lift:s.lift});C.userData.set({full:s.fullB});nut.visible=!!s.hose;nut.userData.set(Math.max(0,s.nut));if(s.nut<0)nut.userData.refs.nut.rotation.z=s.nut*PI*6;B.shown=s}
 /** Change how things stand. Numbers glide. */
 B.set=(v={},ms=0)=>{const from={...seen};Object.assign(st,v);const id=++job;if(!rig||ms<=0){show({...st});rig?.shade();return Promise.resolve()}return rig.go(ms,t=>{if(id!==job)return;const s={...st};for(const k in v)if(typeof v[k]==='number')s[k]=mix(from[k],st[k],t);show(s)})};
 B.attach=r=>{rig=r;let beat=0;r.tick(dt=>{beat+=dt;if(beat>.07){beat=0;bx.userData.spark(!!st.spark)}});bx.userData.spark(!!st.spark);B.set({});return B};
 return B};

Object.assign(Rig.PARTS=Rig.PARTS||{},{
 shopBench:['Bench','Everything in this lesson sits on it.'],tower410:['R-410A tower','21 blocks. Each one stands for 100 on the warming scale.'],tower32:['R-32 tower','7 blocks, the top one cut down. 675 on the warming scale.'],tower454:['R-454B tower','5 blocks, the top one cut down. 465 on the warming scale.'],limitPost:['Limit post','Holds the sheet of light that marks the limit.'],limitSheet:['The limit','New home air conditioners have to stay under it.'],
 sparkBox:['Test box','Clear sides, a spark in the middle and a valve to let gas in.'],igniter:['Spark','It jumps between two steel balls.'],tubeRack:['Tube rack','Four gases, lit at the left end.'],tubePropane:['Propane, R-290','Class A3, higher flammability.'],tube32:['R-32 tube','Class A2L.'],tube454:['R-454B tube','Class A2L.'],tube410:['R-410A tube','Class A1. No flame in the standard test.'],
 bigGauge:['Suction gauge','The outer numbers are pressure. Each ring turns it into a boiling point.'],scale454:['R-454B scale','Boiling points for R-454B vapor.'],scale32:['R-32 scale','Boiling points for R-32.'],scale410:['R-410A scale','Boiling points for R-410A.']});
})();
