/* The lab sheets: pick one, write your readings into it, and the page checks the sums from them. It prints with your numbers or without.
   Everything stays in this browser (frostline-sheets-1). Without this script the page still shows every sheet, and prints them all.
   LabSheets.work(sum,get)  works out a sum such as (3*wet-80-out)/2 from the readings.   LabSheets.fits(value,'<0' | '>3' | '-3..3' | '-tol..tol',get)   tests/sheets.js runs these in Node. */
(function(root){
'use strict';
/** Only names, numbers and + - * / ( ) count, so nothing else in a sum can run. A reading that is missing makes the answer NaN. */
function work(sum,get){
 const t=sum.match(/[a-z]\w*|\d+(?:\.\d+)?|[-+*/()]/g)||[];let i=0;
 const one=()=>{const x=t[i++];if(x==='('){const v=add();i++;return v}if(x==='-')return-one();return/^\d/.test(x)?+x:get(x)},
  mul=()=>{let v=one();while(t[i]==='*'||t[i]==='/')v=t[i++]==='*'?v*one():v/one();return v},
  add=()=>{let v=mul();while(t[i]==='+'||t[i]==='-')v=t[i++]==='+'?v+mul():v-mul();return v};
 return add()}
/** A sum such as 34.7 − 31.7 comes out a hair above 3, so it is rounded before it is compared. */
const fits=(v,rule,get)=>{v=+v.toFixed(9);const at=s=>/^-?[\d.]+$/.test(s)?+s:s[0]==='-'?-get(s.slice(1)):get(s),r=/^(-?\w+(?:\.\d+)?)\.\.(-?\w+(?:\.\d+)?)$/.exec(rule);return r?v>=at(r[1])&&v<=at(r[2]):rule[0]==='<'?v<at(rule.slice(1)):v>at(rule.slice(1))};
/** What somebody typed, as a number: 1,200 or −4 or 42°F. */
const num=s=>{const m=/^\s*([-−–]?)\s*(\d[\d,]*\.?\d*|\.\d+)/.exec(s||'');return m?(m[1]?-1:1)*+m[2].replace(/,/g,''):NaN};
/** A hand-made sum may be rounded: half a step in the last place, or 2 percent. */
const near=(got,want,dp=0)=>Math.abs(got-want)<=Math.max(.6*10**-dp,Math.abs(want)*.02);
const show=(v,dp=0)=>{const s=Math.abs(v).toLocaleString('en-US',{minimumFractionDigits:dp,maximumFractionDigits:dp});return(v<0&&/[1-9]/.test(s)?'−':'')+s};
root.LabSheets={work,fits,num,near,show};if(typeof module==='object'&&module.exports)module.exports=root.LabSheets;

const host=root.document?.querySelector('[data-sheets]');if(!host)return;
const T=(t,s)=>root.T?root.T(t,s):s?t.replace(/\{(\w+)\}/g,(m,k)=>k in s?s[k]:m):t,$=(s,r=host)=>r.querySelector(s),$$=(s,r=host)=>[...r.querySelectorAll(s)],KEEP='frostline-sheets-1',B=document.body;
const all=$$('.lab'),bar=$('.labDo'),btn=k=>$(`[data-do=${k}]`,bar);let kept={},now=null;
try{kept=JSON.parse(localStorage.getItem(KEEP))||{}}catch{}
const save=()=>{try{localStorage.setItem(KEEP,JSON.stringify(kept))}catch{}};
const place=f=>f.hasAttribute('data-all')?'me':f.closest('.lab').id,mine=l=>Object.entries(kept[l.id]||{}).some(([,v])=>v);

/** The readings go into the sums, the sums are looked at, and what cannot be right is said in plain words. */
function check(l){
 const box=new Map($$('input[data-k]',l).map(f=>[f.dataset.k,f])),get=k=>num(box.get(k)?.value);
 $$('[data-v]',l).forEach(v=>{const n=get(v.dataset.v);$('u',v).textContent=Number.isFinite(n)?box.get(v.dataset.v).value.trim():''});
 $$('.do [data-see]',l).forEach(li=>{let say='';for(const [sum,rule,text] of JSON.parse(li.dataset.see)){const v=work(sum,get);if(Number.isFinite(v)&&fits(v,rule,get)){say=T(text);break}}tell($('.see',li),say,say?'odd':'')});
 $$('[data-of]',l).forEach(li=>{const f=$('.res input',li),dp=+li.dataset.dp,want=work(li.dataset.of,get),got=num(f.value),out=$('.see',li);
  if(!Number.isFinite(want)||!Number.isFinite(got))return tell(out,Number.isFinite(got)?T('Write down the readings first. Then the page can check this.'):'','');
  if(!near(got,want,dp))return tell(out,T('Look again. Your readings make {n}.',{n:show(want,dp)}),'odd');
  const say=JSON.parse(li.dataset.see).find(([rule])=>fits(want,rule,get));tell(out,(say?T(say[1]):T('That is right.')),say&&/^[<>]/.test(say[0])?'odd':'good')});
 // Every remark takes a line on the paper. With many of them the print gets a little smaller, so the sheet stays one page.
 const n=$$('.see.odd',l).length;l.style.setProperty('--small',n>1?Math.max(.86,1-.014*n).toFixed(3):1)}
function tell(p,text,kind){if(p.textContent!==text)p.textContent=text;p.className='see '+kind}
/** An answer box grows with what is in it. */
const grow=a=>{a.style.height='';if(a.scrollHeight>a.clientHeight+2)a.style.height=a.scrollHeight+4+'px'};
function fill(l){$$('[data-k]',l).forEach(f=>{const v=(kept[place(f)]||{})[f.dataset.k];if(f.type==='checkbox')f.checked=!!v;else f.value=v||''});check(l)}
function tools(){const some=mine(now);btn('mine').hidden=btn('clear').hidden=!some;const k=now.classList.contains('open');btn('key').setAttribute('aria-expanded',k);btn('key').textContent=k?T('Print the teacher’s page'):T('For the teacher')}
function pick(slug,move){
 const l=all.find(x=>x.id===slug)||all[0];if(!l)return;now=l;all.forEach(x=>{x.classList.toggle('now',x===l);x.classList.remove('open')});
 $$('.labPick a').forEach(a=>a.getAttribute('href')==='#'+l.id?a.setAttribute('aria-current','true'):a.removeAttribute('aria-current'));
 // Beside a sheet the list scrolls by itself: the chosen one has to be in sight.
 const nav=$('.labPick'),on=$('[aria-current]',nav);if(nav.scrollHeight>nav.clientHeight+4&&(on.offsetTop<nav.scrollTop||on.offsetTop+on.offsetHeight>nav.scrollTop+nav.clientHeight))nav.scrollTop=on.offsetTop-(nav.clientHeight-on.offsetHeight)/2;
 $$('textarea',l).forEach(grow);tools();if(move){const h=$('h2',l);h.tabIndex=-1;h.focus({preventScroll:true});bar.scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'})}}

host.addEventListener('input',e=>{const f=e.target.closest('[data-k]');if(!f)return;const at=place(f),v=f.type==='checkbox'?f.checked:f.value.slice(0,600);(kept[at]??={})[f.dataset.k]=v;if(!v)delete kept[at][f.dataset.k];save();
 if(at==='me')all.forEach(l=>{const o=$(`[data-k="${f.dataset.k}"]`,l);if(o!==f)o.value=v});else check(f.closest('.lab'));if(f.tagName==='TEXTAREA')grow(f);tools()});
/** kind: blank, mine, key, or all of them without numbers. The pictures have to be there before the paper is. */
async function print(kind){
 const list=kind==='all'?all:[now],on=kind==='all'?['pr-all','pr-blank']:['pr-'+kind];B.classList.add(...on);
 await Promise.all(list.flatMap(l=>$$('img',l)).map(i=>{i.loading='eager';return i.decode().catch(()=>{})}));
 root.addEventListener('afterprint',()=>B.classList.remove(...on),{once:true});root.print()}
bar.addEventListener('click',e=>{const k=e.target.closest('[data-do]')?.dataset.do;if(!k)return;
 if(k==='list'){const a=$('.labPick [aria-current]');a.focus({preventScroll:true});return $('.labPick').scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'})}
 if(k==='key'&&!now.classList.contains('open')){now.classList.add('open');tools();const p=$('.key',now);p.tabIndex=-1;p.focus({preventScroll:true});return p.scrollIntoView({block:'start',behavior:'smooth'})}
 if(k==='clear'){const old=kept[now.id],l=now;delete kept[now.id];save();fill(now);tools();const b=btn('clear');b.hidden=false;b.textContent=T('Bring them back');b.dataset.do='undo';b.focus();b.onclick=x=>{x.stopPropagation();kept[l.id]=old;save();fill(l);off()};const off=()=>{b.onclick=null;b.dataset.do='clear';b.textContent=T('Clear my numbers');removeEventListener('hashchange',off);tools()};addEventListener('hashchange',off);return}
 print(k)});
$$('[data-qr]').forEach(d=>{const u='https://jarretaorcutt.github.io/frostline608/'+d.dataset.qr;d.innerHTML=root.QR?root.QR.svg(u,T('A code that opens this sheet on a phone')):'';d.hidden=!d.innerHTML});
all.forEach(fill);bar.hidden=false;addEventListener('hashchange',()=>pick(location.hash.slice(1),true));pick(location.hash.slice(1),!!location.hash);
})(typeof window==='object'?window:globalThis);
