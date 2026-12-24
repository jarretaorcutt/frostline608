/* Section 608 practice exam, part 10: the ozone layer. The world of scenes-land.js, from the sea up to the ozone, and a close look at what one chlorine atom does up there.
   The chemistry is the real cycle: Cl + O3 gives ClO + O2, then ClO + O gives Cl + O2. Sizes and heights are not to scale. */
(function(){
'use strict';
if(typeof THREE==='undefined')return;
const X=window.ExamScenes,Rig=window.Rig,T=THREE,{frame,mix,ease}=X.board,V3=(...a)=>new T.Vector3(...a);
Object.assign(Rig.PARTS,{r12up:Rig.PARTS.r12,fish:['Life in the sea','Ultraviolet light harms the tiny plants and young fish near the top of the water.'],chlorine:['Chlorine atom','Comes out of each round unchanged, so it can go again.'],o3:['Ozone molecule','Three oxygen atoms.'],o2:['Ordinary oxygen','Two oxygen atoms. It lets the harmful ultraviolet light pass.'],o1:['Loose oxygen atom','Sunlight breaks these off all the time up here.']});
const INK={C:'#3d464d',Cl:'#2fbf5c',F:'#ead95c',O:'#e8402f'},R={C:.17,Cl:.21,F:.14,O:.17},ball=new T.SphereGeometry(1,40,28);

/** The view from the ozone layer: black above, the thin bright line of the air, and cloud tops far below. */
const above=()=>{const m=new T.Mesh(new T.PlaneGeometry(160,90),new T.ShaderMaterial({depthWrite:false,uniforms:{rigT:Rig.clock,rigA:{value:Rig.noise()[0]}},vertexShader:'varying vec3 p;void main(){vec4 q=modelMatrix*vec4(position,1.);p=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}',fragmentShader:`uniform float rigT;uniform sampler2D rigA;varying vec3 p;
float h(vec2 q){return fract(sin(dot(q,vec2(12.9898,78.233)))*43758.5453);}
void main(){vec3 r=normalize(p-cameraPosition);float a=r.x/max(.05,-r.z),e=r.y/max(.05,-r.z),d=e+.175+.13*a*a;vec3 c;
 if(d>0.){c=vec3(.0014,.004,.017)+vec3(.05,.24,.82)*exp(-d*15.)*.85+vec3(.62,.84,1.)*exp(-d*52.);
  vec2 g=vec2(a,e)*46.,id=floor(g),j=vec2(h(id),h(id+7.3))-.5;c+=vec3(.85,.92,1.)*step(.86,h(id+3.1))*smoothstep(.09,.0,length(fract(g)-.5-j*.7))*smoothstep(.1,.24,d)*(.5+.3*sin(rigT*1.1+h(id)*40.));}
 else{float z=1./(-d+.045);vec2 g=vec2(a*z,z)*.052;float n=texture2D(rigA,g+vec2(0.,rigT*.0009)).b*.6+texture2D(rigA,g*3.1+.37).b*.4,w=smoothstep(.44,.66,n);
  c=mix(vec3(.012,.075,.21),vec3(.03,.17,.36),texture2D(rigA,g*.6).b);c=mix(c,mix(vec3(.42,.56,.72),vec3(.95,.97,1.),smoothstep(.5,.85,n)),w*.9);c=mix(c,vec3(.56,.80,1.),exp(d*21.)*.9);}
 gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`}));m.position.set(0,2,-16);m.renderOrder=-9;m.userData.loose=true;m.raycast=()=>{};return m};

X.def('sky',{front:true,title:'Ozone layer',idle:'A slice of the world, from the sea up to the ozone layer.',order:see=>['uv','layer','chlorine'].indexOf(see.show),
 build(c){
  const g=new T.Group(),lab=new T.Group(),w=X.land(),part=(n,p)=>{const q=new T.Group();q.name=q.userData.part=n;p.add(q);return q},mats={},moles=[];g.add(w.group,lab);w.fishes.name=w.fishes.userData.part='fish';
  for(const k in INK)mats[k]=new T.MeshPhysicalMaterial({color:INK[k],roughness:.34,clearcoat:.7,clearcoatRoughness:.22,emissive:INK[k],emissiveIntensity:.1});const bar=new T.MeshStandardMaterial({color:'#aab4ba',roughness:.4});
  const put=(p,geo,m,x=0,y=0,z=0,s=1)=>{const q=new T.Mesh(geo,m);q.position.set(x,y,z);q.scale.setScalar(s);q.castShadow=q.receiveShadow=true;p.add(q);return q},atom=(p,k,x,y,z,s=1)=>put(p,ball,mats[k],x,y,z,R[k]*s),stick=(p,a,b)=>{const d=V3(...b).sub(V3(...a)),q=put(p,new T.CylinderGeometry(.045,.045,d.length(),14),bar,...V3(...a).lerp(V3(...b),.5).toArray());q.quaternion.setFromUnitVectors(V3(0,1,0),d.normalize());return q};
  const r12=(p,name)=>{const m=part(name,p),A=[[.27,.2,.2,'Cl'],[-.27,.2,-.2,'Cl'],[.24,-.2,-.24,'F'],[-.24,-.2,.24,'F']];atom(m,'C',0,0,0);m.userData.a=A.map(([x,y,z,k])=>{const s=stick(m,[0,0,0],[x,y,z]);return{b:atom(m,k,x*1.25,y*1.25,z*1.25),s}});return m};
  const o3=(p,x,y,z)=>{const m=part('o3',p);m.position.set(x,y,z);m.userData.a=[[0,.11,0],[-.24,-.07,0],[.24,-.07,0]].map(a=>atom(m,'O',...a));m.rotation.y=.4;return m},pair=()=>{const m=part('o2',lab);atom(m,'O',-.16,0,0,1.45);atom(m,'O',.16,0,0,1.45);return m},single=()=>{const m=part('o1',lab);atom(m,'O',0,0,0,1.45);return m};
  // What drifts up from the old cooler
  const up=part('r12up',w.group);w.riders([0,1,2,3,4].map(()=>{const m=r12(up,'');delete m.userData.part;return m}));w.freon(false);
  const jet=w.plane(),fly=t=>{jet.position.set(mix(-3.6,.75,t),w.OZ-.05+.05*Math.sin(t*9),2.05);jet.rotation.set(.1*Math.sin(t*5),-.12,.03)};jet.visible=false;
  // The close look
  lab.add(above());const big=r12(lab,'r12');big.position.set(-1.75,2.3,0);big.scale.setScalar(1.5);const cl=part('chlorine',lab);atom(cl,'Cl',0,0,0,1.5);
  const ozs=[[-.1,2.45,0],[1.2,1.95,.2],[2.3,2.6,-.1]].map(a=>{const m=o3(lab,...a);m.scale.setScalar(1.45);return m}),lone=[[.45,3.3,.1],[1.75,2.9,.2],[2.9,3.4,0]].map(a=>{const m=single();m.position.set(...a);m.userData.at=a;return m}),pairs=ozs.map(pair),pairs2=ozs.map(pair),held=ozs.map(single);
  const beam=put(lab,new T.CylinderGeometry(.03,.03,2.6,10),new T.MeshBasicMaterial({color:'#c98bff',transparent:true,opacity:0}),-2.15,3.9,0);beam.rotation.z=.28;beam.castShadow=beam.receiveShadow=false;
  c.rig.tick(dt=>{if(w.group.visible)w.tick(dt)});
  const quiet=(show,q)=>{const deep=show==='chlorine',polar=/Antarctica/i.test(q?.q||'');w.group.visible=!deep;lab.visible=deep;w.polar(polar);w.rain(false);w.salt(false);w.freon(false);w.rays.show(0);w.rays.all(0);w.ozone.gap(polar?1.3:0,polar?2.7:1,polar?.85:0);jet.visible=polar;fly(0);
   big.userData.a.forEach(a=>{a.b.visible=a.s.visible=true});cl.visible=false;for(const m of ozs)m.visible=true;for(const m of lone){m.visible=true;m.position.set(...m.userData.at)}for(const m of [...pairs,...pairs2,...held])m.visible=false;beam.material.opacity=0};
  const home=frame([0,3.05,0],10.4,6.6,-9,6),close=frame([.45,2.55,0],6.2,3.2,-6,4),near=frame([-.75,2.4,0],4.4,2.5,-6,4);
  async function cycle(b){
   await b.fly(close,900);b.mark('want',['r12']);await b.go(900,t=>beam.material.opacity=t);const from=V3(-1.25,2.68,.4);big.userData.a[0].b.visible=big.userData.a[0].s.visible=false;cl.visible=true;cl.position.copy(from);b.mark('want',['chlorine']);const name=b.tag(()=>cl.position.clone().add(V3(0,.3,0)),'Chlorine',{dy:-34,top:true});beam.material.opacity=0;let n=0;
   for(let i=0;i<ozs.length;i++){const o=ozs[i],a=cl.position.clone(),hit=o.position.clone().add(V3(-.62,.02,.05));await b.go(1050,t=>cl.position.lerpVectors(a,hit,ease(t)));
    // It pulls one oxygen atom off. The other two drift away as ordinary oxygen.
    o.visible=false;const p=pairs[i],s0=o.position.clone(),oa=lone[i],h=held[i];p.visible=h.visible=true;n++;name.set?.('Chlorine monoxide');b.panel([['Ozone taken apart',String(n)],['The chlorine','unchanged, still going','','bad']]);await b.go(900,t=>{p.position.copy(s0).add(V3(.2+.5*t,-.5*t,.1*t));h.position.copy(cl.position).add(V3(.34,.06,0))});
    // A loose oxygen atom takes that one away, and the chlorine is free again.
    const q0=oa.position.clone(),meet=cl.position.clone().add(V3(.42,.36,0));await b.go(900,t=>{oa.position.lerpVectors(q0,meet,ease(t));h.position.copy(cl.position).add(V3(.34,.06,0))});oa.visible=h.visible=false;const p2=pairs2[i];p2.visible=true;name.set?.('Chlorine');await b.go(700,t=>p2.position.copy(meet).add(V3(.1*t,.7*t,0)))}
   b.panel([['Ozone taken apart here','3'],['One chlorine atom can do','over 100,000','','bad']])}
  return{group:g,get home(){return lab.visible?near:home},enter(){quiet('uv');c.rig.light?.(w.light)},leave(){c.rig.light?.('studio')},spot:see=>see.show==='chlorine'?'r12':see.show==='layer'?'cooler':'ozone',
   rest(){quiet('uv');w.rays.show(1)},
   // Before the answer the light only shows where the question already speaks of it.
   ask(see,q,b){quiet(see.show,q);const t=q?.q||'';if(see.show==='chlorine'){const A=big.userData.a,side=[[44,-50],[-52,-44],[58,46],[-56,44]];A.forEach((a,i)=>b.tag(()=>a.b.getWorldPosition(V3()),i<2?'Chlorine':'Fluorine',{dx:side[i][0],dy:side[i][1],top:true}));b.tag([-1.75,2.3,.26],'Carbon',{dy:92,top:true});b.tag('o3','Ozone',{dy:-54});return near}
    if(/ultraviolet|thinner/i.test(t))w.rays.show(1);return home},
   async tell(see,q,b){
    quiet(see.show,q);const t=q?.q||'';if(see.show==='chlorine')return cycle(b);await b.fly(home,800);
    if(see.show==='uv'){const all=/besides people/i.test(t),x=all?-.4:-.12;w.rays.show(1);b.tag([-2.6,w.OZ-.1,.4],'Most of it stops here',{dy:62,top:true});await b.wait(1700);await b.go(2200,s=>w.ozone.gap(x,all?9:1.35,(all?.8:1)*ease(s)));b.tag([x,w.OZ,.4],'Thin here',{dy:-34});await b.wait(500);
     if(all){b.mark('bad',['field','fish']);b.tag([3.1,1.02,.6],'Smaller harvests',{dy:-40});b.tag([-3.1,.3,1.92],'Life in the sea',{dy:-58})}else{b.mark('bad',['folk']);b.tag([.62,1.12,.9],/health/i.test(t)?'Skin cancer and cataracts':'It gets through to us',{dy:-46})}return}
    if(/Antarctica/i.test(t)){w.rays.show(1);b.mark('want',['probePlane']);const say=k=>b.panel([['Ozone at the plane',k?'low':'normal','',k?'bad':'good'],['Chlorine monoxide',k?'high':'low','left behind when chlorine breaks ozone',k?'bad':'good']]);say(0);await b.go(4200,s=>{fly(s);say(s>.6)},'line');b.tag([2.2,w.OZ+.2,.2],'Thin each spring',{dy:-46,dx:30});return}
    w.rain(true);w.salt(true);w.freon(true);b.mark('want',['cooler']);b.tag([-3.2,1,.4],'Sea salt<b>rain brings it back</b>',{dy:-22,dx:-62});b.tag([-.2,3.15,.45],'R-12<b>rain cannot touch it</b>',{dy:-30,dx:74});await b.wait(3000)}}},
 still(see,told,q){const ch=see.show==='chlorine',up=see.show==='layer'&&!/Antarctica/i.test(q?.q||''),thin=told&&!up&&!ch;
  if(up)return `<g font-family="Segoe UI,system-ui,sans-serif" font-size="18" fill="#edf6fb" text-anchor="middle"><path d="M40 90H600" stroke="#6f7bff" stroke-width="26" stroke-opacity=".7"/><text x="112" y="66">Ozone layer</text><path d="M40 330H320V360H40Z" fill="#1f6fb0"/><path d="M320 330H600V360H320Z" fill="#4f8a48"/><g fill="#c3d0d8"><circle cx="166" cy="190" r="24"/><circle cx="200" cy="176" r="32"/><circle cx="238" cy="188" r="26"/><rect x="146" y="186" width="116" height="26" rx="13"/></g><text x="86" y="318">Sea salt</text><text x="560" y="318">R-12</text>${told?`<path d="M120 300V238q0 -14 14 -14H146" stroke="#fff" stroke-width="5" fill="none"/><path d="M180 226v70M204 226v70M228 226v70" stroke="#5bb7e8" stroke-width="5" stroke-dasharray="10 9"/><path d="M196 300l8 14 8 -14z" fill="#5bb7e8"/><path d="M500 326V118" stroke="#ffc759" stroke-width="7"/><path d="M486 122l14 -26 14 26z" fill="#ffc759"/><text x="290" y="278" text-anchor="start">Rain brings</text><text x="290" y="300" text-anchor="start">salt back</text><text x="484" y="190" fill="#ffc759" text-anchor="end">Rain cannot</text><text x="484" y="212" fill="#ffc759" text-anchor="end">touch R-12</text>`:''}</g>`;
  return ch?`<g font-family="Segoe UI,system-ui,sans-serif" font-size="19" text-anchor="middle" fill="#0b161f" font-weight="700"><circle cx="150" cy="200" r="46" fill="#3fd06a"/><text x="150" y="207">Cl</text><g fill="#f0503f"><circle cx="330" cy="172" r="36"/><circle cx="288" cy="232" r="36"/><circle cx="372" cy="232" r="36"/></g><text x="330" y="179">O</text><text x="288" y="239">O</text><text x="372" y="239">O</text>${told?'<path d="M206 200H240" stroke="#ffc759" stroke-width="7"/><path d="M430 200H468" stroke="#ffc759" stroke-width="7"/><circle cx="540" cy="170" r="30" fill="#3fd06a"/><text x="540" y="177">Cl</text><g fill="#f0503f"><circle cx="516" cy="248" r="28"/><circle cx="564" cy="248" r="28"/></g><text x="320" y="340" fill="#edf6fb">One ozone gone. The chlorine goes on.</text>':''}</g>`:`<g font-family="Segoe UI,system-ui,sans-serif" font-size="18" fill="#edf6fb" text-anchor="middle"><circle cx="90" cy="60" r="34" fill="#ffe9a8"/><path d="M40 140H${thin?'330':'600'}M${thin?'450':'600'} 140H600" stroke="#6f7bff" stroke-width="26" stroke-opacity=".7"/><text x="180" y="178">Ozone layer</text><path d="M40 330H220V360H40Z" fill="#1f6fb0"/><path d="M220 330H600V360H220Z" fill="#4f8a48"/>${[120,200,280,390,520].map(x=>`<path d="M${x} 70V${thin&&x===390?326:126}" stroke="#c98bff" stroke-width="5" stroke-dasharray="10 8"/>`).join('')}${told?`<text x="402" y="${see.show==='uv'?312:180}" fill="#ffc759" text-anchor="start">${see.show==='uv'?'Gets through':'Thin here'}</text>`:''}</g>`}});
})();
