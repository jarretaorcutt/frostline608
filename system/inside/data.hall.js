/* Inside the data center, part 2: the data hall. Racks, overhead power and cable, the aisle roof, the room air handlers and what is under the floor.
   Where things stand comes from data.world.js. The other rooms are in data.rooms.js and data.yard.js, and data.js joins them. Sizes are real: a rack is 800 mm wide, 45U, and a server is 19 inches. */
(function(){
'use strict';
const T=typeof THREE==='undefined'?null:THREE,Rig=window.Rig,In=window.Inside,W=window.InsideWorlds&&window.InsideWorlds.data;if(!T||!In||!W||!In.parts.floor)return;
const P=In.parts,F=Rig.form,write=In.write,PI=Math.PI,HF=W.HF,U=.1458,hash=P.hash,still=P.still,copies=P.copies,n0=v=>Math.round(v).toLocaleString('en-US'),deg=v=>Math.round(v)+'°F';

/* ---------- the faces of the servers, drawn once ---------- */
const SIZE=1024,FACE={};let faceMat=null;
function faces(){
 if(faceMat)return faceMat;const c=document.createElement('canvas');c.width=c.height=SIZE;const g=c.getContext('2d');let x=0,y=0,row=0;
 const put=(name,w,h,f)=>{if(x+w>SIZE){x=0;y+=row+2;row=0}g.save();g.beginPath();g.rect(x,y,w,h);g.clip();g.translate(x,y);f(w,h);const s=g.createLinearGradient(0,0,0,h);s.addColorStop(0,'#ffffff3a');s.addColorStop(.07,'#ffffff08');s.addColorStop(.88,'#00000000');s.addColorStop(1,'#000000a0');g.fillStyle=s;g.fillRect(0,0,w,h);g.globalCompositeOperation='screen';g.fillStyle='#262d33';g.fillRect(0,0,w,h);g.restore();FACE[name]=[x/SIZE,1-(y+h)/SIZE,w/SIZE,h/SIZE];x+=w+2;row=Math.max(row,h)};
 const R=(c2,a,b,w,h,r=2)=>{g.fillStyle=c2;g.beginPath();g.roundRect(a,b,w,h,r);g.fill()},ears=(w,h)=>{R('#2b3238',0,0,18,h,0);R('#2b3238',w-18,0,18,h,0);for(const a of [9,w-9]){g.fillStyle='#8d979e';g.beginPath();g.arc(a,h/2,3,0,7);g.fill()}};
 const holes=(a,b,w,h,s=5)=>{g.fillStyle='#05070a';for(let j=0;j*s*.87<h;j++)for(let i=0;i*s<w;i++){g.beginPath();g.arc(a+i*s+(j%2)*s/2+s/2,b+j*s*.87+s/2,s*.36,0,7);g.fill()}};
 const back0=(w,h)=>{R('#1b2025',0,0,w,h,0);ears(w,h)};
 put('sff',508,98,(w,h)=>{back0(w,h);for(let i=0;i<24;i++){const a=26+i*18.4;R('#30383f',a,7,16.4,h-14);R('#12161a',a+2,20,12.4,h-42);holes(a+2,22,12,h-48,4);R('#5d6a74',a+2,9,12.4,8,1);R('#c0392b',a+2,h-17,12.4,4,1)}});
 put('lff',508,98,(w,h)=>{back0(w,h);for(let j=0;j<3;j++)for(let i=0;i<4;i++){const a=26+i*114,b=6+j*29.5;R('#343d45',a,b,111,27);R('#14191d',a+3,b+3,84,21);holes(a+4,b+4,80,18,4.6);R('#6a7883',a+90,b+3,18,21,2)}});
 put('mesh',508,98,(w,h)=>{back0(w,h);R('#262d33',22,5,w-44,h-10,4);holes(30,11,w-60,h-24,6);R('#11161a',w/2-46,h/2-11,92,22,3);R('#7fd4e8',w/2-32,h/2-2,64,4,1)});
 put('gpu',508,98,(w,h)=>{back0(w,h);R('#2a3036',22,4,w-44,h-8,3);for(let i=0;i<8;i++){R('#0c1013',30+i*56.5,10,50,h-20,3);holes(33+i*56.5,14,44,h-30,5)}R('#93a0a9',24,16,7,h-32,3);R('#93a0a9',w-31,16,7,h-32,3)});
 put('one',508,48,(w,h)=>{back0(w,h);for(let i=0;i<10;i++){const a=26+i*30;R('#313a41',a,6,27,h-12);R('#0f1316',a+2,14,23,h-24);R('#65737d',a+2,8,23,5,1)}R('#232a30',330,6,w-354,h-12,2);holes(334,8,w-364,h-18,5)});
 put('oneB',508,48,(w,h)=>{back0(w,h);R('#242b31',22,5,w-44,h-10,3);holes(28,8,w-56,h-18,5);R('#4b8fa6',30,h/2-2,40,3,1)});
 put('switch',508,48,(w,h)=>{R('#1d2830',0,0,w,h,0);ears(w,h);for(let i=0;i<24;i++)for(const b of [6,26]){const a=30+i*16.6;R('#070a0c',a,b,13.6,15,1);if(hash(i,b)>.25)R(['#3d7fd0','#e0b52d','#3d7fd0','#b9c2c8'][Math.floor(hash(i,b+1)*4)],a+2.5,b+4,8.6,11,1)}for(let i=0;i<4;i++)R('#0b0f12',436+i*13,8,10,h-16,1)});
 put('blank',508,48,(w,h)=>{R('#262d33',0,0,w,h,0);g.strokeStyle='#1a2025';g.lineWidth=2;g.strokeRect(24,7,w-48,h-14);for(const a of [9,w-9]){g.fillStyle='#59656e';g.beginPath();g.arc(a,h/2,4,0,7);g.fill()}});
 put('back',508,98,(w,h)=>{R('#59636b',0,0,w,h,0);for(const a of [8,w-104]){R('#30383e',a,8,96,h-16,3);holes(a+6,12,46,h-24,5);R('#0b0e10',a+58,26,30,26,3);R('#d7a53a',a+58,h-32,30,10,2)}for(let i=0;i<4;i++){R('#3a434a',116+i*40,10,36,h-20,1);holes(118+i*40,14,30,h-30,5)}for(let i=0;i<4;i++)R('#0a0d0f',290+i*26,60,20,18,1);R('#2560b8',290,14,46,16,2)});
 put('backB',508,48,(w,h)=>{R('#59636b',0,0,w,h,0);for(const a of [8,w-88]){R('#30383e',a,5,80,h-10,3);R('#0b0e10',a+48,11,26,h-22,2);holes(a+4,8,40,h-18,5)}holes(100,8,170,h-18,6);for(let i=0;i<4;i++)R('#0a0d0f',290+i*24,14,18,18,1)});
 put('cover',508,48,(w,h)=>{R('#20272c',0,0,w,h,0);for(let i=0;i<30;i++)R('#0f1316',24+i*15.4,8,9,h-16,3)});
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;const m=new T.MeshStandardMaterial({map:t,roughness:.46,metalness:.25});
 m.onBeforeCompile=s=>{s.vertexShader='attribute vec4 face;\n'+s.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\nvMapUv=uv*face.zw+face.xy;')};m.customProgramCacheKey=()=>'in-face';return faceMat=m}
/** Status lights. They keep a least size, so a far row still twinkles. list: [x,y,z,color,phase] */
const LAMPS=['#48f08a','#48f08a','#4aa8ff','#48f08a','#ffb545'];
function leds(z,list){
 const g=new T.BufferGeometry(),p=[],c=[],w=[],q=new T.Color();for(const l of list){p.push(l[0],l[1],l[2]);q.set(LAMPS[l[3]]);c.push(q.r,q.g,q.b);w.push(l[4])}g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.setAttribute('beat',new T.Float32BufferAttribute(w,1));
 const m=new T.Points(g,new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{t:Rig.clock,h:{value:700}},vertexShader:'attribute vec3 color;attribute float beat;uniform float t,h;varying vec3 c;varying float a;void main(){vec4 v=modelViewMatrix*vec4(position,1.);float d=-v.z,b=beat<.35?1.:step(.32,fract(sin(floor(t*(3.+beat*9.)+beat*77.))*913.7));c=color*(.18+b*2.6);a=smoothstep(130.,60.,d);gl_PointSize=clamp(h*.03/d,1.7,13.);gl_Position=projectionMatrix*v;gl_Position.z-=.0004*gl_Position.w;}',
  fragmentShader:'varying vec3 c;varying float a;void main(){float l=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(c,a*smoothstep(1.,.45,l));\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'}));m.frustumCulled=false;m.renderOrder=3;m.layers.set(2);z.tick(()=>{m.material.uniforms.h.value=In.gl.H*In.gl.ratio});z.g.add(m)}

/* ---------- what is in each rack ---------- */
/** From the top down: [height in U, front, back]. Every rack differs a little. */
function stack(r){const n=r.row*31+r.i*7,h=i=>hash(n+i*3,2),out=[[1,'switch','backB'],[1,'cover','cover']];let left=43,i=0;while(left>1){const v=h(i++);if(v<.5){out.push([2,v<.17?'sff':v<.3?'mesh':v<.42?'lff':'sff','back']);left-=2}else if(v<.62&&left>=4){out.push([4,'gpu','back']);left-=4}else if(v<.93){out.push([1,v<.78?'one':'oneB','backB']);left--}else{out.push([1,'blank','cover']);left--}}if(left)out.push([1,'blank','cover']);return out}
const GAP={row:2,i:3},PULL={row:3,i:8};
const isAt=(r,q)=>r.row===q.row&&r.i===q.i;

function racks(z,d,L){
 const boxes=[],fronts=[],lights=[],q=[];
 for(const r of L.racks){
  const s=r.face,turn=s>0?0:PI,top=HF+6.86;let y=top;const list=stack(r),gap=isAt(r,GAP),pull=isAt(r,PULL);q.push([r.x,HF,r.z,turn]);let u=0;const solid=!gap&&!pull;if(solid)boxes.push([r.x,HF+3.58,r.z+s*.15,6.5]);   // one dark block fills a rack nobody opens
  for(const [n,f,b] of list){const h=n*U,c=y-h/2;y-=h;u+=n;const hole=gap&&Math.abs(c-(HF+4))<.42,out=pull&&Math.abs(c-(HF+3.6))<.24;if(hole||out)continue;
   if(!solid)boxes.push([r.x,c,r.z+s*.15,h-.014]);fronts.push([r.x,c,r.z+s*1.507,h-.014,turn,f],[r.x,c,r.z-s*1.207,h-.014,turn+PI,b]);
   if(f!=='blank'&&f!=='cover'){const e=hash(u+r.i*9,r.row+3);lights.push([r.x-s*.755,c+h*.2,r.z+s*1.53,e>.985?4:0,e]);if(n>1||e>.6)lights.push([r.x+s*.755,c+h*.18,r.z+s*1.53,2,hash(u+r.i,5)]);if(f==='sff'||f==='lff')for(let i=0;i<3;i++)lights.push([r.x+s*(-.6+hash(u*3+i,r.i)*1.2),c-h*.36,r.z+s*1.53,1,.36+hash(u+i,r.row)*.6])}}}
 // The frame: posts, top, base, sides, and the plates that keep air from slipping past the servers.
 copies(z,q,k=>{const m=['powder',{color:'#2a3238',rough:.5}];k.add(new T.BoxGeometry(2.62,.3,3.5),m,0,.15,0);k.add(new T.BoxGeometry(2.64,.1,3.6),m,0,6.95,0);for(const a of [-1,1]){for(const b of [-1,1])k.add(new T.BoxGeometry(.13,6.6,.13),m,a*1.24,3.6,b*1.73);k.add(new T.BoxGeometry(.03,6.6,3.3),m,a*1.295,3.6,0);k.add(new T.BoxGeometry(.38,6.55,.03),m,a*1.0,3.58,1.44);k.add(new T.BoxGeometry(.05,6.55,.1),'galv',a*.8,3.58,1.49)}});
 const bm=new T.InstancedMesh(new T.BoxGeometry(1.5,1,2.7),Rig.skin('steel',{color:'#59636a',rough:.45}),boxes.length),o=new T.Object3D();boxes.forEach((b,i)=>{o.position.set(b[0],b[1],b[2]);o.scale.set(1,b[3],1);o.updateMatrix();bm.setMatrixAt(i,o.matrix)});bm.receiveShadow=true;bm.computeBoundingSphere();z.g.add(bm);
 const g=new T.PlaneGeometry(1.52,1),a=new Float32Array(fronts.length*4),mat=faces(),fm=new T.InstancedMesh(g,mat,fronts.length);fronts.forEach((f,i)=>{o.position.set(f[0],f[1],f[2]);o.rotation.set(0,f[4],0);o.scale.set(1,f[3],1);o.updateMatrix();fm.setMatrixAt(i,o.matrix);a.set(FACE[f[5]],i*4)});g.setAttribute('face',new T.InstancedBufferAttribute(a,4));fm.receiveShadow=true;fm.computeBoundingSphere();z.g.add(fm);leds(z,lights);
 // Behind: two power strips, their cords and the network bundle.
 copies(z,q,k=>{for(const s of [-1,1]){k.add(new T.BoxGeometry(.17,6.2,.2),['powder',{color:'#262d33'}],s*1.06,3.6,-1.48);const m=['rubber',{color:s<0?'#2f62a8':'#a8392f',rough:.5}];for(let i=0;i<7;i++){const y=.8+i*.86;k.wire(m,[[s*1.04,y+.25,-1.6],[s*.92,y,-1.8],[s*.62,y-.05,-1.36]],.028,{seg:4,steps:4,caps:false})}}
  for(const [x,c] of [[-.8,'#3f86d8'],[.8,'#35b9b0']]){k.tube(['rubber',{color:c,rough:.55}],[[x,.6,-1.62],[x,7.1,-1.62]],.075,{seg:6,caps:false});for(let i=0;i<5;i++){const y=1+i*1.15;k.wire(['rubber',{color:c,rough:.55}],[[x,y+.3,-1.6],[x*.75,y+.05,-1.68],[x*.42,y,-1.3]],.026,{seg:4,steps:4,caps:false})}}},{fine:true,shadow:false,near:24});
 // The front row number on each rack, and a big letter on each row's end.
 for(const r of L.racks)z.sign(.9,.14,r.x,HF+6.955,r.z+r.face*1.812,(g,w,h)=>{g.fillStyle='#e9eef1';g.fillRect(0,0,w,h);write(g,r.id,w/2,h*.54,h*.8,'#10202b',{at:.5,weight:800})},{rot:r.face>0?undefined:[0,PI,0],px:110});
 W.ROWS.forEach((zz,i)=>{const e=L.racks.filter(r=>r.row===i).at(-1).x+1.31;for(const s of [-1,1]){z.k.box(['powder',{color:'#232b31'}],.05,6.9,3.5,s*(e+.03),HF+3.5,zz,{r:.015,s:1});z.sign(1.5,1.9,s*(e+.062),HF+5.2,zz,(g,w,h)=>{g.fillStyle='#14303f';g.fillRect(0,0,w,h);g.fillStyle='#55eafa';g.fillRect(0,h*.93,w,h*.07);write(g,'ABCDEF'[i],w/2,h*.42,h*.62,'#fff',{at:.5,weight:800});write(g,'ROW',w/2,h*.8,h*.12,'#a9d6e4',{at:.5,weight:700})},{rot:[0,s*PI/2,0],px:90})}})}

/* ---------- the server that slides out, and the gap to close ---------- */
/** One 2U server with its lid off, measured in inches: 17.2 wide, 3.4 high, 29 deep. The front faces +z. */
function server(liquid){return Rig.gear(k=>{
 const m=['steel',{color:'#8b969d',rough:.5}];k.box(m,17.2,.08,29,0,-1.62,0,{r:.02});for(const s of [-1,1])k.box(m,.08,3.3,29,s*8.56,0,0,{r:.02});k.box(m,17.2,3.3,.08,0,0,-14.5,{r:.02});k.box(['powder',{color:'#1b2126'}],17.4,3.4,.9,0,0,14.4,{r:.08});for(const s of [-1,1])k.box('aluminum',.5,2.6,1.1,s*9.2,0,15,{r:.16});
 for(let i=0;i<24;i++)k.box(['powder',{color:'#343d45'}],.58,2.8,.3,-7.6+i*.66,0,14.95,{r:.06,s:1});
 k.box(['plastic',{color:'#0f3d2c',rough:.55}],16.6,.07,17,0,-1.45,-5.4,{r:.02});
 // Six fans in a row, two processors, memory on both sides of each, two power supplies.
 for(let i=0;i<6;i++){const x=-7+i*2.8;k.box(['plastic',{color:'#15191c'}],2.6,3,1.4,x,.05,6.2,{r:.12});k.cyl(['plastic',{color:'#2c343a'}],1.18,.1,x,.05,6.95,{axis:'z'});k.cyl('steel',.42,.14,x,.05,6.98,{axis:'z'})}
 for(const s of [-1,1]){const x=s*3.9;if(liquid){k.box('copper',3.4,.5,3.4,x,-.95,-1.6,{r:.08});k.box('aluminum',3.6,.3,1.1,x,-.55,-1.6,{r:.06});for(const e of [-1,1]){k.cyl('brass',.24,.5,x+e*.9,-.35,-1.6);k.wire(['rubber',{color:e<0?'#2f6fd0':'#c8553f'}],[[x+e*.9,-.1,-1.6],[x+e*1.1,.8,-4.5],[s*7.6,.3,-9],[s*7.7,.2,-14]],.22,{seg:8})}}
  else{k.box('copper',3.5,.3,3.8,x,-1.05,-1.6,{r:.05});const f=[];for(let i=0;i<26;i++)f.push([x-1.65+i*.132,.25,-1.6]);k.many('aluminum',F.box(.03,2.3,3.7,.01,1),f);for(const e of [-1,1])k.cyl('copper',.12,3.4,x+e*.7,1.1,-1.6,{axis:'x'})}
  for(let i=0;i<8;i++)for(const e of [-1,1]){const q=x+e*(2.35+i*.0)+e*.0;k.box(['plastic',{color:'#1a4a7a',rough:.5}],.09,1.25,5.2,q+e*i*.17-e*.35,-.8,-1.6,{r:.02,s:1})}}
 for(const s of [-1,1]){k.box(m,3.3,1.5,8,s*6.6,-.7,-10.2,{r:.06});k.box(['plastic',{color:'#d79b2c'}],.5,.8,.3,s*7.6,-.6,-14.7,{r:.08})}for(let i=0;i<5;i++)k.box(['plastic',{color:'#20272c'}],.4,.7,5,-3+i*1.5,-1,-9.8,{r:.05});k.box('steel',1.6,.5,1.6,0,-1.1,-6,{r:.05})})}
function pulled(z,d,L){
 const r=L.racks.find(q=>isAt(q,PULL)),s=r.face,g=new T.Group(),m=server(d.liquid);g.add(m);g.userData.keep=true;const y=HF+3.6;g.position.set(r.x,y,r.z+s*.27);if(s<0)g.rotation.y=PI;z.g.add(g);z.hot('server',g);const home=g.position.z,k=In.kit(z.g);
 for(const e of [-1,1])k.box('galv',.03,.16,2.6,r.x+e*.77,y,r.z+s*.2,{r:.01});
 const put=v=>{g.position.z=home+s*v*2.05};put(z.N.st.server?1:0);z.N.moveServer=v=>{const a=(g.position.z-home)*s/2.05;z.N.run(.9,t=>put(a+(v-a)*t))}}
function filler(z,d,L){
 const r=L.racks.find(q=>isAt(q,GAP)),s=r.face,g=new T.Group(),k=In.kit(g);g.userData.keep=true;k.box(['powder',{color:'#2c353c',rough:.6}],1.5,.8,.06,0,0,0,{r:.02});for(const e of [-1,1])for(const q of [-.28,.28])k.cyl('steel',.03,.03,e*.71,q,.04,{axis:'z'});k.box(['paper',{color:'#dfe6ea'}],.5,.1,.012,0,.28,.034,{r:.004});g.position.set(r.x,HF+4,r.z+s*1.53);if(s<0)g.rotation.y=PI;z.g.add(g);
 const kk=In.kit(z.g);kk.add(new T.BoxGeometry(1.5,.82,.05),['foam',{color:'#07090b'}],r.x,HF+4,r.z-s*.9);z.hot('gap',g);const put=v=>{g.visible=v>.01;g.position.z=r.z+s*(1.53+(1-v)*1.1);g.position.y=HF+4-(1-v)*.5};put(z.N.st.gap?1:0);z.N.moveGap=v=>{const a=v?0:1;z.N.run(.7,t=>put(a+(v-a)*t))};
 // Warm air curling through the open space, drawn as soft streaks that only show while it is open.
 const n=26,pg=new T.PlaneGeometry(.03,.5),w=new T.InstancedMesh(pg,new T.MeshBasicMaterial({color:new T.Color('#ff8a4a').multiplyScalar(1.6),transparent:true,opacity:.55,depthWrite:false,side:T.DoubleSide}),n),o=new T.Object3D();w.frustumCulled=false;z.g.add(w);z.tick((dt,t)=>{w.visible=!z.N.st.gap;if(!w.visible)return;for(let i=0;i<n;i++){const u=(t*.42+hash(i))%1,a=(hash(i,2)-.5)*1.2,b=(hash(i,3)-.5)*.5;o.position.set(r.x+a*(1+u*.4),HF+4+b+u*u*1.5,r.z+s*(1.2+u*1.1));o.rotation.set(s*(-1.2+u*1.1),0,0);o.scale.setScalar(Math.sin(PI*u)*(.7+hash(i,4)*.6)+.001);o.updateMatrix();w.setMatrixAt(i,o.matrix)}w.instanceMatrix.needsUpdate=true})}

/* ---------- overhead ---------- */
function overhead(z,d){
 const k=z.k;W.ROWS.forEach((q,r)=>{
  P.tray(z,-23,23,HF+8.75,q,{w:1.5});still(k.box(['plastic',{color:'#e3ab1c',rough:.5}],46,.34,.42,0,HF+9.55,q+1.15,{r:.04}));   // fiber runs in the yellow channel
  for(const s of [-1,1])k.box(['aluminum',{color:'#aeb7bd'}],46.4,.44,.26,0,HF+10.4,q+s*.5,{r:.03})});
 // Two feeds, A and B, tapped once for each rack.
 const a=[],b=[];W.ROWS.forEach((q,r)=>{const n=r===0||r===5?16:17;for(let i=0;i<n;i++){const x=(i-(n-1)/2)*W.PITCH;a.push([x-.4,HF+10,q-.5]);b.push([x+.4,HF+10,q+.5])}});k.many(['paint',{color:'#2d62a8',coat:undefined}],new T.BoxGeometry(.5,.5,.42),a);k.many(['paint',{color:'#a8392f',coat:undefined}],new T.BoxGeometry(.5,.5,.42),b);
 const cord=F.tube([[0,0,0],[0,-1.4,0],[.12,-2.4,.2],[.1,-2.95,.3]],.045,{soft:true,seg:5,steps:5,caps:false});for(const [m,l] of [['#264f86',a],['#83302a',b]]){const o=k.many(['rubber',{color:m,rough:.5}],cord,l.map(p=>[p[0],p[1]-.2,p[2]]));o.layers.set(1);o.castShadow=false}
 // Sprinkler pipe with heads. The pipe stays dry until a detector says there is a fire.
 P.pipe(z,[[-45,16.1,-28.5],[45,16.1,-28.5]],.16,'fire');for(let i=0;i<7;i++){const x=-39+i*13;P.pipe(z,[[x,16.1,-28.5],[x,16.1,28]],.09,'fire',{seg:8})}const heads=[];for(let i=0;i<7;i++)for(let j=0;j<5;j++)heads.push([-39+i*13,15.86,-22+j*11.5]);k.many('brass',F.lathe([[0,.2],[.05,.2],[.05,.06],[.16,.04],[.16,0],[0,0]],{seg:10}),heads);
 const smoke=[];for(let i=0;i<5;i++)for(let j=0;j<3;j++)smoke.push([-34+i*17,17.9,-20+j*20]);k.many(['plastic',{color:'#f1f4f5'}],F.lathe([[0,0],[.2,0,.05],[.24,.12,.03],[.24,.2],[0,.2]],{seg:16}),smoke)}

/** The aisle roof and end frames when the aisles are closed in. */
function closed(z){
 const k=z.k,m=['aluminum',{color:'#c3ccd2'}],glass=['glass',{clear:.1,color:'#d4edf9'}],top=HF+7.36;for(const q of W.COLD){
  for(const s of [-1,1])k.box(m,46.4,.42,.12,0,HF+7.2,q+s*2.26,{r:.02});const bars=[];for(let i=0;i<=11;i++)bars.push([-23.1+i*4.2,top,q]);k.many(m,F.box(.14,.14,4.5,.02,1),bars);const p=still(k.box(glass,46.2,.035,4.5,0,top+.05,q,{r:.005}));p.castShadow=false;
  for(const s of [-1,1]){for(const e of [-1,1])k.box(m,.2,7.4,.16,s*23.2,HF+3.7,q+e*2.18,{r:.03});k.box(m,.2,.34,4.4,s*23.2,HF+7.3,q,{r:.03});P.sign(z,1.9,.44,s*23.36,HF+7.75,q,[0,s*PI/2,0],'COLD AISLE',`Air at ${deg(z.N.d.supply)}`,{px:110,edge:'#3fc6ff'})}}}

/* ---------- the room air handlers ---------- */
/** One air handler, 9.2 ft wide, front toward +z. */
function crah(k,open){
 const body=['paint',{color:'#d9dfe2',rough:.38}],dark=['powder',{color:'#1f272d'}];k.box(dark,9,.34,3.3,0,.17,0,{r:.02});k.box(body,9.2,.3,3.5,0,7.02,0,{r:.04});for(const s of [-1,1])k.box(body,.12,6.7,3.5,s*4.54,3.65,0,{r:.03});k.box(body,9.2,6.7,.1,0,3.65,-1.7,{r:.02});for(const s of [-1,1])k.box(body,.14,6.7,.14,s*1.53,3.65,1.62,{r:.02});
 // The open top, with pleated filters laid across it.
 for(const [w,d2,x,z] of [[9.2,.12,0,1.69],[9.2,.12,0,-1.69],[.12,3.4,4.54,0],[.12,3.4,-4.54,0]])k.box(body,w,.66,d2,x,7.47,z,{r:.03});const pl=[];for(let i=0;i<72;i++)pl.push([-4.36+i*.123,7.44,0,0,0,i%2?.34:-.34]);k.many(['media',{color:'#d8dcd6'}],new T.BoxGeometry(.016,.34,3.2),pl);k.add(new T.BoxGeometry(9,.02,3.3),dark,0,7.22,0);for(const x of [-2.27,0,2.27])k.box('galv',.1,.1,3.3,x,7.66,0,{r:.02});
 for(let i=0;i<3;i++){if(open&&i===1)continue;const x=(i-1)*3.03;leaf(k,x,1.78)}
 if(!open){k.box(dark,8.8,6.2,.05,0,3.6,1.5,{r:.01})}
 k.box(['paint',{color:'#46b8cc',rough:.4}],8.9,.07,.03,0,6.72,1.83,{r:.01})}
function leaf(k,x,q){const m=['paint',{color:'#e4e9eb',rough:.36}];k.box(m,2.96,6.36,.13,x,3.56,q,{r:.04});k.box('plastic',.13,.72,.14,x+1.2,3.7,q+.09,{r:.05});for(const y of [1.1,6])k.cyl('steel',.045,.34,x-1.45,y,q+.05)}
/** What is behind the middle door: the coil on a slant, copper headers, the water valve and the fans. */
function crahGuts(k){
 k.add(new T.BoxGeometry(8.9,6.4,.03),['paint',{color:'#a7b2b8',coat:undefined}],0,3.6,-1.62);k.box(['fins',{axis:'x',pitch:120}],8.6,4,.42,0,4.7,-.2,{rot:[.5,0,0],r:.02});for(const [y,q] of [[6.55,.78],[2.86,-1.2]])k.box('galv',8.7,.14,.6,0,y,q,{rot:[.5,0,0],r:.02});
 for(const [x,c] of [[-1.2,'#2f6fd0'],[-.86,'#86a8dc']]){k.tube('copper',[[x,2.5,.55],[x,6.3,.95]],.075,{seg:10});k.tube(['paint',{color:c,coat:undefined}],[[x,2.5,.55],[x,.4,.75]],.1,{seg:10})}k.cyl('brass',.15,.36,-1.2,1.9,.6);k.box(['paint',{color:'#e08a2c'}],.42,.5,.36,-1.2,2.3,.78,{r:.05});
 for(const x of [-2.9,0,2.9]){k.sleeve(['powder',{color:'#2a333a'}],1.1,.62,.08,x,1.2,-.2);const f=F.propeller(1,.34,7,{root:48,tip:30,chord:.8});const g=k.at(x,1.2,-.2);g.group.userData.keep=true;g.group.userData.fan=1;g.add(f,['plastic',{color:'#3a4650'}]);g.cyl(['paint',{color:'#cfd6da'}],.36,.44,0,0,0,{bevel:.04})}k.box('galv',8.8,.08,2.9,0,.8,-.1,{r:.02});k.box(['plastic',{color:'#f1f4f5'}],.5,.03,.5,.9,.9,.6)}
function handlers(z,d,L){
 const at=L.crah.map(c=>[c.x,HF,c.z,c.s<0?PI/2:-PI/2]),one=L.crah.findIndex(c=>c.s>0&&Math.abs(c.z+4.8)<.1);copies(z,at.filter((_,i)=>i!==one),k=>crah(k));
 const c=L.crah[one],g=new T.Group(),k=In.kit(g);g.position.set(c.x,HF,c.z);g.rotation.y=-PI/2;crah(k,true);crahGuts(k);const swing=new T.Group();swing.userData.keep=true;swing.position.set(-1.49,0,1.78);leaf(In.kit(swing),1.49,0);g.add(swing);z.g.add(g);z.hot('handler',swing);const put=v=>{swing.rotation.y=-v*1.9};put(z.N.st.crah?1:0);z.N.moveCrah=v=>{const a=-swing.rotation.y/1.9;z.N.run(1,t=>put(a+(v-a)*t))};
 const fans=[];g.traverse(q=>{if(q.userData.fan)fans.push(q)});z.tick(dt=>{if(!z.N.st.crahoff&&!z.N.st.still)for(const f of fans)f.rotation.y+=dt*9});
 L.crah.forEach((c,i)=>{const s=c.s,q=c.x-s*1.86,off=()=>z.N.st.crahoff&&i===one;z.sign(1.3,.78,q,HF+5.6,c.z+(s>0?-1:1)*0-s*0+(i===one?s*-3.03:0),(g2,w,h)=>{const o=z.N.o,dd=z.N.d,no=off()||z.N.st.still;g2.fillStyle='#07151e';g2.fillRect(0,0,w,h);g2.fillStyle=no?'#8b3a2e':'#12556a';g2.fillRect(0,0,w,h*.26);write(g2,'CRAH '+c.id.toUpperCase(),w*.05,h*.14,h*.17,'#fff');write(g2,no?'OFF':'RUN',w*.95,h*.14,h*.17,'#fff',{at:1});write(g2,'Supply',w*.05,h*.42,h*.13,'#9cc3d2');write(g2,no?'--':deg(dd.supply),w*.95,h*.42,h*.2,'#6fd8ff',{at:1});write(g2,'Return',w*.05,h*.65,h*.13,'#9cc3d2');write(g2,deg(W.airAt(dd,o,40,7,c.z,{id:'hall'})),w*.95,h*.65,h*.2,'#ffb066',{at:1});write(g2,no?'0 cfm':n0(o.cfm/(z.N.st.crahoff?11:12))+' cfm',w*.05,h*.88,h*.15,'#dff3fa')},{rot:[0,-s*PI/2,0],mat:'glow',live:true,px:150})});
 // The switch the visitor turns.
 const sw=new T.Group(),sk=In.kit(sw);sw.userData.keep=true;sk.box(['paint',{color:'#e7ecee'}],.5,.66,.2,0,0,0,{r:.04});sk.cyl(['gloss',{color:'#2e9e5b'}],.15,.1,0,.05,.13,{axis:'z'});sk.box('plastic',.07,.3,.12,0,.05,.2,{r:.03});sw.position.set(40.12,HF+5,-1.6);sw.rotation.y=-PI/2;z.g.add(sw);z.hot('crahoff',sw)}

/* ---------- the floor ---------- */
const PIT=[29,31,-8,-6];
function floorOf(z,d,o,st){
 const k=z.k,g=W.grates(d);P.floor(z,'tile',-45.75,45.75,-29.75,29.75,HF,[PIT]);
 // Grates: a frame, and slots that show the dark space under the floor.
 const c=document.createElement('canvas');c.width=c.height=256;const q=c.getContext('2d');q.fillStyle='#9aa4aa';q.fillRect(0,0,256,256);q.fillStyle='#0a0f13';for(let i=0;i<4;i++)for(let j=0;j<16;j++){q.beginPath();q.roundRect(14+i*58,14+j*14.4,52,8.4,4);q.fill()}q.strokeStyle='#5c676e';q.lineWidth=5;q.strokeRect(3,3,250,250);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;
 const m=new T.InstancedMesh(new T.PlaneGeometry(1.97,1.97).rotateX(-PI/2),new T.MeshStandardMaterial({map:t,roughness:.42,metalness:.5}),g.length),ob=new T.Object3D();g.forEach((p,i)=>{ob.position.set(p.x,HF+.006,p.z);ob.updateMatrix();m.setMatrixAt(i,ob.matrix)});still(m);m.computeBoundingSphere();z.g.add(m);
 // Tape on the floor marks the cold side.
 for(const a of W.COLD)for(const s of [-1,1])still(k.add(new T.BoxGeometry(46,.004,.09),['paint',{color:'#3f8fd6',coat:undefined}],0,HF+.004,a+s*2.12));
 // The one tile that lifts out, on its two suction cups.
 const l=new T.Group(),lk=In.kit(l);l.userData.keep=true;lk.box(['steel',{color:'#98a2a8'}],1.97,.11,1.97,0,-.062,0,{r:.015});still(lk.add(new T.PlaneGeometry(1.95,1.95).rotateX(-PI/2),P.floorMat('tile'),0,.002,0));for(const s of [-1,1]){lk.cyl('rubber',.26,.09,s*.42,.05,0);lk.cyl(['gloss',{color:'#d6402f'}],.2,.09,s*.42,.13,0)}lk.box(['gloss',{color:'#d6402f'}],1,.1,.14,0,.26,0,{r:.04});for(const s of [-1,1])lk.box(['gloss',{color:'#d6402f'}],.1,.16,.14,s*.42,.2,0,{r:.03});l.position.set(30,HF,-7);z.g.add(l);z.hot('tile',l);
 const put=v=>{const a=Math.min(1,v*1.7),b=Math.max(0,v*1.7-.7);l.position.set(30+b*2.3,HF+a*1.1*(1-b)+b*1.03,-7);l.rotation.z=-b*1.32};put(st.tile?1:0);z.N.moveTile=v=>{const a=v?0:1;z.N.run(1.4,t=>put(a+(v-a)*t))};
 // Under it: slab, posts, the frame that carries the tiles, chilled water, cable, and a rope that senses water.
 const u=In.kit(z.g);still(u.add(new T.PlaneGeometry(14,14).rotateX(-PI/2),['concrete',{color:'#6f767b'}],30,.01,-7));const ped=[];for(let i=0;i<=6;i++)for(let j=0;j<=6;j++)ped.push([25+i*2-1,.72,-12+j*2-1]);u.many('galv',F.merge([[F.cyl(.055,1.44,{seg:8})],[F.box(.4,.05,.4,.01,1),new T.Matrix4().makeTranslation(0,-.69,0)],[F.box(.3,.05,.3,.01,1),new T.Matrix4().makeTranslation(0,.7,0)]]),ped);
 const beams=[];for(let i=0;i<=6;i++){for(let j=0;j<6;j++){beams.push([24+i*2,1.46,-12+j*2]);beams.push([25+i*2,1.46,-13+j*2,0,PI/2,0])}}u.many('galv',F.box(.08,.1,1.9,.01,1),beams.filter(b=>!(b[0]>29&&b[0]<31&&b[2]>-8&&b[2]<-6)));
 for(const [dz,c2] of [[-8.4,'chs'],[-7.75,'chr']])P.pipe(z,[[23,.5,dz],[37,.5,dz]],.2,c2);u.wire(['rubber',{color:'#e87a1e',rough:.5}],[[24,.05,-6.4],[27,.05,-6.7],[30,.05,-6.3],[33,.05,-6.8],[37,.05,-6.5]],.035,{seg:6});for(let i=0;i<5;i++)u.wire(['rubber',{color:i%2?'#23282c':'#3b434a'}],[[23,.1+i*.02,-6.05+i*.09],[28,.1,-5.95+i*.09],[33,.1,-6.1+i*.09],[37,.1,-6+i*.09]],.045,{seg:5})}

/* ---------- liquid to the chips ---------- */
/** A coolant unit: a heat exchanger and pumps in a cabinet, 3.4 ft wide, 4 deep and 7 tall. The front faces +z. */
function coolant(k){
 const m=['powder',{color:'#37474f',rough:.45}],dark=['powder',{color:'#1d252b'}];k.box(dark,3.3,.3,3.9,0,.15,0);k.box(m,3.4,6.6,4,0,3.6,0,{r:.04});k.box(['powder',{color:'#465963',rough:.42}],3.2,6.3,.08,0,3.65,2.02,{r:.03});for(let i=0;i<10;i++)k.add(new T.BoxGeometry(2.6,.07,.03),dark,0,.9+i*.16,2.07);k.box('chrome',.08,.9,.14,1.35,3.6,2.12,{r:.03});for(const [x,q] of [[-1.1,1],[-.4,1],[.4,-1],[1.1,-1]]){k.cyl('stainless',.32,.14,x,6.97,q);k.cyl('steel',.26,.5,x,7.2,q)}}
function liquid(z,L){
 const Y=9.35,S=(a,r,c,o)=>P.pipe(z,a,r,c,o);W.ROWS.forEach((q,i)=>{const f=W.FRONT[i];S([[-23.4,Y,q-f*1.15],[27,Y,q-f*1.15]],.15,'cwr');S([[-23.4,Y+.5,q-f*1.6],[28.5,Y+.5,q-f*1.6]],.15,'hot')});
 S([[27,Y,-22],[27,Y,22]],.28,'cwr',{hang:18});S([[28.5,Y+.5,-22],[28.5,Y+.5,22]],.28,'hot',{hang:18});copies(z,L.cdu.map(c=>[c.x,HF,c.z,-PI/2]),coolant);
 // Toward the racks on one side, out to the coolers by the front walk on the other. The two waters never mix.
 for(const c of L.cdu){S([[c.x-1,HF+7,c.z-1.1],[c.x-1,Y,c.z-1.1],[27,Y,c.z-1.1]],.2,'cwr',{bend:.4});S([[c.x-1,HF+7,c.z-.4],[c.x-1,Y+.5,c.z-.4],[28.5,Y+.5,c.z-.4]],.2,'hot',{bend:.4});S([[c.x+1,HF+7,c.z+.4],[c.x+1,14.6,c.z+.4],[37,14.6,c.z+.4]],.2,'cwr',{bend:.4});S([[c.x+1,HF+7,c.z+1.1],[c.x+1,15.4,c.z+1.1],[38.4,15.4,c.z+1.1]],.2,'hot',{bend:.4})}
 S([[37,14.6,-16],[37,14.6,29.9]],.36,'cwr',{hang:18});S([[38.4,15.4,-16],[38.4,15.4,29.9]],.36,'hot',{hang:18});
 L.cdu.forEach((c,i)=>{const g=new T.Group(),k=In.kit(g);g.userData.keep=c.z===5;k.box(['powder',{color:'#12181c'}],1.9,1.36,.06,0,0,0,{r:.03});g.position.set(c.x-2.08,HF+4.9,c.z);g.rotation.y=-PI/2;z.g.add(g);if(c.z===5)z.hot('cdu',g);z.sign(1.76,1.22,c.x-2.115,HF+4.9,c.z,(g,w,h)=>{g.fillStyle='#07151e';g.fillRect(0,0,w,h);write(g,'COOLANT UNIT '+(i+1),w/2,h*.14,h*.13,'#9fe6f5',{at:.5});write(g,'Carrying',w*.06,h*.45,h*.12,'#9cc3d2');write(g,n0(z.N.o.liqTons/L.cdu.length)+' tons',w*.94,h*.45,h*.2,'#fff',{at:1,weight:800});write(g,'Leak check',w*.06,h*.78,h*.12,'#9cc3d2');write(g,'Dry',w*.94,h*.78,h*.18,'#7df0b0',{at:1,weight:800})},{rot:[0,-PI/2,0],mat:'glow',live:true,px:150})});
 // Two manifolds up the back of each rack, with a pair of hoses to each server.
 copies(z,L.racks.map(r=>[r.x,HF,r.z,r.face>0?0:PI]),k=>{for(const [x,c,y1,q1] of [[-.5,'#2f6fd0',7.75,-1.15],[.5,'#c8553f',8.25,-1.6]]){k.tube('stainless',[[x,.7,-1.68],[x,6.9,-1.68],[x,y1,q1]],.055,{seg:6,bend:.2,caps:false});for(let i=0;i<9;i++){const y=1+i*.66;k.wire(['rubber',{color:c,rough:.5}],[[x,y,-1.68],[x*.7,y-.06,-1.8],[x*.42,y,-1.24]],.03,{seg:4,steps:4,caps:false})}}},{fine:true,shadow:false,near:24})}

/* ---------- walls of the hall, lamps, things left standing about ---------- */
function hall(z,d,o,st){
 const L=W.layout(d,o),k=z.k;floorOf(z,d,o,st);racks(z,d,L);pulled(z,d,L);filler(z,d,L);overhead(z,d);handlers(z,d,L);if(d.liquid)liquid(z,L);
 P.ceiling(z,-45.8,45.8,-29.8,29.8,18.7,{open:true,pitch:6.5});const list=[];for(const a of [-25,-16,-8,0,8,16,25])for(let i=0;i<6;i++)list.push([-20+i*8,13.4,a,1]);for(const s of [-1,1])for(let j=0;j<7;j++)list.push([s*32,13.4,-24+j*8,0]);P.lamps(z,list,{len:5,drop:4.6,power:64,every:1,lamp:{far:30}});
 // Inlet sensor with a small screen.
 const p=new T.Group(),pk=In.kit(p);p.userData.keep=true;pk.box(['plastic',{color:'#f1f4f5'}],.52,.32,.1,0,0,0,{r:.05});p.position.set(10.8,HF+5.6,2.14);p.rotation.y=PI;z.g.add(p);z.hot('probe',p);z.sign(.44,.22,10.8,HF+5.62,2.082,(g,w,h)=>{const v=z.N.o.inlet;g.fillStyle='#07151e';g.fillRect(0,0,w,h);write(g,deg(v),w/2,h*.54,h*.72,v>80.6?'#ff8a6a':'#7df0b0',{at:.5})},{rot:[0,PI,0],mat:'glow',live:true,px:320});
 // By the door: exit, extinguisher, the emergency stop under its cover, and the rules.
 P.exit(z,16.5,HF+9,29.6,[0,PI,0]);P.extinguisher(z,20.2,HF+2.2,29.74,[0,PI,0]);k.box(['gloss',{color:'#d3a514'}],.7,.7,.3,12.6,HF+4.2,29.62,{r:.05});k.cyl(['gloss',{color:'#c4251b'}],.2,.14,12.6,HF+4.2,29.43,{axis:'z'});still(k.box(['glass',{clear:.16}],.6,.6,.3,12.6,HF+4.2,29.36,{r:.04}));P.label(z,1.1,.62,12.6,HF+5.2,29.735,[0,PI,0],'danger',['EMERGENCY POWER OFF','Stops the whole hall']);P.label(z,1.3,.86,10.6,HF+5.05,29.735,[0,PI,0],'notice',['Hearing protection','recommended in this hall']);
 P.sign(z,2.6,.7,16.5,HF+10.1,29.72,[0,PI,0],'WAY OUT','To the ramp and the lobby');
 // A cart with a screen and keyboard, and a rolling step.
 const cart=k.at(31.5,HF,19,[0,-.7,0]);for(const y of [.55,3])cart.box('stainless',2.2,.08,1.5,0,y,0,{r:.03});for(const a of [-1,1])for(const c of [-1,1]){cart.cyl('stainless',.05,3,a*1,1.6,c*.65);cart.cyl('rubber',.17,.1,a*1,.17,c*.65,{axis:'x'})}cart.box(['plastic',{color:'#1a1f24'}],1.3,.05,.5,0,3.08,.35,{r:.02});P.monitor(z,31.5,HF+3.04,19,-.7,1.3,(g,w,h)=>{g.fillStyle='#0b2230';g.fillRect(0,0,w,h);write(g,'Rack C04',w*.07,h*.16,h*.12,'#9fe6f5');write(g,'Inlet '+deg(z.N.o.inlet),w*.07,h*.42,h*.17,'#fff');write(g,z.N.st.gap?'Blank panel fitted':'Open space at U28',w*.07,h*.68,h*.12,z.N.st.gap?'#7df0b0':'#ffc46b',{max:w*.86})});
 const s=k.at(-31,HF,24,[0,.5,0]),lm=['paint',{color:'#e0a51f'}];for(let i=0;i<4;i++)s.box(['steel',{}],1.9,.1,.8,0,.9+i*.9,-i*.75,{r:.02});for(const a of [-1,1]){s.tube(lm,[[a*.95,.1,.55],[a*.95,3.7,-2.5],[a*.95,6.6,-2.5],[a*.95,6.6,-3.3],[a*.95,.1,-3.3]],.07,{bend:.25,seg:8});for(const c of [.4,-3.2])s.cyl('rubber',.2,.12,a*.95,.2,c,{axis:'x'})}}

/** The part that changes when the aisles are closed in or opened up. */
function aisles(z,d){
 if(d.wrap)closed(z);
 // The control: opens and closes the aisles, by the row end where you walk in.
 const b=new T.Group(),bk=In.kit(b);b.userData.keep=true;bk.box(['paint',{color:'#e7ecee'}],.66,.9,.22,0,0,0,{r:.05});bk.cyl(['gloss',{color:d.wrap?'#2e9e5b':'#e0a51f'}],.19,.12,0,.12,.14,{axis:'z'});b.position.set(23.1,HF+4.6,3.4);b.rotation.y=PI/2;z.g.add(b);z.hot('wrap',b);z.sign(.52,.2,23.22,HF+4.3,3.4,(g,w,h)=>{g.fillStyle='#fff';g.fillRect(0,0,w,h);write(g,z.N.d.wrap?'AISLE CLOSED':'AISLE OPEN',w/2,h/2,h*.5,'#14212b',{at:.5,max:w*.9})},{rot:[0,PI/2,0],live:true,px:260});}

Object.assign(In.dataZones=In.dataZones||{},{hall:{key:d=>String(d.liquid),make:hall,paper:2048},aisles:{key:d=>String(d.wrap),make:aisles,paper:512}});   // the files of a building can load in any order
Object.assign(In.parts,{server,crah});
})();
