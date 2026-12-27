/* The five-minute tour: nine stops on the real site, for a dean, a funder or a school that wants to see it before they read about it.

   The words of the tour stand in src/demo.html, as a list anyone can read, print or open without this file. This file turns that list into a guided tour:
     The town (city.js) behind the title is the way from stop to stop. Its camera flies to the building, the page opens there, and the bar at the bottom says what it is and what to try. On a computer that is too weak for it, the picture of the town leans in instead.
     Each page is the real one, in a frame called frostline-demo. record.js knows that name and gives the page a memory of its own, so nothing a visitor presses mixes with the record this browser keeps.
     "Show me" moves a drawn hand to the right place and does the step. "Let it run" goes through all nine that way, until somebody presses Pause or takes over in the page.
   A stop: ready(w) says when the page can be seen, enter(w,hand) sets it up, show(w,hand) does the step, done(w,yes) hears when the visitor did it, leave(w) tidies up. w is the window of the page. same: this stop goes on in the page of that
   other stop, as long as stay(w) says it is still where it was. Opened from a folder (file://) the browser does not let this file look into the frame. Then there is no hand, and the tour is a walk from page to page.

   Keys: arrows and Page Up/Down go from stop to stop (a presenter's clicker sends those), Escape leaves. From inside a page Page Up/Down still work, and Escape comes back to the bar.
   demo.html#bench starts at that stop. demo.html#run starts by itself. ?rush: no waiting, for tests. ?frames=-1 opens the pages with the plainest picture (rigq in rig/stage.js), also for tests. window.Tour is what the tests and the film use. */
(function(){
'use strict';
const T=(x,v)=>window.T?window.T(x,v):x,$=(s,b=document)=>b.querySelector(s),$$=(s,b=document)=>[...b.querySelectorAll(s)],Q=new URLSearchParams(location.search),RUSH=Q.has('rush'),FRAMES=Q.get('frames');
const main=$('[data-tour]'),list=$$('.tourStops>li'),less=matchMedia('(prefers-reduced-motion:reduce)');if(!main||!list.length)return;
const el=(t,c,html)=>{const e=document.createElement(t);if(c)e.className=c;if(html!==undefined)e.innerHTML=html;return e},nap=ms=>new Promise(r=>setTimeout(r,RUSH?Math.min(ms,40):ms)),calm=()=>less.matches||RUSH,frame1=()=>new Promise(r=>{let t=setTimeout(r,60);requestAnimationFrame(()=>{clearTimeout(t);r()})});
const words=t=>t.trim().split(/\s+/).length,shown=e=>!!e?.getClientRects().length;

/* ---------- the nine pages ---------- */
/** The first control in the page that this finds, once it can be pressed. */
const wait=async(w,find,ms=9000)=>{for(let t=0;t<ms;t+=90){const e=typeof find==='string'?$$(find,w.document).find(shown):find(w);if(e&&!e.disabled)return e;await new Promise(r=>setTimeout(r,90))}return null};
/** Look again and again until it is so, or until the page is gone. */
const until=(w,so,then)=>{const t=setInterval(()=>{if(!w.document?.defaultView){clearInterval(t);return}if(so()){clearInterval(t);then()}},250)};
/** The same, for something the hand waits for. It gives up after a few seconds. */
const until1=async(w,so,s=4)=>{for(let i=0;i<s*10&&w.document?.defaultView&&!so();i++)await new Promise(r=>setTimeout(r,100))};
const api=w=>w.Rig?.current?.api,seen=w=>{const r=w.Rig?.current?.rig||w.Rig?.current;if(!r?.shown)return true;if(!r.tourSeen){r.tourSeen='no';r.shown.then(()=>{r.tourSeen='yes'})}return r.tourSeen==='yes'||FRAMES==='-2'};
/** A page with a machine can be seen once its first picture is drawn. One that cannot draw it has no machine at all. */
const lesson=w=>w.document.readyState==='complete'&&(!w.Rig?.current||seen(w));
const heard=(w,yes)=>w.Record?.on?.('answer',()=>yes());
/** The hand goes to a control of the page and presses it. A page may draw its buttons again while the hand is on its way, so look a second time. */
const press=async(w,h,find,ms)=>{let b=await wait(w,find,ms);if(!b)return null;b.scrollIntoView({block:'nearest',inline:'center'});await h.on(b);await h.press();if(!b.isConnected)b=await wait(w,find,1500);b?.click();return b};
const PUMP='Find the pump';
/** They looked around in the lesson. The hand works on the step this stop is about, so go back to it first. */
const backTo=async(w,hash)=>{const c=w.Rig?.current,on=()=>w.Rig.slug(c.L.stops[c.step]?.title||'')===hash.split('/').pop();if(!c?.api||!w.Rig.slug||on())return;c.api.find('#'+hash);await until1(w,()=>on()&&!c.rig.flying,5);await nap(300)};
const STOPS={
 ask:{url:'course/cycle.html#find-the-pump',ready:lesson,done:heard,
  async show(w,h){await backTo(w,'find-the-pump');const a=api(w);if(!a?.task||a.task.solved)return;await h.to(...h.part(w,'compressor'));await h.press();a.task.tried?a.task.tried('compressor'):a.right()}},
 deeper:{url:'course/cycle.html#find-the-pump/deeper',same:'ask',ready:lesson,done:heard,
  stay:w=>/^#find-the-pump(\/|$)/.test(w.location.hash)&&!!api(w)?.deep,
  /** Coming from the stop before, the page slides out of the lesson that is there already. */
  async enter(w,h){const a=api(w);if(!a?.deep||shown($('.deep',w.document)))return;if(a.task&&!a.task.solved){a.right();await nap(700)}await Promise.race([a.settle(),nap(6000)]);await press(w,h,'.dig-deep',12000);h.off()},
  /** On a slow computer the page may not be out yet when the hand is asked for. Then it goes out first. */
  async show(w,h){
   if(![...$$('.deep',w.document),...$$('.play-body .answers button',w.document)].some(shown))await this.enter(w,h);
   if(shown($('.deep',w.document))&&!await press(w,h,'.deep-foot .onward'))return;await nap(900);h.off();
   const n=w.Extra?.cycle?.stops?.[PUMP]?.more?.[0]?.c??0,right=await wait(w,()=>$$('.play-body .answers button',w.document).filter(shown)[n]);if(!right)return;await nap(2600);await h.on(right);await h.press();right.click()}},
 bench:{url:'bench.html#recover/blue-goes-on-the-low-side',ready:lesson,done:heard,
  enter(w){const p=$('.play',w.document);p?.scrollIntoView({block:p.offsetHeight>w.innerHeight?'start':'end'})},
  async show(w,h){
   await backTo(w,'recover/blue-goes-on-the-low-side');const a=api(w),t=a?.task,to=t?.places?.().suction;if(!t||t.solved)return;
   if(t.tool&&to){await h.drag(w,h.spot(w,t.tool),h.spot(w,to));for(let i=0;i<30&&!t.solved;i++)await new Promise(r=>setTimeout(r,100))}
   if(!t.solved)await a.right()}},
 fault:{url:'faults.html?call=101',ready:lesson,
  done(w,yes){const c=w.Rig?.current,n=c?.taken?.length||0;if(c)until(w,()=>(c.taken?.length||0)>n,yes)},
  async show(w,h){
   const c=w.Rig?.current;if(!c?.check)return;const free=()=>wait(w,()=>!c.busy&&$('.play-card',w.document));
   for(const k of STOPS.fault.proof){if(!await press(w,h,`[data-k="${k}"]`))return;await free();await nap(2600)}
   if(!await press(w,h,'.play-foot .onward'))return;await nap(900);if(!await press(w,h,`.names8 [data-k="${c.call.key}"]`))return;await nap(1500);await press(w,h,'.answers [data-ok]');await nap(600);h.off();await until1(w,()=>c.phase==='done',14)},
  proof:['filter']},
 inside:{url:'system.html#mine?inside=station',ready:w=>{const I=w.Inside,N=I?.now;return w.document.readyState==='complete'&&(N?!!(N.ready||N.flat):!I?.asked())},
  ways:[['mine','system.html#mine?inside=station'],['hospital','system.html#hospital?achOr=20&achAii=12&achPt=6&oa=35&filt=16&peh=true&pOr=pos&pAii=neg&pPe=pos&hum=true&erv=coil&setback=true&inside=or'],['data','system.html#data?climate=reno&grid=local&inside=cold']],
  /** The visitor has gone somewhere else. The page writes its own address too when it opens, so only another place counts. */
  done(w,yes){const at=()=>/inside=([\w-]+)/.exec(w.location.hash)?.[1]||'';let a=at();until(w,()=>{const b=at();if(!a){a=b;return false}return a!==b},yes)},
  /** A visitor who opens the hospital by themselves finds mistakes in it to put right. Here it opens as it should be. */
  /** One thing in each building is worked by hand, and what it does can be seen: the fan of a dead end full of smoke, the air over an operating table, the heat behind the servers. */
  async show(w,h){
   const I=w.Inside,N=I?.now,walk=N?.walk,here=()=>w.document?.defaultView&&I.now===N;if(!walk)return;h.off();
   for(const s of STOPS.inside.walk[N.kind]||[]){
    if(!here())return;
    if(s.to){h.off();await Promise.race([Promise.resolve(I.go(s.to)),new Promise(r=>setTimeout(r,16000))])}
    else if(s.use){const g=walk.place.thing[s.use];if(!g)continue;await h.to(...h.ahead(walk,g.at));await h.press();if(!here())return;walk.use(s.use);await nap(420);h.off();await until1(w,()=>!walk.busy,9)}
    else{await press(w,h,s.press);await nap(700);h.off();await until1(w,()=>!walk.busy,9)}
    await nap(s.look)}},
  walk:{mine:[{to:'heading',look:2400},{use:'auxctl',look:700},{to:'heading',look:5200}],hospital:[{press:'.in-do',look:1600},{to:'or',look:6500}],data:[{to:'hot',look:1600},{press:'[data-tool=heat]',look:2500}]}},
 plan:{url:'design.html#quick',ready:w=>!!$('.kits [data-kit]',w.document),
  done:(w,yes)=>until(w,()=>$('.kits[data-all]',w.document),yes),
  async show(w,h){for(let i=0;i<6;i++){const one=`.kits [data-kit="${i}"]`;if($(one,w.document)?.disabled)continue;if(!await press(w,h,one,1500))break;await until1(w,()=>$(one,w.document)?.disabled!==false);await nap(1100)}h.off();await until1(w,()=>$('.kits[data-all]',w.document))}},
 exam:{url:'exam.html#q=core-48',ready:w=>!!w.Frost608?.run&&!!$('[data-pick]',w.document),done:heard,
  async show(w,h){const r=w.Frost608?.run,id=r?.ids?.[r.s],q=w.ExamBank?.questions?.find(q=>q.id===id);if(q&&await press(w,h,`[data-pick="${q.c}"]`)){await nap(900);h.off()}}},
 class:{url:'class.html#sample',ready:w=>!!$('.clsBar',w.document),
  enter(w){$('.clsBar',w.document)?.scrollIntoView({block:'start'})},
  done:(w,yes)=>until(w,()=>/^#student=/.test(w.location.hash),yes),
  async show(w,h){const b=await wait(w,()=>$$('.need .nm,[data-who]',w.document).find(b=>shown(b)&&b.dataset.who));if(!b)return;b.scrollIntoView({block:'center'});await nap(300);await h.on(b);await h.press();b.click();await until1(w,()=>$('.one',w.document));await nap(350);h.off();$('.one',w.document)?.scrollIntoView({block:'start'})}},
 course:{url:'class.html#sample',same:'class',ready:w=>!!$('.clsBar,.one',w.document),
  async enter(w){if(/^#student=/.test(w.location.hash)){w.location.hash='';await nap(250)}const b=await wait(w,'[data-do=course]');b?.scrollIntoView({block:'center'});await nap(300);b?.click()},
  leave(w){$('dialog[open]',w.document)?.close()},
  done:(w,yes)=>until(w,()=>$('dialog[open] details[name=school][open]',w.document),yes),
  async show(w,h){const b=await press(w,h,'dialog[open] details[name=school] summary');await nap(300);b?.parentNode.scrollIntoView({block:'start'});await nap(600);h.off()}}};
const stops=list.map(li=>{const id=li.dataset.stop,p=s=>$(s,li)?.innerHTML||'';return{id,place:li.dataset.place,li,where:p('.place'),title:p('h3'),say:p('.say'),ask:p('.try'),...STOPS[id]}}),end=$('[data-end]');

/* ---------- the stage and the bar ---------- */
const icon=d=>`<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false"><path d="${d}" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`,PLAY='M8 5.5v13l10-6.5z',PAUSE='M8.5 6v12M15.5 6v12';
const run=el('section','tourRun');run.hidden=true;run.setAttribute('aria-label',T('Five-minute tour'));
run.innerHTML=`<div class="tourBar">
 <ol class="tourPipe">${stops.map((s,i)=>`<li><button type="button" data-to="${i}"><span class="sr">${T('Stop {n}: {name}',{n:i+1,name:s.title})}</span></button></li>`).join('')}</ol>
 <div class="tourOver" role="group" hidden></div>
 <div class="tourSay"><p class="nth"></p><h2 tabindex="-1"></h2><p class="say"></p></div>
 <div class="tourTry"><p></p><button type="button" data-do="show">${T('Show me')}</button></div>
 <div class="tourKeys"><button type="button" data-do="run"></button><button type="button" data-do="back">${T('Back')}</button><button type="button" class="next" data-do="next">${T('Next')}</button></div>
 <button type="button" class="tourOut" data-do="leave" title="${T('Leave the tour')}">${icon('M6 6l12 12M18 6L6 18')}<span class="sr">${T('Leave the tour')}</span></button>
</div>
<div class="tourStage"><div class="tourCard" aria-hidden="true"><p class="nth"></p><p class="big"></p><p class="load" hidden>${T('Opening the page')}</p></div><div class="tourPage"></div><div class="tourHand" aria-hidden="true" hidden><svg viewBox="0 0 34 40" width="34" height="40"><path d="M7 3l20 19.5-9.3.6 5.2 11-4.6 2.1-5.1-11.1L7 31.600z" fill="#fff" stroke="#07131c" stroke-width="2.4" stroke-linejoin="round"/></svg></div></div>
<p class="sr" aria-live="polite" data-live></p>`;
document.body.append(run);
const bar=$('.tourBar',run),stage=$('.tourStage',run),card=$('.tourCard',run),page=$('.tourPage',run),over=$('.tourOver',run),live=$('[data-live]',run),handEl=$('.tourHand',run),key=k=>$(`[data-do=${k}]`,run);

/* ---------- the town: behind the title, and between the stops ---------- */
const sky=$('[data-sky]'),townBox=el('div','tourTown');townBox.setAttribute('aria-hidden','true');townBox.inert=true;townBox.append(...sky.childNodes);sky.append(townBox);
let town=null;const still=$('img',townBox);
const SPOT={trade:T('The trade school'),service:T('The contractor’s shop'),fault:T('A house that will not cool'),mine:T('The gold mine'),hospital:T('The hospital'),data:T('The data center'),library:T('The library')};
/** Can this device and this line carry the living town without being asked? The menu asks the same. */
const strong=()=>{const n=navigator.connection||{};return!n.saveData&&!/2g|3g/.test(n.effectiveType||'')&&(navigator.hardwareConcurrency||4)>=4&&(navigator.deviceMemory||4)>=4};
function openTown(){if(town||!window.City)return;try{town=City.show(townBox,{places:[],still,calm:less.matches,wait:!strong(),words:{places:SPOT}})}catch(e){console.warn(e)}}
/** Only one town lives at a time. The menu shows it too, so it is lent while the menu is open. */
document.addEventListener('menu:open',()=>{if(run.hidden){town?.stop();town=null}});document.addEventListener('menu:close',()=>{if(run.hidden)setTimeout(openTown,0)});
const small=()=>stage.clientWidth<760||stage.clientHeight<420;
/** The picture of the town leans in to a place. For a computer without the living one. */
function lean(place){const p=place&&!town?.town&&town?.spot?.(place),s=small()?1.7:2.1,to=(v,at)=>Math.max(1-s,Math.min(0,at-s*v))*100;still.style.transform=p?`translate(${to(p[0],small()?.5:.62).toFixed(2)}%,${to(p[1],.42).toFixed(2)}%) scale(${s})`:''}
/** Go there. Gives back a promise that is kept when the camera has arrived. */
async function flyTo(place,ms=1900){
 const t=town?.town,was=townBox.dataset.at;townBox.dataset.at=place||'';if(was===(place||'')&&place)return;
 if(!t){lean(null);lean(place);await nap(calm()?0:Math.min(ms,1500));return}
 still.style.transform='';t.look(place,{small:small(),...(small()?{up:.12}:{})},calm()?0:ms);await nap(calm()?60:ms+80)}
/* The living town may come while the tour is on its way: then it goes to where the tour is. */
townBox.addEventListener('city:live',()=>{still.style.transform='';const at1=townBox.dataset.at;if(at1&&!run.hidden)town?.town?.look(at1,{small:small()},0)});

/* ---------- the hand ---------- */
const hand={
 x:null,y:null,
 async to(x,y){
  const W=stage.clientWidth,H=stage.clientHeight;x=Math.max(4,Math.min(W-14,x));y=Math.max(4,Math.min(H-18,y));if(this.x===null||handEl.hidden){this.x=W*.62;this.y=H*.9;handEl.hidden=false;handEl.style.transition='none';this.put();handEl.getBoundingClientRect();handEl.style.transition=''}
  const far=Math.hypot(x-this.x,y-this.y),ms=calm()?0:Math.min(1500,520+far*1.05);handEl.style.transitionDuration=ms+'ms';this.x=x;this.y=y;this.put();await nap(ms+120)},
 put(){handEl.style.transform=`translate(${(this.x-7).toFixed(1)}px,${(this.y-3).toFixed(1)}px)`},
 async press(){handEl.classList.remove('tap');void handEl.offsetWidth;handEl.classList.add('tap');await nap(260)},
 off(){handEl.hidden=true;this.x=null},
 /** Onto a button of the page. */
 on(e){const r=e.getBoundingClientRect();return this.to(r.left+Math.min(r.width*.5,r.width-16),r.top+r.height*.58)},
 /** Where a thing of the machine shows on the screen, as the camera stands now. */
 spot(w,o){const r=w.Rig.current.rig,V=r.THREE.Vector3,p=(o.isVector3?o.clone():o.getWorldPosition(new V)).project(r.cam),c=r.canvas.getBoundingClientRect();return[c.left+(p.x+1)/2*c.width,c.top+(1-p.y)/2*c.height]},
 /** The same inside a building, where the camera is the eye of the person who walks. */
 ahead(walk,p){
  const e=walk.eye,c=walk.el.getBoundingClientRect(),x=p[0]-e.x,y=p[1]-e.y,z=p[2]-e.z,a=Math.cos(e.yaw),b=Math.sin(e.yaw),s=Math.cos(e.pitch),q=Math.sin(e.pitch),far=b*x+a*z,deep=q*y-s*far,t=Math.tan(e.fov*Math.PI/360);
  if(deep<=0)return[c.left+c.width/2,c.top+c.height/2];
  return[c.left+(1+(a*x-b*z)/deep/(t*c.width/c.height))/2*c.width,c.top+(1-(s*y+q*far)/deep/t)/2*c.height]},
 part(w,name){const r=w.Rig.current.rig;return this.spot(w,r.boxOf(name).getCenter(new r.THREE.Vector3()))},
 /** Take hold of something in the picture and carry it. The page hears the same as from a mouse, so it is the real thing that moves. */
 async drag(w,a,b){
  const c=w.Rig.current.rig.canvas,say=(type,x,y)=>c.dispatchEvent(new w.PointerEvent(type,{pointerId:91,pointerType:'mouse',isPrimary:true,button:type==='pointermove'?-1:0,buttons:type==='pointerup'?0:1,clientX:x,clientY:y,bubbles:true,cancelable:true}));
  await this.to(...a);await this.press();handEl.style.transition='none';say('pointerdown',...a);
  const ms=calm()?0:1700,t0=performance.now();
  for(;;){const k=ms?Math.min(1,(performance.now()-t0)/ms):1,e=k*k*(3-2*k);this.x=a[0]+(b[0]-a[0])*e;this.y=a[1]+(b[1]-a[1])*e-Math.sin(e*Math.PI)*24;this.put();say('pointermove',this.x,this.y);if(k>=1)break;await frame1()}
  say('pointerup',...b);handEl.style.transition=''}};

/* ---------- going through the stops ---------- */
let at=-1,turn=0,frame=null,running=false,did=false,helping=false,back=null;
const inside=()=>{try{const w=frame?.contentWindow;return w&&w.document&&w.location.href!=='about:blank'?w:null}catch{return null}};
const say=t=>{live.textContent='';setTimeout(()=>{live.textContent=t.replace(/<[^>]+>/g,' ').replace(/\s+/g,' ')},60)};
const nth=n=>T('Stop {n} of {all}',{n:n+1,all:stops.length});
function paint(){
 const s=stops[at],over1=at>=stops.length,on=run.classList.contains('on');run.classList.toggle('atEnd',over1);run.classList.toggle('did',did);
 $$('.tourPipe button',bar).forEach((b,i)=>{b.classList.toggle('past',i<at);i===at?b.setAttribute('aria-current','step'):b.removeAttribute('aria-current')});bar.style.setProperty('--gone',Math.max(0,Math.min(1,at/(stops.length-1||1))));
 $('.tourSay .nth',bar).textContent=over1?T('The end'):nth(at);$('.tourSay h2',bar).innerHTML=over1?T('That was the tour'):s.title;$('.tourSay .say',bar).innerHTML=over1?'':s.say;
 $('.tourTry p',bar).innerHTML=over1?'':did?T('That is it. Look around, or go on.'):s.ask;$('.tourTry',bar).hidden=over1;const can=!!s?.show&&!!inside()&&on;key('show').hidden=did;key('show').disabled=!can||helping;$('.tourTry',bar).classList.toggle('alone',!s?.show||on&&!inside());
 key('back').disabled=at<=0;key('next').textContent=over1?T('Start again'):at===stops.length-1?T('Finish'):T('Next');
 key('run').innerHTML=icon(running?PAUSE:PLAY)+`<span>${running?T('Pause'):T('Let it run')}</span>`;key('run').hidden=over1}
/** The buttons over the page, for a stop with more than one place to see. On a phone they stand in the bar. */
function ways(s){over.hidden=!s?.ways;over.setAttribute('aria-label',T('Pick a building'));if(s?.ways)over.innerHTML=s.ways.map(([k])=>`<button type="button" data-way="${k}" aria-pressed="${k===s.way}">${SPOT[k]}</button>`).join('')}
const add=u=>{if(FRAMES===null&&!RUSH)return u;const [a,h]=u.split('#'),q=[RUSH&&'rush',FRAMES!==null&&'rigq='+FRAMES].filter(Boolean).join('&');return a+(a.includes('?')?'&':'?')+q+(h===undefined?'':'#'+h)};
/** Put the page in the frame. A new frame each time: the old page and its 3D are gone at once, and the way back in the browser stays clean. */
function load(s,url){
 frame?.remove();frame=el('iframe');frame.name='frostline-demo';frame.title=T('The page itself: {name}',{name:s.where});frame.src=add(url);frame.dataset.got='';frame.addEventListener('load',()=>{if(frame)frame.dataset.got='1'});page.append(frame)}
/** Wait until the page can be seen. Not longer than half a minute: then it is shown as it is. */
async function ready(s,me){
 const t0=performance.now();let late=false;
 for(;;){
  if(me!==turn)return null;const w=inside(),f=frame;
  if(w){try{if(s.ready?s.ready(w):w.document.readyState==='complete')return w}catch(e){console.warn(e)}}else if(f?.dataset.got==='1')return null;
  const gone=performance.now()-t0;if(gone>3500&&!late){late=true;$('.load',card).hidden=false}if(gone>30000)return w;await new Promise(r=>setTimeout(r,80))}}
/** The page goes, the town comes: with the name of the place, and the camera on its way there. True when nothing else was pressed meanwhile. */
async function travel(me,place,name,o={}){
 const had=run.classList.contains('on');run.classList.remove('on','dim');$('.nth',card).textContent=nth(at);$('.big',card).innerHTML=name;$('.load',card).hidden=true;await nap(had?420:0);if(me!==turn)return false;
 frame?.remove();frame=null;town?.hold(false);card.classList.add('on');await flyTo(place,o.first?2300:1900);if(me!==turn)return false;run.classList.add('dim');return true}
/* Many pages put the keyboard on their first heading when they open. In here it stays on the bar until the visitor goes into the page, so that Enter on Next is always Next. */
let mine=null,theirs=false;run.addEventListener('focusin',e=>{if(!page.contains(e.target))mine=e.target});
const holdKeys=()=>{if(!theirs&&frame&&document.activeElement===frame)(mine?.isConnected&&!mine.disabled&&shown(mine)?mine:key('next')).focus({preventScroll:true})};
/** The page is there. */
function open(s,me){for(const t of [0,200,700,1600])setTimeout(()=>{if(me===turn)holdKeys()},t);card.classList.remove('on');run.classList.remove('dim');run.classList.add('on');ways(s);paint();setTimeout(()=>{if(me===turn&&at<stops.length)town?.hold(true)},700)}
async function go(n,o={}){
 n=Math.max(0,Math.min(stops.length,n));const me=++turn,was=stops[at],s=stops[n],w0=inside();try{was?.leave?.(w0)}catch{}
 let keep=false;try{keep=!!s&&!!was&&s!==was&&s.same===was.id&&!!w0&&run.classList.contains('on')&&(!s.stay||s.stay(w0))}catch{}
 at=n;did=helping=theirs=false;hand.off();if(!keep)ways(null);history.replaceState(null,'',location.pathname+location.search+(s?'#'+s.id:'#end'));paint();say(s?`${nth(n)}. ${s.title}. ${s.say} ${s.ask}`:$('h2',end).textContent);
 const began=performance.now();
 if(!s){run.classList.remove('on','dim');card.classList.remove('on');await nap(420);if(me!==turn)return;frame?.remove();frame=null;town?.hold(false);finish(true);flyTo(null,2600);return}
 finish(false);if(!keep){s.way=s.ways?.[0][0];if(!await travel(me,s.place,s.where,o))return;load(s,s.url)}
 const w=await ready(s,me);if(me!==turn)return;
 if(w){if(keep){helping=true;paint()}else run.classList.add('near');try{await s.enter?.(w,hand)}catch(e){console.warn(e)}helping=false;run.classList.remove('near');if(me!==turn)return;listen(s,w,me)}
 open(s,me);prefetch(n+1);if(running)auto(s,w,me,began)}
/** Hear when the visitor does the step, and when they take over from the tour that runs by itself. */
function listen(s,w,me){
 try{s.done?.(w,()=>{if(me!==turn||did||helping)return;did=true;paint();if(!running)say(T('That is it. Look around, or go on.'))});
  for(const t of ['pointerdown','keydown'])w.addEventListener(t,e=>{if(e.isTrusted)theirs=true;if(e.isTrusted&&running&&me===turn)pause(T('You took over. Press “{run}” to go on.',{run:T('Let it run')}))},true);
  if(!w.tourKeys){w.tourKeys=1;w.addEventListener('keydown',e=>{
   if(e.altKey||e.ctrlKey||e.metaKey)return;if(/^Page(Down|Up)$/.test(e.key)&&!/^(TEXTAREA|SELECT)$/.test(e.target.tagName)){e.preventDefault();clicker(e.key)}
   else if(e.key==='Escape'&&!e.defaultPrevented&&!w.document.querySelector('dialog[open]'))key('next').focus()})}}catch{}}
/** The tour goes by itself: time to read, the hand does the step, time to look, and on. */
async function auto(s,w,me,began){
 const on=()=>me===turn&&running,read=1200+words(s.title+' '+s.say)*230;await nap(Math.max(1800,read-(performance.now()-began)));if(!on())return;
 if(w&&s.show&&!did){await help(s,w);if(!on())return;did=true;paint()}
 await nap(s.look||6500);if(!on())return;hand.off();go(at+1)}
/** The hand does the step. */
async function help(s,w){helping=true;paint();try{await s.show(w,hand)}catch(e){console.warn(e)}helping=false}
function pause(why){if(!running)return;running=false;paint();say(why||T('Paused'))}
function play(){if(at>=stops.length)return;running=true;paint();const s=stops[at],w=inside(),me=++turn;if(!run.classList.contains('on')){const n=at;at=-1;go(n);return}if(w)listen(s,w,me);auto(s,w,me,performance.now()-6000)}
/** Have the next page's files at hand before anyone presses Next. */
const got=new Set;
function prefetch(n){const s=stops[n];if(!s||RUSH||got.has(s.url)||navigator.connection?.saveData||location.protocol==='file:')return;got.add(s.url);const l=el('link');l.rel='prefetch';l.href=s.url.split('#')[0];document.head.append(l)}

/* ---------- the end: the whole town again, and what it takes to start ---------- */
let endAt=null;
function finish(on){
 if(on){running=false;if(endAt)return;endAt=document.createComment('end');end.before(endAt);stage.append(end);end.classList.add('on');const h=$('h2',end);h.tabIndex=-1;paint();setTimeout(()=>h.focus({preventScroll:true}),60)}
 else if(endAt){endAt.replaceWith(end);endAt=null;end.classList.remove('on')}}

/* ---------- in and out ---------- */
const rest=()=>[...document.body.children].filter(e=>e!==run&&!/^(SCRIPT|STYLE|LINK)$/.test(e.tagName));
async function start(n=0,auto1=false){
 if(!run.hidden){running=auto1||running;return go(n)}
 back=document.activeElement;stage.prepend(townBox);run.hidden=false;document.documentElement.classList.add('touring');for(const e of rest())e.inert=true;running=auto1;
 /* The words are there before the town is. */
 at=n;paint();at=-1;$('.nth',card).textContent=nth(n);$('.big',card).innerHTML=stops[n]?.where||'';card.classList.add('on');$('.tourSay h2',bar).focus({preventScroll:true});
 openTown();const me=++turn;if(town&&!town.town&&!town.why&&!calm())await Promise.race([town.ready,nap(3500)]);if(me===turn)go(n,{first:true})}
function leave(){
 turn++;running=false;hand.off();finish(false);frame?.remove();frame=null;run.hidden=true;run.classList.remove('on','dim','did','atEnd');card.classList.remove('on');sky.append(townBox);delete townBox.dataset.at;still.style.transform='';town?.hold(false);town?.town?.look(null,{small:small()},0);
 document.documentElement.classList.remove('touring');for(const e of rest())e.inert=false;history.replaceState(null,'',location.pathname+location.search);at=-1;(back?.isConnected&&back!==document.body?back:$('[data-go]'))?.focus({preventScroll:true})}
run.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;const d=b.dataset;
 if(d.to!==undefined){running=false;go(+d.to)}
 else if(d.way){const s=stops[at],w=s.ways.find(x=>x[0]===d.way);if(w&&s.way!==d.way)change(s,w)}
 else if(d.do==='next'){if(at>=stops.length){running=false;go(0)}else go(at+1)}
 else if(d.do==='back')go(at-1);
 else if(d.do==='run')running?pause():play();
 else if(d.do==='show')showIt();
 else if(d.do==='leave')leave()});
/** Another building at the same stop. */
async function change(s,[k,url]){const me=++turn;running=false;s.way=k;did=helping=theirs=false;ways(s);hand.off();if(!await travel(me,k,SPOT[k]))return;load(s,url);const w=await ready(s,me);if(me!==turn)return;if(w)listen(s,w,me);open(s,me)}
async function showIt(){const s=stops[at],w=inside(),me=turn;if(!s?.show||!w||helping)return;await help(s,w);if(me!==turn)return;did=true;paint();key('next').focus({preventScroll:true});setTimeout(()=>{if(me===turn)hand.off()},1500)}
const clicker=k=>{if(k==='PageDown'||k==='ArrowRight'){if(at<stops.length)go(at+1)}else if(at>0)go(at-1)};
run.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();leave()}else if(!e.altKey&&!e.ctrlKey&&!e.metaKey&&/^(Page(Down|Up)|Arrow(Left|Right))$/.test(e.key)){e.preventDefault();clicker(e.key)}});
for(const b of $$('[data-keys]',main))b.hidden=false;
main.addEventListener('click',e=>{
 const b=e.target.closest('[data-go]');if(b){start(0,b.dataset.go==='run');return}
 const a=e.target.closest('.tourStops .go a');if(a&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&!e.button){e.preventDefault();start(list.indexOf(a.closest('li')))}});
for(const a of $$('.tourStops .go a',main))a.textContent=T('Start here');
addEventListener('pagehide',()=>{frame?.remove();frame=null});
window.Tour={start,go,leave,stops,hand,get at(){return at},get on(){return run.classList.contains('on')},get did(){return did},get running(){return running},get page(){return inside()},get town(){return town},show:showIt,play,pause};
const h=location.hash.slice(1),i=stops.findIndex(s=>s.id===h);if(h==='run')start(0,true);else if(i>=0)start(i);
/* The town behind the title comes when the page itself is there. */
else{const idle=window.requestIdleCallback||(f=>setTimeout(f,300)),begin=()=>idle(()=>openTown(),{timeout:2000});document.readyState==='complete'?begin():addEventListener('load',begin)}
})();
