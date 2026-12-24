/* Inside the gold mine, part 7: the ends of the tunnels. The working face with its smoke, the loader and the meters, then the refuge chamber and the vent raise.
   The smoke here is the lesson: it sits until the fan blows fresh air on the face, and then it has to come out past you. */
(function(){
'use strict';
const T=typeof THREE==='undefined'?null:THREE,Rig=window.Rig,In=window.Inside,W=window.InsideWorlds&&window.InsideWorlds.mine;if(!T||!In||!In.parts||!W)return;
const M=In.mine||(In.mine={zones:{}}),P=In.parts,write=In.write,PI=Math.PI,F=Rig.form,LY=W.LY,clamp=(v,a,b)=>v<a?a:v>b?b:v,mix=(a,b,t)=>a+(b-a)*t,n0=v=>Math.round(v).toLocaleString('en-US'),hx=z=>W.mid('heading',z,1);

/* ---------- loose rock ---------- */
const lumps=[];
function lump(i){if(!lumps[i]){const g=new T.IcosahedronGeometry(1,1),p=g.attributes.position,by=new Map();for(let j=0;j<p.count;j++){const x=p.getX(j),y=p.getY(j),z=p.getZ(j),k=[x,y,z].map(v=>v.toFixed(2)).join();if(!by.has(k))by.set(k,.68+.62*M.RND[(by.size*37+i*911)%4096]);const s=by.get(k);p.setXYZ(j,x*s,y*s*.74,z*s)}g.computeVertexNormals();lumps[i]=g}return lumps[i]}
const ROCK=['rock',{color:'#4d4741',rough:.97}];
/** Rocks as copies of two shapes. list: [x,height over the road,z,size]. */
M.lump=lump;
function rocks(z,list){for(const s of [0,1]){const l=list.filter((_,i)=>i%2===s);if(l.length)z.k.many(ROCK,lump(s),l.map((p,i)=>[p[0],LY+p[1],p[2],M.RND[i*3+s]*6,M.RND[i*3+1]*6,M.RND[i*3+2]*6,p[3],p[3],p[3]])).castShadow=false}}

/* ---------- smoke you can see roll ---------- */
/* Soft cards that ride with the air: up from the face, out along both walls, round the corner and off to the raise. uS: time, how thick, where clean air has got to, how fast. */
const uS={value:new T.Vector4()},uL={value:new T.Vector4()},uD={value:new T.Vector3()};
function smoke(z){
 const n=64,g=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(2,2)),a=new Float32Array(n*4);for(let i=0;i<n*4;i++)a[i]=M.RND[i*5+17];g.setAttribute('seed',new T.InstancedBufferAttribute(a,4));g.instanceCount=n;
 const m=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uS,uL,uD,n:{value:Rig.noise()[0]}},vertexShader:`attribute vec4 seed;uniform vec4 uS,uL;varying vec2 q;varying float a,l,sd;void main(){
   float s=fract(seed.x+uS.w*(.75+.5*seed.y)),side=seed.z<.5?-1.:1.,run=s*112.;vec3 p;p.y=${LY.toFixed(1)}+2.+7.4*seed.w+.5*sin(uS.x*.3+seed.x*30.);
   if(run<68.){p.z=-61.+run;p.x=14.6+side*(3.2+2.6*seed.y)+sin(p.z*.2+seed.w*9.)*.8;}else{float r=run-68.;p.x=14.+r*.98+side*2.;p.z=mix(7.,14.,clamp(r/9.,0.,1.))+(seed.y-.5)*6.;}
   float front=smoothstep(uS.z-10.,uS.z+4.,p.z)+step(68.,run);a=uS.y*clamp(front,0.,1.)*smoothstep(0.,.06,s)*smoothstep(1.,.86,s);sd=seed.x*7.;q=position.xy;float size=2.4+2.8*seed.y;
   vec4 c=viewMatrix*vec4(p,1.);float d=-c.z;a*=smoothstep(1.4,6.,d);vec3 t=p-uL.xyz;l=uL.w/(dot(t,t)+30.);float f=sd+uS.x*.05;c.xy+=mat2(cos(f),-sin(f),sin(f),cos(f))*position.xy*size;gl_Position=projectionMatrix*c;}`,
  fragmentShader:`uniform sampler2D n;uniform vec4 uS;varying vec2 q;varying float a,l,sd;void main(){float r=length(q),c=texture2D(n,q*.13+sd+uS.x*.004).b*.7+texture2D(n,q*.31-sd-uS.x*.007).b*.5,k=a*smoothstep(1.,.15,r)*smoothstep(.32,.95,c);if(k<.004)discard;gl_FragColor=vec4(vec3(.98,.965,.93)*(.012+l*.32),k);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
   }`});
 const o=new T.Mesh(g,m);o.frustumCulled=false;o.renderOrder=6;o.userData.keep=true;o.castShadow=false;z.g.add(o)}

/* ---------- the dead end ---------- */
M.zones.heading={paper:1024,key:(d,o)=>[d.diesel,Math.round(o.face/2e4)].join(),make(z,d,o,st){
 const N=z.N,k=z.k,L=W.layout(d),m=L.fleet[0],lk=k.at(m.x,LY,m.z),X=z2=>hx(z2)-5.6;
 const mac=M.loader(z,lk,d.diesel);z.hot('engine',mac.engine);const seat=lk.at(-3.3,5.1,-3.4);seat.box(M.YEL,.2,.5,.7,0,0,0,{r:.05});seat.cyl(['plastic',{color:'#1e7a3c',glow:'#30ff7a',emissiveIntensity:1.4}],.12,.1,-.13,.05,0,{axis:'x'});z.hot('loader',seat.group);
 // One lamp over the meters. In the smoke it is a dim spot, and when the air is clean you can see the face behind it.
 M.hang(z,'heading');for(const [wx,q] of [[hx(-45.4)-4.5,-45.4],[hx(-14.6)-4.6,-14.6]]){k.lathe(M.DARK,[[.08,.7],[.3,.5,.06],[.42,0],[.36,0],[.2,.42],[.08,.5]],wx,LY+8.9,q,{seg:20});k.ball(M.HOTBULB,.17,wx,LY+9.05,q,{seg:12}).castShadow=false;k.wire('rubber',[[wx,LY+9.6,q],[wx-.2,LY+10.4,q+.2],[wx-1.4,LY+10.2,q+.8]],.04,{seg:5})}
 // The fan starter, by the corner, where the air is still good.
 const box=(id,q,w,h,make)=>{const b=k.at(X(q),LY+4.8,q,[0,PI/2,0]);b.box(M.STEEL,w+.3,h+.3,.06,0,0,-.14,{r:.02});for(const s of [-1,1])b.box(M.STEEL,.14,.14,1.9,s*w*.4,h*.35,-1.05,{r:.01});make(b);z.hot(id,b.group);return b};
 const pilot=new T.MeshStandardMaterial({color:'#123018',emissive:'#2dff6e',emissiveIntensity:0,roughness:.4}),stopL=new T.MeshStandardMaterial({color:'#3a100c',emissive:'#ff3522',emissiveIntensity:3,roughness:.4});
 box('auxctl',-9,1.7,2.2,b=>{b.box(['paint',{color:'#8f9796',rough:.5}],1.7,2.2,.6,0,0,.16,{r:.06});b.cyl(['gloss',{color:'#1f8c43'}],.17,.16,-.36,-.1,.5,{axis:'z',bevel:.03});b.cyl(['gloss',{color:'#c4281d'}],.22,.2,.36,-.1,.52,{axis:'z',bevel:.03});b.cyl(pilot,.09,.08,-.36,.36,.48,{axis:'z'});b.cyl(stopL,.09,.08,.36,.36,.48,{axis:'z'});b.tube('galv',[[0,1.1,.1],[0,5.2,.1]],.07);z.sign(1.5,.36,0,.82,.47,(g,w,h)=>{g.fillStyle='#14222d';g.fillRect(0,0,w,h);write(g,'FAN',w/2,h*.55,h*.7,'#fff',{at:.5,weight:850})},{to:b,px:140});z.sign(1.5,.26,0,-.72,.47,(g,w,h)=>{g.fillStyle='#e9e6da';g.fillRect(0,0,w,h);write(g,'START        STOP',w/2,h*.55,h*.62,'#222',{at:.5,max:w*.9})},{to:b,px:140})});
 z.live((d2,o2,s)=>{pilot.emissiveIntensity=s.fan?5:0;stopL.emissiveIntensity=s.fan?0:4});
 // Wet bulb: two thermometers on a handle, one in a wet sock. Behind it, what the crew does at each reading.
 const spin=new T.Group();spin.userData.keep=true;box('wet',-42,2.4,2.2,b=>{z.sign(2.4,2.2,0,0,.02,(g,w,h)=>{g.fillStyle='#efece1';g.fillRect(0,0,w,h);const rows=[['#23804a','WORK','to 82°F'],['#d9a11c','WATCH','to 86°F'],['#d3621e','SLOW','to 90°F'],['#b3261b','STOP','over 90°F']];write(g,'WET BULB',w*.68,h*.1,h*.1,'#1b2024',{at:.5,max:w*.56});rows.forEach((r,i)=>{const y=h*(.18+i*.2);g.fillStyle=r[0];g.fillRect(w*.38,y,w*.6,h*.18);write(g,r[1],w*.42,y+h*.075,h*.095,'#fff',{max:w*.52,weight:850});write(g,r[2],w*.42,y+h*.143,h*.055,'#fff',{max:w*.52})});const v=N.st.spun?o.wb:null;if(v!==null){const t=v<=82.4?(v-60)/22.4:v<=86?1+(v-82.4)/3.6:v<=90.5?2+(v-86)/4.5:3+Math.min(1,(v-90.5)/9),y=h*(.18+clamp(t,0,4)*.2);g.fillStyle='#14181b';g.beginPath();g.moveTo(w*.385,y);g.lineTo(w*.32,y-h*.03);g.lineTo(w*.32,y+h*.03);g.fill();write(g,(o.over?'>':'')+Math.round(v)+'°F',w*.17,y,h*.12,'#14181b',{at:.5,max:w*.3,weight:850})}},{to:b,px:120,live:true});
  spin.position.set(-.86,.72,.24);b.group.add(spin);const s=Rig.kit(spin);s.cyl(['wood',{color:'#9a6a35'}],.07,.7,0,.2,0,{seg:12});s.box(['aluminum',{color:'#c9ccc8'}],.52,1.25,.05,0,-.82,0,{r:.02});for(const e of [-1,1]){s.cyl(['lens',{clear:.5}],.035,1.1,e*.13,-.8,.05,{seg:8});s.ball(['gloss',{color:'#b3261b'}],.055,e*.13,-1.36,.05,{seg:10})}s.cyl(['cloth',{color:'#e8e4d4'}],.075,.34,.13,-1.36,.05,{seg:10})});M.spin=t=>{spin.rotation.z=t};
 // The soot monitor. It follows the air, so it moves while you watch.
 box('soot',-48.6,2.3,1.6,b=>{b.box(['plastic',{color:'#dcdedb'}],2.3,1.6,.5,0,0,.1,{r:.1});z.sign(1.95,1.2,0,.05,.36,(g,w,h)=>{const v=M.soot??0,lim=160,full=1200,x=p=>w*.06+w*.88*clamp(Math.log(1+p/20)/Math.log(1+full/20),0,1);g.fillStyle='#07130e';g.fillRect(0,0,w,h);write(g,'DIESEL SOOT',w*.06,h*.13,h*.13,'#8fd7b0',{max:w*.6});write(g,(v>=9995?'OVER 9,999':n0(v)),w*.06,h*.45,h*.42,v>lim?'#ff6a4a':'#7dffb0',{max:w*.62,weight:850});write(g,'µg/m³',w*.94,h*.52,h*.15,'#8fd7b0',{at:1});g.fillStyle='#143326';g.fillRect(w*.06,h*.74,w*.88,h*.1);g.fillStyle=v>lim?'#ff5a3a':'#3fe58a';g.fillRect(w*.06,h*.74,x(v)-w*.06,h*.1);g.fillStyle='#fff';g.fillRect(x(lim)-1,h*.7,2,h*.18);write(g,'LIMIT 160',x(lim),h*.93,h*.1,'#fff',{at:.5})},{to:b,mat:'glow',px:130,live:true});b.cyl('plastic',.05,.9,.8,1.2,.1,{seg:8});b.ball('plastic',.1,.8,1.68,.1,{seg:12})});
 // The last row of bolts. Nobody walks past it.
 const za=W.STOP-.2,c=[];for(let i=0;i<=16;i++){const t=i/16,x=mix(8,22,t);c.push([x,LY+3.9-1.1*4*t*(1-t),za])}k.wire(M.YEL,c,.05,{seg:6});for(const x of [8,22])k.cyl(M.YEL,.08,4.2,x,LY+2.1,za);const sag=x=>{const t=(x-8)/14;return LY+3.9-4.4*t*(1-t)};for(const t of [.5,.82]){const x=mix(8,22,t);k.box(['gloss',{color:'#c9301f'}],.05,.62,.42,x,sag(x)-.32,za,{r:.01})}
 {const x=hx(-54)-3.7,y=Math.min(sag(x-1.1),sag(x+1.1))-1.02;P.label(z,2.4,1.42,x,y,za+.05,undefined,'danger',['NO BOLTS PAST','THIS CHAIN'],{px:120});for(const s of [-1,1])k.wire(M.DARK,[[x+s*1.1,sag(x+s*1.1)+.07,za-.02],[x+s*1.12,sag(x+s*1.1)+.02,za+.1],[x+s*1.1,y+.6,za+.06]],.032,{seg:5})}
 // Broken rock from the last blast, and paint where the next holes go.
 const pile=[];for(let i=0;i<150;i++){const a=M.RND[i*4],b=M.RND[i*4+1],c2=M.RND[i*4+2],zz=-63.6+8*a*a,x=hx(zz)+(b-.5)*12.4,h=Math.max(0,(-55.2-zz)*.36*(1-.5*Math.abs(b-.5)*2)*c2);pile.push([x,h,zz,.18+.95*Math.pow(M.RND[i*4+3],3.2)])}for(let i=0;i<70;i++){const s=M.RND[i*3+700]<.5?-1:1,zz=mix(0,-54,M.RND[i*3+701]);pile.push([hx(zz)+s*(5.9+1.2*M.RND[i*3+702]),.2,zz,.12+.3*M.RND[i*3+703]])}rocks(z,pile);
 const dots=new T.Group();z.g.add(dots);const dk=Rig.kit(dots),paint=['paint',{color:'#f2f0e4',rough:.8,coat:undefined}],pink=['paint',{color:'#ff4f7b',rough:.8,coat:undefined}],near=(x,y)=>-57-M.reach(x,y,-57,0,0,-1,12);
 for(let i=0;i<5;i++)for(let j=0;j<4;j++){const x=15.4+(i-2)*2.5,y=2.4+j*2.35,zz=near(x,y);if(Math.abs(x-15.4)>5.4&&y>8)continue;const e=.3,sx=(near(x+e,y)-near(x-e,y))/(2*e),sy=(near(x,y+e)-near(x,y-e))/(2*e);dk.cyl(i===2&&j===1?pink:paint,.2,.05,x,LY+y,zz+.05,{rot:[PI/2-Math.atan(sy)*.9,0,Math.atan(sx)*.9],seg:12})}
 for(const v of [0,1]){const p=[];for(let i=0;i<=34;i++){const t=i/34,x=v?15.4:mix(9.4,21.4,t),y=v?mix(1.6,10.6,t):5.2;p.push([x,LY+y,near(x,y)+.06])}dk.tube(pink,p,.05,{seg:5,bend:.05,caps:false})}z.hot('gold',dots);
 smoke(z);M.drafts.deadEnd(z,d,o)}};

/* ---------- the refuge ---------- */
M.zones.bulk={paper:256,make(z){   // the wall it hides behind, which the drift can see
 const k=z.k,B=W.BULK,cx=50;for(const [w,h,x,y] of [[5.4,11.6,-4.4,5.4],[5.4,11.6,4.4,5.4],[3.6,5,0,9.4]])k.box(M.CONC,w,h,1.2,cx+x,LY+y,B,{r:.06,s:1});
 P.sign(z,5.2,1.2,cx,LY+8.4,B-.66,[0,PI,0],'REFUGE CHAMBER','Shut the door. Open the air. Call.',{color:'#1d6b3c',edge:'#aef5c2',ink2:'#dcf5e4',px:48})}};
M.zones.refuge={paper:1024,make(z,d,o,st){
 const N=z.N,k=z.k,B=W.BULK,cx=50;P.floor(z,'slab',cx-7.6,cx+7.6,B-.2,48.4,LY+.09);
 for(const s of [-1,1]){const l=s<0?17:14,z0=s<0?28:31,x=cx+s*5.2;k.box(['wood',{color:'#a07c4e',axis:'z'}],1.5,.16,l,x,LY+1.55,z0+l/2,{r:.03,s:1});for(let i=0;i<4;i++)k.box(M.STEEL,1.3,1.45,.14,x,LY+.75,z0+.6+i*(l-1.2)/3,{r:.02,s:1});for(let i=0;i<4;i++)k.box(['plastic',{color:'#e0702a'}],1,.5,1.3,x,LY+1.88,z0+1.4+i*3.4,{r:.12})}
 // The air line: pipe, lever, gauge, and a muffler that hisses.
 const v=k.at(cx-5.6,LY+4.8,27,[0,PI/2,0]);k.tube(['paint',{color:'#b9962c',rough:.5}],[[cx-5.9,LY+10,21],[cx-5.9,LY+9.4,25.5],[cx-5.9,LY+4.8,27]],.14,{bend:.5});v.box(M.STEEL,1.5,1.9,.08,0,0,-.2,{r:.02});v.cyl('brass',.17,.7,0,0,.1,{axis:'y'});v.cyl('brass',.1,.5,0,-.02,.35,{axis:'z'});const lever=new T.Group();lever.userData.keep=true;lever.position.set(0,0,.58);v.group.add(lever);Rig.kit(lever).box(['gloss',{color:'#e3b41b'}],.14,1,.1,0,.38,0,{r:.04});v.cyl(M.DARK,.2,.9,0,-.8,.1,{bevel:.05});z.hot('valve',v.group);z.sign(1.4,.36,0,1.2,0,(g,w,h)=>{g.fillStyle='#fff';g.fillRect(0,0,w,h);write(g,'BREATHING AIR',w/2,h*.55,h*.6,'#1d5b36',{at:.5,max:w*.92})},{to:v,px:140});
 // Strips over the door show which way the air leaks.
 const strips=[];k.box(M.DARK,2.8,.5,.3,cx,LY+7.55,B+.72,{r:.04});for(let i=0;i<7;i++){const s=new T.Group();s.userData.keep=true;s.position.set(cx-1.1+i*.37,LY+7.3,B+.95);z.g.add(s);const c=Rig.kit(s).box(['cloth',{color:i%2?'#ff6a2a':'#ffd23c'}],.2,1.05,.02,0,-.52,0,{r:.005,s:1});c.castShadow=false;strips.push(s)}
 let on=st.valve?1:0;z.tick((dt,t)=>{on=mix(on,N.st.valve?1:0,dt?1-Math.exp(-dt*3):1);strips.forEach((s,i)=>{s.rotation.x=on*(-1.15+.12*Math.sin(t*17+i*1.9)+.07*Math.sin(t*29+i))+(1-on)*.03*Math.sin(t*.8+i)});lever.rotation.z=-on*PI/2});
 // Shelf: water, tools, and bags to seal the cracks.
 const s=k.at(cx+5.75,LY,28,[0,-PI/2,0]);for(const y of [.4,2.6,4.8,6.9])s.box(M.STEEL,4.4,.1,1.3,0,y,0,{r:.02,s:1});for(const a of [-2.15,2.15])for(const b of [-.6,.6])M.slab(s,M.STEEL,.12,7,.12,a,3.5,b);for(let i=0;i<4;i++)s.cyl(['plastic',{color:'#3d7fb8'}],.42,1.2,-1.6+i*1,3.25,0,{bevel:.08,seg:16});for(let i=0;i<3;i++)s.box(['cloth',{color:'#b7ab8c'}],1.2,.5,1,-1.3+i*1.3,.72,0,{r:.18});s.box(['gloss',{color:'#b3261b'}],1.6,.7,.8,-1,5.2,0,{r:.08});s.box(['paint',{color:'#e9ebe8'}],1.2,.9,.6,.9,5.3,0,{r:.06});for(const e of [0,1])s.box(['gloss',{color:'#c9301f'}],e?.7:.2,e?.2:.7,.02,.9,5.3,.31,{r:.01});z.hot('shelf',s.group);
 for(const [i,l] of [[0,5],[1,4.4]]){k.cyl(['wood',{color:'#a88a5a'}],.06,l,cx+5.6,LY+l/2,24.95+i*.4,{rot:[0,0,-.08]});k.box(M.DARK,.08,.9,.8,cx+5.66,LY+.5,24.95+i*.4,{r:.02})}
 // The phone on its own line, and a map of the ways out.
 const p=k.at(cx,LY+4.8,46.5,[0,PI,0]);p.box(M.STEEL,2,2.2,.08,0,0,-.1,{r:.02});p.box(['paint',{color:'#a82c1f',rough:.45}],1.1,1.5,.5,0,0,.2,{r:.08});p.box('plastic',.34,1.02,.24,-.24,.06,.55,{r:.1});for(let i=0;i<12;i++)p.box('chrome',.13,.09,.05,.14+(i%3)*.17,.24-Math.floor(i/3)*.16,.46,{r:.02,s:1});p.wire('rubber',[[-.24,-.5,.55],[-.2,-1,.6],[.1,-1.1,.45],[.2,-.7,.35]],.035);z.hot('rphone',p.group);
 z.sign(4.6,3,cx+3.4,LY+5.6,46.4,(g,w,h)=>{g.fillStyle='#f3f0e4';g.fillRect(0,0,w,h);const X=x=>w*(.06+(x+100)/225*.88),Y=q=>h*(.2+(q+70)/130*.72);g.lineCap='round';g.lineJoin='round';for(const t of W.TUN){g.strokeStyle='#b9b4a4';g.lineWidth=h*.055;g.beginPath();t.pts.forEach((q,i)=>g[i?'lineTo':'moveTo'](X(q[0]),Y(q[1])));g.stroke()}
  const way=(c,l)=>{g.strokeStyle=c;g.lineWidth=h*.018;g.setLineDash([h*.04,h*.03]);g.beginPath();l.forEach((q,i)=>g[i?'lineTo':'moveTo'](X(q[0]),Y(q[1])));g.stroke();g.setLineDash([])},D=W.TUN[2].pts;way('#1f7a3f',[[50,40],[50,14],...D.slice(0,5).reverse().map(q=>q),[-84,28]]);way('#c25a14',[[50,40],[50,14],...D.slice(5)]);
  const dot=(x,q,c,t,a)=>{g.fillStyle=c;g.beginPath();g.arc(X(x),Y(q),h*.03,0,7);g.fill();write(g,t,X(x)+(a===1?-1:a===0?1:0)*h*.05,Y(q)+(a===.5?h*.08:0),h*.055,'#1b2024',{at:a})};dot(50,42,'#1d6b3c','YOU ARE HERE',.5);dot(-84,30,'#1f7a3f','SHAFT',.5);dot(112,31,'#c25a14','LADDERS',.5);dot(15,-62,'#8d2a1f','FACE',0);write(g,'TWO WAYS OUT',w/2,h*.09,h*.1,'#1b2024',{at:.5,weight:850})},{rot:[0,PI,0],px:110});k.box(M.STEEL,4.8,3.2,.06,cx+3.4,LY+5.6,46.46,{r:.02});
 for(const q of [30,41]){k.box(M.STEEL,2.6,.18,.6,cx,LY+9.35,q,{r:.04});const l=k.box(M.BULB,2.4,.07,.44,cx,LY+9.23,q,{r:.03});l.castShadow=false}M.hang(z,'refuge')}};

/* ---------- the raise ---------- */
M.zones.raise={paper:512,make(z,d,o,st){
 const N=z.N,k=z.k,x=W.REG,cz=31;for(const [w,h,a,y] of [[4.6,14,-6.7,6],[4.6,14,6.7,6],[9,4.4,0,11],[9,2.2,0,.6]])k.box(M.CONC,1,h,w,x+.3,LY+y,cz+a,{r:.06,s:1});
 for(const s of [-1,1])k.box(M.STEEL,.9,7.4,.3,x+.1,LY+5.3,cz+s*4.4,{r:.03,s:1});for(const y of [1.75,8.85])k.box(M.STEEL,.9,.3,9,x+.1,LY+y,cz,{r:.03,s:1});
 const blades=[];for(let i=0;i<7;i++){const b=new T.Group();b.userData.keep=true;b.position.set(x+.1,LY+2.35+i*.98,cz);z.g.add(b);Rig.kit(b).box('galv',.09,.98,8.5,0,0,0,{r:.03,s:1});blades.push(b)}let on=st.reg?1:0;z.tick(dt=>{on=mix(on,N.st.reg?1:0,dt?1-Math.exp(-dt*2.6):1);for(const b of blades)b.rotation.z=(1-on)*1.32});
 const h=k.at(x-.5,LY+4.8,26.2,[0,-PI/2,0]);h.box(M.STEEL,1,1.5,.4,0,0,-.1,{r:.05});h.ring(['gloss',{color:'#c9301f'}],.52,.05,0,.1,.32,{axis:'z',seg:28});for(let i=0;i<3;i++)M.slab(h,['gloss',{color:'#c9301f'}],1,.06,.05,0,.1,.32,[0,0,i*PI/3]);z.hot('reg',h.group);
 // Behind the blades: the hole up to the fan, with its ladders.
 k.lathe(M.DARK,[[5.6,-1],[5.6,60]],112,LY,cz,{seg:30});for(const s of [-1,1])k.box('galv',.12,50,.16,x+9.8,LY+25,cz+2+s*.75,{r:.02,s:1});for(let i=0;i<40;i++)M.slab(k,'galv',.09,.09,1.5,x+9.8,LY+1+i,cz+2);z.lamp(x+8,LY+13,cz,{power:50,color:'#cfe2ff',far:24});M.hang(z,'raise');k.box(M.STEEL,.5,.2,3.3,89,LY+11,27.5,{r:.05,s:1});const l=k.box(M.WHITE,.34,.07,3,89,LY+10.88,27.5,{r:.02});l.castShadow=false;
 P.sign(z,5.4,1.1,x-.24,LY+10.2,cz,[0,-PI/2,0],'SECOND WAY OUT','Ladders behind this wall',{color:'#1d6b3c',edge:'#aef5c2',ink2:'#dcf5e4',px:80})}};
Object.assign(M,{rocks,uS,uL,uD});
})();
