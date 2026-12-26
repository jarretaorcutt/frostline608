/* Where things come from. Draws the sources, the skill and the "Tell us" link the same way under every question on the site.

   Cite.line({src:[['cfr82-156','paragraph (b)']],skill:'cyc-05',where:'Step 6: The big drop',at:'the-big-drop',says:'...'})
                      one quiet line. `where` is the place on this page, `at` the part of the address after #, `says` the words that may be wrong
   Cite.able(id)      the line that says which skill something teaches, or null
   Cite.list(src)     the same sources one to a row: who wrote it, when, and what kind of source it is (`label` in the source, or its `kind`)
   Cite.tell({...})   the address of a form on GitHub with the page, the place and the words filled in. Nothing is sent until someone presses the button there
   Cite.note({...})   the same thing as plain text, for someone with no GitHub account

   It reads window.Sources and window.Skills. An id it does not know is left out without a word, so a page still works when the data is not there. */
(function(){
'use strict';
const NEW='https://github.com/jarretaorcutt/frostline608/issues/new',SITE='https://jarretaorcutt.github.io/frostline608/';
const KIND={law:'Law',government:'Government',standard:'Standard',maker:'Manufacturer',research:'Research',book:'Book',trade:'Trade',school:'School'};
const T=(t,s)=>window.T?window.T(t,s):s?t.replace(/\{([a-z]\w*)\}/gi,(m,k)=>k in s?s[k]:m):t;
const el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e};
const plain=t=>String(t||'').replace(/<\/(p|li|h\d|div)>/gi,'\n').replace(/<[^>]+>/g,'').replace(/&nbsp;/g,' ').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&#39;/g,"'").replace(/&amp;/g,'&').replace(/[ \t]+/g,' ').replace(/\s*\n\s*/g,'\n').trim();

/** The sources this page knows, as [source, place]. */
const known=src=>(src||[]).map(s=>[].concat(s)).map(([id,at])=>[window.Sources?.[id],at||'']).filter(([s])=>s);
/** A short name for a small line: its own, or the title up to the colon, such as 40 CFR 82.156. */
const short=s=>s.short||(/^(.{8,60}?): /.exec(s.title)||[])[1]||s.title;
/** Where the site begins, seen from this page. An address like library.html#sugarman starts there. */
const HOME=(document.currentScript?.src||'').replace(/cite\.js.*$/,'');
/** A link that opens in a new tab, so nobody loses their place, and says so. One that leaves the site also gets the small arrow. */
function out(href,text,cls){const own=!/^[a-z]+:/i.test(href),a=el('a',(own?'':'out')+(cls?' '+cls:''),text);a.href=own?HOME+href:href;a.target='_blank';a.rel='noopener';a.append(el('span','sr',' ('+T('opens in a new tab')+')'));return a}

/** The page as the public knows it. A copy opened from a folder gives the public address too, never the folder's name. */
function page(at){const own=document.querySelector('link[rel=canonical]')?.href,here=location.protocol==='file:'?SITE:location.origin+location.pathname;return(own||here)+(at?'#'+at:'')}
const place=({where,at})=>[plain(where),document.documentElement.lang&&!/^en/i.test(document.documentElement.lang)?`(${document.documentElement.lang})`:'',page(at)].filter(Boolean).join(' ');
const name=()=>document.querySelector('.play-name,h1')?.textContent.trim()||document.title.split('|')[0].trim();
function tell(o={}){const q=new URLSearchParams({template:'mistake.yml',title:`Mistake: ${name()}${o.where?', '+plain(o.where):''}`.slice(0,120),where:place(o).slice(0,400)});if(o.says)q.set('says',plain(o.says).slice(0,1500));return NEW+'?'+q}
const note=(o={})=>`Something may be wrong on Frostline.\n\nWhere: ${name()}. ${place(o)}\n${o.says?`\nIt says:\n${plain(o.says)}\n`:''}\nWhat is right:\n\nWhere I saw that:\n`;

/** Copy, even from a page opened as a file, where the clipboard may be closed. Gives back false when neither way works. */
async function copy(text){
 try{await navigator.clipboard.writeText(text);return true}catch{}
 const t=el('textarea');t.value=text;t.readOnly=true;t.style.cssText='position:fixed;left:-99em;top:0';document.body.append(t);const was=document.activeElement;t.select();let ok=false;try{ok=document.execCommand('copy')}catch{}t.remove();was?.focus?.({preventScroll:true});return ok}

/** "Something wrong? Tell us", and a button for people with no GitHub account. `o` may be a function, so the words are the ones on show when it is used. */
function wrong(o={}){
 const now=()=>typeof o==='function'?o():o,p=el('p','cite-tell',T('Something wrong?')+' '),a=out(tell(now()),T('Tell us')),b=el('button','',T('Copy this')),said=el('span','cite-said');
 a.title=T('Opens a form on GitHub with this page filled in. Nothing is sent until you press the button there.');b.type='button';b.title=T('No GitHub account? Copy it and give it to your teacher.');said.setAttribute('role','status');
 a.addEventListener('pointerdown',()=>a.href=tell(now()));a.addEventListener('focus',()=>a.href=tell(now()));
 b.onclick=async()=>{const text=note(now());if(await copy(text)){b.textContent=T('Copied');said.textContent=' '+T('Paste it in a message to your teacher.')}else if(!p.nextElementSibling?.matches('.cite-text')){const t=el('textarea','cite-text');t.readOnly=true;t.rows=5;t.value=text;t.setAttribute('aria-label',T('Copy this text'));p.after(t);t.select()}setTimeout(()=>b.textContent=T('Copy this'),4000)};
 p.append(a,' ',b,said);return p}

const able=id=>{const can=window.Skills?.[id]?.can;return can?el('p','cite-skill',T('Skill')+': '+T(can)+'.'):null};
/** The name of a refrigerant stays on one line. */
const whole=t=>String(t).split(/(\bR-\d\w*)/).map((x,i)=>i%2?el('span','cite-nb',x):x);
function line({src,skill,where,at,says}={}){
 const box=el('div','cite'),list=known(src),can=able(skill);
 if(list.length){const p=el('p','cite-src',(list.length>1?T('Sources'):T('Source'))+': ');list.forEach(([s,at],i)=>{if(i)p.append('; ');const n=short(s);p.append(s.url?out(s.url,n):el('cite','',n));if(at)p.append(...whole(', '+T(at)))});p.append('.');box.append(p)}
 if(can)box.append(can);
 box.append(wrong(()=>({where,at,says:typeof says==='function'?says():says})));return box}

function list(src){
 const ul=el('ul','cite-list');
 for(const [s,at] of known(src)){const li=el('li',s.kind||''),by=[s.by,s.edition,!String(s.edition||'').includes(s.year)&&s.year,!s.url&&s.isbn&&'ISBN '+s.isbn].filter(Boolean).join(', '),kind=s.label?s.label[0].toUpperCase()+s.label.slice(1):KIND[s.kind];
  li.append(s.url?out(s.url,s.title):el('cite','',s.title));if(at)li.append(...whole(', '+T(at)));li.append('. ');if(by)li.append(el('span','by',by+'. '));if(kind)li.append(el('span','kind',T(kind)));ul.append(li)}
 return ul.children.length?ul:null}

window.Cite={line,list,able,tell,note,wrong,known,short,KIND};
})();
