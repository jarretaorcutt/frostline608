function openWorkshop({show,tone,still,onResult,initial='inside'}){
 const topics=[
  ['Compressor','Low-pressure superheated vapor','Hot, high-pressure vapor','The compressor adds work. Vapor leaves hotter and at higher pressure. Follow the discharge line to the outdoor coil.','What should reach the compressor inlet?',['Liquid and vapor','Superheated vapor','High-pressure liquid'],1,'Liquid returning to the compressor risks damage. Superheat helps establish that the line contains vapor.'],
  ['Condenser','Hot, high-pressure vapor','High-pressure liquid','The outdoor coil rejects heat to the air. Vapor cools to saturation, condenses and typically leaves as subcooled liquid.','Where does the heat go?',['To outdoor air','Into the indoor air','Into the metering device'],0,'The outdoor coil rejects both the heat picked up indoors and the energy added by compression.'],
  ['Metering device','High-pressure liquid','Low-pressure liquid and vapor','A restriction meters flow and drops pressure. Some liquid flashes into vapor as the saturation temperature falls.','What exits this valve?',['Only high-pressure vapor','Only subcooled liquid','A low-pressure mixture'],2,'Flashing produces a mixture before the remaining liquid boils in the evaporator.'],
  ['Evaporator','Low-pressure liquid and vapor','Low-pressure superheated vapor','Indoor air gives up heat as refrigerant boils in the coil. After the last liquid evaporates, added heat raises the vapor temperature.','Where can you check evaporator outlet superheat?',['On the liquid line','On the suction line at the outlet','On the discharge line'],1,'Compare the outlet temperature with the dew temperature at the same pressure.']
 ];
 const diag=['#ff785b','#ffbf51','#599bff','#34e3ec'];
 const el=id=>document.getElementById(id);
 const b=(cmd,label,active=false)=>`<button type="button" data-w="${cmd}" class="${active?'wb-on':''}">${label}</button>`;
 let mode=initial,part=0,dispose=()=>{},chart=false,answers=[],viewer,pt,ac;
 show('Frostline 608  /  Technical lab','Inside the system','<div id="workshop"></div>',true,true);
 const box=el('workshop'),dialog=el('overlay');
 dialog.classList.add('technical');
 dialog.addEventListener('close',()=>{dispose();dialog.classList.remove('technical')},{once:true});
 const tabs=[['inside','Cycle explorer'],['pt','P–T bench'],['controls','24 V controls'],['ai','Check AI']];
 const rail=()=>`<div class="w-tabs">${tabs.map(([k,v])=>b(k,v,k===mode)).join('')}</div>`;
 function draw(){
   dispose();viewer=null;dispose=()=>{};
   box.innerHTML=rail()+'<div class="w-grid"><div id="wScene"></div><div id="wSide"></div></div>';
   if(mode==='inside')cycle();else if(mode==='pt')temperature();else if(mode==='ai')challenge();else controls();
 }
 function cycle(){
   el('wScene').innerHTML=`<div id="wBoard"><div id="wOrbit" role="group" aria-label="Cooling cycle. Drag the view or use the rotate buttons."></div><div class="w-toolbar">${b('diagram',chart?'3D view':'Schematic')}${chart?'':b('spinL','↶ Rotate')+b('spinR','Rotate ↷')+b('explode','Separate')+b('home','Reset')+b('play',still?'Play':'Pause')}</div></div><div id="wLegend">${['Discharge','Liquid','Feed','Suction'].map((v,i)=>`<span style="--pipe:${diag[i]}">${v}</span>`).join('')}</div>`;
   if(!chart){
    try {viewer=buildChassis(el('wOrbit'),diag,still,select);dispose=viewer.dispose}
    catch(err){chart=true;cycle();el('wLegend').insertAdjacentHTML('beforeend','<small>3D needs WebGL 2. The interactive diagram is active.</small>');return}
   } else {
    el('wOrbit').innerHTML=`<svg viewBox="0 0 640 355" class="w-schematic" role="img" aria-label="Cooling loop runs clockwise from compressor to condenser to valve to evaporator and back">
    ${diag.map((c,i)=>`<g fill="${c}" stroke="${c}"><path d="${['M160 100H478','M480 100V255','M480 255H160','M160 255V100'][i]}" stroke-width="7"/><path d="M-12 -12L12 0L-12 12Z" transform="translate(${[320,480,320,160][i]} ${[100,178,255,178][i]}) rotate(${90*i})"/></g>`).join('')}
    <g text-anchor="middle" fill="#9ab1c8" font-size="16"><text x="320" y="46">High pressure</text><text x="320" y="321">Low pressure</text></g></svg>`+
    topics.map((x,i)=>`<button class="w-node" data-w="p${i}" style="left:${[25,75,75,25][i]}%;top:${[28,28,72,72][i]}%">${x[0]}</button>`).join('');
   }
   select(part)
 }
 function select(i){
   part=i;
   const [title,enter,exit,desc,q,opts,key,note]=topics[i],answer=answers[i];
   viewer?.select(i);
   box.querySelectorAll('.w-node').forEach((n,k)=>n.classList.toggle('wb-on',k===i));
   el('wSide').innerHTML=`<div class="w-tag">Split system · Cooling  /  0${i+1} of 04</div><h3>${title}</h3><div class="w-io"><strong style="color:${diag[(i+3)%4]}">IN</strong><span>${enter}</span><strong style="color:${diag[i]}">OUT</strong><span>${exit}</span></div><p>${desc}</p><strong>${q}</strong><div class="w-select">${opts.map((s,k)=>b('ans'+k,s,answer===k)).join('')}</div>
   <div role="status" class="w-response ${answer===key?'passed':''}">${answer==null?'':answer===key?'Correct. '+note:'Try again. '+note}</div><div class="w-actions">${b('next','Next component →')}${b('pt','Measure ΔT')}</div>`;
 }
 const rows=[[107,35],[118,40],[130,45],[143,50],[296,95],[318,100],[341,105],[365,110],[391,115],[418,120]];
 const choose=n=>Math.floor(Math.random()*n);
 function temperature(next=false){
   if(!pt||next){
    const lo=choose(4),hi=4+choose(6),sh=6+choose(12),sc=5+choose(11);
    pt={lo,hi,sh,sc,read:[false,false],lines:[rows[lo][1]+sh,rows[hi][1]-sc],values:['','']};
   }
   const {lo,hi,read,lines}=pt;
   el('wScene').innerHTML=`<div class="w-instrument"><div class="w-tag">R-410A  /  Cooling  /  Steady state</div>
    <div class="w-pair">${['Suction','Liquid'].map((name,i)=>`<div class="w-transducer" style="--pipe:${i?'#ffc458':'#5ce6ff'}"><span>${name} line</span><b>${rows[i?hi:lo][0]} <small>psig</small></b>
    <div class="w-copper ${read[i]?'clamped':''}"><i></i></div><div class="w-lcd">${read[i]?lines[i]:'––'} °F</div>${b('clamp'+i,read[i]?'Remove clamp':'Attach clamp',read[i])}</div>`).join('')}</div>
    <table><caption>Rounded R-410A saturation chart</caption><tbody><tr><th>psig</th>${rows.map(r=>`<td class="${r===rows[lo]||r===rows[hi]?'hi':''}">${r[0]}</td>`).join('')}</tr><tr><th>°F</th>${rows.map(r=>`<td>${r[1]}</td>`).join('')}</tr></tbody></table><small><a href="https://escostrapifiles.blob.core.windows.net/uploads/TP_Chart_091026_ce050d44c5.pdf#page=2" target="_blank" rel="noopener noreferrer">ESCO 2026 chart · p. 2 ↗</a> · Selected R-410A values. Use dew for superheat and bubble for subcooling on a split chart.</small></div>`;
   el('wSide').innerHTML=`<div class="w-tag">Refrigeration theory</div><h3>Read the line set</h3><p>Clamp both lines. Match each pressure to the chart, then calculate the two temperature differences.</p>
   <form id="wForm">${['Superheat','Subcooling'].map((v,i)=>`<label>${v} (°F)<input type="number" inputmode="decimal" required step="any" value="${pt.values[i]}" id="temp${i}"></label>`).join('')}<button class="wb-on">Check readings</button></form><div id="wFeedback" class="w-response" role="status"></div>
   <details><summary>Instructor hint</summary><p>Superheat = suction temperature − saturated vapor temperature. Subcooling = saturated liquid temperature − liquid temperature.</p></details>${b('newPT','New readings')}`;
   el('wForm').oninput=()=>{pt.values=[el('temp0').value,el('temp1').value]};
   el('wForm').onsubmit=e=>{
    e.preventDefault();const out=el('wFeedback');
    if(!read.every(Boolean)){out.textContent='You need both line temperatures. Attach the two clamps.';return}
    const [a,c]=pt.values.map(Number),correct=a===pt.sh&&c===pt.sc;
    out.classList.toggle('passed',correct);
    out.textContent=correct?`Correct. ${lines[0]} − ${rows[lo][1]} = ${pt.sh}°F superheat. ${rows[hi][1]} − ${lines[1]} = ${pt.sc}°F subcooling. Can you judge charge without the equipment target?`:
     `${a===pt.sh?'Superheat checks out.':`Recheck superheat. Subtract ${rows[lo][1]}°F from the suction reading.`} ${c===pt.sc?'Subcooling checks out.':`Recheck subcooling. Start with ${rows[hi][1]}°F, then subtract the liquid reading.`}`;
    onResult('pt',correct);tone(correct?'success':'pick');
   }
 }
 function controls(next=false){
   if(!ac||next)ac={fault:ac?(ac.fault+1+choose(3))%4:choose(4),probes:[null,null,null],active:-1};
   const {fault,probes,active}=ac;
   const ok=fault===3,volts=[fault>0?24:0,fault>1?24:0,ok?24:0];
   const names=['R','Y','K1-A1'];
   const opts=['No control supply','Call contact open','Permissive open','Normal operation'];
   const desc=['R is already at zero. There is no control voltage at the start of this path.','Voltage is present at R and absent at Y. The call contact did not close.','R and Y are energized. The drop occurs across the series permissive.','Voltage reaches K1 and the simulated coil pulls in.'];
   el('wScene').innerHTML=`<div class="w-instrument"><div class="w-tag">24 V AC  /  Requested cooling  /  Common reference</div>
   <div class="w-meter" role="status"><span>V ~</span><b>${active<0?'– – . –':volts[active].toFixed(1)}</b><span>${active<0?'Select a node':names[active]+' → C'}</span></div>
   <svg viewBox="0 0 570 202" class="ladder" role="img" aria-label="R to thermostat call to Y to series permissive to contactor coil K1 to common. Contacts shown in their normal reference states.">
   <g fill="none" stroke="#afc7dc" stroke-width="4"><path d="M40 78H112M112 78L159 51M166 78H288M288 78h52M340 78H488M488 127v40H40"/><circle cx="488" cy="102" r="24" fill="${ok?'#16a29c':'#102532'}"/><path d="M288 70V86M340 70V86M112 70V86M166 70V86"/></g>
   <g text-anchor="middle" font-size="16" fill="white"><text x="135" y="26">Call</text><text x="315" y="26">Permissive</text><text x="488" y="108">K1</text><text x="40" y="196">C</text><text x="460" y="153">A2</text><text x="325" y="192">Common</text></g>
   ${names.map((nm,i)=>`<g data-w="probe${i}" style="cursor:pointer" transform="translate(${[40,216,412][i]},78)"><circle r="22" fill="transparent"/><circle r="10" fill="${active===i?'#ffad44':'#33eaf2'}"/><text text-anchor="middle" y="34" font-size="17" fill="#91eeff">${nm}</text></g>`).join('')}<circle cx="40" cy="167" r="8" fill="#b1c8dc"/></svg>
   <div class="w-probes">${names.map((n,i)=>b('probe'+i,`${n} · ${probes[i]==null?'––':probes[i]+' V'}`,i===active)).join('')}</div>
   <small>Ideal circuit, intact common and coil. Contacts shown in their reference states. K1 ${ok?'pulled in':'released'}. Virtual meter only.</small></div>`;
   el('wSide').innerHTML=`<div class="w-tag">Electrical and controls</div><h3>Trace the call</h3><p>The thermostat should be calling for cooling. Probe R, Y and K1-A1 relative to C. Where does voltage disappear?</p><div class="w-select">${opts.map((o,i)=>b('fault'+i,o)).join('')}</div><div id="wFeedback" class="w-response" role="status"></div>${b('newAC','New circuit')}<small>Classroom model only. Never bypass a safety device.</small>`;
   ac.check=i=>{
    const out=el('wFeedback');
    if(probes.some(v=>v==null)){out.textContent='Complete all three readings first.';return}
    const correct=i===fault;
    out.classList.toggle('passed',correct);out.textContent=correct?'Correct. '+desc[fault]:'Try again. Find the first node that does not have 24 V, or confirm all three have it.';
    onResult('controls',correct);tone(correct?'success':'pick')
   };
   ac.probe=i=>{ac.active=i;ac.probes[i]=volts[i];controls()}
 }
let example=0,record=[];
 const critique=[
 ['01 / Pressure and temperature','R-410A · 118 psig suction · 52°F line','The suction line is 52°F. That means the superheat is 52°F and we need more refrigerant.','Which response is supported?',['Accept the stated superheat.','Calculate 12°F and request the equipment target.','Use liquid pressure to calculate superheat.'],1,'The rounded chart gives 40°F saturation. The difference is 52 − 40 = 12°F. One reading alone does not establish a charge fault.','P–T bench','pt'],
 ['02 / Electrical evidence','R–C 24 V · Y–C 24 V · K1-A1–C 0 V','The call never reached Y. Replace the thermostat.','Where would you focus in our model?',['The permissive between Y and K1-A1.','The transformer ahead of R.','The thermostat contact before Y.'],0,'Voltage reached Y. With common and the coil intact, the modeled drop is across the series permissive. Find out why it opened. Never bypass it.','24 V controls','controls'],
 ['03 / Small appliances','Sealed room A/C · 2.5 lb present · compressor failed · 2024 recovery device','With the mass method, this appliance needs 90% recovery because the fan still works.','What does the compressor evidence support?',['2.25 lb, because the fan runs.','1.25 lb, because half the system works.','2.00 lb, because the compressor is inoperative.'],2,'The fan does not establish compressor operation. With the specified device and a failed compressor, the small-appliance mass option uses 80% of 2.5 lb, or 2.00 lb.','Cycle explorer','inside'],
 ['04 / Evidence quality','Detector readings · joint 93 then 9 · coil 83 then 87','The joint must be leaking. It showed the biggest number.','What should the student say?',['The largest number always wins.','The coil is the stronger lead. Confirm it independently.','Both sites have proven leaks.'],1,'The coil signal repeats. A high reading by itself may be transient. This decision identifies a lead for confirmation.','Cycle explorer','inside']
 ];
 function challenge(){
   const [n,facts,claim,q,options,key,why,label,k]=critique[example];
   const done=record[example]===key;
   el('wScene').innerHTML=`<div class="w-instrument"><div class="w-tag">${n}</div><div class="w-evidence"><strong>Case record</strong><p>${facts}</p></div><div class="w-claim"><span class="w-tag">Sample AI answer · check for errors</span><p>“${claim}”</p></div><small>Scripted practice. No live AI connection. Verify a claim against instrument readings, source material and equipment documentation.</small></div>`;
   el('wSide').innerHTML=`<div class="w-tag">Evidence check  /  ${example+1} of 4</div><h3>Challenge the answer</h3><strong>${q}</strong><div class="w-select">${options.map((v,i)=>b('claim'+i,v,record[example]===i)).join('')}</div><div role="status" class="w-response ${done?'passed':''}">${done?'Correct. '+why:record[example]!=null?'Check which reading contradicts the claim and try again.':''}</div>${done?'<strong>Teach it back</strong><p>Which observation changed your mind? What would you still need to verify?</p>':''}<div class="w-actions">${b('advance','Next case →')}${b(k,label)}</div>`;
 }

 box.onclick=e=>{
  const cmd=e.target.closest('[data-w]')?.dataset.w;if(!cmd)return;
  const i=Number(cmd.slice(-1));
  if(tabs.some(([k])=>k===cmd)){mode=cmd;draw()}
  else if(cmd==='diagram'){chart=!chart;draw()}
  else if(/^p\d$/.test(cmd))select(i);
  else if(cmd==='next')select((part+1)%4);
  else if(cmd.startsWith('ans')){answers[part]=i;const yes=i===topics[part][6];onResult('part'+part,yes);tone(yes?'success':'pick');select(part)}
  else if(cmd.startsWith('clamp')){pt.read[i]=!pt.read[i];temperature()}
  else if(cmd==='newPT')temperature(true);
  else if(cmd.startsWith('claim')){record[example]=i;const yes=critique[example][5]===i;onResult('claim'+example,yes);tone(yes?'success':'pick');challenge()}
  else if(cmd==='advance'){example=(example+1)%4;challenge()}
  else if(cmd==='newAC')controls(true);
  else if(cmd.startsWith('probe'))ac.probe(i);
  else if(cmd.startsWith('fault'))ac.check(i);
  else viewer?.command(cmd,e.target);
  const nextFocus=box.querySelector(`[data-w="${cmd}"]`);
  if(!e.target.isConnected)nextFocus?.focus({preventScroll:true});
 };
 draw()
}


function buildChassis(host,palette,still,selectPart){
 const T=THREE,PI=Math.PI,V=(...a)=>new T.Vector3(...a);
 const renderer=new T.WebGLRenderer({antialias:true,alpha:true,powerPreference:'low-power'});
 const canvas=renderer.domElement;
 host.appendChild(canvas);canvas.setAttribute('aria-hidden','true');canvas.title='Drag to rotate · Scroll to zoom · Select a component';
 const scene=new T.Scene(),cam=new T.OrthographicCamera(-5,5,4,-4,.1,100);
 const materials=new Map(),shapes=new Map(),flows=[],nodes=[],motors=[],shell=new T.Group();
 const mount=new T.Group();scene.add(mount);mount.add(shell);
 const base='#344856',steel='#8da3b0',chrome='#cad6dc',copper='#d8834b',rubber='#18232e',brass='#d79b39';
 const hemi=new T.HemisphereLight(0xe2f3ff,0x556b8d,1.75);scene.add(hemi);
 function light(c,i,x,y,z){const l=new T.DirectionalLight(c,i);l.position.set(x,y,z);scene.add(l)}
 light(0xfff3de,2.55,3,7,4);light(0x6edaff,2.6,-4,3,-4);light(0x779fff,1,7,0,-4);
 const mat=(color,m=.48,r=.32)=>{
  const k=color+m+'-'+r;
  if(!materials.has(k))materials.set(k,new T.MeshStandardMaterial({color,metalness:m,roughness:r,side:T.DoubleSide}));
  return materials.get(k)
 };
 function geo(type,...args){
  const k=type+args.join('/');
  if(!shapes.has(k))shapes.set(k,new T[type](...args));return shapes.get(k)
 }
 let section=0,parent=mount;
 function mesh(g,color,x=0,y=0,z=0,into=parent){
   const m=new T.Mesh(g,typeof color==='string'?mat(color):color);m.position.set(x,y,z);m.userData.id=section;into.add(m);return m
 }
 const box=(x,y,z,w,h,d,c)=>mesh(geo('BoxGeometry',w,h,d),c,x,y,z);
 const drum=(x,y,z,r,h,c,axis='y',r2=r)=>{
   const obj=mesh(geo('CylinderGeometry',r2,r,h,40),c,x,y,z);
   if(axis==='x')obj.rotation.z=-PI/2;if(axis==='z')obj.rotation.x=PI/2;return obj
 };
 const collar=(x,y,z,r,t,c,axis='y')=>{
  const m=mesh(geo('TorusGeometry',r,t,8,64),c,x,y,z);
  if(axis==='y')m.rotation.x=PI/2;if(axis==='x')m.rotation.y=PI/2;return m
 };
 function repeat(g,c,count,pose){
  const m=new T.InstancedMesh(g,mat(c),count),dummy=new T.Object3D();m.userData.id=section;
  for(let i=0;i<count;i++){pose(dummy,i);dummy.updateMatrix();m.setMatrixAt(i,dummy.matrix)}
  parent.add(m);return m
 }
 function pipe(pts,r,color,flow=false,elbow=.146){
  const p=pts.map(t=>V(...t)),curve=new T.CurvePath();let from=p[0];
  for(let i=1;i<p.length-1;i++){
   const b=p[i],a=p[i-1],c=p[i+1],radius=Math.min(elbow,b.distanceTo(a)*.45,b.distanceTo(c)*.45);
   const start=b.clone().lerp(a,radius/a.distanceTo(b)),end=b.clone().lerp(c,radius/b.distanceTo(c));
   curve.add(new T.LineCurve3(from,start));curve.add(new T.QuadraticBezierCurve3(start,b,end));from=end
  }
  curve.add(new T.LineCurve3(from,p.at(-1)));
  const tube=mesh(new T.TubeGeometry(curve,Math.max(24,pts.length*9),r,12,false),flow?mat(color,.18,.28):color);
  if(flow){
   const length=curve.getLength(),n=Math.max(2,Math.floor(length/.8));
   const pts=curve.getSpacedPoints(400);
   const glow=new T.MeshBasicMaterial({color:0xfffdeb});
   for(let i=0;i<n;i++){
    const bead=mesh(geo('SphereGeometry',r*1.17,10,8),glow);
    flows.push({bead,pts,u:i/n,length})
   }
  }
  return tube
 }
 // Two open cabinet frames and the removable fan deck.
 section=1;
 function frame(cx,w,z,d){
  box(cx,-1.39,z,w,.15,d,steel);box(cx,-1.29,z,w-.12,.06,d-.14,base);
  for(const s of [-1,1])for(const t of [-1,1]){
    const x=cx+s*(w/2-.12),zz=z+t*(d/2-.12);
    box(x,-1.55,zz,.31,.19,.3,rubber);
    if(t<0)box(x,-.035,zz,.09,2.62,.09,chrome);
    drum(x,-1.25,zz,.045,.03,chrome)
  }
 }
 frame(-1.98,3.48,0,2.94);
 function exchanger(x,y,z,w,h,count,depth,shade){
  const left=x-w/2,right=x+w/2,dy=h/(count-1);
  const a=Math.floor(w*21);
  repeat(geo('BoxGeometry',.014,h+.14,depth),shade,a,(o,i)=>o.position.set(left+.04+(w-.08)*i/(a-1),y,z));
  repeat(geo('CylinderGeometry',.046,.046,w+.16,12),copper,count,(o,i)=>{o.position.set(x,y-h/2+i*dy,z+depth*.42);o.rotation.z=PI/2});
  for(let i=0;i<count-1;i++){
    const sign=i%2?-1:1,dx=x+sign*(w/2+.08);
    const bend=mesh(geo('TorusGeometry',dy/2,.046,8,16,PI),copper,dx,y+h/2-dy*(i+.5),z+depth*.42);
    bend.rotation.z=-sign*PI/2;
  }
  for(const sign of [-1,1])box(x,y+sign*(h/2+.1),z,w+.18,.065,depth+.035,steel);
 }
 exchanger(-1.98,-.03,-1.06,2.82,1.99,10,.32,'#7f9da8');
 repeat(geo('BoxGeometry',.25,2.15,.015),'#627d8a',48,(o,i)=>o.position.set(-3.49,-.03,-.77+i*.042));
 repeat(geo('CylinderGeometry',.038,.038,2.02,12),copper,10,(o,i)=>{o.position.set(-3.37,-1.025+i*1.99/9,.21);o.rotation.x=PI/2});
 box(-3.49,-.03,1.23,.24,2.28,.057,steel);
 // Upper axial fan, curved blades with pitch, hub, radial safety grille.
 parent=shell;
 function fan(x,y,z,r){
   const rot=new T.Group();rot.position.set(x,y,z);parent.add(rot);motors.push(rot);
   const blade=new T.Shape();
   blade.moveTo(.08,-.05);blade.bezierCurveTo(.55,-.33,.92,-.30,1.02,-.1);
   blade.bezierCurveTo(1.07,.11,.98,.24,.8,.27);blade.lineTo(.14,.09);blade.closePath();
   const bladeGeo=new T.ExtrudeGeometry(blade,{depth:.028,bevelEnabled:true,bevelSize:.01,bevelThickness:.012,bevelSegments:1});
   for(let i=0;i<5;i++){
    const g=new T.Group();rot.add(g);g.rotation.y=i*2*PI/5;
    const f=mesh(bladeGeo,'#475869',0,0,0,g);f.scale.setScalar(r*.88);f.rotation.x=PI*.405
   }
   drum(x,y-.14,z,.23,.28,rubber);drum(x,y+.02,z,.23,.1,chrome);
   collar(x,y,z,r,.067,steel);
   for(let j=1;j<=8;j++)collar(x,y+.145,z,r*j/8,.012,base);
   repeat(geo('BoxGeometry',r*2,.025,.025),base,6,(o,i)=>{o.position.set(x,y+.16,z);o.rotation.y=i*PI/6});
   drum(x,y+.16,z,.19,.052,base)
 }
 fan(-1.98,1.36,0,1.24);
 for(const s of [-1,1]){
   box(-1.98,1.25,s*1.36,3.48,.16,.18,base);
   box(-1.98+s*1.63,1.25,0,.2,.16,2.72,steel);
   box(-1.98+s*1.63,.01,1.35,.093,2.52,.09,steel);
   for(const t of [-1,1])box(-1.98+s*1.22,1.24,t*.82,1.04,.068,.08,base).rotation.y=-t*s*.61;
 }
 parent=mount;
 // Vertical hermetic compressor can with welded seam, resilient mounts and terminal box.
 section=0;
 const cx=-1.8,cz=.36;
 box(cx,-1.12,cz,1.25,.12,.95,rubber);
 for(const s of [-1,1])for(const t of [-1,1]){
   drum(cx+s*.55,-1.19,cz+t*.39,.096,.17,base);
   drum(cx+s*.55,-1.03,cz+t*.39,.046,.045,chrome)
 }
 drum(cx,-.35,cz,.493,1.36,mat('#1c2e3a',.43,.24));
 const cap=mesh(geo('SphereGeometry',.497,40,20),mat('#253944',.49,.24),cx,.34,cz);cap.scale.y=.44;
 collar(cx,.31,cz,.49,.03,steel);collar(cx,-.97,cz,.48,.023,rubber);
 drum(cx,-.66,cz,.497,.12,'#247790');
 box(cx+.11,-.15,cz+.49,.39,.46,.135,rubber);box(cx+.11,-.15,cz+.57,.32,.39,.038,base);
 for(let i=0;i<4;i++)box(cx+.11,-.075-i*.05,cz+.6,.22,.015,.01,i===0?'#ffbf38':chrome);
 drum(cx,.57,cz,.122,.16,copper);
 // Indoor coil. The feed enters at the lower left. Vapor exits at the upper left.
 section=3;frame(2.38,3.08,-.12,2.26);
 exchanger(2.38,-.22,.22,2.36,1.57,8,.42,'#74a9bd');
 for(const s of [-1,1])box(2.38+s*1.414,.0,-.46,.086,2.6,1.32,steel);
 box(2.38,.73,-.34,2.85,.094,1.68,base);box(2.38,1.34,-.34,3.06,.095,1.74,chrome);
 drum(2.38,1.035,-.25,.108,2.75,base,'x');
 const rotor=new T.Group();rotor.position.set(2.38,1.035,-.25);mount.add(rotor);motors.push(rotor);parent=rotor;
 repeat(geo('BoxGeometry',2.04,.067,.02),steel,23,(o,i)=>{const u=i*PI*2/23;o.position.set(0,.225*Math.cos(u),.225*Math.sin(u));o.rotation.x=u+.5});
 parent=mount;
 for(const sx of [-1,1])drum(2.38+sx*1.03,1.035,-.25,.256,.06,base,'x');
 drum(3.65,1.035,-.25,.218,.31,rubber,'x');
 // Four color-coded line sections. No service hose connections are implied.
 section=0;
 pipe([[cx,.64,cz],[cx,.87,cz],[-2.82,.87,cz],[-2.82,.87,-.58],[-3.65,.87,-.58],[-3.65,.965,-.926],[-3.47,.965,-.926]],.066,palette[0],true);
 section=1;
 pipe([[-3.47,-1.025,-.926],[-3.14,-1.025,-.926],[-3.14,-1.025,1.04],[-3.14,-.69,1.04],[.12,-.69,1.04]],.054,palette[1],true);
 section=2;
 drum(.32,-.69,1.04,.144,.4,brass,'x');drum(.32,-.52,1.04,.114,.31,brass);
 drum(.32,-.35,1.04,.23,.105,chrome);drum(.32,-.26,1.04,.217,.092,brass,'y',.115);
 for(const x of [.13,.51]){const nut=mesh(geo('CylinderGeometry',.146,.146,.11,6),brass,x,-.69,1.04);nut.rotation.z=PI/2}
 pipe([[.54,-.69,1.04],[.88,-.69,1.04],[.88,-1.005,1.04],[.88,-1.005,.396],[1.12,-1.005,.396]],.064,palette[2],true);
 section=3;
 pipe([[1.12,.565,.396],[.66,.565,.396],[.66,.565,.85],[-.94,.565,.85],[-.94,.13,.85],[-.94,.13,cz],[-1.31,.13,cz]],.094,palette[3],true);
 drum(-1.33,.13,cz,.124,.21,copper,'x');
 pipe([[.32,-.21,1.04],[.32,.22,1.04],[.52,.22,1.04],[.52,.645,1.04],[.03,.645,1.04],[.03,.645,.86]],.013,copper);
 drum(.03,.64,.85,.067,.37,copper,'x');
 // Shadow planes and leaders keep the inspection view readable under rotation.
 const ground=new T.GridHelper(16,32,0x334755,0x223845);ground.position.y=-1.68;ground.material.transparent=true;ground.material.opacity=.52;scene.add(ground);
 for(const x of [-1.98,2.38]){
  const shadow=mesh(geo('CircleGeometry',1,60),new T.MeshBasicMaterial({color:0x01070a,transparent:true,opacity:.55}),x,-1.674,0);
  shadow.rotation.x=-PI/2;shadow.scale.set(2.1,1.64,1)
 }
 const pins=[[-1.74,-.28,1],[ -3.04,.12,-.63],[.32,-.02,1.1],[2.71,-.21,.56]];
 for(let i=0;i<4;i++){
   const btn=document.createElement('button');btn.className='w-node pin';btn.dataset.w='p'+i;btn.textContent='0'+(i+1);
   btn.setAttribute('aria-label',['Compressor','Condenser','Metering device','Evaporator'][i]);btn.title=btn.getAttribute('aria-label');
   host.append(btn);nodes.push(btn)
 }
 let yaw=.28,tilt=.245,zoom=1,off=0,target=0,watch,dirty=true,running=!still,prev=0,time=0,w,h;
 const orig=V(0,.05,0);
 function resize(){
   w=host.clientWidth;h=host.clientHeight;
   if(w<1||h<1)return;
   renderer.setPixelRatio(Math.min(devicePixelRatio,1.65));renderer.setSize(w,h,false);dirty=true
 }
 const ro=new ResizeObserver(resize);ro.observe(host);resize();
 function loop(t){
   watch=requestAnimationFrame(loop);
   if(t-prev<31||!w||!h||document.hidden)return;
   const dt=Math.min(.05,(t-prev)/1000);prev=t;
   if(Math.abs(target-off)>.002){off=still?target:off+(target-off)*.22;dirty=true}
   if(!dirty&&!running)return;
   if(running){
    time+=dt;motors[0].rotation.y=time*2.4;motors[1].rotation.x=-time*3.6;
   }
   for(const f of flows)f.bead.position.copy(f.pts[Math.floor(((f.u+time*.72/f.length)%1)*400)]);
   if(dirty){
    const r=Math.max(4.53,2.24*w/h)/zoom+off*.23;
    cam.left=-r;cam.right=r;cam.top=r*h/w;cam.bottom=-cam.top;
    orig.y=.05+off*.43;cam.position.set(16*Math.sin(yaw)*Math.cos(tilt),16*Math.sin(tilt)+orig.y,16*Math.cos(yaw)*Math.cos(tilt));
    cam.lookAt(orig);cam.updateProjectionMatrix();cam.updateMatrixWorld();shell.position.y=off;
    pins.forEach((p,i)=>{const a=V(...p).project(cam);const x=w*(.5+a.x*.5),y=h*(.5-a.y*.5);
     nodes[i].style.left=Math.max(16,Math.min(w-16,x))+'px';nodes[i].style.top=Math.max(16,Math.min(h-16,y))+'px'});
    dirty=false
   }
   renderer.render(scene,cam)
 }
 const ray=new T.Raycaster();let drag;
 canvas.onpointerdown=e=>{drag={id:e.pointerId,x:e.clientX,y:e.clientY,yaw,tilt};canvas.setPointerCapture(e.pointerId)};
 canvas.onpointermove=e=>{
   if(!drag||drag.id!==e.pointerId)return;
   yaw=drag.yaw-(e.clientX-drag.x)*.008;tilt=Math.min(1.35,Math.max(-.05,drag.tilt+(e.clientY-drag.y)*.008));dirty=true
 };
 canvas.onpointercancel=()=>drag=null;
 canvas.onpointerup=e=>{
   if(!drag)return;
   if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<5){
    const r=canvas.getBoundingClientRect();ray.setFromCamera(new T.Vector2((e.clientX-r.left)/w*2-1,1-(e.clientY-r.top)/h*2),cam);
    const picked=ray.intersectObject(mount,true)[0];if(picked)selectPart(picked.object.userData.id)
   }
   drag=null
 };
 canvas.addEventListener('wheel',e=>{e.preventDefault();zoom=Math.max(.72,Math.min(2.5,zoom*Math.exp(-e.deltaY*.0015)));dirty=true},{passive:false});
 watch=requestAnimationFrame(loop);
 return {
  select:i=>nodes.forEach((n,j)=>n.setAttribute('aria-pressed',i===j)),
  command(cmd,btn){
   if(cmd==='spinL')yaw-=.4;
   if(cmd==='spinR')yaw+=.4;
   if(cmd==='home'){zoom=1;yaw=.28;tilt=.245;target=0;host.parentNode.querySelector('[data-w=explode]').textContent='Separate'}
   if(cmd==='explode'){target=target?0:1.12;btn.textContent=target?'Reassemble':'Separate'}
   if(cmd==='play'){running=!running;btn.textContent=running?'Pause':'Play'}
   dirty=true
  },
  dispose(){
   cancelAnimationFrame(watch);ro.disconnect();
   const gone=new Set();scene.traverse(m=>{if(m.isInstancedMesh)m.dispose();for(const r of [m.geometry,m.material])if(r&&!gone.has(r)){gone.add(r);r.dispose()}});
   renderer.dispose();renderer.forceContextLoss()
  }
 }
}
