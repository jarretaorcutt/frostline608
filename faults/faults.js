/* Find the fault, part 2: the page. One system in the yard, one hidden fault, a tool tray and a clock.
   faults.html            a new call, starting with faults you have not found yet.      faults.html?call=417   that exact call, so a whole class can open the same one.
   The faults, what each check shows and the answers to wrong names are in cases.js. The readings come from rig/cycle.js. */
(()=>{
'use strict';
/** The one warning, in the same words everywhere: see make_site.py and tests/warning.js. */
const WARN='Practice here, not on a real machine. A real unit can shock, burn, poison or suffocate you, even switched off. Do not open one without training and a supervisor with you. If you are not trained, call a licensed technician.';
const host=document.querySelector('[data-faults]');if(!host||!window.Rig?.faults)return;
const X=Rig.faults,C=Rig.cycle,F=C.FAULTS,R=Math.round,KEY='frostline-faults-1',rush=/[?&]rush\b/.test(location.search);
const h=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!==undefined)e.innerHTML=x;return e},btn=(c,x,f)=>{const b=h('button',c,x);b.type='button';b.onclick=f;return b};
const store={get(){try{return JSON.parse(localStorage.getItem(KEY))||{}}catch{return{}}},put(v){try{localStorage.setItem(KEY,JSON.stringify(v))}catch{}}};
/** Practice minutes. They are rounded, and they are only there so that looking first pays off. */
const MIN={filter:2,coilOut:2,coilIn:5,joints:5,gauges:5,low:2,high:2,drier:3,air:3,amps:5,settle:15},WRONG=20;
/** The right repair first, then two that sound right, each with what is wrong with it. */
const FIX={
 leak:['Recover the charge, fix the leak, put in a new drier, pressure test with nitrogen, evacuate, then weigh in the charge',['Add refrigerant until the readings look right','It would leak out again. Refrigerant is never used up, so the leak has to be found and fixed.'],['Let the rest out into the air, then fill it fresh','Letting refrigerant out on purpose is against the law. It goes into a recovery cylinder.']],
 over:['Recover refrigerant into a cylinder until subcooling meets the data plate',['Let a little out into the air','That is venting, and it is against the law. It goes into a recovery cylinder.'],['Rinse the outdoor coil','This head pressure comes from extra liquid, not from dirt.']],
 filter:['Put in a clean filter, thaw any ice on the coil, then take the readings again',['Add refrigerant to bring suction pressure up','The charge is right. More would only overfill it.'],['Replace the TXV','Superheat is normal, so the valve is doing its job.']],
 condenser:['Lock out the power and prove it dead. Rinse the outdoor coil, then take the readings again',['Recover some refrigerant to bring head pressure down','The charge is right. That would leave it short.'],['Replace the compressor','The compressor is only pushing against a hot condenser. Clean the coil and the pressure comes down.']],
 drier:['Recover the charge, replace the drier, pressure test with nitrogen, evacuate, then weigh in the charge',['Add refrigerant to push more through','Plenty of liquid is already waiting behind the drier. More would only back up.'],['Clean the drier out with nitrogen','A plugged drier cannot be cleaned. It gets replaced.']],
 valves:['Confirm it with the maker’s test. Then recover the charge, replace the compressor and the drier, pressure test with nitrogen, evacuate and weigh in the charge',['Add refrigerant to bring head pressure up','Worn valves cannot build pressure, however much refrigerant there is.'],['Replace the TXV','Superheat is normal, so the valve is doing its job.']],
 air:['Recover the charge, put in a new drier, pressure test with nitrogen, evacuate, see that it holds, then weigh in fresh refrigerant',['Let the air out at the service valve','Refrigerant would go with it, and that is venting. Recover the charge. Then the vacuum pump takes the air out.'],['Recover a little to bring head pressure down','Some of the air would still be in there.']],
 bulb:['Check the bulb and its clamp. If they are good, recover the charge, replace the valve and the drier, pressure test with nitrogen, evacuate and weigh in the charge',['Add refrigerant until superheat comes down','Plenty of liquid is waiting already. The valve will not let it through.'],['Replace the drier','The drier is the same temperature on both sides, so it is not plugged.']]};
/** What the picture does while the repair is made. */
const MEND={leak:['Recover the charge into a recovery cylinder.','Now weigh in the charge from the data plate.'],over:['The extra refrigerant goes into a recovery cylinder.','Stop when subcooling meets the data plate.'],filter:['Stop the blower. The old filter comes out and a clean one goes in.','Let the coil thaw all the way. Then it gets its air back.'],condenser:['Lock out the power and prove it dead. Then rinse the dirt out of the coil.','Power back on. The condenser can give up its heat again.'],drier:['Recover the charge into a recovery cylinder.','Now weigh in the charge from the data plate.'],valves:['Recover the charge into a recovery cylinder.','Now weigh in the charge from the data plate.'],air:['Recover the charge into a recovery cylinder.','Now weigh in fresh refrigerant.'],bulb:['Recover the charge into a recovery cylinder.','Now weigh in the charge from the data plate.']};
/** Between recovering and charging: what is done to the part itself, and where to look. */
const LB=6.5,PART_TEXT={leak:'Fix the joint and put in a new drier. Test with dry nitrogen. Then evacuate.',drier:'The old drier comes out and a new one goes in. Test with dry nitrogen. Then evacuate.',valves:'The maker’s test agrees. Lock out the power and prove it dead. A new compressor and a new drier go in. Test with dry nitrogen. Then evacuate.',air:'Air brings water with it, so a new drier goes in. Test with dry nitrogen. Then evacuate to 500 microns or lower, and see that it holds.',bulb:'The bulb was tight, so the valve itself is stuck. A new valve and a new drier go in. Test with dry nitrogen. Then evacuate.'},
 PART_VIEW={leak:{view:{at:[-2.95,.55,.8],yaw:20,pitch:16,dist:2.1}},drier:{view:{part:'drier',yaw:-10,pitch:12,fill:.36}},air:{view:{part:'drier',yaw:-10,pitch:12,fill:.36}},valves:{inside:true,view:{part:'compressor',yaw:-24,pitch:10,fill:.42}},bulb:{inside:true,view:{part:['txv','bulb'],yaw:-18,pitch:10,fill:.4}}},
 CART={at:[-3.75,1.15,1.1],yaw:12,pitch:12,dist:6.6},NEAR={at:[-2.4,1.9,0],yaw:-14,pitch:10,dist:12.5};
const HEALTHY={charge:1,air:1,condAir:1,restrict:0,valves:1,trapped:0,stuck:null,on:true};

host.textContent='';host.classList.add('on','faults');const stage=h('div','play-stage');host.append(stage);
/** Parts a student can tap instead of using the tray. */
const PART={filter:'filter',filterDirt:'filter',coil:'coilOut',coilDirt:'coilOut',condenser:'coilOut',evaporator:'coilIn',frost:'coilIn',leak:'joints',suctionValve:'gauges',liquidValve:'gauges',gauges:'gauges',clampLow:'low',clampHigh:'high',suctionLine:'low',liquidLine:'high',drier:'drier',blower:'air',compressor:'amps',contactor:'amps'};
const rig=Rig.open(stage,{look:'dusk',label:'3D view of a home air conditioner with one hidden fault. Arrow keys turn it, plus and minus zoom, Home resets.',wheel:'focus',canPoint:n=>phase==='check'&&!!PART[n]&&!taken.includes(PART[n])});
let phase='check',c=null,taken=[],wrong=0,slips=0,clock=0,busy=false,note='',tags=[],run=0,log=null,went=false;   // went: this call was left halfway, and nothing has been done since
if(!rig){host.classList.remove('on');host.classList.add('off');host.innerHTML='<p class="play-none">Your browser cannot show the 3D version. What each fault does to the readings is written out below.</p>';return}
const card=h('div','play-card'),head=h('div','play-head'),body=h('div','play-body'),foot=h('div','play-foot'),cap=h('p','play-tell'),live=h('p','play-live');card.append(head,body,foot);cap.hidden=true;cap.setAttribute('aria-live','polite');live.setAttribute('aria-live','polite');const tools=h('div','play-tools'),hint=h('p','play-hint','Drag to turn. Scroll or pinch to zoom. Tap a part to check it.');host.append(tools,hint,cap,card,live);
for(const e of ['pointerdown','wheel','keydown'])host.addEventListener(e,()=>hint.classList.add('gone'),{passive:true});
/** For anyone who cannot drag, pinch or scroll. */
for(const [name,path,f] of [['See inside','M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 9a3 3 0 100 6 3 3 0 000-6z',b=>{open(!sys.opened);b.setAttribute('aria-pressed',!!sys.opened)}],['Zoom in','M12 5v14M5 12h14',()=>rig.zoom(.8)],['Zoom out','M5 12h14',()=>rig.zoom(1.25)],['Whole system','M4 11l8-7 8 7M7 10v9h10v-9',()=>rig.fly(HOME,700)]]){const b=btn('',`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg><span>${name}</span>`,()=>f(b));b.title=name;if(name==='See inside')b.setAttribute('aria-pressed',false);tools.append(b)}
const G=Rig.Gear,sys=G.split({meter:'txv',state:{indoor:80,wet:67}});rig.add(sys.group);sys.attach(rig);const H=G.hookup(rig,sys),K=G.clues(rig,sys),E=X.evidence(rig,sys,H);if(Rig.place)Rig.place(rig,'yard');
const HOME={at:[-.75,2.3,0],yaw:-16,pitch:11,dist:16.5},wide=matchMedia('(min-width:900px)'),layout=()=>rig.pad(wide.matches?{left:card.offsetWidth+36,right:16,top:20,bottom:20}:{left:0,right:0,top:10,bottom:0});wide.addEventListener('change',layout);new ResizeObserver(layout).observe(host);rig.home=HOME;
const say=t=>{live.textContent='';setTimeout(()=>live.textContent=t.replace(/<[^>]+>/g,' ').replace(/\s+/g,' '),60)},tell=t=>{cap.innerHTML=t||'';cap.hidden=!t;if(t)hint.classList.add('gone')},wait=ms=>new Promise(r=>setTimeout(r,rush?30:rig.calm?Math.min(ms,900):ms));
const tag=(p,html)=>{const t=rig.tag(p,html,{});t.top=true;tags.push(t);return t},clear=()=>{for(const t of tags)t.remove();tags=[]};
const COILS=['coil','coilDirt'],open=v=>{rig.glass(COILS,false,300);if(sys.opened!==v)sys.open(v,rig.calm?0:600);tools.firstChild?.setAttribute('aria-pressed',!!v)};

/* ---------- what each check does and shows ---------- */
const at=()=>H.gauges.position,see=v=>rig.fly(v),on=k=>taken.includes(k),box=n=>rig.boxOf(n),mid=b=>b.getCenter(new THREE.Vector3());
const slow=ms=>rig.calm||rush?0:ms,FILTER={part:'filter',yaw:-14,pitch:12,fill:.5},COIL={part:['louverLeft','louverFront'],yaw:-38,pitch:10,fill:.95};
/** Everything a check left in the way goes back: the filter in its slot, the clamps off the drier, the power on. */
let held=false;const tidy=()=>{E.pull(0,0);E.drier(false);if(held){held=false;sys.set({on:true},0)}};
const DO={
 async filter(){open(false);see({part:'returnBox',yaw:-14,pitch:10,fill:.42});await E.pull(1,slow(1300));await see(FILTER)},
 async coilOut(){open(false);await see(COIL)},
 async coilIn(){open(true);await see({part:'evaporator',yaw:-26,pitch:9,fill:.8})},
 async joints(){open(false);await see({at:[-2.9,.66,.8],yaw:24,pitch:15,dist:2.35})},
 async gauges(){open(false);H.put({gauges:1},rig.calm?0:900);await see({at:[at().x+.05,at().y+.02,at().z],yaw:5,pitch:4,dist:2.9})},
 async low(){open(false);H.put({low:1},rig.calm?0:700);await see({at:[H.spots.suction[0]-.1,.95,.7],yaw:20,pitch:15,dist:3.7})},
 async high(){open(false);H.put({high:1},rig.calm?0:700);await see({at:[H.spots.liquid[0]-.2,.85,.8],yaw:20,pitch:17,dist:3.5})},
 async drier(){open(false);E.drier(true);const n=c.now,[p,q]=E.sides;tag(p,`<b>${R(n.liquidT)}°F</b> in`);tag(q,`<b>${R(n.liquidT-n.drierDrop)}°F</b> out`);await see({part:'drier',yaw:-10,pitch:12,fill:.36})},
 async air(){open(true);sys.breeze(true);await see({part:'airCabinet',yaw:-24,pitch:10,fill:.8})},
 async amps(){open(true);rig.glass(COILS,true,500);tag('compressor',`<b>${c.is.amps}</b> amps`);await see({part:'compressor',yaw:-26,pitch:12,fill:.62})},
 async settle(){open(false);await see({at:[at().x+.05,at().y+.05,at().z],yaw:5,pitch:4,dist:2.7});const a=[c.now.suction,c.now.head],id=run;tell('Off. Give it 15 minutes to settle.');held=true;sys.set({on:false},0);await rig.go(rig.calm||rush?0:3600,t=>{if(id!==run)return;const e=1-Math.pow(1-t,2.4);H.read(a[0]+(c.off.suction-a[0])*e,a[1]+(c.off.suction-a[1])*e)});H.read(c.off.suction,c.off.suction);await wait(1200);if(id!==run)return;tell('')}};   // the unit stays off and the needles stay put until the next check
/** What to do before your hands go near it. It stands on the card right after the check. */
const CARE={gauges:'Glasses and gloves on before you touch a hose.',amps:'Live test. Trained people only, with rated gloves and safety glasses. Clamp one insulated wire and touch nothing else.'};
/** One line of evidence for each thing a check proved: name, what it showed, what is normal today. */
function rows(k){
 const n=c.is,w=c.ok,row=(f,t)=>[t,`${n[f]} ${X.READ[f][2]}`.replace(' °','°'),`${w[f]}`,f];
 return{filter:()=>[['Air filter',n.dust?'Packed with dust. Little air gets through.':'Clean.']],coilOut:()=>[['Outdoor coil',n.lint?'Matted with dirt and fluff.':'Clean and clear.']],
  coilIn:()=>[['Indoor coil',n.frost==='none'?'Wet and clear. No frost.':n.frost==='feed'?'Frost where the liquid comes in. The rest is bare.':'Frost, and hardly any air coming through.']],joints:()=>[['Pipes and joints',n.oil?'Oil and dust on the small pipe by the valve.':'Dry. No oil that you can see.']],
  gauges:()=>[row('suction','Suction pressure'),row('head','Head pressure')],low:()=>on('gauges')?[row('superheat','Superheat')]:[['Suction line',`${R(c.now.suctionT)}°F. Superheat also needs the gauges.`]],high:()=>on('gauges')?[row('subcool','Subcooling')]:[['Liquid line',`${R(c.now.liquidT)}°F. Subcooling also needs the gauges.`]],
  drier:()=>[['Drier',`${R(c.now.liquidT)}°F in, ${R(c.now.liquidT-c.now.drierDrop)}°F out.`]],air:()=>[row('split','Air temperature drop')],amps:()=>[row('amps','Compressor')],
  settle:()=>[['Settled',`${R(c.off.suction)} psig. The chart says ${R(c.chart)} at ${c.rest}°F, the coldest coil.`]]}[k]()}
async function check(k){
 if(busy||phase!=='check'||on(k)||k==='settle'&&!on('gauges'))return;busy=true;const id=run,typed=card.contains(document.activeElement);went=false;note='';clear();tidy();sys.breeze(false);taken.push(k);clock+=MIN[k];keep();paint();
 if(CARE[k])say(CARE[k]);await DO[k]();if(id!==run)return;const r=rows(k);for(const q of r)say(`${q[0]}: ${q[1]}${q[2]!==undefined?`. Normal today is ${q[2]}.`:''}`);busy=false;paint();const t=body.querySelector('.proof h3');body.scrollTop=0;if(typed)t?.focus({preventScroll:true})}

/** Everything they found so far, in the record. So the call can wait, here or on another computer. */
const keep=()=>log?.place({call:c.call,checks:taken.length,did:taken.join('.'),out:c.out.join('.'),tried:c.tried.join('.'),at:phase==='fix'?'fix':'',minutes:clock});

/* ---------- the card ---------- */
const evidence=()=>{const l=X.CHECKS.filter(q=>on(q.key));if(!l.length)return null;const d=h('div','proof');const top=h('h3','','What you know');top.tabIndex=-1;d.append(top);const t=h('dl');for(const q of [...l].sort((a,b)=>taken.indexOf(a.key)-taken.indexOf(b.key)))for(const [a,b,w] of rows(q.key)){const e=h('div');e.append(h('dt','',a),h('dd','',`<b>${b}</b>${w!==undefined?` <small>normal today ${w}</small>`:''}`));t.append(e)}d.append(t);return d};
const time=()=>`<b>${clock}</b> min`;
function paint(){
 body.textContent='';foot.textContent='';head.innerHTML=`<p class="where">Service call ${c.call}<span class="clock" title="Practice minutes used">${time()}</span></p>`;const t=h('h2','',phase==='done'?F[c.key].name:phase==='fix'?'Now fix it':phase==='name'?'Name the fault':`“${c.said}”`);t.tabIndex=-1;head.append(t);
 if(went){const w=h('div','went','<p>You left this call halfway. What you found is still here.</p>');w.append(btn('','Start it again',()=>{const n=c.call;log?.end({left:true});start(n)}),btn('','Take a new call',()=>start()));body.append(w)}
 if(phase==='check'){
  if(!taken.length)body.append(h('p','realWarn',WARN),h('div','say',`<p>It is ${c.day.outdoor}°F outside and ${c.day.indoor}°F in the house. The thermostat is calling for cooling and both fans run. One thing is wrong. Choose what to check, or tap a part.</p>`));
  const care=CARE[taken[taken.length-1]];if(care)body.append(h('p','realWarn',care));const e=evidence();if(e)body.append(e);for(const [g,name] of [['look','Look'],['measure','Measure']]){const l=X.CHECKS.filter(q=>q.group===g&&!on(q.key));if(!l.length)continue;const d=h('div','tray');d.append(h('h3','',name));const b=h('div','kit');for(const q of l){const need=q.key==='settle'&&!on('gauges'),k=btn('',`<span>${q.name}</span><small>${need?'needs gauges':MIN[q.key]+' min'}</small>`,()=>check(q.key));k.disabled=busy||need;k.dataset.k=q.key;b.append(k)}d.append(b);body.append(d)}
  const n=btn('onward','Name the fault',()=>{phase='name';note='';clear();paint();head.querySelector('h2').focus()});n.disabled=busy||!taken.length;foot.append(n)}
 if(phase==='name'){
  const e=evidence();if(e)body.append(e);const p=h('p','note no',note);p.setAttribute('aria-live','polite');body.append(p);const g=h('div','answers names8');for(const k of X.KEYS){const b=btn(c.out.includes(k)?'wrong':'',F[k].name,()=>guess(k));b.dataset.k=k;b.disabled=c.out.includes(k);g.append(b)}body.append(g);
  foot.append(btn('back','Keep checking',()=>{phase='check';paint()}))}
 if(phase==='fix'){
  body.append(h('div','say',`<p>You found it: ${X.lower(F[c.key].name)}. What do you do about it?</p>`));const g=h('div','answers');c.fixes.forEach(([text,bad],i)=>{const b=btn(c.tried.includes(i)?'wrong':'',text,()=>repair(i));b.disabled=busy||c.tried.includes(i);if(!bad)b.dataset.ok=1;g.append(b)});const p=h('p','note no',note);p.setAttribute('aria-live','polite');body.append(p,g)}
 if(phase==='done')report();
 layout();more()}
/** The list fades at the bottom while there is more of it below. */
const more=()=>body.classList.toggle('more',body.scrollHeight-body.clientHeight-body.scrollTop>6);body.addEventListener('scroll',more,{passive:true});

/** The three repairs on offer. One is right. */
const offers=()=>{const l=FIX[c.key],r=c.seed%3;c.fixes=[[l[0],null],l[1],l[2]];c.fixes=[...c.fixes.slice(r),...c.fixes.slice(0,r)];phase='fix'};
function guess(k){
 const j=X.judge(c,taken,k);went=false;if(!j.right){wrong++;clock+=WRONG;c.out.push(k);keep();note=`${j.say} That cost ${WRONG} minutes.`;say(note);paint();return}
 c.sure=j.sure;note='';offers();keep();paint();head.querySelector('h2').focus()}
async function repair(i){
 const bad=c.fixes[i][1];if(busy)return;went=false;if(bad){slips++;clock+=WRONG;c.tried.push(i);keep();note=`${bad} That cost ${WRONG} minutes.`;say(note);paint();return}
 busy=true;note='';paint();const id=run,k=c.key,m=MEND[k],full=!['filter','condenser'].includes(k),out=E.out,some=k==='over';clear();if(k!=='filter')tidy();sys.breeze(false);
 const go=async p=>{await p;if(id!==run)throw 0};
 try{tell(m[0]);
  if(k==='filter'){open(false);if(out<1)await go(E.pull(1,slow(1100)));await go(see(FILTER));await go(E.swap(slow(900)))}
  else if(k==='condenser'){open(false);sys.set({on:false},0);await go(see(COIL));await go(E.set({condenser:0},slow(2200)));sys.set({on:true},0)}
  else{open(false);const charge=c.now.charge??c.set.charge??1,lb=some?LB*(charge-1):LB*charge,a=[c.now.suction,c.now.head];if(!some)sys.set({on:false},0);H.put({gauges:1,low:1,high:1,tank:0},0);E.recover(true);await go(see(CART));
   if(some)sys.set({charge:1},slow(3400));await go(rig.go(slow(3400),t=>{E.took(lb*t);if(!some)H.read(a[0]*(1-t),a[1]*(1-t))}));await go(wait(some?1200:900));if(!some)E.recover(false);
   if(!some){tell(PART_TEXT[k]);const v=PART_VIEW[k];if(v){if(v.inside)open(true);await go(see(v.view));if(k==='leak')await go(E.set({oil:0},slow(1200)));else await go(E.renew(k==='bulb'?'txv':k==='valves'?'compressor':'drier',slow(900)));await go(wait(700));open(false)}
    H.read(-29.9,0);H.put({tank:1},0);H.read(-29.9,0);H.weigh(0);await go(see(CART));await go(wait(1200))}}
  if(!some)await go(wait(full?400:2200));tell(m[1]);if(full&&k!=='over'){await go(rig.go(slow(2600),t=>H.weigh(LB*t)));sys.set({...HEALTHY},0)}
  sys.set({...HEALTHY},rig.calm||rush?0:2400);K.set({frost:0},rig.calm||rush?0:2000);await go(wait(2600));if(full){E.recover(false);H.put({low:0,high:0,tank:0},0)}await go(see(full?NEAR:HOME));tell('')}catch(e){if(e)throw e;return}
 busy=false;finish()}

/* ---------- after the call ---------- */
/** What a check showed, in one breath. */
const showed=k=>rows(k).map(([a,b],i)=>/^[-\d]/.test(b)&&!/ in,|chart/.test(b)?`${i?a.toLowerCase():a} ${b}`:b).join(', ').replace(/\.$/,'');
function finish(){phase='done';const s=store.get(),n=X.stars(c,taken,wrong+slips);s.calls=(s.calls||0)+1;s.found={...s.found,[c.key]:Math.max(n,s.found?.[c.key]||0)};store.put(s);c.stars=n;
 const id='fault/'+c.key;log?.answer({id:id+'/name',ok:!wrong,tries:1+wrong}).answer({id:id+'/proof',ok:!!X.prove(c,taken)}).answer({id:id+'/repair',ok:!slips,tries:1+slips}).end({ref:c.key,title:F[c.key].name,score:100*n/3,place:{stars:n,minutes:clock}});
 paint();head.querySelector('h2').focus();say(`Fixed. ${F[c.key].name}. ${n} of 3 stars.`)}
function report(){
 const name=k=>X.CHECKS.find(q=>q.key===k).name,b=X.prove(c,taken),spare=b?taken.filter(k=>!b.includes(k)):[],best=X.best(c),I=X.IDEA[c.key],s=store.get().found||{},left=X.KEYS.filter(k=>!s[k]).length;
 const few=best.length,word=['','One','Two','Three','Four'][few]||few;body.append(h('p','stars',`<span aria-hidden="true">${'★'.repeat(c.stars)}<i>${'☆'.repeat(3-c.stars)}</i></span> <b>${c.stars} of 3 stars.</b> Fixed in ${clock} practice minutes with ${taken.length} check${taken.length>1?'s':''}${wrong+slips?` and ${wrong+slips} wrong turn${wrong+slips>1?'s':''}`:''}. ${!b?'':taken.length>few?`${word} would prove it.`:wrong+slips?'':'That is as few checks as it takes.'}`),h('div','why',`<p>${F[c.key].why}</p>`));
 const d=h('div','debrief');if(b)d.append(h('div','yes',`<h3>What settled it</h3><ul>${b.map(k=>`<li><b>${name(k)}.</b> ${showed(k)}.</li>`).join('')}</ul>`));if(spare.length)d.append(h('div','spare',`<h3>Good to know, not needed</h3><p>${spare.map((k,i)=>i?name(k).toLowerCase():name(k)).join(', ')}.</p>`));
 if(!b)d.append(h('div','spare',`<h3>You named it early</h3><p>A name without proof gets one star. This would have proved it:</p><ul>${best.map(k=>`<li>${name(k)}</li>`).join('')}</ul>`));body.insertBefore(h('div','rule',`<h3>Section 608: ${I[0]}</h3><p>${I[1]} <a href="course/${I[2]}.html">Open the lesson</a></p>`),body.querySelector('.why').nextSibling);body.append(d);
 const p=h('ul','eight');for(const k of X.KEYS)p.append(h('li',s[k]?'got':'',s[k]?`${F[k].name} <span aria-label="${s[k]} of 3 stars">${'★'.repeat(s[k])}</span>`:'Not found yet'));body.append(h('h3','',left?`${8-left} of 8 faults found`:'You have found all eight'),p);
 window.Record?.after?.(body,{kind:'fault',ref:c.key});foot.append(btn('onward','Next call',()=>start()))}

/* ---------- a call ---------- */
/** A call number picks the fault and the day, without giving the fault away. */
const byNumber=n=>X.KEYS[n>100&&n<109?[2,0,3,1,5,4,6,7][n-101]:(Math.imul(n^n>>>7,0x45d9f3b)>>>5)%8];
function pickCall(){const s=store.get().found||{},want=X.KEYS.filter(k=>!s[k]),pool=want.length?want:X.KEYS;for(let i=0;i<400;i++){const n=100+Math.floor(Math.random()*9900),k=byNumber(n);if(pool.includes(k)&&k!==c?.key)return n}return 100}
/** `back` is the try of this call that they left halfway. */
function start(n=pickCall(),back){
 run++;const k=byNumber(n);c=X.make(k,n);Object.assign(c,{call:n,out:[],tried:[],fixes:null});log=back||window.Record?.begin({kind:'fault',ref:'call',title:'Service call '+n,of:3});taken=[];wrong=slips=clock=0;busy=false;note='';phase='check';went=!!back;clear();
 if(back){const p=back.data.place,some=(t,l)=>l.filter(x=>String(t||'').split('.').includes(x));taken=String(p.did||'').split('.').filter((x,i,l)=>X.CHECKS.some(q=>q.key===x)&&l.indexOf(x)===i);c.out=some(p.out,X.KEYS).filter(x=>x!==k);wrong=c.out.length;clock=Math.max(0,Math.min(999,Math.round(+p.minutes)||0));if(p.at==='fix'){c.sure=X.judge(c,taken,k).sure;offers();c.tried=some(p.tried,['0','1','2']).map(Number).filter(i=>c.fixes[i][1]);slips=c.tried.length}}
tell('');rig.stop?.();
 held=false;E.pull(0,0);E.drier(false);E.recover(false);sys.breeze(false);sys.set({...HEALTHY,...c.day,...c.set},0);if(sys.opened)sys.open(false,0);tools.firstChild.setAttribute('aria-pressed',false);H.put({gauges:+on('gauges'),low:+on('low'),high:+on('high'),tank:0},0);E.set({filter:+(k==='filter'),condenser:+(k==='condenser'),oil:+c.is.oil},0);K.set({filter:0,condenser:0,oil:0,foam:0,frost:c.is.frost==='none'?0:1},0);
 paint();body.scrollTop=0;rig.fly(HOME,rig.calm?0:900)}
rig.on('pick',(n,hit)=>{const k=[n,...hit?.all||[]].map(q=>PART[q]).find(q=>q&&!on(q));if(k)check(k)});
Rig.current={rig,sys,H,K,E,start,check,guess,repair,get call(){return c},get phase(){return phase},get busy(){return busy},get taken(){return taken},get clock(){return clock}};
// A number in the address is that call. Without one, a call they left halfway comes first.
const asked=Math.floor(+new URLSearchParams(location.search).get('call'))||0,n=asked>0&&asked<1e6?asked:0,old=window.Record?.open('fault','call'),was=old?.data.place;
was?.did&&Number.isInteger(was.call)&&was.call>0&&(!n||n===was.call)?start(was.call,old):start(n||undefined);
})();
