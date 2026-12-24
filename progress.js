/* What this browser remembers about a student, and where the pages show it: finished lessons, the step they stopped on, and how far they are in each tool.
   No account and no network. Lessons and tools write their own records. This file reads them and paints:
   a[data-m] a lesson, a[data-p] a tool, [data-count] and [data-group] totals, [data-seg] the pipe, [data-resume] the card that says what is next, [data-mine] a link to My record once there is something in it.
   record.js keeps every try. Work that came in with a file from another computer is only there, so the tools ask it too. Starting over is on My record. */
(()=>{'use strict';
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const DONE='frostline-course-1',STEP='frostline-play-1',LAST='frostline-last-1';
const read=k=>{try{const d=JSON.parse(localStorage.getItem(k));return d&&typeof d==='object'&&!Array.isArray(d)?d:{}}catch{return{}}};
const write=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}};
/** A finished lesson and its score. A better score later replaces it. */
function finish(slug,score){const d=read(DONE);d[slug]=Math.max(d[slug]||0,score);write(DONE,d);paint()}

/** The tries of one kind, from record.js. */
const tries=kind=>window.Record?window.Record.tries({kind}):[],real=t=>t.end&&!t.left;

/* Each tool keeps its own record. These turn a record into [done, a few words, how much of it 0 to 1], or 0 when there is nothing to say. */
const TOOL={
 sim(){const n=new Set([...(read('frostline-608-1').best||[]).map((b,i)=>b?'job-'+(i+1):''),...tries('sim').filter(t=>real(t)&&/^job-/.test(t.ref)).map(t=>t.ref)].filter(Boolean)).size;return n?[n>=4,n<4?`${n} of 4 calls done`:'Done',n/4]:0},
 exam(all){const old=Object.entries(read('frostline-exam').q||{}).filter(([,r])=>r?.n).map(([id])=>'exam/'+id),q=new Set([...old,...[...tries('exam'),...tries('mock')].flatMap(t=>t.items.map(i=>i.id))]).size;return q?[q>=+all,`${Math.min(q,+all)} of ${all} answered`,q/all]:0},
 bench(){const s=read(STEP),k=['recover','repair','evacuate'],n=k.filter(x=>s['bench-'+x]?.done).length;return n?[n===3,n<3?`${n} of 3 parts done`:'Done',n/3]:k.some(x=>s['bench-'+x])?[false,'Started',.1]:0},
 lab(id){const w=tries('lab').some(t=>t.ref===id&&real(t))?{done:true}:read('frostline-studio-1').work?.[id];return w?[!!w.done,w.done?'Done':'Started',.5]:0}
};

/** The small round badge on a tile's picture. */
function badge(a,done,text,part=0){const tile=a.closest('.tile'),pic=tile&&$('.pic',tile);if(!pic)return;let b=$('.seen',pic);
 if(!b){b=document.createElement('span');pic.append(b)}b.className='seen'+(done?' done':text?' part':'');b.hidden=!text;b.textContent=text;b.setAttribute('aria-hidden','true');b.style.setProperty('--at',part*100+'%')}
/** The same words for a screen reader, inside the link. */
function spoken(a,text){let s=$('.sr',a);if(!s){if(!text)return;s=document.createElement('span');s.className='sr';a.append(s)}s.textContent=text?` (${text})`:''}
/** Change a line of text, and remember what the page said at first. */
function say(e,text){e.dataset.was??=e.textContent;e.textContent=text||e.dataset.was}
const nameOf=a=>[...a.childNodes].filter(c=>c.nodeType===3).map(c=>c.data).join('').trim();

function paint(){
 const done=read(DONE),steps=read(STEP),last=read(LAST).lesson,links=$$('a[data-m]'),all=[...new Map(links.map(a=>[a.dataset.m,a])).values()];
 const at=a=>{const s=steps[a.dataset.m],n=+a.dataset.n||0;return !done[a.dataset.m]&&s&&!s.done&&s.step>0&&n?Math.min(s.step+1,n):0};
 for(const a of links){const d=!!done[a.dataset.m],k=at(a),n=+a.dataset.n;a.classList.toggle('done',d);spoken(a,d?'finished':k?`on step ${k} of ${n}`:'');badge(a,d,d?'Done':k?`Step ${k} of ${n}`:'',k/n||0)}
 for(const a of $$('a[data-p]')){const [k,x]=a.dataset.p.split(':'),r=TOOL[k]?.(x)||[false,'',0];a.classList.toggle('done',r[0]);spoken(a,r[1].toLowerCase());badge(a,...r)}
 const n=all.filter(a=>done[a.dataset.m]).length;
 for(const e of $$('[data-count]'))say(e,n&&`${n} of ${all.length} finished`);
 for(const e of $$('[data-group]')){const g=$$('a[data-m]',e.closest('section')),k=g.filter(a=>done[a.dataset.m]).length;say(e,k&&`${k} of ${g.length} done`)}
 for(const e of $$('[data-seg]')){const s=e.dataset.seg;e.className=done[s]?'done':steps[s]?.step>0?'part':''}
 for(const e of $$('[data-mine]'))e.hidden=!(n||all.some(at)||window.Record?.tries().length);

 // What to open next: the lesson they left open, then any they began, then the first one left after the last they finished, then the first one left.
 const open=a=>!done[a.dataset.m],seen=all.findIndex(a=>a.dataset.m===last);
 const next=all.find(a=>a.dataset.m===last&&open(a))||all.find(at)||(seen>=0&&all.slice(seen+1).find(open))||all.find(open);
 if(!all.length||!(n||all.some(at)||seen>=0))return;
 for(const box of $$('[data-resume]')){
  const t=next||all[0],k=at(t),m=+t.dataset.n,here=k||t.dataset.m===last,txt=t.closest('.txt'),go=$('[data-continue]',box),meta=$('.meta',box),pic=$('img',box.closest('.lead')||box),src=t.dataset.pic;
  const put=(s,x)=>{const e=$(s,box);if(e&&x)e.textContent=x};
  put('.k',!next?'You finished every lesson':here?'Pick up where you left off':'Up next');put('h2',nameOf(t));put('.what',t.dataset.goal||(txt&&$('p',txt).textContent));
  if(meta&&k){meta.innerHTML=`<b class="three">3D</b> Step ${k} of ${m}<i class="track"></i>`;meta.lastChild.style.setProperty('--at',k/m*100+'%')}
  else if(meta&&txt)meta.innerHTML=$('.meta',txt).innerHTML;
  if(go){go.textContent=!next?'Go back to the first one':here?'Keep going':'Start this lesson';go.href=t.getAttribute('href')}
  if(pic&&src&&!pic.src.endsWith(src)){pic.src=src;pic.classList.toggle('tool',false)}}}

window.Progress={finish,paint};
const lesson=$('[data-quiz]')?.dataset.quiz;if(lesson)write(LAST,{lesson});
paint();addEventListener('storage',paint);addEventListener('pageshow',paint);
})();
