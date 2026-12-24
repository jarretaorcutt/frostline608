/* Rig gear: a small utility room, cut open, where a leak can settle and a blower can mix it away.
   const s=Rig.Gear.leakRoom();  rig.add(s.group);  s.attach(rig);
   s.set({leak:1,blow:1,mix:1},900);      change how things stand. Numbers glide there over that many milliseconds.
     wide    feet across, 10 to 20. The room is always 15 feet deep, with an 8 foot ceiling. One floor tile is one square foot.
     lb      charge in the system.   leak  how much of it is out, 0 to 1.   mix  0 lies on the floor, 1 is even through the room.
     blow    blower, 0 or 1.   comp  compressor, 0 or 1.   door  0 shut, 1 open.   vent  share carried outside.   gas  1 burner lit, 0 shut off and out.
     board   'ok', 'leak' or 'fault'.   press, plug  the test button and the sensor plug, 0 to 1.
     ext     extinguisher, 0 on the wall, 1 by the work.   wand  leak detector, 0 not here, 1 on the lid of a toolbox at [-1.5,0,2.6] turned -.35, 2 on the floor below the old joint.
   s.now holds floor and head: how much of the burning level there is at your ankles and at your head.
   s.open(true) takes the covers off.   s.xray(true) turns the cabinet to glass.   s.breeze(true) shows the air.
   Rig.leakShare(...) is the arithmetic alone. Rig.haze(...) is the gas you can see. Real refrigerant is invisible.
   Needs flow, gear/outdoor, gear/indoor, gear/tools and gear/a2l. */
(function(){
'use strict';
const T=THREE,Rig=window.Rig,PI=Math.PI,{form,V}=Rig,G=Rig.Gear||(Rig.Gear={}),P=Rig.prints||(Rig.prints={}),H=G.bits||(G.bits={}),clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),mix=(a,b,t)=>a+(b-a)*t;

/* ---------- the arithmetic ---------- */
/** Lower flammability limits in pounds per cubic foot, from the same figures the room calculator uses. The standard counts the first 7.2 feet of height, 2.2 meters. */
const LOW={'R-454B':.296*.0624280,'R-32':.306*.0624280},TALL=2.2*3.28084;
Rig.leakShare=({lb=8,sqft=180,leak=1,mix:m=0,vent=0,gas='R-454B',lay=1.5}={})=>{const g=lb*leak*(1-vent),flat=g/(sqft*lay)/LOW[gas]*100,even=g/(sqft*TALL)/LOW[gas]*100,need=lb/(.5*LOW[gas]*TALL);return{floor:mix(flat,even,m),head:even*m,flat,even,need,fits:sqft>=need}};

/* ---------- gas you can see ---------- */
/* A stack of see-through sheets that always face you. Whatever stands in the room hides the sheets behind it, so the gas wraps around things as it should.
   Each sheet speaks for the slice of room just behind it. The slice is trimmed to the walls and floor, and the settled layer is added up exactly through it, so no seams show where a sheet meets the floor. */
Rig.haze=(o={})=>{
 const n=o.n||46,g=new T.InstancedBufferGeometry(),lo=V(...o.lo),hi=V(...o.hi);g.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));g.setIndex([0,1,2,0,2,3]);const slot=new T.InstancedBufferAttribute(new Float32Array(n),1);g.setAttribute('slot',slot);
 const u={rigT:Rig.clock,cloud:{value:Rig.noise()[0]},lo:{value:lo},hi:{value:hi},src:{value:V(...(o.src||[0,1,0]))},leak:{value:0},mixd:{value:0},vent:{value:0},peak:{value:1.6},even:{value:.33},stir:{value:0},gap:{value:1},thin:{value:new T.Color(o.thin||'#7f6cff')},rich:{value:new T.Color(o.rich||'#ff5a1f')},a:{value:o.alpha??1}};
 const m=new T.Mesh(g,new T.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,side:T.DoubleSide,
  vertexShader:`attribute float slot;uniform vec3 lo,hi;varying vec3 q,cam,e;void main(){vec3 mid=(lo+hi)*.5;float R=length(hi-lo)*.5;vec4 c=modelViewMatrix*vec4(mid,1.);float z=c.z+(slot*2.-1.)*R;vec4 v=vec4(c.xy+position.xy*R*1.05,z,1.);mat4 back=inverse(modelViewMatrix);q=(back*v).xyz;cam=(back*vec4(0.,0.,0.,1.)).xyz;e=v.xyz;gl_Position=z>-.12?vec4(2.,2.,2.,1.):projectionMatrix*v;}`,
  fragmentShader:`uniform sampler2D cloud;uniform float rigT,leak,mixd,vent,peak,even,stir,gap,a;uniform vec3 lo,hi,src,thin,rich;varying vec3 q,cam,e;
  float puffs(vec3 p){return texture2D(cloud,p.xz*.052+vec2(p.y*.09,0.)).b*.55+texture2D(cloud,vec2(p.x+p.z*.7,p.y*1.3)*.083+vec2(.4)).b*.45;}
  const float W=.2;float sum(float y,float top){return -W*log(1.+exp((top-y)/W));}
  void main(){
   vec3 dir=normalize(q-cam),iv=1./dir,f0=(lo-q)*iv,f1=(hi-q)*iv,mn=min(f0,f1),mx=max(f0,f1);
   float s0=max(0.,max(mn.x,max(mn.y,mn.z))),s1=min(gap*length(e)/-e.z,min(mx.x,min(mx.y,mx.z)));if(s1<=s0)discard;
   vec3 p0=q+dir*s0,p1=q+dir*s1,p=(p0+p1)*.5;float len=s1-s0,t=rigT,go=mix(.22,1.4,stir);
   vec3 curl=vec3(sin(p.z*.9+t*.31*go),0.,cos(p.x*.8-t*.27*go))*.55;float n=puffs(p+curl+vec3(t*.21,-t*.05,t*.13)*go)*.6+puffs(p*2.1+curl*1.6+vec3(-t*.17,t*.09,t*.24)*go+3.)*.4,wisp=smoothstep(.3,.7,n);
   float d=length(p.xz-src.xz)+(n-.5)*3.4,reach=mix(.4,19.,sqrt(clamp(leak,0.,1.)))*step(.001,leak),top=mix(.4,1.35,smoothstep(0.,.8,leak))*(.72+.56*n);
   float deep=abs(dir.y)>.02?abs((sum(p1.y,top)-sum(p0.y,top))/dir.y):len/(1.+exp((p.y-top)/W));deep*=smoothstep(reach+.9,reach-1.6,d);
   vec2 h=p.xz-src.xz;float pour=exp(-dot(h,h)*1.1)*smoothstep(src.y+.5,src.y-.4,p.y)*step(.001,leak)*(1.-smoothstep(.3,1.,mixd))*min(1.,leak*2.5)*len;
   float low=max(deep*leak,pour)*peak,lot=mix(low,leak*even*(.62+.76*n)*len,mixd)*(1.-vent),level=mix(leak*peak,leak*even,mixd)*(1.-vent);
   lot*=mix(1.,.3+1.35*wisp,.85);   // thick and thin places, so it reads as gas and not as paint
   float al=1.-exp(-lot*mix(.3,.22,mixd)*a);if(al<.0008)discard;
   vec3 c=mix(thin,rich,smoothstep(.93,1.07,level+(n-.5)*.12));c*=.55+.75*wisp;   // the whole layer turns when the floor passes the burning level
   gl_FragColor=vec4(c,al*smoothstep(0.,1.3,min(p.x-lo.x,hi.z-p.z)+.25));
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
  }`}));
 m.userData={keep:true,flow:true,ghost:true,loose:true,shell:true};m.raycast=()=>{};m.frustumCulled=false;m.renderOrder=5;let sheets=0;
 const space=()=>{u.gap.value=hi.clone().sub(lo).length()/sheets};
 m.sheets=k=>{k=Math.min(n,k);if(k===sheets)return;sheets=k;for(let i=0;i<k;i++)slot.array[i]=(i+1)/k;slot.needsUpdate=true;g.instanceCount=k;space()};m.sheets(n);
 /** Close up, let more light through, or a camera inside the gas sees nothing but color. */
 m.thin=v=>{u.a.value=(o.alpha??1)*v};
 m.set=v=>{for(const k of ['leak','vent','peak','even','stir'])if(v[k]!==undefined)u[k].value=v[k];if(v.mix!==undefined)u.mixd.value=v.mix;if(v.lo)lo.set(...v.lo);if(v.hi)hi.set(...v.hi);if(v.lo||v.hi)space();m.visible=u.leak.value>.001;return m};return m.set({})};

/* ---------- labels ---------- */
const SANS='Inter,Arial,sans-serif';
P.heater=()=>Rig.print(500,640,(g,w,h)=>{g.fillStyle='#f4f5f2';g.fillRect(0,0,w,h);g.fillStyle='#f2b01e';g.fillRect(0,0,w,92);g.fillStyle='#111';g.font=`900 58px ${SANS}`;g.fillText('⚠ WARNING',34,66);['GAS WATER HEATER','Burner and pilot are','near the floor.','','Keep vapors that can','burn away from here.'].forEach((s,i)=>{g.font=`${i?600:800} ${i?35:38}px ${SANS}`;g.fillText(s,34,158+i*52)});g.fillStyle='#c7cbc7';g.fillRect(34,490,w-68,3);g.fillStyle='#333';g.font=`600 28px ${SANS}`;g.fillText('40 GAL   40,000 BTU/H',34,540);g.fillText('NATURAL GAS',34,582)},{roughness:.55});
P.exting=()=>Rig.print(520,560,(g,w,h)=>{g.fillStyle='#f3f3ef';g.fillRect(0,0,w,h);g.fillStyle='#b3151c';g.fillRect(0,0,w,120);g.fillStyle='#fff';g.font=`900 50px ${SANS}`;g.fillText('FIRE EXTINGUISHER',22,80,w-44);g.fillStyle='#111';g.font=`900 120px ${SANS}`;g.fillText('A B C',56,262);g.font=`700 40px ${SANS}`;g.fillText('DRY CHEMICAL  5 LB',42,336);g.font=`600 34px ${SANS}`;['1  Pull the pin','2  Aim low','3  Squeeze and sweep'].forEach((s,i)=>g.fillText(s,56,406+i*50))},{roughness:.5});
P.outside=()=>Rig.print(1400,560,(g,w,h)=>{const s=g.createLinearGradient(0,0,0,h);for(const [t,c] of [[0,'#9cc9ea'],[.5,'#e4f1f6'],[.56,'#a9bf8f'],[.72,'#6f9460'],[.86,'#7f9c6c'],[.88,'#c9c7bd'],[1,'#b8b5aa']])s.addColorStop(t,c);g.fillStyle=s;g.fillRect(0,0,w,h);const r=Rig.rng(6);g.filter='blur(9px)';for(let i=0;i<130;i++){g.fillStyle=['#4f7a48','#6b9257','#3f6a3f','#86a96c'][i%4];g.beginPath();g.arc(r()*w,h*(.5+r()*.13),14+r()*26,0,7);g.fill()}g.filter='none'},{roughness:1});

/* ---------- the room ---------- */
const WOOD=['wood',{color:'#d3ad76'}],PLY=['wood',{color:'#a98a5c'}],TRIM=['paint',{color:'#eef0ee',rough:.45}],WALL=['drywall',{color:'#bccac9'}],DUCT=['galv',{color:'#c3ccd0',rough:.5}],BLK=['plastic',{color:'#1a1d20',rough:.5}],PIPE=['castIron',{color:'#23272a'}];
const X1=72,ZB=-90,ZF=90,TOP=96,MAX=20,AX=50,AZ=-76,WX=-28,WZ=-76;   // inches: right wall, back wall, front edge, wall height, widest room in feet, air handler, water heater
const shell=()=>Rig.gear((k,part)=>{
 const r={};
 // Floor: a slab with one-foot tiles, so the area can be counted
 const fl=part('roomFloor'),at=[],tint=[],rnd=Rig.rng(21);r.slab=fl.box('concrete',12,3,180,0,-1.62,0,{r:.02,s:1});r.slab.userData.keep=true;
 for(let i=0;i<MAX;i++)for(let j=0;j<15;j++){at.push([X1-6-i*12,-.06,ZB+6+j*12]);tint.push(((i+j)%2?.8:1)*(.965+rnd()*.07))}
 r.tiles=fl.many(['gloss',{color:'#7e9396',rough:.46}],form.box(11.94,.12,11.94,.02,1),at);const c=new T.Color();tint.forEach((v,i)=>r.tiles.setColorAt(i,c.setRGB(v,v,v)));r.tiles.castShadow=false;
 // Walls in one-foot strips that overlap a little and have square edges, so nothing glints where they meet. The back wall grows to the left with the floor.
 const wl=part('roomWalls'),strip=Array.from({length:MAX},(_,i)=>X1-6-i*12);
 r.strips=[wl.many(WALL,new T.BoxGeometry(12.12,TOP,.5),strip.map(x=>[x,TOP/2,ZB-.25])),wl.many(TRIM,form.box(12.5,4,.55,.08,2),strip.map(x=>[x,2,ZB+.2])),wl.many(PLY,new T.BoxGeometry(12.12,TOP,.45),strip.map(x=>[x,TOP/2,ZB-4.2])),wl.many(WOOD,new T.BoxGeometry(12.12,3,3.4),strip.flatMap(x=>[[x,TOP-1.4,ZB-2.25],[x,1.5,ZB-2.25]]))];
 r.studs=wl.many(WOOD,form.box(1.5,TOP-6,3.4,.03,1),Array.from({length:15},(_,i)=>[X1-.8-i*16,TOP/2,ZB-2.25]));
 // Right wall, with a doorway to the outside
 const side=(z0,z1,y0,y1)=>{const d=z1-z0,z=(z0+z1)/2,h=y1-y0,y=(y0+y1)/2;wl.box(WALL,.5,h,d,X1+.25,y,z,{r:.01,s:1});wl.box(PLY,.45,h,d,X1+4.2,y,z,{r:.01,s:1});wl.box(WOOD,3.4,3,d,X1+2.25,y1-1.4,z,{r:.03,s:1});wl.box(WOOD,3.4,1.5,d,X1+2.25,y0+.75,z,{r:.03,s:1});for(const e of [z0+.75,z1-.75])wl.box(WOOD,3.4,h-4,1.5,X1+2.25,y,e,{r:.03,s:1});if(!y0)wl.box(TRIM,.55,4,d,X1-.2,2,z,{r:.08})};
 side(ZB-.4,29,0,TOP);side(67,ZF,0,TOP);side(29,67,81,TOP);for(let z=ZB+16;z<26;z+=16)wl.box(WOOD,3.4,TOP-4,1.5,X1+2.25,TOP/2,z,{r:.03,s:1});
 for(const z of [28.6,67.4])wl.box(TRIM,.7,83,2.4,X1-.3,41.5,z,{r:.12});wl.box(TRIM,.7,2.6,41.2,X1-.3,82.6,48,{r:.12});for(const z of [29.8,66.2])wl.box(TRIM,4.6,81,.8,X1+2.2,40.5,z,{r:.05});wl.box(TRIM,4.6,.8,37,X1+2.2,80.7,48,{r:.05});wl.box('aluminum',4.8,.5,36.6,X1+2.2,.2,48,{r:.1});
 // What is left of the two walls that are cut away
 const L=wl.at(0,0,0),F=wl.at(0,0,ZF);for(const q of [L,F])q.group.userData.keep=true;r.left=L.group;r.front=F.group;
 L.box(WOOD,3.4,2.2,186,-2.25,1.1,0,{r:.04,s:1});L.box(WALL,.5,2.2,186,-.25,1.1,0,{r:.01,s:1});L.box(PLY,.45,2.2,186,-4.2,1.1,0,{r:.01,s:1});F.box(WOOD,12,2.2,3.4,0,1.1,2.25,{r:.04,s:1});F.box(WALL,12,2.2,.5,0,1.1,.25,{r:.01,s:1});F.box(PLY,12,2.2,.45,0,1.1,4.2,{r:.01,s:1});
 // Outside, drawn only where you look through the doorway, so it never shows past the edge of the wall
 const o=wl.at(X1+40,40,-6),sky=new T.ShaderMaterial({uniforms:{map:{value:P.outside().map}},vertexShader:'varying vec2 u;varying vec3 p,c;void main(){u=uv;p=(modelMatrix*vec4(position,1.)).xyz;c=cameraPosition;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}',
  fragmentShader:`uniform sampler2D map;varying vec2 u;varying vec3 p,c;uniform mat4 room;void main(){vec3 a=(room*vec4(c,1.)).xyz,b=(room*vec4(p,1.)).xyz;float t=(${(X1+4.4).toFixed(1)}-a.x)/(b.x-a.x);vec3 h=mix(a,b,t);if(a.x>${X1.toFixed(1)}||h.z<29.||h.z>67.||h.y<-.2||h.y>81.)discard;gl_FragColor=vec4(texture2D(map,u).rgb,1.);
  #include <colorspace_fragment>
  }`});sky.uniforms.room={value:new T.Matrix4()};o.group.userData.keep=true;const pane=new T.PlaneGeometry(230,220),pu=pane.attributes.uv;for(let i=0;i<pu.count;i++)pu.setY(i,(pane.attributes.position.getY(i)-20)/90);   // the ground runs on below the picture, for a view from high up
 const view=o.add(pane,sky,0,-65,0,[0,-PI/2,0]);view.castShadow=view.receiveShadow=false;view.userData={keep:true,flow:true,ghost:true,loose:true};view.raycast=()=>{};view.onBeforeRender=()=>sky.uniforms.room.value.copy(wl.group.matrixWorld).invert();
 // The door, hung on the far side
 const dr=part('exitDoor',X1+3.4,40.3,66),D=['paint',{color:'#2f5d78',rough:.42}];dr.group.userData.keep=true;dr.group.userData.eye=[0,0,-18];dr.box(D,1.75,79.4,35.6,0,0,-18,{r:.1});for(const y of [19,-19])for(const s of [-1,1]){dr.box(D,.5,33,12.6,-.95,y,-18+s*7.6,{r:.22});dr.box(['paint',{color:'#28536c',rough:.42}],.2,30,9.6,-1.2,y,-18+s*7.6,{r:.1})}
 dr.cyl('chrome',1.35,.4,-1.1,-3,-33,{axis:'x',bevel:.12});dr.cyl('chrome',.42,1.6,-1.7,-3,-33,{axis:'x'});dr.tube('chrome',[[-2.4,-3,-33],[-2.4,-3,-28.4]],.36);dr.cyl('chrome',1.1,.4,-1.1,2.6,-33,{axis:'x',bevel:.12});dr.box('stainless',.1,8,33,-.94,-35,-18,{r:.02,s:1});for(const y of [30,0,-30])dr.cyl('steel',.4,4,-.9,y,.1,{seg:14});r.door=dr.group;

 // Gas water heater, with its burner compartment open at the bottom
 const wh=part('waterHeater',WX,0,WZ),W=['paint',{color:'#dfe3e1',rough:.4}],BAND=['steel',{color:'#9aa3a6'}];wh.group.userData.eye=[0,40,8];for(const a of [.6,2.7,4.8])wh.cyl('steel',.8,3.2,Math.sin(a)*7,1.6,Math.cos(a)*7,{seg:14});
 wh.lathe(W,[[0,61],[8.2,61,.5],[9.4,60,1],[9.4,13.6,.1],[9.4,13.5]],0,0,0,{seg:72,steps:5});wh.lathe(W,[[9.4,13.5],[9.4,4.4],[9.4,3.2,.3],[0,3.2]],0,0,0,{seg:72,from:.42,arc:PI*2-.84});for(const y of [14.2,58.4])wh.ring(BAND,9.44,.12,0,y,0,{seg:72});
 wh.lathe(['steel',{color:'#191512',side:T.DoubleSide,rough:.8}],[[8.8,13.4],[8.8,3.6]],0,0,0,{seg:48,from:.42,arc:PI*2-.84});wh.cyl(['steel',{color:'#16120f',rough:.9}],8.8,.3,0,13.3,0,{seg:48});for(const s of [-1,1])wh.box(W,.3,10,1.2,s*3.75,8.5,8.35,{r:.05,s:1});
 wh.lathe('galv',[[2,66.4],[2.05,65.4],[5.6,62.4],[5.7,61.9],[5.4,61.9],[1.9,65.2]],0,0,0,{seg:40});for(const a of [.8,2.4,3.9,5.5])wh.box('galv',.9,2.4,.06,Math.sin(a)*4.9,61.6,Math.cos(a)*4.9,{r:.02,s:1,rot:[0,a,0]});wh.cyl('galv',2.02,32,0,81.6,0,{seg:40});for(const y of [76,90])wh.ring('galv',2.06,.1,0,y,0);
 for(const [x,q] of [[-4.4,'#2f6fc4'],[4.4,'#c5382c']]){wh.cyl('brass',.72,1.2,x,61.6,-1);wh.tube('copper',[[x,61.8,-1],[x,95.5,-1]],.4375);wh.ring(['plastic',{color:q}],.5,.09,x,64.6,-1)}{const v=wh.at(-4.4,74,-1);v.cyl('brass',.62,2.2,0,0,0);v.cyl('brass',.3,1,0,0,.7,{axis:'z'});v.box(['plastic',{color:'#2f6fc4'}],.5,3.4,.12,0,1,1.25,{r:.1})}
 wh.cyl('brass',.62,1.3,5.5,61.6,3.4);wh.tube('copper',[[6.4,62.2,4],[10.6,62.2,4],[10.6,7,4]],.4375,{bend:1.2});wh.print(P.heater(),6.4,8.2,0,42,9.46);
 const gv=wh.part('gasValve',0,17.6,9.6);gv.box(['plastic',{color:'#24282c'}],5,4.6,2.6,0,0,.6,{r:.3});gv.cyl(['plastic',{color:'#c2321f',rough:.4}],1.25,1,0,.5,2.3,{axis:'z',bevel:.16,seg:36});gv.box(['plastic',{color:'#fff'}],.14,1,.05,0,.9,2.84,{r:.02,s:1});gv.cyl('aluminum',.55,.5,-1.6,-1.6,2,{axis:'z'});gv.tube('aluminum',[[.6,-2.2,.7],[.6,-6,.3],[.4,-9.4,-1.6]],.2,{bend:1});gv.wire('copper',[[1.5,-2.2,.7],[1.7,-5,.6],[1.4,-9,-1.5]],.08);
 // Gas pipe, with its shutoff and the short leg that catches dirt
 const gp=part('gasPipe'),gx=WX-14,gz=WZ+10.2;gp.tube(PIPE,[[gx,95.5,gz],[gx,17.6,gz],[WX-2.3,17.6,gz]],.5,{bend:.2});   // it passes in front of the tank and screws into the side of the gas control
 for(const [x,w,r] of [[WX-6.6,1.1,.92],[WX-5.7,.7,.74],[WX-7.5,.7,.74],[WX-2.9,.7,.74]])gp.cyl(PIPE,r,w,x,17.6,gz,{axis:'x',seg:x===WX-6.6?8:20});gp.cyl(PIPE,.5,7,gx,14,gz);gp.cyl(PIPE,.72,1,gx,10.4,gz,{seg:20});for(const y of [17.6,56])gp.cyl(PIPE,.74,1.8,gx,y,gz,{seg:20});
 const gc=part('gasCock',gx,48,gz);gc.cyl('brass',.86,2.6,0,0,0,{seg:6,bevel:.06});gc.cyl('brass',.72,.9,0,0,.9,{axis:'z'});const lv=gc.at(0,0,1.5);lv.group.userData.keep=true;lv.box(['plastic',{color:'#e8b416',rough:.4}],.72,4.6,.2,0,1.9,0,{r:.09});lv.cyl('steel',.3,.16,0,0,.16,{axis:'z',seg:6});r.cock=lv.group;
 // Burner: a round head with a ring of flames
 const bn=part('burner',WX,6.2,WZ+1.6);bn.group.userData.eye=[0,.6,6];bn.lathe('castIron',[[0,.9],[2.4,.8,.2],[4.6,.3,.2],[4.7,-.1,.1],[3,-.8,.3],[0,-1]],0,0,0,{seg:44});bn.cyl('steel',.6,3,0,-2.2,0);const fire=bn.at(0,.4,0);fire.group.userData.keep=true;r.flames=fire.group;
 // Duct along the back wall, with two registers
 const du=part('supplyTrunk');du.group.userData.eye=[30,78,ZB+20];du.box(DUCT,18.6,9,19.4,AX,69.6,AZ,{r:.06,s:1});du.box(DUCT,56,11,16,33.5,79,AZ-1,{r:.08,s:1});for(const x of [7,31,61])du.box(DUCT,1.1,11.5,16.5,x,79,AZ-1,{r:.06,s:1});for(const x of [14,56])for(const z of [AZ-7.5,AZ+5.6])du.box(DUCT,1,12,.06,x,90,z,{r:.02,s:1});
 du.box(TRIM,17,8.6,.4,19,79,AZ+7.3,{r:.14});du.box(['plastic',{color:'#0f1214'}],15,6.6,.1,19,79,AZ+7.5,{r:.02,s:1});du.many(TRIM,form.box(15,.22,.62,.05,1),Array.from({length:9},(_,i)=>[19,76.2+i*.7,AZ+7.65,.55,0,0]));
 du.box(TRIM,.4,8.6,13,5.3,79,AZ-1,{r:.14});du.box(['plastic',{color:'#0f1214'}],.1,6.6,11,5.15,79,AZ-1,{r:.02,s:1});du.many(TRIM,form.box(.62,.22,11,.05,1),Array.from({length:9},(_,i)=>[5,76.2+i*.7,AZ-1,0,0,.55]));
 // Line set from the coil to the wall. Red marks run an inch each way from every place meant to be opened. One old joint in the big line can be cut out.
 const ls=part('roomLines'),sx=AX-12.4,sy=26.4,sz=AZ+5.4,ly=18.4,lz=AZ+8.2,RP=['gloss',{color:'#d3122b',rough:.36}];r.ports={};
 ls.tube('copper',[[sx,sy,sz],[33.2,sy,sz]],.4375);ls.tube('copper',[[27.2,sy,sz],[21,sy,sz],[21,sy,ZB-3]],.4375,{bend:1.6});ls.tube(['foam',{color:'#17191b'}],[[25.4,sy,sz],[21,sy,sz],[21,sy,ZB]],.9,{bend:1.7,seg:18});ls.tube('copper',[[sx,ly,lz],[17.6,ly,lz],[17.6,ly,ZB-3]],.1875,{bend:1.3});for(const [x,y,q] of [[21,sy,1.5],[17.6,ly,.8]])ls.cyl(TRIM,q,.3,x,y,ZB+.25,{axis:'z',seg:32});
 for(const [n,x,y,z,q] of [['suction',35.3,sy,sz,.4375],['liquid',33,ly,lz,.1875]]){const pt=part(n+'Port');pt.group.userData.eye=[x,y,z+.8];pt.tube(RP,[[x-1,y,z],[x+1,y,z]],q+.02);pt.tube(RP,[[x,y,z+q*.6],[x,y,z+q+.55]],.15);H.flare(pt,false,x,y,z+q+.7);r.ports[n]=V(x/12,y/12,(z+q+1.15)/12)}
 const oj=part('oldJoint',30.2,sy,sz);oj.group.userData.keep=true;const oc=['oldCopper','copper'].map(n=>Rig.skin(n)),or=[['steel',{color:'#8d8f86',rough:.7}],['steel',{color:'#e3e6e1',rough:.22}]].map(n=>Rig.skin(...n)),ob=[oj.tube(oc[0],[[-3,0,0],[3,0,0]],.4375),oj.sleeve(oc[0],.52,1.7,.07,0,0,0,{axis:'x'})],og=[-1,1].map(s=>oj.add(new T.TorusGeometry(.46,.05,8,30).rotateY(PI/2),or[0],s*.86,0,0)),om=[-1,1].map(s=>oj.tube(RP,[[s*.9,0,0],[s*1.9,0,0]],.4575));r.joint=oj.group;
 /** The old joint, or the new piece with its red marks still to be painted. */
 r.fresh=(on,red=!on)=>{for(const m of ob)m.material=oc[+on];for(const m of og)m.material=or[+on];for(const m of om)m.visible=red};
 return r});

/** A five pound dry chemical extinguisher. It hangs with its back toward -z. */
G.extinguisher=()=>Rig.gear((k,part)=>{const p=part('extinguisher');p.group.userData.keep=true;const red=['gloss',{color:'#c41a1f',rough:.3}];p.lathe(red,[[0,13.6],[.9,13.5,.2],[2.1,12.3,1],[2.15,.5,.4],[1.6,.1,.1],[0,.3]],0,0,0,{seg:44,steps:7});p.lathe(P.exting(),[[2.17,10.6],[2.17,4.6]],0,0,0,{from:-1.25,arc:2.5,seg:36});p.cyl('chrome',.8,.9,0,14,0,{seg:28});p.box('aluminum',1.1,1.2,1.5,0,14.9,0,{r:.14});
 p.box(BLK,.7,.22,4.2,0,15.5,.9,{r:.1,rot:[.12,0,0]});p.box(BLK,.7,.22,4.4,0,16.4,.8,{r:.1,rot:[-.16,0,0]});p.cyl('chrome',.52,.3,0,14.9,.95,{axis:'z',seg:28});p.cyl(['plastic',{color:'#e9f4ea'}],.43,.04,0,14.9,1.12,{axis:'z',seg:28});p.ring('steel',.36,.05,.9,15.9,-.3,{axis:'x'});p.cyl('steel',.07,1.6,.3,15.9,-.3,{axis:'x'});p.tube(['rubber',{color:'#121416'}],[[-.6,14.8,0],[-2.3,14.8,.2],[-2.75,12,.3],[-2.7,7.6,.3]],.34,{bend:1.2});p.cyl(BLK,.5,1.8,-2.7,6.8,.3,{bevel:.1});p.ring('steel',2.2,.1,0,8.2,0);return{}});

G.leakRoom=(o={})=>{
 const group=new T.Group(),room=shell(),R=room.userData.refs,ah=G.indoor(o),find=(g,n)=>{let r=null;g.traverse(x=>{if(!r&&x.userData.part===n)r=x});return r};ah.position.set(AX/12,0,AZ/12);
 // Plain gray liner in place of bright foil, which breaks up into black and white grain when it is seen small
 const foil=Rig.skin('foil'),liner=Rig.skin('paint',{color:'#9aa3a6',rough:.7});ah.traverse(m=>{if(m.isMesh&&m.material===foil)m.material=liner});
 // The leak sensor low on the coil, its board up by the blower, and labels on the covers
 const extra=Rig.gear((k,part)=>{const s=part('a2lSensor',5.6,17.7,9.9);H.leakSensor(s);const b=part('a2lBoard',5.9,47,8.75),q=H.leakBoard(b,(n,...a)=>b.part(n,...a));k.wire(BLK,[[6.8,16.45,10.3],[8.9,16.7,10.25],[9.75,18.8,10.1],[9.8,24,10.1],[9.75,33,10.1],[9.75,40,10],[9.7,48,9.7],[9.2,49.7,9.7],[8.2,49.72,9.72]],.15,{steps:70,seg:8});
  // A return grille over the open side of the base, and a floor drain under the drain pipe
  const rg=part('returnGrille',-10.8,6.1,0),g0=TRIM;for(const y of [-5.2,5.2])rg.box(g0,.5,1.1,21,0,y,0,{r:.1});for(const z of [-10,10])rg.box(g0,.5,11.4,1.1,0,0,z,{r:.1});rg.box(g0,.4,9.6,.5,0,0,0,{r:.05});rg.many(g0,form.box(.95,.12,19.4,.04,1),Array.from({length:12},(_,i)=>[0,-4.4+i*.8,0,0,0,.6]));
  const fd=part('floorDrain',13,.06,13.2);fd.cyl('stainless',2.6,.16,0,0,0,{seg:44,bevel:.04});for(let i=-3;i<=3;i++)fd.box(['plastic',{color:'#0c0e0f'}],.22,.05,2*Math.sqrt(4.6-i*i*.42),i*.62,.08,0,{r:.01,s:1});return q});
 for(const [door,name,m,w,h,x,y] of [['coilDoor','fireWarn',P.fireWarn(),10,3.58,-2.4,-4.6],['blowerDoor','a2lPlate',P.a2lPlate({charge:'8 LB 0 OZ',area:'120 SQ FT'}),10.6,7.95,-1.6,-1]]){const q=new T.Mesh(new T.PlaneGeometry(w,h),Rig.skin(m)),s=new T.Group();q.receiveShadow=true;s.name=s.userData.part=name;s.position.set(x,y,.21);s.add(q);find(ah,door).add(s)}
 const ext=G.extinguisher(),gun=G.gun(),wand=new T.Group(),EXT=[V((X1-3.4)/12,42/12,6/12),V(64/12,0,-50/12)],WAND=[V(-2.009,10.11/12,2.414),V(31/12,.64/12,-56/12)];ext.rotation.y=-PI/2;wand.name=wand.userData.part='leakDetector';wand.add(gun);gun.rotation.x=-PI/2;   // on its back, screen up, tip pointing away
 const feel=new T.Mesh(new T.BoxGeometry(1.2,.5,.9),new T.MeshBasicMaterial({visible:false}));feel.position.set(0,.14,-.22);feel.castShadow=false;feel.userData.keep=true;wand.add(feel);   // it is small, so give a finger more to land on
 // Flames
 const soft={transparent:true,blending:T.AdditiveBlending,depthWrite:false},lick=new T.MeshBasicMaterial({color:'#4d9dff',opacity:.82,...soft}),free=m=>{m.userData={flow:true,ghost:true,loose:true,keep:true};m.raycast=()=>{};m.castShadow=false;m.renderOrder=6;R.flames.add(m);return m},tongues=[],petal=form.lathe([[0,1.25],[.2,.5,.3],[.44,-.45,.3],[.3,-1,.1],[0,-1.02]],{seg:12});
 for(let i=0;i<16;i++){const a=i/16*PI*2,m=free(new T.Mesh(petal,lick));m.position.set(Math.sin(a)*3.7,1,Math.cos(a)*3.7);tongues.push(m)}free(new T.Mesh(new T.CircleGeometry(4.6,36).rotateX(-PI/2),new T.MeshBasicMaterial({color:'#2f6dff',opacity:.5,...soft}))).position.y=.35;
 const fog=Rig.haze({lo:[-6,0,-7.5],hi:[6,8,7.5],src:[(AX-12)/12,1.05,AZ/12]});extra.position.copy(ah.position);group.add(room,ah,extra,ext,wand,fog);group.position.y=3.12/12;

 const st={wide:12,lb:8,leak:0,mix:0,blow:0,comp:1,door:0,vent:0,gas:1,board:'ok',press:0,plug:1,ext:0,wand:0,glow:1.4},ears=[],S={group,state:st,now:null,shown:null,opened:false,xrayed:false,airy:false,fog,parts:{room,ah,extra,ext,wand}};let rig=null,blow=null,job=0,seen={...st};
 // The room's own `gas` is the burner's gas valve, so hand over only what the arithmetic needs.
 const work=s=>{const sqft=Math.round(s.wide)*15;return{...s,sqft,...Rig.leakShare({lb:s.lb,leak:s.leak,mix:s.mix,vent:s.vent,sqft})}};
 function show(s){
  seen=s;const w=Math.round(s.wide*12)/12,n=Math.max(1,Math.round(s.wide)),x0=X1-w*12;R.tiles.count=n*15;R.strips.forEach((m,i)=>m.count=i===3?n*2:n);R.studs.count=Math.floor(n*12/16)+1;R.slab.scale.x=w;R.slab.position.x=(X1+x0)/2;R.left.position.x=x0;R.front.scale.x=w+.75;R.front.position.x=(X1+x0)/2-2;
  R.door.rotation.y=-s.door*1.75;R.cock.rotation.z=(1-s.gas)*PI/2;R.flames.visible=s.gas>.5;H.boardSet(extra.userData.refs,{state:s.board,press:s.press,plug:s.plug,glow:s.glow});const e=clamp(s.ext,0,1),d=clamp(s.wand-1,0,1);ext.position.lerpVectors(EXT[0],EXT[1],e);ext.position.y+=Math.sin(e*PI)*.5;ext.rotation.y=mix(-PI/2,-.5,e);wand.position.lerpVectors(WAND[0],WAND[1],d);wand.position.y+=Math.sin(d*PI)*1.2;wand.rotation.y=mix(PI/2-.35,.35,d);wand.visible=s.wand>.5;
  const L=work(s),out=Rig.leakShare({lb:s.lb,sqft:L.sqft});fog.set({leak:s.leak,mix:s.mix,vent:s.vent,peak:out.flat/100,even:out.even/100,stir:s.blow,lo:[x0/12,0,-7.5]});S.shown=L;for(const f of ears)f(L)}
 /** Change how the room stands. Numbers glide, words switch at once. */
 S.set=(v={},ms=900)=>{const from={...seen};Object.assign(st,v);S.now=work(st);const id=++job;if(!rig||ms<=0){show({...st});return Promise.resolve(S.now)}return rig.go(ms,t=>{if(id!==job)return;const s={...st};for(const k in st)if(typeof st[k]==='number')s[k]=mix(from[k],st[k],t);show(s)}).then(()=>S.now)};
 S.on=(k,f)=>{ears.push(f);return()=>ears.splice(ears.indexOf(f),1)};S.only=()=>{};
 const COVERS=['coilDoor','blowerDoor'],SHELL=['airCabinet','returnBox','supplyDuct','blower','coilDoor','blowerDoor'];S.covers=SHELL;
 S.open=(on=true)=>{S.opened=on;return rig.show(COVERS,!on)};S.xray=(on=true,ms=700)=>{S.xrayed=on;return rig.glass(SHELL,on,ms)};
 S.breeze=(on=true)=>{S.airy=on;if(!blow&&on){const back=[(AX-13)/12,.7,AZ/12],A=[19/12,6.6,-5.5],B=[4/12,6.6,-6.4];blow=[[A,4.2,4.6],[A,1.5,5.8],[A,-1.3,4.4],[B,-4.8,2.6],[B,-5,-1.6],[B,-2.4,.4]].map(([f,x,z],i)=>Rig.breeze({t0:74,t1:74,alpha:.42,from:f,via:[[mix(f[0],x,.34),6.3,mix(f[2],z,.38)],[mix(f[0],x,.8),4.5,mix(f[2],z,.8)],[x,2,z],[mix(x,back[0],.34),.62,mix(z,back[2],.34)]],to:back,wide:.75,high:.5,n:5,seed:4+i,size:.07}));group.add(...blow)}
  if(blow)for(const b of blow)b.visible=on};
 /** How strong to draw the gas: full from across the room, less up close, and under a third when the camera is down in it. */
 const eye=V(),veil=r=>{group.worldToLocal(eye.copy(r.cam.position));const x0=X1/12-Math.round(seen.wide),inside=eye.x>x0-1&&eye.x<X1/12+1&&eye.z>-8.5&&eye.z<9,far=clamp((r.view().dist/19)**1.3,.22,1);return inside?mix(far,Math.min(far,.26),clamp((2.9-eye.y)/1.4,0,1)):far};
 S.attach=r=>{rig=r;S.rig=r;const wheel=find(ah,'blowerWheel');let v=0,beat=0;r.tick((dt,time)=>{v+=(st.blow-v)*Math.min(1,dt*1.6);if(wheel)wheel.rotation.x-=dt*15*v;if(blow)for(const b of blow)b.set({speed:Math.max(.001,v)});fog.sheets(r.level>=2?46:r.level>=1?30:20);fog.thin(veil(r));if(R.flames.visible&&!r.calm)tongues.forEach((m,i)=>{const f=.82+.3*Math.sin(time*13+i*2.1)*Math.sin(time*7.3+i);m.scale.set(1,f,1);m.position.y=.4+f*.9});if(st.board!=='ok'&&!r.calm){beat+=dt;H.boardSet(extra.userData.refs,{glow:Math.sin(beat*9)>-.2?2.4:.25})}});S.set({},0);return S};
 S.now=work(st);show({...st});return S};

Object.assign(Rig.PARTS=Rig.PARTS||{},{
 roomFloor:['Floor','Each tile is one square foot, so you can count the room.'],roomWalls:['Walls, cut open','Two walls are cut away so you can see in. Think of the room as closed.'],
 waterHeater:['Gas water heater','Its burner sits near the floor, where a refrigerant leak collects.'],burner:['Water heater burner','An open flame a few inches off the floor.'],gasValve:['Gas control','Sets the water temperature and feeds the burner and pilot.'],gasPipe:['Gas pipe','Feeds the water heater.'],gasCock:['Gas shutoff','Crosswise to the pipe means off.'],
 exitDoor:['Door to the outside','Open it and the gas has somewhere to go.'],supplyTrunk:['Supply duct and registers','Air leaves high and stirs the whole room.'],extinguisher:['Fire extinguisher','Dry chemical, within reach of the work.'],leakDetector:['Portable leak detector','Rated for A2L refrigerants. Refrigerant is invisible, so this is how you know.'],returnGrille:['Return grille','Room air goes back to the blower through here.'],floorDrain:['Floor drain','Water from the coil runs down this pipe and away.'],roomLines:['Line set','Refrigerant lines from the coil out to the condensing unit.'],
 suctionPort:['Suction port, marked red','The red marks tell the next tech that a flammable refrigerant is behind this port.'],liquidPort:['Liquid port, marked red','The red marks tell the next tech that a flammable refrigerant is behind this port.'],oldJoint:['Brazed joint','Two tubes joined in a sleeve. This is the kind of place that gets opened in a repair.']});
})();
