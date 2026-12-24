/* The long lists, sources.html and skills.html: search as you type, narrow the list with a button, and open the right drawer when a link leads to one line.
   On the skills it also shows where the student stands. That comes from the record in this browser, and only when there is one. */
(()=>{'use strict';
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)],T=(t,s)=>window.T?window.T(t,s):t.replace(/\{([a-z]\w*)\}/gi,(m,k)=>k in s?s[k]:m);
const box=$('.lsFind'),input=$('#find'),out=$('output',box),chips=$$('button',box);
const plain=t=>t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[’']/g,'');
const groups=$$('.lsGroups details').map(d=>({d,n:$('summary span',d),all:0,open:false,rows:null}));
let only='',wait=0;
/** The words of every line, read once, the first time somebody searches. */
const read=()=>groups.forEach(g=>{if(g.rows)return;const name=plain($('h2',g.d).textContent);g.rows=$$('ul>li[id]',g.d).map(li=>({li,k:' '+li.dataset.k+' ',t:name+' '+plain(li.textContent)}));g.all=g.rows.length});
const busy=()=>!!(only||input.value.trim());
function draw(){
 read();const words=plain(input.value).split(/\s+/).filter(Boolean),on=busy();let sum=0;
 for(const g of groups){let k=0;for(const r of g.rows){const hit=(!only||r.k.includes(' '+only+' '))&&words.every(w=>r.t.includes(w));if(r.li.hidden===hit)r.li.hidden=!hit;k+=hit}
  sum+=k;g.d.hidden=!k;g.n.textContent=k}
 // A short answer stands open. A long one stays in its drawers, so the page does not turn into a wall.
 const wide=words.length>0&&sum<=80||groups.filter(g=>!g.d.hidden).length===1;for(const g of groups)g.d.open=on?wide:g.open;
 out.textContent=!on?'':sum?T('{n} found',{n:sum}):T('Nothing found. Try one word.')}
box.hidden=false;
input.oninput=()=>{clearTimeout(wait);wait=setTimeout(draw,90)};
input.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();clearTimeout(wait);draw()}};
chips.forEach(b=>b.onclick=()=>{only=b.dataset.only;chips.forEach(c=>c.setAttribute('aria-pressed',c===b));clearTimeout(wait);draw()});
groups.forEach(g=>$('summary',g.d).addEventListener('click',()=>{if(!busy())g.open=!g.d.open}));
/** A link to one line, such as sources.html#cfr82-156. If a search hides that line, the search is cleared first. */
const asked=()=>{const h=location.hash.slice(1);try{return decodeURIComponent(h)}catch{return h}};
function show(){const at=asked()&&document.getElementById(asked()),d=at&&at.closest('.lsGroups details');if(!d)return;
 if(at.hidden||d.hidden){input.value='';only='';chips.forEach(c=>c.setAttribute('aria-pressed',!c.dataset.only));draw()}
 const g=groups.find(x=>x.d===d);d.open=g.open=true;at.scrollIntoView({block:at===d?'start':'center'})}
addEventListener('hashchange',show);show();
// Paper shows what the search shows, with every drawer open.
let kept;addEventListener('beforeprint',()=>{kept=groups.map(g=>g.d.open);groups.forEach(g=>g.d.open=true)});addEventListener('afterprint',()=>kept&&groups.forEach((g,i)=>g.d.open=kept[i]));

/* ---------- where the student stands ---------- */
const note=$('[data-you]'),SAY={strong:'Strong',fair:'Getting there',weak:'Needs work'};
const bring=f=>new Promise((yes,no)=>{const s=document.createElement('script');s.src=f;s.onload=yes;s.onerror=no;document.head.append(s)});
async function stand(){const tries=window.Record&&Record.tries();if(!note||!tries||!tries.length)return;
 for(const f of['catalog.data.js','skills.data.js','tally.js'])await bring(f);
 let n=0;for(const s of window.Tally.skills(tries)){const li=document.getElementById(s.id);if(!li||!s.seen||!SAY[s.level])continue;const p=document.createElement('p');p.className='lsYou '+s.level;p.textContent=T('You: {how}, {r} of {n} right the first time',{how:T(SAY[s.level],{}).toLowerCase(),r:s.right,n:s.seen});li.firstElementChild.append(p);n++}
 note.hidden=!n}
stand().catch(()=>{});
})();
