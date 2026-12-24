"use strict";
const $=s=>document.querySelector(s);
const $$=s=>[...document.querySelectorAll(s)];
const paths={
 box:'M12 2 2.5 7.3v9.5L12 22l9.5-5.2V7.3Z M2.5 7.3 12 13l9.5-5.7M12 13v9M7 5l9.5 5.5',
 target:'M12 2v5m0 10v5M2 12h5m10 0h5M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M14 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
 quiz:'M9 5H5v17h14V5h-4M9 3h6v4H9ZM8 13l3 3 5-5',
 book:'M12 6C9 4 6 3 2 4v15c4-1 7 0 10 2 3-2 6-3 10-2V4c-4-1-7 0-10 2v15',
 gear:'M9 4 10 2h4l1 2 2 1 2-.2 2.2 3.4L20 10v4l1.2 1.8-2.2 3.4-2-.2-2 1-1 2h-4l-1-2-2-1-2 .2-2.2-3.4L4 14v-4L2.8 8.2 5 4.8 7 5Z M15.5 12a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0',
 bolt:'M14 2 4 14h7l-1 8 10-13h-7Z',
 sound:'M3 9h4l5-5v16l-5-5H3ZM16 8q4 4 0 8M19 5q7 7 0 14',
 muted:'M3 9h4l5-5v16l-5-5H3ZM16 9l6 6m0-6-6 6',
 timer:'M20 14a8 8 0 1 1-16 0 8 8 0 1 1 16 0M10 2h4m-2 0v4m6 2 2-2m-8 8 3-4',
 pause:'M7 5h2v14H7Zm8 0h2v14h-2Z',play:'M6 4 20 12 6 20Z',
 full:'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',
 zoom:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0m-2 5 6 6M7 10h6m-3-3v6',
 out:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0m-2 5 6 6M7 10h6',
 check:'M4 12l5 5L20 6',x:'M5 5l14 14M19 5 5 19',
 hint:'M8 16C8 13 5 13 5 9a7 7 0 0 1 14 0c0 4-3 4-3 7ZM9 19h6m-5 3h4',
 keys:'M2 5h20v14H2Zm3 4h.1m3.4 0h.1m3.4 0h.1m3.4 0h.1m3.4 0h.1M5 12h.1m3.4 0h.1m3.4 0h.1m3.4 0h.1m3.4 0h.1M8 15h8',
 arrow:'M4 12h16m-6-6 6 6-6 6',reset:'M3 5v6h6m-6 0a9 9 0 1 1 2 7',
 mouse:'M5 9a7 7 0 0 1 14 0v6a7 7 0 0 1-14 0ZM12 6v4',
 warn:'M12 2 1.5 21h21ZM12 9v5m0 3h.1',down:'M6 9l6 6 6-6',
 trophy:'M7 3h10v7a5 5 0 0 1-10 0ZM7 5H3q0 7 4 7m10-7h4q0 7-4 7m-5 3v5m-5 1h10'
};
const icon=n=>'<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+paths[n]+'"/></svg>';
$$('[data-icon]').forEach(i=>i.outerHTML=icon(i.dataset.icon));
const pad=n=>String(n).padStart(2,'0');
const clock=t=>pad(Math.floor(t/60))+':'+pad(t%60);
const checkLabels={part0:'Compressor',part1:'Condenser',part2:'Metering device',part3:'Evaporator',pt:'Temperature differences',controls:'Controls diagnosis',claim0:'AI check · line temperature',claim1:'AI check · call path',claim2:'AI check · mass method',claim3:'AI check · detector evidence'};
const storeKey='frostline-608-1';
const initial=()=>({id:0,sound:true,still:matchMedia('(prefers-reduced-motion: reduce)').matches,independent:false,progress:[],best:[0,0,0,0],mastered:[],missed:[],attempts:0,hits:0});
let state=initial(),canSave=true;
try{Object.assign(state,JSON.parse(localStorage.getItem(storeKey)||'{}'))}catch{canSave=false}
function save(){try{localStorage.setItem(storeKey,JSON.stringify(state))}catch{canSave=false}}
const fresh=(n=0)=>({step:0,seconds:0,errors:0,hoses:[],pad:0,scans:[],cycle:0,run:n,started:false});
const getRun=()=>state.progress[state.id]??=fresh();
let run=getRun(),m=missions[state.id],tool=0,zoom=false,mutedClock=false,quiz=null;
const overlay=$('#overlay'),world=$('#world'),pointBox=$('#points');
let AudioEngine,noticeTimer,raf,answerFn,continueFn,returnFocus,drag,ignoreClick=false;
const assets=Object.fromEntries(['garage','chiller','window',...equipment.map(a=>a[0])].map(n=>[n,'assets/'+n+'.webp']));
const picture=(i,extra='')=>'<img '+extra+' src="'+assets[equipment[i][0]]+'" alt="" draggable="false">';
function tone(kind='pick'){
 if(!state.sound||window.FrostSound&&FrostSound.muted)return;   // one mute for the whole site
 try{
  AudioEngine??=new (window.AudioContext||window.webkitAudioContext)();
  if(AudioEngine.state==='suspended')AudioEngine.resume().catch(()=>{});
  const tones={pick:[490],success:[550,825],bad:[245,170],win:[523,659,784,1046],scan:[940,940,940],link:[310,620],hit:[1120]};
  (tones[kind]||tones.pick).forEach((f,i)=>{
   const o=AudioEngine.createOscillator(),g=AudioEngine.createGain(),t=AudioEngine.currentTime+i*.09;
   o.frequency.value=f;o.type='sine';o.connect(g);g.connect(AudioEngine.destination);
   g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.055,t+.009);g.gain.exponentialRampToValueAtTime(.0001,t+.16);o.start(t);o.stop(t+.17);
  })
 }catch{}
}
const xp=()=>(state.career?.points||0)+state.progress.reduce((t,r)=>t+(r?.earned||0)*50,0)+state.mastered.length*10;
function hud(){
 $('#xp').innerHTML=icon('bolt')+xp()+' XP';
 $('#time').textContent=clock(run.seconds);
 $('#sound').innerHTML=icon(state.sound?'sound':'muted');
 $('#sound').setAttribute('aria-label',$('#sound').title=state.sound?'Mute sound':'Enable sound');
 document.body.classList.toggle('still',state.still);
}
// Confirmations stay inline in the mission card. The #feedback live region reads them out.
let flashText='';
function flash(s){
 flashText=s;const e=$('#flash');
 if(e){e.className='flash on';e.innerHTML=icon('check')+'<span>'+s+'</span>'}
 $('#feedback').textContent=s+(run.step<5?' '+promptText():'');
}
function notify(s,warn=false){
 clearTimeout(noticeTimer);const e=$('#notice');e.innerHTML=icon(warn?'hint':'check')+s;e.className=warn?'show warn':'show';
 noticeTimer=setTimeout(()=>e.className='',warn?4000:2350)
}
setInterval(()=>{if(!document.body.classList.contains("atHome")&&!state.fieldActive&&run.started&&run.step<5&&!mutedClock&&!document.hidden){run.seconds++;$('#time').textContent=clock(run.seconds);if(run.seconds%5===0)save()}},1000);
window.addEventListener('pagehide',save);
const track=(n,max=5)=>'<div class="track">'+Array.from({length:max},(_,i)=>'<span class="'+(i<n?'fill':'')+'"></span>').join('')+'</div>';
function needed(){
 if(run.step===5)return -1;
 if((state.id===0||state.id===2)&&run.step===2&&run.pad)return 2;
 return m.steps[run.step][1]
}
function promptText(){
 if(run.step===5)return 'Mission complete. Choose another job in Missions.';
 if(needed()===2&&run.pad&&run.step===2)return run.pad===1?'Set the Recovery Cylinder on the scale.':'Select the cylinder to verify the label and tare the scale.';
 if(state.id===0&&run.step===1&&run.hoses.length===2)return 'Select the manifold to log both readings.';
 if(state.id===1&&run.step===1&&run.scans.length===3)return 'Select any site to review and compare the readings.';
 if(state.id===0&&run.step===1&&run.hoses.length)return 'Connect the '+(run.hoses[0]==='low'?'red hose to the high side.':'blue hose to the low side.');
 if(run.cycle===1&&run.step===4)return 'Resume recovery and verify a stable reading.';
 return m.steps[run.step][2]
}
function panel(){
 const n=run.step;
 $('#card').innerHTML='<div class="headrow"><button class="eyebrow" data-do="missions">'+icon('target')+' Mission '+pad(state.id+1)+icon('down')+'</button><span class="type">'+m.type+'</span></div><h1>'+m.name+'</h1><p>'+m.desc+'</p><div class="micro">Objectives <b>'+n+' / 5</b></div>'+track(n)+
 '<div class="steps">'+m.steps.map((s,i)=>i>n?'<div class="step upcoming" aria-disabled="true"><i></i>'+s[0]+'<span class="sr"> (upcoming)</span></div>':'<button class="step '+(i<n?'done':'current')+'" data-step="'+i+'" '+(i===n?'aria-current="step"':'')+' title="'+(i<n?'Review this objective':'Coaching for this objective')+'"><i>'+(i<n?icon('check'):'')+'</i>'+s[0]+'</button>').join('')+'</div>'+
 '<div id="flash" class="flash'+(flashText?' on':'')+'">'+(flashText?icon('check')+'<span>'+flashText+'</span>':'')+'</div>'+
 (n===5?'<button class="hint" data-do="results">'+icon('trophy')+'Results</button>':'<button class="hint" aria-label="Show hint" data-do="hint">'+icon('hint')+'Show hint<kbd>H</kbd></button>');
}
$('#belt').innerHTML=equipment.map((a,i)=>'<button class="tool" data-tool="'+i+'" title="'+a[2]+'" aria-keyshortcuts="'+(i+1)+'"><kbd aria-hidden="true">'+(i+1)+'</kbd>'+picture(i)+'<span>'+a[1]+'</span></button>').join('');
function choose(i,hear=true){
 tool=i;if(hear)tone();
 $$('.tool').forEach((b,j)=>{b.classList.toggle('active',j===i);b.setAttribute('aria-pressed',j===i)});
 world.classList.toggle('torch',i===0);
 if(i!==0)world.classList.remove('lit');
 let msg=needed()===i||i===-1?promptText():equipment[i][1]+' selected. '+equipment[i][2];
 if(i===-1&&run.step<5)msg='Drag the '+equipment[needed()][1]+' to a target, or click to equip.';
 if(state.independent&&run.step<5)msg=i===-1?'Select a tool for this objective.':equipment[i][1]+' equipped. Choose a target.';
 $('#cue').innerHTML='<div>'+icon('mouse')+'<span>'+msg.replace(/Inspection Light|Recovery Cylinder|Manifold Gauges|Digital Scale|Recovery Unit|Leak Detector/g,'<strong>$&</strong>')+'</span></div>';
 $('#feedback').textContent=msg;
 if(surveying()){
   $('#cue').innerHTML='<div id="signal"><span class="micro">Probe</span><span id="bars">'+('<i></i>'.repeat(12))+'</span><b id="level">00</b><span>Sweep to scan · Tap to log</span></div>';
   $('#feedback').textContent='Scan the three marked sites with the detector. Tap a site to record it.';
 }
}
const sceneMap={
 plate:['Data plate',68.2,33.5,14,-5],low:['Low side',74.6,68.6,7.3,6,'#5faaff'],high:['High side',77,67.3,6,-7,'#ff7671'],
 pad:['Staging pad',45,83,-8,-3],man:['Manifold',59,59,-9,-4],
 coil:['Coil',42,41,-7,-6],joint:['Copper joint',72.2,45.5,10,-4],valve:['Service valve',76,66,6,6],
 wplate:['Data plate',64.5,39,17,-6],tag:['Compressor',68.5,58,13,3],bench:['Bench',44,82,-7,-4],access:['Access fitting',77,61,5,-6],
 cplate:['Data plate',40.8,52,9,9],log:['Control panel',77.5,26,-9,-6],water:['Water circuit',34,29,8,-6],port:['Service fitting',71.8,62,9,7]
};
const sites=['coil','joint','valve'];
const signals=()=>[[12,91,24],[88,16,29],[15,22,94]][run.run%3];
const strongest=()=>sites[signals().indexOf(Math.max(...signals()))];
function targets(){
 let n=run.step;
 if(n===5)return [];
 if(state.id===0&&n===1&&run.hoses.length===2)return ['man'];
 if(state.id===0)return n<2?['plate','high','low'].filter(k=>!run.hoses.includes(k)):n===2?['pad','man']:['man','pad'];
 if(state.id===1)return n<3?sites:['valve'];
 if(state.id===2)return n<2?['wplate','tag']:n===2||n===4?['bench']:['access'];
 return n===0?['cplate','log','port']:n===2?['water']:n===3?['port']:['log'];
}
function correctTarget(k){
 if(run.step===5)return false;
 if(state.id===0&&run.step===1)return k==='man'||['low','high'].includes(k)&&!run.hoses.includes(k);
 if(state.id===1&&run.step===1)return run.scans.length===3||!run.scans.includes(k);
 if(state.id===1&&run.step===2)return sites.includes(k);
 return k===[['plate','','pad','man','man'],['joint','','','valve','valve'],['wplate','tag','bench','access','bench'],['cplate','log','water','port','log']][state.id][run.step];
}
function drawPoints(){
 const tiny=innerWidth<=600,w=world.offsetWidth,h=world.offsetHeight;
 pointBox.innerHTML=targets().map(k=>{
  let [name,x,y,dx,dy,c]=sceneMap[k];
  if(state.id===1&&run.step>=3&&k==='valve')name='Service bay';
  if(['pad','bench'].includes(k)&&run.pad)name=run.pad===1?'Scale':'Cylinder';
  if(k==='man'&&run.step===4)name='Manifold';
  if(state.id===1&&run.step<=2&&run.scans.includes(k))name+=' · '+signals()[sites.indexOf(k)];
  if(innerWidth<=1060&&dx>0&&x>60)dx=Math.min(dx,Math.max(3,86-x));
  if(tiny){
   dx=x>59? -9:8;
   dy=({plate:-9,high:-13,low:8,tag:8,wplate:-9,water:2,log:-7,cplate:5,coil:-8,joint:-5,valve:8,bench:-5,pad:-6,man:-8})[k]||-6
  }
  if(zoom&&dx>0&&x>65)dx=-8;
  if(w<1060&&k==='high'){x+=1.25;y-=2.4}
  if(w<1060&&k==='low'){x-=1.2;y+=2.2}
  if(k==='coil'&&(innerWidth<1200||zoom)){dx=6;dy=-8}
  if((k==='valve'||k==='joint')&&innerWidth<=1100){dx=-7;dy=k==='valve'?7:-5}
  if(!tiny&&k==='pad'&&innerWidth<=1100){dx=6;dy=-3}
  if(!tiny&&k==='bench'&&innerWidth<=1100){dx=6;dy=-3}
  if(tiny&&k==='cplate'){dx=7;dy=-9}
  if(tiny&&k==='port'){dx=-7;dy=10}
  if(tiny&&k==='log'){dy=-11}
  if(tiny&&k==='coil'){dx=6;dy=-19}
  if(tiny&&k==='man'){dx=6;dy=-11}
  if(tiny&&k==='joint'){dx=-7;dy=7}
  if(tiny&&k==='valve'){dx=-6;dy=12}
  if(k==='man'&&run.step===4&&innerWidth<740){dx=-6;dy=-9}
  if(!tiny&&k==='man'&&run.step===4&&innerWidth<=1100){dx=6;dy=-7}
  const d=Math.round(dx*w/100),v=Math.round(dy*h/100),dir=Math.sign(d);
  const poly=[11*dir+',0',Math.round(d*.4)+',0',Math.round(d*.75)+','+v,d+','+v].join(' ');
  return '<button data-site="'+k+'" aria-label="'+name+'" class="tag '+(correctTarget(k)&&!state.independent&&!(state.id===1&&run.step===2)?'ready ':'')+(d<0?'left':'')+'" style="left:'+x+'%;top:'+y+'%;--dx:'+d+'px;--dy:'+v+'px;'+(c?'--glow:'+c:'')+'"><svg aria-hidden="true" class="leader"><polyline points="'+poly+'"/></svg><span class="dot"></span><label>'+name+'</label></button>'
 }).join('');
}
function installed(){
 let a='';
 const item=(i,x,y,width)=>picture(i,'style="left:'+x+'%;top:'+y+'%;width:'+width+'%"');
 if(state.id===0&&run.hoses.length){
  const lines=run.hoses.map(k=>{
   const path=k==='low'?'M746 386 C775 502 566 515 572 363':'M770 379 C823 522 611 510 610 364';
   return ['#070c13','#111a25',k==='low'?'#2575ed':'#ea3733','#ffffff52'].map((color,i)=>'<path d="'+path+'" stroke-width="'+[8,7,6,1][i]+'" fill="none" stroke="'+color+'"/>').join('')
  }).join('');
  a='<svg viewBox="0 0 1000 563" preserveAspectRatio="none">'+lines+'</svg>'+item(1,59,59,13);
 }
 if(run.pad){
  a+=item(3,44,83,15);
  if(run.pad>1)a+=item(2,43.4,68.5,15);
 }
 if(run.step>=4&&state.id===0){
  const yellow='M590 358 Q626 493 522 472 M560 472 C588 530 411 514 442 389';
  a+='<svg viewBox="0 0 1000 563"><path d="'+yellow+'" stroke="#211709" stroke-width="8" fill="none"/><path d="'+yellow+'" stroke="#f2bc20" stroke-width="5.5" fill="none"/></svg>';
 }
 if(run.step>=4&&state.id!==1)a+=item(4,state.id===3?55:54,79,13);
 $('#installed').innerHTML=a
}
function render(retain=false){
 m=missions[state.id];run=getRun();
 $('#lab').style.setProperty('--scene','url("'+assets[m.scene]+'")');
 $('#bay').textContent='EPA 608  /  Bay '+pad(({garage:1,window:2,chiller:3})[m.scene]);
 hud();panel();installed();drawPoints();choose(needed()<0?-1:retain&&tool===needed()?tool:run.step===0&&!state.independent?0:-1,false);save()
}
function setZoom(on){
 zoom=on;world.style.setProperty('--origin',state.id===3&&run.step===2?'34%':state.id===1?'53%':'69%');world.classList.toggle('close',on);const b=$('[data-do=focus]');b.classList.toggle('on',on);b.innerHTML=icon(on?'out':'zoom');b.setAttribute('aria-label',b.title=on?'Zoom out':'Inspect closer');drawPoints()
}
window.addEventListener('resize',drawPoints);

// All dialogs are native, keyboard accessible and cancelable. Simulation stops on close.
const btn=(id,label,style='primary')=>'<button data-do="'+id+'" class="'+style+'">'+label+'</button>';
const action=(label,f)=>{continueFn=f;return btn('next',label+icon('arrow'))};
function show(label,title,html,wide=false,freeze=false){
 cancelAnimationFrame(raf);clearTimeout(noticeTimer);$('#notice').className='';mutedClock=freeze;
 if(!overlay.open)returnFocus=document.activeElement;
 overlay.className=wide?'wide':'';
 overlay.innerHTML='<div class="dialogTop"><div class="eyebrow">'+label+'</div><h2 id="dialog-title">'+title+'</h2><button data-do="close" aria-label="Close" class="square">'+icon('x')+'</button></div><div class="content">'+html+'</div>';
 if(!overlay.open)overlay.showModal();
 overlay.scrollTop=0;$('#dialog-title').tabIndex=-1;$('#dialog-title').focus({preventScroll:true});
}
function close(){
 cancelAnimationFrame(raf);mutedClock=false;overlay.close();
 if(returnFocus?.isConnected)returnFocus.focus({preventScroll:true});
 else if(tool>=0&&document.activeElement===document.body)$$('.tool')[tool].focus({preventScroll:true});
}
overlay.addEventListener('cancel',e=>{e.preventDefault();close()});
function start(){run.started=true;logOf('job-'+(state.id+1),m.name,5);save()}
/** One try in the student's record (record.js): the one that is open, or a new one. Begin it when the work opens, so the time counts. Nothing is written before the first answer. */
const begun={},logOf=(ref,title,of)=>window.Record&&(Record.open('sim',ref)||(begun[ref]?.data.open?begun[ref]:begun[ref]=Record.begin({kind:'sim',ref,title,of})));
/** Under finished work: that it is kept, and the way back to a teacher's list. */
const keptNote=ref=>window.Record?.after?.($('#overlay .content'),{kind:'sim',ref});
function advance(note=''){
 const k=run.step;if(typeof note!=='string')note='';
 if(k>=5)return;
 const gained=(run.earned||0)<=k,slips=run.errors-(run.was||0),log=logOf('job-'+(state.id+1),m.name,5);
 run.was=run.errors;log?.answer({id:'sim/job-'+(state.id+1)+'/'+(k+1),ok:!slips,tries:1+slips});
 run.step++;run.earned=Math.max(run.earned||0,run.step);log?.place({step:run.step,of:5});
 if(run.step===5){state.best[state.id]=Math.max(stars(),state.best[state.id]);log?.end({score:100*stars()/3})}
 close();setZoom(false);render(true);tone(run.step===5?'win':'success');
 if(run.step===5)results();else flash((note?note+' ':'')+'Objective '+(k+1)+' complete'+(gained?' · +50 XP':'')+'.')
}
function miss(){tone('bad');run.errors++;save()}
function shuffle(arr){
 const copy=arr.slice();
 for(let i=copy.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[copy[i],copy[j]]=[copy[j],copy[i]]}
 return copy;
}
function options(answers,fn){
 answerFn=fn;
 return '<div class="choices">'+shuffle(answers.map((a,i)=>[a,i])).map(([a,i],j)=>'<button class="choice" data-answer="'+i+'"><span>'+String.fromCharCode(65+j)+'</span>'+a+'</button>').join('')+'</div><div id="answers" aria-live="polite"></div>'
}
const banner=()=>m.type+' &nbsp;/&nbsp; Objective '+(run.step+1)+' of 5';
function ask(title,lead,answers,why,pass=advance,cta='Continue'){
 const content=options(answers,(i,b)=>{
  const good=i===0;
  b.disabled=true;b.classList.add(good?'good':'wrong');
  if(good){tone('success');$$('.choice').forEach(el=>el.disabled=true)}else miss();
  $('#answers').innerHTML='<div class="note '+(good?'good':'wrong')+'"><strong>'+(good?'Correct':'Try again')+'</strong>'+why+'</div>'+(good?action(cta,pass):'');
  $('#answers').scrollIntoView({block:'nearest'});
  if(good)$('#answers button').focus({preventScroll:true});
 });
 show(banner(),title,lead+content);
}
const plate=()=>'<div class="plate"><h3>'+m.model+' &nbsp; / &nbsp; '+m.unit.toUpperCase()+'</h3><div>REFRIGERANT <b>'+m.gas+'</b></div><div>FULL CHARGE <b>'+m.mass+'</b></div><div>BUILD <b>'+(state.id===2?'FACTORY SEALED':'STATIONARY')+'</b></div></div>';
const safety='<div class="small">Simulation only. Assume a qualified instructor has secured the rig and checked PPE, ventilation and equipment ratings. Field procedures are omitted.</div>';
function inspect(){
 if(state.id===0)ask('Which refrigerant is in this unit?',plate()+safety,['R-410A','R-22','R-123'],'The data plate lists R-410A. It’s a high-pressure refrigerant. Use the 8 lb full charge when looking up the recovery requirement.');
 if(state.id===2)ask('Which service category applies?',plate()+'<p>This unit was built, charged and hermetically sealed at the factory. It still contains the full charge.</p>'+safety,['Type I · Small appliance','Type II · Split system','Type III · Low pressure'],'The complete factory-built and sealed appliance holds 5 lb or less. It qualifies as a small appliance even though the refrigerant itself is high pressure.');
 if(state.id===3)ask('Which pressure class applies?',plate()+safety,['Low pressure','High pressure','Very high pressure'],'The refrigerant determines the pressure class. R-123 is a low-pressure example. The 640 lb charge does not make this a high-pressure system.');
}
function hose(k){
 // A hose may be connected in either order. Blue/red identify this simulated rig only.
 if(k!=='man')run.hoses.push(k);save();installed();drawPoints();tone('link');choose(1,false);
 if(run.hoses.length<2){flash((k==='low'?'Blue':'Red')+' hose connected.');return}
 show(banner(),'Manifold connected','<div class="grid"><div class="screen"><span class="micro" style="color:#76baff">Low side</span><div class="digits">201</div>psig</div><div class="screen"><span class="micro" style="color:#ff8987">High side</span><div class="digits" style="color:#ff8987">201</div>psig</div></div><p>Both readings match because this simulated system is off and has equalized. These are static readings. They do not establish how much refrigerant is present.</p>'+action('Log readings',advance));

}
function prep(){
 if(!run.pad){run.pad=1;render();tone('link');flash('Scale placed on the pad.');return}
 run.pad=2;render(true);
 ask('Choose the recovery cylinder','<div class="tutor">'+picture(2)+'<p>Check the label. This job has '+m.mass+' of R-410A. The instructor has verified the marked capacity of each refillable vessel.</p></div>',
 ['Refillable · R-410A · 12 lb available','Refillable · Contains R-22','Disposable supply cylinder'],
 'Use a compatible, properly rated refillable recovery cylinder with enough safe capacity. Mixing refrigerants contaminates the contents.',tare,'Check scale');
}
function tare(){
 // One dialog: the reading changes in place when the scale is zeroed.
 show(banner(),'Zero the scale','<div class="tutor">'+picture(3)+'<p id="tareNote" role="status">The empty cylinder weighs 16.0 lb. Tare it to measure the net weight of refrigerant added.</p></div><div class="screen center"><div class="micro" id="tareMode">Scale • gross</div><div class="digits" id="tareRead">16.0 lb</div></div><div id="answers">'+action('Tare scale',()=>{
  tone('link');$('#tareMode').textContent='Scale • net';$('#tareRead').textContent='0.0 lb';
  $('#tareNote').textContent='Scale zeroed. It now shows only the weight added. The lab monitors safe cylinder capacity separately.';
  $('#answers').innerHTML=action('Stage cylinder',advance);$('#answers button').focus({preventScroll:true})
 })+'</div>')
}
const working=()=>run.run%2===0;
const tenthsTarget=()=>working()?18:16;
function massSetup(){
 const ok=working();
 show(banner(),'Set minimum recovery mass','<p>The window unit contains <strong>2.0 lb</strong>. The compressor is <strong>'+(ok?'working':'inoperative')+'</strong>. Use the percentage option with a certified 2024 recovery unit.</p><div class="screen"><div class="micro">Minimum net mass</div><div class="digits" id="weight">1.0 lb</div><input aria-label="Target in tenths of a pound" type="range" id="mass" min="0" max="20" step="1" class="slider" value="10"><div class="headrow small"><span>0 lb</span><span>2.0 lb</span></div></div><div id="massHelp" role="status"></div>'+action('Check target',()=>{
  if(Number($('#mass').value)!==tenthsTarget()){
   miss();$('#massHelp').innerHTML='<div class="note wrong">'+(ok?'Working compressor → 90%.':'Failed compressor → 80%.')+' Multiply the starting weight by '+(ok?'0.90':'0.80')+'. Enter the minimum, even if more could be collected.</div>';
  }else machine('mass')
 }));
 $('#mass').oninput=e=>{$('#weight').textContent=(e.target.value/10).toFixed(1)+' lb';$('#massHelp').innerHTML=''}
}
function recovery(){
 if(state.id===2)return massSetup();
 const low=state.id===3;
 ask('Set the recovery endpoint',plate()+'<p>Major repair on a tight system. The lab uses a certified 2024 '+(low?'chiller recovery rig with a dedicated high-capacity vessel':'recovery unit')+'. Which standard endpoint applies?</p>',
 low?['25 mm Hg absolute','25 inches Hg vacuum','0 inches Hg vacuum']:['0 inches Hg vacuum','10 inches Hg vacuum','25 mm Hg absolute'],
 low?'The low-pressure row uses millimeters of mercury measured from absolute zero pressure. The equipment date does not change this row.':'For high-pressure systems under 200 lb, the table calls for 0 inches Hg vacuum. At standard atmosphere this corresponds to 0 psig. Dehydration before charging is a separate task.',
 ()=>machine(low?'chiller':'split'),'Open recovery controls')
}
// The split-system gauge is a compound gauge: 30 in Hg vacuum to 0, then 0 to 250 psig.
const COMPOUND_MAX=250;
function angle(mode,v){
 if(mode==='mass')return -110+220*v/2;
 if(mode==='split')return -88+198*Math.max(0,v)/COMPOUND_MAX;
 return -110+220*v/gauges[mode][0];
}
function dial(mode){
 const mass=mode==='mass',compound=mode==='split';
 const at=(a,r)=>[(130+r*Math.sin(a*Math.PI/180)).toFixed(1),(128-r*Math.cos(a*Math.PI/180)).toFixed(1)];
 const ticks=Array.from({length:41},(_,i)=>{
  const hit=mass?i>=32:compound?i===4:i<5,vac=compound&&i<4;
  return '<path d="M130 24v'+(i%5&&!(compound&&i===4)?5:11)+'" stroke="'+(hit?'#67edbe':vac?'#5faaff':'#7091a5')+'" stroke-width="2" transform="rotate('+(-110+i*5.5)+' 130 128)"/>'
 }).join('');
 const text=(a,r,t,extra='')=>{const [x,y]=at(a,r);return '<text x="'+x+'" y="'+y+'" '+extra+'>'+t+'</text>'};
 const scale=compound?'<path stroke="#5faaff" fill="none" stroke-width="11" d="M24.75 166.3A112 112 0 0 1 18.07 124.1"/><g class="gaugeText">'+text(-110,78,'30')+text(-88,78,'0')+[100,200].map(v=>text(angle(mode,v),78,v)).join('')+text(110,78,'250')+'<text x="76" y="141" class="vac">in Hg</text><text x="130" y="88">psig</text></g>':'';
 return '<svg class="gauge" viewBox="0 0 260 170"><path stroke="#182b3d" fill="none" stroke-width="11" d="M24.75 166.3A112 112 0 1 1 235.25 166.3"/>'+scale+ticks+'<path id="needle" d="M130 28 125 128h10Z" fill="#ff9258"/><circle cx="130" cy="128" r="9" fill="#bbdaea" stroke="#141e26" stroke-width="4"/></svg>'
}
const gauges={
 split:[201,0,'psig','System pressure'],chiller:[555,25,'mm Hg abs','Absolute pressure'],mass:[0,0,'lb','Net recovered mass']
};
function machine(mode,verify=false){
 const mass=mode==='mass',low=mode==='chiller';
 const [base,end,unit,kind]=gauges[mode],goal=mass?tenthsTarget()/10:end;
 const from=verify?goal:run.cycle?goal+(low?12:6):base;
 const rebound=verify&&run.cycle===0;
 const to=rebound?goal+(low?12:6):goal;
 const label=num=>num.toFixed(mass?1:0)+' '+unit;
 show(banner(),verify?'Isolation check':'Recovery controls','<div class="screen center"><div class="micro">'+kind+'</div>'+dial(mode)+'<div class="digits" id="reading">'+label(from)+'</div><div class="meter"><div id="flow"></div></div><div class="headrow small"><span id="phase">Ready</span><span>Target '+label(goal)+(mode==='split'?' (0 in Hg vacuum)':'')+'</span></div></div><p id="advice">'+(verify?'The rig is isolated. Watch what happens over several simulated minutes.':'The instructor has verified the closed recovery path and all equipment limits. Start the accelerated simulation. Pause to inspect a reading.')+'</p>'+btn('operate',verify?'Watch pressure':'Start recovery')+'<div id="answers"></div>');
 let elapsed=0,then=0,running=false;
 const duration=state.still?600:verify?2800:4200;
 const control=$('[data-do=operate]');
 const paint=(v,p)=>{
  $('#reading').textContent=label(v);$('#flow').style.width=p*100+'%';
  $('#needle').style.transform='rotate('+angle(mode,v)+'deg)';
 };
 paint(from,0);
 function tick(t){
  elapsed+=Math.max(0,t-then);then=t;
  const p=Math.min(1,elapsed/duration);
  const f=verify?Math.max(0,p-.26)/.74:mass?p:1-(1-p)**1.7;
  paint(from+(to-from)*f,p);
  if(p<1){raf=requestAnimationFrame(tick);return}
  tone('link');control.remove();$('#phase').textContent=verify?'Hold complete':'Target reached';
  $('#advice').textContent=verify?(rebound?'Pressure has risen above the target.':'The reading held steady throughout the simulated wait.'):(mass?'Minimum recovered mass reached. Check the net weight.':'The machine stopped at the selected target. Check the isolated reading next.');
  if(!verify)$('#answers').innerHTML=action(run.cycle?'Recheck pressure':'Record reading',run.cycle?()=>machine(mode,true):advance);
  else{
   $('#answers').innerHTML='<div class="row">'+btn('resumeCycle','Resume recovery','outline')+btn('finishCycle','Accept reading','outline')+'</div><div id="reason" role="status"></div>';
   $('[data-do=resumeCycle]').onclick=()=>{if(!rebound){$('#reason').textContent='The pressure is stable at the target. Accept the reading.';return}run.cycle=1;save();machine(mode)};
   $('[data-do=finishCycle]').onclick=()=>{if(rebound){miss();$('#reason').innerHTML='<div class="note wrong">The reading exceeds the target. Refrigerant can remain in oil or liquid pockets. Resume recovery and retest.</div>'}else advance()}
  }
  $('#answers').scrollIntoView({block:'nearest'})
 }
 control.onclick=()=>{
  running=!running;tone();control.textContent=running?'Pause':'Resume';$('#phase').textContent=running?verify?'Isolated':'Recovering':'Paused';
  if(running){then=performance.now();raf=requestAnimationFrame(tick)}else cancelAnimationFrame(raf)
 }
}
function surveying(){return tool===5&&state.id===1&&(run.step===1||run.step===2)}
let lastBeep=0;
function sense(x,y){
 if(!surveying()||overlay.open||!$('#level'))return;
 const r=world.getBoundingClientRect(),label=document.elementFromPoint(x,y)?.closest('.tag')?.dataset.site;
 const level=Math.round(Math.max(...sites.map((k,i)=>{
  const [,px,py]=sceneMap[k];
  const dx=(x-r.x)/r.width-px/100,dy=(y-r.y)/r.width-py/100;
  return signals()[i]*(label===k?1:Math.exp(-400*(dx*dx+dy*dy*.48)))
 })));
 $('#level').textContent=pad(level);
 $$('#bars i').forEach((b,j)=>b.classList.toggle('on',j<level*.12));
 if(level>7&&performance.now()-lastBeep>460-level*4){
  tone(level>65?'hit':'pick');lastBeep=performance.now();
 }
}
function scan(k){
 const score=signals()[sites.indexOf(k)],last=run.step===2,name=sceneMap[k][0];
 if(!last&&!run.scans.includes(k))run.scans.push(k);
 drawPoints();save();tone(score>70?'scan':'pick');
 if(last){
  if(k===strongest())return advance('Repeat signal confirmed at the '+name.toLowerCase()+' ('+score+' / 100). Flag it for a qualified technician to verify.');
  miss();return notify('The '+name.toLowerCase()+' reads '+score+'. Another site gave a stronger signal. Compare the readings on the labels.',true);
 }
 if(run.scans.length<3)return flash(name+' reads '+score+' / 100. '+(3-run.scans.length)+' site'+(run.scans.length===2?'':'s')+' left to scan.');
 show(banner(),'Compare the readings','<div class="tutor">'+picture(5)+'<p>All three sites are logged. Compare relative signal strength. These are simulated detector units, not a leak rate.</p></div><div class="screen list">'+sites.map((s,i)=>'<div class="headrow">'+sceneMap[s][0]+'<b>'+signals()[i]+' / 100</b></div>').join('')+'</div>'+safety+action('Compare readings',advance));
}
function use(k){
 if(run.step>=5)return results();
 start();
 if(tool===-1){notify(state.independent?'Choose a tool first.':('Drag the '+equipment[needed()][1]+' here or select it first.'),true);return}
 if(!correctTarget(k)||tool!==needed()){
  tone('bad');if(state.independent){notify('Recheck the tool and the component. Use Show hint for coaching.',true);return}notify((tool!==needed()?equipment[tool][1]+' won’t do this job. ':'Check the target. ')+promptText(),true);return
 }
 const step=run.step;
 if(step===0&&state.id!==1)return inspect();
 if(state.id===1){
  if(step===0)return advance('Oil film on the copper joint. It is a clue, not proof: the leak may be elsewhere.');
  if(step<=2)return scan(k);
  if(step===3)return ask('Select a compatible vessel','<p>Service records confirm R-410A. Which vessel can receive the charge?</p>',['Rated R-410A recovery cylinder with verified capacity','A cylinder holding R-22','An empty disposable supply tank'],'Keep the refrigerant stream separate and use a compatible refillable recovery vessel with sufficient remaining capacity.');
  return ask('What happens before major repair?','<p>The instructor confirmed the leak. The entire charge can be recovered to the required endpoint.</p>',['Recover and contain the refrigerant.','Vent the rest to save time.','Add more refrigerant and open the circuit.'],'R-410A is covered by the venting prohibition. The technician must recover the refrigerant before this repair. Collection alone is recovery, not reclamation.');
 }
 if(step===1&&state.id===0)return hose(k);
 if(step===1&&state.id===2)return show(banner(),'Compressor service record','<div class="plate"><h3>FL–W12 / BENCH TEST</h3><div>COMPRESSOR <b>'+(working()?'FUNCTIONAL':'INOPERATIVE')+'</b></div><div>RECOVERY UNIT <b>2024</b></div></div><p>The mass requirement depends on both the compressor and the recovery equipment. We’ll use these facts at the next station.</p>'+action('Record status',advance));
 if(step===1&&state.id===3)return ask('Why is the purge running more often?','<div class="screen"><span class="micro">Purge log · recent trend</span><div class="digits">2 → 12</div>cycles per day</div><p>The unit operates below atmospheric pressure. The instructor has already corrected the leak for this simulation.</p>',['Air may have entered through a leak.','The system is certainly empty.','The water pump has a short circuit.'],'Low internal pressure can draw air inward. The purge removes noncondensables, so higher activity is a clue to investigate.');
 if(step===2&&state.id===3)return ask('Why verify water circulation?','<p>The chiller’s service record confirms water flow through the tubes during recovery.</p>',['To reduce the risk of freezing','To increase refrigerant charge','To reset the purge counter'],'Heat removal during recovery can freeze stagnant water and damage tubes. This rig uses verified circulation for protection.');
 if(step===2)return prep();
 if(step===3)return recovery();
 if(state.id===2)return ask('How much was recovered?','<div class="screen"><span class="micro">Net recovered / starting mass</span><div class="digits">'+(tenthsTarget()/10).toFixed(1)+' / 2.0 lb</div></div>',working()?['90%','80%','100%']:['80%','90%','75%'],'Divide the measured net weight by the starting amount. With a '+(working()?'working compressor the result is 90%.':'failed compressor the result is 80%.')+' The lab used the mass option.');
 return machine(state.id===3?'chiller':'split',!run.cycle)
}

function stars(){return run.errors===0?3:run.errors<=2?2:1}
const showStars=n=>'<span class="stars" aria-label="'+n+' out of 3 stars"><span class="gold">'+'★'.repeat(n)+'</span>'+'★'.repeat(3-n)+'</span>';
const recaps=[
 'You identified a high-pressure appliance under 200 lb, staged a compatible recovery cylinder and verified the reading after a rebound. The recovery target is separate from dehydration for charging.',
 'You traced the strongest detector signal and chose to contain the refrigerant before opening the circuit. A detector signal guides further verification.',
 '',
 'You interpreted purge activity, checked water circulation and verified 25 mm Hg absolute after a simulated hold.'
];
function results(){
 const last=state.best.every(Boolean);
 const nextJob=state.best.findIndex((v,i)=>!v&&i>state.id);
 show('Mission '+pad(state.id+1)+' complete',m.name,'<div class="center">'+showStars(stars())+'<h3>'+(last?'All four missions cleared':'Service log complete')+'</h3></div><div class="row"><div class="stat"><b>'+clock(run.seconds)+'</b>Lab time</div><div class="stat"><b>'+run.errors+'</b>Corrections</div></div><p>'+(state.id===2?'You recovered '+(tenthsTarget()/10).toFixed(1)+' lb from 2.0 lb with a '+(working()?'working':'failed')+' compressor. The alternate small-appliance standard is 4 inches Hg vacuum.':recaps[state.id])+'</p><small>Each new objective earns 50 XP. Three stars for a clean run, two for one or two corrections, one for finishing. Hints are free.</small>'+
 action(last?'Practice exam questions':'Next mission',last?exam:()=>loadJob(nextJob<0?state.best.findIndex(v=>!v):nextJob))+
 '<div class="row">'+btn('restart',icon('reset')+'Replay','outline')+btn('progress','Progress','outline')+'</div>',false,true);keptNote('job-'+(state.id+1))
}
function loadJob(id){
 document.body.classList.remove("atHome");
 if(state.fieldActive)actions.lab();
 close();state.id=id;run=getRun();m=missions[id];flashText='';setZoom(false);render();tone('pick');if(run.step===5)results()
}
function restart(){
 const reset=()=>{
  window.Record?.open('sim','job-'+(state.id+1))?.end({left:true});
  const nr=fresh(run.run+1);nr.earned=run.earned||0;state.progress[state.id]=nr;loadJob(state.id);
 };
 if(run.step===5||(!run.started&&!run.step))reset();
 else show('Reset this run','Restart '+m.name+'?','<p>The timer, objectives and corrections for this run will reset. Your best stars and XP stay on this device.</p>'+action('Restart mission',reset)+btn('close','Cancel','outline'),false,true)
}
function listJobs(){
 show('Training lab','Choose a mission','<div class="cards">'+missions.map((a,i)=>{
  const current=state.progress[i];return '<button class="job" data-job="'+i+'"><span class="job-art"><img alt="" src="'+assets[a.scene]+'">'+(i===1?picture(5):'')+'</span><div><div class="headrow"><span>'+pad(i+1)+' / '+a.type+'</span><span class="gold">'+'★'.repeat(state.best[i])+'</span></div><strong>'+a.name+'</strong><small>'+a.unit+'</small><small>'+(current?.step===5?'Complete · View results':current?.started?'Resume · '+current.step+'/5':'Start mission')+' →</small></div></button>'
 }).join('')+'</div><small>Switch bays anytime. Progress stays on this device when browser storage is available. Replay the window unit to change compressor status.</small>'+btn('progress','View progress','outline'),true,true)
}
// A question can count toward lifetime XP while still being due for review.
function topicRecord(t){
 const ids=bank.map((q,i)=>q[0]===t?i:-1).filter(i=>i>=0);
 const missed=ids.filter(i=>state.missed.includes(i));
 const clear=ids.filter(i=>state.mastered.includes(i)&&!missed.includes(i));
 return {name:topics[t],clear:clear.length,missed:missed.length,total:ids.length}
}
function studyPlan(){
 const records=topics.map((_,i)=>topicRecord(i));
 const best=records.slice().sort((a,b)=>b.missed-a.missed||a.clear-b.clear)[0];
 const recommendation=state.missed.length?'Revisit '+best.name+' first. Explain each missed answer in your own words, then retry it.':state.attempts===0?'Start with eight mixed questions to sample all four sections.':best.clear<best.total?'Practice '+best.name+' next to cover more of the question bank.':'Replay a lab in independent practice. Explain each decision without the coach.';
 const lines=['FROSTLINE 608   /   INDIVIDUAL STUDY RECORD',new Date().toLocaleDateString(),'',
 'Lab missions',...missions.map((job,i)=>job.name+'  |  '+(state.progress[i]?.step||0)+'/5 objectives this run  |  Best '+state.best[i]+'/3 stars'),'',
 'Practice questions',...records.map(r=>r.name+'  |  '+r.clear+'/'+r.total+' currently correct  |  '+r.missed+' to review'),
 'Total correct attempts  '+state.hits+' / '+state.attempts,'',recommendation,''];
 state.missed.forEach((id,i)=>{const q=bank[id];lines.push((i+1)+'. '+q[1],q[2],q[5],sourceText(id),'')});
 lines.push('Self-study record only. This game cannot verify competence or issue an EPA credential.');
 if(state.career?.concepts){
  lines.push('','TECHNICAL LAB  /  Latest checks');
  for(const [id,label] of Object.entries(checkLabels)){
   const a=state.career.concepts[id];
   lines.push(label+'  |  '+(a==null?'Not attempted':a?'Correct':'Review'));
  }
 }
 if(state.career?.history.length){
  lines.push('', 'SERVICE CALLS  /  Recent work orders');
  for(const item of state.career.history)lines.push('#'+item.id+' '+item.name+'  |  '+item.gas+'  |  '+item.outcome+'  |  '+item.score+'/100  |  '+item.points+' XP',...item.events.map(event=>'  '+event));
 }
 const url=URL.createObjectURL(new Blob([lines.join('\\r\\n')],{type:'text/plain;charset=utf-8'}));
 const link=document.createElement('a');link.download='Frostline608-Study-Record.txt';link.href=url;link.click();setTimeout(()=>URL.revokeObjectURL(url),5000);
}
function progress(){
 show('Training record','Your progress','<div class="row"><div class="stat"><b>'+xp()+'</b>Total XP</div><div class="stat"><b>'+state.best.filter(Boolean).length+'/4</b>Missions</div></div><div class="list">'+missions.map((a,i)=>'<button class="headrow outline" data-job="'+i+'">'+a.name+'<span class="gold">'+(state.best[i]?'★'.repeat(state.best[i]):(state.progress[i]?.step||0)+'/5')+'</span></button>').join('')+'</div><p><strong>Exam prep</strong> · '+state.hits+' correct in '+state.attempts+' attempts. '+state.missed.length+' queued for review.</p><div class="list">'+topics.map((_,i)=>{const r=topicRecord(i);return '<div class="headrow"><strong>'+r.name+'</strong><small>'+r.clear+'/'+r.total+' correct · '+r.missed+' to review</small></div>'+track(r.clear,r.total)}).join('')+'</div>'+btn('study','Download study record','outline')+'<small>Earn 50 XP the first time you clear each objective and 10 XP for each question you answer correctly for the first time. Replays can improve star ratings. '+(canSave?'This record is stored only in this browser.':'Storage unavailable. Progress will last for this session.')+'</small>'+btn('exam','Practice questions'),false,true)
}
function hint(i=run.step){
 if(i>=5)return results();
 const step=m.steps[i],t=i===run.step?needed():step[1];
 show('Field coach · '+(i+1)+' of 5',step[0],'<div class="tutor">'+picture(t)+'<div><h3>'+equipment[t][1]+'</h3>'+equipment[t][2]+'</div></div><div class="note">'+step[3]+'</div>'+(i===run.step?'<strong>'+promptText()+'</strong>'+action('Equip tool',()=>{choose(t);close()}):btn('close','Back to lab'))+btn('guide','Open field guide','outline'),false,true)
}
const src=i=>'<a href="'+sources[i][1]+'" target="_blank" rel="noreferrer">'+sources[i][0]+' ↗</a>';
function guide(){
 show('EPA Section 608','Field guide','<p>Quick references for the four missions. Check the source for exceptions and current requirements.</p>'+
 '<details open><summary>Recovery endpoints for major repairs</summary><p>Assume a tight stationary system and certified equipment made and imported in 2024. These are the standard table values. Vacuum readings are relative to 29.9 inches Hg unless marked absolute.</p><div class="screen list">'+[['Very high pressure','0 in Hg'],['High · under 200 lb','0 in Hg'],['High · 200 lb or more','10 in Hg'],['Medium · under 200 lb','10 in Hg'],['Medium · 200 lb or more','15 in Hg'],['Low pressure','25 mm Hg absolute']].map(row=>'<div class="headrow">'+row[0]+'<strong>'+row[1]+'</strong></div>').join('')+'</div><p>Use the full charge to select a row. An isolation check can reveal a rebound from residual refrigerant. Dehydration before charging has a different purpose.</p>'+src(6)+'</details>'+
 '<details><summary>Type I · Small appliances</summary><p>Factory manufactured, charged and hermetically sealed with at most 5 lb. Under the mass option with modern equipment, recover at least 90% when the compressor works or 80% if it has failed. Older recovery equipment made before November 15, 1993 uses 80%. The alternative is 4 inches Hg vacuum.</p><p>Example: 2 lb × 0.90 = 1.8 lb. This percentage concerns refrigerant recovered, not cylinder fill.</p>'+src(4)+'</details>'+
 '<details><summary>Core · Recovery, recycling and reclamation</summary><p><strong>Recover</strong> means collect in a separate container. <strong>Recycle</strong> means clean for reuse by the same owner. <strong>Reclaim</strong> means reprocess to the required specifications and verify purity. Used refrigerant transferred to another owner generally requires reclamation by an EPA-certified reclaimer.</p><p>Intentional venting of R-410A during service is prohibited. Small incidental releases during good-faith recovery are a limited exception.</p>'+src(2)+'</details>'+
 '<details><summary>Types II and III · Pressure and leak clues</summary><p>Type II covers medium, high and very high pressure appliances except small appliances and motor vehicle A/C. R-410A is a high-pressure example. Check oil traces with appropriate leak testing. Cap colors are cues on this rig only.</p><p>Type III covers low-pressure appliances such as an R-123 chiller. Air can enter a leaking system below atmospheric pressure. Increased purge cycles deserve investigation. Water circulation or removal protects tubes from freezing during evacuation.</p>'+src(1)+'</details>'+
 '<details><summary>Tools and controls</summary>'+equipment.map((a,i)=>'<p><strong>'+(i+1)+' · '+a[1]+'</strong><br>'+a[2]+'</p>').join('')+btn('controls','All controls','outline')+'</details>'+
 '<details><summary>Sources and training limits</summary><div class="list" style="margin:12px 0">'+sources.map((a,i)=>src(i)).join('')+'</div><p>These are original practice questions. A certified technician must follow applicable rules and manufacturer instructions. This simulation omits field procedures, hazard assessments, actual setup and many exceptions. It cannot issue a credential.</p></details>'+btn('sources','Study sources and question references','outline')+btn('close','Return to lab'),true,true)
}
function exam(){
 if(!quiz)halfway();
 show('Section 608 · Exam prep','Choose a practice set','<p>Get feedback after every answer. Missed questions stay in your review queue until you get them right.</p>'+
 (state.career?.mistakes?.some(x=>x>0)?btn('adaptive','Coach · Practice weak areas','outline'):'')+
 (quiz?btn('continueQuiz','Resume practice · '+Math.min(quiz.at+1,quiz.ids.length)+' / '+quiz.ids.length):'')+
 '<button class="tile" data-quiz="mixed">Mixed practice <small>8 questions · 2 per section</small></button><div class="grid">'+topics.map((name,t)=>'<button class="tile" data-quiz="'+t+'">'+name+'<small>'+['Fundamentals','Small appliances','High pressure','Low pressure'][t]+' · 8</small></button>').join('')+'</div>'+
 (state.missed.length?'<button class="outline" data-quiz="missed">Review missed questions ('+state.missed.length+')</button>':'')+
 '<small>32 original questions. Starting a new set replaces the current set. Your recorded answers count toward progress. This is independent practice, separate from an approved exam.</small>'+btn('sources','Study sources','outline'),false,true)
}
function startQuiz(kind){
 const group=t=>shuffle(bank.map((q,i)=>q[0]===t?i:-1).filter(i=>i>=0));
 const ids=kind==='missed'?shuffle(state.missed):kind==='mixed'?shuffle(topics.flatMap((_,t)=>group(t).slice(0,2))):group(Number(kind));
 quiz={ids,at:0,right:0,wrong:[],choice:null,log:window.Record?.begin({kind:'sim',ref:'questions',title:'Exam prep: '+(topics[kind]||(kind==='missed'?'missed questions':'mixed')),of:ids.length})};question()
}
/** A set they left halfway goes on where it stopped. The record has the questions in their order, and every answer. */
function halfway(){
 const log=window.Record?.open('sim','questions'),d=log?.data,ids=String(d?.place?.set||'').split('.').filter(Boolean).map(Number),got=new Map((d?.items||[]).map(i=>[Number(i.id.slice(6)),i.ok])),at=ids.findIndex(i=>!got.has(i));
 if(at>0&&ids.every(i=>bank[i])&&new Set(ids).size===ids.length)quiz={ids,at,right:ids.filter(i=>got.get(i)).length,wrong:ids.filter(i=>got.get(i)===false),choice:null,log}
}
// Option 0 is correct. The third distractor sits after the source index; see training.js.
const choicesOf=q=>[q[2],q[3],q[4],q[7]];
function question(){
 const {ids,at}=quiz;
 if(at>=ids.length){
  let end=quiz;quiz=null;end.log?.end();tone('win');
  show('Practice complete',end.right+' of '+ids.length+' correct','<div class="stat"><b>'+Math.round(100*end.right/ids.length)+'%</b>Practice accuracy</div>'+(end.wrong.length?'<h3>Review these questions</h3><div class="list">'+end.wrong.map(i=>'<div class="note"><strong>'+bank[i][1]+'</strong>'+bank[i][2]+'</div>').join('')+'</div><button data-quiz="missed" class="primary">Practice missed questions</button>':'<p>All correct on this set. Try another section or apply it in the lab.</p>')+btn('exam','More practice','outline')+btn('close','Back to lab','outline'),false,true);keptNote('questions');
  return
 }
 const id=ids[at],q=bank[id];
 function respond(i){
  const good=i===0;
  if(quiz.choice===null){
   quiz.choice=i;state.attempts++;
   quiz.log?.answer({id:'sim/q-'+id,ok:good,pick:i}).place({step:at+1,of:ids.length,set:ids.join('.')});
   if(good){quiz.right++;state.hits++;if(!state.mastered.includes(id))state.mastered.push(id);state.missed=state.missed.filter(k=>k!==id)}
   else{quiz.wrong.push(id);if(!state.missed.includes(id))state.missed.push(id)}
   save();hud();tone(good?'success':'bad')
  }
  $$('.choice').forEach(el=>{el.disabled=true;const v=Number(el.dataset.answer);if(v===0)el.classList.add('good');else if(v===i)el.classList.add('wrong')});
  const why=good?'':'<p class="why">Why not “'+choicesOf(q)[i]+'”? '+q[8][i-1]+'</p>';
  $('#answers').innerHTML='<div class="note '+(good?'good':'wrong')+'"><strong>'+(good?'Correct':'Review · '+q[2])+'</strong>'+why+q[5]+'</div>'+sourceNotes(id)+action(at===ids.length-1?'See results':'Next question',()=>{quiz.at++;quiz.choice=null;question()});
  $('#answers button').focus({preventScroll:true});$('#answers').scrollIntoView({block:'nearest'})
 }
 show('Exam prep / '+topics[q[0]]+' / '+(at+1)+' of '+ids.length,q[1],track(at,ids.length)+options(choicesOf(q),respond),false,true);
 if(quiz.choice!==null)respond(quiz.choice)
}
function controls(){
 show('Training lab','How to play','<p>The highlighted tool is equipped. Drag any tool to a glowing marker or its label. You can also select a tool and then click or tap a target.</p><div class="list">'+[['1–6','Equip a tool'],['H','Get a hint'],['Z','Zoom the equipment'],['P','Pause the lab'],['Esc','Close a panel'],['Tab / Enter','Select and use controls']].map(([a,b])=>'<div class="headrow"><kbd>'+a+'</kbd>'+b+'</div>').join('')+'</div><p>Click the current objective, or one you have finished, for coaching. Later objectives unlock as you reach them. Each new objective earns 50 XP. Wrong answers affect stars, and there’s no time limit. Hints and trying tools are free.</p>'+btn('close','Back to lab'),false,true)
}
function about(){
 show('About the project','Frostline 608','<div class="tutor"><img src="assets/mark.svg" alt=""><div><h3>HVAC training lab</h3>A portfolio project by Jarret A. Orcutt</div></div><p>Practice reading a data plate, choosing the right tools and explaining recovery decisions. Service Calls pairs equipment controls with evidence-based decisions. Guided Lab includes four walkthroughs. The offline coach uses programmed feedback based on your errors.</p><p>Independent study aid. No EPA affiliation, approval or certification. Original questions and simulated equipment. Follow qualified supervision and manufacturer procedures for field work.</p>'+btn('guide','Sources and field guide','outline')+btn('close','Back to lab'),false,true)
}
function prefs(){
 const sw=(id,label,v)=>'<button data-do="'+id+'" class="switch" aria-pressed="'+v+'">'+label+'</button>';
 show('Frostline 608','Settings',sw('independent','Independent practice',state.independent)+'<small>In Guided Lab, hide the suggested tool and target. Hints stay available.</small>'+sw('audio','Sound effects',state.sound)+sw('still','Reduce motion and shorten cycles',state.still)+btn('controls','Controls','outline')+btn('about','About the lab','outline')+btn('restart','Restart this mission','outline')+btn('clear','Erase local progress','outline')+'<small>'+(canSave?'Progress stays in this browser on this device.':'Progress will last for this session only.')+'</small>',false,true)
}
function pause(){
 show('Lab paused',m.name,'<div class="row"><div class="stat"><b>'+clock(run.seconds)+'</b>Lab time</div><div class="stat"><b>'+run.step+'/5</b>Objectives</div></div><p>'+promptText()+'</p>'+btn('close',icon('play')+'Resume lab')+'<div class="row">'+btn('restart','Restart mission','outline')+btn('missions','Missions','outline')+'</div>',false,true)
}

function setSound(){state.sound=!state.sound;if(window.FrostSound)FrostSound.setMuted(!state.sound);save();hud();tone('link')}
addEventListener('load',()=>{if(window.FrostSound&&!state.sound&&!FrostSound.muted)FrostSound.setMuted(true)});   // a simulator muted earlier keeps the site's clicks quiet too
const actions={
 close,lab:()=>{close();if(run.step<5)choose(state.independent?-1:needed());else results()},
 study:studyPlan,pause,guide,controls,exam,continueQuiz:question,progress,prefs,about,restart,results,missions:listJobs,hint:()=>hint(),
 independent:()=>{state.independent=!state.independent;render();prefs()},audio:()=>{setSound();prefs()},still:()=>{state.still=!state.still;save();hud();prefs()},
 clear:()=>show('Settings','Erase progress on this device?','<p>This clears all saved missions, XP and practice history for this game in this browser.</p>'+action('Erase progress',()=>{state=initial();quiz=null;loadJob(0)})+btn('prefs','Keep progress','outline'),false,true),
 next:()=>continueFn(),sound:setSound,focus:()=>setZoom(!zoom),
 full:async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{notify('Full screen is unavailable in this view. Try the standalone file in a browser.',true)}}
};
document.addEventListener('click',e=>{
 const b=e.target.closest('button');
 if(!b||b.disabled)return;
 const d=b.dataset;
 if(d.do){actions[d.do]?.();return}
 if(d.answer!==undefined)return answerFn(Number(d.answer),b);
 if(d.tool!==undefined){if(!ignoreClick||e.detail===0)choose(Number(d.tool));return}
 if(d.step!==undefined)return hint(Number(d.step));
 if(d.job!==undefined)return loadJob(Number(d.job));
 if(d.quiz!==undefined)return startQuiz(d.quiz);
 if(d.site)return use(d.site)
});
document.addEventListener('keydown',e=>{
 if(document.body.classList.contains("atHome")||state.fieldActive||e.repeat||e.ctrlKey||e.altKey||e.metaKey||overlay.open)return;
 const key=e.key.toLowerCase();
 if(/^[1-6]$/.test(key))choose(Number(key)-1);
 if(key==='h')hint();
 if(key==='z')setZoom(!zoom);
 if(key==='p')pause();
 if(key==='escape'){if(zoom)setZoom(false);choose(-1,false)}
});
function near(x,y){
 const el=document.elementFromPoint(x,y)?.closest('.tag');if(el)return el;
 let hit=null,best=55;
 $$('.tag').forEach(b=>{
  const r=b.getBoundingClientRect(),dist=Math.hypot(r.left+r.width/2-x,r.top+r.height/2-y);
  if(dist<best){best=dist;hit=b}
 });return hit
}
$('#belt').addEventListener('pointerdown',e=>{
 const b=e.target.closest('.tool');if(!b||!e.isPrimary||e.button!==0)return;
 ignoreClick=false;drag={x:e.clientX,y:e.clientY,tool:Number(b.dataset.tool),pointer:e.pointerId,el:b};b.setPointerCapture(e.pointerId);
});
document.addEventListener('pointermove',e=>{
 if(document.body.classList.contains("atHome")||state.fieldActive)return;
 if(surveying())sense(e.clientX,e.clientY);
 if(!drag){
  if(tool===0&&e.pointerType!=='touch'&&world.contains(e.target)&&!overlay.open){
   const r=world.getBoundingClientRect();world.style.setProperty('--x',(e.clientX-r.left)/r.width*100+'%');world.style.setProperty('--y',(e.clientY-r.top)/r.height*100+'%');world.classList.add('lit')
  }else world.classList.remove('lit');return
 }
 if(e.pointerId!==drag.pointer)return;
 if(!drag.active&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>6){
  drag.active=true;choose(drag.tool);document.body.classList.add('dragging');
  document.body.insertAdjacentHTML('beforeend',picture(tool,'id="ghost"'));
 }
 if(drag.active){
  const x=e.clientX,y=e.clientY,g=$('#ghost'),hit=near(x,y);g.style.left=x+'px';g.style.top=y+'px';
  $$('.tag').forEach(b=>b.classList.toggle('over',b===hit))
 }
});
function endDrag(e,cancel=false){
 if(!drag||drag.pointer!==e.pointerId)return;
 const was=drag.active;drag=null;
 if(was){
  ignoreClick=true;setTimeout(()=>ignoreClick=false,300);
  $('#ghost')?.remove();document.body.classList.remove('dragging');$$('.tag.over').forEach(b=>b.classList.remove('over'));
  const target=near(e.clientX,e.clientY);
  if(!cancel&&target)use(target.dataset.site);
  else if(!cancel)notify('Drop onto a glowing point or its label.',true);
 }
}
document.addEventListener('pointerup',e=>endDrag(e));
document.addEventListener('pointercancel',e=>endDrag(e,true));
document.addEventListener('visibilitychange',()=>{if(document.hidden){save();if(!document.body.classList.contains("atHome")&&!state.fieldActive&&run.started&&run.step<5&&!overlay.open)pause()}});
render();
