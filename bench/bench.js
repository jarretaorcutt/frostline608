/* The bench, part 9: the page. Three ways to use the same yard: Show me (guided, in three parts), I'll do it, and Find the problem. */
(function(){
'use strict';
const Rig=window.Rig,B=window.Bench,$=s=>document.querySelector(s),host=$('[data-bench]'),modes=$('.modes'),nav=$('.chapters'),KEY='frostline-play-1';
const CHAPTERS=[['recover','Recover'],['repair','Open and test'],['evacuate','Evacuate and charge']],MODES=[['show','Show me'],['job','I’ll do it'],['find','Find the problem']];
const saved=()=>{try{return JSON.parse(localStorage.getItem(KEY))||{}}catch{return{}}};let on=null,mode='show',chapter='recover';
/* What the address calls the thing on the stage: recover, job or find-b. A case goes by a letter, so the address does not give the fault away. A link may also use its name, #find-wet. A step comes after it: #recover/name-of-the-step. */
const CASES={a:'leak',b:'wet',c:'oil'};let word='';
function close(){try{on?.stop?.();on?.rig.close()}catch(e){console.error(e)}on=null;host.className='play'}
/** Put something on the stage: a chapter of the guided run, 'job', 'find' for the next case, or 'find-b' for that one. */
function open(k){
 close();const guided=CHAPTERS.some(c=>c[0]===k);mode=guided?'show':k==='job'?'job':/^find/.test(k)?'find':'show';if(mode==='show')chapter=guided?k:chapter;
 if(mode==='job'){word='job';on=B.free(host)}
 else{const c=k.split('-')[1],L=mode==='find'?B.find(CASES[c]||c):B[chapter](),step=asked()===k?location.hash.replace(/^#[^/]*/,''):'';L.at=word=mode==='show'?chapter:'find-'+Object.keys(CASES).find(c=>L.slug==='bench-find-'+CASES[c]);on=Rig.play(host,L,step&&'#'+word+step)}
 Rig.current=on;if(!on)host.innerHTML='<p class="play-none">Your browser cannot show the 3D bench. The whole job is written out below, and the deeper page of each step is under it.</p>';
 paint();if(location.hash!=='#'+word&&!location.hash.startsWith(`#${word}/`))history.replaceState(null,'','#'+word)}
const button=(t,cur,f,done)=>{const b=document.createElement('button');b.type='button';b.textContent=t;if(cur)b.setAttribute('aria-current','true');if(done)b.className='done';b.onclick=f;return b};
/** Opened by hand. On a phone the picture and the question then fill the screen. */
const go=k=>{open(k);if(!matchMedia('(min-width:900px)').matches)host.scrollIntoView({block:'start'})};
function paint(){const s=saved();modes.replaceChildren(...MODES.map(([k,t])=>button(t,k===mode,()=>go(k==='show'?chapter:k))));nav.replaceChildren(...(mode==='show'?CHAPTERS.map(([k,t])=>button(t,k===chapter,()=>go(k),s['bench-'+k]?.done)):[]))}
host.addEventListener('click',e=>{const b=e.target.closest('[data-chapter],[data-find]');if(!b)return;go(b.dataset.chapter||'find');host.querySelector('h2')?.focus({preventScroll:true})});
B.page={open,get on(){return on},get mode(){return mode}};
/** What the address asks for: a chapter, 'job', or 'find' with or without a case. */
const asked=()=>{const k=(location.hash.slice(1)||new URLSearchParams(location.search).get('part')||'').match(/^[a-z]+(-[a-z]+)?/)?.[0]||'';return[...CHAPTERS.map(c=>c[0]),'job','find'].includes(k.split('-')[0])?k:''};
addEventListener('hashchange',()=>{const k=location.hash&&asked();if(!on)return written();if(k===word)on.api?.find?.(location.hash);else if(k&&k!==mode)open(k)});
open(asked()||'recover');
/* The deeper page of every step stands written out under the job, chapter by chapter (make_site.py puts it there): for a browser without 3D, for a printer, and for anyone who would rather read. */
const written=()=>{const[,k,step='']=location.hash.match(/^#([a-z-]+)\/([a-z0-9-]+)/)||[];Rig.unfold('#'+(k||'').replace(/^find-([abc])$/,(m,c)=>'find-'+CASES[c])+'-'+step)};
const read=()=>{for(const s of document.querySelectorAll('.flat[data-of]')){const w=s.dataset.of,c=w.replace(/^find-/,''),L=c===w?B[w]():B.find(c);L.at=c===w?w:'find-'+Object.keys(CASES).find(k=>CASES[k]===c);Rig.under(L,!!on,s)}if(!on)written()};
window.requestIdleCallback?requestIdleCallback(read,{timeout:1500}):setTimeout(read,300);
if(on)document.addEventListener('click',e=>{if(e.target.closest('.benchDeep .flat-see'))host.scrollIntoView({block:'start'})});
})();
