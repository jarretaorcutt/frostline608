/* The menu: the bar on every page and the drop-downs that open under it.
   make_site.py writes the bar as plain links, so it works before this file runs and without it. This file lights the pipe on the bar, says where "Keep going" goes, and opens the drop-downs.

   Six names on the bar, from left to right: Learn, 608 Practice, Teach, Design, Buildings, Safety Center. Under each one are its sections, under a section its pages, and under a page its parts:
   the steps of a lesson, the rooms of a walk, the calls in a building, the topics of the exam. Every one of them is a link that goes right there.
   On a computer the lists stand side by side under the name, and the page behind stays where it is. On a phone the whole menu is one list that opens in place.

   What is in it: src/menu.json, through menu.data.js. How it looks: menu.css (the bar) and menu.panel.css (what opens).
   What the student did is only read, through Record, Tally and Catalog. Nothing here writes to it.

   Menu.open('learn',opener)  Menu.close()   opener gets the focus back
   Menu.here()                {h,t,way,n,all,step,of}: the page they are on, down to the step of a lesson
   <a data-mn-go href="...">  a button on a page that offers the same as "Keep going" on the bar. menu.js writes its words and its address
   Menu.go()                  {h,t,step,of,why}: what "Keep going" opens. The exact place they stopped, or the next lesson
   Menu.town(box,still)       a promise of the town in a box of a page: {stop(), back(), at}. Menu.city is the one that lives now
   Menu.cover(who,on)         puts the page out of sight and out of reach, for the menu on a phone ('menu') and the search ('find')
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
/** The name of a step in an address, by the rule of Rig.slug. */
const slug=t=>t.toLowerCase().replace(/<[^>]+>|['’]/g,'').replace(/&amp;/g,'and').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const focus=()=>{let a=document.activeElement;while(a?.shadowRoot?.activeElement)a=a.shadowRoot.activeElement;return a};

/* ---------- what they did ---------- */
const tries=q=>{try{return R?R.tries(q):[]}catch{return[]}};
/** What they left open. A walk through a building whose every stop they have seen is not waiting for anybody. */
const opened=()=>tries().filter(t=>t.open&&t.kind!=='other'&&!t.place?.whole);
const finished=()=>new Set(tries().filter(t=>/^(lesson|check)$/.test(t.kind)&&!t.open&&!t.left).map(t=>t.ref));
/** An open try as a place to go back to, down to the step, the building or the room. */
function place(t){
 const d=D(),p=d?.pages[`course/${t.ref}.html`],at=Number.isInteger(t.place?.step)?t.place.step:t.items.length;
 if(t.kind==='lesson')return{h:`course/${t.ref}.html${p?.st?.[at]?'#'+slug(p.st[at]):''}`,t:p?p.t:t.title||t.ref,b:p?.b,step:at+1,of:t.of,ref:t.ref,try:t};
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
/** The next safety lesson of the course they are in, for the pages of the Safety Center. ?for= in the address says which course. */
function safe(){
 const d=D();if(!d)return{h:'safety.html',t:T('Safety Center'),why:'next'};const id=/[?&]for=([\w-]+)/.exec(location.search)?.[1]||location.hash.slice(1),c=d.pages['safety.html#'+id]||d.pages['safety.html#con10'],done=finished(),i=c.k.indexOf(lesson),s=[...c.k.slice(i+1),...c.k.slice(0,Math.max(0,i))].find(s=>!done.has(s));
 return s?{h:`course/${s}.html?for=${c.for}`,t:d.pages[`course/${s}.html`].t,ref:s,why:done.size||lesson?'next':'start'}:null}
function go(){
 let open=opened().pop();const w=walked();if(w&&!w.whole&&(!open||w.t>(R?.when?.(open)||open.start||0)))open={kind:'walk',ref:w.at,title:'',items:[],place:{stop:w.stop}};
 const at=open&&place(open),back=at&&at.h.split(/[#?]/)[0]!==HERE?{...at,why:'back'}:null,task=back&&!(open.kind==='walk'&&!open.items.length)?null:given()?.next;
 if(task)return task;if(back)return back;
 if(bar.dataset.way==='safety'){const s=safe();if(s)return s}
 const next=after((PATH.includes(lesson)?lesson:'')||last());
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
 if(PATH.includes(lesson))pipe.style.setProperty('--mn-at',`max(9px,${pct(PATH.indexOf(lesson)+(at.step-1)/(at.of||13)+.02)})`);
 if(btn){btn.href=url(to.h);const [k,v]=[$('small',btn),$('b',btn)];
  k.textContent=call(to,1);
  v.textContent=T(to.b||to.t)||T('Lesson {n} of {all}',{n:to.n,all:n});btn.title=to.t?`${k.textContent}: ${T(to.t)}`:'';
  for(const a of $$('[data-mn-go]')){a.href=btn.href;if(to.why!=='start')a.textContent=to.why==='test'?v.textContent:call(to)+': '+(T(to.t)||v.textContent)}}   // a button on the page that offers the same
 const small=$('.mnAt small',bar);if(small&&lesson&&at.of)small.textContent=at.n?T('Lesson {n} of {all}, step {s} of {of}',{n:at.n,all:at.all,s:at.step,of:at.of}):T('Safety, step {s} of {of}',{s:at.step,of:at.of})}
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
 panel=document.createElement('div');panel.className='mnPanel';panel.setAttribute('role','region');panel.hidden=true;panel.addEventListener('click',press);panel.addEventListener('pointerover',aim);panel.addEventListener('pointerleave',()=>clearTimeout(wait));
 root.append(css,panel);bar.parentNode===document.body?bar.after(host):document.body.prepend(host)});
const words=()=>window.MenuData?Promise.resolve(true):bring('menu.data.js');
const all=()=>ready||(ready=Promise.all([make(),words()]).then(()=>{later();return true}).catch(e=>{ready=null;throw e}));
const idle=window.requestIdleCallback||(f=>setTimeout(f,400)),names=()=>Promise.all([words(),window.Catalog||bring('catalog.data.js'),window.Tally||bring('tally.js')]).then(later),rest=()=>idle(()=>words().then(()=>{later();if(D().has.find)bring('find.js').catch(()=>{});if(rough())names().catch(()=>{})}).catch(()=>{}),{timeout:3000});   // the search is there before somebody asks: a phone only shows its keyboard when it opens inside the tap itself, and a quick typer waits for nothing
document.readyState==='complete'?rest():addEventListener('load',rest,{once:true});
for(const k of ['pointerenter','focusin','touchstart'])bar.addEventListener(k,()=>{all().then(names).catch(()=>{})},{once:true,passive:true});

/* ---------- small pieces ---------- */
const tag=t=>t.toLowerCase().replace(/[^a-z0-9]+/g,'-');
const I={next:'M9 5l7 7-7 7',shield:'M12 3l8 3v5.5c0 4.8-3.3 8-8 9.5-4.7-1.5-8-4.7-8-9.5V6zM8.5 12l2.5 2.5 4.5-5',map:'M3 6.5 9 4l6 2.5L21 4v13.5L15 20l-6-2.5L3 20zM9 4v13.5M15 6.5V20',book:'M12 6.5C10 5 7 4.6 3.5 4.8v13.4C7 18 10 18.4 12 20c2-1.6 5-2 8.5-1.8V4.8C17 4.6 14 5 12 6.5zM12 6.5V20',gauge:'M4.2 17a9 9 0 1 1 15.6 0M12 13l4-5M12 13h.01',board:'M3 4h18v12H3zM12 16v4M8 20h8M7 8h6M7 11.5h9',tower:'M4 21V9l6-3v15M10 21V3l10 4v14M2.5 21h19M13.5 9.5h3M13.5 13h3M13.5 16.5h3',
 home:'M4 11.5 12 4.5l8 7M6 10v9.5h4.500v-6h3v6H18V10',go:'M4 12h15M13 6l6 6-6 6',find:'M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13M15.5 15.5l5 5',record:'M6 3h9l4 4v14H6zM9 12h7M9 16h7M9 8h3',close:'M5 5l14 14M19 5 5 19',lines:'M4 7h16M4 12h16M4 17h16',tool:'M14.5 6.5a4 4 0 0 1 5.3-3l-2.6 2.7 1.5 1.6L21.3 5a4 4 0 0 1-5.4 5L8 18a2.1 2.1 0 0 1-3-3z',walk:'M13 4.5h.01M9 21l2.5-6-2-2.5 1-5 3 1.5 2.5 2.5M9.5 12.5 7 11.5l1.5-3.5 2.5-.8M11.5 15l3 2 1 4',plan:'M4 20V5l15 15zM8 16v-2.5l2.5 2.5z',sound:'M4 9v6h4l5 4V5L8 9zM16.5 8.5a5 5 0 0 1 0 7',off:'M4 9v6h4l5 4V5L8 9zM16.5 9.5l5 5M21.5 9.5l-5 5'};
const ic=(k,s=20)=>`<svg class="mnI" viewBox="0 0 24 24" width="${s}" height="${s}" aria-hidden="true" focusable="false"><path d="${I[k]}"/></svg>`;
const link=(h,inside,o={})=>`<a href="${esc(url(h))}"${o.c?` class="${o.c}"`:''}${o.x||''}>${inside}</a>`;
/** How far they are with one page: done, open or nothing, and the part of it that is done. */
function state(p){
 const r=p?.r;if(!r)return{};const whole=!/[/.-]$/.test(r),mine=tries().filter(t=>{const k=t.kind+'/'+t.ref;return whole?k===r||r.startsWith('lesson/')&&k===r.replace('lesson/','check/'):k.startsWith(r)}),ok=mine.filter(t=>!t.open&&!t.left||t.place?.whole);
 if(whole)return{done:ok.length>0,open:mine.some(t=>t.open),n:mine.length};
 const keys=Object.keys(window.Catalog||{}).filter(k=>k.startsWith(r)&&!Catalog[k].r),got=new Set(ok.map(t=>t.kind+'/'+t.ref)).size;return{done:keys.length>0&&got>=keys.length,open:mine.length>0,got,all:keys.length,n:mine.length}}
/* ---------- what is in the drop-downs ---------- */
const W=id=>D().ways.find(w=>w.id===id),name=w=>T(w.t),ON=PATH.includes(lesson);
/** Says "you are here" to a screen reader, and to the styles. */
const mark=h=>h===lies()?' aria-current="page"':'';
/** What stands under a page: the steps of a lesson, the rooms of a walk, the calls in a building, the lessons of a safety course. [address, name, is it a step] */
const under=h=>{const p=D().pages[h];return!p?[]:p.st?p.st.map((t,i)=>[h+'#'+slug(t),T(t),i+1]):(p.k||[]).map(k=>typeof k==='string'?[`course/${k}.html?for=${p.for}`,T(D().pages[`course/${k}.html`].t),0]:[k[1],T(k[0]),0])};
const called=h=>{const p=D().pages[h];return p.st?T('{n} steps',{n:p.st.length}):T(p.kt,{n:p.k.length})};
/** A menu is short when all its pages fit in one list. Then the names of its sections are headings, and there is one thing less to press. */
const short=w=>w.sec.reduce((n,s)=>n+s.l.length,0)<16;
/** The section and the page they are in now, so a menu opens where they are. */
function standing(w){const is=lies(),i=w.sec.findIndex(s=>s.l.includes(is));return{i:Math.max(0,i),h:i<0?'':is}}
const doneMark=h=>{const s=state(D().pages[h]);return s.done?`<i class="mnDone" title="${esc(T('Done'))}"><span class="sr">${esc(T('Done'))}</span></i>`:s.open?`<i class="mnHalf" title="${esc(T('Started'))}"><span class="sr">${esc(T('Started'))}</span></i>`:''};
/** A page: its name leads to it, and the arrow beside it shows what is under it. */
const row=h=>{const n=under(h).length,t=T(D().pages[h].t);return`<li class="mnRow" data-row="${esc(h)}">${link(h,`<span>${esc(t)}</span><u data-state="${esc(h)}">${doneMark(h)}</u>`,{x:mark(h)})}${n?`<button type="button" data-do="kids" data-for="${esc(h)}" aria-expanded="false" aria-label="${esc(t+': '+called(h))}">${ic('next',16)}</button>`:''}</li>`};
const now=()=>{const a=here();return a.step?a.h+'#'+slug(D().pages[a.h]?.st?.[a.step-1]||''):HERE+location.search+location.hash};
const kids=h=>{const at=now();return`<ol class="mnKids${D().pages[h].st?' steps':''}">${under(h).map(([to,t,n])=>`<li>${link(to,`${n?`<i>${n}</i>`:''}<span>${esc(t)}</span>${/^course\/[\w-]+\.html\?/.test(to)?`<u data-state="${esc(to.split('?')[0])}">${doneMark(to.split('?')[0])}</u>`:''}`,{x:to===at?' aria-current="page"':''})}</li>`).join('')}</ol>`};
const home=w=>link(w.h,`<b>${esc(T(w.home))}</b>${ic('go',18)}`,{c:'mnHome',x:HERE===w.h?' aria-current="page"':''});
const list=w=>w.sec.map(s=>`<h3>${esc(T(s.t))}</h3><ul>${s.l.map(row).join('')}</ul>`).join('');
const madeBy=()=>`<p class="mnMade">${T('Created by <a href="https://jarretaorcutt.github.io/" rel="author me">Jarret Orcutt</a>, instructional designer. <a href="https://www.linkedin.com/in/jarret-orcutt" rel="me">LinkedIn</a>')} · ${link('instructor.html#cite',esc(T('How to cite')))}<br>${T('Frostline does not issue credentials, and no agency, college or publisher endorses it.')}<br>${T(bar.dataset.way==='safety'&&document.body.dataset.warn||WARN)}</p>`;

/* ---------- draw ---------- */
/** On a computer: up to three lists side by side, each opened by the one before it. */
function drop(){
 const w=W(view),at=standing(w),flat=short(w),one=flat&&!w.sec.some(s=>s.l.some(h=>under(h).length));
 panel.innerHTML=`<div class="mnDrop${flat?' flat':''}${one?' one':''}"><div class="mnCols"><div class="mnCol" data-col="0">${home(w)}${flat?list(w):`<ul>${w.sec.map((s,i)=>`<li class="mnRow"><button type="button" class="mnSec" data-do="sec" data-i="${i}" aria-expanded="false"><span>${esc(T(s.t))}</span>${ic('next',16)}</button></li>`).join('')}</ul>`}</div>${flat?'':'<div class="mnCol" data-col="1"></div>'}${one?'':'<div class="mnCol" data-col="2"></div>'}</div>${madeBy()}</div>`;
 if(!flat)section(at.i);const first=at.h&&under(at.h).length?at.h:(flat?w.sec.flatMap(s=>s.l):w.sec[at.i].l).find(h=>under(h).length);page(first||'');
 const cur=$('[aria-current]',panel);cur?.scrollIntoView({block:'nearest'});sit()}
function section(i){const w=W(view);for(const b of $$('.mnSec',panel)){const on=+b.dataset.i===i;b.classList.toggle('on',on);b.setAttribute('aria-expanded',String(on))}
 const s=w.sec[i],c=$('[data-col="1"]',panel);c.innerHTML=`<h3>${esc(T(s.t))}</h3><ul>${s.l.map(row).join('')}</ul>`;c.scrollTop=0;page('')}
function page(h){
 const c=$('[data-col="2"]',panel);if(!c)return;for(const r of $$('.mnRow[data-row]',panel)){const on=r.dataset.row===h;r.classList.toggle('on',on);$('button',r)?.setAttribute('aria-expanded',String(on))}
 c.dataset.of=h;c.innerHTML=h?`<h3>${esc(T(D().pages[h].t))} <small>${esc(called(h))}</small></h3>${kids(h)}`:'';c.scrollTop=0;c.classList.toggle('none',!h)}
/** Under the name on the bar that opened it, and never past the edge of the window. */
function sit(){const d=$('.mnDrop',panel);if(!d)return;const r=bar.getBoundingClientRect(),a=$(`nav [data-view=${view}]`,bar)?.getBoundingClientRect(),W1=document.documentElement.clientWidth;panel.style.top=Math.max(0,r.bottom)+'px';panel.style.setProperty('--room',innerHeight-Math.max(0,r.bottom)+'px');d.style.left=Math.max(10,Math.min((a?.left||0)-6,W1-d.offsetWidth-10))+'px'}
/** On a phone: the six names, and each opens in place. One thing under the other, never two screens. */
function tree(){
 const cur=bar.dataset.way;
 panel.innerHTML=`<div class="mnTree"><h2 class="sr" tabindex="-1">${esc(T('Menu'))}</h2>${D().ways.map(w=>`<section><button type="button" class="mnWay" data-do="way" data-id="${w.id}" aria-expanded="false">${ic(w.i,22)}<b>${esc(name(w))}</b>${ic('next',18)}</button><div class="mnIn" hidden></div></section>`).join('')}<div class="mnMore">${link('report.html',ic('record')+`<b>${esc(T('My record'))}</b>`)}${link('index.html',ic('home')+`<b>${esc(T('Front page'))}</b>`)}${link('map.html',ic('map')+`<b>${esc(T('The whole site'))}</b>`)}<button type="button" data-do="sound" aria-pressed="${!window.FrostSound?.muted}">${ic(window.FrostSound?.muted?'off':'sound')}<b>${esc(T('Sound'))}</b></button></div>${madeBy()}</div>`;
 const to=view==='all'?cur:view,b=to&&$(`.mnWay[data-id=${to}]`,panel);if(!b)return;fold(b);const w=W(to),at=standing(w);
 if(!short(w)&&at.h){const s=$(`.mnSec[data-i="${at.i}"]`,panel);if(s)fold(s)}const k=at.h&&$(`[data-do=kids][data-for="${CSS.escape(at.h)}"]`,panel);if(k&&under(at.h).length)fold(k);$('[aria-current]',panel)?.scrollIntoView({block:'center'})}
/** Opens or closes one line of the list on a phone. Another one that was open beside it closes, so the list stays short. */
function fold(b,quiet){
 const open=b.getAttribute('aria-expanded')!=='true',act=b.dataset.do,box=act==='kids'?b.closest('li'):b.parentElement;let into=[...box.children].find(e=>e.matches('.mnIn'));
 if(open&&!quiet){const mates=act==='way'?'.mnWay':act==='sec'?'.mnSec':'[data-do=kids]';for(const o of $$(mates+'[aria-expanded=true]',act==='way'?panel:act==='kids'?box.parentElement:b.closest('.mnIn')))if(o!==b)fold(o,true)}
 if(!into){into=document.createElement('div');into.className='mnIn';box.append(into)}
 if(open&&!into.firstChild){
  if(act==='way'){const w=W(b.dataset.id);into.innerHTML=home(w)+(short(w)?list(w):w.sec.map((s,i)=>`<div class="mnPart"><button type="button" class="mnSec" data-do="sec" data-i="${i}" data-id="${w.id}" aria-expanded="false"><span>${esc(T(s.t))}</span>${ic('next',16)}</button></div>`).join(''))}
  else if(act==='sec')into.innerHTML=`<ul>${W(b.dataset.id).sec[+b.dataset.i].l.map(row).join('')}</ul>`;
  else into.innerHTML=kids(b.dataset.for)}
 into.hidden=!open;b.setAttribute('aria-expanded',String(open));b.classList.toggle('on',open);
 if(open&&!quiet){const r=b.getBoundingClientRect(),p=panel.getBoundingClientRect();if(r.top<p.top||r.top>p.bottom-160)b.scrollIntoView({block:'start',behavior:calm.matches?'auto':'smooth'})}}
const draw=()=>{panel.className='mnPanel '+(slim.matches?'mnFull':'mnFloat');slim.matches?tree():drop();panel.setAttribute('aria-label',view==='all'?T('Menu'):name(W(view)))};
/** What they did is read a moment later, from the two files with the names of everything. The marks come in then, and nothing moves. */
const ticks=()=>{if(view)for(const u of $$('[data-state]',panel))u.innerHTML=doneMark(u.dataset.state)};
addEventListener('resize',()=>{if(view&&!slim.matches)sit()});addEventListener('scroll',()=>{if(view&&!slim.matches)sit()},{passive:true});

/** Every text in a list of texts, through T. */
const said=x=>typeof x==='string'?T(x):Array.isArray(x)?x.map(said):Object.fromEntries(Object.entries(x||{}).map(([k,v])=>[k,said(v)]));
/** Can this device and this line carry a big moving picture without being asked? Everybody else gets a button. The front page asks the same for its machine. */
const strong=()=>{const n=navigator.connection||{};return!n.saveData&&!/2g|3g/.test(n.effectiveType||'')&&(navigator.hardwareConcurrency||4)>=4&&(navigator.deviceMemory||4)>=4};
/** The town, drawn into a box by city.js, with what this student did: on the front page and on map.html. Only one lives at a time.
    It gives back {stop(), back(), hold(on), at}. hold keeps it still, for a page with another moving picture. `at` is what City.show gave, once it is there. */
const towns=[];
function live(box,still){
 const d=D(),t={box,at:null,held:false,back:()=>!!t.at?.back(),hold(on){t.held=on;t.at?.hold?.(on)},stop(){const i=towns.indexOf(t);if(i<0)return;towns.splice(i,1);t.at?.stop();t.at=null;towns.at(-1)?.start()},
  start(){
   if(t.at||t!==towns.at(-1)||!window.City||!box.isConnected)return;const to=go(),next=d.pages[to.h]?to.h:to.h.split(/[#?]/)[0],door=x=>({t:T(x.t),say:T(x.say),h:x.h}),shelf=id=>door(d.shelves.find(s=>s.id===id)),way=id=>door(d.ways.find(w=>w.id===id));   // the town knows pages, not steps
   t.at=City.show(box,{places:Object.entries(d.pages).filter(([h])=>!W('safety').sec.some(s=>s.l.includes(h))).map(([h,p])=>{const s=state(p);return{h,t:T(p.t),say:T(p.say||''),state:s.done?'done':s.open?'open':'',part:s.done?1:s.all?(s.got||0)/s.all:0}}),here:lies(),next,
    doors:{lessons:way('learn'),exam:way('pass'),work:shelf('work'),lab:shelf('lab'),teach:way('teach')},words:{...said(d.town),next:call(to),design:shelf('build').say},calm:calm.matches,wait:!strong(),still,
    go(h){visit(url(h===next?to.h:h))}});t.at.hold?.(t.held)}};
 for(const x of towns){x.at?.stop();x.at=null}towns.push(t);
 if(window.City)t.start();else if(d.has.city)bring('city.js').then(()=>t.start()).catch(()=>{});
 return t}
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
 if(!pushed)return;if(over==='find'?window.Find?.up?.():false){history.pushState({mn:1},'');return}   // Back closes one thing at a time: the hit or the card, then what is under it
 pushed=false;over==='find'?window.Find?.close():close()});
const face=on=>{const s=$('.mnSite',bar);s.classList.toggle('mnShut',on);$('span',s).textContent=on?T('Close'):T('Menu');$('.mnI path',s)?.setAttribute('d',on?I.close:I.lines);s.setAttribute('aria-expanded',String(on))};
let turn=0,coming=null,wait=0,full=false;
async function open(id,from){
 const me=++turn;if(!D()?.ways.some(w=>w.id===id)&&id!=='all')id=bar.dataset.way||'learn';coming?.();coming=()=>{coming=null;from?.classList?.remove('mnSoon');from?.removeAttribute?.('aria-busy')};
 if(!ready||!panel?.isConnected||!D()){from?.classList?.add('mnSoon');from?.setAttribute?.('aria-busy','true')}
 try{await all()}catch{if(me===turn){coming?.();if(from?.href)location.href=from.href}return}
 if(me!==turn)return;coming();   // Escape or another press came in between
 if(id==='all'&&!slim.matches)id=bar.dataset.way||'learn';if(view===id)return;
 if(!view){opener=from||focus();full=slim.matches;full?cover('menu',true):lift(true);window.Find?.close?.(true)}
 view=id;panel.hidden=false;draw();
 for(const b of buttons()){b.setAttribute('aria-expanded',String(b.dataset.view===id));b.setAttribute('aria-controls','mn-panel')}if(full)face(true);
 names().then(ticks).catch(()=>{});
 document.dispatchEvent(new CustomEvent('menu:open',{detail:{view:id}}))}
/** On a computer the page stays where it is. Only a dialog steps aside, because it would lie over the menu, and a bar that waits out of sight comes up. */
function lift(on){
 if(on){boxes=$$('dialog[open]');for(const d of boxes)d.close();if(bar.parentNode!==document.body){const at=focus();spot0=document.createComment('menu');bar.before(spot0);host.before(bar);if(bar.contains(at))at.focus({preventScroll:true})}bar.classList.add('mnUp')}
 else{bar.classList.remove('mnUp');if(spot0){spot0.replaceWith(bar);spot0=null}}}
let spot0=null;
/** Into the list: the line they are on, or the first one. */
const enter=()=>{if(!view)return;const e=full?$('.mnTree h2',panel):stops()[0];e?.focus({preventScroll:true})};
function close(keep){
 clearTimeout(wait);if(!view)return;const l=boxes;view='';panel.hidden=true;panel.innerHTML='';for(const b of buttons())b.setAttribute('aria-expanded','false');
 if(full){face(false);cover('menu',false,keep)}else{lift(false);if(!keep)for(const d of l)if(d.isConnected&&!d.open)d.showModal();boxes=[]}
 if(!keep)[opener,...$$('.mnDock'),$('.mnSite',bar)].find(e=>e?.isConnected&&e.getClientRects().length)?.focus({preventScroll:true});
 opener=null;document.dispatchEvent(new CustomEvent('menu:close',{detail:{on:!!keep}}))}   // on: they are going somewhere else on this page

/* ---------- the pointer: once a menu is open, going over another name or another line is enough ---------- */
const mouse=e=>e.pointerType==='mouse'&&view&&!full;
bar.addEventListener('pointerover',e=>{const a=e.target.closest('nav [data-view]');clearTimeout(wait);if(!mouse(e)||!a||a.dataset.view===view)return;wait=setTimeout(()=>{if(view)open(a.dataset.view,a).then(()=>{opener=a})},110)});
/** Somebody on the way to the list beside it crosses other lines. So a pointer that moves sideways gets more time. */
let px=0,py=0;function aim(e){
 if(!mouse(e))return;const dx=e.clientX-px,dy=e.clientY-py;px=e.clientX;py=e.clientY;const r=e.target.closest?.('.mnRow');clearTimeout(wait);if(!r||r.classList.contains('on')||$('.mnSec.on',r))return;
 const b=$('.mnSec,[data-do=kids]',r);wait=setTimeout(()=>{if(!view||!r.isConnected)return;if(b?.matches('.mnSec')){section(+b.dataset.i);const f=W(view).sec[+b.dataset.i].l.find(h=>under(h).length);if(f)page(f)}else if(b)page(b.dataset.for)},dx>Math.abs(dy)*.6&&dx>0?300:70)}
document.addEventListener('pointerdown',e=>{if(view&&!full&&!host.contains(e.target)&&!bar.contains(e.target))close(true)},true);
document.addEventListener('focusin',e=>{if(view&&!full&&!host.contains(e.target)&&!bar.contains(e.target))close(true)});

/* ---------- pressing things ---------- */
const plain=e=>!(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||e.button>0);
function press(e){
 const a=e.target.closest('a,button');if(!a)return;const act=a.dataset.do;clearTimeout(wait);
 if(act==='sound'){const S=window.FrostSound;S?.setMuted(!S.muted);a.setAttribute('aria-pressed',String(!S?.muted));$('svg',a).outerHTML=ic(S?.muted?'off':'sound');return}
 if(full&&act){fold(a);return}
 if(act==='sec'){section(+a.dataset.i);const f=W(view).sec[+a.dataset.i].l.find(h=>under(h).length);if(f)page(f);return}
 if(act==='kids'){page(a.dataset.for);if(!e.detail)$('[data-col="2"] a',panel)?.focus();return}
 if(!plain(e)||a.tagName!=='A')return;e.preventDefault();visit(a.href)}
bar.addEventListener('click',e=>{
 const a=e.target.closest('a');if(!a||!plain(e))return;
 if(a.classList.contains('mnFind')){e.preventDefault();find(a,'');return}
 if(a.classList.contains('mnGo')&&rough()){e.preventDefault();a.classList.add('mnSoon');names().catch(()=>{}).then(()=>{a.classList.remove('mnSoon');visit(url(go().h))});return}   // the exact place needs the names of everything
 if(!a.dataset.view){if(over||view){e.preventDefault();visit(a.href)}return}
 e.preventDefault();clearTimeout(wait);const v=a.dataset.view;if(view===v||view&&full)close();else open(v,a).then(()=>{if(view===v)opener=a})});
/** The search is drawn by find.js. "/" and Ctrl K open it too, but not while somebody is writing. Without find.js, the list of everything opens. */
/* From the press to the moment the field is there, every key is kept in window.mnKeys (make_site.py, LATE). The page behind gets none of them: on the exam a digit is an answer. Find takes them with typed(). */
function find(from,text){
 if(window.Find?.on){Find.open(from,text);return}
 const k=window.mnKeys||(window.mnKeys={t:''}),a=$('.mnFind',bar),still=()=>window.mnKeys===k;turn++;coming?.();
 if(window.Find){Find.open(from,text);return}a.classList.add('mnSoon');a.setAttribute('aria-busy','true');
 const list=()=>{if(still()){window.mnKeys=null;location.href=url('map.html')}};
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
 const a=e.target.closest?.('.mnDock');if(!a||!plain(e)||e.defaultPrevented)return;e.preventDefault();e.stopPropagation();open(slim.matches?'all':a.dataset.view||bar.dataset.way,a).then(()=>{if(view&&!full)$(`nav [data-view=${view}]`,bar)?.focus({preventScroll:true});opener=a})});

/* ---------- keys: arrows go where they point, Escape closes, Tab goes through everything and on in the bar ---------- */
const stops=()=>$$('a[href],button',panel).filter(e=>!e.disabled&&e.getClientRects().length);
addEventListener('keydown',e=>{
 const at=focus(),inBar=bar.contains(at),inside=view&&panel.contains(at);
 if(view&&asks(e)){e.preventDefault();e.stopImmediatePropagation();find($('.mnFind',bar),'');return}   // the search opens from an open menu too
 if(e.key==='Escape'&&coming&&!view){e.preventDefault();e.stopImmediatePropagation();turn++;coming();return}   // a menu that is still on its way
 if(e.key==='Escape'&&view){e.preventDefault();e.stopImmediatePropagation();close();return}
 if(view&&(inBar||inside||full))e.stopImmediatePropagation();   // the page behind has keys of its own
 if(e.key===' '&&at?.getAttribute('role')==='button'&&inBar){e.preventDefault();at.click();return}
 const nav=$$('nav a',bar).filter(x=>x.getClientRects().length),mine=view&&!full&&$(`nav [data-view=${view}]`,bar);
 if(e.key==='Tab'&&mine){   // the list stands right after its name on the bar
  const l=stops();if(!e.shiftKey&&at===mine){e.preventDefault();l[0]?.focus();return}if(e.shiftKey&&at===l[0]){e.preventDefault();mine.focus();return}
  if(!e.shiftKey&&at===l.at(-1)){e.preventDefault();const to=nav[nav.indexOf(mine)+1]||$('.mnFind',bar);close(true);to.focus();return}}
 if(e.ctrlKey||e.metaKey||e.altKey||!/^(Arrow|Home$|End$)/.test(e.key))return;
 if(inBar&&at.closest('nav')){
  const i=nav.indexOf(at);if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();const b=nav[(i+(e.key==='ArrowRight'?1:-1)+nav.length)%nav.length];b.focus();if(view)open(b.dataset.view,b).then(()=>{opener=b})}
  else if(e.key==='ArrowDown'){e.preventDefault();(view===at.dataset.view?Promise.resolve():open(at.dataset.view,at)).then(()=>{if(view){opener=at;enter()}})}return}
 if(!inside)return;
 e.preventDefault();const col=at.closest('.mnCol'),li=at.closest('li'),k=li&&$('[data-do=kids],.mnSec',li);
 if(full){if(e.key==='ArrowRight'&&at.dataset.do&&at.getAttribute('aria-expanded')==='false'||e.key==='ArrowLeft'&&at.getAttribute('aria-expanded')==='true'){fold(at);return}if(e.key==='ArrowRight'&&k&&k!==at){k.focus();return}}
 else if(col&&e.key==='ArrowRight'){if(!k)return;press({target:k,detail:1});const c=k.matches('.mnSec')?'1':'2';$(`[data-col="${c}"] a`,panel)?.focus();return}
 else if(col&&e.key==='ArrowLeft'){const c=+col.dataset.col,to=c===2&&$('.mnRow.on>a',panel)||c&&$('.mnSec.on',panel);(to||mine)?.focus();return}
 const l=(col&&!full?$$('a[href],.mnSec',col):stops().filter(x=>!x.matches('[data-do=kids]')||x===at)).filter(x=>x.getClientRects().length),i=l.indexOf(at),to=e.key==='Home'?l[0]:e.key==='End'?l.at(-1):l[i+(e.key==='ArrowDown'?1:e.key==='ArrowUp'?-1:0)];
 if(to){to.focus();to.scrollIntoView({block:'nearest'})}else if(e.key==='ArrowUp')(mine||$('.mnSite',bar)).focus()},true);
/* An old browser without `inert`: bring the focus back to the menu when it leaves. */
if(!('inert' in HTMLElement.prototype))document.addEventListener('focusin',e=>{if(view&&full&&!host.contains(e.target)&&!bar.contains(e.target))stops()[0]?.focus()});
addEventListener('pagehide',()=>{leaving=true;window.Find?.close?.(true);close(true);pushed=false});addEventListener('pageshow',()=>{leaving=false});addEventListener('hashchange',()=>{if(view){pushed=false;close(true)}});
slim.addEventListener?.('change',()=>{if(!view)return;const v=view,o=opener;close(true);open(v,o)});   // a phone was turned

/* The other language, once the page says there is one: <link rel="alternate" hreflang="es"> in its head. */
const other=$(`link[rel=alternate][hreflang^=${document.documentElement.lang.startsWith('es')?'en':'es'}]`),lang=$('.mnLang',bar);
if(other&&lang){const es=other.hreflang.startsWith('es');lang.href=other.href;lang.lang=lang.hreflang=es?'es':'en';lang.textContent=es?'ES':'EN';lang.title=es?'Español':'English';lang.setAttribute('aria-label',lang.title);lang.hidden=false}

window.Menu={open,close,here,go,why,find,cover,visit,typed,strong,town:(box,still)=>Promise.all([words(),window.Catalog||bring('catalog.data.js'),window.Tally||bring('tally.js')]).then(()=>live(box,still)),root:ROOT,get view(){return view},get panel(){return panel},get city(){return towns.at(-1)?.at||null}};
document.dispatchEvent(new CustomEvent('menu:ready'));
/* A press that came before this file did (make_site.py, LATE). */
const early=window.mnEarly;if(early){window.mnEarly=null;early.classList.remove('mnSoon');early.classList.contains('mnFind')?find(early,''):early.isConnected&&open(early.dataset.view||'all',early)}
})();
