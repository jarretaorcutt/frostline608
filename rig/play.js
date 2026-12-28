/* The rig, part 9: the step player. The machine is the lesson. You answer by doing something to it, it plays out, and the view swivels to the next question.

   Rig.lesson({
     slug:'cycle', title:'...', look:'studio',
     reads:{watts:['Blower power',(c,n)=>n.fanW,0,'watts','']},   readings of this lesson: name, a key of the live readings or a function, digits, unit, side. They come before the shared ones of the same name (READ below). A reading may be words, or a number with its unit, "29.5 in. Hg vacuum". side: low, high, or a function that gives low, high, good, warn or bad, which colors the edge
     build(c){ c.sys=Rig.Gear.split(); c.rig.add(c.sys.group); c.sys.attach(c.rig) },
     stops:[{
       title:'Find the pump',                          short heading
       say:'<p>...</p>' or c=>html,                     what to know before you act
       view:{part:'compressor',yaw:-30,pitch:12,fill:.7},   where to look from: see fly() in stage.js
       scene:{open:true,xray:true,air:false,set:{outdoor:95},read:['suction','head'],tags:{compressor:'Compressor'},only:['discharge'],mark:[]},
                                                        how things stand at this stop. Later stops keep it until they change it.
       blank:['rpm'],                                    these tiles show a question mark until the answer is in. A number that stands in the right choice of an ask and nowhere else is held back by itself
       start(c){}, arrive(c){},                          start runs first, before the question is drawn. arrive runs once the camera is there
       ... one task, or none for a stop you only look at:
       pick:{ask:'Tap the compressor.',want:'compressor' or [any of],hint:'...',hints:{coil:'...'},list:[part names to offer]},
       ask:{q:'...',a:['..','..','..'],c:1,why:['..','','..']},        why[i] answers a wrong choice. Each can be c=>... so it can quote live readings
       order:{ask:'Tap them in order.',want:['compressor','coil','txv','evaporator'],list:[...]},
       slide:{ask:'...',label:'Outdoor air',min:60,max:120,step:1,from:95,unit:'°F',key:'outdoor' or on(v,c){},goal:(v,now,c)=>true,best:115,hint:'...'},     best: a right answer, for a demo that moves the slider itself
       place:{ask:'...',tool:c=>object,spots:{suction:[x,y,z]} or c=>spots,names:{suction:'Suction line'},want:'suction',hints:{liquid:'...'}},
       turn:{ask:'...',part:'liquidValve',label:'Valve',axis:'y',turns:1,min:0,max:1,from:1,unit:'',on(v,c){},goal:v=>v<.05,best:0},
                                                        "Drag me" and "Drag to turn" find a free side of the thing by themselves. tag:[dx,dy] in place or turn puts them there instead, in pixels
       play:async c=>{},                                 what happens when you get it right. Use c.fly, c.wait, c.tell, c.go. The last picture stays, so end on what the reason explains
       why:'<p>...</p>' or c=>html                       the explanation that stays beside it. It comes when play is over
       deep:async c=>{}                                  something special in the picture when the student goes deeper. Same c as play
     }],
     end:'<p>...</p>'
   });
   In play and start, c holds: rig, sys, fly(view), wait(ms), go(ms,f), tell(text) a caption on the picture, tag(part,html), mark(kind,parts), set(values), scene({...}), now() live readings, data {} your own store.
   The page needs <section class="play" data-play="slug"> and this file's play.css. Progress is kept in this browser only.

   The view is the author's choice. The frame moves it only as far as it must, so that what has to be touched lies in the free part of the picture, big enough for a finger, on every screen. There is nothing to do for phones.
   What stands under a right answer (Go deeper, One more question, the sources) comes from src/extra/slug.json and is drawn by rig/deep.js. Without them a lesson is just as it was.
   Every text goes through T() in words.js as it is drawn, so a lesson file is written in English once.
   Every answer goes to window.Record, when the page has it. A lesson has a score when every step that asks something has an answer. After that, single steps are practice. The host also sends play:answer {id,skill,ok,tries,pick}, play:step {step,id} and play:end {first,of}.
   lesson.html#find-the-pump opens a lesson at that step, #find-the-pump/deeper on its second page, #find-the-pump/more-1 at the follow-up. On the bench its part comes first: bench.html#recover/name-of-the-step. */
(function(){
'use strict';
/** The one warning, in the same words everywhere: see make_site.py and tests/warning.js. */
const WARN='Practice here, not on a real machine. A real unit can shock, burn, poison or suffocate you, even switched off. Do not open one without training and a supervisor with you. If you are not trained, call a licensed technician.';
const Rig=window.Rig,STOP={},KEY='frostline-play-1',COURSE='frostline-course-1';
addEventListener('unhandledrejection',e=>{if(e.reason===STOP)e.preventDefault()});   // STOP only means the student moved on, so nobody has to catch it
const h=(tag,cls,html)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(html!==undefined)e.innerHTML=html;return e},btn=(cls,html,f)=>{const b=h('button',cls,html);b.type='button';if(f)b.onclick=f;return b};
const store={get(k){try{return JSON.parse(localStorage.getItem(k))||{}}catch{return{}}},put(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch{}}};
/** The text layer: a page in another language gets its own words here, at the moment they are drawn. */
const T=(t,s)=>window.T?window.T(t,s):s&&typeof t==='string'?t.replace(/\{([a-z]\w*)\}/gi,(m,k)=>k in s?s[k]:m):t;
const nameOf=n=>T(Rig.PARTS?.[n]?.[0]||String(n).replace(/([A-Z])/g,' $1').toLowerCase()),lower=t=>t.replace(/^[A-Z](?=[a-z])/,m=>m.toLowerCase()),list=x=>x===undefined||x===null?[]:[].concat(x),text=(x,c)=>{const v=typeof x==='function'?x(c):x||'';return Array.isArray(v)?v.map(t=>T(t)):T(v)};
/** A step's name in an address and in a record: Find the pump is find-the-pump. */
const slug=t=>String(t).toLowerCase().replace(/<[^>]+>|['’]/g,'').replace(/&amp;/g,'and').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');Rig.slug=slug;
/** A number as it is shown: 1,200 or 0.50. Digits below zero round to tens (-1) or hundreds (-2). */
const num=(v,d=0)=>{const [a,b]=(d<0?String(Math.round(v*10**d)/10**d):v.toFixed(d)).replace(/^-(?=0*\.?0*$)/,'').split('.');return a.replace(/^-/,'−').replace(/\B(?=(\d{3})+$)/g,',')+(b?'.'+b:'')};Rig.num=num;
/** ?rush skips the reading pauses, so tests and pictures do not sit and wait. */
const rush=/[?&]rush\b/.test(location.search);
const ICON={back:'M15 5l-7 7 7 7',in:'M12 5v14M5 12h14',out:'M5 12h14',home:'M4 11l8-7 8 7M7 10v9h10v-9',full:'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5',next:'M5 6l6 6-6 6M13 6l6 6-6 6',down:'M6 9l6 6 6-6',dots:'M5.5 11.4a.6.6 0 100 1.2.6.6 0 000-1.2zM12 11.4a.6.6 0 100 1.2.6.6 0 000-1.2zM18.5 11.4a.6.6 0 100 1.2.6.6 0 000-1.2z',pause:'M8 5v14M16 5v14',go:'M7 4l13 8-13 8z',see:'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 9a3 3 0 100 6 3 3 0 000-6z',air:'M3 8h11a3 3 0 10-3-3M3 12h15a3 3 0 11-3 3M3 16h8a3 3 0 11-3 3'},svg=k=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICON[k]}"/></svg>`;
/* Readings a system can show: label, value from the live model, digits, unit, side.
   Superheat and subcooling subtract the two numbers as shown, so what a student works out always matches. A machine that stands still has neither. */
const gap=(n,a,b)=>n?Math.round(n[a])-Math.round(n[b]):undefined;Rig.gap=gap;
/** One pound of refrigerant on its way around, from the readings (rig/fluid.js). */
let lb=null;const pound=(c,n)=>{if(!n||!(n.head-n.suction>4)||!Rig.fluid)return undefined;if(lb?.n!==n||lb.s!==n.suctionT+n.liquidT)lb={n,s:n.suctionT+n.liquidT,loop:Rig.fluid(c.L?.fluid||'R-410A').loop(n)};return lb.loop};
const READ={suction:['Suction pressure','suction',0,'psig','low'],head:['Head pressure','head',0,'psig','high'],superheat:['Superheat',(c,n)=>n?.on===false?undefined:gap(n,'suctionT','evap'),0,'°F','low'],subcool:['Subcooling',(c,n)=>n?.on===false?undefined:gap(n,'seenCond','liquidT'),0,'°F','high'],suctionT:['Suction line','suctionT',0,'°F','low'],liquidT:['Liquid line','liquidT',0,'°F','high'],discharge:['Discharge line','discharge',0,'°F','high'],evap:['Coil boils at','evap',0,'°F','low'],cond:['Condenses at','seenCond',0,'°F','high'],supply:['Supply air','supply',0,'°F',''],split:['Air drop','split',0,'°F',''],amps:['Compressor','amps',1,'amps',''],tons:['Cooling','tons',1,'tons',''],outdoor:['Outdoor air','outdoor',0,'°F',''],indoor:['Indoor air','indoor',0,'°F',''],ratio:['Compression ratio','ratio',1,'to 1',''],
 wet:['Indoor wet bulb','wet',0,'°F',''],btuh:['Cooling','btuh',-2,'Btu/h',''],watts:['Compressor power','watts',0,'watts',''],power:['Power, fans too',(c,n)=>n?.eer?n.btuh/n.eer:undefined,0,'watts',''],eer:['EER',(c,n)=>n?.eer?Math.round(n.btuh/100)*100/Math.round(n.btuh/n.eer):undefined,1,'',''],cfm:['Airflow',(c,n)=>n?.cfm??(n?.air===undefined?undefined:400*(c.sys?.state?.tons||3)*n.air),0,'cfm',''],
 flash:['Flashed to vapor',(c,n)=>pound(c,n)&&pound(c,n).four.share*100,0,'%','low'],poundIn:['Heat a pound picks up',(c,n)=>pound(c,n)?.shown.picks,0,'Btu','low'],poundWork:['Heat of compression',(c,n)=>pound(c,n)?.shown.work,0,'Btu',''],poundOut:['Heat a pound gives off',(c,n)=>pound(c,n)?.shown.gives,0,'Btu','high']};Rig.READ=READ;

/** One reading by name: its value, and the way it is shown. The lesson's own meaning of a name comes first: watts is the blower's power where the lesson is about a blower. A pressure below zero is a vacuum, and a gauge shows that in inches of mercury. */
const reader=(c,L)=>(k,n=c.sys?.shown||c.sys?.now)=>{const r=L.reads?.[k]||READ[k];if(!r)return null;const v=typeof r[1]==='function'?r[1](c,n):n?.[r[1]],vac=r[3]==='psig'&&v<-.4;
  const text=v===undefined||v===null||Number.isNaN(v)?'':typeof v==='string'?T(v):vac?num(-v*2.036,v>-4.9?1:0):num(v,r[2]);return{name:r[0],unit:!/\d/.test(text)?'':vac?'in. Hg vacuum':r[3],side:r[4]||'',digits:r[2],v,text}};   // a word like "not rated" has no unit
/** The edge of a tile says how things stand. A temperature has the color of a pipe at that temperature, a pressure is blue or red like the side of the gauge set it belongs to, and everything else stays gray. A reading can also say for itself: its side may be a function that gives low, high, good, warn or bad. */
const edge=(t,c)=>{if(!t.text)return{};if(typeof t.side==='function')return{cls:t.side(t.v,c)||''};if(/°F/.test(t.unit)&&typeof t.v==='number')return Rig.heat&&!/superheat|subcool|drop|rise|range|approach|difference/i.test(t.name)?{color:'#'+Rig.heat(t.v).getHexString()}:{};   // a difference of 10 degrees is not a cold thing
 return/psi|hg|micron/i.test(t.unit+' '+t.text)?{cls:t.side}:{}};
const nums=t=>(String(t).replace(/<[^>]+>/g,' ').replace(/(\d),(?=\d{3})/g,'$1').replace(/−/g,'-').match(/-?\d+(\.\d+)?/g)||[]).map(Number);
/** How everything stands at step i, with all the steps before it. Labels belong to their own step. */
const stands=(L,i)=>{const r={set:{}};for(const s of L.stops.slice(0,i+1)){const v=s.scene||{};Object.assign(r,{...v,set:{...r.set,...v.set}})}r.tags={...L.stops[i]?.scene?.tags};return r};

/** The lesson's machine without a picture, for the pages under the written lesson. All its numbers are there, and nothing is drawn. Null when this lesson has no running machine. */
function bare(L){
 const nil=new Proxy(()=>{},{get:(t,k)=>k===Symbol.toPrimitive?()=>0:k==='then'?undefined:nil,set:()=>true,apply:()=>nil,construct:()=>nil}),own={L,data:{},rig:nil,sys:null},yard=Rig.place;
 Rig.place=()=>nil;try{L.build(new Proxy(own,{get:(o,k)=>k in o?o[k]:nil}))}catch(e){console.warn(e)}finally{Rig.place=yard}
 return own.sys?.now&&own.sys.set?own:null}
/** Bring the pages under the written lesson to life, with or without 3D above them. */
function under(L,on,home){
 if(!Rig.deep?.read||!(home||document.getElementById('flat')))return;let c;const own=()=>c===undefined?c=bare(L):c;
 Rig.deep.read({L,h,num,on,home,sys:title=>{const o=own(),i=L.stops.findIndex(s=>s.title===title);if(o&&title!==undefined)o.sys.set(stands(L,i).set,0);return o?.sys},reading:(k,n)=>{const o=own();return o&&reader(o,L)(k,n)}})}
Rig.bare=bare;

/** Without 3D the same deeper pages stand folded up under the written lesson (make_site.py puts them there). Open the one an address asks for. */
const flat=hash=>{const m=/^#([a-z0-9-]+)/.exec(hash||''),d=m&&document.getElementById('flat-'+m[1]);if(!d)return;for(let e=d;e;e=e.parentElement)if(e.localName==='details')e.open=true;d.scrollIntoView({block:'start'});d.querySelector('summary')?.focus({preventScroll:true})};
Rig.under=under;Rig.unfold=flat;   // for the bench, which has six lessons on one page
let knobs=0;   // each slider needs an id of its own, for its label

function open(host,L,first){
 host.classList.add('on','framed');host.classList.remove('off','deeper','sheet','full','told');host.textContent='';if(!host.dataset.whole){host.dataset.whole=1;window.T?.whole?.(host,true)}   // R-410A stays on one line, wherever it is drawn in here
 /* room holds the canvas and keeps its size. view is the window on it: on a phone it shows more or less of the room (seat, below). */
 const stage=h('div','play-stage'),pane=h('div','play-view'),room=h('div','play-room'),soon=h('p','play-wait',T('Loading the 3D lesson.'));pane.append(room);stage.append(pane);host.append(stage,soon);
 const rig=Rig.open(room,{look:L.look||'studio',label:T('3D view for {title}. Arrow keys turn it, plus and minus zoom, Home resets.',{title:T(L.title)}),wheel:'focus',canPoint:n=>!!n&&(task?.kind==='pick'||task?.kind==='order'||free())});
 if(!rig){host.classList.remove('on','framed');host.classList.add('off');host.innerHTML=`<p class="play-none">${T(document.getElementById('flat')?'Your browser cannot show the 3D version of this lesson. The written lesson below teaches the same things, and the deeper page of each step is under it.':'Your browser cannot show the 3D version of this lesson. The written lesson below teaches the same things.')}</p>`;return null}
 const top=h('div','play-top'),bar=h('ol','play-bar'),card=h('div','play-card'),tools=h('div','play-tools'),reads=h('dl','play-reads'),cap=h('p','play-tell'),live=h('p','play-live'),low=h('div','play-low'),hint=h('p','play-hint',T(matchMedia('(pointer:coarse)').matches?'Drag to turn. Pinch to zoom.':'Drag to turn. Scroll to zoom.')),place=btn('play-at',`<span class="at"></span><span class="all">${T('All steps')}</span>`+svg('down'),()=>steps.open?steps.shut(true):steps.all()),menu=h('div','play-steps');rig.host=stage;   // what a lesson puts next to the picture goes after all of it
 bar.setAttribute('aria-label',T('Steps'));cap.setAttribute('aria-live','polite');live.setAttribute('aria-live','polite');cap.hidden=true;reads.hidden=true;menu.hidden=true;menu.id='steps-'+(++knobs);place.setAttribute('aria-controls',menu.id);place.setAttribute('aria-expanded','false');top.append(h('p','play-name',T(L.title)),place,bar,menu);low.append(reads,cap);const nameEl=top.firstChild,named=()=>{nameEl.style.fontSize='';if(nameEl.clientWidth){const w=nameEl.clientWidth-parseFloat(getComputedStyle(nameEl).paddingRight),r=document.createRange();r.selectNodeContents(nameEl);const k=w/r.getBoundingClientRect().width;if(k<1)nameEl.style.fontSize=Math.max(.74,.98*k-.01)+'rem'}};
 pane.append(hint);stage.append(top,tools,low);host.append(card,live);   // what lies on the picture stays with it when a phone scrolls the card
 /* Listeners on things that outlive this lesson. They go when the picture goes, because the bench puts one lesson after another on the same page. */
 const tidy=[],hear=(on,e,f,o)=>{on.addEventListener(e,f,o);tidy.push(()=>on.removeEventListener(e,f,o))};rig.on('close',()=>{++run;hold();deep?.leave();for(const f of tidy.splice(0))f();if(host.contains(stage)){host.classList.remove('framed','told','few','crowd');for(const k of ['--pic','--full'])host.style.removeProperty(k)}});
 const up=rig.on('frame',()=>{up();soon.remove()});
 const saved=store.get(KEY)[L.slug]||{},score=L.stops.map(()=>null),ends=[];let at=-1,run=0,task=null,auto=!rig.calm&&store.get(KEY).auto!==false,timer=null,state={},done=saved.done||false;
 const free=()=>!task||task.solved;
 /* ---------- what is remembered ---------- */
 const kind=/^bench/.test(L.slug)?'bench':'lesson',idOf=i=>L.slug+'/'+slug(L.stops[i].title),extra=i=>window.Extra?.[L.slug]?.stops?.[L.stops[i]?.title];let rec=null;
 const Rec=window.Record,many=L.stops.length,asks=L.stops.map(s=>['pick','order','ask','slide','turn','place'].some(k=>s[k])),stepOf=id=>L.stops.findIndex((s,k)=>idOf(k)===id);
 /** Follow-ups answered so far, for the ticks on their buttons. */
 const dug=new Set,show=l=>{for(const x of l||[]){const i=stepOf(x.id);if(i>=0)score[i]=x.ok;else if(/\/more-\d$/.test(x.id))dug.add(x.id)}};
 /* A lesson is finished when every step that asks something has an answer, not when the last step comes by. What a student answers after that is practice on single steps: it counts for the skill and can fix a miss, and the score stays as it was.
    over: this lesson has its score, and result is that score. drill: the answers go to practice. hunt: from one missed step to the next. gaps: from one skipped step to the next. linked: an address brought them to this step. known: steps done before the record began. */
 let over=false,result=null,drill=false,hunt=false,gaps=false,linked=false,known=0;
 const begin=part=>{over=drill=!!part;hunt=gaps=false;known=0;rec=Rec?.begin?.({kind,ref:L.slug,title:L.title,of:asks.filter(Boolean).length,...(part?{part:true}:{})})||null};
 const open=i=>asks[i]&&score[i]===null&&i>=known,left=()=>L.stops.map((s,i)=>i).filter(open),missed=k=>(Rec?.misses?.(kind,L.slug)[k]||[]).map(stepOf).filter(i=>i>=0);
 /** Where to go on from step i: there, or at the next step with no answer. */
 const from=i=>{for(let k=0;k<many;k++)if(open((i+k)%many))return(i+k)%many;return i};
 const ahead=()=>gaps?left().find(i=>i>at)??left().find(i=>i!==at)??many:hunt?missed('left').find(i=>i>at)??many:linked&&from(at)>at+1?from(at):at+1;
 /** Remember the place. Someone who has answered nothing yet leaves only that: no try, no score. */
 const keep=()=>{if(over)return;const looks=rec&&!rec.data.items.length;if(looks&&done)return;const step=from(at),d=store.get(KEY);if(looks&&!step&&!d[L.slug])return;d[L.slug]={...d[L.slug],step,done,half:undefined,wait:pend.size?[...pend]:undefined};store.put(KEY,d);if(!looks)rec?.place({step,of:many})};
 /** Steps with a wrong answer and no right one yet. They are still open, and the right answer is not the first try any more, also after they went to another step or loaded the page again. */
 const pend=new Set;
 /** A wrong answer counts at once. Who closes the page before the right one comes back to this step, or they would never read the reason. */
 const halfway=()=>{if(over||drill)return;const d=store.get(KEY);pend.add(at);d[L.slug]={...d[L.slug],half:at,wait:[...pend]};store.put(KEY,d)};
 /** Someone who opens one step of a lesson they finished wants that step, not the whole lesson again. */
 const again=()=>{const t=Rec?.tries?.({kind,ref:L.slug}).filter(t=>!t.open&&!t.left&&t.items.length).pop();begin(true);show(t?.items);result=t?{first:t.right,of:t.done}:Number.isFinite(saved.first)?{first:saved.first,of:saved.of}:null;const l=missed('left');for(const i of missed('all'))if(!l.includes(i))score[i]=true};
 rec=Rec?.open?.(kind,L.slug)||null;const was=rec?.data;if(was){show(was.items);if(was.old)known=Math.min(was.place?.step||0,many-1)}else begin();
 for(const i of was&&Array.isArray(saved.wait)?saved.wait:[])if(asks[i]&&score[i]===false){score[i]=null;pend.add(i)}
 const shout=(k,detail)=>host.dispatchEvent(new CustomEvent('play:'+k,{bubbles:true,detail})),answer=a=>{rec?.answer(a);shout('answer',a)};
 const c={rig,data:{},L,get step(){return at},
  alive:id=>id===run,now:()=>c.sys?.now,
  tag(p,html,o){const t=rig.tag(p,html,{clear:true,...o});(c._t||(c._t=[])).push(t);return t},mark:(k,p)=>rig.mark(k,p),
  tell(t){cap.innerHTML=T(t||'');cap.hidden=!t;if(t&&!spoke){spoke=true;layout(true)}},set:(v,ms=900)=>c.sys.set(v,ms),scene:v=>apply(v)};
 /** swift: nobody waits. What is still moving or waiting comes to its end now, and so does whatever comes after it. */
 let swift=false,quick=0;const waits=new Set,setSwift=v=>{swift=rig.swift=v;quick=0;if(v)for(const f of [...waits])f()};
 /** Anything that takes time stops quietly if the student has moved on. */
 const guard=id=>({fly:(v,ms)=>{const walk=task?.walks&&!task.solved&&!c.busy;return rig.fly(walk?frame(v):view(v),ms).then(()=>{if(id!==run)throw STOP;if(walk)task?.ring?.()})},
  wait:ms=>new Promise((res,rej)=>{let t;const end=()=>{clearTimeout(t);waits.delete(end);id===run?res():rej(STOP)};if(swift&&quick++<300)return end();waits.add(end);t=setTimeout(end,swift?0:rush?Math.min(ms,30):rig.calm?Math.min(ms,900):ms)}),   // after 300 quick ones a real pause, or a play that waits in a loop for the machine would never end
  go:(ms,f,w)=>rig.go(ms,t=>{if(id===run)f(t)},w).then(()=>{if(id!==run)throw STOP})});
 /** What one answer works with. When the student has moved on, everything here stops that answer, whatever it was waiting for, so an old step cannot speak or move things in a new one. */
 const only=(id,ends)=>{const own=guard(id),here=()=>{if(id!==run)throw STOP},soft=p=>{p.catch(()=>{});return p};
  /* A play often ends by putting back what the student changed. Then the last picture would not show what the reason beside it says. So the last c.set of a play waits until they move on, when all it does is undo their own change and nobody talks about it. `late` holds it for as long as it may be the last one. */
  let late=null,talks=false;const same=(a,b)=>a===b||JSON.stringify(a)===JSON.stringify(b),flush=()=>{if(late){const a=late;late=null;c.set(...a)}};
  const undoes=v=>{const k=Object.keys(v||{});return!!ends&&!!before&&!talks&&k.length>0&&k.every(q=>same(v[q],before[q]))&&k.some(q=>!same(mine[q],before[q]))},mine=ends&&{...c.sys?.state};
  if(ends)ends.back=()=>late?.[0]||null;
  for(const k of ['fly','wait','go']){const f=own[k];own[k]=(...a)=>{here();talks=false;if(k==='wait'&&late)a=[0];else flush();return soft(f(...a))}}
  for(const k of ['tag','mark','tell','scene'])own[k]=(...a)=>{here();flush();if(k==='tell'&&a[0])talks=true;return c[k](...a)};
  own.set=(...a)=>{here();flush();if(undoes(a[0])){late=a;return Promise.resolve()}talks=false;return soft(Promise.resolve(c.set(...a)).then(r=>{here();return r}))};
  return new Proxy(c,{get:(t,k)=>Object.hasOwn(own,k)?own[k]:t[k],set:(t,k,v)=>{t[k]=v;return true}})};
 const view=v=>typeof v==='function'?v(c):v,quiet=p=>Promise.resolve(p).catch(e=>{if(e!==STOP)console.error(e)}),nap=ms=>new Promise(r=>setTimeout(r,ms));
 const speak=t=>{live.textContent='';setTimeout(()=>live.textContent=t.replace(/<[^>]+>/g,' ').replace(/\s+/g,' '),60)};

 /* ---------- the address ---------- */
 /* #find-the-pump, and #find-the-pump/deeper while the second page is out. A page that holds several lessons puts its own word in front (L.at). */
 const addr=(i,part)=>'#'+(L.at?L.at+'/':'')+slug(L.stops[i].title)+(part?'/'+part:''),write=(a,how='replaceState')=>{try{history[how](null,'',a||(L.at?'#'+L.at:location.pathname+location.search))}catch{}};
 let put=false,ours=0;   // put: we added an entry to the browser's history. ours: until then, going back is our own doing
 /** What an address asks for. Null when it is not one of these steps. */
 function asked(hash){hash=String(hash||'');if(L.at){if(!hash.startsWith(`#${L.at}/`))return null;hash='#'+hash.slice(L.at.length+2)}const m=/^#([a-z0-9-]+)(?:\/(deeper|more-(\d)))?$/.exec(hash),i=m?L.stops.findIndex(s=>slug(s.title)===m[1]):-1;return i<0?null:{i,part:deep&&m[2]||'',n:m[3]-1}}
 /** Something lies over the step now, so the browser's Back has to put that away and not leave the lesson. */
 function lay(part){const a=addr(at,part);if(location.hash===a)return;if(put)write(a);else{write(a,'pushState');put=location.hash===a}}
 function lift(gone){if(put){put=false;ours=performance.now()+900;history.back()}else if(!gone&&asked(location.hash)?.part)write(addr(at))}
 /** Go where an address points: #find-the-pump, #find-the-pump/deeper, #find-the-pump/more-1. False when it is not one of these steps. again: the same link was pressed once more, so the browser made no new entry for it. */
 function find(hash,again){
  const a=asked(hash);if(performance.now()<ours){ours=0;if(a&&a.i!==at)write('');return true}
  if(!again)put=false;if(!a){deep?.shut();return false}
  const show=()=>a.part?a.part==='deeper'?deep.open(a.i):deep.more(a.i,a.n):deep?.shut();
  if(a.i===at&&!ended)show();else go(a.i,a.part?show:undefined,{link:true});host.scrollIntoView({block:wide.matches&&host.offsetHeight<innerHeight-4?'nearest':'start'});return true}

 /* ---------- how things stand ---------- */
 const tags={};
 function apply(v,ms){
  if(!v)return;const S=c.sys;Object.assign(state,{...v,set:{...state.set,...v.set},tags:{...state.tags,...v.tags}});
  if(S){if(v.set)S.set(v.set,ms??900);if(v.open!==undefined&&v.open!==S.opened)S.open(v.open,ms??700);if(v.xray!==undefined&&v.xray!==S.xrayed)S.xray(v.xray,ms??700);if(v.air!==undefined){S.breeze(v.air);S.airy=v.air}if('only'in v)S.only(v.only)}
  if(v.apart!==undefined)rig.apart(v.apart,ms??900);if(v.hide)rig.show(v.hide,false);if(v.show)rig.show(v.show,true);if(v.read!==undefined)readouts(v.read);if('mark'in v)rig.mark('want',v.mark||[]);
  if(v.tags)for(const k in v.tags){tags[k]?.remove();delete tags[k];const w=v.tags[k];/* [words] stands beside its part, plain words above it */if(w)tags[k]=Array.isArray(w)?rig.tag(k,w[0],{side:true}):rig.tag(k,w,{clear:true})}paintTools()}
 /** Everything the stops up to this one add up to. */
 const sum=i=>stands(L,i);
 let shown=[];function readouts(keys){shown=list(keys);reads.hidden=!shown.length;reads.dataset.n=shown.length;reads.textContent='';for(const k of shown){const r=L.reads?.[k]||READ[k];if(!r)continue;const d=h('div');d.dataset.k=k;d.append(h('dt','',T(r[0])),h('dd','','<b></b> <small></small>'));reads.append(d)}fill();if(!drawing&&!seat())layout(true)}
 const reading=reader(c,L);
 /* Readings that would give the answer away show a question mark until it is there: the ones a step names (blank:['rpm']), and where there are answers to choose from, each one whose number stands in the right answer and nowhere else. */
 let blind=new Set;
 function secrets(s){
  const out=new Set(list(s.blank)),q=s.ask;if(!q)return out;const all=text(q.a,c).map(nums),given=nums(text(q.q,c)+' '+text(s.say,c)),own=all[q.c].filter(n=>!given.includes(n)&&!all.some((l,i)=>i!==q.c&&l.includes(n)));
  if(own.length)for(const k of shown){const t=reading(k);if(t&&own.includes(nums(t.text)[0]))out.add(k)}return out}
 function fill(n=c.sys?.shown||c.sys?.now){for(const d of reads.children){const k=d.dataset.k,t=reading(k,n),dark=blind.has(k),b=d.querySelector('b'),e=dark?{}:edge(t,c);let u=dark?'':T(t.unit),say=dark?'?':t.text||'–';
  const own=!u&&/^([−-]?[\d.,]+) (\D+)$/.exec(say);if(own)[,say,u]=own;   // a lesson may hand over "29.5 in. Hg vacuum" in one piece
  if(b.textContent!==say){b.textContent=say;b.className=dark?'wait':'';b.title=dark?T('You will see this after your answer.'):''}if(b.nextElementSibling.textContent!==u){b.nextElementSibling.textContent=u;b.nextElementSibling.className=u.length>5?'own':''}d.toggleAttribute('data-words',say.length>14&&!/\d/.test(say));const cls=e.cls||'';if(d.className!==cls)d.className=cls;if(d.dataset.edge!==(e.color||'')){d.dataset.edge=e.color||'';e.color?d.style.setProperty('--edge',e.color):d.style.removeProperty('--edge')}}}
 c.refresh=()=>fill();let filled=0;rig.on('frame',()=>{const now=performance.now();if(shown.length&&now-filled>240){filled=now;fill()}});   // a lesson's own reading may change with anything that moves, and a tile must never say something else than the meter in the picture

 /* ---------- buttons on the picture ---------- */
 /* On a desk they stand in one column. On a phone there is only room for the two that show something, and the rest wait behind one button (.dots) with their names beside them. */
 const keys={};let more=null,dots=null;
 function tool(k,icon,label,f,on,into=tools){
  label=T(label);let b=keys[k];if(!b){b=keys[k]=btn('tool-'+k,'',()=>b.run());into.append(b)}b.run=f;const now=icon+label;if(b.dataset.now!==now){b.dataset.now=now;b.innerHTML=svg(icon)+`<span>${label}</span>`;b.title=label}
  if(on!==undefined)b.setAttribute('aria-pressed',!!on)}
 const fold=open=>{more.classList.toggle('open',open);dots.setAttribute('aria-expanded',open)};
 function paintTools(){
  const S=c.sys,full=document.fullscreenElement===host;if(S){tool('see','see','See inside',()=>{const v=!S.xrayed;S.open(v);S.xray(v);paintTools()},S.xrayed);tool('air','air','Show air',()=>{S.breeze(!S.airy);S.airy=!S.airy;paintTools()},S.airy)}
  if(!more){more=h('div','play-more');more.id='tools-'+(++knobs);dots=btn('dots',svg('dots')+`<span>${T('More')}</span>`,()=>fold(!more.classList.contains('open')));dots.title=T('More');dots.setAttribute('aria-controls',more.id);dots.setAttribute('aria-expanded','false');tools.append(dots,more)}
  const put=(k,icon,label,f,on)=>tool(k,icon,label,f,on,more);
  put('pause',rig.paused?'go':'pause',rig.paused?'Play motion':'Pause motion',()=>{const d=store.get(KEY);d.still=rig.pause();store.put(KEY,d);paintTools();fold(false)});put('in','in','Zoom in',()=>rig.zoom(.8));put('out','out','Zoom out',()=>rig.zoom(1.25));put('home','home','Reset view',()=>{rig.fly(rig.home,700);fold(false)});
  if(host.requestFullscreen)put('full','full',full?'Exit full screen':'Full screen',()=>{fold(false);full?document.exitFullscreen():host.requestFullscreen().catch(()=>{})});put('auto','next','Auto next',()=>setAuto(!auto),auto);keys.auto.classList.add('auto')}
 function setAuto(v){auto=v;const d=store.get(KEY);d.auto=auto;store.put(KEY,d);foot.querySelector('.auto:not(.again)')?.setAttribute('aria-pressed',auto);paintTools();if(!auto)hold()}
 hear(document,'pointerdown',e=>{if(more?.classList.contains('open')&&!tools.contains(e.target))fold(false)},true);
 hear(document,'keydown',e=>{if(e.key!=='Escape'||e.defaultPrevented||!more?.classList.contains('open'))return;e.preventDefault();fold(false);dots.focus()});
 hear(document,'fullscreenchange',paintTools);
 const wide=matchMedia('(min-width:900px),(min-width:640px) and (max-height:500px)');   // the card stands beside the picture. play.css and deep.css ask the same
 let edges={left:0,right:0,top:0,bottom:0};const pad=(p,hold)=>{edges=p;rig.pad(p,hold)};
 /** Keep the machine in the middle of what is free: beside the card and left of the buttons, over the readings and what the narrator says. While the second page is out, rig/deep.js knows how much it covers. hold: the camera steps back or closer, so what is in sight stays in sight. */
 function layout(hold){
  const d=deep?.pad();if(wide.matches){const low=innerHeight<=500;pad({roof:0,left:d?.left??(parseFloat(getComputedStyle(host).getPropertyValue('--card'))||card.offsetWidth)+36,right:low?56:68,top:low?8:44,bottom:Math.max(reads.hidden?10:reads.offsetHeight+22,spoke?62:0)},hold);return}
  // While the second page lies over the lower half, the picture ends where that page begins, with the readings between them when there is room for both.
  let seen=pic;if(d&&d.under>150){const room=d.under-pane.offsetTop,low=reads.hidden?0:reads.offsetHeight,both=room-low>=190;host.classList.toggle('few',!both);seen=Math.round(Rig.clamp(room-(both?low:0),120,full))}else if(!d)host.classList.remove('few');
  if(pic&&host.style.getPropertyValue('--pic')!==seen+'px')host.style.setProperty('--pic',seen+'px');pad({roof:0,left:0,right:0,top:6,bottom:full-seen+(spoke?44:4)},hold)}
 /* On a phone the picture takes the room the words leave: all of it while there is something to watch, less when there is much to read. full is how tall the canvas is and pic how much of it shows. The canvas keeps its size, so nothing has to be drawn anew and nothing jumps.
    drawing: a step is being put up, so its height is not known yet. home: the lesson stands at the top of the screen. spoke: the narrator has said something at this step, so there is room for that. */
 let full=0,pic=0,drawing=false,home=false,spoke=false;
 /** Work that out again. False beside the picture, where there is nothing to work out. */
 function seat(){
  if(wide.matches){if(full){full=pic=0;host.style.removeProperty('--pic');host.style.removeProperty('--full');rig.measure()}return false}
  const H=document.documentElement.clientHeight,told=host.classList.contains('told'),tall=Math.round(Rig.clamp(H*.56,250,620)),least=Math.round(Rig.clamp(H*.26,158,280));if(tall!==full){full=tall;host.style.setProperty('--full',full+'px');rig.measure()}
  const strips=stage.offsetHeight-pane.offsetHeight,above=home?parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop)||0:Math.max(0,Math.min(H*.35,host.getBoundingClientRect().top)),end=told&&(body.querySelector('.dig-row')||body.querySelector('.why')),left=feet=>Math.round(H-above-strips-Math.max(0,card.offsetTop-stage.offsetHeight)-(end||body).getBoundingClientRect().bottom+card.getBoundingClientRect().top-(end?14:0)-(feet||!low?foot.offsetHeight:0)),low=H<620;   // the sources under the reason may wait below the edge
  card.classList.remove('tight','bare','lean','fine');card.classList.add('gauge');let v=left(true);if(end&&v<H*.4){card.classList.add('tight');v=left(true);if(v<H*.36){card.classList.add('bare');v=left(true)}}   // what was read before the question gives way first, then the title
  if(!told&&(v<H*.4||body.querySelector('.range')))v=left();   // and while they are asked something, Back may wait under the edge. A slider stands on that edge from the start, so it keeps its place under the thumb when a hint comes up over it
  card.classList.remove('gauge');
  host.classList.toggle('crowd',!told&&!low&&v<least);   // no room for everything: then the way past waits at the end, under the slider or the answers
  v=Rig.clamp(v,least,full);if(v>pic&&v-pic<26&&pic&&(told||!body.querySelector('.range')))v=pic;if(v!==pic){pic=v;host.style.setProperty('--pic',v+'px')}layout(true);return true}
 const by=y=>{if(Math.abs(y)>2)scrollBy({top:y,behavior:rig.calm?'auto':'smooth'})};
 /** Where things will be on a phone once the picture has its new height and the lesson stands at the top of the screen: how far to scroll for that, how far everything moves with it, and the edge under the picture and the readings. */
 function soonAt(){const up=Math.max(0,host.getBoundingClientRect().top);return{up,move:pic-pane.offsetHeight-up,lid:stage.offsetHeight-pane.offsetHeight+pic}}
 /** On a phone the card scrolls under the picture. When it says something new, its top has to be in sight. */
 function seeCard(){if(wide.matches)return;const {up,move,lid}=soonAt();by(up+Math.min(0,card.getBoundingClientRect().top+move-lid))}
 /** Beside the picture: who was further down the page, or got there with the Tab key, sees the lesson from its title on again when it says something new. The same when its lower edge is under the window and all of it would fit. */
 const backUp=()=>{if(!wide.matches)return;const r=host.getBoundingClientRect(),under=r.bottom-innerHeight,bar=parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop)||0;if(r.top<-4||under>4&&r.top-under>=bar-4)host.scrollIntoView({block:host.offsetHeight<innerHeight-4?'end':'start',behavior:rig.calm?'auto':'smooth'})};
 /** On a phone, what a tap brings up can land behind what stands at the bottom. Bring its end above that, and never so far that its start goes under the picture. */
 function reveal(first,last=first){
  if(!first?.isConnected||deep?.page)return;if(wide.matches)return inCard(first,last);const {up,move,lid}=soonAt(),H=document.documentElement.clientHeight,knob=body.querySelector('.range'),floor=H-((H<620||host.classList.contains('crowd'))&&!host.classList.contains('told')?0:foot.offsetHeight)-(!host.classList.contains('told')&&knob&&!knob.contains(first)?knob.offsetHeight:0);
  const end=last.getBoundingClientRect().bottom+move+10-floor,room=first.getBoundingClientRect().top+move-8-lid;by(up+(end>0||room<0?Math.min(Math.max(0,end),room):0));home=true}
 /** The same beside the picture. There the card scrolls by itself when the window is low. */
 function inCard(first,last){
  const box=[body,card].find(e=>e.scrollHeight-e.clientHeight>2&&/auto|scroll/.test(getComputedStyle(e).overflowY));if(!box)return;const r=box.getBoundingClientRect(),knob=body.querySelector('.range'),floor=r.bottom-(knob&&!knob.contains(first)&&getComputedStyle(knob).position==='sticky'?knob.offsetHeight:0);
  const end=last.getBoundingClientRect().bottom+8-floor,room=first.getBoundingClientRect().top-6-r.top;if(end>0||room<0)box.scrollBy({top:Math.min(Math.max(0,end),room),behavior:rig.calm?'auto':'smooth'})}
 hear(wide,'change',()=>{if(!fit())layout(true);const s=L.stops[at];if(s&&!free()&&!c.busy&&!deep?.away)Promise.resolve(rig.fly(frame(s.view||L.view),500)).then(()=>task?.ring?.());const w=body.querySelector('.why');if(w)reveal(w)});   // a phone that was turned has another free part, and what they were reading stays in sight
 let last='';const ro=new ResizeObserver(()=>{const now=host.clientWidth+' '+(wide.matches?host.clientHeight:document.documentElement.clientHeight);if(now===last)return;last=now;named();if(!fit())layout(true);task?.ring?.()});ro.observe(host);tidy.push(()=>ro.disconnect());

 /* ---------- the card ---------- */
 const head=h('div','play-head'),body=h('div','play-body'),foot=h('div','play-foot');card.append(head,body,foot);let titleEl;
 function paintBar(){bar.textContent='';place.hidden=at<0;place.firstChild.textContent=T(`Step ${at+1} of ${many}`);place.setAttribute('aria-label',T('All steps'));L.stops.forEach((s,i)=>{const li=h('li'),b=btn(mark(i),`<span>${i+1}</span>`,()=>jump(i));b.setAttribute('aria-label',T(`Step ${i+1} of ${L.stops.length}`)+': '+T(s.title)+(score[i]===null?'':', '+T('finished')));if(i===at)b.setAttribute('aria-current','step');li.append(b);bar.append(li)})}
 const mark=i=>score[i]===true?'first':score[i]===false?'later':'';
 /** Straight to a step, or to its deeper page or one of its follow-up questions. Every step is open from the start: looking around is free, and only an answer counts. */
 function jump(i,part,n){
  steps.shut();const show=part&&(()=>part==='deeper'?deep.open(i):deep.more(i,n)),here=i===at&&!ended;if(here&&show)return show();if(here&&deep?.away)return deep.shut();go(i,show,{fast:show?1:700})}
 /* The menu under the strip. With a mouse, a step shows what it holds when the pointer rests on it. "All steps" shows the whole lesson, also for the keyboard and for a finger. */
 const steps=(()=>{
  let one=-1,off=-1,over=-1,wait=0;/* one: the step whose menu is out. over: the bar under the pointer. off: they clicked this bar, so its menu stays away until the pointer has left it */const row=i=>{const x=extra(i),s=L.stops[i],parts=h('div','step-parts'),g=h('div','step-row'+(i===at?' now':'')),b=btn('step-go '+mark(i),`<i>${i+1}</i><span>${T(s.title)}</span>`,()=>jump(i));if(i===at)b.setAttribute('aria-current','step');if(score[i]!==null)b.setAttribute('aria-label',`${i+1}. ${T(s.title)}, ${T('finished')}`);g.append(b);
   if(deep&&x?.deep)parts.append(btn('step-part','<span>'+T('Go deeper')+'</span>',()=>jump(i,'deeper')));if(deep)(x?.more||[]).forEach((m,n)=>parts.append(btn('step-part'+(dug.has(idOf(i)+'/more-'+(n+1))?' had':''),'<span>'+T(n?'Another question':'One more question')+'</span>',()=>jump(i,'more',n))));if(parts.children.length)g.append(parts);return g};
  const self={open:false,
   put(rows,whole){clearTimeout(wait);touched=true;hold();menu.textContent='';menu.classList.toggle('whole',whole);menu.append(...rows);menu.hidden=false;self.open=whole;place.setAttribute('aria-expanded',whole)},
   all(){if(!wide.matches&&deep?.page)deep.shut();one=-1;menu.style.left='';self.put(L.stops.map((s,i)=>row(i)),true);const b=menu.querySelector('[aria-current]')||menu.querySelector('button');b.focus({preventScroll:true});menu.scrollTop=b.parentElement.offsetTop-60},
   peek(i,li){over=i;if(self.open)return;clearTimeout(wait);if(off!==i)off=-1;if(one===i||off===i)return;wait=setTimeout(()=>{one=i;self.put([row(i)],false);const w=top.clientWidth;menu.style.left=Math.max(0,Math.min(li.offsetLeft-8,w-menu.offsetWidth))+'px'},one<0?140:40)},
   away(){off=over=-1;if(self.open)return;clearTimeout(wait);wait=setTimeout(()=>self.shut(),260)},
   shut(back){clearTimeout(wait);off=over;one=-1;if(menu.hidden)return;const had=menu.contains(document.activeElement);menu.hidden=true;self.open=false;place.setAttribute('aria-expanded','false');if(back||had)place.focus({preventScroll:true})}};
  bar.addEventListener('pointerover',e=>{const li=e.target.closest('li');if(li&&e.pointerType==='mouse')self.peek([...bar.children].indexOf(li),li)});for(const e of [bar,menu]){e.addEventListener('pointerleave',v=>v.pointerType==='mouse'&&self.away())}menu.addEventListener('pointerenter',()=>clearTimeout(wait));
  hear(document,'pointerdown',e=>{if(!menu.hidden&&!menu.contains(e.target)&&!place.contains(e.target)&&!bar.contains(e.target))self.shut()},true);
  hear(document,'keydown',e=>{if(e.key!=='Escape'||e.defaultPrevented||menu.hidden)return;e.preventDefault();self.shut(self.open)});
  menu.addEventListener('focusout',e=>{if(self.open&&e.relatedTarget&&!menu.contains(e.relatedTarget)&&e.relatedTarget!==place)self.shut()});return self})();
 const words=t=>t.replace(/<[^>]+>/g,' ').split(/\s+/).length;
 /* touched: they did something after the answer, so nothing moves on by itself. review: this step was answered before. watch: waits until the reason is really on the screen. */
 let touched=false,review=false,watch=null;
 function hold(){clearTimeout(timer);timer=null;watch?.disconnect();watch=null;foot.querySelector('.onward')?.classList.remove('count')}
 let feet={};
 /** The buttons under the card. While a question is open, Next step stands where Continue will be: a way past it that counts as no answer. They are built once and then only change, so a finger or the keyboard that rests on Continue keeps its place while an answer plays out. */
 function footer(ready,ms){
  hold();const to=ahead();let {back,mid,skip,n}=feet;
  if(n?.parentElement!==foot||feet.review!==review){
   foot.textContent='';back=btn('back',svg('back')+`<span>${T('Back')}</span>`,()=>go(at-1));skip=btn('passby','',e=>{if(e.detail)hot={t:performance.now(),x:e.clientX,y:e.clientY};go(ahead(),null,{fast:800})});n=btn('onward','',()=>{hold();go(ahead())});fresh();
   if(review)mid=btn('auto again',T('Try it again'),()=>go(at,undefined,{ask:true}));else{mid=btn('auto',T('Auto next'),()=>setAuto(!auto));mid.title=T('Move on by itself after each answer');mid.setAttribute('aria-label',mid.title)}
   foot.append(back,mid,skip,n);feet={back,mid,skip,n,review}}
  const say=to>at+1&&to<many&&linked?T('Go to step {n}',{n:to+1}):T(to>=many?'Finish':'Continue');if(n.textContent!==say)n.textContent=say;const by=T(to>=many?'Finish':'Next step');if(skip.textContent!==by)skip.textContent=by;if(!review)mid.setAttribute('aria-pressed',auto);
  back.disabled=at<=0;if(n.disabled===!!ready)fresh();n.disabled=!ready;host.classList.toggle('told',!!ready);if(ready&&ms&&auto&&!touched)count(n,ms);return n}
 /** Move on by itself, but only after the reason and the row under it have been on the screen long enough to read. */
 function count(n,ms){
  const last=body.querySelector('.dig-row')||body.querySelector('.why'),start=()=>{hold();n.style.setProperty('--wait',ms+'ms');requestAnimationFrame(()=>timer&&n.classList.add('count'));timer=setTimeout(()=>{timer=null;go(ahead())},ms)};
  if(!last||typeof IntersectionObserver!=='function')return start();watch=new IntersectionObserver(l=>{if(l[l.length-1].isIntersecting)start()},{threshold:.6,rootMargin:wide.matches?'0px':`${-Math.round(stage.offsetHeight-pane.offsetHeight+pic)}px 0px ${-foot.offsetHeight}px 0px`});watch.observe(last)}
 /** An answered card holds more than a small screen. What was read before the question gives way first, so nothing has to be scrolled. */
 function fit(){window.T?.whole?.(card);card.classList.remove('aside');if(seat())return true;const over=()=>body.scrollHeight-body.clientHeight>2;card.classList.remove('tight','bare','lean','fine');if(innerWidth>=900&&body.querySelector('.realWarn')&&over())card.classList.add('aside');for(const k of ['tight','lean','fine'])if(body.querySelector('.dig')&&over())card.classList.add(k);return false}
 for(const e of ['pointerdown','wheel','keydown'])hear(host,e,ev=>{if(e!=='wheel'||ev.target!==rig.canvas)learned();if(ev.target.closest?.('.onward'))return;touched=true;if(timer||watch)hold()},{passive:true});
 hear(host,'focusin',ev=>{if(ev.target.closest?.('.dig')){touched=true;hold()}});
 /* How to turn the picture. Long enough to read, once a visit. After that it would only print across the machine. */
 const TOLD='frostline-hint';let old=setTimeout(learned,9000);function learned(){clearTimeout(old);hint.classList.add('gone');try{sessionStorage.setItem(TOLD,1)}catch{}}tidy.push(()=>clearTimeout(old));try{if(sessionStorage.getItem(TOLD))learned()}catch{}
 // Someone who zooms in may lose sight of what they wanted, so that is when they learn to slide the picture. Once.
 let slid=false;hear(rig.canvas,'wheel',()=>{if(slid)return;slid=true;clearTimeout(old);hint.textContent=T('Right-drag to slide the picture.');hint.classList.remove('gone');old=setTimeout(()=>hint.classList.add('gone'),5000)},{passive:true});
 /** Next step, and again, without moving the mouse: that means the next step, whatever has come up under the pointer in between. It is never an answer, and never a grip on the picture. */
 let hot=null;for(const [k,v] of [['keydown',true],['pointerdown',false]])hear(document,k,()=>host.classList.toggle('keys',v),{capture:true,passive:true});   // the title shows that it has the focus only to someone who works with the keyboard
 const same=e=>!!hot&&performance.now()-hot.t<2500&&Math.hypot(e.clientX-hot.x,e.clientY-hot.y)<(e.pointerType==='touch'?20:7),eat=e=>{e.preventDefault();e.stopPropagation()};
 for(const k of ['pointerdown','mousedown','pointerup','mouseup'])hear(host,k,e=>{if(same(e)&&!e.target.closest?.('.passby'))eat(e)},{capture:true});
 hear(host,'click',e=>{if(!e.detail||!same(e))return;eat(e);const t=performance.now();if(t-hot.t<180||ended)return;hot.t=t;go(ahead(),null,{fast:800})},{capture:true});
 hear(host,'pointermove',e=>{if(e.pointerType==='mouse'&&hot&&!same(e))hot=null},{passive:true});
 /** A double tap is one tap. The second one must not hit a button that has only just come up under the finger. */
 let tap=null,new0=0;const fresh=()=>{new0=performance.now()};
 card.addEventListener('click',e=>{if(!e.detail)return;const t=performance.now();if(tap&&t-tap.t<600&&new0>=tap.t&&Math.hypot(e.clientX-tap.x,e.clientY-tap.y)<44){e.preventDefault();e.stopPropagation();return}tap={t,x:e.clientX,y:e.clientY}},true);hear(host,'pointerdown',e=>{if(!card.contains(e.target))tap=null},true);   // a tap on the picture in between: then these are two

 /* ---------- what the student has to touch ---------- */
 /** Where a box or a place shows on the canvas from view v: left, top, right, bottom. Null when it is behind the camera. */
 const shows=(v,b)=>{const l=[];if(b.isVector3)l.push(b);else for(let i=0;i<8;i++)l.push([i&1?b.max.x:b.min.x,i&2?b.max.y:b.min.y,i&4?b.max.z:b.min.z]);const p=rig.sees(v,l);if(p.includes(null))return null;const x=p.map(q=>q[0]),y=p.map(q=>q[1]),r=b.isVector3?20:0;return[Math.min(...x)-r,Math.min(...y)-r,Math.max(...x)+r,Math.max(...y)+r]};
 const long=r=>Math.max(r[2]-r[0],r[3]-r[1]);
 /** The view of a step. Its author chose it on one screen, and the student may have another. So look where everything they have to touch would show, and move the camera only as far as it takes to have all of it in the free part of the picture, big enough to see and to hit. Most steps stay just as they are.
     see: how many pixels long a part has to be at least. zoom, far: how much closer or farther the camera may go for that. Going close to the one right part would give it away, so there it hardly does. */
 function frame(v){
  const n=!review&&task?.needs?.();v=view(v);if(!(n?.any||n?.all)?.length)return v;
  const e={...rig.solve(v),exact:true},[W,H]=rig.size(),F=[edges.left+6,edges.top+6,W-edges.right-6,H-edges.bottom-6],A=[F[2]-F[0],F[3]-F[1]],near=e.dist/(n.zoom||1.5),far=e.dist*(n.far||1.7),see=n.see||(wide.matches?30:26),yaw=e.yaw*Math.PI/180,p=e.pitch*Math.PI/180,mid=(l,i)=>(Math.min(...l.map(r=>r[i]))+Math.max(...l.map(r=>r[i+2])))/2,start=e.dist;if(Math.min(...A)<60)return v;let all=n.all,was=null;
  if(n.any){   // One of them is enough. Take the one that shows best.
   const best=n.any.map(b=>{const r=shows(e,b);return r?Math.min(Math.min(r[2],F[2])-Math.max(r[0],F[0]),Math.min(r[3],F[3])-Math.max(r[1],F[1])):-1e9});all=[n.any[best.indexOf(Math.max(...best))]]}
  for(let k=0;k<12;k++){
   const l=all.map(b=>shows(e,b));if(l.includes(null)){if(e.dist>=far)return k>1?e:v;e.dist=Math.min(far,e.dist*1.25);continue}
   if(!was)was=[0,1].map(i=>Rig.clamp(mid(l,i),F[i],F[i+2]));
   // How far the picture may slide each way: a small part has to be in sight as a whole, and enough of a long one.
   const lo=[-1e9,-1e9],hi=[1e9,1e9];for(const r of l)for(const i of [0,1]){const q=Math.min(r[i+2]-r[i],90);lo[i]=Math.max(lo[i],F[i]+q-r[i+2]);hi[i]=Math.min(hi[i],F[i+2]-q-r[i])}
   // fits: how much closer the camera could go with all of it still in sight. Under 1 it has to step back.
   const fits=Math.min(...[0,1].map(i=>{const need=lo[i]-hi[i]+A[i];return need>0?A[i]/need:9}));let grow=1;
   // Small parts, and rings that crowd each other, want to be closer, as far as the rest allows it.
   for(let i=0;i<l.length;i++){if(!all[i].isVector3)grow=Math.max(grow,see/long(l[i]));else for(let j=n.from||0;j<i;j++)if(all[j].isVector3)grow=Math.max(grow,34/Math.max(4,Math.hypot(l[i][0]-l[j][0],l[i][1]-l[j][1])))}
   const to=Rig.clamp(e.dist/Math.min(grow,fits*.98),near,far);if(k<8&&Math.abs(to/e.dist-1)>.03){e.dist=to;continue}
   // Someone who comes closer comes closer to these parts: they stay where they were in the picture and only grow.
   const [dx,dy]=[0,1].map(i=>lo[i]>hi[i]?(lo[i]+hi[i])/2:Rig.clamp(e.dist<start*.97?was[i]-mid(l,i):0,lo[i],hi[i]));if(Math.hypot(dx,dy)<1.5)return k?e:v;
   const u=2*e.dist*Math.tan(rig.cam.fov*Math.PI/360)/H;e.x+=(-dx*Math.cos(yaw)-dy*Math.sin(yaw)*Math.sin(p))*u;e.z+=(dx*Math.sin(yaw)-dy*Math.cos(yaw)*Math.sin(p))*u;e.y+=dy*Math.cos(p)*u}
  return e}

 /* ---------- a stop ---------- */
 let ended=false,playing=null,quietly=false;   // ended: the last card is on show. playing: the answer that is playing out. quietly: a step they answered before is being put back
 let calls=0,leaving=false,before=null,due=null;   // before: how the machine stood when they first touched this step's slider. due: what a play wanted to put back at its end
 /** Things that are put away. A step may bring them out, and when the student leaves before the answer, they go back. */
 const packed=()=>{const l=new Set;rig.world.traverse(o=>{if(!o.visible)l.add(o)});return l};let away=null;
 /** Step i. `then` runs when it stands. how.link: an address brought them here. how.ask: put the question again, although they answered it before. */
 async function go(i,then,how={}){
  if(i<0)return;held=null;const call=++calls;hold();
  // Someone who moves on while an answer is still playing gets its end at once, out of sight, so no tool stays lying around.
  if(c.busy&&!deep?.away&&!quietly){const at=rig.view();leaving=true;setSwift(true);await Promise.race([playing,nap(700)]);setSwift(false);leaving=false;if(call!==calls)return;rig.jump(at)}
  const had=card.contains(document.activeElement)||bar.contains(document.activeElement),prev=at,cut=deep?.leave()||c.busy||!free();c.busy=quietly=false;setSwift(false);linked=!!how.link;if(i>=many)return finish();
  told=()=>{};const onward=i===at+1&&at>=0&&!linked;if(done&&!over&&!onward&&i>0&&!rec?.data.items.length)again();if(over&&!drill)begin(true);if(drill)hunt=missed('all').includes(i);
  const id=++run,s=L.stops[i],here=rig.view();review=!how.ask&&score[i]!==null&&!(drill&&missed('left').includes(i));ended=false;at=i;if(window.T)window.T.at=`${L.slug}: ${s.title}`;undo();rig.stop();c.tell('');rig.mark('good',[]);rig.mark('bad',[]);rig.mark('want',[]);
  Object.assign(c,guard(id));for(const t of c._t||[])t.remove();c._t=[];if(review)setSwift(true);
  drawing=true;spoke=false;before=null;blind.clear();state.tags={};away=packed();host.classList.remove('told');
  // Someone who moves on before an answer, or before it has played out, left the machine halfway. Then everything is set, not only what changes.
  const next=onward&&!cut&&!review?{only:null,...s.scene}:{open:false,xray:false,air:false,read:[],only:null,...sum(i)};if(due)next.set={...due,...next.set};due=null;
  for(const k in tags)if(!next.tags?.[k]){tags[k].remove();delete tags[k]}apply(next,onward&&!cut&&!review?undefined:500);
  if(!linked){keep();if(!put&&asked(location.hash))write('')}shout('step',{step:i,id:idOf(i)});   // the # has done its work once they move on by themselves
  const begun=s.start?.(c);quiet(begun);fill();begun?.then?.(()=>{if(id===run)fill()},()=>{});paintBar();task=make(s);topic(`Step ${i+1} of ${many}`,s.title);card.classList.remove('tight','bare','lean','fine');body.classList.remove('goes');body.textContent='';if(!i&&kind==='lesson')body.append(h('p','realWarn',T(document.body.dataset.warn||WARN)));/* the bench has it above the picture */body.append(h('div','say',text(s.say,c)));if(task){body.append(task.el);task.el.hidden=review}else body.append(...list(deep?.after(i)));teach();
  if(task&&!review){blind=secrets(s);fill()}fresh();footer(!task||review);if(had||onward||linked)titleEl.focus({preventScroll:true});card.scrollTop=0;body.scrollTop=0;
  const top=(!wide.matches||innerHeight<=500)&&prev>=0;if(top)home=true;drawing=false;if(!fit())layout();
  if(top)host.scrollIntoView({block:'start',behavior:rig.calm?'auto':'smooth'});else if(prev>=0)backUp();
  quiet((async()=>{await c.fly(frame(s.view||L.view),how.fast??(onward&&!cut?undefined:800));s.arrive?.(c);fill();if(held)held.there=true;else task?.arrive?.();if(review&&!await recall(id,here))return go(i,then,{...how,ask:true});then?.();if(!task&&s.play&&!deep?.away)act(s,id)})())}
 /* ---------- teach first, then ask ---------- */
 /** What the question needs, said before it is asked: `first` in extra/SLUG.js. Until they say that they have it, the question is out of sight and nothing in the picture counts as an answer. Tapping a part still tells its name.
    held: they are reading it. there: the camera has arrived in the meantime. again: they had seen the question already and came back to read it once more. */
 const learnFace=on=>{card.classList.toggle('learning',on);host.classList.toggle('learning',on)};
 let held=null;const taught=new Set(),teaches=!rush||/[?&]learn\b/.test(location.search);
 function teach(){
  learnFace(false);const t=task&&!review&&teaches&&extra(at)?.first;if(!t)return;
  const box=h('div','learnFirst',`<p class="cue">${T('Learn this first')}</p>${T(t)}`),got=btn('got',T('Got it. Ask me'),()=>{askNow();const q=body.querySelector('.say');q.tabIndex=-1;q.focus({preventScroll:true});seeCard()});box.append(got);body.querySelector('.say').before(box);
  const back=btn('reread',T('Read it again'),()=>{if(task?.solved||c.busy)return;held={again:true};learnFace(true);body.scrollTop=card.scrollTop=0;fit();goesOn();got.focus({preventScroll:true});seeCard()});head.querySelector('.where').append(back);
  if(taught.has(at))return;held={};learnFace(true)}
 /** On to the question. */
 function askNow(){if(!held)return;const {there,again}=held;held=null;taught.add(at);learnFace(false);fresh();body.scrollTop=card.scrollTop=0;if(there&&!again)task?.arrive?.();fit();goesOn()}
 /** Play out what a step shows, then `after`. busy until it is over. */
 function act(s,id,after){const ends={};c.busy=true;playing=quiet((async()=>{try{if(s.play)await s.play(only(id,ends))}catch(e){if(e===STOP||id!==run)throw e;console.error(e)}due=ends.back?.()||due;c.busy=false;fill();if(!leaving)after?.()})())}
 /** A step they answered before. The machine does it all again at once, out of sight, so it stands as it did when they read the reason. False when it could not, and then the question is asked again. */
 async function recall(id,here){
  let ok=false;quietly=true;await Promise.race([quiet((async()=>{await task.recall();ok=task.solved;await playing})()),nap(900)]);if(id!==run)throw STOP;
  quietly=false;setSwift(false);if(!ok||c.busy)return false;const end=rig.view();rig.jump(here);rig.fly(end);return true}
 /** Let an answer that is still playing come to its end now. False when it could not. */
 async function settle(){
  if(!c.busy)return true;const id=run,here=rig.view();setSwift(true);await Promise.race([playing,nap(700)]);if(id!==run)return false;setSwift(false);const end=rig.view();rig.jump(here);rig.fly(end);return!c.busy}
 /** The small line and the title at the top of the card. */
 function topic(where,title){head.innerHTML=`<p class="where">${T(where)}</p>`;titleEl=h('h2','',T(title));titleEl.tabIndex=-1;head.append(titleEl);return titleEl}
 let undo=()=>{},told=()=>{};   // told: put the whole reason up, for an answer that did not get to play out
 /** With the keyboard the focus stands on the reason, and all the sources lie between it and Continue. So Enter goes on from there. The Enter that gave the answer does not. */
 const goOn=(box,ready=()=>true)=>{const born=performance.now();box.setAttribute('aria-keyshortcuts','Enter');box.addEventListener('keydown',e=>{if(e.key!=='Enter'||e.target!==box||e.repeat||!ready()||performance.now()-born<700)return;e.preventDefault();foot.querySelector('.onward:not(:disabled)')?.click()})};
 /** The right answer. First only that it is right, then the machine shows it, and then comes the reason. While it plays there is nothing to read and nothing to press but a way to the reason. */
 function right(first){
  const s=L.stops[at],id=run,again=quietly,had=card.contains(document.activeElement);task.solved=true;undo();undo=()=>{};blind.clear();fill();if(!again){touched=false;if(score[at]===null||drill&&first)score[at]=first;pend.delete(at);if(!over)left().length?keep():seal();paintBar()}
  rig.mark('want',[]);const box=h('div','why'),yes=`<p class="yes">${T((drill&&!again?first:score[at])?'Right.':'That is it.')}</p>`,under=list(deep?.after(at)),why=()=>text(s.why,c),plays=!!s.play&&!again;box.tabIndex=-1;box.innerHTML=yes;task.el.replaceWith(box);let read=false;goOn(box,()=>read&&!c.busy);
  const show=()=>{if(read)return;read=true;box.innerHTML=yes+why();box.after(...under);c.tell('');footer(true);fit()},look=always=>{if(!again&&(always||!touched)&&id===run)reveal(box,body.querySelector('.dig-row')||box)};
  told=()=>{if(id===run)show()};
  if(!plays){if(!(again&&s.play))show();/* else the numbers in the reason are not there yet: act() below puts it up when the machine stands at its end */if(!again){if(had)box.focus({preventScroll:true});else speak(yes+' '+why());backUp()}look()}
  else{
   const w=h('div','watch',`<span>${T(L.watch||'Watch the machine.')}</span>`);w.append(btn('',T('Show me why'),async()=>{await settle();if(id!==run)return;told();if(box.isConnected){box.focus({preventScroll:true});look(true)}}));box.append(w);
   footer(false);fit();if(had)box.focus({preventScroll:true});speak(yes);if(!wide.matches){home=true;by(soonAt().up);seeCard()}else backUp()}
  act(s,id,()=>{const was=read;told();if(again)return;if(plays&&!deep?.away&&!was){speak(why());if(had&&document.activeElement===document.body)box.focus({preventScroll:true})}look();if(!deep?.on)footer(true,1600+words(why())*260)})}
 /** Build the control for whatever the stop asks. `recall` answers it again without a word, for a step that was answered before. */
 function make(s,id=idOf(at),done=right){
  const box=h('div','task'),note=h('p','note'),skill=extra(at)?.skill;note.setAttribute('aria-live','polite');let miss=!drill&&!over&&id===idOf(at)&&pend.has(at)?1:0,tries=miss;const own=id===idOf(at),press=(ok,pick)=>quietly||answer({id,...(s.skill||skill?{skill:s.skill||skill}:{}),ok:ok&&!miss,tries:++tries,...(pick>=0?{pick}:{})});
  const wrong=(t,parts,pick)=>{press(false,pick);miss++;if(own)halfway();note.innerHTML=t;note.className='note no';if(parts){rig.mark('bad',parts);setTimeout(()=>rig.mark('bad',[]),1300)}reveal(note)},ok=pick=>{press(true,pick);done(miss===0)},off=()=>task?.solved||deep?.away||!!held;
  const lead=(k,t)=>box.append(h('p','play-do '+k,T(t))),isIt=n=>T('That is the {part}.',{part:lower(nameOf(n))});
  if(s.pick||s.order){
   const p=s.pick||s.order,seq=!!s.order,want=list(p.want),got=[],walks=seq&&/\.fly\(/.test(String(p.on||''));/* walks: the step itself flies the camera from part to part, so only the next one has to be in sight */lead('tap',p.ask);const names=p.list||[...new Set([...L.stops.flatMap(q=>q.pick?list(q.pick.want).slice(0,1):[]),...want])];
   const chips=seq?h('ol','chips'):null;if(chips){want.forEach((_,i)=>chips.append(h('li','',`<span>${i+1}</span>`)));box.append(chips)}
   const tried=n=>{if(task?.solved||!n)return;if(seq){const next=want[got.length];if(got.includes(n))return;if(n!==next){wrong(T(p.hints?.[n])||isIt(n)+' '+T(p.hint||'What comes next in the loop?'),[n]);if(miss>1)rig.mark('want',[next]);return}got.push(n);drop(n);p.on?.(n,c);chips.children[got.length-1].innerHTML=nameOf(n);chips.children[got.length-1].className='ok';note.textContent='';note.className='note';rig.mark('want',[]);rig.mark('good',got);if(got.length<want.length)speak(`${nameOf(n)}, ${got.length} / ${want.length}`);if(got.length===want.length){rig.mark('good',[]);ok()}return}
    if(want.includes(n)){rig.mark('good',[n]);setTimeout(()=>rig.mark('good',[]),1500);ok()}else{wrong((T(p.hints?.[n])||isIt(n))+' '+T(p.hint||''),[n]);if(miss>1){rig.mark('want',want.slice(0,1));note.innerHTML+=' '+T('It is outlined in yellow now.')}}};
   const d=h('details','names',`<summary>${T('Choose from a list instead')}</summary>`),g=h('div');for(const n of [...names].sort((a,b)=>nameOf(a)<nameOf(b)?-1:1))g.append(btn('',nameOf(n),()=>tried(n)));d.append(g);box.append(note,d);/** Pipes and coils are see-through, so anything under the pointer that is right counts. */
   /* A part too small to be seen gets a ring, and the ring can be tapped as well. A bigger one gets none, because the ring would give it away: a tap beside it counts anyhow (near and close, below). */
   let live=false;const rings={},drop=n=>{rings[n]?.remove();delete rings[n]},/** A ring on each part that is tiny from here. How big they are depends on the window, so this runs again when that changes. */ ring=()=>{if(!live||deep?.away)return;const v=rig.view(true);for(const n of want.slice(got.length)){const b=rig.boxOf(n),r=b.isEmpty()?null:shows(v,b),small=!!r&&long(r)<14;if(small&&!rings[n])rings[n]=rig.tag(n,'',{cls:'spot',bare:true});else if(!small)drop(n)}};
   return{kind:seq?'order':'pick',el:box,walks,tried,pass:ok,needs:()=>({[seq?'all':'any']:(walks?want.slice(got.length,got.length+1):want).map(n=>rig.boxOf(n)).filter(b=>!b.isEmpty()),see:14,zoom:1.25,far:seq&&!walks?2.4:1.7}),rings,drop,ring,wanted:()=>seq?want.slice(got.length,got.length+1):want,
    arrive(){if(!seq||deep?.away)return;live=true;ring();undo=()=>{live=false;for(const n in rings)drop(n);undo=()=>{}}},recall(){if(seq)for(const n of want)p.on?.(n,c);ok()},best:under=>under.find(n=>seq?n===want[got.length]:want.includes(n)),/** They hit another part of the row, right on it. Then that is their answer, however near the right one lies. */ other:n=>seq&&n!==want[got.length]&&want.includes(n)&&!got.includes(n)?n:null}}
  if(s.ask){const q=s.ask,said=text(q.why,c)||[];lead('ask',text(q.q,c));const g=h('div','answers');text(q.a,c).forEach((a,i)=>{const b=btn('',a,()=>{if(b.ariaDisabled==='true')return;if(i===q.c){b.classList.add('right');ok(i)}else{b.setAttribute('aria-disabled','true');/* not disabled: that would drop the keyboard's place */b.classList.add('wrong');wrong(said[i]||T('Not that one. Look again.'),null,i)}});g.append(b)});box.append(g,note);const pass=()=>ok(q.c);return{kind:'ask',el:box,pass,recall:pass}}
  if(s.slide||s.turn){const q=s.slide||s.turn,min=q.min??0,max=q.max??1,start=(typeof q.from==='function'?q.from(c):q.from)??min;lead(s.turn?'turn':'slide',q.ask);const lab=h('label','range'),out=h('output'),r=h('input');r.type='range';r.min=min;r.max=max;r.step=q.step||(max-min)/100;r.value=start;lab.htmlFor=r.id='knob-'+(++knobs);r.setAttribute('aria-label',T(q.label));out.setAttribute('aria-hidden','true');lab.append(h('span','',T(q.label)),out,r);box.append(lab,note);let late=null,knob=null;
   const digits=q.digits??(q.step<1||max<=1?2:0),show=v=>{out.textContent=q.show?T(q.show(v)):`${num(+v,digits)}${q.unit?' '+T(q.unit):''}`;r.setAttribute('aria-valuetext',out.textContent);r.style.setProperty('--p',(100*(v-min)/((max-min)||1)).toFixed(1)+'%')},take=v=>{if(!before&&c.sys?.state)before={...c.sys.state};show(v);if(q.key)c.sys.set({[q.key]:v},160);q.on?.(v,c);fill();rig.shade();/* a still scene sleeps: draw what the slider has changed */},good=v=>q.goal(v,c.sys?.now,c);
   const moved=v=>{v=+v;take(v);clearTimeout(late);if(task?.solved)return;note.classList.add('old');/* what it says was about the last place */late=setTimeout(()=>{if(task?.el!==box||task.solved)return;const g=good(v);if(g===true){ends[at]=v;ok()}else{note.className='note';note.innerHTML=typeof g==='string'?T(g):'';if(g)reveal(note)}},rush&&rig.calm?40:q.settle??420)};r.oninput=()=>{knob?.set(+r.value,true);moved(r.value)};show(start);
   /** Put it where it is right: where it stood when they had it, or where the lesson says. On another day nobody knows, so look: the two ends first, then finer and finer in between. False when there is no such place, or it takes too long. */
   const aim=()=>{const hit=v=>{if(v===undefined||v===null)return false;r.value=v;knob?.set(+r.value,true);take(+r.value);return good(+r.value)===true},t0=performance.now();if(hit(ends[at])||hit(typeof q.best==='function'?q.best(c):q.best)||hit(max)||hit(min))return true;
    for(let n=2;(max-min)/n>=+r.step/2;n*=2)for(let k=1;k<n;k+=2){if(hit(min+(max-min)*k/n))return true;if(performance.now()-t0>450)return false}return false};
   /** A demo moves it there by itself, so the machine is seen to follow. False when no place is right. */
   const solve=()=>{const a=+r.value,was=swift;setSwift(true);const there=aim(),b=+r.value;setSwift(was);if(!there){ok();return false}r.value=a;knob?.set(a,true);take(a);return rig.go(1400,t=>{r.value=a+(b-a)*t;knob?.set(+r.value,true);moved(r.value)}).then(()=>true)};
   return{kind:s.turn?'turn':'slide',el:box,pass:ok,solve,aim,needs:()=>{if(!q.part)return null;const b=rig.boxOf(q.part);return{all:[b.isEmpty()?rig.middle(q.part):b]}},recall(){if(aim()){ends[at]=+r.value;ok()}},arrive(){if(!q.part)return;const hands=c.hands||(c.hands=Rig.hands(rig));knob=hands.turn(q.part,{axis:q.axis,min,max,turns:q.turns,back:q.back,value:+r.value,locked:off,tag:q.tag,on:v=>{r.value=v;moved(v)}});undo=()=>{knob.off();undo=()=>{}}}}}
  if(s.place){const q=s.place;lead('drag',q.ask);const tool=q.tool(c),start=tool.position.clone(),stored=away,hands=c.hands||(c.hands=Rig.hands(rig)),drop=k=>{if(k===q.want){car.off();ok()}else{wrong(T(q.hints?.[k]||q.hint||'Not there. Try another spot.'));setTimeout(()=>{if(!task?.solved)car.go(null)},900)}};const car=hands.carry(tool,{spots:typeof q.spots==='function'?q.spots(c):q.spots,reach:q.reach,px:q.px,home:q.home,grip:q.grip,tag:q.tag,turn:q.turn,near:k=>{note.textContent=k?T('Let go: {spot}',{spot:T(q.names?.[k])||nameOf(k)}):'';note.className='note'},move:q.move,drop,locked:off});undo=()=>{const open=!me.solved;car.off();undo=()=>{};if(open){tool.position.copy(q.home?new THREE.Vector3(...q.home):start);q.turn?.(null,tool);q.move?.(tool);if(stored?.has(tool))tool.visible=false;rig.shade()}};
   const d=h('details','names',`<summary>${T('Choose from a list instead')}</summary>`),g=h('div');for(const k in (typeof q.spots==='function'?q.spots(c):q.spots))g.append(btn('',T(q.names?.[k])||nameOf(k),()=>{if(!task.solved)car.go(k)}));d.append(g);box.append(note,d);const solve=()=>car.go(q.want),me={kind:'place',el:box,solve,recall:solve,tool,places:()=>car.places(),needs:()=>({all:[car.box()||tool.position.clone(),...Object.values(car.places())],from:1})};return me}
  return null}
 /** A finger is wider than a pipe. Look around the tap as well, closest first. take: gets the names under each of these places and gives back the one that counts. */
 function near(e,far,take){for(const r of far)for(let k=0;k<8;k++){const a=k*Math.PI/4,n=take(rig.hit({clientX:e.clientX+Math.cos(a)*r,clientY:e.clientY+Math.sin(a)*r})?.all||[]);if(n)return n}return null}
 /** The one of these parts, all of them small on the screen, that lies within r pixels of the tap. ring: it is the ring around it that counts. */
 function close(e,names,r,ring){
  const c=rig.canvas.getBoundingClientRect(),x=e.clientX-c.left,y=e.clientY-c.top,v=rig.view(true);let best=null,far=r;
  for(const n of names){const b=rig.boxOf(n);if(b.isEmpty())continue;const q=shows(v,ring?rig.middle(n):b);if(!q||!ring&&long(q)>46)continue;const d=ring?Math.hypot((q[0]+q[2])/2-x,(q[1]+q[3])/2-y):Math.hypot(Math.max(q[0]-x,0,x-q[2]),Math.max(q[1]-y,0,y-q[3]));if(d<=far){far=d;best=n}}return best}
 /** The parts under a tap, and the bigger thing each of them is a piece of. Who taps the handle of a faucet has tapped the faucet. */
 const whole=l=>{const r=[...l];for(const n of l)for(let p=rig.part(n)?.parent;p;p=p.parent){const k=p.userData.part;if(k&&!r.includes(k))r.push(k)}return r};
 rig.on('pick',(n,hit,e)=>{
  if(!held&&(task?.kind==='pick'||task?.kind==='order')&&!task.solved&&!deep?.away){
   const best=l=>task.best(whole(l)),touch=e?.pointerType==='touch',look=(...a)=>e?near(e,...a):null;
   task.tried(e&&close(e,Object.keys(task.rings),touch?24:18,true)||best(hit?.all||[])||task.other(n)||e&&close(e,task.wanted(),touch?16:9)||look(touch?[8,15]:[4,8],best)||n||look(touch?[15,26]:[8,14],l=>best(l)||l[0]));return}
  about(n||e?.pointerType==='touch'&&near(e,[9,18],l=>l[0])||null)});
 /** Any other time, tapping a part says what it is. */
 let tip=null;function about(n){tip?.remove();tip=null;clearTimeout(about.t);if(!n||!Rig.PARTS?.[n])return;const [a,b]=Rig.PARTS[n];tip=rig.tag(n,`<b>${T(a)}</b><em>${T(b)}</em>`,{cls:'tip',dy:-26,raw:true});tip.top=true;speak(`${T(a)}. ${T(b)}`);about.t=setTimeout(()=>{tip?.remove();tip=null},9000)}

 /* ---------- the end ---------- */
 /** Every step has its answer, so the lesson has its score, even for someone who closes the page now. */
 function seal(){over=done=true;rec?.end();const l=score.filter(v=>v!==null),r=result={first:l.filter(Boolean).length,of:l.length},d=store.get(KEY);d[L.slug]={step:0,done:true,...r};store.put(KEY,d);const p=store.get(COURSE);p[L.slug]=Math.max(p[L.slug]||0,1);store.put(COURSE,p);dispatchEvent(new Event('pageshow'));shout('end',r)}
 /** A list that goes on under the edge fades out there, so it can be seen that it goes on. */
 const goesOn=()=>body.classList.toggle('goes',body.scrollHeight-body.clientHeight-body.scrollTop>6);body.addEventListener('scroll',goesOn,{passive:true});
 const visit=l=>{if(!l.length)return;const g=h('div','answers'+(l.length>5?' many':''));for(const i of l)g.append(btn('',T(L.stops[i].title),()=>go(i,undefined,{ask:true})));body.append(g)};
 const restart=()=>{score.fill(null);pend.clear();dug.clear();ends.length=0;result=null;begin();go(0)};
 /** The way to the next lesson of the course, when there is one. */
 const nextLesson=cls=>{const nx=document.querySelector('.turns a:last-child');if(!nx||!/\.html$/.test(nx.getAttribute('href'))||L.next===false)return;const a=h('a',cls,T('Next lesson'));a.href=nx.getAttribute('href');foot.append(a)};
 function finish(){
  held=null;learnFace(false);if(!over&&!left().length)seal();++run;hold();undo();c.tell('');for(const k in tags){tags[k].remove();delete tags[k]}for(const t of c._t||[])t.remove();c._t=[];if(due){c.sys?.set(due,600);due=null}blind.clear();host.classList.add('told');home=true;review=false;ended=true;touched=true;fresh();card.classList.remove('tight','bare','lean','fine');foot.textContent='';task=null;const l=left();
  if(!over){   // They came in at the middle, so some steps are still waiting.
   gaps=true;topic('Not finished yet',l.length===1?'One step has no answer yet':`${l.length} steps have no answer yet`);body.innerHTML=`<p class="say">${T('The lesson is finished, with a score, when every step has an answer. What you answered so far is kept.')}</p>`;visit(l);
   nextLesson('words');foot.append(btn('onward',T('Go to step {n}',{n:l[0]+1}),()=>go(l[0])));paintBar();titleEl.focus({preventScroll:true});fit();goesOn();seeCard();return}
  if(drill&&rec?.data.items.some(x=>stepOf(x.id)>=0)){   // They came back for single steps, and answered at least one.
   const all=missed('all').length,rest=missed('left'),best=Rec?.tries?.({kind,ref:L.slug}).filter(t=>!t.open&&!t.left).pop()?.score;topic('Practice',!all?'That was practice':rest.length?'Getting there':'Every miss is fixed');
   body.innerHTML=(all?`<p class="tallyPlay">${T('<b>{n} of {of}</b> missed steps fixed',{n:all-rest.length,of:all})}</p>`:'')+(Number.isFinite(best)?`<p class="say">${T('Practice does not change your lesson score. It is still {n}%. For a new score, go through the whole lesson again.',{n:best})}</p>`:'');
   if(rest.length)body.append(h('p','play-do',T('Still to fix')));visit(rest)}
  else{topic('Lesson finished',L.done||'You ran the whole thing.');body.innerHTML=(result?`<p class="tallyPlay">${T(`<b>${result.first} of ${result.of}</b> on the first try`)}</p>`:'')+text(L.end,c)+`<p class="realWarn">${T(document.body.dataset.warn||WARN)}</p>`;const miss=score.map((v,i)=>v===false?i:-1).filter(i=>i>=0);if(miss.length)body.append(h('p','play-do',T('Worth another look')));visit(miss)}
  body.append(...list(deep?.pages()),h('p','say',T('Now it is yours. Turn it, zoom in, and tap any part to see what it is.')));const go2=[...document.querySelectorAll('.shop a')].map(x=>{const a=h('a','',T(x.textContent));a.href=x.href;return a});if(go2.length){const p=h('p','say',T('Now do it on a real one, with your teacher. Lab sheet:')+' ');go2.forEach((a,i)=>p.append(i?', ':'',a));body.append(p)}Rec?.after?.(body,{kind,ref:L.slug});foot.append(btn('back words',T('Start over'),restart));nextLesson('onward');
  paintBar();titleEl.focus({preventScroll:true});body.scrollTop=0;fit();goesOn();seeCard();rig.fly(view(L.view)||{part:rig.world,yaw:-20,pitch:14})}

 /** What the second page and the follow-up questions work with (rig/deep.js). */
 const deep=window.Extra?.[L.slug]&&Rig.deep?Rig.deep({c,L,rig,host,stage,card,head,body,foot,state,h,btn,svg,num,slug,idOf,extra,text,nameOf,reading,apply,sum,make,topic,addr,hold,speak,layout,fit,seeCard,reveal,footer,fresh,go,ahead,free,wide,rush,view,quiet,list,dug,settle,lay,lift,hear,goOn,get at(){return at},
  /** Stop whatever is playing in the picture. Says if something was. */
  halt(){const was=!!c.busy;++run;rig.stop();c.busy=false;Object.assign(c,guard(run));c.tell('');if(was)told();return was},solo:()=>only(run)}):null;

 L.build(c);c.sys?.on?.('change',n=>fill(n));c.api={go,finish,score,find,deep,settle,get task(){return task},right:()=>{askNow();return task?.solve?task.solve():task?.pass()},get held(){return!!held},ready:()=>askNow()};if(store.get(KEY).still??rig.calm)rig.pause(true);/* what they chose in the last lesson counts here too */paintTools();if(!seat())layout();rig.jump(view(L.view)||{part:rig.world,yaw:-20,pitch:14});
 // The step to go on from is in the open try. The older note in this browser counts only when there is no such try.
 const half=asks[saved.half]&&(score[saved.half]===false||pend.has(saved.half))?saved.half:null,stop=half??from(Math.max(0,Math.min(many-1,Math.floor(+(was?was.place?.step:saved.done?0:saved.step)||0))));
 if(first&&find(first)){c.linked=true;return c}
 if(was?was.items.length||stop:stop){topic('Welcome back','Pick up where you left off?');body.innerHTML=`<p class="say">${T('You stopped at step {n}: {title}.',{n:stop+1,title:T(L.stops[stop].title)}).replace(/([?!.])\.$/,'$1')}</p>`;foot.textContent='';host.classList.add('told');foot.append(btn('back words',T('Start over'),restart),btn('onward',T('Continue'),()=>go(stop,undefined,half===null?{}:{ask:true})));paintBar();fit()}else go(0);
 return c}
Rig.play=open;
Rig.lesson=L=>{const start=()=>{const host=document.querySelector(`[data-play="${L.slug}"]`);if(!host)return;
 /* A file of the machine that did not arrive (a weak network, or an old page out of the store with a new script) must not leave the page saying that it loads. Then this visit has no 3D, and the page says so. */
 try{Rig.current=open(host,L,location.hash)}catch(e){console.error(e);Rig.open=()=>null;Rig.current=open(host,L)}under(L,!!Rig.current);if(!Rig.current)flat(location.hash);
 const to=again=>{if(Rig.current)Rig.current.api.find(location.hash,again);else flat(location.hash)};addEventListener('hashchange',()=>to());
 // A link to where the address already points changes nothing in the browser, so it is followed here.
 document.addEventListener('click',e=>{const a=e.target.closest?.('a[href^="#"]');if(a&&a.hash===location.hash&&a.hash.length>1&&!e.defaultPrevented)to(true)})};document.readyState==='loading'?addEventListener('DOMContentLoaded',start):start()};
})();
