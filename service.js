(()=>{

'use strict';
// Each work order is a saved snapshot. The renderer only reads this state.
// These values are training examples, not refrigerant property data.
const service=$('#service');
const pick=xs=>xs[Math.floor(Math.random()*xs.length)];
const cap=(n,a=0,b=100)=>Math.min(b,Math.max(a,n));
const ranks=['Apprentice','Service Technician','Senior Technician','Master Technician'];
const topicsField=['Leak evidence','Refrigerant segregation','Recovery targets','Charge math','Pressure rebound','Rig controls','Low-pressure systems','Safety review'];
const coachNotes=[
 'A high signal that disappears on the second sample may come from background vapor. Compare the two readings at every site. A repeatable peak deserves confirmation.',
 'Read the actual refrigerant label. Exclude mixed or mismatched contents and verify that the vessel has enough remaining safe capacity for the full job.',
 'Read the refrigerant class and the full charge before choosing the table row. Under 200 lb, a high-pressure split system uses 0 inches Hg vacuum. A low-pressure chiller uses 25 mm Hg absolute.',
 'The mass option on a small appliance uses the refrigerant present. With a 2024 recovery device use 90% if the compressor works or 80% if it has failed. Tare the scale to exclude the vessel.',
 'Watch the isolated trend for the entire hold. If the reading rises past the target, refrigerant may remain in oil or liquid pockets. Resume the simulated recovery and check again.',
 'Trace the colored leads to the matching training sockets. Each connected channel needs an open control to feed this simulator. The zeroed scale measures the net mass.',
 'A low-pressure chiller can draw in air. Frequent purging warrants investigation. Protect water tubes from freezing. The recovery reading uses absolute pressure.',
 'A refrigerant release may displace oxygen or cause cold burns. Stop work for missing protective equipment, a failed ventilation check or an atmosphere alarm. Follow the site emergency plan and alert the instructor.'
];
const families=[
 {scene:'garage',name:'Split system',type:'Type II',titles:['Cooling loss','West wing outage','Repeat callback'],locations:['Sierra Flats','Riverwalk Inn','Silver Lake Library'],
  stories:['“The upstairs rooms keep getting warmer. Someone saw oil near the unit.”','“The air is warm again. Can you check the coil before the replacement?”','“Cooling drops off every afternoon. Can you locate the suspected leak?”'],
  dots:[[41,40],[71.5,45],[76,67]],labels:['Coil','Copper joint','Service valve'],plate:[68,33],ports:[[74.5,68.6],[77,67.3]]},
 {scene:'window',name:'Window A/C',type:'Type I',titles:['Window unit return','A noisy start','Bench inspection'],locations:['Pine Ridge Motel','Tahoe Lodge','Midtown Apartments'],
  stories:['“We retired this room unit. Find out how much refrigerant we have to recover.”','“The fan still runs. I can’t tell if the compressor starts.”','“The data tag says it was factory sealed. Which recovery rule applies?”'],
  dots:[[54,35],[69,58],[76,40]],labels:['Controls','Compressor','Coil'],plate:[64.4,39],ports:[[73,62],[77,61]]},
 {scene:'chiller',name:'Centrifugal chiller',type:'Type III',titles:['Chiller alarm','Plant room review','Purge history'],locations:['Summit Conference Center','Truckee Commons','Great Basin Arts Center'],
  stories:['“The purge counter looks different. Should we investigate before the overhaul?”','“The chiller is coming offline. Check the trend and freeze protection.”','“The plant operator flagged the morning log. Is there evidence of air getting in?”'],
  dots:[[77,26],[34,30],[58,22]],labels:['Purge log','Water loop','Shell pressure'],plate:[41,52],ports:[[49.4,54],[72.3,62]]}
];
const phases=['Gather evidence','Prepare recovery','Connect the rig','Recover & verify','Sign off'];
const newCareer=()=>({points:0,cleared:0,clean:0,history:[],mistakes:topicsField.map(()=>0),seen:[],id:0,drills:0,queue:[]});
let career=state.career??=newCareer();
while(career.mistakes.length<topicsField.length)career.mistakes.push(0);
let call,model,held='light',lastTick=0,nextFrame=0,dragging,tipTimer,ghost,drill,prevQuizId,probeTick=0;
const unit=()=>call.family===2?'mm Hg abs':'psig';
const fmtP=p=>p.toFixed(1)+' '+unit();
const isMass=()=>call.family===1;
const pct=()=>call.works?90:80;
const goal=()=>isMass()?+(call.mass*pct()/100).toFixed(2):call.family===2?25:0;
const target=()=>isMass()?goal().toFixed(2)+' lb':call.family===2?'25 mm Hg abs':'0 in Hg vacuum';
// The same target in the units the gauges show.
const gaugeTarget=()=>call.family===0?'0 psig':target();
const rankIndex=()=>career.cleared>=6&&career.clean>=2&&career.seen.length===3?3:career.cleared>=3&&career.seen.length===3?2:career.cleared?1:0;
const rank=()=>ranks[rankIndex()];
const costs=()=>call.events.reduce((n,e)=>n+e.cost,0);
const result=()=>cap(Math.round((call.safety+call.containment+Math.max(0,100-costs()/2))/3));
const idStr=()=>String(call.id).padStart(3,'0');
const saveAll=()=>{career.current=call;state.career=career;save();callKept()};
/** This call in the student's record (record.js): begun when it comes up, so the time counts. The simulator keeps the call itself, so the record only needs the step. */
let callTry=null;
function callKept(){
 const R=window.Record;if(!R||call.done||!state.fieldActive)return null;
 if(callTry?.id!==call.id){const o=R.open('sim','calls');callTry={id:call.id,log:o?.data.place?.call===call.id?o:R.begin({kind:'sim',ref:'calls',title:'Service call: '+families[call.family].titles[call.vi],of:1})}}
 const at=call.step||(call.discovered||call.scans.some(s=>s.length)?.5:0);if(at&&callTry.at!==at){callTry.at=at;callTry.log.place({call:call.id,step:call.step,of:5})}
 return callTry.log
}
function createJob(family){
 const f=families[family],vi=pick([0,1,2]),id=++career.id;
 const gas=pick(family===2?['R-123','R-11']:family===1?['R-410A','R-22']:['R-410A','R-407C','R-22']);
 const mass=pick([[7,8,9,12,14],[1.5,2,2.5,3,3.5],[480,520,640,720]][family]);
 const pressure=family===2?pick([320,415,540]):gas==='R-410A'?pick([191,201,215]):pick([115,125,134]);
 const fault=pick([0,1,2]), anomaly=pick([true,false]);
 const signals=shuffle([[pick([80,87,92]),pick([83,88,94])],[pick([90,95,97]),pick([6,10,17])],[12,15]]);
 return {family,id,vi,gas,mass,pressure,fault,signals,anomaly,works:pick([true,false]),discovered:false,scans:[[],[],[]],
    needsHold:family!==1&&(id===1||Math.random()<.58),plan:0,step:0,leads:[false,false],open:[false,false],tared:false,reading:pressure,
    fraction:0,running:false,verify:0,holdTime:0,history:[],events:[],safety:100,containment:100,feedback:'',hints:0,done:false,
    extra:pick([2,3,5,8]),amount:0,elapsed:0,cycle:0,hard:rankIndex()>=2};
}
function loadCall(c){
 call=c;model=families[c.family];held=c.step===0?(c.discovered&&c.family===0?'probe':'light'):'';
 call.running=false;
 if(call.verify===1){call.verify=0;call.holdTime=0}
 saveAll()
}
loadCall(career.current||createJob(0));
function clearTimers(){
 cancelAnimationFrame(nextFrame);lastTick=0;
 if(call.running)call.running=false;
 if(call.verify===1){call.verify=0;call.holdTime=0}
 saveAll()
}
function stopForModal(){
 if(call.running||call.verify===1){clearTimers();paint()}
}
function message(s,bad=false){
 const el=$('#fieldMessage');if(!el)return;
 el.className=bad?'warning':'';
 el.textContent=s;clearTimeout(tipTimer);
 tipTimer=setTimeout(()=>{if(el.isConnected)el.textContent=''},4700);
 $('#feedback').textContent=s
}
function incident(t,detail,cost=20,safety=0,containment=0){
 const c=call;
 if(c.events.length<60)c.events.push({t,detail,cost});
 c.safety=cap(c.safety-safety);c.containment=cap(c.containment-containment);
 career.mistakes[t]=Math.min(9,career.mistakes[t]+2);saveAll();tone('bad');
 updateStats();message(`+$${cost} rework · ${detail}`,true);
}
function fieldModal(kicker,title,body,wide=false){
 stopForModal();show(kicker,title,body,wide,true);overlay.classList.add('fieldDialog');
}
const sub=(id,text,cl='outline',attrs='')=>`<button type="button" class="${cl}" data-svc="${id}" ${attrs}>${text}</button>`;
const next=(id,text)=>sub(id,text+icon('arrow'),'primary');
const glass=(label,v)=>`<div class="f-stat"><span>${label}</span><b>${v}</b></div>`;
function findings(){
 const s=call.scans;
 if(call.family===0)return s.map(a=>a.length?a.join(' → ')+(a.length===1?' · rescan':''):'—');
 if(call.family===1)return ['Fan runs',call.works?'Runs normally':'Failed to start','Intact · full charge'].map((a,i)=>s[i].length?a:'—');
 return [call.anomaly?'2 → 14 cycles/day':'3 → 3 cycles/day','Flow verified','Below atmosphere'].map((a,i)=>s[i].length?a:'—')
}
function evidence(){
 return `<div class="screen list evidence"><div class="headrow"><span class="micro">Nameplate</span><strong>${call.discovered?call.gas+' · '+call.mass+' lb':'Unread'}</strong></div>`+
 findings().map((v,i)=>`<div class="headrow"><span>${model.labels[i]}</span><strong>${v}</strong></div>`).join('')+
 (call.family===1?'<small>Factory manufactured, charged and hermetically sealed. Certified 2024 recovery device.</small>':'')+'</div>';
}
function allRead(){return call.discovered&&call.scans.every(s=>s.length===(call.family===0?2:1))}
function plans(){
 const c=call, split=c.family===0, low=c.family===2;
 const peak=c.signals.findIndex(pair=>Math.min(...pair)>70);
 const right=split?model.labels[peak]:low?c.anomaly?'Investigate possible air ingress':'No increase in purge activity':c.works?'Functional compressor':'Inoperative compressor';
 const system=split?'After confirmation and isolation by the instructor, assume a tight circuit undergoing a major repair.':low?'An instructor has verified water flow and a tight chiller before major repair.':'The factory charge is intact. Use the mass option.';
 const reason=split?'A repeatable peak is stronger evidence than a single spike. The instructor confirms the suspected site independently.':low?'Compare the purge rate with its baseline. Increased activity in a subatmospheric circuit can mean air is entering.':'The fan can keep running when the compressor has stopped. Use the compressor test entry.';
 const choices=split?model.labels:low?['Investigate possible air ingress','No increase in purge activity','The water circuit is empty']:['Functional compressor','Inoperative compressor','The fan proves the compressor works'];
 const size=c.mass+(low?100:3),other=c.gas==='R-410A'?'R-22':'R-410A';
 const vessel=[`${c.gas} · ${size} lb available`,`${c.gas} · ${(c.mass*.5).toFixed(2)} lb available`,`${other} · ${size} lb available`];
 const endpoints=isMass()?[target(),(c.mass*(c.works?.8:.9)).toFixed(2)+' lb',(c.mass*.7).toFixed(2)+' lb']:['0 in Hg vacuum','10 in Hg vacuum','25 mm Hg abs'];
 return [
 {t:split?0:low?6:3,title:split?'Which site would you retest first?':low?'What does the purge trend suggest?':'Which compressor condition applies?',details:split?'A brief spike can be misleading. Compare both passes at each site.':'Base the decision on the service log.',choices,right,reason},
 {t:1,title:'Choose the recovery vessel',details:system+' All options are reusable, rated vessels. The labels show the contents and the remaining safe capacity. Allow room for the full charge.',choices:vessel,right:vessel[0],reason:coachNotes[1]},
 {t:isMass()?3:2,title:isMass()?'Set the minimum net weight':'Set the recovery endpoint',details:system+' Use certified 2024 equipment. '+(low?'The plant has a dedicated low-pressure rig.':'')+(split?' The controller displays psig at standard atmospheric pressure.':''),choices:endpoints,right:target(),reason:coachNotes[isMass()?3:2]}
 ]
}
function plan(){
 if(call.step>1)return;
 if(!allRead()){message('Read the plate and finish each site check first.',true);return}
 const a=plans()[call.plan];
 if(!call.step){call.step=1;paint()}
 const html=shuffle(a.choices).map(v=>sub('pick-'+a.choices.indexOf(v),v,'choice')).join('');
 fieldModal(`Work order ${idStr()} · Decision ${call.plan+1} / 3`,a.title,evidence()+`<p>${a.details}</p><div class="choices">${html}</div><div id="rationale" aria-live="polite"></div>`)
}
function decide(i,el){
 const item=plans()[call.plan],ok=item.choices[i]===item.right;
 if(!ok){
  incident(item.t,['Finding needs verification.','Vessel selection blocked.','Target needs correction.'][call.plan],call.plan===1?45:25,call.plan===1?15:0,call.plan===1?20:call.plan===2?10:0);
  el.disabled=true;el.classList.add('wrong');
  $('#rationale').innerHTML=`<div class="note wrong">Interlock · +$${call.events.at(-1).cost} rework. ${item.reason}</div>`;
 }else{
  $$('#overlay .choice').forEach(b=>b.disabled=true);el.classList.add('good');tone('success');
  $('#rationale').innerHTML=`<div class="note good">${item.reason}</div>`+next('accepted',call.plan<2?'Next decision':'Open the rig');
 }
 $('#rationale').scrollIntoView({block:'nearest'})
}
const barriers=[
 ['Two students have picked up gloves. Eye protection is missing. What comes first?','Stop until the instructor verifies suitable gloves and eye protection.','Record the fan status and carry on with gloves only.'],
 ['A safety check flags that the ventilation system is out. What comes first?','Pause the exercise and report the failed check to the instructor.','Continue because the nameplate shows a small charge.'],
 ['The machinery room oxygen alarm sounds. What comes first?','Stay out, follow the emergency plan and alert the instructor.','Go inside to read the purge counter before reporting it.']
];
function safetyCard(){
 const [scenario,yes,no]=barriers[call.family];
 const choices=shuffle([sub('logplate',yes,'choice'),sub('unsafe',no,'choice')]);
 return call.discovered?next('logplate','Back to inspection'):'<strong>Safety check</strong><p>'+scenario+'</p><div class="choices">'+choices.join('')+'</div><div id="safetyNote" role="status"></div>'
}
function unsafe(button){
 button.disabled=true;button.classList.add('wrong');
 incident(7,'Safety pause. Instructor intervention required.',30,20);
 $('#safetyNote').innerHTML='<div class="note wrong">'+coachNotes[7]+'</div>';
 $('#safetyNote').scrollIntoView({block:'nearest'})
}
function recordSite(k){
 if(call.step!==0)return;
 if(k==='plate'){
  if(held!=='light')return message('Equip the inspection light to read the plate.',true);
  tone('link');
  fieldModal('Equipment file',model.name,`<div class="plate"><h3>FL-${idStr()} / ${model.name.toUpperCase()}</h3><div>REFRIGERANT <b>${call.gas}</b></div><div>FULL CHARGE <b>${call.mass} lb</b></div><div>BUILD <b>${isMass()?'FACTORY SEALED':'STATIONARY'}</b></div></div><p>${call.family===0?'Sweep the detector over the three marked locations. Take two samples at each one. Look for a signal that repeats.':'Use the light to inspect each marked record. Compare the evidence before choosing a diagnosis.'}</p><small>The instructor will clear the hazard, verify protection and secure the training rig before you continue. Field procedures are simplified.</small>`+safetyCard());
  return
 }
 if(held!==(call.family===0?'probe':'light'))return message(call.family===0?'Use the leak detector for these samples.':'Use the inspection light for these readings.',true);
 const i=Number(k),s=call.scans[i],limit=call.family===0?2:1;
 if(s.length>=limit)return notebook();
 const value=limit===1?1:call.signals[i][s.length];
 s.push(value);paint();tone(value>70?'scan':'link');
 message(`${model.labels[i]} · ${findings()[i]}`);
 if(allRead())message('Evidence complete · Choose Review findings.')
}


function attach(k){
 if(call.step!==2&&call.step!==3)return;
 if(call.running||call.verify||call.fraction>=1)return message('The rig is locked during transfer and verification.',true);
 const side=k==='low'?0:1;
 if(!['blue','red'].includes(held))return message('Pick up a hose, then tap its matching socket.',true);
 if(held!==['blue','red'][side])return incident(5,'Wrong socket. The coupler stayed closed.',15,8,4);
 if(call.leads[side])return message('This line is already connected.');
 call.leads[side]=true;held='';tone('link');ready()
}
function ready(){
 if(call.leads.every(Boolean)&&call.tared)call.step=3;
 paint()
}
function valve(i){
 if(call.step<2||call.step>3||!call.leads[i])return message('Connect this line before turning the valve.',true);
 if(call.verify===1||call.fraction>=1)return message('The automatic isolator has secured this circuit.');
 call.open[i]=!call.open[i];tone('pick');
 if(call.running&&!call.open.some(Boolean)){clearTimers();message('Flow paused. Both channels are closed.',true)}
 paint()
}
function operate(){
 const c=call;
 if(c.running){clearTimers();paint();return}
 if(c.step<2||c.done||c.verify===1)return;
 if(c.step===2||!c.open.some(Boolean))return incident(5,c.step===2?'Connect both lines and tare the scale.':'No open flow path. Motor start blocked.',20,10,0);
 if(c.fraction>=1)return hold();
 c.running=true;tone('link');startCycle()
}
function hold(){
 const c=call;
 if(c.verify===1||c.step!==3)return;
 if(c.fraction<1||c.running)return incident(isMass()?3:4,'The required endpoint has not been reached.',20,0,10);
 c.verify=1;c.holdTime=0;startCycle();
}
function startCycle(){
 lastTick=0;paint();cancelAnimationFrame(nextFrame);nextFrame=requestAnimationFrame(simulate)
}
function simulate(now){
 const c=call;
 if(!state.fieldActive||overlay.open||document.hidden){clearTimers();paint();return}
 const dt=lastTick?Math.min(.15,(now-lastTick)/1000):0;lastTick=now;
 const speed=state.still?5:1;
 if(c.running){
  const valveFactor=c.open.filter(Boolean).length===2?1:.46;
  c.elapsed+=dt;
  c.fraction=cap(c.fraction+dt*valveFactor*speed/(c.cycle?3.3:8),0,1);
  const u=c.fraction;
  const p0=c.cycle?c.lastP:c.pressure, end=c.family===2?25:isMass()?c.pressure*.12:0;
  c.reading=end+(p0-end)*Math.pow(1-u,1.35);
  const previous=c.cycle?c.initialMass:0;
  const transfer=isMass()?goal():c.mass*(c.needsHold&&!c.cycle?.91:.98);
  c.amount=previous+(transfer-previous)*u;
  if(u>=1){
   c.running=false;c.reading=end;tone('link');paint();message('Auto-stop · Verify the isolated reading.');
  }
 }else if(c.verify===1){
  c.holdTime+=dt*speed;
  const fraction=cap(c.holdTime/4,0,1);
  if(!isMass())c.reading=goal()+(c.needsHold&&!c.cycle?c.extra*Math.max(0,(fraction-.18)/.82):0);
  if(fraction>=1){
   c.verify=2;c.step=4;paint();tone('pick');return
  }
 }
 if(!c.history.length||now-(simulate.stamp||0)>80){
  c.history.push(isMass()?c.amount:c.reading);if(c.history.length>80)c.history.shift();simulate.stamp=now;
 }
 updateReadings();
 if(c.running||c.verify===1)nextFrame=requestAnimationFrame(simulate);
}
function verdict(){
 const c=call;
 if(c.done)return report();
 const rising=!isMass()&&c.reading>goal()+.05;
 const answer=isMass()?`The net amount meets ${pct()}% of ${c.mass} lb.`:rising?'Pressure rose above the target. Resume recovery.':'The isolated pressure held at the target. Record it.';
 const opts=isMass()?[answer,'The cylinder is now 100% full.','The scale reading is the cylinder’s tare weight.']:[answer,rising?'The first reading was enough. Accept it.':'Pressure rose above the target. Resume recovery.','A pressure reading alone confirms the system is dry.'];
 fieldModal('Evidence check · Final decision','What does the reading prove?',`<div class="screen"><div class="micro">Target / observed after hold</div><div class="digits" style="font-size:23px">${gaugeTarget()} / ${isMass()?c.amount.toFixed(2)+' lb':fmtP(c.reading)}</div><small>${isMass()?'Compressor '+(c.works?'working':'failed')+' · verified tare':'Automatic isolation · simulated 3-minute wait'+(c.family===0?' · 0 in Hg vacuum = 0 psig at standard atmosphere':'')}</small></div><div class="choices">${shuffle(opts.map((x,i)=>sub('verdict-'+i,x,'choice'))).join('')}</div><div id="rationale"></div>`)
}
function evaluateVerdict(i,b){
 if(i){
  incident(isMass()?3:4,'Handoff stopped for review.',40,5,20);b.disabled=true;b.classList.add('wrong');
  $('#rationale').innerHTML='<div class="note wrong">+$40 rework · '+coachNotes[isMass()?3:4]+'</div>';return
 }
 if(!isMass()&&call.reading>goal()+.05){
  call.step=3;call.verify=0;call.cycle++;call.fraction=0;call.initialMass=call.amount;call.lastP=call.reading;
  close();paint();tone('success');message('Rebound caught · Run the recovery unit again.');return
 }
 finish()
}
function finish(){
 if(call.done)return;
 const log=callKept();call.done=true;call.step=5;
 const before=rank(),points=result()+50;
 career.points+=points;career.cleared++;if(!call.events.length&&!call.hints)career.clean++;
 if(!career.seen.includes(call.family))career.seen.push(call.family);
 const entry={id:call.id,name:model.titles[call.vi],gas:call.gas,score:result(),points,outcome:`${call.amount.toFixed(2)} lb collected · ${call.cycle} rebound(s)`,events:call.events.map(e=>e.detail+' +$'+e.cost),promotion:before!==rank()?rank():''};
 career.history.unshift(entry);career.history.length=Math.min(20,career.history.length);
 log?.answer({id:'sim/call/'+['leak','small','chiller'][call.family],ok:!call.events.length,tries:1+call.events.length}).end({score:result()});
 tone('win');paint();report()
}
function report(){
 const c=call,r=career.history[0];
 fieldModal('Work order '+idStr()+' closed',r.promotion?'Promoted · '+r.promotion:'Service report',`<div class="scoregrid">${glass('Call score',r.score+'/100')}${glass('Earned','+'+r.points+' XP')}${glass('Rework','$'+costs())}</div>
 <p><strong>${model.name} · ${c.gas}</strong><br>${r.outcome}. ${isMass()?'The mass option was used for this small appliance.':'Verified at '+fmtP(c.reading)+' after isolation.'}</p>
 <div class="note">${r.events.length?r.events.map(e=>`<div>${e}</div>`).join(''):'Clean run · no blocked decisions.'}<small>${c.hints} hints · Safety ${c.safety}/100 · Containment ${c.containment}/100</small></div>
 <p><strong>Explain it back</strong><br>${['Why did you trust the second sample? What would a rising pressure mean?','How would your target change with a different compressor condition?','Why does the pressure reference matter? Explain what higher purge counts can mean.'][c.family]}</p>`+next('new','Take next call')+`<div class="row">${sub('adaptive','Practice weak areas')}${sub('career','Career log')}</div>`);keptNote('calls')
}
function takeJob(family){
 if(!call.done&&call.step+call.scans.flat().length+Number(call.discovered)>0){
  fieldModal('Dispatch','Leave this work order?',`<p>Your unfinished work will be replaced. Your XP, completed calls and coaching record stay saved.</p>`+next('replace-'+family,'Replace call')+btn('close','Keep working','outline'));return
 }
 replaceJob(family)
}
function replaceJob(family){
 const unseen=[0,1,2].filter(i=>!career.seen.includes(i));
 const chosen=family===3?(unseen.length?unseen[0]:pick([0,1,2].filter(i=>i!==call.family))):family;
 clearTimers();close();loadCall(createJob(chosen));paint();tone('pick')
}
function roster(){
 fieldModal('Dispatch · '+rank(),'Recovery calls',`<div class="cards">${families.map((f,i)=>`<button class="job" data-svc="job-${i}"><img src="${assets[f.scene]}" alt=""><div><span class="micro">${f.type}</span><strong>${f.name}</strong><small>${['Compare two detector passes','Calculate a recovery mass','Interpret a purge trend'][i]}</small></div></button>`).join('')}
 <button class="tile" data-svc="job-3">${icon('target')} Dispatch a new call<small>Prioritize unseen equipment</small></button></div><small>Changing calls replaces unfinished work after confirmation. Each new call draws a new set of observations.</small>`+btn('close','Return to current call','outline'),true)
}
function careerLog(){
 fieldModal('Career log · '+career.cleared+' calls',rank(),`<div class="scoregrid">${glass('Service XP',career.points)}${glass('Clean solo',career.clean)}${glass('Equipment',career.seen.length+'/3')}</div>
 <div class="list">${ranks.map((n,i)=>`<div class="headrow"><strong class="${i<=rankIndex()?'teal':''}">${i<=rankIndex()?'✓ ':''}${n}</strong><small>${['Start','1 call','3 calls · all rigs','6 calls · all rigs · 2 unaided clean'][i]}</small></div>`).join('')}</div>
 <details><summary>Technical lab · ${Object.values(career.concepts||{}).filter(Boolean).length}/10 checks correct</summary><div class="list">${Object.entries(checkLabels).map(([id,n])=>'<div class="headrow"><span>'+n+'</span><strong>'+((career.concepts||{})[id]==null?'—':career.concepts[id]?'Correct':'Review')+'</strong></div>').join('')}</div></details>
 <small>Game ranks only. Hints are free. Solo runs require no hints or blocked decisions. The call score averages safety, containment and remaining cost points. Each $2 of simulated rework spends one of 100 cost points. Earn your score plus 50 XP.</small>
 <div class="list">${career.history.slice(0,5).map(v=>`<div class="note headrow">#${v.id} · ${v.name}<b>${v.score}/100</b></div>`).join('')}</div>
 ${next('adaptive','Practice weak areas')}<div class="row">${btn('study','Save study record','outline')}${sub('classicProgress','Lab & exam progress')}</div>`)
}
function notebook(){
 fieldModal('Technician log · '+idStr(),model.titles[call.vi],evidence()+`<div class="list">${plans().slice(0,call.plan).map(v=>`<div>${v.title}<br><strong>${v.right}</strong></div>`).join('')}</div>`+
 (call.events.length?`<div class="note">${call.events.slice(-6).map(e=>`<p>+$${e.cost} · ${e.detail}</p>`).join('')}</div>`:'')+
 '<small>These are simulated work orders. Color matching, channel controls, transfer curves and isolation are simplified for teaching. Assume a qualified instructor has checked connections, vapor paths, the vessel and all safety requirements. Never use the animation to sequence real equipment.</small>'+btn('close','Back to rig'))
}
function tip(){
 call.hints++;saveAll();
 const ctx=call.step===0?(call.family===0?0:isMass()?3:6):call.step===1?plans()[call.plan].t:call.step===2?5:call.step===3&&call.fraction<1?5:isMass()?3:4;
 fieldModal('Offline coach · '+topicsField[ctx],phases[Math.min(call.step,4)],`<strong>${cue(true)}</strong><div class="note">${coachNotes[ctx]}</div><small>Coach drills draw on your blocked decisions and missed exam topics. No server connection or student account is required.</small>`+btn('close','Try it now')+sub('adaptive','Practice this skill','outline',`data-skill="${ctx}"`))
}
// Guided, parameterized retrieval practice. Incorrect decisions increase priority.
function drillItem(t){
 const n=pick([1.5,2,2.5,3,3.5]),f=pick([true,false]),x=pick([6,7,12,16]),g=pick(['R-22','R-410A']),lo=pick([true,false]),v=pick([24,25,31,42]),p=f?90:80;
 const rows=[
 [`Which two-pass signal most warrants confirmation?`,[`${80+x} then ${70+x}`,`99 then ${x}`,`${x} then 12`]],
 [`You must collect ${x} lb of ${g}. Which rated refillable vessel has a matching label and space for this job?`,[`${g} · ${x+2} lb free`,`${g} · ${x-1} lb free`,`${g==='R-22'?'R-410A':'R-22'} · ${x+5} lb free`]],
 [`A tight ${lo?'R-123 chiller':x+' lb '+g+' split system'} needs major repair. Pick the standard recovery endpoint for a 2024 device.`,[lo?'25 mm Hg absolute':'0 in Hg vacuum',lo?'25 in Hg vacuum':'25 mm Hg absolute','10 in Hg vacuum']],
 [`A small appliance contains ${n} lb. The compressor ${f?'works':'failed'}. What minimum mass applies with a 2024 recovery unit?`,[(n*p/100).toFixed(2)+' lb',(n*(170-p)/100).toFixed(2)+' lb',n.toFixed(2)+' lb']],
 [`The chiller target is 25 mm Hg absolute. After isolation the reading ${v<=25?'holds at':'rises to'} ${v} mm Hg absolute. What now?`,[v<=25?'Log the stable endpoint':'Investigate and resume recovery',v<=25?'Call this a rebound above target':'Log the endpoint','Assume dehydration is complete']],
 [`The training scale reads ${x} lb empty and ${x+n} lb after recovery. How much was collected?`,[n+' lb',x+' lb',(x+n)+' lb']],
 [`A chiller below atmospheric pressure goes from 2 purge cycles per day to ${x+8}. What should be investigated?`,['Air entering the circuit','A guaranteed full charge','Water flow is definitely stopped']],
 [`What hazard can a major refrigerant release create in a poorly ventilated space?`,['Oxygen displacement','An increase in available oxygen','Automatic removal of airborne contaminants']]
 ];return rows[t]
}
function adaptive(topic){
 if(!drill){
  const weights=career.mistakes.slice();
  state.missed.forEach(i=>{const q=bank[i];if(q)weights[[1,3,2,6][q[0]]]++});
  if(topic!==undefined)weights[topic]+=50;
  const order=shuffle(weights.map((_,i)=>i)).sort((a,b)=>weights[b]-weights[a]);
  drill={order:[order[0],order[1],order[0]],n:0,right:0,log:window.Record?.begin({kind:'sim',ref:'coach',title:'Coach practice',of:3})}
 }
 if(drill.n===3){
  const grade=drill.right,t=drill.order[0];drill.log?.end();drill=null;career.drills++;saveAll();
  fieldModal('Retrieval practice',grade+' / 3 correct',`<p>Focus skill · <strong>${topicsField[t]}</strong></p><div class="note">${coachNotes[t]}</div>`+next('return','Return to work')+sub('adaptive','Another set'));keptNote('coach');return
 }
 const t=drill.order[drill.n];
 drill.item??=drillItem(t);
 const [question,answers]=drill.item;
 fieldModal(`Coach · ${topicsField[t]} · ${drill.n+1}/3`,question,`<div class="choices">${shuffle(answers.map((a,i)=>sub('drill-'+i,a,'choice'))).join('')}</div><div id="rationale"></div><small>Practice is ungraded. The focus skill comes back later with another example.</small>`);
 if(drill.answered!==undefined)scoreDrill(drill.answered)
}
function scoreDrill(i){
 const t=drill.order[drill.n];
 if(drill.answered===undefined){
  if(!i)drill.right++;
  drill.log?.answer({id:'sim/coach/'+(t+1)+'-'+(drill.n+1),ok:!i});
  career.mistakes[t]=cap(career.mistakes[t]+(i?2:-1),0,9);saveAll();drill.answered=i;tone(i?'bad':'success')
 }
 $$('#overlay .choice').forEach(b=>{b.disabled=true;if(b.dataset.svc==='drill-0')b.classList.add('good');else if(b.dataset.svc==='drill-'+i)b.classList.add('wrong')});
 $('#rationale').innerHTML=`<div class="note">${coachNotes[t]}</div>`+next('more','Continue')
}


const sideNames=()=>call.family===2?['Channel A','Channel B']:['Low side','High side'];
function cue(explicit=false){
 if(call.done)return 'Job recorded. Review your decisions or dispatch another call.';
 if(call.step===0){
  if(!call.discovered)return 'Read the data plate with the inspection light.';
  if(allRead())return 'Review your evidence and choose a diagnosis.';
  if(call.hard&&!explicit)return 'Collect the remaining site readings.';
  if(call.family===0)return 'Equip the detector. Take two samples at each marked site.';
  return 'Inspect all three records with the light.';
 }
 if(call.step===1)return 'Review the findings and finish planning this job.';
 if(call.step===2)return call.leads.every(Boolean)?'Tare the scale with the empty vessel in place.':'Drag each hose to its matching socket, then tare the scale.';
 if(call.step===3)return call.running?'Flow active. Turn a valve to change the transfer rate.':call.verify===1?'Watch for a change during isolation.':call.fraction>=1?'Transfer paused. Run the isolation check.':!call.open.some(Boolean)?'Open a channel with its valve control.':'Start the recovery unit. Two open channels move more per second.';
 return 'Use the final reading to decide whether to sign off.';
}
// The low-side gauge on psig rigs is a compound gauge: 30 in Hg vacuum to 0, then 0 to 300 psig.
const compound=i=>i===0&&call.family!==2;
function pinAngle(i,n){
 const max=call.family===2?600:i?500:300;
 return compound(i)?-95+220*cap(n/max,0,1):-125+cap(n/max,0,1)*250;
}
function dialSVG(i){
 const color=i?'#ff7a6a':'#4ebdff',max=call.family===2?600:i?500:300;
 const mark=(deg,len,stroke,w)=>`<path transform="rotate(${deg} 70 70)" d="M70 12v${len}" stroke="${stroke}" stroke-width="${w}"/>`;
 const label=(deg,t,cl='')=>{const theta=deg*Math.PI/180;return `<text x="${70+44*Math.sin(theta)}" y="${73-44*Math.cos(theta)}" ${cl}>${t}</text>`};
 const ticks=compound(i)?
  Array.from({length:7},(_,j)=>mark(-125+j*5,j%3?4:8,j%3?'#5f8db8':'#7fbaff',j%3?1:1.8)).join('')+label(-125,'30','class="vac"')+
  Array.from({length:31},(_,j)=>mark(pinAngle(i,j*10),j%5?4:8,j%5?'#758393':color,j%5?1:1.8)).join('')+[0,100,200,300].map(v=>label(pinAngle(i,v),v)).join('')+
  `<text x="45" y="86" class="vac" style="font-size:6.5px">in Hg</text>`
 :Array.from({length:51},(_,j)=>{
  const deg=-125+j*5;
  return mark(deg,j%5?4:8,j%5?'#758393':color,j%5?1:1.8)+(j%10?'':label(deg,j*max/50))
 }).join('');
 return `<svg viewBox="0 0 140 140" class="realDial" aria-hidden="true"><defs><linearGradient id="rim${i}" x2=".4" y2="1"><stop stop-color="#d3e4ee"/><stop offset=".25" stop-color="#3a5365"/><stop offset=".47" stop-color="#91a4b7"/><stop offset=".7" stop-color="#15202c"/><stop offset="1" stop-color="#62717f"/></linearGradient></defs><circle cx="70" cy="70" r="68" fill="url(#rim${i})"/><circle cx="70" cy="70" r="63" fill="#0a111b" stroke="${color}" stroke-width="3"/><circle cx="70" cy="70" r="60" fill="none" stroke="#384757"/>${ticks}<text x="70" y="54" style="font-size:9px;fill:${color}">${unit()}</text><path id="pin${i}" d="M70 14L73 81H67Z" fill="#ffcf6c"/><circle cx="70" cy="70" r="7" fill="url(#rim${i})"/><rect x="39" y="93" width="62" height="22" rx="4" fill="#182e3e"/><text id="dial${i}" x="70" y="109" style="font-size:16px;fill:white">—</text></svg>`
}
function tag(k,pos,label,att=false,kind=''){
 const [x,y]=pos,left=x>60;
 return `<button data-site2="${k}" class="site2 ${kind} ${left?'west':''} ${att?'checked':''}" style="left:${x}%;top:${y}%" aria-label="${label}"><i>${att?icon('check'):''}</i><span>${label}</span></button>`
}
function rig(){
 const c=call;
 let sites='',lines='';
 if(!c.step||c.step===1){
  sites=tag('plate',model.plate,'Data plate',c.discovered,'plate2');
  sites+=model.dots.map((a,i)=>tag(i,a,model.labels[i]+(c.family===0&&c.scans[i].length?' '+c.scans[i].length+'/2':''),c.scans[i].length===(c.family===0?2:1),'sample'+i)).join('')
 }else{
  model.ports.forEach(([x,y],i)=>{
   const color=i?'red':'blue',k=i?'high':'low';
   if(c.leads[i]){
    const d=`M${x*10} ${y*5.63} C${x*10+60} ${y*5.63+124} ${380+i*110} 470 ${390+i*100} 582`;
    lines+=`<path d="${d}" stroke="#02070e" stroke-width="11"/><path d="${d}" stroke="${i?'#c63328':'#0865c4'}" stroke-width="8"/><path d="${d}" stroke="${i?'#ff967a':'#78caff'}" stroke-width="2" class="${c.running&&c.open[i]?'stream':''}"/>`
   }
   sites+=tag(k,[x+(i?1:-1),y+(i?-2:2)],sideNames()[i],c.leads[i],color)
  })
 }
 return `<div id="bay2" data-machine="${c.family}"><div id="bench2"><div class="sceneImage"></div><div id="shine"></div><svg viewBox="0 0 1000 563" class="rubber" fill="none">${lines}</svg>${sites}</div></div>`
}
function tools2(){
 return ['light','probe','blue','red'].map((id,i)=>{
  const label=['Light','Detector','Blue hose','Red hose'][i];
  const graphic=i<2?picture(i?5:0):`<svg viewBox="0 0 105 70" aria-hidden="true"><defs><linearGradient id="brass${i}" x2="0" y2="1"><stop stop-color="#884317"/><stop offset=".42" stop-color="#ffe296"/><stop offset=".8" stop-color="#ae611e"/><stop offset="1" stop-color="#45250e"/></linearGradient></defs>${[10,5,0].map(z=>`<g transform="translate(0 ${z}) rotate(-18 53 30)"><ellipse cx="52" cy="27" rx="34" ry="16" stroke="#050913" stroke-width="10" fill="none"/><ellipse cx="52" cy="27" rx="34" ry="16" class="wire" stroke-width="7" fill="none"/><path d="M19 28Q50 59 86 28" stroke="white" stroke-opacity=".27" fill="none"/></g>`).join('')}<path d="M27 53Q39 67 80 49" fill="none" class="wire" stroke-width="7"/><g transform="rotate(-20 82 47)" fill="url(#brass${i})" stroke="#94551b"><rect x="68" y="41" width="24" height="12"/><rect x="76" y="39" width="14" height="16"/><rect x="90" y="42" width="9" height="10"/></g></svg>`;
  return `<button data-kit="${id}" class="gearItem ${id}" aria-pressed="${held===id}"><kbd>${i+1}</kbd>${graphic}<span>${label}</span></button>`
 }).join('')
}
function toggleKit(id){
 held=id;tone();$$('[data-kit]').forEach(el=>el.setAttribute('aria-pressed',el.dataset.kit===held));
 const active=$('#rfLabel');if(active)active.textContent=id==='probe'?'Detector · sweeping':'Service log'
}
function updateStats(){
 if(!$('#fSafety'))return;
 $('#fSafety').textContent=call.safety+'%';$('#fContain').textContent=call.containment+'%';$('#fCost').textContent='$'+costs();
}
function updateReadings(){
 if(!$('#dial0'))return;
 const c=call;
 for(const i of [0,1]){
  const n=c.leads[i]?c.reading:0;
  $('#pin'+i).style.transform=`rotate(${pinAngle(i,n)}deg)`;
  $('#dial'+i).textContent=c.leads[i]?n.toFixed(1):'—'
 }
 const yRange=isMass()?goal():c.pressure;
 const line=c.history.map((v,i)=>[i*3+2,55-48*(v/yRange)].join(',')).join(' ');
 $('#trace').setAttribute('points',line||'0,55 245,55');
 $('#fieldWeight').textContent=c.tared?c.amount.toFixed(2):c.step>=2?(c.family===2?'120.00':'16.00'):'— —';
 $('#rate').textContent=c.running?`${c.open.filter(Boolean).length===2?'100':'46'}% flow`:c.verify===1?`${Math.round(c.holdTime*45)} / 180 s`:c.verify===2?'Checked':c.fraction>=1?'Auto-stop':'Standby';
 $('#transfer').style.width=(c.verify===1?c.holdTime/4:c.fraction)*100+'%';
}
function paint(){
 if(!state.fieldActive)return;
 const c=call,f=model,k=Math.min(c.step,4);
 service.style.setProperty('--art2','url("'+assets[f.scene]+'")');
 const cta=c.done?next('report','View report'):c.step===4?next('resolve','Review reading'):c.step===1||c.step===0&&allRead()?next('plan','Review findings'):sub('notes',icon('quiz')+' Field notes');
 const title=f.titles[c.vi];
 const controls=[0,1].map(i=>{
  const color=i?'red':'blue';
  return `<button data-svc="valve-${i}" class="fvalve ${color}" aria-label="${sideNames()[i]} valve" aria-pressed="${c.open[i]}" ${c.step<2||c.step>3?'disabled':''}><span class="wheel"><i></i></span><span>${c.open[i]?'Open':'Closed'}</span></button>`
 }).join('');
 const working=c.step===3,verify=c.fraction>=1;
 service.innerHTML=`<div class="bayStage">
 ${rig()}
 <section id="ticket" class="fpanel">
 <div class="headrow">${sub('roster',icon('target')+' CALL '+idStr()+icon('down'),'eyebrow')}<span class="type">${f.type}</span></div>
 <h1>${title}</h1><div class="address">${f.locations[c.vi]} · ${f.name}</div>
 <p class="complaint">${f.stories[c.vi]}</p>
 <div class="flowList">${phases.map((p,i)=>`<div class="fstep ${c.step>i?'won':k===i?'now':''}"><i>${c.step>i?icon('check'):pad(i+1)}</i>${p}</div>`).join('')}</div>
 <div class="stats"><span>Safety<b id="fSafety"></b></span><span>Contain<b id="fContain"></b></span><span>Rework<b id="fCost"></b></span></div>
 <div class="row">${cta}${sub('hint2',icon('hint'),'outline askHelp','aria-label="Field coach" title="Field coach (H)"')}</div>
 </section>
 <aside class="fpanel telemetry">
 <div class="headrow"><span class="micro">Live manifold</span><span class="linkState">${c.leads.filter(Boolean).length}/2</span></div>
 <div class="meters">${[0,1].map(i=>`<div>${dialSVG(i)}<b>${sideNames()[i]}</b></div>`).join('')}</div>
 <div class="osc"><div class="headrow"><span class="micro" id="rfLabel">${c.step<2?'Service log':isMass()?'Mass · lb':'Pressure'}</span><b id="probeN">${c.discovered?c.gas:'—'}</b></div>
 <svg viewBox="0 0 245 62" preserveAspectRatio="none"><polyline id="trace" stroke="#50f3ca" stroke-width="2" fill="none"/></svg></div>
 <div id="readings">${c.step<2?findings().map((v,i)=>`<div><span>${f.labels[i]}</span><b>${v}</b></div>`).join(''):`<div>Refrigerant<b>${c.gas}</b></div><div>Charge<b>${c.mass} lb</b></div><div>Target<b>${c.family===0?'0 psig (0 in Hg)':target()}</b></div>`}</div>
 ${sub('inside',icon('box')+(c.family?' Split system 3D':' Inside the system'),'insideBtn')}
 </aside></div>
 <div class="strip"><span id="fieldMessage" role="status"></span><span id="cue2">${cue()}</span></div>
 <section class="rack">
 <div class="toolRack">${tools2()}</div>
 <div class="valvePanel">${controls}</div>
 <div class="scalePad"><div class="micro">${c.tared?'Net':'Gross'} · lb</div><div id="fieldWeight"></div>${sub('tare',c.tared?'Tared ✓':'Tare scale','tare',c.step!==2||c.tared?'disabled':'')}</div>
 <div class="motor"><div class="headrow"><span class="micro">Recovery</span><b id="rate"></b></div><div class="meter"><div id="transfer"></div></div>${sub('runMotor',icon(c.running?'pause':'play')+(c.running?'Pause':c.verify===1?'Isolating…':verify?'Verify hold':'Start unit'),'power',!working||c.verify===1?'disabled':'')}</div>
 </section><div class="sfoot">${sub('career',icon('trophy')+rank(),'byline')}${sub('author','Frostline 608 · Jarret A. Orcutt','byline','title="About the instructor and project"')}${sub('help','Controls '+icon('keys'),'byline')}</div>`;
 updateStats();updateReadings();hud();saveAll()
}
function enterField(){
 document.body.classList.remove("atHome");
 close();state.fieldActive=true;$('#lab').classList.add('hidden');service.classList.remove('hidden');
 document.body.classList.add('oncall');
 $$('nav button').forEach(b=>b.classList.toggle('active',b.dataset.do==='field'));paint()
}
function enterLab(){
 document.body.classList.remove("atHome");
 clearTimers();close();state.fieldActive=false;$('#lab').classList.remove('hidden');service.classList.add('hidden');
 document.body.classList.remove('oncall');
 $$('nav button').forEach(b=>b.classList.toggle('active',b.dataset.do==='lab'));render();
}
const oldProgress=actions.progress,oldPrefs=actions.prefs;
Object.assign(actions,{field:()=>state.fieldActive?roster():enterField(),lab:enterLab,adaptive:()=>adaptive(),
 progress:()=>state.fieldActive?careerLog():oldProgress(),about:()=>author(),
 prefs:()=>state.fieldActive?settings2():oldPrefs(),
 audio:()=>{setSound();actions.prefs()},still:()=>{state.still=!state.still;save();hud();actions.prefs()},
 independent:()=>{state.independent=!state.independent;save();if(!state.fieldActive)render();actions.prefs()},
 clear:()=>fieldModal('Settings','Erase all saved progress?',`<p>All career, exam and guided records will be erased in this browser.</p>`+sub('erase','Erase all progress')+btn('close','Keep my record','primary'))
});
function settings2(){
 // The same switches as the Guided Lab settings, so a choice made in one place shows in both.
 const sw=(id,label,v)=>`<button data-do="${id}" class="switch" aria-pressed="${v}">${label}</button>`;
 fieldModal('Frostline 608','Settings',
 sw('independent','Independent practice',state.independent)+'<small>In Guided Lab, hide the suggested tool and target. Hints stay available.</small>'+
 sw('audio','Sound effects',state.sound)+sw('still','Reduce motion and shorten cycles',state.still)+
 sub('help','Controls and simulation limits')+sub('author','Meet the developer')+sub('roster','Change work order')+btn('clear','Erase local progress','outline')+
 `<small>${canSave?'Progress is saved in this browser.':'This browser cannot store progress.'} No accounts or analytics. Shorter cycles are included with reduced motion.</small>`)
}
function help(){
 fieldModal('Service controls','How to play',`<p>Start with the plate. Drag a tool onto a labeled point or tap the tool and then its target. Record all observations and review the findings on your work order.</p><div class="note">On this training rig, match each lead to its socket. Zero the scale and turn at least one valve. Start the unit and see what changes when you turn the second valve. Check the isolated reading after auto-stop.</div><p><kbd>1–4</kbd> Tools &nbsp; <kbd>H</kbd> Coach &nbsp; <kbd>I</kbd> Inside &nbsp; <kbd>Esc</kbd> Close</p><small>For classroom practice only. Ports and controls are standardized simulator inputs. The instructor handles all real safety, setup, connections, isolation and handoff. Measurements and costs are synthetic. Use equipment-specific procedures in supervised training.</small>`+next('return','Return to call'))
}
function handle2(id,b){
 const [name,num]=id.split('-'),n=Number(num);
 const commands={roster,report,career:careerLog,notes:notebook,help,author,inside:()=>inside(),hint2:tip,
  plan,pick:()=>decide(n,b),accepted:()=>{call.plan++;if(call.plan===3){call.step=2;held='';close();paint();message('Rig staged · Select a lead to connect.')}else plan()},
  unsafe:()=>unsafe(b),
  logplate:()=>{const first=!call.discovered;call.discovered=true;close();paint();if(allRead())plan();else message((first?'Instructor clearance recorded. ':'')+cue())},
  valve:()=>valve(n),tare:()=>{call.tared=true;tone('link');ready()},
  runMotor:operate,resolve:verdict,verdict:()=>evaluateVerdict(n,b),
  new:()=>takeJob(3),job:()=>takeJob(n),replace:()=>replaceJob(n),return:close,classicProgress:oldProgress,
  adaptive:()=>adaptive(b.dataset.skill===undefined?undefined:Number(b.dataset.skill)),drill:()=>scoreDrill(n),
  more:()=>{drill.n++;delete drill.item;delete drill.answered;adaptive()},
  erase:()=>{clearTimers();state=initial();career=state.career=newCareer();drill=null;quiz=null;run=getRun();m=missions[0];loadCall(createJob(0));render();enterField()}
 };
 commands[name]?.()
}
function siteAction(k){
 if(k==='low'||k==='high')attach(k);else recordSite(k)
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b||b.disabled)return;
 if(b.dataset.svc)handle2(b.dataset.svc,b);
 if(b.dataset.kit&&(!ignoreClick||e.detail===0))toggleKit(b.dataset.kit);
 if(b.dataset.site2!==undefined)siteAction(b.dataset.site2)
});
document.addEventListener('keydown',e=>{
 if(document.body.classList.contains("atHome")||!state.fieldActive||overlay.open||e.repeat||e.ctrlKey||e.altKey||e.metaKey)return;
 if(/^[1-4]$/.test(e.key))toggleKit(['light','probe','blue','red'][+e.key-1]);
 if(e.key.toLowerCase()==='h')tip();if(e.key.toLowerCase()==='i')inside()
});
function findSite(x,y){
 const direct=document.elementFromPoint(x,y)?.closest('[data-site2]');
 if(direct)return direct;
 let nearest,dist=42;
 for(const el of $$('[data-site2]')){
  const r=el.getBoundingClientRect(),d=Math.hypot(x-r.x-r.width/2,y-r.y-r.height/2);
  if(d<dist){dist=d;nearest=el}
 }
 return nearest
}
service.addEventListener('pointerdown',e=>{
 const b=e.target.closest('[data-kit]');if(!b||!e.isPrimary||e.button!==0)return;
 dragging={x:e.clientX,y:e.clientY,b,id:e.pointerId};ignoreClick=false;b.setPointerCapture(e.pointerId)
});
service.addEventListener('pointermove',e=>{
 if(!state.fieldActive||overlay.open)return;
 const x=e.clientX,y=e.clientY;
 if(dragging&&e.pointerId===dragging.id){
  if(!ghost&&Math.hypot(x-dragging.x,y-dragging.y)>6){
   toggleKit(dragging.b.dataset.kit);ghost=dragging.b.cloneNode(true);ghost.id='fieldGhost';ghost.removeAttribute('data-kit');document.body.appendChild(ghost)
  }
  if(ghost){ghost.style.left=x+'px';ghost.style.top=y+'px'}
 }
 const r=$('#bench2').getBoundingClientRect();
 const nx=100*(x-r.left)/r.width,ny=100*(y-r.top)/r.height;
 $('#shine').style.background=held==='light'?`radial-gradient(circle at ${nx}% ${ny}%,#fff7bf52,transparent 12%)`:'';
 if(held!=='probe'||call.family!==0||call.step!==0)return;
 const hit=findSite(x,y)?.dataset.site2;
 const level=Math.round(Math.max(...model.dots.map(([a,b],i)=>call.signals[i][Math.min(1,call.scans[i].length)]*(hit===String(i)?1:Math.exp(-.03*((nx-a)**2+(ny-b)**2*.45))))));
 $('#probeN').textContent=level+' / 100';$('#trace').setAttribute('points',Array.from({length:65},(_,i)=>`${i*3.8},${33+Math.sin(i*.74+performance.now()/90)*level*.27}`).join(' '));
 if(level>10&&performance.now()-probeTick>550-level*4.4){tone(level>60?'hit':'pick');probeTick=performance.now()}
});
function drop(e){
 if(!dragging||dragging.id!==e.pointerId)return;
 dragging=null;if(!ghost)return;
 ghost.remove();ghost=null;ignoreClick=true;setTimeout(()=>ignoreClick=false,250);
 if(e.type!=='pointerup')return;
 const b=findSite(e.clientX,e.clientY);
 if(b)siteAction(b.dataset.site2);else message('Drop onto a marker or a label.',true)
}
document.addEventListener('pointerup',drop);document.addEventListener('pointercancel',drop);
document.addEventListener('visibilitychange',()=>{if(document.hidden&&state.fieldActive)stopForModal()});
window.addEventListener('pagehide',()=>{if(state.fieldActive)clearTimers()});


const labChecks=()=>logOf('checks','Technical lab checks',Object.keys(checkLabels).length);
function inside(initial='inside'){stopForModal();labChecks();openWorkshop({show,close,icon,tone,initial,still:state.still,onResult:(id,correct)=>{
 const key='concepts';career[key]??={};career[key][id]=correct;
 const log=labChecks();if(log?.answer({id:'sim/check/'+id,ok:!!correct}).data.done>=Object.keys(checkLabels).length)log.end();
 saveAll();
}})}
function author(){
 fieldModal('Independent project · Frostline','Jarret A. Orcutt',`<div class="bio"><img src="assets/mark.svg" width="52" alt=""><div><strong>EPA Section 608 Universal</strong><br>HVAC/R · Career and technical education</div></div>
 <p>“What changed on the gauge, and what would you do next?” That’s the question behind Frostline. I built the lab with AI-assisted development so students can make a decision, see the result and explain their thinking before they touch real equipment.</p>
 <p>I worked as an HVAC/R lab instructor’s assistant in 2023. My Bachelor of Applied Science in Career and Technical Education Leadership and Associate of General Studies were both earned summa cum laude. My cumulative GPA was 4.00.</p>
 <details open><summary>Technical preparation · 15 HVAC credits</summary><p>Refrigeration Theory (3), Electrical and Controls for HVAC (6) and Basic Refrigeration Servicing (6). I earned an A in each course. I also teach noncredit AI courses. The exercises in this lab let students trace a cycle, test a control circuit and make service decisions.</p></details>
 <details><summary>Instructional design and accessibility</summary><p>My coursework covered curriculum development, instructional facility design, teaching methods, assessment, diverse learners, disability access, instructional supervision and program evaluation. The lab pairs scaffolded practice with independent calls, keyboard alternatives, an accessible cycle diagram and explanations tied to the learner’s own mistakes.</p></details>
 <details><summary>Safety and continuing education</summary><p>ESCO Institute · EPA Section 608 Universal technician certification, October 2023. Prior training includes OSHA 10, General Industry Safety, CPR and First Aid, and Basic Life Support.</p>
 <strong>FEMA Emergency Management Institute</strong><ul><li>IS-5.A · An Introduction to Hazardous Materials</li><li>IS-240.C · Leadership and Influence</li><li>IS-244.b · Developing and Managing Volunteers</li><li>IS-870.A · Dams Sector: Crisis Management</li><li>IS-904 · Active Shooter Prevention: You Can Make a Difference</li><li>IS-1000 · Public Assistance Program and Eligibility</li></ul></details>
 <div class="row" data-hosted><a href="instructor.html">Teaching portfolio</a> <a href="course.html">Course</a></div><small>Independent education project. The technician credential belongs to the author. Frostline does not issue credentials or represent a college, certifying body or government agency. Practice here, not on a real machine. A real unit can shock, burn, poison or suffocate you, even switched off. Do not open one without training and a supervisor with you. If you are not trained, call a licensed technician.</small>`+next('inside','Explore the system')+btn('close','Back to lab','outline'),true)
}
Object.assign(actions,{
 park:()=>{clearTimers();close();paint()},
 dispatch:i=>{enterField();if(i!==call.family||call.done)takeJob(i)},
 directions:help,bench:k=>inside(k)
});
if(state.fieldActive===false)enterLab();else enterField();
document.body.classList.add("atHome");
if(['calls','inside','pt','controls','ai','guided','exam','author'].includes(location.hash.slice(1))){
 document.body.classList.remove('atHome');
 if(!state.fieldActive)render()
}
function launchLink(){
 const k=location.hash.slice(1);
 if(['inside','pt','controls','ai'].includes(k))inside(k);
 else if(k==='calls')enterField();
 else if(k==='guided')enterLab();
 else if(k==='exam')actions.exam();
 else if(k==='author')author();
}
launchLink();
// Links such as simulator.html#exam also work after the page has loaded.
window.addEventListener('hashchange',()=>{
 const k=location.hash.slice(1);
 if(k==='sources')return actions.sources?.();
 if(!['calls','inside','pt','controls','ai','guided','exam','author'].includes(k))return;
 document.body.classList.remove('atHome');
 if(state.fieldActive)stopForModal();
 if(overlay.open)close();
 if(!state.fieldActive&&k!=='calls')render();
 launchLink();
});


})();
