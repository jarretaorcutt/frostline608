/* Rig gear: a ladder diagram on a board, tied to the control compartment under it. Load gear/controls first.

   const L=Rig.Gear.ladder(b);  rig.add(L.group);  L.attach(rig);      b is Rig.Gear.controls()
   Lines are parts n3 to n16, one for each wire number. Symbols are parts sStat sFloat sHps sLps sCoil sK1 sK2 sComp sFan sCapH sCapF sXf sG sRelay.
   Whatever the compartment does, the drawing does: lines light up while they carry current, contacts close, switches open.
   L.link('n12') or L.link('w13')     light that wire number on the board and on the machine at the same time. null clears it.
                                      {unit:false} lights only the board, {board:false} only the machine
   L.net('w13')                       which number a wire, a line or a terminal carries
   L.twin('sHps')                     the machine part a symbol stands for, and the other way around
   L.leaveOff(true)                   the drawing as it was before the float switch was added
   L.floatTool()                      that missing symbol, to carry by hand.    L.spot('float')  where on the board things go, in feet
   Drawn the way the unit's own diagram would be: at rest, no power, switches first and the load last. */
(function(){
'use strict';
const T=THREE,Rig=window.Rig,PI=Math.PI,{form,V}=Rig,G=Rig.Gear||(Rig.Gear={}),P=Rig.prints||(Rig.prints={}),C=Rig.circuit;
const W=52,H=32,X0=-30.6,Y0=36.5,Z=-9.4,LX=4.5,RX=47.5,ROW={comp:27,capH:23.2,fan:20,capF:16.4,pri:13.6,sec:11.2,cool:7.2,blow:2.9};
const WHITE=['paint',{color:'#e3ecee'}],at=(x,y,z=.2)=>[X0+x,Y0+y,Z+z];
/* Every stretch of line: wire number, corners in inches from the bottom left of the board, and the machine wire whose current it carries. The corners run the way the current is drawn. */
const Y=ROW,SEG=[
 [3,[[LX,30.6],[LX,Y.comp]],'w1'],[3,[[LX,Y.comp],[8.6,Y.comp]],'top'],[3,[[LX,Y.comp],[LX,Y.pri],[21.2,Y.pri]],'w3'],
 [4,[[43.4,Y.comp],[RX,Y.comp]],'top'],[4,[[28.8,Y.pri],[RX,Y.pri],[RX,Y.comp]],'w4'],[4,[[RX,Y.comp],[RX,30.6]],'w2'],
 [5,[[10.4,Y.comp],[14,Y.comp]],'top'],[5,[[14,Y.comp],[22.8,Y.comp]],'w16'],[5,[[14,Y.comp],[14,Y.fan],[23.1,Y.fan]],'w20'],
 [6,[[27.2,Y.comp],[36,Y.comp]],'w17'],[6,[[36,Y.comp],[41.6,Y.comp]],'top'],[6,[[32.5,Y.capH],[36,Y.capH],[36,Y.comp]],'w18'],[6,[[26.9,Y.fan],[36,Y.fan],[36,Y.capH]],'w20'],[6,[[32.5,Y.capF],[36,Y.capF],[36,Y.fan]],'w22'],
 [7,[[25,24.8],[25,Y.capH],[31.7,Y.capH]],'w19'],[8,[[25,18.1],[25,Y.capF],[31.7,Y.capF]],'w22'],
 [10,[[21.2,Y.sec],[LX,Y.sec],[LX,Y.cool]],'low'],[10,[[LX,Y.cool],[8.6,Y.cool]],'w8'],[10,[[LX,Y.cool],[LX,Y.blow],[8.6,Y.blow]],'w9'],
 [11,[[10.4,Y.cool],[14.6,Y.cool]],'w11'],[12,[[17.6,Y.cool],[21.2,Y.cool]],'w12'],[13,[[24.2,Y.cool],[27.8,Y.cool]],'w13'],[14,[[30.8,Y.cool],[38.8,Y.cool]],'w14'],
 [15,[[42.2,Y.cool],[RX,Y.cool]],'w15'],[15,[[30.4,Y.blow],[RX,Y.blow],[RX,Y.cool]],'w9'],[15,[[RX,Y.cool],[RX,Y.sec],[28.8,Y.sec]],'low'],[16,[[10.4,Y.blow],[27.2,Y.blow]],'w9']];
const NETS=[...new Set(SEG.map(s=>s[0]))],TERM=n=>Object.keys(C.TERMINALS).find(t=>C.TERMINALS[t][0]===n),TAGS={3:[LX,20.4],4:[RX,20.4],5:[18.4,27],6:[38.8,27],7:[28.4,23.2],8:[28.4,16.4],10:[LX,9.2],11:[12.5,7.2],12:[19.4,7.2],13:[26,7.2],14:[34.8,7.2],15:[RX,9.2],16:[18.8,2.9]};
const WIRES_ON={};for(const w in C.WIRES){const n=C.TERMINALS[C.WIRES[w][0]][0];(WIRES_ON[n]=WIRES_ON[n]||[]).push(w)}
const TWIN={sStat:'thermostat',sFloat:'floatSwitch',sHps:'hps',sLps:'lps',sCoil:'coilK',sK1:'plunger',sK2:'plunger',sComp:'compressor',sFan:'fanMotor',sCapH:'capacitor',sCapF:'capacitor',sXf:'transformer',sG:'thermostat'};
const SPOT={float:[16.1,Y.cool],coil:[34.8,Y.cool],fan:[18.6,Y.fan],around:[22.7,Y.cool+2.9]};

/* ---------- the printed face ---------- */
P.ladder=(o={})=>Rig.print(2080,1280,(g,w,h)=>{const k=40,X=x=>x*k,Q=y=>h-y*k,say=s=>typeof window.T==='function'?window.T(s):s,t=(s,x,y,px,c='#cfe0e8',wt=700,al='center')=>{g.fillStyle=c;g.font=`${wt} ${px}px Inter,Arial,sans-serif`;g.textAlign=al;g.textBaseline='middle';g.fillText(say(s),X(x),Q(y))};
 g.fillStyle='#12222d';g.fillRect(0,0,w,h);g.strokeStyle='rgba(150,190,210,.075)';g.lineWidth=2;for(let x=0;x<=W;x+=2){g.beginPath();g.moveTo(X(x),0);g.lineTo(X(x),h);g.stroke()}for(let y=0;y<=H;y+=2){g.beginPath();g.moveTo(0,Q(y));g.lineTo(w,Q(y));g.stroke()}
 t('L1',LX-2.1,29.8,72,'#ff9a86',800);t('L2',RX+2.2,29.8,72,'#ff9a86',800);t('240 VOLTS',26,30.7,52,'#ff9a86',800);t('R',LX-2.1,10.2,72,'#ffce73',800);t('C',RX+2.2,10.2,72,'#ffce73',800);t('24 VOLTS',LX+1,12.45,48,'#ffce73',800,'left');
 t('CC',9.5,29.4,54);t('CC',42.5,29.4,54);t('COMP',25,27,47,'#fff',800);t('C',21.9,28.1,38);t('R',28.1,28.1,38);t('S',26,24.2,38);t('FAN',25,20,50,'#fff',800);t('45 µF',32.1,25.2,44);t('5 µF',32.1,18.4,44);t('TRANSFORMER',16.5,12.45,39);t('40 VA',32.6,12.45,42);
 t('Y',9.5,9.65,54);if(!o.noFloat)t('FLOAT',16.1,9.85,47);t('HPS',22.7,9.85,47);t('LPS',29.3,9.85,47);t('CC',40.5,7.2,56,'#fff',800);t('G',9.5,5.1,54);t('IFR',28.8,2.9,47,'#fff',800);t('indoor fan relay',35.2,1.35,35,'#9fb6c2',600);t('DRAWN AT REST, NO POWER',12.2,.95,30,'#8da5b2',700);
 for(const [y,on,s] of [[18.3,1,'LIGHTS MOVE: CURRENT'],[16.9,0,'STEADY: LIVE, NO CURRENT']]){g.strokeStyle=on?'#ff7a4e':'#c4573a';g.lineWidth=on?14:12;g.lineCap='round';g.beginPath();g.moveTo(X(5.7),Q(y));g.lineTo(X(8.1),Q(y));g.stroke();if(on){g.fillStyle='#fff3dc';for(const x of [6.1,7.3]){g.beginPath();g.ellipse(X(x),Q(y),15,8,0,0,7);g.fill()}}t(s,8.7,y,s.length>22?30:32,'#b9ccd6',700,'left')}},{roughness:.42});

/* ---------- one skin for everything that glows on the board ---------- */
/* st holds, for each stretch: is it lit, does current move in it, is it being pointed out, and is it the 24 volt side. */
const glow=n=>new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{rigT:Rig.clock,st:{value:Array.from({length:n},()=>new T.Vector4())},dim:{value:1}},
 vertexShader:`attribute float k;uniform vec4 st[${n}];varying vec4 s;varying vec2 u;varying vec3 n,e;void main(){s=st[int(k+.5)];u=uv;vec4 p=modelViewMatrix*vec4(position+normal*s.z*.24,1.);e=-p.xyz;n=normalMatrix*normal;gl_Position=projectionMatrix*p;}`,
 fragmentShader:`uniform float rigT,dim;varying vec4 s;varying vec2 u;varying vec3 n,e;void main(){float f=abs(dot(normalize(n),normalize(e))),h=pow(f,1.6),r=fract(u.x*.3-rigT*s.y*.9),p=smoothstep(0.,.08,r)*(1.-smoothstep(.08,.36,r))*step(.01,s.y);
 vec3 c=mix(vec3(1.,.19,.09),vec3(1.,.62,.12),s.w);c=mix(c*1.15,vec3(1.,.97,.86)*1.4,p*.7);c=mix(c,vec3(.03,.86,.9)*1.25,s.z*.94);gl_FragColor=vec4(c,max(s.x*dim*(.62+.38*p),s.z)*h);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`});
const ringPts=(x,y,r,a0=0,a1=PI*2,n=40)=>Array.from({length:n+1},(_,i)=>{const a=a0+(a1-a0)*i/n;return[x+Math.cos(a)*r,y+Math.sin(a)*r]});
const bumps=(x0,x1,y,n,s)=>{const w=(x1-x0)/n,p=[];for(let i=0;i<n;i++)for(let j=0;j<=8;j++){const a=PI*j/8;p.push([x0+w*(i+.5)-Math.cos(a)*w/2,y+s*Math.sin(a)*w*.62])}return p};

G.ladder=b=>{
 const refs={blade:{},bar:{}},shine=[],R=.13,facts={},face=P.ladder(facts);// shine: geometry for the one glowing mesh, with the number of its stretch
 const addShine=(pts,r=.3,soft)=>{const id=shine.length,g=form.tube(pts.map(p=>at(p[0],p[1],p[2])),r,{bend:.01,seg:8,soft,caps:false,steps:soft?Math.min(90,pts.length*2):4});g.setAttribute('k',new T.BufferAttribute(new Float32Array(g.attributes.position.count).fill(id),1));shine.push(g);return id};
 const seg=SEG.map(([n,pts,flow])=>({n,flow,id:addShine(pts)})),sym={};
 const g=Rig.gear((k,part)=>{
  const bd=part('board');bd.box('aluminum',W+2.2,.9,1.2,X0+W/2,Y0+H+.55,Z-.5,{r:.12});bd.box('aluminum',W+2.2,.9,1.2,X0+W/2,Y0-.55,Z-.5,{r:.12});for(const s of [0,1]){bd.box('aluminum',.9,H+2,1.2,X0+(s?W+.65:-.65),Y0+H/2,Z-.5,{r:.12});bd.box('aluminum',1.4,Y0+H-2,1.4,X0+(s?W-6:6),(Y0+H-2)/2,Z-1.8,{r:.12});bd.box(['powder',{color:'#22272b'}],2.4,.6,17,X0+(s?W-6:6),.3,Z-1.8,{r:.15})}bd.box(['paint',{color:'#12222d'}],W,H,.5,X0+W/2,Y0+H/2,Z-.32,{r:.02,s:1});bd.print(face,W,H,X0+W/2,Y0+H/2,Z-.05);
  for(const n of NETS){const q=part('n'+n),lines=[];for(const [m,pts] of SEG)if(m===n){q.tube(WHITE,pts.map(p=>at(...p)),R,{bend:.3,seg:8});lines.push(pts.map(p=>V(...at(...p))))}const S=SEG.filter(s=>s[0]===n);for(const [,pts] of S)for(const p of [pts[0],pts[pts.length-1]]){const meet=S.filter(s=>s[1].some(q=>q[0]===p[0]&&q[1]===p[1])).length;if(meet>1)q.ball(WHITE,.3,...at(...p))}q.group.userData.lines=lines}
  /** A symbol: what is drawn, and the box you can tap. */
  const s=(name,x,y,w,h,f)=>{const q=part(name);f(q);q.group.userData.tap=[x,y,w,h];sym[name]=[];return q};
  const BAR=new T.MeshBasicMaterial({color:'#ff9d5c'}),contact=(name,x,y)=>s(name,x,y,3.4,3.6,q=>{for(const d of [-.85,.85])q.box(WHITE,.26,2.5,.3,...at(x+d,y),{r:.05});const bar=q.at(...at(x,y,.34));bar.group.userData.keep=true;bar.box(BAR,1.6,.5,.26,0,0,0,{r:.06});refs.bar[name]=bar.group});
  contact('sK1',9.5,Y.comp);contact('sK2',42.5,Y.comp);contact('sStat',9.5,Y.cool);contact('sG',9.5,Y.blow);
  const sw=(name,x,y,kind)=>s(name,x,y-.6,3.6,3.8,q=>drawSwitch(q,x,y,kind,o=>refs.blade[name]=o));sw('sFloat',16.1,Y.cool,'float');sw('sHps',22.7,Y.cool,'dome');sw('sLps',29.3,Y.cool,'low');
  const ring=(name,x,y,r)=>{s(name,x,y,r*2+.6,r*2+.6,q=>q.tube(WHITE,ringPts(x,y,r).map(p=>at(...p)),R,{soft:true,seg:8,steps:60}));sym[name].push(addShine(ringPts(x,y,r),.34,true))};ring('sCoil',40.5,Y.cool,1.7);ring('sComp',25,Y.comp,2.2);ring('sFan',25,Y.fan,1.9);ring('sRelay',28.8,Y.blow,1.6);
  s('sXf',25,(Y.pri+Y.sec)/2,8.4,4.2,q=>{q.tube(WHITE,bumps(21.2,28.8,Y.pri,5,-1).map(p=>at(...p)),R,{soft:true,seg:8,steps:80});q.tube(WHITE,bumps(21.2,28.8,Y.sec,5,1).map(p=>at(...p)),R,{soft:true,seg:8,steps:80});for(const d of [-.14,.14])q.box(WHITE,7,.09,.16,...at(25,(Y.pri+Y.sec)/2+d),{r:0,s:1})});sym.sXf.push(addShine(bumps(21.2,28.8,Y.pri,5,-1),.3,true),addShine(bumps(21.2,28.8,Y.sec,5,1).reverse(),.3,true));
  for(const [name,y] of [['sCapH',Y.capH],['sCapF',Y.capF]])s(name,32.1,y,2.6,3.4,q=>{q.box(WHITE,.24,2.3,.3,...at(31.75,y),{r:.04});q.tube(WHITE,ringPts(34.4,y,2,PI*.81,PI*1.19,10).map(p=>at(...p)),R,{soft:true,seg:8,steps:16})});
  const pt=part('patch');pt.tube(WHITE,[at(14.6,Y.cool),at(17.6,Y.cool)],R,{seg:8});refs.patch=pt.group;pt.group.visible=false;
  // The same number tags the machine wears
  const list=NETS.map(n=>[G.wireTag(n,2.2),new T.Matrix4().makeTranslation(...at(TAGS[n][0],TAGS[n][1],n===12?.46:.45))]),tag=new T.Mesh(form.merge(list),P.numbers());tag.userData.keep=true;tag.userData.ghost=true;tag.renderOrder=4;k.group.add(tag);
  return refs});
 function drawSwitch(q,x,y,kind,keep){for(const d of [-1.5,1.5])q.ball(WHITE,.3,...at(x+d,y));const o=q.at(...at(x-1.5,y+.05,.3));o.group.userData.keep=true;o.tube(WHITE,[[0,0,0],[3,kind==='low'?-.36:.3,0]],.12,{seg:8});keep(o.group);q.tube(WHITE,[at(x+.2,y-.2,.12),at(x+.2,y-1.5,.12)],.07,{seg:6});if(kind==='float')q.ball(WHITE,.62,...at(x+.2,y-1.9,.1));else q.tube(WHITE,[...ringPts(x+.2,y-2.3,.95,0,PI,14),[x+1.15,y-2.3],[x-.75,y-2.3]].map(p=>at(p[0],p[1],.12)),.085,{soft:false,bend:.01,seg:6})}

 const group=new T.Group();group.add(g);const ink=glow(shine.length),lit=new T.Mesh(mergeK(shine),ink);lit.scale.setScalar(1/12);lit.renderOrder=3;lit.castShadow=false;lit.userData={keep:true,flow:true,ghost:true,loose:true};lit.raycast=()=>{};group.add(lit);
 // A bright frame around the number of the line being pointed out.
 const halo=new T.Mesh(frame(2.75,2.3,.42,.3),new T.MeshBasicMaterial({color:'#2be3ea',toneMapped:false}));halo.scale.setScalar(1/12);halo.visible=false;halo.castShadow=false;halo.raycast=()=>{};halo.userData={keep:true,ghost:true,loose:true};group.add(halo);
 // Thin lines and open symbols get a fatter place to tap.
 g.traverse(o=>{const d=o.userData;if(d.lines)o.traverse(m=>{if(m.isMesh)G.easyTap(m,d.lines,.5)});if(d.tap){const [x,y,w,h]=d.tap,box=new T.BoxGeometry(w,h,.3).translate(...at(x,y,.3));let one=false;o.traverse(m=>{if(m.isMesh&&!one&&!m.parent.userData.keep){one=true;G.tapShape(m,box)}})}});
 const st=ink.uniforms.st.value,cur={},goal={},L={group,refs,NETS,WIRES_ON,off:false,linked:null};
 L.net=x=>typeof x==='number'?x:/^n\d/.test(x)?+x.slice(1):C.WIRES[x]?C.TERMINALS[C.WIRES[x][0]][0]:C.TERMINALS[x]?.[0]??null;
 L.twin=x=>TWIN[x]||Object.keys(TWIN).find(k=>TWIN[k]===x)||null;L.wires=n=>WIRES_ON[n]||[];L.spot=k=>V(...at(...SPOT[k],.2)).multiplyScalar(1/12);
 L.link=(x,o={})=>{const n=x===null||x===undefined?null:L.net(x),here=o.board!==false,there=o.unit!==false;L.linked=n;for(const s of seg)st[s.id].z=here&&s.n===n?1:0;halo.visible=!!(n&&here&&TAGS[n]);if(halo.visible)halo.position.set(...at(TAGS[n][0],TAGS[n][1],.5)).multiplyScalar(1/12);b.show(n&&there?WIRES_ON[n]:null);ink.uniforms.dim.value=n&&here?.35:1;b.only(n&&there?WIRES_ON[n]:null);b.rig?.wake();return n};
 /** The drawing before anyone added the float switch: one plain line there instead. */
 L.leaveOff=v=>{if(!!v!==!!facts.noFloat){facts.noFloat=!!v;face.userData.redraw()}L.off=v;const f=find('sFloat');f.visible=!v;refs.patch.visible=v;b.rig?.shade()};const find=n=>{let f=null;g.traverse(o=>{if(!f&&o.userData.part===n)f=o});return f};
 L.floatTool=()=>{const t=Rig.gear(k=>{k.box(['paint',{color:'#58dcef'}],4.76,6.06,.2,0,-.55,-.34,{r:.5});k.box(['paint',{color:'#12222d'}],4.4,5.7,.2,0,-.55,-.2,{r:.4});for(const d of [-1.5,1.5])k.ball(WHITE,.32,d,0,.1);k.tube(WHITE,[[-1.5,.05,.2],[1.5,.1,.2]],.14,{seg:8});k.tube(WHITE,[[.2,-.2,.1],[.2,-1.5,.1]],.08,{seg:6});k.ball(['plastic',{color:'#f08a1d'}],.66,.2,-1.9,.1);k.print(Rig.print(300,90,(c,w,h)=>{c.fillStyle='#12222d';c.fillRect(0,0,w,h);c.fillStyle='#e6f0f4';c.font='800 66px Inter,Arial,sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(typeof window.T==='function'?window.T('FLOAT'):'FLOAT',w/2,h/2+3)},{roughness:.5}),2.8,.84,0,1.45,-.06)});t.userData.part='floatSymbol';return t};
 /** Is this line live, with or without current? On a printed drawing nobody has tested yet, the three lines past the first switch stay plain. */
 const hot=(n,s)=>!(L.atRest&&n>11&&n<15)&&s.hot(TERM(n))>(n>9?10:60);
 function read(s=b.s){const A=w=>w==='top'?s.amps(['w16','w20']):w==='low'?s.amps(['w8','w9']):s.amps(w);
  for(const q of seg){const on=A(q.flow)>.02?1:0;st[q.id].x=on||(hot(q.n,s)?.5:0);st[q.id].y=on;st[q.id].w=q.n>9?1:0}
  const on=(name,i,x,y,w)=>{const v=st[sym[name][i]];v.x=x?1:0;v.y=y?1:0;v.w=w};on('sCoil',0,s.coil>10,s.coil>10,1);on('sComp',0,s.amps('w16')>.02,s.comp.state==='run',0);on('sFan',0,s.amps('w20')>.02,s.fan.state==='run',0);on('sRelay',0,s.volts('G','C')>10,s.volts('G','C')>10,1);on('sXf',0,s.amps('w3')>.02,s.amps('w3')>.02,0);on('sXf',1,s.amps('w5')>.02,s.amps('w5')>.02,1);
  Object.assign(goal,{sK1:s.pulled||s.shut&&b.state.shut.includes('k1')?1:0,sK2:s.pulled?1:0,sStat:s.shut.stat?1:0,sG:s.shut.statG?1:0,sFloat:s.shut.float?0:1,sHps:s.shut.hps?0:1,sLps:s.shut.lps?0:1})}
 const put=()=>{for(const k in refs.bar){const v=cur[k]||0;refs.bar[k].scale.x=Math.max(.001,v);refs.bar[k].visible=v>.02}for(const k in refs.blade)refs.blade[k].rotation.z=L.atRest?0:(cur[k]||0)*(k==='sLps'?-.36:.5)};
 /** A printed drawing does not know which switch is open. true keeps every switch the way it was printed. */
 L.rest=v=>{L.atRest=!!v;read();put();b.rig?.wake()};
 L.sync=()=>{read();Object.assign(cur,goal);put()};
 L.attach=rig=>{rig.tick(dt=>{let moving=false;for(const k in goal){const d=goal[k]-(cur[k]||0);if(!d)continue;moving=true;cur[k]=Math.abs(d)<.004?goal[k]:(cur[k]||0)+d*Math.min(1,dt*(k[1]==='K'?24:11))}if(moving){put();rig.shade()}});b.on(s=>{read(s);if(rig.calm||rig.paused){Object.assign(cur,goal);put()}});L.sync();return L};
 L.sync();return L};
/** A flat rounded frame, w by h inches with the line t thick. */
function frame(w,h,r,t){const p=(S,w,h,r)=>{const x=-w/2,y=-h/2;S.moveTo(x+r,y);S.lineTo(x+w-r,y);S.quadraticCurveTo(x+w,y,x+w,y+r);S.lineTo(x+w,y+h-r);S.quadraticCurveTo(x+w,y+h,x+w-r,y+h);S.lineTo(x+r,y+h);S.quadraticCurveTo(x,y+h,x,y+h-r);S.lineTo(x,y+r);S.quadraticCurveTo(x,y,x+r,y);return S},s=p(new T.Shape,w+t*2,h+t*2,r+t);s.holes.push(p(new T.Path,w,h,r));return new T.ShapeGeometry(s,6)}
/** Join the glowing pieces and keep the number each one carries. */
function mergeK(list){const n=list.reduce((t,g)=>t+(g.index?g.index.count:g.attributes.position.count),0),out={position:new Float32Array(n*3),normal:new Float32Array(n*3),uv:new Float32Array(n*2),k:new Float32Array(n)};let i=0;for(const g of list){const q=g.index?g.toNonIndexed():g,c=q.attributes.position.count;for(const a in out)out[a].set(q.attributes[a].array,i*out[a].length/n);i+=c}const m=new T.BufferGeometry();for(const a in out)m.setAttribute(a,new T.BufferAttribute(out[a],a==='k'?1:a==='uv'?2:3));return m}

const where={3:'L1, after the disconnect',4:'L2, after the disconnect',5:'T1, below the contactor',6:'T2, below the contactor',7:'The compressor’s start wire',8:'The fan motor’s start wire',10:'R, 24 volts from the transformer',11:'Y, the call for cooling',12:'From the float switch to the high-pressure switch',13:'From one pressure switch to the next',14:'From the low-pressure switch to the contactor coil',15:'C, the common side',16:'G, the call for the indoor fan'};
Rig.PARTS=Object.assign(Rig.PARTS||{},{board:['Ladder diagram','The unit under it, drawn by what has to happen instead of where things are.'],floatSymbol:['Float switch symbol','Two dots and a blade, with a ball that lifts it.'],
 sStat:['Contact Y, on the board','The thermostat closes it to ask for cooling.'],sG:['Contact G, on the board','The thermostat closes it to run the indoor fan.'],sFloat:['FLOAT, on the board','The float switch in the drain pan.'],sHps:['HPS, on the board','The high-pressure switch.'],sLps:['LPS, on the board','The low-pressure switch.'],
 sCoil:['Coil CC, on the board','A circle is a load. This one is the contactor coil.'],sK1:['Left CC contact, on the board','Closes when coil CC is energized.'],sK2:['Right CC contact, on the board','Closes when coil CC is energized.'],sComp:['COMP, on the board','The compressor motor.'],sFan:['FAN, on the board','The outdoor fan motor.'],
 sCapH:['45 µF, on the board','The compressor side of the run capacitor.'],sCapF:['5 µF, on the board','The fan side of the run capacitor.'],sXf:['Transformer, on the board','240 volts on top, 24 volts below.'],sRelay:['IFR, on the board','The indoor fan relay. It sits with the indoor blower.']});
for(const n of NETS)Rig.PARTS['n'+n]=[`Line ${n}, on the board`,where[n]+'.'];
})();
