/* The menu: the bar on every page and the panel that opens under it.
   make_site.py writes the bar as plain links, so it works before this file runs and without it. This file lights the pipe on the bar, says where "Keep going" goes, and opens the panel.

   Four ways in, by what a person came to do, and the whole site:
     learn   the lessons on a copper main with six risers. Every stop is a sight glass: a green dot is done, bubbles mean a weak spot, an empty glass is still to come
     pass    the four sections of the 608 exam on four gauges
     teach   the five jobs of a class
     build   the buildings, the walks and the labs
     site    the town, then every page there is

   What is in it: src/menu.json, through menu.data.js. How it looks: menu.css (the bar) and menu.panel.css (the panel).
   What the student did is only read, through Record, Tally and Catalog. Nothing here writes to it.

   Menu.open('learn',opener)  Menu.close()   opener gets the focus back
   Menu.here()                {h,t,way,n,all,step,of}: the page they are on, down to the step of a lesson
   <a data-mn-go href="...">  a button on a page that offers the same as "Keep going" on the bar. menu.js writes its words and its address
   Menu.go()                  {h,t,step,of,why}: what "Keep going" opens. The exact place they stopped, or the next lesson
   Menu.town(box,still)       a promise of the town in a box of a page: {stop(), back(), at}. The menu borrows it while it is open. Menu.city is the one that lives now
   Menu.cover(who,on)         puts the page out of sight and out of reach, for the menu ('menu') and the search ('find')
   menu:open and menu:close on document tell the others (detail.view). find.js draws the search: Find.open(opener,text). city.js draws the town: City.show(box,o). */
(function(){
'use strict';
/** The one warning, in the same words everywhere: see make_site.py and tests/warning.js. */
const WARN='Practice here, not on a real machine. A real unit can shock, burn, poison or suffocate you, even switched off. Do not open one without training and a supervisor with you. If you are not trained, call a licensed technician.';
const bar=document.querySelector('[data-menu]');if(!bar||window.Menu)return;
const ROOT=new URL('.',document.currentScript.src).href,url=h=>ROOT+h;
const R=window.Record,T=(t,s)=>window.T?window.T(t,s):s?t.replace(/\{([a-z]\w*)\}/gi,(m,k)=>k in s?s[k]:m):t,esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)],slim=matchMedia('(max-width:47.5em)'),calm=matchMedia('(prefers-reduced-motion:reduce)');
const HERE=bar.dataset.h,PATH=bar.dataset.path.split(' '),lesson=/^course\/([\w-]+)\.html$/.exec(HERE)?.[1]||'',D=()=>window.MenuData;
let step=-1,host=null,panel=null,view='',opener=null,ready=null;
/** What has the focus, also inside the panel. The panel is drawn in a shadow root, so no page's style rules reach in. */
const focus=()=>{let a=document.activeElement;while(a?.shadowRoot?.activeElement)a=a.shadowRoot.activeElement;return a};

/* ---------- what they did ---------- */
const tries=q=>{try{return R?R.tries(q):[]}catch{return[]}};
/** What they left open. A walk through a building whose every stop they have seen is not waiting for anybody. */
const opened=()=>tries().filter(t=>t.open&&t.kind!=='other'&&!t.place?.whole);
const finished=()=>new Set(tries().filter(t=>/^(lesson|check)$/.test(t.kind)&&!t.open&&!t.left).map(t=>t.ref));
/** An open try as a place to go back to, down to the step, the building or the room. */
function place(t){
 const d=D(),p=d?.pages[`course/${t.ref}.html`],at=Number.isInteger(t.place?.step)?t.place.step:t.items.length;
 if(t.kind==='lesson')return{h:`course/${t.ref}.html${p?.s?.[at]?'#'+p.s[at]:''}`,t:p?p.t:t.title||t.ref,b:p?.b,step:at+1,of:t.of,ref:t.ref,try:t};
 if(t.kind==='walk'){const stop=t.place?.stop||/^walk\/[\w-]+\/([\w-]+)$/.exec(t.items.at(-1)?.id||'')?.[1],w=d?.pages[Object.keys(d.pages).find(h=>h.startsWith('system.html#'+t.ref)&&/inside=/.test(h))];
  return{h:`system.html#${t.ref}?inside=${/^[\w-]{1,40}$/.test(stop)?stop:1}`,t:w?.t||t.title||t.ref,try:t}}
 return{h:window.Tally&&window.Catalog?Tally.on(t):{bench:'bench.html#'+t.ref.replace(/^bench-/,''),exam:'exam.html',mock:'exam.html#exam',fault:t.place?.call>0?'faults.html?call='+Math.round(t.place.call):'faults.html',lab:'design.html#'+t.ref,sim:'simulator.html#'+(t.ref==='questions'?'exam':t.ref==='checks'?'inside':'calls')}[t.kind]||'report.html',
  t:window.Tally&&window.Catalog&&t.ref!=='call'?Tally.full(t.kind+'/'+t.ref):t.title||t.ref,step:t.items.length&&t.of&&(!window.Tally||Tally.keeps(t))?Math.min(t.items.length+1,t.of):0,of:t.of,ask:/^(exam|mock)$/.test(t.kind),try:t}}
/** The walks have no questions, apart from the hospital, so the record knows nothing of them. The last stop is kept next to it, from the first move on. My record erases it with the rest. */
const WALK='frostline-walk-1',walked=()=>{try{const w=JSON.parse(localStorage.getItem(WALK));return w&&/^[\w-]{1,20}$/.test(w.at)&&/^[\w-]{1,40}$/.test(w.stop)&&Array.isArray(w.seen)?w:null}catch{return null}};
if(HERE==='system.html'){let was='';const stop=()=>!document.hidden&&window.Inside?.inside&&/^#([\w-]+)\?(?:.*&)?inside=([\w-]+)/.exec(location.hash);setInterval(()=>{
 const m=stop();if(!m){if(!document.hidden)was='';return}const now=m[1]+' '+m[2];if(now===was)return;const [at,from]=was.split(' ');was=now;if(at!==m[1]||/^\d/.test(m[2]))return;   // the room they came in by is where they start, not a place they got to
 const old=walked();let all=[];try{all=Inside.places(at).map(p=>p[0])}catch{}
 const seen=[...new Set([...old?.at===at?old.seen:[],/^\d/.test(from)?all[0]:from,m[2]])].filter(Boolean);
 try{localStorage.setItem(WALK,JSON.stringify({at,stop:m[2],seen,whole:all.length>0&&seen.length>=all.length,t:Date.now()}))}catch{}},700)}
/** The lesson after this one that is not done yet. At the end of the path it starts again at the front. */
const after=slug=>{const done=finished(),i=PATH.indexOf(slug);return[...PATH.slice(i+1),...PATH.slice(0,Math.max(0,i))].find(s=>!done.has(s))};
const last=()=>tries().filter(t=>/^(lesson|check)$/.test(t.kind)&&PATH.includes(t.ref)).pop()?.ref||'';
/** The lists a teacher gave, kept by My record (report.js). The one that is due first and has work left, with the next thing on it. A list that was due more than two weeks ago does not call any more. */
const lists=()=>{try{const l=JSON.parse(localStorage.getItem('frostline-lists-1'));return Array.isArray(l)?l.filter(x=>typeof x==='string'):[]}catch{return[]}};
function given(){
 if(!window.Tally||!window.Catalog)return null;const all=Tally.list.all(lists(),tries()),l=all.find(l=>l.left.length&&(!l.due||Date.now()-Tally.list.due(l.due)<12096e5));if(!l)return null;
 const s=l.left.find(s=>s.thing.h&&s.thing.h.split(/[#?]/)[0]!==HERE)||null,open=s?.open&&tries().filter(t=>t.open&&t.kind+'/'+t.ref===s.key).pop();
 return{...l,next:s&&{...(open?place(open):{h:s.thing.h}),t:D()?.pages[s.thing.h]?.t||Tally.full(s.key),b:D()?.pages[s.thing.h]?.b,due:l.due,why:'list'}}}
/** The day something is due, short enough for the bar: "Due Friday" within the week, "Due Jan 15" after it. */
function due(d){
 if(!d)return T('From your teacher');const end=Tally.list.due(d),days=Math.floor((end-Date.now())/864e5),say=o=>new Date(end).toLocaleDateString(document.documentElement.lang||'en-US',o),on=say(days<6?{weekday:'long'}:{month:'short',day:'numeric'});
 return days<0?T('Was due {d}',{d:say({month:'short',day:'numeric'})}):!days?T('Due today'):T('Due {d}',{d:on})}
/** Does the exact address need the two files with the names of everything? A lesson does not. A place in the exam, on the bench or on a teacher's list does. */
const rough=()=>!(window.Tally&&window.Catalog)&&(lists().length>0||!/^(lesson|walk)?$/.test(opened().pop()?.kind||''));
/** What "Keep going" opens: the place they stopped, then the next thing on a teacher's list, then the lesson after the last one they worked on. On the page they stopped on, it is what comes next. A walk without an answer in it waits behind the teacher's list. My record goes by the same order. */
function go(){
 let open=opened().pop();const w=walked();if(w&&!w.whole&&(!open||w.t>(R?.when?.(open)||open.start||0)))open={kind:'walk',ref:w.at,title:'',items:[],place:{stop:w.stop}};
 const at=open&&place(open),back=at&&at.h.split(/[#?]/)[0]!==HERE?{...at,why:'back'}:null,task=back&&!(open.kind==='walk'&&!open.items.length)?null:given()?.next;
 if(task)return task;if(back)return back;
 const next=after(lesson||last());
 if(!next)return{h:'exam.html#exam',t:'Mock exam',why:'test'};
 const p=D()?.pages[`course/${next}.html`];return{h:`course/${next}.html`,t:p?.t||'',b:p?.b,n:PATH.indexOf(next)+1,ref:next,why:!lesson&&!tries().length?'start':'next'}}
/** The line in the list for the place they are in. A building, a walk, a job on the bench and a part of the exam have lines of their own. */
const lies=()=>{const p=D()?.pages||{},h=location.hash,a=HERE+'#'+h.slice(1).split('?')[0],walk=/inside=/;return[HERE+h,...h?Object.keys(p).filter(k=>k.split('?')[0]===a&&walk.test(k)===walk.test(h)):[],HERE].find(k=>p[k])||HERE};
/** What "Keep going" is called: short on a button and on the town, and the longer line over a title. The search says the same. */
const call=(to,n)=>to.why==='list'?due(to.due):to.why==='back'?n&&to.of&&to.step?to.ask?T('Keep going, question {n}',{n:to.step}):T('Keep going, step {n}',{n:to.step}):T('Keep going'):to.why==='start'?T('Start here'):to.why==='test'?T('All lessons done'):T('Next lesson');
const why=to=>to.why==='list'?to.due?T('From your teacher. {due}',{due:due(to.due)}):due():to.why==='back'?T('Pick up where you stopped'):to.why==='test'?T('All {n} lessons are done',{n:PATH.length}):call(to);
function here(){
 const d=D(),is=lies(),p=d?.pages[is],s=lesson&&(step>=0?step:tries({kind:'lesson',ref:lesson}).filter(t=>t.open).pop()?.place?.step??0);
 return{h:is,t:p?.t||$('.mnAt b',bar)?.textContent||'',way:bar.dataset.way,n:PATH.indexOf(lesson)+1,all:PATH.length,step:lesson?s+1:0,of:p?.n||0}}

/* ---------- the bar ---------- */
const mix=(a,b,f)=>'#'+[1,3,5].map(i=>Math.round(parseInt(a.slice(i,i+2),16)*(1-f)+parseInt(b.slice(i,i+2),16)*f).toString(16).padStart(2,'0')).join('');
const HOT=['#ff8f78','#ffc759','#cdeefa','#55eafa','#2a9fc0'],AT=[0,.3,.5,.78,1];
/** The color of the pipe at a place along it, from hot to cold. */
const heat=f=>{let i=0;while(i<3&&f>AT[i+1])i++;return mix(HOT[i],HOT[i+1],Math.min(1,Math.max(0,(f-AT[i])/(AT[i+1]-AT[i]))))};
function paint(){
 const done=finished(),n=PATH.length,cut=[],at=here(),to=go(),btn=$('.mnGo',bar),pct=x=>(100*x/n).toFixed(2)+'%';
 PATH.forEach((s,i)=>{if(done.has(s)||s===lesson){const end=done.has(s)?1:Math.min(1,(at.step-1)/(at.of||13));if(end>0)cut.push(`transparent ${pct(i)},${heat(i/n)} ${pct(i)},${heat((i+end)/n)} ${pct(i+end)},transparent ${pct(i+end)}`)}});
 const pipe=$('.mnPipe',bar);cut.length?pipe.style.setProperty('--mn-lit',`linear-gradient(90deg,${cut.join()}) 0 50%/100% 3px no-repeat`):pipe.style.removeProperty('--mn-lit');
 if(lesson)pipe.style.setProperty('--mn-at',`max(9px,${pct(PATH.indexOf(lesson)+(at.step-1)/(at.of||13)+.02)})`);
 if(btn){btn.href=url(to.h);const [k,v]=[$('small',btn),$('b',btn)];
  k.textContent=call(to,1);
  v.textContent=T(to.b||to.t)||T('Lesson {n} of {all}',{n:to.n,all:n});btn.title=to.t?`${k.textContent}: ${T(to.t)}`:'';
  for(const a of $$('[data-mn-go]')){a.href=btn.href;if(to.why!=='start')a.textContent=to.why==='test'?v.textContent:call(to)+': '+(T(to.t)||v.textContent)}}   // a button on the page that offers the same
 const small=$('.mnAt small',bar);if(small&&lesson&&at.of)small.textContent=T('Lesson {n} of {all}, step {s} of {of}',{n:at.n,all:at.all,s:at.step,of:at.of})}
let soon=0;const later=()=>{cancelAnimationFrame(soon);soon=requestAnimationFrame(paint)};
paint();document.documentElement.classList.remove('mnWait');R?.on('change',later);R?.on('end',later);R?.on('answer',later);
document.addEventListener('play:step',e=>{if(Number.isInteger(e.detail?.step)){step=e.detail.step;later()}});

/* ---------- on a phone the bar steps aside when you read down, and comes back when you go up. It never pushes the page. ---------- */
const play=document.querySelector('.play[data-play]');   // a lesson comes up under the bar by less than the bar is tall
let was=0,up=0,tall=0;addEventListener('scroll',()=>{
 const y=Math.max(0,scrollY),d=y-was;was=y;if(!slim.matches||view)return;
 // A card above that gets shorter or taller moves the page by as much, to keep the reader's place. Nobody scrolled, so the bar stays as it is.
 const now=document.documentElement.scrollHeight,by=now-(tall||now);tall=now;if(y>=60&&by*d>0&&Math.abs(d)<=Math.abs(by)+2)return;
 up=d<0?up-d:0;
 if(y<(play?24:60)||up>44)bar.classList.remove('mnAway');else if(d>4&&!bar.contains(document.activeElement))bar.classList.add('mnAway')},{passive:true});
bar.addEventListener('focusin',()=>bar.classList.remove('mnAway'));

/* ---------- everything the panel needs, brought in the first time somebody reaches for it ---------- */
const got={},bring=name=>got[name]||(got[name]=new Promise((ok,no)=>{
 const e=document.createElement('script');e.src=url(name);e.async=false;e.onload=()=>ok(true);e.onerror=()=>{delete got[name];e.remove();no(new Error(name))};document.head.append(e)}));
/** The panel, still empty, with its own styles. It stands right behind the bar, so Tab goes from one into the other. */
const make=()=>new Promise((ok,no)=>{
 host?.remove();host=document.createElement('div');host.id='mn-panel';host.style.cssText='all:initial;display:contents';const root=host.attachShadow({mode:'open'}),css=document.createElement('link');css.rel='stylesheet';css.href=url('menu.panel.css');css.onload=()=>ok(true);css.onerror=()=>no(new Error('menu.panel.css'));
 panel=document.createElement('div');panel.className='mnPanel';panel.setAttribute('role','region');panel.hidden=true;panel.addEventListener('click',press);panel.addEventListener('pointerover',peek);panel.addEventListener('focusin',peek);panel.addEventListener('pointerleave',()=>back());
 root.append(css,panel);bar.parentNode===document.body?bar.after(host):document.body.prepend(host)});
const words=()=>window.MenuData?Promise.resolve(true):bring('menu.data.js');
const all=()=>ready||(ready=Promise.all([make(),words(),window.Catalog||bring('catalog.data.js'),window.Tally||bring('tally.js')]).then(()=>D().has.skills&&!window.Skills?bring('skills.data.js').catch(()=>{}):0).then(()=>{later();return true}).catch(e=>{ready=null;throw e}));
const idle=window.requestIdleCallback||(f=>setTimeout(f,400)),names=()=>Promise.all([words(),window.Catalog||bring('catalog.data.js'),window.Tally||bring('tally.js')]).then(later),rest=()=>idle(()=>words().then(()=>{later();if(D().has.find)bring('find.js').catch(()=>{});if(rough())names().catch(()=>{})}).catch(()=>{}),{timeout:3000});   // the search is there before somebody asks: a phone only shows its keyboard when it opens inside the tap itself, and a quick typer waits for nothing
document.readyState==='complete'?rest():addEventListener('load',rest,{once:true});
for(const k of ['pointerenter','focusin','touchstart'])bar.addEventListener(k,()=>{all().catch(()=>{})},{once:true,passive:true});

/* ---------- small pieces ---------- */
const tag=t=>t.toLowerCase().replace(/[^a-z0-9]+/g,'-');
const I={map:'M3 6.5 9 4l6 2.5L21 4v13.5L15 20l-6-2.5L3 20zM9 4v13.5M15 6.5V20',book:'M12 6.5C10 5 7 4.6 3.5 4.8v13.4C7 18 10 18.4 12 20c2-1.6 5-2 8.5-1.8V4.8C17 4.6 14 5 12 6.5zM12 6.5V20',gauge:'M4.2 17a9 9 0 1 1 15.6 0M12 13l4-5M12 13h.01',board:'M3 4h18v12H3zM12 16v4M8 20h8M7 8h6M7 11.5h9',tower:'M4 21V9l6-3v15M10 21V3l10 4v14M2.5 21h19M13.5 9.5h3M13.5 13h3M13.5 16.5h3',
 home:'M4 11.5 12 4.5l8 7M6 10v9.5h4.500v-6h3v6H18V10',go:'M4 12h15M13 6l6 6-6 6',find:'M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13M15.5 15.5l5 5',record:'M6 3h9l4 4v14H6zM9 12h7M9 16h7M9 8h3',close:'M5 5l14 14M19 5 5 19',lines:'M4 7h16M4 12h16M4 17h16',tool:'M14.5 6.5a4 4 0 0 1 5.3-3l-2.6 2.7 1.5 1.6L21.3 5a4 4 0 0 1-5.4 5L8 18a2.1 2.1 0 0 1-3-3z',walk:'M13 4.5h.01M9 21l2.5-6-2-2.5 1-5 3 1.5 2.5 2.5M9.5 12.5 7 11.5l1.5-3.5 2.5-.8M11.5 15l3 2 1 4',plan:'M4 20V5l15 15zM8 16v-2.5l2.5 2.5z',sound:'M4 9v6h4l5 4V5L8 9zM16.5 8.5a5 5 0 0 1 0 7',off:'M4 9v6h4l5 4V5L8 9zM16.5 9.5l5 5M21.5 9.5l-5 5'};
const ic=(k,s=20)=>`<svg class="mnI" viewBox="0 0 24 24" width="${s}" height="${s}" aria-hidden="true" focusable="false"><path d="${I[k]}"/></svg>`;
const link=(h,inside,o={})=>`<a href="${esc(url(h))}"${o.c?` class="${o.c}"`:''}${o.x||''}>${inside}</a>`;
const thumb=p=>{const f=p?.p||'';return f?`<img src="${esc(url(f.replace(/^(assets|studio\/pics)\//,'assets/small/').replace(/\/(play\/)?([^/]+)$/,'/$2')))}" data-full="${esc(url(f))}" alt="" width="240" height="150" loading="lazy" decoding="async">`:''};
/** How far they are with one page: done, open or nothing, and the part of it that is done. */
function state(p){
 const r=p?.r;if(!r)return{};const whole=!/[/.-]$/.test(r),mine=tries().filter(t=>{const k=t.kind+'/'+t.ref;return whole?k===r||r.startsWith('lesson/')&&k===r.replace('lesson/','check/'):k.startsWith(r)}),ok=mine.filter(t=>!t.open&&!t.left||t.place?.whole);
 if(whole)return{done:ok.length>0,open:mine.some(t=>t.open),n:mine.length};
 const keys=Object.keys(window.Catalog||{}).filter(k=>k.startsWith(r)&&!Catalog[k].r),got=new Set(ok.map(t=>t.kind+'/'+t.ref)).size;return{done:keys.length>0&&got>=keys.length,open:mine.length>0,got,all:keys.length,n:mine.length}}
const sentence=(p,s=state(p))=>s.done?T('Done'):s.got?T('{n} of {all} done',{n:s.got,all:s.all}):s.open?T('Started'):'';
const facts=p=>p?.n&&p.m?T('{n} steps, about {m} min',{n:p.n,m:p.m}):p?.m?T('About {m} min',{m:p.m}):p?.n?T('{n} questions',{n:p.n}):'';
const button=(h,say,quiet)=>link(h,esc(say),{c:'mnBtn'+(quiet?' quiet':'')});
/** "Keep going" on the very page they are on: the menu goes away and they are back in it. */
const stay=()=>`<a class="mnBtn" href="${esc(location.href)}" data-do="stay">${esc(T('Keep going'))}</a>`;

/* ---------- the picture behind the panel ---------- */
const seen=new Map;let shown='';
function scene(p){
 const box=panel&&$('.mnScene',panel);if(!box||!p)return;const f=p.w||p.p||'';if(!f||f===shown)return;shown=f;
 let e=seen.get(f);if(!e){e=document.createElement('div');e.className='mnPic'+(p.w?'':' plain');if(p.y)e.style.backgroundImage=`url(data:image/webp;base64,${p.y})`;const i=new Image;i.decoding='async';i.alt='';i.onload=()=>i.classList.add('in');i.src=url(f);e.append(i);seen.set(f,e);box.append(e)}
 for(const x of box.children)x.classList.toggle('on',x===e)}

/* ---------- the views ---------- */
const V={};
/** The block on the left: where you are, or what is under the pointer. */
const head=o=>`<p class="mnK${o.cold?' cold':''}">${o.dot?'<i class="mnDot"></i>':''}${esc(o.k)}${o.side?` <span>${esc(o.side)}</span>`:''}</p><h3 class="mnT">${esc(o.t)}</h3>${o.say?`<p class="mnSay">${esc(o.say)}</p>`:''}${o.of?`<p class="mnFar"><span class="mnTrack" style="--at:${Math.round(100*(o.step-1)/o.of)}%"></span>${esc(o.ask?T('Question {n} of {of}',{n:o.step,of:o.of}):T('Step {n} of {of}',{n:o.step,of:o.of}))}</p>`:''}${o.do?`<p class="mnDo">${o.do}</p>`:''}`;
const card=(k,body,c='')=>`<section class="mnCard ${c}"><h3>${esc(k)}</h3>${body}</section>`;
/** Says "you are here" to a screen reader, and to the styles. */
const mark=h=>h===lies()?' aria-current="page"':'';
/** What comes after this, beside the main button. */
const page=h=>D().pages[h]||D().pages[h.split('?')[0]]||D().pages[h.split(/[?#]/)[0]];
const then=(k,h)=>{const p=page(h);return p?link(h,`<span class="mnRound">${thumb(p)}</span><small>${esc(k)}</small><b>${esc(T(p.t))}</b>`,{c:'mnThen'}):''};
/** The weak spots, the weakest first. One wrong answer is not a weak spot yet. */
const frail=()=>(window.Tally&&Tally.skills?Tally.skills(tries()):[]).filter(s=>s.level==='weak'&&s.seen>1);
/** Up to `n` of them, each with the way to fix it. `only` keeps the ones a view is about. */
function weak(only=()=>true,n=2){
 const l=frail().filter(only).slice(0,n);if(!l.length)return'';
 return card(T('Weak spots'),`<ul>${l.map(s=>`<li><i class="mnBub" aria-hidden="true"></i><b>${esc(s.name)}</b><small>${esc(T('{r} of {n} right',{r:s.right,n:s.seen}))}</small><span>${s.learn?link(s.learn.h,`${esc(s.learn.t===s.name?T('Do it again'):T('Learn it'))}<span class="sr">: ${esc(s.name)}</span>`):''}${s.drill?link(s.drill.h,`${esc(T('Practice it'))}<span class="sr">: ${esc(s.name)}</span>`):''}</span></li>`).join('')}</ul>`,'weak')}
/** What a teacher gave, on top of the cards: how far it is, when it is due, and the next thing on it. */
function teacher(){const l=given();if(!l)return'';const n=l.next;
 return card(l.class?T('From your teacher, {name}',{name:l.class}):T('From your teacher'),`<p><b>${esc(l.due?due(l.due):T('{k} of {n} done',{k:l.done,n:l.items.length}))}</b>${l.due?` ${esc(T('{k} of {n} done',{k:l.done,n:l.items.length}))}`:''}</p>${n?`<p>${link(n.h,esc(T('Next: {name}',{name:T(n.t)})))}</p>`:''}<p>${link('report.html#lists',esc(T('See the whole list')))}</p>`,'given')}
/** The section of the exam that comes next. Core stays until most of it was asked and enough of it is right, because every type needs it. Then a type they have begun, and then Type II, the one for house systems. */
const enough=(x,s)=>x.best[s.s]?.pass||s.seen>=.6*s.all&&s.now>=.72*s.seen;
function section(x){const by=k=>x.sections.find(s=>s.s===k),types=['type2','type1','type3'].map(by).filter(Boolean);if(!x.sections.length)return null;if(!enough(x,by('core')))return by('core');return types.find(s=>s.seen&&!enough(x,s))||(types.some(s=>s.seen)?null:by('type2'))}
const weakLessons=()=>new Map(frail().filter(s=>s.learn).map(s=>[s.learn.h.split('#')[0],s]).reverse());

/** The last row of a view: other places that belong to it. */
const more=(name,l)=>`<div class="mnWork mnAlso"><h3>${esc(name)}</h3><ul>${l.map(h=>{const p=D().pages[h];return`<li>${link(h,`${ic(/^design/.test(h)?'plan':/^system/.test(h)?'tower':/exam/.test(h)?'gauge':'record',18)}<b>${esc(T(p.t))}</b><small>${esc(mark(h)?T('You are here'):T(p.say))}</small>`,{x:` data-peek="${esc(h)}"${mark(h)}`})}</li>`}).join('')}</ul></div>`;

V.learn=()=>{
 const d=D(),done=finished(),at=here(),to=go(),bad=weakLessons(),fresh=!tries().length,cur=lesson&&d.pages[HERE],from=cur?{...at}:null;
 const main=cur?{k:T('You are here'),dot:1,t:T(cur.t),step:at.step,of:cur.n,do:stay()+(at.step>1&&cur.s?button(`${HERE}#${cur.s[0]}`,T('From the start'),1):''),pic:HERE}
  :to.why==='back'?{k:why(to),t:T(to.t),step:to.step,of:to.of,ask:to.ask,do:button(to.h,call(to)),pic:to.h.split(/[#?]/)[0]}
  :to.why==='list'?{k:why(to),t:T(to.t),say:T(page(to.h)?.say||''),do:button(to.h,T('Open it')),pic:page(to.h)?to.h:'course/cycle.html'}
  :to.why==='test'?{k:why(to),t:T('Take the mock exam'),say:T('25 questions a section, like the real test.'),do:button(to.h,T('Start the mock exam')),pic:'exam.html#exam'}
  :{k:why(to),t:T(d.pages[to.h].t),say:T(d.pages[to.h].say),side:facts(d.pages[to.h]),do:button(to.h,fresh?T('Start the first lesson'):T('Open it')),pic:to.h};
 const follow=cur?'':after(/^course\/([\w-]+)/.exec(main.pic)?.[1]||last()),next=cur?to.h:follow&&`course/${follow}.html`;
 let n=0;const groups=d.groups.map((g,gi)=>{
  const got=g.l.filter(h=>done.has(h.slice(7,-5))).length,wide=!slim.matches||g.l.includes(cur?HERE:main.pic);
  const stops=g.l.map(h=>{const p=d.pages[h],slug=h.slice(7,-5),i=++n,is=h===(cur?HERE:main.pic)&&(cur||to.why==='back')?done.has(slug)?'here fin':'here':done.has(slug)?'done':'',st=state(p),b=bad.get(h),nx=fresh&&!cur?i===1:h===next;
   const say=/here/.test(is)?cur?T('You are here, step {n}',{n:at.step}):T('You stopped at step {n}',{n:to.step}):b?T('Weak spot: {r} of {n} right',{r:b.right,n:b.seen}):nx?fresh&&!cur?T('Start here'):T('Next'):is==='done'?'':st.open?T('Started'):'';
   return`<li class="mnStop ${is}${b?' weak':''}${nx?' nx':''}${!is&&st.open?' half':''}" style="--c:${heat((i-1)/PATH.length)}">${link(h,`<i class="mnGlass" aria-hidden="true"><u>${is==='done'?'':i}</u></i><b><span class="sr">${esc(T('Lesson {n}',{n:i}))}: </span>${esc(T(p.t))}${is==='done'?`<span class="sr">, ${esc(T('Done'))}</span>`:''}</b>${say?`<small>${esc(say)}</small>`:''}`,{x:` data-peek="${esc(h)}"${/here/.test(is)?' aria-current="page"':''}`})}</li>`}).join('');
  const work=g.b.map(h=>{const p=d.pages[h],s=state(p),say=mark(h)?T('You are here'):sentence(p,s);return`<li>${link(h,`${ic(/inside=/.test(h)?'walk':/^design/.test(h)?'plan':'tool',18)}<b>${esc(T(p.t))}</b>${say?`<small>${esc(say)}</small>`:''}`,{x:` data-peek="${esc(h)}"${mark(h)}`,c:s.done?'ok':''})}</li>`}).join('');
  return`<section class="mnRiser" style="--from:${g.c[0]};--to:${g.c[1]};--rows:${g.l.length}" aria-labelledby="mn-g${gi}">${slim.matches?`<h3 id="mn-g${gi}"><button type="button" class="mnFold" data-do="fold" aria-expanded="${wide}" aria-controls="mn-f${gi}">${esc(T(g.t))}<small>${esc(T('{n} of {all}',{n:got,all:g.l.length}))}</small></button></h3>`:`<h3 id="mn-g${gi}"><i class="mnTee" aria-hidden="true"></i>${link('course.html#'+tag(g.t),esc(T(g.t)))}</h3>`}<i class="mnFill" aria-hidden="true"></i><div class="mnBay" id="mn-f${gi}"${wide?'':' hidden'}><ol>${stops}</ol><div class="mnWork">${work?`<p>${esc(T('Then do the work'))}</p><ul>${work}</ul>`:''}</div></div></section>`}).join('');
 if(next)main.do+=then(fresh&&!cur?T('Then'):cur&&to.why==='back'?T('Or go back to'):T('Next'),next);
 return{name:T('Learn the trade'),count:done.size?T('{n} of {all} lessons done',{n:done.size,all:PATH.length}):T('{n} lessons, nothing locked',{n:PATH.length}),main,
  side:teacher()+(fresh&&!cur&&!given()?card(T('Know some of it already?'),`<p>${esc(T('Open any lesson. Or answer a few exam questions, and the ones you miss will point you to the right lesson.'))}</p><p>${link('exam.html#section=core',esc(T('Try the Core questions')))}</p>`):weak()),
  body:`<div class="mnPath"><i class="mnFlow" aria-hidden="true"></i><i class="mnMid" aria-hidden="true"></i>${groups}</div>`}};

V.pass=()=>{
 const d=D(),x=window.Tally&&Tally.exam?Tally.exam(tries()):{sections:[],mocks:[],best:{},seen:0},left=window.Tally?Tally.missed(tries()).length:0,open=opened().filter(t=>/^(exam|mock)$/.test(t.kind)).pop(),at=open&&place(open);
 const first=section(x),pick=first&&first.s!=='core'&&!x.sections.some(s=>s.s!=='core'&&s.seen),keys=['core','type1','type2','type3'];
 const is=lies(),cur=/^exam\.html#section=/.test(is)&&d.pages[is],mock=button('exam.html#exam',T('Take a mock exam'),1);
 const sect=k=>d.pages[`exam.html#section=${k}`],main=cur?{k:T('You are here'),dot:1,t:T(cur.t),...at?.h===is?{step:at.step,of:at.of,ask:1}:{say:T(cur.say),side:T('{n} questions',{n:cur.n})},do:stay()+mock}
  :at?{k:why({why:'back'}),t:at.t,step:at.step,of:at.of,ask:1,do:button(at.h,T('Keep going'))}:x.seen&&!first?{k:T('Next'),t:T('Take the mock exam'),say:T('25 questions a section, like the real test.'),do:button('exam.html#exam',T('Start the mock exam'))}
  :x.seen?{k:pick?T('Core looks good. Now your type'):first.seen?T('Keep at it'):T('Next'),t:T(sect(first.s).t),say:T(sect(first.s).say),side:T('{n} questions',{n:first.all}),do:button(`exam.html#section=${first.s}`,pick?T('Practice {name}',{name:T(sect(first.s).t)}):T('Practice it'))+(pick?button('exam.html#section=type1',T(sect('type1').t),1)+button('exam.html#section=type3',T(sect('type3').t),1):mock)}
  :{k:T('Start here'),t:T(sect('core').t),say:T(sect('core').say),side:T('{n} questions',{n:sect('core').n}),do:button('exam.html#section=core',T('Start with Core'))};
 const gauges=keys.map(k=>{const h=`exam.html#section=${k}`,p=d.pages[h],s=x.sections.find(s=>s.s===k)||{seen:0,now:0},b=x.best[k],score=b?Math.round(100*b.right/b.of):s.seen?Math.round(100*s.now/s.seen):0;
  return`<li class="mnGauge${s.seen||b?'':' new'}">${link(h,`<span class="mnDial" style="--turn:${(-135+2.7*score).toFixed(1)}deg" aria-hidden="true"><i></i></span><b>${esc(T(p.t))}</b><small>${esc(b?T('Best mock exam: {r} of {n}',{r:b.right,n:b.of}):s.seen?T('{r} of {n} right so far',{r:s.now,n:s.seen}):T('Not started'))}</small><em>${esc(mark(h)?T('You are here'):T('{n} questions',{n:p.n}))}</em>`,{x:` data-peek="${h}"${mark(h)}`})}</li>`}).join('');
 const run=[['exam.html#exam',x.mocks.length?T('{n} taken',{n:x.mocks.length}):T('25 a section')],['exam.html#misses',left?T('{n} to fix',{n:left}):T('Nothing yet')],['paper.html',T('With an answer key')],['report.html',T('Every score and date')]];
 return{name:T('Pass the 608'),count:x.seen?T('{n} of {all} questions tried',{n:x.seen,all:d.exam.reduce((a,h)=>a+d.pages[h].n,0)}):T('{n} questions in four sections',{n:d.exam.reduce((a,h)=>a+d.pages[h].n,0)}),main:{...main,pic:cur?is:at||!first?'exam.html#exam':`exam.html#section=${first.s}`},
  side:teacher()+(pick?card(T('Which type do you need?'),`<p>${esc(T('Type II for house systems, heat pumps and store racks. Type I for refrigerators and window units. Type III for big low pressure chillers.'))}</p><p>${esc(T('Not sure? Work on house systems needs Type II. Start there.'))}</p>`):weak(s=>/^topic:|exam/.test(s.id)||s.drill,given()?2:3)||card(T('How the test works'),`<p>${esc(T('Pass Core and one type, and you are certified for that type. Pass all four and you are Universal.'))}</p><p>${esc(T('18 right out of 25 passes a section.'))}</p>`)),
  body:`<div class="mnGauges"><h3 class="sr">${esc(T('The four sections'))}</h3><ol>${gauges}</ol></div><div class="mnWork mnAlso"><h3>${esc(T('Then take the test'))}</h3><ul>${run.filter(([h])=>d.pages[h]).map(([h,s])=>`<li>${link(h,`${ic(h==='report.html'?'record':'gauge',18)}<b>${esc(T(d.pages[h].t))}</b><small>${esc(s)}</small>`)}</li>`).join('')}</ul></div>`}};

V.teach=()=>{
 const d=D(),pick=`<label class="mnPick"><span>${esc(T('Put a lesson on the screen'))}</span><select>${d.groups.map(g=>`<optgroup label="${esc(T(g.t))}">${g.l.map(h=>`<option value="${esc(h)}">${esc(T(d.pages[h].t))}</option>`).join('')}</optgroup>`).join('')}</select></label><button type="button" class="mnBtn quiet" data-do="pick">${esc(T('Open it'))}</button>`;
 return{name:T('Run a class'),count:T('No accounts, no data sent'),main:{k:T('For teachers'),t:T('Teach with the machine on the wall'),say:T('Pick the work, show it, hand it out, and see who needs you first.'),do:button('class.html',T('Give out work'))+button('instructor.html',T('Teachers’ page'),1),pic:'instructor.html#projector'},
  side:card(T('Today'),pick,'pick'),
  body:`<h3 class="sr">${esc(T('The five jobs of a class'))}</h3><ol class="mnJobs">${d.teach.map((h,i)=>{const p=d.pages[h];return`<li>${link(h,`<span class="mnShot">${thumb(p)}</span><i class="mnGlass" aria-hidden="true"><u>${i+1}</u></i><b>${esc(T(p.t))}</b><small>${esc(mark(h)?T('You are here'):T(p.say))}</small>`,{x:` data-peek="${esc(h)}"${mark(h)}`})}</li>`}).join('')}</ol>${more(T('Plans and more'),[...d.shelves.find(s=>s.id==='teach').l.filter(h=>/-lesson$|^demo|funders/.test(h)),'library.html'])}`}};

V.build=()=>{
 const d=D(),of=f=>d.build.filter(h=>d.pages[h].f===f),town=h=>/#(all|park)$/.test(h),open=opened().filter(t=>(t.kind==='lab'||t.kind==='walk'||/^system-/.test(t.ref))).pop(),at=open&&place(open),one=of('build').filter(h=>!town(h)),is=lies(),cur=/^(system|design|data-center)/.test(is)&&d.pages[is];
 const tile=h=>{const p=d.pages[h],s=state(p);return`<li>${link(h,`<span class="mnShot">${thumb(p)}</span><b>${esc(T(p.t))}</b><small>${esc(mark(h)?T('You are here'):s.n&&s.all?T('{n} of {all} calls fixed',{n:s.got||0,all:s.all}):T(p.say))}</small>`,{x:` data-peek="${esc(h)}"${mark(h)}`})}</li>`};
 const main=cur?{k:T('You are here'),dot:1,t:T(cur.t),say:T(cur.say||''),do:stay(),pic:is}:at?{k:why({why:'back'}),t:at.t,do:button(at.h,T('Keep going')),pic:at.h}:{k:T('Start here'),t:T(d.pages[one[0]].t),say:T(d.pages[one[0]].say),do:button(one[0],T('Open the house'))+button('system.html#all',T('See the whole street'),1),pic:one[0]};
 return{name:T('See how buildings work'),count:T('{n} designs, {w} walks',{n:one.length,w:of('walk').filter(h=>/inside=/.test(h)).length}),main,
  side:card(T('Or just walk in'),`<ul class="mnRounds">${of('walk').filter(h=>/inside=/.test(h)).map(h=>`<li>${link(h,`<span class="mnRound">${thumb(d.pages[h])}</span><b>${esc(T(d.pages[h].t))}</b>`,{x:` data-peek="${esc(h)}"${mark(h)}`})}</li>`).join('')}</ul>`,'rounds'),
  body:`<div class="mnStreet"><h3 class="sr">${esc(T('Buildings to design'))}</h3><ol>${one.map(tile).join('')}</ol></div>${more(T('And more'),[...of('build').filter(town),...d.build.filter(h=>d.pages[h].f!=='build'&&!/inside=/.test(h))])}`}};

/** The whole site. The top half belongs to the town (city.js). Until it is there, a picture of the street stands in. The list below is every page, sorted. */
V.site=()=>{
 const d=D(),to=go(),n=Object.keys(d.pages).length,done=finished();
 const row=h=>{const p=d.pages[h],s=state(p),say=mark(h)?T('You are here'):sentence(p,s);return`<li>${link(h,`<span class="mnShot">${thumb(p)}</span><b>${esc(T(p.t))}</b>${say?`<small class="${s.done?'ok':''}">${esc(say)}</small>`:p.say?`<small>${esc(T(p.say))}</small>`:`<small>${esc(facts(p))}</small>`}`,{x:mark(h)})}</li>`};
 const shelf=(id,t,say,h,l,inside=`<ul>${l.map(row).join('')}</ul>`)=>`<details class="mnShelf" data-id="${id}"${slim.matches?'':' open'}><summary><h3>${esc(t)}</h3><small>${l.length}</small></summary><p>${esc(say)} ${link(h,`${esc(T('Open the page'))}<span class="sr">: ${esc(t)}</span>`)}</p>${inside}</details>`;
 return{name:T('The whole site'),count:T('{n} places, nothing locked',{n}),site:1,
  town:`<div class="mnTown"><img src="${esc(url(d.has.still||'assets/home-park.webp'))}" alt="" decoding="async"><slot name="town"></slot></div>`,
  ways:`<h3 class="sr">${esc(T('Four ways in'))}</h3><ul class="mnWays">${d.ways.map(w=>`<li>${link(w.h,`<img src="${esc(url(w.p))}" alt="" loading="lazy" decoding="async"><b>${esc(T(w.t))}</b><small>${esc(T(w.say))}</small>`,{x:` data-view="${w.id}"`})}</li>`).join('')}</ul>`,
  to,body:`<div class="mnAll">${d.shelves.map(s=>({...s,l:s.id==='exam'?[...d.exam,...s.l]:s.id==='lessons'?d.groups.flatMap(g=>g.l):s.l})).filter(s=>s.l.length).map(s=>shelf(s.id,T(s.t),T(s.say),s.h,s.l,s.id==='lessons'?`<div class="mnGroups">${d.groups.map(g=>`<section><h4>${esc(T(g.t))}</h4><ul>${g.l.map(row).join('')}</ul></section>`).join('')}</div>`:undefined)).join('')}</div>`}};

/* ---------- draw ---------- */
let town=null;const leave=()=>{town?.stop();town=null;host.replaceChildren()};
const strip=to=>to?link(to.h,`<span class="mnRound">${thumb(page(to.h))}</span><small>${esc(call(to,1))}</small><b>${esc(T(to.t))}</b>${ic('go',22)}`,{c:'mnStrip'}):'';
function draw(){
 const v=V[view](),d=D(),turned=panel.dataset.view===view&&panel.innerHTML?spot2():null;shown='';seen.clear();leave();
 const mine=score(),last=`<div class="mnMore">${link('index.html',ic('home')+`<b>${esc(T('Front page'))}</b>`)}${link('report.html',ic('record')+`<b>${esc(T('My record'))}</b>`)}${link('library.html',ic('book')+`<b>${esc(T('Where the facts come from'))}</b>`)}<button type="button" data-do="sound" aria-pressed="${!window.FrostSound?.muted}">${ic(window.FrostSound?.muted?'off':'sound')}<b>${esc(T('Sound'))}</b></button>${view==='site'?'':`<a href="${esc(url('map.html'))}" data-view="site">${ic('map')}<b>${esc(T('The whole site'))}</b></a>`}</div>`;
 panel.innerHTML=`<div class="mnScroll" tabindex="-1"><div class="mnScene" aria-hidden="true"></div><div class="mnIn"><div class="mnName"><h2 tabindex="-1"><b>${esc(v.name)}</b> <span>${esc(v.count)}</span></h2><p class="mnAside">${link('report.html',`${ic('record',18)}<b>${esc(T('My record'))}</b>${mine?` <span>${esc(mine)}</span>`:''}`)}${link('library.html',`${ic('book',18)}<b>${esc(T('Where the facts come from'))}</b>`,{c:'mnFacts'})}</p><button type="button" data-do="shut">${esc(T('Close'))}${ic('close',16)}</button></div>${v.site?`${v.town}<div class="mnSiteTop">${strip(v.to)}${v.ways}</div>`:`<div class="mnHead" data-head><div class="mnMain">${head(v.main)}</div><div class="mnPeek" aria-hidden="true"></div></div><aside class="mnSide">${v.side}</aside>`}${v.body}${last}<p class="mnMade">${T('Created by <a href="https://jarretaorcutt.github.io/" rel="author me">Jarret Orcutt</a>, instructional designer. <a href="https://www.linkedin.com/in/jarret-orcutt" rel="me">LinkedIn</a>')} · ${link('instructor.html#cite',esc(T('How to cite')))}<br>${T('Frostline does not issue credentials, and no agency, college or publisher endorses it.')}<br>${T(WARN)}</p></div></div><nav class="mnTabs" aria-label="${esc(T('Menu'))}">${[['site',T('Site'),'map'],...d.ways.map(w=>[w.id,T(w.short),w.i])].map(([id,t,i])=>`<a href="${esc(url(id==='site'?'map.html':d.ways.find(w=>w.id===id).h))}" data-view="${id}"${id===view?' aria-current="true"':''}>${ic(i,22)}<b>${esc(t)}</b></a>`).join('')}</nav>`;
 panel.dataset.view=view;panel.setAttribute('aria-label',v.name);on='';
 if(v.site)show();else{pic=[v.main.pic,HERE,'course/cycle.html'].find(h=>page(h)?.p);scene(page(pic))}
 fill();
 for(const i of $$('img[data-full]',panel))i.addEventListener('error',()=>{i.src=i.dataset.full},{once:true});
 $('.mnScroll',panel).addEventListener('scroll',edge,{passive:true});edge();turned?.()}
/** The view is drawn anew when a phone is turned. What had the focus has it again, the groups they opened are open, and they are still where they were. */
function spot2(){
 const at=focus(),in1=panel.contains(at),key=in1&&(at.dataset.view?`[data-view="${at.dataset.view}"]`:at.dataset.do?`[data-do="${at.dataset.do}"]`+(at.getAttribute('aria-controls')?`[aria-controls="${at.getAttribute('aria-controls')}"]`:''):at.getAttribute('href')?`a[href="${CSS.escape(at.getAttribute('href'))}"]`:at.matches('summary')?`[data-id="${at.closest('details').dataset.id}"]>summary`:'.mnName h2');
 const folds=$$('.mnFold',panel).map(f=>[f.getAttribute('aria-controls'),f.getAttribute('aria-expanded')]),sc=$('.mnScroll',panel),y=sc.scrollTop/Math.max(1,sc.scrollHeight-sc.clientHeight);
 return()=>{for(const [id,on] of folds){const f=$(`.mnFold[aria-controls=${id}]`,panel);if(f&&f.getAttribute('aria-expanded')!==on)f.click()}const s=$('.mnScroll',panel);s.scrollTop=y*(s.scrollHeight-s.clientHeight);
  if(in1){const e=$$(key,panel).find(e=>e.getClientRects().length);(e||$('.mnName h2',panel)).focus({preventScroll:true});e?.scrollIntoView({block:'nearest'})}}}
/** The last score, for the way to My record. */
const score=()=>{const t=tries().filter(t=>!t.open&&!t.left&&t.score!==null).pop();return t?T('last score {p}%',{p:t.score}):''};
/** Is there more below? */
function edge(){const s=$('.mnScroll',panel);if(s)panel.classList.toggle('mnRest',s.scrollHeight-s.clientHeight-s.scrollTop>14)}
/** Sizes that depend on what is in the view. The liquid runs along the main to the furthest riser with something done, and down each riser as far as its lessons are done in a row. */
function fill(){
 const jobs=$('.mnJobs',panel),shot=jobs&&$('.mnShot',jobs);if(shot)jobs.style.setProperty('--y',shot.offsetTop+shot.offsetHeight+10+'px');
 const path=$('.mnPath',panel);if(!path)return;let far=0;const left=path.getBoundingClientRect().left;
 path.style.setProperty('--work','0px');path.style.setProperty('--work',Math.max(...$$('.mnWork',path).map(w=>w.offsetHeight))+'px');
 for(const r of $$('.mnRiser',path)){const s=$$('.mnStop',r),n=s.findIndex(x=>!/done|fin/.test(x.className)),stop=n<0?s.at(-1):/here|half/.test(s[n].className)?s[n]:s[n-1],f=$('.mnFill',r),g=stop&&$('.mnGlass',stop),box=r.getBoundingClientRect(),seen=g&&g.getClientRects().length;
  f.style.setProperty('--fill',seen?Math.max(0,g.getBoundingClientRect().top+g.offsetHeight/2-box.top-f.offsetTop)+'px':g&&n<0?box.height+'px':'0px');if(s.some(x=>/done|here|half/.test(x.className)))far=Math.max(far,box.left-left+22)}
 path.style.setProperty('--lit',far+'px');$('.mnFlow',path).hidden=!far;const low=$$('.mnRiser',path)[3];if(low)$('.mnMid',path).style.top=low.offsetTop-40+'px'}
addEventListener('resize',()=>{if(view){fill();edge()}});
/** Every text in a list of texts, through T. */
const said=x=>typeof x==='string'?T(x):Array.isArray(x)?x.map(said):Object.fromEntries(Object.entries(x||{}).map(([k,v])=>[k,said(v)]));
/** Can this device and this line carry a big moving picture without being asked? Everybody else gets a button. The front page asks the same for its machine. */
const strong=()=>{const n=navigator.connection||{};return!n.saveData&&!/2g|3g/.test(n.effectiveType||'')&&(navigator.hardwareConcurrency||4)>=4&&(navigator.deviceMemory||4)>=4};
/** The town, drawn into a box by city.js, with what this student did: on top of the whole-site view, and on the front page. Only one lives at a time, so the menu takes it from the page and gives it back when it closes.
    It gives back {stop(), back(), hold(on), at}. hold keeps it still, for a page with another moving picture. `at` is what City.show gave, once it is there. */
const towns=[];
function live(box,still){
 const d=D(),t={box,at:null,held:false,back:()=>!!t.at?.back(),hold(on){t.held=on;t.at?.hold?.(on)},stop(){const i=towns.indexOf(t);if(i<0)return;towns.splice(i,1);t.at?.stop();t.at=null;towns.at(-1)?.start()},
  start(){
   if(t.at||t!==towns.at(-1)||!window.City||!box.isConnected)return;const to=go(),next=d.pages[to.h]?to.h:to.h.split(/[#?]/)[0],door=x=>({t:T(x.t),say:T(x.say),h:x.h}),shelf=id=>door(d.shelves.find(s=>s.id===id)),way=id=>door(d.ways.find(w=>w.id===id));   // the town knows pages, not steps
   t.at=City.show(box,{places:Object.entries(d.pages).map(([h,p])=>{const s=state(p);return{h,t:T(p.t),say:T(p.say||''),state:s.done?'done':s.open?'open':'',part:s.done?1:s.all?(s.got||0)/s.all:0}}),here:lies(),next,
    doors:{lessons:way('learn'),exam:way('pass'),work:shelf('work'),lab:shelf('lab'),teach:way('teach')},words:{...said(d.town),next:call(to),design:shelf('build').say},calm:calm.matches,wait:!strong(),still,
    go(h){const w=d.ways.find(w=>w.h===h);if(w){open(w.id,view?null:box).then(()=>{enter();if(w.id==='learn')$('.mnPath',panel)?.scrollIntoView({block:'start'})});return}visit(url(h===next?to.h:h))}});t.at.hold?.(t.held)}};
 for(const x of towns){x.at?.stop();x.at=null}towns.push(t);
 if(window.City)t.start();else if(d.has.city)bring('city.js').then(()=>t.start()).catch(()=>{});
 return t}
/** The town takes the top of the whole-site view. Its box is an ordinary part of the page that shows through a slot, so city.js can style what it draws. */
function show(){const box=document.createElement('div');box.slot='town';box.dataset.town='';host.append(box);town=live(box,$('.mnTown img',panel))}

/* ---------- open and close ---------- */
const buttons=()=>$$('[data-view]',bar);
let over='',held=[],freed=[],spot=null,boxes=[],pushed=false;
/** Puts the page away while the menu or the search lies over it, and brings it back. It is out of reach for keys and readers, and moved out of sight, so a 3D page stops drawing. Where it was scrolled to stays.
    who: 'menu' or 'find'. When one opens over the other, only the name changes, so the page never shows for a moment in between. gone: they are going somewhere else, so a dialog that was open stays closed. */
function cover(who,on,gone){
 const root=document.documentElement;
 if(on){
  // Where it fills a phone, the phone's Back button closes it. The menu and the search share one place in the history.
  if(!pushed&&(slim.matches||who==='find'&&matchMedia('(max-width:53.75em)').matches)){history.pushState({mn:1},'');pushed=true}
  const was=over;over=who;if(was)return;
  boxes=$$('dialog[open]');for(const d of boxes)d.close();   // a dialog lies over everything, so it steps aside and comes back after
  if(bar.parentNode!==document.body){const at=focus();spot=document.createComment('menu');bar.before(spot);host?.isConnected?host.before(bar):document.body.prepend(bar);if(bar.contains(at))at.focus({preventScroll:true})}   // the simulator keeps its bar inside its title screen
  root.style.setProperty('--mn-gap',innerWidth-root.clientWidth+'px');root.classList.add('mnOpen');bar.classList.remove('mnAway');bar.classList.add('mnUp');
  held=[...document.body.children].filter(e=>e!==bar&&e!==host&&!/^(SCRIPT|STYLE|LINK|TEMPLATE)$/.test(e.tagName)).map(e=>[e,e.inert]);for(const [e] of held){e.inert=true;e.classList.add('mnGone')}
  freed=[bar,host].filter(e=>e?.inert);for(const e of freed)e.inert=false}   // a walk on a phone puts everything else out of reach, the bar too
 else if(over===who){
  over='';root.classList.remove('mnOpen');bar.classList.remove('mnUp');for(const [e,was] of held){e.inert=was;e.classList.remove('mnGone')}for(const e of freed)e.inert=true;held=freed=[];if(spot){spot.replaceWith(bar);spot=null}
  if(!gone)for(const d of boxes)if(d.isConnected&&!d.open)d.showModal();boxes=[];
  if(pushed){pushed=false;if(!leaving)history.back()}}}
let leaving=false;
/** Goes to an address on this site, out of the menu or the search. On a phone the new page takes the place that was made for the Back button. */
function visit(to){
 const page=u=>u.split('#')[0].replace(/index\.html$/,'');to=new URL(to,location.href).href;
 if(page(to)!==page(location.href)){leaving=true;pushed?location.replace(to):location.href=to;setTimeout(()=>{leaving=false},1500);return}
 const swap=pushed;pushed=false;window.Find?.close?.(true);close(true);if(to===location.href){if(swap)history.back();dispatchEvent(new HashChangeEvent('hashchange'))}else swap?location.replace(to):location.href=to}
addEventListener('popstate',()=>{
 if(!pushed)return;if(over==='find'?window.Find?.up?.():town?.back()){history.pushState({mn:1},'');return}   // Back closes one thing at a time: the hit or the card, then what is under it
 pushed=false;over==='find'?window.Find?.close():close()});
const face=on=>{const s=$('.mnSite',bar);s.classList.toggle('mnShut',on);$('.mnSlim',s).textContent=on?T('Close'):T('Menu');$('.mnI+.mnI path',s)?.setAttribute('d',on?I.close:I.lines)};
let turn=0,coming=null;
async function open(name,from){
 const me=++turn;if(!V[name])name='site';coming?.();coming=()=>{coming=null;from?.classList?.remove('mnSoon');from?.removeAttribute?.('aria-busy')};
 if(!ready||!panel?.isConnected||!D()){from?.classList?.add('mnSoon');from?.setAttribute?.('aria-busy','true')}
 try{await all()}catch{if(me===turn){coming?.();if(from?.href)location.href=from.href}return}
 if(me!==turn)return;coming();   // Escape or another press came in between
 if(view===name)return;if(!view){opener=from||focus();cover('menu',true);window.Find?.close?.(true)}
 view=name;
 panel.hidden=false;draw();for(const b of buttons()){b.setAttribute('aria-expanded',String(b.dataset.view===name));b.setAttribute('aria-controls','mn-panel')}face(true);
 $('.mnScroll',panel).scrollTop=0;
 document.dispatchEvent(new CustomEvent('menu:open',{detail:{view:name}}))}
/** The name of the panel gets the focus: a reader says it, and Tab goes on into the panel. */
const enter=()=>{if(view)$('.mnName h2',panel)?.focus({preventScroll:true})};
function close(keep){
 if(!view)return;view='';leave();panel.hidden=true;panel.innerHTML='';for(const b of buttons())b.setAttribute('aria-expanded','false');face(false);cover('menu',false,keep);
 if(!keep)[opener,...$$('.mnDock'),$('.mnSite',bar)].find(e=>e?.isConnected&&e.getClientRects().length)?.focus({preventScroll:true});
 opener=null;document.dispatchEvent(new CustomEvent('menu:close',{detail:{on:!!keep}}))}   // on: they are going somewhere else on this page

/* ---------- what is under the pointer shows its own picture and what it is about ---------- */
let on='',wait=0,pic='';
function peek(e){
 const a=e.target.closest?.('[data-peek]');if(slim.matches)return;
 if(!a){if(e.type==='focusin'||!e.target.closest?.('.mnPath,.mnGauges,.mnJobs,.mnStreet,.mnAlso'))back();return}
 clearTimeout(wait);if(a.dataset.peek===on)return;
 wait=setTimeout(()=>{if(!view||!a.isConnected)return;on=a.dataset.peek;const p=D().pages[on],h=$('[data-head]',panel);if(!p||!h)return;scene(p);const s=state(p);h.classList.add('peek');
  $('.mnPeek',h).innerHTML=head({k:mark(on)?T('You are here'):s.done?T('Done'):s.open?T('Started'):p.f?T(D().shelves.find(x=>x.id===p.f)?.t||''):T('Lesson {n} of {all}',{n:PATH.indexOf(on.slice(7,-5))+1,all:PATH.length}),t:T(p.t),say:T(p.say||''),side:facts(p),dot:!!mark(on),cold:!mark(on)})},e.type==='focusin'?0:110)}
function back(){clearTimeout(wait);if(!on||!view)return;on='';$('[data-head]',panel)?.classList.remove('peek');scene(page(pic))}

/* ---------- pressing things ---------- */
const plain=e=>!(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||e.button>0);
function press(e){
 const a=e.target.closest('a,button');if(!a||a.closest('[data-town]'))return;const act=a.dataset.do;
 if(act==='sound'){const S=window.FrostSound;S?.setMuted(!S.muted);a.setAttribute('aria-pressed',String(!S?.muted));$('svg',a).outerHTML=ic(S?.muted?'off':'sound');return}
 if(act==='shut'){close();return}
 if(act==='fold'){const o=a.getAttribute('aria-expanded')!=='true';a.setAttribute('aria-expanded',String(o));$('#'+a.getAttribute('aria-controls'),panel).hidden=!o;fill();edge();return}
 if(act==='pick'){visit(url($('select',panel).value));return}
 if(!plain(e)||a.tagName!=='A')return;
 if(act==='stay'){e.preventDefault();const was=before;close();const m=was?.isConnected&&was.getClientRects().length?was:$('.playAsk h2,.play h2')||$('.skip')&&$($('.skip').getAttribute('href'))||$('main');if(m){if(!m.matches('a,button,input,select,textarea,summary,[tabindex]'))m.tabIndex=-1;m.focus({preventScroll:true})}return}
 if(a.dataset.view){e.preventDefault();const v=a.dataset.view;open(v,a).then(()=>{const t=slim.matches&&$(`.mnTabs [data-view=${v}]`,panel);t?t.focus({preventScroll:true}):enter()});return}
 e.preventDefault();visit(a.href)}
bar.addEventListener('click',e=>{
 const a=e.target.closest('a');if(!a||!plain(e))return;
 if(a.classList.contains('mnFind')){e.preventDefault();find(a,'');return}
 if(a.classList.contains('mnGo')&&rough()){e.preventDefault();a.classList.add('mnSoon');names().catch(()=>{}).then(()=>{a.classList.remove('mnSoon');visit(url(go().h))});return}   // the exact place needs the names of everything
 if(!a.dataset.view){if(over){e.preventDefault();visit(a.href)}return}
 e.preventDefault();const v=a.dataset.view;if(view===v||view&&slim.matches)close();else open(v,a).then(()=>{if(view===v){opener=a;enter()}})});
/** The last thing on the page itself that had the focus: where "Keep going" goes back to. */
let before=null;document.addEventListener('focusin',e=>{const t=e.target;if(over||t===document.body||bar.contains(t)||t===host||t.closest?.('.mnDock,.skip'))return;before=t});
/** The search is drawn by find.js. "/" and Ctrl K open it too, but not while somebody is writing. Without find.js, the list of everything opens. */
/* From the press to the moment the field is there, every key is kept in window.mnKeys (make_site.py, LATE). The page behind gets none of them: on the exam a digit is an answer. Find takes them with typed(). */
function find(from,text){
 if(window.Find?.on){Find.open(from,text);return}
 const k=window.mnKeys||(window.mnKeys={t:''}),a=$('.mnFind',bar),still=()=>window.mnKeys===k;turn++;coming?.();
 if(window.Find){Find.open(from,text);return}a.classList.add('mnSoon');a.setAttribute('aria-busy','true');
 const list=()=>{if(still()){window.mnKeys=null;open('site',from).then(enter)}};
 words().then(()=>D().has.find?bring('find.js').then(()=>{if(still())Find.open(from,text)}):list()).catch(list).finally(()=>{a.classList.remove('mnSoon');a.removeAttribute('aria-busy')})}
const typed=()=>{const k=window.mnKeys;window.mnKeys=null;return k||{t:''}};
document.addEventListener('find:open',()=>close(true));
const writing=n=>n&&(n.isContentEditable||/^(TEXTAREA|SELECT)$/.test(n.tagName)||n.tagName==='INPUT'&&!/^(button|checkbox|radio|range|submit|reset|color|file)$/i.test(n.type));
const asks=e=>!e.altKey&&((e.ctrlKey||e.metaKey)&&!e.shiftKey&&e.key.toLowerCase()==='k'||e.key==='/'&&!e.ctrlKey&&!e.metaKey)&&!writing(e.composedPath()[0]);
document.addEventListener('keydown',e=>{if(e.defaultPrevented||over||!asks(e))return;e.preventDefault();const at=focus();find(at&&at!==document.body?at:$('.mnFind',bar),'')});
for(const k of ['pointerenter','focus'])$('.mnFind',bar)?.addEventListener(k,()=>{words().then(()=>D().has.find&&bring('find.js')).catch(()=>{})},{once:true});
document.addEventListener('click',e=>{const a=e.target.closest?.('[data-mn-go]');if(a&&plain(e)&&!e.defaultPrevented&&rough()){e.preventDefault();names().catch(()=>{}).then(()=>visit(url(go().h)))}});
document.addEventListener('click',e=>{const a=e.target.closest?.('[data-mn-find]');if(a&&plain(e)&&!e.defaultPrevented){e.preventDefault();find(a,a.dataset.mnFind)}});   // a link on a page may open the search with words in it: <a href="map.html" data-mn-find="txv">
for(const b of buttons()){b.setAttribute('role','button');b.setAttribute('aria-expanded','false')}
/* A page or a walk with a bar of its own has a Menu link in it. In a dialog, the dialog steps aside and comes back after. */
document.addEventListener('click',e=>{
 const a=e.target.closest?.('.mnDock');if(!a||!plain(e)||e.defaultPrevented)return;e.preventDefault();open(a.dataset.view||'site',a).then(enter)});

/* ---------- keys: arrows go where they point, Escape closes, Tab goes through everything and out to the browser ---------- */
const stops=()=>$$('a[href],button,select,input,summary',panel).filter(e=>!e.disabled&&e.getClientRects().length);
addEventListener('keydown',e=>{
 const at=focus(),inBar=bar.contains(at),inTown=!!document.activeElement?.closest?.('[data-town]');   // the town has keys of its own
 if(view&&asks(e)){e.preventDefault();e.stopImmediatePropagation();find($('.mnFind',bar),'');return}   // the search opens from an open panel too
 if(e.key==='Escape'&&coming&&!view){e.preventDefault();e.stopImmediatePropagation();turn++;coming();return}   // a menu that is still on its way
 if(view&&!inTown||e.key==='Escape'&&view)e.stopImmediatePropagation();   // the page behind has keys of its own
 if(e.key==='Tab'&&e.shiftKey&&view&&at?.matches('.mnName h2')&&opener&&bar.contains(opener)&&opener.getClientRects().length){e.preventDefault();opener.focus();return}
 if(e.key==='Escape'&&view){e.preventDefault();if(!town?.back())close();return}   // a card on the town closes first
 if(e.key===' '&&at?.getAttribute('role')==='button'&&inBar){e.preventDefault();at.click();return}
 if(e.ctrlKey||e.metaKey||e.altKey||!/^(Arrow|Home$|End$)/.test(e.key))return;
 if(inBar&&at.matches('[data-view]')){
  const l=$$('nav a',bar).filter(x=>x.getClientRects().length),i=l.indexOf(at);
  if(i>=0&&(e.key==='ArrowRight'||e.key==='ArrowLeft')){e.preventDefault();const b=l[(i+(e.key==='ArrowRight'?1:-1)+l.length)%l.length];b.focus();if(view)open(b.dataset.view,b).then(()=>{opener=b})}
  else if(e.key==='ArrowDown'){e.preventDefault();(view===at.dataset.view?Promise.resolve():open(at.dataset.view,at)).then(()=>{if(view){opener=at;enter()}})}return}
 if(!view||!panel.contains(at)||/^(SELECT|INPUT)$/.test(at.tagName)||inTown)return;
 if(at.matches('.mnName h2')&&/Left|Right/.test(e.key)){   // on the name of a view the arrows leaf through the views, as on the bar
  const l=D().ways.map(w=>w.id),i=l.indexOf(view),v=l[(i+(e.key==='ArrowRight'?1:-1)+(i<0&&e.key!=='ArrowRight'?1:0)+l.length)%l.length],b=$(`nav [data-view=${v}]`,bar);e.preventDefault();open(v,b).then(()=>{if(b.getClientRects().length)opener=b;enter()});return}
 const l=stops(),to=e.key==='Home'?l[0]:e.key==='End'?l.at(-1):near(at,l,e.key);e.preventDefault();
 if(to){to.focus();to.scrollIntoView({block:'nearest'})}else if(e.key==='ArrowUp')$(`[data-view=${view}]`,bar)?.focus()},true);
/** The nearest thing in the direction of the arrow. */
function near(from,l,key){
 const a=from.getBoundingClientRect(),x=(a.left+a.right)/2,y=(a.top+a.bottom)/2,side=/Left|Right/.test(key),way=/Right|Down/.test(key)?1:-1;let best=null,least=1e9;
 for(const e of l){if(e===from)continue;const b=e.getBoundingClientRect(),gapX=Math.max(0,b.left-a.right,a.left-b.right),gapY=Math.max(0,b.top-a.bottom,a.top-b.bottom),far=side?(way>0?b.left-a.left:a.right-b.right):(way>0?b.top-a.top:a.bottom-b.bottom);
  if(far<4)continue;const off=side?gapY:gapX,mid=side?Math.abs((b.top+b.bottom)/2-y):Math.abs((b.left+b.right)/2-x),cost=(side?gapX:gapY)+off*4+mid*.15;if(cost<least){least=cost;best=e}}
 return best}
/* An old browser without `inert`: bring the focus back to the menu when it leaves. */
if(!('inert' in HTMLElement.prototype))document.addEventListener('focusin',e=>{if(view&&!host.contains(e.target)&&!bar.contains(e.target))stops()[0]?.focus()});
addEventListener('pagehide',()=>{leaving=true;window.Find?.close?.(true);close(true);pushed=false});addEventListener('pageshow',()=>{leaving=false});addEventListener('hashchange',()=>{if(view){pushed=false;close(true)}});
slim.addEventListener?.('change',()=>{if(view)draw()});

/* The other language, once the page says there is one: <link rel="alternate" hreflang="es"> in its head. */
const other=$(`link[rel=alternate][hreflang^=${document.documentElement.lang.startsWith('es')?'en':'es'}]`),lang=$('.mnLang',bar);
if(other&&lang){const es=other.hreflang.startsWith('es');lang.href=other.href;lang.lang=lang.hreflang=es?'es':'en';lang.textContent=es?'ES':'EN';lang.title=es?'Español':'English';lang.setAttribute('aria-label',lang.title);lang.hidden=false}

window.Menu={open,close,here,go,why,find,cover,visit,typed,strong,town:(box,still)=>Promise.all([words(),window.Catalog||bring('catalog.data.js'),window.Tally||bring('tally.js')]).then(()=>live(box,still)),root:ROOT,get view(){return view},get panel(){return panel},get city(){return towns.at(-1)?.at||null}};
document.dispatchEvent(new CustomEvent('menu:ready'));
/* A press that came before this file did (make_site.py, LATE). */
const early=window.mnEarly;if(early){window.mnEarly=null;early.classList.remove('mnSoon');early.classList.contains('mnFind')?find(early,''):early.isConnected&&open(early.dataset.view||'site',early).then(enter)}
})();
